// 表盘坐标以盘半径为 1，角度沿指针运动方向增加。种子用于回放和测试。
const turnAngle=a=>Math.atan2(sin(a),cos(a));
const lerp=(a,b,k)=>a+(b-a)*k;
const limit=(x,n)=>min(n,max(-n,x));
const pulse=(x,a,b,c,d)=>ease((x-a)/(b-a))-ease((x-c)/(d-c));
// 两端短暂加速和减速，中段保留匀速。用于接续地面支撑与空中的抛物线。
function glideTime(u,edge){
  const x=min(u,1-u);
  const k=(x<edge?x*x/(2*edge):x-edge*.5)/(1-edge);
  return u<.5?k:1-k;
}
const gatherTime=.36,settleTime=.43,catchTime=.23;
const maxTracks=384,trackLifetime=32;
const stridePhase=(step,k,l)=>fract(step+(k<0?.5:0)+(l>0?.23:0));
const polar=(r,a)=>({x:r*cos(a),y:r*sin(a)});
const azimuth=p=>Math.atan2(p.y,p.x);
const radius=p=>hypot(p.x,p.y);
const distance=(a,b)=>hypot(a.x-b.x,a.y-b.y);
function onDial(p,low=.26,high=.927){
  return polar(max(low,min(high,radius(p))),azimuth(p));
}
function createCats(seed=Math.random()*4294967296){
  function random(lo=0,hi=1){
    seed=(Math.imul(1664525,seed)+1013904223)>>>0;
    return lerp(lo,hi,seed/4294967296);
  }
  let time=0,lastHand,meeting=null,cool=0,seek=0,hover=null,toy=null,ahead,focus=0,reunion=false;
  let groundState;
  const physics=createPhysicsWorld({outer:.942,inner:.236,surface(b){
    const snow=winterAt(groundState,b.x,b.y);
    return {damping:lerp(.994,.988,snow),rolling:lerp(.018,.047,snow),bounce:lerp(.37,.17,snow)};
  }});
  let tracks=[];
  const pair=[0,1].map(j=>({
    x:j?.308:-.087,y:j?.55:.592,face:j?PI-.1:-.1,id:j,
    target:{x:.11,y:.57},pace:random(.083,.108),speed:0,step:random(),turn:0,
    rest:0,sit:0,sniff:0,gaze:0,nose:0,rub:0,paw:0,air:0,arc:0,
    compress:0,stretch:0,walk:0,lean:0,jump:null,watch:null,lock:0,blinkAt:random(1,4),
    recent:[],bend:j?1:-1,patience:random(5.3,6.4),stress:0,madTill:0,anger:0,
    petTill:0,pet:0,lift:0,held:null,drop:null,caught:null,swing:0,notice:0,signal:0,signalAt:-9,
    flightPhase:0,leapPhase:-1,leadPaw:j?1:-1,attention:0,bite:0,swatAt:-10,stalk:0,ready:0,ear:0,orient:0,glance:0,
    previousStep:0,landed:0,vx:0,vy:0
  }));
  function wander(c,other,leaving=false){
    // 按面积采样，从一组候选落点中偏向新区域，同时保留短距离闲逛。
    const long=random()<.57;
    let best=-Infinity;
    for(let n=0;n<20;n++){
      const pt=polar(Math.sqrt(random(.28**2,.916**2)),random(-PI,PI));
      const dist=distance(pt,c),dir=Math.atan2(pt.y-c.y,pt.x-c.x);
      if(dist<.18||Math.abs(turnAngle(azimuth(pt)-lastHand))*radius(pt)<.125)continue;
      const fresh=Math.min(.82,...c.recent.map(p=>distance(p,pt)));
      const away=cos(dir-Math.atan2(other.y-c.y,other.x-c.x));
      const score=random()+fresh*.86+.19*cos(dir-c.face)
        -(leaving?max(0,away)*1.7:0)-Math.abs(dist-(long?1.03:.39))*.85;
      if(score>best){c.target=pt;best=score}
    }
    c.recent.push({x:c.x,y:c.y});if(c.recent.length>5)c.recent.shift();
    c.pace=random(.084,.144);c.rest=0;c.bend=0;
  }
  function separate(){
    const retry=reunion&&meeting?.age<1.4;
    meeting=null;cool=time+(retry?.5:5);seek=retry?time:time+random(21,33);
    if(!retry)reunion=false;
    pair.forEach((c,j)=>wander(c,pair[1-j],true));
  }
  function interrupt(){
    reunion=false;if(meeting)separate();
    cool=max(cool,time+1.9);seek=max(seek,time+5);
  }
  function signal(c,kind){c.signal=kind;c.signalAt=time}
  function clearToy(){if(toy?.body)physics.remove(toy.body);toy=null}
  function annoy(c,value){
    c.stress+=value;
    if(c.stress<c.patience)return false;
    c.stress=0;c.madTill=time+random(5.4,7.4);c.petTill=0;
    if(toy?.id===c.id)clearToy();
    interrupt();wander(c,pair[1-c.id],true);signal(c,-1);
    return true;
  }
  // 小鱼落到地面，毛线球按实际位移滚动，碰到盘边或转轴时反弹。
  function offer(kind){
    if(kind==='together'){
      clearToy();reunion=true;cool=seek=time-.1;
      for(const c of pair){c.petTill=c.rest=0;c.bend=0}
      if(meeting)Object.assign(meeting,{style:2,age:0,duration:5.8,happy:false});
      return true;
    }
    if(kind==='yarn'&&toy?.kind===kind){clearToy();return true}
    const c=kind==='fish'?(pair.find(p=>p.madTill>time)||pair[focus]):pair[focus];
    if(c.held||c.drop)return false;
    interrupt();c.petTill=c.rest=0;c.bend=0;
    if(toy?.body)physics.remove(toy.body);
    const ball=kind==='yarn',offset=polar(ball?.17:.125,c.face);
    let point=onDial({x:c.x+offset.x,y:c.y+offset.y},.277,.9);
    if(distance(c,point)<.095||distance(pair[1-c.id],point)<.1){
      const ang=azimuth(c)+.169/radius(c);
      point=polar(radius(c),ang);
      if(distance(pair[1-c.id],point)<.1)point=polar(radius(c),2*azimuth(c)-ang);
    }
    toy={...point,kind,id:c.id,until:time+(ball?32:24),vx:0,vy:0,roll:0,
      angle:ball?c.face:0,age:0,meal:0,next:time+.5,body:null,bodyId:0};
    toy.body=physics.add({x:toy.x,y:toy.y,z:.107,radius:ball?.023:.014,
      mass:ball?.018:.026,restitution:ball?.82:.12,friction:.16});
    toy.bodyId=toy.body.id;
    if(ball)kick(toy,c.face,.24);
    return true;
  }
  function kick(ball,angle,speed){
    const b=ball.body;
    physics.impulse(b,b.mass*(speed*cos(angle)-b.vx),b.mass*(speed*sin(angle)-b.vy),
      b.z<.001?b.mass*speed*.16:0);
    ball.vx=b.vx;ball.vy=b.vy;
    ball.angle=angle;ball.next=time+.52;
  }
  function playTick(dt){
    if(!toy?.kind)return;
    const item=toy;item.age+=dt;
    const ball=item.kind==='yarn',body=item.body;
    const colliders=ball?pair.filter(c=>!c.held&&!c.drop).map(c=>({
      x:c.x,y:c.y,z:c.arc,vx:c.vx,vy:c.vy,fx:cos(c.face),fy:sin(c.face),
      half:.029,height:.074,radius:.019,restitution:.35,friction:.14,static:true
    })):[];
    physics.step(dt,colliders);
    item.x=body.x;item.y=body.y;item.vx=body.vx;item.vy=body.vy;item.roll=body.roll;
    if(ball){
      for(const p of pair){
        if(p.held||p.drop||p.arc>.042)continue;
        const dx=item.x-p.x,dy=item.y-p.y,fx=cos(p.face),fy=sin(p.face);
        if(time>item.next&&p.madTill<time&&!p.jump&&!p.watch&&
           dx*fx+dy*fy>.046&&hypot(dx,dy)<.082)item.id=p.id;
      }
      if(hypot(item.vx,item.vy)>.0001)item.angle=Math.atan2(item.vy,item.vx);
    }
    const c=pair[item.id],other=pair[1-item.id];
    if(c.held||c.drop||c.watch||c.jump||item.age<.4)return;
    const dir=Math.atan2(item.y-c.y,item.x-c.x);
    if(distance(c,item)>.081||cos(dir-c.face)<.78)return;
    if(item.kind==='fish'){
      item.meal+=dt;
      if(item.meal>1.62){
        signal(c,1);c.stress=c.madTill=0;c.petTill=time+1.45;clearToy();
      }
    }else if(time>item.next&&c.madTill<time){
      const aim=Math.atan2(other.y-item.y,other.x-item.x);
      const pass=distance(other,item)<.85&&other.madTill<time;
      const angle=(pass?aim:c.face)+random(-.42,.42);
      c.swatAt=time;kick(item,angle,random(.45,.76));
      if(pass)item.id=other.id;
    }
  }
  // 用户输入只更改意图，姿势、落地和情绪都在模拟步中连续变化。
  function input(action,id,point){
    const c=pair[id];
    if(action==='yarn'||action==='fish'||action==='together')return offer(action);
    if(action==='clear'){clearToy();reunion=false;return true}
    if(action==='hover'){hover=point;return true}
    if(action==='release'){
      if(!c?.held)return false;
      c.drop={age:0,from:c.lift,start:{x:c.x,y:c.y},target:c.held};
      c.held=null;
      return true;
    }
    if(action==='move'&&c?.held){c.held=onDial(point,0,.93);return true}
    if(action==='call'&&toy?.kind==='yarn'){
      const angle=Math.atan2(point.y-toy.y,point.x-toy.x);
      kick(toy,angle,min(1.25,max(.44,2.1*distance(toy,point))));
      toy.until=time+32;
      toy.id=distance(pair[1],point)<distance(pair[0],point)?1:0;
      return true;
    }
    if(action==='call'){
      const choices=pair.filter(p=>!p.held&&!p.drop&&p.madTill<=time);
      choices.sort((a,b)=>distance(a,point)-distance(b,point));
      if(!choices.length)return false;
      const chosen=choices.find(p=>p.id===toy?.id&&toy.until>time+3.8)||choices[0];
      interrupt();chosen.rest=0;chosen.bend=0;
      clearToy();
      toy={...onDial(point),id:chosen.id,until:time+max(5,distance(chosen,point)/.173+2)};
      return true;
    }
    if(!c)return false;
    focus=id;
    if(c.madTill>time){if(time-c.signalAt>.7)signal(c,-1);return false}
    if(c.held||c.drop)return false;
    if(action==='pet'){
      if(c.jump||c.watch)return false;
      interrupt();if(toy?.id===id)clearToy();
      if(!annoy(c,1)){
        c.petTill=time+1.46;c.rest=0;signal(c,1);
      }
      return true;
    }
    if(action==='grab'){
      interrupt();clearToy();
      if(annoy(c,1.65))return false;
      // 在腾空中接住时保留原来四肢和尾巴的姿势，再逐渐放松到悬垂状态。
      if(c.jump)c.caught={at:time,phase:c.leapPhase,arc:c.arc,air:c.air,compress:c.compress,stretch:c.stretch,
        support:c.jump.support};
      c.held={x:c.x,y:c.y};c.lift=max(c.arc,.001);
      c.jump=c.watch=null;c.flightPhase=c.arc=c.compress=c.stretch=c.air=0;
      c.leapPhase=-1;
      c.petTill=c.rest=c.speed=c.turn=0;
      return true;
    }
    return false;
  }
  function carry(c,other,hand,dt){
    const oldX=c.x;
    if(c.caught&&time-c.caught.at>=catchTime)c.caught=null;
    if(c.held){
      const k=1-Math.exp(-dt*18);
      c.x=lerp(c.x,c.held.x,k);c.y=lerp(c.y,c.held.y,k);
      c.lift=lerp(c.lift,.205+.005*sin(time*3),1-Math.exp(-dt*8));
      c.face=turnAngle(c.face+limit(turnAngle(PI/2-c.face),dt*3.5));
      if(annoy(c,.76*dt))input('release',c.id);
    }else if(c.drop){
      const d=c.drop;d.age+=dt;
      if(!d.goal){
        // 在松手点附近选取落地时不压到麦穗、同伴或转轴的位置。
        const origin=onDial(d.target),touchAngle=hand+ahead(.39);
        let best=Infinity;
        for(const dr of [0,.08,-.08,.16,-.16]){
          const r=min(.923,max(.267,radius(origin)+dr));
          const safeFront=.127+r*(ahead(.78+gatherTime)-ahead(.39))+.5*max(0,r*ahead(.865)-.139);
          for(let i=-17;i<=17;i++){
            const angle=azimuth(origin)+.032*i/r;
            const gap=turnAngle(angle-touchAngle)*r,pt=polar(r,angle);
            if((gap>-.127&&gap<safeFront)||distance(pt,other)<.158)continue;
            const cost=distance(pt,origin);
            if(cost<best){d.goal=pt;best=cost}
          }
        }
        d.goal??=origin;
      }
      const p=smooth(d.age/.35);
      c.x=lerp(d.start.x,d.goal.x,p);c.y=lerp(d.start.y,d.goal.y,p);
      c.lift=releaseHeight(d.from,d.age,.39);
      c.compress=.82*pulse(d.age,.31,.445,.47,.78);
      if(d.age>=.78){c.drop=null;c.compress=0;wander(c,other);c.lock=time}
    }
    c.swing=lerp(c.swing,limit((oldX-c.x)/dt,.95),1-Math.exp(-dt*8));
  }
  // 依转速、步速和需要转过的角度预测来针。先看，再用弧形碎步调转身体。
  function leap(c,other,hand,omega,dt){
    if(c.held||c.drop)return;
    const r=radius(c),angle=azimuth(c),gap=turnAngle(angle-hand)*r;
    const moving=omega>1e-7;
    const closing=c.speed*sin(angle-c.face);
    if(c.watch&&((!moving&&Math.abs(gap)>.15)||(moving&&c.watch.side<0))){
      c.watch=null;c.turn=limit(c.turn,1.4);
    }
    if(!c.jump&&!c.watch&&time>c.lock){
      const side=gap<0?-1:1;
      const heading=hand-side*PI/2;
      // 选择到预计起跳方向的短弧，跨过零度也保持原来的转身方向。
      const forecast=omega*1.32;
      const turn=turnAngle(heading+forecast-c.face)-forecast;
      const duration=.5+.445*Math.abs(turn);
      const lead=duration+.91;
      const anticipate=moving&&gap>=0&&gap<.120+r*ahead(lead)+.38*max(0,closing);
      // 锁定单季后，能从同一侧够到玩具时，留在原地探爪，避免来回越杆。
      const toyGap=toy?.id===c.id?turnAngle(azimuth(toy)-hand)*radius(toy):null;
      const sameSide=toyGap!==null&&toyGap*side>=0&&Math.abs(toyGap)<.36;
      const crossing=!moving&&!sameSide&&gap*closing>.00012&&Math.abs(gap)<.126+.22*c.speed&&!c.yielding;
      if(anticipate||crossing){
        if(meeting)separate();
        const bat=random()<.43,effort=random();
        c.watch={side,age:0,from:c.face,turn,hand,duration,pace:c.speed,bat,
          height:.144+.012*effort,flight:.775+.045*effort+random(.005,.045)};
        c.rest=c.petTill=0;
      }
    }
    c.orient=0;
    if(c.watch){
      const w=c.watch;w.age+=dt;
      if(w.delay===undefined)w.delay=.22;
      const u=clamp((w.age-w.delay)/w.duration),p=smooth(u);
      const before=c.face;
      c.face=turnAngle(w.from+(w.turn+turnAngle(hand-w.hand))*p);
      c.turn=turnAngle(c.face-before)/dt;
      c.attention=limit((w.turn+turnAngle(hand-w.hand))*(1-p),.78);
      // 在安全的径向小弧上换脚，避免原地旋转和临起跳时突然滑动。
      const radialSpeed=w.pace*cos(w.from-angle)*Math.exp(-w.age*4.6)
        +.029*Math.abs(c.turn)*cos(c.face-angle);
      // 刚放下或反向越过静止杆后若重新开转，边侧移边对准，留出完整蓄力时间。
      const remaining=max(0,w.delay+w.duration-w.age);
      const travel=r*ahead(w.flight);
      // 外圈指针扫过得更远，提早起跳，给猫留足向前越过杆身的距离。
      const clearance=.116+.5*max(0,travel-.139);
      const margin=clearance+r*ahead(remaining+gatherTime)-gap;
      const sidestep=moving&&w.side>0&&remaining>0?min(.285,max(0,margin)/(remaining+.04)):0;
      c.orient=hypot(radialSpeed,sidestep);
      Object.assign(c,polar(min(.924,max(.264,r+radialSpeed*dt)),angle+sidestep*dt/r));
      if(p===1&&(!moving||w.side<0||gap<clearance+.001+r*ahead(gatherTime))){
        const theta=hand+ahead(gatherTime+w.flight)-w.side*clearance/r;
        const separation=distance(other,polar(r,theta));
        const avoid=smooth((.18-separation)/.132);
        const radial=r>.737?-1:r<.455?1:r>radius(other)?1:-1;
        const dr=limit(radial*.143*avoid+random(-.013,.013),.15);
        c.leadPaw=c.step>.5?1:-1;
        c.jump={age:0,side:w.side,r,angle,offset:0,progress:0,clearance,
          launchFace:hand+ahead(gatherTime)-w.side*PI/2,
          dr:max(.262-r,min(.924-r,dr)),delay:smooth((.096-Math.abs(gap))/.065),
          flight:w.flight,height:w.height};
        c.watch=null;c.turn=0;
      }
    }
    const jump=c.jump;
    if(!jump)return;
    const {side,flight}=jump;
    jump.age+=dt;
    const liftTime=jump.age-gatherTime,landTime=liftTime-flight;
    const phase=c.leapPhase=liftTime/flight,u=c.flightPhase=clamp(phase);
    const p=glideTime(u,.103)**(1+jump.delay);
    const arcTime=glideTime(u,.072);
    c.air=4*arcTime*(1-arcTime);c.arc=c.air*jump.height;
    // 压髋后前胸先抬，越杆时展腹，前爪承重后再把重心交给后腿。
    c.compress=pulse(jump.age,0,.201,.228,.394)
      +.89*pulse(landTime,-.014,.114,.13,settleTime);
    c.stretch=pulse(phase,-.16,.086,.19,.50)-.90*pulse(phase,.46,.83,.965,1.18);
    if(u===0)c.face=turnAngle(hand-side*PI/2);
    else if(u<1)c.face=turnAngle(c.face+omega*dt*(1-u));
    const remaining=(1-u)*flight;
    // 跨过触地时刻的最后一步只算空中的那部分，防止脚掌随指针又向前挪一帧。
    const landingHand=hand+(remaining>0?ahead(remaining):-omega*min(dt,landTime));
    const end=turnAngle(landingHand-jump.angle)
      -side*(side<0?.145:jump.clearance)/jump.r;
    const target=-side*max(.043/jump.r,-side*end);
    const gain=(p-jump.progress)/max(1e-7,1-jump.progress);
    jump.offset+=limit(gain*(target-jump.offset),dt*.445/jump.r);
    jump.progress=p;
    if(gain>0)Object.assign(c,polar(jump.r+p*jump.dr,jump.angle+jump.offset));
    // 蹬离和落地时，爪垫的支点独立于身体。落点沿用越杆轨迹的限速和末端朝向。
    // 相对身体记录，半空被抱起时能把姿势一起带走。
    if(u<.19||u>.79){
      const landing=u>.79;
      const endAngle=jump.angle+jump.offset+limit(target-jump.offset,remaining*.445/jump.r);
      const point=landing?polar(jump.r+jump.dr,endAngle):polar(jump.r,jump.angle);
      jump.support={dx:point.x-c.x,dy:point.y-c.y,
        yaw:landing?omega*remaining*(1-u)*.5:turnAngle(jump.launchFace-c.face)};
    }else jump.support=null;
    if(landTime>=settleTime){
      c.jump=null;c.flightPhase=0;c.leapPhase=-1;c.lock=time+.14;
      if(!moving&&time<seek){
        c.rest=time+random(2.7,4.1);c.down=time;c.sitting=random()<.5;
      }
    }
  }
  function steer(c,goal){
    const r=radius(c),angle=azimuth(c),direct=Math.atan2(goal.y-c.y,goal.x-c.x);
    const delta=turnAngle(direct-angle),proj=-r*cos(delta);
    // 短距离会面时，允许走进转轴外侧的缓冲带，避免两只猫沿同一切线绕圈。
    const clearance=distance(c,goal)<.23?.257:.30;
    if(meeting||proj<=0||proj>=distance(c,goal)||Math.abs(r*sin(delta))>clearance){c.bend=0;return direct}
    // 绕开轴帽，记住正在绕行的一侧，避免在径向相反时来回掉头。
    if(!c.bend)c.bend=delta>0?1:-1;
    const tangent=r<.3?PI/2-.22:PI-Math.asin(.30/r);
    return angle+c.bend*tangent;
  }
  function recordSnowTracks(state,c){
    const landing=c.jump||c.drop;
    if(!landing)c.landed=0;
    if(c.held||c.lift>0||c.arc>0||c.sit>.22||c.caught)return;
    if(landing){
      if(c.landed===15||c.jump&&c.leapPhase<1||c.drop&&c.drop.age<.4)return;
    }else if(c.walk<.19||c.speed+c.orient<.019)return;
    if(state.atmosphere[3]===0&&state.phase>=1&&state.phase<3)return;
    for(let i=0;i<4;i++){
      const k=i<2?-1:1,l=i%2?1:-1;
      if(landing){
        if(c.landed&(1<<i))continue;
      }else if(stridePhase(c.step,k,l)>=stridePhase(c.previousStep,k,l))continue;
      const {foot:[x,y,z]}=pawPose(c,k,l,time);
      if(z>.00735)continue;
      if(landing)c.landed|=1<<i;
      const r=hypot(x,y),winter=winterAt(state,x,y);
      if(r<.205||r>.96||winter<.31)continue;
      // 走回同一处时只让雪陷得更深，避免转身在原地盖出一团印子。
      const recent=tracks.findLast(pt=>time-pt.born<2.5&&(x-pt.x)**2+(y-pt.y)**2<.014**2);
      if(recent&&!landing)continue;
      const force=landing?(c.jump?1.31:1.1):.53+.32*c.walk;
      tracks=tracks.slice(1-maxTracks);
      tracks.push({x,y,angle:c.face,born:time,cat:c.id,foot:i,depth:force*winter,landing:!!landing});
    }
  }
  function tick(dt,hand,omega,state){
    time+=dt;
    const [a,b]=pair;
    const ax=a.x,ay=a.y,bx=b.x,by=b.y;
    if(toy&&time>=toy.until)clearToy();
    playTick(dt);
    const across=c=>c.y*cos(hand)-c.x*sin(hand);
    a.yielding=b.yielding=false;
    if(omega<1e-7&&time>=seek&&across(a)*across(b)<0&&distance(a,b)<.6){
      (Math.abs(across(a))>Math.abs(across(b))?a:b).yielding=true;
    }
    for(const c of pair){
      const other=pair[1-c.id];
      if(c.held||c.drop)carry(c,other,hand,dt);
      else leap(c,other,hand,omega,dt);
    }
    const busy=c=>c.held||c.drop||c.jump||c.watch||c.petTill>time||c.madTill>time;
    const free=!busy(a)&&!busy(b)&&!toy;
    if(!meeting&&free&&time>cool&&distance(a,b)<.159){
      meeting={age:0,duration:random(4.25,5.45),who:random()<.5?1:0,style:Math.floor(random(0,3))};
      if(reunion){meeting.style=2;meeting.duration=5.8}
      a.rest=b.rest=0;
    }
    if(meeting){
      const axis=Math.atan2(b.y-a.y,b.x-a.x);
      if(Math.abs(turnAngle(a.face-axis))<.29&&Math.abs(turnAngle(b.face-axis-PI))<.29)meeting.age+=dt;
      if(reunion&&meeting.age>=1.39&&!meeting.happy){
        meeting.happy=true;signal(a,1);signal(b,1);
      }
      if(meeting.age>meeting.duration||distance(a,b)>.205)separate();
    }
    for(const c of pair){
      const j=c.id,other=pair[1-j],lifted=c.held||c.drop,alert=c.watch||c.jump;
      const angry=c.madTill>time,petting=c.petTill>time&&!alert&&!lifted;
      if(!c.held)c.stress=max(0,c.stress-dt*.39);
      const lure=toy?.id===j&&(!angry||toy.kind==='fish')?toy:null;
      const together=meeting||free&&time>=seek;
      if(together||lure)c.rest=0;
      let waiting=c.rest>time;
      if(!busy(c)&&!together&&!lure&&(c.rest&&!waiting||!c.rest&&distance(c,c.target)<.027)){
        if(c.rest)wander(c,other);
        else{
          c.rest=time+random(3,6.8);c.down=time;c.sitting=random()<.58;waiting=true;
        }
      }
      const goal=lure||(together?other:c.target),dist=distance(c,goal);
      const theta=turnAngle(steer(c,goal)-c.face);
      const rest=waiting?pulse(time-c.down,.1,1.13,c.rest-c.down-1.4,c.rest-c.down-.18):0;
      const age=meeting?.age||0,end=meeting?.duration||5,style=meeting?.style;
      const nearToy=lure&&dist<(lure.kind?.076:.107)&&!alert&&!lifted;
      const eating=nearToy&&lure.kind==='fish';
      const play=max(nearToy&&!lure.kind?sin(time*5)**4:0,pulse(time-c.swatAt,0,.065,.18,.44));
      const soften=(field,v,rate=6)=>c[field]=lerp(c[field],v,1-Math.exp(-dt*rate));
      const nest=style===2?pulse(age,1.92,2.88,end-1.18,end):0;
      const cuddle=style===1?0:pulse(age,1.03,1.7,style===2?1.8:2.49,style===2?2.39:3.22);
      const tap=meeting?.who===j?pulse(age,1.35,1.95,2.36,2.98):style===1?pulse(age,2.04,2.66,3.2,3.71):0;
      const bat=c.watch?.bat?pulse(c.watch.age,.42,.77,1.03,1.26):0;
      soften('sit',alert||lifted?0:max(nest,c.sitting?rest:0,petting?.72:0),alert?12:6);
      soften('bite',eating?.85+.15*sin(time*11):0,14);
      soften('sniff',!busy(c)&&!c.sitting?rest:0);
      soften('nose',pulse(age,0,.86,end-1,end)*(1-nest),8);
      soften('rub',cuddle,7);
      soften('paw',lifted||c.jump?0:max(tap,play,bat),9);
      soften('pet',petting?1:0,7);
      soften('anger',angry?1:0);
      soften('notice',alert?1:0);
      soften('ready',c.watch?smooth((c.watch.age-.16)/c.watch.duration):0,7);
      soften('ear',lifted?1:0,8);
      soften('stalk',nearToy&&!eating?.45+.45*play:0);
      if(time>c.blinkAt+.34)c.blinkAt=time+random(2.35,6.4);
      const stop=alert||lifted||petting||waiting||c.sit>.13||c.yielding||nearToy;
      if(!alert&&!lifted){
        const targetTurn=stop&&!nearToy?0:limit(theta*3.35,angry?3:2.14);
        soften('turn',targetTurn);
        c.face=turnAngle(c.face+c.turn*dt);
      }
      let gaze=stop?.24*sin(time*1.43+j):limit(theta,.51);
      const nearby=hover&&!meeting&&!lifted&&!lure&&!alert&&!angry&&distance(hover,c)<.216;
      soften('glance',nearby?smooth((.208-distance(hover,c))/.096):0,alert?13:4);
      if(nearby){
        gaze=limit(turnAngle(Math.atan2(hover.y-c.y,hover.x-c.x)-c.face),.59);
      }
      soften('gaze',alert?(c.watch?c.attention:0):gaze,alert?12:5);
      soften('lean',limit(c.turn*.38,1),4);
      const remain=dist-(meeting?.137:together?.132:lure?.063:0);
      const pace=angry?.183:lure?.205:reunion?.174:c.pace;
      let want=stop?0:min(pace,max(0,remain*1.9))*smooth((cos(theta)-.18)/.82);
      const az=azimuth(c),behind=turnAngle(hand-az)*radius(c);
      if(omega>1e-7&&behind>0&&sin(c.face-az)>0)want*=smooth((behind-.074)/.104);
      if(omega<=1e-7&&lure&&behind*sin(c.face-az)>0)want*=smooth((Math.abs(behind)-.061)/.062);
      if(!meeting&&distance(a,b)<.183&&cos(c.face-Math.atan2(other.y-c.y,other.x-c.x))>.5)want*=smooth((distance(a,b)-.13)/.053);
      soften('speed',want,meeting||alert?12:6);
      if(!alert&&!lifted){
        c.x+=dt*c.speed*cos(c.face);c.y+=dt*c.speed*sin(c.face);
      }
      const travel=lifted||c.jump?0:(alert?c.orient:c.speed)+.023*Math.abs(c.turn);
      c.previousStep=c.step;
      c.step=fract(c.step+travel*dt/.086);
      soften('walk',clamp(travel/.049),10);
    }
    const space=distance(a,b),dz=a.arc+a.lift-b.arc-b.lift;
    const push=min(.22*dt,Math.sqrt(max(0,.134**2-dz**2))-space)/max(space,.001);
    if(push>0&&!a.held&&!b.held){
      const dx=(b.x-a.x)*push,dy=(b.y-a.y)*push;
      const weight=a.jump&&!b.jump?0:b.jump&&!a.jump?1:.5;
      a.x-=dx*weight;a.y-=dy*weight;b.x+=dx*(1-weight);b.y+=dy*(1-weight);
    }
    for(const c of pair)if(!c.held&&!c.drop&&(radius(c)<.257||radius(c)>.929))
      Object.assign(c,onDial(c,.257,.929));
    a.vx=(a.x-ax)/dt;a.vy=(a.y-ay)/dt;
    b.vx=(b.x-bx)/dt;b.vy=(b.y-by)/dt;
    for(const c of pair)recordSnowTracks(state,c);
  }
  function advanceCats(dt,state){
    const hand=state.hand*tau;
    groundState=state;
    ahead=state.ahead;
    if(lastHand===undefined)lastHand=hand;
    const delta=turnAngle(hand-lastHand),n=Math.ceil(dt*90);
    for(let i=1;i<=n;i++)tick(dt/n,lastHand+delta*i/n,max(0,delta/dt),state);
    lastHand=hand;
    if(tracks.length&&state.atmosphere[3]===0&&state.pinned[3]===0)tracks=[];
    if(tracks.length&&time-tracks[0].born>=trackLifetime)
      tracks=tracks.filter(pt=>time-pt.born<trackLifetime);
    state.tracks=tracks;state.trackTime=time;
    return pair.map(c=>{
      const ground=snowLevel(state,c.x,c.y);
      c.ground=lerp(c.ground??ground,ground,1-Math.exp(-dt/.16));
      return {...c,jump:!!c.jump,watch:!!c.watch,held:!!c.held,drop:!!c.drop,support:c.jump?.support,
        catchBlend:c.caught?1-smooth((time-c.caught.at)/catchTime):0,
        meeting:!!meeting,z:c.ground+c.arc+c.lift,signalAge:time-c.signalAt,
        lure:toy?.id===c.id&&!toy.kind?toy:null,
        prop:toy?.kind&&toy.id===c.id?{...toy,body:undefined,fall:toy.body.z,z:snowLevel(state,toy.x,toy.y)}:null,
        blink:max(pulse(time-c.blinkAt,0,.095,.15,.32),c.rub,.55*c.compress,.98*c.pet)};
    });
  }
  advanceCats.input=input;
  // 播放器只在分段存档时复制数值状态，避免保存每一帧的网格。
  advanceCats.snapshot=()=>{
    const savedToy=toy?{...toy,body:undefined}:null;
    return {seed,time,lastHand,meeting,cool,seek,hover,toy:savedToy,focus,reunion,pair,
      tracks,physics:physics.snapshot()};
  };
  advanceCats.restore=(s,state)=>{
    ({seed,time,lastHand,meeting,cool,seek,hover,toy,focus,reunion}=s);
    tracks=s.tracks||[];physics.restore(s.physics||{});
    if(toy?.bodyId)toy.body=physics.bodies.find(body=>body.id===toy.bodyId)||null;
    pair[0]=s.pair[0];pair[1]=s.pair[1];
    return advanceCats(0,state);
  };
  return advanceCats;
}
