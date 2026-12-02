/* Layer Shift — FARM MODE: several machines at once, pick one of four farm set-ups */
(function(g){
'use strict';
const LS=g.LS,W=LS.W,S=LS.S,G=LS.G,UI=LS.UI,h=UI.h,btn=UI.btn;
const $=s=>document.querySelector(s);
const UF=['mcId','mc','ender','cond','done','built','loaded','useKey','sim','run','bedBusy','lastPart','lastRun','blade','fast','waitT'];
G.packUnit=u=>{UF.forEach(f=>u[f]=S[f])};
G.loadUnit=u=>{UF.forEach(f=>S[f]=u[f])};
G.withUnit=function(u,fn){const act=S.units[S.activeIdx];if(u===act)return fn();G.packUnit(act);G.loadUnit(u);const prev=G._bg;G._bg=true;try{return fn()}finally{G.packUnit(u);G.loadUnit(act);G._bg=prev}};

LS.FARMS=[
 {id:'garage',name:'Garage Rack Farm',tag:'Budget · 14 printers',rows:2,cols:7,accent:0xff8a2b,led:null,frame:0x2a2f36,plank:0x3d4550,
  desc:'Two long shelves of cheap open-frame printers in a converted garage: one Ender-2 kit to build yourself plus a crowd of budget workhorses. Lots of units, modest prices, lots of babysitting.',
  mach:[['creality-ender-2-kit',1],['flashforge-adventurer-5m',5],['anycubic-kobra-x',4],['bambu-lab-a1',4]]},
 {id:'blackbox',name:'Black-Box Shelf Farm',tag:'Enclosed · 12 printers',rows:3,cols:4,accent:0x1db36c,led:null,frame:0x1c1f24,plank:0x2b3038,
  desc:'Neat steel shelving with enclosed black-box printers, green filament spools on the side and plug-and-play reliability. Fast, quiet, repeatable production.',
  mach:[['bambu-lab-p1s',6],['bambu-lab-a1',3],['bambu-lab-p2s',2],['bambu-lab-h2d',1]]},
 {id:'warehouse',name:'Warehouse Print Farm',tag:'Industrial · 18 machines',rows:3,cols:6,accent:0x3b7be0,led:0x3b7be0,frame:0x39475a,plank:0x4a5a70,resinLid:0x4aa3ff,
  desc:'A blue-lit industrial hall with tall racks: enclosed FDM, a wall of resin printers, professional resin units and a few SLS powder machines. Everything the industry makes, in one aisle.',
  mach:[['bambu-lab-p1s',4],['creality-k2-plus',2],['elegoo-saturn-4-ultra-16k',5],['formlabs-form-4',3],['sinterit-lisa-x',2],['anycubic-photon-mono-4',2]]},
 {id:'display',name:'Display Rack Farm',tag:'Premium · 9 printers',rows:3,cols:3,accent:0xff6a1a,led:0xff7a2b,frame:0x20242a,plank:0x30363f,
  desc:'A lit, orange-accent showcase rack: premium CoreXY printers behind glass, tidy cabling and spare parts. Fewer machines, higher quality, bigger jobs.',
  mach:[['prusa-core-one',4],['prusa-core-one-l',2],['prusa-xl',1],['bambu-lab-h2d',1],['ultimaker-s5',1]]}
];
G.farmCfg=()=>LS.FARMS.find(f=>f.id===S.farm);
const flat=cfg=>{const o=[];cfg.mach.forEach(([id,n])=>{for(let i=0;i<n;i++)o.push(id)});return o};
const FARM_CASH=cfg=>Math.round(2500+flat(cfg).reduce((a,id)=>a+LS.machine(id).price,0)*.06);

/* ---------- units ---------- */
G.makeUnit=function(mcId,o){
 o=o||{};const mc=LS.machine(mcId),ender=/Ender-2/.test(mc.name);
 const cond=o.cond||(ender?LS.newBuildCond():LS.factoryCond(mc));if(!cond.commission)cond.commission={};if(!ender&&!o.cond)cond.commission.levelOk=true;
 const u={mcId,mc,ender,cond,done:o.done||{},built:o.built||[],loaded:o.loaded||null,useKey:o.useKey||null,run:null,bedBusy:false,lastPart:null,lastRun:null,blade:o.blade||null,fast:o.fast!=null?o.fast:!ender,waitT:null,pend:null};
 u.sim=new LS.Sim(mc,cond,{kind:G.kindFor(mc)});
 if(o.saved){u.sim.saved=o.saved;u.sim.fw.esteps=o.saved.esteps;u.sim.fw.pid=Object.assign({},o.saved.pid);u.sim.fw.zoff=o.saved.zoff}
 u.sim.log=[];u.sim.onEvent=G.mkOn(u);return u};
G.setActive=function(i,first){
 if(!first)G.packUnit(S.units[S.activeIdx]);
 S.activeIdx=i;G.loadUnit(S.units[i]);S.sl=null;S.bedBusy=!!S.bedBusy;
 const ctl=W.setMachine(S.mc);if(S.ender&&!G.commissioned())ctl.setBuilt(S.built);else if(ctl.revealAll)ctl.revealAll();
 if(S.loaded&&ctl.spoolColor)ctl.spoolColor(LS.colorHex(S.loaded.color));
 G.restoreVisuals();G.setName();G.hud();UI.refreshTask();if(S.panel)UI.render()};
G.switchUnit=function(i){if(!S.units)return;if(i!==S.activeIdx){G.setActive(i);G.toast('Unit '+(i+1)+': '+S.mc.name)}G.fly('machine');UI.open('machine')};
G.unitReady=u=>{if(u.fast)return true;const st=u.ender?LS.ENDER_STEPS:(LS.COMMISSION[u.mc.eng]||[]);return st.every((s,si)=>s.acts.every((a,ai)=>u.done[si+'.'+ai]))};
const gv=(i,f)=>i===S.activeIdx?S[f]:S.units[i][f];
G.unitStatus=function(i){const u=S.units[i],run=gv(i,'run'),bed=gv(i,'bedBusy'),sim=u.sim;
 if(sim.halted)return{t:'HALTED',c:0xff3b30,k:'bad'};
 if(run){const pr=run.kind==='press'?run.t/run.total:sim.progress();return{t:'printing '+Math.round(pr*100)+'%',c:(Math.floor(performance.now()/350)%2)?0x2fd4c0:0x1a8a7d,k:'run',pr}}
 if(bed)return{t:'part ready',c:0x4cd689,k:'done'};
 if(!(i===S.activeIdx?G.commissioned():G.unitReady(u)))return{t:'needs build',c:0xf2c14e,k:'warn'};
 if(sim.hotTarget>0||sim.bedTarget>0)return{t:'heating',c:0xff8a2b,k:'heat'};
 return{t:'idle',c:0x7a8696,k:'idle'}};
G.farmLights=function(){const cols=S.units.map((u,i)=>G.unitStatus(i).c);if(W.farmLights)W.farmLights(cols)};
G.tickBg=function(dt){
 if(!S.units||!S.sim)return;
 S.units.forEach((u,i)=>{if(i===S.activeIdx)return;const sm=u.sim;
  const active=sm.busy()||sm.hotTarget>0||sm.bedTarget>0||(u.run&&u.run.kind==='press');if(!active)return;
  const sdt=dt*S.warp;
  if(u.run&&u.run.kind==='press'){u.run.t+=sdt;if(u.run.t>=u.run.total)u.pend={ab:false}}else sm.update(sdt);
  if(u.pend){const p=u.pend;u.pend=null;G.withUnit(u,()=>G.finishRun(p.ab,p.why));if(S.panel==='farm')UI.render()}})};

/* ---------- start / continue ---------- */
G.newFarm=function(id,ready){
 const cfg=LS.FARMS.find(f=>f.id===id);
 Object.assign(S,{farm:id,cash:FARM_CASH(cfg),inv:{},parts:[],active:[],offers:[],clock:8*3600,warp:10,uid:1,delivered:0,sl:null,lastPart:null,run:null,mcId:null});
 const seen=new Set();flat(cfg).forEach(mid=>{const mc=LS.machine(mid);const k=mc.eng+(mc.eng==='fdm'?'':mid);if(seen.has(k))return;seen.add(k);
  if(mc.eng==='fdm'){const pla=LS.MATS.find(m=>m.name==='PLA');['White','Black','Blue'].forEach(c=>{S.inv[pla.id+'|'+c]=(S.inv[pla.id+'|'+c]||0)+pla.amt})}
  else{const m=G.starter(mc);if(m){const key=m.id+'|'+((m.cols&&m.cols[0])||'White');S.inv[key]=(S.inv[key]||0)+m.amt}}});
 S.units=flat(cfg).map(mid=>G.makeUnit(mid,ready?G.readyOpts(mid):null));S.activeIdx=0;
 G.showGame();W.setFarm(cfg,S.units.map(u=>u.mc));$('#navfarm').style.display='';
 S.activeIdx=-1;G.setActive(0,true);G.newOffers();W.setBoard(S.offers);G.benchSync();G.fly('racks',true);UI.open(null);
 G.toast('Welcome to the '+cfg.name+'! Click any machine on the racks (or open the Farm panel) to work on it.')};
G.saveFarm=function(){if(!S.units)return;try{G.packUnit(S.units[S.activeIdx]);localStorage.setItem('layer-shift-v2',JSON.stringify({v:2,farm:S.farm,idx:S.activeIdx,cash:S.cash,inv:S.inv,parts:S.parts,offers:S.offers,active:S.active,clock:S.clock,warp:S.warp,uid:S.uid,delivered:S.delivered,
  units:S.units.map(u=>({mcId:u.mcId,cond:u.cond,done:u.done,built:u.built,loaded:u.loaded,useKey:u.useKey,blade:u.blade,fast:u.fast,saved:u.sim.saved}))}))}catch(e){}};
G.continueFarm=function(sv){
 const cfg=LS.FARMS.find(f=>f.id===sv.farm);Object.assign(S,{farm:sv.farm,cash:sv.cash,inv:sv.inv||{},parts:sv.parts||[],active:sv.active||[],offers:sv.offers||[],clock:sv.clock,warp:sv.warp||10,uid:sv.uid||1,delivered:sv.delivered||0,sl:null,lastPart:null,mcId:null});
 S.units=sv.units.map(o=>G.makeUnit(o.mcId,o));G.showGame();W.setFarm(cfg,S.units.map(u=>u.mc));$('#navfarm').style.display='';
 S.activeIdx=-1;G.setActive(Math.min(sv.idx||0,S.units.length-1),true);W.setBoard(S.offers);G.benchSync();G.fly('racks',true);UI.open(null)};

/* ---------- batch actions ---------- */
G.batchRun=function(){
 const p=S.sl&&S.sl.prog;if(!p){G.toast('Slice something first in the Computer → Slicer tab (on any unit).','warn');return}
 const src=S.mc;let n=0,skipped=0;
 S.units.forEach((u,i)=>{
  const run=gv(i,'run'),bed=gv(i,'bedBusy');
  const fits=u.mcId===src.id||(u.mc.eng===src.eng&&u.mc.vol.every((v,k)=>v>=src.vol[k]));
  if(run||bed||u.sim.halted||!fits||!(i===S.activeIdx?G.commissioned():G.unitReady(u))){skipped++;return}
  G.withUnit(u,()=>{if(u.mc.eng==='fdm'&&p.matKey){if(!S.inv[p.matKey]){skipped++;return}const[id,color]=p.matKey.split('|');S.loaded={id,color,key:p.matKey}}
   const q=Object.assign({},p);if(G.start(q))n++;else skipped++})});
 G.toast('Started the job on '+n+' unit(s)'+(skipped?' · skipped '+skipped:''),n?'good':'warn');UI.render()};
G.collectAll=function(){let n=0;S.units.forEach((u,i)=>{if(gv(i,'bedBusy')&&!gv(i,'run')){G.withUnit(u,()=>G.removePart());n++}});G.toast(n?'Collected '+n+' part(s) to the workbench.':'No finished parts to collect.');UI.render()};

/* ---------- farm panel ---------- */
UI.PANELS.farm={title:()=>G.farmCfg().name,render(b){
 const n=S.units.length;const cnt={};S.units.forEach((u,i)=>{const k=G.unitStatus(i).k;cnt[k]=(cnt[k]||0)+1});
 b.append(h('div',{class:'grid2'},h('div',{class:'stat'},h('span',{text:'Units'}),h('b',{text:n})),h('div',{class:'stat'},h('span',{text:'Printing / ready / idle'}),h('b',{text:(cnt.run||0)+' / '+(cnt.done||0)+' / '+(cnt.idle||0)})),h('div',{class:'stat'},h('span',{text:'Cash'}),h('b',{text:G.money(S.cash)})),h('div',{class:'stat'},h('span',{text:'Active jobs'}),h('b',{text:S.active.length}))));
 b.append(h('div',{class:'row'},btn('▶ Run current program on all idle units',()=>G.batchRun(),'primary'),btn('Collect all finished parts',()=>G.collectAll(),'sm')),
  h('div',{class:'fine',text:'Batch run uses the program you last sliced in the Computer (units with a big-enough build volume and the same process). Filament is auto-loaded. Each unit still follows its own physics and can fail.'}));
 S.units.forEach((u,i)=>{const st=G.unitStatus(i),act=i===S.activeIdx;
  b.append(h('div',{class:'job'+(act?' acc':'')},h('div',{style:{flex:1}},h('b',{text:(i+1)+'. '+u.mc.name}),h('div',{class:'fine '+(st.k==='bad'?'bad':st.k==='done'?'good':st.k==='warn'?'warn':''),text:st.t+(act?' · selected':'')}),st.pr!=null?h('div',{class:'prog'},h('i',{style:{width:Math.round(st.pr*100)+'%'}})):null),
   btn(act?'Open':'Select',()=>G.switchUnit(i),'sm primary'),gv(i,'bedBusy')&&!gv(i,'run')?btn('Collect',()=>{G.withUnit(u,()=>G.removePart());UI.render()},'sm'):null))});
 clearTimeout(G._ft);G._ft=setTimeout(()=>{if(S.panel==='farm'&&document.contains(b)&&!S.noRerender){const sc=b.scrollTop;UI.render();const nb=document.querySelector('#panel .pb');if(nb)nb.scrollTop=sc}},2500)}};

/* ---------- select-screen additions ---------- */
const baseBuild=UI.buildSelect;
UI.buildSelect=function(){
 baseBuild();const root=$('#select');
 const sv=G.hasSave();
 if(sv&&sv.farm){const c=root.querySelector('.cont');const f=LS.FARMS.find(x=>x.id===sv.farm);if(c){c.querySelector('span').textContent='Saved farm: '+f.name+' · '+G.money(sv.cash)+' · '+sv.units.length+' units'}}
 const bar=h('div',{class:'modes'},btn('Single machine',()=>{root.classList.remove('farmmode');root.querySelectorAll('.sel-single').forEach(e=>e.style.display='')},'sm on'),
  btn('⚡ Just print',()=>G.quickStart('bambu-lab-a1'),'sm primary'),btn('🗄 Farm mode',()=>showFarms(),'sm'),btn('▶ Watch the demo',()=>G.demo(),'sm primary'));
 const head=root.querySelector('.sel-head');head.append(bar);
 [...root.children].forEach(e=>{if(e!==head&&!e.classList.contains('sel-foot'))e.classList.add('sel-single')});
 const fm=h('div',{class:'farms',style:{display:'none'}});root.insertBefore(fm,root.querySelector('.sel-foot'));
 function showFarms(){root.querySelectorAll('.sel-single').forEach(e=>e.style.display='none');fm.style.display='';fm.innerHTML='';
  fm.append(h('div',{class:'muted',text:'Choose one of four farm set-ups. You get every machine in it — switch between them from the racks, run jobs in parallel and collect parts.'}));
  const grid=h('div',{class:'fgrid'});
  LS.FARMS.forEach(cfg=>{const list=cfg.mach.map(([id,n])=>n+'× '+LS.machine(id).name.replace(/ \(kit\)/,' kit')).join(' · ');const total=flat(cfg).length;
   const card=h('div',{class:'fcard'},h('div',{class:'prev'},previewGrid(cfg)),h('h3',{text:cfg.name}),h('div',{class:'tag',text:cfg.tag}),h('p',{class:'muted',text:cfg.desc}),h('div',{class:'fine',text:list}),h('div',{class:'fine',text:'Starting cash '+G.money(FARM_CASH(cfg))}),btn('Open this farm ▶',()=>G.newFarm(cfg.id),'primary big'),btn('⚡ Just print (all machines ready)',()=>G.newFarm(cfg.id,true),'big'));
   grid.append(card)});
  fm.append(grid,btn('← Back to single machines',()=>{fm.style.display='none';root.querySelectorAll('.sel-single').forEach(e=>e.style.display='')},'sm'))}
 function previewGrid(cfg){const d=h('div',{class:'pg',style:{gridTemplateColumns:'repeat('+cfg.cols+',1fr)'}});flat(cfg).forEach(id=>{const mc=LS.machine(id);d.append(h('i',{class:mc.eng,style:{background:'#'+cfg.accent.toString(16).padStart(6,'0')}}))});return d}
};
const sn=UI.buildSelect;
G.steps0Orig=G.steps0;G.steps0=sv=>sv.farm?sv.units.length+' units':G.steps0Orig(sv);
})(window);
