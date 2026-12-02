/* Layer Shift — geometry helpers + file input: SVG (vector), STL / OBJ / 3MF (3D meshes) */
(function(g){
'use strict';
const LS=g.LS=g.LS||{};
const G=LS.geo={};
const PI=Math.PI;

/* ---------- polygon helpers ---------- */
G.area=p=>{let a=0;for(let i=0;i<p.length;i++){const q=p[(i+1)%p.length];a+=p[i][0]*q[1]-q[0]*p[i][1]}return a/2};
G.bbox=polys=>{let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;polys.forEach(p=>p.forEach(q=>{if(q[0]<x0)x0=q[0];if(q[0]>x1)x1=q[0];if(q[1]<y0)y0=q[1];if(q[1]>y1)y1=q[1]}));return{x0,y0,x1,y1,w:x1-x0,h:y1-y0}};
G.inside=(pt,p)=>{let c=false;for(let i=0,j=p.length-1;i<p.length;j=i++){const a=p[i],b=p[j];if((a[1]>pt[1])!==(b[1]>pt[1])&&pt[0]<(b[0]-a[0])*(pt[1]-a[1])/(b[1]-a[1])+a[0])c=!c}return c};
/* offset polygon into the material (d>0 shrinks). outer polygons CCW, holes CW. Returns [] if collapsed */
G.offset=function(p,d){
 const n=p.length;if(n<3)return[];const s=G.area(p)>=0?1:-1,out=[];
 for(let i=0;i<n;i++){
  const a=p[(i+n-1)%n],b=p[i],c=p[(i+1)%n];
  let e1x=b[0]-a[0],e1y=b[1]-a[1],l1=Math.hypot(e1x,e1y),e2x=c[0]-b[0],e2y=c[1]-b[1],l2=Math.hypot(e2x,e2y);
  if(l1<1e-9||l2<1e-9)continue;
  // left normals, flipped for CW polygons so they always point into the material
  const n1x=-e1y/l1*s*s,n1y=e1x/l1*s*s,n2x=-e2y/l2*s*s,n2y=e2x/l2*s*s;
  // for CW polygons (holes) left normal already points into material; for CCW also. (s*s=1)
  let mx=n1x+n2x,my=n1y+n2y;const k=1+(n1x*n2x+n1y*n2y);
  if(k<.2){mx=n1x;my=n1y;out.push([b[0]+mx*d,b[1]+my*d]);continue}
  let f=1/k;const ml=Math.hypot(mx*f,my*f);if(ml>2.2)f*=2.2/ml;
  out.push([b[0]+mx*f*d,b[1]+my*f*d]);
 }
 if(out.length<3)return[];
 const a2=G.area(out);if(Math.abs(a2)<.2||(a2>=0)!==(s>0))return[];
 return out};
/* scanline infill: polygons (even-odd), spacing, angle (deg) -> array of [x0,y0,x1,y1] */
G.hatch=function(polys,spacing,angle,phase){
 const th=angle*PI/180,c=Math.cos(th),s=Math.sin(th);
 const R=polys.map(p=>p.map(q=>[q[0]*c+q[1]*s,-q[0]*s+q[1]*c]));
 const bb=G.bbox(R);if(!isFinite(bb.y0))return[];
 const segs=[];let k0=Math.ceil((bb.y0-(phase||0))/spacing),flip=false;
 for(let y=k0*spacing+(phase||0);y<=bb.y1;y+=spacing){
  const xs=[];
  R.forEach(p=>{for(let i=0;i<p.length;i++){const a=p[i],b=p[(i+1)%p.length];if((a[1]<=y&&b[1]>y)||(b[1]<=y&&a[1]>y)){xs.push(a[0]+(y-a[1])/(b[1]-a[1])*(b[0]-a[0]))}}});
  xs.sort((a,b)=>a-b);
  const row=[];for(let i=0;i+1<xs.length;i+=2)if(xs[i+1]-xs[i]>.3)row.push([xs[i],xs[i+1]]);
  if(flip)row.reverse();
  row.forEach(r=>{const a=flip?r[1]:r[0],b=flip?r[0]:r[1];segs.push([a*c-y*s,a*s+y*c,b*c-y*s,b*s+y*c])});
  flip=!flip;
 }
 return segs};
/* classify loops by nesting parity: even depth -> outer (CCW), odd -> hole (CW) */
G.classify=function(loops){
 const out=[];
 loops=loops.filter(l=>l.length>=3&&Math.abs(G.area(l))>1e-4);
 loops.forEach((l,i)=>{let depth=0;const t=l[0];loops.forEach((o,j)=>{if(i!==j&&Math.abs(G.area(o))>Math.abs(G.area(l))&&G.inside(t,o))depth++});
  const a=G.area(l);const wantCCW=depth%2===0;out.push((a>0)===wantCCW?l:l.slice().reverse())});
 return out};
G.rdp=function(p,eps){if(p.length<3)return p;const keep=new Array(p.length).fill(false);keep[0]=keep[p.length-1]=true;const st=[[0,p.length-1]];
 while(st.length){const[a,b]=st.pop();let md=0,mi=-1;const A=p[a],B=p[b],dx=B[0]-A[0],dy=B[1]-A[1],L=Math.hypot(dx,dy)||1e-9;
  for(let i=a+1;i<b;i++){const d=Math.abs((p[i][0]-A[0])*dy-(p[i][1]-A[1])*dx)/L;if(d>md){md=d;mi=i}}
  if(md>eps&&mi>0){keep[mi]=true;st.push([a,mi],[mi,b])}}
 return p.filter((_,i)=>keep[i])};

/* ---------- SVG ---------- */
const UNIT={mm:1,cm:10,in:25.4,pt:25.4/72,pc:25.4/6,px:25.4/96,'':25.4/96};
function mul(m,n){return[m[0]*n[0]+m[2]*n[1],m[1]*n[0]+m[3]*n[1],m[0]*n[2]+m[2]*n[3],m[1]*n[2]+m[3]*n[3],m[0]*n[4]+m[2]*n[5]+m[4],m[1]*n[4]+m[3]*n[5]+m[5]]}
function parseTransform(s){let m=[1,0,0,1,0,0];if(!s)return m;const re=/(matrix|translate|scale|rotate|skewX|skewY)\s*\(([^)]*)\)/g;let r;
 while((r=re.exec(s))){const v=r[2].split(/[\s,]+/).filter(x=>x!=='').map(Number);let t;
  switch(r[1]){case'matrix':t=v.slice(0,6);break;case'translate':t=[1,0,0,1,v[0]||0,v[1]||0];break;case'scale':t=[v[0],0,0,v.length>1?v[1]:v[0],0,0];break;
   case'rotate':{const a=(v[0]||0)*PI/180,c=Math.cos(a),s2=Math.sin(a);t=[c,s2,-s2,c,0,0];if(v.length>2)t=mul(mul([1,0,0,1,v[1],v[2]],t),[1,0,0,1,-v[1],-v[2]]);break}
   case'skewX':t=[1,0,Math.tan((v[0]||0)*PI/180),1,0,0];break;default:t=[1,Math.tan((v[0]||0)*PI/180),0,1,0,0]}
  m=mul(m,t)}return m}
const ap=(m,x,y)=>[m[0]*x+m[2]*y+m[4],m[1]*x+m[3]*y+m[5]];
function arcPts(x1,y1,rx,ry,phi,fa,fs,x2,y2){
 if(!rx||!ry)return[[x2,y2]];rx=Math.abs(rx);ry=Math.abs(ry);const p=phi*PI/180,c=Math.cos(p),s=Math.sin(p);
 const dx=(x1-x2)/2,dy=(y1-y2)/2,x1p=c*dx+s*dy,y1p=-s*dx+c*dy;let l=x1p*x1p/(rx*rx)+y1p*y1p/(ry*ry);if(l>1){const sq=Math.sqrt(l);rx*=sq;ry*=sq}
 const sg=fa===fs?-1:1,num=rx*rx*ry*ry-rx*rx*y1p*y1p-ry*ry*x1p*x1p,den=rx*rx*y1p*y1p+ry*ry*x1p*x1p,co=sg*Math.sqrt(Math.max(0,num/den));
 const cxp=co*rx*y1p/ry,cyp=-co*ry*x1p/rx,cx=c*cxp-s*cyp+(x1+x2)/2,cy=s*cxp+c*cyp+(y1+y2)/2;
 const ang=(ux,uy,vx,vy)=>{const d=Math.atan2(ux*vy-uy*vx,ux*vx+uy*vy);return d};
 const th1=Math.atan2((y1p-cyp)/ry,(x1p-cxp)/rx);let dth=ang((x1p-cxp)/rx,(y1p-cyp)/ry,(-x1p-cxp)/rx,(-y1p-cyp)/ry);
 if(!fs&&dth>0)dth-=2*PI;else if(fs&&dth<0)dth+=2*PI;
 const n=Math.max(8,Math.ceil(Math.abs(dth)/(PI/16))),out=[];
 for(let i=1;i<=n;i++){const t=th1+dth*i/n;out.push([c*rx*Math.cos(t)-s*ry*Math.sin(t)+cx,s*rx*Math.cos(t)+c*ry*Math.sin(t)+cy])}return out}
function bez(pts,n){const out=[];for(let i=1;i<=n;i++){const t=i/n;let a=pts.map(p=>p.slice());while(a.length>1){const b=[];for(let j=0;j<a.length-1;j++)b.push([a[j][0]+(a[j+1][0]-a[j][0])*t,a[j][1]+(a[j+1][1]-a[j][1])*t]);a=b}out.push(a[0])}return out}
/* returns array of subpaths {pts:[[x,y]..],closed} in user units */
function parsePathD(d){
 const toks=d.match(/[a-zA-Z]|-?\d*\.?\d+(?:e[-+]?\d+)?/gi)||[];let i=0,cmd='',x=0,y=0,sx=0,sy=0,pc=null,pq=null;const subs=[];let cur=null;
 const num=()=>parseFloat(toks[i++]);
 const flag=()=>{const t=toks[i++];return t==='1'||t==='1.0'?1:0};
 const begin=(X,Y)=>{cur={pts:[[X,Y]],closed:false};subs.push(cur)};
 while(i<toks.length){
  if(/[a-zA-Z]/.test(toks[i]))cmd=toks[i++];
  const rel=cmd===cmd.toLowerCase(),C=cmd.toUpperCase();
  if(C==='Z'){if(cur){cur.closed=true;x=sx;y=sy}pc=pq=null;continue}
  if(C==='M'){let X=num(),Y=num();if(rel){X+=x;Y+=y}x=sx=X;y=sy=Y;begin(x,y);cmd=rel?'l':'L';pc=pq=null;continue}
  if(!cur)begin(x,y);
  const lenApprox=(pts)=>{let L=0;for(let k=0;k<pts.length-1;k++)L+=Math.hypot(pts[k+1][0]-pts[k][0],pts[k+1][1]-pts[k][1]);return L};
  if(C==='L'){let X=num(),Y=num();if(rel){X+=x;Y+=y}cur.pts.push([X,Y]);x=X;y=Y;pc=pq=null}
  else if(C==='H'){let X=num();if(rel)X+=x;cur.pts.push([X,y]);x=X;pc=pq=null}
  else if(C==='V'){let Y=num();if(rel)Y+=y;cur.pts.push([x,Y]);y=Y;pc=pq=null}
  else if(C==='C'||C==='S'){let x1,y1;if(C==='C'){x1=num();y1=num();if(rel){x1+=x;y1+=y}}else{x1=pc?2*x-pc[0]:x;y1=pc?2*y-pc[1]:y}
   let x2=num(),y2=num(),X=num(),Y=num();if(rel){x2+=x;y2+=y;X+=x;Y+=y}
   const P=[[x,y],[x1,y1],[x2,y2],[X,Y]];bez(P,Math.min(64,Math.max(8,Math.ceil(lenApprox(P)/ (Math.abs(1)*4))))).forEach(q=>cur.pts.push(q));pc=[x2,y2];pq=null;x=X;y=Y}
  else if(C==='Q'||C==='T'){let x1,y1;if(C==='Q'){x1=num();y1=num();if(rel){x1+=x;y1+=y}}else{x1=pq?2*x-pq[0]:x;y1=pq?2*y-pq[1]:y}
   let X=num(),Y=num();if(rel){X+=x;Y+=y}const P=[[x,y],[x1,y1],[X,Y]];bez(P,Math.min(48,Math.max(8,Math.ceil(lenApprox(P)/4)))).forEach(q=>cur.pts.push(q));pq=[x1,y1];pc=null;x=X;y=Y}
  else if(C==='A'){const rx=num(),ry=num(),ph=num(),fa=flag(),fs=flag();let X=num(),Y=num();if(rel){X+=x;Y+=y}arcPts(x,y,rx,ry,ph,fa,fs,X,Y).forEach(q=>cur.pts.push(q));x=X;y=Y;pc=pq=null}
  else{i++}
 }
 return subs}
function attrs(s){const o={},re=/([\w:-]+)\s*=\s*("([^"]*)"|'([^']*)')/g;let r;while((r=re.exec(s)))o[r[1]]=r[3]!==undefined?r[3]:r[4];
 if(o.style)o.style.split(';').forEach(kv=>{const p=kv.split(':');if(p.length>1&&o[p[0].trim()]===undefined)o[p[0].trim()]=p[1].trim()});return o}
