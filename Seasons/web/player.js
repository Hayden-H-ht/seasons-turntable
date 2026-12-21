function startPlayer(){
  const $=selector=>document.querySelector(selector),all=selector=>Array.from(document.querySelectorAll(selector));
  const byId=id=>document.getElementById(id);
  const canvas=$('canvas'),body=document.body,list=byId('songs'),seek=byId('seek'),stamp=byId('stamp');
  const run=byId('run'),notice=byId('notice'),total=byId('total'),now=byId('now'),level=byId('level'),mute=byId('mute');
  const choices=all('#seasons button[data-season]'),speeds=all('[data-rate]'),games=all('[data-game]'),queue=byId('queue');
  const library=playlist(scores),makeSong=composer(),world=scoreTimeline();
  const host=body.dataset.desktop==='true'?window.chrome?.webview:null;
  let scene,mode='idle',previous=null,dirty=true,frameSum=0,samples=0;
  let media,source,ticket=0,desired=false,loading=false,rate=1,volume=.56,muted=false;
  let scrub=null,open=null,noticeTimer,lastSeason=0,lastPin=-1,resizeTimer,service='netease';
  let displayedTime=-1,displayedDuration=-1,activePointer=null,focusReturn;
  const touches=catControls(canvas,world,()=>mode==='pause'||scrub!==null);
  const span=()=>Number.isFinite(media?.duration)&&media.duration>0?media.duration:library.current.duration||0;
  const playhead=()=>scrub!==null?scrub:media?.currentTime||0;
  function title(el,text){el.removeAttribute('title');el.setAttribute('aria-label',text)}
  function icon(el,name){el.querySelector('use').setAttribute('href','#i-'+name)}
  function pressed(el,yes){el.setAttribute('aria-pressed',String(yes))}
  function scrollToItem(){
    const current=list.querySelector('li.active');
    if(!queue.hidden&&current)current.scrollIntoView({block:'nearest'});
  }
  function info(text){
    clearTimeout(noticeTimer);notice.textContent=text;notice.hidden=false;
    noticeTimer=setTimeout(()=>notice.hidden=true,2650);
  }
  const panels=Object.fromEntries(all('button[aria-controls]').map(b=>[b.getAttribute('aria-controls'),b]));
  function closePanel(focus=false){
    if(open){
      byId(open).hidden=true;panels[open].setAttribute('aria-expanded','false');
      if(focus)focusReturn?.focus({preventScroll:true});
      open=null;
    }
    $('.sound').classList.remove('open');
  }
  function panel(id,trigger=panels[id]){
    const toggled=id===open;
    closePanel();
    if(toggled)return;
    focusReturn=trigger;open=id;byId(id).hidden=false;panels[id].setAttribute('aria-expanded','true');
    if(id==='queue')scrollToItem();
    if(trigger.matches(':focus-visible'))byId(id).querySelector('button')?.focus({preventScroll:true});
  }
  function popupHandlers(){
    for(const [name,toggle] of Object.entries(panels))toggle.onclick=()=>panel(name);
    byId('art').onclick=()=>panel('queue',byId('art'));
    byId('close').onclick=()=>closePanel(true);
    byId('services-close').onclick=()=>closePanel(true);
    document.addEventListener('pointerdown',e=>{
      if(!e.target.closest('.popup,#art,button[aria-controls],.sound'))closePanel();
    });
    document.addEventListener('click',e=>{
      if(e.detail>0)e.target.closest('button')?.blur();
    });
  }
  const services={
    netease:{name:'网易云音乐',home:'https://music.163.com/',recommend:'https://music.163.com/#/discover/recommend/taste',playlist:'https://music.163.com/discover/playlist/?cat=%E8%BD%BB%E9%9F%B3%E4%B9%90'},
    kugou:{name:'酷狗音乐',home:'https://www.kugou.com/',recommend:'https://www.kugou.com/yy/special/index/1-5-0.html',playlist:'https://www.kugou.com/yy/html/special.html'},
    qq:{name:'QQ音乐',home:'https://y.qq.com/n/ryqq_v2/',recommend:'https://y.qq.com/n/ryqq_v2/',playlist:'https://y.qq.com/n/ryqq_v2/category'},
    soda:{name:'汽水音乐',home:'https://www.qishui.com/',recommend:'https://www.qishui.com/',playlist:'https://www.qishui.com/'},
    apple:{name:'Apple Music',home:'https://music.apple.com/cn/home',recommend:'https://music.apple.com/cn/new',playlist:'https://music.apple.com/cn/room/6845794160'}
  };
  function openService(kind){
    const url=services[service]?.[kind];if(!url)return;
    closePanel();info('正在打开 '+services[service].name+' 的官方页面');
    if(host){host.postMessage('provider|'+url);return}
    const tab=window.open(url,'_blank','noopener,noreferrer');
    if(!tab)location.href=url;
  }
  function wireServices(){
    for(const button of all('[data-service]'))button.onclick=()=>{
      service=button.dataset.service;
      for(const item of all('[data-service]'))pressed(item,item===button);
      openService('home');
    };
    for(const button of all('[data-service-action]'))button.onclick=()=>openService(button.dataset.serviceAction);
    for(const item of all('[data-service]'))pressed(item,item.dataset.service===service);
  }
  // 歌名来自本地文件，始终用文本节点显示。
  function element(tag,className,text){
    const node=document.createElement(tag);
    if(className)node.className=className;
    if(text!==undefined)node.textContent=text;
    return node;
  }
  function fillQueue(){
    const rows=document.createDocumentFragment();
    for(const song of library.queue){
      const row=element('li'),select=element('button','select'),cover=element('span','cover');
      cover.dataset.hue=song.hue;cover.append($('#art svg').cloneNode(true));
      const caption=element('span','caption');
      caption.append(element('strong',null,song.title),element('span',null,song.broken?'此文件无法播放':song.detail));
      const length=song.duration?clockText(song.duration):'';
      select.append(cover,caption,element('span','song-time',length));
      row.classList.toggle('bad',!!song.broken);row.classList.toggle('active',song===library.current);
      select.setAttribute('aria-current',String(song===library.current));title(select,'播放 '+song.title);
      select.onclick=()=>{
        if(song!==library.current||song.broken)load(song,true);
        else if(!desired)play();
        else pause();
      };
      row.append(select);
      if(song.file){
        const remove=element('button','remove');title(remove,'从列表移除 '+song.title);
        remove.append($('#close svg').cloneNode(true));
        remove.onclick=()=>{
          const wasCurrent=song===library.current;
          library.remove(song);
          if(wasCurrent)load(library.current,desired);else fillQueue();
          info('已从列表移除，原文件保留');
        };
        row.append(remove);
      }
      rows.append(row);
    }
    const offset=list.scrollTop;
    list.replaceChildren(rows);list.scrollTop=offset;
    byId('count').textContent=String(library.queue.length);
  }
  function trackInfo(){
    const song=library.current;
    byId('song').textContent=song.title;
    byId('artist').textContent=song.detail;
    byId('art').dataset.hue=song.hue;
    document.title=song.title+' · 四季转盘';
    if('mediaSession' in navigator&&window.MediaMetadata){
      try{navigator.mediaSession.metadata=new MediaMetadata({title:song.title,artist:song.detail,album:'四季转盘'})}catch{}
    }
    fillQueue();scrollToItem();
  }
  function setMode(next){
    mode=next;
    const running=mode==='play';
    icon(run,running?'pause':'play');
    title(run,running?'暂停（空格）':'播放（空格）');
    body.dataset.state=mode;
    previous=null;dirty=true;
    if('mediaSession' in navigator){
      try{navigator.mediaSession.playbackState=running?'playing':mode==='idle'?'none':'paused'}catch{}
    }
  }
  function progress(){
    const d=span(),p=min(d,playhead());
    if(d!==displayedDuration){
      displayedDuration=d;total.textContent=d?clockText(d):'--:--';
      seek.max=String(d||1);
    }
    seek.disabled=!d||loading;
    if(displayedTime!==p){
      displayedTime=p;seek.value=String(p);
      seek.style.setProperty('--pct',(d?100*p/d:0)+'%');
      const label=clockText(p);
      if(now.textContent!==label)now.textContent=label;
      seek.setAttribute('aria-valuetext',label+' / '+total.textContent);
    }
  }
  function mixLevels(){
    const value=muted?0:volume;
    if(media){media.volume=volume;media.muted=muted||!volume}
    level.value=String(Math.round(value*100));level.style.setProperty('--pct',level.value+'%');
    level.setAttribute('aria-valuetext',level.value+'%');
    pressed(mute,!value);icon(mute,value?'volume':'mute');title(mute,value?'静音（M）':'取消静音（M）');
  }
  function loudness(n){volume=clamp(n);muted=false;mixLevels()}
  function silence(){
    if(!volume){volume=.56;muted=false}else muted=!muted;
    mixLevels();
  }
  function speed(n){
    rate=n;
    if(media)media.playbackRate=n;
    for(const b of speeds)pressed(b,+b.dataset.rate===rate);
    byId('rate').textContent=n+'×';
    title(byId('rate'),'播放速度 '+n+'×');
    closePanel();
  }
  function focusTrack(){
    if(mode==='idle'){touches.reset();world.anchor()}
  }
  function musicError(song,err){
    loading=false;desired=false;setMode('pause');
    if(err?.name==='NotAllowedError'){info('请点播放键继续');return}
    song.broken=true;fillQueue();
    info(song.file?'这首歌无法解码，试试 MP3、WAV 或其他歌曲。':'乐曲加载失败，请重新选择。');
  }
  function play(){
    if(library.current.broken){load(library.current,true);return}
    focusTrack();
    desired=true;setMode('play');
    if(loading||!media)return;
    if(media.ended||media.currentTime>=span()&&span()>0){media.currentTime=0;world.anchor()}
    const current=media,serial=ticket;
    try{
      current.play().catch(error=>{
        if(serial===ticket&&desired&&scrub===null&&error.name!=='AbortError')musicError(library.current,error);
      });
    }catch(error){musicError(library.current,error)}
  }
  function pause(){
    desired=false;media?.pause();setMode('pause');
  }
  function toggle(){
    if(scrub!==null)commitScrub();
    if(desired)pause();else play();
  }
  function unload(){
    ticket++;
    if(media){
      media.onloadedmetadata=media.onerror=media.onended=media.onplay=media.onpause=null;
      media.pause();media.removeAttribute('src');media.load();media=null;
    }
    if(source){URL.revokeObjectURL(source);source=null}
  }
  async function load(track,autoplay,initial=false){
    if(!track)return;
    if(track!==library.current)library.select(track);
    if(!initial){touches.reset();world.release();world.anchor()}
    scrub=null;activePointer=null;stamp.hidden=true;unload();
    const serial=ticket;
    desired=autoplay;loading=true;track.broken=false;
    setMode(initial?'idle':autoplay?'play':'pause');trackInfo();progress();
    try{
      const file=track.file||await makeSong(track);
      if(serial!==ticket)return;
      source=URL.createObjectURL(file);
      const audio=new Audio();media=audio;
      audio.preload='auto';audio.preservesPitch=true;
      audio.onloadedmetadata=()=>{
        if(ticket!==serial)return;
        if(Number.isFinite(audio.duration)&&audio.duration>0)track.duration=audio.duration;
        loading=false;
        progress();fillQueue();scrollToItem();
      };
      audio.onplay=()=>{if(ticket===serial&&scrub===null){desired=true;setMode('play')}};
      audio.onpause=()=>{
        if(ticket===serial&&audio.paused&&!audio.ended&&scrub===null&&desired){desired=false;setMode('pause')}
      };
      audio.onerror=()=>{if(ticket===serial)musicError(track,audio.error)};
      audio.onended=()=>{
        if(ticket!==serial||scrub!==null)return;
        const next=library.next(1,true);
        if(next===null){pause();return}
        if(next===track){world.anchor();audio.currentTime=0;play()}
        else load(next,true);
      };
      mixLevels();
      audio.src=source;audio.playbackRate=rate;audio.defaultPlaybackRate=rate;
      audio.load();
      loading=false;
      if(desired)play();
    }catch(error){if(ticket===serial)musicError(track,error)}
  }
  function skip(dir){
    const song=library.next(dir);
    if(!song){info('暂时没有可播放的歌曲');return}
    load(song,true);
  }
  function importFiles(files){
    const added=library.append(Array.from(files));
    if(!added.length){info('请选择未添加过的音频文件');return}
    closePanel();load(added[0],true);info('已加入 '+added.length+' 首本地音乐');
  }
  function showStamp(value){
    const d=span();if(!d)return;
    const ratio=clamp(value/d);
    stamp.hidden=false;stamp.textContent=clockText(value);
    stamp.style.left='clamp(12px, '+(ratio*100)+'%, calc(100% - 12px))';
  }
  function beginScrub(){
    if(scrub!==null||!media||!span()||loading)return;
    touches.reset();world.release();focusTrack();
    if(mode==='idle')setMode('pause');
    scrub=media.currentTime;media.pause();
  }
  function moveScrub(value){
    beginScrub();if(scrub===null)return;
    scrub=min(span(),max(0,value));showStamp(scrub);progress();dirty=true;
  }
  function commitScrub(){
    if(scrub===null)return;
    const value=scrub;scrub=null;activePointer=null;stamp.hidden=true;
    try{
      media.currentTime=value;
      world.sample(value);world.release();
      dirty=true;previous=null;
      if(desired)play();else setMode('pause');
    }catch{info('这首歌暂时无法跳转')}
    progress();
  }
  function jumpTo(value){moveScrub(value);commitScrub()}
  function choose(which){
    const target=world.pinned===which?0:which;
    world.input('season',target,mode==='pause');dirty=true;
    info(target?'停留在'+['春天','夏天','秋天','冬天'][target-1]+'，再次点击恢复轮转':'已恢复四季轮转');
  }
  function fit(){
    scene?.resize();dirty=true;previous=null;
  }
  function theatre(on){
    body.classList.toggle('theatre',on);icon(byId('full'),on?'exit':'full');
    title(byId('full'),on?'退出全屏（F）':'全屏（F）');
    fit();
  }
  async function fullscreen(){
    if(host){host.postMessage('fullscreen');return}
    try{
      if(document.fullscreenElement)await document.exitFullscreen();
      else if(document.fullscreenEnabled)await document.documentElement.requestFullscreen();
      else theatre(!body.classList.contains('theatre'));
    }catch{theatre(!body.classList.contains('theatre'))}
  }
  function wire(){
    popupHandlers();
    wireServices();
    run.onclick=toggle;byId('prev').onclick=()=>skip(-1);byId('next').onclick=()=>skip(1);
    byId('repeat').onclick=()=>{
      const mode=library.cycle(),el=byId('repeat');
      const name={all:'列表循环',one:'单曲循环',stop:'顺序播放，最后一首结束后停止'}[mode];
      el.dataset.mode=mode;el.querySelector('b').hidden=mode!=='one';
      icon(el,mode==='stop'?'order':'repeat');title(el,name);info(name);
    };
    byId('mix').onclick=()=>{
      const enabled=library.mix();pressed(byId('mix'),enabled);
      info(enabled?'已开启随机播放':'已关闭随机播放');
    };
    mute.onclick=()=>{
      if(matchMedia('(max-width:540px)').matches&&!$('.sound').classList.contains('open')){
        closePanel();$('.sound').classList.add('open');
      }else silence();
    };
    level.oninput=()=>loudness(+level.value/100);
    for(const el of speeds)el.onclick=()=>speed(+el.dataset.rate);
    for(const b of choices)b.onclick=()=>choose(+b.dataset.season);
    for(const b of games)b.onclick=()=>{
      if(mode==='pause')play();
      const action=b.dataset.game,remove=action==='yarn'&&b.getAttribute('aria-pressed')==='true';
      const ok=world.input(action);
      const message={fish:'小鱼来啦',yarn:remove?'毛线球收好啦':'点一下草地，把毛线球拨过去',together:'等它们走近，碰一碰鼻尖'};
      closePanel();info(ok?message[action]:'等小猫落地再试试');dirty=true;
    };
    const files=byId('files');
    byId('add').onclick=byId('import').onclick=()=>files.click();
    files.onchange=()=>{if(files.files.length)importFiles(files.files);files.value=''};
    const dropzone=byId('dropzone');
    window.addEventListener('dragover',e=>{
      e.preventDefault();
      if(Array.from(e.dataTransfer.types).includes('Files')){dropzone.hidden=false;e.dataTransfer.dropEffect='copy'}
    });
    window.addEventListener('dragleave',e=>{if(!e.relatedTarget)dropzone.hidden=true});
    window.addEventListener('drop',e=>{e.preventDefault();dropzone.hidden=true;importFiles(e.dataTransfer.files)});
    seek.addEventListener('pointerdown',e=>{if(e.button===0){activePointer=e.pointerId;beginScrub()}});
    seek.addEventListener('input',()=>{moveScrub(+seek.value);if(activePointer===null)commitScrub()});
    seek.addEventListener('change',commitScrub);
    window.addEventListener('pointerup',e=>{if(e.pointerId===activePointer)commitScrub()});
    window.addEventListener('pointercancel',e=>{if(e.pointerId===activePointer)commitScrub()});
    window.addEventListener('blur',()=>{commitScrub();dropzone.hidden=true});
    byId('full').onclick=fullscreen;
    document.addEventListener('fullscreenchange',()=>theatre(!!document.fullscreenElement));
    if(host){
      const pin=byId('pin');pin.hidden=false;
      pin.onclick=()=>host.postMessage('pin');
      host.addEventListener('message',e=>{
        if(e.data==='pinned'||e.data==='unpinned'){
          const pinned=e.data==='pinned';pressed(pin,pinned);title(pin,pinned?'取消置顶':'窗口置顶');
          info(pinned?'窗口已置顶':'已取消置顶');
        }
        if(e.data==='fullscreen'||e.data==='normal')theatre(e.data==='fullscreen');
      });
    }
    document.addEventListener('keydown',e=>{
      if(e.ctrlKey||e.metaKey||e.altKey)return;
      if(e.key==='Escape'){
        if(open||$('.sound').classList.contains('open'))closePanel(true);
        else if(body.classList.contains('theatre'))fullscreen();
        else{world.input('clear');dirty=true}
        return;
      }
      if(e.target===level&&['ArrowLeft','ArrowRight','ArrowDown','ArrowUp','Home','End'].includes(e.key))return;
      const key=e.key.toLowerCase();
      if(['arrowleft','arrowright','arrowup','arrowdown'].includes(key)){
        e.preventDefault();
        const dir=key==='arrowleft'||key==='arrowdown'?-1:1;
        if(key==='arrowright'||key==='arrowleft')jumpTo(playhead()+dir*5);
        else{loudness((muted?0:volume)+dir*.05);info('音量 '+level.value+'%')}
        return;
      }
      if(e.repeat)return;
      if(e.code==='Space'){e.preventDefault();toggle();return}
      if(/^[1-4]$/.test(key)){choose(+key);return}
      const commands={r:()=>jumpTo(0),s:()=>speed(+speeds[(speeds.findIndex(b=>+b.dataset.rate===rate)+1)%speeds.length].dataset.rate),
        f:fullscreen,m:silence,l:()=>panel('queue'),o:()=>files.click(),n:()=>skip(1),p:()=>skip(-1),
        b:()=>games[0].click(),t:()=>games[1].click(),c:()=>games[2].click()};
      commands[key]?.();
    });
    if('mediaSession' in navigator){
      const handlers={play,pause,previoustrack:()=>skip(-1),nexttrack:()=>skip(1),
        seekto:e=>jumpTo(e.seekTime),seekbackward:e=>jumpTo(playhead()-(e.seekOffset||5)),
        seekforward:e=>jumpTo(playhead()+(e.seekOffset||5))};
      for(const [name,fn] of Object.entries(handlers))try{navigator.mediaSession.setActionHandler(name,fn)}catch{}
    }
    window.addEventListener('resize',()=>{clearTimeout(resizeTimer);resizeTimer=setTimeout(fit,80)});
    document.addEventListener('visibilitychange',()=>{previous=null;dirty=true;if(document.hidden)touches.reset()});
    canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();scene=null;previous=null});
    canvas.addEventListener('webglcontextrestored',initRenderer);
    window.addEventListener('pagehide',e=>{if(!e.persisted)unload()});
  }
  function initRenderer(){
    try{scene=makeRenderer(canvas);byId('error').hidden=true;dirty=true;previous=null}
    catch(error){byId('error').textContent=error.message;byId('error').hidden=false}
  }
  function draw(timestamp){
    if(!document.hidden&&(mode!=='pause'&&scrub===null||dirty)){
      const ms=previous===null?0:max(0,timestamp-previous);previous=timestamp;
      const target=mode==='idle'&&scrub===null?world.position+min(ms,100)*.001*rate:playhead();
      const {t,state,cats}=world.sample(target);
      const season=state.held||1+state.atmosphere.indexOf(max(...state.atmosphere));
      if(lastSeason!==season||state.held!==lastPin){
        lastSeason=season;lastPin=state.held;body.dataset.season=String(season);
        choices.forEach(b=>{
          const id=Number(b.dataset.season);
          b.classList.toggle('current',id===season);pressed(b,id===lastPin);
          title(b,id===lastPin?'恢复四季轮转':'停留在'+['春','夏','秋','冬'][id-1]+'天（'+id+'）');
        });
      }
      const hasBall=String(cats.some(c=>c.prop?.kind==='yarn'));
      if(games[0].getAttribute('aria-pressed')!==hasBall)games[0].setAttribute('aria-pressed',hasBall);
      if(scene){
        if(ms&&scrub===null&&mode!=='pause'){
          frameSum+=min(ms,150);samples++;
          if(samples>=40||frameSum>=1500){scene.adapt(frameSum/samples);frameSum=samples=0}
        }
        scene.draw(t,state,cats);touches(t,cats,scene.fit);
      }
      progress();dirty=false;
    }
    requestAnimationFrame(draw);
  }
  for(const song of scores)song.duration=96;
  wire();initRenderer();mixLevels();load(library.current,false,true);
  requestAnimationFrame(draw);
}
try{startPlayer()}catch(error){
  const message=document.getElementById('error');message.hidden=false;message.textContent=error.message;
}
