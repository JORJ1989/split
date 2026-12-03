/** Turns an interior layout (interiors.js) into a lit Three.js scene. Each interior is its own scene, so entering one never costs outdoor frame time. */
import * as THREE from 'three';
import {RNG} from './core.js';
import {makeFigure} from './figures.js';
import {pose} from './poses.js';

const FACES=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]];
/** Merge axis-aligned boxes [x,y,z,w,h,d,colour] into one geometry with vertex colours (one draw call). */
function boxesGeo(list){
  const P=[],N=[],C=[],I=[],col=new THREE.Color();
  for(const [x,y,z,w,h,d,c] of list){
    col.setHex(c);const H=[w/2,h/2,d/2];
    for(const n of FACES){
      const ax=n[0]?0:n[1]?1:2,pos=n[ax]>0;let u=ax===0?1:ax===1?2:0,v=ax===0?2:ax===1?0:1;if(!pos)[u,v]=[v,u];
      const base=P.length/3;
      for(const [a,b] of [[-1,-1],[1,-1],[1,1],[-1,1]]){const p=[x,y,z];p[ax]+=n[ax]*H[ax];p[u]+=a*H[u];p[v]+=b*H[v];P.push(p[0],p[1],p[2]);N.push(n[0],n[1],n[2]);C.push(col.r,col.g,col.b);}
      I.push(base,base+1,base+2,base,base+2,base+3);
    }
  }
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g.setAttribute('color',new THREE.Float32BufferAttribute(C,3));g.setIndex(I);return g;
}
const WALLS={};
function wallTex(kind){
  if(WALLS[kind])return WALLS[kind];
  const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d'),r=new RNG(kind.length*17+3);g.fillStyle='#fff';g.fillRect(0,0,128,128);
  if(kind==='paper'){for(let x=0;x<128;x+=16){g.fillStyle='rgba(0,0,0,.06)';g.fillRect(x,0,8,128);}g.fillStyle='rgba(0,0,0,.1)';for(let y=8;y<128;y+=32)for(let x=4;x<128;x+=32){g.beginPath();g.arc(x+(y%64?16:0),y,2.5,0,7);g.fill();}}
  else if(kind==='tile'){g.strokeStyle='rgba(0,0,0,.16)';g.lineWidth=1.5;for(let i=0;i<=128;i+=21.33){g.beginPath();g.moveTo(i,0);g.lineTo(i,128);g.moveTo(0,i);g.lineTo(128,i);g.stroke();}}
  else if(kind==='brick'){g.fillStyle='rgba(0,0,0,.14)';for(let y=0;y<128;y+=16){g.fillRect(0,y,128,2);for(let x=(y%32?16:0);x<128;x+=32)g.fillRect(x,y,2,16);}}
  else if(kind==='panel'){g.fillStyle='rgba(0,0,0,.1)';for(let x=0;x<128;x+=32)g.fillRect(x,0,2,128);g.fillStyle='rgba(0,0,0,.06)';g.fillRect(0,0,128,44);}
  else{g.fillStyle='rgba(0,0,0,.09)';g.fillRect(0,84,128,44);g.fillStyle='rgba(0,0,0,.2)';g.fillRect(0,82,128,2);}
  for(let i=0;i<120;i++){g.fillStyle='rgba(0,0,0,'+r.next()*.05+')';g.fillRect(r.next()*128,r.next()*128,r.next()*14,2);}
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;return WALLS[kind]=t;
}
const FLOORS={};
function floorTex(kind){
  if(FLOORS[kind])return FLOORS[kind];
  const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d'),r=new RNG(kind.length*31);
  const fill=s=>{g.fillStyle=s;g.fillRect(0,0,128,128);};
  if(kind==='wood'){fill('#8a6a4a');for(let y=0;y<128;y+=16){g.fillStyle='rgba(0,0,0,.18)';g.fillRect(0,y,128,1);for(let k=0;k<3;k++){g.fillStyle='rgba(255,255,255,'+r.next()*.06+')';g.fillRect(0,y+2+k*4,128,2);}g.fillStyle='rgba(0,0,0,.2)';g.fillRect((y*37)%128,y,1,16);}}
  else if(kind==='carpet'){fill('#5a6a7a');for(let i=0;i<1500;i++){g.fillStyle='rgba(255,255,255,'+r.next()*.07+')';g.fillRect(r.next()*128,r.next()*128,1,1);}}
  else if(kind==='checker'){for(let y=0;y<4;y++)for(let x=0;x<4;x++){g.fillStyle=(x+y)%2?'#e8e4dc':'#2a2a2e';g.fillRect(x*32,y*32,32,32);}}
  else if(kind==='concrete'){fill('#7a7874');for(let i=0;i<900;i++){g.fillStyle='rgba(0,0,0,'+r.next()*.1+')';g.fillRect(r.next()*128,r.next()*128,2,2);}g.strokeStyle='rgba(0,0,0,.25)';g.beginPath();g.moveTo(0,64);g.lineTo(128,58);g.stroke();}
  else if(kind==='stone'){fill('#c8c4bc');g.strokeStyle='rgba(0,0,0,.12)';for(let i=0;i<=128;i+=64){g.beginPath();g.moveTo(i,0);g.lineTo(i,128);g.moveTo(0,i);g.lineTo(128,i);g.stroke();}}
  else if(kind==='lino'){fill('#b8b4a4');for(let i=0;i<500;i++){g.fillStyle='rgba(0,0,0,'+r.next()*.06+')';g.fillRect(r.next()*128,r.next()*128,3,1);}}
  else{fill('#d8d8d4');g.strokeStyle='rgba(0,0,0,.14)';for(let i=0;i<=128;i+=32){g.beginPath();g.moveTo(i,0);g.lineTo(i,128);g.moveTo(0,i);g.lineTo(128,i);g.stroke();}}
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;return FLOORS[kind]=t;
}

