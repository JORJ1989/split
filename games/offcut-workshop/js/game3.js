/* Offcut Workshop — v3: hands & grips, router/chisel/measure, op log, plans engine + pictures, build sheets */
/* ---------- op log & lineage ---------- */
function logOp(k,ids,c,tool,txt,src,x){const e={t:Date.now(),k,ids:(ids||[]).slice(),src:src||[],c,tool,txt,x:x||{}};const l=LOG[LOG.length-1];
 if(x&&x.merge&&l&&l.k===k&&l.txt===txt){l.ids=[...new Set(l.ids.concat(e.ids))];return;}LOG.push(e);if(LOG.length>4000)LOG.splice(0,LOG.length-4000);}
function lineage(ids){const s=new Set();for(let id of ids){while(id&&!s.has(id)){s.add(id);id=GEN[id];}}return s;}

/* ---------- hands & grips ---------- */
const GLOVE=new THREE.MeshStandardMaterial({color:0xb98a52,roughness:.85}),SLEEVE=new THREE.MeshStandardMaterial({color:0x2f4a6b,roughness:.9}),CUFF=new THREE.MeshStandardMaterial({color:0x8a6236,roughness:.9});
function makeFist(){const g=new THREE.Group();const palm=new THREE.Mesh(new THREE.SphereGeometry(1,18,14),GLOVE);palm.scale.set(1.5,1.25,1.85);g.add(palm);
 for(let i=0;i<4;i++){const k=new THREE.Mesh(new THREE.SphereGeometry(.42,10,8),GLOVE);k.position.set(1.05,.55-i*.0,-.95+i*.62);k.scale.set(1,.9,1);g.add(k);}
 const th=new THREE.Mesh(new THREE.CylinderGeometry(.38,.42,1.6,10),GLOVE);th.position.set(.6,1.05,-.9);th.rotation.set(.9,0,-.9);g.add(th);
 const cuff=new THREE.Mesh(new THREE.CylinderGeometry(1.25,1.3,1.6,16),CUFF);cuff.position.set(-1.6,-.1,0);cuff.rotation.z=Math.PI/2;g.add(cuff);
 g.traverse(o=>{if(o.isMesh)o.castShadow=true;});return g;}
const STATIONARY=new Set(['miter','slider','table','band','scroll','radial','panel2','press','rtable','thick','jointerm','drum','spindle','discs','beltdisc']);
const CF={fwd:[-.12,-.05,-1],saw:[-.1,-.34,-1],up:[-.12,.85,-.5],down:[-.1,-.7,-.7]};
function modelType(cat,v){const m=v&&v.m;if(cat==='hand')return'hand';if(cat==='finish')return'can';if(cat==='drill'||cat==='burn')return v.m;return typeof m==='string'?m:m&&m.t;}
function gripOf(cat,v){const m=(v&&v.m)||{},t=modelType(cat,v),s=(m&&m.s)||v.s||1,G=(g,f,u,F,U)=>({g:g.map(x=>x*s),f,u,F:CF[F||'fwd'],U:U||[0,1,0]});
 if(STATIONARY.has(t))return{stationary:1};
 switch(t){
  case'panel':return G([-2.6,3,0],[1,0,0],[0,1,0],'saw');case'back':return m.straight?G([-2.4,m.h*.7,0],[1,0,0],[0,1,0],'saw'):G([-2.1,2.4,0],[1,0,0],[0,1,0],'saw');
  case'pull':return G([-6.2,m.dbl?m.h/2:m.h*.55,0],[1,0,0],[0,1,0],'saw');case'flush':return G([-3,.5,0],[1,0,0],[0,1,0],'saw');case'keyhole':return G([-.8,-.6,0],[1,0,0],[0,1,0],'saw');
  case'frame':return m.k==='hack'?G([-1,1.2,0],[1,0,0],[0,1,0],'saw'):m.k==='roubo'?G([0,15,0],[1,0,0],[0,1,0],'saw'):m.k==='bow'?G([0,-1.5,0],[1,0,0],[0,1,0],'saw'):G([0,-2.2,0],[1,0,0],[0,1,0],'saw');
  case'circ':case'track':return G([-3,4.6,1],[1,0,0],[0,1,0],'fwd');case'jig':return G([-.5,4.7,0],[1,0,0],[0,1,0],'fwd');case'recip':return G([-7.2,1.2,0],[1,0,0],[0,1,0],'fwd');
  case'multi':return G([-2,0,0],[1,0,0],[0,1,0],'fwd');case'chainsaw':return G([-1,6.2,0],[1,0,0],[0,1,0],'fwd');
  case'cordless':case'impact':return G([-1.7,3.2,0],[1,0,0],[0,1,0],'fwd');case'corded':case'hammerd':return G([-2.4,3.6,0],[1,0,0],[0,1,0],'fwd');case'rightangle':return G([-4,-2.4,0],[1,0,0],[0,1,0],'fwd');
  case'egg':return G([0,7.4,0],[0,-1,0],[1,0,0],'fwd',[0,0,-1]);case'brace':return G([0,8.4,0],[0,-1,0],[1,0,0],'fwd',[0,0,-1]);case'dguide':return G([0,7,0],[0,-1,0],[1,0,0],'fwd',[0,0,-1]);
  case'trimr':return G([0,3,0],[0,-1,0],[1,0,0],'down',[0,0,-1]);case'plunger':return G([3.8,4,0],[0,-1,0],[1,0,0],'down',[0,0,-1]);
  case'chisel':return G([-2.2,0,0],[1,0,0],[0,1,0],'fwd');case'pencil':case'mech':case'wpencil':case'scribe':return G([-1.2,0,0],[1,0,0],[0,1,0],'fwd');case'knife':return G([-2,.3,0],[1,0,0],[0,1,0],'fwd');case'awl':return G([0,0,0],[1,0,0],[0,1,0],'fwd');
  case'hplane':return m.low?G([0,1.6,0],[1,0,0],[0,1,0],'fwd'):G([-(m.len||9)*.36+.8,2.2,0],[1,0,0],[0,1,0],'fwd');case'shoulder':return G([0,2,0],[1,0,0],[0,1,0],'fwd');case'spoke':return G([3.4,.3,0],[1,0,0],[0,1,0],'fwd');case'pplane':return G([-2.5,4.4,0],[1,0,0],[0,1,0],'fwd');
  case'sblock':return G([0,1.2,0],[0,0,1],[0,1,0],'fwd');case'sponge':return G([0,1.1,0],[0,0,1],[0,1,0],'fwd');case'palm':return G([0,4.4,0],[1,0,0],[0,1,0],'fwd');case'ros':return G([0,2.6,0],[1,0,0],[0,1,0],'fwd');
  case'detail':return G([0,4,0],[1,0,0],[0,1,0],'fwd');case'belt':return G([-1,5.2,0],[1,0,0],[0,1,0],'fwd');case'sheet':case'scraper':return G([0,.1,0],[1,0,0],[0,1,0],'fwd');case'sstick':return G([-3,0,0],[1,0,0],[0,1,0],'fwd');case'drumdrill':return G([-1.7,3.2,0],[1,0,0],[0,1,0],'fwd');case'flap':return G([0,1.5,-6.5],[0,0,1],[0,1,0],'fwd');
  case'hammer':return G([0,-4,0],[0,1,0],[0,0,1],'up',[0,0,-1]);case'mallet':return G([0,-3,0],[0,1,0],[0,0,1],'up',[0,0,-1]);case'catspaw':case'flatbar':return G([0,-3,0],[0,1,0],[1,0,0],'up',[1,0,0]);case'wrecking':return G([0,-8,0],[0,1,0],[1,0,0],'up',[1,0,0]);case'pincers':return G([-3,0,0],[1,0,0],[0,1,0],'fwd');
  case'pen':return G([-2.2,0,0],[1,0,0],[0,1,0],'down');case'brand':return G([-6,0,0],[1,0,0],[0,1,0],'fwd');
  case'bottle':case'caulk':return G([0,2.5,0],[0,1,0],[1,0,0],'up',[1,0,0]);case'tube':case'syringe':case'hotglue':return G([0,1.5,0],[0,1,0],[1,0,0],'up',[1,0,0]);case'can':case'can2':return G([0,4.6,0],[1,0,0],[0,1,0],'fwd');
  case'tape':return G([0,0,0],[1,0,0],[0,1,0],'fwd');case'barclamp':case'pipeclamp':case'parallel':case'quickgrip':return G([0,1.6,0],[1,0,0],[0,1,0],'fwd');
  case'hand':return null;
 }return G([0,0,0],[1,0,0],[0,1,0],'fwd');}
