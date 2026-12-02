/* Manufacturing Point — PLANT FX: 10 improvements applied to every machine in every plant.
   OBJECTS  1 HMI operator terminal (post + screen)   2 E-stop pedestal with guard post   3 Fire extinguisher with sign on a wall bracket
            4 Parts cart with bins                      5 Floor ID plate with division colour band
   ITEMS    6 Work-in-progress pallet with stacked parts that grows/shrinks with the cycle   7 Scrap bin that fills with rejects and gets emptied
   ANIMATION 8 Ground status ring that pulses by machine state   9 Operator who works, waits or steps back on a fault   10 Steam / heat / dust puffs while running
   DATA     Missing step sequences, PPE lists and short descriptions are filled in for every station, and 18 'vessel' stations get a pressure-vessel model.
   Static objects are normal meshes (they get merged by the scene optimiser); animated ones are one InstancedMesh per plant. */
export function makePFX(ctx){
const {THREE,M,B,C,mk,grp}=ctx;
const PI=Math.PI,TAU=PI*2;
const SKIP=/^(office|ncrcage|control|racks|dock|pipeyard|pipestack|gantry|stockyard|stores|receiving|chemstore|crating|scale|rack|pack|cleanroom)$/;
const MAT={
 plate:new THREE.MeshStandardMaterial({color:0xcfd5da,roughness:.5,metalness:.4}),
 red:new THREE.MeshStandardMaterial({color:0xd32a24,roughness:.55}),
 yel:new THREE.MeshStandardMaterial({color:0xf2c200,roughness:.6}),
 blue:new THREE.MeshStandardMaterial({color:0x2a64b8,roughness:.6}),
 grey:new THREE.MeshStandardMaterial({color:0x4d565d,roughness:.7,metalness:.3}),
 wood:new THREE.MeshStandardMaterial({color:0x9a7a4a,roughness:.9}),
 green:new THREE.MeshStandardMaterial({color:0x1f8a4c,roughness:.6})};
const IMAT={
 ring:new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.55,depthWrite:false,side:THREE.DoubleSide}),
 screen:new THREE.MeshBasicMaterial({color:0xffffff}),
 body:new THREE.MeshStandardMaterial({color:0xffffff,roughness:.7}),
 head:new THREE.MeshStandardMaterial({color:0xe3b48f,roughness:.8}),
 scrap:new THREE.MeshStandardMaterial({color:0x9b9b9b,roughness:.9,metalness:.3}),
 wip:new THREE.MeshStandardMaterial({color:0xb8c0c6,roughness:.4,metalness:.7}),
 vap:new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.35,depthWrite:false})};
const GEO={ring:new THREE.RingGeometry(.9,1,40).rotateX(-PI/2),screen:new THREE.BoxGeometry(.5,.34,.04),body:new THREE.CylinderGeometry(.2,.24,1.0,10),head:new THREE.SphereGeometry(.15,10,8),
 scrap:new THREE.BoxGeometry(.7,.6,.6),wip:new THREE.BoxGeometry(.7,.22,.5),vap:new THREE.SphereGeometry(.28,8,6)};
const DIV={valve:0xe0a020,flange:0x3c78c8,fitting:0x37a867,meter:0xb04fc2,hdpe:0x2aa5b8,fab:0xd85a3a,univ:0x8a8f96};
const STATE={RUN:[.15,.85,.35],FAULT:[.95,.15,.12],ESTOP:[.95,.15,.12],LOTO:[.95,.6,.1],STOP:[.9,.65,.1],IDLE:[.55,.6,.65]};
const VAPK=k=>/furnace|melt|forge|kiln|oven|heat|cast|anneal|reactor/.test(k)?[1,.55,.25]:/vat|quench|tank|autoclave|wash|boil|dryer|vessel|steam/.test(k)?[.95,.97,1]:/grind|cutter|saw|mill|cnc|press|weld|polish|blast|shot|sand|crush/.test(k)?[.62,.6,.55]:[.85,.9,.95];
const SEQ={default:['Verify set-up and first-off','Load / feed material','Run the cycle','In-process check','Unload and record'],
 vessel:['Check seals and relief valve','Charge the vessel','Close, pressurise and heat','Hold to the validated cycle','Cool, vent and unload'],
 vat:['Check bath temperature and level','Load the basket','Immerse for the cycle time','Drain and rinse','Inspect and record'],
 polish:['Check abrasives and guards','Load parts','Deburr and polish','Inspect finish','Unload and record'],
 assembly:['Pick kit and drawing','Fit sub-assemblies','Torque to spec','Function check','Label and release'],
 test:['Connect the sample','Set test conditions','Apply the test','Read and record result','Disposition: accept or reject'],
 press:['Check die and guards','Load blank','Cycle the press','Eject and inspect','Record counts'],
 weld:['Check fit-up and purge','Tack weld','Weld to the procedure','Inspect the weld','Record and mark']};
