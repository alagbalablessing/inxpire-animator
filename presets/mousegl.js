// the solid shape of the 3D mouse, used to draw it and to cast its shadow
const MOUSE_GL = `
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
float cap3(vec3 p, vec3 a, vec3 b, float r){ vec3 q=p-a, e=b-a; return length(q-e*clamp(dot(q,e)/dot(e,e),0.,1.))-r; }
float box3(vec3 p, vec3 b, float r){ vec3 q=abs(p)-b+r; return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-r; }
float solid(vec3 p){
  if(uShape==2){ p-=vec3(0.,26.,0.); float f=cap3(p,vec3(0.,0.,0.),vec3(0.,122.,4.),25.); f=min(f,cap3(p,vec3(47.,74.,5.),vec3(47.,132.,8.),23.5)); f=min(f,cap3(p,vec3(90.,84.,7.),vec3(90.,134.,9.),22.5)); f=min(f,cap3(p,vec3(130.,100.,9.),vec3(128.,142.,10.),20.5));
    float m=box3(p-vec3(62.,166.,7.),vec3(87.,52.,29.),28.); m=smin(m,box3(p-vec3(66.,214.,7.),vec3(62.,34.,25.),18.),22.); f=smin(f,m,11.); return smin(f,cap3(p,vec3(-64.,106.,10.),vec3(-10.,174.,10.),23.),20.); }
  float d=mouse(p.xy), r=uShape==1?9.:22., h=uShape==1?15.+7.*(1.-exp(min(d,0.)/20.)):3.+19.*(1.-exp(min(d,0.)/30.)); vec2 q=vec2(d+r,abs(p.z)-h); return min(max(q.x,q.y),0.)+length(max(q,0.))-r; }
`;
