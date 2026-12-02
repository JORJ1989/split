/* Layer Shift — 3D world: room, stations, machine visuals, toolpath beads */
(function(g){
'use strict';
const LS=g.LS,THREE=g.THREE,PI=Math.PI;
const W=LS.W={};
const rnd=(a,b)=>a+Math.random()*(b-a);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
let scene,camera,renderer;const PICK=[];let hov;

/* ---------- helpers ---------- */
const matCache={};
function mat(c,o){const key=c+JSON.stringify(o||{});if(!matCache[key])matCache[key]=new THREE.MeshStandardMaterial(Object.assign({color:c,roughness:.65,metalness:.15},o||{}));return matCache[key]}
function bx(w,h,d,m,x,y,z,parent,shadow){const b=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);b.position.set(x,y,z);b.castShadow=shadow!==false;b.receiveShadow=true;if(parent)parent.add(b);return b}
function cy(rt,rb,h,m,x,y,z,parent,seg,rot){const b=new THREE.Mesh(new THREE.CylinderGeometry(rt,rb,h,seg||20),m);b.position.set(x,y,z);if(rot==='x')b.rotation.z=PI/2;if(rot==='z')b.rotation.x=PI/2;b.castShadow=true;b.receiveShadow=true;if(parent)parent.add(b);return b}
function tex(w,h,draw,rep){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.anisotropy=4;t.wrapS=t.wrapT=THREE.RepeatWrapping;return t}
W.tex=tex;
const ALU=()=>mat(0xb5bac2,{metalness:.7,roughness:.35}),DARK=()=>mat(0x23272e,{metalness:.4}),BLK=()=>mat(0x15171a),ORG=()=>mat(0xff7a1a,{roughness:.5}),WHITE=()=>mat(0xe8ebef),GLASS=()=>mat(0xaad4e6,{transparent:true,opacity:.28,roughness:.1,metalness:0,side:THREE.DoubleSide}),STEEL=()=>mat(0x8b919a,{metalness:.8,roughness:.3});

/* ---------- init + room ---------- */
const RW=12,RD=10,RH=3.6;
W.init=function(canvas){
 renderer=new THREE.WebGLRenderer({canvas,antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio||1,2));
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.localClippingEnabled=true;
 scene=new THREE.Scene();scene.background=new THREE.Color(0x10141a);
 camera=new THREE.PerspectiveCamera(70,1,.05,80);
 W.scene=scene;W.camera=camera;W.renderer=renderer;
 buildRoom();buildStations();
 hov=new THREE.BoxHelper(new THREE.Object3D(),0xffc060);hov.visible=false;hov.frustumCulled=false;hov.material.depthTest=false;hov.renderOrder=10;scene.add(hov);
 W.resize();return W};
W.resize=function(){W._fit='';const w=innerWidth,h=innerHeight;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix()};
W._fit='';W.fit=function(){const w=innerWidth,h=innerHeight,p=document.getElementById('panel');let pw=p&&p.style.display!=='none'&&getComputedStyle(p).display!=='none'?p.offsetWidth:0;if(pw>w*.75)pw=0;const dy=h>520?24:0,k=w+'/'+h+'/'+pw;if(k===W._fit)return;W._fit=k;if(pw||dy){camera.setViewOffset(w,h,pw/2,dy,w,h)}else camera.clearViewOffset();camera.updateProjectionMatrix()};
function buildRoom(){
 const floorT=tex(512,512,(c,w,h)=>{c.fillStyle='#4b5059';c.fillRect(0,0,w,h);for(let i=0;i<9000;i++){c.fillStyle=Math.random()<.5?'rgba(255,255,255,.035)':'rgba(0,0,0,.07)';c.fillRect(Math.random()*w,Math.random()*h,2,2)}c.strokeStyle='rgba(0,0,0,.45)';c.lineWidth=3;for(let i=0;i<=2;i++){c.beginPath();c.moveTo(i*256,0);c.lineTo(i*256,h);c.moveTo(0,i*256);c.lineTo(w,i*256);c.stroke()}});
 floorT.repeat.set(RW/2,RD/2);
 const floor=new THREE.Mesh(new THREE.PlaneGeometry(RW,RD),new THREE.MeshStandardMaterial({map:floorT,roughness:.85,metalness:.05}));floor.rotation.x=-PI/2;floor.receiveShadow=true;scene.add(floor);
 const ceil=new THREE.Mesh(new THREE.PlaneGeometry(RW,RD),mat(0x2a2f37,{roughness:1}));ceil.rotation.x=PI/2;ceil.position.y=RH;scene.add(ceil);
 const wallT=tex(256,900,(c,w,h)=>{const gr=c.createLinearGradient(0,0,0,h*.7);gr.addColorStop(0,'#a9b3bf');gr.addColorStop(1,'#8b96a3');c.fillStyle=gr;c.fillRect(0,0,w,h);c.fillStyle='#4f5b68';c.fillRect(0,h*.7,w,h*.3);c.strokeStyle='rgba(0,0,0,.25)';c.lineWidth=3;for(let x=0;x<=w;x+=64){c.beginPath();c.moveTo(x,h*.7);c.lineTo(x,h);c.stroke()}c.fillStyle='#ff8a2b';c.fillRect(0,h*.7-5,w,10);c.fillStyle='#2f3843';c.fillRect(0,h-26,w,26)});
 function wall(w,x,z,ry){const t=wallT.clone();t.needsUpdate=true;t.repeat.set(w,1);const m=new THREE.Mesh(new THREE.PlaneGeometry(w,RH),new THREE.MeshStandardMaterial({map:t,roughness:.9}));m.position.set(x,RH/2,z);m.rotation.y=ry;m.receiveShadow=true;scene.add(m)}
 wall(RW,0,-RD/2,0);wall(RW,0,RD/2,PI);wall(RD,-RW/2,0,PI/2);wall(RD,RW/2,0,-PI/2);
 for(let i=-2;i<=2;i++)bx(.18,.22,RD,mat(0x1d2127),i*2.8,RH-.11,0,scene,false);
 const lamp=new THREE.MeshBasicMaterial({color:0xfff6e0});[[-3,-2],[3,-2],[-3,2],[3,2],[0,-3.4],[0,1]].forEach(([x,z])=>bx(1.6,.06,.35,lamp,x,RH-.25,z,scene,false));
 scene.add(new THREE.HemisphereLight(0xdfeaff,0x3a3f48,.9));
 const dl=new THREE.DirectionalLight(0xfff1dd,.55);dl.position.set(3,6,4);dl.castShadow=true;dl.shadow.mapSize.set(2048,2048);Object.assign(dl.shadow.camera,{left:-8,right:8,top:7,bottom:-7,near:1,far:20});dl.shadow.camera.updateProjectionMatrix();dl.shadow.bias=-.0006;scene.add(dl);
 [[-3,3.2,-1.5],[3,3.2,-1.5],[0,3.2,2.4],[0,3.2,-3.5]].forEach(p=>{const l=new THREE.PointLight(0xfff0d8,.4,14);l.position.set(...p);scene.add(l)});
 const neonT=tex(512,128,(c,w,h)=>{c.clearRect(0,0,w,h);c.font='700 74px sans-serif';c.textAlign='center';c.textBaseline='middle';c.shadowColor='#ff8a2b';c.shadowBlur=24;c.fillStyle='#ffb36b';c.fillText('LAYER SHIFT',w/2,h/2+4);c.shadowBlur=8;c.fillText('LAYER SHIFT',w/2,h/2+4)});
 const neon=new THREE.Mesh(new THREE.PlaneGeometry(3.6,.9),new THREE.MeshBasicMaterial({map:neonT,transparent:true}));neon.position.set(-2.2,2.9,-4.97);scene.add(neon);
 function poster(txt,sub,x,y,z,ry,col){const t=tex(256,340,(c,w,h)=>{c.fillStyle='#f1ead8';c.fillRect(0,0,w,h);c.fillStyle=col;c.fillRect(14,14,w-28,h-28);c.fillStyle='#fff';c.font='700 32px sans-serif';c.textAlign='center';txt.split('|').forEach((l,i)=>c.fillText(l,w/2,80+i*38));c.font='15px sans-serif';c.fillStyle='rgba(255,255,255,.8)';c.fillText(sub,w/2,h-50)});
  const m=new THREE.Mesh(new THREE.PlaneGeometry(.9,1.2),new THREE.MeshStandardMaterial({map:t}));m.position.set(x,y,z);m.rotation.y=ry;scene.add(m)}
 poster('CALIBRATE|ALL THE|THINGS','first layer is life',-5.97,2.1,-3.4,PI/2,'#2a6f77');poster('NO SPAGHETTI|ON THE|FLOOR','please',5.97,2.2,-3.9,-PI/2,'#a8433a');
 poster('THE PRINT|MUST FLOW','- someone, probably',-3.5,2.1,4.97,PI,'#6a4aa5');poster('0.2 mm|IS ENOUGH','(it is not)',-1.5,2.1,4.97,PI,'#4a7a3c');
 const rug=new THREE.Mesh(new THREE.PlaneGeometry(4.6,3),new THREE.MeshStandardMaterial({color:0x2f3a4a,roughness:1}));rug.rotation.x=-PI/2;rug.position.set(0,.01,-1.6);rug.receiveShadow=true;scene.add(rug);
 cy(.22,.18,.55,mat(0x39414d),-4.6,.28,3.9,scene);
 [[-5.3,4.3],[5.3,4.4]].forEach(([x,z])=>{cy(.2,.16,.34,mat(0x8a5a3a),x,.17,z,scene);for(let i=0;i<6;i++){const l=new THREE.Mesh(new THREE.SphereGeometry(.17,10,8),mat(0x2f8a4a,{roughness:.9}));l.position.set(x+rnd(-.14,.14),.5+rnd(0,.35),z+rnd(-.14,.14));scene.add(l)}});
}
let boardNotes,benchParts,clockCtx,clockTex,monCtx,monTex,shelfSpools;
function sign(txt,col,w,h,font){const t=tex(512,96,(c,W2,H2)=>{c.fillStyle='#10141a';c.fillRect(0,0,W2,H2);c.font='700 '+(font||52)+'px sans-serif';c.textAlign='center';c.textBaseline='middle';c.shadowColor=col;c.shadowBlur=14;c.fillStyle=col;c.fillText(txt,W2/2,H2/2+2)});return new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:t}))}
function buildStations(){
 // materials shelf (left wall)
 const shelf=new THREE.Group();shelf.position.set(-5.7,0,-.6);shelf.rotation.y=PI/2;scene.add(shelf);
 const metal=mat(0x3b434e,{metalness:.5}),pl=mat(0x6d5a44,{roughness:.8});
 [-1.62,1.62].forEach(x=>bx(.06,2.4,.5,metal,x,1.2,0,shelf));[.12,.78,1.44,2.1].forEach(y=>bx(3.3,.05,.5,pl,0,y,0,shelf));
 const cols=Object.values(LS.COLORS);let n=0;
 [.12,.78,1.44].forEach(y=>{for(let k=0;k<8;k++){const c=cols[(n++*5+k)%cols.length][1];const sp=new THREE.Group();sp.position.set(-1.4+k*.4,y+.2,0);shelf.add(sp);
  const a=cy(.15,.15,.08,mat(c,{roughness:.55}),0,0,0,sp,26,'z');[-.045,.045].forEach(z=>cy(.165,.165,.008,mat(0x1c1f24),0,0,z,sp,26,'z'));
  if(k%3===1){bx(.2,.25,.2,mat(0x3a8f6a),.1,0,0,sp)}}});
 for(let k=0;k<6;k++){const b=cy(.09,.09,.28,mat([0x6a8fcf,0xcf6a6a,0x8fcf6a,0xdcdc7a,0xcf9a6a,0xa66acf][k]),-1.3+k*.5,2.25,0,shelf,16)}
 const ss=sign('MATERIALS','#8ff3e4',1.9,.36);ss.position.set(0,2.75,.05);shelf.add(ss);
 shelf.userData.entry={type:'shelf',label:'Materials shelf — store & inventory'};PICK.push(shelf);
 // job board (left wall)
 const board=new THREE.Group();board.position.set(-5.94,1.9,3.0);board.rotation.y=PI/2;scene.add(board);
 bx(2.5,1.5,.05,mat(0x3a2a1c),0,0,0,board);
 const cork=tex(256,150,(c,w,h)=>{c.fillStyle='#b98a58';c.fillRect(0,0,w,h);for(let i=0;i<2500;i++){c.fillStyle=Math.random()<.5?'rgba(255,255,255,.1)':'rgba(70,40,10,.18)';c.fillRect(Math.random()*w,Math.random()*h,2,2)}});
 const cm=new THREE.Mesh(new THREE.PlaneGeometry(2.36,1.36),new THREE.MeshStandardMaterial({map:cork,roughness:1}));cm.position.z=.03;board.add(cm);
 const bs=sign('JOBS','#ffc65a',1.4,.26);bs.position.set(0,.9,.03);board.add(bs);
 boardNotes=new THREE.Group();boardNotes.position.z=.045;board.add(boardNotes);
 board.userData.entry={type:'board',label:'Job board — customer orders'};PICK.push(board);
 // workbench (right wall)
 const bench=new THREE.Group();bench.position.set(5.4,0,-1.3);bench.rotation.y=-PI/2;scene.add(bench);
 bx(2.6,.07,.9,mat(0x8a6a48,{roughness:.8}),0,.865,0,bench);[[-1.2,-.4],[1.2,-.4],[-1.2,.4],[1.2,.4]].forEach(([x,z])=>bx(.07,.83,.07,mat(0x2c3138),x,.415,z,bench));bx(2.4,.5,.8,mat(0x2c3138),0,.35,0,bench);
 bx(.2,.14,.22,mat(0x555c66,{metalness:.6}),-.9,.97,-.15,bench);for(let i=0;i<4;i++)bx(.25,.004,.18,mat([0xc9b48a,0xb89c70,0xa78a62,0x9a7e57][i]),.7,.905+i*.004,.1,bench,false);
 bx(.4,.22,.3,mat(0x2f6fa8),.2,.98,-.2,bench);cy(.05,.05,.12,mat(0xd4552a),-.5,.95,.15,bench,12);
 const bsn=sign('WORKBENCH · PARTS · INSPECT','#ff9a55',1.9,.3,40);bsn.position.set(0,2.2,-.43);bench.add(bsn);
 benchParts=new THREE.Group();benchParts.position.set(0,.9,.1);bench.add(benchParts);
 bench.userData.entry={type:'bench',label:'Workbench — post-process, inspect, deliver'};PICK.push(bench);
 // computer desk (front wall)
 const comp=new THREE.Group();comp.position.set(2.6,0,4.5);comp.rotation.y=PI;scene.add(comp);
 bx(2.2,.06,.95,mat(0x2c3138),0,.75,0,comp);[[-1.05,-.4],[1.05,-.4],[-1.05,.4],[1.05,.4]].forEach(([x,z])=>bx(.06,.72,.06,mat(0x1d2127),x,.36,z,comp));
 bx(.5,.7,.8,mat(0x232830),.75,.37,0,comp);bx(1.0,.58,.04,mat(0x14171b),0,1.2,-.25,comp);cy(.04,.06,.4,mat(0x14171b),0,.96,-.25,comp,10);
 const mon=document.createElement('canvas');mon.width=512;mon.height=288;monCtx=mon.getContext('2d');monTex=new THREE.CanvasTexture(mon);
 const mscr=new THREE.Mesh(new THREE.PlaneGeometry(.94,.52),new THREE.MeshBasicMaterial({map:monTex}));mscr.position.set(0,1.2,-.227);comp.add(mscr);
 bx(.55,.025,.18,mat(0x0e1013),-.1,.79,.15,comp);const ch=new THREE.Group();ch.position.set(-.1,0,.85);comp.add(ch);cy(.25,.25,.06,mat(0x20242a),0,.48,0,ch);bx(.5,.55,.06,mat(0x20242a),0,.78,.24,ch);cy(.03,.03,.45,mat(0x555a62),0,.24,0,ch,8);
 const csg=sign('COMPUTER · SLICER · G-CODE','#8ab4ff',1.9,.3,38);csg.position.set(0,2.15,-.43);comp.add(csg);
 comp.userData.entry={type:'comp',label:'Computer — slicer, G-code editor, terminal'};PICK.push(comp);
 const cc=document.createElement('canvas');cc.width=cc.height=256;clockCtx=cc.getContext('2d');clockTex=new THREE.CanvasTexture(cc);
 const clk=new THREE.Mesh(new THREE.CircleGeometry(.36,40),new THREE.MeshBasicMaterial({map:clockTex}));clk.position.set(2.8,2.9,-4.97);scene.add(clk);
}
W.drawClock=function(hrs){if(!clockCtx)return;const c=clockCtx;c.fillStyle='#f4efe0';c.beginPath();c.arc(128,128,126,0,PI*2);c.fill();c.strokeStyle='#222';c.lineWidth=8;c.stroke();
 for(let i=0;i<12;i++){const a=i/12*PI*2;c.beginPath();c.moveTo(128+Math.sin(a)*100,128-Math.cos(a)*100);c.lineTo(128+Math.sin(a)*116,128-Math.cos(a)*116);c.lineWidth=6;c.stroke()}
 const h=hrs%12,m=(hrs%1)*60;const hand=(a,l,w)=>{c.beginPath();c.moveTo(128,128);c.lineTo(128+Math.sin(a)*l,128-Math.cos(a)*l);c.lineWidth=w;c.lineCap='round';c.stroke()};hand(h/12*PI*2,60,9);hand(m/60*PI*2,92,5);clockTex.needsUpdate=true};