function basisQ(f,u){const F=new V3(...f).normalize(),U=new V3(...u);U.addScaledVector(F,-U.dot(F)).normalize();const R=new V3().crossVectors(F,U);return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(F,U,R));}
function pushStick(){const g=new THREE.Group();EX(g,[[0,0],[10,0],[10,.9],[1.4,.9],[1.4,3],[-1,3],[-1,.4]],.5,MM.orange);return g;}
function heldTool(cat,v){let model,gp=gripOf(cat,v);if(!gp)return null;if(gp.stationary){model=pushStick();gp={g:[-.2,2.4,0],f:[1,0,0],u:[0,1,0],F:CF.fwd,U:[0,1,0]};}else model=modelFor(cat==='drill'?'drill':cat,v);
 const sz=new THREE.Box3().setFromObject(model).getSize(new V3()),mx=Math.max(sz.x,sz.y,sz.z)||1,sc=Math.min(1,15/mx);
 const q=basisQ(gp.F,gp.U).multiply(basisQ(gp.f,gp.u).invert()),outer=new THREE.Group(),inner=new THREE.Group();inner.add(model);model.scale.multiplyScalar(sc);
 const gs=new V3(...gp.g).multiplyScalar(sc).multiply(new V3(1,1,1));inner.quaternion.copy(q);inner.position.copy(gs.applyQuaternion(q).negate());outer.add(inner);return outer;}
updateVM=function(dt){const want=mode==='walk';vm.visible=want;if(!want)return;const key=(held?'held':cat+':'+cur[cat]);
 if(vmKey!==key){vm.children.slice().forEach(c=>{vm.remove(c);disposeTree(c);});const H=new V3(8.6,-8.8,-17.5),arm=new THREE.Group();
  const fist=makeFist();arm.add(fist);const sl=new THREE.Mesh(new THREE.CylinderGeometry(1.35,1.6,14,14),SLEEVE);sl.position.set(-8.6,0,0);sl.rotation.z=Math.PI/2;arm.add(sl);
  arm.position.copy(H);arm.quaternion.copy(basisQ([-.45,.38,-.8],[0,1,0]).multiply(basisQ([1,0,0],[0,1,0]).invert()));
  if(!held){const t=heldTool(cat,curV(cat));if(t){t.position.copy(H);vm.add(t);}}else{arm.position.set(10,-12.5,-21);}
  vm.add(arm);vm.traverse(o=>{if(o.isMesh)o.castShadow=false;});vmKey=key;}
 const v=Math.hypot(PL.vx,PL.vz)/92;vm.position.set(Math.cos(PL.bob*.5)*.4*v,Math.abs(Math.sin(PL.bob*.5))*.5*v-(op&&op.kind==='pryw'?Math.sin(performance.now()/90)*.8:0),0);
 if(held)held.position.set(9+Math.cos(PL.bob*.5)*.3*v,-10.5+Math.abs(Math.sin(PL.bob*.5))*.4*v,-24);};
const sawModel0=sawModel;
sawModel=function(S){const g=sawModel0(S);if(g.userData.kind==='hand'){const gp=gripOf('saw',S);if(gp&&!gp.stationary){const f=makeFist();f.scale.setScalar(.85);f.position.set(...gp.g);f.rotation.set(0,0,.5);g.userData.inner.add(f);}}return g;};
const ghost0=ghost;
ghost=function(h,lift){const key=cat+':'+cur[cat];if(ghostKey!==key){if(toolGhost){scene.remove(toolGhost);disposeTree(toolGhost);}toolGhost=new THREE.Group();const v=curV(cat),m=modelFor(cat,v),gp=gripOf(cat,v);
  const f=thumbFrame(m);const sc=Math.min(1,7/f.rad);f.wrap.scale.setScalar(sc);toolGhost.add(f.wrap);if(gp&&!gp.stationary){const fist=makeFist();fist.scale.setScalar(.8);const gw=new V3(...gp.g).add(m.position).multiplyScalar(sc);fist.position.copy(gw).add(new V3(0,1,0));toolGhost.add(fist);}
  toolGhost.traverse(o=>{if(o.isMesh)o.castShadow=true;});scene.add(toolGhost);ghostKey=key;}
 const n=h.face.normal.clone().transformDirection(h.object.matrixWorld);toolGhost.visible=true;toolGhost.position.copy(h.point).addScaledVector(n,(lift||0)+2);toolGhost.quaternion.setFromUnitVectors(UP,n);};

/* ---------- router, chisel, measure ---------- */
function profileFits(p,side,P){const T=p.T,other=side==='both'?P.r:0;if(p.board.dowel)return'Rout dowels on a router table with a jig — not here.';if(P.r>T-.01||(side==='both'&&P.r*2>T-.05))return`A ${fmtIn(P.r)} profile is too big for ${fmtIn(T)} stock.`;
 const test=Object.assign({},p,{prof:{top:side!=='bot'?P:null,bot:side!=='top'?P:null},poly:p.poly.map(q=>[q[0],q[1],(q[2]&1)|((q[2]&1)?0:(side!=='bot'?2:0)|(side!=='top'?4:0))])});
 try{const tmp={...test};buildGeo(tmp);const inn=tmp._inner[side==='bot'?-1:1];const c=centroid(inn);if(!(c.area>0)||!isFinite(c.x))return'The part is too small for that bit.';for(const q of inn)if(inDist(p.poly,q[0],q[1])<P.r*.5)return'The part is too small for that bit.';
  for(const h of p.holes)if(inDist(inn,h.x,h.y)<h.r+.05)return'A hole is too close to the edge for that profile.';}catch(e){return'That profile won’t fit.';}return null;}
function applyProfile(p,side,P,how){p.prof=p.prof||{};if(side!=='bot')p.prof.top={t:P.t,r:P.r};if(side!=='top')p.prof.bot={t:P.t,r:P.r};p.poly=p.poly.map(q=>(q[2]&1)?q:[q[0],q[1],(q[2]|0)|(side!=='bot'?2:0)|(side!=='top'?4:0)]);rebuild(p);applyLook(p);
 logOp('profile',[p.id],how.c,how.id,`${P.t==='chamfer'?'Chamfered':P.t==='cove'?'Coved':'Rounded over'} the ${side==='both'?'top and bottom':side==='top'?'top':'bottom'} edges of ${p.board.nm}: ${fmtIn(P.r,64)}${P.t==='chamfer'?' chamfer':P.t==='cove'?' cove':' roundover'} (${how.n.toLowerCase()})`,null,how.bit?{bit:how.bit}:{});}
function measureText(p,M,b){const d=pdims(p.poly),it=topOf(p);
 switch(M.read){
  case'dims':if(p.asm){const s=boxOf(it).getSize(new V3());return`Assembly: ${[s.x,s.y,s.z].sort((a,b)=>b-a).map(v=>fmtIn(v,M.den)).join(' × ')}`;}return p.board.dowel?`${fmtIn(p.board.W)} dowel, ${fmtIn(p.T,M.den)} long`:roundness(p.poly)?`${fmtIn(roundness(p.poly),M.den)} disc, ${fmtIn(p.T,M.den)} thick`:`${fmtIn(d.L,M.den)} long × ${fmtIn(d.W,M.den)} wide × ${fmtIn(p.T,M.den)} thick`;
  case'holes':return`${fmtIn(d.L,32)} × ${fmtIn(d.W,32)}`+(p.holes.length?` · holes at ${p.holes.slice(0,4).map(h=>`${fmtIn(h.x-d.x0,32)}/${fmtIn(h.y-d.y0,32)}`).join(', ')} (from end/edge)`:' · no holes');
  case'thick':return`Thickness ${p.T.toFixed(3)}″`+(p.board.dowel?` · dowel Ø ${p.board.W.toFixed(3)}″`:'')+(p.holes.length?` · holes Ø ${[...new Set(p.holes.map(h=>(h.r*2).toFixed(3)))].join(', ')}″`:'');
  case'angles':{const a=p.poly.map((q,i)=>Math.round(cornerAngle(p.poly,i)*1800/Math.PI)/10).filter(x=>x<179);return a.length>8?`Curved outline · ${a.length} facets`:`Corners: ${a.map(x=>x+'°').join(', ')}`;}
  case'mc':{const mc=p.board.mc||8;return`Moisture ${mc}% — ${mc<=9?'ready for indoor furniture':mc<=12?'fine for shop and outdoor projects':'too wet: sticker it and let it dry a few weeks before fine work'}`;}
  case'flat':return p.smooth>=.7&&(p.weather||0)<.2?'Flat and true within 1/64″':`Cupped about ${fmtIn(1/32+(p.board.seed%4)/64,64)} — plane or joint it flat`;
  case'profile':return p.prof?['top','bot'].filter(k=>p.prof[k]).map(k=>`${k==='top'?'Top':'Bottom'}: ${fmtIn(p.prof[k].r,64)} ${p.prof[k].t==='round'?'roundover':p.prof[k].t}`).join(' · '):'Square edges';
  case'story':return`Click to copy this length: ${fmtIn(d.L,32)}`;}
 return'';}
