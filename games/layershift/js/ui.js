/* Layer Shift — UI framework, select screen, assembly guide, machine, shelf, bench, board */
(function(g){
'use strict';
const LS=g.LS,W=LS.W,S=LS.S,G=LS.G,UI=LS.UI={};
const $=s=>document.querySelector(s);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const rnd=(a,b)=>a+Math.random()*(b-a);
const h=(tag,props,...kids)=>{const e=document.createElement(tag);if(props)for(const k in props){const v=props[k];if(k==='class')e.className=v;else if(k==='text')e.textContent=v;else if(k==='html')e.innerHTML=v;else if(k==='value')e.value=v;else if(k==='checked'||k==='disabled'||k==='selected')e[k]=!!v;else if(k.startsWith('on'))e.addEventListener(k.slice(2),v);else if(k==='style'&&typeof v==='object')Object.assign(e.style,v);else if(v!==false&&v!=null)e.setAttribute(k,v===true?'':v)}kids.flat(9).forEach(c=>{if(c==null||c===false)return;e.append(c.nodeType?c:document.createTextNode(c))});return e};
UI.h=h;
const btn=(label,fn,cls,extra)=>h('button',Object.assign({class:'btn '+(cls||''),onclick:fn,text:label},extra||{}));
UI.btn=btn;
const shuffle=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const send=(...c)=>c.forEach(x=>S.sim.send(x));
UI.send=send;
const fnum=(v,d)=>(+v).toFixed(d==null?1:d);

/* ================= SELECT SCREEN ================= */
UI.buildSelect=function(){
 const root=$('#select');root.innerHTML='';
 let grp=LS.S.selGrp||'fdm',q='',sel=null;
 const sv=G.hasSave();
 const head=h('div',{class:'sel-head'},h('div',{class:'logo',text:'LAYER SHIFT'}),h('div',{class:'sub',text:'A 3D-fabrication simulator — pick the one machine your shop will run. Real G-code, real materials, real procedures.'}));
 if(sv){const m=sv.farm?{name:'farm'}:LS.machine(sv.mcId);head.append(h('div',{class:'cont'},h('span',{text:'Saved game: '+m.name+' · '+G.money(sv.cash)+' · '+G.steps0(sv)}),btn('Continue ▶',()=>G.continueGame(sv),'primary'),btn('Delete save',()=>G.ask('Delete your saved game?',()=>{G.wipe();UI.buildSelect()},'Delete'),'sm')))}
 const tabs=h('div',{class:'sel-tabs'});const list=h('div',{class:'sel-list'});const det=h('div',{class:'sel-det'});
 const search=h('input',{class:'sel-search',placeholder:'Search 150+ machines…',oninput:e=>{q=e.target.value.toLowerCase();draw()}});
 const mk=()=>{tabs.innerHTML='';LS.GROUPS.forEach(gp=>{tabs.append(h('button',{class:'stab'+(gp.key===grp&&!q?' on':''),onclick:()=>{grp=gp.key;LS.S.selGrp=grp;search.value='';q='';mk();draw()},text:gp.label.replace(/ — .*/,'').replace('Material extrusion','FDM / FFF').replace('Vat photopolymerization','Resin').replace('Powder bed fusion','PBF')+' ('+LS.MACHINES.filter(m=>m.grp===gp.key).length+')'}))})};
 function draw(){list.innerHTML='';const ms=LS.MACHINES.filter(m=>q?(m.name.toLowerCase().includes(q)||m.grpLabel.toLowerCase().includes(q)):m.grp===grp);
  ms.forEach(m=>{const ender=/Ender-2/.test(m.name);list.append(h('div',{class:'mcard'+(sel===m?' on':'')+(ender?' feat':''),onclick:()=>{sel=m;draw();showDet(m)}},
   h('div',{class:'mn',text:m.name}),h('div',{class:'mm',text:m.vol.join(' × ')+' mm · '+G.money(m.price)}),ender?h('div',{class:'tag',text:'★ Full piece-by-piece build'}):h('div',{class:'tag dim',text:m.grpLabel.split(' — ')[0]})))});
  if(!ms.length)list.append(h('div',{class:'muted',text:'No match.'}))}
 function showDet(m){det.innerHTML='';const ender=/Ender-2/.test(m.name);
  det.append(h('h3',{text:m.name}),h('div',{class:'muted',text:m.grpLabel}),
   h('table',{class:'spec'},...[['Process',m.eng.toUpperCase()+(m.sub?' · '+m.sub:'')],['Build volume',m.vol.join(' × ')+' mm'],['Price (new)',G.money(m.price)],m.tMax?['Max nozzle / bed',m.tMax+' °C / '+m.bedMax+' °C']:null,m.rpmMax?['Spindle / feed',m.rpmMax+' rpm · '+m.feedMax+' mm/min']:null,['Enclosed',m.enc?'yes':'no'],['Starting cash',G.money(Math.round(500+Math.min(m.price,250000)*.12))]].filter(Boolean).map(r=>h('tr',null,h('td',{text:r[0]}),h('td',{text:r[1]})))),
   h('p',{class:'muted',text:ender?'You get a boxed kit: every part, every screw, every belt. Assemble it, wire it, tune it, level it and print a test cube before the machine will take real jobs.':'Arrives ready to use. You still run a short commissioning guide (calibration, first test job) before taking orders.'}),
   m.approx?h('p',{class:'fine',text:'Specs, prices and behaviour are stylised approximations of this machine class — not manufacturer data.'}):null,
   btn(ender?'Build this machine ▶':'Choose this machine ▶',()=>G.newGame(m.id),'primary big'),btn('⚡ Just print — ready to go',()=>G.quickStart(m.id),'big'))}
 root.append(head,search,tabs,h('div',{class:'sel-body'},list,det));mk();draw();showDet(LS.ENDER);sel=LS.ENDER;
 root.append(h('div',{class:'sel-foot',text:'Resin / powder / binder / jet / Cricut formats are shown as G-code-style layer scripts (real machines use proprietary formats). FDM and CNC output is real Marlin / GRBL-style G-code.'}))};
G.steps0=sv=>{const m=LS.machine(sv.mcId),st=/Ender-2/.test(m.name)?LS.ENDER_STEPS:(LS.COMMISSION[m.eng]||[]);let n=0,t=0;st.forEach((s,si)=>s.acts.forEach((a,ai)=>{t++;if(sv.done&&sv.done[si+'.'+ai])n++}));return n+'/'+t+' steps'};

/* ================= PANEL FRAMEWORK ================= */
const PANELS={};
function render(){const p=$('#panel');if(!S.panel){p.style.display='none';p.innerHTML='';return}
 const def=PANELS[S.panel];p.style.display='flex';p.className='panel '+(def.wide?'wide':'');p.innerHTML='';
 const hd=h('div',{class:'ph'},h('b',{text:def.title()}),h('span',{class:'sp'}),btn('✕',()=>UI.open(null),'sm'));
 const body=h('div',{class:'pb'});
 if(def.tabs){const t=h('div',{class:'tabs'});def.tabs().forEach(x=>t.append(h('button',{class:'tab'+(S.tab===x.id?' on':''),onclick:()=>{S.tab=x.id;render()},text:x.label})));p.append(hd,t,body)}else p.append(hd,body);
 def.render(body);UI.live(false)}
UI.render=render;
UI.open=function(name,tab){S.panel=name;if(tab)S.tab=tab;else if(PANELS[name]&&PANELS[name].tabs&&!PANELS[name].tabs().some(t=>t.id===S.tab))S.tab=PANELS[name].tabs()[0].id;render()};
UI.openStation=function(t){const m={machine:['machine','machine'],comp:['comp','comp'],shelf:['shelf','shelf'],bench:['bench','bench'],board:['board','board'],guide:['guide','machine'],farm:['farm','racks']}[t];if(!m)return;G.fly(m[1]);
 if(t==='guide'||(t==='machine'&&S.ender&&!G.commissioned()&&!S.ctlSeen)){S.ctlSeen=true}
 UI.open(m[0],t==='comp'?'slicer':null)};
UI.refreshTask=function(){const c=G.cur(),t=$('#task');if(!S.sim)return;
 if(S.fast||!c){t.innerHTML='<b>✔ Machine ready</b><span>Take jobs from the job board, buy materials, print.</span>';t.onclick=()=>UI.openStation('board');return}
 const st=G.steps();let d=0,n=0;st.forEach((s,si)=>s.acts.forEach((a,ai)=>{n++;if(G.isDone(si,ai))d++}));
 t.innerHTML='<b>'+c.step.t+'</b><span>'+(c.act.label||c.act.text||c.step.txt).slice(0,90)+'</span><i style="width:'+Math.round(d/n*100)+'%"></i>';t.onclick=()=>UI.openStation('guide')};
UI.live=function(force){
 if(force&&S.panel&&['machine','guide','bench'].includes(S.panel)&&!S.noRerender)return render();
 const sim=S.sim;if(!sim)return;
 const set=(id,v)=>{const e=document.getElementById(id);if(e&&e.textContent!==v)e.textContent=v};
 set('lv-hot',fnum(sim.hot)+' / '+fnum(sim.hotTarget,0)+' °C');set('lv-bed',fnum(sim.bed)+' / '+fnum(sim.bedTarget,0)+' °C');
 set('lv-pos','X'+fnum(sim.cur.x)+' Y'+fnum(sim.cur.y)+' Z'+fnum(sim.cur.z,2));set('lv-es',fnum(sim.fw.esteps,2)+' /mm');
 set('lv-state',sim.halted?'HALTED':S.run?(sim.paused?'Paused':'Running'):sim.busy()?'Busy':'Idle');
 const run=S.run;if(run){const pr=run.kind==='press'?run.t/run.total:sim.progress();set('lv-prog',Math.round(pr*100)+'%'+(run.kind==='proc'?' · layer '+run.layer+'/'+run.N:''));
  const eta=(run.stats&&run.stats.time?run.stats.time*(1-pr)/Math.max(.1,1):0);set('lv-eta',run.kind==='press'?G.dur(run.total-run.t):'~'+G.dur(eta)+' (sim time)')}
 const sp=document.getElementById('lv-spool');if(sp)sp.textContent=S.loaded?(LS.mat(S.loaded.id).name+' · '+S.loaded.color+' · '+Math.round(S.inv[S.loaded.key]||0)+' g left'):'— empty —';
 const c=G.cur();if(c&&c.act.k==='cmd'&&typeof c.act.test==='function'){let ok=false;try{ok=c.act.test(sim)}catch(e){}if(ok){G.complete(c.si,c.ai);G.toast('✔ '+(c.act.label||'step').slice(0,60),'good');if(S.panel==='guide')render()}
  const st=document.getElementById('cmd-st');if(st)st.textContent=ok?'✔ done':'waiting for your command…'}};

/* ================= TERMINAL ================= */
function termLine(log,t){String(t).split('\n').forEach(s=>{const d=h('div',{class:/^Error|halt|Failed|Unknown/i.test(s)?'e':/^>/.test(s)?'c':/^echo/.test(s)?'i':''},s);log.append(d)});while(log.children.length>260)log.removeChild(log.firstChild);log.scrollTop=log.scrollHeight}
UI.termAppend=t=>document.querySelectorAll('.term-log').forEach(l=>termLine(l,t));
const HELP='Supported: G0/G1 move · G28 home · G90/G91 · G92 set pos · M104/M109 hotend · M140/M190 bed · M106/M107 fan · M82/M83 · M92 E-steps · M206 Z offset · M220/M221 speed/flow · M301/M303 PID · M500/501/502/503 settings · M105 temps · M114 pos · M115 info · M119 endstops · M3/M4/M5 spindle · G4 dwell · M84 motors off · M999 reset · M112 e-stop.';
UI.terminal=function(height){const sim=S.sim,log=h('div',{class:'term-log'}),hist=S.termHist||(S.termHist=[]);let hi=hist.length;
 (sim.log||[]).slice(-70).forEach(l=>termLine(log,l));
 const inp=h('input',{class:'term-in',placeholder:'G-code… e.g. M105, G28, M104 S200  (Enter to send, ↑ history, “help”)',spellcheck:'false',autocomplete:'off'});
 inp.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Enter'){const v=inp.value.trim();if(!v)return;hist.push(v);hi=hist.length;inp.value='';if(v.toLowerCase()==='help'){termLine(log,HELP);return}v.split(/\n|;;/).forEach(x=>S.sim.send(x))}
  else if(e.key==='ArrowUp'&&hi>0){hi--;inp.value=hist[hi]}else if(e.key==='ArrowDown'){hi=Math.min(hist.length,hi+1);inp.value=hist[hi]||''}});
 return h('div',{class:'term',style:{height:height||'220px'}},log,inp)};

