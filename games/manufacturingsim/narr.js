/* Manufacturing Point — NARRATED MODE
   VOICE ENGINES (press T to switch, Y / Shift+Y to change voice inside the engine):
     browser = your browser's built-in speech (instant, no download)
     kokoro  = Kokoro-82M neural voice running in your browser (kokoro-js from jsDelivr; WebGPU or WASM; model downloads from Hugging Face on first use, tens of MB, then cached)
     piper   = Piper neural voices running in your browser (@mintplex-labs/piper-tts-web from jsDelivr; voice file downloads on first use)
     server  = any OpenAI-compatible /v1/audio/speech server you run (e.g. kokoro-web / Kokoro-FastAPI); URL is asked once and saved
   Neural engines play through WebAudio, so the MP4 exporter records them directly (no tab-audio sharing prompt).
   If a neural engine fails to load, narration falls back to the browser voice and says so.
   Reads catastrophe stories, lessons, Lessons Learned demos, Make Something and Inspect Something aloud with the browser's
   built-in speech (no internet AI). 🔊 button or N = narration on/off · Y / Shift+Y = next / previous voice.
   MP4 export: browsers cannot record speech synthesis directly, so when narration is on the exporter asks to share THIS TAB's audio
   and records that sound into the video. If you decline, the MP4 still has the on-screen captions. */
(function(){
'use strict';
const LS={get:(k,d)=>{try{const v=localStorage.getItem(k);return v==null?d:JSON.parse(v);}catch(e){return d;}},set:(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));}catch(e){}}};
const SS=window.speechSynthesis;
const N=window.KPN={on:LS.get('kp.narr',false),vname:LS.get('kp.nvoice',null),pending:0,last:'',paused:false,ok:!!SS&&typeof SpeechSynthesisUtterance!=='undefined',engine:LS.get('kp.neng','browser')};
const ENG=['browser','kokoro','headtts','kitten','piper','server'];
const ENAME={browser:'Browser voices',kokoro:'Kokoro (neural)',piper:'Piper (neural)',headtts:'HeadTTS (Kokoro + word timing)',kitten:'Kitten TTS (WebGPU)',server:'Server (OpenAI-compatible)'};
const NV={kokoro:['af_heart','af_bella','am_michael','bf_emma','bm_george'],
 piper:['en_US-hfc_female-medium','en_US-hfc_male-medium','en_US-lessac-medium','en_US-ryan-medium','en_GB-alan-medium'],
 headtts:['af_bella','am_fenrir','af_heart','am_michael','bf_emma','bm_george'],
 kitten:['default'],
 get server(){return srvVoices();}};
// server presets: any OpenAI-style /v1/audio/speech endpoint
const PRESETS={kokoro:{n:'Kokoro-FastAPI / kokoro-web (local)',url:'http://localhost:8880/v1/audio/speech',model:'kokoro',voices:['af_heart','af_bella','am_michael','bf_emma','bm_george']},
 openai:{n:'OpenAI (needs API key)',url:'https://api.openai.com/v1/audio/speech',model:'tts-1',voices:['alloy','echo','fable','onyx','nova','shimmer']},
 custom:{n:'Custom endpoint (Chatterbox etc.)',url:'http://localhost:4123/v1/audio/speech',model:'tts-1',voices:[]}};
