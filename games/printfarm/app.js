import * as THREE from './three.module.min.js';
import {layerCount,analyzeGcode} from './gcode.js';
import {createPrintPath,setGhost} from './print-effects.js';
import {createStudio} from './editor.js';
import {openSd} from './sdui.js';
import {fmtDuration,sliceModel,DEFAULT_SETTINGS} from './slicer.js';
import {findMachine,effectiveMachine} from './machines.js';
import {createFarm,CONFIGS} from './farm.js';
import {isBuilt,openAssembly} from './assembly.js';
let libCat='demo',libQ='',libSel=null,libBusy=false,libIndex=null;
const jobs=[
{name:'Orbital rocket',short:'Rocket',image:'img/job-rocket.png',grams:18,layers:494,time:'1h 42m',height:1.48,kind:'rocket'},
{name:'Ribbed vase',short:'Vase',image:'img/job-vase.png',grams:32,layers:494,time:'2h 18m',height:1.48,kind:'vase'},
{name:'Pocket bot',short:'Bot',image:'img/job-robot.png',grams:26,layers:527,time:'1h 56m',height:1.58,kind:'robot'},
{name:'Succulent pot',short:'Planter',image:'img/job-planter.png',grams:24,layers:387,time:'1h 48m',height:1.16,kind:'planter'},
{name:'Planetary gear',short:'Gear',image:'img/job-gear.png',grams:15,layers:174,time:'1h 16m',height:.52,kind:'gear'}];
jobs.forEach(job=>{job.layers=layerCount(job);const match=job.time.match(/(?:(\d+)h)?\s*(?:(\d+)m)?/);job.realSeconds=(Number(match?.[1]||0)*60+Number(match?.[2]||0))*60});
const colors=['#2878dd','#dd7954','#a2b79c','#e6d9bd'], viewport=document.querySelector('#viewport'), canvas=document.querySelector('#scene');
const low=Boolean(window.websim?.lowGpu), renderer=new THREE.WebGLRenderer({canvas,antialias:!low,alpha:false,powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(devicePixelRatio||1,low?1:1.6));renderer.shadowMap.enabled=!low;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.08;
const scene=new THREE.Scene();scene.background=new THREE.Color('#c7ceca');scene.fog=new THREE.Fog('#c7ceca',10,22);
const camera=new THREE.PerspectiveCamera(35,1,.1,140),target=new THREE.Vector3(0,2.02,0);let orbit={theta:.72,phi:1.12,radius:10.5};
function cameraMove(){orbit.phi=THREE.MathUtils.clamp(orbit.phi,.32,1.48);camera.position.set(target.x+orbit.radius*Math.sin(orbit.phi)*Math.sin(orbit.theta),target.y+orbit.radius*Math.cos(orbit.phi),target.z+orbit.radius*Math.sin(orbit.phi)*Math.cos(orbit.theta));camera.lookAt(target)}cameraMove();
const mat=(c,r=.5,metal=.05,e={})=>new THREE.MeshStandardMaterial({color:c,roughness:r,metalness:metal,...e});
const M={frame:mat('#333c3d',.38,.72),edge:mat('#647170',.32,.68),dark:mat('#202829',.45,.42),glass:mat('#aac8c7',.22,.24,{transparent:true,opacity:.15,side:THREE.DoubleSide}),metal:mat('#c1c6bd',.28,.78),black:mat('#161c1d',.44,.35),wall:mat('#abb5b0',.92),shelf:mat('#7c786e',.67),desk:mat('#a08c72',.72)};
scene.add(new THREE.HemisphereLight('#f3f4e8','#626763',2));const key=new THREE.DirectionalLight('#fff1d9',3.1);key.position.set(-4,8,5);key.castShadow=!low;key.shadow.mapSize.set(1024,1024);scene.add(key);const fill=new THREE.DirectionalLight('#c4dcff',1.35);fill.position.set(5,5,-4);scene.add(fill);const lamp=new THREE.PointLight('#ffbb78',42,8,2);lamp.position.set(-3.2,4.2,2.5);scene.add(lamp);
function mesh(g,m,p=scene,pos=[0,0,0],cast=true){const o=new THREE.Mesh(g,m);o.position.set(...pos);o.castShadow=cast&&!low;o.receiveShadow=!low;p.add(o);return o}
function box(p,pos,size,m,cast=true){return mesh(new THREE.BoxGeometry(...size),m,p,pos,cast)}
function cyl(p,pos,rt,rb,h,m,n=32,cast=true){return mesh(new THREE.CylinderGeometry(rt,rb,h,n),m,p,pos,cast)}
let spoolWindingMaterial;function spool(p,x,y,z,color){const flange=mat('#3c4543',.42,.35);spoolWindingMaterial=mat(color,.34,.08);for(const [r,h,zz,material] of [[.12,.5,0,mat('#222827',.58,.2)],[.36,.39,0,spoolWindingMaterial],[.48,.05,-.23,flange],[.48,.05,.23,flange]]){const o=cyl(p,[x,y,z+zz],r,r,h,material,48,false);o.rotation.x=Math.PI/2}return spoolWindingMaterial}
function room(){
 const floor=mesh(new THREE.PlaneGeometry(30,24),mat('#8d9993',.83),scene,[0,.18,0],false);floor.rotation.x=-Math.PI/2;box(scene,[0,-.16,0],[13,.65,8],M.desk,false);box(scene,[0,4.25,-4.4],[18,9,.24],M.wall,false);box(scene,[0,3.6,-3.9],[7.8,.12,.52],M.shelf,false);
 for(let i=0;i<4;i++){let x=-2.8+i*1.85;cyl(scene,[x,3.92,-3.85],.39,.39,.12,mat(i===1?'#c9a28c':'#718178',.66),48,false).rotation.z=Math.PI/2;cyl(scene,[x,3.92,-3.77],.3,.3,.025,mat('#bec5b5',.67),48,false).rotation.z=Math.PI/2}
 for(let i=0;i<3;i++){let x=-4.1+i*1.2;box(scene,[x,.35,-1.9],[.72,.42,.55],mat('#596a69',.66),false);box(scene,[x,.57,-1.6],[.75,.035,.05],mat('#c7b392',.6),false)}
 box(scene,[-4.1,2.45,-3.9],[2.3,.08,.12],M.edge,false);for(let i=0;i<6;i++)cyl(scene,[-5+i*.36,2.26,-3.88],.035,.035,.35,M.metal,10,false);
 box(scene,[-4.15,1.92,-3.8],[.12,.56,.14],mat('#d18c5e',.47),false);box(scene,[-3.35,1.93,-3.8],[.11,.42,.12],mat('#d7d1b9',.45),false);
 box(scene,[0,-.5,2.85],[13,.12,.14],mat('#695d4e',.68),false);for(let i=-2;i<=2;i++){box(scene,[i*1.3,-.39,2.76],[1.12,.2,.035],mat('#887760',.66),false);box(scene,[i*1.3,-.37,2.72],[.18,.025,.035],M.metal,false)}
}room();
const printer=new THREE.Group();scene.add(printer);const bottom=.52,top=4.02;
box(printer,[0,.55,0],[4.45,.18,3.18],M.frame);for(const z of [-1.46,1.46])box(printer,[0,4.04,z],[4.4,.15,.16],M.frame);for(const x of [-2.1,2.1])box(printer,[x,4.04,0],[.16,.15,2.9],M.frame);
for(const x of [-2,2])for(const z of [-1.34,1.34]){box(printer,[x,(bottom+top)/2,z],[.13,top-bottom,.13],M.edge);box(printer,[x,.68,z],[.24,.26,.24],M.dark);box(printer,[x,3.88,z],[.22,.23,.22],M.dark);cyl(printer,[x,2.31,z],.026,.026,top-bottom,M.metal,12,false)}
const bedGroup=new THREE.Group();printer.add(bedGroup);box(bedGroup,[0,.83,0],[3.7,.18,2.55],M.dark);box(bedGroup,[0,.96,0],[3.38,.12,2.35],mat('#303b3b',.26,.35));
const plate=mesh(new THREE.PlaneGeometry(3.18,2.15),mat('#bcc5be',.3,.18),bedGroup,[0,1.026,0],false);plate.rotation.x=-Math.PI/2;
for(let x=-1.35;x<=1.36;x+=.15)box(bedGroup,[x,1.03,0],[.012,.003,2.08],mat('#66716f',.7),false);for(let z=-.9;z<=.91;z+=.15)box(bedGroup,[0,1.031,z],[3.02,.003,.012],mat('#66716f',.7),false);
for(const x of [-1.42,1.42])for(const z of [-.8,.8])cyl(bedGroup,[x,.74,z],.12,.12,.09,M.metal,24);
for(const x of [-1.93,1.93])box(printer,[x,2.3,0],[.018,2.65,2.28],M.glass,false);
spool(printer,-1.48,3.33,-1.46,'#2878dd');const path=new THREE.CatmullRomCurve3([new THREE.Vector3(-1.48,3.33,-1.18),new THREE.Vector3(-1.48,3.8,-.92),new THREE.Vector3(-.2,3.85,-.92),new THREE.Vector3(0,3.75,-.92)]);const filamentPath=mesh(new THREE.TubeGeometry(path,32,.022,8,false),mat('#2878dd',.28,.15),printer,[0,0,0],false);
for(const x of [-1.63,1.63]){cyl(printer,[x,2.35,-.85],.047,.047,2.82,M.metal,18,false);cyl(printer,[x,2.35,.75],.04,.04,2.82,M.metal,16,false)}
const gantry=box(printer,[0,2.4,-.85],[3.56,.13,.15],M.edge);for(const z of [-.78,-.92]){const rod=cyl(printer,[0,2.4,z],.045,.045,3.55,M.metal,20,false);rod.rotation.z=Math.PI/2;gantry.add(rod);rod.position.set(0,0,z+.85)}
const toolhead=new THREE.Group();printer.add(toolhead);box(toolhead,[0,-.16,0],[.48,.4,.48],mat('#515e5c',.38,.55));box(toolhead,[0,-.39,0],[.32,.14,.34],M.dark);box(toolhead,[0,-.38,.22],[.11,.08,.08],mat('#df985c',.39,.25));cyl(toolhead,[0,-.62,0],.13,.034,.32,M.metal,28);cyl(toolhead,[0,-.79,0],.034,.009,.08,mat('#e9ac60',.3,.5),20);const glow=mesh(new THREE.SphereGeometry(.055,12,10),new THREE.MeshBasicMaterial({color:'#ff9f50'}),toolhead,[0,-.84,0],false);const hotlight=new THREE.PointLight('#ff9d47',1.4,1.5,2);hotlight.position.set(0,-.83,.1);toolhead.add(hotlight);
box(printer,[1.72,.98,1.51],[.42,.36,.09],M.dark);box(printer,[1.72,.99,1.56],[.28,.12,.012],mat('#7b9c87',.3,.12,{emissive:'#16251d',emissiveIntensity:.45}),false);for(const x of [-1.7,1.7])for(const z of [-1.2,1.2])cyl(printer,[x,.33,z],.16,.16,.34,mat('#23292a',.6,.22),24);for(const x of [-1.7,-1.25,1.25,1.7])cyl(printer,[x,.64,1.61],.035,.035,.018,M.metal,12,false).rotation.x=Math.PI/2;
const printRoot=new THREE.Group();bedGroup.add(printRoot);printRoot.position.set(0,1.055,0);let printModel=null,filamentMats=[],depositMesh=null,gcodeSegments=[];const instanceDummy=new THREE.Object3D();
function filament(hex){return new THREE.MeshPhysicalMaterial({color:hex,roughness:.29,metalness:.06,clearcoat:.12,clearcoatRoughness:.42})}
function fmesh(g,material,parent=printModel,pos=[0,0,0]){const o=mesh(g,material,parent,pos,true);o.userData.filament=true;filamentMats.push(material);return o}
function clearDeposit(){if(depositMesh){printRoot.remove(depositMesh);depositMesh.geometry.dispose();depositMesh.material.dispose();depositMesh=null}gcodeSegments=[]}
function clearModel(){clearDeposit();if(printModel){printRoot.remove(printModel);const materials=new Set();printModel.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material)materials.add(o.material);if(o.userData.sourceMaterial)materials.add(o.userData.sourceMaterial);if(o.userData.ghostMaterial)materials.add(o.userData.ghostMaterial)});materials.forEach(m=>m.dispose());printModel=null}}
function gear(material){const shape=new THREE.Shape(),teeth=14;for(let i=0;i<teeth*4;i++){const a=i*Math.PI*2/(teeth*4),r=(i%4===0||i%4===3)?.43:.52,x=Math.cos(a)*r,z=Math.sin(a)*r;if(!i)shape.moveTo(x,z);else shape.lineTo(x,z)}shape.closePath();const hole=new THREE.Path();hole.absarc(0,0,.13,0,Math.PI*2,true);shape.holes.push(hole);const g=new THREE.ExtrudeGeometry(shape,{depth:.17,bevelEnabled:true,bevelSegments:2,steps:1,bevelSize:.025,bevelThickness:.025,curveSegments:2});g.rotateX(-Math.PI/2);fmesh(g,material,printModel,[0,.1,0]);const other=fmesh(g.clone(),filament('#d88a57'),printModel,[.38,.08,.3]);other.rotation.y=.22;cyl(printModel,[0,.28,0],.1,.1,.32,mat('#454d4b',.45,.55),24)}
function makeModel(job,color){clearModel();filamentMats=[];printModel=new THREE.Group();printRoot.add(printModel);const body=filament(color),accent=filament(new THREE.Color(color).multiplyScalar(.78).getStyle());
 if(job.kind==='custom'||job.kind==='lib'){for(const g of job.geometries||[])fmesh(g.clone(),body,printModel)}else if(job.kind==='rocket'){
  fmesh(new THREE.CylinderGeometry(.25,.29,.86,36),body,printModel,[0,.46,0]);fmesh(new THREE.ConeGeometry(.25,.38,36),body,printModel,[0,1.08,0]);fmesh(new THREE.CylinderGeometry(.06,.06,.08,20),accent,printModel,[0,.05,0]);
  for(let i=0;i<3;i++){const s=new THREE.Shape();s.moveTo(0,0);s.lineTo(.32,.03);s.lineTo(.23,.42);s.lineTo(.09,.34);s.closePath();const g=new THREE.ExtrudeGeometry(s,{depth:.075,bevelEnabled:true,bevelSegments:1,steps:1,bevelSize:.025,bevelThickness:.025});g.translate(0,.1,-.0375);fmesh(g,accent,printModel,[0,0,0]).rotation.y=i*Math.PI*2/3}
  const ring=fmesh(new THREE.TorusGeometry(.09,.035,10,28),filament('#e5d9bc'),printModel,[0,.67,.245]);
 }else if(job.kind==='vase'){
  const points=[[.02,.03],[.27,.03],[.39,.08],[.46,.2],[.52,.42],[.58,.65],[.53,.82],[.43,1.02],[.31,1.2],[.27,1.4],[.29,1.48],[.22,1.48],[.21,1.38],[.25,1.2],[.36,1],[.46,.8],[.49,.64],[.43,.44],[.37,.25],[.30,.16],[.02,.16]].map(p=>new THREE.Vector2(...p));fmesh(new THREE.LatheGeometry(points,56),body,printModel);
 }else if(job.kind==='robot'){
  fmesh(new THREE.CylinderGeometry(.28,.34,.44,24),body,printModel,[0,.32,0]);fmesh(new THREE.CapsuleGeometry(.27,.34,6,18),body,printModel,[0,.9,0]);fmesh(new THREE.SphereGeometry(.22,24,18),accent,printModel,[0,1.25,0]);
  for(const x of [-.34,.34]){fmesh(new THREE.CylinderGeometry(.1,.1,.12,20),accent,printModel,[x,.96,0]).rotation.z=Math.PI/2;fmesh(new THREE.CapsuleGeometry(.085,.32,4,12),body,printModel,[x*1.12,.58,0]);fmesh(new THREE.BoxGeometry(.23,.13,.31),accent,printModel,[x*1.14,.12,.02]);fmesh(new THREE.SphereGeometry(.08,18,14),accent,printModel,[x*1.16,.79,0])}
  for(const x of [-.075,.075])fmesh(new THREE.SphereGeometry(.028,12,10),filament('#253235'),printModel,[x,1.28,.2]);fmesh(new THREE.CylinderGeometry(.045,.045,.22,14),accent,printModel,[0,1.51,0]);
 }else if(job.kind==='planter'){
  const points=[[.35,0],[.39,.05],[.48,.52],[.53,.58],[.53,.68],[.44,.68],[.42,.57],[.33,.12],[.3,.09]].map(p=>new THREE.Vector2(...p));fmesh(new THREE.LatheGeometry(points,6),body,printModel);mesh(new THREE.CylinderGeometry(.4,.36,.06,6),mat('#493d31',.94),printModel,[0,.56,0]);
  for(let i=0;i<7;i++){const a=i*Math.PI*2/7,r=i===0?0:.15,leaf=fmesh(new THREE.ConeGeometry(.12,.48,12),mat('#748e68',.76,.02),printModel,[Math.cos(a)*r,.87,Math.sin(a)*r]);leaf.rotation.z=Math.cos(a)*-.48;leaf.rotation.x=Math.sin(a)*.48}fmesh(new THREE.ConeGeometry(.1,.42,12),mat('#98ae78',.7,.01),printModel,[0,.92,0]);
 }else gear(body);
 printModel.scale.y=1;return job.height;
}
let studioOpen=false,active=0,color='#2878dd',height=jobs[0].height,progress=0,state='ready',collected=0,credits=480,spoolLeft=248,elapsed=0,printMode='real',printDuration=0;const quickDuration=38;
function durationFor(job){return printMode==='real'?job.realSeconds:quickDuration}
function formatClock(seconds){seconds=Math.max(0,Math.ceil(seconds));if(seconds<60)return seconds+'s';const hours=Math.floor(seconds/3600),minutes=Math.ceil((seconds%3600)/60);return hours?hours+'h '+minutes+'m':minutes+'m'}
const fillbar=document.querySelector('#progress-fill'),pct=document.querySelector('#percent'),stateText=document.querySelector('#job-state'),button=document.querySelector('#print-button'),buttonText=document.querySelector('#button-label'),buttonCost=document.querySelector('#button-cost');let toastTimer;
function toast(text){const t=document.querySelector('#toast');t.textContent=text;t.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.classList.remove('show'),2200)}
function updateUI(){const j=jobs[active],n=Math.floor(progress*100);fillbar.style.width=n+'%';pct.textContent=n+'%';document.querySelector('#selected-name').textContent=j.name;document.querySelector('#queue-count').textContent=String(jobs.length).padStart(2,'0');document.querySelector('#badge-kind').textContent=j.kind==='custom'?'GCODE':'STL';document.querySelector('#file-weight').textContent=j.grams;document.querySelector('#file-layers').textContent=j.layers;document.querySelector('#file-time').textContent=j.time;document.querySelector('#time-estimate').textContent=state==='printing'||state==='paused'?'LAYER '+Math.max(1,Math.floor(progress*j.layers))+' / '+j.layers+' · '+formatClock(printDuration-elapsed)+' LEFT':(printMode==='real'?'REAL EST. '+j.time.toUpperCase():'QUICK EST. 38S');document.querySelectorAll('.speed-option').forEach(option=>{const activeOption=option.dataset.mode===printMode;option.classList.toggle('active',activeOption);option.setAttribute('aria-pressed',String(activeOption))});document.querySelector('#spool-left').textContent=spoolLeft;document.querySelector('#credits').textContent=credits;document.querySelector('#collection-count').innerHTML='COLLECTION <b>'+collected+'</b>';const base=j.nozzleTemp||205,temp=state==='printing'?Math.round(base+10*Math.sin(elapsed*1.8)):base;document.querySelector('#panel-bed').textContent=j.bedTemp||60;document.querySelector('#panel-temp').textContent=temp;document.querySelector('#temp').textContent=temp+'°';
 if(state==='ready'||state==='empty'){stateText.textContent=state==='empty'?'BUILD PLATE CLEAR':(isBuilt()?'READY TO PRINT':'ASSEMBLY REQUIRED');buttonText.textContent=isBuilt()?'START PRINT':'BUILD PRINTER';buttonCost.textContent='− '+j.grams+'g'}else if(state==='printing'){stateText.textContent='PRINTING · LAYER BY LAYER';buttonText.textContent='PAUSE PRINT';buttonCost.textContent=''}else if(state==='paused'){stateText.textContent='PRINT PAUSED';buttonText.textContent='RESUME PRINT';buttonCost.textContent=''}else{stateText.textContent='PRINT COMPLETE';buttonText.textContent='COLLECT PRINT';buttonCost.textContent='+ 42 CR'}
}
function drawJobs(){const list=document.querySelector('#job-list');list.replaceChildren();if(libCat!=='demo'){drawLib(list);return}jobs.forEach((j,i)=>{const b=document.createElement('button');b.type='button';b.className='job-card'+(i===active?' selected':'');b.setAttribute('aria-pressed',String(i===active));b.setAttribute('aria-label','Select '+j.name);const img=document.createElement('img');img.src=j.image;img.alt='';const label=document.createElement('span');label.textContent=j.short;b.append(img,label);b.addEventListener('click',()=>{if(state==='printing'||state==='paused'){toast('Finish this print before changing files.');return}active=i;progress=0;state='ready';bedGroup.position.z=0;height=makeModel(jobs[active],color);setGhost(printModel,true);drawJobs();updateUI()});list.append(b)})}
drawJobs();height=makeModel(jobs[0],color);setGhost(printModel,true);updateUI();
document.querySelectorAll('.color-chip').forEach(chip=>chip.addEventListener('click',()=>{if(state==='printing'||state==='paused'){toast('Finish the current print to change filament.');return}color=chip.dataset.color;if(spoolWindingMaterial)spoolWindingMaterial.color.set(color);filamentPath.material.color.set(color);document.querySelectorAll('.color-chip').forEach(c=>c.classList.toggle('active',c===chip));height=makeModel(jobs[active],color);setGhost(printModel,true);if(state==='complete')state='ready';updateUI()}));
button.addEventListener('click',()=>{if(!isBuilt()){openAssembly(updateUI);return}if((state==='ready'||state==='empty')&&jobs[active].kind==='lib'){sliceLib(jobs[active],true);return}
 if(state==='printing'){state='paused';updateUI();return}if(state==='paused'){state='printing';updateUI();return}
 if(state==='complete'){collected++;credits+=42;progress=0;state='ready';height=makeModel(jobs[active],color);setGhost(printModel,true);bedGroup.position.z=0;updateUI();toast('Print collected · 42 credits added');return}
 const job=jobs[active];if(spoolLeft<job.grams){toast('Needs '+job.grams+' g but only '+spoolLeft+' g left — tap FILAMENT to buy a spool.');return}spoolLeft-=job.grams;elapsed=0;progress=0;printDuration=durationFor(job);state='printing';bedGroup.position.z=0;const path=createPrintPath(job,color);gcodeSegments=path.segments;depositMesh=path.mesh;printRoot.add(depositMesh);if(printModel)printModel.scale.y=1;setGhost(printModel,true);if(spoolWindingMaterial)spoolWindingMaterial.color.set(color);filamentPath.material.color.set(color);updateUI();
});
/* ---------- Print Studio / G-code files ---------- */
const geomCache=new Map(),printing=()=>state==='printing'||state==='paused';
function savedMachine(){try{return effectiveMachine(findMachine(JSON.parse(localStorage.getItem('printlab.studio.machine'))))}catch{return effectiveMachine(findMachine('k1'))}}
function placeholderThumb(){const c=document.createElement('canvas');c.width=c.height=160;const x=c.getContext('2d');x.fillStyle='#e9ece4';x.fillRect(0,0,160,160);for(let i=0;i<9;i++){x.fillStyle=i%2?'#7fa05f':'#9bbb7d';const w=96-Math.abs(i-4)*6;x.fillRect(80-w/2,112-i*9,w,7)}x.fillStyle='#31413b';x.font='700 15px monospace';x.textAlign='center';x.fillText('G-CODE',80,140);return c.toDataURL()}
function jobFromGcode(name,text,extra={}){
 const info=analyzeGcode(text);if(!(info.filamentMm>0)||!(info.height>0))throw new Error('no printable moves');
 let origin;if(extra.bed)origin=[extra.bed[0]/2,extra.bed[1]/2];else if(info.bed)origin=[info.bed[0]/2,info.bed[1]/2];else if(info.minX>=-1&&info.minY>=-1){const m=savedMachine();origin=[m.bed[0]/2,m.bed[1]/2]}else origin=[0,0];
 const secs=Math.max(30,info.seconds||600);
 return{id:'job'+Date.now().toString(36),name:name.slice(0,40),short:name.slice(0,9),image:extra.image||placeholderThumb(),grams:Math.max(1,Math.round(info.grams)),layers:Math.max(1,info.layers),time:fmtDuration(secs),realSeconds:secs,height:info.height/100,kind:'custom',gcode:text,origin,flipY:true,
  nozzleTemp:extra.nozzleTemp||info.nozzleTemp||210,bedTemp:extra.bedTemp||info.bedTemp||60,geometries:extra.geometries,machine:extra.machine||info.machine||'',sdId:extra.sdId,source:extra.source||'file'};
}
function addJob(job){
 jobs.push(job);if(job.sdId&&job.geometries)geomCache.set(job.sdId,job.geometries);
 if(printing()){drawJobs();updateUI();toast('Added to the queue — finish the current print first.');return}
 active=jobs.length-1;progress=0;state='ready';bedGroup.position.z=0;height=makeModel(jobs[active],color);setGhost(printModel,true);drawJobs();updateUI();
 toast('Loaded '+job.name+' · '+job.layers+' layers · '+job.time);
}
const studio=createStudio({toast,onOpen:open=>{studioOpen=open},onSend:addJob});
document.querySelector('#open-studio').addEventListener('click',()=>{const j=jobs[active];studio.open({color,addKind:j&&j.kind!=='custom'?j.kind:null})});
const gcodeInput=document.querySelector('#gcode-input');
document.querySelector('#load-gcode').addEventListener('click',()=>{if(printing()){toast('Finish this print before loading a file.');return}gcodeInput.click()});
gcodeInput.addEventListener('change',async()=>{const f=gcodeInput.files[0];gcodeInput.value='';if(!f)return;
 try{addJob(jobFromGcode(f.name.replace(/\.[^.]+$/,''),await f.text(),{source:'file'}))}catch{toast('That does not look like a printable G-code file.')}});
