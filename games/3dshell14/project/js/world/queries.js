'use strict';
function closestOnSeg(x,z,s){
  const dx=s.b.x-s.a.x, dz=s.b.z-s.a.z;
  const t=clamp(((x-s.a.x)*dx+(z-s.a.z)*dz)/(s.len*s.len),0,1);
  const px=s.a.x+dx*t, pz=s.a.z+dz*t;
  return {x:px,z:pz,d:Math.hypot(x-px,z-pz),s,t};
}
function nearestRoad(x,z){
  let best=null;
  for(const s of segs){const c=closestOnSeg(x,z,s);if(!best||c.d<best.d)best=c;}
  return best;
}

/* ===== SPATIAL GRIDS ===== */
const CELL=50, CLEAR_R=90;
const ck=(i,j)=>(i+90)*256+(j+90);
function gridAdd(map,item,x0,z0,x1,z1){
  for(let i=Math.floor(x0/CELL);i<=Math.floor(x1/CELL);i++)
    for(let j=Math.floor(z0/CELL);j<=Math.floor(z1/CELL);j++){
      const k=ck(i,j); let a=map.get(k);
      if(!a){a=[];map.set(k,a);}
      a.push(item);
    }
}
const roadGrid=new Map();
for(const s of segs){
  const x0=Math.min(s.a.x,s.b.x)-CLEAR_R, x1=Math.max(s.a.x,s.b.x)+CLEAR_R;
  const z0=Math.min(s.a.z,s.b.z)-CLEAR_R, z1=Math.max(s.a.z,s.b.z)+CLEAR_R;
  for(let i=Math.floor(x0/CELL);i<=Math.floor(x1/CELL);i++)
    for(let j=Math.floor(z0/CELL);j<=Math.floor(z1/CELL);j++)
      if(segDist((i+.5)*CELL,(j+.5)*CELL,s)<CLEAR_R+CELL*.71){
        const k=ck(i,j); let a=roadGrid.get(k);
        if(!a){a=[];roadGrid.set(k,a);}
        a.push(s);
      }
}
// distance from the nearest road edge, 999 when no road is within about 90
function roadClear(x,z){
  const a=roadGrid.get(ck(Math.floor(x/CELL),Math.floor(z/CELL)));
  let m=999;
  if(a) for(const s of a){const d=segDist(x,z,s)-s.w/2; if(d<m)m=d;}
  return m;
}
function roadAt(x,z){
  const a=roadGrid.get(ck(Math.floor(x/CELL),Math.floor(z/CELL)));
  if(a) for(const s of a) if(segDist(x,z,s)<s.w/2+1) return s;
  return null;
}
const lotGrid=new Map();
function inLot(x,z){
  const a=lotGrid.get(ck(Math.floor(x/CELL),Math.floor(z/CELL)));
  if(a) for(const o of a){
    const dx=x-o.x,dz=z-o.z;
    if(Math.abs(dx*o.cs-dz*o.sn)<o.hw&&Math.abs(dx*o.sn+dz*o.cs)<o.hd) return true;
  }
  return false;
}
function surfaceAt(x,z){
  const s=roadAt(x,z);
  if(s) return s.type==='dirt'?'dirt':'asphalt';
  if(inLot(x,z)) return 'asphalt';
  if(trackNear(x,z)) return 'asphalt';
  if(x<0&&z<0) return 'pave';
  if(x>=0&&z<0) return 'grass';
  return 'sand';
}
function route(from,to){
  const dist=new Float64Array(nodes.length).fill(Infinity), prev=new Int32Array(nodes.length).fill(-1);
  const h=[[0,from]]; dist[from]=0;
  const push=e=>{h.push(e);let i=h.length-1;while(i>0){const p=(i-1)>>1;if(h[p][0]<=h[i][0])break;[h[p],h[i]]=[h[i],h[p]];i=p;}};
  const pop=()=>{const t=h[0],l=h.pop();if(h.length){h[0]=l;let i=0;for(;;){let m=i,a=2*i+1,b=a+1;if(a<h.length&&h[a][0]<h[m][0])m=a;if(b<h.length&&h[b][0]<h[m][0])m=b;if(m===i)break;[h[m],h[i]]=[h[i],h[m]];i=m;}}return t;};
  while(h.length){
    const [d,u]=pop(); if(d>dist[u]) continue; if(u===to) break;
    for(const [v,l] of nodes[u].links) if(d+l<dist[v]){dist[v]=d+l;prev[v]=u;push([dist[v],v]);}
  }
  const out=[nodes[to]];
  for(let u=to;u!==from&&prev[u]>=0;u=prev[u]) out.unshift(nodes[prev[u]]);
  return out;
}
