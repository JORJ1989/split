'use strict';
/* ===== PASSENGERS, BEACONS ===== */
const gems=gemSpots.map(([x,z],i)=>{
  const m=new THREE.Mesh(new THREE.OctahedronGeometry(2),mat(0xffd400,{emissive:0x886600}));
  m.position.set(x,2.5,z); m.visible=!save.gems.includes(i); scene.add(m); return m;
});
const beacons=EVENTS.map(e=>{
  const m=new THREE.Mesh(new THREE.CylinderGeometry(7,7,160,20,1,true),
    new THREE.MeshBasicMaterial({color:e.color,transparent:true,opacity:.35,side:THREE.DoubleSide,depthWrite:false,fog:false}));
  m.position.set(e.start.x,80,e.start.z); scene.add(m); return m;
});
const gate=new THREE.Mesh(new THREE.TorusGeometry(11,.8,8,32),new THREE.MeshBasicMaterial({color:0xffee22}));
gate.visible=false; scene.add(gate);
const destBeam=new THREE.Mesh(new THREE.CylinderGeometry(7,7,160,20,1,true),
  new THREE.MeshBasicMaterial({color:0xffee22,transparent:true,opacity:.4,side:THREE.DoubleSide,depthWrite:false,fog:false}));
destBeam.visible=false; scene.add(destBeam);
const people=EVENTS.map(e=>{
  const g=new THREE.Group();
  const body=new THREE.Mesh(new THREE.CylinderGeometry(.5,.6,1.6,8),mat(0xffcc66));
  body.position.y=1.4; body.castShadow=true; g.add(body);
  const head=new THREE.Mesh(new THREE.SphereGeometry(.45,12,10),mat(0xf2c7a0));
  head.position.y=2.7; head.castShadow=true; g.add(head);
  g.position.set(e.start.x+2.5,0,e.start.z+2.5); scene.add(g); return g;
});
const isEmerg=sp=>sp.role==='cop'||sp.role==='amb'||sp.role==='fire';
const waiting=EVENTS.map(()=>true), respawn=EVENTS.map(()=>0);
function claimPassenger(i){waiting[i]=false; respawn[i]=45;}
