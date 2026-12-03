/** Builds and animates the 3D city: ground, buildings, props, sky, weather, crowd, traffic, named people. */
import * as THREE from 'three';
import {RNG,clamp,lerp,clampi} from './core.js';
import {SERVICES,NPCS,DISTRICTS} from './data.js';
import {districtAt} from './citygen.js';
import {buildTerrain} from './terrain.js';
import {makeFigure} from './figures.js';
import {buildDetail} from './citydetail.js';
import {Life} from './life.js';

function canvasTex(w,h,draw,srgb=true){
  const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);
  const t=new THREE.CanvasTexture(c);if(srgb)t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=4;return t;
}
/** Wall material drawn on a canvas: brick courses for low and mid-rise, steel panels for towers, with stains. */
function wallPattern(g,w,h,cls,r){
  if(cls==='tower'){g.fillStyle='rgba(0,0,0,.14)';for(let x=0;x<w;x+=64){g.fillRect(x,0,3,h);g.fillRect(x+7,0,1,h);}for(let y=0;y<h;y+=64)g.fillRect(0,y+6,w,3);g.fillStyle='rgba(255,255,255,.06)';for(let x=0;x<w;x+=64)g.fillRect(x+4,0,2,h);}
  else{g.fillStyle='rgba(0,0,0,.13)';for(let y=0;y<h;y+=8){g.fillRect(0,y,w,1.5);for(let x=(y%16?8:0);x<w;x+=16)g.fillRect(x,y,1.5,8);}
    for(let i=0;i<260;i++){g.fillStyle='rgba('+(r.next()<.5?'120,60,30':'0,0,0')+','+(r.next()*.07)+')';g.fillRect(Math.floor(r.next()*16)*16+(Math.floor(r.next()*2)*8),Math.floor(r.next()*32)*8,14,6.5);}}
  for(let i=0;i<10;i++){const x=r.next()*w,gr=g.createLinearGradient(0,0,0,h*.5);gr.addColorStop(0,'rgba(40,35,25,.16)');gr.addColorStop(1,'rgba(40,35,25,0)');g.fillStyle=gr;g.fillRect(x,r.next()*h*.5,3+r.next()*7,h*.5);}
}
/** Grey height map to go with a facade: mortar lines and window recesses sit lower, sills stand proud. */
function facadeBump(cls){
  const t=canvasTex(256,256,(g,w,h)=>{g.fillStyle='#909090';g.fillRect(0,0,w,h);
    if(cls==='tower'){g.fillStyle='#505050';for(let x=0;x<w;x+=64)g.fillRect(x,0,4,h);for(let y=0;y<h;y+=64)g.fillRect(0,y+6,w,3);}
    else{g.fillStyle='#585858';for(let y=0;y<h;y+=8){g.fillRect(0,y,w,1.5);for(let x=(y%16?8:0);x<w;x+=16)g.fillRect(x,y,1.5,8);}}
    for(let y=0;y<4;y++)for(let x=0;x<4;x++){g.fillStyle='#303030';g.fillRect(x*64+13,y*64+14,38,32);g.fillStyle='#d8d8d8';g.fillRect(x*64+11,y*64+46,42,3);}},false);
  return t;
}
function facadeTex(seed,lit,cls){
  return canvasTex(256,256,(g,w,h)=>{
    const r=new RNG(seed+(lit?999:0));g.fillStyle=lit?'#000':'#cfcac0';g.fillRect(0,0,w,h);
    if(!lit){wallPattern(g,w,h,cls,new RNG(seed+5));for(let i=0;i<300;i++){g.fillStyle='rgba(0,0,0,'+(r.next()*.05)+')';g.fillRect(r.next()*w,r.next()*h,r.next()*40,2);}}
    for(let y=0;y<4;y++)for(let x=0;x<4;x++){const on=r.next()<.42;g.fillStyle=lit?(on?(r.next()<.15?'#7f9fc8':'#e2b062'):'#000'):'#353e49';g.fillRect(x*64+13,y*64+14,38,32);if(!lit){g.fillStyle='#8a867e';g.fillRect(x*64+11,y*64+46,42,3);}}
  });
}
function houseTex(lit){
  return canvasTex(256,128,(g,w,h)=>{
    g.fillStyle=lit?'#000':'#d6d1c6';g.fillRect(0,0,w,h);
    if(!lit){g.fillStyle='rgba(0,0,0,.07)';for(let y=0;y<h;y+=9)g.fillRect(0,y,w,1);g.fillStyle='#5a4a3a';g.fillRect(112,56,32,72);}
    g.fillStyle=lit?'#e2b062':'#39424d';g.fillRect(34,40,48,40);if(!lit)g.fillRect(174,40,48,40);
  });
}
function wareTex(lit){
  return canvasTex(256,128,(g,w,h)=>{
    g.fillStyle=lit?'#000':'#c4c0b8';g.fillRect(0,0,w,h);
    if(!lit){g.fillStyle='rgba(0,0,0,.08)';for(let x=0;x<w;x+=8)g.fillRect(x,0,2,h);g.fillStyle='#5c5f63';g.fillRect(96,52,64,76);g.fillStyle='rgba(120,60,30,.18)';for(let i=0;i<8;i++)g.fillRect(i*37%w,0,5,30+i*9);}
    g.fillStyle=lit?'#d9b46a':'#39424d';g.fillRect(200,24,30,18);
  });
}
/** Which map's building kit to draw: city, port, desert, mountain, rural or sprawl. Set when a world is built. */
let STYLE='city';
/** Walls and windows for the maps that are not the river city. One texture covers the full height: two storeys for low buildings, three for mid-rise, four bays wide. */
function styledFacade(seed,lit,cls){
  const S=STYLE,rows=cls==='mid'?3:2;
  return canvasTex(256,256,(g,w,h)=>{
    const r=new RNG(seed+(lit?999:0)),q=new RNG(seed+5),rh=h/rows;
    if(lit){g.fillStyle='#000';g.fillRect(0,0,w,h);}
    else if(S==='port'){g.fillStyle='#ebe8e0';g.fillRect(0,0,w,h);for(let y=0;y<h;y+=9){g.fillStyle='rgba(0,0,0,.17)';g.fillRect(0,y,w,1.6);g.fillStyle='rgba(255,255,255,.3)';g.fillRect(0,y+1.6,w,1.2);}
      g.fillStyle='#f6f4ee';g.fillRect(0,0,6,h);g.fillRect(w-6,0,6,h);g.fillRect(0,0,w,7);for(let i=0;i<14;i++){const x=q.next()*w,gr=g.createLinearGradient(0,0,0,h*.6);gr.addColorStop(0,'rgba(70,80,80,.14)');gr.addColorStop(1,'rgba(70,80,80,0)');g.fillStyle=gr;g.fillRect(x,q.next()*h*.4,2+q.next()*5,h*.6);}
      g.fillStyle='rgba(60,70,60,.2)';g.fillRect(0,h-10,w,10);}
    else if(S==='desert'){g.fillStyle='#efe0c8';g.fillRect(0,0,w,h);for(let i=0;i<46;i++){const x=q.next()*w,y=q.next()*h,gr=g.createRadialGradient(x,y,0,x,y,18+q.next()*26);gr.addColorStop(0,'rgba(150,100,60,.09)');gr.addColorStop(1,'rgba(150,100,60,0)');g.fillStyle=gr;g.fillRect(x-44,y-44,88,88);}
      g.fillStyle='rgba(120,70,40,.2)';g.fillRect(0,h-16,w,16);g.fillStyle='rgba(255,255,255,.18)';g.fillRect(0,0,w,5);
      for(let x=16;x<w;x+=32){g.fillStyle='#5a3a22';g.fillRect(x-4,12,8,8);g.fillStyle='rgba(60,35,20,.22)';g.fillRect(x-3,20,6,16);}}
    else if(S==='mountain'){g.fillStyle='#74512f';g.fillRect(0,0,w,h);for(let x=0;x<w;x+=11){g.fillStyle='rgba(0,0,0,.28)';g.fillRect(x,0,1.6,h);g.fillStyle='rgba(255,220,170,'+(q.next()*.1)+')';g.fillRect(x+2,0,8,h);}
      g.fillStyle='#ece8e0';g.fillRect(0,h-rh,w,rh);g.fillStyle='#8a8d92';g.fillRect(0,h-24,w,24);g.strokeStyle='rgba(40,42,46,.6)';g.lineWidth=1.5;for(let x=0;x<w;x+=26+q.next()*14){g.strokeRect(x,h-24,30,12);g.strokeRect(x+12,h-12,30,12);}
      for(let k=1;k<rows;k++){const y=h-rh*k;g.fillStyle='#3d2a1a';g.fillRect(0,y-22,w,4);g.fillRect(0,y-3,w,5);for(let x=2;x<w;x+=8)g.fillRect(x,y-20,3,18);}
      g.fillStyle='rgba(255,255,255,.75)';g.fillRect(0,0,w,6);}
    else if(S==='rural'&&cls==='mid'){g.fillStyle='#a9583f';g.fillRect(0,0,w,h);for(let y=0;y<h;y+=8){g.fillStyle='rgba(235,220,200,.45)';g.fillRect(0,y,w,1.4);for(let x=(y%16?8:0);x<w;x+=16)g.fillRect(x,y,1.4,8);}
      for(let i=0;i<220;i++){g.fillStyle='rgba('+(q.next()<.5?'60,20,10':'230,170,130')+','+(q.next()*.16)+')';g.fillRect(Math.floor(q.next()*16)*16+(Math.floor(q.next()*2)*8),Math.floor(q.next()*32)*8,14,6.5);}
      g.fillStyle='#d8cdb8';for(let y=0;y<h;y+=24){g.fillRect(0,y,12,11);g.fillRect(w-12,y+12,12,11);}}
    else if(S==='rural'){g.fillStyle='#f1e8d4';g.fillRect(0,0,w,h);g.fillStyle='#3d2e22';for(let k=0;k<=rows;k++)g.fillRect(0,Math.min(h-7,Math.max(0,h-rh*k-3)),w,7);for(let x=0;x<=w;x+=64)g.fillRect(Math.min(w-6,x-3<0?0:x-3),0,6,h);
      g.strokeStyle='#3d2e22';g.lineWidth=5;for(let k=0;k<rows;k++)for(let b=0;b<4;b++)if(q.next()<.45){const y0=h-rh*(k+1),x0=b*64;g.beginPath();if(q.next()<.5){g.moveTo(x0,y0+rh);g.lineTo(x0+20,y0);}else{g.moveTo(x0+64,y0+rh);g.lineTo(x0+44,y0);}g.stroke();}
      g.fillStyle='rgba(120,100,60,.12)';g.fillRect(0,h-12,w,12);}
    else{g.fillStyle='#e2dacb';g.fillRect(0,0,w,h);for(let i=0;i<500;i++){g.fillStyle='rgba(0,0,0,'+(q.next()*.035)+')';g.fillRect(q.next()*w,q.next()*h,2,2);}g.fillStyle='rgba(0,0,0,.1)';for(let x=0;x<w;x+=64)g.fillRect(x,0,1.5,h);
      g.fillStyle=cls==='mid'?'#2a5fa8':'#c8352b';g.fillRect(0,0,w,44);g.fillStyle='#f4f2ec';g.fillRect(0,44,w,4);g.fillRect(0,0,w,3);g.fillStyle='rgba(255,255,255,.9)';for(let x=24;x<w;x+=128)g.fillRect(x,14,80,16);
      g.fillStyle='#8a867e';g.fillRect(0,h-6,w,6);}
    for(let k=0;k<rows;k++)for(let b=0;b<4;b++){
      const on=r.next()<.42,warm=r.next()<.85,gl=lit?(on?(warm?'#e2b062':'#7f9fc8'):'#000'):'#33404c',cx=b*64+32,y0=k*rh,ground=k===rows-1;
      const win=(x,y,ww,hh)=>{g.fillStyle=gl;g.fillRect(x,y,ww,hh);};
      if(S==='port'){const ww=28,hh=rh*.5,x=cx-ww/2,y=y0+rh*.24;if(!lit){g.fillStyle='#f8f6f0';g.fillRect(x-4,y-4,ww+8,hh+9);}win(x,y,ww,hh);if(!lit){g.fillStyle='#f8f6f0';g.fillRect(x,y+hh/2-1,ww,2.5);g.fillRect(cx-1,y,2,hh);}}
      else if(S==='desert'){const ww=22,hh=26,x=cx-ww/2,y=y0+rh*.34;if(!lit){g.fillStyle='rgba(90,55,30,.45)';g.fillRect(x-5,y-4,ww+10,hh+9);g.fillStyle='#6a4a2e';g.fillRect(x-7,y-9,ww+14,6);g.fillStyle='#2f9a9a';g.fillRect(x-2,y-2,ww+4,hh+4);}win(x,y,ww,hh);if(!lit){g.fillStyle='#2f9a9a';g.fillRect(cx-1,y,2,hh);}}
      else if(S==='mountain'){const ww=26,hh=rh*.4,x=cx-ww/2,y=y0+rh*.26;if(!lit){g.fillStyle=k%2?'#8a2a2a':'#2f5a3a';g.fillRect(x-11,y-2,9,hh+4);g.fillRect(x+ww+2,y-2,9,hh+4);g.fillStyle='#f4f0e6';g.fillRect(x-2,y-2,ww+4,hh+4);}win(x,y,ww,hh);if(!lit){g.fillStyle='#f4f0e6';g.fillRect(cx-1,y,2,hh);g.fillRect(x,y+hh*.45,ww,2);if(!ground){g.fillStyle='#5a3a22';g.fillRect(x-2,y+hh+3,ww+4,6);for(let i=0;i<5;i++){g.fillStyle=['#d8302a','#f0c020','#e84a8a'][i%3];g.fillRect(x+i*6,y+hh,4,4);}}}}
      else if(S==='rural'){const ww=26,hh=rh*.34,x=cx-ww/2,y=y0+rh*.3;if(!lit){g.fillStyle='#f6f2e8';g.fillRect(x-3,y-3,ww+6,hh+7);}win(x,y,ww,hh);if(!lit){g.fillStyle='#f6f2e8';g.fillRect(cx-1,y,2,hh);g.fillRect(x,y+hh/3,ww,1.6);g.fillRect(x,y+hh*2/3,ww,1.6);if(ground){g.fillStyle='#4a6a34';g.fillRect(x-2,y+hh+4,ww+4,5);}}}
      else if(ground){const y=h-rh*.72;win(b*64+3,y,58,rh*.72-8);if(!lit){g.fillStyle='#2a2e33';g.fillRect(b*64+31,y,2,rh*.72-8);g.fillRect(b*64+3,y+12,58,2);}}
      else{const y=y0+Math.max(52-y0,rh*.3);win(b*64+3,y,58,Math.min(26,rh*.4));if(!lit){g.fillStyle='#2a2e33';g.fillRect(b*64+31,y,2,Math.min(26,rh*.4));}}
    }
  });
}
function styledHouse(lit){
  const S=STYLE;return canvasTex(256,128,(g,w,h)=>{
    const gl=lit?'#e2b062':'#39424d',frame=(x,y,ww,hh,c)=>{if(!lit){g.fillStyle=c;g.fillRect(x-3,y-3,ww+6,hh+6);}};
    g.fillStyle=lit?'#000':S==='rural'?'#f1e8d4':S==='desert'?'#efe0c8':S==='mountain'?'#74512f':'#e9e6de';g.fillRect(0,0,w,h);
    if(!lit){
      if(S==='port'||S==='sprawl'){for(let y=0;y<h;y+=8){g.fillStyle='rgba(0,0,0,.15)';g.fillRect(0,y,w,1.4);g.fillStyle='rgba(255,255,255,.25)';g.fillRect(0,y+1.4,w,1);}g.fillStyle='#f6f4ee';g.fillRect(0,0,5,h);g.fillRect(w-5,0,5,h);}
      if(S==='desert'){g.fillStyle='rgba(120,70,40,.18)';g.fillRect(0,h-12,w,12);for(let x=14;x<w;x+=28){g.fillStyle='#5a3a22';g.fillRect(x-3,8,7,7);}}
      if(S==='mountain'){for(let x=0;x<w;x+=10){g.fillStyle='rgba(0,0,0,.26)';g.fillRect(x,0,1.5,h);}g.fillStyle='#ece8e0';g.fillRect(0,62,w,66);g.fillStyle='#8a8d92';g.fillRect(0,112,w,16);g.fillStyle='#3d2a1a';g.fillRect(0,56,w,6);for(let x=2;x<w;x+=8)g.fillRect(x,40,3,18);g.fillRect(0,38,w,3);}
      if(S==='rural'){g.fillStyle='#3d2e22';g.fillRect(0,0,w,6);g.fillRect(0,60,w,6);g.fillRect(0,h-5,w,5);for(const x of [0,84,168,250])g.fillRect(x,0,6,h);g.strokeStyle='#3d2e22';g.lineWidth=5;g.beginPath();g.moveTo(6,60);g.lineTo(30,6);g.moveTo(250,60);g.lineTo(226,6);g.stroke();}
      g.fillStyle=S==='port'?'#2a5a8a':S==='desert'?'#2f9a9a':S==='mountain'?'#2f5a3a':S==='rural'?'#3a5a3a':'#7a2a2a';g.fillRect(112,60,32,68);g.fillStyle='rgba(255,255,255,.5)';g.fillRect(116,64,24,3);
      if(S==='sprawl'){g.fillStyle='#f4f2ec';g.fillRect(160,66,84,62);g.fillStyle='rgba(0,0,0,.14)';for(let y=78;y<128;y+=12)g.fillRect(160,y,84,1.5);}
    }
    const wy=S==='desert'?48:40,wh=S==='desert'?28:36;
    frame(30,wy,48,wh,S==='desert'?'#2f9a9a':'#f6f2e8');g.fillStyle=gl;g.fillRect(30,wy,48,wh);
    if(!lit){g.fillStyle=S==='desert'?'#2f9a9a':'#f6f2e8';g.fillRect(53,wy,2,wh);g.fillRect(30,wy+wh/2,48,2);
      if(S==='mountain'||S==='rural'){g.fillStyle=S==='mountain'?'#8a2a2a':'#3a5a3a';g.fillRect(17,wy-2,10,wh+4);g.fillRect(81,wy-2,10,wh+4);g.fillStyle='#5a3a22';g.fillRect(28,wy+wh+3,52,6);for(let i=0;i<8;i++){g.fillStyle=['#d8302a','#f0c020','#e84a8a'][i%3];g.fillRect(30+i*6,wy+wh,4,4);}}
      if(S!=='sprawl'){frame(176,wy,48,wh,S==='desert'?'#2f9a9a':'#f6f2e8');g.fillStyle=gl;g.fillRect(176,wy,48,wh);g.fillStyle=S==='desert'?'#2f9a9a':'#f6f2e8';g.fillRect(199,wy,2,wh);g.fillRect(176,wy+wh/2,48,2);}}
  });
}
function styledWare(lit){
  const S=STYLE;return canvasTex(256,128,(g,w,h)=>{
    g.fillStyle=lit?'#000':S==='rural'?'#a8402e':S==='mountain'?'#6a4a2c':S==='port'?'#b8b4aa':S==='desert'?'#c8c0b0':'#dcd8d0';g.fillRect(0,0,w,h);
    if(!lit){
      if(S==='rural'||S==='mountain'){for(let x=0;x<w;x+=9){g.fillStyle='rgba(0,0,0,.24)';g.fillRect(x,0,1.5,h);}g.fillStyle='#f4f0e6';g.fillRect(92,48,72,4);g.fillRect(92,48,4,80);g.fillRect(160,48,4,80);g.strokeStyle='#f4f0e6';g.lineWidth=4;g.beginPath();g.moveTo(96,52);g.lineTo(160,128);g.moveTo(160,52);g.lineTo(96,128);g.stroke();}
      else if(S==='port'){g.strokeStyle='rgba(40,40,40,.4)';g.lineWidth=1.3;for(let y=0;y<h;y+=14)for(let x=(y%28?12:0);x<w;x+=26)g.strokeRect(x,y,26,14);g.fillStyle='#3a332c';g.beginPath();g.moveTo(96,128);g.lineTo(96,74);g.quadraticCurveTo(128,40,160,74);g.lineTo(160,128);g.fill();g.fillStyle='rgba(60,80,70,.25)';g.fillRect(0,h-14,w,14);}
      else if(S==='desert'){for(let x=0;x<w;x+=7){g.fillStyle='rgba(0,0,0,.1)';g.fillRect(x,0,2,h);}g.fillStyle='rgba(150,70,30,.3)';for(let i=0;i<12;i++)g.fillRect(i*23%w,0,6,20+i*8);g.fillStyle='#5c5f63';g.fillRect(96,52,64,76);}
      else{g.fillStyle='#f07a1a';g.fillRect(0,0,w,26);g.fillStyle='#f4f2ec';g.fillRect(0,26,w,3);g.fillStyle='rgba(0,0,0,.1)';for(let x=0;x<w;x+=64)g.fillRect(x,0,2,h);for(const x of [24,100,176]){g.fillStyle='#eceae4';g.fillRect(x,66,56,62);g.fillStyle='rgba(0,0,0,.16)';for(let y=76;y<128;y+=10)g.fillRect(x,y,56,1.5);g.fillStyle='#2a2e33';g.fillRect(x-3,62,62,4);}}
    }
    g.fillStyle=lit?'#d9b46a':'#39424d';g.fillRect(204,S==='sprawl'?38:24,30,16);
  });
}
/** Road surface for the other maps. cross: the square where two roads meet. The strip is 16 m wide: 3 m of pavement or verge each side. */
function styledRoad(cross){
  const S=STYLE,P={port:{road:'#5c5a54',pave:'#8c8678',edge:24},desert:{road:'#66615a',pave:'#b89868',edge:22,line:'#d0b858',side:'#e4dccc'},mountain:{road:'#494b50',pave:'#eef2f5',edge:26,line:'#c8b050'},rural:{road:'#585650',pave:'#5f8846',edge:38},sprawl:{road:'#2c2d31',pave:'#bab8b0',edge:22,line:'#e6c63c',lanes:1}}[S];
  return canvasTex(128,128,(g,w,h)=>{
    const r=new RNG(3+S.length),e=P.edge;g.fillStyle=P.road;g.fillRect(0,0,w,h);for(let i=0;i<500;i++){g.fillStyle='rgba(255,255,255,'+(r.next()*.05)+')';g.fillRect(r.next()*w,r.next()*h,2,2);}
    if(S==='port'){g.strokeStyle='rgba(20,20,20,.45)';g.lineWidth=1;for(let y=0;y<h;y+=8)for(let x=(y%16?5:0);x<w;x+=10)g.strokeRect(x,y,10,8);}
    g.fillStyle=P.pave;if(cross){for(const [x,y] of [[0,0],[w-e,0],[0,h-e],[w-e,h-e]])g.fillRect(x,y,e,e);}else{g.fillRect(0,0,e,h);g.fillRect(w-e,0,e,h);}
    if(S==='port'&&!cross){g.strokeStyle='rgba(40,40,40,.4)';for(let y=0;y<h;y+=16){g.strokeRect(0,y,e,16);g.strokeRect(w-e,y,e,16);}}
    if(S==='mountain'||S==='rural'||S==='desert'){g.fillStyle=P.pave;for(let i=0;i<70;i++){const y=r.next()*h,d=r.next()*7;if(!cross){g.fillRect(e-1,y,d,3+r.next()*5);g.fillRect(w-e-d+1,y,d,3+r.next()*5);}}}
    if(S==='rural'){g.fillStyle='rgba(40,70,30,.35)';for(let i=0;i<160;i++){const x=r.next()<.5?r.next()*e:w-r.next()*e,y=r.next()*h;if(!cross||((x<e||x>w-e)&&(y<e||y>h-e)))g.fillRect(x,y,1.5,4);}g.fillStyle='rgba(120,100,70,.3)';if(!cross){g.fillRect(52,0,5,h);g.fillRect(72,0,5,h);}}
    if(!cross){
      if(P.line&&!P.lanes){g.fillStyle=P.line;g.fillRect(62,0,3,58);}
      if(P.side){g.fillStyle=P.side;g.fillRect(e+2,0,2,h);g.fillRect(w-e-4,0,2,h);}
      if(P.lanes){g.fillStyle=P.line;g.fillRect(60,0,2.5,h);g.fillRect(65.5,0,2.5,h);g.fillStyle='#e8e6dc';g.fillRect(42,0,2,56);g.fillRect(84,0,2,56);g.fillStyle='#8a8880';g.fillRect(e-2,0,2,h);g.fillRect(w-e,0,2,h);}
    }else if(P.lanes){g.fillStyle='#e8e6dc';for(let i=e+4;i<w-e-4;i+=10){g.fillRect(i,e+1,5,12);g.fillRect(i,h-e-13,5,12);g.fillRect(e+1,i,12,5);g.fillRect(w-e-13,i,12,5);}}
  });
}
function signTex(text,col){
  return canvasTex(512,96,(g,w,h)=>{g.fillStyle=col;g.fillRect(0,0,w,h);g.fillStyle='rgba(0,0,0,.25)';g.fillRect(0,h-8,w,8);g.fillStyle='#f3ecdc';g.font='bold 44px system-ui,sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(text,w/2,h/2-2,w-30);});
}

class Quads{
  constructor(){this.p=[];this.u=[];this.c=[];this.i=[];}
  add(x0,z0,x1,z1,y,u0,v0,u1,v1,col,swap){
    const n=this.p.length/3;this.p.push(x0,y,z0,x1,y,z0,x1,y,z1,x0,y,z1);
    if(swap)this.u.push(u0,v0,u0,v1,u1,v1,u1,v0);else this.u.push(u0,v0,u1,v0,u1,v1,u0,v1);
    if(col)for(let k=0;k<4;k++)this.c.push(col.r,col.g,col.b);
    this.i.push(n,n+2,n+1,n,n+3,n+2);
  }
  mesh(mat){
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(this.p,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(this.u,2));
    if(this.c.length)g.setAttribute('color',new THREE.Float32BufferAttribute(this.c,3));g.setIndex(this.i);g.computeVertexNormals();
    const m=new THREE.Mesh(g,mat);m.receiveShadow=true;return m;
  }
}

const traffic=hr=>hr<5?.06:hr<7?.3:hr<10?1:hr<16?.7:hr<19?1:hr<23?.4:.12;

export class World{
  constructor(scene,city,shadows=true,detail=true){
    STYLE=city.map.scene||'city';
    this.scene=scene;this.city=city;this.shadows=shadows;this.t=0;this.snow=0;this.lampT=0;this.vr=new RNG(city.seed^0x5bd1e995);
    this.cur={cloud:.5,fog:.002,rain:0,snowf:0,wet:0};this.tmp=new THREE.Color();this.cTop=new THREE.Color();this.cHor=new THREE.Color();
    this.dm=new THREE.Object3D();this.dm.rotation.order='YXZ';this.dir=new THREE.Vector3();this.npcs={};this.svcLamps={};
    this.buildGround();this.buildBuildings();this.buildProps();this.buildSky();this.buildWeather();this.buildActors();this.buildBuses();
    this.terrain=buildTerrain(this);
    this.detail=detail?buildDetail(this):null;this.life=new Life(this);
  }
  inst(geo,mat,n,shadow){const m=new THREE.InstancedMesh(geo,mat,n);m.frustumCulled=false;m.castShadow=!!shadow;m.receiveShadow=true;this.scene.add(m);return m;}
  /** Like put, with a tilt (rx) as well as a turn. */
  put2(m,i,x,y,z,ry=0,rx=0,sx=1,sy=1,sz=1){const d=this.dm;d.position.set(x,y,z);d.rotation.set(rx,ry,0);d.scale.set(sx,sy,sz);d.updateMatrix();m.setMatrixAt(i,d.matrix);}
  /** Build one instanced mesh from a list of [x,y,z,ry,sx,sy,sz,rx,colour]. */
  batch(geo,mat,items,shadow){
    const m=this.inst(geo,mat,Math.max(1,items.length),shadow),col=new THREE.Color();let any=false;if(!items.length)this.put(m,0,0,-50,0,0,0,0,0);
    items.forEach((it,i)=>{this.put2(m,i,it[0],it[1],it[2],it[3]||0,it[7]||0,it[4]===undefined?1:it[4],it[5]===undefined?1:it[5],it[6]===undefined?1:it[6]);if(it[8]!==undefined){col.setHex(it[8]);m.setColorAt(i,col);any=true;}});
    m.instanceMatrix.needsUpdate=true;if(any)m.instanceColor.needsUpdate=true;return m;
  }
  /** Position a tree's three leaf clusters, pushed sideways by the wind. */
  placeTree(t,sway){const s=t.s,i=t.i,A=this.crownsA;
    if(this.treeKind==='pine'){this.put(A[0],i,t.x+sway*.3,2.9*s,t.z,i,1.9*s,2.6*s,1.9*s);this.put(A[1],i,t.x+sway*.6,4.4*s,t.z,i*2,1.45*s,2.2*s,1.45*s);this.put(A[2],i,t.x+sway,5.8*s,t.z,i*3,1*s,1.9*s,1*s);return;}
    if(this.treeKind==='palm'){for(let k=0;k<3;k++)this.put(A[k],i,t.x+sway,6.5*s,t.z,i+k*1.05,2.5*s,.3*s,.85*s);return;}
    this.put(A[0],i,t.x+sway,3.9*s,t.z+sway*.4,i,1.5*s,1.6*s,1.5*s);this.put(A[1],i,t.x+.9*s+sway*.8,3.3*s,t.z+.4*s,i*2,1.05*s,1.05*s,1.05*s);this.put(A[2],i,t.x-.7*s+sway*.9,3.4*s,t.z-.6*s,i*3,1.1*s,1.1*s,1.1*s);}
  /** Seasons: buds, full leaf, autumn colour, bare. Trees near you sway in the wind. */
  treeUpdate(env,focus){
    const se=env.season,w=env.weather,amp=w==='wind'?.28:w==='heavyrain'?.16:.035;
    const ev=this.evergreen;for(const m of this.crownsA)m.visible=ev||se!==1;this.branches.visible=!ev&&(se===1||se===0);if(!ev)this.crownMat.color.setHex([0xc0702a,0x6a8a4a,0x9cc878,0x4f7f3a][se]);
    if(!ev&&se===1)return;const cx=Math.floor((focus.x+1000)/125),cz=Math.floor((focus.z+1000)/125);
    for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){const L=this.treeCells[(cx+a)+','+(cz+b)];if(L)for(const t of L)this.placeTree(t,Math.sin(this.t*1.7+t.x*.3)*amp*t.s);}
    for(const m of this.crownsA)m.instanceMatrix.needsUpdate=true;
  }
  put(m,i,x,y,z,ry=0,sx=1,sy=1,sz=1){const d=this.dm;d.position.set(x,y,z);d.rotation.set(0,ry,0);d.scale.set(sx,sy,sz);d.updateMatrix();m.setMatrixAt(i,d.matrix);}

  buildGround(){
    const c=this.city,N=16,C=125,v=new Quads(),hq=new Quads(),xs=new Quads(),bl=new Quads(),col=new THREE.Color(),R=new RNG(c.seed+5);
    const sn=new Quads();
    for(let g=0;g<=N;g++){
      const X=(g-8)*C;
      for(let k=0;k<N;k++){const A=(k-8)*C,B=A+C;
        if(c.rv[g][k])v.add(X-8,A,X+8,B,.02,0,A/10,1,B/10);
        if(c.rh[g][k])hq.add(A,X-8,B,X+8,.03,0,A/10,1,B/10,null,true);}
      for(let k=0;k<=N;k++)if(c.nodeOn(g,k)){const Z=(k-8)*C;xs.add(X-8,Z-8,X+8,Z+8,.04,0,0,1,1);}
    }
    for(let bz=0;bz<N;bz++)for(let bx=0;bx<N;bx++){
      const d=districtAt(bx,bz);if(d==='river')continue;const cx=(bx-8)*C+C/2,cz=(bz-8)*C+C/2,hw=d==='wild'?62.5:54.5;
      col.setHex(DISTRICTS[d].ground).multiplyScalar(R.range(.9,1.08));bl.add(cx-hw,cz-hw,cx+hw,cz+hw,0,(cx-hw)/7,(cz-hw)/7,(cx+hw)/7,(cz+hw)/7,col);
      sn.add(cx-62.5,cz-62.5,cx+62.5,cz+62.5,.012,0,0,1,1);
    }
    const roadTex=canvasTex(128,128,(g,w,h)=>{
      g.fillStyle='#3a3b3e';g.fillRect(0,0,w,h);const r=new RNG(3);for(let i=0;i<500;i++){g.fillStyle='rgba(255,255,255,'+(r.next()*.05)+')';g.fillRect(r.next()*w,r.next()*h,2,2);}
      g.fillStyle='#8b8981';g.fillRect(0,0,24,h);g.fillRect(104,0,24,h);g.fillStyle='#6f6d66';g.fillRect(22,0,2,h);g.fillRect(104,0,2,h);g.fillRect(0,62,24,2);g.fillRect(104,62,24,2);
      g.fillStyle='#b9a24a';g.fillRect(62,0,3,58);
      const rr=new RNG(41);g.fillStyle='rgba(20,20,22,.35)';g.fillRect(30,70,22,30);g.fillRect(72,14,18,22);                       // repair patches
      g.strokeStyle='rgba(10,10,12,.55)';g.lineWidth=1;for(let k=0;k<7;k++){let x=26+rr.next()*76,y=rr.next()*128;g.beginPath();g.moveTo(x,y);for(let q=0;q<6;q++){x+=rr.range(-7,7);y+=rr.range(3,9);g.lineTo(x,y);}g.stroke();}   // cracks
      for(let k=0;k<5;k++){const x=30+rr.next()*68,y=rr.next()*128,gr=g.createRadialGradient(x,y,0,x,y,6+rr.next()*6);gr.addColorStop(0,'rgba(8,8,10,.4)');gr.addColorStop(1,'rgba(8,8,10,0)');g.fillStyle=gr;g.fillRect(x-12,y-12,24,24);}   // oil stains
      g.fillStyle='rgba(120,116,108,.35)';for(let k=0;k<6;k++)g.fillRect(rr.next()<.5?2+rr.next()*18:106+rr.next()*18,rr.next()*128,2+rr.next()*4,1);   // pavement cracks
    });
    const xTex=canvasTex(128,128,(g,w,h)=>{
      g.fillStyle='#3a3b3e';g.fillRect(0,0,w,h);g.fillStyle='#8b8981';for(const [x,y] of [[0,0],[104,0],[0,104],[104,104]])g.fillRect(x,y,24,24);
      g.fillStyle='#d8d5c9';g.fillRect(24,38,40,3);g.fillRect(64,87,40,3);g.fillRect(87,24,3,40);g.fillRect(38,64,3,40);          // stop lines
      const arrow=(x,y,a)=>{g.save();g.translate(x,y);g.rotate(a);g.fillRect(-1,-5,2,9);g.beginPath();g.moveTo(-4,-4);g.lineTo(0,-9);g.lineTo(4,-4);g.closePath();g.fill();g.restore();};
      arrow(44,50,Math.PI);arrow(84,78,0);arrow(78,44,-Math.PI/2);arrow(50,84,Math.PI/2);
      g.fillStyle='#c9c6ba';for(let i=30;i<100;i+=12){g.fillRect(i,26,6,10);g.fillRect(i,92,6,10);g.fillRect(26,i,10,6);g.fillRect(92,i,10,6);}
    });
    const blockTex=canvasTex(128,128,(g,w,h)=>{g.fillStyle='#fff';g.fillRect(0,0,w,h);const r=new RNG(9);for(let i=0;i<900;i++){g.fillStyle='rgba(0,0,0,'+(r.next()*.12)+')';g.fillRect(r.next()*w,r.next()*h,1+r.next()*3,1+r.next()*3);}});
    this.roadMat=new THREE.MeshStandardMaterial({map:roadTex,roughness:.95});this.xMat=new THREE.MeshStandardMaterial({map:xTex,roughness:.95});
    this.blockMat=new THREE.MeshStandardMaterial({map:blockTex,vertexColors:true,roughness:1});
    if(STYLE!=='city'){this.roadMat.map=styledRoad(false);this.xMat.map=styledRoad(true);}
    this.scene.add(v.mesh(this.roadMat),hq.mesh(this.roadMat),xs.mesh(this.xMat),bl.mesh(this.blockMat));
    const rz=(c.river.z0+c.river.z1)/2,rd=c.river.z1-c.river.z0;
    this.water=new THREE.Mesh(new THREE.PlaneGeometry(2100,rd+2),(()=>{const B=c.map.barrier;this.waterTex=canvasTex(128,128,(g,w,h)=>{g.fillStyle='#808080';g.fillRect(0,0,w,h);const r=new RNG(77);for(let i=0;i<260;i++){g.fillStyle='rgba('+(r.next()<.5?'255,255,255':'0,0,0')+','+(r.next()*.25)+')';g.fillRect(r.next()*w,r.next()*h,8+r.next()*26,1.5);}},false);this.waterTex.repeat.set(60,4);return new THREE.MeshStandardMaterial({color:B.color,roughness:B.water?.22:.95,metalness:B.water?.4:0,bumpMap:B.water?this.waterTex:null,bumpScale:.6});})());
    this.water.rotation.x=-Math.PI/2;this.water.position.set(0,-1.1,rz);this.scene.add(this.water);
    const bank=new THREE.MeshStandardMaterial({color:0x55524c,roughness:1});
    for(const z of [c.river.z0,c.river.z1]){const m=new THREE.Mesh(new THREE.BoxGeometry(2100,1.4,.6),bank);m.position.set(0,-.7,z);this.scene.add(m);}
    for(const bx of c.bridges){for(const s of [-1,1]){const m=new THREE.Mesh(new THREE.BoxGeometry(.4,1.1,rd),bank);m.position.set(bx+s*8.2,.55,rz);m.castShadow=true;this.scene.add(m);}
      const deck=new THREE.Mesh(new THREE.BoxGeometry(16.8,.6,rd),bank);deck.position.set(bx,-.3,rz);this.scene.add(deck);}
    this.snowMat=new THREE.MeshStandardMaterial({color:0xf4f6f8,transparent:true,opacity:0,roughness:1,depthWrite:false});
    {const m=sn.mesh(this.snowMat);m.renderOrder=1;this.scene.add(m);}
  }

  buildBuildings(){
    const c=this.city,groups={},box=new THREE.BoxGeometry(1,1,1),col=new THREE.Color(),rep={tower:[3,5],mid:[2,2],low:[2,1]};
    this.winMats=[];
    for(const b of c.buildings)(groups[b.cls]=groups[b.cls]||[]).push(b);
    for(const cls in groups){
      const arr=groups[cls];let base,lit,bump;
      if(STYLE!=='city'&&cls!=='tower'){if(cls==='house'){base=styledHouse(false);lit=styledHouse(true);}else if(cls==='ware'){base=styledWare(false);lit=styledWare(true);}
        else{const sd={mid:21,low:58}[cls];base=styledFacade(sd,false,cls);lit=styledFacade(sd,true,cls);base.repeat.set(2,1);lit.repeat.set(2,1);}}
      else if(cls==='house'){base=houseTex(false);lit=houseTex(true);}else if(cls==='ware'){base=wareTex(false);lit=wareTex(true);}
      else{const sd={tower:35,mid:21,low:58}[cls];base=facadeTex(sd,false,cls);lit=facadeTex(sd,true,cls);base.repeat.set(rep[cls][0],rep[cls][1]);lit.repeat.set(rep[cls][0],rep[cls][1]);bump=facadeBump(cls);bump.repeat.set(rep[cls][0],rep[cls][1]);}
      const side=new THREE.MeshStandardMaterial({map:base,emissive:0xffffff,emissiveMap:lit,emissiveIntensity:0,roughness:.85,bumpMap:bump||null,bumpScale:1.2}),roof=new THREE.MeshStandardMaterial({color:0x55555a,roughness:1});
      this.winMats.push(side);if(cls==='tower'){this.towerMat=side;side.roughness=.3;side.metalness=.45;}
      const im=this.inst(box,[side,side,roof,roof,side,side],arr.length,true);
      arr.forEach((b,i)=>{this.put(im,i,b.x,b.h/2,b.z,0,b.w,b.h,b.d);const T=DISTRICTS[b.district].tints;col.setHex(T[Math.floor(b.tint*T.length)%T.length]);im.setColorAt(i,col);});
      im.instanceMatrix.needsUpdate=true;if(im.instanceColor)im.instanceColor.needsUpdate=true;
    }
    const door=new THREE.MeshStandardMaterial({color:0x2a2622,roughness:.8});
    // a front door on every other building, awnings over shops, boards over empty ones
    const gen=c.buildings.filter(b=>b.kind!=='svc'),dm=this.inst(new THREE.BoxGeometry(.22,2.3,1.3),new THREE.MeshStandardMaterial({color:0xffffff,roughness:.85}),gen.length,false);
    const shops=gen.filter(b=>b.kind==='shop'),aw=this.inst(new THREE.BoxGeometry(1.1,.12,3.2),new THREE.MeshStandardMaterial({color:0xffffff,roughness:.9}),Math.max(1,shops.length),true);
    const AWC={cafe:0x7a4a3a,bakery:0xb08a4a,thrift:0x5a6a8a,hardware:0x4a5a3a,pharmacy:0x3a7a6a,barber:0x8a3a3a,bar:0x3a2a2a,books:0x4a3a5a,takeaway:0xa06a2a,grocer:0x4a7a3a};
    gen.forEach((b,i)=>{const D=b.door,ry=D.nz?Math.PI/2:0;this.put(dm,i,D.x+D.nx*.11,1.15,D.z+D.nz*.11,ry);
      col.setHex(b.kind==='aband'||b.kind==='vacant'?0x8a7a5a:b.kind==='office'?0x5a6a78:b.kind==='house'?0x5a3a2a:0x2a2622);dm.setColorAt(i,col);});
    shops.forEach((b,i)=>{const D=b.door;this.put(aw,i,D.x+D.nx*.55,3.05,D.z+D.nz*.55,D.nz?Math.PI/2:0);col.setHex(AWC[b.sub]||0x555555);aw.setColorAt(i,col);});
    this.awn=aw;this.awnShops=shops;
    for(const m of [dm,aw]){m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true;}
    // landmarks
    const stoneM=new THREE.MeshStandardMaterial({color:0x9a958a,roughness:.9}),darkM=new THREE.MeshStandardMaterial({color:0x4a4f55,roughness:.7});
    this.clockMat=new THREE.MeshStandardMaterial({color:0xf2ead6,emissive:0xffe8b0,emissiveIntensity:0,roughness:.6});
    for(const L of c.landmarks){
      if(L.kind==='clock'){const g=new THREE.Group(),base=new THREE.Mesh(new THREE.BoxGeometry(8,36,8),stoneM);base.position.y=18;base.castShadow=true;g.add(base);
        const top=new THREE.Mesh(new THREE.BoxGeometry(9,7,9),stoneM);top.position.y=39.5;top.castShadow=true;g.add(top);
        for(let k=0;k<4;k++){const pv=new THREE.Group(),f=new THREE.Mesh(new THREE.CylinderGeometry(2.6,2.6,.2,24),this.clockMat);f.rotation.x=Math.PI/2;f.position.set(0,40,4.55);pv.rotation.y=k*Math.PI/2;pv.add(f);g.add(pv);}
        const sp=new THREE.Mesh(new THREE.ConeGeometry(6.4,12,4),darkM);sp.position.y=49;sp.rotation.y=Math.PI/4;sp.castShadow=true;g.add(sp);g.position.set(L.x,0,L.z);this.scene.add(g);}
      if(L.kind==='water'){const g=new THREE.Group(),rust=new THREE.MeshStandardMaterial({color:0x8a5a40,roughness:.85});
        const tank=new THREE.Mesh(new THREE.CylinderGeometry(5,5,7,16),rust);tank.position.y=24;tank.castShadow=true;g.add(tank);
        const cap=new THREE.Mesh(new THREE.ConeGeometry(5.4,2.6,16),rust);cap.position.y=28.8;g.add(cap);
        for(const [x,z] of [[-3.5,-3.5],[3.5,-3.5],[-3.5,3.5],[3.5,3.5]]){const l=new THREE.Mesh(new THREE.CylinderGeometry(.25,.3,21,6),darkM);l.position.set(x,10.5,z);l.castShadow=true;g.add(l);}
        const fence=new THREE.Mesh(new THREE.BoxGeometry(11,1.8,11),new THREE.MeshStandardMaterial({color:0x7a7f84,wireframe:true}));fence.position.y=.9;g.add(fence);
        g.position.set(L.x,0,L.z);this.scene.add(g);}
    }
    for(const id in c.services){
      const s=c.services[id],S=SERVICES[id],ry=s.face<0?-Math.PI/2:Math.PI/2;
      const sign=new THREE.Mesh(new THREE.PlaneGeometry(8,1.5),new THREE.MeshStandardMaterial({map:signTex(S.name,S.col),roughness:.8,emissive:0xffffff,emissiveMap:signTex(S.name,S.col),emissiveIntensity:.25}));
      sign.position.set(s.dx+s.face*.12,3.7,s.dz);sign.rotation.y=ry;this.scene.add(sign);
      const d=new THREE.Mesh(new THREE.BoxGeometry(.25,2.4,1.5),door);d.position.set(s.dx,1.2,s.dz);this.scene.add(d);
      const lamp=new THREE.Mesh(new THREE.BoxGeometry(.2,.2,.5),new THREE.MeshBasicMaterial({color:0x66cc88}));lamp.position.set(s.dx+s.face*.15,2.65,s.dz);this.scene.add(lamp);this.svcLamps[id]=lamp.material;
    }
  }

  buildProps(){
    const c=this.city,S=m=>new THREE.MeshStandardMaterial(m),col=new THREE.Color();
    // street lights
    const n=c.lights.length,pole=this.inst(new THREE.CylinderGeometry(.07,.1,5.6,6),S({color:0x33363a,roughness:.7}),n,false);
    this.headMat=S({color:0x222222,emissive:0xffb060,emissiveIntensity:0});const head=this.inst(new THREE.BoxGeometry(.5,.16,.9),this.headMat,n,false);
    const glow=canvasTex(64,64,(g,w,h)=>{const gr=g.createRadialGradient(32,32,0,32,32,32);gr.addColorStop(0,'rgba(255,255,255,1)');gr.addColorStop(.5,'rgba(255,255,255,.35)');gr.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=gr;g.fillRect(0,0,w,h);});
    this.poolMat=new THREE.MeshBasicMaterial({map:glow,color:0xffa850,transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false});
    const pg=new THREE.PlaneGeometry(15,15);pg.rotateX(-Math.PI/2);const pool=this.inst(pg,this.poolMat,n,false);pool.receiveShadow=false;pool.renderOrder=2;
    c.lights.forEach((l,i)=>{if(l.mast){this.put(pole,i,l.x,5.5,l.z,0,2,1.96,2);this.put(head,i,l.x,11,l.z,0,3,1.5,3);this.put(pool,i,l.x,.07,l.z,0,3,1,3);}else{this.put(pole,i,l.x,2.8,l.z);this.put(head,i,l.x,5.6,l.z);this.put(pool,i,l.x,.07,l.z);}});this.lampPool=pool;this.lampHead=head;this.glowTex=glow;
    // trees: trunk, three leaf clusters that sway, and bare branches for winter
    const tn=c.trees.length,trunk=this.inst(new THREE.CylinderGeometry(.16,.24,3,6),S({color:0x4a3b2c,roughness:1}),tn,true);
    this.crownMat=S({color:0x6a8a4a,roughness:1,flatShading:true});const TK=this.treeKind=c.map.tree||'round',cg=TK==='pine'?new THREE.ConeGeometry(1,1,7):new THREE.IcosahedronGeometry(1,1);this.evergreen=TK!=='round';if(TK==='pine')this.crownMat.color.setHex(0x2f5a3c);if(TK==='palm')this.crownMat.color.setHex(0x4a7a3a);
    this.crownsA=[0,1,2].map(k=>this.inst(cg,this.crownMat,tn,k===0));this.crowns=this.crownsA[0];
    this.branches=this.inst(new THREE.BoxGeometry(.09,1.9,.09),S({color:0x4a3b2c,roughness:1}),tn*3,false);this.treeCells={};
    c.trees.forEach((t,i)=>{if(TK==='palm')this.put(trunk,i,t.x,3.2*t.s,t.z,0,.8*t.s,2.15*t.s,.8*t.s);else this.put(trunk,i,t.x,1.5*t.s,t.z,0,t.s,t.s,t.s);t.i=i;this.placeTree(t,0);
      for(let k=0;k<3;k++){const a=k*2.1+i;this.put2(this.branches,i*3+k,t.x+Math.sin(a)*.5*t.s,3.5*t.s,t.z+Math.cos(a)*.5*t.s,a,.6,t.s,t.s,t.s);}
      const key=Math.floor((t.x+1000)/125)+','+Math.floor((t.z+1000)/125);(this.treeCells[key]=this.treeCells[key]||[]).push(t);
      col.setScalar(.78+((i*37)%30)/100);for(const m of this.crownsA)m.setColorAt(i,col);});
    for(const m of this.crownsA){m.instanceMatrix.needsUpdate=true;m.instanceColor.needsUpdate=true;}this.branches.instanceMatrix.needsUpdate=true;
    // benches, bins, dumpsters, tents
    const bn=this.inst(new THREE.BoxGeometry(1.9,.5,.55),S({color:0x6a5540,roughness:.9}),c.benches.length,true);
    c.benches.forEach((b,i)=>this.put(bn,i,b.x,.25,b.z,b.horiz?0:Math.PI/2));
    const bins=this.inst(new THREE.CylinderGeometry(.3,.25,.9,8),S({color:0x2f4038,roughness:.8}),c.bins.length,true);
    c.bins.forEach((b,i)=>this.put(bins,i,b.x,.45,b.z));
    const dm=this.inst(new THREE.BoxGeometry(2.3,1.35,1.25),S({color:0x2f5a44,roughness:.8}),c.dumpsters.length,true);
    c.dumpsters.forEach((b,i)=>this.put(dm,i,b.x,.68,b.z,(b.id%2)*Math.PI/2));
    const tents=this.inst(new THREE.ConeGeometry(1.6,1.7,4),S({color:0xffffff,roughness:1,flatShading:true}),c.tents.length,true);
    c.tents.forEach((t,i)=>{this.put(tents,i,t.x,.85,t.z,t.r);col.setHex([0x5a6a7a,0x7a6a4a,0x4a6a5a,0x7a4a4a][Math.floor(t.c*4)]);tents.setColorAt(i,col);});
    for(const m of [pole,head,pool,trunk,bn,bins,dm,tents]){m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true;}
    // campfire
    const stones=new THREE.Mesh(new THREE.CylinderGeometry(.65,.75,.22,10),S({color:0x4a4640,roughness:1}));stones.position.set(c.fire.x,.11,c.fire.z);this.scene.add(stones);
    this.flame=new THREE.Mesh(new THREE.ConeGeometry(.35,.9,6),new THREE.MeshBasicMaterial({color:0xff9a3a}));this.flame.position.set(c.fire.x,.65,c.fire.z);this.scene.add(this.flame);
    this.fireLight=new THREE.PointLight(0xff7a30,0,20,2);this.fireLight.position.set(c.fire.x,1.2,c.fire.z);this.scene.add(this.fireLight);
    // fountain and bandstand
    const stone=S({color:0x8a8880,roughness:.9}),f=c.fountain;
    const basin=new THREE.Mesh(new THREE.CylinderGeometry(.9,1,.7,12),stone);basin.position.set(f.x+1.6,.35,f.z);this.scene.add(basin);
    const roofM=new THREE.Mesh(new THREE.ConeGeometry(5,1.6,8),S({color:0x5a4a40,roughness:1,flatShading:true}));roofM.position.set(f.x+12,4,f.z);this.scene.add(roofM);
    for(let i=0;i<8;i++){const a=i/8*Math.PI*2,p=new THREE.Mesh(new THREE.CylinderGeometry(.1,.1,3.2,6),stone);p.position.set(f.x+12+Math.cos(a)*4.2,1.6,f.z+Math.sin(a)*4.2);this.scene.add(p);}
    // bridge shelters
    const conc=S({color:0x77756f,roughness:1});
    for(const k of c.canopies){const slab=new THREE.Mesh(new THREE.BoxGeometry(9,.45,7),conc);slab.position.set(k.x,3.2,k.z);slab.castShadow=true;this.scene.add(slab);
      for(const [ox,oz] of [[-4,-3],[4,-3],[-4,3],[4,3]]){const p=new THREE.Mesh(new THREE.BoxGeometry(.5,3.2,.5),conc);p.position.set(k.x+ox,1.6,k.z+oz);this.scene.add(p);}}
    // Lucía's car
    const car=new THREE.Group(),cb=new THREE.Mesh(new THREE.BoxGeometry(1.8,.7,4.3),S({color:0x6b7f8f,roughness:.5})),cc=new THREE.Mesh(new THREE.BoxGeometry(1.6,.6,2.3),S({color:0x58697a,roughness:.4}));
    cb.position.y=.65;cc.position.y=1.3;cb.castShadow=true;car.add(cb,cc);car.position.set(c.car.x,0,c.car.z);this.scene.add(car);
  }

  buildSky(){
    const sc=this.scene;sc.fog=new THREE.FogExp2(0x9aa7b3,.002);
    this.skyMat=new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,fog:false,uniforms:{top:{value:new THREE.Color()},bot:{value:new THREE.Color()}},
      vertexShader:'varying vec3 vP;void main(){vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
      fragmentShader:'uniform vec3 top;uniform vec3 bot;varying vec3 vP;void main(){float h=clamp(normalize(vP).y,0.0,1.0);gl_FragColor=vec4(mix(bot,top,pow(h,0.55)),1.0);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'});
    this.dome=new THREE.Mesh(new THREE.SphereGeometry(1500,24,12),this.skyMat);this.dome.frustumCulled=false;this.dome.renderOrder=-10;sc.add(this.dome);
    this.sunMesh=new THREE.Mesh(new THREE.SphereGeometry(38,12,8),new THREE.MeshBasicMaterial({color:0xfff2cc,fog:false}));sc.add(this.sunMesh);
    this.moonMesh=new THREE.Mesh(new THREE.SphereGeometry(24,12,8),new THREE.MeshBasicMaterial({color:0xcfd6e6,fog:false}));sc.add(this.moonMesh);
    const sp=new Float32Array(500*3),r=new RNG(11);for(let i=0;i<500;i++){const a=r.next()*Math.PI*2,e=Math.asin(r.next());sp[i*3]=Math.cos(a)*Math.cos(e)*1450;sp[i*3+1]=Math.sin(e)*1450+20;sp[i*3+2]=Math.sin(a)*Math.cos(e)*1450;}
    const sg=new THREE.BufferGeometry();sg.setAttribute('position',new THREE.BufferAttribute(sp,3));
    this.stars=new THREE.Points(sg,new THREE.PointsMaterial({color:0xffffff,size:1.6,sizeAttenuation:false,transparent:true,opacity:0,fog:false,depthWrite:false}));this.stars.frustumCulled=false;sc.add(this.stars);
    this.hemi=new THREE.HemisphereLight(0xbcd0e8,0x4a463e,1);sc.add(this.hemi);
    this.sun=new THREE.DirectionalLight(0xfff0dd,2.5);sc.add(this.sun,this.sun.target);
    if(this.shadows){const s=this.sun.shadow;this.sun.castShadow=true;s.mapSize.set(2048,2048);s.camera.left=-70;s.camera.right=70;s.camera.top=70;s.camera.bottom=-70;s.camera.near=10;s.camera.far=400;s.bias=-.0006;s.normalBias=.5;}
    this.lamp=new THREE.PointLight(0xffb060,0,26,2);this.lamp.position.set(0,5.2,0);sc.add(this.lamp);
  }

  buildWeather(){
    const n=1400;this.rainN=n;this.rainP=new Float32Array(n*6);this.rainB=new Float32Array(n*3);
    for(let i=0;i<n;i++){this.rainB[i*3]=this.vr.range(-24,24);this.rainB[i*3+1]=this.vr.range(0,22);this.rainB[i*3+2]=this.vr.range(-24,24);}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(this.rainP,3));
    this.rain=new THREE.LineSegments(g,new THREE.LineBasicMaterial({color:0xaab8c8,transparent:true,opacity:.45}));this.rain.frustumCulled=false;this.rain.visible=false;this.scene.add(this.rain);
    const m=1200;this.snowN=m;this.snowP=new Float32Array(m*3);for(let i=0;i<m;i++){this.snowP[i*3]=this.vr.range(-26,26);this.snowP[i*3+1]=this.vr.range(0,20);this.snowP[i*3+2]=this.vr.range(-26,26);}
    const sg=new THREE.BufferGeometry();sg.setAttribute('position',new THREE.BufferAttribute(this.snowP,3));
    this.flakes=new THREE.Points(sg,new THREE.PointsMaterial({color:0xffffff,size:.09,transparent:true,opacity:.9,depthWrite:false}));this.flakes.frustumCulled=false;this.flakes.visible=false;this.scene.add(this.flakes);
  }

  buildActors(){
    const c=this.city,col=new THREE.Color(),S=m=>new THREE.MeshStandardMaterial(m),R=this.vr,wm=()=>S({color:0xffffff,roughness:.9});
    for(const id in c.npc){const f=makeFigure(NPCS[id].look);f.g.position.set(c.npc[id].x,0,c.npc[id].z);this.scene.add(f.g);this.npcs[id]={fig:f,on:true,x:c.npc[id].x,z:c.npc[id].z};}
    // the crowd: torso, two swinging legs, round head, hair, something carried, and an umbrella for rain
    const PN=70,tg=new THREE.BoxGeometry(.44,.62,.27);tg.translate(0,1.16,0);const lg=new THREE.BoxGeometry(.17,.86,.18);lg.translate(0,-.43,0);
    const hg=new THREE.SphereGeometry(.16,10,8);hg.translate(0,1.64,0);const hrg=new THREE.SphereGeometry(.172,10,6,0,Math.PI*2,0,Math.PI*.55);hrg.translate(0,1.66,-.015);
    const ag=new THREE.BoxGeometry(1,1,1),ug=new THREE.ConeGeometry(.62,.28,8);ug.translate(0,2.14,0);
    this.pedT=this.inst(tg,wm(),PN,true);this.pedLL=this.inst(lg,wm(),PN,false);this.pedLR=this.inst(lg,wm(),PN,false);this.pedH=this.inst(hg,wm(),PN,false);
    this.pedHair=this.inst(hrg,wm(),PN,false);this.pedAcc=this.inst(ag,wm(),PN,false);this.pedUmb=this.inst(ug,wm(),PN,false);
    this.pedM=[this.pedT,this.pedLL,this.pedLR,this.pedH,this.pedHair,this.pedAcc,this.pedUmb];this.peds=[];
    const coats=[0x3a4250,0x5a4a44,0x44524a,0x6a6258,0x2f3640,0x7a5a4a,0x505a6a,0x8a7a6a,0x7a3040,0x30506a],skins=[0xe0b896,0xc49a7a,0x9a6a48,0x6b4a3a,0xd8a888],hairs=[0x1c1612,0x3a2a1c,0x6a4a2a,0x9a7a4a,0x7a2a1a],trs=[0x2a3040,0x3a3a44,0x33362e,0x4a4038,0x5a5f66];
    for(let i=0;i<PN;i++){
      const age=R.next(),kid=age<.1,old=age>.82;   // children, adults and older people each move differently
      this.peds.push({on:false,h:kid?R.range(.6,.76):R.range(.92,1.08),b:R.range(.85,1.2),cad:old?.78:kid?1.3:R.range(.9,1.15),bob:R.range(.03,.07),lean:old?.12:R.range(-.03,.06),acc:kid?0:R.int(0,3),slow:old?.7:1});
      col.setHex(R.pick(coats));this.pedT.setColorAt(i,col);col.setHex(R.pick(trs));this.pedLL.setColorAt(i,col);this.pedLR.setColorAt(i,col);
      col.setHex(R.pick(skins));this.pedH.setColorAt(i,col);col.setHex(old?R.pick([0x9a9a9a,0xd8d8d0]):R.pick(hairs));this.pedHair.setColorAt(i,col);
      col.setHex(R.pick([0x6a4a2a,0x2a2a2e,0xe8e4d8,0x8a2a2a]));this.pedAcc.setColorAt(i,col);col.setHex(R.pick([0x1a1a1e,0x8a2a2a,0x2a4a7a,0x3a6a4a,0xc8a030]));this.pedUmb.setColorAt(i,col);
    }
    for(const m of this.pedM)m.instanceColor.needsUpdate=true;
    // vehicles: body, cabin, four wheels, head- and tail-lights, a roof bar for taxis and emergency vehicles, and a headlight pool
    const CN=28,bg=new THREE.BoxGeometry(1.8,.62,4.2);bg.translate(0,.64,0);const cg=new THREE.BoxGeometry(1.62,.55,2.2);cg.translate(0,1.22,-.15);
    const wg=new THREE.CylinderGeometry(.33,.33,.2,10);wg.rotateZ(Math.PI/2);const hl=new THREE.BoxGeometry(1.5,.14,.08);hl.translate(0,.7,2.12);const tl=new THREE.BoxGeometry(1.5,.12,.08);tl.translate(0,.72,-2.12);
    const bar=new THREE.BoxGeometry(.9,.14,.3);bar.translate(0,1.57,-.15);const bm=new THREE.PlaneGeometry(3.4,9);bm.rotateX(-Math.PI/2);bm.translate(0,.09,7);
    this.carGeo={bg,cg,wg};this.carBody=this.inst(bg,S({color:0xffffff,roughness:.4,metalness:.25}),CN,true);this.carCab=this.inst(cg,S({color:0x1c2228,roughness:.15,metalness:.4}),CN,false);
    this.carWheel=this.inst(wg,S({color:0x18181a,roughness:.9}),CN*4,false);this.carLightMat=new THREE.MeshBasicMaterial({color:0xfff2c0});this.carLights=this.inst(hl,this.carLightMat,CN,false);
    this.carTailMat=new THREE.MeshBasicMaterial({color:0xb01818});this.carTail=this.inst(tl,this.carTailMat,CN,false);this.carBar=this.inst(bar,new THREE.MeshBasicMaterial({color:0xffffff}),CN,false);
    this.beamMat=new THREE.MeshBasicMaterial({map:this.glowTex,color:0xfff0c8,transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false});this.carBeam=this.inst(bm,this.beamMat,CN,false);this.carBeam.receiveShadow=false;this.carBeam.renderOrder=2;
    this.carM=[this.carBody,this.carCab,this.carLights,this.carTail,this.carBar,this.carBeam];this.cars=[];
    for(let i=0;i<CN;i++){this.cars.push({on:false});col.setHex(0x888888);this.carBody.setColorAt(i,col);this.carBar.setColorAt(i,col);}
    this.carBody.instanceColor.needsUpdate=this.carBar.instanceColor.needsUpdate=true;
  }
  /** Give a car a type and paint when it (re)appears. */
  carType(o,i){
    const R=this.vr,r=R.next(),col=this.tmp;
    const T=r<.58?['sedan',1,1,1,1,0]:r<.72?['van',1.05,1.75,1.12,0,0]:r<.83?['taxi',1,1,1,1,0xf0c020]:r<.91?['truck',1.2,2.2,1.55,0,0]:r<.96?['police',1,1,1,1,0x3050ff]:['ambulance',1.08,1.8,1.2,0,0xff3030];
    o.type=T[0];o.sx=T[1];o.sy=T[2];o.sz=T[3];o.cab=T[4];o.bar=T[5];
    col.setHex(o.type==='taxi'?0xe8b820:o.type==='police'||o.type==='ambulance'?0xf0f0f0:o.type==='truck'?R.pick([0xe8e4d8,0x3a5a8a,0x8a3a2a]):R.pick([0x7a2f2a,0x2f3f5a,0xb8b8b4,0x2a2c30,0x6a7a6a,0x8a8f96,0x4a2a3a,0x2a5a4a]));
    this.carBody.setColorAt(i,col);this.carBody.instanceColor.needsUpdate=true;
    if(o.bar){col.setHex(o.bar);this.carBar.setColorAt(i,col);this.carBar.instanceColor.needsUpdate=true;}
  }
  buildBuses(){
    const c=this.city,S=m=>new THREE.MeshStandardMaterial(m),n=c.stops.length;this.busObjs=[];
    const roof=this.inst(new THREE.BoxGeometry(3,.12,1.5),S({color:0x2f3f5a,roughness:.6}),n,true);
    const back=this.inst(new THREE.BoxGeometry(3,2.2,.06),S({color:0x9fb4c4,roughness:.15,metalness:.1,transparent:true,opacity:.45}),n,false);
    const seat=this.inst(new THREE.BoxGeometry(2.4,.12,.45),S({color:0x55595f,roughness:.7}),n,true);
    const pole=this.inst(new THREE.CylinderGeometry(.05,.05,2.9,6),S({color:0x33363a}),n,false);
    const signTx=canvasTex(64,64,(g,w,h)=>{g.fillStyle='#2d5fa0';g.fillRect(0,0,w,h);g.fillStyle='#fff';g.font='bold 40px system-ui,sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText('B',w/2,h/2+2);});
    const sign=this.inst(new THREE.BoxGeometry(.55,.55,.06),S({map:signTx,emissive:0xffffff,emissiveMap:signTx,emissiveIntensity:.35}),n,false);
    c.stops.forEach((st,i)=>{const r=st.ry,f=(dx,dz)=>[st.x+dx*Math.cos(r)+dz*Math.sin(r),st.z-dx*Math.sin(r)+dz*Math.cos(r)];
      let p=f(0,0);this.put(roof,i,p[0],2.4,p[1],r);p=f(0,-.7);this.put(back,i,p[0],1.3,p[1],r);p=f(0,-.45);this.put(seat,i,p[0],.5,p[1],r);
      p=f(1.8,.5);this.put(pole,i,p[0],1.45,p[1],r);this.put(sign,i,p[0],2.6,p[1],r);});
    for(const m of [roof,back,seat,pole,sign]){m.instanceMatrix.needsUpdate=true;this.busObjs.push(m);}
    // buses: every line's fleet; positions come from the timetable (buses.js); body colour = line colour
    const NB=this.NB=140,bg=new THREE.BoxGeometry(2.5,2.9,11);bg.translate(0,1.75,0);const wg=new THREE.BoxGeometry(2.56,.8,9.6);wg.translate(0,2.25,.2);
    this.busBody=this.inst(bg,S({color:0xffffff,roughness:.5,metalness:.15}),NB,true);this.busWinMat=S({color:0x1a2026,emissive:0xffe2a8,emissiveIntensity:0,roughness:.2});
    this.busWin=this.inst(wg,this.busWinMat,NB,false);
    const dg=new THREE.BoxGeometry(.07,2.05,1.15);dg.translate(1.27,1.22,3.2);this.busDoor=this.inst(dg,S({color:0x14181c,roughness:.3}),NB,false);
    const hw=new THREE.CylinderGeometry(.5,.5,2.6,10);hw.rotateZ(Math.PI/2);this.busWheel=this.inst(hw,S({color:0x18181a,roughness:.9}),NB*2,false);
    this.busObjs.push(this.busBody,this.busWin,this.busDoor,this.busWheel);
    // a readable destination sign for every line and direction
    const sg=new THREE.BoxGeometry(2.2,.44,.06);sg.translate(0,2.94,5.54);this.busSigns=c.lines.map(L=>[0,1].map(dir=>{
      const dest=c.stops[dir===0?L.stops[L.stops.length-1]:L.stops[0]].name.replace(/^(St\.|The|Central|Public|Old Town|Union) /,''),tx=canvasTex(256,52,(g,w,h)=>{g.fillStyle='#0c0c0e';g.fillRect(0,0,w,h);g.fillStyle='#ffb040';g.font='bold 30px system-ui,sans-serif';g.textBaseline='middle';g.textAlign='left';g.fillText(String(L.id),8,h/2+1);g.font='bold 22px system-ui,sans-serif';g.fillText(dest,40,h/2+1,w-46);});
      tx.wrapS=tx.wrapT=THREE.ClampToEdgeWrapping;const m=this.inst(sg,new THREE.MeshBasicMaterial({map:tx}),40,false);this.busObjs.push(m);return m;}));
    for(let i=0;i<NB;i++)for(const m of [this.busBody,this.busWin,this.busDoor])this.put(m,i,0,-50,0,0,0,0,0);
    for(let i=0;i<NB*2;i++)this.put(this.busWheel,i,0,-50,0,0,0,0,0);
    for(const pr of this.busSigns)for(const m of pr)for(let k=0;k<40;k++)this.put(m,k,0,-50,0,0,0,0,0);
    c.lines.forEach((L,li)=>{const lc=new THREE.Color(L.col);for(let k=0;k<40&&li*40+k<NB;k++)this.busBody.setColorAt(li*40+k,lc);});
    this.busBody.instanceColor.needsUpdate=true;this.busesOn=true;
  }
  setBuses(on){this.busesOn=!!on;for(const m of this.busObjs)m.visible=this.busesOn;}
  /** Place every bus in service from the timetable. ride = the bus you are on, always shown. Slot = line*40 + k. Doors slide open at stops. */
  updateBuses(net,t,ride){
    if(!this.busesOn||!net)return;
    net.lines.forEach((L,li)=>{for(let k=0;k<40;k++){const i=li*40+k;if(i>=this.NB)return;
      const mine=ride&&ride.li===li&&ride.k===k,S0=this.busSigns[li][0],S1=this.busSigns[li][1];
      if(k>=L.N||(!mine&&!net.running(li,k,t))){for(const m of [this.busBody,this.busWin,this.busDoor,S0,S1])this.put(m,m===S0||m===S1?k:i,0,-50,0,0,0,0,0);this.put(this.busWheel,i*2,0,-50,0,0,0,0,0);this.put(this.busWheel,i*2+1,0,-50,0,0,0,0,0);continue;}
      const P=net.pos(li,k,t),open=P.at!==null?1.15:0;
      this.put(this.busBody,i,P.x,0,P.z,P.ry);this.put(this.busWin,i,P.x,0,P.z,P.ry);this.put(this.busDoor,i,P.x-P.fx*open,0,P.z-P.fz*open,P.ry);
      this.put(this.busWheel,i*2,P.x+P.fx*3.4,.5,P.z+P.fz*3.4,P.ry);this.put(this.busWheel,i*2+1,P.x-P.fx*3.2,.5,P.z-P.fz*3.2,P.ry);
      const on=P.dir===0?S0:S1,off=P.dir===0?S1:S0;this.put(on,k,P.x,0,P.z,P.ry);this.put(off,k,0,-50,0,0,0,0,0);}});
    for(const m of this.busObjs)if(m.instanceMatrix)m.instanceMatrix.needsUpdate=true;
  }

  spawn(o,f,lat){
    const R=this.vr;o.v=R.chance(.5);const li=clampi(Math.round(((o.v?f.x:f.z)+1000)/125)+R.int(-1,1),0,16);
    o.line=(li-8)*125;o.dir=R.chance(.5)?1:-1;o.side=lat?(o.v?-o.dir:o.dir)*lat:(R.chance(.5)?1:-1)*6.5;
    o.s=(o.v?f.z:f.x)+(R.chance(.5)?1:-1)*R.range(60,160);o.bridge=this.city.bridges.includes(o.line);o.ph=R.range(0,6);o.on=true;
    o.li=li;if(!this.city.segOn(o.v,li,o.s)){o.on=false;o.s=9999;}   // nothing to walk or drive on here: try again next frame
  }
  /** Traffic lights: is the light green for traffic running north–south (v) or east–west? 24-second cycle. */
  green(v){const c=this.t%24;return v?c<10:(c>=12&&c<22);}
  amber(v){const c=this.t%24;return v?(c>=10&&c<12):c>=22;}
  moveActors(dt,f,hr,w){
    const rain=w==='heavyrain'?.3:w==='rain'?.55:1,wet=w==='rain'||w==='heavyrain',tr=traffic(hr),wantP=Math.round(this.peds.length*clamp(tr*rain,0,1)),wantC=Math.round(this.cars.length*clamp(tr,.08,1));
    const step=(o,sp,lat,i)=>{
      const px=o.v?o.line+o.side:o.s,pz=o.v?o.s:o.line+o.side;
      if(!o.on||Math.abs(o.s)>992||Math.hypot(px-f.x,pz-f.z)>185){this.spawn(o,f,lat);o.sp=sp();if(lat)this.carType(o,i);}
      if(lat){const nx=o.dir>0?Math.ceil((o.s+.01)/125)*125:Math.floor((o.s-.01)/125)*125,d=Math.abs(nx-o.s);o.stop=d>8.5&&d<13&&!this.green(o.v);if(o.stop)return;}   // cars wait at red lights
      o.s+=o.dir*o.sp*dt;o.ph+=dt*o.sp*2.2*(o.cad||1);
      if(Math.abs(o.s)<=992&&!this.city.segOn(o.v,o.li,o.s)){if(lat)o.on=false;else{o.dir=-o.dir;o.s+=o.dir*o.sp*dt*2;}}
    };
    for(let i=0;i<this.peds.length;i++){const o=this.peds[i];
      if(i>=wantP){o.on=false;for(const m of this.pedM)this.put(m,i,0,-50,0,0,0,0,0);continue;}
      step(o,()=>this.vr.range(2.6,4.4)*o.slow,0,i);
      const x=o.v?o.line+o.side:o.s,z=o.v?o.s:o.line+o.side,ry=o.v?(o.dir>0?0:Math.PI):(o.dir>0?Math.PI/2:-Math.PI/2),y=Math.abs(Math.sin(o.ph))*o.bob,h=o.h,b=o.b*h,sw=Math.sin(o.ph)*.55,cx=Math.cos(ry),sx=Math.sin(ry);
      this.put2(this.pedT,i,x,y,z,ry,o.lean,b,h,b);this.put2(this.pedH,i,x,y,z,ry,0,h,h,h);this.put2(this.pedHair,i,x,y,z,ry,0,h,h,h);
      this.put2(this.pedLL,i,x-cx*.11*h,y+.86*h,z+sx*.11*h,ry,sw,h,h,h);this.put2(this.pedLR,i,x+cx*.11*h,y+.86*h,z-sx*.11*h,ry,-sw,h,h,h);
      if(o.acc===1)this.put2(this.pedAcc,i,x+cx*.3*h,y+.72*h,z-sx*.3*h,ry,sw*.3,.1,.34,.3);            // shoulder bag
      else if(o.acc===2)this.put2(this.pedAcc,i,x+cx*.2*h+sx*.08,y+1.62*h,z-sx*.2*h+cx*.08,ry,0,.03,.14,.08);   // phone to the ear
      else if(o.acc===3)this.put2(this.pedAcc,i,x+cx*.28*h+sx*.18,y+1.05*h,z-sx*.28*h+cx*.18,ry,0,.08,.13,.08);  // coffee
      else this.put(this.pedAcc,i,0,-50,0,0,0,0,0);
      if(wet&&i%4!==0&&o.acc!==0||w==='snow'&&i%3===0)this.put2(this.pedUmb,i,x,y,z,ry,0,h,h,h);else this.put(this.pedUmb,i,0,-50,0,0,0,0,0);}
    const flash=Math.floor(this.t*5)%2,col=this.tmp;
    for(let i=0;i<this.cars.length;i++){const o=this.cars[i];
      if(i>=wantC){o.on=false;for(const m of this.carM)this.put(m,i,0,-50,0,0,0,0,0);for(let k=0;k<4;k++)this.put(this.carWheel,i*4+k,0,-50,0,0,0,0,0);continue;}
      step(o,()=>this.vr.range(9,14),2.2,i);
      const x=o.v?o.line+o.side:o.s,z=o.v?o.s:o.line+o.side,ry=o.v?(o.dir>0?0:Math.PI):(o.dir>0?Math.PI/2:-Math.PI/2),fx=Math.sin(ry),fz=Math.cos(ry);
      this.put(this.carBody,i,x,0,z,ry,o.sx,o.sy,o.sz);this.put(this.carCab,i,x,0,z,ry,o.cab,o.cab,o.cab);
      this.put(this.carLights,i,x,0,z,ry,o.sx,1,o.sz);this.put(this.carTail,i,x,0,z,ry,o.sx,1,o.sz);this.put(this.carBeam,i,x,0,z,ry);
      if(o.bar){this.put(this.carBar,i,x,o.cab?0:.95*o.sy-.5,z,ry);if(o.type!=='taxi'){col.setHex(flash?0xff2020:0x2040ff);this.carBar.setColorAt(i,col);this.carBar.instanceColor.needsUpdate=true;}}else this.put(this.carBar,i,0,-50,0,0,0,0,0);
      for(let k=0;k<4;k++){const a=(k<2?1:-1)*1.3*o.sz,s=(k%2?1:-1)*.86*o.sx;this.put(this.carWheel,i*4+k,x+fx*a+fz*s,.33,z+fz*a-fx*s,ry);}
      o.x=x;o.z=z;o.fx=fx;o.fz=fz;}
    for(const m of this.pedM)m.instanceMatrix.needsUpdate=true;for(const m of this.carM)m.instanceMatrix.needsUpdate=true;this.carWheel.instanceMatrix.needsUpdate=true;
  }
  /** env: {hour,weather,season,temp,isOpen?(id)}; cam: camera; focus: Vector3 the world centres on. */
  update(dt,env,cam,focus){
    this.t+=dt;const hr=env.hour,w=env.weather,c=this.cur,MU=THREE.MathUtils;
    const el=Math.sin((hr-6)/12*Math.PI),dayF=MU.smoothstep(el,-.12,.22),nightF=1-dayF;this.dayF=dayF;this.nightF=nightF;this.el=el;
    const T={cloud:{clear:.05,overcast:.65,rain:.8,heavyrain:.92,wind:.3,fog:.7,snow:.75}[w],fog:{clear:.0012,overcast:.0018,rain:.0032,heavyrain:.0055,wind:.0012,fog:.013,snow:.0045}[w]+nightF*.0006,rain:w==='rain'?.55:w==='heavyrain'?1:0,snowf:w==='snow'?1:0,wet:w==='rain'||w==='heavyrain'?1:0};
    const k=Math.min(1,dt*.5);for(const key in T)c[key]+=(T[key]-c[key])*(key==='wet'?Math.min(1,dt*.1):k);
    const top=this.cTop.setHex(0x05070f).lerp(this.tmp.setHex(0x4f7fb5),dayF),hor=this.cHor.setHex(0x0d121d).lerp(this.tmp.setHex(0xb4c4d2),dayF);
    const dusk=(1-MU.smoothstep(Math.abs(el),0,.3))*(el>-.2?1:0);hor.lerp(this.tmp.setHex(0xd98a5a),dusk*.7*(1-c.cloud));
    this.tmp.setHex(0x8b9299).multiplyScalar(.1+.9*dayF);top.lerp(this.tmp,c.cloud*.85);hor.lerp(this.tmp,c.cloud*.7);
    if(env.season===1)hor.lerp(this.tmp.setHex(0xa8bcd8).multiplyScalar(.15+.85*dayF),.25);
    const SK=this.city.map.sky,B=this.city.map.barrier;if(SK){const kk=SK.mix*(1-c.cloud*.6);top.lerp(this.tmp.setHex(SK.top).multiplyScalar(.06+.94*dayF),kk);hor.lerp(this.tmp.setHex(SK.hor).multiplyScalar(.06+.94*dayF),kk);}
    this.skyMat.uniforms.top.value.copy(top);this.skyMat.uniforms.bot.value.copy(hor);this.scene.fog.color.copy(hor);
    this.scene.fog.density=c.fog*(SK&&SK.fog||1)*(1+(B.water&&this.city.band!==null?.9*clamp(1-Math.abs(focus.z-(this.city.river.z0+this.city.river.z1)/2)/260,0,1):0));
    if(this.terrain)this.terrain.update(dt,env,focus,cam);
    const ang=(hr-6)/12*Math.PI,dir=this.dir.set(Math.cos(ang),Math.sin(ang),.35).normalize();
    this.sun.intensity=2.8*dayF*(1-c.cloud*.75);this.sun.color.setHex(0xffc890).lerp(this.tmp.setHex(0xfff4e6),clamp(el*2,0,1));
    this.sun.position.copy(focus).addScaledVector(dir,160);this.sun.target.position.copy(focus);if(this.shadows)this.sun.castShadow=dayF>.05;
    this.hemi.intensity=.34+1.0*dayF*(1-c.cloud*.3);this.hemi.color.copy(top).lerp(this.tmp.setHex(0xffffff),.45);
    this.dome.position.copy(cam.position);this.stars.position.copy(cam.position);this.stars.material.opacity=nightF*(1-c.cloud);
    this.sunMesh.position.copy(cam.position).addScaledVector(dir,1380);this.sunMesh.visible=el>-.08&&c.cloud<.7;
    this.moonMesh.position.copy(cam.position).addScaledVector(dir,-1380);this.moonMesh.visible=el<.08&&c.cloud<.8;
    // windows come on a few buildings at a time through dusk, and go dark in stages through the night
    this.winMats.forEach((m,k)=>{const h2=(hr+12)%24,on=clamp((h2-(4.9+k*.3))/.5,0,1),off=clamp(((10.4+k*.9)-h2)/1.2,.12,1);m.emissiveIntensity=Math.max(nightF*.1,on*off*.95)*(h2>4.5&&h2<19?1:0);});this.clockMat.emissiveIntensity=nightF*.9;
    this.headMat.emissiveIntensity=nightF*2.2;this.poolMat.opacity=nightF*.5;
    this.lampT-=dt;if(this.lampT<=0){this.lampT=.4;let bd=1e9,b=null;for(const l of this.city.lights){const d=(l.x-focus.x)**2+(l.z-focus.z)**2;if(d<bd){bd=d;b=l;}}if(b)this.lamp.position.set(b.x,5.2,b.z);
      if(env.isOpen)for(const id in this.svcLamps)this.svcLamps[id].color.setHex(env.isOpen(id)?0x66cc88:0xaa4a3a);}
    this.lamp.intensity=nightF*70;
    const wetK=lerp(1,.6,c.wet);for(const m of [this.roadMat,this.xMat]){m.roughness=lerp(.95,.28,c.wet);m.color.setScalar(wetK);}this.blockMat.color.setScalar(lerp(1,.8,c.wet));
    this.snow=clamp(this.snow+(c.snowf>.5?dt*.02:-dt*(env.temp>2?.012:.002)),0,1);this.snowMat.opacity=Math.max(this.snow*.85,this.city.map.snow?this.city.map.snow[env.season]:0);
    this.treeUpdate(env,focus);
    const lit=hr>=17||hr<2;this.flame.visible=lit;this.flame.scale.y=1+.2*Math.sin(this.t*13);this.fireLight.intensity=lit?60*(.8+.2*Math.sin(this.t*11)+.1*Math.sin(this.t*23)):0;
    this.waterTex.offset.x+=dt*.012;this.waterTex.offset.y+=dt*.02;this.carLightMat.color.setScalar(.15+nightF*.85);this.carTailMat.color.setRGB(.25+nightF*.6,.03,.03);this.beamMat.opacity=nightF*.3;
    // rain and snow follow the camera
    this.rain.visible=c.rain>.03;
    if(this.rain.visible){const P=this.rainP,B=this.rainB,n=Math.floor(this.rainN*c.rain);for(let i=0;i<n;i++){B[i*3+1]-=30*dt;if(B[i*3+1]<0)B[i*3+1]+=22;const x=B[i*3],y=B[i*3+1],z=B[i*3+2];P[i*6]=x;P[i*6+1]=y;P[i*6+2]=z;P[i*6+3]=x+(w==='heavyrain'?1.1:w==='wind'?.8:.22);P[i*6+4]=y+.9;P[i*6+5]=z;}
      this.rain.geometry.setDrawRange(0,n*2);this.rain.geometry.attributes.position.needsUpdate=true;this.rain.position.set(cam.position.x,Math.max(0,cam.position.y-8),cam.position.z);}
    this.flakes.visible=c.snowf>.03;
    if(this.flakes.visible){const P=this.snowP,n=Math.floor(this.snowN*c.snowf);for(let i=0;i<n;i++){P[i*3+1]-=1.8*dt;P[i*3]+=Math.sin(this.t+i)*.4*dt;if(P[i*3+1]<0)P[i*3+1]+=20;}
      this.flakes.geometry.setDrawRange(0,n);this.flakes.geometry.attributes.position.needsUpdate=true;this.flakes.position.set(cam.position.x,Math.max(0,cam.position.y-6),cam.position.z);}
    for(const id in this.npcs){const N=this.npcs[id],H=NPCS[id].hours;N.on=H[0]<H[1]?hr>=H[0]&&hr<H[1]:hr>=H[0]||hr<H[1];N.fig.g.visible=N.on;
      if(N.on){const dx=focus.x-N.x,dz=focus.z-N.z;if(dx*dx+dz*dz<64)N.fig.g.rotation.y=Math.atan2(dx,dz);N.fig.aL.rotation.x=Math.sin(this.t*.8+N.x)*.06;N.fig.aR.rotation.x=-N.fig.aL.rotation.x;}}
    this.moveActors(dt,focus,hr,w);
    this.busWinMat.emissiveIntensity=nightF*.9;this.updateBuses(env.net,env.t,env.ride);
    if(this.detail)this.detail.update(dt,env,cam,focus);this.life.update(dt,env,cam,focus);
  }

  dispose(){this.scene.traverse(o=>{if(o.geometry)o.geometry.dispose();const m=o.material;if(m)for(const x of Array.isArray(m)?m:[m]){for(const k of ['map','emissiveMap'])if(x[k])x[k].dispose();x.dispose();}});}
}
