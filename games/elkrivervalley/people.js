/* ================= HUM — "one rig, many people" =================
   A seeded, fully procedural character system. No external meshes, textures or animation clips:
   every body, face, hairstyle, garment and motion is generated in code from a small JSON recipe.
   The core (recipe / build / pose / fk) does not depend on THREE, so it can run in a worker or a test page;
   HUM.mesh() wraps a build in a single THREE.SkinnedMesh (one draw call per person, one shared material). */
const HUM=(function(){
'use strict';
const PI=Math.PI,TAU=PI*2;
/* ---------- seeded randomness ---------- */
function rng(seed){let a=(seed>>>0)||1;return function(){a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
function hashStr(s){let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619);}return h>>>0;}
function pickW(r,list){let s=0;for(const it of list)s+=it[1];let x=r()*s;for(const it of list){x-=it[1];if(x<=0)return it[0];}return list[list.length-1][0];}
const pick=(r,a)=>a[Math.floor(r()*a.length)%a.length];
const hex=s=>typeof s==='number'?s:parseInt(String(s).replace('#',''),16);
const rgb=h=>{h=hex(h);return[((h>>16)&255)/255,((h>>8)&255)/255,(h&255)/255];};
const mix=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];
const mul=(a,k)=>[a[0]*k,a[1]*k,a[2]*k];
const toHex=c=>'#'+c.map(v=>Math.max(0,Math.min(255,Math.round(v*255))).toString(16).padStart(2,'0')).join('');

/* ---------- editable demographics & wardrobe config (plain JSON) ---------- */
const CFG={
  // Skin tones span light to deep; weights roughly follow Kanawha/Clay county census mix. Edit freely.
  skin:[['#f4d9c6',10],['#ecc6a8',22],['#e0b090',22],['#cf9a76',14],['#b88260',8],['#99623f',7],['#774a2e',6],['#58341f',5],['#3f2416',3]],
  hair:[['#16110e',20],['#2e2119',24],['#4a3424',18],['#6b4c32',12],['#8f6b45',8],['#b8935f',6],['#d2b47c',4],['#7d3b1f',5],['#a4502a',3]],
  grey:['#6f6a66','#9a9590','#c4c0bb','#e2e0dc'],
  eyes:[['#3d2716',40],['#5d4126',16],['#36587a',20],['#55704f',12],['#7a8796',8],['#8a6a3a',4]],
  ages:[[16,24,13],[25,39,24],[40,59,31],[60,86,32]],
  districts:{
    downtown:{local:30,shopper:30,office:25,worker:8,jogger:4,hiker:3},
    residential:{local:55,shopper:10,dogwalk:0,worker:10,jogger:10,office:8,hiker:7},
    rural:{local:62,worker:18,hunter:8,jogger:4,hiker:8},
    wild:{hiker:60,local:20,hunter:15,jogger:5},
    industrial:{worker:70,local:20,office:10},
    waterfront:{local:35,fisher:30,hiker:20,jogger:15},
    trail:{hiker:55,jogger:20,local:15,fisher:10}
  },
  roles:{
    local:{top:{flannel:22,tee:28,longtee:14,hoodie:16,work:6,sweater:10,polo:6},bottom:{jeans:62,work:14,sweats:8,leggings:8,camo:4,shorts:4},hat:{none:52,cap:38,beanie:10},shoes:{boots:42,sneakers:50,workboots:8},acc:{none:70,phone:15,bag:15}},
    shopper:{top:{tee:24,blouse:20,sweater:18,hoodie:14,polo:12,longtee:12},bottom:{jeans:55,leggings:15,skirt:10,work:10,shorts:10},hat:{none:85,cap:12,beanie:3},shoes:{sneakers:65,dress:25,boots:10},acc:{bag:55,phone:25,none:20}},
    office:{top:{polo:25,blouse:30,shirt:35,sweater:10},bottom:{slacks:60,skirt:15,jeans:25},hat:{none:100},shoes:{dress:80,sneakers:20},acc:{bag:40,phone:30,none:30}},
    worker:{top:{hivis:40,work:30,tee:20,flannel:10},bottom:{work:55,jeans:45},hat:{hardhat:35,cap:45,none:20},shoes:{workboots:90,boots:10},acc:{none:80,phone:20}},
    hunter:{top:{camo:45,flannel:35,hoodie:20},bottom:{camo:50,work:25,jeans:25},hat:{cap:55,beanie:30,orange:15},shoes:{boots:100},acc:{backpack:40,none:60}},
    hiker:{top:{athletic:35,longtee:20,flannel:15,tee:20,hoodie:10},bottom:{shorts:30,work:20,leggings:25,jeans:25},hat:{none:40,cap:35,bucket:15,beanie:10},shoes:{boots:55,sneakers:45},acc:{backpack:70,none:30}},
    jogger:{top:{athletic:85,tee:15},bottom:{shorts:55,leggings:45},hat:{none:60,cap:30,beanie:10},shoes:{sneakers:100},acc:{none:70,phone:30}},
    fisher:{top:{flannel:35,tee:30,hoodie:20,camo:15},bottom:{jeans:50,work:30,camo:20},hat:{cap:55,bucket:35,none:10},shoes:{boots:80,sneakers:20},acc:{none:100}}
  },
  colors:{
    tee:['#f1f0ea','#2b2b2e','#7d1f24','#30425e','#5f6f4c','#c9b28a','#3f7fa8','#d36b2a','#6b5a8a','#a8a8a8','#b03a48','#2f6d5a'],
    longtee:['#e9e6dd','#4a4a4e','#5a2f2a','#2f3f5a','#6a6248'],
    flannel:['#8e2222','#2c4b7a','#3d5a35','#7a4a2a','#5d2a5a','#a03a2a','#2f2f35'],
    hoodie:['#3a3a3e','#7a1f2a','#25365a','#6a6a6e','#3b5a3b','#b8a888','#1e1e22','#cfcfcf'],
    sweater:['#a0522d','#6b2c34','#2f4f4f','#c8b89a','#5a5a7a','#8a8a6a'],
    polo:['#1f3a6a','#f2f2f2','#2c5a3a','#8a1c2a','#b8a272','#4a4a52'],
    blouse:['#f2ece4','#c8d8e8','#e6c8c8','#5a7a9a','#8aa080','#d8b878'],
    shirt:['#f4f4f6','#cfe0f0','#e8e2d6','#9ab0c8'],
    work:['#4f6a8a','#6b5d48','#3d4a3a','#7a7468'],
    athletic:['#ff6a3d','#2fa8d8','#a6d83a','#e83a7a','#f2f2f2','#202024','#7a5ad8'],
    hivis:['#d9f03a','#f08a20'],camo:['#7a7a5a'],
    jeans:['#2f4566','#3c5a82','#22324a','#5a7090','#2a2a30'],work:['#7a6a4e','#4a4a3e','#8a7a5a','#3a3e44'],
    slacks:['#2a2c32','#4a4a50','#5a4e40','#1f2633'],sweats:['#5a5a5e','#2a2a2e','#3a4a6a'],leggings:['#1a1a1e','#2a2a3a','#3a2a3a'],
    shorts:['#7a6a52','#3c5a82','#2a2a2e','#6a7a5a','#b8a888'],skirt:['#2a2c40','#6a2a3a','#4a5a4a','#c8b89a'],
    shoes:{boots:['#5a3d26','#3a2a1e','#6b4c32'],workboots:['#8a6a3a','#5a3d26'],sneakers:['#f2f2f2','#2a2a2e','#c8c8c8','#3a5a8a','#a83a3a'],dress:['#1a1614','#3a2418']},
    hat:{cap:['#2a2a2e','#8a1c2a','#1f3a6a','#3d5a35','#c8b89a','#e86a20','#f2f2f2'],beanie:['#3a3a3e','#8a1c2a','#e86a20','#2c4b7a','#c8b89a'],hardhat:['#f2d23a','#f2f2f2','#e86a20','#2f6ab8'],bucket:['#8a8a6a','#5a6a4a','#c8b89a'],orange:['#ff6a00']},
    outer:{chore:['#8a6a3a','#5a4a32','#3a3a2e'],puffer:['#1e1e24','#2c4b7a','#7a1f2a','#3d5a35','#c8b89a','#e86a20'],fleece:['#3a3a3e','#5a4a3a','#2c4b7a','#7a6a5a'],rain:['#f2d23a','#2fa8d8','#d83a3a','#3d7a4a'],denim:['#3c5a82','#5a7090'],vest:['#1e1e24','#3d5a35','#7a6a52'],hivisvest:['#d9f03a','#f08a20']},
    bag:['#5a3d26','#2a2a2e','#8a1c2a','#c8b89a'],pack:['#2a2a2e','#3d5a35','#8a1c2a','#2c4b7a','#e86a20','#5a5a5e']
  }
};
const PAT={plain:0,denim:1,plaid:2,camo:3,knit:4,hivis:5,skin:6,canvas:7};
const SLEEVE={tee:'short',polo:'short',athletic:'short',hivis:'short',longtee:'long',flannel:'long',hoodie:'long',sweater:'long',blouse:'long',shirt:'long',work:'long',camo:'long'};
const TOPPAT={flannel:'plaid',sweater:'knit',camo:'camo',work:'canvas',hivis:'plain'};
const BOTPAT={jeans:'denim',work:'canvas',camo:'camo',shorts:'canvas'};

/* ---------- recipe: a small deterministic description of one person ---------- */
function recipe(seed,ctx){
  ctx=ctx||{};const r=rng(typeof seed==='string'?hashStr(seed):seed);
  const tempF=ctx.tempF!=null?ctx.tempF:60,rain=!!ctx.rain,night=!!ctx.night;
  const dk=ctx.district&&CFG.districts[ctx.district]?ctx.district:'rural';
  const role=ctx.role||pickW(r,Object.entries(CFG.districts[dk]));
  const RO=CFG.roles[role]||CFG.roles.local;
  const ab=pickW(r,CFG.ages.map(a=>[a,a[2]]));const age=Math.round(ab[0]+r()*(ab[1]-ab[0]));
  const frame=r()<.5?.08+r()*.22:.7+r()*.25;          // 0 = broad-shouldered / narrow-hipped, 1 = narrow-shouldered / wider-hipped
  const fem=frame>.5;
  let height=(fem?1.63:1.77)+(r()+r()+r()-1.5)*.09;if(age>70)height-=.03;if(age<18)height-=.03;
  let build=Math.min(1,Math.max(0,(r()+r())/2*.9+(age>40?.12:0)-(role==='jogger'?.25:0)));
  const skin=pickW(r,CFG.skin);
  let hairC=pickW(r,CFG.hair);const greyP=Math.max(0,(age-38)/40);if(r()<greyP)hairC=CFG.grey[Math.min(3,Math.floor((age-40)/12+r()*1.2))|0]||CFG.grey[3];
  const darkSkin=rgb(skin).reduce((a,b)=>a+b)<1.5;if(darkSkin&&r()<.8&&!CFG.grey.includes(hairC))hairC=pick(r,['#16110e','#1f1812','#2a1d15']);
  const hairStyles=fem?[['long',26],['ponytail',22],['bun',10],['short',14],['curly',14],['bob',14]]:[['short',40],['buzz',22],['side',16],['curly',8],['long',4],['bald',age>45?18:3],['balding',age>40?16:2]];
  const hair={style:pickW(r,hairStyles),color:hairC};
  const beard=!fem&&age>18?pickW(r,[['none',52],['stubble',14],['beard',20],['goatee',7],['mustache',7]]):'none';
  const eyes=pickW(r,CFG.eyes);
  const glasses=r()<(age>45?.45:.15);
  const cold=tempF<48,cool=tempF<62,hot=tempF>78;
  const C=k=>pick(r,CFG.colors[k]||['#777777']);
  let topT=pickW(r,Object.entries(RO.top));if(hot&&SLEEVE[topT]==='long'&&r()<.7)topT=role==='jogger'||role==='hiker'?'athletic':'tee';if(cool&&SLEEVE[topT]==='short'&&r()<.6)topT=r()<.5?'longtee':'hoodie';
  if(fem&&topT==='shirt')topT='blouse';
  let botT=pickW(r,Object.entries(RO.bottom));if(cool&&botT==='shorts')botT=role==='jogger'?'leggings':'jeans';if(hot&&botT==='jeans'&&r()<.35)botT='shorts';if(!fem&&(botT==='skirt'||(botT==='leggings'&&role!=='jogger')))botT=role==='office'?'slacks':'jeans';
  const top={type:topT,color:topT==='camo'?C('camo'):C(topT),pat:TOPPAT[topT]||'plain'};
  const bottom={type:botT,color:C(botT),pat:BOTPAT[botT]||(botT==='leggings'||botT==='sweats'?'knit':'plain')};
  let outer=null;
  if(cold||(cool&&r()<.35)||(rain&&r()<.55)){const ot=rain&&r()<.6?'rain':cold?pickW(r,[['puffer',35],['chore',30],['fleece',20],['vest',8],['denim',7]]):pickW(r,[['fleece',30],['chore',25],['denim',20],['vest',25]]);outer={type:ot,color:pick(r,CFG.colors.outer[ot]),pat:ot==='chore'?'canvas':ot==='denim'?'denim':'plain'};}
  if(role==='worker'&&!outer&&topT!=='hivis'&&r()<.5)outer={type:'hivisvest',color:C('hivis'),pat:'hivis'};
  const shoeT=pickW(r,Object.entries(RO.shoes));const shoes={type:shoeT,color:pick(r,CFG.colors.shoes[shoeT])};
  let hatT=pickW(r,Object.entries(RO.hat));if(cold&&hatT==='none'&&r()<.45)hatT='beanie';if(hatT==='orange')hatT='beanie';
  const hat=hatT==='none'?null:{type:hatT,color:hatT==='beanie'&&RO.hat.orange&&r()<.4?'#ff6a00':pick(r,CFG.colors.hat[hatT]||CFG.colors.hat.cap)};
  let acc=pickW(r,Object.entries(RO.acc));const accs=[];if(acc!=='none')accs.push(acc);if(role==='fisher')accs.push('rod');
  if(rain&&r()<.45&&!accs.includes('backpack'))accs.push('umbrella');
  const gloves=cold&&r()<.5?pick(r,['#2a2a2e','#5a3d26','#7a6a52']):null;
  const hood=rain&&!accs.includes('umbrella')&&(topT==='hoodie'||outer&&outer.type==='rain')&&!hat;
  return{v:1,seed:typeof seed==='string'?hashStr(seed):seed,role,age,frame:+frame.toFixed(3),height:+height.toFixed(3),build:+build.toFixed(3),skin,hair,beard,eyes,glasses,
    top,bottom,outer,shoes,hat,gloves,hood,acc:accs,bag:C('bag'),pack:C('pack'),gait:+(.92+r()*.18-(age>65?.15:0)).toFixed(3),posture:+((age>65?.12:0)+r()*.05).toFixed(3),
    pers:pickW(r,[['calm',50],['friendly',30],['shy',12],['curious',8]])};
}

/* ---------- geometry kit (pure JS) ---------- */
function xf(o){o=o||{};const s=o.s||[1,1,1],r=o.r||[0,0,0],t=o.t||[0,0,0];
  const cx=Math.cos(r[0]),sx=Math.sin(r[0]),cy=Math.cos(r[1]),sy=Math.sin(r[1]),cz=Math.cos(r[2]),sz=Math.sin(r[2]);
  const rot=(x,y,z)=>{const y1=y*cx-z*sx,z1=y*sx+z*cx;const x2=x*cy+z1*sy,z2=-x*sy+z1*cy;return[x2*cz-y1*sz,x2*sz+y1*cz,z2];};
  return{p:(x,y,z)=>{const q=rot(x*s[0],y*s[1],z*s[2]);return[q[0]+t[0],q[1]+t[1],q[2]+t[2]];},n:(x,y,z)=>{const q=rot(x/s[0],y/s[1],z/s[2]);const l=Math.hypot(q[0],q[1],q[2])||1;return[q[0]/l,q[1]/l,q[2]/l];}};}
function Acc(){this.P=[];this.N=[];this.U=[];this.C=[];this.B=[];}
Acc.prototype.tri=function(a,b,c,bone,col,cell){ // a,b,c: [x,y,z,nx,ny,nz,u,v]
  const e1=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],e2=[c[0]-a[0],c[1]-a[1],c[2]-a[2]];const fn=[e1[1]*e2[2]-e1[2]*e2[1],e1[2]*e2[0]-e1[0]*e2[2],e1[0]*e2[1]-e1[1]*e2[0]];
  if(Math.abs(fn[0])+Math.abs(fn[1])+Math.abs(fn[2])<1e-12)return;
  const an=[a[3]+b[3]+c[3],a[4]+b[4]+c[4],a[5]+b[5]+c[5]];if(fn[0]*an[0]+fn[1]*an[1]+fn[2]*an[2]<0){const t=b;b=c;c=t;}
  const cu=(cell%4)*.25,cv=Math.floor(cell/4)*.5;
  for(const v of[a,b,c]){this.P.push(v[0],v[1],v[2]);this.N.push(v[3],v[4],v[5]);this.U.push(cu+.01+(((v[6]%1)+1)%1)*.23,cv+.01+Math.min(1,Math.max(0,v[7]))*.48);this.C.push(col[0],col[1],col[2]);this.B.push(bone);}
};
function grid(acc,nu,nv,f,bone,col,cell,T){const X=xf(T);const V=[];
  for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){const q=f(i/nu,j/nv);const p=X.p(q[0],q[1],q[2]),n=X.n(q[3],q[4],q[5]);V.push([p[0],p[1],p[2],n[0],n[1],n[2],q[6],q[7]]);}
  for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const a=V[j*(nu+1)+i],b=V[j*(nu+1)+i+1],c=V[(j+1)*(nu+1)+i+1],d=V[(j+1)*(nu+1)+i];acc.tri(a,b,c,bone,col,cell);acc.tri(a,c,d,bone,col,cell);}}