W.drawMonitor=function(lines){if(!monCtx)return;const c=monCtx;c.fillStyle='#07131b';c.fillRect(0,0,512,288);c.fillStyle='#2fd4c0';c.font='700 28px monospace';c.fillText(lines[0]||'',20,44);c.fillStyle='#7dffa0';c.font='700 48px monospace';c.fillText(lines[1]||'',20,112);
 c.fillStyle='#8ab4ff';c.font='22px monospace';(lines.slice(2)).forEach((l,i)=>c.fillText(l,20,160+i*34));monTex.needsUpdate=true};
W.setBoard=function(offers){while(boardNotes.children.length)boardNotes.remove(boardNotes.children[0]);
 const pos=[[-.85,.32],[-.25,.4],[.4,.3],[-.5,-.3],[.2,-.34],[.85,-.2]];
 offers.slice(0,6).forEach((o,k)=>{const t=tex(128,96,(c,w,h)=>{c.fillStyle=['#fff3a8','#ffd1d1','#c9f0ff','#d6ffc9','#ffe0b0'][o.id%5];c.fillRect(0,0,w,h);c.fillStyle='#222';c.font='700 13px sans-serif';c.textAlign='center';c.fillText(o.title.slice(0,18),w/2,26);c.font='12px sans-serif';c.fillText((o.sub||'').slice(0,22),w/2,48);c.font='700 20px sans-serif';c.fillStyle='#1d6b3a';c.fillText('$'+o.reward,w/2,80)});
  const n=new THREE.Mesh(new THREE.PlaneGeometry(.5,.375),new THREE.MeshBasicMaterial({map:t}));n.position.set(pos[k][0],pos[k][1],0);n.rotation.z=((o.id*7)%9-4)*.02;boardNotes.add(n)})};