const PPE=['glasses','ear','boots'];
// ---------- data completion ----------
function fixData(P){let fixed=0;(P||[]).forEach(p=>(p.stations||[]).forEach(s=>{let c=0;
 if(!s.seq||s.seq.length<3){s.seq=(SEQ[s.k]||SEQ.default).slice();c++;}
 if(!s.ppe||!s.ppe.length){s.ppe=(p.ppe&&p.ppe.length?p.ppe.slice(0,4):PPE.slice());c++;}
 if(!s.d||s.d.length<60){s.d=(s.d?s.d.replace(/\.?$/,'. '):'')+'The operator follows the standard work, checks the first-off part, and records results against the plant quality plan.';c++;}
 if(!s.hz||!s.hz.length){s.hz=['Moving machinery','Hot or sharp parts'];c++;}
 if(c)fixed++;}));return fixed;}
// ---------- per-plant instanced layers ----------
const Z=new THREE.Matrix4(),tm=new THREE.Matrix4(),tq=new THREE.Quaternion(),ts=new THREE.Vector3(),tp=new THREE.Vector3(),te=new THREE.Euler(),tc=new THREE.Color();
const plants=new Map();
function layer(geo,mat,n,pg){const im=new THREE.InstancedMesh(geo,mat,Math.max(1,n));im.frustumCulled=false;im.userData.keep=true;im.castShadow=false;im.receiveShadow=false;im.count=n;for(let i=0;i<n;i++)im.setColorAt(i,tc.setRGB(1,1,1));pg.add(im);return im;}
function setM(im,i,base,x,y,z,ry,sx,sy,sz){te.set(0,ry||0,0);tq.setFromEuler(te);tp.set(x,y,z);ts.set(sx,sy,sz);tm.compose(tp,tq,ts);tm.premultiply(base);im.setMatrixAt(i,tm);}
function decorate(P,d,g,k){
 if(SKIP.test(d.k)||/[?&]nopfx=1/.test(location.search))return null; // ?nopfx=1 turns the plant extras off
 const s=d.id;let hh=0;for(let i=0;i<s.length;i++)hh=(hh*31+s.charCodeAt(i))>>>0;const rnd=(a=0)=>((Math.sin(hh*12.9898+a*78.233)*43758.5453)%1+1)%1;
 const div=DIV[P.pid]||0x8a8f96;
 // 1 HMI post (screen is animated)
 B(g,.14,1.15,.14,MAT.grey,2.2,0,1.75);B(g,.55,.06,.3,MAT.grey,2.2,1.15,1.75);
 // 2 e-stop pedestal + guard post
 B(g,.18,.95,.18,MAT.yel,-2.5,0,1.85);C(g,.1,.1,MAT.red,-2.5,.95,1.85,14);B(g,.12,.9,.12,MAT.yel,-2.1,0,1.85);
 // 3 extinguisher on bracket with sign
 B(g,.08,1.0,.5,MAT.grey,3.9,0,-4.55);C(g,.1,.5,MAT.red,3.9,.35,-4.4,12);B(g,.04,.3,.3,MAT.red,3.93,1.75,-4.55);B(g,.03,.2,.2,MAT.plate,3.95,1.8,-4.55);
 // 4 parts cart with bins
 B(g,1.0,.08,.6,MAT.blue,-.6,.28,2.25);for(const [x,z] of [[-1,2.0],[-1,2.5],[-.2,2.0],[-.2,2.5]])C(g,.11,.06,MAT.grey,x,.0,z,8);B(g,.3,.2,.4,MAT.yel,-.9,.36,2.25);B(g,.3,.2,.4,MAT.green,-.5,.36,2.25);B(g,.04,.65,.5,MAT.blue,-1.08,.34,2.25);
 // 5 floor ID plate with division colour band
 const pl=B(g,1.1,.04,.5,MAT.plate,0,0,2.55);const band=B(g,1.1,.045,.12,new THREE.MeshStandardMaterial({color:div,roughness:.6}),0,0,2.74);
 // 6 WIP pallet (static base) + 7 scrap bin (static shell)
 B(g,1.3,.14,.9,MAT.wood,-3.1,0,-3.55);B(g,.8,.55,.65,MAT.grey,3.2,0,-3.55);
 return {x:0,wipX:-3.1,wipZ:-3.55,scX:3.2,scZ:-3.55,rnd:rnd(1),rnd2:rnd(2),rnd3:rnd(3),k:d.k};}
