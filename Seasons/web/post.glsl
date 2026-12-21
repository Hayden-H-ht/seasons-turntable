in vec2 uv;
uniform sampler2D img;
out vec4 frag;
vec4 blur(float level){
 vec4 c=vec4(0.);
 for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
   vec2 xy=uv+vec2(i,j)*exp2(level)/vec2(textureSize(img,0));
   c+=textureLod(img,xy,level);
 }
 return c/9.;
}
void main(){
 vec4 pixel=texture(img,uv);
 vec3 c=pixel.rgb;
 vec4 nearLight=blur(2.3),farLight=blur(4.15);
 vec3 sm=nearLight.rgb,lg=farLight.rgb;
 vec3 glow=max(vec3(0.),sm-.69)*.13+max(vec3(0.),lg-.60)*.055;
 c=c*.928+.045*sm+.026*lg+glow;
 float halo=.43*(1.-nearLight.a)+.29*(1.-farLight.a);
 c+=vec3(1.,.73,.36)*halo*(.045+.955*pixel.a)*(.91+.09*sin(t*3.8));
 float v=length((uv-.5)*vec2(1.1,.84));
 c*=1.-.29*smoothstep(.32,.738,v);
 c+=.003*(hash(gl_FragCoord.xy)-.5);
 
 frag=vec4(c,1.);
}
