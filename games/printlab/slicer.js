// slicer.js — dependency-free slicer for Print Lab's Print Studio.
// Input : triangle soup in PRINT SPACE (mm): x right, y back, h up, origin = bed centre, Float32Array [x,y,h]*3 per tri
//         triangles must be wound counter-clockwise when seen from outside (standard STL).
// Output: G-code (corner-origin like a real machine), time/filament estimates and a toolpath preview.

export const DEFAULT_SETTINGS={layerHeight:.2,walls:2,topLayers:4,bottomLayers:4,infill:15,printSpeed:60,nozzleTemp:210,bedTemp:60,prime:true,retraction:.8,flow:1};
const EPS_Z=.00071,TYPE={outer:0,inner:1,sparse:2,solid:3,prime:4};
export const TYPE_COLORS=[[1,.48,.27],[1,.72,.28],[.98,.84,.3],[.45,.82,.62],[.6,.7,1]];
export const TYPE_NAMES=['Outer wall','Inner wall','Infill','Top / bottom skin','Prime line'];

/* ---------- small polygon toolbox (loops are flat [x0,y0,x1,y1,...]) ---------- */
const area2=l=>{let s=0;for(let i=0,j=l.length-2;i<l.length;j=i,i+=2)s+=l[j]*l[i+1]-l[i]*l[j+1];return s};
const bbox=l=>{let a=1e9,b=1e9,c=-1e9,d=-1e9;for(let i=0;i<l.length;i+=2){const x=l[i],y=l[i+1];if(x<a)a=x;if(x>c)c=x;if(y<b)b=y;if(y>d)d=y}return[a,b,c,d]};
function windingAt(px,py,loops,bbs,skip){let w=0;for(let k=0;k<loops.length;k++){if(k===skip)continue;const b=bbs[k];if(px<b[0]||px>b[2]||py<b[1]||py>b[3])continue;const l=loops[k],n=l.length;let x0=l[n-2],y0=l[n-1];for(let i=0;i<n;i+=2){const x1=l[i],y1=l[i+1];if(y0<=py){if(y1>py&&(x1-x0)*(py-y0)-(px-x0)*(y1-y0)>0)w++}else if(y1<=py&&(x1-x0)*(py-y0)-(px-x0)*(y1-y0)<0)w--;x0=x1;y0=y1}}return w}
function simplify(l,tol=.004){const n=l.length/2;if(n<4)return l;const o=[l[0],l[1]];for(let i=1;i<n;i++){const ax=o[o.length-2],ay=o[o.length-1],bx=l[2*i],by=l[2*i+1];if(Math.hypot(bx-ax,by-ay)<.01)continue;const j=(i+1)%n,cx=l[2*j],cy=l[2*j+1],dx=cx-ax,dy=cy-ay,len=Math.hypot(dx,dy);if(len>1e-9&&Math.abs((bx-ax)*dy-(by-ay)*dx)/len<tol)continue;o.push(bx,by)}
 // the first vertex may be redundant too
 if(o.length>=8){const m=o.length,ax=o[m-2],ay=o[m-1],bx=o[0],by=o[1],cx=o[2],cy=o[3],dx=cx-ax,dy=cy-ay,len=Math.hypot(dx,dy);if(len>1e-9&&Math.abs((bx-ax)*dy-(by-ay)*dx)/len<tol)o.splice(0,2)}
 return o.length>=6?o:l}
function distToLoop(px,py,l){let best=1e9;for(let i=0,j=l.length-2;i<l.length;j=i,i+=2){const x0=l[j],y0=l[j+1],dx=l[i]-x0,dy=l[i+1]-y0,L=dx*dx+dy*dy;let t=L>0?((px-x0)*dx+(py-y0)*dy)/L:0;t=t<0?0:t>1?1:t;const d=Math.hypot(px-(x0+dx*t),py-(y0+dy*t));if(d<best)best=d}return best}