const srvPreset=()=>PRESETS[LS.get('kp.npreset','kokoro')]||PRESETS.kokoro;
const srvCfg=()=>{const p=srvPreset();return {url:LS.get('kp.nserver',null)||p.url,key:LS.get('kp.nkey',''),model:LS.get('kp.nmodel',null)||p.model,cvoice:LS.get('kp.ncvoice','')};};
function srvVoices(){const p=srvPreset(),c=LS.get('kp.ncvoice','');return p.voices.length?p.voices.concat(c&&p.voices.indexOf(c)<0?[c]:[]):[c||'default'];}
const NVLAB={default:'Default',alloy:'Alloy',echo:'Echo',fable:'Fable',onyx:'Onyx',nova:'Nova',shimmer:'Shimmer',am_fenrir:'Fenrir (US m)',af_heart:'Heart (US f)',af_bella:'Bella (US f)',am_michael:'Michael (US m)',bf_emma:'Emma (UK f)',bm_george:'George (UK m)'};
if(ENG.indexOf(N.engine)<0)N.engine='browser';
const neural=()=>N.engine!=='browser';
N.canSpeak=()=>neural()||N.ok;
const nvoice=e=>{const v=LS.get('kp.nv.'+e,null);return NV[e].indexOf(v)>=0?v:NV[e][0];};
let voices=[];function loadV(){if(!SS)return;const all=SS.getVoices()||[];const en=all.filter(v=>/^en/i.test(v.lang));voices=en.length?en:all;}loadV();if(SS)SS.onvoiceschanged=loadV;
const toast=(t,k)=>{try{(window.SIM&&SIM.toast)?SIM.toast(t,k||'ok'):0;}catch(e){}const el=document.getElementById('kpn-toast');if(el){el.textContent=t;el.hidden=false;clearTimeout(el._t);el._t=setTimeout(()=>el.hidden=true,3500);}};
N.voice=()=>{if(!voices.length)loadV();return voices.find(v=>v.name===N.vname)||voices.find(v=>/^en-US/i.test(v.lang))||voices[0]||null;};
N.vlabel=()=>{if(neural()){const v=nvoice(N.engine);return ENAME[N.engine]+' — '+(NVLAB[v]||v);}const v=N.voice();return v?v.name.replace(/^(Microsoft|Google)\s+/,'')+' ('+v.lang+')':'default voice';};
function sync(){const b=document.getElementById('kpn-btn');if(b){b.textContent=N.on?'🔊':'🔇';b.title=(N.on?'Narration ON':'Narration OFF')+' — click or press N. Voice: '+N.vlabel()+' — Y changes voice, T changes engine ('+ENG.map(e=>ENAME[e]).join(' / ')+').';b.classList.toggle('on',N.on);}
 document.querySelectorAll('[data-kpn]').forEach(x=>{x.textContent=N.on?'🔊 Narration':'🔇 Narration';x.classList.toggle('pri',N.on);});}
N.sync=sync;

// ---- neural engines: synthesise -> AudioBuffer -> WebAudio (also feeds a MediaStream for MP4 export) ----
const A={ctx:null,dest:null,gen:0,Q:[],cur:null,running:-1,kokoro:null,piper:null,failed:{}};
function actx(){if(!A.ctx){const C=window.AudioContext||window.webkitAudioContext;A.ctx=new C();A.dest=A.ctx.createMediaStreamDestination();}if(A.ctx.state==='suspended'&&!N.paused)A.ctx.resume();return A.ctx;}
const dec=async blob=>{const ab=await blob.arrayBuffer();return await new Promise((res,rej)=>actx().decodeAudioData(ab,res,rej));};
async function loadKokoro(){if(A.kokoro)return A.kokoro;A.kokoro=(async()=>{toast('Loading Kokoro voice — first time downloads tens of MB…','warn');const m=await import('https://cdn.jsdelivr.net/npm/kokoro-js@1.2.0/+esm');const gpu=!!navigator.gpu;
  try{return await m.KokoroTTS.from_pretrained('onnx-community/Kokoro-82M-v1.0-ONNX',{dtype:gpu?'fp32':'q8',device:gpu?'webgpu':'wasm'});}
  catch(e){if(!gpu)throw e;return await m.KokoroTTS.from_pretrained('onnx-community/Kokoro-82M-v1.0-ONNX',{dtype:'q8',device:'wasm'});}})();A.kokoro.then(()=>toast('Kokoro ready'),()=>{A.kokoro=null;});return A.kokoro;}
