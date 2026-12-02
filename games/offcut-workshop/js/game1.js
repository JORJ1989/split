/* Offcut Workshop — core: renderer, pieces, state, world, walking */
const $=s=>document.querySelector(s),$$=s=>document.querySelectorAll(s);
const V3=THREE.Vector3,_v=new V3(),_v2=new V3(),_q=new THREE.Quaternion(),UP=new V3(0,1,0),_box=new THREE.Box3();
const MOBILE=matchMedia('(max-width:760px)').matches||(('ontouchstart' in window)&&Math.min(innerWidth,innerHeight)<700);
const view=$('#view');
const renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,MOBILE?1.5:2));
renderer.outputEncoding=THREE.sRGBEncoding;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.08;
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
view.appendChild(renderer.domElement);const cvs=renderer.domElement;
TEX_ANISO=renderer.capabilities.getMaxAnisotropy();
const scene=new THREE.Scene();scene.background=new THREE.Color(0x1d1814);scene.fog=new THREE.Fog(0x1d1814,260,620);
const camera=new THREE.PerspectiveCamera(70,1,.4,1400);scene.add(camera);
function resize(){const w=view.clientWidth,h=view.clientHeight;renderer.setSize(w,h,false);camera.aspect=w/Math.max(1,h);camera.updateProjectionMatrix();}
new ResizeObserver(resize).observe(view);resize();
{const pm=new THREE.PMREMGenerator(renderer),es=new THREE.Scene();es.add(new THREE.Mesh(new THREE.BoxGeometry(300,110,300),new THREE.MeshBasicMaterial({color:0x463a30,side:THREE.BackSide})));
 const w=new THREE.Mesh(new THREE.PlaneGeometry(60,40),new THREE.MeshBasicMaterial());w.material.color.setRGB(4,4.2,4.6);w.position.set(40,20,-149);es.add(w);
 for(const z of[-40,40]){const l=new THREE.Mesh(new THREE.BoxGeometry(50,2,8),new THREE.MeshBasicMaterial());l.material.color.setRGB(5,4.4,3.6);l.position.set(0,54,z);es.add(l);}
 scene.environment=pm.fromScene(es,.04).texture;}
const SHOP=buildShop(scene,renderer,MOBILE);
const MK={mark:new THREE.MeshBasicMaterial({color:0x2a2a2e}),knife:new THREE.MeshBasicMaterial({color:0x1a1410}),chalk:new THREE.MeshBasicMaterial({color:0x2d6fd0,transparent:true,opacity:.8}),
 kerf:new THREE.MeshBasicMaterial({color:0x140d08}),guide:new THREE.MeshBasicMaterial({color:0xd8432b}),sel:new THREE.LineBasicMaterial({color:0xf4c430}),glue:new THREE.LineBasicMaterial({color:0x58b7ff}),
 burn:new THREE.MeshBasicMaterial({map:canvasTex(64,64,(g,w,h)=>{const r=g.createRadialGradient(32,32,0,32,32,32);r.addColorStop(0,'rgba(255,255,255,1)');r.addColorStop(.55,'rgba(255,255,255,.85)');r.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=r;g.fillRect(0,0,w,h);}),vertexColors:true,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}),
 nail:new THREE.MeshStandardMaterial({color:0x8a8d90,metalness:.85,roughness:.45}),dowelEnd:new THREE.MeshStandardMaterial({color:0xd9b07a,roughness:.7})};
const GEO={box:new THREE.BoxGeometry(1,1,1),ring:new THREE.RingGeometry(.92,1,56)};
const VAR={hand:HAND,measure:MEASURES,mark:MARKERS,saw:SAWS,drill:DRILLS,router:ROUTERS,chisel:CHISELS,clamp:CLAMPS,plane:PLANES,sand:SANDERS,join:JOINS,
 finish:Object.entries(FINISH).map(([id,f])=>Object.assign({id},f)),burn:BURNS,pry:PRYS};

/* ---------- piece geometry ---------- */
function woodMat(map){const m=new THREE.MeshPhysicalMaterial({map,bumpMap:map,bumpScale:1,roughness:.9,metalness:0,envMapIntensity:.6});m.userData.map=map;const u={value:0},uw={value:0};m.userData.uW=u;m.userData.uWh=uw;
 m.onBeforeCompile=s=>{s.uniforms.uWeather=u;s.uniforms.uWhite=uw;s.fragmentShader='uniform float uWeather;\nuniform float uWhite;\n'+s.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\n{float lw=dot(diffuseColor.rgb,vec3(.3,.59,.11));vec3 gw=vec3(lw*.78+.16)*vec3(.9,.92,.97);diffuseColor.rgb=mix(diffuseColor.rgb,gw,uWeather);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.95,.94,.9)*(.75+.25*lw),uWhite);}');};return m;}
