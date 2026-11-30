'use strict';
/* ===== ROAD DATA ===== */
const nodes=[], segs=[], ids={};
function node(x,z){
  const k=x+','+z;
  if(ids[k]===undefined){ids[k]=nodes.length;nodes.push({i:nodes.length,x,z,links:[],w:0,type:'road'});}
  return ids[k];
}
function wpath(list,type='road',walk=false){          // world-unit coordinates
  for(let i=1;i<list.length;i++){
    const a=node(...list[i-1]), b=node(...list[i]), A=nodes[a], B=nodes[b];
    const len=Math.hypot(B.x-A.x,B.z-A.z), w=WIDTH[type];
    if(len<1||A.links.some(l=>l[0]===b)) continue;
    segs.push({a:A,b:B,len,w,type,walk});
    A.links.push([b,len]); B.links.push([a,len]);
    for(const n of [A,B]) if(w>n.w){n.w=w;n.type=type;}
  }
}
const path=(list,type,walk)=>wpath(list.map(([x,z])=>[x*K,z*K]),type,walk);   // old map units, scaled by K

// ring road and the two main axes
path([[-700,-700],[0,-750],[700,-700],[750,0],[700,700],[0,750],[-700,700],[-750,0],[-700,-700]],'ring');
path([[0,-750],[0,-540]]);
path([[-750,0],[-540,0]]);
path([[0,0],[0,375],[0,750]]);
wpath([[0,0],[300,0],[588,0],[375*K,0],[1260,0],[1380,0],[1500,0],[1620,0],[750*K,0]]);

// downtown: 12 x 12 blocks, avenues every third line
for(let k=0;k<=12;k++){
  const type=k%3===0?'road':'street', h=[], v=[];
  for(let j=0;j<=12;j++){h.push([-GP*j,-GP*k]);v.push([-GP*k,-GP*j]);}
  wpath(h,type,true); wpath(v,type,true);
}
path([[-700,-700],[-540,-540]]);

// countryside: winding road, branch, town grid, links and farm lanes
path([[700,-700],[560,-560],[380,-610],[220,-520],[300,-340],[520,-280],[500,-120],[375,0]]);
path([[220,-520],[100,-420],[0,-405]]);
const MX=[720,816,912,1008], MZ=[-540,-444,-348,-252];
for(const z of MZ) wpath(MX.map(x=>[x,z]),'street',true);
for(const x of MX) wpath(MZ.map(z=>[x,z]),'street',true);
wpath([[1008,-540],[1170,-630]]);
wpath([[1008,-252],[1125,-270]]);
wpath([[720,-252],[0,-GP*3]]);
wpath([[675,-765],[430,-700],[300,-520]],'street');
wpath([[1260,-1260],[1500,-1000],[1650,-790]],'street');

// desert: dirt loop and spur, town grid, industrial grid
path([[375,0],[520,160],[620,400],[480,560],[260,500],[120,390],[0,375]],'dirt');
path([[620,400],[700,700]],'dirt');
const DX=[300,396,492,588], DZ=[180,276,372,468];
for(const z of DZ) wpath(DX.map(x=>[x,z]),'street',true);
for(const x of DX) wpath(DZ.map(z=>[x,z]),'street',true);
wpath([[300,180],[300,0]]);
wpath([[588,180],[588,0]]);
const IX=[1260,1380,1500,1620], IZ=[0,150,300,450];
for(const z of IZ.slice(1)) wpath(IX.map(x=>[x,z]));
for(const x of IX) wpath(IZ.map(z=>[x,z]));

// coast: coast road, spur, town grid, shore drive
path([[0,375],[-200,450],[-420,560],[-600,430],[-620,220],[-540,0]]);
path([[-420,560],[-700,700]]);
const SX=[5,6,7,8,9].map(k=>-GP*k), SZ=[250,346,442,538];
for(const z of SZ) wpath(SX.map(x=>[x,z]),'street',true);
for(const x of SX) wpath(SZ.map(z=>[x,z]),'street',true);
wpath([[-GP*6,250],[-GP*6,0]]);
wpath([[-GP*8,250],[-GP*8,0]]);
wpath([[-700*K,700*K],[-1450,1800],[-900,1840],[-400,1830],[0,750*K]]);

