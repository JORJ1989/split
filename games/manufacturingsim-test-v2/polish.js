/* ===== Manufacturing Point — visual polish layer (3D) =====
   Hooks into the 3D world module. Every feature is wrapped so a failure can never stop the simulator.
   style()  per-plant cladding / roof materials            plant()  per-plant identity kit, car park, stock stacks
   world()  signage, road markings, horizon, fence, sky     ready()  dynamic systems (weather, particles, crews, PiP)
   tick()   per frame                                        after()  after the main render (PiP, photo capture) */
export function initPolish(X){
const {THREE,scene,camera,renderer,controls,M,G,PG,mk,B,C,CX,FLAT,grp,dyn,DG,WS,SIM,D,sun,hemi,xform,part,mergeGeometries,worker,kpRnd,kpHash,STX}=X;
const PI=Math.PI,TAU=PI*2;
const POL={expMul:1,on:true,weather:'clear',wet:0,pip:false,photo:false,shakeAmt:0,tilt:0};
let LS={};try{LS=JSON.parse(localStorage.getItem('mp.polish')||'{}');}catch(e){}
const save=()=>{try{localStorage.setItem('mp.polish',JSON.stringify(LS));}catch(e){}};
POL.weather=LS.weather||'clear';POL.pip=!!LS.pip;
const safe=(n,f)=>{try{return f();}catch(e){if(!safe.w[n]){safe.w[n]=1;console.warn('polish:'+n,e);}}};safe.w={};
const std=o=>new THREE.MeshStandardMaterial(o);
const terr=(x,z)=>{try{return WS.TERR(x,z);}catch(e){return 0;}};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const PLIDX=new Map();D.PLANTS.forEach((p,i)=>PLIDX.set(p.id,i));
const rndFor=p=>kpRnd(kpHash('mp-'+p.id));

/* ---------------- canvas helpers ---------------- */
function cnv(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c;}
function ctex(c,srgb=true){const t=new THREE.CanvasTexture(c);if(srgb)t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t;}
const FONT='"Barlow Condensed",Barlow,"Arial Narrow",Arial,sans-serif';

/* ---------------- 11, 12, 14, 16: material upgrades ---------------- */
safe('materials',()=>{
  // brushed-metal normal map: fine horizontal scratches
  const c=cnv(256,256),x=c.getContext('2d');x.fillStyle='rgb(128,128,255)';x.fillRect(0,0,256,256);
  for(let i=0;i<900;i++){const y=Math.random()*256,l=40+Math.random()*200,x0=Math.random()*256,s=Math.random()<.5?110:146;x.strokeStyle=`rgba(128,${s},255,${.15+Math.random()*.25})`;x.lineWidth=.6+Math.random();x.beginPath();x.moveTo(x0,y);x.lineTo(x0+l,y);x.stroke();}
  const brushed=ctex(c,false);brushed.wrapS=brushed.wrapT=THREE.RepeatWrapping;brushed.repeat.set(3,3);
  [M.steel,M.alu].forEach(m=>{if(m&&!m.normalMap){m.normalMap=brushed;m.normalScale=new THREE.Vector2(.35,.35);m.needsUpdate=true;}});
  // cast / scale: lumpy bump
  const c2=cnv(128,128),x2=c2.getContext('2d');x2.fillStyle='#808080';x2.fillRect(0,0,128,128);for(let i=0;i<1400;i++){const v=90+Math.random()*80|0;x2.fillStyle=`rgb(${v},${v},${v})`;const r=1+Math.random()*3;x2.beginPath();x2.arc(Math.random()*128,Math.random()*128,r,0,TAU);x2.fill();}
  const lump=ctex(c2,false);lump.wrapS=lump.wrapT=THREE.RepeatWrapping;lump.repeat.set(2,2);
  [M.cast,M.scale,M.blasted].forEach(m=>{if(m){m.bumpMap=lump;m.bumpScale=.6;m.needsUpdate=true;}});
  // roughness variation on big flat surfaces
  const c3=cnv(256,256),x3=c3.getContext('2d');x3.fillStyle='#c8c8c8';x3.fillRect(0,0,256,256);for(let i=0;i<260;i++){const v=150+Math.random()*100|0,r=8+Math.random()*40;const g=x3.createRadialGradient(0,0,0,0,0,r);g.addColorStop(0,`rgba(${v},${v},${v},.5)`);g.addColorStop(1,`rgba(${v},${v},${v},0)`);x3.save();x3.translate(Math.random()*256,Math.random()*256);x3.scale(1+Math.random()*2,1);x3.fillStyle=g;x3.fillRect(-r,-r,r*2,r*2);x3.restore();}
  const rough=ctex(c3,false);rough.wrapS=rough.wrapT=THREE.RepeatWrapping;rough.repeat.set(.07,.07);POL.roughTex=rough;
  [M.asphalt,M.roof,M.cladDark].forEach(m=>{if(m&&!m.roughnessMap){m.roughnessMap=rough;m.needsUpdate=true;}});
  // floors: joints, stains and tyre marks drawn into the existing concrete and epoxy textures
  const mark=(m,joints,tyres)=>{const img=m&&m.map&&m.map.image;if(!img||!img.getContext)return;const g=img.getContext('2d'),w=img.width,h=img.height;
    for(let i=0;i<26;i++){const r=w*(.02+Math.random()*.07);const gr=g.createRadialGradient(0,0,0,0,0,r);gr.addColorStop(0,`rgba(${Math.random()<.5?'30,24,18':'70,60,40'},${.10+Math.random()*.14})`);gr.addColorStop(1,'rgba(0,0,0,0)');g.save();g.translate(Math.random()*w,Math.random()*h);g.scale(1,.6+Math.random());g.fillStyle=gr;g.fillRect(-r,-r,r*2,r*2);g.restore();}
    if(joints){g.strokeStyle='rgba(20,22,24,.55)';g.lineWidth=Math.max(1,w/256);g.strokeRect(1,1,w-2,h-2);g.beginPath();g.moveTo(w/2,0);g.lineTo(w/2,h);g.moveTo(0,h/2);g.lineTo(w,h/2);g.stroke();}
    if(tyres)for(let i=0;i<5;i++){g.strokeStyle=`rgba(12,12,12,${.12+Math.random()*.12})`;g.lineWidth=w/60;g.beginPath();const y=Math.random()*h;g.moveTo(0,y);g.bezierCurveTo(w*.3,y+h*.2*(Math.random()-.5),w*.7,y+h*.2*(Math.random()-.5),w,y+h*.15*(Math.random()-.5));g.stroke();}
    m.map.needsUpdate=true;};
  mark(M.concrete,true,true);mark(M.epoxy,true,true);mark(M.asphalt,false,true);
  // glass picks up the environment
  [M.glass,M.glassT,M.win].forEach(m=>{if(m){m.envMapIntensity=2.2;m.needsUpdate=true;}});if(M.glass){M.glass.opacity=.26;M.glass.metalness=.55;}if(M.win)M.win.roughness=.12;
  // extra finishes for the product flow
  M.zinc=std({color:0xb9c2c8,roughness:.42,metalness:.85,roughnessMap:rough});M.plasticW=std({color:0xe9ebe6,roughness:.45});M.fabric=std({color:0x5f7da8,roughness:.95});M.wax=std({color:0xe8d9a8,roughness:.5});
  M.foodC=std({color:0xd9b77a,roughness:.8});M.glassP=std({color:0xb8d8e6,transparent:true,opacity:.55,roughness:.08,metalness:.2});M.whiteHot=std({color:0x402000,emissive:0xffe2a8,emissiveIntensity:5.5,roughness:.5});
});

/* ---------------- 19: live HMI screens ---------------- */
function hmiLive(){const scr=M.screen;if(!scr||!scr.length)return;scr.forEach((m,i)=>{const t=m.emissiveMap;const c=t&&t.image;if(!c||!c.getContext)return;const g=c.getContext('2d'),w=c.width,h=c.height;
  g.fillStyle='#0b1218';g.fillRect(0,0,w,h);g.fillStyle='#1c2a36';g.fillRect(0,0,w,h*.16);g.fillStyle='#ffcf1f';g.font=`700 ${h*.11}px ${FONT}`;g.textBaseline='middle';g.textAlign='left';
  const ck=SIM.clock?SIM.clock():{hh:0};const hh=Math.floor(ck.hh||0),mm=Math.floor(((ck.hh||0)%1)*60);g.fillText(['LINE OVERVIEW','PROCESS TREND','ALARMS','UTILITIES'][i%4],w*.04,h*.085);g.textAlign='right';g.fillStyle='#cfe3f0';g.fillText(String(hh).padStart(2,'0')+':'+String(mm).padStart(2,'0'),w*.96,h*.085);
  const t0=performance.now()/1000;
  if(i%4===1){g.strokeStyle='#2c3a46';g.lineWidth=1;for(let k=1;k<5;k++){g.beginPath();g.moveTo(w*.05,h*(.2+k*.15));g.lineTo(w*.95,h*(.2+k*.15));g.stroke();}['#2fbf71','#3d8fe0','#f2a30f'].forEach((col,j)=>{g.strokeStyle=col;g.lineWidth=2;g.beginPath();for(let k=0;k<=40;k++){const xx=w*(.05+.9*k/40),yy=h*(.45+.12*j+.07*Math.sin(k*.4+t0*.6+j*2)+.03*Math.sin(k*1.7+j));k?g.lineTo(xx,yy):g.moveTo(xx,yy);}g.stroke();});}
  else if(i%4===2){let al=[];try{al=(SIM.alarms||[]).filter(a=>!a.rtn).slice(-5).reverse();}catch(e){}g.font=`600 ${h*.085}px ${FONT}`;g.textAlign='left';if(!al.length){g.fillStyle='#2fbf71';g.fillText('NO ACTIVE ALARMS',w*.06,h*.4);}al.forEach((a,k)=>{const y=h*(.27+k*.14);g.fillStyle=a.pri===1?'#ef4136':a.pri===2?'#f2a30f':'#3d8fe0';g.fillRect(w*.04,y-h*.05,w*.03,h*.1);g.fillStyle='#e7ecef';g.fillText(String(a.msg||a.text||a.desc||a.tag||'ALARM').slice(0,26),w*.1,y);});}
  else{const vals=i%4===0?[['OEE',70+15*Math.sin(t0*.05+1)],['RATE',80+12*Math.sin(t0*.07)],['QUAL',96+3*Math.sin(t0*.03)]]:[['AIR',6.8+.3*Math.sin(t0*.1)],['kW',420+60*Math.sin(t0*.04)],['H₂O',31+2*Math.sin(t0*.06)]];
    vals.forEach(([n,v],k)=>{const x0=w*(.06+k*.31),bw=w*.26;g.fillStyle='#16222c';g.fillRect(x0,h*.24,bw,h*.66);g.fillStyle='#8e9aa3';g.font=`600 ${h*.08}px ${FONT}`;g.textAlign='left';g.fillText(n,x0+bw*.08,h*.32);g.fillStyle='#e7ecef';g.font=`700 ${h*.17}px ${FONT}`;g.fillText(v>=100?v.toFixed(0):v.toFixed(1),x0+bw*.08,h*.5);
      const f=clamp(i%4===0?v/100:(k===0?v/8:k===1?v/600:v/40),0,1);g.fillStyle='#232f3a';g.fillRect(x0+bw*.08,h*.68,bw*.84,h*.1);g.fillStyle=f>.92&&i%4!==0?'#f2a30f':'#2fbf71';g.fillRect(x0+bw*.08,h*.68,bw*.84*f,h*.1);});}
  t.needsUpdate=true;});}

/* ---------------- "no two plants look the same": per-plant cladding and roof ---------------- */
const STY=new Map();
function styleOf(p){let s=STY.get(p.id);if(s)return s;const i=PLIDX.get(p.id)||0,r=rndFor(p);
  const hue=(i*0.61803398875+.07)%1,sat=.24+.34*((i*7)%5)/4,lit=.34+.24*((i*3)%4)/3;
  const wall=new THREE.Color().setHSL(hue,sat,lit),roofC=new THREE.Color().setHSL((hue+.5+.11*((i*5)%3))%1,.14+.36*((i*11)%4)/3,.10+.2*((i*13)%5)/4);
  const acc=new THREE.Color(p.color||'#ffcf1f');const acc2=new THREE.Color().setHSL((hue+.33)%1,.6,.5);
  const heavy=/found|forg|smelt|steel|cast|mill|coke|carbon|kiln|cement|scrap|recycl|rubber|tyre|tire|refin|asphalt/i.test(p.name);
  s={i,r,hue,wall,roofC,acc,acc2,heavy,band:i%6,kit:(i*5+Math.floor(i/8))%10,stacks:(i*3+Math.floor(i/5))%4,vents:2+(i*7)%7,monitor:(i%3)===1,parapet:(i%4)===2,doorCol:[0xb32219,0x214f7e,0x3a6a4c,0xe8731a,0x6b7177,0x5a3b82,0x0f6b6b][(i*3)%7],side:(p.park?(p.pos[0]<450?1:-1):((i%2)?1:-1))};
  STY.set(p.id,s);return s;}
POL.style=p=>safe('style',()=>{const s=styleOf(p);if(s.clad)return {clad:s.clad,roof:s.roof};
  const c=M.clad.clone();c.color.copy(s.wall);if(s.heavy){c.color.multiplyScalar(.82);c.roughness=.7;}
  if(c.normalScale)c.normalScale=new THREE.Vector2(.6+.25*(s.i%4),.6+.25*(s.i%4));
  const rf=M.roof.clone();rf.color.copy(s.roofC);s.clad=c;s.roof=rf;return {clad:c,roof:rf};})||{clad:M.clad,roof:M.roof};

/* ---------------- signage atlas ---------------- */
const SIGN={pages:[],cache:new Map(),mats:[]};
function page(big){const cols=big?4:10,rows=big?16:40;const c=cnv(2048,2048);const g=c.getContext('2d');g.fillStyle='#10161c';g.fillRect(0,0,2048,2048);const P={c,g,n:0,cols,rows,cw:2048/cols,ch:2048/rows,big:!!big,pos:[],uv:[],nrm:[],idx:[]};SIGN.pages.push(P);return P;}
const STYLES={street:['#0b5a34','#ffffff','#ffffff'],lot:['#12355e','#ffffff','#ffcf1f'],area:['#10161c','#ffcf1f','#ffcf1f'],door:['#f1f1ec','#14181c','#14181c'],warn:['#f2c018','#14181c','#14181c'],stop:['#b3191b','#ffffff','#ffffff'],speed:['#f6f6f2','#14181c','#b3191b'],info:['#1f5fa8','#ffffff','#ffffff'],muster:['#0c7a43','#ffffff','#ffffff'],park:['#1c4fa0','#ffffff','#ffffff'],code:['#0d1217','#ffffff','#ffcf1f'],road:['#2b3036','#f2f2ee','#f2f2ee']};
function drawCell(g,x,y,w,h,t1,t2,st){const [bg,fg,edge]=STYLES[st]||STYLES.area;g.fillStyle=bg;g.fillRect(x,y,w,h);g.strokeStyle=edge;g.lineWidth=Math.max(2,h*.06);g.strokeRect(x+g.lineWidth,y+g.lineWidth,w-g.lineWidth*2,h-g.lineWidth*2);
  g.fillStyle=fg;g.textAlign='center';g.textBaseline='middle';const fit=(txt,max,size,wt)=>{let fs=size;g.font=`${wt} ${fs}px ${FONT}`;while(g.measureText(txt).width>max&&fs>8){fs-=1;g.font=`${wt} ${fs}px ${FONT}`;}};
  if(t2){fit(t1,w*.88,h*.46,800);g.fillText(t1,x+w/2,y+h*.36);g.globalAlpha=.88;fit(t2,w*.86,h*.25,600);g.fillText(t2,x+w/2,y+h*.74);g.globalAlpha=1;}else{fit(t1,w*.86,h*.62,800);g.fillText(t1,x+w/2,y+h*.54);}}
function cell(t1,t2,st,big){const key=st+'|'+t1+'|'+(t2||'')+(big?'|B':'');let c=SIGN.cache.get(key);if(c)return c;
  let P=null;for(const q of SIGN.pages)if(q.big===!!big&&q.n<q.cols*q.rows)P=q;if(!P)P=page(big);
  const cx=P.n%P.cols,cy=Math.floor(P.n/P.cols);P.n++;drawCell(P.g,cx*P.cw+1,cy*P.ch+1,P.cw-2,P.ch-2,t1,t2,st);const e=1.5/2048;c={P,u0:cx/P.cols+e,u1:(cx+1)/P.cols-e,v0:1-(cy+1)/P.rows+e,v1:1-cy/P.rows-e};
  SIGN.cache.set(key,c);return c;}
const POSTS=[];let nSigns=0;
/* a vertical sign plate, two-sided. (x,y,z) is the plate centre, ry its facing, w x h its size in metres */
function plate(t1,t2,st,x,y,z,ry,w,h,big,oneSide){const c=cell(t1,t2,st,big),P=c.P;const cs=Math.cos(ry),sn=Math.sin(ry);nSigns++;
  const quad=(flip)=>{const b=P.pos.length/3;const s=flip?-1:1;const ox=sn*.04*s,oz=cs*.04*s;[[-w/2,-h/2],[w/2,-h/2],[w/2,h/2],[-w/2,h/2]].forEach(([a,bv],k)=>{const lx=a*s;P.pos.push(x+lx*cs+ox,y+bv,z-lx*sn+oz);P.nrm.push(sn*s,0,cs*s);P.uv.push(k===0||k===3?c.u0:c.u1,k<2?c.v0:c.v1);});P.idx.push(b,b+1,b+2,b,b+2,b+3);};
  quad(false);if(!oneSide)quad(true);}
/* a flat plate lying on the ground (painted marking) */
function ground(t1,t2,st,x,y,z,ry,w,d){const c=cell(t1,t2,st),P=c.P;const cs=Math.cos(ry),sn=Math.sin(ry);const b=P.pos.length/3;nSigns++;
  [[-w/2,d/2],[w/2,d/2],[w/2,-d/2],[-w/2,-d/2]].forEach(([a,bv],k)=>{P.pos.push(x+a*cs+bv*sn,y,z-a*sn+bv*cs);P.nrm.push(0,1,0);P.uv.push(k===0||k===3?c.u0:c.u1,k<2?c.v0:c.v1);});P.idx.push(b,b+1,b+2,b,b+2,b+3);}
function post(x,y0,z,h,r=.06,col=0x7d868d){POSTS.push(part(G.cyl(r,r,h,6),col,x,y0+h/2,z));}
/* a free-standing sign on one or two posts */
function standSign(t1,t2,st,x,z,ry,w,h,clear,big){const y=terr(x,z);const cs=Math.cos(ry),sn=Math.sin(ry);
  if(w>2.2){post(x-(w/2-.2)*cs,y,z+(w/2-.2)*sn,clear+h+.1,.07);post(x+(w/2-.2)*cs,y,z-(w/2-.2)*sn,clear+h+.1,.07);}else post(x-sn*.06,y,z-cs*.06,clear+h+.05);
  plate(t1,t2,st,x,y+clear+h/2,z,ry,w,h,big);}
function buildSigns(){SIGN.pages.forEach(P=>{if(!P.idx.length)return;const t=ctex(P.c);t.anisotropy=8;const m=std({map:t,emissiveMap:t,emissive:0xffffff,emissiveIntensity:.12,roughness:.55,metalness:.1});SIGN.mats.push(m);
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P.pos,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(P.nrm,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(P.uv,2));g.setIndex(P.idx);
    const mesh=new THREE.Mesh(g,m);mesh.userData.keep=true;mesh.castShadow=false;mesh.receiveShadow=false;mesh.frustumCulled=false;scene.add(mesh);});
  if(POSTS.length){const m=new THREE.Mesh(mergeGeometries(POSTS),M.vc);m.userData.keep=true;m.castShadow=true;scene.add(m);}
  console.info('polish signage:',nSigns,'signs,',SIGN.cache.size,'unique faces,',SIGN.pages.length,'atlas page(s)');}

/* ---------------- per-plant identity kit, car park, stock stacks, lot signs ---------------- */
const CARS=[],STACKS=[],SHAFTS=[],DOORGLOW=[];let lotNo=0;
POL.plant=p=>safe('plant:'+p.id,()=>{const P=WS.plants[p.id];if(!P||!P.g)return;const s=styleOf(p),r=s.r,bld=p.bld||'hall';if(['outdoor','village'].includes(bld))return lotSign(p,P,s);
  const L=P.L||p.size[0],Wd=P.Wd||p.size[1];const isHall=bld==='hall'&&!p.lab;const H=isHall?11:bld==='warehouse'?13:bld==='office'?12.6:bld==='datacenter'?8:9;
  const parts=[],roofParts=[];const acc=s.acc.getHex(),acc2=s.acc2.getHex();
  const add=(geo,col,x,y,z,rx=0,ry=0,rz=0,sx=1,sy=1,sz=1)=>parts.push(part(geo,col,x,y,z,rx,ry,rz,sx,sy,sz));
  const box=G.box(1,1,1),cyl=G.cyl(1,1,1,14),cone=new THREE.ConeGeometry(1,1,14),sph=G.sph(1,12,8);
  if(isHall){
    // accent banding on the back wall and both gables — six different schemes
    const zb=-Wd/2-.32;
    if(s.band===0){add(box,acc,0,H-1.4,zb,0,0,0,L,.9,.08);}
    else if(s.band===1){add(box,acc,0,3.4,zb,0,0,0,L,.6,.08);add(box,acc2,0,4.3,zb,0,0,0,L,.25,.08);}
    else if(s.band===2){for(let k=0;k<7;k++)add(box,k%2?acc:acc2,-L/2+L*(k+.5)/7,H/2,zb,0,0,0,1.6,H-1.2,.08);}
    else if(s.band===3){add(box,acc,-L/2+7,H/2,zb,0,0,0,14,H,.08);add(box,acc2,L/2-3,H/2,zb,0,0,0,6,H,.08);}
    else if(s.band===4){for(let k=0;k<5;k++)add(box,acc,-L/2+6+k*4,H-2-k*1.5,zb,0,0,0,8,.7,.08);}
    else{add(box,acc,0,H-.7,zb,0,0,0,L,.5,.08);add(box,acc,0,1.9,zb,0,0,0,L,.5,.08);add(box,acc2,0,H/2,zb,0,0,0,.6,H,.08);}
    for(const sx of [-1,1]){const xg=sx*(L/2+.32);add(box,acc,xg,H-1,-Wd/4-1.6,0,0,0,.08,.8,Wd/2-3.4);add(box,acc,xg,H-1,Wd/4+1.6,0,0,0,.08,.8,Wd/2-3.4);
      // coloured roller-door frame at each end door
      add(box,s.doorCol,xg,6.75,0,0,0,0,.14,.5,7);for(const zz of [-3.4,3.4])add(box,s.doorCol,xg,3.25,zz,0,0,0,.14,6.5,.4);}
    // parapet or eaves trim
    if(s.parapet){for(const sz of [-1,1])add(box,0x3d4a57,0,H+.6,sz*(Wd/2+.3),0,0,0,L+.8,1.2,.2);}
    // rooftop: ridge vents, monitor, stacks — on the removable roof group so cutaway still works
    const roof=WS.roofs.find(o=>o.parent===P.g);const ridge=2;
    if(roof){for(let k=0;k<s.vents;k++){const x=-L/2+L*(k+.5)/s.vents;roofParts.push(part(cyl,0x9aa3ab,x,H+ridge+.9,0,0,0,0,.45+.1*(s.i%3),1.2,.45+.1*(s.i%3)));roofParts.push(part(cone,s.i%2?acc:0x6b7680,x,H+ridge+1.75,0,0,0,0,.75,.5,.75));}
      if(s.monitor){roofParts.push(part(box,0xcfd6da,0,H+ridge+.8,0,0,0,0,L*.55,1.6,5));roofParts.push(part(box,s.roofC.getHex(),0,H+ridge+1.7,0,0,0,0,L*.57,.2,5.6));}
      roofParts.push(part(box,acc,-L/2+2.5,H+.35,0,0,0,0,.5,.3,Wd*.8));roofParts.push(part(box,acc,L/2-2.5,H+.35,0,0,0,0,.5,.3,Wd*.8));}
    for(let k=0;k<s.stacks;k++){const x=-L/2+10+((s.i*13+k*29)%Math.max(10,L-20)),hh=15+((s.i+k*3)%7)*2.2,rr=.55+.12*((s.i+k)%4);(roof?roofParts:parts).push(part(cyl,s.heavy?0x4a4643:0xb9c2c8,x,hh/2+2,-Wd/2+4,0,0,0,rr,hh,rr));(roof?roofParts:parts).push(part(cyl,k%2?0xb32219:0xf2f2ee,x,hh+1.6,-Wd/2+4,0,0,0,rr*1.05,.9,rr*1.05));
      if(s.heavy||k===0)PLUMES.push([P.cx+x,hh+2.6+(p.y||0),P.cz-Wd/2+4,p.id]);}
    if(roof&&roofParts.length){const m=new THREE.Mesh(mergeGeometries(roofParts),M.vc);m.castShadow=true;m.receiveShadow=true;roof.add(m);}
    // soot and rust on heavy plants: darkened streaks above the end doors and under the eaves
    if(s.heavy){for(const sx of [-1,1])for(let k=0;k<5;k++){const z=-Wd/2+3+k*(Wd-6)/4;add(box,0x2a2623,sx*(L/2+.3),H-1.8-r()*2,z,0,0,0,.05,2+r()*3,1.2+r()*2);}for(let k=0;k<9;k++)add(box,k%2?0x5a3a22:0x2a2623,-L/2+4+k*(L-8)/8,H-1.2-r()*1.5,zb-.02,0,0,0,.8+r()*1.6,1.5+r()*2.5,.05);}
    // light shafts under the skylights (visible in daylight when you are close)
    const sh=new THREE.Mesh(SHAFTSET(L,Wd,H),SHAFTMAT());sh.castShadow=false;sh.receiveShadow=false;sh.visible=false;sh.userData.dyn=true;P.g.add(sh);SHAFTS.push({g:sh,cx:P.cx,cz:P.cz,P});
    // warm light spilling from the end doors at night
    for(const sx of [-1,1])DOORGLOW.push([P.cx+sx*(L/2+.5),3.3+(p.y||0),P.cz,sx]);
  }
  // identity kit beside the building (the end away from the truck door): ten different arrangements
  const kx=-s.side*(L/2+8);const kz=(q)=>-7+q;const k=s.kit;const gy=(x,z)=>terr(P.cx+x,P.cz+z)-(p.y||0);
  const okK=Math.abs(gy(kx,0))<1.2&&(p.park||bld==='hall');
  if(okK){const y0=gy(kx,0);
    if(k===0){const n=2+s.i%3;for(let q=0;q<n;q++){const hh=9+((s.i+q*2)%5)*1.6;add(cyl,0xdcdcd7,kx,y0+hh/2+2.6,kz(q*4.6),0,0,0,1.9,hh,1.9);add(cone,0xc4c6c2,kx,y0+hh+3.3,kz(q*4.6),0,0,0,1.9,1.4,1.9);add(cone,0xc4c6c2,kx,y0+1.6,kz(q*4.6),PI,0,0,1.9,2,1.9);add(cyl,acc,kx,y0+hh*.7+2.6,kz(q*4.6),0,0,0,1.93,.6,1.93);for(const a of [0,1,2,3])add(box,0x3d4a57,kx+Math.cos(a*PI/2+PI/4)*1.6,y0+1.5,kz(q*4.6)+Math.sin(a*PI/2+PI/4)*1.6,0,0,0,.18,3,.18);}}
    else if(k===1){const n=2+s.i%2;for(let q=0;q<n;q++){add(cyl,0xdcdcd7,kx,y0+1.9,kz(q*5.5),PI/2,0,0,1.4,5,1.4);add(sph,0xdcdcd7,kx,y0+1.9,kz(q*5.5)-2.5,0,0,0,1.4,1.4,.7);add(sph,0xdcdcd7,kx,y0+1.9,kz(q*5.5)+2.5,0,0,0,1.4,1.4,.7);add(box,0x4a5056,kx,y0+.3,kz(q*5.5)-1.5,0,0,0,2.2,.6,.5);add(box,0x4a5056,kx,y0+.3,kz(q*5.5)+1.5,0,0,0,2.2,.6,.5);add(cyl,acc,kx,y0+1.9,kz(q*5.5),PI/2,0,0,1.43,.5,1.43);}}
    else if(k===2){add(cyl,0xb9c2c8,kx,y0+4,-2,0,0,0,3.6,8,3.6);add(cone,0x9aa3ab,kx,y0+8.5,-2,0,0,0,3.7,1,3.7);add(cyl,acc,kx,y0+7,-2,0,0,0,3.63,.5,3.63);add(cyl,0xb9c2c8,kx,y0+2.5,5.5,0,0,0,2.2,5,2.2);add(cone,0x9aa3ab,kx,y0+5.4,5.5,0,0,0,2.3,.8,2.3);add(box,0x6b7177,kx,y0+.25,1.5,0,0,0,10,.5,15);}
    else if(k===3){for(let q=0;q<3+s.i%2;q++){add(box,0xc9ced3,kx,y0+1.6,kz(q*4),0,0,0,3.4,3.2,3);add(cyl,0x3a4148,kx,y0+3.3,kz(q*4),0,0,0,1.2,.25,1.2);add(box,acc,kx,y0+.3,kz(q*4),0,0,0,3.6,.2,3.2);}}
    else if(k===4){add(box,0x8f99a2,kx,y0+3.5,0,0,0,0,4,7,5);add(cone,0x6b7680,kx,y0+1.4,-4.6,PI,0,0,1.6,2.8,1.6);add(cone,0x6b7680,kx,y0+1.4,4.6,PI,0,0,1.6,2.8,1.6);add(cyl,0x8f99a2,kx,y0+9,0,0,0,0,.5,4,.5);add(box,acc,kx,y0+6.8,0,0,0,0,4.1,.4,5.1);for(const zz of [-4.6,4.6])add(cyl,0x8f99a2,kx,y0+4,zz,0,0,0,1.6,2.6,1.6);}
    else if(k===5){add(box,0x5b6670,kx,y0+1.5,-3,0,0,0,3,3,2.4);for(let q=0;q<5;q++)add(box,0x7d868d,kx-1.2+q*.6,y0+1.6,-1.6,0,0,0,.06,2.4,.5);add(cyl,0xb9c2c8,kx-.8,y0+3.5,-3,0,0,0,.14,1,.14);add(cyl,0xb9c2c8,kx,y0+3.5,-3,0,0,0,.14,1,.14);add(cyl,0xb9c2c8,kx+.8,y0+3.5,-3,0,0,0,.14,1,.14);for(const xx of [-3,3])for(const zz of [-6.5,.5])add(box,0x9aa3a8,kx+xx,y0+1.2,-3+0+zz/2-(-1.5),0,0,0,.08,2.4,.08);add(box,0xf2c018,kx,y0+2.2,-6.3,0,0,0,1.2,.8,.05);add(box,0x6b7177,kx,y0+.15,-3,0,0,0,7,.3,7);
      add(box,0xc9ced3,kx,y0+1.2,5,0,0,0,2.6,2.4,4);add(cyl,0x3a4148,kx,y0+2.5,4,0,0,0,.9,.2,.9);add(cyl,0x3a4148,kx,y0+2.5,6,0,0,0,.9,.2,.9);}
    else if(k===6){for(let q=0;q<4;q++){const zz=-6+q*4;add(box,0x3d4a57,kx-2,y0+3,zz,0,0,0,.25,6,.25);add(box,0x3d4a57,kx+2,y0+3,zz,0,0,0,.25,6,.25);add(box,0x3d4a57,kx,y0+5.9,zz,0,0,0,4.4,.25,.25);add(box,0x3d4a57,kx,y0+4.2,zz,0,0,0,4.4,.2,.2);}
      [[-1.4,6.2,0xb9c2c8,.2],[-.7,6.2,acc,.16],[0,6.2,0x214f7e,.18],[.9,6.2,0xb32219,.12],[-1,4.5,0xe8b10e,.14],[.4,4.5,0xb9c2c8,.22]].forEach(([dx,dy,col,rr])=>add(cyl,col,kx+dx,y0+dy,0,PI/2,0,0,rr,13,rr));}
    else if(k===7){for(let q=0;q<3;q++){add(cyl,0xdcdcd7,kx-1.6+q*1.6,y0+3.2,-4,0,0,0,.7,5.4,.7);add(sph,0xdcdcd7,kx-1.6+q*1.6,y0+5.9,-4,0,0,0,.7,.7,.7);add(sph,0xdcdcd7,kx-1.6+q*1.6,y0+.5,-4,0,0,0,.7,.7,.7);}add(box,0x6b7177,kx,y0+.2,-4,0,0,0,6,.4,3);add(box,acc,kx,y0+3,-2.4,0,0,0,5.4,.3,.08);
      add(box,0x2b6075,kx,y0+.6,4,0,0,0,5,1.2,6);add(box,0x7d868d,kx,y0+1.25,4,0,0,0,5.3,.1,6.3);for(let q=0;q<3;q++){add(cyl,0x9aa3ab,kx-1.5+q*1.5,y0+2.2,4,0,0,0,.6,1.8,.6);add(cyl,0x3a4148,kx-1.5+q*1.5,y0+3.15,4,0,0,0,.7,.12,.7);}}
    else if(k===8){add(box,0x8f99a2,kx,y0+6,0,0,0,0,3,12,3);add(box,0x6b7680,kx,y0+12.6,0,0,0,0,3.6,1.2,3.6);add(box,acc,kx,y0+9,1.55,0,0,0,2.4,2.4,.08);add(box,0x3d4a57,kx,y0+3,5,PI/5,0,0,1.2,.5,9);add(box,0x6b7177,kx,y0+1,8.5,0,0,0,3,2,2.6);}
    else{for(let q=0;q<2;q++){add(cyl,s.heavy?0x4a4643:0xa7b0b6,kx,y0+7,-4+q*8,0,0,0,1,14,1);add(cyl,0xb32219,kx,y0+13.2,-4+q*8,0,0,0,1.04,.8,1.04);add(cyl,0xf2f2ee,kx,y0+11.8,-4+q*8,0,0,0,1.04,.8,1.04);PLUMES.push([P.cx+kx,y0+14.5+(p.y||0),P.cz-4+q*8,p.id]);}add(box,0x8f99a2,kx,y0+2,0,0,0,0,3.4,4,5);add(cyl,0x8f99a2,kx,y0+3,0,0,0,PI/2,.5,3,.5);}
    // mast flag in plant colours, different height each plant
    const fh=8+(s.i%5)*1.2;add(cyl,0xdfe3e6,kx-s.side*3.5,y0+fh/2,9.5,0,0,0,.07,fh,.07);add(box,acc,kx-s.side*3.5+.9,y0+fh-.6,9.5,0,0,0,1.8,1.1,.04);add(box,acc2,kx-s.side*3.5+.9,y0+fh-.95,9.5,0,0,0,1.8,.35,.05);}
  // 43: car park in front (fills and empties with the shift), unique stall count per plant
  if(p.park||(bld==='hall'&&!p.lab)){const n=6+(s.i%7),pz=Wd/2+10.5,x0=-L/2+4;const y0=gy(x0+n*1.35,pz);if(Math.abs(y0)<1){add(box,0x34383c,x0+n*1.35-1.35,y0+.05,pz,0,0,0,n*2.7+1,.06,6);for(let q=0;q<=n;q++)add(box,0xe8e8e8,x0-1.35+q*2.7,y0+.09,pz,0,0,0,.1,.02,4.8);
      for(let q=0;q<n;q++)CARS.push({x:P.cx+x0+q*2.7,y:(p.y||0)+y0+.1,z:P.cz+pz,ry:(q%5===0?PI:0),col:[0xd7dde2,0x23272b,0x8a929a,0x9b1c1c,0x1f4e8c,0xf2f2f2,0x3b5f3b,0x6b4f2a,0xc7a43a][Math.floor(r()*9)],pid:p.id,rank:r()});
      standSign('P','STAFF PARKING','park',P.cx+x0-2.4,P.cz+pz+2.2,0,1.5,.55,2.2);}}
  // 47: raw-material and finished-goods stacks that grow and shrink with stock
  if(p.park){const sx=s.side*(L/2+9);const y0=gy(sx,-9);if(Math.abs(y0)<1){add(box,0x6b7177,sx,y0+.06,-9,0,0,0,7,.1,6);add(box,0x6b7177,sx,y0+.06,9,0,0,0,7,.1,6);for(const zz of [-12.2,-5.8,5.8,12.2])add(box,0xf2c018,sx,y0+.1,zz,0,0,0,7,.03,.14);
      STACKS.push({pid:p.id,x:P.cx+sx,y:(p.y||0)+y0+.12,z:P.cz-9,kind:0,seed:s.i},{pid:p.id,x:P.cx+sx,y:(p.y||0)+y0+.12,z:P.cz+9,kind:1,seed:s.i+7});
      ground('RAW',null,'road',P.cx+sx,(p.y||0)+y0+.14,P.cz-13.4,0,3,.9);ground('FINISHED',null,'road',P.cx+sx,(p.y||0)+y0+.14,P.cz+13.4,0,3.6,.9);}}
  if(parts.length){const m=new THREE.Mesh(mergeGeometries(parts),M.vc);m.castShadow=true;m.receiveShadow=true;P.g.add(m);}
  lotSign(p,P,s);
});
/* signs on and around every building and lot */
function lotSign(p,P,s){lotNo++;const L=P.L||p.size[0],Wd=P.Wd||p.size[1],bld=p.bld||'hall',y=p.y||0;const cx=P.cx,cz=P.cz;
  // lot sign at the kerb, facing the approach road
  const lx=cx+s.side*(L/2+16),lz=cz+Wd/2+6;
  standSign('LOT '+lotNo,p.code+' · '+String(p.short||p.name).toUpperCase(),'lot',lx,lz,0,3.2,.8,1.6);
  ground('LOT '+lotNo,p.code+' · '+String(p.short||p.name).toUpperCase(),'lot',cx+s.side*(L/2+10),terr(cx+s.side*(L/2+10),cz)+.12,cz+5.5,PI/2,4,1);
  if(bld==='hall'&&!p.lab){const H=11;
    // giant plant code on both gables and on the back wall, so every building can be read from far away
    for(const sx of [-1,1])plate(p.code,null,'code',cx+sx*(L/2+.34),y+H-3.2,cz+Wd/4+2,sx*PI/2,7,1.75,false,true);
    plate(p.code,null,'code',cx+L/2-8,y+H-3,cz-Wd/2-.36,PI,11,2.75,false,true);
    // door signs
    plate(s.side>0?'SHIPPING':'RECEIVING','DOCK E','door',cx+(L/2+.36),y+7.6,cz,PI/2,5,.9,false,true);plate(s.side>0?'RECEIVING':'SHIPPING','DOCK W','door',cx-(L/2+.36),y+7.6,cz,-PI/2,5,.9,false,true);
    plate('CLEARANCE 6.5 m',null,'warn',cx+(L/2+.37),y+6.75,cz,PI/2,3,.42,false,true);plate('CLEARANCE 6.5 m',null,'warn',cx-(L/2+.37),y+6.75,cz,-PI/2,3,.42,false,true);
    // front: visitor and PPE notices, muster point
    standSign('VISITORS','REPORT TO PLANT OFFICE','info',cx-6,cz+Wd/2+3.2,0,2.4,.6,1.7);
    standSign('PPE REQUIRED','BEYOND THIS POINT','warn',cx+6,cz+Wd/2+3.2,0,2.4,.6,1.7);
    standSign('ASSEMBLY POINT',String.fromCharCode(65+lotNo%26),'muster',cx-s.side*(L/2+5),cz+Wd/2+9,0,1.9,.6,2.2);
    standSign('TRUCKS',s.side>0?'DOCK E ▸':'◂ DOCK W','info',cx+s.side*(L/2+5),cz+Wd/2+4.5,0,1.9,.6,2.2);
    standSign('FORKLIFTS','SOUND HORN','warn',cx+s.side*(L/2+3.6),cz-5.5,PI/2,1.5,.5,1.9);
  }else{standSign('LOT '+lotNo,p.code+' · '+String(p.short||p.name).toUpperCase(),'lot',cx,cz+Wd/2+7.5,0,5,1.25,1.4);standSign('VISITORS','REPORT TO GATEHOUSE','info',cx+L/4,cz+Wd/2+5,0,2.2,.55,1.7);standSign('ASSEMBLY POINT',String.fromCharCode(65+lotNo%26),'muster',cx-L/4,cz+Wd/2+5,0,1.9,.6,2.2);}
}
const PLUMES=[];
const _ss=new Map();const SHAFTSET=(L,Wd,H)=>{const k=L+'|'+Wd;let g=_ss.get(k);if(!g){const a=[];for(const sz of [-1,1])for(let q=0;q<5;q++)a.push(xform(SHAFTGEO(),-L/2+8+q*17,H/2+.5,sz*Wd/4,0,q*.7,0));g=mergeGeometries(a);_ss.set(k,g);}return g;};
let _sg=null,_sm=null;const SHAFTGEO=()=>_sg||(_sg=new THREE.CylinderGeometry(1.2,2.6,10,10,1,true));
const SHAFTMAT=()=>{if(_sm)return _sm;const c=cnv(8,64),g=c.getContext('2d'),gr=g.createLinearGradient(0,0,0,64);gr.addColorStop(0,'rgba(255,244,214,.55)');gr.addColorStop(1,'rgba(255,244,214,0)');g.fillStyle=gr;g.fillRect(0,0,8,64);
  _sm=new THREE.MeshBasicMaterial({map:ctex(c),transparent:true,opacity:.0,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,fog:false});return _sm;};

/* ---------------- product-flow shapes for the Industrial Park conveyors ---------------- */
const SH={};
function shapes(){if(SH.crate)return;const b=(w,h,d)=>G.box(w,h,d),c=(r,h,s=16)=>G.cyl(r,r,h,s);const mg=a=>mergeGeometries(a);
  SH.crate=[mg([xform(b(.8,.55,.7),0,.04,0),xform(b(.9,.08,.8),0,-.28,0)]),.32];SH.sack=[mg([xform(b(.7,.2,.45),0,0,0),xform(b(.66,.18,.42),.03,.19,0)]),.1];
  SH.pile=[mg([xform(b(.9,.08,.8),0,-.2,0),xform(new THREE.ConeGeometry(.42,.42,10),0,.05,0)]),.24];SH.drum=[mg([c(.27,.72),xform(G.tor(.275,.02,6,16),0,.2,0,PI/2),xform(G.tor(.275,.02,6,16),0,-.2,0,PI/2)]),.36];
  SH.tote=[mg([xform(b(.78,.72,.7),0,.06,0),xform(b(.86,.08,.78),0,-.36,0)]),.4];SH.ladle=[mg([G.cyl(.4,.32,.6,16),xform(b(.95,.06,.08),0,.18,0)]),.3];
  SH.billet=[xform(b(1.0,.24,.24),0,0,0),.12];SH.slab=[b(1.05,.14,.75),.07];SH.bar=[mg([xform(c(.06,1.5,8),0,0,-.14,0,0,PI/2),xform(c(.06,1.5,8),0,0,0,0,0,PI/2),xform(c(.06,1.5,8),0,0,.14,0,0,PI/2),xform(c(.06,1.5,8),0,.11,-.07,0,0,PI/2),xform(c(.06,1.5,8),0,.11,.07,0,0,PI/2)]),.06];
  SH.ring=[xform(G.tor(.34,.09,8,22),0,0,0,PI/2),.09];SH.casting=[PG.valveBody,.3];SH.sheet=[PG.sheet,.02];SH.coil=[xform(G.tor(.26,.17,10,22),0,0,0,0,PI/2,0),.43];SH.formed=[PG.bent,.02];
  SH.part=[mg([b(.34,.26,.3),xform(c(.09,.14,10),0,.2,0)]),.13];SH.frame=[mg([xform(b(1.1,.1,.1),0,0,-.35),xform(b(1.1,.1,.1),0,0,.35),xform(b(.1,.1,.8),-.5,0,0),xform(b(.1,.1,.8),.5,0,0),xform(b(.1,.5,.1),-.5,.25,-.35),xform(b(.1,.5,.1),.5,.25,-.35),xform(b(1.1,.1,.1),0,.5,-.35)]),.05];
  SH.unit=[mg([xform(b(.6,.8,.5),0,0,0),xform(b(.5,.3,.03),0,.15,.26),xform(b(.66,.06,.56),0,-.42,0)]),.45];SH.board=[mg([b(.5,.025,.38),xform(b(.1,.04,.1),-.1,.03,.05),xform(b(.14,.03,.08),.12,.03,-.08)]),.02];
  SH.roll=[mg([xform(c(.3,.95,18),0,0,0,PI/2),xform(c(.06,1.05,8),0,0,0,PI/2)]),.3];SH.pane=[b(.95,.025,.72),.02];SH.plank=[mg([xform(b(1.3,.05,.22),0,0,-.24),xform(b(1.3,.05,.22),0,0,0),xform(b(1.3,.05,.22),0,0,.24),xform(b(1.3,.05,.22),0,.06,-.12),xform(b(1.3,.05,.22),0,.06,.12)]),.03];
  SH.tray=[b(.62,.1,.42),.05];SH.bottle=[mg([-.18,0,.18].flatMap(x=>[-.1,.1].map(z=>mg([xform(c(.07,.26,10),x,0,z),xform(c(.03,.1,8),x,.18,z)])))),.13];
  SH.carton=[PG.carton,.26];SH.pallet=[mg([xform(b(.9,.75,.85),0,.08,0),xform(b(.95,.1,.9),0,-.36,0)]),.42];SH.spool=[mg([xform(c(.2,.5,14),0,0,0,PI/2),xform(c(.33,.04,16),0,0,-.26,PI/2),xform(c(.33,.04,16),0,0,.26,PI/2)]),.33];
  SH.tube=[PG.pipeS,.16];SH.wafer=[c(.3,.02,24),.02];SH.tyre=[xform(G.tor(.3,.14,10,22),0,0,0,PI/2),.14];}
const FIN=()=>({wood:M.wood,card:M.card,sand:M.sand,scale:M.scale,hot:M.hot,hotdim:M.hotDim,molten:M.molten,cast:M.cast,steel:M.steel,chrome:M.chrome,alu:M.alu,copper:M.copper,brass:M.brass,blasted:M.blasted,paint:M.paintValve,powder:M.powder,zinc:M.zinc,plastic:M.plasticW,black:M.rubber,glass:M.glassP,pcb:M.pcb,food:M.foodC,white:M.white,fabric:M.fabric,wax:M.wax,pe:M.peBlack});
POL.kinds=flow=>{shapes();const F=FIN(),o={};(flow||[]).forEach(f=>{const [sh,fi]=String(f[0]).split(':');const g=SH[sh]||SH.crate;o[f[0]]=[g[0],F[fi]||M.steel,g[1]];});return o;};

/* ---------------- world: signage for roads, areas and districts; road markings; horizon; fence ---------------- */
const EWN=['Foundry','Forge','Crucible','Anvil','Turbine','Gantry','Ingot','Billet','Flange','Rivet','Lathe','Press','Mill','Kiln','Spindle','Bessemer','Girder','Piston','Camshaft','Dynamo','Reactor','Ladle','Tundish','Mandrel','Bobbin','Shuttle','Conveyor','Boiler','Smelter','Caster'];
const NSN=['Watt','Bessemer','Whitworth','Maudslay','Taylor','Deming','Shewhart','Juran','Ohno','Ford','Nasmyth','Brunel','Siemens','Carnegie','Edison','Tesla','Diesel','Otto','Westinghouse','Whitney','Gilbreth','Ishikawa','Shingo','Toyoda','Bosch','Krupp','Wilkinson','Darby','Cort','Kelly','Hall','Heroult','Pilkington','Baekeland','Goodyear','Carothers','Haber'];
POL.roadNames=[];
function roads(){const R=WS.roads||[];const ew=[],ns=[];
  R.forEach(pl=>{for(let i=1;i<pl.length;i++){const [ax,az]=pl[i-1],[bx,bz]=pl[i];const dx=Math.abs(bx-ax),dz=Math.abs(bz-az);if(dx<1&&dz<1)continue;if(dz<2&&dx>20)ew.push({z:(az+bz)/2,a:Math.min(ax,bx),b:Math.max(ax,bx)});else if(dx<2&&dz>20)ns.push({x:(ax+bx)/2,a:Math.min(az,bz),b:Math.max(az,bz)});}});
  // name roads: one name per distinct line (merge collinear segments)
  const zs=[...new Set(ew.map(e=>Math.round(e.z)))].sort((a,b)=>b-a),xs=[...new Set(ns.map(e=>Math.round(e.x)))].sort((a,b)=>a-b);
  const zn=new Map(),xn=new Map();zs.forEach((z,i)=>zn.set(z,(EWN[i%EWN.length]+(i>=EWN.length?' North':''))+' Avenue'));xs.forEach((x,i)=>xn.set(x,(NSN[i%NSN.length])+' Street'));
  ew.forEach(e=>e.n=zn.get(Math.round(e.z)));ns.forEach(e=>e.n=xn.get(Math.round(e.x)));POL.roadNames=ew.map(e=>({n:e.n,x:(e.a+e.b)/2,z:e.z,h:1})).concat(ns.map(e=>({n:e.n,x:e.x,z:(e.a+e.b)/2,h:0})));
  const blade=(n,x,z,ry)=>{const y=terr(x,z);plate(n.toUpperCase(),null,'street',x,y+3.55,z,ry,2.6,.42);};
  // intersections: pole with two street blades, stop sign and stop bar on the minor road
  let nx=0;const seen=new Set();
  ew.forEach(e=>ns.forEach(s=>{if(s.x<e.a-1||s.x>e.b+1||e.z<s.a-1||e.z>s.b+1)return;const key=Math.round(s.x)+','+Math.round(e.z);if(seen.has(key))return;seen.add(key);nx++;
    const px=s.x+7.4,pz=e.z+7.4;post(px,terr(px,pz),pz,3.9,.07);blade(e.n,px,pz,0);const y=terr(px,pz);plate(s.n.toUpperCase(),null,'street',px,y+3.1,pz,PI/2,2.6,.42);
    // stop signs for traffic on the north–south road
    for(const d of [-1,1]){const sx=s.x-d*7.2,sz=e.z+d*9.5;if(sz<s.a-2||sz>s.b+2)continue;post(sx,terr(sx,sz),sz,2.5,.05);plate('STOP',null,'stop',sx,terr(sx,sz)+2.5,sz,d>0?0:PI,.8,.8);
      MARK.push(part(G.box(5.4,.02,.5),0xe8e8e2,s.x-d*2.9,terr(s.x,e.z+d*7.2)+.11,e.z+d*7.2));
      // zebra crossing
      for(let k=0;k<6;k++)MARK.push(part(G.box(.55,.02,2.6),0xe8e8e2,s.x-5+k*2,terr(s.x,e.z+d*10.5)+.11,e.z+d*10.5));}
  }));
  // along each road: name blades at the ends and every ~170 m, speed limits, centre line
  ew.forEach((e,i)=>{const len=e.b-e.a;const n=Math.max(1,Math.round(len/170));for(let k=0;k<=n;k++){const x=e.a+len*k/n+(k===0?6:k===n?-6:0);const z=e.z-7.4;post(x,terr(x,z),z,3.4,.06);plate(e.n.toUpperCase(),null,'street',x,terr(x,z)+3.1,z,0,2.6,.42);}
    for(let x=e.a+60;x<e.b-30;x+=230){const z=e.z+7.2;post(x,terr(x,z),z,2.6,.05);plate('15','MPH · PLANT ROAD','speed',x,terr(x,z)+2.45,z,-PI/2,.9,.9);const z2=e.z-7.2;post(x+90,terr(x+90,z2),z2,2.6,.05);plate(i%2?'TRUCK ROUTE':'YIELD TO FORKLIFTS',null,i%2?'info':'warn',x+90,terr(x+90,z2)+2.4,z2,PI/2,1.7,.5);}
    for(let x=e.a+2;x<e.b-2;x+=6)MARK.push(part(G.box(2.6,.02,.16),0xe9c84a,x+1.3,terr(x+1.3,e.z)+.105,e.z));
    for(const sd of [-1,1])MARK.push(part(G.box(len,.02,.12),0xdcdcd6,(e.a+e.b)/2,terr((e.a+e.b)/2,e.z)+.1,e.z+sd*5.6));
    for(let x=e.a+45;x<e.b-20;x+=260)ground(e.n.toUpperCase(),null,'road',x,terr(x,e.z)+.115,e.z+2.8,0,9,1.6);});
  ns.forEach((s,i)=>{const len=s.b-s.a;const n=Math.max(1,Math.round(len/170));for(let k=0;k<=n;k++){const z=s.a+len*k/n+(k===0?6:k===n?-6:0);const x=s.x-7.4;post(x,terr(x,z),z,3.4,.06);plate(s.n.toUpperCase(),null,'street',x,terr(x,z)+3.1,z,PI/2,2.6,.42);}
    for(let z=s.a+70;z<s.b-30;z+=240){const x=s.x+7.2;post(x,terr(x,z),z,2.6,.05);plate('15','MPH · PLANT ROAD','speed',x,terr(x,z)+2.45,z,0,.9,.9);}
    for(let z=s.a+2;z<s.b-2;z+=6){const y=terr(s.x,z+1.3);if(Math.abs(terr(s.x,z+3)-terr(s.x,z))<.3)MARK.push(part(G.box(.16,.02,2.6),0xe9c84a,s.x,y+.105,z+1.3));}
    for(let z=s.a+55;z<s.b-20;z+=260)if(Math.abs(terr(s.x,z+4)-terr(s.x,z-4))<.2)ground(s.n.toUpperCase(),null,'road',s.x+2.8,terr(s.x,z)+.115,z,PI/2,9,1.6);});
  console.info('polish roads:',zs.length,'avenues,',xs.length,'streets,',nx,'intersections');POL.roadCount=[zs.length,xs.length,nx];}
const MARK=[];
function areas(){ // one monument sign per division (area), plus district gateways
  (D.COMPANY.divs||[]).forEach(dv=>{const ps=dv[3].map(id=>D.PLANTS.find(p=>p.id===id)).filter(p=>p&&WS.plants[p.id]);if(!ps.length)return;let x0=1e9,x1=-1e9,z1=-1e9,z0=1e9;ps.forEach(p=>{x0=Math.min(x0,p.pos[0]-p.size[0]/2);x1=Math.max(x1,p.pos[0]+p.size[0]/2);z1=Math.max(z1,p.pos[1]+p.size[1]/2);z0=Math.min(z0,p.pos[1]-p.size[1]/2);});
    const first=ps.slice().sort((a,b)=>(b.pos[1]-a.pos[1])||(a.pos[0]-b.pos[0]))[0];const x=first.pos[0]-first.size[0]/2-3,z=first.pos[1]+first.size[1]/2+19;
    standSign(String(dv[1]).toUpperCase(),ps.length+' SITE'+(ps.length>1?'S':'')+' · '+ps[0].code+(ps.length>1?' – '+ps[ps.length-1].code:''),'area',x,z,0,8,2,1.2,true);
    POL.areaList.push({n:dv[1],x:(x0+x1)/2,z:(z0+z1)/2,x0,x1,z0,z1});
    // painted area name on the ground at the area corner
    ground(String(dv[1]).toUpperCase().slice(0,26),null,'road',x+4,terr(x+4,z+4)+.12,z+4,0,10,1.8);});
  const dist=[['MAIN CAMPUS','PVF MANUFACTURING · EST. 1974',0,196,0],['MANUFACTURING VILLAGE','EMPLOYEE HOUSING',170,410,0]];
  if(D.PARK){dist.push(['INDUSTRIAL PARK','GATE A · ALL VISITORS REPORT',-450,D.PARK.z0+14,0],['INDUSTRIAL PARK','GATE B · TRUCKS',0,D.PARK.z0+14,0]);if(D.PARK2_ON)dist.push(['INDUSTRIAL PARK NORTH','100 PLANTS · 9 GROUPS',0,-1632,0]);}
  dist.push(['RESOURCES DISTRICT','MINING · AGGREGATES · FORESTRY',-462,-240,PI/2],['EV & VEHICLE DISTRICT','CELLS · ASSEMBLY · RECYCLING',462,-240,-PI/2]);
  dist.forEach(([a,b,x,z,ry])=>standSign(a,b,'area',x,z,ry,12,3,2.4,true));
  // park lot rows: row and column markers so any lot can be found
  if(D.PARK){const cols=10;const rows=Math.round((D.PARK.z0-D.PARK.z1)/80);for(let rw=0;rw<rows;rw++){const z=-800-rw*80-(rw>=10?45:0);if(z<D.PARK.z1+20)continue;for(const x of [-700,700]){standSign('ROW '+(rw+1),'LOTS '+(rw*cols+1)+'–'+(rw*cols+cols),'lot',x+(x<0?8:-8),z+24,x<0?PI/2:-PI/2,3,.75,2.4);}}}
}
POL.areaList=[];
function horizon(){ // 49, 50: terrain beyond the campus edge, hills and a distant skyline
  const r=kpRnd(777);const z1=D.PARK?D.PARK.z1:-740;const cz=(z1+620)/2,span=Math.max(1700,620-z1);
  const geo=new THREE.RingGeometry(span*.62,span*2.4,72,6);geo.rotateX(-PI/2);const pa=geo.attributes.position;const col=new Float32Array(pa.count*3);const c=new THREE.Color();
  for(let i=0;i<pa.count;i++){const x=pa.getX(i),z=pa.getZ(i),d=Math.hypot(x,z);const k=clamp((d-span*.66)/(span*.9),0,1);const h=k*k*(60+140*(.5+.5*Math.sin(x*.004+1.3)*Math.cos(z*.0035))+50*Math.sin(x*.011)*Math.sin(z*.013));pa.setY(i,h-1.2);c.setHSL(.27-.05*k,.32-.18*k,.26+.12*k+.03*Math.sin(x*.02));col[i*3]=c.r;col[i*3+1]=c.g;col[i*3+2]=c.b;}
  geo.setAttribute('color',new THREE.BufferAttribute(col,3));geo.computeVertexNormals();const m=new THREE.Mesh(geo,std({vertexColors:true,roughness:1}));m.position.set(0,0,cz);m.userData.keep=true;m.receiveShadow=false;scene.add(m);
  // skirt: grass that continues the built terrain outwards on all four sides, following the hill, so there is no cut-off edge
  {const xe=772,zn=z1-38,zs=618,far=span*1.5;const piece=(x0,x1,za,zb)=>{const w=x1-x0,d=zb-za;const g=new THREE.PlaneGeometry(w,d,Math.max(1,Math.round(w/120)),Math.max(1,Math.round(d/30)));g.rotateX(-PI/2);g.translate((x0+x1)/2,0,(za+zb)/2);const p=g.attributes.position,uv=g.attributes.uv;for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i);p.setY(i,terr(clamp(x,-764,764),clamp(z,zn+8,zs-8))-.45);uv.setXY(i,x/10,z/10);}g.computeVertexNormals();const m=new THREE.Mesh(g,M.grass);m.receiveShadow=true;m.userData.keep=true;scene.add(m);};
   piece(-far,-xe,cz-far,cz+far);piece(xe,far,cz-far,cz+far);piece(-xe,xe,cz-far,zn);piece(-xe,xe,zs,cz+far);}
  // distant town skyline to the south-east and a second cluster north-west
  const parts=[];[[.55,span*1.25,46],[3.6,span*1.35,30]].forEach(([ang,dist,n])=>{for(let i=0;i<n;i++){const a=ang+(r()-.5)*.5,d=dist+(r()-.5)*240;const w=18+r()*30,h=30+r()*r()*230,dd=18+r()*26;const v=.32+r()*.18;c.setRGB(v*.9,v*.96,v*1.05);parts.push(part(G.box(1,1,1),c.getHex(),Math.cos(a)*d,h/2+20,cz+Math.sin(a)*d,0,r()*.5,0,w,h,dd));}});
  const sm=new THREE.Mesh(mergeGeometries(parts),std({vertexColors:true,roughness:.8,metalness:.2,emissive:0x1a2530,emissiveIntensity:.0}));sm.userData.keep=true;sm.castShadow=false;scene.add(sm);POL.skyline=sm.material;}
