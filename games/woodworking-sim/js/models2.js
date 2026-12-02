/* Woodworking Sim — models for the v3 tools */
(()=>{const S=(c,r=.5,m=0)=>new THREE.MeshStandardMaterial({color:c,roughness:r,metalness:m});
 Object.assign(MM,{tape:S(0xf2c21b,.4),gripR:S(0x2b2b2b,.85),screen:S(0x9fd3b0,.2),pipe:S(0x2a2c2e,.4,.7),rawwood:S(0xd9b583,.6),strap:S(0xd84b20,.7),purple:S(0x6a3fa0,.5)});})();
const COLMAT={yellow:MM.yellow,red:MM.red,green:MM.green,blue:MM.blue,teal:MM.teal,orange:MM.orange};
Object.assign(MB,{
 tape:()=>{const g=new THREE.Group();B(g,3,3,1.6,MM.yellow,0,0,0);C(g,1.2,1.2,1.62,MM.black,0,.2,0,Math.PI/2);B(g,6,.06,1,MM.tape,4.4,-1.45,0);B(g,.2,.4,1.05,MM.steel,7.4,-1.3,0);return g;},
 fold:()=>{const g=new THREE.Group();for(let i=0;i<6;i++){const s=B(g,6,.12,.65,MM.cream,i*5.2,0,0,0,0,i%2?.35:-.35);s.position.y=0;}return g;},
 rule:()=>{const g=new THREE.Group();B(g,12,.04,1,MM.chrome,0,0,0);for(let i=0;i<24;i++)B(g,.02,.045,i%2?.25:.4,MM.black,-5.75+i*.5,.01,.3);return g;},
 calipers:()=>{const g=new THREE.Group();B(g,8,.6,.15,MM.chrome,0,0,0);B(g,.4,2.2,.16,MM.chrome,-3.8,-1,0);B(g,1.4,1.2,.4,MM.black,1,.1,.1);B(g,.4,2.2,.16,MM.chrome,1.6,-1,0);B(g,.9,.5,.05,MM.screen,1,.2,.32);return g;},
 combo:()=>{const g=new THREE.Group();B(g,12,.06,1,MM.chrome,0,0,0);EX(g,[[-1.5,0],[1.5,0],[1.5,1],[.3,2.5],[-1.5,2.5]],.9,MM.iron,-3,-1.2,0,Math.PI/2);return g;},
 protractor:()=>{const g=new THREE.Group();C(g,3,3,.06,MM.glass,0,0,0,0,0,0,40,false,0,Math.PI);B(g,6.4,.06,.4,MM.chrome,0,0,0);B(g,7,.06,.4,MM.chrome,1,0,1.6,0,.6);return g;},
 moisture:()=>{const g=new THREE.Group();B(g,2.4,4.6,.9,MM.yellow,0,0,0);B(g,1.8,1.2,.1,MM.screen,0,1,.46);C(g,.05,.05,.7,MM.steel,-.5,2.6,0);C(g,.05,.05,.7,MM.steel,.5,2.6,0);return g;},
 straight:()=>{const g=new THREE.Group();B(g,24,.2,2,MM.alu,0,0,0);return g;},
 contour:()=>{const g=new THREE.Group();B(g,6,.3,.5,MM.black,0,.8,0);B(g,6,.3,.5,MM.black,0,-.8,0);for(let i=0;i<40;i++)B(g,.04,2.6+Math.sin(i*.3)*.4,.06,MM.steel,-2.9+i*.148,Math.sin(i*.3)*.2,0);return g;},
 story:()=>{const g=new THREE.Group();B(g,24,.75,.5,MM.rawwood,0,0,0);for(let i=0;i<6;i++)B(g,.03,.76,.51,MM.black,-10+i*4.2,0,0);return g;},
 framing:()=>{const g=new THREE.Group();B(g,24,.1,2,MM.blue,0,0,0);B(g,1.5,.1,16,MM.blue,-11.25,0,8.9);return g;},
 bevelg:()=>{const g=new THREE.Group();B(g,6,.6,.8,MM.rosewood,0,0,0);B(g,8,.05,1,MM.chrome,3.6,.2,1.4,0,.7);C(g,.25,.25,.9,MM.brass,2.8,0,0,Math.PI/2);return g;},
 awl:()=>{const g=new THREE.Group();SPH(g,.7,MM.beech,0,0,0,1.6,1,1);C(g,.08,0,3.4,MM.steel,2.8,0,0,0,0,-Math.PI/2);return g;},
 wpencil:()=>{const g=new THREE.Group();C(g,.17,.17,6,MM.cream,0,0,0,0,0,Math.PI/2);C(g,0,.17,.6,MM.rawwood,3.3,0,0,0,0,-Math.PI/2);return g;},
 scribe:()=>{const g=new THREE.Group();C(g,.16,.16,5,MM.chrome,0,0,0,0,0,Math.PI/2);C(g,0,.08,.8,MM.dsteel,2.9,0,0,0,0,-Math.PI/2);B(g,1.8,.08,.06,MM.chrome,-1.5,.2,0);return g;},
 template:()=>{const g=new THREE.Group();EX(g,[[0,0],[8,0],[8,4],[0,4]],.06,new THREE.MeshStandardMaterial({color:0x58b0e0,transparent:true,opacity:.6,roughness:.2}),0,0,0,Math.PI/2,0,0,[ellipseHole(1,2,.5,.5),ellipseHole(2.6,2,.75,.75),ellipseHole(4.8,2,1,1),ellipseHole(7,2,.4,.4)]);return g;},
 chisel:o=>{const g=new THREE.Group(),w=o.w||.5;B(g,(o.long?7:4.5),.12+(o.mortise?.25:0),w,MM.chrome,2.4+(o.long?1.2:0),0,0);if(o.corner)B(g,3,.4,.12,MM.chrome,3,.2,w/2);C(g,.42,.5,4.5,o.mortise?MM.beech:MM.walnut,-2.2,0,0,0,0,Math.PI/2);C(g,.36,.36,.5,MM.brass,0,0,0,0,0,Math.PI/2);if(o.skew)g.children[0].rotation.y=.4;return g;},
 barclamp:o=>{const g=new THREE.Group(),L=(o.len||24)*.5;B(g,L,.35,.9,MM.dsteel,0,1.6,0);B(g,1,2.6,1.4,MM.orange,-L/2+.5,.5,0);B(g,1,2.6,1.4,MM.orange,L/2-2,.5,0);C(g,.18,.18,3,MM.steel,L/2-.2,.2,0,0,0,Math.PI/2);B(g,.4,1.6,.4,MM.black,L/2+1.4,.2,0);return g;},
 pipeclamp:()=>{const g=new THREE.Group();C(g,.5,.5,24,MM.pipe,0,1.6,0,0,0,Math.PI/2);B(g,1.4,3,1.6,MM.red,-11,.6,0);B(g,1.4,3,1.6,MM.red,8,.6,0);C(g,.2,.2,3,MM.steel,10.5,.6,0,0,0,Math.PI/2);return g;},
 parallel:()=>{const g=new THREE.Group();B(g,20,.6,1,MM.dsteel,0,2.8,0);B(g,1.4,5,2.4,MM.yellow,-9,.4,0);B(g,1.4,5,2.4,MM.yellow,6,.4,0);B(g,1,.8,3.6,MM.black,8,.4,0);return g;},
 fclamp:()=>{const g=new THREE.Group();B(g,.4,8,.9,MM.dsteel,0,0,0);B(g,3,.8,1,MM.dsteel,1.5,3.6,0);B(g,3,.8,1,MM.dsteel,1.5,-2,0);C(g,.5,.5,3,MM.beech,1.8,-3.8,0);return g;},
 quickgrip:()=>{const g=new THREE.Group();B(g,12,.4,.8,MM.dsteel,0,1.6,0);B(g,1.4,2.4,1.6,MM.blue,-5.4,.4,0);B(g,1.4,2.4,1.6,MM.blue,4,.4,0);B(g,1.4,4,1.4,MM.blue,5.4,-1.2,0,0,0,.3);return g;},
 cclamp:()=>{const g=new THREE.Group();TUBE(g,[[0,3,0],[-2,3,0],[-3,1.5,0],[-3,-1.5,0],[-2,-3,0],[0,-3,0]],.35,MM.red);C(g,.2,.2,4,MM.steel,0,-1.5,0);C(g,.15,.15,2,MM.steel,0,-3.6,0,0,0,Math.PI/2);return g;},
 springclamp:()=>{const g=new THREE.Group();B(g,5,.5,.8,MM.orange,0,.5,0,0,0,.15);B(g,5,.5,.8,MM.orange,0,-.5,0,0,0,-.15);TOR(g,.5,.12,MM.steel,0,0,0);return g;},
 handscrew:()=>{const g=new THREE.Group();B(g,10,1.6,1.6,MM.beech,0,1.2,0);B(g,10,1.6,1.6,MM.beech,0,-1.2,0);C(g,.25,.25,5,MM.steel,-2,0,0);C(g,.25,.25,5,MM.steel,2,0,0);C(g,.5,.5,1.6,MM.walnut,-2,3,0);C(g,.5,.5,1.6,MM.walnut,2,-3,0);return g;},
 bandclamp:()=>{const g=new THREE.Group();TOR(g,4,.06,MM.strap,0,0,0,Math.PI/2);for(const[a,b]of[[3,3],[-3,3],[3,-3],[-3,-3]])B(g,1,.6,1,MM.black,a*.95,0,b*.95);B(g,1.4,1,1.2,MM.dsteel,0,0,4.1);return g;},
 cornerclamp:()=>{const g=new THREE.Group();B(g,4,1.2,1,MM.alu,0,0,0);B(g,1,1.2,4,MM.alu,-1.5,0,1.5);C(g,.15,.15,3,MM.steel,1,0,1.5,Math.PI/2);return g;},
 trimr:()=>{const g=new THREE.Group();C(g,1.5,1.5,5,MM.teal,0,3,0);B(g,4,.3,4,MM.alu,0,.2,0);C(g,.15,.15,1,MM.steel,0,-.4,0);C(g,.4,.4,.4,MM.dsteel,0,-.9,0);return g;},
 plunger:()=>{const g=new THREE.Group();C(g,2.3,2.3,6,MM.teal,0,5,0);C(g,3.4,3.4,.4,MM.black,0,.2,0);C(g,.3,.3,5,MM.chrome,-2.4,2.6,0);C(g,.3,.3,5,MM.chrome,2.4,2.6,0);SPH(g,.9,MM.black,-3.8,4,0,1.5,1,1);SPH(g,.9,MM.black,3.8,4,0,1.5,1,1);return g;},
 rtable:()=>{const g=new THREE.Group();B(g,24,1,16,MM.machine,0,0,0);B(g,24,3,1.2,MM.alu,0,2,-3);C(g,.6,.6,.6,MM.dsteel,0,.8,0);B(g,20,12,12,MM.machine,0,-7,0);return g;},
 rbit:o=>{const g=new THREE.Group();C(g,.25,.25,2,MM.steel,0,1.5,0);const r=Math.max(.2,(o.r||.25)+.3);if(o.t==='chamfer')C(g,r,.25,o.r+.3,MM.dsteel,0,0,0);else if(o.t==='cove')C(g,r,r,o.r+.3,MM.dsteel,0,0,0);else{C(g,r,.3,o.r+.3,MM.dsteel,0,0,0);}C(g,.3,.3,.25,MM.chrome,0,-(o.r+.3)/2-.15,0);return g;},
 multi:()=>{const g=new THREE.Group();C(g,1.2,1.3,8,MM.orange,0,0,0,0,0,Math.PI/2);B(g,1.6,1.4,1.4,MM.dsteel,4.8,0,0);B(g,1.3,.04,1.6,MM.blade,6.2,-.4,0);return g;},
 radial:()=>{const g=new THREE.Group();B(g,30,1,20,MM.beech,0,0,0);C(g,1.5,1.5,22,MM.machine,0,11,-9);B(g,3,3,22,MM.machine,0,22,1);const pv=new THREE.Group();pv.position.set(0,14,4);g.add(pv);C(pv,5,5,.08,MM.blade,0,0,0,0,0,Math.PI/2);C(pv,5.6,5.6,1.6,MM.machine,0,0,0,0,0,Math.PI/2,32,false,0,Math.PI);C(pv,2,2,5,MM.dsteel,3,1,0,0,0,Math.PI/2);return g;},
 panel2:()=>{const g=new THREE.Group();B(g,36,30,1,MM.machine,0,15,-2);for(let i=0;i<5;i++)B(g,36,.6,2,MM.alu,0,3+i*6,0);C(g,.5,.5,30,MM.chrome,0,15,1);const c=MB.circ();c.scale.setScalar(.8);c.rotation.x=Math.PI/2;c.position.set(0,18,2);g.add(c);return g;},
 chainsaw:()=>{const g=new THREE.Group();B(g,8,5,4,MM.orange,0,2.5,0);B(g,14,1.6,.3,MM.dsteel,10.5,1.6,0);TOR(g,2.4,.4,MM.black,-1,6,0,0,0,0,Math.PI);B(g,3,1.2,1.6,MM.black,-5,2.6,0);return g;},
 shoulder:()=>{const g=new THREE.Group();B(g,8,2.4,.8,MM.iron,0,1.2,0);B(g,.12,2.6,.8,MM.chrome,.6,2,0,0,0,-.5);C(g,.4,.5,1.2,MM.brass,2.6,2.6,0);return g;},
 spoke:()=>{const g=new THREE.Group();B(g,3,.4,.8,MM.iron,0,0,0);C(g,.35,.3,3.6,MM.iron,-3.2,.3,0,0,0,Math.PI/2-.2);C(g,.35,.3,3.6,MM.iron,3.2,.3,0,0,0,-Math.PI/2+.2);B(g,2,.05,.9,MM.chrome,0,-.2,.2);return g;},
 jointerm:()=>{const g=new THREE.Group();B(g,40,1,7,MM.table,0,0,0);B(g,40,4,1,MM.alu,0,2.5,-3);B(g,14,20,12,MM.machine,0,-11,0);C(g,1.4,1.4,6,MM.dsteel,0,-.4,0,Math.PI/2);return g;},
 sheet:()=>{const g=new THREE.Group();B(g,3,.05,4.6,MM.paper,0,0,0);B(g,3,.05,4.6,MM.cream,0,.07,0,.04);return g;},
 sstick:()=>{const g=new THREE.Group();B(g,9,.4,.75,MM.rawwood,0,0,0);B(g,7,.42,.04,MM.paper,1,0,.39);return g;},
 spindle:()=>{const g=new THREE.Group();B(g,16,12,14,MM.machine,0,-6,0);B(g,18,.6,16,MM.table,0,.3,0);C(g,.75,.75,5,MM.paper,0,3,0);return g;},
 discs:()=>{const g=new THREE.Group();B(g,12,10,10,MM.machine,0,-5,0);C(g,6,6,.4,MM.paper,0,6,-1,Math.PI/2);B(g,14,.6,8,MM.table,0,1,4);return g;},
 beltdisc:()=>{const g=new THREE.Group();B(g,16,8,10,MM.machine,0,-4,0);B(g,4,.8,14,MM.paper,-4,2,0,Math.PI/2);C(g,4,4,.3,MM.paper,6,4,-1,Math.PI/2);return g;},
 drumdrill:()=>{const g=MB.cordless();const d=new THREE.Mesh(new THREE.CylinderGeometry(.9,.9,1.6,20),MM.paper);d.position.set(7.4,6.5,0);d.rotation.z=Math.PI/2;g.add(d);return g;},
 flap:()=>{const g=new THREE.Group();C(g,2.3,2.3,.3,MM.paper,0,0,0);C(g,1.2,1.4,5,MM.grey,0,1.5,-3,Math.PI/2);B(g,1.2,1.2,4,MM.black,0,1.5,-6.5);return g;},
 impact:()=>{const g=new THREE.Group();C(g,1.2,1.3,4.2,MM.teal,0,6.5,0,0,0,Math.PI/2);B(g,1.6,5,2,MM.black,-1,3.2,0,0,0,.15);B(g,3.6,1.8,3,MM.dsteel,-.8,.3,0);C(g,.45,.45,1.4,MM.black,2.8,6.5,0,0,0,Math.PI/2);return g;},
 hammerd:()=>{const g=MB.corded();g.children[0].material=MM.red;return g;},
 rightangle:()=>{const g=new THREE.Group();C(g,1.2,1.2,9,MM.blue,0,0,0,0,0,Math.PI/2);B(g,2,2,2,MM.dsteel,5,0,0);C(g,.5,.5,1.6,MM.black,5,-1.6,0);B(g,1.4,4,1.4,MM.black,-4,-2.4,0);return g;},
 dguide:()=>{const g=new THREE.Group();B(g,6,.5,3,MM.alu,0,0,0);C(g,.25,.25,8,MM.chrome,-2.2,4,0);C(g,.25,.25,8,MM.chrome,2.2,4,0);B(g,5,.8,1.4,MM.alu,0,6,0);C(g,.5,.5,1.4,MM.black,0,7,0);return g;},
 can2:o=>{const g=new THREE.Group();C(g,1.8,1.8,3,MM.chrome,0,1.5,0);C(g,1.82,1.82,2,new THREE.MeshStandardMaterial({color:o.c||0xd04a2a,roughness:.5}),0,1.5,0,0,0,0,24,true);C(g,.4,.4,.8,MM.black,.8,3.3,0);return g;},
 hotglue:()=>{const g=new THREE.Group();B(g,5,2,1.4,MM.blue,0,1,0);B(g,1.4,4,1.4,MM.blue,-1.4,-1.6,0,0,0,.2);C(g,.1,.3,1.6,MM.chrome,3.2,1,0,0,0,-Math.PI/2);C(g,.25,.25,3,MM.glass,-3.8,1,0,0,0,Math.PI/2);return g;},
 staple:()=>{const g=new THREE.Group();for(let i=0;i<5;i++){B(g,.04,1,.04,MM.steel,i*.3-.6,0,-.12);B(g,.04,1,.04,MM.steel,i*.3-.6,0,.12);B(g,.04,.04,.28,MM.steel,i*.3-.6,.5,0);}return g;},
 bolt:o=>{const g=new THREE.Group();if(o.round)SPH(g,.45,MM.dsteel,0,1.6,0,1,.4,1);else C(g,.42,.42,.3,MM.dsteel,0,1.6,0,0,0,0,6);C(g,.13,.13,3,MM.dsteel,0,0,0);for(let i=0;i<8;i++)TOR(g,.15,.03,MM.dsteel,0,-1.3+i*.2,0,Math.PI/2);C(g,.35,.35,.25,MM.dsteel,0,-1,0,0,0,0,6);return g;},
 insert:()=>{const g=new THREE.Group();C(g,.3,.3,.7,MM.brass,0,0,0);for(let i=0;i<4;i++)TOR(g,.3,.04,MM.brass,0,-.25+i*.17,0,Math.PI/2);C(g,.12,.12,2.4,MM.dsteel,1,0,0);C(g,.3,.3,.2,MM.dsteel,1,1.2,0,0,0,0,6);return g;},
 cam:()=>{const g=new THREE.Group();C(g,.6,.6,.5,MM.chrome,0,0,0);B(g,.6,.06,.1,MM.black,0,.26,0);C(g,.1,.1,2,MM.chrome,1.3,0,0,0,0,Math.PI/2);return g;},
 spline:()=>{const g=new THREE.Group();EX(g,[[0,0],[2,0],[0,2]],.12,MM.rawwood);EX(g,[[0,0],[2,0],[0,2]],.12,MM.walnut,.6,.6,.2);return g;},
 bowtie:()=>{const g=new THREE.Group();EX(g,[[-1.5,-.9],[0,-.35],[1.5,-.9],[1.5,.9],[0,.35],[-1.5,.9]],.4,MM.walnut);return g;},
 bridle:()=>{const g=new THREE.Group(),m=S2(0xc9a06a);B(g,6,1.5,.75,m,0,0,0);B(g,.75,6,.75,S2(0xa57a4e),2.6,2.6,0);return g;},
 tg:()=>{const g=new THREE.Group();B(g,6,.75,3,S2(0xc9a06a),0,0,0);B(g,6,.25,.3,S2(0xc9a06a),0,0,1.65);B(g,6,.75,3,S2(0xa57a4e),0,0,3.4);return g;},
 dado:()=>{const g=new THREE.Group();B(g,.75,8,5,S2(0xc9a06a),0,0,0);B(g,6,.75,5,S2(0xa57a4e),3.1,0,0);return g;},
 sdove:()=>{const g=new THREE.Group();B(g,8,.75,5,S2(0xc9a06a),0,0,0);EX(g,[[-.3,0],[.3,0],[.45,.6],[-.45,.6]],5,S2(0xa57a4e),0,.37,0);B(g,.6,5,5,S2(0xa57a4e),0,3.5,0);return g;},
 gblock:()=>{const g=new THREE.Group();EX(g,[[0,0],[1.5,0],[0,1.5]],3,S2(0xd9b583));return g;},
 plate:()=>{const g=new THREE.Group();B(g,4,.08,1,MM.dsteel,0,0,0);for(let i=0;i<4;i++)C(g,.12,.12,.1,MM.black,-1.5+i,0,0);return g;},
 pincers:()=>{const g=new THREE.Group();B(g,8,.4,.4,MM.dsteel,0,.5,0,0,0,.08);B(g,8,.4,.4,MM.dsteel,0,-.5,0,0,0,-.08);C(g,.8,.8,.5,MM.dsteel,4.2,0,0,Math.PI/2);return g;}
});
function S2(c){return new THREE.MeshStandardMaterial({color:c,roughness:.55});}
(()=>{const old={circ:MB.circ,jig:MB.jig,recip:MB.recip,table:MB.table,band:MB.band,press:MB.press,flatbar:MB.flatbar,wrecking:MB.wrecking,frame:MB.frame,nail:MB.nail,mt:MB.mt};
 MB.frame=o=>{if(o.k==='roubo'){const g=new THREE.Group();B(g,1.4,30,1.4,MM.beech,0,15,0);B(g,1.4,30,1.4,MM.beech,20,15,0);B(g,21.4,1.4,1.4,MM.beech,10,.7,0);B(g,21.4,1.4,1.4,MM.beech,10,29.3,0);B(g,.03,28,3,MM.blade,10,15,0);return g;}const g=old.frame(o);if(o.s)g.scale.setScalar(o.s);return g;};
 MB.mt=o=>{const g=old.mt(o);if(o.peg)C(g,.15,.15,2.4,MM.walnut,7.2,0,0,Math.PI/2);return g;};
 MB.table=o=>{const g=old.table(o);if(o&&o.sled){B(g,20,.5,14,MM.beech,-2,1,0);B(g,20,2,1,MM.beech,-2,2,-6.5);}if(o&&o.s)g.scale.setScalar(o.s);return g;};
 for(const k of['band','press','flatbar','wrecking'])MB[k]=o=>{const g=old[k](o);if(o&&o.s)g.scale.setScalar(o.s);return g;};})();
function recolor(g,c){const m=COLMAT[c];if(!m)return g;g.traverse(o=>{if(o.isMesh&&[MM.teal,MM.orange,MM.blue].includes(o.material))o.material=m;});return g;}
function modelFor(cat,v){
 if(!v)return MB.hand();const m=v.m,t=typeof m==='string'?m:m&&m.t;let g;
 try{
  if(cat==='hand')g=MB.hand();else if(cat==='bit')g=MB.bit(v);else if(cat==='rbit')g=MB.rbit(v);else if(cat==='finish')g=MB.can(v);
  else if(cat==='burn')g=MB[v.m](v);else if(cat==='drill'){g=MB[v.m](v);if(v.s)g.scale.setScalar(v.s);}
  else{const f=MB[t];g=f?f(typeof m==='object'?m:v):MB.hand();}
  if(m&&typeof m==='object'&&m.c)recolor(g,m.c);if(v.s&&cat==='pry')g.scale.setScalar(v.s);
 }catch(e){g=MB.hand();}
 return g;}