function buildGeo(p){
 const b=p.board,T=p.T,h=T/2,c=centroid(p.poly);p.c=c;
 const G=[[],[],[]],N=[[],[],[]],U=[[],[],[]],_a=new V3(),_b=new V3();
 const L=(x,y,z)=>[x-c.x,z,y-c.y];
 function tri(g,A,Bq,Cq,ua,ub,uc,n){_a.set(Bq[0]-A[0],Bq[1]-A[1],Bq[2]-A[2]);_b.set(Cq[0]-A[0],Cq[1]-A[1],Cq[2]-A[2]);_a.cross(_b);
  if(_a.x*n[0]+_a.y*n[1]+_a.z*n[2]<0){[Bq,Cq]=[Cq,Bq];[ub,uc]=[uc,ub];}G[g].push(...A,...Bq,...Cq);N[g].push(...n,...n,...n);U[g].push(...ua,...ub,...uc);}
 const ply=SP[b.sp].ply||SP[b.sp].core,thr=o=>o.d>=T-.001;
 const hp=o=>{const a=[],n=Math.max(16,Math.min(40,Math.round(o.r*30)));for(let i=0;i<n;i++){const t=-i/n*TAU;a.push(new THREE.Vector2(o.x+Math.cos(t)*o.r,o.y+Math.sin(t)*o.r));}return a;};
 const dowel=!!b.dowel,PR=p.prof||{},n=p.poly.length;
 const offE=(side,i)=>{const P=side>0?PR.top:PR.bot;return P&&(p.poly[i][2]&(side>0?2:4))?P.r:0;};
 const nin=[];for(let i=0;i<n;i++){const a=p.poly[i],q=p.poly[(i+1)%n],dx=q[0]-a[0],dy=q[1]-a[1],l=Math.hypot(dx,dy)||1;let nx=-dy/l,ny=dx/l;if(nx*(c.x-(a[0]+q[0])/2)+ny*(c.y-(a[1]+q[1])/2)<0){nx=-nx;ny=-ny;}nin.push([nx,ny]);}
 const inner=side=>p.poly.map((v,i)=>{const ip=(i-1+n)%n,o1=offE(side,ip),o2=offE(side,i);if(!o1&&!o2)return[v[0],v[1]];const A=nin[ip],Bn=nin[i],a1=p.poly[ip],a2=p.poly[i];
  const r1=o1+a1[0]*A[0]+a1[1]*A[1],r2=o2+a2[0]*Bn[0]+a2[1]*Bn[1],det=A[0]*Bn[1]-A[1]*Bn[0];if(Math.abs(det)<1e-6)return[v[0]+Bn[0]*o2,v[1]+Bn[1]*o2];return[(r1*Bn[1]-A[1]*r2)/det,(A[0]*r2-Bn[0]*r1)/det];});
 const INN={1:PR.top?inner(1):null,'-1':PR.bot?inner(-1):null};p._inner=INN;
 for(const side of[1,-1]){const hs=p.holes.filter(o=>thr(o)||o.s===side),src=INN[side]||p.poly,ct=src.map(q=>new THREE.Vector2(q[0],q[1])),hv=hs.map(hp),all=ct.concat(...hv);
  const faces=THREE.ShapeUtils.triangulateShape(ct.slice(),hv.map(a=>a.slice())),y=side*h,uv=v=>dowel?[v.x/b.L,v.y/b.W]:side>0?[v.x/b.L,v.y/b.W]:[1-v.x/b.L,v.y/b.W];
  for(const[i,j,k]of faces){const A=all[i],Bq=all[j],Cq=all[k];tri(dowel?1:0,L(A.x,A.y,y),L(Bq.x,Bq.y,y),L(Cq.x,Cq.y,y),uv(A),uv(Bq),uv(Cq),[0,side,0]);}}
 let arc=0;
 for(let i=0;i<n;i++){const a=p.poly[i],q=p.poly[(i+1)%n],dx=q[0]-a[0],dy=q[1]-a[1],len=Math.hypot(dx,dy);if(len<1e-6)continue;
  const nx=-nin[i][0],ny=-nin[i][1],nn=[nx,0,ny],yT=h-offE(1,i),yB=-h+offE(-1,i);
  const A1=L(a[0],a[1],yT),A0=L(a[0],a[1],yB),B1=L(q[0],q[1],yT),B0=L(q[0],q[1],yB);
  if(dowel){const v0=arc/(Math.PI*b.W),v1=(arc+len)/(Math.PI*b.W),uT=(yT+h)/36,uB=(yB+h)/36;tri(0,A1,B1,B0,[uT,v0],[uT,v1],[uB,v1],nn);tri(0,A1,B0,A0,[uT,v0],[uB,v1],[uB,v0],nn);arc+=len;continue;}
  const longE=!ply&&Math.abs(dx)>Math.abs(dy)*1.2,g=(a[2]&1)?2:longE?0:1;
  if(g===2){const s0=(a[0]+a[1])/5,s1=s0+len/5;tri(2,A1,B1,B0,[s0,1],[s1,1],[s1,0],nn);tri(2,A1,B0,A0,[s0,1],[s1,0],[s0,0],nn);}
  else if(g===0){const vb=y=>clamp(y/b.W,0,1)*.94,uA=a[0]/b.L,uB=q[0]/b.L;tri(0,A1,B1,B0,[uA,vb(a[1])+.06],[uB,vb(q[1])+.06],[uB,vb(q[1])],nn);tri(0,A1,B0,A0,[uA,vb(a[1])+.06],[uB,vb(q[1])],[uA,vb(a[1])],nn);}
  else{const s0=(a[0]+a[1])/6,s1=s0+len/6;tri(1,A1,B1,B0,[s0,1],[s1,1],[s1,0],nn);tri(1,A1,B0,A0,[s0,1],[s1,0],[s0,0],nn);}
  for(const side of[1,-1]){const P=side>0?PR.top:PR.bot,inn=INN[side];if(!P||!offE(side,i))continue;const k=P.t==='chamfer'?1:6,j=(i+1)%n,r=P.r;
   const pos=(vi,st)=>{const f=st/k,an=f*Math.PI/2;let ddx,ddy;if(P.t==='chamfer'){ddx=r*f;ddy=r*(1-f);}else if(P.t==='cove'){ddx=r*Math.sin(an);ddy=r*Math.cos(an);}else{ddx=r-r*Math.cos(an);ddy=r-r*Math.sin(an);}
    const O=p.poly[vi],I=inn[vi],t=ddx/r;return L(O[0]+(I[0]-O[0])*t,O[1]+(I[1]-O[1])*t,side*(h-ddy));};
   for(let st=0;st<k;st++){const P0=pos(i,st),P1=pos(j,st),P2=pos(j,st+1),P3=pos(i,st+1);_a.set(P1[0]-P0[0],P1[1]-P0[1],P1[2]-P0[2]);_b.set(P3[0]-P0[0],P3[1]-P0[1],P3[2]-P0[2]);_a.cross(_b).normalize();
    if(_a.x*nx+_a.y*side+_a.z*ny<0)_a.negate();const nv=[_a.x,_a.y,_a.z],ua=[a[0]/b.L,.5],ub=[q[0]/b.L,.5],uc=[q[0]/b.L,.52],ud=[a[0]/b.L,.52];
    tri(longE?0:1,P0,P1,P2,ua,ub,uc,nv);tri(longE?0:1,P0,P2,P3,ua,uc,ud,nv);}}}
 for(const o of p.holes){const hv=hp(o),m=hv.length;let yt,yb;if(thr(o)){yt=h;yb=-h;}else if(o.s>0){yt=h;yb=h-o.d;}else{yt=-h+o.d;yb=-h;}
  for(let i=0;i<m;i++){const a=hv[i],q=hv[(i+1)%m];let nx=o.x-(a.x+q.x)/2,ny=o.y-(a.y+q.y)/2;const l=Math.hypot(nx,ny)||1;const nn=[nx/l,0,ny/l],s0=i/m*o.r*TAU/6,s1=(i+1)/m*o.r*TAU/6;
   tri(1,L(a.x,a.y,yt),L(q.x,q.y,yt),L(q.x,q.y,yb),[s0,1],[s1,1],[s1,0],nn);tri(1,L(a.x,a.y,yt),L(q.x,q.y,yb),L(a.x,a.y,yb),[s0,1],[s1,0],[s0,0],nn);}
  if(!thr(o)){const yf=o.s>0?yb:yt,nn=[0,o.s>0?1:-1,0],u=v=>[v.x/b.L,v.y/b.W];for(let i=0;i<m;i++){const a=hv[i],q=hv[(i+1)%m];tri(0,L(o.x,o.y,yf),L(a.x,a.y,yf),L(q.x,q.y,yf),[o.x/b.L,o.y/b.W],u(a),u(q),nn);}}}
 const geo=new THREE.BufferGeometry();
 geo.setAttribute('position',new THREE.Float32BufferAttribute(G[0].concat(G[1],G[2]),3));geo.setAttribute('normal',new THREE.Float32BufferAttribute(N[0].concat(N[1],N[2]),3));geo.setAttribute('uv',new THREE.Float32BufferAttribute(U[0].concat(U[1],U[2]),2));
 let o=0;for(let g=0;g<3;g++){const c3=G[g].length/3;geo.addGroup(o,c3,g);o+=c3;}
 geo.computeBoundingBox();geo.computeBoundingSphere();return geo;
}
function makeMats(p){const b=p.board,tb=b.dowel?Object.assign({},b,{L:36,W:Math.max(.6,b.W*Math.PI)}):b;return[woodMat(boardTex(tb).map),woodMat(endTex(p.board.sp)),woodMat(barkTex())];}
function applyLook(p){
 const mats=p.mesh.material,s=p.smooth,F=p.finish,D=F&&FINISH[F.type],TP=F&&F.top>0&&FINISH[F.topType||'poly'];
 let col=[1,1,1],rough=.93-.42*s,cc=0,bump=.12+1.5*(1-s),opaque=false;
 let white=0;if(D&&F.coats>0){const absorb=1.3-.55*s,tan=D.tannin?({roak:1,woak:1,walnut:.9,cherry:.75,mahogany:.7,teak:.6,ash:.35,hickory:.4}[p.board.sp]||.18):1,k=(1-Math.pow(Math.max(0,1-D.str*absorb),F.coats))*tan;if(D.white){white=Math.min(.75,.35*F.coats);}if(D.char){bump=2.4;}
  if(D.paint){const kk=Math.min(1,k*1.35);col=D.col.map(c=>lerp(1,c,kk));opaque=F.coats>=1.95;bump*=.5;rough=D.rough;}
  else{col=D.col.map(c=>lerp(1,c,clamp(k,0,1)));rough=Math.min(rough,D.rough+(1-s)*.3);cc=D.cc*Math.min(1,F.coats/3);}}
 if(TP){cc=Math.max(cc,Math.min(1,F.top/2)*TP.cc);rough=Math.min(rough,.35);col=col.map((c,i)=>c*lerp(1,TP.col[i],Math.min(1,F.top*.3)));}
 if(F&&F.satin)cc*=.35;
 cc*=.35+.65*s;let ccr=.05+(1-s)*.45+(F&&F.satin?.25:0);
 const wet=F&&F.wet>0?F.wet:0;if(wet){cc=Math.max(cc,.9*wet);ccr=Math.min(ccr,.06);}
 const wth=clamp(p.weather||0,0,1)*(opaque?0:1);
 mats.forEach((m,i)=>{const dk=i===1?1.6:1;m.color.setRGB(Math.pow(col[0],dk),Math.pow(col[1],dk),Math.pow(col[2],dk));
  const want=opaque&&i<2?null:m.userData.map;if(m.map!==want){m.map=want;m.needsUpdate=true;}
  m.roughness=Math.min(1,rough+(i?.05:0)+wth*.15);m.bumpScale=bump+wth*.8;m.clearcoat=i===2?0:cc;m.clearcoatRoughness=ccr;m.userData.uW.value=wth;m.userData.uWh.value=white;});
}
function drawMarks(p){
 for(const c of p.mesh.children.filter(c=>c.userData.mk)){p.mesh.remove(c);if(c.geometry!==GEO.box&&c.geometry!==GEO.ring)c.geometry.dispose();}
 const T=p.T;for(const m of p.marks){const mat=m.col?MK.chalk:m.w<.015?MK.knife:MK.mark;
  for(const sd of[1,-1]){let o;
   if(m.t==='circle'){o=new THREE.Mesh(new THREE.RingGeometry(Math.max(.01,m.r-m.w/2),m.r+m.w/2,72),mat);o.rotation.x=-sd*Math.PI/2;o.position.set(m.cx-p.c.x,sd*(T/2+.004),m.cy-p.c.y);}
   else{const s=lineSeg(p.poly,m.px,m.py,m.dx,m.dy);if(!s)continue;const t=(s[0]+s[1])/2;o=new THREE.Mesh(GEO.box,mat);o.position.set(m.px+m.dx*t-p.c.x,sd*(T/2+.004),m.py+m.dy*t-p.c.y);o.rotation.y=Math.atan2(-m.dy,m.dx);o.scale.set(s[1]-s[0],.003,m.w||.035);}
   o.userData.mk=1;o.raycast=()=>{};p.mesh.add(o);}}
}
function drawBurns(p){const old=p.mesh.children.find(c=>c.userData.bn);if(old){p.mesh.remove(old);old.geometry.dispose();}if(!p.burns.length)return;
 const pos=[],col=[],uv=[],h=p.T/2+.006;for(const[x,y,s,r,k]of p.burns){const X=x-p.c.x,Z=y-p.c.y,Y=s*h,c=[lerp(.55,.12,k),lerp(.38,.07,k),lerp(.25,.04,k)];
  const q=[[X-r,Y,Z-r],[X+r,Y,Z-r],[X+r,Y,Z+r],[X-r,Y,Z+r]],u=[[0,0],[1,0],[1,1],[0,1]];const idx=s>0?[0,2,1,0,3,2]:[0,1,2,0,2,3];for(const i of idx){pos.push(...q[i]);col.push(...c);uv.push(...u[i]);}}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
 const m=new THREE.Mesh(g,MK.burn);m.userData.bn=1;m.raycast=()=>{};m.renderOrder=2;p.mesh.add(m);}
