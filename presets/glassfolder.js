// Glass folder: a small mouse comes in and touches the folder, and it opens with your flyers. The frosted front blurs whatever is behind it.
// First the glass (drawn on the graphics card), then the movement, then the settings the app shows for it.
const { card, lerp, mod, clamp, seg, FW } = K, { sin, cos, min, max, floor, exp, PI, sqrt, ceil, abs } = Math;
const FOC = 1300, YB = 400, TALL = 742, LOW = 640, BACK = 800; // the folder in its own units: where the bottom edge is, and how high each panel goes
const VS = `#version 300 es
in vec2 aP; uniform vec3 uO, uX, uY; uniform vec4 uE; uniform vec2 uComp; uniform vec4 uQ; out vec2 vP;
void main(){ vec2 q=mix(uQ.xy,uQ.zw,aP); vP=q; vec3 p=uO+uX*q.x+uY*q.y; float w=(${FOC}.+p.z)/${FOC}.; vec2 c=uE.xy+uE.z*p.xy/w; gl_Position=vec4(vec2(c.x/uComp.x*2.-1.,1.-c.y/uComp.y*2.)*w,(p.z-1500.)/4000.*w,w); }`;
const FS = `#version 300 es
precision highp float; precision highp int;
in vec2 vP; out vec4 o;
uniform int uKind, uPass, uShape; // 0 glow, 1 back, 2 front, 3 mouse, 4 edge of the glass, 8 the mouse's shadow, 9 the shadow of a flyer
uniform vec3 uC; uniform vec4 uG; // colour; glass strength, blur, open 0..1, all of it
uniform vec4 uL; uniform float uLs, uPx; uniform vec2 uScr; uniform vec2 uLd; // logo box, logo strength, screen px per unit, light
uniform sampler2D uBlur, uLogo;
float sq(float x){ return x*x; }
float h1(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float box(vec2 p, vec2 b, float r){ vec2 q=abs(p)-b+r; return length(max(q,0.))+min(max(q.x,q.y),0.)-r; }
float shape(vec2 p, float hi, float lo){ // y goes up from the fold. A tall tab on the left, a slope, then the lower edge
  float T=box(p-vec2(0.,hi*.5),vec2(500.,hi*.5),74.); if(hi-lo<1.) return T;
  float dy=hi-lo; vec2 a=vec2(-70.,hi), n=normalize(vec2(dy,dy*1.04)); float s=dot(p-a,n), l=p.y-lo;   // s: right of the slope, l: above the low edge
  float R=34.; vec2 k=vec2(R-s,R-l); float wedge=min(max(-s,-l),0.); float cut=(s<R&&l<R)?length(max(k,0.))-R:max(-s,-l); cut=(s<R&&l<R)?cut:max(-s,-l);
  float b=-cut, r=36.; return min(-r,max(T,b))+length(max(vec2(r+T,r+b),0.)); }
float arrow(vec2 p){ vec2 v[3]=vec2[3](vec2(-40.,-76.),vec2(82.,46.),vec2(-70.,78.)); float d=dot(p-v[0],p-v[0]), s=1.;
  for(int i=0,j=2;i<3;j=i,i++){ vec2 e=v[j]-v[i], w=p-v[i], b=w-e*clamp(dot(w,e)/dot(e,e),0.,1.); d=min(d,dot(b,b)); bvec3 c=bvec3(p.y>=v[i].y,p.y<v[j].y,e.x*w.y>e.y*w.x); if(all(c)||all(not(c))) s=-s; }
  float a=s*sqrt(d)-27., b=58.-length(p-vec2(20.,132.)), h=max(26.-abs(a-b),0.)/26.; return max(a,b)+h*h*6.5; } // a round triangle with a soft bite out of its base
float seg2(vec2 p, vec2 a, vec2 b){ vec2 q=p-a, e=b-a; return length(q-e*clamp(dot(q,e)/dot(e,e),0.,1.)); }
float smin(float a, float b, float k){ float h=max(k-abs(a-b),0.)/k; return min(a,b)-h*h*k*.25; }
float poly(vec2 p){ vec2 v[7]=vec2[7](vec2(6.,8.),vec2(6.,176.),vec2(47.,137.),vec2(73.,200.),vec2(101.,188.),vec2(75.,126.),vec2(130.,126.)); float d=1e9, s=1.;
  for(int i=0,j=6;i<7;j=i,i++){ vec2 e=v[j]-v[i], w=p-v[i], b=w-e*clamp(dot(w,e)/dot(e,e),0.,1.); d=min(d,dot(b,b)); bvec3 c=bvec3(p.y>=v[i].y,p.y<v[j].y,e.x*w.y>e.y*w.x); if(all(c)||all(not(c))) s=-s; } return s*sqrt(d)-8.; }
float hand(vec2 p){ p-=vec2(0.,26.); float f=seg2(p,vec2(0.),vec2(0.,120.))-25.; f=min(f,seg2(p,vec2(47.,70.),vec2(47.,130.))-23.); f=min(f,seg2(p,vec2(90.,80.),vec2(90.,130.))-22.); f=min(f,seg2(p,vec2(130.,96.),vec2(128.,140.))-20.);
  float m=box(p-vec2(62.,160.),vec2(86.,56.),46.); f=smin(f,m,14.); float th=seg2(p,vec2(-66.,104.),vec2(-14.,170.))-23.; f=smin(f,th,26.); return min(f,smin(m,box(p-vec2(66.,212.),vec2(62.,34.),18.),20.)); }
float mouse(vec2 p){ return uShape==1?poly(p):uShape==2?hand(p):arrow(p-vec2(48.,102.)); } // the tip is always at 0,0
uniform vec3 uO, uX, uY, uT; uniform mat3 uR; uniform vec2 uM; // where the mouse's tip is, how it is turned, its size, and how wide a pixel is
float cap3(vec3 p, vec3 a, vec3 b, float r){ vec3 q=p-a, e=b-a; return length(q-e*clamp(dot(q,e)/dot(e,e),0.,1.))-r; }
float box3(vec3 p, vec3 b, float r){ vec3 q=abs(p)-b+r; return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-r; }
float solid(vec3 p){
  if(uShape==2){ p-=vec3(0.,26.,0.); float f=cap3(p,vec3(0.,0.,0.),vec3(0.,122.,4.),25.); f=min(f,cap3(p,vec3(47.,74.,5.),vec3(47.,132.,8.),23.5)); f=min(f,cap3(p,vec3(90.,84.,7.),vec3(90.,134.,9.),22.5)); f=min(f,cap3(p,vec3(130.,100.,9.),vec3(128.,142.,10.),20.5));
    float m=box3(p-vec3(62.,166.,7.),vec3(87.,52.,29.),28.); m=smin(m,box3(p-vec3(66.,214.,7.),vec3(62.,34.,25.),18.),22.); f=smin(f,m,11.); return smin(f,cap3(p,vec3(-64.,106.,10.),vec3(-10.,174.,10.),23.),20.); }
  float d=mouse(p.xy), r=uShape==1?9.:22., h=uShape==1?15.+7.*(1.-exp(min(d,0.)/20.)):3.+19.*(1.-exp(min(d,0.)/30.)); vec2 q=vec2(d+r,abs(p.z)-h); return min(max(q.x,q.y),0.)+length(max(q,0.))-r; }
vec4 mouse3(vec2 uv); uniform float uMsh;
// the real shadow of the mouse on the glass: a ray from this point to the lamp, darker the closer it passes the mouse
float mouseShade(vec3 P, vec3 L){
  mat3 I=transpose(uR); vec3 ro=I*(P-uT)/uM.x, rd=I*L, c0=uShape==2?vec3(42.,142.,5.):vec3(54.,96.,0.); float R=(uShape==2?172.:142.)+130.; vec3 oc=ro-c0; float B=dot(oc,rd), H=B*B-dot(oc,oc)+R*R; if(H<0.) return 0.; H=sqrt(H); float t=max(-B-H,1.5), e=-B+H, r=1.; if(e<=0.) return 0.;
  for(int i=0;i<34;i++){ float d=solid(ro+rd*t); r=min(r,.5+.5*d/(.21*t+3.)); if(r<.004||t>e) break; t+=clamp(d*.8,3.,46.); }
  r=1.-clamp(r,0.,1.); r=r*r*(3.-2.*r); float d0=max(solid(ro),0.); return clamp(r*.80+.34*exp(-d0/26.),0.,.86); }
float sd(vec2 p){ return uKind==8?mouse(p):uKind==1?shape(p,${BACK}.,${BACK}.-1e-3):shape(p,${TALL}.,${LOW}.); }
vec4 frost(vec2 uv, float r){ vec4 s=vec4(0.); float n=0.; float a=h1(gl_FragCoord.xy)*6.2832; vec2 px=r/uScr; float lod=max(0.,log2(max(r,1.)*.36)-1.);
  for(int i=0;i<20;i++){ float f=(float(i)+.5)/20., q=sqrt(f), t=a+float(i)*2.39996; float w=exp(-2.2*f); s+=w*textureLod(uBlur,uv+vec2(cos(t),sin(t))*q*px,lod); n+=w; } return s/n; }
vec4 mouse3(vec2 uv){
  mat3 I=transpose(uR); vec3 cam=vec3(0.,0.,-1300.), dW=normalize(uO+uX*vP.x+uY*vP.y-cam), ro=I*(cam-uT)/uM.x, rd=I*dW, c0=uShape==2?vec3(42.,142.,5.):vec3(54.,96.,0.); float R0=uShape==2?172.:142.;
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
  vec2 p=vP; vec3 hi=mix(min(uC*1.35+.06,vec3(1.)),vec3(1.),.42), deep=uC*uC*.34+uC*.10;
  if(uKind==0){ vec2 q=p; float g=exp(-dot(q/vec2(980.,640.),q/vec2(980.,640.))*1.7)*(q.y>0.?1.:exp(q.y/420.)), l=exp(-abs(q.y)/90.)*exp(-q.x*q.x/1.6e6)*.55; float a=clamp((g+l)*uG.x,0.,.95)*uG.w; a+=(h1(gl_FragCoord.xy)-.5)/255.; o=vec4(mix(uC*.92,hi,.35*l)*a,a); return; }
  if(uKind==9){ float d9=box(p,uG.xy,26.), a9=uG.w*(1.-smoothstep(-uG.z,uG.z,d9)); o=vec4(0.,0.,0.,a9*a9/max(uG.w,.001)); return; }
  if(uKind==8){ float d8=mouse(p), a8=exp(-pow(max(d8+uG.x*.5,0.)/uG.x,1.5))*uG.y*uG.w; o=vec4(0.,0.,0.,a8); return; }
  float d=sd(p), aa=max(fwidth(d),1e-4), cov=clamp(.5-d/aa,0.,1.)*uG.w; if(cov<=.001) discard;
  if(uPass==0){ o=vec4(0.,0.,0.,cov); return; }
  vec2 e=vec2(1.5,0.); vec2 n=normalize(vec2(sd(p+e.xy)-sd(p-e.xy),sd(p+e.yx)-sd(p-e.yx))+1e-5); float dn=max(-d,0.), li=dot(n,uLd), thin=2.7, wide=15.;
  float lip=exp(-pow(dn/thin,1.6))*(.50+.75*max(li,0.)+.45*max(-li,0.)), soft=exp(-dn/wide)*(.10+.42*max(li,0.)+.20*max(-li,0.)); vec3 c; float a;
  if(uKind==4){ a=.62; c=mix(uC*.62,hi,clamp(lip+.25*max(li,0.),0.,1.)); o=vec4(c*a,a)*cov; return; }
  float g=h1(floor(gl_FragCoord.xy))-.5;
  if(uKind==1){ float v=clamp(p.y/${BACK}.,0.,1.), sw=exp(-sq((p.x*.8+p.y*.55-520.-420.*uG.z)/300.)); c=mix(deep,uC,smoothstep(-.1,.95,v)*.9+.1); c=mix(c,hi,.30*sw+soft*.7+lip*.85); a=.965; c+=g*.012; o=vec4(c*a,a)*cov; return; }
  vec2 uv=gl_FragCoord.xy/uScr; float bend=exp(-dn/30.)*14.*uPx; vec2 off=vec2(n.x,n.y)*bend/uScr;
  float v=clamp(p.y/${TALL}.,0.,1.), rad=mix(46.,22.,smoothstep(.55,1.,v))*uG.y; vec4 b=frost(uv+off,rad*uPx+1.);
  float sheen=exp(-sq((p.x*.75+p.y*.62-60.-620.*uG.z)/250.)), dark=exp(-sq((p.x*.9+p.y*.45+60.-260.*uG.z)/230.))*(1.-v*.55);
  vec3 t=mix(uC*.80,mix(uC,hi,.34),smoothstep(0.,1.,v)); t=mix(t,hi,.20*sheen); t=mix(t,deep,.42*dark); a=uG.x; vec3 bl=b.rgb*1.06;
  vec4 r=vec4(t*a+bl*(1.-a),a+b.a*(1.-a)); r.rgb=mix(r.rgb,mix(hi,vec3(1.),.25)*r.a,clamp(soft*.55+lip*.92,0.,1.)); r.a=mix(r.a,1.,clamp(lip,0.,1.)); r.rgb+=g*.022*r.a;
  if(uLs>0.){ vec2 q=(p-uL.xy)/uL.zw; if(q.x>0.&&q.y>0.&&q.x<1.&&q.y<1.){ vec4 t2=texture(uLogo,vec2(q.x,1.-q.y))*uLs; r=vec4(t2.rgb+r.rgb*(1.-t2.a),t2.a+r.a*(1.-t2.a)); } }
  if(uMsh>.5){ float ms=mouseShade(uO+uX*vP.x+uY*vP.y,normalize(vec3(-.40,-.74,-.70))); r.rgb*=mix(vec3(1.),mix(vec3(.28),uC,.30),ms); }
  o=r*cov;
}`;

