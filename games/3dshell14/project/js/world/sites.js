'use strict';
/* ===== SITES: placed footprints along the roads ===== */
const gasSites=[], sites=[], siteGrid=new Map(), mapRects=[], counts=[{},{},{},{}];
const fp=(cx,cz,w,d,ry)=>({cx,cz,hw:w/2,hd:d/2,ry,cs:Math.cos(ry),sn:Math.sin(ry)});
function fpBox(f){
  const ex=Math.abs(f.cs)*f.hw+Math.abs(f.sn)*f.hd, ez=Math.abs(f.sn)*f.hw+Math.abs(f.cs)*f.hd;
  return [f.cx-ex,f.cz-ez,f.cx+ex,f.cz+ez];
}
function inFp(f,x,z,pad){
  const dx=x-f.cx,dz=z-f.cz;
  return Math.abs(dx*f.cs-dz*f.sn)<f.hw+pad&&Math.abs(dx*f.sn+dz*f.cs)<f.hd+pad;
}
function obbHit(a,b,m){                // separating axis test between two footprints
  const dx=b.cx-a.cx, dz=b.cz-a.cz;
  for(const [ux,uz] of [[a.cs,-a.sn],[a.sn,a.cs],[b.cs,-b.sn],[b.sn,b.cs]]){
    const ra=a.hw*Math.abs(ux*a.cs-uz*a.sn)+a.hd*Math.abs(ux*a.sn+uz*a.cs);
    const rb=b.hw*Math.abs(ux*b.cs-uz*b.sn)+b.hd*Math.abs(ux*b.sn+uz*b.cs);
    if(Math.abs(dx*ux+dz*uz)>ra+rb+m) return false;
  }
  return true;
}
function siteOK(f){
  const [x0,z0,x1,z1]=fpBox(f);
  if(x0<-LAND+60||x1>LAND-60||z0<-LAND+60||z1>LAND-60) return false;
  if(x0<0&&z1>WATER_Z-30) return false;
  for(let i=Math.floor(x0/CELL);i<=Math.floor(x1/CELL);i++)
    for(let j=Math.floor(z0/CELL);j<=Math.floor(z1/CELL);j++)
      for(const o of siteGrid.get(ck(i,j))||[]) if(obbHit(f,o,1.5)) return false;
  for(const g of gemSpots) if(inFp(f,g[0],g[1],6)) return false;
  for(const r of ramps) if(inFp(f,r.x+Math.sin(r.h)*9,r.z+Math.cos(r.h)*9,32)) return false;
  for(const e of EVENTS) if(inFp(f,e.start.x,e.start.z,16)) return false;
  const nx=Math.max(1,Math.ceil(f.hw*2/5)), nz=Math.max(1,Math.ceil(f.hd*2/5));
  for(let i=0;i<=nx;i++) for(let j=0;j<=nz;j++){
    const lx=-f.hw+2*f.hw*i/nx, lz=-f.hd+2*f.hd*j/nz;
    if(roadClear(f.cx+lx*f.cs+lz*f.sn,f.cz-lx*f.sn+lz*f.cs)<1.5) return false;
  }
  return true;
}
function claim(f){gridAdd(siteGrid,f,...fpBox(f)); sites.push(f);}

