/* Layer Shift — computer: slicer for every engine, uploads (STL/OBJ/PLY/3MF/SVG), G-code editor, terminal, reference */
(function(g){
'use strict';
const LS=g.LS,W=LS.W,S=LS.S,G=LS.G,UI=LS.UI,h=UI.h,btn=UI.btn,PANELS=UI.PANELS;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
S.uploads=S.uploads||{};S.svgs=S.svgs||[];
const base=id=>String(id).replace(/^tmp-/,'').replace(/-\d+$/,'');
const mdl=id=>LS.MODELS[id];
const lockId=()=>{const c=G.cur();return c&&c.act.k==='slice'&&!S.fast?c.act.model:null};

PANELS.comp={title:()=>'Computer — '+S.mc.name,wide:true,tabs:()=>[{id:'slicer',label:'Slicer'},{id:'program',label:'G-code / program'},{id:'terminal',label:'Terminal'},{id:'ref',label:'Reference'}],
 render(b){S.sl=S.sl||{model:'cube',scale:100,cfg:null,job:null,svg:null,prog:null};({slicer:slicer,program:programTab,terminal:termTab,ref:refTab})[S.tab||'slicer'](b)}};

/* ---------- small form helpers ---------- */
function slider(label,key,o,min,max,step,fmt,onchg){const v=o[key];const val=h('b',{text:(fmt?fmt(v):v)});const inp=h('input',{type:'range',min,max,step,value:v,oninput:e=>{o[key]=+e.target.value;val.textContent=fmt?fmt(o[key]):o[key];if(onchg)onchg()}});return h('div',{class:'frm'},h('span',{text:label}),inp,val)}
function select(label,opts,val,fn){return h('div',{class:'frm'},h('span',{text:label}),h('select',{onchange:e=>fn(e.target.value)},opts.map(o=>h('option',{value:o[0],text:o[1],selected:o[0]===val}))))}
const fnum=(v,d)=>(+v).toFixed(d==null?1:d);

/* ---------- 3D Shapes pack ---------- */
function addTris(name,tris,note){
 const probe=LS.mesh.prepare(tris,{scale:1});const dims=probe.dims||[1,1,1];const vol=S.mc.vol;const k=Math.min(1,.9*Math.min(vol[0]/dims[0],vol[1]/dims[1],vol[2]/dims[2]));
 const opts={scale:k<1?k:1,rx:0,ry:0,rz:0};const nm=name.replace(/\.[^.]+$/,'');const id=LS.addMeshModel(nm,tris,opts);S.uploads[id]={tris,opts,name:nm};S.sl.model=id;S.sl.scale=100;S.sl.prog=null;
 G.toast('Model loaded: '+nm+' ('+(tris.length/9|0)+' triangles'+(k<1?', scaled '+Math.round(k*100)+'% to fit':'')+')','good');UI.render()}
UI.quickPrint=function(name,tris){
 addTris(name,tris);const mc=S.mc;
 if(mc.eng!=='fdm'){G.toast('Model loaded. Slice it in the Computer panel for this machine type.','warn');UI.open('comp');return}
 if(!S.loaded){const items=UI.invItems(x=>x.mat&&x.mat.eng==='fdm'&&LS.compat(mc,x.mat).ok);const it=items[0];
  if(!it){G.toast('No filament in stock. Buy a spool with the 🎨 Filament button or at the shelf.','warn');return}
  if(S.ender&&!S.built.includes('hotend')){G.toast('This Ender-2 kit has no hotend yet. Finish the build or skip the guide first.','warn');return}
  S.loaded={id:it.id,color:it.color,key:it.key};const w=window.W||LS.W;try{w&&w.ctl&&w.ctl().spoolColor(LS.colorHex(it.color))}catch(e){}}
 try{const mat=LS.mat(S.loaded.id),sl=S.sl;const cfg=LS.fdmCfg(mc,mat);cfg.flavor='fdm';cfg.lh=Math.min(.28,(mc.nozzle||.4)*.8);cfg.lh1=Math.max(.2,cfg.lh);sl.cfg=cfg;sl.cfgMat=mat.id;
  const id=effModel(),r=LS.slicePath(id,mc,Object.assign({},cfg));const label=mdl(sl.model).name;
  const p=wrap({kind:'fdm',render:null,mode:'fdm',text:r.gcode,stats:r.stats,modelId:id,modelBase:sl.model,gate:sl.model,cfg:Object.assign({},cfg),mat,matKey:S.loaded.key,label,color:LS.colorHex(S.loaded.color)});
  if(!G.start(p)){S.tab='slicer';UI.open('comp')}else{UI.open(null);G.fly('machine')}}
 catch(e){G.toast('Quick print failed: '+e.message,'bad');console.error(e)}};
UI.openShapes=function(){if(!window.ShapesPack){G.toast('Shapes pack not found','bad');return}
 ShapesPack.open({onPick:(m,it)=>addTris(it.name,m.tris),onPrint:(m,it)=>UI.quickPrint(it.name,m.tris)})};


/* ---------- export zip + real printer ---------- */
UI.currentGcode=function(bed){
 const mc=S.mc,sl=S.sl;if(!mc||mc.eng!=='fdm')throw new Error('Real-printer mode needs an FDM machine selected.');
 if(sl.prog&&sl.prog.kind==='fdm'&&sl.prog.text)return sl.prog.text;
 const mat=S.loaded?LS.mat(S.loaded.id):null,cfg=LS.fdmCfg(mc,mat);cfg.flavor='fdm';cfg.lh=Math.min(.28,(mc.nozzle||.4)*.8);cfg.lh1=Math.max(.2,cfg.lh);
 return LS.slicePath(effModel(),mc,cfg).gcode};
UI.exportCurrent=async function(){
 const sl=S.sl,id=sl&&sl.model,m=id&&LS.MODELS[id];if(!m){G.toast('Pick a model first.','warn');return}
 let gcode=null;try{gcode=UI.currentGcode()}catch(e){}
 const name=(m.name||id).replace(/[^A-Za-z0-9._-]+/g,'_').slice(0,40)||'model';
 if(m.src&&m.src.length){const t=new Float32Array(m.src),k=((m.opts&&m.opts.scale)||1)*((sl.scale||100)/100);let mn=[1e9,1e9,1e9],mx=[-1e9,-1e9,-1e9];
  for(let i=0;i<t.length;i+=3)for(let j=0;j<3;j++){t[i+j]*=k;if(t[i+j]<mn[j])mn[j]=t[i+j];if(t[i+j]>mx[j])mx[j]=t[i+j]}
  for(let i=0;i<t.length;i+=3){t[i]-=(mn[0]+mx[0])/2;t[i+1]-=(mn[1]+mx[1])/2;t[i+2]-=mn[2]}
  const r=await Exporter.exportModel({name,tris:t,gcode,note:'Exported from Layer Shift (scale applied; rotations in the slicer are not baked in)'});G.toast('Exported '+r.files.length+' files as a zip','good');return}
 // built-in analytic models: contour stack + G-code
 const files=[],H=m.h||20,N=Math.min(60,Math.max(8,Math.round(H/1)));let svg='<?xml version="1.0"?>\n<svg xmlns="http://www.w3.org/2000/svg" viewBox="-5 -5 210 '+(N*0+210)+'" width="800" height="800"><rect x="-5" y="-5" width="210" height="210" fill="#f4f6f1"/>';
 try{for(let i=0;i<N;i++){const z=(i+.5)*H/N,polys=LS.section(id,z);const op=(.15+.7*i/N).toFixed(2);for(const p of polys){if(!p.length)continue;svg+='<path fill="none" stroke="#2a5aa0" stroke-width=".3" stroke-opacity="'+op+'" d="'+p.map((q,j)=>(j?'L':'M')+(+q[0]+100).toFixed(2)+' '+(+q[1]+100).toFixed(2)).join('')+'Z"/>'}}}catch(e){}
 svg+='</svg>';files.push({name:name+'/'+name+'_sections.svg',data:svg});if(gcode)files.push({name:name+'/'+name+'.gcode',data:gcode});
 files.push({name:name+'/README.txt',data:'This is a built-in analytic Layer Shift model, so there is no triangle mesh to export. Included: layer contours as SVG and sliced G-code. Import an STL or use a Shapes Pack model for full STL/OBJ/3MF export.\n'});
 const b=Exporter.zip(files),a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=name+'_export.zip';document.body.appendChild(a);a.click();setTimeout(()=>a.remove(),3000);G.toast('Exported (contours + G-code; built-in model has no mesh)','good')};
UI.realPrinter=function(){const mc=S.mc;RealPrinter.open({name:(S.sl&&S.sl.model&&LS.MODELS[S.sl.model]?LS.MODELS[S.sl.model].name:'current model'),getGcode:async bed=>UI.currentGcode(bed)})};

/* ---------- file intake ---------- */
async function onFile(file){
 const name=file.name,ext=(name.split('.').pop()||'').toLowerCase();
 try{const buf=await file.arrayBuffer();
  if(ext==='svg'){const txt=new TextDecoder().decode(buf);const p=LS.parseSVG(txt);if(!p.count)throw new Error('No drawable shapes found in the SVG');S.svgs.push({name,parsed:p});S.sl.svg=S.svgs.length-1;G.toast('SVG loaded: '+name+' ('+p.count+' shapes, '+fnum(p.w,0)+' × '+fnum(p.h,0)+' mm)','good');UI.render();return}
  if(['gcode','gco','nc','ngc','txt','tap','cnc'].includes(ext)){S.sl.prog=extProgram(new TextDecoder().decode(buf),name);S.tab='program';G.toast('G-code loaded: '+name);UI.render();return}
  const tris=await LS.mesh.load(name,buf);if(!tris||!tris.length)throw new Error('No triangles found');
  addTris(name,tris);return;
  const probe=LS.mesh.prepare(tris,{scale:1});const dims=probe.dims||[1,1,1];const vol=S.mc.vol;const k=Math.min(1,.9*Math.min(vol[0]/dims[0],vol[1]/dims[1],vol[2]/dims[2]));
  const opts={scale:k<1?k:1,rx:0,ry:0,rz:0};const id=LS.addMeshModel(name.replace(/\.[^.]+$/,''),tris,opts);S.uploads[id]={tris,opts,name:name.replace(/\.[^.]+$/,'')};S.sl.model=id;S.sl.scale=100;S.sl.prog=null;
  G.toast('Model loaded: '+name+' ('+(tris.length/9|0)+' triangles'+(k<1?', scaled '+Math.round(k*100)+'% to fit':'')+')','good');UI.render()}
 catch(e){G.toast('Could not read '+name+': '+e.message,'bad')}}
UI.onFile=onFile;
UI.initDrop=function(){const p=document.getElementById('panel');p.addEventListener('dragover',e=>{if(S.panel==='comp'){e.preventDefault();p.classList.add('drop')}});p.addEventListener('dragleave',()=>p.classList.remove('drop'));p.addEventListener('drop',e=>{p.classList.remove('drop');if(S.panel!=='comp')return;e.preventDefault();[...e.dataTransfer.files].forEach(onFile)})};
function fileBtn(label,accept){const inp=h('input',{type:'file',accept,multiple:true,style:{display:'none'},onchange:e=>{[...e.target.files].forEach(onFile);e.target.value=''}});return h('span',null,inp,btn(label,()=>inp.click(),'sm primary'))}
function rotateUpload(id,ax,d){const u=S.uploads[id];if(!u)return;u.opts[ax]=((u.opts[ax]||0)+d)%360;const nid=LS.addMeshModel(u.name,u.tris,u.opts);S.uploads[nid]=u;S.sl.model=nid;S.sl.prog=null;UI.render()}

/* model picker for solid-model engines */
function modelPicker(b){const sl=S.sl,mc=S.mc;
 const lk=lockId(),lock=lk&&mdl(lk);
 if(lock){sl.model=lk;sl.scale=100}
 const ids=Object.keys(LS.MODELS).filter(id=>!id.startsWith('tmp-'));
 b.append(h('div',{class:'frm'},h('span',{text:'Model'}),h('select',{disabled:lock,onchange:e=>{sl.model=e.target.value;sl.prog=null;UI.render()}},ids.map(id=>h('option',{value:id,text:mdl(id).name+(mdl(id).custom?' ★':'')+' — '+(mdl(id).dims?mdl(id).dims.map(v=>fnum(v,0)).join('×'):'h '+mdl(id).h)+' mm',selected:id===sl.model})))));
 if(lock)b.append(h('div',{class:'fine',text:'The guide requires this model (unscaled).'}));
 else{
  b.append(h('div',{class:'row'},btn('3D Shapes: Pack 1 (1900 models)',()=>UI.openShapes(),'sm primary'),fileBtn('Upload model / SVG / G-code','.stl,.obj,.ply,.3mf,.svg,.gcode,.gco,.nc,.txt'),h('span',{class:'fine',text:' …or drop a file here. Supports STL (binary/ASCII), OBJ, PLY, 3MF, SVG.'})));
  b.append(slider('Scale','scale',sl,10,400,5,v=>v+' %',()=>{sl.prog=null}));
  if(S.uploads[sl.model]){const id=sl.model;b.append(h('div',{class:'row'},h('span',{class:'fine',text:'Orientation: '}),['rx','ry','rz'].map(ax=>[btn(ax.toUpperCase()+' −90°',()=>rotateUpload(id,ax,-90),'sm'),btn('+90°',()=>rotateUpload(id,ax,90),'sm')]),btn('Lay flat: rotate until the broad face is down',()=>{},'sm',{style:{display:'none'}})))}
  // SVG -> solid
  const sv=h('div',{class:'card'},h('b',{text:'SVG → extruded solid'}));
  const svsel=h('select',null,h('option',{value:'s:star',text:'Sample: star'}),h('option',{value:'s:heart',text:'Sample: heart'}),h('option',{value:'s:gear',text:'Sample: gear'}),h('option',{value:'s:tag',text:'Sample: tag'}),S.svgs.map((x,i)=>h('option',{value:'u:'+i,text:x.name})));
  const hh=h('input',{type:'number',value:4,min:.4,max:60,step:.2,style:{width:'60px'}}),md=h('input',{type:'number',value:Math.min(60,mc.vol[0]*.5)|0,min:5,max:400,style:{width:'60px'}});
  sv.append(h('div',{class:'row'},svsel,' height ',hh,' mm · max size ',md,' mm',btn('Make solid',()=>{try{const v=svsel.value;let nm,p;if(v[0]==='s'){const sm=LS.SAMPLES[v.slice(2)];nm=sm.name;p=LS.parseSVG(sm.svg)}else{const u=S.svgs[+v.slice(2)];nm=u.name.replace(/\.svg$/i,'');p=u.parsed}const id=LS.addSvgExtrude(nm,p,+hh.value,+md.value);sl.model=id;sl.scale=100;sl.prog=null;G.toast('Extruded '+nm,'good');UI.render()}catch(e){G.toast(e.message,'bad')}},'sm primary')));b.append(sv)}
 const m=mdl(sl.model);if(m&&m.dims){const k=sl.scale/100,d=m.dims.map(v=>v*k),vol=mc.vol;const over=d[0]>vol[0]||d[1]>vol[1]||d[2]>vol[2];b.append(h('div',{class:'fine'+(over?' bad':''),text:'Size on the plate: '+d.map(v=>fnum(v,1)).join(' × ')+' mm'+(over?' — exceeds the build volume '+vol.join('×')+'!':'')}))}
 else if(m){b.append(h('div',{class:'fine',text:'Height '+fnum(m.h*sl.scale/100,1)+' mm'}))}}
const effModel=()=>{const sl=S.sl;return sl.scale===100?sl.model:LS.cloneScaled(sl.model,sl.scale/100)};

/* ---------- main dispatch ---------- */
function slicer(b){const mc=S.mc,eng=mc.eng;
 if(eng==='cnc')return slicerCNC(b);if(eng==='cutter')return slicerCut(b);if(eng==='press')return slicerPress(b);
 if(eng==='fdm'||eng==='ded'||eng==='sheet')return slicerPath(b);return slicerLayer(b)}
function result(b,p){
 if(!p)return;const s=p.stats||{};
 const items=[['Time',G.dur(s.time||0)],s.layers?['Layers',s.layers]:null,s.filamentMm?['Filament',Math.round(s.filamentMm/10)/100+' m · '+fnum(s.grams,1)+' g']:s.grams?['Material','≈ '+fnum(s.grams,1)+' g']:null,s.cutMm?['Cut length',Math.round(s.cutMm)+' mm']:null,s.lines?['Lines',s.lines]:null].filter(Boolean);
 b.append(h('div',{class:'card res'},h('b',{text:'Sliced ✔ — '+p.label}),h('div',{class:'grid2'},items.map(i=>h('div',{class:'stat'},h('span',{text:i[0]}),h('b',{text:String(i[1])})))),(s.warn||[]).map(w=>h('div',{class:'fine warn',text:'⚠ '+w})),
  h('div',{class:'row'},btn('▶ Send to machine & start',()=>start(p),'primary'),btn('View / edit G-code',()=>{S.tab='program';UI.render()},'sm'))))}
function start(p){if(p.text!=null&&S.progEdit!=null&&S.progEdit.id===p.id)p.text=S.progEdit.text;if(G.start(p)){UI.open(null);G.fly('machine')}}
let pid=1;
function wrap(p){p.id=pid++;S.sl.prog=p;S.progEdit=null;return p}

/* ---------- FDM / DED / sheet ---------- */
function slicerPath(b){const mc=S.mc,sl=S.sl,eng=mc.eng;
 const mat=eng==='fdm'?(S.loaded?LS.mat(S.loaded.id):null):(()=>{const items=UI.invItems(x=>LS.compat(mc,x.mat).ok);if(!items.length)return null;if(!S.useKey||!items.some(x=>x.key===S.useKey))S.useKey=items[0].key;return LS.mat(S.useKey.split('|')[0])})();
 const matKey=eng==='fdm'?(S.loaded&&S.loaded.key):S.useKey;
 if(eng!=='fdm')UI.matSelect(b,null,'Feedstock: ');
 if(eng==='fdm'&&!mat)b.append(h('div',{class:'card warn'},'No filament loaded — slicing with PLA defaults. Load filament in the Machine panel before printing.'));
 if(!sl.cfg||sl.cfgMat!==(mat&&mat.id)){sl.cfg=LS.fdmCfg(mc,mat);sl.cfg.flavor=eng==='ded'?'ded':eng==='sheet'?'sheet':'fdm';sl.cfgMat=mat&&mat.id}
 const cfg=sl.cfg;modelPicker(b);
 b.append(h('h4',{text:'Print settings'}),
  h('div',{class:'row'},[['Draft',.28,.15],['Standard',.2,.2],['Fine',.12,.2]].map(p=>btn(p[0],()=>{cfg.lh=Math.min(p[1],(mc.nozzle||.4)*.8);cfg.lh1=Math.max(.2,cfg.lh);sl.prog=null;UI.render()},'sm'))),
  slider('Layer height','lh',cfg,.05,Math.max(.1,(mc.nozzle||.4)*.8),.01,v=>fnum(v,2)+' mm',()=>{cfg.lh1=Math.max(.2,cfg.lh)}),
  slider('Perimeters','walls',cfg,1,6,1),slider('Top / bottom layers','top',cfg,2,8,1,null,()=>{cfg.bot=cfg.top}),slider('Infill','infill',cfg,0,1,.05,v=>Math.round(v*100)+' %'),
  slider('Print speed','vPrint',cfg,10,Math.max(120,mc.vmax||100),5,v=>v+' mm/s'),slider('First-layer speed','vFirst',cfg,5,60,5,v=>v+' mm/s'),
  slider('Nozzle temp','tN',cfg,150,mc.tMax||300,5,v=>v+' °C'),slider('Bed temp','tB',cfg,0,mc.bedMax||110,5,v=>v+' °C'),slider('Fan','fan',cfg,0,100,5,v=>v+' %'),
  slider('Retraction','retLen',cfg,0,8,.1,v=>fnum(v,1)+' mm'),slider('Flow multiplier','flow',cfg,.8,1.2,.01,v=>fnum(v,2)),slider('Skirt loops','skirt',cfg,0,5,1));
 if(mat&&mat.tn&&Math.abs(cfg.tN-mat.tn)>25)b.append(h('div',{class:'fine warn',text:'⚠ '+mat.name+' prefers about '+mat.tn+' °C / bed '+mat.tb+' °C'}));
 b.append(btn('Slice',()=>{try{const id=effModel();const c=Object.assign({},cfg);const r=LS.slicePath(id,mc,c);const label=mdl(sl.model).name;
   wrap({kind:eng==='fdm'?'fdm':'proc',render:eng==='fdm'?null:'beads',mode:'fdm',text:r.gcode,stats:r.stats,modelId:id,modelBase:sl.model,gate:sl.model,cfg:c,mat,matKey,label,color:S.loaded?LS.colorHex(S.loaded.color):(S.useKey?LS.colorHex(S.useKey.split('|')[1]):'#cfd4da')});UI.render()}catch(e){G.toast('Slicing failed: '+e.message,'bad');console.error(e)}},'primary big'));
 const pp=sl.prog;result(b,pp&&!pp.ext&&((eng==='fdm'&&pp.kind==='fdm')||(eng!=='fdm'&&pp.kind==='proc'&&pp.render==='beads'))?pp:null)}

/* ---------- layer-script engines (resin / SLS / LPBF / MJF / binder / jet) ---------- */
function procKey(mc){return mc.eng==='resin'?'resin':mc.eng==='binder'?'binder':mc.eng==='jet'?'jet':mc.flags.includes('mjf')?'mjf':mc.sub==='metal'?'lpbf':'sls'}
function slicerLayer(b){const mc=S.mc,sl=S.sl,k=procKey(mc);
 const sel=UI.matSelect(b,null,'Material: ');if(!sel)return;const mat=LS.mat(S.useKey.split('|')[0]);const matKey=S.useKey;
 if(!sl.cfg||sl.cfgMat!==mat.id){sl.cfg=LS.procDefaults(mc,mat);sl.cfgMat=mat.id;sl.supports=true}
 const cfg=sl.cfg;modelPicker(b);
 b.append(h('h4',{text:'Process settings'}));
 LS.PROC[k].params.forEach(([key,label,mn,mx,def,st])=>{const d=cfg[key];if(d==null)return;const lo=mn==null?d*.7:mn,hi=mx==null?d*1.3:mx;b.append(slider(label,key,cfg,Math.min(lo,d),Math.max(hi,d),st||1,v=>(k==='resin'&&key==='layer'?fnum(v,2):v)))});
 b.append(h('label',{class:'chk'},h('input',{type:'checkbox',checked:S.cond.commission.supports!==false,onchange:e=>{S.cond.commission.supports=e.target.checked}}),' Generate supports / anchors (recommended)'));
 if(k==='resin')b.append(h('div',{class:'fine',text:'Recommended normal exposure for this resin ≈ '+mat.expo+' s at '+mat.layer+' µm. Bottom layers need ~8–12× normal.'}));
 if(k==='sls')b.append(h('div',{class:'fine',text:'Part-bed temperature should sit just below the powder’s fusing point ('+mat.tfuse+' °C).'}));
 if(k==='lpbf')b.append(h('div',{class:'fine',text:'Qualified parameters ≈ '+mat.laser+' W at '+mat.scan+' mm/s, '+mat.layer+' µm layers, under inert gas.'}));
 b.append(btn('Generate layer script',()=>{try{const id=effModel();const c=Object.assign({},cfg);const r=LS.genLayerScript(id,mc,mat,c);if(S.cond.commission.supports==null)S.cond.commission.supports=true;wrap({kind:'proc',mode:'fdm',text:r.gcode,stats:r.stats,modelId:id,modelBase:sl.model,gate:sl.model,cfg:c,mat,matKey,label:mdl(sl.model).name,color:LS.colorHex(S.useKey.split('|')[1])});UI.render()}catch(e){G.toast('Failed: '+e.message,'bad');console.error(e)}},'primary big'));
 result(b,sl.prog&&sl.prog.kind==='proc'&&!sl.prog.render&&!sl.prog.ext?sl.prog:null);
 b.append(h('div',{class:'fine',text:LS.PROC[k].file+'. Real machines use a vendor binary; this is the same information as a readable layer script.'}))}

/* ---------- SVG / job picker for CNC + cutter ---------- */
function jobPicker(b,presets,svgKinds){const sl=S.sl,lk=lockId(),lock=lk&&presets[lk];
 if(lock){sl.job=lk;sl.svg=null}
 const opts=Object.keys(presets).map(id=>['p:'+id,presets[id].name+' — '+presets[id].desc]).concat(S.svgs.map((x,i)=>['u:'+i,'SVG: '+x.name])).concat(Object.keys(LS.SAMPLES).map(k=>['s:'+k,'Sample SVG: '+LS.SAMPLES[k].name]));
 const cur=sl.svg!=null&&sl.svg!==''?(typeof sl.svg==='string'?sl.svg:'u:'+sl.svg):'p:'+(sl.job&&presets[sl.job]?sl.job:Object.keys(presets)[0]);
 b.append(h('div',{class:'frm'},h('span',{text:'Job'}),h('select',{disabled:lock,onchange:e=>{const v=e.target.value;if(v[0]==='p'){sl.job=v.slice(2);sl.svg=null}else sl.svg=v[0]==='s'?v:+v.slice(2);sl.cfg=null;sl.prog=null;UI.render()}},opts.map(o=>h('option',{value:o[0],text:o[1],selected:o[0]===cur})))));
 if(!lock)b.append(h('div',{class:'row'},fileBtn('Upload SVG / G-code','.svg,.gcode,.gco,.nc,.txt'),h('span',{class:'fine',text:' Vector paths become cut / carve paths. Drop a file on this panel too.'})));
 let job;if(cur[0]==='p')job={id:cur.slice(2)};else{const p=cur[0]==='s'?LS.parseSVG(LS.SAMPLES[cur.slice(2)].svg):S.svgs[+cur.slice(2)].parsed;job={svg:p,maxDim:sl.maxDim||60};if(svgKinds){const kk=select('Operation',svgKinds,sl.op||svgKinds[0][0],v=>{sl.op=v;sl.prog=null});b.append(kk);job.kind=sl.op||svgKinds[0][0];b.append(slider('Size (longest side)','maxDim',sl,10,Math.max(20,Math.min(S.mc.vol[0],S.mc.vol[1])*.9),5,v=>v+' mm',()=>{job.maxDim=sl.maxDim;sl.prog=null}))}else{b.append(slider('Size (longest side)','maxDim',sl,10,Math.max(20,Math.min(S.mc.vol[0],S.mc.vol[1])*.9),5,v=>v+' mm',()=>{job.maxDim=sl.maxDim;sl.prog=null}))}job.maxDim=sl.maxDim||60}
 return job}

/* ---------- CNC ---------- */
function slicerCNC(b){const mc=S.mc,sl=S.sl;
 const sel=UI.matSelect(b,null,'Stock: ');if(!sel)return;const mat=LS.mat(S.useKey.split('|')[0]);
 const job=jobPicker(b,LS.CNC_JOBS,[['pocket','Pocket (clear inside)'],['profile','Profile (cut out, with tabs)'],['engrave','Engrave along paths']]);
 const defTool=job.id==='cnc-sign'?'vbit60':job.id==='cnc-drill'?'drill3':job.id==='cnc-surface'?'face25':(sl.cfg&&sl.cfg.tool)||'flat3';
 if(!sl.cfg||sl.cfgJob!==(job.id||'svg')+mat.id){sl.cfg=LS.cncDefaults(mc,mat,defTool);sl.cfgJob=(job.id||'svg')+mat.id}
 const cfg=sl.cfg;b.append(h('h4',{text:'Tool & feeds'}),select('Tool',LS.CNC_TOOLS.map(t=>[t.id,t.name]),cfg.tool,v=>{const d=LS.cncDefaults(mc,mat,v);Object.assign(cfg,d);sl.prog=null;UI.render()}),
  slider('Spindle speed','rpm',cfg,3000,mc.rpmMax,500,v=>v+' rpm'),slider('Feed rate','feed',cfg,50,mc.feedMax,50,v=>v+' mm/min'),slider('Plunge rate','plunge',cfg,30,Math.min(1500,mc.feedMax),10,v=>v+' mm/min'),
  slider('Total depth','depth',cfg,.5,Math.max(3,Math.min(25,cfg.stockT||12)),.5,v=>fnum(v,1)+' mm'),slider('Depth per pass','stepdown',cfg,.2,6,.1,v=>fnum(v,1)+' mm'),slider('Stepover','stepover',cfg,.1,1,.05,v=>Math.round(v*100)+' % of tool'));
 b.append(h('label',{class:'chk'},h('input',{type:'checkbox',checked:cfg.tabs,onchange:e=>{cfg.tabs=e.target.checked}}),' Holding tabs on profile cuts'));
 const t=LS.CNC_TOOLS.find(x=>x.id===cfg.tool),chip=cfg.feed/(Math.max(1,cfg.rpm)*t.fl),ideal=mat.chip*(t.d/6)**.6*(mc.rig<=1?.5:mc.rig===2?.8:1),ratio=chip/ideal;
 b.append(h('div',{class:'fine'+(ratio>1.7||ratio<.5?' warn':''),text:'Chip load '+fnum(chip,3)+' mm/tooth · '+fnum(ratio,1)+'× the ideal for '+mat.name+(ratio>1.7?' — too aggressive: bit may snap':ratio<.5?' — too light: burning / rubbing':' — good')}));
 b.append(btn('Generate G-code (GRBL style)',()=>{try{const r=LS.genCNC(job,mc,mat,Object.assign({},cfg));wrap({kind:'cnc',mode:'cnc',text:r.gcode,stats:r.stats,modelId:job.id||'svg',modelBase:job.id||'svg',gate:job.id||'svg',cfg:Object.assign({},cfg),mat,matKey:S.useKey,tool:t,label:job.id?LS.CNC_JOBS[job.id].name:'SVG '+(job.kind||'job'),color:'#c79a5a'});UI.render()}catch(e){G.toast('Failed: '+e.message,'bad');console.error(e)}},'primary big'));
 if(sl.prog&&sl.prog.kind==='cnc'&&!sl.prog.ext){result(b,sl.prog);if(!S.cond.zeroSet)b.append(h('div',{class:'fine warn',text:'⚠ Work zero is not set. Set it in the Machine panel (touch off the bit) before starting.'}))}}

/* ---------- Cricut-style cutter ---------- */
function slicerCut(b){const mc=S.mc,sl=S.sl;
 const sel=UI.matSelect(b,null,'Stock: ');if(!sel)return;const mat=LS.mat(S.useKey.split('|')[0]);
 const job=jobPicker(b,LS.CUT_JOBS,null);
 if(!sl.cfg||sl.cfgJob!==mat.id){sl.cfg={force:mat.force,passes:1,speed:100};sl.cfgJob=mat.id}
 const cfg=sl.cfg;b.append(h('h4',{text:'Cut settings'}),slider('Blade pressure','force',cfg,50,500,10,v=>v+' g'),slider('Passes','passes',cfg,1,3,1),slider('Cut speed','speed',cfg,20,250,10,v=>v+' mm/s'),
  h('div',{class:'fine',text:'The pack says: '+mat.blade+' blade, about '+mat.force+' g.'}));
 b.append(btn('Generate cut program',()=>{try{const r=LS.genCut(job,mc,mat,Object.assign({},cfg));wrap({kind:'cut',mode:'cut',text:r.gcode,stats:r.stats,modelId:job.id||'svg',modelBase:job.id||'svg',gate:job.id||'svg',cfg:Object.assign({},cfg),mat,matKey:S.useKey,label:job.id?LS.CUT_JOBS[job.id].name:'SVG cut',color:'#111',hpgl:r.hpgl});UI.render()}catch(e){G.toast('Failed: '+e.message,'bad');console.error(e)}},'primary big'));
 if(sl.prog&&sl.prog.kind==='cut'&&!sl.prog.ext){result(b,sl.prog);b.append(btn('Show HPGL export',()=>{S.progView='hpgl';S.tab='program';UI.render()},'sm'),h('div',{class:'fine',text:'Real Cricut machines use a closed format; plotters/cutters (Silhouette, Roland, Graphtec) accept HPGL.'}))}
 if(!S.blade)b.append(h('div',{class:'fine warn',text:'⚠ No blade installed — fit one in the Machine panel.'}))}

/* ---------- press ---------- */
function slicerPress(b){const sl=S.sl;
 const sel=UI.matSelect(b,null,'Transfer / blank: ');if(!sel)return;const mat=LS.mat(S.useKey.split('|')[0]);
 const lk=lockId(),lock=lk&&LS.PRESS_JOBS[lk];const jid=lock?lk:(sl.job&&LS.PRESS_JOBS[sl.job]?sl.job:'press-test');sl.job=jid;
 b.append(select('Design',Object.keys(LS.PRESS_JOBS).map(id=>[id,LS.PRESS_JOBS[id].name+' — '+LS.PRESS_JOBS[id].desc]),jid,v=>{sl.job=v;sl.prog=null;UI.render()}));
 if(!sl.cfg||sl.cfgJob!==mat.id){sl.cfg={temp:150,time:20,pres:'m'};sl.cfgJob=mat.id}
 const cfg=sl.cfg;b.append(h('h4',{text:'Press recipe'}),slider('Temperature','temp',cfg,100,230,5,v=>v+' °C'),slider('Time','time',cfg,5,120,5,v=>v+' s'),select('Pressure',[['l','Light'],['m','Medium'],['h','Heavy']],cfg.pres,v=>cfg.pres=v),
  h('div',{class:'fine',text:'The pack says: '+mat.temp+' °C · '+mat.time+' s · '+({l:'light',m:'medium',h:'heavy'})[mat.pres]+' pressure.'}));
 b.append(btn('▶ Close the press',()=>{const p={id:pid++,kind:'press',press:{temp:cfg.temp,time:cfg.time,pres:cfg.pres},stats:{time:cfg.time},modelId:jid,modelBase:jid,gate:jid,cfg:Object.assign({},cfg),mat,matKey:S.useKey,label:LS.PRESS_JOBS[jid].name,color:'#e0436a'};if(G.start(p)){UI.open(null);G.fly('machine')}},'primary big'))}

/* ---------- program tab ---------- */
function extProgram(text,name){const mc=S.mc,eng=mc.eng,mat=eng==='fdm'?(S.loaded?LS.mat(S.loaded.id):null):(S.useKey?LS.mat(S.useKey.split('|')[0]):null);
 const N=(text.match(/;LAYER:/g)||[]).length||1;const kind=G.kindFor(mc);const cfg=eng==='fdm'?LS.fdmCfg(mc,mat):{};
 return{id:pid++,ext:true,name,kind:kind==='press'?'proc':kind,mode:'fdm',text,stats:{layers:N,lines:text.split('\n').length,time:0},modelId:'external',modelBase:'external',gate:'external',cfg,mat,matKey:eng==='fdm'?(S.loaded&&S.loaded.key):S.useKey,label:name||'External G-code',color:S.loaded?LS.colorHex(S.loaded.color):'#cfd4da',render:kind==='fdm'||kind==='cnc'||kind==='cut'?null:'beads'}}
function programTab(b){const p=S.sl.prog;
 const hp=S.progView==='hpgl'&&p&&p.hpgl;
 b.append(h('div',{class:'row'},fileBtn('Open G-code file','.gcode,.gco,.nc,.ngc,.tap,.txt'),btn('New / paste',()=>{S.sl.prog=extProgram('; paste G-code here\n','pasted.gcode');S.progEdit=null;UI.render()},'sm'),p&&p.hpgl?btn(hp?'Show G-code':'Show HPGL',()=>{S.progView=hp?'g':'hpgl';UI.render()},'sm'):null));
 if(!p){b.append(h('p',{class:'muted',text:'Slice something first, or open / paste your own G-code. Anything the simulator understands will run — Marlin-style for printers, GRBL-style for routers, G-code-style for the cutter and layer-script machines. Type “help” in the terminal for the command list.'}));return}
 const ta=h('textarea',{class:'gc',spellcheck:'false',value:hp?p.hpgl:p.text});
 const info=h('div',{class:'fine',text:p.label+' · '+(p.text.split('\n').length)+' lines'+(p.ext?' (external)':'')});
 ta.addEventListener('input',()=>{if(!hp){S.progEdit={id:p.id,text:ta.value};info.textContent=p.label+' · '+ta.value.split('\n').length+' lines · edited'}});ta.addEventListener('keydown',e=>e.stopPropagation());
 b.append(info,ta,h('div',{class:'row'},btn('▶ Run on '+S.mc.name,()=>{if(hp)return;if(p.ext){const np=extProgram(ta.value,p.name);np.id=p.id;S.sl.prog=np;start(np)}else{p.text=ta.value;start(p)}},'primary'),btn('Copy',()=>{ta.select();try{document.execCommand('copy');G.toast('Copied to clipboard')}catch(e){}},'sm')),
  h('div',{class:'fine',text:'Edits are used when you press Run. Changing the G-code can break the print — that is the point.'}))}
function termTab(b){b.append(h('div',{class:'fine',text:'Live serial connection to '+S.mc.name+'. Everything here goes to the machine.'}),UI.terminal('420px'),
 h('div',{class:'row'},['M115','M105','M114','G28','M503','M104 S200','M104 S0','M140 S60','M140 S0'].map(c=>btn(c,()=>UI.send(c),'sm'))))}
function refTab(b){const mc=S.mc;
 b.append(h('h4',{text:'This machine'}),h('div',{class:'fine',text:mc.name+' · '+mc.grpLabel+' · build volume '+mc.vol.join(' × ')+' mm'}),
  h('h4',{text:'Inputs accepted'}),h('ul',{class:'defs'},h('li',{text:'3D meshes: STL (binary + ASCII), OBJ, PLY, 3MF — scaled and oriented in the slicer'}),h('li',{text:'Vector: SVG — extruded to a solid (printers), carved/cut paths (CNC), cut paths (Cricut-style cutters)'}),h('li',{text:'G-code files: .gcode .gco .nc .ngc .tap .txt — run directly'})),
  h('h4',{text:'Common G-code'}),h('pre',{class:'ref',text:'G0/G1 X Y Z E F   move (rapid / linear, E = extruder)\nG28               home      G90/G91 absolute / relative\nG92 E0            set position (e.g. reset E)\nM104/M109 S       hotend temp (set / wait)\nM140/M190 S       bed temp (set / wait)\nM106 S0-255       part-cooling fan   M107 off\nM82/M83           absolute / relative extrusion\nM92 E             extruder steps per mm   M500 save\nM206 Z            home offset (Z-offset)\nM301 P I D        hotend PID   M303 E0 S200 C8 autotune\nM220 / M221       speed / flow override\nM3 S / M5         spindle (CNC) / blade (cutter) on / off\nG4 P ms           dwell    M30 end program'}),
  h('h4',{text:'About the simulation'}),h('p',{class:'fine',text:'FDM and CNC output follow real Marlin / GRBL conventions (feeds in mm/min, relative extrusion, retractions, tabs, peck drilling). Resin, SLS, MJF, metal PBF, binder and jetting machines normally use proprietary binary job files; here they run as readable G-code-style layer scripts. Cricut machines use a closed cloud format; the cut program is G-code style and HPGL is provided for plotter cutters. Machine specs and prices are stylised approximations.'}))}
})(window);