function drawNails(p){for(const c of p.mesh.children.filter(c=>c.userData.nl))p.mesh.remove(c);
 for(const n of p.nails||[]){const g=new THREE.Group();const sh=new THREE.Mesh(new THREE.CylinderGeometry(.045,.045,1,6),MK.nail);sh.position.y=.5;g.add(sh);const bt=new THREE.Mesh(new THREE.CylinderGeometry(.045,.045,.5,6),MK.nail);bt.position.set(.18,1.05,0);bt.rotation.z=-1.2;g.add(bt);
  g.position.set(n.x-p.c.x,n.s*p.T/2,n.y-p.c.y);if(n.s<0)g.rotation.x=Math.PI;g.rotation.y=n.a||0;g.userData.nl=1;g.traverse(o=>{o.raycast=()=>{};o.castShadow=true;});p.mesh.add(g);}}
function makeMesh(p){const m=new THREE.Mesh(buildGeo(p),makeMats(p));m.castShadow=m.receiveShadow=true;m.userData.p=p;p.mesh=m;applyLook(p);drawMarks(p);drawBurns(p);drawNails(p);return m;}
function rebuild(p){const old=p.mesh.geometry;p.mesh.geometry=buildGeo(p);old.dispose();drawMarks(p);drawBurns(p);drawNails(p);outline();}
function disposePiece(p){const m=p.mesh;for(const c of m.children.slice()){if(c.userData.ol||c.userData.bn)c.geometry.dispose();}m.geometry.dispose();m.material.forEach(x=>x.dispose());if(m.parent)m.parent.remove(m);}

