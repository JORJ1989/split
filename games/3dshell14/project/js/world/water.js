'use strict';
/* ===== WATER: rivers with bridges, lakes and ponds (carved out of the street grids) ===== */
const WATER={lakes:[],rivers:[],bridges:[]};
{
  const dropSeg=s=>{
    const i=segs.indexOf(s); if(i>=0) segs.splice(i,1);
    for(const [n,o] of [[s.a,s.b],[s.b,s.a]]){ n.links=n.links.filter(l=>l[0]!==o.i); if(!n.links.length) n.w=0; }
  };
  const PROT=[[-540*K,-540*K],[0,750*K],[0,-405*K],[375*K,0],[0,375*K],[-GP*8,250+96*7],[-GP*3,250+96*11],[0,0]];
  const R=[{ax:'x',c:-1700,lo:-1900,hi:1960,w:30},{ax:'x',c:1480,lo:-1900,hi:-60,w:26},{ax:'z',c:1100,lo:60,hi:1950,w:28}];
  for(const r of R){
    WATER.rivers.push(r); r.gaps=[];
    for(const s of segs.slice()){
      const ac=r.ax==='x'?[s.a.x,s.b.x]:[s.a.z,s.b.z], al=r.ax==='x'?[s.a.z,s.b.z]:[s.a.x,s.b.x];
      if(Math.min(...ac)>r.c+r.w/2||Math.max(...ac)<r.c-r.w/2) continue;
      if(Math.max(al[0],al[1])<r.lo||Math.min(al[0],al[1])>r.hi) continue;
      if(s.track) continue;
      const across=Math.abs(ac[1]-ac[0]), along=Math.abs(al[1]-al[0]);
      const cross=across>along*3&&(s.type==='road'||s.type==='ring'||s.type==='dirt')&&Math.min(...ac)<r.c-r.w/2&&Math.max(...ac)>r.c+r.w/2;
      if(cross){
        const t=(r.c-ac[0])/(ac[1]-ac[0]), pa=al[0]+(al[1]-al[0])*t;
        WATER.bridges.push({s,r,pa}); r.gaps.push([pa-s.w/2-1.4,pa+s.w/2+1.4]);
      }else dropSeg(s);
    }
  }
  const rl=lcg(4242), cnt=[0,0,0,0];
  for(let tries=0;tries<6000&&WATER.lakes.length<44;tries++){
    const x=-1950+rl()*3900, z=-1950+rl()*3800, r=24+rl()*rl()*80, q=quadOf(x,z);
    if(cnt[q]>=11) continue;
    if(x>-1330&&x<60&&z>-1330&&z<60) continue;
    if(x>-1500&&x<20&&z>220&&z<1540) continue;
    if(x<0&&z+r>WATER_Z-90) continue;
    if(x+r>LAND-80||z+r>LAND-80||x-r<-LAND+80||z-r<-LAND+80) continue;
    if(PROT.some(p=>Math.hypot(p[0]-x,p[1]-z)<r+170)) continue;
    if(R.some(v=>Math.abs((v.ax==='x'?x:z)-v.c)<v.w/2+r+12)) continue;
    if(WATER.lakes.some(l=>Math.hypot(l.x-x,l.z-z)<l.r+r+90)) continue;
    let bad=false;
    for(const s of segs) if(s.type!=='street'&&!s.track&&segDist(x,z,s)<r+s.w/2+6){bad=true;break;}
    if(bad) continue;
    WATER.lakes.push({x,z,r,q}); cnt[q]++;
    for(const s of segs.slice()) if(!s.track&&segDist(x,z,s)<r+s.w/2+3) dropSeg(s);
  }

  // campus sites beside avenues for the biggest buildings: streets in their way are carved out
  const RESV=[['hosp',66,54,1],['jail',64,60,1],['cpark',70,70,1],['mansion',56,56,2],['mansion',56,56,2],['city',56,44,1]];
  WATER.reserve=[];
  const AV=segs.filter(s=>(s.type==='road')&&!s.track&&s.len>=40&&(Math.abs(s.b.x-s.a.x)<.01||Math.abs(s.b.z-s.a.z)<.01));
  const rr2=lcg(777);
  for(const q of [1,2,3]) for(const [type,w,d,only] of RESV){
    if(type==='jail'&&q===2) continue; if(type==='city'&&q!==2) continue; if(type==='hosp'&&false) continue;
    for(let tries=0;tries<500;tries++){
      const s=AV[Math.floor(rr2()*AV.length)];
      const mxp=(s.a.x+s.b.x)/2, mzp=(s.a.z+s.b.z)/2; if(quadOf(mxp,mzp)!==q) continue;
      const hor=Math.abs(s.b.z-s.a.z)<.01, side=rr2()<.5?-1:1, off=s.w/2+4+d/2;
      const cx=hor?mxp:mxp+side*off, cz=hor?mzp+side*off:mzp;
      const hw=(hor?w:d)/2+3, hd=(hor?d:w)/2+3;
      const ry=hor?(side>0?Math.PI:0):(side>0?-Math.PI/2:Math.PI/2);
      if(cx-hw<-LAND+120||cx+hw>LAND-120||cz-hd<-LAND+120||cz+hd>LAND-120) continue;
      if(cx<0&&cz+hd>WATER_Z-70) continue;
      if(PROT.some(p=>Math.abs(p[0]-cx)<hw+60&&Math.abs(p[1]-cz)<hd+60)) continue;
      if(WATER.lakes.some(l=>Math.abs(l.x-cx)<hw+l.r+8&&Math.abs(l.z-cz)<hd+l.r+8)) continue;
      if(R.some(v=>Math.abs((v.ax==='x'?cx:cz)-v.c)<v.w/2+(v.ax==='x'?hw:hd)+10)) continue;
      if(WATER.reserve.some(v=>Math.abs(v.cx-cx)<hw+v.hw&&Math.abs(v.cz-cz)<hd+v.hd)) continue;
      let ok=true; const kill=[];
      for(const g of segs){
        if(g.track||g===s) continue;
        const bx0=Math.min(g.a.x,g.b.x), bx1=Math.max(g.a.x,g.b.x), bz0=Math.min(g.a.z,g.b.z), bz1=Math.max(g.a.z,g.b.z);
        if(bx1<cx-hw-8||bx0>cx+hw+8||bz1<cz-hd-8||bz0>cz+hd+8) continue;
        let hit=false;
        for(let t=0;t<=g.len;t+=4){const px=g.a.x+(g.b.x-g.a.x)*t/g.len, pz=g.a.z+(g.b.z-g.a.z)*t/g.len;
          if(Math.abs(px-cx)<hw+g.w/2&&Math.abs(pz-cz)<hd+g.w/2){hit=true;break;}}
        if(!hit) continue;
        if(g.type==='street') kill.push(g); else {ok=false;break;}
      }
      if(!ok) continue;
      for(const g of kill) dropSeg(g);
      WATER.reserve.push({type,cx,cz,w,d,ry,hw,hd}); break;
    }
  }
  // delete road fragments the carving cut off from the main network
  const seen=new Set([0]), st=[0];
  while(st.length){const u=st.pop(); for(const [v] of nodes[u].links) if(!seen.has(v)){seen.add(v);st.push(v);}}
  for(const s of segs.slice()) if(!s.track&&!seen.has(s.a.i)) dropSeg(s);
  for(const n of nodes) if(n.type!=='track'&&!seen.has(n.i)) n.w=0;
}

