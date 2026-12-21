const $=q=>document.querySelector(q);
const canvas=$('canvas'),nav=$('nav'),run=$('#run'),sound=$('#sound'),full=$('#full');
const seasons=Array.from(document.querySelectorAll('button[data-season]'));
const music=accompaniment(),clock=seasonClock(),pace=$('#pace'),advanceCats=createCats();
let scene,elapsed=0,paused=false,playingMusic=false,last=0,dirty=true;
const updateTouches=catControls(canvas,advanceCats,()=>paused);
const games=$('#games'),pawButton=$('#play'),hint=$('#hint'),yarnButton=$('[data-game=yarn]');
function menu(open){
  games.hidden=!open;pawButton.setAttribute('aria-expanded',String(open));
}
pawButton.onclick=()=>menu(games.hidden);
canvas.addEventListener('pointerdown',()=>menu(false));
for(const button of games.querySelectorAll('button')){
  button.onclick=()=>{
    if(paused)toggle();
    const kind=button.dataset.game;
    const removing=kind==='yarn'&&yarnButton.getAttribute('aria-pressed')==='true';
    const ok=advanceCats.input(kind);
    const message={yarn:removing?'毛线球收好啦':'点表盘拨动毛线球　·　再按 B 收起',
      fish:'小鱼来啦　·　下次可以先摸摸想喂的猫',together:'等它们走近，看看会发生什么'};
    hint.textContent=ok?message[kind]:'等小猫落地再试试';
    hint.style.animation='none';void hint.offsetWidth;hint.style.animation='hint 3.6s both';menu(false);
  };
}
let frameSum=0,samples=0,activeSeason=0,resizeTimer;
function label(btn,name){btn.setAttribute('aria-label',name)}
function controls(){
  const held=clock.held;
  const icon=paused?'M6 4l13 8-13 8z':held?'M3 10a9 9 0 1 1 2 8M3 4v6h6':'M8 5v14M16 5v14';
  run.innerHTML='<svg viewBox="0 0 24 24"><path d="'+icon+'"/></svg>';
  label(run,paused?'继续':held?'恢复四季轮转':'暂停');
  label(sound,playingMusic?'关闭音乐':'开启音乐');
  sound.setAttribute('aria-pressed',String(playingMusic));
  seasons.forEach((el,i)=>el.setAttribute('aria-pressed',String(i+1===held)));
  dirty=true;last=0;
}
function toggle(){
  if(clock.held&&!paused)clock.transition(0);
  else {paused=!paused;if(playingMusic)music(!paused,elapsed)}
  controls();
}
function choose(k){
  clock.transition(clock.held===k?0:k);
  if(paused&&playingMusic)music(true,elapsed);
  paused=false;controls();
}
function restart(){
  if(paused&&playingMusic)music(true,elapsed);
  paused=false;clock.spring();controls();
}
function updateSpeed(){
  pace.textContent=clock.speed+'s';
  label(pace,'每季 '+clock.speed+' 秒，点击切换速度');
}
pace.onclick=()=>{clock.slower();updateSpeed()};
updateSpeed();
run.onclick=toggle;
$('#again').onclick=restart;
seasons.forEach((b,i)=>b.onclick=()=>choose(i+1));
sound.onclick=()=>{playingMusic=!playingMusic;music(playingMusic&&!paused,elapsed);controls()};
if(!document.fullscreenEnabled)full.hidden=true;
full.onclick=async()=>{
  if(document.fullscreenElement)await document.exitFullscreen();
  else await document.documentElement.requestFullscreen();
};
document.addEventListener('fullscreenchange',()=>label(full,document.fullscreenElement?'退出全屏':'全屏'));
nav.addEventListener('click',e=>{if(e.detail>0)e.target.closest('button')?.blur()});
document.addEventListener('keydown',e=>{
  if(e.ctrlKey||e.metaKey||e.altKey||e.repeat)return;
  if(e.code==='Space'){e.preventDefault();toggle()}
  if(/^[1-4]$/.test(e.key))choose(Number(e.key));
  if(e.key.toLowerCase()==='s')pace.click();
  if(e.key.toLowerCase()==='r')restart();
  if(e.key.toLowerCase()==='f'&&document.fullscreenEnabled)full.click();
  if(e.key.toLowerCase()==='m')sound.click();
  const kind={b:'yarn',t:'fish',c:'together'}[e.key.toLowerCase()];
  if(kind)games.querySelector('[data-game='+kind+']').click();
  if(e.key==='Escape'){menu(false);advanceCats.input('clear')}
});
document.addEventListener('visibilitychange',()=>{
  last=0;
  if(playingMusic)music(!document.hidden&&!paused,elapsed);
});
window.addEventListener('resize',()=>{
  clearTimeout(resizeTimer);
  resizeTimer=setTimeout(()=>{if(scene){scene.resize();dirty=true;last=0}},100);
});
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();scene=null});
canvas.addEventListener('webglcontextrestored',()=>{scene=makeRenderer(canvas);dirty=true;last=0});
function frame(now){
  if(scene&&!document.hidden&&(!paused||dirty)){
    const ms=last?max(0,now-last):0;last=now;
    const dt=paused?0:min(ms,100)*.001;
    elapsed+=dt;
    const state=clock.advance(dt);
    const current=state.held||1+state.atmosphere.indexOf(max(...state.atmosphere));
    if(activeSeason!==current){
      activeSeason=current;
      seasons.forEach((el,i)=>el.classList.toggle('current',i===current-1));
    }
    if(ms>0&&!paused){
      frameSum+=min(ms,150);samples++;
      if(samples>=40||frameSum>=1500){scene.adapt(frameSum/samples);frameSum=samples=0}
    }
    const cats=advanceCats(dt,state);
    const ball=String(cats.some(c=>c.prop?.kind==='yarn'));
    if(yarnButton.getAttribute('aria-pressed')!==ball)yarnButton.setAttribute('aria-pressed',ball);
    scene.draw(elapsed,state,cats);
    updateTouches(elapsed,cats,scene.fit);dirty=false;
  }
  requestAnimationFrame(frame);
}
try{scene=makeRenderer(canvas);controls();requestAnimationFrame(frame)}
catch(e){console.error(e);nav.hidden=true;$('#error').textContent=e.message}