async function loadPiper(){if(A.piper)return A.piper;A.piper=(async()=>{toast('Loading Piper voice — first time downloads the voice file…','warn');return await import('https://cdn.jsdelivr.net/npm/@mintplex-labs/piper-tts-web/+esm');})();A.piper.catch(()=>{A.piper=null;});return A.piper;}
async function loadKitten(){if(A.kitten)return A.kitten;A.kitten=(async()=>{if(!navigator.gpu)throw new Error('Kitten TTS needs WebGPU');toast('Loading Kitten TTS — first time downloads the model…','warn');return await import('https://cdn.jsdelivr.net/npm/kitten-tts-webgpu@0.1.1/+esm');})();A.kitten.catch(()=>{A.kitten=null;});return A.kitten;}
const HV='https://cdn.jsdelivr.net/npm/@met4citizen/headtts@1.3';
async function loadHead(){if(A.head)return A.head;A.head=(async()=>{toast('Loading HeadTTS (Kokoro) — first time downloads the model…','warn');const m=await import(HV+'/+esm');const c=actx();
 const h=new m.HeadTTS({endpoints:['webgpu','wasm'],audioCtx:c,workerModule:HV+'/modules/worker-tts.mjs',dictionaryURL:HV+'/dictionaries/',languages:['en-us'],voices:['af_bella','am_fenrir']});await h.connect();h._v=null;return h;})();A.head.then(()=>toast('HeadTTS ready'),()=>{A.head=null;});return A.head;}
async function synth(text,eng){const v=nvoice(eng);
 if(eng==='kokoro'){const t=await loadKokoro();const a=await t.generate(text,{voice:v});return await dec(a.toBlob());}
 if(eng==='piper'){const p=await loadPiper();const blob=await p.predict({text,voiceId:v});return await dec(blob);}
 if(eng==='kitten'){const k=await loadKitten();const blob=await k.textToSpeech(text);return await dec(blob);}
 if(eng==='headtts'){const h=await loadHead();if(h._v!==v){h.setup({voice:v,language:'en-us',speed:1,audioEncoding:'wav'});h._v=v;}
  const msgs=await h.synthesize({input:text});const L=Array.isArray(msgs)?msgs:[msgs];let bufs=[],words=[],off=0;
  for(const m of L){const d=(m&&m.data)||m||{};let b=d.audio||m.audio||(d instanceof ArrayBuffer?d:null);if(b&&!(b instanceof AudioBuffer))b=await new Promise((res,rej)=>actx().decodeAudioData(b.slice?b.slice(0):b,res,rej));if(!b)continue;
   (d.words||[]).forEach((w,k)=>words.push({w,t:(d.wtimes||[])[k]+off*1000,d:(d.wdurations||[])[k]}));bufs.push(b);off+=b.duration;}
  if(!bufs.length)throw new Error('no audio returned');if(bufs.length===1)return {buf:bufs[0],words};
  const c=actx(),tot=bufs.reduce((a,b)=>a+b.length,0),out=c.createBuffer(bufs[0].numberOfChannels,tot,bufs[0].sampleRate);let p=0;bufs.forEach(b=>{for(let ch=0;ch<out.numberOfChannels;ch++)out.getChannelData(ch).set(b.getChannelData(Math.min(ch,b.numberOfChannels-1)),p);p+=b.length;});return {buf:out,words};}
 if(eng==='server'){const c=srvCfg();const hd={'Content-Type':'application/json'};if(c.key)hd.Authorization='Bearer '+c.key;const r=await fetch(c.url,{method:'POST',headers:hd,body:JSON.stringify({model:c.model,voice:v,input:text,response_format:'wav'})});if(!r.ok)throw new Error('server '+r.status);return await dec(await r.blob());}
 throw new Error('unknown engine');}
// word-highlight subtitle (engines that give word timing, i.e. HeadTTS)
let subEl=null,subRaf=0;function subShow(text,words,t0){if(!subEl){subEl=document.createElement('div');subEl.id='kpn-sub';subEl.style.cssText='position:fixed;left:50%;bottom:150px;transform:translateX(-50%);z-index:710;max-width:min(900px,90vw);background:#0f1418ee;border:1px solid #ffcf1f;border-radius:10px;padding:8px 14px;color:#e7ecef;font:600 18px Barlow,sans-serif;text-align:center;pointer-events:none';document.body.appendChild(subEl);}
 subEl.hidden=false;const tick=()=>{const ms=(actx().currentTime-t0)*1000;let k=-1;words.forEach((w,i)=>{if(w.t<=ms)k=i;});subEl.innerHTML=words.map((w,i)=>i===k?'<mark style="background:#ffcf1f;color:#111;border-radius:4px;padding:0 3px">'+w.w+'</mark>':w.w).join(' ');subRaf=requestAnimationFrame(tick);};cancelAnimationFrame(subRaf);tick();}