/* Resolve overlapping shells into a clean union boundary (outer loops CCW, holes CW). */
function resolveLoops(loops){
 const nL=loops.length;if(nL<2)return loops;
 const bbs=loops.map(bbox),ar=loops.map(area2);let any=false;
 for(let i=0;i<nL&&!any;i++)for(let j=i+1;j<nL;j++)if(bbs[i][0]<=bbs[j][2]&&bbs[j][0]<=bbs[i][2]&&bbs[i][1]<=bbs[j][3]&&bbs[j][1]<=bbs[i][3]){any=true;break}
 if(!any)return loops;
 // edge grid
 let gx0=1e9,gy0=1e9,gx1=-1e9,gy1=-1e9;for(const b of bbs){gx0=Math.min(gx0,b[0]);gy0=Math.min(gy0,b[1]);gx1=Math.max(gx1,b[2]);gy1=Math.max(gy1,b[3])}
 const cs=Math.max(.3,Math.max(gx1-gx0,gy1-gy0)/48),gw=Math.ceil((gx1-gx0)/cs)+2,gh=Math.ceil((gy1-gy0)/cs)+2,cells=new Array(gw*gh);
 const edges=[],first=[];
 for(let k=0;k<nL;k++){first.push(edges.length);const l=loops[k],m=l.length/2;for(let i=0;i<m;i++){const j=(i+1)%m;edges.push({k,i,x0:l[2*i],y0:l[2*i+1],x1:l[2*j],y1:l[2*j+1],s:[]})}}
 edges.forEach((e,id)=>{e.id=id;const ax=Math.floor((Math.min(e.x0,e.x1)-gx0)/cs),bx=Math.floor((Math.max(e.x0,e.x1)-gx0)/cs),ay=Math.floor((Math.min(e.y0,e.y1)-gy0)/cs),by=Math.floor((Math.max(e.y0,e.y1)-gy0)/cs);for(let cy=ay;cy<=by;cy++)for(let cx=ax;cx<=bx;cx++){const c=cy*gw+cx;(cells[c]||(cells[c]=[])).push(id)}});
 const seen=new Int32Array(edges.length).fill(-1);
 for(const a of edges){const ax=Math.floor((Math.min(a.x0,a.x1)-gx0)/cs),bx=Math.floor((Math.max(a.x0,a.x1)-gx0)/cs),ay=Math.floor((Math.min(a.y0,a.y1)-gy0)/cs),by=Math.floor((Math.max(a.y0,a.y1)-gy0)/cs);
  for(let cy=ay;cy<=by;cy++)for(let cx=ax;cx<=bx;cx++){const c=cells[cy*gw+cx];if(!c)continue;for(const id of c){if(id<=a.id||seen[id]===a.id)continue;seen[id]=a.id;const b=edges[id];if(b.k===a.k)continue;
   const r1x=a.x1-a.x0,r1y=a.y1-a.y0,r2x=b.x1-b.x0,r2y=b.y1-b.y0,den=r1x*r2y-r1y*r2x;if(Math.abs(den)<1e-12)continue;
   const t=((b.x0-a.x0)*r2y-(b.y0-a.y0)*r2x)/den,u=((b.x0-a.x0)*r1y-(b.y0-a.y0)*r1x)/den;
   if(t>1e-9&&t<1-1e-9&&u>1e-9&&u<1-1e-9){const px=a.x0+r1x*t,py=a.y0+r1y*t;a.s.push({t,x:px,y:py});b.s.push({t:u,x:px,y:py})}}}}
 const out=[],chains=[];
 for(let k=0;k<nL;k++){
  const l=loops[k],m=l.length/2,ccw=ar[k]>0;let split=false;for(let i=0;i<m;i++)if(edges[first[k]+i].s.length){split=true;break}
  const keep=(mx,my)=>{const w=windingAt(mx,my,loops,bbs,k),wl=w+(ccw?1:0),wr=w+(ccw?0:-1);return(wl>0)!==(wr>0)};
  if(!split){if(keep((l[0]+l[2])/2,(l[1]+l[3])/2))out.push(l);continue}
  const pts=[];for(let i=0;i<m;i++){const e=edges[first[k]+i];pts.push({x:e.x0,y:e.y0,s:false});e.s.sort((p,q)=>p.t-q.t);for(const s of e.s)pts.push({x:s.x,y:s.y,s:true})}
  const S=[];pts.forEach((p,i)=>{if(p.s)S.push(i)});
  for(let q=0;q<S.length;q++){const a=S[q],b=S[(q+1)%S.length],P=pts.length,nx=pts[(a+1)%P];if(!keep((pts[a].x+nx.x)/2,(pts[a].y+nx.y)/2))continue;
   const ch=[];let i=a;for(;;){ch.push(pts[i].x,pts[i].y);if(i===b&&ch.length>2)break;i=(i+1)%P;if(ch.length>P*2+4)break}chains.push(ch)}
 }
 if(chains.length){
  const key=(x,y)=>Math.round(x*1e4)+','+Math.round(y*1e4),starts=new Map(),used=new Uint8Array(chains.length);
  chains.forEach((c,i)=>{const k=key(c[0],c[1]);(starts.get(k)||starts.set(k,[]).get(k)).push(i)});
  for(let i=0;i<chains.length;i++){if(used[i])continue;used[i]=1;const pts=chains[i].slice(),sk=key(pts[0],pts[1]);let guard=0;
   for(;;){const ex=pts[pts.length-2],ey=pts[pts.length-1],k=key(ex,ey);if(k===sk&&pts.length>2){pts.length-=2;break}
    const c=starts.get(k);let nx=-1;if(c)for(const j of c)if(!used[j]){nx=j;break}
    if(nx<0||++guard>chains.length)break;used[nx]=1;const ch=chains[nx];pts.length-=2;for(let q=0;q<ch.length;q++)pts.push(ch[q])}
   if(pts.length>=6)out.push(simplify(pts))}
 }
 return out;
}
function offsetLoop(l,d){
 const n=l.length/2;if(n<3)return null;const nx=new Float64Array(n),ny=new Float64Array(n);
 for(let i=0;i<n;i++){const j=(i+1)%n,dx=l[2*j]-l[2*i],dy=l[2*j+1]-l[2*i+1],len=Math.hypot(dx,dy)||1;nx[i]=-dy/len;ny[i]=dx/len}
 let pts=[];
 for(let i=0;i<n;i++){const p=(i+n-1)%n,k=1+nx[p]*nx[i]+ny[p]*ny[i],f=d/Math.max(k,.3);pts.push([l[2*i]+(nx[p]+nx[i])*f,l[2*i+1]+(ny[p]+ny[i])*f,l[2*i],l[2*i+1]])}
 // collapse edges that flipped direction (tiny features swallowed by the offset)
 for(let pass=0;pass<6&&pts.length>3;pass++){let changed=false;
  for(let i=0;i<pts.length&&pts.length>3;){const N=pts.length,a=pts[i],b=pts[(i+1)%N];
   if((b[0]-a[0])*(b[2]-a[2])+(b[1]-a[1])*(b[3]-a[3])<-1e-9){const p=pts[(i+N-1)%N],q=pts[(i+2)%N],d1x=a[0]-p[0],d1y=a[1]-p[1],d2x=q[0]-b[0],d2y=q[1]-b[1],den=d1x*d2y-d1y*d2x;let vx=(a[0]+b[0])/2,vy=(a[1]+b[1])/2;
    if(Math.abs(den)>1e-9){const t=((b[0]-p[0])*d2y-(b[1]-p[1])*d2x)/den,ix=p[0]+d1x*t,iy=p[1]+d1y*t;if(Math.hypot(ix-vx,iy-vy)<d*6){vx=ix;vy=iy}}
    const j=(i+1)%N;pts[i]=[vx,vy,a[2],a[3]];pts.splice(j,1);changed=true;if(j<i)i--}
   else i++}
  if(!changed)break}
 if(pts.length<3)return null;
 const o=new Array(pts.length*2);pts.forEach((p,i)=>{o[2*i]=p[0];o[2*i+1]=p[1]});
 const a0=area2(l),a1=area2(o);if(a1*a0<=0||a1>=a0)return null;
 if(a0>0){const m=o.length/2,step=Math.max(1,Math.floor(m/8));for(let i=0;i<m;i+=step)if(distToLoop(o[2*i],o[2*i+1],l)<d*.7)return null}
 return simplify(o);
}
function offsetLoops(loops,d){const out=[];for(const l of loops){const o=offsetLoop(l,d);if(o&&Math.abs(area2(o))>.05)out.push(o)}return resolveLoops(out)}

