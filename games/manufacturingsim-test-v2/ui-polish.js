/* ===== Manufacturing Point — interface polish (classic script, loaded last) ===== */
(function(){
'use strict';
const S=window.SIM,D=window.SIMDATA;if(!S||!D)return;const A=S.A||{};const $=s=>document.querySelector(s),$$=s=>Array.from(document.querySelectorAll(s));
const esc=t=>String(t).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const safe=(n,f)=>{try{return f();}catch(e){console.warn('ui-polish:'+n,e);}};
let UI={};try{UI=JSON.parse(localStorage.getItem('mp.ui')||'{}');}catch(e){}const save=()=>{try{localStorage.setItem('mp.ui',JSON.stringify(UI));}catch(e){}};
const applyLook=()=>{document.body.classList.toggle('mp-light',!!UI.light);document.body.classList.toggle('mp-big',!!UI.big);document.body.classList.toggle('mp-hc',!!UI.hc);};applyLook();
const POL=()=>window.MPPOL;

/* ---------- 64, 66: sparklines and limit glyphs for live tags ---------- */
const HIST=new Map();
window.MPUI={
  glyph(tg){const lo=tg.lo,hi=tg.hi,pv=tg.pv;if((lo!=null&&pv<lo)||(hi!=null&&pv>hi))return `<i class="tg out" title="Out of specification">${lo!=null&&pv<lo?'▼':'▲'}</i>`;
    const span=(hi!=null&&lo!=null)?hi-lo:Math.abs(tg.sp||1)*.2;const near=(hi!=null&&hi-pv<span*.15)||(lo!=null&&pv-lo<span*.15);return near?'<i class="tg near" title="Close to a limit">◆</i>':'<i class="tg ok" title="Inside specification">●</i>';},
  spark(tg){let h=HIST.get(tg.tag);if(!h){h=[];HIST.set(tg.tag,h);}h.push(tg.pv);if(h.length>48)h.shift();if(h.length<3)return '<svg class="spk" viewBox="0 0 100 16" preserveAspectRatio="none"></svg>';
    let mn=Math.min(...h),mx=Math.max(...h);if(tg.lo!=null)mn=Math.min(mn,tg.lo);if(tg.hi!=null)mx=Math.max(mx,tg.hi);const pad=(mx-mn)*.08||1;mn-=pad;mx+=pad;const y=v=>(15-(v-mn)/(mx-mn)*14).toFixed(1);
    const pts=h.map((v,i)=>(i/(h.length-1)*100).toFixed(1)+','+y(v)).join(' ');const out=(tg.lo!=null&&tg.pv<tg.lo)||(tg.hi!=null&&tg.pv>tg.hi);
    const band=(tg.lo!=null&&tg.hi!=null)?`<rect class="band" x="0" width="100" y="${y(tg.hi)}" height="${Math.max(.5,y(tg.lo)-y(tg.hi)).toFixed(1)}"/>`:'';
    return `<svg class="spk" viewBox="0 0 100 16" preserveAspectRatio="none" aria-hidden="true">${band}<polyline points="${pts}" stroke="${out?'#ef4136':'#7fd0f0'}"/></svg>`;}
};

/* ---------- 62: icons on tabs; 63: panel transitions ---------- */
const TI={station:'⚙',plant:'🏭',orders:'📋',ops:'🚚',mat:'📦',energy:'⚡',quality:'✔',iso:'📘',safety:'⛑',people:'👷',biz:'💼',make:'🔨',inspect:'🔍',mkinsp:'📝',learn:'🎓',tests:'🧪',whqa:'🏷',manuals:'📖',std:'📐',eng:'🧮',train:'🎯',ql:'💡',sl:'🦺',docs:'🗂'};
function tabIcons(){$$('#tabs .tab').forEach(b=>{if(b.querySelector('.ti'))return;const ic=TI[b.dataset.v];if(!ic)return;const i=document.createElement('i');i.className='ti';i.textContent=ic;i.setAttribute('aria-hidden','true');b.prepend(i);});}
safe('tabs',()=>{const t=$('#tabs');if(!t)return;new MutationObserver(tabIcons).observe(t,{childList:true});tabIcons();});
let lastTab=null;function swap(){const b=$('#panelBody');if(!b)return;b.classList.remove('mp-swap');void b.offsetWidth;b.classList.add('mp-swap');setTimeout(()=>b.classList.remove('mp-swap'),600);}
setInterval(()=>{const k=S.tab+'|'+(S.selSt||'')+'|'+(S.selPlant||'');if(k!==lastTab){lastTab=k;swap();}},150);

/* ---------- 65: gauges on percentage tiles ---------- */
function gauges(){$$('#panelBody .tile').forEach(t=>{const b=t.querySelector('b');if(!b)return;const m=/^\s*(-?[\d.]+)\s*%\s*$/.exec(b.textContent);if(!m){if(t.classList.contains('gauge'))t.classList.remove('gauge');return;}const v=Math.max(0,Math.min(100,+m[1]));t.classList.add('gauge');t.style.setProperty('--pct',v);t.style.setProperty('--gc',v<60?'var(--bad)':v<80?'var(--warn)':'var(--ok)');});}
safe('gauges',()=>{const b=$('#panelBody');if(!b)return;let q=0;new MutationObserver(()=>{if(q)return;q=requestAnimationFrame(()=>{q=0;gauges();});}).observe(b,{childList:true,subtree:true,characterData:true});});

/* ---------- 67: alarm banner pulse on a new alarm ---------- */
safe('alarms',()=>{const c=$('#almCount'),bar=$('#alarmBar');if(!c||!bar)return;let last=0;new MutationObserver(()=>{const n=parseInt(c.textContent)||0;if(n>last){bar.classList.remove('mp-new');void bar.offsetWidth;bar.classList.add('mp-new');}last=n;}).observe(c,{childList:true,characterData:true,subtree:true});});

/* ---------- 69: richer hover card ---------- */
safe('tip',()=>{const tip=$('#tip');if(!tip)return;let busy=false;new MutationObserver(()=>{if(busy||tip.hidden)return;const id=(tip.textContent.split(' · ')[0]||'').trim();const s=S.st&&S.st[id];if(!s||tip.dataset.id===id+S.vis(id))return;busy=true;const v=S.vis(id),d=s.def,p=S.plants[s.plant]&&S.plants[s.plant].def,t0=s.tags&&s.tags[0];
    const cls={RUN:'ok',IDLE:'warn',FAULT:'bad',LOTO:'loto',STOP:'mute',ESTOP:'bad'}[v]||'mute';const lab={RUN:'Running',IDLE:'Idle',FAULT:'Fault',LOTO:'Locked out',STOP:'Stopped',ESTOP:'E-stop'}[v]||v;
    tip.className='mp-card';tip.innerHTML=`<small>${esc(p?p.code+' · '+p.name:'')}</small><b>${esc(id)} · ${esc(d.n)}</b><span class="state ${cls}">${lab}</span>${t0?`<div>${esc(t0.desc)}: <b style="display:inline;font:600 14px Barlow,sans-serif">${S.fx?S.fx(t0.pv,t0.dec):t0.pv} ${esc(t0.unit)}</b></div>`:''}<small>${esc(String(d.d||'').split('. ')[0])}.</small><small style="display:block;margin-top:3px;color:#ffcf1f">Click to inspect</small>`;tip.dataset.id=id+v;busy=false;}).observe(tip,{childList:true,characterData:true,subtree:true});
  new MutationObserver(()=>{if(tip.hidden){tip.dataset.id='';}}).observe(tip,{attributes:true,attributeFilter:['hidden']});});

/* ---------- nav extras: weather, mini view, photo mode, appearance ---------- */
function navExtras(){const nav=$('#nav');if(!nav||$('#mp-nav'))return;const box=document.createElement('div');box.id='mp-nav';const w=(POL()&&POL().weather())||'clear';
  box.innerHTML=`<h5>Weather</h5><div class="seg w" role="group" aria-label="Weather">${[['clear','Clear'],['overcast','Cloud'],['rain','Rain'],['snow','Snow']].map(([k,n])=>`<button data-act="mpWx" data-v="${k}" class="${k===w?'on':''}">${n}</button>`).join('')}</div>
  <div class="btns"><button class="btn sm${POL()&&POL().pip()?' on':''}" data-act="mpPip" id="mp-pipb" title="Small live view of the selected machine">Mini view</button><button class="btn sm" data-act="mpPhoto" title="Photo mode (O)">Photo</button><button class="btn sm" data-act="mpLook" title="Theme, text size and contrast">Display</button></div>`;
  const ppe=$$('#nav h5').find(h=>/PPE/.test(h.textContent));nav.insertBefore(box,ppe||null);}
A.mpWx=v=>{if(POL())POL().setWeather(v);$$('[data-act="mpWx"]').forEach(b=>b.classList.toggle('on',b.dataset.v===v));PH.refresh();};
A.mpPip=()=>{if(!POL())return;const on=POL().togglePip();const b=$('#mp-pipb');if(b)b.classList.toggle('on',on);S.toast(on?'Mini view on — select a machine to see it':'Mini view off');PH.refresh();};
A.mpPhoto=()=>{PH.close();if(POL())POL().photo(!POL().isPhoto());};
A.mpLook=()=>{S.pause('look');};
A.mpTheme=v=>{UI[v]=!UI[v];save();applyLook();PH.refresh();};
A.mpShot=()=>{if(POL()){POL().capture();S.toast('Photo saved to your downloads','ok');}};
A.mpTilt=()=>{};
safe('photo',()=>{const bar=document.createElement('div');bar.id='mp-photo';bar.innerHTML=`<label>Blur <input type="range" id="mp-tilt" min="0" max="1.4" step=".05" value=".6"></label><label>Vignette <input type="range" id="mp-vig" min="0" max="1.2" step=".05" value=".5"></label><button class="shut" data-act="mpShot" aria-label="Take photo"></button><button class="btn sm" data-act="mpPhoto">Exit</button>`;document.body.appendChild(bar);
  bar.addEventListener('input',e=>{if(!POL())return;if(e.target.id==='mp-tilt')POL().setTilt(+e.target.value);if(e.target.id==='mp-vig')POL().setVignette(+e.target.value);});
  addEventListener('keydown',e=>{if(/INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName))return;if((e.key==='o'||e.key==='O')&&!e.ctrlKey&&!e.metaKey&&!PH.isOpen()&&POL()){POL().photo(!POL().isPhoto());}else if(e.key==='Escape'&&POL()&&POL().isPhoto()){e.stopImmediatePropagation();POL().photo(false);}},true);});
/* PiP caption follows the mini view */
safe('pipcap',()=>{const c=document.createElement('div');c.id='mp-pipcap';c.hidden=true;document.body.appendChild(c);setInterval(()=>{const P=window.__POL;const show=P&&P.pip&&P.pipRect&&S.selSt&&!document.body.classList.contains('mp-photo')&&!['potato','vlow','low'].includes(S.quality);c.hidden=!show;if(!show)return;const r=P.pipRect;c.style.left=(r[0]-2)+'px';c.style.bottom=(r[1]+r[3]+2)+'px';const s=S.st[S.selSt];c.textContent='LIVE · '+S.selSt+(s?' · '+s.def.n:'');},400);});

/* ---------- 70: loading screen ---------- */
safe('loader',()=>{const box=$('#loader .lbox');if(!box)return;const pct=document.createElement('div');pct.id='mp-pct';pct.textContent='0 %';const tip=document.createElement('div');tip.id='mp-tip';box.appendChild(pct);box.appendChild(tip);
  const TIPS=['Click any machine to see how it works, its live values and what goes wrong.','Press V to cycle through more than 60 camera views.','Esc opens the pause menu — it works like a phone: tap an app, swipe between pages.','The Industrial Park north of the campus has 200 plants. Every one is a different colour and layout.','Street signs name every road. Lot signs number every plant.','Press O for photo mode: hide the menus, blur the background and save a picture.','Inject an upset on a station to practise finding a process problem.','Tags marked ◆ are close to a limit; ▲ or ▼ means out of specification.','Turn on Mini view to keep a live picture of the selected machine on screen.','Try Rain or Snow under Weather — roads go wet and puddles form.'];
  let i=Math.floor(Math.random()*TIPS.length);const next=()=>{tip.style.opacity=0;setTimeout(()=>{tip.textContent='Tip: '+TIPS[i%TIPS.length];i++;tip.style.opacity=1;},350);};next();const iv=setInterval(()=>{const l=$('#loader');if(!l||l.classList.contains('done')){clearInterval(iv);clearInterval(iv2);return;}next();},4200);
  const iv2=setInterval(()=>{const b=$('#lbar');if(b)pct.textContent=(parseFloat(b.style.width)||3).toFixed(0)+' %';},200);});

/* ---------- 71–74: start screen ---------- */
safe('splash',()=>{const st=$('#kp-start'),sc=$('#kp-splash');if(!st||!sc)return;const h1=sc.querySelector('h1');
  if(h1){let n=0;h1.innerHTML=h1.textContent.trim().split(/\s+/).map(w=>`<span class="w">${w.split('').map(ch=>`<span style="animation-delay:${(n++*.035).toFixed(3)}s">${ch}</span>`).join('')}</span>`).join(' ');
    const gear=document.createElementNS('http://www.w3.org/2000/svg','svg');gear.id='mp-gear';gear.setAttribute('viewBox','-50 -50 100 100');let d='';for(let i=0;i<12;i++){const a=i/12*Math.PI*2,b=a+Math.PI/12*.55,c=a+Math.PI/12*1.45,e=a+Math.PI/6;const P=(r,t)=>(Math.cos(t)*r).toFixed(1)+','+(Math.sin(t)*r).toFixed(1);d+=(i?'L':'M')+P(34,a)+'L'+P(46,b)+'L'+P(46,c)+'L'+P(34,e);}
    gear.innerHTML=`<path d="${d}Z" fill="#ffcf1f"/><circle r="22" fill="#0a0d10"/><circle r="9" fill="#ffcf1f"/>`;sc.insertBefore(gear,h1);}
  const cv=document.createElement('canvas');cv.id='mp-bg';st.insertBefore(cv,st.firstChild);
  const cards=document.createElement('div');cards.id='mp-cards';const go=$('#kp-go'),ty=$('#kp-ty'),ll=$('#kp-ll');
  const pv={go:`<svg viewBox="0 0 300 132" preserveAspectRatio="xMidYMax slice"><rect width="300" height="132" fill="#18222b"/><g fill="#22303b"><rect x="0" y="96" width="300" height="36"/></g><g fill="#3a4b59"><path d="M20 96V58l22-12v12l22-12v12l22-12v50z"/><rect x="100" y="50" width="78" height="46"/><rect x="190" y="64" width="90" height="32"/></g><g fill="#ffcf1f"><rect x="108" y="60" width="10" height="8"/><rect x="124" y="60" width="10" height="8"/><rect x="140" y="60" width="10" height="8"/><rect x="156" y="60" width="10" height="8"/><rect x="198" y="72" width="74" height="4"/></g><rect x="150" y="18" width="9" height="34" fill="#55687a"/><rect x="164" y="26" width="7" height="26" fill="#55687a"/><g fill="#8fa3b3" opacity=".6"><circle cx="156" cy="12" r="7"><animate attributeName="cy" values="14;-10" dur="4s" repeatCount="indefinite"/><animate attributeName="opacity" values=".7;0" dur="4s" repeatCount="indefinite"/></circle><circle cx="168" cy="20" r="5"><animate attributeName="cy" values="22;-6" dur="5s" repeatCount="indefinite"/><animate attributeName="opacity" values=".7;0" dur="5s" repeatCount="indefinite"/></circle></g><g fill="#ffcf1f"><rect x="0" y="108" width="14" height="6"><animate attributeName="x" values="-20;300" dur="7s" repeatCount="indefinite"/></rect><rect x="0" y="108" width="14" height="6"><animate attributeName="x" values="-20;300" dur="7s" begin="2.3s" repeatCount="indefinite"/></rect><rect x="0" y="108" width="14" height="6"><animate attributeName="x" values="-20;300" dur="7s" begin="4.6s" repeatCount="indefinite"/></rect></g><rect x="0" y="116" width="300" height="3" fill="#55687a"/></svg>`,
    ty:`<svg viewBox="0 0 300 132" preserveAspectRatio="xMidYMax slice"><rect width="300" height="132" fill="#1c2416"/><g stroke="#3f5a2a" stroke-width="1">${Array.from({length:9},(_,i)=>`<path d="M${-40+i*45} 132L${110+i*22} 40"/>`).join('')}${Array.from({length:5},(_,i)=>`<path d="M0 ${128-i*20}H300"/>`).join('')}</g><g fill="#ffcf1f"><rect x="60" y="78" width="46" height="30" opacity=".9"/><rect x="128" y="64" width="38" height="44" opacity=".55" stroke="#ffcf1f" stroke-dasharray="4 3" fill="none" stroke-width="2"><animate attributeName="opacity" values=".3;1;.3" dur="1.6s" repeatCount="indefinite"/></rect><rect x="188" y="84" width="52" height="24" opacity=".7"/></g><path d="M20 52l40-14 36 10 44-22 40 8 50-20 50 6" fill="none" stroke="#2fbf71" stroke-width="3"/><text x="254" y="30" fill="#2fbf71" font-family="Barlow,Arial" font-weight="700" font-size="17">$</text></svg>`,
    ll:`<svg viewBox="0 0 300 132" preserveAspectRatio="xMidYMax slice"><rect width="300" height="132" fill="#25130f"/><g fill="#3b1d16"><rect x="0" y="100" width="300" height="32"/><rect x="40" y="62" width="80" height="38"/><rect x="150" y="48" width="56" height="52"/></g><g><circle cx="178" cy="44" r="18" fill="#ef4136" opacity=".55"><animate attributeName="r" values="12;30;12" dur="2.2s" repeatCount="indefinite"/><animate attributeName="opacity" values=".7;.1;.7" dur="2.2s" repeatCount="indefinite"/></circle><circle cx="178" cy="44" r="9" fill="#ffb347"/></g><path d="M236 34l26 46h-52z" fill="#ffcf1f"/><rect x="233.5" y="50" width="5" height="16" fill="#25130f"/><rect x="233.5" y="70" width="5" height="5" fill="#25130f"/></svg>`};
  const card=(b,cc,cb,svg,title,desc,cta)=>{if(!b)return;b.style.cssText='--cc:'+cc+';--cb:'+cb;b.innerHTML=`<div class="pv">${svg}</div><div class="tx"><b>${title}</b><span>${desc}</span><em>${cta}</em></div>`;cards.appendChild(b);};
  card(go,'#ffcf1f','#18222b',pv.go,'Simulator',`Walk, fly and drive around ${D.PLANTS.length} plants. Run the lines, answer alarms, learn every machine.`,'▶ Press to start');
  card(ty,'#2fbf71','#1c2416',pv.ty,'Tycoon','Start with an empty campus. Build plants, hire people, win customers and reach ten goals.','Build a company');
  card(ll,'#ef4136','#25130f',pv.ll,'Lessons Learned','200 real industrial disasters and 50 quality failures, each with causes and corrective actions.','Study the cases');
  sc.appendChild(cards);const foot=document.createElement('div');foot.id='mp-foot';foot.textContent='Esc pauses · V changes camera · O photo mode · H hides the menus';sc.appendChild(foot);
  // animated backdrop: a night-shift industrial skyline
  const g=cv.getContext('2d');let W=0,H=0,t0=performance.now();const rnd=(s=>()=>(s=s*16807%2147483647)/2147483647)(4711);
  const layers=[0,1,2].map(L=>{const b=[];let x=-40;while(x<2600){const w=60+rnd()*150,h=30+rnd()*70+L*14,saw=rnd()<.45,stack=rnd()<.4;b.push({x,w,h,saw,stack,sh:40+rnd()*80,win:rnd()<.7});x+=w+8+rnd()*40;}return b;});
  const puffs=[];const size=()=>{W=cv.width=cv.clientWidth||innerWidth;H=cv.height=cv.clientHeight||innerHeight;};size();addEventListener('resize',size);
  function draw(){if(st.hidden)return;requestAnimationFrame(draw);const t=(performance.now()-t0)/1000;const sky=g.createLinearGradient(0,0,0,H);sky.addColorStop(0,'#070b12');sky.addColorStop(.55,'#141f2e');sky.addColorStop(.8,'#3a2a2c');sky.addColorStop(1,'#0b0e11');g.fillStyle=sky;g.fillRect(0,0,W,H);
    const gl=g.createRadialGradient(W*.72,H*.78,10,W*.72,H*.78,H*.7);gl.addColorStop(0,'rgba(255,170,60,.28)');gl.addColorStop(1,'rgba(255,170,60,0)');g.fillStyle=gl;g.fillRect(0,0,W,H);
    g.fillStyle='rgba(220,230,255,.7)';for(let i=0;i<70;i++){const x=(i*197.3)%W,y=(i*89.7)%(H*.5);g.globalAlpha=.3+.4*Math.abs(Math.sin(t*.6+i));g.fillRect(x,y,1.4,1.4);}g.globalAlpha=1;
    layers.forEach((b,L)=>{const base=H*(.62+L*.11),sp=(6+L*10),off=(t*sp)%2600;const col=['#101923','#0d141c','#080c11'][L];b.forEach(o=>{let x=((o.x-off)%2600+2600)%2600-200;if(x>W+50)return;const y=base-o.h;g.fillStyle=col;if(o.saw){g.beginPath();g.moveTo(x,base);g.lineTo(x,y+14);const n=Math.max(2,Math.round(o.w/26));for(let k=0;k<n;k++){g.lineTo(x+(k+.0)*o.w/n,y);g.lineTo(x+(k+1)*o.w/n,y+14);}g.lineTo(x+o.w,base);g.fill();}else g.fillRect(x,y,o.w,o.h);
        if(o.stack){g.fillRect(x+o.w*.3,y-o.sh,7+L*2,o.sh);if(L>0&&Math.random()<.035)puffs.push({x:x+o.w*.3+4,y:y-o.sh,r:4,a:.35,v:sp});}
        if(o.win&&L>0){g.fillStyle=L===2?'rgba(255,207,31,.75)':'rgba(255,190,90,.35)';for(let k=0;k<Math.floor(o.w/16);k++)if((k+Math.floor(o.x))%3)g.fillRect(x+6+k*16,y+o.h*.45,8,4);}});
      g.fillStyle=col;g.fillRect(0,base,W,H-base);});
    for(let i=puffs.length-1;i>=0;i--){const p=puffs[i];p.y-=.5;p.x-=p.v*.016-.25;p.r+=.12;p.a-=.0022;if(p.a<=0){puffs.splice(i,1);continue;}g.fillStyle=`rgba(150,165,180,${p.a})`;g.beginPath();g.arc(p.x,p.y,p.r,0,6.283);g.fill();}
    const ry=H*.955;g.fillStyle='#05070a';g.fillRect(0,ry,W,H-ry);g.fillStyle='#ffcf1f';for(let i=0;i<Math.ceil(W/90)+1;i++){const x=((i*90-t*60)%(W+90)+W+90)%(W+90)-45;g.fillRect(x,ry+8,34,3);}
    for(let i=0;i<3;i++){const x=((t*(70+i*26)+i*500)%(W+300))-150;g.fillStyle='#1b2630';g.fillRect(x,ry-15,46,14);g.fillRect(x+48,ry-11,16,10);g.fillStyle='#ffe9a8';g.fillRect(x+63,ry-6,3,3);g.fillStyle='#000';g.beginPath();g.arc(x+10,ry,4,0,6.283);g.arc(x+36,ry,4,0,6.283);g.arc(x+56,ry,4,0,6.283);g.fill();}}
  requestAnimationFrame(draw);
  // fade out instead of vanishing
  let fading=false;new MutationObserver(()=>{if(fading||!st.hidden)return;fading=true;st.hidden=false;st.classList.add('mp-out');setTimeout(()=>{st.hidden=true;st.classList.remove('mp-out');fading=false;},520);}).observe(st,{attributes:true,attributeFilter:['hidden']});
});

/* ---------- 75, 76: iPhone-style pause menu ---------- */
const APPS=[['resume','Resume','▶','linear-gradient(#5ef07a,#12b83a)'],['staff','Staffing','👷','linear-gradient(#ffb340,#ff7a00)'],['modes','Modes','🎮','linear-gradient(#c56bff,#7a2cf0)'],['keys','Controls','⌨','linear-gradient(#8e8e93,#48484a)'],['settings','Settings','⚙','linear-gradient(#b9bcc2,#63666b)'],['cat','Disasters','🌋','linear-gradient(#ff6a5a,#c8140a)'],
  ['light','Light & Sky','🌤','linear-gradient(#64c8ff,#0a70e0)'],['look','Display','🌓','linear-gradient(#3a3f47,#0c0d10)'],['camera','Camera','🎥','linear-gradient(#f2f2f4,#b8bbc2)'],['photo','Photos','📷','linear-gradient(#ffe36a,#ff9d1c)'],['overview','Campus','🗺','linear-gradient(#63e6a0,#0f9a5a)'],['tour','Tour','🧭','linear-gradient(#ff8fb0,#ff2d6f)'],
  ['learn','Courses','🎓','linear-gradient(#5aa2ff,#2a4bd8)'],['make','Make','🔨','linear-gradient(#ffc24a,#d87a00)'],['inspect','Inspect','🔍','linear-gradient(#59e0d2,#0e8f9a)'],['help','Help','❓','linear-gradient(#7fd0f0,#2a86c8)'],['roads','Streets','🪧','linear-gradient(#3ecf78,#0b6b3a)'],['more','More','⋯','linear-gradient(#8e8e93,#3a3a3c)']];
const DOCK=['resume','settings','camera','overview'];
const PH={el:null,tab:'main',page:0,
  isOpen(){return !!(this.el&&!this.el.hidden);},
  build(){if(this.el)return;const o=document.createElement('div');o.id='mp-phone';o.hidden=true;o.setAttribute('role','dialog');o.setAttribute('aria-label','Pause menu');
    const icon=k=>{const a=APPS.find(x=>x[0]===k);return `<button class="ph-app" data-ph="${a[0]}" aria-label="${a[1]}"><i class="ph-ic" style="--g:${a[3]}">${a[2]}${a[0]==='cat'?'<em class="bdg" id="ph-bdg" hidden></em>':''}</i><span>${a[1]}</span></button>`;};
    const grid=APPS.filter(a=>!DOCK.includes(a[0]));
    o.innerHTML=`<div class="ph"><div class="ph-scr"><div class="ph-wall"></div>
      <div class="ph-isl"><i></i><span>Simulation paused</span><b></b></div>
      <div class="ph-stat" data-ph="cc" title="Control centre"><span id="ph-time">9:41</span><span class="r"><span class="ph-sig"><i></i><i></i><i></i><i></i></span><span>5G</span><span class="ph-bat"><i id="ph-bat" style="width:80%"></i></span></span></div>
      <div class="ph-home"><div class="ph-wid"><div class="ph-w"><small>Site OEE</small><b id="ph-oee">—</b><span id="ph-oee2"></span></div><div class="ph-w"><small id="ph-day">Day 1</small><b id="ph-clock">09:41</b><span id="ph-wx"></span></div></div>
        <div class="ph-pages"><div class="ph-pg">${grid.slice(0,12).map(a=>icon(a[0])).join('')}</div><div class="ph-pg">${grid.slice(12).map(a=>icon(a[0])).join('')}</div></div>
        <div class="ph-dots"><i class="on"></i><i></i></div><div class="ph-dock">${DOCK.map(icon).join('')}</div></div>
      <div class="ph-cc"></div>
      <div class="ph-view"><div class="ph-nav"><button class="ph-back" data-ph="home">Home</button><h3 id="ph-title"></h3></div><div class="ph-body" id="ph-body"></div></div>
      <div class="ph-bar" data-ph="bar" title="Home — tap again to resume" role="button" aria-label="Home"></div></div></div>`;
    document.body.appendChild(o);this.el=o;this.ph=o.querySelector('.ph');
    o.addEventListener('click',e=>{if(e.target===o){this.close();return;}const b=e.target.closest('[data-ph]');if(!b)return;if(this.ph.classList.contains('jig')){this.ph.classList.remove('jig');return;}this.tap(b.dataset.ph,b);});
    // swipe between pages, swipe the home bar up, long-press to jiggle
    const pages=o.querySelector('.ph-pages');let sx=null,lp=null;
    pages.addEventListener('pointerdown',e=>{sx=e.clientX;const ic=e.target.closest('.ph-app');if(ic)lp=setTimeout(()=>{this.ph.classList.add('jig');},650);});
    addEventListener('pointerup',e=>{clearTimeout(lp);if(sx==null)return;const dx=e.clientX-sx;sx=null;if(Math.abs(dx)>46){this.setPage(dx<0?1:0);this.swiped=performance.now();}});
    pages.addEventListener('wheel',e=>{if(Math.abs(e.deltaX)>20||Math.abs(e.deltaY)>30)this.setPage((e.deltaX||e.deltaY)>0?1:0);},{passive:true});
    const bar=o.querySelector('.ph-bar');let by=null;bar.addEventListener('pointerdown',e=>{by=e.clientY;});addEventListener('pointerup',e=>{if(by==null)return;const dy=by-e.clientY;by=null;if(dy>30){this.swiped=performance.now();this.ph.classList.contains('app')||this.ph.classList.contains('cc')?this.home():this.close();}});
    addEventListener('keydown',e=>{if(!this.isOpen())return;if(e.key==='Escape'){e.stopImmediatePropagation();e.preventDefault();if(this.ph.classList.contains('cc'))this.ph.classList.remove('cc');else if(this.ph.classList.contains('app'))this.home();else this.close();}else if(e.key==='ArrowRight')this.setPage(1);else if(e.key==='ArrowLeft')this.setPage(0);},true);
    setInterval(()=>{if(this.isOpen())this.status();},1000);},
  setPage(n){this.page=n;const p=this.el.querySelector('.ph-pages');p.classList.toggle('p1',n===1);this.el.querySelectorAll('.ph-dots i').forEach((d,i)=>d.classList.toggle('on',i===n));},
  status(){safe('phStat',()=>{const ck=S.clock?S.clock():{hh:9.68};const hh=Math.floor(ck.hh||0),mm=Math.floor(((ck.hh||0)%1)*60);const t=String(hh).padStart(2,'0')+':'+String(mm).padStart(2,'0');$('#ph-time').textContent=t;$('#ph-clock').textContent=t;
    const kp=$$('#kpis .k');const find=re=>{const k=kp.find(x=>re.test(x.textContent));return k?k.querySelector('b').textContent:'';};$('#ph-day').textContent=(find(/Day/)?kp[0].querySelector('small').textContent:'Shift');
    let sum=0,n=0;D.PLANTS.slice(0,40).forEach(p=>{try{const o=S.oee(p.id);if(o&&o.O>0){sum+=o.O;n++;}}catch(e){}});const oee=n?sum/n*100:0;$('#ph-oee').textContent=n?oee.toFixed(0)+'%':'—';$('#ph-bat').style.width=Math.max(8,oee)+'%';
    const al=$$('#almSum .ap').map(a=>parseInt(a.textContent)||0);$('#ph-oee2').textContent=(al[0]||0)+' critical · '+(al[1]||0)+' warnings';const bd=$('#ph-bdg');if(bd){bd.hidden=!S.cat;bd.textContent='!';}
    $('#ph-wx').textContent=({clear:'☀ Clear',overcast:'☁ Overcast',rain:'🌧 Rain',snow:'❄ Snow'})[(POL()&&POL().weather())||'clear']+' · '+({auto:'clock',day:'day',dusk:'dusk',night:'night'})[S.lightMode||'auto'];});},
  show(){this.build();this.el.hidden=false;this.status();},
  hide(){if(this.el)this.el.hidden=true;},
  close(){this.hide();if(this.ph){this.ph.classList.remove('app','cc','jig');}this.tab='main';const m=$('#modal');if(m&&!m.hidden)return;if(S.paused)S.resume();},
  home(){this.ph.classList.remove('app','cc');this.tab='main';},
  tap(k,b){if(this.swiped&&performance.now()-this.swiped<250)return;
    if(k==='bar'){if(this.ph.classList.contains('app')||this.ph.classList.contains('cc'))this.home();else this.close();return;}
    if(k==='home'){this.home();return;}
    if(k==='cc'){if(this.ph.classList.contains('app'))return;this.cc();this.ph.classList.toggle('cc');return;}
    if(b&&b.classList.contains('ph-app')){const r=b.getBoundingClientRect(),s=this.ph.querySelector('.ph-scr').getBoundingClientRect();this.ph.style.setProperty('--ox',((r.left+r.width/2-s.left)/s.width*100).toFixed(1)+'%');this.ph.style.setProperty('--oy',((r.top+r.height/2-s.top)/s.height*100).toFixed(1)+'%');}
    const act={resume:()=>this.close(),camera:()=>{this.hide();A.viewList&&A.viewList();},overview:()=>{this.close();A.overview&&A.overview();},photo:()=>{this.close();POL()&&POL().photo(true);},tour:()=>{this.close();A.mode&&A.mode('tour');},
      learn:()=>{this.close();A.tab&&A.tab('learn');},make:()=>{this.close();A.tab&&A.tab('make');},inspect:()=>{this.close();A.tab&&A.tab('inspect');},help:()=>{this.hide();A.help&&A.help();}}[k];
    if(act){act();return;}S.pause(k);},
  /* called from drawPause with the content of the chosen section */
  open(tab,html){this.show();this.tab=tab;if(tab==='main'){this.home();return;}
    const a=APPS.find(x=>x[0]===tab);$('#ph-title').textContent=a?a[1]:'Paused';const body=$('#ph-body');const keep=this.ph.classList.contains('app')&&body.dataset.tab===tab?body.scrollTop:0;
    body.innerHTML=this.custom(tab)||html;body.dataset.tab=tab;body.scrollTop=keep;this.ph.classList.remove('cc');requestAnimationFrame(()=>this.ph.classList.add('app'));},
  refresh(){if(!this.isOpen())return;if(this.ph.classList.contains('cc'))this.cc();if(this.ph.classList.contains('app'))S.pause(this.tab);this.status();},
  li(ic,g,t,sub,right,attr){return `<button class="ph-li" ${attr||''}><i class="ic" style="--g:${g}">${ic}</i><span class="tx">${t}${sub?`<small>${sub}</small>`:''}</span>${right||'<span class="chev">›</span>'}</button>`;},
  sw(on){return `<span class="ph-sw${on?' on':''}"></span>`;},
  custom(tab){const wx=(POL()&&POL().weather())||'clear';
    if(tab==='settings'){const Q=[['potato','Potato','Half resolution, no shadows','4px','none'],['low','Low','Full resolution, no shadows','1.5px','none'],['high','High','Shadows, bloom, 4× anti-aliasing','.6px','4px 6px 0 #0005'],['ultra','Ultra','Sharper shadows, 8× anti-aliasing','0','5px 7px 3px #0006'],['extreme','Extreme','4K shadows and ambient occlusion','0','6px 8px 5px #0008'],['max','Maximum','8K shadows, supersampling','0','7px 9px 7px #000a']];
      return `<h4>Render quality</h4><div class="ph-qcards">${Q.map(q=>`<button class="ph-q${S.quality===q[0]?' on':''}" data-act="quality" data-v="${q[0]}"><i style="--bl:${q[3]};--sh:${q[4]}"></i><b>${q[1]}</b><small>${q[2]}</small></button>`).join('')}</div><p class="muted">Pick the highest level that stays smooth. The picture above each name shows roughly how sharp the image and shadows are.</p>
        <h4>Simulation speed</h4><div class="ph-seg">${[[1,'1×'],[5,'5×'],[20,'20×'],[60,'60×']].map(([v,n])=>`<button data-act="mpSpeed" data-v="${v}" class="${(S._spd||1)===v?'on':''}">${n}</button>`).join('')}</div>
        <h4>More</h4><div class="ph-list">${this.li('🌓','#3a3a3c','Display & accessibility','Theme, text size, contrast','', 'data-act="pause" data-v="look"')}${this.li('🌤','#0a84ff','Light, sky & weather','','', 'data-act="pause" data-v="light"')}</div>${S.kpSettings?S.kpSettings():''}`;}
    if(tab==='light')return `<h4>Lighting</h4><div class="ph-seg">${[['auto','Clock'],['day','Day'],['dusk','Dusk'],['night','Night']].map(([k,n])=>`<button data-act="mpLight" data-v="${k}" class="${(S.lightMode||'auto')===k?'on':''}">${n}</button>`).join('')}</div><p class="muted">Changes glide from one to the next. Clock follows the simulated time of day.</p>
      <h4>Weather</h4><div class="ph-seg">${[['clear','Clear'],['overcast','Cloud'],['rain','Rain'],['snow','Snow']].map(([k,n])=>`<button data-act="mpWx" data-v="${k}" class="${wx===k?'on':''}">${n}</button>`).join('')}</div>
      <h4>View</h4><div class="ph-list">${this.li('🏗','#ff9f0a','Cutaway roofs','Lift the roofs to see inside',this.sw(!!S.cutaway),'data-act="mpCut"')}${this.li('📺','#30d158','Mini view','Live picture of the selected machine',this.sw(POL()&&POL().pip()),'data-act="mpPip"')}${this.li('📷','#ffd60a','Photo mode','Hide menus, blur and save a picture','','data-act="mpPhoto"')}</div>`;
    if(tab==='look')return `<h4>Appearance</h4><div class="ph-list">${this.li('☀','#ffd60a','Light theme','Light panels over the 3D view',this.sw(!!UI.light),'data-act="mpTheme" data-v="light"')}${this.li('🔠','#0a84ff','Larger text','Bigger panels and buttons',this.sw(!!UI.big),'data-act="mpTheme" data-v="big"')}${this.li('◐','#636366','High contrast','Stronger borders and colours',this.sw(!!UI.hc),'data-act="mpTheme" data-v="hc"')}</div><p class="muted">These change the menus only. Status always uses a shape as well as a colour: ● inside limits, ◆ close to a limit, ▲▼ outside.</p>`;
    if(tab==='roads'){const R=(POL()&&POL().roads())||[];const names=[...new Set(R.map(r=>r.n))];const AR=(POL()&&POL().areas())||[];const st=POL()&&POL().stats();
      return `<p class="muted">${st?st.signs.toLocaleString()+' signs are posted across the site.':''} Every road is named, every plant has a numbered lot, and each area has a gateway sign.</p><h4>Areas (${AR.length})</h4><div class="ph-list">${AR.map((a,i)=>this.li('📍','#30d158',esc(a.n),'', '', `data-act="mpGoto" data-v="${Math.round(a.x)},${Math.round(a.z)}"`)).join('')}</div><h4>Streets and avenues (${names.length})</h4><div class="ph-list">${names.map(n=>{const r=R.find(x=>x.n===n);return this.li('🪧','#0b6b3a',esc(n),r.h?'runs east–west':'runs north–south','',`data-act="mpGoto" data-v="${Math.round(r.x)},${Math.round(r.z)}"`);}).join('')}</div>`;}
    if(tab==='more')return `<h4>More actions</h4><div class="row" style="flex-direction:column;align-items:stretch;gap:8px">${S.kpPauseMain?S.kpPauseMain():''}<button class="btn" data-act="overviewR">Back to campus overview</button></div>`;
    return '';},
  cc(){const wx=(POL()&&POL().weather())||'clear';this.el.querySelector('.ph-cc').innerHTML=`<div class="ph-cb w"><small>Simulation speed when you resume</small><div class="ph-rb">${[[1,'1×'],[5,'5×'],[20,'20×'],[60,'60×']].map(([v,n])=>`<button data-act="mpSpeed" data-v="${v}" class="${(S._spd||1)===v?'on':''}">${n}</button>`).join('')}</div></div>
    <div class="ph-cb w"><small>Lighting</small><div class="ph-rb">${[['auto','🕘'],['day','☀'],['dusk','🌇'],['night','🌙']].map(([k,n])=>`<button data-act="mpLight" data-v="${k}" class="${(S.lightMode||'auto')===k?'on':''}">${n}</button>`).join('')}</div></div>
    <div class="ph-cb w"><small>Weather</small><div class="ph-rb">${[['clear','☀'],['overcast','☁'],['rain','🌧'],['snow','❄']].map(([k,n])=>`<button data-act="mpWx" data-v="${k}" class="${wx===k?'on':''}">${n}</button>`).join('')}</div></div>
    <div class="ph-cb"><small>Roofs</small><div class="ph-rb"><button data-act="mpCut" class="${S.cutaway?'on':''}">Cutaway</button></div></div><div class="ph-cb"><small>Mini view</small><div class="ph-rb"><button data-act="mpPip" class="${POL()&&POL().pip()?'on':''}">Live</button></div></div>
    <div class="ph-cb w"><small>Quality</small><div class="ph-rb">${[['low','Low'],['high','High'],['ultra','Ultra']].map(([k,n])=>`<button data-act="quality" data-v="${k}" class="${S.quality===k?'on':''}">${n}</button>`).join('')}</div></div>`;}
};
window.MPPHONE={ok:true,open:(t,h)=>PH.open(t,h),hide:()=>PH.hide(),close:()=>PH.close(),isOpen:()=>PH.isOpen()};
A.mpSpeed=v=>{S._spd=+v;PH.refresh();};
A.mpLight=v=>{A.light?A.light(v):(S.lightMode=v);PH.refresh();};
A.mpCut=()=>{A.cutaway&&A.cutaway();PH.refresh();};
A.mpGoto=v=>{const [x,z]=String(v).split(',').map(Number);PH.close();safe('goto',()=>{const P=D.PLANTS.slice().sort((a,b)=>Math.hypot(a.pos[0]-x,a.pos[1]-z)-Math.hypot(b.pos[0]-x,b.pos[1]-z))[0];if(P&&S.view&&S.view.focusPlant)S.view.focusPlant(P.id);});};
/* quality buttons inside the phone should refresh it */
safe('wrapA',()=>{const q0=A.quality;if(q0)A.quality=(v,b)=>{q0(v,b);setTimeout(()=>PH.refresh(),60);};
  const m0=S.mclose;S.mclose=()=>{PH.hide();if(PH.ph)PH.ph.classList.remove('app','cc');m0();};
  const md0=S.modal;S.modal=(t,h,w)=>{PH.hide();md0(t,h,w);};});
/* build the nav extras once the 3D layer has registered */
const iv=setInterval(()=>{if($('#nav')&&(window.MPPOL||performance.now()>60000)){clearInterval(iv);safe('nav',navExtras);}},500);
})();