/* ================= GUIDE ================= */
PANELS.guide={title:()=>S.ender?'Ender-2 build manual':S.mc.name+' — commissioning',render(b){
 const st=G.steps(),cur=G.cur();let d=0,n=0;st.forEach((s,si)=>s.acts.forEach((a,ai)=>{n++;if(G.isDone(si,ai))d++}));
 b.append(h('div',{class:'prog'},h('i',{style:{width:Math.round(d/n*100)+'%'}})),h('div',{class:'muted',text:d+' of '+n+' tasks complete'+(cur||S.fast?'':' — machine commissioned ✔')}));
 if(!S.ender&&!S.fast&&cur)b.append(h('div',{class:'fine'},'Experienced? ',btn('Skip guide (assume factory-calibrated)',()=>{S.fast=true;S.cond.commission.levelOk=true;G.save();UI.refreshTask();render()},'sm')));
 b.append(h('label',{class:'chk hintrow'},h('input',{type:'checkbox',checked:S.assist!==false,onchange:e=>{S.assist=e.target.checked;G.save();render()}}),' Show hints — highlight the correct answers'));
 if(S.ender){const tot=[...new Set([].concat(...st.map(s=>[].concat(...s.acts.filter(a=>a.k==='part').map(a=>a.vis)))))];const bl=tot.filter(id=>S.built.includes(id));
  b.append(h('div',{class:'fine',text:'Parts installed in 3D: '+bl.length+' / '+tot.length+(cur&&!G.commissioned()?' — the glowing outline in the room shows where the next part goes':'')}));
  if(cur&&!G.commissioned())G.stepFocus(cur.si,cur.ai)}
 S.open=S.open||{};
 st.forEach((s,si)=>{const all=s.acts.every((a,ai)=>G.isDone(si,ai)),isCur=cur&&cur.si===si;const open=S.open[si]!=null?S.open[si]:isCur;
  const box=h('div',{class:'step'+(all?' done':'')+(isCur?' cur':'')},h('div',{class:'sh',onclick:()=>{S.open[si]=!open;render()}},h('span',{class:'ck',text:all?'✔':isCur?'▶':'○'}),h('b',{text:s.t})));
  if(open){box.append(h('p',{class:'muted',text:s.txt}));
   s.acts.forEach((a,ai)=>{const isA=cur&&cur.si===si&&cur.ai===ai,dn=G.isDone(si,ai);const ab=h('div',{class:'act'+(dn?' done':'')+(isA?' now':'')});
    if(dn){ab.append(h('div',{class:'al'},'✔ ',a.label||a.text||a.k));if(a.k==='plug')ab.append(btn('Re-check wiring',()=>{S.replug=si+'.'+ai;render()},'sm'));if(S.replug===si+'.'+ai)ACT.plug(ab,a,si,ai,true)}
    else if(isA){if(a.label)ab.append(h('div',{class:'al now',text:a.label}));(ACT[a.k]||(()=>{}))(ab,a,si,ai,false)}
    else ab.append(h('div',{class:'al dim',text:'○ '+(a.label||a.text||a.k)}));
    box.append(ab)})}
  b.append(box)});
 if(!cur&&!S.fast)b.append(h('div',{class:'card good'},h('b',{text:'Commissioned!'}),h('p',{text:S.mc.name+' is ready. Buy materials, slice a model (or load your own STL / OBJ / 3MF / SVG / G-code) and take orders from the job board.'})))}};