/* ===== WATER: rendering, solid shores, bridges ===== */
const mapWater=[];
{
  const WCOL=rgb(0x2f86c9), SAND=rgb(0xd8c68c), RAIL=rgb(0xc9ccd2), CONC=rgb(0x8f939b);
  for(const L of WATER.lakes){
    addDisc('lot',L.x,.016,L.z,L.r+3.5,SAND,30); addDisc('lot',L.x,.022,L.z,L.r,WCOL,34);
    addCircle(L.x,L.z,L.r-1.5,2.5);
    gridAdd(siteGrid,fp(L.x,L.z,2*L.r+10,2*L.r+10,0),L.x-L.r-5,L.z-L.r-5,L.x+L.r+5,L.z+L.r+5);
    mapWater.push({k:'c',x:L.x,z:L.z,r:L.r});
  }
  for(const r of WATER.rivers){
    const len=r.hi-r.lo, mid=(r.lo+r.hi)/2, X=r.ax==='x';
    const cx=X?r.c:mid, cz=X?mid:r.c;
    addFlat('lot',cx,.016,cz,X?r.w+7:len,X?len:r.w+7,0,SAND);
    addFlat('lot',cx,.022,cz,X?r.w:len,X?len:r.w,0,WCOL);
    const live=WATER.bridges.filter(b=>b.r===r&&segs.includes(b.s));
    const gaps=live.map(b=>[b.pa-b.s.w/2-1.4,b.pa+b.s.w/2+1.4]).sort((p,q)=>p[0]-q[0]);
    let a0=r.lo;
    const wall=(a,b)=>{ if(b-a<2) return; const m=(a+b)/2, h=(b-a)/2;
      if(X) addSolid(r.c,m,r.w/2-1,h,0,3); else addSolid(m,r.c,h,r.w/2-1,0,3); };
    for(const g of gaps){wall(a0,g[0]); a0=g[1];} wall(a0,r.hi);
    gridAdd(siteGrid,fp(cx,cz,X?r.w+8:len,X?len:r.w+8,0),cx-(X?r.w/2+4:len/2),cz-(X?len/2:r.w/2+4),cx+(X?r.w/2+4:len/2),cz+(X?len/2:r.w/2+4));
    mapWater.push({k:'r',X,c:r.c,lo:r.lo,hi:r.hi,w:r.w});
    for(const b of live){
      const s=b.s, ux=(s.b.x-s.a.x)/s.len, uz=(s.b.z-s.a.z)/s.len, ang=Math.atan2(ux,uz);
      const t=X?(r.c-s.a.x)/(s.b.x-s.a.x):(r.c-s.a.z)/(s.b.z-s.a.z);
      const px=s.a.x+(s.b.x-s.a.x)*t, pz=s.a.z+(s.b.z-s.a.z)*t, L=r.w+7, ax=uz, az=-ux;
      for(const side of [-1,1]){
        const o=s.w/2+.3, x=px+ax*o*side, z=pz+az*o*side;
        addBox('solid',x,.55,z,.4,1.1,L,ang,RAIL);
        addBox('solid',x,1.15,z,.55,.15,L,ang,CONC);
        addSolid(x,z,.25,L/2,ang,1.3);
        for(let k=-L/2+1;k<=L/2;k+=6) addBox('solid',x+ux*k,.8,z+uz*k,.6,1.6,.6,ang,CONC);
        addBox('solid',px+ax*(s.w/2+.9)*side,-.6,pz+az*(s.w/2+.9)*side,.8,1.4,L-2,ang,CONC);   // beam under the deck
      }
      for(const e of [-1,1]) addFlat('paint',px+ux*(L/2+2)*e,.11,pz+uz*(L/2+2)*e,s.w-1,.5,ang,rgb(0xf2f2f2));
    }
  }
}

const MAPCOL={tower:'#66758a',mid:'#8a8d99',store:'#e0a040',rest:'#d9604f',mech:'#7f8fa6',gas:'#f2c230',groc:'#3c9a5f',
  post:'#3d6fd0',lib:'#9c6a4a',small:'#e2c9a0',cheap:'#a89c86',mansion:'#f0e6d0',town:'#c07a5a',apt:'#b89a80',jail:'#6a6e76',city:'#d9d0ba',bank:'#5fa88a',hosp:'#f2f4f8',fire:'#c8452e',taxi:'#f2c230',shelter:'#7f9f8a',hotel:'#5a5fa8',rel:'#cdbfe0',cpark:'#5fa84a',school:'#d98a4a',storage:'#a8aab0',dock:'#8d96a3',recv:'#6e7480',house:'#d8b896',farm:'#c97b5a'};
const PAL={
  wall:[0xe8c39e,0x9fb7d6,0xd98c7a,0xb9d3b0,0xcfc8dd,0xf0e2a8,0xe9e2d0,0xc7d0d8],
  roof:[0x8a3b2c,0x4e5a6b,0x6b4a35,0x3d5a45,0x555555,0x7a2f2f],
  adobe:[0xe3c59b,0xd9b283,0xecd4ae,0xcfa57a],
  beach:[0x7fd1c7,0xf4a6a0,0xf7d774,0x9fc5f0,0xf2e3c6,0xc3a6e8],
  store:[0xe9e0cc,0xd7dde6,0xe8cfc0,0xd5e0d0,0xf0e6b8],
  rest:[0xe7b98c,0xd96f5f,0xeedb9b,0xb9d3b0,0xcdb6d6],
  car:[0xc1121f,0x1d4e9e,0xe9e9e9,0x2b2b2e,0x7a7f87,0x2a7f4f,0xe0a030,0x5b3a8c,0xb0b5bd],
  glass:[0x7e9ab8,0x8aa7c4,0x6f8aa3,0xa9b8c6,0xbdb4a4,0x9aa59a],
  leaf:[0x2f7d3a,0x3b8a45,0x2a6f36,0x4a9a4c],
  cont:[0xc1121f,0x1d4e9e,0xe0a030,0x2a7f4f,0x8a8f98,0xd9d9d9]
};
function addTree(x,z,s){plantTree(x,z,s);}

