/* Woodworking Sim — the shop you walk around in */
const ROOM={x0:-180,x1:180,z0:-44,z1:220,h:108};
function buildShop(scene,renderer,mobile){
 const W={colliders:[],rackSlots:[],bin:null,salvSpots:[],motes:null,benchTop:null,lights:[]};
 const add=(geo,mat,x,y,z,rx=0,ry=0,rz=0,cast=true,recv=true)=>{const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);m.rotation.set(rx,ry,rz);m.castShadow=cast;m.receiveShadow=recv;scene.add(m);return m;};
 const box=(w,h,d,mat,x,y,z,ry=0,cast=true)=>add(new THREE.BoxGeometry(w,h,d),mat,x,y,z,0,ry,0,cast);
 const col=(x0,x1,z0,z1)=>W.colliders.push({x0,x1,z0,z1});
 const S=(c,r=.8,o={})=>new THREE.MeshStandardMaterial(Object.assign({color:c,roughness:r},o));
 const cx=(ROOM.x0+ROOM.x1)/2,cz=(ROOM.z0+ROOM.z1)/2,RW=ROOM.x1-ROOM.x0,RD=ROOM.z1-ROOM.z0;
 /* lights */
 scene.add(new THREE.HemisphereLight(0xffeedd,0x3a2c22,.38));
 const sun=new THREE.DirectionalLight(0xffe2bc,1.35);sun.position.set(110,190,-120);sun.target.position.set(0,30,40);sun.castShadow=true;
 sun.shadow.mapSize.set(mobile?2048:4096,mobile?2048:4096);Object.assign(sun.shadow.camera,{left:-200,right:200,top:170,bottom:-170,near:40,far:520});sun.shadow.camera.updateProjectionMatrix();sun.shadow.bias=-.00035;sun.shadow.normalBias=.04;
 scene.add(sun,sun.target);W.sun=sun;
 const fill=new THREE.DirectionalLight(0xbfd4ff,.28);fill.position.set(-140,90,200);scene.add(fill);
 [[0,96,10],[0,96,130],[-110,96,110],[110,96,110]].forEach(([x,y,z],i)=>{const pl=new THREE.PointLight(0xffd6a0,i===0?.42:.26,0,2);pl.position.set(x,y-6,z);scene.add(pl);W.lights.push(pl);
  box(50,1.6,7,S(0x3a3d40,.5,{metalness:.4}),x,y,z,0,false);const t=new THREE.Mesh(new THREE.BoxGeometry(48,.4,5),new THREE.MeshBasicMaterial());t.material.color.setRGB(2.4,2.15,1.8);t.position.set(x,y-1,z);scene.add(t);
  [-20,20].forEach(dx=>add(new THREE.CylinderGeometry(.06,.06,ROOM.h-y),S(0x222222),x+dx,(ROOM.h+y)/2,z,0,0,0,false));});
 /* floor, walls, ceiling */
 const ft=SHOPTEX.concrete();ft.repeat.set(5,4);
 add(new THREE.PlaneGeometry(RW,RD),new THREE.MeshStandardMaterial({map:ft,roughness:.9,metalness:0}),cx,0,cz,-Math.PI/2,0,0,false);
 const sd=SHOPTEX.sawdust();[[0,30,60],[-12,25,42],[30,22,34],[140,48,60],[-130,40,170]].forEach(([x,z,s])=>add(new THREE.PlaneGeometry(s,s*.7),new THREE.MeshStandardMaterial({map:sd,transparent:true,depthWrite:false,roughness:1}),x,.05,z,-Math.PI/2,0,Math.random()*3,false));
 const rug=SHOPTEX.rug();add(new THREE.PlaneGeometry(60,30),new THREE.MeshStandardMaterial({map:rug,roughness:1}),0,.08,32,-Math.PI/2,0,0,false);
 const blk=SHOPTEX.block(),pls=SHOPTEX.plaster();
 const wall=(len,x,z,ry)=>{const bt=blk.clone();bt.needsUpdate=true;bt.repeat.set(len/32,1.5);const pt=pls.clone();pt.needsUpdate=true;pt.repeat.set(len/96,.6);
  add(new THREE.PlaneGeometry(len,48),new THREE.MeshStandardMaterial({map:bt,roughness:.95}),x,24,z,0,ry,0,false);add(new THREE.PlaneGeometry(len,ROOM.h-48),new THREE.MeshStandardMaterial({map:pt,color:0xd8cdb8,roughness:1}),x,48+(ROOM.h-48)/2,z,0,ry,0,false);
  add(new THREE.BoxGeometry(len,3,1.2),S(0x7a5a3a,.6),x,48,z,0,ry,0,false);};
 wall(RW,cx,ROOM.z0,0);wall(RW,cx,ROOM.z1,Math.PI);wall(RD,ROOM.x0,cz,Math.PI/2);wall(RD,ROOM.x1,cz,-Math.PI/2);
 add(new THREE.PlaneGeometry(RW,RD),S(0x4a3b2e,1),cx,ROOM.h,cz,Math.PI/2,0,0,false);
 for(let x=ROOM.x0+12;x<ROOM.x1;x+=24)box(1.5,7.25,RD,S(0x9a7a52,.8),x,ROOM.h-3.6,cz,0,false);
 /* windows + light beams */
 const beamTex=SHOPTEX.beam();
 const windowAt=(x,y,z,ry,w,h)=>{const g=new THREE.Group();g.position.set(x,y,z);g.rotation.y=ry;scene.add(g);
  const pane=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial());pane.material.color.setRGB(1.9,2,2.3);g.add(pane);
  const fm=S(0xefe6d4,.6);[[w+3,2,0,h/2+1],[w+3,2,0,-h/2-1],[2,h,-w/2-1,0],[2,h,w/2+1,0],[w,1,0,0],[1,h,0,0]].forEach(([a,b,px,py])=>{const m=new THREE.Mesh(new THREE.BoxGeometry(a,b,2),fm);m.position.set(px,py,.8);g.add(m);});
  const sill=new THREE.Mesh(new THREE.BoxGeometry(w+6,1.2,5),S(0x9a7a52,.6));sill.position.set(0,-h/2-2,2.4);g.add(sill);
  const bm=new THREE.MeshBasicMaterial({map:beamTex,transparent:true,opacity:.11,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide,color:0xffe2b8});
  for(let i=0;i<3;i++){const b=new THREE.Mesh(new THREE.PlaneGeometry(w*.9,160),bm);b.position.set((i-1)*w*.25,-60,70);b.rotation.set(-1.0,0,0);g.add(b);}return g;};
 windowAt(70,78,ROOM.z0+.3,0,36,30);windowAt(-40,74,ROOM.z0+.3,0,26,26);windowAt(ROOM.x0+.3,74,150,Math.PI/2,40,30);
 /* door */
 {const g=new THREE.Group();g.position.set(ROOM.x1-.5,40,190);g.rotation.y=-Math.PI/2;scene.add(g);const d=new THREE.Mesh(new THREE.BoxGeometry(36,80,1.6),S(0x5d6b5a,.6));g.add(d);const k=new THREE.Mesh(new THREE.SphereGeometry(1.2,12,10),MM.brass);k.position.set(14,0,1.4);g.add(k);}
 /* workbench */
 const bt=SHOPTEX.bench();W.benchTop=add(new THREE.BoxGeometry(72,3.5,28),new THREE.MeshStandardMaterial({map:bt,roughness:.6}),0,BENCH_Y-1.75,0);W.benchTop.userData.bench=1;
 for(const sx of[-1,1])for(const sz of[-1,1])box(3.5,30.5,3.5,MM.beech,sx*31.5,15.25,sz*10.5);
 for(const sz of[-1,1])box(60,3,1.5,MM.beech,0,9,sz*10.5);box(64,.75,22,S(0xc9ab80),0,10.9,0);
 box(12,7,2.5,MM.beech,-25,31.2,15.4);add(new THREE.CylinderGeometry(.6,.6,6,12),MM.steel,-25,30,17.5,Math.PI/2);add(new THREE.CylinderGeometry(.35,.35,12,10),MM.beech,-25,30,20.4,0,0,Math.PI/2);
 col(-38,38,-16,17);
 /* pegboard wall with real tools */
 const pegT=SHOPTEX.peg();add(new THREE.PlaneGeometry(96,44),new THREE.MeshStandardMaterial({map:pegT,roughness:.85}),-4,66,ROOM.z0+.4,0,0,0,false);
 const hang=(g,x,y,rz=0,s=1)=>{g.position.set(x,y,ROOM.z0+2.2);g.rotation.z=rz;g.scale.setScalar(s);g.traverse(o=>{if(o.isMesh)o.castShadow=true;});scene.add(g);};
 hang(MB.panel({len:26,h:6}),12,74,-1.3);hang(MB.back({len:14,h:3.6}),-38,80,0);hang(MB.pull({len:9.5,h:4,dbl:1}),-22,56,0);hang(MB.hammer(),-46,66,0);hang(MB.speed(),26,52,0);hang(MB.frame({k:'coping'}),36,70,0,1);
 hang(MB.hplane({len:14}),-12,48,0);hang(MB.mallet(),2,60,.3);hang(MB.chalk(),-28,72,0);hang(MB.compass(),40,56,0);for(let i=0;i<4;i++){const c=MB.flush();hang(c,24+i*0,82-i*.01,0,.001);}
 for(let i=0;i<3;i++){const c=new THREE.Group();c.add(MB.knife());hang(c,-2+i*4,84,-Math.PI/2);}
 /* finishing shelves */
 const shelfM=S(0x9a7a52,.6);[50,68].forEach(y=>box(42,1,9,shelfM,45,y,ROOM.z0+5,0));
 Object.values(FINISH).forEach((f,i)=>{const c=MB.can(f);c.scale.setScalar(.9);c.position.set(29+(i%8)*4.6,(i<8?50:68)+.5,ROOM.z0+5);scene.add(c);});
 /* lumber rack (left wall) */
 const rackM=S(0x30363c,.5,{metalness:.6});
 for(let k=0;k<4;k++){const z=10+k*36;box(2,86,3,rackM,ROOM.x0+1.5,43,z);for(let l=0;l<4;l++)box(16,1.4,2,rackM,ROOM.x0+9,18+l*20,z);}
 for(let l=0;l<4;l++)for(let s=0;s<3;s++)W.rackSlots.push({x:ROOM.x0+4.5+s*5.8,y:18.7+l*20,z:64,level:l});
 col(ROOM.x0,ROOM.x0+20,0,130);
 /* dowel bucket + sheet-goods cart */
 {const bx=ROOM.x0+14,bz=134;add(new THREE.CylinderGeometry(5.5,5,14,24,1,true),S(0x6b4a2a,.7,{side:THREE.DoubleSide}),bx,7,bz);add(new THREE.CylinderGeometry(5,5,.5,24),S(0x6b4a2a,.7),bx,.25,bz);
  STOCK.filter(s=>s.dowel).forEach((t,i)=>{const a=i/9*TAU;W.rackSlots.push({kind:'dowel',tpl:t,x:bx+Math.cos(a)*2.8,y:0,z:bz+Math.sin(a)*2.8});});col(bx-7,bx+7,bz-7,bz+7);
  const sh=STOCK.filter(s=>/sheet/.test(s.prof));sh.forEach((t,i)=>W.rackSlots.push({kind:'sheet',tpl:t,x:ROOM.x0+2.5+i*1.05,y:0,z:162}));box(10,2,30,S(0x30363c,.5,{metalness:.6}),ROOM.x0+6,1,162);col(ROOM.x0,ROOM.x0+14,145,180);
  const sg=new THREE.Mesh(new THREE.PlaneGeometry(20,5),new THREE.MeshBasicMaterial({map:canvasTex(256,64,(c,w,h)=>{c.fillStyle='#2a2420';c.fillRect(0,0,w,h);c.fillStyle='#f4c430';c.font='700 34px "Barlow Condensed",sans-serif';c.textAlign='center';c.fillText('SHEETS · DOWELS',w/2,44);})}));sg.position.set(ROOM.x0+.6,60,150);sg.rotation.y=Math.PI/2;scene.add(sg);}
 /* scrap bin (big plank crate) */
 {const g=new THREE.Group(),bx=-118,bz=176;g.position.set(bx,0,bz);scene.add(g);const pb={id:-900,sp:'pine',L:48,W:6,T:1,seed:9};const pt=boardTex(pb).map;const pm=new THREE.MeshStandardMaterial({map:pt,roughness:.9,color:0xb8a48a});
  for(let i=0;i<5;i++){[[48,6,1,0,3+i*6.2,-15],[48,6,1,0,3+i*6.2,15],[1,6,30,-24,3+i*6.2,0],[1,6,30,24,3+i*6.2,0]].forEach(([a,b,c,x,y,z])=>{const m=new THREE.Mesh(new THREE.BoxGeometry(a,b,c),pm);m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;g.add(m);});}
  [[-24,-15],[24,-15],[-24,15],[24,15]].forEach(([x,z])=>{const m=new THREE.Mesh(new THREE.BoxGeometry(3,32,3),MM.beech);m.position.set(x,16,z);m.castShadow=true;g.add(m);});
  const fl=new THREE.Mesh(new THREE.BoxGeometry(48,1,30),pm);fl.position.y=.5;g.add(fl);
  W.bin={x:bx,z:bz,w:44,d:26,floor:1};col(bx-26,bx+26,bz-17,bz+17);
  const sign=new THREE.Mesh(new THREE.PlaneGeometry(22,6),new THREE.MeshBasicMaterial({map:canvasTex(256,70,(c,w,h)=>{c.fillStyle='#f4c430';c.fillRect(0,0,w,h);c.fillStyle='#1a1406';c.font='700 44px "Barlow Condensed",sans-serif';c.textAlign='center';c.fillText('SCRAPS — FREE',w/2,50);})}));sign.position.set(bx,26,bz+15.7);scene.add(sign);}
 /* salvage area */
 W.salvSpots=[{x:96,z:176,kind:'pallet',ry:.3,tilt:0},{x:158,z:134,kind:'pallet',ry:-Math.PI/2,tilt:-1.25},{x:58,z:198,kind:'crate',ry:.5,tilt:0},{x:172,z:150,kind:'fence',ry:-Math.PI/2,tilt:-.12},{x:116,z:210,kind:'shelf',ry:Math.PI,tilt:0},{x:24,z:200,kind:'drawer',ry:-.4,tilt:0}];
 const sal=new THREE.Mesh(new THREE.PlaneGeometry(26,8),new THREE.MeshBasicMaterial({map:canvasTex(320,96,(c,w,h)=>{c.fillStyle='#2a2420';c.fillRect(0,0,w,h);c.fillStyle='#f4c430';c.font='700 48px "Barlow Condensed",sans-serif';c.textAlign='center';c.fillText('SALVAGE — PRY ME',w/2,62);})}));sal.position.set(110,60,ROOM.z1-.5);sal.rotation.y=Math.PI;scene.add(sal);
 /* machine stations along the right wall */
 const cab=(x,z,w,d,h)=>{box(w,h,d,S(0x4b5a63,.55,{metalness:.2}),x,h/2,z);box(w+1,1.2,d+1,S(0x9a7a52,.6),x,h+.6,z);col(x-w/2-4,x+w/2+4,z-d/2-4,z+d/2+4);};
 const prop=(g,x,y,z,ry=0,s=1)=>{g.position.set(x,y,z);g.rotation.y=ry;g.scale.setScalar(s);g.traverse(o=>{if(o.isMesh){o.castShadow=o.receiveShadow=true;}});scene.add(g);return g;};
 prop(MB.table(),146,34,36,-Math.PI/2);col(132,162,20,52);
 cab(152,96,30,24,34);prop(MB.miter(),152,35.8,96,-Math.PI/2);
 cab(-150,-22,30,20,30);prop(MB.press(),-150,31,-24,0,.95);
 prop(MB.band(),-60,14,-32,0);col(-70,-50,-42,-22);
 cab(90,-30,34,22,26);prop(MB.thick(),90,30.5,-30,Math.PI/2,.9);
 cab(152,0,24,20,32);prop(MB.drum(),152,32.6,0,-Math.PI/2,.7);
 cab(-150,40,24,20,30);prop(MB.scroll(),-150,32.2,40,Math.PI/2);
 /* clutter */
 {const v=new THREE.Group();const b=new THREE.Mesh(new THREE.CylinderGeometry(8,8,18,28),S(0xb73a24,.5));b.position.y=9;v.add(b);const t=new THREE.Mesh(new THREE.CylinderGeometry(7.5,8,3,28),S(0x222222,.6));t.position.y=19.5;v.add(t);const h=new THREE.Mesh(new THREE.TorusGeometry(10,1,8,30,Math.PI*1.4),S(0x222222,.7));h.position.set(10,10,0);h.rotation.x=Math.PI/2;v.add(h);prop(v,48,0,-30);col(40,56,-38,-22);}
 {const s=new THREE.Group();const seat=new THREE.Mesh(new THREE.CylinderGeometry(7,7,2,24),MM.beech);seat.position.y=24;s.add(seat);for(let i=0;i<3;i++){const a=i*TAU/3;const l=new THREE.Mesh(new THREE.CylinderGeometry(.6,.8,25,8),MM.beech);l.position.set(Math.cos(a)*4.5,12,Math.sin(a)*4.5);l.rotation.set(Math.sin(a)*.18,0,-Math.cos(a)*.18);s.add(l);}prop(s,30,0,26);col(23,37,19,33);}
 {const c=new THREE.Group();const f=new THREE.Mesh(new THREE.CylinderGeometry(7,7,1.4,40),S(0xf1ead8,.6));f.rotation.x=Math.PI/2;c.add(f);const r=new THREE.Mesh(new THREE.TorusGeometry(7,.6,10,40),MM.black);c.add(r);const h1=new THREE.Mesh(new THREE.BoxGeometry(.4,4.6,.3),MM.black);h1.position.set(0,2,.9);c.add(h1);const h2=new THREE.Mesh(new THREE.BoxGeometry(.3,3.2,.3),MM.black);h2.position.set(1.2,.6,.9);h2.rotation.z=-1.2;c.add(h2);c.position.set(-80,84,ROOM.z0+1.2);scene.add(c);}
 {const r=new THREE.Group();const b=new THREE.Mesh(new THREE.BoxGeometry(12,7,4),S(0x6a2e22,.5));r.add(b);const sp=new THREE.Mesh(new THREE.CircleGeometry(2.2,24),MM.black);sp.position.set(-2.5,0,2.05);r.add(sp);const d=new THREE.Mesh(new THREE.BoxGeometry(4,2,.2),S(0xf3d48a,.4,{emissive:0x5a4010}));d.position.set(3,.8,2.05);r.add(d);r.position.set(45,73.5,ROOM.z0+5);r.rotation.y=-.2;scene.add(r);}
 {const p=new THREE.Group();const pot=new THREE.Mesh(new THREE.CylinderGeometry(3,2.3,5,18),S(0xb5643a,.8));p.add(pot);for(let i=0;i<9;i++){const l=new THREE.Mesh(new THREE.SphereGeometry(2,8,6),S(0x3f7a3a,.8));l.scale.set(.5,1.6,.3);l.position.set(Math.sin(i)*1.6,4+Math.cos(i*2)*1.2,Math.cos(i)*1.6);l.rotation.z=Math.sin(i)*.6;p.add(l);}p.position.set(70,61.5,ROOM.z0+4.5);scene.add(p);}
 {const t=new THREE.Mesh(new THREE.CylinderGeometry(9,8,26,24,1,true),S(0x2f4f3a,.6,{side:THREE.DoubleSide}));t.position.set(44,13,8);t.castShadow=true;scene.add(t);col(34,54,-2,18);W.bucket={x:44,z:8};}
 /* dust motes in the window light */
 {const n=mobile?160:420,pos=new Float32Array(n*3),R=rng(2);for(let i=0;i<n;i++){pos[i*3]=40+R()*80;pos[i*3+1]=20+R()*70;pos[i*3+2]=ROOM.z0+10+R()*120;}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));W.motes=new THREE.Points(g,new THREE.PointsMaterial({color:0xffe6c0,size:.35,transparent:true,opacity:.55,depthWrite:false,blending:THREE.AdditiveBlending}));W.motes.frustumCulled=false;scene.add(W.motes);}
 return W;
}
function stepMotes(W,t){if(!W.motes)return;const a=W.motes.geometry.attributes.position,p=a.array;for(let i=0;i<p.length;i+=3){p[i+1]+=Math.sin(t*.4+i)*.012;p[i]+=Math.cos(t*.3+i*.7)*.01;if(p[i+1]>95)p[i+1]=20;}a.needsUpdate=true;}
/* salvage templates: list of parts in local coords {sp,T,W,L,pos,q:[yaw,pitch,roll]} + nail points */
function salvageParts(kind,R){
 const P=[],N=[];const part=(sp,T,Wd,L,x,y,z,ry=0,rx=0,rz=0,name='')=>{P.push({sp,T,W:Wd,L,x,y,z,ry,rx,rz,name});return P.length-1;};
 if(kind==='pallet'){const sp=R()<.5?'roak':'spf';const s=[-19,0,19].map(x=>part(sp,1.5,3.5,40,x,1.75,0,Math.PI/2,Math.PI/2));
  for(let i=0;i<7;i++){const z=-17.25+i*5.75,b=part(R()<.4?'woak':sp,.625,5.5,48,0,3.5+.3125,z);s.forEach((si,k)=>{N.push({pt:[[-19,0,19][k],3.5,z-1.5],a:b,b:si});N.push({pt:[[-19,0,19][k],3.5,z+1.5],a:b,b:si});});}
  for(let i=0;i<3;i++){const z=-16+i*16,b=part(sp,.625,3.5,48,0,-.3125,z);s.forEach((si,k)=>N.push({pt:[[-19,0,19][k],0,z],a:b,b:si}));}}
 else if(kind==='crate'){const sp=R()<.5?'pine':'poplar';let L0,R0;for(let i=0;i<3;i++){const y=2+i*4;const f=part(sp,.5,3.75,20,0,y,6.25,0,Math.PI/2),k=part(sp,.5,3.75,20,0,y,-6.25,0,Math.PI/2),l=part(sp,.5,3.75,12,-9.75,y,0,Math.PI/2,Math.PI/2),r=part(sp,.5,3.75,12,9.75,y,0,Math.PI/2,Math.PI/2);if(!i){L0=l;R0=r;}
  [[f,l,-9.75,6.25],[f,r,9.75,6.25],[k,l,-9.75,-6.25],[k,r,9.75,-6.25]].forEach(([a,b,x,z])=>N.push({pt:[x,y,z],a,b}));}
  for(let i=0;i<3;i++){const z=-4+i*4,b=part(sp,.5,3.75,20,0,-.25,z);N.push({pt:[-9.75,0,z],a:b,b:L0},{pt:[9.75,0,z],a:b,b:R0});}}
 else if(kind==='fence'){const r1=part('cedar',1.5,3.5,48,0,10,0,0,Math.PI/2),r2=part('cedar',1.5,3.5,48,0,32,0,0,Math.PI/2);for(let i=0;i<8;i++){const x=-21+i*6,p=part('cedar',.625,5.5,42,x,21,1.0625,Math.PI/2,0,Math.PI/2);N.push({pt:[x,10,.75],a:p,b:r1},{pt:[x,32,.75],a:p,b:r2});}}
 else if(kind==='shelf'){const sp='pine';const L=part(sp,.75,9.25,36,-14.6,18,0,0,0,Math.PI/2),Rr=part(sp,.75,9.25,36,14.6,18,0,0,0,Math.PI/2);[1,12,24,35.6].forEach(y=>{const s=part(sp,.75,9.25,28.45,0,y,0);N.push({pt:[-14.3,y,-2],a:L,b:s},{pt:[-14.3,y,2],a:L,b:s},{pt:[14.3,y,-2],a:Rr,b:s},{pt:[14.3,y,2],a:Rr,b:s});});
  const back=part('hardboard',.25,30,36,0,18,-4.75,Math.PI/2,0,Math.PI/2);[[-14.6,4],[14.6,4],[-14.6,32],[14.6,32]].forEach(([x,y])=>N.push({pt:[x,y,-4.6],a:back,b:x<0?L:Rr}));}
 else{const sp=R()<.5?'poplar':'pine';const f=part(sp,.75,5,16,0,2.75,7.6,0,Math.PI/2),k=part(sp,.75,5,16,0,2.75,-7.6,0,Math.PI/2),l=part(sp,.5,5,14.4,-7.75,2.75,0,Math.PI/2,Math.PI/2),r=part(sp,.5,5,14.4,7.75,2.75,0,Math.PI/2,Math.PI/2),bt=part('bply',.25,15,14.4,0,.125,0);N.push({pt:[0,.25,5],a:bt,b:f},{pt:[0,.25,-5],a:bt,b:k});
  [[f,l,-7.75,7.6],[f,r,7.75,7.6],[k,l,-7.75,-7.6],[k,r,7.75,-7.6]].forEach(([a,b,x,z])=>{N.push({pt:[x,1.2,z],a,b},{pt:[x,3.8,z],a,b});});}
 return{P,N};
}
