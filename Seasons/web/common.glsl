uniform float t,phase,bladeWidth,zeroAngle,spin,autoWeight;
uniform vec4 pinned,atmosphere;
uniform vec2 fit,frameShift;
uniform vec4 cat[2];
uniform vec3 plaything;
const float tau = 6.28318531;
const float a=.535,b=.84485,d=3.26,f=280.;
float sat(float x){return clamp(x,0.,1.);}
float hash(vec2 p){
   vec3 p3=fract(vec3(p.xyx)*vec3(.1031,.103,.0973));
   p3+=dot(p3,p3.yzx+33.33);
   return fract((p3.x+p3.y)*p3.z);
}
float n(vec2 p){
  vec2 i=floor(p),q=fract(p);q=q*q*(3.-2.*q);
  return mix(mix(hash(i),hash(i+vec2(1,0)),q.x),mix(hash(i+vec2(0,1)),hash(i+1.),q.x),q.y);
}
float fb(vec2 p){
  mat2 m=mat2(1.6,1.2,-1.2,1.6);
  float h=.0,g=.5;
  for(int i=0;i<6;i++){h+=g*n(p);p=m*p+23.45;g*=.505;}
  return h;
}
float ang(vec2 p){return mod(atan(p.y,p.x)+tau,tau);}
float depth(vec3 p){return p.y*b+p.z*a;}
vec4 screen(vec3 p){
  float z=depth(p);
  vec2 q=vec2(p.x,p.y*a-p.z*b)*f/(1.-z/d);
  return vec4((q+vec2(-10.,-15.)-frameShift)*fit/vec2(400.,-225.),-z*.55,1.);
}
vec2 plane(vec2 q,float z){
  float y=(q.y*(1.-z*a/d)+b*z)/(a+q.y*b/d);
  return vec2(q.x*(1.-(b*y+a*z)/d),y);
}
// 低频雪丘与 seasons.js 共享，细小的风纹只改变表面光照。
float snow(vec2 p){
  return .034+.005*sin(9.*p.x+4.*p.y)*cos(8.*p.y-2.*p.x)
    +.0028*cos(17.*p.y-7.*p.x+sin(11.*p.x))
    +.0016*sin(28.*p.x+16.*p.y)+.009*smoothstep(.83,.982,length(p));
}
vec2 corner(int j){
  return vec2((j==0||j==3||j==5)?-1.:1.,(j<2||j==3)?-1.:1.);
}
mat2 rotate2(float r){return mat2(cos(r),sin(r),-sin(r),cos(r));}
float shade(vec2 p){
 float k=1.;
 for(int j=0;j<2;j++){
    vec2 v=p-cat[j].xy;
    vec2 axis=vec2(cos(cat[j].w),sin(cat[j].w));
    vec2 foot=v-axis*clamp(dot(v,axis),-.022,.028);
    float h=max(0.,cat[j].z-.023);
    vec2 shadow=v-vec2(.019,.018)-vec2(.13,.10)*h;
    shadow-=axis*dot(axis,shadow)*.35;
    k*=1.-.60*exp(-dot(foot,foot)*1220.-h*22.)-.34*exp(-dot(shadow,shadow)*468.-h*6.);
 }
 vec2 delta=p-plaything.xy;
 return k*(1.-plaything.z*.54*exp(-dot(delta,delta)*950.));
}
// 每个位置沿指针走过的方向渐变。四季共用周期权重，整圈首尾和一阶导数相接。
vec4 seasons(vec2 p){
 float theta=fract(ang(p)/tau-zeroAngle);
 float v=mod(phase-.88*theta,4.);
 vec4 edge=smoothstep(vec4(0.,1.,2.,3.),vec4(.12,1.12,2.12,3.12),vec4(v));
 return pinned+autoWeight*vec4(edge.xyz-edge.yzw,1.-edge.x+edge.w);
}
vec3 skyHue(){
 return mat4x3(vec3(.015,.022,.031),vec3(.012,.029,.022),vec3(.045,.024,.012),vec3(.013,.022,.042))*atmosphere;
}