// sidewalks wherever people live: downtown, the metro, the towns
{
  const URB=[[-1250,-1250,30,30],[690,-570,1040,-220],[270,150,620,500],[-940,220,-480,570],[1230,-30,1660,480],[-1470,240,0,1520]];
  for(const s of segs){
    if(s.track||s.type==='dirt'||s.type==='ring') continue;
    const x=(s.a.x+s.b.x)/2, z=(s.a.z+s.b.z)/2;
    if(URB.some(r=>x>r[0]&&x<r[2]&&z>r[1]&&z<r[3])) s.walk=true;
  }
}
// race circuit: a long closed loop (about 3.6 km round) far off the map, joined to nothing
const TRK={cx:4000,cz:-3600,N:0,hw:13,pts:[],len:0,R:0};
{
  // base shape: 168 control points on a wobbly loop, then a Catmull-Rom spline so the road curves smoothly
  const NB=168, R0=570, base=[];
  for(let i=0;i<NB;i++){
    const th=i/NB*TAU, r=R0*(1+.17*Math.sin(2*th+.7)+.07*Math.sin(3*th+1.3)+.03*Math.sin(5*th));
    base.push([TRK.cx+Math.cos(th)*r, TRK.cz+Math.sin(th)*r]);
  }
  const SUB=4;
  for(let i=0;i<NB;i++){
    const p0=base[(i-1+NB)%NB], p1=base[i], p2=base[(i+1)%NB], p3=base[(i+2)%NB];
    for(let k=0;k<SUB;k++){
      const t=k/SUB, t2=t*t, t3=t2*t;
      const f=(a,b,c,d)=>.5*((2*b)+(-a+c)*t+(2*a-5*b+4*c-d)*t2+(-a+3*b-3*c+d)*t3);
      TRK.pts.push({x:Math.round(f(p0[0],p1[0],p2[0],p3[0])*100)/100, z:Math.round(f(p0[1],p1[1],p2[1],p3[1])*100)/100});
    }
  }
  TRK.N=TRK.pts.length;
  TRK.pts.forEach((p,i)=>{const q=TRK.pts[(i+1)%TRK.N]; p.h=Math.atan2(q.x-p.x,q.z-p.z); p.len=Math.hypot(q.x-p.x,q.z-p.z); TRK.len+=p.len; TRK.R=Math.max(TRK.R,Math.hypot(p.x-TRK.cx,p.z-TRK.cz));});
  wpath([...TRK.pts.map(p=>[p.x,p.z]),[TRK.pts[0].x,TRK.pts[0].z]],'track');
  for(const s of segs) if(s.type==='track') s.track=true;
}
// distance from the circuit centreline (vertex approximation), only checked near the circuit
const APRON=110;
function trackNear(x,z){
  if(Math.hypot(x-TRK.cx,z-TRK.cz)>TRK.R+APRON+40) return false;
  let m=1e9; for(const p of TRK.pts){const d=(x-p.x)**2+(z-p.z)**2; if(d<m)m=d;}
  return Math.sqrt(m)<TRK.hw+APRON;
}
