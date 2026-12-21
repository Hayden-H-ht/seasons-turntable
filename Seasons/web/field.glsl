out vec3 color;
void main(){
 int blade=gl_VertexID/5;
 int j=gl_VertexID%5;
 vec2 key=vec2(blade%1024,blade/1024);
 float r=sqrt(.034+.93*hash(key)),phi=hash(key+77.33)*tau;
 vec2 e=vec2(cos(phi),sin(phi)),p=r*e;
 vec4 s=seasons(p);
 if(s.w>.997){gl_Position=vec4(2.,2.,2.,1.);return;}
 float h=hash(key+8.97), l=hash(key+72.63),o=hash(key+46.2);
 float w=n(4.*p+vec2(-.67*t,.23*t))-.5;
 float w2=n(p*vec2(7.,4.)+vec2(.81*t,-.37*t))-.5;
 float billow=.5*sin(12.*p.x+5.*p.y+3.*w2-t*1.92)+.5*cos(10.*p.y+2.*p.x+t*2.14+5.*w);
 float k=s.z,winter=s.w;
 vec2 wind=mix(vec2(.018*w+.009*billow,.019*w2),.039*vec2(w2*1.9+billow,w*1.8-billow*.64)+.029*vec2(-p.y,p.x),k);
 wind=mix(wind,.012*vec2(sin(t*.23+p.y*11.),cos(t*.19+p.x*13.)),winter);
 float flatten=1.;
 for(int i=0;i<2;i++){
    vec2 d0=p-cat[i].xy;
    float m=exp(-dot(d0,d0)*97.)*exp(-cat[i].z*4.);
    wind+=d0*m*.62; flatten-=m*.91;
 }
 float shaft=dot(p,vec2(cos(spin*tau),sin(spin*tau)));
 vec2 toToy=p-plaything.xy;
 flatten*=1.-plaything.z*.94*exp(-dot(toToy,toToy)*189.);
 float offset=dot(p,vec2(-sin(spin*tau),cos(spin*tau)));
 flatten*=1.-.47*smoothstep(.18,.28,shaft)*exp(-offset*offset*510.);
 float len=(.63+.65*h)*dot(s.xyz,vec3(.043,.067,.077))*(1.+.38*w+.13*billow)*max(.10,flatten);
 vec2 tilt=wind+vec2(l-.5,o-.5)*(.017+.033*k+.010*winter);
 float v=j<2?0.:(j==4?1.:.55);
 float side=j==4?0.:(j%2==0?1.:-1.);
 float width=bladeWidth*(.00118+.00045*l)*(1.-.8*v);
 len*=.55+.45*smoothstep(.196,.255,r);tilt*=smoothstep(.186,.256,r);
 vec3 pos= vec3(p+tilt*v*v*sat(len*23.),len*v);
 pos.x+=side*width;
 pos.z+=s.w*.027;
 if(length(pos.xy)<.189)pos.z=-.006;
 float light=(.70+.46*l+.27*o)*(.52+.54*v)*(.83+.32*smoothstep(.18,.46,r));
 light*=1.-.28*smoothstep(.83,1.,r);
 light*=.78+.12*w+.12*w2+.04*billow-.065*p.y;
 light*=.49+.51*shade(p);
 vec3 green=mix(vec3(.14,.26,.146),vec3(.30,.46,.237),h);
 vec3 summer=mix(vec3(.103,.20,.039),vec3(.23,.355,.070),h);
 vec3 wheat=mix(vec3(.354,.202,.099),vec3(.766,.544,.282),h);
 wheat*=.91+.09*billow+.09*w;
 vec3 snowGrass=mix(vec3(.29,.37,.43),vec3(.73,.80,.87),h);
 color=(s.x*green+s.y*summer+s.z*wheat+s.w*snowGrass)/max(.1,s.x+s.y+s.z+s.w)*light;
 float fallen=smoothstep(.56,.84,n(p*vec2(18.,13.)+vec2(t*.04,-t*.03)))*s.z;
 color=mix(color,vec3(.79,.28,.075)*(.72+.28*l),fallen*(.18+.22*o));
 color=mix(color,vec3(.74,.81,.88)*(.72+.22*l),s.w*.22);
 float edge=abs(fract(spin-phi/tau+.5)-.5);
 color+=autoWeight*vec3(.28,.226,.077)*exp(-edge*37.)*v*(1.-k);
 gl_Position=screen(pos);
 vec2 pix=gl_Position.xy/fit*vec2(400.,-225.)+vec2(10.,15.)+frameShift;
 if(length((pix+vec2(0.,13.3))*vec2(1.,1.82))<54. && pos.y<.01)gl_Position.z=.98;
}
