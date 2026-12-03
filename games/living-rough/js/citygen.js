/** Procedural city layout from a seed. Pure data: no DOM, no Three.js. */
import {RNG,hash3,clamp,clampi} from './core.js';
import {SERVICES,DISTRICTS,NPCS} from './data.js';
import {useMap} from './maps.js';

const N=16,C=125,HALF=1000,INNER=54.5;
const ZONES={services:[6,7,4,7],oldtown:[4,5,4,7],downtown:[10,11,4,7],industrial:[6,9,12,13]};
const AVENUES=['Mill','Harbor','Cedar','Union','Foundry','Kestrel','Alder','Canal','Tanner','Marlow','Quarry','Linden','Brewer','Orchard','Ferry','Garnet','Hollis','Pike','Sexton','Wren','Ashby','Cooper','Dyer','Larch'];

/** District id for a block index. */
let GRID=null;const LET={r:'residential',o:'oldtown',s:'services',d:'downtown',p:'park',i:'industrial',x:'wild','~':'river',w:'river'};
export function districtAt(bx,bz){return GRID?LET[GRID[bz][bx]]:classic(bx,bz);}
/** The original river city's layout. Other maps bring their own grid of letters. */
function classic(bx,bz){
  if(bz===11)return 'river';if(bz===10)return 'park';if(bz>=12)return 'industrial';if(bz<=2)return 'residential';
  if(bx<=5)return 'oldtown';if(bx>=10)return 'downtown';return 'services';
}
/** District id for a world position. */
export function districtAtPos(x,z){return districtAt(clampi(Math.floor((x+HALF)/C),0,N-1),clampi(Math.floor((z+HALF)/C),0,N-1));}

