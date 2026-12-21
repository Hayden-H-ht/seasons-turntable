// 四段柔软的秆、交错的籽粒与细芒。少数靠盘沿生长的麦穗会留到冬天。
out vec2 grainUV;
flat out vec3 grainTint;
flat out float kind;
void main(){
  int i=gl_InstanceID,j=gl_VertexID/6;
  vec2 v=corner(gl_VertexID%6);
  vec2 key=vec2(i%59,i/59)+2.14;
  float u=hash(key),l=hash(key+1.8),m=hash(key+21.8),h=hash(key+34.5);
  float r=sqrt(.052+.837*m),phi=tau*u;
  if(i<168){
    // 露出积雪的是疏密不同的小簇，盘心保留两只猫的活动空间。
    float clump=float(i/7);
    float a0=hash(vec2(clump,44.17));
    phi=clump*2.39996+.53*a0+.059*(l-.5);
    r=.777+.169*a0+.047*(m-.5);
  }
  vec2 root=r*vec2(cos(phi),sin(phi));
  vec4 s=seasons(root);
  float fall=s.z,frost=i<168?s.w:0.,amount=fall+frost;
  if(amount<.003){gl_Position=vec4(2.,2.,2.,1.);return;}
  float ice=frost/amount;
  float wave=n(root*4.+vec2(-.67*t,.23*t))-.5;
  float swell=n(root*vec2(7.,4.)+vec2(.81*t,-.37*t))-.5;
  float wind=.5*sin(12.*root.x+5.*root.y+3.*swell-t*1.92)+.5*cos(10.*root.y+2.*root.x+t*2.14+5.*wave);
  vec2 tilt=.036*vec2(1.9*swell+wind,1.8*wave-.64*wind)+.026*vec2(-root.y,root.x);
  tilt=mix(tilt,vec2(.003*cos(.61*t+phi),.002*sin(.58*t+phi)),ice);
  tilt+=vec2(l-.5,h-.5)*.036;
  float lift=1.;
  for(int k=0;k<2;k++){
    vec2 delta=root-cat[k].xy;
    float nearCat=exp(-dot(delta,delta)*93.-cat[k].z*6.);
    tilt+=delta*nearCat*.92;lift-=nearCat*1.21;
  }
  vec2 hand=vec2(cos(spin*tau),sin(spin*tau));
  float gap=length(root-hand*max(0.,dot(hand,root)));
  lift*=.40+.60*smoothstep(.01,.09,gap);
  lift*=1.-.86*plaything.z*(1.-smoothstep(.02,.084,distance(root,plaything.xy)));
  float height=mix((.081+.048*h)*(1.+wave*.29+.14*wind),.014+.044*h,ice);
  height*=amount*max(.048,lift);
  float scale=amount*max(.1,lift)*mix(.75+.35*m,.66+.18*m,ice);
  float z0=frost*(snow(root)-.004);
  tilt*=amount*max(.17,lift);
  float pos,offset=0.;
  kind=0.;
  if(j<4){
    pos=(float(j)+.5+.5*v.y)*.25;
    offset=v.x*.00119*scale*(1.-pos*.48);
  }else if(j<13){
    kind=1.;
    float k=float(j-4),side=(j%2==0)?-1.:1.;
    pos=.706+.0319*k+.059*v.y;
    offset=scale*(side*(.0031+.0019*v.y)+v.x*.00254)*(1.-.027*k);
  }else{
    pos=1.+.072*(v.y+1.);offset=.00062*v.x*scale;
  }
  vec3 p=vec3(root+tilt*pos*pos+vec2(offset,.26*offset),z0+height*pos);
  float light=(.72+.27*m+.11*wind)*(.70+.30*shade(root));
  vec3 straw=mix(vec3(.445,.24,.069),vec3(.79,.557,.245),pos);
  vec3 grain=mix(vec3(.77,.408,.121),vec3(1.,.812,.44),l);
  vec3 frozen=mix(vec3(.38,.288,.208),vec3(.661,.507,.33),h);
  if(kind>.5)frozen=mix(frozen,vec3(.87,.919,1.),smoothstep(.71,.90,pos-.22*m));
  grainTint=mix(mix(straw,grain,kind),frozen,ice)*light;
  grainUV=v;gl_Position=screen(p);
}