const ACT={};
const done=(si,ai)=>{G.complete(si,ai);render()};
ACT.info=(b,a,si,ai)=>{b.append(h('p',{text:a.text}),btn(a.btn||'Understood',()=>done(si,ai),'primary'))};
ACT.check=(b,a,si,ai)=>{const cs=a.items.map(t=>h('input',{type:'checkbox'}));const ok=btn('Confirm',()=>{if(cs.every(c=>c.checked))done(si,ai);else G.toast('Tick every item once you have actually done it.','warn')},'primary');
 b.append(...a.items.map((t,i)=>h('label',{class:'chk'},cs[i],' '+t)),ok)};
const hintOn=()=>S.assist!==false;
ACT.part=(b,a,si,ai)=>{const ids=a._o||(a._o=shuffle([a.ans].concat(a.decoys||[])));
 b.append(h('div',{class:'opts'},ids.map(id=>h('button',{class:'opt'+(hintOn()&&id===a.ans?' hint':''),onclick:()=>{if(id===a.ans){G.reveal(a.vis);G.toast('✔ '+LS.PARTS[id]+' installed','good');a._o=null;done(si,ai)}else G.toast('✘ Not this one — "'+(LS.PARTS[id]||id)+'". Read the label: check voltage, size and which machine it is for.','bad')},text:LS.PARTS[id]||id}))))};
ACT.fasten=(b,a,si,ai)=>{let tool=null,left=a.n,looseN=0,ph=0,iv=null;
 const msg=h('div',{class:'muted',text:'Pick the right tool from the toolbox.'});const tb=h('div',{class:'opts tools'});const game=h('div',{class:'tq',style:{display:'none'}});
 Object.keys(LS.TOOLS).forEach(id=>tb.append(h('button',{class:'opt sm'+(hintOn()&&id===a.tool?' hint':''),text:LS.TOOLS[id],onclick:()=>{if(id!==a.tool){S.cond.strip=(S.cond.strip||0)+1;G.toast('✘ Wrong tool: that rounds the screw heads. You need the '+LS.TOOLS[a.tool]+'.','bad');return}tool=id;tb.style.display='none';game.style.display='block';msg.textContent=left+' fasteners to go — press TIGHTEN (or Space) while the marker is in the green band.';start()}})));
 const bar=h('div',{class:'tbar'},h('div',{class:'zone'}),h('div',{class:'mark'}));const info=h('div',{class:'fine'});
 const tight=btn('TIGHTEN',()=>hit(),'primary big');game.append(bar,tight,info);
 function start(){let sp=.9+Math.random()*.4;iv=setInterval(()=>{if(!document.body.contains(bar)){clearInterval(iv);return}ph+=.016*sp;const p=Math.abs(((ph%2)+2)%2-1)*100;bar.lastChild.style.left=p+'%';bar.dataset.p=p},16)}
 function hit(){const p=+bar.dataset.p;let r;
  G.boltFx&&G.boltFx(si,ai,a.n-left,a.n,p>=38&&p<=80);if(p>=38&&p<=64){left--;r='✔ Perfect torque.'}else if(p<38){left--;looseN++;r='Under-torqued — that one is loose.'}else if(p<=80){left--;r='A bit over-tight but holds.'}else{S.cond.strip=(S.cond.strip||0)+1;r='✘ Stripped the thread! Fit a new screw (−$1) and try that one again.';S.cash=Math.max(0,S.cash-1);G.hud()}
  info.textContent=r;msg.textContent=left+' fasteners to go.';
  if(left<=0){clearInterval(iv);if(looseN){game.innerHTML='';game.append(h('p',{text:looseN+' fastener(s) feel loose. Re-tighten them?'}),btn('Re-tighten loose ones',()=>{left=looseN;looseN=0;game.innerHTML='';game.append(bar,tight,info);start();msg.textContent=left+' to go.'},'primary'),btn('Leave as is (risk ringing / wobble)',()=>{S.cond.loose=(S.cond.loose||0)+looseN;done(si,ai)}))}else done(si,ai)}}
 document.addEventListener('keydown',function sp(e){if(!document.body.contains(bar)){document.removeEventListener('keydown',sp);return}if(e.code==='Space'&&game.style.display!=='none'&&!/INPUT|TEXTAREA/.test(e.target.tagName)){e.preventDefault();if(left>0)hit()}});
 b.append(msg,tb,game)};