/** Build the whole city description for a seed. */
export function genCity(seed,mapId='city'){
  const M=useMap(mapId),TM=M.trees||1;GRID=M.grid||null;
  const ch=(bx,bz)=>bx<0||bz<0||bx>=N||bz>=N?' ':GRID?GRID[bz][bx]:classic(bx,bz)==='river'?'~':'c';
  const urban=(bx,bz)=>{const c=ch(bx,bz);return c!==' '&&c!=='x'&&c!=='w'&&c!=='~';},wet=(bx,bz)=>{const c=ch(bx,bz);return c==='w'||c==='~';},land=(bx,bz)=>{const c=ch(bx,bz);return c!==' '&&c!=='w';};
  const band=GRID?(M.band===undefined?null:M.band):11;
  const R=new RNG(hash3(seed,7,13));
  const city={seed,map:M,mapId:M.id,transit:M.transit,cast:M.cast,buildings:[],cols:Array.from({length:N*N},()=>[]),big:[],lights:[],benches:[],bins:[],dumpsters:[],trees:[],tents:[],canopies:[],inter:[],spots:[],services:{},npc:{},names:{v:[],h:[]},bridges:band===null?[]:(M.bridges||[-625,0,625]),river:band===null?{z0:5000,z1:5100}:{z0:(band-8)*C+8,z1:(band-7)*C-8},band,silos:[],cell:ch};
  city.dry=(a,b)=>land(a[0],a[1])||land(b[0],b[1]);
  const av=AVENUES.slice();for(let i=av.length-1;i>0;i--){const j=R.int(0,i);[av[i],av[j]]=[av[j],av[i]];}
  const ord=n=>n+(n%10===1&&n!==11?'st':n%10===2&&n!==12?'nd':n%10===3&&n!==13?'rd':'th');
  for(let i=0;i<=N;i++){city.names.v.push(av[i]+' Avenue');city.names.h.push(ord(i+1)+' Street');}
  let cid=1,sid=1;
  const addSpot=sp=>{sp.id=sid++;city.spots.push(sp);return sp;};
  const addBench=(x,z,d,horiz)=>{const b={x,z,horiz,hostile:d==='downtown'&&R.chance(.6)};city.benches.push(b);
    const sp=addSpot({type:'bench',name:'Bench',x,z,warm:0,safe:DISTRICTS[d].safe,police:DISTRICTS[d].police,cover:false,hostile:b.hostile,horiz});
    city.inter.push({type:'bench',x,z,ref:sp});
    const bin={id:cid++,kind:'bin',x:x+(horiz?1.8:0),z:z+(horiz?0:1.8)};city.bins.push(bin);city.inter.push({type:'cont',x:bin.x,z:bin.z,ref:bin});};

  for(let bz=0;bz<N;bz++)for(let bx=0;bx<N;bx++){
    const d=districtAt(bx,bz),cx=(bx-8)*C+C/2,cz=(bz-8)*C+C/2;
    if(d==='river')continue;
    if(d==='wild'){for(let i=0;i<(M.wildTrees||0);i++)city.trees.push({x:cx+R.range(-50,50),z:cz+R.range(-50,50),s:R.range(.9,1.8)});continue;}
    if(d==='park'){
      for(let i=0;i<Math.round(14*TM);i++){const tx=cx+R.range(-50,50),tz=cz+R.range(-50,50);if(Math.hypot(tx-cx,tz-cz)>16)city.trees.push({x:tx,z:tz,s:R.range(.9,1.5)});}
      addBench(cx+R.range(-30,30),cz-INNER-1.6,d,true);continue;
    }
    const n=d==='residential'?3:2,alley=6,L=(109-(n-1)*alley)/n;
    for(let j=0;j<n;j++)for(let i=0;i<n;i++){
      let lx=cx-INNER+L/2+i*(L+alley),lz=cz-INNER+L/2+j*(L+alley),w,dd,h,cls;
      if(M.fill&&M.fill[d]!==undefined&&!R.chance(M.fill[d])){if(R.chance(.6))city.trees.push({x:lx+R.range(-8,8),z:lz+R.range(-8,8),s:R.range(.9,1.5)});continue;}   // an empty lot: open ground, maybe a tree
      if(d==='downtown'&&R.chance(.12)){addBench(lx,lz,d,true);continue;}
      if(d==='industrial'&&R.chance(.22)){const dm={id:cid++,kind:'dumpster',x:lx,z:lz,ind:true};city.dumpsters.push(dm);city.inter.push({type:'cont',x:lx,z:lz,ref:dm});continue;}
      if(d==='downtown'){w=L-R.range(2,8);dd=L-R.range(2,8);h=R.range(26,58)+Math.max(0,42-Math.hypot(cx-560,cz+250)/8);cls='tower';}
      else if(d==='oldtown'){w=L-R.range(1,5);dd=L-R.range(1,5);h=R.range(10,17);cls=h<14?'low':'mid';}
      else if(d==='services'){w=L-R.range(2,7);dd=L-R.range(2,7);h=R.range(8,18);cls=h<14?'low':'mid';}
      else if(d==='residential'){w=R.range(11,15);dd=R.range(9,13);h=R.range(5.5,7.5);cls='house';lx+=R.range(-4,4);lz+=R.range(-4,4);}
      else{w=L-R.range(2,10);dd=L-R.range(2,10);h=R.range(8,12);cls='ware';}
      if(M.mix&&M.mix[d]){const X=M.mix[d];h=R.range(X.h[0],X.h[1]);cls=X.cls||(h<14?'low':'mid');}   // this map builds this district differently
      const col={x0:lx-w/2,x1:lx+w/2,z0:lz-dd/2,z1:lz+dd/2};
      city.buildings.push({x:lx,z:lz,w,d:dd,h,cls,district:d,bx,bz,i,j,tint:R.next(),col});
      city.cols[bx+bz*N].push(col);
    }
    if(d==='industrial'&&M.silos){const q={x:cx,z:cz-22};city.silos.push(q);city.cols[bx+bz*N].push({x0:q.x-2.4,x1:q.x+2.4,z0:q.z-2.4,z1:q.z+2.4});}
    if(d==='residential'){for(let i=0;i<Math.round(4*TM);i++)city.trees.push({x:cx+R.range(-50,50),z:cz+(i%2?1:-1)*(INNER-.8),s:R.range(.7,1.1)});if(R.chance(.3))addBench(cx+R.range(-35,35),cz-INNER-1.6,d,true);}
    else{
      const nd=d==='industrial'?1:R.int(1,2);
      for(let i=0;i<nd;i++){const dm={id:cid++,kind:'dumpster',x:cx+(i?1.5:R.range(-40,40)),z:cz+(i?R.range(-40,40):1.5),ind:d==='industrial'};city.dumpsters.push(dm);city.inter.push({type:'cont',x:dm.x,z:dm.z,ref:dm});}
      const nb=d==='downtown'?(R.chance(.55)?1:0):d==='industrial'?0:2;
      for(let i=0;i<nb;i++){if(i===0)addBench(cx+R.range(-40,40),cz-INNER-1.6,d,true);else addBench(cx-INNER-1.6,cz+R.range(-40,40),d,false);}
    }
  }
  // landmarks that replace a building lot
  city.landmarks=[];
  const takeLot=(pred,tx,tz,kind,name,size)=>{let best=null,bd=1e18;for(const b of city.buildings){if(!pred(b))continue;const d=(b.x-tx)**2+(b.z-tz)**2;if(d<bd){bd=d;best=b;}}
    if(!best)return;city.buildings.splice(city.buildings.indexOf(best),1);const L=city.cols[best.bx+best.bz*N];L.splice(L.indexOf(best.col),1);
    L.push({x0:best.x-size/2,x1:best.x+size/2,z0:best.z-size/2,z1:best.z+size/2});city.landmarks.push({kind,name,x:best.x,z:best.z,size});};
  city.centroid={};{const acc={};for(let bz=0;bz<N;bz++)for(let bx=0;bx<N;bx++){const d=districtAt(bx,bz),A=acc[d]=acc[d]||[0,0,0];A[0]+=(bx-8)*C+C/2;A[1]+=(bz-8)*C+C/2;A[2]++;}for(const d in acc)city.centroid[d]=[acc[d][0]/acc[d][2],acc[d][1]/acc[d][2]];}
  const dc=GRID&&city.centroid.downtown?city.centroid.downtown:[560,-250];
  takeLot(b=>b.district==='downtown',dc[0],dc[1],'clock',M.clock||'Clock Tower',9);
  takeLot(b=>b.district==='industrial'&&b.bx>=11,760,820,'water','Water Tower',11);
  // services
  const used=new Set();
  for(const id in SERVICES){
    if(SERVICES[id].off)continue;
    const zn=SERVICES[id].zone||ZONES[SERVICES[id].district];let want=SERVICES[id].district||classic(Math.round((zn[0]+zn[1])/2),Math.round((zn[2]+zn[3])/2));if(want==='park'||want==='river')want='services';
    let cand=GRID?[]:city.buildings.filter(b=>!used.has(b)&&b.bx>=zn[0]&&b.bx<=zn[1]&&b.bz>=zn[2]&&b.bz<=zn[3]);
    if(!cand.length)cand=city.buildings.filter(b=>!used.has(b)&&b.district===want);
    if(!cand.length)cand=city.buildings.filter(b=>!used.has(b));
    const b=R.pick(cand);used.add(b);b.service=id;
    let face=b.i===0?-1:1;if(Math.abs(b.x+face*b.w/2)>984)face=-face;
    const dx=b.x+face*b.w/2;
    city.services[id]={id,x:dx+face*1.3,z:b.z,dx,dz:b.z,face,b};
    city.inter.push({type:'door',svc:id,x:dx+face*1.3,z:b.z});
  }
  // doorway sleeping spots in Old Town
  const old=city.buildings.filter(b=>b.district==='oldtown'&&!b.service);
  for(let k=0;k<6&&old.length;k++){const b=old.splice(R.int(0,old.length-1),1)[0],face=b.i===0?-1:1;
    const sp=addSpot({type:'doorway',name:'Shop doorway',x:b.x+face*(b.w/2+1),z:b.z+R.range(-8,8),warm:1,safe:.5,police:.35,cover:true});city.inter.push({type:'spot',x:sp.x,z:sp.z,ref:sp});}
  // encampment, fountain, bridge shelters
  const CP=M.camp||[6,10],FP=M.fountain||[9,10],ex=(CP[0]-8)*C+C/2,ez=(CP[1]-8)*C+C/2;
  city.fire={x:ex,z:ez};city.inter.push({type:'fire',x:ex,z:ez});
  for(let i=0;i<7;i++){const a=i/7*Math.PI*2+.4;city.tents.push({x:ex+Math.cos(a)*10,z:ez+Math.sin(a)*10,r:a,c:R.next()});}
  const pitch=addSpot({type:'tent',name:'Camp pitch',x:ex+13,z:ez+6,warm:3,safe:.8,police:.1,cover:true});
  city.inter.push({type:'spot',x:pitch.x,z:pitch.z,ref:pitch});city.campSpot=pitch;
  city.npc[M.cast.camp]={x:ex+4,z:ez-5};
  city.fountain={x:(FP[0]-8)*C+C/2,z:(FP[1]-8)*C+C/2};city.inter.push({type:'fountain',x:city.fountain.x,z:city.fountain.z});
  const shel=city.bridges.length?city.bridges.map(bx=>[bx+14,city.river.z0-22]):(M.shelters||[]).map(q=>[(q[0]-8)*C+C/2+14,(q[1]-8)*C+C/2+q[2]*56]);
  shel.forEach((q,i)=>{const east=i===1;
    const sp=addSpot({type:'underpass',name:east?NPCS[M.cast.bridge].name+"'s spot":M.barrier.bridge+' shelter',x:q[0],z:q[1],warm:2,safe:east?.88:.72,police:.1,cover:true,group:east?'bridge':'underpass'});
    city.canopies.push({x:sp.x,z:sp.z});city.inter.push({type:'spot',x:sp.x,z:sp.z,ref:sp});
    if(east)city.npc[M.cast.bridge]={x:q[0]+5,z:q[1]-3};});
  const bs=city.services.busstation,chu=city.services.church;
  city.npc[M.cast.station]={x:bs.x+bs.face*1.5,z:bs.z-5};
  city.car={x:chu.x+chu.face*4.2,z:chu.z+12};city.npc[M.cast.church]={x:chu.x+chu.face*1.6,z:chu.z+12};
  // river: water blocks walking except on bridges
  if(band!==null){const xs=[-HALF-20,...city.bridges.flatMap(b=>[b-8,b+8]),HALF+20];
    for(let i=0;i<xs.length;i+=2)city.big.push({x0:xs[i],x1:xs[i+1],z0:city.river.z0+.5,z1:city.river.z1-.5});}
  // open sea: each sea cell blocks walking, leaving room for the quayside road where it meets land
  for(let bz=0;bz<N;bz++)for(let bx=0;bx<N;bx++){if(ch(bx,bz)!=='w')continue;const x0=(bx-8)*C,z0=(bz-8)*C,e=(a,b)=>ch(a,b)===' '?-30:ch(a,b)==='w'?0:9;
    city.big.push({x0:x0+e(bx-1,bz),x1:x0+C-e(bx+1,bz),z0:z0+e(bx,bz-1),z1:z0+C-e(bx,bz+1)});}
  // bus stops: one on the sidewalk beside each service, one at the camp
  city.stops=[];
  for(const id in city.services){if(SERVICES[id].nostop)continue;const s=city.services[id],cx=(s.b.bx-8)*C+C/2;
    city.stops.push({id:city.stops.length,name:SERVICES[id].name,svc:id,x:cx+s.face*56.2,z:s.z-7,vert:true,ry:s.face>0?Math.PI/2:-Math.PI/2});}
  city.stops.push({id:city.stops.length,name:DISTRICTS.park.name+' (the camp)',svc:null,x:ex,z:ez-C/2+6.3,vert:false,ry:Math.PI});
  for(const st of city.stops)city.inter.push({type:'stop',x:st.x,z:st.z,ref:st});
  city.lines=busLines(city);
  // which stretches of the street grid actually have a road: beside anything built, along forced routes, and wherever a bus runs
  const rv=Array.from({length:N+1},()=>new Array(N).fill(0)),rh=Array.from({length:N+1},()=>new Array(N).fill(0));
  for(let g=0;g<=N;g++)for(let k=0;k<N;k++){
    rv[g][k]=k===band?(city.bridges.includes((g-8)*C)?1:0):(urban(g-1,k)||urban(g,k))?1:0;
    rh[g][k]=(urban(k,g-1)||urban(k,g))?1:0;}
  const FR=M.roads||{};
  for(const g of FR.v||[])for(let k=0;k<N;k++)if(k===band?city.bridges.includes((g-8)*C):!(wet(g-1,k)||wet(g,k)))rv[g][k]=1;
  for(const g of FR.h||[])for(let k=0;k<N;k++)if(!(wet(k,g-1)||wet(k,g)))rh[g][k]=1;
  for(const L of city.lines)for(let i=0;i+1<L.out.length;i++){const p=L.out[i],q=L.out[i+1];
    if(Math.abs(p.x-q.x)<.01){const g=clampi(Math.round(p.x/C)+8,0,N);for(let k=clampi(Math.floor((Math.min(p.z,q.z)+HALF)/C),0,N-1);k<=clampi(Math.floor((Math.max(p.z,q.z)-.01+HALF)/C),0,N-1);k++)rv[g][k]=1;}
    else{const g=clampi(Math.round(p.z/C)+8,0,N);for(let k=clampi(Math.floor((Math.min(p.x,q.x)+HALF)/C),0,N-1);k<=clampi(Math.floor((Math.max(p.x,q.x)-.01+HALF)/C),0,N-1);k++)rh[g][k]=1;}}
  city.rv=rv;city.rh=rh;
  /** Is there a road on grid line li (0 to 16) at distance s along it? v: a north–south line. */
  city.segOn=(v,li,s)=>{const k=clampi(Math.floor((s+HALF)/C),0,N-1);return li>=0&&li<=N&&!!(v?rv[li][k]:rh[li][k]);};
  city.nodeOn=(gx,gz)=>!!((gz>0&&rv[gx][gz-1])||(gz<N&&rv[gx][gz])||(gx>0&&rh[gz][gx-1])||(gx<N&&rh[gz][gx]));
  // street lights
  for(let gz=0;gz<=N;gz++)for(let gx=0;gx<=N;gx++){
    const X=(gx-8)*C,Z=(gz-8)*C,ind=districtAt(clampi(gx,0,N-1),clampi(gz,0,N-1))==='industrial';
    if(Math.abs(X)<995&&Math.abs(Z)<995&&city.nodeOn(gx,gz))city.lights.push({x:X+6.6,z:Z+6.6});
    if(ind)continue;
    if(gx<N&&Math.abs(Z)<995&&rh[gz][gx])city.lights.push({x:X+C/2,z:Z+6.6});
    if(gz<N&&Math.abs(X)<995&&rv[gx][gz]&&gz!==band)city.lights.push({x:X+6.6,z:Z+C/2});
  }
  if(M.lotLights)for(let bz=0;bz<N;bz++)for(let bx=0;bx<N;bx++)if(ch(bx,bz)==='x')city.lights.push({x:(bx-8)*C+C/2,z:(bz-8)*C+C/2,mast:1});
  // named places for the map
  city.landmarks.push({kind:'camp',name:'The encampment',x:ex,z:ez},{kind:'bandstand',name:'Bandstand',x:city.fountain.x+12,z:city.fountain.z},{kind:'fountain',name:'Drinking fountain',x:city.fountain.x+1.6,z:city.fountain.z});
  city.bridges.forEach((bx,i)=>city.landmarks.push({kind:'bridge',name:city.names.v[bx/C+8].replace(' Avenue','')+' '+M.barrier.bridge,x:bx,z:(city.river.z0+city.river.z1)/2}));
  genMeta(city,seed);
  genExtras(city,seed);
  const sh=city.services.shelter;city.spawn={x:sh.x+sh.face*3,z:sh.z+6};
  return city;
}