// sphere / sphere-band. th: polar angle range from +y; ph: azimuth range (x=cos, z=sin)
function sphere(acc,r,nu,nv,bone,col,cell,T,th0=0,th1=PI,ph0=0,ph1=TAU){grid(acc,nu,nv,(u,v)=>{const th=th0+(th1-th0)*v,ph=ph0+(ph1-ph0)*u;const x=Math.sin(th)*Math.cos(ph),y=Math.cos(th),z=Math.sin(th)*Math.sin(ph);return[x*r,y*r,z*r,x,y,z,u*2,v];},bone,col,cell,T);}
// lathe along y. prof: [[y, rx, rz?], ...]; uv: u around, v along (scaled by vs)
function lathe(acc,prof,nu,bone,col,cell,T,vs=1,ph0=0,ph1=TAU){const n=prof.length;grid(acc,nu,n-1,(u,v)=>{const k=Math.round(v*(n-1));const p=prof[k],pa=prof[Math.max(0,k-1)],pb=prof[Math.min(n-1,k+1)];const ph=ph0+(ph1-ph0)*u;const c=Math.cos(ph),s=Math.sin(ph);
    const rx=p[1],rz=p[2]!=null?p[2]:p[1];const dy=pb[0]-pa[0],dr=(pb[1]-pa[1]);const sg=dy<0?-1:1;let nx=c*Math.abs(dy)/Math.max(rx,1e-4),nz=s*Math.abs(dy)/Math.max(rz,1e-4),ny=-sg*dr/Math.max(rx,1e-4);if(Math.abs(dy)<1e-6&&Math.abs(dr)<1e-6){nx=c;nz=s;ny=0;}
    return[c*rx,p[0],s*rz,nx,ny,nz,u*2,Math.abs(p[0]-prof[0][0])*vs];},bone,col,cell,T);}