function finalize(P,list){ // list: [{id,g,o}]
 const n=list.length;if(!n)return;const pg=P.g;
 const L={ring:layer(GEO.ring,IMAT.ring,n,pg),scr:layer(GEO.screen,IMAT.screen,n,pg),bod:layer(GEO.body,IMAT.body,n,pg),hed:layer(GEO.head,IMAT.head,n,pg),
  scrap:layer(GEO.scrap,IMAT.scrap,n,pg),wip:layer(GEO.wip,IMAT.wip,n*4,pg),vap:layer(GEO.vap,IMAT.vap,n*3,pg)};
 const rec={pg,L,list,t:Math.random()*99,scrap:list.map(x=>x.o.rnd*.5),wip:list.map(x=>x.o.rnd2*3),wk:list.map(()=>0),dirty:true};
 list.forEach((x,i)=>{x.i=i;x.g.updateMatrix();});plants.set(P.id,rec);return rec;}
function tick(dt,vis){ // vis: id -> state string ; called once per frame
 plants.forEach(rec=>{if(!rec.pg.visible)return;rec.t+=dt;const t=rec.t,L=rec.L;rec.list.forEach(x=>{const i=x.i,o=x.o,v=vis(x.id)||'STOP',run=v==='RUN',base=x.g.matrix;
  const col=STATE[v]||STATE.STOP;
  // 8 ring
  const pulse=run?1+Math.sin(t*3+o.rnd*6)*.04:v==='FAULT'||v==='ESTOP'?1+Math.max(0,Math.sin(t*7))*.1:1;
  setM(L.ring,i,base,0,.06,-1.2,0,4.2*pulse,1,3.6*pulse);L.ring.setColorAt(i,tc.setRGB(col[0],col[1],col[2]));
  // 1 screen
  setM(L.scr,i,base,2.2,1.42,1.75,-.35,1,1,1);const fl=run?(.7+.3*Math.sin(t*9+o.rnd*9)):v==='FAULT'?(Math.sin(t*6)>0?1:.25):.5;L.scr.setColorAt(i,tc.setRGB(col[0]*fl,col[1]*fl,col[2]*fl));
  // 9 operator
  rec.wk[i]+=((run?1:v==='FAULT'?-1:0)-rec.wk[i])*Math.min(1,dt*1.5);const w=rec.wk[i];
  const wx=.9+Math.sin(t*.7+o.rnd*6)*(run?.45:.1),wz=w<0?2.3:run?1.1+Math.sin(t*1.9+o.rnd3*5)*.12:1.55,bob=run?Math.abs(Math.sin(t*4+o.rnd*6))*.04:Math.sin(t*1.2)*.015,face=w<0?PI:run?0:PI*.8;
  setM(L.bod,i,base,wx,.52+bob,wz,face,1,1,1);L.bod.setColorAt(i,tc.setHex(o.rnd>.5?0x2e6bc9:0xe0742a));
  setM(L.hed,i,base,wx,1.2+bob,wz,face,1,1,1);
  // 7 scrap
  rec.scrap[i]+=run?dt*(.004+o.rnd*.004):0;if(rec.scrap[i]>1.02)rec.scrap[i]=0.04;
  const sf=Math.min(1,rec.scrap[i]);setM(L.scrap,i,base,o.scX,.05+.28*sf*.9,o.scZ,0,.88,Math.max(.02,sf*.55),.88);L.scrap.setColorAt(i,tc.setRGB(.6+o.rnd*.2,.6,.6));
  // 6 WIP stack grows while running, a part is taken away every few seconds
  rec.wip[i]+=run?dt*.12:0;if(rec.wip[i]>4.1)rec.wip[i]=.3;const cnt=Math.min(4,Math.floor(rec.wip[i]));
  for(let j=0;j<4;j++){if(j<cnt)setM(L.wip,i*4+j,base,o.wipX,.14+.12+j*.22,o.wipZ,(j%2)*.15,1,1,1);else setM(L.wip,i*4+j,base,o.wipX,-5,o.wipZ,0,.001,.001,.001);}
  // 10 vapour puffs
  const vc=VAPK(o.k);for(let j=0;j<3;j++){const ph=((t*.22+j/3+o.rnd)%1),a=run?Math.sin(ph*PI):0;const sc=.2+ph*1.0;
   setM(L.vap,i*3+j,base,Math.sin(ph*5+j*2)*.5+(j-1)*.6,3.4+ph*2.2,-2.4+Math.cos(j*2)*.6,0,sc*(a>.01?1:.001),sc*(a>.01?1:.001),sc*(a>.01?1:.001));L.vap.setColorAt(i*3+j,tc.setRGB(vc[0]*(.6+.4*a),vc[1]*(.6+.4*a),vc[2]*(.6+.4*a)));}
 });
 for(const k in L){L[k].instanceMatrix.needsUpdate=true;if(L[k].instanceColor)L[k].instanceColor.needsUpdate=true;}});}
return {decorate,finalize,tick,fixData,plants,SEQ};}