document.querySelector('#open-sd').addEventListener('click',()=>openSd({toast,onLoad:(f,text)=>{if(printing()){toast('Finish this print before loading a file.');return}
 try{addJob(jobFromGcode(f.name,text,{image:f.thumb,bed:f.bed,nozzleTemp:f.nozzleTemp,bedTemp:f.bedTemp,machine:f.machine,sdId:f.id,geometries:geomCache.get(f.id),source:'sd'}))}catch{toast('That file has no printable moves.')}}}));
const buySpool=()=>{if(credits<60){toast('You need 60 credits for a new spool.');return}credits-=60;spoolLeft=Math.min(1000,spoolLeft+250);updateUI();toast('Fresh 250 g spool loaded · −60 credits')};
const spoolStat=document.querySelector('#spool-stat');spoolStat.addEventListener('click',buySpool);spoolStat.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();buySpool()}});
/* ---------- Print farm: many machines, one shared workshop ---------- */
const farm=createFarm(scene),hemi=scene.children.find(o=>o.isHemisphereLight),baseObjs=scene.children.filter(o=>!o.isLight&&o!==farm.root);
const baseLook={bg:scene.background.clone(),fog:scene.fog.clone(),hemi:hemi?hemi.intensity:2,key:key.intensity,shadow:key.castShadow};
const careMul=[],fleet=[],liveSnap={},view=[];let cur=0,farmCfgId=null,farmLast=0,lastClick={i:-1,t:0},mvCam=null;
try{farmCfgId=localStorage.getItem('printlab.farm.cfg')}catch{}
const $=s=>document.querySelector(s),ui=$('#farm-ui'),tip=$('#farm-tip'),picker=$('#farm-picker'),ray=new THREE.Raycaster(),ndc=new THREE.Vector2();
function newMachine(i){
 const a=i%jobs.length>4?i%5:i%5,m={active:a,color:colors[i%4],height:jobs[a].height,progress:0,state:'ready',elapsed:0,printDuration:0,spoolLeft:248,printModel:null,filamentMats:[],depositMesh:null,gcodeSegments:[]};
 const r=((i+7)*2654435761>>>0)%100,job=jobs[a];
 if(r<34){m.state='printing';m.progress=.08+(r*7%80)/100;m.printDuration=durationFor(job);m.elapsed=m.progress*m.printDuration;m.spoolLeft-=job.grams}
 else if(r<44){m.state='complete';m.progress=1;m.printDuration=durationFor(job);m.elapsed=m.printDuration;m.spoolLeft-=job.grams}
 return m}
