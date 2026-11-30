'use strict';
/* ===== MAPS ===== */
const MAPN=4096, HALF=LAND+150, SPAN=2*HALF, S=MAPN/SPAN;
const mx=x=>(x+HALF)*S;
const base=document.createElement('canvas');
base.width=base.height=MAPN;
{
  const bc=base.getContext('2d');
  const h=MAPN/2;
  [['#777b83',0,0],['#5c9145',h,0],['#c6a566',h,h],['#d8c78e',0,h]].forEach(([c,x,y])=>{bc.fillStyle=c;bc.fillRect(x,y,h,h);});
  bc.fillStyle='#2589c4'; bc.fillRect(0,mx(WATER_Z),h,MAPN-mx(WATER_Z));
  const paintRects=l=>{
    for(const r of mapRects){
      if(r.l!==l) continue;
      bc.save(); bc.translate(mx(r.x),mx(r.z)); bc.rotate(-r.ry);
      bc.fillStyle=r.c; bc.fillRect(-r.w*S/2,-r.d*S/2,r.w*S,r.d*S); bc.restore();
    }
  };
  paintRects(0);
  // terrain texture: speckle in each quarter plus a sand strip along the shore
  const sp=lcg(99);
  [[0,0,'#6d7179','#838790'],[h,0,'#4e8239','#6aa552'],[h,h,'#b8935a','#d6b676'],[0,h,'#c9b97f','#e2d3a0']].forEach(([x,y,c1,c2])=>{
    for(let i=0;i<9000;i++){bc.fillStyle=i%2?c1:c2; bc.globalAlpha=.35; const r=3+sp()*14; bc.beginPath(); bc.ellipse(x+sp()*h,y+sp()*h,r,r*.6,sp()*3,0,7); bc.fill();}
  });
  bc.globalAlpha=1; bc.fillStyle='#e5d49b'; bc.fillRect(0,mx(WATER_Z)-10,h,10);
  bc.fillStyle='#2f9bd6'; for(let i=0;i<500;i++){const y=mx(WATER_Z)+sp()*(MAPN-mx(WATER_Z)); bc.fillRect(sp()*h,y,30+sp()*50,2);}
  bc.fillStyle='#d8c68c';
  for(const w of mapWater){ if(w.k==='c'){bc.beginPath(); bc.arc(mx(w.x),mx(w.z),(w.r+3.5)*S,0,7); bc.fill();} else if(w.X) bc.fillRect(mx(w.c-w.w/2-3.5),mx(w.lo),(w.w+7)*S,(w.hi-w.lo)*S); else bc.fillRect(mx(w.lo),mx(w.c-w.w/2-3.5),(w.hi-w.lo)*S,(w.w+7)*S); }
  bc.fillStyle='#2f86c9';
  for(const w of mapWater){ if(w.k==='c'){bc.beginPath(); bc.arc(mx(w.x),mx(w.z),w.r*S,0,7); bc.fill();} else if(w.X) bc.fillRect(mx(w.c-w.w/2),mx(w.lo),w.w*S,(w.hi-w.lo)*S); else bc.fillRect(mx(w.lo),mx(w.c-w.w/2),(w.hi-w.lo)*S,w.w*S); }
  bc.lineCap='round'; bc.lineJoin='round';
  const casing={ring:'#14161a',road:'#1a1c20',street:'#2a2c31',dirt:'#4a3118',track:'#1a1c20'};
  const fill={ring:'#3d4047',road:'#5b5e66',street:'#7b7e86',dirt:'#b58a58',track:'#3a3c42'};
  for(const pass of [0,1]) for(const s of segs){
    const t=s.type; bc.strokeStyle=pass?fill[t]||'#666':casing[t]||'#111';
    bc.lineWidth=Math.max(pass?2.5:4.5,s.w*S+(pass?0:3.5));
    bc.beginPath(); bc.moveTo(mx(s.a.x),mx(s.a.z)); bc.lineTo(mx(s.b.x),mx(s.b.z)); bc.stroke();
  }
  bc.setLineDash([10,12]); bc.lineWidth=1.6;
  for(const s of segs){ if(s.type==='road'||s.type==='ring'||s.type==='track'){bc.strokeStyle='#e8c64a'; bc.beginPath(); bc.moveTo(mx(s.a.x),mx(s.a.z)); bc.lineTo(mx(s.b.x),mx(s.b.z)); bc.stroke();} }
  bc.setLineDash([]);
  paintRects(1);
  const PIN={gas:['#ff9d00','G'],groc:['#2fb344','S'],lib:['#8a5a3a','L'],post:['#2a6fd8','P'],mech:['#d8302a','M'],dock:['#7b8696','D'],recv:['#5a6370','R'],rest:['#d94fa0','F'],park:['#3aa05a','p'],cpark:['#3aa05a','P'],hosp:['#d8302a','+'],fire:['#ff6a1a','!'],jail:['#444a52','J'],city:['#7a5ab8','C'],bank:['#2fa87a','$'],taxi:['#f2c230','T'],shelter:['#7f9f8a','s'],hotel:['#5a5fa8','H'],rel:['#a898d0','†'],school:['#e8a02a','E'],storage:['#8a8f98','U']};
  bc.font='bold 9px sans-serif'; bc.textAlign='center'; bc.textBaseline='middle';
  for(const f of sites){ const p=PIN[f.type]; if(!p) continue;
    bc.fillStyle='#fff'; bc.beginPath(); bc.arc(mx(f.cx),mx(f.cz),f.type==='gas'?7:5.5,0,7); bc.fill();
    bc.fillStyle=p[0]; bc.beginPath(); bc.arc(mx(f.cx),mx(f.cz),f.type==='gas'?5.6:4.2,0,7); bc.fill();
    bc.fillStyle='#fff'; bc.fillText(p[1],mx(f.cx),mx(f.cz)+.5);
  }
}
const colHex=c=>'#'+c.toString(16).padStart(6,'0');
let wpCache={t:0,line:null};
function currentLine(){
  if(race) return [player,...race.path];
  if(mis&&mis.line.length) return [player,...mis.line];
  if(waypoint===null) return null;
  const now=performance.now();
  if(now-wpCache.t>600||wpCache.w!==waypoint){
    const e=EVENTS[waypoint], end=nearNode(player.x,player.z);
    wpCache={t:now,w:waypoint,line:route(end.i,e.start.i)};
  }
  return [player,...wpCache.line];
}
function dot(ctx,x,z,r,color){
  ctx.fillStyle=color; ctx.beginPath(); ctx.arc(mx(x),mx(z),r,0,7); ctx.fill();
}
function overlay(ctx,s){
  const line=currentLine();
  if(line){
    ctx.strokeStyle='#ffee22'; ctx.lineWidth=3*s; ctx.lineJoin='round'; ctx.beginPath();
    line.forEach((p,i)=>i?ctx.lineTo(mx(p.x),mx(p.z)):ctx.moveTo(mx(p.x),mx(p.z)));
    ctx.stroke();
  }
  if(!race&&!mis) EVENTS.forEach((e,i)=>{
    if(!waiting[i]) return;
    dot(ctx,e.start.x,e.start.z,7*s,'#fff');
    dot(ctx,e.start.x,e.start.z,5*s,colHex(e.color));
  });
  if(race) dot(ctx,race.dest.x,race.dest.z,7*s,'#ffee22');
  if(mis&&misStop()){const st=misStop(); dot(ctx,st.x,st.z,8*s,'#fff'); dot(ctx,st.x,st.z,5.5*s,mis.role==='cop'?'#3a6bff':mis.role==='fire'?'#ff5a1a':'#ffee22');}
  dot(ctx,tesla.x,tesla.z,6*s,'#fff'); dot(ctx,tesla.x,tesla.z,3.5*s,'#27e0ff');
}
const big=$('big').getContext('2d');
const BIGN=800;
let mapZ=1, mapFx=MAPN/2, mapFy=MAPN/2, mapFrom='play';
const kBig=()=>mapZ*BIGN/MAPN;
function drawBig(){
  big.setTransform(1,0,0,1,0,0);
  big.clearRect(0,0,BIGN,BIGN);
  const k=kBig();
  big.setTransform(k,0,0,k,BIGN/2-mapFx*k,BIGN/2-mapFy*k);
  big.imageSmoothingEnabled=mapZ<6;
  big.drawImage(base,0,0);
  const s=1.4/k;
  overlay(big,s);
  big.font='bold '+(14/k)+'px sans-serif'; big.fillStyle='#fff'; big.textAlign='center';
  if(!race) EVENTS.forEach(e=>big.fillText(e.name,mx(e.start.x),mx(e.start.z)-12/k));
  dot(big,player.x,player.z,7*s,'#f00');
}
function zoomMap(f){
  mapZ=clamp(mapZ*f,1,24);
  if(mapZ===1){mapFx=MAPN/2;mapFy=MAPN/2;}
  const lim=MAPN/2/mapZ; mapFx=clamp(mapFx,lim,MAPN-lim); mapFy=clamp(mapFy,lim,MAPN-lim);
  drawBig();
}
function openMap(from){
  mapFrom=from; state='map'; show('map');
  if(from==='play'){mapZ=3; mapFx=mx(player.x); mapFy=mx(player.z); zoomMap(1);}
  else{mapZ=1; mapFx=mapFy=MAPN/2; drawBig();}
}
function closeMap(){
  if(mapFrom==='title'){state='title';show('title');}
  else{state='play';show();}
}
$('big').onclick=ev=>{
  const r=$('big').getBoundingClientRect(), k=kBig();
  const sx=(ev.clientX-r.left)/r.width*BIGN, sy=(ev.clientY-r.top)/r.height*BIGN;
  const bx=(sx-BIGN/2)/k+mapFx, by=(sy-BIGN/2)/k+mapFy;
  const x=bx/S-HALF, z=by/S-HALF;
  let hit=false;
  if(!race) EVENTS.forEach((e,i)=>{if(Math.hypot(x-e.start.x,z-e.start.z)<24/k/S){waypoint=i;hit=true;flash('Waypoint: '+e.name);}});
  if(!hit&&mapZ>1){mapFx=bx;mapFy=by;zoomMap(1);}
  else drawBig();
};
$('big').addEventListener('wheel',e=>{e.preventDefault();zoomMap(e.deltaY<0?1.2:1/1.2);},{passive:false});
click('btnMap',()=>openMap('title'));
click('mzIn',()=>zoomMap(1.25));
click('mzOut',()=>zoomMap(.8));
click('mzFull',()=>{mapZ=1;mapFx=mapFy=MAPN/2;drawBig();});
click('mzClose',closeMap);
const mini=$('mini').getContext('2d');
const MM=.75;
function drawMini(){
  mini.setTransform(1,0,0,1,0,0);
  mini.clearRect(0,0,200,200);
  mini.save();
  mini.translate(100,100);
  mini.rotate(player.h-Math.PI);
  mini.scale(MM,MM);
  mini.translate(-mx(player.x),-mx(player.z));
  mini.drawImage(base,0,0);
  overlay(mini,1.2);
  mini.restore();
  mini.fillStyle='#f22'; mini.strokeStyle='#fff'; mini.lineWidth=1;
  mini.beginPath(); mini.moveTo(100,90); mini.lineTo(107,108); mini.lineTo(93,108);
  mini.closePath(); mini.fill(); mini.stroke();
}

