import * as THREE from './three.module.min.js';
import {buildGcode,parseGcode} from './gcode.js';
const materialFor=color=>new THREE.MeshPhysicalMaterial({color,roughness:.28,metalness:.04,clearcoat:.16,clearcoatRoughness:.4});
export function setGhost(model,enabled){
 if(!model)return;
 model.traverse(object=>{
  if(!object.isMesh)return;
  if(!object.userData.sourceMaterial)object.userData.sourceMaterial=object.material;
  if(enabled){
   if(!object.userData.ghostMaterial){const ghost=object.userData.sourceMaterial.clone();ghost.transparent=true;ghost.opacity=.065;ghost.depthWrite=false;ghost.side=THREE.DoubleSide;object.userData.ghostMaterial=ghost}
   object.material=object.userData.ghostMaterial;
  }else object.material=object.userData.sourceMaterial;
 });
}
export function createPrintPath(job,color){
 const segments=job.gcode?parseGcode(job.gcode,{origin:job.origin,flipY:job.flipY}):parseGcode(buildGcode(job));
 const geometry=new THREE.CylinderGeometry(1,1,1,6,1,false);
 const material=materialFor(color);
 const instances=new THREE.InstancedMesh(geometry,material,segments.length);
 instances.instanceMatrix.setUsage(THREE.StaticDrawUsage);
 const radius=job.gcode?0.0021:0.003,dummy=new THREE.Object3D(),up=new THREE.Vector3(0,1,0),direction=new THREE.Vector3(),rotation=new THREE.Quaternion();
 for(let i=0;i<segments.length;i++){
  const s=segments[i];direction.set(s.b.x-s.a.x,s.b.y-s.a.y,s.b.z-s.a.z);const length=direction.length();
  if(length<1e-5)continue;
  rotation.setFromUnitVectors(up,direction.normalize());
  dummy.position.set((s.a.x+s.b.x)/2,(s.a.y+s.b.y)/2,(s.a.z+s.b.z)/2);
  dummy.quaternion.copy(rotation);dummy.scale.set(radius,length+radius,radius);dummy.updateMatrix();instances.setMatrixAt(i,dummy.matrix);
 }
 instances.computeBoundingSphere();instances.count=0;
 return {mesh:instances,segments};
}
