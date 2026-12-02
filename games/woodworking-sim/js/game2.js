/* Woodworking Sim — tools, UI, input, loop */
/* ---------- sound ---------- */
let AC=null,NB=null;
function ac(){if(opt.muted)return null;try{if(!AC){AC=new(window.AudioContext||window.webkitAudioContext)();const n=AC.sampleRate*1.5;NB=AC.createBuffer(1,n,AC.sampleRate);const d=NB.getChannelData(0);for(let i=0;i<n;i++)d[i]=Math.random()*2-1;}if(AC.state==='suspended')AC.resume();}catch(e){AC=null;}return AC;}
function noise(dur,f,q,vol,type='bandpass',att=.01){const a=ac();if(!a)return;const s=a.createBufferSource();s.buffer=NB;s.loop=true;const fl=a.createBiquadFilter();fl.type=type;fl.frequency.value=f;fl.Q.value=q;const g=a.createGain(),t=a.currentTime;g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+att);g.gain.exponentialRampToValueAtTime(.0001,t+dur);s.connect(fl).connect(g).connect(a.destination);s.start(t,Math.random());s.stop(t+dur+.05);}
function thump(f=120,vol=.4){const a=ac();if(!a)return;const o=a.createOscillator(),g=a.createGain(),t=a.currentTime;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(f*.5,t+.15);g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.0001,t+.2);o.connect(g).connect(a.destination);o.start(t);o.stop(t+.25);}
const NOSND={stop(){},load(){},set(){}};
function motor(freq,vol){const a=ac();if(!a)return NOSND;const o=a.createOscillator();o.type='sawtooth';o.frequency.value=freq;const o2=a.createOscillator();o2.type='square';o2.frequency.value=freq*2.01;const s=a.createBufferSource();s.buffer=NB;s.loop=true;
 const fl=a.createBiquadFilter();fl.type='bandpass';fl.frequency.value=2500;fl.Q.value=.8;const lp=a.createBiquadFilter();lp.type='lowpass';lp.frequency.value=1600;const g=a.createGain();g.gain.value=0;g.gain.linearRampToValueAtTime(vol,a.currentTime+.25);
 o.connect(lp);o2.connect(lp);lp.connect(g);s.connect(fl).connect(g);g.connect(a.destination);o.start();o2.start();s.start();
 return{load(x){fl.frequency.setTargetAtTime(1500+x*2500,a.currentTime,.05);o.frequency.setTargetAtTime(freq*(1-.15*x),a.currentTime,.1);},stop(){const t=a.currentTime;g.gain.cancelScheduledValues(t);g.gain.setValueAtTime(g.gain.value,t);g.gain.linearRampToValueAtTime(0,t+.35);setTimeout(()=>{try{o.stop();o2.stop();s.stop();}catch(e){}},450);}};}
function hiss(f=1400){const a=ac();if(!a)return NOSND;const s=a.createBufferSource();s.buffer=NB;s.loop=true;const fl=a.createBiquadFilter();fl.type='highpass';fl.frequency.value=f;const g=a.createGain();g.gain.value=0;s.connect(fl).connect(g).connect(a.destination);s.start();
 return{set(v){g.gain.setTargetAtTime(v,a.currentTime,.03);},stop(){g.gain.setTargetAtTime(0,a.currentTime,.05);setTimeout(()=>{try{s.stop();}catch(e){}},300);},load(){}};}
function creak(){const a=ac();if(!a)return;const o=a.createOscillator(),g=a.createGain(),f=a.createBiquadFilter(),t=a.currentTime;o.type='sawtooth';o.frequency.setValueAtTime(180,t);o.frequency.linearRampToValueAtTime(420,t+.35);f.type='bandpass';f.frequency.value=900;f.Q.value=6;g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.18,t+.05);g.gain.exponentialRampToValueAtTime(.0001,t+.4);o.connect(f).connect(g).connect(a.destination);o.start(t);o.stop(t+.45);}

/* ---------- particles ---------- */
const PN=3000,pPos=new Float32Array(PN*3).fill(-999),pCol=new Float32Array(PN*3),pVel=new Float32Array(PN*3),pLife=new Float32Array(PN);let pI=0,pActive=0;
const pGeo=new THREE.BufferGeometry();pGeo.setAttribute('position',new THREE.BufferAttribute(pPos,3));pGeo.setAttribute('color',new THREE.BufferAttribute(pCol,3));
const pts=new THREE.Points(pGeo,new THREE.PointsMaterial({size:.14,vertexColors:true,sizeAttenuation:true}));pts.frustumCulled=false;scene.add(pts);
function dust(pos,n,sp,spread=1,up=1,size=1){const c=SP[sp].base;for(let i=0;i<n;i++){const k=pI++%PN;pPos[k*3]=pos.x+(Math.random()-.5)*.3*size;pPos[k*3+1]=pos.y;pPos[k*3+2]=pos.z+(Math.random()-.5)*.3*size;
 pVel[k*3]=(Math.random()-.5)*7*spread;pVel[k*3+1]=Math.random()*7*up;pVel[k*3+2]=(Math.random()-.5)*7*spread;const l=.75+Math.random()*.35;pCol[k*3]=Math.min(1,c[0]/255*l*1.1);pCol[k*3+1]=Math.min(1,c[1]/255*l*1.08);pCol[k*3+2]=Math.min(1,c[2]/255*l);pLife[k]=40;}pActive=50;pGeo.attributes.color.needsUpdate=true;}
function stepDust(dt){if(pActive<=0)return;pActive-=dt;for(let k=0;k<PN;k++){if(pLife[k]<=0)continue;pLife[k]-=dt;const i=k*3;if(pLife[k]<=0){pPos[i+1]=-999;continue;}if(pVel[i]===0&&pVel[i+1]===0&&pVel[i+2]===0)continue;
 pVel[i+1]-=140*dt;pVel[i]*=.96;pVel[i+2]*=.96;pPos[i]+=pVel[i]*dt;pPos[i+1]+=pVel[i+1]*dt;pPos[i+2]+=pVel[i+2]*dt;const onB=Math.abs(pPos[i])<36&&Math.abs(pPos[i+2])<14,fl=onB?BENCH_Y+.03:.05;
 if(pPos[i+1]<fl&&(onB?pPos[i+1]>BENCH_Y-3:true)){pPos[i+1]=fl;pVel[i]=pVel[i+1]=pVel[i+2]=0;}}pGeo.attributes.position.needsUpdate=true;}

/* ---------- picking ---------- */
const ray=new THREE.Raycaster(),ndc=new THREE.Vector2();
function setRay(e){const r=cvs.getBoundingClientRect();ndc.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);ray.setFromCamera(ndc,camera);}
const benchMeshes=()=>pieces.filter(p=>p.loc==='bench').map(p=>p.mesh);
function pick(e){setRay(e);return ray.intersectObjects(benchMeshes(),false)[0]||null;}
function planeHit(e,y){setRay(e);return ray.ray.intersectPlane(new THREE.Plane(UP,-y),new V3());}
function bcoord(p,pt){p.mesh.updateWorldMatrix(true,false);const l=p.mesh.worldToLocal(pt.clone());return{x:l.x+p.c.x,y:l.z+p.c.y,h:l.y};}
function toWorld(p,x,y,h=0){p.mesh.updateWorldMatrix(true,false);return p.mesh.localToWorld(new V3(x-p.c.x,h,y-p.c.y));}
function leftFlip(p){const ax=new V3(1,0,0).applyQuaternion(p.mesh.getWorldQuaternion(_q));const rt=new V3().setFromMatrixColumn(camera.matrixWorld,0);return ax.dot(rt)<0;}
function markIn(poly,m){if(m.t==='circle')return inDist(poly,m.cx,m.cy)>=m.r;const s=lineSeg(poly,m.px,m.py,m.dx,m.dy);return!!s&&s[1]-s[0]>.2;}
function cutLine(p,b,kinds,ang,noSnap,den=16){
 if(!noSnap){let best=null,bd=.5;for(const m of p.marks){if(m.t==='circle'||(kinds&&!kinds.includes(m.kind)))continue;const d=Math.abs((b.x-m.px)*(-m.dy)+(b.y-m.py)*m.dx);if(d<bd){bd=d;best=m;}}
  if(best)return{P:{x:best.px,y:best.py},D:{x:best.dx,y:best.dy},kind:best.kind,target:best};}
 const k=kinds?(kinds.includes(opt.dir)?opt.dir:kinds[0]):opt.dir;
 if(k==='rip'){const s=lineSeg(p.poly,b.x,0,0,1);let y=b.y;if(s)y=s[0]+Math.round((b.y-s[0])*den)/den;const ra=(opt.ripAngle||0)*Math.PI/180;return{P:{x:b.x,y},D:{x:Math.cos(ra),y:Math.sin(ra)},kind:'rip'};}
 const s=lineSeg(p.poly,0,b.y,1,0);let x=b.x;if(s){if(leftFlip(p))x=s[1]-Math.round((s[1]-b.x)*den)/den;else x=s[0]+Math.round((b.x-s[0])*den)/den;}
 const a=ang*Math.PI/180;return{P:{x,y:b.y},D:{x:Math.sin(a),y:Math.cos(a)},kind:'cross'};}
function measure(p,L){
 if(L.kind==='rip'){const s=lineSeg(p.poly,L.P.x,0,0,1);if(!s)return'';return`Rip: ${fmtIn(L.P.y-s[0],32)} | ${fmtIn(s[1]-L.P.y,32)}`;}
 const s=lineSeg(p.poly,0,L.P.y,1,0);if(!s)return'';let a=L.P.x-s[0],c=s[1]-L.P.x;if(leftFlip(p))[a,c]=[c,a];
 const ang=Math.round(Math.atan2(L.D.x,L.D.y)*180/Math.PI);return`${fmtIn(a,32)} on the left · ${fmtIn(c,32)} on the right${ang?` · ${Math.abs(ang)}°`:''}`;}
const guide=new THREE.Mesh(GEO.box,MK.guide);guide.raycast=()=>{};guide.visible=false;
const ring=new THREE.Mesh(GEO.ring,new THREE.MeshBasicMaterial({color:0xd8432b,side:THREE.DoubleSide}));ring.raycast=()=>{};ring.visible=false;
let toolGhost=null,ghostKey='';
function hideGuides(){guide.visible=ring.visible=false;if(toolGhost&&!(op&&op.ghost))toolGhost.visible=false;}
function showGuide(p,P,D,side,color,w=.035){const s=lineSeg(p.poly,P.x,P.y,D.x,D.y);if(!s)return;const t=(s[0]+s[1])/2;p.mesh.add(guide);guide.visible=true;guide.material.color.setHex(color);
 guide.position.set(P.x+D.x*t-p.c.x,side*(p.T/2+.012),P.y+D.y*t-p.c.y);guide.rotation.set(0,Math.atan2(-D.y,D.x),0);guide.scale.set(s[1]-s[0]+.6,.006,w);}
function showRing(p,x,y,r,side,color){p.mesh.add(ring);ring.visible=true;ring.material.color.setHex(color);ring.position.set(x-p.c.x,side*(p.T/2+.01),y-p.c.y);ring.rotation.set(-side*Math.PI/2,0,0);ring.scale.setScalar(Math.max(.05,r));}
function ghost(h,lift=.3){const key=cat+':'+cur[cat];if(ghostKey!==key){if(toolGhost){scene.remove(toolGhost);disposeTree(toolGhost);}toolGhost=new THREE.Group();const f=thumbFrame(modelFor(cat,curV(cat)));const s=Math.min(1,7/f.rad);f.wrap.scale.setScalar(s);toolGhost.add(f.wrap);toolGhost.traverse(o=>{if(o.isMesh)o.castShadow=true;});scene.add(toolGhost);ghostKey=key;}
 const n=h.face.normal.clone().transformDirection(h.object.matrixWorld);toolGhost.visible=true;toolGhost.position.copy(h.point).addScaledVector(n,lift+2);toolGhost.quaternion.setFromUnitVectors(UP,n);}

/* ---------- selection ---------- */
function outline(){for(const p of pieces)for(const c of p.mesh.children.filter(c=>c.userData.ol)){p.mesh.remove(c);c.geometry.dispose();}
 const add=(o,mat)=>{if(!o)return;for(const p of objPieces(o)){const l=new THREE.LineSegments(new THREE.EdgesGeometry(p.mesh.geometry,25),mat);l.userData.ol=1;l.raycast=()=>{};l.scale.setScalar(1.002);p.mesh.add(l);}};
 add(sel,MK.sel);if(glueFirst&&glueFirst!==sel)add(glueFirst,MK.glue);}
function setSel(o){sel=o;outline();renderInspect();}

/* ---------- marking ---------- */
function placeMark(p,h){const b=bcoord(p,h.point),M=curV('mark');
 for(let i=0;i<p.marks.length;i++){const m=p.marks[i];const d=m.t==='circle'?Math.abs(Math.hypot(b.x-m.cx,b.y-m.cy)-m.r):Math.abs((b.x-m.px)*(-m.dy)+(b.y-m.py)*m.dx);if(d<.12){pushUndo();p.marks.splice(i,1);drawMarks(p);noise(.12,3000,1,.08);save();return toast('Line erased.');}}
 if(p.marks.length>=20)return toast('That board is covered in lines — erase a few first.');
 const nm=markFor(p,b,M);if(nm.err)return toast(nm.err);pushUndo();nm.list.forEach(m=>p.marks.push(m));drawMarks(p);noise(M.id==='knife'?.1:.2,M.id==='knife'?5200:3600,.8,.1,'bandpass',.02);save();setMeas('Marked · '+nm.text);}
function markFor(p,b,M){const base={acc:M.acc,w:M.w};if(M.col)base.col=M.col;
 if(M.mode==='circle'){const r=opt.circR,x=Math.round(b.x*16)/16,y=Math.round(b.y*16)/16;return{list:[Object.assign({t:'circle',cx:x,cy:y,r},base)],text:`${fmtIn(r*2)} circle`,P:{x,y},r};}
 if(M.mode==='center'){const c=centroid(p.poly);return{list:[Object.assign({t:'line',px:c.x,py:c.y,dx:0,dy:1,kind:'cross'},base),Object.assign({t:'line',px:c.x,py:c.y,dx:1,dy:0,kind:'rip'},base)],text:'Center found',P:{x:c.x,y:c.y}};}
 if(M.mode==='gauge'){const s=lineSeg(p.poly,b.x,0,0,1);if(!s)return{err:'Off the board.'};const nearTop=b.y-s[0]<s[1]-b.y,w=opt.gaugeW;if(w>=s[1]-s[0])return{err:'Gauge is set wider than the board.'};const y=nearTop?s[0]+w:s[1]-w;return{list:[Object.assign({t:'line',px:b.x,py:y,dx:1,dy:0,kind:'rip'},base)],text:`${fmtIn(w,32)} from the edge`,L:{P:{x:b.x,y},D:{x:1,y:0},kind:'rip'}};}
 if(M.mode==='rip'){const L=cutLine(p,b,['rip'],0,true,M.snap);return{list:[Object.assign({t:'line',px:L.P.x,py:L.P.y,dx:1,dy:0,kind:'rip'},base)],text:measure(p,L),L};}
 const L=cutLine(p,b,null,opt.angle,true,M.snap);return{list:[Object.assign({t:'line',px:L.P.x,py:L.P.y,dx:L.D.x,dy:L.D.y,kind:L.kind},base)],text:measure(p,L),L};}
function exactMark(){const p=sel&&objPieces(sel).length===1?objPieces(sel)[0]:null;if(!p)return toast('Select a single loose piece first.');
 const v=parseIn($('#exIn').value);if(!(v>0))return toast('Type a distance like 12 3/8');const c=centroid(p.poly),M=curV('mark'),base={acc:M.acc,w:M.w};
 if(opt.dir==='rip'){const s=lineSeg(p.poly,c.x,0,0,1);if(!s||v>=s[1]-s[0])return toast('That’s wider than the board.');pushUndo();p.marks.push(Object.assign({t:'line',px:c.x,py:s[0]+v,dx:1,dy:0,kind:'rip'},base));}
 else{const s=lineSeg(p.poly,0,c.y,1,0);if(!s||v>=s[1]-s[0])return toast('That’s longer than the board.');pushUndo();const x=leftFlip(p)?s[1]-v:s[0]+v,a=opt.angle*Math.PI/180;p.marks.push(Object.assign({t:'line',px:x,py:c.y,dx:Math.sin(a),dy:Math.cos(a),kind:'cross'},base));}
 drawMarks(p);save();toast(`Line struck at ${fmtIn(v,32)}.`);}

