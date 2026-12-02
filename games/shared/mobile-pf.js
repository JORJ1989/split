/* Mobile mode for Print Lab / Print Farm (adds a tab bar, a phone layout and pinch zoom). Toggle with the phone button. */
(function(){
'use strict';
const KEY='gm-mobile',root=document.documentElement,mq=matchMedia('(max-width:760px), (pointer:coarse) and (max-width:1000px)');
let tabs=null,farmBox=null,careBox=null,tab='print';
const $=s=>document.querySelector(s);
const want=()=>{try{return localStorage.getItem(KEY)}catch{return null}};
const isMobile=()=>want()==='1'||(want()!=='0'&&mq.matches);
function build(){
  if(tabs)return;
  tabs=document.createElement('div');tabs.id='m-tabs';
  [['print','▶','Print'],['files','📁','Files'],['fil','🎨','Filament'],['farm','🗄','Farm'],['care','🔧','Care']].forEach(([id,ic,lb])=>{const b=document.createElement('button');b.dataset.t=id;b.innerHTML='<b>'+ic+'</b>'+lb;b.onclick=()=>setTab(id);tabs.appendChild(b)});
  document.body.appendChild(tabs);
  const cp=$('.control-panel');
  farmBox=document.createElement('div');farmBox.id='m-farm';cp.appendChild(farmBox);
  careBox=document.createElement('div');careBox.id='m-care';
  careBox.innerHTML='<h3>MACHINE CARE &amp; MONITORING</h3><div class="mc-grid"><button data-c="service">🔧<br>Service selected machine</button><button data-c="multicam">🎥<br>Multicam: all machines</button><button data-c="tools">🧰<br>Toolbox (500 tools)</button><button data-c="fil">🎨<br>Filament library</button><button data-c="start">▶<br>Start all ready</button><button data-c="collect">✓<br>Collect all</button></div><small>Service lets you add supplies, calibrate, adjust, fix faults and control jobs on any machine in the farm.</small>';
  careBox.onclick=e=>{const b=e.target.closest('button');if(!b)return;const c=b.dataset.c;
    if(c==='service')ensureFarm(()=>{const s=$('#farm-service');s&&s.click()});else if(c==='multicam')ensureFarm(()=>{const s=$('#farm-multicam');s&&s.click()});
    else if(c==='tools')$('#open-tools').click();else if(c==='fil')$('#open-fil').click();else if(c==='start')ensureFarm(()=>$('#farm-startall').click());else ensureFarm(()=>$('#farm-collect').click())};
  cp.appendChild(careBox);
  const tg=document.createElement('button');tg.id='m-toggle';tg.type='button';tg.title='Mobile mode on/off';tg.textContent='📱';
  tg.onclick=()=>{const on=!root.classList.contains('m');try{localStorage.setItem(KEY,on?'1':'0')}catch{}apply()};
  const top=$('.topbar');top.insertBefore(tg,top.querySelector('.wallet'));
  // pinch zoom -> wheel events the games already understand
  const vp=$('#viewport'),pts=new Map();let d0=0;
  vp.addEventListener('pointerdown',e=>{pts.set(e.pointerId,[e.clientX,e.clientY]);d0=0},true);
  vp.addEventListener('pointermove',e=>{if(!pts.has(e.pointerId))return;pts.set(e.pointerId,[e.clientX,e.clientY]);if(pts.size===2){const [a,b]=[...pts.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]);if(d0)vp.dispatchEvent(new WheelEvent('wheel',{deltaY:(d0-d)*2.2,cancelable:true,bubbles:true}));d0=d}},true);
  const up=e=>{pts.delete(e.pointerId);d0=0};vp.addEventListener('pointerup',up,true);vp.addEventListener('pointercancel',up,true);
}
function farmOn(){const t=$('#farm-toggle');return t&&t.classList.contains('on')}
function ensureFarm(cb){if(farmOn()){cb&&cb();return}$('#farm-toggle').click();setTimeout(()=>cb&&cb(),450)}
function setTab(t){
  tab=t;root.dataset.tab=t;tabs.querySelectorAll('button').forEach(b=>b.classList.toggle('on',b.dataset.t===t));
  const care=$('#pf-care'),mc=$('#pf-mc');if(t!=='care'){if(care&&!care.hidden){const x=care.querySelector('[data-a=close]');x&&x.click()}if(mc&&!mc.hidden){const x=mc.querySelector('[data-m=close]');x&&x.click()}}
  if(t==='farm'||t==='care'){const hud=$('.farm-hud');if(hud&&t==='farm'&&hud.parentElement!==farmBox)farmBox.appendChild(hud);ensureFarm()}
  else if(farmOn())$('#farm-toggle').click();
  const cp=$('.control-panel');if(cp)cp.scrollTop=0;
}
function apply(){
  const m=isMobile();root.classList.toggle('m',m);
  if(m){build();setTab(tab)}
}
mq.addEventListener&&mq.addEventListener('change',apply);
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',apply);else apply();
})();
