// 使用正常的猫咪模拟跑到固定的双猫越杆片段，只缓存姿态数据。拖动时依然由 WebGL 绘制。
function jumpSequence(){
  const wheel=seasonClock(),step=createCats(1),snapshots=[];
  const rate=240,start=39.35,duration=2.6;
  step(0,wheel.advance(0));
  for(let i=1;i<Math.round(start*60);i++)step(1/60,wheel.advance(1/60));
  for(let i=0;i<=Math.round(duration*rate);i++){
    const dt=i?1/rate:1/60,state=wheel.advance(dt),cats=step(dt,state);
    snapshots.push({t:start+i/rate,state:{...state},cats});
  }
  return {snapshots,rate,duration,camera:{zoom:3.72,maxZoom:6.3,shift:[-100,-97]}};
}
function playSequence(canvas){
  const {snapshots,rate,duration,camera}=jumpSequence(),last=snapshots.length-1;
  const get=id=>document.getElementById(id);
  const slider=get('seek'),play=get('play'),icon=get('icon'),time=get('time');
  const buttons=document.querySelectorAll('[data-rate]');
  let scene=makeRenderer(canvas,camera),playing=true,previous=null,position=0,drawn=-1,speed=.5;
  let sum=0,count=0,request=0;
  slider.max=String(last);
  function refresh(){
    if(!request&&scene&&!document.hidden)request=requestAnimationFrame(draw);
  }
  function run(yes){
    playing=yes;previous=null;
    if(playing&&position===last)position=0;
    const label=playing?'暂停':position===last?'重播':'播放';
    play.setAttribute('aria-label',label);
    icon.setAttribute('d',playing?'M8 5v14M16 5v14':'M7 4l12 8-12 8Z');
    refresh();
  }
  function moveTo(index){
    position=max(0,min(last,index));run(false);
  }
  function draw(now){
    request=0;
    if(!scene||document.hidden)return;
    if(playing&&previous!==null){
      const ms=min(100,max(0,now-previous));
      position=min(last,position+ms*.001*rate*speed);
      sum+=ms;count++;
      if(count===40){scene.adapt(sum/count);sum=count=0;drawn=-1}
    }
    previous=now;
    const i=Math.round(position);
    if(i!==drawn){
      const {t,state,cats}=snapshots[i];
      scene.draw(t,state,cats);drawn=i;
      slider.value=String(i);
      time.textContent=(i/rate).toFixed(2)+' / '+duration.toFixed(2)+' s';
      slider.setAttribute('aria-valuetext',(i/rate).toFixed(2)+' 秒');
    }
    if(playing&&position===last)run(false);
    if(playing)refresh();
  }
  play.onclick=canvas.onclick=()=>run(!playing);
  get('restart').onclick=()=>{position=0;run(true)};
  slider.oninput=()=>moveTo(Number(slider.value));
  for(const b of buttons)b.onclick=()=>{
    speed=Number(b.dataset.rate);
    for(const el of buttons)el.setAttribute('aria-pressed',String(el===b));
    if(position===last)run(true);
  };
  document.addEventListener('keydown',e=>{
    if(e.altKey||e.ctrlKey||e.metaKey)return;
    if(e.code==='Space'){e.preventDefault();if(!e.repeat)run(!playing)}
    if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
      e.preventDefault();moveTo(Math.round(position)+(e.key==='ArrowLeft'?-1:1)*rate/60);
    }
  });
  document.addEventListener('visibilitychange',()=>{previous=null;refresh()});
  window.addEventListener('resize',()=>{
    if(scene){scene.resize();drawn=-1;previous=null;refresh()}
  });
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();scene=null;previous=null});
  canvas.addEventListener('webglcontextrestored',()=>{
    scene=makeRenderer(canvas,camera);drawn=-1;previous=null;refresh();
  });
  refresh();
}
try{playSequence(document.querySelector('canvas'))}
catch(error){document.querySelector('nav').hidden=true;document.getElementById('error').textContent=error.message}
