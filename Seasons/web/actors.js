const add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]];
const scale=(v,k)=>[v[0]*k,v[1]*k,v[2]*k];
const cross=([a,b,c],[x,y,z])=>[b*z-c*y,c*x-a*z,a*y-b*x];
const norm=v=>scale(v,1/(hypot(...v)||1));
const up=[0,0,1];
const mix3=(a,b,k)=>add(scale(a,1-k),scale(b,k));
const instances=new Float32Array(304*16);
// 毛根固定在各部位的局部坐标上。低差异序列的任意前缀都能覆盖整个曲面。
function furRoots(){
  const roots=new Float32Array(4608*9);
  for(let k=0;k<roots.length;k+=9){
    const i=k/9+1,u=tau*fract(i*.75487766625),z=2*fract(i*.56984029099)-1;
    const r=Math.sqrt(1-z*z);
    for(let j=k;j<k+9;j+=3){
      roots[j]=r*cos(u);roots[j+1]=r*sin(u);roots[j+2]=z;
    }
  }
  return roots;
}
const coats=[new Float32Array(instances.length),new Float32Array(instances.length)];
function furGroups(data){
  const end=[0,0];
  for(let i=0;i<data.length;i+=16){
    const kind=data[i+15];
    if(kind===3||kind>=8)continue;
    const g=kind===4||kind===6||kind===7?0:1;
    for(let j=i;j<i+16;j++)coats[g][end[g]++]=data[j];
  }
  return coats.map((v,i)=>v.subarray(0,end[i]));
}
// 动作与雪地接触检测调用同一个爪垫定位函数。内部模拟的 z 以当前地面为零。
function pawPose(cat,k,l,t){
  const {x,y,face,step,walk,sit,paw,caught}=cat;
  const catchBlend=cat.catchBlend||0,blend=caught?catchBlend:1,v=caught?.phase??cat.leapPhase;
  const support=caught?.support??cat.jump?.support??cat.support;
  const air=cat.air+(caught?.air||0)*catchBlend,arc=cat.arc+(caught?.arc||0)*catchBlend;
  const leapPulse=(a,b,c,d,at=v)=>blend*pulse(at,a,b,c,d);
  const sign=1-2*cat.id,fx=cos(face),fy=sin(face),z=cat.z??(cat.arc+cat.lift);
  const pt=(u,v,h)=>[x+u*fx-v*fy,y+u*fy+v*fx,z+h];
  const move=walk*(1-air),sink=smooth(sit*1.23),fold=smooth((sit-.17)*1.21);
  const held=cat.ear*(1-.7*catchBlend),sniff=max(cat.sniff,cat.bite),swing=cat.swing;
  const spring=leapPulse(-.13,.06,.22,.43),wiggle=sin(t*(9+5*cat.id)+cat.id);
  const front=l>0,q=stridePhase(step,k,l);
  const swingPhase=clamp((q-.61)/.39),lift=sin(PI*swingPhase)**2;
  const pace=cat.watch?cat.orient:cat.speed;
  const travel=pace+.023*Math.abs(cat.turn);
  const stride=.086*(.305-q+swingPhase-sin(tau*swingPhase)/tau)*move;
  const spin=cat.turn/max(.045,travel);
  const advance=stride*(pace/max(.045,travel)-k*.012*spin);
  const reach=front?.023-.005*fold+.014*sniff:-.023+.016*sink;
  const touch=front&&k===sign?paw:0;
  // 每次按迈步顺序决定领爪，前掌先抬再探出，后掌蹬伸后收向腹下。
  const lead=k*cat.leadPaw;
  const qJump=v+.016*lead;
  const reachPhase=front?leapPulse(.016,.40,.625,1.006,qJump):leapPulse(.038,.268,.477,.875,qJump);
  const foldPaw=front?leapPulse(-.108,.104,.19,.445,qJump):leapPulse(.483,.779,.852,1.164,qJump);
  // 探爪时由肩膀带动这一只前掌，避免把转身迈步的行程叠加到拍杆上。
  const dx=reach+advance*(1-touch)+(front
    ?(.048+.005*lead)*reachPhase+.006*spring
    :(-.051+.006*lead)*reachPhase+.013*foldPaw);
  // 后趾最后离地并短暂停留在原支点，前掌接地后后腿延迟落下。
  const contact=front?smooth((qJump-.912)/.077):1-smooth((qJump-.016)/.107);
  const fly=front?.036*foldPaw+.012*reachPhase
    :.013*reachPhase+.029*foldPaw+.008*leapPulse(.64,.87,.967,1.17,qJump);
  const dz=.0062+.012*move*lift*(1-touch)+.025*touch+fly*(1-contact)-arc*contact;
  const foot=pt(lerp(dx+.030*touch,l*.021+.005*k*wiggle,held),
    k*(.0118+.003*sink)-.009*touch*sign+spin*stride*reach*(1-touch)-held*swing*(front?.012:.029),
    lerp(dz,(front?.01:-.029)+k*.005*wiggle,held));
  if(support){
    const plant=front?leapPulse(.846,.968,1.035,1.20,qJump):leapPulse(-.37,-.18,.049,.162,qJump);
    const heading=face+support.yaw,fx=cos(heading),fy=sin(heading);
    foot[0]=lerp(foot[0],x+support.dx+l*.023*fx-k*.0118*fy,plant);
    foot[1]=lerp(foot[1],y+support.dy+l*.023*fy+k*.0118*fx,plant);
  }
  return {foot,front,touch,lift,foldPaw,reachPhase};
}
function shapes(t,phase,cats){
  let offset=0;
  function form(c,a,b,d,color,kind=0){
    for(const v of [c,a,b,d,color]){instances.set(v,offset);offset+=3}
    instances[offset++]=kind;
  }
  function link(a,b,r,col,kind=0,width=r){
    const delta=scale(add(b,scale(a,-1)),.5);
    const side=norm(cross(delta,Math.abs(delta[2])>hypot(delta[0],delta[1])?[1,0,0]:up));
    form(mix3(a,b,.5),scale(side,width),scale(norm(cross(side,delta)),r),add(delta,scale(norm(delta),r*.86)),col,kind);
  }
  cats.forEach((cat,j)=>{
    const {x,y,z,face,step,walk,sit,nose,rub,paw,blink,lean,gaze,caught,catchBlend}=cat;
    const blend=caught?catchBlend:1,v=caught?.phase??cat.leapPhase;
    const air=cat.air+(caught?.air||0)*catchBlend;
    const compress=cat.compress+(caught?.compress||0)*catchBlend;
    const stretch=cat.stretch+(caught?.stretch||0)*catchBlend;
    const leapPulse=(a,b,c,d,at=v)=>blend*pulse(at,a,b,c,d);
    const sniff=max(cat.sniff,cat.bite);
    const f=[cos(face),sin(face),0],s=cross(up,f),sign=1-2*j;
    const pt=(u,v,h)=>[x+u*f[0]+v*s[0],y+u*f[1]+v*s[1],z+h];
    const ball=(o,a,b,d,col,k=0)=>form(o,scale(f,a),scale(s,b),scale(up,d),col,k);
    const fur=j?[.008,.011,.022]:[1.035,.961,.815];
    const {anger,pet,swing,stalk,notice,ready}=cat;
    const held=cat.ear*(1-.7*catchBlend);
    const wiggle=sin(t*(9+5*j)+j);
    const breath=sin(t*1.78+j*.86)+.22*sin(t*.48+j);
    const gait=tau*step,move=walk*(1-air),rock=.0024*move*sin(gait);
    const sink=smooth(sit*1.23),fold=smooth((sit-.17)*1.21);
    // v=0 后脚蹬离，v=1 前掌接住身体。蓄力与缓冲也在同一条时间轴上。
    const load=leapPulse(-.41,-.19,-.15,.016);
    const spring=leapPulse(-.13,.06,.22,.43);
    const catchFront=leapPulse(.75,.967,1.012,1.19);
    const long=leapPulse(-.027,.37,.574,.97),arch=.003*move*sin(gait*2);
    const rebound=leapPulse(1.18,1.35,1.36,1.49);
    const shift=-.006*load+.004*spring-.004*catchFront+.002*rebound;
    const stance=.003*(1-sink)*(1-held)*(1-sniff)*(1-long);
    const back=.042+stance-.019*sink-.006*sniff-.014*compress+arch-.010*stretch-.021*held+.006*anger-.003*ready
      +.004*spring+.004*catchFront+.002*rebound-.002*load;
    const chest=.044+stance+.014*fold-.014*sniff-.016*compress+.0022*move*sin(gait*2-1.8)+.016*stretch+.0013*breath+.003*paw+.017*held-.013*stalk-.005*ready
      +.004*spring+.004*rebound;
    const pelvis=pt(-.021-.002*sink-.008*long+.011*held+shift,rock-.014*swing*held,back);
    const shoulder=pt(.019-.015*fold+.003*sniff+.010*long-.012*held+shift,-rock,chest);
    const chord=add(shoulder,scale(pelvis,-1)),spine=norm(chord);
    const mid=mix3(pelvis,shoulder,.49);
    // 圆肚子随呼吸轻轻起伏，蹲坐时向两侧铺开，腾空时稍微收腹。
    const belly=.0252+.0012*fold-.0041*long+.0007*breath;
    const girth=belly+.0018+.0019*sink+.0024*compress;
    const depth=belly-.0032*compress-.0016*stalk;
    form(mid,scale(norm(cross(s,spine)),depth),scale(s,girth),scale(spine,hypot(...chord)*.5+.0195),fur,4);
    // 四拍步态。支撑段爪子与躯干反向等速，摆动段抬爪再收回。
    for(const k of [-1,1]){
      for(const l of [-1,1]){
        const {foot,front,touch,lift,foldPaw,reachPhase}=pawPose(cat,k,l,t);
        const joint=add(front?shoulder:pelvis,scale(s,k*(front?.012:.014)));
        const bend=(front?-.006:.011)+.004*lift*move
          +(front?-.009:.008)*foldPaw+(front?-.005:.006)*compress;
        const knee=add(mix3(joint,foot,front?.46:.42),scale(f,bend*(1-.84*reachPhase)));
        const ankle=add(mix3(knee,foot,.68),scale(f,front?-.0015-.006*foldPaw:-.009+.007*reachPhase));
        if(!front)ball(mix3(joint,knee,.46),.0155+.005*sink,.012+.0015*sink,.0165,fur);
        link(joint,knee,front?.0095:.011,fur);
        link(knee,ankle,front?.0069:.0074,fur);
        link(ankle,foot,.0061,fur);
        // 抬爪或被抱起时，前掌慢慢翻向镜头，露出肉垫。
        const curl=front?1.13*held+.83*touch-.72*foldPaw-.38*reachPhase:.48*held+.56*reachPhase-.42*foldPaw;
        const toe=add(scale(f,cos(curl)),scale(up,sin(curl)));
        const sole=cross(toe,s);
        form(foot,scale(toe,.0096),scale(s,.0082),scale(sole,.0064),fur,5);
      }
    }
    // 颈部承接身体的动作。碰鼻后错开脸颊，慢慢蹭过去。
    // 刚出场和安静坐着时会歪头看人。来针、碰鼻或闻食物时让出视线。
    const viewer=turnAngle(Math.atan2(2.76-y,-x)-face);
    const welcome=1-smooth((t-.57-.19*j)/.94);
    const curious=max(welcome,fold*(.6+.4*sin(t*1.46+j)),held,cat.glance)
      *(1-notice)*(1-nose)*(1-sniff)*(1-.29*pet)*(1-anger)*(1-stalk);
    const look=curious*smooth((2.42-Math.abs(viewer))/.85);
    const idle=gaze*(1-nose)+.13*sin(.97*t+j)*(1-nose)*(1-notice);
    const headYaw=face+lerp(idle,limit(viewer,1.25),look)+.26*rub+.21*pet*sin(t*5)+.14*anger*wiggle;
    const lift=lerp(.17+.17*fold-.55*sniff-.14*nose+.07*sin(t*1.49+j)+.18*stretch-.15*long+.22*held+.37*pet-.13*anger-.1*stalk
      -.12*load-.095*catchFront+.061*rebound,.60+.05*breath,look);
    const tilt=sign*(.056*sin(t*1.23+j)+.25*rub+.3*pet*sin(t*4)+look*(.17+.08*sin(t*3+j)))-.1*lean-.25*swing*held;
    const hx=[cos(headYaw)*cos(lift),sin(headYaw)*cos(lift),sin(lift)];
    const baseY=norm(cross(up,hx)),baseZ=cross(hx,baseY);
    const hy=add(scale(baseY,cos(tilt)),scale(baseZ,sin(tilt))),hz=cross(hx,hy);
    const head=add(shoulder,add(scale(f,.016-.010*fold+.007*nose+.004*sniff+.006*rub-.004*long-.004*look),
       add(scale(s,.016*rub+.006*gaze+.006*look*sin(viewer)),scale(up,.021+.008*fold-.016*sniff-.010*long+.001*breath-.004*compress+.003*sign*rub+.003*look))));
    link(shoulder,head,.0188,fur,2);
    const hpt=(a,b,d)=>add(head,add(scale(hx,a),add(scale(hy,b),scale(hz,d))));
    cat.head=head;cat.body=mid;cat.hip=pelvis;
    form(head,scale(hx,.0242),scale(hy,.0291),scale(hz,.0245),[j,max(blink,.55*compress),anger],6);
    for(const k of [-1,1]){
      const twitch=.0034*Math.pow(.5+.5*sin(1.51*t+k+j),26);
      form(hpt(-.003,k*.0175,.0175),scale(hx,.0095),scale(hy,.0125),
        add(scale(hz,.018-.010*anger-.004*pet+.002*notice),add(scale(hy,k*(.005+twitch+.013*anger)),scale(hx,-.004*compress-.014*anger-.005*pet+.004*notice*k*gaze))),fur,1);
    }
    // 连续的尾椎曲线，走动时高举，坐下时回卷，跳跃时向后平衡。
    const sway=sin(t*1.51+j)+.38*sin(t*2.19)+lean+anger*1.7*sin(10.3*t)+pet*sin(3*t);
    const curl=fold+.38*sniff;
    const glide=leapPulse(-.122,.265,.77,1.37);
    const tailLift=leapPulse(.43,.88,1.02,1.33),tailDrop=leapPulse(-.12,.19,.26,.52);
    const trail=.026*tailLift-.019*tailDrop;
    const a=add(pelvis,scale(f,-.010));
    const tuck=.69*Math.tanh(compress+.33*air+.5*max(0,-stretch))*(1-air*air);
    const b=pt(-.064+.021*tuck,sign*.024*curl+.009*sway,.022+.029*move+.014*air+.04*tuck);
    const c=pt(-.088+.03*curl+.044*tuck,sign*.070*curl+.021*sway,.069+.035*move-.061*curl-.021*air+.049*tuck);
    const d=pt(-.058+.075*curl-.034*air+.015*tuck,sign*.037*curl+.022*sway*(1-curl)+sign*.014*tuck,.064+.010*sin(1.7*t+.4*j)+.026*move-.046*curl-.024*air-.014*stretch+.038*tuck);
    form(a,mix3(mix3(b,pt(-.053,.003*sway,back+.004),glide),pt(-.052,-.02*swing,-.006),held),
      mix3(mix3(c,pt(-.075,.012*sway,.049+.84*trail),glide),pt(-.04,.018*sway-.027*swing,-.079),held),
      mix3(mix3(d,pt(-.102+.031*tailLift,.016*sway+.016*sign*tailLift,.066+1.41*trail),glide),pt(-.017,.03*sway-.04*swing,-.064),held),fur,7);
  });
  const toy=cats[0].prop||cats[1].prop;
  if(toy){
    const yarn=toy.kind==='yarn',a=toy.angle,r=toy.roll;
    const origin=[toy.x,toy.y,toy.z+toy.fall+(yarn?.0235:.019)];
    if(yarn){
      const x=[cos(a)*cos(r),sin(a)*cos(r),-sin(r)],y=[-sin(a),cos(a),0];
      form(origin,scale(x,.023),scale(y,.023),scale(cross(x,y),.023),[1,.345,.26],10);
    }else{
      const size=.8-.65*smooth(toy.meal/1.62);
      const fish=(dx,dy,dz,w,h,d,col,tilt=0)=>{
        const point=add(origin,scale([dx,dy,dz],size));
        form(point,scale([cos(tilt),0,sin(tilt)],w*size),[0,h*size,0],
          scale([-sin(tilt),0,cos(tilt)],d*size),col,11);
      };
      const coral=[1,.43,.22];
      fish(.006,0,0,.035,.013,.017,[1,.71,.39]);
      fish(-.031,0,.006,.016,.006,.007,coral,-.65);
      fish(-.031,0,-.006,.016,.006,.007,coral,.65);
      fish(.024,.010,.005,.0038,.0035,.0038,[.14,.068,.075]);
      fish(-.004,.011,0,.012,.005,.005,coral,.32);
    }
  }
  // 金色麦穗指针。弧形杆身、轴帽、束环、两列谷粒和渐细的芒。
  const dir=[cos(phase*tau),sin(phase*tau),0],across=cross(up,dir);
  const gold=[.99,.793,.414],pale=[1.04,.89,.57],amber=[.75,.491,.202];
  const point=(r,v=0,h=0)=>add(add(scale(dir,r),scale(across,v)),scale(up,h+.070+.034*4*r*(1-r)));
  const hub=(r,h,z,col)=>form([0,0,z],scale(dir,r),scale(across,r),scale(up,h),col,3);
  hub(.052,.012,.058,amber);hub(.046,.012,.065,gold);
  hub(.036,.012,.069,[.16,.115,.069]);hub(.019,.014,.075,pale);
  form(point(0),point(.34,0,.0157),point(.68,0,.0157),point(1.02),gold,8);
  for(const r of [.088,.112,.785,.8]){
    form(point(r),scale(across,.010),scale(up,.009),scale(dir,.006),r===.8?pale:gold,3);
  }
  for(const k of [-1,1])for(let i=0;i<10;i++){
    const r=.795+.019*i+(k>0?.007:0),w=.009+.014*sin((i+1)*PI/11);
    link(point(r,0,.001),point(r+.04,k*w,.004),.0055,i%3?pale:gold,9,.007);
    link(point(r+.032,k*w*.85,.004),point(r+.078,k*w*1.29,.001),.00115,pale,9);
  }
  link(point(.977),point(1.057),.0055,pale,9,.008);
  return instances.subarray(0,offset);
}
