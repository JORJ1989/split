// farm.js — the "panned out" print farm: 4 room layouts, miniature printers, picking and live status visuals.
import * as THREE from './three.module.min.js';

export const CONFIGS=[
 {id:'wall',name:'Workshop Wall',blurb:'Two long shelves in a bright shop floor',count:24,rows:2,cols:12},
 {id:'rack',name:'Compact Rack',blurb:'Three-tier steel rack, tidy and dense',count:18,rows:3,cols:6},
 {id:'mega',name:'Mega Farm',blurb:'Warehouse aisle with racks on both sides',count:64,rows:4,cols:8},
 {id:'shelf',name:'Showcase Shelf',blurb:'Backlit display frame, nine machines',count:9,rows:3,cols:3}];

const W=1,H=1,D=.9,PITCH=1.3;
const cache=new Map();
const mat=(c,r=.6,m=.1,extra)=>{const k=c+'|'+r+'|'+m+(extra?JSON.stringify(extra):'');let x=cache.get(k);if(!x){x=new THREE.MeshStandardMaterial({color:c,roughness:r,metalness:m,...extra});cache.set(k,x)}return x};
const basic=c=>{const k='b'+c;let x=cache.get(k);if(!x){x=new THREE.MeshBasicMaterial({color:c});cache.set(k,x)}return x};
function boxes(list){const pos=[],nor=[];for(const [w,h,d,x,y,z] of list){const g=new THREE.BoxGeometry(w,h,d);g.translate(x,y,z);const p=g.attributes.position,n=g.attributes.normal;const idx=g.index?[...g.index.array]:[...Array(p.count).keys()];for(const i of idx){pos.push(p.getX(i),p.getY(i),p.getZ(i));nor.push(n.getX(i),n.getY(i),n.getZ(i))}}
 const out=new THREE.BufferGeometry();out.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));out.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3));return out}
function add(parent,w,h,d,color,x,y,z,opts={}){const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),opts.mat||mat(color,opts.r??.7,opts.m??.1));m.position.set(x,y,z);parent.add(m);return m}
function tex(w,h,draw){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t}

/* ---- shared mini-printer geometry ---- */
let G=null;
function shared(){
 if(G)return G;
 const f=.06;
 G={
  frame:boxes([[W,.08,D,0,.04,0],[W,.06,D,0,H-.03,0],[f,H-.1,f,-W/2+f/2,H/2,D/2-f/2],[f,H-.1,f,W/2-f/2,H/2,D/2-f/2],[f,H-.1,f,-W/2+f/2,H/2,-D/2+f/2],[f,H-.1,f,W/2-f/2,H/2,-D/2+f/2],[W-.1,.9,.03,0,H/2,-D/2+.015],[.74,.04,.62,0,.23,.02]]),
  detail:boxes([[.22,.1,.02,.26,.09,D/2+.002]]),
  glass:new THREE.BoxGeometry(W,H,D).translate(0,H/2,0),
  light:new THREE.BoxGeometry(.84,.66,.02),
  print:new THREE.BoxGeometry(.34,1,.34).translate(0,.5,0),
  bar:new THREE.BoxGeometry(.86,.035,.05),
  head:new THREE.BoxGeometry(.13,.12,.12),
  spool:new THREE.CylinderGeometry(.15,.15,.1,18).rotateX(Math.PI/2),
  edge:new THREE.EdgesGeometry(new THREE.BoxGeometry(W+.12,H+.1,D+.12)).translate(0,H/2,0)
 };
 return G;
}
const frameMat=()=>mat('#2b3436',.45,.55),glassMat=()=>new THREE.MeshStandardMaterial({color:'#9cc6d0',roughness:.1,metalness:0,transparent:true,opacity:.1,depthWrite:false});