// a frame in the local space of one site: x runs along the road, +z points at the road
function makeFrame(f){
  const {cx,cz,cs,sn,ry}=f;
  const P=(lx,lz)=>[cx+lx*cs+lz*sn,cz-lx*sn+lz*cs];
  const F={f,P};
  F.box=(lx,lz,w,d,h,hex,o={})=>{
    const [x,z]=P(lx,lz), y0=o.y||0, rot=o.rot||0;
    addBox(o.win?'win':'solid',x,y0+h/2,z,w,h,d,ry+rot,o.nj?rgb(hex):jit(hex),o.bottom);
    if(o.s) addSolid(x,z,w/2,d/2,ry+rot,y0+h);
    if(o.m&&w*d>30) mapRects.push({x,z,w,d,ry,c:MAPCOL[f.type]||'#8a8f98',l:1});
  };
  F.bld=(lx,lz,w,d,h,hex,o={})=>F.box(lx,lz,w,d,h,hex,{...o,s:true,m:true});
  F.cyl=(lx,lz,r,h,hex,o={})=>{
    const [x,z]=P(lx,lz), y0=o.y||0;
    addCyl('solid',x,y0,z,r,h,o.nj?rgb(hex):jit(hex),o.seg||6);
    if(o.s) addCircle(x,z,r+.1,y0+h);
  };
  F.cone=(lx,lz,r,h,hex,y0,seg)=>{const [x,z]=P(lx,lz);addCone(x,y0,z,r,h,jit(hex),seg||8);};
  F.roof=(lx,lz,w,d,h,hex,y0)=>{const [x,z]=P(lx,lz);addRoof(x,y0,z,w,h,d,ry,jit(hex));};
  F.flat=(name,lx,lz,w,d,hex,y,rot=0)=>{const [x,z]=P(lx,lz);addFlat(name,x,y,z,w,d,ry+rot,rgb(hex));};
  F.paint=(lx,lz,w,d,hex)=>F.flat('paint',lx,lz,w,d,hex,.1);
  F.lot=(lx,lz,w,d,hex=0x3c3e44)=>{
    const [x,z]=P(lx,lz);
    addFlat('lot',x,.05,z,w,d,ry,rgb(hex));
    const o={x,z,hw:w/2,hd:d/2,cs,sn};
    const ex=Math.abs(cs)*o.hw+Math.abs(sn)*o.hd, ez=Math.abs(sn)*o.hw+Math.abs(cs)*o.hd;
    gridAdd(lotGrid,o,x-ex,z-ez,x+ex,z+ez);
    mapRects.push({x,z,w,d,ry,c:'#4b4e56',l:0});
  };
  F.grass=(lx,lz,w,d,hex)=>{
    const [x,z]=P(lx,lz);
    addFlat('lot',x,.05,z,w,d,ry,rgb(hex));
    mapRects.push({x,z,w,d,ry,c:'#5f9b47',l:0});
  };
  F.sign=(lx,ly,lz,w,h,label)=>{const [x,z]=P(lx,lz);addSign(x,ly,z,w,h,ry,label);};
  F.tree=(lx,lz,s=1)=>{const [x,z]=P(lx,lz);addTree(x,z,s);};
  F.car=(lx,lz,rot,hex)=>{
    const si=Math.sin(rot), co=Math.cos(rot);
    F.box(lx,lz,1.9,4.2,.8,hex||pick(PAL.car),{y:.35,rot});
    F.box(lx-.2*si,lz-.2*co,1.6,2.2,.7,0x27323f,{y:1.1,rot,nj:true});
    const [x,z]=P(lx,lz); addSolid(x,z,.95,2.1,ry+rot,1.6);
  };
  F.row=(lx0,lz,n,fill)=>{                  // a row of parking spaces with stripes and some parked cars
    for(let i=0;i<n;i++) if(rnd()<fill) F.car(lx0+i*3.1+1.55,lz,rnd()<.5?0:Math.PI);
    for(let i=0;i<=n;i++) F.paint(lx0+i*3.1,lz,.2,5.6,0xe8e8e8);
  };
  F.stack=(lx,lz,n,hex)=>{                  // shipping containers
    const [x,z]=P(lx,lz);
    for(let k=0;k<n;k++) F.box(lx,lz,12.2,2.6,2.6,hex,{y:k*2.6,nj:true});
    addSolid(x,z,6.1,1.3,ry,n*2.6);
  };
  return F;
}