ACT.tension=(b,a,si,ai)=>{const cur=S.cond[a.key];let v=cur!=null?Math.round(cur):50;
 const val=h('b',{text:v+' '+a.unit.trim()});const rng=h('input',{type:'range',min:0,max:100,value:v,oninput:e=>{v=+e.target.value;val.textContent=v+' '+a.unit.trim();gauge.textContent=reading()}});
 const reading=()=>{const t=v+rnd(-1.2,1.2);return 'Gauge: '+t.toFixed(1)};const gauge=h('div',{class:'fine',text:reading()});
 const band=h('div',{class:'band'},h('i',{style:{left:a.lo+'%',width:(a.hi-a.lo)+'%'}}),rng);
 b.append(h('p',{class:'muted',text:a.hint}),h('div',{class:'row'},'Setting: ',val,h('span',{class:'fine',text:'  target ≈ '+a.lo+'–'+a.hi+' '+a.unit.trim()})),band,gauge,hintOn()?btn('💡 Set to target',()=>{v=Math.round((a.lo+a.hi)/2);rng.value=v;val.textContent=v+' '+a.unit.trim();gauge.textContent=reading()},'sm'):'',
  btn('Apply',()=>{S.cond[a.key]=v;if(v>=a.lo&&v<=a.hi){G.toast('✔ Within range','good');done(si,ai)}else{b.append(h('div',{class:'card warn'},'Outside the recommended range ('+a.lo+'–'+a.hi+'). ',btn('Adjust',()=>render(),'sm'),btn('Accept anyway',()=>done(si,ai),'sm')))}},'primary'))};
ACT.plug=(b,a,si,ai,redo)=>{const socks=[...new Set(a.pairs.map(p=>p[1]))];const sel=a.pairs.map(p=>h('select',{class:'sk'},h('option',{value:'',text:'— socket —'}),shuffle(socks).map(s=>h('option',{value:s,text:s}))));
 const grid=h('div',{class:'plug'});a.pairs.forEach((p,i)=>{grid.append(h('div',{class:'pl',text:p[0]}),sel[i])});
 const fill=hintOn()?btn('💡 Show correct sockets',()=>{a.pairs.forEach((p,i)=>{sel[i].value=p[1];sel[i].classList.add('hint')})},'sm'):'';
 b.append(h('p',{class:'muted',text:'Match each connector to its socket on the board. Mistakes will show up as symptoms (heater not heating, motors homing wrong…) — you can re-check the wiring later.'}),fill,grid,
  btn('Plug everything in',()=>{const ch=sel.map(s=>s.value);if(ch.some(c=>!c)){G.toast('Fill every connector.','warn');return}if(new Set(ch).size<ch.length){G.toast('Two cables are on the same socket.','bad');return}
   const w={},bad=[];a.pairs.forEach((p,i)=>{if(ch[i]!==p[1])bad.push(p)});
   const has=re=>bad.some(p=>re.test(p[0]));
   if(has(/stepper cable/i)&&bad.some(p=>/^[XYZ] stepper/.test(p[0])))w.motorSwap=true;if(has(/limit switch/i))w.endstopSwap=true;if(has(/heater cartridge/i))w.heaterSwap=true;if(has(/thermistor/i))w.thermSwap=true;if(has(/bed power/i))w.bedSwap=true;
   S.cond.wire=w;G.save();if(S.sim)S.sim.cond.wire=w;
   if(!bad.length)G.toast('✔ Wiring matches the board labels.','good');else G.toast('Plugged in. (Verify during the power-on checks.)','warn');
   S.replug=null;if(redo)render();else done(si,ai)},'primary'))};
ACT.measure=(b,a,si,ai)=>{const key=a.key;if(S.cond[key]==null)S.cond[key]=0;const rd=h('b');const upd=()=>{const v=S.cond[key];rd.textContent=(v>=0?'+':'')+v.toFixed(2)+' mm gap';rd.className=Math.abs(v)<=a.tol?'good':'bad'};upd();
 const nudge=d=>()=>{S.cond[key]=+(S.cond[key]+d+rnd(-.03,.03)).toFixed(3);upd()};
 b.append(h('p',{class:'muted',text:a.hint}),h('div',{class:'row'},'Feeler/square reading: ',rd,h('span',{class:'fine',text:'  (tolerance ±'+a.tol+' mm)'})),
  hintOn()?h('div',{class:'row'},btn('💡 Nudge toward square',()=>{const v=S.cond[key];S.cond[key]=+(v*.35).toFixed(3);upd()},'sm')):'',h('div',{class:'row'},btn('◀◀ coarse',nudge(-.2),'sm'),btn('◀ fine',nudge(-.05),'sm'),btn('fine ▶',nudge(.05),'sm'),btn('coarse ▶▶',nudge(.2),'sm')),
  btn('Lock bolts & verify',()=>{if(Math.abs(S.cond[key])<=a.tol){G.toast('✔ Square within tolerance','good');done(si,ai)}else G.toast('Still out of square — nudge it more.','bad')},'primary'))};
ACT.cmd=(b,a,si,ai)=>{b.append(h('p',{class:'muted',text:a.hint||''}),h('div',{class:'fine',id:'cmd-st',text:'waiting for your command…'}));
 if(a.cmds)b.append(h('div',{class:'row'},a.cmds.map(c=>btn('Send: '+c,()=>send(c),'sm'))));
 b.append(UI.terminal('200px'))};
ACT.choose=(b,a,si,ai)=>{b.append(h('div',{class:'opts'},a.opts.map(o=>h('button',{class:'opt'+(hintOn()&&o===a.ans?' hint':''),text:o,onclick:()=>{if(o===a.ans){if(/paper/i.test(a.label||''))S.cond.commission.levelOk=true;if(/^Wearing|Fill/.test(o)||true)G.toast('✔ Correct','good');done(si,ai)}else{G.toast('✘ '+(a.onWrong||'Wrong choice'),'bad');if(/damaged/i.test(a.onWrong||'')){S.cash=Math.max(0,S.cash-25);G.toast('Replacement part: −$25','bad');G.hud()}}}}))))};
ACT.wait=(b,a,si,ai)=>{const key=si+'.'+ai;S.waitT=S.waitT||{};if(S.waitT[key]==null)S.waitT[key]=S.clock;const bar=h('div',{class:'prog'},h('i'));b.append(h('p',{class:'muted',text:a.label}),bar,btn('Check',()=>{if(S.clock-S.waitT[key]>=a.sec)done(si,ai);else G.toast('Not ready yet — raise the time warp.','warn')}))};
ACT.slice=(b,a,si,ai)=>{b.append(h('p',{class:'muted',text:'Open the computer, load the model, slice it with sensible settings and send it to the machine.'}),btn('Open slicer: '+(LS.MODELS[a.model]?LS.MODELS[a.model].name:LS.CNC_JOBS[a.model]?LS.CNC_JOBS[a.model].name:LS.CUT_JOBS[a.model]?LS.CUT_JOBS[a.model].name:LS.PRESS_JOBS[a.model]?LS.PRESS_JOBS[a.model].name:a.model),()=>{S.lock=a.model;S.sl=null;G.fly('comp');UI.open('comp','slicer')},'primary'))};
ACT.inspect=(b,a,si,ai)=>{const p=S.lastPart;
 if(!p){b.append(h('p',{class:'muted',text:'Nothing to inspect yet — print the previous step first.'}));return}
 if(p.onBed){b.append(h('p',{class:'muted',text:'Remove the finished part from the machine (Machine panel → Remove part) before you inspect it.'}),btn('Open machine panel',()=>UI.openStation('machine'),'primary'));return}
 b.append(partCard(p,true));
 let ok=p.score>=75;if(p.dims&&S.mc.eng==='fdm'&&p.model==='cube'){const dx=Math.abs(p.dims.x-20),dy=Math.abs(p.dims.y-20),dz=Math.abs(p.dims.z-20);if(Math.max(dx,dy,dz)>.5)ok=false}
 b.append(ok?btn('Accept — looks good ✔',()=>{p.accepted=true;done(si,ai)},'primary'):h('div',{class:'card warn'},h('b',{text:'Not good enough yet (need ≥75 and ±0.5 mm).'}),h('p',{text:'Read the causes above, fix them, then reprint.'}),btn('Reprint',()=>{const st=G.steps()[si];for(let k=ai-1;k>=0;k--)if(st.acts[k].k==='slice'){delete S.done[si+'.'+k];break}G.save();UI.refreshTask();render()},'primary')))};
