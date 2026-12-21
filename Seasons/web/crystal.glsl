in vec2 flakeUV;
flat in vec4 flake;
out vec4 frag;
void main(){
  float r=length(flakeUV);
  float blur=flake.z;
  float aa=clamp(fwidth(r)*.65,.022,.46);
  float soft=exp(-(4.1-1.7*blur)*r*r)*(1.-smoothstep(.67,1.,r));
  float core=1.-smoothstep(.36-aa,.48+aa,r);
  float body=mix(.62*core+.38*soft,soft,blur);
  if(flake.y>.001){
    // 将六个扇区折叠到一根晶枝，中心和两级侧枝各自抗锯齿。
    vec2 v=abs(flakeUV);
    if(v.y>.57735*v.x)v=abs(vec2(dot(v,vec2(.5,.8660254)),dot(v,vec2(-.8660254,.5))));
    float twig=min(abs(v.x-.32-.72*v.y),abs(v.x-.57-.74*v.y)+.019);
    float dist=min(v.y,max(twig,v.y-.232));
    float arms=(1.-smoothstep(.026-aa*.66,.094+aa,dist))*(1.-smoothstep(.76,.96,r));
    body=mix(body,min(1.,arms+.41*soft),flake.y);
  }
  vec3 ice=mix(vec3(.78,.881,1.),vec3(1.,.994,.95),.36+.62*flake.w);
  frag=vec4(ice,body*flake.x);
}