const mulv = (M, x, y, z) => [M[0] * x + M[1] * y + M[2] * z, M[3] * x + M[4] * y + M[5] * z, M[6] * x + M[7] * y + M[8] * z];
const rgb = h => { const n = parseInt(String(h || '#37d67a').slice(1), 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; };
const sheet = (F, a, z, S) => { const c = cos(a), s = sin(a), o = mulv(F.M, 0, YB, z), x = mulv(F.M, 1, 0, 0), y = mulv(F.M, 0, -c, s); return [[F.p[0] + o[0] * S, F.p[1] + o[1] * S, F.p[2] + o[2] * S], x.map(v => v * S), y.map(v => v * S)]; };
  function stage(gl, prog) {
    const P = prog(gl, VS, FS), u = P.u, va = gl.createVertexArray(), b = gl.createBuffer(); gl.bindVertexArray(va); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW); const l = gl.getAttribLocation(P.p, 'aP'); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 2, gl.FLOAT, false, 0, 0); gl.bindVertexArray(null);
    let half = null; const none = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, none); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
    function behind(t) { // what is drawn so far, at half size with smaller and smaller copies: the frosted glass reads it
      const w = Math.max(2, t.W >> 1), h = Math.max(2, t.H >> 1);
      if (!half || half.w !== w || half.h !== h) { if (half) { gl.deleteTexture(half.t); gl.deleteFramebuffer(half.f); } const x = gl.createTexture(), f = gl.createFramebuffer(); gl.bindTexture(gl.TEXTURE_2D, x); gl.texStorage2D(gl.TEXTURE_2D, Math.floor(Math.log2(Math.max(w, h))) + 1, gl.RGBA8, w, h); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, x, 0); half = { w, h, t: x, f }; }
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, t.ms); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, t.rf); gl.blitFramebuffer(0, 0, t.W, t.H, 0, 0, t.W, t.H, gl.COLOR_BUFFER_BIT, gl.NEAREST);
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, t.rf); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, half.f); gl.blitFramebuffer(0, 0, t.W, t.H, 0, 0, w, h, gl.COLOR_BUFFER_BIT, gl.LINEAR);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, half.t); gl.generateMipmap(gl.TEXTURE_2D); gl.bindFramebuffer(gl.FRAMEBUFFER, t.ms); gl.viewport(0, 0, t.W, t.H);
    }
    // one flat piece of glass. O: its fold in the world, X and Y: its own directions
    function piece(kind, O, X, Y, Q, c, g, pass) {
      gl.uniform1i(u.uKind, kind); gl.uniform3f(u.uO, ...O); gl.uniform3f(u.uX, ...X); gl.uniform3f(u.uY, ...Y); gl.uniform4f(u.uQ, ...Q); gl.uniform3f(u.uC, ...c); gl.uniform4f(u.uG, ...g);
      if (pass === 2) { gl.uniform1i(u.uPass, 0); gl.blendFunc(gl.ZERO, gl.ONE_MINUS_SRC_ALPHA); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.uniform1i(u.uPass, 1); gl.blendFunc(gl.ONE, gl.ONE); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); }
      else { gl.uniform1i(u.uPass, pass === 3 ? 3 : 1); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
    }
    function begin(o, k, jx, jy) { gl.useProgram(P.p); gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.bindVertexArray(va); gl.uniform4f(u.uE, o.ringX * k + jx, o.ringY * k + jy, o.ringS * k, 0); gl.uniform2f(u.uComp, o.W, o.H); gl.uniform2f(u.uScr, o.W, o.H); gl.uniform1i(u.uBlur, 0); gl.uniform1i(u.uLogo, 1); gl.uniform2f(u.uLd, -0.42, 0.907); gl.uniform1f(u.uLs, 0); gl.uniform1i(u.uShape, 0); }
    const sheet = (F, a, z, S) => { const c = Math.cos(a), s = Math.sin(a), o = mulv(F.M, 0, YB, z), x = mulv(F.M, 1, 0, 0), y = mulv(F.M, 0, -c, s); return [[F.p[0] + o[0] * S, F.p[1] + o[1] * S, F.p[2] + o[2] * S], x.map(v => v * S), y.map(v => v * S)]; };
    const px = (F, o, k) => F.S * o.ringS * k * 0.62;
    return {
      // before the flyers: the glow and the back of the folder
      under(q, o, k, jx, jy) {
        const F = q.F, S = F.S, f = o.pack.v, c1 = rgb(f.c1), A = q.a === undefined ? 1 : q.a; begin(o, k, jx, jy); gl.uniform1f(u.uPx, px(F, o, k));
        if (f.glow > 0) piece(0, [F.p[0], F.p[1] - 230 * S, F.p[2] + 260], [S, 0, 0], [0, -S, 0], [-2200, -1700, 2200, 2000], c1, [f.glow * (0.92 + 0.3 * clamp(F.op) + 0.45 * F.kick), 0, 0, A]);
        const Q = [-520, -20, 520, BACK + 20]; { const [O, X, Y] = sheet(F, F.fb, 34, S); piece(4, O, X, Y, [-520, -20, 520, TALL + 20], c1, [0, 0, F.op, 0], 1); }
        for (const z of [30, 22]) { const [O, X, Y] = sheet(F, F.fb, z, S); piece(1, O, X, Y, Q, z === 30 ? c1.map(v => v * 0.55) : c1, [0, 0, F.op, A]); }
        gl.bindVertexArray(null);
      },
      // after the flyers: the frosted front with the logo, then the mouse
      over(q, o, k, jx, jy, t) {
        const F = q.F, S = F.S, f = o.pack.v, L = o.pack.tex.logo, c2 = rgb(f.c2), A = q.a === undefined ? 1 : q.a, P1 = px(F, o, k), blur = () => { gl.bindVertexArray(null); behind(t); begin(o, k, jx, jy); gl.uniform1f(u.uPx, P1); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, half.t); };
        begin(o, k, jx, jy); gl.enable(gl.DEPTH_TEST); gl.depthMask(false); for (const h of F.sh) if (h.a > 0.01) { const X = mulv(h.M, 1, 0, 0), Y = mulv(h.M, 0, 1, 0), Z = mulv(h.M, 0, 0, 1), g = 30 * S; piece(9, [h.at[0] + Y[0] * g + Z[0] * 4.5 * S, h.at[1] + Y[1] * g + Z[1] * 4.5 * S, h.at[2] + Y[2] * g + Z[2] * 4.5 * S], X, Y, [-h.w - 90 * S, -h.h - 90 * S, h.w + 90 * S, h.h + 90 * S], [0, 0, 0], [h.w - 6 * S, h.h - 6 * S, 62 * S, 0.62 * h.a * A], 1); } gl.disable(gl.DEPTH_TEST); gl.depthMask(true);
        blur(); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, L ? L.t : none);
        const Q = [-520, -20, 520, TALL + 20], G = [f.tint, f.frost, F.op, A]; { const [O, X, Y] = sheet(F, -F.fa, -12, S); piece(4, O, X, Y, Q, c2, G, 2); }
        const [O, X, Y] = sheet(F, -F.fa, -26, S); if (L) { let h = 116 * f.logoS, w = h * L.ar; if (w > 860) { w = 860; h = w / L.ar; } if (h > 560) { h = 560; w = h * L.ar; } const at = f.logoP; gl.uniform4f(u.uL, at === 'left' ? -424 : at === 'right' ? 424 - w : -w / 2, at === 'mid' ? 318 - h / 2 : 72, w, h); gl.uniform1f(u.uLs, 1); } const Mo = f.mouse !== 'off' && F.ms; if (Mo) { const R = Mo.R; gl.uniform1i(u.uShape, f.mouse === 'classic' ? 1 : f.mouse === 'hand' ? 2 : 0); gl.uniform3f(u.uT, ...Mo.T); gl.uniformMatrix3fv(u.uR, false, [R[0], R[3], R[6], R[1], R[4], R[7], R[2], R[5], R[8]]); gl.uniform2f(u.uM, Mo.s * S, 1); gl.uniform1f(u.uMsh, 1); } piece(2, O, X, Y, Q, c2, G, 2); gl.uniform1f(u.uMsh, 0); gl.uniform1f(u.uLs, 0);
        if (f.mouse !== 'off' && F.ms) {
          const { T, R, s, on } = F.ms, g = s * S, m = rgb(f.mouseC), shp = f.mouse === 'classic' ? 1 : f.mouse === 'hand' ? 2 : 0, far = 1 - on, c0 = shp === 2 ? [42, 142, 5] : [54, 96, 0], C = mulv(R, c0[0] * g, c0[1] * g, c0[2] * g), rad = shp === 2 ? 196 : 164; blur(); gl.uniform1i(u.uShape, shp);
          gl.uniform3f(u.uT, ...T); gl.uniformMatrix3fv(u.uR, false, [R[0], R[3], R[6], R[1], R[4], R[7], R[2], R[5], R[8]]); gl.uniform2f(u.uM, g, 1 / (FOC * o.ringS * k));
          piece(3, [T[0] + C[0], T[1] + C[1], T[2] + C[2]], [g, 0, 0], [0, g, 0], [-rad, -rad, rad, rad], m, G, f.mouse === 'glass' ? 1 : 3);
        }
        gl.bindVertexArray(null); gl.activeTexture(gl.TEXTURE0);
      },
    };
  }

