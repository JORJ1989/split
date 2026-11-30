'use strict';
/* ===== BAKED WORLD GEOMETRY =====
   Everything static is merged into per-chunk meshes (one per material) so the
   world stays at a few dozen draw calls even with thousands of buildings. */
const MATDEF={solid:{uv:0,cast:1},win:{uv:1,cast:1},sign:{uv:1,cast:0},road:{uv:0,cast:0},lot:{uv:0,cast:0},paint:{uv:0,cast:0}};
const off=(f)=>({polygonOffset:true,polygonOffsetFactor:f,polygonOffsetUnits:f});
const MATS={
  solid:new THREE.MeshLambertMaterial({vertexColors:true}),
  win:new THREE.MeshLambertMaterial({vertexColors:true,map:winTex}),
  sign:new THREE.MeshBasicMaterial({map:signTex}),
  road:new THREE.MeshLambertMaterial({vertexColors:true,...off(-1)}),
  lot:new THREE.MeshLambertMaterial({vertexColors:true,...off(-2)}),
  paint:new THREE.MeshLambertMaterial({vertexColors:true,...off(-4)})
};
const lin=c=>c<=.04045?c/12.92:Math.pow((c+.055)/1.055,2.4);
const colCache=new Map();
function rgb(hex){
  let c=colCache.get(hex);
  if(!c){c=[lin((hex>>16&255)/255),lin((hex>>8&255)/255),lin((hex&255)/255)];colCache.set(hex,c);}
  return c;
}
function jit(hex){const c=rgb(hex),f=.93+rnd()*.14;return [c[0]*f,c[1]*f,c[2]*f];}

const CH=400, chunks=new Map();
function acc(name,x,z){
  const k=Math.floor(x/CH)+','+Math.floor(z/CH);
  let c=chunks.get(k); if(!c){c={};chunks.set(k,c);}
  return c[name]||(c[name]={p:[],n:[],c:[],u:[],i:[],cnt:0,uv:MATDEF[name].uv});
}
function quad(a,P,n,col,UV){
  const b=a.cnt;
  for(let i=0;i<4;i++){
    a.p.push(P[i][0],P[i][1],P[i][2]); a.n.push(n[0],n[1],n[2]); a.c.push(col[0],col[1],col[2]);
    if(a.uv) a.u.push(UV?UV[i][0]:.03,UV?UV[i][1]:.03);
  }
  a.i.push(b,b+1,b+2,b,b+2,b+3); a.cnt+=4;
}
// flat-shaded triangle; `out` is a point inside the solid so the normal always faces away from it
function tri(a,p0,p1,p2,col,out){
  const ux=p1[0]-p0[0],uy=p1[1]-p0[1],uz=p1[2]-p0[2],vx=p2[0]-p0[0],vy=p2[1]-p0[1],vz=p2[2]-p0[2];
  let nx=uy*vz-uz*vy, ny=uz*vx-ux*vz, nz=ux*vy-uy*vx;
  const l=Math.hypot(nx,ny,nz); if(l<1e-9) return;
  nx/=l; ny/=l; nz/=l;
  const mx=(p0[0]+p1[0]+p2[0])/3-out[0], my=(p0[1]+p1[1]+p2[1])/3-out[1], mz=(p0[2]+p1[2]+p2[2])/3-out[2];
  let A=p1,B=p2;
  if(nx*mx+ny*my+nz*mz<0){A=p2;B=p1;nx=-nx;ny=-ny;nz=-nz;}
  const b=a.cnt;
  for(const p of [p0,A,B]){
    a.p.push(p[0],p[1],p[2]); a.n.push(nx,ny,nz); a.c.push(col[0],col[1],col[2]);
    if(a.uv) a.u.push(.03,.03);
  }
  a.i.push(b,b+1,b+2); a.cnt+=3;
}
function addBox(name,cx,cy,cz,w,h,d,ry,col,bottom){
  const a=acc(name,cx,cz), c=Math.cos(ry), s=Math.sin(ry), hx=w/2, hy=h/2, hz=d/2;
  const W=(x,y,z)=>[cx+x*c+z*s,cy+y,cz-x*s+z*c];
  const nv=Math.max(1,Math.round(h/WIN_H)), nx=Math.max(1,Math.round(d/WIN_W)), nz=Math.max(1,Math.round(w/WIN_W));
  const faces=[
    [[hx,-hy,hz],[hx,-hy,-hz],[hx,hy,-hz],[hx,hy,hz],[1,0,0],nx],
    [[-hx,-hy,-hz],[-hx,-hy,hz],[-hx,hy,hz],[-hx,hy,-hz],[-1,0,0],nx],
    [[-hx,hy,hz],[hx,hy,hz],[hx,hy,-hz],[-hx,hy,-hz],[0,1,0],0],
    [[-hx,-hy,hz],[hx,-hy,hz],[hx,hy,hz],[-hx,hy,hz],[0,0,1],nz],
    [[hx,-hy,-hz],[-hx,-hy,-hz],[-hx,hy,-hz],[hx,hy,-hz],[0,0,-1],nz]];
  if(bottom) faces.push([[-hx,-hy,-hz],[hx,-hy,-hz],[hx,-hy,hz],[-hx,-hy,hz],[0,-1,0],0]);
  for(const f of faces){
    const n=f[4], u=f[5];
    quad(a,[W(...f[0]),W(...f[1]),W(...f[2]),W(...f[3])],[n[0]*c+n[2]*s,n[1],-n[0]*s+n[2]*c],col,u?[[0,0],[u,0],[u,nv],[0,nv]]:null);
  }
}
function addRoof(cx,cy,cz,w,h,d,ry,col){            // four-sided pyramid, base at cy
  const a=acc('solid',cx,cz), c=Math.cos(ry), s=Math.sin(ry), hx=w/2, hz=d/2;
  const W=(x,y,z)=>[cx+x*c+z*s,cy+y,cz-x*s+z*c];
  const B=[W(-hx,0,hz),W(hx,0,hz),W(hx,0,-hz),W(-hx,0,-hz)], A=W(0,h,0), mid=W(0,h*.3,0);
  for(let i=0;i<4;i++) tri(a,B[i],B[(i+1)%4],A,col,mid);
}
function addCyl(name,cx,y0,cz,r,h,col,seg){
  const a=acc(name,cx,cz), mid=[cx,y0+h/2,cz];
  for(let i=0;i<seg;i++){
    const a0=i/seg*TAU, a1=(i+1)/seg*TAU;
    const p0=[cx+Math.cos(a0)*r,y0,cz+Math.sin(a0)*r], p1=[cx+Math.cos(a1)*r,y0,cz+Math.sin(a1)*r];
    const q0=[p0[0],y0+h,p0[2]], q1=[p1[0],y0+h,p1[2]];
    tri(a,p0,p1,q1,col,mid); tri(a,p0,q1,q0,col,mid); tri(a,[cx,y0+h,cz],q0,q1,col,mid);
  }
}
function addCone(cx,y0,cz,r,h,col,seg){
  const a=acc('solid',cx,cz), ap=[cx,y0+h,cz], mid=[cx,y0+h*.3,cz];
  for(let i=0;i<seg;i++){
    const a0=i/seg*TAU, a1=(i+1)/seg*TAU;
    tri(a,[cx+Math.cos(a0)*r,y0,cz+Math.sin(a0)*r],[cx+Math.cos(a1)*r,y0,cz+Math.sin(a1)*r],ap,col,mid);
  }
}
function addFlat(name,cx,y,cz,w,d,ry,col){
  const a=acc(name,cx,cz), c=Math.cos(ry), s=Math.sin(ry), hx=w/2, hz=d/2;
  const W=(x,z)=>[cx+x*c+z*s,y,cz-x*s+z*c];
  quad(a,[W(-hx,hz),W(hx,hz),W(hx,-hz),W(-hx,-hz)],[0,1,0],col,null);
}
function addDisc(name,cx,y,cz,r,col,seg){
  const a=acc(name,cx,cz);
  for(let i=0;i<seg;i++){
    const a0=i/seg*TAU, a1=(i+1)/seg*TAU;
    tri(a,[cx,y,cz],[cx+Math.cos(a0)*r,y,cz+Math.sin(a0)*r],[cx+Math.cos(a1)*r,y,cz+Math.sin(a1)*r],col,[cx,y-1,cz]);
  }
}
function addSign(cx,cy,cz,w,h,ry,label){
  const i=LABEL_IDX[label]; if(i===undefined) return;
  const a=acc('sign',cx,cz), c=Math.cos(ry), s=Math.sin(ry), hx=w/2, hy=h/2, v0=1-(i+1)/NL, v1=1-i/NL;
  const W=(x,y,z)=>[cx+x*c+z*s,cy+y,cz-x*s+z*c], uv=[[0,v0],[1,v0],[1,v1],[0,v1]], white=[1,1,1];
  quad(a,[W(-hx,-hy,.1),W(hx,-hy,.1),W(hx,hy,.1),W(-hx,hy,.1)],[s,0,c],white,uv);
  quad(a,[W(hx,-hy,-.1),W(-hx,-hy,-.1),W(-hx,hy,-.1),W(hx,hy,-.1)],[-s,0,-c],white,uv);
}

