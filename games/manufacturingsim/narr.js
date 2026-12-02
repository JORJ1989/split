/* Manufacturing Point — NARRATED MODE
   Reads catastrophe stories, lessons, Lessons Learned demos, Make Something and Inspect Something aloud with the browser's
   built-in speech (no internet AI). 🔊 button or N = narration on/off · Y / Shift+Y = next / previous voice.
   MP4 export: browsers cannot record speech synthesis directly, so when narration is on the exporter asks to share THIS TAB's audio
   and records that sound into the video. If you decline, the MP4 still has the on-screen captions. */
(function(){
'use strict';
const LS={get:(k,d)=>{try{const v=localStorage.getItem(k);return v==null?d:JSON.parse(v);}catch(e){return d;}},set:(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));}catch(e){}}};
const SS=window.speechSynthesis;
const N=window.KPN={on:LS.get('kp.narr',false),vname:LS.get('kp.nvoice',null),pending:0,last:'',paused:false,ok:!!SS&&typeof SpeechSynthesisUtterance!=='undefined'};
let voices=[];function loadV(){if(!SS)return;const all=SS.getVoices()||[];const en=all.filter(v=>/^en/i.test(v.lang));voices=en.length?en:all;}loadV();if(SS)SS.onvoiceschanged=loadV;
const toast=(t,k)=>{try{(window.SIM&&SIM.toast)?SIM.toast(t,k||'ok'):0;}catch(e){}const el=document.getElementById('kpn-toast');if(el){el.textContent=t;el.hidden=false;clearTimeout(el._t);el._t=setTimeout(()=>el.hidden=true,3500);}};
N.voice=()=>{if(!voices.length)loadV();return voices.find(v=>v.name===N.vname)||voices.find(v=>/^en-US/i.test(v.lang))||voices[0]||null;};
N.vlabel=()=>{const v=N.voice();return v?v.name.replace(/^(Microsoft|Google)\s+/,'')+' ('+v.lang+')':'default voice';};
function sync(){const b=document.getElementById('kpn-btn');if(b){b.textContent=N.on?'🔊':'🔇';b.title=(N.on?'Narration ON':'Narration OFF')+' — click or press N. Voice: '+N.vlabel()+' — press Y to change.';b.classList.toggle('on',N.on);}
 document.querySelectorAll('[data-kpn]').forEach(x=>{x.textContent=N.on?'🔊 Narration':'🔇 Narration';x.classList.toggle('pri',N.on);});}
N.sync=sync;
N.stop=()=>{N.pending=0;N.last='';try{SS&&SS.cancel();}catch(e){}};
N.busy=()=>N.on&&N.ok&&(N.pending>0);
N.pause=p=>{N.paused=!!p;try{if(!SS)return;p?SS.pause():SS.resume();}catch(e){}};
function chunks(t){t=String(t||'').replace(/[★✓✗•…→–—]/g,m=>m==='→'?', ':' ').replace(/\s+/g,' ').trim();if(!t)return[];const out=[];let cur='';t.split(/(?<=[.!?;:])\s+/).forEach(s=>{if((cur+' '+s).length>190&&cur){out.push(cur);cur=s;}else cur=cur?cur+' '+s:s;});if(cur)out.push(cur);return out;}
N.say=(text,flush)=>{if(!N.on||!N.ok)return;if(flush)N.stop();const v=N.voice();chunks(text).forEach(c=>{const u=new SpeechSynthesisUtterance(c);if(v)u.voice=v;u.rate=.98;u.pitch=1;N.pending++;let fin=false;const end=()=>{if(!fin){fin=true;N.pending=Math.max(0,N.pending-1);}};u.onend=end;u.onerror=end;try{SS.speak(u);}catch(e){end();}});if(N.paused)try{SS.pause();}catch(e){}};
// caption hook: say each new caption once
N.cap=txt=>{if(!N.on||!txt)return;const k=String(txt).slice(0,40);if(k===N.last)return;N.last=k;N.say(txt);};
N.reset=()=>{N.last='';};
N.toggle=()=>{if(!N.ok){toast('This browser has no speech synthesis','bad');return;}N.on=!N.on;LS.set('kp.narr',N.on);if(!N.on)N.stop();else{N.say('Narration on. Voice: '+N.vlabel().replace(/\(.*\)/,''),true);}sync();toast(N.on?'Narration on — voice '+N.vlabel()+' (Y changes voice)':'Narration off');document.dispatchEvent(new CustomEvent('kpn',{detail:'toggle'}));};
N.nextVoice=d=>{if(!voices.length)loadV();if(!voices.length){toast('No voices available','warn');return;}const i=Math.max(0,voices.findIndex(v=>v===N.voice()));const v=voices[(i+(d||1)+voices.length)%voices.length];N.vname=v.name;LS.set('kp.nvoice',v.name);sync();toast('Narration voice: '+N.vlabel());if(N.on)N.say('This is the voice '+v.name.replace(/^(Microsoft|Google)\s+/,'').replace(/\(.*\)/,'')+'.',true);};
// ---- audio capture for MP4 export (needs a user click; browser asks the user to share this tab's audio) ----
N.captureAudio=async()=>{if(!N.on)return null;if(!navigator.mediaDevices||!navigator.mediaDevices.getDisplayMedia){toast('This browser cannot record narration into the MP4 — captions only','warn');return null;}
 try{toast('Choose “This tab” and tick “Also share tab audio” so the narration goes into the video','warn');const s=await navigator.mediaDevices.getDisplayMedia({video:true,audio:true,preferCurrentTab:true,selfBrowserSurface:'include',systemAudio:'include'});const a=s.getAudioTracks();s.getVideoTracks().forEach(t=>t.stop());if(!a.length){toast('No tab audio was shared — the MP4 will have captions but no voice','warn');return null;}return {track:a[0],stop:()=>a.forEach(t=>t.stop())};}
 catch(e){toast('Narration not recorded (sharing declined) — the MP4 will have captions only','warn');return null;}};
