'use strict';
/* ===== MAIN LOOP ===== */
const none={gas:0,brake:0,steer:0};
function playerInput(){
  const k=(a,b)=>keys[a]||keys[b]?1:0;
  return {gas:k('KeyW','ArrowUp'),brake:k('KeyS','ArrowDown'),
    steer:k('KeyD','ArrowRight')-k('KeyA','ArrowLeft'),hand:keys.Space};
}
function update(dt){
  if(trk.on){raceUpdate(dt);return;}
  drive(player,state==='results'?none:playerInput(),dt);
  botThink(dt); drive(tesla,botInput(dt),dt); carHit(player,tesla);
  for(let i=0;i<EVENTS.length;i++) if(!waiting[i]){respawn[i]-=dt; if(respawn[i]<=0) waiting[i]=true;}
  missionUpdate(dt); npcUpdate(dt);
  if(race){
    race.t+=dt;
    race.dist+=Math.hypot(player.x-race.last.x,player.z-race.last.z);
    race.last={x:player.x,z:player.z};
  }
  gems.forEach((g,i)=>{
    if(g.visible&&Math.hypot(g.position.x-player.x,g.position.z-player.z)<5){
      g.visible=false; save.gems.push(i); save.score+=500; save.money=(save.money||0)+25; persist();
      flash('GEM '+save.gems.length+' / '+gems.length+'  +$25'); tone(1320,.3,'sine');
    }
  });
  nearEvent=EVENTS.findIndex(e=>Math.hypot(e.start.x-player.x,e.start.z-player.z)<12);
  refuel(dt);
}
const _v=new THREE.Vector3(), _w=new THREE.Vector3();
function poseCar(c){
  if(c.prop) c.prop.rotation.z=performance.now()/1000*(20+c.throttle*60);
  if(c.lights&&c.lights.length){const on=((performance.now()/300)|0)%2, em=isEmerg(c.sp)&&!c.siren; for(const l of c.lights) l.m.material.color.setHex(!em&&on===l.phase?l.a:l.b);}
  if(c.lamps){c.lamps.brake.color.setHex(c.braking?0xff2418:0x5a0808); c.lamps.rev.color.setHex(c.rev?0xffffff:0x555555);}
  c.mesh.position.set(c.x,c.y,c.z);
  if(c.sp.mode==='plane') c.mesh.rotation.set(-c.pitch,c.h,c.roll,'YXZ'); else
  c.mesh.rotation.set(c.air?clamp(-c.vy*.015,-.3,.3):-Math.atan2(rampHeight(c.x+Math.sin(c.h),c.z+Math.cos(c.h))-c.y,1)*(c.y>.1?.8:0),c.h,0,'YXZ');
}
function visuals(dt){
  const t=performance.now()/1000;
  poseCar(player); poseCar(tesla); for(const r of trk.cars) poseCar(r);
  gems.forEach(g=>g.rotation.y=t*2);
  missionVisuals(t);
  people.forEach((p,i)=>p.visible=!race&&!mis&&waiting[i]);
  beacons.forEach((b,i)=>b.visible=!race&&!mis&&waiting[i]);
  const tg=race?race.dest:misStop();
  gate.visible=!!tg&&!(mis&&mis.role==='cop'); destBeam.visible=!!tg;
  if(tg){gate.position.set(tg.x,6,tg.z); destBeam.position.set(tg.x,80,tg.z);}
  const speed=Math.hypot(player.vx,player.vz), V=VIEWS[camMode];
  camH+=wrap(player.h-camH)*(1-Math.exp(-6*dt));
  player.body.visible=V.inside!==2; player.cock.visible=V.inside===2;
  if(V.inside){
    player.mesh.updateMatrixWorld();
    const e=V.inside===2?player.eye:player.hoodPos;
    _v.set(e[0],e[1],e[2]); player.mesh.localToWorld(_v); camera.position.copy(_v);
    _w.set(e[0],e[1]-.05,e[2]+30); player.mesh.localToWorld(_w); camera.lookAt(_w);
    camera.near=.25;
  }else{
    camera.near=1;
    const fx=Math.sin(camH),fz=Math.cos(camH);
    let d=V.d;
    for(let s=1;s<=20;s++){
      const q=V.d*s/20;
      if(solidAt(player.x-fx*q,player.z-fz*q)){d=V.d*(s-1)/20;break;}
    }
    camera.position.set(player.x-fx*d,player.y+V.h*Math.max(.35,d/V.d)+ (V.d-d)*.3,player.z-fz*d);
    camera.lookAt(player.x+fx*7,player.y+1.4,player.z+fz*7);
  }
  const fov=(V.inside?75:65)+clamp(speed/(player.sp.vmax||60),0,1)*14;
  camera.fov+=(fov-camera.fov)*(1-Math.exp(-5*dt));
  camera.updateProjectionMatrix();
  sky.position.copy(camera.position);
  sun.position.set(player.x+80,140,player.z+50);
  sun.target.position.set(player.x,0,player.z);
  cullMeshes();

  if(ac){
    const on=state==='play'||state==='results', now=ac.currentTime, sp=player.sp;
    const fr=player.rpm/sp.red;
    engine.frequency.setTargetAtTime(sp.ev?90+speed*7:38+fr*150,now,.05);
    engineGain.gain.setTargetAtTime(on&&player.fuel>0?(sp.ev?.07:.05+.08*player.thr):0,now,.05);
    skidGain.gain.setTargetAtTime(on&&player.drift?.18:0,now,.05);
    if(sirenOsc){
      const t=performance.now()/1000, role=sp.role;
      const f=role==='cop'?(Math.floor(t*3.2)%2?980:700)+Math.sin(t*40)*0:650+(.5+.5*Math.sin(t*(role==='fire'?1.6:2.4)))*500;
      sirenOsc.frequency.setTargetAtTime(f,now,.03);
      sirenGain.gain.setTargetAtTime(on&&player.siren&&isEmerg(sp)?.07:0,now,.04);
    }
  }
  drawDash();
  let info='Gems '+save.gems.length+'/'+gems.length+'   Birds '+save.birds.length+'/'+BIRDS.length+'   Plants '+save.plants.length+'/'+PLANTS.length
    +'\nRides '+(save.rides||0)+'   Earnings $'+Math.round(save.money||0)
    +'\nTesla robotaxi: '+bot.rides+' rides, $'+bot.earn;
  if(trk.on) info='LAP '+Math.min(Math.max(player.tr.lap+1,1),trk.laps)+' / '+trk.laps+'     POSITION '+racePos()+' / 4\nRace time '+fmt(trk.t)+'\nBest lap '+(player.tr.best===null?'--':fmt(player.tr.best));
  else if(mis) info=missionInfo();
  else if(race) info='Fare to '+race.name+'\nDistance '+Math.round(race.dist)+' m\nTime '+fmt(race.t)+'\nCash $'+Math.round(save.money||0);
  if(isEmerg(player.sp)&&!trk.on) info+='\nSiren '+(player.siren?'ON':'OFF')+'  (Q)';
  else if(player.sp.role&&!mis&&!trk.on) info+='\nPress F to start a duty';
  $('info').textContent=info;
  msgT-=dt;
  if(trk.on){ if(msgT<=0) $('msg').textContent=''; }
  else if(nearEvent>=0&&state==='play'&&!mis){
    $('msg').textContent=!race?(waiting[nearEvent]?'Press E to pick up passenger at '+EVENTS[nearEvent].name:'No passenger waiting here right now'):
      nearEvent===race.di?'Press E to drop off passenger':'';
  }else if(msgT<=0) $('msg').textContent='';
  if(mis&&state==='play'&&mis.role!=='cop'){const st=misStop(); if(st&&mis.hp>0) $('msg').textContent=(st.fire?'Spraying water ':'Stay stopped ')+Math.round(mis.hp/st.hold*100)+'%'; else if(st&&Math.hypot(st.x-player.x,st.z-player.z)<st.r+30) {$('msg').textContent='Stop here to '+(st.fire?'put out the fire':'complete this stop'); msgT=.2;}}
  trk.on?drawTrackMini():drawMini();
  $('count').textContent=trk.on?(trk.cd>3?'GET READY':trk.cd>0?String(Math.ceil(trk.cd)):trk.t<1.2?'GO!':''):'';
}
function previewFrame(dt){
  splashT+=dt;
  const p=getPreview(vehIdx); p.mesh.rotation.y+=dt*.7;
  splashCam.position.set(Math.sin(splashT*.25)*3,3.2,15); splashCam.lookAt(0,1,0);
}
{
  const q=nearestRoad(0,700);
  const h=Math.atan2(q.s.b.x-q.s.a.x,q.s.b.z-q.s.a.z);
  place(player,q.x,q.z,h); camH=h;
}
$('loading').style.display='none';
let last=performance.now(), saveT=0;
renderer.setAnimationLoop(now=>{
  const dt=clamp((now-last)/1000,0,.05); last=now;
  const inGame=!splashOn&&(state==='play'||state==='pause'||state==='results');
  for(const id of ['info','msg','count','dash','mini']) $(id).classList.toggle('hud-off',!inGame);
  if(splashOn){
    splashFrame(dt||.016);
    renderer.render(splashScene,splashCam);
    return;
  }
  if(state==='setup'&&now-smapT>250){smapT=now; drawSetupMap();}
  if(state==='garage'||state==='setup'){
    previewFrame(dt||.016);
    splashCarObj.mesh.visible=false;
    renderer.render(splashScene,splashCam);
    return;
  }
  if(state==='play'||state==='results'){
    const steps=Math.max(1,Math.ceil(dt*90*(player.sp.vmax>70?1.5:1)));
    if(dt>0) for(let i=0;i<steps;i++) update(dt/steps);
    updateBirds(dt); spotPlants(dt);
    saveT+=dt;
    if(saveT>5){saveT=0;persist();}
  }
  splashCarObj.mesh.visible=true;
  visuals(dt||.016);
  renderer.render(scene,camera);
});