W.setBenchParts=function(parts){while(benchParts.children.length)benchParts.remove(benchParts.children[0]);
 parts.slice(0,7).forEach((p,k)=>{const b=bx(.16,.08+Math.min(.12,p.h||.05),.16,mat(new THREE.Color(p.color||'#aaaaaa').getHex(),{roughness:.5}),-.9+k*.3,.06,.05+((k%2)?.1:-.1),benchParts)})};

/* ---------- picking ---------- */
const ray=new THREE.Raycaster(),v2=new THREE.Vector2();
W.pick=function(x,y){v2.set(x/innerWidth*2-1,-(y/innerHeight)*2+1);ray.setFromCamera(v2,camera);
 const hits=ray.intersectObjects(PICK,true);
 for(const h of hits){let ok=true,a=h.object;while(a){if(!a.visible){ok=false;break}a=a.parent}if(!ok)continue;a=h.object;while(a){if(a.userData&&a.userData.entry)return{entry:a.userData.entry,root:a};a=a.parent}}return null};
W.hover=function(h){if(!hov)return;if(h){hov.setFromObject(h.root);hov.visible=true}else hov.visible=false};

/* ---------- MACHINE VISUALS ---------- */
let machineRoot=null,table=null,CTL=null;
W.ctl=()=>CTL;
function clearMachine(){if(machineRoot){scene.remove(machineRoot);const i=PICK.indexOf(machineRoot);if(i>=0)PICK.splice(i,1)}if(table){scene.remove(table)}machineRoot=null;table=null;CTL=null}
const tipRef={};
/* returns controller */
W.setMachine=function(mc,opts){
 clearMachine();opts=opts||{};
 const vx=mc.vol[0],vy=mc.vol[1],vz=mc.vol[2];
 const ender=/Ender-2/.test(mc.name);
 const ext=[vx*1.5+120,vy*1.5+120,vz*1.4+200];
 let floor=mc.floor,sc=0;
 const target=floor?2.3:(mc.eng==='cnc'||mc.eng==='cutter'||mc.eng==='press'?1.05:1.0);
 sc=target/Math.max(ext[0],ext[1],ext[2]*(floor?1:.85));
 if(mc.eng==='cnc'&&!floor)sc=Math.min(sc,1.3/Math.max(ext[0],ext[1]));
 const root=new THREE.Group();const yBase=floor?0:.9;
 root.position.set(0,yBase,-1.7);scene.add(root);machineRoot=root;
 if(!floor){table=new THREE.Group();const wood=mat(0x8a6a48,{roughness:.8});
  const tw=Math.max(1.8,ext[0]*sc+.4),td=Math.max(1.1,ext[1]*sc+.3);bx(tw,.07,td,wood,0,.865,-1.7,table);
  [[-1,-1],[1,-1],[-1,1],[1,1]].forEach(([a,b])=>bx(.07,.83,.07,mat(0x2c3138),a*(tw/2-.06),.415,-1.7+b*(td/2-.06),table));bx(tw-.15,.04,td-.15,mat(0x2c3138),0,.3,-1.7,table);scene.add(table)}
 const mm=new THREE.Group();mm.scale.setScalar(sc);root.add(mm);
 const ctl={mc,root,mm,sc,vx,vy,vz,parts:{},kin:'bedY',beads:null,part:null,partMat:null,built:null,ender,glow:null};
 const B={ender:buildEnder,fdm:buildFDM,resin:buildResin,powder:buildPowder,binder:buildJetter,jet:buildJetter,ded:buildGantry,sheet:buildGantry,cnc:buildCNC,cutter:buildCutter,press:buildPress}[ender?'ender':mc.eng];
 B(ctl,mc);
 root.userData.entry={type:'machine',label:mc.name};PICK.push(root);
 // bead group (attached according to kinematics)
 ctl.beadHolder=new THREE.Group();(ctl.beadParent||mm).add(ctl.beadHolder);
 ctl.beadHolder.position.copy(ctl.beadOrigin||new THREE.Vector3());
 CTL=ctl;installApi(ctl);return ctl};