function box(acc,w,h,d,bone,col,cell,T){const X=xf(T);const hw=w/2,hh=h/2,hd=d/2;
  const F=[[[1,0,0],[0,0,-1],[0,1,0]],[[-1,0,0],[0,0,1],[0,1,0]],[[0,1,0],[1,0,0],[0,0,-1]],[[0,-1,0],[1,0,0],[0,0,1]],[[0,0,1],[1,0,0],[0,1,0]],[[0,0,-1],[-1,0,0],[0,1,0]]];
  for(const [n,u,v] of F){const c=[n[0]*hw,n[1]*hh,n[2]*hd];const su=Math.abs(u[0])*hw+Math.abs(u[1])*hh+Math.abs(u[2])*hd,sv=Math.abs(v[0])*hw+Math.abs(v[1])*hh+Math.abs(v[2])*hd;
    const Q=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>{const p=X.p(c[0]+u[0]*su*a+v[0]*sv*b,c[1]+u[1]*su*a+v[1]*sv*b,c[2]+u[2]*su*a+v[2]*sv*b),nn=X.n(n[0],n[1],n[2]);return[p[0],p[1],p[2],nn[0],nn[1],nn[2],(a+1)/2,(b+1)/2];});
    acc.tri(Q[0],Q[1],Q[2],bone,col,cell);acc.tri(Q[0],Q[2],Q[3],bone,col,cell);}}

/* ---------- skeleton: one shared rig, proportions scale with the recipe ---------- */
const BONES=['root','hips','spine','chest','neck','head','eyes','jaw','clavL','uarmL','farmL','handL','clavR','uarmR','farmR','handR','thighL','shinL','footL','thighR','shinR','footR'];
const BI={};BONES.forEach((b,i)=>BI[b]=i);
function dims(R){const H=R.height,f=R.frame,b=R.build;return{H,f,b,hipY:.52*H,thigh:.245*H,shin:.235*H,uarm:.175*H,farm:.15*H,sw:(.108-.014*f+.014*b)*H,hw:(.05+.012*f+.012*b)*H,
  spine:.06*H,chest:.09*H,neckY:.13*H,headY:.032*H,headR:.066*H};}
function skeleton(R){const D=dims(R),H=D.H;const def={root:[null,0,0,0],hips:['root',0,D.hipY,0],spine:['hips',0,D.spine,0],chest:['spine',0,D.chest,0],neck:['chest',0,D.neckY,0],head:['neck',0,D.headY,0],
    eyes:['head',0,.08*H,-.048*H],jaw:['head',0,.038*H,-.035*H]};
  for(const [s,sg] of[['L',-1],['R',1]]){def['clav'+s]=['chest',sg*.03*H,.115*H,0];def['uarm'+s]=['clav'+s,sg*(D.sw-.03*H),0,0];def['farm'+s]=['uarm'+s,0,-D.uarm,0];def['hand'+s]=['farm'+s,0,-D.farm,0];
    def['thigh'+s]=['hips',sg*D.hw,-.01*H,0];def['shin'+s]=['thigh'+s,0,-D.thigh,0];def['foot'+s]=['shin'+s,0,-D.shin,0];}
  const bones=BONES.map(n=>({name:n,parent:def[n][0]==null?-1:BI[def[n][0]],pos:[def[n][1],def[n][2],def[n][3]]}));
  for(const b of bones){const p=b.parent<0?[0,0,0]:bones[b.parent].world;b.world=[p[0]+b.pos[0],p[1]+b.pos[1],p[2]+b.pos[2]];}
  return bones;}

