/** Small living things and loose particles: birds, strays, litter and leaves, footprints, steam, splashes, drips, sparks, exhaust, breath. */
import * as THREE from 'three';
import {RNG,clamp} from './core.js';
import {collide} from './citygen.js';

/** A pool of soft particles. emit() recycles the oldest. */
class Puffs{
  constructor(W,n,color,size,opacity,add,grav=0){
    this.n=n;this.P=new Float32Array(n*3).fill(-99);this.V=new Float32Array(n*3);this.life=new Float32Array(n);this.k=0;this.grav=grav;
    this.geo=new THREE.BufferGeometry();this.geo.setAttribute('position',new THREE.BufferAttribute(this.P,3));
    this.mat=new THREE.PointsMaterial({map:W.glowTex,color,size,transparent:true,opacity,depthWrite:false,blending:add?THREE.AdditiveBlending:THREE.NormalBlending});
    this.pts=new THREE.Points(this.geo,this.mat);this.pts.frustumCulled=false;W.scene.add(this.pts);
  }
  emit(x,y,z,vx,vy,vz,life){const i=this.k=(this.k+1)%this.n;this.P[i*3]=x;this.P[i*3+1]=y;this.P[i*3+2]=z;this.V[i*3]=vx;this.V[i*3+1]=vy;this.V[i*3+2]=vz;this.life[i]=life;}
  update(dt){const P=this.P,V=this.V;for(let i=0;i<this.n;i++){if(this.life[i]<=0)continue;this.life[i]-=dt;if(this.life[i]<=0){P[i*3+1]=-99;continue;}V[i*3+1]-=this.grav*dt;P[i*3]+=V[i*3]*dt;P[i*3+1]+=V[i*3+1]*dt;P[i*3+2]+=V[i*3+2]*dt;}this.geo.attributes.position.needsUpdate=true;}
}