/* --- Ender-2 (detailed, assembly-aware) --- */
function buildEnder(c,mc){
 const mm=c.mm,ALUm=ALU(),dk=DARK(),bk=BLK();
 const P=id=>{const g=new THREE.Group();g.userData.pid=id;c.parts[id]=g;return g};
 c.kin='bedY';c.bedTop=94;c.tipOff=50;c.nozzleZ=-8;
 const SIL=()=>mat(0xcfd3d8,{metalness:.85,roughness:.25}),BRASS=()=>mat(0xd9a441,{metalness:.8,roughness:.3}),REDM=()=>mat(0xc03030),RUB=()=>mat(0x101214,{roughness:.9}),PLA=()=>mat(0xf2f4f6,{roughness:.5});
 const vsl=(w,d,len,ax,m,x,y,z,par)=>{const g=new THREE.Group();const s=ax==='x'?[len,w,d]:ax==='y'?[w,len,d]:[w,d,len];bx(s[0],s[1],s[2],m,0,0,0,g);const dm=mat(0x1b1e22),L=len+.4,sl=(a,b,c,px,py,pz)=>bx(a,b,c,dm,px,py,pz,g,false);
  if(ax==='y'){sl(w*.35,L,.8,0,0,d/2);sl(w*.35,L,.8,0,0,-d/2);sl(.8,L,d*.35,w/2,0,0);sl(.8,L,d*.35,-w/2,0,0)}
  else if(ax==='x'){sl(L,w*.35,.8,0,0,d/2);sl(L,w*.35,.8,0,0,-d/2);sl(L,.8,d*.35,0,w/2,0);sl(L,.8,d*.35,0,-w/2,0)}
  else{sl(w*.35,.8,L,0,d/2,0);sl(w*.35,.8,L,0,-d/2,0);sl(.8,d*.35,L,w/2,0,0);sl(.8,d*.35,L,-w/2,0,0)}
  g.position.set(x,y,z);par.add(g);return g};
 const nema=(x,y,z,ax,par)=>{const g=new THREE.Group();bx(42,42,38,bk,0,0,0,g);[-17,17].forEach(o=>bx(42.6,42.6,4,mat(0x2a2d33,{metalness:.5}),0,0,o,g));cy(11,11,3,SIL(),0,0,21,g,24,'z');cy(2.5,2.5,24,SIL(),0,0,32,g,12,'z');[[-15,-15],[15,-15],[-15,15],[15,15]].forEach(([a,b])=>cy(1.8,1.8,2,SIL(),a,b,21.5,g,8,'z'));
  if(ax==='y')g.rotation.x=-PI/2;else if(ax==='x')g.rotation.y=PI/2;g.position.set(x,y,z);par.add(g);return g};
 const wheel=(x,y,z,ax,par,r)=>{cy(r||9,r||9,7,RUB(),x,y,z,par,20,ax);cy((r||9)*.55,(r||9)*.55,8,SIL(),x,y,z,par,12,ax)};
 // ---- pre-assembled base ----
 const base=P('base');bx(300,44,300,mat(0x2d3239),0,22,0,base);bx(310,6,310,ORG(),0,3,0,base);bx(302,3,302,mat(0x3a4048),0,45.5,0,base);
 for(let i=0;i<7;i++)bx(4,26,2,mat(0x0e1012),-110+i*37,24,150.5,base,false);
 [[-140,-140],[140,-140],[-140,140],[140,140]].forEach(([x,z])=>cy(12,10,8,RUB(),x,-4,z,base,16));
 bx(8,26,44,mat(0x111315),-152,24,-50,base);bx(4,12,16,REDM(),-155,24,-50,base);bx(30,5,3,mat(0x0e1012),-148,22,70,base);bx(18,6,3,mat(0x0e1012),120,8,150.5,base,false);
 mm.add(base);
 const yrail=P('yrail');vsl(40,22,290,'z',ALUm,0,57,0,yrail);mm.add(yrail);
 const bed=new THREE.Group();mm.add(bed);c.bed=bed;
 const ycar=P('ycar');bx(190,8,190,mat(0x3a4048),0,80,0,ycar);[[-26,-70],[26,-70],[-26,70],[26,70]].forEach(([x,z])=>{bx(8,18,16,mat(0x4a5058),x*1.15,72,z,ycar);wheel(x,62,z,'x',ycar,9)});bed.add(ycar);
 const bedp=P('bed');bx(158,5,158,mat(0x20242a),0,88,0,bedp);bx(150,3,150,mat(0x34404a,{roughness:.2,metalness:.5}),0,92.5,0,bedp);c.bedMat=bedp.children[0].material;[[-40,-76],[40,-76],[-40,76],[40,76]].forEach(([x,z])=>bx(16,12,5,mat(0x15171a),x,93,z,bedp));bed.add(bedp);
 const knobs=P('bedknob');[[-70,-70],[70,-70],[-70,70],[70,70]].forEach(([x,z])=>{cy(5,5,22,SIL(),x,76,z,knobs,12);for(let i=0;i<4;i++){const t=new THREE.Mesh(new THREE.TorusGeometry(6,1,6,14),SIL());t.rotation.x=PI/2;t.position.set(x,68+i*3.5,z);knobs.add(t)}cy(11,11,8,ORG(),x,60,z,knobs,16)});bed.add(knobs);
 const ym=P('ymotor');nema(0,57,-173,'z',ym);cy(6,6,8,SIL(),0,57,-146,ym,14,'z');mm.add(ym);
 const yb=P('ybelt');bx(6,1.6,320,bk,0,66,-8,yb);bx(6,1.6,320,bk,0,48,-8,yb);cy(10,10,8,SIL(),0,57,150,yb,18,'x');mm.add(yb);
 // ---- XZ-axis gantry kit ----
 const zup=P('zup');vsl(40,40,430,'y',ALUm,0,259,-135,zup);bx(80,10,80,mat(0x3a4048),0,44,-135,zup);mm.add(zup);
 const zm=P('zmotor');nema(42,66,-135,'y',zm);mm.add(zm);
 const zs=P('zscrew');cy(4,4,355,SIL(),42,280,-135,zs,12);{const pts=[];for(let i=0;i<=360;i++){const a=i/360*PI*2*38;pts.push(new THREE.Vector3(42+4.4*Math.cos(a),102+i*.98,-135+4.4*Math.sin(a)))}zs.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),360,.7,4),SIL()))}cy(8,8,18,SIL(),42,94,-135,zs,16);mm.add(zs);
 const gantry=new THREE.Group();gantry.position.y=200;mm.add(gantry);c.gantry=gantry;
 const xb=P('xbeam');vsl(20,40,270,'x',ALUm,0,0,-98,xb);bx(70,74,8,mat(0x2d3239),0,-8,-114,xb);bx(26,18,20,mat(0xd9a441),38,-8,-128,xb);[[-24,18],[24,18],[-24,-30],[24,-30]].forEach(([x,y])=>wheel(x,y,-120,'z',xb,8));gantry.add(xb);
 const xm=P('xmotor');nema(160,0,-98,'z',xm);cy(7,7,8,SIL(),160,0,-70,xm,16,'z');gantry.add(xm);
 const xbe=P('xbelt');bx(300,2,5,bk,10,9,-75.5,xbe);bx(300,2,5,bk,10,-9,-75.5,xbe);cy(8,8,6,SIL(),-140,0,-75,xbe,16,'z');gantry.add(xbe);
 const carriage=new THREE.Group();gantry.add(carriage);c.carriage=carriage;
 const ex=P('extruder');nema(-170,8,-98,'z',ex);bx(46,24,16,mat(0x2d3239),-170,8,-70,ex);cy(6,6,24,ORG(),-186,24,-62,ex,12,'z');cy(5,5,14,mat(0x2a6fdb),-170,36,-62,ex,12,'y');gantry.add(ex);
 const hot=P('hotend');bx(56,40,10,mat(0x2d3239),0,-6,-72,hot);bx(30,16,56,mat(0x3a4048),0,-16,-40,hot);for(let i=0;i<8;i++)cy(11,11,1.6,SIL(),0,-20+i*-0+(-i*2.2),-8,hot,20);bx(18,10,22,SIL(),0,-37,-8,hot);cy(2.5,2.5,16,REDM(),9,-37,-8,hot,8,'x');
 const hotMat=new THREE.MeshStandardMaterial({color:0x8a8f96,emissive:0x000000,metalness:.7,roughness:.4});const nz=new THREE.Mesh(new THREE.ConeGeometry(5,10,12),hotMat);nz.rotation.x=PI;nz.position.set(0,-45,-8);hot.add(nz);
 const nz2=new THREE.Mesh(new THREE.CylinderGeometry(5,5,6,10),hotMat);nz2.position.set(0,-40,-8);hot.add(nz2);c.hotMat=hotMat;carriage.add(hot);
 const duct=P('duct');bx(40,40,10,mat(0x15171a),36,-18,-34,duct);cy(15,15,11,mat(0x2a2d33),36,-18,-33,duct,20,'z');bx(16,24,18,mat(0x20242a),16,-32,-14,duct);carriage.add(duct);
 const es=P('endstops');[[-165,100,-98,12,18,22],[0,70,170,14,14,24],[-30,120,-135,14,14,16]].forEach(a=>{bx(a[3],a[4],a[5],mat(0x20242a),a[0],a[1],a[2],es);bx(a[3]+1,2,a[5]-2,REDM(),a[0],a[1]-a[4]/2,a[2],es);bx(2,12,3,SIL(),a[0]+a[3]/2+2,a[1],a[2]+a[5]/2,es)});mm.add(es);
 // ---- electronics (right side bay) ----
 const psu=P('psu');bx(100,64,200,mat(0x9aa3ad,{metalness:.6}),215,40,10,psu);for(let i=0;i<10;i++)bx(.8,3,160,mat(0x2a2d33),265,56-i*5,10,psu,false);bx(1,30,60,mat(0x2e8b57),265.2,24,60,psu,false);bx(30,6,24,mat(0x3a8a3a),215,74,-70,psu);mm.add(psu);
 const brd=P('board');bx(86,6,106,mat(0x1d4a2f),215,82,10,brd);[[-20,-30],[10,-30],[-20,0],[10,0]].forEach(([a,b])=>bx(14,10,14,mat(0x15171a),215+a,89,10+b,brd));bx(60,12,16,mat(0x3a8a3a),215,90,48,brd);bx(34,10,34,SIL(),215+25,90,-20,brd);mm.add(brd);
 const lcd=P('lcd');const lb=bx(80,52,24,mat(0x20242a),115,36,160,lcd);lb.rotation.x=-.45;cy(12,12,12,ORG(),150,34,166,lcd,16,'z').rotation.x=PI/2-.45;
 {const cv=document.createElement('canvas');cv.width=256;cv.height=128;const x=cv.getContext('2d');x.fillStyle='#0b2a3a';x.fillRect(0,0,256,128);x.fillStyle='#7fe3ff';x.font='bold 26px monospace';x.fillText('ENDER-2',16,34);x.font='20px monospace';x.fillText('Nozzle 24/0',16,68);x.fillText('Bed    23/0',16,96);const sc2=new THREE.Mesh(new THREE.PlaneGeometry(56,28),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(cv)}));sc2.position.set(-6,2,12.2);lb.add(sc2)}
 mm.add(lcd);
 const wr=P('wiring');const cabs=[[215,82,10,0,56,-165],[215,82,10,42,66,-135],[215,90,10,150,0,-98],[215,90,10,-165,100,-98],[215,90,10,0,70,170],[215,90,10,115,36,160],[215,90,10,0,-8,-98]];const cc=[0xd23030,0x2a6fdb,0xe8c030,0x2e8b57,0xeeeeee,0xe07a1a,0x8a3fb8];
 cabs.forEach((a,i)=>{const cu=new THREE.CatmullRomCurve3([new THREE.Vector3(a[0],a[1],a[2]),new THREE.Vector3((a[0]+a[3])/2,Math.max(a[1],a[4])+40,(a[2]+a[5])/2),new THREE.Vector3(a[3],a[4],a[5])]);wr.add(new THREE.Mesh(new THREE.TubeGeometry(cu,24,2.4,6),mat(cc[i%cc.length])))});mm.add(wr);
 // ---- material rack, tube, spool, handle ----
 const holder=P('holder');bx(14,14,110,ALUm,-190,40,-205,holder);bx(14,290,14,ALUm,-190,190,-250,holder);cy(5,5,80,SIL(),-160,290,-250,holder,10,'x');bx(30,8,30,mat(0x2d3239),-190,40,-250,holder);mm.add(holder);
 const spool=P('spool');const sp=cy(70,70,52,mat(0x3b7be0,{roughness:.55}),-150,290,-250,spool,40,'x');[-28,28].forEach(x=>cy(95,95,5,mat(0xe8ebef,{transparent:true,opacity:.85}),-150+x,290,-250,spool,40,'x'));cy(25,25,52,mat(0xe8ebef),-150,290,-250,spool,20,'x');c.spoolMesh=sp;mm.add(spool);
 const tube=P('tube');tube.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(-150,385,-250),new THREE.Vector3(-175,430,-190),new THREE.Vector3(-200,330,-110),new THREE.Vector3(-190,250,-80),new THREE.Vector3(-170,228,-62)]),40,2.6,8),PLA()));mm.add(tube);
 const handle=P('handle');bx(44,10,60,mat(0x2d3239),0,479,-135,handle);[-185,-85].forEach(z=>bx(10,32,10,mat(0x2d3239),0,498,z,handle));cy(8,8,120,mat(0x15171a),0,516,-135,handle,16,'z');mm.add(handle);
 c.beadOrigin=new THREE.Vector3(0,c.bedTop,0);c.beadParent=bed;
 Object.values(c.parts).forEach(p=>{p.visible=false});
 c.built=new Set();
 // build-volume ghost
 const gh=new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(150,200,150)),new THREE.LineBasicMaterial({color:0x2fd4c0,transparent:true,opacity:.18}));gh.position.set(0,c.bedTop+100,0);bed.add(gh);gh.visible=false;c.ghost=gh;
 // position bed so nozzle is correct: set at sync
}
/* --- generic FDM (other printers) --- */
function buildFDM(c,mc){
 const mm=c.mm,vx=c.vx,vy=c.vy,vz=c.vz;c.kin=mc.kin==='corexy'?'bedZ':'bedY';
 const fr=mc.enc?DARK():ALU(),acc=mc.name.includes('Bambu')?mat(0x1db36c):ORG();
 bx(vx+120,40,vy+120,mat(0x2d3239),0,20,0,mm);
 if(c.kin==='bedY'){
  const bed=new THREE.Group();mm.add(bed);c.bed=bed;bx(vx+30,8,vy+30,mat(0x3a4048),0,60,0,bed);const top=bx(vx,4,vy,mat(0x34404a,{roughness:.2,metalness:.5}),0,66,0,bed);c.bedMat=top.material;c.bedTop=68;
  [-1,1].forEach(s=>bx(36,vz+120,36,fr,s*(vx/2+55),(vz+120)/2+20,-vy/4,mm));
  const gantry=new THREE.Group();mm.add(gantry);c.gantry=gantry;bx(vx+150,30,40,acc,0,0,-vy/4,gantry);
  const carriage=new THREE.Group();gantry.add(carriage);c.carriage=carriage;bx(70,60,50,mat(0x20242a),0,-18,-vy/4+20,carriage);
  const hm=new THREE.MeshStandardMaterial({color:0x8a8f96,emissive:0,metalness:.7});c.hotMat=hm;const nz=new THREE.Mesh(new THREE.ConeGeometry(5,12,12),hm);nz.rotation.x=PI;nz.position.set(0,-52,-vy/4+20);carriage.add(nz);c.tipOff=58;c.tipZ=-vy/4+20;c.nozzleZ=c.tipZ;
  c.beadOrigin=new THREE.Vector3(0,c.bedTop,0);c.beadParent=bed;
 }else{
  const wall=mc.enc;if(wall){[[0,vy/2+60,vx+120,vz+220,0],[0,-(vy/2+60),vx+120,vz+220,0]].forEach(a=>bx(a[2],a[3],4,GLASS(),0,a[3]/2+40,a[1],mm,false));bx(4,vz+220,vy+120,GLASS(),vx/2+60,(vz+220)/2+40,0,mm,false);bx(4,vz+220,vy+120,GLASS(),-vx/2-60,(vz+220)/2+40,0,mm,false);bx(vx+120,6,vy+120,mat(0x2d3239),0,vz+230,0,mm)}
  [[-1,-1],[1,-1],[-1,1],[1,1]].forEach(([a,b])=>bx(26,vz+220,26,fr,a*(vx/2+60),(vz+220)/2+40,b*(vy/2+60),mm));
  const head=new THREE.Group();head.position.y=vz+130;mm.add(head);c.head=head;bx(vx+60,20,20,acc,0,0,0,head);
  const hb=bx(66,56,56,mat(0x20242a),0,-26,0,head);const hm=new THREE.MeshStandardMaterial({color:0x8a8f96,emissive:0,metalness:.7});c.hotMat=hm;const nz=new THREE.Mesh(new THREE.ConeGeometry(5,12,12),hm);nz.rotation.x=PI;nz.position.set(0,-62,0);head.add(nz);
  const bed=new THREE.Group();mm.add(bed);c.bed=bed;bx(vx+20,10,vy+20,mat(0x3a4048),0,40,0,bed);const top=bx(vx,4,vy,mat(0x34404a,{roughness:.2,metalness:.5}),0,47,0,bed);c.bedMat=top.material;c.bedTop0=49;c.bedTop=49;c.headY=vz+62;
  c.beadOrigin=new THREE.Vector3(0,49,0);c.beadParent=bed;
 }
 if(mc.ams)bx(80,90,120,mat(0x2d3239),vx/2+90,70,-vy/2,mm);
}
/* --- resin --- */
function buildResin(c,mc){const mm=c.mm,vx=c.vx,vy=c.vy,vz=c.vz,pro=mc.flags.includes('pro');c.kin='resin';
 bx(vx+80,70,vy+110,mat(pro?0x3b3f46:0x2b3038),0,35,0,mm);
 const vat=bx(vx+30,40,vy+30,mat(0xe8a52b,{transparent:true,opacity:.55,roughness:.2}),0,90,0,mm,false);const resin=bx(vx+10,16,vy+10,mat(0xd9c24a,{transparent:true,opacity:.7}),0,100,0,mm,false);c.resinMat=resin.material;
 bx(40,vz+300,50,ALU(),0,(vz+300)/2+70,-(vy/2+50),mm);
 const plateG=new THREE.Group();plateG.position.y=vz+160;mm.add(plateG);c.plate=plateG;bx(70,20,60,STEEL(),0,0,-(vy/2+50)+30,plateG);bx(vx+4,8,vy+4,ALU(),0,-6,0,plateG);
 c.plateTop0=vz+160-10;
 const lid=new THREE.Group();mm.add(lid);const lm=mat(0xff7a1a,{transparent:true,opacity:.35,roughness:.2,side:THREE.DoubleSide});
 [[0,(vz+300)/2+70,vy/2+45,vx+90,vz+300,3],[0,(vz+300)/2+70,-(vy/2+45),vx+90,vz+300,3]].forEach(a=>bx(a[3],a[4],a[5],lm,a[0],a[1],a[2],lid,false));bx(3,vz+300,vy+90,lm,vx/2+45,(vz+300)/2+70,0,lid,false);bx(3,vz+300,vy+90,lm,-vx/2-45,(vz+300)/2+70,0,lid,false);bx(vx+90,3,vy+90,lm,0,vz+370,0,lid,false);
 c.uv=new THREE.PointLight(0x9a6aff,0,1.2);c.uv.position.set(0,100,0);mm.add(c.uv);c.beadOrigin=new THREE.Vector3(0,92,0);c.beadParent=mm;c.partMode='resin'}
