'use strict';
/* ===== RIDESHARE LOGIC ===== */
function show(id){for(const s of ['title','pause','results','map','about','devlog','relnotes','garage','setup']) $(s).style.display=s===id?'flex':'none';}
const fmt=t=>Math.floor(t/60)+':'+(t%60).toFixed(2).padStart(5,'0');
function pickUp(i){
  const dest=EVENTS[(i+1+Math.floor(rnd()*(EVENTS.length-1)))%EVENTS.length];
  const pn=nearNode(player.x,player.z);
  const path=route(pn.i,dest.start.i);
  claimPassenger(i);
  race={di:EVENTS.indexOf(dest),name:dest.name,dest:dest.start,t:0,dist:0,last:{x:player.x,z:player.z},
    path,len:pathLen(path)+Math.hypot(player.x-pn.x,player.z-pn.z)};
  state='play'; flash('Passenger picked up. Take them to '+dest.name+'.',3);
  tone(660,.2,'sine');
}
function endRace(){if(mis){endMission(false,'Duty ended.');} race=null; gate.visible=false; state='play'; show();}
function dropOff(){
  const pay=Math.round(25+race.len*.06);
  const par=race.len/38;
  const tip=Math.round(pay*.5*clamp(1.6-race.t/par,0,1));
  const total=pay+tip;
  save.money=(save.money||0)+total; save.rides=(save.rides||0)+1;
  persist();
  $('table').innerHTML='Dropped off at '+race.name+'<br>Distance: '+Math.round(race.dist)+' m<br>Time: '+fmt(race.t)
    +'<br>Fare: $'+pay+'<br>Tip: $'+tip+'<br><b>Total: $'+total+'</b><br>Total earnings: $'+Math.round(save.money);
  race=null; gate.visible=false; state='results'; show('results'); tone(1046,.6,'triangle');
}

/* ===== ROLE MISSIONS (bus, school bus, ambulance, police, taxi, fire truck) ===== */
let mis=null, sirenT=0;
const ROLE_NAME={city:'City bus route',school:'School bus run',amb:'Emergency call',cop:'Police pursuit',taxi:'Taxi dispatch',fire:'Structure fire'};
const MIS_SEGS=segs.filter(s=>!s.track&&s.type!=='ring'&&s.len>20);
function roadSpot(from,dmin,dmax){
  for(let i=0;i<300;i++){
    const s=MIS_SEGS[Math.floor(Math.random()*MIS_SEGS.length)], t=.2+Math.random()*.6;
    const x=s.a.x+(s.b.x-s.a.x)*t, z=s.a.z+(s.b.z-s.a.z)*t;
    if(x<0&&z>WATER_Z-60) continue;
    const d=Math.hypot(x-from.x,z-from.z); if(d>=dmin&&d<=dmax) return {x,z};
  }
  const q=nearestRoad(from.x+dmin,from.z); return {x,z:q.z,...q};
}
const HOSP0=[['City Hospital',-GP*5,-GP*5],['Coast General',-GP*10,250+96*5],['Valley Clinic',816,-348],['Desert Medical',396,276]]
  .map(([n,x,z])=>{const q=nearestRoad(x,z); return {n,x:q.x,z:q.z};});