/* Scanline fill: rows at y = phase + k*step. Returns rows[k-kMin] = [x0,x1,x0,x1...] where winding > 0. */
function scanRows(loops,step,phase,kMin,kMax){
 const rows=new Array(kMax-kMin+1);
 for(const l of loops){const n=l.length;let x0=l[n-2],y0=l[n-1];
  for(let i=0;i<n;i+=2){const x1=l[i],y1=l[i+1];
   if(y0!==y1){const dir=y1>y0?1:-1,lo=Math.min(y0,y1),hi=Math.max(y0,y1);let ka=Math.ceil((lo-phase)/step),kb=Math.ceil((hi-phase)/step)-1;if(ka<kMin)ka=kMin;if(kb>kMax)kb=kMax;
    for(let k=ka;k<=kb;k++){const y=phase+k*step,x=x0+(y-y0)*(x1-x0)/(y1-y0);(rows[k-kMin]||(rows[k-kMin]=[])).push({x,d:dir})}}
   x0=x1;y0=y1}}
 for(let r=0;r<rows.length;r++){const row=rows[r];if(!row){rows[r]=[];continue}row.sort((a,b)=>a.x-b.x);const sp=[];let w=0,sx=0;for(const c of row){const was=w>0;w-=c.d;const is=w>0;if(!was&&is)sx=c.x;else if(was&&!is&&c.x-sx>1e-6)sp.push(sx,c.x)}rows[r]=sp}
 return rows;
}