function fence(){ // 45: perimeter fence, gatehouse and boom barriers at the park gates
  if(!D.PARK)return;const z0=D.PARK.z0+9,z1=D.PARK.z1-34,x0=-752,x1=752;const parts=[];const seg=(ax,az,bx,bz)=>{const L=Math.hypot(bx-ax,bz-az),n=Math.max(1,Math.round(L/6));for(let i=0;i<=n;i++){const x=ax+(bx-ax)*i/n,z=az+(bz-az)*i/n;parts.push(part(G.cyl(.05,.05,2.4,5),0x7d868d,x,terr(x,z)+1.2,z));}
    const m=mk(G.plane(L,2.1,1.2),M.fence,scene,(ax+bx)/2,terr((ax+bx)/2,(az+bz)/2)+1.15,(az+bz)/2,0,-Math.atan2(bz-az,bx-ax),0);m.castShadow=false;m.userData.keep=true;};
  const gates=[-450,0,450];let px=x0;gates.forEach(gx=>{seg(px,z0,gx-9,z0);px=gx+9;});seg(px,z0,x1,z0);seg(x0,z1,x1,z1);seg(x0,z0,x0,z1);seg(x1,z0,x1,z1);
  gates.forEach((gx,i)=>{const y=terr(gx,z0);parts.push(part(G.box(1,1,1),0xd8d2bd,gx+12.5,y+1.6,z0-3,0,0,0,4,3.2,4.5));parts.push(part(G.box(1,1,1),0x2a3138,gx+12.5,y+3.35,z0-3,0,0,0,4.8,.3,5.3));parts.push(part(G.box(1,1,1),0x6b7f8c,gx+10.45,y+1.9,z0-3,0,0,0,.06,1.3,3.2));
    for(const sd of [-1,1]){parts.push(part(G.box(1,1,1),0xf2c018,gx+sd*8.4,y+.6,z0,0,0,0,.5,1.2,.5));parts.push(part(G.box(1,1,1),sd>0?0xb32219:0xf2f2ee,gx+sd*4.4,y+1.15,z0,0,0,0,8,.14,.14));}
    plate('GATE '+'ABC'[i],'SPEED 15 · ID REQUIRED','info',gx-12,y+2.2,z0,0,3.4,.85);post(gx-12,y,z0,2.7,.07);});
  const m=new THREE.Mesh(mergeGeometries(parts),M.vc);m.userData.keep=true;m.castShadow=true;scene.add(m);}
