const assert=require('node:assert/strict'),fs=require('node:fs');
process.chdir(__dirname);
const html=fs.readFileSync('../../四季转盘.html','utf8');
assert(!/(<video|<audio|\.mp4|fetch\(|https?:|src=)/i.test(html));
const src=html.split(/<script[^>]*>/)[1].split('</script>')[0];
const {seasonClock,weightsAt,createCats,createPhysicsWorld,shapes,furRoots,furGroups}=Function(src.split('function makeRenderer')[0]+';return {seasonClock,weightsAt,createCats,createPhysicsWorld,shapes,furRoots,furGroups}')();
const close=(a,b,tol=1e-7)=>assert(Math.abs(a-b)<tol,a+' differs from '+b);
const angle=(a,b)=>Math.abs((a-b+1.5)%1-.5);
const clock=seasonClock();
const advance=createCats(77);
let old=null,maxStep=0,maxRise=0;
const fps=30;
{
  const physics=createPhysicsWorld({outer:.9,inner:.2,damping:1});
  const ball=physics.add({x:.88,y:0,vx:.8,vy:.1,radius:.03,restitution:.8});
  physics.step(.25);
  assert(ball.x<.9&&ball.vx<0,'outer boundary impulse missing');
  const saved=physics.snapshot(),x=ball.x,y=ball.y;
  physics.step(.4);physics.restore(saved);
  close(physics.bodies[0].x,x);close(physics.bodies[0].y,y);
  const three=createPhysicsWorld({outer:.9,inner:.2,down:2,damping:1});
  const falling=three.add({x:.45,y:0,z:.18,vx:.0,vy:.0,vz:0,radius:.025,restitution:.4});
  three.step(.12);
  assert(falling.z<.18&&falling.vz<0,'gravity integration missing');
  three.step(1);
  assert.equal(falling.z,0,'ground contact missing');
  const pusher=three.add({x:.45,y:.01,z:0,radius:.02,static:true});
  const before=falling.vx;
  three.step(.04,[pusher]);
  assert(Math.abs(falling.y)>.01||Math.abs(falling.vx-before)>.001,'rigid collider missing');
  const winter=seasonClock(),snowCats=createCats(123);
  winter.transition(4);
  for(let i=0;i<900;i++)snowCats(1/60,winter.advance(1/60));
  const winterState=winter.advance(0);
  assert(Array.isArray(winterState.tracks)&&winterState.tracks.length>0,'snow tracks missing');
  assert(winterState.tracks.every(t=>Number.isFinite(t.x)&&Number.isFinite(t.y)&&t.born<=winterState.trackTime));
  console.log('Physics boundary, snapshot and snow tracks passed',{tracks:winterState.tracks.length});
}
// 毛根要固定在单位球上，重复播放和切换画质时不重新随机。
{
  const roots=furRoots();
  assert.deepEqual(roots,furRoots());
  assert.equal(roots.length,4608*9);
  for(let i=0;i<roots.length;i+=9){
    close(Math.hypot(roots[i],roots[i+1],roots[i+2]),1);
    for(let j=0;j<6;j++)assert.equal(roots[i+j],roots[i+j+3]);
  }
  const sim=createCats(91),s=seasonClock().advance(0);
  for(const item of ['fish','yarn']){
    sim.input(item);
    const [long,short]=furGroups(shapes(0,s.hand,sim(0,s)));
    const ids=arr=>Array.from(arr).filter((_,i)=>i%16===15);
    assert.deepEqual(ids(long),[4,6,7,4,6,7]);
    assert(short.length>0&&ids(short).every(id=>[0,1,2,5].includes(id)));
  }
}
let maxYaw=0;
function checkTurn(now,old){
  const d=now.face-old.face;
  const yaw=Math.abs(Math.atan2(Math.sin(d),Math.cos(d)));
  assert(yaw<.115,'sudden turn '+yaw);
  maxYaw=Math.max(maxYaw,yaw);
}
for(let i=0;i<=96*3*fps;i++){
  const t=i/fps,dt=i?1/fps:0,s=clock.advance(dt),cats=advance(dt,s);
  if(i%300===0)assert.deepEqual(advance(0,s),cats);
  const pose=shapes(t,s.hand,cats);
  assert(pose.every(Number.isFinite));
  assert(pose.length%16===0);
  close(s.atmosphere.reduce((a,b)=>a+b),1);
  if(old){
    close(angle(s.hand,old.hand),1/(24*fps));
    for(let j=0;j<2;j++){
      const c=cats[j],p=old.cats[j];
      maxStep=Math.max(maxStep,Math.hypot(c.x-p.x,c.y-p.y));
      maxRise=Math.max(maxRise,Math.abs(c.z-p.z));
    }
  }
  old={hand:s.hand,cats};
}
assert(maxStep<.016&&maxRise<.033);
let jumps=0,greetings=0,sits=0,paws=0,crossings=0,minAir=1,takeoffs=0;
const routes=new Set(),sectors=[new Set(),new Set()];
for(const mode of [0,1,2,3]){
  for(let seed=0;seed<8;seed++){
    const wheel=seasonClock(),simulate=createCats(seed);
    if(mode===1||mode===2)wheel.slower();
    if(mode===2)wheel.slower();
    let prior,met=false,leapt=false;
    for(let i=0;i<=192*fps;i++){
      if(mode===3&&i%289===155)wheel.transition(wheel.held?0:4);
      const dt=i?1/fps:0,s=wheel.advance(dt),pair=simulate(dt,s);
      const [a,b]=pair,rot=s.hand*2*Math.PI;
      if(mode===0&&i===16*fps)routes.add(a.x.toFixed(4)+','+b.x.toFixed(4));
      if(a.meeting&&!prior?.[0].meeting){
        assert(Math.hypot(a.x-b.x,a.y-b.y)<.161);greetings++;
      }
      if(a.nose>.76&&b.nose>.76)met=true;
      for(const [j,c] of pair.entries()){
        assert(Math.hypot(c.x,c.y)>.25&&Math.hypot(c.x,c.y)<.93);
        sectors[j].add(Math.floor(Math.atan2(c.y,c.x)*6/Math.PI));
        if(!prior)continue;
        const prev=prior[j];
        checkTurn(c,prev);
        assert(Math.hypot(c.x-prev.x,c.y-prev.y)<(c.jump?.019:.012));
        assert(Math.abs(c.z-prev.z)<.033);
        if(c.jump&&!prev.jump){jumps++;leapt=true}
        if(c.sit>.9&&prev.sit<=.9)sits++;
        if(c.paw>.7&&prev.paw<=.7)paws++;
        const along=c.x*Math.cos(rot)+c.y*Math.sin(rot);
        const gap=c.y*Math.cos(rot)-c.x*Math.sin(rot);
        if(!prev.air&&c.air){
          // 起跳方向垂直杆身，且朝向来针所在一侧。
          assert(Math.abs(Math.cos(c.face-rot))<.01);
          assert(gap*Math.sin(c.face-rot)<0);
          takeoffs++;
        }
        if(along>.14&&Math.abs(gap)<.019){
          crossings++;minAir=Math.min(minAir,c.arc);
          assert(c.jump&&c.arc>.11);
        }
      }
      prior=pair;
    }
    assert(met&&leapt);
  }
}
assert(routes.size===8&&sits>0&&paws>0&&crossings>0&&takeoffs>0);
assert(sectors.every(s=>s.size===12));
console.log({jumps,takeoffs,greetings,sits,paws,crossings,minAir,maxYaw});
// 直接检查渲染网格上的爪心与肩髋，确保前掌领先、后脚接续，且减速没有跳帧。
{
  let count=0,frontLead=1,rearLag=1,maxChange=0;
  for(const rate of [24,60,120]){
    const wheel=seasonClock(),sim=createCats(77);
    const paths=[[],[]];
    for(let i=0;i<=rate*8;i++){
      const t=i/rate,dt=i?1/rate:0,state=wheel.advance(dt),pair=sim(dt,state);
      const model=shapes(t,state.hand,pair);
      let j=0;
      const paws=[[],[]];
      for(let k=0;k<model.length&&j<2;k+=16){
        if(model[k+15]===5)paws[j].push(model[k+2]-pair[j].ground);
        if(model[k+15]===7)j++;
      }
      for(const [id,c] of pair.entries()){
        if(!c.jump)continue;
        const feet=paws[id];
        assert.equal(feet.length,4);
        assert(Math.min(...feet)>.0058);
        const path=paths[id];
        const previous=path.at(-1);
        if(previous){
          assert(c.leapPhase>previous.v);
          maxChange=Math.max(maxChange,Math.abs(c.arc-previous.height)*rate);
        }
        path.push({t,v:c.leapPhase,front:Math.min(feet[1],feet[3]),back:Math.min(feet[0],feet[2]),
          height:c.arc,tilt:c.body[2]-c.hip[2],compression:c.compress});
      }
    }
    for(const path of paths){
      const up=key=>path.find(p=>p[key]>.009).t,down=key=>path.find(p=>p.v>.75&&p[key]<.009).t;
      frontLead=Math.min(frontLead,up('back')-up('front'));
      rearLag=Math.min(rearLag,down('back')-down('front'));
      const top=path.reduce((a,b)=>a.height>b.height?a:b);
      assert(Math.abs(top.v-.5)<.033);
      assert(path.some(p=>p.v<0&&p.compression>.94));
      assert(path.some(p=>p.v>0&&p.v<.3&&p.tilt>.009));
      assert(path.some(p=>p.v>.75&&p.tilt<-.007));
      assert(path.some(p=>p.v>1&&p.compression>.83));
      assert(path.at(-1).compression<.05);
      count++;
    }
  }
  assert(frontLead>.05&&rearLag>.065&&maxChange<.86);
  console.log('Jump poses at 24, 60 and 120 fps',{count,frontLead,rearLag,maxChange});
}
// 每只爪都在自己的支撑期内与第一次接地的位置比较，覆盖不同帧率下的触地时刻。
{
  let maxSlip=0,contacts=0;
  for(const rate of [24,30,60,120])for(let seed=0;seed<6;seed++){
    const sim=createCats(seed),wheel=seasonClock(),planted=[[],[]];
    for(let i=0;i<seed%3;i++)wheel.slower();
    for(let i=0;i<rate*96;i++){
      const t=i/rate,dt=i?1/rate:0,s=wheel.advance(dt),pair=sim(dt,s);
      if(!pair.some(c=>c.jump))continue;
      const model=shapes(t,s.hand,pair);
      for(let k=0,id=0,j=0;id<2&&k<model.length;k+=16){
        if(model[k+15]===7){id++;j=0;continue}
        if(model[k+15]!==5)continue;
        const c=pair[id],v=c.leapPhase,fore=j%2;
        const x=model[k],y=model[k+1],z=model[k+2]-c.ground;
        if(z<.00725&&(fore?v>.88&&v<1.15:v>-.15&&v<.13)){
          const previous=planted[id][j];
          if(!previous||t-previous.t>.34){
            planted[id][j]={t,x,y};contacts++;
          }else maxSlip=Math.max(maxSlip,Math.hypot(x-previous.x,y-previous.y));
        }
        j++;
      }
    }
  }
  assert(contacts>500&&maxSlip<.00005);
  console.log('Foot placement at 24, 30, 60 and 120 fps',{contacts,maxSlip});
}
// 伸展和收腿时抱起，比较相对身体的四爪和尾尖，检查姿势是否连续。
{
  for(const rate of [30,60,120])for(const phase of [-.2,.16,.49,.81,1.09]){
    const wheel=seasonClock(),sim=createCats(77),dt=1/rate;
    let t=0,cat,previous;
    function step(){
      const state=wheel.advance(dt),pair=sim(dt,state);
      cat=pair[1];t+=dt;
      return pair;
    }
    function pose(pair){
      const model=shapes(t,wheel.advance(0).hand,pair),points=[];
      let id=0;
      for(let k=0;k<model.length&&id<2;k+=16){
        const style=model[k+15];
        if(id===1&&(style===5||style===7)){
          const l=k+(style===7?9:0);
          points.push([model[l]-cat.x,model[l+1]-cat.y,model[l+2]-cat.z]);
        }
        if(style===7)id++;
      }
      assert.equal(points.length,5);
      return points;
    }
    while(t<8){
      const pair=step();
      if(cat.leapPhase>=phase){previous=pose(pair);break}
    }
    assert(previous&&sim.input('grab',1));
    for(let i=0;i<rate*.4;i++){
      const points=pose(step());
      assert(cat.held&&!cat.jump);
      for(const [j,p] of points.entries()){
        const dist=Math.hypot(...p.map((a,k)=>a-previous[j][k]));
        assert(dist*rate<(i===0?.65:1.08));
      }
      previous=points;
    }
    assert(!cat.caught&&cat.catchBlend===0);
    assert(sim.input('release',1));
    for(let i=0;i<rate;i++)step();
    assert(!cat.held&&!cat.drop&&cat.lift===0);
  }
  console.log('15 mid-jump pickups and releases passed');
}
// 冬季停针后转身、迈步、探爪同时发生，抬起的前掌仍应与杆身留有空隙。
{
  const wheel=seasonClock(),sim=createCats(19);
  let probes=0;
  for(let i=0;i<300;i++){
    if(i===155)wheel.transition(4);
    const dt=i?1/24:0,state=wheel.advance(dt),cats=sim(dt,state);
    if(!cats[0].watch||cats[0].paw<.65)continue;
    const model=shapes(i/24,state.hand,cats),rot=state.hand*2*Math.PI;
    for(let k=0;k<model.length&&model[k+15]!==7;k+=16){
      if(model[k+15]!==5)continue;
      const x=model[k],y=model[k+1],z=model[k+2],u=(x*Math.cos(rot)+y*Math.sin(rot))/1.02;
      const gap=y*Math.cos(rot)-x*Math.sin(rot);
      assert(Math.hypot(gap,z-.070-.0471*u*(1-u))>.019);
      probes++;
    }
  }
  assert(probes>0);
}
// 固定指针，验证摸头、情绪恢复、拖动、松手避让和追光。
{
  const sim=createCats(43),wheel=seasonClock();
  wheel.transition(1);
  let t=0,p=sim(0,wheel.advance(0));
  function step(n){
    for(let i=0;i<n;i++){
      t+=1/60;
      const s=wheel.advance(1/60);
      p=sim(1/60,s);
      assert(shapes(t,s.hand,p).every(Number.isFinite));
    }
    return p[0];
  }
  sim.input('hover',null,{x:p[0].x,y:p[0].y});
  assert(step(30).glance>.8);
  sim.input('hover',null,null);
  assert(step(40).glance<.08);
  assert(sim.input('pet',0));
  assert(step(30).pet>.85&&p[0].signal===1);
  for(let i=0;i<7;i++)sim.input('pet',0);
  assert(step(22).anger>.8&&p[0].signal===-1);
  assert(!sim.input('grab',0));
  assert(step(490).anger<.08);
  assert(sim.input('grab',0));
  sim.input('move',0,{x:-.45,y:-.37});
  assert(step(40).lift>.18&&p[0].y<-.34&&p[0].held);
  assert(sim.input('release',0));
  assert(step(49).lift===0&&!p[0].held&&!p[0].drop);
  assert(sim.input('call',null,{x:p[0].x-.03,y:p[0].y-.04}));
  assert(step(36).lure&&p[0].stalk>.2);
  assert(sim.input('grab',0));
  sim.input('move',0,{x:0,y:0});step(25);
  sim.input('release',0);
  const cat=step(49);
  assert(Math.hypot(cat.x,cat.y)>.25);
  assert(sim.input('grab',1));
  step(600);
  assert(!p[1].held&&!p[1].drop);
  console.log('Pet, cool down, carry, release, lure and escape passed');
}
// 指针附近松手，覆盖手动锁定后恢复转动，以及内圈和外圈的不同落点。
for(let seed=0;seed<64;seed++){
  const sim=createCats(seed),wheel=seasonClock(),step=()=>sim(1/fps,wheel.advance(1/fps));
  let p=step();
  for(let i=0;i<seed*9;i++)p=step();
  if(seed%3===1)wheel.transition(1);
  assert(sim.input('grab',0));
  const th=wheel.advance(0).hand*2*Math.PI+.29+(seed%7-3)*.12,r=.27+(seed%8)*.09;
  sim.input('move',0,{x:r*Math.cos(th),y:r*Math.sin(th)});
  for(let i=0;i<14;i++)p=step();
  assert(sim.input('release',0));
  for(let i=0;i<fps*12;i++){
    const prev=p;p=step();
    if(seed%3===1&&i===20)wheel.transition(0);
    const c=p[0],rot=wheel.advance(0).hand*2*Math.PI;
    checkTurn(c,prev[0]);
    if(!c.drop&&c.x*Math.cos(rot)+c.y*Math.sin(rot)>.14&&Math.abs(c.y*Math.cos(rot)-c.x*Math.sin(rot))<.019)
      assert(c.jump&&c.arc>.11);
  }
}
// 从不同位置开始玩耍，动作可以被来针打断，落地后仍要能完成。
for(const kind of ['fish','yarn','together']){
  for(let seed=0;seed<48;seed++){
    const sim=createCats(seed),wheel=seasonClock(),step=()=>sim(1/fps,wheel.advance(1/fps));
    let pair=step(),done=false;
    for(let i=0;i<seed*fps;i++)pair=step();
    if(seed%2)wheel.transition(1);
    if(kind==='fish')for(let k=0;k<7;k++)sim.input('pet',0);
    assert(sim.input(kind));
    for(let i=0;i<32*fps;i++){
      const prev=pair;pair=step();
      const state=wheel.advance(0),rot=state.hand*2*Math.PI;
      if(i%fps===0)assert(shapes(seed+i/fps,state.hand,pair).every(Number.isFinite));
      for(const [j,c] of pair.entries()){
        checkTurn(c,prev[j]);
        if(c.x*Math.cos(rot)+c.y*Math.sin(rot)>.14&&Math.abs(c.y*Math.cos(rot)-c.x*Math.sin(rot))<.019)
          assert(c.jump&&c.arc>.11);
      }
      const happy=c=>c.signal===1&&c.signalAge<.1;
      if(kind==='fish')done||=happy(pair[0])&&!pair[0].prop&&pair[0].madTill===0;
      if(kind==='yarn')done||=pair.some(c=>c.swatAt>0);
      if(kind==='together')done||=pair.every(happy);
    }
    assert(done,kind+' not completed, seed '+seed);
  }
}
{
  const sim=createCats(77),wheel=seasonClock(),step=()=>sim(1/fps,wheel.advance(1/fps));
  wheel.transition(2);step();
  assert(sim.input('yarn'));
  const first=step().find(c=>c.prop).prop;
  sim.input('call',null,{x:-.78,y:.3});
  const next=step().find(c=>c.prop).prop;
  assert(next.x<first.x&&next.roll>first.roll);
  sim.input('clear');
  assert(step().every(c=>!c.prop));
}
console.log('64 drops, 144 play sessions, redirect and clear passed');

// 播放器页面不显示源码批注，也不在静止鼠标时弹出 title 气泡。五个平台只走官方入口。
{
  const player=fs.readFileSync('../../四季转盘-播放器.html','utf8');
  assert(player.includes('id="services-panel"'));
  assert(player.includes('data-service="netease"')&&player.includes('data-service="kugou"'));
  assert(player.includes('data-service="qq"')&&player.includes('data-service="soda"'));
  assert(player.includes('data-service="apple"'));
  assert(!/<(?:button|input|section|aside)[^>]+\stitle=/i.test(player));
  assert(!/代码|批注|annotation|source mapping/i.test(player));
  for(const host of ['music.163.com','www.kugou.com','y.qq.com','www.qishui.com','music.apple.com'])
    assert(player.includes(host) || fs.readFileSync('../desktop/Program.cs','utf8').includes(host));
  const source=player.split(/<script[^>]*>/)[1].split('</script>')[0];
  assert(source.includes('function openService')&&player.includes('每日推荐'));
  console.log('Player platform panel and tooltip cleanup passed');
}
for(const edge of [0,1,2,3,4]){
  for(let a=0;a<1;a+=.01){
    const before=weightsAt((edge+4-1e-6)%4,a),after=weightsAt((edge+1e-6)%4,a);
    for(let i=0;i<4;i++)close(before[i],after[i]);
  }
}
for(const k of [4,1,2,3,1]){
  const start=clock.advance(0).hand;
  clock.transition(k);
  for(let i=0;i<100;i++)clock.advance(.033);
  const s=clock.advance(0);
  close(s.pinned[k-1],1);close(start,s.hand);
  clock.transition(0);
  const next=clock.advance(0);
  close(angle(start,next.hand),0);close(next.atmosphere[k-1],1);
  clock.advance(6);
}
for(const secs of [36,48,24]){
  clock.slower();clock.advance(60);
  const start=clock.advance(0).hand;
  clock.advance(secs);
  close(angle(start,clock.advance(0).hand),0);
}
console.log('3 cycles, 8641 poses, 5 blends, 3 speeds, 32 walks', {maxStep,maxRise});

// 从发布的慢放网页取样，检查横竖屏构图，并用模拟时钟操作播放控件。
{
  const page=fs.readFileSync('../../四季转盘-跳跃慢放.html','utf8');
  assert(!/(<video|<audio|\.mp4|fetch\(|https?:|src=)/i.test(page));
  const code=page.split(/<script[^>]*>/)[1].split('</script>')[0].split('try{playSequence')[0];
  const element=()=>({
    setAttribute(name,value){this[name]=value},
    addEventListener(name,fn){this[name]=fn}
  });
  const ids={play:element(),restart:element(),icon:element(),time:element(),seek:element()};
  const rates=Array.from(page.matchAll(/<button data-rate="([^"]+)" aria-pressed="([^"]+)"/g),
    ([,rate,pressed])=>({...element(),dataset:{rate},'aria-pressed':pressed}));
  const canvas=element(),win=element(),doc={...element(),hidden:false,
    getElementById:id=>ids[id],querySelectorAll:()=>rates};
  let now=0,pending=null,renders=0,resizes=0,contexts=0,steps=0,lastTime;
  const raf=fn=>{assert(!pending);pending=fn;return ++steps};
  const tick=(ms=0)=>{
    now+=ms;
    const fn=pending;pending=null;if(fn)fn(now);
  };
  const {jumpSequence,playSequence,cameraFit,stub}=Function('document','window','requestAnimationFrame',
    code+';return {jumpSequence,playSequence,cameraFit,stub:f=>{makeRenderer=f}}')(doc,win,raf);
  const {snapshots,rate,duration,camera}=jumpSequence();
  assert.equal(snapshots.length,625);
  close(snapshots[0].t,39.35);close(snapshots.at(-1).t,39.35+duration);
  assert.deepEqual(cameraFit(1280,720),[.92,.92]);
  const views=[[320,680],[420,900],[1280,720],[800,600],[820,390]].map(([w,h])=>cameraFit(w,h,camera));
  const jumps=[0,0],peaks=[0,0];
  for(const [i,{t,state,cats}] of snapshots.entries()){
    close(t,snapshots[0].t+i/rate);
    const model=shapes(t,state.hand,cats);
    assert(model.every(Number.isFinite));
    for(const [j,c] of cats.entries()){
      if(i===0||i===snapshots.length-1)assert(!c.jump);
      if(c.jump&&!snapshots[i-1].cats[j].jump)jumps[j]++;
      if(c.arc>snapshots[peaks[j]].cats[j].arc)peaks[j]=i;
    }
    // 投影躯干、头、耳尖、四爪和尾巴的控制点，底部空出慢放工具栏的位置。
    for(let k=0,id=0;id<2&&k<model.length;k+=16){
      const type=model[k+15];
      if(![1,4,5,6,7].includes(type))continue;
      const radius=type===4?.042:type===6?.037:type===7?.01:.013;
      const count=type===7?4:type===1?2:1;
      for(let l=0;l<count;l++){
        const at=axis=>type===1?model[k+axis]+l*model[k+axis+9]:model[k+axis+3*l];
        const x=at(0),y=at(1),z=at(2),scale=280/(1-(.84485*y+.535*z)/3.26);
        const px=x*scale-10-camera.shift[0],py=(.535*y-.84485*z)*scale-15-camera.shift[1];
        for(const [fx,fy] of views){
          assert((Math.abs(px)+radius*scale)*fx<400);
          assert((py-radius*scale)*fy>-225&&(py+radius*scale)*fy<144);
        }
      }
      if(type===7)id++;
    }
  }
  assert.deepEqual(jumps,[1,1]);assert(peaks[0]<peaks[1]);
  stub((target,view)=>{
    assert.equal(target,canvas);assert.deepEqual(view,camera);contexts++;
    return {draw(t,state,cats){
      const frame=snapshots[Math.round((t-snapshots[0].t)*rate)];
      close(state.hand,frame.state.hand);close(cats[0].z,frame.cats[0].z);
      lastTime=t;renders++;
    },resize(){resizes++},adapt(ms){assert(ms>0)}};
  });
  const seek=value=>{ids.seek.value=String(value);ids.seek.oninput();tick()};
  const key=(key,repeat=false)=>doc.keydown({key,code:key,repeat,preventDefault(){}});
  const at=i=>{assert.equal(+ids.seek.value,i);close(lastTime,snapshots[i].t)};
  const active=()=>rates.filter(b=>b['aria-pressed']==='true').map(b=>Number(b.dataset.rate));
  playSequence(canvas);tick();at(0);
  assert.equal(+ids.seek.max,624);assert.deepEqual(active(),[.5]);
  tick(100);at(12);
  rates[0].onclick();tick(100);at(18);assert.deepEqual(active(),[.25]);
  rates[2].onclick();tick(100);at(42);assert.deepEqual(active(),[1]);
  canvas.onclick();tick(20);at(42);assert(!pending);
  key('ArrowRight');tick();at(46);key('ArrowLeft');tick();at(42);
  key('Space');tick();key('Space',true);tick(50);at(54);
  doc.hidden=true;doc.visibilitychange();tick(2000);
  doc.hidden=false;doc.visibilitychange();tick(1000);at(54);
  ids.play.onclick();tick();assert(!pending);
  seek(396);at(396);assert.match(ids.time.textContent,/1\.65 \/ 2\.60/);
  const before=renders;
  win.resize();tick();assert.equal(resizes,1);assert.equal(renders,before+1);at(396);
  canvas.webglcontextlost({preventDefault(){}});seek(240);assert.equal(renders,before+1);
  canvas.webglcontextrestored();tick();assert.equal(contexts,2);at(240);
  ids.restart.onclick();tick();at(0);
  for(let i=0;i<170;i++)tick(1000/60);
  at(624);assert.equal(ids.play['aria-label'],'重播');assert(!pending);
  key('ArrowRight');tick();at(624);ids.play.onclick();tick();at(0);
  key('ArrowLeft');tick();at(0);assert(!pending);
  console.log('Replay controls and framing passed',{poses:snapshots.length,views:views.length,peaks});
}