const getM=i=>fleet[i]||(fleet[i]=newMachine(i));
function dropDeposit(m){if(m.depositMesh){m.depositMesh.geometry.dispose();m.depositMesh.material.dispose();m.depositMesh=null}m.gcodeSegments=[]}
function dropModel(m){dropDeposit(m);if(m.printModel){m.printModel.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material)o.material.dispose()});m.printModel=null}m.filamentMats=[]}
function saveReg(m){Object.assign(m,{active,color,height,progress,state,elapsed,printDuration,spoolLeft,printModel,filamentMats,depositMesh,gcodeSegments});if(printModel)printRoot.remove(printModel);if(depositMesh)printRoot.remove(depositMesh);printModel=null;depositMesh=null;filamentMats=[];gcodeSegments=[]}
function loadReg(m){
 active=m.active;color=m.color;progress=m.progress;state=m.state;elapsed=m.elapsed;printDuration=m.printDuration;spoolLeft=m.spoolLeft;bedGroup.position.z=0;
 printModel=null;depositMesh=null;filamentMats=[];gcodeSegments=[];
 if(m.printModel){printModel=m.printModel;filamentMats=m.filamentMats;printRoot.add(printModel);height=m.height}else{height=makeModel(jobs[active],color);setGhost(printModel,true)}
 if(state!=='ready'&&state!=='empty'){
  const job=jobs[active];depositMesh=m.depositMesh;gcodeSegments=m.gcodeSegments;
  if(!depositMesh){const p=createPrintPath(job,color);gcodeSegments=p.segments;depositMesh=p.mesh}
  printRoot.add(depositMesh);
  if(state==='complete'){depositMesh.count=job.kind==='custom'&&!(job.geometries&&job.geometries.length)?gcodeSegments.length:0;setGhost(printModel,false)}else{depositMesh.count=Math.floor(progress*gcodeSegments.length);setGhost(printModel,true)}
 }
 if(spoolWindingMaterial)spoolWindingMaterial.color.set(color);filamentPath.material.color.set(color);
 document.querySelectorAll('.color-chip').forEach(c=>c.classList.toggle('active',c.dataset.color===color));
 m.printModel=m.depositMesh=null;
}
function selectMachine(i){if(i!==cur){saveReg(getM(cur));loadReg(getM(i));cur=i;drawJobs();updateUI()}farm.setSelected(cur);farmHud();refreshFil()}
const ftypeOf=i=>(window.Supplies&&Supplies.typeById[getM(i).ftype])||(window.Supplies&&Supplies.types[0])||{name:'PLA',nozzle:205,bed:60,abr:0,diff:1,flex:0,enc:0,id:'f0'};
function refreshFil(){const t=ftypeOf(cur),l=document.querySelector('.material-line .selected-label');if(l)l.textContent='FILAMENT · '+t.name.toUpperCase();const a=document.querySelector('#panel-temp'),b=document.querySelector('#panel-bed');if(a)a.textContent=t.nozzle;if(b)b.textContent=t.bed}
function applyFilament(i,t,hex,cost){const busy=i===cur?printing():['printing','paused'].includes(getM(i).state);if(busy){toast('Finish the current print before changing filament.');return false}
 getM(i).ftype=t.id;careAct(i,'spool',Math.min(1000,(i===cur?spoolLeft:getM(i).spoolLeft)+250));careAct(i,'color',hex);if(i===cur&&spoolWindingMaterial)spoolWindingMaterial.color.set(hex);refreshFil();toast(t.name+' loaded ('+Math.round(cost)+' CR)');return true}