function subHide(){cancelAnimationFrame(subRaf);if(subEl)subEl.hidden=true;}
function fallback(e,eng){const msg=String(e&&e.message||e).slice(0,90);A.failed[eng]=1;toast(ENAME[eng]+' failed ('+msg+') — using browser voice','bad');N.engine='browser';LS.set('kp.neng','browser');sync();
 // re-speak whatever was queued with the browser voice
 const rest=A.Q.map(i=>i.text);N.stop();rest.forEach(t=>N.say(t));}
function pump(){if(A.running===A.gen)return;A.running=A.gen;(async()=>{const my=A.gen;
 try{while(A.Q.length&&my===A.gen){const it=A.Q[0];A.Q.slice(0,2).forEach(i=>{if(!i.p)i.p=synth(i.text,i.eng);});let buf=null,words=null;
  try{const r=await it.p;buf=r.buf||r;words=r.words&&r.words.length?r.words:null;}catch(e){if(my===A.gen)fallback(e,it.eng);break;}
  if(my!==A.gen)break;A.Q.shift();
  await new Promise(res=>{const c=actx();const src=c.createBufferSource();src.buffer=buf;src.connect(c.destination);src.connect(A.dest);src.onended=()=>res();A.cur=src;src.start();if(words)subShow(it.text,words,c.currentTime);});subHide();
  A.cur=null;if(my===A.gen)N.pending=Math.max(0,N.pending-1);}}
 finally{if(A.running===my)A.running=false;}}
 )();}
N.stop=()=>{N.pending=0;N.last='';try{SS&&SS.cancel();}catch(e){}A.gen++;A.Q=[];try{A.cur&&A.cur.stop();}catch(e){}A.cur=null;subHide();if(A.ctx&&A.ctx.state==='suspended'&&!N.paused)A.ctx.resume();};
N.busy=()=>N.on&&N.ok&&(N.pending>0);
N.pause=p=>{N.paused=!!p;try{if(A.ctx)p?A.ctx.suspend():A.ctx.resume();}catch(e){}try{if(!SS)return;p?SS.pause():SS.resume();}catch(e){}};
function chunks(t){t=String(t||'').replace(/[★✓✗•…→–—]/g,m=>m==='→'?', ':' ').replace(/\s+/g,' ').trim();if(!t)return[];const out=[];let cur='';t.split(/(?<=[.!?;:])\s+/).forEach(s=>{if((cur+' '+s).length>190&&cur){out.push(cur);cur=s;}else cur=cur?cur+' '+s:s;});if(cur)out.push(cur);return out;}
N.say=(text,flush)=>{if(!N.on||!N.canSpeak())return;if(flush)N.stop();
 if(neural()){actx();const eng=N.engine;chunks(text).forEach(c=>{A.Q.push({text:c,eng,p:null});N.pending++;});pump();return;}
 const v=N.voice();chunks(text).forEach(c=>{const u=new SpeechSynthesisUtterance(c);if(v)u.voice=v;u.rate=.98;u.pitch=1;N.pending++;let fin=false;const end=()=>{if(!fin){fin=true;N.pending=Math.max(0,N.pending-1);}};u.onend=end;u.onerror=end;try{SS.speak(u);}catch(e){end();}});if(N.paused)try{SS.pause();}catch(e){}};
// caption hook: say each new caption once
N.cap=txt=>{if(!N.on||!txt)return;const k=String(txt).slice(0,40);if(k===N.last)return;N.last=k;N.say(txt);};
N.reset=()=>{N.last='';};
N.toggle=()=>{if(!N.canSpeak()){toast('This browser has no speech synthesis','bad');return;}N.on=!N.on;LS.set('kp.narr',N.on);if(!N.on)N.stop();else{N.say('Narration on.',true);}sync();toast(N.on?'Narration on — '+N.vlabel()+' (Y voice, T engine)':'Narration off');document.dispatchEvent(new CustomEvent('kpn',{detail:'toggle'}));N.refreshMenu();};
N.setEngine=e=>{if(ENG.indexOf(e)<0||e===N.engine)return;
 N.stop();N.engine=e;LS.set('kp.neng',e);sync();toast('Narration engine: '+N.vlabel());const L={kokoro:loadKokoro,piper:loadPiper,headtts:loadHead,kitten:loadKitten}[e];if(L)L().catch(x=>fallback(x,e));
 if(N.on)N.say('This is the '+ENAME[e].replace(/\(.*\)/,'')+' voice.',true);N.refreshMenu();};