/* --- powder bed (SLS / MJF / LPBF / EBM) --- */
function buildPowder(c,mc){const mm=c.mm,vx=c.vx,vy=c.vy,vz=c.vz;c.kin='powder';const ind=mc.flags.includes('ind');
 bx(vx+200,vz*0.7+260,vy+240,mat(ind?0xdfe3e8:0x3a4048,{metalness:.3}),0,(vz*.7+260)/2,0,mm);
 const win=bx(vx+120,vz*.55,4,mat(0x9ad0e8,{transparent:true,opacity:.35}),0,vz*.9+60,(vy+240)/2+2,mm,false);
 const well=bx(vx+10,vz+20,vy+10,mat(0x1b1d22),0,vz*.7+260-(vz+20)/2+2,0,mm,false);
 const pm=mat(mc.sub==='metal'?0x8b919a:0xe6e1d4,{roughness:.95,metalness:mc.sub==='metal'?.5:0});c.powderMat=pm;
 const platform=new THREE.Group();platform.position.y=vz*.7+260-20;mm.add(platform);c.platform=platform;c.platTop0=vz*.7+260-20;
 const pow=bx(vx,6,vy,pm,0,-3,0,platform,false);
 c.beam=new THREE.Mesh(new THREE.CylinderGeometry(1.2,1.2,300,6),new THREE.MeshBasicMaterial({color:mc.sub==='metal'?0xff6a2a:0xff2a2a,transparent:true,opacity:.9}));c.beam.visible=false;mm.add(c.beam);
 c.spot=new THREE.PointLight(0xff5a2a,0,1.5);mm.add(c.spot);c.beadOrigin=new THREE.Vector3(0,0,0);c.beadParent=platform;c.partMode='powder'}
/* --- binder / material jetting --- */
function buildJetter(c,mc){const mm=c.mm,vx=c.vx,vy=c.vy,vz=c.vz;c.kin='jet';
 bx(vx+200,60,vy+200,mat(0x30353d),0,30,0,mm);
 const tray=new THREE.Group();tray.position.y=vz*.5+60;mm.add(tray);c.platform=tray;c.platTop0=vz*.5+60;
 bx(vx,10,vy,mat(mc.eng==='binder'?0xe6e1d4:0x4a525c,{roughness:.9}),0,-5,0,tray);
 [[-1,-1],[1,-1],[-1,1],[1,1]].forEach(([a,b])=>bx(30,vz+200,30,ALU(),a*(vx/2+60),(vz+200)/2,b*(vy/2+60),mm));
 bx(vx+150,26,30,ORG(),0,vz+180,0,mm);
 const head=new THREE.Group();head.position.y=vz+120;mm.add(head);c.head=head;bx(90,50,60,mat(0x20242a),0,0,0,head);bx(80,10,50,mat(0x2fd4c0),0,-28,0,head);
 const l=new THREE.PointLight(0x9a6aff,0,1);l.position.set(0,-20,0);head.add(l);c.uv=l;
 c.headY=vz+120;c.beadOrigin=new THREE.Vector3(0,0,0);c.beadParent=tray;c.partMode='powder'}