/* ---------- level (paper test) ---------- */
ACT.level=(b,a,si,ai)=>{const sim=S.sim,c=S.cond,mc=S.mc;const nm=['Front-left','Front-right','Rear-left','Rear-right'],res=['—','—','—','—'];
 const gap=i=>c.tilt[i]+c.zErr+sim.fw.zoff;
 const status=h('div',{class:'fine',id:'lvl-st'});const stt=()=>{status.textContent='Bed '+fnum(sim.bed,0)+' °C · '+(sim.homed.x&&sim.homed.y&&sim.homed.z?'homed':'NOT homed')};stt();
 b.append(h('p',{class:'muted',text:'Heat the bed (expansion changes the gap), home, then at each corner slide an A4 sheet under the nozzle: it should drag with slight resistance. Turn the knob to change the gap. Corners interact — go around twice. If all four are equally high or low, lower Z-offset with M206.'}),
  h('div',{class:'row'},btn('Home (G28)',()=>send('G28'),'sm'),btn('Heat bed to 60 °C',()=>send('M140 S60'),'sm'),btn('Bed off',()=>send('M140 S0'),'sm'),status));
 const g=h('div',{class:'lvl'});
 nm.forEach((n,i)=>{const out=h('div',{class:'lr',text:res[i]});const knob=h('div',{class:'lk'},
  btn('◀◀',()=>{c.tilt[i]=+(c.tilt[i]+.1).toFixed(3);out.textContent='knob loosened ¼ turn (bed lower)'},'sm'),btn('◀',()=>{c.tilt[i]=+(c.tilt[i]+.05).toFixed(3);out.textContent='knob loosened ⅛ turn'},'sm'),btn('▶',()=>{c.tilt[i]=+(c.tilt[i]-.05).toFixed(3);out.textContent='knob tightened ⅛ turn (bed higher)'},'sm'),btn('▶▶',()=>{c.tilt[i]=+(c.tilt[i]-.1).toFixed(3);out.textContent='knob tightened ¼ turn'},'sm'));
  /* NOTE: tilt is bed-to-nozzle gap offset: tighter knob raises the bed => smaller gap */
  const test=btn('Paper test',()=>{if(!(sim.homed.x&&sim.homed.y&&sim.homed.z)){G.toast('Home the printer first.','warn');return}const vx=mc.vol[0],vy=mc.vol[1],pos=[[10,10],[vx-10,10],[10,vy-10],[vx-10,vy-10]][i];send('G90','G1 Z5 F1000','G1 X'+pos[0]+' Y'+pos[1]+' F4000','G1 Z0 F400');
   const gp=gap(i)+(sim.bed<45?rnd(-.04,.0):0);out.textContent=gp>.22?'Paper slides freely — nozzle too HIGH.':gp>.13?'Faint drag — slightly high.':gp>.02?'Paper drags with slight resistance — good ✔':'Paper pinches / tears — nozzle too LOW.';out.className='lr '+(gp>.02&&gp<=.13?'good':'bad')+(sim.bed<45?' ':'')},'sm primary');
  g.append(h('div',{class:'ln',text:n}),knob,test,out)});
 b.append(g);
 const zi=h('input',{type:'number',step:'0.01',value:(sim.fw.zoff||0),style:{width:'80px'}});
 b.append(h('div',{class:'row'},'Z-offset (M206 Z): ',zi,btn('Apply & save (M500)',()=>{send('M206 Z'+(+zi.value).toFixed(2),'M500')},'sm'),h('span',{class:'fine',text:'negative = nozzle moves closer'})),
  btn('Finish leveling',()=>{const gs=[0,1,2,3].map(gap);const bad=gs.map((x,i)=>(x<.02||x>.13)?nm[i]:null).filter(Boolean);
   if(!bad.length){c.commission.levelOk=true;G.toast('✔ Bed leveled','good');done(si,ai)}else{b.append(h('div',{class:'card warn'},'Still off at: '+bad.join(', ')+'. Re-check them with the paper. ',btn('Accept anyway',()=>{G.toast('Accepted. The first-layer test will show how well it went.');done(si,ai)},'sm')))}},'primary'))};

function partCard(p,detail){const col=p.score>=80?'good':p.score>=55?'warn':'bad';
 return h('div',{class:'part '+col},h('div',{class:'row'},h('b',{text:p.name}),h('span',{class:'sp'}),h('span',{class:'score',text:p.score+'/100'})),
  h('div',{class:'fine',text:p.mat+' · '+(p.dims?'measured '+p.dims.x+' × '+p.dims.y+' × '+p.dims.z+' mm':'')}),
  p.list&&p.list.length?h('ul',{class:'defs'},p.list.map(d=>h('li',null,h('b',{text:d.what}),d.cause?h('div',{class:'fine',text:'Cause: '+d.cause}):null,d.fix?h('div',{class:'fine',text:'Fix: '+d.fix}):null))):h('div',{class:'fine good',text:'No defects found.'}))}
UI.partCard=partCard;

