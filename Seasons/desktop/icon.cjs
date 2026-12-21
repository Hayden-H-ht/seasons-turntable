// 生成多尺寸的唱片猫耳应用图标，无需外部图像。
const fs=require('node:fs'),path=require('node:path');
const sizes=[16,20,24,32,40,48,64,128,256];
function paint(x,y){
  const d=Math.hypot(x-32,y-35);
  const u=Math.abs(x-32),k=u-12;
  const ear=Math.abs(k-5)<(y-3)*.79&&y>3&&u<20+y*.16&&y<23;
  const gold=[255,Math.round(226-y*.42),Math.round(156-y*.2)];
  if(d>27&&!ear)return null;
  if(ear&&d>24)return gold;
  if(d>24.9)return gold;
  if(d<9.1&&d>2.5)return gold;
  if(((x-32)*(y-35)<0)&&d>17&&d<19.1&&u>5&&u<17)return [255,221,160];
  if(d>15&&d<16)return [86,84,72];
  const lit=16+Math.round(20*(.5+.5*Math.sin(Math.atan2(y-35,x-32)*2+.8))**2);
  return [lit-2,lit+2,lit+11];
}
const directory=Buffer.alloc(6+16*sizes.length);
directory.writeUInt16LE(1,2);directory.writeUInt16LE(sizes.length,4);
let offset=directory.length;
const frames=sizes.map((size,index)=>{
  const at=6+index*16;
  directory[at]=directory[at+1]=size%256;
  directory.writeUInt16LE(1,at+4);directory.writeUInt16LE(32,at+6);
  const data=Buffer.alloc(40+4*size*size+Math.ceil(size/32)*4*size);
  data.writeUInt32LE(40);data.writeUInt32LE(size,4);data.writeUInt32LE(size*2,8);
  data.writeUInt16LE(1,12);data.writeUInt16LE(32,14);
  data.writeUInt32LE(size*size*4,20);
  const samples=5;
  for(let j=0;j<size;j++)for(let i=0;i<size;i++){
    let rgba=[0,0,0,0];
    for(let y=0;y<samples;y++)for(let x=0;x<samples;x++){
      const v=paint((i+(x+.5)/samples)*64/size,(j+(y+.5)/samples)*64/size);
      if(!v)continue;
      for(let c=0;c<3;c++)rgba[c]+=v[c];
      rgba[3]++;
    }
    const start=40+4*(i+(size-1-j)*size);
    if(rgba[3]){
      for(let c=0;c<3;c++)data[start+2-c]=Math.round(rgba[c]/rgba[3]);
      data[start+3]=Math.round(255*rgba[3]/(samples*samples));
    }
  }
  directory.writeUInt32LE(data.length,at+8);directory.writeUInt32LE(offset,at+12);
  offset+=data.length;return data;
});
fs.writeFileSync(path.join(__dirname,'turntable.ico'),Buffer.concat([directory,...frames]));