/* --- generic gantry (DED / sheet): table + XYZ head --- */
function buildGantry(c,mc){const mm=c.mm,vx=c.vx,vy=c.vy,vz=c.vz;c.kin='gantry';const ded=mc.eng==='ded';
 bx(vx+200,50,vy+200,mat(0x30353d),0,25,0,mm);const tab=bx(vx,16,vy,mat(0x555a62,{metalness:.6}),0,58,0,mm);
 [[-1,-1],[1,-1],[-1,1],[1,1]].forEach(([a,b])=>bx(40,vz+300,40,ALU(),a*(vx/2+80),(vz+300)/2+50,b*(vy/2+80),mm));
 bx(vx+200,30,40,ORG(),0,vz+320,0,mm);const head=new THREE.Group();head.position.y=vz+250;mm.add(head);c.head=head;bx(80,80,70,mat(0x20242a),0,0,0,head);
 const tip=new THREE.Mesh(new THREE.ConeGeometry(10,60,12),new THREE.MeshStandardMaterial({color:ded?0xaaaaaa:0xcc2222,emissive:0}));tip.rotation.x=PI;tip.position.y=-65;head.add(tip);c.hotMat=tip.material;
 c.spot=new THREE.PointLight(ded?0xffffff:0xff2222,0,1);c.spot.position.set(0,-90,0);head.add(c.spot);
 c.tipOff=95;c.tableTop=66;c.beadOrigin=new THREE.Vector3(0,66,0);c.beadParent=mm;c.partMode='bead'}
/* --- CNC --- */
function buildCNC(c,mc){const mm=c.mm,vx=c.vx,vy=c.vy,vz=c.vz;c.kin='cnc';c.centered=true;
 if(mc.hand){bx(vx+100,30,vy+100,mat(0x8a6a48),0,15,0,mm);const stock=bx(vx*.8,22,vy*.8,mat(0xc79a5a),0,41,0,mm);c.stockMesh=stock;const head=new THREE.Group();head.position.y=120;mm.add(head);c.head=head;bx(150,70,110,mat(0xff7a1a),0,0,0,head);bx(30,60,30,mat(0x20242a),0,-60,0,head);const tip=cy(3,3,60,STEEL(),0,-110,0,head,8);c.tipOff=140;c.tableTop=52;c.beadOrigin=new THREE.Vector3(0,52,0);c.beadParent=mm;c.partMode='bead';c.spindleMesh=tip;return}
 const hobby=mc.rig<=1;const frameM=hobby?ALU():mat(mc.rig>=4?0x30353d:0x3a4048,{metalness:.5});
 bx(vx+160,50,vy+160,mat(0x30353d),0,25,0,mm);const spoil=bx(vx,30,vy,mat(0xb48b5a,{roughness:.9}),0,65,0,mm);
 const stk=bx(vx*.9,Math.min(60,(c.mc.eng==='cnc'?30:20)),vy*.9,mat(0xc79a5a,{roughness:.85}),0,95,0,mm);c.stockMesh=stk;c.stockTop=110;
 [-1,1].forEach(s=>{bx(40,vz+200,50,frameM,s*(vx/2+60),(vz+200)/2+50,0,mm);bx(30,30,vy+120,ALU(),s*(vx/2+60),vz+150,0,mm)});
 const gantry=new THREE.Group();mm.add(gantry);c.gantry=gantry;bx(vx+140,40,50,ORG(),0,vz+150,0,gantry);
 const head=new THREE.Group();head.position.y=vz+100;gantry.add(head);c.head=head;bx(80,110,70,mat(0x20242a),0,0,0,head);
 const spin=cy(26,26,100,mat(0xc0c4cc,{metalness:.7}),0,-90,0,head,18);const tip=cy(3,3,40,STEEL(),0,-160,0,head,8);c.spindleMesh=tip;
 c.tipOff=180;c.tableTop=110;c.beadOrigin=new THREE.Vector3(0,110,0);c.beadParent=mm;c.partMode='bead'}
/* --- Cricut cutter --- */
function buildCutter(c,mc){const mm=c.mm,vx=c.vx,vy=c.vy;c.kin='cutter';c.centered=true;const col=mc.sub==='joy'?0xe6e1d4:0x2fa6a0;
 bx(vx+120,90,500,mat(col,{roughness:.5}),0,45,0,mm);bx(vx+120,20,300,mat(col,{roughness:.5}),0,120,-120,mm);
 const mat1=new THREE.Group();mm.add(mat1);c.matG=mat1;bx(vx+20,3,320,mat(0x6bbf6b),0,92,0,mat1);const sheet=bx(vx-10,2,300,mat(0xe8e6df),0,95,0,mat1);c.sheetMat=sheet.material;
 const gantry=new THREE.Group();gantry.position.set(0,150,0);mm.add(gantry);c.gantry=gantry;bx(vx+110,18,16,STEEL(),0,0,0,gantry);const head=new THREE.Group();gantry.add(head);c.head=head;bx(44,40,36,mat(0x20242a),0,-18,0,head);cy(3,3,34,STEEL(),0,-45,0,head,8);c.tipOff=52;
 c.cutY0=0;c.beadOrigin=new THREE.Vector3(0,96,0);c.beadParent=mat1;c.partMode='bead';c.cutW=vx;c.cutL=300}
/* --- heat press --- */
function buildPress(c,mc){const mm=c.mm,vx=c.vx,vy=c.vy;c.kin='press';
 bx(vx+80,40,vy+120,mat(0x30353d),0,20,0,mm);bx(vx+20,12,vy+20,mat(0x5a606a,{metalness:.6}),0,46,0,mm);
 const lid=new THREE.Group();lid.position.set(0,60,-(vy/2+50));mm.add(lid);c.lid=lid;
 bx(vx+60,30,vy+70,mat(mc.sub==='auto'?0x2fa6a0:0xe0436a),0,20,(vy/2+50),lid);const plat=bx(vx+10,10,vy+10,mat(0x8a8f96,{metalness:.8}),0,0,vy/2+50,lid);c.platen=plat;c.platenMat=plat.material;
 bx(40,70,40,STEEL(),0,0,0,mm);c.beadParent=mm;c.beadOrigin=new THREE.Vector3(0,52,0);c.partMode='press'}

