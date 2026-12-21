// 同一时刻可直接重建每片雪的位置，拖动进度时无需从头模拟。
uniform float seconds;
uniform vec4 stepDust[16];
out vec2 flakeUV;
flat out vec4 flake; // 透明度、晶枝清晰度、失焦量、色温
void main(){
  int i=gl_InstanceID;
  vec2 key=vec2(i%97,i/97)+41.3;
  float mass=hash(key+2.4),seed=hash(key+5.7),phi=tau*hash(key+7.7);
  float alpha,size,detail,blur,rotation,tilt,z;
  vec2 p;
  if(i<160){
    // 软雪在爪垫边缘被挤起，以短抛物线落回表面。
    vec4 hit=stepDust[i/10];
    float age=hit.z-.025*seed;
    float impulse=(.062+.101*mass)*hit.w;
    float life=2.*impulse/.93;
    if(hit.w<=0.||age<0.||age>=life){gl_Position=vec4(2.);return;}
    p=hit.xy+vec2(cos(phi),sin(phi))*(.008+(.028+.121*seed)*age);
    z=snow(p)+.002+impulse*age-.465*age*age;
    alpha=.88*(1.-smoothstep(.42,1.,age/life))*seasons(p).w;
    size=.0018+.0027*seed;
    rotation=phi;tilt=1.;blur=.26;detail=0.;
  }else{
    bool farAway=i<760;
    bool nearEye=i>=1510;
    // 终端速度受片径和迎风面积影响。仅在完全隐去后更换落点。
    float ceiling=farAway?.63+.36*mass:nearEye?1.31+.14*mass:.84+.47*mass;
    float speed=(.063+.048*seed+.021*mass)*(farAway?.84:nearEye?1.07:1.);
    float travel=seconds*speed/ceiling+hash(key+9.1);
    float u=fract(travel);
    vec2 drop=key+vec2(17.3,32.71)*mod(floor(travel),127.);
    float x=hash(drop)*2.-1.,y=hash(drop+13.2);
    p=farAway?vec2(x*1.82,-1.56+.89*y):
      nearEye?vec2(x*1.24,.64+.77*y):vec2(x*1.43,-.91+1.97*y);
    float breeze=.29*seconds+1.67*p.y+.53*p.x;
    float flutter=(.86+.72*mass)*seconds+phi;
    // 一阵风一起带动相邻雪片，单片的侧摆与翻转保留各自相位。
    p+=vec2(.105*sin(breeze)+.036*sin(.65*breeze+1.5*p.y)+.024*sin(flutter),
            .037*cos(breeze*1.22)+.016*cos(flutter*.83));
    float snowMix=seasons(p).w,over=1.-smoothstep(.98,1.16,length(p));
    float weight=mix(atmosphere.w,snowMix,over);
    if(weight<.0005){gl_Position=vec4(2.);return;}
    float height=(1.-u)*ceiling;
    z=snow(p)+height*(1.+.014*sin(flutter)*smoothstep(.0,.24,u));
    float fades=smoothstep(0.,.13,u)*(1.-smoothstep(mix(.81,.955,over),1.,u));
    float turn=cos(.84*flutter+.52*sin(breeze));
    float area=.48+.52*abs(turn);
    rotation=phi+seconds*(.17+.45*mass)*(seed<.5?1.:-1.)+.29*sin(flutter);
    float big=mass*mass;
    size=(farAway?.0026+.0028*big:nearEye?.006+.010*big:.0032+.0045*big);
    detail=nearEye?smoothstep(.12,.78,big):.45*smoothstep(.55,1.,big);
    blur=nearEye&&seed<.36?.89:farAway?.31:.10;
    tilt=mix(.61+.39*area,1.,blur);
    alpha=weight*fades*(.70+.30*area)*(farAway?.49:nearEye?.84:.76);
    if(nearEye&&seed<.36){alpha*=.27;size*=1.68;detail=0.;}
  }
  vec4 q=screen(vec3(p,z));
  if(i>=160){
    // 只在小猫轮廓前方压低不透明度，保留脸和耳尖。
    for(int j=0;j<2;j++){
      vec2 delta=(q.xy-screen(vec3(cat[j].xy,cat[j].z+.059)).xy)/fit;
      alpha*=mix(.085,1.,smoothstep(.037,.104,length(delta*vec2(1.,.5625))));
    }
  }
  vec2 uv=corner(gl_VertexID);
  vec2 delta=rotate2(rotation)*(uv*vec2(1.,tilt));
  q.xy+=delta*size*fit*vec2(.70,1.244444)/(1.-depth(vec3(p,z))/d);
  gl_Position=q;
  flakeUV=uv;
  flake=vec4(alpha,detail,blur,seed);
}
