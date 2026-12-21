// 与 common.glsl 的 screen / plane 使用同一台透视相机，触点取实际的头、胸和髋部。
function catControls(canvas,simulation,isPaused){
  const input=simulation.input;
  let cats=[],fit=[1,1],box,capture=null,mouse=null,timer,stroke=0,lastPat=-9,time=0;
  const first=document.querySelector('.reaction'),spark=document.querySelector('#spark');
  const signals=[first,first.cloneNode(true)];first.after(signals[1]);
  function screenPoint([x,y,z]){
    const zoom=280/(1-(y*.84485+z*.535)/3.26);
    return {x:(.5+(x*zoom-10)*fit[0]/800)*box.width,
      y:(.5+((y*.535-z*.84485)*zoom-15)*fit[1]/450)*box.height,zoom:zoom*fit[0]*box.width/800};
  }
  function planePoint(p,z=.018){
    const u=((p.x/box.width-.5)*800/fit[0]+10)/280;
    const v=((p.y/box.height-.5)*450/fit[1]+15)/280;
    const y=(v*(1-z*.535/3.26)+.84485*z)/(.535+v*.84485/3.26);
    return {x:u*(1-(y*.84485+z*.535)/3.26),y};
  }
  function pick(p,touch=false){
    let hit=null,score=1;
    for(const c of cats){
      for(const key of ['head','body','hip']){
        const q=screenPoint(c[key]),r=max(touch?21:11,(key==='head'?.039:.038)*q.zoom+4);
        const s=distance(p,q)/r;
        if(s<score){score=s;hit={id:c.id,head:key==='head',q}}
      }
    }
    return hit;
  }
  function local(e){return {x:e.clientX-box.left,y:e.clientY-box.top}}
  function grab(){
    if(!capture||capture.hit==null||capture.drag||isPaused())return;
    capture.drag=input('grab',capture.hit.id);
    capture.tried=true;
    if(capture.drag)canvas.style.cursor='grabbing';
  }
  function finish(e,cancel=false){
    if(!capture||e&&e.pointerId!==capture.pid)return;
    clearTimeout(timer);
    const press=capture;capture=null;
    if(press.drag)input('release',press.hit.id);
    else if(!cancel&&!press.tried&&!isPaused()&&press.hit){
      input('pet',press.hit.id);lastPat=time;
    }
    if(canvas.hasPointerCapture(press.pid))canvas.releasePointerCapture(press.pid);
    canvas.style.cursor='';
  }
  canvas.addEventListener('pointerdown',e=>{
    if(!cats.length||capture||isPaused()||e.button!==0)return;
    const p=local(e),hit=pick(p,e.pointerType!=='mouse'),ground=planePoint(p);
    if(!hit&&radius(ground)>1)return;
    canvas.setPointerCapture(e.pointerId);
    capture={pid:e.pointerId,hit,drag:false,start:p};
    if(hit){
      const c=cats[hit.id],origin=screenPoint([c.x,c.y,c.z+.05]);
      capture.offset={x:origin.x-p.x,y:origin.y-p.y};
      timer=setTimeout(grab,335);
    }else input('call',null,ground);
  });
  canvas.addEventListener('pointermove',e=>{
    if(!cats.length||isPaused())return;
    const p=local(e),ground=planePoint(p),prev=mouse;mouse=p;
    input('hover',null,ground);
    if(capture){
      if(capture.pid!==e.pointerId)return;
      const {hit,start,offset}=capture;
      if(!hit){if(radius(ground)<1.08)input('call',null,ground);return}
      if(!capture.tried&&distance(p,start)>8)grab();
      if(capture.drag)input('move',hit.id,planePoint({x:p.x+offset.x,y:p.y+offset.y},.057));
      return;
    }
    if(e.pointerType!=='mouse')return;
    const hit=pick(p);
    if(prev&&hit?.head&&time-lastPat>.42){
      stroke+=min(7,distance(p,prev));
      if(stroke>max(9,hit.q.zoom*.02)){input('pet',hit.id);lastPat=time;stroke=0}
    }else stroke=0;
  });
  canvas.addEventListener('pointerleave',()=>{mouse=null;stroke=0;input('hover',null,null);if(!capture)canvas.style.cursor=''});
  canvas.addEventListener('pointerup',e=>finish(e));
  for(const event of ['pointercancel','lostpointercapture'])canvas.addEventListener(event,e=>finish(e,true));
  window.addEventListener('blur',()=>finish(null,true));
  document.addEventListener('visibilitychange',()=>{if(document.hidden)finish(null,true)});
  function place(el,p,y=0){
    el.style.transform='translate3d('+(p.x+box.left)+'px,'+(p.y+y+box.top)+'px,0) translate(-50%,-50%)';
  }
  function update(t,pair,view){
    time=t;cats=pair;fit=view;box=canvas.getBoundingClientRect();
    if(isPaused()&&capture)finish(null,true);
    if(!capture&&mouse)canvas.style.cursor=pick(mouse)?'grab':'';
    let marker=false;
    for(const c of cats){
      const icon=signals[c.id],age=c.signalAge;
      if(age<1.52){
        const q=screenPoint(c.head);
        icon.hidden=false;icon.classList.toggle('angry',c.signal<0);
        icon.style.opacity=String(pulse(age,0,.09,.88,1.51));
        place(icon,q,-max(24,.055*q.zoom)-age*16+(c.signal<0?2*sin(age*27):0));
      }else icon.hidden=true;
      if(c.held){
        marker=true;spark.classList.add('shadow');
        place(spark,screenPoint([c.x,c.y,c.ground+.002]));
      }else if(c.lure&&!marker){
        marker=true;spark.classList.remove('shadow');
        place(spark,screenPoint([c.lure.x,c.lure.y,.035]));
      }
    }
    spark.hidden=!marker;
  }
  update.reset=()=>{
    finish(null,true);mouse=null;stroke=0;lastPat=-9;canvas.style.cursor='';
  };
  return update;
}