/* ---- the movement ---- */
const Rx = a => { const c = cos(a), s = sin(a); return [1, 0, 0, 0, c, -s, 0, s, c]; }, Ry = a => { const c = cos(a), s = sin(a); return [c, 0, s, 0, 1, 0, -s, 0, c]; }, Rz = a => { const c = cos(a), s = sin(a); return [c, -s, 0, s, c, 0, 0, 0, 1]; };
const mul2 = (A, B) => { const o = []; for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) o.push(A[r * 3] * B[c] + A[r * 3 + 1] * B[c + 3] + A[r * 3 + 2] * B[c + 6]); return o; }, mul = (...M) => M.reduce(mul2), RAD = PI / 180;
const pose = (i, M, p, o) => card(i, { dx: p[0], thT: p[1], lift: p[2], tiltX: Math.asin(clamp(-M[5], -1, 1)), tiltY: Math.atan2(M[2], M[8]), thB: Math.atan2(M[3], M[4]), bow: 0, bk: 1, ...o });
const bez = (a, b, c, d) => x => { x = clamp(x); let u = x; for (let i = 0; i < 8; i++) { const v = 1 - u, X = 3 * v * v * u * a + 3 * v * u * u * c + u * u * u - x, dX = 3 * v * v * a + 6 * v * u * (c - a) + 3 * u * u * (1 - c); if (abs(dX) < 1e-5) break; u = clamp(u - X / dX); } const v = 1 - u; return 3 * v * v * u * b + 3 * v * u * u * d + u * u * u; };
const spr = (t, w, z) => { if (t <= 0) return 0; const d = w * sqrt(1 - z * z); return 1 - exp(-z * w * t) * (cos(d * t) + (z * w / d) * sin(d * t)); };
// a path through space with two handles, like the pen tool
const arc = (A, B, C, D, u) => { const v = 1 - u, a = v * v * v, b = 3 * v * v * u, c = 3 * v * u * u, d = u * u * u; return [0, 1, 2].map(i => a * A[i] + b * B[i] + c * C[i] + d * D[i]); };
// few flyers: all of them. Many: at least four, or half of them
const auto = n => (n <= 6 ? max(1, n) : clamp(ceil(n / 2), 4, 7));
// a hand of n cards, the front one first: how far to the side, how high, how much it leans
const fanOf = n => { const X = [0, 0, 150, 252, 290, 326, 352, 376][n], A = [0, 0, 0.22, 0.42, 0.48, 0.54, 0.58, 0.62][n], drop = [0, 0, 40, 104, 142, 182, 206, 226][n], top = 840 + 4 * n, L = Array.from({ length: n }, (_, i) => (n < 2 ? 0 : -1 + 2 * i / (n - 1))); return L.sort((a, b) => abs(a) - abs(b) || a - b).map(u => [u * X, top - drop * u * u, u * A - 0.03]); };
const HIT = { logo: [-250, 250], mid: [40, 330], right: [330, 250] };
function make(o, v) {
  const real = o.real || o.n, FH = o.FH, sp = o.speed, q0 = min(real, +v.per || auto(real)), C = max(1, ceil(real / q0)), fan = fanOf(q0), hasM = v.mouse !== 'off';
  // the curves: k = 0 is soft, 1 is very snappy
  const K1 = clamp(v.snap), GO = bez(lerp(0.42, 0.84, K1), 0, lerp(0.42, 0.10, K1), 1), OUT = bez(lerp(0.22, 0.06, K1), lerp(0.7, 0.98, K1), lerp(0.36, 0.16, K1), 1), DIVE = bez(lerp(0.5, 0.78, K1), 0, lerp(0.8, 0.90, K1), lerp(0.6, 0.38, K1)), SOFT = bez(0.4, 0, 0.2, 1), hz = lerp(0.78, 1.12, K1), damp = z => clamp(z + (0.5 - v.bounce) * 0.56, 0.24, 0.97);
  const back = (x, amt) => x * x * ((amt + 1) * x - amt); // leans the other way first, then goes
  const c1 = 0.74 * sp, op = c1 + 0.02 * sp, E = 1.72 * sp + o.hold, c2 = E + 0.62 * sp, cl = c2 + 0.04 * sp, P = c2 + 1.26 * sp, D = P * C;
  const AW = (o.fitW || 980) * 0.97, AH = (o.room || (o.fitH || 760) * 1.2) * 0.86, fu = min(440 / FW, 570 / FH) * v.fSize * [0, 1.2, 1.06, 1, 0.93, 0.87, 0.82, 0.78][q0]; let S = min(AW / 840, AH / 880), XO = 0, YO = 0, box = null;
  { const M = mul(Ry(v.turn * RAD), Rx(v.tilt * RAD), Rz(v.lean * RAD)); for (let n = 0; n < 7; n++) { let a = 1e9, b = -1e9, c = 1e9, d = -1e9; const see = w => { const z = (FOC + 800 + w[2] * S) / FOC, x = (XO + w[0]) * S / z, y = (YO + w[1]) * S / z; a = min(a, x); b = max(b, x); c = min(c, y); d = max(d, y); };
      for (const x of [-500, 500]) { for (const h of [0, 1]) { const f = -0.36; see(mulv(M, x, YB - h * TALL * cos(f), -30 + h * TALL * sin(f))); } see(mulv(M, x, YB - BACK * cos(0.33), 30 + BACK * sin(0.33))); }
      for (const g of fan) { const Mc = mul(M, Rz(g[2])), at = mulv(M, g[0] * v.fSpread, YB - g[1] * v.fUp, -20); for (const x of [-1, 1]) for (const y of [-1, 1]) { const w = mulv(Mc, x * FW * fu / 2, y * FH * fu / 2, 0); see([at[0] + w[0], at[1] + w[1], at[2] + w[2]]); } }
      box = [a, b, c, d]; XO -= (a + b) / 2 * 1.615 / S; YO -= (c + d) / 2 * 1.615 / S; if (n < 6) S *= clamp(min(AW / (b - a), AH / (d - c)), 0.5, 2); } }
  const ms = v.mouseS * 0.52, HX = (o.fitW || 980) / 1.84 - 95 * S * ms, HY = (o.room || 1400) / 2 - 150 * S * ms, LOWY = min(box[3], HY / 0.94), RIGHT = min(box[1], HX / 0.80); S *= v.size; const fs = fu * S, X0 = v.x * AW * 0.9, Y0 = v.y * AH * 0.9, world = (x, y, z) => [X0 + x * v.size * (FOC + z) / FOC, Y0 + y * v.size * (FOC + z) / FOC, z], hit = HIT[v.where] || HIT.mid, press = m => { const a = c => DIVE(seg(m, c - 0.07 * sp, c)) * (1 - OUT(seg(m, c + 0.03 * sp, c + 0.30 * sp))); return a(c1) + a(c2); };
  // everything about the folder at moment m of one opening
  function body(m) {
    const tt = (m - op) / sp, shut = DIVE(seg(m, cl + 0.18 * sp, cl + 0.46 * sp)), swing = GO(seg(m, cl + 0.02 * sp, cl + 0.62 * sp)), a = spr(tt, 8.4 * hz, damp(0.70)) * (1 - swing), flap = spr(tt, 11.5 * hz, damp(0.50)) * (1 - shut), pr = press(m), live = SOFT(seg(m, op + 0.4 * sp, op + 1.2 * sp)) * (1 - SOFT(seg(m, E - 0.1 * sp, c2 + 0.2 * sp)));
    const near = GO(seg(m, 0.16 * sp, c1 - 0.04 * sp)) * (1 - OUT(seg(m, op, op + 0.3 * sp))), land = cl + 0.46 * sp, th = (m - land) / sp, thud = th > 0 ? exp(-6.5 * th) * sin(15 * th) * (1 - SOFT(seg(m, P - 0.24 * sp, P))) : 0, burst = tt > 0 ? exp(-7 * tt) * sin(min(PI, 16 * tt)) : 0;
    const hx = hit[0] / 500, M = mul(Ry(v.turn * RAD * a - 0.24 * hx * near - 0.12 * hx * pr + 0.07 * live * sin(tt * 1.15)), Rx(v.tilt * RAD * a + 0.06 * near + 0.13 * pr - 0.10 * thud + 0.025 * live * sin(tt * 0.9 + 1)), Rz(v.lean * RAD * a + 0.028 * live * sin(tt * 0.8) + 0.03 * thud));
    const zs = (1 - 0.13 * (1 - a)) * (1 - 0.05 * pr + 0.06 * burst - 0.05 * thud), p = [X0 + (XO * a + 12 * hx * near) * S, Y0 + (-20 + (YO + 20) * a + 30 * thud - 10 * live * sin(tt * 1.3)) * S, 800 + 110 * pr - 60 * burst];
    return { M, p, S: S * zs, zs, a, pr, live, tt, fa: max(0.02, 0.04 + 0.34 * flap + 0.16 * max(0, thud) - 0.02 * pr), fb: 0.03 + 0.30 * a };
  }
  const front = (B, x, y, z) => { const c = cos(-B.fa), s = sin(-B.fa), w = mulv(B.M, x, YB - c * y, z + s * y); return [B.p[0] + w[0] * B.S, B.p[1] + w[1] * B.S, B.p[2] + w[2] * B.S]; };
  // the mouse flies on arcs through real space. It waits low and close to you, swoops up and round, dives into the folder and touches it, springs away, watches, and comes back
  function flight(m, B) {
    const w = 1 / v.size, tip = front(B, hit[0], hit[1], -26), pt = (P_, x, y, z) => { const f = (FOC + P_[2]) / FOC, g = (FOC + P_[2] + z) / FOC; return [(P_[0] / f + x * S) * g, (P_[1] / f + y * S) * g, P_[2] + z]; }; // moves a point by what the eye sees, plus depth
    const rest = world(RIGHT * 0.74, LOWY * 0.90, 470), look = world(RIGHT * 0.66 + 12 * sin(B.tt * 1.25), LOWY * 0.70 + 10 * sin(B.tt * 0.95 + 0.6), 520 + 40 * sin(B.tt * 0.8)), hang = pt(tip, 16, -10, -120);
    const u1 = GO(seg(m, 0, c1 - 0.10 * sp)), o1 = OUT(seg(m, c1 + 0.05 * sp, c1 + 0.92 * sp)), u2 = GO(seg(m, E - 0.04 * sp, c2 - 0.10 * sp)), o2 = GO(seg(m, c2 + 0.08 * sp, P - 0.04 * sp)), jab = c => DIVE(seg(m, c - 0.10 * sp, c)), leave = c => OUT(seg(m, c + 0.05 * sp, c + 0.34 * sp));
    if (m < c1 + 0.05 * sp) { const p = arc(rest, pt(rest, 60, -330, -190), pt(hang, 190, -170, -170), hang, u1), j = jab(c1); return [0, 1, 2].map(i => lerp(p[i], tip[i], j)); }
    if (m < E - 0.04 * sp) return arc(tip, pt(tip, 40, -190, -330), pt(look, 170, -150, -120), look, o1);
    if (m < c2 + 0.08 * sp) { const p = arc(look, pt(look, 120, -210, -160), pt(hang, 210, -120, -150), hang, u2), j = jab(c2); return [0, 1, 2].map(i => lerp(p[i], tip[i], j)); }
    return arc(tip, pt(tip, 150, -160, -260), pt(rest, 130, -150, -60), rest, o2);
  }
  function mouseAt(m, B) {
    const e = 0.022 * sp, T = flight(m, B), a = max(0, m - e), b = min(P - 1e-4, m + e), A = flight(a, body(a)), Z = flight(b, body(b)), q = 0.62 / ((b - a) / sp * 1000 * S), vx = clamp((Z[0] - A[0]) * q, -1, 1), vy = clamp((Z[1] - A[1]) * q, -1, 1), vz = clamp((Z[2] - A[2]) * q, -1, 1), g = v.m3d, tch = clamp(B.pr), L = B.live;
    const away = clamp((front(B, hit[0], hit[1], -26)[2] - T[2]) / (260 * S)), R = mul(Ry(g * (0.40 + 0.36 * vx - 0.08 * tch + 0.16 * L * sin(B.tt * 0.9))), Rx(g * (-0.44 - 0.34 * vy + 0.22 * vz - 0.24 * tch + 0.13 * L * sin(B.tt * 1.2 + 0.7))), Rz(-0.10 + g * (0.26 * vx + 0.10 * L * sin(B.tt * 0.7 + 2))));
    return { T, R, s: ms, on: 1 - away };
  }
  function cards(t) {
    t = mod(t, D); const k = floor(t / P), m = t - k * P, B = body(m), W = [];
    const ms_ = hasM ? mouseAt(m, B) : null, at = ms_ ? ms_.T : null;
    const kick = exp(-3.2 * max(0, (m - op) / sp)) * (m > op ? 1 : 0) * seg(m, op, op + 0.08 * sp);
    const out = [{ ...card('folder', { dx: hasM ? at[0] : B.p[0], thT: hasM ? at[1] : B.p[1], lift: hasM ? at[2] : B.p[2], tiltX: v.tilt * RAD * B.a, tiltY: v.turn * RAD * B.a, thB: v.lean * RAD * B.a + B.pr * 0.03 , sx: S, sy: S }), gl: 1, F: { S: B.S, M: B.M, p: B.p, fa: B.fa, fb: B.fb, op: B.a, kick, sh: [], ms: ms_ } }];
    for (let q = fan.length - 1; q >= 0; q--) {
      const c = fan[q], i = mod(q0 * k + q, real), side = abs(c[0]) / 380, gone = back(DIVE(seg(m, cl + 0.02 * sp, cl + 0.38 * sp)), 0.9), up = spr((m - op - 0.015 * sp) / sp, 10.4 * hz, damp(0.60)) * (1 - gone), sd = spr((m - op - (0.12 + 0.07 * side) * sp) / sp, 9.6 * hz, damp(0.60)) * (1 - back(GO(seg(m, cl - 0.12 * sp, cl + 0.18 * sp)), 0.7)), w = B.live * (q ? 1 : 0.7);
      const h = lerp(338, lerp(fan[0][1], c[1], sd) * v.fUp, up) + 7 * w * sin(B.tt * 1.4 + q * 1.7), x = c[0] * v.fSpread * sd + 4 * w * sin(B.tt * 1.1 + q * 2.1), r = c[2] * (0.35 + 0.65 * v.fSpread) * sd + 0.012 * w * sin(B.tt * 1.2 + q), z = -20 + 9 * q, b = 0.02 * B.a, s = fs * B.zs;
      const lo = mulv(B.M, x, YB - h * cos(b), z + h * sin(b)), Mc = mul(B.M, Rx(-b), Rz(r)); const at3 = [B.p[0] + lo[0] * B.S, B.p[1] + lo[1] * B.S, B.p[2] + lo[2] * B.S]; out[0].F.sh.push({ M: Mc, at: at3, w: FW * s / 2, h: FH * s / 2, a: clamp(sd * 1.6) }); out.push(pose(i, Mc, [B.p[0] + lo[0] * B.S, B.p[1] + lo[1] * B.S, B.p[2] + lo[2] * B.S], { sx: s, sy: s, crs: s * 1.6, gloss: 0.4 }));
    }
    return out;
  }
  const windows = Array.from({ length: real }, (_, i) => { const c = floor(i / q0), q = i % q0, n = min(q0, real - c * q0), L = P / n; return { i, a: c * P + q * L, b: c * P + q * L + L, open: c * P + op + 0.16 * sp + q * 0.05 }; });
  const still = m => m > op + 1.6 * sp && m < E - 0.05 * sp, ks = Array.from({ length: C }, (_, c) => c * P);
  return { N: o.n, D, per: P / q0, start: 0, cards, windows, clicks: hasM ? ks.flatMap(k => [{ t: k + c1 - 0.02, g: 1 }, { t: k + c2 - 0.02, g: 0.8 }]) : [], subs: (t, fps, n = 5) => { const m = mod(t, P), on = (a, b) => m > a - 0.02 && m < b; if (still(m)) return [t]; if (n > 3) n = on(cl + 0.02 * sp, cl + 0.46 * sp) || on(op, op + 0.24 * sp) ? n * 3 - 2 : on(0.2 * sp, 0.36 * sp) || on(cl + 0.46 * sp, cl + 0.72 * sp) ? n * 2 - 1 : n; return Array.from({ length: n }, (_, j) => t + j / n * 0.42 / fps); } };
}