function newToolDown(e,h){const p=h.object.userData.p,b=bcoord(p,h.point);
 if(cat==='measure'){const M=curV('measure');if(M.read==='story'){opt.story=pdims(p.poly).L;toast(`Story stick set to ${fmtIn(opt.story,32)}. The Mark tool’s exact-line box will use it.`);}else toast(measureText(p,M,b),4800);return true;}
 if(cat==='router'){const R=curV('router'),P=RBITS[cur.rbit];if(P.r>R.max+1e-6)return toast(`The ${R.n.toLowerCase()} can’t swing a ${P.n} bit.`),true;const err=profileFits(p,opt.rside,P);if(err)return toast(err),true;pushUndo();
  op={kind:'route',p,P,R,side:opt.rside,prog:0,time:(pdims(p.poly).L+pdims(p.poly).W)*2*P.r*.22*SP[p.board.sp].hard/R.speed+.6,snd:motor(260,.07)};setBar(0);setHint('Hold — the router is running the profile around the part.');return true;}
 if(cat==='chisel'){const C=curV('chisel');if(p.prof&&p.prof.top)return toast('That edge already has a profile.'),true;const P={t:'chamfer',r:.125};const err=profileFits(p,'top',P);if(err)return toast(err),true;pushUndo();op={kind:'chisel',p,P,C,prog:0,time:3+pdims(p.poly).L*.06};setBar(0);setHint('Hold — paring a 1/8″ chamfer along the top edges.');return true;}
 if(cat==='clamp'){toast(`${curV('clamp').n}: used automatically on clamped glue-ups (opens ${fmtIn(curV('clamp').span)}). Choose a glue in Join, then click the two parts.`);return true;}
 return false;}
function extraTick(dt){if(!op)return;const k=op.kind;
 if(k==='route'||k==='chisel'){op.prog+=dt/op.time;setBar(op.prog);if(Math.random()<(k==='route'?.7:.3))dust(toWorld(op.p,op.p.c.x+(Math.random()-.5)*pdims(op.p.poly).L,op.p.c.y,op.p.T/2),2,op.p.board.sp,1,1.4,k==='route'?1:2);
  if(k==='chisel'&&Math.random()<.05)thump(300,.1);
  if(op.prog>=1){const o=op;op=null;setBar(null);if(o.snd)o.snd.stop();applyProfile(o.p,k==='route'?o.side:'top',o.P,k==='route'?{c:'router',id:o.R.id,n:o.R.n,bit:o.P.n}:{c:'chisel',id:o.C.id,n:o.C.n});toast(k==='route'?`Routed a ${o.P.n} profile.`:'Pared a crisp 1/8″ chamfer.');setHint(hintFor());save();refresh();}}}
function toolDown(e,h){if(['measure','router','chisel','clamp'].includes(cat)){if(op&&op.kind==='saw'&&op.paused)cancelSaw();if(op)return;setSel(topOf(h.object.userData.p));newToolDown(e,h);return;}toolDownBase(e,h);}
function toolMove(e){if(op&&(op.kind==='route'||op.kind==='chisel'))return;toolMoveBase(e);}
function toolUp(e){if(op&&(op.kind==='route'||op.kind==='chisel')){if(op.prog<1){if(op.snd)op.snd.stop();op=null;setBar(null);undoStack.pop();toast('Released early.');}return;}toolUpBase(e);}
function hover(e){if(['measure','router','chisel','clamp'].includes(cat)){const h=pick(e);hideGuides();cvs.style.cursor=h?'crosshair':'default';if(!h)return setMeas('');const p=h.object.userData.p;
  if(cat==='measure')setMeas(measureText(p,curV('measure'),bcoord(p,h.point)));else if(cat==='router'){const P=RBITS[cur.rbit],err=profileFits(p,opt.rside,P);setMeas(err||`${P.n} on the ${opt.rside==='both'?'top and bottom':opt.rside==='top'?'top':'bottom'} edges`);ghost(h,.3);}
  else if(cat==='chisel'){setMeas(p.prof&&p.prof.top?'Already profiled':'Hold to pare a 1/8″ chamfer');ghost(h,.2);}else setMeas(`Clamp: opens ${fmtIn(curV('clamp').span)}`);return;}hoverBase(e);}
const extraCut=sawPlan;

/* ---------- plans: matching ---------- */
function facts(p){const d=pdims(p.poly);return{p,L:d.L,W:d.W,T:p.T,round:roundness(p.poly),dowel:!!p.board.dowel,dd:p.board.W,sp:p.board.sp,holes:p.holes,mit:miterCount(p.poly),arcs:arcCount(p.poly),prof:p.prof,burns:p.burns.length,salv:!!p.board.salv,live:!!p.board.live,
 taper:p.poly.some((a,i)=>{const b=p.poly[(i+1)%p.poly.length],L2=Math.hypot(b[0]-a[0],b[1]-a[1]);if(L2<1)return false;const g=Math.atan2(Math.abs(b[1]-a[1]),Math.abs(b[0]-a[0]))*180/Math.PI;return g>2&&g<25;})};}
function partOK(pt,f,tol=.13){if(!pt.sp.includes(f.sp)&&!(pt.salv&&f.salv))return false;
 if(pt.dowel)return f.dowel&&Math.abs(f.dd-pt.W)<.04&&Math.abs(f.T-pt.L)<=tol;if(f.dowel)return false;
 if(pt.round){if(!f.round||Math.abs(f.round-pt.round)>tol*1.5||Math.abs(f.T-pt.T)>.07)return false;}
 else if(!(Math.abs(f.T-pt.T)<=.07&&((Math.abs(f.L-pt.L)<=tol&&Math.abs(f.W-pt.W)<=tol)||(Math.abs(f.L-pt.W)<=tol&&Math.abs(f.W-pt.L)<=tol))))return false;
 for(const h of pt.holes||[]){const n=f.holes.filter(o=>Math.abs(o.r*2-h.d)<.05&&(h.depth>=99?o.d>=f.T-.001:Math.abs(Math.min(o.d,f.T)-h.depth)<.14)).length;if(n<h.n)return false;}
 if(pt.miter&&f.mit<pt.miter)return false;if(pt.point&&f.mit<2)return false;if(pt.corners&&f.arcs<pt.corners)return false;if(pt.taper&&!f.taper)return false;
 if(pt.prof){const pr=f.prof&&(f.prof.top||f.prof.bot);if(!pr||pr.t!==pt.prof.t||Math.abs(pr.r-pt.prof.r)>.04)return false;}
 if(pt.burn&&f.burns<pt.burn)return false;if(pt.salv&&!f.salv)return false;if(pt.live&&!f.live)return false;return true;}
function matchParts(pl,fs){const req=[];pl.parts.forEach((pt,i)=>{for(let k=0;k<pt.q;k++)req.push({pt,i});});req.sort((a,b)=>b.pt.L*b.pt.W-a.pt.L*a.pt.W);const used=new Set(),hit=pl.parts.map(()=>0),got=[];
 for(const r of req){const f=fs.find(x=>!used.has(x)&&partOK(r.pt,x));if(f){used.add(f);hit[r.i]++;got.push(f.p);}}return{hit,n:got.length,total:req.length,got};}
function planChecks(pl,item,looseFacts){
 const total=pl.parts.reduce((s,p)=>s+p.q,0),fs=pl.set?looseFacts:item?item.ps.map(facts):[];const m=matchParts(pl,fs),out=[];
 pl.parts.forEach((pt,i)=>out.push({t:`${pt.q} × ${pt.nm} — ${pt.dowel?`${fmtIn(pt.W)} dowel × ${fmtIn(pt.L)}`:pt.round?`${fmtIn(pt.round)} disc × ${fmtIn(pt.T)}`:`${fmtIn(pt.L)} × ${fmtIn(pt.W)} × ${fmtIn(pt.T)}`}, ${pt.salv?'salvaged':pt.sp.map(sn).join('/')}`,ok:m.hit[i]>=pt.q,part:1,k:`${m.hit[i]}/${pt.q}`}));
 const got=m.got;
 if(!pl.set&&total>1)out.push({t:'Assembled into one piece',ok:!!item&&!!item.A&&m.n===total});
 if(!pl.set&&total>1&&pl.join.length)out.push({t:`Joined with ${pl.join.map(j=>(JOINS.find(J=>J.id===j)||{n:j}).n.toLowerCase()).join(', or ')}`,ok:!!item&&!!item.A&&item.A.joints.some(j=>pl.join.includes(j.m))});
 if(pl.strong)out.push({t:`Every joint ${Math.round(pl.strong*100)}%+ strong`,ok:!!item&&!!item.A&&item.A.joints.length>0&&item.A.joints.every(j=>j.s>=pl.strong)});
 out.push({t:`Sanded to ${pl.grit} grit or finer, no scratches`,ok:got.length===total&&got.every(p=>pGrit(p)>=pl.grit||(p.board.dowel&&p.grit>=0))});
 if(pl.fin.need!=='none')out.push({t:finLab(pl.fin.need)+(pl.fin.sug[0]?` (e.g. ${FINISH[pl.fin.sug[0]].n.toLowerCase()})`:''),ok:got.length===total&&got.every(p=>finOK(p,pl.fin.need))});
 return{c:out,n:out.filter(x=>x.ok).length,m};}
