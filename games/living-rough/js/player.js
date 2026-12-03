/** The player's body, movement and camera. */
import * as THREE from 'three';
import {clamp} from './core.js';
import {collide,blocked} from './citygen.js';
import {makeFigure,setFace} from './figures.js';
import {pose,snapshot,mixFrom} from './poses.js';

const ZOOMS=[3.2,5.2,8.5];

export class Player{
  constructor(scene,city){
    this.city=city;this.pos=new THREE.Vector3();this.vel=new THREE.Vector3();this.yaw=0;this.pitch=.32;this.heading=0;this.fp=false;this.zoom=1;this.dist=5.2;
    this.phase=0;this.speed=0;this.slow=false;this.staged=null;this.lastPose='';this.snap=null;this.blendT=0;this.lookAt=null;this.bodyY=0;this.bodyP=0;
    this.fig=makeFigure({skin:0xc9a07c,top:0x7a6a58,legs:0x3a4250,hat:0x4a3f5a});this.fig.hat.visible=false;this.fig.g.rotation.order='YXZ';scene.add(this.fig.g);
    this.outdoor={collide:(p,r)=>collide(city,p,r),blocked:(x,z)=>blocked(city,x,z),ceil:0,scene};this.space=this.outdoor;
  }
  /** Move the body into another space (an interior, or back outdoors). */
  setSpace(space){
    if(this.fig.g.parent!==space.scene){if(this.fig.g.parent)this.fig.g.parent.remove(this.fig.g);space.scene.add(this.fig.g);}
    this.space=space;this.dist=space.ceil?2.6:5.2;
  }
  /** Mouse look. */
  look(dx,dy,set){
    this.yaw-=dx*.0026*set.sens;const lim=this.fp?1.3:1.2;
    this.pitch=clamp(this.pitch+dy*.0026*set.sens*(set.invertY?-1:1),this.fp?-1.3:-.12,lim);
  }
  /** Clothes and condition shown on the body. */
  dress(s){
    const F=this.fig,st=s.stats;F.hat.visible=s.worn.includes('hat');F.pack.visible=s.slots>8;F.coat.visible=s.worn.includes('coat');
    F.roll.visible=s.inv.some(e=>e.id==='sleepingbag');
    // clothes show dirt as hygiene drops and darken when wet
    F.top.color.setHex(s.worn.includes('coat')?0x4a4f45:s.worn.includes('hoodie')?0x5b6470:0x7a6a58).multiplyScalar((.55+.45*st.hygiene/100)*(1-.35*s.wet/100));
    F.legsM.color.setHex(0x3a4250).multiplyScalar((.6+.4*st.hygiene/100)*(1-.35*s.wet/100));
    F.dirt[0].visible=st.hygiene<40;F.dirt[1].visible=st.hygiene<22;
    setFace(F,st.warmth<30?'cold':st.energy<25?'tired':st.morale<30||st.health<40?'worried':st.morale>65?'content':'');
    // pack and coat sway with your stride
    const sw=Math.sin(this.phase)*Math.min(1,this.speed/5);F.pack.rotation.z=sw*.07;F.roll.rotation.y=sw*.1;F.coat.rotation.x=Math.abs(sw)*.12;
  }
  /** Per-frame update. frozen=true keeps the camera alive while a menu is open. */
  update(dt,keys,sim,cam,audio,frozen){
    const s=sim.s,st=s.stats,act=s.activity,F=this.fig;
    if(!frozen){
      if(keys.has('ArrowLeft'))this.yaw+=dt*1.9;if(keys.has('ArrowRight'))this.yaw-=dt*1.9;
      if(keys.has('ArrowUp'))this.pitch=clamp(this.pitch-dt,-.12,1.2);if(keys.has('ArrowDown'))this.pitch=clamp(this.pitch+dt,-.12,1.2);
    }
    if(this.staged){   // an activity or gesture is being shown: the Stage drives position and pose
      const g=this.staged;if(g.pose!==this.lastPose){this.snap=snapshot(F);this.lastPose=g.pose;this.blendT=.3;}
      const r=pose(F,g.pose,g.t,g.seatH);this.vel.set(0,0,0);this.speed=0;sim.env.fast=false;
      // blend into the new pose over a third of a second instead of snapping
      const k=Math.min(1,dt*9);this.bodyY+=(g.y+r.y-this.bodyY)*k;this.bodyP+=(r.pitch-this.bodyP)*k;
      if(this.blendT>0){this.blendT-=dt;mixFrom(F,this.snap,1-Math.max(0,this.blendT)/.3);}
      F.g.position.set(this.pos.x,this.bodyY,this.pos.z);F.g.rotation.set(this.bodyP,this.heading,0);F.g.visible=true;this.dress(s);
      this.camera(dt,cam,true);return;
    }
    let fx=0,fz=0;
    if(!act&&!frozen){
      const f=(keys.has('KeyW')?1:0)-(keys.has('KeyS')?1:0),r=(keys.has('KeyD')?1:0)-(keys.has('KeyA')?1:0),sy=Math.sin(this.yaw),cy=Math.cos(this.yaw);
      fx=-sy*f+cy*r;fz=-cy*f-sy*r;const l=Math.hypot(fx,fz);if(l>0){fx/=l;fz/=l;}
    }
    const moving=fx!==0||fz!==0,fast=moving&&(keys.has('ShiftLeft')||keys.has('ShiftRight'))&&st.energy>15&&!this.slow;
    const sp=(st.energy<8||this.slow?2.4:fast?8:5.2)*sim.speedFactor();
    sim.env.fast=fast;
    const rate=Math.min(1,dt*(moving?8:12));this.vel.x+=(fx*sp-this.vel.x)*rate;this.vel.z+=(fz*sp-this.vel.z)*rate;
    this.pos.x+=this.vel.x*dt;this.pos.z+=this.vel.z*dt;this.space.collide(this.pos,.4);
    this.speed=Math.hypot(this.vel.x,this.vel.z);
    if(this.speed>.3){
      let d=Math.atan2(this.vel.x,this.vel.z)-this.heading;d=Math.atan2(Math.sin(d),Math.cos(d));this.heading+=d*Math.min(1,dt*10);
      const prev=this.phase;this.phase+=dt*this.speed*1.9;
      if(Math.floor(prev/Math.PI)!==Math.floor(this.phase/Math.PI))audio.step(s.wet>50||s.weather.type==='rain'||s.weather.type==='heavyrain');
    }
    const amt=clamp(this.speed/5,0,1.3),sw=Math.sin(this.phase)*.75*amt,idle=Math.sin(performance.now()*.0015)*.03;
    if(this.lastPose!=='free'){this.snap=snapshot(F);this.lastPose='free';this.blendT=.3;}
    this.bodyY+=(0-this.bodyY)*Math.min(1,dt*9);this.bodyP+=(0-this.bodyP)*Math.min(1,dt*9);
    F.g.position.set(this.pos.x,this.bodyY,this.pos.z);F.g.rotation.set(this.bodyP,this.heading,0);
    // stride: knees lift on the forward swing so feet plant rather than slide; elbows stay slightly bent
    const cs=Math.cos(this.phase)*amt;
    F.lL.rotation.set(sw,0,0);F.lR.rotation.set(-sw,0,0);F.kL.rotation.set(.9*Math.max(0,cs),0,0);F.kR.rotation.set(.9*Math.max(0,-cs),0,0);
    F.aL.rotation.set(-sw*.7+idle,0,0);F.aR.rotation.set(sw*.7-idle,0,0);F.eL.rotation.set(-.3-.2*amt,0,0);F.eR.rotation.set(-.3-.2*amt,0,0);
    // posture follows condition; the head turns towards whatever you could interact with
    let hy=0;if(this.lookAt&&this.speed<2){let d=Math.atan2(this.lookAt.x-this.pos.x,this.lookAt.z-this.pos.z)-this.heading;d=Math.atan2(Math.sin(d),Math.cos(d));hy=clamp(d,-1.1,1.1);}
    F.head.rotation.y+=(hy-F.head.rotation.y)*Math.min(1,dt*6);F.head.rotation.x=st.morale<30?.3:st.warmth<30?.2:0;F.head.rotation.z=0;
    F.torso.rotation.set(st.warmth<30?.12:st.energy<20?.15:0,0,0);
    if(this.blendT>0){this.blendT-=dt;mixFrom(F,this.snap,1-Math.max(0,this.blendT)/.3);}
    F.g.visible=!this.fp;this.dress(s);
    this.camera(dt,cam,false);
  }
  /** third=true forces the third-person view so you can see what you are doing. */
  camera(dt,cam,third){
    const hx=this.pos.x,hy=1.55,hz=this.pos.z,cp=Math.cos(this.pitch),sp=Math.sin(this.pitch),sy=Math.sin(this.yaw),cy=Math.cos(this.yaw);
    if(this.fp&&!third){cam.position.set(hx,hy+.08,hz);cam.lookAt(hx-sy*cp,hy+.08-sp,hz-cy*cp);return;}
    const C=this.space.ceil,want=C?Math.min(2.8,ZOOMS[this.zoom]):ZOOMS[this.zoom],ox=sy*cp,oz=cy*cp;let ok=want;
    for(let i=1;i<=12;i++){const d=want*i/12;if(this.space.blocked(hx+ox*d,hz+oz*d)){ok=Math.max(.5,want*(i-1)/12-.2);break;}}
    this.dist+=(ok-this.dist)*Math.min(1,dt*(ok<this.dist?20:4));
    cam.position.set(hx+ox*this.dist,Math.min(C?C-.3:1e9,Math.max(.4,hy+Math.max(sp,third?.12:-1)*this.dist)),hz+oz*this.dist);cam.lookAt(hx,third?1:hy+.15,hz);
  }
}