function filLib(i){if(!window.Supplies)return;const busy=i===cur?printing():['printing','paused'].includes(getM(i).state);if(busy){toast('Finish the current print before changing filament.');return}
 Supplies.open('filament',{money:n=>n+' CR',typeId:getM(i).ftype,colorHex:i===cur?color:getM(i).color,spoolKg:.25,priceScale:.4,action:'Buy 250 g spool & load',spend:c=>{if(credits<c){toast('Not enough credits ('+c+' CR needed)');return false}credits-=c;updateUI();return true},onChoose:({type,color:c,cost})=>applyFilament(i,type,c.hex,cost)})}
function toolbox(){if(!window.Supplies)return;Supplies.open('tools',{money:n=>Math.round(n)+' CR',spend:c=>{c=Math.round(c);if(credits<c){toast('Not enough credits ('+c+' CR needed)');return false}credits-=c;updateUI();return true}})}
document.querySelector('#open-fil').addEventListener('click',()=>filLib(cur));document.querySelector('#open-tools').addEventListener('click',toolbox);
function syncLive(){liveSnap.state=state;liveSnap.progress=progress;liveSnap.color=color;liveSnap.spoolLeft=spoolLeft;liveSnap.active=active}
function snap(i){if(i===cur){syncLive();return liveSnap}return getM(i)}
function farmTick(dt,now){
 const n=farm.count;if(!n)return;
 for(let i=0;i<n;i++){if(i===cur)continue;const m=fleet[i];if(!m||m.state!=='printing')continue;m.elapsed+=dt*(careMul[i]??1);m.progress=Math.min(1,m.elapsed/m.printDuration);if(m.depositMesh)m.depositMesh.count=Math.floor(m.progress*m.gcodeSegments.length);if(m.progress>=1){m.state='complete';if(m.depositMesh){const j=jobs[m.active];m.depositMesh.count=j.kind==='custom'&&!(j.geometries&&j.geometries.length)?m.gcodeSegments.length:0}}}
 if(viewMode!=='farm')return;
 for(let i=0;i<n;i++)view[i]=snap(i);farm.update(view,now/1000);
 if(now-farmLast>300){farmLast=now;farmHud()}
}
const STATE_TXT={ready:'READY',printing:'PRINTING',paused:'PAUSED',complete:'DONE',empty:'READY'};
function farmHud(force){
 const n=farm.count;if(!n||!farm.cfg)return;let p=0,r=0,d=0;for(let i=0;i<n;i++){const s=snap(i).state;if(s==='printing'||s==='paused')p++;else if(s==='complete')d++;else r++}
 $('#fs-print').textContent=p;$('#fs-ready').textContent=r;$('#fs-done').textContent=d;$('#farm-name').textContent=farm.cfg.name.toUpperCase();
 const s=snap(cur);$('#farm-sel').textContent='MACHINE '+String(cur+1).padStart(2,'0')+' / '+String(n).padStart(2,'0')+(cur===0?' · YOURS':'')+' · '+STATE_TXT[s.state||'ready']+(s.state==='printing'?' '+Math.floor(s.progress*100)+'%':'');
 $('.scene-label span:nth-child(2)').textContent=viewMode==='farm'?'FARM · '+farm.cfg.name.toUpperCase():'FDM PRINTER';
 $('.scene-label .muted').textContent=viewMode==='farm'?String(n)+' MACHINES':(farm.cfg?'UNIT '+String(cur+1).padStart(2,'0')+'/'+String(n).padStart(2,'0'):'MK. II');
}
function pointerRay(e){const r=canvas.getBoundingClientRect();ndc.set((e.clientX-r.left)/r.width*2-1,-((e.clientY-r.top)/r.height)*2+1);ray.setFromCamera(ndc,camera);return farm.pick(ray)}
function farmHover(e){if(e.target.closest('button,.farm-ui'))return;const i=pointerRay(e);farm.setHover(i);if(i<0){tip.hidden=true;return}const s=snap(i),j=jobs[s.active];tip.hidden=false;tip.textContent='#'+String(i+1).padStart(2,'0')+(i===0?' (yours)':'')+' · '+j.short+' · '+(STATE_TXT[s.state]||'READY')+(s.state==='printing'?' '+Math.floor(s.progress*100)+'%':'');
 const r=viewport.getBoundingClientRect();tip.style.left=Math.min(r.width-170,e.clientX-r.left+14)+'px';tip.style.top=(e.clientY-r.top+14)+'px'}
