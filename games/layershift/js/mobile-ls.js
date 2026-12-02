/* Layer Shift mobile mode: compact HUD, bottom icon bar, virtual joystick (W/A/S/D), full-screen panels. Toggle with the phone button. */
(function(){
'use strict';
const KEY='gm-mobile',root=document.documentElement,mq=matchMedia('(max-width:760px), (pointer:coarse) and (max-width:1000px)');
const want=()=>{try{return localStorage.getItem(KEY)}catch{return null}};
const isMob=()=>want()==='1'||(want()!=='0'&&mq.matches);
const css=document.createElement('style');css.textContent=`
#m-tg{position:fixed;top:5px;right:6px;z-index:9;width:34px;height:34px;background:#1e2632;border:1px solid #2b3544;color:#e6ebf2;font-size:16px}
#m-joy,#m-up,#m-dn{display:none}
html.m #hud{height:40px;gap:6px;padding:0 46px 0 6px;font-size:11px;white-space:nowrap;overflow:hidden}html.m #hud .mn{display:none}html.m #hud b{font-size:12px}html.m #hud .btn.sm{padding:4px 7px!important;min-height:28px!important}
html.m #hud .logo{display:none}
html.m #hud .btn.sm{padding:6px 9px;font-size:13px}html.m #menu{font-size:11px}
html.m #hudrun{top:40px}html.m #help,html.m #tip{display:none!important}
html.m #nav{left:0;right:0;bottom:0;transform:none;border-radius:0!important;border-width:1px 0 0;padding:4px 4px calc(4px + env(safe-area-inset-bottom));gap:3px;overflow-x:auto;justify-content:flex-start;z-index:8}
html.m #nav .btn{flex:0 0 auto;min-width:64px;min-height:52px;padding:4px 6px;font-size:11px;line-height:1.15;display:flex;flex-direction:column;align-items:center;justify-content:center;white-space:normal;text-align:center}
html.m #nav .btn small{display:none}html.m #nav .btn{order:5}html.m #nav .btn[data-s]{order:1}html.m #nav .btn[data-s=farm]{order:0}
html.m #panel,html.m #panel.wide{left:0;right:0;top:40px;bottom:0;width:100%;border-left:0;z-index:12}
html.m .pb{padding:10px 10px 90px}html.m .btn{min-height:38px}html.m .btn.sm{min-height:32px}
html.m .opt{padding:10px 12px}html.m .tab{padding:10px 12px}
html.m .frm{grid-template-columns:96px 1fr 50px}html.m textarea.gc{height:240px}
html.m .mrow{flex-wrap:wrap}html.m .mb{flex-direction:row;min-width:0;flex-wrap:wrap}
html.m #mc-grid{grid-template-columns:1fr 1fr!important;padding:8px!important;gap:6px!important}html.m #mc-batch{display:none}
html.m .toasts,html.m #toasts{top:46px;width:94vw}
html.m #walkprompt{bottom:130px!important;pointer-events:auto!important;font-size:15px!important;padding:12px 18px!important}
html.m #m-joy{display:block;position:fixed;left:18px;bottom:calc(86px + env(safe-area-inset-bottom));width:116px;height:116px;border-radius:50%!important;background:#10141a88;border:2px solid #ff8a2b88;z-index:7;touch-action:none}
html.m #m-joy i{position:absolute;left:36px;top:36px;width:44px;height:44px;border-radius:50%!important;background:#ff8a2bcc;pointer-events:none}
html.m #m-up,html.m #m-dn{display:block;position:fixed;right:18px;width:48px;height:48px;background:#10141acc;border:1px solid #2b3544;color:#e6ebf2;font-size:20px;z-index:7;touch-action:none;border-radius:50%!important}
html.m #m-up{bottom:calc(150px + env(safe-area-inset-bottom))}html.m #m-dn{bottom:calc(94px + env(safe-area-inset-bottom))}
html.m body.demo #m-joy,html.m body.demo #m-up,html.m body.demo #m-dn
html.m .sel-head .logo{font-size:22px}html.m #select{padding:14px 12px}html.m .sel-list{max-height:none}
`;document.head.appendChild(css);
const key=(k,d)=>window.dispatchEvent(new KeyboardEvent(d?'keydown':'keyup',{key:k,bubbles:true}));
function build(){
  if(document.getElementById('m-tg'))return;
  const tg=document.createElement('button');tg.id='m-tg';tg.type='button';tg.title='Mobile mode on/off';tg.textContent='📱';
  tg.onclick=()=>{const on=!root.classList.contains('m');try{localStorage.setItem(KEY,on?'1':'0')}catch{}apply()};document.body.appendChild(tg);
  const joy=document.createElement('div');joy.id='m-joy';joy.innerHTML='<i></i>';document.body.appendChild(joy);
  const knob=joy.firstChild,st={};let id=null;
  const set=(k,v)=>{if(!!st[k]!==v){st[k]=v;key(k,v)}};
  const upd=e=>{const r=joy.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2;let dx=e.clientX-cx,dy=e.clientY-cy;const m=Math.hypot(dx,dy),mx=r.width/2-22;if(m>mx){dx*=mx/m;dy*=mx/m}
    knob.style.transform='translate('+dx+'px,'+dy+'px)';const th=14;set('w',dy<-th);set('s',dy>th);set('a',dx<-th);set('d',dx>th)};
  const end=()=>{id=null;knob.style.transform='';['w','a','s','d'].forEach(k=>set(k,false))};
  joy.addEventListener('pointerdown',e=>{id=e.pointerId;joy.setPointerCapture(id);upd(e);e.preventDefault()});
  joy.addEventListener('pointermove',e=>{if(e.pointerId===id)upd(e)});
  joy.addEventListener('pointerup',end);joy.addEventListener('pointercancel',end);
  [['m-up','▲','q'],['m-dn','▼','e']].forEach(([i,t,k])=>{const b=document.createElement('button');b.id=i;b.textContent=t;b.title=k==='q'?'Look up':'Look down';
    let timer=null;const go=()=>{const c=LS.G&&LS.G.cam;if(c)c.pitch=Math.max(-1.2,Math.min(1.2,c.pitch+(k==='q'?.05:-.05)))};
    b.addEventListener('pointerdown',e=>{e.preventDefault();go();timer=setInterval(go,60)});['pointerup','pointercancel','pointerleave'].forEach(n=>b.addEventListener(n,()=>{clearInterval(timer)}));document.body.appendChild(b)});
}
function apply(){build();root.classList.toggle('m',isMob());const m=document.querySelector('meta[name=viewport]');if(m)m.content=isMob()?'width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no,viewport-fit=cover':'width=device-width,initial-scale=1';dispatchEvent(new Event('resize'))}
document.readyState==='loading'?addEventListener('DOMContentLoaded',apply):apply();mq.addEventListener&&mq.addEventListener('change',apply);
document.addEventListener('click',e=>{const p=e.target.closest&&e.target.closest('#walkprompt');if(p)window.dispatchEvent(new KeyboardEvent('keydown',{key:'e',bubbles:true}))});
})();
