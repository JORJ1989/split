// Kestrel Point — Career campaign: start with one plant, master it, unlock the next, learn each industry.
(function(){'use strict';
const S=window.SIM,KPC=window.KPC,D=window.SIMDATA,L=window.KPL||{Q:[],S:[],CP:[],CW:[]};if(!S||!KPC||!D)return;
const A=S.A,$=q=>document.querySelector(q);
const esc=t=>String(t==null?'':t).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const CK='kp.career.v1';
const load=()=>{try{return JSON.parse(localStorage.getItem(CK)||'null');}catch(e){return null;}};
const save=()=>{try{localStorage.setItem(CK,JSON.stringify(C));}catch(e){}};
const def=id=>D.PLANTS.find(p=>p.id===id);
const toast=(m,k)=>S.toast&&S.toast(m,k);
let C=load();

// ---------- the path: chapters follow the company's divisions, starting with valves ----------
const divs=D.COMPANY.divs.map(d=>({id:d[0],name:d[1],plants:d[3].filter(id=>def(id))})).filter(d=>d.plants.length);
const order=['mfg','qual','log','adv','bm','og','water','power','corp'];
divs.sort((a,b)=>(order.indexOf(a.id)+1||99)-(order.indexOf(b.id)+1||99));
const PATH=[];divs.forEach(d=>d.plants.forEach(id=>{if(!PATH.includes(id))PATH.push(id);}));
D.PLANTS.forEach(p=>{if(!PATH.includes(p.id)&&p.stations&&p.stations.length&&p.bld!=='village')PATH.push(p.id);});
const START='valve';if(PATH.includes(START)){PATH.splice(PATH.indexOf(START),1);PATH.unshift(START);}
const divOf=id=>{const d=divs.find(d=>d.plants.includes(id));return d?d.name:'Campus services';};
const RANKS=[[0,'Trainee'],[1,'Operator'],[3,'Technician'],[6,'Shift supervisor'],[10,'Area manager'],[16,'Plant manager'],[24,'Operations director'],[34,'Site director'],[PATH.length,'Chief operating officer']];
const rank=n=>RANKS.filter(r=>n>=r[0]).pop()[1];

// ---------- objectives ----------
const hasCat=pid=>!!(S.catalog&&S.catalog[pid]&&S.catalog[pid].length);
function objs(pid){const o=[['brief','Read the industry briefing'],['tour','Take the floor tour (visit 3 stations)']];if(hasCat(pid)){o.push(['make','Make Something! from this plant (play the run to its last step)']);o.push(['inspect','Inspect Something! from this plant (play to its last step)']);}o.push(['quiz','Pass the industry quiz (3 of 4)']);return o;}
const st=pid=>{C.done=C.done||{};return C.done[pid]=C.done[pid]||{};};
const mastered=pid=>!!st(pid).mastered;
const nMastered=()=>C?C.unlocked.filter(mastered).length:0;
function check(pid){const d=st(pid);if(d.mastered)return;if(objs(pid).every(([k])=>d[k])){d.mastered=true;C.xp=(C.xp||0)+100;save();celebrate(pid);}}
function mark(pid,k,msg){if(!C||!KPC.career||!C.unlocked.includes(pid))return;const d=st(pid);if(d[k])return;d[k]=true;C.xp=(C.xp||0)+20;save();toast('✓ '+msg+' (+20 XP)','ok');refresh();check(pid);}
const refresh=()=>{S.dirtyPanel=true;if(S.tab==='kpcareer'&&S.render)S.render();};

// ---------- generated industry briefing ----------
function briefing(pid){const p=def(pid);if(!p)return '';const sts=(p.stations||[]).map(s=>S.st[s.id]?S.st[s.id].def:s).filter(Boolean);
 const stds=[...new Set(sts.flatMap(s=>s.std||[]))].slice(0,10),ppe=[...new Set(sts.flatMap(s=>s.ppe||[]))];
 const les=L.Q.map((l,i)=>['q',i,l]).concat(L.S.map((l,i)=>['s',i,l])).filter(x=>S.st[x[2].st]&&S.st[x[2].st].plant===pid);
 const cases=L.CP.map((c,i)=>['CP',i,c]).filter(x=>x[2].p===pid).slice(0,4);
 return `<div class="kpc-brief"><h3>${esc(p.code)} · ${esc(p.name)}</h3><p class="muted">${esc(divOf(pid))}</p>
 <p><b>What it makes:</b> ${esc(p.products||'Services for the rest of the campus')}</p>
 ${p.industries&&p.industries.length?`<p><b>Who it serves:</b> ${esc(p.industries.join(', '))}</p>`:''}
 <p><b>How it works — the process, station by station:</b></p><ol class="kpc-steps">${sts.map((s,i)=>`<li><b>${esc((p.stations[i]||{}).id||'')} ${esc(s.n)}</b>${s.d?` — <span class="muted">${esc(s.d)}</span>`:''}</li>`).join('')}</ol>
 ${stds.length?`<p><b>Key standards:</b> ${esc(stds.join(' · '))}</p>`:''}${ppe.length?`<p><b>PPE on this site:</b> ${esc(ppe.join(', '))}</p>`:''}
 ${les.length?`<p><b>Recommended lessons:</b></p><div class="kpc-chips">${les.slice(0,8).map(x=>`<button class="btn" data-act="kpLesson" data-v="${x[0]}:${x[1]}">${x[0]==='q'?'📏':'🦺'} ${esc(x[2].t)}</button>`).join('')}</div>`:''}
 ${cases.length?`<p><b>Real-world cases for this industry:</b></p><div class="kpc-chips">${cases.map(x=>`<button class="btn" data-act="kpCase" data-v="CP:${x[1]}">🚨 ${esc(x[2].t)}</button>`).join('')}</div>`:''}
 ${st(pid).brief?'<p class="ok">✓ Briefing read</p>':`<button class="btn pri" data-act="kpcRead">✓ I've read the briefing</button>`}</div>`;}

// ---------- quiz generated from plant data ----------
function rng(seed){let s=seed%2147483647||7;return ()=>(s=s*16807%2147483647)/2147483647;}
function hash(t){let h=7;for(const c of t)h=(h*31+c.charCodeAt(0))>>>0;return h;}
function shuffle(a,r){a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
function quiz(pid){const p=def(pid),r=rng(hash(pid)+(C.quizSeed||0)),others=shuffle(D.PLANTS.filter(x=>x.id!==pid&&x.stations&&x.stations.length),r);const Qs=[];
 const firstProd=x=>String(x.products||'').split(/[,;]/)[0].trim();
 if(firstProd(p))Qs.push({q:`What does ${p.short||p.name} make?`,a:firstProd(p),o:others.map(firstProd).filter(Boolean).filter((v,i,s)=>v!==firstProd(p)&&s.indexOf(v)===i).slice(0,3)});
 const sts=p.stations||[];const sA=sts[Math.floor(r()*sts.length)];if(sA){const nm=S.st[sA.id]?S.st[sA.id].def.n:sA.n;Qs.push({q:`Which of these stations is part of ${p.code} ${p.short}?`,a:nm,o:others.slice(0,3).map(x=>{const s=x.stations[Math.floor(r()*x.stations.length)];return S.st[s.id]?S.st[s.id].def.n:s.n;})});}
 const withStd=sts.map(s=>S.st[s.id]&&S.st[s.id].def).filter(d=>d&&d.std&&d.std.length);if(withStd.length){const d=withStd[Math.floor(r()*withStd.length)];const mine=new Set(sts.flatMap(s=>(S.st[s.id]&&S.st[s.id].def.std)||[]));
  const pool=[...new Set(others.flatMap(x=>x.stations.flatMap(s=>(S.st[s.id]&&S.st[s.id].def.std)||[])))].filter(x=>!mine.has(x));Qs.push({q:`Which standard is used at “${d.n}”?`,a:d.std[0],o:shuffle(pool,r).slice(0,3)});}
 if(p.industries&&p.industries.length){const mine=new Set(p.industries);const pool=[...new Set(others.flatMap(x=>x.industries||[]))].filter(x=>!mine.has(x));if(pool.length>=3)Qs.push({q:`Which customer industry does ${p.short||p.name} serve?`,a:p.industries[0],o:shuffle(pool,r).slice(0,3)});}
 if(Qs.length<4&&sts.length>1){const a=sts[0],b=sts[sts.length-1];const na=S.st[a.id]?S.st[a.id].def.n:a.n;Qs.push({q:`Which step comes first in the ${p.short} process?`,a:na,o:sts.slice(1,4).map(s=>S.st[s.id]?S.st[s.id].def.n:s.n)});}
 if(Qs.length<4){const ppe=[...new Set(sts.flatMap(s=>(S.st[s.id]&&S.st[s.id].def.ppe)||[]))];Qs.push({q:`Is PPE (personal protective equipment) required on the ${p.short} floor?`,a:ppe.length?'Yes — '+ppe.slice(0,3).join(', '):'Only in marked areas',o:['No, never','Only for visitors','Only at night']});}
 return Qs.slice(0,4).map((x,i)=>({q:x.q,a:x.a,opts:shuffle([x.a].concat(x.o.filter(o=>o&&o!==x.a).slice(0,3)),rng(hash(pid)+i*13+(C.quizSeed||0)))}));}
function quizHTML(pid){if(st(pid).quiz)return '<p class="ok">✓ Quiz passed</p>';const Q=quiz(pid);return `<div class="kpc-quiz">${Q.map((x,i)=>`<fieldset><legend>${i+1}. ${esc(x.q)}</legend>${x.opts.map((o,j)=>`<label><input type="radio" name="kpq${i}" value="${j}"> ${esc(o)}</label>`).join('')}</fieldset>`).join('')}<button class="btn pri" data-act="kpcQuiz">Submit answers</button></div>`;}
A.kpcQuiz=()=>{const pid=C.cur,Q=quiz(pid);let ok=0;Q.forEach((x,i)=>{const c=document.querySelector(`input[name=kpq${i}]:checked`);if(c&&x.opts[+c.value]===x.a)ok++;});
 if(ok>=Math.min(3,Q.length)){mark(pid,'quiz',`Quiz passed ${ok}/${Q.length}`);}else{C.quizSeed=(C.quizSeed||0)+1;save();toast(`${ok}/${Q.length} — re-read the briefing and try the new questions`,'warn');refresh();}};
A.kpcRead=()=>mark(C.cur,'brief','Briefing read');

// ---------- the Career tab ----------
function careerHTML(){if(!C)return '<p>No career in progress.</p>';const pid=C.cur,p=def(pid),d=st(pid),n=nMastered();const next=PATH.find(id=>!C.unlocked.includes(id));
 const obj=objs(pid).map(([k,t])=>`<li class="${d[k]?'ok':''}">${d[k]?'✅':'⬜'} ${esc(t)}${!d[k]&&k==='tour'?` <button class="lnk" data-act="kpcTour">Start tour</button>`:''}${!d[k]&&k==='make'?` <button class="lnk" data-act="kpcGo" data-v="make">Go</button>`:''}${!d[k]&&k==='inspect'?` <button class="lnk" data-act="kpcGo" data-v="inspect">Go</button>`:''}</li>`).join('');
 const chapters=divs.map(dv=>{const ids=dv.plants.filter(id=>PATH.includes(id));return `<div class="kpc-ch"><b>${esc(dv.name)}</b><div>${ids.map(id=>{const q=def(id),u=C.unlocked.includes(id),m=mastered(id);return `<button class="kpc-pl ${m?'m':u?'u':'l'}" ${u?`data-act="kpcSel" data-v="${id}"`:'disabled'} title="${esc(q.name)}">${m?'★':u?'●':'🔒'} ${esc(q.code)}</button>`;}).join('')}</div></div>`;}).join('');
 return `<h2>🎓 Career — ${esc(C.name||'Kestrel Point')}</h2>
 <div class="kpc-top"><div><small class="muted">Rank</small><b>${esc(rank(n))}</b></div><div><small class="muted">Plants mastered</small><b>${n} / ${PATH.length}</b></div><div><small class="muted">XP</small><b>${C.xp||0}</b></div><div><small class="muted">Campus</small><b>${C.unlocked.length} plant${C.unlocked.length>1?'s':''}</b></div></div>
 <div class="kpc-bar"><i style="width:${Math.round(n/PATH.length*100)}%"></i></div>
 <h3>Current assignment: ${esc(p.code)} ${esc(p.short||p.name)}</h3><ul class="kpc-obj">${obj}</ul>
 ${d.mastered?(next?`<div class="kpc-next"><b>★ ${esc(p.short)} mastered.</b> Next plant: <b>${esc(def(next).code)} ${esc(def(next).name)}</b> — ${esc(divOf(next))}.<br><button class="btn pri" data-act="kpcExpand">🏗 Expand the campus with ${esc(def(next).short)}</button> <small class="muted">The campus is rebuilt with the new plant (takes a few seconds).</small></div>`:'<div class="kpc-next"><b>🏆 Every plant mastered — you run the whole campus.</b></div>'):''}
 <details ${d.brief?'':'open'}><summary><b>📘 Industry briefing</b></summary>${briefing(pid)}</details>
 <details ${d.brief&&!d.quiz?'open':''}><summary><b>📝 Industry quiz</b></summary>${quizHTML(pid)}</details>
 <h3>Your path</h3><p class="muted">Each chapter is a division of the company. Master a plant to unlock the next one. ★ mastered · ● on your campus · 🔒 locked. Tap a plant on your campus to revisit it.</p>${chapters}
 <p style="margin-top:10px"><button class="btn" data-act="kpcReset">Restart career</button></p>`;}
S.panelExt=S.panelExt||{};S.panelExt.kpcareer=careerHTML;
const prevHook=S.tabsHook;S.tabsHook=G=>{const r=prevHook?prevHook(G):G;if(KPC.career&&r[0]&&r[0][1]&&!r[0][1].find(x=>x[0]==='kpcareer'))r[0][1].unshift(['kpcareer','🎓 Career']);return r;};
A.kpcSel=v=>{if(!C.unlocked.includes(v))return;C.cur=v;save();if(S.view&&S.view.focusPlant)S.view.focusPlant(v);refresh();};
A.kpcGo=v=>{S.makePid=C.cur;if(A.tab)A.tab(v);if(S.view&&S.view.focusPlant)S.view.focusPlant(C.cur);};
A.kpcTour=()=>{const Ls=S.kpStops?S.kpStops():[];const i=Ls.findIndex(id=>S.st[id]&&S.st[id].plant===C.cur);S.guideStart&&S.guideStart(Math.max(0,i));};
A.kpcExpand=()=>{const next=PATH.find(id=>!C.unlocked.includes(id));if(!next)return;C.unlocked.push(next);C.cur=next;save();try{sessionStorage.setItem('kp.autocareer','1');}catch(e){}toast('Building '+def(next).short+'…','ok');setTimeout(()=>location.reload(),300);};
A.kpcReset=()=>{if(!confirm('Restart your career from the first plant? Progress will be lost.'))return;localStorage.removeItem(CK);try{sessionStorage.removeItem('kp.autocareer');}catch(e){}location.reload();};

function celebrate(pid){const next=PATH.find(id=>!C.unlocked.includes(id));const n=nMastered();
 S.modal&&S.modal('★ Plant mastered',`<div style="text-align:center"><div style="font-size:64px">🏆</div><h2>${esc(def(pid).name)}</h2><p>You learned how ${esc(def(pid).short)} works, made and inspected its products and passed the quiz.</p><p>Rank: <b>${esc(rank(n))}</b> · ${n} of ${PATH.length} plants mastered</p>${next?`<p>Next: <b>${esc(def(next).code)} ${esc(def(next).name)}</b><br><span class="muted">${esc(divOf(next))}</span></p><button class="btn pri" data-act="kpcExpand">🏗 Expand the campus</button> <button class="btn" data-act="mclose">Later</button>`:'<p><b>You have mastered the whole campus.</b></p>'}</div>`);refresh();}

// track tour + runs
const prevShow=S.kpGuideShow;S.kpGuideShow=(id,...a)=>{prevShow&&prevShow(id,...a);if(!KPC.career||!C||!id||!S.st[id])return;const pid=S.st[id].plant;const d=st(pid);d.seen=d.seen||[];if(!d.seen.includes(id)){d.seen.push(id);save();}if(d.seen.length>=Math.min(3,(def(pid).stations||[]).length))mark(pid,'tour','Floor tour of '+def(pid).short);};
setInterval(()=>{if(!KPC.career||!C)return;const m=S.make;if(!m||!m.sku||!m.ph)return;if(m.i>=m.ph.length-1)mark(m.sku.pid,m.inspect?'inspect':'make',(m.inspect?'Inspect Something':'Make Something')+' — '+(def(m.sku.pid)||{}).short);},1000);

// ---------- start menu entry ----------
const css=document.createElement('style');css.textContent=`.kpc-top{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin:6px 0}.kpc-top div{background:#141b22;border:1px solid #26303a;border-radius:8px;padding:6px 8px}.kpc-top b{display:block;font-size:17px}
.kpc-bar{height:8px;background:#26303a;border-radius:4px;overflow:hidden;margin-bottom:8px}.kpc-bar i{display:block;height:100%;background:linear-gradient(90deg,#2fbf71,#ffcf1f)}
.kpc-obj{list-style:none;padding:0;margin:4px 0 10px}.kpc-obj li{padding:5px 0;border-bottom:1px solid #1f272e}.kpc-obj li.ok{color:#8fe0b0}
.kpc-next{background:#183a28;border:1px solid #2fbf71;border-radius:8px;padding:10px;margin:8px 0}.kpc-ch{margin:6px 0}.kpc-ch>div{display:flex;flex-wrap:wrap;gap:4px;margin-top:3px}
.kpc-pl{font:600 12px Barlow,sans-serif;border-radius:6px;padding:4px 7px;border:1px solid #26303a;background:#141b22;color:#8e9aa3;min-height:32px}.kpc-pl.u{color:#e7ecef;border-color:#3d8bfd;cursor:pointer}.kpc-pl.m{color:#111;background:#ffcf1f;border-color:#ffcf1f;cursor:pointer}
.kpc-steps{padding-left:22px;max-height:260px;overflow:auto}.kpc-steps li{margin:3px 0}.kpc-chips{display:flex;flex-wrap:wrap;gap:4px}.kpc-chips .btn{font-size:13px}.kpc-quiz fieldset{border:1px solid #26303a;border-radius:8px;margin:6px 0;padding:6px 10px}.kpc-quiz label{display:block;padding:4px 0;min-height:30px}
details{margin:8px 0}details summary{cursor:pointer;padding:6px 0}.ok{color:#2fbf71}`;document.head.appendChild(css);
const opts=$('#kp-menu .opts');if(opts){const b=document.createElement('button');b.className='opt';b.id='kp-career';b.innerHTML='<b>🎓 Career campaign</b><span>Start with one plant. Learn its industry, make and inspect its products and pass the quiz to unlock the next plant — grow from one valve plant to the whole campus.</span><span id="kp-careerx" style="color:#ffcf1f"></span>';opts.insertBefore(b,opts.children[1]||null);
 const upd=()=>{const c=load();$('#kp-careerx').textContent=c?`Continue: ${c.unlocked.length} plants · rank ${rank(c.unlocked.filter(id=>c.done&&c.done[id]&&c.done[id].mastered).length)}`:'';};upd();$('#kp-go')&&$('#kp-go').addEventListener('click',upd);
 b.onclick=()=>startCareer();}
function startCareer(){C=load()||{name:'Kestrel Point',unlocked:[START],cur:START,done:{},xp:0};C.unlocked=C.unlocked.filter(def);if(!C.unlocked.length)C.unlocked=[START];if(!C.unlocked.includes(C.cur))C.cur=C.unlocked[C.unlocked.length-1];save();
 KPC.career=true;document.body.classList.add('kp-career');const sel=[C.cur].concat(C.unlocked.filter(x=>x!==C.cur));KPC.startCampaign(sel,(C.name||'Kestrel Point')+' — Career');
 const t=setInterval(()=>{if(S.view&&S.view.focusPlant&&S.st&&Object.keys(S.st).length){clearInterval(t);setTimeout(()=>{S.tab='kpcareer';A.tab?A.tab('kpcareer'):refresh();S.view.focusPlant(C.cur);toast(`Assignment: ${def(C.cur).code} ${def(C.cur).short} — open 🎓 Career for your objectives`,'ok');},900);}},400);}
KPC.startCareer=startCareer;
try{if(sessionStorage.getItem('kp.autocareer')==='1'){sessionStorage.removeItem('kp.autocareer');$('#kp-start')&&($('#kp-start').hidden=true);startCareer();}}catch(e){}
})();