/* ---------- sawing ---------- */
function knotNear(p,P,D){const n={x:-D.y,y:D.x};for(const k of boardTex(p.board).knots){const d=Math.abs((k.x-P.x)*n.x+(k.y-P.y)*n.y);if(d<k.r+.3&&inDist(p.poly,k.x,k.y)>-k.r)return true;}return false;}
function sawPlan(p,b){const S=curV('saw'),d=pdims(p.poly),hard=SP[p.board.sp].hard;
 if(p.asm)return{err:'That part is already assembled — saw parts before you join them.'};
 if(p.board.dowel){if(!S.cuts.cross)return{err:'Crosscut dowels with a crosscut saw.'};if(S.maxT&&p.board.W>S.maxT+.01)return{err:`Too thick for the ${S.n.toLowerCase()}.`};const t=Math.round(clamp((b.h||0)+p.T/2,.25,p.T-.25)*16)/16,c=centroid(p.poly),r=p.board.W/2;return{type:'dowel',t,len:p.board.W,path:[[c.x-r,c.y],[c.x+r,c.y]],work:p.board.W*p.board.W*hard*1.4,eff:S.cuts.cross,h:t-p.T/2};}
 if(S.maxT&&p.T>S.maxT+.01)return{err:`The ${S.n.toLowerCase()} only cuts stock up to ${fmtIn(S.maxT)} thick.`};
 if(S.minL&&d.L<S.minL)return{err:`Too short to hold safely at the ${S.n.toLowerCase()}. Use a hand saw.`};
 if(opt.resaw&&S.cuts.resaw){if(d.W>8.5)return{err:'Too wide to resaw — the band saw takes 8″ max.'};if(p.T<.45)return{err:'Too thin to resaw.'};const y=(d.y0+d.y1)/2;return{type:'resaw',len:d.L,path:[[d.x0,y],[d.x1,y]],work:d.L*d.W*.22*hard,eff:S.cuts.resaw};}
 if(S.cuts.curve){
  for(const m of p.marks)if(m.t==='circle'){const dd=Math.hypot(b.x-m.cx,b.y-m.cy);if(dd<m.r+.6){if(inDist(p.poly,m.cx,m.cy)<m.r+.12)return{err:'That circle runs off the edge. Leave 1/8″ around it — or round a corner instead.'};
   const path=[];for(let i=0;i<=48;i++){const a=i/48*TAU;path.push([m.cx+Math.cos(a)*m.r,m.cy+Math.sin(a)*m.r]);}return{type:'disc',m,len:TAU*m.r,path,work:TAU*m.r*p.T*hard*1.3,eff:S.cuts.curve,target:m};}}
  const nv=nearestVertex(p.poly,b.x,b.y);
  if(nv.d<1.6&&cornerAngle(p.poly,nv.i)<2.8){const np=roundCorner(p.poly,nv.i,opt.radius);if(!np)return{err:`A ${fmtIn(opt.radius)} radius won’t fit that corner. Pick a smaller radius.`};const k=np.length-p.poly.length;const path=np.slice(nv.i,nv.i+k+1).map(q=>[q[0],q[1]]);
   return{type:'corner',i:nv.i,np,len:opt.radius*1.6,path,work:opt.radius*1.6*p.T*hard*1.3+.5,eff:S.cuts.curve};}
  if(!S.cuts.cross&&!S.cuts.rip)return{err:'Curve saws: press on a compass circle to cut it out, or near a corner to round it.'};}
 const kinds=['cross','rip'].filter(k=>S.cuts[k]);if(!kinds.length)return{err:'This saw can’t make that cut.'};
 const L=cutLine(p,b,kinds,opt.angle,false);if(!S.cuts[L.kind])return{err:`The ${S.n.toLowerCase()} can’t ${L.kind==='rip'?'rip':'crosscut'}.`};
 const seg=lineSeg(p.poly,L.P.x,L.P.y,L.D.x,L.D.y);if(!seg||seg[1]-seg[0]<.05)return{err:'Off the board.'};const len=seg[1]-seg[0];
 if(S.cap&&len>S.cap+.01)return{err:`That cut is ${fmtIn(len)} wide — the ${S.n.toLowerCase()} handles ${fmtIn(S.cap)}.`};
 if(S.id==='table'){const s=lineSeg(p.poly,(d.x0+d.x1)/2,0,0,1);if(s&&(L.P.y-s[0]<.25||s[1]-L.P.y<.25))return{err:'That strip is too thin to rip safely on the table saw.'};}
 const knot=knotNear(p,L.P,L.D),n={x:-L.D.y,y:L.D.x},nail=(p.nails||[]).some(q=>Math.abs((q.x-L.P.x)*n.x+(q.y-L.P.y)*n.y)<.3);
 const work=len*p.T*hard*(knot?1.6:1)*(L.kind==='rip'?.6:1)*(nail&&!S.metal?3:1);
 return{type:'line',L,seg,len,path:[[L.P.x+L.D.x*seg[0],L.P.y+L.D.y*seg[0]],[L.P.x+L.D.x*seg[1],L.P.y+L.D.y*seg[1]]],work,eff:S.cuts[L.kind],target:L.target,knot,nail};}
function pathAt(path,t){let tot=0;const ls=[];for(let i=1;i<path.length;i++){const l=Math.hypot(path[i][0]-path[i-1][0],path[i][1]-path[i-1][1]);ls.push(l);tot+=l;}let d=clamp(t,0,1)*tot;
 for(let i=0;i<ls.length;i++){if(d<=ls[i]||i===ls.length-1){const k=ls[i]?d/ls[i]:0,a=path[i],b=path[i+1];return{x:lerp(a[0],b[0],k),y:lerp(a[1],b[1],k),tx:(b[0]-a[0])/(ls[i]||1),ty:(b[1]-a[1])/(ls[i]||1)};}d-=ls[i];}return{x:path[0][0],y:path[0][1],tx:1,ty:0};}
function sawModel(S){const g=new THREE.Group();
 if(S.pw){const disc=/circ|miter|slider|table|track/.test(S.m.t);if(disc){const pv=new THREE.Group();pv.rotation.x=Math.PI/2;const d=new THREE.Mesh(new THREE.CylinderGeometry(3.6,3.6,.08,48),MM.blade);pv.add(d);for(let i=0;i<6;i++){const a=i*Math.PI/3,s=new THREE.Mesh(new THREE.BoxGeometry(.3,.1,1.4),MM.dsteel);s.position.set(Math.sin(a)*2.2,0,Math.cos(a)*2.2);s.rotation.y=a;d.add(s);}
   const gd=new THREE.Mesh(new THREE.CylinderGeometry(4,4,1.2,32,1,false,Math.PI/2,Math.PI),new THREE.MeshStandardMaterial({color:0x1d6a73,roughness:.45,side:THREE.DoubleSide}));pv.add(gd);g.add(pv);g.userData={disc:d,pv,kind:'disc'};}
  else{const st=new THREE.Mesh(new THREE.BoxGeometry(.5,6,.03),MM.blade);g.add(st);const hd=new THREE.Mesh(new THREE.BoxGeometry(3,2.2,2.2),MM.teal);hd.position.y=4.2;g.add(hd);g.userData={strip:st,hd,kind:'strip'};}}
 else{const tilt=new THREE.Group(),inner=modelFor('saw',S);tilt.rotation.z=-.45;g.add(tilt);tilt.add(inner);const b=new THREE.Box3().setFromObject(inner);g.userData={inner,len:Math.max(4,b.max.x),kind:'hand'};}
 g.traverse(o=>{if(o.isMesh)o.castShadow=true;});return g;}
function startSaw(p,h,e){const plan=sawPlan(p,bcoord(p,h.point));if(plan.err)return toast(plan.err);const S=curV('saw');pushUndo();
 let kerf=null;if(plan.type==='line'){kerf=new THREE.Mesh(GEO.box,MK.kerf);kerf.raycast=()=>{};p.mesh.add(kerf);}
 const model=sawModel(S);scene.add(model);
 const macc=plan.target&&plan.target.acc?plan.target.acc:1;
 op={kind:'saw',p,plan,S,acc:S.acc*macc,prog:0,drift:0,lx:e.clientX,sx:e.clientX,st:performance.now(),dir:0,anim:0,paused:false,kerf,model,time:plan.work*.35/plan.eff,snd:S.pw?motor(S.m.t==='band'?80:S.m.t==='scroll'?60:110,.07):null,strokes:0};
 if(plan.knot)toast('There’s a knot on this line. Expect slow going.');if(plan.nail)toast(S.metal?'There’s a nail in the way — your blade will chew through it.':'There’s a nail on this line! A wood saw will dull on it. Try a hacksaw or reciprocating saw.');
 setHint(S.pw?'Hold to keep cutting. Release to pause.':'Drag left–right in long, steady strokes. Rushing wanders off the line.');setBar(0);updateSaw();}
function resumeSaw(e){op.paused=false;op.lx=op.sx=e.clientX;op.st=performance.now();op.dir=0;if(op.S.pw)op.snd=motor(op.S.m.t==='band'?80:110,.07);setHint(op.S.pw?'Hold to keep cutting.':'Long, steady strokes.');}
function sawStroke(len,dur){if(len<20)return;const speed=len/Math.max(dur,16);let q=clamp(len/220,.2,1.2);
 if(speed>3){q*=.6;op.drift+=(Math.random()-.5)*.05*(speed-2.5)*op.acc;}op.drift+=(Math.random()-.5)*.008*op.acc;op.drift=clamp(op.drift,-.25,.25);
 if(op.S.m.t==='pull'&&op.dir>0)q*=.5;op.prog+=.3*q*op.plan.eff/op.plan.work;op.strokes++;
 noise(clamp(dur/1000,.08,.35),1500+Math.min(speed,4)*500,1.3,.2*clamp(len/200,.3,1),'bandpass',.015);dust(sawFront(),6+Math.round(q*8),op.p.board.sp,1,.6);
 setMeas(`${Math.round(op.prog*100)}% through · ${op.strokes} strokes`+(op.plan.type==='line'&&Math.abs(op.drift)>.03?` · drifting ${frac64(Math.abs(op.drift))}`:''));setBar(op.prog);if(op.prog>=1)completeCut();}
function sawFront(){const{p,plan}=op,a=pathAt(plan.path,op.prog);let ox=0,oy=0;if(plan.type==='line'){const n={x:-plan.L.D.y,y:plan.L.D.x};ox=n.x*op.drift;oy=n.y*op.drift;}return toWorld(p,a.x+ox,a.y+oy,p.T/2);}
function updateSaw(){const{p,plan,kerf,model}=op,T=p.T;let off={x:0,y:0};if(plan.type==='line'&&!op.S.pw){const n={x:-plan.L.D.y,y:plan.L.D.x};off={x:n.x*op.drift,y:n.y*op.drift};}
 const pr=clamp(op.prog,0,1),a=pathAt(plan.path,pr);
 if(kerf){const s=plan.path[0];const mx=(s[0]+a.x)/2+off.x,my=(s[1]+a.y)/2+off.y,len=Math.hypot(a.x-s[0],a.y-s[1]);kerf.visible=len>.01;kerf.position.set(mx-p.c.x,0,my-p.c.y);kerf.rotation.set(0,Math.atan2(-plan.L.D.y,plan.L.D.x),0);kerf.scale.set(Math.max(.001,len),T+.012,op.S.kerf);}
 const ud=model.userData,y=plan.type==='resaw'?0:plan.type==='dowel'?plan.h:T/2;model.position.copy(toWorld(p,a.x+off.x,a.y+off.y,y));
 model.quaternion.copy(p.mesh.getWorldQuaternion(_q)).multiply(new THREE.Quaternion().setFromAxisAngle(UP,Math.atan2(-a.ty,a.tx)));
 if(plan.type==='resaw')model.quaternion.multiply(new THREE.Quaternion().setFromAxisAngle(new V3(1,0,0),Math.PI/2));
 if(ud.kind==='hand')ud.inner.position.set(-ud.len*.45+op.anim,0,0);
 else if(ud.kind==='disc'){ud.pv.position.y=/table/.test(op.S.m.t)?-T/2-2.2:T/2+3.6-(T+.6)*Math.min(1,pr*4+.5);}
 else{ud.strip.position.y=Math.sin(performance.now()/(op.paused?1e9:28))*.4*(op.S.m.t==='band'?0:1);}}
function childPiece(p,poly,over={},off={x:0,y:0,z:0}){
 const q=Object.assign({id:nid++,board:p.board,poly,T:p.T,prof:p.prof?JSON.parse(JSON.stringify(p.prof)):null,par:p.id,smooth:p.smooth,grit:p.grit,gw:{},scratch:p.scratch,scratchFix:p.scratchFix,sanded:p.sanded,finish:p.finish?Object.assign({},p.finish,{wet:0}):null,cuts:p.cuts.slice(),asm:null,loc:p.loc,weather:p.weather,bin:false},over);
 if(!q.holes)q.holes=p.holes.filter(o=>inDist(poly,o.x,o.y)>=o.r+.02);if(!q.marks)q.marks=p.marks.filter(m=>markIn(poly,m));if(!q.burns)q.burns=p.burns.filter(b=>inDist(poly,b[0],b[1])>=0);q.nails=(p.nails||[]).filter(n=>inDist(poly,n.x,n.y)>=0);
 GEN[q.id]=p.id;makeMesh(q);q.mesh.position.copy(toWorld(p,q.c.x+off.x,q.c.y+off.z,off.y||0));q.mesh.quaternion.copy(p.mesh.getWorldQuaternion(_q));scene.add(q.mesh);pieces.push(q);return q;}
