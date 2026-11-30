'use strict';
/* ===== PHYSICS ===== */
const trk={on:false,cd:0,t:0,laps:3,cars:[],fin:false};
let state='title', race=null, waypoint=null, msgT=0, camMode=1, camH=0, nearEvent=-1;
function flash(t,s=2){$('msg').textContent=t; msgT=s;}
function drive(c,inp,dt){
  if(c.sp.mode==='plane') return flyDrive(c,inp,dt);
  if(c.sp.simple) return simpleDrive(c,inp,dt);
  const sp=c.sp, fx=Math.sin(c.h),fz=Math.cos(c.h),rx=-fz,rz=fx;
  let vf=c.vx*fx+c.vz*fz, vr=c.vx*rx+c.vz*rz;
  const grounded=c.air===0, surf=SURF[surfaceAt(c.x,c.z)], mu=TCAP*surf.max;
  if(grounded){
    let thr=inp.gas>0?1:0;
    if(!sp.ai&&c.fuel<=0) thr=0;
    c.thr+=(thr-c.thr)*Math.min(1,8*dt);
    if(vf>1||thr>0) c.rev=false; else if(inp.brake>0&&vf<.8&&!sp.ai) c.rev=true;
    let a=0;
    if(!c.rev){
      const g0=c.gear;
      a=Math.min(engineForce(sp,c,c.thr,Math.max(vf,0),dt),mu*sp.mass*9.81)/sp.mass;
      if(c.shifted){c.shifted=0; if(c===player&&c.gear!==g0) tone(c.gear>g0?420:300,.05,'triangle',.05);}
      if(c.thr<.05&&vf>2&&c.gear>1&&!sp.ev) a-=1.1;                 // engine braking
    }else{ c.rpm=sp.idle; if(inp.brake>0&&vf>-9) a=-3.6; }
    if(inp.brake>0&&vf>.8) a-=11.5;
    const res=(sp.kd*vf*Math.abs(vf)+sp.rr*sp.mass*9.81*Math.sign(vf))/sp.mass*(1+(1-surf.max)*3);
    if(Math.abs(vf)>.05) a-=res;
    vf+=a*dt;
    if(Math.abs(vf)<.15&&!inp.gas&&!inp.brake) vf=0;
    if(inp.hand) vf*=Math.exp(-.45*dt);
    vr*=Math.exp(-(inp.hand?1.5:surf.grip)*dt);
    const rate=TURN*clamp(Math.abs(vf)/12,0,1)*(1-.55*clamp(Math.abs(vf)/80,0,1))*(inp.hand?1.35:1);
    c.vx=fx*vf+rx*vr; c.vz=fz*vf+rz*vr;
    c.h-=inp.steer*rate*Math.sign(vf)*dt;
    if(!sp.ai&&!trk.on) c.fuel=Math.max(0,c.fuel-dt/sp.life*(.04+.96*c.thr*(.5+.5*clamp(c.rpm/sp.red,0,1))));
  }
  c.braking=grounded&&((inp.brake>0&&vf>.8)||(c.thr<.05&&vf>2&&!sp.ev&&c.gear>1));
  c.drift=grounded&&Math.abs(vr)>6&&Math.abs(vf)>12;
  if(c.drift&&c===player) save.score+=Math.abs(vr)*dt;

  const ox=c.x,oz=c.z;
  c.x+=c.vx*dt; c.z+=c.vz*dt;
  let g=rampHeight(c.x,c.z);
  if(g-c.y>1.2){                       // side or back of a ramp acts as a wall
    impact(c,Math.hypot(c.vx,c.vz));
    c.x=ox; c.z=oz; c.vx*=-.3; c.vz*=-.3; g=rampHeight(ox,oz);
  }
  const next=c.y+(c.vy-GRAVITY*dt)*dt;
  if(next<=g){
    if(c.air>.5&&c===player){
      save.score+=Math.round(c.air*100);
      flash('AIR TIME '+c.air.toFixed(1)+'s'); thud(15);
    }
    c.vy=clamp((g-c.y)/dt,0,18); c.y=g; c.air=0;
  }else{
    c.vy-=GRAVITY*dt; c.y=next;
    if(c.y-g>.15) c.air+=dt;
  }
  collide(c);
  if(c.x<2600) for(const [p,v] of [['x','vx'],['z','vz']]){
    const lim=p==='z'&&c.x<0&&c.z>0?WATER_Z:EDGE, a=Math.abs(c[p]), s=Math.sign(c[p]);
    if(a>lim){c[v]-=s*(a-lim)*6*dt; c[v]*=Math.exp(-dt);}
    if(a>lim+30){c[p]=s*(lim+30); c[v]=0;}
  }
}
/* ===== ON FOOT, BOAT AND PLANE ===== */
const waterAt=(x,z)=>x<0&&z>WATER_Z;
const aircraftLike=sp=>sp.mode==='foot'||sp.mode==='boat'||sp.mode==='plane';
function edgeClamp(c,dt){
  if(c.x<2600) for(const [p,v] of [['x','vx'],['z','vz']]){
    const lim=p==='z'&&c.x<0&&c.z>0&&!(c.sp&&c.sp.mode==='boat')?WATER_Z:EDGE, a=Math.abs(c[p]), s=Math.sign(c[p]);
    if(a>lim){c[v]-=s*(a-lim)*6*dt; c[v]*=Math.exp(-dt);}
    if(a>lim+30){c[p]=s*(lim+30); c[v]=0;}
  }
}
function simpleDrive(c,inp,dt){
  const sp=c.sp, fx=Math.sin(c.h), fz=Math.cos(c.h), rx=-fz, rz=fx;
  let vf=c.vx*fx+c.vz*fz, vr=c.vx*rx+c.vz*rz;
  let vmax=sp.vmax;
  const a=inp.gas>0&&vf<vmax?sp.accel||10:inp.brake>0?-(sp.accel||10)*1.2:0;
  vf+=a*dt;
  if(vf>vmax) vf=vmax;
  vf*=Math.exp(-(sp.drag||.4)*dt*(inp.gas>0?.2:1));
  vr*=Math.exp(-6*dt);
  c.h-=inp.steer*(sp.turn||2)*Math.min(1,Math.abs(vf)/2+.35)*Math.sign(vf||1)*dt;
  c.vx=fx*vf+rx*vr; c.vz=fz*vf+rz*vr;
  const px=c.x, pz=c.z;
  c.x+=c.vx*dt; c.z+=c.vz*dt;
  c.y=0; c.air=0; c.vy=0;
  if(sp.mode==='boat'){
    // boats stay in the ocean: the shore stops them, and the open sea has an edge
    c.x=clamp(c.x,-3100,-4); c.z=clamp(c.z,WATER_Z+4,3100);
    if(!waterAt(c.x,c.z)){c.x=px;c.z=pz;c.vx*=-.2;c.vz*=-.2;vf=0;}
    c.beached=false;
  }else edgeClamp(c,dt);
  collide(c);
  c.thr=inp.gas>0?1:0; c.rev=vf<-.5; c.braking=inp.brake>0&&vf>.5; c.drift=false;
  if(sp.mode==='land'&&!trk.on) c.fuel=Math.max(0,c.fuel-dt/sp.life*(.12+.88*c.thr));
}
function flyDrive(c,inp,dt){
  const sp=c.sp, onGround=c.y<=.05 && c.spd<22;
  // Space holds full throttle, Shift is a bit more, otherwise cruise
  const tgt=inp.hand?1:inp.boost?.7:.35;
  c.throttle+=(tgt-c.throttle)*Math.min(1,dt*1.5);
  const ptgt=onGround?0:(inp.gas>0?.42:inp.brake>0?-.42:0);
  c.pitch+=(ptgt-c.pitch)*Math.min(1,dt*1.6);
  c.pitch=clamp(c.pitch,-.6,.6);
  c.roll+=((-inp.steer*.6)-c.roll)*Math.min(1,dt*3);
  const spdTgt=c.throttle*95+(c.throttle<.2?0:0);
  c.spd+=(spdTgt-c.spd)*Math.min(1,dt*.35);
  if(onGround&&c.spd<40) c.pitch=0;
  c.h-=inp.steer*(onGround?.7:.9)*(c.spd>5?1:.3)*dt;
  const cp=Math.cos(c.pitch), sp2=Math.sin(c.pitch), fwdX=Math.sin(c.h), fwdZ=Math.cos(c.h);
  c.vx=fwdX*cp*c.spd; c.vz=fwdZ*cp*c.spd;
  let vy=sp2*c.spd-(c.spd<24?(24-c.spd)*.6:0)-(onGround?0:1.5);
  const prevVy=c.vy;
  c.vy=vy;
  const ox=c.x, oz=c.z;
  c.x+=c.vx*dt; c.z+=c.vz*dt; c.y+=c.vy*dt;
  if(c.y<=0){                                        // touchdown
    if(prevVy<-12&&c.spd>1) { flash('Hard landing',1.5); c.spd*=.4; }
    c.y=0; c.vy=0;
  }
  collide(c); edgeClamp(c,dt);
  c.air=c.y>.5?1:0; c.thr=c.throttle; c.rev=false; c.braking=false; c.drift=false;
  if(!sp.simple) c.fuel=1;
}
function bounce(c,nx,nz){
  const vn=c.vx*nx+c.vz*nz;
  if(vn<0){impact(c,-vn); c.vx-=1.3*vn*nx; c.vz-=1.3*vn*nz; c.vx*=.96; c.vz*=.96;}
}
let stamp=0;
function collide(c){
  const i=Math.floor(c.x/CELL),j=Math.floor(c.z/CELL);
  stamp++;
  for(let a=i-1;a<=i+1;a++) for(let b=j-1;b<=j+1;b++) for(const o of solids.get(ck(a,b))||[]){
    if(o.st===stamp||c.y>o.h) continue;
    o.st=stamp;
    if(o.r!==undefined){
      const dx=c.x-o.x,dz=c.z-o.z,d=Math.hypot(dx,dz),min=o.r+CAR_R;
      if(d<min&&d>.001){c.x=o.x+dx/d*min; c.z=o.z+dz/d*min; bounce(c,dx/d,dz/d);}
    }else{
      const dx=c.x-o.x, dz=c.z-o.z;
      const lx=dx*o.cs-dz*o.sn, lz=dx*o.sn+dz*o.cs;
      const px=clamp(lx,-o.hw,o.hw), pz=clamp(lz,-o.hd,o.hd);
      const ex=lx-px, ez=lz-pz, d=Math.hypot(ex,ez);
      let nlx,nlz,pen;
      if(d>=CAR_R) continue;
      if(d>.001){nlx=ex/d;nlz=ez/d;pen=CAR_R-d;}
      else{
        const s=[[o.hw-lx,1,0],[lx+o.hw,-1,0],[o.hd-lz,0,1],[lz+o.hd,0,-1]].sort((p,q)=>p[0]-q[0])[0];
        nlx=s[1];nlz=s[2];pen=s[0]+CAR_R;
      }
      const nx=nlx*o.cs+nlz*o.sn, nz=-nlx*o.sn+nlz*o.cs;
      c.x+=nx*pen; c.z+=nz*pen; bounce(c,nx,nz);
    }
  }
}
function carHit(a,b){
  const dx=b.x-a.x,dz=b.z-a.z,d=Math.hypot(dx,dz);
  if(d>=3.6||d<.001||Math.abs(a.y-b.y)>2) return;
  const nx=dx/d,nz=dz/d,push=(3.6-d)/2,rel=(b.vx-a.vx)*nx+(b.vz-a.vz)*nz;
  a.x-=nx*push; a.z-=nz*push; b.x+=nx*push; b.z+=nz*push;
  if(rel<0){const k=rel*.6; a.vx+=nx*k; a.vz+=nz*k; b.vx-=nx*k; b.vz-=nz*k; impact(player,-rel);}
}
function solidAt(x,z){                   // is a tall solid at this point (for the camera boom)
  for(const o of solids.get(ck(Math.floor(x/CELL),Math.floor(z/CELL)))||[]){
    if(o.h<4) continue;
    if(o.r!==undefined){if(Math.hypot(x-o.x,z-o.z)<o.r+.5) return true;}
    else{
      const dx=x-o.x,dz=z-o.z;
      if(Math.abs(dx*o.cs-dz*o.sn)<o.hw+.8&&Math.abs(dx*o.sn+dz*o.cs)<o.hd+.8) return true;
    }
  }
  return false;
}
