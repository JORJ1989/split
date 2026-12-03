/** The city's detail layer: trim, roofs, shopfronts, signs, street furniture, lights, sky extras. Built once; a few things animate. Skipped on Low quality. */
import * as THREE from 'three';
import {RNG,clamp,hash3} from './core.js';
import {districtAt} from './citygen.js';

function ctex(w,h,draw,rep){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;if(rep)t.wrapS=t.wrapT=THREE.RepeatWrapping;return t;}
const SIGN_BG={cafe:'#6a3a2a',bakery:'#8a6a2a',thrift:'#3a4a6a',hardware:'#3a4a2a',pharmacy:'#2a6a5a',barber:'#6a2a2a',bar:'#1a1414',books:'#3a2a4a',takeaway:'#7a4a1a',grocer:'#2a5a2a'},NEONS=['#ff5a7a','#5ad0ff','#ffd24a','#7aff9a','#c08aff'];

export function buildDetail(W){
  const c=W.city,SC=c.map.scene,UB=new THREE.BoxGeometry(1,1,1),std=o=>new THREE.MeshStandardMaterial(o),basic=o=>new THREE.MeshBasicMaterial(o),PI=Math.PI;
  const trim=[],caps=[],roofs=[],tanks=[],glass=[],esc=[],ao=[],posters=[],tvA=[],tvB=[],graf=[[],[],[]],signs=[],neonP=[];
  const T=(x,y,z,sx,sy,sz,col,ry=0,rx=0)=>trim.push([x,y,z,ry,sx,sy,sz,rx,col]);
  /** A box on a building's door face: ta metres along the wall from the door, na metres out from it. a = length along the wall, bn = thickness. */
  const onFace=(b,ta,na,y,a,h,bn,col,list)=>{const D=b.door;(list||trim).push([D.x-D.nz*ta+D.nx*na,y,D.z+D.nx*ta+D.nz*na,0,D.nx?bn:a,h,D.nx?a:bn,0,col]);};
  const signGeo=new THREE.PlaneGeometry(4.2,.8);

  for(const b of c.buildings){
    const D=b.door,fw=D.nx?b.d:b.w,dep=D.nx?b.w:b.d,house=b.cls==='house',r=new RNG(hash3(c.seed,b.bi,31)),fry=Math.atan2(D.nx,D.nz);
    ao.push([b.x,.035,b.z,0,b.w+5,1,b.d+5]);
    if(!house){T(b.x,.25,b.z,b.w+.3,.5,b.d+.3,0x55524c);caps.push([b.x,b.h+.12,b.z,0,b.w+.1,.24,b.d+.1]);}
    if(b.cls!=='house'&&b.cls!=='ware'){T(b.x,b.h-.2,b.z,b.w+.5,.4,b.d+.5,0xbdb8ac);if(b.h>9)T(b.x,4.3,b.z,b.w+.25,.22,b.d+.25,0xa8a498);if(b.h>20)T(b.x,b.h*.55,b.z,b.w+.2,.2,b.d+.2,0x9aa4ac);}
    const RF=c.map.roofs,rcol=r.int(0,3);
    if(RF&&RF.cls&&RF.cls.includes(b.cls)&&!house){const rh2=clamp(Math.min(b.w,b.d)*RF.pitch,2.2,11);roofs.push([b.x,b.h+rh2/2,b.z,0,(b.w+.9)*1.414,rh2,(b.d+.9)*1.414,0,RF.cols[rcol]]);}
    if(house){
      if(RF&&RF.flat)T(b.x,b.h+.2,b.z,b.w+.3,.4,b.d+.3,0xd8c0a0);else{const rh2=RF&&RF.pitch?clamp(Math.min(b.w,b.d)*RF.pitch*1.5,2.2,5):2.2;roofs.push([b.x,b.h+rh2/2,b.z,0,(b.w+.8)*1.414,rh2,(b.d+.8)*1.414,0,RF&&RF.cols?RF.cols[rcol]:[0x6a3a30,0x4a4a52,0x5a4a3a,0x3a4a4a][rcol]]);}
      T(b.x+b.w*.25,b.h+1.5,b.z+b.d*.15,.6,1.7,.6,0x7a4a3a);
      onFace(b,0,.9,.04,2.6,.08,1.7,0x9a958a);onFace(b,-1.2,1.6,1.1,.12,2.2,.12,0xe8e4d8);onFace(b,1.2,1.6,1.1,.12,2.2,.12,0xe8e4d8);onFace(b,0,.95,2.26,2.9,.1,1.9,0x5a4a40);onFace(b,0,1.9,.1,1.4,.2,.4,0x8f8d86);
      if(fw>9){onFace(b,-3,2.4,.4,2.2,.8,.5,0x3f6a3a);onFace(b,3,2.4,.4,2.2,.8,.5,0x3f6a3a);if(r.chance(.5))onFace(b,-3,2.9,.25,.5,.25,.4,[0xd84a5a,0xe8c040,0xf0f0f0][r.int(0,2)]);}
      if(r.chance(.35)&&fw>8)(r.chance(.5)?tvA:tvB).push([D.x-D.nz*3+D.nx*.07,1.9,D.z+D.nx*3+D.nz*.07,fry]);
    }else{
      if(r.chance(.6))T(b.x+r.range(-.3,.3)*b.w,b.h+.4,b.z+r.range(-.3,.3)*b.d,1.4,.8,1.4,0x8a8f96);
      if(r.chance(.4))T(b.x+r.range(-.3,.3)*b.w,b.h+1.6,b.z+r.range(-.3,.3)*b.d,.08,3.2,.08,0x33363a);
      if(r.chance(.35))T(b.x+r.range(-.3,.3)*b.w,b.h+.3,b.z+r.range(-.3,.3)*b.d,.9,.6,.7,0xc8ccd0);
      if((b.cls==='mid'||b.cls==='low')&&r.chance(.3)){const tx=b.x+r.range(-.25,.25)*b.w,tz=b.z+r.range(-.25,.25)*b.d;tanks.push([tx,b.h+2.3,tz,0,1,1,1,0,0x7a5a40]);for(const [ox,oz] of [[-.9,-.9],[.9,-.9],[-.9,.9],[.9,.9]])T(tx+ox,b.h+.6,tz+oz,.12,1.2,.12,0x3a3a3a);}
      if(r.chance(.2)&&b.h>8)(r.chance(.5)?tvA:tvB).push([D.x-D.nz*r.range(-.3,.3)*fw+D.nx*.07,5.4+3.4*r.int(0,1),D.z+D.nx*r.range(-.3,.3)*fw+D.nz*.07,fry]);
    }
    if(b.cls!=='tower')T(b.x+b.w/2+.07,b.h/2,b.z+b.d/2-.4,.12,b.h,.12,0x4a4f55);
    if(b.kind==='shop'){
      const pw=Math.min(3.4,fw/2-2.2);if(pw>1.2)for(const sd of [-1,1]){onFace(b,sd*(1.15+pw/2),.05,1.4,pw,1.9,.1,0,glass);onFace(b,sd*(1.15+pw/2),.12,.36,pw+.2,.14,.3,0x8a857a);onFace(b,sd*(1.15+pw/2),.1,2.42,pw+.2,.12,.22,0x4a4640);}
      const neon=b.district==='downtown'||b.sub==='bar'||b.sub==='takeaway',nc=NEONS[r.int(0,4)];
      const tex=ctex(256,48,(g,w,h)=>{g.fillStyle=neon?'#121218':SIGN_BG[b.sub];g.fillRect(0,0,w,h);g.fillStyle=neon?nc:'#f3ecdc';g.font=neon?'bold 26px system-ui,sans-serif':'italic bold 27px Georgia,serif';g.textAlign='center';g.textBaseline='middle';g.fillText(b.name,w/2,h/2+1,w-18);if(!neon){g.strokeStyle='rgba(243,236,220,.55)';g.lineWidth=2;g.strokeRect(4,4,w-8,h-8);}});
      const m=new THREE.Mesh(signGeo,std({map:tex,emissive:0xffffff,emissiveMap:tex,emissiveIntensity:0,roughness:.8}));m.position.set(D.x+D.nx*.16,3.72,D.z+D.nz*.16);m.rotation.y=fry;W.scene.add(m);signs.push({m,neon});
      if(neon)neonP.push(D.x+D.nx*.5,3.7,D.z+D.nz*.5);
    }
    if(b.district==='oldtown'&&!house&&b.h>=10&&r.chance(.6)){   // fire escape on the back wall
      for(const y of [4,7.5]){onFace(b,0,-(dep+.6),y,2.8,.08,1.1,0x2a2c30);onFace(b,0,-(dep+1.13),y+.45,2.8,.06,.05,0x2a2c30);onFace(b,-1.37,-(dep+.6),y+.25,.05,.5,1.1,0x2a2c30);onFace(b,1.37,-(dep+.6),y+.25,.05,.5,1.1,0x2a2c30);}
      esc.push([D.x-D.nx*(dep+.6),5.75,D.z-D.nz*(dep+.6),D.nx?0:PI/2,.6,.08,4.3,.95,0x2a2c30]);esc.push([D.x-D.nx*(dep+.6),2,D.z-D.nz*(dep+.6),D.nx?0:PI/2,.5,.06,4.4,-1.15,0x2a2c30]);
    }
    if(b.kind==='aband'||b.kind==='vacant'){for(const ta of [-3,3])if(Math.abs(ta)<fw/2-1)for(const y of [1.2,1.65,2.1])onFace(b,ta,.07,y,1.7,.24,.06,0x7a6a4a);
      if(b.kind==='aband'){const ta=-Math.min(fw/2-2.5,7);graf[b.bi%3].push([D.x-D.nz*ta+D.nx*.08,1.4,D.z+D.nx*ta+D.nz*.08,fry]);}}
    if(b.cls==='ware'&&fw>14)onFace(b,5.5,.07,1.75,4,3.5,.1,0x7a7f84);
    if(!house&&r.chance(.3)){onFace(b,fw/2+.7,-dep*.6,.5,1,1,1,0x9a7a4a);onFace(b,fw/2+.7,-dep*.6,1.35,.7,.7,.7,0x8a6a3a);onFace(b,fw/2+.06,-dep*.3,1.05,1,2.1,.1,0x2a2622);}
    if(!house&&b.kind!=='aband'&&fw>12&&r.chance(.4))posters.push([D.x-D.nz*4.6+D.nx*.07,1.6,D.z+D.nx*4.6+D.nz*.07,fry,1,1,1,0,[0xd8a040,0xc85a4a,0x4a8ac8,0xe8e0d0,0x6aa86a][r.int(0,4)]]);
    if((b.cls==='mid'||b.cls==='tower')&&b.kind!=='svc'&&r.chance(.035)){   // a building under scaffolding
      const H=Math.min(b.h,13);for(let ta=-fw/2;ta<=fw/2+.1;ta+=3){onFace(b,ta,1.4,H/2,.1,H,.1,0x8a8f96);onFace(b,ta,.15,H/2,.1,H,.1,0x8a8f96);}
      for(let y=2.7;y<H;y+=2.6)onFace(b,0,.78,y,fw,.08,1.35,0x9a7a4a);onFace(b,-fw/2+1.5,1.5,1.3,1.6,1,.06,0xe8c020);
    }
  }
  for(const d of c.docks)T(d.x,.5,d.z,d.w,1,d.d,0x77756f);
  // kerbs round every block
  for(let bz=0;bz<16;bz++)for(let bx=0;bx<16;bx++){if(districtAt(bx,bz)==='river'||districtAt(bx,bz)==='wild'||SC==='desert'||SC==='rural')continue;const cx=(bx-8)*125+62.5,cz=(bz-8)*125+62.5;
    T(cx,.07,cz-54.65,109.6,.14,.3,0x8f8d86);T(cx,.07,cz+54.65,109.6,.14,.3,0x8f8d86);T(cx-54.65,.07,cz,.3,.14,109.6,0x8f8d86);T(cx+54.65,.07,cz,.3,.14,109.6,0x8f8d86);}
  // benches get backs (and armrests where they are meant to stop you lying down); bins get lids
  for(const b of c.benches){if(b.horiz){T(b.x,.75,b.z+.27,1.9,.5,.08,0x5a4530);if(b.hostile)for(const o of [-.5,0,.5])T(b.x+o,.6,b.z,.06,.2,.5,0x3a3d42);}else{T(b.x+.27,.75,b.z,.08,.5,1.9,0x5a4530);if(b.hostile)for(const o of [-.5,0,.5])T(b.x,.6,b.z+o,.5,.2,.06,0x3a3d42);}}
  for(const b of c.bins)T(b.x,.93,b.z,.66,.07,.66,0x25332c);
  // traffic lights at every crossing
  const nsL=[],ewL=[],RR=new RNG(hash3(c.seed,77,5));
  for(let gx=1;gx<16;gx++)for(let gz=1;gz<16;gz++){if(!c.nodeOn(gx,gz)||(SC&&SC!=='sprawl'))continue;const X=(gx-8)*125+5.4,Z=(gz-8)*125+5.4;T(X,2.2,Z,.12,4.4,.12,0x26282b);T(X,4.3,Z,.32,.95,.32,0x1a1c1e);
    nsL.push([X,4.3,Z+.18,0,.2,.2,.05],[X,4.3,Z-.18,0,.2,.2,.05]);ewL.push([X+.18,4.3,Z,0,.05,.2,.2],[X-.18,4.3,Z,0,.05,.2,.2]);}
  // manholes, grates, puddles
  const holes=[],grates=[],pud=[];W.grates=[];
  for(let g=0;g<=16;g++){const L=(g-8)*125;for(let k=0;k<16;k++){const s=(k-8)*125+RR.range(25,100);
    {const hx=L+RR.range(-2.5,2.5),hz=L+RR.range(-2.5,2.5);if(c.segOn(true,g,s))holes.push([hx,.05,s,0,1,1,1]);if(c.segOn(false,g,s))holes.push([s,.05,hz,0,1,1,1]);}
    for(let q=0;q<2;q++){const t=(k-8)*125+RR.range(12,113),sd=RR.chance(.5)?4.6:-4.6;const pa=RR.range(.8,1.8),pb=RR.range(1.2,2.6),pc=RR.range(1.2,2.6),pd=RR.range(.8,1.8);if(c.segOn(true,g,t))pud.push([L+sd,.055,t,0,pa,1,pb]);if(c.segOn(false,g,t))pud.push([t,.055,L+sd,0,pc,1,pd]);}
    if(RR.chance(.4)&&k!==c.band){const gx=L+6.3,gz=(k-8)*125+RR.range(15,110);if(c.segOn(true,g,gz)){grates.push([gx,.052,gz,0,1,1,1]);W.grates.push({x:gx,z:gz});}}}}
  // riverside railing, reeds, park grass and flowers
  const tufts=[];
  if(c.band!==null)for(let x=-996;x<996;x+=4){if(c.bridges.some(b=>Math.abs(x+2-b)<11))continue;T(x,.55,c.river.z0-.9,.1,1.1,.1,0x3a3f44);T(x+2,1.05,c.river.z0-.9,4,.06,.06,0x3a3f44);T(x+2,.6,c.river.z0-.9,4,.05,.05,0x3a3f44);
    if(c.map.barrier.water){if(RR.chance(.5))T(x+RR.range(0,4),.55,c.river.z0-.3,.05,1.1,.05,0x6a7a3a);if(RR.chance(.5))T(x+RR.range(0,4),.45,c.river.z0-.2,.05,.9,.05,0x7a8a4a);}}
  for(let bx=0;bx<16;bx++)for(let pz=0;pz<16;pz++){if(districtAt(bx,pz)!=='park')continue;const cx=(bx-8)*125+62.5,cz=(pz-8)*125+62.5;for(let i=0;i<36;i++)tufts.push([cx+RR.range(-52,52),.2,cz+RR.range(-52,50),RR.next()*6,1,RR.range(.7,1.5),1,0,RR.chance(.5)?0x4f7a3a:0x5f8a44]);
    for(let i=0;i<12;i++){const fx=cx+RR.range(-50,50),fz=cz+RR.range(-50,48),fc=[0xe8c040,0xd84a6a,0xf0f0f0,0x8a6ad8][RR.int(0,3)];for(let k=0;k<4;k++)T(fx+RR.range(-.6,.6),.22,fz+RR.range(-.6,.6),.13,.13,.13,fc);}}
  // chalk drawings on the pavement
  const chalk=[[],[],[]];for(let i=0;i<24;i++){const gx=RR.int(1,15),gz=RR.int(2,10),cz2=(gz-8)*125+RR.range(15,110),cr=RR.next()*6;if(c.segOn(true,gx,cz2)&&gz!==c.band)chalk[i%3].push([(gx-8)*125+6.4,.062,cz2,cr]);}

  // ---- build the meshes ----
  W.batch(UB,std({color:0xffffff,roughness:.9}),trim,false);
  const roofMat=std({color:0xffffff,roughness:.95,flatShading:true,emissive:0xffffff,emissiveIntensity:0});const roofGeo=new THREE.ConeGeometry(.5,1,4);roofGeo.rotateY(PI/4);W.batch(roofGeo,roofMat,roofs,true);
  W.batch(new THREE.CylinderGeometry(1.4,1.4,2.4,10),std({color:0xffffff,roughness:.85}),tanks,true);
  W.batch(UB,std({color:0xffffff,roughness:.5}),esc,false);
  const capMat=std({color:0xf4f6f8,roughness:1,transparent:true,opacity:0,depthWrite:false});for(const p of c.parked)caps.push([p.x,p.van?2.12:1.52,p.z,p.ry,1.5,.1,p.van?3.8:2.1]);const capM=W.batch(UB,capMat,caps,false);capM.visible=false;
  const glassMat=std({color:0x1c2a34,roughness:.08,metalness:.5,emissive:0xffe2b0,emissiveIntensity:0});W.batch(UB,glassMat,glass,false);
  const aoTex=ctex(64,64,(g,w,h)=>{g.clearRect(0,0,w,h);const gr=g.createRadialGradient(32,32,18,32,32,32);gr.addColorStop(0,'rgba(0,0,0,.55)');gr.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=gr;g.fillRect(0,0,w,h);g.fillStyle='rgba(0,0,0,.55)';g.fillRect(14,14,36,36);});
  const flat=(w,d)=>{const p=new THREE.PlaneGeometry(w,d);p.rotateX(-PI/2);return p;},dec=o=>basic(Object.assign({transparent:true,depthWrite:false},o));
  const aoM=W.batch(flat(1,1),dec({map:aoTex,opacity:.9}),ao,false);aoM.receiveShadow=false;aoM.renderOrder=1;   // soft dark halo where each building meets the ground
  const posterTex=ctex(64,96,(g,w,h)=>{g.fillStyle='#fff';g.fillRect(0,0,w,h);g.fillStyle='rgba(0,0,0,.75)';g.fillRect(8,10,48,14);g.fillStyle='rgba(0,0,0,.4)';for(let y=34;y<84;y+=9)g.fillRect(8,y,48-(y%18?10:0),4);g.strokeStyle='rgba(0,0,0,.5)';g.strokeRect(2,2,w-4,h-4);});
  W.batch(new THREE.PlaneGeometry(.9,1.25),std({map:posterTex,roughness:.9}),posters,false);
  const tvGeo=new THREE.PlaneGeometry(1.1,.75),tvMA=basic({color:0x000000}),tvMB=basic({color:0x000000});W.batch(tvGeo,tvMA,tvA,false);W.batch(tvGeo,tvMB,tvB,false);
  const grafT=[0,1,2].map(k=>ctex(192,96,(g,w,h)=>{g.clearRect(0,0,w,h);const r=new RNG(k*91+7),cs=['#3fb4d8','#e04a7a','#f0c030','#6ad06a','#f0f0f0'];g.lineCap='round';
    for(let i=0;i<5;i++){g.strokeStyle=cs[r.int(0,4)];g.lineWidth=r.range(5,11);g.beginPath();g.moveTo(r.range(10,60),r.range(20,80));g.bezierCurveTo(r.range(40,120),r.range(0,96),r.range(60,160),r.range(0,96),r.range(120,185),r.range(20,80));g.stroke();}
    g.fillStyle=cs[r.int(0,4)];g.font='bold 30px Georgia,serif';g.fillText(['SAFE','NO DOGS','WE LIVE HERE'][k],14,60,164);}));
  graf.forEach((L,k)=>W.batch(new THREE.PlaneGeometry(4,2),std({map:grafT[k],transparent:true,roughness:1}),L,false));
  const nsMat=basic({color:0x30d060}),ewMat=basic({color:0xd03030});W.batch(UB,nsMat,nsL,false);W.batch(UB,ewMat,ewL,false);
  const disc=new THREE.CircleGeometry(.45,12);disc.rotateX(-PI/2);W.batch(disc,std({color:0x2a2b2e,roughness:.6,metalness:.4}),holes,false);
  const grTex=ctex(32,32,(g,w,h)=>{g.fillStyle='#2a2b2e';g.fillRect(0,0,w,h);g.fillStyle='#0a0a0c';for(let x=3;x<w;x+=6)g.fillRect(x,3,3,h-6);});W.batch(flat(.9,.9),std({map:grTex,roughness:.7}),grates,false);
  const pudGeo=new THREE.CircleGeometry(1,12);pudGeo.rotateX(-PI/2);const pudMat=std({color:0x1a2228,roughness:.04,metalness:.6,transparent:true,opacity:0,depthWrite:false});const pudM=W.batch(pudGeo,pudMat,pud,false);pudM.visible=false;pudM.renderOrder=1;
  W.batch(new THREE.ConeGeometry(.28,.5,5),std({color:0xffffff,roughness:1,flatShading:true}),tufts,false);
  const chT=[0,1,2].map(k=>ctex(96,96,(g,w,h)=>{g.clearRect(0,0,w,h);g.lineWidth=3;g.lineCap='round';g.strokeStyle=['#f0e8a0','#f0b0c8','#a8d8f0'][k];
    if(k===0){for(let i=0;i<5;i++){g.strokeRect(34,6+i*17,28,17);}g.strokeRect(6,40,28,17);g.strokeRect(62,40,28,17);}
    else if(k===1){g.beginPath();g.arc(48,48,20,0,7);g.stroke();for(let a=0;a<8;a++){g.beginPath();g.moveTo(48+Math.cos(a*.785)*26,48+Math.sin(a*.785)*26);g.lineTo(48+Math.cos(a*.785)*40,48+Math.sin(a*.785)*40);g.stroke();}}
    else{g.beginPath();g.moveTo(48,80);g.bezierCurveTo(0,40,30,8,48,34);g.bezierCurveTo(66,8,96,40,48,80);g.stroke();}}));
  chalk.forEach((L,k)=>{const m=W.batch(flat(1.7,1.7),dec({map:chT[k],opacity:.8}),L,false);m.receiveShadow=false;m.renderOrder=1;});
  // parked cars, some of them vans
  const col=new THREE.Color(),PC=[0x7a2f2a,0x2f3f5a,0xb8b8b4,0x2a2c30,0x6a7a6a,0x8a8f96,0x4a2a3a,0x2a5a4a,0xc8b458,0xe8e4d8],pk=c.parked,n=Math.max(1,pk.length);
  const pb=W.inst(W.carGeo.bg,std({color:0xffffff,roughness:.45,metalness:.2}),n,true),pc=W.inst(W.carGeo.cg,std({color:0x1c2228,roughness:.15,metalness:.4}),n,false),wl=new THREE.CylinderGeometry(.33,.33,.2,6);wl.rotateZ(PI/2);const pw=W.inst(wl,std({color:0x18181a,roughness:.9}),n*4,false);
  pk.forEach((p,i)=>{W.put(pb,i,p.x,0,p.z,p.ry,p.van?1.05:1,p.van?1.75:1,p.van?1.12:1);W.put(pc,i,p.x,0,p.z,p.ry,p.van?0:1,p.van?0:1,p.van?0:1);col.setHex(PC[Math.floor(p.c*PC.length)%PC.length]);pb.setColorAt(i,col);
    const fx=Math.sin(p.ry),fz=Math.cos(p.ry);for(let k=0;k<4;k++){const a=(k<2?1:-1)*1.3,s=(k%2?1:-1)*.86;W.put(pw,i*4+k,p.x+fx*a+fz*s,.33,p.z+fz*a-fx*s,p.ry);}});
  if(!pk.length){W.put(pb,0,0,-50,0,0,0,0,0);W.put(pc,0,0,-50,0,0,0,0,0);}
  pb.instanceMatrix.needsUpdate=pc.instanceMatrix.needsUpdate=pw.instanceMatrix.needsUpdate=true;if(pb.instanceColor)pb.instanceColor.needsUpdate=true;

  // ---- lamps: glow, light cones in fog, a few broken or flickering ----
  const L=c.lights,gp=[],cones=[],flick=[];
  L.forEach((l,i)=>{const r=RR.next();if(r<.06){W.put(W.lampPool,i,0,-50,0,0,0,0,0);return;}if(r<.1){W.put(W.lampPool,i,0,-50,0,0,0,0,0);flick.push([l.x,.075,l.z,0,1,1,1]);return;}gp.push(l.x,5.5,l.z);cones.push([l.x,2.75,l.z,0,1,1,1]);});
  W.lampPool.instanceMatrix.needsUpdate=true;
  const pts=(arr,size,colr)=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(arr.length?arr:[0,-99,0]),3));const m=new THREE.PointsMaterial({map:W.glowTex,color:colr,size,transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false,sizeAttenuation:true});const p=new THREE.Points(g,m);p.frustumCulled=false;W.scene.add(p);return m;};
  const glowM=pts(gp,5,0xffb060),neonM=pts(neonP,7,0xff70a0);
  const coneMat=basic({color:0xffb868,transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide,fog:false});const coneM=W.batch(new THREE.ConeGeometry(2.8,5.4,10,1,true),coneMat,cones,false);coneM.receiveShadow=false;coneM.renderOrder=3;
  const fpg=new THREE.PlaneGeometry(15,15);fpg.rotateX(-PI/2);const flickMat=basic({map:W.glowTex,color:0xffa850,transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false});const flM=W.batch(fpg,flickMat,flick,false);flM.receiveShadow=false;flM.renderOrder=2;

  // ---- sky extras: drifting clouds with shadows, more stars, moon phases ----
  const cloudT=ctex(256,256,(g,w,h)=>{g.clearRect(0,0,w,h);const r=new RNG(12);for(let i=0;i<46;i++){const x=r.next()*w,y=r.next()*h,rad=r.range(14,44),gr=g.createRadialGradient(x,y,0,x,y,rad);gr.addColorStop(0,'rgba(255,255,255,.55)');gr.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=gr;for(const ox of [-w,0,w])for(const oy of [-h,0,h])g.fillRect(x+ox-rad,y+oy-rad,rad*2,rad*2);}},true);
  const shadT=cloudT.clone();shadT.needsUpdate=true;cloudT.repeat.set(3,3);shadT.repeat.set(2.2,2.2);
  const cloudMat=basic({map:cloudT,transparent:true,opacity:0,depthWrite:false,fog:false,side:THREE.DoubleSide}),cloud=new THREE.Mesh(new THREE.PlaneGeometry(7000,7000),cloudMat);cloud.rotation.x=PI/2;cloud.position.y=520;cloud.frustumCulled=false;cloud.renderOrder=-5;W.scene.add(cloud);
  const shadMat=basic({map:shadT,color:0x000000,transparent:true,opacity:0,depthWrite:false}),shad=new THREE.Mesh(flat(2200,2200),shadMat);shad.position.y=.1;shad.renderOrder=2;W.scene.add(shad);
  const sp=new Float32Array(1300*3),sr=new RNG(23);for(let i=0;i<1300;i++){const a=sr.next()*PI*2,e=Math.asin(sr.next());sp[i*3]=Math.cos(a)*Math.cos(e)*1440;sp[i*3+1]=Math.sin(e)*1440+20;sp[i*3+2]=Math.sin(a)*Math.cos(e)*1440;}
  const sg=new THREE.BufferGeometry();sg.setAttribute('position',new THREE.BufferAttribute(sp,3));const starM=new THREE.PointsMaterial({color:0xdfe8ff,size:1,sizeAttenuation:false,transparent:true,opacity:0,fog:false,depthWrite:false}),stars=new THREE.Points(sg,starM);stars.frustumCulled=false;W.scene.add(stars);
  const moonShade=new THREE.Mesh(new THREE.SphereGeometry(25,12,8),basic({color:0x05070f,fog:false}));moonShade.frustumCulled=false;W.scene.add(moonShade);
  // street-name signs at the four nearest corners
  const nameT=[],namePosts=[];for(let k=0;k<4;k++){const g=new THREE.Group(),pole=new THREE.Mesh(UB,std({color:0x33363a}));pole.scale.set(.09,3.1,.09);pole.position.y=1.55;g.add(pole);const pair=[];
    for(let q=0;q<2;q++){const cv=document.createElement('canvas');cv.width=256;cv.height=40;const tx=new THREE.CanvasTexture(cv);tx.colorSpace=THREE.SRGBColorSpace;const mt=std({map:tx,roughness:.6,emissive:0xffffff,emissiveMap:tx,emissiveIntensity:.15});
      for(const flip of [0,PI]){const pl=new THREE.Mesh(new THREE.PlaneGeometry(1.7,.27),mt);pl.position.y=3-q*.3;pl.rotation.y=(q?0:PI/2)+flip;g.add(pl);}pair.push({cv,tx});}
    nameT.push(pair);namePosts.push(g);g.visible=false;W.scene.add(g);}
  let nameKey='',nameTm=0,tt=0,bolt=0,awnOn=false;const tmpV=new THREE.Vector3(),tmpC=new THREE.Color(),UP=new THREE.Vector3(0,1,0);
  const drawName=(o,text)=>{const g=o.cv.getContext('2d');g.fillStyle='#1f5a3a';g.fillRect(0,0,256,40);g.strokeStyle='#e8f0e8';g.lineWidth=2;g.strokeRect(2,2,252,36);g.fillStyle='#f4f8f4';g.font='bold 22px system-ui,sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(text,128,21,240);o.tx.needsUpdate=true;};

  return {update(dt,env,cam,focus){
    tt+=dt;const night=W.nightF,day=W.dayF,cur=W.cur,hr=env.hour,w=env.weather;
    // traffic lights
    const cy=tt>=0?W.t%24:0;nsMat.color.setHex(cy<10?0x30d060:cy<12?0xe0a020:0xd03030);ewMat.color.setHex(cy>=12&&cy<22?0x30d060:cy>=22?0xe0a020:0xd03030);
    // lamps, signs, shop windows, televisions
    glowM.opacity=night*.85;neonM.opacity=night*(.7+.15*Math.sin(tt*9));coneMat.opacity=night*clamp(.035+cur.fog*9,0,.3);flickMat.opacity=night*.5*(Math.sin(tt*31)+Math.sin(tt*7.3)>.2?1:.15);
    for(const s of signs)s.m.material.emissiveIntensity=s.neon?night*(1.5+.25*Math.sin(tt*7+s.m.position.x)):night*.3;
    glassMat.emissiveIntensity=night*(hr>=23||hr<5?.08:.75);
    const va=night*(hr>=1&&hr<6?.2:1)*(.5+.5*Math.abs(Math.sin(tt*3.1)+Math.sin(tt*7.7))/2),vb=night*(hr>=0&&hr<6?.1:1)*(.5+.5*Math.abs(Math.sin(tt*2.3+1)+Math.sin(tt*9.1))/2);tvMA.color.setRGB(.3*va,.5*va,.95*va);tvMB.color.setRGB(.45*vb,.5*vb,.8*vb);
    // glass towers pick up the sky; wet streets shine under the lamps
    W.winMats[0]&&W.towerMat&&W.towerMat.color.copy(W.cTop).lerp(tmpC.setScalar(1),.55);
    W.poolMat.opacity=night*(.5+.3*cur.wet);W.roadMat.metalness=W.xMat.metalness=cur.wet*.35;
    pudM.visible=cur.wet>.03;pudMat.opacity=cur.wet*.85;
    // snow settles on roofs, ledges and parked cars
    capM.visible=W.snow>.02;capMat.opacity=W.snow*.95;roofMat.emissiveIntensity=W.snow*.55;
    // clouds drift and drag shadows over the ground
    cloudT.offset.x+=dt*.004;cloudT.offset.y+=dt*.0015;shadT.offset.x+=dt*.003;shadT.offset.y+=dt*.0011;
    cloud.position.x=cam.position.x;cloud.position.z=cam.position.z;cloudMat.opacity=clamp(.15+cur.cloud*.75,0,.9);cloudMat.color.setScalar(.12+.88*day);
    shadMat.opacity=day*.2*clamp(1-Math.abs(cur.cloud-.4)*2,0,1);
    // stars and the moon's phase
    stars.position.copy(cam.position);starM.opacity=W.stars.material.opacity*.8;
    const ph=(((env.day||3)%8)/8)*2-1;tmpV.copy(W.dir).cross(UP).normalize();moonShade.position.copy(cam.position).addScaledVector(W.dir,-1365).addScaledVector(tmpV,ph*58);moonShade.visible=W.moonMesh.visible&&Math.abs(ph)<.95;moonShade.material.color.copy(W.cTop);
    // warmer horizon at sunrise and sunset
    const dusk=clamp(1-Math.abs(W.el)*3.2,0,1)*(1-cur.cloud);W.skyMat.uniforms.bot.value.lerp(tmpC.setHex(hr<12?0xf0a0a8:0xf08a50),dusk*.35);W.sunMesh.material.color.setHex(0xfff2cc).lerp(tmpC.setHex(0xff9a50),dusk);
    // lightning in heavy rain
    if(w==='heavyrain'&&bolt<=0&&Math.random()<dt*.07){bolt=.35;W.thunder=true;}
    if(bolt>0){bolt-=dt;W.hemi.intensity+=4*Math.max(0,bolt)*(Math.sin(bolt*60)>0?1:.3);}
    // awnings flap in the wind
    const windy=w==='wind'||w==='heavyrain';if(windy||awnOn){awnOn=windy;W.awnShops.forEach((b,i)=>{const D=b.door;W.put2(W.awn,i,D.x+D.nx*.55,3.05,D.z+D.nz*.55,D.nz?PI/2:0,0,1,1,1);if(windy){W.dm.rotation.set(0,D.nz?PI/2:0,.1*Math.sin(tt*4+i));W.dm.updateMatrix();W.awn.setMatrixAt(i,W.dm.matrix);}});W.awn.instanceMatrix.needsUpdate=true;}
    // street names on the four nearest corners
    nameTm-=dt;if(nameTm<=0){nameTm=.5;const gx=Math.floor(focus.x/125),gz=Math.floor(focus.z/125),key=gx+','+gz;if(key!==nameKey){nameKey=key;let k=0;
      for(const [a,b] of [[0,0],[1,0],[0,1],[1,1]]){const ix=gx+a+8,iz=gz+b+8,P=namePosts[k];if(ix<0||iz<0||ix>16||iz>16){P.visible=false;k++;continue;}P.visible=true;P.position.set((gx+a)*125-5.4,0,(gz+b)*125-5.4);drawName(nameT[k][0],c.names.v[ix]);drawName(nameT[k][1],c.names.h[iz]);k++;}}}
  }};
}