N.attach=(stream,mus,nar)=>{const ts=[mus&&mus.track,nar&&nar.track].filter(Boolean);if(!ts.length)return()=>{};if(ts.length===1){stream.addTrack(ts[0]);return()=>{};}
 try{const ac=new (window.AudioContext||window.webkitAudioContext)();const d=ac.createMediaStreamDestination();ts.forEach(t=>ac.createMediaStreamSource(new MediaStream([t])).connect(d));stream.addTrack(d.stream.getAudioTracks()[0]);return()=>{try{ac.close();}catch(e){}};}catch(e){stream.addTrack(ts[0]);return()=>{};}};
// ---- UI: speaker button + keys ----
const css=document.createElement('style');css.textContent=`#kpn-btn{position:fixed;right:12px;bottom:84px;z-index:700;width:46px;height:46px;border-radius:50%;border:2px solid #2b3744;background:#141b22f2;color:#e7ecef;font-size:22px;cursor:pointer;display:flex;align-items:center;justify-content:center;padding:0}#kpn-btn.on{border-color:#ffcf1f;background:#2a2410}#kpn-btn:hover{border-color:#ffcf1f}body.hideUI #kpn-btn{display:none}
#kpn-toast{position:fixed;right:68px;bottom:92px;z-index:700;max-width:min(380px,80vw);background:#0f1418f2;border:1px solid #ffcf1f;border-radius:8px;padding:6px 10px;color:#e7ecef;font:13px Barlow,sans-serif}#kpn-toast[hidden]{display:none}
@media (max-width:700px){#kpn-btn{bottom:130px;width:40px;height:40px;font-size:18px}}`;document.head.appendChild(css);
const b=document.createElement('button');b.id='kpn-btn';b.setAttribute('aria-label','Narration');b.textContent=N.on?'🔊':'🔇';b.onclick=()=>N.toggle();b.oncontextmenu=e=>{e.preventDefault();N.nextVoice(1);};document.body.appendChild(b);
const tt=document.createElement('div');tt.id='kpn-toast';tt.hidden=true;document.body.appendChild(tt);
setInterval(()=>{const st=document.getElementById('kp-start');b.style.display=(st&&!st.hidden)?'none':'';},500);
document.addEventListener('click',e=>{const x=e.target.closest&&e.target.closest('[data-kpn]');if(!x)return;e.preventDefault();e.stopPropagation();if(x.dataset.kpn==='voice')N.nextVoice(1);else N.toggle();},true);
addEventListener('keydown',e=>{if(/INPUT|SELECT|TEXTAREA/.test((document.activeElement||{}).tagName||''))return;if(e.ctrlKey||e.metaKey||e.altKey)return;const k=e.key.toLowerCase();if(k==='n'){N.toggle();}else if(k==='y'){N.nextVoice(e.shiftKey?-1:1);}},true);
addEventListener('pagehide',()=>N.stop());
// ---- Make Something / Inspect Something and in-sim catastrophes ----
function wire(){const S=window.SIM;if(!S||!S.makeGo)return setTimeout(wire,300);
 const mg=S.makeGo;S.makeGo=function(i){const r=mg.apply(this,arguments);try{const m=S.make;if(m&&N.on){const p=m.ph[m.i]||{};const st=p.where&&S.st&&S.st[p.where]?'At '+S.st[p.where].def.n+'. ':'';N.stop();N.say((m.i===0?(m.inspect?'Inspect Something. ':'Make Something. ')+m.qty+' of '+m.sku.name+'. ':'')+'Step '+(m.i+1)+' of '+m.ph.length+'. '+(p.title||'')+'. '+st+(p.txt||'')+(p.checks?' Checks: '+p.checks.slice(0,3).join('; ')+'.':'')+(p.result?(p.result.ok===false?' Result, failed: ':' Result: ')+p.result.txt+'.':''));}}catch(e){}return r;};
 const mst=S.makeStart;if(mst)S.makeStart=function(){const r=mst.apply(this,arguments);try{if(S.make&&N.on&&!N._insp){N.stop();S.makeGo(0);}}catch(e){}return r;};
 const mist=S.inspectStart;if(mist)S.inspectStart=function(){N._insp=true;let r;try{r=mist.apply(this,arguments);}finally{N._insp=false;}try{if(S.make&&N.on){N.stop();S.makeGo(0);}}catch(e){}return r;};
const ms=S.makeStop;S.makeStop=function(){N.stop();return ms.apply(this,arguments);};
 const vh=S.vhook;S.vhook=function(vdt){if(S.make&&S.make.auto&&N.busy())return;return vh?vh.apply(this,arguments):undefined;};
 const cs=S.catStart;if(cs)S.catStart=function(id){const r=cs.apply(this,arguments);try{const c=S.cat;if(c&&N.on)N.say('Catastrophe. '+c.name+'. '+c.desc+' '+c.sites.length+' site'+(c.sites.length===1?'':'s')+' affected, damage about '+Math.round(c.damage).toLocaleString()+' dollars. '+(c.std||''),true);}catch(e){}return r;};
 const ce=S.catEnd;if(ce)S.catEnd=function(silent){const c=S.cat;const r=ce.apply(this,arguments);try{if(c&&!silent&&N.on)N.say('Recovery complete. '+c.name+'. All sites restarted after inspection.');}catch(e){}return r;};
 }
wire();
sync();
})();