export class Life{
  constructor(W){
    this.W=W;const S=o=>new THREE.MeshStandardMaterial(o),R=this.R=new RNG(W.city.seed^0x51f15e),UB=new THREE.BoxGeometry(1,1,1);this.t=0;
    this.steam=new Puffs(W,90,0xffffff,1.1,.16,false);this.smoke=new Puffs(W,50,0x8a8a8a,1.3,.22,false);this.spark=new Puffs(W,40,0xffa040,.18,.9,true,3);
    this.splash=new Puffs(W,140,0xcfe4f4,.14,.6,false,9);this.drip=new Puffs(W,60,0xbfdcf0,.1,.8,false,9);this.spray=new Puffs(W,80,0xd8dde2,.7,.14,false);this.breath=new Puffs(W,12,0xffffff,.5,.2,false);
    // pigeons
    this.birds=[];this.birdM=W.inst(new THREE.BoxGeometry(.16,.13,.3),S({color:0x7a8088,roughness:.9}),18,false);this.flock={x:0,z:0,state:'none',t:0,scan:0};
    for(let i=0;i<18;i++)this.birds.push({a:R.next()*6.28,r:R.range(.4,2.2),ph:R.next()*6,out:R.next()*6.28});
    // gulls over the river
    this.gullM=W.inst(new THREE.BoxGeometry(.9,.06,.22),S({color:0xf0f0f0,roughness:.8}),8,false);this.gulls=[];for(let i=0;i<8;i++)this.gulls.push({a:R.next()*6.28,r:R.range(18,46),y:R.range(16,30),sp:R.range(.15,.3)*(R.chance(.5)?1:-1)});
    // strays: two cats and a dog
    this.strays=[];for(let i=0;i<3;i++){const dog=i===2,g=new THREE.Group(),m=S({color:dog?0x8a6a4a:[0x2a2a2a,0xc88a4a][i],roughness:.9}),bx=(w,h,d,x,y,z)=>{const k=new THREE.Mesh(UB,m);k.scale.set(w,h,d);k.position.set(x,y,z);k.castShadow=true;g.add(k);return k;};
      const s=dog?1.5:1;bx(.16*s,.16*s,.42*s,0,.24*s,0);bx(.15*s,.15*s,.16*s,0,.34*s,.26*s);const tail=bx(.04*s,.04*s,.26*s,0,.34*s,-.3*s);for(const [x,z] of [[-.06,.14],[.06,.14],[-.06,-.14],[.06,-.14]])bx(.045*s,.18*s,.045*s,x*s,.09*s,z*s);
      bx(.04*s,.07*s,.03*s,-.05*s,.44*s,.24*s);bx(.04*s,.07*s,.03*s,.05*s,.44*s,.24*s);W.scene.add(g);this.strays.push({g,tail,dog,x:0,z:0,tx:0,tz:0,wait:0,placed:false,ry:0});}
    // litter and leaves blowing about
    const lg=new THREE.PlaneGeometry(.28,.28);lg.rotateX(-Math.PI/2);this.litN=70;this.lit=[];this.litM=W.inst(lg,new THREE.MeshStandardMaterial({color:0xffffff,roughness:1,side:THREE.DoubleSide}),this.litN,false);
    const col=new THREE.Color();for(let i=0;i<this.litN;i++){this.lit.push({x:R.range(-30,30),z:R.range(-30,30),y:.04,r:R.next()*6,leaf:i<40});col.setHex(i<40?[0xc0702a,0xd8a030,0x9a4a22][i%3]:[0xe8e4d8,0xc8c8c8,0x8ab0d0,0xd8c890][i%4]);this.litM.setColorAt(i,col);}
    this.litM.instanceColor.needsUpdate=true;
    // footprints in snow
    const fg=new THREE.PlaneGeometry(.16,.3);fg.rotateX(-Math.PI/2);this.fpN=44;this.fp=[];this.fpK=0;this.fpLast=null;this.fpSide=1;
    this.fpM=W.inst(fg,new THREE.MeshBasicMaterial({color:0x8a94a0,transparent:true,opacity:.55,depthWrite:false}),this.fpN,false);this.fpM.renderOrder=2;for(let i=0;i<this.fpN;i++){this.fp.push({age:99});W.put(this.fpM,i,0,-50,0,0,0,0,0);}
  }
  update(dt,env,cam,f){
    const W=this.W,R=Math.random,t=this.t+=dt,w=env.weather,rain=W.cur.rain,temp=env.temp===undefined?12:env.temp,hr=env.hour,night=W.nightF,c=W.city;
    const windy=w==='wind'?1:w==='heavyrain'?.6:.12,wx=Math.cos(1.1)*windy,wz=Math.sin(1.1)*windy;
    // steam from grates (more in the cold), smoke and sparks from the campfire
    if(W.grates&&R()<dt*14){let n=0;for(const g of W.grates){if((g.x-f.x)**2+(g.z-f.z)**2>70*70)continue;if(R()<.5)this.steam.emit(g.x+(R()-.5)*.6,.1,g.z+(R()-.5)*.6,wx*.6,.7+R()*.5,wz*.6,2.4+(temp<8?1.5:0));if(++n>5)break;}}
    if((hr>=17||hr<2)&&(c.fire.x-f.x)**2+(c.fire.z-f.z)**2<90*90){if(R()<dt*9)this.smoke.emit(c.fire.x+(R()-.5)*.3,1,c.fire.z+(R()-.5)*.3,wx*.8,1+R()*.6,wz*.8,3.5);if(R()<dt*7)this.spark.emit(c.fire.x+(R()-.5)*.4,.7,c.fire.z+(R()-.5)*.4,(R()-.5)*1.2,2+R()*2,(R()-.5)*1.2,1.1);}
    // rain splashes round you, drips off the nearest awnings
    if(rain>.05){const n=Math.floor(rain*90*dt+R());for(let i=0;i<n;i++){const a=R()*6.28,r=1+R()*15;this.splash.emit(f.x+Math.cos(a)*r,.05,f.z+Math.sin(a)*r,(R()-.5)*.8,1.4+R(),(R()-.5)*.8,.32);}}
    if((rain>.05||W.cur.wet>.3)&&W.awnShops&&R()<dt*30){const b=W.awnShops[Math.floor(R()*W.awnShops.length)];if(b){const D=b.door;if((D.x-f.x)**2+(D.z-f.z)**2<45*45){const o=(R()-.5)*3;this.drip.emit(D.x+D.nx*1.1-D.nz*o,3,D.z+D.nz*1.1+D.nx*o,0,0,0,.8);}}}
    // exhaust in the cold, tyre spray in the wet
    for(const o of W.cars){if(!o.on||o.x===undefined||(o.x-f.x)**2+(o.z-f.z)**2>55*55)continue;
      if(temp<9&&R()<dt*5)this.steam.emit(o.x-o.fx*2.2,.4,o.z-o.fz*2.2,-o.fx*.5,.4,-o.fz*.5,1.3);
      if(W.cur.wet>.3&&!o.stop&&R()<dt*14)this.spray.emit(o.x-o.fx*1.6+(R()-.5)*1.4,.25,o.z-o.fz*1.6+(R()-.5)*1.4,-o.fx*2,.9,-o.fz*2,.7);}
    // your breath in the cold
    if(env.me&&temp<5&&!env.me.inside){this.bt=(this.bt||0)-dt;if(this.bt<=0){this.bt=2.6;for(let i=0;i<3;i++)this.breath.emit(env.me.x+Math.sin(env.me.h)*.3,1.6,env.me.z+Math.cos(env.me.h)*.3,Math.sin(env.me.h)*.5+(R()-.5)*.1,.15,Math.cos(env.me.h)*.5+(R()-.5)*.1,1.3);}}
    for(const p of [this.steam,this.smoke,this.spark,this.splash,this.drip,this.spray,this.breath])p.update(dt);
    this.pigeons(dt,f,hr);this.gullsUp(dt,f);this.straysUp(dt,f);this.litter(dt,f,env,wx,wz);this.prints(dt,env);
  }
  /** Pigeons gather at the nearest bench and scatter when you walk through them. */
  pigeons(dt,f,hr){
    const W=this.W,F=this.flock,day=hr>=6&&hr<20;F.scan-=dt;
    if(F.scan<=0&&F.state!=='fly'){F.scan=2.5;let b=null,bd=75*75;for(const q of W.city.benches){const d=(q.x-f.x)**2+(q.z-f.z)**2;if(d<bd&&d>36&&!(q===F.last)){bd=d;b=q;}}
      if(b&&(F.state==='none'||(F.x-f.x)**2+(F.z-f.z)**2>90*90)){F.x=b.x+2;F.z=b.z+1.5;F.state='ground';F.bench=b;}}
    if(F.state==='ground'&&(F.x-f.x)**2+(F.z-f.z)**2<3.4*3.4){F.state='fly';F.t=0;F.last=F.bench;}
    if(F.state==='fly'){F.t+=dt;if(F.t>5){F.state='none';F.scan=0;}}
    this.birds.forEach((b,i)=>{if(F.state==='none'||!day){W.put(this.birdM,i,0,-50,0,0,0,0,0);return;}
      if(F.state==='ground'){const hop=Math.abs(Math.sin(this.t*3+b.ph))*.05,a=b.a+Math.sin(this.t*.3+b.ph)*.6;W.put2(this.birdM,i,F.x+Math.cos(a)*b.r,.08+hop,F.z+Math.sin(a)*b.r,b.ph+this.t*.4,Math.sin(this.t*5+b.ph)>.6?.5:0);}
      else{const k=F.t,r=b.r+k*4.5;W.put2(this.birdM,i,F.x+Math.cos(b.out)*r,.1+k*2.2+Math.sin(k*18+b.ph)*.12,F.z+Math.sin(b.out)*r,-b.out+1.57,-.3,1+.8*Math.abs(Math.sin(k*20+b.ph)),1,1);}});
    this.birdM.instanceMatrix.needsUpdate=true;
  }
  gullsUp(dt,f){const W=this.W;if(!W.city.map.barrier.water){if(!this.gullsHid){this.gullsHid=true;for(let i=0;i<8;i++)W.put(this.gullM,i,0,-50,0,0,0,0,0);this.gullM.instanceMatrix.needsUpdate=true;}return;}const GA=W.city.gullAt,rz=GA?GA.z:(W.city.river.z0+W.city.river.z1)/2,cx=GA?GA.x+clamp(f.x-GA.x,-250,250):clamp(f.x,-900,900);
    this.gulls.forEach((g,i)=>{g.a+=g.sp*dt;W.put2(this.gullM,i,cx+Math.cos(g.a)*g.r,g.y+Math.sin(this.t+i)*1.2,rz+Math.sin(g.a)*g.r*.6,-g.a+(g.sp>0?0:Math.PI),0,1,1+.9*Math.abs(Math.sin(this.t*4+i)),1);});this.gullM.instanceMatrix.needsUpdate=true;}
  /** Strays keep their distance; the dog comes closer and wags. */
  straysUp(dt,f){
    const W=this.W,R=Math.random;
    for(const s of this.strays){
      const d=Math.hypot(s.x-f.x,s.z-f.z);
      if(!s.placed||d>80){const a=R()*6.28;s.x=f.x+Math.cos(a)*30;s.z=f.z+Math.sin(a)*30;s.tx=s.x;s.tz=s.z;s.placed=true;s.wait=0;}
      s.wait-=dt;const keep=s.dog?3:6;
      if(d<keep&&!s.dog){const a=Math.atan2(s.z-f.z,s.x-f.x);s.tx=s.x+Math.cos(a)*8;s.tz=s.z+Math.sin(a)*8;s.wait=2;}
      else if(s.wait<=0){const a=R()*6.28,r=s.dog?R()*6+3:R()*14+6;s.tx=f.x+Math.cos(a)*r;s.tz=f.z+Math.sin(a)*r;s.wait=3+R()*5;}
      const dx=s.tx-s.x,dz=s.tz-s.z,l=Math.hypot(dx,dz),sp=(d<keep&&!s.dog?4.5:1.6);let mv=false;
      if(l>.4){const p={x:s.x+dx/l*sp*dt,z:s.z+dz/l*sp*dt};collide(W.city,p,.3);s.x=p.x;s.z=p.z;s.ry=Math.atan2(dx,dz);mv=true;}
      s.g.position.set(s.x,mv?Math.abs(Math.sin(this.t*12))*.04:0,s.z);s.g.rotation.y=s.ry;s.tail.rotation.y=s.dog&&d<6?Math.sin(this.t*14)*.7:Math.sin(this.t*2)*.2;
    }
  }
  /** Litter all year, fallen leaves in autumn: they lie still until the wind picks up. */
  litter(dt,f,env,wx,wz){
    const W=this.W,autumn=env.season===0,gust=Math.max(0,Math.sin(this.t*.7))*1;
    this.lit.forEach((p,i)=>{if(p.leaf&&!autumn){W.put(this.litM,i,0,-50,0,0,0,0,0);return;}
      const k=(Math.hypot(wx,wz)>.3?1:gust*.15)*(.6+((i*13)%10)/10);p.x+=wx*6*k*dt;p.z+=wz*6*k*dt;p.r+=k*4*dt;p.y=.05+(k>.5?Math.abs(Math.sin(this.t*3+i))*.5*k:0);
      if(p.x>32)p.x-=64;if(p.x<-32)p.x+=64;if(p.z>32)p.z-=64;if(p.z<-32)p.z+=64;
      W.put2(this.litM,i,Math.round(f.x/64)*64+p.x,p.y,Math.round(f.z/64)*64+p.z,p.r,p.y>.1?p.r:0);});
    this.litM.instanceMatrix.needsUpdate=true;
  }
  /** Footprints appear behind you in snow and fill back in. */
  prints(dt,env){
    const W=this.W,me=env.me;this.fpM.visible=W.snow>.2;if(!this.fpM.visible||!me||me.inside)return;
    if(!this.fpLast||Math.hypot(me.x-this.fpLast.x,me.z-this.fpLast.z)>.62){this.fpLast={x:me.x,z:me.z};this.fpSide=-this.fpSide;const i=this.fpK=(this.fpK+1)%this.fpN;this.fp[i]={x:me.x+Math.cos(me.h)*.12*this.fpSide,z:me.z-Math.sin(me.h)*.12*this.fpSide,h:me.h,age:0};}
    const fill=W.cur.snowf>.5?22:70;this.fp.forEach((p,i)=>{if(p.age>=99)return;p.age+=dt;const s=clamp(1-p.age/fill,0,1);if(s<=0){p.age=99;W.put(this.fpM,i,0,-50,0,0,0,0,0);}else W.put(this.fpM,i,p.x,.03,p.z,p.h,s,1,s);});
    this.fpM.instanceMatrix.needsUpdate=true;
  }
}

