// The shared part of the newer presets: solid sheets with thickness that can bend, studio light, soft shadows, words, and a background of their own.
// A preset only says what stands where at a moment (a list of plain things to draw); this draws it.
const { card, lerp, mod, clamp, seg, FW } = K, { sin, cos, min, max, floor, exp, PI, sqrt, ceil, abs, atan2, hypot, round, sign } = Math, FOC = typeof LENS === 'number' ? LENS : 1300, RAD = PI / 180;
const Rx = a => { const c = cos(a), s = sin(a); return [1, 0, 0, 0, c, -s, 0, s, c]; }, Ry = a => { const c = cos(a), s = sin(a); return [c, 0, s, 0, 1, 0, -s, 0, c]; }, Rz = a => { const c = cos(a), s = sin(a); return [c, -s, 0, s, c, 0, 0, 0, 1]; };
const mul2 = (A, B) => { const o = []; for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) o.push(A[r * 3] * B[c] + A[r * 3 + 1] * B[c + 3] + A[r * 3 + 2] * B[c + 6]); return o; }, mul = (...M) => M.reduce(mul2);
const mulv = (M, x, y, z) => [M[0] * x + M[1] * y + M[2] * z, M[3] * x + M[4] * y + M[5] * z, M[6] * x + M[7] * y + M[8] * z], add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], mixv = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
// halfway between two ways of being turned, kept square
const slerpM = (A, B, k) => { if (k <= 0) return A; if (k >= 1) return B; const x = mixv([A[0], A[3], A[6]], [B[0], B[3], B[6]], k), y = mixv([A[1], A[4], A[7]], [B[1], B[4], B[7]], k), l = hypot(...x) || 1, X = x.map(v => v / l), d = X[0] * y[0] + X[1] * y[1] + X[2] * y[2], y2 = add(y, X, -d), m = hypot(...y2) || 1, Y = y2.map(v => v / m), Z = [X[1] * Y[2] - X[2] * Y[1], X[2] * Y[0] - X[0] * Y[2], X[0] * Y[1] - X[1] * Y[0]]; return [X[0], Y[0], Z[0], X[1], Y[1], Z[1], X[2], Y[2], Z[2]]; };
const rgb = h => { const n = parseInt(String(h || '#888888').slice(1), 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; }, lumi = c => c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11;
// curves like the pen tool in After Effects
const bez = (a, b, c, d) => x => { x = clamp(x); let u = x; for (let i = 0; i < 8; i++) { const v = 1 - u, X = 3 * v * v * u * a + 3 * v * u * u * c + u * u * u - x, dX = 3 * v * v * a + 6 * v * u * (c - a) + 3 * u * u * (1 - c); if (abs(dX) < 1e-5) break; u = clamp(u - X / dX); } const v = 1 - u; return 3 * v * v * u * b + 3 * v * u * u * d + u * u * u; };
const spr = (t, w, z) => { if (t <= 0) return 0; z = min(z, 0.985); const d = w * sqrt(1 - z * z); return 1 - exp(-z * w * t) * (cos(d * t) + (z * w / d) * sin(d * t)); };
const arc = (A, B, C, D, u) => { const v = 1 - u, a = v * v * v, b = 3 * v * v * u, c = 3 * v * u * u, d = u * u * u; return [0, 1, 2].map(i => a * A[i] + b * B[i] + c * C[i] + d * D[i]); };
// k: 0 soft, 1 very snappy
const curves = v => { const k = clamp(v.snap), z = v.bounce; return { GO: bez(lerp(0.42, 0.84, k), 0, lerp(0.42, 0.10, k), 1), OUT: bez(lerp(0.22, 0.06, k), lerp(0.7, 0.98, k), lerp(0.36, 0.16, k), 1), IN: bez(lerp(0.5, 0.80, k), 0, lerp(0.8, 0.92, k), lerp(0.6, 0.30, k)), SOFT: bez(0.4, 0, 0.2, 1), hz: lerp(0.75, 1.15, k), damp: d => clamp(d + (0.5 - z) * 0.56, 0.24, 0.985) }; };
// a point of the page in this 3D space, at depth z, so that it is seen at x, y
const at = (x, y, z) => [x * (FOC + z) / FOC, y * (FOC + z) / FOC, z], seen = p => [p[0] * FOC / (FOC + p[2]), p[1] * FOC / (FOC + p[2])];
// the bend of a sheet, the same sum as on the graphics card: where height s (0..1) ends up, and which way it leans there
const bendAt = (H, b, s, g = 0) => { let h = 0, z = 0; for (let i = 0; i < 24; i++) { const q = (i + 0.5) / 24 * s, t = b[0] * q + b[1] * q * q + b[2] * q * q * q * g; h += cos(t); z += sin(t); } return [h * s * H / 24, z * s * H / 24, b[0] * s + b[1] * s * s + b[2] * s * s * s * g]; };
// the same for a sheet in a pile: d.pre = [cos, sin, x, y], d.lay = [size, length, layer]
const pileAt = (b, pre, lay, x, y) => { const X = lay[0] * (pre[0] * x + pre[1] * y) + pre[2], Y = lay[0] * (-pre[1] * x + pre[0] * y) + pre[3], S = Y / lay[1], u = clamp((abs(X) / 600 - 0.22) / 0.83), g = u * u * (3 - 2 * u), T = q => { const k = clamp((q - 0.95) / 0.95); return b[0] * q + b[1] * q * q + b[2] * g * k * k; }; let h = 0, z = 0; for (let i = 0; i < 26; i++) { const t = T((i + 0.5) / 26 * S); h += cos(t); z += sin(t); } const t = T(S); return [X, h * Y / 26 - sin(t) * lay[2], z * Y / 26 + cos(t) * lay[2]]; };
// is the background still the one the app starts with? Then the preset brings its own; whatever you choose yourself always wins
const ownBack = v => { if (v.bg === 'app') return false; try { const s = Packs.app.st(); if (s.clear) return false; if (v.bg === 'own') return true; const b = s.bgx; return !b || !b.type || (b.tpl === undefined && b.type !== 'solid' && b.type !== 'image'); } catch (e) { return true; } };

const MVS = `#version 300 es
precision highp float;
in vec4 aC, aN;
uniform mat3 uM; uniform vec3 uO; uniform vec4 uZ, uB, uW, uE; uniform vec3 uT; uniform vec2 uComp; uniform vec4 uPre, uLay; // sheets in a pile share one bent surface: how this one lies on it (turn, place), its size, the length the bend is measured on, its layer
out vec2 vP; out vec3 vN, vW;
float topAt(float x){ return uW.x==0.?uZ.z:uZ.z-uW.x*smoothstep(uW.y,uW.z,x); }
vec3 bend(vec2 p){
  if(uLay.w>.5){ vec2 P=uLay.x*vec2(uPre.x*p.x+uPre.y*p.y,-uPre.y*p.x+uPre.x*p.y)+uPre.zw; float S=P.y/uLay.y, g=smoothstep(.22,1.05,abs(P.x)/600.), h=0., z=0., t=0.;
    for(int i=0;i<26;i++){ float q=(float(i)+.5)/26.*S, k=clamp((q-.95)/.95,0.,1.); t=uB.x*q+uB.y*q*q+uB.z*g*k*k; h+=cos(t); z+=sin(t); } float k=clamp((S-.95)/.95,0.,1.); t=uB.x*S+uB.y*S*S+uB.z*g*k*k; h*=P.y/26.; z*=P.y/26.; return vec3(P.x,h-sin(t)*uLay.z,z+cos(t)*uLay.z); }
  float s=p.y/uZ.z, h=0., z=0., g=smoothstep(-.25,1.,p.x/uZ.x*uT.z);
  for(int i=0;i<10;i++){ float q=(float(i)+.5)*.1*s, t=uB.x*q+uB.y*q*q+uB.z*q*q*q*g; h+=cos(t); z+=sin(t); }
  h*=p.y*.1; z*=p.y*.1; float x=p.x;
  if(abs(uB.w)>1e-3){ float f=uB.w*p.x/uZ.x; x=sin(f)/uB.w*uZ.x; z+=(1.-cos(f))/uB.w*uZ.x; }
  return vec3(x,h+uZ.y,z); }
void main(){
  float r=uZ.w, x=aC.x*(uZ.x-r)+aC.y*r, i=aC.z*r; vec2 p=vec2(x,mix(i,topAt(x)-i,aC.w));
  vec3 q=bend(p), dx=normalize(bend(p+vec2(1.5,0.))-bend(p-vec2(1.5,0.))), dh=normalize(bend(p+vec2(0.,1.5))-bend(p-vec2(0.,1.5))), n=normalize(cross(dx,dh));
  q+=n*aN.w*uT.x*.5; vec3 m=aN.z!=0.?n*aN.z:normalize(dx*aN.x+dh*aN.y+1e-5);
  vP=p; vN=uM*vec3(m.x,-m.y,-m.z); vec3 w=uO+uT.y*(uM*vec3(q.x,-q.y,-q.z)); vW=w;
  float d=(${FOC}.+w.z)/${FOC}.; gl_Position=vec4((uE.x*d+uE.z*w.x)/uComp.x*2.-d, d-(uE.y*d+uE.z*w.y)/uComp.y*2., 1.0101*d-.1212, d); }`; // near .06, far 6

const MFS = `#version 300 es
precision highp float; precision highp int;
in vec2 vP; in vec3 vN, vW; out vec4 o;
uniform sampler2D uTex, uLogo; uniform int uMat, uPart; uniform vec4 uZ, uW; uniform vec3 uC, uC2; uniform vec4 uF, uK, uAo, uL, uR; // F: fog colour, amount. K: light, gloss, blur of the picture, opacity. R: glass rim width, strength, which way the back is printed, shine position
float sst(float a, float b, float x){ float u=clamp((x-a)/(b-a),0.,1.); return u*u*(3.-2.*u); }
float h1(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float box(vec2 p, vec2 b, float r){ vec2 q=abs(p)-b+r; return length(max(q,0.))+min(max(q.x,q.y),0.)-r; }
${typeof MOUSE_GL === 'string' ? `uniform int uShape; uniform vec4 uMo; uniform vec3 uMt; uniform mat3 uMr; ${MOUSE_GL}
// the shadow of the mouse: from this point of the sheet a ray goes to the lamp, and the closer it passes the mouse, the darker. Sharp where it touches, soft where the mouse is far away
float mouseShade(vec3 P, vec3 L){
  mat3 I=transpose(uMr); vec3 ro=I*(P-uMt)/uMo.x, rd=I*L, c0=uShape==2?vec3(42.,142.,5.):vec3(54.,96.,0.); float R=(uShape==2?172.:142.)+130.; vec3 oc=ro-c0; float B=dot(oc,rd), H=B*B-dot(oc,oc)+R*R; if(H<0.) return 0.; H=sqrt(H); float t=max(-B-H,1.5), e=-B+H, r=1.; if(e<=0.) return 0.;
  for(int i=0;i<34;i++){ float d=solid(ro+rd*t); r=min(r,.5+.5*d/(uMo.y*t+3.)); if(r<.004||t>e) break; t+=clamp(d*.8,3.,46.); }
  r=1.-clamp(r,0.,1.); r=r*r*(3.-2.*r); float d0=max(solid(ro),0.); return clamp(r*uMo.z+.34*exp(-d0/26.),0.,.86); }` : ''}
void main(){
  vec3 N=normalize(vN), V=normalize(vec3(0.,0.,-${FOC}.)-vW), R=reflect(-V,N); float f=max(dot(N,V),0.), fr=(1.-f)*(1.-f); fr*=fr;
  vec3 L=normalize(vec3(-.42,-.72,-.70)); float d=max(dot(N,L),0.), fill=max(dot(N,normalize(vec3(.75,-.05,-.6))),0.), up=.5-.5*N.y;
  // two soft boxes and a strip light, as a studio would have them
  float s1=sst(.80,.97,dot(R,normalize(vec3(-.25+uR.w,-.80,-.42)))), s2=sst(.90,.985,dot(R,normalize(vec3(.92,-.18,-.30+uR.w*.5)))), s3=sst(.955,.995,dot(R,normalize(vec3(-.55+uR.w,-.35,-.75))));
  float env=.75*s1+.45*s2+.35*s3; vec3 c; float a=uK.w;
  if(uMat==0){ // a printed flyer
    vec2 uv=vec2(vP.x/uZ.x*.5+.5,1.-vP.y/uZ.z); float sh=(.74+.40*d+.10*fill+.04*up)/1.05;
    if(uPart==2){ c=uC2*(.22+.62*up*up+.42*d)+env*.7+uC*.10; }
    else { if(uPart==1){ if(uR.z>1.5) uv=uv; else if(uR.z>.5) uv=vec2(1.-uv.x,uv.y); }
      if(uPart==1&&uR.z<.5) c=uC*(.62+.45*d+.12*fill)+env*.12*uK.y; else if(uPart==1&&uR.z>1.5) c=texture(uTex,vec2(uv.x,1.-uv.y),uK.z).rgb*sh+env*.30*uK.y; else c=texture(uTex,uv,uK.z).rgb*sh+(env*.30+fr*.10)*uK.y; }
    if(uR.x>0.&&uPart!=2){ // the clear edge of a glass card: the picture ends a little before the block does
      float e=-box(vP-vec2(0.,uZ.z*.5),vec2(uZ.x,uZ.z*.5),uZ.w), w=uR.x, k=1.-sst(w*.86,w,e), lip=exp(-e/(w*.13)), in1=exp(-abs(e-w)/(w*.09)); vec2 dr=normalize(vec2(vP.x/uZ.x,vP.y/uZ.z*2.-1.)+1e-4); float run=pow(max(.5+.5*sin(atan(dr.y+1.3e-3,dr.x+1.7e-3)*2.+1.1+uR.w*5.),0.),3.);
      vec3 g=mix(c*.55,uC2*(.16+.40*up+.30*d),.55); c=mix(c,g,k*uR.y); c+=uC2*uR.y*(lip*(.30+1.1*run+.8*env)+in1*(.10+.55*run)+k*.22*run); } }
  else if(uMat==1){ // soft satin plastic: pale where it looks at the light, deep where it turns down
    float v=clamp(vP.y/uZ.z,0.,1.), t=sst(.12,.95,v)*sst(-.15,.55,-N.z), dn=sst(.05,.85,N.y); if(uPart==2){ c=mix(uC*.75,uC2,.35+.5*up)*(.8+.3*d); }
    else { vec3 b=mix(uC,uC2,(uPart==1?.72:.86)*t); if(uPart==1) b=mix(uC,uC2,.55+.35*v); c=b*(.70+.34*d+.10*fill+.10*up); c=mix(c,uC*uC*.62+uC*.12,dn*(uPart==1?.25:.80)); c+=env*.16*uK.y+fr*.16*uC2;
      float e=-box(vP-vec2(0.,uZ.z*.5),vec2(uZ.x,uZ.z*.5),uZ.w); if(uW.x==0.) c+=exp(-e/5.)*.10*uC2;
      if(uL.z>0.&&uPart==0){ vec2 q=(vP-uL.xy)/uL.zw; if(q.x>0.&&q.y>0.&&q.x<1.&&q.y<1.){ vec4 t2=texture(uLogo,vec2(q.x,1.-q.y)); c=c*(1.-t2.a)+t2.rgb*(.78+.26*d); } } } }
  else if(uMat==2){ // brushed ribbon: colour on one side, silver on the other
    vec3 b=uPart==1?uC2:uC; float br=.5+.5*sin(R.y*4.2+R.x*2.3+uR.w*6.); c=b*(.34+.62*d+.22*fill)+mix(b,vec3(1.),.55)*(.55*env+.30*br*br*br*br); c+=(h1(vec2(floor(vP.x*.8),1.))-.5)*.03; }
  else if(uMat==3){ // clear glass block with a coloured heart
    float e=-box(vP-vec2(0.,uZ.z*.5),vec2(uZ.x,uZ.z*.5),uZ.w); float v=clamp(vP.y/uZ.z,0.,1.); vec3 b=mix(uC,uC2,v); c=b*(.55+.4*d+.25*up)+env*.5+exp(-e/7.)*(.5+.6*up)*mix(uC2,vec3(1.),.5); a*=mix(.72,1.,clamp(exp(-e/9.)+env,0.,1.)); }
  else if(uMat==5){ float d5=box(vP-vec2(0.,uZ.z*.5),vec2(uZ.x,uZ.z*.5)-uR.x,uR.x*.6), x5=clamp(.5-d5/(2.*uR.x),0.,1.); a*=x5*x5*(3.-2.*x5); o=vec4(uC*a,a); return; } // the soft shadow of a sheet, bent along with it
  else { c=uPart==0||uPart==1?uC*(.72+.34*d+.10*fill)+env*.10*uK.y:uC*.8; }
  if(uAo.w>0.){ float s=clamp((vP.y/uZ.z-uAo.x)/(uAo.y-uAo.x),0.,1.); c*=1.-uAo.w*s*s; }
${typeof MOUSE_GL === 'string' ? '  if(uMo.w>.5&&uPart!=2){ float ms=mouseShade(vW+N*2.,normalize(vec3(-.40,-.74,-.70))); c*=mix(vec3(1.),mix(vec3(.30),uC,.35),ms); }' : ''}
  c=mix(c*uK.x,uF.rgb,uF.a); c+=(h1(gl_FragCoord.xy)-.5)/255.; o=vec4(clamp(c,0.,1.)*a,a);
}`;

const QVS = `#version 300 es
in vec2 aP; uniform vec3 uO, uX, uY; uniform vec4 uE, uQ; uniform vec2 uComp; uniform int uKind; out vec2 vP;
void main(){ vec2 q=mix(uQ.xy,uQ.zw,aP); vP=q; if(uKind==0){ gl_Position=vec4(aP*2.-1.,0.,1.); vP=vec2(aP.x,1.-aP.y); return; }
  vec3 w=uO+uX*q.x+uY*q.y; float d=(${FOC}.+w.z)/${FOC}.; gl_Position=vec4((uE.x*d+uE.z*w.x)/uComp.x*2.-d, d-(uE.y*d+uE.z*w.y)/uComp.y*2., 1.0101*d-.1212, d); }`;
const QFS = `#version 300 es
precision highp float; precision highp int;
in vec2 vP; out vec4 o; uniform int uKind; uniform vec3 uC, uC2, uC3, uC4; uniform vec4 uG, uH, uI; uniform vec2 uScr; uniform sampler2D uTex;
float h1(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float box(vec2 p, vec2 b, float r){ vec2 q=abs(p)-b+r; return length(max(q,0.))+min(max(q.x,q.y),0.)-r; }
float blob(vec2 p, vec4 g){ vec2 q=(p-g.xy)/g.z; return exp(-dot(q,q)*2.2)*g.w; }
void main(){
  float n=(h1(gl_FragCoord.xy)-.5)/255.;
  if(uKind==0){ vec2 p=vP; float asp=uScr.x/uScr.y; vec2 q=vec2((p.x-.5)*asp,p.y-.5), dir=vec2(sin(uG.x),cos(uG.x)); float t=clamp(dot(q,dir)/(abs(dir.x)*asp+abs(dir.y))+.5,0.,1.); t=t*t*(3.-2.*t);
    vec3 c=mix(uC,uC2,t); c=mix(c,uC3,clamp(blob(q,uH),0.,1.)); c=mix(c,uC4,clamp(blob(q,uI),0.,1.)); float v=length(q/vec2(max(asp,1.),max(1./asp,1.)*1.)); c*=1.-uG.y*smoothstep(.25,.95,v); c+=n*1.6; o=vec4(clamp(c,0.,1.),1.)*uG.z; return; }
  if(uKind==1){ float d=box(vP,uG.xy,uH.x), s=uG.z, x=clamp(.5-d/(2.*s),0.,1.); float a=uG.w*x*x*(3.-2.*x); a+=a>0.?n:0.; a=max(a,0.); o=vec4(uC*a,a); return; }
  if(uKind==2){ vec4 t=texture(uTex,vP)*uG.w; o=t; return; }
  if(uKind==3){ float d=box(vP,uG.xy,uG.z), w=max(fwidth(d),1e-4), a=clamp(.5-d/w,0.,1.)*uG.w; if(uH.x>0.){ float e=clamp(.5-(abs(d+uH.x)-uH.x)/w,0.,1.); a=min(a,e*uG.w)+a*uH.y; } o=vec4(uC*a,a); return; }
  if(uKind==4){ float r=dot(vP,vP); float a=clamp(exp(-r*3.2)-.040,0.,1.)*uG.w; a=max(a+n*step(.002,a),0.); o=vec4(mix(uC,uC2,exp(-r*9.))*a,a); return; }
  if(uKind==6){ // a four-pointed star of glass
    vec2 p=abs(vP)+1e-4; float k=sqrt(p.x)+sqrt(p.y), w=max(fwidth(k),1e-4), a=clamp((1.-k)/w+.5,0.,1.); float side=vP.x*vP.y>0.?1.:.62, in1=smoothstep(.55,1.,k); vec3 c=mix(uC2,uC,side*.8)+.55*in1*uC2+.25*(1.-p.y); a*=uG.w; o=vec4(min(c,vec3(1.))*a,a); return; }
  if(uKind==5){ // the light that runs along an edge
    float d=box(vP,uG.xy,uH.x), a=exp(-abs(d)/uG.z)*uG.w, l=exp(-abs(d)/(uG.z*.16)); float k=.45+.55*sin(atan(vP.y/uG.y+1.3e-3,vP.x/uG.x+1.7e-3)*2.+uH.y); a=clamp(a*mix(.55,1.,k)+l*uG.w*.8*mix(.4,1.,k),0.,1.); o=vec4(mix(uC,uC2,clamp(l,0.,1.))*a,a*uH.z); return; }
}`;

function stage(gl, prog) {
  const P = prog(gl, MVS, MFS), Q = prog(gl, QVS, QFS), u = P.u, q = Q.u, words = new Map(); let env = null;
  // a rounded sheet, as columns: the corners are real shape and not cut out, so their edges stay smooth
  function mesh(NM, NV) {
    const C = [], NC = 9, V = [], I = { 0: [], 1: [], 2: [] }; for (let i = 0; i < NC; i++) { const a = PI / 2 * (1 - i / NC); C.push([-1, -sin(a), 1 - cos(a)]); } for (let i = 0; i <= NM; i++) C.push([-1 + 2 * i / NM, 0, 0]); for (let i = 1; i <= NC; i++) { const a = PI / 2 * i / NC; C.push([1, sin(a), 1 - cos(a)]); }
    const put = (c, v, n) => { V.push(...c, v, ...n); return V.length / 8 - 1; }, W = C.length;
    for (const part of [0, 1]) { const s = V.length / 8, z = part ? -1 : 1; for (const c of C) for (let j = 0; j <= NV; j++) put(c, j / NV, [0, 0, z, z]); for (let i = 0; i < W - 1; i++) for (let j = 0; j < NV; j++) { const a = s + i * (NV + 1) + j, b = a + 1, c = a + NV + 1, d = c + 1; I[part].push(...(part ? [a, b, c, b, d, c] : [a, c, b, b, c, d])); } }
    const ring = []; C.forEach(c => ring.push([c, 1, c[1], 1 - c[2]])); for (let j = NV; j >= 0; j--) ring.push([C[W - 1], j / NV, 1, 0]); for (let i = W - 1; i >= 0; i--) ring.push([C[i], 0, C[i][1], -(1 - C[i][2])]); for (let j = 0; j <= NV; j++) ring.push([C[0], j / NV, -1, 0]); let last = -1; for (const [c, v, x, y] of ring) { const a = put(c, v, [x, y, 0, 1]), b = put(c, v, [x, y, 0, -1]); if (last >= 0) I[2].push(last, a, last + 1, last + 1, a, b); last = a; }
    const va = gl.createVertexArray(); gl.bindVertexArray(va); const vb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(V), gl.STATIC_DRAW); for (const [n, o] of [['aC', 0], ['aN', 16]]) { const l = gl.getAttribLocation(P.p, n); if (l >= 0) { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 4, gl.FLOAT, false, 32, o); } }
    const all = [...I[0], ...I[1], ...I[2]], ib = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(all), gl.STATIC_DRAW); gl.bindVertexArray(null); return { va, r: [[0, I[0].length], [I[0].length, I[1].length], [I[0].length + I[1].length, I[2].length]] };
  }
  const FLAT = mesh(2, 2), SOFT = mesh(30, 34), qa = gl.createVertexArray(), qb = gl.createBuffer(); gl.bindVertexArray(qa); gl.bindBuffer(gl.ARRAY_BUFFER, qb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW); { const l = gl.getAttribLocation(Q.p, 'aP'); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 2, gl.FLOAT, false, 0, 0); } gl.bindVertexArray(null);
  const none = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, none); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
  const FONT = '"Inter Tight", "Inter", "Segoe UI", Arial, sans-serif', ready = f => { try { if (document.fonts.check(f)) return 1; document.fonts.load(f); } catch (e) {} return 0; };
  function word(s, w, c) { const f = `${w} 96px ${FONT}`, key = [s, w, c, ready(`${w} 96px "Inter Tight"`)].join('|'); let t = words.get(key); if (t) return t; const m = document.createElement('canvas'), x = m.getContext('2d'); x.font = f; const W = ceil(x.measureText(s).width) + 24; m.width = W; m.height = 132; x.font = f; x.fillStyle = c; x.textBaseline = 'middle'; x.fillText(s, 12, 70);
    const tx = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tx); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, m); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.generateMipmap(gl.TEXTURE_2D); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); if (words.size > 160) { for (const z of words.values()) gl.deleteTexture(z.t); words.clear(); } t = { t: tx, ar: W / 132 }; words.set(key, t); return t; }
  const useM = () => { if (env.on === 1) return; env.on = 1; gl.useProgram(P.p); gl.uniform4f(u.uE, ...env.E); gl.uniform2f(u.uComp, ...env.S); gl.uniform1i(u.uTex, 0); gl.uniform1i(u.uLogo, 1); };
  const useQ = () => { if (env.on === 2) return; env.on = 2; gl.useProgram(Q.p); gl.uniform4f(q.uE, ...env.E); gl.uniform2f(q.uComp, ...env.S); gl.uniform2f(q.uScr, ...env.S); gl.uniform1i(q.uTex, 0); gl.bindVertexArray(qa); gl.disable(gl.CULL_FACE); };
  const D = {
    slab(d, o) {
      useM(); const bent = d.pre || d.b && (d.b[0] || d.b[1] || d.b[2] || d.b[3]), G = bent || d.w ? SOFT : FLAT, tx = d.i >= 0 && o.texs.length ? o.texs[d.i % o.texs.length] : none, L = d.logo && o.pack.tex.logo, m = d.M; gl.bindVertexArray(G.va);
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, L ? L.t : none); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tx);
      gl.uniformMatrix3fv(u.uM, false, [m[0], m[3], m[6], m[1], m[4], m[7], m[2], m[5], m[8]]); gl.uniform3f(u.uO, ...d.p); gl.uniform4f(u.uZ, d.hw, d.h0 === undefined ? -d.H / 2 : d.h0, d.H, min(d.r, d.hw * 0.98, d.H * 0.49)); gl.uniform4f(u.uB, ...(d.b || [0, 0, 0, 0])); gl.uniform4f(u.uW, ...(d.w || [0, 0, 1, 0])); gl.uniform3f(u.uT, d.th || 0, d.s || 1, d.side || 1);
      gl.uniform4f(u.uPre, ...(d.pre || [1, 0, 0, 0])); gl.uniform4f(u.uLay, ...(d.lay || [1, 1, 0]), d.pre ? 1 : 0); gl.uniform1i(u.uMat, d.m || 0); if (u.uMo) { const z = env.mouse; if (z && !d.noM) { const R = z.R; gl.uniform4f(u.uMo, z.s, 0.21, 0.80, 1); gl.uniform1i(u.uShape, z.kind === 'classic' ? 1 : z.kind === 'hand' ? 2 : 0); gl.uniform3f(u.uMt, ...z.T); gl.uniformMatrix3fv(u.uMr, false, [R[0], R[3], R[6], R[1], R[4], R[7], R[2], R[5], R[8]]); } else gl.uniform4f(u.uMo, 1, 0, 0, 0); } gl.uniform3f(u.uC, ...(d.c || [1, 1, 1])); gl.uniform3f(u.uC2, ...(d.c2 || [1, 1, 1])); gl.uniform4f(u.uF, ...(d.fog || [0, 0, 0, 0])); gl.uniform4f(u.uK, d.lit === undefined ? 1 : d.lit, d.gl === undefined ? 1 : d.gl, d.lod || 0, d.a === undefined ? 1 : d.a); gl.uniform4f(u.uAo, ...(d.ao || [0, 1, 0, 0])); gl.uniform4f(u.uR, ...(d.rim || [0, 0]), d.back === 'same' ? 1 : d.back === 'read' ? 2 : 0, d.shine || 0);
      if (L) { const f = d.logo; let h = f[2], w = h * L.ar; if (w > f[3]) { w = f[3]; h = w / L.ar; } gl.uniform4f(u.uL, f[0] < 0 ? -d.hw + 60 : f[0] > 0 ? d.hw - 60 - w : -w / 2, f[1] < 0 ? 62 : f[1] * d.H - h / 2, w, h); } else gl.uniform4f(u.uL, 0, 0, 0, 0);
      const clear = d.a !== undefined && d.a < 0.999; gl.depthMask(!clear || !!d.solid); gl.enable(gl.CULL_FACE); gl.cullFace(gl.FRONT); for (const k of [2, 1, 0]) { if (k === 2 && !d.th) continue; gl.uniform1i(u.uPart, k); gl.drawElements(gl.TRIANGLES, G.r[k][1], gl.UNSIGNED_SHORT, G.r[k][0] * 2); } gl.depthMask(true); gl.disable(gl.CULL_FACE);
    },
    quad(kind, d, Z, C, g, h, i) { useQ(); gl.uniform1i(q.uKind, kind); const m = d.M || [1, 0, 0, 0, 1, 0, 0, 0, 1], s = d.s || 1; gl.uniform3f(q.uO, ...(d.p || [0, 0, 0])); gl.uniform3f(q.uX, m[0] * s, m[3] * s, m[6] * s); gl.uniform3f(q.uY, m[1] * s, m[4] * s, m[7] * s); gl.uniform4f(q.uQ, ...Z); gl.uniform3f(q.uC, ...C); gl.uniform4f(q.uG, ...g); gl.uniform4f(q.uH, ...(h || [0, 0, 0, 0])); gl.uniform4f(q.uI, ...(i || [0, 0, 1, 0])); if (d.c2) gl.uniform3f(q.uC2, ...d.c2); if (d.c3) gl.uniform3f(q.uC3, ...d.c3); if (d.c4) gl.uniform3f(q.uC4, ...d.c4); const flat = kind === 0 || d.over; if (flat) gl.disable(gl.DEPTH_TEST); gl.depthMask(false); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.depthMask(true); if (flat) gl.enable(gl.DEPTH_TEST); },
    bg(d) { D.quad(0, { c2: d.c2, c3: d.c3 || d.c2, c4: d.c4 || d.c }, [0, 0, 1, 1], d.c, [d.ang || 0, d.vig || 0, d.a === undefined ? 1 : d.a, 0], d.g1 || [0, 0, 1, 0], d.g2 || [0, 0, 1, 0]); },
    shade(d) { const e = d.soft * 1.05; D.quad(1, d, [-d.hw - e, -d.hh - e, d.hw + e, d.hh + e], d.c || [0, 0, 0], [d.hw, d.hh, d.soft, d.a], [d.r || 30, 0, 0, 0]); },
    glow(d) { D.quad(4, d, [-1, -1, 1, 1], d.c, [0, 0, 0, d.a]); },
    edge(d) { const e = d.soft * 5; if (d.add) gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_COLOR); D.quad(5, d, [-d.hw - e, -d.hh - e, d.hw + e, d.hh + e], d.c, [d.hw, d.hh, d.soft, d.a], [d.r || 30, d.turn || 0, 1, 0]); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); },
    star(d) { D.quad(6, d, [-1, -1, 1, 1], d.c, [0, 0, 0, d.a === undefined ? 1 : d.a]); },
    fresh() { gl.clear(gl.DEPTH_BUFFER_BIT); },
    bar(d) { D.quad(3, d, [-d.hw - 3, -d.hh - 3, d.hw + 3, d.hh + 3], d.c, [d.hw, d.hh, d.r === undefined ? min(d.hw, d.hh) : d.r, d.a === undefined ? 1 : d.a], [d.line || 0, d.fill || 0, 0, 0]); },
  };
  D.word = d => { useQ(); const t = word(d.t, d.w || 600, d.c); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t.t); const H = d.h * 1.72, W = H * t.ar, ax = d.ax === undefined ? 0.5 : d.ax, m = d.M || [1, 0, 0, 0, 1, 0, 0, 0, 1]; D.pic(d.p, m, (d.s || 1), W, H, ax, 0.53, d.a === undefined ? 1 : d.a, d.over); };
  D.logo = (d, o) => { const L = o.pack.tex.logo; if (!L) return; useQ(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, L.t); let h = d.h, w = h * L.ar; if (w > d.max) { w = d.max; h = w / L.ar; } D.pic(d.p, d.M || [1, 0, 0, 0, 1, 0, 0, 0, 1], 1, w, h, d.ax, d.ay, d.a === undefined ? 1 : d.a, 1); };
  D.pic = (p, m, s, W, H, ax, ay, a, over) => { const x = [m[0] * W * s, m[3] * W * s, m[6] * W * s], y = [m[1] * H * s, m[4] * H * s, m[7] * H * s]; gl.uniform1i(q.uKind, 2); gl.uniform3f(q.uO, p[0] - x[0] * ax - y[0] * ay, p[1] - x[1] * ax - y[1] * ay, p[2] - x[2] * ax - y[2] * ay); gl.uniform3f(q.uX, ...x); gl.uniform3f(q.uY, ...y); gl.uniform4f(q.uQ, 0, 0, 1, 1); gl.uniform4f(q.uG, 0, 0, 0, a); if (over) gl.disable(gl.DEPTH_TEST); gl.depthMask(false); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.depthMask(true); gl.enable(gl.DEPTH_TEST); };
  const extra = typeof more === 'function' ? more(gl, prog, () => env, D) : {}; Object.assign(D, extra);
  return {
    under(g, o, k, jx, jy) {
      env = { E: [o.ringX * k + jx, o.ringY * k + jy, o.ringS * k, 0], S: [o.W, o.H], on: 0, k: o.ringS * k, mouse: g.F.ops.find(d => d.k === 'mouse') }; gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(true);
      for (const d of g.F.ops) if (d.t0 !== 'over') D[d.k](d, o); gl.bindVertexArray(null); gl.disable(gl.CULL_FACE); gl.activeTexture(gl.TEXTURE0); gl.depthFunc(gl.LESS);
    },
    over(g, o, k, jx, jy, t) { let any = false; for (const d of g.F.ops) if (d.t0 === 'over') { if (!any) { any = true; env.on = 0; env.t = t; gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); } D[d.k](d, o); } gl.bindVertexArray(null); gl.activeTexture(gl.TEXTURE0); gl.depthFunc(gl.LESS); },
  };
}
// one thing for the app that holds everything of this moment. go: how far things have moved, for the motion blur
const frameOf = (ops, go = 0) => [{ ...card('scene', { dx: go }), gl: 1, F: { ops } }];
const frameSize = o => ({ W: (o.fitW || 980) / 0.92, H: o.room || 1400 });
// a logo in a corner of the page
const cornerLogo = (v, A) => { if (v.logoP === 'off') return []; const e = min(A.W, A.H) * 0.055, h = min(A.W, A.H) * 0.052 * v.logoS, x = v.logoP[1] === 'l' ? 0 : v.logoP[1] === 'r' ? 1 : 0.5, y = v.logoP[0] === 't' ? 0 : 1; return [{ k: 'logo', p: [(x - 0.5) * (A.W - 2 * e), (y - 0.5) * (A.H - 2 * e), 0], h, max: A.W * 0.5, ax: x, ay: y }]; };

