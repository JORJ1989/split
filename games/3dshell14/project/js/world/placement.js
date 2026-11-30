'use strict';
const SITE={
  house:{dim:()=>[rr(20,26),rr(26,32)],set:4,build:(F,q)=>buildHouse(F,q)},
  farm:{school:1,storage:2,dim:()=>[52,38],set:4,build:F=>buildFarm(F)},
  store:{dim:()=>[rr(24,34),30],set:4,build:F=>buildShop(F,'store')},
  rest:{dim:()=>[rr(24,30),28],set:4,build:F=>buildShop(F,'rest')},
  mech:{dim:()=>[rr(28,34),30],set:4,build:F=>buildMech(F)},
  gas:{dim:()=>[40,38],set:3,build:F=>buildGas(F)},
  groc:{dim:()=>[64,74],set:3,build:F=>buildGroc(F)},
  post:{dim:()=>[34,30],set:4,build:F=>buildPost(F)},
  lib:{dim:()=>[rr(38,44),36],set:4,build:F=>buildLib(F)},
  dock:{dim:()=>[rr(60,76)+6,56],set:3,build:F=>buildDock(F)},
  recv:{dim:()=>[64,54],set:3,build:F=>buildRecv(F)},
  lot:{dim:()=>[rr(40,52),38],set:2,build:F=>buildLot(F)},
  tower:{dim:()=>[rr(30,40),rr(28,36)],set:4,build:F=>buildTower(F,false)},
  mid:{dim:()=>[rr(24,32),rr(20,26)],set:4,build:F=>buildTower(F,true)},
  park:{dim:()=>[40,40],set:4,build:F=>buildPark(F)},
  small:{dim:()=>[rr(15,19),rr(20,24)],set:4,build:(F,q)=>buildSmall(F,q)},
  cheap:{dim:()=>[rr(15,19),rr(18,22)],set:4,build:(F,q)=>buildCheap(F,q)},
  mansion:{dim:()=>[rr(48,56),rr(50,56)],set:4,build:(F,q)=>buildMansion(F,q)},
  town:{school:3,storage:2,dim:()=>[42,28],set:4,build:(F,q)=>buildTownhouses(F,q)},
  apt:{dim:()=>[rr(34,40),30],set:4,build:F=>buildApt(F)},
  jail:{dim:()=>[64,60],set:4,build:F=>buildJail(F)},
  city:{dim:()=>[56,44],set:4,build:F=>buildCity(F)},
  bank:{dim:()=>[32,28],set:4,build:F=>buildBank(F)},
  hosp:{dim:()=>[66,54],set:4,build:F=>buildHosp(F)},
  fire:{dim:()=>[42,36],set:4,build:F=>buildFire(F)},
  taxi:{dim:()=>[38,30],set:4,build:F=>buildTaxi(F)},
  shelter:{dim:()=>[38,30],set:4,build:F=>buildShelter(F)},
  hotel:{dim:()=>[rr(44,52),36],set:4,build:F=>buildHotel(F)},
  rel:{dim:()=>[38,38],set:4,build:F=>buildRel(F)},
  cpark:{dim:()=>[70,70],set:4,build:F=>buildCityPark(F)},
  school:{dim:()=>[56,46],set:4,build:F=>buildSchool(F)},
  storage:{dim:()=>[rr(40,48),44],set:4,build:F=>buildStorage(F)}
};
const MIX={
  core:{school:1,storage:0,tower:30,mid:16,store:10,rest:10,lot:8,park:2,groc:2,gas:1,post:1,lib:1,mech:1,city:2,bank:4,hosp:1,hotel:4,apt:7,fire:1,taxi:1,rel:2,cpark:2,shelter:1,town:2},
  down:{school:2,storage:1,mid:12,store:18,rest:13,house:4,mech:5,gas:4,groc:4,lot:7,park:2,dock:3,tower:5,lib:1,post:1,recv:1,apt:7,hotel:2,bank:2,rel:2,fire:1,taxi:1,hosp:1,city:1,shelter:1,town:6,small:3,cheap:3,cpark:2},
  edge:{school:2,storage:3,house:18,small:10,cheap:6,mansion:2,town:5,apt:3,store:10,rest:6,mech:8,gas:5,groc:4,dock:7,recv:4,lot:4,mid:3,park:2,post:1,lib:1,rel:2,shelter:1,fire:1,jail:1,cpark:1,hotel:1},
  town:{house:20,small:10,cheap:6,mansion:3,town:6,apt:3,store:12,rest:10,mech:5,gas:4,groc:4,lib:2,post:2,lot:3,park:2,rel:3,bank:1,fire:1,hotel:1,cpark:2,city:1,hosp:1,shelter:1,taxi:1},
  ind:{storage:12,dock:30,recv:14,mech:8,gas:5,lot:6,store:3,groc:3,jail:1,shelter:1,fire:1,taxi:1,cheap:2},
  farm:{farm:28,house:24,small:8,cheap:5,mansion:2,gas:3,mech:3,rest:2,store:2,rel:2,fire:1},
  desert:{storage:5,school:1,house:18,small:8,cheap:8,mansion:2,gas:7,mech:8,dock:4,store:3,rest:3,recv:3,rel:1,jail:1,shelter:1},
  metro:{school:3,storage:3,house:16,small:6,cheap:5,mansion:2,town:8,apt:8,store:12,rest:11,mech:5,gas:4,groc:4,post:2,lib:2,lot:4,mid:6,park:2,dock:3,recv:1,hotel:3,bank:3,rel:3,hosp:1,fire:2,taxi:2,shelter:1,city:1,cpark:2,jail:1},
  coast:{school:2,storage:2,house:22,small:10,cheap:6,mansion:4,town:3,hotel:3,rest:12,store:7,gas:3,mech:3,post:2,lib:2,park:3,rel:2,apt:2,fire:1,taxi:1}
};
const SKIP={core:.04,down:.1,edge:.3,town:.12,ind:.1,farm:.62,desert:.82,coast:.55,metro:.16};
const MIXL={};
for(const k in MIX){let tot=0;const l=Object.entries(MIX[k]).map(([t,w])=>[t,tot+=w]);MIXL[k]={l,tot};}
function pickType(d){const m=MIXL[d],r=rnd()*m.tot;for(const [t,c] of m.l) if(r<c) return t;return m.l[0][0];}
const TOWNS=[[690,-570,1040,-220,'town'],[270,150,620,500,'town'],[-940,220,-480,570,'town'],[1230,-30,1660,480,'ind']];
function districtAt(x,z){
  if(x<0&&x>-1470&&z>240&&z<1520) return Math.hypot(x+760,z-880)<300?'down':'metro';
  for(const t of TOWNS) if(x>t[0]&&x<t[2]&&z>t[1]&&z<t[3]) return t[4];
  if(x<30&&z<30&&x>-1250&&z>-1250){
    const d=Math.hypot(x+430,z+430);
    return d<430?'core':d<820?'down':'edge';
  }
  const q=quadOf(x,z);
  return q===1?'farm':q===3?'desert':q===2?'coast':'edge';
}
function trySite(type,s,tc,side,w,dep){
  const spec=SITE[type], ux=(s.b.x-s.a.x)/s.len, uz=(s.b.z-s.a.z)/s.len;
  const nx=-uz*side, nz=ux*side, o=s.w/2+spec.set+dep/2;
  const f=fp(s.a.x+ux*tc+nx*o,s.a.z+uz*tc+nz*o,w,dep,Math.atan2(-nx,-nz));
  f.type=type;
  if(!siteOK(f)) return false;
  claim(f);
  const q=quadOf(f.cx,f.cz); counts[q][type]=(counts[q][type]||0)+1;
  spec.build(makeFrame(f),q);
  if(type==='gas') gasSites.push(f);
  return true;
}
function populate(s){
  const ux=(s.b.x-s.a.x)/s.len, uz=(s.b.z-s.a.z)/s.len;
  for(const side of [-1,1]){
    let t=3;
    while(t<s.len-12){
      const dist=districtAt(s.a.x+ux*(t+12),s.a.z+uz*(t+12));
      if(rnd()<SKIP[dist]){t+=rr(10,30);continue;}
      const type=pickType(dist), [w,dep]=SITE[type].dim();
      if(t+w>s.len-2){t+=10;continue;}
      t+=trySite(type,s,t+w/2,side,w,dep)?w+rr(1.5,4):rr(9,16);
    }
  }
}
for(const Rv of WATER.reserve){
  const f=fp(Rv.cx,Rv.cz,Rv.w,Rv.d,Rv.ry); f.type=Rv.type;
  if(!siteOK(f)) continue;
  claim(f); const q=quadOf(f.cx,f.cz); counts[q][Rv.type]=(counts[q][Rv.type]||0)+1;
  SITE[Rv.type].build(makeFrame(f),q);
}
for(const s of segs) if(!s.track) populate(s);

