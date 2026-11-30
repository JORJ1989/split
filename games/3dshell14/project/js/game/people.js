'use strict';
/* ===== PEOPLE: pedestrians, cyclists, skateboarders, Segway riders and moped riders ===== */
const nodeSegs=new Map();
for(const s of segs) for(const n of [s.a,s.b]){ let a=nodeSegs.get(n.i); if(!a){a=[];nodeSegs.set(n.i,a);} a.push(s); }
const NPC_N=48, npcs=[], NPC_MAT=new Map();
const nm=c=>{let m=NPC_MAT.get(c); if(!m){m=new THREE.MeshLambertMaterial({color:c}); NPC_MAT.set(c,m);} return m;};
const SKIN=[0xf2c7a0,0xd9a679,0xa9744f,0x7a5035,0xf5d5b8], CLOTH=[0xd8302a,0x2a6fd8,0x2fa047,0xf2b400,0x7a3fb0,0x1a1a1a,0xe8e8e8,0xf2753a,0x24c5c5,0x8a8f98];
const G={body:new THREE.BoxGeometry(.5,.68,.3),head:new THREE.SphereGeometry(.14,8,6),leg:new THREE.BoxGeometry(.17,.72,.19),arm:new THREE.BoxGeometry(.12,.58,.14),
  wheel:new THREE.CylinderGeometry(.34,.34,.05,10).rotateZ(Math.PI/2),small:new THREE.CylinderGeometry(.1,.1,.04,8).rotateZ(Math.PI/2),
  board:new THREE.BoxGeometry(.24,.05,.85),frame:new THREE.BoxGeometry(.07,.07,1.1),helmet:new THREE.SphereGeometry(.16,8,6)};
