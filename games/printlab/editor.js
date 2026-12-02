// editor.js — PRINT STUDIO: in-game model editor + slicer (pick machine, edit models, slice, save G-code, send to printer)
import * as THREE from './three.module.min.js';
import {MACHINES,findMachine,effectiveMachine,CHASSIS} from './machines.js';
import {LIBRARY,buildLibraryGeometry} from './models.js';
import {parseSTL} from './stl.js';
import {sliceModel,fmtDuration,TYPE_COLORS,TYPE_NAMES,DEFAULT_SETTINGS} from './slicer.js';
import {saveSd,downloadText,safeName} from './sdcard.js';

const LS=(k,d)=>{try{const v=localStorage.getItem(k);return v?JSON.parse(v):d}catch{return d}};
const LSset=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch{}};
const clamp=THREE.MathUtils.clamp,deg=THREE.MathUtils.radToDeg,rad=THREE.MathUtils.degToRad;
const hex=c=>'#'+TYPE_COLORS[c].map(v=>Math.round(v*255).toString(16).padStart(2,'0')).join('');

const TEMPLATE=`
<header class="st-top">
 <div class="st-title"><span class="st-logo">▣</span><b>PRINT STUDIO</b></div>
 <button class="st-machine" id="st-machine" title="Change machine"><span class="st-mname"></span><small class="st-mdims"></small><i>▾</i></button>
 <nav class="st-tabs"><button data-tab="prepare" class="on">PREPARE</button><button data-tab="preview">PREVIEW</button></nav>
 <div class="st-spacer"></div>
 <button class="st-btn" id="st-add">＋ ADD MODEL</button>
 <button class="st-btn" id="st-slice">SLICE</button>
 <button class="st-btn" id="st-save">⇩ SAVE G-CODE</button>
 <button class="st-btn st-primary" id="st-send">▶ SEND TO PRINTER</button>
 <button class="st-x" id="st-close" aria-label="Close Print Studio">✕</button>
</header>
<div class="st-body">
 <div class="st-tools" id="st-tools">
  <button data-tool="move" class="on" title="Move (M) — drag a model on the plate"><b>✥</b><span>MOVE</span></button>
  <button data-tool="rotate" title="Rotate (R) — drag a ring"><b>⟳</b><span>ROTATE</span></button>
  <button data-tool="scale" title="Scale (S) — drag a corner handle"><b>⤢</b><span>SCALE</span></button>
  <i></i>
  <button data-act="flat" title="Lay flat (L) — put the largest flat face on the plate"><b>▭</b><span>LAY FLAT</span></button>
  <button data-act="mirx" title="Mirror left/right"><b>⇋</b><span>MIRROR X</span></button>
  <button data-act="miry" title="Mirror front/back"><b>⇅</b><span>MIRROR Y</span></button>
  <i></i>
  <button data-act="arrange" title="Arrange all (A)"><b>▦</b><span>ARRANGE</span></button>
  <button data-act="dup" title="Duplicate (D)"><b>⧉</b><span>COPY</span></button>
  <button data-act="del" title="Delete (Del)"><b>✕</b><span>DELETE</span></button>
  <i></i>
  <button data-act="undo" title="Undo (Ctrl+Z)"><b>↶</b><span>UNDO</span></button>
  <button data-act="redo" title="Redo (Ctrl+Shift+Z)"><b>↷</b><span>REDO</span></button>
 </div>
 <div class="st-view" id="st-view">
  <canvas id="st-canvas"></canvas>
  <div class="st-views"><button data-view="iso">ISO</button><button data-view="top">TOP</button><button data-view="front">FRONT</button><button data-view="left">LEFT</button></div>
  <div class="st-empty" id="st-empty"><b>Your build plate is empty</b><span>Add a model from the library or import an STL file.<br>You can also drop an .stl file here.</span><div><button class="st-btn st-primary" data-open="add">＋ ADD MODEL</button></div></div>
  <div class="st-warn" id="st-warn"></div>
  <div class="st-progress" id="st-progress" hidden><div class="st-bar"><i></i></div><span></span><button class="st-btn" id="st-cancel">CANCEL</button></div>
  <div class="st-layer" id="st-layer" hidden>
   <div class="st-legend" id="st-legend"></div>
   <div class="st-layerrow"><button id="st-lprev" aria-label="Previous layer">‹</button><input type="range" id="st-lslider" min="1" max="1" value="1"><button id="st-lnext" aria-label="Next layer">›</button><output id="st-lout"></output></div>
  </div>
  <div class="st-stale" id="st-stale" hidden>Preview is out of date — press SLICE</div>
  <div class="st-hint">LEFT-DRAG ORBIT · RIGHT-DRAG PAN · SCROLL ZOOM</div>
 </div>
 <aside class="st-panel">
  <section><h3>PLATE <em id="st-count"></em></h3><div class="st-list" id="st-list"></div></section>
  <section id="st-objsec"><h3>MODEL</h3>
   <div class="st-grid"><label>Position</label><div><input id="st-px" type="number" step="1"><input id="st-py" type="number" step="1"></div>
    <label>Rotate °</label><div><input id="st-rx" type="number" step="5"><input id="st-ry" type="number" step="5"><input id="st-rz" type="number" step="5"></div>
    <label>Size mm</label><div><input id="st-sx" type="number" step="1" min="1"><input id="st-sy" type="number" step="1" min="1"><input id="st-sz" type="number" step="1" min="1"></div>
    <label>Scale %</label><div><input id="st-pct" type="number" step="5" min="1"><label class="st-chk"><input type="checkbox" id="st-lock" checked> lock</label></div></div>
   <p class="st-dims" id="st-dims"></p></section>
  <section><h3>PRINT SETTINGS</h3>
   <div class="st-set"><label>Layer height</label><select data-set="layerHeight"><option value="0.12">0.12 · fine</option><option value="0.16">0.16 · detailed</option><option value="0.2" selected>0.20 · standard</option><option value="0.24">0.24 · quick</option><option value="0.28">0.28 · draft</option></select></div>
   <div class="st-set"><label>Walls</label><input data-set="walls" type="number" min="1" max="6" step="1"></div>
   <div class="st-set"><label>Top / bottom layers</label><div><input data-set="topLayers" type="number" min="0" max="12" step="1"><input data-set="bottomLayers" type="number" min="0" max="12" step="1"></div></div>
   <div class="st-set"><label>Infill <output data-out="infill"></output></label><input data-set="infill" type="range" min="0" max="100" step="5"></div>
   <div class="st-set"><label>Print speed <output data-out="printSpeed"></output></label><input data-set="printSpeed" type="range" min="20" max="300" step="5"></div>
   <div class="st-set"><label>Nozzle / bed °C</label><div><input data-set="nozzleTemp" type="number" min="150" max="300" step="5"><input data-set="bedTemp" type="number" min="0" max="120" step="5"></div></div>
   <div class="st-set"><label>Prime line</label><label class="st-chk"><input data-set="prime" type="checkbox"> purge a line before printing</label></div>
  </section>
  <section class="st-stats" id="st-stats"></section>
 </aside>
</div>
<div class="st-modal" id="st-mmachine" hidden><div class="st-card st-wide"><h2>Select your machine</h2><p>The build plate and speeds follow the printer you pick, just like a real slicer. Models are always checked against what fits in Workshop 01.</p><div class="st-machines" id="st-mgrid"></div><div class="st-card-foot"><button class="st-btn" data-close="mmachine">CLOSE</button></div></div></div>
<div class="st-modal" id="st-madd" hidden><div class="st-card"><h2>Add a model</h2>
 <div id="st-lib"></div>
 <div class="st-import"><button class="st-btn st-primary" id="st-import">⇪ IMPORT STL FILE…</button><input type="file" id="st-file" accept=".stl,model/stl,application/sla" hidden><span>Binary or ASCII STL. Z is treated as up.</span></div>
 <div class="st-card-foot"><button class="st-btn" data-close="madd">CLOSE</button></div></div></div>`;