function removePiece(p){pieces.splice(pieces.indexOf(p),1);disposePiece(p);if(sel===p.mesh)sel=null;}
function completeCut(){const{p,plan,S}=op,fp=sawFront();const drift=op.drift;endSawVisuals();op=null;setBar(null);p.mesh.updateWorldMatrix(true,false);let msg='';
 if(plan.type==='line'){const L=plan.L,n={x:-L.D.y,y:L.D.x},off=S.pw?(Math.random()-.5)*.04*S.acc:drift,P={x:L.P.x+n.x*off,y:L.P.y+n.y*off},dev=L.target?Math.abs(off):null,k=S.kerf;
  const A=clipHalf(p.poly,P,n,k/2),Bp=clipHalf(p.poly,P,{x:-n.x,y:-n.y},k/2),out=[];
  for(const[poly,sg]of[[A,1],[Bp,-1]]){if(!poly||centroid(poly).area<.06)continue;const q=childPiece(p,poly,{marks:p.marks.filter(m=>m!==L.target&&markIn(poly,m)),cuts:p.cuts.concat(dev==null?[]:[dev])},{x:n.x*sg*.25,y:0,z:n.y*sg*.25});out.push(q);}
  logOp('cut',out.map(q=>q.id),'saw',S.id,`${L.kind==='rip'?'Rip':'Crosscut'} ${p.board.nm} (${fmtIn(pdims(p.poly).L)} × ${fmtIn(pdims(p.poly).W)})${L.kind==='rip'?` at ${fmtIn(L.P.y-pdims(p.poly).y0,32)} from the edge`:` at ${fmtIn(L.P.x-pdims(p.poly).x0,32)} from the end`}${Math.abs(Math.atan2(L.D.x,L.D.y)*180/Math.PI)%90>.4&&L.kind==='cross'?` at ${Math.abs(Math.round(Math.atan2(L.D.x,L.D.y)*1800/Math.PI)/10)}°`:''}${L.kind==='rip'&&opt.ripAngle?` on a ${opt.ripAngle}° taper`:''} → ${out.map(q=>`${fmtIn(pdims(q.poly).L)} × ${fmtIn(pdims(q.poly).W)}`).join(' and ')} (${S.n.toLowerCase()}, kerf ${fmtIn(k,64)})`,[p.id]);
  msg=out.length<2?'The offcut was thinner than the kerf — it turned to sawdust.':dev==null?'Cut through, freehand.':dev<.016?'Split the line — a perfect cut.':`Through — ${frac64(dev)} off your line.`;
  removePiece(p);out.forEach(q=>q.loc==='bench'&&settle(q.mesh,false));}
 else if(plan.type==='disc'){const m=plan.m,k=S.kerf,dev=Math.random()*.03*S.acc;
  const d=childPiece(p,circlePoly(m.cx,m.cy,m.r-k/2),{holes:p.holes.filter(o=>Math.hypot(o.x-m.cx,o.y-m.cy)+o.r<m.r-k/2-.02),marks:[],burns:p.burns.filter(b=>Math.hypot(b[0]-m.cx,b[1]-m.cy)<m.r-k/2),cuts:p.cuts.concat([dev])},{x:0,y:0,z:m.r*2+1.5});
  p.holes=p.holes.filter(o=>Math.hypot(o.x-m.cx,o.y-m.cy)>m.r+o.r+.02);p.holes.push({x:m.cx,y:m.cy,r:m.r+k/2,d:99,s:1});p.marks=p.marks.filter(x=>x!==m);p.burns=p.burns.filter(b=>Math.hypot(b[0]-m.cx,b[1]-m.cy)>m.r+k/2);p.cuts.push(dev);rebuild(p);
  if(d.loc==='bench')settle(d.mesh,false);msg=`Disc cut out — ${fmtIn(m.r*2-k)} across.`;logOp('cut',[d.id,p.id],'saw',S.id,`Cut a ${fmtIn(m.r*2-k)} disc on a compass line (${S.n.toLowerCase()}), leaving a ${fmtIn(m.r*2+k)} opening`,[p.id]);}
 else if(plan.type==='corner'){p.poly=plan.np;p.holes=p.holes.filter(o=>inDist(p.poly,o.x,o.y)>=o.r+.02);p.marks=p.marks.filter(m=>markIn(p.poly,m));p.burns=p.burns.filter(b=>inDist(p.poly,b[0],b[1])>=0);
  const c0=p.c;rebuild(p);const c1=p.c;p.mesh.position.copy(p.mesh.localToWorld(new V3(c1.x-c0.x,0,c1.y-c0.y)));msg=`Corner rounded to a ${fmtIn(opt.radius)} radius.`;logOp('shape',[p.id],'saw',S.id,`Rounded a corner of ${p.board.nm} to a ${fmtIn(opt.radius)} radius (${S.n.toLowerCase()})`);}
 else if(plan.type==='dowel'){const k=S.kerf,T1=plan.t-k/2,T2=p.T-plan.t-k/2,out=[];
  if(T1>.05)out.push(childPiece(p,p.poly.map(q=>q.slice()),{T:T1,marks:[],burns:[],holes:[]},{x:0,y:-(p.T-T1)/2,z:0}));if(T2>.05)out.push(childPiece(p,p.poly.map(q=>q.slice()),{T:T2,marks:[],burns:[],holes:[]},{x:0,y:(p.T-T2)/2+.4,z:0}));
  removePiece(p);out.forEach(q=>q.loc==='bench'&&settle(q.mesh,false));msg=`Dowel cut: ${out.map(q=>fmtIn(q.T)).join(' and ')}.`;logOp('cut',out.map(q=>q.id),'saw',S.id,`Cut a ${fmtIn(p.board.W)} dowel at ${fmtIn(plan.t)} → ${out.map(q=>fmtIn(q.T)).join(' + ')} (${S.n.toLowerCase()}, kerf ${fmtIn(k,64)})`,[p.id]);}
 else if(plan.type==='resaw'){const k=S.kerf,T2=(p.T-k)/2;if(T2<.1){msg='Too thin — it fell apart.';}else{
  const top=childPiece(p,p.poly.map(q=>q.slice()),{T:T2,burns:p.burns.filter(b=>b[2]>0),holes:p.holes.filter(o=>o.d>=p.T-.001||o.s>0).map(o=>Object.assign({},o,{d:o.d>=p.T-.001?99:Math.min(o.d,99)}))},{x:0,y:(T2+k)/2,z:0});
  const bot=childPiece(p,p.poly.map(q=>q.slice()),{T:T2,burns:p.burns.filter(b=>b[2]<0),holes:p.holes.filter(o=>o.d>=p.T-.001||o.s<0).map(o=>Object.assign({},o))},{x:0,y:-(T2+k)/2,z:pdims(p.poly).W+1});
  top.holes.forEach(o=>{if(o.d<99&&o.d>=T2-.001)o.d=99;});bot.holes.forEach(o=>{if(o.d<99&&o.d>=T2-.001)o.d=99;});rebuild(top);rebuild(bot);removePiece(p);
  [top,bot].forEach(q=>q.loc==='bench'&&settle(q.mesh,false));msg=`Resawn into two ${fmtIn(T2,32)} boards — a bookmatched pair.`;logOp('cut',[top.id,bot.id],'saw',S.id,`Resawed ${p.board.nm} (${fmtIn(p.T,32)} thick) into two ${fmtIn(T2,32)} boards (${S.n.toLowerCase()})`,[p.id]);}}
 dust(fp,40,(plan.type==='resaw'?pieces[pieces.length-1]:p).board.sp,1.4,.5);thump(90,.35);noise(.25,600,1,.25,'lowpass',.005);
 settleAll();outline();toast(msg);setHint(hintFor());refresh();save();}
function endSawVisuals(){if(!op)return;if(op.snd)op.snd.stop();if(op.kerf&&op.kerf.parent)op.kerf.parent.remove(op.kerf);scene.remove(op.model);disposeTree(op.model);}
function cancelSaw(){endSawVisuals();op=null;undoStack.pop();setBar(null);setHint(hintFor());}

/* ---------- drilling ---------- */
function drillProxy(r,D){const g=new THREE.Group(),inner=new THREE.Group();g.add(inner);const bit=new THREE.Mesh(new THREE.CylinderGeometry(r,r*.85,3,18),MM.steel);bit.position.y=1.5;inner.add(bit);
 const fl=new THREE.Mesh(new THREE.BoxGeometry(r*2.05,2.6,.05),MM.dsteel);fl.position.y=1.5;inner.add(fl);const ck=new THREE.Mesh(new THREE.CylinderGeometry(.55,.65,1.4,16),MM.black);ck.position.y=3.7;inner.add(ck);
 const col={egg:MM.red,brace:MM.chrome,cordless:MM.teal,corded:MM.blue,press:MM.machine}[D.id]||MM.orange;const body=new THREE.Mesh(new THREE.CylinderGeometry(1.1,1.2,4.6,20),col);body.position.y=6.7;inner.add(body);
 if(D.id!=='press'&&D.id!=='brace'){const hd=new THREE.Mesh(new THREE.BoxGeometry(1.4,1.8,5),MM.rubber);hd.position.set(0,7.4,-2.9);inner.add(hd);}
 inner.traverse(o=>{if(o.isMesh)o.castShadow=true;});return{g,inner,spin:[bit,fl,ck]};}
function startDrill(p,h){const D=curV('drill'),BT=BITS[cur.bit];
 if(Math.abs(h.face.normal.y)<.9)return toast('Drill into a face of the board. Turn it so a face points up.');
 if(BT.d>D.max+1e-6)return toast(`A ${BT.n} is too big for the ${D.n.toLowerCase()} (max ${fmtIn(D.max)}).`);
 const b=bcoord(p,h.point);let r=BT.d/2,depth=DEPTHS[opt.depth][1];if(BT.t==='holesaw'||BT.t==='plug')depth=99;if(BT.t==='csink'){depth=.2;r=.25;}if(BT.t==='pocket'){depth=.75;r=.1875;}if(BT.t==='plug')r=.25;
 const x=b.x+(Math.random()-.5)*2*D.wob,y=b.y+(Math.random()-.5)*2*D.wob;
 if(inDist(p.poly,x,y)<r+.06)return toast('Too close to the edge — the bit would blow out the side.');
 for(const o of p.holes)if(Math.hypot(o.x-x,o.y-y)<o.r+r+.06)return toast('That overlaps another hole.');
 const side=h.face.normal.y>0?1:-1,stopped=depth<p.T-.04,dd=stopped?depth:p.T;pushUndo();const model=drillProxy(r,D);model.g.position.set(x-p.c.x,side*p.T/2,y-p.c.y);if(side<0)model.g.rotation.x=Math.PI;p.mesh.add(model.g);
 op={kind:'drill',p,x,y,r,side,depth:stopped?depth:99,BT,D,prog:0,time:(.4+BT.d*dd*SP[p.board.sp].hard*1.5)/D.speed,model,snd:D.id==='egg'||D.id==='brace'?hiss(900):motor(D.id==='press'?160:210,.05)};setBar(0);setHint('Keep holding until the bit reaches depth.');}
function endDrill(ok){const{p,model,BT,D}=op;op.snd.stop();p.mesh.remove(model.g);disposeTree(model.g);setBar(null);
 if(ok){p.holes.push({x:op.x,y:op.y,r:op.r,d:op.depth,s:op.side});const pdm=pdims(p.poly);logOp('drill',[p.id],'drill',D.id,`Drilled a ${BT.n} hole${op.depth<99?`, ${fmtIn(op.depth)} deep`:', through'} in ${p.board.nm} at ${fmtIn(op.x-pdm.x0,32)} from the end, ${fmtIn(op.y-pdm.y0,32)} from the edge (${D.n.toLowerCase()})`,null,{bit:BT.n});let msg=`Drilled a ${BT.n} hole${op.depth<99?`, ${fmtIn(op.depth)} deep`:''}.`;
  if(BT.t==='holesaw'||BT.t==='plug'){const sr=BT.t==='plug'?.1875:op.r-.06;const s=childPiece(p,circlePoly(op.x,op.y,sr),{holes:[],marks:[],burns:[]},{x:0,y:0,z:op.r*2+1});if(s.loc==='bench')settle(s.mesh,false);msg+=BT.t==='plug'?' Popped out a plug.':' The slug is a perfect disc.';}
  if(op.depth>=99&&D.id!=='press'&&Math.random()<.25){p.smooth=Math.max(.2,p.smooth-.04);msg+=' Blew out the back a little — a backer board prevents that.';}
  rebuild(p);thump(160,.2);toast(msg);save();refresh();}
 else{undoStack.pop();toast('Released early. Hold until the bit reaches depth.');}op=null;setHint(hintFor());}

/* ---------- planing ---------- */
function nearestEdge(p,x,y){let bi=-1,bd=1e9;const N=p.poly.length;for(let i=0;i<N;i++){const a=p.poly[i],b=p.poly[(i+1)%N],dx=b[0]-a[0],dy=b[1]-a[1],L2=dx*dx+dy*dy;if(L2<.01)continue;const t=clamp(((x-a[0])*dx+(y-a[1])*dy)/L2,0,1),d=Math.hypot(x-a[0]-dx*t,y-a[1]-dy*t);if(d<bd){bd=d;bi=i;}}return bi;}
function planePass(p,P,face){const c0=p.c;p.T=Math.max(.2,p.T-P.depth);p.smooth=P.smooth;p.grit=Math.max(-1,GT.findIndex((g,i)=>GT[i+1]==null||GT[i+1]>P.smooth));p.scratch=false;p.sanded=true;p.weather=Math.max(0,(p.weather||0)-.75);p.finish=null;
 p.burns=p.burns.filter(b=>b[2]!==face);p.holes.forEach(o=>{if(o.d<99&&o.s===face)o.d=Math.max(.02,o.d-P.depth);if(o.d<99&&o.d>=p.T-.001)o.d=99;});rebuild(p);applyLook(p);settleAll();logOp('plane',[p.id],'plane',P.id,`Planed a face of ${p.board.nm} to ${fmtIn(p.T,64)} (${P.n.toLowerCase()})`,null,{merge:1});}
function planeEdge(p,ei,P){const N=p.poly.length,a=p.poly[ei],b=p.poly[(ei+1)%N],c=centroid(p.poly),dx=b[0]-a[0],dy=b[1]-a[1],len=Math.hypot(dx,dy);let nx=dy/len,ny=-dx/len;if(nx*((a[0]+b[0])/2-c.x)+ny*((a[1]+b[1])/2-c.y)<0){nx=-nx;ny=-ny;}
 const np=clipHalf(p.poly,{x:a[0]-nx*P.depth,y:a[1]-ny*P.depth},{x:-nx,y:-ny},0);if(!np||centroid(np).area<.5)return'Nothing left to plane there.';
 const endGrain=!SP[p.board.sp].ply&&Math.abs(dy)>Math.abs(dx);p.poly=np;if(endGrain&&!P.end){p.smooth=Math.max(.2,p.smooth-.05);}
 p.cuts=p.cuts.map(d=>d*.5);p.holes=p.holes.filter(o=>inDist(p.poly,o.x,o.y)>=o.r+.02);p.burns=p.burns.filter(q=>inDist(p.poly,q[0],q[1])>=0);
 const c0=p.c;rebuild(p);const c1=p.c;p.mesh.position.copy(p.mesh.localToWorld(new V3(c1.x-c0.x,0,c1.y-c0.y)));settleAll();
 logOp('plane',[p.id],'plane',P.id,`Jointed an edge of ${p.board.nm}, ${fmtIn(P.depth,64)} off (${P.n.toLowerCase()})`);
 return endGrain&&!P.end?'Tear-out on the end grain — the block plane handles end grain cleanly.':`Edge trued — ${fmtIn(P.depth,64)} off.`;}

/* ---------- sanding ---------- */
function gritOK(p,i){if(p.grit<0)return GRITS[i]<=60;return GRITS[i]<=GRITS[p.grit]*1.55;}
function sandWork(p,w,h){const S=curV('sand'),c=centroid(p.poly),need=c.area*.12+3;
 if(S.wool){const F=p.finish;if(!F||!(F.coats>0||F.top>0))return'Steel wool is for between finish coats.';F.satin=1;p.smooth=Math.min(.97,p.smooth+w/need*.05);applyLook(p);return'Knocked the gloss down to a soft satin.';}
 if(S.scraper){p.smooth+=(Math.max(p.smooth,.84)-p.smooth)*clamp(w/need*2,0,1);p.weather=Math.max(0,(p.weather||0)-w/need*.8);if(p.smooth>.83){p.scratch=false;p.grit=Math.max(p.grit,GT.findIndex(g=>g>=.8));}p.sanded=true;applyLook(p);return surfaceText(p);}
 const i=cur.grit;if(S.maxGrit&&GRITS[i]>S.maxGrit)return`The ${S.n.toLowerCase()} tops out at ${S.maxGrit} grit.`;if(S.edges)p.cuts=p.cuts.map(d=>d*(1-clamp(w/need*.25,0,.2)));(op&&op.sanded||(op&&(op.sanded=new Set()))).add(p.id+':'+GRITS[i]);
 p.gw[i]=(p.gw[i]||0)+w;p.sanded=true;const target=GT[i];p.smooth+=(target-p.smooth)*clamp(w/need*2.2,0,1);p.weather=Math.max(0,(p.weather||0)-w/need*.9);
 const F=p.finish;if(F&&(F.coats>0||F.top>0)){const wear=w/need*1.2;if(F.top>0)F.top=Math.max(0,F.top-wear);else F.coats=Math.max(0,F.coats-wear);if(F.coats<=0&&!(F.top>0))p.finish=null;}
 if(S.gouge&&Math.random()<w/need*.08&&!p.scratch){p.scratch=true;p.scratchFix=Math.min(GRITS.length-1,i+2);toast('The belt sander dug in and left a gouge. Work it out with finer grits.');}
 if(p.gw[i]>=need&&Math.abs(p.smooth-target)<.025){
  if(gritOK(p,i)||i<=p.grit){const was=p.grit;p.grit=i;if(p.scratch&&i>=p.scratchFix){p.scratch=false;toast('Scratches gone — a clean, even surface.');}else if(was!==i)toast(`${GRITS[i]} grit done on this piece.`);}
  else if(!p.scratch){p.scratch=true;p.scratchFix=i;const nx=GRITS.findIndex(g=>g>(p.grit<0?40:GRITS[p.grit]));toast(`Jumped to ${GRITS[i]} grit too soon — deep scratches remain. Go back to ${GRITS[Math.max(0,nx)]} and work up.`);}}
 applyLook(p);return surfaceText(p);}
function surfaceText(p){const lab=p.grit<0?'Rough-sawn':!p.sanded&&!SP[p.board.sp].ply?'Planed, mill marks':`Sanded to ${GRITS[p.grit]}`;return`${lab} · ${Math.round(p.smooth*100)}% smooth${p.scratch?' · scratches':''}${p.weather>.15?` · ${Math.round(p.weather*100)}% weathered`:''}`;}

