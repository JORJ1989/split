/* Layer Shift — slicers & G-code generators (FDM / DED / sheet toolpaths, resin / powder / jetting layer scripts, CNC, cutter) */
(function(g){
'use strict';
const LS=g.LS,G=LS.geo,PI=Math.PI;
const f3=n=>(Math.round(n*1000)/1000).toString();
const f2=n=>(Math.round(n*100)/100).toString();
const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const rotateTo=(pts,p)=>{let bi=0,bd=1e18;pts.forEach((q,i)=>{const d=(q[0]-p[0])**2+(q[1]-p[1])**2;if(d<bd){bd=d;bi=i}});return pts.slice(bi).concat(pts.slice(0,bi))};

/* ---------- default slicer settings for a machine/material ---------- */
LS.fdmCfg=function(mc,mat){
 const ender=/Ender-2/.test(mc.name),n=mc.nozzle||.4,big=mc.eng!=='fdm';
 const sp=ender?{p:45,f:20,t:100}:(mc.vmax||100)>=300?{p:150,f:50,t:300}:{p:80,f:30,t:150};
 const lh=Math.round(n*.5*100)/100;
 const c={lh,lh1:lh,w:+(n*1.05).toFixed(2),walls:2,top:4,bot:4,infill:.2,vPrint:sp.p,vFirst:sp.f,vTravel:sp.t,tN:mat&&mat.tn?mat.tn:200,tB:mat&&mat.tb?mat.tb:60,fan:100,retLen:ender?5:.8,retSpd:ender?40:30,zhop:0,flow:1,skirt:2,filD:mc.fil||1.75,flavor:'fdm',minRet:2};
 if(mat&&mat.tn){c.fan=mat.enc===2?0:mat.tn<=225?100:mat.tn<=250?50:30;if(mat.flex>=2){c.vPrint=Math.min(c.vPrint,25);c.retLen=Math.min(c.retLen,1)}}
 return c};
/* ---------- toolpath slicer (FDM/FFF, DED beads, sheet-lamination contours) ---------- */
LS.slicePath=function(id,mc,cfg){
 const M=LS.MODELS[id],H=M.h,w=cfg.w,lh=cfg.lh,lh1=cfg.lh1||cfg.lh;
 const flavor=cfg.flavor||'fdm',N=Math.max(1,Math.round((H-lh1)/lh)+1);
 const out=[],P=s=>out.push(s);
 const ox=cfg.ox!=null?cfg.ox:mc.vol[0]/2,oy=cfg.oy!=null?cfg.oy:mc.vol[1]/2;
 const zTop=i=>lh1+i*lh,zMid=i=>Math.min(H-1e-3,i===0?lh1/2:zTop(i)-lh/2);
 const secs=[],area=[];
 for(let i=0;i<N;i++){const s=LS.section(id,zMid(i));secs.push(s);let a=0;s.forEach(p=>a+=G.area(p));area.push(a)}
 const filA=Math.PI*(cfg.filD/2)**2;
 let x=0,y=0,z=0,ret=false,time=0,fil=0,cut=0,lines=0,feat='';
 const stats={layers:N,warn:[]};
 // bounds check
 const bb0=G.bbox(secs[0].length?secs[0]:[[[0,0]]]);
 if(bb0.w>mc.vol[0]-2||bb0.h>mc.vol[1]-2||H>mc.vol[2])stats.warn.push('Model ('+f2(bb0.w)+'×'+f2(bb0.h)+'×'+f2(H)+' mm) does not fit the build volume '+mc.vol.join('×')+' mm');
 const hdr=['; Layer Shift slicer 2.0 — '+(flavor==='fdm'?'FDM/FFF':flavor==='ded'?'DED bead':'sheet contour')+' toolpath','; machine: '+mc.name,'; model: '+M.name,'; layer height: '+lh+' mm (first '+lh1+'), line width: '+w+' mm','; walls: '+cfg.walls+', top/bottom: '+cfg.top+'/'+cfg.bot+', infill: '+Math.round(cfg.infill*100)+'%','; nozzle temp: '+cfg.tN+' C, bed: '+cfg.tB+' C, flow: '+cfg.flow];
 hdr.forEach(P);
 const lay=(i)=>'; layer height '+lh;
 /* start code */
 if(flavor==='fdm'){
  const isE2=/Ender-2/.test(mc.name);
  if(cfg.tB>0)P('M140 S'+cfg.tB);
  if(cfg.tN>0)P('M104 S'+Math.min(cfg.tN,150));
  P('M105');if(cfg.tB>0)P('M190 S'+cfg.tB);P('M109 S'+cfg.tN);
  P('G28 ; home all axes');P('G90 ; absolute positioning');P('M83 ; relative extrusion');P('G92 E0');
  P('G1 Z5 F1200');
  // prime line along the left edge
  const pl=Math.min(80,mc.vol[1]-30);
  P('G1 X3 Y10 F3000');P('G1 Z'+f3(Math.max(.28,lh1+.08))+' F600');
  const pe=(pl*(.45*.28)*1.0)/filA;
  P('G1 X3 Y'+f3(10+pl)+' E'+f3(pe)+' F1200 ; prime line');P('G1 X3.6 F3000');P('G1 X3.6 Y10 E'+f3(pe)+' F1200');
  P('G1 E-'+f3(cfg.retLen)+' F2400');ret=true;P('G1 Z2 F600');
  x=3.6;y=10;z=2;
 }else if(flavor==='ded'){
  P('G21 G90');P('M3 S0 ; shield gas on');P('G28');z=10;
 }else{P('G21 G90');P('G28');z=5}
 const ltime=(d,v)=>{time+=d/Math.max(.1,v)+.0025};
 const travel=(tx,ty,tz)=>{
  const d=Math.hypot(tx-x,ty-y);
  if(d<.01&&(tz==null||tz===z))return;
  if(flavor==='fdm'&&d>cfg.minRet&&!ret&&cfg.retLen>0){P('G1 E-'+f3(cfg.retLen)+' F'+Math.round(cfg.retSpd*60));ret=true;time+=cfg.retLen/cfg.retSpd}
  if(cfg.zhop&&ret&&flavor==='fdm')P('G1 Z'+f3(z+cfg.zhop)+' F600');
  if(flavor!=='fdm'&&flavor!=='ded'&&lasing){P('M5 ; laser off');lasing=false}
  if(flavor==='ded'&&arc){P('M5 ; arc off');arc=false}
  P('G0 X'+f3(tx+ox)+' Y'+f3(ty+oy)+(tz!=null?' Z'+f3(tz):'')+' F'+Math.round(cfg.vTravel*60));
  ltime(d,cfg.vTravel);x=tx;y=ty;if(tz!=null)z=tz;
  if(cfg.zhop&&ret&&flavor==='fdm')P('G1 Z'+f3(z)+' F600');
 };
 let lasing=false,arc=false,curH=lh;
 const draw=(tx,ty,v)=>{
  const d=Math.hypot(tx-x,ty-y);if(d<.005)return;
  if(flavor==='fdm'){
   if(ret){P('G1 E'+f3(cfg.retLen)+' F'+Math.round(cfg.retSpd*60));ret=false;time+=cfg.retLen/cfg.retSpd}
   const A=(w-curH)*curH+PI*(curH/2)**2,e=d*A*cfg.flow/filA;fil+=e;
   P('G1 X'+f3(tx+ox)+' Y'+f3(ty+oy)+' E'+f3(e)+' F'+Math.round(v*60));
  }else if(flavor==='ded'){
   if(!arc){P('M3 S'+(cfg.power||180)+' ; arc on');arc=true}
   const e=d*(w*curH)*cfg.flow/(PI*(cfg.filD/2)**2);fil+=e;P('G1 X'+f3(tx+ox)+' Y'+f3(ty+oy)+' E'+f3(e)+' F'+Math.round(v*60));
  }else{
   if(!lasing){P('M3 S'+(cfg.power||200)+' ; laser on');lasing=true}
   P('G1 X'+f3(tx+ox)+' Y'+f3(ty+oy)+' F'+Math.round(v*60));cut+=d}
  ltime(d,v);x=tx;y=ty;lines++};
 /* skirt */
 const bb=G.bbox(secs[0]);
 z=lh1;curH=lh1;
 if(flavor!=='sheet'&&cfg.skirt>0&&bb.w>0){
  P(';TYPE:SKIRT');
  if(flavor==='fdm')P('G1 Z'+f3(z)+' F600');else P('G0 Z'+f3(z));
  for(let k=0;k<cfg.skirt;k++){const o=5+k*w,rect=[[bb.x0-o,bb.y0-o],[bb.x1+o,bb.y0-o],[bb.x1+o,bb.y1+o],[bb.x0-o,bb.y1+o]];
   const start=rect[0];travel(start[0],start[1]);rect.slice(1).concat([rect[0]]).forEach(q=>draw(q[0],q[1],cfg.vFirst))}
 }
 for(let i=0;i<N;i++){
  const zt=zTop(i),h=i===0?lh1:lh;curH=h;
  P(';LAYER:'+i);
  if(flavor==='fdm'&&M.tempTower&&Math.floor(zt/10)!==Math.floor((zt-h)/10)||(flavor==='fdm'&&M.tempTower&&i===0)){const band=Math.min(4,Math.floor((zt-h/2)/10));P('M104 S'+(cfg.tN+10-5*band)+' ; temperature band '+band)}
  if(flavor==='fdm'&&i===1&&cfg.fan>0)P('M106 S'+Math.round(cfg.fan*2.55));
  if(flavor==='fdm')P('G1 Z'+f3(zt)+' F600');else P('G0 Z'+f3(zt));
  z=zt;
  const sec=secs[i],v1=i===0?cfg.vFirst:null;
  const vOut=v1||cfg.vPrint*.6,vIn=v1||cfg.vPrint,vInf=v1||cfg.vPrint;
  // solid layer test (top / bottom skins by area change)
  const up=Math.min(N-1,i+cfg.top),dn=Math.max(0,i-cfg.bot);
  const solid=flavor==='ded'?true:(i<cfg.bot||i>=N-cfg.top||area[up]<area[i]*.92||area[dn]<area[i]*.92||cfg.infill>=.99);
  const isTop=i>=N-cfg.top||area[up]<area[i]*.92;
  const loops=[];
  sec.forEach(p=>{const L=[];for(let k=0;k<cfg.walls;k++){const o=G.offset(p,w*(k+.5));if(o.length)L.push({pts:o,k})}
   L.sort((a,b)=>b.k-a.k);L.forEach(l=>loops.push(l))});
  // order loops by proximity
  const remaining=loops.slice(),ordered=[];let cur=[x-ox,y-oy];
  while(remaining.length){let bi=0,bd=1e18;remaining.forEach((l,j)=>{const d=dist(l.pts[0],cur)+(l.k===0?4:0);if(d<bd){bd=d;bi=j}});const l=remaining.splice(bi,1)[0];l.pts=rotateTo(l.pts,cur);ordered.push(l);cur=l.pts[0]}
  // inner walls first then outer: keep within each polygon group; simple global ordering is fine
  ordered.forEach(l=>{P(l.k===0?';TYPE:WALL-OUTER':';TYPE:WALL-INNER');const pts=l.pts;travel(pts[0][0],pts[0][1]);const v=l.k===0?vOut:vIn;for(let q=1;q<pts.length;q++)draw(pts[q][0],pts[q][1],v);draw(pts[0][0],pts[0][1],v)});
  // infill
  if(flavor!=='sheet'&&cfg.walls*w*2<1e5){
   const inner=[];sec.forEach(p=>{const o=G.offset(p,w*(cfg.walls-.1));if(o.length)inner.push(o)});
   if(inner.length){
    const dens=solid?.98:Math.max(.04,cfg.infill),sp=w/dens,ang=(i%2===0)?45:135;
    const segs=G.hatch(inner,sp,ang,0);
    if(segs.length){P(solid?(isTop?';TYPE:SKIN':';TYPE:SOLID-INFILL'):';TYPE:FILL');
     segs.forEach(s=>{if(dist([x-ox,y-oy],[s[0],s[1]])>.001)travel(s[0],s[1]);draw(s[2],s[3],solid&&isTop?cfg.vPrint*.6:vInf)})}
   }
  }
 }
 /* end code */
 P(';END');
 if(flavor==='fdm'){
  P('G1 E-'+f3(cfg.retLen)+' F2400');P('G91');P('G1 Z5 F600');P('G90');
  P('M104 S0');P('M140 S0');P('M107');P('G1 X'+f3(mc.vol[0]/2)+' Y'+f3(mc.vol[1]-5)+' F3000 ; present bed');P('M84 X Y E');
 }else{P(flavor==='ded'?'M5':'M5');P('G0 Z'+f3(z+20));P('G0 X0 Y0');P('M30')}
 stats.time=time+(flavor==='fdm'?(cfg.tB>0?150:30):0);stats.filamentMm=fil;stats.grams=flavor==='fdm'?fil*filA/1000*((cfg.dens||1.24)):fil*(PI*(cfg.filD/2)**2)/1000*(cfg.dens||7.8);stats.lines=out.length;
 stats.cutMm=cut;stats.solid=null;
 return{gcode:out.join('\n'),stats}};

/* ---------- layer scripts for non-toolpath 3D processes ---------- */
/* Returns {gcode,stats}. cfg: params from the UI; mat: material. */
LS.PROC={ // process parameter defaults and ranges per engine
 resin:{params:[['layer','Layer height (mm)',.01,.15,.05,.01],['expo','Normal exposure (s)',.5,12,null,.1],['bottom','Bottom layers',2,10,5,1],['bexpo','Bottom exposure (s)',10,80,30,1],['lift','Lift distance (mm)',3,10,6,.5],['liftSpd','Lift speed (mm/min)',60,300,120,10]],file:'sliced layer archive (.pwmx / .goo / .ctb) — shown here as a G-code-style layer script'},
 sls:{params:[['layer','Layer thickness (µm)',60,150,100,10],['laser','Laser power (W)',10,60,null,1],['scan','Scan speed (mm/s)',1500,6000,3500,100],['hatch','Hatch spacing (mm)',.1,.35,.2,.01],['bedT','Part-bed temperature (°C)',null,null,null,1]],file:'SLS scan vectors (vendor binary) — shown as a layer script'},
 lpbf:{params:[['layer','Layer thickness (µm)',20,80,null,5],['laser','Laser power (W)',100,600,null,10],['scan','Scan speed (mm/s)',300,2000,null,50],['hatch','Hatch spacing (mm)',.06,.2,.11,.01],['o2','Chamber O₂ limit (ppm)',100,5000,1000,100]],file:'EOS/SLM job (.sli/.slm/.eosprint) — shown as a layer script'},
 mjf:{params:[['layer','Layer thickness (µm)',60,120,80,10],['agent','Fusing agent density (%)',50,120,100,5],['lamp','Fusing lamp power (%)',60,120,100,5]],file:'HP .3mf job — shown as a layer script'},
 binder:{params:[['layer','Layer thickness (µm)',30,300,null,10],['sat','Binder saturation (%)',30,120,80,5],['cure','Layer drying time (s)',1,20,6,1]],file:'binder-jet build file — shown as a layer script'},
 jet:{params:[['layer','Layer thickness (µm)',14,100,30,2],['mode','Mode (1 = high quality, 3 = fast)',1,3,2,1]],file:'PolyJet / MJP build file — shown as a layer script'}
};
LS.procDefaults=function(mc,mat){
 const eng=mc.eng,o={};
 if(eng==='resin'){o.layer=(mat.layer||50)/1000;o.expo=mat.expo;o.bottom=5;o.bexpo=Math.round(mat.expo*10);o.lift=6;o.liftSpd=120}
 else if(eng==='powder'){const m=mat;if(m.sub==='polymer'&&m.proc==='sls'){o.layer=m.layer;o.laser=30;o.scan=3500;o.hatch=.2;o.bedT=m.tfuse}
  else if(m.proc==='mjf'){o.layer=m.layer;o.agent=100;o.lamp=100}
  else{o.layer=m.layer;o.laser=m.laser;o.scan=m.scan;o.hatch=.11;o.o2=1000}}
 else if(eng==='binder'){o.layer=mat.layer;o.sat=80;o.cure=6}
 else if(eng==='jet'){o.layer=30;o.mode=2}
 return o};
LS.genLayerScript=function(id,mc,mat,cfg){
 const M=LS.MODELS[id],eng=mc.eng,sub=mc.sub;
 const lt=eng==='resin'?cfg.layer:(cfg.layer||50)/1000;
 const N=Math.max(1,Math.round(M.h/lt));const out=[],P=s=>out.push(s);
 let time=0;const kind=eng==='powder'?(mc.flags.includes('mjf')?'mjf':sub==='metal'?'lpbf':'sls'):eng;
 P('; Layer Shift layer script — '+mc.name);P('; model: '+M.name+'   material: '+mat.name);P(';LAYERS:'+N);P('; layer thickness: '+f3(lt)+' mm');
 if(kind==='resin'){P('; exposure '+cfg.expo+' s, bottom '+cfg.bottom+' x '+cfg.bexpo+' s');P('G21 G90');P('G28 Z0')}
 else if(kind==='sls'){P('; laser '+cfg.laser+' W, scan '+cfg.scan+' mm/s, hatch '+cfg.hatch+' mm, bed '+cfg.bedT+' C');P('G21');P('M104 S'+cfg.bedT+' ; preheat part bed');P('M109 S'+cfg.bedT)}
 else if(kind==='lpbf'){P('; laser '+cfg.laser+' W, scan '+cfg.scan+' mm/s, hatch '+cfg.hatch+' mm, O2 limit '+cfg.o2+' ppm');P('G21');P('M7 ; argon purge');P('M109 S80 ; build-plate preheat')}
 else if(kind==='mjf'){P('; fusing agent '+cfg.agent+'%, lamp '+cfg.lamp+'%');P('G21');P('M104 S170');P('M109 S170')}
 else if(kind==='binder'){P('; binder saturation '+cfg.sat+'%, dry '+cfg.cure+' s');P('G21');P('M3 ; heaters on')}
 else{P('; mode '+cfg.mode);P('G21');P('M3 ; UV lamps on')}
 for(let i=0;i<N;i++){
  const z=(i+1)*lt,sec=LS.section(id,Math.min(M.h-1e-3,(i+.5)*lt));let a=0;sec.forEach(p=>a+=G.area(p));a=Math.max(0,a);
  P(';LAYER:'+i);
  let t=0;
  if(kind==='resin'){const ex=i<cfg.bottom?cfg.bexpo:cfg.expo;P('M6054 "'+(i+1)+'.png" ; show mask');P('M106 S255 ; UV on');P('G4 P'+Math.round(ex*1000)+' ; exposure');P('M106 S0');P('G1 Z'+f3(z+cfg.lift)+' F'+cfg.liftSpd+' ; peel + lift');P('G1 Z'+f3(z)+' F'+(cfg.liftSpd*1.5)+' ; return');
   t=ex+cfg.lift/(cfg.liftSpd/60)+cfg.lift/(cfg.liftSpd*1.5/60)+2}
  else if(kind==='sls'||kind==='lpbf'){const sc=a/(cfg.scan*cfg.hatch);const rec=kind==='lpbf'?9:7;P('G1 Z'+f3(z)+' F300 ; lower platform');P('M7 ; recoat');P('G4 P'+Math.round(rec*1000)+' ; recoater pass');P('M3 S'+cfg.laser+' ; laser on');P('G4 P'+Math.round(sc*1000)+' ; scan '+f2(a)+' mm2');P('M5');t=sc+rec+3}
  else if(kind==='mjf'){const pass=a/4000+6;P('G1 Z'+f3(z)+' F300');P('M7 ; recoat');P('G4 P'+Math.round(pass*1000)+' ; print + fuse pass');t=pass+4}
  else if(kind==='binder'){const pass=a/6000*(cfg.sat/80)+4+cfg.cure;P('G1 Z'+f3(z)+' F300');P('M7 ; spread powder');P('G4 P'+Math.round(pass*1000)+' ; jet binder + dry');t=pass+3}
  else{const pass=a/3000*(cfg.mode===1?2:cfg.mode===3?.6:1)+3;P('G1 Z'+f3(z)+' F300');P('G4 P'+Math.round(pass*1000)+' ; jet + UV cure');t=pass+2}
  time+=t;
 }
 P(';END');P(kind==='resin'?'G1 Z100 F300':'M5');P('M30');
 return{gcode:out.join('\n'),stats:{time,layers:N,lines:out.length,grams:LS.modelMass(id,.9)*(mat.dens||1.1)}}};

/* ---------- CNC ---------- */
LS.CNC_TOOLS=[{id:'flat3',name:'3.175 mm (1/8") flat end mill, 2-flute',d:3.175,fl:2,type:'flat'},{id:'flat6',name:'6 mm flat end mill, 2-flute',d:6,fl:2,type:'flat'},{id:'comp6',name:'6 mm compression bit',d:6,fl:2,type:'flat'},
 {id:'vbit60',name:'60° V-bit',d:6.35,fl:2,type:'vbit',angle:60},{id:'ball3',name:'3 mm ball-nose',d:3,fl:2,type:'ball'},{id:'drill3',name:'3 mm drill',d:3,fl:2,type:'drill'},{id:'face25',name:'25 mm surfacing bit',d:25,fl:2,type:'flat'}];
LS.cncDefaults=function(mc,mat,toolId){
 const t=LS.CNC_TOOLS.find(x=>x.id===toolId)||LS.CNC_TOOLS[1];
 let rpm=Math.round(Math.min(mc.rpmMax,Math.max(6000,mat.vc*1000/(PI*t.d)))/500)*500;
 const chip=mat.chip*(t.d/6)**.6*(mc.rig<=1?.5:mc.rig===2?.8:1);
 let feed=Math.round(rpm*t.fl*chip/50)*50;feed=Math.max(100,Math.min(mc.feedMax,feed));
 const sd=Math.round(Math.min(t.d*(mat.cls==='metal'?.15:mat.cls==='wood'||mat.cls==='plastic'?.7:.4),4)*100)/100;
 return{tool:t.id,rpm,feed,plunge:Math.round(feed*.4/50)*50,stepdown:sd,stepover:.45,depth:3,safe:5,tabs:true,stockT:12}};
LS.cncPolys=function(job){
 // returns {polys,open,points}
 const k=job.kind;
 if(job.svg){const sp=LS.svgToPolys(job.svg),fit=LS.fitPolys(sp.polys,sp.open,job.maxDim||60);return{polys:fit.polys,open:fit.open,points:[]}}
 if(job.id==='cnc-pocket'){const c=[];for(let i=0;i<64;i++){const a=i/64*PI*2;c.push([Math.cos(a)*30,Math.sin(a)*30])}return{polys:[c],open:[],points:[]}}
 if(job.id==='cnc-profile'){return{polys:[[[-40,-25],[40,-25],[40,25],[-40,25]],(()=>{const c=[];for(let i=0;i<32;i++){const a=-i/32*PI*2;c.push([Math.cos(a)*4-30,Math.sin(a)*4])}return c})(),(()=>{const c=[];for(let i=0;i<32;i++){const a=-i/32*PI*2;c.push([Math.cos(a)*4+30,Math.sin(a)*4])}return c})()],open:[],points:[]}}
 if(job.id==='cnc-drill'){const pts=[];for(let i=0;i<4;i++)for(let j=0;j<4;j++)pts.push([-30+i*20,-30+j*20]);return{polys:[],open:[],points:pts}}
 if(job.id==='cnc-sign'){// stroke letters "LAYER"
  const L=[[[0,10],[0,0],[6,0]],[[0,0],[3,10],[6,0]],[[1,4],[5,4]],[[0,10],[3,5],[6,10]],[[3,5],[3,0]],[[6,0],[0,0],[0,5],[5,5],[0,5],[0,10],[6,10]],[[0,0],[0,10],[5,10],[6,8],[6,6],[5,5],[0,5]],[[2,5],[6,0]]];
  const parts=[[L[0]],[L[1],L[2]],[L[3],L[4]],[L[5]],[L[6],L[7]]];const open=[];parts.forEach((letter,li)=>letter.forEach(path=>open.push(path.map(q=>[q[0]+li*9-20,q[1]-5]))));
  return{polys:[],open,points:[]}}
 if(job.id==='cnc-surface'){return{polys:[[[-40,-30],[40,-30],[40,30],[-40,30]]],open:[],points:[],surface:true}}
 return{polys:[],open:[],points:[]}};
LS.genCNC=function(job,mc,mat,cfg){
 const t=LS.CNC_TOOLS.find(x=>x.id===cfg.tool)||LS.CNC_TOOLS[1],r=t.d/2;
 const geo=LS.cncPolys(job);const out=[],P=s=>out.push(s);
 let x=0,y=0,z=cfg.safe,time=0,cutLen=0;const stats={warn:[]};
 const kind=job.kind||({'cnc-pocket':'pocket','cnc-profile':'profile','cnc-drill':'drill','cnc-sign':'engrave','cnc-surface':'surface'})[job.id]||'pocket';
 P('; Layer Shift CNC post — '+mc.name+' (GRBL-style)');P('; operation: '+kind+'   material: '+mat.name);P('; tool: '+t.name+'   rpm '+cfg.rpm+'   feed '+cfg.feed+' mm/min   plunge '+cfg.plunge+'   depth '+cfg.depth+'   stepdown '+cfg.stepdown);
 P('G21 G90 G17 G54');P('T1 M6 ; tool change: '+t.name);P('M3 S'+cfg.rpm);P('G4 P2 ; spindle spin-up');P('G0 Z'+cfg.safe);
 const rapid=(nx,ny)=>{P('G0 Z'+cfg.safe);P('G0 X'+f3(nx)+' Y'+f3(ny));time+=dist([x,y],[nx,ny])/ (mc.feedMax*.5/60)+.2;x=nx;y=ny;z=cfg.safe};
 const plunge=(zz)=>{P('G1 Z'+f3(zz)+' F'+cfg.plunge);time+=Math.abs(z-zz)/(cfg.plunge/60);z=zz};
 const cutTo=(nx,ny)=>{P('G1 X'+f3(nx)+' Y'+f3(ny)+' F'+cfg.feed);const d=dist([x,y],[nx,ny]);time+=d/(cfg.feed/60);cutLen+=d;x=nx;y=ny};
 const passes=[];for(let d=cfg.stepdown;;d+=cfg.stepdown){if(d>=cfg.depth-1e-6){passes.push(cfg.depth);break}passes.push(d)}
 const loopPath=(pts,zz,closed)=>{rapid(pts[0][0],pts[0][1]);plunge(-zz);for(let i=1;i<pts.length;i++)cutTo(pts[i][0],pts[i][1]);if(closed)cutTo(pts[0][0],pts[0][1])};
 if(kind==='pocket'||kind==='surface'){
  let loops=[];geo.polys.forEach(p=>{let o=G.offset(p,r*1.0);let k=0;while(o.length&&k<80){loops.push(o);o=G.offset(o,t.d*cfg.stepover);k++}});
  if(kind==='surface'){loops=[];const bb=G.bbox(geo.polys);let ydir=1;for(let yy=bb.y0+r;yy<bb.y1;yy+=t.d*cfg.stepover){loops.push(ydir>0?[[bb.x0,yy],[bb.x1,yy]]:[[bb.x1,yy],[bb.x0,yy]]);ydir*=-1}loops.open=true}
  if(!loops.length)stats.warn.push('The pocket is smaller than the tool.');
  passes.forEach(d=>{P('; --- pass to Z-'+f2(d));loops.forEach(l=>{loopPath(l,d,!loops.open)})});
 }else if(kind==='profile'){
  const polys=geo.polys.slice();const holes=polys.filter(p=>G.area(p)<0),outs=polys.filter(p=>G.area(p)>0);
  const order=holes.concat(outs);
  passes.forEach((d,pi)=>{P('; --- pass to Z-'+f2(d));order.forEach(p=>{const o=G.offset(p,-r);if(!o.length)return;
   const last=pi===passes.length-1,tabH=cfg.tabs&&last&&G.area(p)>0?Math.min(1.5,cfg.depth*.4):0;
   if(!tabH){loopPath(o,d,true);return}
   // tabs on the final pass
   let per=0;for(let i=0;i<o.length;i++)per+=dist(o[i],o[(i+1)%o.length]);const pitch=per/4,tabLen=5;
   rapid(o[0][0],o[0][1]);plunge(-d);let s=0,inTab=false;
   for(let i=1;i<=o.length;i++){const a=o[i-1],b=o[i%o.length],dd=dist(a,b);
    const tb=(s%pitch)>pitch-tabLen;if(tb&&!inTab){P('G1 Z'+f3(-d+tabH)+' F'+cfg.plunge);z=-d+tabH;inTab=true}else if(!tb&&inTab){P('G1 Z'+f3(-d)+' F'+cfg.plunge);z=-d;inTab=false}
    cutTo(b[0],b[1]);s+=dd}
   if(inTab){P('G1 Z'+f3(-d)+' F'+cfg.plunge);z=-d}
  })})
 }else if(kind==='engrave'){
  const paths=geo.open.concat(geo.polys.map(p=>p.concat([p[0]])));
  const dep=Math.min(cfg.depth,t.type==='vbit'?3:cfg.depth);P('; engrave depth '+dep);paths.forEach(p=>{if(p.length<2)return;loopPath(p,dep,false)});
 }else if(kind==='drill'){
  geo.points.forEach(pt=>{rapid(pt[0],pt[1]);let d=0;while(d<cfg.depth-1e-6){d=Math.min(cfg.depth,d+Math.max(1,t.d));plunge(-d);P('G0 Z'+f3(-d+1)+' ; peck retract');z=-d+1}})
 }
 P('M5');P('G0 Z'+cfg.safe);P('G0 X0 Y0');P('M30');
 const rpmOk=cfg.rpm<=mc.rpmMax;if(!rpmOk)stats.warn.push('Spindle limited to '+mc.rpmMax+' rpm');
 if(cfg.feed>mc.feedMax)stats.warn.push('Feed above machine max');
 stats.time=time+10;stats.cutMm=cutLen;stats.lines=out.length;stats.kind=kind;
 return{gcode:out.join('\n'),stats,geo}};

/* ---------- cutter (Cricut-style) ---------- */
LS.CUT_STAR=(()=>{const p=[];for(let i=0;i<10;i++){const a=-PI/2+i/10*PI*2,r=i%2?10:25;p.push([Math.cos(a)*r,Math.sin(a)*r])}return p})();
LS.cutShapes=function(job){
 if(job.svg){const sp=LS.svgToPolys(job.svg),fit=LS.fitPolys(sp.polys,sp.open,job.maxDim||70);return{cut:fit.polys.concat(fit.open),score:[]}}
 if(job.id==='cut-star')return{cut:[LS.CUT_STAR],score:[]};
 if(job.id==='cut-card')return{cut:[[[-50,-35],[50,-35],[50,35],[-50,35]]],score:[[[0,-35],[0,35]]]};
 if(job.id==='cut-tag'){const c=[];for(let i=0;i<24;i++){const a=i/24*PI*2;c.push([Math.cos(a)*3-30,Math.sin(a)*3])}return{cut:[[[-38,0],[-30,-15],[40,-15],[40,15],[-30,15]],c],score:[]}}
 if(job.id==='cut-stencil'){return{cut:[[[-30,-20],[-20,-20],[-20,20],[-30,20]],[[-10,-20],[0,-20],[0,0],[10,0],[10,-20],[20,-20],[20,20],[-10,20]]],score:[]}}
 return{cut:[],score:[]}};
LS.genCut=function(job,mc,mat,cfg){
 const sh=LS.cutShapes(job),out=[],P=s=>out.push(s);let x=0,y=0,time=0,len=0;
 P('; Layer Shift cut program — '+mc.name+' (G-code style; Cricut uses a proprietary format)');P('; material: '+mat.name+'   blade: '+mat.blade+'   force: '+cfg.force+' g   passes: '+cfg.passes+'   speed: '+cfg.speed+' mm/s');P('G21 G90');
 const run=(paths,kind)=>paths.forEach(p=>{if(p.length<2)return;const pts=p;
  for(let pass=0;pass<cfg.passes;pass++){P('; '+kind+' pass '+(pass+1));P('G0 X'+f3(pts[0][0])+' Y'+f3(pts[0][1]));time+=dist([x,y],pts[0])/150;P(kind==='score'?'M4 ; scoring wheel down':'M3 ; blade down');
   for(let i=1;i<pts.length;i++){P('G1 X'+f3(pts[i][0])+' Y'+f3(pts[i][1])+' F'+Math.round(cfg.speed*60));const d=dist(pts[i-1],pts[i]);time+=d/cfg.speed;len+=d}
   const closed=pts.length>2&&dist(pts[0],pts[pts.length-1])>.5&&kind==='cut'&&false;if(closed)P('G1 X'+f3(pts[0][0])+' Y'+f3(pts[0][1]));
   P('M5 ; blade up');x=pts[pts.length-1][0];y=pts[pts.length-1][1]}});
 const cutPaths=sh.cut.map(p=>(G.area(p)!==0&&dist(p[0],p[p.length-1])>.01)?p.concat([p[0]]):p);
 run(sh.score,'score');run(cutPaths,'cut');P('G0 X0 Y0');P('M30');
 return{gcode:out.join('\n'),stats:{time:time+8,lines:out.length,cutMm:len*cfg.passes,shapes:sh},hpgl:LS.toHPGL(cutPaths)}};
LS.toHPGL=function(paths){const u=v=>Math.round(v/.025);let s='IN;SP1;\n';paths.forEach(p=>{if(p.length<2)return;s+='PU'+u(p[0][0])+','+u(p[0][1])+';PD'+p.slice(1).map(q=>u(q[0])+','+u(q[1])).join(',')+';\n'});return s+'PU0,0;SP0;IN;'};
})(typeof window!=='undefined'?window:global);