POL.world=()=>{safe('roads',roads);safe('areas',areas);safe('fence',fence);safe('horizon',horizon);
  safe('marks',()=>{if(MARK.length){const m=new THREE.Mesh(mergeGeometries(MARK),std({vertexColors:true,roughness:.6,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-8}));m.userData.keep=true;m.receiveShadow=true;m.castShadow=false;scene.add(m);}});
  safe('signs',buildSigns);};

/* ---------------- dynamic systems ---------------- */
const tmp=new THREE.Vector3(),tmp2=new THREE.Vector3(),o3=new THREE.Object3D();
let stars,moon,cloudSh=[],rain,puddles,carIM,stackIM,glowIM,pool,hlight=[],outline,hoverBox,pipCam,crews=[],truckLights=[];
POL.ready=()=>{
  safe('sky',()=>{ // 6: stars and moon
    const n=1400,pos=new Float32Array(n*3),r=kpRnd(31);for(let i=0;i<n;i++){const a=r()*TAU,e=Math.asin(r()*.98+.02);pos[i*3]=Math.cos(a)*Math.cos(e)*2800;pos[i*3+1]=Math.sin(e)*2800;pos[i*3+2]=Math.sin(a)*Math.cos(e)*2800;}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));stars=new THREE.Points(g,new THREE.PointsMaterial({color:0xdfe8ff,size:2.2,sizeAttenuation:false,transparent:true,opacity:0,depthWrite:false,fog:false}));stars.userData.keep=true;stars.renderOrder=-2;stars.frustumCulled=false;scene.add(stars);
    const c=cnv(128,128),x=c.getContext('2d');const gr=x.createRadialGradient(64,64,10,64,64,62);gr.addColorStop(0,'rgba(255,252,238,1)');gr.addColorStop(.42,'rgba(246,244,230,1)');gr.addColorStop(.5,'rgba(200,214,255,.35)');gr.addColorStop(1,'rgba(160,180,255,0)');x.fillStyle=gr;x.fillRect(0,0,128,128);x.fillStyle='rgba(120,128,140,.25)';[[50,52,8],[74,70,6],[62,40,4],[80,48,5]].forEach(([a,b,rr])=>{x.beginPath();x.arc(a,b,rr,0,TAU);x.fill();});
    moon=new THREE.Sprite(new THREE.SpriteMaterial({map:ctex(c),transparent:true,opacity:0,depthWrite:false,fog:false}));moon.scale.set(260,260,1);moon.userData.keep=true;moon.renderOrder=-1;scene.add(moon);});
  safe('cloudShadow',()=>{ // 5: moving cloud shadows on the ground
    const c=cnv(256,256),x=c.getContext('2d');x.clearRect(0,0,256,256);for(let i=0;i<16;i++){const r=24+Math.random()*52,px=Math.random()*256,py=Math.random()*256;for(const ox of [-256,0,256])for(const oy of [-256,0,256]){const g=x.createRadialGradient(px+ox,py+oy,2,px+ox,py+oy,r);g.addColorStop(0,'rgba(0,0,0,.34)');g.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=g;x.fillRect(px+ox-r,py+oy-r,r*2,r*2);}}
    const t=ctex(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;const z1=D.PARK?D.PARK.z1:-740;
    const mat=new THREE.MeshBasicMaterial({map:t,transparent:true,opacity:.55,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-6,polygonOffsetUnits:-12});
    const mkp=(w,d,cx,y,cz)=>{const g=new THREE.PlaneGeometry(w,d);g.rotateX(-PI/2);const uv=g.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,(g.attributes.position.getX(i)+cx)/900,(g.attributes.position.getZ(i)+cz)/900);const m=new THREE.Mesh(g,mat);m.position.set(cx,y,cz);m.userData.keep=true;m.renderOrder=2;scene.add(m);cloudSh.push(m);};
    mkp(1560,205-z1+60,0,.16,(205+z1-60)/2);mkp(1560,330,0,-13.8,450);POL.cloudTex=t;POL.cloudMat=mat;});
  safe('weather',()=>{ // 48: rain and snow around the camera; 17: wet asphalt and puddles
    const n=5000,pos=new Float32Array(n*3);for(let i=0;i<n;i++){pos[i*3]=(Math.random()-.5)*120;pos[i*3+1]=Math.random()*60;pos[i*3+2]=(Math.random()-.5)*120;}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));
    const c=cnv(16,64),x=c.getContext('2d');const gr=x.createLinearGradient(0,0,0,64);gr.addColorStop(0,'rgba(210,225,240,0)');gr.addColorStop(1,'rgba(210,225,240,.9)');x.fillStyle=gr;x.fillRect(6,0,4,64);const c2=cnv(32,32),x2=c2.getContext('2d');const g2=x2.createRadialGradient(16,16,1,16,16,15);g2.addColorStop(0,'rgba(255,255,255,1)');g2.addColorStop(1,'rgba(255,255,255,0)');x2.fillStyle=g2;x2.fillRect(0,0,32,32);
    rain=new THREE.Points(g,new THREE.PointsMaterial({map:ctex(c),size:1.3,transparent:true,opacity:.55,depthWrite:false,fog:true}));rain.userData.keep=true;rain.frustumCulled=false;rain.visible=false;rain.userData.rainTex=rain.material.map;rain.userData.snowTex=ctex(c2);scene.add(rain);
    const pm=std({color:0x1c2126,roughness:.04,metalness:.9,transparent:true,opacity:0,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-5,polygonOffsetUnits:-10,envMapIntensity:2.4});const R=WS.roads||[],pts=[];const r=kpRnd(55);
    R.forEach(pl=>{for(let i=1;i<pl.length;i++){const [ax,az]=pl[i-1],[bx,bz]=pl[i];const L=Math.hypot(bx-ax,bz-az);for(let d=8;d<L;d+=14+r()*22){const t=d/L;pts.push([ax+(bx-ax)*t+(r()-.5)*8,az+(bz-az)*t+(r()-.5)*8,1+r()*2.2,r()*TAU]);}}});
    puddles=new THREE.InstancedMesh(new THREE.CircleGeometry(1,14).rotateX(-PI/2),pm,pts.length);pts.forEach((p,i)=>{o3.position.set(p[0],terr(p[0],p[1])+.125,p[1]);o3.rotation.set(0,p[3],0);o3.scale.set(p[2],1,p[2]*(.5+((i*7)%5)/8));o3.updateMatrix();puddles.setMatrixAt(i,o3.matrix);});puddles.userData.keep=true;puddles.visible=false;puddles.frustumCulled=false;scene.add(puddles);});
  safe('cars',()=>{ // 43: parked cars as one instanced mesh
    if(!CARS.length)return;const body=mergeGeometries([part(G.box(1.8,.6,4.3),0xffffff,0,.55,0),part(G.box(1.6,.55,2.3),0xffffff,0,1.05,-.2),part(G.box(1.62,.42,2.0),0x30404e,0,1.06,-.2),part(G.box(1.7,.3,.1),0x202428,0,.38,2.14),part(G.box(1.7,.3,.1),0x202428,0,.38,-2.14)].concat([-0.85,.85].flatMap(wx=>[-1.4,1.4].map(wz=>part(G.cyl(.33,.33,.25,10),0x191919,wx,.33,wz,0,0,PI/2)))));
    carIM=new THREE.InstancedMesh(body,std({vertexColors:true,roughness:.32,metalness:.55}),CARS.length);const col=new THREE.Color();CARS.forEach((c,i)=>{o3.position.set(c.x,c.y,c.z);o3.rotation.set(0,c.ry,0);o3.scale.set(1,1,1);o3.updateMatrix();carIM.setMatrixAt(i,o3.matrix);carIM.setColorAt(i,col.setHex(c.col));});carIM.castShadow=true;carIM.receiveShadow=true;carIM.userData.keep=true;carIM.frustumCulled=false;scene.add(carIM);POL.carOcc=-1;});
  safe('stacks',()=>{ // 47: stock stacks
    if(!STACKS.length)return;const per=18;stackIM=new THREE.InstancedMesh(G.box(1.5,.9,1.3),std({vertexColors:false,roughness:.85}),STACKS.length*per);const col=new THREE.Color();STACKS.forEach((s,si)=>{for(let k=0;k<per;k++){const cx=k%3,cz=Math.floor(k/3)%2,cy=Math.floor(k/6);o3.position.set(s.x-1.7+cx*1.7,s.y+.45+cy*.92,s.z-.8+cz*1.6);o3.rotation.set(0,0,0);o3.scale.set(0,0,0);o3.updateMatrix();stackIM.setMatrixAt(si*per+k,o3.matrix);stackIM.setColorAt(si*per+k,col.setHex(s.kind?[0xb08a5a,0xa98352,0xbb9566][(s.seed+k)%3]:[0x8a9096,0x6f7d6a,0x9b7a4c,0x5d6d79][(s.seed+k)%4]));}});stackIM.castShadow=true;stackIM.receiveShadow=true;stackIM.userData.keep=true;stackIM.frustumCulled=false;scene.add(stackIM);POL.stackPer=per;});
  safe('doorglow',()=>{ // 7: warm light at doors at night
    if(!DOORGLOW.length)return;const c=cnv(64,64),x=c.getContext('2d');const gr=x.createRadialGradient(32,40,2,32,36,32);gr.addColorStop(0,'rgba(255,214,150,.9)');gr.addColorStop(1,'rgba(255,190,110,0)');x.fillStyle=gr;x.fillRect(0,0,64,64);
    const mat=new THREE.MeshBasicMaterial({map:ctex(c),transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,fog:false});glowIM=new THREE.InstancedMesh(new THREE.PlaneGeometry(9,7.5),mat,DOORGLOW.length*2);
    DOORGLOW.forEach((d,i)=>{o3.scale.set(1,1,1);o3.position.set(d[0],d[1],d[2]);o3.rotation.set(0,d[3]*PI/2,0);o3.updateMatrix();glowIM.setMatrixAt(i*2,o3.matrix);o3.position.set(d[0]+d[3]*4,d[1]-3.15,d[2]);o3.rotation.set(-PI/2,0,0);o3.scale.set(1,1.3,1);o3.updateMatrix();glowIM.setMatrixAt(i*2+1,o3.matrix);});glowIM.userData.keep=true;glowIM.frustumCulled=false;glowIM.visible=false;scene.add(glowIM);});
  safe('particles',()=>{ // 24–27: sparks, coolant, steam, smoke, dust and pour streams from one pooled point cloud
    const n=3200;const g=new THREE.BufferGeometry();const P={n,p:new Float32Array(n*3),v:new Float32Array(n*3),c:new Float32Array(n*3),s:new Float32Array(n),a:new Float32Array(n),l:new Float32Array(n),ml:new Float32Array(n),g:new Float32Array(n),gr:new Float32Array(n),i:0};
    g.setAttribute('position',new THREE.BufferAttribute(P.p,3));g.setAttribute('color',new THREE.BufferAttribute(P.c,3));g.setAttribute('s',new THREE.BufferAttribute(P.s,1));g.setAttribute('a',new THREE.BufferAttribute(P.a,1));
    const c=cnv(32,32),x=c.getContext('2d');const gr=x.createRadialGradient(16,16,1,16,16,15);gr.addColorStop(0,'rgba(255,255,255,1)');gr.addColorStop(.4,'rgba(255,255,255,.55)');gr.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=gr;x.fillRect(0,0,32,32);
    const mat=new THREE.ShaderMaterial({uniforms:{map:{value:ctex(c)},scale:{value:innerHeight}},vertexShader:'attribute float s;attribute float a;attribute vec3 color;varying float va;varying vec3 vc;uniform float scale;void main(){va=a;vc=color;vec4 mv=modelViewMatrix*vec4(position,1.);gl_PointSize=s*scale/max(.1,-mv.z);gl_Position=projectionMatrix*mv;}',
      fragmentShader:'uniform sampler2D map;varying float va;varying vec3 vc;void main(){vec4 t=texture2D(map,gl_PointCoord);gl_FragColor=vec4(vc,t.a*va);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}',transparent:true,depthWrite:false,blending:THREE.NormalBlending});
    const pts=new THREE.Points(g,mat);pts.frustumCulled=false;pts.userData.keep=true;scene.add(pts);P.pts=pts;P.mat=mat;pool=P;
    for(let i=0;i<2;i++){const l=new THREE.PointLight(0xff8a3a,0,26,1.6);l.userData.keep=true;scene.add(l);hlight.push(l);}});
  safe('outline',()=>{ // 56: outline on the hovered and the selected machine
    const eg=new THREE.EdgesGeometry(new THREE.BoxGeometry(1,1,1));outline=new THREE.LineSegments(eg,new THREE.LineBasicMaterial({color:0xffcf1f,transparent:true,opacity:.95,depthTest:false,fog:false}));outline.renderOrder=20;outline.visible=false;outline.userData.keep=true;scene.add(outline);
    hoverBox=new THREE.LineSegments(eg,new THREE.LineBasicMaterial({color:0xffffff,transparent:true,opacity:.7,depthTest:false,fog:false}));hoverBox.renderOrder=19;hoverBox.visible=false;hoverBox.userData.keep=true;scene.add(hoverBox);});
  safe('crews',()=>{ // 38: maintenance crews at faulted machines
    for(let i=0;i<5;i++){const g=dyn(grp(scene,0,0,0));const a=worker(g,0xff7a1a,0xffffff,-.6,0,0),b=worker(g,0xff7a1a,0xffffff,.7,.5,2.4);B(g,.9,.8,.5,M.red,1.7,0,-.2);B(g,.95,.05,.55,M.dark,1.7,.8,-.2);C(g,.06,.5,M.dark,1.7,.85,-.2,8);const bc=mk(G.sph(.1,10,8),M.and.a[1],g,1.7,1.42,-.2);bc.castShadow=false;
      for(const zz of [-1.6,1.6]){const cone=mk(new THREE.ConeGeometry(.16,.5,10),M.orange,g,-1.6,.25,zz);const c2=mk(new THREE.ConeGeometry(.16,.5,10),M.orange,g,2.6,.25,zz);cone.castShadow=c2.castShadow=false;}
      g.visible=false;crews.push({g,a,b,bc,id:null});}});
  safe('vehicles',()=>{ // 33, 34, 40: beacons on forklifts, head and tail lights on trucks; 39: loads on crane hooks
    const head=std({color:0xffffff,emissive:0xfff2cc,emissiveIntensity:0}),tail=std({color:0x400000,emissive:0xff2010,emissiveIntensity:0});POL.headM=head;POL.tailM=tail;
    (WS.trucks||[]).forEach(o=>{if(!o.m)return;const bb=new THREE.Box3().setFromObject(o.m);const sz=bb.getSize(tmp).clone();const inv=o.m.matrixWorld.clone().invert();const c=bb.getCenter(tmp2).clone().applyMatrix4(inv);const len=Math.max(sz.x,sz.z),wid=Math.min(sz.x,sz.z);
      for(const sx of [-1,1]){const h=mk(G.box(.28,.2,.08),head,o.m,c.x+sx*wid*.32,.95,c.z+len/2+.02);h.castShadow=false;const t=mk(G.box(.24,.16,.06),tail,o.m,c.x+sx*wid*.34,.9,c.z-len/2-.02);t.castShadow=false;}truckLights.push(o);});
    (WS.forks||[]).forEach(o=>{if(!o.m)return;const b=mk(G.sph(.09,8,6),M.and.a[1],o.m,0,2.25,-.3);b.castShadow=false;o.beacon=b;});
    (WS.cranes||[]).forEach((c,i)=>{if(!c.hk)return;const kind=i%3;const g=grp(c.hk,0,-1.5,0);if(kind===0){B(g,1.6,.9,1.1,M.wood,0,-1.2,0);}else if(kind===1){for(let k=0;k<3;k++)CX(g,.16,3.2,M.scale,0,-.7-(k>1?.3:0),(k-1)*.34*(k>1?0:1));}else{mk(G.tor(.5,.32,10,20),M.steel,g,0,-.9,0,0,PI/2,0);}
      for(const sx of [-1,1])mk(G.cyl(.012,.012,.9,4),M.dark,g,sx*.5,-.28,0,0,0,sx*.5);c.load=g;});});
  safe('pip',()=>{pipCam=new THREE.PerspectiveCamera(42,16/10,.3,600);});
  safe('hmi',hmiLive);
  POL.setWeather(POL.weather,true);
  // expose to the UI layer
  window.MPPOL={setWeather:POL.setWeather,weather:()=>POL.weather,togglePip:()=>{POL.pip=!POL.pip;LS.pip=POL.pip;save();return POL.pip;},pip:()=>POL.pip,photo:on=>POL.setPhoto(on),isPhoto:()=>POL.photo,capture:()=>{POL.wantShot=true;},shake:a=>{POL.shakeAmt=Math.max(POL.shakeAmt,a);},
    setTilt:v=>{POL.tiltUser=v;},setVignette:v=>{POL.vigUser=v;},roads:()=>POL.roadNames,areas:()=>POL.areaList,stats:()=>({signs:nSigns,faces:SIGN.cache.size,roads:POL.roadCount,cars:CARS.length,gl:Object.assign({},renderer.info.memory,{calls:renderer.info.render.calls,tris:renderer.info.render.triangles})})};
};