const SURN=['Okafor','Marlow','Reyes','Kowalski','Nguyen','Brennan','Haddad','Lindqvist','Abara','Castell','Duffy','Moreau','Patel','Yilmaz','Sato','Fennick','Oduya','Varga','Quinn','Delacroix','Mendes','Achterberg','Iqbal','Rourke'];
const SHOP_W={cafe:3,bakery:2,thrift:2,hardware:1,pharmacy:1.5,barber:1,bar:2,books:1,takeaway:2,grocer:2};
const PUBS=['The Anchor','The Lantern','The Crown','The Ferryman','The Owl','The Copper Pot','The Old Bell'];
/** Give every building a kind, a name, a street address and a front door. */
function genMeta(city,seed){
  const pickW=(r,W)=>{let t=0;for(const k in W)t+=W[k];let x=r.next()*t;for(const k in W){x-=W[k];if(x<=0)return k;}return Object.keys(W)[0];};
  city.buildings.forEach((b,bi)=>{
    const r=new RNG(hash3(seed,bi+1,4242)),S=r.pick(SURN),face=b.i===0?-1:1,ave=city.names.v[clampi(b.bx+(face>0?1:0),0,N)];
    b.bi=bi;b.door=null;
    for(const [nx,nz] of [[face,0],[-face,0],[0,1],[0,-1]]){
      const d={x:b.x+nx*b.w/2,z:b.z+nz*b.d/2,nx,nz},p={x:d.x+nx*1.3,z:d.z+nz*1.3};collide(city,p,.45);
      if(Math.hypot(p.x-d.x-nx*1.3,p.z-d.z-nz*1.3)<.05){b.door=d;break;}}
    if(!b.door)b.door={x:b.x+face*b.w/2,z:b.z,nx:face,nz:0,stuck:true};
    b.addr=(2+2*((bi*7+b.j*3)%48)+(face>0?1:0))+' '+ave;
    let kind,sub=null,name;
    if(b.service){kind='svc';name=SERVICES[b.service].name;}
    else if(b.cls==='house'){kind=r.chance(.12)?'vacant':'house';name=b.addr;}
    else if(b.cls==='ware'){kind=r.chance(.25)?'aband':'ware';name=kind==='aband'?'Disused warehouse':S+' Logistics';}
    else{
      const roll=r.next(),dist=b.district;
      kind=dist==='downtown'?(roll<.8?'office':'shop'):dist==='oldtown'?(roll<.65?'shop':'apart'):(roll<.35?'shop':roll<.65?'office':'apart');
      if(kind==='shop'){sub=dist==='downtown'?r.pick(['cafe','bar','pharmacy','books','cafe']):pickW(r,SHOP_W);
        name=sub==='bar'?r.pick(PUBS):sub==='cafe'?r.pick([S+"'s Café",'The Copper Kettle','Steam & Grain','Corner Cup']):S+' '+({bakery:'Bakery',thrift:'Thrift',hardware:'Hardware',pharmacy:'Pharmacy',barber:'Barbers',books:'Books',takeaway:"Fish & Chips",grocer:'Grocers'}[sub]);}
      else if(kind==='office')name=r.pick([S+' & '+r.pick(SURN)+' LLP',S+' Holdings',ave.replace(' Avenue','')+' House','Meridian Insurance','Northgate Media',S+' Partners']);
      else name=ave.replace(' Avenue','')+' '+r.pick(['Court','Mansions','Lofts','Buildings','House']);
    }
    b.kind=kind;b.sub=sub;b.name=name;
    if(kind!=='svc'&&!b.door.stuck)city.inter.push({type:'bdoor',x:b.door.x+b.door.nx*1.3,z:b.door.z+b.door.nz*1.3,ref:b});
  });
}

