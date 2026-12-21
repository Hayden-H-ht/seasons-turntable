// 叶片沿中脉分成两翼，六段曲率同时控制卷边和翻动。
out vec2 leafUV;
flat out vec3 leafTint;
void main(){
  int i=gl_InstanceID,j=gl_VertexID/6;
  vec2 key=vec2(i%49,i/49)+9.81,v=corner(gl_VertexID%6);
  float x=(float(j/2)+.5+.5*v.x)/3.-1.;
  float y=(j%2==0)?(.5*v.y-.5):(.5*v.y+.5);
  float hue=hash(key+2.9),seed=hash(key+7.3),scale=hash(key+11.71);
  bool flying=i<42;
  float u=flying?fract(seed+t*(.129+.084*scale)):1.;
  float airborne=1.-smoothstep(.58,.88,u);
  float fade=smoothstep(.0,.12,u)*(flying?1.-smoothstep(.918,1.,u):1.);
  float phi=tau*hash(key),r=sqrt(.066+.82*hash(key+1.5));
  float sway=t*2.8+phi*8.+seed*18.;
  vec2 root=r*vec2(cos(phi),sin(phi));
  vec2 drift=vec2(.071*sin(sway)+.081*cos(phi*2.6),.055*cos(.74*sway));
  root+=airborne*drift+.007*vec2(sin(sway),cos(.73*sway+phi));
  float s=seasons(root).z;
  if(s<.001){gl_Position=vec4(2.,2.,2.,1.);return;}
  vec2 ray=vec2(cos(spin*tau),sin(spin*tau));
  float bend=.54+.46*smoothstep(.0,.053,length(root-ray*max(0.,dot(root,ray))));
  for(int k=0;k<2;k++){
    float gap=distance(root,cat[k].xy);
    bend*=.14+.86*smoothstep(.03,.139,gap);
    fade*=smoothstep(.048,.121,gap);
  }
  float height=(.060+.036*hue)*bend*s;
  height+=.58*(.6+.5*hue)*max(0.,.86-u)+.028*sin(sway)*airborne;
  float turn=seed*35.+.08*sin(sway)+airborne*(2.18*u+sin(.51*sway));
  float roll=.17*sin(sway)+airborne*(7.9*u+phi);
  float len=(.009+.015*scale)*fade*s;
  float wide=.58*(1.-x*x)*(.82-.23*x)*y;
  vec2 off=rotate2(turn)*vec2(x,wide*cos(roll)+.13*x*x);
  float curl=.244*x*x+.23*abs(wide)+.13*x*y+wide*sin(roll);
  vec3 pos=vec3(root+len*off,height+len*curl);
  vec3 russet=mix(vec3(.60,.127,.035),vec3(.977,.437,.096),smoothstep(.0,.54,hue));
  vec3 color=mix(russet,vec3(1.,.743,.188),smoothstep(.54,1.,hue));
  leafTint=color*(.83+.18*seed+.11*sin(turn)+.12*airborne)*(.72+.28*shade(root));
  leafUV=vec2(x,y);
  gl_Position=screen(pos);
}