function mini(i,slot,theme){
 const S=shared(),g=new THREE.Group();g.position.copy(slot.pos);g.rotation.y=slot.rotY||0;
 g.add(new THREE.Mesh(S.frame,frameMat()));g.add(new THREE.Mesh(S.detail,basic('#bbd87a')));
 const glass=new THREE.Mesh(S.glass,glassMat());glass.userData.i=i;g.add(glass);
 const lightMat=new THREE.MeshBasicMaterial({color:theme.ready,transparent:true,opacity:.5}),light=new THREE.Mesh(S.light,lightMat);light.position.set(0,.5,-D/2+.04);g.add(light);
 const printMat=new THREE.MeshStandardMaterial({color:'#2878dd',roughness:.4}),print=new THREE.Mesh(S.print,printMat);print.position.set(0,.25,.02);print.visible=false;g.add(print);
 const gantry=new THREE.Group();gantry.add(new THREE.Mesh(S.bar,mat('#9aa5a2',.3,.7)));const head=new THREE.Mesh(S.head,mat('#e0a35c',.4,.3));head.position.y=-.07;gantry.add(head);gantry.position.set(0,.85,.02);g.add(gantry);
 const spoolMat=new THREE.MeshStandardMaterial({color:'#2878dd',roughness:.4}),spool=new THREE.Mesh(S.spool,spoolMat);spool.position.set(-W/2-.13,.66,0);g.add(spool);
 return{g,glass,lightMat,printMat,print,gantry,head,spool,spoolMat,st:'',col:''};
}

/* ---- environments ---- */
function rack(parent,{cols,rows,x0=0,z=0,rotY=0,pitchY=1.4,base=.5,board='#b99c72',steel='#30373a',depth=1.2}){
 const g=new THREE.Group();g.position.set(x0,0,z);g.rotation.y=rotY;parent.add(g);const w=cols*PITCH+.2;
 for(let r=0;r<rows;r++)add(g,w,.07,depth,board,0,base+r*pitchY-.035,0,{r:.8,m:0});
 const posts=Math.max(2,Math.floor(cols/4)+1),h=base+rows*pitchY;
 for(let k=0;k<posts;k++){const x=-w/2+.05+k*(w-.1)/(posts-1);add(g,.07,h,.07,steel,x,h/2,-depth/2+.04,{m:.6});add(g,.07,h,.07,steel,x,h/2,depth/2-.04,{m:.6})}
 return g}
function slotsGrid({cols,rows,x0=0,z=0,rotY=0,pitchY=1.4,base=.5}){const out=[],c=Math.cos(rotY),s=Math.sin(rotY);
 for(let r=0;r<rows;r++)for(let k=0;k<cols;k++){const lx=(k-(cols-1)/2)*PITCH;out.push({pos:new THREE.Vector3(x0+lx*c,base+r*pitchY,z-lx*s),rotY})}return out}

