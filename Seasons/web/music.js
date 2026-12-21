// 用 Web Audio 现场合成电钢琴及低音。只有按下音符键才启动音频设备。
function accompaniment(){
  const chords=[[38,54,57,61,64],[37,52,56,59,64],[35,50,54,57,61],[33,52,56,59,61],
                [40,55,59,62,66],[38,54,57,61,64],[35,54,57,61,62],[33,52,56,59,61]];
  const melody=[[69,73,76,73],[71,68,70,73],[69,66,64,66],[64,0,61,64],
                [71,69,73,76],[78,76,73,0],[69,66,68,71],[69,0,0,0]];
  let ac,bus,wave,id,next,n;
  function note(key,at,amp,duration){
    if(!key)return;
    const osc=ac.createOscillator(),env=ac.createGain();
    osc.setPeriodicWave(wave);osc.frequency.value=440*2**((key-69)/12);
    env.gain.setValueAtTime(0,at);env.gain.linearRampToValueAtTime(amp,at+.085);
    env.gain.exponentialRampToValueAtTime(.00008,at+duration);
    osc.connect(env).connect(bus);osc.start(at);osc.stop(at+duration+.01);
  }
  function queue(){
    const beat=1.12;
    while(next<ac.currentTime+.15){
      const i=Math.floor(n/4)%8,k=n%4;
      if(!k)chords[i].forEach((pitch,j)=>note(pitch,next+j*.024,j?.057:.094,j?7.2:6.1));
      note(melody[i][k],next+[.24,.45,0,.49][k]*beat,.062,4.35);
      n++;next+=beat;
    }
  }
  return function(enabled,at){
    if(!enabled&&!ac)return;
    if(!ac){
      ac=new AudioContext();bus=ac.createGain();bus.gain.value=0;bus.connect(ac.destination);
      wave=ac.createPeriodicWave(new Float32Array(6),new Float32Array([0,1,.20,.08,.073,.013]));
      const echo=ac.createDelay(),volume=ac.createGain();echo.delayTime.value=.52;volume.gain.value=.18;
      bus.connect(echo).connect(volume).connect(ac.destination);
    }
    clearInterval(id);
    bus.gain.cancelScheduledValues(ac.currentTime);
    bus.gain.setTargetAtTime(enabled?.53:0,ac.currentTime,.20);
    if(enabled){ac.resume();n=4*Math.floor(at/4.48)%32;next=ac.currentTime+.03;queue();id=setInterval(queue,70)}
  };
}