/* ---- the settings ---- */
const pct = 'pct', deg = 'deg';
const controls = [
  { h: 'Folder' },
  { t: 'sets', label: 'Ready-made colours', look: 'dots', sets: [['Green', '#1fbf5c', '#3fdc7c'], ['Blue', '#2f6bff', '#7fb0ff'], ['Purple', '#8a3ffc', '#c08bff'], ['Pink', '#ff2f7d', '#ff8dbb'], ['Red', '#e5202e', '#ff6a5e'], ['Orange', '#ff5a1f', '#ffa257'], ['Yellow', '#ffb800', '#ffd75e'], ['Lime', '#a9d816', '#dcff6a'], ['Teal', '#00a8b4', '#6fe9ec'], ['Gold', '#b98a2f', '#f0d38a'], ['White', '#c9ced8', '#ffffff'], ['Black', '#15171c', '#3a3f4a']].map(([n, a, b]) => ({ n, v: { c1: a, c2: b }, a, b })) },
  { t: 'color', k: 'c1', label: 'Folder colour', d: '#1fbf5c' }, { t: 'color', k: 'c2', label: 'Glass colour', d: '#3fdc7c' },
  { t: 'range', k: 'tint', label: 'Glass strength', d: 0.62, min: 0.15, max: 0.95, step: 0.01, f: pct }, { t: 'range', k: 'frost', label: 'Blur behind glass', d: 1, min: 0, max: 2, step: 0.05, f: pct }, { t: 'range', k: 'glow', label: 'Glow behind', d: 0.6, min: 0, max: 1, step: 0.02, f: pct },
  { h: 'Logo on the folder' },
  { t: 'image', k: 'logo', label: 'Logo', brand: 1, tint: 'logoC' },
  { t: 'pick', k: 'logoC', label: 'Colour', d: 'white', opts: [['white', 'White'], ['black', 'Black'], ['own', 'Its own'], ['off', 'Hide']] },
  { t: 'pick', k: 'logoP', label: 'Place', d: 'left', opts: [['left', 'Left'], ['mid', 'Middle'], ['right', 'Right']] }, { t: 'range', k: 'logoS', label: 'Logo size', d: 1, min: 0.4, max: 3.5, step: 0.05, f: pct },
  { h: 'Mouse' },
  { t: 'pick', k: 'mouse', label: 'Mouse', d: 'glass', opts: [['glass', 'Glass'], ['solid', 'Solid'], ['classic', 'Classic'], ['hand', 'Hand'], ['off', 'Hide']] },
  { t: 'color', k: 'mouseC', label: 'Mouse colour', d: '#ffffff' }, { t: 'range', k: 'mouseS', label: 'Mouse size', d: 1, min: 0.5, max: 2.5, step: 0.05, f: pct },
  { t: 'pick', k: 'where', label: 'Touches', d: 'mid', opts: [['logo', 'Left'], ['mid', 'Middle'], ['right', 'Right']] },
  { t: 'range', k: 'm3d', label: '3D tilt', d: 1, min: 0, max: 1.6, step: 0.05, f: pct },
  { h: 'Movement' },
  { t: 'range', k: 'snap', label: 'Snappy curve', d: 0.85, min: 0, max: 1, step: 0.05, f: pct }, { t: 'range', k: 'bounce', label: 'Bounce', d: 0.5, min: 0, max: 1, step: 0.05, f: pct },
  { h: 'Camera angle' },
  { t: 'sets', label: 'Ready-made angles', look: 'words', sets: [['Front', 0, 7, 0], ['From the left', 26, 12, 9], ['From the right', -26, 12, -9], ['From above', 10, 34, 4], ['From below', -14, -9, -5], ['Tilted', 30, 15, 20]].map(([n, a, b, c]) => ({ n, v: { turn: a, tilt: b, lean: c } })) },
  { t: 'range', k: 'turn', label: 'Turn', d: -26, min: -50, max: 50, step: 1, f: deg }, { t: 'range', k: 'tilt', label: 'Tilt', d: 12, min: -30, max: 45, step: 1, f: deg }, { t: 'range', k: 'lean', label: 'Lean', d: -9, min: -35, max: 35, step: 1, f: deg },
  { h: 'Position and size' },
  { t: 'range', k: 'size', label: 'Size', d: 1, min: 0.4, max: 1.8, step: 0.02, f: pct }, { t: 'range', k: 'x', label: 'Left or right', d: 0, min: -1, max: 1, step: 0.02, f: pct }, { t: 'range', k: 'y', label: 'Up or down', d: 0, min: -1, max: 1, step: 0.02, f: pct },
  { h: 'Your flyers' },
  { t: 'pick', k: 'per', label: 'At a time', d: 'auto', opts: [['auto', 'Auto'], ['1', '1'], ['2', '2'], ['3', '3'], ['4', '4'], ['5', '5'], ['6', '6'], ['7', '7']] },
  { t: 'range', k: 'fSize', label: 'Flyer size', d: 1, min: 0.6, max: 1.4, step: 0.02, f: pct }, { t: 'range', k: 'fSpread', label: 'Spread', d: 1, min: 0.3, max: 1.6, step: 0.02, f: pct }, { t: 'range', k: 'fUp', label: 'Height', d: 1, min: 0.75, max: 1.3, step: 0.01, f: pct },
  { h: 'Background' }, { t: 'back' }, { t: 'solo', k: 'solo', label: 'Only the folder', d: true },
];
return { controls, make, stage };