/* ---------- burning ---------- */
function stampPts(kind,cx,cy,S){const out=[],add=(x,y)=>out.push([cx+x*S/2,cy+y*S/2]);const line=(a,b,n)=>{for(let i=0;i<=n;i++)add(lerp(a[0],b[0],i/n),lerp(a[1],b[1],i/n));};
 if(kind==='heart')for(let i=0;i<120;i++){const t=i/120*TAU;add(Math.pow(Math.sin(t),3),(13*Math.cos(t)-5*Math.cos(2*t)-2*Math.cos(3*t)-Math.cos(4*t))/16);}
 else if(kind==='star'){const P=[];for(let i=0;i<10;i++){const a=i/10*TAU-Math.PI/2,r=i%2?.42:1;P.push([Math.cos(a)*r,Math.sin(a)*r]);}for(let i=0;i<10;i++)line(P[i],P[(i+1)%10],10);}
 else if(kind==='leaf'){for(let i=0;i<100;i++){const t=i/100*TAU;add(Math.cos(t)*.95,Math.sin(t)*.42*Math.abs(Math.cos(t/2)));}line([-1,0],[1,0],24);for(let k=-2;k<=2;k++)if(k){line([k*.3,0],[k*.3+.25,.28],5);line([k*.3,0],[k*.3+.25,-.28],5);}}
 else{for(let i=0;i<90;i++){const t=i/90*TAU;add(Math.cos(t),Math.sin(t));}line([-.55,-.35],[-.28,.4],8);line([-.28,.4],[0,-.1],8);line([0,-.1],[.28,.4],8);line([.28,.4],[.55,-.35],8);}
 return out;}
function burnAt(p,b,side,first){const T=curV('burn');if(T.stamp){if(!first)return;const pts=stampPts(T.stamp,b.x,b.y,opt.stampS);for(const[x,y]of pts)if(inDist(p.poly,x,y)>.05)p.burns.push([x,y,side,T.r,T.dark]);drawBurns(p);noise(.6,2400,.5,.2,'highpass',.02);return;}
 const last=op.last;if(last&&Math.hypot(b.x-last.x,b.y-last.y)<.04)return;const steps=last?Math.min(40,Math.ceil(Math.hypot(b.x-last.x,b.y-last.y)/.04)):1;
 for(let i=1;i<=steps;i++){const x=last?lerp(last.x,b.x,i/steps):b.x,y=last?lerp(last.y,b.y,i/steps):b.y;if(inDist(p.poly,x,y)<.03)continue;let r=T.r;if(T.id==='calli'&&last){const a=Math.atan2(b.y-last.y,b.x-last.x);r=T.r*(.35+.65*Math.abs(Math.sin(a-.6)));}p.burns.push([x,y,side,r,T.dark*(.85+Math.random()*.15)]);}
 if(p.burns.length>6000)p.burns.splice(0,p.burns.length-6000);op.last={x:b.x,y:b.y};op.dirty=true;}

/* ---------- joining ---------- */
function contact(o1,o2,gap){let best=null;for(const a of objPieces(o1))for(const b of objPieces(o2)){const A=new THREE.Box3().copy(a.mesh.geometry.boundingBox).applyMatrix4(a.mesh.matrixWorld),B=new THREE.Box3().copy(b.mesh.geometry.boundingBox).applyMatrix4(b.mesh.matrixWorld);
 const ov=[Math.min(A.max.x,B.max.x)-Math.max(A.min.x,B.min.x),Math.min(A.max.y,B.max.y)-Math.max(A.min.y,B.min.y),Math.min(A.max.z,B.max.z)-Math.max(A.min.z,B.min.z)];
 if(ov.some(v=>v<-gap))continue;const ax=ov.indexOf(Math.min(...ov)),o=ov.filter((_,i)=>i!==ax);if(o.some(v=>v<.2))continue;const area=o[0]*o[1];if(!best||area>best.area)best={a,b,ax,area,A,B};}return best;}
function grainEnd(p,ax){if(SP[p.board.sp].ply||SP[p.board.sp].core)return false;const g=new V3(1,0,0).applyQuaternion(p.mesh.getWorldQuaternion(_q));return Math.abs(g.getComponent(ax))>.7;}
function newAsm(loc='bench'){const g=new THREE.Group();scene.add(g);const A={id:nid++,g,joints:[],nails:[],salv:0,kind:'',loc};g.userData.asm=A;asms.push(A);return A;}
function drawHeads(A){for(const c of A.g.children.filter(c=>c.userData.hd)){A.g.remove(c);disposeTree(c);}
 for(const j of A.joints)for(const h of j.heads||[]){const[x,y,z,ax,r,kind]=h;let m;
  if(kind==='bracket'){m=new THREE.Group();const a=new THREE.Mesh(new THREE.BoxGeometry(2.4,.1,.9),MM.dsteel);a.position.x=1.2;m.add(a);const b=new THREE.Mesh(new THREE.BoxGeometry(.1,2.4,.9),MM.dsteel);b.position.y=1.2;m.add(b);}
  else if(kind==='plate'){m=new THREE.Mesh(new THREE.BoxGeometry(ax===0?.08:3,ax===1?.08:3,ax===2?.08:1),MM.dsteel);}
  else if(kind==='staple'){m=new THREE.Mesh(new THREE.BoxGeometry(ax===0?.04:.25,ax===1?.04:.04,ax===2?.04:.25),MK.nail);}
  else{m=new THREE.Mesh(new THREE.CylinderGeometry(r,r,kind==='bolt'?.2:.03,kind==='dowel'?18:kind==='bolt'?6:10),kind==='dowel'?MK.dowelEnd:kind==='screw'?MM.brass:kind==='bolt'||kind==='cam'?MM.dsteel:MK.nail);if(ax===0)m.rotation.z=Math.PI/2;else if(ax===2)m.rotation.x=Math.PI/2;}
  m.position.set(x,y,z);m.userData.hd=1;m.traverse(o=>{o.raycast=()=>{};});A.g.add(m);}}
function glueClick(p){const o=topOf(p),J=curV('join');
 if(isCuring(o))return toast('That glue-up is still clamped. Give it a moment.');
 if(!glueFirst){glueFirst=o;outline();setHint('Now click the part it joins to.');return;}
 if(glueFirst===o){glueFirst=null;outline();setHint(hintFor());return;}
 const r=contact(glueFirst,o,J.gap||.1);
 if(!r){glueFirst=null;outline();setHint(hintFor());return toast(J.gap?'Even epoxy can’t bridge that gap. Butt the parts together first.':'Those parts aren’t touching. Butt them together with the Hand tool first — edges snap flush.');}
 const eA=grainEnd(r.a,r.ax),eB=grainEnd(r.b,r.ax);
 if(J.corner&&!(eA||eB)){glueFirst=null;outline();return toast(`${J.n} join board ends at a corner. Stand one board against the end of the other.`);}
 let CL=null,clampF=1;if(J.clamp){CL=curV('clamp');const bxA=new THREE.Box3().copy(r.A).union(r.B),span=bxA.max.getComponent(r.ax)-bxA.min.getComponent(r.ax);
  if(span>CL.span+.01&&!CL.frame){glueFirst=null;outline();return toast(`That glue-up is ${fmtIn(span)} across — the ${CL.n.toLowerCase()} only opens ${fmtIn(CL.span)}. Pick a longer clamp (Clamp tool).`);}clampF=CL.pr;}
 pushUndo();let base=eA&&eB?J.end*.6:eA||eB?J.end:J.long;const aF=clamp(r.area/6,.3,1);
 if(J.joinery){const cs=r.a.cuts.concat(r.b.cuts),acc=cs.length?cs.reduce((s,d)=>s+clamp(1-d/.125,0,1),0)/cs.length:.75;base*=.7+.3*acc;}
 let s=(J.head||J.dowel||J.joinery||J.bracket||J.id==='pocket')?base*(.85+.15*aF):base*(.55+.45*aF);s*=clampF;if(J.joinery)s*=curV('chisel').fit;s=Math.round(clamp(s,0,1)*100)/100;
 const o1=glueFirst;let A=o1.userData.asm,B=o.userData.asm;
 if(!A){A=newAsm();A.g.attach(o1);o1.userData.p.asm=A;}
 if(B&&B!==A){for(const q of pieces.filter(q=>q.asm===B)){A.g.attach(q.mesh);q.asm=A;}for(const j of B.joints){j.heads=(j.heads||[]).map(h=>{_v.set(h[0],h[1],h[2]);B.g.localToWorld(_v);A.g.worldToLocal(_v);return[_v.x,_v.y,_v.z].concat(h.slice(3));});A.joints.push(j);}
  for(const n of B.nails){_v.set(...n.pt);B.g.localToWorld(_v);A.g.worldToLocal(_v);A.nails.push({pt:[_v.x,_v.y,_v.z],a:n.a,b:n.b});}scene.remove(B.g);asms.splice(asms.indexOf(B),1);}
 else if(!B){A.g.attach(o);o.userData.p.asm=A;}
 const ax=r.ax,R=new THREE.Box3(new V3(Math.max(r.A.min.x,r.B.min.x),Math.max(r.A.min.y,r.B.min.y),Math.max(r.A.min.z,r.B.min.z)),new V3(Math.min(r.A.max.x,r.B.max.x),Math.min(r.A.max.y,r.B.max.y),Math.min(r.A.max.z,r.B.max.z)));
 const ext=(bx)=>bx.max.getComponent(ax)-bx.min.getComponent(ax),thin=ext(r.A)<=ext(r.B)?{p:r.a,b:r.A,o:r.b}:{p:r.b,b:r.B,o:r.a};
 const rc=(R.min.getComponent(ax)+R.max.getComponent(ax))/2,face=(thin.b.min.getComponent(ax)+thin.b.max.getComponent(ax))/2<rc?thin.b.min.getComponent(ax)-.015:thin.b.max.getComponent(ax)+.015;
 const others=[0,1,2].filter(i=>i!==ax),ovs=others.map(i=>R.max.getComponent(i)-R.min.getComponent(i)),u=ovs[0]>=ovs[1]?others[0]:others[1],v=u===others[0]?others[1]:others[0];
 const heads=[],nails=[];const kind=J.dowel?'dowel':J.bracket?'bracket':J.head?(J.kind||(J.m.t==='screw'?'screw':'nail')):null;
 if(kind||J.id==='pocket'){const ou=R.max.getComponent(u)-R.min.getComponent(u),n=kind==='bracket'?1:clamp(Math.round(ou/3),2,6);for(let k=0;k<n;k++){const P=new V3();P.setComponent(u,R.min.getComponent(u)+(k+.5)*ou/n);P.setComponent(v,(R.min.getComponent(v)+R.max.getComponent(v))/2);
   const N=P.clone();N.setComponent(ax,rc);A.g.worldToLocal(N);nails.push({pt:[N.x,N.y,N.z],a:thin.p.id,b:thin.o.id});
   if(kind&&kind!=='bracket'){P.setComponent(ax,face);A.g.worldToLocal(P);heads.push([P.x,P.y,P.z,ax,kind==='dowel'?.19:J.head,kind]);}
   else if(kind==='bracket'){P.setComponent(ax,rc);A.g.worldToLocal(P);heads.push([P.x,P.y,P.z,ax,.5,'bracket']);}}}
 const thinT=Math.min(thin.p.T,thin.p.board.dowel?thin.p.board.W:thin.p.T),hwn=Math.max(heads.length,nails.length);
 const hw=kind==='screw'||J.id==='pocket'?{n:hwn,item:J.id==='pocket'?'1 1/4″ pocket screws':`#8 × ${fmtIn(screwLen(thinT))} ${J.id==='deck'?'deck':J.id==='trim'?'trim-head':'wood'} screws`}:kind==='nail'?{n:hwn,item:`${J.id==='brad'?'18-ga brads':J.id==='fnail'?'15-ga finish nails':J.id==='ring'?'ring-shank nails':J.id==='cut'?'cut nails':'common nails'}, ${fmtIn(nailLen(thinT))}`}:kind==='staple'?{n:hwn,item:`1/4″-crown staples, ${fmtIn(nailLen(thinT))}`}:kind==='bolt'?{n:hwn,item:J.id==='lag'?`1/4″ × ${fmtIn(screwLen(thinT)+.5)} lag screws + washers`:J.id==='carriage'?`1/4″ × ${fmtIn(thinT*2+1)} carriage bolts, washers, nuts`:'1/4-20 threaded inserts + bolts'}:kind==='dowel'?{n:hwn,item:'3/8″ × 1 1/2″ fluted dowel pins'}:kind==='bracket'?{n:hwn,item:'1 1/2″ steel corner brackets + #6 × 5/8″ screws'}:kind==='plate'?{n:hwn,item:'3″ mending plates + #6 × 5/8″ screws'}:kind==='cam'?{n:hwn,item:'15 mm cam locks + dowels'}:null;
 A.joints.push({s,m:J.id,a:r.a.id,b:r.b.id,end:eA||eB,out:!!J.out,heads,hw,clamp:CL?CL.id:null,chisel:J.joinery?curV('chisel').id:null});
 logOp('join',[r.a.id,r.b.id],'join',J.id,`Joined ${r.a.board.nm} to ${r.b.board.nm} with ${J.n.toLowerCase()}${hw?` (${hw.n} × ${hw.item})`:''}${CL?`, clamped with ${CL.n.toLowerCase()}`:''}${J.joinery?`, fitted with a ${curV('chisel').n.toLowerCase()}`:''} — ${what0(eA,eB)}, ${Math.round(s*100)}% strength`,null,{clamp:CL&&CL.id});A.nails.push(...nails);drawHeads(A);glueFirst=null;
 const objs=[];if(J.clamp){const bx=boxOf(A.g),sz=bx.getSize(new V3()),ctr=bx.getCenter(new V3()),len=sz.getComponent(ax)+2.2;
  for(const k of[-1,1]){const c=makeBarClamp(len);if(ax===0)c.position.set(ctr.x,bx.max.y-.3,ctr.z+k*sz.z*.28);else if(ax===2){c.rotation.y=Math.PI/2;c.position.set(ctr.x+k*sz.x*.28,bx.max.y-.3,ctr.z);}else{c.rotation.z=Math.PI/2;c.position.set(bx.min.x+.3,ctr.y,ctr.z+k*sz.z*.28);}scene.add(c);objs.push(c);}
  noise(.08,4000,2,.15);setTimeout(()=>noise(.08,3600,2,.15),180);}
 else if(kind==='nail')[0,220,440].forEach(t=>setTimeout(()=>{thump(220,.35);noise(.05,900,2,.4,'bandpass',.002);},t));
 else if(kind==='screw'||J.id==='pocket'){const m=motor(260,.05);setTimeout(()=>m.stop(),900);}
 else if(J.joinery)[0,300,600,900].forEach(t=>setTimeout(()=>{thump(260,.2);noise(.08,2600,1,.15);},t));
 cures.push({A,t:J.cure,T:J.cure,objs,label:J.joinery?'Fitting the joint…':J.clamp?'Glue setting under clamps…':'Fastening…'});
 const what=what0(eA,eB);toast(`${J.n}: ${what}. Strength ${Math.round(s*100)}%.`);setSel(A.g);setHint(hintFor());refresh();save();}
function what0(eA,eB){return eA&&eB?'end grain to end grain':eA||eB?'into end grain':'long grain to long grain';}
function makeBarClamp(len){const g=new THREE.Group();const bar=new THREE.Mesh(new THREE.BoxGeometry(len,.35,.9),MM.dark||MM.black);bar.position.y=1.6;g.add(bar);
 const jm=({pipe:MM.red,parallel:MM.yellow,quick:MM.blue,f12:MM.red,c6:MM.red,spring:MM.orange,handscrew:MM.beech,band:MM.red})[curV('clamp').id]||MM.orange;for(const s of[-1,1]){const j=new THREE.Mesh(new THREE.BoxGeometry(1,2.6,1.4),jm);j.position.set(s*(len/2-.5),.5,0);g.add(j);}const scr=new THREE.Mesh(new THREE.CylinderGeometry(.18,.18,3,10),MM.steel);scr.rotation.z=Math.PI/2;scr.position.set(len/2+1.2,.2,0);g.add(scr);
 g.traverse(o=>{if(o.isMesh)o.castShadow=true;});return g;}