function farmClick(e){const i=pointerRay(e);if(i<0)return;const now=performance.now(),dbl=lastClick.i===i&&now-lastClick.t<420;lastClick={i,t:now};selectMachine(i);if(dbl)setView('machine')}
function applyFarmCam(){const c=farm.env.cam;orbit={theta:c.theta,phi:c.phi,radius:c.radius};target.set(...c.target);radLim[0]=c.minR;radLim[1]=c.maxR;cameraMove()}
function applyLook(on){if(on){const e=farm.env;scene.background=new THREE.Color(e.bg);scene.fog=new THREE.Fog(e.fog[0],e.fog[1],e.fog[2]);if(hemi)hemi.intensity=baseLook.hemi*e.sun;key.intensity=baseLook.key*Math.max(.3,e.sun);key.castShadow=false}else{scene.background=baseLook.bg;scene.fog=baseLook.fog;if(hemi)hemi.intensity=baseLook.hemi;key.intensity=baseLook.key;key.castShadow=baseLook.shadow}}
function setView(mode){
 if(mode===viewMode)return;
 if(mode==='farm'){if(!farm.count){openPicker();return}
  mvCam={orbit:{...orbit},target:target.clone()};viewMode='farm';baseObjs.forEach(o=>o.visible=false);farm.setVisible(true);applyLook(true);applyFarmCam();ui.hidden=false;$('#farm-toggle').classList.add('on');$('#farm-toggle span:last-child').textContent='MACHINE VIEW';
  $('.touch-note').innerHTML='<span>↔</span> DRAG ORBIT <i>·</i> SHIFT/RIGHT-DRAG PAN <i>·</i> DOUBLE-CLICK ENTERS';
 }else{viewMode='machine';baseObjs.forEach(o=>o.visible=true);farm.setVisible(false);applyLook(false);tip.hidden=true;if(mvCam){orbit=mvCam.orbit;target.copy(mvCam.target)}radLim[0]=7;radLim[1]=14;cameraMove();ui.hidden=true;$('#farm-toggle').classList.remove('on');$('#farm-toggle span:last-child').textContent='FARM VIEW';
  $('.touch-note').innerHTML='<span>↔</span> DRAG TO ORBIT <i>·</i> SCROLL TO ZOOM'}
 farmHud();
}
function buildFarm(id){
 const c=CONFIGS.find(x=>x.id===id)||CONFIGS[0];
 if(cur>=c.count)selectMachine(0);
 farm.build(c.id);farmCfgId=c.id;try{localStorage.setItem('printlab.farm.cfg',c.id)}catch{}
 for(let i=0;i<farm.count;i++)getM(i);farm.setSelected(cur);
 if(viewMode==='farm'){applyLook(true);applyFarmCam()}else setView('farm');
 farmHud();toast(c.name+' · '+farm.count+' machines online');
}
function drawPreview(cv,id){const x=cv.getContext('2d'),W=cv.width,H=cv.height;const th={wall:['#cfd6d2','#5d6b6a','#7ccfc4'],rack:['#3a3834','#c49a62','#6fd0a0'],mega:['#1c2430','#2c4a86','#4aa8ff'],shelf:['#0d0e10','#26292b','#ff8a3a']}[id];
 x.fillStyle=th[0];x.fillRect(0,0,W,H);const cell=(px,py,w,h)=>{x.fillStyle=th[2];x.fillRect(px,py,w,h);x.strokeStyle=th[1];x.lineWidth=1;x.strokeRect(px-.5,py-.5,w+1,h+1)};
 if(id==='mega'){for(const s of [0,1])for(let r=0;r<4;r++)for(let k=0;k<8;k++)cell(s?W*.58+r*14:W*.1+r*14,12+k*13,11,10);x.fillStyle='#e8c83a';x.fillRect(W/2-1,8,2,H-16)}
 else{const cfg=CONFIGS.find(c=>c.id===id),gw=Math.min(W-24,cfg.cols*21),gh=cfg.rows*26,ox=(W-gw)/2,oy=(H-gh)/2,cw=gw/cfg.cols;for(let r=0;r<cfg.rows;r++){x.fillStyle=th[1];x.fillRect(ox-4,oy+r*26+22,gw+8,3);for(let k=0;k<cfg.cols;k++)cell(ox+k*cw+2,oy+r*26+2,cw-4,19)}}}