/* ---------- controller API ---------- */
function installApi(c){
 const mc=c.mc;
 const GM=new THREE.MeshBasicMaterial({color:0x2fd4c0,transparent:true,opacity:.35,depthWrite:false});
 const FM=new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.0,depthWrite:false});
 c.ghosts={};c.fx=[];c.tagSp=null;
 const raf=window.requestAnimationFrame||(f=>setTimeout(f,16));
 const run=(ms,fn,end)=>{const t0=performance.now();(function st(){const k=Math.min(1,(performance.now()-t0)/ms);fn(k);if(k<1)raf(st);else end&&end()})()};
 c.partCenter=pid=>{const p=c.parts[pid];if(!p)return null;try{c.root.updateMatrixWorld(true);const b=new THREE.Box3().setFromObject(p),v=new THREE.Vector3(),s=new THREE.Vector3();b.getCenter(v);b.getSize(s);return{c:[+v.x||0,+v.y||0,+v.z||0],r:+Math.max(s.x,s.y,s.z)||.3}}catch(e){return null}};
 c.preview=ids=>{Object.keys(c.ghosts).forEach(k=>{c.ghosts[k].visible=false});(ids||[]).forEach(id=>{const p=c.parts[id];if(!p||p.visible||!p.parent)return;let g=c.ghosts[id];if(!g){g=p.clone(true);g.traverse(o=>{if(o.isMesh)o.material=GM});p.parent.add(g);c.ghosts[id]=g}g.visible=true})};
 run(1e9,k=>{GM.opacity=.22+.2*Math.sin(performance.now()/260)});
 c.tag=(pid,text)=>{try{if(c.tagSp){c.root.remove(c.tagSp);c.tagSp=null}const f=c.partCenter(pid);if(!f||!text)return;const cv=document.createElement('canvas');cv.width=512;cv.height=88;const x=cv.getContext('2d');x.fillStyle='rgba(10,14,18,.88)';x.fillRect(0,0,512,88);x.strokeStyle='#2fd4c0';x.lineWidth=4;x.strokeRect(2,2,508,84);x.fillStyle='#e8f6f3';x.font='bold 34px sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText(text.length>30?text.slice(0,29)+'…':text,256,46);
  const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(cv),depthTest:false,transparent:true}));sp.scale.set(.56,.096,1);sp.renderOrder=999;const wp=c.root.worldToLocal(new THREE.Vector3(f.c[0],f.c[1]+f.r/2+.1,f.c[2]));sp.position.copy(wp);c.root.add(sp);c.tagSp=sp;setTimeout(()=>{if(c.tagSp===sp){c.root.remove(sp);c.tagSp=null}},9000)}catch(e){}};
 c.flash=pid=>{const p=c.parts[pid];if(!p||!p.visible||!p.parent)return;try{const g=p.clone(true);g.traverse(o=>{if(o.isMesh)o.material=FM});p.parent.add(g);run(900,k=>{FM.opacity=.85*(1-k)*(1-k)},()=>{p.parent.remove(g)})}catch(e){}};
 c.bolts=[];c.bolt=(pid,i,n,ok)=>{try{const f=c.partCenter(pid);if(!f)return;const r=Math.min(.2,f.r*.4),ang=(i/Math.max(n,1))*PI*2+.8;const wp=c.root.worldToLocal(new THREE.Vector3(f.c[0]+Math.cos(ang)*r,f.c[1]+Math.sin(ang)*r*.5,f.c[2]+Math.min(.18,f.r*.3)));const g=new THREE.Group();const m=ok?SIL():mat(0xff8a30,{metalness:.6});const hd=new THREE.Mesh(new THREE.CylinderGeometry(.008,.008,.005,12),m),sh=new THREE.Mesh(new THREE.CylinderGeometry(.003,.003,.02,8),m);sh.position.y=-.012;g.add(hd,sh);g.rotation.x=PI/2;g.position.copy(wp);const z0=wp.z;g.position.z=z0+.06;c.root.add(g);c.bolts.push(g);if(c.bolts.length>14){const o=c.bolts.shift();c.root.remove(o)}run(450,k=>{g.position.z=z0+.06*(1-k);g.rotation.y=k*PI*6})}catch(e){}};
 c.animIn=p=>{const y0=p.position.y;p.position.y=y0+220;run(750,k=>{const e=1-Math.pow(1-k,3);p.position.y=y0+220*(1-e)},()=>{p.position.y=y0;c.flash(p.userData.pid)})};
 c.reveal=pid=>{const p=c.parts[pid];if(!p)return;const g=c.ghosts[pid];if(g)g.visible=false;const was=p.visible;p.visible=true;c.built&&c.built.add(pid);if(!was&&!window.__noanim)c.animIn(p)};
 c.revealAll=()=>{Object.keys(c.parts).forEach(k=>{c.parts[k].visible=true;c.built&&c.built.add(k)});if(c.ghost)c.ghost.visible=true};
 c.hide=pid=>{if(c.parts[pid])c.parts[pid].visible=false};
 c.setBuilt=list=>{Object.keys(c.parts).forEach(k=>{c.parts[k].visible=list.includes(k)})};
 c.spoolColor=hex=>{if(c.spoolMesh)c.spoolMesh.material=mat(new THREE.Color(hex).getHex(),{roughness:.55})};
 /* ---- beads (extruded / cut paths) ---- */
 c.beadMesh=null;
 c.initBeads=(parsed,color,style)=>{
  c.clearBeads();const n=Math.min(parsed.segs.length,90000);if(!n)return;
  const geo=new THREE.BoxGeometry(1,1,1);
  const m=new THREE.MeshStandardMaterial({color:0xffffff,roughness:style==='cut'?.9:.45,metalness:0});
  const im=new THREE.InstancedMesh(geo,m,n);im.count=0;im.castShadow=true;im.frustumCulled=false;
  im.instanceColor=new THREE.InstancedBufferAttribute(new Float32Array(n*3),3);
  c.beadHolder.add(im);c.beadMesh=im;c.beadCap=n;c.beadParsed=parsed;c.beadColor=new THREE.Color(color);c.beadStyle=style||'fdm';c.beadRev=0};
 c.clearBeads=()=>{if(c.beadMesh){c.beadHolder.remove(c.beadMesh);c.beadMesh.geometry.dispose();c.beadMesh=null}c.beadParsed=null};
 const M4=new THREE.Matrix4(),Q=new THREE.Quaternion(),P3=new THREE.Vector3(),S3=new THREE.Vector3(),UP=new THREE.Vector3(0,1,0),COL=new THREE.Color();
 const QC={0:[1,1,1,1],1:[1.05,.9,.95,.9],2:[1.25,.55,1.25,.55],3:[.8,.55,1.5,.35],4:[1.2,.75,.7,1],5:[.85,1,1.3,1.1],6:[1.2,1.1,1,1],9:[.9,.5,.5,1]};
 c.beadEvent=(segIdx,q,tool)=>{
  const im=c.beadMesh;if(!im||segIdx<0||segIdx>=c.beadCap)return;const s=c.beadParsed.segs[segIdx];
  const vx2=c.centered?0:c.vx/2,vy2=c.centered?0:c.vy/2,qq=QC[q]||QC[0];
  let x0=s.x0-vx2,x1=s.x1-vx2,z0=-(s.y0-vy2),z1=-(s.y1-vy2),y=s.z1;
  if(q===9){const j=8;x0+=rnd(-j,j);x1+=rnd(-j,j);z0+=rnd(-j,j);z1+=rnd(-j,j);y=Math.max(.2,y*rnd(.2,1.1))}
  const dx=x1-x0,dz=z1-z0,L=Math.max(.05,Math.hypot(dx,dz)),ang=Math.atan2(-dz,dx);
  let w,h;
  if(c.beadStyle==='fdm'){const lh=c.beadH||.2;w=(c.beadW||.42)*qq[1]*(q===9?.9:1);h=lh*(qq[3])}
  else if(c.beadStyle==='cut'){w=.6;h=.3}else{w=(tool&&tool.d)||3;h=.4}
  Q.setFromAxisAngle(UP,ang);
  if(c.beadStyle==='cnc'){P3.set((x0+x1)/2,-.15,(z0+z1)/2)}else if(c.beadStyle==='cut'){P3.set((x0+x1)/2,.2,(z0+z1)/2)}else P3.set((x0+x1)/2,y-h/2,(z0+z1)/2);
  S3.set(L+w*.3,h,w);M4.compose(P3,Q,S3);im.setMatrixAt(segIdx,M4);
  const base=c.beadColor;
  if(c.beadStyle==='cnc')COL.setRGB(.15,.1,.07);else if(c.beadStyle==='cut')COL.setRGB(.1,.1,.1);
  else{COL.copy(base);if(q===1||q===2||q===4)COL.lerp(new THREE.Color(0xffffff),.25*qq[0]-.2);if(q===3||q===5)COL.multiplyScalar(.8);if(q===6)COL.lerp(new THREE.Color(0xffe9a8),.2);if(q===9)COL.multiplyScalar(.7)}
  im.setColorAt(segIdx,COL);
  if(segIdx+1>im.count)im.count=segIdx+1;
  im.instanceMatrix.needsUpdate=true;im.instanceColor.needsUpdate=true};
 /* ---- 3D part (clip-plane growth) for resin/powder/jet/... ---- */
 c.partPlane=new THREE.Plane(new THREE.Vector3(0,-1,0),100);
 c.clearPart=()=>{if(c.part){c.part.parent.remove(c.part);c.part=null}};
 c.setPart=(modelId,color,scale)=>{c.clearPart();if(!c.beadParent)return;const geo=W.modelGeometry(modelId);if(!geo)return;
  const m=new THREE.MeshStandardMaterial({color:new THREE.Color(color||'#cccccc'),roughness:.5,side:THREE.DoubleSide,clippingPlanes:[c.partPlane],clipShadows:true});
  const mesh=new THREE.Mesh(geo,m);mesh.castShadow=true;mesh.position.copy(c.beadOrigin||new THREE.Vector3());
  const inner=new THREE.Group();inner.add(mesh);c.beadParent.add(inner);inner.position.copy(c.beadOrigin||new THREE.Vector3());mesh.position.set(0,0,0);c.part=inner;c.partMesh=mesh;c.partH=LS.MODELS[modelId].h};
 c.setPartProgress=p=>{if(!c.part)return;const wp=new THREE.Vector3();c.part.getWorldPosition(wp);c.partPlane.constant=wp.y+Math.max(0,p)*c.partH*c.sc*1.0001+.0001;
  // plane must be in world units: part height (mm) * machine scale
 };
 /* ---- sync with simulator ---- */
 c.sync=(sim,rdt,t)=>{
  const p=sim.cur,vx2=c.centered?0:c.vx/2,vy2=c.centered?0:c.vy/2;
  if(c.kin==='bedY'){c.carriage.position.x=p.x-vx2;c.bed.position.z=(p.y-vy2)+(c.nozzleZ||0);c.gantry.position.y=c.bedTop+p.z+c.tipOff+(c.ender?sim.gap0(p.x,p.y)*0:0);if(c.tipZ)c.carriage.position.z=0}
  else if(c.kin==='bedZ'){c.head.position.x=p.x-vx2;c.head.position.z=-(p.y-vy2);c.bed.position.y=(c.headY-c.bedTop0)-p.z}
  else if(c.kin==='gantry'||c.kin==='cnc'){c.head.position.x=p.x-vx2;c.head.position.z=-(p.y-vy2);c.head.position.y=(c.tableTop||60)+p.z+(c.tipOff||100);if(c.gantry&&c.kin==='cnc'){c.gantry.position.z=-(p.y-vy2);c.head.position.z=0}}
  else if(c.kin==='jet'){c.head.position.x=p.x-vx2;c.head.position.z=-(p.y-vy2)}
  else if(c.kin==='cutter'){c.head.position.x=p.x;c.head.position.z=-p.y}
  // heat glows
  if(c.hotMat&&c.hotMat.emissive){const h=clamp((sim.hot-60)/200,0,1)*(sim.kind==='fdm'?1:0);c.hotMat.emissive.setRGB(.9*h,.25*h,.03*h)}
  if(c.bedMat&&c.bedMat.emissive&&sim.kind==='fdm'){const b=clamp((sim.bed-35)/70,0,1);c.bedMat.emissive.setRGB(.35*b,.06*b,.01*b)}
  if(c.spoolMesh&&sim.busy()&&sim.job&&sim.hotTarget>0)c.spoolMesh.rotation.x-=rdt*(sim.op&&sim.op.ext?1.2:0);
 };
 /* layer-process visuals: layer index L of N */
 c.layerVis=(sim,L,N,active,t)=>{
  const fr=N?clamp(L/N,0,1):0;
  if(c.kin==='resin'){c.plate.position.y=c.plateTop0+ (active?(sim.pos.z%14)*.9:0)+(sim.pos.z>50?150:0)*0;c.uv.intensity=sim.spindle?1.4:0;c.resinMat.emissive&&c.resinMat.emissive.setRGB(sim.spindle?.3:0,sim.spindle?.1:0,sim.spindle?.5:0)}
  if(c.partH&&c.part)c.setPartProgress(fr);
  if(c.kin==='powder'){c.platform.position.y=c.platTop0-fr*c.partH*.9;const on=sim.spindle&&active;c.beam.visible=on;c.spot.intensity=on?1.2:0;if(on){const a=t*7;const bx2=Math.sin(a)*c.vx*.2,bz=Math.cos(a*1.3)*c.vy*.2;c.beam.position.set(bx2,c.platform.position.y+130,bz);c.spot.position.set(bx2,c.platform.position.y+20,bz)}}
  if(c.kin==='jet'){c.platform.position.y=c.platTop0-fr*c.partH*.9;c.head.position.x=Math.sin(t*3)*c.vx*.35;c.head.position.z=Math.cos(t*.7)*c.vy*.3;c.uv.intensity=active?1:0}
  if(c.kin==='press'&&c.lid){c.lid.rotation.x=active&&sim.spindle?0:-1.1}
 };
}
/* model -> THREE geometry (mm units, y up) */
W.modelGeometry=function(id){
 const m=LS.MODELS[id];if(!m)return null;let geo;
 const polysToShapes=polys=>{const outs=polys.filter(p=>LS.geo.area(p)>0),holes=polys.filter(p=>LS.geo.area(p)<0);return outs.map(o=>{const s=new THREE.Shape(o.map(q=>new THREE.Vector2(q[0],q[1])));holes.forEach(h=>{if(LS.geo.inside(h[0],o))s.holes.push(new THREE.Path(h.map(q=>new THREE.Vector2(q[0],q[1]))))});return s})};
 if(m.type==='ext'){const shapes=polysToShapes(m.polys());geo=new THREE.ExtrudeGeometry(shapes,{depth:m.h,bevelEnabled:false});geo.rotateX(-PI/2)}
 else if(m.type==='rev'){const pts=[];const steps=40;for(let i=0;i<=steps;i++){const z=i/steps*m.h;pts.push(new THREE.Vector2(Math.max(.05,m.r(z)),z))}
  if(m.wall){for(let i=steps;i>=0;i--){const z=i/steps*m.h;pts.push(new THREE.Vector2(Math.max(.05,m.r(z)-m.wall),z))}}else pts.push(new THREE.Vector2(.05,m.h));
  geo=new THREE.LatheGeometry(pts,56)}
 else if(m.type==='tor'){geo=new THREE.TorusGeometry(m.R,m.rr,20,64);geo.rotateX(PI/2);geo.translate(0,m.rr,0)}
 else if(m.type==='mesh'){geo=new THREE.BufferGeometry();const t=m.tris,n=t.length/3,pos=new Float32Array(t.length);for(let i=0;i<n;i++){pos[i*3]=t[i*3];pos[i*3+1]=t[i*3+2];pos[i*3+2]=-t[i*3+1]}geo.setAttribute('position',new THREE.BufferAttribute(pos,3));geo.computeVertexNormals()}
 return geo};