/* text -> {shapes:[{subs:[{pts,closed}],fill,stroke,evenodd}],w,h} coordinates in mm, y up */
LS.parseSVG=function(text){
 const tagRe=/<(\/?)([a-zA-Z][\w:-]*)([^>]*?)(\/?)>/g;let r;
 const stack=[{m:[1,0,0,1,0,0],fill:'#000000',stroke:'none'}];let root=null;const raw=[];
 while((r=tagRe.exec(text))){
  const close=r[1]==='/',name=r[2].toLowerCase(),a=attrs(r[3]),self=r[4]==='/';
  if(close){if(name==='g'||name==='svg'||name==='a'||name==='symbol')stack.pop();continue}
  const top=stack[stack.length-1];
  const m=mul(top.m,parseTransform(a.transform));
  const st={m,fill:a.fill!==undefined?a.fill:top.fill,stroke:a.stroke!==undefined?a.stroke:top.stroke,evenodd:(a['fill-rule']||top.evenodd)==='evenodd'||top.evenodd===true};
  if(name==='svg'){if(!root){root=a;
     let vb=a.viewBox?a.viewBox.split(/[\s,]+/).map(Number):null;
     const un=v=>{if(v===undefined)return null;const mm=/^\s*([-\d.]+)\s*([a-z%]*)/.exec(v);if(!mm)return null;return mm[2]==='%'?null:parseFloat(mm[1])*(UNIT[mm[2]]!==undefined?UNIT[mm[2]]:UNIT.px)};
     root._w=un(a.width);root._h=un(a.height);root._vb=vb}
    if(!self)stack.push(Object.assign({},st,{m:top.m}));continue}
  if(name==='g'||name==='a'||name==='symbol'){if(!self)stack.push(st);continue}
  if(name==='defs'||name==='style'||name==='title'||name==='desc'||name==='metadata'){continue}
  let subs=null;
  if(name==='path'&&a.d)subs=parsePathD(a.d);
  else if(name==='rect'){const x=+a.x||0,y=+a.y||0,w=+a.width,h=+a.height,rx=Math.min(+a.rx||+a.ry||0,w/2);
   if(w>0&&h>0){if(rx>0){const d=`M${x+rx} ${y}H${x+w-rx}A${rx} ${rx} 0 0 1 ${x+w} ${y+rx}V${y+h-rx}A${rx} ${rx} 0 0 1 ${x+w-rx} ${y+h}H${x+rx}A${rx} ${rx} 0 0 1 ${x} ${y+h-rx}V${y+rx}A${rx} ${rx} 0 0 1 ${x+rx} ${y}Z`;subs=parsePathD(d)}else subs=[{pts:[[x,y],[x+w,y],[x+w,y+h],[x,y+h]],closed:true}]}}
  else if(name==='circle'||name==='ellipse'){const cx=+a.cx||0,cy=+a.cy||0,rx=name==='circle'?+a.r:+a.rx,ry=name==='circle'?+a.r:+a.ry;if(rx>0&&ry>0){const n=Math.max(24,Math.ceil(Math.max(rx,ry)*.6)),pts=[];for(let k=0;k<n;k++){const t=k/n*2*PI;pts.push([cx+rx*Math.cos(t),cy+ry*Math.sin(t)])}subs=[{pts,closed:true}]}}
  else if(name==='line')subs=[{pts:[[+a.x1||0,+a.y1||0],[+a.x2||0,+a.y2||0]],closed:false}];
  else if(name==='polyline'||name==='polygon'){const v=(a.points||'').trim().split(/[\s,]+/).map(Number);const pts=[];for(let k=0;k+1<v.length;k+=2)pts.push([v[k],v[k+1]]);if(pts.length>1)subs=[{pts,closed:name==='polygon'}]}
  if(subs){subs=subs.map(s=>({pts:s.pts.map(q=>ap(m,q[0],q[1])),closed:s.closed})).filter(s=>s.pts.length>1);if(subs.length)raw.push({subs,fill:st.fill,stroke:st.stroke,evenodd:!!st.evenodd})}
  if(!self&&name!=='path'&&false)stack.push(st);
 }
 if(!root)root={};
 // overall scale: viewBox -> width/height
 let sx=UNIT.px,sy=UNIT.px,ox=0,oy=0,H;
 const bbAll=G.bbox(raw.flatMap(s=>s.subs.map(q=>q.pts)));
 if(root._vb&&root._vb.length===4){const vb=root._vb;const w=root._w||vb[2]*UNIT.px,h=root._h||vb[3]*UNIT.px;sx=w/vb[2];sy=h/vb[3];const k=Math.min(sx,sy);if(root._w&&root._h){sx=sy=k}else if(root._w){sy=sx}else if(root._h){sx=sy}ox=vb[0];oy=vb[1];H=vb[3]*sy}
 else{ox=0;oy=0;H=isFinite(bbAll.y1)?bbAll.y1*sy:100}
 raw.forEach(s=>s.subs.forEach(sb=>{sb.pts=sb.pts.map(q=>[(q[0]-ox)*sx,H-(q[1]-oy)*sy])}));
 const shapes=raw.filter(s=>s.fill!=='none'||s.stroke!=='none');
 const bb=G.bbox(shapes.flatMap(s=>s.subs.map(q=>q.pts)));
 return{shapes,w:bb.w,h:bb.h,bbox:bb,count:shapes.length}};