let factCache=null;
function benchItems(){return tops().map(itemInfo);}
function evalPlan(pl,its,loose){if(pl.set)return Object.assign(planChecks(pl,null,loose),{it:null});let best=null;for(const it of its){const r=planChecks(pl,it,loose);if(!best||r.n>best.n||(r.n===best.n&&r.m.n>best.m.n))best=Object.assign(r,{it});}return best||Object.assign(planChecks(pl,null,loose),{it:null});}
evalPlans=function(){const its=benchItems(),loose=pieces.filter(p=>!p.asm&&p.loc==='bench').map(facts);return PLANS2.map(pl=>Object.assign(evalPlan(pl,its,loose),{pl}));};
checkPlans=function(){const its=benchItems(),loose=pieces.filter(p=>!p.asm&&p.loc==='bench').map(facts);
 for(const pl of PLANS2){if(done.has(pl.id))continue;const total=pl.parts.reduce((s,p)=>s+p.q,0);
  if(pl.set){if(loose.length<total)continue;}else if(!its.some(it=>it.ps.length===total))continue;
  const r=evalPlan(pl,its.filter(it=>pl.set||it.ps.length===total),loose);if(r.c.every(x=>x.ok)){done.add(pl.id);const sc=r.it?score(r.it.ps,r.it.A):score(r.m.got,null);toast(`Plan built: ${pl.n}! Craftsmanship ${sc.total} — ${sc.grade}.`,6000);thump(330,.15);setTimeout(()=>thump(440,.15),140);}}
 renderPin();};