/* ---------- slicing triangles into per-layer loops ---------- */
let CX=0,CY=0;
function cross(xa,ya,ha,xb,yb,hb,z){if(ha>hb){let t=xa;xa=xb;xb=t;t=ya;ya=yb;yb=t;t=ha;ha=hb;hb=t}const t=(z-ha)/(hb-ha);CX=xa+(xb-xa)*t;CY=ya+(yb-ya)*t}
function layerLoops(tris,ids,a,b,zs){
 const sx=[],sy=[],ex=[],ey=[];
 for(let q=a;q<b;q++){const t=ids[q]*9,x0=tris[t],y0=tris[t+1],h0=tris[t+2],x1=tris[t+3],y1=tris[t+4],h1=tris[t+5],x2=tris[t+6],y2=tris[t+7],h2=tris[t+8];
  const a0=h0>zs,a1=h1>zs,a2=h2>zs;if(a0===a1&&a1===a2)continue;
  const P=[];if(a0!==a1){cross(x0,y0,h0,x1,y1,h1,zs);P.push(CX,CY)}if(a1!==a2){cross(x1,y1,h1,x2,y2,h2,zs);P.push(CX,CY)}if(a2!==a0){cross(x2,y2,h2,x0,y0,h0,zs);P.push(CX,CY)}
  if(P.length<4)continue;
  const nxv=(y1-y0)*(h2-h0)-(h1-h0)*(y2-y0),nyv=(h1-h0)*(x2-x0)-(x1-x0)*(h2-h0),dot=(P[2]-P[0])*-nyv+(P[3]-P[1])*nxv;
  if(Math.abs(dot)<1e-12)continue;
  if(dot>0){sx.push(P[0]);sy.push(P[1]);ex.push(P[2]);ey.push(P[3])}else{sx.push(P[2]);sy.push(P[3]);ex.push(P[0]);ey.push(P[1])}}
 const n=sx.length,key=(x,y)=>(Math.round(x*1000)+2097152)*4194304+Math.round(y*1000)+2097152,start=new Map();
 for(let i=0;i<n;i++){const k=key(sx[i],sy[i]);let a=start.get(k);if(!a)start.set(k,a=[]);a.push(i)}
 const used=new Uint8Array(n),loops=[];
 for(let i=0;i<n;i++){if(used[i])continue;used[i]=1;const pts=[sx[i],sy[i]],sk=key(sx[i],sy[i]);let cur=i;
  for(;;){const k=key(ex[cur],ey[cur]);if(k===sk)break;pts.push(ex[cur],ey[cur]);const c=start.get(k);let nx=-1;if(c)for(const j of c)if(!used[j]){nx=j;break}if(nx<0)break;used[nx]=1;cur=nx}
  if(pts.length>=6){const l=simplify(pts);if(Math.abs(area2(l))>.02)loops.push(l)}}
 return resolveLoops(loops);
}