/* filled closed shapes -> polygons (outer CCW / holes CW) ; strokes -> open polylines */
LS.svgToPolys=function(svg,flatten){
 const loops=[],open=[];
 svg.shapes.forEach(s=>{
  const filled=s.fill!=='none'&&s.fill!=='transparent';
  s.subs.forEach(sb=>{if(sb.closed||filled&&G.area(sb.pts)!==0&&s.subs.length>0&&(sb.closed||dist(sb.pts[0],sb.pts[sb.pts.length-1])<.2)){if(filled||s.stroke==='none')loops.push(sb.pts.slice(0,sb.closed?undefined:-1).slice());else open.push(sb.pts)}else open.push(sb.pts)});
 });
 return{polys:G.classify(loops.map(l=>dedupe(l))),open}};
function dist(a,b){return Math.hypot(a[0]-b[0],a[1]-b[1])}
function dedupe(p){const o=[];p.forEach(q=>{if(!o.length||dist(o[o.length-1],q)>.01)o.push(q)});if(o.length>2&&dist(o[0],o[o.length-1])<.01)o.pop();return o}
/* centre a set of polygons at 0,0 and scale to given max dimension (mm); 0 = keep */
LS.fitPolys=function(polys,open,targetMax){
 const bb=G.bbox(polys.concat(open||[]));const k=targetMax>0?targetMax/Math.max(bb.w,bb.h,1e-6):1;
 const cx=(bb.x0+bb.x1)/2,cy=(bb.y0+bb.y1)/2,f=p=>p.map(q=>[(q[0]-cx)*k,(q[1]-cy)*k]);
 return{polys:polys.map(f),open:(open||[]).map(f),w:bb.w*k,h:bb.h*k,k}};

