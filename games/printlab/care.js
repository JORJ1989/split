// care.js — walk-up machine service + multicam for the print farm (uses window.PFCare from app.js)
const A=window.PFCare;
const care=[];                                   // per-machine upkeep state
const C=i=>care[i]||(care[i]={nozzle:100-((i*37)%40),bed:+(((i*53)%9-4)/20).toFixed(2),temp:210,flow:100,speed:100,fault:null,clean:80,log:[]});
const $=(s,r=document)=>r.querySelector(s),el=(t,c,h)=>{const e=document.createElement(t);if(c)e.className=c;if(h!=null)e.innerHTML=h;return e};
const STATE={ready:'READY',printing:'PRINTING',paused:'PAUSED',complete:'DONE',empty:'READY'};
const vp=$('#viewport');
const css=document.createElement('style');css.textContent=`
#pf-prompt{position:absolute;left:50%;bottom:92px;transform:translateX(-50%);background:#101a1ddd;color:#e8f2c8;border:1px solid #bbd87a;border-radius:10px;padding:8px 14px;font:700 12px monospace;letter-spacing:.06em;z-index:30;cursor:pointer}
#pf-care{position:absolute;top:0;right:0;bottom:0;width:340px;max-width:92%;background:#121b1ef2;color:#e8efe6;font:12px/1.35 system-ui,sans-serif;z-index:40;overflow:auto;padding:12px;border-left:1px solid #2b3b3f}
#pf-care h3{margin:0;font:800 15px system-ui;letter-spacing:.04em}#pf-care small{color:#93a7a3}
#pf-care .row{display:flex;gap:6px;align-items:center;margin:6px 0;flex-wrap:wrap}#pf-care .sec{margin-top:12px;font:800 10px monospace;letter-spacing:.14em;color:#bbd87a;border-bottom:1px solid #2b3b3f;padding-bottom:3px}
#pf-care button,#pf-mc button{background:#233236;color:#e8efe6;border:1px solid #3a4e53;border-radius:7px;padding:6px 9px;font:700 11px system-ui;cursor:pointer}
#pf-care button:hover,#pf-mc button:hover{border-color:#bbd87a}#pf-care button:disabled{opacity:.4;cursor:default}#pf-care button.p,#pf-mc button.p{background:#bbd87a;color:#10201a;border-color:#bbd87a}
#pf-care .bar{height:7px;background:#25353a;border-radius:4px;overflow:hidden;flex:1;min-width:80px}#pf-care .bar i{display:block;height:100%;background:#bbd87a}
#pf-care .bar.w i{background:#e6a45f}#pf-care .bar.r i{background:#e0604a}
#pf-care .fault{background:#5a1f19;border:1px solid #e0604a;border-radius:8px;padding:8px;margin:8px 0}
#pf-care input[type=range]{flex:1}#pf-care .chip{width:22px;height:22px;border-radius:50%;padding:0;border:2px solid #3a4e53}#pf-care .chip.on{border-color:#fff}
#pf-care select{background:#233236;color:#e8efe6;border:1px solid #3a4e53;border-radius:6px;padding:5px}
#pf-mc{position:absolute;inset:0;background:#0c1416f5;z-index:45;display:flex;flex-direction:column;color:#e8efe6;font:12px system-ui}
#pf-mc .top{display:flex;gap:8px;align-items:center;padding:8px 12px;border-bottom:1px solid #2b3b3f;flex-wrap:wrap}#pf-mc .top b{font:800 13px system-ui;letter-spacing:.06em;margin-right:auto}
#pf-mc .grid{flex:1;overflow:auto;padding:10px;display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:8px;align-content:start}
#pf-mc .tile{position:relative;background:#000;border:1px solid #2b3b3f;border-radius:8px;overflow:hidden;cursor:pointer}#pf-mc .tile:hover{border-color:#bbd87a}
#pf-mc canvas{width:100%;display:block;aspect-ratio:16/9;background:#10181a}#pf-mc .cap{position:absolute;left:0;right:0;bottom:0;background:#000b;padding:3px 6px;font:700 10px monospace;display:flex;justify-content:space-between}
#pf-mc .cap.f{background:#8a2a20dd}#pf-mc .tile .pb{position:absolute;left:0;bottom:0;height:3px;background:#bbd87a}`;
document.head.appendChild(css);

