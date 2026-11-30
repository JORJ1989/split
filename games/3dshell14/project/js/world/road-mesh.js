'use strict';
/* ===== ROADS, SIDEWALKS, MARKINGS ===== */
for(const s of segs){
  const ux=(s.b.x-s.a.x)/s.len, uz=(s.b.z-s.a.z)/s.len, ang=Math.atan2(ux,uz);
  addFlat('road',(s.a.x+s.b.x)/2,SEG_Y[s.type],(s.a.z+s.b.z)/2,s.w,s.len,ang,rgb(ROAD_COL[s.type]));
  if(s.type!=='dirt'&&!s.track) for(let d=14;d<s.len-12;d+=12)
    addFlat('paint',s.a.x+ux*d,.1,s.a.z+uz*d,.4,5,ang,rgb(0xf0e0a0));
  if(s.walk){
    const t0=s.a.w/2+1, t1=s.len-s.b.w/2-1, L=t1-t0;
    if(L>8) for(const side of [-1,1]){
      const tm=(t0+t1)/2, o=s.w/2+1.5;
      addFlat('lot',s.a.x+ux*tm-uz*side*o,.055,s.a.z+uz*tm+ux*side*o,3,L,ang,rgb(0xb2b5ba));
    }
  }
}
for(const n of nodes) if(n.type!=='track') addDisc('lot',n.x,.06,n.z,n.w/2,rgb(ROAD_COL[n.type]),18);

/* ===== RAMPS ===== */
const dirtSegs=segs.filter(s=>s.type==='dirt');
const ramps=[];
function rampBeside(s,t,side){
  const dx=(s.b.x-s.a.x)/s.len, dz=(s.b.z-s.a.z)/s.len;
  const px=s.a.x+(s.b.x-s.a.x)*t, pz=s.a.z+(s.b.z-s.a.z)*t, o=s.w/2+14;
  ramps.push({x:px-dz*side*o,z:pz+dx*side*o,h:Math.atan2(dx,dz),len:18,w:11,high:4});
}
rampBeside(dirtSegs[0],.45,1); rampBeside(dirtSegs[1],.5,-1); rampBeside(dirtSegs[2],.4,1);
rampBeside(dirtSegs[4],.5,-1); rampBeside(dirtSegs[6],.5,1);
for(const r of ramps){
  const w=r.w/2,L=r.len,H=r.high;
  const A=[-w,0,0],B=[w,0,0],C=[-w,0,L],D=[w,0,L],E=[-w,H,L],F=[w,H,L];
  const v=[A,B,F, A,F,E, C,D,F, C,F,E, A,C,E, B,D,F].flat();
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(v,3));
  g.computeVertexNormals();
  const m=new THREE.Mesh(g,mat(0xc0532d,{side:THREE.DoubleSide}));
  m.position.set(r.x,.02,r.z); m.rotation.y=r.h; m.castShadow=true; scene.add(m);
}
function rampHeight(x,z){
  for(const r of ramps){
    const dx=x-r.x,dz=z-r.z, u=dx*Math.sin(r.h)+dz*Math.cos(r.h), v=dx*Math.cos(r.h)-dz*Math.sin(r.h);
    if(u>=0&&u<=r.len&&Math.abs(v)<=r.w/2) return r.high*u/r.len;
  }
  return 0;
}

/* ===== GEM SPOTS: five per quarter, just off the road ===== */
const gemSpots=[];
{
  const rg=lcg(98765), bucket=[[],[],[],[]];
  for(const s of segs) if(s.type!=='ring'&&!s.track&&s.len>60) bucket[quadOf((s.a.x+s.b.x)/2,(s.a.z+s.b.z)/2)].push(s);
  for(let q=0;q<4;q++) for(let n=0;n<5;n++){
    const s=bucket[q][Math.floor(rg()*bucket[q].length)], t=.2+rg()*.6, side=rg()<.5?-1:1;
    const dx=(s.b.x-s.a.x)/s.len, dz=(s.b.z-s.a.z)/s.len, o=s.w/2+7+rg()*4;
    gemSpots.push([s.a.x+dx*s.len*t-dz*side*o, s.a.z+dz*s.len*t+dx*side*o]);
  }
}
