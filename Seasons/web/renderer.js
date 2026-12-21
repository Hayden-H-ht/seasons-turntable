// 普通页以猫咪和中心互动为主，适度裁掉表盘外圈。慢放页保留自己的近景镜头。
function cameraFit(width,height,camera=null){
  const r=width/height,ratio=16/9;
  const zoom=camera?min(camera.maxZoom,camera.zoom*max(1,ratio/r)):min(.96,.92*max(1,(ratio/r)**.4));
  return [min(1,ratio/r)*zoom,min(1,r/ratio)*zoom];
}
function makeRenderer(canvas,camera=null){
  const shift=camera?.shift||[0,0];
  const gl=canvas.getContext('webgl2',{alpha:false,depth:false,antialias:false,powerPreference:'high-performance'});
  if(!gl)throw Error('此浏览器无法启动 WebGL 2，请在启用硬件加速的 Chrome 或 Edge 中打开。');
  const header='#version 300 es\nprecision highp float;\nprecision highp int;\n'+shaders.common+'\n';
  const quad='out vec2 uv;void main(){uv=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));gl_Position=vec4(uv*2.-1.,.94,1.);}';
  const paint='in vec3 color;out vec4 frag;void main(){frag=vec4(color,1.);}';
  function program(name,v,f){
    const p=gl.createProgram();
    for(const [type,src] of [[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]]){
      const s=gl.createShader(type);
      gl.shaderSource(s,header+src);gl.compileShader(s);
      if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(name+' '+gl.getShaderInfoLog(s));
      gl.attachShader(p,s);gl.deleteShader(s);
    }
    gl.linkProgram(p);
    if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(name+' '+gl.getProgramInfoLog(p));
    const loc={p};
    for(const k of ['t','phase','cat[0]','fit','frameShift','bladeWidth','zeroAngle','pinned','autoWeight','spin','atmosphere','plaything','imprints','stepDust[0]','seconds','fluff','groom'])loc[k]=gl.getUniformLocation(p,k);
    return loc;
  }
  const sky=program('star',quad,shaders.stars),plate=program('plate',quad,shaders.plate),
    field=program('grass',shaders.field,paint),motes=program('particles',shaders.motes,paint),
    ears=program('seed heads',shaders.ears,shaders.grain),leaves=program('leaves',shaders.leaves,shaders.veins),
    flakes=program('snowfall',shaders.snowfall,shaders.crystal),prints=program('paw pads',shaders.stamp,shaders.print),
    form=program('cats',shaders.form,shaders.coat),post=program('light',quad,shaders.post);
  function sphere(){
    const out=[],x=22,y=16;
    function vertex(i,j){
      const u=i*tau/x,v=(j/y-.5)*PI;
      out.push(cos(u)*cos(v),sin(u)*cos(v),sin(v));
    }
    for(let i=0;i<x;i++)for(let j=0;j<y;j++){
      vertex(i,j);vertex(i,j+1);vertex(i+1,j+1);
      vertex(i+1,j+1);vertex(i+1,j);vertex(i,j);
    }
    return new Float32Array(out);
  }
  const vao=gl.createVertexArray(),mesh=sphere(),model=gl.createBuffer();
  gl.bindVertexArray(vao);
  function attribute(name,size,stride,offset,rate){
    const i=gl.getAttribLocation(form.p,name);
    gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,size,gl.FLOAT,false,stride,offset);gl.vertexAttribDivisor(i,rate);
  }
  const roots=furRoots();
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER,mesh.byteLength+roots.byteLength,gl.STATIC_DRAW);
  gl.bufferSubData(gl.ARRAY_BUFFER,0,mesh);gl.bufferSubData(gl.ARRAY_BUFFER,mesh.byteLength,roots);
  attribute('sphere',3,0,0,0);
  gl.bindBuffer(gl.ARRAY_BUFFER,model);gl.bufferData(gl.ARRAY_BUFFER,instances.byteLength,gl.DYNAMIC_DRAW);
  ['origin','axisX','axisY','axisZ','albedo','style'].forEach((name,i)=>attribute(name,i===5?1:3,64,12*i,1));
  gl.bindVertexArray(null);

  // 一棵草只用五个顶点。用固定索引的图元重启拼接三角带。
  const grass=gl.createVertexArray(),limit=540000,idx=new Uint32Array(limit*6);
  for(let i=0,k=0;i<limit;i++){
    for(let j=0;j<5;j++)idx[k++]=5*i+j;
    idx[k++]=0xffffffff;
  }
  gl.bindVertexArray(grass);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,idx,gl.STATIC_DRAW);gl.bindVertexArray(null);
  // 把足迹压在一张俯视高度图上，绘制雪面时只采样局部，不遍历历史脚印。
  const stamps=gl.createVertexArray(),stampBuffer=gl.createBuffer(),stampData=new Float32Array(maxTracks*4);
  const dust=new Float32Array(16*4),map=gl.createTexture(),snowFB=gl.createFramebuffer();
  const size=matchMedia('(pointer:coarse)').matches?1024:2048;
  gl.bindVertexArray(stamps);gl.bindBuffer(gl.ARRAY_BUFFER,stampBuffer);
  gl.bufferData(gl.ARRAY_BUFFER,stampData.byteLength,gl.DYNAMIC_DRAW);
  const slot=gl.getAttribLocation(prints.p,'stamp');
  gl.enableVertexAttribArray(slot);gl.vertexAttribPointer(slot,4,gl.FLOAT,false,0,0);gl.vertexAttribDivisor(slot,1);
  gl.bindVertexArray(null);
  gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,map);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RG8,size,size,0,gl.RG,gl.UNSIGNED_BYTE,null);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  gl.bindFramebuffer(gl.FRAMEBUFFER,snowFB);
  gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,map,0);
  if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('浏览器无法绘制雪面。');
  gl.clear(gl.COLOR_BUFFER_BIT);gl.activeTexture(gl.TEXTURE0);
  gl.useProgram(plate.p);gl.uniform1i(plate.imprints,1);
  let lastTracks=null,lastCover=-1;
  function snowMap(tracks,now){
    dust.fill(0);
    for(let i=tracks.length-1,j=0;i>=0&&j<dust.length;i--){
      const pt=tracks[i],age=now-pt.born;
      if(age>.49)break;
      dust[j++]=pt.x;dust[j++]=pt.y;dust[j++]=age;dust[j++]=pt.depth;
    }
    const cover=Math.floor(now*12);
    if(lastTracks===tracks&&(!tracks.length||cover===lastCover))return;
    lastTracks=tracks;lastCover=cover;
    gl.bindFramebuffer(gl.FRAMEBUFFER,snowFB);
    gl.viewport(0,0,size,size);gl.disable(gl.DEPTH_TEST);gl.clear(gl.COLOR_BUFFER_BIT);
    if(!tracks.length)return;
    let j=0;
    for(const pt of tracks){
      const age=now-pt.born;
      stampData[j++]=pt.x;stampData[j++]=pt.y;stampData[j++]=pt.angle;
      stampData[j++]=min(1,pt.depth)*(1-smooth((age-3)/(trackLifetime-3)));
    }
    gl.bindVertexArray(stamps);gl.bindBuffer(gl.ARRAY_BUFFER,stampBuffer);
    gl.bufferSubData(gl.ARRAY_BUFFER,0,stampData,0,j);
    gl.useProgram(prints.p);gl.enable(gl.BLEND);gl.blendEquation(gl.MAX);
    gl.drawArraysInstanced(gl.TRIANGLES,0,6,tracks.length);
    gl.blendEquation(gl.FUNC_ADD);gl.disable(gl.BLEND);gl.bindVertexArray(null);
  }
  const stars=gl.createTexture(),scene=gl.createTexture(),fb=gl.createFramebuffer(),depth=gl.createRenderbuffer();
  function texture(tex,w,h,mip){
    gl.bindTexture(gl.TEXTURE_2D,tex);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,mip?gl.LINEAR_MIPMAP_LINEAR:gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    for(const edge of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,edge,gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
    gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,tex,0);
  }
  let fit=[1,1],w,h;
  const levels=[[65000,1280],[125000,1500],[240000,1820],[380000,2320],[540000,3000]];
  let quality=matchMedia('(pointer:coarse)').matches?1:3;
  function resize(){
    const width=canvas.clientWidth||innerWidth,height=canvas.clientHeight||innerHeight;
    fit=cameraFit(width,height,camera);
    const target=levels[quality][1],px=min(devicePixelRatio*1.5,target/max(width,height));
    w=max(2,Math.round(width*px));h=max(2,Math.round(height*px));
    const native=min(devicePixelRatio,px);
    canvas.width=max(2,Math.round(width*native));canvas.height=max(2,Math.round(height*native));
    gl.bindFramebuffer(gl.FRAMEBUFFER,fb);
    gl.bindRenderbuffer(gl.RENDERBUFFER,depth);gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT24,w,h);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,depth);
    texture(stars,w,h,false);
    gl.viewport(0,0,w,h);gl.disable(gl.DEPTH_TEST);gl.useProgram(sky.p);
    gl.uniform2fv(sky.fit,fit);gl.uniform2fv(sky.frameShift,shift);gl.drawArrays(gl.TRIANGLES,0,3);
    texture(scene,w,h,true);
    if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('浏览器无法建立渲染画布。');
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);
  }
  resize();
  function draw(t,state,cats){
    const {phase,hand,pinned,amount,zero,atmosphere}=state;
    const positions=cats.flatMap(c=>[c.x,c.y,c.z,c.face]);
    const prop=cats[0].prop||cats[1].prop;
    const winter=pinned[3]>0||amount>0&&(phase>=3||phase<1);
    if(winter)snowMap(state.tracks||[],state.trackTime??t);
    const count=levels[quality][0];
    function activate(program){
      gl.useProgram(program.p);
      gl.uniform2fv(program.frameShift,shift);
      gl.uniform2fv(program.fit,fit);gl.uniform1f(program.t,t*.34);gl.uniform1f(program.phase,phase);
      gl.uniform1f(program.spin,hand);gl.uniform1f(program.zeroAngle,zero);
      gl.uniform1f(program.autoWeight,amount);gl.uniform4fv(program.pinned,pinned);
      gl.uniform4fv(program.atmosphere,atmosphere);
      gl.uniform4fv(program['cat[0]'],positions);
      gl.uniform3f(program.plaything,prop?.x||0,prop?.y||0,prop?Math.exp(-prop.fall*12):0);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.viewport(0,0,w,h);
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.enable(gl.DEPTH_TEST);
    gl.bindTexture(gl.TEXTURE_2D,stars);
    activate(plate);gl.drawArrays(gl.TRIANGLES,0,3);
    const data=shapes(t,hand,cats);
    gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,model);gl.bufferSubData(gl.ARRAY_BUFFER,0,data);
    activate(form);gl.uniform1f(form.fluff,0);
    gl.drawArraysInstanced(gl.TRIANGLES,0,mesh.length/3,data.length/16);
    // 毛尖半透明，保留场景透明度通道中的白猫柔光蒙版。
    gl.enable(gl.BLEND);
    gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ZERO,gl.ONE);
    const strands=[1728,2304,3072,3840,4608][quality];
    gl.uniform1f(form.fluff,Math.sqrt(4608/strands));
    gl.uniform4fv(form.groom,cats.flatMap(c=>[c.anger-.62*c.pet,c.air]));
    furGroups(data).forEach((group,i)=>{
      gl.bufferSubData(gl.ARRAY_BUFFER,0,group);
      gl.drawArraysInstanced(gl.TRIANGLES,mesh.length/3,3*(i?strands/8:strands),group.length/16);
    });
    gl.disable(gl.BLEND);
    if(atmosphere[3]<1){
      gl.bindVertexArray(grass);activate(field);
      gl.uniform1f(field.bladeWidth,(650000/count)**.41);
      gl.drawElements(gl.TRIANGLE_STRIP,6*count,gl.UNSIGNED_INT,0);
    }
    gl.bindVertexArray(null);
    if(atmosphere[2]>0||winter){
      activate(ears);
      gl.drawArraysInstanced(gl.TRIANGLES,0,6*14,atmosphere[2]>0?1248:168);
    }
    if(atmosphere[2]>0){
      activate(leaves);
      gl.drawArraysInstanced(gl.TRIANGLES,0,6*2*6,246);
    }
    if(atmosphere[3]<1){activate(motes);gl.drawArrays(gl.TRIANGLES,0,6*10165)}
    if(winter){
      activate(flakes);gl.uniform1f(flakes.seconds,t);gl.uniform4fv(flakes['stepDust[0]'],dust);
      gl.enable(gl.BLEND);gl.depthMask(false);
      gl.drawArraysInstanced(gl.TRIANGLES,0,6,1600);
      gl.depthMask(true);gl.disable(gl.BLEND);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.disable(gl.DEPTH_TEST);
    gl.viewport(0,0,canvas.width,canvas.height);gl.bindTexture(gl.TEXTURE_2D,scene);
    gl.generateMipmap(gl.TEXTURE_2D);activate(post);gl.drawArrays(gl.TRIANGLES,0,3);
  }
  return {draw,resize,get fit(){return fit},adapt(ms){
    const next=ms>45?max(0,quality-1):quality;
    if(next!==quality){quality=next;resize()}
  }};
}