/* ---------- plan pictures ---------- */
const pvMats={};function pvMat(sp){if(!pvMats[sp]){let h=0;for(const c of sp)h=h*31+c.charCodeAt(0);pvMats[sp]=new THREE.MeshStandardMaterial({map:boardTex({id:'pv-'+sp,sp,L:24,W:6,T:.75,seed:h>>>0}).map,roughness:.6});}return pvMats[sp];}
const HOLEM=new THREE.MeshBasicMaterial({color:0x1d140c,side:THREE.DoubleSide});
function planModel(pl){const g=new THREE.Group(),list=[];pl.parts.forEach(pt=>{for(let i=0;i<pt.q;i++)list.push(pt);});
 const B3=(pt,x,y,z,ry=0,rx=0,rz=0)=>{const o=new THREE.Group(),sp=pt.salv?'woak':pt.sp[0],mat=pvMat(sp);let m;
  if(pt.dowel){m=new THREE.Mesh(new THREE.CylinderGeometry(pt.W/2,pt.W/2,pt.L,16),mat);m.rotation.z=Math.PI/2;}
  else if(pt.round){m=new THREE.Mesh(new THREE.CylinderGeometry(pt.round/2,pt.round/2,pt.T,36),mat);}
  else{let geo;if(pt.miter===2){const s=new THREE.Shape([[-pt.L/2,-pt.W/2],[pt.L/2,-pt.W/2],[pt.L/2-pt.W,pt.W/2],[-pt.L/2+pt.W,pt.W/2]].map(q=>new THREE.Vector2(...q)));geo=new THREE.ExtrudeGeometry(s,{depth:pt.T,bevelEnabled:false});geo.translate(0,0,-pt.T/2);geo.rotateX(Math.PI/2);}
   else if(pt.miter===1){const s=new THREE.Shape([[-pt.L/2,-pt.W/2],[pt.L/2,-pt.W/2],[-pt.L/2,pt.W/2]].map(q=>new THREE.Vector2(...q)));geo=new THREE.ExtrudeGeometry(s,{depth:pt.T,bevelEnabled:false});geo.translate(0,0,-pt.T/2);geo.rotateX(Math.PI/2);}
   else if(pt.point){const s=new THREE.Shape([[-pt.L/2,-pt.W/2],[pt.L/2-pt.W/2,-pt.W/2],[pt.L/2,0],[pt.L/2-pt.W/2,pt.W/2],[-pt.L/2,pt.W/2]].map(q=>new THREE.Vector2(...q)));geo=new THREE.ExtrudeGeometry(s,{depth:pt.T,bevelEnabled:false});geo.translate(0,0,-pt.T/2);geo.rotateX(Math.PI/2);}
   else if(pt.taper){const s=new THREE.Shape([[-pt.L/2,-pt.W/2],[pt.L/2,-pt.W/2],[pt.L/2,-pt.W/2+.25],[-pt.L/2,pt.W/2]].map(q=>new THREE.Vector2(...q)));geo=new THREE.ExtrudeGeometry(s,{depth:pt.T,bevelEnabled:false});geo.translate(0,0,-pt.T/2);geo.rotateX(Math.PI/2);}
   else geo=new THREE.BoxGeometry(pt.L,pt.T,pt.W);m=new THREE.Mesh(geo,mat);}
  o.add(m);if(!pt.dowel)for(const h of pt.holes||[]){const n=Math.min(h.n,12);for(let k=0;k<n;k++){const c=new THREE.Mesh(new THREE.CircleGeometry(Math.max(.08,h.d/2),20),HOLEM);c.rotation.x=-Math.PI/2;
   const span=(pt.round||pt.L)*.7;c.position.set(n>1?-span/2+span*k/(n-1):0,pt.T/2+.02,0);o.add(c);}}
  if(pt.burn){const c=new THREE.Mesh(new THREE.PlaneGeometry(pt.L*.6,pt.W*.35),new THREE.MeshBasicMaterial({color:0x2a160a,transparent:true,opacity:.75}));c.rotation.x=-Math.PI/2;c.position.y=pt.T/2+.02;o.add(c);}
  o.position.set(x,y,z);o.rotation.set(rx,ry,rz,'YXZ');g.add(o);return o;};
 const by=n=>list.filter(p=>p.nm===n),P0=list[0],f=pl.fam;
 const stand=(pt,x,z,ry=0,y0=0)=>B3(pt,x,y0+pt.L/2,z,ry,0,Math.PI/2);/* length vertical, width along z (before ry) */
 const edge=(pt,x,y,z,ry=0)=>B3(pt,x,y+pt.W/2,z,ry,Math.PI/2,0);
 try{
 if(pl.set){const n=list.length,cols=Math.ceil(Math.sqrt(n)),sx=(P0.round||P0.L)+.7,sz=(P0.round||P0.W)+.7;list.forEach((pt,i)=>B3(pt,(i%cols-(cols-1)/2)*sx,pt.T/2,(Math.floor(i/cols)-(Math.ceil(n/cols)-1)/2)*sz,(i%2)*.08));}
 else if(f==='ecb'||f==='trivet'){const sl=list.filter(p=>!/Cleat/.test(p.nm));let z=-sl.reduce((s,p)=>s+(f==='ecb'?p.T:p.W+.5),0)/2;if(f==='trivet')by('Cleat').forEach((c,i)=>B3(c,(i?1:-1)*(P0.L/2-1),c.T/2,0,Math.PI/2));
  sl.forEach(p=>{if(f==='ecb'){B3(p,0,p.W/2,z+p.T/2,0,Math.PI/2);z+=p.T;}else{B3(p,0,1+p.T/2,z+p.W/2);z+=p.W+.5;}});}
 else if(['bird'].includes(f)){const fl=by('Floor')[0],F=fl.L,T=fl.T;B3(fl,0,T/2+.25,0);by('Side').forEach((s,i)=>stand(s,(i?1:-1)*(F/2+T/2),0));const fr=by('Front')[0],bk=by('Back')[0];stand(fr,0,F/2+T/2,Math.PI/2);stand(bk,0,-(F/2+T/2),Math.PI/2);
  const rf=by('Roof')[0];B3(rf,0,fr.L+.6,.8,Math.PI/2,-.28);}
 else if(f==='bat'){const bk=by('Back')[0],fr=by('Front')[0];stand(bk,0,-.5,Math.PI/2);stand(fr,0,.5,Math.PI/2,3);by('Side spacer').forEach((s,i)=>stand(s,(i?1:-1)*(bk.W/2-.75),0,0,3));}
 else if(['planter','window','recipe','jewel','keep','pencil','squirrel','tray','bedtray','caddy','desk','bed','tote','feeder'].includes(f)){
  const bot=list.find(p=>/Bottom|Base|Deck|Floor|Tray/.test(p.nm))||P0,walls=list.filter(p=>p!==bot&&!/Lid|Handle|Perch|Corner post|Divider/.test(p.nm));
  B3(bot,0,bot.T/2,0);const longW=walls.filter(p=>p.L>=bot.L*.8).slice(0,2),shortW=walls.filter(p=>!longW.includes(p)).slice(0,2);
  longW.forEach((p,i)=>edge(p,0,bot.T,(i?1:-1)*(bot.W/2+p.T/2)));shortW.forEach((p,i)=>{if(f==='tote')stand(p,(i?1:-1)*(bot.L/2+p.T/2),0);else edge(p,(i?1:-1)*(bot.L/2+p.T/2),bot.T,0,Math.PI/2);});
  const lid=by('Lid')[0];if(lid){const H=Math.max(...walls.map(w=>w.W),1);B3(lid,1.5,bot.T+H+lid.T/2+1.2,-1,.15,-.18);}const hd=list.find(p=>/Handle|Perch/.test(p.nm));if(hd){const H=Math.max(...walls.map(w=>/End/.test(w.nm)?w.L:w.W));B3(hd,0,H-.75,0);}
  list.filter(p=>/Corner post/.test(p.nm)).forEach((p,i)=>stand(p,(i%2?1:-1)*(bot.L/2-1.75+1.5),(i<2?1:-1)*(bot.W/2+1.75)));list.filter(p=>/Divider/.test(p.nm)).forEach((p,i)=>stand(p,(i?1:-1)*bot.L/6,0,0,bot.T));}
 else if(f==='frame'){const lr=by('Long rail'),sr=by('Short rail'),bk=by('Back')[0];lr.forEach((p,i)=>B3(p,0,.75,(i?1:-1)*(sr[0].L/2-p.W/2),i?Math.PI:0));sr.forEach((p,i)=>B3(p,(i?1:-1)*(lr[0].L/2-p.W/2),.75,0,i?-Math.PI/2:Math.PI/2));if(bk)B3(bk,0,.12-.3,0);}
 else if(f==='shelf'){const sh=by('Shelf')[0];B3(sh,0,8,0);by('Bracket').forEach((p,i)=>B3(p,(i?1:-1)*(sh.L/2-3),8-sh.T/2-p.W/2,-.3,0,0,0).rotation.set(-Math.PI/2,Math.PI/2,0,'YXZ'));const c=by('Cleat')[0];if(c)edge(c,0,8-sh.T/2-c.W,-sh.W/2+c.T/2);}
 else if(['bookshelf','shoe','spice'].includes(f)){const sd=by('Side'),sh=list.filter(p=>/Shelf/.test(p.nm)),rl=by('Rail'),bk=by('Back')[0],H=sd[0].L,Wd=sh[0].L;sd.forEach((p,i)=>stand(p,(i?1:-1)*(Wd/2+p.T/2),0));
  sh.forEach((p,i)=>{const y=f==='shoe'?2+Math.floor(i/3)*7:(i/(Math.max(1,sh.length-1)))*(H-p.T)+p.T/2;B3(p,0,y,f==='shoe'?(i%3-1)*3.8:0);});rl.forEach((p,i)=>edge(p,0,(i+1)*(H/(rl.length+1))-1,sh[0].W/2-.4));if(bk)stand(bk,0,-sd[0].W/2-.15,Math.PI/2);}
 else if(['stool','footstool','plant','riser','bowl','cat','cornhole'].includes(f)){const tp=list.find(p=>/Top|Deck/.test(p.nm))||P0,legs=list.filter(p=>/Leg|Side|End|frame/i.test(p.nm)&&p!==tp),H=Math.max(...legs.map(l=>/Leg/.test(l.nm)?l.L:l.W),2);
  if(f==='cornhole'){B3(tp,0,4,0,0,0,.08);by('Long frame').forEach((p,i)=>edge(p,0,0,(i?1:-1)*(tp.W/2-.75)));}
  else{B3(tp,0,H+tp.T/2,0);legs.forEach((l,i)=>{if(l.W<=1.6&&l.T>=1.4)stand(l,(i%2?1:-1)*(tp.L/2-1.5),(i<2?1:-1)*(tp.W/2-1.5));else if(/Leg/.test(l.nm))stand(l,(i%2?1:-1)*(tp.L/2-1.5),0);else if(/End/.test(l.nm))edge(l,(i%2?1:-1)*(tp.L/2-.4),0,0,Math.PI/2);else edge(l,0,0,(i%2?1:-1)*(tp.W/2-.4));});
   list.filter(p=>/apron|Apron/.test(p.nm)).forEach((a,i)=>edge(a,0,H-a.W,(i%2?1:-1)*(tp.W/2-1.6),/Short/.test(a.nm)?Math.PI/2:0));const s2=by('Shelf')[0];if(s2)B3(s2,0,H*.3,0);}}
 else if(['bookend','phone','napkin','ledge','hook','winding'].includes(f)){const base=list.find(p=>/Base|Shelf/.test(p.nm))||P0;B3(base,0,base.T/2,0);
  list.filter(p=>p!==base).forEach((p,i)=>{if(/Upright|Back/.test(p.nm))stand(p,f==='napkin'?(i?1:-1)*1.2:-base.L/2+p.T/2+(f==='ledge'?0:0),0,f==='ledge'?Math.PI/2:0,base.T).rotation.y=f==='ledge'?Math.PI/2:0;else if(/Lip/.test(p.nm))edge(p,0,base.T,base.W/2-p.T/2);else if(/Fence|Hook|Cleat/.test(p.nm))B3(p,(i?-1:1)*(base.L/2-p.W/2),i?-base.T/2-p.T/2:base.T+p.T/2,0,Math.PI/2);});}
 else if(f==='ladder'||f==='dry'){const r=list.filter(p=>/Rail|End/.test(p.nm)),b=list.filter(p=>p.dowel),Wd=b[0].L;r.forEach((p,i)=>stand(p,(i?1:-1)*(Wd/2),0));b.forEach((p,i)=>B3(p,0,(i+1)*(r[0].L/(b.length+1)),0));}
 else if(f==='towel'||f==='tp'){const base=list.find(p=>p.round),post=list.find(p=>p.dowel);B3(base,0,base.T/2,0);const o=B3(post,0,base.T+post.L/2,0);o.rotation.set(0,0,Math.PI/2);}
 else if(f==='tree'){const tiers=list.filter(p=>/Tier/.test(p.nm)),base=by('Base')[0],sp=by('Spine')[0];B3(base,0,base.T/2,0);tiers.forEach((p,i)=>B3(p,0,base.T+.5+i*.9,0,i*.5));const o=B3(sp,0,base.T+sp.L/2,0);o.rotation.set(0,0,Math.PI/2);}
 else if(f==='bee'){const bl=by('Block')[0],rf=by('Roof')[0];B3(bl,0,bl.T/2,0,0,Math.PI/2);B3(rf,-.5,bl.W+rf.T/2+.2,0,0,0,.1);}
 else if(f==='mallet'){const hd=by('Head')[0],hn=by('Handle')[0];B3(hd,0,hd.T/2+5,0);const o=B3(hn,0,5,hd.W/2);o.rotation.set(0,0,Math.PI/2);}
 else if(['key','coat','ttt','clock','wine'].includes(f)){const main=list.find(p=>!p.dowel);if(f==='clock'||f==='wine'||f==='coat'||f==='key'){const o=B3(main,0,(main.round||main.W)/2,0,0,Math.PI/2);}else B3(main,0,main.T/2,0);
  list.filter(p=>p.dowel).forEach((p,i,a)=>{const span=(main.L)*.7,x=a.length>1?-span/2+span*i/(a.length-1):0;const o=f==='ttt'?B3(p,(i%3-1)*1.75,main.T+p.L/2-.4,(Math.floor(i/3)%3-1)*1.75):B3(p,x,main.W*.35,main.T/2+p.L/2);if(f==='ttt')o.rotation.set(0,0,Math.PI/2);else o.rotation.set(0,Math.PI/2,0);});}
 else{let x=0;const big=list.slice().sort((a,b)=>b.L*b.W-a.L*a.W);B3(big[0],0,big[0].T/2,0);big.slice(1).forEach((p,i)=>B3(p,0,big[0].T+p.T/2+i*(p.T+.1),0,.2*i));}
 }catch(e){g.clear();list.forEach((p,i)=>B3(p,0,i*1.2,0));}
 return g;}
const planThumb=pl=>thumbURL('plan:'+pl.id,()=>planModel(pl))||BLANK;