function openPicker(){
 const box=$('#farm-cards');box.replaceChildren();
 CONFIGS.forEach(c=>{const b=document.createElement('button');b.type='button';b.className='farm-card'+(c.id===farmCfgId?' sel':'');const cv=document.createElement('canvas');cv.width=220;cv.height=120;drawPreview(cv,c.id);
  const t=document.createElement('strong');t.textContent=c.name;const d=document.createElement('span');d.textContent=c.blurb;const n=document.createElement('em');n.textContent=c.count+' MACHINES';b.append(cv,t,d,n);
  b.addEventListener('click',()=>{picker.hidden=true;buildFarm(c.id)});box.append(b)});
 picker.hidden=false;
}
$('#farm-toggle').addEventListener('click',()=>{if(viewMode==='farm')setView('machine');else setView('farm')});
$('#farm-change').addEventListener('click',openPicker);$('#farm-close').addEventListener('click',()=>picker.hidden=true);
$('#farm-enter').addEventListener('click',()=>setView('machine'));
$('#farm-prev').addEventListener('click',()=>selectMachine((cur-1+farm.count)%farm.count));
$('#farm-next').addEventListener('click',()=>selectMachine((cur+1)%farm.count));
$('#farm-startall').addEventListener('click',()=>{let n=0;for(let i=0;i<farm.count;i++){
 if(i===cur){if((state==='ready'||state==='empty')&&spoolLeft>=jobs[active].grams){button.click();n++}continue}
 const m=getM(i),job=jobs[m.active];if(m.state!=='ready'||m.spoolLeft<job.grams)continue;m.spoolLeft-=job.grams;m.elapsed=0;m.progress=0;m.printDuration=durationFor(job);m.state='printing';dropDeposit(m);n++}
 updateUI();farmHud();toast(n?'Started '+n+' machine'+(n>1?'s':''):'Nothing to start — machines busy or out of filament')});
$('#farm-collect').addEventListener('click',()=>{let n=0;for(let i=0;i<farm.count;i++){
 if(i===cur){if(state==='complete'){button.click();n++}continue}
 const m=getM(i);if(m.state!=='complete')continue;collected++;credits+=42;m.state='ready';m.progress=0;m.elapsed=0;dropModel(m);n++}
 updateUI();farmHud();toast(n?'Collected '+n+' print'+(n>1?'s':'')+' · +'+n*42+' credits':'No finished prints to collect')});
