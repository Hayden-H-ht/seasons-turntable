in vec2 padUV;
flat in float pressure;
out vec4 frag;
void main(){
  vec2 p=vec2(padUV.x,abs(padUV.y));
  // 分开的四枚趾垫与双叶掌垫。红通道储存压深，绿通道储存挤出的雪边。
  float heel=length((p-vec2(-.235+.09*cos(7.*p.y),.11))/vec2(.32,.32));
  float toes=min(length((p-vec2(.405,.152))/vec2(.202,.138)),
                 length((p-vec2(.22,.453))/vec2(.176,.135)));
  float r=min(heel,toes);
  float pad=1.-smoothstep(.53,1.19,r);
  float bank=smoothstep(.85,1.13,r)*(1.-smoothstep(1.14,1.66,r));
  float base=1.-smoothstep(.38,.81,length(p));
  frag=vec4(pressure*(.80*pad+.2*base),pressure*bank,0.,1.);
}