/* ---------- upkeep simulation: wear, jams, runouts ---------- */
setInterval(()=>{
  for(let i=0;i<A.count;i++){
    const s=A.snap(i),c=C(i);
    if(s.state==='printing'){
      const ft=A.type(i),S=window.Supplies,hard=S&&S.hasTool(/hardened|ruby/i),tb=S?Math.min(.5,(S.bonus('nozzle')+S.bonus('clean')+S.bonus('level')+S.bonus('filament'))/2):0;
      c.nozzle=Math.max(0,c.nozzle-.35*(c.temp>230?1.6:1)*(ft.abr&&!hard?2.2:1));c.clean=Math.max(0,c.clean-.4);
      const risk=(.0009+(100-c.nozzle)*.00004+Math.abs(c.bed)*.004*(ft.enc&&!(S&&S.hasTool(/enclosure/i))?1.6:1)+(100-c.clean)*.00003)*(1+(ft.diff-2)*.2+(ft.flex?.3:0))*(1-tb);
      if(!c.fault&&Math.random()<risk*3){
        c.fault=Math.abs(c.bed)>.2&&Math.random()<.6?'bed':c.nozzle<35?'clog':'jam';
        A.act(i,'pause');A.toast('Machine '+(i+1)+': '+faultName(c.fault)+' — walk up and fix it');
      }
      if(A.spool(i)<=0&&!c.fault){c.fault='runout';A.act(i,'pause');A.toast('Machine '+(i+1)+': filament runout')}
    }
  }
  if(panelI>=0)drawPanel(true);
},1000);
const faultName=f=>({clog:'Nozzle clog',jam:'Filament jam',bed:'Bed adhesion lost (calibrate)',runout:'Filament runout'}[f]||f);