/* ---------- build sheets ---------- */
function partDrawing(p,label){const d=pdims(p.poly),W=150,H=Math.max(40,Math.min(110,150*d.W/Math.max(d.L,.1))),s=Math.min((W-16)/d.L,(H-16)/d.W);const X=x=>8+(x-d.x0)*s,Y=y=>H-8-(y-d.y0)*s;
 const path=p.poly.map((q,i)=>`${i?'L':'M'}${X(q[0]).toFixed(1)} ${Y(q[1]).toFixed(1)}`).join(' ')+'Z';
 return`<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="Part ${label} outline"><path d="${path}" fill="rgba(244,196,48,.12)" stroke="currentColor" stroke-width="1.2"/>${p.holes.map(h=>`<circle cx="${X(h.x).toFixed(1)}" cy="${Y(h.y).toFixed(1)}" r="${Math.max(1.2,h.r*s).toFixed(1)}" fill="${h.d<99?'none':'currentColor'}" stroke="currentColor"/>`).join('')}<text x="${W/2}" y="10" font-size="9" text-anchor="middle" fill="currentColor">${esc(fmtIn(d.L))}</text></svg>`;}
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
function buildSheet(o){const ps=objPieces(o),A=o.userData.asm,lin=lineage(ps.map(p=>p.id)),sz=boxOf(o).getSize(new V3()),dims=[sz.x,sz.y,sz.z].sort((a,b)=>b-a);
 const boardsUsed={};ps.forEach(p=>{const b=p.board;(boardsUsed[b.id]=boardsUsed[b.id]||{b,parts:[]}).parts.push(p);});
 const L=LOG.filter(e=>e.ids.some(i=>lin.has(i))||e.src.some(i=>lin.has(i)));
 const tools=new Map();L.forEach(e=>{const v=(VAR_ALL()[e.c]||[]).find(x=>x.id===e.tool);if(v)tools.set(e.c+':'+e.tool,`${v.n}`);if(e.x&&e.x.bit)tools.set('bit:'+e.x.bit,`${e.x.bit} bit`);if(e.x&&e.x.clamp){const c=CLAMPS.find(c=>c.id===e.x.clamp);if(c)tools.set('clamp:'+c.id,c.n);}});
 const grits=[...new Set(L.filter(e=>e.k==='sand').map(e=>e.x.grit))].sort((a,b)=>a-b);const fins={};L.filter(e=>e.k==='finish').forEach(e=>{fins[e.x.fin]=(fins[e.x.fin]||0)+1;});
 const hw={};(A?A.joints:[]).forEach(j=>{if(j.hw){hw[j.hw.item]=(hw[j.hw.item]||0)+j.hw.n;}});const glues=[...new Set((A?A.joints:[]).map(j=>(JOINS.find(J=>J.id===j.m)||{}).n).filter(Boolean))];
 const letters=ps.map((p,i)=>String.fromCharCode(65+i%26)+(i>=26?Math.floor(i/26):''));
 const partRow=(p,i)=>{const d=pdims(p.poly),rd=roundness(p.poly),bits=[];if(p.board.dowel)bits.push(`${fmtIn(p.board.W)} dowel`);if(rd)bits.push(`${fmtIn(rd,32)} disc`);const mc=miterCount(p.poly);if(mc)bits.push(`${mc} × 45° miter${mc>1?'s':''}`);const ac=arcCount(p.poly);if(ac)bits.push(`${ac} rounded corner${ac>1?'s':''}`);
  if(p.prof)['top','bot'].forEach(k=>{if(p.prof[k])bits.push(`${fmtIn(p.prof[k].r,64)} ${p.prof[k].t==='round'?'roundover':p.prof[k].t} ${k==='top'?'top':'bottom'} edges`);});
  const hs=p.holes.filter(h=>h.r>.07).map(h=>`Ø${fmtIn(h.r*2)}${h.d<99?` × ${fmtIn(h.d)} deep`:' thru'} @ ${fmtIn(h.x-d.x0,32)} from end, ${fmtIn(h.y-d.y0,32)} from edge`);const nh=p.holes.filter(h=>h.r<=.07).length;
  return{L:letters[i],src:p.board.nm,size:p.board.dowel?`${fmtIn(p.T,32)} long`:rd?`${fmtIn(rd,32)} Ø × ${fmtIn(p.T,32)}`:`${fmtIn(d.L,32)} × ${fmtIn(d.W,32)} × ${fmtIn(p.T,32)}`,notes:bits.concat(hs).concat(nh?[`${nh} nail hole${nh>1?'s':''} (salvage)`]:[]),sp:SP[p.board.sp].n,p};};
 const rows=ps.map(partRow);
 const mats=Object.values(boardsUsed).map(({b,parts})=>`${b.nm} — ${b.dowel?`${fmtIn(b.W)} × 36″ dowel`:`${fmtIn(b.T)} × ${fmtIn(b.W)} × ${fmtIn(b.L)} board`}${b.salv?' (salvaged — pull all nails)':''}, ${SP[b.sp].n}${b.mc?`, ${b.mc}% MC`:''} → parts ${parts.map(p=>letters[ps.indexOf(p)]).join(', ')}`);
 const steps=L.map(e=>e.txt);
 return{title:A?`Assembly · ${ps.length} parts`:ps[0].board.nm,dims,mats,hw:Object.entries(hw).map(([k,n])=>`${n} × ${k}`),glues,clamps:[...new Set((A?A.joints:[]).map(j=>j.clamp).filter(Boolean).map(id=>CLAMPS.find(c=>c.id===id).n))],
  grits,fins:Object.entries(fins).map(([id,n])=>`${FINISH[id].n} — ${n} coat${n>1?'s':''}`),tools:[...tools.values()],rows,steps,score:score(ps,A)};}
function sheetText(S){return[`OFFCUT WORKSHOP — BUILD SHEET`,S.title,`Overall: ${S.dims.map(v=>fmtIn(v,32)).join(' × ')}`,'','MATERIALS',...S.mats.map(x=>'• '+x),...S.hw.map(x=>'• '+x),...S.glues.map(x=>'• '+x),...(S.grits.length?[`• Sandpaper: ${S.grits.join(', ')} grit`]:[]),...S.fins.map(x=>'• '+x),'','CUT LIST',...S.rows.map(r=>`${r.L}. ${r.size} — ${r.sp} (from ${r.src})${r.notes.length?' — '+r.notes.join('; '):''}`),'','TOOLS',...S.tools.map(x=>'• '+x),...S.clamps.map(x=>'• '+x),'','STEPS (as you did them)',...S.steps.map((x,i)=>`${i+1}. ${x}`)].join('\n');}
function showSheet(o){const S=buildSheet(o);$('#sheet').classList.add('on');$('#sheetBody').innerHTML=`<h3>${esc(S.title)}</h3><p class="mute">Overall ${S.dims.map(v=>fmtIn(v,32)).join(' × ')} · craftsmanship ${S.score.total} (${S.score.grade}). Everything here is what you actually did, so you can repeat it in a real shop.</p>
 <h4>Materials</h4><ul>${S.mats.concat(S.hw,S.glues,S.grits.length?[`Sandpaper: ${S.grits.join(', ')} grit`]:[],S.fins).map(x=>`<li>${esc(x)}</li>`).join('')}</ul>
 <h4>Cut list</h4><div class="parts">${S.rows.map(r=>`<div class="prt"><div class="draw">${r.p.board.dowel||roundness(r.p.poly)>0&&false?'':partDrawing(r.p,r.L)}</div><div><b>${r.L}. ${esc(r.size)}</b><small>${esc(r.sp)} · from ${esc(r.src)}</small>${r.notes.length?`<small>${r.notes.map(esc).join('<br>')}</small>`:''}</div></div>`).join('')}</div>
 <h4>Tools</h4><p>${S.tools.concat(S.clamps).map(esc).join(' · ')||'—'}</p><h4>Steps, in the order you did them</h4><ol>${S.steps.map(x=>`<li>${esc(x)}</li>`).join('')||'<li>No logged steps yet.</li>'}</ol>`;
 $('#sheetCopy').onclick=()=>{try{navigator.clipboard.writeText(sheetText(S)).then(()=>toast('Build sheet copied.'),()=>toast('Copy was blocked — select the text and copy it manually.'));}catch(e){toast('Copy was blocked.');}};}