/* ---------- G-code writer ---------- */
const f3=v=>String(+v.toFixed(3));
class Out{
 constructor(S,M,bed){this.S=S;this.M=M;this.ox=bed[0]/2;this.oy=bed[1]/2;this.lines=[];this.e=0;this.x=0;this.y=0;this.z=0;this.F=-1;this.retracted=false;this.eTotal=0;this.time=0;this.prev=[];this.pos=[];this.col=[];this.layerEnd=[];this.havePos=false;this.perMm=0}
 setLine(lw,lh){const r=this.S.filamentDiameter/2;this.perMm=lw*lh*this.S.flow/(Math.PI*r*r)}
 feed(f){if(f!==this.F){this.F=f;return' F'+Math.round(f*60)}return''}
 retract(){if(this.retracted||!(this.S.retraction>0))return;this.e-=this.S.retraction;this.lines.push('G1 E'+f3(this.e)+' F'+Math.round(this.M.retractSpeed*60));this.F=-1;this.retracted=true;this.time+=.05}
 unretract(){if(!this.retracted)return;this.e+=this.S.retraction;this.lines.push('G1 E'+f3(this.e)+' F'+Math.round(this.M.retractSpeed*60));this.F=-1;this.retracted=false;this.time+=.05}
 travel(x,y){const d=Math.hypot(x-this.x,y-this.y);if(d<.02)return;if(d>1.2)this.retract();this.lines.push('G0 X'+f3(x+this.ox)+' Y'+f3(y+this.oy)+this.feed(this.M.travelSpeed));this.time+=d/this.M.travelSpeed+.02;this.x=x;this.y=y}
 zmove(z){this.retract();this.lines.push('G0 Z'+f3(z)+this.feed(20));this.z=z;this.time+=.05;this.F=-1}
 // extrude a polyline [x0,y0,x1,y1,...]
 path(pts,speed,type,closed){
  this.travel(pts[0],pts[1]);this.unretract();let len=0;const n=pts.length;
  const seg=(x,y)=>{const d=Math.hypot(x-this.x,y-this.y);if(d<1e-4)return;len+=d;this.e+=d*this.perMm;this.eTotal+=d*this.perMm;
   this.lines.push('G1 X'+f3(x+this.ox)+' Y'+f3(y+this.oy)+' E'+f3(this.e)+this.feed(speed));
   const c=TYPE_COLORS[type];this.pos.push(this.x,this.z,-this.y,x,this.z,-y);this.col.push(c[0],c[1],c[2],c[0],c[1],c[2]);this.x=x;this.y=y};
  for(let i=2;i<n;i+=2)seg(pts[i],pts[i+1]);if(closed)seg(pts[0],pts[1]);
  this.time+=len/Math.min(speed,Math.sqrt(this.M.accel*Math.max(len,.1)))
 }
}