export function createStudio(hooks){
 let root,canvas,renderer,scene,camera,view,raf=0,isOpen=false,inited=false,color='#4f8fe0';
 const $=s=>root.querySelector(s),$$=s=>[...root.querySelectorAll(s)];
 let machine=effectiveMachine(findMachine(LS('printlab.studio.machine','k1')));
 const settings={...DEFAULT_SETTINGS,printSpeed:machine.speed,nozzleTemp:machine.nozzleTemp,bedTemp:machine.bedTemp,...LS('printlab.studio.settings',{})};
 const objects=[];let selected=null,tool='move',tab='prepare',uid=0,stale=true,result=null,slicing=null,ctl=null;
 const undo=[],redo=[];
 const cam={theta:.55,phi:1,radius:420,target:new THREE.Vector3(0,30,0)};
 const raycaster=new THREE.Raycaster(),ndc=new THREE.Vector2(),pointers=new Map();
 let bedGroup,gizmo,previewLines=null,drag=null,pinch=null;

 /* ---------- setup ---------- */
 function init(){
  root=document.createElement('div');root.className='studio';root.id='studio';root.hidden=true;root.innerHTML=TEMPLATE;document.body.append(root);
  canvas=$('#st-canvas');view=$('#st-view');
  renderer=new THREE.WebGLRenderer({canvas,antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio||1,2));
  scene=new THREE.Scene();scene.background=new THREE.Color('#131b1d');
  camera=new THREE.PerspectiveCamera(35,1,1,6000);
  scene.add(new THREE.HemisphereLight(0xffffff,0x39484a,1.7));
  const key=new THREE.DirectionalLight(0xffffff,2.3);key.position.set(180,320,240);scene.add(key);
  const fill=new THREE.DirectionalLight(0xbfd6ff,.8);fill.position.set(-200,120,-160);scene.add(fill);
  bedGroup=new THREE.Group();scene.add(bedGroup);
  gizmo=new THREE.Group();gizmo.visible=false;scene.add(gizmo);
  buildBed();buildMachineGrid();buildLibrary();bindUI();syncSettings();
  new ResizeObserver(fit).observe(view);fit();
  inited=true;
 }
 function fit(){if(!view)return;const w=view.clientWidth,h=view.clientHeight;if(!w||!h)return;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix()}
 function applyCam(){cam.phi=clamp(cam.phi,.05,1.75);cam.radius=clamp(cam.radius,60,2500);const s=Math.sin(cam.phi);camera.position.set(cam.target.x+cam.radius*s*Math.sin(cam.theta),cam.target.y+cam.radius*Math.cos(cam.phi),cam.target.z+cam.radius*s*Math.cos(cam.theta));camera.lookAt(cam.target)}
 function setView(name){const m=Math.max(machine.bed[0],machine.bed[1]);cam.target.set(0,machine.maxZ*.12,0);
  if(name==='top'){cam.theta=0;cam.phi=.05;cam.radius=m*1.9}else if(name==='front'){cam.theta=0;cam.phi=1.5;cam.radius=m*1.9}else if(name==='left'){cam.theta=-Math.PI/2;cam.phi=1.5;cam.radius=m*1.9}else{cam.theta=.55;cam.phi=1;cam.radius=m*1.85}applyCam()}

 function buildBed(){
  while(bedGroup.children.length){const c=bedGroup.children[0];bedGroup.remove(c);c.geometry?.dispose();c.material?.dispose()}
  const [bx,by]=machine.bed,h=machine.maxZ;
  const plate=new THREE.Mesh(new THREE.BoxGeometry(bx,3,by),new THREE.MeshStandardMaterial({color:0x26312f,roughness:.8}));plate.position.y=-1.55;bedGroup.add(plate);
  const g=[],g2=[];for(let x=-Math.floor(bx/20)*10;x<=bx/2+.1;x+=10){(Math.round(x)%50===0?g2:g).push(x,.05,-by/2,x,.05,by/2)}
  for(let z=-Math.floor(by/20)*10;z<=by/2+.1;z+=10){(Math.round(z)%50===0?g2:g).push(-bx/2,.05,z,bx/2,.05,z)}
  const mk=(a,c,o)=>{const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(a,3));return new THREE.LineSegments(geo,new THREE.LineBasicMaterial({color:c,transparent:true,opacity:o}))};
  bedGroup.add(mk(g,0x56696b,.35),mk(g2,0x7f9695,.6));
  const box=new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(bx,h,by)),new THREE.LineBasicMaterial({color:0xbbd87a,transparent:true,opacity:.28}));box.position.y=h/2;bedGroup.add(box);
  const sh=new THREE.Shape();sh.moveTo(-9,0);sh.lineTo(9,0);sh.lineTo(0,12);sh.closePath();const tri=new THREE.Mesh(new THREE.ShapeGeometry(sh),new THREE.MeshBasicMaterial({color:0xbbd87a,side:THREE.DoubleSide}));tri.rotation.x=-Math.PI/2;tri.position.set(0,.2,by/2+8);bedGroup.add(tri);
  $('.st-mname').textContent=machine.brand+' '+machine.name;$('.st-mdims').textContent=machine.bed[0]+'×'+machine.bed[1]+'×'+machine.maxZ+' mm';
 }

 /* ---------- objects ---------- */
 function bboxOf(o){const m=o.mesh,q=m.quaternion,k=q.x+','+q.y+','+q.z+','+q.w+','+m.scale.x+','+m.scale.y+','+m.scale.z;
  if(o.key!==k){const p=m.position.clone();m.position.set(0,0,0);m.updateMatrixWorld(true);o.rel=new THREE.Box3().setFromObject(m,true);m.position.copy(p);o.key=k}
  m.updateMatrixWorld(true);return o.rel.clone().translate(m.position)}
 function dropToBed(o){const b=bboxOf(o);o.mesh.position.y-=b.min.y;o.mesh.updateMatrixWorld(true)}
 function outOfBounds(o){const b=bboxOf(o);return b.min.x<-machine.bed[0]/2-.05||b.max.x>machine.bed[0]/2+.05||b.min.z<-machine.bed[1]/2-.05||b.max.z>machine.bed[1]/2+.05||b.max.y>machine.maxZ+.05}
 function refreshTint(){let bad=0;for(const o of objects){const m=o.mesh.material,oob=outOfBounds(o);if(oob)bad++;m.emissive.setHex(oob?0x6a1414:o===selected?0x2f3f14:0x000000);m.color.set(color)}
  $('#st-warn').textContent=bad?'⚠ '+bad+' model'+(bad>1?'s are':' is')+' outside the build volume — move them onto the plate.':'';$('#st-warn').classList.toggle('on',!!bad);return bad}
 function snapshot(){return{list:objects.slice(),t:objects.map(o=>({o,p:o.mesh.position.clone(),q:o.mesh.quaternion.clone(),s:o.mesh.scale.clone()})),sel:selected}}
 function restore(s){for(const o of objects)if(!s.list.includes(o))scene.remove(o.mesh);objects.length=0;objects.push(...s.list);
  for(const t of s.t){t.o.mesh.position.copy(t.p);t.o.mesh.quaternion.copy(t.q);t.o.mesh.scale.copy(t.s);if(!t.o.mesh.parent)scene.add(t.o.mesh);t.o.mesh.updateMatrixWorld(true)}
  selected=s.sel&&objects.includes(s.sel)?s.sel:null;changed(false)}
 function pushUndo(){undo.push(snapshot());if(undo.length>60)undo.shift();redo.length=0;updateButtons()}
 function doUndo(){if(!undo.length)return;redo.push(snapshot());restore(undo.pop());updateButtons()}
 function doRedo(){if(!redo.length)return;undo.push(snapshot());restore(redo.pop());updateButtons()}
 function updateButtons(){$('[data-act=undo]').disabled=!undo.length;$('[data-act=redo]').disabled=!redo.length;const has=!!selected;for(const a of ['flat','mirx','miry','dup','del'])$(`[data-act=${a}]`).disabled=!has;$('[data-act=arrange]').disabled=objects.length<1;$('#st-empty').hidden=objects.length>0||tab!=='prepare'}
 function changed(markStale=true){if(markStale){stale=true}refreshTint();updateGizmo();syncPanel();updateButtons();$('#st-stale').hidden=!(stale&&result&&tab==='preview')}
 function select(o){selected=o;changed(false)}
 function freeSpot(o){const b=bboxOf(o),w=b.max.x-b.min.x,d=b.max.z-b.min.z,boxes=objects.filter(x=>x!==o).map(bboxOf);
  const ok=(x,z)=>boxes.every(q=>x+w/2+4<q.min.x||x-w/2-4>q.max.x||z+d/2+4<q.min.z||z-d/2-4>q.max.z);
  for(let r=0;r<=Math.max(machine.bed[0],machine.bed[1]);r+=10)for(let a=0;a<(r?Math.max(8,r/4):1);a++){const t=a/(r?Math.max(8,r/4):1)*Math.PI*2,x=Math.cos(t)*r,z=Math.sin(t)*r;if(Math.abs(x)+w/2<=machine.bed[0]/2&&Math.abs(z)+d/2<=machine.bed[1]/2&&ok(x,z))return[x,z]}
  return[0,0]}
 function addGeometry(geo,name){
  if(!geo.attributes.normal)geo.computeVertexNormals();
  geo.computeBoundingBox();const c=geo.boundingBox.getCenter(new THREE.Vector3());geo.translate(-c.x,-c.y,-c.z);geo.computeBoundingBox();geo.computeBoundingSphere();
  const size=geo.boundingBox.getSize(new THREE.Vector3()),mesh=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({color,roughness:.5,metalness:.04}));mesh.rotation.order='YXZ';
  const fitK=Math.min(1,machine.bed[0]*.9/size.x,machine.bed[1]*.9/size.z,machine.maxZ*.95/size.y);
  const o={id:++uid,name,mesh,size};pushUndo();if(fitK<1){mesh.scale.setScalar(fitK);hooks.toast('Scaled to '+Math.round(fitK*100)+'% to fit the build plate')}
  scene.add(mesh);objects.push(o);mesh.updateMatrixWorld(true);dropToBed(o);const[x,z]=freeSpot(o);mesh.position.x=x;mesh.position.z=z;mesh.updateMatrixWorld(true);select(o);changed();
 }
 function removeObject(o){pushUndo();scene.remove(o.mesh);objects.splice(objects.indexOf(o),1);if(selected===o)selected=null;changed()}
 function duplicate(o){const g=o.mesh.geometry.clone(),mesh=new THREE.Mesh(g,o.mesh.material.clone());mesh.rotation.order='YXZ';mesh.quaternion.copy(o.mesh.quaternion);mesh.scale.copy(o.mesh.scale);mesh.position.copy(o.mesh.position);
  const n={id:++uid,name:o.name,mesh,size:o.size};pushUndo();scene.add(mesh);objects.push(n);mesh.updateMatrixWorld(true);const[x,z]=freeSpot(n);mesh.position.x=x;mesh.position.z=z;mesh.updateMatrixWorld(true);select(n);changed()}
 function arrange(){if(!objects.length)return;pushUndo();const gap=8,items=objects.map(o=>{o.mesh.updateMatrixWorld(true);const b=bboxOf(o);return{o,w:b.max.x-b.min.x,d:b.max.z-b.min.z,cx:(b.min.x+b.max.x)/2,cz:(b.min.z+b.max.z)/2}}).sort((a,b)=>b.d-a.d);
  const maxW=machine.bed[0]-2*gap;let x=0,z=0,rowD=0,usedW=0,rows=[],row=[];
  for(const it of items){if(x+it.w>maxW&&row.length){rows.push({row,d:rowD,w:x-gap});row=[];x=0;rowD=0}it.x=x;row.push(it);x+=it.w+gap;rowD=Math.max(rowD,it.d)}if(row.length)rows.push({row,d:rowD,w:x-gap});
  const totalD=rows.reduce((s,r)=>s+r.d,0)+gap*(rows.length-1);let zc=-totalD/2;
  for(const r of rows){const x0=-r.w/2;for(const it of r.row){it.o.mesh.position.x+=x0+it.x+it.w/2-it.cx;it.o.mesh.position.z+=zc+r.d/2-it.cz;it.o.mesh.updateMatrixWorld(true)}zc+=r.d+gap}usedW=Math.max(...rows.map(r=>r.w));
  changed();if(totalD>machine.bed[1]||usedW>machine.bed[0])hooks.toast('Not everything fits on this plate — try a larger machine or scale models down.')}
 function worldVerts(mesh){const g=mesh.geometry,p=g.attributes.position,w=new Float32Array(p.count*3),v=new THREE.Vector3();mesh.updateMatrixWorld(true);for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).applyMatrix4(mesh.matrixWorld);w[3*i]=v.x;w[3*i+1]=v.y;w[3*i+2]=v.z}return w}
 function triIndex(g){const n=g.index?g.index.count:g.attributes.position.count,out=new Uint32Array(n);if(g.index)for(let i=0;i<n;i++)out[i]=g.index.getX(i);else for(let i=0;i<n;i++)out[i]=i;return out}
 function layFlat(o){
  pushUndo();const w=worldVerts(o.mesh),idx=triIndex(o.mesh.geometry),nT=idx.length/3,flip=o.mesh.matrixWorld.determinant()<0?-1:1,clusters=new Map();
  const tri=t=>{const a=idx[3*t]*3,b=idx[3*t+1]*3,c=idx[3*t+2]*3;const ux=w[b]-w[a],uy=w[b+1]-w[a+1],uz=w[b+2]-w[a+2],vx=w[c]-w[a],vy=w[c+1]-w[a+1],vz=w[c+2]-w[a+2];let nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;const A=Math.hypot(nx,ny,nz)/2;if(A<1e-9)return null;nx*=flip/(2*A);ny*=flip/(2*A);nz*=flip/(2*A);return{a,b,c,nx,ny,nz,A}};
  const T=[];for(let t=0;t<nT;t++){const r=tri(t);if(!r)continue;T.push(r);const k=Math.round(r.nx*12)+','+Math.round(r.ny*12)+','+Math.round(r.nz*12);let c=clusters.get(k);if(!c)clusters.set(k,c={x:0,y:0,z:0,A:0});c.x+=r.nx*r.A;c.y+=r.ny*r.A;c.z+=r.nz*r.A;c.A+=r.A}
  const cands=[...clusters.values()].sort((p,q)=>q.A-p.A).slice(0,16).map(c=>new THREE.Vector3(c.x,c.y,c.z).normalize()),down=new THREE.Vector3(0,-1,0);let best=null,bestScore=-1;
  for(const n of cands){const q=new THREE.Quaternion().setFromUnitVectors(n,down),m=new THREE.Matrix4().makeRotationFromQuaternion(q),e=m.elements;let minY=1e9;const ys=new Float32Array(w.length/3);for(let i=0;i<ys.length;i++){const y=e[1]*w[3*i]+e[5]*w[3*i+1]+e[9]*w[3*i+2];ys[i]=y;if(y<minY)minY=y}
   let contact=0;for(const r of T){const ny=e[1]*r.nx+e[5]*r.ny+e[9]*r.nz;if(ny<-.98&&ys[r.a/3]<minY+.3&&ys[r.b/3]<minY+.3&&ys[r.c/3]<minY+.3)contact+=r.A}
   if(contact>bestScore){bestScore=contact;best=q}}
  if(best){o.mesh.quaternion.premultiply(best);dropToBed(o)}changed();hooks.toast('Laid flat on the largest face')}
 function mirror(o,axis){pushUndo();if(axis==='x')o.mesh.scale.x*=-1;else o.mesh.scale.z*=-1;dropToBed(o);changed()}

 /* ---------- gizmo ---------- */
 function updateGizmo(){
  while(gizmo.children.length){const c=gizmo.children[0];gizmo.remove(c);c.geometry?.dispose();c.material?.dispose()}
  const show=selected&&tab==='prepare'&&(tool==='rotate'||tool==='scale');gizmo.visible=!!show;if(!show)return;
  const b=bboxOf(selected),c=b.getCenter(new THREE.Vector3()),sz=b.getSize(new THREE.Vector3()),R=Math.max(10,sz.length()/2*.95+4);
  if(tool==='rotate'){for(const [axis,col,rot] of [[new THREE.Vector3(1,0,0),0xe5584f,[0,Math.PI/2,0]],[new THREE.Vector3(0,1,0),0x4f8fe5,[Math.PI/2,0,0]],[new THREE.Vector3(0,0,1),0x7bd36b,[0,0,0]]]){
    const m=new THREE.Mesh(new THREE.TorusGeometry(R,Math.max(.9,R*.03),8,72),new THREE.MeshBasicMaterial({color:col,depthTest:false,transparent:true,opacity:.9}));m.rotation.set(...rot);m.position.copy(c);m.renderOrder=20;m.userData={kind:'ring',axis};gizmo.add(m)}}
  else{for(const x of [b.min.x,b.max.x])for(const y of [b.min.y,b.max.y])for(const z of [b.min.z,b.max.z]){const k=Math.max(2.2,R*.07),m=new THREE.Mesh(new THREE.BoxGeometry(k,k,k),new THREE.MeshBasicMaterial({color:0xbbd87a,depthTest:false,transparent:true,opacity:.95}));m.position.set(x,y,z);m.renderOrder=20;m.userData={kind:'handle'};gizmo.add(m)}
   const fr=new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(sz.x,sz.y,sz.z)),new THREE.LineBasicMaterial({color:0xbbd87a,depthTest:false,transparent:true,opacity:.6}));fr.renderOrder=19;fr.position.copy(c);fr.userData={kind:'frame'};gizmo.add(fr)}
 }

 /* ---------- panel ---------- */
 function syncPanel(){
  $('#st-count').textContent=objects.length?'· '+objects.length:'';
  const list=$('#st-list');list.replaceChildren();
  for(const o of objects){const b=document.createElement('div');b.className='st-item'+(o===selected?' on':'');const n=document.createElement('button');n.textContent=o.name;n.addEventListener('click',()=>select(o));const x=document.createElement('button');x.className='st-del';x.textContent='✕';x.setAttribute('aria-label','Delete '+o.name);x.addEventListener('click',()=>removeObject(o));b.append(n,x);list.append(b)}
  if(!objects.length)list.innerHTML='<p class="st-none">No models yet.</p>';
  $('#st-objsec').classList.toggle('dim',!selected);
  const ids=['px','py','rx','ry','rz','sx','sy','sz','pct'];
  if(!selected){ids.forEach(i=>{const e=$('#st-'+i);e.value='';e.disabled=true});$('#st-dims').textContent='Select a model to edit its position, rotation and size.';return}
  ids.forEach(i=>$('#st-'+i).disabled=false);
  const m=selected.mesh,r=n=>String(Math.round(n*10)/10);
  $('#st-px').value=r(m.position.x);$('#st-py').value=r(-m.position.z);$('#st-rx').value=r(deg(m.rotation.x));$('#st-ry').value=r(-deg(m.rotation.z));$('#st-rz').value=r(deg(m.rotation.y));
  $('#st-sx').value=r(selected.size.x*Math.abs(m.scale.x));$('#st-sy').value=r(selected.size.z*Math.abs(m.scale.z));$('#st-sz').value=r(selected.size.y*Math.abs(m.scale.y));$('#st-pct').value=r(Math.abs(m.scale.x)*100);
  const b=bboxOf(selected),s=b.getSize(new THREE.Vector3());$('#st-dims').textContent='Overall  '+r(s.x)+' × '+r(s.z)+' × '+r(s.y)+' mm';
 }
 function applyField(id){
  if(!selected)return;const m=selected.mesh,v=parseFloat($('#st-'+id).value);if(!isFinite(v)){syncPanel();return}pushUndo();
  const sgn=a=>Math.sign(a)||1,lock=$('#st-lock').checked;
  if(id==='px')m.position.x=v;else if(id==='py')m.position.z=-v;
  else if(id==='rx')m.rotation.x=rad(v);else if(id==='ry')m.rotation.z=-rad(v);else if(id==='rz')m.rotation.y=rad(v);
  else if(id==='pct'){const k=Math.max(.01,v/100);m.scale.set(sgn(m.scale.x)*k,sgn(m.scale.y)*k,sgn(m.scale.z)*k)}
  else{const axis={sx:'x',sy:'z',sz:'y'}[id],k=Math.max(.01,v/selected.size[axis]);if(lock){const f=k/Math.abs(m.scale[axis]);m.scale.set(m.scale.x*f,m.scale.y*f,m.scale.z*f)}else m.scale[axis]=sgn(m.scale[axis])*k}
  m.updateMatrixWorld(true);if(id!=='px'&&id!=='py')dropToBed(selected);changed();
 }
 function syncSettings(){
  $$('[data-set]').forEach(e=>{const k=e.dataset.set;if(e.type==='checkbox')e.checked=!!settings[k];else e.value=settings[k]});
  $$('[data-out]').forEach(e=>{const k=e.dataset.out;e.textContent=settings[k]+(k==='infill'?'%':' mm/s')});
  const sp=$('[data-set=printSpeed]');sp.max=Math.min(300,machine.maxSpeed);if(+sp.value>+sp.max){sp.value=sp.max;settings.printSpeed=+sp.max}
 }
 function saveSettings(){LSset('printlab.studio.settings',settings)}

 /* ---------- machine & library UI ---------- */
 function buildMachineGrid(){
  const g=$('#st-mgrid');g.replaceChildren();
  for(const m of MACHINES){const e=effectiveMachine(m),b=document.createElement('button');b.className='st-mcard'+(m.id===machine.id?' on':'');
   b.innerHTML=`<small>${m.brand.toUpperCase()}</small><b>${m.name}</b><span>${m.bed[0]} × ${m.bed[1]} × ${m.maxZ} mm</span><em>${m.blurb}</em>${e.clamped?`<u>fits Workshop 01 as ${e.bed[0]}×${e.bed[1]}×${e.maxZ}</u>`:''}`;
   b.addEventListener('click',()=>chooseMachine(m.id));g.append(b)}
 }
 function chooseMachine(id){
  machine=effectiveMachine(findMachine(id));LSset('printlab.studio.machine',id);
  Object.assign(settings,{printSpeed:machine.speed,nozzleTemp:machine.nozzleTemp,bedTemp:machine.bedTemp});saveSettings();syncSettings();
  buildBed();buildMachineGrid();setView('iso');$('#st-mmachine').hidden=true;
  for(const o of objects){const b=bboxOf(o);if(b.max.y>machine.maxZ){const k=machine.maxZ*.95/(b.max.y-b.min.y);o.mesh.scale.multiplyScalar(k);dropToBed(o)}}
  stale=true;result=null;clearPreview();setTab('prepare');
  if(objects.some(outOfBounds))arrange();else changed();hooks.toast('Machine: '+machine.brand+' '+machine.name);
 }
 function buildLibrary(){
  const lib=$('#st-lib');lib.replaceChildren();
  {const h=document.createElement('h4');h.textContent='3D SHAPES · PACK 1';const row=document.createElement('div');row.className='st-libgrid';
   const b=document.createElement('button');b.textContent='Open 3D Shapes Pack 1 (1900 models: shapes, screws, bolts, washers, allen keys, springs, gears, cogs, pipes, valves, flanges, fittings, gaskets, fasteners, wood, pvc, trees, vegetables, fruit)';b.style.gridColumn='1 / -1';b.style.borderColor='#c5e07a';
   b.addEventListener('click',()=>{if(!window.ShapesPack){hooks.toast('Shapes pack not found.');return}$('#st-madd').hidden=true;window.ShapesPack.open({onPick:(m,it)=>addPackModel(m,it)})});row.append(b);lib.append(h,row)}
  for(const group of ['Print Lab','Shapes']){const h=document.createElement('h4');h.textContent=group.toUpperCase();const row=document.createElement('div');row.className='st-libgrid';
   for(const it of LIBRARY.filter(l=>l.group===group)){const b=document.createElement('button');b.textContent=it.name;b.addEventListener('click',()=>{addGeometry(buildLibraryGeometry(it.id),it.name);$('#st-madd').hidden=true});row.append(b)}lib.append(h,row)}
 }
 function addPackModel(m,it){
  const t=m.tris,pos=new Float32Array(t.length);for(let i=0;i<t.length;i+=3){pos[i]=t[i];pos[i+1]=t[i+2];pos[i+2]=-t[i+1]}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.computeVertexNormals();
  addGeometry(g,it.name.slice(0,28));hooks.toast('Added '+it.name+' ('+(t.length/9).toLocaleString()+' triangles)')}
 async function importFile(file){
  try{const buf=await file.arrayBuffer(),t=parseSTL(buf),n=t.length/9,pos=new Float32Array(t.length);
   for(let i=0;i<t.length;i+=3){pos[i]=t[i];pos[i+1]=t[i+2];pos[i+2]=-t[i+1]}// STL (x,y,z-up) -> three (x,z,-y)
   const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.computeVertexNormals();
   $('#st-madd').hidden=true;addGeometry(g,file.name.replace(/\.stl$/i,'').slice(0,28)||'Imported');hooks.toast('Imported '+n.toLocaleString()+' triangles')}
  catch(err){hooks.toast(err.message||'Could not read that file.')}
 }

 /* ---------- slicing ---------- */
 function collectTriangles(){
  let total=0;for(const o of objects){const g=o.mesh.geometry;total+=(g.index?g.index.count:g.attributes.position.count)/3}
  const out=new Float32Array(total*9);let k=0;
  for(const o of objects){const w=worldVerts(o.mesh),idx=triIndex(o.mesh.geometry),flip=o.mesh.matrixWorld.determinant()<0;
   for(let t=0;t<idx.length;t+=3){const a=idx[t],b=flip?idx[t+2]:idx[t+1],c=flip?idx[t+1]:idx[t+2];for(const v of [a,b,c]){out[k++]=w[3*v];out[k++]=-w[3*v+2];out[k++]=Math.max(0,w[3*v+1])}}}
  return out;
 }
 function clearPreview(){if(previewLines){scene.remove(previewLines);previewLines.geometry.dispose();previewLines.material.dispose();previewLines=null}$('#st-layer').hidden=true}
 async function runSlice(){
  if(slicing)return slicing;
  if(!objects.length){hooks.toast('Add a model to the plate first.');return null}
  if(refreshTint()){hooks.toast('Move all models inside the build volume first.');return null}
  const prog=$('#st-progress');prog.hidden=false;ctl={cancelled:false};const bar=prog.querySelector('i'),label=prog.querySelector('span');
  setBusy(true);
  slicing=(async()=>{try{
   await null;const tris=collectTriangles();
   const r=await sliceModel(tris,settings,machine,machine.bed,(p,t)=>{bar.style.width=Math.round(p*100)+'%';label.textContent=t+' · '+Math.round(p*100)+'%'},ctl);
   result=r;stale=false;buildPreview();return r}
  catch(err){hooks.toast(err.message||'Slicing failed.');return null}
  finally{prog.hidden=true;slicing=null;setBusy(false);changed(false)}})();
  return slicing;
 }
 function setBusy(b){['st-slice','st-save','st-send'].forEach(id=>$('#'+id).disabled=b)}
 function buildPreview(){
  clearPreview();const p=result.preview,geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.BufferAttribute(p.positions,3));geo.setAttribute('color',new THREE.BufferAttribute(p.colors,3));
  previewLines=new THREE.LineSegments(geo,new THREE.LineBasicMaterial({vertexColors:true}));previewLines.frustumCulled=false;previewLines.visible=tab==='preview';scene.add(previewLines);
  const s=$('#st-lslider');s.max=p.layerCount;s.value=p.layerCount;setLayer(p.layerCount);
  $('#st-legend').innerHTML=TYPE_NAMES.map((n,i)=>`<span><i style="background:${hex(i)}"></i>${n}</span>`).join('');
  $('#st-stats').innerHTML=`<h3>ESTIMATE</h3><div class="st-statgrid"><div><small>PRINT TIME</small><b>${fmtDuration(result.seconds)}</b></div><div><small>FILAMENT</small><b>${(result.filamentMm/1000).toFixed(2)} m</b></div><div><small>WEIGHT</small><b>${result.grams.toFixed(1)} g</b></div><div><small>LAYERS</small><b>${result.layers}</b></div></div>`;
 }
 function setLayer(L){const p=result?.preview;if(!p||!previewLines)return;L=clamp(L|0,1,p.layerCount);previewLines.geometry.setDrawRange(0,p.layerEnd[L-1]);$('#st-lout').textContent='LAYER '+L+' / '+p.layerCount+' · '+(L*settings.layerHeight).toFixed(2)+' mm'}
 async function ensureSliced(){if(result&&!stale)return result;return runSlice()}
 function setTab(t){
  tab=t;$$('.st-tabs button').forEach(b=>b.classList.toggle('on',b.dataset.tab===t));
  const pv=t==='preview'&&!!result;$('#st-layer').hidden=!pv;if(previewLines)previewLines.visible=pv;
  for(const o of objects){const m=o.mesh.material;m.transparent=t==='preview';m.opacity=t==='preview'?.14:1;m.depthWrite=t!=='preview';m.needsUpdate=true}
  changed(false);
 }
 function buildJob(){
  const geometries=objects.map(o=>{const g=o.mesh.geometry.clone();o.mesh.updateMatrixWorld(true);g.applyMatrix4(o.mesh.matrixWorld);g.scale(.01,.01,.01);
   if(o.mesh.matrixWorld.determinant()<0){if(g.index){const a=g.index.array;for(let i=0;i<a.length;i+=3){const t=a[i+1];a[i+1]=a[i+2];a[i+2]=t}}else{const p=g.attributes.position.array,n=g.attributes.normal.array;for(let i=0;i<p.length;i+=9){for(let j=0;j<3;j++){let t=p[i+3+j];p[i+3+j]=p[i+6+j];p[i+6+j]=t;t=n[i+3+j];n[i+3+j]=n[i+6+j];n[i+6+j]=t}}}}
   return g});
  const name=objects.length===1?objects[0].name:objects[0].name+' +'+(objects.length-1);
  return{id:'job'+Date.now().toString(36),name,short:name.slice(0,9),image:thumbnail(),grams:Math.max(1,Math.round(result.grams)),layers:result.layers,time:fmtDuration(result.seconds),realSeconds:result.seconds,
   height:result.height/100,kind:'custom',gcode:result.gcode,geometries,bed:machine.bed.slice(),origin:[machine.bed[0]/2,machine.bed[1]/2],flipY:true,nozzleTemp:settings.nozzleTemp,bedTemp:settings.bedTemp,layerHeight:settings.layerHeight,machine:machine.brand+' '+machine.name,source:'studio'};
 }
 function thumbnail(){
  const hidden=[];scene.traverse(c=>{if(c.visible&&c!==scene&&!objects.some(o=>o.mesh===c)&&(c.isLineSegments||c.parent===bedGroup||c===bedGroup||c===gizmo)){hidden.push(c);c.visible=false}});
  const box=new THREE.Box3();objects.forEach(o=>box.union(bboxOf(o)));const c=box.getCenter(new THREE.Vector3()),r=Math.max(10,box.getSize(new THREE.Vector3()).length()/2);
  const sp={p:camera.position.clone(),q:camera.quaternion.clone()},bg=scene.background,mats=objects.map(o=>[o.mesh.material,o.mesh.material.emissive.getHex(),o.mesh.material.transparent,o.mesh.material.opacity]);
  scene.background=new THREE.Color('#eef0ea');objects.forEach(o=>{o.mesh.material.emissive.setHex(0);o.mesh.material.transparent=false;o.mesh.material.opacity=1;o.mesh.material.depthWrite=true});
  const fov=Math.min(camera.fov,2*Math.atan(Math.tan(rad(camera.fov)/2)*camera.aspect)*180/Math.PI),dist=r/Math.sin(rad(fov)/2)*1.15,dir=new THREE.Vector3(.55,.5,.75).normalize();
  camera.position.copy(c).addScaledVector(dir,dist);camera.lookAt(c);renderer.render(scene,camera);
  const s=Math.min(canvas.width,canvas.height),out=document.createElement('canvas');out.width=out.height=160;const x=out.getContext('2d');x.fillStyle='#eef0ea';x.fillRect(0,0,160,160);x.drawImage(canvas,(canvas.width-s)/2,(canvas.height-s)/2,s,s,0,0,160,160);
  const url=out.toDataURL('image/png');
  scene.background=bg;camera.position.copy(sp.p);camera.quaternion.copy(sp.q);mats.forEach(([m,e,t,o])=>{m.emissive.setHex(e);m.transparent=t;m.opacity=o;m.depthWrite=!t});hidden.forEach(h=>h.visible=true);if(previewLines)previewLines.visible=tab==='preview'&&!!result;gizmo.visible=!!(selected&&tab==='prepare'&&(tool==='rotate'||tool==='scale'));
  return url;
 }
 function fileBase(){return safeName((objects[0]?.name||'plate')+'_'+machine.name+'_'+settings.layerHeight+'mm')}
 async function saveGcode(){
  const r=await ensureSliced();if(!r)return;const name=fileBase()+'.gcode';downloadText(name,r.gcode);
  const out=saveSd({name:objects.length===1?objects[0].name:objects[0].name+' +'+(objects.length-1),file:name,machine:machine.brand+' '+machine.name,layers:r.layers,seconds:r.seconds,grams:r.grams,height:r.height,thumb:thumbnail(),bed:machine.bed.slice(),nozzleTemp:settings.nozzleTemp,bedTemp:settings.bedTemp},r.gcode);
  hooks.toast(out.persisted?'Saved '+name+' · also stored on the virtual SD card':'Saved '+name+' (SD card is full — kept in memory only)');
 }
 async function sendToPrinter(){
  const r=await ensureSliced();if(!r)return;const job=buildJob();
  const out=saveSd({name:job.name,file:fileBase()+'.gcode',machine:job.machine,layers:job.layers,seconds:job.realSeconds,grams:result.grams,height:result.height,thumb:job.image,bed:job.bed,nozzleTemp:job.nozzleTemp,bedTemp:job.bedTemp},r.gcode);
  job.sdId=out.entry.id;close();hooks.onSend(job);
 }

 /* ---------- pointer interaction ---------- */
 function setNdc(e){camera.updateMatrixWorld();const r=canvas.getBoundingClientRect();ndc.set((e.clientX-r.left)/r.width*2-1,-((e.clientY-r.top)/r.height)*2+1);raycaster.setFromCamera(ndc,camera)}
 function screenOf(v){camera.updateMatrixWorld();const p=v.clone().project(camera),r=canvas.getBoundingClientRect();return[(p.x*.5+.5)*r.width+r.left,(-p.y*.5+.5)*r.height+r.top]}
 function onDown(e){
  canvas.setPointerCapture(e.pointerId);pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
  if(pointers.size===2){const [a,b]=[...pointers.values()];pinch={d:Math.hypot(a.x-b.x,a.y-b.y),mx:(a.x+b.x)/2,my:(a.y+b.y)/2};drag=null;return}
  setNdc(e);const pan=e.button===2||e.button===1||e.shiftKey;
  if(!pan&&e.button===0&&tab==='prepare'){
   if(gizmo.visible){const hit=raycaster.intersectObjects(gizmo.children.filter(c=>c.userData.kind==='ring'||c.userData.kind==='handle'),false)[0];
    if(hit){pushUndo();const b=bboxOf(selected),c=b.getCenter(new THREE.Vector3()),[sx,sy]=screenOf(c);
     if(hit.object.userData.kind==='ring'){drag={type:'rotate',axis:hit.object.userData.axis.clone(),c,sx,sy,last:Math.atan2(-(e.clientY-sy),e.clientX-sx)}}
     else drag={type:'scale',sx,sy,d0:Math.max(8,Math.hypot(e.clientX-sx,e.clientY-sy)),s0:selected.mesh.scale.clone()};return}}
   const hit=raycaster.intersectObjects(objects.map(o=>o.mesh),false)[0];
   if(hit){const o=objects.find(o=>o.mesh===hit.object);if(o!==selected)select(o);pushUndo();const plane=new THREE.Plane(new THREE.Vector3(0,1,0),-hit.point.y),p=new THREE.Vector3();raycaster.ray.intersectPlane(plane,p);
    drag={type:'move',plane,off:new THREE.Vector3(o.mesh.position.x-p.x,0,o.mesh.position.z-p.z),moved:false};return}}
  drag={type:pan?'pan':'orbit',x:e.clientX,y:e.clientY,moved:false};
 }
 function onMove(e){
  const pt=pointers.get(e.pointerId);if(!pt)return;pt.x=e.clientX;pt.y=e.clientY;
  if(pinch&&pointers.size===2){const [a,b]=[...pointers.values()],d=Math.hypot(a.x-b.x,a.y-b.y),mx=(a.x+b.x)/2,my=(a.y+b.y)/2;cam.radius/=d/pinch.d;panCam(mx-pinch.mx,my-pinch.my);pinch={d,mx,my};applyCam();return}
  if(!drag)return;
  if(drag.type==='orbit'){const dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(Math.abs(dx)+Math.abs(dy)>2)drag.moved=true;drag.x=e.clientX;drag.y=e.clientY;cam.theta-=dx*.006;cam.phi-=dy*.005;applyCam()}
  else if(drag.type==='pan'){panCam(e.clientX-drag.x,e.clientY-drag.y);drag.x=e.clientX;drag.y=e.clientY;applyCam()}
  else if(drag.type==='move'){setNdc(e);const p=new THREE.Vector3();if(raycaster.ray.intersectPlane(drag.plane,p)){drag.moved=true;selected.mesh.position.x=p.x+drag.off.x;selected.mesh.position.z=p.z+drag.off.z;selected.mesh.updateMatrixWorld(true);refreshTint();updateGizmo();syncPanel()}}
  else if(drag.type==='rotate'){const a=Math.atan2(-(e.clientY-drag.sy),e.clientX-drag.sx);let d=a-drag.last;if(d>Math.PI)d-=2*Math.PI;if(d<-Math.PI)d+=2*Math.PI;drag.last=a;
   const toCam=camera.position.clone().sub(drag.c),s=Math.sign(drag.axis.dot(toCam))||1;selected.mesh.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(drag.axis,d*s));dropToBed(selected);refreshTint();updateGizmo();syncPanel()}
  else if(drag.type==='scale'){const k=clamp(Math.hypot(e.clientX-drag.sx,e.clientY-drag.sy)/drag.d0,.05,20),m=selected.mesh,sx=m.position.x,sz=m.position.z;m.scale.copy(drag.s0).multiplyScalar(k);m.position.x=sx;m.position.z=sz;dropToBed(selected);refreshTint();updateGizmo();syncPanel()}
 }
 function onUp(e){
  pointers.delete(e.pointerId);if(pointers.size<2)pinch=null;
  if(drag){if(drag.type==='orbit'&&!drag.moved&&e.button===0){const had=selected;if(had)select(null)}
   else if(drag.type==='move'){if(drag.moved)changed();else{undo.pop();updateButtons()}}
   else if(drag.type==='rotate'||drag.type==='scale')changed();}
  if(!pointers.size)drag=null;
 }
 function panCam(dx,dy){const r=new THREE.Vector3(1,0,0).applyQuaternion(camera.quaternion),u=new THREE.Vector3(0,1,0).applyQuaternion(camera.quaternion),k=2*cam.radius*Math.tan(rad(camera.fov)/2)/Math.max(1,canvas.clientHeight);cam.target.addScaledVector(r,-dx*k).addScaledVector(u,dy*k)}

 /* ---------- wiring ---------- */
 function setTool(t){tool=t;$$('[data-tool]').forEach(b=>b.classList.toggle('on',b.dataset.tool===t));updateGizmo()}
 function act(a){const o=selected;
  if(a==='undo')doUndo();else if(a==='redo')doRedo();else if(a==='arrange')arrange();
  else if(!o)return;else if(a==='flat')layFlat(o);else if(a==='mirx')mirror(o,'x');else if(a==='miry')mirror(o,'y');else if(a==='dup')duplicate(o);else if(a==='del')removeObject(o)}
 function bindUI(){
  $$('[data-tool]').forEach(b=>b.addEventListener('click',()=>setTool(b.dataset.tool)));
  $$('[data-act]').forEach(b=>b.addEventListener('click',()=>act(b.dataset.act)));
  $$('[data-view]').forEach(b=>b.addEventListener('click',()=>setView(b.dataset.view)));
  $$('.st-tabs button').forEach(b=>b.addEventListener('click',async()=>{if(b.dataset.tab==='preview'&&(!result||stale)){const r=await runSlice();if(!r)return}setTab(b.dataset.tab)}));
  $('#st-machine').addEventListener('click',()=>{buildMachineGrid();$('#st-mmachine').hidden=false});
  $('#st-add').addEventListener('click',()=>$('#st-madd').hidden=false);
  $$('[data-open=add]').forEach(b=>b.addEventListener('click',()=>$('#st-madd').hidden=false));
  $$('[data-close]').forEach(b=>b.addEventListener('click',()=>$('#st-'+b.dataset.close).hidden=true));
  $('#st-import').addEventListener('click',()=>$('#st-file').click());
  $('#st-file').addEventListener('change',e=>{const f=e.target.files[0];e.target.value='';if(f)importFile(f)});
  $('#st-slice').addEventListener('click',async()=>{const r=await runSlice();if(r)setTab('preview')});
  $('#st-save').addEventListener('click',saveGcode);$('#st-send').addEventListener('click',sendToPrinter);$('#st-close').addEventListener('click',close);
  $('#st-cancel').addEventListener('click',()=>{if(ctl)ctl.cancelled=true});
  ['px','py','rx','ry','rz','sx','sy','sz','pct'].forEach(id=>$('#st-'+id).addEventListener('change',()=>applyField(id)));
  $$('[data-set]').forEach(e=>e.addEventListener('input',()=>{const k=e.dataset.set;settings[k]=e.type==='checkbox'?e.checked:e.tagName==='SELECT'||e.type==='number'||e.type==='range'?+e.value:e.value;
   const out=$(`[data-out=${k}]`);if(out)out.textContent=settings[k]+(k==='infill'?'%':' mm/s');saveSettings();stale=true;$('#st-stale').hidden=!(result&&tab==='preview')}));
  const sl=$('#st-lslider');sl.addEventListener('input',()=>setLayer(+sl.value));$('#st-lprev').addEventListener('click',()=>{sl.value=+sl.value-1;setLayer(+sl.value)});$('#st-lnext').addEventListener('click',()=>{sl.value=+sl.value+1;setLayer(+sl.value)});
  canvas.addEventListener('pointerdown',onDown);canvas.addEventListener('pointermove',onMove);canvas.addEventListener('pointerup',onUp);canvas.addEventListener('pointercancel',onUp);canvas.addEventListener('contextmenu',e=>e.preventDefault());
  canvas.addEventListener('wheel',e=>{e.preventDefault();cam.radius*=Math.exp(e.deltaY*.0012);applyCam()},{passive:false});
  view.addEventListener('dragover',e=>e.preventDefault());view.addEventListener('drop',e=>{e.preventDefault();const f=e.dataTransfer?.files?.[0];if(f&&/\.stl$/i.test(f.name))importFile(f);else hooks.toast('Drop an .stl file to import it.')});
  document.addEventListener('keydown',e=>{if(!isOpen)return;const t=e.target;if(t&&(t.tagName==='INPUT'||t.tagName==='SELECT'||t.tagName==='TEXTAREA'))return;const k=e.key.toLowerCase(),mod=e.ctrlKey||e.metaKey;
   if(mod&&k==='z'){e.preventDefault();e.shiftKey?doRedo():doUndo()}else if(mod&&k==='y'){e.preventDefault();doRedo()}
   else if(k==='escape'){if(!$('#st-mmachine').hidden||!$('#st-madd').hidden){$('#st-mmachine').hidden=true;$('#st-madd').hidden=true}else if(selected)select(null);else close()}
   else if(k==='delete'||k==='backspace'){if(selected){e.preventDefault();removeObject(selected)}}
   else if(!mod){if(k==='m')setTool('move');else if(k==='r')setTool('rotate');else if(k==='s')setTool('scale');else if(k==='l')act('flat');else if(k==='a')act('arrange');else if(k==='d')act('dup')}});
 }

 /* ---------- lifecycle ---------- */
 function frame(){if(!isOpen)return;raf=requestAnimationFrame(frame);renderer.render(scene,camera)}
 function open(opts={}){
  if(!inited)init();
  color=opts.color||color;root.hidden=false;isOpen=true;document.body.classList.add('studio-open');fit();setView('iso');hooks.onOpen?.(true);
  if(opts.addKind&&!objects.length){try{addGeometry(buildLibraryGeometry(opts.addKind),LIBRARY.find(l=>l.id===opts.addKind)?.name||opts.addKind)}catch{}}
  changed(false);cancelAnimationFrame(raf);frame();
  if(!LS('printlab.studio.machine',null)){buildMachineGrid();$('#st-mmachine').hidden=false}
 }
 function close(){if(!isOpen)return;isOpen=false;cancelAnimationFrame(raf);root.hidden=true;document.body.classList.remove('studio-open');if(ctl)ctl.cancelled=true;hooks.onOpen?.(false)}
 return{open,close,get isOpen(){return isOpen}};
}
