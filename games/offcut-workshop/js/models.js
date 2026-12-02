/* Offcut Workshop — parametric 3D tool models + thumbnail / in-hand renderer */
const MM=(()=>{const S=(c,r=.5,m=0,o={})=>new THREE.MeshStandardMaterial(Object.assign({color:c,roughness:r,metalness:m},o));return{
 steel:S(0xb4b8bd,.28,.9),dsteel:S(0x5d6166,.38,.85),iron:S(0x2b3540,.42,.55),chrome:S(0xd9dde2,.12,1),brass:S(0xc4963f,.3,.9),blade:S(0x9aa1a8,.22,.95),
 beech:S(0xa8683a,.48),walnut:S(0x5a3522,.45),rosewood:S(0x4a2418,.42),cork:S(0xa8825a,.9),
 black:S(0x1c1d20,.55,.1),rubber:S(0x2a2826,.88),grey:S(0x6e7277,.5,.2),
 teal:S(0x1d6a73,.42,.1),orange:S(0xd65a1f,.42,.05),yellow:S(0xe8b61f,.42,.05),red:S(0xb3301e,.45,.05),blue:S(0x2559a8,.45,.05),green:S(0x3c7a43,.45),cream:S(0xe9e1cf,.6),
 foam:S(0xe3c14a,.95),paper:S(0x9a6b3c,1),wool:S(0x8c8f93,.9,.5),glass:S(0xcfe3f0,.05,0,{transparent:true,opacity:.35}),lead:S(0x333438,.4,.6),
 alu:S(0xa7b2bf,.35,.8),machine:S(0x3d5560,.45,.3),table:S(0x9ca3a8,.3,.85),label:S(0xf1ead8,.7)}})();