/* ================= MACHINE ================= */
const stat=(l,id)=>h('div',{class:'stat'},h('span',{text:l}),h('b',{id,text:'—'}));
function invItems(fn){return Object.keys(S.inv).map(k=>{const [id,color]=k.split('|');return{key:k,id,color,qty:S.inv[k],mat:LS.mat(id)}}).filter(x=>x.mat&&(!fn||fn(x)))}
UI.invItems=invItems;
function jog(b){let step=10;const sel=h('select',{onchange:e=>step=+e.target.value},[.1,1,10,50].map(v=>h('option',{value:v,text:v+' mm',selected:v===10})));
 const mv=(ax,sg)=>()=>send('G91','G1 '+ax+(sg*step)+' F'+(ax==='Z'?600:3000),'G90');
 b.append(h('div',{class:'row'},h('b',{text:'Jog '}),sel),h('div',{class:'jog'},...['X','Y','Z'].map(ax=>h('div',{class:'jr'},h('span',{text:ax}),btn('−',mv(ax,-1),'sm'),btn('+',mv(ax,1),'sm')))))}
PANELS.machine={title:()=>S.mc.name,render(b){
 const mc=S.mc,sim=S.sim,eng=mc.eng,run=S.run;
 b.append(h('div',{class:'grid2'},stat('State','lv-state'),stat('Position','lv-pos'),eng==='fdm'?stat('Hotend','lv-hot'):null,eng==='fdm'||/powder|binder/.test(eng)?stat('Bed','lv-bed'):null,eng==='fdm'?stat('E-steps','lv-es'):null,run?stat('Progress','lv-prog'):null,run?stat('ETA','lv-eta'):null));
 if(!G.commissioned()){const c=G.cur();b.append(h('div',{class:'card info'},h('b',{text:'Commissioning in progress'}),h('div',{class:'fine',text:c?c.step.t+' — '+(c.act.label||''):''}),btn('Open guide',()=>UI.open('guide'),'sm primary')))}
 // run controls
 if(run){b.append(h('div',{class:'row'},run.kind==='press'?null:(sim.paused?btn('▶ Resume',()=>{sim.pause(false);render()},'primary'):btn('⏸ Pause',()=>{sim.pause(true);render()})),btn('■ Stop',()=>G.ask('Stop the job? The part will be scrapped.',()=>G.stopRun(),'Stop job'),'bad')));
  if(eng==='fdm')b.append(h('div',{class:'row'},'Speed ',h('input',{type:'range',min:50,max:200,value:sim.speedPct,onchange:e=>send('M220 S'+e.target.value)}),' Flow ',h('input',{type:'range',min:80,max:120,value:sim.flow,onchange:e=>send('M221 S'+e.target.value)})))}
 else if(S.bedBusy)b.append(h('div',{class:'card good'},h('b',{text:'Job finished'}),h('div',{class:'fine',text:S.lastPart?('Score '+S.lastPart.score+'/100'):''}),btn('Remove part → workbench',()=>{G.removePart()},'primary')));
 if(eng==='fdm')fdmCtl(b);else if(eng==='cnc')cncCtl(b);else if(eng==='cutter')cutCtl(b);else if(eng==='press')b.append(h('p',{class:'muted',text:'Heat press: set temperature, time and pressure per the transfer pack in the Computer → Slicer tab, then press. Cold or hot peel as the pack says.'}));
 else layerCtl(b)}};
function matSelect(b,fn,label){const items=invItems(x=>LS.compat(S.mc,x.mat).ok);if(!items.length){b.append(h('div',{class:'card warn'},'No compatible material in stock. ',btn('Visit the shelf',()=>UI.openStation('shelf'),'sm')));return null}
 if(!S.useKey||!items.some(x=>x.key===S.useKey))S.useKey=items[0].key;
 const sel=h('select',{onchange:e=>{S.useKey=e.target.value;G.save()}},items.map(x=>h('option',{value:x.key,text:x.mat.name+' · '+x.color+' · '+Math.round(x.qty)+' '+x.mat.unit,selected:x.key===S.useKey})));
 b.append(h('div',{class:'row'},label||'Material: ',sel));return sel}
function fdmCtl(b){const sim=S.sim;
 b.append(h('div',{class:'row'},btn('Home all (G28)',()=>send('G28'),'sm'),btn('Preheat',()=>{const m=S.loaded?LS.mat(S.loaded.id):null;send('M104 S'+(m?m.tn:200),'M140 S'+(m?m.tb:60))},'sm'),btn('Cool down',()=>send('M104 S0','M140 S0','M107'),'sm'),btn('Fan on/off',()=>send(sim.fan?'M107':'M106 S255'),'sm')));
 b.append(h('h4',{text:'Filament'}),h('div',{class:'fine'},'Loaded: ',h('b',{id:'lv-spool',text:'—'})));
 const items=invItems(x=>x.mat.eng==='fdm'&&LS.compat(S.mc,x.mat).ok);
 if(!items.length)b.append(h('div',{class:'fine',text:'No compatible filament in stock — buy some at the shelf.'}));
 else{let key=S.loaded?S.loaded.key:items[0].key;const sel=h('select',{onchange:e=>key=e.target.value},items.map(x=>h('option',{value:x.key,text:x.mat.name+' · '+x.color+' · '+Math.round(x.qty)+' g',selected:x.key===key})));
  b.append(h('div',{class:'row'},sel,btn('Load',()=>{const it=items.find(x=>x.key===key);if(!it)return;if(S.ender&&!S.built.includes('hotend')){G.toast('There is no hotend yet.','warn');return}const m=it.mat;const cp=LS.compat(S.mc,m);if(cp.warn&&cp.warn.length)G.toast('Heads-up: '+cp.warn[0],'warn');S.loaded={id:it.id,color:it.color,key:it.key};W.ctl().spoolColor(LS.colorHex(it.color));send('M109 S'+m.tn,'M83','G1 E70 F200','G1 E25 F100');G.toast('Loading '+m.name+' — heating and feeding.');G.save();render()},'sm primary'),btn('Unload',()=>{if(!S.loaded)return;const m=LS.mat(S.loaded.id);send('M109 S'+m.tn,'M83','G1 E8 F100','G1 E-90 F1800');S.loaded=null;G.save();render()},'sm')))}
 b.append(h('h4',{text:'Calibration & maintenance'}));
 // E-steps helper
 const es=h('div',{class:'es'});let actual=null;
 const rd=h('div',{class:'fine',text:S.sugText||''});
 es.append(h('p',{class:'fine',text:'E-steps: heat the hotend, mark the filament 120 mm above the extruder inlet, extrude 100 mm, then measure how far the mark is from the inlet. Real length = 120 − remaining.'}),
  h('div',{class:'row'},btn('Extrude 100 mm',()=>{if(sim.hot<170){G.toast('Heat the hotend first (≥ 190 °C).','warn');return}if(!S.loaded){G.toast('Load filament first.','warn');return}actual=100*sim.fw.esteps/S.cond.trueEsteps;send('M83','G1 E100 F100');G.toast('Extruding… then press Measure.')},'sm'),
   btn('Measure',()=>{if(actual==null){G.toast('Extrude 100 mm first.','warn');return}const rem=120-actual+rnd(-.4,.4);rd.textContent='Calipers: mark is '+rem.toFixed(1)+' mm from the inlet';S.lastRem=rem},'sm')),rd,
  h('div',{class:'row'},'Remaining: ',h('input',{id:'es-rem',type:'number',step:'0.1',style:{width:'80px'}}),btn('Calculate',()=>{const rem=+document.getElementById('es-rem').value||S.lastRem;if(rem==null||isNaN(rem)){G.toast('Enter the measured distance.','warn');return}const act=120-rem,ne=sim.fw.esteps*100/act;S.sugText='New E-steps = old × 100 ÷ actual = '+sim.fw.esteps.toFixed(2)+' × 100 ÷ '+act.toFixed(1)+' = '+ne.toFixed(2);S.suggest=ne.toFixed(2);render()},'sm'),
   S.suggest?btn('Send M92 E'+S.suggest+' + M500',()=>{send('M92 E'+S.suggest,'M500');S.suggest=null},'sm primary'):null));
 b.append(es,h('div',{class:'row'},btn('Hot-tighten nozzle',()=>{if(sim.hot<190){G.toast('Heat to ≥ 190 °C first, then tighten the nozzle with the spanner.','warn');return}S.cond.nozzleTight=true;G.toast('✔ Nozzle hot-tightened','good');G.save()},'sm'),h('span',{class:'fine',text:S.cond.nozzleTight?'  nozzle is tight ✔':'  nozzle not hot-tightened yet'})),
  h('div',{class:'row'},btn('Run PID tune (M303 E0 S200 C8)',()=>send('M303 E0 S200 C8'),'sm'),btn('Save settings (M500)',()=>send('M500'),'sm'),btn('Read settings (M503)',()=>send('M503'),'sm')));
 jog(b);b.append(h('h4',{text:'Terminal'}),UI.terminal('160px'))}