addEventListener('keydown',e=>{if(viewMode!=='farm'||studioOpen||!picker.hidden||e.target.closest('input,textarea'))return;if(e.key==='ArrowRight')selectMachine((cur+1)%farm.count);else if(e.key==='ArrowLeft')selectMachine((cur-1+farm.count)%farm.count);else if(e.key==='Enter')setView('machine');else if(e.key==='Escape')setView('machine')});
let dragging=false,lastX=0,lastY=0,downX=0,downY=0,panning=false,viewMode='machine';const radLim=[7,14];
viewport.addEventListener('pointerdown',e=>{if(e.target.closest('button,.farm-ui'))return;downX=e.clientX;downY=e.clientY;panning=viewMode==='farm'&&(e.button===2||e.shiftKey);dragging=true;lastX=e.clientX;lastY=e.clientY;viewport.setPointerCapture(e.pointerId)});
viewport.addEventListener('pointermove',e=>{if(!dragging){if(viewMode==='farm')farmHover(e);return}const dx=e.clientX-lastX,dy=e.clientY-lastY;lastX=e.clientX;lastY=e.clientY;if(panning){const k=orbit.radius*.0016;target.x-=Math.cos(orbit.theta)*dx*k;target.z+=Math.sin(orbit.theta)*dx*k;target.y=THREE.MathUtils.clamp(target.y+dy*k,.5,9)}else{orbit.theta-=dx*.006;orbit.phi+=dy*.005}cameraMove()});viewport.addEventListener('pointerup',e=>{const was=dragging;dragging=false;if(was&&viewMode==='farm'&&!panning&&Math.hypot(e.clientX-downX,e.clientY-downY)<5&&!e.target.closest('button,.farm-ui'))farmClick(e)});viewport.addEventListener('contextmenu',e=>{if(viewMode==='farm')e.preventDefault()});viewport.addEventListener('pointercancel',()=>dragging=false);
viewport.addEventListener('wheel',e=>{e.preventDefault();orbit.radius=THREE.MathUtils.clamp(orbit.radius+e.deltaY*(viewMode==='farm'?.02:.006),radLim[0],radLim[1]);cameraMove()},{passive:false});
document.querySelector('#reset-view').addEventListener('click',()=>{if(viewMode==='farm'){applyFarmCam();return}orbit={theta:.72,phi:1.12,radius:10.5};cameraMove()});
function fit(){const w=viewport.clientWidth,h=viewport.clientHeight;if(!w||!h)return;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix()}new ResizeObserver(fit).observe(viewport);fit();
document.querySelectorAll('.speed-option').forEach(option=>option.addEventListener('click',()=>{const next=option.dataset.mode;if(next===printMode)return;printMode=next;if(state==='printing'||state==='paused'){printDuration=durationFor(jobs[active]);elapsed=progress*printDuration}fleet.forEach((m,i)=>{if(m&&i!==cur&&(m.state==='printing'||m.state==='paused')){m.printDuration=durationFor(jobs[m.active]);m.elapsed=m.progress*m.printDuration}});updateUI()}));
let last=performance.now(),lastFrame=0;
function animate(now){requestAnimationFrame(animate);const dt=Math.max(0,(now-last)/1000);last=now;farmTick(dt,now);
 if(state==='printing'){elapsed+=dt*(careMul[cur]??1);progress=Math.min(elapsed/printDuration,1);const cursor=progress*gcodeSegments.length,index=Math.min(Math.floor(cursor),Math.max(0,gcodeSegments.length-1));if(depositMesh)depositMesh.count=index;const segment=gcodeSegments[index];if(segment){const t=Math.min(1,cursor-index),x=THREE.MathUtils.lerp(segment.a.x,segment.b.x,t),z=THREE.MathUtils.lerp(segment.a.z,segment.b.z,t),layerY=THREE.MathUtils.lerp(segment.a.y,segment.b.y,t);bedGroup.position.z=-z;toolhead.position.x=x;toolhead.position.z=0;const nozzleY=1.055+layerY;gantry.position.y=THREE.MathUtils.damp(gantry.position.y,nozzleY+.84,12,dt);toolhead.position.y=gantry.position.y}if(progress>=1){state='complete';if(depositMesh){const cj=jobs[active];depositMesh.count=cj.kind==='custom'&&!(cj.geometries&&cj.geometries.length)?gcodeSegments.length:0}bedGroup.position.z=0;setGhost(printModel,false);toolhead.position.x=0;toast('Print complete · ready to collect')}updateUI()}
 else if(state!=='paused'){gantry.position.y=THREE.MathUtils.damp(gantry.position.y,3.65,2,dt);toolhead.position.y=gantry.position.y;toolhead.position.x=Math.sin(now*.0007)*.12;toolhead.position.z=0}
 glow.material.color.set(state==='printing'?'#ff9d50':'#e6a45f');if(!studioOpen&&(!low||now-lastFrame>900)){renderer.render(scene,camera);lastFrame=now}}
requestAnimationFrame(animate);

/* ---------- Library browser: any shapes-pack object on the plate, print in one tap ---------- */
const libSel_=document.querySelector('#lib-cat'),libSearch=document.querySelector('#lib-q');
if(libSel_&&window.ShapesPack){ShapesPack.index().then(I=>{libIndex=I;libSel_.innerHTML='<option value="demo">Demo objects & my files</option>'+I.packs.map(p=>'<option value="'+p.id+'">'+(ShapesPack.icons[p.id]||'')+' '+p.name+' ('+p.count+')</option>').join('');}).catch(()=>{libSel_.parentElement.hidden=true});
 libSel_.addEventListener('change',()=>{libCat=libSel_.value;libSearch.hidden=libCat==='demo';drawJobs()});libSearch.addEventListener('input',()=>{libQ=libSearch.value.trim().toLowerCase();drawJobs()})}
function drawLib(list){
 const p=libIndex&&libIndex.packs.find(x=>x.id===libCat);if(!p){list.textContent='Loading…';return}
 list.classList.add('lib-list');const items=p.items.filter(it=>!libQ||it.name.toLowerCase().includes(libQ));
 for(const it of items.slice(0,300)){const b=document.createElement('div');b.className='job-card lib-card'+(libSel===it.id?' selected':'');b.setAttribute('role','button');b.tabIndex=0;
  const ic=document.createElement('div');ic.className='lib-ic';ic.textContent=ShapesPack.icons[p.id]||'◆';const nm=document.createElement('span');nm.textContent=it.name;const dm=document.createElement('small');dm.textContent=it.dim.map(x=>+(+x).toFixed(0)).join('×')+' mm';
  const go=document.createElement('button');go.type='button';go.className='lib-go';go.textContent='▶ PRINT';go.title='Slice and print now';
  b.append(ic,nm,dm,go);b.addEventListener('click',e=>{libPick(it,e.target===go)});list.appendChild(b)}
 if(items.length>300){const n=document.createElement('div');n.className='lib-more';n.textContent='Showing 300 of '+items.length+'. Use search to narrow.';list.appendChild(n)}
 if(!items.length)list.textContent='No matches.'}
function libJob(m,it){
 const mach=savedMachine(),bed=mach.bed,[dx,dy,dz]=m.dim,k=Math.min(1,bed[0]*.9/Math.max(dx,1e-6),bed[1]*.9/Math.max(dy,1e-6),(mach.maxZ||200)*.95/Math.max(dz,1e-6));
 const tr=new Float32Array(m.tris),cx=dx/2,cy=dy/2;for(let i=0;i<tr.length;i+=3){tr[i]=(tr[i]-cx)*k;tr[i+1]=(tr[i+1]-cy)*k;tr[i+2]=tr[i+2]*k}
 const pos=new Float32Array(tr.length);for(let i=0;i<tr.length;i+=3){pos[i]=tr[i]*.01;pos[i+1]=tr[i+2]*.01;pos[i+2]=-tr[i+1]*.01}
 const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(pos,3));geo.computeVertexNormals();
 const vol=dx*dy*dz*k*k*k*.22,grams=Math.max(1,Math.round(vol*1.24/1000)),layers=Math.max(1,Math.ceil(dz*k/.2)),secs=Math.max(120,Math.round(grams*150+layers*9));
 const c=document.createElement('canvas');c.width=c.height=160;const x=c.getContext('2d');x.fillStyle='#e9ece4';x.fillRect(0,0,160,160);x.fillStyle='#31413b';x.font='700 54px sans-serif';x.textAlign='center';x.fillText(ShapesPack.icons[it.id.split('/')[0]]||'◆',80,95);x.font='700 12px monospace';x.fillText('LIBRARY',80,138);
 return{id:'lib'+Date.now().toString(36),name:it.name.slice(0,40),short:it.name.slice(0,9),image:c.toDataURL(),grams,layers,time:'≈ '+fmtDuration(secs),realSeconds:secs,height:dz*k/100,kind:'lib',tris:tr,geometries:[geo],libItem:it.id}}
async function libPick(it,go){
 if(libBusy)return;if(printing()){toast('Finish the current print first.');return}
 libSel=it.id;let m;try{toast('Loading '+it.name+'…');m=await ShapesPack.load(it)}catch(e){toast(e.message||'Could not load the model');return}
 const last=jobs[jobs.length-1];if(last&&last.kind==='lib'&&jobs.length>5)jobs.pop();
 const job=libJob(m,it);jobs.push(job);active=jobs.length-1;progress=0;state='ready';bedGroup.position.z=0;height=makeModel(job,color);setGhost(printModel,true);drawJobs();updateUI();
 toast(go?'Slicing '+it.name+'…':'On the plate: '+it.name+' — press START PRINT to slice and print');if(go)sliceLib(job,true)}
