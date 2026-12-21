in vec2 uv;
out vec4 frag;
void main(){
  vec3 c=vec3(.012,.013,.021);
  vec2 p=(uv-.5)*vec2(800.,450.)/fit+vec2(400.,225.)+frameShift*vec2(1.,-1.);
  float y=p.y-327.-.20*(p.x-400.);
  float z=(y+85.*(fb(p*.008)-.5))/55.;
  float g=exp(-z*z)*(fb(p*.035)*.7+.42*hash(p)+.2*hash(floor(p*vec2(.02,1.))));
  c+=vec3(.164,.178,.25)*pow(g,1.75);
  for(int i=0;i<3;i++){
    vec2 u=p/(6.+float(i)*8.)+float(i)*26.;
    vec2 cell=floor(u);
    float power=pow(hash(cell+35.),6.);
    vec2 w=fract(u)-vec2(.15+.7*hash(cell),.15+.7*hash(cell+7.3));
    float r=length(w)*(6.+float(i)*8.);
    float l=.24+.11*float(i);
    c+=mix(vec3(.68,.77,1.),vec3(1.,.92,.82),hash(cell+16.))*power*(exp(-r*r/(l*l))+.115*exp(-r*r/(19.*l*l)))*(.4+.57*float(i)+1.5*g);
  }
  frag=vec4(c,1.);
}
