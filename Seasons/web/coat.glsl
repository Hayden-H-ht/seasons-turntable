in vec3 local,normal,viewDir;
in vec3 strand;
uniform float fluff;
flat in vec3 tint;
flat in float mode;
out vec4 frag;
float oval(vec2 p,vec2 center,vec2 radius){
  float r=length((p-center)/radius);
  float aa=max(.005,fwidth(r)*.53);
  return 1.-smoothstep(1.-aa,1.+aa,r);
}
void main(){
 vec3 p=normalize(local),N=normalize(normal),eye=normalize(viewDir);
 float rim=pow(1.-clamp(dot(N,eye),0.,1.),2.);
 vec3 L=normalize(vec3(-.4,.18,1.));
 float sun=dot(N,L);
 if(mode>=10.){
   float yarn=0.;
   if(mode==10.){
     float u=p.z+.48*p.x-.17*p.y;
     float v=p.y-.39*p.z+.55*p.x;
     float line=mix(v,u,smoothstep(.35,.42,abs(v)));
     yarn=.125*cos(line*39.)+.055*cos(line*76.);
   }
   frag=vec4(tint*(.83+.28*sun+yarn)+vec3(.31,.18,.12)*rim,1.);
   return;
 }
 if(mode==3.||mode==8.||mode==9.){
   vec3 R=reflect(-eye,N);
   float gloss=pow(max(0.,dot(R,L)),12.)+.61*pow(max(0.,dot(R,normalize(vec3(.8,-.2,.6)))),8.);
   float edge=pow(1.-abs(dot(N,eye)),3.);
   vec3 metal=tint*(.75+.24*sun+.08*R.z)+vec3(1.,.88,.62)*(.56*gloss+.27*edge);
   if(mode==8.)metal+=tint*(.18+.08*cos(p.z*17.-spin*tau));
   frag=vec4(metal,1.);return;
 }
 bool dark=mode==6.?tint.r>.5:tint.r<.3;
 vec3 base=tint;
 if(mode==6.)base=dark?vec3(.008,.011,.022):vec3(1.035,.961,.815);
 if(mode==1.){
   float inside=smoothstep(.36,.58,p.x)*smoothstep(-.57,-.29,p.z)*(1.-smoothstep(.64,.87,p.z))
      *(1.-smoothstep(.49,.70,abs(p.y)));
   base=mix(base,dark?vec3(.32,.18,.29):vec3(1.,.62,.59),inside);
 }
 // 暖白主光、冷色轮廓光和金针靠近时的反光。保留暗部与脚底的层次。
 vec3 pos=vec3(0.,2.76,1.74)-viewDir;
 vec2 ray=vec2(cos(spin*tau),sin(spin*tau));
 vec2 shaft=ray*clamp(dot(pos.xy,ray),0.,1.)-pos.xy;
 float gold=exp(-dot(shaft,shaft)*37.)*(.32+.68*max(0.,dot(N,normalize(vec3(shaft,.044)))));
 float key=.5+.5*dot(N,normalize(vec3(-.68,-.44,.84)));
 float back=smoothstep(-.58,.89,dot(N,normalize(vec3(.58,-.72,.67))));
 float glint=pow(max(0.,dot(N,normalize(L+eye))),11.);
 float bounce=atmosphere.w*.06+.03*atmosphere.x;
 vec3 col;
 if(dark){
    col=base*(.42+key)+vec3(.009,.013,.027)*(key*key+bounce)+vec3(.017,.023,.039)*glint;
    col+=vec3(.28,.47,.91)*rim*(.16+back*1.48)+vec3(.34,.20,.065)*gold*(.04+rim);
 }else{
    col=base*(.776+.149*key+.036*sun+.27*bounce)+vec3(.043,.04,.025);
    col+=vec3(.048,.056,.065)*glint+vec3(.25,.21,.15)*rim*(.51+back)+vec3(.081,.064,.034)*gold;
    col*=mix(vec3(1.),vec3(.80,.824,.87)+.13*key,atmosphere.w);
 }
 if(fluff>0.){
   float tip=strand.y,grain=strand.z;
   float edge=pow(1.-abs(dot(N,eye)),1.45);
   if(dark){
      col=col*.51+vec3(.043,.050,.072)*(.50+key+.72*grain)
          +vec3(.21,.29,.46)*(edge*(.14+.56*back)+.145*tip);
   }else{
      col*=.84+.147*tip+.113*grain;
      col+=vec3(.13,.104,.07)*(edge+.6*back);
   }
   float alpha=(.96-.41*tip)*(1.-.52*abs(strand.x));
   frag=vec4(col,alpha);return;
 }
 if(mode==5.&&p.z<-.2){
   vec2 toe=vec2(p.x,abs(p.y));
   float pads=max(oval(toe,vec2(-.18,0.),vec2(.32,.44)),
       max(oval(toe,vec2(.47,0.),vec2(.17,.16)),oval(toe,vec2(.32,.42),vec2(.145,.15))));
   col=mix(col,dark?vec3(.52,.33,.43):vec3(1.,.58,.56),pads);
 }
 if(mode==6.&&p.x>.13){
   vec2 q=vec2(abs(p.y),p.z);
   float closed=smoothstep(.13,.92,tint.g);
   vec2 blush=(q-vec2(.58,-.23))/vec2(.225,.139);
   col=mix(col,dark?vec3(.69,.30,.38):vec3(1.,.45,.40),
       exp(-dot(blush,blush))*(.46+.21*closed));
   // 两层虹膜、偏向光源的高光，眯眼时沿弧线收成弯月。
   float dx=q.x-.437;
   vec2 ec=vec2(.437,.047+closed*(.039-2.8*dx*dx)+tint.b*.62*dx);
   vec2 size=vec2(.177,mix(.209-.090*tint.b,.041,closed));
   vec2 e=(q-ec)/size;
   float lid=oval(q,ec,size);
   vec3 ink=vec3(.084,.043,.048);
   vec3 iris=dark?vec3(1.,.76,.38):vec3(.58,.30,.14);
   vec3 pupil=mix(dark?vec3(.034,.026,.048):ink,iris,
     smoothstep(.51,.90,length(e+vec2(0.,.115)))*(dark?.99:.68));
   float shine=oval(e,vec2(-sign(p.y)*.27,.36),vec2(.29));
   pupil=mix(pupil,vec3(1.,.99,.94),shine);
   col=mix(col,mix(pupil,dark?vec3(.99,.81,.58):ink,closed),lid);
   // 小小的倒三角鼻，嘴角向上收。
   vec2 tip=vec2(q.x,q.y+.201);
   float nose=oval(tip,vec2(0.),vec2(max(.047,.106+.43*tip.y),.076));
   float lip=oval(q,vec2(.103,-.377+7.*(q.x-.103)*(q.x-.103)),vec2(.112,.036));
   float line=oval(q,vec2(0.,-.274),vec2(.028,.072));
   col=mix(col,dark?vec3(.83,.65,.61):vec3(.33,.133,.12),max(line,lip));
   col=mix(col,dark?vec3(1.,.64,.62):vec3(.72,.27,.25),nose);
 }
 // 中间帧的透明度通道只给白猫留一张轮廓蒙版，避免让积雪和星星一起泛光。
 frag=vec4(col,dark?1.:0.);
}
