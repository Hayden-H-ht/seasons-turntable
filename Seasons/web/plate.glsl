in vec2 uv;
out vec4 frag;
uniform sampler2D sky;
vec3 brass=vec3(.93,.796,.55);
void main(){
 vec2 q=((uv-.5)/fit*vec2(800.,-450.)+vec2(10,15)+frameShift)/f;
 if(q.y < -.65 || q.y > .84 || abs(q.x)>1.13){frag=vec4(texture(sky,uv).rgb+skyHue()*(1.-.6*length(uv-vec2(.49,.45))),1.);return;}
 vec2 p=plane(q,0.);
 float r=length(p), dir=ang(p);
 vec3 c=texture(sky,uv).rgb+skyHue()*(1.-.6*length(uv-vec2(.49,.45)));
 if(r<1.017){
    float g=.5+.5*sin(880.*r);
    float k=pow(abs(sin(dir*2.+.2)),12.);
    c=vec3(.014,.015,.021)+vec3(.009*g+.031*k*(.6+g)+.012*cos(r*101.));
    if(r>1.) c=vec3(.005)+vec3(.017)*k;
    float tick=abs(fract(dir*60./tau+.5)-.5);
    if(r>.977 && r<.999 && tick<.064) c=brass*(.4+.17*k);
    vec4 s=seasons(p);
    vec3 under=s.x*vec3(.115,.207,.083)+s.y*vec3(.092,.17,.008)+s.z*vec3(.225,.115,.053);
    if(r<.985) c=mix(c,under/max(.001,1.-s.w),1.-s.w);
    c*=.5+.5*smoothstep(.17,.28,r);
 } else if(length(plane(q,-.075))<1.017) c=vec3(.003,.003,.006);
 if(phase<1.||phase>=3.||pinned.w>0.){
    vec2 w=plane(q,.033);w=plane(q,snow(w));
    float rad=length(w);
    vec3 ice=vec3(.65,.708,.819)+.113*(fb(42.*w)-.5)+.084*(n(w*7.)-.5)+.035*w.x;
    ice*=.68+.32*smoothstep(.17,.28,rad);
    ice*=shade(w);
    ice*=1.-.46*smoothstep(.936,1.,rad);
    float sn=seasons(w).w;
    if(rad<.991) c=mix(c,ice,sn);
    if(r>.954 && r<1. && rad>=.991) c+=vec3(.32,.335,.39)*sn*smoothstep(.954,.982,r);
 }
 vec2 h=plane(q,.055);
 float m=length(h), k=.50+.39*pow(abs(sin(ang(h)-.6)),4.);
 if(m<.19||r<.19||(abs(p.x)<.19 && h.y>0. && p.y<0.)){
    c=vec3(.008,.008,.012)+vec3(.016*pow(abs(cos(ang(h)*2.)),9.));
    if(m<.19 && m>.179) c=brass*k;
    if(abs(m-.103)<.00175) c=brass*k*.48;
    if(m>.19 && m<.196 && r<.19) c=brass*.12;
    if(m<.02) c+=.025;
 }
 frag=vec4(max(c,vec3(0)),1.);
}
