'use strict';
/* ===== SPLASH / GARAGE STAGE ===== */
const splashScene=new THREE.Scene(); splashRef=splashScene; previews.forEach(c=>c&&splashScene.add(c.mesh));
splashScene.background=new THREE.Color(0x0b1024);
splashScene.fog=new THREE.Fog(0x0b1024,25,70);
const splashCam=new THREE.PerspectiveCamera(50,innerWidth/innerHeight,.1,200);
splashCam.position.set(0,3,15); splashCam.lookAt(0,0,0);
splashScene.add(new THREE.HemisphereLight(0xdde8ff,0x223355,1.8));
const keyLight=new THREE.DirectionalLight(0xffe2a0,2.5);
keyLight.position.set(6,10,8); splashScene.add(keyLight);
const splashCarObj=makeCar(VEH[3]);
scene.remove(splashCarObj.mesh);
splashScene.add(splashCarObj.mesh);
splashCarObj.mesh.scale.setScalar(1.8);
const splashSun=new THREE.Mesh(new THREE.SphereGeometry(1.6,24,16),new THREE.MeshBasicMaterial({color:0xffb35c}));
splashSun.position.set(-9,6,-22); splashScene.add(splashSun);
const starPts=new Float32Array(500*3);
for(let i=0;i<500;i++){
  starPts[i*3]=(Math.random()-.5)*120; starPts[i*3+1]=Math.random()*60; starPts[i*3+2]=-70-Math.random()*40;
}
splashScene.add(new THREE.Points(new THREE.BufferGeometry().setAttribute('position',new THREE.BufferAttribute(starPts,3)),new THREE.PointsMaterial({color:0xffffff,size:.35})));
const splashEl=$('splash');
let splashOn=true, splashT=0;
function splashFrame(dt){
  splashT+=dt;
  splashCarObj.mesh.rotation.y+=dt*.8;
  splashCam.position.x=Math.sin(splashT*.3)*2;
  splashCam.lookAt(0,1,0);
  splashEl.style.opacity=Math.min(1,splashT/.8);
  if(splashT>4.5) endSplash();
}
function endSplash(){
  if(!splashOn) return;
  splashOn=false; splashEl.style.display='none'; setupInit();
}
addEventListener('pointerdown',()=>{if(splashOn&&splashT>.3)endSplash();});

/* ===== SETUP: choose car and starting point ===== */
let spawn=null, smapT=0;
{
  const q=nearestRoad(0,700);
  spawn={x:q.x,z:q.z,h:Math.atan2(q.s.b.x-q.s.a.x,q.s.b.z-q.s.a.z)};
}
fillSelect($('ssel'),i=>setupPick(i));
function setupPick(i){
  vehIdx=(i+VEH.length)%VEH.length;
  pickVeh(vehIdx);
  $('sstats').innerHTML=$('gstats').innerHTML;
  $('ssel').value=vehIdx;
}
function setupInit(){ state='setup'; show('setup'); setupPick(vehIdx); drawSetupMap(); }
function setupBegin(){ state='title'; show('title'); }
click('sBegin',setupBegin);
const smap=$('smap');
function drawSetupMap(){
  const c=smap.getContext('2d'), k=800/MAPN;
  c.setTransform(1,0,0,1,0,0); c.clearRect(0,0,800,800);
  c.setTransform(k,0,0,k,0,0); c.drawImage(base,0,0);
  overlay(c,1.4/k);
  dot(c,spawn.x,spawn.z,9/k,'#ff4a3a'); dot(c,spawn.x,spawn.z,4/k,'#fff');
  c.setTransform(1,0,0,1,0,0);
}
smap.onclick=ev=>{
  const r=smap.getBoundingClientRect();
  const px=(ev.clientX-r.left)/r.width*MAPN, py=(ev.clientY-r.top)/r.height*MAPN;
  const q=nearestRoad(px/S-HALF, py/S-HALF);
  spawn={x:q.x,z:q.z,h:Math.atan2(q.s.b.x-q.s.a.x,q.s.b.z-q.s.a.z)};
  $('shint').textContent='Start set near '+(q.s.type==='dirt'?'a dirt road':q.s.type==='track'?'the race track':'a city road')+'. Press BEGIN.';
  drawSetupMap();
};