function B(g,w,h,d,mat,x=0,y=0,z=0,rx=0,ry=0,rz=0){const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);m.position.set(x,y,z);m.rotation.set(rx,ry,rz);m.castShadow=m.receiveShadow=true;g.add(m);return m;}
function C(g,rt,rb,h,mat,x=0,y=0,z=0,rx=0,ry=0,rz=0,seg=24,open=false,ts=0,tl=TAU){const m=new THREE.Mesh(new THREE.CylinderGeometry(rt,rb,h,seg,1,open,ts,tl),mat);m.position.set(x,y,z);m.rotation.set(rx,ry,rz);m.castShadow=m.receiveShadow=true;g.add(m);return m;}
function SPH(g,r,mat,x=0,y=0,z=0,sx=1,sy=1,sz=1){const m=new THREE.Mesh(new THREE.SphereGeometry(r,20,14),mat);m.position.set(x,y,z);m.scale.set(sx,sy,sz);m.castShadow=true;g.add(m);return m;}
function TOR(g,r,t,mat,x=0,y=0,z=0,rx=0,ry=0,rz=0,arc=TAU){const m=new THREE.Mesh(new THREE.TorusGeometry(r,t,10,32,arc),mat);m.position.set(x,y,z);m.rotation.set(rx,ry,rz);m.castShadow=true;g.add(m);return m;}
function EX(g,pts,depth,mat,x=0,y=0,z=0,rx=0,ry=0,rz=0,holes=[],bev=0){const s=new THREE.Shape(pts.map(p=>new THREE.Vector2(p[0],p[1])));holes.forEach(h=>s.holes.push(h));const m=new THREE.Mesh(new THREE.ExtrudeGeometry(s,{depth,bevelEnabled:!!bev,bevelSize:bev,bevelThickness:bev,bevelSegments:2}),mat);m.geometry.translate(0,0,-depth/2);m.position.set(x,y,z);m.rotation.set(rx,ry,rz);m.castShadow=m.receiveShadow=true;g.add(m);return m;}
function TUBE(g,pts,r,mat){const c=new THREE.CatmullRomCurve3(pts.map(p=>new THREE.Vector3(...p)));const m=new THREE.Mesh(new THREE.TubeGeometry(c,48,r,10,false),mat);m.castShadow=true;g.add(m);return m;}
function ellipseHole(x,y,a,b){const p=new THREE.Path();p.absellipse(x,y,a,b,0,TAU,true);return p;}
function sawHandle(g,mat,x,s=1){EX(g,[[.4,.3],[-4.4,0],[-5.3,1.4],[-4.6,5.6],[-1.2,6],[.6,4.9]].map(p=>[p[0]*s+x,p[1]*s]),.9*s,mat,0,0,0,0,0,0,[ellipseHole(-2.6*s+x,3*s,1.05*s,1.7*s)],.12);C(g,.16,.16,1.1*s,MM.brass,x-1*s,2*s,0,Math.PI/2);C(g,.16,.16,1.1*s,MM.brass,x-1.2*s,4.2*s,0,Math.PI/2);}
function blade2(g,len,h,toe,th=.035,mat=MM.blade){EX(g,[[0,0],[len,0],[len,toe],[0,h]],th,mat);for(let x=.3;x<len;x+=.55)EX(g,[[x-.2,0],[x+.2,0],[x,-.18]],th*.9,mat);}
const MB={
 hand:()=>{const g=new THREE.Group();B(g,3.6,1,4,MM.cream,0,0,0);[-1.3,-.45,.45,1.3].forEach((x,i)=>C(g,.42,.42,3.2+(i%3?.4:0),MM.cream,x,0,3.6,Math.PI/2));C(g,.45,.45,2.6,MM.cream,2.2,0,.6,Math.PI/2,0,-.9);B(g,3.7,1.05,1.6,MM.blue,0,0,-2.6);return g;},
 panel:o=>{const g=new THREE.Group();blade2(g,o.len,o.h,o.h*.42);sawHandle(g,o.c==='walnut'?MM.walnut:MM.beech,0);return g;},
 back:o=>{const g=new THREE.Group();blade2(g,o.len,o.h,o.h,.025);B(g,o.len+.2,.4,.16,MM.brass,o.len/2,o.h+.12,0);if(o.straight){C(g,.42,.5,4.5,MM.beech,-2.4,o.h*.7,0,0,0,Math.PI/2);}else sawHandle(g,MM.beech,0,.8);if(o.box){const z=1.8;B(g,o.len+4,.75,4.5,MM.beech,o.len/2,-1.2,0);B(g,o.len+4,3,.75,MM.beech,o.len/2,.6,z);B(g,o.len+4,3,.75,MM.beech,o.len/2,.6,-z);}return g;},
 pull:o=>{const g=new THREE.Group();EX(g,[[0,0],[o.len,o.dbl?.6:0],[o.len,o.h-(o.dbl?.6:0)],[0,o.h*(o.dbl?.62:1)],[0,o.dbl?o.h*.38:0]],.02,MM.blade,0,0,0);if(o.spine)B(g,o.len,.35,.14,MM.black,o.len/2,o.h,0);
  const hy=o.dbl?o.h/2:o.h*.55;C(g,.45,.5,10,MM.beech,-5.2,hy,0,0,0,Math.PI/2);for(let i=0;i<9;i++)TOR(g,.48,.06,MM.walnut,-1.4-i*.9,hy,0,0,Math.PI/2);C(g,.3,.3,1,MM.brass,-.3,hy,0,0,0,Math.PI/2);return g;},
 flush:()=>{const g=new THREE.Group();EX(g,[[0,0],[7,0],[7,1.4],[0,1]],.012,MM.blade);C(g,.42,.48,5.5,MM.red,-2.8,.5,0,0,0,Math.PI/2);C(g,.44,.44,1.5,MM.rubber,-1.2,.5,0,0,0,Math.PI/2);return g;},
 frame:o=>{const g=new THREE.Group();
  if(o.k==='coping'){TUBE(g,[[0,0,0],[0,4.5,0],[2,5.3,0],[6,5.3,0],[7.6,4.5,0],[7.6,0,0]],.13,MM.chrome);B(g,7.6,.12,.02,MM.blade,3.8,0,0);C(g,.48,.55,4,MM.beech,-.05,-2.2,0);}
  else if(o.k==='fret'){TUBE(g,[[0,0,0],[0,6,0],[3,7,0],[11,7,0],[12.5,6,0],[12.5,0,0]],.14,MM.alu);B(g,12.5,.05,.015,MM.blade,6.25,0,0);C(g,.48,.55,4,MM.beech,-.05,-2.2,0);}
  else if(o.k==='hack'){B(g,12,.5,.3,MM.blue,6,3,0);B(g,.5,3.3,.3,MM.blue,0,1.4,0);B(g,.5,3.3,.3,MM.blue,12,1.4,0);B(g,12,.45,.03,MM.blade,6,0,0);EX(g,[[0,0],[-1,-.2],[-2.2,-3.6],[-.8,-4],[.4,-.6]],.9,MM.black,0,3,0);}
  else{B(g,.8,13,1,MM.beech,0,6.5,0);B(g,.8,13,1,MM.beech,22,6.5,0);B(g,22,.9,.9,MM.beech,11,6.5,0);TUBE(g,[[0,12.6,0],[11,12.4,0],[22,12.6,0]],.06,MM.cream);B(g,22,1,.03,MM.blade,11,.3,0);C(g,.4,.4,3.5,MM.beech,0,-1.5,0);C(g,.4,.4,3.5,MM.beech,22,-1.5,0);}
  return g;},
 keyhole:()=>{const g=new THREE.Group();EX(g,[[0,0],[9,.6],[9,.8],[0,1.6]],.04,MM.blade);EX(g,[[0,0],[-1,-.2],[-1.8,-3.6],[-.4,-4],[.6,-.4]].map(p=>[p[0],p[1]+1.6]),.8,MM.orange);return g;},
 circ:()=>{const g=new THREE.Group();B(g,12,.25,7,MM.alu,0,0,0);C(g,3.6,3.6,.08,MM.blade,1,2.4,-1.5,Math.PI/2);C(g,3.9,3.9,1.4,MM.teal,1,2.4,-1.5,Math.PI/2,0,0,32,false,Math.PI/2,Math.PI*1.05);C(g,2,2,5,MM.dsteel,1,3.2,1.8,Math.PI/2);TOR(g,1.8,.45,MM.black,-3,4.5,1,0,0,0,Math.PI);B(g,2.5,1.2,1.4,MM.teal,-4.2,4.2,1);return g;},
 jig:()=>{const g=new THREE.Group();B(g,7,3.2,2.4,MM.teal,0,3,0);TOR(g,2.4,.5,MM.black,-.5,4.6,0,0,0,0,Math.PI);B(g,8,.2,3.2,MM.alu,0,1.2,0);B(g,.6,2.6,.05,MM.blade,2.4,.1,0);B(g,1.6,1.6,2.2,MM.black,3.9,2.4,0);return g;},
 recip:()=>{const g=new THREE.Group();C(g,1.4,1.6,13,MM.teal,0,2,0,0,0,Math.PI/2);B(g,4,3.4,2,MM.black,-7.2,1.2,0);B(g,1,2.4,2.6,MM.dsteel,7,2,0);EX(g,[[0,0],[7,.3],[7,1.1],[0,1.3]],.05,MM.blade,7.4,1.4,0);return g;},
 miter:()=>{const g=new THREE.Group();B(g,20,1.2,14,MM.machine,0,0,0);C(g,6,6,.6,MM.table,0,.85,1);B(g,18,2.6,.6,MM.alu,0,2.4,-2);B(g,2.4,8,2.4,MM.grey,0,4.5,-5);const h=new THREE.Group();h.position.set(0,8.6,-3);h.rotation.x=-.45;g.add(h);C(h,5,5,.08,MM.blade,0,0,4,0,0,Math.PI/2);C(h,5.6,5.6,1.6,MM.teal,0,0,4,0,0,Math.PI/2,32,false,0,Math.PI);C(h,2,2,4.5,MM.dsteel,2.6,1,4,0,0,Math.PI/2);B(h,1.2,1.2,6,MM.black,0,3.5,6.8);return g;},
 slider:()=>{const g=MB.miter();C(g,.5,.5,14,MM.chrome,-1.2,9.5,-5,Math.PI/2);C(g,.5,.5,14,MM.chrome,1.2,9.5,-5,Math.PI/2);return g;},
 table:()=>{const g=new THREE.Group();B(g,27,1.2,20,MM.table,0,0,0);B(g,22,14,16,MM.machine,0,-7.6,0);C(g,5,5,.1,MM.blade,0,1,0,0,0,Math.PI/2,40,false,0,Math.PI);B(g,2,.25,7,MM.red,0,4.2,-3);B(g,2,2.4,22,MM.alu,8,1.8,0);C(g,1.4,1.4,1,MM.dsteel,0,-4,8.6,Math.PI/2);return g;},
 track:()=>{const g=MB.circ();B(g,40,.4,6,MM.alu,6,-.4,0);return g;},
 band:()=>{const g=new THREE.Group();B(g,14,30,6,MM.machine,-4,15,0);B(g,6,8,6,MM.machine,4,4,0);B(g,6,6,6,MM.machine,4,26,0);B(g,16,.8,16,MM.table,3,12.5,0);B(g,.08,12,.6,MM.blade,4,18,0);B(g,1,7,1,MM.dsteel,4,25,0);B(g,10,8,10,MM.machine,-2,-4,0);return g;},
 scroll:()=>{const g=new THREE.Group();B(g,18,4,8,MM.machine,0,0,0);B(g,16,.5,11,MM.table,2,2.3,0);B(g,3,10,3,MM.machine,-8,6,0);B(g,16,2.4,2.4,MM.machine,-1,11.5,0);B(g,.04,9,.1,MM.blade,6.5,6.5,0);return g;},
 egg:()=>{const g=new THREE.Group();C(g,.35,.35,12,MM.iron,0,0,0);C(g,.7,.6,3.5,MM.red,0,7.4,0);TOR(g,2,.22,MM.red,.6,-.5,0,0,Math.PI/2);for(let i=0;i<4;i++)B(g,.12,3.8,.12,MM.red,.6,-.5,0,i*Math.PI/4);C(g,.35,.35,2,MM.beech,.6,-.5,2.6,Math.PI/2);C(g,.45,.3,1.4,MM.chrome,0,-6.6,0);C(g,.06,.06,2.5,MM.steel,0,-8.6,0);return g;},
 brace:()=>{const g=new THREE.Group();TUBE(g,[[0,8,0],[0,4,0],[3.5,3,0],[3.5,-3,0],[0,-4,0],[0,-7,0]],.22,MM.chrome);SPH(g,1.3,MM.beech,0,8.6,0,1,.6,1);C(g,.6,.6,2.4,MM.beech,3.5,0,0);C(g,.5,.35,1.6,MM.chrome,0,-7.6,0);TUBE(g,[[0,-8.4,0],[.15,-9.4,0],[-.15,-10.4,0],[.15,-11.4,0],[0,-12.4,0]],.12,MM.steel);return g;},
 cordless:()=>{const g=new THREE.Group();C(g,1.3,1.4,6.5,MM.teal,0,6.5,0,0,0,Math.PI/2);B(g,1.6,5.2,2,MM.black,-1.6,3.2,0,0,0,.18);B(g,3.8,1.8,3,MM.dsteel,-1.2,.2,0);C(g,.7,.55,1.8,MM.black,4.2,6.5,0,0,0,Math.PI/2);C(g,.12,.12,3,MM.steel,6.4,6.5,0,0,0,Math.PI/2);return g;},
 corded:()=>{const g=new THREE.Group();C(g,1.5,1.6,8,MM.blue,0,6.5,0,0,0,Math.PI/2);B(g,1.6,5,2,MM.black,-2.4,3.6,0,0,0,.18);C(g,.8,.65,2,MM.dsteel,5.1,6.5,0,0,0,Math.PI/2);C(g,.14,.14,3,MM.steel,7.5,6.5,0,0,0,Math.PI/2);TUBE(g,[[-2.9,1.2,0],[-3.6,-1,0],[-6,-2,1],[-9,-1.5,2]],.18,MM.black);return g;},
 press:()=>{const g=new THREE.Group();B(g,12,1.4,16,MM.machine,0,0,0);C(g,1.2,1.2,34,MM.chrome,0,17,-5);B(g,10,1,10,MM.table,0,12,1);B(g,7,7,12,MM.machine,0,32,-1);C(g,.8,.8,4,MM.chrome,0,27,3);for(let i=0;i<3;i++)C(g,.18,.18,5,MM.chrome,3.5,32,1,0,0,Math.PI/2+i*2.1);return g;},
 bit:o=>{const g=new THREE.Group(),r=Math.max(.06,o.d/2);
  if(o.t==='twist'||o.t==='brad'){C(g,r,r,4,MM.steel,0,2,0);C(g,0,r,r*1.2,MM.steel,0,-r*.6,0);for(let i=0;i<6;i++)TOR(g,r*.9,r*.15,MM.dsteel,0,.4+i*.6,0,Math.PI/2+.3);}
  else if(o.t==='auger'){C(g,.18,.18,8,MM.steel,0,5,0);TUBE(g,Array.from({length:20},(_,i)=>[Math.cos(i*.9)*r*.8,i*.18,Math.sin(i*.9)*r*.8]),r*.22,MM.steel);C(g,0,.12,.4,MM.steel,0,-.2,0);}
  else if(o.t==='spade'){C(g,.12,.12,5,MM.steel,0,4,0);B(g,o.d,1.6,.08,MM.chrome,0,.8,0);EX(g,[[-.12,0],[.12,0],[0,-.5]],.08,MM.chrome);}
  else if(o.t==='forstner'){C(g,.2,.2,3,MM.steel,0,2.4,0);C(g,r,r,.6,MM.dsteel,0,.3,0);C(g,0,.08,.15,MM.steel,0,-.08,0);}
  else if(o.t==='holesaw'){C(g,r,r,1.8,MM.dsteel,0,.9,0,0,0,0,40,true);C(g,r*.6,r*.6,.1,MM.dsteel,0,1.8,0);C(g,.2,.2,2.5,MM.steel,0,2.8,0);C(g,.12,.12,3,MM.steel,0,.3,0);}
  else if(o.t==='plug'){C(g,r*1.4,r*1.4,1,MM.dsteel,0,.5,0,0,0,0,24,true);C(g,.15,.15,2,MM.steel,0,1.8,0);}
  else{C(g,.25,0,.5,MM.chrome,0,0,0,Math.PI);C(g,.12,.12,2.5,MM.steel,0,1.5,0);}
  return g;},
 pencil:()=>{const g=new THREE.Group();B(g,7,.5,.24,MM.red,0,0,0);B(g,.8,.32,.16,MM.cork,3.9,0,0);B(g,.3,.15,.06,MM.lead,4.4,0,0);return g;},
 mech:()=>{const g=new THREE.Group();C(g,.18,.18,5.5,MM.black,0,0,0,0,0,Math.PI/2);C(g,0,.16,.6,MM.chrome,3.05,0,0,0,0,-Math.PI/2);C(g,.02,.02,.3,MM.lead,3.5,0,0,0,0,Math.PI/2);B(g,1.8,.1,.06,MM.chrome,-1.6,.2,0);return g;},
 knife:()=>{const g=new THREE.Group();EX(g,[[0,0],[2.4,.5],[2.6,.5],[0,.6]],.06,MM.blade);C(g,.32,.32,4,MM.rosewood,-2,.3,0,0,0,Math.PI/2);C(g,.33,.33,.4,MM.brass,-.1,.3,0,0,0,Math.PI/2);return g;},
 speed:()=>{const g=new THREE.Group();EX(g,[[0,0],[7,0],[0,7]],.12,MM.alu,0,0,0,0,0,0,[ellipseHole(1.8,1.8,.6,.6)]);B(g,7,.6,.6,MM.alu,3.5,-.3,.2);return g;},
 gauge:()=>{const g=new THREE.Group();B(g,8,.75,.75,MM.beech,0,0,0);B(g,1,2.6,2.6,MM.rosewood,-1,0,0);C(g,.2,.2,.8,MM.brass,-1,1.4,0);C(g,.03,0,.3,MM.steel,3.8,-.45,0);return g;},
 compass:()=>{const g=new THREE.Group();C(g,.09,.06,5,MM.chrome,-.8,0,0,0,0,.33);C(g,.09,.06,5,MM.chrome,.8,0,0,0,0,-.33);C(g,.35,.35,.4,MM.chrome,0,2.5,0,Math.PI/2);C(g,.12,.12,.9,MM.brass,0,3.1,0);C(g,.05,.05,.6,MM.lead,1.6,-2.5,0);TUBE(g,[[-1.4,1,0],[0,1.3,0],[1.4,1,0]],.04,MM.chrome);return g;},
 chalk:()=>{const g=new THREE.Group();C(g,1.8,1.8,1.4,MM.blue,0,0,0,Math.PI/2);C(g,.25,.25,1,MM.black,1.2,0,1,Math.PI/2);B(g,.4,.4,1.6,MM.black,1.2,0,1.6);TUBE(g,[[-1.8,0,0],[-5,-.4,0],[-9,-.8,0]],.03,MM.blue);B(g,.5,.5,.3,MM.brass,-9.2,-.8,0);return g;},
 center:()=>{const g=new THREE.Group();EX(g,[[0,0],[6,0],[3,3]],.1,MM.alu);B(g,.15,5.5,.12,MM.dsteel,3,1.5,0);return g;},
 hplane:o=>{const g=new THREE.Group(),L=o.len,h=o.low?1.4:2.1;B(g,L,.35,2.3,MM.iron,0,0,0);B(g,L*.94,h,.16,MM.iron,0,h/2,1.07);B(g,L*.94,h,.16,MM.iron,0,h/2,-1.07);
  const bl=B(g,.12,3.4,1.9,MM.chrome,o.low?L*.1:-L*.04,h*.9,0,0,0,o.low?-.8:-.75);B(g,.4,2.2,1.6,MM.dsteel,o.low?L*.15:-L*.02,h*1.05,0,0,0,o.low?-.8:-.75);
  if(!o.low){EX(g,[[0,0],[1.1,0],[1.6,3.4],[.2,3.4],[-.2,2.4],[.4,2.2]],.9,MM.walnut,-L*.36,.2,0,0,0,0,[],.1);C(g,.55,.65,1.4,MM.walnut,L*.36,.9,0);}else C(g,.7,.9,.6,MM.iron,L*.32,1.2,0);return g;},
 pplane:()=>{const g=new THREE.Group();B(g,11,.4,3.6,MM.alu,0,0,0);B(g,10,3.4,3.2,MM.teal,0,2,0);TOR(g,2.6,.5,MM.black,-2.5,4.2,0,0,0,0,Math.PI);C(g,.8,.8,1.4,MM.black,4,4.2,0);return g;},
 thick:()=>{const g=new THREE.Group();B(g,13,4,16,MM.machine,0,0,0);B(g,13,.5,32,MM.table,0,-1.8,0);B(g,14,6,14,MM.machine,0,6,0);for(let i=0;i<4;i++)C(g,.5,.5,8,MM.chrome,i<2?-5.5:5.5,3,i%2?-5.5:5.5);TOR(g,2,.2,MM.chrome,0,9.4,0,Math.PI/2);B(g,.4,3,.4,MM.black,2,10.4,0);return g;},
 sblock:()=>{const g=new THREE.Group();B(g,2.6,1.1,5,MM.rubber,0,.6,0);B(g,2.8,.06,5.2,MM.paper,0,0,0);return g;},
 sponge:()=>{const g=new THREE.Group();B(g,2.8,1,4.4,MM.foam,0,.5,0,0,0,0);return g;},
 palm:()=>{const g=new THREE.Group();B(g,4.5,.6,4.5,MM.black,0,.3,0);B(g,4,3,3.2,MM.green,0,2.1,0);SPH(g,1.6,MM.black,0,4,0,1,.6,1);return g;},
 ros:()=>{const g=new THREE.Group();C(g,2.5,2.5,.5,MM.black,0,.25,0,0,0,0,40);SPH(g,2.4,MM.yellow,0,1.4,0,1,.9,1);C(g,.6,.6,3,MM.black,-2.8,1.4,0,0,0,Math.PI/2);return g;},
 detail:()=>{const g=new THREE.Group();EX(g,[[-2,0],[2,0],[0,3.4]],.5,MM.black,0,.25,0,Math.PI/2);C(g,1.1,1.2,4.5,MM.orange,0,2.6,0,0,0,.6);return g;},
 belt:()=>{const g=new THREE.Group();C(g,1,1,3.4,MM.dsteel,-4,1,0,Math.PI/2);C(g,1,1,3.4,MM.dsteel,4,1,0,Math.PI/2);B(g,8,.1,3.2,MM.paper,0,0,0);B(g,8,.1,3.2,MM.paper,0,2,0);B(g,8,3,3.6,MM.blue,0,3.2,0);TOR(g,2.2,.5,MM.black,-1,5,0,0,0,0,Math.PI);C(g,.8,.8,1.6,MM.black,3.6,5,0);return g;},
 drum:()=>{const g=new THREE.Group();B(g,22,8,14,MM.machine,0,4,0);C(g,3,3,20,MM.machine,0,10,0,0,0,Math.PI/2,24,false,0,Math.PI);B(g,30,.5,12,MM.black,0,8.2,0);return g;},
 scraper:()=>{const g=new THREE.Group();EX(g,[[0,0],[6,0],[6,2.5],[0,2.5]],.03,MM.blade,0,0,0,-.2);return g;},
 wool:()=>{const g=new THREE.Group();for(let i=0;i<9;i++)SPH(g,1.1,MM.wool,Math.sin(i*2.3)*1.2,Math.cos(i*1.7)*.5,Math.cos(i*2.3)*1.2,1.2,.7,1);return g;},
 bottle:o=>{const g=new THREE.Group();C(g,1.2,1.3,5,MM.cream,0,2.5,0);C(g,1.25,1.25,2.4,new THREE.MeshStandardMaterial({color:o.c||0xe8c34a,roughness:.5}),0,2.5,0);C(g,.5,1.1,1,MM.cream,0,5.5,0);C(g,.12,.35,1,new THREE.MeshStandardMaterial({color:o.c||0xe8c34a,roughness:.5}),0,6.5,0);return g;},
 tube:()=>{const g=new THREE.Group();C(g,.5,.5,3,MM.chrome,0,1.5,0);SPH(g,.5,MM.chrome,0,0,0,1,.4,1);C(g,.05,.3,1,MM.red,0,3.5,0);return g;},
 syringe:()=>{const g=new THREE.Group();C(g,.45,.45,5,MM.glass,-.5,2.5,0);C(g,.45,.45,5,MM.glass,.5,2.5,0);C(g,.4,.4,3.6,MM.cream,-.5,2,0);C(g,.4,.4,3.6,MM.yellow,.5,2,0);B(g,2.4,.3,.8,MM.black,0,5.6,0);C(g,.1,.3,1.2,MM.black,0,-.6,0);return g;},
 caulk:()=>{const g=new THREE.Group();C(g,1,1,8,MM.cream,0,4,0);C(g,1.02,1.02,4,MM.orange,0,4,0);C(g,.1,.45,2.4,MM.cream,0,9.2,0);return g;},
 nail:o=>{const g=new THREE.Group(),s=o.s||1;for(let i=0;i<3;i++){const n=new THREE.Group();C(n,.05*s,.05*s,2.4*s,MM.steel,0,0,0);C(n,.13*s,.13*s,.04*s,MM.steel,0,1.2*s,0);C(n,0,.05*s,.2*s,MM.steel,0,-1.3*s,0,Math.PI);n.position.set(i*.6-.6,0,i*.3);n.rotation.z=1.3+i*.15;g.add(n);}return g;},
 screw:o=>{const g=new THREE.Group(),m=o.c?new THREE.MeshStandardMaterial({color:o.c,roughness:.4,metalness:.6}):MM.brass;C(g,.32,.08,.18,m,0,1.6,0);C(g,.08,.08,2.6,m,0,.3,0);for(let i=0;i<10;i++)TOR(g,.11,.025,m,0,-.8+i*.24,0,Math.PI/2+.15);B(g,.4,.04,.06,MM.black,0,1.7,0);g.rotation.z=1.2;return g;},
 pocket:()=>{const g=MB.screw({});const j=new THREE.Group();B(j,3,2,2,MM.blue,0,0,0);C(j,.3,.3,3,MM.dsteel,0,.5,0,.8);g.add(j);j.position.set(0,-2.5,0);return g;},
 dowel:()=>{const g=new THREE.Group();for(let i=0;i<3;i++){C(g,.19,.19,2,MM.beech,i*.5,0,i*.2,0,0,1.4);}return g;},
 biscuit:()=>{const g=new THREE.Group();SPH(g,1.2,MM.beech,0,0,0,1,.1,.6);SPH(g,1.2,MM.beech,.6,.25,.4,1,.1,.6);return g;},
 domino:()=>{const g=new THREE.Group();B(g,1.8,.4,1,MM.beech,0,0,0);C(g,.5,.5,.4,MM.beech,.9,0,0);C(g,.5,.5,.4,MM.beech,-.9,0,0);return g;},
 dovetail:()=>{const g=new THREE.Group(),a=SP.cherry.base,m1=new THREE.MeshStandardMaterial({color:0xc98457,roughness:.5}),m2=new THREE.MeshStandardMaterial({color:0x7a4f33,roughness:.5});
  B(g,6,.75,4,m1,0,0,0);for(let i=0;i<3;i++)EX(g,[[-.6,0],[.6,0],[.9,1],[-.9,1]],.75,m1,-1.4+i*1.4,.37,0,Math.PI/2);B(g,.75,6,4,m2,3.4,3,0);return g;},
 boxj:()=>{const g=new THREE.Group(),m1=new THREE.MeshStandardMaterial({color:0xd8b98a,roughness:.5}),m2=new THREE.MeshStandardMaterial({color:0x8a5c3c,roughness:.5});B(g,6,.75,4,m1,0,0,0);for(let i=0;i<4;i++)B(g,.75,.75,.5,i%2?m2:m1,3.3,0,-1.75+i*1);B(g,.75,6,4,m2,3.7,3.4,0);return g;},
 mt:()=>{const g=new THREE.Group(),m1=new THREE.MeshStandardMaterial({color:0xc9a06a,roughness:.5});B(g,2,6,2,m1,0,0,0);B(g,6,1.5,1.5,m1,4,0,0);B(g,1.6,.9,.6,m1,7.8,0,0);return g;},
 lap:()=>{const g=new THREE.Group(),m1=new THREE.MeshStandardMaterial({color:0xc9a06a,roughness:.5}),m2=new THREE.MeshStandardMaterial({color:0xa57a4e,roughness:.5});B(g,8,.75,3,m1,0,0,0);B(g,3,.75,8,m2,1,.4,0);return g;},
 bracket:()=>{const g=new THREE.Group();B(g,3,.12,1,MM.dsteel,1.5,0,0);B(g,.12,3,1,MM.dsteel,0,1.5,0);for(let i=0;i<2;i++){C(g,.15,.15,.14,MM.black,1+i*1.2,0,0);C(g,.15,.15,.14,MM.black,0,1+i*1.2,0,0,0,Math.PI/2);}return g;},
 can:o=>{const g=new THREE.Group();C(g,2.1,2.1,4.6,MM.chrome,0,2.3,0,0,0,0,32);C(g,2.13,2.13,3,new THREE.MeshStandardMaterial({color:new THREE.Color(...o.col),roughness:.6}),0,2.3,0,0,0,0,32,true);C(g,1.9,1.9,.15,MM.chrome,0,4.65,0);TOR(g,1.6,.06,MM.chrome,0,4.2,0,0,0,0,Math.PI);return g;},
 pen:o=>{const g=new THREE.Group();C(g,.35,.3,4.5,MM.cork,-2,0,0,0,0,Math.PI/2);C(g,.3,.3,1.5,MM.black,-4.8,0,0,0,0,Math.PI/2);C(g,.06,.06,1.4,MM.brass,.9,0,0,0,0,Math.PI/2);C(g,.0,.06,.25,MM.brass,1.7,0,0,0,0,-Math.PI/2);if(o.id==='shade')B(g,.5,.05,.25,MM.brass,1.8,0,0);TUBE(g,[[-5.5,0,0],[-7,-1,.5],[-9,-1.6,1.4]],.1,MM.black);return g;},
 brand:o=>{const g=new THREE.Group();C(g,.45,.5,4,MM.beech,-6,0,0,0,0,Math.PI/2);C(g,.12,.12,7,MM.dsteel,-.6,0,0,0,0,Math.PI/2);C(g,1,1,.3,MM.dsteel,3,0,0,0,0,Math.PI/2);return g;},
 hammer:()=>{const g=new THREE.Group();C(g,.45,.5,12,MM.beech,0,0,0);B(g,1,1,4.2,MM.dsteel,0,6.2,.4);C(g,.55,.55,.9,MM.dsteel,0,6.2,2.6,Math.PI/2);EX(g,[[0,0],[.5,0],[.9,-2.2],[.6,-2.4]],.8,MM.dsteel,0,6.4,-1.7,0,Math.PI/2);return g;},
 catspaw:()=>{const g=new THREE.Group();B(g,.6,11,.5,MM.blue,0,0,0);B(g,.7,2.2,.5,MM.blue,.5,6,0,0,0,-1.2);B(g,.7,1.8,.5,MM.blue,.6,-6,0,0,0,1.1);return g;},
 flatbar:()=>{const g=new THREE.Group();B(g,1.6,12,.2,MM.blue,0,0,0);B(g,1.6,2.2,.2,MM.blue,.4,-6.6,0,0,0,.8);B(g,1.6,1.2,.2,MM.blue,.3,6.4,0,0,0,-.5);return g;},
 wrecking:()=>{const g=new THREE.Group();C(g,.4,.4,26,MM.red,0,0,0,0,0,0,6);TUBE(g,[[0,13,0],[0,15,0],[1.6,16.2,0],[3,15,0],[3,14,0]],.4,MM.red);B(g,.8,2,.4,MM.red,.4,-13.6,0,0,0,.5);return g;},
 mallet:()=>{const g=new THREE.Group();C(g,.45,.45,11,MM.beech,0,0,0);C(g,1.4,1.4,4.4,MM.rubber,0,5.8,0,Math.PI/2);return g;}
};
function modelFor(cat,v){
 const m=v&&v.m,t=typeof m==='string'?m:m&&m.t;
 if(cat==='hand')return MB.hand();if(cat==='bit')return MB.bit(v);if(cat==='finish')return MB.can(v);
 if(cat==='burn')return MB[v.m](v);if(cat==='drill')return MB[v.m]();
 const f=MB[t];return f?f(typeof m==='object'?m:v):MB.hand();
}
function disposeTree(o){o.traverse(x=>{if(x.geometry)x.geometry.dispose();});}
const TH={ok:false,cache:new Map(),queue:[],live:null,liveKey:'',spin:0};
function thumbInit(canvas){
 try{TH.r=new THREE.WebGLRenderer({canvas,alpha:true,antialias:true,preserveDrawingBuffer:true});}catch(e){return;}
 TH.r.setPixelRatio(1);TH.r.setSize(240,180,false);TH.r.outputEncoding=THREE.sRGBEncoding;TH.r.toneMapping=THREE.ACESFilmicToneMapping;TH.r.toneMappingExposure=1.15;
 TH.scene=new THREE.Scene();TH.cam=new THREE.PerspectiveCamera(26,4/3,.1,2000);
 TH.scene.add(new THREE.HemisphereLight(0xfff4e6,0x3a2f28,.8));const k=new THREE.DirectionalLight(0xffffff,1.5);k.position.set(3,6,5);TH.scene.add(k);const r=new THREE.DirectionalLight(0xffd9a8,.7);r.position.set(-5,2,-3);TH.scene.add(r);
 const pm=new THREE.PMREMGenerator(TH.r),es=new THREE.Scene();es.add(new THREE.Mesh(new THREE.BoxGeometry(100,100,100),new THREE.MeshBasicMaterial({color:0x52463c,side:THREE.BackSide})));const l=new THREE.Mesh(new THREE.PlaneGeometry(60,30),new THREE.MeshBasicMaterial());l.material.color.setRGB(5,4.8,4.4);l.position.set(0,49,0);l.rotation.x=Math.PI/2;es.add(l);const w=l.clone();w.position.set(49,10,0);w.rotation.set(0,-Math.PI/2,0);es.add(w);
 TH.scene.environment=pm.fromScene(es,.04).texture;TH.pivot=new THREE.Group();TH.scene.add(TH.pivot);TH.ok=true;}
