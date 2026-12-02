/* Offcut Workshop — math & polygon helpers (polygon points are [x, y, barkFlag]) */
const sq=x=>x*x,clamp=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t,TAU=Math.PI*2;
function rng(seed){let t=seed>>>0;return()=>{t+=0x6D2B79F5;let r=Math.imul(t^(t>>>15),1|t);r^=r+Math.imul(r^(r>>>7),61|r);return((r^(r>>>14))>>>0)/4294967296;};}
function fmtIn(v,den=16){const s=v<0?'-':'';v=Math.abs(v);const n=Math.round(v*den);const w=Math.floor(n/den);let f=n%den,d=den;while(f&&f%2===0){f/=2;d/=2;}return s+(w||!f?w:'')+(f?(w?' ':'')+f+'/'+d:'')+'″';}
function frac64(v){let n=Math.round(v*64),d=64;if(!n)return'under 1/64″';while(n%2===0&&d>1){n/=2;d/=2;}return n+'/'+d+'″';}
function parseIn(s){s=String(s).replace(/[″"]|in/g,'').trim();if(!s)return NaN;let m=s.match(/^(\d+(?:\.\d+)?)\s*(?:[ -]\s*(\d+)\s*\/\s*(\d+))?$/);if(m)return +m[1]+(m[2]?m[2]/m[3]:0);m=s.match(/^(\d+)\s*\/\s*(\d+)$/);if(m)return m[1]/m[2];return NaN;}
function centroid(poly){let a=0,cx=0,cy=0;for(let i=0;i<poly.length;i++){const p=poly[i],q=poly[(i+1)%poly.length];const c=p[0]*q[1]-q[0]*p[1];a+=c;cx+=(p[0]+q[0])*c;cy+=(p[1]+q[1])*c;}a*=0.5;return{x:cx/(6*a),y:cy/(6*a),area:Math.abs(a)};}
function lineSeg(poly,px,py,dx,dy){const ts=[];for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length];const ex=b[0]-a[0],ey=b[1]-a[1];const den=dx*ey-dy*ex;if(Math.abs(den)<1e-9)continue;const t=((a[0]-px)*ey-(a[1]-py)*ex)/den,s=((a[0]-px)*dy-(a[1]-py)*dx)/den;if(s>=-1e-6&&s<=1+1e-6)ts.push(t);}if(ts.length<2)return null;return[Math.min(...ts),Math.max(...ts)];}
function clipHalf(poly,P,n,off){const out=[],N=poly.length;for(let i=0;i<N;i++){const a=poly[i],b=poly[(i+1)%N];const da=(a[0]-P.x)*n.x+(a[1]-P.y)*n.y-off,db=(b[0]-P.x)*n.x+(b[1]-P.y)*n.y-off;
 if(da>=0)out.push([a[0],a[1],(db>=0)?(a[2]||0):(a[2]||0)]);
 if((da>=0)!==(db>=0)){const t=da/(da-db);out.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,da>=0?0:(a[2]||0)]);}}
 const r=[];for(const q of out){const l=r[r.length-1];if(!l||Math.hypot(q[0]-l[0],q[1]-l[1])>1e-4)r.push(q);else l[2]=q[2];}
 if(r.length>2&&Math.hypot(r[0][0]-r[r.length-1][0],r[0][1]-r[r.length-1][1])<1e-4)r.pop();return r.length>=3?r:null;}