/* ---------- body + wardrobe assembly ---------- */
function build(R,opt){opt=opt||{};const lod=opt.lod||0;const D=dims(R),H=D.H,b=D.b,f=D.f;const A=new Acc();const sk=skeleton(R);
  const seg=lod?6:10,segS=lod?6:12;
  const SK=rgb(R.skin),HC=rgb(R.hair.color);const lip=mix(SK,[.55,.25,.25],.28);
  const top=R.top,bot=R.bottom,out=R.outer;
  const torsoC=out&&out.type!=='hivisvest'?rgb(out.color):rgb(top.color),torsoP=PAT[out&&out.type!=='hivisvest'?out.pat:top.pat]||0;
  const sleeveFromOuter=out&&!['vest','hivisvest'].includes(out.type);
  const slC=sleeveFromOuter?rgb(out.color):rgb(top.color),slP=PAT[sleeveFromOuter?out.pat:top.pat]||0;
  const sleeve=sleeveFromOuter?'long':SLEEVE[top.type]||'long';
  const botC=rgb(bot.color),botP=PAT[bot.pat]||0,legSkin=bot.type==='skirt'||bot.type==='shorts';
  const legsC=bot.type==='skirt'?(R.age>30?mix(SK,[.2,.2,.22],.55):SK):SK;
  const k=PAT.skin;
  // torso profile (y relative to hips bone): [y, half-width, half-depth]
  const dz=.58+.12*b,belly=.03*b*H;
  const prof=[[-.07*H,.02*H,.02*H],[-.055*H,.075*H,.06*H],[-.02*H,(.088+.012*f+.028*b)*H,(.062+.02*b)*H],[.03*H,(.084+.01*f+.032*b)*H,(.058+.028*b)*H+belly*.6],[.075*H,(.078-.006*f+.04*b)*H,(.054+.03*b)*H+belly],
    [.15*H,(.088-.006*f+.028*b)*H,(.06+.018*b)*H+belly*.4],[.2*H,(.098-.012*f+.018*b)*H,(.062+.012*b)*H],[.235*H,(.094-.012*f+.014*b)*H,(.056+.01*b)*H],[.262*H,.07*H,.046*H],[.282*H,.04*H,.034*H],[.29*H,.03*H,.028*H]];
  const at=y=>{for(let i=1;i<prof.length;i++)if(y<=prof[i][0]){const a=prof[i-1],c=prof[i],t=(y-a[0])/(c[0]-a[0]||1);return[y,a[1]+(c[1]-a[1])*t,a[2]+(c[2]-a[2])*t];}return prof[prof.length-1];};
  const slice=(y0,y1,off,bone,col,cell)=>{const P=[at(y0)];for(const p of prof)if(p[0]>y0&&p[0]<y1)P.push(p);P.push(at(y1));lathe(A,P.map(p=>[p[0]-off,p[1],p[2]]),segS,bone,col,cell,{},4);};
  const waist=.01*H;
  slice(-.07*H,waist,0,BI.hips,botC,botP);                            // pelvis in trouser fabric
  slice(waist-.004*H,.07*H,0,BI.hips,torsoC,torsoP);                 // shirt tail / jacket hem
  slice(.055*H,.16*H,D.spine,BI.spine,torsoC,torsoP);
  slice(.145*H,.29*H,D.spine+D.chest,BI.chest,torsoC,torsoP);
  if(out&&out.type!=='hivisvest'&&['chore','puffer','fleece','rain','denim','vest'].includes(out.type)){ // zip / placket line and open collar
    box(A,.006*H,.2*H,.006*H,BI.chest,mul(torsoC,.55),0,{t:[0,.09*H,-at(.21*H)[2]-.001*H]});
    lathe(A,[[.255*H,.052*H,.04*H],[.29*H,.045*H,.036*H]],segS,BI.chest,mul(torsoC,.85),torsoP,{t:[0,-D.spine-D.chest+.005*H,0]});}
  if(out&&out.type==='puffer')for(let i=0;i<4;i++){const y=.02*H+i*.05*H;lathe(A,[[y-.004*H,at(y+D.spine+D.chest)[1]*1.04,at(y+D.spine+D.chest)[2]*1.04],[y+.004*H,at(y+D.spine+D.chest)[1]*1.04,at(y+D.spine+D.chest)[2]*1.04]],segS,BI.chest,mul(torsoC,.8),0,{});}
  if(!out&&['polo','flannel','shirt','work','blouse'].includes(top.type))lathe(A,[[.262*H,.048*H,.038*H],[.288*H,.042*H,.034*H]],segS,BI.chest,mul(torsoC,.92),torsoP,{t:[0,-D.spine-D.chest,0]});
  if(top.type==='hoodie'&&!R.hood)sphere(A,.05*H,8,5,BI.chest,mul(rgb(top.color),.9),0,{t:[0,.25*H,.045*H],s:[1.25,.55,.7]});
  if(out&&out.type==='hivisvest'||top.type==='hivis'){const vc=rgb(out&&out.type==='hivisvest'?out.color:top.color);const off=D.spine+D.chest;
    const P=[];for(let y=.07*H;y<=.25*H;y+=.045*H){const q=at(y+.0);P.push([y,q[1]*1.03,q[2]*1.05]);}lathe(A,P.map(p=>[p[0]-off+.0*H,p[1],p[2]]),segS,BI.chest,vc,PAT.hivis,{},3);}
  // belt
  if(['jeans','work','slacks','camo'].includes(bot.type)&&(!out||out.type==='vest'||out.type==='hivisvest'))lathe(A,[[waist-.006*H,at(waist)[1]*1.02,at(waist)[2]*1.03],[waist+.006*H,at(waist)[1]*1.02,at(waist)[2]*1.03]],segS,BI.hips,[.16,.11,.08],0,{});
  if(bot.type==='skirt')lathe(A,[[waist,at(waist)[1]*1.04,at(waist)[2]*1.04],[-.06*H,.1*H,.075*H],[-.16*H,.115*H,.09*H]],segS,BI.hips,botC,botP,{},3);
  // neck & head
  lathe(A,[[-.02*H,(.03+.012*b)*H],[.03*H,(.028+.008*b)*H],[.06*H,.027*H]],seg,BI.neck,SK,k,{});
  const hr=D.headR;const HC0=[0,.07*H,0];
  sphere(A,hr,segS,lod?6:10,BI.head,SK,k,{t:HC0,s:[.84+.04*b,1,.94]});
  sphere(A,hr*.72,seg,6,BI.head,SK,k,{t:[0,.04*H,-.012*H],s:[.86+.08*(1-f)+.1*b,.8,.92]});           // jaw & cheeks
  for(const s of[-1,1])sphere(A,.017*H,6,5,BI.head,mul(SK,.94),k,{t:[s*.056*H,.068*H,.004*H],s:[.42,1,.7]}); // ears
  if(!lod){
    box(A,.016*H,.03*H,.022*H,BI.head,mul(SK,.97),k,{t:[0,.062*H,-.064*H],r:[-.28,0,0]});            // nose bridge
    sphere(A,.011*H,6,4,BI.head,mul(SK,.95),k,{t:[0,.05*H,-.07*H],s:[1.15,.8,.9]});                   // nose tip
    for(const s of[-1,1]){   // softer, set-in eyes with lids (no bulging whites)
      sphere(A,.0074*H,8,6,BI.eyes,[.9,.88,.85],0,{t:[s*.021*H,-.0005*H,-.0062*H],s:[1,.62,.38]});
      sphere(A,.0047*H,8,4,BI.eyes,rgb(R.eyes),0,{t:[s*.021*H,-.0006*H,-.0086*H],s:[1,1,.35]});
      sphere(A,.0021*H,5,3,BI.eyes,[.05,.05,.06],0,{t:[s*.021*H,-.0006*H,-.0097*H],s:[1,1,.35]});
      sphere(A,.0047*H,4,3,BI.eyes,[1,1,1],0,{t:[s*.0225*H,.0012*H,-.0101*H],s:[.25,.25,.15]});           // catch-light
      sphere(A,.0083*H,8,4,BI.head,mul(SK,.93),k,{t:[s*.021*H,.0858*H,-.0548*H],s:[1.1,.34,.5]});         // upper eyelid
      sphere(A,.008*H,8,3,BI.head,mul(SK,.97),k,{t:[s*.021*H,.0748*H,-.0545*H],s:[1.06,.22,.45]});           // lower lid / cheek line
      box(A,.021*H,.0032*H,.005*H,BI.head,mul(HC,.85),0,{t:[s*.022*H,.0925*H,-.0585*H],r:[0,0,s*-.07]});}   // brows
    box(A,.02*H,.0045*H,.007*H,BI.jaw,lip,0,{t:[0,.0,-.0215*H]});                                     // mouth, with a slight smile
    for(const s of[-1,1])box(A,.006*H,.004*H,.006*H,BI.jaw,lip,0,{t:[s*.011*H,.0012*H,-.0205*H],r:[0,0,s*.45]});
  }
  // hair
  const hs=R.hair.style,hatOn=!!R.hat||R.hood;const hcap=(th,tilt,sc,cell)=>sphere(A,hr*sc,segS,lod?5:8,BI.head,HC,cell||0,{t:HC0,s:[.88,1,.97],r:[tilt,0,0]},0,th);
  if(hs!=='bald'){
    if(hs==='balding')sphere(A,hr*1.03,segS,4,BI.head,HC,0,{t:HC0,s:[.88,1,.97],r:[.35,0,0]},1.15,1.85);
    else if(!hatOn||['long','ponytail','bun','curly','bob'].includes(hs)){
      if(hs==='buzz')hcap(1.75,.66,1.025);else if(hs==='curly'){hcap(1.95,.72,1.1);if(!hatOn&&!lod)for(let i=0;i<12;i++){const a=i/12*TAU;sphere(A,.024*H,5,4,BI.head,HC,0,{t:[HC0[0]+Math.cos(a)*.052*H,HC0[1]+.04*H+Math.sin(i*1.7)*.012*H,HC0[2]+Math.sin(a)*.05*H+.008*H]});}}
      else hcap(hs==='short'||hs==='side'?1.78:2.05,hs==='short'||hs==='side'?.66:.8,1.06);
      if(hs==='side'&&!hatOn)sphere(A,.03*H,6,4,BI.head,HC,0,{t:[.012*H,.125*H,-.035*H],s:[1.5,.5,.9]});
      if(hs==='long'||hs==='bob'){const L=hs==='long'?.19*H:.1*H;box(A,.1*H,L,.03*H,BI.head,HC,0,{t:[0,.06*H-L/2+.02*H,.048*H]});for(const s of[-1,1])box(A,.025*H,L*.85,.05*H,BI.head,HC,0,{t:[s*.055*H,.06*H-L*.42+.02*H,.012*H]});}
      if(hs==='ponytail')lathe(A,[[0,.012*H],[-.03*H,.022*H],[-.12*H,.014*H],[-.15*H,.003*H]],6,BI.head,HC,0,{t:[0,.1*H,.07*H],r:[.35,0,0]});
      if(hs==='bun')sphere(A,.032*H,8,6,BI.head,HC,0,{t:[0,.125*H,.055*H]});
    }}
  // facial hair
  if(R.beard==='beard'||R.beard==='stubble'){const c=R.beard==='stubble'?mix(SK,HC,.45):HC;sphere(A,hr*.76,seg,5,BI.head,c,0,{t:[0,.04*H,-.012*H],s:[.9+.08*(1-f)+.1*b,.84,.95]},1.25,PI,PI*1.02,TAU-.02*PI);
    if(R.beard==='beard')box(A,.03*H,.007*H,.01*H,BI.head,HC,0,{t:[0,.042*H,-.064*H]});}
  if(R.beard==='mustache')box(A,.032*H,.008*H,.01*H,BI.head,HC,0,{t:[0,.043*H,-.064*H]});
  if(R.beard==='goatee'){box(A,.03*H,.007*H,.01*H,BI.head,HC,0,{t:[0,.043*H,-.064*H]});sphere(A,.014*H,6,4,BI.head,HC,0,{t:[0,.012*H,-.055*H],s:[1,1.2,.8]});}
  // headwear
  if(R.hood){const c=rgb(R.outer&&R.outer.type==='rain'?R.outer.color:R.top.color);sphere(A,hr*1.28,segS,8,BI.head,c,0,{t:[0,.065*H,.006*H],s:[.9,1,1],r:[.55,0,0]},0,2.15);}
  else if(R.hat){const c=rgb(R.hat.color),t=R.hat.type;
    if(t==='cap'){sphere(A,hr*1.09,segS,6,BI.head,c,0,{t:HC0,s:[.9,1,.98],r:[.3,0,0]},0,1.5);box(A,.1*H,.006*H,.065*H,BI.head,mul(c,.9),0,{t:[0,.098*H,-.088*H],r:[-.2,0,0]});}
    else if(t==='beanie'){sphere(A,hr*1.1,segS,6,BI.head,c,PAT.knit,{t:HC0,s:[.9,1.06,.98],r:[.55,0,0]},0,1.72);}
    else if(t==='hardhat'){sphere(A,hr*1.16,segS,6,BI.head,c,0,{t:HC0,s:[.9,1,1],r:[.3,0,0]},0,1.45);lathe(A,[[0,hr*1.1],[-.006*H,hr*1.32],[-.008*H,hr*1.32]],segS,BI.head,mul(c,.92),0,{t:[0,.098*H,.01*H],s:[.9,1,1.05],r:[.3,0,0]});}
    else if(t==='bucket'){sphere(A,hr*1.12,segS,6,BI.head,c,PAT.canvas,{t:HC0,s:[.9,1,.98],r:[.25,0,0]},0,1.45);lathe(A,[[.01*H,hr*1.08],[-.012*H,hr*1.5]],segS,BI.head,mul(c,.9),PAT.canvas,{t:[0,.092*H,.008*H],s:[.9,1,.98],r:[.25,0,0]});}}
  if(R.glasses&&!lod){const g=[.08,.07,.07];for(const s of[-1,1]){box(A,.026*H,.003*H,.003*H,BI.head,g,0,{t:[s*.022*H,.09*H,-.066*H]});box(A,.026*H,.003*H,.003*H,BI.head,g,0,{t:[s*.022*H,.072*H,-.066*H]});
      for(const e of[-1,1])box(A,.003*H,.018*H,.003*H,BI.head,g,0,{t:[s*.022*H+e*.012*H,.081*H,-.066*H]});box(A,.003*H,.003*H,.06*H,BI.head,g,0,{t:[s*.053*H,.087*H,-.035*H]});}
    box(A,.012*H,.003*H,.003*H,BI.head,g,0,{t:[0,.086*H,-.067*H]});}
  // arms
  for(const s of['L','R']){const sg=s==='L'?-1:1;const ra=(.031+.012*b-.003*f)*H;
    sphere(A,ra*1.1,seg,6,BI['uarm'+s],slC,slP,{t:[0,0,0]});
    if(sleeve==='short'){lathe(A,[[0,ra*1.08],[-D.uarm*.5,ra*1.04]],seg,BI['uarm'+s],slC,slP,{},3);lathe(A,[[-D.uarm*.45,ra*.92],[-D.uarm,ra*.78]],seg,BI['uarm'+s],SK,k,{});}
    else lathe(A,[[0,ra*1.1],[-D.uarm*.6,ra*1.0],[-D.uarm,ra*.86]],seg,BI['uarm'+s],slC,slP,{},3);
    const fc=sleeve==='short'?SK:slC,fp=sleeve==='short'?k:slP;
    sphere(A,ra*.84,seg,5,BI['farm'+s],fc,fp,{});
    lathe(A,[[0,ra*.84],[-D.farm*.35,ra*.82],[-D.farm*.92,ra*.6]],seg,BI['farm'+s],fc,fp,{},3);
    if(sleeve!=='short')lathe(A,[[-D.farm*.86,ra*.66],[-D.farm*.96,ra*.66]],seg,BI['farm'+s],mul(fc,.85),fp,{});
    const hc=R.gloves?rgb(R.gloves):SK;sphere(A,.044*H,seg,6,BI['hand'+s],hc,k,{t:[0,-.035*H,-.004*H],s:[.42,1,.62]});sphere(A,.016*H,5,4,BI['hand'+s],hc,k,{t:[0,-.012*H,-.016*H],s:[.8,1.6,.8],r:[.4,0,0]});}
  // legs
  for(const s of['L','R']){const rt=(.058+.01*f+.03*b)*H,rk=(.036+.008*b)*H,rc=(.04+.01*b)*H,ra=.023*H;
    const tc=legSkin?(bot.type==='shorts'?botC:legsC):botC,tp=legSkin&&bot.type!=='shorts'?k:botP;
    if(bot.type==='shorts'){lathe(A,[[.01*H,rt*1.05],[-D.thigh*.55,rk*1.25]],seg,BI['thigh'+s],botC,botP,{},3);lathe(A,[[-D.thigh*.5,rk*1.15],[-D.thigh,rk]],seg,BI['thigh'+s],SK,k,{});}
    else lathe(A,[[.01*H,rt],[-D.thigh*.45,rt*.84],[-D.thigh,rk]],seg,BI['thigh'+s],tc,tp,{},3);
    const sc=legSkin?legsC:botC,sp=legSkin?k:botP;const loose=!legSkin&&bot.type!=='leggings'?1.12:1;
    sphere(A,rk*loose,seg,5,BI['shin'+s],sc,sp,{});
    lathe(A,[[0,rk*loose],[-D.shin*.3,rc*loose],[-D.shin*.85,ra*(loose>1?1.6:1)],[-D.shin,ra*(loose>1?1.6:1)]],seg,BI['shin'+s],sc,sp,{},3);
    const shC=rgb(R.shoes.color),st=R.shoes.type;
    if(st==='boots'||st==='workboots')lathe(A,[[-D.shin+.085*H,ra*1.55],[-D.shin-.005*H,ra*1.55]],seg,BI['shin'+s],shC,PAT.canvas,{});
    box(A,.046*H,.042*H,.15*H,BI['foot'+s],shC,st==='sneakers'?0:PAT.canvas,{t:[0,-.02*H,-.045*H]});
    sphere(A,.024*H,seg,4,BI['foot'+s],shC,0,{t:[0,-.012*H,-.115*H],s:[.95,.8,1.3]},0,PI/2);
    box(A,.05*H,.008*H,.155*H,BI['foot'+s],st==='sneakers'?[.92,.92,.9]:[.12,.1,.09],0,{t:[0,-.038*H,-.047*H]});}  // sole
  // carried gear
  if(R.acc.includes('backpack')){const c=rgb(R.pack);box(A,.13*H,.16*H,.07*H,BI.chest,c,PAT.canvas,{t:[0,.11*H,.085*H+.02*b*H]});box(A,.11*H,.05*H,.03*H,BI.chest,mul(c,.85),PAT.canvas,{t:[0,.07*H,.13*H+.02*b*H]});
    for(const s of[-1,1])box(A,.018*H,.18*H,.012*H,BI.chest,mul(c,.7),0,{t:[s*.05*H,.12*H,-.0*H-at(.25*H)[2]-.002*H],r:[.12,0,0]});}
  if(R.acc.includes('bag')){const c=rgb(R.bag);box(A,.1*H,.075*H,.035*H,BI.hips,c,PAT.canvas,{t:[-.11*H-.02*b*H,.01*H,.01*H]});box(A,.012*H,.3*H,.006*H,BI.chest,mul(c,.8),0,{t:[-.0*H,.11*H,-at(.2*H)[2]-.004*H],r:[0,0,.6]});}
  // assemble: move each vertex from bone-local into the bind pose
  const n=A.B.length;const P=new Float32Array(n*3),N=new Float32Array(A.N),U=new Float32Array(A.U),C=new Float32Array(A.C),SI=new Uint16Array(n*4),SW=new Float32Array(n*4);
  for(let i=0;i<n;i++){const w=sk[A.B[i]].world;P[i*3]=A.P[i*3]+w[0];P[i*3+1]=A.P[i*3+1]+w[1];P[i*3+2]=A.P[i*3+2]+w[2];SI[i*4]=A.B[i];SW[i*4]=1;}
  return{bones:sk,pos:P,nrm:N,uv:U,col:C,skinIndex:SI,skinWeight:SW,tris:n/3,dims:D};}