/* called at the end of updateSky: 4 fog and haze tinted by time of day and weather; weather dims the sun */
POL.dim=1;
POL.sky=(hr,day)=>safe('skyHook',()=>{const dusk=clamp(1-Math.abs(hr-18.2)/1.6,0,1)+clamp(1-Math.abs(hr-6.3)/1.2,0,1);const f=scene.fog;const wx=POL.weather;POL.dim=wx==='clear'?1:wx==='overcast'?.55:.4;
  if(f){f.color.r=clamp(f.color.r+dusk*.16*day,0,1);f.color.g=clamp(f.color.g+dusk*.04*day,0,1);f.color.b=clamp(f.color.b-dusk*.06*day,0,1);const wet=wx==='rain'?.5:wx==='snow'?.45:wx==='overcast'?.75:1;
    if(POL.fogQ!==SIM.quality||POL.fogFar==null){POL.fogQ=SIM.quality;POL.fogFar=f.far;POL.fogNear=f.near;}f.far=POL.fogFar*wet*(1-dusk*.15);f.near=POL.fogNear*wet;if(wet<1){const g=(f.color.r+f.color.g+f.color.b)/3;f.color.setRGB(g*.98,g,g*1.03);}}
  if(POL.dim<1){hemi.intensity*=.5+.5*POL.dim;}});