/** Floating icons above things you can use nearby. One pool, moved between the street and whatever room you are in. */
const MARK={door:'🚪',talk:'💬',search:'🔍',sit:'🪑',bus:'🚌',sleep:'💤',water:'💧',fire:'🔥',hand:'✋'};
const MARK_OF={door:'door',bdoor:'door',exit:'door',npc:'talk',talk:'talk',bark:'talk',tea:'talk',cont:'search',search:'search',bench:'sit',seat:'sit',stop:'bus',sched:'bus',spot:'sleep',sleep:'sleep',bunk:'sleep',fountain:'water',water:'water',wash:'water',fire:'fire'};
export class Markers{
  constructor(){
    this.mats={};for(const k in MARK){const cv=document.createElement('canvas');cv.width=cv.height=64;const g=cv.getContext('2d');g.fillStyle='rgba(20,19,17,.78)';g.beginPath();g.arc(32,32,29,0,7);g.fill();g.strokeStyle='rgba(236,230,216,.8)';g.lineWidth=3;g.stroke();g.font='34px system-ui,sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(MARK[k],32,35);
      const t=new THREE.CanvasTexture(cv);t.colorSpace=THREE.SRGBColorSpace;this.mats[k]=new THREE.SpriteMaterial({map:t,transparent:true,depthTest:false,opacity:.9});}
    this.sp=[];for(let i=0;i<8;i++){const s=new THREE.Sprite(this.mats.hand);s.scale.set(.5,.5,1);s.visible=false;s.renderOrder=9;this.sp.push(s);}this.t=0;
  }
  /** list: [{x,z,type,y?}] nearest first. scene: where to draw them. */
  show(scene,list,dt){this.t+=dt;this.sp.forEach((s,i)=>{const it=list[i];if(!it){s.visible=false;return;}if(s.parent!==scene){if(s.parent)s.parent.remove(s);scene.add(s);}
    s.material=this.mats[MARK_OF[it.type]||'hand'];s.position.set(it.x,(it.y||2.35)+Math.sin(this.t*2.2+i)*.07,it.z);s.visible=true;});}
}
