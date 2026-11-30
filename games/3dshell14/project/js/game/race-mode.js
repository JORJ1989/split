'use strict';
/* ===== RACE TRACK MODE ===== */
const TP=TRK.pts, TN=TRK.N, SEGL=TRK.len/TN, tLim=new Float32Array(TN);
{
  for(let i=0;i<TN;i++){                     // corner speed limit from the curvature, then a braking pass
    let k=0; for(let j=-3;j<=3;j++){const a=TP[(i+j+TN)%TN]; k+=Math.abs(wrap(TP[(i+j+1+TN)%TN].h-a.h))/a.len;}
    tLim[i]=Math.min(120,Math.sqrt(9.5/Math.max(k/7,1e-4)));
  }
  for(let pass=0;pass<3;pass++) for(let i=TN*2-1;i>=0;i--){const a=i%TN,b=(i+1)%TN; tLim[a]=Math.min(tLim[a],Math.sqrt(tLim[b]*tLim[b]+2*9*TP[a].len));}
}
const trackAt=(i,lat,fwd)=>{const p=TP[i%TN]; return [p.x-Math.cos(p.h)*lat+Math.sin(p.h)*fwd, p.z+Math.sin(p.h)*lat+Math.cos(p.h)*fwd];};
const RIVAL_COL=[0x1d4e9e,0x2a8a4f,0x8a3ad8];
function startRace(){
  if(aircraftLike(VEH[vehIdx])){$('gTitle').textContent='Only cars, bikes and trucks can race. Pick another vehicle.';return;}
  setVehicle(vehIdx); player.fuel=1;
  trk.on=true; race=null; waypoint=null; gate.visible=false; trk.fin=false; trk.t=0; trk.cd=4.2; trk.best=null; trk.prize=0;
  for(const r of trk.cars) scene.remove(r.mesh);
  trk.cars=[];
  const pool=VEH.map((v,i)=>i).filter(i=>i!==vehIdx&&!aircraftLike(VEH[i])).sort(()=>Math.random()-.5).slice(0,3);
  pool.forEach((vi,k)=>{
    const sp={...VEH[vi],ai:true}; tune(sp);
    const c=makeCar(sp,RIVAL_COL[k]); c.name=sp.name;
    c.tr={lane:[-3,3,0][k]*(1+k*.3),skill:[.96,.92,.88][k]}; trk.cars.push(c);
  });
  const slots=[[-6,10],[6,10],[-6,22],[6,22]], order=[trk.cars[0],trk.cars[1],player,trk.cars[2]];
  order.forEach((c,i)=>{
    const [x,z]=trackAt(0,slots[i][0],-slots[i][1]);
    place(c,x,z,TP[0].h);
    c.tr=Object.assign(c.tr||{},{idx:TN-1,lap:-1,lapT:0,best:null,fin:false,finT:0});
  });
  camH=player.h; camMode=1; state='play'; show();
  if(engine) engine.type=player.sp.ev?'sine':'sawtooth';
}
function exitRace(){
  trk.on=false; for(const r of trk.cars) scene.remove(r.mesh); trk.cars=[];
  place(player,spawn.x,spawn.z,spawn.h); camH=player.h;
  $('count').textContent=''; state='play'; show();
}
function trackProgress(c){
  const t=c.tr; let best=t.idx,bd=1e18;
  for(let k=-3;k<=14;k++){const i=(t.idx+k+TN)%TN,p=TP[i],d=(c.x-p.x)**2+(c.z-p.z)**2; if(d<bd){bd=d;best=i;}}
  if(bd>90*90) for(let i=0;i<TN;i++){const p=TP[i],d=(c.x-p.x)**2+(c.z-p.z)**2; if(d<bd){bd=d;best=i;}}
  const old=t.idx; t.idx=best;
  if(old>TN*.75&&best<TN*.25){
    t.lap++;
    if(t.lap>=1){
      const lt=trk.t-t.lapT; if(t.best===null||lt<t.best) t.best=lt;
      if(c===player) flash('LAP '+t.lap+'  '+fmt(lt)+(lt<=t.best?'  (best)':''),3);
    }
    t.lapT=trk.t;
    if(t.lap>=trk.laps&&!t.fin){t.fin=true; t.finT=trk.t; if(c===player) finishRace();}
  }else if(old<TN*.25&&best>TN*.75) t.lap--;
}
const trkScore=c=>c.tr.fin?1e9-c.tr.finT*1000:c.tr.lap*TN+c.tr.idx;
const racePos=()=>1+trk.cars.filter(r=>trkScore(r)>trkScore(player)).length;
function trackAI(c){
  const t=c.tr, speed=Math.hypot(c.vx,c.vz);
  const j=(t.idx+Math.max(3,Math.round((10+speed*.5)/SEGL)))%TN, p=TP[j];
  const tx=p.x-Math.cos(p.h)*t.lane, tz=p.z+Math.sin(p.h)*t.lane;
  let lim=1e9; for(let k=0,la=Math.round(speed*1.2/SEGL)+2;k<=la;k++) lim=Math.min(lim,tLim[(t.idx+k)%TN]);
  lim=Math.min(lim,c.sp.vmax)*t.skill;
  const diff=wrap(Math.atan2(tx-c.x,tz-c.z)-c.h);
  c.tr.stuck=speed<1.5?(c.tr.stuck||0)+1/60:0;
  if(c.tr.stuck>3){const [x,z]=trackAt(t.idx,0,0); place(c,x,z,TP[t.idx].h); c.tr.stuck=0;}
  return {gas:speed<lim?1:0,brake:speed>lim+3?1:0,steer:clamp(-diff*2.8,-1,1)};
}
function finishRace(){
  const pos=racePos(), prize=[500,250,120,50][pos-1]||0, t=player.tr;
  save.money=(save.money||0)+prize; persist();
  const ord=['1st','2nd','3rd','4th'][pos-1];
  $('table').innerHTML='<b>Finished '+ord+'</b> of 4<br>Race time: '+fmt(t.finT)+'<br>Best lap: '+fmt(t.best)+'<br>Laps: '+trk.laps+' &nbsp; Car: '+player.sp.name+'<br>Prize: $'+prize+'<br>Total cash: $'+Math.round(save.money);
  $('again').textContent='Race again'; $('free').textContent='Leave race';
  state='results'; show('results'); tone(1046,.6,'triangle');
}
function raceUpdate(dt){
  if(trk.cd>0){trk.cd-=dt; if(trk.cd<=0) tone(880,.4,'square',.15);} else trk.t+=dt;
  const go=trk.cd<=0;
  drive(player,state==='results'||!go?none:playerInput(),dt);
  for(const r of trk.cars) drive(r,go?trackAI(r):none,dt);
  const all=[player,...trk.cars];
  for(let i=0;i<all.length;i++) for(let j=i+1;j<all.length;j++) carHit(all[i],all[j]);
  for(const c of all) trackProgress(c);
  nearEvent=-1;
}
function drawTrackMini(){
  const m=mini; m.setTransform(1,0,0,1,0,0); m.clearRect(0,0,200,200);
  const sc=88/TRK.R, X=x=>100+(x-TRK.cx)*sc, Z=z=>100+(z-TRK.cz)*sc;
  m.lineJoin='round'; m.beginPath(); TP.forEach((p,i)=>i?m.lineTo(X(p.x),Z(p.z)):m.moveTo(X(p.x),Z(p.z))); m.closePath();
  m.strokeStyle='#8a8f98'; m.lineWidth=8; m.stroke(); m.strokeStyle='#2f3137'; m.lineWidth=5; m.stroke();
  m.fillStyle='#fff'; m.fillRect(X(TP[0].x)-4,Z(TP[0].z)-1,8,2);
  for(const r of trk.cars){m.fillStyle=colHex(RIVAL_COL[trk.cars.indexOf(r)]); m.beginPath(); m.arc(X(r.x),Z(r.z),3.5,0,7); m.fill();}
  m.fillStyle='#f22'; m.strokeStyle='#fff'; m.lineWidth=1.5; m.beginPath(); m.arc(X(player.x),Z(player.z),4.5,0,7); m.fill(); m.stroke();
}