/* ---------- state ---------- */
let pieces=[],asms=[],boards={},nid=1,sel=null,glueFirst=null,op=null,undoStack=[],cures=[],held=null,mode='walk',cat='saw',tab='tool';
const wetSet=new Set(),done=new Set();
const cur={hand:0,measure:0,mark:0,saw:0,drill:2,bit:20,router:2,rbit:2,chisel:2,clamp:0,plane:1,sand:0,grit:7,join:0,finish:2,burn:0,pry:0};
const opt={dir:'cross',angle:0,ripAngle:0,depth:0,radius:1,gaugeW:1.5,circR:2,resaw:false,pmode:'face',thickT:.5,stampS:1.5,rside:'top',muted:false,story:0};
let LOG=[],GEN={},PIN=null;
const curV=c=>VAR[c][cur[c]]||VAR[c][0];
const topOf=p=>p.asm?p.asm.g:p.mesh;
const objPieces=o=>o.userData.asm?pieces.filter(p=>p.asm===o.userData.asm):(o.userData.p&&pieces.includes(o.userData.p)?[o.userData.p]:[]);
const tops=()=>pieces.filter(p=>!p.asm&&p.loc==='bench').map(p=>p.mesh).concat(asms.filter(a=>a.loc==='bench').map(a=>a.g));
function boxOf(o){const b=new THREE.Box3();o.updateWorldMatrix(true,true);for(const p of objPieces(o)){_box.copy(p.mesh.geometry.boundingBox).applyMatrix4(p.mesh.matrixWorld);b.union(_box);}return b;}
const isCuring=o=>cures.some(c=>c.A.g===o);
function newBoard(tpl,R,opts={}){const r=v=>Array.isArray(v)?Math.round((v[0]+R()*(v[1]-v[0]))*4)/4:v;const b={id:nid++,sp:tpl.sp,nm:tpl.nm,T:tpl.T,W:r(tpl.W),L:r(tpl.L),seed:(R()*1e9)|0,rough:tpl.rough?1:0,live:tpl.live?1:0,salv:opts.salv?1:0,dowel:tpl.dowel?1:0,mc:Math.round((opts.salv?12+R()*7:tpl.dowel?7:6+R()*3.5)*10)/10};Object.assign(b,opts.over||{});boards[b.id]=b;return b;}
function boardPoly(b,R){if(b.dowel)return circlePoly(b.W/2,b.W/2,b.W/2,24);if(!b.live)return[[0,0,0],[b.L,0,0],[b.L,b.W,0],[0,b.W,0]];const n=14,bulge=b.W*.12,top=[],bot=[];
 for(let i=0;i<=n;i++){const x=b.L*i/n,s=Math.sin(Math.PI*i/n);bot.push([x,bulge*(1-s),1]);top.push([b.L-x,b.W-bulge*(1-Math.sin(Math.PI*(n-i)/n)),1]);}bot[n][2]=0;top[n][2]=0;return bot.concat(top);}
function newPiece(b,loc='bench',extra={}){const ply=SP[b.sp].ply||SP[b.sp].core;
 const p=Object.assign({id:nid++,board:b,poly:boardPoly(b),T:b.T,holes:[],marks:[],burns:[],nails:[],prof:null,par:0,smooth:b.rough?.15:ply||b.dowel?.66:.5,grit:b.rough?-1:ply||b.dowel?7:5,gw:{},scratch:false,scratchFix:0,sanded:false,finish:null,cuts:[],asm:null,loc,weather:0},extra);
 makeMesh(p);pieces.push(p);scene.add(p.mesh);return p;}