/* ---------- procedural animation set (pose = per-bone euler XYZ) ---------- */
function pose(R,st){const p={};const set=(b,x,y,z)=>{p[b]=[x||0,y||0,z||0];};const t=st.t||0,ph=st.phase||0,v=st.speed||0;
  const run=Math.min(1,Math.max(0,(v-2.2)/2.6)),walk=Math.min(1,v/1.2);let rootY=0,rootZ=0;const post=R.posture||0;
  set('spine',-post*.6,0,0);set('neck',-post*.4,0,0);
  const L=st.look||0,Lp=st.lookP||0;
  switch(st.mode){
    case 'sit':case 'drive':case 'ride':{const ride=st.mode==='ride';rootY=st.seatDY!=null?st.seatDY:-(dims(R).thigh*.95);
      set('thighL',ride?1.25:1.48,0,ride?-.28:-.05);set('thighR',ride?1.25:1.48,0,ride?.28:.05);set('shinL',ride?-1.6:-1.45);set('shinR',ride?-1.6:-1.45);set('footL',.05);set('footR',.05);
      if(st.mode==='sit'){const tk=st.sub==='phone';set('uarmL',.38,0,-.06);set('uarmR',tk?.5:.38,0,.06);set('farmL',.9);set('farmR',tk?1.45:.9);set('spine',-.05-.04*Math.sin(t*.7),0,0);set('head',tk?-.4:.04*Math.sin(t*.31),L,0);}
      else{const sw=st.steer||0;set('uarmL',.95-sw*.15,0,-.12);set('uarmR',.95+sw*.15,0,.12);set('farmL',.55);set('farmR',.55);set('head',.03*Math.sin(t*1.3),L+sw*.2,0);set('spine',ride?-.25:-.04);}
      break;}
    case 'walk':case 'run':{const s=Math.sin(ph),c=Math.cos(ph),k=run,wk=walk;
      // legs: big knee lift and heel kick when running, soft knees when walking
      const A=(.42+.36*k)*wk;set('thighL',A*s-.06*k);set('thighR',-A*s-.06*k);
      const sw=x=>Math.pow(Math.max(0,Math.cos(x+.75)),1.6);                    // swing phase (leg travelling forward)
      set('shinL',-(.08+.15*k+(.55+1.45*k)*sw(ph))*wk);set('shinR',-(.08+.15*k+(.55+1.45*k)*sw(ph+PI))*wk);
      set('footL',(-.18*s-.25*k*Math.max(0,-s)+.2*k*sw(ph))*wk);set('footR',(.18*s-.25*k*Math.max(0,s)+.2*k*sw(ph+PI))*wk);
      // arms: relaxed swing walking; elbows ~90 degrees and pumping hard when running
      const arm=(.32+.42*k)*wk*(st.carry?.35:1);set('uarmL',-arm*s+.05,0,-.08-.06*k);set('uarmR',arm*s+.05,0,.08+.06*k);
      set('farmL',.2+1.25*k+.15*Math.max(0,-s)*wk);set('farmR',.2+1.25*k+.15*Math.max(0,s)*wk);set('handL',0,0,-.15*k);set('handR',0,0,.15*k);
      // torso: forward lean and counter-rotation; head stays level
      set('hips',0,.1*s*wk,.03*c*wk*(1-k));set('spine',-.05-.24*k-post*.6,-.08*s*wk,0);set('chest',-.03*k,-.07*s*wk,0);set('neck',.1*k,.06*s*wk,0);set('head',.12*k+.02*Math.sin(ph*2),L-.04*s*wk,0);
      // bounce: low at mid-stance, airborne between strides when running
      rootY=(k*(.06*s*s-.035)+(1-k)*(-.018*Math.abs(c)+.008))*wk;break;}
    case 'swim':{const s=Math.sin(ph),c=Math.cos(ph),mv=Math.min(1,v/1.2);   // front crawl; idle = treading water
      if(mv>.15){set('hips',-1.32,0,.18*s);set('spine',.18,0,0);set('neck',.5,0,0);set('head',.55,.35*Math.max(0,s)*0,0);
        set('uarmL',2.6+1.3*Math.sin(ph),0,-.15);set('uarmR',2.6+1.3*Math.sin(ph+PI),0,.15);set('farmL',.25+.5*Math.max(0,Math.cos(ph)));set('farmR',.25+.5*Math.max(0,Math.cos(ph+PI)));
        set('thighL',.25*Math.sin(ph*2.5));set('thighR',-.25*Math.sin(ph*2.5));set('shinL',-.2);set('shinR',-.2);set('footL',-.6);set('footR',-.6);rootY=0;}
      else{const tr=Math.sin(t*2.2);set('uarmL',.5+.2*tr,0,-.9);set('uarmR',.5-.2*tr,0,.9);set('farmL',.6);set('farmR',.6);set('thighL',.35+.3*tr);set('thighR',.35-.3*tr);set('shinL',-.7-.3*tr);set('shinR',-.7+.3*tr);set('head',-.05,L,0);}
      break;}
    case 'tool':{const k=Math.min(1,t/.5),rise=k<.45?k/.45:1,dn=k<.45?0:Math.min(1,(k-.45)/.25);   // raise overhead, then strike down in front
      const up=2.6*rise-2.0*dn;set('uarmL',up,0,-.12);set('uarmR',up,0,.12);set('farmL',.35+.3*dn);set('farmR',.35+.3*dn);set('spine',-.06-.3*dn);set('head',-.08*dn,0,0);set('thighL',.25);set('shinL',-.3);set('thighR',-.15);break;}
    case 'pour':{set('uarmR',.75,0,.15);set('farmR',.6);set('handR',0,0,-.9-.2*Math.sin(t*6));set('uarmL',.1,0,-.1);set('farmL',.3);set('spine',-.15);set('head',-.15,0,0);break;}
    case 'jump':{set('thighL',.65);set('thighR',.2);set('shinL',-1.1);set('shinR',-.7);set('uarmL',.5,0,-.3);set('uarmR',.5,0,.3);set('farmL',.6);set('farmR',.6);set('spine',-.12);break;}
    case 'flinch':{const k=Math.min(1,t*6);set('uarmL',1.25*k,0,-.2);set('uarmR',1.25*k,0,.2);set('farmL',1.6*k);set('farmR',1.6*k);set('spine',.18*k);set('head',.2*k,L,0);set('thighL',-.2*k);set('shinL',-.3*k);rootZ=.1*k;break;}
    case 'wave':{set('uarmR',.15,0,2.55);set('farmR',.25+.35*Math.sin(t*9));set('uarmL',.05,0,-.08);set('farmL',.15);set('head',.0,L,.06);break;}
    case 'phone':{set('uarmR',.35,0,.55);set('farmR',2.35);set('handR',0,0,.3);set('uarmL',.05,0,-.1);set('farmL',.3);set('head',-.05,L*.5,.12);break;}
    case 'text':{set('uarmL',.32,0,-.12);set('uarmR',.32,0,.12);set('farmL',1.3);set('farmR',1.3);set('head',-.42-.03*Math.sin(t*.8),0,0);set('spine',-.06);break;}
    case 'talk':{const g1=Math.sin(t*2.3),g2=Math.sin(t*3.1+1);set('uarmL',.12+.18*Math.max(0,g1),0,-.12);set('uarmR',.15+.22*Math.max(0,g2),0,.12);set('farmL',.5+.5*Math.max(0,g1));set('farmR',.5+.6*Math.max(0,g2));
      set('head',.06*Math.sin(t*1.7),L+.12*Math.sin(t*.9),.05*Math.sin(t*1.3));set('jaw',.14*Math.abs(Math.sin(t*9.5))*(Math.sin(t*.8)>-.3?1:0));set('hips',0,0,.03*Math.sin(t*.5));break;}
    case 'fish':{set('uarmL',.75,0,.15);set('uarmR',.85,0,-.1);set('farmL',.6);set('farmR',.35+.05*Math.sin(t*.6));set('head',-.12,L*.3,0);set('thighL',.08);set('thighR',-.08);break;}
    case 'umbrella':case 'idle':default:{const br=Math.sin(t*1.6),ws=Math.sin(t*.37);
      set('hips',0,0,.035*ws);set('thighL',.02,0,-.035*ws);set('thighR',-.02,0,-.035*ws);set('spine',.02*br-post*.6,0,-.02*ws);set('chest',.015*br);
      set('uarmL',.04+.02*br,0,-.09);set('uarmR',.04+.02*br,0,.09);set('farmL',.18);set('farmR',.18);set('head',Lp+.03*Math.sin(t*.53),L+.15*Math.sin(t*.23),.02*Math.sin(t*.41));
      if(st.mode==='umbrella'){set('uarmR',.55,0,.15);set('farmR',1.25);}
      if(st.carry){set('uarmL',.02,0,-.16);set('farmL',.08);}
      break;}}
  if(st.mode==='walk'&&st.umbrella){set('uarmR',.55,0,.15);set('farmR',1.25);}
  if((st.mode==='walk'||st.mode==='idle')&&st.phone){set('uarmR',.3,0,.12);set('farmR',1.35);set('head',-.3,0,0);}
  if(st.flash&&st.mode!=='tool'&&st.mode!=='pour'&&st.mode!=='sit'&&st.mode!=='drive'){p.uarmL=[1.05,0,-.12];p.farmL=[.3,0,0];p.handL=[0,0,0];}   // holding the flashlight out in front
  if(st.hold&&(st.mode==='idle'||st.mode==='walk'||st.mode==='run')){p.farmR=[(p.farmR?p.farmR[0]:0)+.55,0,0];}   // carrying a tool
  return{rot:p,rootY,rootZ,eyeS:st.blink?.08:1};}