/* ---------- service panel ---------- */
let panel=null,panelI=-1;
function openPanel(i){
  if(A.view!=='farm')A.setView('farm');
  if(i==null)i=A.cur;panelI=i;A.select(i);A.fly(i);
  if(!panel){panel=el('div');panel.id='pf-care';vp.appendChild(panel)}
  panel.hidden=false;drawPanel();
}
function closePanel(){if(panel)panel.hidden=true;panelI=-1;if(A.view==='farm')A.farmCam()}
function bar(v,warn){return `<div class="bar ${v<20?'r':v<45?'w':''}"><i style="width:${Math.max(0,Math.min(100,v))}%"></i></div>`}
function drawPanel(soft){
  if(!panel||panelI<0)return;
  if(soft&&panel.contains(document.activeElement)&&document.activeElement.type==='range')return;
  const i=panelI,s=A.snap(i),c=C(i),job=A.job(i),ft=A.type(i);if(c.ftid!==ft.id){c.ftid=ft.id;c.temp=ft.nozzle},spool=A.spool(i),st=s.state,busy=st==='printing'||st==='paused';
  const jobOpts=A.jobs.map((j,k)=>j.kind==='lib'?'':`<option value="${k}" ${j===job?'selected':''}>${j.name}</option>`).join('');
  panel.innerHTML=`<div class="row"><h3>MACHINE ${String(i+1).padStart(2,'0')}${i===0?' · YOURS':''}</h3><span style="flex:1"></span><button data-a="prev">◂</button><button data-a="next">▸</button><button data-a="close">✕</button></div>
  <small>${STATE[st]||'READY'} · ${job.name}${busy?' · '+Math.floor(s.progress*100)+'%':''}</small>
  ${c.fault?`<div class="fault"><b>⚠ ${faultName(c.fault)}</b><div class="row"><button class="p" data-a="fix">🔧 Fix it</button></div></div>`:''}
  <div class="sec">JOB</div>
  <div class="row"><select data-a="job" ${busy?'disabled':''}>${jobOpts}</select></div>
  <div class="row">${busy?'':`<button class="p" data-a="start" ${spool<job.grams||c.fault?'disabled':''}>▶ Start</button>`}
   ${st==='printing'?'<button data-a="pause">❚❚ Pause</button>':''}${st==='paused'?`<button class="p" data-a="resume" ${c.fault?'disabled':''}>▶ Resume</button>`:''}
   ${busy?'<button data-a="cancel">✕ Cancel job</button>':''}${st==='complete'?'<button class="p" data-a="collect">✓ Collect print (+42 CR)</button>':''}</div>
  <div class="row"><div class="bar"><i style="width:${Math.floor(s.progress*100)}%"></i></div><small>${Math.floor(s.progress*100)}%</small></div>
  <div class="sec">SUPPLIES</div>
  <div class="row"><small style="width:70px">Filament</small><small>${ft.name}</small></div><div class="row"><small style="width:70px"></small>${bar(spool/2.5)}<small>${Math.round(spool)} g</small></div>
  <div class="row"><button data-a="spool">＋ New spool 250 g · 30 CR</button><button data-a="spool2">＋ 1 kg · 100 CR</button></div>
  <div class="row"><button data-a="fil">🎨 Filament library (650 types, 1,000 colours)</button><button data-a="tools">🧰 Toolbox (500)</button></div>
  <div class="row"><small style="width:70px">Colour</small>${A.colors.map(k=>`<button class="chip ${k===A.color(i)?'on':''}" data-a="color" data-v="${k}" style="background:${k}" ${busy?'disabled':''}></button>`).join('')}</div>
  <div class="row"><small style="width:70px">Nozzle</small>${bar(c.nozzle)}<small>${Math.round(c.nozzle)}%</small></div>
  <div class="row"><button data-a="nozzle">Replace nozzle · 15 CR</button><button data-a="clean">Clean &amp; lube (free)</button></div>
  <div class="row"><small style="width:70px">Cleanliness</small>${bar(c.clean)}<small>${Math.round(c.clean)}%</small></div>
  <div class="sec">CALIBRATE</div>
  <div class="row"><small style="width:70px">Bed offset</small>${bar(100-Math.abs(c.bed)*250)}<small>${c.bed>0?'+':''}${c.bed.toFixed(2)} mm</small></div>
  <div class="row"><button data-a="lvl-">−0.05</button><button class="p" data-a="level">Auto-level bed</button><button data-a="lvl+">+0.05</button></div>
  <div class="sec">ADJUST</div>
  <div class="row"><small style="width:70px">Speed</small><input type="range" min="50" max="200" step="10" value="${A.mul(i)*100}" data-a="speed"><small>${Math.round(A.mul(i)*100)}%</small></div>
  <div class="row"><small style="width:70px">Nozzle °C</small><input type="range" min="150" max="420" step="5" value="${c.temp}" data-a="temp"><small>${c.temp}°</small></div>
  <div class="row"><small style="width:70px">Flow</small><input type="range" min="90" max="110" step="1" value="${c.flow}" data-a="flow"><small>${c.flow}%</small></div>
  <small>Higher speed and temperature wear the nozzle faster and raise jam risk. A badly levelled bed causes adhesion faults.</small>`;
}
document.addEventListener('click',e=>{
  const b=e.target.closest('#pf-care [data-a]');if(!b||b.tagName==='INPUT'||b.tagName==='SELECT')return;
  const i=panelI,c=C(i),a=b.dataset.a,n=A.count;
  if(a==='close')return closePanel();
  if(a==='prev'||a==='next'){panelI=(i+(a==='next'?1:n-1))%n;A.select(panelI);A.fly(panelI);return drawPanel()}
  if(a==='fix'){c.fault=null;c.nozzle=Math.max(c.nozzle,c.nozzle<35?70:c.nozzle);c.bed=0;A.toast('Fixed — resume the print')}
  else if(a==='start')A.act(i,'start');else if(a==='pause')A.act(i,'pause');else if(a==='resume')A.act(i,'resume');
  else if(a==='cancel')A.act(i,'cancel');else if(a==='collect')A.act(i,'collect');
  else if(a==='spool'){if(A.spend(30)){A.act(i,'spool',Math.min(1000,A.spool(i)+250));if(c.fault==='runout')c.fault=null}}
  else if(a==='spool2'){if(A.spend(100)){A.act(i,'spool',Math.min(1000,A.spool(i)+1000));if(c.fault==='runout')c.fault=null}}
  else if(a==='fil'){A.filLib(i);return}else if(a==='tools'){A.toolbox();return}
  else if(a==='color')A.act(i,'color',b.dataset.v);
  else if(a==='nozzle'){if(A.spend(15)){c.nozzle=100;if(c.fault==='clog')c.fault=null}}
  else if(a==='clean'){c.clean=100;if(c.fault==='jam')c.fault=null}
  else if(a==='level'){c.bed=0;if(c.fault==='bed')c.fault=null;A.toast('Bed levelled')}
  else if(a==='lvl-')c.bed=+(c.bed-.05).toFixed(2);else if(a==='lvl+')c.bed=+(c.bed+.05).toFixed(2);
  drawPanel();
});
document.addEventListener('input',e=>{
  const b=e.target.closest('#pf-care [data-a]');if(!b)return;const i=panelI,c=C(i),v=+b.value;
  if(b.dataset.a==='speed'){A.setMul(i,v/100)}else if(b.dataset.a==='temp')c.temp=v;else if(b.dataset.a==='flow')c.flow=v;
  const sm=b.parentElement.querySelector('small:last-child');if(sm)sm.textContent=b.dataset.a==='speed'?v+'%':b.dataset.a==='temp'?v+'°':v+'%';
});
document.addEventListener('change',e=>{if(e.target.matches('#pf-care select[data-a=job]')){A.act(panelI,'job',+e.target.value);drawPanel()}});