/* ---------- FARM RACKS ---------- */
let farmRoot=null,farmMats=[];
W.clearFarm=function(){if(farmRoot){scene.remove(farmRoot);farmRoot.traverse(o=>{const i=PICK.indexOf(o);if(i>=0)PICK.splice(i,1)})}farmRoot=null;farmMats=[]};
W.setFarm=function(cfg,mcs){
 W.clearFarm();const root=new THREE.Group();farmRoot=root;scene.add(root);
 const rows=cfg.rows,cols=cfg.cols,TH=.84,TW=10.2,cw=TW/cols,zb=-4.55;
 const frame=mat(cfg.frame||0x2c323b,{metalness:.5}),plank=mat(cfg.plank||0x3a424d,{metalness:.4});
 for(let k=0;k<=cols;k+=Math.max(1,Math.round(cols/4)))bx(.07,rows*TH+.25,.6,frame,-TW/2+k*cw,(rows*TH+.25)/2,zb,root);
 for(let r=0;r<rows;r++){bx(TW,.05,.62,plank,0,.05+r*TH,zb,root);if(cfg.led){const l=new THREE.MeshBasicMaterial({color:cfg.led});bx(TW,.018,.02,l,0,.02+r*TH,zb+.31,root,false)}}
 bx(TW,.04,.62,plank,0,rows*TH+.14,zb,root);
 mcs.forEach((mc,i)=>{const r=Math.floor(i/cols),c=i%cols,x=-TW/2+cw*(c+.5),y=.075+r*TH;
  const g=new THREE.Group();g.position.set(x,y,zb);root.add(g);
  const fit=Math.min(cw*.86,.62),eng=mc.eng,tall=Math.min(.72,.3+Math.cbrt(mc.vol[2]/200)*.16);
  const acc=cfg.accent;
  if(eng==='fdm'){
   const w=fit,d=.44;bx(w,.05,d,mat(0x1a1d22),0,.025,0,g);
   if(mc.enc){bx(w,tall,.03,mat(0x20242b),0,.05+tall/2,-d/2+.015,g);bx(w,tall,.03,GLASS(),0,.05+tall/2,d/2,g,false);bx(.03,tall,d,mat(0x20242b),-w/2+.015,.05+tall/2,0,g);bx(.03,tall,d,mat(0x20242b),w/2-.015,.05+tall/2,0,g);bx(w,.03,d,mat(0x20242b),0,.05+tall,0,g);bx(w*.5,.14,d*.5,mat(0x2a2f37),0,.12,0,g)}
   else{[-1,1].forEach(s=>bx(.035,tall,.035,mat(0x2a2f37),s*(w/2-.03),.05+tall/2,-d/2+.04,g));bx(w,.03,.04,mat(acc),0,.05+tall*.8,-d/2+.06,g);bx(w*.5,.03,d*.6,mat(0x303640),0,.1,.02,g);bx(.07,.07,.06,mat(0x20242b),0,.05+tall*.8-.05,-d/2+.1,g)}
   if(i%3!==1)cy(.07,.07,.04,mat([0x3bbf6b,0xe03b3b,0x3b7be0,0xeeeeee,0xf28a30][i%5]),w/2+.0,.05+tall*.55,-d/2+.02,g,18,'z');
   if(mc.ams)bx(.12,.16,.16,mat(0x2a2f37),w/2-.07,.05+tall+.08,0,g)}
  else if(eng==='resin'){const w=fit*.85,d=.34,hh=.38;bx(w,hh,d,mat(0x2b3038),0,hh/2,0,g);bx(w*.92,.28,d*.8,mat(cfg.resinLid||0xff7a1a,{transparent:true,opacity:.45,roughness:.2}),0,hh+.14,.01,g,false);bx(w*.5,.05,.02,new THREE.MeshBasicMaterial({color:acc}),0,.12,d/2+.005,g,false)}
  else{const w=fit,hh=.58;bx(w,hh,.5,mat(0xdfe3e8,{metalness:.3}),0,hh/2,0,g);bx(w*.55,hh*.4,.02,mat(0x9ad0e8,{transparent:true,opacity:.4}),0,hh*.62,.26,g,false)}
  const lm=new THREE.MeshBasicMaterial({color:0x555d6a});const led=new THREE.Mesh(new THREE.SphereGeometry(.018,10,8),lm);led.position.set(-fit/2+.05,.07,.25);g.add(led);farmMats[i]=lm;
  g.userData.entry={type:'unit',idx:i,label:'Unit '+(i+1)+': '+mc.name};PICK.push(g)});
 return root};
W.snapView=function(cvs,p,l){const w=cvs.width,h=cvs.height,pr=renderer.getPixelRatio(),src=renderer.domElement;
 if(src.width<w*pr||src.height<h*pr)return;
 const op=camera.position.clone(),orot=camera.rotation.clone();
 camera.clearViewOffset();camera.aspect=w/h;camera.position.set(p[0],p[1],p[2]);camera.lookAt(l[0],l[1],l[2]);camera.updateProjectionMatrix();
 renderer.setScissorTest(true);renderer.setViewport(0,0,w,h);renderer.setScissor(0,0,w,h);renderer.render(scene,camera);renderer.setScissorTest(false);renderer.setViewport(0,0,innerWidth,innerHeight);
 cvs.getContext('2d').drawImage(src,0,src.height-h*pr,w*pr,h*pr,0,0,w,h);
 camera.position.copy(op);camera.rotation.copy(orot);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();W._fit=''};
W.farmLights=function(cols){cols.forEach((c,i)=>{if(farmMats[i])farmMats[i].color.setHex(c)})};
W.render=function(){W.fit();renderer.render(scene,camera)};
W.frameMachineTargets=function(){return CTL};
})(window);