function snap(){scene.updateMatrixWorld(true);const used=new Set(pieces.map(p=>p.board.id).concat(SHOP.rackSlots.map(s=>s.board&&s.board.id)));
 const toW=(A,pt)=>{_v.set(pt[0],pt[1],pt[2]);A.g.localToWorld(_v);return[_v.x,_v.y,_v.z];};
 return JSON.stringify({v:3,nid,boards:Object.values(boards).filter(b=>used.has(b.id)),
  pieces:pieces.map(p=>({id:p.id,b:p.board.id,poly:p.poly,T:p.T,holes:p.holes,marks:p.marks,burns:p.burns,nails:p.nails,prof:p.prof,par:p.par,s:p.smooth,g:p.grit,sc:p.scratch,sf:p.scratchFix,sd:p.sanded,f:p.finish?Object.assign({},p.finish,{wet:0}):null,cuts:p.cuts,a:p.asm?p.asm.id:0,loc:p.loc,w:p.weather,bin:p.bin?1:0,m:p.mesh.matrixWorld.toArray()})),
  asms:asms.map(a=>({id:a.id,salv:a.salv,kind:a.kind,loc:a.loc,j:a.joints.map(j=>Object.assign({},j,{heads:j.heads.map(h=>toW(a,h).concat(h.slice(3)))})),n:a.nails.map(n=>({pt:toW(a,n.pt),a:n.a,b:n.b}))})),
  done:[...done],log:LOG.slice(-3000),gen:GEN,pin:PIN,cur,opt:Object.assign({},opt),pl:{x:PL.x,z:PL.z,yaw:PL.yaw},mode,held:held?(held.userData.asm?'a'+held.userData.asm.id:'p'+held.userData.p.id):null});}
function restore(str){
 if(op)abortOp();if(held){camera.remove(held);held=null;}
 pieces.forEach(disposePiece);asms.forEach(a=>scene.remove(a.g));cures.forEach(c=>c.objs.forEach(o=>scene.remove(o)));
 pieces=[];asms=[];cures=[];wetSet.clear();sel=null;glueFirst=null;
 const S=JSON.parse(str);nid=S.nid;const nb={};S.boards.forEach(b=>nb[b.id]=b);Object.assign(boards,nb);
 const am={};(S.asms||[]).forEach(a=>{const g=new THREE.Group();scene.add(g);const A={id:a.id,g,joints:a.j||[],nails:a.n||[],salv:a.salv||0,kind:a.kind||'',loc:a.loc||'bench'};g.userData.asm=A;asms.push(A);am[a.id]=A;});
 for(const d of S.pieces){const b=boards[d.b];if(!b)continue;
  const p={id:d.id,board:b,poly:d.poly.map(q=>[q[0],q[1],q[2]||0]),T:d.T||b.T,holes:d.holes||[],marks:d.marks||[],burns:d.burns||[],nails:d.nails||[],prof:d.prof||null,par:d.par||0,smooth:d.s,grit:(S.v||2)<3&&d.g>=0?Math.max(0,GRITS.indexOf(OLD_GRITS[d.g])):d.g,gw:{},scratch:!!d.sc,scratchFix:d.sf||0,sanded:!!d.sd,finish:d.f,cuts:d.cuts||[],asm:null,loc:d.loc||'bench',weather:d.w||0,bin:!!d.bin};
  makeMesh(p);new THREE.Matrix4().fromArray(d.m).decompose(p.mesh.position,p.mesh.quaternion,p.mesh.scale);p.mesh.scale.set(1,1,1);
  if(d.a&&am[d.a]){am[d.a].g.add(p.mesh);p.asm=am[d.a];}else scene.add(p.mesh);pieces.push(p);}
 for(const A of asms.slice()){if(!pieces.some(p=>p.asm===A)){scene.remove(A.g);asms.splice(asms.indexOf(A),1);}else drawHeads(A);}
 (S.done||[]).forEach(x=>done.add(x));LOG=S.log||[];GEN=S.gen||{};PIN=S.pin||null;if((S.v||2)<3){done.clear();if(S.cur&&S.cur.grit!=null)S.cur.grit=Math.max(0,GRITS.indexOf(OLD_GRITS[S.cur.grit]));}if(S.cur)Object.assign(cur,S.cur);if(S.opt)Object.assign(opt,S.opt);if(S.pl)Object.assign(PL,S.pl);
 if(S.held){const id=+S.held.slice(1);const o=S.held[0]==='a'?(asms.find(a=>a.id===id)||{}).g:(pieces.find(p=>p.id===id)||{}).mesh;if(o)hold(o,true);}
 pieces.filter(p=>p.loc==='held'&&(!held||!objPieces(held).includes(p))).forEach(p=>p.loc='world');
 outline();refresh();
 return S;
}
function pushUndo(){undoStack.push(snap());if(undoStack.length>30)undoStack.shift();}
function undo(){if(op&&op.kind==='saw'&&op.paused){cancelSaw();toast('Cut abandoned.');return;}if(op)return;if(!undoStack.length)return toast('Nothing left to undo.');const m=mode;restore(undoStack.pop());mode=m;save();toast('Undone.');}
let saveT=0;function save(){clearTimeout(saveT);saveT=setTimeout(()=>{try{localStorage.setItem('offcut-workshop-v2',snap());}catch(e){}},400);}

/* ---------- bench placement ---------- */
function isVert(p){_v.set(0,1,0).applyQuaternion(p.mesh.getWorldQuaternion(_q));return Math.abs(_v.y)>.95;}
function holeFits(holder,peg){/* peg: vertical dowel piece; holder: object; returns {through,bottom,cx,cz} */
 const pr=peg.board.W/2,pw=peg.mesh.getWorldPosition(new V3());
 for(const q of objPieces(holder)){if(q===peg||!isVert(q))continue;const up=new V3(0,1,0).applyQuaternion(q.mesh.getWorldQuaternion(_q)).y>0?1:-1;
  for(const h of q.holes){if(h.r<pr-.03||h.r>pr+.3)continue;const c=toWorldP(q,h.x,h.y,0);if(Math.hypot(c.x-pw.x,c.z-pw.z)>Math.max(.35,h.r))continue;
   const thru=h.d>=q.T-.001,open=toWorldP(q,h.x,h.y,(h.s||1)*q.T/2),openUp=(h.s||1)*up>0;return{thru,openUp,openY:open.y,depth:h.d,cx:c.x,cz:c.z};}}return null;}
