/* Layer Shift — DEMO MODE: the PC builds, calibrates and test-prints an Ender-2 by itself */
(function(g){
'use strict';
const LS=g.LS,W=LS.W,S=LS.S,G=LS.G,UI=LS.UI;
const $=s=>document.querySelector(s);
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
let D=null;
const SPOTS=['machine','machineL','machineClose','machineR'];
G.demo=async function(){
 if(D)D.abort=true;await sleep(60);
 D={speed:1,paused:false,abort:false,skip:false,n:0};const d=D;
 S.demo=true;document.body.classList.add('demo');
 G.newGame('creality-ender-2-kit');S.warp=60;UI.open(null);
 $('#dctl').style.display='flex';
 const cap=(t,s)=>{$('#dcap').textContent=t;$('#dsub').textContent=s||''};
 const mon=(...l)=>{S.monOverride=['PC · ASSEMBLY BOT'].concat(l)};
 const wait=async ms=>{if(d.skip)return;let t=0;while(t<ms){if(d.abort)throw'abort';if(!d.paused)t+=50*d.speed;await sleep(50)}};
 const until=async(fn,ms=60000)=>{const t=Date.now();while(Date.now()-t<ms){if(d.abort)throw'abort';if(fn())return true;await sleep(40)}return false};
 const look=()=>{if(d.skip)return;G.fly(SPOTS[d.n++%SPOTS.length])};
 $('#dpause').onclick=()=>{d.paused=!d.paused;$('#dpause').textContent=d.paused?'▶ Resume':'⏸ Pause'};
 $('#dspd').onclick=()=>{d.speed=d.speed>=4?1:d.speed*2;$('#dspd').textContent='Speed '+d.speed+'×'};
 $('#dskip').onclick=()=>{d.skip=true};
 $('#dexit').onclick=()=>{d.abort=true;G.demoExit()};
 const steps=G.steps();let total=0,done=0;steps.forEach(s=>total+=s.acts.length);
 const bar=()=>{$('#dbar').firstChild.style.width=Math.round(done/total*100)+'%'};
 const send=(...c)=>c.forEach(x=>S.sim.send(x));
 const finishAct=(si,ai)=>{G.complete(si,ai);done++;bar()};
 try{
  G.fly('machine');cap('DEMO — the PC builds an Ender-2','Watch the assembly bot follow the same manual you would: parts, torque, wiring, tuning, leveling, then a test print.');mon('Booting…','Ender-2 kit on the bench');await wait(3500);
  for(let si=0;si<steps.length;si++){
   const st=steps[si];look();cap(st.t,st.txt);mon('Step '+(si+1)+'/'+steps.length,st.t.replace(/^\d+ · /,''));await wait(1500);
   for(let ai=0;ai<st.acts.length;ai++){
    const a=st.acts[ai];if(G.isDone(si,ai)){done++;continue}
    if(a.k==='slice'){d.skip=false}
    cap(st.t,a.label||a.text||'');
    if(a.k==='info'){await wait(1400);finishAct(si,ai)}
    else if(a.k==='check'){mon('Checklist:',a.items[0].slice(0,32));await wait(1300);finishAct(si,ai)}
    else if(a.k==='part'){mon('Installing:',(LS.PARTS[a.ans]||a.ans).slice(0,34));const _c=LS.W.ctl();if(_c.preview)_c.preview(a.vis);if(!G.focusPart(a.vis[0]))look();if(_c.tag)_c.tag(a.vis[0],LS.PARTS[a.ans]);await wait(1100);G.reveal(a.vis);await wait(900);finishAct(si,ai)}
    else if(a.k==='fasten'){mon('Tool: '+LS.TOOLS[a.tool],a.n+' fasteners, torque OK');await wait(300+a.n*260);finishAct(si,ai)}
    else if(a.k==='tension'){S.cond[a.key]=Math.round((a.lo+a.hi)/2);mon('Tension set',a.key+' = '+S.cond[a.key]);await wait(1000);finishAct(si,ai)}
    else if(a.k==='plug'){S.cond.wire={};if(S.sim)S.sim.cond.wire={};mon('Wiring: 15 cables','all matched to sockets');await wait(1700);finishAct(si,ai)}
    else if(a.k==='measure'){S.cond[a.key]=.01;mon('Squaring frame','gap 0.01 mm');await wait(1200);finishAct(si,ai)}
    else if(a.k==='choose'){mon('Setting PSU',a.ans);await wait(900);finishAct(si,ai)}
    else if(a.k==='cmd'){
     const L=a.label;S.warp=300;G.fly('comp');
     const type=async c=>{mon('PC> '+c,'');send(c);await wait(700)};
     if(/M115/.test(L))await type('M115');else if(/M105/.test(L))await type('M105');else if(/M119/.test(L))await type('M119');else if(/G28/.test(L))await type('G28');
     else if(/M104 S50/.test(L))await type('M104 S50');else if(/M104 S0/.test(L))await type('M104 S0');
     else if(/M303/.test(L))await type('M303 E0 S200 C8');
     else if(/Apply the results/.test(L)){await until(()=>S.sim.pid&&S.sim.pid.done,40000);const p=S.sim.pid;await type('M301 P'+p.kp+' I'+p.ki+' D'+p.kd);await type('M500')}
     else if(/Hot-tighten/.test(L)){await type('M104 S200');mon('Waiting for 200 °C…','');await until(()=>S.sim.hot>195,40000);mon('Hot-tightening nozzle','');S.cond.nozzleTight=true;await wait(900)}
     else if(/E-steps routine/.test(L)){mon('E-steps: extrude 100 mm','measure, compute, set');await wait(1200);await type('M92 E'+S.cond.trueEsteps);await type('M500')}
     await until(()=>G.isDone(si,ai)||(G.cur()&&(G.cur().si!==si||G.cur().ai!==ai)),40000);done++;bar();
     if(/M104 S0/.test(L)||/Heater test/.test(L)){}}
    else if(a.k==='level'){
     S.warp=40;mon('Bed leveling','homing + heating');send('G28','M140 S60');G.fly('machineClose');
     await until(()=>S.sim.homed.z&&S.sim.bed>55,60000);
     const vx=S.mc.vol[0],vy=S.mc.vol[1];const pos=[[10,10],[vx-10,10],[10,vy-10],[vx-10,vy-10]];const nm=['front-left','front-right','rear-left','rear-right'];
     for(let i=0;i<4;i++){cap('13 · Bed leveling','Paper test at the '+nm[i]+' corner, then turn the knob');mon('Paper test:',nm[i]);send('G90','G1 Z5 F1000','G1 X'+pos[i][0]+' Y'+pos[i][1]+' F4000','G1 Z0 F400');await until(()=>!S.sim.busy(),30000);await wait(1100);S.cond.tilt[i]=0}
     send('M206 Z'+(-(S.cond.zErr-.07)).toFixed(2),'M500','G1 Z10 F600','M140 S0');S.cond.commission.levelOk=true;await wait(700);finishAct(si,ai);S.warp=100}
    else if(a.k==='slice'){
     d.skip=false;G.fly('comp');S.warp=100;
     const key=Object.keys(S.inv)[0],[mid,color]=key.split('|'),mat=LS.mat(mid);
     if(!S.loaded){cap(st.t,'Loading filament: '+mat.name+' ('+color+')');mon('Loading filament',mat.name);S.loaded={id:mid,color,key};W.ctl().spoolColor(LS.colorHex(color));send('M109 S'+mat.tn,'M83','G1 E70 F200','G1 E25 F100');G.fly('machineClose');await until(()=>!S.sim.busy(),60000);await wait(600)}
     G.fly('comp');cap(st.t,'Slicing '+LS.MODELS[a.model].name+' into real G-code…');mon('Slicing…',LS.MODELS[a.model].name);await wait(1400);
     const cfg=LS.fdmCfg(S.mc,mat),r=LS.slicePath(a.model,S.mc,cfg);
     mon('G-code ready',r.stats.lines+' lines · '+G.dur(r.stats.time));await wait(1500);
     G.fly('machine');
     const p={kind:'fdm',mode:'fdm',text:r.gcode,stats:r.stats,modelId:a.model,modelBase:a.model,gate:a.model,cfg,mat,matKey:key,label:LS.MODELS[a.model].name,color:LS.colorHex(color)};
     if(!G.start(p))throw'start failed';
     S.warp=Math.max(40,Math.min(150,Math.round(r.stats.time/14)));
     while(S.run&&!d.abort){const run=S.run;cap('Printing: '+LS.MODELS[a.model].name,'Layer '+(run.layer||0)+' of '+run.N+' · hotend '+Math.round(S.sim.hot)+' °C · bed '+Math.round(S.sim.bed)+' °C');await wait(250)}
     if(d.abort)throw'abort';
     G.removePart();finishAct(si,ai)}
    else if(a.k==='inspect'){
     const p=S.lastPart;G.fly('bench');const ok=p&&p.score>=75;cap('Inspecting the print',p?('Quality score '+p.score+'/100'+(p.dims?' · measured '+p.dims.x+' × '+p.dims.y+' × '+p.dims.z+' mm':'')+(p.list.length?' · note: '+p.list[0].what.slice(0,70):' · no defects')):'');mon('Quality score',String(p&&p.score));await wait(3000);
     if(ok){finishAct(si,ai)}else{for(let k=ai-1;k>=0;k--)if(st.acts[k].k==='slice'){delete S.done[si+'.'+k];done--;ai=k-1;break}}}
    else{finishAct(si,ai)}
   }
  }
  d.skip=false;G.fly('machine');S.monOverride=null;
  cap('✔ Demo complete','The PC assembled the Ender-2 piece by piece, tuned and leveled it, and printed a calibrated test cube ('+((S.lastPart&&S.lastPart.score)||'?')+'/100). Now do it yourself!');
  $('#dctl').style.display='none';
  const end=document.createElement('div');end.className='row';end.id='dend';
  const b1=document.createElement('button');b1.className='btn';b1.textContent='↻ Replay demo';b1.onclick=()=>{end.remove();G.demo()};
  const b2=document.createElement('button');b2.className='btn primary';b2.textContent='Play for real ▶';b2.onclick=()=>{end.remove();G.demoExit()};
  end.append(b1,b2);$('#demo').append(end);
 }catch(e){if(e!=='abort'){console.error(e);cap('Demo stopped',String(e&&e.message||e));}}
};
G.demoExit=function(){
 document.body.classList.remove('demo');const e=$('#dend');if(e)e.remove();$('#dctl').style.display='flex';$('#dpause').textContent='⏸ Pause';
 if(D)D.abort=true;S.monOverride=null;S.run=null;
 G.menu();S.demo=false};
})(window);
