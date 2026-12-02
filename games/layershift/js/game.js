/* Layer Shift — game core: state, steps, runs, camera, loop, save */
(function(g){
'use strict';
const LS=g.LS,W=LS.W,THREE=g.THREE,PI=Math.PI;
const S=LS.S={},G=LS.G={};
const $=s=>document.querySelector(s);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const rnd=(a,b)=>a+Math.random()*(b-a);
const KEY='layer-shift-v2';
G.money=n=>'$'+(Math.round(n*100)/100).toLocaleString(undefined,{minimumFractionDigits:n%1?2:0,maximumFractionDigits:2});
G.dur=s=>{s=Math.max(0,Math.round(s));const h=Math.floor(s/3600),m=Math.floor(s%3600/60);return h?h+'h '+String(m).padStart(2,'0')+'m':m?m+'m '+String(s%60).padStart(2,'0')+'s':s+'s'};
G.ask=(msg,yes,label)=>{const o=document.createElement('div');o.className='modal';const bx=document.createElement('div');bx.className='mb2';const p=document.createElement('p');p.textContent=msg;const r=document.createElement('div');r.className='row';const y=document.createElement('button');y.className='btn primary';y.textContent=label||'Yes';const n=document.createElement('button');n.className='btn';n.textContent='Cancel';y.onclick=()=>{o.remove();yes()};n.onclick=()=>o.remove();r.append(y,n);bx.append(p,r);o.append(bx);document.body.append(o)};
G.toast=(msg,kind)=>{const t=document.createElement('div');t.className='toast '+(kind||'');t.textContent=msg;$('#toasts').appendChild(t);setTimeout(()=>t.classList.add('out'),3800);setTimeout(()=>t.remove(),4400)};
const kindFor=mc=>mc.eng==='fdm'?'fdm':mc.eng==='cnc'?'cnc':mc.eng==='cutter'?'cut':mc.eng==='press'?'press':'proc';
G.kindFor=kindFor;

/* ---------- save ---------- */
G.save=()=>{if(!S.mcId||S.demo)return;if(S.units&&G.saveFarm)return G.saveFarm();try{localStorage.setItem(KEY,JSON.stringify({v:2,mcId:S.mcId,cash:S.cash,inv:S.inv,loaded:S.loaded,useKey:S.useKey,done:S.done,built:S.built,cond:S.cond,parts:S.parts,offers:S.offers,active:S.active,clock:S.clock,warp:S.warp,blade:S.blade,saved:S.sim&&S.sim.saved,fast:S.fast,uid:S.uid,delivered:S.delivered}))}catch(e){}};
G.hasSave=()=>{try{const s=JSON.parse(localStorage.getItem(KEY)||'null');return s&&s.v===2&&(s.farm||LS.machine(s.mcId))?s:null}catch(e){return null}};
G.wipe=()=>{try{localStorage.removeItem(KEY)}catch(e){}};

/* ---------- new / continue ---------- */
function starter(mc){
 const c=LS.MATS.filter(m=>LS.compat(mc,m).ok).sort((a,b)=>(a.diff||1)-(b.diff||1)||a.price-b.price);
 return c[0];}
G.starter=starter;
G.newGame=function(mcId){
 const mc=LS.machine(mcId);
 Object.assign(S,{mcId,mc,ender:/Ender-2/.test(mc.name),cash:Math.round(500+Math.min(mc.price,250000)*.12),inv:{},loaded:null,useKey:null,done:{},built:[],parts:[],active:[],offers:[],clock:8*3600,warp:10,blade:null,fast:false,uid:1,delivered:0,run:null});
 S.cond=S.ender?LS.newBuildCond():LS.factoryCond(mc);S.cond.commission={};
 const m=starter(mc);if(m){const col=(m.cols&&m.cols[0])||'White';S.inv[m.id+'|'+col]=m.amt*(S.ender?.4:1)}
 if(S.ender)S.loaded=null;
 G.enter(null)};
G.readyOpts=function(mid){const mc=LS.machine(mid),ender=/Ender-2/.test(mc.name),o={fast:true,cond:LS.factoryCond(mc)};o.cond.commission={levelOk:true};
 if(ender){o.built=LS.PART_VIS.slice();o.done={};LS.ENDER_STEPS.forEach((s,si)=>s.acts.forEach((a,ai)=>o.done[si+'.'+ai]=1))}
 if(mc.eng==='fdm'){const pla=LS.MATS.find(m=>m.name==='PLA');o.loaded={id:pla.id,color:'White',key:pla.id+'|White'};o.useKey=o.loaded.key}
 return o};
G.quickStart=function(mcId){const o=G.readyOpts(mcId);G.newGame(mcId);Object.assign(S,{cond:o.cond,done:o.done||{},built:o.built||[],fast:true});
 if(o.loaded){const pla=LS.mat(o.loaded.id);S.loaded=o.loaded;S.useKey=o.useKey;S.inv[o.loaded.key]=Math.max(S.inv[o.loaded.key]||0,pla.amt)}
 G.enter(null);const c=W.ctl();if(c&&c.spoolColor&&o.loaded)c.spoolColor(LS.colorHex('White'));G.save();G.fly('machine');
 G.toast('⚡ Ready to print: '+S.mc.name+' is built, calibrated and loaded. Slice a model on the Computer and hit print.','good');LS.UI.openStation('comp')};
G.continueGame=function(sv){
 if(sv.farm)return G.continueFarm(sv);
 const mc=LS.machine(sv.mcId);
 Object.assign(S,{mcId:sv.mcId,mc,ender:/Ender-2/.test(mc.name),cash:sv.cash,inv:sv.inv||{},loaded:sv.loaded,useKey:sv.useKey,done:sv.done||{},built:sv.built||[],cond:sv.cond,parts:sv.parts||[],offers:sv.offers||[],active:sv.active||[],clock:sv.clock||28800,warp:sv.warp||10,blade:sv.blade,fast:sv.fast,uid:sv.uid||1,delivered:sv.delivered||0,run:null});
 G.enter(sv.saved)};
G.showGame=()=>{$('#select').style.display='none';$('#hud').style.display='flex';$('#nav').style.display='flex';$('#task').style.display='block'};
G.setName=()=>{const n=$('#mname');if(!n)return;n.textContent=S.units?(G.farmCfg().name+' · unit '+(S.activeIdx+1)+'/'+S.units.length+' · '+S.mc.name):S.mc.name};
G.enter=function(savedFw){
 const mc=S.mc;S.units=null;S.activeIdx=0;S.farm=null;W.clearFarm&&W.clearFarm();const nf=$('#navfarm');if(nf)nf.style.display='none';G.showGame();G.setName();
 S.sl=null;S.panel=null;S.lock=null;S.lastPart=S.parts.length?S.parts[S.parts.length-1]:null;S.bedBusy=false;const ctl=W.setMachine(mc);
 if(S.ender)ctl.setBuilt(S.built);else ctl.revealAll&&ctl.revealAll();
 if(S.ender&&G.commissioned()){ctl.revealAll()}
 S.sim=new LS.Sim(mc,S.cond,{kind:kindFor(mc)});
 if(savedFw){S.sim.saved=savedFw;S.sim.fw.esteps=savedFw.esteps;S.sim.fw.pid=Object.assign({},savedFw.pid);S.sim.fw.zoff=savedFw.zoff}
 S.sim.onEvent=onSim;S.sim.log=[];
 if(S.loaded){const m=LS.mat(S.loaded.id);if(m&&m.col!==undefined);ctl.spoolColor&&ctl.spoolColor(LS.colorHex(S.loaded.color))}
 if(!S.offers.length)G.newOffers();
 W.setBoard(S.offers);G.benchSync();
 G.fly('machine',true);G.hud();LS.UI.open(null);
 LS.UI.refreshTask();
 G.toast(S.ender?'Welcome! Open the assembly guide (G) to start building your Ender-2.':'Welcome! Open the guide (G) to commission '+mc.name+'.');
};
G.menu=function(){G.save();S.units=null;S.farm=null;W.clearFarm&&W.clearFarm();S.sim=null;S.mcId=null;S.run=null;LS.UI.open(null);$('#hud').style.display=$('#nav').style.display=$('#task').style.display='none';$('#select').style.display='flex';LS.UI.buildSelect()};

/* ---------- steps ---------- */
G.steps=()=>S.ender?LS.ENDER_STEPS:(LS.COMMISSION[S.mc.eng]||[]);
G.cur=function(){const st=G.steps();for(let si=0;si<st.length;si++)for(let ai=0;ai<st[si].acts.length;ai++)if(!S.done[si+'.'+ai])return{si,ai,step:st[si],act:st[si].acts[ai]};return null};
G.commissioned=()=>S.fast||!G.cur();
G.isDone=(si,ai)=>!!S.done[si+'.'+ai];
G.complete=function(si,ai){S.done[si+'.'+ai]=1;G.save();LS.UI.refreshTask();if(!G.cur()&&!S.fast){G.toast('🎉 '+S.mc.name+' commissioned! You are free to print anything.','good');if(W.ctl()&&W.ctl().revealAll)W.ctl().revealAll()}};
G._revT=0;G.reveal=function(vis){G._revT=Date.now();const c=W.ctl();(vis||[]).forEach(id=>{c.reveal(id);if(!S.built.includes(id))S.built.push(id)});G.save()};
G.unreveal=id=>{S.built=S.built.filter(x=>x!==id);W.ctl().hide(id)};
/* may a program with this model start now? */
G.canPrint=function(modelOrJob){
 if(S.fast||!G.cur())return true;
 const c=G.cur();if(c.act.k==='slice'&&(c.act.model===modelOrJob))return true;
 G.toast('Finish the commissioning guide first — the current step is: '+(c.act.label||c.step.t),'warn');return false};

/* ---------- jobs ---------- */
const CLIENTS=['Maya','Dev','Ottoline','Sam K.','Roborace club','Elm St. Library','Tanaka Lab','Hobby Hut','Priya','Café Nord','Gus','Studio 9'];
G.newOffers=function(){
 const out=[];
 for(let i=0;i<6;i++){
  const mc=S.units?S.units[Math.floor(Math.random()*S.units.length)].mc:S.mc,eng=mc.eng;let pool;
  if(eng==='cnc')pool=Object.keys(LS.CNC_JOBS).map(id=>({id,name:LS.CNC_JOBS[id].name}));
  else if(eng==='cutter')pool=Object.keys(LS.CUT_JOBS).map(id=>({id,name:LS.CUT_JOBS[id].name}));
  else if(eng==='press')pool=Object.keys(LS.PRESS_JOBS).map(id=>({id,name:LS.PRESS_JOBS[id].name}));
  else pool=['cube','cyl','tube','vase','cone','sphere','gear','bracket','stand','bar','torus'].map(id=>({id,name:LS.MODELS[id].name}));
  const k=Math.pow(clamp(mc.price/150,1,3000),.42);
  const p=pool[Math.floor(Math.random()*pool.length)];const min=[55,60,65,70,75,80][Math.floor(Math.random()*6)];
  out.push({id:S.uid++,model:p.id,title:p.name,sub:CLIENTS[Math.floor(Math.random()*CLIENTS.length)]+' · score ≥ '+min,min,reward:Math.round((14+Math.random()*22)*k)})}
 S.offers=out};

/* ---------- bench visuals ---------- */
G.benchSync=()=>W.setBenchParts(S.parts.filter(p=>!p.onBed&&!p.gone).map(p=>({color:p.color,h:(p.h||20)/150})));

/* ---------- camera ---------- */
const cam={x:0,z:2.6,yaw:0,pitch:-.12,tw:null};
const SPOTS={machine:{p:[0,1.62,1.6],l:[0,1.25,-1.7]},machineClose:{p:[0,1.5,0],l:[0,1.2,-1.7]},comp:{p:[2.6,1.5,2.5],l:[2.6,1.2,4.5]},shelf:{p:[-3.7,1.55,-.6],l:[-5.7,1.35,-.6]},bench:{p:[3.6,1.6,-1.3],l:[5.4,1.0,-1.3]},board:{p:[-3.9,1.7,3.0],l:[-5.9,1.9,3.0]},racks:{p:[0,1.65,-1.0],l:[0,1.3,-4.6]},machineL:{p:[-1.1,1.55,-.1],l:[0,1.2,-1.7]},machineR:{p:[1.1,1.55,-.1],l:[0,1.2,-1.7]}};
function look(p,l){const dx=l[0]-p[0],dz=l[2]-p[2];return{yaw:Math.atan2(-dx,-dz),pitch:Math.atan2(l[1]-p[1],Math.hypot(dx,dz))}}
G.fly=function(name,instant){const s=SPOTS[name];if(!s)return;const a=look(s.p,s.l);
 if(instant){cam.x=s.p[0];cam.z=s.p[2];cam.y=s.p[1];cam.yaw=a.yaw;cam.pitch=a.pitch;return}
 let dy=a.yaw-cam.yaw;while(dy>PI)dy-=2*PI;while(dy<-PI)dy+=2*PI;
 cam.tw={t:0,x0:cam.x,z0:cam.z,y0:cam.y||1.6,yaw0:cam.yaw,x1:s.p[0],z1:s.p[2],y1:s.p[1],yaw1:cam.yaw+dy,p0:cam.pitch,p1:a.pitch}};
cam.y=1.6;G.cam=cam;

/* ---------- sim events ---------- */
function onSim(e){
 const run=S.run;
 if(e.t==='log'){LS.UI.termAppend(e.text);return}
 if(e.t==='seg'&&run&&run.parsed){const i=run.parsed.lineSeg[e.line];if(i>=0){run.qmap[i]=e.q;const c=W.ctl();c.beadEvent(i,e.q,run.tool);run.ptr=Math.max(run.ptr,i+1)}return}
 if(e.t==='layer'&&run){run.layer=e.n;return}
 if(e.t==='fail'){G.toast('⚠ '+e.msg,'bad');return}
 if(e.t==='pause'){G.toast('Program paused: '+e.msg,'warn');return}
 if(e.t==='error'){G.toast('⛔ '+e.msg,'bad');if(run)G.finishRun(true,e.msg);LS.UI.live&&LS.UI.live(true);return}
 if(e.t==='done'&&run&&run.kind!=='press'){G.finishRun(false)}
}

G.onSim=onSim;
G.mkOn=u=>e=>{if(S.units&&u!==S.units[S.activeIdx]){const r=u.run;if(e.t==='done'&&r&&r.kind!=='press')u.pend={ab:false};else if(e.t==='error'&&r)u.pend={ab:true,why:e.msg};else if(e.t==='seg'&&r&&r.parsed){r.qmap[r.parsed.lineSeg[e.line]]=e.q}return}onSim(e)};
/* ---------- runs ---------- */
G.consumeFor=function(mat,stats,frac){
 if(!mat)return 0;const u=mat.unit;let need;
 if(['pcs','sheet','sheets','piece','pieces','board','boards'].includes(u))need=1;
 else{need=(stats&&stats.grams)||10;if(u==='ml')need/=(mat.dens||1.1)}
 return need*(frac==null?1:frac)};
G.start=function(p){
 if(S.run){G.toast('A job is already running.','warn');return false}
 if(S.bedBusy){G.toast('Remove the finished part from the machine first (Machine panel).','warn');return false}
 if(!G.canPrint(p.gate))return false;
 const mc=S.mc,sim=S.sim,mat=p.mat;
 const key=p.matKey,have=S.inv[key]||0,need=G.consumeFor(mat,p.stats);
 if(mat&&have<need*.98){G.toast('Not enough '+mat.name+' in stock ('+Math.round(have)+' of ~'+Math.ceil(need)+' '+mat.unit+'). Buy more at the materials shelf.','bad');return false}
 if(mc.eng==='fdm'&&(!S.loaded||S.loaded.key!==key)){G.toast('Load that material into the extruder first (Machine panel).','warn');return false}
 const run=S.run={kind:p.kind,mode:p.mode,modelId:p.modelId,mat,matKey:key,cfg:p.cfg,stats:p.stats,label:p.label,gate:p.gate,model:p.modelBase,qmap:{},ptr:0,layer:0,N:(p.stats&&p.stats.layers)||1,tool:p.tool,t0:S.clock,color:p.color||'#cfd4da',text:p.text,eng:mc.eng,post:p.post||{}};
 if(!G._bg){const c0=W.ctl();c0.clearBeads();c0.clearPart&&c0.clearPart()}
 if(p.kind==='press'){run.total=p.press.time;run.t=0;run.press=p.press;S.bedBusy=true;G.toast('Press closed — timer running.');LS.UI.live&&LS.UI.live(true);return true}
 const sk=p.kind==='fdm'?'fdm':p.kind==='cnc'?'cnc':p.kind==='cut'?'cut':'proc';
 sim.kind=sk;sim.opts={kind:sk,mat:mat,firstH:p.cfg&&p.cfg.lh1,tool:p.tool};
 sim.halted=false;sim.load(p.text);S.bedBusy=true;
 const mode=sk==='fdm'||sk==='proc'?'fdm':sk;run.parsed=LS.parseProgram(p.text,mode);
 run.renderBeads=p.kind==='fdm'||p.render==='beads';run.reveal=p.kind!=='fdm'&&run.renderBeads;if(!G._bg)G.initVisuals(run);
 if(S.warp<60&&p.kind!=='cut'){S.warp=120;G.toast('Time warp set to 120× — change it with the ⏩ control.')}
 LS.UI.live&&LS.UI.live(true);return true};
G.initVisuals=function(run){const ctl=W.ctl();ctl.clearBeads();ctl.clearPart&&ctl.clearPart();if(!run||run.kind==='press')return;
 if(run.kind==='fdm'||run.renderBeads){ctl.beadH=run.cfg&&run.cfg.lh||.2;ctl.beadW=run.cfg&&run.cfg.w||.42;ctl.initBeads(run.parsed,run.color,'fdm')}
 else if(run.kind==='cnc')ctl.initBeads(run.parsed,'#222','cnc');else if(run.kind==='cut')ctl.initBeads(run.parsed,'#111','cut');
 else{ctl.setPart&&ctl.setPart(run.modelId,run.color);ctl.setPartProgress&&ctl.setPartProgress(0)}};
G.restoreVisuals=function(){const run=S.run||S.lastRun;const c=W.ctl();if(!run||!S.bedBusy||!c||run.kind==='press')return;G.initVisuals(run);const P=run.parsed;
 if(P&&c.beadMesh){let n=P.segs.length;if(S.run){if(run.reveal){n=0;while(n<P.segs.length&&P.segs[n].line<S.sim.pi)n++}else n=run.ptr}for(let i=0;i<n;i++)c.beadEvent(i,run.qmap[i]||0,run.tool);run.ptr=n}
 else if(c.part&&c.setPartProgress)c.setPartProgress(S.run?run.layer/run.N:1)};
G.finishRun=function(aborted,why){
 const run=S.run;if(!run)return;const sim=S.sim,mc=S.mc,mat=run.mat;S.run=null;S.lastRun=run;
 let a;
 if(run.kind==='press')a=LS.G.assessPress(run);
 else if(run.kind==='fdm')a=LS.assessFDM(sim,run.modelId,run.cfg,mat);
 else if(run.kind==='cnc')a=G.assessCNC(sim,run);
 else if(run.kind==='cut')a=G.assessCut(run);
 else a=LS.assessProcess(mc,mat||{},run.cfg||{},LS.MODELS[run.modelId]||{},S.cond);
 if(aborted&&a.score>25){a.score=Math.min(a.score,20);a.list.unshift({sev:3,id:'abort',what:'The job stopped before it finished: '+(why||'aborted'),cause:why||'',fix:'Fix the cause and run it again.'})}
 const frac=aborted?clamp(sim.progress?sim.progress():.5,.1,1):1;
 const used=G.consumeFor(mat,run.stats,frac);if(mat&&S.inv[run.matKey]!=null){S.inv[run.matKey]=Math.max(0,S.inv[run.matKey]-used);if(S.inv[run.matKey]<.5)delete S.inv[run.matKey]}
 if(S.loaded&&S.loaded.key===run.matKey&&!S.inv[run.matKey]){S.loaded=null;G.toast('Filament ran out.','warn')}
 const m=LS.MODELS[run.modelId]||{};
 const part={uid:S.uid++,model:run.model||run.modelId,name:(m.name||run.label||'Part'),score:a.score,list:a.list,dims:a.dims,mat:mat?mat.name:'—',color:run.color,eng:mc.eng,h:m.h||20,onBed:true,post:{},t:S.clock,aborted:!!aborted,failed:!!a.failed||aborted};
 S.parts.push(part);S.lastPart=part;
 if(run.kind==='fdm'&&sim.job&&sim.job.failed)part.failed=true;
 if(!G._bg&&run.kind!=='fdm'&&run.kind!=='cnc'&&run.kind!=='cut'&&run.kind!=='press'){const c=W.ctl();if(c.partPlane)c.setPartProgress&&c.setPartProgress(1)}
 sim.stop();sim.halted=false;
 // commissioning slice action satisfied?
 const cur=G.cur();if(!aborted&&cur&&cur.act.k==='slice'&&cur.act.model===run.gate){G.complete(cur.si,cur.ai)}
 G.toast((G._bg?mc.name+': ':'')+(aborted?'Job aborted. ':'Job finished. ')+'Quality score '+part.score+'/100. Remove the part from the machine.',part.score>=75?'good':part.score>=50?'warn':'bad');
 G.save();LS.UI.live&&LS.UI.live(true);LS.UI.refreshTask()};
G.stopRun=function(){const run=S.run;if(!run)return;if(run.kind==='press'){S.run=null;S.bedBusy=false;G.toast('Press opened — transfer cancelled.','warn');LS.UI.live&&LS.UI.live(true);return}
 G.finishRun(true,'stopped by operator')};
G.removePart=function(){if(S.run){G.toast('Stop the job first.','warn');return}
 const p=S.lastPart;if(p)p.onBed=false;S.bedBusy=false;S.lastRun=null;if(!G._bg){const c=W.ctl();c.clearBeads();c.clearPart&&c.clearPart();if(c.lid)c.lid.rotation.x=-1.1}G.benchSync();G.save();G.toast('Part moved to the workbench.');LS.UI.live&&LS.UI.live(true)};

/* ---------- assessments for non-FDM kinds ---------- */
G.assessCNC=function(sim,run){const j=sim.job||{},codes=j.codes||{},tot=Math.max(1,j.segs||1),list=[];let score=96;
 const fr=k=>(codes[k]||0)/tot;
 if(j.failed){score=Math.min(score,25);list.push({sev:3,id:'snap',what:'The cut failed: '+j.failed.why,cause:'Feed too high for the spindle speed, or too much depth per pass.',fix:'Lower feed, raise rpm, or reduce stepdown (chip load ≈ feed ÷ (rpm × flutes)).'})}
 if(fr(1)>.1){score-=Math.min(25,fr(1)*60);list.push({sev:2,id:'rub',what:'Burn marks and a rough, fuzzy edge: the bit rubbed instead of cutting.',cause:'Chip load too small (feed too low for the rpm).',fix:'Raise feed or lower rpm so chips are real chips, not dust.'})}
 if(fr(2)>.1){score-=Math.min(25,fr(2)*50);list.push({sev:2,id:'chat',what:'Chatter and torn edges.',cause:'Chip load too large for the machine rigidity.',fix:'Lower feed or depth per pass.'})}
 if(j.zeroBad){score-=35;list.push({sev:3,id:'zero',what:'Cut depth is wrong: work zero was never set.',cause:'Z0 was wherever the spindle happened to be.',fix:'Touch off the bit on the stock top and press "Set zero" (G92 X0 Y0 Z0) before running.'})}
 if(S.mc.rig<=1&&(run.cfg&&run.cfg.depth>6)){score-=8;list.push({sev:1,id:'deep',what:'The light-duty frame flexed on the deep cut.',cause:'Too deep for a hobby machine.',fix:'Use several shallower passes.'})}
 return{score:Math.max(0,Math.round(score)),list,failed:!!j.failed}};
G.assessCut=function(run){const m=run.mat,cfg=run.cfg,list=[];let score=96;const r=cfg.force/(m.force||200);
 if(S.blade&&m.blade&&S.blade!==m.blade){score-=30;list.push({sev:2,id:'blade',what:'Ragged or incomplete cuts: wrong blade.',cause:'The installed blade is "'+S.blade+'" but this stock needs "'+m.blade+'".',fix:'Swap in the '+m.blade+' blade in the Machine panel.'})}
 else if(!S.blade){score-=30;list.push({sev:3,id:'noblade',what:'No blade was installed.',cause:'The carriage was empty.',fix:'Install a blade first.'})}
 if(r<.7){const ok=cfg.passes>=2&&r*cfg.passes>=.9;if(!ok){score-=Math.min(45,(1-r)*70);list.push({sev:3,id:'light',what:'The blade did not cut through the material.',cause:'Pressure '+cfg.force+' g is below the ~'+m.force+' g this stock needs.',fix:'Raise pressure or add a second pass.'})}}
 else if(r>1.6){score-=25;list.push({sev:2,id:'heavy',what:'The cut went through the carrier / mat.',cause:'Pressure '+cfg.force+' g is far above the ~'+m.force+' g needed.',fix:'Lower the pressure.'})}
 if(cfg.speed>150){score-=8;list.push({sev:1,id:'fast',what:'Rounded corners and wobble in tight curves.',cause:'Cut speed too high.',fix:'Lower the speed for fine detail.'})}
 return{score:Math.max(0,Math.round(score)),list}};
LS.G.assessPress=function(run){const m=run.mat||{},p=run.press,list=[];let score=96;const dT=Math.abs(p.temp-m.temp),dt=Math.abs(p.time-m.time)/m.time;
 if(dT>8){score-=Math.min(40,dT*1.4);list.push({sev:dT>20?3:2,id:'temp',what:p.temp<m.temp?'The transfer did not bond: it peels at the edges.':'Scorched fabric and a shiny, bleeding transfer.',cause:'Platen at '+p.temp+' °C, recipe says '+m.temp+' °C.',fix:'Set '+m.temp+' °C.'})}
 if(dt>.25){score-=Math.min(30,dt*50);list.push({sev:2,id:'time',what:p.time<m.time?'Under-pressed: adhesive not fully activated.':'Over-pressed: fading and a hard feel.',cause:'Time '+p.time+' s vs '+m.time+' s recommended.',fix:'Use about '+m.time+' s.'})}
 if(p.pres!==m.pres){score-=14;list.push({sev:1,id:'pres',what:'Uneven transfer.',cause:'Pressure "'+p.pres+'" instead of "'+m.pres+'".',fix:'Set the pressure to '+m.pres+'.'})}
 return{score:Math.max(0,Math.round(score)),list}};

/* ---------- main loop ---------- */
let last=0,acc=0,keys={},drag=null,moved=0,hoverT=0;
function frame(ms){
 requestAnimationFrame(frame);const dt=Math.min(.05,(ms-last)/1000||0);last=ms;
 const sim=S.sim,ctl=W.ctl();
 // camera
 if(cam.tw){const t=cam.tw;t.t=Math.min(1,t.t+dt/.9);const e=t.t<.5?2*t.t*t.t:1-Math.pow(-2*t.t+2,2)/2;cam.x=t.x0+(t.x1-t.x0)*e;cam.z=t.z0+(t.z1-t.z0)*e;cam.y=t.y0+(t.y1-t.y0)*e;cam.yaw=t.yaw0+(t.yaw1-t.yaw0)*e;cam.pitch=t.p0+(t.p1-t.p0)*e;if(t.t>=1)cam.tw=null}
 else{const sp=(keys.Shift?3:1.6)*dt,fx=-Math.sin(cam.yaw),fz=-Math.cos(cam.yaw);let mx=0,mz=0;
  if(keys.w||keys.ArrowUp){mx+=fx;mz+=fz}if(keys.s||keys.ArrowDown){mx-=fx;mz-=fz}if(keys.a){mx+=fz;mz-=fx}if(keys.d){mx-=fz;mz+=fx}
  if(keys.ArrowLeft)cam.yaw+=1.6*dt;if(keys.ArrowRight)cam.yaw-=1.6*dt;
  cam.x=clamp(cam.x+mx*sp,-5.4,5.4);cam.z=clamp(cam.z+mz*sp,-4.4,4.6)}
 const c=W.camera;c.position.set(cam.x,cam.y,cam.z);c.rotation.order='YXZ';c.rotation.y=cam.yaw;c.rotation.x=cam.pitch;
 if(sim&&ctl){
  const active=sim.busy()||sim.hotTarget>0||sim.bedTarget>0||(S.run&&S.run.kind==='press');
  const sdt=active?dt*S.warp:dt;
  if(S.run&&S.run.kind==='press'){const r=S.run;r.t+=sdt;if(r.t>=r.total){const run=r;S.run=run;G.finishRun(false)}}
  else sim.update(sdt);
  S.clock+=sdt;
  ctl.sync(sim,dt,ms/1000);
  const run=S.run;
  if(run){
   if(run.reveal&&run.parsed){const lim=sim.pi;while(run.ptr<run.parsed.segs.length&&run.parsed.segs[run.ptr].line<lim){ctl.beadEvent(run.ptr,0,run.tool);run.ptr++}}
   const lv={spindle:sim.spindle||sim.fan>0,pos:sim.pos,busy:sim.busy};
   if(run.kind==='proc'||run.kind==='press')ctl.layerVis(lv,run.kind==='press'?(run.t/run.total)*1:run.layer,run.kind==='press'?1:run.N,true,ms/1000);
   if(run.kind==='press'&&ctl.lid)ctl.lid.rotation.x=-0.02;
  }
 }
 if(G.tickBg)G.tickBg(dt);
 acc+=dt;hoverT+=dt;if(acc>.25){acc=0;G.hud();LS.UI.live&&LS.UI.live()}
 if(hoverT>.1&&!drag){hoverT=0}
 W.render();
}
G.hud=function(){
 if(!S.sim)return;const sim=S.sim,mc=S.mc;
 $('#cash').textContent=G.money(S.cash);const d=Math.floor(S.clock/86400)+1,h=(S.clock%86400)/3600;
 $('#clock').textContent='Day '+d+' · '+String(Math.floor(h)).padStart(2,'0')+':'+String(Math.floor(h%1*60)).padStart(2,'0');
 $('#warp').textContent=S.warp+'×';W.drawClock(h);
 const l1=mc.name;let l2,l3=[];const run=S.run;
 if(mc.eng==='fdm'){l2='T '+sim.hot.toFixed(0)+'/'+sim.hotTarget.toFixed(0)+'  B '+sim.bed.toFixed(0)+'/'+sim.bedTarget.toFixed(0)}
 else if(mc.eng==='cnc'){l2=sim.spindle?'SPINDLE '+sim.rpm+' rpm':'SPINDLE OFF'}
 else l2=run?'RUNNING':'IDLE';
 if(run){const pr=run.kind==='press'?run.t/run.total:sim.progress();l3.push((run.label||'Job').slice(0,28));l3.push('Progress '+Math.round(pr*100)+'%  '+(run.kind==='proc'?'layer '+run.layer+'/'+run.N:''));
  l3.push('X'+sim.cur.x.toFixed(1)+' Y'+sim.cur.y.toFixed(1)+' Z'+sim.cur.z.toFixed(2))}
 else{const c=G.cur();l3.push(c?('Next: '+(c.act.label||c.step.t)).slice(0,34):'Machine ready');l3.push(sim.halted?'HALTED - M999 to restart':'Ready')}
 W.drawMonitor(S.monOverride||[l1,l2].concat(l3));if(S.units&&G.farmLights)G.farmLights();
 const bar=$('#hudrun');if(bar){if(run){const pr=run.kind==='press'?run.t/run.total:sim.progress();bar.style.display='block';bar.firstElementChild.style.width=Math.round(pr*100)+'%'}else bar.style.display='none'}
};

/* ---------- input ---------- */
G.initInput=function(canvas){
 addEventListener('keydown',e=>{if(/INPUT|TEXTAREA|SELECT/.test(e.target.tagName))return;keys[e.key.length===1?e.key.toLowerCase():e.key]=true;if(e.shiftKey)keys.Shift=true;
  const m={g:'guide',m:'machine',c:'comp',t:'shelf',b:'bench',j:'board'}[e.key.toLowerCase()];if(m&&!e.ctrlKey&&!e.metaKey)LS.UI.openStation(m);if(e.key==='Escape')LS.UI.open(null)});
 addEventListener('keyup',e=>{keys[e.key.length===1?e.key.toLowerCase():e.key]=false;if(!e.shiftKey)keys.Shift=false});
 canvas.addEventListener('pointerdown',e=>{drag={x:e.clientX,y:e.clientY};moved=0;canvas.setPointerCapture(e.pointerId)});
 canvas.addEventListener('pointermove',e=>{
  if(drag){const dx=e.clientX-drag.x,dy=e.clientY-drag.y;drag.x=e.clientX;drag.y=e.clientY;moved+=Math.abs(dx)+Math.abs(dy);if(moved>4){cam.tw=null;cam.yaw-=dx*.0042;cam.pitch=clamp(cam.pitch-dy*.0042,-1.2,1.2)}return}
  if(!S.sim)return;const h=W.pick(e.clientX,e.clientY);W.hover(h);canvas.style.cursor=h?'pointer':'grab';const t=$('#tip');if(h){t.style.display='block';t.textContent=h.entry.label;t.style.left=(e.clientX+14)+'px';t.style.top=(e.clientY+12)+'px'}else t.style.display='none'});
 canvas.addEventListener('pointerup',e=>{if(drag&&moved<5&&S.sim){const h=W.pick(e.clientX,e.clientY);if(h){if(h.entry.type==='unit')G.switchUnit(h.entry.idx);else LS.UI.openStation(h.entry.type)}}drag=null});
 addEventListener('resize',W.resize);
};
G.boot=function(){
 const canvas=$('#c');W.init(canvas);G.initInput(canvas);LS.UI.buildSelect();requestAnimationFrame(frame);
 setInterval(()=>{if(S.sim)G.save()},15000);
 const ph=S.ph;W.drawMonitor(['LAYER SHIFT','Choose a machine','']);};
G.cam=cam;

G.actPart=function(si,ai){const st=G.steps()[si];if(!st)return null;let pa=st.acts[ai]&&st.acts[ai].k==='part'?st.acts[ai]:null,i;if(!pa){for(i=ai-1;i>=0&&!pa;i--)if(st.acts[i].k==='part')pa=st.acts[i];for(i=ai+1;i<st.acts.length&&!pa;i++)if(st.acts[i].k==='part')pa=st.acts[i]}return pa?pa.vis[0]:null};
G.boltFx=function(si,ai,i,n,ok){if(!S.ender||G._bg)return;const c=W.ctl(),pid=G.actPart(si,ai);if(c&&c.bolt&&pid)c.bolt(pid,i,n,ok)};
/* ---- build walkthrough: camera + ghost preview + label per action ---- */
G.focusPart=function(pid){const c=W.ctl();if(!c||!c.partCenter)return false;const f=c.partCenter(pid);if(!f)return false;const d=Math.max(.6,Math.min(1.5,f.r*1.2+.45));
 SPOTS._part={p:[f.c[0]+.32,f.c[1]+.3,f.c[2]+d],l:f.c};G.fly('_part');return true};
G.stepFocus=function(si,ai){if(!S.ender||G._bg||S.demo)return;const key=si+'.'+ai+'.'+(S.mc&&S.mc.id);if(S._fk===key)return;S._fk=key;
 const wait=Math.max(150,1100-(Date.now()-G._revT));
 setTimeout(()=>{if(S._fk!==key||!S.ender)return;const c=W.ctl(),st=G.steps()[si];if(!c||!c.preview||!st)return;const a=st.acts[ai];
  let pa=a&&a.k==='part'?a:null,i;if(!pa){for(i=ai-1;i>=0&&!pa;i--)if(st.acts[i].k==='part')pa=st.acts[i];for(i=ai+1;i<st.acts.length&&!pa;i++)if(st.acts[i].k==='part')pa=st.acts[i]}
  if(!pa){c.preview([]);G.fly('machine');return}
  const pid=pa.vis[0];
  if(a.k==='part'){c.preview(pa.vis);G.focusPart(pid);c.tag(pid,'Next: '+(LS.PARTS[pa.ans]||pid))}
  else{c.preview([]);G.focusPart(pid);c.tag(pid,(a.label||'').replace(/\s*\(.*$/,'').slice(0,40));c.flash(pid)}},wait)};
})(window);