function toWorldP(p,x,y,h){p.mesh.updateWorldMatrix(true,false);return p.mesh.localToWorld(new V3(x-p.c.x,h,y-p.c.y));}
function settle(o,snapEdges){
 let b=boxOf(o);const others=tops().filter(x=>x!==o).map(x=>({o:x,b:boxOf(x)}));
 const me=objPieces(o),peg=me.length===1&&me[0].board.dowel&&isVert(me[0])?me[0]:null;
 let sx=0,sz=0;if(b.min.x<-BX)sx=-BX-b.min.x;else if(b.max.x>BX)sx=BX-b.max.x;if(b.min.z<-BZ)sz=-BZ-b.min.z;else if(b.max.z>BZ)sz=BZ-b.max.z;
 o.position.x+=sx;o.position.z+=sz;b.translate(_v.set(sx,0,sz));o.updateMatrixWorld(true);
 const ovl=q=>q.min.x<b.max.x-.03&&q.max.x>b.min.x+.03&&q.min.z<b.max.z-.03&&q.max.z>b.min.z+.03;
 const fitFor=x=>{if(peg)return{k:'peg',f:holeFits(x.o,peg)};const xp=objPieces(x.o);if(xp.length===1&&xp[0].board.dowel&&isVert(xp[0])){const f=holeFits(o,xp[0]);return{k:'hole',f,pegTop:x.b.max.y};}return null;};
 const sup=()=>{let y=BENCH_Y;for(const x of others){const q=x.b;if(!(q.min.y<b.max.y-.01&&ovl(q)))continue;const ft=fitFor(x);
   if(ft&&ft.f){const f=ft.f;if(ft.k==='peg'){if(f.thru)continue;if(f.openUp){y=Math.max(y,f.openY-f.depth);continue;}}else{if(f.thru)continue;if(!f.openUp){y=Math.max(y,ft.pegTop-f.depth-(f.openY-b.min.y));continue;}}}
   y=Math.max(y,q.max.y);}return y;};
 for(const x of others){if(!ovl(x.b))continue;const ft=fitFor(x);if(ft&&ft.f){const pc=ft.k==='peg'?peg.mesh.getWorldPosition(new V3()):objPieces(x.o)[0].mesh.getWorldPosition(new V3());const dx=ft.k==='peg'?ft.f.cx-pc.x:pc.x-ft.f.cx,dz=ft.k==='peg'?ft.f.cz-pc.z:pc.z-ft.f.cz;o.position.x+=dx;o.position.z+=dz;b.translate(_v.set(dx,0,dz));o.updateMatrixWorld(true);snapEdges=false;break;}}
 let dy=sup()-b.min.y;o.position.y+=dy;b.translate(_v.set(0,dy,0));
 if(snapEdges){let bx=.3,ddx=0,bz=.3,ddz=0;
  for(const x of others){const q=x.b;if(q.max.y<=b.min.y+.02||q.min.y>=b.max.y-.02)continue;const zo=q.min.z<b.max.z+.3&&q.max.z>b.min.z-.3,xo=q.min.x<b.max.x+.3&&q.max.x>b.min.x-.3;
   if(zo)for(const d of[q.max.x-b.min.x,q.min.x-b.max.x,q.min.x-b.min.x,q.max.x-b.max.x])if(Math.abs(d)<Math.abs(bx)){bx=d;ddx=d;}
   if(xo)for(const d of[q.max.z-b.min.z,q.min.z-b.max.z,q.min.z-b.min.z,q.max.z-b.max.z])if(Math.abs(d)<Math.abs(bz)){bz=d;ddz=d;}}
  o.position.x+=ddx;o.position.z+=ddz;b.translate(_v.set(ddx,0,ddz));o.updateMatrixWorld(true);dy=sup()-b.min.y;o.position.y+=dy;}
 o.updateMatrixWorld(true);}
function settleAll(){const l=tops().map(o=>({o,y:boxOf(o).min.y})).sort((a,b)=>a.y-b.y);for(const{o}of l)settle(o,false);}
function placeFree(o){const b0=boxOf(o);for(const z of[-8,-2,4,9,-11])for(const x of[0,-16,16,-26,26]){o.position.x+=x-(b0.min.x+b0.max.x)/2;o.position.z+=z-(b0.min.z+b0.max.z)/2;settle(o,false);const b=boxOf(o);if(b.min.y<BENCH_Y+.01)return;b0.copy(b);}}
function setLoc(o,loc){objPieces(o).forEach(p=>p.loc=loc);if(o.userData.asm)o.userData.asm.loc=loc;}

/* ---------- world: rack, scrap bin, salvage ---------- */
function rackFill(slot,R){const kind=slot.kind||'board';let b;
 if(kind==='dowel')b=newBoard(slot.tpl,R);else if(kind==='sheet')b=newBoard(Object.assign({},slot.tpl,{L:[30,48],W:[18,24]}),R);
 else{const tpl=RACK_POOL[Math.floor(R()*RACK_POOL.length)];b=newBoard(tpl,R,{over:{L:Math.round((36+R()*36)*4)/4}});}
 slot.board=b;if(slot.mesh){scene.remove(slot.mesh);slot.mesh.geometry.dispose();}
 const tb=b.dowel?Object.assign({},b,{L:36,W:Math.max(.6,b.W*Math.PI)}):b,t=boardTex(tb).map.clone();t.needsUpdate=true;let m;
 if(kind==='dowel'){m=new THREE.Mesh(new THREE.CylinderGeometry(b.W/2,b.W/2,b.T,16),[woodMat(t),woodMat(endTex(b.sp)),woodMat(endTex(b.sp))]);m.position.set(slot.x,b.T/2+.5,slot.z);m.rotation.set((R()-.5)*.12,0,(R()-.5)*.12);}
 else if(kind==='sheet'){m=new THREE.Mesh(new THREE.BoxGeometry(b.T,b.L,b.W),[woodMat(endTex(b.sp)),woodMat(endTex(b.sp)),woodMat(endTex(b.sp)),woodMat(endTex(b.sp)),woodMat(t),woodMat(t)]);t.center.set(.5,.5);t.rotation=Math.PI/2;m.position.set(slot.x,b.L/2+2,slot.z);m.rotation.z=-.04;}
 else{m=new THREE.Mesh(new THREE.BoxGeometry(b.L,b.T,b.W),[woodMat(endTex(b.sp)),woodMat(endTex(b.sp)),woodMat(t),woodMat(t),woodMat(t),woodMat(t)]);m.rotation.set(0,Math.PI/2,0);m.position.set(slot.x,slot.y+b.T/2,slot.z);}
 m.castShadow=m.receiveShadow=true;m.userData.rack=slot;scene.add(m);slot.mesh=m;slot.t=0;}