// dense grids: stitched into whatever older roads they cross
function stitchGrid(lines){
  const old=segs.slice(), r3=v=>Math.round(v*1000)/1000;
  const hs=lines.filter(L=>L.h), vs=lines.filter(L=>!L.h);
  const splits=new Map();
  for(const L of lines){
    L.pts=[];
    for(const s of old){
      const [a0,a1,b0,b1]=L.h?[s.a.z,s.b.z,s.a.x,s.b.x]:[s.a.x,s.b.x,s.a.z,s.b.z];
      if(a0===a1) continue;
      const t=(L.c-a0)/(a1-a0); if(t<0||t>1) continue;
      let u=b0+t*(b1-b0); if(u<L.lo-.5||u>L.hi+.5) continue;
      let P=L.h?[r3(u),L.c]:[L.c,r3(u)];
      if(t*s.len<1.5) P=[s.a.x,s.a.z]; else if((1-t)*s.len<1.5) P=[s.b.x,s.b.z];
      else{ if(!splits.has(s)) splits.set(s,[]); splits.get(s).push({t,P}); }
      L.pts.push(P);
    }
  }
  for(const [s,list] of splits){
    segs.splice(segs.indexOf(s),1);
    for(const n of [s.a,s.b]) n.links=n.links.filter(l=>l[0]!==(n===s.a?s.b.i:s.a.i));
    list.sort((p,q)=>p.t-q.t);
    wpath([[s.a.x,s.a.z],...list.map(q=>q.P),[s.b.x,s.b.z]],s.type,s.walk);
  }
  for(const L of lines){
    const cross=(L.h?vs:hs).filter(M=>M.c>=L.lo-.5&&M.c<=L.hi+.5&&L.c>=M.lo-.5&&L.c<=M.hi+.5);
    const gridPts=cross.map(M=>L.h?[M.c,L.c]:[L.c,M.c]);
    const all=[...gridPts,...L.pts,L.h?[L.lo,L.c]:[L.c,L.lo],L.h?[L.hi,L.c]:[L.c,L.hi]], k=L.h?0:1;
    all.sort((p,q)=>p[k]-q[k]);
    const uniq=all.filter((p,i)=>!i||Math.abs(p[0]-all[i-1][0])>.01||Math.abs(p[1]-all[i-1][1])>.01);
    wpath(uniq,L.type,true);
  }
}
function gridLines(x0,x1,z0,z1,px,pz,avx,avz){
  const L=[];
  let j=0; for(let z=z0;z<=z1+.1;z+=pz,j++) L.push({h:true,c:Math.round(z*1000)/1000,lo:x0,hi:x1,type:j%avz===0?'road':'street'});
  let i=0; for(let x=x0;x<=x1+.1;x+=px,i++) L.push({h:false,c:Math.round(x*1000)/1000,lo:z0,hi:z1,type:i%avx===0?'road':'street'});
  return L;
}
// coast metro (bottom-left): old 14x14 block, plus a finer infill and extension over the whole quarter
stitchGrid([
  ...gridLines(-GP*14,0,250,250+96*13,GP,96,4,4),
]);
stitchGrid(gridLines(-1950,-60,60,1840,64,64,4,4));       // coast sprawl over the whole quarter
// desert (bottom-right): a dense lattice of streets and highways
stitchGrid(gridLines(60,1950,60,1950,72,72,4,4));
// countryside (top-right): a dense rural lattice
stitchGrid(gridLines(100,1950,-1950,-60,64,64,4,4));

// distance from a point to a road segment (used while carving water, so it lives here)
function segDist(x,z,s){
  const dx=s.b.x-s.a.x, dz=s.b.z-s.a.z;
  let t=((x-s.a.x)*dx+(z-s.a.z)*dz)/(s.len*s.len); t=t<0?0:t>1?1:t;
  return Math.hypot(x-s.a.x-dx*t,z-s.a.z-dz*t);
}