/** Solid street furniture added after everything else: parked cars along kerbs and loading docks behind warehouses. Uses its own RNG so the base layout is unchanged. */
function genExtras(city,seed){
  const R=new RNG(hash3(seed,5150,1)),cell=(x,z)=>city.cols[clampi(Math.floor((x+HALF)/C),0,N-1)+clampi(Math.floor((z+HALF)/C),0,N-1)*N];
  city.parked=[];city.docks=[];
  const P={residential:.5,oldtown:.55,downtown:.45,services:.45,industrial:.2,park:.25,river:0};
  for(let g=0;g<=N;g++){const L=(g-8)*C;if(Math.abs(L)>990)continue;
    for(let k=0;k<N;k++){const a0=(k-8)*C;
      for(const side of [-1,1])for(const vert of [true,false]){
        if(!city.segOn(vert,g,a0+1))continue;            // no road here, so nothing parked
        const d=vert?districtAt(clampi(g-(side<0?1:0),0,N-1),k):districtAt(k,clampi(g-(side<0?1:0),0,N-1));
        if(!R.chance(P[d]||0))continue;let s=a0+R.range(16,30);
        while(s<a0+C-18){if(R.chance(.24)){const x=vert?L+side*4.3:s,z=vert?s:L+side*4.3,w=vert?.95:2.15,dd=vert?2.15:.95;
            if(!(z>city.river.z0-3&&z<city.river.z1+3)){city.parked.push({x,z,ry:vert?(side>0?Math.PI:0):(side>0?Math.PI/2:-Math.PI/2),c:R.next(),van:R.chance(.15)});cell(x,z).push({x0:x-w,x1:x+w,z0:z-dd,z1:z+dd});}}
          s+=R.range(6,14);}
      }}}
  for(const b of city.buildings){if(b.cls!=='ware'||b.service||!R.chance(.6))continue;
    const D=b.door,dep=D.nx?b.w:b.d,x=D.x-D.nx*(dep+1.15),z=D.z-D.nz*(dep+1.15),w=D.nx?2.2:6,dd=D.nx?6:2.2,rc={x0:x-w/2,x1:x+w/2,z0:z-dd/2,z1:z+dd/2};
    if(Math.abs(x)>HALF-12||Math.abs(z)>HALF-12)continue;
    if(city.inter.some(i=>i.x>rc.x0-1.6&&i.x<rc.x1+1.6&&i.z>rc.z0-1.6&&i.z<rc.z1+1.6))continue;
    if(cell(x,z).some(q=>q.x0<rc.x1&&q.x1>rc.x0&&q.z0<rc.z1&&q.z1>rc.z0))continue;
    cell(x,z).push(rc);city.docks.push({x,z,w,d:dd});}
}

