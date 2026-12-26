// WebGL2 paper renderer: bends each flyer into a glossy paper roll and draws the ring into a transparent layer.
const Paper = (() => {
  const GX = 60, GY = 400, MAXC = 150, MAXR = 40, FOC = 1300; // cards per frame; rolled sheets that need a shape of their own

  const VS = `#version 300 es
precision highp float;
in vec2 aIJ;
uniform highp sampler2D uProf;
uniform int uRow;
uniform vec4 uA;   // dx, lift, thT, thB
uniform vec4 uB;   // flexT, flexB, tiltX, tiltY
uniform vec4 uC;   // bow, FW, FH, GX
uniform vec4 uD;   // GY, FOC, how far this sheet steps back in the pile, -
uniform vec4 uE;   // ringX, ringY, ringScale (output px)
uniform vec2 uComp;
uniform vec4 uS;   // card width scale, height scale (bento tiles)
uniform vec4 uCam; // camera pitch, yaw, on (orbits a whole 3D object such as the laptop)
uniform vec4 uPiv; // camera pivot x, y, z
out vec2 vUV; out vec3 vN; out float vK;
vec3 P(float i, int j){
  float GXf=uC.w, FW=uC.y, FH=uC.z, GYf=uD.x;
  float xn=i/GXf;
  vec4 pr=texelFetch(uProf, ivec2(j,uRow), 0);
  float v=float(j)*FH/GYf, vf=v/FH, xu=2.*xn-1.;
  float X=(FW*xn-FW*.5)*uS.x, Y=(pr.x-FH*.5)*uS.y, Z=pr.y-uC.x*(1.-xu*xu);
  float fT=uB.x, fB=uB.y;
  Z+=fT*sin(6.2832*(0.55*xn+0.75*vf)+fB)*(0.25+0.75*vf)+0.45*fT*sin(6.2832*(1.1*xn-0.4*vf)+1.7*fB)*vf;
  float cz=cos(uA.w), sz=sin(uA.w);
  float Xr=X*cz-Y*sz, Yr=X*sz+Y*cz; X=Xr; Y=Yr;
  float ctx=cos(uB.z), stx=sin(uB.z), cty=cos(uB.w), sty=sin(uB.w);
  float Y2=Y*ctx-Z*stx, Z2=Y*stx+Z*ctx; Y=Y2; Z=Z2;
  float X2=X*cty+Z*sty; Z2=-X*sty+Z*cty; X=X2; Z=Z2;
  vec3 w=vec3(X+uA.x, Y+uA.z, Z+uA.y);
  if(uCam.z>0.5){
    w-=uPiv.xyz;
    float cy=cos(uCam.y), sy=sin(uCam.y);
    float xa=w.x*cy+w.z*sy, za=-w.x*sy+w.z*cy; w.x=xa; w.z=za;
    float cp=cos(uCam.x), sp=sin(uCam.x);
    float yb=w.y*cp-w.z*sp, zb=w.y*sp+w.z*cp; w.y=yb; w.z=zb;
    w+=uPiv.xyz;
  }
  return w;
}
void main(){
  float i=aIJ.x; int j=int(aIJ.y+0.5);
  int GYi=int(uD.x+0.5);
  vec3 p=P(i,j);
  float i0=max(i-1.,0.), i1=min(i+1.,uC.w);
  int j0=max(j-1,0), j1=min(j+1,GYi);
  vN=cross(P(i1,j)-P(i0,j), P(i,j1)-P(i,j0));
  vK=texelFetch(uProf, ivec2(j,uRow), 0).z;
  vUV=vec2(uC.y*i/uC.w, float(j)*uC.z/uD.x);
  float w=(uD.y+p.z)/uD.y;
  vec2 c=uE.xy+uE.z*p.xy/w;
  vec2 ndc=vec2(c.x/uComp.x*2.-1., 1.-c.y/uComp.y*2.);
  gl_Position=vec4(ndc*w, (p.z+uD.z-1500.)/4000.*w, w);
}`;

  const FS = `#version 300 es
precision highp float; precision highp int;
in vec2 vUV; in vec3 vN; in float vK;
uniform sampler2D uTex, uBack;
uniform vec4 uF;   // FW, FH, corner radius, creases
uniform vec4 uG;   // white-back mix, front gloss, back gloss, back fresnel
uniform vec4 uK;   // back mapping (0 roll, 1 page), card opacity
uniform vec4 uS;   // width scale, height scale
uniform vec4 uR;   // texture crop: u0, v0, width, height
uniform float uBias; // sharper texture reads, because several shifted passes are averaged
out vec4 o;
float hsh(int x,int y){ uint h=uint(x)*374761393u+uint(y)*668265263u; h=(h^(h>>13u))*1274126177u; return float((h^(h>>16u))&0xffffu)/65535.; }
float sst(float e0,float e1,float x){ float u=clamp((x-e0)/(e1-e0),0.,1.); return u*u*(3.-2.*u); }
float crease(float d){ return 1.-0.050*exp(-(d*d)/5.)+0.028*exp(-((d-4.5)*(d-4.5))/9.); }
void main(){
  float FW=uF.x, FH=uF.y, u=vUV.x, v=vUV.y, CR=uF.z;
  float su=u*uS.x, sv=v*uS.y, SW=FW*uS.x, SH=FH*uS.y;
  vec2 fr=uR.xy+vec2(u/FW, v/FH)*uR.zw;           // where this point sits on the whole flyer
  if(uK.z>0.5){ su=fr.x*FW; sv=fr.y*FH; SW=FW; SH=FH; } // a slice keeps the whole flyer's corners and folds
  float cu=max(0.,max(CR-su,su-(SW-CR))), cv=max(0.,max(CR-sv,sv-(SH-CR)));
  if(cu>0. && cv>0. && cu*cu+cv*cv>CR*CR) discard;
  int ix=int(u)&255, iy=int(v)&255;
  float g=0.6*hsh(ix,iy)+0.4*hsh(ix/3,iy/7);
  vec3 n=normalize(vN);
  bool front=gl_FrontFacing;
  vec3 m=front?-n:n;
  vec3 L=normalize(vec3(-0.45,-0.6,-1.)), L2=normalize(vec3(0.85,-0.25,-0.45)), L3=normalize(vec3(0.,-1.,-0.35));
  vec3 V=vec3(0.,0.,-1.);
  vec3 H1=normalize(L+V), H2=normalize(L2+V), H3=normalize(L3+V);
  float amb=0.40, dif=0.72, norm0=amb+dif*(-L.z);
  float d1=max(0.,dot(m,L)), d2=max(0.,dot(m,L2));
  float s1=max(0.,dot(m,H1)), s2=max(0.,dot(m,H2)), s3=max(0.,dot(m,H3));
  float fres=pow(max(0.,1.-abs(m.z)),4.);
  float ao=front?1.-min(0.40,8.*max(vK,0.)):1.-min(0.40,8.*max(-vK,0.));
  float vd=m.z, R0=-2.*vd*m.x, R1=-2.*vd*m.y;
  float env=0.62*sst(0.80,0.95,-R1)+0.30*sst(0.45,0.80,-R1)+0.55*sst(0.82,0.96,R0)+0.25*sst(0.86,0.97,-R0);
  float ph=0.30*pow(s1,60.)+0.20*pow(s2,40.)+0.10*pow(s3,30.);
  vec3 col;
  if(front){
    float light=ao*(amb+dif*d1+0.18*d2)/norm0;
    float spec=(uG.y*(env+ph)+0.10*fres)*ao;
    vec3 rgb=texture(uTex, uR.xy+vec2(u/FW, v/FH)*uR.zw, uBias).rgb;
    float cr=uF.w>0.5 ? (uK.z>0.5 ? crease(su-FW*.5)*crease(sv-FH/3.)*crease(sv-2.*FH/3.) : crease(u-FW*.5)*crease(v-FH/3.)*crease(v-2.*FH/3.)) : 1.;
    col=rgb*light*(0.985+0.03*g)*cr*(0.988+0.024*g)+spec;
  } else {
    float lb=ao*(amb+dif*d1+0.18*d2)/norm0;
    float lw=ao*(0.22+0.80*d1+0.10*d2)/norm0*(1.-0.38*fres);
    float spec=(uG.z*(env+ph)+uG.w*fres)*ao;
    vec2 bq=uK.z>0.5 ? fr : vec2(u/FW, v/FH); vec3 rgb=texture(uBack, uK.x>0.5 ? vec2(1.-bq.x, bq.y) : vec2(bq.x, 1.-bq.y), uBias).rgb;
    col=rgb*mix(lb,lw,uG.x)*(0.975+0.05*g)+spec;
  }
  o=vec4(clamp(col,0.,1.)*uK.y,uK.y);
}`;

  const CVS = `#version 300 es
out vec2 vT;
void main(){ vec2 p=vec2(gl_VertexID==1?3.:-1., gl_VertexID==2?3.:-1.); vT=p*.5+.5; gl_Position=vec4(p,0.,1.); }`;
  const CFS = `#version 300 es
precision highp float;
in vec2 vT; uniform sampler2D uS; uniform float uW; out vec4 o;
void main(){ o=texture(uS,vT)*uW; }`;

  function sh(gl, type, src) {
    const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    return s;
  }
  // Sheets that would cut through each other, or lie in exactly the same place and flicker. Of each such pair, the one that is further
  // away in the middle of what they share steps back in the pile, so one lies cleanly on the other. Nothing moves on the picture.
  function apart(cards, flat, FW, FH) {
    const n = cards.length, S = new Array(n), push = new Float32Array(n), E = []; let need = false;
    for (let c = 0; c < n; c++) {
      const q = cards[c]; if (!flat[c] || Math.abs(q.flexT || 0) > 16 || Math.abs(q.bow || 0) > 90) continue; const hw = FW / 2 * (q.sx || 1), hh = FH / 2 * (q.sy || 1), cz = Math.cos(q.thB), sz = Math.sin(q.thB), cx = Math.cos(q.tiltX), sx = Math.sin(q.tiltX), cy = Math.cos(q.tiltY), sy = Math.sin(q.tiltY), m = q.cam;
      let X = [cz * cy + sz * sx * sy, sz * cx, -cz * sy + sz * sx * cy], Y = [-sz * cy + cz * sx * sy, cz * cx, sz * sy + cz * sx * cy], O = [q.dx, q.thT, q.lift];
      if (m) { const k = Math.cos(m[1]), l = Math.sin(m[1]), e = Math.cos(m[0]), f = Math.sin(m[0]), turn = v => { const a = v[0] * k + v[2] * l, z = -v[0] * l + v[2] * k; return [a, v[1] * e - z * f, v[1] * f + z * e]; }; X = turn(X); Y = turn(Y); const o = turn([O[0] - m[2], O[1] - m[3], O[2] - m[4]]); O = [o[0] + m[2], o[1] + m[3], o[2] + m[4]]; }
      const P = []; let bad = false, x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
      for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const w = (FOC + O[2] + X[2] * u * hw + Y[2] * v * hh) / FOC; if (w < 0.06) { bad = true; break; } const x = (O[0] + X[0] * u * hw + Y[0] * v * hh) / w, y = (O[1] + X[1] * u * hw + Y[1] * v * hh) / w; P.push([x, y, 1 / w]); x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
      if (bad) continue; const A = P[0], B = P[1], D = P[3], det = (B[0] - A[0]) * (D[1] - A[1]) - (D[0] - A[0]) * (B[1] - A[1]); if (Math.abs(det) < 40) continue; // seen from its edge
      const gx = ((B[2] - A[2]) * (D[1] - A[1]) - (D[2] - A[2]) * (B[1] - A[1])) / det, gy = ((D[2] - A[2]) * (B[0] - A[0]) - (B[2] - A[2]) * (D[0] - A[0])) / det;
      S[c] = { P: det > 0 ? P : [P[3], P[2], P[1], P[0]], gx, gy, g0: A[2] - gx * A[0] - gy * A[1], x0, x1, y0, y1, X, Y, O, hw, hh, nz: X[0] * Y[1] - X[1] * Y[0], bow: q.bow || 0, ft: q.flexT || 0, fb: q.flexB || 0 };
    }
    // how deep a sheet lies at one point of the picture, with its soft curve
    const zAt = (s, x, y) => { const w = 1 / (s.gx * x + s.gy * y + s.g0), z = (w - 1) * FOC; if (!s.bow && !s.ft) return z; const a = x * w - s.O[0], b = y * w - s.O[1], c = z - s.O[2], u = (a * s.X[0] + b * s.X[1] + c * s.X[2]) / s.hw, v = (a * s.Y[0] + b * s.Y[1] + c * s.Y[2]) / s.hh * 0.5 + 0.5, x_ = u * 0.5 + 0.5; return z + s.nz * (-s.bow * (1 - u * u) + (s.ft ? s.ft * Math.sin(6.2832 * (0.55 * x_ + 0.75 * v) + s.fb) * (0.25 + 0.75 * v) + 0.45 * s.ft * Math.sin(6.2832 * (1.1 * x_ - 0.4 * v) + 1.7 * s.fb) * v : 0)); };
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
      const a = S[i], b = S[j]; if (!a || !b || a.x1 - b.x0 < 6 || b.x1 - a.x0 < 6 || a.y1 - b.y0 < 6 || b.y1 - a.y0 < 6) continue;
      let R = a.P; for (let e = 0; e < 4 && R.length > 2; e++) { const p = b.P[e], q = b.P[(e + 1) & 3], ex = q[0] - p[0], ey = q[1] - p[1], O = [], side = v => ex * (v[1] - p[1]) - ey * (v[0] - p[0]); for (let k = 0; k < R.length; k++) { const u = R[k], v = R[(k + 1) % R.length], su = side(u), sv = side(v); if (su >= 0) O.push(u); if ((su >= 0) !== (sv >= 0)) { const t = su / (su - sv); O.push([u[0] + (v[0] - u[0]) * t, u[1] + (v[1] - u[1]) * t]); } } R = O; }
      if (R.length < 3) continue; let ar = 0, mx = 0, my = 0; for (let k = 0; k < R.length; k++) { const u = R[k], v = R[(k + 1) % R.length]; ar += u[0] * v[1] - v[0] * u[1]; mx += u[0]; my += u[1]; } if (Math.abs(ar) < 500) continue; mx /= R.length; my /= R.length;
      const D = (x, y) => zAt(a, x, y) - zAt(b, x, y), mid = D(mx, my), curved = a.bow || b.bow || a.ft || b.ft; let hi = mid, lo = mid, all = mid, N = 1; const see = (x, y) => { const d = D(x, y); hi = Math.max(hi, d); lo = Math.min(lo, d); all += d; N++; };
      for (let k = 0; k < R.length; k++) { const u = R[k]; see(u[0], u[1]); if (curved) { const v = R[(k + 1) % R.length]; see((u[0] + mx) / 2, (u[1] + my) / 2); see((u[0] + v[0]) / 2, (u[1] + v[1]) / 2); } }
      const same = hi < 0.8 && lo > -0.8, cut = hi > 1.5 && lo < -1.5; if (same || cut) need = true; const back = !same && all > 0, more = curved ? 4 : 1.5; E.push(back ? [i, j, -lo + more] : [j, i, hi + more]); // [who steps back, behind whom, how far]
    }
    if (!need) return null; for (let r = 0, go = true; go && r < n; r++) { go = false; for (const [b, f, d] of E) { const v = Math.min(1500, push[f] + d); if (v > push[b] + 0.01) { push[b] = v; go = true; } } } return push;
  }
  function prog(gl, vs, fs) {
    const p = gl.createProgram();
    gl.attachShader(p, sh(gl, gl.VERTEX_SHADER, vs)); gl.attachShader(p, sh(gl, gl.FRAGMENT_SHADER, fs));
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    const u = {}; const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
    for (let k = 0; k < n; k++) { const a = gl.getActiveUniform(p, k); u[a.name.replace('[0]', '')] = gl.getUniformLocation(p, a.name); }
    return { p, u };
  }

  function create() {
    const canvas = document.createElement('canvas');
    canvas.width = 16; canvas.height = 16;
    const gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, preserveDrawingBuffer: false });
    if (!gl) throw new Error('WebGL2 is not available in this browser.');
    // a phone can take the graphics memory away while the page is in the background: say so when it is handed back
    canvas.addEventListener('webglcontextlost', e => e.preventDefault()); canvas.addEventListener('webglcontextrestored', () => { if (api.back) api.back(); });
    const floatRT = !!gl.getExtension('EXT_color_buffer_float');
    const aniso = gl.getExtension('EXT_texture_filter_anisotropic');
    const maxRB = gl.getParameter(gl.MAX_RENDERBUFFER_SIZE), maxTex = gl.getParameter(gl.MAX_TEXTURE_SIZE);
    const maxSamples = gl.getParameter(gl.MAX_SAMPLES);
    const paper = prog(gl, VS, FS), copy = prog(gl, CVS, CFS);

    // grid mesh
    const verts = new Float32Array((GX + 1) * (GY + 1) * 2);
    for (let j = 0, k = 0; j <= GY; j++) for (let i = 0; i <= GX; i++) { verts[k++] = i; verts[k++] = j; }
    const idx = new Uint16Array(GX * GY * 6);
    for (let j = 0, k = 0; j < GY; j++) for (let i = 0; i < GX; i++) {
      const a = j * (GX + 1) + i, b = a + 1, c = a + GX + 1, d = c + 1;
      idx[k++] = a; idx[k++] = b; idx[k++] = c; idx[k++] = b; idx[k++] = d; idx[k++] = c;
    }
    const vao = gl.createVertexArray(); gl.bindVertexArray(vao);
    const vb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, verts, gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(paper.p, 'aIJ');
    gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const ib = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW);
    // lighter grids over the same points: a flat sheet needs few, a rolled one needs many rows but not many columns
    const grid = (SX, SY) => { const a0 = new Uint16Array((GX / SX) * (GY / SY) * 6); for (let j = 0, k = 0; j < GY; j += SY) for (let i = 0; i < GX; i += SX) { const a = j * (GX + 1) + i, b = a + SX, c = a + SY * (GX + 1), d = c + SX; a0[k++] = a; a0[k++] = b; a0[k++] = c; a0[k++] = b; a0[k++] = d; a0[k++] = c; }
      const B = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, B); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, a0, gl.STATIC_DRAW); return [B, a0.length]; };
    gl.bindVertexArray(null);
    const FULL = [ib, idx.length], ROLL = grid(3, 2), LITE = grid(3, 8);
    const empty = gl.createVertexArray();

    // profile texture: one row per visible card
    const prof = new Float32Array((GY + 1) * MAXR * 4);
    const profTex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, profTex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, GY + 1, MAXR, 0, gl.RGBA, gl.FLOAT, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);

    let fb = null, last = null; // framebuffers for the current size, and what they show
    function targets(w, h, ss) {
      const W = Math.round(w * ss), H = Math.round(h * ss);
      if (fb && fb.W === W && fb.H === H) return fb; last = null;
      if (fb) { for (const r of fb.rbs) gl.deleteRenderbuffer(r); for (const t of fb.texs) gl.deleteTexture(t); for (const f of fb.fbs) gl.deleteFramebuffer(f); }
      const samples = Math.min(typeof Device === 'undefined' ? 4 : Device.samples, maxSamples);
      const ms = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, ms);
      const crb = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, crb);
      gl.renderbufferStorageMultisample(gl.RENDERBUFFER, samples, gl.RGBA8, W, H);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, crb);
      const drb = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, drb);
      gl.renderbufferStorageMultisample(gl.RENDERBUFFER, samples, gl.DEPTH_COMPONENT24, W, H);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, drb);
      const mk = (fmt, type) => {
        const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
        gl.texImage2D(gl.TEXTURE_2D, 0, fmt, W, H, 0, gl.RGBA, type, null);
        for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
        const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
        return [f, t];
      };
      const [rf, rt] = mk(gl.RGBA8, gl.UNSIGNED_BYTE);
      const [af, at] = floatRT ? mk(gl.RGBA16F, gl.HALF_FLOAT) : mk(gl.RGBA8, gl.UNSIGNED_BYTE);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      fb = { W, H, ms, rf, rt, af, at, rbs: [crb, drb], texs: [rt, at], fbs: [ms, rf, af] };
      return fb;
    }

    function texFrom(src, mip = true, pre = false) { // pre: a see-through picture, such as a logo
      const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, pre);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); if (pre) gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      if (mip) { gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); }
      else gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(8, gl.getParameter(aniso.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
      return t;
    }
    const drop = t => { last = null; if (t) gl.deleteTexture(t); };

    function drawCards(cards, o, k, jx = 0, jy = 0, bias = 0) {
      const FH = o.FH, FW = o.FW;
      const off = q => { if (q.cam) return false; const w = Math.max(0.25, (FOC + q.lift - 600) / FOC), S = o.ringS * k, R = 780 * Math.max(q.sx || 1, q.sy || 1) * S / w, X = o.ringX * k + q.dx * S / w, X1 = o.ringX * k + q.dx * S / ((FOC + q.lift + 600) / FOC), Y = o.ringY * k + q.thT * S / w, Y1 = o.ringY * k + q.thT * S / ((FOC + q.lift + 600) / FOC); return Math.max(X, X1) + R < 0 || Math.min(X, X1) - R > o.W || Math.max(Y, Y1) + R < 0 || Math.min(Y, Y1) - R > o.H; }; // nowhere near the picture
      cards = cards.filter(q => (q.a === undefined || q.a > 0.01) && !off(q)).sort((a, b) => b.lift - a.lift);   // far to near, so faded cards blend over what is behind
      const n = Math.min(cards.length, MAXC), light = [], row = [];
      let rows = 1; for (let j = 0; j <= GY; j++) { const p = j * 4; prof[p] = j * FH / GY; prof[p + 1] = prof[p + 2] = prof[p + 3] = 0; } // every flat sheet shares the first row
      for (let c = 0; c < n; c++) {
        const q = cards[c]; light[c] = (!q.fold && q.rollV >= FH) || rows >= MAXR; row[c] = 0;
        if (!light[c]) { row[c] = rows; Ring.profile(q, FH, GY, prof, rows * (GY + 1) * 4); rows++; }
      }
      gl.bindTexture(gl.TEXTURE_2D, profTex);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, GY + 1, rows, gl.RGBA, gl.FLOAT, prof);
      gl.useProgram(paper.p);
      const u = paper.u;
      gl.uniform1i(u.uProf, 0); gl.uniform1i(u.uTex, 1); gl.uniform1i(u.uBack, 2);
      const step = n > 1 && n <= 90 ? apart(cards.slice(0, n), light, FW, FH) : null;
      gl.uniform4f(u.uE, o.ringX * k + jx, o.ringY * k + jy, o.ringS * k, 0); gl.uniform1f(u.uBias, bias);
      gl.uniform2f(u.uComp, o.W, o.H);
      gl.uniform4f(u.uF, FW, FH, o.corner, o.creases ? 1 : 0);
      gl.uniform4f(u.uG, o.backWhite, o.frontGloss, o.backGloss, o.backFres);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, profTex);
      gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, o.backTex);
      gl.bindVertexArray(vao);
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      for (let c = 0; c < n; c++) {
        const q = cards[c];
        gl.uniform4f(u.uK, q.bk || 0, q.a === undefined ? 1 : Math.max(0, Math.min(1, q.a)), q.slice ? 1 : 0, 0);
        const xt = o.xtex || {};
        const ft = q.tex && xt[q.tex] ? xt[q.tex] : o.texs[q.i % o.texs.length]; gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, ft);
        gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, q.two ? ft : q.btex && xt[q.btex] ? xt[q.btex] : o.backTex); // two: the flyer is printed on both sides
        const cm = q.cam; gl.uniform4f(u.uCam, cm ? cm[0] : 0, cm ? cm[1] : 0, cm ? 1 : 0, 0); gl.uniform4f(u.uPiv, cm ? cm[2] : 0, cm ? cm[3] : 0, cm ? cm[4] : 0, 0);
        gl.uniform1i(u.uRow, row[c]); gl.uniform4f(u.uD, GY, FOC, step ? step[c] : 0, 0);
        gl.uniform4f(u.uA, q.dx, q.lift, q.thT, q.thB);
        gl.uniform4f(u.uB, q.flexT, q.flexB, q.tiltX, q.tiltY);
        gl.uniform4f(u.uC, q.bow, FW, FH, GX);
        gl.uniform4f(u.uS, q.sx || 1, q.sy || 1, 0, 0);
        gl.uniform4f(u.uG, q.two ? 0 : o.backWhite, q.gloss === undefined ? o.frontGloss : q.gloss, q.gloss === undefined ? o.backGloss : q.gloss, o.backFres);
        gl.uniform4f(u.uF, FW, FH, (q.cr === undefined ? o.corner : q.cr) * (q.crs || 1), o.creases && (!q.sx || q.slice) ? 1 : 0);
        const cr = q.crop || [0, 0, 1, 1]; gl.uniform4f(u.uR, cr[0], cr[1], cr[2], cr[3]);
        const g = Math.abs(q.flexT || 0) > 45 ? FULL : light[c] ? LITE : ROLL; gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, g[0]); gl.drawElements(gl.TRIANGLES, g[1], gl.UNSIGNED_SHORT, 0);
      }
      gl.disable(gl.BLEND);
      gl.bindVertexArray(null);
      gl.activeTexture(gl.TEXTURE0);
    }

    function copyTex(tex, w) {
      gl.useProgram(copy.p);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.uniform1i(copy.u.uS, 0); gl.uniform1f(copy.u.uW, w);
      gl.bindVertexArray(empty);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }

    // frames: array of card lists (motion-blur sub-frames). o: W,H (output px), k (px per design unit), ss, ring placement, textures.
    // Each pass is shifted by a part of a pixel, so averaging them gives the smooth edges and the motion blur in one go.
    // A frame that is the same as the last one is handed back without drawing it again.
    const ids = new WeakMap(); let idn = 0; const idOf = t => { if (!t) return 0; let v = ids.get(t); if (!v) ids.set(t, v = ++idn); return v; };
    function render(frames, o) {
      if (gl.isContextLost()) return canvas;
      if (canvas.width !== o.W || canvas.height !== o.H) { canvas.width = o.W; canvas.height = o.H; }
      const t = targets(o.W, o.H, 1), still = frames.length === 1, nf = Math.max(1, still ? o.aa || 1 : frames.length);
      const sig = still ? JSON.stringify([frames[0], nf, o.W, o.H, o.k, o.ringX, o.ringY, o.ringS, o.FW, o.FH, o.corner, o.creases, o.backWhite, o.frontGloss, o.backGloss, o.backFres, idOf(o.backTex), o.texs.map(idOf), o.pack && o.pack.sig]) : null;
      gl.frontFace(gl.CW);
      gl.disable(gl.CULL_FACE);
      if (!still || last !== sig) for (let f = 0; f < nf; f++) {
        gl.bindFramebuffer(gl.FRAMEBUFFER, t.ms);
        gl.viewport(0, 0, t.W, t.H);
        gl.clearColor(0, 0, 0, 0); gl.clearDepth(1);
        gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LESS); gl.depthMask(true);
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        const jx = nf > 1 ? (0.5 + f * 0.7548777) % 1 - 0.5 : 0, jy = nf > 1 ? (0.5 + f * 0.5698403) % 1 - 0.5 : 0;
        const all = frames[still ? 0 : f], extra = o.pack ? all.find(q => q.gl) : null, mine = extra ? all.filter(q => !q.gl) : all; // a preset draws its own things under and over the flyers
        if (extra) { o.pack.under(extra, o, o.k, jx, jy); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); }
        if (o.texs.length) drawCards(mine, o, o.k, jx, jy, nf >= 4 ? -1 : nf > 1 ? -0.5 : 0);
        if (extra) o.pack.over(extra, o, o.k, jx, jy, t);
        gl.disable(gl.DEPTH_TEST);
        gl.bindFramebuffer(gl.READ_FRAMEBUFFER, t.ms); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, t.rf);
        gl.blitFramebuffer(0, 0, t.W, t.H, 0, 0, t.W, t.H, gl.COLOR_BUFFER_BIT, gl.NEAREST);
        if (gl.invalidateFramebuffer) gl.invalidateFramebuffer(gl.READ_FRAMEBUFFER, [gl.COLOR_ATTACHMENT0, gl.DEPTH_ATTACHMENT]);
        gl.bindFramebuffer(gl.READ_FRAMEBUFFER, null); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, null);
        if (nf > 1) {
          gl.bindFramebuffer(gl.FRAMEBUFFER, t.af); gl.viewport(0, 0, t.W, t.H);
          if (f === 0) { gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); }
          gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
          copyTex(t.rt, 1 / nf);
          gl.disable(gl.BLEND);
        }
      }
      last = sig;
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, o.W, o.H);
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      copyTex(nf > 1 ? t.at : t.rt, 1);
      return canvas;
    }

    return { canvas, gl, prog, render, texFrom, drop, info: { floatRT, maxSamples, maxRB } };
  }
  const api = { create, GX, GY, back: null, apart }; return api;
})();