function scrapTpl(R){const t=STOCK[Math.floor(R()*STOCK.length)],sheet=/sheet/.test(t.prof),slab=t.live;return Object.assign({},t,{L:sheet?[8,24]:slab?[12,26]:[6,30],W:Array.isArray(t.W)?(sheet?[6,16]:t.W):t.W});}
function binSpawn(n,R){const B=SHOP.bin;let k=pieces.filter(p=>p.bin).length;
 for(let i=0;i<n;i++){const b=newBoard(scrapTpl(R),R);const p=newPiece(b,'world',{bin:true,weather:R()<.3?R()*.4:0});const m=p.mesh;
  m.rotation.set((R()-.5)*.25,R()*Math.PI,(R()-.5)*.25);m.position.set(B.x+(R()-.5)*(B.w-Math.min(B.w-4,b.L*.6)),B.floor+b.T/2+1.6+k*1.05,B.z+(R()-.5)*(B.d-Math.min(B.d-4,b.W)));k++;}}
function floorScrap(R,x,z){const b=newBoard(scrapTpl(R),R);const p=newPiece(b,'world',{weather:R()*.3});p.mesh.rotation.set(0,R()*Math.PI,0);p.mesh.position.set(x,b.T/2,z);}
function buildSalvage(spot,R){
 const{P,N}=salvageParts(spot.kind,R),A={id:nid++,g:new THREE.Group(),joints:[],nails:[],salv:1,kind:spot.kind,loc:'world'};A.g.userData.asm=A;scene.add(A.g);asms.push(A);
 const wthr={pallet:.85,fence:1,crate:.5,shelf:.35,drawer:.2}[spot.kind]||.5;
 const M=new THREE.Matrix4().compose(new V3(spot.x,0,spot.z),new THREE.Quaternion().setFromEuler(new THREE.Euler(spot.tilt||0,spot.ry||0,0,'YXZ')),new V3(1,1,1));
 const ids=P.map(pt=>{const nm={pallet:'Pallet',fence:'Fence',crate:'Crate',shelf:'Old shelf',drawer:'Drawer'}[spot.kind]+' '+(pt.T<.4?'panel':'board');
  const b=newBoard({sp:pt.sp,nm,T:pt.T,W:pt.W,L:pt.L},R,{salv:1});const p=newPiece(b,'world',{weather:clamp(wthr+(R()-.5)*.2,0,1),smooth:.3,grit:-1});
  p.mesh.position.set(pt.x,pt.y,pt.z);p.mesh.rotation.set(pt.rx,pt.ry,pt.rz,'YXZ');p.mesh.updateMatrix();p.mesh.applyMatrix4(M);A.g.attach(p.mesh);p.asm=A;return p.id;});
 A.nails=N.map(n=>{_v.set(...n.pt).applyMatrix4(M);return{pt:[_v.x,_v.y,_v.z],a:ids[n.a],b:ids[n.b]};});
 const bx=boxOf(A.g),dy=-bx.min.y;A.g.children.forEach(c=>c.position.y+=dy);A.nails.forEach(n=>n.pt[1]+=dy);
 bx.translate(_v.set(0,dy,0));return A;}
function salvColliders(){SHOP.colliders=SHOP.colliders.filter(c=>!c.salv);for(const A of asms.filter(a=>a.salv)){const b=boxOf(A.g);SHOP.colliders.push({x0:b.min.x+2,x1:b.max.x-2,z0:b.min.z+2,z1:b.max.z-2,salv:1});}}

/* ---------- walking ---------- */
const PL={x:0,z:54,yaw:0,pitch:-.28,bob:0,vx:0,vz:0};
const keys=new Set();let stick={x:0,y:0};
function walkStep(dt){
 let fx=0,fz=0;if(keys.has('w')||keys.has('arrowup'))fz-=1;if(keys.has('s')||keys.has('arrowdown'))fz+=1;if(keys.has('a')||keys.has('arrowleft'))fx-=1;if(keys.has('d')||keys.has('arrowright'))fx+=1;
 fx+=stick.x;fz+=stick.y;const l=Math.hypot(fx,fz);if(l>1){fx/=l;fz/=l;}
 const sp=(keys.has('shift')?150:92),cs=Math.cos(PL.yaw),sn=Math.sin(PL.yaw);
 const tx=(fx*cs+fz*sn)*sp,tz=(-fx*sn+fz*cs)*sp;PL.vx=lerp(PL.vx,tx,Math.min(1,dt*10));PL.vz=lerp(PL.vz,tz,Math.min(1,dt*10));
 PL.x+=PL.vx*dt;PL.z+=PL.vz*dt;const R=12;
 PL.x=clamp(PL.x,ROOM.x0+R,ROOM.x1-R);PL.z=clamp(PL.z,ROOM.z0+R,ROOM.z1-R);
 for(const c of SHOP.colliders){const nx=clamp(PL.x,c.x0,c.x1),nz=clamp(PL.z,c.z0,c.z1),dx=PL.x-nx,dz=PL.z-nz,d=Math.hypot(dx,dz);
  if(d<R){if(d>1e-4){PL.x=nx+dx/d*R;PL.z=nz+dz/d*R;}else{const ex=[c.x0-PL.x,c.x1-PL.x,c.z0-PL.z,c.z1-PL.z].map(Math.abs),i=ex.indexOf(Math.min(...ex));if(i===0)PL.x=c.x0-R;else if(i===1)PL.x=c.x1+R;else if(i===2)PL.z=c.z0-R;else PL.z=c.z1+R;}}}
 const v=Math.hypot(PL.vx,PL.vz);PL.bob+=dt*v*.09;}
