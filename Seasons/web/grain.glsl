in vec2 grainUV;
flat in vec3 grainTint;
flat in float kind;
out vec4 frag;
void main(){
  float shade0=1.;
  if(kind>.5){
    vec2 p=grainUV;
    p.x*=1.+.24*p.y;
    if(dot(p,p)>1.)discard;
    shade0=1.07-.20*p.x+.12*p.y-.15*dot(p,p);
  }
  frag=vec4(grainTint*shade0,1.);
}