const ENV={
 wall(){const g=new THREE.Group(),cols=12,rows=2;
  const floor=add(g,60,.1,30,'#8d8f8a',0,-.05,6,{r:.95,m:0});void floor;
  add(g,40,7,.2,'#e6dcc9',0,3.4,-1.5,{r:.95,m:0});
  for(const x of [-9,-3,3,9]){add(g,2.2,2.6,.06,'#fbfbf7',x,4.1,-1.38,{mat:basic('#f1f6f4')});add(g,2.3,.08,.1,'#d8cdb7',x,2.78,-1.35)}
  const clock=new THREE.Mesh(new THREE.CylinderGeometry(.45,.45,.06,32).rotateX(Math.PI/2),mat('#eeeeea',.5,.1));clock.position.set(0,5.2,-1.35);g.add(clock);
  rack(g,{cols,rows,z:-.55,base:.55});
  add(g,5,.12,2,'#c9ac7c',-14,1.1,3,{r:.8,m:0});for(const dx of [-2.2,2.2])for(const dz of [-.8,.8])add(g,.1,1.1,.1,'#222a2c',-14+dx,.55,3+dz,{m:.5});
  return{group:g,slots:slotsGrid({cols,rows,z:-.55,base:.55}),theme:{ready:'#7ccfc4',busy:'#ff9d50'},bg:'#cfd6d2',fog:['#cfd6d2',28,60],
   cam:{theta:.28,phi:1.3,radius:17,target:[0,1.7,-.4],minR:4,maxR:40},sun:1.2}},
 rack(){const g=new THREE.Group(),cols=6,rows=3;
  const parquet=tex(256,256,(c,w,h)=>{for(let y=0;y<8;y++)for(let x=0;x<8;x++){c.fillStyle=(x+y)%2?'#c7b085':'#d6c196';c.fillRect(x*w/8,y*h/8,w/8,h/8);c.strokeStyle='#a99468';c.lineWidth=2;c.strokeRect(x*w/8,y*h/8,w/8,h/8);c.beginPath();for(let k=1;k<4;k++){c.moveTo(x*w/8,y*h/8+k*h/32);c.lineTo((x+1)*w/8,y*h/8+k*h/32)}c.stroke()}});
  parquet.wrapS=parquet.wrapT=THREE.RepeatWrapping;parquet.repeat.set(10,8);
  add(g,30,.1,24,'#ffffff',0,-.05,6,{mat:new THREE.MeshStandardMaterial({map:parquet,roughness:.7})});
  add(g,30,8,.2,'#4a443d',0,3.9,-1.5,{r:.9,m:0});
  rack(g,{cols,rows,z:-.6,base:.5,board:'#c49a62',steel:'#1d2325'});
  add(g,14,.07,.7,'#24292b',0,4.2,-1.3,{m:.4});
  return{group:g,slots:slotsGrid({cols,rows,z:-.6,base:.5}),theme:{ready:'#6fd0a0',busy:'#ffb25a'},bg:'#3a3834',fog:['#3a3834',20,46],
   cam:{theta:.22,phi:1.3,radius:12,target:[0,2.1,-.4],minR:4,maxR:30},sun:1.1}},
 mega(){const g=new THREE.Group(),cols=8,rows=4,X=3;
  const conc=tex(256,256,(c,w,h)=>{c.fillStyle='#74777a';c.fillRect(0,0,w,h);for(let i=0;i<500;i++){c.fillStyle=`rgba(${60+Math.random()*60|0},${60+Math.random()*60|0},${64+Math.random()*60|0},.18)`;c.fillRect(Math.random()*w,Math.random()*h,3,3)}});
  conc.wrapS=conc.wrapT=THREE.RepeatWrapping;conc.repeat.set(6,6);
  add(g,40,.1,60,'#ffffff',0,-.05,-2,{mat:new THREE.MeshStandardMaterial({map:conc,roughness:.9})});
  for(const x of [-1.5,1.5])add(g,.12,.02,22,'#e8c83a',x,.01,0,{mat:basic('#e8c83a')});
  add(g,24,10,.3,'#2a3238',0,5,-9,{r:.9,m:.1});
  const signTex=tex(1024,256,(c,w,h)=>{c.fillStyle='#26418a';c.fillRect(0,0,w,h);c.strokeStyle='#8fb0ff';c.lineWidth=8;c.strokeRect(8,8,w-16,h-16);c.fillStyle='#fff';c.textAlign='center';c.font='bold 74px sans-serif';c.fillText('MASSIVE 3D PRINT FARM',w/2,118);c.font='600 40px sans-serif';c.fillStyle='#c8d8ff';c.fillText('PRINT LAB · FLOOR 1',w/2,190)});
  const sign=new THREE.Mesh(new THREE.BoxGeometry(8,2,.1),new THREE.MeshBasicMaterial({map:signTex}));sign.position.set(0,5.6,-8.8);g.add(sign);
  for(const s of [-1,1]){rack(g,{cols,rows,x0:s*X,rotY:s>0?-Math.PI/2:Math.PI/2,pitchY:1.45,base:.5,board:'#c9d3dc',steel:'#2c4a86',depth:1.2})}
  for(let i=-3;i<=3;i++)add(g,5,.08,.3,'#ffffff',0,9,i*3,{mat:basic('#eaf2ff')});
  return{group:g,slots:[...slotsGrid({cols,rows,x0:-X,rotY:Math.PI/2,pitchY:1.45,base:.5}),...slotsGrid({cols,rows,x0:X,rotY:-Math.PI/2,pitchY:1.45,base:.5})].slice(0,64),theme:{ready:'#4aa8ff',busy:'#ff9d50'},bg:'#1c2430',fog:['#1c2430',16,42],
   cam:{theta:0,phi:1.36,radius:15,target:[0,2.6,-1.5],minR:4,maxR:34},sun:.8}},
 shelf(){const g=new THREE.Group(),cols=3,rows=3;
  add(g,40,.1,30,'#17181a',0,-.05,4,{r:.9,m:0});add(g,30,9,.2,'#111214',0,4.4,-1.2,{r:.95,m:0});
  rack(g,{cols,rows,z:-.3,base:.4,pitchY:1.55,board:'#26292b',steel:'#0c0d0e'});
  const orange=basic('#ff7a2e');for(let r=0;r<rows;r++)add(g,cols*PITCH+.1,.04,.05,'#ff7a2e',0,.4+r*1.55+1.38,.05,{mat:orange});
  for(const y of [1.1,2.65]){const l=new THREE.PointLight('#ff8a3a',9,7,2);l.position.set(0,y,.6);g.add(l)}
  return{group:g,slots:slotsGrid({cols,rows,z:-.3,base:.4,pitchY:1.55}),theme:{ready:'#ff8a3a',busy:'#ffd24a'},bg:'#0d0e10',fog:['#0d0e10',14,34],
   cam:{theta:.2,phi:1.35,radius:9.5,target:[0,2.1,-.3],minR:3.5,maxR:22},sun:.35}}
};

