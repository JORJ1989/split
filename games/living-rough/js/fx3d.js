/** Things in your hands and small particle effects, attached to a figure. */
import * as THREE from 'three';
const PROPS={cup:[.09,.11,.09,0xf0f0f0],bowl:[.2,.08,.2,0xd8d0c0],book:[.2,.04,.28,0x7a3a2a],box:[.5,.4,.4,0xb8905a],sign:[.42,.3,.03,0xb8905a],cloth:[.2,.03,.2,0xe8e0a0],cards:[.14,.02,.2,0xf4f4f4],harp:[.16,.04,.05,0x9a9aa8],pen:[.02,.14,.02,0x2a3a8a],fork:[.02,.16,.02,0xc0c0c0]};
export function addProp(F,kind){
  const p=PROPS[kind];if(!p)return null;
  const m=new THREE.Mesh(new THREE.BoxGeometry(p[0],p[1],p[2]),new THREE.MeshStandardMaterial({color:p[3],roughness:.8}));
  if(kind==='box'){m.position.set(0,1.05,.42);F.g.add(m);}else if(kind==='sign'){m.position.set(0,1.02,.55);F.g.add(m);}else if(F.eR){m.position.set(0,-.36,.07);F.eR.add(m);}else{m.position.set(0,-.62,.08);F.aR.add(m);}
  return m;
}
export function removeProp(m){if(!m)return;if(m.parent)m.parent.remove(m);m.geometry.dispose();m.material.dispose();}
/** kind: 'water' (shower), 'tap' (sink), 'steam' (hot drink). Returns {update(dt)}. */
export function addFx(F,kind){
  const n=kind==='water'?60:kind==='tap'?16:8,P=new Float32Array(n*3),R=Math.random;
  const seed=i=>{if(kind==='water'){P[i*3]=(R()-.5)*.7;P[i*3+1]=R()*2.2;P[i*3+2]=(R()-.5)*.7;}else if(kind==='tap'){P[i*3]=(R()-.5)*.15;P[i*3+1]=.85+R()*.35;P[i*3+2]=.5+(R()-.5)*.1;}else{P[i*3]=.25+(R()-.5)*.1;P[i*3+1]=.6+R()*.5;P[i*3+2]=.45+(R()-.5)*.1;}};
  for(let i=0;i<n;i++)seed(i);
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(P,3));
  const pts=new THREE.Points(geo,new THREE.PointsMaterial({color:kind==='steam'?0xffffff:0xbfe4ff,size:kind==='steam'?.09:.05,transparent:true,opacity:kind==='steam'?.4:.85,depthWrite:false}));
  pts.frustumCulled=false;F.g.add(pts);
  return {pts,update(dt){for(let i=0;i<n;i++){if(kind==='steam'){P[i*3+1]+=.35*dt;if(P[i*3+1]>1.2)seed(i);}else{P[i*3+1]-=(kind==='water'?4:2)*dt;if(P[i*3+1]<(kind==='water'?0:.8))P[i*3+1]=kind==='water'?2.2:1.2;}}geo.attributes.position.needsUpdate=true;}};
}
export function removeFx(f){if(!f)return;if(f.pts.parent)f.pts.parent.remove(f.pts);f.pts.geometry.dispose();f.pts.material.dispose();}