/* ---------- walk-up proximity prompt ---------- */
const prompt=el('div');prompt.id='pf-prompt';prompt.hidden=true;vp.appendChild(prompt);let near=-1;
setInterval(()=>{
  near=-1;
  if(A.view==='farm'&&panelI<0&&A.orbit().radius<7){
    const t=A.target();let best=1.6;
    for(let i=0;i<A.count;i++){const p=A.farm.slotPos(i);if(!p)continue;const d=Math.hypot(p.x-t.x,p.z-t.z)+Math.abs(p.y+.5-t.y)*.4;if(d<best){best=d;near=i}}
  }
  if(near>=0&&panelI<0){prompt.hidden=false;const s=A.snap(near);prompt.textContent='E · Service machine '+String(near+1).padStart(2,'0')+' — '+(STATE[s.state]||'READY')+(C(near).fault?' ⚠ '+faultName(C(near).fault):'')}
  else prompt.hidden=true;
},200);
prompt.onclick=()=>near>=0&&openPanel(near);
$('#farm-service').onclick=()=>openPanel(A.cur);

/* ---------- multicam ---------- */
let mc=null,tiles=[],rr=0,mcRaf=0;
const v3=new A.THREE.Vector3(),camT=new A.THREE.PerspectiveCamera(40,16/9,.05,200);
function snapTile(cvs,i){
  const r=A.renderer,sz=r.getSize(new A.THREE.Vector2()),pr=r.getPixelRatio(),p=A.farm.slotPos(i);if(!p)return;
  let w=Math.min(320,sz.x|0),h=Math.round(w*9/16);if(h>sz.y){h=sz.y|0;w=Math.round(h*16/9)}if(w<8||h<8)return;
  const ry=A.farm.slotRot(i);
  camT.aspect=w/h;camT.updateProjectionMatrix();
  camT.position.set(p.x+Math.sin(ry)*1.9,p.y+.75,p.z+Math.cos(ry)*1.9);camT.lookAt(p.x,p.y+.42,p.z);
  const oldA=r.autoClear;r.setViewport(0,0,w,h);r.setScissor(0,0,w,h);r.setScissorTest(true);r.render(A.scene,camT);r.setScissorTest(false);r.setViewport(0,0,sz.x,sz.y);r.autoClear=oldA;
  const cx=cvs.getContext('2d');cvs.width=w;cvs.height=h;
  cx.drawImage(A.canvas,0,A.canvas.height-h*pr,w*pr,h*pr,0,0,w,h);
}
function openMulti(){
  if(A.view!=='farm')A.setView('farm');
  if(!mc){mc=el('div');mc.id='pf-mc';vp.appendChild(mc)}
  mc.hidden=false;
  mc.innerHTML='<div class="top"><b>🎥 MULTICAM — ALL MACHINES</b><button data-m="start">▶ Start all ready</button><button data-m="collect">✓ Collect all</button><button class="p" data-m="close">Close (V)</button></div><div class="grid"></div>';
  const g=$('.grid',mc);tiles=[];
  for(let i=0;i<A.count;i++){const t=el('div','tile','<canvas width="320" height="180"></canvas><div class="cap"><span></span><span></span></div><div class="pb"></div>');t.dataset.i=i;g.appendChild(t);tiles.push(t)}
  mc.onclick=e=>{
    const m=e.target.closest('[data-m]');
    if(m){if(m.dataset.m==='close')closeMulti();else if(m.dataset.m==='start')$('#farm-startall').click();else $('#farm-collect').click();return}
    const t=e.target.closest('.tile');if(t){closeMulti();openPanel(+t.dataset.i)}};
  cancelAnimationFrame(mcRaf);loopMulti();
}
function closeMulti(){if(mc)mc.hidden=true;cancelAnimationFrame(mcRaf)}
function loopMulti(){
  mcRaf=requestAnimationFrame(loopMulti);
  const n=tiles.length;if(!n)return;
  const gr=$('.grid',mc).getBoundingClientRect();
  for(let k=0;k<Math.min(n,6);k++){
    const i=(rr++)%n,t=tiles[i],tr=t.getBoundingClientRect();
    const s=A.snap(i),c=C(i),job=A.job(i);
    t.querySelector('.cap').className='cap'+(c.fault?' f':'');
    const sp=t.querySelectorAll('.cap span');sp[0].textContent='#'+String(i+1).padStart(2,'0')+' '+job.short;
    sp[1].textContent=c.fault?'⚠ '+faultName(c.fault):(STATE[s.state]||'READY')+(s.state==='printing'?' '+Math.floor(s.progress*100)+'%':'');
    t.querySelector('.pb').style.width=Math.floor((s.progress||0)*100)+'%';
    if(tr.bottom>=gr.top&&tr.top<=gr.bottom)snapTile(t.querySelector('canvas'),i);
  }
}
$('#farm-multicam').onclick=openMulti;
addEventListener('keydown',e=>{
  if(e.target.closest('input,textarea,select'))return;
  const k=e.key.toLowerCase();
  if(k==='e'&&near>=0&&panelI<0&&A.view==='farm')openPanel(near);
  else if(k==='v'&&A.view==='farm'){mc&&!mc.hidden?closeMulti():openMulti()}
  else if(k==='escape'){if(mc&&!mc.hidden){closeMulti();e.stopImmediatePropagation()}else if(panelI>=0){closePanel();e.stopImmediatePropagation()}}
},true);
