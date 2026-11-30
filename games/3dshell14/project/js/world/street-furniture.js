'use strict';
/* ===== STREET FURNITURE: traffic lights, stop signs, speed limits, street lamps, crosswalks ===== */
globalThis.__f=0;const furn={lights:0,stops:0,limits:0,lamps:0,walks:0};
const FURN_URBAN=new Set(['core','down','metro','town','ind']);
function furnOK(x,z){
  if(x<0&&z>WATER_Z-30) return false;
  if(roadClear(x,z)<.9) return false;
  for(const o of siteGrid.get(ck(Math.floor(x/CELL),Math.floor(z/CELL)))||[]) if(inFp(o,x,z,.6)) return false;
  return true;
}
const GREY=rgb(0x8d9199), DARK=rgb(0x1d1f24);
function pole(x,z,h,w=.14){ addBox('solid',x,h/2,z,w,h,w,0,GREY); addCircle(x,z,.3,h); }
function trafficHead(x,z,y,ry,red){
  addBox('solid',x,y,z,.45,1.25,.35,ry,DARK);
  const fx=Math.sin(ry)*.2, fz=Math.cos(ry)*.2;
  const L=[[.4,red?0xff2a1a:0x4a0a08],[0,red?0x4a3a05:0x4a3a05],[-.4,red?0x063a14:0x24e060]];
  for(const [dy,c] of L) addBox('solid',x+fx,y+dy,z+fz,.26,.26,.1,ry,rgb(c));
}
function crosswalk(x,z,dx,dz,w){                  // stripes across a road of width w, at (x,z) heading along (dx,dz)
  const ry=Math.atan2(dx,dz), px=-dz, pz=dx, n=Math.max(3,Math.floor(w/1.7));
  for(let i=0;i<n;i++){ const o=(i-(n-1)/2)*1.7; addFlat('paint',x+px*o,.1,z+pz*o,.8,3,ry,rgb(0xf2f2f2)); furn.walks++; }
}
const nodeIdx=new Map(); 
for(const n of nodes){
  if(n.links.length<3) continue;
  const q=quadOf(n.x,n.z), dist=districtAt(n.x,n.z);
  if(n.x>2500) continue;                                  // race circuit
  const ap=n.links.map(([j,len])=>{const m=nodes[j], d=Math.hypot(m.x-n.x,m.z-n.z); const sg=segs.find(s=>(s.a===n&&s.b===m)||(s.a===m&&s.b===n)); return {m,len,dx:(m.x-n.x)/d,dz:(m.z-n.z)/d,w:sg?sg.w:12,type:sg?sg.type:'street'};})
    .filter(a=>a.len>24&&a.type!=='dirt'&&a.type!=='track');
  if(ap.length<3) continue;
  const wide=ap.filter(a=>a.w>=16).length, urban=FURN_URBAN.has(dist);
  const signal=urban&&wide>=2||ap.some(a=>a.type==='ring')&&wide>=2;
  const maxW=Math.max(...ap.map(a=>a.w));
  if(signal){
    for(const a of ap){
      const back=maxW/2+1.6, rx=a.dz, rz=-a.dx;            // right-hand side of traffic coming toward the node
      const x=n.x+a.dx*back+rx*(a.w/2+1.4), z=n.z+a.dz*back+rz*(a.w/2+1.4);
      if(!furnOK(x,z)) continue;
      const red=Math.abs(a.dx)>Math.abs(a.dz);              // north-south green, east-west red
      pole(x,z,5.4); trafficHead(x+rx*-.25,z+rz*-.25,5.0,Math.atan2(a.dx,a.dz),red); furn.lights++;
      addSign(x+a.dx*.15,3.1,z+a.dz*.15,.8,.5,Math.atan2(a.dx,a.dz),'PEDS CROSSING'); addSign(x+a.dx*.15,2.5,z+a.dz*.15,.7,.45,Math.atan2(a.dx,a.dz),'YIELD'); furn.yields=(furn.yields||0)+1;
      crosswalk(n.x+a.dx*(back-.6),n.z+a.dz*(back-.6),a.dx,a.dz,a.w-2);
      const sx=n.x+a.dx*(back+1.6), sz=n.z+a.dz*(back+1.6);
      addFlat('paint',sx+rx*-(a.w/4),.1,sz+rz*-(a.w/4),a.w/2-1,.5,Math.atan2(a.dx,a.dz)+Math.PI/2,rgb(0xf2f2f2));
    }
  }else if(rnd()>(urban?.12:.6)){
    // stop signs on the smaller roads; all-way stop where the roads are alike
    const minor=ap.filter(a=>a.w<maxW||wide===0);
    for(const a of (minor.length===ap.length||!minor.length?ap:minor)){
      if(a.type==='ring') continue;
      const back=maxW/2+2, rx=a.dz, rz=-a.dx;
      const x=n.x+a.dx*back+rx*(a.w/2+1.2), z=n.z+a.dz*back+rz*(a.w/2+1.2);
      if(!furnOK(x,z)) continue;
      const yieldOnly=!urban&&a.w<maxW&&rnd()<.5;
      pole(x,z,2.3,.09); addSign(x,2.0,z,yieldOnly?.9:.8,yieldOnly?.55:.8,Math.atan2(a.dx,a.dz),yieldOnly?'YIELD':'STOP'); if(yieldOnly) furn.yields=(furn.yields||0)+1; else furn.stops++;
      if(urban&&a.w>=12) crosswalk(n.x+a.dx*(back-.8),n.z+a.dz*(back-.8),a.dx,a.dz,a.w-2);
      if(urban&&a.w>=12) addFlat('paint',n.x+a.dx*(back+1.2)+rx*-(a.w/4),.1,n.z+a.dz*(back+1.2)+rz*-(a.w/4),a.w/2-1,.45,Math.atan2(a.dx,a.dz)+Math.PI/2,rgb(0xf2f2f2));
    }
  }
}
// speed limit signs and street lamps along the roads
let lampBudget=4200, segN=0;
for(const s of segs){
  if(s.track||s.type==='dirt') continue;
  segN++;
  const ux=(s.b.x-s.a.x)/s.len, uz=(s.b.z-s.a.z)/s.len, mxp=(s.a.x+s.b.x)/2, mzp=(s.a.z+s.b.z)/2;
  if(mxp>2500) continue;
  const dist=districtAt(mxp,mzp), urban=FURN_URBAN.has(dist);
  const lim=s.type==='ring'?55:s.type==='road'?(urban||dist==='edge'?35:55):urban?25:35;
  const label=lim===25?'SPEED 25':lim===35?'SPEED 35':lim===45?'SPEED 45':'SPEED 55';
  if(s.len>=70&&(s.type!=='street'||segN%5===0)){
    for(const dir of [1,-1]){
      const bx=dir>0?s.a.x:s.b.x, bz=dir>0?s.a.z:s.b.z, fx=ux*dir, fz=uz*dir;
      const x=bx+fx*(s.len>100?24:16)-fz*(s.w/2+1.4), z=bz+fz*(s.len>100?24:16)+fx*(s.w/2+1.4);
      // right of travel (f)=(-fz,fx); sign faces back at the driver
      const px=bx+fx*20+(-fz)*(s.w/2+1.4), pz=bz+fz*20+fx*(s.w/2+1.4);
      if(!furnOK(px,pz)) continue;
      pole(px,pz,2.2,.08); addSign(px,2.05,pz,.9,.45,Math.atan2(-fx,-fz),label); furn.limits++;
    }
  }
  const spacing=s.type==='street'?(urban?46:0):(urban?58:dist==='edge'?90:0);
  if(spacing&&lampBudget>0){
    let side=segN%2?1:-1;
    for(let t=14+(segN%7)*3;t<s.len-14;t+=spacing,side=-side){
      const o=s.w/2+1.6, x=s.a.x+ux*t-uz*side*o, z=s.a.z+uz*t+ux*side*o;
      if(!furnOK(x,z)) continue;
      pole(x,z,8,.2);
      const dx=uz*side, dz=-ux*side, ry=Math.atan2(dx,dz);
      addBox('solid',x+dx*.9,8.05,z+dz*.9,.14,.12,1.9,ry,GREY);
      addBox('solid',x+dx*1.8,7.9,z+dz*1.8,.5,.14,.9,ry,rgb(0xfff2b0));
      furn.lamps++; if(--lampBudget<=0) break;
    }
  }
}