/* ---------- finishing ---------- */
function applyFinish(p){const o=topOf(p),ps=objPieces(o),Fv=curV('finish'),id=Fv.id,F=FINISH[id];if(!ps.length)return;
 if(ps.some(q=>q.finish&&q.finish.wet>0))return toast('The last coat is still wet. Let it dry first.');let msg='';pushUndo();
 for(const q of ps){const f=q.finish;
  if(F.top){if(!f||(f.coats<=0&&!(f.top>0)))q.finish={type:id,coats:1,top:0,wet:1};else if(f.type===id){f.coats=Math.min(6,Math.round(f.coats)+1);f.wet=1;}else{if(f.top>0&&f.topType&&f.topType!==id){f.top=0;}f.top=Math.min(4,Math.round(f.top||0)+1);f.topType=id;f.wet=1;f.satin=0;}}
  else if(!f||f.coats<=0)q.finish={type:id,coats:1,top:f?f.top||0:0,topType:f&&f.topType,wet:1};
  else if(f.type===id){if(f.top>0){msg='The topcoat seals the wood — that won’t soak in. Sand it back first.';continue;}f.coats=Math.min(5,Math.round(f.coats)+1);f.wet=1;}
  else if(FINISH[f.type].paint&&!F.paint){msg='That can’t soak through paint. Sand back to bare wood first.';continue;}
  else q.finish={type:id,coats:1,top:f.top||0,topType:f.topType,wet:1};
  if(q.smooth<.55&&!F.paint)msg='Blotchy — finish soaks unevenly into rough wood. Sand to 120+ first.';if(q.weather>.4&&!F.paint)msg='Weathered grey shows through. Sand or plane to fresh wood for an even color.';
  applyLook(q);wetSet.add(q);}
 noise(.5,800,.6,.12,'lowpass',.08);if(!msg||!/won’t|can’t/.test(msg))logOp('finish',ps.map(q=>q.id),'finish',id,`Applied a coat of ${F.n.toLowerCase()}`,null,{fin:id});const f0=ps[0].finish;toast(msg||`${F.n}: ${f0?(F.top&&f0.type!==id?`topcoat ${Math.round(f0.top)}`:`coat ${Math.round(f0.coats)}`):''} brushed on.`);refresh();save();}

/* ---------- prying ---------- */
function addNailHole(q,w,keep){if(!q)return;const b=bcoord(q,w);if(inDist(q.poly,b.x,b.y)<.12)return;if(q.holes.some(o=>Math.hypot(o.x-b.x,o.y-b.y)<o.r+.1))return;q.holes.push({x:b.x,y:b.y,r:.065,d:99,s:1});if(keep)q.nails.push({x:b.x,y:b.y,s:b.h>=0?1:-1,a:Math.random()*TAU});}
function pryOff(p,where){const A=p.asm;if(!A)return false;const P=curV('pry');
 const mine=A.nails.filter(n=>n.a===p.id||n.b===p.id),jts=A.joints.filter(j=>j.a===p.id||j.b===p.id);
 const glued=jts.some(j=>{const J=JOINS.find(x=>x.id===j.m)||{};return!J.rev&&!['common','deck','bracket'].includes(j.m);});
 if(P.soft&&(glued||mine.length>2)){toast('The mallet just bounces off — nails or glue are holding it. Use a pry bar.');return false;}
 A.nails=A.nails.filter(n=>!mine.includes(n));A.joints=A.joints.filter(j=>!jts.includes(j));
 const touched=new Set();for(const n of mine){const w=new V3(...n.pt);A.g.localToWorld(w);const oth=pieces.find(q=>q.id===(n.a===p.id?n.b:n.a));const keep=Math.random()<.3;addNailHole(p,w,false);addNailHole(oth,w,keep);if(oth)touched.add(oth);}
 touched.forEach(q=>rebuild(q));
 scene.attach(p.mesh);p.asm=null;
 const dmg=P.dmg*(mine.length>3?1.3:1)*(glued?1.8:1);let msg='';
 if(where==='world'){const ax=new V3(1,0,0).applyQuaternion(p.mesh.quaternion);const yaw=Math.atan2(-ax.z,ax.x);p.mesh.quaternion.setFromEuler(new THREE.Euler(0,yaw,0));const fw=new V3(PL.x-p.mesh.position.x,0,PL.z-p.mesh.position.z).normalize();p.mesh.position.addScaledVector(fw,10);p.mesh.position.y=p.T/2;p.loc='world';}
 else{p.loc='bench';}
 rebuild(p);
 if(Math.random()<dmg){const d=pdims(p.poly);if(d.L>8&&Math.random()<.5){const x=d.x0+d.L*(.3+Math.random()*.4),n={x:-1,y:0},a=clipHalf(p.poly,{x,y:0},n,0),b=clipHalf(p.poly,{x,y:0},{x:1,y:0},0);
   if(a&&b){const q1=childPiece(p,a,{},{x:-.6,y:0,z:0}),q2=childPiece(p,b,{},{x:.6,y:0,z:0});[q1,q2].forEach(q=>{q.smooth=Math.min(q.smooth,.35);});removePiece(p);msg='Crack! It split in two.';}}
  else{p.smooth=Math.min(p.smooth,.3);p.scratch=true;p.scratchFix=4;applyLook(p);msg=glued?'The glue held — it tore some wood fibers coming off.':'Dented it a bit prying it off.';}}
 const rest=pieces.filter(q=>q.asm===A);
 if(A.salv){if(rest.length<=1){rest.forEach(q=>{scene.attach(q.mesh);q.asm=null;q.loc='world';});scene.remove(A.g);asms.splice(asms.indexOf(A),1);}}
 else regroup(A);
 logOp('pry',[p.id],'pry',P.id,`Pried ${p.board.nm} free${mine.length?`, pulling ${mine.length} nail${mine.length>1?'s':''}`:''} (${P.n.toLowerCase()})`);creak();thump(90,.3);salvColliders();if(where==='bench')settleAll();toast(msg||(mine.length?`Pried off with ${mine.length} nail hole${mine.length>1?'s':''} to show for it.`:'Knocked free.'));refresh();save();return true;}
function regroup(A){const rest=pieces.filter(q=>q.asm===A);if(rest.length<=1){rest.forEach(q=>{scene.attach(q.mesh);q.asm=null;});if(A.g.parent)scene.remove(A.g);asms.splice(asms.indexOf(A),1);return;}
 const adj=new Map(rest.map(q=>[q.id,[]]));A.joints.forEach(j=>{if(adj.has(j.a)&&adj.has(j.b)){adj.get(j.a).push(j.b);adj.get(j.b).push(j.a);}});
 const seen=new Set(),comps=[];for(const q of rest){if(seen.has(q.id))continue;const c=[],st=[q.id];seen.add(q.id);while(st.length){const i=st.pop();c.push(i);for(const k of adj.get(i))if(!seen.has(k)){seen.add(k);st.push(k);}}comps.push(c);}
 for(const c of comps.slice(1)){if(c.length===1){const q=rest.find(x=>x.id===c[0]);scene.attach(q.mesh);q.asm=null;continue;}const NA=newAsm(A.loc);
  for(const id of c){const q=rest.find(x=>x.id===id);NA.g.attach(q.mesh);q.asm=NA;}
  const mv=j=>c.includes(j.a)||c.includes(j.b);NA.joints=A.joints.filter(mv).map(j=>Object.assign({},j,{heads:(j.heads||[]).map(h=>{_v.set(h[0],h[1],h[2]);A.g.localToWorld(_v);return[_v.x,_v.y,_v.z].concat(h.slice(3));})}));A.joints=A.joints.filter(j=>!mv(j));
  NA.nails=A.nails.filter(mv).map(n=>{_v.set(...n.pt);A.g.localToWorld(_v);return{pt:[_v.x,_v.y,_v.z],a:n.a,b:n.b};});A.nails=A.nails.filter(n=>!mv(n));drawHeads(NA);}
 const left=pieces.filter(q=>q.asm===A);if(left.length<=1){left.forEach(q=>{scene.attach(q.mesh);q.asm=null;});scene.remove(A.g);asms.splice(asms.indexOf(A),1);}else drawHeads(A);}
function pullNail(p,b){const i=(p.nails||[]).findIndex(n=>Math.hypot(n.x-b.x,n.y-b.y)<.6);if(i<0)return false;pushUndo();p.nails.splice(i,1);drawNails(p);creak();toast('Nail pulled.');save();return true;}

/* ---------- arranging ---------- */
function turn(axis,deg){if(!sel)return toast('Select a piece on the bench first.');if(isCuring(sel))return toast('Still clamped — wait for the glue.');
 pushUndo();const b=boxOf(sel),c=b.getCenter(new V3()),ax=new V3(...axis),a=deg*Math.PI/180;sel.position.sub(c).applyAxisAngle(ax,a).add(c);sel.rotateOnWorldAxis(ax,a);settle(sel,false);settleAll();outline();save();}
function scrapSel(){if(!sel)return toast('Select something to toss.');pushUndo();const o=sel;sel=null;setLoc(o,'world');objPieces(o).forEach(p=>p.bin=true);const B=SHOP.bin,b=boxOf(o);
 o.position.x+=B.x-(b.min.x+b.max.x)/2;o.position.z+=B.z-(b.min.z+b.max.z)/2;o.position.y+=24-b.min.y;settleAll();outline();refresh();save();toast('Into the scrap bin.');}

/* ---------- appraisal & plans ---------- */
function score(ps,A){const cuts=ps.flatMap(p=>p.cuts),acc=cuts.length?cuts.reduce((s,d)=>s+clamp(1-d/.125,0,1),0)/cuts.length:null;
 const sand=ps.reduce((s,p)=>s+clamp((p.smooth-.45)/.45,0,1)*(p.scratch?.6:1)*(1-.5*(p.weather||0)),0)/ps.length;
 const fp=ps.filter(fin);const fn=fp.length===ps.length?clamp(.45+.12*Math.min(3,ps.reduce((s,p)=>s+Math.max(p.finish.coats,p.finish.top||0),0)/ps.length)+.3*clamp((sand-.3)/.7,0,1),0,1):fp.length/ps.length*.3;
 const jt=A&&A.joints.length?A.joints.reduce((s,j)=>s+j.s,0)/A.joints.length:null;
 const parts=[[acc,30],[sand,30],[fn,20],[jt,20]].filter(x=>x[0]!=null),Wt=parts.reduce((s,x)=>s+x[1],0),total=Math.round(parts.reduce((s,x)=>s+x[0]*x[1],0)/Wt*100);
 return{total,grade:total<40?'Rough draft':total<60?'Serviceable':total<75?'Craft-fair ready':total<90?'Gift-worthy':'Heirloom',acc,sand,fn,jt};}
const fin=p=>!!p.finish&&(p.finish.coats>0||p.finish.top>0);
const spOK=(p,s)=>Array.isArray(s)?s.includes(p.board.sp):s==='food'?!!SP[p.board.sp].food:s==='out'?!!SP[p.board.sp].out:s==='hard'?['hard','exotic'].includes(SP[p.board.sp].cat):true;
const spLab=s=>Array.isArray(s)?s.map(x=>SP[x].n.split(' ').pop()).filter((v,i,a)=>a.indexOf(v)===i).join(' or '):s==='food'?'Food-safe hardwood':s==='out'?'Rot-resistant wood':s==='hard'?'Hardwood only':'';
const finOK=(p,f)=>{if(!fin(p))return false;const F=p.finish,D=FINISH[F.type],TP=F.top>0&&FINISH[F.topType];if(f==='food')return!!D.food&&!(TP&&!TP.food);if(f==='out')return!!(D.out||(TP&&TP.out));if(f==='paint')return!!D.paint;return true;};
const finLab=f=>f==='food'?'Food-safe finish':f==='out'?'Outdoor-rated finish':f==='paint'?'Painted':'Finished';
const pGrit=p=>p.grit>=0&&!p.scratch&&(p.sanded||SP[p.board.sp].ply)?GRITS[p.grit]:0;
const holeMatch=(o,T,h)=>o.r*2>=h[0]-.02&&o.r*2<=h[1]+.02&&(h[3]!=='stopped'||o.d<T-.001);
function checksFor(pl,it,loose){
 if(pl.set){const R=pl.set,shape=p=>{const d=pdims(p.poly);if(R.sq)return d.L>=R.sq[0]&&d.L<=R.sq[1]&&d.W>=R.sq[0]&&d.W<=R.sq[1]&&Math.abs(d.L-d.W)<=.35&&p.poly.length<=8;if(R.disc){const dd=roundness(p.poly);return dd>=R.disc[0]&&dd<=R.disc[1];}if(R.cube)return[d.L,d.W,p.T].every(v=>v>=R.cube[0]&&v<=R.cube[1]);return true;};
  const S=loose.filter(shape),out=[[`${R.count} ${R.sq?'squares':R.disc?'discs':'cubes'}, ${fmtIn((R.sq||R.disc||R.cube)[0])}–${fmtIn((R.sq||R.disc||R.cube)[1])}`,S.length>=R.count]];
  if(R.holes)out.push([`Each with a ${fmtIn(R.holes[0])}${R.holes[3]?' stopped':''} hole`,S.filter(p=>p.holes.filter(o=>holeMatch(o,p.T,R.holes)).length>=R.holes[2]).length>=R.count]);
  if(R.grit)out.push([`Sanded to ${R.grit}+, no scratches`,S.filter(p=>pGrit(p)>=R.grit).length>=R.count]);
  if(R.fin)out.push([finLab(R.fin),S.filter(p=>finOK(p,R.fin)).length>=R.count]);return out;}
 const r=pl.r,ps=it?it.ps:[],A=it&&it.A,out=[];
 if(r.one)out.push(['One solid piece',!!it&&!A]);
 if(r.parts)out.push([`${r.parts} or more parts joined`,!!A&&ps.length>=r.parts]);
 if(r.size)out.push([`At least ${r.size.map(v=>fmtIn(v)).join(' × ')}`,!!it&&r.size.every((v,i)=>it.dims[i]>=v-.02)]);
 if(r.maxSize)out.push([`No bigger than ${r.maxSize.map(v=>fmtIn(v)).join(' × ')}`,!!it&&r.maxSize.every((v,i)=>it.dims[i]<=v+.02)]);
 if(r.tall)out.push([`Stands ${fmtIn(r.tall)} tall or more`,!!it&&it.h>=r.tall-.02]);
 if(r.minT)out.push([`${fmtIn(r.minT)} thick or more`,ps.some(p=>p.T>=r.minT)]);
 if(r.sp)out.push([spLab(r.sp),ps.length>0&&ps.every(p=>spOK(p,r.sp))]);
 if(r.holes){const h=r.holes;out.push([`${h[2]} hole${h[2]>1?'s':''}, ${fmtIn(h[0])}${h[1]>h[0]?'–'+fmtIn(h[1]):''}${h[3]?' stopped':''}`,ps.reduce((s,p)=>s+p.holes.filter(o=>holeMatch(o,p.T,h)).length,0)>=h[2]]);}
 if(r.disc)out.push([`Round, ${fmtIn(r.disc[0])}–${fmtIn(r.disc[1])} across`,ps.some(p=>{const d=roundness(p.poly);return d>=r.disc[0]&&d<=r.disc[1];})]);
 if(r.rounded)out.push([`${r.rounded} rounded corners`,ps.reduce((s,p)=>s+arcCount(p.poly),0)>=r.rounded]);
 if(r.miters)out.push([`${r.miters} parts mitered 45° at both ends`,ps.filter(p=>miterCount(p.poly)>=2).length>=r.miters]);
 if(r.joins)out.push([`Joined with ${r.joins.map(j=>JOINS.find(J=>J.id===j).n.toLowerCase()).join(' or ')}`,!!A&&A.joints.some(j=>r.joins.includes(j.m))]);
 if(r.strong)out.push([`Every joint ${Math.round(r.strong*100)}%+ strong`,!!A&&A.joints.length>0&&A.joints.every(j=>j.s>=r.strong)]);
 if(r.outdoor)out.push(['Weatherproof joints',!!A&&A.joints.length>0&&A.joints.every(j=>j.out)]);
 if(r.salv)out.push(['Made from salvaged wood',ps.length>0&&ps.every(p=>p.board.salv)]);
 if(r.burn)out.push(['A burned design',ps.reduce((s,p)=>s+p.burns.length,0)>=r.burn]);
 if(r.grit)out.push([`Sanded to ${r.grit}+, no scratches`,ps.length>0&&ps.every(p=>pGrit(p)>=r.grit)]);
 if(r.fin)out.push([finLab(r.fin),ps.length>0&&ps.every(p=>finOK(p,r.fin))]);
 return out;}