/** Build the scene for a layout. Returns {scene, update(dt,hour), dispose()}. */
export function buildInterior(k){
  const scene=new THREE.Scene();scene.background=new THREE.Color(0x0a0b0d);
  const solidM=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.85}),glowM=new THREE.MeshBasicMaterial({vertexColors:true,toneMapped:false});
  const mesh=new THREE.Mesh(boxesGeo(k.boxes),solidM);mesh.receiveShadow=true;scene.add(mesh);
  if(k.glow.length)scene.add(new THREE.Mesh(boxesGeo(k.glow),glowM));
  const ft=floorTex(k.floor).clone();ft.needsUpdate=true;ft.repeat.set(k.W/2.5,k.D/2.5);
  const floor=new THREE.Mesh(new THREE.PlaneGeometry(k.W,k.D),new THREE.MeshStandardMaterial({map:ft,roughness:.8}));floor.rotation.x=-Math.PI/2;scene.add(floor);
  // wall finish: wallpaper, tiles, paint, brick or panelling, tinted with the room's wall colour
  const wt=wallTex(k.wallTex),wallM=new THREE.MeshStandardMaterial({map:wt,color:k.wallCol,roughness:.95});
  const wallP=(w,x,y,z,ry)=>{const g=new THREE.PlaneGeometry(w,k.H),uv=g.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*w/2.4,uv.getY(i)*k.H/2.4);const m=new THREE.Mesh(g,wallM);m.position.set(x,y,z);m.rotation.y=ry;m.receiveShadow=true;scene.add(m);};
  wallP(k.W,0,k.H/2,-k.D/2+.008,0);wallP(k.D,-k.W/2+.008,k.H/2,0,Math.PI/2);wallP(k.D,k.W/2-.008,k.H/2,0,-Math.PI/2);
  // windows show the sky outside: blue by day, orange at dusk, dark at night
  const winM=new THREE.MeshBasicMaterial({color:0xa8d0f0,toneMapped:false}),wc0=new THREE.Color(),wc1=new THREE.Color();
  for(const [x,y,z,w,h] of k.wins){const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),winM);m.position.set(x,y,z);m.rotation.y=x<0?Math.PI/2:-Math.PI/2;scene.add(m);}
  // the street door, on a hinge
  const hinge=new THREE.Group();hinge.position.set(k.door.x,0,k.door.z);const leaf=new THREE.Mesh(new THREE.BoxGeometry(k.door.w,2.32,.06),new THREE.MeshStandardMaterial({color:0x5a4030,roughness:.7}));leaf.position.set(k.door.w/2,1.16,0);hinge.add(leaf);
  const knob=new THREE.Mesh(new THREE.BoxGeometry(.06,.06,.14),new THREE.MeshStandardMaterial({color:0xc8b060,metalness:.6,roughness:.4}));knob.position.set(k.door.w-.14,1.05,0);hinge.add(knob);scene.add(hinge);hinge.rotation.y=1.6;
  const hemi=new THREE.HemisphereLight(0xfff8f0,0x504a44,1.15*k.dim);scene.add(hemi);
  const pts=k.lights.slice(0,3).map(L=>{const p=new THREE.PointLight(L.col,L.i*Math.min(140,k.W*k.D*.55),Math.max(k.W,k.D)*1.2,1.6);p.position.set(L.x,L.y,L.z);scene.add(p);return p;});
  for(const f of k.figs){
    const F=makeFigure(f.look);F.g.position.set(f.x,0,f.z);F.g.rotation.y=f.ry;F.hat.visible=!!f.look.hat;
    if(f.sit){const r=pose(F,'sit',0,.45);F.g.position.y=r.y*(f.look.height||1);}
    f.F=F;scene.add(F.g);
  }
  let t=0;const base=pts.map(p=>p.intensity),PI=Math.PI;
  const staff=k.figs.filter(f=>f.role&&!f.sit);for(const f of staff){f.cur=f.ry;f.gt=0;}
  // queues: people shuffle forward, the one at the front steps away, and a new one joins the back
  const queues=k.queues.map(q=>{
    const figs=q.looks.map(l=>{const F=makeFigure(l);F.hat.visible=!!l.hat;scene.add(F.g);return F;});
    const Q={n:q.n,hx:q.hx,hz:q.hz,ry:Math.atan2(-q.dx,-q.dz),t:0,j:null,
      slot(s){return {x:q.hx+q.dx*s,z:q.hz+q.dz*s};},
      ph(){return Q.j?[Math.min(Q.j.t/Q.j.dur,1)*q.n,.5]:[Q.t/4,.3];},
      f(){const [p,w]=Q.ph(),fr=p-Math.floor(p),u=Math.max(0,(fr-(1-w))/w);return u*u*(3-2*u);},
      moving(){const u=Q.f();return u>.02&&u<.98;},
      /** Where you stand while you are in this queue (0 = at the front). */
      playerSlot(){const [p]=Q.ph();return Math.max(0,q.n-Math.floor(p)-Q.f());},
      join(dur){Q.j={t:0,dur:Math.max(.5,dur)};},release(){Q.j=null;Q.t=0;},
      update(dt){
        if(Q.j)Q.j.t+=dt;else Q.t+=dt;const [p]=Q.ph(),bs=Math.floor(p),u=Q.f(),mv=Q.moving();
        figs.forEach((F,i)=>{const s=Q.j?i-bs-u:(((i-bs)%q.n)+q.n)%q.n-u;
          if(s<=-1){F.g.visible=false;return;}F.g.visible=true;
          const x=s<0?q.hx-q.dz*-s*1.5:q.hx+q.dx*s,z=s<0?q.hz+q.dx*-s*1.5:q.hz+q.dz*s;
          pose(F,mv?'walk':'queue',t+i*1.7);F.g.position.set(x,0,z);F.g.rotation.y=s<0?Q.ry+PI/2:Q.ry;});
      }};
    return Q;});
  return {scene,
    queues,
    /** The nearest member of staff reaches out, as if handing something over. */
    give(pp){let b=null,bd=25;for(const f of staff){const d=(f.x-pp.x)**2+(f.z-pp.z)**2;if(d<bd){bd=d;b=f;}}if(b)b.gt=1.1;},
    update(dt,hr,pp){
      t+=dt;const out=k.svc==='shelter'&&(hr>=22||hr<5.5);
      hemi.intensity=1.15*k.dim*(out?.25:1);
      pts.forEach((p,i)=>{let v=base[i]*(out?.15:1);if(k.flicker&&i===0&&Math.sin(t*23)+Math.sin(t*7.3)>1.7)v*=.35;p.intensity=v;});
      for(const f of k.figs){if(f.sit)f.F.head.rotation.y=.35*Math.sin(t*.4+f.x*3);else f.F.aL.rotation.x=Math.sin(t*.9+f.x)*.06;}
      // staff turn to face you when you come close, and turn back when you leave
      for(const f of staff){let tg=f.ry;if(pp){const dx=pp.x-f.x,dz=pp.z-f.z;if(dx*dx+dz*dz<25)tg=Math.atan2(dx,dz);}
        let d=tg-f.cur;d=Math.atan2(Math.sin(d),Math.cos(d));f.cur+=d*Math.min(1,dt*5);f.F.g.rotation.y=f.cur;
        if(f.gt>0){f.gt-=dt;f.F.aR.rotation.x=-1.3*Math.sin(Math.max(0,1-f.gt/1.1)*PI);}else f.F.aR.rotation.x=0;}
      for(const Q of queues)Q.update(dt);
      // sky colour in the windows
      const el=Math.sin((hr-6)/12*Math.PI),dayK=Math.max(0,Math.min(1,(el+.1)/.3)),dusk=Math.max(0,1-Math.abs(el)*3.5);
      wc0.setHex(0x0c1424).lerp(wc1.setHex(0xa8d0f0),dayK).lerp(wc1.setHex(0xf0a060),dusk*.6);winM.color.copy(wc0);
      // the door swings open as you come up to it, and closes behind you
      const near=pp&&(pp.x-(k.door.x+k.door.w/2))**2+(pp.z-k.door.z)**2<6.5,tgt=near||t<1.3?1.6:0;hinge.rotation.y+=(tgt-hinge.rotation.y)*Math.min(1,dt*5);
    },
    dispose(){scene.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material&&o.material!==solidM&&o.material!==glowM&&!o.isSprite)o.material.dispose();});solidM.dispose();glowM.dispose();ft.dispose();}
  };
}