function cncCtl(b){const sim=S.sim;
 b.append(h('div',{class:'row'},btn('Home ($H / G28)',()=>send('G28'),'sm'),btn('Set work zero here (G92 X0 Y0 Z0)',()=>{send('G92 X0 Y0 Z0');G.toast('Work zero set at the current position.')},'sm primary'),btn('Spindle on',()=>send('M3 S10000'),'sm'),btn('Spindle off',()=>send('M5'),'sm')),
  h('p',{class:'fine',text:'Procedure: clamp stock, install the bit, jog the tip to the lower-left corner top surface of the stock, set work zero, raise Z to safe height, then run. Work zero: '+(S.cond.zeroSet?'SET ✔':'not set')}));
 matSelect(b,null,'Stock: ');jog(b);b.append(h('h4',{text:'Terminal'}),UI.terminal('160px'))}
const BLADES={fine:'Fine-point blade',deep:'Deep-point blade',rotary:'Rotary blade',knife:'Knife blade',score:'Scoring stylus'};
function cutCtl(b){const sel=h('select',{onchange:e=>{S.blade=e.target.value||null;G.save()}},h('option',{value:'',text:'— none —'}),Object.keys(BLADES).map(k=>h('option',{value:k,text:BLADES[k],selected:S.blade===k})));
 b.append(h('div',{class:'row'},'Installed blade: ',sel),h('div',{class:'row'},btn('Set origin (G92 X0 Y0)',()=>send('G92 X0 Y0'),'sm'),btn('Home',()=>send('G28'),'sm')),h('p',{class:'fine',text:'Match the blade to the stock: vinyl/paper → fine; leather/cardstock → deep; fabric → rotary; wood/thick → knife; folds → scoring stylus.'}));matSelect(b,null,'Stock: ');b.append(h('h4',{text:'Terminal'}),UI.terminal('140px'))}
function layerCtl(b){const mc=S.mc;b.append(h('p',{class:'muted',text:mc.eng==='resin'?'Plate leveling: '+(S.cond.commission.levelOk?'done ✔':'NOT done — see the guide.'):'This machine runs from a layer script (the computer’s Slicer tab).'}));
 matSelect(b,null,'Material loaded: ');
 if(mc.eng==='powder'||mc.eng==='binder'||mc.eng==='jet'||mc.eng==='resin')b.append(h('div',{class:'fine',text:mc.eng==='resin'?'Wear nitrile gloves; fill the vat between the min and max marks.':'Respirator, gloves and grounding strap on before handling powder.'}));
 b.append(h('h4',{text:'Terminal'}),UI.terminal('140px'))}

/* ================= SHELF ================= */
const CATS_SHOWN=()=>LS.MAT_CATS;
PANELS.shelf={title:()=>'Materials shelf',tabs:()=>[{id:'store',label:'Store'},{id:'inv',label:'Inventory ('+invItems().length+')'}],render(b){
 if(S.tab==='inv')return inventory(b);
 const mc=S.mc;S.sh=S.sh||{cat:null,q:'',all:false,n:40};const st=S.sh;
 const engCat={fdm:['Filament','Pellets','Paste / bio / concrete'],resin:['Resin'],powder:['Polymer powder','Metal powder (PBF)'],binder:['Binder-jet powder','Binder fluid'],jet:['Jetting resin / ink'],ded:['DED feedstock'],sheet:['Sheet stock'],cnc:['CNC stock'],cutter:['Cutting stock'],press:['Heat transfer']}[mc.eng];
 const q=h('input',{placeholder:'Search '+LS.MATS.length+' materials…',value:st.q,oninput:e=>{st.q=e.target.value;st.n=40;list()}});
 const cats=h('div',{class:'chips'});const mkc=()=>{cats.innerHTML='';[null].concat(CATS_SHOWN()).forEach(c=>cats.append(h('button',{class:'chip'+(st.cat===c?' on':'')+((c&&!(engCat||[]).includes(c))?' off':''),text:c||'All',onclick:()=>{st.cat=c;st.n=40;mkc();list()}})))};mkc();
 const chk=h('label',{class:'chk'},h('input',{type:'checkbox',checked:st.all,onchange:e=>{st.all=e.target.checked;list()}}),' show materials this machine cannot use');
 const box=h('div',{class:'mlist'});b.append(h('div',{class:'fine',text:'Cash '+G.money(S.cash)+' · Packs are sold in the units shown. Prices are rough street prices.'}),q,cats,chk,box);
 function list(){box.innerHTML='';const t=st.q.toLowerCase();let ms=LS.MATS.filter(m=>(!st.cat||m.cat===st.cat)&&(!t||(m.name+' '+m.cat).toLowerCase().includes(t)));const rows=[];
  ms.forEach(m=>{const cp=LS.compat(mc,m);if(cp.ok||st.all)rows.push({m,cp})});
  rows.slice(0,st.n).forEach(({m,cp})=>box.append(matRow(m,cp)));
  if(rows.length>st.n)box.append(btn('Show more ('+(rows.length-st.n)+')',()=>{st.n+=40;list()},'sm'));if(!rows.length)box.append(h('div',{class:'muted',text:'Nothing matches. Tick “show materials this machine cannot use” to browse everything.'}))}
 list()}};