const HOSP=sites.filter(f=>f.type==='hosp').map((f,i)=>{const q=nearestRoad(f.cx,f.cz); return {n:'Hospital '+(i+1),x:q.x,z:q.z};});
if(!HOSP.length) HOSP.push(...HOSP0);
const SCHOOLS=sites.filter(f=>f.type==='school');
const fireGroup=new THREE.Group(); scene.add(fireGroup); fireGroup.visible=false;
const flames=[];
for(let i=0;i<9;i++){
  const m=new THREE.Mesh(new THREE.ConeGeometry(2.2-i*.1,6+i%3*2,7),new THREE.MeshBasicMaterial({color:i%2?0xff7a18:0xffc21a,transparent:true,opacity:.9}));
  m.position.set(Math.cos(i*2.1)*3.2,3,Math.sin(i*2.1)*3.2); fireGroup.add(m); flames.push(m);
}
const smoke=new THREE.Mesh(new THREE.CylinderGeometry(3,7,60,10,1,true),new THREE.MeshBasicMaterial({color:0x333333,transparent:true,opacity:.45,side:THREE.DoubleSide,depthWrite:false}));
smoke.position.y=34; fireGroup.add(smoke);
let suspect=null;
function misStop(){return mis&&mis.stops[mis.i];}
function startMission(){
  const role=player.sp.role;
  if(!role){flash('No duty for this vehicle. Try a bus, ambulance, police car, taxi or fire truck.',3.5); return;}
  const P={x:player.x,z:player.z}, stops=[];
  const add=(from,dmin,dmax,label,hold,r,extra)=>{const p=roadSpot(from,dmin,dmax); stops.push({x:p.x,z:p.z,label,hold,r:r||14,...extra}); return p;};
  let m={role,name:ROLE_NAME[role],stops,i:0,t:0,hp:0,pay:0,done:0,dist:0,last:{...P},line:[],lt:0,limit:0,extra:{}};
  if(role==='city'){ let p=P; for(let i=1;i<=5;i++) p=add(p,300,700,'Bus stop '+i,2,14,{pay:35}); }
  else if(role==='school'){ let p=P; for(let i=1;i<=4;i++) p=add(p,250,600,'Pick up student '+i,2.5,13,{pay:30}); { const sc=SCHOOLS.map(f=>nearestRoad(f.cx,f.cz)).filter(q=>Math.hypot(q.x-p.x,q.z-p.z)>250).sort((u,v)=>Math.hypot(u.x-p.x,u.z-p.z)-Math.hypot(v.x-p.x,v.z-p.z)), q=sc.length?sc[Math.floor(Math.random()*Math.min(3,sc.length))]:roadSpot(p,500,1100);
      stops.push({x:q.x,z:q.z,label:'Drop students at school',hold:3,r:18,pay:60}); } }
  else if(role==='amb'){ const p=add(P,500,1100,'Patient',4,14,{pay:60}); let h=HOSP[0]; for(const q of HOSP) if(Math.hypot(q.x-p.x,q.z-p.z)<Math.hypot(h.x-p.x,h.z-p.z)) h=q; stops.push({x:h.x,z:h.z,label:h.n,hold:3,r:18,pay:100}); m.limit=90+(Math.hypot(p.x-P.x,p.z-P.z)+Math.hypot(h.x-p.x,h.z-p.z))/11; }
  else if(role==='taxi'){ const p=add(P,300,900,'Pick up fare',2,14,{pay:20}); add(p,600,1500,'Drop off fare',2,14,{pay:60}); m.limit=40+(Math.hypot(stops[1].x-P.x,stops[1].z-P.z))/9; }
  else if(role==='fire'){ const p=add(P,500,1200,'Fire 1',9,26,{pay:120,fire:1,maxv:5}); add(p,400,1000,'Fire 2',9,26,{pay:140,fire:1,maxv:5}); m.limit=150+(Math.hypot(stops[1].x-P.x,stops[1].z-P.z))/10; }
  else if(role==='cop'){
    const p=roadSpot(P,350,700); const sed=VEH.find(v=>v.name==='Family Sedan');
    if(!suspect) suspect=makeCar(sed,0x202226);
    suspect.mesh.visible=true; m.sus={x:p.x,z:p.z,h:0,path:[],k:0,sp:23}; m.catch=0; m.limit=150;
    stops.push({x:p.x,z:p.z,label:'Suspect vehicle',hold:0,r:0,pay:220,chase:1});
  }
  if(m.limit===0) m.limit=0;
  if(isEmerg(player.sp)) player.siren=true;
  mis=m; fireGroup.visible=false; flash(m.name+' started. Follow the yellow route.',3.5); tone(880,.2,'sine');
}
function endMission(ok,why){
  const m=mis; if(!m) return;
  fireGroup.visible=false; if(suspect) suspect.mesh.visible=false;
  let total=0;
  if(ok){
    total=m.pay; const bonus=m.limit?Math.round(clamp(1-m.t/m.limit,0,1)*total*.4):0; total+=bonus;
    save.money=(save.money||0)+total; save.missions=(save.missions||0)+1; persist();
    $('table').innerHTML=m.name+' complete<br>Time: '+fmt(m.t)+'<br>Stops: '+m.stops.length+'<br>Pay: $'+m.pay+'<br>Speed bonus: $'+bonus+'<br><b>Total: $'+total+'</b><br>Total earnings: $'+Math.round(save.money);
    mis=null; gate.visible=false; state='results'; show('results'); tone(1046,.6,'triangle');
  }else{
    mis=null; gate.visible=false; flash(why||'Duty ended.',3);
    if(why&&why!=='Duty ended.'){$('table').innerHTML=m.name+' failed<br>'+why+'<br>Pay: $0'; state='results'; show('results');}
  }
}
function missionUpdate(dt){
  const m=mis; if(!m) return;
  m.t+=dt; m.dist+=Math.hypot(player.x-m.last.x,player.z-m.last.z); m.last={x:player.x,z:player.z};
  if(m.limit&&m.t>m.limit){endMission(false,'Out of time.'); return;}
  const st=misStop(); if(!st) return;
  const spd=Math.hypot(player.vx,player.vz);
  if(m.role==='cop'){                                   // chase: the suspect drives a loop of random routes
    const s=m.sus;
    if(s.k>=s.path.length){const d=roadSpot(s,500,1400), a=nearNode(s.x,s.z), b=nearNode(d.x,d.z); s.path=route(a.i,b.i); s.k=0;}
    const n=s.path[s.k]; if(n){const dx=n.x-s.x,dz=n.z-s.z,L=Math.hypot(dx,dz);
      const target=Math.atan2(dx,dz); s.h+=wrap(target-s.h)*Math.min(1,dt*5);
      const step=s.sp*dt*(L<12?.75:1); if(L<step+1) s.k++; else{s.x+=dx/L*step;s.z+=dz/L*step;}}
    suspect.x=s.x; suspect.z=s.z; suspect.h=s.h; suspect.mesh.position.set(s.x,0,s.z); suspect.mesh.rotation.set(0,s.h,0);
    st.x=s.x; st.z=s.z; const d=Math.hypot(s.x-player.x,s.z-player.z);
    m.catch=clamp(m.catch+(d<20?(spd>8?.28:.12):-.25)*dt,0,1);
    if(m.catch>=1){m.pay=st.pay; endMission(true); return;}
    if(m.t>8&&d>650){endMission(false,'Suspect escaped.');return;}
    return;
  }
  const d=Math.hypot(st.x-player.x,st.z-player.z), mv=st.maxv||3.5;
  if(d<st.r&&spd<mv){
    m.hp+=dt;
    if(st.fire){fireGroup.visible=true; fireGroup.position.set(st.x+(st.x>player.x?10:-10),0,st.z+8); const k=1-clamp(m.hp/st.hold,0,1); fireGroup.scale.setScalar(.15+.85*k);}
    if(m.hp>=st.hold){
      m.pay+=st.pay; m.done++; m.hp=0; m.i++; fireGroup.visible=false; tone(1175,.25,'triangle');
      if(m.i>=m.stops.length){endMission(true); return;}
      flash(st.label+' done  +$'+st.pay+'. Next: '+misStop().label,3);
    }
  }else{ m.hp=Math.max(0,m.hp-dt*2); if(st.fire&&d>=st.r) fireGroup.visible=true; }
  if(m.t-m.lt>1.5){m.lt=m.t; const a=nearNode(player.x,player.z), b=nearNode(st.x,st.z); m.line=route(a.i,b.i);}
}
function missionVisuals(t){
  fireGroup.children.forEach((f,i)=>{if(f.geometry.type==='ConeGeometry'){f.scale.set(1+Math.sin(t*9+i)*.18,1+Math.sin(t*7+i*2)*.3,1+Math.sin(t*9+i)*.18);}});
}
function missionInfo(){
  const m=mis, st=misStop(); let s=m.name.toUpperCase()+'\n';
  if(m.role==='cop') return s+'Keep within 20 m of the suspect to make the arrest\nArrest '+Math.round(m.catch*100)+'%   Time left '+fmt(Math.max(0,m.limit-m.t));
  s+='Stop '+(m.i+1)+' / '+m.stops.length+': '+st.label+'\nDistance '+Math.round(Math.hypot(st.x-player.x,st.z-player.z))+' m';
  if(m.limit) s+='   Time left '+fmt(Math.max(0,m.limit-m.t));
  return s+'\nEarned so far $'+m.pay+'   (F cancels)';
}
