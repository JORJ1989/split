import * as THREE from 'three';
const TS=window.TS;const {A,TL,REG,ITEM}=TS;
const $=s=>document.querySelector(s);
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
let S=null;let speed=0;let acc=0;let mode='title';

// ===================== SETTINGS =====================
const DEF_KEYS={forward:'KeyW',back:'KeyS',left:'KeyA',right:'KeyD',interact:'KeyE',inventory:'KeyI',tablet:'KeyT',caseFile:'KeyJ',family:'KeyF',roster:'KeyR',cameras:'KeyV',prevCam:'BracketLeft',nextCam:'BracketRight',pause:'Space',bookmark:'KeyB',debug:'Backquote',log:'KeyL',recentre:'KeyH',swapShoulder:'Semicolon',screenshot:'KeyP',cycleTarget:'Tab',nextInmate:'KeyN',speedUp:'Equal',speedDown:'Minus',quickSave:'F5',quickLoad:'F9',minimap:'KeyM',camBookmark:'KeyK',hideHud:'KeyO',travel:'KeyY',autoWalk:'KeyU',walkToggle:'CapsLock',crouch:'KeyX',camOptions:'KeyC',sprint:'ShiftLeft',holdFF:'KeyG',unlockSkip:'Backslash',calendar:'F2',leanLeft:'KeyQ',leanRight:'KeyZ',flyUp:'KeyQ',flyDown:'KeyZ',rotL:'Comma',rotR:'Period',emotes:'F4',photo:'F8',replay:'F7',slowmo:'F6',roulette:'F10',funPanel:'F3',lookBack:'Quote',focusZoom:'Slash'};
let CFG={keys:{...DEF_KEYS},vol:0.6,music:0.5,sfx:0.7,subs:true,text:16,camSmooth:0.5,fov:0,shake:1,orbitSpeed:0.25,flyFov:60,bob:true,wallFade:true,recentre:true,topRotate:false,sideOrtho:false,thirds:true,camInfo:false,zoom:{},favs:[],areaCams:{},lastCam:1,
 scheme:'classic',captureMouse:true,sens:0.0025,sensY:1,mouseSmooth:0.2,moveSpeed:1,range:1.6,invertY:false,strafe:false,toggleSprint:false,toggleCrouch:false,tags:true,minimap:true,autosave:true,pauseOnBlur:true,
 touchSens:1,bigTouch:false,leftHanded:false,hideTouch:false,haptics:true,deadzone:0.15,padSens:2.5,reduceMotion:false,hiContrast:false,dayAnim:true,joyFixed:false,doubleTap:true,touchAccel:0.6,touchSensY:1,gyroSens:0.5,portraitOK:false,touchScale:1,touchOpacity:0.85};
try{const c=JSON.parse(localStorage.getItem('ts_cfg')||'null');if(c)CFG={...CFG,...c,keys:{...DEF_KEYS,...(c.keys||{})}};if(CFG.keys.crouch==='KeyC'){CFG.keys.crouch='KeyX';CFG.keys.camOptions='KeyC'}if(CFG.keys.swapShoulder==='KeyX'&&CFG.keys.crouch==='KeyX')CFG.keys.swapShoulder='Semicolon'}catch(e){}
function saveCfg(){try{localStorage.setItem('ts_cfg',JSON.stringify(CFG))}catch(e){}document.documentElement.style.fontSize=CFG.text+'px';if(audio.master)audio.master.gain.value=CFG.vol}
document.documentElement.style.fontSize=CFG.text+'px';

// ===================== RENDERER / SCENE =====================
const canvas=$('#c');
const renderer=new THREE.WebGLRenderer({canvas,antialias:true});
renderer.setPixelRatio(Math.min(devicePixelRatio,1.75));renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;
const scene=new THREE.Scene();scene.background=new THREE.Color(0x1a1d22);scene.fog=new THREE.Fog(0x1a1d22,30,90);
const camera=new THREE.PerspectiveCamera(65,1,0.05,900);
const auxCams=[0,1,2,3].map(()=>new THREE.PerspectiveCamera(70,1,0.05,200));
function resize(){renderer.setSize(innerWidth,innerHeight,false);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()}
addEventListener('resize',resize);resize();
const hemi=new THREE.HemisphereLight(0xdfe8ff,0x40362c,0.9);scene.add(hemi);
const sun=new THREE.DirectionalLight(0xfff2dd,1.4);sun.position.set(20,30,10);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);
Object.assign(sun.shadow.camera,{left:-40,right:40,top:40,bottom:-40,far:120});scene.add(sun);scene.add(sun.target);
const indoor=new THREE.AmbientLight(0xcfd8e0,0.35);scene.add(indoor);

function noiseTex(base,amp,lines){const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d');g.fillStyle=base;g.fillRect(0,0,128,128);
  for(let i=0;i<1400;i++){const v=Math.random()*amp;g.fillStyle=`rgba(${v>amp/2?255:0},${v>amp/2?255:0},${v>amp/2?255:0},${0.04+Math.random()*0.05})`;g.fillRect(Math.random()*128,Math.random()*128,2,2)}
  if(lines){g.strokeStyle='rgba(0,0,0,.18)';g.lineWidth=1;for(let i=0;i<=128;i+=32){g.beginPath();g.moveTo(i,0);g.lineTo(i,128);g.stroke();g.beginPath();g.moveTo(0,i);g.lineTo(128,i);g.stroke()}}
  const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.colorSpace=THREE.SRGBColorSpace;return t}
const MAT={
  wall:new THREE.MeshStandardMaterial({map:noiseTex('#c9c4b6',255,true),roughness:.9}),
  wallLow:new THREE.MeshStandardMaterial({color:0x6d7f8c,roughness:.85}),
  floor:new THREE.MeshStandardMaterial({map:noiseTex('#8d8f8c',255),roughness:.55,metalness:.05}),
  yard:new THREE.MeshStandardMaterial({map:noiseTex('#55585a',255),roughness:1}),
  grass:new THREE.MeshStandardMaterial({color:0x56703e,roughness:1}),
  steel:new THREE.MeshStandardMaterial({color:0x9aa3a8,metalness:.8,roughness:.35}),
  bars:new THREE.MeshStandardMaterial({color:0x4b5a63,metalness:.7,roughness:.4}),
  wood:new THREE.MeshStandardMaterial({color:0x7a5a3a,roughness:.7}),
  fence:new THREE.MeshStandardMaterial({color:0x8c9499,metalness:.6,roughness:.5,transparent:true,opacity:.35,side:THREE.DoubleSide}),
  mattress:new THREE.MeshStandardMaterial({color:0x2f5d7c,roughness:.95}),
  sheet:new THREE.MeshStandardMaterial({color:0xe9e6dc,roughness:1}),
  light:new THREE.MeshStandardMaterial({color:0xffffff,emissive:0xf4f8ff,emissiveIntensity:1.2}),
  table:new THREE.MeshStandardMaterial({color:0x7c8a92,metalness:.5,roughness:.5}),
  screen:new THREE.MeshStandardMaterial({color:0x111,emissive:0x2a6aa8,emissiveIntensity:.6}),
  red:new THREE.MeshStandardMaterial({color:0x9c2d2d}),
  dark:new THREE.MeshStandardMaterial({color:0x2a2a2a,roughness:.8}),
  partition:new THREE.MeshStandardMaterial({color:0x8fa5b2,roughness:.6}),
};
/*VIS1*/
// ===================== VISUAL UPGRADE: procedural materials =====================
const ANI=renderer.capabilities.getMaxAnisotropy();
const vrnd=(seed=7)=>{let s=seed>>>0;return()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296}};
function mkTex(w,h,draw,o={}){const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');draw(g,w,h);const t=new THREE.CanvasTexture(c);t.wrapS=THREE.RepeatWrapping;t.wrapT=o.clampT?THREE.ClampToEdgeWrapping:THREE.RepeatWrapping;t.colorSpace=o.data?THREE.NoColorSpace:THREE.SRGBColorSpace;t.anisotropy=ANI;if(o.repeat)t.repeat.set(...o.repeat);return t}
const L=(v)=>{v=Math.max(0,Math.min(255,v|0));return `rgb(${v},${v},${v})`};
// painted cinder-block wall: 3.2m x 3.2m tile, 16 courses of 0.2m, darker painted band on the lower ~1m
function blockWall(bump){const r=vrnd(11);return mkTex(512,512,(g,W,H)=>{
  g.fillStyle=bump?L(200):'#e6e2d8';g.fillRect(0,0,W,H);const ch=32,bw=64;
  for(let row=0;row<16;row++){const off=(row%2)*bw/2;for(let x=-bw;x<W+bw;x+=bw){const v=(r()-.5)*(bump?18:14);g.fillStyle=bump?L(200+v):`rgb(${230+v|0},${226+v|0},${216+v|0})`;g.fillRect(x+off+1,row*ch+1,bw-2,ch-2)}}
  g.strokeStyle=bump?L(70):'rgba(70,64,52,.28)';g.lineWidth=bump?2:1.5;for(let row=0;row<=16;row++){g.beginPath();g.moveTo(0,row*ch);g.lineTo(W,row*ch);g.stroke()}
  for(let row=0;row<16;row++){const off=(row%2)*bw/2;for(let x=0;x<=W+bw;x+=bw){g.beginPath();g.moveTo(x+off,row*ch);g.lineTo(x+off,row*ch+ch);g.stroke()}}
  if(!bump){// lower painted band (wainscot), rail, floor grime, scuffs, stains
   g.fillStyle='rgba(95,110,108,.42)';g.fillRect(0,H*0.70,W,H*0.30);g.fillStyle='rgba(40,48,46,.55)';g.fillRect(0,H*0.70-1,W,3);g.fillStyle='rgba(255,255,255,.18)';g.fillRect(0,H*0.70+3,W,2);
   const gr=g.createLinearGradient(0,H*0.86,0,H);gr.addColorStop(0,'rgba(20,18,12,0)');gr.addColorStop(1,'rgba(20,18,12,.45)');g.fillStyle=gr;g.fillRect(0,H*0.86,W,H*0.14);
   for(let i=0;i<46;i++){g.strokeStyle=`rgba(30,26,20,${.05+r()*.12})`;g.lineWidth=1+r()*2;const x=r()*W,y=H*0.7+r()*H*0.28;g.beginPath();g.moveTo(x,y);g.lineTo(x+(r()-.5)*40,y+(r()-.5)*10);g.stroke()}
   for(let i=0;i<9;i++){const x=r()*W,len=40+r()*120;const sg=g.createLinearGradient(0,0,0,len);sg.addColorStop(0,'rgba(90,80,60,.16)');sg.addColorStop(1,'rgba(90,80,60,0)');g.fillStyle=sg;g.save();g.translate(x,0);g.fillRect(0,0,3+r()*6,len);g.restore()}
   const tg=g.createLinearGradient(0,0,0,H*0.08);tg.addColorStop(0,'rgba(255,255,255,.6)');tg.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=tg;g.fillRect(0,0,W,H*0.08)}
  for(let i=0;i<2600;i++){const v=r()*70;g.fillStyle=bump?`rgba(${v},${v},${v},.25)`:`rgba(${r()<.5?0:255},${r()<.5?0:255},${r()<.5?0:255},.035)`;g.fillRect(r()*W,r()*H,1+r()*2,1+r()*2)}},{clampT:true,data:bump})}
// vinyl composition tile / sealed concrete: 2.4m tile of 8x8 tiles
function floorTile(bump){const r=vrnd(23);return mkTex(512,512,(g,W,H)=>{const n=8,s=W/n;g.fillStyle=bump?L(180):'#c9cbc8';g.fillRect(0,0,W,H);
  for(let i=0;i<n;i++)for(let j=0;j<n;j++){const v=(r()-.5)*(bump?10:16);g.fillStyle=bump?L(182+v):`rgb(${198+v|0},${201+v|0},${198+v|0})`;g.fillRect(i*s+1,j*s+1,s-2,s-2);
    for(let k=0;k<90;k++){const sv=r();g.fillStyle=sv<.5?(bump?'rgba(0,0,0,.2)':'rgba(70,72,70,.35)'):(bump?'rgba(255,255,255,.2)':'rgba(255,255,255,.4)');g.fillRect(i*s+r()*s,j*s+r()*s,1+r()*2,1+r()*2)}}
  g.strokeStyle=bump?L(30):'rgba(60,62,60,.65)';g.lineWidth=2;for(let i=0;i<=n;i++){g.beginPath();g.moveTo(i*s,0);g.lineTo(i*s,H);g.stroke();g.beginPath();g.moveTo(0,i*s);g.lineTo(W,i*s);g.stroke()}
  if(!bump)for(let i=0;i<22;i++){g.strokeStyle=`rgba(255,255,255,${.04+r()*.07})`;g.lineWidth=3+r()*10;g.beginPath();const x=r()*W,y=r()*H;g.moveTo(x,y);g.lineTo(x+60+r()*120,y+(r()-.5)*40);g.stroke()}},{data:bump})}
function asphalt(bump){const r=vrnd(37);return mkTex(512,512,(g,W,H)=>{g.fillStyle=bump?L(128):'#8e9094';g.fillRect(0,0,W,H);
  for(let i=0;i<9000;i++){const v=r()*255;g.fillStyle=bump?`rgba(${v},${v},${v},.35)`:`rgba(${v>130?255:30},${v>130?255:30},${v>130?255:30},${.05+r()*.1})`;g.beginPath();g.arc(r()*W,r()*H,.6+r()*1.8,0,7);g.fill()}
  if(!bump){for(let i=0;i<5;i++){g.strokeStyle='rgba(15,15,15,.55)';g.lineWidth=1+r()*1.5;g.beginPath();let x=r()*W,y=r()*H;g.moveTo(x,y);for(let k=0;k<9;k++){x+=(r()-.5)*60;y+=(r()-.3)*45;g.lineTo(x,y)}g.stroke()}
   for(let i=0;i<3;i++){g.fillStyle=`rgba(20,20,24,${.04+r()*.05})`;g.beginPath();g.ellipse(r()*W,r()*H,40+r()*70,20+r()*40,r()*3,0,7);g.fill()}}},{data:bump})}
function grassTex(){const r=vrnd(51);return mkTex(512,512,(g,W,H)=>{g.fillStyle='#b9bdb0';g.fillRect(0,0,W,H);
  for(let i=0;i<70;i++){g.fillStyle=`rgba(${r()<.5?255:60},${r()<.5?255:70},${r()<.5?220:60},${.05+r()*.07})`;g.beginPath();g.ellipse(r()*W,r()*H,20+r()*60,12+r()*40,r()*3,0,7);g.fill()}
  for(let i=0;i<11000;i++){const v=150+r()*105;g.strokeStyle=`rgba(${v},${v+10},${v-30},.22)`;g.lineWidth=1;const x=r()*W,y=r()*H;g.beginPath();g.moveTo(x,y);g.lineTo(x+(r()-.5)*3,y-2-r()*5);g.stroke()}})}
function brushed(base){const r=vrnd(61);return mkTex(256,256,(g,W,H)=>{g.fillStyle=base;g.fillRect(0,0,W,H);for(let i=0;i<900;i++){const v=r()*255;g.strokeStyle=`rgba(${v},${v},${v},${.03+r()*.07})`;g.lineWidth=1;const y=r()*H;g.beginPath();g.moveTo(0,y);g.lineTo(W,y+(r()-.5)*3);g.stroke()}})}
function woodTex(){const r=vrnd(71);return mkTex(256,256,(g,W,H)=>{g.fillStyle='#caa77c';g.fillRect(0,0,W,H);for(let i=0;i<120;i++){const y=r()*H,v=r();g.strokeStyle=v<.5?`rgba(80,50,25,${.1+r()*.2})`:`rgba(255,235,200,${.05+r()*.1})`;g.lineWidth=1+r()*3;g.beginPath();g.moveTo(0,y);for(let x=0;x<=W;x+=32)g.lineTo(x,y+Math.sin(x*.03+i)*3);g.stroke()}})}
function fabricTex(bump){return mkTex(64,64,(g,W,H)=>{g.fillStyle=bump?L(140):'#ffffff';g.fillRect(0,0,W,H);for(let y=0;y<H;y+=2)for(let x=0;x<W;x+=2){const t=((x+y)/2)%2;g.fillStyle=bump?L(t?110:170):(t?'rgba(0,0,0,.1)':'rgba(255,255,255,.18)');g.fillRect(x,y,2,2)}},{data:bump})}
function chainTex(){return mkTex(128,128,(g,W,H)=>{g.clearRect(0,0,W,H);g.strokeStyle='rgba(205,210,214,1)';g.lineWidth=2.4;const s=16;for(let k=-W;k<W*2;k+=s*2){g.beginPath();g.moveTo(k,0);g.lineTo(k+H,H);g.stroke();g.beginPath();g.moveTo(k+s,0);g.lineTo(k+s-H,H);g.stroke()}})}
{const set=(m,map,bump,bs,tile)=>{m.map=map;if(bump){m.bumpMap=bump;m.bumpScale=bs}m.userData.tile=tile;m.needsUpdate=true};
 set(MAT.wall,blockWall(false),blockWall(true),.45,[3.2,3.2]);set(MAT.wallLow,blockWall(false),blockWall(true),.45,[3.2,3.2]);
 MAT.wall.roughness=.88;MAT.wallLow.roughness=.8;
 const ft=floorTile(false),fb=floorTile(true);ft.repeat.set(25,12.5);fb.repeat.set(25,12.5);MAT.floor.map=ft;MAT.floor.bumpMap=fb;MAT.floor.bumpScale=.6;MAT.floor.roughness=.38;MAT.floor.metalness=0;
 const ay=asphalt(false),ab=asphalt(true);ay.repeat.set(6,5);ab.repeat.set(6,5);MAT.yard.map=ay;MAT.yard.bumpMap=ab;MAT.yard.bumpScale=1.4;MAT.yard.roughness=.95;
 const gt=grassTex();gt.repeat.set(40,40);MAT.grass.map=gt;MAT.grass.roughness=1;
 for(const k of['steel','table','bars','partition']){MAT[k].map=brushed(k==='steel'?'#d8dde0':k==='bars'?'#9aa4aa':'#cfd6da');MAT[k].map.repeat.set(1,1);MAT[k].userData.tile=[1.2,1.2]}
 MAT.wood.map=woodTex();MAT.wood.userData.tile=[1.2,1.2];MAT.wood.color.setHex(0xb08358);
 MAT.mattress.bumpMap=fabricTex(true);MAT.mattress.bumpScale=.5;MAT.mattress.map=fabricTex(false);MAT.mattress.userData.tile=[.3,.3];
 MAT.sheet.bumpMap=fabricTex(true);MAT.sheet.bumpScale=.4;MAT.sheet.map=fabricTex(false);MAT.sheet.userData.tile=[.3,.3];
 MAT.fenceLink=new THREE.MeshStandardMaterial({map:chainTex(),color:0xb8c0c6,metalness:.55,roughness:.5,transparent:true,alphaTest:.25,side:THREE.DoubleSide});MAT.fenceLink.userData.tile=[1.1,1.1];
 MAT.blanket=new THREE.MeshStandardMaterial({color:0x6b6f57,roughness:1,bumpMap:fabricTex(true),bumpScale:.5,map:fabricTex(false)});MAT.blanket.userData.tile=[.3,.3];
 MAT.porcelain=new THREE.MeshStandardMaterial({color:0xf2f2ee,roughness:.18,metalness:.02});MAT.glassPane=new THREE.MeshStandardMaterial({color:0xbfe0f0,roughness:.05,metalness:.1,transparent:true,opacity:.22,side:THREE.DoubleSide});
 MAT.cork=new THREE.MeshStandardMaterial({color:0xb58a5a,roughness:1});MAT.paper=new THREE.MeshStandardMaterial({color:0xf4f1e6,roughness:.9});MAT.yellow=new THREE.MeshStandardMaterial({color:0xe6c230,roughness:.6});
 MAT.rubber=new THREE.MeshStandardMaterial({color:0x1b1b1d,roughness:.7});MAT.hoop=new THREE.MeshStandardMaterial({color:0xe2561b,roughness:.4,metalness:.5});
 for(const k of['steel','bars','table','partition'])MAT[k].roughness=Math.max(.28,MAT[k].roughness*.8)}
function tileUV(g,w,h,d,tw,th){const uv=g.attributes.uv;const dims=[[d,h],[d,h],[w,d],[w,d],[w,h],[w,h]];for(let f=0;f<6;f++){const[a,b]=dims[f];for(let i=0;i<4;i++){const k=f*4+i;uv.setXY(k,uv.getX(k)*a/tw,uv.getY(k)*b/th)}}uv.needsUpdate=true}

/*END VIS1*/
/*VIS2*/
// ===================== VISUAL UPGRADE: environment reflections, fill lights =====================
const ENV=(()=>{const es=new THREE.Scene();const dome=new THREE.Mesh(new THREE.SphereGeometry(50,32,16),new THREE.ShaderMaterial({side:THREE.BackSide,vertexShader:'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec3 p;void main(){float y=normalize(p).y;vec3 c=mix(vec3(.30,.29,.28),vec3(.55,.66,.9),smoothstep(-.1,.9,y));gl_FragColor=vec4(c,1.);}'}));es.add(dome);
  const panel=(w,d,x,y,z,s)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(w,d),new THREE.MeshBasicMaterial({color:new THREE.Color(s,s,s*.95),side:THREE.DoubleSide}));m.position.set(x,y,z);m.rotation.x=Math.PI/2;es.add(m)};
  panel(30,6,0,40,0,5);panel(20,5,-30,25,-15,3);panel(10,10,28,22,10,2.4);
  const pm=new THREE.PMREMGenerator(renderer);const t=pm.fromScene(es,0.03).texture;pm.dispose();return t})();
const ENVMATS=['steel','bars','table','partition','floor','light','porcelain','hoop'];
ENVMATS.forEach(k=>{const m=MAT[k];m.envMap=ENV;m.envMapIntensity=k==='floor'?.45:1;m.needsUpdate=true});
const HALO=(()=>{const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d');const gr=g.createRadialGradient(64,64,0,64,64,64);gr.addColorStop(0,'rgba(255,255,255,1)');gr.addColorStop(.25,'rgba(255,255,255,.45)');gr.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=gr;g.fillRect(0,0,128,128);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t})();
const halos=[];function halo(x,y,z,s,col){const m=new THREE.Sprite(new THREE.SpriteMaterial({map:HALO,color:col,blending:THREE.AdditiveBlending,transparent:true,depthWrite:false,fog:false,opacity:.3}));m.position.set(x,y,z);m.scale.set(s,s,1);scene.add(m);halos.push(m);return m}
const fillLights=[];for(const [x,y,z,d] of [[-6,5.6,0,22],[6,5.6,0,22],[-6,3.0,-7.8,12],[6,3.0,-7.8,12]]){const l=new THREE.PointLight(0xfff0d8,0,d,2);l.position.set(x,y,z);scene.add(l);fillLights.push(l)}
sun.shadow.mapSize.set(4096,4096);sun.shadow.bias=-0.0004;sun.shadow.normalBias=0.05;Object.assign(sun.shadow.camera,{left:-32,right:32,top:32,bottom:-32,near:1,far:140});sun.shadow.camera.updateProjectionMatrix();
renderer.toneMappingExposure=1.08;

/*END VIS2*/
const colliders=[];const wallMeshes=[];
function box(w,h,d,mat,x,y,z,opt={}){const bg=new THREE.BoxGeometry(w,h,d);if(mat.userData&&mat.userData.tile)tileUV(bg,w,h,d,mat.userData.tile[0],mat.userData.tile[1]);const m=new THREE.Mesh(bg,mat);m.position.set(x,y,z);m.castShadow=!opt.noShadow;m.receiveShadow=true;(opt.parent||scene).add(m);
  if(opt.collide){colliders.push({minx:x-w/2,maxx:x+w/2,minz:z-d/2,maxz:z+d/2,mesh:m,on:true})}if(opt.wall)wallMeshes.push(m);return m}
function hwall(z,x1,x2,gaps=[],h=3.6,mat=MAT.wall){let cur=x1;const segs=[];gaps.sort((a,b)=>a[0]-b[0]).forEach(g=>{segs.push([cur,g[0]]);cur=g[1];if(mat!==MAT.fence)box(g[1]-g[0],h-2.3,0.25,mat,(g[0]+g[1])/2,2.3+(h-2.3)/2,z,{wall:true})});segs.push([cur,x2]);
  segs.forEach(([a,b])=>{if(b-a>0.01)box(b-a,h,0.25,mat,(a+b)/2,h/2,z,{collide:true,wall:true})})}
function vwall(x,z1,z2,gaps=[],h=3.6,mat=MAT.wall){let cur=z1;const segs=[];gaps.sort((a,b)=>a[0]-b[0]).forEach(g=>{segs.push([cur,g[0]]);cur=g[1];if(mat!==MAT.fence)box(0.25,h-2.3,g[1]-g[0],mat,x,2.3+(h-2.3)/2,(g[0]+g[1])/2,{wall:true})});segs.push([cur,z2]);
  segs.forEach(([a,b])=>{if(b-a>0.01)box(0.25,h,b-a,mat,x,h/2,(a+b)/2,{collide:true,wall:true})})}
const LABELS=[];function label(text,x,y,z,s=1){const c=document.createElement('canvas');c.width=512;c.height=96;const g=c.getContext('2d');{const gr=g.createLinearGradient(0,0,0,96);gr.addColorStop(0,'#2b4a78');gr.addColorStop(1,'#16294a');g.fillStyle=gr;g.fillRect(0,0,512,96);g.strokeStyle='rgba(255,255,255,.75)';g.lineWidth=4;g.strokeRect(6,6,500,84);g.fillStyle='rgba(255,255,255,.08)';g.fillRect(6,6,500,38)}g.fillStyle='#fff';g.font='bold 44px "Segoe UI",Arial,sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(text,256,50);
  const m=new THREE.Mesh(new THREE.PlaneGeometry(2.4*s,0.45*s),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(c)}));m.position.set(x,y,z);scene.add(m);LABELS.push(m);return m}

// ---------- AREAS ----------
const AREAS=[
 {key:'mycell',name:'Your cell',x:[0,3],z:[-9.5,-6],door:[1.5,-6,0,1]},
 {key:'cells',name:'Cell row',x:[-12,12],z:[-9.5,-6],door:[0,-6,0,1]},
 {key:'dayroom',name:'Dayroom',x:[-12,12],z:[-6,6],door:[0,6,0,-1]},
 {key:'chow',name:'Chow hall',x:[-24,-12],z:[-6,6],door:[-12,0,-1,0]},
 {key:'medical',name:'Medical',x:[-24,-12],z:[-14,-6],door:[-18,-6,0,-1]},
 {key:'classroom',name:'Program classroom',x:[-24,-12],z:[6,14],door:[-18,6,0,1]},
 {key:'showers',name:'Showers',x:[12,20],z:[-6,0],door:[12,-3,1,0]},
 {key:'library',name:'Library & law library',x:[12,20],z:[0,6],door:[12,3,1,0]},
 {key:'visiting',name:'Visiting room',x:[20,30],z:[-6,6],door:[20,3,1,0]},
 {key:'yard',name:'Yard',x:[-12,12],z:[6,26],door:[0,6,0,1]}];
function tightArea(a){return Math.min(a.x[1]-a.x[0],a.z[1]-a.z[0])<=8}
function areaAt(x,z){for(const a of AREAS)if(x>=a.x[0]&&x<=a.x[1]&&z>=a.z[0]&&z<=a.z[1])return a;return AREAS[2]}
const areaByKey=k=>AREAS.find(a=>a.key===k);

// ---------- BUILD WORLD ----------
const fl=new THREE.Mesh(new THREE.PlaneGeometry(60,30),MAT.floor);fl.rotation.x=-Math.PI/2;fl.position.set(3,0,-1);fl.receiveShadow=true;scene.add(fl);
MAT.floor.map.repeat.set(25,12.5);MAT.floor.bumpMap.repeat.set(25,12.5);
const yd=new THREE.Mesh(new THREE.PlaneGeometry(24,20),MAT.yard);yd.rotation.x=-Math.PI/2;yd.position.set(0,0.005,16);yd.receiveShadow=true;scene.add(yd);
const gr=new THREE.Mesh(new THREE.PlaneGeometry(200,200),MAT.grass);gr.rotation.x=-Math.PI/2;gr.position.y=-0.02;scene.add(gr);
// cells (lower tier)
const cellDoors=[];
for(let i=0;i<=8;i++)vwall(-12+3*i,-9.5,-6);
// back wall of the cell row: rebuilt per facility with real windows
colliders.push({minx:-12,maxx:12,minz:-9.625,maxz:-9.375,on:true});
const backWall=new THREE.Group();scene.add(backWall);
const WIN={h:{w:0.6,h:0.9,y:1.6,bars:5,frost:false},s:{w:0.1,h:1.1,y:1.5,bars:0,frost:false},m:{w:0.3,h:1.0,y:1.5,bars:2,frost:false},j:{w:0.25,h:0.9,y:1.6,bars:0,frost:true},c:{w:0.7,h:0.8,y:1.5,bars:2,frost:false}};
let winStyle=WIN.m;
function buildBackWall(style){winStyle=WIN[style]||WIN.m;backWall.children.slice().forEach(c=>{const i=wallMeshes.indexOf(c);if(i>=0)wallMeshes.splice(i,1)});backWall.clear();
  const W=winStyle,H=7,T=0.25,z=-9.5;const seg=(x1,x2,y1,y2)=>{if(x2-x1<0.01||y2-y1<0.01)return;const m=new THREE.Mesh(new THREE.BoxGeometry(x2-x1,y2-y1,T),MAT.wall);m.position.set((x1+x2)/2,(y1+y2)/2,z);m.castShadow=m.receiveShadow=true;backWall.add(m);wallMeshes.push(m)};
  let cur=-12;for(let i=0;i<8;i++){const cx=-12+3*i+1.5,a=cx-W.w/2,b=cx+W.w/2;seg(cur,a,0,H);seg(a,b,0,W.y);seg(a,b,W.y+W.h,H);cur=b;
    const glass=new THREE.Mesh(new THREE.PlaneGeometry(W.w,W.h),new THREE.MeshStandardMaterial({color:W.frost?0xdfe8ee:0xaaccdd,transparent:true,opacity:W.frost?0.85:0.18,roughness:W.frost?1:0.05,metalness:0.1,side:2}));glass.position.set(cx,W.y+W.h/2,z+0.02);backWall.add(glass);
    for(let k=1;k<=W.bars;k++){const bar=new THREE.Mesh(new THREE.CylinderGeometry(0.015,0.015,W.h,6),MAT.bars);bar.position.set(a+W.w*k/(W.bars+1),W.y+W.h/2,z-0.05);backWall.add(bar)}
    const sill=new THREE.Mesh(new THREE.BoxGeometry(W.w+0.1,0.05,0.3),MAT.steel);sill.position.set(cx,W.y,z+0.1);backWall.add(sill)}
  seg(cur,12,0,H)}
buildBackWall('m');
// what you see outside: a strip of grounds, the perimeter, trees and a road
{const outside=new THREE.Group();scene.add(outside);const tm=new THREE.MeshStandardMaterial({color:0x3f6b3a,roughness:1}),trunk=new THREE.MeshStandardMaterial({color:0x5a4030});
 {const fol=[new THREE.MeshStandardMaterial({color:0x35602f,roughness:1}),new THREE.MeshStandardMaterial({color:0x4a7a38,roughness:1}),new THREE.MeshStandardMaterial({color:0x2c5230,roughness:1})];
  for(let i=0;i<60;i++){const x=-95+i*3.3+((i*7)%5),z=-44-((i*13)%14);const hh=5+(i%5)*.9;const tr=new THREE.Mesh(new THREE.CylinderGeometry(.22,.32,hh*.5,7),trunk);tr.position.set(x,hh*.25,z);tr.castShadow=true;outside.add(tr);
   for(let k=0;k<4;k++){const bl=new THREE.Mesh(new THREE.IcosahedronGeometry(1.7+(k===0?.7:0)-(k*.2)+(i%3)*.25,1),fol[(i+k)%3]);bl.position.set(x+((k*37+i*5)%7-3)*.35,hh*.5+k*.9+.6,z+((k*53+i*3)%5-2)*.3);bl.castShadow=true;outside.add(bl)}}}
 const rd=new THREE.Mesh(new THREE.PlaneGeometry(200,6),new THREE.MeshStandardMaterial({color:0x2e3033}));rd.rotation.x=-Math.PI/2;rd.position.set(0,0.02,-34);outside.add(rd);
 for(let i=0;i<6;i++){const p=new THREE.Mesh(new THREE.CylinderGeometry(0.1,0.14,9,6),MAT.steel);p.position.set(-25+i*10,4.5,-16);const l=new THREE.Mesh(new THREE.BoxGeometry(1,0.25,0.4),MAT.light);l.position.set(-25+i*10,9,-16);outside.add(p,l)}
 const f=new THREE.Mesh(new THREE.PlaneGeometry(120,4.5),MAT.fence);f.position.set(0,2.25,-20);outside.add(f);const f2=f.clone();f2.position.z=-24;outside.add(f2);
 const hills=new THREE.Mesh(new THREE.CylinderGeometry(260,260,30,40,1,true,Math.PI*0.75,Math.PI*0.5),new THREE.MeshStandardMaterial({color:0x5d6f63,side:2,fog:false}));hills.position.set(0,0,0);outside.add(hills)}
for(let i=0;i<8;i++){const x0=-12+3*i;
  box(1,3.6,0.25,MAT.wallLow,x0+0.5,1.8,-6,{collide:true,wall:true});box(1,3.6,0.25,MAT.wallLow,x0+2.5,1.8,-6,{collide:true,wall:true});box(1,1.3,0.25,MAT.wallLow,x0+1.5,2.95,-6,{wall:true});
  const door=new THREE.Group();for(let b=0;b<7;b++){const bar=new THREE.Mesh(new THREE.CylinderGeometry(0.025,0.025,2.3,6),MAT.bars);bar.position.set(-0.45+b*0.15,1.15,0);door.add(bar)}
  const slot=new THREE.Mesh(new THREE.BoxGeometry(1,0.12,0.06),MAT.bars);slot.position.y=1.0;door.add(slot);const win=new THREE.Mesh(new THREE.BoxGeometry(1,0.06,0.06),MAT.bars);win.position.y=2.25;door.add(win);
  door.position.set(x0+1.5,0,-6);scene.add(door);cellDoors.push(door);
  const col={minx:x0+1,maxx:x0+2,minz:-6.15,maxz:-5.85,on:true,door:i};colliders.push(col);door.userData.col=col;
  // furniture in every cell
  box(0.8,0.45,2,MAT.steel,x0+2.55,0.35,-8.4);box(0.78,0.12,1.95,MAT.mattress,x0+2.55,0.64,-8.4,{noShadow:true});
  box(0.8,0.06,2,MAT.steel,x0+2.55,1.6,-8.4);box(0.78,0.12,1.95,MAT.mattress,x0+2.55,1.7,-8.4,{noShadow:true});
  box(0.5,0.45,0.5,MAT.steel,x0+0.35,0.23,-9.1);box(0.5,0.35,0.35,MAT.steel,x0+0.35,0.95,-9.25);
  box(0.6,0.05,0.9,MAT.steel,x0+0.32,0.78,-7.4);box(0.35,0.45,0.35,MAT.steel,x0+0.75,0.23,-7.4);
  box(0.6,0.5,0.4,MAT.steel,x0+2.55,0.25,-7.1);// locker
  box(0.4,0.25,0.02,MAT.bars,x0+1.5,2.9,-9.37);// vent
  box(0.9,0.05,0.25,MAT.light,x0+1.5,3.55,-7.8,{noShadow:true});
  label('CELL '+(101+i),x0+1.5,3.3,-5.85,0.6);
}
// upper tier (visual)
box(24,0.25,1.4,MAT.steel,0,3.6,-5.3);for(let i=0;i<24;i++)box(0.05,1,0.05,MAT.bars,-12+i+0.5,4.2,-4.65,{noShadow:true});box(24,0.06,0.06,MAT.bars,0,4.7,-4.65);
for(let i=0;i<8;i++){const x0=-12+3*i;box(1,3.4,0.25,MAT.wallLow,x0+0.5,5.4,-6);box(1,3.4,0.25,MAT.wallLow,x0+2.5,5.4,-6);for(let b=0;b<7;b++)box(0.04,2.3,0.04,MAT.bars,x0+1.05+b*0.15,4.85,-6,{noShadow:true})}
box(1.2,0.2,4,MAT.steel,11,1.8,-3,{noShadow:true});
// dayroom walls
vwall(-12,-6,6,[[-1,1]],7);vwall(12,-6,6,[[-4,-2],[2,4]],7);hwall(6,-12,12,[[-1,1]],7);
// chow
hwall(-6,-24,-12,[[-19,-17]]);hwall(6,-24,-12,[[-19,-17]]);vwall(-24,-6,6);
// medical & classroom
hwall(-14,-24,-12);vwall(-24,-14,-6);vwall(-12,-14,-9.5);hwall(14,-24,-12);vwall(-24,6,14);vwall(-12,6,14);
// showers/library/visiting
hwall(-6,12,20);hwall(0,12,20);hwall(6,12,20);vwall(20,-6,6,[[2,4]]);hwall(-6,20,30);hwall(6,20,30);vwall(30,-6,6);vwall(20,-6,0);
// yard fence
vwall(-12,6,26,[],5,MAT.fenceLink);vwall(12,6,26,[],5,MAT.fenceLink);hwall(26,-12,12,[],5,MAT.fenceLink);
{const posts=new THREE.InstancedMesh(new THREE.CylinderGeometry(0.06,0.06,5.2,6),MAT.steel,42);let k=0;const m4=new THREE.Matrix4();
 for(let z=6;z<=26;z+=2){m4.makeTranslation(-12,2.6,z);posts.setMatrixAt(k++,m4);m4.makeTranslation(12,2.6,z);posts.setMatrixAt(k++,m4)}
 for(let x=-10;x<=10;x+=2){m4.makeTranslation(x,2.6,26);posts.setMatrixAt(k++,m4)}posts.count=k;scene.add(posts)}
// coil on fence top
for(const [x1,z1,x2,z2] of [[-12,6,-12,26],[12,6,12,26],[-12,26,12,26]]){const len=Math.hypot(x2-x1,z2-z1);const t=new THREE.Mesh(new THREE.TorusGeometry(0.3,0.03,4,8),MAT.steel);const n=Math.floor(len/0.4);const im=new THREE.InstancedMesh(t.geometry,MAT.steel,n);const m4=new THREE.Matrix4();for(let i=0;i<n;i++){const f=i/n;const q=new THREE.Quaternion().setFromEuler(new THREE.Euler(0,x1===x2?0:Math.PI/2,0));m4.compose(new THREE.Vector3(x1+(x2-x1)*f,5.3,z1+(z2-z1)*f),q,new THREE.Vector3(1,1,1));im.setMatrixAt(i,m4)}scene.add(im)}
// dayroom furniture (instanced tables + stools)
{const tg=new THREE.CylinderGeometry(0.75,0.75,0.08,16),sg=new THREE.CylinderGeometry(0.2,0.2,0.06,10),pg=new THREE.CylinderGeometry(0.08,0.12,0.75,8);
 const spots=[[-7,-1],[-3,-1],[4,-1],[8,-1],[-7,2.5],[-3,2.5],[6,3]];const T=new THREE.InstancedMesh(tg,MAT.table,spots.length),P=new THREE.InstancedMesh(pg,MAT.steel,spots.length),St=new THREE.InstancedMesh(sg,MAT.table,spots.length*4);const m4=new THREE.Matrix4();
 spots.forEach(([x,z],i)=>{m4.makeTranslation(x,0.78,z);T.setMatrixAt(i,m4);m4.makeTranslation(x,0.38,z);P.setMatrixAt(i,m4);for(let k=0;k<4;k++){const a=k*Math.PI/2;m4.makeTranslation(x+Math.cos(a)*1.1,0.45,z+Math.sin(a)*1.1);St.setMatrixAt(i*4+k,m4)}});
 [T,P,St].forEach(m=>{m.castShadow=true;m.receiveShadow=true;scene.add(m)})}
// officer station
box(2.4,1.1,1,MAT.wood,0,0.55,3.4,{collide:true});box(0.5,0.35,0.05,MAT.screen,-0.5,1.3,3.25);label('OFFICER STATION',0,2.2,3.9,0.62);
// phones + kiosk + TV
for(const z of [-4.2,-3.2,-2.2]){box(0.2,0.4,0.25,MAT.dark,-11.8,1.5,z);}label('PHONES',-11.85,2.4,-3.2,0.6).rotation.y=Math.PI/2;
box(0.3,1.6,0.7,MAT.steel,-11.75,0.8,3.5);box(0.04,0.45,0.5,MAT.screen,-11.58,1.3,3.5);label('KIOSK',-11.85,2.2,3.5,0.5).rotation.y=Math.PI/2;
box(1.6,0.95,0.1,MAT.dark,0,3,-4.55);box(1.5,0.85,0.02,MAT.screen,0,3,-4.49);
for(let x=-10;x<=10;x+=4)box(2,0.05,0.4,MAT.light,x,6.9,0,{noShadow:true});
// chow
{const n=6;const T=new THREE.InstancedMesh(new THREE.BoxGeometry(3,0.08,0.9),MAT.table,n),B=new THREE.InstancedMesh(new THREE.BoxGeometry(3,0.06,0.3),MAT.table,n*2);const m4=new THREE.Matrix4();
 for(let i=0;i<n;i++){const x=-21+(i%2)*5,z=-3.5+Math.floor(i/2)*3.3;m4.makeTranslation(x,0.76,z);T.setMatrixAt(i,m4);m4.makeTranslation(x,0.45,z-0.7);B.setMatrixAt(i*2,m4);m4.makeTranslation(x,0.45,z+0.7);B.setMatrixAt(i*2+1,m4)}scene.add(T,B)}
box(0.8,1,6,MAT.steel,-23.4,0.5,0,{collide:true});label('SERVING LINE',-23.85,2.2,0,0.8).rotation.y=Math.PI/2;
// medical
box(2,0.7,0.9,MAT.sheet,-18,0.6,-11);box(1,1.6,0.5,MAT.steel,-14,0.8,-13.5);label('MEDICAL — SICK CALL',-18,2.6,-6.2,0.9);
// classroom
for(let r=0;r<3;r++)for(let c=0;c<4;c++)box(0.9,0.05,0.6,MAT.wood,-22+c*2.3,0.75,8.5+r*1.6);box(3,1.4,0.05,MAT.dark,-18,1.8,13.85);label('PROGRAMS / EDUCATION',-18,2.6,6.2,0.9);
// showers: stalls with privacy partitions
for(let i=0;i<5;i++){box(0.08,1.9,1.3,MAT.partition,13+i*1.4,0.95,-5.3);box(0.1,0.1,0.25,MAT.steel,13.7+i*1.4,2.1,-5.85)}box(0.08,1.9,1.3,MAT.partition,20-0.05,0.95,-5.3);
box(6.5,1.7,0.06,MAT.partition,16.2,0.85,-4.55);label('SHOWERS',16,2.6,-0.2,0.6);
// library
for(let i=0;i<3;i++)box(2.2,2,0.4,MAT.wood,14+i*2.4,1,5.6);box(2,0.05,1,MAT.wood,16,0.75,2.6);box(0.6,0.45,0.05,MAT.screen,19.3,1.25,1);box(1,0.05,0.7,MAT.wood,19.3,0.75,1.4);label('LIBRARY • LAW LIBRARY',16,2.6,0.2,0.8);
// visiting
for(let i=0;i<4;i++){box(1.4,0.05,0.8,MAT.table,23+(i%2)*4,0.6,-3+Math.floor(i/2)*4);}box(2,1.1,0.8,MAT.wood,29,0.55,4.5,{collide:true});label('VISITING',25,2.6,-5.8,0.7);
// yard
box(2.4,0.08,0.08,MAT.steel,0,2.3,14);box(0.08,2.3,0.08,MAT.steel,-1.2,1.15,14);box(0.08,2.3,0.08,MAT.steel,1.2,1.15,14);
box(0.15,3.2,0.15,MAT.steel,0,1.6,25.3);box(1.2,0.8,0.05,MAT.sheet,0,3.4,25.1);
{const track=new THREE.Mesh(new THREE.RingGeometry(7,8,40),new THREE.MeshStandardMaterial({color:0x8a5b44,roughness:1}));track.rotation.x=-Math.PI/2;track.position.set(0,0.01,16);track.scale.set(1.3,1,1);scene.add(track)}
for(let i=0;i<4;i++)box(1.8,0.4,0.4,MAT.table,-9,0.2,9+i*4);
// guard tower outside
box(3,0.3,3,MAT.wallLow,16,8,20);box(0.4,8,0.4,MAT.steel,16,4,20);box(3,1.5,3,MAT.wall,16,9,20);
// player-cell door collider ref
const myCellDoor=cellDoors[4];
/*VIS3*/
// ===================== VISUAL UPGRADE: detailed rooms and objects =====================
const dec={wallZ:null};
const clockCv=document.createElement('canvas');clockCv.width=clockCv.height=256;const clockTex=new THREE.CanvasTexture(clockCv);clockTex.colorSpace=THREE.SRGBColorSpace;let clockMin=-1;
function drawClock(min){if(min===clockMin)return;clockMin=min;const g=clockCv.getContext('2d');g.clearRect(0,0,256,256);g.fillStyle='#f6f3ea';g.beginPath();g.arc(128,128,122,0,7);g.fill();g.strokeStyle='#222';g.lineWidth=8;g.stroke();
  for(let i=0;i<12;i++){const a=i*Math.PI/6;g.lineWidth=i%3?3:6;g.beginPath();g.moveTo(128+Math.sin(a)*100,128-Math.cos(a)*100);g.lineTo(128+Math.sin(a)*114,128-Math.cos(a)*114);g.stroke()}
  const hh=(min/60)%12,mm=min%60;g.lineCap='round';g.strokeStyle='#111';g.lineWidth=9;g.beginPath();g.moveTo(128,128);g.lineTo(128+Math.sin(hh/12*6.283)*62,128-Math.cos(hh/12*6.283)*62);g.stroke();g.lineWidth=5;g.beginPath();g.moveTo(128,128);g.lineTo(128+Math.sin(mm/60*6.283)*92,128-Math.cos(mm/60*6.283)*92);g.stroke();clockTex.needsUpdate=true}
function signTex(text,bg,fg){const c=document.createElement('canvas');c.width=256;c.height=96;const g=c.getContext('2d');g.fillStyle=bg;g.fillRect(0,0,256,96);g.strokeStyle=fg;g.lineWidth=6;g.strokeRect(5,5,246,86);g.fillStyle=fg;g.font='bold 54px Arial,sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(text,128,52);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t}
const winGlow=[];const decoBox=(w,h,d,mat,x,y,z,o={})=>{const m=box(w,h,d,mat,x,y,z,Object.assign({noShadow:true},o));return m};
function upgradeWorld(){
 // ---- cells: bedding, toilet, sink, mirror, shelf, door frames ----
 for(let i=0;i<8;i++){const x0=-12+3*i;
  decoBox(.46,.1,.32,MAT.sheet,x0+2.55,.76,-9.15);decoBox(.74,.07,1.15,MAT.blanket,x0+2.55,.74,-8.0);decoBox(.46,.1,.32,MAT.sheet,x0+2.55,1.82,-9.15);decoBox(.74,.07,1.15,MAT.blanket,x0+2.55,1.8,-8.0);
  for(const [lx,lz] of [[-.38,-.95],[.38,-.95],[-.38,.95],[.38,.95]])decoBox(.05,1.6,.05,MAT.steel,x0+2.55+lx,.8,-8.4+lz); // bunk posts
  const bowl=new THREE.Mesh(new THREE.CylinderGeometry(.2,.15,.28,20),MAT.steel);bowl.position.set(x0+.35,.6,-8.86);bowl.castShadow=true;scene.add(bowl);const rim=new THREE.Mesh(new THREE.TorusGeometry(.2,.025,8,20),MAT.steel);rim.rotation.x=Math.PI/2;rim.position.set(x0+.35,.74,-8.86);scene.add(rim);
  const sink=new THREE.Mesh(new THREE.CylinderGeometry(.16,.12,.1,18),MAT.steel);sink.position.set(x0+.32,.84,-7.4);scene.add(sink);decoBox(.03,.14,.03,MAT.steel,x0+.32,.95,-7.2);
  const mir=new THREE.Mesh(new THREE.PlaneGeometry(.34,.44),new THREE.MeshStandardMaterial({color:0xdfe6ea,metalness:1,roughness:.12,envMap:ENV,envMapIntensity:1.2}));mir.position.set(x0+.04,1.55,-7.4);mir.rotation.y=Math.PI/2;scene.add(mir);
  decoBox(.5,.04,.18,MAT.steel,x0+1.7,1.45,-9.33);for(let k=0;k<4;k++)decoBox(.05,.2+((i+k)%3)*.03,.14,[MAT.red,MAT.blanket,MAT.paper,MAT.mattress][(i+k)%4],x0+1.52+k*.06,1.57,-9.33);
  decoBox(.26,.34,.01,MAT.paper,x0+1.0,1.75,-9.36);decoBox(1.04,.08,.28,MAT.dark,x0+1.5,.04,-5.98); // door threshold
  for(const sx of[-.56,.56])decoBox(.08,2.5,.3,MAT.steel,x0+1.5+sx,1.25,-6.0);decoBox(1.2,.08,.3,MAT.steel,x0+1.5,2.5,-6.0);
 }
 // ---- dayroom: light housings + halos, pipes, vents, clock, windows, signs, bulletin board, floor lines ----
 for(let x=-10;x<=10;x+=4){decoBox(2.3,.06,.5,MAT.steel,x,6.84,0);halo(x,6.4,0,5.5,0xfff2dc)}
 for(const z of[-5.3,5.3]){const p=new THREE.Mesh(new THREE.CylinderGeometry(.1,.1,24,12),MAT.steel);p.rotation.z=Math.PI/2;p.position.set(0,6.45,z);p.castShadow=false;scene.add(p);for(let x=-10;x<=10;x+=5)decoBox(.06,.35,.06,MAT.steel,x,6.65,z)}
 {const d=new THREE.Mesh(new THREE.BoxGeometry(24,.5,.6),MAT.steel);d.position.set(0,6.1,-5.4);scene.add(d)}
 for(const x of[-8,-4,4,8]){const g=new THREE.Mesh(new THREE.PlaneGeometry(1.8,1.0),new THREE.MeshBasicMaterial({color:0x9ec7e8,fog:false}));g.position.set(x,5.5,5.86);g.rotation.y=Math.PI;scene.add(g);winGlow.push(g);
   for(const [w,h,dx,dy] of[[1.9,.08,0,.54],[1.9,.08,0,-.54],[.08,1.1,.95,0],[.08,1.1,-.95,0],[.05,1,0,0],[1.8,.05,0,0]])decoBox(w,h,.12,MAT.steel,x+dx,5.5+dy,5.82)}
 {const c=new THREE.Mesh(new THREE.CircleGeometry(.42,40),new THREE.MeshBasicMaterial({map:clockTex}));c.position.set(8,5,-5.85);scene.add(c);const rim=new THREE.Mesh(new THREE.TorusGeometry(.42,.04,8,40),MAT.dark);rim.position.set(8,5,-5.83);scene.add(rim)}
 for(const [x,z,ry] of[[2.6,5.85,Math.PI],[-11.85,2.2,Math.PI/2]]){const m=new THREE.Mesh(new THREE.PlaneGeometry(.9,.34),new THREE.MeshBasicMaterial({map:signTex('EXIT','#0d6b2a','#e8ffe8')}));m.position.set(x,3.6,z);m.rotation.y=ry;scene.add(m);halo(x+(ry===Math.PI?0:.4),3.6,z+(ry===Math.PI?-.4:0),1.6,0x40ff70)}
 decoBox(.06,1.0,1.7,MAT.cork,11.84,2.2,-.4);for(let k=0;k<5;k++)decoBox(.01,.32,.22,MAT.paper,11.8,1.95+((k*37)%5)*.1,-1+k*.35);decoBox(.08,1.1,1.8,MAT.wood,11.86,2.2,-.4,{});
 const yl=(w,d,x,z)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(w,d),MAT.yellow);m.rotation.x=-Math.PI/2;m.position.set(x,.011,z);m.receiveShadow=true;m.material.polygonOffset=true;m.material.polygonOffsetFactor=-2;scene.add(m)};
 yl(23,.1,0,5.5);yl(23,.1,0,-5.5);yl(.1,11,-11.5,0);yl(.1,11,11.5,0);yl(.1,2.4,0,5);yl(2.2,.08,0,1.9);yl(2.2,.08,0,4.9);yl(.08,3,-1.1,3.4);yl(.08,3,1.1,3.4);
 // officer station chair/monitor
 decoBox(.5,.08,.5,MAT.dark,0,.5,4.2);decoBox(.5,.5,.06,MAT.dark,0,.8,4.45);decoBox(.04,.5,.04,MAT.steel,0,.25,4.2);decoBox(.58,.38,.04,MAT.dark,-.5,1.42,3.3);decoBox(.1,.22,.1,MAT.dark,-.5,1.22,3.3);decoBox(.3,.02,.1,MAT.dark,-.5,1.12,3.0);
 // TV bracket + glow, stool tops colored
 decoBox(1.6,.04,.12,MAT.steel,0,3.55,-4.62);
 // ---- chow: sneeze guard + trays ----
 {const g=new THREE.Mesh(new THREE.PlaneGeometry(5.8,.5),MAT.glassPane);g.rotation.y=Math.PI/2;g.position.set(-22.9,1.45,0);scene.add(g)}
 for(let k=0;k<10;k++)decoBox(.5,.04,.35,MAT.steel,-23.2,1.02,-2.4+k*.55);
 for(let i=0;i<6;i++){const x=-21+(i%2)*5,z=-3.5+Math.floor(i/2)*3.3;for(let k=0;k<3;k++)decoBox(.42,.03,.3,MAT.steel,x-1+k*1,.81,z)}
 // ---- yard: court lines, hoop, benches, bins, light poles ----
 {const c=document.createElement('canvas');c.width=512;c.height=512;const g=c.getContext('2d');g.clearRect(0,0,512,512);g.strokeStyle='rgba(245,245,235,.92)';g.lineWidth=7;g.strokeRect(14,14,484,484);g.beginPath();g.arc(256,300,110,Math.PI,0);g.stroke();g.strokeRect(176,14,160,190);g.beginPath();g.arc(256,204,60,0,Math.PI);g.stroke();g.beginPath();g.arc(256,14,150,0,Math.PI);g.stroke();
   const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=ANI;const m=new THREE.Mesh(new THREE.PlaneGeometry(9,9),new THREE.MeshStandardMaterial({map:t,transparent:true,roughness:.9,polygonOffset:true,polygonOffsetFactor:-2}));m.rotation.x=-Math.PI/2;m.rotation.z=Math.PI;m.position.set(0,.013,21);m.receiveShadow=true;scene.add(m)}
 {const rim=new THREE.Mesh(new THREE.TorusGeometry(.23,.02,8,24),MAT.hoop);rim.rotation.x=Math.PI/2;rim.position.set(0,3.05,24.78);scene.add(rim);
  const net=new THREE.Mesh(new THREE.CylinderGeometry(.22,.12,.38,12,1,true),new THREE.MeshStandardMaterial({color:0xf4f4f0,wireframe:true}));net.position.set(0,2.84,24.78);scene.add(net);
  decoBox(1.2,.04,.04,MAT.steel,0,3.8,25.1);decoBox(.05,.35,.05,MAT.steel,0,2.98,25.0);
  decoBox(.45,.28,.02,new THREE.MeshStandardMaterial({color:0xcf2f2f,roughness:.5}),0,3.2,25.08);}
 for(const [x,z] of[[-10.6,10],[-10.6,22],[10.6,12]]){decoBox(1.8,.06,.4,MAT.wood,x,.46,z);decoBox(1.8,.34,.05,MAT.wood,x+(x<0?-.18:.18),.72,z);decoBox(.06,.46,.36,MAT.steel,x-.8,.23,z);decoBox(.06,.46,.36,MAT.steel,x+.8,.23,z)}
 {const b=new THREE.Mesh(new THREE.CylinderGeometry(.22,.19,.7,14),MAT.rubber);b.position.set(-10.9,.35,7.5);b.castShadow=true;scene.add(b)}
 for(const [x,z] of[[-11.4,8],[11.4,8],[-11.4,24],[11.4,24]]){const p=new THREE.Mesh(new THREE.CylinderGeometry(.08,.11,9,8),MAT.steel);p.position.set(x,4.5,z);scene.add(p);decoBox(1.1,.18,.5,MAT.light,x+(x<0?.5:-.5),9,z);halo(x+(x<0?.5:-.5),8.9,z,7,0xffe9c4)}
 // weight bench + barbell
 decoBox(.5,.12,1.5,MAT.rubber,8.5,.5,12);decoBox(.1,.5,.1,MAT.steel,8.5,.25,11.4);decoBox(.1,.5,.1,MAT.steel,8.5,.25,12.6);const bar=new THREE.Mesh(new THREE.CylinderGeometry(.02,.02,2.0,8),MAT.steel);bar.rotation.z=Math.PI/2;bar.position.set(8.5,1.05,12);scene.add(bar);for(const s of[-.9,.9]){const pl=new THREE.Mesh(new THREE.CylinderGeometry(.22,.22,.06,16),MAT.rubber);pl.rotation.z=Math.PI/2;pl.position.set(8.5+s,1.05,12);scene.add(pl)}
 // guard tower detail
 decoBox(3.6,.12,3.6,MAT.wallLow,16,10.0,20);const tg=new THREE.Mesh(new THREE.PlaneGeometry(3,.7),new THREE.MeshStandardMaterial({color:0x223344,roughness:.05,metalness:.6,envMap:ENV,envMapIntensity:1}));tg.position.set(16,9.2,18.48);tg.rotation.y=Math.PI;scene.add(tg);
 // cast shadows off for tiny decor already via noShadow; wall bases (baseboards) around dayroom
 for(const [w,d,x,z] of[[24,.06,0,-5.84],[24,.06,0,5.84],[.06,12,-11.84,0],[.06,12,11.84,0]])decoBox(w,.16,d,MAT.dark,x,.08,z);
}
upgradeWorld();

/*END VIS3*/

// ---------- COURTROOM (offset) ----------
const CX=300;const court=new THREE.Group();scene.add(court);
{const add=(w,h,d,m,x,y,z)=>{const bg=new THREE.BoxGeometry(w,h,d);if(m.userData&&m.userData.tile)tileUV(bg,w,h,d,m.userData.tile[0],m.userData.tile[1]);const b=new THREE.Mesh(bg,m);b.position.set(CX+x,y,z);b.castShadow=b.receiveShadow=true;court.add(b);return b};
 const fwood=woodTex();fwood.repeat.set(6,7);const flr=new THREE.Mesh(new THREE.PlaneGeometry(20,24),new THREE.MeshStandardMaterial({color:0x8a6040,roughness:.38,map:fwood,envMap:ENV,envMapIntensity:.5}));flr.rotation.x=-Math.PI/2;flr.position.set(CX,0.01,0);court.add(flr);
 const pan=new THREE.MeshStandardMaterial({color:0x9c6e48,roughness:.5,map:woodTex(),bumpMap:woodTex(),bumpScale:.25,envMap:ENV,envMapIntensity:.4});pan.userData.tile=[1.6,1.6];
 add(20,6,0.3,pan,0,3,-10);add(0.3,6,20,pan,-10,3,0);add(0.3,6,20,pan,10,3,0);
 add(5,1.6,1.5,pan,0,0.8,-7.5);add(5.6,0.3,1.8,pan,0,1.75,-7.5);add(1.2,0.9,0.1,MAT.dark,-4,1,-6.6);
 add(3,1.1,4,pan,7,0.55,-3);add(2,0.05,1,MAT.wood,-3,0.8,-2);add(2,0.05,1,MAT.wood,3,0.8,-2);
 for(let r=0;r<3;r++)add(8,0.5,0.6,pan,0,0.25,3+r*1.6);add(0.1,3,0.1,MAT.steel,-8.5,1.5,-9);
 const flag=new THREE.Mesh(new THREE.PlaneGeometry(1.2,0.8),new THREE.MeshStandardMaterial({color:0x2b3f7a,side:2}));flag.position.set(CX-8,2.6,-9);court.add(flag);
 const seal=new THREE.Mesh(new THREE.CircleGeometry(0.9,32),new THREE.MeshStandardMaterial({color:0xb08d3c,metalness:.6}));seal.position.set(CX,4,-9.84);court.add(seal);
 const cl=new THREE.PointLight(0xffe2b0,40,30);cl.position.set(CX,5,-2);court.add(cl);
 for(const [x,z] of[[-5,-6],[5,-6],[-5,2],[5,2],[0,8]]){const lp=new THREE.Mesh(new THREE.BoxGeometry(2.4,.08,.7),MAT.light);lp.position.set(CX+x,5.9,z);court.add(lp);const hh=new THREE.Sprite(new THREE.SpriteMaterial({map:HALO,color:0xffe9c4,blending:THREE.AdditiveBlending,transparent:true,depthWrite:false,opacity:.3}));hh.position.set(CX+x,5.6,z);hh.scale.set(5,5,1);court.add(hh)}
 for(const x of[-9.8,9.8])for(let k=0;k<3;k++){const wn=new THREE.Mesh(new THREE.PlaneGeometry(1.4,2.4),new THREE.MeshBasicMaterial({color:0xa8cdee}));wn.position.set(CX+x*0.995,3.2,-6+k*5);wn.rotation.y=x<0?Math.PI/2:-Math.PI/2;court.add(wn)}
}
const courtPeople={};

// ===================== CHARACTERS =====================
const SKIN=[0xf1d3b8,0xe3b896,0xd09c74,0xb07a55,0x8d5a3b,0x6b4329,0x4e3020,0xc89f7f];
const HAIRC=[0x1b1410,0x3a2617,0x6b4a2a,0x9b8a78,0x111111];
/*PERSON*/
// ---------- people: modelled humanoids (torso, legs with knees, arms with elbows, head with face) ----------
const FACECACHE=new Map();
function faceTex(skinHex,o){const key=skinHex+'|'+(o.facial?1:0)+'|'+(o.eyes||0);if(FACECACHE.has(key))return FACECACHE.get(key);
  const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d');g.clearRect(0,0,256,256);
  const sk=new THREE.Color(skinHex);const dark=`rgba(${sk.r*255*.45|0},${sk.g*255*.38|0},${sk.b*255*.34|0},.9)`;
  // eyes
  for(const sx of[-1,1]){const cx=128+sx*40,cy=112;g.fillStyle='rgba(250,248,244,.98)';g.beginPath();g.ellipse(cx,cy,24,13,0,0,7);g.fill();g.fillStyle=o.eyes||'#3d2a1c';g.beginPath();g.arc(cx,cy,11,0,7);g.fill();g.fillStyle='#050505';g.beginPath();g.arc(cx,cy,5.6,0,7);g.fill();g.fillStyle='rgba(255,255,255,.95)';g.beginPath();g.arc(cx+4,cy-4,3,0,7);g.fill();
    g.strokeStyle='rgba(20,12,8,.9)';g.lineWidth=4.5;g.beginPath();g.ellipse(cx,cy,24,13,0,Math.PI*1.02,Math.PI*1.98);g.stroke();
    g.strokeStyle='rgba(30,20,14,.85)';g.lineWidth=10;g.lineCap='round';g.beginPath();g.moveTo(cx-sx*22,cy-27);g.quadraticCurveTo(cx,cy-37,cx+sx*22,cy-30);g.stroke()}
  // nose shading, nostrils, mouth, cheeks
  g.strokeStyle=dark;g.lineWidth=3;g.beginPath();g.moveTo(121,126);g.quadraticCurveTo(118,150,112,158);g.stroke();g.beginPath();g.moveTo(135,126);g.quadraticCurveTo(138,150,144,158);g.stroke();g.fillStyle=dark;g.beginPath();g.ellipse(120,160,4,2.6,0,0,7);g.fill();g.beginPath();g.ellipse(136,160,4,2.6,0,0,7);g.fill();
  g.strokeStyle='rgba(110,40,40,.85)';g.lineWidth=6;g.beginPath();g.moveTo(102,196);g.quadraticCurveTo(128,206,154,196);g.stroke();g.fillStyle='rgba(150,70,66,.45)';g.beginPath();g.ellipse(128,190,18,5,0,0,7);g.fill();
  const gr=g.createRadialGradient(70,160,0,70,160,30);gr.addColorStop(0,'rgba(210,90,80,.16)');gr.addColorStop(1,'rgba(210,90,80,0)');g.fillStyle=gr;g.fillRect(30,120,80,80);const gr2=g.createRadialGradient(186,160,0,186,160,30);gr2.addColorStop(0,'rgba(210,90,80,.16)');gr2.addColorStop(1,'rgba(210,90,80,0)');g.fillStyle=gr2;g.fillRect(146,120,80,80);
  if(o.facial){g.fillStyle='rgba(25,18,14,.38)';g.beginPath();g.moveTo(56,168);g.quadraticCurveTo(128,252,200,168);g.lineTo(200,214);g.quadraticCurveTo(128,262,56,214);g.fill();g.beginPath();g.ellipse(128,184,32,7,0,0,7);g.fill()}
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;FACECACHE.set(key,t);return t}
const IDCACHE=new Map();function idTex(num){if(IDCACHE.has(num))return IDCACHE.get(num);const c=document.createElement('canvas');c.width=128;c.height=48;const g=c.getContext('2d');g.fillStyle='#f4f1e8';g.fillRect(0,0,128,48);g.strokeStyle='#222';g.lineWidth=3;g.strokeRect(2,2,124,44);g.fillStyle='#111';g.font='bold 28px Arial,sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(num,64,26);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;IDCACHE.set(num,t);return t}
const BLOB=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d');const gr=g.createRadialGradient(32,32,0,32,32,32);gr.addColorStop(0,'rgba(0,0,0,.5)');gr.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=gr;g.fillRect(0,0,64,64);return new THREE.CanvasTexture(c)})();
const WEAVE=fabricTex(false),WEAVEB=fabricTex(true);WEAVE.repeat.set(9,9);WEAVEB.repeat.set(9,9);
function person(o){const g=new THREE.Group();const h=o.height||1.75;const sc=h/1.75;const b=o.build==='heavy'?1.2:o.build==='muscular'?1.13:o.build==='slim'?0.9:1;
  const col=o.color??0xd8742a;const guard=col===0x23324a;const inmate=!guard&&(col===0xd8742a||Object.values(UNI_COL).includes(col));const kind=guard?'guard':inmate?'inmate':'civ';
  const skinHex=SKIN[o.skin??2];const hairHex=o.hairColor??(o.hair==='gray'?0xa8a8a8:HAIRC[(o.skin||0)%HAIRC.length]);
  const fab=(c,rough=.86)=>new THREE.MeshStandardMaterial({color:c,roughness:rough,map:WEAVE,bumpMap:WEAVEB,bumpScale:.35});
  const top=fab(col),skin=new THREE.MeshStandardMaterial({color:skinHex,roughness:.62});
  const pantsHex=kind==='inmate'?col:kind==='guard'?0x1a2434:0x2c2f3a;const pants=fab(pantsHex);
  const shoeM=new THREE.MeshStandardMaterial({color:kind==='inmate'?0xe8e8e2:0x16161a,roughness:.55});const hairM=new THREE.MeshStandardMaterial({color:hairHex,roughness:.6});
  const meshes=[];const add=(parent,geo,mat,x,y,z,cast=true)=>{const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);m.castShadow=cast;parent.add(m);meshes.push(m);return m};
  // torso (chest + waist) and hips
  const lathe=(pts,mat)=>{const m=add(g,new THREE.LatheGeometry(pts.map(([r,y])=>new THREE.Vector2(r,y)),28),mat,0,0,0);m.scale.set(1.22*b,1,.8*b);return m};
  const torso=lathe([[0,1.0],[.165,1.0],[.172,1.1],[.19,1.25],[.205,1.34],[.19,1.42],[.12,1.48],[.06,1.52],[0,1.53]],top);
  const hips=lathe([[0,.8],[.172,.82],[.19,.92],[.18,1.0],[0,1.0]],pants);
  // legs (hip pivots -> knee pivots)
  const legs=new THREE.Group();legs.position.set(0,.92,0);g.add(legs);const leg=(sx)=>{const hip=new THREE.Group();hip.position.set(sx*.105*b,0,0);legs.add(hip);
    add(hip,new THREE.CylinderGeometry(.088*b,.07*b,.46,14),pants,0,-.23,0);const knee=new THREE.Group();knee.position.set(0,-.46,0);hip.add(knee);
    add(knee,new THREE.CylinderGeometry(.066*b,.052*b,.42,12),pants,0,-.21,0);const shoe=add(knee,new THREE.CapsuleGeometry(.052,.14,5,10),shoeM,0,-.43,.06);shoe.rotation.x=Math.PI/2;shoe.scale.set(1,1,.8);
    return{hip,knee}};
  const lL=leg(-1),lR=leg(1);
  // arms
  const arm=(sx)=>{const sh=new THREE.Group();sh.position.set(sx*.3*b,1.42,0);g.add(sh);add(sh,new THREE.SphereGeometry(.062,12,10),top,0,0,0,false);add(sh,new THREE.CylinderGeometry(.058,.05,.31,12),top,0,-.155,0);
    const el=new THREE.Group();el.position.set(0,-.31,0);sh.add(el);el.rotation.x=-.12;
    if(kind==='inmate'){add(el,new THREE.CapsuleGeometry(.04,.22,5,10),skin,0,-.15,0)}else{add(el,new THREE.CylinderGeometry(.05,.042,.27,12),top,0,-.135,0);add(el,new THREE.SphereGeometry(.043,10,8),skin,0,-.295,0,false)}
    return{sh,el}};
  const aL=arm(-1),aR=arm(1);
  // neck, head group
  add(g,new THREE.CylinderGeometry(.05,.058,.12,12),skin,0,1.505,0,false);
  const head=new THREE.Group();head.position.set(0,1.6,0);head.scale.setScalar(1.13);g.add(head);
  const sk=add(head,new THREE.SphereGeometry(.112,28,22),skin,0,0,0);sk.scale.set(.92,1.1,1.0);
  add(head,new THREE.SphereGeometry(.075,18,14),skin,0,-.065,.025,false).scale.set(1.05,.8,1);
  for(const sx of[-1,1])add(head,new THREE.SphereGeometry(.03,10,8),skin,sx*.103,-.005,0,false).scale.set(.5,1,.75);
  add(head,new THREE.SphereGeometry(.018,10,8),skin,0,-.02,.113,false).scale.set(1,1.2,1.1);
  const face=new THREE.Mesh(new THREE.SphereGeometry(.1155,24,18,Math.PI*0.5-.62,1.24,Math.PI*0.5-.46,.95),new THREE.MeshStandardMaterial({map:faceTex(skinHex,o),transparent:true,roughness:.7,polygonOffset:true,polygonOffsetFactor:-2,depthWrite:false}));face.scale.set(.92,1.1,1.0);head.add(face);
  // hair / cap
  const hs=o.hair||'short';
  if(kind==='guard'){const cap=add(head,new THREE.SphereGeometry(.12,20,12,0,Math.PI*2,0,Math.PI*.5),fab(0x1a2638),0,.05,0,true);cap.scale.set(.98,.8,1.04);add(head,new THREE.CylinderGeometry(.125,.125,.03,20),fab(0x1a2638),0,.052,0,false);const br=add(head,new THREE.CylinderGeometry(.12,.12,.012,20,1,false,Math.PI*0,Math.PI),new THREE.MeshStandardMaterial({color:0x0e0e10,roughness:.3}),0,.05,.0,false);br.scale.set(1,1,1.5);add(head,new THREE.CircleGeometry(.022,12),new THREE.MeshStandardMaterial({color:0xd4af37,metalness:.8,roughness:.3}),0,.09,.122,false)}
  else if(hs!=='bald'){const full=hs==='long'||hs==='ponytail'||hs==='braids'||hs==='curly';const cap=add(head,new THREE.SphereGeometry(.119,24,16,0,Math.PI*2,0,hs==='buzz'?Math.PI*.4:full?Math.PI*.5:Math.PI*.45),hairM,0,.008,-.004,true);cap.scale.set(.96,1.08,1.04);cap.rotation.x=-.3;
    if(hs==='long'||hs==='braids'){const back=add(head,new THREE.CapsuleGeometry(.09,.22,6,12),hairM,0,-.1,-.075,false);back.scale.set(1.2,1,.7)}
    if(hs==='ponytail'){const tail=add(head,new THREE.CapsuleGeometry(.03,.2,5,8),hairM,0,-.08,-.14,false);tail.rotation.x=-.35}
    if(hs==='curly'){for(let k=0;k<9;k++){const a=k*0.7;add(head,new THREE.SphereGeometry(.04,8,6),hairM,Math.sin(a)*.09,.07+Math.cos(a*1.7)*.03,Math.cos(a)*.08-.02,false)}}}
  // clothing detail
  if(kind==='inmate'){const col2=add(g,new THREE.TorusGeometry(.085,.022,8,16,Math.PI*1.2),new THREE.MeshStandardMaterial({color:0xf0ede4,roughness:.9}),0,1.47,.01,false);col2.rotation.x=Math.PI*.5;col2.rotation.z=Math.PI*.9;
    const num=o.num||('A'+(10000+((o.skin||0)*7919+Math.floor(h*100)*131+(col&255)*17)%89999));const pt=new THREE.Mesh(new THREE.PlaneGeometry(.12,.045),new THREE.MeshStandardMaterial({map:idTex(num),roughness:.9}));pt.position.set(-.08*b,1.32,.2*b*.78);g.add(pt);
    const pk=add(g,new THREE.BoxGeometry(.1,.1,.02),top,.1*b,1.27,.2*b*.78,false)}
  if(kind==='guard'){const belt=add(g,new THREE.CylinderGeometry(.19*b,.19*b,.05,20),new THREE.MeshStandardMaterial({color:0x0e0e10,roughness:.5}),0,.98,0,false);belt.scale.set(1.2,1,.8);
    add(g,new THREE.BoxGeometry(.045,.04,.02),new THREE.MeshStandardMaterial({color:0xcfa63a,metalness:.8,roughness:.3}),0,.98,.19*b*.8,false);
    add(g,new THREE.BoxGeometry(.08,.14,.06),new THREE.MeshStandardMaterial({color:0x101012,roughness:.6}),.19*b*1.2,.94,.02,false);add(g,new THREE.BoxGeometry(.06,.09,.05),new THREE.MeshStandardMaterial({color:0x101012,roughness:.6}),-.19*b*1.2,.94,.02,false);
    const bd=new THREE.Mesh(new THREE.CircleGeometry(.03,6),new THREE.MeshStandardMaterial({color:0xd4af37,metalness:.85,roughness:.3}));bd.position.set(.09*b,1.31,.2*b*.78);g.add(bd);
    add(g,new THREE.BoxGeometry(.05,.09,.03),new THREE.MeshStandardMaterial({color:0x101012,roughness:.5}),-.1*b,1.31,.19*b*.78,false);
    const rad=add(g,new THREE.BoxGeometry(.04,.08,.03),new THREE.MeshStandardMaterial({color:0x151518,roughness:.5}),-.17*b,1.4,.14*b*.78,false);}
  if(kind==='civ'){add(g,new THREE.BoxGeometry(.1,.11,.02),new THREE.MeshStandardMaterial({color:0xf2f2ee,roughness:.8}),0,1.4,.19*b*.78,false);add(g,new THREE.BoxGeometry(.035,.2,.02),new THREE.MeshStandardMaterial({color:0x7a1f2b,roughness:.6}),0,1.32,.205*b*.78,false);
    const belt=add(g,new THREE.CylinderGeometry(.186*b,.186*b,.035,18),new THREE.MeshStandardMaterial({color:0x2a1a10,roughness:.5}),0,.98,0,false);belt.scale.set(1.2,1,.8)}
  // soft contact shadow
  const blob=new THREE.Mesh(new THREE.PlaneGeometry(.95,.95),new THREE.MeshBasicMaterial({map:BLOB,transparent:true,depthWrite:false,fog:true}));blob.rotation.x=-Math.PI/2;blob.position.y=.012;blob.userData.keep=true;blob.material.userData.keep=true;g.add(blob);
  g.userData={armL:aL.sh,armR:aR.sh,elbowL:aL.el,elbowR:aR.el,legs,legL:lL.hip,legR:lR.hip,kneeL:lL.knee,kneeR:lR.knee,head,torso};g.scale.setScalar(sc);return g}

/*END PERSON*/
const UNI_COL={orange:0xd8742a,khaki:0xb9a77a,tan:0xc8ad86,gray:0x8a8f94,green:0x5d7a4f,blue:0x4f6f9e,white:0xe9e9e4};
function uniColor(){const k=S.facility==='jail'?TS.rv(S,'uniformJail'):TS.rv(S,'uniformPrison');return UNI_COL[Object.keys(UNI_COL).find(c=>String(k).includes(c))||'orange']}
let player=person({color:0xd8742a,skin:2,hair:'short'});scene.add(player);player.position.set(1.5,0,-7.6);
let yaw=Math.PI,pitch=0;
function rebuildPlayer(){const p=player.position.clone();scene.remove(player);player=person({color:isGuard()?0x23324a:uniColor(),skin:S.char.skin??2,hair:S.char.hair||'short',height:1.75});player.position.copy(p);scene.add(player)}

// ---------- NPCs ----------
let npcs=[];let npcKey='';
function refreshNPCs(){const key=S.state+S.facility+S.facId+S.char.gender+S.cellmate+S.role;if(key===npcKey)return;npcKey=key;
  npcs.forEach(n=>scene.remove(n.mesh));npcs=[];const col=uniColor();
  S.npcSet.forEach((id,k)=>{const p=REG[id];const mesh=person({color:col,skin:p.skin,hair:p.hair,height:p.height,build:p.build,facial:p.facial});
    const isCM=id===S.cellmate;const cellIdx=isCM?4:(k<30?(isGuard()?k%8:[0,1,2,3,5,6,7][k%7]):-1);
    const n={id,p,mesh,isCM,cellIdx,target:new THREE.Vector3(),phase:k};mesh.userData.npc=n;scene.add(mesh);
    const a=placeFor(n);mesh.position.copy(a);npcs.push(n)});
  addOfficer();}
let officer=null;function addOfficer(){if(officer)scene.remove(officer);officer=person({color:0x23324a,skin:4,hair:'short',height:1.82,build:'muscular'});officer.position.set(0,0,4.3);officer.rotation.y=Math.PI;scene.add(officer)}
function hashN(n,s){return ((n*2654435761+s*97)>>>0)%1000/1000}
function placeFor(n){const key=TS.npcArea(n.p,S,n.isCM);const v=new THREE.Vector3();
  if(key==='mycell'){v.set(2.3,0,-8.2)}
  else if(key==='cells'){if(n.cellIdx<0){v.set(11,0,-5);n.hidden=true;return v}const x0=-12+3*n.cellIdx;v.set(x0+0.8+hashN(n.id,1)*1.4,0,-7+-hashN(n.id,2)*2)}
  else{const at=activityTarget(n,key);if(at){n.hidden=false;return at}const a=areaByKey(key)||AREAS[2];v.set(a.x[0]+1.5+hashN(n.id,3)*(a.x[1]-a.x[0]-3),0,a.z[0]+1.5+hashN(n.id,4+(TS.mod(S)/60|0))*(a.z[1]-a.z[0]-3))}
  n.hidden=false;return v}
const _v=new THREE.Vector3();
function updateNPCs(dt){const pp=player.position;
  npcs.forEach(n=>{if(approach&&approach.n===n)return;const tgt=placeFor(n);const m=n.mesh;
    m.visible=!n.hidden&&m.position.distanceTo(pp)<45;
    _v.subVectors(tgt,m.position);_v.y=0;const d=_v.length();
    if(d>6&&speed>=10){m.position.copy(tgt)}
    else if(d>0.15){m.rotation.x=0;m.position.y=0;const sp=Math.min(d,(1.3+speed*0.05)*dt);_v.normalize();m.position.addScaledVector(_v,sp);m.rotation.y=Math.atan2(_v.x,_v.z);anim(m,performance.now()/1000+n.phase,1)}
    else{anim(m,0,0);if(n.activity)activityAnim(n,performance.now()/1000);else if(m.position.distanceTo(pp)<4)m.rotation.y=Math.atan2(pp.x-m.position.x,pp.z-m.position.z)}});
}
function anim(m,t,walk){const u=m.userData;if(!u.armL)return;const s=Math.sin(t*7)*0.55*walk;u.armL.rotation.x=s;u.armR.rotation.x=-s;if(u.legL){u.legL.rotation.x=-s*1.15;u.legR.rotation.x=s*1.15;u.kneeL.rotation.x=Math.max(0,-s)*1.25;u.kneeR.rotation.x=Math.max(0,s)*1.25;u.elbowL.rotation.x=-.12-Math.max(0,-s)*.9;u.elbowR.rotation.x=-.12-Math.max(0,s)*.9;u.torso.rotation.y=-s*.2;u.torso.position.y=(walk?Math.abs(Math.cos(t*7))*.014:Math.sin(t*1.6)*.003)}}

// ---------- CELL ITEMS (owned items appear in cell) ----------
const cellItems=new THREE.Group();scene.add(cellItems);let cellItemsKey='';
function refreshCellItems(){const key=JSON.stringify(S.inv)+JSON.stringify(S.techOn)+S.facility;if(key===cellItemsKey)return;cellItemsKey=key;cellItems.clear();
  const mk=(w,h,d,c,x,y,z,e)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),new THREE.MeshStandardMaterial({color:c,transparent:true,opacity:.92,emissive:e||0}));m.position.set(x,y,z);m.castShadow=true;cellItems.add(m);return m};
  if(S.inv.tablet)mk(0.22,0.015,0.3,0x333333,0.35,0.815,-7.6,S.techOn.tablet?0x335577:0);
  if(S.inv.radio)mk(0.25,0.15,0.08,0xaaddee,0.35,0.88,-7.15,S.techOn.radio?0x224444:0);
  if(S.inv.typewriter)mk(0.35,0.12,0.3,0xbbccdd,0.35,0.86,-7.85);
  if(S.inv.tv)mk(0.4,0.3,0.2,0x99aabb,2.55,0.66,-7.1,S.techOn.tv?0x3366aa:0);
  if(S.inv.fan){const f=mk(0.25,0.3,0.12,0xcfe8ff,2.55,1.8,-9.3);f.userData.fan=true}
  if(S.inv.lamp)mk(0.08,0.35,0.08,0xffffff,0.35,0.98,-7.0,S.techOn.lamp?0xffeeaa:0);
  if(S.inv.mp3)mk(0.06,0.1,0.015,0x222222,0.45,0.81,-7.3);
  const foods=Object.entries(S.inv).filter(([k])=>ITEM[k]&&ITEM[k].cat==='Food').reduce((a,[,q])=>a+q,0);
  for(let i=0;i<Math.min(foods,18);i++)mk(0.12,0.06,0.1,[0xd9a441,0xc0392b,0x2e86c1,0x27ae60][i%4],2.38+(i%3)*0.14,0.53+Math.floor(i/9)*0.07,-7.18+Math.floor((i%9)/3)*0.1);
  const hyg=Object.entries(S.inv).filter(([k])=>ITEM[k]&&ITEM[k].cat==='Hygiene').reduce((a,[,q])=>a+q,0);
  for(let i=0;i<Math.min(hyg,8);i++)mk(0.05,0.12,0.05,0xeeeeff,0.15+i*0.06,1.16,-9.25);
  if(S.inv.paper||S.inv.legalpad)mk(0.22,0.02,0.3,0xfaf7e8,0.3,0.81,-7.25);
}

// ===================== AUDIO =====================
const audio={};
function initAudio(){if(audio.ctx)return;try{const ctx=new (window.AudioContext||window.webkitAudioContext)();audio.ctx=ctx;audio.master=ctx.createGain();audio.master.gain.value=CFG.vol;audio.master.connect(ctx.destination);
  const buf=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate);const d=buf.getChannelData(0);let last=0;for(let i=0;i<d.length;i++){last=(last+0.02*(Math.random()*2-1))/1.02;d[i]=last*3}
  const src=ctx.createBufferSource();src.buffer=buf;src.loop=true;const lp=ctx.createBiquadFilter();lp.type='lowpass';lp.frequency.value=400;audio.amb=ctx.createGain();audio.amb.gain.value=0.25*CFG.sfx;src.connect(lp).connect(audio.amb).connect(audio.master);src.start();
  const hum=ctx.createOscillator();hum.frequency.value=60;const hg=ctx.createGain();hg.gain.value=0.015;hum.connect(hg).connect(audio.master);hum.start();
  audio.music=ctx.createGain();audio.music.gain.value=CFG.music;audio.music.connect(audio.master);}catch(e){}}
function clang(){const c=audio.ctx;if(!c)return;const n=c.createBufferSource();const b=c.createBuffer(1,c.sampleRate*0.6,c.sampleRate);const d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*Math.exp(-i/(c.sampleRate*0.08));n.buffer=b;const f=c.createBiquadFilter();f.type='bandpass';f.frequency.value=900;f.Q.value=4;const g=c.createGain();g.gain.value=0.9*CFG.sfx;n.connect(f).connect(g).connect(audio.master);n.start()}
function chime(){const c=audio.ctx;if(!c)return;[660,520].forEach((fq,i)=>{const o=c.createOscillator();o.type='sine';o.frequency.value=fq;const g=c.createGain();g.gain.setValueAtTime(0,c.currentTime+i*0.35);g.gain.linearRampToValueAtTime(0.25*CFG.sfx,c.currentTime+i*0.35+0.02);g.gain.exponentialRampToValueAtTime(0.001,c.currentTime+i*0.35+0.6);o.connect(g).connect(audio.master);o.start(c.currentTime+i*0.35);o.stop(c.currentTime+i*0.35+0.7)})}
function voices(){const c=audio.ctx;if(!c)return;for(let i=0;i<3;i++){const o=c.createOscillator();o.type='sawtooth';o.frequency.value=110+Math.random()*90;const f=c.createBiquadFilter();f.type='bandpass';f.frequency.value=700;f.Q.value=2;const g=c.createGain();const t=c.currentTime+i*0.3;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(0.02*CFG.sfx,t+0.1);g.gain.linearRampToValueAtTime(0,t+0.5+Math.random()*0.4);o.connect(f).connect(g).connect(audio.master);o.start(t);o.stop(t+1)}}
let musicTimer=null,musicSeed=0;
function playMusic(seed,kind){stopMusic();if(!audio.ctx)return;musicSeed=seed;const r=TS.mulberry(seed);const scale=[0,2,3,5,7,9,10,12];const root=kind==='radio'?196:220;let step=0;const bpm=80+Math.floor(r()*50);
  const notes=Array.from({length:16},()=>r()<0.8?scale[Math.floor(r()*scale.length)]:null);const bass=Array.from({length:4},()=>scale[Math.floor(r()*4)]);
  musicTimer=setInterval(()=>{const c=audio.ctx;const n=notes[step%16];const t=c.currentTime;
    if(n!=null){const o=c.createOscillator();o.type=kind==='radio'?'triangle':'square';o.frequency.value=root*Math.pow(2,n/12);const g=c.createGain();g.gain.setValueAtTime(0.06,t);g.gain.exponentialRampToValueAtTime(0.001,t+0.25);let node=o.connect(g);if(kind==='radio'){const f=c.createBiquadFilter();f.type='bandpass';f.frequency.value=1500;f.Q.value=1.5;node=node.connect(f)}node.connect(audio.music);o.start(t);o.stop(t+0.3)}
    if(step%4===0){const o=c.createOscillator();o.type='sine';o.frequency.value=root/2*Math.pow(2,bass[(step/4|0)%4]/12);const g=c.createGain();g.gain.setValueAtTime(0.08,t);g.gain.exponentialRampToValueAtTime(0.001,t+0.5);o.connect(g).connect(audio.music);o.start(t);o.stop(t+0.55)}
    step++},60000/bpm/2)}
function stopMusic(){if(musicTimer)clearInterval(musicTimer);musicTimer=null}

// ===================== CAMERAS (exactly 25) — upgraded rig =====================
const CAMS=['First person','Third person — close','Third person — far','Over right shoulder','Over left shoulder','Top down','Isometric','Corner security camera','Security monitor grid (4 feeds)','Fisheye door peephole','Through the tray slot','Officer\'s view','Cellmate / nearest inmate view','Side-scroller','Front-facing','Orbit','Free-fly photo camera','Cinematic auto-director','Handheld documentary','Dolly follow','Low floor angle','Dollhouse cutaway','Night vision','Film noir','Courtroom sketch'];
const CAM_INFO=['Your own eyes. Head bob, lean (Q/Z), crouch (X).','Close chase cam with spring smoothing, look-ahead and wall fade.','Wide chase cam for navigating busy rooms.','Over the right shoulder with crosshair; ; swaps sides.','Over the left shoulder with crosshair; ; swaps sides.','Straight down. Wheel to change height; optional rotate-with-player.','True orthographic isometric. , and . rotate 90°.','Ceiling camera that keeps line of sight and tracks with lag.','Four live feeds; click a feed to open it full screen.','Real barrel-distortion fisheye through the door viewer.','Low letterboxed view through the food-tray slot.','Eyes of the officer escorting you — walk anywhere with WASD; he follows and keeps you in sight.','Eyes of the nearest inmate; N cycles inmates.','Side-on view along the room\'s long axis; optional orthographic.','Portrait framing in front of you.','Automatic orbit; drag the mouse to take over, wheel for radius.','Detached photo camera: Shift fast, Alt slow, Q/Z up/down, wheel FOV, P screenshot.','Context-aware director with six shot types and slow push-ins.','Documentary handheld with breathing and refocus wobble.','Camera on a dolly track along the room\'s long axis.','Floor-level hero angle with a slight Dutch tilt.','Walls facing the camera are cut away; , and . rotate.','Infrared look with animated grain and auto-gain at night.','High-contrast black and white with grain and blinds.','Courtroom sketch look with paper texture and 12 fps boil.'];
const CUT_MODES=new Set([7,8,9,10,11,12,24]);
const FOLLOW_MODES=new Set([1,2,3,4,18,19,20,22,23]);
const ZOOM_DEF={1:3.0,2:7.2,3:1.4,4:1.4,5:12,6:14,13:9,14:1.8,15:4,18:2.5,19:3.2,20:2.4,21:12,22:2.2,23:4,24:8};
const ZOOM_LIM={5:[5,30],6:[6,30],13:[4,20],15:[1.5,10],21:[6,22],24:[4,16]};
const lookOff={y:0,p:0};let camIdx=1;const camPos=new THREE.Vector3(0,5,5),camLook=new THREE.Vector3(),camVel=new THREE.Vector3(),lookVel=new THREE.Vector3();
const flyPos=new THREE.Vector3(),flyYaw={y:0,p:0};let snapCam=true,dirTimer=0,dirShot=0;
const ray=new THREE.Raycaster();
let isoSpin=0,curDist=3,shake=0,shoulder=1,isoRot=0,dollRot=0,orbitA=0,orbitHold=0,inmateIdx=0,secForce=null,lastMouse=0,leanV=0,bobPhase=0,sketchAcc=1,hudHidden=false,camRoll=0,camBookmark=null,wobT=0,povName='';
const secLook=new THREE.Vector3(),secVel=new THREE.Vector3();
const orthoCam=new THREE.OrthographicCamera(-10,10,10,-10,0.1,300);
const rt=new THREE.WebGLRenderTarget(512,512);
const postCam=new THREE.OrthographicCamera(-1,1,1,-1,0,1),postScene=new THREE.Scene();
const fishMat=new THREE.ShaderMaterial({uniforms:{t:{value:rt.texture},asp:{value:1}},vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}',
 fragmentShader:'uniform sampler2D t;uniform float asp;varying vec2 vUv;void main(){vec2 p=vUv*2.-1.;vec2 pa=vec2(p.x*asp,p.y);float r=length(pa)/max(asp,1.);vec2 q=p*mix(.5,1.,r*r);vec2 uv=q*.5+.5;if(r>.98){gl_FragColor=vec4(0.,0.,0.,1.);return;}vec3 c=texture2D(t,uv).rgb;c=pow(c,vec3(1./2.2));c*=1.-smoothstep(.55,.98,r);gl_FragColor=vec4(c*vec3(.88,1.,.95),1.);}'});
postScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2,2),fishMat));
const UPPER=[];scene.traverse(o=>{if(o.isMesh&&o.position.y>3.35&&o.position.x<100&&!wallMeshes.includes(o))UPPER.push(o)});
/*VIS3B*/
// ===================== VISUAL UPGRADE: sky dome + per-frame visual tick =====================
const skyMat=new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,fog:false,uniforms:{sunDir:{value:new THREE.Vector3(0,1,0)},top:{value:new THREE.Color(0x4a90d9)},hor:{value:new THREE.Color(0xbcd6ea)},day:{value:1},dusk:{value:0},t:{value:0}},
 vertexShader:'varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`uniform vec3 sunDir,top,hor;uniform float day,dusk,t;varying vec3 vD;
 float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
 float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
 float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*n(p);p*=2.03;a*=.5;}return s;}
 void main(){vec3 d=normalize(vD);float y=max(d.y,0.);vec3 col=mix(hor,top,pow(y,.5));float sd=max(dot(d,normalize(sunDir)),0.);
  col+=vec3(1.,.72,.42)*pow(sd,6.)*.45*(day*.5+dusk)+vec3(1.,.96,.85)*smoothstep(.9994,.9998,sd)*3.*step(.02,day+dusk);
  vec2 uv=d.xz/(d.y+.28)*1.3+vec2(t*.006,t*.002);float c=fbm(uv*1.5);c=smoothstep(.48,.82,c)*smoothstep(.0,.16,d.y);
  vec3 cc=mix(vec3(.10,.11,.16),vec3(1.),day)*(1.-.22*c)+vec3(1.,.55,.35)*dusk*.6;col=mix(col,cc,c*.85*(.3+day*.7));
  float st=step(.9972,h(floor(d.xz/(d.y+.3)*150.)))*(1.-day)*smoothstep(.1,.4,d.y);col+=vec3(st)*.9;
  if(d.y<0.)col=hor;gl_FragColor=vec4(col,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
 }`});
const skyDome=new THREE.Mesh(new THREE.SphereGeometry(600,40,20),skyMat);skyDome.renderOrder=-10;skyDome.frustumCulled=false;skyDome.userData.sky=true;scene.add(skyDome);
const _hz=new THREE.Color(),_tc=new THREE.Color(),_nc=new THREE.Color(0x03060f),_dc=new THREE.Color(0x3c86d8),_dsk=new THREE.Color(0xf0a070);let clockT=0;
function visualTick(dt,t,sa,day,night){
 const el=Math.sin(sa),sd=new THREE.Vector3(Math.cos(sa),Math.sin(sa),0.375);const dusk=Math.max(0,1-Math.min(1,Math.abs(el)/0.32))*0.85;
 skyMat.uniforms.sunDir.value.copy(sd);skyMat.uniforms.day.value=Math.max(0,Math.min(1,(el+0.05)/0.5));skyMat.uniforms.dusk.value=dusk;skyMat.uniforms.t.value=t;
 _tc.copy(_nc).lerp(_dc,skyMat.uniforms.day.value);skyMat.uniforms.top.value.copy(_tc);
 _hz.copy(scene.fog.color).lerp(_dsk,dusk*0.55);skyMat.uniforms.hor.value.copy(_hz);scene.fog.color.lerp(_hz,0.6);
 const ac=activeCam();skyDome.position.copy(ac.position);
 // sun + shadows follow the player; low-sun shadows stay soft
 sun.position.copy(sd).multiplyScalar(40);sun.position.y=Math.max(4,sun.position.y);sun.target.position.copy(player.position);sun.position.add(player.position);sun.target.updateMatrixWorld();
 sun.color.setHex(0xfff2dd).lerp(_dsk,dusk*0.6);
 // reflections + indoor fill follow time of day; fixtures glow at night
 const ei=0.22+0.78*Math.min(1,day*1.2);for(const k of ENVMATS)MAT[k].envMapIntensity=(k==='floor'?0.45:1)*ei;
 fillLights.forEach((l,i)=>{l.intensity=(night?34:16)*(i<2?1:0.7)});
 halos.forEach((h,i)=>{h.material.opacity=night?0.5:0.16});
 winGlow.forEach(g=>{g.material.color.setRGB(0.25+0.6*skyMat.uniforms.day.value,0.34+0.6*skyMat.uniforms.day.value,0.5+0.45*skyMat.uniforms.day.value)});
 clockT+=dt;if(clockT>0.5&&S){clockT=0;drawClock(Math.floor(TS.mod(S)))}
}

/*END VIS3B*/
const getZoom=i=>CFG.zoom[i]??ZOOM_DEF[i]??3;
function setZoom(i,v){const l=ZOOM_LIM[i]||[0.8,10];CFG.zoom[i]=Math.max(l[0],Math.min(l[1],v));saveCfg()}
function smoothDamp(cur,target,vel,st,dt){st=Math.max(1e-4,st);const o=2/st,x=o*dt,e=1/(1+x+0.48*x*x+0.235*x*x*x);const ch=cur.clone().sub(target);const tmp=vel.clone().addScaledVector(ch,o).multiplyScalar(dt);vel.sub(tmp.clone().multiplyScalar(o)).multiplyScalar(e);cur.copy(target.clone().add(ch.add(tmp).multiplyScalar(e)))}
const head=()=>player.position.clone().add(new THREE.Vector3(0,1.6*player.scale.y,0));
const fwd=()=>new THREE.Vector3(Math.sin(yaw),0,Math.cos(yaw));
function castDist(from,dir,dist){let best=dist;const side=new THREE.Vector3(dir.z,0,-dir.x).normalize().multiplyScalar(0.25);
  for(const off of [new THREE.Vector3(),side,side.clone().negate(),new THREE.Vector3(0,0.2,0)]){ray.set(from.clone().add(off),dir);ray.far=dist;const h=ray.intersectObjects(wallMeshes,false)[0];if(h)best=Math.min(best,Math.max(0.3,h.distance-0.25))}return best}
function clipSafe(from,to){const d=new THREE.Vector3().subVectors(to,from);const len=d.length();if(len<1e-3)return to;d.normalize();const want=castDist(from,d,len);
  if(want<curDist)curDist=want;else curDist+=(want-curDist)*Math.min(1,camDt*4);curDist=Math.min(curDist,len);return from.clone().addScaledVector(d,curDist)}
function ceilingFor(a){return a.key==='yard'?40:a.key==='dayroom'?6.6:3.35}
function losTo(from,to){const d=new THREE.Vector3().subVectors(to,from);const len=d.length();d.normalize();ray.set(from,d);ray.far=len-0.3;return !ray.intersectObjects(wallMeshes,false).length}
function secCam(area,t){const y=area.key==='yard'?6:(area.key==='dayroom'?6.2:3.2);const corners=[[area.x[0]+0.4,area.z[0]+0.4],[area.x[1]-0.4,area.z[0]+0.4],[area.x[0]+0.4,area.z[1]-0.4],[area.x[1]-0.4,area.z[1]-0.4]];
  const h=head();let best=null,bd=1e9;corners.forEach(c=>{const p=new THREE.Vector3(c[0],y,c[1]);if(areaAt(player.position.x,player.position.z)===area&&!losTo(p,h))return;const d=p.distanceTo(h);if(d<bd){bd=d;best=p}});
  const center=new THREE.Vector3((area.x[0]+area.x[1])/2,0.8,(area.z[0]+area.z[1])/2);
  return{pos:best||new THREE.Vector3(corners[0][0],y,corners[0][1]),look:center,los:!!best,sweep:center.clone().add(new THREE.Vector3(Math.sin((t||0)*0.3)*3,0,Math.cos((t||0)*0.3)*2))}}
function visibleInmates(){return npcs.filter(n=>n.mesh.visible).sort((a,b)=>a.mesh.position.distanceTo(player.position)-b.mesh.position.distanceTo(player.position))}
function nearestNPC(){const h=head();const v=visibleInmates().filter(n=>losTo(n.mesh.position.clone().setY(1.6),h));return v.length?v[inmateIdx%v.length]:null}
const fadedWalls=new Set();
function fadeWall(m,on){if(on){if(!m.userData.fm){m.userData.om=m.material;const f=m.material.clone();f.transparent=true;f.opacity=0.2;f.depthWrite=false;m.userData.fm=f}m.material=m.userData.fm}else if(m.userData.om)m.material=m.userData.om}
let playerOpacity=1;function setPlayerOpacity(o){if(Math.abs(o-playerOpacity)<0.02)return;playerOpacity=o;player.traverse(m=>{if(m.isMesh&&!m.userData.keep){m.material.transparent=o<1||!!m.material.userData.face;m.material.opacity=o}})}
function longAxis(a){return(a.x[1]-a.x[0])>=(a.z[1]-a.z[0])?'x':'z'}
let pivotVel=new THREE.Vector3();
function computeCam(dt,t){
  const area=areaAt(player.position.x,player.position.z);const f=fwd(),right=new THREE.Vector3(f.z,0,-f.x);const RM=CFG.reduceMotion;
  let h=head();
  // lean (FP) + look-ahead pivot
  leanV+=((kd(K().leanLeft)&&camIdx===0?1:0)-(kd(K().leanRight)&&camIdx===0?1:0)-leanV)*Math.min(1,dt*8);
  camDt=dt;let leanMax=0.35;if(Math.abs(leanV)>0.01){const ld=right.clone().multiplyScalar(Math.sign(leanV));ray.set(h,ld);ray.far=0.6;const lh=ray.intersectObjects(wallMeshes,false)[0];if(lh)leanMax=Math.max(0,lh.distance-0.2)}
  const pivot=h.clone().addScaledVector(right,Math.sign(leanV)*Math.min(Math.abs(leanV)*0.35,leanMax));const ahead=FOLLOW_MODES.has(camIdx)?moveVel.clone().multiplyScalar(0.3):new THREE.Vector3();
  let pos,look,fov=65,clip=true,roll=0,smooth=CUT_MODES.has(camIdx)?0.25:0.05+CFG.camSmooth*0.35,useOrtho=false,orthoH=8;camera.up.set(0,1,0);
  const third=(back,up,side=0,comp=false)=>{const pc=pitch*0.8;pos=pivot.clone().addScaledVector(f,-back*Math.cos(pc)).add(new THREE.Vector3(0,up-Math.sin(pc)*back,0)).addScaledVector(right,side);look=pivot.clone().add(ahead).addScaledVector(f,3.2).add(new THREE.Vector3(0,pitch*2,0));if(comp){look.addScaledVector(right,side*0.62);look.y-=0.28+Math.max(0,up-0.4)*0.12}};
  switch(camIdx){
  case 0:{bobPhase+=moveVel.length()*dt*2.2;const bob=CFG.bob&&!RM?Math.sin(bobPhase*Math.PI)*0.035*Math.min(1,moveVel.length()/2.8):0;
    pos=pivot.clone().addScaledVector(f,0.12).add(new THREE.Vector3(0,bob,0));look=pos.clone().add(new THREE.Vector3(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch)));clip=false;fov=tightArea(area)?58:75;roll=-leanV*0.12;smooth=0;break}
  case 1:third(getZoom(1),0.62,0.36,true);fov=57+Math.min(6,moveVel.length()*1.1);if(!RM)pos.y+=Math.sin(t*0.8)*0.012;break;case 2:third(getZoom(2),2.9,0.5,true);fov=52+Math.min(5,moveVel.length()*0.8);break;
  case 3:case 4:{let side=(camIdx===3?-0.55:0.55)*shoulder;ray.set(pivot,right.clone().multiplyScalar(Math.sign(side)));ray.far=0.8;if(ray.intersectObjects(wallMeshes,false).length)side=-side;third(getZoom(camIdx),0.2,side);fov=55;break}
  case 5:{const ht=getZoom(5)*((area.x[1]-area.x[0])>15?1.3:1);pos=player.position.clone().add(new THREE.Vector3(0,ht,0));look=player.position.clone();clip=false;if(CFG.topRotate)camera.up.copy(f);else camera.up.set(0,0,-1);break}
  case 6:{const a=Math.PI/4+isoRot*Math.PI/2+isoSpin;pos=player.position.clone().add(new THREE.Vector3(Math.sin(a)*20,20,Math.cos(a)*20));look=player.position.clone();clip=false;useOrtho=true;orthoH=getZoom(6)*0.45;break}
  case 7:{const s=secCam(secForce?areaByKey(secForce):area,t);pos=s.pos;const tgt=s.los?h:s.sweep;smoothDamp(secLook,tgt,secVel,0.6,dt);look=secLook.clone();fov=75;clip=false;break}
  case 8:third(4,2);break;
  case 9:{const d=area.door;pos=new THREE.Vector3(d[0]+d[2]*0.4,1.6,d[1]+d[3]*0.4);look=(area.key==='mycell'||area.key==='cells')?new THREE.Vector3(d[0]-d[2]*3,1.1,d[1]-d[3]*3):h.clone();fov=140;clip=false;break}
  case 10:{const d=area.door;pos=new THREE.Vector3(d[0]+d[2]*0.3,1.0+(RM?0:Math.sin(t*1.6)*0.012),d[1]+d[3]*0.3);look=player.position.clone().add(new THREE.Vector3(0,1.0,0));fov=40;clip=false;break}
  case 11:{pos=officer.position.clone().add(new THREE.Vector3(0,1.72,0));if(!losTo(pos,h)){const s=secCam(area,t);pos=s.los?s.pos.clone().setY(Math.min(s.pos.y,2.2)):pos}look=h.clone();fov=60;clip=false;break}
  case 12:{const n=nearestNPC();if(n){pos=n.mesh.position.clone().add(new THREE.Vector3(0,1.6*(n.p.height/1.75),0));look=h.clone();povName=n.p.name}else{third(3,1);povName=''}fov=70;clip=false;break}
  case 13:{clip=false;const d=getZoom(13);const ax=longAxis(area);pos=player.position.clone().add(ax==='x'?new THREE.Vector3(0,1.8,d):new THREE.Vector3(d,1.8,0));look=player.position.clone().add(new THREE.Vector3(0,1.2,0));fov=40;useOrtho=CFG.sideOrtho;orthoH=d*0.35;break}
  case 14:pos=h.clone().addScaledVector(f,getZoom(14)).add(new THREE.Vector3(0,-0.25,0));look=h.clone().add(new THREE.Vector3(0,0.05,0));fov=50;break;
  case 15:{clip=false;orthoHoldTick(dt);if(orbitHold<=0&&!RM)orbitA+=dt*CFG.orbitSpeed;const r=getZoom(15);pos=player.position.clone().add(new THREE.Vector3(Math.cos(orbitA)*r,2.4,Math.sin(orbitA)*r));look=h.clone();break}
  case 16:pos=flyPos.clone();look=flyPos.clone().add(new THREE.Vector3(Math.sin(flyYaw.y)*Math.cos(flyYaw.p),Math.sin(flyYaw.p),Math.cos(flyYaw.y)*Math.cos(flyYaw.p)));clip=false;fov=CFG.flyFov;smooth=0;break;
  case 17:{dirTimer+=dt;const nn=nearNPC&&nearNPC.mesh.position.distanceTo(player.position)<2.5?nearNPC:null;const moving=moveVel.length()>0.5;
    if(dirTimer>4.5){dirTimer=0;const pool=nn?[5,1]:moving?[4,2,0]:[0,1,2,3];dirShot=pool[(pool.indexOf(dirShot)+1)%pool.length]??pool[0];snapCam=true}
    const s=secCam(area,t);
    if(dirShot===0){pos=s.pos;look=h}else if(dirShot===1){pos=h.clone().addScaledVector(f,1.6).addScaledVector(right,0.6);look=h}else if(dirShot===2){pos=player.position.clone().add(new THREE.Vector3(1.5,0.25,1.5));look=h}
    else if(dirShot===3){pos=player.position.clone().add(new THREE.Vector3(0,9,6));look=player.position.clone()}else if(dirShot===4){pos=h.clone().addScaledVector(right,3);look=h.clone().addScaledVector(moveVel,0.5)}
    else{const np=(nn||{mesh:{position:player.position}}).mesh.position;const mid=np.clone().add(player.position).multiplyScalar(0.5).add(new THREE.Vector3(0,1.5,0));const d=new THREE.Vector3().subVectors(player.position,np).normalize();pos=player.position.clone().addScaledVector(d,1.2).add(new THREE.Vector3(0,1.75,0)).addScaledVector(new THREE.Vector3(d.z,0,-d.x),0.5);look=mid}
    fov=50-Math.min(8,dirTimer*1.8);smooth=0.4;break}
  case 18:{third(getZoom(18),0.5);const a=RM?0.2:1;pos.add(new THREE.Vector3((Math.sin(t*1.7)*0.05+Math.sin(t*4.3)*0.02+Math.sin(t*0.37)*0.04)*a,(Math.sin(t*1.57)*0.03+Math.sin(t*0.5)*0.03)*a,(Math.cos(t*1.1)*0.04+Math.sin(t*3.1)*0.015)*a));
    wobT+=dt;const w=wobT%7;fov=55-(w<0.5&&!RM?Math.sin(w/0.5*Math.PI)*4:0);roll=Math.sin(t*0.9)*0.02*a;break}
  case 19:{clip=false;const ax=longAxis(area);const d=getZoom(19);pos=new THREE.Vector3(player.position.x,1.5,player.position.z).add(ax==='x'?new THREE.Vector3(0,0,d):new THREE.Vector3(d,0,0));look=h.clone();fov=50;smooth=0.5;break}
  case 20:pos=player.position.clone().addScaledVector(f,-getZoom(20)).add(new THREE.Vector3(0,0.18,0));look=h.clone().add(new THREE.Vector3(0,0.35,0));fov=70;roll=0.1;break;
  case 21:{const a=Math.PI/4+dollRot*Math.PI/2;const r=getZoom(21);pos=player.position.clone().add(new THREE.Vector3(Math.sin(a)*r*0.75,r*0.8,Math.cos(a)*r*0.75));look=player.position.clone();fov=50;clip=false;break}
  case 22:third(getZoom(22),0.5);break;
  case 23:third(getZoom(23),1.5);fov=50;roll=RM?0:0.14;break;
  case 24:pos=player.position.clone().add(new THREE.Vector3(getZoom(24)*0.75,getZoom(24)*0.75,getZoom(24)));look=h;fov=40;clip=false;break;
  }
  if(clip)pos=clipSafe(h,pos);
  // tight room (e.g. your cell): if the chase camera is squeezed against you, switch to free look from your head
  const dd=pos.distanceTo(h);if(!FOLLOW_MODES.has(camIdx))tightLatch=false;else if(tightLatch){if(dd>1.15)tightLatch=false}else if(dd<0.7)tightLatch=true;
  let tight=false;if(tightLatch){tight=true;pos=pivot.clone().addScaledVector(f,-0.05);look=pos.clone().add(new THREE.Vector3(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch)));smooth=0.04}
  tightNow=tight;
  const ceil=ceilingFor(area);if(clip||FOLLOW_MODES.has(camIdx)){pos.y=Math.min(pos.y,ceil);pos.y=Math.max(pos.y,0.15)}
  // shake
  if(shake>0&&!RM){const s=shake*0.08;pos.add(new THREE.Vector3((Math.random()-0.5)*s,(Math.random()-0.5)*s,(Math.random()-0.5)*s));shake=Math.max(0,shake-dt*1.8)}
  // sketch boil: only update at 12 fps
  if(camIdx===24&&!RM){sketchAcc+=dt;if(sketchAcc<1/12&&!snapCam){applyFX();return}sketchAcc=0}
  if(!snapCam&&smooth>0&&camPos.distanceTo(pos)>4){snapCam=true;if(!FOLLOW_MODES.has(camIdx))flash()}
  if(snapCam||smooth===0){camPos.copy(pos);camLook.copy(look);camVel.set(0,0,0);lookVel.set(0,0,0)}else{smoothDamp(camPos,pos,camVel,smooth,dt);smoothDamp(camLook,look,lookVel,smooth*0.8,dt)}
  snapCam=false;
  camera.position.copy(camPos);camera.lookAt(camLook);if(FREELOOK_FIXED.has(camIdx)&&(lookOff.y||lookOff.p)){camera.rotateY(lookOff.y);camera.rotateX(lookOff.p)}camRoll+=(roll-camRoll)*Math.min(1,dt*5);if(camRoll)camera.rotateZ(camRoll);
  const targetFov=Math.max(20,Math.min(camIdx===0?(tightArea(area)?66:90):150,fov+(camIdx===16||camIdx===9?0:CFG.fov)));camera.fov+=(targetFov-camera.fov)*Math.min(1,dt*6);camera.updateProjectionMatrix();
  // ortho
  orthoActive=useOrtho;if(useOrtho){const asp=innerWidth/innerHeight;Object.assign(orthoCam,{left:-orthoH*asp,right:orthoH*asp,top:orthoH,bottom:-orthoH});orthoCam.position.copy(camera.position);orthoCam.quaternion.copy(camera.quaternion);orthoCam.updateProjectionMatrix()}
  // wall fade (follow modes) / dollhouse cut
  const now=new Set();
  if(FOLLOW_MODES.has(camIdx)&&CFG.wallFade){const d=new THREE.Vector3().subVectors(h,camera.position);const len=d.length();d.normalize();ray.set(camera.position,d);ray.far=Math.max(0,len-0.3);ray.intersectObjects(wallMeshes,false).forEach(x=>now.add(x.object))}
  fadedWalls.forEach(m=>{if(!now.has(m))fadeWall(m,false)});now.forEach(m=>fadeWall(m,true));fadedWalls.clear();now.forEach(m=>fadedWalls.add(m));
  const CUTAWAY=new Set([6,13,15,19,21,24,5]);const hide=new Set();
  if(CUTAWAY.has(camIdx)){const cp=activeCam().position;for(const off of [[0,1.6,0],[0,0.4,0],[0.35,1,0],[-0.35,1,0],[0,1,0.35],[0,1,-0.35]]){const tp=player.position.clone().add(new THREE.Vector3(...off));const d=new THREE.Vector3().subVectors(tp,cp);const len=d.length();d.normalize();ray.set(cp,d);ray.far=len;ray.intersectObjects(wallMeshes,false).forEach(x=>hide.add(x.object))}}
  const cut=camIdx===21;const cd=new THREE.Vector3(camera.position.x-player.position.x,0,camera.position.z-player.position.z).normalize();
  wallMeshes.forEach(m=>{m.visible=!hide.has(m)&&(!cut||!((m.position.x-player.position.x)*cd.x+(m.position.z-player.position.z)*cd.z>0.6&&m.position.distanceTo(player.position)<18))});
  UPPER.forEach(m=>m.visible=!cut&&!CUTAWAY.has(camIdx));tier3.visible=STYLES[(TS.curFac(S)||{y:'m'}).y].tier3&&!CUTAWAY.has(camIdx);
  {const cd2=camera.position.distanceTo(player.position);scene.fog.near=30+cd2;scene.fog.far=90+cd2*2}
  // player visibility
  player.userData.head.visible=camIdx!==0&&!tightNow;player.children.forEach(c=>{if(c!==player.userData.head&&c.geometry&&c.geometry.type==='SphereGeometry'&&c.position.y>1.55)c.visible=camIdx!==0});
  setPlayerOpacity(camIdx!==0&&!tightNow&&camera.position.distanceTo(h)<0.9?0.25:1);
  applyFX();
}
let camDt=1/60,tightLatch=false,orthoActive=false,tightNow=false;const FREELOOK_FIXED=new Set([5,7,9,10,11,12,13,14,17,19,20,21,24]);
function orthoHoldTick(dt){orbitHold=Math.max(0,orbitHold-dt)}
const activeCam=()=>orthoActive?orthoCam:camera;
function applyFX(){const fx=$('#fx');const cls=['','','','xh','xh','','','sec','sec','peep','slot','','pov','','','','photo'+(CFG.thirds?' thirds':''),'letter','hand','','','','nv','noir','sketch'][camIdx];fx.className=cls;
  const night=S&&(TS.mod(S)>=1320||TS.mod(S)<360);
  canvas.style.filter=camIdx===22?`grayscale(1) sepia(1) hue-rotate(60deg) saturate(4) brightness(${night?2.3:1.35}) contrast(1.2)`:camIdx===23?'grayscale(1) contrast(1.6) brightness(.85)':camIdx===24?'grayscale(1) contrast(2.4) brightness(1.4) sepia(.35)':(camIdx===7||camIdx===8)?'grayscale(.7) contrast(1.1)':'none';
  $('#grain').style.display=(camIdx===22||camIdx===23)?'block':'none';
  $('#fxstamp').innerHTML=(camIdx===7||camIdx===8)&&S?'<span class="rec">●</span> REC  CAM '+String(AREAS.indexOf(secForce?areaByKey(secForce):areaAt(player.position.x,player.position.z))+1).padStart(2,'0')+'  '+TS.dateStr(S.t)+' '+TS.timeStr(S.t):camIdx===22&&S?'IR <span class="rec">●</span>  BAT '+Math.round(S.inv.tablet?S.battery:87)+'%  GAIN '+(night?'HIGH':'AUTO'):'';
  $('#povlbl').textContent=camIdx===12&&povName?'Through the eyes of '+povName+' — N for next inmate':'';
  $('#gridlbl').style.display=camIdx===8?'grid':'none';
  if(CFG.camInfo){const c=activeCam();$('#caminfo').textContent=`cam ${camIdx+1} pos ${c.position.x.toFixed(1)},${c.position.y.toFixed(1)},${c.position.z.toFixed(1)} fov ${camera.fov.toFixed(0)} zoom ${getZoom(camIdx).toFixed(1)} ${orthoActive?'ortho':'persp'}`}else $('#caminfo').textContent=''}
function flash(){const f=$('#fade');f.style.transition='none';f.style.opacity=CFG.reduceMotion?0.4:0.85;requestAnimationFrame(()=>{f.style.transition='opacity .3s';f.style.opacity=0})}
function setCam(i,quiet){const prev=camIdx;camIdx=(i+25)%25;lookOff.y=lookOff.p=0;if(camIdx!==7)secForce=quiet==='grid'?secForce:null;
  if(CUT_MODES.has(camIdx)||CUT_MODES.has(prev)){snapCam=true;flash()}
  curDist=getZoom(camIdx);if(camIdx===16){flyPos.copy(camera.position);flyYaw.y=yaw;flyYaw.p=0}
  if(!quiet)toast('Camera '+(camIdx+1)+': '+CAMS[camIdx]);$('#camname').innerHTML=(CFG.favs.includes(camIdx)?'★ ':'')+(camIdx+1)+'. '+CAMS[camIdx]+' <span class="dim">'+keyName(K().cameras)+' to pick</span>';
  CFG.lastCam=camIdx;saveCfg()}
function cycleFav(d){const f=CFG.favs.slice().sort((a,b)=>a-b);if(!f.length){toast('No favourite cameras yet — star some in the picker.');return}let i=f.findIndex(x=>x===camIdx);i=i<0?0:(i+d+f.length)%f.length;setCam(f[i])}
function addShake(a){if(!CFG.reduceMotion)shake=Math.min(1,shake+a*CFG.shake);rumble(a)}
let shotPending=false;
function takeShot(){shotPending=true}
// grid feed labels (click to open)
$('#gridlbl').innerHTML=['Dayroom','Your cell','Yard','Live'].map((n,i)=>`<div data-feed="${i}"><span>CAM ${i+1} — ${n}</span></div>`).join('');
const GRID_KEYS=()=>{const a=areaAt(player.position.x,player.position.z).key;return['dayroom','mycell','yard',a==='dayroom'?'chow':a]};
document.querySelectorAll('[data-feed]').forEach(el=>el.onclick=()=>{secForce=GRID_KEYS()[+el.dataset.feed];setCam(7,'grid');toast('Feed opened: '+areaByKey(secForce).name)});
let lastAreaKey='';function autoAreaCam(){const a=areaAt(player.position.x,player.position.z).key;if(a!==lastAreaKey){lastAreaKey=a;const c=CFG.areaCams[a];if(c!=null&&c!==camIdx)setCam(c)}}

// ===================== CONTROLS =====================
const keys={};let pointerLocked=false,lastInput='kb';
const K=()=>CFG.keys;const kd=c=>!!keys[c];
const keyName=c=>!c?'?':c.replace(/^Key/,'').replace(/^Digit/,'').replace('BracketLeft','[').replace('BracketRight',']').replace('Backquote','`').replace('ShiftLeft','Shift').replace('Equal','+').replace('Minus','-').replace('Comma',',').replace('Period','.');
const moveVel=new THREE.Vector3();let crouchV=0,crouching=false,sprintLatch=false,sprintToggle=false,walkMode=false,autoWalk=false,lastWTap=0;
let pendX=0,pendY=0,rdrag=false,ldrag=false,targetCycle=0;
const ACTIONS={interact:()=>interact(),inventory:()=>isGuard()?openStation():openInventory(),tablet:()=>isGuard()?openShiftHistory():openTablet(),caseFile:()=>isGuard()?openStation():openCase(),family:()=>isGuard()?toast('Family contact is part of prisoner mode.'):openFamily(),roster:openRoster,cameras:openCameras,
  prevCam:()=>kd('ShiftLeft')?cycleFav(-1):setCam(camIdx-1),nextCam:()=>kd('ShiftLeft')?cycleFav(1):setCam(camIdx+1),pause:()=>setSpeed(speed?0:1),
  bookmark:()=>{S.bookmarks.push({t:S.t,label:'Bookmark '+TS.dateStr(S.t)+' '+TS.timeStr(S.t)});toast('Bookmarked')},debug:openDebug,log:openLog,
  recentre:()=>{if(camIdx===16){flyPos.copy(head());toast('Free camera returned to you')}else{yaw=player.rotation.y;pitch=0;lookOff.y=lookOff.p=0;isoSpin=0;snapCam=true;toast('Camera recentred')}},
  swapShoulder:()=>{shoulder*=-1;toast('Shoulder swapped')},screenshot:takeShot,cycleTarget:()=>{targetCycle++},nextInmate:()=>{inmateIdx++;snapCam=true},
  speedUp:()=>setSpeed({0:1,1:10,10:60,60:60}[speed]),speedDown:()=>setSpeed({60:10,10:1,1:0,0:0}[speed]),
  quickSave:()=>quickSave(),quickLoad:()=>quickLoad(),minimap:()=>{CFG.minimap=!CFG.minimap;saveCfg()},
  camBookmark:()=>{if(kd('ShiftLeft')&&camBookmark){setCam(16,1);flyPos.copy(camBookmark.p);flyYaw.y=camBookmark.y;flyYaw.p=camBookmark.pp;toast('Camera bookmark restored')}else{camBookmark={p:camera.position.clone(),y:camIdx===16?flyYaw.y:yaw,pp:camIdx===16?flyYaw.p:0};toast('Camera position bookmarked (Shift+'+keyName(K().camBookmark)+' to return)')}},
  hideHud:()=>{hudHidden=!hudHidden;document.body.classList.toggle('nohud',hudHidden)},travel:()=>openTravel(),
  autoWalk:()=>{autoWalk=!autoWalk;toast('Auto-walk '+(autoWalk?'on':'off'))},walkToggle:()=>{walkMode=!walkMode;toast(walkMode?'Walking':'Normal pace')},
  crouch:()=>{if(CFG.toggleCrouch){crouching=!crouching}},sprint:()=>{if(CFG.toggleSprint){sprintToggle=!sprintToggle;toast('Sprint '+(sprintToggle?'on':'off'))}},
  unlockSkip:()=>skipLock(),calendar:()=>openCalendar(),
  camOptions:()=>camOpt(kd('ShiftLeft')?-1:1),
  rotL:()=>{if(camIdx===6)isoRot--;else if(camIdx===21)dollRot--;else yaw+=Math.PI/2;snapCam=camIdx===6},rotR:()=>{if(camIdx===6)isoRot++;else if(camIdx===21)dollRot++;else yaw-=Math.PI/2;snapCam=camIdx===6}};
const HOLD=new Set(['forward','back','left','right','sprint','crouch','leanLeft','leanRight','flyUp','flyDown','holdFF']);
function modalButtons(){return[...document.querySelectorAll('#mbox .mb button:not([disabled]), #mbox .mb input, #mbox .mb select')]}
addEventListener('keydown',e=>{lastInput='kb';
  if(rebinding){e.preventDefault();if(e.code==='Escape'){rebinding=null;openSettings('keys');return}const clash=Object.entries(CFG.keys).find(([k,v])=>v===e.code&&k!==rebinding);
    if(clash){CFG.keys[clash[0]]=CFG.keys[rebinding];toast('Swapped with '+clash[0]+' (was also '+keyName(e.code)+')')}CFG.keys[rebinding]=e.code;rebinding=null;saveCfg();openSettings('keys');return}
  if(e.target.tagName==='INPUT'&&e.target.type!=='range'&&e.target.type!=='checkbox'||e.target.tagName==='SELECT'){if(e.code==='Escape')closeModal();return}
  if(['Tab','F5','F9','F2','F3','F4','F6','F7','F8','F10','Space','Quote','Slash'].includes(e.code)||(e.altKey&&e.code==='AltLeft'))e.preventDefault();
  keys[e.code]=true;if(mode==='court'){courtKey(e);return}if(mode!=='play')return;
  if(!modalOpen()&&funKey(e))return;
  if(e.code==='AltLeft'||e.code==='AltRight'){document.exitPointerLock?.();return}
  if(e.code==='Escape'){if(modalOpen())closeModal();else if(pointerLocked)document.exitPointerLock();else openMenu();return}
  if(modalOpen()){const bs=modalButtons();const cur=bs.indexOf(document.activeElement);
    if(/^Digit[1-9]$/.test(e.code)){const ch=[...document.querySelectorAll('#mbox [data-ch],#mbox [data-r],#mbox [data-v]')];const n=+e.code[5]-1;if(ch[n]){ch[n].click();e.preventDefault()}return}
    if(['ArrowDown','ArrowRight'].includes(e.code)||(e.code==='Tab'&&!e.shiftKey)){bs[(cur+1)%bs.length]?.focus();e.preventDefault();return}
    if(['ArrowUp','ArrowLeft'].includes(e.code)||(e.code==='Tab'&&e.shiftKey)){bs[(cur-1+bs.length)%bs.length]?.focus();e.preventDefault();return}
    if(e.code==='Enter'){(document.activeElement&&bs.includes(document.activeElement)?document.activeElement:bs.find(b=>b.tagName==='BUTTON'))?.click();e.preventDefault()}
    return}
  if(e.ctrlKey&&e.code==='KeyZ'){rewind(60);e.preventDefault();return}
  if(e.code===K().forward){const n=performance.now();if(!e.repeat&&n-lastWTap<280)sprintLatch=true;if(!e.repeat)lastWTap=n;autoWalk=false;cancelPath()}
  if([K().back,K().left,K().right].includes(e.code))cancelPath();
  if(camOptOpen()&&['Minus','Equal','Comma','Period','NumpadAdd','NumpadSubtract'].includes(e.code)){camOptAdj(['Minus','Comma','NumpadSubtract'].includes(e.code)?-1:1);return}
  const act=Object.keys(CFG.keys).find(k=>CFG.keys[k]===e.code&&ACTIONS[k]);
  if(act){if(e.repeat)return;ACTIONS[act]();return}
  if(/^Digit[0-9]$/.test(e.code)&&!e.repeat){const n=+e.code[5];setCam(n===0?9:n-1)}});
addEventListener('keyup',e=>{keys[e.code]=false;if(e.code===K().forward)sprintLatch=false});
addEventListener('blur',()=>{for(const k in keys)keys[k]=false;rdrag=false;if(CFG.pauseOnBlur&&mode==='play'&&S)setSpeed(0)});
canvas.addEventListener('contextmenu',e=>e.preventDefault());
canvas.addEventListener('mousedown',e=>{initAudio();lastInput='kb';if(mode!=='play'||modalOpen())return;
  if(e.button===2){rdrag=true;return}if(e.button===1){ACTIONS.recentre();e.preventDefault();return}
  if(e.button===3){setCam(camIdx-1);return}if(e.button===4){setCam(camIdx+1);return}
  if(e.button===0){if(CFG.scheme==='click'||e.ctrlKey){clickMove(e.clientX,e.clientY);return}ldrag=true;if(!isTouch&&CFG.captureMouse){try{const p=canvas.requestPointerLock();if(p&&p.catch)p.catch(()=>{})}catch(err){}}}});
addEventListener('mouseup',e=>{if(e.button===2)rdrag=false;if(e.button===0)ldrag=false});
document.addEventListener('pointerlockchange',()=>{pointerLocked=document.pointerLockElement===canvas});
addEventListener('mousemove',e=>{if(!pointerLocked&&!rdrag&&!ldrag)return;pendX+=e.movementX;pendY+=e.movementY});
function applyLook(dx,dy){if(!dx&&!dy)return;if(funLook(dx,dy))return;lastMouse=performance.now();const sx=CFG.sens,sy=CFG.sens*CFG.sensY*(CFG.invertY?-1:1);
  if(camIdx===16){flyYaw.y-=dx*sx;flyYaw.p=Math.max(-1.45,Math.min(1.45,flyYaw.p-dy*sy));return}
  if(camIdx===15){orbitA+=dx*sx;orbitHold=2;return}
  if(camIdx===6){isoSpin-=dx*sx;return}
  if(FREELOOK_FIXED.has(camIdx)){lookOff.y=Math.max(-2.6,Math.min(2.6,lookOff.y-dx*sx));lookOff.p=Math.max(-1.2,Math.min(1.2,lookOff.p-dy*sy));return}
  yaw-=dx*sx;const lim=(camIdx===0||tightNow)?1.45:0.9;pitch=Math.max(-lim,Math.min(lim,pitch-dy*sy))}
addEventListener('wheel',e=>{if(mode!=='play'||e.target!==canvas||modalOpen())return;const d=Math.sign(e.deltaY);if(funWheel(d))return;
  if(camIdx===16){CFG.flyFov=Math.max(15,Math.min(110,CFG.flyFov+d*4));saveCfg();return}setZoom(camIdx,getZoom(camIdx)*(d>0?1.12:0.89))},{passive:true});

// ---------- C: camera options carousel ----------
const tog=k=>({get:()=>CFG[k]?'On':'Off',adj:()=>{CFG[k]=!CFG[k];applyTouchCfg()}});
const num=(k,st,a,b,fmt)=>({get:()=>fmt?fmt(CFG[k]):(+CFG[k]).toFixed(st<0.01?4:st<1?2:0),adj:d=>{CFG[k]=Math.max(a,Math.min(b,+(CFG[k]+d*st).toFixed(5)))}});
const CAMOPTS=[
 ['Camera mode',{get:()=>(camIdx+1)+'. '+CAMS[camIdx],adj:d=>setCam(camIdx+d,true)}],
 ['Zoom / distance',{get:()=>getZoom(camIdx).toFixed(1),adj:d=>setZoom(camIdx,getZoom(camIdx)*(d>0?1.15:0.87))}],
 ['Field of view offset',num('fov',2,-20,25)],['Smoothing',num('camSmooth',0.1,0,1)],['Mouse sensitivity',num('sens',0.0005,0.0005,0.008)],
 ['Invert Y',tog('invertY')],['Shoulder side',{get:()=>shoulder>0?'Right':'Left',adj:()=>{shoulder*=-1}}],['Head bob',tog('bob')],['Wall fade',tog('wallFade')],
 ['Auto-recentre',tog('recentre')],['Shake',num('shake',0.25,0,2)],['Orbit speed',num('orbitSpeed',0.1,0,1.5)],['Top-down rotates with you',tog('topRotate')],
 ['Side-scroller orthographic',tog('sideOrtho')],['Rule-of-thirds grid',tog('thirds')],['Name tags',tog('tags')],['Minimap',tog('minimap')],['Reduce motion',tog('reduceMotion')],['Camera info overlay',tog('camInfo')],
 ['Recentre view now',{get:()=>'press + or −',adj:()=>ACTIONS.recentre()}]];
let camOptI=-1,camOptT=0;
function camOpt(d){if(camOptI<0||!$('#camopt').classList.contains('show'))camOptI=d>0?0:CAMOPTS.length-1;else camOptI=(camOptI+d+CAMOPTS.length)%CAMOPTS.length;showCamOpt()}
function showCamOpt(){const[n,o]=CAMOPTS[camOptI];const el=$('#camopt');el.classList.add('show');camOptT=performance.now();
  el.innerHTML=`<div class="dim">Camera options ${camOptI+1}/${CAMOPTS.length} · ${keyName(K().camOptions)} next · Shift+${keyName(K().camOptions)} back</div><div class="co"><button id="com">−</button><b>${esc(n)}</b><span>${esc(o.get())}</span><button id="cop">+</button></div><div class="dim">− / + (or , and .) change it</div>`;
  $('#com').onclick=()=>camOptAdj(-1);$('#cop').onclick=()=>camOptAdj(1)}
function camOptAdj(d){const o=CAMOPTS[camOptI][1];o.adj(d);saveCfg();showCamOpt()}
function camOptOpen(){return $('#camopt').classList.contains('show')&&performance.now()-camOptT<6000}
setInterval(()=>{if(!camOptOpen())$('#camopt').classList.remove('show')},500);
// ---------- touch ----------
const isTouch=('ontouchstart' in window)||navigator.maxTouchPoints>0||matchMedia('(pointer:coarse)').matches;const joy={x:0,y:0,full:false};
const isIOS=/iP(hone|ad|od)/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
let gyro={on:false,b0:null,g0:null};
if(isTouch){document.body.classList.add('touchUI');if(isIOS)document.body.classList.add('ios');$('#touch').style.display='block';
  const base=$('#joy'),knob=$('#knob');let jid=null,lid=null,lx=0,ly=0,lt=0,jx=0,jy=0,lastTap=0,lpTimer=null,pinch=null,twoT=0,moved=0;
  const inJoyZone=x=>CFG.leftHanded?x>innerWidth*0.55:x<innerWidth*0.45;
  // block browser gestures that fight the game (zoom, pull-to-refresh, callouts, double-tap zoom)
  ['gesturestart','gesturechange','gestureend'].forEach(ev=>document.addEventListener(ev,e=>e.preventDefault(),{passive:false}));
  document.addEventListener('dblclick',e=>e.preventDefault(),{passive:false});
  document.addEventListener('touchmove',e=>{if(e.touches.length>1&&!e.target.closest('#modal .mb'))e.preventDefault()},{passive:false});
  addEventListener('touchend',()=>{if(audio.ctx&&audio.ctx.state!=='running')audio.ctx.resume()},{passive:true});
  canvas.addEventListener('touchstart',e=>{lastInput='touch';initAudio();
    if(e.touches.length===2){const[a,b]=e.touches;pinch=Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY);twoT=performance.now();clearTimeout(lpTimer);e.preventDefault();return}
    for(const t of e.changedTouches){
      if(inJoyZone(t.clientX)&&jid===null){jid=t.identifier;jx=t.clientX;jy=t.clientY;if(CFG.joyFixed){const r=base.getBoundingClientRect();jx=r.left+r.width/2;jy=r.top+r.height/2}else{base.style.left=(jx-60)+'px';base.style.top=(jy-60)+'px';base.style.bottom='auto'}base.classList.add('active')}
      else if(lid===null){lid=t.identifier;lx=t.clientX;ly=t.clientY;lt=performance.now();moved=0;const n=performance.now();
        if(n-lastTap<300&&CFG.doubleTap){interact();vib(25)}lastTap=n;clearTimeout(lpTimer);lpTimer=setTimeout(()=>{if(moved<10){targetCycle++;vib(15);toast('Next target')}},550)}}e.preventDefault()},{passive:false});
  canvas.addEventListener('touchmove',e=>{
    if(e.touches.length===2&&pinch){const[a,b]=e.touches;const d=Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY);if(!funWheel(d<pinch?1:-1)||!photo)setZoom(camIdx,getZoom(camIdx)*pinch/d);pinch=d;e.preventDefault();return}
    for(const t of e.changedTouches){if(t.identifier===jid){let dx=(t.clientX-jx)/55,dy=(t.clientY-jy)/55;const l=Math.hypot(dx,dy);const dz=0.12;const k=l<dz?0:Math.min(1,(l-dz)/(1-dz))/Math.max(l,1e-6);dx*=k;dy*=k;
        joy.x=dx;joy.y=dy;joy.full=l>1.15;knob.style.transform=`translate(${Math.max(-1,Math.min(1,(t.clientX-jx)/55))*45}px,${Math.max(-1,Math.min(1,(t.clientY-jy)/55))*45}px)`;base.classList.toggle('sprint',joy.full)}
      else if(t.identifier===lid){const ddx=t.clientX-lx,ddy=t.clientY-ly;moved+=Math.abs(ddx)+Math.abs(ddy);if(moved>10)clearTimeout(lpTimer);
        const dt=Math.max(1,performance.now()-lt);const v=Math.hypot(ddx,ddy)/dt;const accel=1+Math.min(1.5,v*CFG.touchAccel);// faster swipes turn further
        pendX+=ddx*CFG.touchSens*accel;pendY+=ddy*CFG.touchSens*CFG.touchSensY*accel;lx=t.clientX;ly=t.clientY;lt=performance.now()}}e.preventDefault()},{passive:false});
  const endT=e=>{if(pinch&&e.touches.length<2){if(performance.now()-twoT<220){hudHidden=!hudHidden;document.body.classList.toggle('nohud',hudHidden)}pinch=null}
    for(const t of e.changedTouches){if(t.identifier===jid){jid=null;joy.x=joy.y=0;joy.full=false;knob.style.transform='';base.classList.remove('active','sprint');if(!CFG.joyFixed){base.style.left='';base.style.top='';base.style.bottom=''}}if(t.identifier===lid){lid=null;clearTimeout(lpTimer)}}};
  canvas.addEventListener('touchend',endT);canvas.addEventListener('touchcancel',endT);
  const tb=(id,fn,hold)=>{const el=$(id);if(!el)return;el.addEventListener('touchstart',e=>{e.preventDefault();e.stopPropagation();initAudio();lastInput='touch';vib(12);el.classList.add('down');fn(true)},{passive:false});
    el.addEventListener('touchend',e=>{e.preventDefault();el.classList.remove('down');if(hold)hold()},{passive:false});el.addEventListener('click',()=>fn(true))};
  tb('#tE',()=>{if(MG&&(MG.k==='push')){mgKey(K().right);return}interact()});tb('#tC',()=>setCam(camIdx+1));tb('#tCp',()=>setCam(camIdx-1));tb('#tM',()=>openMenu());
  tb('#tCr',()=>{crouching=!crouching;$('#tCr').classList.toggle('on',crouching)});tb('#tSp',()=>{sprintToggle=!sprintToggle;$('#tSp').classList.toggle('on',sprintToggle)});
  tb('#tTab',()=>ACTIONS.tablet());tb('#tInv',()=>ACTIONS.inventory());tb('#tCase',()=>ACTIONS.caseFile());tb('#tEm',()=>openEmotes());
  tb('#tGo',()=>openTravel());tb('#tCO',()=>camOpt(1));tb('#tCam',()=>openCameras());tb('#tMore',()=>document.body.classList.toggle('drawer'));
  tb('#tPL',()=>mgKey(K().left));tb('#tPR',()=>mgKey(K().right));tb('#tFull',()=>toggleFull());
  $('#prompt').addEventListener('click',()=>interact());$('#hudl').addEventListener('click',()=>document.body.classList.toggle('hudmini'));
  if(matchMedia('(max-width:900px)').matches)document.body.classList.add('hudmini');
  if(!(document.documentElement.requestFullscreen||document.documentElement.webkitRequestFullscreen))$('#tFull').style.display='none';
  // orientation hint for phones in portrait
  const ori=()=>{const phone=Math.min(innerWidth,innerHeight)<600;$('#rotate').style.display=phone&&innerHeight>innerWidth&&!CFG.portraitOK&&mode==='play'?'flex':'none';resize()};
  addEventListener('orientationchange',()=>setTimeout(ori,300));addEventListener('resize',ori);setInterval(ori,1500);
  $('#rotok').onclick=()=>{CFG.portraitOK=true;saveCfg();ori()}}
function toggleFull(){const d=document,el=d.documentElement;if(d.fullscreenElement||d.webkitFullscreenElement){(d.exitFullscreen||d.webkitExitFullscreen).call(d)}else{const p=(el.requestFullscreen||el.webkitRequestFullscreen).call(el);if(p&&p.then)p.then(()=>{try{screen.orientation.lock('landscape').catch(()=>{})}catch(e){}}).catch(()=>{})}}
// gyro aiming (Android: automatic; iOS: needs permission from a tap)
function enableGyro(on){gyro.on=on;gyro.b0=null;if(!on)return;const start=()=>addEventListener('deviceorientation',onGyro);
  if(typeof DeviceOrientationEvent!=='undefined'&&DeviceOrientationEvent.requestPermission){DeviceOrientationEvent.requestPermission().then(r=>{if(r==='granted')start();else{toast('Motion access was denied.');gyro.on=false}}).catch(()=>toast('Motion access needs a tap to allow.'))}else start()}
let gyroLast=null;
function onGyro(e){if(!gyro.on||e.beta==null)return;const land=Math.abs(window.orientation||screen.orientation?.angle||0)===90;const a=land?e.beta:e.gamma,b=land?e.gamma:e.beta;
  if(gyroLast){let dx=a-gyroLast[0],dy=b-gyroLast[1];if(Math.abs(dx)<20&&Math.abs(dy)<20){pendX+=dx*CFG.gyroSens*(land&&(screen.orientation?.angle===270||window.orientation===-90)?-1:1)*-8;pendY+=dy*CFG.gyroSens*8}}gyroLast=[a,b]}
// context-aware action button + touch-only minigame buttons
function updateTouchUI(){if(!isTouch)return;const e=$('#tE');let ic='✋';if(winView)ic='↩';else if(MG)ic=MG.k==='push'?'▶':'🏀';else if(nearNPC)ic='💬';else if(nearI){const l=nearI.l;ic=/Window/.test(l)?'🪟':/Phone/.test(l)?'📞':/Bunk/.test(l)?'🛏':/Shower/.test(l)?'🚿':/Basketball/.test(l)?'🏀':/Pull-up/.test(l)?'💪':/Officer/.test(l)?'👮':/Cell \d|door/.test(l)?'🚪':/Kiosk/.test(l)?'🛒':'✋'}else ic='·';
  if(e.textContent!==ic)e.textContent=ic;e.classList.toggle('dim2',ic==='·');document.body.classList.toggle('mgpush',!!(MG&&MG.k==='push'))}
function vib(ms){if(CFG.haptics&&navigator.vibrate)navigator.vibrate(ms)}

function applyTouchCfg(){document.documentElement.style.setProperty('--ts',CFG.touchScale||1);document.documentElement.style.setProperty('--to',CFG.touchOpacity||0.85);document.body.classList.toggle('bigTouch',!!CFG.bigTouch);document.body.classList.toggle('leftHanded',!!CFG.leftHanded);document.body.classList.toggle('hideTouch',!!CFG.hideTouch);document.body.classList.toggle('hiContrast',!!CFG.hiContrast)}

// ---------- gamepad ----------
let padPrev=[],padIdx=null;const padMove={x:0,y:0};let padSprint=false,padCrouch=false;
addEventListener('gamepadconnected',e=>{padIdx=e.gamepad.index;toast('🎮 Controller connected: '+e.gamepad.id.slice(0,40))});
addEventListener('gamepaddisconnected',()=>{padIdx=null;toast('Controller disconnected')});
function rumble(a){if(padIdx==null)return;const p=navigator.getGamepads()[padIdx];p?.vibrationActuator?.playEffect?.('dual-rumble',{duration:180,strongMagnitude:Math.min(1,a),weakMagnitude:Math.min(1,a*0.6)}).catch?.(()=>{})}
function pollPad(dt){if(padIdx==null)return;const p=navigator.getGamepads()[padIdx];if(!p)return;const dz=CFG.deadzone;const ax=v=>Math.abs(v)<dz?0:(v-Math.sign(v)*dz)/(1-dz);
  padMove.x=ax(p.axes[0]||0);padMove.y=ax(p.axes[1]||0);const rx=ax(p.axes[2]||0),ry=ax(p.axes[3]||0);
  if(padMove.x||padMove.y||rx||ry)lastInput='pad';if((rx||ry)&&!modalOpen()){pendX+=rx*CFG.padSens*dt*400;pendY+=ry*CFG.padSens*dt*400}
  const b=p.buttons.map(x=>x.pressed);const hit=i=>b[i]&&!padPrev[i];if(b.some(x=>x))lastInput='pad';
  padSprint=b[7];padCrouch=b[6];
  if(modalOpen()){const bs=modalButtons();const cur=bs.indexOf(document.activeElement);
    if(hit(13)||hit(15))bs[(cur+1)%bs.length]?.focus();if(hit(12)||hit(14))bs[(cur-1+bs.length)%bs.length]?.focus();
    if(hit(0))(bs.includes(document.activeElement)?document.activeElement:bs[0])?.click();if(hit(1))closeModal();}
  else if(mode==='play'&&b[6]&&[0,1,2,3].some(i=>hit(i))){doEmote(['wave','nod','pushups','clap'][[0,1,2,3].find(i=>hit(i))])}
  else if(mode==='play'){if(hit(0))interact();if(hit(1)&&modalOpen())closeModal();if(hit(2))openInventory();if(hit(3))openTablet();if(hit(4))setCam(camIdx-1);if(hit(5))setCam(camIdx+1);
    if(hit(8))openCameras();if(hit(9))openMenu();if(hit(10))ACTIONS.recentre();if(hit(11))ACTIONS.swapShoulder();if(hit(12))ACTIONS.speedUp();if(hit(13))ACTIONS.speedDown();if(hit(14))rewind(60);if(hit(15))$('#nextev').click()}
  padPrev=b}

// ---------- movement ----------
function collide(x,z){const r=0.28;for(const c of colliders){if(!c.on)continue;if(x+r>c.minx&&x-r<c.maxx&&z+r>c.minz&&z-r<c.maxz)return c}
  if(x<-23.7||x>29.7||z<-13.7||z>25.7)return{bounds:true};return null}
function pushOut(){const p=player.position;for(let it=0;it<3;it++){const c=collide(p.x,p.z);if(!c||c.bounds)return;const r=0.29;const opts=[[c.minx-r-p.x,0],[c.maxx+r-p.x,0],[0,c.minz-r-p.z],[0,c.maxz+r-p.z]];opts.sort((a,b)=>Math.abs(a[0]+a[1])-Math.abs(b[0]+b[1]));p.x+=opts[0][0];p.z+=opts[0][1]}}
function moveBasis(){if([0,1,2,3,4,11,12,14,15,22,23].includes(camIdx)||CFG.scheme==='tank')return{f:fwd(),r:new THREE.Vector3(Math.cos(yaw),0,-Math.sin(yaw))};
  const c=activeCam();const d=new THREE.Vector3();c.getWorldDirection(d);d.y=0;if(d.lengthSq()<0.01){d.copy(camera.up).applyQuaternion(new THREE.Quaternion());d.y=0;if(camIdx===5&&!CFG.topRotate)d.set(0,0,-1)}d.normalize();return{f:d,r:new THREE.Vector3(d.z,0,-d.x)}}
let stepAcc=0;
function footstep(){const c=audio.ctx;if(!c)return;const n=c.createBufferSource();const b=c.createBuffer(1,c.sampleRate*0.08,c.sampleRate);const d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*Math.exp(-i/(c.sampleRate*0.015));n.buffer=b;const f=c.createBiquadFilter();f.type='lowpass';f.frequency.value=500+Math.random()*200;const g=c.createGain();g.gain.value=0.25*CFG.sfx*(crouching?0.4:1);n.connect(f).connect(g).connect(audio.master);n.start()}
function movePlayer(dt){if(mode!=='play')return;if(winView){if([K().forward,K().back,K().left,K().right].some(kd)||joy.x||joy.y){winView=null;canvas.style.filter=''}else return}if(photo||replay||cine||(MG&&(MG.k==='push'||MG.k==='pull')))return;const blocked=modalOpen();
  crouching=CFG.toggleCrouch?crouching:(kd(K().crouch)||padCrouch);if(CFG.toggleCrouch&&padCrouch)crouching=true;
  crouchV+=((crouching?1:0)-crouchV)*Math.min(1,dt*10);player.scale.y=1-crouchV*0.3;
  let mx=0,mz=0,turn=0;
  if(!blocked){const tank=CFG.scheme==='tank';
    if(kd(K().forward))mz+=1;if(kd(K().back))mz-=1;{const lx=(kd('ArrowRight')?1:0)-(kd('ArrowLeft')?1:0),ly=(kd('ArrowDown')?1:0)-(kd('ArrowUp')?1:0);if((lx||ly)&&!tank)applyLook(lx*dt*700,ly*dt*500);if(tank&&ly)mz-=ly}
    if(tank){if(kd(K().left)||kd('ArrowLeft'))turn+=1;if(kd(K().right)||kd('ArrowRight'))turn-=1}else{if(kd(K().left))mx+=1;if(kd(K().right))mx-=1}
    mz-=joy.y+padMove.y;mx-=joy.x+padMove.x;if(autoWalk&&!mz)mz=1}
  yaw+=turn*dt*2.4;
  if(camIdx===16){const sp=6*dt*(kd('ShiftLeft')?3:1)*(kd('AltLeft')?0.3:1);const f=new THREE.Vector3(Math.sin(flyYaw.y),0,Math.cos(flyYaw.y)),r=new THREE.Vector3(f.z,0,-f.x);flyPos.addScaledVector(f,mz*sp).addScaledVector(r,mx*sp);if(kd(K().flyUp))flyPos.y+=sp;if(kd(K().flyDown))flyPos.y-=sp;
    flyPos.x=Math.max(-40,Math.min(45,flyPos.x));flyPos.z=Math.max(-30,Math.min(40,flyPos.z));flyPos.y=Math.max(0.2,Math.min(30,flyPos.y));mx=mz=0}
  // path following
  let dir=new THREE.Vector3();
  if((mx||mz)){cancelPath();const B=moveBasis();dir.addScaledVector(B.f,mz).addScaledVector(B.r,mx)}
  else if(path.length){const tgt=path[0];dir.set(tgt.x-player.position.x,0,tgt.z-player.position.z);if(dir.length()<0.35){path.shift();if(!path.length){cancelPath();toast('Arrived.')}dir.set(0,0,0)}
    stuckT+=dt;if(stuckT>1.5){if(player.position.distanceTo(stuckP)<0.25){cancelPath();toast('Path blocked.')}stuckT=0;stuckP.copy(player.position)}}
  if(dir.length()>1)dir.normalize();
  const sprinting=stamina>1&&(kd(K().sprint)&&!CFG.toggleSprint)||sprintToggle||sprintLatch||padSprint||joy.full;
  let spd=(walkMode?1.4:sprinting?5:2.8)*CFG.moveSpeed*(crouching?0.45:1);if(path.length&&!(mx||mz))spd=2.8*CFG.moveSpeed;
  const target=dir.multiplyScalar(spd);const rate=target.lengthSq()>moveVel.lengthSq()?10:14;moveVel.lerp(target,Math.min(1,dt*rate));if(moveVel.length()<0.02)moveVel.set(0,0,0);
  const p=player.position;const nx=p.x+moveVel.x*dt,nz=p.z+moveVel.z*dt;
  if(!collide(nx,p.z))p.x=nx;else{let ok=false;for(const o of [0.12,-0.12,0.24,-0.24])if(!collide(nx,p.z+o)){p.x=nx;p.z+=o*0.5;ok=true;break}if(!ok)moveVel.x=0}
  if(!collide(p.x,nz))p.z=nz;else{let ok=false;for(const o of [0.12,-0.12,0.24,-0.24])if(!collide(p.x+o,nz)){p.z=nz;p.x+=o*0.5;ok=true;break}if(!ok)moveVel.z=0}
  pushOut();
  const sp=moveVel.length();
  if(sp>0.1){let face=Math.atan2(moveVel.x,moveVel.z);if(CFG.strafe&&[1,2,3,4].includes(camIdx))face=yaw;let d=face-player.rotation.y;d=Math.atan2(Math.sin(d),Math.cos(d));player.rotation.y+=d*Math.min(1,dt*12);
    anim(player,performance.now()/1000*(sp/2.8),1);stepAcc+=dt*sp/1.6;if(stepAcc>0.55){stepAcc=0;footstep()}
    if(CFG.recentre&&FOLLOW_MODES.has(camIdx)&&performance.now()-lastMouse>2500&&mz>0){let d2=player.rotation.y-yaw;d2=Math.atan2(Math.sin(d2),Math.cos(d2));yaw+=d2*Math.min(1,dt*1.5)}}
  else anim(player,0,0);
  if(camIdx===0)player.rotation.y=yaw}
// ---------- auto-travel ----------
const PARENT={mycell:'dayroom',chow:'dayroom',medical:'chow',classroom:'chow',showers:'dayroom',library:'dayroom',visiting:'library',yard:'dayroom'};
const DOORS={mycell:[[1.5,-6.7],[1.5,-5.3]],chow:[[-12.7,0],[-11.3,0]],medical:[[-18,-6.7],[-18,-5.3]],classroom:[[-18,6.7],[-18,5.3]],showers:[[12.7,-3],[11.3,-3]],library:[[12.7,3],[11.3,3]],visiting:[[20.7,3],[19.3,3]],yard:[[0,6.7],[0,5.3]]};
let path=[],stuckT=0;const stuckP=new THREE.Vector3();
const pathRing=new THREE.Mesh(new THREE.RingGeometry(0.3,0.42,32),new THREE.MeshBasicMaterial({color:0x4fc3f7,transparent:true,opacity:.85,side:2}));pathRing.rotation.x=-Math.PI/2;pathRing.visible=false;scene.add(pathRing);
function chain(k){const c=[k];while(PARENT[c[c.length-1]])c.push(PARENT[c[c.length-1]]);return c}
function areaKeyAt(x,z){const a=AREAS.find(a=>a.key!=='cells'&&x>=a.x[0]&&x<=a.x[1]&&z>=a.z[0]&&z<=a.z[1]);return a?a.key:null}
function startPath(x,z,label){const A=areaKeyAt(player.position.x,player.position.z)||'dayroom',B=areaKeyAt(x,z);if(!B){toast('Can\'t walk there.');return}
  if(TS.isLocked(S)&&B!=='mycell'){toast('You\'re locked in right now.');return}
  const ca=chain(A),cb=chain(B);const lca=ca.find(k=>cb.includes(k));const pts=[];
  for(const k of ca){if(k===lca)break;pts.push(DOORS[k][0],DOORS[k][1])}
  const down=[];for(const k of cb){if(k===lca)break;down.unshift([DOORS[k][1],DOORS[k][0]])}down.forEach(([o,i])=>pts.push(o,i));pts.push([x,z]);
  path=pts.map(([a,b])=>new THREE.Vector3(a,0,b));pathRing.position.set(x,0.03,z);pathRing.visible=true;stuckT=0;stuckP.copy(player.position);autoWalk=false;if(label)toast('Walking to '+label+'…')}
function cancelPath(){path=[];pathRing.visible=false}
function clickMove(cx,cy){const nd=new THREE.Vector2(cx/innerWidth*2-1,-(cy/innerHeight)*2+1);ray.setFromCamera(nd,activeCam());const o=ray.ray.origin,d=ray.ray.direction;if(Math.abs(d.y)<1e-4)return;const t=-o.y/d.y;if(t<0)return;startPath(o.x+d.x*t,o.z+d.z*t)}
function openTravel(){const dests=[['Your bunk',2.2,-8.2],['Phones',-10.8,-3.2],['Kiosk',-10.8,3.5],['Officer station',0,2.4],['Chow hall',-20,0],['Medical',-18,-10],['Classroom',-18,9],['Showers',16,-2.5],['Library',16,2.2],['Law library terminal',19,1.8],['Visiting room',25,-1.5],['Yard',0,13]];
  showModal('Go to…',dests.map((d,i)=>`<button data-go="${i}">${d[0]}</button>`).join(' ')+'<p class="dim">You walk there automatically through doorways. Any movement key cancels. Ctrl+click (or click-to-move scheme) and minimap clicks also work.</p>');
  bind('[data-go]',b=>{const d=dests[+b.dataset.go];closeModal();startPath(d[1],d[2],d[0])})}
// ---------- targeting ----------
let nearI=null,nearNPC=null,curTarget=null;
const tRing=new THREE.Mesh(new THREE.RingGeometry(0.42,0.52,32),new THREE.MeshBasicMaterial({color:0xffb04a,transparent:true,opacity:.9,side:2}));tRing.rotation.x=-Math.PI/2;scene.add(tRing);
const tMark=new THREE.Mesh(new THREE.ConeGeometry(0.1,0.22,4),new THREE.MeshBasicMaterial({color:0xffb04a}));tMark.rotation.x=Math.PI;scene.add(tMark);
const tags=new Map();
function npcTag(n){if(tags.has(n.id))return tags.get(n.id);const c=document.createElement('canvas');c.width=256;c.height=48;const g=c.getContext('2d');g.fillStyle='rgba(0,0,0,.55)';g.fillRect(0,0,256,48);g.fillStyle='#fff';g.font='bold 26px sans-serif';g.textAlign='center';g.fillText((n.p.nick?n.p.nick+' · ':'')+n.p.name,128,33);
  const s=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(c),transparent:true}));s.scale.set(1.3,0.25,1);s.position.y=2.05;n.mesh.add(s);tags.set(n.id,s);return s}
function updatePrompt(t){nearI=null;nearNPC=null;const p=player.position;const R=CFG.range;const pf=new THREE.Vector3(Math.sin(player.rotation.y),0,Math.cos(player.rotation.y));const cand=[];
  const score=(x,z)=>{const d=Math.hypot(p.x-x,p.z-z);if(d>R)return null;const dir=new THREE.Vector3(x-p.x,0,z-p.z).normalize();return d-0.6*pf.dot(dir)};
  (isGuard()?GINTER:INTER).forEach(it=>{const s=score(it.p[0],it.p[1]);if(s!=null)cand.push({s,it,x:it.p[0],z:it.p[1]})});
  npcs.forEach(n=>{if(!n.mesh.visible)return;const s=score(n.mesh.position.x,n.mesh.position.z);if(s!=null)cand.push({s:s-0.1,n,x:n.mesh.position.x,z:n.mesh.position.z})});
  if(!isGuard()){const s=score(officer.position.x,officer.position.z);if(s!=null)cand.push({s,it:INTER.find(x=>/Officer station/.test(x.l)),x:officer.position.x,z:officer.position.z})}
  if(S.activeVisit&&!isGuard()){const s=score(visitor.position.x,visitor.position.z);if(s!=null)cand.push({s:s-0.2,it:INTER.find(x=>/Visiting table/.test(x.l)),x:visitor.position.x,z:visitor.position.z})}
  cand.sort((a,b)=>a.s-b.s);curTarget=cand.length?cand[targetCycle%cand.length]:null;
  if(curTarget){if(curTarget.n)nearNPC=curTarget.n;else nearI=curTarget.it}
  tRing.visible=tMark.visible=!!curTarget;if(curTarget){tRing.position.set(curTarget.x,0.03,curTarget.z);tMark.position.set(curTarget.x,(curTarget.n?2.3:1.7)+Math.sin(t*3)*0.08,curTarget.z);tMark.rotation.y+=0.03}
  npcs.forEach(n=>{const show=CFG.tags&&n.mesh.visible&&n.mesh.position.distanceTo(p)<6;if(show||tags.has(n.id))npcTag(n).visible=show});
  const g=lastInput==='pad'?'[A]':lastInput==='touch'?'[E button / double-tap]':'['+keyName(K().interact)+']';const more=cand.length>1?(lastInput==='pad'?'':' · '+keyName(K().cycleTarget)+' next ('+cand.length+')'):'';
  const el=$('#prompt');if(nearNPC){const r=S.npcRel[nearNPC.id]??50;el.textContent=g+' Talk to '+(nearNPC.p.nick?'"'+nearNPC.p.nick+'" ':'')+nearNPC.p.name+(nearNPC.isCM?' (cellmate)':'')+' — rel '+Math.round(r)+more;el.style.display='block'}
  else if(nearI){el.textContent=g+' '+nearI.l+more;el.style.display='block'}else el.style.display='none'}
// ---------- officer patrol ----------
const PATROL=[[0,4.3],[-9,4.6],[-9,-4.6],[9,-4.6],[9,4.6]];let patI=0;
function updateOfficer(dt){if(!officer||!S)return;const o=officer.position;let tx,tz;
  if(camIdx===11){const back=new THREE.Vector3(Math.sin(player.rotation.y),0,Math.cos(player.rotation.y)).multiplyScalar(-2.6);let p=player.position.clone().add(back);
    const hh=head();if(collide(p.x,p.z)||!losTo(p.clone().setY(1.7),hh)){p=player.position.clone().add(back.multiplyScalar(0.5));if(collide(p.x,p.z))p=player.position.clone().add(back.multiplyScalar(0.4))}
    if(o.distanceTo(player.position)>14||!losTo(o.clone().setY(1.7),hh)){o.copy(p)}
    tx=p.x;tz=p.z;const d=Math.hypot(tx-o.x,tz-o.z);if(d>0.15){const s=Math.min(d,Math.max(1.4,moveVel.length()*1.15)*dt);o.x+=(tx-o.x)/d*s;o.z+=(tz-o.z)/d*s;anim(officer,performance.now()/1000,1)}else anim(officer,0,0);
    officer.rotation.y=Math.atan2(player.position.x-o.x,player.position.z-o.z);const hd=officer.userData.head;if(hd)hd.rotation.y*=0.8;return}
  if(TS.isLocked(S)){tx=0;tz=4.3}else{[tx,tz]=PATROL[patI]}
  const d=Math.hypot(tx-o.x,tz-o.z);if(d<0.2){if(!TS.isLocked(S))patI=(patI+1)%PATROL.length;anim(officer,0,0)}else{const s=Math.min(d,1.1*dt);o.x+=(tx-o.x)/d*s;o.z+=(tz-o.z)/d*s;officer.rotation.y=Math.atan2(tx-o.x,tz-o.z);anim(officer,performance.now()/1000,1)}
  const hd=officer.userData.head;if(hd&&o.distanceTo(player.position)<10){let a=Math.atan2(player.position.x-o.x,player.position.z-o.z)-officer.rotation.y;a=Math.atan2(Math.sin(a),Math.cos(a));hd.rotation.y+=(Math.max(-1.2,Math.min(1.2,a))-hd.rotation.y)*Math.min(1,dt*4)}}
// ---------- HUD helpers: compass, minimap, hints, look hint ----------
const mini=$('#mini'),mg=mini.getContext('2d');const MW={x0:-25,x1:31,z0:-15,z1:27};
const w2m=(x,z)=>[(x-MW.x0)/(MW.x1-MW.x0)*mini.width,(z-MW.z0)/(MW.z1-MW.z0)*mini.height];
mini.addEventListener('click',e=>{const r=mini.getBoundingClientRect();const x=MW.x0+(e.clientX-r.left)/r.width*(MW.x1-MW.x0),z=MW.z0+(e.clientY-r.top)/r.height*(MW.z1-MW.z0);startPath(x,z,'map point')});
let hudT2=0;
function updateAux(t){if(performance.now()-hudT2<100)return;hudT2=performance.now();
  mini.style.display=CFG.minimap?'block':'none';
  if(CFG.minimap){mg.clearRect(0,0,mini.width,mini.height);mg.fillStyle='rgba(10,13,17,.8)';mg.fillRect(0,0,mini.width,mini.height);
    const cur=areaAt(player.position.x,player.position.z);AREAS.forEach(a=>{if(a.key==='cells')return;const[x0,z0]=w2m(a.x[0],a.z[0]),[x1,z1]=w2m(a.x[1],a.z[1]);mg.fillStyle=a===cur?'rgba(201,128,58,.35)':'rgba(120,140,160,.18)';mg.fillRect(x0,z0,x1-x0,z1-z0);mg.strokeStyle='rgba(200,210,220,.5)';mg.strokeRect(x0,z0,x1-x0,z1-z0)});
    mg.fillStyle='#9aa';npcs.forEach(n=>{if(n.hidden)return;const[x,z]=w2m(n.mesh.position.x,n.mesh.position.z);mg.fillRect(x-1,z-1,2,2)});
    mg.fillStyle='#5b8dd6';{const[x,z]=w2m(officer.position.x,officer.position.z);mg.fillRect(x-2,z-2,4,4)}
    if(path.length){mg.strokeStyle='#4fc3f7';mg.beginPath();let[x,z]=w2m(player.position.x,player.position.z);mg.moveTo(x,z);path.forEach(p=>{[x,z]=w2m(p.x,p.z);mg.lineTo(x,z)});mg.stroke()}
    const[px,pz]=w2m(player.position.x,player.position.z);const a=player.rotation.y;mg.fillStyle='#ffb04a';mg.beginPath();mg.moveTo(px+Math.sin(a)*6,pz+Math.cos(a)*6);mg.lineTo(px+Math.sin(a+2.5)*4,pz+Math.cos(a+2.5)*4);mg.lineTo(px+Math.sin(a-2.5)*4,pz+Math.cos(a-2.5)*4);mg.fill()}
  // compass (north = -z)
  const d=new THREE.Vector3();activeCam().getWorldDirection(d);const head=Math.atan2(d.x,-d.z)*180/Math.PI;
  $('#compass').innerHTML=[['N',0],['NE',45],['E',90],['SE',135],['S',180],['SW',225],['W',270],['NW',315]].map(([n,deg])=>{let df=((deg-head+540)%360)-180;return Math.abs(df)<80?`<span style="left:${50+df/80*50}%" class="${n.length===1?'big':''}">${n}</span>`:''}).join('')+'<i></i>';
  // objective hint
  const m=TS.mod(S);const R=[[390,'Breakfast','Chow hall'],[690,'Lunch','Chow hall'],[780,'Yard open','Yard'],[900,'Afternoon count','Your cell'],[1020,'Dinner','Chow hall'],[1290,'Lockdown','Your cell']];
  const nx=R.find(r=>r[0]>m)||R[0];let hint=S.activeVisit?'▶ Visit waiting — Visiting room ('+keyName(K().travel)+' to go)':S.pendingChoice?'▶ Decision needed':'Next: '+nx[1]+' '+TS.timeStr(nx[0])+' — '+nx[2];
  const ev=S.events.find(e=>e.imp);if(ev&&!S.activeVisit)hint+=' · Upcoming '+({hearing:'court hearing',trial:'trial',visit:'visit',appeal:'appeal step',parole:'parole hearing',transfer:'transfer',retrial:'retrial',petition:'petition ruling'}[ev.type]||ev.type)+' '+TS.dateStr(ev.t);
  $('#hint').textContent=hint;
  const pad=lastInput==='pad';$('#ctx').textContent=pad?'A interact · X belongings · Y tablet · LB/RB cameras · Back picker · Start menu · LT crouch · RT sprint · D-pad time':
    `${keyName(K().interact)} interact · ${keyName(K().cycleTarget)} next target · ${keyName(K().travel)} go to… · ${keyName(K().cameras)} cameras · ${keyName(K().camOptions)} camera options · arrows/drag look · ${keyName(K().sprint)} sprint · ${keyName(K().crouch)} crouch · wheel zoom · ${keyName(K().minimap)} map`;
  $('#lookhint').style.display=(!isTouch&&!pointerLocked&&!modalOpen()&&CFG.scheme!=='click'&&!rdrag&&!ldrag&&performance.now()-lastMouse>8000)?'block':'none'}
// grain canvas
const grain=$('#grain'),gctx=grain.getContext('2d');function drawGrain(){if(grain.style.display==='none')return;const im=gctx.createImageData(160,100);for(let i=0;i<im.data.length;i+=4){const v=Math.random()*255;im.data[i]=im.data[i+1]=im.data[i+2]=v;im.data[i+3]=camIdx===22?40:30}gctx.putImageData(im,0,0)}
function quickSave(){try{localStorage.setItem('ts_save',JSON.stringify({S,daily:TL.daily.slice(-60)}));toast('Quick-saved ('+keyName(K().quickLoad)+' to load)')}catch(e){toast('Save failed')}}
function quickLoad(){try{const d=JSON.parse(localStorage.getItem('ts_save'));if(d)loadState(d);else toast('No quick-save.')}catch(e){toast('Load failed')}}
let lastAutoDay=-1;function autoSave(){if(!CFG.autosave||!S)return;const d=TS.dayOf(S);if(d!==lastAutoDay){if(lastAutoDay>=0){try{localStorage.setItem('ts_save',JSON.stringify({S,daily:TL.daily.slice(-60)}))}catch(e){}}lastAutoDay=d}}
function decorateTooltips(){const T={'[data-sp="0"]':'Pause ('+keyName(K().pause)+')','[data-sp="1"]':'Normal speed','[data-sp="10"]':'10× ('+keyName(K().speedUp)+'/'+keyName(K().speedDown)+')','[data-sp="60"]':'60× (hold '+keyName(K().holdFF)+')','[data-rw="60"]':'Rewind 1 hour (Ctrl+Z)','#bcam':'Cameras ('+keyName(K().cameras)+')','#binv':'Belongings ('+keyName(K().inventory)+')','#btab':'Tablet ('+keyName(K().tablet)+')','#bcase':'Case file ('+keyName(K().caseFile)+')','#bfam':'Family ('+keyName(K().family)+')','#bros':'Registry ('+keyName(K().roster)+')','#blog':'Log ('+keyName(K().log)+')','#bmenu':'Menu (Esc)'};
  Object.entries(T).forEach(([s,t])=>{const el=document.querySelector(s);if(el)el.title=t})}

// ---------- camera self-test (runs in your browser with the real renderer) ----------
function cameraSelfTest(){const save={p:player.position.clone(),yaw,pitch,cam:camIdx,rm:CFG.reduceMotion,o:officer.position.clone(),mv:moveVel.clone()};CFG.reduceMotion=true;moveVel.set(0,0,0);
  const PTS=[['Your cell',1.5,-7.6],['Dayroom',-5,0],['Dayroom corner',11,5.2],['Chow hall',-18,0],['Medical',-18,-10],['Classroom',-18,10],['Showers',16,-2],['Library',16,3],['Visiting',25,0],['Yard',0,15]];
  const EXEMPT_LOS=new Set([9,16]),MOVING=new Set([15,17,18]);const rows=[];let pass=0,total=0;
  for(let m=0;m<25;m++){const fails=[];for(const [nm,x,z] of PTS){player.position.set(x,0,z);yaw=Math.PI;pitch=0;player.rotation.y=Math.PI;if(m===11)officer.position.set(x,0,z+2.6);setCam(m,true);snapCam=true;let t=0,maxJ=0,prev=null,bad='';
      for(let f=0;f<90;f++){t+=1/60;computeCam(1/60,t);const c=activeCam().position.clone();
        if(![c.x,c.y,c.z].every(Number.isFinite)){bad='NaN position';break}
        if(f>60&&prev&&!MOVING.has(m))maxJ=Math.max(maxJ,c.distanceTo(prev));prev=c}
      const c=activeCam().position,hh=head();total++;
      if(!bad&&m!==16&&m!==8&&c.y<3.5){const inside=colliders.find(k=>k.on&&k.door===undefined&&c.x>k.minx+0.02&&c.x<k.maxx-0.02&&c.z>k.minz+0.02&&c.z<k.maxz-0.02);if(inside)bad='camera inside a wall'}
      if(!bad&&!EXEMPT_LOS.has(m)&&m!==8){const d=new THREE.Vector3().subVectors(hh,c);const len=d.length();d.normalize();ray.set(c,d);ray.far=Math.max(0,len-0.35);const hit=ray.intersectObjects(wallMeshes.filter(w=>w.visible&&!(w.material.transparent&&w.material.opacity<0.5)),false)[0];if(hit)bad='view of you blocked by a wall'}
      if(!bad&&maxJ>0.02)bad='jitter '+maxJ.toFixed(3)+' m/frame';
      if(bad)fails.push(nm+': '+bad);else pass++}
    rows.push({m,fails})}
  player.position.copy(save.p);yaw=save.yaw;pitch=save.pitch;officer.position.copy(save.o);moveVel.copy(save.mv);CFG.reduceMotion=save.rm;setCam(save.cam,true);snapCam=true;
  console.table(rows.map(r=>({mode:(r.m+1)+' '+CAMS[r.m],result:r.fails.length?r.fails.join('; '):'OK'})));return{pass,total,rows}}
function openCamTest(){const r=cameraSelfTest();showModal('Camera self-test',`<p><b>${r.pass}/${r.total}</b> checks passed (25 modes × 10 locations). Each check runs the camera for 90 frames and tests for: invalid positions, camera inside a wall, walls hiding you, and frame-to-frame jitter.</p><table>${r.rows.map(x=>`<tr><td>${x.fails.length?'❌':'✅'}</td><td>${x.m+1}. ${CAMS[x.m]}</td><td class="dim">${x.fails.map(esc).join('<br>')||'OK in all 10 locations'}</td></tr>`).join('')}</table>`,true)}
// ---------- camera picker ----------
function openCameras(){const A=areaAt(player.position.x,player.position.z);
  showModal('Camera modes (25)','<div class="grid3">'+CAMS.map((c,i)=>`<div class="camcard ${i===camIdx?'on':''}" title="${esc(CAM_INFO[i])}"><button class="cambtn" data-c="${i}"><b>${i+1}</b> ${c}${i<10?` <kbd>${(i+1)%10}</kbd>`:''}</button><button class="star" data-fav="${i}">${CFG.favs.includes(i)?'★':'☆'}</button><div class="dim small">${esc(CAM_INFO[i])}</div></div>`).join('')+
  `</div><p><button id="camtest">🧪 Run camera self-test</button> <button id="areacam">Always use current camera in ${esc(A.name)}</button> <button id="clrarea">Clear area cameras</button> <button id="rzoom">Reset zoom for this mode</button> <button id="rall">Reset all camera settings</button></p><p class="dim">[ ] cycle · Shift+[ ] cycle favourites (★) · 1–0 modes 1–10 · wheel/pinch zoom · ${keyName(K().recentre)} recentre · ${keyName(K().screenshot)} screenshot · ${keyName(K().camBookmark)} bookmark view · ${keyName(K().hideHud)} hide HUD</p>`,true);
  bind('[data-c]',b=>{setCam(+b.dataset.c);closeModal()});bind('[data-fav]',b=>{const i=+b.dataset.fav;CFG.favs=CFG.favs.includes(i)?CFG.favs.filter(x=>x!==i):[...CFG.favs,i];saveCfg();openCameras()});
  $('#camtest').onclick=openCamTest;$('#areacam').onclick=()=>{CFG.areaCams[A.key]=camIdx;saveCfg();toast(A.name+' will use '+CAMS[camIdx])};$('#clrarea').onclick=()=>{CFG.areaCams={};saveCfg();toast('Cleared')};
  $('#rzoom').onclick=()=>{delete CFG.zoom[camIdx];saveCfg();toast('Zoom reset')};$('#rall').onclick=()=>{CFG.zoom={};CFG.favs=[];CFG.areaCams={};CFG.fov=0;CFG.camSmooth=0.5;saveCfg();openCameras()}}

// ---------- settings ----------
let rebinding=null;
const PRESETS={
  classic:{scheme:'classic'},tank:{scheme:'tank'},click:{scheme:'click'},
  oneHanded:{keys:{forward:'KeyW',back:'KeyS',left:'KeyA',right:'KeyD',interact:'KeyE',inventory:'KeyQ',tablet:'KeyR',caseFile:'KeyF',family:'KeyG',roster:'KeyT',cameras:'KeyV',prevCam:'KeyZ',nextCam:'KeyX',pause:'Space',bookmark:'Digit6',debug:'Backquote',log:'Digit7',recentre:'Digit4',swapShoulder:'Digit5',screenshot:'KeyP',cycleTarget:'Tab',nextInmate:'KeyN',speedUp:'Digit3',speedDown:'Digit2',quickSave:'F5',quickLoad:'F9',minimap:'KeyM',camBookmark:'KeyK',hideHud:'KeyO',travel:'KeyB',autoWalk:'CapsLock',walkToggle:'KeyU',crouch:'KeyC',sprint:'ShiftLeft',holdFF:'Digit1',leanLeft:'Digit8',leanRight:'Digit9',flyUp:'Digit8',flyDown:'Digit9',rotL:'Comma',rotR:'Period'}}};
let setTab='camera';
function openSettings(tab){if(tab)setTab=tab;const rng=(l,k,a,b,s)=>`<div class="srow"><label>${l}</label><input type="range" min=${a} max=${b} step=${s} value="${CFG[k]}" data-cfg="${k}"><em>${CFG[k]}</em></div>`;
  const chk=(l,k)=>`<div class="srow"><label>${l}</label><input type="checkbox" data-cfgb="${k}" ${CFG[k]?'checked':''}></div>`;
  const T={
   camera:rng('Camera smoothing','camSmooth',0,1,.05)+rng('Global FOV offset','fov',-20,25,1)+rng('Shake intensity','shake',0,2,.1)+rng('Orbit speed','orbitSpeed',0,1.5,.05)+rng('Free-fly FOV','flyFov',15,110,1)+chk('Head bob (first person)','bob')+chk('Fade walls between camera and you','wallFade')+chk('Auto-recentre behind you','recentre')+chk('Top-down rotates with you','topRotate')+chk('Side-scroller orthographic','sideOrtho')+chk('Rule-of-thirds grid (photo cam)','thirds')+chk('Camera debug info','camInfo'),
   controls:`<div class="srow"><label>Scheme</label>${['classic','tank','click'].map(s=>`<button data-preset="${s}" class="${CFG.scheme===s?'on':''}">${{classic:'Classic',tank:'Tank',click:'Click-to-move'}[s]}</button>`).join('')}</div>`+
     rng('Mouse sensitivity','sens',.0005,.008,.0005)+rng('Vertical sensitivity ×','sensY',.3,2,.1)+rng('Mouse smoothing','mouseSmooth',0,1,.05)+rng('Move speed ×','moveSpeed',.6,1.6,.05)+rng('Interact range (m)','range',1,3,.1)+
     chk('Capture mouse on click (off = drag to look)','captureMouse')+chk('Invert Y','invertY')+chk('Strafe (face camera direction)','strafe')+chk('Toggle sprint (instead of hold)','toggleSprint')+chk('Toggle crouch (instead of hold)','toggleCrouch')+chk('NPC name tags','tags')+chk('Minimap','minimap')+chk('Auto-save each in-game day','autosave')+chk('Pause when window loses focus','pauseOnBlur'),
   touch:`<p><button id="tfull2">⛶ Fullscreen</button> <button id="tgyro">${gyro.on?'📱 Gyro aim: ON':'📱 Gyro aim: OFF'}</button></p>`+rng('Touch look sensitivity','touchSens',.3,3,.1)+rng('Vertical look ×','touchSensY',.3,2,.1)+rng('Swipe acceleration','touchAccel',0,2,.1)+rng('Gyro sensitivity','gyroSens',.1,2,.1)+rng('Button size','touchScale',.7,1.6,.05)+rng('Button opacity','touchOpacity',.3,1,.05)+chk('Fixed joystick (instead of floating)','joyFixed')+chk('Double-tap to interact','doubleTap')+chk('Allow portrait mode','portraitOK')+chk('Large touch buttons','bigTouch')+chk('Left-handed layout','leftHanded')+chk('Hide touch buttons','hideTouch')+chk('Haptic feedback','haptics'),
   gamepad:rng('Stick deadzone','deadzone',.05,.4,.01)+rng('Stick look sensitivity','padSens',.5,5,.1)+`<p class="dim">${padIdx!=null?'Controller connected.':'No controller detected — press any button on it.'} Layout: A interact · B back · X belongings · Y tablet · LB/RB camera · LT crouch · RT sprint · Back picker · Start menu · L3 recentre · R3 swap shoulder · D-pad ↑↓ time speed, ← rewind 1h, → next event. In menus the D-pad moves focus and A selects.</p>`,
   access:chk('Day-change animations','dayAnim')+chk('Reduce motion (no bob, shake, handheld sway)','reduceMotion')+chk('High-contrast prompts','hiContrast')+chk('Subtitles','subs')+rng('Text size','text',12,24,1)+rng('Master volume','vol',0,1,.05)+rng('Music','music',0,1,.05)+rng('Effects','sfx',0,1,.05)+`<p><button data-preset="oneHanded">One-handed keyboard preset</button></p>`,
   keys:`<p class="dim">Click to rebind, right-click to reset one key. Conflicts are swapped automatically.</p><div class="grid3">${Object.entries(CFG.keys).map(([k,v])=>`<button data-k="${k}">${k}: <b>${rebinding===k?'press a key…':keyName(v)}</b></button>`).join('')}</div><button id="kreset">Reset all keys</button>`};
  showModal('Settings',`<div class="tabs">${Object.keys(T).map(t=>`<button data-st="${t}" class="${t===setTab?'on':''}">${t}</button>`).join('')}</div>${T[setTab]}`,true);
  bind('[data-st]',b=>openSettings(b.dataset.st));if($('#tfull2'))$('#tfull2').onclick=toggleFull;if($('#tgyro'))$('#tgyro').onclick=()=>{enableGyro(!gyro.on);setTimeout(()=>openSettings('touch'),300)};
  document.querySelectorAll('[data-cfg]').forEach(el=>el.oninput=()=>{CFG[el.dataset.cfg]=+el.value;el.nextElementSibling.textContent=el.value;if(audio.music)audio.music.gain.value=CFG.music;saveCfg();applyTouchCfg()});
  document.querySelectorAll('[data-cfgb]').forEach(el=>el.onchange=()=>{CFG[el.dataset.cfgb]=el.checked;saveCfg();applyTouchCfg()});
  bind('[data-preset]',b=>{const p=PRESETS[b.dataset.preset];if(p.keys)CFG.keys={...CFG.keys,...p.keys};if(p.scheme)CFG.scheme=p.scheme;saveCfg();toast('Preset applied: '+b.textContent);openSettings()});
  bind('[data-k]',b=>{rebinding=b.dataset.k;openSettings('keys')});document.querySelectorAll('[data-k]').forEach(b=>b.oncontextmenu=e=>{e.preventDefault();CFG.keys[b.dataset.k]=DEF_KEYS[b.dataset.k];saveCfg();openSettings('keys')});
  const kr=$('#kreset');if(kr)kr.onclick=()=>{CFG.keys={...DEF_KEYS};saveCfg();openSettings('keys')}}
function openHelp(){const rows=Object.entries(CFG.keys).map(([k,v])=>[k.replace(/([A-Z])/g,' $1').toLowerCase(),keyName(v)]);
  showModal('Controls',`<p class="dim">Generated from your current bindings (${CFG.scheme} scheme).</p><table>${[['move','WASD / arrows · tank scheme: A/D turn'],['look','drag with left or right mouse, arrow keys, or click to capture (Alt releases)'],['camera options','C steps through them, Shift+C back, − / + change'],...rows,['cameras 1–10','number keys'],['favourite cameras','Shift + [ / ]'],['zoom','mouse wheel / pinch'],['quick rewind','Ctrl+Z'],['double-tap forward','sprint'],['mouse back/forward','cycle cameras'],['middle click','recentre'],['Ctrl+click / minimap click','walk there']].map(r=>`<tr><td>${r[0]}</td><td><kbd>${esc(r[1])}</kbd></td></tr>`).join('')}</table>`,true)}

// ===================== IMPROVEMENT CHECKLIST (markable) =====================
const CAM_IMP=[
'Critically-damped spring smoothing for camera position','Separate spring smoothing for the look target','Camera smoothing slider in Settings','Smooth FOV transitions between modes','Global FOV offset slider','Mouse-wheel zoom for every follow camera','Per-mode zoom limits','Zoom remembered per mode across sessions','Four-ray collision probe (centre, left, right, up)','Collision pulls in instantly, eases back out slowly',
'Walls between camera and you fade to transparent','Ceiling clamp per room (no camera through ceilings)','Floor clamp (camera never below floor)','Your character fades when the camera gets too close','Head bob in first person (toggle)','Lean left/right in first person','Look-ahead: follow cams lead in your movement direction','Auto-recentre behind you after mouse idle (toggle)','Recentre key','Camera shake on doors, lockdowns and events',
'Shake intensity slider (0 = off)','Fade-flash transition on hard cuts','Fixed cameras cut, follow cameras blend','Camera name HUD shows picker key and ★ favourite','Favourite cameras + Shift+[ ] to cycle only favourites','Per-room automatic camera (“always use in this room”)','Screenshot key saves a PNG','Hide-HUD key for clean shots','Last camera mode restored on next session','Camera debug info overlay (position, FOV, zoom)',
'First person: body visible when looking down (head hidden)','First person: wider 75° base FOV','First person: lean adds slight roll','First person: crouch lowers eye height','Third close: shoulder pivot follows crouch and lean','Third close: pitch orbits camera up/down around you','Third far: wall fade keeps you visible in crowds','Third far: ceiling-aware height in low rooms','Shoulder cams: swap shoulder key','Shoulder cams: crosshair dot',
'Shoulder cams: auto-swap side when a wall blocks it','Top down: height scales with room size','Top down: optional rotate-with-player','Top down: wheel zoom 5–30 m','Isometric: true orthographic projection','Isometric: rotate in 90° steps (, and .)','Security: picks the corner with line of sight to you','Security: tracks you with mechanical lag','Security: sweeps the room when you are out of view','Security: blinking REC, camera number and timestamp',
'Monitor grid: labelled feeds','Monitor grid: click a feed to open it full screen','Monitor grid: highlights the feed you are on','Peephole: real barrel-distortion fisheye shader','Peephole: door-glass tint and circular vignette','Tray slot: letterboxed slot framing','Tray slot: subtle breathing parallax','Officer view: officer now patrols the dayroom','Officer view: officer’s head turns to watch you','Inmate view: N cycles through nearby inmates',
'Inmate view: on-screen “through the eyes of …” label','Side-scroller: optional orthographic projection','Side-scroller: camera aligns to the room’s long axis','Side-scroller: camera-relative movement','Front-facing: movement stays player-relative','Front-facing: low portrait framing','Orbit: orbit speed slider','Orbit: drag mouse to take over, auto resumes after 2 s','Orbit: wheel sets orbit radius','Free-fly: Shift fast / Alt slow',
'Free-fly: clamped to world bounds','Free-fly: wheel changes FOV','Free-fly: rule-of-thirds grid option','Free-fly: recentre key returns camera to you','Cinematic: six shot types','Cinematic: context-aware shots (talking, walking, idle)','Cinematic: two-shot framing when near an inmate','Cinematic: slow push-in during each shot','Handheld: layered multi-frequency sway','Handheld: breathing motion',
'Handheld: periodic refocus zoom wobble','Dolly: track runs along the room’s long axis','Dolly: smoothed lateral lag','Low floor: Dutch tilt','Low floor: floor clamp keeps lens above ground','Dollhouse: cuts any wall facing the camera, any angle','Dollhouse: rotate view in 90° steps','Dollhouse: upper tier hidden for a clear view','Night vision: animated sensor grain','Night vision: auto-gain brighter at night',
'Night vision: IR / battery / gain readout','Film noir: animated film grain','Film noir: Dutch angle','Film noir: venetian-blind shadows drift','Sketch: high-contrast ink look','Sketch: paper texture overlay','Sketch: 12 fps “line boil” camera stepping','Camera picker: hotkeys, descriptions and ★ toggles','Camera bookmark: save a view and return with Shift','Picker: reset zoom per mode / reset all camera settings'];
const CTRL_IMP=[
'Movement acceleration','Movement deceleration/friction','Sprint (hold Shift)','Walk-pace toggle (CapsLock)','Crouch (X) with slower, quieter steps','Smooth turning of your character','Strafe option (face camera direction)','Move-speed slider','Push-out collision resolution (never stuck in walls)','Corner slip / doorway assist',
'Footstep sounds','Footstep rate follows speed','Click-to-move (Ctrl+click or scheme)','Auto-walk toggle (U)','Destination marker ring','“Go to…” menu (Y) for every key location','Pathfinding through doorways','Any movement key cancels auto-travel','Stuck detection cancels blocked paths','Highlight ring under your interaction target',
'Targeting prefers what you face','Tab cycles between nearby targets','Interact range slider','Floating marker above the current target','Inmate name tags within 6 m (toggle)','Compass heading strip','Minimap with rooms, inmates, officer and path','Minimap toggle (M)','Click the minimap to walk there','Objective hint: next routine and upcoming event',
'Mouse sensitivity slider','Invert Y','Mouse smoothing slider','Per-mode pitch limits','“Click to look” hint when the mouse isn’t captured','Alt releases the mouse','Hold right mouse to look without capture','Tank control scheme','Gamepad support','Left stick movement',
'Right stick look','Stick deadzone slider','A: interact','B: back / close','X: belongings','Y: tablet','LB/RB: cycle cameras','LT crouch, RT sprint','D-pad up/down: time speed','D-pad left/right: rewind 1 h / next event',
'Start: menu','Back: camera picker','L3 recentre, R3 swap shoulder','Gamepad navigates menus (D-pad focus, A select)','Controller rumble on events','Controller connect/disconnect notices','Stick look sensitivity slider','Prompts switch to gamepad glyphs','Floating touch joystick (appears under your thumb)','Full joystick tilt sprints',
'Pinch to zoom the camera','Double-tap to interact','Touch buttons: crouch, sprint, tablet, belongings, case','Large touch buttons option','Haptic feedback on touch','Touch look sensitivity slider','Hide touch buttons option','Long-press cycles targets','Left-handed touch layout','Previous-camera touch button',
'Browser pinch/scroll gestures blocked in-game','Bigger time controls on touch screens','Tooltips with hotkeys on the time bar','Movement keys are rebindable','Rebind conflict detection with automatic swap','Right-click a binding to reset just that key','Arrow/Tab keyboard navigation in menus','Number keys pick dialogue choices','Esc closes menus, then releases mouse, then opens menu','Enter activates the focused / first button',
'Hold G for 60× fast-forward','+ / − change time speed','Ctrl+Z rewinds 1 hour','F5 quick-save / F9 quick-load','Auto-save each in-game day (toggle)','Held keys don’t re-trigger toggles','Context hint bar at the bottom','Controls screen generated from your bindings','Hold-or-toggle for sprint and crouch','Reduce-motion accessibility option',
'One-handed keyboard preset','High-contrast prompts option','Keys cleared when the window loses focus','Pause when the window loses focus (toggle)','Double-tap forward to sprint','Mouse wheel over menus never zooms the camera','Mouse back/forward buttons cycle cameras','Middle-click recentres','Control scheme presets: Classic / Tank / Click-to-move','All control settings saved between sessions'];
function openImprovements(){let M={};try{M=JSON.parse(localStorage.getItem('ts_marks')||'{}')}catch(e){}
  const sect=(title,arr,p)=>{const done=arr.filter((_,i)=>M[p+i]).length;return `<h4>${title} — ${done}/${arr.length} checked</h4><div class="implist">${arr.map((s,i)=>`<label><input type="checkbox" data-mk="${p+i}" ${M[p+i]?'checked':''}> <b>${p==='c'?'C':'K'}${i+1}</b> ${esc(s)}</label>`).join('')}</div>`};
  showModal('Improvement checklist (300)',`<p class="dim">Tick each one as you try it. Your marks are saved in this browser.</p><button id="mkall">Mark all</button> <button id="mknone">Clear all</button>${sect('Camera improvements',CAM_IMP,'c')}${sect('Control improvements',CTRL_IMP,'k')}${sect('Fun improvements (cameras & controls)',FUN_IMP,'f')}`,true);
  document.querySelectorAll('[data-mk]').forEach(el=>el.onchange=()=>{M[el.dataset.mk]=el.checked;try{localStorage.setItem('ts_marks',JSON.stringify(M))}catch(e){}});
  $('#mkall').onclick=()=>{CAM_IMP.forEach((_,i)=>M['c'+i]=1);CTRL_IMP.forEach((_,i)=>M['k'+i]=1);FUN_IMP.forEach((_,i)=>M['f'+i]=1);try{localStorage.setItem('ts_marks',JSON.stringify(M))}catch(e){}openImprovements()};
  $('#mknone').onclick=()=>{M={};try{localStorage.setItem('ts_marks','{}')}catch(e){}openImprovements()}}

// ===================== INTERACTABLES =====================
const INTER=[
 {p:[1.5,-9.05],l:'Window — look outside',f:()=>lookOutWindow()},
 {p:[2.4,-8.2],l:'Bunk — sleep / rest',f:()=>doA(()=>A.sleep(S))},
 {p:[0.5,-8.9],l:'Sink & toilet — wash up',f:()=>doA(()=>A.wash(S))},
 {p:[0.8,-7.4],l:'Desk & locker — belongings, letters, cooking',f:()=>openInventory()},
 {p:[1.5,-6.35],l:'Cell door — wait for doors to open',f:()=>TS.isLocked(S)?skipLock():toast('Door is open. The dayroom is through here.')},
 {p:[-11.2,-3.2],l:'Phones — call family',f:()=>openFamily('call')},
 {p:[-11.2,3.5],l:'Kiosk — commissary, messages, charging',f:()=>openTablet('commissary',true)},
 {p:[0,2.6],l:'Officer station — requests, job, exchange',f:()=>openOfficer()},
 {p:[-22.6,0],l:'Serving line — chow',f:()=>doA(()=>{const m=TS.mod(S);if((m>=390&&m<450)||(m>=690&&m<750)||(m>=1020&&m<1080)){S.meters.hunger=Math.max(0,S.meters.hunger-10);TS.timePass(S,20);return'You get a second tray portion and eat with the tier.'}return'Chow is served at 06:30, 11:30 and 17:00 (trays are automatic).'})},
 {p:[16,-3],l:'Showers',f:()=>doA(()=>A.shower(S))},
 {p:[16,2.6],l:'Library — read',f:()=>doA(()=>A.read(S))},
 {p:[19.3,1.6],l:'Law library terminal — work on your case',f:()=>openCase()},
 {p:[-18,-10.2],l:'Medical — sick call',f:()=>doA(()=>A.sickCall(S))},
 {p:[-18,9],l:'Classroom — attend program',f:()=>doA(()=>A.program(S))},
 {p:[0,14.6],l:'Pull-up bar — exercise',f:()=>doA(()=>A.exercise(S))},
 {p:[0,22],l:'Basketball court — play',f:()=>doA(()=>A.exercise(S))},
 {p:[25,-2],l:'Visiting table',f:()=>visit()},
];
function interact(){initAudio();if(winView){winView=null;canvas.style.filter='';return}if(skipCine())return;if(MG){mgKey(K().interact);return}if(S.released)return showSummary();vib(20);if(isGuard()){if(nearNPC)return guardTalk(nearNPC.id);if(nearI)nearI.f();return}if(nearNPC)return talk(nearNPC.id);if(nearI&&funInteractTarget(nearI))return;if(nearI)nearI.f()}
function doA(fn){const r=fn();after();if(r)toast(r)}

// ===================== FUN PACK: 100 camera + control improvements =====================
const FUN_DEF={fov:true,speedlines:true,heartbeat:true,lowhealth:true,eventzoom:true,roomcards:true,wake:true,doorcut:true,alarm:true,haze:true,glare:true,weather:true,beat:true,stresstilt:true,dialogcam:true,mailanim:true,letterbox:false,grain:false,vignette:0.25,intro:true,particles:true,headlook:true,idle:true,moodwalk:true,stamina:true,npcreact:true,confetti:true};
CFG.fun={...FUN_DEF,...(CFG.fun||{})};
let FUN={stats:{dist:0,steps:0,emotes:0,emoteNear:0,push:0,pushBest:0,pull:0,pullBest:0,made:0,streakBest:0,laps:0,lapBest:0,planeBest:0,toss:0,photos:0,wakes:0,camsUsed:[],chDone:0},ach:{},col:{},ch:null,album:[]};
try{const f=JSON.parse(localStorage.getItem('ts_fun')||'null');if(f)FUN={...FUN,...f,stats:{...FUN.stats,...(f.stats||{})}}}catch(e){}
let funSaveT=0;function funSave(){if(performance.now()-funSaveT<2000)return;funSaveT=performance.now();try{localStorage.setItem('ts_fun',JSON.stringify({...FUN,album:FUN.album.slice(-24)}))}catch(e){try{FUN.album=FUN.album.slice(-8);localStorage.setItem('ts_fun',JSON.stringify(FUN))}catch(e2){}}}
const FX=$('#funfx');
const fxl=id=>{let e=document.getElementById(id);if(!e){e=document.createElement('div');e.id=id;e.className='fl';FX.appendChild(e)}return e};
['f_speed','f_heart','f_alarm','f_glare','f_letter','f_vig','f_flash','f_title','f_env','f_replay','f_mg'].forEach(fxl);
const rainC=document.createElement('canvas');rainC.id='f_rain';rainC.width=480;rainC.height=300;FX.appendChild(rainC);const rctx=rainC.getContext('2d');
const confC=document.createElement('canvas');confC.id='f_conf';confC.width=innerWidth;confC.height=innerHeight;FX.appendChild(confC);const cctx=confC.getContext('2d');let confetti=[];
// ---------- sounds ----------
function tone(f,d,type,v){const c=audio.ctx;if(!c)return;const o=c.createOscillator();o.type=type||'sine';o.frequency.value=f;const g=c.createGain();g.gain.setValueAtTime(v||0.15,c.currentTime);g.gain.exponentialRampToValueAtTime(0.001,c.currentTime+d);o.connect(g).connect(audio.master);o.start();o.stop(c.currentTime+d+0.02)}
function noise(d,freq,v,type){const c=audio.ctx;if(!c)return;const n=c.createBufferSource();const b=c.createBuffer(1,c.sampleRate*d,c.sampleRate);const a=b.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=(Math.random()*2-1)*Math.exp(-i/(c.sampleRate*d*0.3));n.buffer=b;const f=c.createBiquadFilter();f.type=type||'bandpass';f.frequency.value=freq;const g=c.createGain();g.gain.value=(v||0.3)*CFG.sfx;n.connect(f).connect(g).connect(audio.master);n.start()}
const SFX={swish:()=>noise(0.35,3000,0.25,'highpass'),clank:()=>{tone(320,0.3,'square',0.08);tone(480,0.25,'square',0.05)},bounce:()=>noise(0.12,200,0.5,'lowpass'),knock:()=>{noise(0.08,500,0.6,'lowpass');setTimeout(()=>noise(0.08,500,0.6,'lowpass'),160)},
  heart:()=>{noise(0.1,80,0.6,'lowpass');setTimeout(()=>noise(0.1,70,0.4,'lowpass'),180)},siren:()=>{const c=audio.ctx;if(!c)return;const o=c.createOscillator();o.type='sawtooth';const g=c.createGain();g.gain.value=0.05*CFG.sfx;o.frequency.setValueAtTime(500,c.currentTime);for(let i=0;i<6;i++)o.frequency.linearRampToValueAtTime(i%2?500:900,c.currentTime+0.4*(i+1));o.connect(g).connect(audio.master);o.start();o.stop(c.currentTime+2.4)},
  clap:()=>noise(0.06,1500,0.5),cheer:()=>[523,659,784,1046].forEach((f,i)=>setTimeout(()=>tone(f,0.25,'triangle',0.12),i*90)),paper:()=>noise(0.2,2500,0.15,'highpass')};
function whistle(){[784,659,523,659,784,784,784].forEach((f,i)=>setTimeout(()=>tone(f,0.22,'sine',0.08),i*230))}
function vibp(p){if(CFG.haptics&&navigator.vibrate)navigator.vibrate(p)}
// ---------- confetti / flash / title cards ----------
function burst(){if(!CFG.fun.confetti)return;confC.width=innerWidth;confC.height=innerHeight;for(let i=0;i<140;i++)confetti.push({x:innerWidth/2,y:innerHeight*0.4,vx:(Math.random()-0.5)*14,vy:-Math.random()*12-3,c:`hsl(${Math.random()*360},80%,60%)`,l:120})}
function drawConfetti(){if(!confetti.length)return;cctx.clearRect(0,0,confC.width,confC.height);confetti.forEach(p=>{p.vy+=0.35;p.x+=p.vx;p.y+=p.vy;p.l--;cctx.fillStyle=p.c;cctx.fillRect(p.x,p.y,6,10)});confetti=confetti.filter(p=>p.l>0&&p.y<innerHeight+20);if(!confetti.length)cctx.clearRect(0,0,confC.width,confC.height)}
function flashW(){const f=$('#f_flash');f.style.transition='none';f.style.opacity=0.8;requestAnimationFrame(()=>{f.style.transition='opacity .5s';f.style.opacity=0})}
function titleCard(big,small){const e=$('#f_title');e.innerHTML=`<div>${esc(big)}</div><small>${esc(small||'')}</small>`;e.className='fl show';clearTimeout(e._t);e._t=setTimeout(()=>e.className='fl',2200)}
// ---------- achievements, stats, challenges ----------
const ACH=[['walk100','First Steps','Walk 100 m',s=>s.dist>=100],['marathon','Marathon Mind','Walk 42.2 km total',s=>s.dist>=42195],['push20','Twenty Down','20 push-ups in one set',s=>s.pushBest>=20],['push500','Iron Routine','500 push-ups total',s=>s.push>=500],
 ['pull10','Bar None','10 pull-ups in one set',s=>s.pullBest>=10],['swish','Swish','Make a basket',s=>s.made>=1],['hot5','Hot Hand','5 baskets in a row',s=>s.streakBest>=5],['auto10','Automatic','10 baskets in a row',s=>s.streakBest>=10],
 ['lap1','Lap One','Finish a yard lap',s=>s.laps>=1],['lap25','Long Haul','25 yard laps',s=>s.laps>=25],['fastlap','Track Star','A yard lap under 14 s',s=>s.lapBest>0&&s.lapBest<14],['toss3','Paper Champion','Sink 3 paper tosses',s=>s.toss>=3],
 ['pilot','Pilot','Fly a paper plane 10 m',s=>s.planeBest>=10],['col5','Collector','Find 5 keepsakes',()=>Object.keys(FUN.col).length>=5],['col10','Completionist','Find all 10 keepsakes',()=>Object.keys(FUN.col).length>=10],
 ['photo10','Photographer','Take 10 photos',s=>s.photos>=10],['social','Social Butterfly','25 emotes near inmates',s=>s.emoteNear>=25],['daily5','Daily Grind','Complete 5 daily challenges',s=>s.chDone>=5],['wake10','Morning Person','10 wake-up shots',s=>s.wakes>=10],['cine','Cinematographer','Use 15 camera modes',s=>s.camsUsed.length>=15]];
function checkAch(){ACH.forEach(([id,n,d,f])=>{if(!FUN.ach[id]&&f(FUN.stats)){FUN.ach[id]=Date.now();toast('🏆 Achievement: '+n+' — '+d);SFX.cheer();flashW();burst();vibp([40,40,80])}})}
const CH_POOL=[['walk','Walk 300 m',300],['talk','Talk to 3 inmates',3],['push','Do 15 push-ups',15],['shots','Make 3 baskets',3],['lap','Run 2 yard laps',2],['emote','Use 5 emotes',5],['photo','Take a photo',1],['pull','Do 5 pull-ups',5],['plane','Fly a paper plane',1]];
function dailyCh(){if(!S)return null;const d=TS.dayOf(S);if(!FUN.ch||FUN.ch.day!==d||FUN.ch.seed!==S.seed){const h=TS.fnv(S.seed+':'+d);const pick=[];for(let i=0;pick.length<3;i++){const c=CH_POOL[(h>>>(i*3))%CH_POOL.length];if(!pick.includes(c))pick.push(c);if(i>20)break}FUN.ch={day:d,seed:S.seed,list:pick.map(c=>({k:c[0],n:c[1],goal:c[2],p:0,done:false}))}}return FUN.ch}
function chProg(k,n){const ch=dailyCh();if(!ch)return;ch.list.forEach(c=>{if(c.k===k&&!c.done){c.p+=n;if(c.p>=c.goal){c.done=true;FUN.stats.chDone++;S.meters.stress=Math.max(0,S.meters.stress-8);S.meters.rep=Math.min(100,S.meters.rep+2);toast('🎯 Daily challenge complete: '+c.n+' (stress −8, reputation +2)');SFX.cheer();burst()}}});checkAch();funSave()}
function openFunPanel(){const ch=dailyCh();const s=FUN.stats;
  showModal('Challenges, records & achievements',`<h4>Today's challenges</h4>${ch?ch.list.map(c=>`<div>${c.done?'✅':'⬜'} ${esc(c.n)} — ${Math.min(c.p,c.goal)}/${c.goal}</div>`).join(''):''}
   <h4>Personal records</h4><table>${[['Distance walked',(s.dist/1000).toFixed(2)+' km'],['Steps',s.steps],['Best push-up set',s.pushBest],['Push-ups total',s.push],['Best pull-up set',s.pullBest],['Baskets made',s.made],['Best streak',s.streakBest],['Yard laps',s.laps],['Best lap',s.lapBest?s.lapBest.toFixed(1)+' s':'—'],['Longest paper plane',s.planeBest.toFixed(1)+' m'],['Paper tosses sunk',s.toss],['Photos',s.photos],['Emotes',s.emotes],['Keepsakes',Object.keys(FUN.col).length+'/10'],['Camera modes used',s.camsUsed.length+'/25']].map(r=>`<tr><td>${r[0]}</td><td>${r[1]}</td></tr>`).join('')}</table>
   <h4>Achievements ${Object.keys(FUN.ach).length}/20</h4><div class="grid3">${ACH.map(([id,n,d])=>`<div class="camcard ${FUN.ach[id]?'on':''}">${FUN.ach[id]?'🏆':'🔒'} <b>${n}</b><div class="dim small">${d}</div></div>`).join('')}</div>
   <h4>Keepsakes found</h4><div>${COLLECT.map((c,i)=>FUN.col[i]?'✨ '+esc(c[0]):'❔ ???').join(' · ')}</div>`,true)}
// ---------- collectibles ----------
const COLLECT=[['Dog-eared paperback',16,5.2],['Pressed flower',-21,4.5],['Carved chess knight',10.5,-4.5],['Faded photograph',2.6,-9.1],['Origami crane',-22,12.5],['Bus token',-22.5,-12.8],['Handwritten recipe',-11,-5],['Harmonica reed',11,24],['Smooth river stone',-10.5,24.5],['Postcard from the coast',28.5,-5]];
const colMeshes=COLLECT.map(([n,x,z],i)=>{const m=new THREE.Mesh(new THREE.OctahedronGeometry(0.12),new THREE.MeshStandardMaterial({color:0xffe08a,emissive:0xffb000,emissiveIntensity:0.8}));m.position.set(x,0.5,z);scene.add(m);return m});
// ---------- weather ----------
const snowGeo=new THREE.BufferGeometry();const SN=900;const snowPos=new Float32Array(SN*3);for(let i=0;i<SN;i++){snowPos[i*3]=-12+Math.random()*24;snowPos[i*3+1]=Math.random()*12;snowPos[i*3+2]=6+Math.random()*20}
snowGeo.setAttribute('position',new THREE.BufferAttribute(snowPos,3));const snow=new THREE.Points(snowGeo,new THREE.PointsMaterial({color:0xffffff,size:0.08}));snow.visible=false;scene.add(snow);
function weatherToday(){if(!S)return'clear';const d=TS.dateOf(S.t);const h=TS.fnv(S.state+d.toDateString());const winter=[11,0,1].includes(d.getMonth());const north=['AK','ND','MN','ME','VT','MT','WY','SD','NH','WI','MI','NY','PA','OH','IA','NE','CO','IL','IN','MA','CT','RI','UT','ID','WA','OR'].includes(S.state);
  const dry=['AZ','NV','NM','UT'].includes(S.state);const r=h%100;if(winter&&north&&r<45)return'snow';if(r<(dry?6:28))return'rain';return'clear'}
// ---------- particles (dust, splash, footprints) ----------
const parts=[];const pGeo=new THREE.SphereGeometry(0.05,5,4);
function puff(x,y,z,color,n,up){if(!CFG.fun.particles)return;for(let i=0;i<n;i++){const m=new THREE.Mesh(pGeo,new THREE.MeshBasicMaterial({color,transparent:true,opacity:0.6}));m.position.set(x+(Math.random()-0.5)*0.3,y,z+(Math.random()-0.5)*0.3);m.userData={vx:(Math.random()-0.5)*0.6,vy:up*(0.5+Math.random()),vz:(Math.random()-0.5)*0.6,l:0.8};scene.add(m);parts.push(m)}}
const prints=[];function footprint(){if(prints.length>60){scene.remove(prints.shift())}const m=new THREE.Mesh(new THREE.CircleGeometry(0.09,8),new THREE.MeshBasicMaterial({color:0x9fb0bb,transparent:true,opacity:0.7}));m.rotation.x=-Math.PI/2;m.position.set(player.position.x+(prints.length%2?0.1:-0.1),0.012,player.position.z);scene.add(m);prints.push(m)}
// ---------- emotes ----------
const EMOTES=[['wave','👋 Wave'],['nod','🙂 Nod'],['shrug','🤷 Shrug'],['clap','👏 Clap'],['pushups','💪 Push-ups'],['sit','🪑 Sit'],['stretch','🙆 Stretch'],['shadowbox','🥊 Shadowbox'],['pace','🚶 Pace'],['lean','🧱 Lean on wall'],['knock','✊ Knock on wall'],['whistle','🎵 Whistle / hum'],['toss','🗑️ Toss paper ball'],['plane','✈️ Paper plane']];
let emote=null;
function openEmotes(){const w=$('#f_mg');w.className='fl show wheel';w.innerHTML='<div class="wh">'+EMOTES.map((e,i)=>`<button data-em="${i}">${i<9?'<kbd>'+(i+1)+'</kbd> ':''}${e[1]}</button>`).join('')+'</div><div class="dim">Click or press 1–9 · Esc closes</div>';
  w.querySelectorAll('[data-em]').forEach(b=>b.onclick=()=>{doEmote(EMOTES[+b.dataset.em][0]);w.className='fl'});emoteWheel=true}
let emoteWheel=false;
function doEmote(k){if(!S||mode!=='play')return;emoteWheel=false;$('#f_mg').className='fl';FUN.stats.emotes++;chProg('emote',1);
  if(k==='pushups'){startMG('push');return}if(k==='toss'){throwPaper(false);return}if(k==='plane'){throwPaper(true);return}
  emote={k,t:0,dur:{wave:2,nod:1.2,shrug:1.4,clap:2,sit:999,stretch:2.5,shadowbox:3,pace:999,lean:999,knock:1.2,whistle:2}[k]||2};
  if(k==='clap'){[0,300,600,900].forEach(d=>setTimeout(SFX.clap,d))}if(k==='knock'){SFX.knock();if(areaAt(player.position.x,player.position.z).key==='mycell')setTimeout(()=>{SFX.knock();toast('Your neighbor knocks back.')},1300)}
  if(k==='whistle'){if(musicTimer){toast('You hum along with the music. (stress −2)');S.meters.stress=Math.max(0,S.meters.stress-2)}else whistle()}
  vibp(15);npcReact(k)}
function npcReact(k){if(!CFG.fun.npcreact)return;let best=null,bd=5;npcs.forEach(n=>{if(!n.mesh.visible)return;const d=n.mesh.position.distanceTo(player.position);if(d<bd){bd=d;best=n}});if(!best)return;
  FUN.stats.emoteNear++;best.react=1.6;best.mesh.rotation.y=Math.atan2(player.position.x-best.mesh.position.x,player.position.z-best.mesh.position.z);
  const today=TS.dayOf(S);best._rd=best._rd||-1;if(best._rd!==today){best._rd=today;S.npcRel[best.id]=Math.min(100,(S.npcRel[best.id]??50)+1)}
  const L={wave:'waves back.',nod:'nods.',shrug:'shrugs too.',clap:'grins.',stretch:'stretches as well.',shadowbox:'raises their fists, laughing.',whistle:'whistles the tune back.',knock:'looks over.',sit:'nods.',lean:'leans too.',pace:'falls into step for a moment.'};
  toast(best.p.name+' '+(L[k]||'notices.'))}
function emoteAnim(dt){const u=player.userData;if(!u.armL)return;if(!emote){u.armL.rotation.z=0;u.armR.rotation.z=0;return}emote.t+=dt;const t=emote.t;
  if(moveVel.length()>0.3&&!['pace'].includes(emote.k)){emote=null;player.position.y=0;return}
  switch(emote.k){case'wave':u.armR.rotation.z=-2.4+Math.sin(t*10)*0.4;break;case'nod':u.head.rotation.x=Math.sin(t*9)*0.3;break;case'shrug':u.armL.rotation.z=0.5;u.armR.rotation.z=-0.5;break;
   case'clap':u.armL.rotation.x=-1.3;u.armR.rotation.x=-1.3;u.armL.rotation.z=-0.3-Math.abs(Math.sin(t*10))*0.3;u.armR.rotation.z=0.3+Math.abs(Math.sin(t*10))*0.3;break;
   case'sit':player.position.y=-0.35;u.legs.rotation.x=-1.2;break;case'stretch':u.armL.rotation.z=2.8;u.armR.rotation.z=-2.8;break;case'shadowbox':u.armL.rotation.x=-1.5+Math.max(0,Math.sin(t*8))*0.6;u.armR.rotation.x=-1.5+Math.max(0,Math.sin(t*8+Math.PI))*0.6;break;
   case'pace':{const a=Math.sin(t*0.9);player.rotation.y=a>0?yaw:yaw+Math.PI;anim(player,t,1);break}case'lean':player.rotation.z=0.12;break;case'knock':u.armR.rotation.x=-1.4+Math.abs(Math.sin(t*12))*0.3;break;case'whistle':u.head.rotation.x=-0.15;break}
  if(t>emote.dur){emote=null;player.position.y=0;player.rotation.z=0;u.legs.rotation.x=0;u.head.rotation.x=0}}
// ---------- minigames ----------
let MG=null;
function startMG(k){if(MG)endMG();MG={k,t:0,reps:0,streak:0,meter:0,dir:1,last:0,prog:0,need:1,idle:0,lastKey:null};$('#f_mg').className='fl show';renderMG();if(k==='hoop'){player.position.set(0,0,20.5);yaw=0;player.rotation.y=0}}
function renderMG(){if(!MG)return;const m=$('#f_mg');const z=hoopZone();
  m.innerHTML=MG.k==='push'?`<b>Push-ups</b><div class="big">${MG.reps}</div><div>Press <kbd>A</kbd> and <kbd>D</kbd> (or ◀ ▶) one after the other</div><div class="dim">Best ${FUN.stats.pushBest} · stops when you rest</div>`:
   MG.k==='pull'?`<b>Pull-ups</b><div class="big">${MG.reps}</div><div class="bar"><i style="width:${Math.min(100,MG.prog/MG.need*100)}%"></i></div><div>Mash <kbd>E</kbd></div><div class="dim">Best ${FUN.stats.pullBest}</div>`:
   `<b>${MG.k==='hoop'?'Free throws':'Handball rally'}</b><div class="big">${MG.reps}</div><div class="bar meter"><span style="left:${z[0]*100}%;width:${(z[1]-z[0])*100}%"></span><i style="left:${MG.meter*100}%"></i></div><div>Press <kbd>E</kbd> in the green zone · streak ${MG.streak}${MG.streak>=3?' 🔥×'+(1+Math.floor(MG.streak/3)):''}</div><div class="dim">Best streak ${FUN.stats.streakBest} · walk away to stop</div>`}
function hoopZone(){const w=Math.max(0.06,0.18-MG.streak*0.012);return[0.5-w/2,0.5+w/2]}
function mgKey(code){if(!MG)return false;
  if(MG.k==='push'&&(code===K().left||code===K().right||code==='ArrowLeft'||code==='ArrowRight')){const side=(code===K().left||code==='ArrowLeft')?'L':'R';if(MG.lastKey&&MG.lastKey!==side){MG.reps++;FUN.stats.push++;chProg('push',1);if(MG.reps%10===0){SFX.cheer();vibp(30)}}MG.lastKey=side;MG.idle=0;renderMG();return true}
  if(code!==K().interact)return false;MG.idle=0;
  if(MG.k==='pull'){MG.prog+=0.34;if(MG.prog>=MG.need){MG.prog=0;MG.reps++;MG.need=1+MG.reps*0.15;FUN.stats.pull++;chProg('pull',1);vibp(10)}renderMG();return true}
  const z=hoopZone();const hit=MG.meter>=z[0]&&MG.meter<=z[1];
  if(MG.k==='hoop'){shootBall(hit);if(hit){MG.reps++;MG.streak++;FUN.stats.made++;chProg('shots',1);if(MG.streak>FUN.stats.streakBest){FUN.stats.streakBest=MG.streak;if(MG.streak>=3)burst()}}else MG.streak=0}
  else{SFX.bounce();if(hit){MG.reps++;MG.streak++;if(MG.streak>FUN.stats.streakBest)FUN.stats.streakBest=MG.streak}else{MG.streak=0;toast('Missed the return.')}}
  vibp(hit?[10,20,10]:40);renderMG();checkAch();return true}
function updateMG(dt){if(!MG)return;MG.t+=dt;MG.idle+=dt;
  if(MG.k==='hoop'||MG.k==='ball'){MG.meter+=MG.dir*dt*(0.9+MG.streak*0.12);if(MG.meter>1){MG.meter=1;MG.dir=-1}if(MG.meter<0){MG.meter=0;MG.dir=1}renderMG();if(moveVel.length()>0.6&&MG.t>1)endMG()}
  else if(MG.idle>2.5||moveVel.length()>0.6)endMG()
  const u=player.userData;if(MG&&MG.k==='push'){player.rotation.x=-1.35;player.position.y=0.25+(MG.lastKey==='L'?0.08:0)}if(MG&&MG.k==='pull'){u.armL.rotation.z=2.9;u.armR.rotation.z=-2.9;player.position.y=0.3+(MG.prog)*0.35}}
function endMG(){if(!MG)return;const g=MG;MG=null;$('#f_mg').className='fl';player.rotation.x=0;player.position.y=0;
  if(g.k==='push'&&g.reps){if(g.reps>FUN.stats.pushBest){FUN.stats.pushBest=g.reps;toast('New push-up record: '+g.reps+'!');burst()}S.meters.health=Math.min(100,S.meters.health+Math.min(6,g.reps*0.2));S.meters.stress=Math.max(0,S.meters.stress-Math.min(8,g.reps*0.3));toast(g.reps+' push-ups.')}
  if(g.k==='pull'&&g.reps){if(g.reps>FUN.stats.pullBest){FUN.stats.pullBest=g.reps;toast('New pull-up record: '+g.reps+'!');burst()}S.meters.health=Math.min(100,S.meters.health+Math.min(5,g.reps*0.4));toast(g.reps+' pull-ups.')}
  if(g.k==='hoop'&&g.reps){S.meters.stress=Math.max(0,S.meters.stress-Math.min(8,g.reps));toast(g.reps+' baskets made.')}
  checkAch();funSave();updateHUD(true)}
// ball / paper physics
const balls=[];const ballMat=new THREE.MeshStandardMaterial({color:0xd8692a}),paperMat=new THREE.MeshStandardMaterial({color:0xf5f2e8});
function shootBall(hit){const b=new THREE.Mesh(new THREE.SphereGeometry(0.12,12,8),ballMat);b.position.copy(player.position).add(new THREE.Vector3(0,2,0.3));scene.add(b);
  const target=new THREE.Vector3(hit?0:(Math.random()<0.5?-0.35:0.35),3.05,24.9);const T=1.0;const v=new THREE.Vector3((target.x-b.position.x)/T,(target.y-b.position.y+4.9*T*T)/T,(target.z-b.position.z)/T);
  balls.push({m:b,v,l:2.2,kind:'ball',hit,scored:false});followObj=b;followT=1.2}
const trash=new THREE.Mesh(new THREE.CylinderGeometry(0.16,0.13,0.38,12,1,true),new THREE.MeshStandardMaterial({color:0x445,side:2}));trash.position.set(0.45,0.19,-6.55);scene.add(trash);
function throwPaper(plane){const f=fwd();const b=new THREE.Mesh(plane?new THREE.ConeGeometry(0.08,0.3,3):new THREE.SphereGeometry(0.06,8,6),paperMat);b.position.copy(head()).addScaledVector(f,0.3);if(plane)b.rotation.x=Math.PI/2;scene.add(b);
  const v=f.clone().multiplyScalar(plane?3.2:3.4).add(new THREE.Vector3(0,plane?0.6:2.2+pitch*3,0));balls.push({m:b,v,l:plane?8:3,kind:plane?'plane':'paper',start:b.position.clone()});SFX.paper();followObj=b;followT=plane?2.5:1.2}
let followObj=null,followT=0;
function updateBalls(dt){for(let i=balls.length-1;i>=0;i--){const b=balls[i];b.l-=dt;
  if(b.kind==='plane'){b.v.y-=1.2*dt;b.v.x+=Math.sin(b.l*3)*0.02;b.m.lookAt(b.m.position.clone().add(b.v))}else b.v.y-=9.8*dt;
  b.m.position.addScaledVector(b.v,dt);
  if(b.kind==='ball'&&!b.scored&&b.m.position.z>24.7){b.scored=true;b.hit?SFX.swish():SFX.clank()}
  if(b.m.position.y<0.06){b.m.position.y=0.06;
    if(b.kind==='paper'){const d=Math.hypot(b.m.position.x-trash.position.x,b.m.position.z-trash.position.z);if(d<0.25){FUN.stats.toss++;toast('🗑️ Swish! Paper ball sunk.');SFX.swish();burst();checkAch()}b.l=Math.min(b.l,0.5);b.v.set(0,0,0)}
    else if(b.kind==='plane'){const dist=Math.hypot(b.m.position.x-b.start.x,b.m.position.z-b.start.z);if(dist>FUN.stats.planeBest){FUN.stats.planeBest=dist;toast('✈️ New paper-plane record: '+dist.toFixed(1)+' m');burst()}else toast('✈️ '+dist.toFixed(1)+' m');chProg('plane',1);b.l=Math.min(b.l,0.6);b.v.set(0,0,0);checkAch()}
    else{b.v.y=Math.abs(b.v.y)*0.5;b.v.x*=0.7;b.v.z*=0.7;SFX.bounce()}}
  if(collide(b.m.position.x,b.m.position.z)&&b.m.position.y<3.5){b.v.x*=-0.4;b.v.z*=-0.4}
  if(b.l<=0){scene.remove(b.m);balls.splice(i,1)}}}
// yard laps
let lapAng=null,lapAcc=0,lapStart=0;
function updateLaps(){const p=player.position;const dx=p.x/1.3,dz=p.z-16;const r=Math.hypot(dx,dz);if(areaAt(p.x,p.z).key!=='yard'||r<6.6||r>8.4){lapAng=null;lapAcc=0;return}
  const a=Math.atan2(dz,dx);if(lapAng==null){lapAng=a;lapAcc=0;lapStart=performance.now();return}let d=a-lapAng;d=Math.atan2(Math.sin(d),Math.cos(d));lapAcc+=d;lapAng=a;
  if(Math.abs(lapAcc)>=Math.PI*2){const tm=(performance.now()-lapStart)/1000;lapAcc=0;lapStart=performance.now();FUN.stats.laps++;chProg('lap',1);const best=!FUN.stats.lapBest||tm<FUN.stats.lapBest;if(best)FUN.stats.lapBest=tm;toast('🏃 Lap '+FUN.stats.laps+': '+tm.toFixed(1)+' s'+(best?' — new best!':''));if(best)burst();checkAch()}}
// ---------- stamina ----------
let stamina=100;
// ---------- replay ----------
const REC=[];let replay=null;
function recordFrame(){REC.push({p:player.position.clone(),r:player.rotation.y});if(REC.length>480)REC.shift()}
function startReplay(){if(REC.length<60){toast('Nothing to replay yet.');return}replay={i:0,frames:REC.slice(),save:{p:player.position.clone(),r:player.rotation.y},sp:speed};setSpeed(0);$('#f_replay').className='fl show';$('#f_replay').innerHTML='<span class="rec">●</span> REPLAY'}
function updateReplay(){if(!replay)return false;const f=replay.frames[Math.min(replay.frames.length-1,Math.floor(replay.i))];replay.i+=0.75;player.position.copy(f.p);player.rotation.y=f.r;anim(player,replay.i/20,1);
  const side=new THREE.Vector3(Math.cos(f.r),0,-Math.sin(f.r)).multiplyScalar(3);camera.position.copy(f.p).add(side).add(new THREE.Vector3(0,1.6,0));camera.lookAt(f.p.clone().add(new THREE.Vector3(0,1.2,0)));
  if(replay.i>=replay.frames.length){player.position.copy(replay.save.p);player.rotation.y=replay.save.r;setSpeed(replay.sp);replay=null;$('#f_replay').className='fl';snapCam=true}return true}
// ---------- photo mode ----------
let photo=null;const FILTERS=[['None','none'],['Warm','sepia(.25) saturate(1.3) hue-rotate(-10deg)'],['Cool','saturate(.9) hue-rotate(15deg) brightness(1.05)'],['Vintage','sepia(.6) contrast(.9) brightness(1.05)'],['8-bit','contrast(1.3) saturate(1.4)'],['Comic','contrast(2) saturate(2)'],['Polaroid','contrast(1.1) brightness(1.1) saturate(.85)'],['VHS','saturate(1.4) contrast(1.15)'],['Tilt-shift','saturate(1.5) contrast(1.1)'],['Infrared','invert(.1) hue-rotate(180deg) saturate(2)'],['Sepia','sepia(1)'],['High key','brightness(1.35) contrast(.85)']];
function startPhoto(){if(photo){endPhoto();return}photo={sp:speed,f:0,frame:0,stamp:true,selfie:false,a:yaw+Math.PI,el:0.25,r:3};setSpeed(0);document.body.classList.add('nohud');const bar=$('#photobar');bar.style.display='flex';renderPhotoBar()}
function renderPhotoBar(){$('#photobar').innerHTML=`<b>📷 Photo mode</b> <select id="pf">${FILTERS.map((f,i)=>`<option value="${i}" ${i===photo.f?'selected':''}>${f[0]}</option>`).join('')}</select> <select id="pfr">${['No frame','Polaroid','Film strip'].map((f,i)=>`<option value="${i}" ${i===photo.frame?'selected':''}>${f}</option>`).join('')}</select> <label><input type="checkbox" id="pst" ${photo.stamp?'checked':''}> Date stamp</label> <button id="psel">${photo.selfie?'Orbit view':'🤳 Selfie'}</button> <button id="psave">💾 Save postcard</button> <button id="palb">🖼 Album</button> <button id="pex">✕ Exit (F8)</button> <span class="dim">drag to orbit · wheel to zoom</span>`;
  $('#pf').onchange=e=>{photo.f=+e.target.value};$('#pfr').onchange=e=>{photo.frame=+e.target.value};$('#pst').onchange=e=>{photo.stamp=e.target.checked};$('#psel').onclick=()=>{photo.selfie=!photo.selfie;if(photo.selfie){emote={k:'wave',t:0,dur:999}}else emote=null;renderPhotoBar()};
  $('#psave').onclick=()=>{capturePhoto=true};$('#palb').onclick=openAlbum;$('#pex').onclick=endPhoto}
function endPhoto(){if(!photo)return;setSpeed(photo.sp);photo=null;emote=null;document.body.classList.remove('nohud');$('#photobar').style.display='none';canvas.style.filter='';snapCam=true}
let capturePhoto=false;
function bakePhoto(){const W=canvas.width,H=canvas.height;const c=document.createElement('canvas');const pad=photo.frame===1?Math.round(W*0.04):0,bottom=photo.frame===1?Math.round(H*0.16):0;c.width=W+pad*2;c.height=H+pad+bottom+(photo.frame===2?80:0);const x=c.getContext('2d');
  x.fillStyle=photo.frame===2?'#111':'#fbfaf5';x.fillRect(0,0,c.width,c.height);const oy=photo.frame===2?40:pad;
  const fi=FILTERS[photo.f];x.filter=fi[1];
  if(fi[0]==='8-bit'){const s=document.createElement('canvas');s.width=W/8;s.height=H/8;const sx=s.getContext('2d');sx.drawImage(canvas,0,0,s.width,s.height);x.imageSmoothingEnabled=false;x.drawImage(s,pad,oy,W,H)}else x.drawImage(canvas,pad,oy,W,H);
  x.filter='none';
  if(fi[0]==='VHS'){x.globalAlpha=0.25;x.drawImage(canvas,pad+6,oy,W,H);x.globalAlpha=1;x.fillStyle='rgba(0,0,0,.15)';for(let y=0;y<H;y+=4)x.fillRect(pad,oy+y,W,2)}
  if(fi[0]==='Tilt-shift'){x.filter='blur(6px)';x.save();x.beginPath();x.rect(pad,oy,W,H*0.28);x.rect(pad,oy+H*0.72,W,H*0.28);x.clip();x.drawImage(canvas,pad,oy,W,H);x.restore();x.filter='none'}
  if(fi[0]==='Comic'){x.fillStyle='rgba(0,0,0,.12)';for(let i=0;i<W;i+=6)for(let j=0;j<H;j+=6)if((i+j)%12===0)x.fillRect(pad+i,oy+j,2,2)}
  if(photo.frame===2){x.fillStyle='#e8e2d0';for(let i=0;i<c.width;i+=40){x.fillRect(i+10,10,20,18);x.fillRect(i+10,c.height-28,20,18)}}
  const cap=TS.dateStr(S.t)+' '+TS.timeStr(S.t)+' · '+areaAt(player.position.x,player.position.z).name+' · '+(TS.curFac(S)?TS.curFac(S).n:'');
  if(photo.stamp){x.font=`${Math.round(H*0.03)}px monospace`;x.fillStyle='#ff9a3c';x.fillText(TS.dateStr(S.t).replace(/-/g,"'").slice(2)+' '+TS.timeStr(S.t),pad+W-Math.round(W*0.22),oy+H-Math.round(H*0.04))}
  if(photo.frame===1){x.fillStyle='#333';x.font=`${Math.round(H*0.035)}px Georgia`;x.fillText(cap.slice(0,70),pad,H+pad+bottom*0.55)}
  return c}
function savePhoto(){try{const c=bakePhoto();const url=c.toDataURL('image/jpeg',0.9);const a=document.createElement('a');a.href=url;a.download='time-served-postcard-'+TS.dateStr(S.t)+'.jpg';a.click();
  const t=document.createElement('canvas');t.width=240;t.height=Math.round(240*c.height/c.width);t.getContext('2d').drawImage(c,0,0,t.width,t.height);FUN.album.push({img:t.toDataURL('image/jpeg',0.7),cap:TS.dateStr(S.t)+' · '+areaAt(player.position.x,player.position.z).name});FUN.album=FUN.album.slice(-24);
  FUN.stats.photos++;chProg('photo',1);flashW();tone(1200,0.05,'square',0.1);toast('📸 Postcard saved and added to your album');funSave()}catch(e){toast('Could not save photo: '+e.message)}}
function openAlbum(){showModal('Photo album',FUN.album.length?`<div class="album">${FUN.album.slice().reverse().map(a=>`<figure><img src="${a.img}"><figcaption>${esc(a.cap)}</figcaption></figure>`).join('')}</div>`:'<p class="dim">No photos yet. Press F8 for photo mode.</p>',true)}
// ---------- intro fly-in / wake-up / door cut / dialogue cams ----------
let cine=null;// {kind,t,dur,from,to,look}
function playCine(kind,dur,pts){cine={kind,t:0,dur,pts}}
function introFly(){if(!CFG.fun.intro)return;const c=new THREE.Vector3(1.5,1.6,-7.6);playCine('intro',6,[[new THREE.Vector3(-30,30,40),new THREE.Vector3(0,0,8)],[new THREE.Vector3(0,14,22),new THREE.Vector3(0,0,10)],[new THREE.Vector3(0,7,4),new THREE.Vector3(1.5,1,-6)],[new THREE.Vector3(1.5,1.7,-4.4),c]]);titleCard(TS.curFac(S)?TS.curFac(S).n:'Booking','Day '+TS.served(S)+' · '+TS.dateStr(S.t))}
function updateCine(dt){if(!cine)return false;cine.t+=dt;const k=Math.min(1,cine.t/cine.dur);const n=cine.pts.length-1;const s=k*n;const i=Math.min(n-1,Math.floor(s)),f=s-i;const e=f*f*(3-2*f);
  const A=cine.pts[i],B=cine.pts[i+1];camera.position.lerpVectors(A[0],B[0],e);const L=A[1].clone().lerp(B[1],e);camera.lookAt(L);camera.fov=55;camera.updateProjectionMatrix();
  if(k>=1){cine=null;snapCam=true}return true}
function skipCine(){if(cine){cine=null;snapCam=true;return true}return false}
let funFocus=null;
// ---------- cell window view ----------
let winView=null;
function cellIndexAt(x){return Math.max(0,Math.min(7,Math.floor((x+12)/3)))}
function lookOutWindow(){const i=cellIndexAt(player.position.x);winView={i,y:0,p:0.05};toast(winStyle.frost?'Frosted glass — you can make out light and shapes, not much more.':winStyle.w<0.15?'A narrow slit. You can see a sliver of sky and the fence.':'You look out the window. Move or press E to step back.');emote=null}
function winCam(){if(!winView)return false;const W=winStyle,cx=-12+3*winView.i+1.5;camera.position.set(cx,W.y+W.h*0.55,-9.15);camera.rotation.set(0,0,0);camera.up.set(0,1,0);
  camera.lookAt(cx+Math.sin(Math.PI+winView.y)*5,W.y+W.h*0.55+Math.sin(winView.p)*5,-9.15+Math.cos(Math.PI+winView.y)*5);camera.fov=W.w<0.15?40:60;camera.updateProjectionMatrix();orthoActive=false;canvas.style.filter=W.frost?'blur(5px) brightness(1.15)':'none';
  player.visible=false;return true}
// ---------- per-frame: camera post effects ----------
let kick=0,beatT=0,heartT=0,lastLocked2=null,lastAlarm=false,lastArea2='',visited={},stepAcc2=0;
function funCam(dt,t){const F=CFG.fun;const h=head();player.visible=true;if(winCam())return;
  if(updateReplay()){orthoActive=false;return}if(updateCine(dt)){orthoActive=false;return}
  if(photo){const p=player.position.clone().add(new THREE.Vector3(0,1.2,0));if(photo.selfie){const f=new THREE.Vector3(Math.sin(player.rotation.y),0,Math.cos(player.rotation.y));camera.position.copy(h).addScaledVector(f,0.9).add(new THREE.Vector3(0.25,0.15,0));camera.lookAt(h)}else{camera.position.set(p.x+Math.sin(photo.a)*Math.cos(photo.el)*photo.r,p.y+Math.sin(photo.el)*photo.r,p.z+Math.cos(photo.a)*Math.cos(photo.el)*photo.r);camera.lookAt(p)}
    canvas.style.filter=FILTERS[photo.f][1];camera.fov=50;camera.updateProjectionMatrix();orthoActive=false;return}
  if(MG&&MG.k==='hoop'){camera.position.set(0.6,2.3,18.8);camera.lookAt(0,2.6,24.5);orthoActive=false;return}
  if(MG&&MG.k==='push'){const r=new THREE.Vector3(Math.cos(player.rotation.y),0,-Math.sin(player.rotation.y));camera.position.copy(player.position).addScaledVector(r,1.8).add(new THREE.Vector3(0,0.5,0));camera.lookAt(player.position.clone().add(new THREE.Vector3(0,0.3,0)));orthoActive=false;return}
  if(followObj&&followT>0){followT-=dt;camera.lookAt(followObj.position);if(followT<=0)followObj=null}
  if(F.dialogcam&&funFocus&&modalOpen()){const o=funFocus.position.clone().add(new THREE.Vector3(0,1.55,0));const d=new THREE.Vector3().subVectors(player.position,funFocus.position).setY(0).normalize();const r=new THREE.Vector3(d.z,0,-d.x);camera.position.copy(h).addScaledVector(d,0.8).addScaledVector(r,0.45).add(new THREE.Vector3(0,0.1,0));camera.lookAt(o);orthoActive=false;return}
  let fovAdd=0,roll=0;
  const sp=moveVel.length();if(F.fov&&sp>3.6)fovAdd+=Math.min(10,(sp-3.6)*6);
  kick=Math.max(0,kick-dt*2);if(F.eventzoom)fovAdd-=kick*12;
  if(F.beat&&musicTimer){beatT+=dt;fovAdd+=Math.max(0,Math.sin(beatT*Math.PI*2*1.6))*0.8}
  if(F.stresstilt&&S.meters.stress>85&&!CFG.reduceMotion)roll+=Math.sin(t*0.7)*0.05;
  if(kd(K().focusZoom))fovAdd-=camera.fov*0.55;
  if(kd(K().lookBack)&&![0,16].includes(camIdx)){const f=fwd();camera.position.copy(h).addScaledVector(f,2.4).add(new THREE.Vector3(0,0.3,0));camera.lookAt(h.clone().addScaledVector(f,-4))}
  if(camIdx===0&&tightArea(areaAt(player.position.x,player.position.z))&&!kd(K().focusZoom)){fovAdd=Math.min(fovAdd,0);roll=0} // confined room: no FOV punch or tilt, they stretch and distort the walls
  if(fovAdd){camera.fov=Math.max(12,camera.fov+fovAdd);camera.updateProjectionMatrix()}if(roll)camera.rotateZ(roll)}
function funOverlay(dt,t){const F=CFG.fun;const M=S.meters;const a=areaAt(player.position.x,player.position.z);const outdoor=a.key==='yard';const sp=moveVel.length();
  $('#f_speed').style.opacity=F.speedlines&&sp>3.6&&!photo?Math.min(0.6,(sp-3.6)*0.5):0;
  heartT+=dt;const hb=F.heartbeat&&M.stress>70?(M.stress-70)/30:0;const pulse=hb?Math.pow(Math.max(0,Math.sin(heartT*Math.PI*(1.2+hb))),8):0;$('#f_heart').style.opacity=hb*0.35+pulse*hb*0.5;
  if(hb>0.3&&pulse>0.9&&heartT%1<dt*2)SFX.heart();
  canvas.style.filter=(photo||winView)?canvas.style.filter:(canvas.style.filter==='none'||!canvas.style.filter)&&F.lowhealth&&M.health<35?`saturate(${0.3+M.health/50})`:canvas.style.filter;
  const alarm=F.alarm&&S.t<S.lockdownUntil;$('#f_alarm').style.opacity=alarm?0.15+Math.max(0,Math.sin(t*4))*0.2:0;if(alarm&&!lastAlarm){SFX.siren();addShake(0.4)}lastAlarm=alarm;
  const m=TS.mod(S);const day=m>420&&m<1080;$('#f_glare').style.opacity=F.glare&&outdoor&&day&&weatherToday()==='clear'&&!photo?0.35:0;
  $('#f_letter').style.display=F.letterbox||camIdx===17?'block':'none';$('#f_vig').style.opacity=F.vignette;
  $('#grain').style.display=(F.grain||camIdx===22||camIdx===23)?'block':'none';
  // haze
  if(F.haze){const dawn=(m>300&&m<480)||(m>1020&&m<1200);if(dawn)scene.fog.color.lerp(new THREE.Color(0xd99a6c),0.35)}
  // weather
  const w=F.weather?weatherToday():'clear';rainC.style.display=w==='rain'&&outdoor&&!photo?'block':'none';if(w==='rain'&&outdoor){rctx.clearRect(0,0,480,300);rctx.strokeStyle='rgba(200,215,235,.5)';rctx.beginPath();for(let i=0;i<120;i++){const x=Math.random()*480,y=Math.random()*300;rctx.moveTo(x,y);rctx.lineTo(x-3,y+12)}rctx.stroke()}
  if(w==='rain'&&audio.ctx&&Math.random()<(outdoor?0.3:0.05))noise(0.05,4000+Math.random()*2000,outdoor?0.05:0.015,'highpass');
  snow.visible=w==='snow';if(snow.visible){const p=snowGeo.attributes.position;for(let i=0;i<SN;i++){let y=p.getY(i)-dt*(0.6+(i%5)*0.1);if(y<0)y=12;p.setY(i,y);p.setX(i,p.getX(i)+Math.sin(t+i)*0.002)}p.needsUpdate=true}
  // rooms: title cards
  if(a.key!==lastArea2){lastArea2=a.key;if(F.roomcards&&!visited[a.key]&&mode==='play'&&!cine){visited[a.key]=1;titleCard(a.name.toUpperCase(),TS.curFac(S)?TS.curFac(S).n:'')}}
  // door unlock / wake-up shots
  const L=TS.isLocked(S);if(lastLocked2!==null&&L!==lastLocked2&&!L){const inCell=a.key==='mycell';if(F.wake&&inCell&&m>=385&&m<=400){FUN.stats.wakes++;checkAch();playCine('wake',3,[[new THREE.Vector3(2.4,3.2,-8.4),new THREE.Vector3(2.4,0,-8.4)],[new THREE.Vector3(2.2,2.4,-8),new THREE.Vector3(1.5,1.2,-6.5)],[new THREE.Vector3(1.5,1.9,-8.6),new THREE.Vector3(1.5,1.4,-6)]]);titleCard('GOOD MORNING',TS.dateStr(S.t))}
    else if(F.doorcut&&inCell)playCine('door',1.4,[[new THREE.Vector3(2.6,1.4,-5),new THREE.Vector3(1.5,1.2,-6)],[new THREE.Vector3(2.2,1.5,-5.2),new THREE.Vector3(1.5,1.2,-6)]])}lastLocked2=L;
  // stats & particles
  if(sp>0.1){FUN.stats.dist+=sp*dt;stepAcc2+=sp*dt;if(stepAcc2>0.75){stepAcc2=0;FUN.stats.steps++;chProg('walk',0.75);
    if(w==='snow'&&outdoor)footprint();if(outdoor&&sp>3.6)puff(player.position.x,0.08,player.position.z,0xa09080,3,0.6);if(a.key==='showers')puff(player.position.x,0.05,player.position.z,0x9ad0ff,4,1.4)}}
  for(let i=parts.length-1;i>=0;i--){const p=parts[i];p.userData.l-=dt;p.position.x+=p.userData.vx*dt;p.position.y+=p.userData.vy*dt;p.position.z+=p.userData.vz*dt;p.userData.vy-=2*dt;p.material.opacity=Math.max(0,p.userData.l);if(p.userData.l<=0){scene.remove(p);parts.splice(i,1)}}
  // collectibles
  colMeshes.forEach((c,i)=>{c.visible=!FUN.col[i];if(!c.visible)return;c.rotation.y+=dt*2;c.position.y=0.5+Math.sin(t*2+i)*0.08;if(c.position.distanceTo(player.position.clone().setY(0.5))<0.9){FUN.col[i]=Date.now();toast('✨ Keepsake found: '+COLLECT[i][0]+' ('+Object.keys(FUN.col).length+'/10)');SFX.cheer();burst();checkAch();funSave()}});
  if(!FUN.stats.camsUsed.includes(camIdx)){FUN.stats.camsUsed.push(camIdx);checkAch()}
  drawConfetti();}
// ---------- per-frame: player body language ----------
let idleT=0;
function funPlayer(dt,t){const F=CFG.fun;const u=player.userData;if(!u.head)return;
  emoteAnim(dt);updateMG(dt);updateBalls(dt);updateLaps();if(Math.random()<0.5)recordFrame();
  // stamina
  const sp=moveVel.length();if(F.stamina){if(sp>3.6)stamina=Math.max(0,stamina-dt*14);else stamina=Math.min(100,stamina+dt*(sp<0.2?22:10))}else stamina=100;
  $('#stam').style.display=F.stamina&&stamina<99?'block':'none';$('#stam i').style.width=stamina+'%';
  // head look at nearest inmate
  if(F.headlook&&camIdx!==0&&!emote){let best=null,bd=4;npcs.forEach(n=>{if(!n.mesh.visible)return;const d=n.mesh.position.distanceTo(player.position);if(d<bd){bd=d;best=n}});
    let target=0;if(best){let a=Math.atan2(best.mesh.position.x-player.position.x,best.mesh.position.z-player.position.z)-player.rotation.y;a=Math.atan2(Math.sin(a),Math.cos(a));if(Math.abs(a)<1.4)target=a*0.8}u.head.rotation.y+=(target-u.head.rotation.y)*Math.min(1,dt*5)}
  // mood walk + idle
  const body=player.children[0];if(body&&F.moodwalk)body.rotation.x+=((S.meters.stress>70?0.18:S.meters.rep>70?-0.05:0)-body.rotation.x)*Math.min(1,dt*3);
  if(sp<0.05&&!emote&&!MG){idleT+=dt;if(F.idle&&idleT>10){const k=(idleT-10)%8;if(k<2.5)u.head.rotation.y=Math.sin(k*2.5)*0.6;else if(k<4.5){u.armL.rotation.z=Math.sin((k-2.5)/2*Math.PI)*2.6;u.armR.rotation.z=-u.armL.rotation.z}}}else idleT=0;
  // inmate reactions
  npcs.forEach(n=>{if(n.react>0){n.react-=dt;const v=n.mesh.userData;if(v.armR)v.armR.rotation.z=n.react>0?-2.3+Math.sin(n.react*10)*0.3:0}});
  if(Math.random()<0.01)funSave()}
// ---------- input hooks ----------
function funKey(e){if(mode!=='play')return false;if(winView&&e.code==='Escape'){winView=null;canvas.style.filter='';return true}
  if(cine&&e.code!=='F8'){skipCine();return true}
  if(emoteWheel){if(/^Digit[1-9]$/.test(e.code)){const i=+e.code[5]-1;if(EMOTES[i])doEmote(EMOTES[i][0]);return true}if(e.code==='Escape'){emoteWheel=false;$('#f_mg').className='fl';return true}}
  if(e.code==='Escape'&&photo){endPhoto();return true}if(e.code==='Escape'&&MG){endMG();return true}
  if(MG&&mgKey(e.code))return true;
  const k=CFG.keys;if(e.code===k.emotes){emoteWheel?($('#f_mg').className='fl',emoteWheel=false):openEmotes();return true}
  if(e.code===k.photo){startPhoto();return true}if(e.code===k.replay){startReplay();return true}if(e.code===k.slowmo){slowmo=!slowmo;toast(slowmo?'🐢 Slow motion on':'Slow motion off');return true}
  if(e.code===k.roulette){setCam(Math.floor(Math.random()*25));return true}if(e.code===k.funPanel){openFunPanel();return true}
  return false}
let slowmo=false;const funTimeScale=()=>slowmo?0.35:1;
// photo orbit uses mouse drag
function funLook(dx,dy){if(winView){const lim=winStyle.w<0.15?0.12:0.45;winView.y=Math.max(-lim,Math.min(lim,winView.y-dx*0.003));winView.p=Math.max(-0.35,Math.min(0.45,winView.p-dy*0.003));return true}if(!photo||photo.selfie)return false;photo.a-=dx*0.006;photo.el=Math.max(-0.2,Math.min(1.3,photo.el+dy*0.004));return true}
function funWheel(d){if(!photo)return false;photo.r=Math.max(1.2,Math.min(9,photo.r*(d>0?1.1:0.9)));return true}
// interact routing: minigame stations
function funInteractTarget(it){if(!it)return false;if(/Pull-up/.test(it.l)){startMG('pull');return true}if(/Basketball/.test(it.l)){startMG('hoop');return true}if(/Handball/.test(it.l)){startMG('ball');return true}return false}
INTER.push({p:[-11.2,12],l:'Handball wall — rally',f:()=>startMG('ball')});
function funOnStop(label){kick=1;vibp([30,30,30]);if(/Mail/.test(label)&&CFG.fun.mailanim){const e=$('#f_env');e.className='fl show';e.innerHTML='<div class="env">✉️<small>MAIL CALL</small></div>';setTimeout(()=>e.className='fl',2200)}}
function openFunSettings(){const F=CFG.fun;const L={fov:'Sprint FOV punch',speedlines:'Speed lines',heartbeat:'Stress heartbeat',lowhealth:'Low-health desaturation',eventzoom:'Event punch-in zoom',roomcards:'Room title cards',wake:'Wake-up shot',doorcut:'Door-unlock cut',alarm:'Lockdown alarm',haze:'Dawn/dusk haze',glare:'Yard sun glare',weather:'Weather (rain/snow)',beat:'Music beat pulse',stresstilt:'Stress tilt',dialogcam:'Dialogue camera',mailanim:'Mail-call animation',letterbox:'Letterbox bars',grain:'Film grain',intro:'Booking fly-in',particles:'Particles & footprints',headlook:'Head looks at inmates',idle:'Idle animations',moodwalk:'Mood posture',stamina:'Sprint stamina',npcreact:'Inmates react to emotes',confetti:'Confetti on records'};
  showModal('Fun settings',`<div class="grid3">${Object.keys(L).map(k=>`<label><input type="checkbox" data-fn="${k}" ${F[k]?'checked':''}> ${L[k]}</label>`).join('')}</div><div class="srow"><label>Vignette</label><input type="range" min=0 max=1 step=.05 value="${F.vignette}" id="fvig"><em></em></div>
   <p class="dim">Keys: ${keyName(CFG.keys.emotes)} emotes · ${keyName(CFG.keys.photo)} photo mode · ${keyName(CFG.keys.replay)} instant replay · ${keyName(CFG.keys.slowmo)} slow motion · ${keyName(CFG.keys.roulette)} camera roulette · ${keyName(CFG.keys.funPanel)} challenges · hold ${keyName(CFG.keys.lookBack)} look back · hold ${keyName(CFG.keys.focusZoom)} focus zoom</p><button id="fpan">🎯 Challenges & records</button> <button id="falb">🖼 Photo album</button>`,true);
  document.querySelectorAll('[data-fn]').forEach(el=>el.onchange=()=>{CFG.fun[el.dataset.fn]=el.checked;saveCfg()});$('#fvig').oninput=e=>{CFG.fun.vignette=+e.target.value;saveCfg()};$('#fpan').onclick=openFunPanel;$('#falb').onclick=openAlbum}
const FUN_IMP=['Sprint FOV punch','Speed-line overlay when sprinting','Event punch-in zoom on court, mail and visits','Stress heartbeat vignette with heartbeat sound','Low-health desaturation','Stress Dutch tilt above 85 stress','Music beat pulse while radio/MP3 plays','Slow-motion toggle (F6)','Instant replay of the last 8 s (F7)','Photo mode with orbit camera (F8)',
 'Photo filter: Warm','Photo filter: Cool','Photo filter: Vintage','Photo filter: 8-bit pixel','Photo filter: Comic halftone','Photo filter: Polaroid','Photo filter: VHS scanlines','Photo filter: Tilt-shift blur','Photo filter: Infrared','Photo filter: Sepia',
 'Photo filter: High key','Photo frames: Polaroid and film strip','Orange date stamp on photos','Save photos as postcards with captions','Photo album (24 thumbnails)','Selfie camera with wave','Booking fly-in tour of the facility','Wake-up camera shot at morning unlock','Door-unlock cinematic cut','Lockdown alarm: red pulse, siren, shake',
 'Dawn and dusk haze','Yard sun glare in clear daylight','Rain on the yard with rain sounds','Snowfall in northern winters','Footprints in yard snow','Room title cards on first visit','Mail-call envelope animation','Dialogue camera frames the inmate you talk to','Camera follows thrown balls and planes','Minigame cameras (shooter view, push-up side view)',
 'Hold to look back','Hold for focus zoom','Camera roulette (F10)','Letterbox bars option','Film grain option (any camera)','Vignette strength slider','Achievement flash','Confetti bursts on records','Camera-modes-used tracker','Fun settings panel with 26 toggles',
 'Emote wheel (F4)','Emote: wave','Emote: nod','Emote: shrug','Emote: clap','Emote: sit','Emote: stretch','Emote: shadowbox','Emote: pace','Emote: lean on wall',
 'Emote: knock on wall — neighbor knocks back','Emote: whistle / hum along with music','Inmates react to emotes (+relationship once a day)','Push-up minigame (alternate A/D)','Pull-up minigame (mash E)','Free-throw minigame with shrinking timing zone','Handball rally minigame','Streak multiplier display','Yard lap tracker with lap timer','Paper-ball toss into your cell trash can',
 'Paper-plane flights with distance records','Ball and paper physics with bounces','Sprint stamina bar','Head turns to look at nearby inmates','Idle animations after 10 s','Mood posture (slump when stressed)','Shower splash particles','Yard dust puffs when sprinting','Daily challenges (3 per day)','Challenge rewards (stress −8, reputation +2)',
 'Stats tracker (distance, steps, sets, laps…)','Personal records board','20 achievements','Achievement panel with locks','10 hidden keepsakes to find','Keepsake log','Haptic patterns for emotes and minigames','Gamepad emotes (hold LT + A/B/X/Y)','Touch emote button','Minigame sound effects (swish, clank, bounce)',
 'Cheer jingle on records and achievements','Stats saved between sessions','Escape cleanly exits minigames and photo mode','Any key skips cinematics','Number keys pick emotes','Challenges panel key (F3)','Photo orbit with mouse drag and wheel zoom','Records persist across runs','Weather varies by state, date and season','Facility name on fly-in title card'];

// ===================== GUARD MODE UI =====================
const isGuard=()=>S&&S.role==='guard';
const GINTER=[{p:[0,2.6],l:'Officer station — clock in/out, log requests, supply closet',f:()=>openStation()},
  {p:[1.5,-9.05],l:'Cell window — look outside',f:()=>lookOutWindow()},
  ...Array.from({length:8},(_,i)=>({p:[-12+3*i+1.5,-5.55],l:'Cell '+(101+i)+' — check / count / search',f:()=>openDoor(i)}))];
function openStation(){const g=S.g;const open=g.reqs.filter(r=>r.st!=='done'&&r.st!=='failed');
  showModal('Officer station — '+(TS.curFac(S)||{n:''}).n,`<p><b>${TS.rankOf(g.xp)}</b> · ${g.xp} XP · ${g.shiftName} shift ${TS.timeStr(g.shift[0])}–${TS.timeStr(g.shift[1]%1440)} · ${g.onDuty?'🟢 ON DUTY':'⚪ off duty'} · Pay $${g.pay.toFixed(2)}/hr <span class="tag TYPICAL" title="${esc(g.payTag)}">TYPICAL</span></p>
   <p>${g.onDuty?'<button id="gout">Clock out early</button>':(TS.gShiftActive(S)?'<button id="gin">🕘 Clock in</button>':'<button id="gskip">⏭ Skip to next shift</button>')} <button id="glog">💻 Log requests / supply closet</button> <button id="ghist">📋 Shift history</button></p>
   <h4>Open requests (${open.length})</h4>${open.map(r=>`<div>${['','🟡','🟠','🔴'][r.urg]} <b>${esc(REG[r.npc].name)}</b> — ${TS.NEEDS[r.n].t} · ${({open:'waiting for you',fetch:'needs '+r.item,station:'needs logging',waiting:'help on the way'})[r.st]||r.st} · ${Math.round((S.t-r.t0))} min</div>`).join('')||'<div class="dim">None right now.</div>'}
   ${g.count?`<p class="warn">COUNT IN PROGRESS: ${g.count.visited.length}/8 cells</p>`:''}${g.intel!=null?`<p class="warn">Intel: search cell ${101+g.intel}</p>`:''}${g.incident?`<p class="warn">INCIDENT: ${g.incident.type} — ${esc(REG[g.incident.npc].name)}</p>`:''}
   <p class="dim">Real officers handle inmate requests ("kites"), counts, security rounds and searches by policy. Listening and following through builds trust and lowers tension; ignoring needs makes the tier boil over.</p>`,true);
  const b=id=>$(id);if(b('#gin'))b('#gin').onclick=()=>{toast(TS.startShift(S));after();closeModal()};if(b('#gout'))b('#gout').onclick=()=>{TS.endShift(S);after();closeModal()};
  if(b('#gskip'))b('#gskip').onclick=()=>{closeModal();skipToShift()};b('#glog').onclick=()=>{toast(TS.GA.station(S));after();openStation()};b('#ghist').onclick=openShiftHistory}
function skipToShift(){let n=0;while(!TS.gShiftActive(S)&&n<2*1440){TS.simMinutes(S,1,false);n++}S.stop=null;after();toast('Your shift starts now. Clock in at the officer station.')}
function openDoor(i){const g=S.g;showModal('Cell '+(101+i),`<p>${g.count&&!g.count.visited.includes(i)?'Count in progress — check this cell.':'Last check: '+Math.round((S.t-g.lastCheck[i]))+' min ago.'}</p><button id="dchk">🔦 Check cell${g.count?' / count':''}</button> <button id="dsr">🔍 Search cell${g.intel===i?' (intel)':''}</button>`);
  $('#dchk').onclick=()=>{if(!g.onDuty){toast('Clock in first.');return}toast(TS.GA.checkCell(S,i));after();closeModal()};
  $('#dsr').onclick=()=>{if(!g.onDuty){toast('Clock in first.');return}if(g.intel!==i){toast('No reason to search — random searches without cause raise tension.');S.g.tension=Math.min(100,S.g.tension+2);closeModal();return}
    showModal('Search cell '+(101+i),'<p>You toss the cell by policy, with the occupants outside.</p><button id="s1">If contraband: write it up by the book</button> <button id="s2">If contraband: confiscate and warn</button>');$('#s1').onclick=()=>{toast(TS.GA.search(S,i,true));after();closeModal()};$('#s2').onclick=()=>{toast(TS.GA.search(S,i,false));after();closeModal()}}}
function guardTalk(id){const g=S.g;const p=REG[id];funFocus=npcs.find(n=>n.id===id)?.mesh||null;
  if(g.incident&&g.incident.npc===id){const I=g.incident;const opts=I.type==='medical'?['Call a medical emergency and start first aid','Wait for the nurse']:['Verbally de-escalate','Call for backup and separate','Go hands-on alone'];
    showModal('🚨 Incident — '+p.name,`<p>${({medical:'They are on the floor, struggling to breathe.',fight:'Two inmates are squared up and shouting.',flood:'Water is pouring under the cell door — they flooded the toilet in protest.',refusal:'They refuse to lock in and are yelling at the tier.'})[I.type]}</p><p class="dim">Trust with you: ${Math.round(g.trust[id]??50)}</p>`+opts.map((o,i)=>`<button data-gi="${i}">${i+1}. ${o}</button>`).join(' '));
    bind('[data-gi]',b=>{toast(TS.GA.incident(S,+b.dataset.gi));after();closeModal()});return}
  const r=g.reqs.find(x=>x.npc===id&&['open','fetch'].includes(x.st));
  if(r&&r.st==='fetch'){toast(TS.GA.deliver(S,r.id));after();return}
  if(r){const N=TS.NEEDS[r.n];showModal(N.t+' — '+p.name,`<p class="dim">${npcClassTag(p)} · ${p.age} · ${p.job} · trust ${Math.round(g.trust[id]??50)} · waiting ${S.t-r.t0} min</p><p>"${esc(r.line)}"</p>`+N.acts.map((a,i)=>`<button data-ga="${i}">${i+1}. ${esc(a[0])}</button>`).join(' ')+'<p class="dim">Listen carefully: the fair, by-policy response usually works best.</p>');
    bind('[data-ga]',b=>{if(!g.onDuty){toast('Clock in first.');return}const msg=TS.GA.listen(S,r.id,+b.dataset.ga);after();showModal(p.name,`<p>${esc(msg)}</p><button id="ok">OK</button>`);$('#ok').onclick=closeModal});return}
  const line=TS.npcBark(S,id,'guard');showModal(p.name,`<p class="dim">${npcClassTag(p)} · mood today: ${TS.npcDay(S,id).mood} · trust ${Math.round(g.trust[id]??50)}</p><p>"${esc(line)}"</p><button data-gc="0">Small talk</button> <button data-gc="1">Ask how they're doing</button> <button data-gc="2">Give an order to move along</button>`);
  bind('[data-gc]',b=>{const k=+b.dataset.gc;g.trust[id]=Math.max(0,Math.min(100,(g.trust[id]??50)+[2,4,-2][k]));if(k===1){const d=TS.npcDay(S,id);toast(p.name+': "'+({'got a letter from home':'Got a letter. Made my week.','has a birthday today':'Birthday today, actually.'}[d.ev]||'Getting by, officer.')+'"')}TS.timePass(S,5);after();closeModal()})}
function openShiftHistory(){const g=S.g;showModal('Shift history',`<table><tr><th>Day</th><th>Grade</th><th>Handled</th><th>Ignored</th><th>Incidents</th><th>XP</th><th>Pay</th></tr>${g.shifts.map(c=>`<tr><td>${TS.dateStr(c.start)}</td><td>${c.grade}</td><td>${c.handled}</td><td>${c.ignored}</td><td>${c.incidents}</td><td>${c.xp}</td><td>$${c.pay.toFixed(2)}</td></tr>`).join('')||'<tr><td colspan=7 class="dim">No shifts yet.</td></tr>'}</table><p>Career earnings: $${S.money.toFixed(2)} · Rank: ${TS.rankOf(g.xp)}</p>`,true)}
function shiftReport(){const c=S.shiftReport;if(!c)return;S.shiftReport=null;const next=TS.RANKS.find(r=>r[0]>S.g.xp);
  showModal('Shift report — grade '+c.grade,`<div class="big2">${c.grade}</div><p>Score ${c.score}/100 · Requests handled ${c.handled} · Ignored ${c.ignored} · Incidents ${c.incidents} · XP +${c.xp} · Pay $${c.pay.toFixed(2)}</p><p>Tension ${Math.round(S.g.tension)} · Professionalism ${Math.round(S.g.prof)} · Safety ${Math.round(S.g.safety)}</p><p>Rank: <b>${TS.rankOf(S.g.xp)}</b>${next?' · next: '+next[1]+' at '+next[0]+' XP':''}</p><button id="ok">Head home</button>`);if(c.grade==='A'){burst();SFX.cheer()}$('#ok').onclick=closeModal}
function guardHUD(){const g=S.g;const bar=(n,v,c)=>`<div class="meter"><span>${n}</span><i><b style="width:${v}%;background:${c}"></b></i><em>${Math.round(v)}</em></div>`;const open=g.reqs.filter(r=>r.st==='open').length;
  const tr=Object.values(g.trust);const avg=tr.length?tr.reduce((a,b)=>a+b,0)/tr.length:50;const area=areaAt(player.position.x,player.position.z);
  return `<div class="clock">${TS.timeStr(S.t)} <small>${TS.dateStr(S.t)} ${['Sun','Mon','Tue','Wed','Thu','Fri','Sat'][TS.wday(S)]}</small></div>
   <div>👮 <b>${TS.rankOf(g.xp)}</b> · ${g.xp} XP · ${g.onDuty?'🟢 on duty':'⚪ off duty'} (${g.shiftName} ${TS.timeStr(g.shift[0])}–${TS.timeStr(g.shift[1]%1440)})</div><div><b>${esc(area.name)}</b> · ${esc(TS.facilityName(S))}</div>
   <div>${open?'❗ '+open+' open request'+(open>1?'s':''):'No open requests'}${g.carry?' · carrying '+g.carry.join(', '):''}${g.count?' · <b class="warn">COUNT '+g.count.visited.length+'/8</b>':''}${g.incident?' · <b class="warn">🚨 INCIDENT</b>':''}${g.intel!=null?' · 🔍 search cell '+(101+g.intel):''}</div>
   ${bar('Tension',g.tension,'#e05252')}${bar('Inmate trust',avg,'#e8c26b')}${bar('Professional',g.prof,'#52a7e0')}${bar('Safety',g.safety,'#4caf50')}<div class="money">Earnings: $${S.money.toFixed(2)}</div>`}
// request / incident markers over inmates
const markTex={};function markSprite(sym,col){const k=sym+col;if(!markTex[k]){const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d');x.fillStyle=col;x.beginPath();x.arc(32,32,28,0,7);x.fill();x.fillStyle='#fff';x.font='bold 40px sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText(sym,32,35);markTex[k]=new THREE.CanvasTexture(c)}const s=new THREE.Sprite(new THREE.SpriteMaterial({map:markTex[k],depthTest:false}));s.scale.set(0.45,0.45,1);s.position.y=2.35;s.renderOrder=10;return s}
function updateMarkers(t){if(!S)return;npcs.forEach(n=>{let want=null;if(isGuard()){const g=S.g;if(g.incident&&g.incident.npc===n.id)want=['!','#e02020'];else{const r=g.reqs.find(x=>x.npc===n.id&&x.st!=='done'&&x.st!=='failed');if(r)want=r.st==='fetch'?['📦','#3a7bd5']:r.st==='waiting'?['…','#888']:r.st==='station'?['✎','#3a7bd5']:['!',['','#d4b106','#e07b12','#e02020'][r.urg]]}}
  else if(approach&&approach.n===n)want=['💬','#3a9d5d'];
  const key=want?want.join(''):'';if(n._mk!==key){if(n._mks){n.mesh.remove(n._mks);n._mks=null}if(want){n._mks=markSprite(...want);n.mesh.add(n._mks)}n._mk=key}if(n._mks)n._mks.position.y=2.35+Math.sin(t*4+n.id)*0.06})}
function npcClassTag(p){return 'Custody: '+TS.npcClass(p)}
// ===================== INMATE VARIETY UI: activities, barks, spontaneous approaches =====================
const bubbles=[];
function bubble(n,text){if(demo)return;const c=document.createElement('canvas');c.width=512;c.height=96;const x=c.getContext('2d');x.fillStyle='rgba(255,255,255,.92)';x.beginPath();x.roundRect?x.roundRect(4,4,504,76,18):x.rect(4,4,504,76);x.fill();x.beginPath();x.moveTo(240,80);x.lineTo(256,94);x.lineTo(272,80);x.fill();
  x.fillStyle='#222';x.font='26px sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText(text.length>38?text.slice(0,37)+'…':text,256,42);const s=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(c),transparent:true,depthTest:false}));s.scale.set(2.2,0.42,1);s.position.y=2.75;s.renderOrder=11;n.mesh.add(s);bubbles.push({s,n,l:3.6});if(CFG.subs&&n.mesh.position.distanceTo(player.position)<5)sub(n.p.name+': '+text,2500)}
let barkT=4,approach=null,approachT=40;
function updateVariety(dt){if(!S||mode!=='play')return;
  for(let i=bubbles.length-1;i>=0;i--){const b=bubbles[i];b.l-=dt;b.s.material.opacity=Math.min(1,b.l);if(b.l<=0){b.n.mesh.remove(b.s);bubbles.splice(i,1)}}
  barkT-=dt;if(barkT<=0){barkT=3+Math.random()*5;const near=npcs.filter(n=>n.mesh.visible&&n.mesh.position.distanceTo(player.position)<12&&!bubbles.some(b=>b.n===n));if(near.length){const n=near[Math.floor(Math.random()*near.length)];const a=areaAt(n.mesh.position.x,n.mesh.position.z).key;const m=TS.mod(S);
    const ctx=a==='chow'?'chow':a==='yard'?(weatherToday()==='rain'?'rain':'yard'):(m>=1290||m<390)?'night':'any';bubble(n,TS.npcBark(S,n.id,ctx))}}
  // spontaneous approach (prisoner mode)
  if(!isGuard()&&!modalOpen()&&!TS.isLocked(S)){approachT-=dt;if(!approach&&approachT<=0){approachT=50+Math.random()*70;const c=npcs.filter(n=>n.mesh.visible&&(S.npcRel[n.id]??50)>=35&&n.mesh.position.distanceTo(player.position)<14&&n.mesh.position.distanceTo(player.position)>2);if(c.length){approach={n:c[Math.floor(Math.random()*c.length)],t:0};bubble(approach.n,'Hey — got a second?')}}}
  if(approach){approach.t+=dt;const n=approach.n;const d=n.mesh.position.distanceTo(player.position);if(d>1.3){const v=new THREE.Vector3().subVectors(player.position,n.mesh.position).setY(0).normalize();n.mesh.position.addScaledVector(v,Math.min(d-1.2,1.8*dt));n.mesh.rotation.y=Math.atan2(v.x,v.z);anim(n.mesh,performance.now()/1000,1)}
    else if(!modalOpen()){const sp=TS.npcSpont(S,n.id);const si=TS.SPONT.indexOf(sp);funFocus=n.mesh;showModal(n.p.name+' comes over',`<p class="dim">${npcClassTag(n.p)} · mood today: ${TS.npcDay(S,n.id).mood}</p><p>${esc(sp[1])}</p>`+sp[2].map((c,i)=>`<button data-sp2="${i}">${i+1}. ${esc(c[0])}</button>`).join(' '));
      bind('[data-sp2]',b=>{toast(TS.spontChoose(S,n.id,si,+b.dataset.sp2));after();closeModal()});approach=null}
    if(approach&&(approach.t>25||TS.isLocked(S)))approach=null}}
// activities: where an idle inmate goes in the dayroom or yard
const TABLES=[[-7,-1],[-3,-1],[4,-1],[8,-1],[-7,2.5],[-3,2.5],[6,3]];
function activityTarget(n,key){if(key!=='dayroom'&&key!=='yard')return null;const d=TS.npcDay(S,n.id);const a=d.act;const k=n.id;const tm=TS.mod(S);n.activity=null;
  if(key==='dayroom'){if(a===0){const t=TABLES[k%TABLES.length];const ang=(k%4)*Math.PI/2;n.activity='cards';return new THREE.Vector3(t[0]+Math.cos(ang)*1.1,0,t[1]+Math.sin(ang)*1.1)}
    if(a===1){n.activity='tv';return new THREE.Vector3(-3+(k%7),0,-2.5+(k%3)*0.8)}if(a===2){n.activity='workout';return new THREE.Vector3(-10+(k%5)*1.2,0,4.6)}
    if(a===3){const g=k%3;const c=[[-8,4],[2,4.5],[9,1]][g];n.activity='chat';return new THREE.Vector3(c[0]+Math.cos(k)*0.9,0,c[1]+Math.sin(k)*0.9)}
    if(a===4){n.activity='pace';const ph=(performance.now()/1000/6+k)%2;return new THREE.Vector3(ph<1?-9:9,0,-4+(k%3))}return null}
  if(a===0||a===4){n.activity='laps';const ang=performance.now()/1000*0.18+k;return new THREE.Vector3(Math.cos(ang)*7.4*1.3,0,16+Math.sin(ang)*7.4)}
  if(a===1){n.activity='hoops';return new THREE.Vector3(-2+(k%5),0,21+(k%3))}if(a===2){n.activity='workout';return new THREE.Vector3(-1.5+(k%4),0,13.5)}
  if(a===3){n.activity='chat';return new THREE.Vector3(-8+Math.cos(k)*0.9,0,10+Math.sin(k)*0.9)}return null}
function activityAnim(n,t){const u=n.mesh.userData;if(!u.armL||n.react>0)return;switch(n.activity){case'cards':u.armL.rotation.x=-0.9;u.armR.rotation.x=-0.9+Math.sin(t*2+n.id)*0.15;n.mesh.position.y=-0.3;break;
  case'tv':n.mesh.rotation.y=Math.PI;u.head.rotation.x=-0.15;break;case'workout':{const s=Math.sin(t*3+n.id);if(n.id%2){n.mesh.rotation.x=-1.35;n.mesh.position.y=0.25+Math.max(0,s)*0.08}else{u.armL.rotation.z=2.6*Math.max(0,s);u.armR.rotation.z=-u.armL.rotation.z}break}
  case'chat':u.armR.rotation.x=-0.4+Math.sin(t*3+n.id)*0.4;u.head.rotation.y=Math.sin(t*0.8+n.id)*0.4;break;case'hoops':u.armR.rotation.x=-1.2+Math.abs(Math.sin(t*4+n.id))*0.8;break}}
// classification panel
function openClassification(){const c=S.class;if(!c){toast('Not classified yet.');return}const ca=S.state==='CA';
  showModal('Intake & classification',`${c.screens.length?'<h4>Intake process</h4><ol>'+c.screens.map(s=>`<li><b>${esc(s[0])}</b> — ${esc(s[1])}</li>`).join('')+'</ol>':''}
   <h4>Custody score <span class="tag TYPICAL" title="${esc(TS.CLASS_SRC)}">TYPICAL</span></h4><table>${Object.entries(c.pts).map(([k,v])=>`<tr><td>${esc(k)}</td><td>${v>0?'+':''}${v}</td></tr>`).join('')}<tr><td><b>Total</b></td><td><b>${c.total}</b></td></tr></table>
   <p>Security level: <b>${c.level}</b>${ca?' · CDCR placement: <b>'+c.cdcr+'</b>':''} · Housing custody: <b>${S.custody}</b>${c.next?' · Next review: day '+c.next+' ('+TS.dateStr(c.next*1440)+')':''}</p>
   <p class="dim">Levels: 0–11 Minimum · 12–15 Low · 16–23 Medium · 24+ High (modeled on federal BOP scoring). Clean conduct and completed programs lower your score at each six-month review; write-ups raise it.</p>
   <h4>History</h4>${c.history.map(h=>`<div>Day ${h.day}: ${h.stage} — ${h.level} (${h.total})</div>`).join('')}`,true)}

// ===================== REALISTIC COMPOUND (exterior layout per facility type) =====================
const compound=new THREE.Group();scene.add(compound);
gr.geometry.dispose();gr.geometry=new THREE.PlaneGeometry(520,520);
function winTex(cols,rows,bg,win,lit){const c=document.createElement('canvas');c.width=256;c.height=256;const x=c.getContext('2d');x.fillStyle=bg;x.fillRect(0,0,256,256);const w=256/cols,h=256/rows;
  for(let i=0;i<cols;i++)for(let j=0;j<rows;j++){x.fillStyle=Math.random()<lit?'#e8d9a0':win;x.fillRect(i*w+w*0.3,j*h+h*0.25,w*0.4,h*0.5)}const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.colorSpace=THREE.SRGBColorSpace;return t}
const EXT={};
function extMat(key,make){return EXT[key]||(EXT[key]=make())}
function bld(w,h,d,x,z,mat,roofCol,label2,pitched){const g=new THREE.Group();const b=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);b.position.y=h/2;b.castShadow=b.receiveShadow=true;g.add(b);
  if(pitched){const r=new THREE.Mesh(new THREE.ConeGeometry(Math.max(w,d)*0.72,h*0.45,4),new THREE.MeshStandardMaterial({color:roofCol||0x5a4a42}));r.rotation.y=Math.PI/4;r.scale.set(w/Math.max(w,d),1,d/Math.max(w,d));r.position.y=h+h*0.22;g.add(r)}
  else{const r=new THREE.Mesh(new THREE.BoxGeometry(w+0.4,0.4,d+0.4),new THREE.MeshStandardMaterial({color:roofCol||0x50555a}));r.position.y=h+0.2;g.add(r)}
  if(label2){const s=label(label2,0,0,0,1.4);s.position.set(0,Math.min(h-1,5),d/2+0.05);compound.remove(s);scene.remove(s);g.add(s)}g.position.set(x,0,z);compound.add(g);return g}
function fenceLine(x1,z1,x2,z2,h,double){const len=Math.hypot(x2-x1,z2-z1);const ang=Math.atan2(x2-x1,z2-z1);for(const off of double?[0,4]:[0]){const nx=Math.cos(ang)*off,nz=-Math.sin(ang)*off;
  const m=new THREE.Mesh(new THREE.PlaneGeometry(len,h),MAT.fence);m.position.set((x1+x2)/2+nx,h/2,(z1+z2)/2+nz);m.rotation.y=ang+Math.PI/2;compound.add(m);
  const n=Math.floor(len/4);const posts=new THREE.InstancedMesh(new THREE.CylinderGeometry(0.08,0.08,h+0.6,5),MAT.steel,n+1);const coil=new THREE.InstancedMesh(new THREE.TorusGeometry(0.35,0.03,4,10),MAT.steel,Math.floor(len/0.5));const m4=new THREE.Matrix4();
  for(let i=0;i<=n;i++){m4.makeTranslation(x1+(x2-x1)*i/n+nx,(h+0.6)/2,z1+(z2-z1)*i/n+nz);posts.setMatrixAt(i,m4)}
  const q=new THREE.Quaternion().setFromEuler(new THREE.Euler(0,ang+Math.PI/2,0));for(let i=0;i<coil.count;i++){const f=i/coil.count;m4.compose(new THREE.Vector3(x1+(x2-x1)*f+nx,h+0.35,z1+(z2-z1)*f+nz),q,new THREE.Vector3(1,1,1));coil.setMatrixAt(i,m4)}compound.add(posts,coil)}}
function tower(x,z){const g=new THREE.Group();const leg=new THREE.Mesh(new THREE.BoxGeometry(1.2,10,1.2),MAT.wallLow);leg.position.y=5;g.add(leg);const cab=new THREE.Mesh(new THREE.BoxGeometry(3.4,2.4,3.4),new THREE.MeshStandardMaterial({color:0x9aa7b0,transparent:true,opacity:.85}));cab.position.y=11.2;g.add(cab);
  const roof=new THREE.Mesh(new THREE.ConeGeometry(2.8,1.2,4),MAT.wallLow);roof.rotation.y=Math.PI/4;roof.position.y=13;g.add(roof);const lamp=new THREE.SpotLight(0xfff2cc,0,40,0.5,0.6);lamp.position.y=12;lamp.userData.tower=true;g.add(lamp);g.add(lamp.target);lamp.target.position.set(-x*0.2,0,-z*0.2);g.position.set(x,0,z);compound.add(g);return g}
function polesLights(pts){pts.forEach(([x,z])=>{const p=new THREE.Mesh(new THREE.CylinderGeometry(0.12,0.16,12,6),MAT.steel);p.position.set(x,6,z);compound.add(p);const h=new THREE.Mesh(new THREE.BoxGeometry(1.4,0.3,0.5),MAT.light);h.position.set(x,12,z);compound.add(h)})}
function parking(x,z,n){const lot=new THREE.Mesh(new THREE.PlaneGeometry(n*3+4,14),new THREE.MeshStandardMaterial({color:0x3b3d40}));lot.rotation.x=-Math.PI/2;lot.position.set(x,0.02,z);compound.add(lot);
  const cols=[0x8a1c1c,0x1c3f8a,0xdddddd,0x222222,0x6b6b6b,0x2e6b3a];for(let i=0;i<n;i++){if(Math.random()<0.25)continue;const c=new THREE.Mesh(new THREE.BoxGeometry(1.8,1.3,4.2),new THREE.MeshStandardMaterial({color:cols[i%cols.length],metalness:.5,roughness:.4}));c.position.set(x-n*1.5+i*3+1.5,0.65,z+(i%2?3.2:-3.2));c.castShadow=true;compound.add(c)}}
function road(x1,z1,x2,z2,w){const len=Math.hypot(x2-x1,z2-z1);const m=new THREE.Mesh(new THREE.PlaneGeometry(w,len),new THREE.MeshStandardMaterial({color:0x2e3033}));m.rotation.x=-Math.PI/2;m.rotation.z=-Math.atan2(x2-x1,z2-z1);m.position.set((x1+x2)/2,0.015,(z1+z2)/2);compound.add(m)}
const EXT_INFO={h:'Historic walled penitentiary: multi-tier cellhouses along a central corridor, granite/stone perimeter wall with gun towers.',s:'Supermax: triangular clusters of low concrete pods, slit windows, individual recreation cages, double razor-wire fence and a lethal-electrified style perimeter road.',
  m:'Modern medium/maximum prison: two-story housing units around a central yard, double perimeter fence with razor wire, towers, perimeter patrol road.',j:'Urban county jail: high-rise detention tower downtown with a sally port, rooftop recreation and city blocks around it.',c:'Campus-style facility: dormitory buildings on open grounds, walkways, single fence line.'};
function buildCompound(style,fac){compound.clear();const isle=fac&&/Rikers/.test(fac.n);
  const stone=extMat('stone',()=>new THREE.MeshStandardMaterial({color:0x9a8d78,roughness:1}));
  const cellhouse=extMat('ch',()=>new THREE.MeshStandardMaterial({map:winTex(16,5,'#a99a80','#2b2b2b',0.1),roughness:.9}));
  const pod=extMat('pod',()=>new THREE.MeshStandardMaterial({map:winTex(10,2,'#c9cbcd','#3b4a55',0.05),roughness:.8}));
  const unit=extMat('unit',()=>new THREE.MeshStandardMaterial({map:winTex(14,3,'#cfc8b8','#34404a',0.15),roughness:.8}));
  const tower2=extMat('tw',()=>new THREE.MeshStandardMaterial({map:winTex(10,14,'#b8bcc0','#1e2a33',0.25),roughness:.7}));
  const dorm=extMat('dorm',()=>new THREE.MeshStandardMaterial({map:winTex(10,2,'#e2d6c0','#4a4a55',0.2),roughness:.9}));
  const admin=extMat('adm',()=>new THREE.MeshStandardMaterial({map:winTex(12,3,'#d8d2c4','#5a7a90',0.4),roughness:.7}));
  // shared support buildings
  bld(26,9,14,60,-30,admin,0x404448,'ADMINISTRATION / LOBBY');bld(12,7,10,60,-12,admin,0x404448,'SALLY PORT');bld(16,8,12,-50,40,unit,0x50555a,'GYMNASIUM');bld(12,7,10,40,40,unit,0x6b4a3a,'CHAPEL',true);
  bld(22,7,12,-50,-30,unit,0x50555a,'EDUCATION & VOCATIONAL');bld(14,6,10,-50,60,unit,0x50555a,'WAREHOUSE / LAUNDRY');parking(85,-30,14);road(70,-30,140,-30,8);
  {const wt=new THREE.Group();const leg=new THREE.Mesh(new THREE.CylinderGeometry(0.6,0.8,22,8),MAT.steel);leg.position.y=11;const tank=new THREE.Mesh(new THREE.SphereGeometry(4,16,12),new THREE.MeshStandardMaterial({color:0xcfd6da,metalness:.4}));tank.position.y=24;wt.add(leg,tank);wt.position.set(-80,0,-55);compound.add(wt)}
  if(style==='h'){[[ -45,-2],[-45,20]].forEach(([x,z],i)=>bld(46,16,14,x,z,cellhouse,0x4a4038,'CELLHOUSE '+'AB'[i]));bld(14,16,46,40,8,cellhouse,0x4a4038,'CELLHOUSE C');
    bld(6,5,60,-18,-40,stone,0x55504a,'MAIN CORRIDOR');const r=new THREE.Mesh(new THREE.CylinderGeometry(6,6,14,16),stone);r.position.set(-18,7,-70);compound.add(r);
    for(const [a,b,c,d] of [[-95,-85,105,-85],[105,-85,105,95],[105,95,-95,95],[-95,95,-95,-85]]){const len=Math.hypot(c-a,d-b);const w=new THREE.Mesh(new THREE.BoxGeometry(len,8,1.2),stone);w.position.set((a+c)/2,4,(b+d)/2);w.rotation.y=-Math.atan2(d-b,c-a);w.castShadow=true;compound.add(w)}
    [[-95,-85],[105,-85],[105,95],[-95,95],[5,-85],[5,95]].forEach(([x,z])=>tower(x,z))}
  else if(style==='s'){for(let c=0;c<3;c++){const cx=-55+c*40,cz=60;for(let k=0;k<3;k++){const a=k*Math.PI*2/3;bld(18,6,10,cx+Math.cos(a)*12,cz+Math.sin(a)*12,pod,0x6a7075,c===0&&k===0?'POD A':'').rotation.y=-a}
      for(let k=0;k<6;k++){const cage=new THREE.Mesh(new THREE.BoxGeometry(3,4,5),MAT.fence);cage.position.set(cx-8+k*3.2,2,cz-14);compound.add(cage)}}
    bld(30,5,30,-50,10,pod,0x6a7075,'CONTROL / SEGREGATION');fenceLine(-100,-80,110,-80,6,true);fenceLine(110,-80,110,100,6,true);fenceLine(110,100,-100,100,6,true);fenceLine(-100,100,-100,-80,6,true);road(-104,-84,114,-84,5);[[-100,-80],[110,-80],[110,100],[-100,100]].forEach(([x,z])=>tower(x,z));polesLights([[-30,-60],[30,-60],[0,90],[80,40],[-80,40]])}
  else if(style==='m'){[[-50,-5],[-50,18],[45,-5],[45,18],[-20,60],[25,60]].forEach(([x,z],i)=>bld(30,8,16,x,z,unit,0x50555a,'HOUSING UNIT '+'ABCDEF'[i]));
    fenceLine(-100,-80,110,-80,5,true);fenceLine(110,-80,110,100,5,true);fenceLine(110,100,-100,100,5,true);fenceLine(-100,100,-100,-80,5,true);road(-104,-84,114,-84,5);[[-100,-80],[110,-80],[110,100],[-100,100],[5,100]].forEach(([x,z])=>tower(x,z));polesLights([[-30,-60],[30,-60],[0,90],[80,40],[-80,40],[0,40]])}
  else if(style==='j'){const tw=bld(30,48,26,-45,-5,tower2,0x3a3f44,'DETENTION CENTER');const cage=new THREE.Mesh(new THREE.BoxGeometry(24,4,20),MAT.fence);cage.position.set(-45,50,-5);compound.add(cage);
    for(let i=0;i<10;i++){const h=10+((i*37)%30);bld(16,h,16,-110+i*26,-70,admin,0x3a3a3a,'');bld(16,h*0.8,16,-110+i*26,100,admin,0x3a3a3a,'')}road(-130,-50,140,-50,10);road(-130,80,140,80,10);road(80,-60,80,90,10);parking(-10,-62,12)}
  else{[[-50,-5],[-50,20],[45,-5],[45,22],[-30,62],[10,62],[45,62]].forEach(([x,z],i)=>bld(26,6,12,x,z,dorm,0x7a5a48,'DORM '+(i+1),true));
    for(const [a,b,c,d] of [[-45,8,-14,0],[40,8,14,0],[0,30,0,55]])road(a,b,c,d,2.2);fenceLine(-90,-75,100,-75,4,false);fenceLine(100,-75,100,90,4,false);fenceLine(100,90,-90,90,4,false);fenceLine(-90,90,-90,-75,4,false);polesLights([[-30,-60],[30,-60],[0,80]])}
  if(isle){const water=new THREE.Mesh(new THREE.RingGeometry(150,600,48),new THREE.MeshStandardMaterial({color:0x2c5d78,roughness:.3,metalness:.2}));water.rotation.x=-Math.PI/2;water.position.y=0.03;compound.add(water);road(120,0,320,0,10)}
  compound.userData.info=EXT_INFO[style]}
function compoundLights(night){compound.traverse(o=>{if(o.isSpotLight&&o.userData.tower)o.intensity=night?60:0})}
// ===================== TRAILER (textless demo) + RECORDER =====================
let demo=null;const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function runTrailer(record){if(demo)return;closeModal();const prevS=S,prevCam=camIdx,prevHud=document.body.classList.contains('nohud');demo={rec:null,chunks:[]};
  document.body.classList.add('nohud','trailer');initAudio();
  if(record){try{const stream=canvas.captureStream(30);if(audio.ctx){const dst=audio.ctx.createMediaStreamDestination();audio.master.connect(dst);dst.stream.getAudioTracks().forEach(t=>stream.addTrack(t))}
      const types=['video/mp4;codecs=avc1.42E01E,mp4a.40.2','video/mp4;codecs=avc1','video/mp4','video/webm;codecs=vp9,opus','video/webm'];const mt=types.find(t=>window.MediaRecorder&&MediaRecorder.isTypeSupported(t));
      demo.mt=mt||'video/webm';demo.rec=new MediaRecorder(stream,{mimeType:demo.mt,videoBitsPerSecond:8e6});demo.rec.ondataavailable=e=>{if(e.data.size)demo.chunks.push(e.data)};demo.rec.start(500)}catch(e){toast('Recording not supported in this browser: '+e.message)}}
  const playMode=async(st,fac,role)=>{S=role==='guard'?TS.newGuardRun({state:st,seed:7,guardFac:fac,shift:'day'}):TS.newRun({state:st,seed:11,start:new Date(2026,11,14,10,0).getTime(),jailFac:fac,prisonFac:fac,force:{pending:false,cellmate:true}});
    if(role==='guard'){S.t=Math.floor(S.t/1440)*1440+600;TS.startShift(S);for(let i=0;i<4;i++){const r={id:900+i,npc:S.npcSet[i*3],n:i*2%TS.NEEDS.length,line:'',t0:S.t,urg:1+i%3,st:'open',esc:0};S.g.reqs.push(r)}}
    if(!S.facId||role!=='guard')S.facId=fac;TL.reset(S);styledFor='';npcKey='';applyFacilityStyle(true);rebuildPlayer();mode='play';refreshNPCs();refreshCellItems();setSpeed(10)};
  const shot=async(cam,ms,setup)=>{setCam(cam,true);snapCam=true;if(setup)setup();await sleep(ms)};
  try{
    // 1. aerial establishing shots of three different real-world layouts
    for(const [st,fac] of [['CA','CA3'],['CO','CO2'],['NY','NY1']]){await playMode(st,fac,'prisoner');player.position.set(0,0,12);playCine('intro',4.2,[[new THREE.Vector3(-140,70,150),new THREE.Vector3(0,0,10)],[new THREE.Vector3(-40,45,90),new THREE.Vector3(0,0,10)],[new THREE.Vector3(10,18,40),new THREE.Vector3(0,2,12)]]);await sleep(4300)}
    // 2. courtroom
    await playMode('TX','TX2','prisoner');mode='court';court.visible=true;for(const k of ['open','bail','voir','state','verdict']){const sh=SHOTS[k];camera.position.set(CX+sh[0][0],sh[0][1],sh[0][2]);camera.lookAt(CX+sh[1][0],sh[1][1],sh[1][2]);if(k==='verdict'){clang();addShake(0.6)}await sleep(1100)}
    court.visible=false;mode='play';
    // 3. the cell and the tier
    player.position.set(1.5,0,-7.6);await shot(0,1800,()=>{yaw=Math.PI*0.5});await shot(9,1500);await shot(10,1400);await shot(21,1800);
    // 4. life on the tier: activities, inmates, emotes
    player.position.set(-2,0,1);await shot(1,1200,()=>doEmote('wave'));await shot(17,2600);await shot(18,1800,()=>doEmote('clap'));await shot(11,1600);await shot(12,1600);
    // 5. yard: hoops, laps, weather, minigames
    player.position.set(0,0,20.5);startMG('hoop');for(let i=0;i<5;i++){MG.meter=0.5;mgKey(K().interact);await sleep(650)}endMG();
    player.position.set(-3,0,12);startMG('push');for(let i=0;i<14;i++){mgKey(i%2?K().left:K().right);await sleep(120)}await sleep(600);endMG();
    await shot(15,2200,()=>{player.position.set(0,0,16)});throwPaper(true);await shot(19,1600);await shot(13,1600);
    // 6. visual modes
    for(const c of [5,6,7,8,20,22,23,24]){await shot(c,1300)}
    // 7. day to night time-lapse
    setCam(6,true);setSpeed(60);S.t=Math.floor(S.t/1440)*1440+1000;for(let i=0;i<30;i++){TS.simMinutes(S,20,false);S.stop=null;await sleep(80)}setSpeed(10);
    // 8. guard mode
    await playMode('PA','PA2','guard');player.position.set(0,0,0);await shot(1,2200);await shot(16,2200,()=>{flyPos.set(0,8,12);flyYaw.y=Math.PI;flyYaw.p=-0.5});
    // 9. facility variety
    for(const [st,fac] of [['TX','TX4'],['LA','LA2'],['FL','FL4'],['MI','MI2']]){await playMode(st,fac,'prisoner');player.position.set(0,0,15);setCam(15,true);snapCam=true;await sleep(1500)}
    // 10. closing wide shot
    playCine('intro',4,[[new THREE.Vector3(10,14,30),new THREE.Vector3(0,2,10)],[new THREE.Vector3(160,90,-160),new THREE.Vector3(0,0,10)]]);await sleep(4200);
  }catch(e){console.error(e)}
  document.body.classList.remove('trailer');if(!prevHud)document.body.classList.remove('nohud');
  if(demo.rec){await new Promise(r=>{demo.rec.onstop=r;demo.rec.stop()});const ext=demo.mt.includes('mp4')?'mp4':'webm';const blob=new Blob(demo.chunks,{type:demo.mt});const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='time-served-trailer.'+ext;a.click();toast('🎬 Trailer saved as .'+ext+(ext==='webm'?' (this browser can\'t record MP4 — convert with any video tool, or use Chrome 126+ / Safari)':''))}
  demo=null;S=prevS;if(S){TS.useCalendar(S);TL.reset(S);styledFor='';npcKey='';applyFacilityStyle(true);rebuildPlayer();refreshNPCs();refreshCellItems();setCam(prevCam,true);setSpeed(0)}else{mode='title';location.reload()}}

// ===================== UI CORE =====================
function modalOpen(){return $('#modal').style.display==='flex'}
function showModal(title,html,wide){document.exitPointerLock?.();$('#modal').style.display='flex';$('#mbox').className=wide?'wide':'';$('#mbox').innerHTML='<div class="mh"><b>'+title+'</b><button class="x" id="mclose">✕</button></div><div class="mb">'+html+'</div>';$('#mclose').onclick=closeModal}
function closeModal(){funFocus=null;$('#modal').style.display='none';if(S&&S.pendingChoice)showChoice()}
function toast(t){const d=document.createElement('div');d.className='toast';d.textContent=t;$('#toasts').appendChild(d);setTimeout(()=>d.remove(),4200);if(CFG.subs&&t.length>3)sub(t,3500)}
let subT=null;function sub(t,ms){if(!CFG.subs)return;const s=$('#subs');s.textContent=t;s.style.opacity=1;clearTimeout(subT);subT=setTimeout(()=>s.style.opacity=0,ms||4000)}
function tag(S_,k){const e=TS.RULES[S_.state][k];return '<span class="tag '+e.tag+'" title="'+esc(e.src)+'">'+e.tag+'</span>'}
function bind(sel,fn){document.querySelectorAll(sel).forEach(el=>el.onclick=()=>fn(el))}
function after(){if(!S)return;checkDay();applyFacilityStyle();refreshNPCs();refreshCellItems();if(S.stop){handleStop()}updateHUD(true)}
function handleStop(){const s=S.stop;S.stop=null;setSpeed(0);toast('⏸ '+s);clang();addShake(.6);funOnStop(s);if(s==='Shift report'){shiftReport();return}if(s==='Reclassification')setTimeout(openClassification,50);if(S.released){showSummary();return}if(S.pendingChoice)showChoice();if(s==='Transfer'){rebuildPlayer();npcKey='';refreshNPCs();player.position.set(1.5,0,-7.6);showReceipt()}}

// ===================== HUD =====================
let hudT=0,lastAnn=-1,lastLocked=null;
function bar(n,v,c){return `<div class="meter"><span>${n}</span><i><b style="width:${v}%;background:${c}"></b></i><em>${Math.round(v)}</em></div>`}
function updateHUD(force){if(!S)return;const now=performance.now();if(!force&&now-hudT<250)return;hudT=now;const M=S.meters;
  const rel=TS.projectedRelease(S),srv=TS.served(S);const area=areaAt(player.position.x,player.position.z);
  const bond=S.family.reduce((a,f)=>a+f.bond,0)/S.family.length;
  $('#hudl').innerHTML=isGuard()?guardHUD():`<div class="clock">${TS.timeStr(S.t)} <small>${TS.dateStr(S.t)} ${['Sun','Mon','Tue','Wed','Thu','Fri','Sat'][TS.wday(S)]}</small></div>
   <div>Day ${srv} served · Projected release: day ${rel} (${TS.dateStr(rel*1440)})</div><div><b>${esc(area.name)}</b> · ${esc(TS.facilityName(S))}</div>
   <div>${TS.isLocked(S)?'🔒 Locked in':'🔓 Open movement'} · Custody: ${S.custody} · ${S.cellmate!=null?'Cellmate: '+esc(REG[S.cellmate].name):'Single cell'}</div>
   ${bar('Health',M.health,'#4caf50')}${bar('Stress',M.stress,'#e05252')}${bar('Hunger',M.hunger,'#e0a052')}${bar('Hygiene',M.hygiene,'#52a7e0')}${bar('Reputation',M.rep,'#b38be8')}${bar('Family bond',bond,'#e8c26b')}
   <div class="money">Trust account: $${S.money.toFixed(2)} ${S.inv.tablet?'· 🔋 '+Math.round(S.battery)+'%':''}</div>`;
  $('#speedlbl').textContent=speed?speed+'×':'Paused';
  if(S.annSeq!==lastAnn){lastAnn=S.annSeq;if(S.ann){sub('📢 '+S.ann,4000);chime()}}
  const L=TS.isLocked(S);if(L!==lastLocked){if(lastLocked!==null){clang();addShake(.35)}lastLocked=L;
    myCellDoor.userData.col.on=L&&!isGuard();myCellDoor.position.x=L?1.5:2.4;
    if(L&&!S.released&&!isGuard()){const a=areaAt(player.position.x,player.position.z);if(a.key!=='mycell'){player.position.set(1.5,0,-7.6);toast('Officers escort you back to your cell.')}}}
  if(S.activeVisit){visitor.visible=true;const f=S.family[S.activeVisit.i];visitor.userData.name=f.name}else visitor.visible=false;}
const visitor=person({color:0x6d4c7d,skin:3,hair:'long'});visitor.position.set(23,0,-3.8);visitor.visible=false;scene.add(visitor);

// ===================== TIME CONTROLS =====================
function setSpeed(s){speed=s;document.querySelectorAll('[data-sp]').forEach(b=>b.classList.toggle('on',+b.dataset.sp===s));updateHUD(true)}
function skip(mins,label){if(!S||S.released)return;const r=TS.simMinutes(S,mins,true);after();if(!r)toast('Skipped '+label);}
function rewind(mins){const target=S.t-mins;const S2=TL.restore(target);if(!S2){toast('No snapshot that far back.');return}const lost=S.t-S2.t;S=S2;TS.useCalendar(S);lastDayShown=null;styledFor='';setSpeed(0);npcKey='';cellItemsKey='';rebuildPlayer();after();stopMusic();toast('⏪ Rewound '+Math.round(lost/60)+' h to '+TS.dateStr(S.t)+' '+TS.timeStr(S.t)+'. Choices from here create a new branch.')}
$('#timebar').innerHTML=`<button data-rw="60" title="Rewind 1 hour">⏪1h</button><button data-rw="1440">⏪1d</button><button data-rw="10080">⏪1w</button><button id="bmk" title="Rewind to bookmark">🔖</button>
 <button data-sp="0">⏸</button><button data-sp="1">1×</button><button data-sp="10">10×</button><button data-sp="60">60×</button>
 <button id="unlockbtn" title="Fast-forward until you're allowed out of your cell (\\)">🔓 Skip lock-in</button><button id="nextev" title="Skip to next event">⏭ Event</button><button data-sk="1440">⏩Day</button><button data-sk="10080">⏩Week</button><button data-sk="43200">⏩Month</button><span id="speedlbl"></span>
 <span class="sep"></span><button id="bcam">🎥</button><button id="binv">🎒</button><button id="btab">📱</button><button id="bcase">⚖️</button><button id="bfam">👪</button><button id="bros">📇</button><button id="blog">📜</button><button id="bcal" title="Calendar (F2)">📅</button><button id="bemo" title="Emotes (F4)">😀</button><button id="bpho" title="Photo mode (F8)">📷</button><button id="bfun" title="Challenges & records (F3)">🎯</button><button id="bmenu">☰</button>`;
bind('[data-sp]',b=>setSpeed(+b.dataset.sp));bind('[data-rw]',b=>rewind(+b.dataset.rw));bind('[data-sk]',b=>skip(+b.dataset.sk,b.textContent));
$('#nextev').onclick=()=>{const e=S.events.find(e=>e.imp);if(!e){skip(1440,'a day');return}skip(e.t-S.t,'to next event')};
$('#bmk').onclick=()=>openBookmarks();$('#unlockbtn').onclick=()=>skipLock();$('#bcal').onclick=()=>openCalendar();$('#bemo').onclick=()=>openEmotes();$('#bpho').onclick=()=>startPhoto();$('#bfun').onclick=()=>openFunPanel();$('#bcam').onclick=()=>openCameras();$('#binv').onclick=()=>openInventory();$('#btab').onclick=()=>openTablet();$('#bcase').onclick=()=>openCase();$('#bfam').onclick=()=>openFamily();$('#bros').onclick=()=>openRoster();$('#blog').onclick=()=>openLog();$('#bmenu').onclick=()=>openMenu();
$('#camname').onclick=()=>openCameras();

// ===================== PANELS =====================
function openInventory(){const inv=Object.entries(S.inv);const lim=TS.rv(S,TS.facilityName&&S.facility==='jail'?'propLimitJail':'propLimitPrison');const total=inv.reduce((a,[,q])=>a+q,0);
  showModal('Belongings & locker',`<p>Property: ${total} / ${lim} items ${tag(S,S.facility==='jail'?'propLimitJail':'propLimitPrison')} · Battery ${Math.round(S.battery)}%</p>
  <table><tr><th>Item</th><th>Qty</th><th></th></tr>${inv.map(([k,q])=>`<tr><td>${esc(ITEM[k].name)} <span class="dim">${ITEM[k].cat}</span></td><td>${q}</td><td><button data-u="${k}">${ITEM[k].cat==='Electronics'?(['radio','mp3','tv','fan','lamp'].includes(ITEM[k].fx.tech)?(S.techOn[ITEM[k].fx.tech]?'Turn off':'Turn on'):ITEM[k].fx.tech==='batteries'?'Replace batteries':ITEM[k].fx.tech==='tablet'?'Open':'—'):'Use'}</button></td></tr>`).join('')||'<tr><td colspan=3 class="dim">Nothing yet. Order from commissary at the kiosk or tablet.</td></tr>'}</table>
  <p><button id="spread">🍜 Cook a spread (ramen + 2 items)</button> <button id="charge">🔌 Charge tablet</button></p>
  <h4>Issued property</h4><table>${S.issued.map(i=>`<tr><td>${esc(i.name)}</td><td>×${i.qty}</td><td><i class="wear"><b style="width:${i.wear}%"></b></i></td></tr>`).join('')}</table>
  <h4>Write a letter</h4>${S.family.map((f,i)=>`<button data-l="${i}">✉️ ${f.name}</button>`).join(' ')}<p class="dim">Letters need paper, an envelope and a stamp.</p>`,true);
  bind('[data-u]',b=>{const k=b.dataset.u;if(k==='tablet'){openTablet();return}const r=A.use(S,k);const it=ITEM[k];if(it.fx.tech==='radio'||it.fx.tech==='mp3'){if(S.techOn[it.fx.tech])playMusic(TS.dayOf(S)*7+(it.fx.tech==='radio'?1:2),it.fx.tech==='radio'?'radio':'mp3');else stopMusic()}after();toast(r);openInventory()});
  $('#spread').onclick=()=>{toast(A.cookSpread(S));after();openInventory()};$('#charge').onclick=()=>{toast(A.charge(S));after();openInventory()};
  bind('[data-l]',b=>{toast(A.letter(S,+b.dataset.l));after();openInventory()})}
let cart={};let comCat='Food';
function openCommissary(atKiosk){const cat=TS.catalog(S);const cats=[...new Set(cat.map(i=>i.cat))];if(!cats.includes(comCat))comCat=cats[0];
  const total=Object.entries(cart).reduce((a,[k,q])=>{const it=cat.find(i=>i.id===k);return a+(it?it.price*q:0)},0);
  const lim=TS.rv(S,S.facility==='jail'?'spendJail':'spendPrison');
  return `<p>Balance $${S.money.toFixed(2)} · Spent this week $${S.weekSpend.toFixed(2)} / $${lim} ${tag(S,S.facility==='jail'?'spendJail':'spendPrison')} · Prices ${tag(S,'priceMult')} ${TS.inRestricted(S)?'<b class="warn">Restricted list (discipline)</b>':''}</p>
   <div class="tabs">${cats.map(c=>`<button data-cc="${c}" class="${c===comCat?'on':''}">${c}</button>`).join('')}</div>
   <table>${cat.filter(i=>i.cat===comCat).map(i=>`<tr><td>${esc(i.name)}</td><td>$${i.price.toFixed(2)}</td><td><button data-m="${i.id}">−</button> ${cart[i.id]||0} <button data-p="${i.id}">+</button></td></tr>`).join('')}</table>
   <p><b>Cart: $${total.toFixed(2)}</b> <button id="order" ${total?'':'disabled'}>Submit order form</button> <button id="clr">Clear</button></p><p class="dim">Delivery next day at 14:00. Items can be out of stock (refunded). Limit 10 per item.</p>`}
function bindCommissary(re){bind('[data-cc]',b=>{comCat=b.dataset.cc;re()});bind('[data-p]',b=>{cart[b.dataset.p]=Math.min(10,(cart[b.dataset.p]||0)+1);re()});bind('[data-m]',b=>{cart[b.dataset.m]=Math.max(0,(cart[b.dataset.m]||0)-1);if(!cart[b.dataset.m])delete cart[b.dataset.m];re()});
  const o=$('#order');if(o)o.onclick=()=>{TL.push(S);const r=A.buy(S,Object.entries(cart).map(([id,qty])=>({id,qty})));if(r.ok){cart={};toast('Order placed: $'+r.total.toFixed(2))}else toast(r.msg);after();re()};const c=$('#clr');if(c)c.onclick=()=>{cart={};re()}}
let tabTab='messages';
function openTablet(tab,kiosk){if(tab)tabTab=tab;const has=S.inv.tablet;if(!has&&!kiosk){toast(TS.techAllowed(S).includes('tablet')?'You don\'t have a tablet. Use the dayroom kiosk.':'Tablets are not allowed here.');return}
  if(has&&!kiosk&&S.battery<=0){toast('Tablet battery is dead. Charge it.');return}
  const tabs=kiosk?['commissary','messages','requests','charge']:['messages','music','education','law','commissary','requests'];if(!tabs.includes(tabTab))tabTab=tabs[0];
  let body='';const re=()=>openTablet(null,kiosk);
  if(tabTab==='messages')body=`<p>Vendor: ${esc(S.vendor)} ${tag(S,'vendor')} · Message $${TS.rv(S,'msgCost').toFixed(2)} ${tag(S,'msgCost')} · Video $${TS.rv(S,'videoPerMin').toFixed(2)}/min ${tag(S,'videoPerMin')}</p>${S.family.map((f,i)=>`<div class="fam"><b>${f.name}</b> (${f.rel}) ${f.approved?'':'<span class="dim">pending approval</span>'} <button data-msg="${i}">Send message</button> <button data-vid="${i}">Video call 20m</button></div>`).join('')}`;
  if(tabTab==='music')body=`<p>Song price $${TS.rv(S,'songCost').toFixed(2)} ${tag(S,'songCost')}. Owned: ${S.songs.length}</p>${Array.from({length:8},(_,i)=>{const id=TS.dayOf(S)%5*10+i;const own=S.songs.includes(id);return`<div>Track #${id} — "${['Long Hallway','Paper Letters','Yard Light','Count Time Blues','Saturday Visit','Home Address','Slow Clock','Free Air'][i]}" ${own?`<button data-play="${id}">▶ Play</button>`:`<button data-buy="${id}">Buy</button>`}</div>`}).join('')}<button id="stopm">■ Stop</button>`;
  if(tabTab==='education')body=`<p>${S.course?esc(S.course.name)+': '+S.course.progress+'%':'Not enrolled.'}</p><button id="study">Study a lesson (1 hr)</button><p class="dim">Completing a course earns program credit days (TYPICAL — rules vary).</p>`;
  if(tabTab==='law')body=`<p>Case preparation: ${S.case.prep}</p><button id="lawstudy">Research case law (1 hr)</button> <button id="opencase">Open case file</button>`;
  if(tabTab==='commissary')body=openCommissary(kiosk);
  if(tabTab==='requests')body=`<button data-rq="job">Request a work assignment</button> <button data-rq="med">Sick call request</button> <button data-rq="exch">Clothing exchange</button> <button data-rq="griev">File grievance</button>`;
  if(tabTab==='charge')body=`<button id="kcharge">Charge tablet at kiosk (1 hr)</button>`;
  showModal(kiosk?'Dayroom kiosk':'Tablet',`<div class="tabs">${tabs.map(t=>`<button data-tt="${t}" class="${t===tabTab?'on':''}">${t}</button>`).join('')}</div>${body}`,true);
  if(!kiosk){S.battery=Math.max(0,S.battery-0.5)}
  bind('[data-tt]',b=>{tabTab=b.dataset.tt;re()});
  bind('[data-msg]',b=>{toast(A.message(S,+b.dataset.msg));after();re()});bind('[data-vid]',b=>{toast(A.video(S,+b.dataset.vid));after();re()});
  bind('[data-buy]',b=>{const c=TS.rv(S,'songCost');if(S.money<c){toast('Insufficient funds');return}S.money=Math.round((S.money-c)*100)/100;S.songs.push(+b.dataset.buy);after();re()});
  bind('[data-play]',b=>{playMusic(+b.dataset.play*131+7,'mp3');toast('Playing (earbuds)')});const sm=$('#stopm');if(sm)sm.onclick=stopMusic;
  const st=$('#study');if(st)st.onclick=()=>{toast(A.program(S));after();re()};const ls=$('#lawstudy');if(ls)ls.onclick=()=>{toast(A.study(S));after();re()};const oc=$('#opencase');if(oc)oc.onclick=openCase;
  const kc=$('#kcharge');if(kc)kc.onclick=()=>{S.battery=100;TS.timePass(S,60);after();toast('Charged.')};
  bind('[data-rq]',b=>{const k=b.dataset.rq;toast(k==='job'?A.requestJob(S):k==='med'?A.sickCall(S):k==='exch'?A.exchange(S):'Grievance filed. Response within 30 days (simplified).');after()});
  if(tabTab==='commissary')bindCommissary(re)}
function openOfficer(){showModal('Officer station',`<p>"What do you need?"</p><button id="o1">Request work assignment</button> <button id="o2">Exchange worn clothing</button> <button id="o3">Ask about my release date</button> <button id="o4">Request a visit form</button>`);
  $('#o1').onclick=()=>{toast(A.requestJob(S));after();closeModal()};$('#o2').onclick=()=>{toast(A.exchange(S));after();closeModal()};$('#o3').onclick=()=>{toast('Projected release: '+TS.dateStr(TS.projectedRelease(S)*1440)+' (subject to credits and discipline).')};$('#o4').onclick=()=>openFamily()}
function openFamily(){const cost=TS.rv(S,S.facility==='jail'?'phoneJail':'phonePrison');
  showModal('Family',`<p>Calls: ${cost?'$'+cost.toFixed(2)+'/min':'FREE'} ${tag(S,S.facility==='jail'?'phoneJail':'phonePrison')} · ${TS.rv(S,'callMinutes')} min ${tag(S,'callMinutes')} · Visits ${esc(TS.rv(S,'visitDays'))} ${tag(S,'visitDays')}</p>
   ${S.family.map((f,i)=>`<div class="fam"><b>${f.name}</b>, ${f.rel}, ${f.age} — ${f.dist}<br><i class="wear"><b style="width:${f.bond}%;background:#e8c26b"></b></i> bond ${Math.round(f.bond)} ${f.approved?'':'· <span class="dim">approval pending</span>'}${f.visitDenied&&f.approved?' · <span class="dim">visits denied</span>':''}
   <div>${['chat','case','money','visit'].map(t=>`<button data-call="${i}" data-topic="${t}">📞 ${{chat:'How are you?',case:'Talk about case',money:'Ask for money',visit:'Plan a visit'}[t]}</button>`).join(' ')} <button data-req="${i}">Request visit</button></div></div>`).join('')}
   <p class="dim">Phones must be used in the dayroom during open movement. Family members are fixed characters; their means and distance shape how much they can help.</p>`,true);
  bind('[data-call]',b=>{const a=areaAt(player.position.x,player.position.z);if(a.key!=='dayroom'||Math.hypot(player.position.x+11.2,player.position.z+3.2)>3){toast('Go to the dayroom phones (west wall).');return}toast(A.call(S,+b.dataset.call,b.dataset.topic));after();openFamily()});
  bind('[data-req]',b=>{toast(A.requestVisit(S,+b.dataset.req));after();openFamily()})}
function visit(){const v=S.activeVisit;if(!v){toast('No visit right now. Request one by phone or tablet.');return}const f=S.family[v.i];const lines=['"You look thinner. Are they feeding you?"','"I talked to the lawyer\'s office. They never call back."','"Everyone says hi. Riley put your picture on her wall."'];
  showModal('Visit — '+f.name,`<p>${f.name} sits across the table. ${lines[v.step%3]}</p>`+[['hope','Stay hopeful for them'],['honest','Be honest about how hard it is'],['ask','Ask if they can put money on your books'],['listen','Ask about their life and listen']].map(([k,l])=>`<button data-v="${k}">${l}</button>`).join(' '));
  bind('[data-v]',b=>{const r=A.visitTalk(S,b.dataset.v);after();if(r){toast(r);closeModal()}else visit()})}
function openCase(){const C=S.case,Ap=C.appeal;const dl=Ap.deadline-S.t;
  showModal('Case file',`<p class="dim">This is a game, not legal advice.</p><table><tr><th>Charge</th><th>Level</th><th>Status</th><th>Sentence</th></tr>
   ${C.charges.map(c=>`<tr><td>${esc(c.name)}</td><td>${esc(c.level)}</td><td>${esc(c.status)}</td><td>${c.months?TS.fmtMonths(c.months):'—'}</td></tr>`).join('')}
   ${C.pending?`<tr class="pend"><td>${esc(C.pending.name)}</td><td>${esc(C.pending.level)}</td><td>${esc(C.pending.status)}</td><td>pending</td></tr>`:''}</table>
   <p>Total sentence: ${Math.round(S.sentenceDays/30)} mo · Served: ${TS.served(S)} days · Credits: ${S.creditDays} · Lost good time: ${S.lostDays} · Projected release day ${TS.projectedRelease(S)} ${tag(S,'goodTimePct')}</p>
   <h4>Direct appeal</h4><p>Status: <b>${esc(Ap.status)}</b>${Ap.outcome?' — '+esc(Ap.outcome):''}${Ap.status==='eligible'?` · Notice deadline: ${dl>0?Math.ceil(dl/1440)+' days left':'<b class="warn">MISSED</b>'} ${tag(S,'appealDays')}`:''}</p>
   ${Ap.status==='eligible'&&dl>0?'<button id="ap1">File notice (appointed counsel)</button> <button id="ap2">File with hired counsel ($2,500)</button>':''}
   ${Ap.status==='eligible'&&dl<=0?'<button id="waive">Acknowledge waiver</button>':''}
   <h4>Post-conviction petitions</h4>${C.petitions.map(p=>`<div>#${p.id} (day ${p.day}): ${esc(p.status)}</div>`).join('')||'<div class="dim">None</div>'}<button id="pet">File post-conviction petition</button>
   <h4>Parole</h4><p>${S.facility==='jail'?'Not applicable in jail.':(TS.rv(S,'parole')?'Eligible at ~'+Math.round(TS.rv(S,'paroleAt')*100)+'% of sentence. '+(C.parole||'No hearing yet.'):'No discretionary parole.')} ${tag(S,'paroleAt')}</p>
   <h4>Classification</h4><p>${S.class?S.class.level+' custody · '+S.class.total+' points':'—'} <button id="ocls">🗂 Intake & classification</button></p><h4>Preparation</h4><p>Case prep: ${C.prep} <button id="prep">Study in law library (1 hr)</button></p>`,true);
  const b1=$('#ap1'),b2=$('#ap2');if(b1)b1.onclick=()=>{toast(A.fileAppeal(S,'appointed'));after();openCase()};if(b2)b2.onclick=()=>{toast(A.fileAppeal(S,'hired'));after();openCase()};
  const w=$('#waive');if(w)w.onclick=()=>{S.case.appeal.status='waived';after();openCase()};
  $('#ocls').onclick=openClassification;$('#pet').onclick=()=>{toast(A.petition(S));after();openCase()};$('#prep').onclick=()=>{const a=areaAt(player.position.x,player.position.z);if(a.key!=='library'&&!S.inv.tablet){toast('Go to the law library terminal or use a tablet.');return}toast(A.study(S));after();openCase()}}
function talk(id){if(isGuard())return guardTalk(id);funFocus=(npcs.find(n=>n.id===id)||{}).mesh||null;const node=TS.npcTalk(S,id);const p=REG[id];
  showModal((p.nick?'"'+p.nick+'" ':'')+p.name,`<p class="dim">${p.age} · ${p.job} · ${p.traits.join(', ')} · speaks ${p.speech}${p.hand?' · ★ story character':''}</p><p>${esc(node.text)}</p>`+node.choices.map((c,i)=>`<button data-ch="${i}">${esc(c)}</button>`).join(' '));
  bind('[data-ch]',b=>{const r=TS.npcChoose(S,id,+b.dataset.ch);after();showModal(p.name,`<p>${esc(r)}</p><button id="more">Keep talking</button> <button id="bye">Leave</button>`);$('#more').onclick=()=>talk(id);$('#bye').onclick=closeModal})}
let rosQ='';
function openRoster(){const q=rosQ.toLowerCase();const list=REG.filter(p=>!q||p.name.toLowerCase().includes(q)||p.num.toLowerCase().includes(q)||String(p.id)===q||(p.nick||'').toLowerCase().includes(q)).slice(0,150);
  showModal('Inmate registry — 1,000 fixed people (admin view)',`<p>Registry hash ${TS.REGISTRY_HASH} (identical on every machine). <input id="rq" placeholder="Search name, number, id…" value="${esc(rosQ)}"></p>
   <div class="roster">${list.map(p=>`<div class="rrow" data-id="${p.id}">${p.hand?'★ ':''}<b>${esc(p.name)}</b> ${p.nick?'"'+esc(p.nick)+'"':''} <span class="dim">#${p.num} · ${p.age} · ${p.job}${S&&S.npcSet.includes(p.id)?' · HERE':''}</span></div>`).join('')}</div><p class="dim">Showing ${list.length} of ${REG.length}.</p>`,true);
  const inp=$('#rq');inp.oninput=()=>{rosQ=inp.value;const pos=inp.selectionStart;openRoster();const n=$('#rq');n.focus();n.setSelectionRange(pos,pos)};
  bind('.rrow',el=>{const p=REG[+el.dataset.id];showModal(p.name,`<table>${[['ID',p.id],['Number',p.num],['Nickname',p.nick||'—'],['Age',p.age],['Height',p.height+' m, '+p.build],['Hair',p.hair],['Traits',p.traits.join(', ')],['Offense category',p.offense],['Time left',p.monthsLeft+' months'],['Job',p.job],['Custody classification',TS.npcClass(p)],['Schedule',p.schedule],['Speech',p.speech],['Likes',p.likes.join(', ')],['Dislikes',p.dislikes.join(', ')],['Relationships',p.rels.map(r=>r.type+' '+REG[r.id].name).join('; ')],['Your relationship',S?Math.round(S.npcRel[p.id]??50):'—'],['Memory of you',S?(S.npcMem[p.id]||[]).join(', ')||'—':'—']].map(([a,b])=>`<tr><td>${a}</td><td>${esc(b)}</td></tr>`).join('')}</table>${p.backstory?'<p>'+esc(p.backstory)+'</p>':''}<button id="back">← Back</button>`);$('#back').onclick=openRoster})}
function openLog(){showModal('Log',`<div class="roster">${S.log.slice().reverse().map(l=>`<div class="${l.imp?'imp':''}">${TS.dateStr(l.t)} ${TS.timeStr(l.t)} — ${esc(l.text)}</div>`).join('')}</div>`,true)}
function openBookmarks(){const bm=S.bookmarks.filter(b=>b.t>=TL.earliest()).slice().reverse();showModal('Rewind to bookmark',`<p class="dim">Snapshots: hourly for the last 3 weeks, daily before that. Rewinding discards the future after that point.</p><div class="roster">${bm.map(b=>`<div class="rrow" data-t="${b.t}">${TS.dateStr(b.t)} ${TS.timeStr(b.t)} — ${esc(b.label)}</div>`).join('')||'None'}</div>`,true);
  bind('[data-t]',el=>{rewind(S.t-(+el.dataset.t)+1);closeModal()})}
function showChoice(){const c=S.pendingChoice;if(!c||modalOpen())return;setSpeed(0);const opts=c.type==='plea'?['Accept the plea','Reject — go to trial']:['Walk away','Talk it down','Stand your ground'];
  showModal(c.type==='plea'?'Court — plea offer':'Incident',`<p>${esc(c.text)}</p>${c.type==='plea'?'<p class="dim">This is a game, not legal advice.</p>':''}`+opts.map((o,i)=>`<button data-r="${i}">${o}</button>`).join(' '));
  bind('[data-r]',b=>{const r=A.resolve(S,+b.dataset.r);$('#modal').style.display='none';after();toast(r)})}
function openMenu(){showModal('Menu',`<button id="m1">Resume</button> <button id="m2">Save</button> <button id="m3">Load</button> <button id="m4">Export JSON</button> <label class="btn">Import JSON<input type="file" id="m5" accept=".json" hidden></label> <button id="m6">Settings</button> <button id="m7">Controls</button> <button id="m8">Debug panel</button> <button id="m9">New game</button> <button id="m10">✓ Improvement checklist</button> <button id="m11">🎉 Fun settings</button> <button id="m12">🖼 Photo album</button> <button id="m13">🎬 Record trailer video</button>
  <p class="dim">State data as of ${TS.AS_OF}. Tags: <span class="tag VERIFIED">VERIFIED</span> checked against a named source in this build; <span class="tag TYPICAL">TYPICAL</span> approximation; <span class="tag UNKNOWN">UNKNOWN</span>. Hover a tag for its source. This is a game and not legal advice.</p>`);
  $('#m1').onclick=closeModal;$('#m2').onclick=()=>{try{localStorage.setItem('ts_save',JSON.stringify({S,daily:TL.daily.slice(-60)}));toast('Saved.')}catch(e){toast('Save failed: '+e.message)}};
  $('#m3').onclick=()=>{try{const d=JSON.parse(localStorage.getItem('ts_save'));if(!d)return toast('No save.');loadState(d)}catch(e){toast('Load failed.')}};
  $('#m4').onclick=()=>{const b=new Blob([JSON.stringify({S,daily:TL.daily.slice(-60)})],{type:'application/json'});const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download='time-served-save.json';a.click()};
  $('#m5').onchange=e=>{const f=e.target.files[0];if(!f)return;f.text().then(t=>{try{loadState(JSON.parse(t))}catch(err){toast('Invalid file.')}})};
  $('#m6').onclick=openSettings;$('#m7').onclick=openHelp;$('#m8').onclick=openDebug;$('#m9').onclick=()=>location.reload();$('#m10').onclick=openImprovements;$('#m11').onclick=openFunSettings;$('#m12').onclick=openAlbum;$('#m13').onclick=()=>runTrailer(true)}
function loadState(d){S=d.S;if(!S.cal)S.cal=[2026,11,1];TS.useCalendar(S);lastDayShown=null;styledFor='';TL.hourly=[];TL.daily=d.daily||[];TL.push(S);npcKey='';cellItemsKey='';if(mode!=='play')startPlay();rebuildPlayer();after();closeModal();toast('Loaded.')}
function openDebug(){showModal('Debug panel',`<p>Run seed: ${S?S.seed:'—'}</p><button id="d1">Run acceptance tests</button> <button id="dct">🧪 Camera self-test</button> <button id="d2">+$100</button> <button id="d3">Jump +7 days</button> <button id="d4">Trigger visit now</button> <button id="d5">Trigger incident</button> <button id="d6">Release now</button>
  <p>Force on next new game: cellmate <select id="fc"><option value="">random</option><option value="1">yes</option><option value="0">no</option></select> pending <select id="fp"><option value="">random</option><option value="1">yes</option><option value="0">no</option></select> charge <select id="fch"><option value="-1">random</option>${TS.CHARGES.map((c,i)=>`<option value="${i}">${c[0]}</option>`).join('')}</select> <button id="d7">Start new game with these</button></p><div id="tout"></div>`,true);
  $('#d1').onclick=()=>{const r=TS.runTests();r.push({name:'Camera list has exactly 25 modes',pass:CAMS.length===25});let bad=0;for(let i=0;i<25;i++){camIdx=i;try{computeCam(0.016,1);renderer.render(scene,camera)}catch(e){bad++}}camIdx=1;r.push({name:'All 25 cameras compute and render without error',pass:!bad});
    $('#tout').innerHTML='<table>'+r.map(x=>`<tr><td>${x.pass?'✅':'❌'}</td><td>${esc(x.name)}</td><td class="dim">${esc(x.extra||'')}</td></tr>`).join('')+'</table>'};
  $('#dct').onclick=()=>{if(S)openCamTest()};if(!S)return;$('#d2').onclick=()=>{S.money+=100;after()};$('#d3').onclick=()=>skip(7*1440,'7 days');
  $('#d4').onclick=()=>{S.events.unshift({t:S.t+1,type:'visit',data:{i:0},imp:true});skip(2,'')};$('#d5').onclick=()=>{S.events.unshift({t:S.t+1,type:'conflict',data:{},imp:true});skip(2,'')};$('#d6').onclick=()=>{S.sentenceDays=0;S.case.pending=null;S.events=[];S.t=Math.floor(S.t/1440)*1440+1439;skip(2,'')};
  $('#d7').onclick=()=>{const v=id=>$(id).value;newGame({start:startMs(),jailFac:S.jailFac,prisonFac:S.prisonFac,state:S.state,name:S.char.name,age:S.char.age,gender:S.char.gender,force:{cellmate:v('#fc')===''?null:v('#fc')==='1',pending:v('#fp')===''?null:v('#fp')==='1',charge:+v('#fch')}})}}
function showReceipt(){const list=S.issued;const ff=TS.curFac(S);showModal('Property receipt — '+TS.facilityName(S),`${ff?facCard(ff,'Current facility'):''}<p>Issued items ${tag(S,S.facility==='jail'?'issuedJail':'issuedPrison')} · Uniform: ${esc(S.facility==='jail'?TS.rv(S,'uniformJail'):TS.rv(S,'uniformPrison'))}</p><table>${list.map(i=>`<tr><td>${esc(i.name)}</td><td>×${i.qty}</td></tr>`).join('')}</table>
  <p>Allowed technology here: ${TS.techAllowed(S).join(', ')} ${tag(S,S.facility==='jail'?'techJail':'techPrison')}${S.inv.tablet?' · A tablet has been issued.':''}</p><p>Vendor: ${esc(S.vendor)} ${tag(S,'vendor')}</p><button id="rcls">🗂 Intake & classification</button> <button id="rok">Sign receipt</button>`,true);$('#rok').onclick=closeModal;$('#rcls').onclick=openClassification}
function showSummary(){setSpeed(0);const s=S.summary;showModal('Released',`<p><b>${esc(s.why)}</b> after ${s.days} days.</p><p>Write-ups: ${s.writeups} · Program credit: ${s.credit} days · Friends inside: ${s.friends} · Trust account: $${s.money.toFixed(2)}</p><p>Family: ${s.bonds.join(' · ')}</p><p>Seed ${S.seed} — replay the same seed to try different choices, or rewind.</p><button id="again">New game</button> <button id="rw">Rewind a week</button>`);$('#again').onclick=()=>location.reload();$('#rw').onclick=()=>{closeModal();rewind(10080)}}

// ===================== FACILITY STYLES (each real institution looks different) =====================
const STYLES={
 h:{name:'Historic cellhouse',wall:0xc9b48f,low:0x5b6b58,floor:0x857b6c,bars:0x2e3438,light:0xffd9a8,tier3:true,doors:'bars',yardWall:true,amb:0.38},
 s:{name:'Modern supermax',wall:0xe2e4e6,low:0x8f9aa5,floor:0xa3a8ab,bars:0x5f6e78,light:0xe6efff,tier3:false,doors:'solid',yardWall:false,amb:0.45,cage:true},
 m:{name:'Modern medium/maximum',wall:0xd6d3c8,low:0x6d7f8c,floor:0x8d8f8c,bars:0x4b5a63,light:0xf2f4ff,tier3:false,doors:'solid',yardWall:false,amb:0.4},
 j:{name:'Urban county jail',wall:0xcfd8c9,low:0x3f7686,floor:0x8b908a,bars:0x3d4f58,light:0xeef6ff,tier3:false,doors:'solid',yardWall:true,roofYard:true,amb:0.42},
 c:{name:'Campus-style facility',wall:0xe8dcc8,low:0x8a6f96,floor:0x9a907f,bars:0x5c5670,light:0xfff0dc,tier3:false,doors:'solid',yardWall:false,amb:0.44}};
const GROUND={desert:['AZ','NV','NM','UT'],snow:['AK','ND','MN','ME','VT','MT','WY','SD','NH','WI','MI'],tropic:['HI','FL','LA']};
const solidDoors=new THREE.Group(),tier3=new THREE.Group(),yardWalls=new THREE.Group(),cageRoof=new THREE.Group();scene.add(solidDoors,tier3,yardWalls,cageRoof);
{const plate=new THREE.MeshStandardMaterial({color:0x7d8a93,metalness:.6,roughness:.45});
 for(let i=0;i<8;i++){const x0=-12+3*i;const d=new THREE.Mesh(new THREE.BoxGeometry(1,2.3,0.08),plate);d.position.set(x0+1.5,1.15,-6.02);d.castShadow=true;solidDoors.add(d);
  const w=new THREE.Mesh(new THREE.BoxGeometry(0.18,0.5,0.1),new THREE.MeshStandardMaterial({color:0x99bbcc,transparent:true,opacity:.5}));w.position.set(x0+1.5,1.65,-6.02);solidDoors.add(w);
  const sl=new THREE.Mesh(new THREE.BoxGeometry(0.4,0.1,0.11),MAT.dark);sl.position.set(x0+1.5,1.0,-6.02);solidDoors.add(sl)}
 for(let i=0;i<8;i++){const x0=-12+3*i;[0.5,2.5].forEach(o=>{const b=new THREE.Mesh(new THREE.BoxGeometry(1,3.3,0.25),MAT.wallLow);b.position.set(x0+o,8.65,-6);tier3.add(b)});for(let k=0;k<7;k++){const bar=new THREE.Mesh(new THREE.BoxGeometry(0.04,2.3,0.04),MAT.bars);bar.position.set(x0+1.05+k*0.15,8.1,-6);tier3.add(bar)}}
 const t3=new THREE.Mesh(new THREE.BoxGeometry(24,0.25,1.4),MAT.steel);t3.position.set(0,6.95,-5.3);tier3.add(t3);
 const stone=new THREE.MeshStandardMaterial({color:0x9c8c74,roughness:1});
 for(const [x,z,w,d] of [[-12.4,16,0.6,20],[12.4,16,0.6,20],[0,26.4,25.4,0.6]]){const m=new THREE.Mesh(new THREE.BoxGeometry(w,6,d),stone);m.position.set(x,3,z);m.castShadow=m.receiveShadow=true;yardWalls.add(m)}
 const cm=new THREE.MeshStandardMaterial({color:0x8c9499,metalness:.6,transparent:true,opacity:.25,side:2});const roof=new THREE.Mesh(new THREE.PlaneGeometry(24,20),cm);roof.rotation.x=Math.PI/2;roof.position.set(0,5.2,16);cageRoof.add(roof)}
const facSign=label('',0,5.2,-4.5,2.2);let styledFor='';
function setSignText(t){const c=document.createElement('canvas');c.width=1024;c.height=96;const x=c.getContext('2d');x.fillStyle='#1d3557';x.fillRect(0,0,1024,96);x.fillStyle='#fff';x.font='bold 40px sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText(t.length>46?t.slice(0,45)+'…':t,512,50);facSign.material.map=new THREE.CanvasTexture(c);facSign.material.needsUpdate=true}
function applyFacilityStyle(force){if(!S)return;const f=TS.curFac(S);const key=(f?f.id:'none')+S.facility;if(key===styledFor&&!force)return;styledFor=key;const st=STYLES[f?f.y:'m'];
  MAT.wall.color.setHex(st.wall);MAT.wallLow.color.setHex(st.low);MAT.floor.color.setHex(st.floor);MAT.bars.color.setHex(st.bars);indoor.color.setHex(st.light);MAT.light.emissive.setHex(st.light);
  solidDoors.visible=st.doors==='solid';cellDoors.forEach(d=>d.visible=st.doors!=='solid');tier3.visible=!!st.tier3;yardWalls.visible=!!st.yardWall;cageRoof.visible=!!st.cage||!!st.roofYard;
  const dt=TS.dateOf(S.t),winter=[11,0,1].includes(dt.getMonth());
  const gnd=f&&/Rikers/.test(f.n)?0x2f5d7a:GROUND.desert.includes(S.state)?0xc2a878:(GROUND.snow.includes(S.state)&&winter)?0xe8eef2:GROUND.tropic.includes(S.state)?0x4f8a3c:0x56703e;MAT.grass.color.setHex(gnd);
  MAT.yard.color.setHex(st.yardWall?0x8a7e6e:0xffffff);
  setSignText(f?f.n.toUpperCase():TS.facilityName(S));buildCompound(f?f.y:'m',f);buildBackWall(f?f.y:'m');}

// ===================== SPLASH, START SETTINGS, CALENDAR, DAY CARDS, LOCK SKIP =====================
let splashDone=false;
function showSplash(){const sp=$('#splash');sp.style.display='flex';const go=()=>{if(splashDone)return;splashDone=true;initAudio();sp.classList.add('out');removeEventListener('keydown',go);setTimeout(()=>{sp.style.display='none';titleScreen()},600)};
  addEventListener('keydown',go);sp.onclick=go;setTimeout(()=>$('#splash .press').classList.add('show'),1800)}
function localDT(ms){const d=new Date(ms);const p=n=>String(n).padStart(2,'0');return d.getFullYear()+'-'+p(d.getMonth()+1)+'-'+p(d.getDate())+'T'+p(d.getHours())+':'+p(d.getMinutes())}
function startMs(){const v=$('#sdt')?.value;const ms=v?new Date(v).getTime():Date.now();return isNaN(ms)?Date.now():ms}
function fillFacilities(){const st=$('#st').value,g=$('#gd').value;$('#gfac').innerHTML=TS.FACILITIES.filter(f=>f.st===st).map(f=>`<option value="${f.id}">${esc(f.n)} — ${esc(f.c)} (${f.k==='j'?'jail':f.k==='r'?'reception':'prison'})</option>`).join('');const gr=$('#role').value==='guard';document.querySelectorAll('.prow').forEach(e=>e.style.display=gr?'none':'');document.querySelectorAll('.grow').forEach(e=>e.style.display=gr?'':'none');const J=TS.facilitiesFor(st,'j',g),P=TS.facilitiesFor(st,'p',g);
  $('#fac_j').innerHTML=J.map(f=>`<option value="${f.id}">${esc(f.n)} — ${esc(f.c)}</option>`).join('');$('#fac_p').innerHTML=P.map(f=>`<option value="${f.id}">${esc(f.n)} — ${esc(f.c)}</option>`).join('');facInfo()}
function facCard(f,role){const t=TS.facTag(f.id);const sec={max:'Maximum security',med:'Medium security',min:'Minimum security',multi:'Multiple security levels'}[f.sec];
  return `<div class="faccard"><b>${esc(f.n)}</b> <span class="tag ${t.tag}" title="${esc(t.src)}">${t.tag}</span><br><span class="dim">${role} · ${esc(f.c)}, ${f.st} · ${sec} · ${f.g==='F'?"Women's":f.g==='M'?"Men's":'Men and women'} · Look: ${STYLES[f.y].name}</span><br><span class="dim small">${esc(EXT_INFO[f.y]||'')}</span>${f.note?'<br>'+esc(f.note):''}</div>`}
function facInfo(){const j=TS.FAC[$('#fac_j').value],p=TS.FAC[$('#fac_p').value];const uni=TS.RULES[$('#st').value].unified.v;const rc=uni?null:TS.facilitiesFor($('#st').value,'r',$('#gd').value)[0];
  $('#facinfo').innerHTML=(j?facCard(j,uni?'Intake (unified state system)':'Where you\'re booked'):'')+(rc?facCard(rc,'Reception & classification (before prison)'):'')+(p?facCard(p,'Where you serve a long sentence (1 year +)'):'')+'<p class="dim">Short sentences are served at the first facility. The 3D look, signage, inmates and security level change with the institution you pick.</p>'}
function initStartSettings(){$('#role').onchange=fillFacilities;$('#st').onchange=fillFacilities;$('#gd').onchange=fillFacilities;$('#fac_j').onchange=facInfo;$('#fac_p').onchange=facInfo;fillFacilities();$('#sdt').value=localDT(Date.now());$('#ss_scheme').value=CFG.scheme;$('#ss_cam').innerHTML=CAMS.map((c,i)=>`<option value="${i}" ${i===(CFG.lastCam??1)?'selected':''}>${i+1}. ${c}</option>`).join('');
  $('#ss_vol').value=CFG.vol;$('#ss_day').checked=CFG.dayAnim;$('#ss_rm').checked=CFG.reduceMotion;$('#ss_sub').checked=CFG.subs;
  $('#ss_now').onclick=()=>{$('#sdt').value=localDT(Date.now())};$('#ss_all').onclick=()=>openSettings('camera');$('#ss_keys').onclick=()=>openHelp();
  ['#ss_scheme','#ss_cam','#ss_vol','#ss_day','#ss_rm','#ss_sub'].forEach(id=>$(id).onchange=applyStartSettings)}
function applyStartSettings(){if(!$('#ss_cam').options.length)return;CFG.scheme=$('#ss_scheme').value;CFG.lastCam=+$('#ss_cam').value;CFG.vol=+$('#ss_vol').value;CFG.dayAnim=$('#ss_day').checked;CFG.reduceMotion=$('#ss_rm').checked;CFG.subs=$('#ss_sub').checked;saveCfg()}
const MONTHS=['January','February','March','April','May','June','July','August','September','October','November','December'],WD=['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
function yearInfo(d){const y=d.getFullYear();const doy=Math.round((new Date(y,d.getMonth(),d.getDate())-new Date(y,0,1))/86400000)+1;const len=(new Date(y,1,29).getMonth()===1)?366:365;return{doy,len}}
let lastDayShown=null,dayTimer=null;
function checkDay(){if(!S)return;const d=TS.dayOf(S);if(lastDayShown===null){lastDayShown=d;return}if(d!==lastDayShown){const n=d-lastDayShown;lastDayShown=d;if(CFG.dayAnim&&mode==='play')dayCard(n)}}
function dayCard(n){const dt=TS.dateOf(S.t);const yi=yearInfo(dt);const el=$('#daycard');
  el.innerHTML=`<div class="page"><div class="ring"></div><div class="wd">${WD[dt.getDay()]}</div><div class="mo">${MONTHS[dt.getMonth()]}</div><div class="dn">${dt.getDate()}</div><div class="yr">${dt.getFullYear()} · day ${yi.doy} of ${yi.len}</div><div class="srv">Day ${TS.served(S)} served${n>1?' · <b>+'+n+' days</b>':n<0?' · <b>rewound</b>':''} · ${TS.timeStr(S.t)}</div></div>`;
  el.className='';void el.offsetWidth;el.className=CFG.reduceMotion?'show fade':'show';clearTimeout(dayTimer);dayTimer=setTimeout(()=>el.className='',2300);if(audio.ctx&&!CFG.reduceMotion)chime()}
function skipLock(){if(!S||S.released)return;if(isGuard()){skipToShift();return}if(!TS.isLocked(S)){toast('You can already leave your cell — the dayroom is open.');return}
  closeModal();let n=0,r=null;while(TS.isLocked(S)&&n<3*1440){r=TS.simMinutes(S,1,true);n++;if(r)break}after();
  if(!TS.isLocked(S)){clang();toast('🔓 Doors open at '+TS.timeStr(S.t)+' — skipped '+(n>=60?Math.floor(n/60)+' h ':'')+(n%60)+' min.');sub('📢 Doors open. Dayroom and communal areas are open.',4500);if(speed===0)setSpeed(1)}
  else toast('Stopped early ('+(r||'still locked')+') at '+TS.timeStr(S.t)+'.')}
let calY=null,calM=null,calSel=null;
function openCalendar(y,m){const now=TS.dateOf(S.t);if(y==null){y=now.getFullYear();m=now.getMonth()}calY=y;calM=m;
  const first=new Date(y,m,1),days=new Date(y,m+1,0).getDate(),lead=first.getDay();const yi=yearInfo(now);
  const relDay=TS.projectedRelease(S);const curDay=TS.dayOf(S);const ev={};const add=(day,ic,txt)=>{(ev[day]=ev[day]||[]).push([ic,txt])};
  add(0,'🔒','Booked');add(relDay,'🚪','Projected release');
  const IC={hearing:'⚖️',trial:'⚖️',retrial:'⚖️',visit:'👪',appeal:'📜',petition:'📜',parole:'🗂️',transfer:'🚌',deposit:'💵',mail:'✉️',delivery:'🛒',vendorChange:'📱',shakedown:'🔦',conflict:'⚠️'};
  S.events.forEach(e=>add(Math.floor(e.t/1440),IC[e.type]||'•',e.type==='approval'?'Approval decision':({deposit:'Deposit expected',delivery:'Commissary delivery',hearing:'Court hearing',trial:'Trial',visit:'Visit',appeal:'Appeal step',parole:'Parole hearing',transfer:'Transfer to prison',petition:'Petition ruling',retrial:'Retrial',vendorChange:'Tablet vendor change'}[e.type]||e.type)));
  S.log.filter(l=>l.imp).forEach(l=>add(Math.floor(l.t/1440),'•',l.text));
  const earliest=Math.floor(TL.earliest()/1440);
  let cells='';for(let i=0;i<lead;i++)cells+='<div></div>';
  for(let d=1;d<=days;d++){const gd=Math.round(TS.tOfDate(y,m,d)/1440);const e=ev[gd]||[];const cls=[gd===curDay?'today':'',gd<curDay?'past':'',gd===relDay?'rel':'',gd===calSel?'sel':'',gd<0?'pre':''].join(' ');
    cells+=`<div class="cd ${cls}" data-gd="${gd}"><b>${d}</b><span>${[...new Set(e.map(x=>x[0]))].slice(0,4).join('')}</span></div>`}
  let det='';if(calSel!=null){const dt=TS.dateOf(calSel*1440);const e=ev[calSel]||[];det=`<div class="caldet"><b>${WD[dt.getDay()]}, ${MONTHS[dt.getMonth()]} ${dt.getDate()}, ${dt.getFullYear()}</b> — day ${calSel} of your sentence<br>${e.map(x=>x[0]+' '+esc(x[1])).join('<br>')||'<span class="dim">Nothing recorded.</span>'}<br>
    ${calSel>curDay?`<button id="calgo">⏩ Fast-forward to this day</button>`:calSel<curDay&&calSel>=earliest?`<button id="calgo">⏪ Rewind to this day</button>`:calSel<curDay?'<span class="dim">Too far back to rewind.</span>':''}</div>`}
  showModal('Calendar',`<div class="calhead"><button id="calp">◀</button><b>${MONTHS[m]} ${y}</b><button id="caln">▶</button><button id="calt">Today</button></div>
   <p>Today: <b>${WD[now.getDay()]}, ${MONTHS[now.getMonth()]} ${now.getDate()}, ${now.getFullYear()}</b> ${TS.timeStr(S.t)} · day ${yi.doy} of ${yi.len} <i class="wear"><b style="width:${yi.doy/yi.len*100}%"></b></i> · Served ${TS.served(S)} days · ${Math.max(0,relDay-curDay)} to projected release (${TS.dateStr(relDay*1440)})</p>
   <div class="calgrid">${['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map(x=>`<div class="wh">${x}</div>`).join('')}${cells}</div>${det}
   <p class="dim">🔒 booked · 🚪 release · ⚖️ court · 👪 visit · 📜 appeal/petition · 🗂️ parole · 🚌 transfer · 💵 deposit · ✉️ mail · 🛒 delivery · • logged event. Dates follow the real calendar, including leap years.</p>`,true);
  $('#calp').onclick=()=>openCalendar(m===0?y-1:y,(m+11)%12);$('#caln').onclick=()=>openCalendar(m===11?y+1:y,(m+1)%12);$('#calt').onclick=()=>{calSel=null;openCalendar()};
  bind('[data-gd]',el=>{calSel=+el.dataset.gd;openCalendar(calY,calM)});
  const go=$('#calgo');if(go)go.onclick=()=>{const tgt=calSel*1440+390;closeModal();if(calSel>curDay)skip(tgt-S.t,'to '+TS.dateStr(tgt));else rewind(S.t-calSel*1440);calSel=null}}
// ===================== TITLE / COURT FLOW =====================
function titleScreen(){if(!splashDone){showSplash();return}$('#title').style.display='flex';setTimeout(initStartSettings,0);$('#st').innerHTML=TS.STATES.map(([a,n])=>`<option value="${a}" ${a==='CA'?'selected':''}>${n}</option>`).join('');
  $('#fch2').innerHTML='<option value="-1">Random</option>'+TS.CHARGES.map((c,i)=>`<option value="${i}">${c[0]}</option>`).join('');
  $('#go').onclick=()=>{initAudio();const v=id=>$(id).value;applyStartSettings();if(v('#role')==='guard'){newGuardGame({start:startMs(),state:v('#st'),name:v('#nm')||'Alex Doe',age:Math.max(18,+v('#ag')||30),gender:v('#gd'),seed:+v('#sd')||0,skin:+v('#sk'),guardFac:v('#gfac'),shift:v('#gshift')});return}newGame({start:startMs(),jailFac:v('#fac_j'),prisonFac:v('#fac_p'),state:v('#st'),name:v('#nm')||'Alex Doe',age:Math.max(18,+v('#ag')||30),gender:v('#gd'),seed:+v('#sd')||0,skin:+v('#sk'),
    force:{cellmate:v('#fc2')===''?null:v('#fc2')==='1',pending:v('#fp2')===''?null:v('#fp2')==='1',charge:+v('#fch2')}})};
  $('#tcont').onclick=()=>{try{const d=JSON.parse(localStorage.getItem('ts_save'));if(d){$('#title').style.display='none';loadState(d)}else toast('No save found.')}catch(e){toast('No save found.')}};
  $('#ttrail').onclick=()=>{$('#title').style.display='none';initAudio();runTrailer(true)};$('#ttest').onclick=()=>{$('#title').style.display='none';S=TS.newRun({state:'CA',seed:1});TL.reset(S);startPlay();openDebug();$('#d1').click()}}
function newGuardGame(o){closeModal();lastDayShown=null;S=TS.newGuardRun(o);S.char.skin=o.skin||2;styledFor='';applyFacilityStyle(true);TL.reset(S);$('#title').style.display='none';rebuildPlayer();startPlay();player.position.set(0,0,2.1);yaw=Math.PI;introFly();toast('Welcome, Officer '+S.char.name+'. Clock in at the officer station when your shift starts.')}
function courtKey(e){if(/^Digit[1-9]$/.test(e.code)){const b=document.querySelectorAll('[data-cc]')[+e.code[5]-1];if(b)b.click()}else if((e.code==='Enter'||e.code==='Space')&&$('#cnext').style.display!=='none'){e.preventDefault();$('#cnext').click()}}
function newGame(o){closeModal();lastDayShown=null;S=TS.newRun(o);styledFor='';applyFacilityStyle(true);S.char.skin=o.skin||2;TL.reset(S);$('#title').style.display='none';rebuildPlayer();runCourt()}
let CS=null;// court session
const courtPeople2={};
function runCourt(){mode='court';$('#hud').style.display='none';$('#court').style.display='flex';court.visible=true;
  court.children.filter(c=>c.userData.person).forEach(c=>court.remove(c));
  const add=(o,x,z,ry)=>{const p=person(o);p.position.set(CX+x,0,z);p.rotation.y=ry||0;p.userData.person=true;court.add(p);return p};
  const P=S.case.proc;courtPeople2.judge=add({color:0x111111,skin:5,hair:'gray',height:1.8},0,-7.9,0);courtPeople2.judge.position.y=0.9;
  courtPeople2.jury=[];for(let i=0;i<12;i++)courtPeople2.jury.push(add({color:[0x445566,0x775544,0x556644,0x664455][i%4],skin:(i*3)%8,hair:HAIR2[i%5]},6.2+(i%4)*0.55-0.8,-4.3+Math.floor(i/4)*1.0,-Math.PI/2));
  courtPeople2.pros=add({color:0x222233,skin:1,hair:'short'},3,-1.2,Math.PI);courtPeople2.pd=add({color:0x332222,skin:6,hair:'short'},-3.6,-1.2,Math.PI);courtPeople2.def=add({color:uniColor(),skin:S.char.skin,hair:'short'},-2.4,-1.2,Math.PI);
  for(let i=0;i<5;i++)add({color:0x555555+i*0x111111,skin:(i*3)%8,hair:'short'},-3+i*1.5,4.6,Math.PI);
  if(!courtPeople2.stand){const b=new THREE.Mesh(new THREE.BoxGeometry(1.4,1,1.2),new THREE.MeshStandardMaterial({color:0x6b4a32}));b.position.set(CX-4.6,0.5,-6.2);court.add(b);courtPeople2.stand=b}
  const R=TS.RULES[S.state],ch=S.case.charges[0];
  CS={i:0,choices:{},steps:[{type:'open',title:'People of the State of '+R.name+' v. '+S.char.name,text:`Case No. ${S.seed%90000+10000}. Charge: ${ch.name} (${ch.level}). Here is how your case moves through the courts.`,law:[]},...P.steps.filter(s=>s.type!=='trialinfo')],trialAdded:false};
  courtPeople2.jury.forEach(j=>j.visible=false);showCourtStep();
  $('#cnext').onclick=()=>courtNext();$('#cskip').onclick=()=>{for(const st of CS.steps.slice(CS.i))if(st.choice&&CS.choices[st.choice.k]==null)CS.choices[st.choice.k]=st.choice.k==='plea'?2:1;if(CS.choices.plea===2&&!CS.trialAdded){CS.trialAdded=true}endCourt()}}
const HAIR2=['short','long','gray','curly','bald'];
const SHOTS={open:[[0,4,6],[0,2,-6]],arrest:[[-1,1.7,1.5],[-2.4,1.5,-1.2]],first:[[0,2.2,-3],[0,2.4,-7.9]],bail:[[0,2.2,-3],[0,2.4,-7.9]],charging:[[3,1.8,1],[6.5,1.3,-3.5]],arraign:[[-1,1.7,1.5],[-2.4,1.5,-1.2]],motion:[[-5,1.8,1],[-3.6,1.4,-1.2]],brady:[[5,1.8,1],[3,1.4,-1.2]],speedy:[[0,2.2,-3],[0,2.4,-7.9]],plea:[[-3,1.6,0.8],[-2.4,1.4,-1.2]],voir:[[3,1.6,-2],[6.5,1.3,-3.5]],bench:[[0,2.2,-3],[0,2.4,-7.9]],state:[[-2,1.7,-3],[-4.6,1.5,-6.2]],defense:[[-2,1.7,-3.5],[-4.6,1.5,-6.2]],verdict:[[3,1.6,-2],[6.5,1.3,-3.5]],enh:[[0,2.2,-3],[0,2.4,-7.9]],sentence:[[0,2.2,-3],[0,2.4,-7.9]],remand:[[-1,1.7,1.5],[-2.4,1.5,-1.2]]};
function showCourtStep(){const st=CS.steps[CS.i];const sh=SHOTS[st.type]||SHOTS.open;const p=[CX+sh[0][0],sh[0][1],sh[0][2]],l=[CX+sh[1][0],sh[1][1],sh[1][2]];camera.position.set(...p);camPos.set(...p);camLook.set(...l);camera.lookAt(camLook);camera.fov=55;camera.updateProjectionMatrix();
  const P=S.case.proc;courtPeople2.jury.forEach(j=>j.visible=(st.type==='charging'&&st.title==='Grand jury')||(P.jury&&['voir','state','defense','verdict','enh'].includes(st.type)));
  courtPeople2.def.position.set(st.type==='defense'&&CS.choices.testify===0?CX-4.6:CX-2.4,st.type==='defense'&&CS.choices.testify===0?0.3:0,st.type==='defense'&&CS.choices.testify===0?-6.2:-1.2);
  if(['verdict','sentence'].includes(st.type)){clang();addShake(0.5)}
  const n=CS.steps.length;$('#ctext').innerHTML=`<div class="cstage">Step ${CS.i+1} of ${n}${CS.trialAdded||CS.choices.plea!=null?'':'+'} · <b>${esc(st.title)}</b></div><div>${esc(st.text)}</div>`+
   (st.law.length?`<div class="laws">${st.law.map(l=>`<div class="law"><b>${esc(l.name)}</b>, ${esc(l.cite)}<br><span>${esc(l.holding)}</span></div>`).join('')}</div>`:'')+
   (st.choice&&CS.choices[st.choice.k]==null?`<div class="cchoice">${st.choice.opts.map((o,i)=>`<button data-cc="${i}">${i+1}. ${esc(o)}</button>`).join('')}</div>`:'')+
   (st.result?`<div class="cres">${esc(st.result)}</div>`:'')+`<div class="dim small">Case law paraphrased for the game — not legal advice.</div>`;
  const waiting=st.choice&&CS.choices[st.choice.k]==null;$('#cnext').style.display=waiting?'none':'';
  document.querySelectorAll('[data-cc]').forEach(b=>b.onclick=()=>courtChoose(+b.dataset.cc))}
function courtChoose(i){const st=CS.steps[CS.i];CS.choices[st.choice.k]=i;const P=S.case.proc;
  if(st.choice.k==='suppress')st.result=i===0?'Motion filed. The judge will rule before trial.':'No motion filed.';
  if(st.choice.k==='plea'){st.result=i===2?'You reject the offer. The case is set for trial.':(i===0?'The judge questions you to confirm the plea is knowing and voluntary, then accepts it.':'You plead guilty while maintaining your innocence; the judge finds a strong factual basis and accepts it.');
    if(i===2&&!CS.trialAdded){CS.trialAdded=true;CS.steps.push(...TS.trialSteps(P))}}
  if(st.choice.k==='testify')st.result=i===0?'You take the stand and are cross-examined.':'You stay silent. The jury is instructed not to hold it against you.';
  showCourtStep()}
function courtNext(){CS.i++;if(CS.i>=CS.steps.length){if(!CS.final){CS.final=true;const r=TS.finalizeCourt(S,CS.choices);const P=S.case.proc;
    CS.steps.push({type:'sentence',title:'Sentencing',text:`${P.supWon!=null?(P.supWon?'Your motion was granted and key evidence was thrown out. ':'Your motion was denied. '):''}${P.testified?'Your testimony '+P.testified+' your case. ':''}Result: ${r.status}. The judge sentences you to ${TS.fmtMonths(r.months)}${S.finalFacility==='jail'?' in county jail':' in the custody of the state'}, with credit for ${P.pretrialDays} days already served. You have ${TS.rv(S,'appealDays')} days to file a notice of appeal${S.case.pleaWaiver?' (appeal rights are narrower after a plea)':''}.`,law:['douglas',...(S.case.pleaWaiver?['santobello']:['strickland','jackson'])].map(TS.lawCard)});
    CS.steps.push({type:'remand',title:'Remanded to custody',text:`${S.case.pending?'A separate charge — '+S.case.pending.name+' — is still pending. ':''}Booking at ${TS.facilityName(S)}.`,law:[]});showCourtStep();return}
    endCourt();return}showCourtStep()}
function endCourt(){if(!CS.final){CS.final=true;TS.finalizeCourt(S,CS.choices)}$('#court').style.display='none';court.visible=false;TL.reset(S);startPlay();introFly();showReceipt();toast('Booked. The door locks behind you.')}
function startPlay(){mode='play';$('#hud').style.display='block';player.position.set(1.5,0,-7.6);yaw=Math.PI;setCam(CFG.lastCam??1,true);snapCam=true;decorateTooltips();applyTouchCfg();npcKey='';cellItemsKey='';lastLocked=null;refreshNPCs();refreshCellItems();setSpeed(1);updateHUD(true)}

// ===================== MAIN LOOP =====================
const clock=new THREE.Clock();let ambT=0;
function loop(){requestAnimationFrame(loop);const dt=Math.min(clock.getDelta(),0.1)*funTimeScale();const t=clock.elapsedTime;
  pollPad(dt);
  if(mode==='court'){renderer.setScissorTest(false);renderer.setViewport(0,0,innerWidth,innerHeight);canvas.style.filter='none';$('#fx').className='';renderer.render(scene,camera);return}
  if(mode!=='play'||!S){renderer.render(scene,camera);return}
  const eff=kd(K().holdFF)&&!modalOpen()?60:speed;$('#speedlbl').textContent=eff?eff+'×':'Paused';
  if(eff>0&&!modalOpen()&&!S.pendingChoice&&!S.released){acc+=dt*eff;let n=Math.floor(acc);acc-=n;n=Math.min(n,240);if(n){const r=TS.simMinutes(S,n,true);if(r||S.stop)after();else if(TS.mod(S)%30===0)after()}}
  checkDay();$('#unlockbtn').classList.toggle('pulse',TS.isLocked(S)&&!S.released);
  if(S.pendingChoice&&!modalOpen())showChoice();
  {const k=CFG.mouseSmooth>0?Math.min(1,dt*(32-CFG.mouseSmooth*28)):1;const tx=pendX*k,ty=pendY*k;pendX-=tx;pendY-=ty;applyLook(tx,ty)}
  movePlayer(dt);funPlayer(dt,t);updateVariety(dt);updateMarkers(t);updateNPCs(dt);updateOfficer(dt);updatePrompt(t);updateTouchUI();updateHUD();updateAux(t);autoAreaCam();autoSave();
  const m=TS.mod(S)/1440;const sa=(m-0.25)*Math.PI*2;const day=Math.max(0,Math.sin(sa));
  sun.position.set(Math.cos(sa)*40,Math.max(2,Math.sin(sa)*40),15);sun.intensity=0.15+day*1.6;hemi.intensity=0.25+day*0.75;
  const night=TS.mod(S)>=1320||TS.mod(S)<360;indoor.intensity=night?0.12:0.4;MAT.light.emissiveIntensity=night?0.25:1.2;
  scene.background.setHSL(0.6,0.25,0.04+day*0.45);scene.fog.color.copy(scene.background);visualTick(dt,t,sa,day,night);
  cellItems.children.forEach(c=>{if(c.userData.fan&&S.techOn.fan)c.rotation.z+=dt*12});
  pathRing.rotation.z+=dt;tRing.rotation.z-=dt*0.6;
  ambT+=dt;if(ambT>9+Math.random()*10){ambT=0;Math.random()<0.5?voices():clang()}
  computeCam(dt,t);funCam(dt,t);funOverlay(dt,t);{const cd=camera.position.distanceTo(player.position);scene.fog.near=30+cd;scene.fog.far=90+cd*2.2}compoundLights(TS.mod(S)>=1140||TS.mod(S)<390);if(demo){LABELS.forEach(l=>l.visible=false);bubbles.forEach(b=>b.s.visible=false);tags.forEach(s=>s.visible=false)}else if(LABELS[0]&&!LABELS[0].visible)LABELS.forEach(l=>l.visible=true);drawGrain();const ovr=!!(cine||replay||photo||(MG&&(MG.k==='hoop'||MG.k==='push'))||(funFocus&&modalOpen()&&CFG.fun.dialogcam));
  if(camIdx===8&&!ovr){renderer.setScissorTest(true);const w=innerWidth/2,h=innerHeight/2;const ks=GRID_KEYS();const here=areaAt(player.position.x,player.position.z).key;
    document.querySelectorAll('[data-feed]').forEach((el,i)=>{el.classList.toggle('live',ks[i]===here);el.querySelector('span').textContent='CAM '+(i+1)+' — '+areaByKey(ks[i]).name+(ks[i]===here?' ● YOU':'')});
    ks.forEach((k,i)=>{const a=areaByKey(k);const s=secCam(a,t);const c=auxCams[i];c.aspect=w/h;c.position.copy(s.pos);c.lookAt(k===here?head():s.look);c.updateProjectionMatrix();const x=(i%2)*w,y=(1-Math.floor(i/2))*h;renderer.setViewport(x+2,y+2,w-4,h-4);renderer.setScissor(x+2,y+2,w-4,h-4);renderer.render(scene,c)});
    renderer.setScissorTest(false)}
  else if(camIdx===9&&!ovr){const pr=renderer.getPixelRatio();const W=Math.floor(innerWidth*pr),H=Math.floor(innerHeight*pr);if(rt.width!==W||rt.height!==H)rt.setSize(W,H);
    renderer.setViewport(0,0,innerWidth,innerHeight);renderer.setRenderTarget(rt);renderer.render(scene,camera);renderer.setRenderTarget(null);fishMat.uniforms.asp.value=innerWidth/innerHeight;renderer.render(postScene,postCam)}
  else{renderer.setViewport(0,0,innerWidth,innerHeight);renderer.render(scene,activeCam())}
  if(shotPending){shotPending=false;try{const a=document.createElement('a');a.href=canvas.toDataURL('image/png');a.download='time-served-'+TS.dateStr(S.t)+'-cam'+(camIdx+1)+'.png';a.click();toast('📸 Screenshot saved')}catch(e){toast('Screenshot failed')}}
  if(capturePhoto){capturePhoto=false;savePhoto()}}
loop();titleScreen();