N.nextEngine=d=>{const i=ENG.indexOf(N.engine);let n=(i+(d||1)+ENG.length)%ENG.length;if(n===0&&!N.ok&&!window.speechSynthesis)n=(n+1)%ENG.length;N.setEngine(ENG[n]);};
N.voiceList=()=>{if(neural())return NV[N.engine].map(v=>({id:v,label:NVLAB[v]||v,on:v===nvoice(N.engine)}));if(!voices.length)loadV();const cur=N.voice();return voices.map(v=>({id:v.name,label:v.name.replace(/^(Microsoft|Google)\s+/,'')+' ('+v.lang+')',on:v===cur}));};
N.setVoice=id=>{if(neural()){if(NV[N.engine].indexOf(id)<0)return;LS.set('kp.nv.'+N.engine,id);}else{N.vname=id;LS.set('kp.nvoice',id);}sync();toast('Narration voice: '+N.vlabel());if(N.on)N.say('This is the voice '+String(id).replace(/^(Microsoft|Google)\s+/,'').replace(/\(.*\)/,'').replace(/^[a-z]{2}_/i,'')+'.',true);N.refreshMenu();};
N.refreshMenu=()=>{document.querySelectorAll('.kpn-srv').forEach(x=>x.hidden=N.engine!=='server');document.querySelectorAll('.kpn-eng').forEach(x=>x.value=N.engine);document.querySelectorAll('.kpn-voice').forEach(x=>{x.innerHTML=N.voiceList().map(v=>`<option value="${v.id.replace(/"/g,'&quot;')}"${v.on?' selected':''}>${v.label}</option>`).join('');});document.querySelectorAll('.kpn-on').forEach(x=>x.checked=N.on);};
N.menuHTML=()=>`<div class="card kpn-menu" style="margin:8px 0"><b>🔊 Narration</b><div class="row" style="gap:8px;flex-wrap:wrap;align-items:center;margin-top:6px"><label><input type="checkbox" class="kpn-on"${N.on?' checked':''}> On</label><label>Engine <select class="kpn-eng">${ENG.map(e=>`<option value="${e}"${e===N.engine?' selected':''}>${ENAME[e]}</option>`).join('')}</select></label><label>Voice <select class="kpn-voice">${N.voiceList().map(v=>`<option value="${v.id.replace(/"/g,'&quot;')}"${v.on?' selected':''}>${v.label}</option>`).join('')}</select></label></div><div class="kpn-srv"${N.engine==='server'?'':' hidden'} style="margin-top:6px"><div class="row" style="gap:6px;flex-wrap:wrap"><label>Server <select class="kpn-s-preset">${Object.keys(PRESETS).map(k=>`<option value="${k}"${k===LS.get('kp.npreset','kokoro')?' selected':''}>${PRESETS[k].n}</option>`).join('')}</select></label><label>URL <input class="kpn-s-url" size="34" value="${srvCfg().url}"></label><label>Model <input class="kpn-s-model" size="10" value="${srvCfg().model}"></label><label>API key <input class="kpn-s-key" type="password" size="16" placeholder="optional" value="${srvCfg().key}"></label><label>Custom voice id <input class="kpn-s-voice" size="10" value="${srvCfg().cvoice}"></label></div><small class="muted">The key is stored in this browser only and is visible to anyone using this browser. Do not enter a key on a shared or public page.</small></div>
<small class="muted">Most natural: Kokoro / HeadTTS (first use downloads the model) or a GPU server. Kitten needs WebGPU. HeadTTS highlights each word on screen. Keys: N on/off · T engine · Y voice.</small></div>`;
document.addEventListener('change',e=>{const t=e.target;if(!t||!t.classList)return;if(t.classList.contains('kpn-eng'))N.setEngine(t.value);else if(t.classList.contains('kpn-voice'))N.setVoice(t.value);else if(t.classList.contains('kpn-on')){if(t.checked!==N.on)N.toggle();}
 else if(t.classList.contains('kpn-s-preset')){LS.set('kp.npreset',t.value);LS.set('kp.nserver',null);LS.set('kp.nmodel',null);document.querySelectorAll('.kpn-s-url').forEach(x=>x.value=srvCfg().url);document.querySelectorAll('.kpn-s-model').forEach(x=>x.value=srvCfg().model);N.refreshMenu();}
 else if(t.classList.contains('kpn-s-url'))LS.set('kp.nserver',t.value.trim()||null);
 else if(t.classList.contains('kpn-s-model'))LS.set('kp.nmodel',t.value.trim()||null);
 else if(t.classList.contains('kpn-s-key'))LS.set('kp.nkey',t.value.trim());
 else if(t.classList.contains('kpn-s-voice')){LS.set('kp.ncvoice',t.value.trim());N.refreshMenu();}},true);
N.nextVoice=d=>{if(neural()){const L=NV[N.engine],i=L.indexOf(nvoice(N.engine));N.setVoice(L[(i+(d||1)+L.length)%L.length]);return;}
 if(!voices.length)loadV();if(!voices.length){toast('No voices available','warn');return;}const i=Math.max(0,voices.findIndex(v=>v===N.voice()));const v=voices[(i+(d||1)+voices.length)%voices.length];N.vname=v.name;LS.set('kp.nvoice',v.name);sync();toast('Narration voice: '+N.vlabel());if(N.on)N.say('This is the voice '+v.name.replace(/^(Microsoft|Google)\s+/,'').replace(/\(.*\)/,'')+'.',true);};
// ---- audio capture for MP4 export (needs a user click; browser asks the user to share this tab's audio) ----
N.captureAudio=async()=>{if(!N.on)return null;if(neural()){actx();return {track:A.dest.stream.getAudioTracks()[0],stop:()=>{}};}if(!navigator.mediaDevices||!navigator.mediaDevices.getDisplayMedia){toast('This browser cannot record narration into the MP4 — captions only','warn');return null;}
 try{toast('Choose “This tab” and tick “Also share tab audio” so the narration goes into the video','warn');const s=await navigator.mediaDevices.getDisplayMedia({video:true,audio:true,preferCurrentTab:true,selfBrowserSurface:'include',systemAudio:'include'});const a=s.getAudioTracks();s.getVideoTracks().forEach(t=>t.stop());if(!a.length){toast('No tab audio was shared — the MP4 will have captions but no voice','warn');return null;}return {track:a[0],stop:()=>a.forEach(t=>t.stop())};}
 catch(e){toast('Narration not recorded (sharing declined) — the MP4 will have captions only','warn');return null;}};
N.attach=(stream,mus,nar)=>{const ts=[mus&&mus.track,nar&&nar.track].filter(Boolean);if(!ts.length)return()=>{};if(ts.length===1){stream.addTrack(ts[0]);return()=>{};}
 try{const ac=new (window.AudioContext||window.webkitAudioContext)();const d=ac.createMediaStreamDestination();ts.forEach(t=>ac.createMediaStreamSource(new MediaStream([t])).connect(d));stream.addTrack(d.stream.getAudioTracks()[0]);return()=>{try{ac.close();}catch(e){}};}catch(e){stream.addTrack(ts[0]);return()=>{};}};
// ---- UI: speaker button + keys ----
const css=document.createElement('style');css.textContent=`#kpn-btn{position:fixed;right:12px;bottom:84px;z-index:700;width:46px;height:46px;border-radius:50%;border:2px solid #2b3744;background:#141b22f2;color:#e7ecef;font-size:22px;cursor:pointer;display:flex;align-items:center;justify-content:center;padding:0}#kpn-btn.on{border-color:#ffcf1f;background:#2a2410}#kpn-btn:hover{border-color:#ffcf1f}body.hideUI #kpn-btn{display:none}
#kpn-toast{position:fixed;right:68px;bottom:92px;z-index:700;max-width:min(380px,80vw);background:#0f1418f2;border:1px solid #ffcf1f;border-radius:8px;padding:6px 10px;color:#e7ecef;font:13px Barlow,sans-serif}#kpn-toast[hidden]{display:none}
@media (max-width:700px){#kpn-btn{bottom:130px;width:40px;height:40px;font-size:18px}}`;document.head.appendChild(css);
const b=document.createElement('button');b.id='kpn-btn';b.setAttribute('aria-label','Narration');b.textContent=N.on?'🔊':'🔇';b.onclick=()=>N.toggle();b.oncontextmenu=e=>{e.preventDefault();N.nextVoice(1);};b.ondblclick=()=>N.nextEngine(1);document.body.appendChild(b);
const tt=document.createElement('div');tt.id='kpn-toast';tt.hidden=true;document.body.appendChild(tt);
setInterval(()=>{const st=document.getElementById('kp-start');b.style.display=(st&&!st.hidden)?'none':'';},500);
document.addEventListener('click',e=>{const x=e.target.closest&&e.target.closest('[data-kpn]');if(!x)return;e.preventDefault();e.stopPropagation();if(x.dataset.kpn==='voice')N.nextVoice(1);else if(x.dataset.kpn==='engine')N.nextEngine(1);else N.toggle();},true);
addEventListener('keydown',e=>{if(/INPUT|SELECT|TEXTAREA/.test((document.activeElement||{}).tagName||''))return;if(e.ctrlKey||e.metaKey||e.altKey)return;const k=e.key.toLowerCase();if(k==='n'){N.toggle();}else if(k==='y'){N.nextVoice(e.shiftKey?-1:1);}else if(k==='t'){N.nextEngine(e.shiftKey?-1:1);}},true);
addEventListener('pagehide',()=>N.stop());
// ---- Make Something / Inspect Something and in-sim catastrophes ----
const money=n=>Math.round(n).toLocaleString()+' dollars';
function runSummary(m){try{const c=m.cost||{},tot=(c.mat||0)+(c.lab||0)+(c.en||0)+(c.oh||0);return (m.inspect?'Inspection complete. ':'Run complete. ')+m.qty+' of '+m.sku.name+' for '+(m.dest&&m.dest.name||'the customer')+'. Total time about '+Math.round(m.mins||0)+' minutes. Cost: material '+money(c.mat||0)+', labour '+money(c.lab||0)+', energy '+money(c.en||0)+', overhead '+money(c.oh||0)+', total '+money(tot)+'.'+(m.co2?' About '+Math.round(m.co2).toLocaleString()+' kilograms of CO2.':'')+' Heat '+m.heat+', lot '+m.lot+'.';}catch(e){return '';}}
const CATROOT={tornado:'no tested shelter-in-place plan, roof and cladding connections not designed for wind uplift, and loose outdoor storage that turned into debris',
quake:'unbraced racks and tanks, equipment not anchored for seismic loads, and no automatic shutoff for gas and process lines',
flood:'critical equipment and electrical gear below the flood level, no flood barrier or pumping plan, and warning triggers that came too late',
hurricane:'a storm plan activated too late, unsecured outdoor equipment, and backup power that was never tested under load',
wildfire:'combustible vegetation too close to buildings, no defensible space or fire breaks, and slow evacuation decisions',
refire:'loss of containment from degraded piping, a missed inspection or management of change, and ignition sources that were not controlled',
chlorine:'a failed connection or relief path, no leak detection with automatic isolation, and operators not drilled on the scrubber and shelter plan',
h2s:'gas detectors and alarms not proof tested, no escape breathing air at the point of work, and permit to work gaps',
blackout:'a single point of failure on power, an untested generator transfer, and no priority list for load shedding',
cyber:'flat IT and OT networks, missing patches and multifactor login, and backups that were not isolated or restore tested',
pandemic:'no cross training or continuity staffing plan, critical roles held by one person, and no tested reduced operating mode',
pipeline:'corrosion or third-party damage that inspection did not catch, slow leak detection, and isolation valves that were slow to close',
tailings:'rising pore pressure that was not monitored, inadequate drainage and freeboard, and monitoring data that nobody acted on',
batteryfire:'cell damage or overcharge with no battery management cutoff, no spacing or suppression for thermal runaway, and charging mixed with storage',
dust:'dust left to build up on surfaces, no collection or explosion venting, and ignition sources such as sparks and hot surfaces',
supply:'single sourcing of critical materials, low safety stock, and no qualified alternative supplier'};
N.catRoot=id=>CATROOT[id]||'';
function wire(){const S=window.SIM;if(!S||!S.makeGo)return setTimeout(wire,300);
 const mg=S.makeGo;S.makeGo=function(i){const r=mg.apply(this,arguments);try{const m=S.make;if(m&&N.on){const p=m.ph[m.i]||{};const st=p.where&&S.st&&S.st[p.where]?'At '+S.st[p.where].def.n+'. ':'';N.stop();N.say((m.i===0?(m.inspect?'Inspect Something. ':'Make Something. ')+m.qty+' of '+m.sku.name+'. ':'')+'Step '+(m.i+1)+' of '+m.ph.length+'. '+(p.title||'')+'. '+st+(p.txt||'')+(p.checks&&p.checks.length?' Checks: '+p.checks.join('; ')+'.':'')+(p.tags&&p.tags.length?' Live readings to watch: '+p.tags.map(t=>t&&(t.n||t.name||t.id||t)).filter(x=>typeof x==='string').join(', ')+'.':'')+(p.mins?' About '+Math.round(p.mins)+' minutes.':'')+(p.result?(p.result.ok===false?' Result, failed: ':' Result: ')+p.result.txt+'.':'')+(m.i===m.ph.length-1?' '+runSummary(m):''));}}catch(e){}return r;};
 const mst=S.makeStart;if(mst)S.makeStart=function(){const r=mst.apply(this,arguments);try{if(S.make&&N.on&&!N._insp){N.stop();S.makeGo(0);}}catch(e){}return r;};
 const mist=S.inspectStart;if(mist)S.inspectStart=function(){N._insp=true;let r;try{r=mist.apply(this,arguments);}finally{N._insp=false;}try{if(S.make&&N.on){N.stop();S.makeGo(0);}}catch(e){}return r;};
const ms=S.makeStop;S.makeStop=function(){N.stop();return ms.apply(this,arguments);};
 const vh=S.vhook;S.vhook=function(vdt){if(S.make&&S.make.auto&&N.busy())return;return vh?vh.apply(this,arguments):undefined;};
 const cs=S.catStart;if(cs)S.catStart=function(id){const r=cs.apply(this,arguments);try{const c=S.cat;if(c&&N.on){const root=N.catRoot(c.id);N.say('Catastrophe. '+c.name+'. '+c.desc+' '+c.sites.length+' site'+(c.sites.length===1?'':'s')+' affected, '+c.down.size+' stations down, damage about '+Math.round(c.damage).toLocaleString()+' dollars'+(c.injuries?', '+c.injuries+' injured':', no injuries')+'. Standards: '+(c.std||'')+'. '+(root?'Typical root cause in real events like this: '+root+'. ':'')+'Recovery plan. '+c.actions.map((a,i)=>'Step '+(i+1)+', '+a[0]).join('. ')+'.',true);N._cp={id:c.id,pr:0,a6:!!c.actions[6][1],a7:!!c.actions[7][1]};}}catch(e){}return r;};
 const ce=S.catEnd;if(ce)S.catEnd=function(silent){const c=S.cat;const r=ce.apply(this,arguments);try{if(c&&!silent&&N.on)N.say('Recovery complete. '+c.name+'. All sites restarted after inspection.');}catch(e){}return r;};
 const pm=S.kpPauseMain;S.kpPauseMain=function(){return N.menuHTML()+(pm?pm.apply(this,arguments):'');};
 const ks=S.kpSettings;S.kpSettings=function(){return N.menuHTML()+(ks?ks.apply(this,arguments):'');};
 }
setInterval(()=>{try{const S=window.SIM,c=S&&S.cat,p=N._cp;if(!c||!p||!N.on||p.id!==c.id)return;const pr=Math.floor(c.prog*4);
 if(!p.a6&&c.actions[6][1]){p.a6=true;N.say('Recovery update. Damage assessment and safe restart inspections complete.');}
 if(!p.a7&&c.actions[7][1]){p.a7=true;N.say('Recovery update. Root cause investigation and corrective actions under way. '+(N.catRoot(c.id)?'Remember the typical root cause: '+N.catRoot(c.id)+'.':''));}
 if(pr>p.pr&&pr<4){p.pr=pr;N.say('Recovery '+pr*25+' percent. '+Math.max(0,c.down.size-Math.floor(c.down.size*c.prog))+' stations still down.');}}catch(e){}},1000);
wire();
sync();
})();