function itemInfo(o){const ps=objPieces(o),b=boxOf(o),s=b.getSize(new V3());return{o,ps,A:o.userData.asm||null,dims:[s.x,s.y,s.z].sort((a,b)=>b-a),h:s.y};}
function evalPlans(){const its=tops().map(itemInfo),loose=pieces.filter(p=>!p.asm&&p.loc==='bench');
 return PLANS.map((pl,i)=>{if(pl.set){const c=checksFor(pl,null,loose);return{pl,i,c,it:null};}let best=null;for(const it of its){const c=checksFor(pl,it,loose),n=c.filter(x=>x[1]).length;if(!best||n>best.n)best={c,n,it};}
  return{pl,i,c:best?best.c:checksFor(pl,null,loose),it:best&&best.n?best.it:null};});}
function checkPlans(){for(const{pl,i,c,it}of evalPlans()){if(c.length&&c.every(x=>x[1])&&!done.has(i)){done.add(i);const sc=it?score(it.ps,it.A):score(pieces.filter(p=>!p.asm&&p.loc==='bench'),null);toast(`Plan built: ${pl.n}! Craftsmanship ${sc.total} — ${sc.grade}.`,5600);thump(330,.15);setTimeout(()=>thump(440,.15),140);}}}

/* ---------- UI ---------- */
const BLANK='data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEAAAAALAAAAAABAAEAAAIBRAA7';
const thKey=(c,i)=>`${c}:${i}`,thBuild=(c,i)=>()=>modelFor(c,VAR[c][i]);
function thImg(c,i){const k=thKey(c,i);return`<img data-th="${k}" src="${thumbURL(k,thBuild(c,i))||BLANK}" alt="">`;}
function bitImg(i){const k='bit:'+i;return`<img data-th="${k}" src="${thumbURL(k,()=>modelFor('bit',BITS[i]))||BLANK}" alt="">`;}
function onThumb(k){const u=TH.cache.get(k);if(u)$$(`img[data-th="${k}"]`).forEach(i=>i.src=u);}
function renderHotbar(){$('#hotbar').innerHTML=CATS.map(([k,n],i)=>`<button data-cat="${k}" aria-pressed="${cat===k}" title="${n}${i<10?` (${(i+1)%10})`:''}">${thImg(k,cur[k])}<span>${n}</span>${i<10?`<kbd>${(i+1)%10}</kbd>`:''}</button>`).join('');}
function renderInHand(){const v=curV(cat);$('#ihName').textContent=v.n;$('#ihCat').textContent=CATS.find(c=>c[0]===cat)[1];$('#ihDesc').textContent=v.d||v.note||'';
 const chips=[];if(cat==='saw'){chips.push(Object.keys(v.cuts).map(k=>({cross:'Crosscut',rip:'Rip',curve:'Curves',resaw:'Resaw'})[k]).join(' · '));chips.push(`Kerf ${fmtIn(v.kerf,64)}`);if(v.maxT)chips.push(`Max ${fmtIn(v.maxT)} thick`);if(v.pw)chips.push('Powered');}
 if(cat==='drill'){chips.push(`Bit: ${BITS[cur.bit].n}`);chips.push(`Max ${fmtIn(v.max)}`);chips.push(`Depth: ${DEPTHS[opt.depth][0]}`);}
 if(cat==='sand'&&!v.wool&&!v.scraper)chips.push(`${GRITS[cur.grit]} grit`);if(cat==='mark')chips.push(v.mode==='circle'?`Radius ${fmtIn(opt.circR)}`:v.mode==='gauge'?`Width ${fmtIn(opt.gaugeW,32)}`:`Snaps 1/${v.snap}″`);
 if(cat==='plane')chips.push(`${fmtIn(v.depth,64)} per pass`);if(cat==='join'){chips.push(`Long grain ${Math.round(v.long*100)}%`);chips.push(`End grain ${Math.round(v.end*100)}%`);if(v.out)chips.push('Outdoor');}
 if(cat==='pry')chips.push(`Damage risk ${Math.round(v.dmg*100)}%`);if(cat==='finish'){if(v.food)chips.push('Food-safe');if(v.out)chips.push('Outdoor');if(v.top)chips.push('Topcoat');}
 $('#ihChips').innerHTML=chips.map(c=>`<span>${c}</span>`).join('');}
function catTitle(){return CATS.find(c=>c[0]===cat)[1];}
function seg(name,val,opts){return`<div class="row">${opts.map(([v,l])=>`<button data-set="${name}:${v}" aria-pressed="${String(val)===String(v)}">${l}</button>`).join('')}</div>`;}
function gallery(){return`<div class="gal">${VAR[cat].map((v,i)=>`<button class="vc" data-var="${i}" aria-pressed="${cur[cat]===i}">${thImg(cat,i)}<b>${v.n}</b></button>`).join('')}</div>`;}
function optsHTML(){const v=curV(cat);let h='';
 switch(cat){
 case'hand':h=`<p class="mute">Drag parts across the bench. Edges snap flush and parts stack, so you can butt them together for joining.</p><div class="row"><button data-act="turnL">Turn left</button><button data-act="turnR">Turn right</button><button data-act="fine">Turn 15°</button></div><div class="row"><button data-act="tip">Tip on edge</button><button data-act="stand">Stand on end</button><button data-act="flip">Flip over</button></div><button class="btn full ghost" data-act="del">Toss in the scrap bin</button><p class="keys">Q / E turn · R tip · T stand · F flip · Delete tosses</p>`;break;
 case'mark':if(v.mode==='line')h+=seg('dir',opt.dir,[['cross','Crosscut'],['rip','Rip']])+(opt.dir==='cross'?angleUI(v.angles):'')+`<label class="lab" for="exIn">Exact line on the selected piece</label><div class="row"><input type="text" id="exIn" inputmode="decimal" placeholder="${opt.dir==='rip'?'Rip width, e.g. 1 1/2':'From the left end, e.g. 12 3/8'}"><button data-act="exact">Mark</button></div>`;
  if(v.mode==='gauge')h+=`<label class="lab">Gauge width</label>`+seg('gaugeW',opt.gaugeW,[[.25,'1/4″'],[.5,'1/2″'],[.75,'3/4″'],[1,'1″'],[1.5,'1 1/2″'],[2,'2″'],[2.5,'2 1/2″'],[3.5,'3 1/2″']]);
  if(v.mode==='circle')h+=`<label class="lab">Compass radius</label>`+seg('circR',opt.circR,[[.75,'3/4″'],[1,'1″'],[1.5,'1 1/2″'],[2,'2″'],[2.5,'2 1/2″'],[3,'3″'],[4,'4″'],[5,'5″']]);
  h+=`<button class="btn full ghost" data-act="clrMarks">Erase lines on the selected piece</button>`;break;
 case'saw':h=`<p class="mute sm">${v.cuts.curve?'Curves: press on a compass circle to cut a disc out, or near a corner to round it. ':''}${v.pw?'Hold to run the blade.':'Drag left–right in long strokes.'}</p>`;
  if(v.cuts.cross||v.cuts.rip)h+=`<h4>Freehand cuts</h4>`+seg('dir',opt.dir,[['cross','Crosscut'],['rip','Rip']].filter(([k])=>v.cuts[k]))+((v.cuts.cross&&opt.dir==='cross')?angleUI(v.angles):'');
  if(v.cuts.curve)h+=`<label class="lab">Corner radius</label>`+seg('radius',opt.radius,[[.25,'1/4″'],[.5,'1/2″'],[1,'1″'],[1.5,'1 1/2″'],[2,'2″'],[3,'3″']]);
  if(v.cuts.resaw)h+=`<div class="row"><button data-set="resaw:${!opt.resaw}" aria-pressed="${opt.resaw}">Resaw (split the thickness)</button></div>`;break;
 case'drill':h=`<h4>Bits</h4><div class="gal sm">${BITS.map((b,i)=>`<button class="vc${b.d>v.max+1e-6?' off':''}" data-bit="${i}" aria-pressed="${cur.bit===i}">${bitImg(i)}<b>${b.n}</b></button>`).join('')}</div><label class="lab">Depth</label>`+seg('depth',opt.depth,DEPTHS.map((d,i)=>[i,d[0]]))+`<p class="mute sm">Hole saws and plug cutters always go through and leave a disc. Countersinks are shallow.</p>`;break;
 case'plane':h=`<label class="lab">Mode</label>`+seg('pmode',v.modes.includes(opt.pmode)?opt.pmode:v.modes[0],v.modes.map(m=>[m,{face:'Face (drag)',edge:'Edge (hold)',thick:'Thickness'}[m]]));if(v.modes.includes('thick'))h+=`<label class="lab">Target thickness</label>`+seg('thickT',opt.thickT,[[.25,'1/4″'],[.375,'3/8″'],[.5,'1/2″'],[.625,'5/8″'],[.75,'3/4″'],[1,'1″'],[1.25,'1 1/4″'],[1.5,'1 1/2″']]);
  h+=`<p class="mute sm">Planing a face removes weathering, burns and finish and leaves a crisp surface. Planing an edge trues a sloppy saw cut.</p>`;break;
 case'sand':if(!v.wool&&!v.scraper)h=`<label class="lab">Grit</label><div class="row">${GRITS.map((g,i)=>`<button data-set="grit:${i}" aria-pressed="${cur.grit===i}"${v.maxGrit&&g>v.maxGrit?' disabled':''}>${g}</button>`).join('')}</div><p class="sm mute">Step up no more than about 1½× at a time: 80 → 120 → 180 → 220.</p>`;else h=`<p class="mute">${v.d}</p>`;break;
 case'join':h=`<p class="mute sm">Click one part, then the part it touches. Parts must be butted together${v.gap?` (gaps up to ${fmtIn(v.gap)} are fine)`:''}.</p>`;break;
 case'finish':h=`<p class="mute sm">Each click brushes one coat on the whole piece or assembly. Let it dry between coats. Topcoats go over stain or oil.</p>`;break;
 case'burn':h=v.stamp?`<label class="lab">Brand size</label>`+seg('stampS',opt.stampS,[[1,'1″'],[1.5,'1 1/2″'],[2,'2″'],[3,'3″']]):`<p class="mute sm">Drag across a face to burn. Sanding hard will fade it; planing removes it.</p>`;break;
 case'pry':h=`<p class="mute sm">At the bench: hold on a part of an assembly to pry it loose, or click a stuck nail to pull it. In the shop: hold on salvage to break it down.</p>`;break;}
 return h;}
function angleUI(presets){return`<label class="lab" for="ang">Angle: ${opt.angle}°</label><input type="range" id="ang" min="-45" max="45" step="0.5" value="${opt.angle}">`+seg('angle',opt.angle,presets?[[0,'0°'],[15,'15°'],[22.5,'22.5°'],[30,'30°'],[45,'45°'],[-45,'−45°']]:[[-45,'−45°'],[0,'Square'],[22.5,'22.5°'],[45,'45°']]);}
function renderDrawer(){const b=$('#dbody');$$('#drawer [data-tab]').forEach(x=>x.setAttribute('aria-selected',String(x.dataset.tab===tab)));
 if(tab==='tool'){b.innerHTML=`<h3>${catTitle()}</h3>${gallery()}<div class="opts">${optsHTML()}</div>`;const a=$('#ang');if(a)a.addEventListener('input',()=>{opt.angle=+a.value;a.previousElementSibling.textContent=`Angle: ${opt.angle}°`;b.querySelectorAll('[data-set^="angle:"]').forEach(x=>x.setAttribute('aria-pressed',String(+x.dataset.set.split(':')[1]===opt.angle)));});}
 else if(tab==='inspect'){b.innerHTML='<div id="sel"></div>';renderInspect();}
 else{const ev=evalPlans(),built=ev.filter(e=>done.has(e.i)).length;b.innerHTML=`<h3>Plans</h3><p class="mute">${built} of ${PLANS.length} built. Each ticks off as your work meets the spec.</p>`+ev.map(({pl,i,c,it})=>{const ok=done.has(i),n=c.filter(x=>x[1]).length;
   return`<details class="plan${ok?' done':''}"${n&&!ok?' open':''}><summary><b>${pl.n}</b><span>${ok?'Built':`${n}/${c.length}`}</span></summary><p class="sm mute">${pl.tip}</p><ul>${c.map(x=>`<li class="${x[1]?'ok':''}">${x[0]}</li>`).join('')}</ul>${it?`<button class="btn full ghost" data-pick="${tops().indexOf(it.o)}">Select the closest match</button>`:''}</details>`;}).join('');}}
function renderInspect(){const el=$('#sel');if(!el)return;if(!sel||!objPieces(sel).length){el.innerHTML='<p class="mute">Nothing selected. Click a piece on the bench to inspect it.</p>';return;}
 const ps=objPieces(sel),A=sel.userData.asm,sc=score(ps,A);let rows='';
 if(ps.length===1&&!A){const p=ps[0],d=pdims(p.poly),rd=roundness(p.poly);rows=`<dt>Wood</dt><dd>${SP[p.board.sp].n}</dd><dt>Size</dt><dd>${rd?`${fmtIn(rd)} round`:`${fmtIn(d.L)} × ${fmtIn(d.W)}`} × ${fmtIn(p.T)}</dd><dt>Surface</dt><dd>${surfaceText(p)}</dd>`+
  (p.holes.length?`<dt>Holes</dt><dd>${p.holes.length}: ${[...new Set(p.holes.map(h=>fmtIn(h.r*2)+(h.d<99?' stopped':'')))].join(', ')}</dd>`:'')+(miterCount(p.poly)?`<dt>Miters</dt><dd>${miterCount(p.poly)} × 45°</dd>`:'')+(arcCount(p.poly)?`<dt>Rounded</dt><dd>${arcCount(p.poly)} corners</dd>`:'')+(p.burns.length?`<dt>Burned</dt><dd>${p.burns.length} marks</dd>`:'')+(p.nails.length?`<dt>Stuck nails</dt><dd>${p.nails.length}</dd>`:'')+(p.board.salv?'<dt>Origin</dt><dd>Salvaged</dd>':'');}
 else{const it=itemInfo(sel);rows=`<dt>Parts</dt><dd>${ps.length}</dd><dt>Overall</dt><dd>${it.dims.map(v=>fmtIn(v)).join(' × ')}</dd><dt>Joints</dt><dd>${A.joints.length}${sc.jt!=null?`, avg ${Math.round(sc.jt*100)}%`:''}</dd><dt>Methods</dt><dd>${[...new Set(A.joints.map(j=>(JOINS.find(J=>J.id===j.m)||{}).n))].join(', ')||'—'}</dd>`;}
 const F=ps[0].finish;rows+=`<dt>Finish</dt><dd>${F&&(F.coats>0||F.top>0)?`${FINISH[F.type].n}${F.coats>0&&!FINISH[F.type].top?` ×${Math.max(1,Math.round(F.coats))}`:''}${F.top>0?` + ${FINISH[F.topType||'poly'].n.split(',')[0].toLowerCase()} ×${Math.max(1,Math.round(F.top))}`:''}${F.satin?', satin':''}`:'Bare wood'}</dd>`;
 const cuts=ps.flatMap(p=>p.cuts);if(cuts.length)rows+=`<dt>Cut accuracy</dt><dd>avg ${frac64(cuts.reduce((a,b)=>a+b,0)/cuts.length)} off</dd>`;
 el.innerHTML=`<h3>${A?'Assembly':ps[0].board.nm}</h3><dl class="kv">${rows}</dl><div class="score"><b>${sc.total}</b><span>${sc.grade}</span></div><div class="meter"><i style="width:${sc.total}%"></i></div><p class="sm mute">Craftsmanship: cut accuracy, surface, finish${A?' and joints':''}.</p><div class="row"><button data-act="del">Toss in scrap bin</button></div>`;}
function refresh(){renderInspect();if(tab==='plans'&&$('#drawer').classList.contains('open'))renderDrawer();checkPlans();}
function setCat(c){if(op&&op.kind==='saw'&&op.paused)cancelSaw();if(op)return;cat=c;glueFirst=null;outline();hideGuides();renderHotbar();renderInHand();if(tab==='tool')renderDrawer();setHint(hintFor());setMeas('');}
function hintFor(){if(mode==='walk')return held?'Walk to the bench and click its top to set this down · G drops it here':'WASD to walk · click to grab · B to work at the bench';
 const v=curV(cat);return{hand:'Drag parts to arrange them. Edges snap flush; parts stack.',mark:v.mode==='circle'?'Click to draw a circle.':v.mode==='center'?'Click a board to mark its center.':v.mode==='gauge'?'Click near an edge to scribe a parallel line.':'Click a board to strike a line. Click a line again to erase it.',
 saw:v.pw?'Press and hold on a pencil line to run the cut.':'Press on a pencil line, then drag left–right in long, even strokes.',drill:`Press and hold on a face to drill a ${BITS[cur.bit].n} hole.`,
 plane:opt.pmode==='edge'?'Hold on a board’s edge to true it.':opt.pmode==='thick'?'Hold on a board to feed it through the planer.':'Drag along a face, with the grain, to take shavings.',
 sand:v.auto?'Hold on a piece to feed it through.':'Scrub back and forth over a piece.',join:'Click one part, then the part it touches.',finish:`Click a piece or assembly to brush on ${v.n.toLowerCase()}.`,burn:v.stamp?'Click a face to brand it.':'Drag across a face to burn a line.',pry:'Hold on an assembled part to pry it off. Click a stuck nail to pull it.'}[cat];}