export function createFarm(scene){
 const root=new THREE.Group();root.visible=false;scene.add(root);
 let env=null,minis=[],cfg=null,sel=-1,hov=-1;
 const selEdge=new THREE.LineSegments(shared().edge,new THREE.LineBasicMaterial({color:0xbbd87a})),hovEdge=new THREE.LineSegments(shared().edge,new THREE.LineBasicMaterial({color:0xffffff}));
 selEdge.visible=hovEdge.visible=false;root.add(selEdge,hovEdge);
 function clear(){if(env){root.remove(env.group);env=null}for(const m of minis){root.remove(m.g);m.lightMat.dispose();m.printMat.dispose();m.spoolMat.dispose()}minis=[];sel=hov=-1;selEdge.visible=hovEdge.visible=false}
 function build(id,count){
  clear();cfg=CONFIGS.find(c=>c.id===id)||CONFIGS[0];env=ENV[cfg.id]();root.add(env.group);
  const n=Math.min(count||cfg.count,env.slots.length);
  for(let i=0;i<n;i++){const m=mini(i,env.slots[i],env.theme);root.add(m.g);minis.push(m)}
  return{cfg,env,count:n};
 }
 function setSelected(i){sel=i;const m=minis[i];selEdge.visible=!!m;if(m){selEdge.position.copy(m.g.position);selEdge.rotation.y=m.g.rotation.y}}
 function setHover(i){if(i===hov)return;hov=i;const m=minis[i];hovEdge.visible=!!m&&i!==sel;if(m){hovEdge.position.copy(m.g.position);hovEdge.rotation.y=m.g.rotation.y}}
 function pick(raycaster){const hit=raycaster.intersectObjects(minis.map(m=>m.glass),false)[0];return hit?hit.object.userData.i:-1}
 function update(machines,t){
  if(!root.visible)return;const th=env.theme;
  for(let i=0;i<minis.length;i++){const m=machines[i],v=minis[i];if(!m)continue;
   const st=m.state,p=m.progress||0;
   if(v.st!==st){v.st=st;v.lightMat.color.set(st==='printing'?th.busy:st==='paused'?'#ffd24a':st==='complete'?'#bbd87a':th.ready)}
   v.lightMat.opacity=st==='printing'?.62+.3*Math.sin(t*3+i):st==='complete'?.95:st==='paused'?.8:.42;
   if(v.col!==m.color){v.col=m.color;v.printMat.color.set(m.color);v.spoolMat.color.set(m.color)}
   const show=st!=='ready',h=show?Math.max(.03,p*.52):0;v.print.visible=show;v.print.scale.y=Math.max(.001,h);
   const printing=st==='printing';v.gantry.position.y=show?.3+h+.1:.85;v.head.position.x=printing?Math.sin(t*2.6+i*1.7)*.26:0;
   v.spool.scale.setScalar(.65+.35*Math.min(1,(m.spoolLeft||0)/250));
  }
 }
 return{root,build,clear,setSelected,setHover,pick,update,get cfg(){return cfg},get env(){return env},get count(){return minis.length},slotPos:i=>minis[i]?.g.position,slotRot:i=>minis[i]?.g.rotation.y||0,
  setVisible:v=>{root.visible=v}};
}
