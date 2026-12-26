// The small 3D mouse: a real solid that is lit, tilts and lets the page shine through it when it is glass.
const XVS = `#version 300 es
in vec2 aP; uniform vec3 uO, uX, uY; uniform vec4 uE, uQ; uniform vec2 uComp; out vec2 vP;
void main(){ vec2 q=mix(uQ.xy,uQ.zw,aP); vP=q; vec3 w=uO+uX*q.x+uY*q.y; float d=(${FOC}.+w.z)/${FOC}.; gl_Position=vec4((uE.x*d+uE.z*w.x)/uComp.x*2.-d, d-(uE.y*d+uE.z*w.y)/uComp.y*2., 0., d); }`;
const XFS = `#version 300 es
precision highp float; precision highp int;
in vec2 vP; out vec4 o; uniform int uKind, uPass, uShape; uniform vec3 uC; uniform vec4 uG; uniform float uPx; uniform vec2 uScr; uniform sampler2D uBlur;
uniform vec3 uO, uX, uY, uT; uniform mat3 uR; uniform vec2 uM;
float h1(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float box(vec2 p, vec2 b, float r){ vec2 q=abs(p)-b+r; return length(max(q,0.))+min(max(q.x,q.y),0.)-r; }
${MOUSE_GL}vec4 frost(vec2 uv, float r){ vec4 s=vec4(0.); float n=0.; float a=h1(gl_FragCoord.xy)*6.2832; vec2 px=r/uScr; float lod=max(0.,log2(max(r,1.)*.36)-1.);
  for(int i=0;i<20;i++){ float f=(float(i)+.5)/20., q=sqrt(f), t=a+float(i)*2.39996; float w=exp(-2.2*f); s+=w*textureLod(uBlur,uv+vec2(cos(t),sin(t))*q*px,lod); n+=w; } return s/n; }
vec4 mouse3(vec2 uv){
  mat3 I=transpose(uR); vec3 cam=vec3(0.,0.,-${FOC}.), dW=normalize(uO+uX*vP.x+uY*vP.y-cam), ro=I*(cam-uT)/uM.x, rd=I*dW, c0=uShape==2?vec3(42.,142.,5.):vec3(54.,96.,0.); float R0=uShape==2?172.:142.;
  vec3 oc=ro-c0; float B=dot(oc,rd), H=B*B-dot(oc,oc)+R0*R0; if(H<0.) return vec4(0.); H=sqrt(H); float t=-B-H, end=-B+H, near=1e9, tn=t; bool hit=false;
  for(int i=0;i<52;i++){ float d=solid(ro+rd*t), w=d/(t*uM.y); if(w<near){ near=w; tn=t; } if(d<t*uM.y*.35){ hit=true; tn=t; break; } t+=d*.74; if(t>end) break; }
  float cov=hit?1.:clamp(1.-near,0.,1.); if(cov<=.004) return vec4(0.);
  vec3 q=ro+rd*tn; vec2 e=vec2(1.,-1.)*1.3; vec3 n=normalize(e.xyy*solid(q+e.xyy)+e.yyx*solid(q+e.yyx)+e.yxy*solid(q+e.yxy)+e.xxx*solid(q+e.xxx)+1e-6), N=uR*n;
  float face=clamp(-dot(N,dW),0.,1.), rim=(1.-face)*(1.-face); vec3 L=normalize(vec3(-.48,-.78,-.62)), L2=normalize(vec3(.86,-.10,-.42)), rf=reflect(dW,N); float key=max(dot(N,L),0.), fill=max(dot(N,L2),0.), up=.5-.5*N.y, lum=dot(uC,vec3(.3,.59,.11));
  float s1=smoothstep(.86,.95,dot(rf,L)), s2=smoothstep(.90,.985,dot(rf,L2)), glint=smoothstep(.985,.998,dot(rf,normalize(vec3(-.30,-.88,-.38)))); vec3 bright=mix(min(uC*1.3+.05,vec3(1.)),vec3(1.),.45), c;
  if(uPass==3){ vec3 base=uC; if(uShape==1&&mouse(q.xy)>-10.5) base=lum>.55?vec3(.07):vec3(1.); float bl=dot(base,vec3(.3,.59,.11)); c=base*(.40+.52*key+.20*fill+.14*up)+vec3(1.)*(s1*.34+s2*.16+glint*.5)*mix(1.,.55,bl)+rim*.16; c=min(c,vec3(1.)); return vec4(c*cov,cov); }
  vec4 b=frost(uv+N.xy*26.*uPx/uScr,14.*uPx*uG.y+2.); vec3 deep=mix(uC*uC*.55+uC*.12,uC*.60,smoothstep(.55,.95,lum)); c=mix(deep,uC,clamp(-.12+.86*key+.34*up,0.,1.)); c=mix(c,bright,clamp(rim*.95+fill*.16,0.,1.)); float a=mix(.74,.94,clamp(rim*1.4+smoothstep(.5,.95,lum)*.45,0.,1.));
  vec4 r=vec4(c*a,a)+b*(1.-a); float sp=clamp(s1*.72+s2*.42+glint,0.,1.); r=mix(r,vec4(1.),sp); return r*cov; }
void main(){
  if(uKind==3){ o=mouse3(gl_FragCoord.xy/uScr)*uG.w; return; }
  float d8=mouse(vP), a8=exp(-pow(max(d8+uG.x*.5,0.)/uG.x,1.5))*uG.y*uG.w; o=vec4(0.,0.,0.,a8);
}`;
const more = (gl, prog, env) => {
  const P = prog(gl, XVS, XFS), u = P.u, va = gl.createVertexArray(), b = gl.createBuffer(); let half = null; gl.bindVertexArray(va); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW); { const l = gl.getAttribLocation(P.p, 'aP'); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 2, gl.FLOAT, false, 0, 0); } gl.bindVertexArray(null);
  function behind(t) { // what is drawn so far, at half size with smaller and smaller copies: the frosted glass reads it
      const w = Math.max(2, t.W >> 1), h = Math.max(2, t.H >> 1);
      if (!half || half.w !== w || half.h !== h) { if (half) { gl.deleteTexture(half.t); gl.deleteFramebuffer(half.f); } const x = gl.createTexture(), f = gl.createFramebuffer(); gl.bindTexture(gl.TEXTURE_2D, x); gl.texStorage2D(gl.TEXTURE_2D, Math.floor(Math.log2(Math.max(w, h))) + 1, gl.RGBA8, w, h); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, x, 0); half = { w, h, t: x, f }; }
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, t.ms); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, t.rf); gl.blitFramebuffer(0, 0, t.W, t.H, 0, 0, t.W, t.H, gl.COLOR_BUFFER_BIT, gl.NEAREST);
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, t.rf); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, half.f); gl.blitFramebuffer(0, 0, t.W, t.H, 0, 0, w, h, gl.COLOR_BUFFER_BIT, gl.LINEAR);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, half.t); gl.generateMipmap(gl.TEXTURE_2D); gl.bindFramebuffer(gl.FRAMEBUFFER, t.ms); gl.viewport(0, 0, t.W, t.H);
    }
  return { mouse(d) {
    const e = env(), { T, R, s, on } = d, m = rgb(d.c), shp = d.kind === 'classic' ? 1 : d.kind === 'hand' ? 2 : 0, far = 1 - on, c0 = shp === 2 ? [42, 142, 5] : [54, 96, 0], C = mulv(R, c0[0] * s, c0[1] * s, c0[2] * s), rad = shp === 2 ? 196 : 164, F = d.on3;
    gl.bindVertexArray(null); behind(e.t); e.on = 0; gl.useProgram(P.p); gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.bindVertexArray(va); gl.uniform4f(u.uE, ...e.E); gl.uniform2f(u.uComp, ...e.S); gl.uniform2f(u.uScr, ...e.S); gl.uniform1i(u.uBlur, 0); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, half.t); gl.uniform1f(u.uPx, s * e.k * 1.2); gl.uniform1i(u.uShape, shp); gl.uniform3f(u.uC, ...m);
    const piece = (kind, O, X, Y, Q, g, pass) => { gl.uniform1i(u.uKind, kind); gl.uniform1i(u.uPass, pass); gl.uniform3f(u.uO, ...O); gl.uniform3f(u.uX, ...X); gl.uniform3f(u.uY, ...Y); gl.uniform4f(u.uQ, ...Q); gl.uniform4f(u.uG, ...g); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); };
    if (F) piece(8, F.p, [F.M[0] * s, F.M[3] * s, F.M[6] * s], [F.M[1] * s, F.M[4] * s, F.M[7] * s], [-340, -270, 430, 560], [20 + 62 * far, (0.42 - 0.26 * far) * (d.dark === undefined ? 1 : d.dark), 0, 1], 1);
    gl.uniform3f(u.uT, ...T); gl.uniformMatrix3fv(u.uR, false, [R[0], R[3], R[6], R[1], R[4], R[7], R[2], R[5], R[8]]); gl.uniform2f(u.uM, s, 1 / (FOC * e.k)); piece(3, [T[0] + C[0], T[1] + C[1], T[2] + C[2]], [s, 0, 0], [0, s, 0], [-rad, -rad, rad, rad], [0, 1, 0, 1], d.kind === 'glass' ? 1 : 3); gl.enable(gl.DEPTH_TEST);
  } };
};
const mouseSet = [{ h: 'Mouse' }, { t: 'pick', k: 'mouse', label: 'Mouse', d: 'glass', opts: [['glass', 'Glass'], ['solid', 'Solid'], ['classic', 'Classic'], ['hand', 'Hand'], ['off', 'Hide']] }, { t: 'color', k: 'mouseC', label: 'Mouse colour', d: '#ffffff' }, { t: 'range', k: 'mouseS', label: 'Mouse size', d: 1, min: 0.5, max: 2.5, step: 0.05, f: 'pct' }, { t: 'range', k: 'm3d', label: '3D tilt', d: 1, min: 0, max: 1.6, step: 0.05, f: 'pct' }];