let toastT=0;function toast(m,ms=3600){const t=$('#toast');t.textContent=m;t.classList.add('on');clearTimeout(toastT);toastT=setTimeout(()=>t.classList.remove('on'),ms);}
function setHint(t){$('#hint').textContent=t||'';}function setMeas(t){$('#meas').textContent=t||'';}
function setBar(v){const b=$('#bar');if(v==null){b.style.display='none';return;}b.style.display='block';b.firstChild.style.width=Math.round(clamp(v,0,1)*100)+'%';}
function uiMode(){document.body.dataset.mode=mode;$('#bMode').textContent=mode==='walk'?'Work at bench':'Walk the shop';$('#modeChip').textContent=mode==='walk'?'Walking the shop':'At the bench';setHint(hintFor());setMeas('');$('#prompt').textContent='';}
function openDrawer(t){if(t)tab=t;$('#drawer').classList.add('open');renderDrawer();}
$('#hotbar').addEventListener('click',e=>{const b=e.target.closest('[data-cat]');if(!b)return;if(b.dataset.cat===cat){openDrawer('tool');return;}setCat(b.dataset.cat);});
$('#drawer').addEventListener('click',e=>{const tb=e.target.closest('[data-tab]');if(tb){if(tab===tb.dataset.tab&&$('#drawer').classList.contains('open')&&MOBILE){$('#drawer').classList.remove('open');return;}openDrawer(tb.dataset.tab);return;}
 if(e.target.closest('#dClose')){$('#drawer').classList.remove('open');return;}
 const vb=e.target.closest('[data-var]');if(vb){if(op&&!(op.kind==='saw'&&op.paused))return;if(op)cancelSaw();cur[cat]=+vb.dataset.var;const v=curV(cat);if(cat==='plane'&&!v.modes.includes(opt.pmode))opt.pmode=v.modes[0];if(cat==='sand'&&v.maxGrit&&GRITS[cur.grit]>v.maxGrit)cur.grit=GRITS.indexOf(v.maxGrit);
  renderDrawer();renderHotbar();renderInHand();setHint(hintFor());save();return;}
 const bb=e.target.closest('[data-bit]');if(bb){cur.bit=+bb.dataset.bit;renderDrawer();renderInHand();setHint(hintFor());return;}
 const s=e.target.closest('[data-set]');if(s){const[k,v]=s.dataset.set.split(':');if(op&&!(op.kind==='saw'&&op.paused))return;if(op)cancelSaw();
  if(k==='grit')cur.grit=+v;else if(k==='dir'||k==='pmode'||k==='rside')opt[k]=v;else if(k==='resaw')opt.resaw=v==='true';else opt[k]=+v;renderDrawer();renderInHand();setHint(hintFor());return;}
 const pk=e.target.closest('[data-pick]');if(pk){const o=tops()[+pk.dataset.pick];if(o){setSel(o);openDrawer('inspect');}return;}
 const a=e.target.closest('[data-act]');if(!a)return;const act=a.dataset.act;
 if(act==='turnL')turn([0,1,0],90);else if(act==='turnR')turn([0,1,0],-90);else if(act==='fine')turn([0,1,0],15);else if(act==='tip')turn([1,0,0],90);else if(act==='stand')turn([0,0,1],90);else if(act==='flip')turn([1,0,0],180);else if(act==='del')scrapSel();
 else if(act==='exact')exactMark();else if(act==='clrMarks'){const p=sel&&objPieces(sel).length===1?objPieces(sel)[0]:null;if(!p)return toast('Select a single piece first.');pushUndo();p.marks=[];drawMarks(p);save();}});
$('#drawer').addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.id==='exIn')exactMark();});
$('#ihChange').addEventListener('click',()=>openDrawer('tool'));
$('#bUndo').addEventListener('click',undo);$('#bMode').addEventListener('click',()=>mode==='walk'?enterBench():enterWalk());
$('#bSnd').addEventListener('click',()=>{opt.muted=!opt.muted;$('#bSnd').textContent=opt.muted?'Muted':'Sound';});
$('#bHelp').addEventListener('click',()=>$('#help').classList.add('on'));$('#bHelpClose').addEventListener('click',()=>$('#help').classList.remove('on'));$('#help').addEventListener('click',e=>{if(e.target.id==='help')$('#help').classList.remove('on');});
$('#bView').addEventListener('click',()=>{if(mode==='bench'){resetOrbit();}else{PL.pitch=-.28;}});

/* ---------- modes & walking interaction ---------- */
function enterBench(){if(mode==='bench'||tween)return;if(document.pointerLockElement)try{document.exitPointerLock();}catch(e){}mode='bench';if(held){pushUndo();placeOnBench(null);}startTween(orbitPose);uiMode();}
function enterWalk(){if(mode==='walk'||tween)return;if(op)abortOp();mode='walk';hideGuides();glueFirst=null;outline();
 if(Math.hypot(PL.x,PL.z-40)>120||PL.z<26){PL.x=0;PL.z=50;}PL.yaw=0;PL.pitch=-.32;startTween(walkPose);uiMode();}
function walkTarget(){ray.setFromCamera(new THREE.Vector2(0,0),camera);const objs=pieces.filter(p=>p.loc!=='held').map(p=>p.mesh).concat(SHOP.rackSlots.filter(s=>s.mesh&&s.mesh.visible).map(s=>s.mesh),[SHOP.benchTop]);
 const h=ray.intersectObjects(objs,false)[0];if(!h||h.distance>100)return null;const o=h.object;
 if(o.userData.rack)return{t:'rack',slot:o.userData.rack,txt:`Take ${o.userData.rack.board.nm} · ${fmtIn(o.userData.rack.board.L)}`};
 if(o.userData.bench)return{t:'bench',point:h.point,txt:held?'Set it on the bench':'Work at the bench'};
 const p=o.userData.p;if(!p)return null;if(p.asm&&p.asm.salv)return{t:'salv',p,txt:cat==='pry'?`Hold to pry off this ${p.board.nm.toLowerCase()}`:`${{pallet:'Old pallet',fence:'Fence section',crate:'Shipping crate',shelf:'Old bookshelf',drawer:'Broken drawer'}[p.asm.kind]||'Salvage'} — pick a pry tool (0) to break it down`};
 const tgt=p.asm?p.asm.g:p.mesh;return{t:'take',o:tgt,txt:`Pick up ${describe(tgt)}`};}
function interactDown(){if(tween)return;const t=walkTarget();
 if(!t){if(held)toast('Walk to the bench and click its top — or press G to drop it here.');return;}
 if(t.t==='bench'){if(held){pushUndo();placeOnBench(t.point);}else enterBench();return;}
 if(held&&t.t!=='bench')return toast('Hands full — set it down first (G drops it).');
 if(t.t==='salv'){if(cat!=='pry')return toast('Choose a pry tool (key 0) to break salvage apart.');const P=curV('pry'),n=t.p.asm.nails.filter(x=>x.a===t.p.id||x.b===t.p.id).length;
  op={kind:'pryw',p:t.p,prog:0,time:(1+n*.45)/P.speed};setBar(0);creak();return;}
 if(t.t==='take'){if(isCuring(t.o))return toast('Still clamped — wait for the glue.');pushUndo();hold(t.o);setHint(hintFor());save();return;}
 if(t.t==='rack'){pushUndo();const s=t.slot,b=s.board,p=newPiece(b,'world');s.mesh.visible=false;s.t=40;hold(p.mesh);setHint(hintFor());save();return;}}
function interactUp(){if(op&&op.kind==='pryw'&&op.prog<1){op=null;setBar(null);}}
let promptT=0;function updatePrompt(dt){promptT-=dt;if(promptT>0)return;promptT=.12;const t=walkTarget();$('#prompt').textContent=t?t.txt:'';$('#cross').classList.toggle('hot',!!t);}

/* ---------- input ---------- */
const ptrs=new Map();let drag=null,hoverEv=null,look=null,stickP=null,lockOK=true;
document.addEventListener('pointerlockerror',()=>{lockOK=false;});
cvs.addEventListener('contextmenu',e=>e.preventDefault());
cvs.addEventListener('pointerdown',e=>{ac();if(tween)return;ptrs.set(e.pointerId,{x:e.clientX,y:e.clientY});
 if(mode==='walk'){
  if(document.pointerLockElement===cvs){if(e.button===0)interactDown();return;}
  try{cvs.setPointerCapture(e.pointerId);}catch(_){}
  if(e.pointerType!=='mouse'){const r=cvs.getBoundingClientRect();if(!stickP&&e.clientX-r.left<r.width*.45&&e.clientY-r.top>r.height*.5){stickP={id:e.pointerId,x:e.clientX,y:e.clientY};const s=$('#stick');s.style.display='block';s.style.left=e.clientX+'px';s.style.top=e.clientY+'px';return;}}
  const t=walkTarget();if(t&&t.t==='salv'&&cat==='pry'&&e.button===0){interactDown();look={id:e.pointerId,x:e.clientX,y:e.clientY,moved:99,t:0,hold:1};return;}
  if(e.pointerType==='mouse'&&lockOK&&e.button===0){try{const r=cvs.requestPointerLock();if(r&&r.catch)r.catch(()=>{lockOK=false;});}catch(_){lockOK=false;}}
  look={id:e.pointerId,x:e.clientX,y:e.clientY,moved:0,t:performance.now()};return;}
 try{cvs.setPointerCapture(e.pointerId);}catch(_){}
 if(ptrs.size===2){if(op&&op.kind==='move')op=null;const[a,b]=[...ptrs.values()];drag={mode:'pinch',d:Math.hypot(a.x-b.x,a.y-b.y),mx:(a.x+b.x)/2,my:(a.y+b.y)/2};return;}
 if(ptrs.size>2)return;
 if(e.button===1||e.button===2){drag={mode:e.button===1||e.shiftKey?'pan':'orbit',x:e.clientX,y:e.clientY};return;}
 const h=pick(e);
 if(!h){if(op&&op.kind==='saw'&&op.paused){cancelSaw();toast('Cut abandoned.');}if(cat==='hand'||cat==='join'){if(glueFirst){glueFirst=null;setHint(hintFor());}setSel(null);}drag={mode:'orbit',x:e.clientX,y:e.clientY};return;}
 toolDown(e,h);});
cvs.addEventListener('pointermove',e=>{const pp=ptrs.get(e.pointerId);if(pp){pp.x=e.clientX;pp.y=e.clientY;}
 if(mode==='walk'){if(tween)return;if(document.pointerLockElement===cvs){PL.yaw-=e.movementX*.0022;PL.pitch=clamp(PL.pitch-e.movementY*.0022,-1.35,1.25);return;}
  if(stickP&&e.pointerId===stickP.id){const dx=e.clientX-stickP.x,dy=e.clientY-stickP.y,l=Math.hypot(dx,dy),m=Math.min(l,50)/50;stick={x:l?dx/l*m:0,y:l?dy/l*m:0};$('#stick i').style.transform=`translate(${stick.x*28}px,${stick.y*28}px)`;return;}
  if(look&&e.pointerId===look.id&&!look.hold){const dx=e.clientX-look.x,dy=e.clientY-look.y;look.x=e.clientX;look.y=e.clientY;look.moved+=Math.abs(dx)+Math.abs(dy);if(look.moved>6){PL.yaw-=dx*.0055;PL.pitch=clamp(PL.pitch-dy*.0045,-1.35,1.25);}}return;}
 if(drag){if(drag.mode==='pinch'){if(ptrs.size<2)return;const[a,b]=[...ptrs.values()],d=Math.hypot(a.x-b.x,a.y-b.y),mx=(a.x+b.x)/2,my=(a.y+b.y)/2;OC.r=clamp(OC.r*drag.d/Math.max(d,1),14,170);OC.th-=(mx-drag.mx)*.006;OC.ph=clamp(OC.ph-(my-drag.my)*.004,.15,1.45);drag.d=d;drag.mx=mx;drag.my=my;return;}
  const dx=e.clientX-drag.x,dy=e.clientY-drag.y;drag.x=e.clientX;drag.y=e.clientY;
  if(drag.mode==='orbit'&&!e.shiftKey){OC.th-=dx*.006;OC.ph=clamp(OC.ph-dy*.005,.15,1.45);}
  else{const k=OC.r*.0016,rt=new V3(Math.cos(OC.th),0,-Math.sin(OC.th)),fw=new V3(-Math.sin(OC.th),0,-Math.cos(OC.th));OC.tg.addScaledVector(rt,-dx*k).addScaledVector(fw,dy*k);OC.tg.x=clamp(OC.tg.x,-60,60);OC.tg.z=clamp(OC.tg.z,-30,40);}return;}
 if(op)toolMove(e);else hoverEv=e;});
const up=e=>{ptrs.delete(e.pointerId);
 if(mode==='walk'){if(document.pointerLockElement===cvs){interactUp();return;}if(stickP&&e.pointerId===stickP.id){stickP=null;stick={x:0,y:0};$('#stick').style.display='none';return;}
  if(look&&e.pointerId===look.id){if(look.hold)interactUp();else if(look.moved<8&&performance.now()-look.t<450&&(!lockOK||e.pointerType!=='mouse')){interactDown();interactUp();}look=null;}return;}
 if(drag){if(drag.mode!=='pinch'||ptrs.size<2)drag=null;return;}if(op)toolUp(e);};
cvs.addEventListener('pointerup',up);cvs.addEventListener('pointercancel',up);
cvs.addEventListener('pointerleave',()=>{if(!op&&mode==='bench')hideGuides();});
cvs.addEventListener('wheel',e=>{e.preventDefault();if(mode==='bench')OC.r=clamp(OC.r*Math.exp(e.deltaY*.0012),14,170);},{passive:false});
for(const[id,dn,upf]of[['tUse',()=>interactDown(),()=>interactUp()],['tDrop',()=>{if(held){pushUndo();dropHeld();setHint(hintFor());}},null],['tBench',()=>mode==='walk'?enterBench():enterWalk(),null]]){const b=$('#'+id);b.addEventListener('pointerdown',e=>{e.preventDefault();ac();dn();});if(upf){b.addEventListener('pointerup',upf);b.addEventListener('pointercancel',upf);}}
function toolDownBase(e,h){const p=h.object.userData.p;
 if(op&&op.kind==='saw'&&op.paused){if(p===op.p&&cat==='saw'){resumeSaw(e);return;}cancelSaw();toast('Cut abandoned.');}
 if(op)return;if(cat!=='join')setSel(topOf(p));const b=bcoord(p,h.point),cap=Math.abs(h.face.normal.y)>.9,side=h.face.normal.y>0?1:-1;
 switch(cat){
  case'hand':{if(isCuring(topOf(p)))return toast('Still clamped — let the glue set.');const o=topOf(p),hit=planeHit(e,BENCH_Y);if(!hit)return;op={kind:'move',o,ox:o.position.x-hit.x,oz:o.position.z-hit.z,sx:e.clientX,sy:e.clientY,moved:false};cvs.style.cursor='grabbing';break;}
  case'mark':if(p.asm)return toast('Mark parts before you assemble them.');placeMark(p,h);break;
  case'saw':startSaw(p,h,e);break;
  case'drill':startDrill(p,h);break;
  case'plane':{const P=curV('plane'),m=P.modes.includes(opt.pmode)?opt.pmode:P.modes[0];if(p.asm)return toast('Plane parts before you assemble them.');
   if(m==='thick'){if(pdims(p.poly).L<P.minL)return toast('Shorter than 12″ — it would get chewed up in the planer.');if(p.T<=opt.thickT+.005)return toast(`Already ${fmtIn(p.T,32)} — set a thinner target.`);pushUndo();op={kind:'planeT',p,prog:0,time:1.2+p.T*1.5,snd:motor(140,.08)};setBar(0);break;}
   if(m==='edge'){if(cap)return toast('Hold on an edge (a side face) to plane it.');const ei=nearestEdge(p,b.x,b.y);if(ei<0)return;pushUndo();op={kind:'planeE',p,ei,prog:0,time:P.pw?.6:1.3,snd:P.pw?motor(190,.06):hiss(2600),P};setBar(0);break;}
   if(!cap)return toast('Drag along a face to plane it, or switch to Edge mode.');pushUndo();op={kind:'plane',p,P,side,work:0,lx:e.clientX,ly:e.clientY,passes:0,snd:P.pw?motor(190,.06):hiss(2600),vol:0};ghost(h,.3);op.ghost=1;break;}
  case'sand':{const S=curV('sand');if(S.auto){pushUndo();op={kind:'sandA',p,prog:0,snd:motor(90,.07)};break;}pushUndo();op={kind:'sand',lx:e.clientX,ly:e.clientY,vol:0,snd:S.pw?motor(S.id==='belt'?120:170,.05):hiss(),S};ghost(h,.1);op.ghost=1;break;}
  case'join':glueClick(p);break;
  case'finish':applyFinish(p);break;
  case'burn':{if(!cap)return toast('Burn onto a face of the board.');pushUndo();op={kind:'burn',p,side,last:null,snd:hiss(3000)};op.snd.set(.035);burnAt(p,b,side,true);if(curV('burn').stamp){op.snd.stop();op=null;save();refresh();}break;}
  case'pry':{if(pullNail(p,b))return;if(!p.asm)return toast('Nothing to pry — that part isn’t attached to anything.');const n=p.asm.nails.filter(x=>x.a===p.id||x.b===p.id).length;op={kind:'pryb',p,prog:0,time:(.8+n*.4)/curV('pry').speed};setBar(0);creak();break;}}}