/* ---------- plans UI ---------- */
let pq='',pcat='',pfam='',pshow=24,psort='match';const PCATS=['Tables','Kitchen','Home','Outdoor','Garden','Gifts','Shop','Kids','Games'];
const CATDESC={Tables:'End, coffee, console, dining, kids’, picnic & work tables',Kitchen:'Boards, trays, racks and utensils',Home:'Shelves, storage, décor and furniture',Outdoor:'Porch, yard and deck projects',Garden:'Planters, beds, bird and bee houses',Gifts:'Small keepsakes, boxes and desk pieces',Shop:'Jigs, mallets and shop helpers',Kids:'Toys and blocks',Games:'Boards and lawn games'};
const FAMNAME={endtbl:'End tables',coffee:'Coffee tables',nightst:'Nightstands',console:'Console / sofa tables',dinette:'Dining & café tables',kidtbl:'Kids’ tables',picnic:'Picnic tables',workbench:'Workbenches & work tables',patiot:'Patio side table',bistro:'Bar-height bistro table',wdesk:'Writing desk',slabtbl:'Live-edge slab table'};
const famLabel=pl=>{if(FAMNAME[pl.fam])return FAMNAME[pl.fam];let n=pl.n.split(' · ')[0];const s=sn(pl.parts[0].sp[0]);if(n.startsWith(s+' ')&&n.length>s.length+3)n=n.slice(s.length+1);return n.replace(/^./,c=>c.toUpperCase());};
function plansNav(){const crumbs=[`<button data-pcat="" class="crumb">All categories</button>`];if(pcat&&pcat!=='All'&&pcat!=='Built')crumbs.push(`<button data-pcat="${pcat}" class="crumb">${esc(pcat)}</button>`);if(pfam&&pfam!=='*'){const f=PLANS2.find(p=>p.fam===pfam);if(f)crumbs.push(`<span class="crumb">${esc(famLabel(f))}</span>`);}return `<div class="row sm" style="flex-wrap:wrap;gap:4px">${crumbs.join(' › ')}</div>`;}
function tileHTML(attr,img,title,sub){return `<button class="pcard" ${attr}><img src="${img}" alt=""><span><b>${esc(title)}</b><small>${sub}</small></span></button>`;}
function plansHTML(){const pin0=PIN&&PLANS2.find(p=>p.id===PIN);const head=`<h3>Plans</h3><p class="mute sm">${done.size} of ${PLANS2.length} built. Every plan uses stock, bits and tools from this shop — and works the same in a real one.</p>${pin0?`<div class="pinned"><span>Pinned</span><button class="pcard" data-plan="${pin0.id}"><img src="${planThumb(pin0)}" data-th="plan:${pin0.id}" alt=""><span><b>${esc(pin0.n)}</b><small>${pinProgress(pin0)}</small></span></button></div>`:''}<input type="text" id="pq" placeholder="Search all ${PLANS2.length} plans: coffee table, birdhouse, walnut…" value="${esc(pq)}">`;
 if(!pq&&!pcat){return head+`<p class="mute sm">Choose a category.</p><div class="plist">${PCATS.map(c=>{const L=PLANS2.filter(p=>p.cat===c);if(!L.length)return'';const b=L.filter(p=>done.has(p.id)).length;return tileHTML(`data-pcat="${c}"`,planThumb(L[0]),c+' ('+L.length+')',(CATDESC[c]||'')+(b?` · ${b} built`:''));}).join('')}${tileHTML('data-pcat="Built"',planThumb(PLANS2[0]),'Built ('+done.size+')','Everything you have finished')}${tileHTML('data-pcat="All"',planThumb(PLANS2[1]),'All '+PLANS2.length+' plans','One long list, sorted by what is on your bench')}</div>`;}
 if(!pq&&pcat&&pcat!=='All'&&pcat!=='Built'&&!pfam){const L=PLANS2.filter(p=>p.cat===pcat);const fams=[];L.forEach(p=>{let f=fams.find(x=>x.k===p.fam);if(!f)fams.push(f={k:p.fam,L:[]});f.L.push(p);});
  return head+plansNav()+`<p class="mute sm">${L.length} plans in ${esc(pcat)} · ${fams.length} project types</p><div class="plist">${fams.map(f=>{const b=f.L.filter(p=>done.has(p.id)).length;return tileHTML(`data-pfam="${f.k}"`,planThumb(f.L[0]),famLabel(f.L[0])+' ('+f.L.length+')',`${'●'.repeat(f.L[0].diff)}${'○'.repeat(5-f.L[0].diff)}${b?` · ${b} built`:''}`);}).join('')}${tileHTML('data-pfam="*"',planThumb(L[0]),'All '+L.length+' '+pcat.toLowerCase()+' plans','One list')}</div>`;}
 const its=benchItems(),loose=pieces.filter(p=>!p.asm&&p.loc==='bench').map(facts);let L=PLANS2.filter(p=>(pq||pcat==='All'||!pcat||(pcat==='Built'?done.has(p.id):p.cat===pcat))&&(pq||!pfam||pfam==='*'||p.fam===pfam)&&(!pq||(p.n+' '+p.cat+' '+p.parts.map(x=>x.sp.join(' ')).join(' ')).toLowerCase().includes(pq.toLowerCase())));
 let ev=null;if(psort==='match'){ev=new Map();for(const pl of L.slice(0,160))ev.set(pl.id,evalPlan(pl,its,loose));L=L.slice().sort((a,b)=>((ev.get(b.id)||{}).n||0)/((ev.get(b.id)||{c:[1]}).c.length)-((ev.get(a.id)||{}).n||0)/((ev.get(a.id)||{c:[1]}).c.length));}
 const shown=L.slice(0,pshow);
 return head+(pq?`<p class="mute sm">Searching all categories.</p>`:plansNav())+`
 <div class="row sm"><button data-psort="match" aria-pressed="${psort==='match'}">Closest to what’s on the bench</button><button data-psort="az" aria-pressed="${psort==='az'}">A–Z</button></div><p class="mute sm">${L.length} plans</p>
 <div class="plist">${shown.map(pl=>{const e=ev&&ev.get(pl.id),ok=done.has(pl.id);const tot=pl.parts.reduce((s,p)=>s+p.q,0);return`<button class="pcard${ok?' done':''}" data-plan="${pl.id}"><img src="${planThumb(pl)}" data-th="plan:${pl.id}" alt=""><span><b>${esc(pl.n)}</b><small>${pl.cat} · ${'●'.repeat(pl.diff)}${'○'.repeat(5-pl.diff)} · ${tot} part${tot>1?'s':''}${ok?' · Built':e&&e.n?` · ${e.n}/${e.c.length}`:''}</small></span></button>`;}).join('')}</div>
 ${L.length>pshow?`<button class="btn full" data-pmore="1">Show more (${L.length-pshow} left)</button>`:''}`;}
function pinProgress(pl){const its=benchItems(),loose=pieces.filter(p=>!p.asm&&p.loc==='bench').map(facts),e=evalPlan(pl,its,loose);return`${e.m.n}/${e.m.total} parts · ${e.n}/${e.c.length} checks`;}
function renderPin(){const el=$('#pinChip');if(!el)return;const pin=PIN&&PLANS2.find(p=>p.id===PIN);el.style.display=pin?'flex':'none';if(pin)el.innerHTML=`<img src="${planThumb(pin)}" data-th="plan:${pin.id}" alt=""><span><b>${esc(pin.n)}</b><small>${pinProgress(pin)}</small></span>`;}
function showPlan(id){const pl=PLANS2.find(p=>p.id===id);if(!pl)return;const D=planDetails(pl),its=benchItems(),loose=pieces.filter(p=>!p.asm&&p.loc==='bench').map(facts),e=evalPlan(pl,its,loose);
 $('#sheet').classList.add('on');$('#sheetBody').innerHTML=`<div class="phead"><img src="${planThumb(pl)}" data-th="plan:${pl.id}" alt="Finished ${esc(pl.n)}"><div><h3>${esc(pl.n)}</h3><p class="mute">${pl.cat} · difficulty ${pl.diff}/5 · ${esc(pl.desc)}</p><div class="row"><button data-pin="${pl.id}">${PIN===pl.id?'Unpin':'Pin to the bench'}</button>${e.it?`<button data-pselect="1">Select the closest match</button>`:''}</div></div></div>
 <h4>Your progress</h4><ul class="checks">${e.c.map(c=>`<li class="${c.ok?'ok':''}">${esc(c.t)}${c.part?` <small>${c.k}</small>`:''}</li>`).join('')}</ul>
 <h4>Materials</h4><ul>${D.mats.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>
 <h4>Cut list</h4><table class="cl"><thead><tr><th>Qty</th><th>Part</th><th>Size</th><th>Notes</th></tr></thead><tbody>${pl.parts.map(pt=>`<tr><td>${pt.q}</td><td>${esc(pt.nm)}</td><td>${pt.dowel?`${fmtIn(pt.W)} dowel × ${fmtIn(pt.L)}`:pt.round?`${fmtIn(pt.round)} Ø × ${fmtIn(pt.T)}`:`${fmtIn(pt.L)} × ${fmtIn(pt.W)} × ${fmtIn(pt.T)}`}</td><td>${esc([pt.salv?'salvaged':pt.sp.map(sn).join('/'),pt.miter?`${pt.miter} × 45° miter`:'',pt.point?'pointed end':'',pt.taper?'tapered':'',pt.corners?`${pt.corners} corners at ${fmtIn(pt.cr)} R`:'',pt.prof?`${fmtIn(pt.prof.r)} ${pt.prof.t==='round'?'roundover':pt.prof.t}`:'',...(pt.holes||[]).map(h=>`${h.n} × Ø${fmtIn(h.d)} ${h.depth<99?`${fmtIn(h.depth)} deep`:'thru'} (${h.at})`),pt.burn?'burned design':''].filter(Boolean).join('; '))}</td></tr>`).join('')}</tbody></table>
 <h4>Tools</h4><div class="chips">${D.tools.map(t=>t.c==='bit'?`<span class="chip">${esc(t.id)} bit</span>`:`<button data-tool="${t.c}:${t.id}">${esc(toolName(t.c,t.id))}</button>`).join('')}</div><p class="mute sm">Click a tool to pick it up.</p>
 <h4>Steps</h4><ol>${D.steps.map(s=>`<li>${esc(s)}</li>`).join('')}</ol>`;
 $('#sheetCopy').onclick=()=>{const txt=[pl.n,pl.desc,'','MATERIALS',...D.mats.map(x=>'• '+x),'','CUT LIST',...pl.parts.map(pt=>`${pt.q} × ${pt.nm}: ${pt.dowel?`${fmtIn(pt.W)} dowel × ${fmtIn(pt.L)}`:pt.round?`${fmtIn(pt.round)} disc × ${fmtIn(pt.T)}`:`${fmtIn(pt.L)} × ${fmtIn(pt.W)} × ${fmtIn(pt.T)}`}`),'','TOOLS',...D.tools.map(t=>'• '+(t.c==='bit'?t.id+' bit':toolName(t.c,t.id))),'','STEPS',...D.steps.map((s,i)=>`${i+1}. ${s}`)].join('\n');try{navigator.clipboard.writeText(txt).then(()=>toast('Plan copied.'),()=>toast('Copy was blocked.'));}catch(e){toast('Copy was blocked.');}};
 $('#sheetBody').dataset.cur=id;}
