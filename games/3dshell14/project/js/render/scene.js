'use strict';
/* ===== SCENE ===== */
const renderer=new THREE.WebGLRenderer({antialias:true});
renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));
renderer.setSize(innerWidth,innerHeight);
renderer.shadowMap.enabled=true;
document.body.prepend(renderer.domElement);
const scene=new THREE.Scene();
scene.fog=new THREE.Fog(0xcfe3f5,200,850);
const camera=new THREE.PerspectiveCamera(65,innerWidth/innerHeight,1,3200);
const sky=new THREE.Mesh(new THREE.SphereGeometry(1500,24,12),new THREE.ShaderMaterial({
  side:THREE.BackSide,depthWrite:false,fog:false,
  vertexShader:'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'varying vec3 p;void main(){float h=clamp(normalize(p).y*2.2,0.,1.);gl_FragColor=vec4(mix(vec3(.81,.89,.96),vec3(.22,.48,.85),h),1.);}'
}));
scene.add(sky);
scene.add(new THREE.HemisphereLight(0xdcecff,0x776655,1.6));
const sun=new THREE.DirectionalLight(0xfff0d0,2.2);
sun.castShadow=true;
sun.shadow.mapSize.set(2048,2048);
Object.assign(sun.shadow.camera,{left:-90,right:90,top:90,bottom:-90,near:1,far:400});
scene.add(sun,sun.target);
const mat=(c,o={})=>new THREE.MeshLambertMaterial({color:c,...o});

function flat(w,d,color,x,y,z){
  const m=new THREE.Mesh(new THREE.PlaneGeometry(w,d),mat(color));
  m.rotation.x=-Math.PI/2; m.position.set(x,y,z); m.receiveShadow=true;
  scene.add(m); return m;
}
flat(1400*K,1400*K,0x8d9096,-700*K,0,-700*K);
flat(1400*K,1400*K,0x69a84f,700*K,0,-700*K);
flat(1400*K,1400*K,0xd9b877,700*K,0,700*K);
flat(1400*K,850*K,0xead9a0,-700*K,0,425*K);
flat(1400*K,550*K,0x2589c4,-700*K,-.05,1125*K);

/* ===== TEXTURES ===== */
function canvasTex(w,h,draw){
  const c=document.createElement('canvas'); c.width=w; c.height=h;
  draw(c.getContext('2d'));
  const t=new THREE.CanvasTexture(c);
  t.colorSpace=THREE.SRGBColorSpace;
  return t;
}
const WIN_W=5, WIN_H=3.6;      // metres per window column and per floor
const winTex=canvasTex(64,64,g=>{
  g.fillStyle='#fff'; g.fillRect(0,0,64,64);
  g.fillStyle='#3e5a78'; g.fillRect(14,14,36,36);
  g.fillStyle='#6f93b5'; g.fillRect(16,16,32,14);
  g.fillStyle='#dcdcdc'; g.fillRect(12,50,40,4);
});
winTex.wrapS=winTex.wrapT=THREE.RepeatWrapping;
const LABELS=[['GAS','#ffd400','#b3121f'],['DINER','#c1121f','#ffffff'],['PIZZA','#f77f00','#ffffff'],['CAFE','#6f4e37','#ffffff'],
 ['RECEIVING','#44505e','#ffd400'],['BURGERS','#e63946','#ffd400'],['STORE','#2a9d8f','#ffffff'],['PHARMACY','#2b9348','#ffffff'],
 ['BOOKS','#7b2cbf','#ffffff'],['MARKET','#2d6a4f','#ffffff'],['POST OFFICE','#1d4e9e','#ffffff'],['LIBRARY','#6b3e26','#f4e9d8'],
 ['AUTO REPAIR','#222222','#ffb703'],['PARKING','#1d4e9e','#ffffff'],['LOADING DOCK','#ffd400','#222222'],['WAREHOUSE','#44505e','#ffffff'],['START / FINISH','#111111','#ffffff'],['GRANDSTAND','#c1121f','#ffffff'],
 ['STOP','#c1121f','#ffffff'],['SPEED 25','#ffffff','#111111'],['SPEED 35','#ffffff','#111111'],['SPEED 45','#ffffff','#111111'],['SPEED 55','#ffffff','#111111'],
 ['BANK','#1f5f4a','#f4e9b8'],['HOSPITAL','#f4f4f4','#c1121f'],['FIRE DEPT','#c1121f','#ffffff'],['TAXI','#ffd400','#111111'],['SHELTER','#5a6f8a','#ffffff'],
 ['HOTEL','#2b2f6b','#ffd98a'],['CITY HALL','#e8e0cc','#33405a'],['JAIL','#3a3d44','#ffffff'],['CHURCH','#f4f1e8','#4a3a6b'],['MOSQUE','#2a7f6a','#ffffff'],['TEMPLE','#a8321f','#ffd98a'],['APARTMENTS','#d8c3a5','#3a2f27'],
 ['YIELD','#ffffff','#c1121f'],['PEDS CROSSING','#ffe14a','#111111'],['SCHOOL','#e8a02a','#2a2a2a'],['STORAGE','#ff7a1a','#ffffff']];
const NL=LABELS.length, LABEL_IDX={};
const signTex=canvasTex(512,NL*64,g=>{
  LABELS.forEach(([t,bg,fg],i)=>{
    g.fillStyle=bg; g.fillRect(0,i*64,512,64);
    g.strokeStyle=fg; g.lineWidth=4; g.strokeRect(5,i*64+5,502,54);
    g.fillStyle=fg; g.textAlign='center'; g.textBaseline='middle';
    let size=42; g.font='bold '+size+'px Arial,sans-serif';
    while(g.measureText(t).width>470&&size>14){size-=2; g.font='bold '+size+'px Arial,sans-serif';}
    g.fillText(t,256,i*64+34);
    LABEL_IDX[t]=i;
  });
});
