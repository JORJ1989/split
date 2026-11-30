'use strict';
/* ===== CAR MODELS ===== */
const KINDS={
  hatch:{L:3.9,W:1.8,bh:.62,y0:.42,cw:1.6,ch:.62,cl:2.3,cz:-.25,wr:.36},
  sedan:{L:4.6,W:1.85,bh:.62,y0:.42,cw:1.66,ch:.56,cl:2.4,cz:-.2,wr:.38},
  coupe:{L:4.5,W:1.95,bh:.52,y0:.34,cw:1.6,ch:.5,cl:1.9,cz:-.35,wr:.37},
  suv:{L:4.7,W:1.9,bh:.74,y0:.5,cw:1.8,ch:.72,cl:3.0,cz:-.25,wr:.42},
  pickup:{L:5.5,W:2.05,bh:.78,y0:.62,cw:1.9,ch:.78,cl:1.9,cz:.85,wr:.48},
  bus:{L:11,W:2.6,bh:2.4,y0:.8,cw:2.4,ch:.9,cl:9.4,cz:0,wr:.5},
  fire:{L:8.6,W:2.5,bh:2.0,y0:.8,cw:2.2,ch:.8,cl:2,cz:2.9,wr:.55},
  van:{L:5.2,W:2.1,bh:2.2,y0:.5,cw:1.9,ch:.7,cl:2.6,cz:1.3,wr:.42},
  tank:{L:5.2,W:2.8,bh:.8,y0:.4,cw:1.4,ch:.6,cl:2,cz:0,wr:.4},
  bike:{L:2.1,W:.6,bh:.1,y0:.2,cw:.3,ch:.5,cl:.5,cz:0,wr:.34},
  foot:{L:.5,W:.6,bh:1.3,y0:0,cw:.4,ch:.5,cl:.4,cz:0,wr:.05},
  boat:{L:5.6,W:2.2,bh:.6,y0:.3,cw:1.5,ch:.7,cl:1.8,cz:-.6,wr:.1},
  plane:{L:9,W:1.8,bh:.9,y0:.6,cw:1.1,ch:.5,cl:2,cz:1,wr:.2}
};
const box=(p,w,h,d,c,x,y,z,glow)=>{
  const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),glow?new THREE.MeshBasicMaterial({color:c}):mat(c));
  m.position.set(x,y,z); if(!glow) m.castShadow=true; p.add(m); return m;
};
const part=(p,geo,c,x,y,z,glow)=>{const m=new THREE.Mesh(geo,glow?new THREE.MeshBasicMaterial({color:c}):mat(c)); m.position.set(x,y,z); p.add(m); return m;};
// flashing light: alternates between colour a and b
function flasher(m,a,b,phase){return {m,a,b,phase};}
function buildCar(sp,col,body,cock,k,addWheel,fx,lights){
  const roofY=k.y0+k.bh+k.ch, cy=k.y0+k.bh+k.ch/2;
  const stripe=(c,z0,zl,y,h)=>{for(const s of [-1,1]) box(body,.04,h,zl,c,s*(k.W/2+.02),y,z0);};
  if(sp.kind==='bus'){
    box(body,k.W,k.bh,k.L,col,0,k.y0+k.bh/2,0);
    box(body,k.W-.2,.25,k.L-.2,col,0,k.y0+k.bh+.12,0);
    for(const s of [-1,1]) for(let i=0;i<4;i++) box(body,.04,.7,1.6,0x1b2430,s*(k.W/2+.02),k.y0+k.bh*.68,-k.L/2+2.6+i*2.4);
    stripe(sp.city?0x2a6fd8:0x111111,0,k.L-.6,k.y0+.6,.3);
    box(body,k.W-.3,k.bh*.55,.05,0x1b2430,0,k.y0+k.bh*.55,k.L/2+.02);
    box(body,k.W-.3,.5,.05,sp.city?0x2a6fd8:0x111111,0,k.y0+k.bh+.25,k.L/2+.02);
    if(!sp.city){ part(body,new THREE.CylinderGeometry(.35,.35,.04,8).rotateX(Math.PI/2),0xd8302a,k.W/2+.2,k.y0+k.bh*.6,k.L/2-3); }
    box(body,.7,.22,.04,sp.city?0x1d4e9e:0xf2b400,0,k.y0+k.bh+.42,k.L/2+.02,true);
    for(const z of [k.L/2-1.5,-k.L/2+2.2]) for(const x of [-(k.W/2-.05),k.W/2-.05]) addWheel(x,z);
    for(const z of [k.L/2-1.5,-k.L/2+2.2]) for(const x of [-(k.W/2-.05),k.W/2-.05]) {}
    return;
  }
  if(sp.kind==='fire'){
    box(body,k.W,k.bh,k.L*.62,col,0,k.y0+k.bh/2,-k.L*.19);              // equipment body
    box(body,k.W,k.bh*.95,k.L*.3,col,0,k.y0+k.bh*.475,k.L*.34);         // cab
    box(body,k.W-.3,k.bh*.38,.05,0x1b2430,0,k.y0+k.bh*.68,k.L*.34+k.L*.15+.02); // windscreen
    for(const s of [-1,1]) box(body,.05,k.bh*.34,k.L*.2,0x1b2430,s*(k.W/2+.02),k.y0+k.bh*.68,k.L*.34);
    for(const s of [-1,1]) for(let i=0;i<3;i++) box(body,.05,.9,1.1,0xb8bcc4,s*(k.W/2+.03),k.y0+.95,-k.L*.4+i*1.5); // roller doors
    box(body,k.W+.04,.12,k.L*.62,0xf2f2f2,0,k.y0+.55,-k.L*.19);          // white stripe
    box(body,.18,.14,k.L*.6,0xb8bcc4,-.55,k.y0+k.bh+.2,-k.L*.19);       // ladder rails
    box(body,.18,.14,k.L*.6,0xb8bcc4,.55,k.y0+k.bh+.2,-k.L*.19);
    for(let i=0;i<9;i++) box(body,1.2,.08,.08,0xb8bcc4,0,k.y0+k.bh+.2,-k.L*.47+i*.7);
    box(body,.5,.5,.5,0xd8d8d8,0,k.y0+k.bh+.45,-k.L*.45);               // water cannon
    box(body,k.W-.1,.25,.08,0xf2f2f2,0,k.y0+.35,k.L*.5+.04);             // bumper
    lights.push(flasher(box(body,.7,.2,.3,0xff2020,-.7,k.y0+k.bh*.95+.12,k.L*.3,true),0xff2020,0x551010,0));
    lights.push(flasher(box(body,.7,.2,.3,0xff2020,.7,k.y0+k.bh*.95+.12,k.L*.3,true),0xff2020,0x551010,1));
    box(body,.55,.18,.05,0xfff2a0,-.8,k.y0+.8,k.L*.5+.04,true); box(body,.55,.18,.05,0xfff2a0,.8,k.y0+.8,k.L*.5+.04,true);
    for(const z of [k.L*.36,-k.L*.1,-k.L*.32]) for(const x of [-(k.W/2-.05),k.W/2-.05]) addWheel(x,z);
    return;
  }
  if(sp.kind==='van'){
    box(body,k.W,k.bh,k.L*.66,col,0,k.y0+k.bh/2,-k.L*.17);
    box(body,k.W,k.bh*.82,k.L*.34,col,0,k.y0+k.bh*.41,k.L*.33);
    box(body,k.W-.1,.5,k.L*.7,col,0,k.y0+k.bh+.25,-k.L*.12);
    stripe(0xc1121f,-k.L*.1,k.L*.6,k.y0+.85,.28);
    for(const s of [-1,1]){
      box(body,.04,.75,.22,0xd8302a,s*(k.W/2+.02),k.y0+k.bh*.62,-k.L*.05);
      box(body,.04,.22,.75,0xd8302a,s*(k.W/2+.02),k.y0+k.bh*.62,-k.L*.05);
    }
    box(body,k.W-.3,k.bh*.4,.05,0x1b2430,0,k.y0+k.bh*.65,k.L*.33+.03);
    lights.push(flasher(box(body,.5,.18,.5,0xff2020,-.4,roofY+.1,-k.L*.05,true),0xff2020,0x551010,0));
    lights.push(flasher(box(body,.5,.18,.5,0x3050ff,.4,roofY+.1,-k.L*.05,true),0x3050ff,0x101a55,1));
    for(const z of [k.L*.3,-k.L*.3]) for(const x of [-(k.W/2-.05),k.W/2-.05]) addWheel(x,z);
    return;
  }
  if(sp.kind==='tank'){
    box(body,k.W,k.bh,k.L,col,0,k.y0+k.bh/2,0);
    box(body,k.W*.9,.2,k.L*.9,0x3a4330,0,k.y0+k.bh+.1,-.1);
    part(body,new THREE.CylinderGeometry(.95,1.05,.7,14),col,0,k.y0+k.bh+.45,-.3);
    part(body,new THREE.BoxGeometry(.24,.24,3.4),0x2a2d25,0,k.y0+k.bh+.6,1.9);
    part(body,new THREE.CylinderGeometry(.14,.14,.4,8),0x2a2d25,0,k.y0+k.bh+.6,.35).rotation.set(Math.PI/2,0,0);
    for(const s of [-1,1]) box(body,.55,.75,k.L+.2,0x1d1f1a,s*(k.W/2+.12),.4,0);
    for(const s of [-1,1]) for(let i=0;i<6;i++) box(body,.1,.14,.2,0x121410,s*(k.W/2+.42),.14+.0,-k.L/2+.6+i*.8);
    return;
  }
  // car family: sedans, coupes, hatchbacks, SUVs, pickups and electric cars
  box(body,k.W,k.bh,k.L,col,0,k.y0+k.bh/2,0);
  box(body,k.cw,k.ch,k.cl,0x1f2b38,0,cy,k.cz);
  box(body,k.cw+.04,.08,k.cl*.82,col,0,roofY,k.cz);
  if(sp.kind==='pickup'){
    box(body,k.W-.1,.5,2.4,0x2a2f38,0,k.y0+k.bh+.25,-1.5);
    box(body,k.W,.06,.1,col,0,k.y0+k.bh+.5,-2.65);
  }
  if(sp.kind==='coupe') box(body,k.W-.1,.1,.45,0x1a1a1a,0,roofY-.15,-k.L/2+.15);
  if(sp.cop){
    stripe(0x1d4e9e,-k.L*.35,k.L*.7,k.y0+.5,.14);
    box(body,.5,.2,.6,0x1d4e9e,0,roofY+.1,k.cz,false);
    lights.push(flasher(box(body,.5,.2,.22,0xff2020,-.42,roofY+.3,k.cz,true),0xff2020,0x551010,0));
    lights.push(flasher(box(body,.5,.2,.22,0x3050ff,.42,roofY+.3,k.cz,true),0x3050ff,0x101a55,1));
  }
  if(sp.taxi) box(body,.9,.3,.5,0xfff2a0,0,roofY+.22,k.cz,true);
  // front lamps and rear lamps
  for(const x of [-.65,.65]) box(body,.45,.2,.1,0xffffcc,x,k.y0+k.bh*.75,k.L/2+.02,true);
  const brakeM=fx.brake, revM=fx.rev;
  const lampW=k.W/2-.26, lampY=k.y0+k.bh*.8, rz=-k.L/2;
  for(const x of [-1,1]){
    const sx=x*lampW;
    box(body,.52,.28,.12,0x1a0606,sx,lampY,rz-.01);
    const lens=new THREE.Mesh(new THREE.BoxGeometry(.44,.2,.04),brakeM); lens.position.set(sx,lampY,rz-.09); body.add(lens);
    const bar=new THREE.Mesh(new THREE.BoxGeometry(.3,.03,.02),new THREE.MeshBasicMaterial({color:0xffb0a0})); bar.position.set(sx,lampY,rz-.12); body.add(bar);
    const rv=new THREE.Mesh(new THREE.BoxGeometry(.16,.09,.03),revM); rv.position.set(x*(k.W/2-.42),k.y0+.28,rz-.06); body.add(rv);
  }
  const hm=new THREE.Mesh(new THREE.BoxGeometry(k.cw*.55,.07,.06),brakeM);
  hm.position.set(0,k.y0+k.bh+k.ch*.55,k.cz-k.cl/2-.02); body.add(hm);
  box(body,.7,.2,.03,0xf2f2f2,0,k.y0+.36,rz-.03);
  box(body,.7,.2,.03,0x2a4fa0,0,k.y0+.36,rz-.045);
  for(const x of [-(k.W/2-.05),k.W/2-.05]) for(const z of [-k.L*.32,k.L*.32]) addWheel(x,z);
}
function buildBike(col,body,addWheel,fx){
  addWheel(0,.72,.34); addWheel(0,-.66,.34);
  box(body,.08,.08,1.4,0x333333,0,.62,.05);
  box(body,.08,.5,.08,0x333333,0,.4,.62);
  box(body,.2,.1,.5,0x111111,0,.85,-.32);
  box(body,.5,.06,.06,0x111111,0,1.08,.66);
  box(body,.3,.6,.25,0x1d4e9e,0,1.2,-.12);
  part(body,new THREE.SphereGeometry(.15,10,8),0x1d1d1d,0,1.62,-.1);
  box(body,.1,.1,.05,0xffffcc,0,.92,.8,true);
  const tl=new THREE.Mesh(new THREE.BoxGeometry(.12,.12,.05),fx.brake); tl.position.set(0,.8,-.92); body.add(tl);
}
function buildFoot(col,body){
  box(body,.18,.8,.2,0x2a3550,-.12,.4,0);
  box(body,.18,.8,.2,0x2a3550,.12,.4,0);
  box(body,.45,.7,.26,col,0,1.15,0);
  box(body,.13,.6,.13,col,-.32,1.1,0);
  box(body,.13,.6,.13,col,.32,1.1,0);
  part(body,new THREE.SphereGeometry(.17,10,8),0xf2c7a0,0,1.6,0);
  box(body,.36,.1,.36,0x3a2a1a,0,1.74,0);
}
function buildBoat(col,body){
  box(body,2.2,.6,5.6,col,0,.3,0);
  box(body,2.0,.08,5.4,0xd9c9a0,0,.64,0);
  box(body,1.5,.7,1.8,0xf4f4f4,0,1.0,-.6);
  box(body,1.3,.3,.05,0x1b2430,0,1.1,.32);
  box(body,.4,.9,.4,0x222222,0,.4,-2.9);
}
function buildPlane(col,body,c,lights){
  const fus=new THREE.Mesh(new THREE.CylinderGeometry(.75,.55,9,10),mat(col)); fus.rotation.x=Math.PI/2; fus.position.set(0,1.4,0); fus.castShadow=true; body.add(fus);
  box(body,10,.12,1.8,col,0,1.1,.4);
  box(body,.12,1.3,1.2,col,0,2.0,-3.9);
  box(body,3.2,.1,1,col,0,1.4,-3.9);
  box(body,.9,.4,.9,0x1b2430,0,2.0,2.4);
  const p=new THREE.Group(); p.position.set(0,1.4,5.0); body.add(p); c.prop=p;
  part(p,new THREE.BoxGeometry(.1,2.2,.1),0x222222,0,0,0); part(p,new THREE.BoxGeometry(2.2,.1,.1),0x222222,0,0,0);
  lights.push(flasher(box(body,.25,.2,.25,0xff2020,-5,1.1,.4,true),0xff2020,0x551010,0));
  lights.push(flasher(box(body,.25,.2,.25,0x22ff66,5,1.1,.4,true),0x22ff66,0x0f5a2a,1));
}
function makeCar(sp,color){
  const g=new THREE.Group(), body=new THREE.Group(), cock=new THREE.Group(); g.add(body,cock);
  const k=KINDS[sp.kind], col=color??sp.color, lights=[];
  const brakeM=new THREE.MeshBasicMaterial({color:0x5a0808}), revM=new THREE.MeshBasicMaterial({color:0x555555});
  const fx={brake:brakeM,rev:revM};
  const wg=new THREE.CylinderGeometry(k.wr,k.wr,.42,12).rotateZ(Math.PI/2);
  const wgSmall=new THREE.CylinderGeometry(k.wr,k.wr,.42,12).rotateZ(Math.PI/2);
  const addWheel=(x,z)=>{const w=new THREE.Mesh(wg,mat(0x151515)); w.position.set(x,k.wr,z); body.add(w); return w;};
  let c={};
  if(sp.mode==='foot') buildFoot(col,body);
  else if(sp.mode==='boat') buildBoat(col,body);
  else if(sp.mode==='plane') buildPlane(col,body,c,lights);
  else if(sp.kind==='bike') buildBike(col,body,addWheel,fx);
  else buildCar(sp,col,body,cock,k,addWheel,fx,lights);
  // cockpit: dash, steering wheel, roof lining (only shown in the inside view)
  const roofY=k.y0+k.bh+k.ch, cy=k.y0+k.bh+k.ch/2, dz=k.cz+k.cl/2-.35;
  if(!sp.simple){
    box(cock,k.cw,.34,.5,0x16181d,0,k.y0+k.bh+.05,dz+.1);
    box(cock,k.cw,.07,k.cl*.9,0x23262d,0,roofY-.03,k.cz);
    for(const x of [-1,1]) box(cock,.07,k.ch,.09,0x23262d,x*k.cw/2,cy,dz-.15);
    const wheel=new THREE.Mesh(new THREE.TorusGeometry(.19,.025,6,16),mat(0x111111));
    wheel.position.set(-.42,k.y0+k.bh+.22,dz-.18); wheel.rotation.x=-1.05; cock.add(wheel);
  }
  cock.visible=false;
  const eye=sp.simple?[0,roofY,k.cz+.4]:[-.42,roofY-.42,k.cz+.35];
  const hood=[0,roofY-.1,k.cz+k.cl/2+.55];
  scene.add(g);
  return Object.assign({mesh:g,body,cock,sp,lamps:fx,lights,prop:c.prop,braking:false,eye,hoodPos:hood,x:0,y:0,z:0,vx:0,vz:0,vy:0,h:0,air:0,drift:false,
    gear:1,shift:0,rpm:sp.idle||0,thr:0,fuel:1,rev:false,pitch:0,roll:0,throttle:0,spd:0},{});
}
let vehIdx=clamp(save.veh|0,0,VEH.length-1);
const player=makeCar(VEH[vehIdx]);
const tesla=makeCar(TESLA);
function place(c,x,z,h){
  Object.assign(c,{x,z,h,y:0,vx:0,vz:0,vy:0,air:0,drift:false,gear:1,shift:0,thr:0,rev:false});
  c.mesh.position.set(x,0,z); c.mesh.rotation.set(0,h,0);
}
function setVehicle(i){
  vehIdx=i; save.veh=i; persist();
  scene.remove(player.mesh);
  const f=player.fuel, c=makeCar(VEH[i]);
  Object.assign(player,c); player.fuel=1; player.siren=false;
}
