// 表盘半径为单位长度。角色提供运动学胶囊，玩具是可受力、弹跳、滚动的刚体。
// z 表示物体底部离局部地面的高度。支撑平面随积雪改变，横向运动限制在盘中。
function createPhysicsWorld(options={}){
  const outer=options.outer??.942,inner=options.inner??.236;
  const gravity=options.gravity??[0,0],down=options.down??1.96,damping=options.damping??.994;
  const surfaces=options.surface??(()=>null);
  let nextId=1,bodies=new Map();
  function add(input={}){
    const b={id:input.id??nextId++,x:input.x??0,y:input.y??0,z:input.z??0,
      vx:input.vx??0,vy:input.vy??0,vz:input.vz??0,radius:input.radius??.02,
      mass:input.mass??1,restitution:input.restitution??.72,
      friction:input.friction??.18,static:!!input.static,roll:input.roll??0};
    if(!(b.mass>0&&b.radius>0&&2*b.radius<outer-inner))throw RangeError('无效的刚体质量或半径');
    nextId=max(nextId,b.id+1);bodies.set(b.id,b);return b;
  }
  function impulse(body,jx,jy,jz=0){
    if(body.static)return;
    body.vx+=jx/body.mass;body.vy+=jy/body.mass;body.vz+=jz/body.mass;
  }
  function contact(a,b,nx,ny,overlap){
    const ia=a.static?0:1/a.mass,ib=b.static?0:1/b.mass,inv=ia+ib;
    if(!inv)return;
    const correction=overlap/inv;
    a.x-=nx*correction*ia;a.y-=ny*correction*ia;
    if(ib){b.x+=nx*correction*ib;b.y+=ny*correction*ib}
    const vx=b.vx-a.vx,vy=b.vy-a.vy,normal=vx*nx+vy*ny;
    if(normal>=0)return;
    const j=-(1+min(a.restitution,b.restitution))*normal/inv;
    const mu=Math.sqrt(a.friction*b.friction);
    const tangent=max(-mu*j,min(mu*j,(vx*ny-vy*nx)/inv));
    const jx=j*nx-tangent*ny,jy=j*ny+tangent*nx;
    impulse(a,-jx,-jy);impulse(b,jx,jy);
  }
  const rim={static:true,vx:0,vy:0,friction:.18,restitution:.92};
  function boundary(b){
    const r=hypot(b.x,b.y),low=inner?inner+b.radius:0,high=outer-b.radius;
    if(r>=low&&r<=high)return;
    const nx=r>1e-8?b.x/r:1,ny=r>1e-8?b.y/r:0;
    if(r<low)contact(b,rim,-nx,-ny,low-r);
    else contact(b,rim,nx,ny,r-high);
  }
  // 最近点在胶囊轴线上的投影使球能沿猫咪的侧身滚开，侧向摩擦受法向冲量限制。
  function collide(a,b){
    if(a.static&&b.static||a.z>=b.z+(b.height??2*b.radius)||b.z>=a.z+2*a.radius)return;
    let dx=b.x-a.x,dy=b.y-a.y;
    if(b.half){
      const along=max(-b.half,min(b.half,dx*b.fx+dy*b.fy));
      dx-=along*b.fx;dy-=along*b.fy;
    }
    const rr=a.radius+b.radius,sq=dx*dx+dy*dy;
    if(sq>=rr*rr)return;
    const d=Math.sqrt(sq);
    contact(a,b,d>1e-8?dx/d:1,d>1e-8?dy/d:0,rr-d);
  }
  function integrate(b,dt){
    const material=surfaces(b);
    b.vx+=gravity[0]*dt;b.vy+=gravity[1]*dt;
    b.vz-=down*dt;b.z+=b.vz*dt;
    if(b.z<=0){
      b.z=0;
      b.vz=b.vz<-.075?-b.vz*(material?.bounce??.28):0;
    }
    const speed=hypot(b.vx,b.vy),ground=b.z===0;
    const drag=ground?(material?.damping??damping):.999;
    const rolling=ground?(material?.rolling??0):0;
    const ratio=max(0,Math.pow(drag,dt*60)-rolling*dt/max(speed,1e-8));
    b.vx*=ratio;b.vy*=ratio;
    b.x+=b.vx*dt;b.y+=b.vy*dt;
    // 空中也保留拨动产生的角动量，落地后再由滚动阻力逐渐衰减。
    b.roll+=speed*ratio*dt/b.radius*(ground?1:.18);
  }
  function step(dt,colliders=[]){
    if(!Number.isFinite(dt)||dt<=0||!bodies.size)return;
    const list=[...bodies.values()];
    // 在帧率很低或快速拨球时也让单步位移小于半径的一半。
    let count=Math.ceil(dt*180);
    for(const b of list)if(!b.static)count=max(count,Math.ceil(2*dt*hypot(b.vx,b.vy)/b.radius));
    for(let n=0;n<count;n++){
      for(const b of list)if(!b.static)integrate(b,dt/count);
      for(let k=0;k<3;k++){
        for(let i=0;i<list.length;i++){
          const a=list[i];
          for(let j=i+1;j<list.length;j++)collide(a,list[j]);
          if(a.static)continue;
          for(const p of colliders)collide(a,p);
          boundary(a);
        }
      }
    }
  }
  function remove(id){bodies.delete(typeof id==='object'?id.id:id)}
  function clear(){bodies.clear()}
  function snapshot(){return {nextId,bodies:[...bodies.values()].map(b=>({...b}))}}
  function restore(state){
    nextId=state?.nextId??1;bodies=new Map((state?.bodies||[]).map(b=>[b.id,{...b}]));
    return [...bodies.values()];
  }
  return {add,remove,clear,step,impulse,snapshot,restore,get bodies(){return [...bodies.values()]}};
}

// 给定落地时间反解初速度，松手过早也不会突然先向上窜高。
function releaseHeight(start,age,duration){
  const u=clamp(age/duration);
  return (1-u)*(start+1.35*duration*duration*u);
}
