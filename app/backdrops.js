// Moving backdrops drawn on the graphics chip: silk, liquid colour, reeded glass, studio light, aurora and more.
// Every one of them depends only on an angle that goes round a whole number of times, so the loop always joins up.
const Backdrops = (() => {
  const VS = `#version 300 es
void main(){ vec2 p=vec2(gl_VertexID==1?3.:-1., gl_VertexID==2?3.:-1.); gl_Position=vec4(p,0.,1.); }`;
  const HEAD = `#version 300 es
precision highp float; precision highp int;
uniform vec2 uR; uniform float uA, uU, uAmt, uSc; uniform vec3 uC[5]; uniform int uN; out vec4 o;
#define TAU 6.2831853
float h1(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
vec2 h2(vec2 p){ return vec2(h1(p),h1(p+17.7)); }
float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*f*(f*(f*6.-15.)+10.); return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y); }
const mat2 M=mat2(1.6,1.2,-1.2,1.6);
float fbm(vec2 p){ float a=.5,s=0.; for(int i=0;i<5;i++){ s+=a*vn(p); p=M*p; a*=.5; } return s; }
vec2 go(float r,float k){ return r*vec2(cos(uA*k),sin(uA*k)); }
vec3 rgb(vec3 c){ float l=c.x+.3963377774*c.y+.2158037573*c.z,m=c.x-.1055613458*c.y-.0638541728*c.z,s=c.x-.0894841775*c.y-1.2914855480*c.z; l=l*l*l;m=m*m*m;s=s*s*s;
  vec3 r=clamp(vec3(4.0767416621*l-3.3077115913*m+.2309699292*s,-1.2684380046*l+2.6097574011*m-.3413193965*s,-.0041960863*l-.7034186147*m+1.7076147010*s),0.,1.); return mix(12.92*r,1.055*pow(r,vec3(1./2.4))-.055,step(.0031308,r)); }
vec3 lab(float t){ t=clamp(t,0.,1.)*float(uN-1); int i=min(int(t),uN-2); float f=t-float(i); f=f*f*(3.-2.*f); return mix(uC[i],uC[i+1],f); }
vec3 ramp(float t){ return rgb(lab(t)); }
vec3 mesh(vec2 p){ // a true colour mesh: every colour pulls on every point
  p+=.13*sin(p.yx*2.6+vec2(uA,-uA)+vec2(0,1.7)); p+=.07*sin(p.yx*5.1+vec2(-uA,uA*2.)); vec3 s=vec3(0.); float w=0.;
  for(int i=0;i<uN;i++){ float k=float(i); vec2 c=.5+vec2(.46*cos(k*2.4+.6)+.16*cos(uA+k*1.9),.46*sin(k*2.4+.6)+.16*sin(uA*(mod(k,2.)<.5?1.:-1.)+k*1.3)); float d=length((p-c)*vec2(1.,.86)); float q=1./(pow(d,2.6)+.012); s+=uC[i]*q; w+=q; } return s/w; }
`;
  // each look: soft ones are drawn small and enlarged, crisp ones at full size
  const LOOKS = {
    liquid: { soft: 1, per: 11, f: `void main(){ vec2 u=gl_FragCoord.xy/uR; vec2 p=(u-.5)/uSc+.5; vec3 c=mesh(p); float g=vn(p*3.+go(.5,1.)); c.x+=(g-.5)*.10*uAmt; o=vec4(rgb(c),1.); }` },
    silk: { soft: 1, per: 12, f: `float H(vec2 p){ vec2 q=p+.32*sin(p.yx*vec2(2.1,1.6)+vec2(uA,-uA)); q+=.16*sin(q.yx*3.6+vec2(-uA,uA)+1.3); return sin(q.x*3.1+q.y*2.2+1.1*sin(q.y*1.9-uA))*.6+.4*sin(q.x*5.3-q.y*3.4+uA+2.*sin(q.x*1.3)); }
void main(){ vec2 u=gl_FragCoord.xy/uR, p=(u-.5)*vec2(uR.x/uR.y,1.)*1.7/uSc; float e=.006,h=H(p),hx=H(p+vec2(e,0.))-h,hy=H(p+vec2(0.,e))-h; vec3 n=normalize(vec3(-hx/e*.20*(.4+uAmt),-hy/e*.20*(.4+uAmt),1.)); vec3 L=normalize(vec3(-.5,.65,.75)); float d=max(0.,dot(n,L)), s=pow(max(0.,dot(n,normalize(L+vec3(0,0,1)))),38.);
  vec3 c=lab(.5+.42*h); c.x*=mix(1.,.52+.66*d,.55+.45*uAmt); o=vec4(clamp(rgb(c)+s*.34*(.35+uAmt)*mix(vec3(1.),ramp(1.),.35),0.,1.),1.); }` },
    ribs: { per: 11, f: `void main(){ vec2 u=gl_FragCoord.xy/uR; float N=floor(13.*uR.x/uR.y/.8/uSc+.5), x=u.x*N, k=fract(x)-.5; vec2 q=vec2((floor(x)+.5)/N+k*(-1.6*uAmt-.2)/N*3.2+k*k*k*.5*uAmt,u.y+.02*sin(uA+floor(x)*.7)); vec3 c=mesh(q);
  float sh=smoothstep(-.5,-.36,k)*smoothstep(.5,.30,k); c.x*=mix(1.,.80+.24*sh,.35+.65*uAmt); vec3 r=rgb(c); r+=.13*uAmt*exp(-((k+.27)/.055)*((k+.27)/.055)); r-=.10*uAmt*exp(-((k-.47)/.035)*((k-.47)/.035)); o=vec4(clamp(r,0.,1.),1.); }` },
    studio: { soft: 1, per: 9, f: `void main(){ vec2 u=gl_FragCoord.xy/uR; float y=1.-u.y, asp=uR.x/uR.y; vec2 s=vec2(.5+.05*sin(uA),.40+.015*cos(uA)); float hz=.74, fl=smoothstep(hz-.10,hz+.12,y);
  float a=length((vec2(u.x,y)-s)*vec2(asp*1.15,1.)), pool=exp(-a*a*4.6/uSc); float b=length((vec2(u.x,y)-vec2(s.x,.90))*vec2(asp*.62,2.5)), gl=exp(-b*b*3.2);
  float t=pool*(.62+.38*uAmt); vec3 w=lab(1.-t), f=lab(clamp(1.-gl*(.55+.4*uAmt)*.95-.04,0.,1.)); vec3 c=mix(w,f,fl); c.x*=1.-.13*uAmt*exp(-((y-hz)/.045)*((y-hz)/.045)); c.x*=1.-.22*uAmt*pow(length(u-.5)*1.25,2.6); o=vec4(rgb(c),1.); }` },
    stage: { soft: 1, per: 7, f: `void main(){ vec2 u=gl_FragCoord.xy/uR; float y=1.-u.y, asp=uR.x/uR.y; vec3 c=ramp(.0+.12*y); float hz=.55+.6*fbm(vec2(u.x*asp*2.4,y*2.2)*uSc+go(.55,1.));
  for(int i=0;i<6;i++){ float k=float(i), sx=.08+.168*k, an=(sx-.5)*-1.1+.30*sin(uA*(mod(k,2.)<.5?1.:-1.)+k*1.7); vec2 d=vec2((u.x-sx)*asp,y+.10); float r=length(d), a=atan(d.x,d.y)-an; float w=.075+.03*sin(k*3.1); float b=exp(-(a/w)*(a/w)*1.4)*exp(-r*1.25)*(1.1+.9*exp(-r*5.)); c+=ramp(.35+.65*fract(k*.37))*b*hz*(.55+1.1*uAmt); }
  float fy=smoothstep(.84,1.,y); c+=ramp(.7)*fy*.10*uAmt; o=vec4(1.-exp(-c*1.35),1.); }` },
    aurora: { soft: 1, per: 10, f: `void main(){ vec2 u=gl_FragCoord.xy/uR; float y=u.y, asp=uR.x/uR.y; vec3 c=ramp(0.)*(.75+.5*(1.-y)); for(int i=0;i<3;i++){ float k=float(i), x=u.x*asp*uSc; float b=.30+.17*k+.10*sin(x*2.3+k*2.+uA)+.07*sin(x*4.7-uA+k); float st=.45+.75*pow(vn(vec2(x*13.+k*9.+2.*sin(uA+x*2.),k*3.)),1.6)+.35*vn(vec2(x*46.+k*5.,2.+sin(uA)));
  float d=y-b; float g=d>0.?exp(-d*(3.2+k)):exp(d*26.); c+=ramp(.34+.30*k+.22*clamp(d*1.8,0.,1.))*g*st*(.42+.62*uAmt); } vec2 s=u*uR/uR.y*90.; vec2 id=floor(s); float q=step(.985,h1(id))*smoothstep(.32,.0,length(fract(s)-.5))*(.5+.5*sin(uA*2.+h1(id+3.)*40.)); c+=q*.6*smoothstep(.35,.9,y); o=vec4(1.-exp(-c*1.25),1.); }` },
    smoke: { soft: 1, per: 14, f: `void main(){ vec2 u=gl_FragCoord.xy/uR, p=(u-.5)*vec2(uR.x/uR.y,1.)*2.3/uSc; vec2 q=vec2(fbm(p+go(.45,1.)),fbm(p+vec2(5.2,1.3)-go(.45,1.))); vec2 r=vec2(fbm(p+2.6*q+vec2(1.7,9.2)+go(.35,-1.)),fbm(p+2.6*q+vec2(8.3,2.8)+go(.35,1.))); float f=fbm(p+2.4*r); float t=smoothstep(.10,.66,f+.22*(length(q)-.6)); vec3 c=lab(t); c.x*=mix(1.,.62+.85*f,.4+.6*uAmt); o=vec4(rgb(c),1.); }` },
    chrome: { soft: 1, per: 12, f: `void main(){ vec2 u=gl_FragCoord.xy/uR, p=(u-.5)*vec2(uR.x/uR.y,1.)*1.5/uSc; for(int i=1;i<5;i++){ float k=float(i); p+=.42/k*cos(k*1.7*p.yx+vec2(uA,-uA)*(mod(k,2.)<.5?1.:-1.)+vec2(k*1.3,k*2.1)); } float f=p.x*1.5+p.y*1.1, t=.5+.5*sin(f*3.1), v=pow(abs(sin(f*1.55+.4)),mix(2.,7.,uAmt)); vec3 c=ramp(t); c=mix(c,c*c*.75,.55*uAmt*(1.-t)); o=vec4(clamp(c+v*.52*uAmt,0.,1.),1.); }` },
    waves: { per: 10, f: `void main(){ vec2 u=gl_FragCoord.xy/uR; float asp=uR.x/uR.y, y=u.y; vec3 c=lab(0.); float px=1.6/uR.y; const int N=7; for(int i=0;i<N;i++){ float k=float(i), x=u.x*asp/uSc; float b=.90-.135*k+.055*sin(x*3.2+k*1.35+uA)+.030*sin(x*6.1-k*2.2-uA); float in_=smoothstep(px,-px,y-b); float s=exp(-max(0.,y-b)*(26.))*(.30+.35*uAmt); c.x*=1.-s*(1.-in_); vec3 l=lab((k+1.)/float(N)); l.x*=1.+.07*uAmt*exp(-abs(y-b)*46.); c=mix(c,l,in_); } o=vec4(rgb(c),1.); }` },
    halftone: { per: 9, f: `void main(){ vec2 u=gl_FragCoord.xy/uR; float asp=uR.x/uR.y; vec2 p=(u-.5)*vec2(asp,1.); float a=.52; mat2 R=mat2(cos(a),-sin(a),sin(a),cos(a)); float G=44./uSc; vec2 q=R*p*G, id=floor(q), f=fract(q)-.5; vec2 w=transpose(R)*((id+.5)/G); float v=.5+.5*sin(w.x*4.2+w.y*3.+uA+1.5*sin(w.y*3.4-uA)); v=mix(v,length(w)*1.25,.25); float r=(.06+.50*v)*mix(.55,1.05,uAmt); float d=length(f)-r, e=G/uR.y*1.1; vec3 bg=lab(.0+.10*u.y), dt=lab(.45+.55*v); o=vec4(rgb(mix(bg,dt,smoothstep(e,-e,d))),1.); }` },
    contour: { per: 14, f: `void main(){ vec2 u=gl_FragCoord.xy/uR, p=(u-.5)*vec2(uR.x/uR.y,1.)*1.7/uSc; float f=fbm(p+go(.22,1.))+.5*vn(p*1.3-go(.35,1.)), k=f*15.; float d=abs(fract(k)-.5), w=fwidth(k), l=1.-smoothstep(w*.7,w*1.9,abs(d-.5)), M=mod(floor(k+.5),5.)<.5?1.:.42; vec3 c=lab(clamp(f*.62-.12,0.,1.)*.6); vec3 r=rgb(c); r=mix(r,ramp(1.),l*M*(.25+.7*uAmt)); o=vec4(r,1.); }` },
    grid: { per: 2.4, f: `float ln(float v){ float w=fwidth(v); return 1.-smoothstep(w*.6,w*1.7,abs(fract(v-.5)-.5)); }
void main(){ vec2 u=gl_FragCoord.xy/uR; float asp=uR.x/uR.y, y=1.-u.y, hz=.56; vec3 c=ramp(.05+.22*pow(clamp(y/hz,0.,1.),2.2)); float gl=exp(-abs(y-hz)*9.); c+=ramp(.8)*gl*(.34+.5*uAmt); vec2 s=vec2((u.x-.5)*asp,y-hz+.17); float sun=smoothstep(.215,.21,length(s)); float cut=step(.5,fract((y-hz)*46.*(1.+y)))*step(hz-.20,y)*step(y,hz); if(y<hz){ vec3 sc=ramp(mix(1.,.62,clamp((y-hz+.38)/.38,0.,1.))); c=mix(c,sc,sun*(1.-cut*.85)*uAmt); }
  else { float z=.22/(y-hz+.004); vec2 g=vec2((u.x-.5)*asp*z*4.6/uSc,z*2.2+uU); float fade=exp(-z*.30)*smoothstep(0.,.03,y-hz); float l=max(ln(g.x),ln(g.y)); c=mix(c,ramp(0.)*.8,.6); c+=ramp(1.)*l*fade*(.35+.75*uAmt)+ramp(.8)*gl*.5; } o=vec4(clamp(c,0.,1.),1.); }` },
    rays: { per: 6, f: `void main(){ vec2 u=gl_FragCoord.xy/uR; vec2 p=(u-vec2(.5,.46))*vec2(uR.x/uR.y,1.); float N=floor(13./uSc+.5), r=length(p), a=atan(p.y,p.x)/TAU*N+uU; float w=fwidth(a); w=w>.5?.01:w; float t=smoothstep(.25-w,.25+w,abs(fract(a)-.5)); vec3 A=lab(.12+.25*r), B=lab(.62+.38*r); vec3 c=mix(A,B,t); c.x*=1.+.20*uAmt*exp(-r*r*9.)-.26*uAmt*smoothstep(.25,.95,r); o=vec4(clamp(rgb(c)+.22*uAmt*exp(-r*r*16.),0.,1.),1.); }` },
    caustic: { soft: 1, per: 9, f: `void main(){ vec2 u=gl_FragCoord.xy/uR; vec2 p=mod(u*vec2(uR.x/uR.y,1.)*TAU/uSc*.95,TAU)-250., i=p; float c=1.; for(int n=0;n<5;n++){ float t=uA*(mod(float(n),2.)<.5?1.:-1.)+float(n)*1.3; i=p+vec2(cos(t-i.x)+sin(t+i.y),sin(t-i.y)+cos(t+i.x)); c+=1./length(vec2(p.x/(sin(i.x+t)/.005),p.y/(cos(i.y+t)/.005))); } c/=5.; c=1.17-pow(max(c,0.),1.4); float v=pow(abs(c),8.); vec3 b=ramp(.15+.6*(1.-u.y)); o=vec4(clamp(b+ramp(1.)*v*(.30+.75*uAmt),0.,1.),1.); }` },
    bokeh: { soft: 1, per: 16, f: `void main(){ vec2 u=gl_FragCoord.xy/uR; float asp=uR.x/uR.y; vec3 c=ramp(.10+.30*vn(u*2.+go(.3,1.))); for(int i=0;i<34;i++){ float k=float(i); vec2 h=h2(vec2(k,3.7)); float z=h1(vec2(k,9.1)), n=1.+floor(z*2.); vec2 q=vec2(h.x*1.2-.1+.03*sin(uA+k),fract(h.y+uU*n*(z<.5?1.:-1.)*.999999)*1.4-.2); float r=(.022+.085*z*z)*uSc, d=length((u-q)*vec2(asp,1.)), s=mix(.0035,.02,z); float b=smoothstep(r+s,r-s,d); float rim=smoothstep(r*.72,r,d)*b; float tw=.6+.4*sin(uA*2.+k*2.7); c+=ramp(.4+.6*h1(vec2(k,1.3)))*(b*.13+rim*.20)*tw*(.5+1.1*uAmt)*mix(1.,.55,z); } o=vec4(1.-exp(-c*1.2),1.); }` },
    leak: { soft: 1, per: 8, f: `void main(){ vec2 u=gl_FragCoord.xy/uR; float asp=uR.x/uR.y; vec3 c=ramp(.02+.10*fbm(u*3.*uSc+go(.2,1.))); for(int i=0;i<5;i++){ float k=float(i); vec2 q=vec2(k<2.5?-.02+.12*sin(uA+k*2.):1.02+.12*cos(uA+k*1.4),.12+.21*k+.14*sin(uA*(k<2.5?1.:-1.)+k*3.)); vec2 d=(u-q)*vec2(asp,1.); float a=.6*sin(k*2.1); d=mat2(cos(a),-sin(a),sin(a),cos(a))*d; float g=exp(-(d.x*d.x*7.+d.y*d.y*2.4)*(1.6-.5*sin(uA+k))); vec3 q3=ramp(.4+.15*k)*clamp(g*(.62+.70*uAmt),0.,1.); c=1.-(1.-c)*(1.-q3); } o=vec4(clamp(c,0.,1.),1.); }` },
    dust: { per: 18, f: `void main(){ vec2 u=gl_FragCoord.xy/uR; float asp=uR.x/uR.y; vec3 c=ramp(.06+.42*exp(-pow(length((u-vec2(.5,.42))*vec2(asp,1.))*1.9,2.))); for(int L=0;L<4;L++){ float l=float(L), G=(9.+l*8.)/uSc; vec2 p=vec2(u.x*asp,u.y-uU*(1.+floor(l*.5))*ceil(G)/G)*G, id=floor(p); id.y=mod(id.y,ceil(G)); vec2 h=h2(id+l*31.); float on=step(.62,h1(id+l*7.)); vec2 f=fract(p)-.2-.6*h-.12*vec2(sin(uA+h.x*9.),0.); float r=.035+.05*h.y, d=length(f); float tw=.35+.65*pow(.5+.5*sin(uA*2.+h.x*30.),2.); c+=ramp(.7+.3*h.x)*on*tw*(smoothstep(r,r*.2,d)+.22*exp(-d*d*60.))*(.35+.85*uAmt)*(1.-l*.16); } o=vec4(clamp(c,0.,1.),1.); }` },
  };
  let gl = null, cv = null, dead = false; const P = {};
  function ctx() {
    if (gl || dead) return gl; cv = document.createElement('canvas'); gl = cv.getContext('webgl2', { alpha: false, antialias: false, depth: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
    if (!gl) { dead = true; return null; } cv.addEventListener('webglcontextlost', e => { e.preventDefault(); for (const k in P) delete P[k]; gl = null; }); gl.bindVertexArray(gl.createVertexArray()); return gl;
  }
  function prog(k) {
    if (P[k]) return P[k]; const sh = (t, s) => { const q = gl.createShader(t); gl.shaderSource(q, s); gl.compileShader(q); if (!gl.getShaderParameter(q, gl.COMPILE_STATUS)) throw new Error(k + ': ' + gl.getShaderInfoLog(q)); return q; }, p = gl.createProgram();
    const f = LOOKS[k].f, i = f.lastIndexOf('}'); // a trace of noise keeps smooth colour from banding in the video
    gl.attachShader(p, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, HEAD + f.slice(0, i) + ' o.rgb+=(h1(gl_FragCoord.xy+uU*61.)-.5)/110.; }')); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    const u = {}; for (const n of ['uR', 'uA', 'uU', 'uAmt', 'uSc', 'uC', 'uN']) u[n] = gl.getUniformLocation(p, n); return P[k] = { p, u };
  }
  const oklab = {}; function lab(h) {
    if (oklab[h]) return oklab[h]; const n = parseInt((h || '#000000').slice(1), 16), L = [n >> 16 & 255, n >> 8 & 255, n & 255].map(v => { v /= 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }), [r, g, b] = L;
    const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b), m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b), s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
    return oklab[h] = [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s];
  }
  // draws one moment (u: 0 to 1 through the loop) and returns the canvas, or null when the device can't
  function draw(b, u, D, w, h) {
    if (!ctx() || !LOOKS[b.look]) return null; const K = LOOKS[b.look], n = Math.max(1, Math.round(D * (b.speed || 1) / K.per)), k = K.soft ? Math.min(1, 720 / Math.min(w, h)) : 1, W = Math.max(8, Math.round(w * k)), H = Math.max(8, Math.round(h * k));
    if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; } let q; try { q = prog(b.look); } catch (e) { console.warn(e); return null; }
    gl.viewport(0, 0, W, H); gl.useProgram(q.p); const C = (b.colors.length > 1 ? b.colors : [b.colors[0], b.colors[0]]).slice(0, 5), F = new Float32Array(15); C.forEach((c, i) => F.set(lab(c), i * 3)); const x = u * n;
    gl.uniform2f(q.u.uR, W, H); gl.uniform1f(q.u.uA, (x % 1) * 6.28318530718); gl.uniform1f(q.u.uU, x % 1); gl.uniform1f(q.u.uAmt, b.amt === undefined ? 0.6 : b.amt); gl.uniform1f(q.u.uSc, b.detail || 1); gl.uniform3fv(q.u.uC, F); gl.uniform1i(q.u.uN, C.length); gl.drawArrays(gl.TRIANGLES, 0, 3); return cv;
  }
  return { draw, LOOKS };
})();