function toolMoveBase(e){
 if(op.kind==='move'){if(!op.moved){if(Math.hypot(e.clientX-op.sx,e.clientY-op.sy)<4)return;pushUndo();op.moved=true;}const hit=planeHit(e,BENCH_Y);if(!hit)return;op.o.position.x=hit.x+op.ox;op.o.position.z=hit.z+op.oz;settle(op.o,true);}
 else if(op.kind==='saw'&&!op.paused&&!op.S.pw){const x=e.clientX,t=performance.now(),dx=x-op.lx;op.lx=x;op.anim=clamp(op.anim+dx*.035,-7,7);const d=Math.sign(dx);if(d&&op.dir&&d!==op.dir){sawStroke(Math.abs(x-op.sx),t-op.st);if(!op)return;op.sx=x;op.st=t;}if(d)op.dir=d;}
 else if(op.kind==='sand'){const h=pick(e);if(h)ghost(h,.1);const dist=Math.hypot(e.clientX-op.lx,e.clientY-op.ly);op.lx=e.clientX;op.ly=e.clientY;op.vol=Math.min(.22,op.vol+dist*.004);if(!h||dist<1)return;const p=h.object.userData.p;const msg=sandWork(p,dist*.02*op.S.rate/Math.sqrt(SP[p.board.sp].hard),h);if(Math.random()<.35*op.S.rate)dust(h.point,1,p.board.sp,.4,.3);if(msg&&msg.indexOf('·')<0)toast(msg);else setMeas(msg);}
 else if(op.kind==='plane'){const h=pick(e);if(h&&h.object.userData.p===op.p)ghost(h,.3);const dist=Math.hypot(e.clientX-op.lx,e.clientY-op.ly);op.lx=e.clientX;op.ly=e.clientY;op.vol=Math.min(.2,op.vol+dist*.003);if(dist<1)return;const p=op.p,need=(centroid(p.poly).area*.05+3)/(op.P.pw?3:1);op.work+=dist*.02/Math.sqrt(SP[p.board.sp].hard);if(h&&Math.random()<.5)dust(h.point,2,p.board.sp,.8,1.2,2);
  setMeas(`Pass ${op.passes+1}: ${Math.round(op.work/need*100)}% · ${fmtIn(p.T,32)} thick`);if(op.work>=need){op.work=0;op.passes++;if(p.T-op.P.depth<.2){toast('Any thinner and it’ll fall apart.');return;}planePass(p,op.P,op.side);toast(`Pass ${op.passes}: ${fmtIn(p.T,32)} thick, ${Math.round(p.smooth*100)}% smooth.`);}}
 else if(op.kind==='burn'){const h=pick(e);if(!h||h.object.userData.p!==op.p||Math.abs(h.face.normal.y)<.9)return;burnAt(op.p,bcoord(op.p,h.point),op.side,false);}}
function toolUpBase(){const k=op.kind;
 if(k==='move'){if(op.moved){settleAll();save();}op=null;cvs.style.cursor='';renderInspect();}
 else if(k==='saw'){if(op.paused)return;op.paused=true;if(op.snd){op.snd.stop();op.snd=null;}setHint('Paused. Press on the cut to keep going, or Esc to abandon.');}
 else if(k==='drill'){if(op.prog<1)endDrill(false);}
 else if(k==='sand'||k==='plane'){op.snd.stop();if(k==='sand'&&op.sanded){const by={};op.sanded.forEach(x=>{const[id,g]=x.split(':');(by[g]=by[g]||[]).push(+id);});for(const[g,ids]of Object.entries(by))logOp('sand',ids,'sand',op.S.id,`Sanded with ${g} grit (${op.S.n.toLowerCase()})`,null,{grit:+g,merge:1});}if(k==='plane'&&!op.passes&&op.work<1)undoStack.pop();op=null;if(toolGhost)toolGhost.visible=false;save();refresh();}
 else if(k==='sandA'){op.snd.stop();op=null;save();refresh();}
 else if(k==='planeE'||k==='planeT'){if(op.prog<1){op.snd.stop();undoStack.pop();op=null;setBar(null);toast('Released early.');}}
 else if(k==='burn'){op.snd.stop();drawBurns(op.p);logOp('burn',[op.p.id],'burn',curV('burn').id,`Burned a design into ${op.p.board.nm} (${curV('burn').n.toLowerCase()})`,null,{merge:1});op=null;save();refresh();}
 else if(k==='pryb'){if(op.prog<1){op=null;setBar(null);}}}
function abortOp(){if(!op)return;const k=op.kind;if(k==='saw')cancelSaw();else if(k==='drill')endDrill(false);else{if(op.snd)op.snd.stop();op=null;setBar(null);}}
function hoverBase(e){const h=pick(e);hideGuides();cvs.style.cursor=h?(cat==='hand'?'grab':'crosshair'):'default';if(!h){setMeas('');return;}
 const p=h.object.userData.p,side=h.face.normal.y<-.5?-1:1,cap=Math.abs(h.face.normal.y)>.9,b=bcoord(p,h.point);
 if(cat==='mark'){if(p.asm)return setMeas('Already assembled.');const M=curV('mark'),r=markFor(p,b,M);if(r.err)return setMeas(r.err);if(r.L)showGuide(p,r.L.P,r.L.D,side,M.col||0x2a2a2e,Math.max(.02,M.w));if(M.mode==='circle')showRing(p,r.P.x,r.P.y,r.r,side,0x2a2a2e);if(M.mode==='center')showRing(p,r.P.x,r.P.y,.3,side,0x2a2a2e);setMeas(r.text);}
 else if(cat==='saw'){const pl=sawPlan(p,b);if(pl.err)return setMeas(pl.err);
  if(pl.type==='line'){showGuide(p,pl.L.P,pl.L.D,side,pl.target?0x2f9e52:0xd8432b);setMeas((pl.target?'On your line · ':'Freehand · ')+measure(p,pl.L));}
  else if(pl.type==='disc'){showRing(p,pl.m.cx,pl.m.cy,pl.m.r,side,0x2f9e52);setMeas(`Cut out a ${fmtIn(pl.m.r*2)} disc`);}
  else if(pl.type==='corner'){const v=p.poly[pl.i];showRing(p,v[0],v[1],opt.radius,side,0x2f9e52);setMeas(`Round this corner to ${fmtIn(opt.radius)} radius`);}
  else setMeas(`Resaw into two ${fmtIn((p.T-curV('saw').kerf)/2,32)} boards`);}
 else if(cat==='drill'){if(!cap)return setMeas('Turn the board so a face is up to drill it.');const BT=BITS[cur.bit],r=BT.t==='csink'||BT.t==='plug'?.25:BT.d/2,d=inDist(p.poly,b.x,b.y),ok=d>=r+.06&&!p.holes.some(o=>Math.hypot(o.x-b.x,o.y-b.y)<o.r+r+.06)&&BT.d<=curV('drill').max+1e-6;showRing(p,b.x,b.y,r,side,ok?0x2f9e52:0xd8432b);setMeas(`${BT.n} · ${DEPTHS[opt.depth][0]} · center ${fmtIn(Math.max(0,d))} from the edge`);}
 else if(cat==='plane'){const P=curV('plane');if(opt.pmode==='edge'&&!cap){const ei=nearestEdge(p,b.x,b.y);if(ei>=0){const a=p.poly[ei],q=p.poly[(ei+1)%p.poly.length];showGuide(p,{x:a[0],y:a[1]},{x:(q[0]-a[0])/Math.hypot(q[0]-a[0],q[1]-a[1]),y:(q[1]-a[1])/Math.hypot(q[0]-a[0],q[1]-a[1])},1,0x2f9e52,.08);}}else if(cap)ghost(h,.3);setMeas(`${fmtIn(p.T,32)} thick · ${surfaceText(p)}`);}
 else if(cat==='sand'){ghost(h,.1);setMeas(surfaceText(p));}
 else if(cat==='burn'){if(cap&&curV('burn').stamp)showRing(p,b.x,b.y,opt.stampS/2,side,0x6b3a1a);setMeas(`${p.burns.length} burn marks`);}
 else if(cat==='pry'){const n=(p.nails||[]).find(q=>Math.hypot(q.x-b.x,q.y-b.y)<.6);setMeas(n?'Click to pull this nail':p.asm?'Hold to pry this part off':'Loose part');}
 else setMeas(p.asm?`Assembly of ${objPieces(topOf(p)).length} parts`:`${p.board.nm} · ${SP[p.board.sp].n}`);}
addEventListener('keydown',e=>{if(e.target.tagName==='INPUT')return;const k=e.key.toLowerCase();
 if((e.ctrlKey||e.metaKey)&&k==='z'){e.preventDefault();undo();return;}
 if(k==='escape'){if(op&&op.kind==='saw'){cancelSaw();toast('Cut abandoned.');}$('#help').classList.remove('on');if(glueFirst){glueFirst=null;outline();setHint(hintFor());}return;}
 if(/^[0-9]$/.test(k)){setCat(CATS[(+k+9)%10][0]);return;}
 if(k==='b'||k==='tab'){e.preventDefault();mode==='walk'?enterBench():enterWalk();return;}
 if(mode==='walk'){if(['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright','shift'].includes(k)){keys.add(k);e.preventDefault();}
  if(k==='e'&&!e.repeat)interactDown();if(k==='g'&&held){pushUndo();dropHeld();setHint(hintFor());}return;}
 if(op)return;
 if(k==='q')turn([0,1,0],e.shiftKey?15:90);else if(k==='e')turn([0,1,0],e.shiftKey?-15:-90);else if(k==='r')turn([1,0,0],90);else if(k==='t')turn([0,0,1],90);else if(k==='f')turn([1,0,0],180);else if(k==='delete'||k==='backspace')scrapSel();});
addEventListener('keyup',e=>{const k=e.key.toLowerCase();keys.delete(k);if(k==='e'&&mode==='walk')interactUp();});
addEventListener('blur',()=>keys.clear());

/* ---------- loop ---------- */
let last=performance.now(),binT=0,clock=0;const RW=rng(Date.now()&0xffffff);
function frame(){const now=performance.now(),dt=Math.min(.05,(now-last)/1000);last=now;clock+=dt;
 if(mode==='walk'&&!tween)walkStep(dt);stepCamera(dt);updateVM(dt);
 if(mode==='walk'&&!tween)updatePrompt(dt);else if(hoverEv&&!op&&!drag){hover(hoverEv);hoverEv=null;}
 if(op){const k=op.kind;
  if(k==='saw'){if(op.S.pw){if(op.model.userData.disc)op.model.userData.disc.rotation.y+=dt*(op.paused?0:70);if(!op.paused){op.prog+=dt/op.time;if(op.snd)op.snd.load(.7);if(Math.random()<.7)dust(sawFront(),3,op.p.board.sp,1.6,1.2);setBar(op.prog);setMeas(`${Math.round(op.prog*100)}% through`);if(op.prog>=1)completeCut();}}
   if(op&&op.kind==='saw'){if(!op.S.pw&&op.paused)op.anim*=.9;updateSaw();}}
  else if(k==='drill'){op.prog+=dt/op.time;const dd=op.depth<99?op.depth:op.p.T;op.model.inner.position.y=.2-clamp(op.prog,0,1)*(dd+.2);op.model.spin.forEach(s=>s.rotation.y+=dt*40);setBar(op.prog);if(Math.random()<.6)dust(toWorld(op.p,op.x,op.y,op.side*op.p.T/2),2,op.p.board.sp,.8,1);if(op.prog>=1)endDrill(true);}
  else if(k==='planeE'||k==='planeT'){op.prog+=dt/op.time;setBar(op.prog);if(Math.random()<.5)dust(toWorld(op.p,op.p.c.x,op.p.c.y,op.p.T/2),3,op.p.board.sp,1,1.4,3);if(op.prog>=1){const p=op.p;op.snd.stop();let msg;if(k==='planeE')msg=planeEdge(p,op.ei,op.P);else{const P=curV('plane');p.T=Math.max(opt.thickT,.2);p.smooth=P.smooth;p.sanded=true;p.grit=GT.findIndex((g,i)=>GT[i+1]==null||GT[i+1]>P.smooth);p.scratch=false;p.weather=0;p.finish=null;p.burns=[];p.holes.forEach(o=>{if(o.d<99&&o.d>=p.T-.001)o.d=99;});rebuild(p);applyLook(p);settleAll();msg=`Milled to ${fmtIn(p.T,32)}.`;}op=null;setBar(null);toast(msg);save();refresh();}}
  else if(k==='sandA'){op.prog+=dt;const p=op.p;sandWork(p,dt*12*curV('sand').rate/Math.sqrt(SP[p.board.sp].hard));setMeas(surfaceText(p));if(Math.random()<.5)dust(toWorld(p,p.c.x,p.c.y,p.T/2),2,p.board.sp,1,1);}
  else if(k==='sand'||k==='plane'){op.vol*=.88;op.snd.set&&op.snd.set(op.vol);if(op.snd.load)op.snd.load(op.vol*4);}
  else if(k==='burn'){if(op.dirty){drawBurns(op.p);op.dirty=false;}}
  else if(k==='pryb'||k==='pryw'){op.prog+=dt/op.time;setBar(op.prog);if(op.prog>=1){const p=op.p,where=k==='pryw'?'world':'bench';op=null;setBar(null);pushUndo();if(!pryOff(p,where))undoStack.pop();}}}
 if(typeof extraTick==='function')extraTick(dt);
 for(const c of cures.slice()){c.t-=dt;if(c.t<=0){c.objs.forEach(o=>{scene.remove(o);disposeTree(o);});cures.splice(cures.indexOf(c),1);noise(.06,3000,2,.12);if(c.T>1)toast(c.label.startsWith('Glue')?'Glue’s set. Clamps off.':'Joint done.');}}
 for(const p of wetSet){if(!p.finish){wetSet.delete(p);continue;}p.finish.wet=Math.max(0,p.finish.wet-dt/3);applyLook(p);if(p.finish.wet<=0)wetSet.delete(p);}
 for(const s of SHOP.rackSlots)if(s.t>0){s.t-=dt;if(s.t<=0)rackFill(s,RW);}
 if(pieces.filter(p=>p.bin&&p.loc==='world').length<4){binT+=dt;if(binT>45){binT=0;binSpawn(8,RW);toast('Somebody dropped a bag of offcuts in the scrap bin.');save();}}else binT=0;
 stepDust(dt);stepMotes(SHOP,clock);renderer.render(scene,camera);
 thumbPump(1,onThumb);thumbLive(cat+':'+cur[cat],()=>modelFor(cat,curV(cat)),dt);}

