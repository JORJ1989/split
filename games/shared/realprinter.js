/* Real printer mode: stream G-code to a real Marlin printer (Creality Ender 3 family and compatible) over USB with Web Serial,
   or upload to OctoPrint / Moonraker. window.RealPrinter.open({getGcode:async()=>string, name, bed:[x,y,z]}).
   Needs Chrome or Edge (desktop, or Android with USB). Always supervise a running printer. */
(function(g){
'use strict';
const R=g.RealPrinter={};
const PROFILES=[['Ender-3 / Ender-3 Pro / V2',[220,220,250]],['Ender-3 S1 / S1 Pro',[220,220,270]],['Ender-3 V3 SE / KE',[220,220,250]],['Ender-3 Max',[300,300,340]],['Ender-2',[150,150,200]],['Ender-5 / Ender-5 Plus',[220,220,300]],['CR-10 / CR-10 V2',[300,300,400]],['Other Marlin printer (use bed below)',[220,220,250]]];
const css=`.rp-ov{position:fixed;inset:0;background:#000b;z-index:99995;display:flex;align-items:center;justify-content:center;font:13px system-ui,sans-serif}.rp-bx{width:min(860px,97vw);max-height:94vh;overflow:auto;background:#141b1e;color:#e8efe6;border:1px solid #3a4e53;border-radius:12px;padding:14px;display:flex;flex-direction:column;gap:10px}
.rp-bx h3{margin:0;font-size:16px}.rp-warn{background:#3a2a12;border:1px solid #c98a2b;border-radius:8px;padding:8px 10px;color:#ffd9a0;font-size:12px;line-height:1.4}.rp-row{display:flex;gap:8px;flex-wrap:wrap;align-items:center}
.rp-bx button,.rp-bx select,.rp-bx input[type=text],.rp-bx input[type=password],.rp-bx input[type=number]{background:#233236;color:#e8efe6;border:1px solid #3a4e53;border-radius:7px;padding:8px 11px;font:700 12px system-ui}.rp-bx button{cursor:pointer;min-height:38px}.rp-bx button:disabled{opacity:.4}.rp-bx button.p{background:#bbd87a;color:#10201a;border-color:#bbd87a}.rp-bx button.d{background:#6b2a22;border-color:#c4503f}
.rp-tabs button.on{background:#bbd87a;color:#10201a}.rp-temps{display:flex;gap:14px;font:700 15px monospace}.rp-term{background:#0a0f10;border:1px solid #2b3b3f;border-radius:8px;height:150px;overflow:auto;padding:6px;font:11px monospace;white-space:pre-wrap;color:#a9c3b8}.rp-bar{height:8px;background:#25353a;border-radius:4px;overflow:hidden;flex:1;min-width:120px}.rp-bar i{display:block;height:100%;background:#bbd87a;width:0}
.rp-bx label{display:flex;gap:6px;align-items:flex-start}.rp-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:6px}@media(max-width:700px){.rp-bx{max-height:100dvh;height:100dvh;border-radius:0;width:100vw}.rp-grid{grid-template-columns:repeat(3,1fr)}}`;
let port=null,reader=null,writer=null,rxBuf='',waiter=null,job=null,temps={t:0,tt:0,b:0,bt:0},log=null,ui=null,pollT=0;
const enc=new TextEncoder();
function say(s,c){if(!log)return;log.textContent+=s+'\n';if(log.textContent.length>20000)log.textContent=log.textContent.slice(-12000);log.scrollTop=log.scrollHeight}
function onLine(l){
  if(!l)return;const m=l.match(/T:\s*([\d.]+)\s*\/\s*([\d.]+).*?B:\s*([\d.]+)\s*\/\s*([\d.]+)/);if(m){temps={t:+m[1],tt:+m[2],b:+m[3],bt:+m[4]};upd();if(l.indexOf('ok')<0)return}
  if(/^ok/.test(l)||/\bok\b/.test(l)){if(waiter){const w=waiter;waiter=null;w()}if(!/T:/.test(l))return}
  if(/^busy:/i.test(l))return;
  if(/^(Error|!!)/i.test(l)){say('PRINTER: '+l);if(job)pauseJob('Printer reported an error: '+l)}else say('< '+l)}
async function readLoop(){
  const dec=new TextDecoder();
  try{while(port&&port.readable){reader=port.readable.getReader();try{for(;;){const {value,done}=await reader.read();if(done)break;rxBuf+=dec.decode(value);let i;while((i=rxBuf.search(/\r?\n/))>=0){const l=rxBuf.slice(0,i).trim();rxBuf=rxBuf.slice(i).replace(/^\r?\n/,'');onLine(l)}}}finally{reader.releaseLock();reader=null}}}catch(e){say('Serial read stopped: '+(e.message||e))}
  setConn(false)}
async function send(line){if(!writer)throw new Error('Not connected');await writer.write(enc.encode(line.trim()+'\n'))}
function sendWait(line,timeout=180000){return new Promise(async(res,rej)=>{const to=setTimeout(()=>{waiter=null;rej(new Error('Timed out waiting for "ok" after: '+line))},timeout);waiter=()=>{clearTimeout(to);res()};try{await send(line)}catch(e){clearTimeout(to);waiter=null;rej(e)}})}
function clean(text){const out=[];for(let l of String(text).split(/\r?\n/)){const i=l.indexOf(';');if(i>=0)l=l.slice(0,i);l=l.trim();if(l)out.push(l)}return out}
/* safety check: temperatures and travel limits before anything is sent */
R.validate=function(lines,bed){const issues=[];let maxN=0,maxB=0,mx=0,my=0,mz=0,abs=true;
  for(const l of lines){const c=l.split(/\s+/);const cmd=c[0].toUpperCase();const val=ch=>{const f=c.find(x=>x[0].toUpperCase()===ch);return f?parseFloat(f.slice(1)):null};
    if(cmd==='M104'||cmd==='M109'){const s=val('S');if(s!=null)maxN=Math.max(maxN,s)}else if(cmd==='M140'||cmd==='M190'){const s=val('S');if(s!=null)maxB=Math.max(maxB,s)}
    else if(cmd==='G90')abs=true;else if(cmd==='G91')abs=false;else if((cmd==='G0'||cmd==='G1')&&abs){const x=val('X'),y=val('Y'),z=val('Z');if(x!=null)mx=Math.max(mx,x);if(y!=null)my=Math.max(my,y);if(z!=null)mz=Math.max(mz,z)}}
  if(maxN>300)issues.push('Nozzle target '+maxN+' °C is above 300 °C.');if(maxB>120)issues.push('Bed target '+maxB+' °C is above 120 °C.');
  if(mx>bed[0]+1||my>bed[1]+1)issues.push('Moves reach X '+mx.toFixed(0)+' / Y '+my.toFixed(0)+', beyond the '+bed[0]+' x '+bed[1]+' mm bed.');if(mz>bed[2]+1)issues.push('Moves reach Z '+mz.toFixed(0)+' mm, above the '+bed[2]+' mm limit.');
  return{issues,maxN,maxB,mx,my,mz,count:lines.length}};
let paused=false,stopFlag=false;
async function runJob(lines){
  job={lines,i:0};paused=false;stopFlag=false;ui.go.disabled=true;ui.pause.disabled=false;ui.stop.disabled=false;say('Starting print: '+lines.length+' commands');
  try{for(;job.i<lines.length;){if(stopFlag)break;if(paused){await new Promise(r=>setTimeout(r,200));continue}const l=lines[job.i];await sendWait(l);job.i++;if(job.i%20===0)prog()}
    if(!stopFlag){say('Print finished.');await shutdownHeaters(false)}}catch(e){say('Stopped: '+(e.message||e));paused=true}
  prog();if(!paused||stopFlag){job=null;ui.go.disabled=!port;ui.pause.disabled=true;ui.stop.disabled=true}}
function pauseJob(msg){paused=true;if(msg)say(msg);ui&&(ui.pause.textContent='Resume')}
async function shutdownHeaters(cancelMove){try{await send('M104 S0');await send('M140 S0');await send('M107');if(cancelMove){await send('M410');await send('G91');await send('G1 Z10 F600');await send('G90')}await send('M84 X Y E')}catch(e){}}
function prog(){if(!ui||!job)return;const p=job.lines.length?job.i/job.lines.length:0;ui.bar.style.width=(p*100)+'%';ui.pl.textContent=Math.round(p*100)+'% · line '+job.i+' / '+job.lines.length}
function upd(){if(!ui)return;ui.t.textContent='Nozzle '+temps.t.toFixed(0)+'°/'+temps.tt.toFixed(0)+'°';ui.b.textContent='Bed '+temps.b.toFixed(0)+'°/'+temps.bt.toFixed(0)+'°'}
function setConn(on){if(!ui)return;ui.st.textContent=on?'Connected':'Not connected';ui.st.style.color=on?'#bbd87a':'#e0604a';ui.conn.textContent=on?'Disconnect':'Connect printer (USB)';ui.ctl.forEach(b=>b.disabled=!on);ui.go.disabled=!on||!!job;if(!on){clearInterval(pollT);port=null;writer=null}}
async function connect(baud){
  if(!('serial' in navigator))throw new Error('Web Serial is not available in this browser. Use Chrome or Edge on a desktop computer (or Chrome on Android with a USB cable), on https or localhost.');
  port=await navigator.serial.requestPort();await port.open({baudRate:baud});writer=port.writable.getWriter();rxBuf='';readLoop();setConn(true);say('Connected at '+baud+' baud. Waiting for the printer to start...');
  await new Promise(r=>setTimeout(r,2200));try{await send('M115');await send('M155 S3');await send('M105')}catch(e){}
  clearInterval(pollT);pollT=setInterval(()=>{if(port&&!job)send('M105').catch(()=>{})},4000)}
async function disconnect(){if(job){stopFlag=true;await shutdownHeaters(true)}clearInterval(pollT);try{if(writer){writer.releaseLock()}}catch(e){}try{if(reader)await reader.cancel()}catch(e){}try{if(port)await port.close()}catch(e){}port=null;writer=null;setConn(false);say('Disconnected.')}
R.open=function(opts){
  opts=opts||{};if(!document.getElementById('rp-css')){const s=document.createElement('style');s.id='rp-css';s.textContent=css;document.head.appendChild(s)}
  const ov=document.createElement('div');ov.className='rp-ov';
  ov.innerHTML=`<div class="rp-bx"><div class="rp-row"><h3>🔌 Real printer mode</h3><span style="flex:1"></span><button class="x">Close</button></div>
<div class="rp-warn"><b>Safety.</b> This sends real commands that heat the nozzle and bed and move the machine. Stay next to the printer for the whole print, keep the bed clear, check filament is loaded, and use the printer's own power switch for emergencies. Sim-made G-code has not been checked on your specific printer: run the first print slowly (use the speed knob on the printer) and watch the first layer.</div>
<div class="rp-row rp-tabs"><button class="on" data-t="usb">USB cable (Web Serial)</button><button data-t="net">OctoPrint / Moonraker (network)</button></div>
<div class="usb"><div class="rp-row"><select class="prof">${PROFILES.map((p,i)=>`<option value="${i}">${p[0]}</option>`).join('')}</select><span>Bed</span><input type="number" class="bx" value="220" style="width:70px"><input type="number" class="by" value="220" style="width:70px"><input type="number" class="bz" value="250" style="width:70px"><span>mm</span>
<select class="baud"><option>115200</option><option>250000</option><option>57600</option></select><button class="conn p">Connect printer (USB)</button><b class="st" style="color:#e0604a">Not connected</b></div>
<div class="rp-row rp-temps"><span class="t">Nozzle --</span><span class="b">Bed --</span></div>
<div class="rp-row"><button class="c" data-c="home">Home all</button><button class="c" data-c="pre">Preheat PLA (200/60)</button><button class="c" data-c="cool">Cool down</button><button class="c" data-c="fan">Fan off</button><button class="c" data-c="off">Motors off</button></div>
<div class="rp-grid"><button class="c" data-j="X-10">X −10</button><button class="c" data-j="Y10">Y +10</button><button class="c" data-j="X10">X +10</button><button class="c" data-j="Z1">Z +1</button><button class="c" data-j="Y-10">Y −10</button><button class="c" data-j="Z-1">Z −1</button><button class="c" data-j="E5">Extrude 5</button><button class="c" data-j="E-5">Retract 5</button></div>
<div class="rp-warn chk" style="display:none"></div>
<label><input type="checkbox" class="ok1"> I am next to the printer, the bed is clear, filament is loaded and I will watch the whole print.</label>
<div class="rp-row"><button class="go p" disabled>▶ Print: <span class="nm"></span></button><button class="pause" disabled>Pause</button><button class="stop d" disabled>Stop &amp; cool</button><div class="rp-bar"><i></i></div><span class="pl"></span></div>
<div class="rp-term"></div><div class="rp-row"><input type="text" class="cmd" placeholder="Send a G-code command (for example M503)" style="flex:1"><button class="sendc c">Send</button></div></div>
<div class="net" style="display:none"><div class="rp-row"><select class="kind"><option value="octo">OctoPrint</option><option value="moon">Moonraker / Klipper</option></select><input type="text" class="url" placeholder="http://octopi.local" style="flex:1;min-width:200px"><input type="password" class="key" placeholder="API key (OctoPrint)" style="min-width:160px"></div>
<label><input type="checkbox" class="ok2"> I am next to the printer and will watch the whole print.</label><div class="rp-row"><button class="up p">Upload &amp; start: <span class="nm"></span></button><span class="ns"></span></div>
<div class="rp-warn">The browser may block requests to your printer unless CORS is allowed on it (OctoPrint: Settings, API, Allow Cross Origin Resource Sharing). If that is awkward, use the Export zip and upload the .gcode through the printer's own web page.</div></div></div>`;
  document.body.appendChild(ov);log=ov.querySelector('.rp-term');
  const q=s=>ov.querySelector(s);ui={t:q('.t'),b:q('.b'),st:q('.st'),conn:q('.conn'),go:q('.go'),pause:q('.pause'),stop:q('.stop'),bar:q('.rp-bar i'),pl:q('.pl'),ctl:[...ov.querySelectorAll('.usb .c')]};
  q('.nm').textContent=q('.up .nm').textContent=opts.name||'current model';ui.ctl.forEach(b=>b.disabled=true);
  const close=async()=>{if(job){if(!confirm('A print is running. Stop it, switch heaters off and close?'))return;await disconnect()}ov.remove();ui=null;log=null};q('.x').onclick=close;
  ov.querySelectorAll('.rp-tabs button').forEach(b=>b.onclick=()=>{ov.querySelectorAll('.rp-tabs button').forEach(x=>x.classList.toggle('on',x===b));q('.usb').style.display=b.dataset.t==='usb'?'':'none';q('.net').style.display=b.dataset.t==='net'?'':'none'});
  q('.prof').onchange=e=>{const b=PROFILES[+e.target.value][1];q('.bx').value=b[0];q('.by').value=b[1];q('.bz').value=b[2]};
  q('.conn').onclick=async()=>{try{if(port)await disconnect();else await connect(+q('.baud').value)}catch(e){say('Connect failed: '+(e.message||e));setConn(false)}};
  ov.querySelectorAll('.usb .c').forEach(b=>b.addEventListener('click',async()=>{if(!port||job)return;const c=b.dataset.c,j=b.dataset.j;try{
    if(c==='home')await send('G28');else if(c==='pre'){if(!confirm('Heat the nozzle to 200 °C and the bed to 60 °C?'))return;await send('M140 S60');await send('M104 S200')}else if(c==='cool'){await send('M104 S0');await send('M140 S0')}else if(c==='fan')await send('M107');else if(c==='off')await send('M84')
    else if(j){const ax=j[0],d=j.slice(1);await send('G91');await send('G1 '+ax+d+' F'+(ax==='Z'?300:ax==='E'?120:3000));await send('G90')}}catch(e){say('Error: '+e.message)}}));
  q('.sendc').onclick=()=>{const v=q('.cmd').value.trim();if(!v||!port||job)return;say('> '+v);send(v).catch(e=>say(e.message));q('.cmd').value=''};
  q('.cmd').addEventListener('keydown',e=>{if(e.key==='Enter')q('.sendc').click()});
  ui.pause.onclick=()=>{if(!job)return;if(paused){paused=false;ui.pause.textContent='Pause'}else{pauseJob('Paused (the printer finishes the buffered moves).')}};
  ui.stop.onclick=async()=>{if(!job)return;stopFlag=true;paused=false;waiter&&waiter();say('Stopping...');await shutdownHeaters(true);job=null;ui.go.disabled=!port;ui.pause.disabled=true;ui.stop.disabled=true};
  ui.go.onclick=async()=>{
    if(!q('.ok1').checked){say('Tick the safety box first.');return}
    const bed=[+q('.bx').value,+q('.by').value,+q('.bz').value];let text;try{text=await opts.getGcode(bed)}catch(e){say('Could not prepare G-code: '+(e.message||e));return}
    if(!text){say('No G-code available for this model.');return}
    const lines=clean(text),v=R.validate(lines,bed),chk=q('.chk');chk.style.display='';chk.textContent=lines.length+' commands · nozzle max '+v.maxN+' °C · bed max '+v.maxB+' °C · moves to X '+v.mx.toFixed(0)+' Y '+v.my.toFixed(0)+' Z '+v.mz.toFixed(0)+' mm'+(v.issues.length?'\nBLOCKED: '+v.issues.join(' '):'');
    if(v.issues.length){say('Print blocked by the safety check.');return}
    if(!confirm('Start printing '+(opts.name||'this model')+' on the real printer now?\nNozzle up to '+v.maxN+' °C, bed up to '+v.maxB+' °C.'))return;runJob(lines)};
  q('.up').onclick=async()=>{const ns=q('.ns');if(!q('.ok2').checked){ns.textContent='Tick the safety box first.';return}
    const base=q('.url').value.trim().replace(/\/+$/,''),key=q('.key').value.trim(),kind=q('.kind').value;if(!base){ns.textContent='Enter the printer address.';return}
    let text;try{text=await opts.getGcode([+q('.bx').value,+q('.by').value,+q('.bz').value])}catch(e){ns.textContent=String(e.message||e);return}if(!text){ns.textContent='No G-code available.';return}
    const v=R.validate(clean(text),[+q('.bx').value,+q('.by').value,+q('.bz').value]);if(v.issues.length){ns.textContent='Blocked: '+v.issues.join(' ');return}
    if(!confirm('Upload and start printing on '+base+'?'))return;
    const fd=new FormData(),fname=((opts.name||'model').replace(/[^A-Za-z0-9._-]+/g,'_').slice(0,40)||'model')+'.gcode';fd.append('file',new Blob([text],{type:'text/plain'}),fname);
    try{let r;if(kind==='octo'){fd.append('select','true');fd.append('print','true');r=await fetch(base+'/api/files/local',{method:'POST',headers:{'X-Api-Key':key},body:fd})}else{fd.append('print','true');r=await fetch(base+'/server/files/upload',{method:'POST',body:fd})}
      ns.textContent=r.ok?'Uploaded and started: '+fname:'Printer answered '+r.status+' '+r.statusText}catch(e){ns.textContent='Could not reach the printer ('+(e.message||e)+'). Check the address and CORS settings.'}};
};
})(window);