/* ---------- 3D MESH FILES ---------- */
LS.mesh={};
LS.mesh.parseSTL=function(buf){
 const dv=new DataView(buf);
 if(buf.byteLength>=84){const n=dv.getUint32(80,true);if(84+n*50===buf.byteLength){const t=new Float32Array(n*9);let o=84;for(let i=0;i<n;i++){o+=12;for(let k=0;k<9;k++){t[i*9+k]=dv.getFloat32(o,true);o+=4}o+=2}return t}}
 const txt=new TextDecoder().decode(buf),re=/vertex\s+([-+\d.eE]+)\s+([-+\d.eE]+)\s+([-+\d.eE]+)/g,v=[];let r;while((r=re.exec(txt)))v.push(+r[1],+r[2],+r[3]);
 return new Float32Array(v)};
LS.mesh.parseOBJ=function(txt){const V=[],T=[];txt.split(/\r?\n/).forEach(l=>{
  if(l[0]==='v'&&l[1]===' '){const p=l.trim().split(/\s+/);V.push([+p[1],+p[2],+p[3]])}
  else if(l[0]==='f'&&l[1]===' '){const p=l.trim().split(/\s+/).slice(1).map(s=>{let i=parseInt(s.split('/')[0],10);return i<0?V.length+i:i-1});for(let k=1;k+1<p.length;k++)T.push(V[p[0]],V[p[k]],V[p[k+1]])}});
 const t=new Float32Array(T.length*3);T.forEach((p,i)=>{t[i*3]=p[0];t[i*3+1]=p[1];t[i*3+2]=p[2]});return t};