const yieldNow=()=>new Promise(r=>setTimeout(r,0));

export async function sliceModel(tris,settings,machine,bed,onProgress=()=>{},ctl={}){
 const S={filamentDiameter:1.75,...DEFAULT_SETTINGS,...settings},M=machine,lh=S.layerHeight,lw=M.nozzle*1.05,nT=tris.length/9;
 if(!nT)throw new Error('Nothing to slice — add a model first.');
 let minH=1e9,maxH=-1e9,minX=1e9,maxX=-1e9,minY=1e9,maxY=-1e9;
 for(let i=0;i<nT;i++){for(let v=0;v<3;v++){const o=i*9+v*3,x=tris[o],y=tris[o+1],h=tris[o+2];if(h<minH)minH=h;if(h>maxH)maxH=h;if(x<minX)minX=x;if(x>maxX)maxX=x;if(y<minY)minY=y;if(y>maxY)maxY=y}}
 if(minH<-.05)throw new Error('Model is below the build plate.');
 const nL=Math.max(1,Math.round(maxH/lh));
 if(nL>4000)throw new Error('Too many layers — pick a larger layer height.');
 // bucket triangles by layer
 const lo=new Int32Array(nT),hi=new Int32Array(nT),cnt=new Int32Array(nL+1);
 for(let i=0;i<nT;i++){let zmin=1e9,zmax=-1e9;for(let v=0;v<3;v++){const h=tris[i*9+v*3+2];if(h<zmin)zmin=h;if(h>zmax)zmax=h}
  const a=Math.max(0,Math.ceil((zmin-EPS_Z)/lh-.5)),b=Math.min(nL-1,Math.floor((zmax-EPS_Z)/lh-.5));lo[i]=a;hi[i]=b;for(let L=a;L<=b;L++)cnt[L+1]++}
 for(let L=0;L<nL;L++)cnt[L+1]+=cnt[L];
 const ids=new Int32Array(cnt[nL]),fillp=cnt.slice(0,nL);
 for(let i=0;i<nT;i++)for(let L=lo[i];L<=hi[i];L++)ids[fillp[L]++]=i;
 // pass 1: slice
 const layers=[];let t0=performance.now();
 for(let L=0;L<nL;L++){layers.push(layerLoops(tris,ids,cnt[L],cnt[L+1],(L+.5)*lh+EPS_Z));
  if(performance.now()-t0>30){onProgress(.05+.35*L/nL,'Slicing layers');await yieldNow();t0=performance.now();if(ctl.cancelled)throw new Error('Slicing cancelled.')}}
 // pass 2: occupancy grid for top/bottom skin detection
 const pad=2,gx0=minX-pad,gy0=minY-pad,span=Math.max(maxX-minX,maxY-minY)+2*pad;
 const cell=Math.max(.8,span/150,Math.sqrt((maxX-minX+4)*(maxY-minY+4)*nL/40e6)),nx=Math.ceil((maxX-minX+2*pad)/cell)+1,ny=Math.ceil((maxY-minY+2*pad)/cell)+1;
 const filled=[];
 for(let L=0;L<nL;L++){const g=new Uint8Array(nx*ny),rows=scanRows(layers[L],cell,gy0+cell/2,0,ny-1);
  for(let r=0;r<ny;r++){const sp=rows[r];for(let s=0;s<sp.length;s+=2){const a=Math.max(0,Math.ceil((sp[s]-gx0)/cell-.5)),b=Math.min(nx-1,Math.floor((sp[s+1]-gx0)/cell-.5));for(let c=a;c<=b;c++)g[r*nx+c]=1}}
  filled.push(g);if(L%20===0){onProgress(.4+.1*L/nL,'Analysing surfaces');await yieldNow();if(ctl.cancelled)throw new Error('Slicing cancelled.')}}
 // pass 3: toolpaths + gcode
 const out=new Out(S,M,bed);out.setLine(lw,lh);
 const body=[],bN=Math.max(0,S.bottomLayers|0),tN=Math.max(0,S.topLayers|0),dens=Math.min(100,Math.max(0,S.infill))/100,allSolid=dens>=.95,sparseGap=dens>.02&&!allSolid?lw/dens:0;
 const sSpeed={outer:Math.max(15,S.printSpeed*.6),inner:S.printSpeed*.9,sparse:Math.min(M.maxSpeed,S.printSpeed*1.25),solid:S.printSpeed*.9};
 // start code
 const start=[];
 start.push('M140 S'+S.bedTemp,'M104 S'+Math.min(150,S.nozzleTemp),'G28','M190 S'+S.bedTemp,'M109 S'+S.nozzleTemp,'G90','M82','G92 E0','G0 Z2 F600');
 out.lines=start;out.e=0;out.time+=150;
 if(S.prime&&minY+bed[1]/2>14){const len=Math.min(120,bed[0]*.6),y=-bed[1]/2+6,x0=-len/2;out.setLine(lw*1.4,lh*1.2);out.lines.push(';LAYER:0','G0 X'+f3(x0+bed[0]/2)+' Y'+f3(y+bed[1]/2)+' F6000','G0 Z'+f3(lh*1.2)+' F600');out.x=x0;out.y=y;out.z=lh*1.2;out.F=-1;out.path([x0,y,x0+len,y],25,TYPE.prime,false);out.retract();out.setLine(lw,lh);out.layerEnd.push(out.pos.length/3)}
 for(let L=0;L<nL;L++){
  const z=(L+1)*lh,loops=layers[L];out.lines.push(';LAYER:'+(L+1),';Z:'+f3(z));
  out.zmove(z);const first=L===0,spd=k=>first?Math.min(25,sSpeed[k]):sSpeed[k];
  if(loops.length){
   const walls=[];let cur=loops;
   for(let w=0;w<S.walls;w++){const nx2=offsetLoops(cur,w===0?lw/2:lw);if(!nx2.length)break;walls.push(nx2);cur=nx2}
   if(!walls.length&&S.walls>0){walls.push(loops.map(l=>l))}
   // walls inner -> outer
   for(let w=walls.length-1;w>=0;w--){const pool=walls[w].slice();while(pool.length){let bi=0,bj=0,bd=1e18;pool.forEach((l,i)=>{for(let j=0;j<l.length;j+=2){const d=(l[j]-out.x)**2+(l[j+1]-out.y)**2;if(d<bd){bd=d;bi=i;bj=j}}});const l=pool.splice(bi,1)[0],r=bj?l.slice(bj).concat(l.slice(0,bj)):l;out.path(r,w===0?spd('outer'):spd('inner'),w===0?TYPE.outer:TYPE.inner,true)}}
   // infill
   const region=S.walls>0&&walls.length?offsetLoops(cur,lw*.45):loops;
   if(region.length){
    const gA=L-bN,gB=L+tN,A=gA>=0?filled[gA]:null,B=gB<nL?filled[gB]:null,ns=new Uint8Array(nx*ny);
    for(let c=0;c<ns.length;c++)ns[c]=(allSolid||!A||!A[c]||!B||!B[c])?1:0;
    const solidAt=(x,y)=>{const cx=Math.floor((x-gx0)/cell),cy=Math.floor((y-gy0)/cell);if(cx<0||cy<0||cx>=nx||cy>=ny)return true;return ns[cy*nx+cx]===1};
    const ang=(L%2?-45:45)*Math.PI/180,co=Math.cos(ang),si=Math.sin(ang),rot=region.map(l=>{const o=new Array(l.length);for(let i=0;i<l.length;i+=2){o[i]=l[i]*co+l[i+1]*si;o[i+1]=-l[i]*si+l[i+1]*co}return o});
    let vmin=1e9,vmax=-1e9;for(const l of rot)for(let i=1;i<l.length;i+=2){if(l[i]<vmin)vmin=l[i];if(l[i]>vmax)vmax=l[i]}
    const pass=(gap,wantSolid,type,speed)=>{
     const kMin=Math.ceil(vmin/gap),kMax=Math.floor(vmax/gap);if(kMax<kMin)return;const rows=scanRows(rot,gap,0,kMin,kMax),lines=[];let flip=false;
     for(let r=0;r<rows.length;r++){const v=(kMin+r)*gap,sp=rows[r],segs=[];
      for(let s=0;s<sp.length;s+=2){const a=sp[s],b=sp[s+1],n=Math.max(1,Math.ceil((b-a)/(cell*.5)));let runStart=null;
       for(let j=0;j<n;j++){const u0=a+(b-a)*j/n,u1=a+(b-a)*(j+1)/n,um=(u0+u1)/2,wx=um*co-v*si,wy=um*si+v*co,ok=solidAt(wx,wy)===wantSolid;if(ok&&runStart===null)runStart=u0;if((!ok||j===n-1)&&runStart!==null){const end=ok?u1:u0;if(end-runStart>lw*1.2)segs.push([runStart,end]);runStart=null}}}
      if(!segs.length)continue;if(flip)segs.reverse();
      for(const [a,b] of segs){const u0=flip?b:a,u1=flip?a:b;lines.push([u0*co-v*si,u0*si+v*co,u1*co-v*si,u1*si+v*co])}flip=!flip}
     for(const p of lines)out.path(p,speed,type,false)};
    if(sparseGap)pass(sparseGap,false,TYPE.sparse,spd('sparse'));
    pass(lw,true,TYPE.solid,spd('solid'));
   }
  }
  out.layerEnd.push(out.pos.length/3);out.time+=.25;
  if(L%4===0){onProgress(.5+.48*L/nL,'Generating G-code');await yieldNow();if(ctl.cancelled)throw new Error('Slicing cancelled.')}
 }
 out.retract();
 out.lines.push('G0 Z'+f3(Math.min(M.maxZ,out.z+10))+' F600','G0 X'+f3(bed[0]-8)+' Y'+f3(bed[1]-8)+' F6000','M104 S0','M140 S0','M107','M84');
 const seconds=Math.round(out.time),fil=out.eTotal,grams=fil*Math.PI*(S.filamentDiameter/2)**2*1.24e-3;
 const header=['; Generated by PRINT STUDIO · Print Lab','; PRINTLAB_MACHINE: '+M.name,'; PRINTLAB_BED: '+f3(bed[0])+' x '+f3(bed[1]),'; PRINTLAB_NOZZLE_TEMP: '+S.nozzleTemp,'; PRINTLAB_BED_TEMP: '+S.bedTemp,
  ';FLAVOR:Marlin',';TIME:'+seconds,';Filament used: '+(fil/1000).toFixed(3)+'m',';Layer height: '+lh,';LAYER_COUNT:'+nL,';MAXZ:'+f3(nL*lh),
  '; settings: walls='+S.walls+' top='+S.topLayers+' bottom='+S.bottomLayers+' infill='+S.infill+'% speed='+S.printSpeed+'mm/s'];
 onProgress(1,'Done');
 return {gcode:header.concat(out.lines).join('\n')+'\n',layers:nL,seconds,filamentMm:fil,grams,height:nL*lh,
  preview:{positions:new Float32Array(out.pos),colors:new Float32Array(out.col),layerEnd:out.layerEnd.slice(out.layerEnd.length-nL),layerCount:nL,lineStart:out.layerEnd.length-nL}};
}
export function fmtDuration(sec){sec=Math.max(0,Math.round(sec));const h=Math.floor(sec/3600),m=Math.round(sec%3600/60);return h?(m===60?h+1+'h 0m':h+'h '+m+'m'):Math.max(1,m)+'m'}
