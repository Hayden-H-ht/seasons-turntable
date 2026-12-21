in vec4 stamp;
out vec2 padUV;
flat out float pressure;
void main(){
  padUV=corner(gl_VertexID);
  pressure=stamp.w;
  gl_Position=vec4(stamp.xy+rotate2(stamp.z)*padUV*.015,0.,1.);
}