/* ---------- forward kinematics (pure JS; used by tests & tools) ---------- */
function fk(bones,P){const M=[];const mm=(a,b)=>{const r=new Array(12);for(let i=0;i<3;i++){for(let j=0;j<3;j++)r[i*4+j]=a[i*4]*b[j]+a[i*4+1]*b[4+j]+a[i*4+2]*b[8+j];r[i*4+3]=a[i*4]*b[3]+a[i*4+1]*b[7]+a[i*4+2]*b[11]+a[i*4+3];}return r;};
  const eul=(x,y,z)=>{const a=Math.cos(x),b=Math.sin(x),c=Math.cos(y),d=Math.sin(y),e=Math.cos(z),f=Math.sin(z);const ae=a*e,af=a*f,be=b*e,bf=b*f;return[c*e,-c*f,d,0, af+be*d,ae-bf*d,-b*c,0, bf-ae*d,be+af*d,a*c,0];};
  bones.forEach((b,i)=>{const r=P.rot[b.name]||[0,0,0];const L=eul(r[0],r[1],r[2]);L[3]=b.pos[0];L[7]=b.pos[1]+(b.name==='hips'?P.rootY:0);L[11]=b.pos[2]+(b.name==='hips'?P.rootZ||0:0);
    if(b.name==='eyes'){L[1]*=P.eyeS;L[5]*=P.eyeS;L[9]*=P.eyeS;}M[i]=b.parent<0?L:mm(M[b.parent],L);});return M;}

