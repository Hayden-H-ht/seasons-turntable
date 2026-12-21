out vec3 color;
void main(){
 int i=gl_VertexID/6,j=gl_VertexID%6;
 vec2 key=vec2(i%256,i/256)+13.9;
 float r=sqrt(.042+.91*hash(key)),phi=tau*hash(key+1.5);
 float l=hash(key+2.5),w=hash(key+8.),seed=hash(key+24.5);
 vec2 p=r*vec2(cos(phi),sin(phi));
 vec4 s=seasons(p);
 vec2 v=vec2((j==0||j==3||j==5)?-1.:1.,(j<2||j==3)?-1.:1.);
 float z=.0, width=.0,stretch=1.,rot=.0;
 vec3 c=vec3(0);
 if(i<9000){
   float k=(s.x+s.y*step(.948,l))*smoothstep(.075,.17,min(distance(p,cat[0].xy),distance(p,cat[1].xy)));
   float wave=sin(t*2.7+phi*9.+r*4.);
   z=k*(.046+.026*w)+.003;
   p+=vec2(.011*wave,.009*cos(t*2.+r*4.));
   c=vec3(.97,1.,.88)*(.56+.52*w+.18*wave);
   width=.00132*k*(.43+seed);
 } else if(i<14500){
   float up=fract(seed+.20*t);
   p+=vec2(-p.y,p.x)*(.28*up)+vec2(.024*sin(t*3.+phi),.012*cos(t*4.+phi));
   z=.035+.35*up*(.55+w*.65);
   width=.00112*s.z*(.55+w)*smoothstep(0.,.08,up)*(1.-smoothstep(.6,1.,up));
   rot=t*(3.+l*6.)+phi*3.; stretch=1.6+1.55*seed;
   c=vec3(1.,.77+.18*l,.47+.27*l)*(.81+.16*sin(rot));
 } else if(i<23000){
   float fall=fract(w-t*(.28+.17*l));
   p*=1.18;
   p+=.075*vec2(sin(t*1.5+seed*52.),cos(t+phi*7.));
   z=.027+fall*(.35+.4*seed);
   width=.00146*(.44+seed)*s.w*smoothstep(0.,.12,fall)*(1.-smoothstep(.78,1.,fall));
   c=vec3(.86,.91,1.)*(.64+.65*l);
 }else{
   p*=.94;
   z=.045+seed*.29+.055*cos(t*1.7+phi);
   p+=.04*vec2(sin(t*1.5+phi),cos(t*1.2+seed));
   width=(.002+.001*w)*s.y*pow(.5+.5*sin(t*3.+seed*82.),3.);
   rot=sin(t*4.+3.*phi)*.6;
   stretch=2.15;c=vec3(1.35,1.3,.62);
 }
 if(width<.00019){gl_Position=vec4(2.,2.,2.,1.);return;}
 vec4 q=screen(vec3(p,z));
 if(i>=9000){
   float fade=1.;
   for(int index=0;index<2;index++){
     vec2 delta=(q.xy-screen(vec3(cat[index].xy,cat[index].z+.072)).xy)/fit;
     fade*=smoothstep(.056,.155,length(delta*vec2(1.,.54)));
   }
   width*=.16+.84*fade;
 }
 vec2 dx=mat2(cos(rot),sin(rot),-sin(rot),cos(rot))*(v*vec2(stretch,1.));
 q.xy+=dx*width*fit*vec2(.72,1.27)/(1.+q.z*.5);
 gl_Position=q;color=c;
}
