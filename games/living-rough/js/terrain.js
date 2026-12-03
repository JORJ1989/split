/** What makes each map its own place: sea and quays, desert and mesas, forest and peaks, fields and hedges, car parks and a freeway. Scenery only; walking rules live in citygen. */
import * as THREE from 'three';
import {RNG,hash3,clamp} from './core.js';

export function buildTerrain(W){
  const c=W.city,M=c.map,K=M.scene;if(!K)return null;
  const R=new RNG(hash3(c.seed,909,3)),PI=Math.PI,N=16,C=125,sc=W.scene;
  const G={box:new THREE.BoxGeometry(1,1,1),cyl:new THREE.CylinderGeometry(.5,.5,1,10),tcyl:new THREE.CylinderGeometry(.34,.5,1,10),cone:new THREE.ConeGeometry(.5,1,8),sph:new THREE.SphereGeometry(.5,10,7)};
  const stdM=new THREE.MeshStandardMaterial({color:0xffffff,roughness:.95}),glowM=new THREE.MeshBasicMaterial({color:0xffffff}),far=[];
  const farMat=hex=>{const m=new THREE.MeshBasicMaterial({color:hex,fog:false});far.push({m,base:new THREE.Color(hex)});return m;};
  const L={},add=(geo,mat,x,y,z,sx,sy,sz,col,ry=0,rx=0)=>{const k=geo+'|'+mat;(L[k]=L[k]||[]).push([x,y,z,ry,sx,sy,sz,rx,col]);};
  const cells=f=>{const o=[];for(let bz=0;bz<N;bz++)for(let bx=0;bx<N;bx++)if(f(c.cell(bx,bz),bx,bz))o.push({bx,bz,x:(bx-8)*C+C/2,z:(bz-8)*C+C/2});return o;};
  const wild=cells(ch=>ch==='x'),is=(bx,bz,s)=>s.includes(c.cell(bx,bz));
  const flat=(x0,z0,x1,z1,col,y=-.08)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(x1-x0,z1-z0),new THREE.MeshStandardMaterial({color:col,roughness:1}));m.rotation.x=-PI/2;m.position.set((x0+x1)/2,y,(z0+z1)/2);m.receiveShadow=true;sc.add(m);return m;};
  const outer=col=>{flat(-4500,-4500,4500,-1000,col);flat(-4500,1000,4500,4500,col);flat(-4500,-1000,-1000,1000,col);flat(1000,-1000,4500,1000,col);};
  const ring=(n,r0,r1,fn)=>{for(let i=0;i<n;i++){const a=(i+R.range(-.3,.3))/n*PI*2,r=R.range(r0,r1);fn(Math.cos(a)*r,Math.sin(a)*r,i);}};
  const pick=a=>a[R.int(0,a.length-1)];
  const upd=[];let tex=null;
  const canvas=(w,h,draw)=>{const cv=document.createElement('canvas');cv.width=w;cv.height=h;draw(cv.getContext('2d'),w,h);const t=new THREE.CanvasTexture(cv);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;return t;};
  // a spire on the church
  if(M.spire&&c.services.church){const b=c.services.church.b,x=b.x-b.w/2+2.6,z=b.z-b.d/2+2.6;add('box','std',x,(b.h+7)/2,z,4.4,b.h+7,4.4,0xa8a294);add('cone','std',x,b.h+7+5.5,z,6.2,11,6.2,K==='mountain'?0xe6eaee:0x4a5258,PI/4);add('box','std',x,b.h+7+11.6,z,.15,1.6,.15,0x33363a);add('box','std',x,b.h+7+11.9,z,.7,.15,.15,0x33363a);}

  if(K==='port'){
    tex=canvas(128,128,(g,w,h)=>{g.fillStyle='#808080';g.fillRect(0,0,w,h);const r=new RNG(5);for(let i=0;i<300;i++){g.fillStyle='rgba('+(r.next()<.5?'255,255,255':'0,0,0')+','+(r.next()*.3)+')';g.fillRect(r.next()*w,r.next()*h,6+r.next()*22,1.5);}});tex.repeat.set(220,220);
    const sea=new THREE.Mesh(new THREE.PlaneGeometry(9000,9000),new THREE.MeshStandardMaterial({color:M.barrier.color,roughness:.2,metalness:.45,bumpMap:tex,bumpScale:.7}));sea.rotation.x=-PI/2;sea.position.y=-1;sc.add(sea);
    flat(-4500,-4500,750,-1000,M.outer);flat(-4500,-1000,-1000,640,M.outer);
    c.gullAt={x:150,z:330};
    const boat=(x,z,ry,s)=>{const col=pick([0xf0f0ec,0x2a5a8a,0xa83a2a,0x2a6a4a,0xe8c040,0x1a2a3a]);add('box','std',x,-.55,z,2.6*s,1.2*s,7.5*s,col,ry);add('box','std',x-Math.sin(ry)*1.2*s,.5*s,z-Math.cos(ry)*1.2*s,1.8*s,1.3*s,2.4*s,0xf4f2ea,ry);add('cyl','std',x+Math.sin(ry)*.8*s,2.6*s,z+Math.cos(ry)*.8*s,.12,5*s,.12,0x5a4a3a);};
    for(const q of cells(ch=>ch!=='w'&&ch!==' ')){const x0=q.x-C/2,z0=q.z-C/2,S=is(q.bx,q.bz+1,'w'),E=is(q.bx+1,q.bz,'w'),built=!is(q.bx,q.bz,'x');
      if(S){add('box','std',q.x,-.55,z0+C+8.6,C,1.7,.9,0x77756f);for(let x=x0+6;x<x0+C;x+=12)add('cyl','std',x,.35,z0+C+8.2,.45,.7,.45,0x2a2c30);}
      if(E){add('box','std',x0+C+8.6,-.55,q.z,.9,1.7,C,0x77756f);for(let z=z0+6;z<z0+C;z+=12)add('cyl','std',x0+C+8.2,.35,z,.45,.7,.45,0x2a2c30);}
      if(S&&built)for(const ox of [-30,30]){const px=q.x+ox,pz=z0+C+9;add('box','std',px,-.15,pz+29,4.6,.4,58,0x6a5a48);for(let k=0;k<6;k++)for(const sx of [-2,2])add('cyl','std',px+sx,-1.2,pz+4+k*10,.5,3,.5,0x4a3d30);
        for(const sd of [-1,1])if(R.chance(.75))boat(px+sd*4.4,pz+R.range(14,48),R.chance(.5)?0:PI,R.range(.8,1.25));}
      if(E&&built){const pz=q.z+R.range(-25,25),px=x0+C+9;add('box','std',px+24,-.15,pz,48,.4,4.6,0x6a5a48);for(let k=0;k<5;k++)for(const sz of [-2,2])add('cyl','std',px+4+k*10,-1.2,pz+sz,.5,3,.5,0x4a3d30);
        for(const sd of [-1,1])if(R.chance(.7))boat(px+R.range(12,40),pz+sd*4.4,PI/2,R.range(.8,1.25));}
      if(is(q.bx,q.bz,'i')&&(S||E)&&R.chance(.7)){const gx=S?q.x+R.range(-40,40):x0+C+5,gz=S?z0+C+5:q.z+R.range(-40,40),ry=S?0:PI/2;   // a dock crane reaching over the water
        for(const o of [-4,4])add('box','std',gx+(S?o:0),12,gz+(S?0:o),1.1,24,1.1,0xc8782a);add('box','std',gx+(S?0:12),24.5,gz+(S?12:0),S?9.5:34,1.4,S?34:9.5,0xc8782a);add('box','std',gx+(S?0:6),22.6,gz+(S?6:0),3,2.4,3,0xe8e4d8);add('box','std',gx+(S?0:22),17,gz+(S?22:0),.12,14,.12,0x2a2c30);}
    }
    // the ferry, a freighter riding at anchor, and marker buoys
    {const d=cells((ch,bx,bz)=>ch==='d'&&is(bx+1,bz,'w'))[0];if(d){const x=d.x+C/2+26,z=d.z;add('box','std',x,.6,z,11,4.4,52,0xf2f0ea);add('box','std',x,4.2,z-3,8.5,3.4,30,0xe2e4e6);add('box','std',x,-.9,z,11.2,1.4,52.4,0x1f3a5a);add('cyl','std',x,8,z-8,2.6,5,2.6,0xc0392b);add('box','std',x,6.4,z+9,7,1.6,6,0xf2f0ea);}}
    {const x=820,z=1400;add('box','std',x,.5,z,16,6,110,0x2a3038);add('box','std',x,7,z+42,14,10,14,0xe8e4d8);for(let i=0;i<14;i++)add('box','std',x+pick([-4,0,4]),4.8+R.int(0,2)*2.6,z-44+i*5.5,3.8,2.6,5,pick([0xa83a2a,0x2a5a8a,0x2a6a4a,0xc8782a,0xd8d0c0]));}
    for(let i=0;i<10;i++){const a=R.range(.2,1.4),r=R.range(500,1300),x=Math.cos(a)*r+100,z=Math.sin(a)*r+250;if(c.cell(Math.floor((x+1000)/C),Math.floor((z+1000)/C))==='w'||Math.abs(x)>1000||Math.abs(z)>1000){add('cyl','std',x,-.2,z,1.3,1.8,1.3,i%2?0xc0392b:0x2a7a4a);add('cone','std',x,1.4,z,.9,1.6,.9,i%2?0xc0392b:0x2a7a4a);}}
    // lighthouse on the headland
    {const h=cells((ch,bx,bz)=>ch==='x'&&(is(bx+1,bz,'w')||is(bx,bz+1,'w'))).sort((a,b)=>a.bz-b.bz||b.bx-a.bx)[0];if(h){const x=h.x+20,z=h.z-10;add('tcyl','std',x,13,z,6.4,26,6.4,0xf2f0ea);add('cyl','std',x,17,z,5.3,4.5,5.3,0xc0392b);add('cyl','std',x,27,z,5.6,.5,5.6,0x2a2c30);add('cyl','glow',x,28.6,z,3,2.6,3,0xfff0b0);add('cone','std',x,31.2,z,4.2,2.6,4.2,0xc0392b);add('box','std',x+8,2.2,z+3,7,4.4,6,0xf2f0ea);add('cone','std',x+8,5.6,z+3,10.5,2.6,10.5,0x4a5258,PI/4);
      const beam=new THREE.Mesh(new THREE.ConeGeometry(9,150,10,1,true),new THREE.MeshBasicMaterial({color:0xfff2c0,transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide}));beam.geometry.rotateX(-PI/2);beam.geometry.translate(0,0,-75);const piv=new THREE.Group();piv.position.set(x,28.6,z);piv.add(beam);sc.add(piv);upd.push(dt=>{piv.rotation.y+=dt*.5;beam.material.opacity=W.nightF*.16;});}}
    for(const q of wild){for(let i=0;i<34;i++)add('cone','std',q.x+R.range(-52,52),.45,q.z+R.range(-52,52),.5,R.range(.7,1.3),.5,pick([0x8a9a5a,0x7a8a4a,0xa8a868]));for(let i=0;i<4;i++)add('sph','std',q.x+R.range(-50,50),.2,q.z+R.range(-50,50),R.range(1,2.6),R.range(.6,1.2),R.range(1,2.6),0x8a8a84);}
    const isl=farMat(0x4a5a58);for(const [x,z,r,h] of [[2300,1300,520,110],[1500,2400,420,150],[2700,200,380,80],[500,2700,600,90],[2500,2500,480,170]])(L['cone|isl']=L['cone|isl']||[]).push([x,h/2-2,z,0,r*2,h,r*2]);
    L._m={isl};
  }

  if(K==='desert'){
    outer(M.outer);
    for(const q of wild){
      for(let i=R.int(1,4);i>0;i--){const x=q.x+R.range(-52,52),z=q.z+R.range(-52,52),h=R.range(2.6,5.6),g=pick([0x4a7a4a,0x55804a,0x446a40]);add('cyl','std',x,h/2,z,.7,h,.7,g);add('sph','std',x,h,z,.7,.7,.7,g);
        for(const sd of [-1,1])if(R.chance(.65)){const ay=R.range(.9,h*.55),al=R.range(1,2);add('box','std',x+sd*.7,ay,z,1,.42,.42,g);add('cyl','std',x+sd*1.15,ay+al/2,z,.46,al,.46,g);add('sph','std',x+sd*1.15,ay+al,z,.46,.46,.46,g);}}
      for(let i=0;i<5;i++)add('sph','std',q.x+R.range(-55,55),.15,q.z+R.range(-55,55),R.range(.8,3.4),R.range(.5,1.8),R.range(.8,3),pick([0xa86a48,0xb88058,0x9a6040,0xc09068]));
      for(let i=0;i<12;i++)add('sph','std',q.x+R.range(-58,58),.22,q.z+R.range(-58,58),R.range(.7,1.5),R.range(.4,.8),R.range(.7,1.5),pick([0x7a8050,0x8a8a58,0x6a7048]));
      if(R.chance(.16)){const x=q.x+R.range(-30,30),z=q.z+R.range(-30,30),r=R.range(9,20),h=R.range(5,13);add('cyl','std',x,h/2,z,r*2,h,r*2,0xa85a3a);add('cone','std',x,h*.3,z,r*3,h*.6,r*3,0xb8855a);}   // a rock outcrop
    }
    const mesa=farMat(0xa85a3a),cap=farMat(0xc8804e),talus=farMat(0xb89068),MS=[];
    ring(15,1450,1900,(x,z)=>{const r=R.range(170,420),h=R.range(130,300);MS.push([x,z,r,h]);});
    for(const [x,z,r,h] of MS){(L['cyl|mesa']=L['cyl|mesa']||[]).push([x,h/2,z,R.next()*6,r*2,h,r*2*R.range(.6,1)]);(L['cyl|cap']=L['cyl|cap']||[]).push([x,h+h*.04,z,0,r*1.9,h*.08,r*1.9*.8]);(L['cone|talus']=L['cone|talus']||[]).push([x,h*.25,z,0,r*3.3,h*.5,r*3]);}
    L._m={mesa,cap,talus};
    // telegraph poles and billboards along the highway
    for(let x=-990;x<=990;x+=45){add('cyl','std',x,4,9.6,.22,8,.22,0x5a4a3a);add('box','std',x,7.5,9.6,.14,.14,2.2,0x5a4a3a);}
    for(const o of [-.9,.9])add('box','std',0,7.55,9.6+o,1980,.03,.03,0x1a1a1a);
    for(let x=-900;x<=900;x+=300){const z=-13;if(c.cell(Math.floor((x+1000)/C),7)!=='x')continue;for(const o of [-3.4,3.4])add('cyl','std',x+o,3.2,z,.3,6.4,.3,0x4a4038);add('box','glow',x,8.3,z,9.5,4.2,.4,pick([0xd8c060,0xc8503a,0x3a8ab8,0xe8e0d0]));add('box','std',x,8.3,z-.25,9.9,4.6,.2,0x3a3028);}
    if(c.services.gas){const s=c.services.gas;add('cyl','std',s.x+s.face*4,10,s.z+10,.5,20,.5,0x8a8f96);add('box','glow',s.x+s.face*4,21.5,s.z+10,6.5,3.6,.7,0xd8402a);add('box','glow',s.x+s.face*4,18.4,s.z+10,5,1.6,.6,0xf2e8c0);}
    // tumbleweed
    const tw=W.inst(new THREE.IcosahedronGeometry(.5,1),new THREE.MeshStandardMaterial({color:0x8a7448,roughness:1,wireframe:true}),12,false),TW=[];for(let i=0;i<12;i++)TW.push({x:R.range(-90,90),z:R.range(-90,90),v:R.range(2.5,6),p:R.next()*6,s:R.range(.8,1.5)});
    upd.push((dt,env,f)=>{const k=env.weather==='wind'?2.6:1;TW.forEach((t,i)=>{t.x+=t.v*k*dt;t.p+=dt*t.v*k;if(t.x>95){t.x=-95;t.z=R.range(-90,90);}W.put2(tw,i,f.x+t.x,.5*t.s+Math.abs(Math.sin(t.p*1.3))*.5,f.z+t.z,0,-t.p,t.s,t.s,t.s);});tw.instanceMatrix.needsUpdate=true;});
  }

  if(K==='mountain'){
    outer(M.outer);if(W.water)W.water.position.y=-13;
    const rz0=c.river.z0,rz1=c.river.z1;for(const z of [rz0+.4,rz1-.4])add('box','std',0,-6.6,z,2100,13,1.2,0x6a707a);
    for(let i=0;i<70;i++){const x=R.range(-990,990),s=R.range(3,9);add('sph','std',x,-12.6,R.range(rz0+8,rz1-8),s,s*.6,s*.9,pick([0xdce8f0,0x9aa4ae,0xc4d4e0]));}
    for(const bx of c.bridges)for(const z of [rz0+18,rz1-18])add('box','std',bx,-6.8,z,3,12.6,3,0x5a5f66);
    const rock=farMat(0x6a7482),rock2=farMat(0x566270),snow=farMat(0xf2f6fa),wood=farMat(0x35523e);
    ring(17,1500,1880,(x,z,i)=>{const r=R.range(380,640),h=R.range(430,820),k=i%2?'rock':'rock2';(L['cone|'+k]=L['cone|'+k]||[]).push([x,h/2-6,z,R.next()*6,r*2,h,r*2]);(L['cone|snow']=L['cone|snow']||[]).push([x,h*.74-6,z,R.next()*6,r*1.06,h*.53,r*1.06]);});
    ring(22,1180,1330,(x,z)=>{if(z<-900&&Math.abs(x)<420)return;const r=R.range(260,420),h=R.range(120,240);(L['cone|wood']=L['cone|wood']||[]).push([x,h/2-8,z,R.next()*6,r*2,h,r*2]);});
    // the ski hill north of Lift Village: piste, lift line and moving chairs
    const th=.42,tan=Math.tan(th),run=870,gy=z=>z<-1000?(-z-1000)*tan:0,piste=farMat(0xf6f9fc),steel=farMat(0x4f555c);
    (L['box|piste']=L['box|piste']||[]).push([0,run*tan/2-1.5,-1000-run/2,0,250,2,run/Math.cos(th),th],[330,run*tan/2-2,-1000-run/2,0,120,2,run/Math.cos(th),th]);
    const lx=70,za=-940,zb=-1000-run+30,ya=11,yb=gy(zb)+11,len=Math.hypot(zb-za,yb-ya),ang=Math.atan2(yb-ya,za-zb);
    for(let i=0;i<8;i++){const z=za+(zb-za)*i/7,y=gy(z);(L['box|steel']=L['box|steel']||[]).push([lx,y+5.5,z,0,.9,11,.9],[lx,y+11,z,0,5,.4,.5]);}
    for(const o of [-2,2])(L['box|steel']=L['box|steel']||[]).push([lx+o,(ya+yb)/2,(za+zb)/2,0,.08,.08,len,ang]);
    add('box','std',lx,3,za+12,9,6,12,0x5a4034);add('cone','std',lx,7.6,za+12,15,3.4,19,0xe6eaee,PI/4);
    const chairs=W.inst(G.box,new THREE.MeshBasicMaterial({color:0xc0392b,fog:false}),14,false),CH=[];for(let i=0;i<14;i++)CH.push(i/14);
    upd.push(dt=>{CH.forEach((u,i)=>{u=(u+dt*.012)%1;CH[i]=u;const up=u<.5,t=up?u*2:2-u*2;W.put(chairs,i,lx+(up?-2:2),ya+(yb-ya)*t-1.6,za+(zb-za)*t,0,1.7,1.5,.7);});chairs.instanceMatrix.needsUpdate=true;});
    L._m={rock,rock2,snow,wood,piste,steel};
    for(const q of wild)for(let i=0;i<3;i++)add('sph','std',q.x+R.range(-55,55),.3,q.z+R.range(-55,55),R.range(1.5,4),R.range(1,2.4),R.range(1.5,4),pick([0xe8eef2,0x8a929a,0xdfe6ea]));
  }

  if(K==='rural'){
    outer(M.outer);
    const CROP=[[0xc8ac48,'wheat'],[0x74983a,'grass'],[0x6a5038,'earth'],[0xd6c62e,'rape'],[0x86a644,'grass'],[0xa89a52,'stubble']];
    for(const q of wild){const n=R.int(2,3),alongX=R.chance(.5),w=104/n;
      for(let i=0;i<n;i++){const [col,kind]=pick(CROP),o=-52+w*(i+.5),sx=alongX?104:w-.6,sz=alongX?w-.6:104,x=q.x+(alongX?0:o),z=q.z+(alongX?o:0);add('box','std',x,.035,z,sx,.07,sz,col);
        if(kind==='stubble'||kind==='wheat'&&R.chance(.4))for(let k=R.int(3,6);k>0;k--)add('cyl','std',x+R.range(-sx*.4,sx*.4),.75,z+R.range(-sz*.4,sz*.4),1.5,1.4,1.5,0xd8bc5a,R.next()*3,PI/2);
        if(kind==='grass'&&R.chance(.7)){const cow=R.chance(.35);for(let k=R.int(3,7);k>0;k--){const ax=x+R.range(-sx*.4,sx*.4),az=z+R.range(-sz*.4,sz*.4),ry=R.next()*6,s=cow?1.7:1;add('box','std',ax,.55*s,az,.5*s,.5*s,1*s,cow?pick([0x2a2622,0xf0ece4,0x6a4a34]):0xeeeae0,ry);add('box','std',ax+Math.sin(ry)*.6*s,.62*s,az+Math.cos(ry)*.6*s,.26*s,.28*s,.34*s,cow?0x2a2622:0x33302c,ry);for(const lx of [-.16,.16])for(const lz of [-.3,.3])add('box','std',ax+lx*s,.15*s,az+lz*s,.09*s,.3*s,.09*s,0x33302c);}}
        if(kind==='earth')for(let k=-4;k<=4;k++)add('box','std',alongX?x:x+k*w/9.5,.085,alongX?z+k*w/9.5:z,alongX?sx-2:.5,.05,alongX?.5:sz-2,0x5a4230);}
      for(const [dx,dz,on] of [[0,-1,c.rh[q.bz][q.bx]],[0,1,c.rh[q.bz+1][q.bx]],[-1,0,c.rv[q.bx][q.bz]],[1,0,c.rv[q.bx+1][q.bz]]]){const off=on?53.4:61.6,g=R.range(-30,30);   // hedge with a gate
        for(const [a,b] of [[-56,g-3],[g+3,56]]){const len=b-a,mid=(a+b)/2;add('box','std',q.x+(dx?dx*off:mid),.75,q.z+(dz?dz*off:mid),dx?1.5:len,1.5,dz?1.5:len,pick([0x2f5a2a,0x356030,0x2a5226]));}
        add('box','std',q.x+(dx?dx*off:g),.6,q.z+(dz?dz*off:g),dx?.12:5.6,1,dz?.12:5.6,0x8a7a5a);}
    }
    for(const s of c.silos){add('cyl','std',s.x,7.5,s.z,4.6,15,4.6,0xb8bcc0);add('sph','std',s.x,15,s.z,4.6,2.6,4.6,0xa8acb0);add('box','std',s.x+2.4,7.5,s.z,.12,15,.5,0x6a6e72);}
    // canal boats
    {const mz=(c.river.z0+c.river.z1)/2;for(let i=0;i<7;i++){const x=R.range(-950,950);if(c.bridges.some(b=>Math.abs(b-x)<24))continue;const z=mz+(i%2?1:-1)*R.range(14,40),col=pick([0x2a5a3a,0x8a2a2a,0x2a3a6a,0x1a1a1a]);add('box','std',x,-.75,z,17,.9,2.2,0x1a1a1a);add('box','std',x-1,-.05,z,11.5,.9,1.9,col);add('box','std',x-1,.42,z,11.9,.08,2.1,0xd8c8a0);add('cyl','std',x+3,.9,z,.2,.8,.2,0x2a2a2a);}
      for(const bx of c.bridges)for(const sd of [-1,1]){add('box','std',bx+sd*30,-.2,mz,1,2.2,46,0x2a2622);add('box','std',bx+sd*30,1.15,mz-27,7,.3,.4,0xf0f0f0);add('box','std',bx+sd*30,1.15,mz+27,7,.3,.4,0xf0f0f0);}}
    // a windmill on the rise east of town
    {const q=wild.filter(q=>q.bx>=11&&q.bz>=2&&q.bz<=4)[0]||wild[0],x=q.x,z=q.z;add('cone','std',x,3,z,46,6,46,0x6a9048);add('tcyl','std',x,13,z,7,14,7,0xf2efe6);add('cone','std',x,21.6,z,6.2,3.4,6.2,0x4a3a2e);
      const hub=new THREE.Group();hub.position.set(x,19.4,z+3.3);for(let k=0;k<4;k++){const b=new THREE.Mesh(G.box,stdM),lat=new THREE.Mesh(G.box,stdM);b.scale.set(.3,10,.12);lat.scale.set(1.9,7.4,.06);const arm=new THREE.Group();b.position.y=5;lat.position.set(.9,5.8,0);arm.add(b,lat);arm.rotation.z=k*PI/2;hub.add(arm);}sc.add(hub);upd.push((dt,env)=>{hub.rotation.z+=dt*(env.weather==='wind'?1.3:.45);});}
    const hill=farMat(0x5a8a48),hill2=farMat(0x4c7a40);ring(13,1650,2000,(x,z,i)=>{const r=R.range(520,820),k=i%2?'hill':'hill2';(L['sph|'+k]=L['sph|'+k]||[]).push([x,-20,z,0,r*2,R.range(170,330),r*2]);});
    L._m={hill,hill2};
  }

  if(K==='sprawl'){
    outer(M.outer);if(W.water)W.water.position.y=-6.5;
    tex=canvas(256,256,(g,w,h)=>{g.fillStyle='#46474c';g.fillRect(0,0,w,h);const r=new RNG(8);for(let i=0;i<700;i++){g.fillStyle='rgba(0,0,0,'+(r.next()*.14)+')';g.fillRect(r.next()*w,r.next()*h,2+r.next()*5,2+r.next()*5);}
      g.fillStyle='#d8d6cc';for(const y of [40,168]){g.fillRect(0,y+43,w,2);for(let x=0;x<w;x+=21.33){g.fillRect(x,y,2,44);g.fillRect(x,y+45,2,44);}}g.fillStyle='rgba(216,200,80,.8)';g.fillRect(0,2,w,2);});tex.repeat.set(4,4);
    const pg=new THREE.PlaneGeometry(C,C);pg.rotateX(-PI/2);W.batch(pg,new THREE.MeshStandardMaterial({map:tex,roughness:.95}),wild.map(q=>[q.x,.008,q.z]),false);
    for(const q of wild){
      for(let i=R.int(5,15);i>0;i--){const x=q.x-49+R.int(0,37)*2.6,z=q.z+pick([-46,-34,-14,-2,18,30,50])+R.range(-.4,.4),col=pick([0xd8d8d4,0x2a2c30,0x8a8f96,0xa83a2a,0x2a4a7a,0xe8e4d8,0x4a5a4a,0xb8b0a0]),van=R.chance(.25);add('box','std',x,van?.95:.62,z,1.8,van?1.5:.72,4.3,col);add('box','std',x,van?1.8:1.24,z-.2,1.62,van?.3:.56,van?3.8:2.2,0x23282e);}
      for(let i=0;i<2;i++){const x=q.x+pick([-26,0,26]),z=q.z+pick([-24,8,40]);add('box','std',x,.5,z,2.2,1,5,0x8a8f96);add('box','std',x,1.05,z,2.3,.1,5.1,0xc0392b);}   // trolley bays
      const shop=[[0,-1],[0,1]].some(([a,b])=>is(q.bx+a,q.bz+b,'dso'));
      if(shop&&R.chance(.7)){const x=q.x+R.range(-44,44),z=q.z+R.range(-8,8),h=R.range(13,19);add('cyl','std',x,h/2,z,.7,h,.7,0x8a8f96);add('box','glow',x,h+1.4,z,7.5,3.8,.8,pick([0xd8302a,0x2a6ac8,0xf0c020,0x2a9a4a,0xf07a1a,0x7a3ac0]));add('box','glow',x,h-1.8,z,5.6,1.7,.7,pick([0xf2f0ea,0xf0c020,0xd8302a]));add('box','glow',x,h-3.9,z,5.6,1.5,.7,pick([0x2a6ac8,0xf2f0ea,0x2a9a4a]));}
    }
    // the interstate in its cutting: walls, verges, lanes, signs, and traffic that never stops
    const z0=c.river.z0,z1=c.river.z1,mz=(z0+z1)/2,fy=-6.5;
    for(const z of [z0+.4,z1-.4])add('box','std',0,fy/2,z,2100,6.6,1,0xa8a49a);
    for(const z of [z0+9,z1-9])add('box','std',0,fy+.12,z,2100,.25,16,0x7a7a52);
    add('box','std',0,fy+.5,mz,2100,1,.7,0xb8b4aa);
    for(const o of [-34,34])add('box','glow',0,fy+.03,mz+o,2100,.04,.25,0xd8d6cc);for(const o of [-2.6,2.6])add('box','glow',0,fy+.03,mz+o,2100,.04,.25,0xd8c040);
    for(const o of [-24,-13,13,24])for(let x=-1040;x<1040;x+=14)add('box','glow',x,fy+.03,mz+o,4.5,.04,.2,0xd8d6cc);
    for(const bx of c.bridges){for(const o of [-18,18])add('box','std',bx,fy/2-.2,mz+o,2.2,6,2.2,0x8a8a84);add('box','std',bx+9.4,2.6,mz,.4,4.2,60,0x1f6a3a);add('box','glow',bx+9.65,2.6,mz-14,.1,2.6,18,0x1f7a42);add('box','glow',bx+9.65,2.6,mz+14,.1,2.6,18,0x1f7a42);}
    for(let x=-880;x<=880;x+=220)for(const [z,sd] of [[z0-15,-1],[z1+15,1]]){if(R.chance(.45))continue;add('cyl','std',x,7,z,.9,14,.9,0x5a5f66);add('box','glow',x,16.4,z,14,5.4,.6,pick([0xe8e0c8,0xd8402a,0x2a7ab8,0xf0c020,0x2a2a2a]));add('box','std',x,16.4,z-sd*.4,14.5,5.9,.3,0x33363a);}
    const nc=46,body=W.inst(G.box,new THREE.MeshStandardMaterial({color:0xffffff,roughness:.5,metalness:.3}),nc,false),cab=W.inst(G.box,new THREE.MeshStandardMaterial({color:0x23282e,roughness:.3}),nc,false),CARS=[],colr=new THREE.Color();
    for(let i=0;i<nc;i++){const dir=i%2?1:-1,lane=pick([7.5,18.5,29.5]),truck=R.chance(.22);CARS.push({x:R.range(-1050,1050),z:mz+dir*lane,dir,v:R.range(24,34)*(truck?.8:1),truck});colr.setHex(truck?pick([0xe8e4d8,0xc8c8c4,0x2a4a7a]):pick([0xd8d8d4,0x2a2c30,0x8a8f96,0xa83a2a,0x2a4a7a,0xe8e4d8,0x1a1a1a]));body.setColorAt(i,colr);}
    if(body.instanceColor)body.instanceColor.needsUpdate=true;
    upd.push(dt=>{CARS.forEach((o,i)=>{o.x+=o.dir*o.v*dt;if(o.x>1050)o.x=-1050;if(o.x<-1050)o.x=1050;if(o.truck){W.put(body,i,o.x,fy+2,o.z,0,13,3.2,2.5);W.put(cab,i,o.x+o.dir*7.6,fy+1.5,o.z,0,2.4,2.6,2.4);}else{W.put(body,i,o.x,fy+.62,o.z,0,4.3,.72,1.8);W.put(cab,i,o.x-o.dir*.2,fy+1.24,o.z,0,2.2,.56,1.62);}});body.instanceMatrix.needsUpdate=true;cab.instanceMatrix.needsUpdate=true;});
    const hz=farMat(0x9a8a68),sky=farMat(0x8a96a4);ring(9,1700,2000,(x,z)=>{if(x>1200)return;const r=R.range(500,800);(L['sph|hz']=L['sph|hz']||[]).push([x,-25,z,0,r*2,R.range(120,220),r*2]);});
    for(let i=0;i<22;i++){const h=R.range(90,330);(L['box|sky']=L['box|sky']||[]).push([R.range(1900,2400),h/2,R.range(-700,700),0,R.range(40,80),h,R.range(40,80)]);}
    L._m={hz,sky};
  }

  const named=L._m||{};delete L._m;
  for(const k in L){const [geo,mat]=k.split('|'),items=L[k];if(!items.length)continue;W.batch(G[geo],mat==='std'?stdM:mat==='glow'?glowM:named[mat],items,mat==='std');}
  const tmp=new THREE.Color();
  return {update(dt,env,f,cam){
    const haze=clamp(.28+W.cur.fog*95,.28,1),lum=.08+.92*W.dayF;
    for(const q of far)q.m.color.copy(q.base).multiplyScalar(lum).lerp(W.cHor,haze);
    glowM.color.setScalar(.55+.45*W.nightF);
    if(tex&&K==='port'){tex.offset.x+=dt*.004;tex.offset.y+=dt*.007;}
    for(const u of upd)u(dt,env,f,cam);
  }};
}