LS.mesh.parsePLY=function(txt){const lines=txt.split(/\r?\n/);let nv=0,nf=0,i=0;for(;i<lines.length;i++){const l=lines[i];if(/^element vertex/.test(l))nv=+l.split(' ')[2];if(/^element face/.test(l))nf=+l.split(' ')[2];if(l.trim()==='end_header'){i++;break}}
 const V=[];for(let k=0;k<nv;k++){const p=lines[i++].trim().split(/\s+/).map(Number);V.push([p[0],p[1],p[2]])}const T=[];for(let k=0;k<nf;k++){const p=lines[i++].trim().split(/\s+/).map(Number);const n=p[0];for(let j=1;j+1<n;j++)T.push(V[p[1]],V[p[1+j]],V[p[2+j]])}
 const t=new Float32Array(T.length*3);T.forEach((p,j)=>{t[j*3]=p[0];t[j*3+1]=p[1];t[j*3+2]=p[2]});return t};
/* minimal zip reader for 3MF (uses DecompressionStream) */
LS.mesh.parse3MF=async function(buf){
 const u=new Uint8Array(buf),dv=new DataView(buf);let eocd=-1;for(let i=u.length-22;i>=0;i--)if(dv.getUint32(i,true)===0x06054b50){eocd=i;break}
 if(eocd<0)throw new Error('Not a valid 3MF/zip');
 const n=dv.getUint16(eocd+10,true);let p=dv.getUint32(eocd+16,true);const files=[];
 for(let i=0;i<n;i++){const method=dv.getUint16(p+10,true),csz=dv.getUint32(p+20,true),nl=dv.getUint16(p+28,true),el=dv.getUint16(p+30,true),cl=dv.getUint16(p+32,true),off=dv.getUint32(p+42,true);
  const name=new TextDecoder().decode(u.subarray(p+46,p+46+nl));files.push({name,method,csz,off});p+=46+nl+el+cl}
 const V=[],T=[];
 for(const f of files.filter(f=>/\.model$/i.test(f.name))){
  const lh=f.off,nl=dv.getUint16(lh+26,true),el=dv.getUint16(lh+28,true),ds=lh+30+nl+el;let data=u.subarray(ds,ds+f.csz),txt;
  if(f.method===0)txt=new TextDecoder().decode(data);
  else{const ds2=new DecompressionStream('deflate-raw');const w=ds2.writable.getWriter();w.write(data);w.close();txt=await new Response(ds2.readable).text()}
  const objRe=/<object\b[\s\S]*?<\/object>/g;let om;
  while((om=objRe.exec(txt))){const body=om[0],vs=[],re1=/<vertex\s+x="([^"]+)"\s+y="([^"]+)"\s+z="([^"]+)"/g;let r;while((r=re1.exec(body)))vs.push([+r[1],+r[2],+r[3]]);
   const re2=/<triangle\s+v1="(\d+)"\s+v2="(\d+)"\s+v3="(\d+)"/g;while((r=re2.exec(body)))T.push(vs[+r[1]],vs[+r[2]],vs[+r[3]])}
 }
 const t=new Float32Array(T.length*3);T.forEach((q,i)=>{if(q){t[i*3]=q[0];t[i*3+1]=q[1];t[i*3+2]=q[2]}});return t};