/* ---- settings that several presets share ---- */
const pct = 'pct', deg = 'deg', R_ = (k, label, d, a, b, step, f) => ({ t: 'range', k, label, d, min: a, max: b, step, f }), C_ = (k, label, d) => ({ t: 'color', k, label, d }), P_ = (k, label, d, opts) => ({ t: 'pick', k, label, d, opts });
const looks = (L, ks) => ({ t: 'sets', label: 'Ready-made colours', look: 'dots', sets: L.map(([n, ...c]) => ({ n, v: Object.fromEntries(ks.map((k, i) => [k, c[i]])), a: c[1], b: c[0] })) });
const moves = (s = 0.8, b = 0.5) => [{ h: 'Movement' }, R_('snap', 'Snappy curve', s, 0, 1, 0.05, pct), R_('bounce', 'Bounce', b, 0, 1, 0.05, pct)];
const angles = (L, t, i, l) => [{ h: 'Camera angle' }, { t: 'sets', label: 'Ready-made angles', look: 'words', sets: L.map(([n, a, b, c]) => ({ n, v: { turn: a, tilt: b, lean: c } })) }, R_('turn', 'Turn', t, -60, 60, 1, deg), R_('tilt', 'Tilt', i, -45, 45, 1, deg), R_('lean', 'Lean', l, -45, 45, 1, deg)];
const place = [{ h: 'Position and size' }, R_('size', 'Size', 1, 0.4, 1.8, 0.02, pct), R_('x', 'Left or right', 0, -1, 1, 0.02, pct), R_('y', 'Up or down', 0, -1, 1, 0.02, pct)];
const logoSet = d => [{ h: 'Logo' }, { t: 'image', k: 'logo', label: 'Logo', brand: 1, tint: 'logoC' }, P_('logoC', 'Colour', 'own', [['own', 'Its own'], ['white', 'White'], ['black', 'Black'], ['off', 'Hide']]), P_('logoP', 'Place', d, [['tl', 'Top left'], ['tm', 'Top middle'], ['tr', 'Top right'], ['bl', 'Bottom left'], ['bm', 'Bottom middle'], ['br', 'Bottom right'], ['off', 'Hide']]), R_('logoS', 'Logo size', 1, 0.4, 3, 0.05, pct)];
const backSet = only => [{ h: 'Background' }, P_('bg', 'Its own background', 'auto', [['auto', 'Auto'], ['own', 'Always'], ['app', 'Never']]), { t: 'back' }, { t: 'solo', k: 'solo', label: only, d: true }];