function walkPose(){const pos=new V3(PL.x,62+Math.sin(PL.bob)*.6,PL.z);const q=new THREE.Quaternion().setFromEuler(new THREE.Euler(PL.pitch,PL.yaw,0,'YXZ'));return{pos,q,fov:68};}
const OC={th:.42,ph:1.0,r:66,tg:new V3(5,35,1)};
function orbitPose(){const s=Math.sin(OC.ph);const pos=new V3(OC.tg.x+OC.r*s*Math.sin(OC.th),OC.tg.y+OC.r*Math.cos(OC.ph),OC.tg.z+OC.r*s*Math.cos(OC.th));const m=new THREE.Matrix4().lookAt(pos,OC.tg,UP);return{pos,q:new THREE.Quaternion().setFromRotationMatrix(m),fov:38};}
function resetOrbit(){Object.assign(OC,{th:.42,ph:1.0,r:MOBILE?90:66});OC.tg.set(MOBILE?0:5,MOBILE?31:35,1);}
let tween=null;
function setPose(P){camera.position.copy(P.pos);camera.quaternion.copy(P.q);if(Math.abs(camera.fov-P.fov)>.01){camera.fov=P.fov;camera.updateProjectionMatrix();}}
function startTween(to,dur=.7){tween={from:{pos:camera.position.clone(),q:camera.quaternion.clone(),fov:camera.fov},to,t:0,dur};}
function stepCamera(dt){
 if(tween){tween.t+=dt/tween.dur;const k=tween.t>=1?1:(1-Math.cos(Math.PI*Math.min(1,tween.t)))/2;const T=tween.to();
  setPose({pos:tween.from.pos.clone().lerp(T.pos,k),q:tween.from.q.clone().slerp(T.q,k),fov:lerp(tween.from.fov,T.fov,k)});if(tween.t>=1)tween=null;return;}
 setPose(mode==='walk'?walkPose():orbitPose());}
/* holding things */
const vm=new THREE.Group();camera.add(vm);let vmKey='';
function recenter(o){const A=o.userData.asm;if(!A)return;const c=boxOf(o).getCenter(new V3()),lc=o.worldToLocal(c.clone());o.children.forEach(ch=>ch.position.sub(lc));A.nails.forEach(n=>{n.pt=[n.pt[0]-lc.x,n.pt[1]-lc.y,n.pt[2]-lc.z];});
 A.joints.forEach(j=>{j.heads=(j.heads||[]).map(h=>[h[0]-lc.x,h[1]-lc.y,h[2]-lc.z].concat(h.slice(3)));});o.position.add(lc.applyQuaternion(o.quaternion));o.updateMatrixWorld(true);}
function hold(o,silent){recenter(o);held=o;setLoc(o,'held');o.updateMatrixWorld(true);if(o.parent)o.parent.remove(o);
 const b=boxOf(o);/* boxOf needs pieces; compute size from geometry before reparent */
 const s=b.getSize(new V3()),mx=Math.max(s.x,s.y,s.z)||1,sc=Math.min(1,18/mx);
 o.userData.hs=sc;camera.add(o);const q=o.userData.asm?new THREE.Quaternion():new THREE.Quaternion().setFromEuler(new THREE.Euler(.35,.75,.15));o.quaternion.copy(q);o.scale.setScalar(sc);o.position.set(9,-10.5,-24);
 o.traverse(x=>{if(x.isMesh)x.castShadow=false;});
 if(sel===o){sel=null;outline();}vmKey='';if(!silent){noise(.18,700,.8,.15,'lowpass',.01);toast(`Picked up ${describe(o)}.`);}}
function unhold(){const o=held;held=null;camera.remove(o);o.scale.set(1,1,1);o.traverse(x=>{if(x.isMesh)x.castShadow=true;});vmKey='';return o;}
function describe(o){const ps=objPieces(o);if(o.userData.asm)return`an assembly of ${ps.length} parts`;const p=ps[0];if(!p)return'it';const d=pdims(p.poly);return`${p.board.nm} · ${fmtIn(d.L)} long`;}
function placeOnBench(at){const o=unhold();scene.add(o);setLoc(o,'bench');if(!o.userData.asm){o.quaternion.identity();if(o.userData.p&&o.userData.p.board.dowel)o.quaternion.setFromAxisAngle(new V3(0,0,1),Math.PI/2);}else{const e=new THREE.Euler().setFromQuaternion(o.quaternion,'YXZ');o.quaternion.setFromEuler(new THREE.Euler(0,0,0));}
 const b=boxOf(o);o.position.x+=(at?at.x:0)-(b.min.x+b.max.x)/2;o.position.z+=(at?at.z:0)-(b.min.z+b.max.z)/2;o.position.y+=BENCH_Y+2-b.min.y;
 if(at)settle(o,false);else placeFree(o);settleAll();objPieces(o).forEach(p=>p.bin=false);setSel(o);thump(140,.25);save();refresh();}
function dropHeld(){if(!held)return;const o=unhold();scene.add(o);setLoc(o,'world');const fw=new V3(-Math.sin(PL.yaw),0,-Math.cos(PL.yaw));
 o.quaternion.setFromEuler(new THREE.Euler(0,PL.yaw+Math.PI/2,0));o.position.set(PL.x+fw.x*30,0,PL.z+fw.z*30);o.updateMatrixWorld(true);const b=boxOf(o);o.position.y-=b.min.y;
 objPieces(o).forEach(p=>p.bin=false);thump(110,.3);noise(.2,500,.8,.2,'lowpass',.005);save();toast('Set it down on the floor.');}
function updateVM(dt){const want=mode==='walk';vm.visible=want&&!held;if(!want)return;const key=cat+':'+cur[cat];
 if(vmKey!==key&&!held){vm.children.slice().forEach(c=>{vm.remove(c);disposeTree(c);});const f=thumbFrame(modelFor(cat==='drill'?'drill':cat,curV(cat)));const s=7/f.rad;f.wrap.scale.setScalar(Math.min(1.2,s));f.wrap.rotation.set(.2,-.9,.15);f.wrap.traverse(o=>{if(o.isMesh)o.castShadow=false;});vm.add(f.wrap);vmKey=key;}
 const v=Math.hypot(PL.vx,PL.vz)/92;vm.position.set(11+Math.cos(PL.bob*.5)*.4*v,-9+Math.abs(Math.sin(PL.bob*.5))*.5*v-(op&&op.kind==='pryw'?Math.sin(performance.now()/90)*.8:0),-22);
 if(held)held.position.set(9+Math.cos(PL.bob*.5)*.3*v,-10.5+Math.abs(Math.sin(PL.bob*.5))*.4*v,-24);}
