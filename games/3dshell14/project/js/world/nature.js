'use strict';
/* ===== NATURE ===== */
function vnoise(x,z){
  const ix=Math.floor(x), iz=Math.floor(z), fx=x-ix, fz=z-iz;
  const h=(a,b)=>{const n=Math.sin(a*127.1+b*311.7)*43758.5453;return n-Math.floor(n);};
  const sx=fx*fx*(3-2*fx), sz=fz*fz*(3-2*fz);
  const a=h(ix,iz), b=h(ix+1,iz), c=h(ix,iz+1), d=h(ix+1,iz+1);
  return a+(b-a)*sx+(c-a)*sz+(a-b-c+d)*sx*sz;
}
function natureOK(x,z,r){
  if(roadClear(x,z)<r+2) return false;
  if(x<0&&z>WATER_Z-20) return false;
  for(const o of siteGrid.get(ck(Math.floor(x/CELL),Math.floor(z/CELL)))||[]) if(inFp(o,x,z,r+1)) return false;
  for(const g of gemSpots) if(Math.hypot(x-g[0],z-g[1])<r+4) return false;
  for(const p of ramps) if(Math.hypot(x-(p.x+Math.sin(p.h)*9),z-(p.z+Math.cos(p.h)*9))<r+24) return false;
  for(const e of EVENTS) if(Math.hypot(x-e.start.x,z-e.start.z)<r+14) return false;
  return true;
}
const fieldCols=[0x86b84a,0xa6c25a,0xc8b85c,0x6f9e45,0x9ab04e];
const cornIdx=PLANTS.findIndex(p=>p[0]==='Corn');
for(let i=0,n=0;i<900&&n<130;i++){
  const cx=rr(60,LAND-150), cz=rr(-LAND+150,-60), w=rr(60,130), d=rr(50,110);
  const f=fp(cx,cz,w,d,0); f.type='field';
  if(!siteOK(f)) continue;
  claim(f); n++;
  const col=pick(fieldCols);
  addFlat('lot',cx,.05,cz,w,d,0,rgb(col));
  mapRects.push({x:cx,z:cz,w,d,ry:0,c:'#8fb255',l:0});
  if(col===0x86b84a||col===0x6f9e45) for(let k=0;k<w*d/260;k++) putPlant(cornIdx,cx+rr(-w/2+3,w/2-3),cz+rr(-d/2+3,d/2-3),1);
}
function addRock(x,z,s){
  addRoof(x,0,z,3.8*s,2.6*s,3.2*s,rnd()*6,jit(0xa8805c));
  addCircle(x,z,1.7*s,2.4*s);
}
// street trees: every street in the downtown and coast grid gets a row of its quarter's species
for(const s of segs){
  if(s.type==='dirt'||s.type==='ring'||s.track) continue;
  const ux=(s.b.x-s.a.x)/s.len, uz=(s.b.z-s.a.z)/s.len, q=quadOf((s.a.x+s.b.x)/2,(s.a.z+s.b.z)/2);
  if(q===1) continue;
  for(let t=s.a.w/2+8;t<s.len-s.b.w/2-8;t+=rr(26,36)) for(const side of [-1,1]){
    if(rnd()<.35) continue;
    const o=s.w/2+3.6, x=s.a.x+ux*t-uz*side*o, z=s.a.z+uz*t+ux*side*o;
    if(natureOK(x,z,1.2)) plantTree(x,z,rr(.8,1.1));
  }
}
for(let i=0;i<9000;i++){                                   // countryside forests
  const x=rr(40,LAND-70), z=rr(-LAND+70,-40);
  if(vnoise(x/260,z/260)*.65+vnoise(x/80,z/80)*.35<.52||!natureOK(x,z,1.5)) continue;
  plantTree(x,z,rr(.8,1.5));
}
for(let i=0;i<2500;i++){                                   // downtown outskirts
  const x=rr(-LAND+70,-40), z=rr(-LAND+70,-40);
  if((x>-1260&&z>-1260)||rnd()<.6||!natureOK(x,z,1.5)) continue;
  plantTree(x,z,rr(.8,1.3));
}
for(let i=0;i<6000;i++){                                   // coastal palms and cypress
  const x=rr(-LAND+70,-40), z=rr(40,WATER_Z-50);
  if(vnoise(x/200,z/200)<.35||rnd()<.5||!natureOK(x,z,1.5)) continue;
  plantTree(x,z,rr(.8,1.3));
}
for(let i=0;i<7000;i++){                                   // desert: joshua, mesquite and rocks
  const x=rr(40,LAND-70), z=rr(40,LAND-70), n=vnoise(x/150,z/150), r=rnd();
  if(!(n>.5&&r<.4)&&!(n>.45&&r<.2)) continue;
  if(!natureOK(x,z,2)) continue;
  if(r<.12) plantTree(x,z,rr(.8,1.4)); else addRock(x,z,rr(.8,1.8));
}
// plants: patches of a species chosen by a noise field, so each patch is one species
const QB=[[-LAND+70,-40,-LAND+70,-40],[40,LAND-70,-LAND+70,-40],[-LAND+70,-40,40,WATER_Z-50],[40,LAND-70,40,LAND-70]];
const PN=[1100,2200,2200,2000];
for(let q=0;q<4;q++){
  const list=PLANT_BY_Q[q], b=QB[q];
  for(let i=0;i<PN[q];i++){
    let x,z;
    if(rnd()<.7){
      const s=pick(quadSegs[q]), t=rnd(), side=rnd()<.5?-1:1, ux=(s.b.x-s.a.x)/s.len, uz=(s.b.z-s.a.z)/s.len, o=s.w/2+rr(4,45);
      x=s.a.x+(s.b.x-s.a.x)*t-uz*side*o; z=s.a.z+(s.b.z-s.a.z)*t+ux*side*o;
    }else if(q===0) continue; else {x=rr(b[0],b[1]); z=rr(b[2],b[3]);}
    if(x<b[0]||x>b[1]||z<b[2]||z>b[3]) continue;
    const idx=list[Math.min(list.length-1,Math.floor(vnoise(x/60,z/60)*1.3*list.length*.77))];
    const n=1+Math.floor(rnd()*3.5);
    for(let k=0;k<n;k++){
      const px=x+rr(-3,3), pz=z+rr(-3,3);
      if(natureOK(px,pz,.8)) putPlant(idx,px,pz,rr(.8,1.25));
    }
  }
}
for(let t=-1100;t<=1100;t+=130){                           // mountains around the edge
  for(const [x,z] of [[t,-1120],[1120,t],[-1120,t],[t,1120]]){
    if(x<0&&z>800) continue;
    const s=.8+rnd();
    addCone(x*K,0,z*K,170*s,230*s,jit(0x6f7f8f),6);
  }
}