// collision data shared with the physics code: oriented boxes and circles
const solids=new Map();
function addSolid(x,z,hw,hd,ry,h){
  const o={x,z,hw,hd,cs:Math.cos(ry),sn:Math.sin(ry),h};
  const ex=Math.abs(o.cs)*hw+Math.abs(o.sn)*hd, ez=Math.abs(o.sn)*hw+Math.abs(o.cs)*hd;
  gridAdd(solids,o,x-ex,z-ez,x+ex,z+ez);
}
function addCircle(x,z,r,h){gridAdd(solids,{x,z,r,h},x-r,z-r,x+r,z+r);}

const meshes=[];
function finalizeChunks(){
  let verts=0;
  for(const c of chunks.values()) for(const name in c){
    const a=c[name], g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(a.p,3));
    g.setAttribute('normal',new THREE.Float32BufferAttribute(a.n,3));
    g.setAttribute('color',new THREE.Float32BufferAttribute(a.c,3));
    if(a.uv) g.setAttribute('uv',new THREE.Float32BufferAttribute(a.u,2));
    g.setIndex(a.i);
    g.computeBoundingSphere();
    const m=new THREE.Mesh(g,MATS[name]);
    m.castShadow=!!MATDEF[name].cast; m.receiveShadow=true;
    scene.add(m); meshes.push(m); verts+=a.cnt;
  }
  return verts;
}
// hide chunks that are further away than the fog can show
function cullMeshes(){
  const cx=camera.position.x, cz=camera.position.z;
  for(const m of meshes){
    const b=m.geometry.boundingSphere;
    m.visible=Math.hypot(b.center.x-cx,b.center.z-cz)<1000+b.radius;
  }
}
