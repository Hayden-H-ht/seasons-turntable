in vec2 leafUV;
flat in vec3 leafTint;
out vec4 frag;
void main(){
  vec2 p=leafUV;
  float side=abs(p.y);
  float v=fract(2.55*p.x-1.02*side);
  float center=1.-smoothstep(.01,.13,side);
  float vein=1.-smoothstep(.01,.12,abs(v-.5));
  if(side>.84+.14*v)discard;
  vec3 col=leafTint*(.93-.16*p.y+.073*vein+.084*center);
  frag=vec4(col+vec3(.17,.119,.031)*center,1.);
}