/* ===== DASHBOARD: compact instrument cluster (speed, gear, rpm, fuel) ===== */
const dc=$('dash').getContext('2d');
const DW=240, DH=150;
function gauge(c,cx,cy,R,A0,SW,max,val,redFrom,major,label,unitTxt){
  c.fillStyle='#050608'; c.beginPath(); c.arc(cx,cy,R+4,0,7); c.fill();
  c.strokeStyle='#3a3f4a'; c.lineWidth=1.5; c.beginPath(); c.arc(cx,cy,R+4,0,7); c.stroke();
  c.fillStyle='#101319'; c.beginPath(); c.arc(cx,cy,R,0,7); c.fill();
  if(redFrom!==undefined){
    c.strokeStyle='#d8322b'; c.lineWidth=3; c.beginPath(); c.arc(cx,cy,R-3,A0+redFrom/max*SW,A0+SW); c.stroke();
  }
  c.textAlign='center'; c.textBaseline='middle';
  for(let u=0;u<=max;u+=major.minor){
    const a=A0+u/max*SW, big=u%major.major===0, ca=Math.cos(a), sa=Math.sin(a);
    c.strokeStyle=(redFrom!==undefined&&u>=redFrom)?'#d8322b':'#d9dde4';
    c.lineWidth=big?1.4:.7;
    c.beginPath(); c.moveTo(cx+ca*(R-(big?7:4)),cy+sa*(R-(big?7:4))); c.lineTo(cx+ca*(R-1),cy+sa*(R-1)); c.stroke();
    if(big){c.fillStyle='#e8ecf2'; c.font='bold 7px system-ui'; c.fillText(u,cx+ca*(R-15),cy+sa*(R-15));}
  }
  c.fillStyle='#8a92a0'; c.font='6px system-ui'; c.fillText(label,cx,cy+R*.45);
  const a=A0+clamp(val/max,0,1)*SW, na=Math.cos(a), sa=Math.sin(a);
  c.strokeStyle='#ff4a3a'; c.lineWidth=1.6; c.lineCap='round';
  c.beginPath(); c.moveTo(cx-na*6,cy-sa*6); c.lineTo(cx+na*(R-6),cy+sa*(R-6)); c.stroke();
  c.fillStyle='#1a1d24'; c.beginPath(); c.arc(cx,cy,3,0,7); c.fill();
  c.strokeStyle='#ccc'; c.lineWidth=.8; c.beginPath(); c.arc(cx,cy,R,0,7); c.stroke();
}
function drawDash(){
  const c=dc, sp=player.sp, kph=save.units==='kph', f=kph?1.609344:1;
  const vf=player.vx*Math.sin(player.h)+player.vz*Math.cos(player.h);
  const v=Math.abs(vf)/MPH*f, maxU=Math.ceil(sp.top*f*1.06/20)*20;
  c.setTransform(1,0,0,1,0,0); c.clearRect(0,0,DW,DH);
  c.fillStyle='rgba(6,8,12,.72)'; c.beginPath(); c.roundRect?c.roundRect(0,0,DW,DH,10):c.rect(0,0,DW,DH); c.fill();
  // speedometer
  const cx=72, cy=78, R=60, A0=Math.PI*.75, SW=Math.PI*1.5;
  gauge(c,cx,cy,R,A0,SW,maxU,v,sp.top*f,{minor:10,major:maxU>180?40:20},'','');
  c.textAlign='center'; c.textBaseline='middle';
  c.fillStyle='#fff'; c.font='bold 22px system-ui'; c.fillText(Math.round(v),cx,cy+20);
  c.fillStyle='#8a92a0'; c.font='7px system-ui'; c.fillText(kph?'KM/H':'MPH',cx,cy+33);
  const gear=player.rev?'R':Math.abs(vf)<.3&&player.thr<.05?'N':sp.ev?'D':'D'+player.gear;
  c.font='bold 10px system-ui'; c.fillStyle=player.shift>0?'#ffd400':'#e8ecf2'; c.fillText(gear,cx,cy-22);
  if(!sp.ev){                       // small rpm bar under the gear
    c.fillStyle='#1a1d24'; c.fillRect(cx-22,cy-44,44,3);
    c.fillStyle=player.rpm>sp.red*.9?'#d8322b':'#8a92a0'; c.fillRect(cx-22,cy-44,44*clamp(player.rpm/sp.red,0,1),3);
  }
  const fx=186, fy=78, fr=30;
  if(aircraftLike(sp)){ c.fillStyle='#e8ecf2'; c.font='bold 11px system-ui'; c.textAlign='center'; c.textBaseline='middle'; c.fillText(sp.mode.toUpperCase(),fx,fy); }
  else {
  // fuel gauge
  const low=player.fuel<.15, blink=((performance.now()/400)|0)%2;
  gauge(c,fx,fy,fr,Math.PI*.75,Math.PI*1.5,1,player.fuel,low?.15:undefined,{minor:.25,major:.5},'','');
  c.textAlign='center'; c.textBaseline='middle';
  c.fillStyle='#e8ecf2'; c.font='bold 6px system-ui';
  c.fillText('E',fx-fr*.72,fy+fr*.72); c.fillText('F',fx+fr*.72,fy+fr*.72);
  c.fillStyle=low&&blink?'#ff4a3a':'#8a92a0'; c.font='6px system-ui';
  c.fillText(sp.ev?'CHARGE':'FUEL',fx,fy-fr*.42);
  c.fillStyle=low?'#ff4a3a':'#e8ecf2'; c.font='bold 8px system-ui';
  c.fillText(Math.round(player.fuel*100)+'%',fx,fy+fr*.5);
  }
  // status
  c.font='bold 7px system-ui'; c.textAlign='left';
  if(player.fuel<=0){c.fillStyle='#ff4a3a'; c.fillText('EMPTY - PRESS G',10,12);}
  else if(gasAt(player)){c.fillStyle='#ffd400'; c.fillText('STOP TO '+(sp.ev?'CHARGE':'REFUEL'),10,12);}
}