/* load any 3D file from a File object / {name,arrayBuffer} */
LS.mesh.load=async function(name,buf){
 const ext=(name.split('.').pop()||'').toLowerCase();
 if(ext==='stl')return LS.mesh.parseSTL(buf);
 if(ext==='obj')return LS.mesh.parseOBJ(new TextDecoder().decode(buf));
 if(ext==='ply')return LS.mesh.parsePLY(new TextDecoder().decode(buf));
 if(ext==='3mf')return LS.mesh.parse3MF(buf);
 throw new Error('Unsupported 3D format .'+ext+' (use STL, OBJ, PLY or 3MF)')};
/* prepare: rotate (deg per axis), scale uniform, centre xy, min z=0 -> custom model */
LS.mesh.prepare=function(tris,opts){
 opts=opts||{};const t=new Float32Array(tris),n=t.length/3;
 const rx=(opts.rx||0)*PI/180,ry=(opts.ry||0)*PI/180,rz=(opts.rz||0)*PI/180,cx=Math.cos(rx),sx=Math.sin(rx),cy=Math.cos(ry),sy=Math.sin(ry),cz=Math.cos(rz),sz=Math.sin(rz),k=opts.scale||1;
 for(let i=0;i<n;i++){let x=t[i*3],y=t[i*3+1],z=t[i*3+2],a,b;
  b=y*cx-z*sx;a=y*sx+z*cx;y=b;z=a;
  a=x*cy+z*sy;b=-x*sy+z*cy;x=a;z=b;
  a=x*cz-y*sz;b=x*sz+y*cz;x=a;y=b;
  t[i*3]=x*k;t[i*3+1]=y*k;t[i*3+2]=z*k}
 let x0=1e9,y0=1e9,z0=1e9,x1=-1e9,y1=-1e9,z1=-1e9;
 for(let i=0;i<n;i++){const x=t[i*3],y=t[i*3+1],z=t[i*3+2];if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;if(z<z0)z0=z;if(z>z1)z1=z}
 const mx=(x0+x1)/2,my=(y0+y1)/2;
 for(let i=0;i<n;i++){t[i*3]-=mx;t[i*3+1]-=my;t[i*3+2]-=z0}
 const nt=n/3,bs=1,H=z1-z0,nb=Math.max(1,Math.ceil(H/bs)+1),buckets=Array.from({length:nb},()=>[]);
 for(let f=0;f<nt;f++){const za=t[f*9+2],zb=t[f*9+5],zc=t[f*9+8];const lo=Math.floor(Math.min(za,zb,zc)/bs),hi=Math.floor(Math.max(za,zb,zc)/bs);for(let b=Math.max(0,lo);b<=Math.min(nb-1,hi);b++)buckets[b].push(f)}
 return{type:'mesh',tris:t,nt,h:H,dims:[x1-x0,y1-y0,H],buckets,bs}};
