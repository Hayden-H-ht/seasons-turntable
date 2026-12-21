// 四首无采样的器乐曲。预先合成一首短的立体声波形，和本地歌曲共用同一个播放器。
// 24 小节，每小节 4 秒。每个和弦分别给出低音、分解和弦和旋律的可选音。
const scores=[
  {title:'春日来信',detail:'柔音钢琴',hue:'spring',timbre:0,root:0,
    chords:[[38,54,57,61,64],[37,52,56,59,64],[35,50,54,57,61],[33,52,56,59,61],
            [40,55,59,62,66],[38,54,57,61,64],[35,54,57,61,62],[33,52,56,59,61]],
    motif:[[69,73,76,73],[71,68,0,73],[69,66,64,66],[64,0,61,64],
           [71,69,74,76],[78,76,73,0],[69,66,69,71],[69,0,0,0]]},
  {title:'夏夜微风',detail:'尼龙弦与小钟',hue:'summer',timbre:1,root:-2,
    chords:[[36,52,55,59,62],[43,50,55,57,59],[41,48,52,57,60],[40,47,52,55,59],
            [33,48,52,55,59],[38,48,53,57,60],[41,48,52,55,57],[43,50,53,57,59]],
    motif:[[67,71,72,74],[71,0,69,67],[69,72,76,0],[71,67,64,0],
           [60,64,67,71],[69,65,62,0],[64,67,64,60],[62,67,0,0]]},
  {title:'麦田里的月亮',detail:'木琴与弦乐',hue:'autumn',timbre:2,root:-3,
    chords:[[41,48,52,55,57],[40,48,52,55,59],[38,48,53,57,60],[36,48,52,55,59],
            [33,48,52,55,59],[43,50,55,59,62],[41,48,52,57,60],[40,48,52,55,59]],
    motif:[[72,69,65,67],[71,67,0,64],[65,69,72,76],[74,72,71,67],
           [64,69,71,0],[74,71,67,62],[65,69,72,0],[67,64,60,0]]},
  {title:'初雪静静落下',detail:'八音盒与钢琴',hue:'winter',timbre:3,root:2,
    chords:[[33,52,57,60,64],[41,48,52,57,60],[36,52,55,59,62],[43,50,55,59,62],
            [38,48,53,57,60],[33,48,52,57,60],[41,48,52,55,60],[36,48,52,55,59]],
    motif:[[76,0,72,71],[69,65,0,69],[67,71,76,0],[74,0,71,67],
           [65,69,0,72],[71,69,64,0],[60,64,67,69],[67,0,64,0]]}
];
function renderSong(score){
  const rate=24000,length=rate*96,channels=[new Float32Array(length),new Float32Array(length)];
  const {timbre:v,root}=score,pi=Math.PI;
  // 固定波表配合指数衰减，平移播放位置时不会重复触发仍在延音的音符。
  const sine=new Float32Array(16384);
  for(let i=0;i<sine.length;i++)sine[i]=Math.sin(pi*2*i/sine.length);
  const tone=(p)=>sine[(p|0)&16383];
  function voice(key,at,amp,tail,pan,kind){
    if(!key||at>95.65)return;
    const hz=440*2**((key+root-69)/12),step=hz*sine.length/rate;
    const begin=Math.round(at*rate),count=Math.min(Math.floor(tail*rate),length-begin);
    const [left,right]=channels,sl=amp*Math.sqrt((1-pan)*.5),sr=amp*Math.sqrt((1+pan)*.5);
    const fade=Math.exp(-6.1/(tail*rate)),bite=Math.exp(-1/((kind===2?.25:.58)*rate));
    const attack=[.029,.009,.012,.018,.21][kind]*rate;
    const ratios=[2.002,2.006,3.986,2.754,2.004];
    const mixes=[.26,.41,.20,.24,.10],partial=ratios[kind],mix=mixes[kind];
    let env=1,edge=1;
    for(let i=0;i<count;i++,env*=fade,edge*=bite){
      const p=step*i,ramp=Math.min(1,i/attack);
      const lvl=env*ramp*(2-ramp)*Math.min(1,(count-i)/(rate*.08));
      const shaped=tone(p)+mix*edge*tone(p*partial)+.085*edge*tone(p*3.01)+.11*tone(p*1.0018);
      const y=shaped*lvl;
      left[begin+i]+=y*sl;right[begin+i]+=y*sr;
    }
  }
  for(let bar=0;bar<24;bar++){
    const i=bar%8,section=Math.floor(bar/8),start=4*bar,chord=score.chords[i];
    const level=section===1?1.04:section===2?.90:1;
    voice(chord[0],start,.133*level,6.3,-.14,0);
    const pat=[[1,3,4,2],[1,2,3,4,2,3],[1,2,4,3],[2,3,4]][v];
    const timing=[[.05,.54,1.48,2.55],[.04,.55,1,1.56,2.52,3.03],[.11,.65,1.19,2.58],[.11,.74,2.10]][v];
    for(let n=0;n<pat.length;n++){
      const p=pat[n];
      voice(chord[p],start+timing[n],(.061-.004*n)*level,v===1?3.15:4.95,(p-2.7)*.25,v===1?1:0);
    }
    if(v===2||section===1){
      voice(chord[1],start+.04,.031,7.5,.4,4);
      voice(chord[3],start+.24,.029,7.9,-.4,4);
    }
    const melody=score.motif[i];
    for(let k=0;k<4;k++){
      if(bar===23&&k>0)break;
      const alt=section===1&&i<7;
      const pitch=alt?melody[[2,1,3,0][k]]:melody[k];
      const off=[[.2,1.42,2.0,3.35],[.22,1,1.78,2.98],[.31,1.1,2.33,3.0],[.35,1.51,2.2,3.2]][v][k];
      if(pitch){
        voice(pitch,start+off+(alt?.07:0),(.101-.009*k)*level,[4.45,3.4,3.05,5.2][v],
          (i%2?.14:-.16)+.035*k,v);
        if((v===1||section===2)&&k===0&&i%2===0)
          voice(pitch+12,start+off+.052,.019,3.7,.47,3);
      }
    }
  }
  // 短的交叉延迟，较长的尾音在结尾淡出。
  const size=44+4*length,buffer=new ArrayBuffer(size),dv=new DataView(buffer);
  function ascii(at,str){for(let i=0;i<str.length;i++)dv.setUint8(at+i,str.charCodeAt(i))}
  const word=(at,x)=>dv.setUint16(at,x,true),dword=(at,x)=>dv.setUint32(at,x,true);
  ascii(0,'RIFF');dword(4,size-8);ascii(8,'WAVEfmt ');dword(16,16);word(20,1);word(22,2);
  dword(24,rate);dword(28,rate*4);word(32,4);word(34,16);ascii(36,'data');dword(40,size-44);
  const [l,r]=channels;
  for(let i=0;i<length;i++){
    const f=Math.min(1,(length-1-i)/(rate*1.14));
    const gain=32760*1.74*f*f*(3-2*f);
    if(i>=7560){l[i]+=.14*r[i-7560];r[i]+=.14*l[i-7560]}
    if(i>=12391){l[i]+=.096*r[i-11970];r[i]+=.096*l[i-12391]}
    dv.setInt16(44+i*4,Math.max(-32767,Math.min(32767,Math.round(l[i]*gain))),true);
    dv.setInt16(46+i*4,Math.max(-32767,Math.min(32767,Math.round(r[i]*gain))),true);
  }
  return buffer;
}
// 后台只合成当前及下一首，切歌后释放不用的波形。
function composer(){
  const cache=new Map();
  function run(score){
    if(cache.has(score))return cache.get(score);
    const make=()=>new Blob([renderSong(score)],{type:'audio/wav'});
    const job=new Promise((resolve,reject)=>{
      let task;
      function fallback(){
        if(task)task.terminate();
        try{resolve(make())}catch(err){reject(err)}
      }
      try{
        const source=renderSong.toString()+'\nonmessage=e=>{const data=renderSong(e.data);postMessage(data,[data])}';
        const path=URL.createObjectURL(new Blob([source],{type:'text/javascript'}));
        try{task=new Worker(path)}finally{URL.revokeObjectURL(path)}
        task.onmessage=e=>{task.terminate();resolve(new Blob([e.data],{type:'audio/wav'}))};
        task.onerror=fallback;
        task.postMessage(score);
      }catch{fallback()}
    });
    cache.set(score,job);
    if(cache.size>2)cache.delete(cache.keys().next().value);
    return job;
  }
  return run;
}