/* weather */
POL.setWeather=(w,quiet)=>{POL.weather=w;LS.weather=w;save();if(rain){rain.visible=w==='rain'||w==='snow';rain.material.map=w==='snow'?rain.userData.snowTex:rain.userData.rainTex;rain.material.size=w==='snow'?.5:1.3;rain.material.opacity=w==='snow'?.85:.5;rain.material.needsUpdate=true;}
  if(!quiet&&SIM.toast)SIM.toast({clear:'Weather: clear',rain:'Weather: rain — roads are wet',snow:'Weather: snow',overcast:'Weather: overcast'}[w]||w);};

/* photo mode */
POL.setPhoto=on=>{POL.photo=on;document.body.classList.toggle('mp-photo',on);if(on&&X.getMode()==='walk')X.setMode('orbit');};

/* 2: smooth lighting transitions */
let hourS=null,hourBusy=0;
POL.smoothHour=t=>{if(hourS==null){hourS=t;return t;}let d=t-hourS;if(d>12)d-=24;if(d<-12)d+=24;if(Math.abs(d)<.02){hourS=t;hourBusy=0;return t;}hourBusy=1;return hourS;};
POL.skyBusy=()=>hourBusy;
/* 53: head bob and footstep sway */
POL.bob=moving=>{if(!moving)return 0;const t=performance.now()*.011;return Math.sin(t)*.055+Math.abs(Math.sin(t*.5))*.02;};
/* 55: animated cutaway */
const cut={k:SIM.cutaway?1:0,t:SIM.cutaway?1:0};
POL.cutaway=c=>{cut.t=c?1:0;WS.roofs.forEach(r=>r.visible=true);WS.fronts.forEach(f=>f.visible=true);};
function cutTick(dt){if(cut.k===cut.t)return;cut.k+=Math.sign(cut.t-cut.k)*Math.min(Math.abs(cut.t-cut.k),dt*1.6);const e=cut.k*cut.k*(3-2*cut.k);
  WS.roofs.forEach((r,i)=>{if(r.userData.y0==null)r.userData.y0=r.position.y;r.position.y=r.userData.y0+e*18;r.rotation.z=e*.05*((i%2)?1:-1);r.visible=cut.k<1;});
  WS.fronts.forEach(f=>{if(f.userData.y0==null)f.userData.y0=f.position.y;f.position.y=f.userData.y0-e*12;f.visible=cut.k<1;});}
