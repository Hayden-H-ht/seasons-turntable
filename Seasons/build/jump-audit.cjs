// 根据网页实际输出的模型采样，估计四肢、尾巴和金针的间距。
const fs=require('node:fs');
process.chdir(__dirname);
const src=fs.readFileSync('../../四季转盘.html','utf8').split(/<script[^>]*>/)[1].split('function makeRenderer')[0];
const {seasonClock,createCats,shapes}=Function(src+';return {seasonClock,createCats,shapes}')();
const {sin,cos,hypot,min,max,PI,abs}=Math;
const [seeds=8,duration=120,fps=30,modeCount=4]=process.argv.slice(2).map(Number);
const worst={},collisions={},phaseHits={},seen=new Set(),log=[];
let checks=0,jumps=0,missed=0,least=1,tailSpeed=0,pawSpeed=0;
const norm=(arr,i)=>hypot(arr[i],arr[i+1],arr[i+2]);
function check(p,i,j,c,rot,time,seed,mode){
 const co=cos(rot),si=sin(rot),phase=c.leapPhase,q=[c.x,c.y],gap=co*q[1]-si*q[0];
 const hit=(x,y,z,r,name)=>{
   const along=x*co+y*si,d=abs(y*co-x*si);
   if(along<.12||along>1.07)return;
   const u=along/1.02;
   let clear=hypot(d,z-(.070+.0471*u*(1-u)))-r-.006;
   if(along>.779-r&&along<1.058+r){
     const v=max(0,min(1,(along-.80)/.20));
     const w=.012+.013*sin(PI*v);
     const ht=.074+.136*along*(1-along);
     clear=min(clear,hypot(max(0,d-w),z-ht)-r-.007);
   }
   if(!(name in worst)||clear<worst[name].clear)worst[name]={clear,mode,seed,j,time:+time.toFixed(3),phase:+phase.toFixed(3),along:+along.toFixed(3),gap:+gap.toFixed(3),d:+d.toFixed(3),z:+z.toFixed(3)};
   if(clear<0){
     collisions[name]=(collisions[name]||0)+1;
     const id=[mode,seed,j,Math.floor(time*2),name].join('/');
     if(!seen.has(id)){seen.add(id);if(log.length<16)log.push([id,+time.toFixed(3),+phase.toFixed(2),+gap.toFixed(3),+clear.toFixed(4)])}
     const k=name+' '+(phase<0?'pre':phase<.4?'up':phase<.6?'arc':phase<1?'down':'post');
     phaseHits[k]=(phaseHits[k]||0)+1;
   }
 };
 for(let l=i;l<p.length;l+=16){
   const type=p[l+15],x=p[l],y=p[l+1],z=p[l+2];
   if(type===6)hit(x,y,z,.025,'head');
   if(type===1)for(let j=0;j<=3;j++){
     const t=j/3;hit(x+t*p[l+9],y+t*p[l+10],z+t*p[l+11],.009*(1-t),'ear');
   }
   if(type===5)hit(x,y,z,.009,'paw');
   if(type===4||type===2||type===0){
     const a=norm(p,l+3),b=norm(p,l+6);
     for(let j=-4;j<=4;j++){
       const t=j/4;
       const r=(a+b)/2*Math.sqrt(1-t*t)*(type===4?1.05+.31*t*t-.068*t:1);
       hit(x+t*p[l+9],y+t*p[l+10],z+t*p[l+11],r,type===4?'body':type===2?'neck':'limb');
     }
   }
   if(type===7){
     for(let j=0;j<=16;j++){
       const t=j/16,b=1-t;
       const sample=k=>b*b*b*p[l+k]+3*b*b*t*p[l+k+3]+3*t*t*b*p[l+k+6]+t*t*t*p[l+k+9];
       hit(sample(0),sample(1),sample(2),.00525*(1-.22*t-.17*t**4),'tail');
     }
     return l+16;
   }
 }
}
for(let mode=0;mode<modeCount;mode++)for(let seed=0;seed<seeds;seed++){
 const wheel=seasonClock(),sim=createCats(seed),prev=[null,null],motion=[null,null];
 if(mode===1||mode===2)wheel.slower();
 if(mode===2)wheel.slower();
 for(let fr=0;fr<=duration*fps;fr++){
   const t=fr/fps,dt=fr?1/fps:0;
   if(mode===3&&fr%289===155)wheel.transition(wheel.held?0:4);
   if(mode===4&&fr%157===45)wheel.transition(wheel.held?0:1);
   if(mode===4&&fr%91===47)wheel.slower();
   if(mode===5&&fr%433===133)sim.input(['fish','together','yarn'][Math.floor(fr/433)%3]);
   const s=wheel.advance(dt),cs=sim(dt,s),rot=s.hand*2*PI;
   let p;
   for(const [j,c] of cs.entries()){
     const gap=c.y*cos(rot)-c.x*sin(rot),along=c.x*cos(rot)+c.y*sin(rot);
     if(c.air&&!prev[j]?.air)jumps++;
     prev[j]=c;
     if(along<.1||abs(gap)>.17){motion[j]=null;continue}
     if(abs(gap)<.019){
       least=min(least,c.arc);
       if(c.arc<.11)missed++;
     }
     p??=shapes(t,s.hand,cs);
     let index=0;
     if(j){while(p[index+15]!==7)index+=16;index+=16}
     const end=check(p,index,j,c,rot,t,seed,mode);
     if(c.jump){
       let k=0;
       const parts=[];
       for(let l=index;l<end;l+=16)if(p[l+15]===5||p[l+15]===7){
         const tail=p[l+15]===7,o=l+(tail?9:0);
         parts.push([p[o],p[o+1],p[o+2]]);
         if(motion[j]){
           const a=motion[j][k],v=hypot(a[0]-p[o],a[1]-p[o+1],a[2]-p[o+2])*fps;
           if(tail)tailSpeed=max(tailSpeed,v);else pawSpeed=max(pawSpeed,v);
         }
         k++;
       }
       motion[j]=parts;
     }else motion[j]=null;
     checks++;
   }
 }
}
console.log({checks,jumps,least,missed,pawSpeed,tailSpeed,collisions,phaseHits});
for(const [name,row] of Object.entries(worst))console.log(name,JSON.stringify(row));
console.log(log);
if(missed||Object.keys(collisions).length)process.exitCode=1;