function inDist(poly,x,y){const c=centroid(poly);let m=1e9;for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length];const dx=b[0]-a[0],dy=b[1]-a[1],len=Math.hypot(dx,dy);if(len<1e-9)continue;let nx=dy/len,ny=-dx/len;if(nx*((a[0]+b[0])/2-c.x)+ny*((a[1]+b[1])/2-c.y)<0){nx=-nx;ny=-ny;}m=Math.min(m,-((x-a[0])*nx+(y-a[1])*ny));}return m;}
function pdims(poly){let a=1e9,b=-1e9,c=1e9,d=-1e9;for(const q of poly){a=Math.min(a,q[0]);b=Math.max(b,q[0]);c=Math.min(c,q[1]);d=Math.max(d,q[1]);}return{L:b-a,W:d-c,x0:a,x1:b,y0:c,y1:d};}
function circlePoly(cx,cy,r,n){n=n||Math.max(28,Math.min(72,Math.round(r*14)));const a=[];for(let i=0;i<n;i++){const t=i/n*TAU;a.push([cx+Math.cos(t)*r,cy+Math.sin(t)*r,0]);}return a;}
function nearestVertex(poly,x,y){let bi=-1,bd=1e9;for(let i=0;i<poly.length;i++){const d=Math.hypot(poly[i][0]-x,poly[i][1]-y);if(d<bd){bd=d;bi=i;}}return{i:bi,d:bd};}
function cornerAngle(poly,i){const N=poly.length,V=poly[i],P=poly[(i-1+N)%N],Q=poly[(i+1)%N];const ux=P[0]-V[0],uy=P[1]-V[1],vx=Q[0]-V[0],vy=Q[1]-V[1];return Math.acos(clamp((ux*vx+uy*vy)/(Math.hypot(ux,uy)*Math.hypot(vx,vy)),-1,1));}
function roundCorner(poly,i,r){const N=poly.length,V=poly[i],P=poly[(i-1+N)%N],Q=poly[(i+1)%N];
 const l1=Math.hypot(P[0]-V[0],P[1]-V[1]),l2=Math.hypot(Q[0]-V[0],Q[1]-V[1]);const u1=[(P[0]-V[0])/l1,(P[1]-V[1])/l1],u2=[(Q[0]-V[0])/l2,(Q[1]-V[1])/l2];
 const th=Math.acos(clamp(u1[0]*u2[0]+u1[1]*u2[1],-1,1));if(th>3.05)return null;const t=r/Math.tan(th/2);if(t>Math.min(l1,l2)*.98)return null;
 let bx=u1[0]+u2[0],by=u1[1]+u2[1];const bl=Math.hypot(bx,by);bx/=bl;by/=bl;const dC=r/Math.sin(th/2),C=[V[0]+bx*dC,V[1]+by*dC];
 const T1=[V[0]+u1[0]*t,V[1]+u1[1]*t],T2=[V[0]+u2[0]*t,V[1]+u2[1]*t];let a1=Math.atan2(T1[1]-C[1],T1[0]-C[0]),a2=Math.atan2(T2[1]-C[1],T2[0]-C[0]);let da=a2-a1;while(da>Math.PI)da-=TAU;while(da<-Math.PI)da+=TAU;
 const n=Math.max(4,Math.round(Math.abs(da)*r*5)),arc=[];for(let k=0;k<=n;k++){const a=a1+da*k/n;arc.push([C[0]+Math.cos(a)*r,C[1]+Math.sin(a)*r,0]);}arc[arc.length-1][2]=V[2]||0;
 return poly.slice(0,i).concat(arc,poly.slice(i+1));}
function roundness(poly){if(poly.length<20)return 0;const c=centroid(poly);let mn=1e9,mx=0;for(const q of poly){const d=Math.hypot(q[0]-c.x,q[1]-c.y);mn=Math.min(mn,d);mx=Math.max(mx,d);}return mx-mn<.06*mx?mx*2:0;}
function miterCount(poly){let n=0;const N=poly.length;for(let i=0;i<N;i++){const a=poly[i],b=poly[(i+1)%N];const L=Math.hypot(b[0]-a[0],b[1]-a[1]);if(L<.3)continue;const g=Math.atan2(Math.abs(b[1]-a[1]),Math.abs(b[0]-a[0]))*180/Math.PI;if(g>40&&g<50)n++;}return n;}
function arcCount(poly){if(roundness(poly))return 0;const N=poly.length;
 let c=0,cur=0;const sh=poly.map((a,i)=>{const b=poly[(i+1)%N];return Math.hypot(b[0]-a[0],b[1]-a[1])<.9;});const start=sh.indexOf(false);if(start<0)return 0;for(let k=1;k<=N;k++){const s=sh[(start+k)%N];if(s)cur++;else{if(cur>=3)c++;cur=0;}}return c;}
