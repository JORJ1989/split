// Starter models for Print Studio. Every builder returns a THREE.BufferGeometry in millimetres (Y up).
import * as THREE from './three.module.min.js';
const S=100; // game units -> mm
function merge(parts){
 const pos=[],nor=[],idx=[];let base=0;
 for(const g of parts){const p=g.attributes.position,n=g.attributes.normal;for(let i=0;i<p.count;i++){pos.push(p.getX(i),p.getY(i),p.getZ(i));nor.push(n.getX(i),n.getY(i),n.getZ(i))}
  if(g.index)for(let i=0;i<g.index.count;i++)idx.push(g.index.getX(i)+base);else for(let i=0;i<p.count;i++)idx.push(i+base);base+=p.count}
 const out=new THREE.BufferGeometry();out.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));out.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3));out.setIndex(idx);return out;
}
const at=(g,x,y,z,rx=0,ry=0,rz=0)=>{g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x,y,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(rx,ry,rz)),new THREE.Vector3(1,1,1)));return g};
const fin=()=>{const s=new THREE.Shape();s.moveTo(0,0);s.lineTo(.32,.03);s.lineTo(.23,.42);s.lineTo(.09,.34);s.closePath();const g=new THREE.ExtrudeGeometry(s,{depth:.075,bevelEnabled:true,bevelSegments:1,steps:1,bevelSize:.025,bevelThickness:.025});g.translate(0,.1,-.0375);return g};
function finish(parts){const g=merge(parts);g.scale(S,S,S);return g}

const BUILDERS={
 rocket(){const p=[at(new THREE.CylinderGeometry(.25,.29,.86,36),0,.46,0),at(new THREE.ConeGeometry(.25,.38,36),0,1.08,0),at(new THREE.CylinderGeometry(.06,.06,.08,20),0,.05,0)];
  for(let i=0;i<3;i++)p.push(at(fin(),0,0,0,0,i*Math.PI*2/3,0));p.push(at(new THREE.TorusGeometry(.09,.035,10,28),0,.67,.245));return finish(p)},
 vase(){const pts=[[.02,.03],[.27,.03],[.39,.08],[.46,.2],[.52,.42],[.58,.65],[.53,.82],[.43,1.02],[.31,1.2],[.27,1.4],[.29,1.48],[.22,1.48],[.21,1.38],[.25,1.2],[.36,1],[.46,.8],[.49,.64],[.43,.44],[.37,.25],[.30,.16],[.02,.16]].map(p=>new THREE.Vector2(...p));return finish([new THREE.LatheGeometry(pts,56)])},
 robot(){const p=[at(new THREE.CylinderGeometry(.28,.34,.44,24),0,.32,0),at(new THREE.CapsuleGeometry(.27,.34,6,18),0,.9,0),at(new THREE.SphereGeometry(.22,24,18),0,1.25,0),at(new THREE.CylinderGeometry(.045,.045,.22,14),0,1.51,0)];
  for(const x of [-.34,.34]){p.push(at(new THREE.CylinderGeometry(.1,.1,.12,20),x,.96,0,0,0,Math.PI/2),at(new THREE.CapsuleGeometry(.085,.32,4,12),x*1.12,.58,0),at(new THREE.BoxGeometry(.23,.13,.31),x*1.14,.12,.02),at(new THREE.SphereGeometry(.08,18,14),x*1.16,.79,0))}
  return finish(p)},
 planter(){const pts=[[.35,0],[.39,.05],[.48,.52],[.53,.58],[.53,.68],[.44,.68],[.42,.57],[.33,.12],[.3,.09]].map(p=>new THREE.Vector2(...p));const p=[new THREE.LatheGeometry(pts,6),at(new THREE.CylinderGeometry(.4,.36,.06,6),0,.56,0)];
  for(let i=0;i<7;i++){const a=i*Math.PI*2/7,r=i===0?0:.15;p.push(at(new THREE.ConeGeometry(.12,.48,12),Math.cos(a)*r,.87,Math.sin(a)*r,Math.sin(a)*.48,0,Math.cos(a)*-.48))}p.push(at(new THREE.ConeGeometry(.1,.42,12),0,.92,0));return finish(p)},
 gear(){const shape=new THREE.Shape(),teeth=14;for(let i=0;i<teeth*4;i++){const a=i*Math.PI*2/(teeth*4),r=(i%4===0||i%4===3)?.43:.52,x=Math.cos(a)*r,z=Math.sin(a)*r;if(!i)shape.moveTo(x,z);else shape.lineTo(x,z)}shape.closePath();const hole=new THREE.Path();hole.absarc(0,0,.13,0,Math.PI*2,true);shape.holes.push(hole);
  const mk=()=>{const g=new THREE.ExtrudeGeometry(shape,{depth:.17,bevelEnabled:true,bevelSegments:2,steps:1,bevelSize:.025,bevelThickness:.025,curveSegments:2});g.rotateX(-Math.PI/2);return g};
  return finish([at(mk(),0,.1,0),at(mk(),.38,.08,.3,0,.22,0),at(new THREE.CylinderGeometry(.1,.1,.32,24),0,.28,0)])},
 cube(){return new THREE.BoxGeometry(20,20,20)},
 cylinder(){return new THREE.CylinderGeometry(12,12,30,64)},
 sphere(){return new THREE.SphereGeometry(15,48,32)},
 cone(){return new THREE.ConeGeometry(14,30,64)},
 pyramid(){return new THREE.ConeGeometry(18,24,4)},
 torus(){return new THREE.TorusGeometry(14,5,24,56)},
};
export const LIBRARY=[
 {id:'rocket',name:'Orbital rocket',group:'Print Lab'},{id:'vase',name:'Ribbed vase',group:'Print Lab'},{id:'robot',name:'Pocket bot',group:'Print Lab'},{id:'planter',name:'Succulent pot',group:'Print Lab'},{id:'gear',name:'Planetary gear',group:'Print Lab'},
 {id:'cube',name:'Cube 20 mm',group:'Shapes'},{id:'cylinder',name:'Cylinder',group:'Shapes'},{id:'sphere',name:'Sphere',group:'Shapes'},{id:'cone',name:'Cone',group:'Shapes'},{id:'pyramid',name:'Pyramid',group:'Shapes'},{id:'torus',name:'Ring',group:'Shapes'}];
export const buildLibraryGeometry=id=>BUILDERS[id]();