function thumbFrame(obj){const wrap=new THREE.Group();wrap.add(obj);const b=new THREE.Box3().setFromObject(wrap),c=b.getCenter(new THREE.Vector3()),s=b.getSize(new THREE.Vector3());obj.position.sub(c);return{wrap,rad:Math.max(.5,s.length()/2)};}
function thumbShoot(f,rot){TH.pivot.clear();TH.pivot.add(f.wrap);TH.pivot.rotation.set(.15,rot,0);const d=f.rad*3.1;TH.cam.position.set(d*.3,d*.42,d*.86);TH.cam.lookAt(0,0,0);TH.r.render(TH.scene,TH.cam);}
function thumbURL(key,build){if(TH.cache.has(key))return TH.cache.get(key);if(!TH.queue.some(q=>q.key===key))TH.queue.push({key,build});return'';}
function thumbPump(n,onDone){if(!TH.ok||!TH.queue.length)return;for(let i=0;i<n&&TH.queue.length;i++){const{key,build}=TH.queue.shift();try{const f=thumbFrame(build());thumbShoot(f,-.55);TH.cache.set(key,TH.r.domElement.toDataURL('image/png'));disposeTree(f.wrap);}catch(e){TH.cache.set(key,'');}onDone&&onDone(key);}if(TH.live)TH.pivot.clear();}
function thumbLive(key,build,dt){if(!TH.ok)return;if(TH.liveKey!==key){if(TH.live)disposeTree(TH.live.wrap);TH.live=thumbFrame(build());TH.liveKey=key;}TH.spin+=dt*.6;thumbShoot(TH.live,-.55+Math.sin(TH.spin)*.7);}