function spec(m){const a=[];if(m.tn)a.push('nozzle '+m.tn+'°C / bed '+m.tb+'°C'+(m.enc?' · '+(m.enc===2?'needs enclosure':'prefers enclosure'):''));if(m.abr)a.push('abrasive');if(m.flex)a.push('flex '+m.flex);if(m.expo)a.push('exposure ~'+m.expo+' s/'+m.layer+'µm');if(m.tfuse)a.push('fuse '+m.tfuse+'°C');if(m.laser)a.push(m.laser+' W · '+m.scan+' mm/s · '+m.layer+' µm');if(m.chip)a.push(m.cls+' · chip '+m.chip+' mm');if(m.blade)a.push(m.blade+' blade · '+m.force+' g');if(m.temp)a.push(m.temp+'°C · '+m.time+' s · '+m.pres+' pressure');if(m.dry>=2)a.push('keep dry');return a.join(' · ')}
function matRow(m,cp){const col=h('select',null,(m.cols||['—']).map(c=>h('option',{value:c,text:c})));const row=h('div',{class:'mrow'+(cp.ok?'':' no')},h('div',{class:'mi'},h('b',{text:m.name}),h('div',{class:'fine',text:m.cat+' · '+m.pack+' · '+spec(m)}),cp.ok?(cp.warn&&cp.warn.length?h('div',{class:'fine warn',text:'⚠ '+cp.warn.join('; ')}):null):h('div',{class:'fine bad',text:'✘ '+cp.why.join('; ')})),
 h('div',{class:'mb'},col,btn('Buy '+G.money(m.price),()=>{if(!cp.ok){G.toast('This machine cannot use it: '+cp.why[0],'bad');return}if(S.cash<m.price){G.toast('Not enough cash.','bad');return}S.cash-=m.price;const k=m.id+'|'+col.value;S.inv[k]=(S.inv[k]||0)+m.amt;G.hud();G.save();G.toast('Bought '+m.name+' ('+col.value+')','good')},'sm primary')));return row}
function inventory(b){const its=invItems();if(!its.length){b.append(h('p',{class:'muted',text:'Nothing in stock.'}));return}
 its.forEach(x=>{const m=x.mat,cp=LS.compat(S.mc,m);b.append(h('div',{class:'mrow'},h('div',{class:'mi'},h('b',{text:m.name+' · '+x.color}),h('div',{class:'fine',text:Math.round(x.qty)+' '+m.unit+' left · '+spec(m)}),cp.ok?null:h('div',{class:'fine bad',text:'✘ '+cp.why.join('; ')})),
  h('div',{class:'mb'},btn('Sell back '+G.money(Math.round(m.price*.4*x.qty/m.amt)),()=>{S.cash+=Math.round(m.price*.4*x.qty/m.amt);delete S.inv[x.key];if(S.loaded&&S.loaded.key===x.key)S.loaded=null;G.hud();G.save();render()},'sm'))))})};

/* ================= BENCH ================= */
const POST={fdm:['Pry the part off the bed (scraper)','Trim stringing and brim'],resin:['Wash in IPA (5 min)','UV post-cure','Snip off supports'],powder:['Depowder / bead-blast','Remove supports / stress-relieve'],binder:['Cure the green part','Depowder carefully','Sinter in the furnace'],jet:['Water-jet away the support material'],ded:['Rough-machine to near-net shape'],sheet:['Deburr and seal edges'],cnc:['Remove tabs','Deburr / sand edges'],cutter:['Weed the excess','Apply transfer tape'],press:['Peel the carrier film']};
PANELS.bench={title:()=>'Workbench',render(b){const ps=S.parts.filter(p=>!p.onBed&&!p.gone);
 b.append(h('div',{class:'fine',text:'Finished parts. Do the post-processing steps, check the quality, then sell or deliver against a customer order. Skipped steps cost 8 points each.'}));
 if(!ps.length)b.append(h('p',{class:'muted',text:'No parts on the bench yet. Remove a finished part from the machine panel.'}));
 ps.slice().reverse().forEach(p=>{const steps=POST[p.eng]||[];const box=partCard(p,true);const missing=steps.filter(s=>!p.post[s]).length;const fin=Math.max(0,p.score-8*missing);
  box.append(h('div',{class:'row'},'Post-process: ',steps.map(s=>btn((p.post[s]?'✔ ':'')+s,()=>{p.post[s]=1;G.save();render()},'sm'+(p.post[s]?' on':'')))),h('div',{class:'fine',text:'Final quality: '+fin+'/100'}));
  const jobs=S.active.filter(j=>j.model===p.model);
  const row=h('div',{class:'row'});jobs.forEach(j=>{const pay=Math.round(j.reward*(.5+.5*fin/100));row.append(btn('Deliver → '+j.title+' ('+G.money(pay)+')'+(fin<j.min?' ✘ below '+j.min:''),()=>{if(fin<j.min){G.toast('Customer rejects it: quality '+fin+' < '+j.min+'.','bad');return}S.cash+=pay;S.active=S.active.filter(x=>x!==j);p.gone=true;S.delivered++;G.hud();G.benchSync();G.save();G.toast('Delivered! +'+G.money(pay),'good');render()},'sm primary'))});
  row.append(btn('Scrap it (+'+G.money(Math.round(fin/40))+')',()=>{S.cash+=Math.round(fin/40);p.gone=true;G.hud();G.benchSync();G.save();render()},'sm'));box.append(row);b.append(box)})}};

/* ================= BOARD ================= */
PANELS.board={title:()=>'Job board',render(b){
 b.append(h('div',{class:'fine',text:'Customers want specific parts at a minimum quality. Accept a job, print it, finish it on the bench, deliver it. Delivered so far: '+S.delivered}));
 if(S.active.length){b.append(h('h4',{text:'Accepted'}));S.active.forEach(j=>b.append(h('div',{class:'job acc'},h('b',{text:j.title}),h('span',{class:'fine',text:' '+j.sub}),h('span',{class:'sp'}),h('b',{text:G.money(j.reward)}))))}
 b.append(h('h4',{text:'Available'}));
 S.offers.filter(o=>!S.active.includes(o)).forEach(o=>b.append(h('div',{class:'job'},h('div',null,h('b',{text:o.title}),h('div',{class:'fine',text:o.sub})),h('span',{class:'sp'}),h('b',{text:G.money(o.reward)}),btn('Accept',()=>{if(S.active.length>=4){G.toast('Max 4 active jobs.','warn');return}S.active.push(o);G.save();render()},'sm primary'))));
 b.append(btn('Ask for new jobs',()=>{S.offers=S.offers.filter(o=>S.active.includes(o));G.newOffers();S.offers=S.offers.concat(S.active.filter(a=>!S.offers.includes(a)));W.setBoard(S.offers.filter(o=>!S.active.includes(o)));render()},'sm'))}};

UI.PANELS=PANELS;UI.ACT=ACT;UI.matSelect=matSelect;UI.partCard=partCard;
})(window);