/* ---------- pattern atlas (canvas; 4x2 cells, grayscale, tinted by vertex color) ---------- */
let ATLAS=null;
function atlas(){if(ATLAS)return ATLAS;const c=document.createElement('canvas');c.width=512;c.height=256;const g=c.getContext('2d');const R_=rng(7);
  const cell=(i,fn)=>{g.save();g.translate((i%4)*128,Math.floor(i/4)*128);g.beginPath();g.rect(0,0,128,128);g.clip();fn();g.restore();};
  const noise=(a,b,n)=>{for(let i=0;i<n;i++){const v=a+(b-a)*R_();g.fillStyle=`rgba(${v},${v},${v},.25)`;g.fillRect(R_()*128,R_()*128,1+R_()*2,1);}};
  cell(0,()=>{g.fillStyle='#f2f2f2';g.fillRect(0,0,128,128);noise(200,255,900);});
  cell(1,()=>{g.fillStyle='#e6e6e6';g.fillRect(0,0,128,128);for(let i=-128;i<128;i+=3){g.strokeStyle=i%6?'rgba(255,255,255,.35)':'rgba(120,120,120,.35)';g.beginPath();g.moveTo(i,0);g.lineTo(i+128,128);g.stroke();}noise(150,255,1400);});
  cell(2,()=>{g.fillStyle='#ffffff';g.fillRect(0,0,128,128);for(let i=0;i<128;i+=32){g.fillStyle='rgba(0,0,0,.42)';g.fillRect(i+4,0,12,128);g.fillRect(0,i+4,128,12);g.fillStyle='rgba(0,0,0,.25)';g.fillRect(i+24,0,2,128);g.fillRect(0,i+24,128,2);g.fillStyle='rgba(255,255,255,.5)';g.fillRect(i+20,0,1,128);g.fillRect(0,i+20,128,1);}});
  cell(3,()=>{g.fillStyle='#d8d8c8';g.fillRect(0,0,128,128);const cols=['rgba(70,60,40,.75)','rgba(40,45,30,.8)','rgba(140,130,100,.6)','rgba(20,20,15,.7)'];for(let i=0;i<70;i++){g.fillStyle=cols[i%4];g.beginPath();const x=R_()*128,y=R_()*128;g.ellipse(x,y,4+R_()*12,2+R_()*5,R_()*3,0,TAU);g.fill();}});
  cell(4,()=>{g.fillStyle='#eeeeee';g.fillRect(0,0,128,128);for(let y=0;y<128;y+=4)for(let x=0;x<128;x+=4){g.fillStyle='rgba(0,0,0,.14)';g.fillRect(x,y,2,3);g.fillStyle='rgba(255,255,255,.3)';g.fillRect(x+2,y+1,1,2);}});
  cell(5,()=>{g.fillStyle='#ffffff';g.fillRect(0,0,128,128);for(const y of[30,90]){g.fillStyle='#9a9a9a';g.fillRect(0,y,128,14);g.fillStyle='#d8d8d8';g.fillRect(0,y+3,128,8);}});
  cell(6,()=>{g.fillStyle='#ffffff';g.fillRect(0,0,128,128);noise(225,255,500);});
  cell(7,()=>{g.fillStyle='#ececec';g.fillRect(0,0,128,128);for(let i=0;i<128;i+=2){g.fillStyle='rgba(0,0,0,.06)';g.fillRect(i,0,1,128);g.fillRect(0,i,128,1);}noise(170,255,900);});
  ATLAS=c;return c;}

