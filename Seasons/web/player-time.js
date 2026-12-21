// 以音频位置作为时间源。保存模型状态而非像素，回拖时从最近存档重新演算。
function scoreTimeline(seed){
  const hz=120,step=1/hz,interval=hz*2,period=hz*96;
  const clock=seasonClock(),simulate=createCats(seed);
  let state=clock.advance(0),cats=simulate(0,state),tick=0,origin=0;
  const history=new Map(),events=new Map();
  let latest=0;
  function remember(){
    history.set(tick,structuredClone({clock:clock.snapshot(),cats:simulate.snapshot()}));
    if(history.size>384){
      for(const key of history.keys())if(key&&key%period){history.delete(key);break}
    }
  }
  function restore(where){
    const stored=structuredClone(history.get(where));
    state=clock.restore(stored.clock);
    cats=simulate.restore(stored.cats,state);
    tick=where;
  }
  function act(command){
    const [kind,id,point]=command;
    if(kind==='season'){
      clock.transition(id);
      state=clock.advance(id&&point?2.8:0);
      return true;
    }
    return simulate.input(kind,id,point);
  }
  function input(...command){
    const ok=act(command);
    // 新交互从当前位置继续，旧路线不会在几秒以后重新抢走猫咪的目标。
    if(tick<latest){
      for(const key of history.keys())if(key>tick)history.delete(key);
      for(const key of events.keys())if(key>tick)events.delete(key);
      latest=tick;
    }
    if(history.has(tick))remember();
    if(tick>0){
      const list=events.get(tick)||[];
      if((command[0]==='hover'||command[0]==='move')&&list.at(-1)?.[0]===command[0])list.pop();
      list.push(command);events.set(tick,list);
    }
    cats=simulate(0,state);
    return ok;
  }
  function sample(seconds){
    const target=Math.round(max(0,Number.isFinite(seconds)?seconds:0)*hz);
    if(target<tick||target>tick+interval){
      let nearest=target<tick?0:tick;
      for(const key of history.keys())if(key<=target&&key>nearest)nearest=key;
      if(nearest!==tick)restore(nearest);
    }
    // 拖到长音频远处时跳过未播放的完整轮次，保留指针的相位与角色姿势。
    if(target-tick>=period*2&&tick>=latest){
      tick+=Math.floor((target-tick)/period)*period;
      remember();
    }
    while(tick<target){
      state=clock.advance(step);cats=simulate(step,state);tick++;
      const list=events.get(tick);
      if(list){
        for(const command of list)act(command);
        cats=simulate(0,state);
      }
      if(tick%interval===0&&!history.has(tick))remember();
    }
    latest=max(latest,tick);
    return {t:origin+tick/hz,state,cats};
  }
  function anchor(){
    // 曲终和切歌只重置音轨进度。猫、季节、毛线球和风继续上一个动作。
    origin+=tick/hz;tick=latest=0;history.clear();events.clear();remember();
  }
  function release(){
    for(const c of cats)if(c.held)input('release',c.id);
    if(simulate.snapshot().hover)input('hover',null,null);
  }
  remember();
  return {sample,anchor,release,input,get position(){return tick/hz},get pinned(){return state.held}};
}
function trackName(file){
  const filename=file.name.replace(/\.[a-z0-9]{1,8}$/i,'');
  const parts=filename.split(/\s+[-–—]\s+/);
  const artist=parts.length>1?parts.shift().trim():'本地音乐';
  return {title:parts.join(' - ').trim()||filename||file.name,detail:artist||'本地音乐',file,hue:'local'};
}
function clockText(time){
  const s=Math.floor(Number.isFinite(time)?max(0,time):0);
  const two=n=>String(n).padStart(2,'0');
  return (s>=3600?Math.floor(s/3600)+':':'')+two(Math.floor(s/60)%60)+':'+two(s%60);
}
function playlist(tracks,random=Math.random){
  const queue=tracks.slice();
  let current=queue[0],mode='all',shuffle=false,past=[],bag=[];
  const index=()=>queue.indexOf(current);
  function buildBag(){
    bag=queue.filter(t=>t!==current&&!t.broken);
    for(let i=bag.length-1;i>0;i--){
      const j=Math.floor(random()*(i+1));[bag[i],bag[j]]=[bag[j],bag[i]];
    }
  }
  function select(track,remember=true){
    if(!queue.includes(track))return;
    if(remember&&track!==current){past.push(current);if(past.length>200)past.shift()}
    current=track;bag=bag.filter(t=>t!==track);
    return current;
  }
  function next(direction=1,auto=false){
    if(auto&&mode==='one'&&!current.broken)return current;
    if(shuffle){
      if(direction<0&&past.length){
        bag.unshift(current);return select(past.pop(),false);
      }
      if(!bag.length)buildBag();
      return select(bag.shift()||current);
    }
    for(let i=1;i<=queue.length;i++){
      const n=index()+i*direction;
      if(auto&&mode==='stop'&&n>=queue.length)return null;
      const track=queue[(n+queue.length)%queue.length];
      if(!track.broken)return select(track);
    }
    return null;
  }
  function append(files){
    const added=[];
    for(const file of files){
      if(!file.size||!(/^audio\//i.test(file.type)||/\.(mp3|wav|m4a|flac|aac|oga|ogg|opus|weba|aif|aiff)$/i.test(file.name)))continue;
      const previous=queue.find(t=>t.file&&t.file.name===file.name&&t.file.size===file.size&&t.file.lastModified===file.lastModified);
      if(previous)continue;
      const song=trackName(file);
      queue.push(song);added.push(song);
    }
    if(added.length)bag=[];
    return added;
  }
  function remove(track){
    const i=queue.indexOf(track);
    if(i<0||!track.file)return false;
    queue.splice(i,1);bag=bag.filter(t=>t!==track);past=past.filter(t=>t!==track);
    if(track===current)current=queue[i%queue.length];
    return true;
  }
  return {queue,append,remove,select,next,index,get current(){return current},get shuffle(){return shuffle},
    get mode(){return mode},cycle(){mode=mode==='all'?'one':mode==='one'?'stop':'all';return mode},
    mix(){shuffle=!shuffle;past=[];bag=[];return shuffle}};
}