/** Street path that visits stops in order (open line, not a loop), crossing the river only on bridges. Returns [{x,z,stop?}]. */
function linePath(city,ord){
  const sn=v=>Math.round(v/C)*C,north=z=>z<city.river.z0;
  const way=st=>st.vert?{x:sn(st.x),z:st.z,stop:st.id}:{x:st.x,z:sn(st.z),stop:st.id};
  const corner=(w,st)=>st.vert?{x:w.x,z:sn(w.z)}:{x:sn(w.x),z:w.z};
  const pts=[way(ord[0])];
  for(let i=0;i+1<ord.length;i++){
    const A=ord[i],B=ord[i+1],wa=way(A),wb=way(B),ca=corner(wa,A),cb=corner(wb,B);
    pts.push(ca);
    if(north(ca.z)===north(cb.z)){   // turn at whichever corner keeps the bus on dry land
      const leg=(p,q)=>{for(let t=0;t<=1;t+=.05){const x=p.x+(q.x-p.x)*t,z=p.z+(q.z-p.z)*t,gx=Math.round(x/C)+8,gz=Math.round(z/C)+8,bx=Math.floor((x+HALF)/C),bz=Math.floor((z+HALF)/C);
        if(Math.abs(p.x-q.x)<.01?!city.dry([gx-1,bz],[gx,bz]):!city.dry([bx,gz-1],[bx,gz]))return false;}return true;};
      const c1={x:cb.x,z:ca.z},c2={x:ca.x,z:cb.z};pts.push(leg(ca,c1)&&leg(c1,cb)?c1:leg(ca,c2)&&leg(c2,cb)?c2:c1);}
    else{const br=city.bridges.reduce((p,b)=>Math.abs(b-(ca.x+cb.x)/2)<Math.abs(p-(ca.x+cb.x)/2)?b:p);pts.push({x:br,z:ca.z},{x:br,z:cb.z},{x:cb.x,z:cb.z});}
    pts.push(cb,wb);
  }
  const out=[];for(const p of pts){const q=out[out.length-1];if(q&&Math.abs(q.x-p.x)<.01&&Math.abs(q.z-p.z)<.01){if(p.stop!==undefined)q.stop=p.stop;continue;}out.push(Object.assign({},p));}
  return out;
}
/** Three numbered lines between named terminals. Every stop is on at least one line; the hub stops are shared so you can change. */
function busLines(city){
  const S=city.stops,south=S.filter(s=>s.z>city.river.z1),north=S.filter(s=>s.z<-625),mid=S.filter(s=>!south.includes(s)&&!north.includes(s));
  const byX=a=>a.slice().sort((p,q)=>p.x-q.x);
  let a=byX(mid.filter(s=>s.z<-190)),b=byX(mid.filter(s=>s.z>=-190));
  if(a.length<2||b.length<2){a=byX(mid.filter((s,i)=>i%2===0));b=byX(mid.filter((s,i)=>i%2===1));}
  const camp=S.find(s=>s.svc===null);let c;
  if(GRID){   // other maps: one line for the northern half of town, one for the southern, and a connector across
    const zs=S.map(s=>s.z).sort((p,q)=>p-q),zm=zs[zs.length>>1],mx=S.reduce((t,s)=>t+s.x,0)/S.length,byZ=S.slice().sort((p,q)=>p.z-q.z),near=L=>L.reduce((p,q)=>Math.abs(q.x-mx)<Math.abs(p.x-mx)?q:p);
    a=byX(S.filter(s=>s.z<zm));b=byX(S.filter(s=>s.z>=zm));c=[byZ[0],byZ[1],near(a),near(b)];if(camp)c.push(camp);c.push(byZ[byZ.length-2],byZ[byZ.length-1]);c.sort((p,q)=>p.z-q.z);
  }else{const hub=L=>L.reduce((p,q)=>Math.abs(q.x)<Math.abs(p.x)?q:p);c=[...byX(north),hub(a),hub(b)];if(camp&&!c.includes(camp))c.push(camp);c.push(...byX(south));}
  const L=[{id:1,title:city.transit.lines[0],col:'#2d5fa0',stops:a},{id:2,title:city.transit.lines[1],col:'#3a8a4a',stops:b},{id:3,title:city.transit.lines[2],col:'#c0702a',stops:c.filter((s,i)=>c.indexOf(s)===i)}];
  return L.filter(l=>l.stops.length>=2).map(l=>{const pts=linePath(city,l.stops);return {id:l.id,title:l.title,col:l.col,stops:l.stops.map(s=>s.id),out:pts,back:pts.slice().reverse()};});
}