/* 56 */
let hoverId=null;POL.hover=id=>{hoverId=id;};
function boxFor(ls,id,pad){const w=id&&WS.st[id];if(!w||!ls){if(ls)ls.visible=false;return;}const d=SIM.st[id].def;const fw=d.fw||8,fd=d.fd||7,h=(w.h||3)+.6;ls.visible=true;w.g.getWorldPosition(tmp);ls.position.set(tmp.x,tmp.y+h/2,tmp.z+(w.fcz||0));ls.scale.set(fw+pad,h+pad,fd+pad);ls.quaternion.copy(w.g.getWorldQuaternion(new THREE.Quaternion()));}

/* particles */
const FX={weld:['spark',0xcfe2ff,1,'smoke'],fitup:['spark',0xcfe2ff,.5,''],robot:['spark',0xffe0a0,.35,''],grinder:['spark',0xffa13a,1,''],saw:['spark',0xffa13a,.6,''],cutter:['spark',0xffb347,.5,''],laser:['spark',0xfff0c0,.7,'smoke'],shear:['spark',0xffa13a,.25,''],
  cnc:['coolant',0xbfe6ff,1,''],melt:['pour',0xffb347,1,'smoke'],eaf:['pour',0xffc060,1.2,'smoke'],ladle:['pour',0xffb347,.8,'smoke'],caster:['pour',0xffb347,.7,'steam'],diecast:['pour',0xffc98a,.4,'smoke'],glassfurnace:['pour',0xffc060,.6,''],heater:['spark',0xff7a1a,.3,''],press:['spark',0xff8a2a,.12,''],ringroll:['spark',0xff7a1a,.5,'steam'],rollmill:['spark',0xff7a1a,.5,'steam'],coolbed:['steam',0xe8eef2,.5,''],quench:['steam',0xe8eef2,1.2,''],
  furnace:['steam',0xd8dde2,.3,''],rotkiln:['smoke',0x9a9a96,.6,''],dryer:['steam',0xe8eef2,.7,''],hrsg:['steam',0xe8eef2,.9,''],reactor:['steam',0xe8eef2,.4,''],column:['steam',0xe8eef2,.3,''],coolingtower:['steam',0xf2f6f8,1.4,''],tower:['steam',0xe8eef2,.6,''],vat:['steam',0xe8eef2,.5,''],washer:['steam',0xe8eef2,.5,''],plating:['steam',0xd8e8d8,.3,''],vessel:['steam',0xe8eef2,.4,''],chiller:['steam',0xdff2ff,.4,''],
  blast:['dust',0xb8a88a,.7,''],mill:['dust',0xd8d2c0,.5,''],crusher:['dust',0xb8a88a,1,''],screen:['dust',0xb8a88a,.6,''],shredder:['dust',0x8a8a84,.7,''],vibscreen:['dust',0xa89478,.9,''],sander:['dust',0xc9a36a,.7,''],router:['dust',0xc9a36a,.5,''],chipper:['dust',0xc9a36a,.9,''],booth:['dust',0x9fc0e0,.25,''],coatline:['steam',0xe8eef2,.25,'']};