LS.meshSection=function(m,z){
 z+=1e-4;const b=Math.min(m.buckets.length-1,Math.max(0,Math.floor(z/m.bs)));const t=m.tris,segs=[];
 for(const f of m.buckets[b]){
  const o=f*9;let za=t[o+2],zb=t[o+5],zc=t[o+8];
  const above=[za>z,zb>z,zc>z];const c=above[0]+above[1]+above[2];if(c===0||c===3)continue;
  const pts=[];const V=[[t[o],t[o+1],za],[t[o+3],t[o+4],zb],[t[o+6],t[o+7],zc]];
  for(let e=0;e<3;e++){const A=V[e],B=V[(e+1)%3];if((A[2]>z)!==(B[2]>z)){const k=(z-A[2])/(B[2]-A[2]);pts.push([A[0]+(B[0]-A[0])*k,A[1]+(B[1]-A[1])*k])}}
  if(pts.length===2)segs.push(pts)}
 // chain segments (undirected, tolerance 1e-3)
 const key=p=>Math.round(p[0]*1000)+','+Math.round(p[1]*1000),adj=new Map();
 segs.forEach((s,i)=>{[0,1].forEach(e=>{const k=key(s[e]);if(!adj.has(k))adj.set(k,[]);adj.get(k).push([i,e])})});
 const used=new Array(segs.length).fill(false),loops=[];
 for(let i=0;i<segs.length;i++){if(used[i])continue;used[i]=true;const loop=[segs[i][0],segs[i][1]];let end=segs[i][1],guard=0;
  while(guard++<100000){const lst=adj.get(key(end))||[];let nxt=null;for(const[j,e]of lst){if(!used[j]){nxt=[j,e];break}}if(!nxt)break;used[nxt[0]]=true;const other=segs[nxt[0]][1-nxt[1]];loop.push(other);end=other}
  if(loop.length>3&&dist(loop[0],loop[loop.length-1])<.02){loop.pop();loops.push(loop)}}
 return G.classify(loops)};

/* ---------- custom model registry ---------- */
let customN=0;
LS.addCustom=function(name,model){
 const id='custom-'+(++customN);model.name=name;model.custom=true;model.blurb=model.blurb||'Imported by you';
 LS.MODELS[id]=model;LS.MODEL_IDS=Object.keys(LS.MODELS);return id};
LS.addMeshModel=function(name,tris,opts){const m=LS.mesh.prepare(tris,opts);m.src=tris;m.opts=opts||{};return LS.addCustom(name,m)};
/* extrude SVG polygons to a height (3D printers) */
LS.addSvgExtrude=function(name,svg,height,maxDim){
 const sp=LS.svgToPolys(svg),fit=LS.fitPolys(sp.polys,[],maxDim);
 if(!fit.polys.length)throw new Error('This SVG has no closed filled shapes to extrude');
 const polys=fit.polys;const id=LS.addCustom(name,{type:'ext',polys:()=>polys,h:height,svg:true,dims:[fit.w,fit.h,height]});return id};
