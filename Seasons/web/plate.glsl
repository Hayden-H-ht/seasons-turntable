in vec2 uv;
out vec4 frag;
uniform sampler2D sky,imprints;
vec3 brass=vec3(.93,.796,.55);
void main(){
 vec2 q=((uv-.5)/fit*vec2(800.,-450.)+vec2(10,15)+frameShift)/f;
 gl_FragDepth=.97;
 vec3 c=texture(sky,uv).rgb*(1.-.46*atmosphere.w)+skyHue()*(1.-.6*length(uv-vec2(.49,.45)));
 if(q.y < -.65 || q.y > .84 || abs(q.x)>1.13){frag=vec4(c,1.);return;}
 vec2 p=plane(q,0.);
 float r=length(p), dir=ang(p);
 if(r<1.017){
    gl_FragDepth=.5-.275*depth(vec3(p,0.));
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
 } else if(length(plane(q,-.045))<1.017) c=vec3(.003,.003,.006);
 if(((phase<1.||phase>=3.)&&autoWeight>0.||pinned.w>0.)&&r<1.16){
    vec2 w=plane(q,.034);
    float h=snow(w);
    w=plane(q,h);h=snow(w);w=plane(q,h);
    float rad=length(w);
    float sn=seasons(w).w;
    vec2 tUV=.5+.5*w;
    vec2 mark=textureLod(imprints,tUV,0.).rg;
    float layer=h-.0032*mark.r+.0009*mark.g;
    // 用风吹起的波纹和爪印共同重建表面法线。光从左上方掠过。
    float wave=n(w*vec2(13.,34.)+2.*sin(w.y*8.-w.x*4.))-.5;
    float grain=n(w*135.)-.5;
    vec3 point=vec3(w,layer+.0025*wave+.00030*grain);
    vec3 N=normalize(cross(dFdy(point),dFdx(point)));
    float sun=clamp(.50+1.43*dot(N,vec3(-.74,-.62,.0)),0.,1.);
    vec3 ice=mix(vec3(.413,.515,.693),vec3(.868,.914,.97),sun);
    ice+=.049*(fb(21.*w)-.5)+.018*grain+.013*wave;
    ice+=vec3(.005,.013,.028)*smoothstep(.14,.87,rad);
    ice-=vec3(.082,.075,.062)*smoothstep(.32,.95,rad)*(.5+.5*sin(dir*3.+.52));
    ice+=vec3(.18,.19,.22)*smoothstep(.955,1.,hash(floor(w*444.)))*sun;
    ice=mix(ice,vec3(.241,.346,.521),mark.r*.55);
    ice+=vec3(.09,.095,.083)*mark.g;
    float focus=1.-smoothstep(.58,.985,rad);
    ice*=.67+.33*focus;
    ice=mix(ice,vec3(.34,.405,.53),smoothstep(.76,.99,rad)*.24);
    ice*=shade(w);
    float rim=.976+.012*(n(w*29.)-.5)+.006*(n(w*63.)-.5);
    ice*=1.-.19*smoothstep(.938,rim,rad);
    if(rad<rim){
      c=mix(c,ice,sn);
      gl_FragDepth=mix(gl_FragDepth,.5-.275*depth(vec3(w,layer)),sn);
    }else if(r>.915&&r<.979){
      float wall=1.-smoothstep(0.,.061,rad-rim);
      vec3 edge=mix(vec3(.18,.246,.37),vec3(.436,.548,.717),wall);
      c=mix(c,edge*(.84+.17*n(p*76.)),sn*smoothstep(.915,.947,r));
    }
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