const cc=new THREE.Color();
function emit(kind,x,y,z,col,n){const P=pool;if(!P)return;for(let q=0;q<n;q++){const i=P.i;P.i=(P.i+1)%P.n;const a=Math.random()*TAU;let vx=0,vy=0,vz=0,life=1,size=.1,grav=0,grow=0,alpha=1;
    if(kind==='spark'){const sp=2+Math.random()*5;vx=Math.cos(a)*sp;vz=Math.sin(a)*sp;vy=1+Math.random()*4;life=.25+Math.random()*.5;size=.035+Math.random()*.035;grav=-12;alpha=1;}
    else if(kind==='coolant'){vx=Math.cos(a)*1.2;vz=Math.sin(a)*1.2;vy=.4+Math.random()*1.2;life=.4+Math.random()*.4;size=.045;grav=-6;alpha=.5;}
    else if(kind==='pour'){vx=(Math.random()-.5)*.5;vz=(Math.random()-.5)*.5;vy=-1-Math.random()*2;life=.5+Math.random()*.4;size=.07+Math.random()*.05;grav=-9;alpha=1;}
    else if(kind==='steam'){vx=(Math.random()-.5)*.6;vz=(Math.random()-.5)*.6;vy=.9+Math.random()*1.2;life=2+Math.random()*2;size=.5;grow=2.2;alpha=.2;}
    else if(kind==='smoke'){vx=(Math.random()-.5)*.5+.3;vz=(Math.random()-.5)*.5;vy=1.2+Math.random()*1.4;life=2.5+Math.random()*2.5;size=.6;grow=2.6;alpha=.22;}
    else{vx=Math.cos(a)*.9;vz=Math.sin(a)*.9;vy=.3+Math.random()*.8;life=1.2+Math.random()*1.2;size=.35;grow=1.6;alpha=.16;}
    P.p[i*3]=x+(Math.random()-.5)*.3;P.p[i*3+1]=y;P.p[i*3+2]=z+(Math.random()-.5)*.3;P.v[i*3]=vx;P.v[i*3+1]=vy;P.v[i*3+2]=vz;P.l[i]=P.ml[i]=life;P.s[i]=size;P.g[i]=grav;P.gr[i]=grow;P.a[i]=alpha;cc.setHex(col);const j=kind==='spark'||kind==='pour'?2.4:1;P.c[i*3]=cc.r*j;P.c[i*3+1]=cc.g*j;P.c[i*3+2]=cc.b*j;P.ml[i]=life;P.gr[i]=grow;P.a0=P.a0||new Float32Array(P.n);P.s0=P.s0||new Float32Array(P.n);P.a0[i]=alpha;P.s0[i]=size;}}
let fxList=null,fxAcc=0,nearSt=[];
function fxTick(rdt,dt,vs){const P=pool;if(!P)return;const cp=camera.position;fxAcc+=rdt;
  if(fxAcc>.6||!fxList){fxAcc=0;nearSt=[];for(const id in WS.st){const w=WS.st[id];const d=SIM.st[id]&&SIM.st[id].def;if(!d)continue;const f=FX[d.k];if(!f)continue;w.g.getWorldPosition(tmp);const dd=Math.hypot(tmp.x-cp.x,tmp.z-cp.z);if(dd<95&&Math.abs(tmp.y-cp.y)<140)nearSt.push({id,w,f,x:tmp.x,y:tmp.y,z:tmp.z+(w.fcz||0),h:w.h||3,d:dd});}nearSt.sort((a,b)=>a.d-b.d);nearSt.length=Math.min(nearSt.length,26);fxList=nearSt;}
  if(vs>0)for(const e of nearSt){if(e.w.v!=='RUN')continue;const [kind,col,rate,extra]=e.f;const k=e.w.k||0;const cyc=SIM.st[e.id].cyc||0;
    const burst=kind==='spark'?(Math.sin(cyc*TAU*3+e.x)>.2?1:0):1;const n=rate*k*burst*dt*(kind==='spark'?70:kind==='pour'?40:kind==='coolant'?45:7);const whole=Math.floor(n)+(Math.random()<n%1?1:0);
    if(whole)emit(kind,e.x+(kind==='pour'?.6:0),e.y+(kind==='pour'?e.h*.55:kind==='steam'||kind==='smoke'||kind==='dust'?e.h*.9:Math.min(1.5,e.h*.45)),e.z+(kind==='spark'||kind==='coolant'?.9:0),col,whole);
    if(extra&&Math.random()<dt*3*k)emit(extra,e.x,e.y+e.h,e.z,extra==='smoke'?0x8d8d88:0xe8eef2,1);}
  // chimney plumes near the camera
  if(vs>0)for(const pl of PLUMES){if(Math.abs(pl[0]-cp.x)>230||Math.abs(pl[2]-cp.z)>230)continue;if(Math.random()<dt*2.2)emit('smoke',pl[0],pl[1],pl[2],0xb9b9b4,1);}
  const wind=POL.weather==='rain'||POL.weather==='snow'?1.2:.35;
  for(let i=0;i<P.n;i++){if(P.l[i]<=0){if(P.a[i]!==0)P.a[i]=0;continue;}P.l[i]-=dt>0?dt:rdt*.3;const k=Math.max(0,P.l[i]/P.ml[i]);P.v[i*3+1]+=P.g[i]*dt;if(P.g[i]===0)P.v[i*3]+=wind*dt*.6;P.p[i*3]+=P.v[i*3]*dt;P.p[i*3+1]+=P.v[i*3+1]*dt;P.p[i*3+2]+=P.v[i*3+2]*dt;
    if(P.g[i]<0&&P.p[i*3+1]<.06){P.p[i*3+1]=.06;P.v[i*3+1]*=-.25;P.v[i*3]*=.5;P.v[i*3+2]*=.5;}P.a[i]=(P.a0?P.a0[i]:1)*(P.gr[i]?Math.sin(k*PI):k);P.s[i]=(P.s0?P.s0[i]:.1)*(1+P.gr[i]*(1-k));}
  const g=P.pts.geometry;g.attributes.position.needsUpdate=true;g.attributes.a.needsUpdate=true;g.attributes.s.needsUpdate=true;g.attributes.color.needsUpdate=true;P.mat.uniforms.scale.value=renderer.domElement.height*.9;
  // 8: flickering glow from the two nearest hot processes
  const hot=nearSt.filter(e=>e.w.v==='RUN'&&(e.f[0]==='pour'||e.f[0]==='spark')).slice(0,2);hlight.forEach((l,i)=>{const e=hot[i];if(!e){l.intensity=0;return;}l.position.set(e.x,e.y+Math.min(2.2,e.h*.5),e.z+1);const weld=e.f[1]===0xcfe2ff;l.color.setHex(weld?0xbcd4ff:0xff8a3a);l.intensity=(weld?(Math.random()<.5?60:8):26+Math.sin(performance.now()*.02+i)*8+Math.random()*10)*(e.w.k||0);});}

/* grade pass: 9 colour grading per lighting mode, vignette, tilt-shift for tour/photo (52), per-quality bloom tuning (100) */
const GRADE={uniforms:{tDiffuse:{value:null},tint:{value:new THREE.Vector3(1,1,1)},lift:{value:new THREE.Vector3(0,0,0)},sat:{value:1},con:{value:1},vig:{value:.25},tilt:{value:0},px:{value:new THREE.Vector2(1/1280,1/720)},focus:{value:.5}},
  vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
  fragmentShader:`uniform sampler2D tDiffuse;uniform vec3 tint;uniform vec3 lift;uniform float sat;uniform float con;uniform float vig;uniform float tilt;uniform vec2 px;uniform float focus;varying vec2 vUv;
   void main(){vec4 c=texture2D(tDiffuse,vUv);vec3 col=c.rgb;
    if(tilt>0.001){float b=abs(vUv.y-focus);b=smoothstep(.12,.5,b)*tilt;vec3 acc=col;float n=1.;for(int i=-3;i<=3;i++){for(int j=-1;j<=1;j++){if(i==0&&j==0)continue;acc+=texture2D(tDiffuse,vUv+vec2(float(i)*px.x,float(j)*px.y*2.)*b*5.).rgb;n+=1.;}}col=acc/n;}
    float l=dot(col,vec3(.2126,.7152,.0722));col=mix(vec3(l),col,sat);col=(col-.5)*con+.5;col=col*tint+lift*(1.-l);
    vec2 d=vUv-.5;col*=1.-dot(d,d)*vig;gl_FragColor=vec4(max(col,0.),c.a);}`};
let gradePass=null;
POL.pass=q=>safe('pass',()=>{if(!X.ShaderPass)return null;gradePass=new X.ShaderPass(GRADE);POL.q=q;return gradePass;})||null;
POL.bloomFor=q=>({high:[.34,.5,.97],ultra:[.42,.55,.95],extreme:[.46,.6,.93],max:[.5,.62,.92]}[q]||[.42,.55,.95]);