function npcMesh(kind){
  const g=new THREE.Group(), o={g,legs:[],arms:[],wheels:[]};
  const add=(geo,c,x,y,z,p=g)=>{const m=new THREE.Mesh(geo,nm(c)); m.position.set(x,y,z); p.add(m); return m;};
  const shirt=CLOTH[Math.floor(Math.random()*CLOTH.length)], pants=Math.random()<.5?0x2b3a55:0x3a3a3f, skin=SKIN[Math.floor(Math.random()*SKIN.length)];
  const y0=kind==='ped'?0:kind==='bike'?.05:kind==='moped'?.25:kind==='skate'?.1:.3;
  const person=new THREE.Group(); person.position.y=y0; g.add(person);
  const seated=kind==='bike'||kind==='moped';
  const hip=seated?.62:.74;
  add(G.body,shirt,0,hip+.34,seated?-.08:0,person); add(G.head,skin,0,hip+.86,seated?.0:0,person);
  if(kind==='bike'||kind==='moped'||kind==='skate') add(G.helmet,kind==='bike'?0x2a6fd8:0x1a1a1a,0,hip+.93,0,person).scale.y=.7;
  for(const s of [-1,1]){
    const lp=new THREE.Group(); lp.position.set(s*.12,hip,0); person.add(lp);
    const lm=add(G.leg,pants,0,-.36,0,lp); if(seated){lp.rotation.x=-1.0; lm.position.z=0;} o.legs.push(lp);
    const ap=new THREE.Group(); ap.position.set(s*.32,hip+.62,0); person.add(ap);
    add(G.arm,skin,0,-.28,0,ap); if(seated) ap.rotation.x=-1.2; o.arms.push(ap);
  }
  if(kind==='bike'){
    for(const z of [-.55,.55]) o.wheels.push(add(G.wheel,0x15151a,0,.34,z));
    add(G.frame,0xd8302a,0,.55,0); add(new THREE.BoxGeometry(.5,.05,.05),0x222222,0,.98,.5);
    person.position.z=-.05;
  }else if(kind==='moped'){
    for(const z of [-.55,.6]){const w=add(G.wheel,0x15151a,0,.28,z); w.scale.setScalar(.82); o.wheels.push(w);}
    add(new THREE.BoxGeometry(.4,.28,1.1),pick([0xd8302a,0x2a6fd8,0xf2b400,0x2fa047,0xe8e8e8]),0,.5,0); add(new THREE.BoxGeometry(.32,.08,.45),0x1a1a1a,0,.7,-.2); add(new THREE.BoxGeometry(.5,.05,.05),0x222222,0,.95,.45);
    person.position.z=-.15;
  }else if(kind==='skate'){
    add(G.board,0x7a3fb0,0,.1,0); for(const z of [-.3,.3]) for(const x of [-.1,.1]) add(G.small,0xf2f2f2,x,.06,z);
    person.rotation.y=Math.PI/2; person.position.y=.15;
  }else if(kind==='seg'){
    o.wheels.push(add(new THREE.CylinderGeometry(.24,.24,.5,10).rotateZ(Math.PI/2),0x15151a,0,.24,0)); add(new THREE.BoxGeometry(.5,.05,.3),0x888c94,0,.5,0);
    add(new THREE.BoxGeometry(.06,.9,.06),0x888c94,0,.95,.2); add(new THREE.BoxGeometry(.45,.05,.05),0x222222,0,1.4,.2);
    for(const l of o.legs) l.rotation.x=0; person.position.y=.52; person.position.z=-.05;
  }
  g.visible=false; scene.add(g); return o;
}
const NPC_RULES={      // per district: chance a spot is used, then the mix of kinds
  core:[.95,{ped:62,skate:9,seg:9,bike:10,moped:10}], down:[.8,{ped:58,skate:9,seg:8,bike:12,moped:13}], metro:[.7,{ped:55,skate:10,seg:8,bike:14,moped:13}],
  town:[.55,{ped:52,bike:20,skate:8,seg:5,moped:15}], edge:[.25,{ped:42,bike:26,moped:22,seg:6,skate:4}],
  coast:[.4,{ped:36,skate:26,bike:24,seg:10,moped:4}], ind:[.08,{moped:60,bike:20,ped:20}], desert:[.1,{moped:50,ped:30,bike:20}], farm:[.1,{bike:60,moped:40}]
};
const NPC_SPEED={ped:()=>1.2+Math.random()*.5,bike:()=>4.5+Math.random()*1.5,skate:()=>3+Math.random(),seg:()=>3.2+Math.random()*.6,moped:()=>8+Math.random()*2};
const NPC_WALKS=k=>k==='ped'||k==='skate'||k==='seg';
function npcEnter(n,s,fromA){
  n.s=s; n.dir=fromA?1:-1; n.t=fromA?0:s.len; n.side=Math.random()<.5?-1:1;
}
function npcSpawn(n){
  for(let tries=0;tries<3;tries++){
    const a=Math.random()*TAU, d=45+Math.random()*170, q=nearestRoad(player.x+Math.cos(a)*d,player.z+Math.sin(a)*d);
    const s=q.s; if(s.track||s.type==='ring'||s.type==='dirt') continue;
    const dist=districtAt(q.x,q.z), rule=NPC_RULES[dist]; if(!rule||Math.random()>rule[0]) continue;
    const mix=rule[1]; let tot=0; for(const k in mix) tot+=mix[k]; let r=Math.random()*tot, kind='ped';
    for(const k in mix){r-=mix[k]; if(r<=0){kind=k;break;}}
    if(NPC_WALKS(kind)&&!s.walk) kind=(s.type==='street'||s.type==='road')?'bike':'ped';
    if(kind==='ped'&&!s.walk) continue;
    if(Math.hypot(q.x-player.x,q.z-player.z)<35) continue;
    if(n.kind!==kind){ if(n.o) scene.remove(n.o.g); n.o=npcMesh(kind); n.kind=kind; }
    n.sp=NPC_SPEED[kind](); npcEnter(n,s,Math.random()<.5); n.t=q.t*s.len; n.alive=true; n.hop=0; n.o.g.visible=true; n.ph=Math.random()*6;
    return;
  }
  n.alive=false; if(n.o) n.o.g.visible=false;
}
for(let i=0;i<NPC_N;i++) npcs.push({kind:'',alive:false,o:null,wait:Math.random()*2,x:0,z:0,hit:0});
let npcT=0, npcMsg=0;
function npcUpdate(dt){
  npcMsg-=dt;
  const speedP=Math.hypot(player.vx,player.vz), aircraft=player.sp.mode==='plane';
  for(const n of npcs){
    if(!n.alive){ n.wait-=dt; if(n.wait<=0){ n.wait=.5+Math.random(); if(!aircraft) npcSpawn(n);} continue; }
    const s=n.s, ux=(s.b.x-s.a.x)/s.len, uz=(s.b.z-s.a.z)/s.len, d=n.dir;
    n.t+=d*n.sp*dt; n.ph+=dt*n.sp*(n.kind==='ped'?3.4:1.2);
    if(n.t>=s.len||n.t<=0){
      const node=d>0?s.b:s.a, opts=(nodeSegs.get(node.i)||[]).filter(x=>x!==s&&!x.track&&x.type!=='ring'&&x.type!=='dirt'&&(!NPC_WALKS(n.kind)||x.walk));
      if(opts.length&&Math.random()<.92){ const t=opts[Math.floor(Math.random()*opts.length)]; npcEnter(n,t,node===t.a); }
      else {n.dir=-d; n.t=clamp(n.t,0,s.len);}
    }
    const S2=n.s, vx=(S2.b.x-S2.a.x)/S2.len, vz=(S2.b.z-S2.a.z)/S2.len, fx=vx*n.dir, fz=vz*n.dir;
    const off=NPC_WALKS(n.kind)?(S2.w/2+1.6)*n.side:S2.w/4*1, ax=NPC_WALKS(n.kind)?vz:-fz, az=NPC_WALKS(n.kind)?-vx:fx;
    n.x=S2.a.x+vx*n.t+ax*off; n.z=S2.a.z+vz*n.t+az*off;
    const dx=n.x-player.x, dz=n.z-player.z, d2=dx*dx+dz*dz;
    if(d2>260*260){ n.alive=false; n.o.g.visible=false; n.wait=.2; continue; }
    if(n.hop>0){n.hop-=dt;}
    else if(d2<2.6*2.6&&speedP>3&&!aircraft&&player.y<1){
      n.hop=.7; if(npcMsg<=0){ npcMsg=4; save.money=Math.max(0,(save.money||0)-25); flash('Watch out for people! -$25',2); tone(220,.25,'square',.12); }
    }
    const g=n.o.g, h=Math.atan2(fx,fz), hopY=n.hop>0?Math.sin(n.hop/.7*Math.PI)*.9:0;
    g.position.set(n.x+(n.hop>0?-ax*Math.sin(n.hop/.7*Math.PI)*1.2:0),hopY,n.z+(n.hop>0?-az*Math.sin(n.hop/.7*Math.PI)*1.2:0)); g.rotation.y=h;
    const sw=Math.sin(n.ph)*.7;
    if(n.kind==='ped'||n.kind==='bike'){ if(n.kind==='ped'){n.o.legs[0].rotation.x=sw; n.o.legs[1].rotation.x=-sw; n.o.arms[0].rotation.x=-sw*.7; n.o.arms[1].rotation.x=sw*.7;} else {n.o.legs[0].rotation.x=-1+sw*.4; n.o.legs[1].rotation.x=-1-sw*.4;} }
    for(const w of n.o.wheels) w.rotation.x+=n.sp*dt*3;
  }
}
