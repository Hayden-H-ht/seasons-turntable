in vec3 sphere;
in vec3 origin,axisX,axisY,axisZ,albedo;
in float style;
uniform float fluff;
uniform vec4 groom;
out vec3 strand;
out vec3 local,normal,viewDir;
flat out vec3 tint;
flat out float mode;
void main(){
 vec3 root=sphere;
 if(fluff>0.&&style==7.){
    float lat=1.5707963*root.z;
    root=vec3(normalize(root.xy)*cos(lat),sin(lat));
 }
 vec3 p=root;
 if(style==1.) p.xy*=.94-.66*p.z;
 if(style==5.) p.y*=1.+.15*p.x;
 if(style==6.){
   // 苹果脸颊与短鼻梁连成一体，侧面也保留微微突起的吻部。
   float cheek=exp(-9.*(p.z+.29)*(p.z+.29));
   p.y*=1.+.066*cheek-.056*p.z;
   p.x+=.133*max(p.x,0.)*cheek*exp(-8.*p.y*p.y);
 }
 if(style==9.) p.xy*=.85-.59*p.z;

 vec3 pos=origin+mat3(axisX,axisY,axisZ)*p;
 local=root;
 normal=mat3(axisX/dot(axisX,axisX),axisY/dot(axisY,axisY),axisZ/dot(axisZ,axisZ))*root;
 vec3 growth=normalize(axisZ);
 if(style==4.){
    float z=p.z;
    // 腹线轻轻下垂，靠近后腿更宽。按同一轮廓计算法线，让绒毛贴合肚子。
    float belly=exp(-4.*(z+.08)*(z+.08));
    float width=1.045+.31*z*z-.068*z;
    float slope=.62*z-.068;
    vec3 X=normalize(axisX),Y=normalize(axisY),Z=normalize(axisZ);
    pos=origin+axisZ*z+axisX*(p.x*width+.084*belly)+axisY*p.y*width;
    normal=p.x*X/length(axisX)+p.y*Y/length(axisY)
      +Z*(z*width-(1.-z*z)*slope+.672*(z+.08)*belly*p.x)/length(axisZ);
 }
 // 用同一条三次曲线的切线和法线构建整根尾巴，尾尖收圆。
 if(style==7.||style==8.){
    float q=clamp(.5+asin(clamp(root.z,-1.,1.))/3.14159265,0.,1.);
    float u=1.-q;
    vec3 ab=axisX-origin,bc=axisY-axisX,cd=axisZ-axisY;
    vec3 center=origin*u*u*u+3.*axisX*u*u*q+3.*axisY*u*q*q+axisZ*q*q*q;
    vec3 T=normalize(u*u*ab+2.*u*q*bc+q*q*cd);
    growth=T;
    vec3 B=normalize(cross(ab,vec3(0.,0.,1.)));
    vec3 A=normalize(cross(B,T));
    vec2 ring=root.xy/max(length(root.xy),.00001);
    vec3 radial=ring.x*A+ring.y*cross(T,A);
    float radius=style==8.?mix(.0062,.0032,smoothstep(0.,.82,q)):
       .00525*(1.-.22*q-.17*pow(q,4.));
    float cap=smoothstep(.908,1.,q);
    pos=center+radial*radius*sqrt(max(0.,1.-cap*cap));
    normal=radial*(1.-cap)+T*cap;
 }
 strand=vec3(0.);
 if(fluff>0.){
   // 同一毛束的三个顶点共用毛根、朝向和色差，尖端顺着毛流收细。
   int corner=gl_VertexID%3;
   float tip=corner==2?1.:0.;
   float side=corner==0?-1.:corner==1?1.:0.;
   vec3 N=normalize(normal);
   float seed=hash(root.xy*63.+root.z*15.);
   float scatter=hash(root.zy*51.+root.x*21.);
   float tuft=sin(23.*root.y+4.*root.x+3.*sin(7.*root.z));
   float len=.0029,width=.00065;
   vec3 comb=growth*.7;
   bool dark=style==6.?albedo.r>.5:albedo.r<.3;
   vec2 mood=dark?groom.zw:groom.xy;
   if(style==6.){
     float ruff=exp(-5.*(root.z+.38)*(root.z+.38));
     float mask=1.-smoothstep(.26,.85,root.x+.13*(scatter-.5));
     len=(.0047+.0047*ruff)*mask;
     width=.00094*mask;
     comb=-normalize(axisX)*.65+growth*(.33-.95*ruff);
   }else if(style==4.){
     len=.0069+.0013*root.x;
     width=.00091;
     comb=-growth*.94+normalize(axisX)*.39;
   }else if(style==7.){
     len=.0065*(1.-.74*smoothstep(.65,1.,sphere.z));
     width=.00083;comb=growth*1.05;
   }else if(style==1.){
     len=.003*(1.-smoothstep(.1,.74,root.x));
     comb=growth*1.18;
   }else if(style==2.){
     len=.0078;width=.0012;comb=-growth*.75;
   }else if(style==5.){
     len=.0021*smoothstep(-.4,.35,root.z);
     comb=normalize(axisX)*.44;
   }
   // 轻抚时毛贴向身后，警觉生气时尾巴和背毛蓬起，腾空时沿身形后掠。
   float raise=mood.x*(style==7.?.50:.28);
   if(style==6.||style==4.||style==7.){
     len*=1.+raise-.22*mood.y;
     comb*=1.-.48*raise+.52*mood.y;
   }
   vec3 across=cross(N,comb);
   vec3 flow=comb-N*dot(comb,N)+across*(.44*(scatter-.5)+.15*tuft);
   vec3 dir=N+flow;
   vec3 ribbon=cross(dir,vec3(0.,2.76,1.74)-pos);
   ribbon/=max(.001,length(ribbon));
   len*=.52+.61*seed+.10*tuft;
   pos+=tip*len*dir+(1.-tip)*(ribbon*side*width*fluff-.00042*N);
   normal=normalize(N+.18*flow+.09*across*tuft);
   strand=vec3(side,tip,scatter-.5);
 }
 viewDir=vec3(0.,2.76,1.74)-pos;
 tint=albedo;mode=style;
 gl_Position=screen(pos);
}