async function sliceLib(job,thenStart){
 if(libBusy)return;libBusy=true;const mach=savedMachine(),st=document.querySelector('#job-state');
 try{const big=job.tris.length/9>60000;const r=await sliceModel(job.tris,{...DEFAULT_SETTINGS,layerHeight:big?.3:.2,infill:12},mach,mach.bed,(p,t)=>{if(st)st.textContent='SLICING · '+Math.round(p*100)+'%'});
  Object.assign(job,{kind:'custom',gcode:r.gcode,grams:Math.max(1,Math.round(r.grams)),layers:r.layers,time:fmtDuration(r.seconds),realSeconds:r.seconds,height:r.height/100,bed:mach.bed.slice(),origin:[mach.bed[0]/2,mach.bed[1]/2],flipY:true,nozzleTemp:DEFAULT_SETTINGS.nozzleTemp,bedTemp:DEFAULT_SETTINGS.bedTemp,machine:mach.brand+' '+mach.name,source:'library'});delete job.tris;
  if(jobs[active]===job){height=makeModel(job,color);setGhost(printModel,true)}drawJobs();updateUI();libBusy=false;
  if(thenStart&&jobs[active]===job)button.click()}
 catch(e){libBusy=false;toast(e.message||'Slicing failed');updateUI()}}


/* ---------- export zip + real printer ---------- */
function jobTris(){
 const job=jobs[active];if(!printModel)return null;printModel.updateMatrixWorld(true);const inv=new THREE.Matrix4().copy(printModel.matrixWorld).invert(),v=new THREE.Vector3(),out=[];
 printModel.traverse(o=>{if(!o.isMesh||!o.geometry||!o.geometry.attributes.position)return;const g=o.geometry,p=g.attributes.position,ix=g.index,m=new THREE.Matrix4().multiplyMatrices(inv,o.matrixWorld),n=ix?ix.count:p.count;
  for(let i=0;i<n;i++){v.fromBufferAttribute(p,ix?ix.getX(i):i).applyMatrix4(m);out.push(v.x,v.y,v.z)}});
 if(!out.length)return null;let mn=[1e9,1e9,1e9],mx=[-1e9,-1e9,-1e9];for(let i=0;i<out.length;i+=3)for(let k=0;k<3;k++){if(out[i+k]<mn[k])mn[k]=out[i+k];if(out[i+k]>mx[k])mx[k]=out[i+k]}
 const real=job.kind==='custom'||job.kind==='lib';let k=real?100:70/Math.max(mx[0]-mn[0],mx[1]-mn[1],mx[2]-mn[2],1e-6);
 const cx=(mn[0]+mx[0])/2,cz=(mn[2]+mx[2])/2,t=new Float32Array(out.length);
 for(let i=0;i<out.length;i+=3){t[i]=(out[i]-cx)*k;t[i+1]=-(out[i+2]-cz)*k;t[i+2]=(out[i+1]-mn[1])*k}
 return t}
async function jobGcode(bed){
 const job=jobs[active];if(job.kind==='custom'&&job.gcode)return job.gcode;
 const tris=jobTris();if(!tris)throw new Error('No model on the plate.');const mach=savedMachine();toast('Slicing for the real printer…');
 const r=await sliceModel(tris,{...DEFAULT_SETTINGS,layerHeight:tris.length/9>60000?.3:.2},{...mach,bed:[bed[0]||mach.bed[0],bed[1]||mach.bed[1]]},[bed[0]||mach.bed[0],bed[1]||mach.bed[1]]);return r.gcode}
document.querySelector('#open-export').addEventListener('click',async()=>{try{const job=jobs[active],t=jobTris();if(!t){toast('Put a model on the plate first.');return}
 const r=await Exporter.exportModel({name:job.name,tris:t,gcode:job.kind==='custom'?job.gcode:null,thumb:job.image,note:'Exported from the print sim'});toast('Exported '+r.files.length+' files as a zip')}catch(e){toast(e.message||'Export failed')}});
document.querySelector('#open-real').addEventListener('click',()=>{const job=jobs[active];RealPrinter.open({name:job.name,getGcode:jobGcode})});

/* ---------- care / multicam hook (care.js) ---------- */
function flyTo(i){const p=farm.slotPos(i);if(!p)return;const A0={t:target.clone(),r:orbit.radius,th:orbit.theta,ph:orbit.phi},T=new THREE.Vector3(p.x,p.y+.5,p.z);let th=farm.slotRot(i);while(th-A0.th>Math.PI)th-=2*Math.PI;while(th-A0.th<-Math.PI)th+=2*Math.PI;radLim[0]=2;const t0=performance.now();(function st(now){const k=Math.min(1,(now-t0)/700),e=k*k*(3-2*k);target.lerpVectors(A0.t,T,e);orbit.radius=A0.r+(3.4-A0.r)*e;orbit.theta=A0.th+(th-A0.th)*e;orbit.phi=A0.ph+(1.25-A0.ph)*e;cameraMove();if(k<1)requestAnimationFrame(st)})(t0)}
function careAct(i,w,v){const live=i===cur,m=getM(i),busy=live?printing():(m.state==='printing'||m.state==='paused');
 const reset=fn=>{if(live)saveReg(m);fn(m);if(live)loadReg(m);drawJobs();updateUI();farmHud()};
 const S=live?state:m.state;
 switch(w){
  case 'spool':if(live)spoolLeft=v;else m.spoolLeft=v;break;
  case 'pause':if(S==='printing'){if(live)state='paused';else m.state='paused'}break;
  case 'resume':if(S==='paused'){if(live)state='printing';else m.state='printing'}break;
  case 'cancel':reset(x=>{x.state='ready';x.progress=0;x.elapsed=0;dropModel(x)});break;
  case 'start':{const job=jobs[live?active:m.active];if(S!=='ready'&&S!=='empty')return false;if((live?spoolLeft:m.spoolLeft)<job.grams){toast('Needs '+job.grams+' g of filament');return false}
   if(live){button.click()}else{m.spoolLeft-=job.grams;m.elapsed=0;m.progress=0;m.printDuration=durationFor(job);m.state='printing';dropDeposit(m)}break}
  case 'collect':if(S!=='complete')return false;if(live)button.click();else{collected++;credits+=42;m.state='ready';m.progress=0;m.elapsed=0;dropModel(m)}break;
  case 'color':if(busy)return false;reset(x=>{x.color=v;dropModel(x)});break;
  case 'job':if(busy)return false;reset(x=>{x.active=v;dropModel(x)});break;
 }
 updateUI();farmHud();return true}
window.PFCare={filLib,toolbox,type:ftypeOf,THREE,renderer,scene,camera,canvas,jobs,farm,toast,snap,setView,fly:flyTo,act:careAct,colors,
 select:selectMachine,farmCam:applyFarmCam,
 get count(){return farm.count},get cur(){return cur},get view(){return viewMode},get credits(){return credits},
 spend(c){if(credits<c){toast('Not enough credits ('+c+' CR needed)');return false}credits-=c;updateUI();return true},
 mul:i=>careMul[i]??1,setMul:(i,v)=>{careMul[i]=v},target:()=>target,orbit:()=>orbit,
 spool:i=>i===cur?spoolLeft:getM(i).spoolLeft,job:i=>jobs[i===cur?active:getM(i).active],color:i=>i===cur?color:getM(i).color};
import('./care.js').catch(e=>console.warn('care.js',e));