/* ---------------- per-frame ---------------- */
let acc2=0,acc5=0,exT=1,lastOcc=-1,shakeT=0;
POL.tick=(rdt,dt,vs,at)=>{const day=X.getDay(),night=1-clamp(day/.6,0,1),mode=X.getMode(),cp=camera.position;const hr=X.hourNow();
  // 2: glide the lighting clock
  if(hourS!=null&&hourBusy){const tgt=X.rawHour();let d=tgt-hourS;if(d>12)d-=24;if(d<-12)d+=24;hourS=(hourS+Math.sign(d)*Math.min(Math.abs(d),rdt*4.5)+24)%24;}
  safe('sky2',()=>{if(stars){stars.material.opacity=clamp((night-.25)*1.6,0,1)*(POL.weather==='clear'?1:.15);stars.position.copy(cp);stars.rotation.y=at*.002;}
    if(moon){const a=(hr/24)*TAU;moon.position.set(cp.x+Math.cos(a+1.2)*1900,900+Math.sin(a)*200,cp.z+Math.sin(a+1.2)*1900);moon.material.opacity=clamp((night-.2)*1.5,0,1)*(POL.weather==='clear'?1:.25);}
    if(POL.skyline)POL.skyline.emissiveIntensity=night*.9;
    // 5: cloud shadows drift
    if(POL.cloudTex){POL.cloudTex.offset.x-=dt*.0035;POL.cloudTex.offset.y-=dt*.0012;POL.cloudMat.opacity=(POL.weather==='clear'?.5:.15)*clamp(day*1.4-.2,0,1);}});
  safe('wx',()=>{const raining=POL.weather==='rain',snow=POL.weather==='snow';POL.wet+=((raining?1:0)-POL.wet)*Math.min(1,rdt*.25);
    if(rain&&rain.visible){const p=rain.geometry.attributes.position,a=p.array,sp=snow?5:42,vx=snow?1.2:5;for(let i=0;i<a.length;i+=3){a[i+1]-=sp*rdt*(snow?(.6+(i%7)/10):1);a[i]+=vx*rdt+(snow?Math.sin(at+i)*.02:0);if(a[i+1]<0){a[i+1]=55+Math.random()*5;a[i]=(Math.random()-.5)*120;a[i+2]=(Math.random()-.5)*120;}if(a[i]>60)a[i]-=120;}p.needsUpdate=true;rain.position.set(cp.x,Math.max(0,cp.y-22),cp.z);}
    if(puddles){puddles.visible=POL.wet>.05;puddles.material.opacity=POL.wet*.8;}
    if(M.asphalt){M.asphalt.roughness=.92-POL.wet*.6;M.asphalt.metalness=POL.wet*.25;M.asphalt.envMapIntensity=1+POL.wet*1.6;}if(M.concrete)M.concrete.roughness=.88-POL.wet*.4;});
  // 10: automatic exposure — indoors in walk mode opens up, outdoors at noon stops down
  safe('exposure',()=>{let tgt=1;if(mode==='walk'){for(const s of SHAFTS){if(Math.abs(cp.x-s.cx)<s.P.L/2&&Math.abs(cp.z-s.cz)<s.P.Wd/2){tgt=cut.k>.5?1.05:1.32;break;}}}else if(cp.y<26)tgt=1.06;exT+=(tgt-exT)*Math.min(1,rdt*1.4);POL.expMul=exT*(POL.weather==='clear'?1:1.08);});
  safe('fx',()=>fxTick(rdt,dt,vs));
  safe('cut',()=>cutTick(rdt));
  // 8: flicker on furnace glow and hot metal
  safe('flicker',()=>{const t=performance.now()*.001;if(M.glowFurn)M.glowFurn.emissiveIntensity=4.2+Math.sin(t*9)*.5+Math.sin(t*23)*.3;if(M.hot)M.hot.emissiveIntensity=3.1+Math.sin(t*5.1)*.25;if(M.arc)M.arc.emissiveIntensity=7+Math.random()*9;if(M.whiteHot)M.whiteHot.emissiveIntensity=5.2+Math.sin(t*6)*.5;});
  // 3 and 7: light shafts by day, door glow by night
  safe('shafts',()=>{const sm=_sm;if(sm)sm.opacity=clamp(day-.25,0,1)*.2*(POL.weather==='clear'?1:.3)*(1-cut.k);for(const s of SHAFTS){const near=Math.abs(cp.x-s.cx)<120&&Math.abs(cp.z-s.cz)<90&&cp.y<70;if(s.g.visible!==(near&&cut.k<.9&&day>.3))s.g.visible=near&&cut.k<.9&&day>.3;}
    if(glowIM){glowIM.visible=night>.15;glowIM.material.opacity=night*.75;}SIGN.mats.forEach(m=>m.emissiveIntensity=.1+night*.75);if(POL.headM){POL.headM.emissiveIntensity=night>.3?9:.4;POL.tailM.emissiveIntensity=night>.3?4:.6;}});
  // 56: outline boxes
  safe('outline',()=>{boxFor(outline,SIM.selSt,.25);if(outline&&outline.visible)outline.material.opacity=.7+Math.sin(performance.now()*.006)*.25;boxFor(hoverBox,hoverId&&hoverId!==SIM.selSt&&mode==='orbit'?hoverId:null,.12);});
  // 28 and 58: press and forge hits shake the machine; nearby hits and catastrophes shake the camera
  safe('shake',()=>{for(const e of nearSt){const k=SIM.st[e.id].def.k;if(k!=='press'&&k!=='ringroll'&&k!=='shear')continue;const w=e.w;if(w.v!=='RUN'||!vs){if(w.g.userData.py!=null){w.g.position.y=w.g.userData.py;}continue;}if(w.g.userData.py==null)w.g.userData.py=w.g.position.y;const cyc=(SIM.st[e.id].cyc*4)%1;const hit=cyc<.06?1-cyc/.06:0;w.g.position.y=w.g.userData.py+(hit?(Math.random()-.5)*.035*hit:0);if(hit>.8&&e.d<16&&mode==='walk')POL.shakeAmt=Math.max(POL.shakeAmt,.05*(1-e.d/16));}
    if(SIM.cat&&SIM.cat.prog<.25)POL.shakeAmt=Math.max(POL.shakeAmt,.12*(1-SIM.cat.prog*4));
    if(POL.shakeAmt>.002){shakeT+=rdt*38;const a=POL.shakeAmt;camera.position.x+=Math.sin(shakeT*1.3)*a;camera.position.y+=Math.cos(shakeT*1.7)*a*.7;camera.rotation.z+=Math.sin(shakeT)*a*.02;POL.shakeAmt*=Math.pow(.02,rdt);}});
  acc2+=rdt;if(acc2>2){acc2=0;safe('hmi',hmiLive);
    // 43: car parks fill and empty with the shift
    safe('carsT',()=>{if(!carIM)return;const h=hr;const occ=h>=7&&h<15?.92:h>=15&&h<23?.7:.35;const ramp=(Math.abs(h-7)<.6||Math.abs(h-15)<.6||Math.abs(h-23)<.6)?.5:0;const o=clamp(occ-ramp*.4,0,1);if(Math.abs(o-lastOcc)<.02)return;lastOcc=o;CARS.forEach((c,i)=>{const on=c.rank<o*Math.min(1,(SIM.staffFactor?SIM.staffFactor(c.pid):1)+.05);o3.position.set(c.x,c.y,c.z);o3.rotation.set(0,c.ry,0);o3.scale.setScalar(on?1:0);o3.updateMatrix();carIM.setMatrixAt(i,o3.matrix);});carIM.instanceMatrix.needsUpdate=true;});
    // 47: stock stacks follow output and consumption
    safe('stacksT',()=>{if(!stackIM)return;const per=POL.stackPer;let ch=false;STACKS.forEach((s,si)=>{if(Math.abs(s.x-cp.x)>420||Math.abs(s.z-cp.z)>420)return;let lvl=.5;try{const pl=SIM.plants[s.pid];const good=(pl&&(pl.good||pl.goodToday||0))||0;const run=SIM.lineOk&&SIM.lineOk(s.pid);const ph=(at*.01+s.seed*.37)%1;lvl=s.kind?clamp(((good/Math.max(1,(pl.def.rate||10)*2))%1)*.8+.15,0,1):clamp(1-ph*(run?1:.2),.1,1);}catch(e){}const n=Math.round(lvl*per);if(s.n===n)return;s.n=n;ch=true;for(let k=0;k<per;k++){const cx=k%3,cz=Math.floor(k/3)%2,cy=Math.floor(k/6);o3.position.set(s.x-1.7+cx*1.7,s.y+.45+cy*.92,s.z-.8+cz*1.6);o3.rotation.set(0,0,0);o3.scale.setScalar(k<n?1:0);o3.updateMatrix();stackIM.setMatrixAt(si*per+k,o3.matrix);}});if(ch)stackIM.instanceMatrix.needsUpdate=true;});
    // 38: crews go to the nearest faulted or locked-out machines
    safe('crewsT',()=>{const list=[];for(const id in WS.st){const v=WS.st[id].v;if(v!=='FAULT'&&v!=='LOTO')continue;WS.st[id].g.getWorldPosition(tmp);const d=Math.hypot(tmp.x-cp.x,tmp.z-cp.z);if(d<260)list.push({id,d,x:tmp.x,y:tmp.y,z:tmp.z+(WS.st[id].fcz||0)+3.6});}list.sort((a,b)=>a.d-b.d);crews.forEach((c,i)=>{const e=list[i];if(!e){c.g.visible=false;c.id=null;return;}c.g.visible=true;c.id=e.id;c.g.position.set(e.x-1,e.y,e.z);});});}
  // crew, forklift beacon and crane load animation
  safe('anim2',()=>{const bl=Math.sin(performance.now()*.012)>0;crews.forEach(c=>{if(!c.g.visible)return;c.bc.material=M.and.a[bl?1:0];const sw=Math.sin(at*3)*.5;c.a.arms[0].rotation.x=-1.1+sw*.3;c.a.arms[1].rotation.x=-1.0-sw*.3;c.b.arms[0].rotation.x=-.5+Math.sin(at*2)*.2;});
    (WS.forks||[]).forEach((o,i)=>{if(o.beacon)o.beacon.material=M.and.a[(Math.sin(performance.now()*.01+i)>0)?1:0];});
    (WS.cranes||[]).forEach(c=>{if(c.load){const carrying=Math.sin(at*.05+c.ph)>-.3;if(c.load.visible!==carrying)c.load.visible=carrying;c.load.rotation.y=Math.sin(at*.4+c.ph)*.12;}});});
  // grade uniforms
  if(gradePass)safe('grade',()=>{const u=gradePass.uniforms;const dusk=clamp(1-Math.abs(hr-18.2)/1.8,0,1)+clamp(1-Math.abs(hr-6.3)/1.3,0,1)*.6;const n=night;
    const tx=1+dusk*.1-n*.1,ty=1+dusk*.01-n*.03,tz=1-dusk*.12+n*.14;u.tint.value.set(tx,ty,tz);u.lift.value.set(n*.004,n*.008,n*.022+dusk*.004);const wxs=POL.weather==='clear'?1:.82;
    u.sat.value=(1.06+dusk*.08-n*.1)*wxs;u.con.value=1.04+dusk*.03;const tour=!!SIM.tour||POL.photo;POL.tilt+=(((POL.tiltUser!=null&&POL.photo)?POL.tiltUser:(tour?.75:0))-POL.tilt)*Math.min(1,rdt*2);u.tilt.value=['high'].includes(SIM.quality)?POL.tilt*.7:POL.tilt;
    u.vig.value=(POL.photo&&POL.vigUser!=null)?POL.vigUser:(.32+n*.25+(tour?.2:0));u.px.value.set(1/renderer.domElement.width,1/renderer.domElement.height);});
};

/* ---------------- after the main render: picture-in-picture (59) and photo capture (54) ---------------- */
POL.after=()=>{if(POL.wantShot){POL.wantShot=false;safe('shot',()=>{renderer.domElement.toBlob(b=>{if(!b)return;const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download='manufacturing-point-'+Date.now()+'.png';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),4000);},'image/png');});}
  if(!POL.pip||!pipCam||!SIM.selSt||POL.photo||X.getMode()==='walk'||['potato','vlow','low'].includes(SIM.quality))return;const w=WS.st[SIM.selSt];if(!w)return;
  safe('pipR',()=>{const d=SIM.st[SIM.selSt].def;const fw=d.fw||8,fd=d.fd||7,h=w.h||3;const dist=Math.max(5,Math.max(fw,fd)*.8,h*1.1);w.g.getWorldPosition(tmp);const a=performance.now()*.00012;pipCam.position.set(tmp.x+Math.sin(a)*dist*.9,tmp.y+Math.max(2.2,h*.75),tmp.z+(w.fcz||0)+Math.cos(a)*dist+fd*.3);pipCam.lookAt(tmp.x,tmp.y+h*.4,tmp.z+(w.fcz||0));
    const el=renderer.domElement,W=el.clientWidth,H=el.clientHeight;const nav=document.getElementById('nav'),pan=document.getElementById('panel');const left=(nav&&nav.offsetWidth&&getComputedStyle(nav).transform==='none'?nav.offsetWidth:0)+14;const pw=Math.min(300,Math.max(180,W*.2)),ph=pw*.625,bottom=58;
    if(pan&&W<900)return;renderer.setScissorTest(true);renderer.setViewport(left-2,bottom-2,pw+4,ph+4);renderer.setScissor(left-2,bottom-2,pw+4,ph+4);renderer.setClearColor(0xffcf1f,1);renderer.clear(true,true,false);
    renderer.setViewport(left,bottom,pw,ph);renderer.setScissor(left,bottom,pw,ph);const sm=renderer.shadowMap.autoUpdate;renderer.shadowMap.autoUpdate=false;const ou=outline&&outline.visible,oh=hoverBox&&hoverBox.visible;if(outline)outline.visible=false;if(hoverBox)hoverBox.visible=false;renderer.render(scene,pipCam);if(outline)outline.visible=ou;if(hoverBox)hoverBox.visible=oh;renderer.shadowMap.autoUpdate=sm;
    renderer.setScissorTest(false);renderer.setViewport(0,0,W,H);POL.pipRect=[left,bottom,pw,ph];});
};

/* 68: minimap view cone, park strip, area names */
POL.mini=(g,MX,MZ,w,h)=>safe('mini',()=>{const cp=camera.position;const d=new THREE.Vector3();camera.getWorldDirection(d);const a=Math.atan2(d.z,d.x);const x=MX(cp.x),z=MZ(cp.z);
  g.save();g.fillStyle='rgba(255,207,31,.22)';g.strokeStyle='rgba(255,207,31,.8)';g.lineWidth=1;g.beginPath();g.moveTo(x,z);g.arc(x,z,34,a-.42,a+.42);g.closePath();g.fill();g.stroke();
  g.font='600 10px Barlow,sans-serif';g.textAlign='center';g.fillStyle='rgba(231,236,239,.75)';const seen=new Set();POL.areaList.forEach(ar=>{const ax=MX(ar.x),az=MZ(ar.z);if(ax<8||ax>w-8||az<8||az>h-8)return;const k=Math.round(ax/46)+','+Math.round(az/16);if(seen.has(k))return;seen.add(k);g.fillText(String(ar.n).slice(0,18),ax,az);});
  if(cp.z<-560){g.fillStyle='#ffcf1f';g.textAlign='left';g.fillText('▲ Industrial Park',6,12);}g.restore();});

return POL;
}