/* section handler extension */
const baseSection=LS.section;
LS.section=function(id,z){const m=LS.MODELS[id];if(m&&m.type==='mesh')return LS.meshSection(m,z);return baseSection(id,z)};
LS.modelMass=(id,infill)=>{const m=LS.MODELS[id];let v=0,steps=Math.max(1,Math.min(60,Math.round(m.h/(m.h>40?m.h/40:1))));for(let i=0;i<steps;i++){const s=LS.section(id,(i+.5)*m.h/steps);let a=0;s.forEach(p=>a+=G.area(p));v+=Math.abs(a)*m.h/steps}return v*(0.35+0.65*(infill==null?.2:infill))/1000};

/* ---------- sample vector art (SVG strings) ---------- */
LS.SAMPLES={
 star:{name:'Star',svg:'<svg xmlns="http://www.w3.org/2000/svg" width="60mm" height="60mm" viewBox="0 0 60 60"><path d="M30 3 L37 22 L57 23 L41 36 L47 56 L30 44 L13 56 L19 36 L3 23 L23 22 Z" fill="#e0a020" stroke="none"/></svg>'},
 heart:{name:'Heart',svg:'<svg xmlns="http://www.w3.org/2000/svg" width="60mm" height="55mm" viewBox="0 0 60 55"><path d="M30 52 C10 36 2 26 2 16 C2 7 9 2 16 2 C22 2 27 5 30 11 C33 5 38 2 44 2 C51 2 58 7 58 16 C58 26 50 36 30 52 Z" fill="#d03050"/></svg>'},
 gear:{name:'Gear with hole',svg:'<svg xmlns="http://www.w3.org/2000/svg" width="60mm" height="60mm" viewBox="0 0 60 60"><path fill-rule="evenodd" fill="#667" d="M30 4 L34 4 L35 9 L40 11 L44 8 L48 11 L50 16 L47 20 L49 25 L54 26 L56 30 L54 34 L49 35 L47 40 L50 44 L48 49 L44 52 L40 49 L35 51 L34 56 L30 56 L26 56 L25 51 L20 49 L16 52 L12 49 L10 44 L13 40 L11 35 L6 34 L4 30 L6 26 L11 25 L13 20 L10 16 L12 11 L16 8 L20 11 L25 9 L26 4 Z M30 20 A10 10 0 1 0 30 40 A10 10 0 1 0 30 20 Z"/></svg>'},
 tag:{name:'Gift tag',svg:'<svg xmlns="http://www.w3.org/2000/svg" width="70mm" height="40mm" viewBox="0 0 70 40"><path fill-rule="evenodd" fill="#3a8" d="M8 2 H62 Q68 2 68 8 V32 Q68 38 62 38 H8 L2 20 Z M12 20 A3 3 0 1 0 18 20 A3 3 0 1 0 12 20 Z"/></svg>'},
 text:{name:'Block letters "LS"',svg:'<svg xmlns="http://www.w3.org/2000/svg" width="70mm" height="40mm" viewBox="0 0 70 40"><path fill="#222" d="M4 4 H12 V30 H28 V36 H4 Z"/><path fill="#222" d="M62 4 H36 V20 H54 V30 H36 V36 H62 V16 H44 V10 H62 Z"/></svg>'}
};
})(typeof window!=='undefined'?window:global);

/* ---------- scaled copies of any model (slicer scale %) ---------- */
(function(g){
 const LS=g.LS;
 LS.cloneScaled=function(id,k){
  const m=LS.MODELS[id];if(!m||Math.abs(k-1)<1e-3)return id;
  const c={name:m.name+' ('+Math.round(k*100)+'%)',custom:true,tmp:true,blurb:m.blurb,h:m.h*k,type:m.type};
  if(m.type==='ext'){const base=m.polys;c.polys=()=>base().map(p=>p.map(q=>[q[0]*k,q[1]*k]));c.tempTower=m.tempTower}
  else if(m.type==='rev'){c.r=z=>m.r(z/k)*k;c.wall=(m.wall||0)*k}
  else if(m.type==='tor'){c.R=m.R*k;c.rr=m.rr*k}
  else if(m.type==='mesh'){const o=Object.assign({},m.opts||{});o.scale=(o.scale||1)*k;const n=LS.mesh.prepare(m.src,o);n.src=m.src;n.opts=o;Object.assign(c,n)}
  c.dims=m.dims?m.dims.map(v=>v*k):null;
  const nid='tmp-'+id+'-'+Math.round(k*1000);LS.MODELS[nid]=c;return nid};
})(typeof window!=='undefined'?window:global);
