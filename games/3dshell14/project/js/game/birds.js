'use strict';
/* ===== BIRDS: 50 real species, shown in the quarter where they live ===== */
const BQ=[[],[],[],[]]; BIRDS.forEach((b,i)=>BQ[b[1]].push(i));
const NB=34, flock=[];
function newBirdMesh(){
  const g=new THREE.Group(), bm=mat(0x888888), am=mat(0x444444);
  const part=(m,w,h,d,x,y,z,p=g)=>{const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m); o.position.set(x,y,z); p.add(o); return o;};
  part(bm,.3,.28,.62,0,0,0); part(am,.2,.2,.22,0,.1,.38); part(mat(0xe8a02a),.07,.06,.14,0,.08,.55); part(am,.2,.05,.34,0,0,-.46);
  const wl=new THREE.Group(), wr=new THREE.Group(); g.add(wl,wr);
  part(bm,.75,.04,.26,.4,0,0,wl); part(bm,.75,.04,.26,-.4,0,0,wr);
  g.userData={bm,am,wl,wr}; scene.add(g); return g;
}
function pickBird(x,z){const l=BQ[quadOf(x,z)]; return l[Math.floor(Math.random()*l.length)];}
function spawnBird(b,near){
  const a=Math.random()*TAU, d=60+Math.random()*190;
  b.x=player.x+Math.cos(a)*d; b.z=player.z+Math.sin(a)*d;
  b.x=clamp(b.x,-LAND+40,LAND-40); b.z=clamp(b.z,-LAND+40,(b.x<0?WATER_Z:LAND)-40);
  b.sp=pickBird(b.x,b.z); const s=BIRDS[b.sp], u=b.mesh.userData;
  u.bm.color.setHex(s[3]); u.am.color.setHex(s[4]); b.mesh.scale.setScalar(s[2]*1.15);
  b.mode=s[5]; b.h=Math.random()*TAU; b.t=Math.random()*10; b.fl=0;
  b.cx=b.x; b.cz=b.z; b.r=25+Math.random()*40; b.dir=Math.random()<.5?1:-1;
  b.alt=b.mode==='soar'?24+Math.random()*24:b.mode==='walk'?.3:7+Math.random()*12;
  b.y=b.alt;
}
for(let i=0;i<NB;i++){const b={mesh:newBirdMesh()}; spawnBird(b); flock.push(b);}
function updateBirds(dt){
  for(const b of flock){
    const dx=b.x-player.x, dz=b.z-player.z, d2=dx*dx+dz*dz;
    if(d2>260*260){spawnBird(b); continue;}
    b.t+=dt; const s=BIRDS[b.sp], u=b.mesh.userData; let mode=b.mode;
    if(mode==='walk'&&b.fl<=0&&d2<18*18&&Math.hypot(player.vx,player.vz)>6) b.fl=7;     // flushed by a passing car
    if(b.fl>0){b.fl-=dt; mode='fly';}
    let sp=0;
    if(mode==='soar'){
      const a=Math.atan2(b.z-b.cz,b.x-b.cx)+b.dir*dt*10/b.r;
      b.x=b.cx+Math.cos(a)*b.r; b.z=b.cz+Math.sin(a)*b.r; b.h=Math.atan2(-b.dir*Math.sin(a),b.dir*Math.cos(a)); sp=10;
      b.y=b.alt+Math.sin(b.t*.4)*2; const f=Math.sin(b.t*1.5)>.8?Math.sin(b.t*10)*.5:0; u.wl.rotation.z=f; u.wr.rotation.z=-f;
    }else if(mode==='fly'){
      b.h+=Math.sin(b.t*.7+b.sp)*dt*.9; sp=9+s[2]*2;
      b.x+=Math.sin(b.h)*sp*dt; b.z+=Math.cos(b.h)*sp*dt; b.y=(b.fl>0?10:b.alt)+Math.sin(b.t*1.3)*1.5;
      const f=Math.sin(b.t*(26-s[2]*5))*.9; u.wl.rotation.z=f; u.wr.rotation.z=-f;
    }else{
      sp=1.4; b.h+=Math.sin(b.t*.9+b.sp)*dt*.7; b.x+=Math.sin(b.h)*sp*dt; b.z+=Math.cos(b.h)*sp*dt; b.y=.3*s[2];
      u.wl.rotation.z=.9; u.wr.rotation.z=-.9;
    }
    b.mesh.position.set(b.x,b.y,b.z); b.mesh.rotation.y=b.h;
    if(d2<35*35&&!save.birds.includes(b.sp)){save.birds.push(b.sp); flash('New bird: '+s[0]+'  ('+save.birds.length+'/'+BIRDS.length+')',3); tone(880,.2,'sine',.1);}
  }
}
let plantT=0;
function spotPlants(dt){
  plantT-=dt; if(plantT>0) return; plantT=.4;
  const i=Math.floor(player.x/CELL), j=Math.floor(player.z/CELL);
  for(let a=i-1;a<=i+1;a++) for(let b=j-1;b<=j+1;b++) for(const p of plantGrid.get(ck(a,b))||[])
    if(Math.abs(p[0]-player.x)<14&&Math.abs(p[1]-player.z)<14&&!save.plants.includes(p[2])){
      save.plants.push(p[2]); flash('New plant: '+PLANTS[p[2]][0]+'  ('+save.plants.length+'/'+PLANTS.length+')',3); tone(700,.15,'sine',.08);
    }
}