// make sure every quarter has at least a few of each kind of place
const quadSegs=[[],[],[],[]];
for(const s of segs) if(s.type!=='ring'&&!s.track) quadSegs[quadOf((s.a.x+s.b.x)/2,(s.a.z+s.b.z)/2)].push(s);
function ensure(type,q,n){
  for(let tries=0;tries<30000&&(counts[q][type]||0)<n;tries++){
    const [w,dep]=SITE[type].dim(), s=pick(quadSegs[q]);
    if(s.len<30) continue;
    const tc=s.len<w+10?s.len/2:rr(w/2+4,s.len-w/2-4);
    trySite(type,s,tc,rnd()<.5?-1:1,w,dep);
  }
}
const MIN=[
  {lib:2,post:2,gas:3,groc:3,mech:4,dock:3,recv:2,lot:6,park:3},
  {lib:3,post:4,gas:6,groc:5,mech:6,dock:2,recv:2,rest:8,store:8},
  {lib:4,post:6,gas:6,groc:6,mech:6,dock:3,recv:3,rest:10,store:10},
  {lib:1,post:1,gas:3,groc:1,mech:3,dock:2,recv:2}
];
const NEWMIN={apt:4,town:4,small:4,cheap:4,mansion:3,jail:1,city:1,bank:3,hosp:2,fire:3,taxi:2,shelter:2,hotel:2,rel:4,cpark:2,school:3,storage:3};
for(let q=0;q<4;q++) for(const t in NEWMIN) MIN[q][t]=(MIN[q][t]||0)+NEWMIN[t];
for(let q=0;q<4;q++) for(const t in MIN[q]) ensure(t,q,MIN[q][t]);
