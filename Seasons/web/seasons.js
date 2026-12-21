// 自动轮转与场景时间分离。手动选季时，先柔和地混合到目标，再从静止的位置接续。
const {sin,cos,PI,max,min,hypot}=Math, tau=PI*2;
const clamp=x=>min(1,max(0,x)), ease=x=>.5-.5*cos(PI*clamp(x));
const smooth=x=>clamp(x)**2*(3-2*clamp(x));
const fract=x=>x-Math.floor(x);
function weightsAt(phase,angle){
  const v=phase-.88*angle,i=(Math.floor(v)+4)%4;
  const k=smooth(fract(v)/.12),weights=[0,0,0,0];
  weights[i]=k;weights[(i+3)%4]=1-k;
  return weights;
}
function seasonClock(){
  let phase=.96,zero=0,seconds=24,rate=1/seconds,held=0;
  let restarting=false,resume=1;
  let weights=[0,0,0,0],blend=null;
  const state={};
  // 以缓启动曲线的积分预测未来扫角，恢复轮转时仍能提前发现指针。
  const integral=x=>x*x*x*(1-.5*x);
  function travel(dt){
    const next=min(1,resume+dt/6);
    return dt-6*(next-resume-integral(next)+integral(resume));
  }
  function ahead(dt){
    if(held)return 0;
    const mean=1/seconds+(rate-1/seconds)*(-Math.expm1(-dt/1.6))*1.6/dt;
    return travel(dt)*mean*tau;
  }
  function transition(k){
    restarting=false;
    if(!k&&held)resume=0;
    if(!k && held && !blend){
      zero=fract(phase+zero);
      phase=held%4;weights=[0,0,0,0];
    }else{
      blend={from:weights.slice(),to:[1,2,3,4].map(i=>Number(k===i)),age:0};
    }
    held=k;
  }
  function advance(dt){
    rate+=(1/seconds-rate)*(-Math.expm1(-dt/1.6));
    if(!held){
      // 解锁单季后用一小段缓启动，让刚落在指针前方的猫有时间反应。
      phase=(phase+travel(dt)*rate)%4;
      resume=min(1,resume+dt/6);
    }
    if(blend){
      blend.age+=dt;
      const a=ease(blend.age/2.8);
      weights=blend.to.map((x,i)=>blend.from[i]*(1-a)+x*a);
      if(a>=1){blend=null;if(restarting)transition(0)}
    }
    const amount=max(0,1-weights.reduce((s,x)=>s+x,0));
    const tint=[0,0,0,0];
    const k=smooth(fract(phase)),i=Math.floor(phase);
    tint[i]=k;tint[(i+3)%4]=1-k;
    const atmosphere=tint.map((x,i)=>amount*x+weights[i]);
    Object.assign(state,{phase,zero,hand:fract(phase+zero),pinned:weights,amount,atmosphere,held,ahead});
    return state;
  }
  function snapshot(){return {phase,zero,seconds,rate,held,restarting,resume,weights,blend}}
  function restore(s){
    ({phase,zero,seconds,rate,held,restarting,resume,weights,blend}=s);
    return advance(0);
  }
  return {advance,transition,snapshot,restore,spring(){transition(1);restarting=true},get held(){return held},get speed(){return seconds},
    slower(){seconds=seconds===24?36:seconds===36?48:24}};
}
function winterAt(state,x,y){
  if(!state.amount)return state.pinned[3];
  const az=fract(Math.atan2(y,x)/tau-state.zero);
  const v=(state.phase-.88*az+4)%4;
  return state.pinned[3]+state.amount*(v<.12?1-smooth(v/.12):smooth((v-3)/.12));
}
function snowLevel(state,x,y){
  const winter=winterAt(state,x,y);
  if(!winter)return 0;
  return winter*(.034+.005*sin(9*x+4*y)*cos(8*y-2*x)
    +.0028*cos(17*y-7*x+sin(11*x))+.0016*sin(28*x+16*y)
    +.009*smooth((hypot(x,y)-.83)/.152));
}