/** Push a circle (p.x,p.z,r) out of buildings and water. Slides along walls. */
export function collide(city,p,r){
  const bx=clampi(Math.floor((p.x+HALF)/C),0,N-1),bz=clampi(Math.floor((p.z+HALF)/C),0,N-1);
  for(const L of [city.cols[bx+bz*N],city.big])for(const c of L){
    const nx=clamp(p.x,c.x0,c.x1),nz=clamp(p.z,c.z0,c.z1),dx=p.x-nx,dz=p.z-nz,d2=dx*dx+dz*dz;
    if(d2>=r*r)continue;
    if(d2>1e-9){const d=Math.sqrt(d2);p.x=nx+dx/d*r;p.z=nz+dz/d*r;}
    else{const l=p.x-c.x0,rr=c.x1-p.x,t=p.z-c.z0,b=c.z1-p.z,m=Math.min(l,rr,t,b);if(m===l)p.x=c.x0-r;else if(m===rr)p.x=c.x1+r;else if(m===t)p.z=c.z0-r;else p.z=c.z1+r;}
  }
  p.x=clamp(p.x,-990,990);p.z=clamp(p.z,-990,990);
}
/** True when a point lies inside a building footprint (used by the camera). */
export function blocked(city,x,z){
  const bx=clampi(Math.floor((x+HALF)/C),0,N-1),bz=clampi(Math.floor((z+HALF)/C),0,N-1);
  for(const c of city.cols[bx+bz*N])if(x>c.x0-.3&&x<c.x1+.3&&z>c.z0-.3&&z<c.z1+.3)return true;
  return false;
}