/* ---------- THREE wrapper: one SkinnedMesh per person ---------- */
let MAT_=null,LINEAR=true;
function material(){if(MAT_)return MAT_;const tex=new THREE.CanvasTexture(atlas());if(THREE.sRGBEncoding!=null&&LINEAR)tex.encoding=THREE.sRGBEncoding;tex.anisotropy=4;
  MAT_=new THREE.MeshLambertMaterial({map:tex,vertexColors:true,skinning:true});return MAT_;}
function mesh(R,opt){opt=opt||{};const B=build(R,opt);const g=new THREE.BufferGeometry();
  const col=LINEAR?B.col.map(v=>Math.pow(v,2.2)):B.col;
  g.setAttribute('position',new THREE.BufferAttribute(B.pos,3));g.setAttribute('normal',new THREE.BufferAttribute(B.nrm,3));g.setAttribute('uv',new THREE.BufferAttribute(B.uv,2));
  g.setAttribute('color',new THREE.BufferAttribute(col,3));g.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(B.skinIndex,4));g.setAttribute('skinWeight',new THREE.Float32BufferAttribute(B.skinWeight,4));
  const bones=B.bones.map(b=>{const o=new THREE.Bone();try{o.name=b.name;}catch(e){}o.position.set(b.pos[0],b.pos[1],b.pos[2]);return o;});
  B.bones.forEach((b,i)=>{if(b.parent>=0)bones[b.parent].add(bones[i]);});
  const m=new THREE.SkinnedMesh(g,opt.material||material());m.add(bones[0]);m.updateMatrixWorld(true);m.bind(new THREE.Skeleton(bones));
  m.castShadow=true;m.receiveShadow=false;m.frustumCulled=false;
  const grp=new THREE.Group();grp.add(m);const by={};bones.forEach((b,i)=>by[B.bones[i].name]=b);const base={};B.bones.forEach(b=>base[b.name]=b.pos.slice());
  const props={};
  const H=R.height;
  if(R.acc.includes('phone')||opt.phone){const ph=new THREE.Mesh(new THREE.BoxGeometry(.04,.075,.008),new THREE.MeshLambertMaterial({color:0x15161a}));ph.position.set(0,-.08,-.02);by.handR.add(ph);ph.visible=false;props.phone=ph;}
  if(R.acc.includes('umbrella')){const u=new THREE.Group();const can=new THREE.Mesh(new THREE.ConeGeometry(.55,.28,10,1,true),new THREE.MeshLambertMaterial({color:new THREE.Color(R.pack),side:THREE.DoubleSide}));can.position.y=.75;
    const st=new THREE.Mesh(new THREE.CylinderGeometry(.008,.008,.85,4),new THREE.MeshLambertMaterial({color:0x222222}));st.position.y=.35;u.add(can,st);u.position.set(0,-.07,-.02);u.rotation.x=-1.25;by.handR.add(u);props.umbrella=u;}
  if(R.acc.includes('rod')){const rd=new THREE.Mesh(new THREE.CylinderGeometry(.005,.012,2.4,4),new THREE.MeshLambertMaterial({color:0x2a2a2a}));rd.position.set(0,-.07,-1.1);rd.rotation.x=-1.2;by.handR.add(rd);props.rod=rd;}
  return{obj:grp,skinned:m,bones:by,base,recipe:R,tris:B.tris,props,dims:B.dims,
    apply(st){const P=pose(R,st);for(const n in by){const b=by[n],r=P.rot[n];if(r)b.rotation.set(r[0],r[1],r[2]);else b.rotation.set(0,0,0);}
      by.hips.position.y=base.hips[1]+P.rootY;by.hips.position.z=P.rootZ||0;by.eyes.scale.y=P.eyeS;
      if(props.phone)props.phone.visible=!!(st.phone||st.mode==='phone'||st.mode==='text'||st.sub==='phone');if(props.umbrella)props.umbrella.visible=!!st.umbrella||st.mode==='umbrella';if(props.rod)props.rod.visible=st.mode==='fish';},
    dispose(){g.dispose();for(const k in props)props[k].traverse(o=>{if(o.geometry)o.geometry.dispose();});}};}

/* ---------- portrait: studio headshot rendered to a data URL ---------- */
let PR=null;
function portrait(R,size){size=size||128;try{if(!PR){const rd=new THREE.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true});rd.setSize(size,size);if(LINEAR)rd.outputEncoding=THREE.sRGBEncoding;
      const sc=new THREE.Scene();sc.add(new THREE.HemisphereLight(0xdfe8ff,0x4a3a30,.75));const k=new THREE.DirectionalLight(0xfff2e0,.9);k.position.set(-1.2,1.6,-2);sc.add(k);const rim=new THREE.DirectionalLight(0x9ec4ff,.5);rim.position.set(1.5,1,2);sc.add(rim);
      PR={rd,sc,cam:new THREE.PerspectiveCamera(22,1,.05,20)};}
    const m=mesh(R);m.apply({mode:'idle',t:0});PR.sc.add(m.obj);const hy=R.height*.915;PR.cam.position.set(-.18,hy+.03,-1.0);PR.cam.lookAt(0,hy-.02,0);
    PR.rd.setSize(size,size);PR.rd.render(PR.sc,PR.cam);const url=PR.rd.domElement.toDataURL('image/png');PR.sc.remove(m.obj);m.dispose();return url;}catch(e){return null;}}

return{CFG,PAT,BONES,rng,hashStr,recipe,build,pose,fk,skeleton,dims,atlas,mesh,portrait,material,toHex,rgb,setLinear(v){LINEAR=v;},stats:()=>({bones:BONES.length})};
})();
if(typeof module!=='undefined')module.exports=HUM;