document.addEventListener('click',e=>{const t=e.target;
 const pc=t.closest('[data-plan]');if(pc){showPlan(pc.dataset.plan);return;}
 const pn=t.closest('[data-pin]');if(pn){PIN=PIN===pn.dataset.pin?null:pn.dataset.pin;showPlan(pn.dataset.pin);renderPin();if(tab==='plans')renderDrawer();save();return;}
 if(t.closest('[data-pselect]')){const id=$('#sheetBody').dataset.cur,pl=PLANS2.find(p=>p.id===id),e2=evalPlan(pl,benchItems(),[]);if(e2.it){setSel(e2.it.o);$('#sheet').classList.remove('on');if(mode!=='bench')enterBench();}return;}
 const tl=t.closest('#sheet [data-tool]');if(tl){const[c,id]=tl.dataset.tool.split(':');const i=VAR[c]?VAR[c].findIndex(v=>v.id===id):-1;if(i>=0){cur[c]=i;setCat(c);$('#sheet').classList.remove('on');toast(`Picked up: ${VAR[c][i].n}.`);}return;}
 const pcb=t.closest('[data-pcat]');if(pcb){pcat=pcb.dataset.pcat;pfam='';pq='';pshow=24;renderDrawer();return;}
 const pfb=t.closest('[data-pfam]');if(pfb){pfam=pfb.dataset.pfam;pshow=24;renderDrawer();return;}
 const ps=t.closest('[data-psort]');if(ps){psort=ps.dataset.psort;renderDrawer();return;}
 if(t.closest('[data-pmore]')){pshow+=24;renderDrawer();return;}
 if(t.closest('#sheetClose')||t.id==='sheet'){$('#sheet').classList.remove('on');return;}
 if(t.closest('[data-sheet]')){if(sel)showSheet(sel);return;}});
document.addEventListener('input',e=>{if(e.target.id==='pq'){pq=e.target.value;pshow=24;clearTimeout(window._pqT);window._pqT=setTimeout(()=>{const pos=e.target.selectionStart;renderDrawer();const i=$('#pq');if(i){i.focus();i.setSelectionRange(pos,pos);}},250);}});

/* ---------- UI overrides ---------- */
function rbitImg(i){const k='rbit:'+i;return`<img data-th="${k}" src="${thumbURL(k,()=>modelFor('rbit',RBITS[i]))||BLANK}" alt="">`;}
const optsHTML0=optsHTML;
optsHTML=function(){const v=curV(cat);
 if(cat==='measure')return`<p class="mute sm">Hover a part to read it; click to keep the reading.</p>${opt.story?`<p class="sm">Story stick holds <b>${fmtIn(opt.story,32)}</b>.</p>`:''}`;
 if(cat==='router')return`<h4>Bits</h4><div class="gal sm">${RBITS.map((b,i)=>`<button class="vc${b.r>v.max+1e-6?' off':''}" data-rbit="${i}" aria-pressed="${cur.rbit===i}">${rbitImg(i)}<b>${b.n}</b></button>`).join('')}</div><label class="lab">Edges</label>`+seg('rside',opt.rside,[['top','Top'],['bot','Bottom'],['both','Both']])+`<p class="mute sm">Hold on a part to run the bit around every edge. Live bark edges are skipped.</p>`;
 if(cat==='chisel')return`<p class="mute sm">Hold on a part to pare a 1/8″ chamfer by hand. Joinery joins (dovetails, mortise & tenon…) use the chisel you’re holding — sharper, better-fitted chisels make stronger joints.</p>`;
 if(cat==='clamp')return`<p class="mute sm">Clamped glues use the clamp you’re holding. It has to open wide enough for the glue-up, and more pressure means a stronger joint. Band clamps wrap frames and boxes of any size.</p>`;
 let h=optsHTML0();
 if(cat==='saw'&&v.cuts.rip&&opt.dir==='rip')h+=`<label class="lab" for="rang">Taper angle: ${opt.ripAngle}°</label><input type="range" id="rang" min="-15" max="15" step="0.5" value="${opt.ripAngle}">`+seg('ripAngle',opt.ripAngle,[[0,'Straight'],[3,'3°'],[5,'5°'],[10,'10°']]);
 if(cat==='mark'&&opt.story){h=h.replace('id="exIn" inputmode="decimal"',`id="exIn" inputmode="decimal" value="${fmtIn(opt.story,32).replace('″','')}"`);}
 return h;};
renderInHand=function(){const v=curV(cat);$('#ihName').textContent=v.n;$('#ihCat').textContent=CATS.find(c=>c[0]===cat)[1];$('#ihDesc').textContent=v.d||v.note||'';const ch=[];
 if(cat==='saw'){ch.push(Object.keys(v.cuts).map(k=>({cross:'Crosscut',rip:'Rip',curve:'Curves',resaw:'Resaw'})[k]).join(' · '));ch.push(`Kerf ${fmtIn(v.kerf,64)}`);if(v.maxT)ch.push(`Max ${fmtIn(v.maxT)} thick`);if(v.metal)ch.push('Cuts nails');if(v.pw)ch.push('Powered');}
 if(cat==='drill'){ch.push(`Bit: ${BITS[cur.bit].n}`);ch.push(`Max ${fmtIn(v.max)}`);ch.push(`Depth: ${DEPTHS[opt.depth][0]}`);}
 if(cat==='router'){ch.push(`Bit: ${RBITS[cur.rbit].n}`);ch.push(`Edges: ${opt.rside==='both'?'top & bottom':opt.rside==='top'?'top':'bottom'}`);}
 if(cat==='sand'&&!v.wool&&!v.scraper)ch.push(`${GRITS[cur.grit]} grit`);if(cat==='sand'&&v.edges)ch.push('Fairs edges');if(cat==='mark')ch.push(v.mode==='circle'?`Radius ${fmtIn(opt.circR)}`:v.mode==='gauge'?`Width ${fmtIn(opt.gaugeW,32)}`:`Snaps 1/${v.snap}″`);
 if(cat==='plane')ch.push(`${fmtIn(v.depth,64)} per pass`);if(cat==='join'){ch.push(`Long grain ${Math.round(v.long*100)}%`);ch.push(`End grain ${Math.round(v.end*100)}%`);if(v.out)ch.push('Outdoor');if(v.clamp)ch.push(`Clamp: ${curV('clamp').n}`);}
 if(cat==='clamp'){ch.push(`Opens ${fmtIn(v.span)}`);ch.push(`Pressure ${Math.round(v.pr*100)}%`);}if(cat==='chisel')ch.push(`${fmtIn(v.w)} wide`);if(cat==='pry')ch.push(`Damage risk ${Math.round(v.dmg*100)}%`);
 if(cat==='finish'){if(v.food)ch.push('Food-safe');if(v.out)ch.push('Outdoor');if(v.top)ch.push('Topcoat');}
 $('#ihChips').innerHTML=ch.map(c=>`<span>${esc(c)}</span>`).join('');};
const hintFor0=hintFor;
hintFor=function(){if(mode!=='walk'){if(cat==='measure')return'Hover a part to measure it; click to keep the reading.';if(cat==='router')return'Hold on a part to rout its edges.';if(cat==='chisel')return'Hold on a part to pare a chamfer.';if(cat==='clamp')return'Pick the clamp your glue-ups will use.';}return hintFor0();};
const renderDrawer0=renderDrawer;
renderDrawer=function(){if(tab==='plans'){$$('#drawer [data-tab]').forEach(x=>x.setAttribute('aria-selected',String(x.dataset.tab===tab)));$('#dbody').innerHTML=plansHTML();return;}renderDrawer0();
 const r=$('#rang');if(r)r.addEventListener('input',()=>{opt.ripAngle=+r.value;r.previousElementSibling.textContent=`Taper angle: ${opt.ripAngle}°`;});};
const renderInspect0=renderInspect;
renderInspect=function(){renderInspect0();const el=$('#sel');if(el&&sel&&objPieces(sel).length)el.insertAdjacentHTML('beforeend','<button class="btn full" data-sheet="1">Real-world build sheet</button>');};
refresh=function(){renderInspect();if(tab==='plans'&&$('#drawer').classList.contains('open'))renderDrawer();checkPlans();};
$('#drawer').addEventListener('click',e=>{const rb=e.target.closest('[data-rbit]');if(rb){cur.rbit=+rb.dataset.rbit;renderDrawer();renderInHand();}const s=e.target.closest('[data-set^="rside"]');if(s){/* handled by generic set */}});
const onThumb0=onThumb;onThumb=function(k){onThumb0(k);};
