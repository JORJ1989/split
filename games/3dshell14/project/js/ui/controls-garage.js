'use strict';
/* ===== VIEWS ===== */
const VIEWS=[{n:'Far chase',d:28,h:12},{n:'Chase',d:10,h:4.2},{n:'Close chase',d:5.4,h:2.4},{n:'Hood',inside:1},{n:'Inside the car',inside:2}];

/* ===== INPUT / UI ===== */
const keys={};
function pauseGame(){state='pause';$('retry').style.display=(race||mis||trk.on)?'':'none';$('retry').textContent=trk.on?'Restart race':mis?'Cancel duty':'Cancel fare';$('quit').textContent=trk.on?'Leave race':'Free roam';show('pause');}
addEventListener('blur',()=>{for(const k in keys)keys[k]=false; if(state==='play') pauseGame();});
addEventListener('keyup',e=>keys[e.code]=false);
addEventListener('keydown',e=>{
  if(splashOn){if(splashT>.3)endSplash();return;}
  if(['Tab','Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code)) e.preventDefault();
  keys[e.code]=true;
  if(state==='setup'){
    if(e.code==='ArrowLeft'||e.code==='KeyA') setupPick(vehIdx-1);
    if(e.code==='ArrowRight'||e.code==='KeyD') setupPick(vehIdx+1);
    if(e.code==='Enter') setupBegin();
    return;
  }
  if(e.repeat||state==='title')return;
  if(state==='garage'){
    if(e.code==='ArrowLeft'||e.code==='KeyA') pickVeh(vehIdx-1);
    if(e.code==='ArrowRight'||e.code==='KeyD') pickVeh(vehIdx+1);
    if(e.code==='Enter') startDriving();
    if(e.code==='Escape'){state='title';show('title');}
    return;
  }
  if(e.code==='KeyM'){muted=!muted; if(master)master.gain.value=muted?0:.5;}
  if(e.code==='KeyU'){save.units=save.units==='mph'?'kph':'mph'; persist();}
  if(e.code==='Escape'){
    if(state==='play') pauseGame();
    else if(state==='pause'){state='play';show();}
    else if(state==='map') closeMap();
  }
  if(e.code==='Tab'){
    if(state==='play'&&!trk.on) openMap('play');
    else if(state==='map') closeMap();
  }
  if(state==='map'){
    if(e.code==='Equal'||e.code==='NumpadAdd')zoomMap(1.25);
    if(e.code==='Minus'||e.code==='NumpadSubtract')zoomMap(.8);
    return;
  }
  if(state!=='play')return;
  if(e.code==='KeyC'){camMode=(camMode+1)%VIEWS.length; flash('View '+(camMode+1)+' / 5: '+VIEWS[camMode].n,1.5);}
  if(e.code==='KeyF'&&!trk.on){ if(mis) endMission(false,'Duty ended.'); else if(!race) startMission(); }
  if(e.code==='KeyE'&&nearEvent>=0&&!mis){
    if(!race){ if(waiting[nearEvent]) pickUp(nearEvent); else flash('No passenger waiting here right now',2); }
    else if(nearEvent===race.di) dropOff();
  }
  if(e.code==='KeyQ'&&!trk.on){ if(isEmerg(player.sp)){player.siren=!player.siren; flash('Siren '+(player.siren?'ON':'OFF')+'  (Q)',1.5);} else flash('This vehicle has no siren',1.5); }
  if(e.code==='KeyG'&&player.fuel<=0){
    const fee=Math.min(30,save.money||0); save.money=(save.money||0)-fee; player.fuel=.2;
    flash('Roadside assistance: +20% '+(player.sp.ev?'charge':'fuel')+' for $'+fee,3);
  }
  if(e.code==='KeyR'){
    const q=nearestRoad(player.x,player.z);
    let h=Math.atan2(q.s.b.x-q.s.a.x,q.s.b.z-q.s.a.z);
    if(Math.abs(wrap(h-player.h))>Math.PI/2) h+=Math.PI;
    place(player,q.x,q.z,h);
    camH=player.h;
  }
});
function click(id,fn){$(id).onclick=()=>{$(id).blur();initAudio();fn();};}
click('resume',()=>{state='play';show();});
click('retry',()=>trk.on?startRace():endRace());
click('again',()=>trk.on?startRace():endRace());
click('quit',()=>trk.on?exitRace():endRace());
click('free',()=>trk.on?exitRace():endRace());
click('btnAbout',()=>show('about'));
click('btnDev',()=>show('devlog'));
click('btnRel',()=>show('relnotes'));
click('bkA',()=>show('title'));
click('bkD',()=>show('title'));
click('bkR',()=>show('title'));
addEventListener('resize',()=>{
  camera.aspect=innerWidth/innerHeight; camera.updateProjectionMatrix();
  splashCam.aspect=innerWidth/innerHeight; splashCam.updateProjectionMatrix();
  renderer.setSize(innerWidth,innerHeight);
});

/* ===== GARAGE ===== */
const previews=[]; let splashRef=null;
function getPreview(i){
  if(!previews[i]){const c=makeCar(VEH[i]); scene.remove(c.mesh); c.mesh.scale.setScalar(1.7); c.mesh.visible=false; previews[i]=c; if(splashRef) splashRef.add(c.mesh);}
  return previews[i];
}
const vcat=sp=>sp.mode==='boat'?'Water':sp.mode==='plane'?'Air':sp.mode==='foot'?'On foot':sp.kind==='bike'?'Motorbikes':sp.kind==='tank'?'Military':
  (sp.role==='cop'||sp.role==='amb'||sp.role==='fire')?'Emergency':(sp.role==='city'||sp.role==='school'||sp.kind==='bus')?'Buses':sp.role==='taxi'?'Taxis':
  sp.kind==='pickup'||sp.kind==='van'?'Trucks and vans':sp.kind==='suv'?'SUVs':sp.kind==='hatch'?'Hatchbacks':sp.kind==='coupe'?'Coupes and supercars':'Sedans';
const VCATS=['Hatchbacks','Sedans','Coupes and supercars','SUVs','Trucks and vans','Taxis','Emergency','Buses','Motorbikes','On foot','Water','Air','Military'];
function fillSelect(sel,onPick){
  for(const cat of VCATS){
    const g=document.createElement('optgroup'); g.label=cat;
    VEH.forEach((sp,i)=>{ if(vcat(sp)!==cat) return; const o=document.createElement('option'); o.value=i; o.textContent=sp.name; g.appendChild(o); });
    if(g.children.length) sel.appendChild(g);
  }
  sel.onchange=()=>{onPick(+sel.value); sel.blur();};
}
function trans(sp){if(aircraftLike(sp)) return sp.mode==='foot'?'walking':sp.mode==='boat'?'outboard motor':'turboprop'; return sp.ev?'single-speed electric':sp.gears+'-speed automatic';}
function pickVeh(i){
  vehIdx=(i+VEH.length)%VEH.length;
  const sp=VEH[vehIdx];
  previews.forEach((c,k)=>{if(c) c.mesh.visible=false;}); getPreview(vehIdx).mesh.visible=true;
  $('gstats').innerHTML='<b>'+sp.name+'</b><br>'+(aircraftLike(sp)||sp.top<62?'':'0-60 mph: '+sp.zero60.toFixed(1)+' s &nbsp; ')+'Top speed: '+sp.top+' mph / '+Math.round(sp.top*1.609)+' km/h<br>'
    +trans(sp)+' &nbsp; '+(aircraftLike(sp)?'':sp.ev?'Battery '+sp.tank+' kWh':'Tank '+sp.tank+' gal &nbsp; '+sp.mpg+' mpg')+(aircraftLike(sp)?'':' &nbsp; ')+sp.mass+' kg';
  $('gsel').value=vehIdx; $('gcount').textContent=(vehIdx+1)+' / '+VEH.length;
}
fillSelect($('gsel'),i=>pickVeh(i));
let gMode='free'; const LAPS=[1,3,5,10];
function openGarage(mode){
  gMode=mode; state='garage'; race=null; show('garage'); pickVeh(vehIdx);
  $('gTitle').textContent=mode==='race'?'CHOOSE YOUR RACE CAR':'CHOOSE YOUR RIDE';
  $('gGo').textContent=mode==='race'?'START RACE':'START DRIVING';
  $('gLaps').style.display=mode==='race'?'':'none'; $('gLaps').textContent='Laps: '+trk.laps;
}
function startDriving(){
  if(gMode==='race'){startRace();return;}
  trk.on=false;
  setVehicle(vehIdx);
  const bs=player.sp.mode==='boat'?{x:clamp(spawn.x,-3000,-60),z:2200,h:0}:spawn;
  place(player,bs.x,bs.z,bs.h); camH=player.h;
  mis=null; fireGroup.visible=false; if(suspect) suspect.mesh.visible=false;
  gate.visible=false; state='play'; show(); initAudio();
  if(engine) engine.type=player.sp.ev?'sine':'sawtooth';
}
click('go',()=>openGarage('free'));
click('btnRace',()=>openGarage('race'));
click('chg',()=>openGarage(trk.on?'race':'free'));
click('gLaps',()=>{trk.laps=LAPS[(LAPS.indexOf(trk.laps)+1)%LAPS.length]; save.laps=trk.laps; $('gLaps').textContent='Laps: '+trk.laps;});
click('gPrev',()=>pickVeh(vehIdx-1));
click('gNext',()=>pickVeh(vehIdx+1));
click('gGo',startDriving);
click('gBack',()=>{state='title';show('title');});
