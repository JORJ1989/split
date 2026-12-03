// Manufacturing Point — lessons, real-world case studies, floor guide UI, shuttle option, MP3 soundtrack,
// Documented information (campaign), gamepad and touch controls.
(function(){'use strict';
const S=window.SIM,KPC=window.KPC,L=window.KPL;if(!S||!KPC||!L)return;
const A=S.A,D=window.SIMDATA;const $=q=>document.querySelector(q);
const esc=t=>String(t==null?'':t).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const LS={get(k,d){try{const v=localStorage.getItem(k);return v==null?d:JSON.parse(v);}catch(e){return d;}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v));}catch(e){}}};
const toast=(m,k)=>S.toast&&S.toast(m,k);

// ---------- settings ----------
S.kpShuttle=LS.get('kp.shuttle',true);
// floating tags: off by default; God mode can turn them back on
S.kpTags=KPC.mode==='campaign'?'off':LS.get('kp.tags','off');
const TAGN={off:'Tags: off',plants:'Tags: plants',all:'Tags: all'};
A.kpTags=v=>{if(KPC.mode==='campaign'){toast('Floating tags are available in God mode','warn');return;}S.kpTags=v||({off:'plants',plants:'all',all:'off'})[S.kpTags]||'off';LS.set('kp.tags',S.kpTags);const b=document.getElementById('kpTagBtn');if(b){b.textContent=TAGN[S.kpTags];b.classList.toggle('on',S.kpTags!=='off');}toast({off:'Floating tags off — read the building signs',plants:'Plant tags on',all:'Plant and station tags on'}[S.kpTags]);};
// camera style button (top bar + run controls)
A.kpCam=()=>S.cycleCam&&S.cycleCam(1);
setTimeout(function addCamBtn(){const seg=document.getElementById('modeSeg');if(!seg||!S.camStyle){setTimeout(addCamBtn,500);return;}if(document.getElementById('kpCamBtn'))return;const n=(S.camStyles.find(c=>c[0]===S.camStyle())||[0,'Chase'])[1];
 const b=document.createElement('button');b.id='kpCamBtn';b.className='btn sm';b.dataset.act='kpCam';b.title='Camera style (K / Shift+K)';b.textContent='🎥 '+n;b.style.marginLeft='6px';seg.after(b);
 const ctl=document.getElementById('kp-ctl');if(ctl){const c=document.createElement('button');c.dataset.act='kpCam';c.title='Camera style (K)';c.textContent='🎥';ctl.insertBefore(c,ctl.lastElementChild);}},900);
setTimeout(function addTagBtn(){const cb=document.getElementById('cutBtn');if(!cb){setTimeout(addTagBtn,500);return;}if(KPC.mode==='campaign'){S.kpTags='off';return;}if(document.getElementById('kpTagBtn'))return;const b=document.createElement('button');b.id='kpTagBtn';b.className='btn sm'+(S.kpTags!=='off'?' on':'');b.dataset.act='kpTags';b.title='Floating plant and station tags (God mode)';b.textContent=TAGN[S.kpTags]||TAGN.off;cb.after(b);},800);S.kpGuideDwell=LS.get('kp.guideDwell',11);

// ---------- MP3 soundtrack for exported videos ----------
let actx=null;
KPC.music=null;KPC.musicName='';KPC.musicVol=LS.get('kp.musicVol',0.6);
KPC.musicTrack=()=>{if(!KPC.music)return null;try{actx=actx||new (window.AudioContext||window.webkitAudioContext)();if(actx.state==='suspended')actx.resume();const src=actx.createBufferSource();src.buffer=KPC.music;src.loop=true;const g=actx.createGain();g.gain.value=KPC.musicVol;const dst=actx.createMediaStreamDestination();src.connect(g);g.connect(dst);src.start();const track=dst.stream.getAudioTracks()[0];return {track,stop(){try{src.stop();}catch(e){}track.stop();}};}catch(e){return null;}};
KPC.loadMusic=async file=>{if(!file)return;try{actx=actx||new (window.AudioContext||window.webkitAudioContext)();const buf=await file.arrayBuffer();KPC.music=await actx.decodeAudioData(buf);KPC.musicName=file.name;toast('Soundtrack loaded: '+file.name+' — it will loop under exported videos','ok');refreshMusic();}catch(e){toast('Could not read that audio file','bad');}};
function musicHTML(){return `<div class="kp-mus"><b>🎵 Video soundtrack (optional)</b><br><small class="muted">Pick an MP3 to loop under every MP4 you export (Make, Inspect, lessons and case studies). It stays for this visit only; nothing is uploaded.</small><div class="row" style="margin-top:6px;align-items:center;gap:8px"><label class="btn">Choose MP3…<input type="file" accept="audio/mpeg,audio/mp3,audio/*" class="kp-musfile" hidden></label><span class="kp-musname">${KPC.music?'▶ '+esc(KPC.musicName):'<span class="muted">No soundtrack — videos are silent</span>'}</span>${KPC.music?'<button class="btn" data-act="kpMusClr">Remove</button>':''}<label>Volume <input type="range" min="0" max="1" step="0.05" value="${KPC.musicVol}" class="kp-musvol" style="width:110px"></label></div></div>`;}
function refreshMusic(){document.querySelectorAll('.kp-musbox').forEach(b=>b.innerHTML=musicHTML());}
document.addEventListener('change',e=>{const t=e.target;if(t.classList&&t.classList.contains('kp-musfile'))KPC.loadMusic(t.files[0]);if(t.classList&&t.classList.contains('kp-musvol')){KPC.musicVol=+t.value;LS.set('kp.musicVol',KPC.musicVol);}});
A.kpMusClr=()=>{KPC.music=null;KPC.musicName='';refreshMusic();toast('Soundtrack removed');};
A.kpMusic=()=>{S.modal('Video soundtrack',`<div class="kp-musbox">${musicHTML()}</div>`,true);};

// ---------- canvas helpers ----------
const W=1280,H=720,Y0=96,VH=420;// visual area y from Y0 to Y0+VH
const C={bg:'#0c1116',panel:'#141b22',line:'#26303a',txt:'#e7ecef',mut:'#8e9aa3',y:'#ffcf1f',g:'#2fbf71',r:'#ef4136',b:'#3d8bfd',o:'#ff8a1f'};
const F=(w,s)=>`${w} ${s}px Barlow,'Segoe UI',Arial,sans-serif`;
const cl=(x,a,b)=>Math.max(a,Math.min(b,x));const ez=t=>t<.5?2*t*t:1-Math.pow(-2*t+2,2)/2;const seg=(k,a,b)=>cl((k-a)/(b-a),0,1);
function wrap(c,t,x,y,w,lh,max){const words=String(t||'').split(/\s+/);let line='',n=0;for(let i=0;i<words.length;i++){const tst=line?line+' '+words[i]:words[i];if(c.measureText(tst).width>w&&line){if(n===max-1){c.fillText(line+'…',x,y+n*lh);return n+1;}c.fillText(line,x,y+n*lh);n++;line=words[i];}else line=tst;}if(line){c.fillText(line,x,y+n*lh);n++;}return n;}
function lines(c,t,w){const words=String(t||'').split(/\s+/);let line='',n=0;for(const wd of words){const tst=line?line+' '+wd:wd;if(c.measureText(tst).width>w&&line){n++;line=wd;}else line=tst;}return n+(line?1:0);}
function rr(c,x,y,w,h,r){c.beginPath();c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath();}
function box(c,x,y,w,h,fill,stroke,r){rr(c,x,y,w,h,r==null?10:r);c.fillStyle=fill;c.fill();if(stroke){c.strokeStyle=stroke;c.lineWidth=2;c.stroke();}}
function ctext(c,t,x,y,font,col,maxW){c.font=font;c.fillStyle=col;c.textAlign='center';if(maxW){const n=lines(c,t,maxW);const lh=parseInt(font.split(' ')[1])*1.15;wrap(c,t,x,y-(n-1)*lh/2,maxW,lh,4);}else c.fillText(t,x,y);c.textAlign='left';}
function arrow(c,x1,y1,x2,y2,col,w){c.strokeStyle=col;c.fillStyle=col;c.lineWidth=w||3;c.beginPath();c.moveTo(x1,y1);c.lineTo(x2,y2);c.stroke();const a=Math.atan2(y2-y1,x2-x1);c.beginPath();c.moveTo(x2,y2);c.lineTo(x2-12*Math.cos(a-.4),y2-12*Math.sin(a-.4));c.lineTo(x2-12*Math.cos(a+.4),y2-12*Math.sin(a+.4));c.closePath();c.fill();}
function rnd(seed){let s=seed%2147483647;if(s<=0)s+=2147483646;return ()=>(s=s*16807%2147483647)/2147483647;}
function gauss(r){return Math.sqrt(-2*Math.log(r()+1e-9))*Math.cos(2*Math.PI*r());}

// ---------- animated visuals (k = 0..1 progress through the step, t = seconds) ----------
const V={};
V.text=(c,v,k)=>{const a=ez(seg(k,0,.25));c.globalAlpha=a;const s=.85+.15*a;c.save();c.translate(W/2,Y0+VH/2);c.scale(s,s);ctext(c,v.big,0,0,F(700,54),C.y,1000);c.restore();c.globalAlpha=1;
 c.strokeStyle=C.y;c.lineWidth=4;const w=600*ez(seg(k,.15,.45));c.beginPath();c.moveTo(W/2-w/2,Y0+VH/2+90);c.lineTo(W/2+w/2,Y0+VH/2+90);c.stroke();};
V.flow=(c,v,k,t)=>{const n=v.steps.length,bw=Math.min(190,(W-120)/n-24),gap=(W-120-bw*n)/Math.max(1,n-1),y=Y0+VH/2-45;
 for(let i=0;i<n;i++){const ap=ez(seg(k,i*.6/n,i*.6/n+.18));if(ap<=0)continue;const x=60+i*(bw+gap);c.globalAlpha=ap;box(c,x,y+(1-ap)*30,bw,90,i===Math.floor(k*n*1.2)%n?'#2a3540':C.panel,C.y);ctext(c,v.steps[i],x+bw/2,y+45+(1-ap)*30,F(600,21),C.txt,bw-16);c.globalAlpha=1;if(i<n-1&&ap>=1)arrow(c,x+bw+4,y+45,x+bw+gap-4,y+45,C.y,3);}
 if(k>.65){const p=(t*.35)%1,tot=n-1;const i=Math.floor(p*tot),f=p*tot-i;const x=60+i*(bw+gap)+bw/2+(bw+gap)*f;c.fillStyle=C.g;c.beginPath();c.arc(x,y+118,9,0,7);c.fill();}
 if(v.label)ctext(c,v.label,W/2,Y0+VH-20,F(600,22),C.mut);};
V.check=(c,v,k)=>{const n=v.items.length,x=W/2-330,lh=Math.min(70,320/n);if(v.label)ctext(c,v.label,W/2,Y0+34,F(700,26),C.mut);
 v.items.forEach((it,i)=>{const ap=seg(k,.08+i*.7/n,.08+i*.7/n+.15);if(!ap)return;const y=Y0+70+i*lh;c.globalAlpha=Math.min(1,ap*2);box(c,x,y,660,lh-12,C.panel,C.line,8);c.globalAlpha=1;
  c.strokeStyle=C.line;c.lineWidth=3;c.strokeRect(x+16,y+(lh-12)/2-14,28,28);if(ap>.5){c.strokeStyle=C.g;c.lineWidth=5;c.beginPath();const q=ez(seg(ap,.5,1));c.moveTo(x+21,y+(lh-12)/2);c.lineTo(x+21+6*Math.min(1,q*2),y+(lh-12)/2+8*Math.min(1,q*2));if(q>.5)c.lineTo(x+27+16*(q-.5)*2,y+(lh-12)/2+8-20*(q-.5)*2);c.stroke();}
  c.font=F(500,24);c.fillStyle=C.txt;c.fillText(it,x+62,y+(lh-12)/2+8);});};
V.bars=(c,v,k)=>{const n=v.items.length,hi=v.hi||Math.max(...v.items.map(x=>x[1]))*1.1,x0=290,w=W-x0-160,bh=Math.min(64,300/n);if(v.label)ctext(c,v.label,W/2,Y0+34,F(700,26),C.mut);
 v.items.forEach((it,i)=>{const y=Y0+70+i*(bh+18),g=ez(seg(k,.05+i*.12,.45+i*.12));c.font=F(500,22);c.fillStyle=C.txt;c.textAlign='right';c.fillText(it[0],x0-16,y+bh/2+8);c.textAlign='left';box(c,x0,y,w,bh,'#1b232b',null,6);box(c,x0,y,Math.max(4,w*cl(it[1]/hi,0,1)*g),bh,i%2?C.b:C.y,null,6);c.font=F(700,24);c.fillStyle=C.txt;c.fillText(String(+(it[1]*g).toFixed(it[1]%1?1:0)),x0+w*cl(it[1]/hi,0,1)*g+12,y+bh/2+9);});};
V.gauge=(c,v,k,t)=>{const cx=W/2,cy=Y0+VH-80,R=230,span=(v.hi-v.lo),lo=v.lo-span*.5,hi=v.hi+span*.5;const ang=x=>Math.PI+cl((x-lo)/(hi-lo),0,1)*Math.PI;
 c.lineWidth=34;c.strokeStyle='#2a333c';c.beginPath();c.arc(cx,cy,R,Math.PI,2*Math.PI);c.stroke();c.strokeStyle=C.r;c.beginPath();c.arc(cx,cy,R,Math.PI,ang(v.lo));c.stroke();c.beginPath();c.arc(cx,cy,R,ang(v.hi),2*Math.PI);c.stroke();c.strokeStyle=C.g;c.beginPath();c.arc(cx,cy,R,ang(v.lo),ang(v.hi));c.stroke();
 const sw=ez(seg(k,.1,.6));const jitter=k>.6?Math.sin(t*7)*span*.015:0;const val=lo+(v.val-lo)*sw+jitter;const a=ang(val);c.strokeStyle=C.txt;c.lineWidth=6;c.beginPath();c.moveTo(cx,cy);c.lineTo(cx+Math.cos(a)*(R-30),cy+Math.sin(a)*(R-30));c.stroke();c.fillStyle=C.y;c.beginPath();c.arc(cx,cy,14,0,7);c.fill();
 c.font=F(500,20);c.fillStyle=C.mut;c.textAlign='center';c.fillText('LSL '+v.lo,cx+Math.cos(ang(v.lo))*(R+50),cy+Math.sin(ang(v.lo))*(R+50));c.fillText('USL '+v.hi,cx+Math.cos(ang(v.hi))*(R+50),cy+Math.sin(ang(v.hi))*(R+50));
 const ok=v.val>=v.lo&&v.val<=v.hi;c.font=F(700,44);c.fillStyle=k>.6?(ok?C.g:C.r):C.txt;c.fillText((k>.6?v.val:val.toFixed((String(v.val).split('.')[1]||'').length)).toString()+' '+(v.unit||''),cx,cy-70);if(k>.65){c.font=F(700,26);c.fillText(ok?'✓ IN TOLERANCE':'✗ OUT OF TOLERANCE',cx,cy+40);}c.font=F(600,22);c.fillStyle=C.mut;c.fillText(v.label||'',cx,Y0+30);c.textAlign='left';};
V.spc=(c,v,k)=>{const x0=120,x1=W-120,yc=Y0+VH/2+10,s=50,N=25;const r=rnd(7);const pts=[];for(let i=0;i<N;i++){let y=gauss(r)*.55;if(v.sc==='trend'&&i>12)y+=(i-12)*.22;if(v.sc==='shift'&&i>13)y+=1.3;if(v.sc==='outlier'&&i===17)y=3.6;pts.push(y);}
 c.font=F(600,20);[[3,'UCL',C.r],[0,'CL',C.g],[-3,'LCL',C.r]].forEach(([z,n,col])=>{c.strokeStyle=col;c.setLineDash(z?[10,8]:[]);c.lineWidth=2;c.beginPath();c.moveTo(x0,yc-z*s);c.lineTo(x1,yc-z*s);c.stroke();c.setLineDash([]);c.fillStyle=col;c.fillText(n,x1+10,yc-z*s+7);});
 const m=Math.floor(ez(seg(k,0,.8))*N);c.strokeStyle=C.b;c.lineWidth=3;c.beginPath();for(let i=0;i<m;i++){const x=x0+i*(x1-x0)/(N-1),y=yc-pts[i]*s;i?c.lineTo(x,y):c.moveTo(x,y);}c.stroke();
 for(let i=0;i<m;i++){const x=x0+i*(x1-x0)/(N-1),y=yc-pts[i]*s;const bad=Math.abs(pts[i])>3||(v.sc==='trend'&&i>17)||(v.sc==='shift'&&i>20);c.fillStyle=bad?C.r:C.txt;c.beginPath();c.arc(x,y,bad?8:6,0,7);c.fill();}
 ctext(c,v.label||'',W/2,Y0+26,F(600,22),C.mut);if(k>.85){const msg={stable:'In control — leave the process alone',trend:'Trend: 6+ points rising — investigate',shift:'Shift: 8+ points one side of centre — investigate',outlier:'Point beyond the limit — stop and react'}[v.sc];ctext(c,msg,W/2,Y0+VH-12,F(700,26),v.sc==='stable'?C.g:C.r);}};
V.cap=(c,v,k)=>{const x0=140,x1=W-140,yb=Y0+VH-50,span=(v.usl-v.lsl)*1.6,lo=(v.lsl+v.usl)/2-span/2;const X=x=>x0+(x-lo)/span*(x1-x0);const pk=1/(v.sd*Math.sqrt(2*Math.PI));const hs=(VH-120)/pk;
 c.strokeStyle=C.line;c.lineWidth=2;c.beginPath();c.moveTo(x0,yb);c.lineTo(x1,yb);c.stroke();const g=ez(seg(k,.05,.6));c.beginPath();c.moveTo(X(lo),yb);for(let i=0;i<=200;i++){const x=lo+span*i/200;const y=Math.exp(-((x-v.mu)**2)/(2*v.sd*v.sd))*pk*hs*g;c.lineTo(X(x),yb-y);}c.lineTo(X(lo+span),yb);c.closePath();c.fillStyle='rgba(61,139,253,.35)';c.fill();c.strokeStyle=C.b;c.lineWidth=3;c.stroke();
 [[v.lsl,'LSL'],[v.usl,'USL']].forEach(([x,n])=>{c.strokeStyle=C.r;c.lineWidth=3;c.beginPath();c.moveTo(X(x),Y0+50);c.lineTo(X(x),yb);c.stroke();c.font=F(700,22);c.fillStyle=C.r;c.fillText(n+' '+x,X(x)-30,Y0+44);});
 const cp=(v.usl-v.lsl)/(6*v.sd),cpk=Math.min(v.usl-v.mu,v.mu-v.lsl)/(3*v.sd);if(k>.6){ctext(c,`Cp ${cp.toFixed(2)}   ·   Cpk ${cpk.toFixed(2)}   ·   ${cpk>=1.33?'capable':'not capable'}`,W/2,yb+38,F(700,28),cpk>=1.33?C.g:C.r);}ctext(c,v.label||'',W/2,Y0+20,F(600,20),C.mut);};
V.sample=(c,v,k,t)=>{const N=v.n,cols=Math.ceil(Math.sqrt(N*2.4)),rows=Math.ceil(N/cols),sz=Math.min(34,(W-200)/cols,(VH-110)/rows),x0=W/2-cols*sz/2,y0=Y0+50;const r=rnd(11);const pick=new Set();while(pick.size<Math.min(v.k,N))pick.add(Math.floor(r()*N));
 const defs=new Set((v.def||[]).filter(i=>pick.has(i)||true));const ps=[...pick];const showPick=seg(k,.15,.55),showDef=k>.6;
 for(let i=0;i<N;i++){const x=x0+(i%cols)*sz,y=y0+Math.floor(i/cols)*sz;const isP=pick.has(i)&&ps.indexOf(i)/ps.length<showPick;const isD=showDef&&isP&&(v.def||[]).includes(ps.indexOf(i));c.fillStyle=isD?C.r:isP?C.y:'#3a4650';c.beginPath();c.arc(x+sz/2,y+sz/2,sz*.36,0,7);c.fill();}
 const nd=Math.min((v.def||[]).filter(d=>d<ps.length).length,ps.length);ctext(c,`${N} in lot · ${v.k} sampled`+(showDef?` · ${nd} defective · Ac=${v.ac}`:''),W/2,Y0+30,F(600,24),C.mut);
 if(k>.75)ctext(c,nd<=v.ac?'✓ ACCEPT LOT':'✗ REJECT LOT — '+(v.label||'hold & contain'),W/2,Y0+VH-10,F(700,30),nd<=v.ac?C.g:C.r);};
V.sign=(c,v,k)=>{const kind=v.kind||'warning';const s=ez(seg(k,0,.3));const w=640*s,h=300*s,x=W/2-w/2,y=Y0+VH/2-h/2;if(s<.05)return;
 const hdr={danger:['DANGER',C.r,'#fff'],warning:['WARNING',C.o,'#111'],caution:['CAUTION',C.y,'#111'],notice:['NOTICE',C.b,'#fff'],prohibit:['PROHIBITED',C.r,'#fff']}[kind]||['NOTICE',C.b,'#fff'];
 box(c,x,y,w,h,'#f8f8f4','#111',14);rr(c,x+8,y+8,w-16,h*.3,10);c.fillStyle=hdr[1];c.fill();c.save();c.translate(W/2,y+h*.15+12*s);c.scale(s,s);ctext(c,'⚠ '+hdr[0],0,6,F(800,48),hdr[2]);c.restore();
 c.save();c.translate(W/2,y+h*.65);c.scale(s,s);ctext(c,v.text,0,0,F(800,40),'#111',560);c.restore();if(k>.4&&Math.floor(k*12)%2===0){c.strokeStyle=hdr[1];c.lineWidth=6;rr(c,x-10,y-10,w+20,h+20,18);c.stroke();}};
V.pareto=(c,v,k)=>{const it=[...v.items].sort((a,b)=>b[1]-a[1]),tot=it.reduce((a,b)=>a+b[1],0),n=it.length,x0=150,x1=W-150,y1=Y0+VH-60,y0=Y0+60,bw=(x1-x0)/n;let cum=0;const pts=[];
 it.forEach((d,i)=>{const g=ez(seg(k,i*.08,.35+i*.08));const h=(y1-y0)*d[1]/it[0][1]*g;c.fillStyle=i<2?C.y:'#5b6670';c.fillRect(x0+i*bw+10,y1-h,bw-20,h);c.font=F(500,20);c.fillStyle=C.txt;c.textAlign='center';c.fillText(d[0],x0+i*bw+bw/2,y1+28);c.fillText(d[1],x0+i*bw+bw/2,y1-h-8);c.textAlign='left';cum+=d[1];pts.push([x0+i*bw+bw/2,y1-(y1-y0)*cum/tot]);});
 const m=Math.floor(seg(k,.5,.9)*n+.001);c.strokeStyle=C.r;c.lineWidth=3;c.beginPath();pts.slice(0,m).forEach((p,i)=>i?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1]));c.stroke();pts.slice(0,m).forEach(p=>{c.fillStyle=C.r;c.beginPath();c.arc(p[0],p[1],6,0,7);c.fill();});
 ctext(c,(v.label||'')+(k>.9?' — fix the top two first (≈'+Math.round((it[0][1]+it[1][1])/tot*100)+' %)':''),W/2,Y0+30,F(600,22),k>.9?C.y:C.mut);};
V.fish=(c,v,k)=>{const x0=120,x1=W-300,yc=Y0+VH/2;const g=ez(seg(k,0,.25));c.strokeStyle=C.txt;c.lineWidth=5;c.beginPath();c.moveTo(x0,yc);c.lineTo(x0+(x1-x0)*g,yc);c.stroke();if(g>=1){box(c,x1+10,yc-50,240,100,'#3a1a18',C.r,10);ctext(c,v.head,x1+130,yc+8,F(700,24),C.txt,220);}
 v.cats.forEach((ct,i)=>{const ap=ez(seg(k,.25+i*.12,.4+i*.12));if(!ap)return;const up=i%2===0,bx=x0+80+Math.floor(i/2)*((x1-x0-80)/Math.ceil(v.cats.length/2)),ex=bx+120,ey=yc,sy=up?yc-160:yc+160;c.strokeStyle=C.b;c.lineWidth=3;c.beginPath();c.moveTo(bx,sy);c.lineTo(bx+(ex-bx)*ap,sy+(ey-sy)*ap);c.stroke();
  ctext(c,ct[0],bx,sy+(up?-14:30),F(700,24),C.y);ct[1].forEach((s,j)=>{if(ap<1)return;const f=(j+1)/(ct[1].length+1),px=bx+(ex-bx)*f,py=sy+(ey-sy)*f;c.strokeStyle='#5b6670';c.lineWidth=2;c.beginPath();c.moveTo(px-70,py);c.lineTo(px,py);c.stroke();c.font=F(500,18);c.fillStyle=C.txt;c.textAlign='right';c.fillText(s,px-74,py+6);c.textAlign='left';});});};
V.pyramid=(c,v,k)=>{const L_=['Elimination','Substitution','Engineering controls','Administrative controls','PPE'],n=5,top=Y0+40,h=(VH-60)/n;L_.forEach((t,i)=>{const ap=ez(seg(k,i*.1,.2+i*.1));const wTop=180+i*150,wBot=180+(i+1)*150,y=top+i*h;c.globalAlpha=ap;c.beginPath();c.moveTo(W/2-wTop/2,y);c.lineTo(W/2+wTop/2,y);c.lineTo(W/2+wBot/2,y+h-6);c.lineTo(W/2-wBot/2,y+h-6);c.closePath();
 const hl=i===(v.hi||0)&&k>.55;c.fillStyle=hl?C.y:['#2fbf71','#5fc878','#3d8bfd','#ff8a1f','#ef4136'][i];c.fill();ctext(c,t,W/2,y+h/2+8,F(700,24),hl?'#111':'#fff');c.globalAlpha=1;});
 ctext(c,'Most effective',W/2+520,top+20,F(500,18),C.mut);ctext(c,'Least effective',W/2+520,top+VH-80,F(500,18),C.mut);arrow(c,W/2+520,top+VH-100,W/2+520,top+40,C.mut,2);};
V.ppe=(c,v,k)=>{const ic={hat:['⛑️','Hard hat'],glasses:['🥽','Safety glasses'],ear:['🎧','Hearing protection'],gloves:['🧤','Gloves'],boots:['🥾','Safety boots'],vest:['🦺','Hi-vis vest'],mask:['😷','Respirator'],face:['🛡️','Face shield'],harness:['🪢','Harness'],apron:['🥼','Apron']};const n=v.items.length,bw=Math.min(180,(W-100)/n);
 v.items.forEach((id,i)=>{const ap=ez(seg(k,i*.1,.2+i*.1));const x=W/2-n*bw/2+i*bw+bw/2,y=Y0+VH/2;c.globalAlpha=ap;box(c,x-bw/2+8,y-110,bw-16,210,C.panel,k>.7?C.g:C.line,12);c.font=F(400,72);c.textAlign='center';c.fillText((ic[id]||['❔'])[0],x,y+(1-ap)*30);ctext(c,(ic[id]||[0,id])[1],x,y+70,F(600,20),C.txt,bw-24);c.globalAlpha=1;});
 ctext(c,v.label||'',W/2,Y0+30,F(600,22),C.mut);};
V.zone=(c,v,k,t)=>{const x0=100,x1=W-100,y0=Y0+50,y1=Y0+VH-40;box(c,x0,y0,x1-x0,y1-y0,'#1a2128',C.line,6);const wy=y0+(y1-y0)*.72;c.fillStyle='rgba(47,191,113,.25)';c.fillRect(x0,wy,x1-x0,60);c.strokeStyle=C.g;c.setLineDash([16,10]);c.lineWidth=3;c.strokeRect(x0,wy,x1-x0,60);c.setLineDash([]);
 c.fillStyle='rgba(255,207,31,.15)';c.fillRect(x0,y0+40,x1-x0,140);c.strokeStyle=C.y;c.lineWidth=3;c.strokeRect(x0,y0+40,x1-x0,140);if(k>.3){c.fillStyle='#d9d9d9';for(let x=x0+20;x<x1-20;x+=50)c.fillRect(x,wy-14,30,10);}
 const fx=x0+((t*120)%(x1-x0+200))-100;c.fillStyle=C.y;c.fillRect(fx,y0+80,90,56);c.fillStyle='#222';c.fillRect(fx+70,y0+70,8,70);c.fillStyle='#3d8bfd';c.beginPath();c.arc(fx+20,y0+60+Math.sin(t*8)*2,6,0,7);c.fill();
 const px=x1-((t*45)%(x1-x0));c.fillStyle=C.o;c.beginPath();c.arc(px,wy+30,12,0,7);c.fill();c.fillStyle='#c69a7a';c.beginPath();c.arc(px,wy+12,8,0,7);c.fill();
 ctext(c,'Vehicle route',x0+120,y0+30,F(600,20),C.y);ctext(c,'Pedestrian walkway',x0+130,wy+90,F(600,20),C.g);if(k>.3)ctext(c,'Physical barrier',x1-150,wy-22,F(600,18),C.txt);ctext(c,v.label||'',W/2,Y0+24,F(600,22),C.mut);};
V.loto=(c,v,k,t)=>{const st=['Prepare','Notify','Shut down','Isolate energy','Lock & tag','Verify zero energy'],n=st.length,bw=(W-120)/n;const cur=Math.min(n-1,Math.floor(ez(seg(k,0,.85))*n));st.forEach((s,i)=>{const x=60+i*bw;box(c,x+6,Y0+40,bw-12,80,i<cur?'#183a28':i===cur?'#3a3418':C.panel,i===(v.hi||0)?C.y:C.line,10);ctext(c,(i+1)+'. '+s,x+bw/2,Y0+88,F(600,20),C.txt,bw-24);});
 const cx=W/2,cy=Y0+290;box(c,cx-140,cy-90,280,180,'#2a333c',C.line,12);c.fillStyle=cur>=3?C.r:C.g;c.fillRect(cx-20,cy-60,40,90);ctext(c,cur>=3?'OFF':'ON',cx,cy+60,F(700,22),C.txt);
 if(cur>=4){c.strokeStyle=C.r;c.lineWidth=10;c.beginPath();c.arc(cx+110,cy-40,22,Math.PI,0);c.stroke();box(c,cx+80,cy-40,60,50,C.r,null,6);box(c,cx+150,cy-50,90,120,'#f8f8f4','#111',4);ctext(c,'DO NOT',cx+195,cy-14,F(800,16),C.r);ctext(c,'OPERATE',cx+195,cy+6,F(800,16),C.r);}
 if(cur>=5)ctext(c,'Try-start: nothing moves ✓',cx,cy+130,F(700,24),C.g);};
V.tri=(c,v,k)=>{const cx=W/2,cy=Y0+VH/2+30,R=170;const P=[0,1,2].map(i=>[cx+R*Math.cos(-Math.PI/2+i*2*Math.PI/3),cy+R*Math.sin(-Math.PI/2+i*2*Math.PI/3)]);const brk=k>.6;
 for(let i=0;i<3;i++){const a=P[i],b=P[(i+1)%3];const g=ez(seg(k,i*.12,.12+i*.12));c.strokeStyle=brk&&i===1?'#5b6670':C.o;c.lineWidth=12;c.setLineDash(brk&&i===1?[14,12]:[]);c.beginPath();c.moveTo(a[0],a[1]);c.lineTo(a[0]+(b[0]-a[0])*g,a[1]+(b[1]-a[1])*g);c.stroke();c.setLineDash([]);}
 v.items.forEach((t,i)=>{const p=P[i],dx=p[0]-cx,dy=p[1]-cy;ctext(c,t,p[0]+dx*.35,p[1]+dy*.35+8,F(700,24),C.txt);});if(!brk){c.font=F(400,60);c.textAlign='center';c.fillText('🔥',cx,cy+20);c.textAlign='left';}ctext(c,brk?(v.label||'Remove one side — no fire'):'',W/2,Y0+VH-4,F(700,26),C.g);};

// ---------- incident scene for case studies ----------
function hazardOf(cs){const s=(cs.t+' '+cs.tl.join(' ')).toLowerCase();if(/collapse|tornado|snow|walkway|capsize|sank|sinks|overturn|derail|rack/.test(s))return 'collapse';if(/explo|detonat|blast|blew/.test(s))return 'explosion';if(/toxic|gas cloud|ammonia|dioxin|isocyanate|carbon monoxide|\bco\b|plume|methane|vapour cloud|vapor cloud/.test(s))return 'gas';if(/spill|leak|overflow|flood|oil/.test(s))return 'spill';if(/fire|burn|flame/.test(s))return 'fire';if(/fall|struck|crush|entangle|tip/.test(s))return 'impact';return cs.tag==='q'?'defect':'fire';}
function scene(c,cs,stage,k,t){const gy=Y0+VH-50;c.fillStyle='#10161c';c.fillRect(60,Y0+20,W-120,VH-20);c.fillStyle='#1f2a22';c.fillRect(60,gy,W-120,50);const hz=hazardOf(cs);const r=rnd(cs.t.length*31);
 const isWh=cs.p==='dc'||/warehouse|depot|storage|distribution|silo|elevator|tank/i.test(cs.t);
 // buildings
 const bx=[[180,190,'#3a4650'],[420,250,'#46525c'],[720,210,'#3a4650'],[960,160,'#46525c']];const shake=stage===2&&hz!=='defect'&&hz!=='spill'?Math.sin(t*40)*(1-k)*6:0;
 bx.forEach(([x,h,col],i)=>{let hh=h;if(hz==='collapse'&&stage===2&&i===1)hh=h*(1-.65*ez(k));c.fillStyle=col;c.fillRect(x+shake,gy-hh,180,hh);c.fillStyle='#2a333c';if(isWh){for(let j=0;j<3;j++)c.fillRect(x+20+j*55,gy-46,40,46);}else{for(let j=0;j<4;j++)c.fillRect(x+16+j*42,gy-hh+30,26,20);c.fillStyle='#5b6670';c.fillRect(x+140,gy-hh-70,22,70);}});
 if(isWh){c.fillStyle='#c9a227';c.fillRect(620+((t*40)%200),gy-26,46,20);c.fillStyle='#222';c.fillRect(658+((t*40)%200),gy-46,5,40);}
 // stage 0 normal (people working), stage 1 warning signs, stage 2 event
 for(let i=0;i<6;i++){const px=200+i*160+Math.sin(t*1.5+i)*20;const run=stage===2&&hz!=='defect';c.fillStyle=C.o;c.fillRect(px+(run?k*i*30:0),gy-30,10,26);c.fillStyle='#c69a7a';c.beginPath();c.arc(px+5+(run?k*i*30:0),gy-36,6,0,7);c.fill();}
 if(stage>=1){const blink=Math.floor(t*3)%2;c.fillStyle=blink?C.y:'#5b4a10';c.beginPath();c.arc(510,gy-270,12,0,7);c.fill();if(stage===1){ctext(c,'⚠',510,gy-292,F(700,30),C.y);}}
 const ex=510,ey=gy-140;
 if(stage===2){if(hz==='fire'||hz==='explosion'){const n=60;for(let i=0;i<n;i++){const a=r()*Math.PI*2,sp=r();const rad=(hz==='explosion'?380:160)*ez(k)*sp;const fy=hz==='fire'?-(r()*k*200):0;c.fillStyle=`rgba(${255},${Math.floor(80+r()*150)},20,${.8*(1-sp*.5)})`;c.beginPath();c.arc(ex+Math.cos(a)*rad*(hz==='fire'?.5:1),ey+Math.sin(a)*rad*(hz==='fire'?.3:1)+fy,10+r()*26*(1-k*.3),0,7);c.fill();}
   for(let i=0;i<20;i++){c.fillStyle=`rgba(60,60,60,${.5*k})`;c.beginPath();c.arc(ex+(r()-.5)*400*k,ey-120-r()*200*k,40+r()*40,0,7);c.fill();}
   if(hz==='explosion'&&k<.2){c.fillStyle=`rgba(255,255,220,${1-k*5})`;c.fillRect(60,Y0+20,W-120,VH-20);}}
  if(hz==='gas'){for(let i=0;i<40;i++){c.fillStyle=`rgba(170,210,90,${.35*(1-r()*.5)})`;c.beginPath();c.arc(ex+r()*700*ez(k)-60,ey+20-r()*160,30+r()*50,0,7);c.fill();}}
  if(hz==='spill'){c.fillStyle='rgba(20,20,20,.85)';c.beginPath();c.ellipse(ex+120,gy+18,40+600*ez(k),16+10*k,0,0,7);c.fill();c.fillStyle='rgba(60,80,120,.35)';c.fillRect(60,gy+30,W-120,20);}
  if(hz==='collapse'){for(let i=0;i<30;i++){c.fillStyle='#5b6670';c.fillRect(420+r()*180,gy-200*(1-ez(k))*r()-10,14+r()*20,10+r()*12);}c.fillStyle=`rgba(150,140,120,${.5*k})`;c.beginPath();c.arc(510,gy-40,140*k,0,7);c.fill();}
  if(hz==='impact'){c.fillStyle=C.r;c.font=F(800,60);c.textAlign='center';c.fillText('✱',ex+40,gy-60-k*20);c.textAlign='left';}
  if(hz==='defect'){for(let i=0;i<14;i++){const x=180+i*68,bad=i%4===1;c.fillStyle=bad&&k>.3?C.r:'#9aa7b1';c.fillRect(x,gy-20,40,16);if(bad&&k>.3){c.fillStyle=C.r;c.font=F(700,22);c.fillText('✗',x+12,gy-28);}}ctext(c,'Defects reach the customer',W/2,Y0+60,F(700,26),C.r);}}
 // vignette
 c.fillStyle='rgba(0,0,0,.15)';c.fillRect(60,Y0+20,W-120,VH-20);}
function whys(c,cs,k){const n=cs.wy.length,lh=Math.min(74,(VH-30)/n);cs.wy.forEach((w,i)=>{const ap=ez(seg(k,i*.8/n,i*.8/n+.15));if(!ap)return;const y=Y0+20+i*lh,x=80+i*28;c.globalAlpha=ap;box(c,x,y,W-160-i*28,lh-10,i===n-1?'#3a1a18':C.panel,i===n-1?C.r:C.line,8);c.font=F(700,22);c.fillStyle=C.y;c.fillText('WHY '+(i+1),x+14,y+lh/2);c.font=F(500,20);c.fillStyle=C.txt;wrap(c,w,x+110,y+lh/2-6+(lines(c,w,W-300-i*28)>1?-8:4),W-300-i*28,22,2);c.globalAlpha=1;});}
function cheese(c,cs,k,t){const n=cs.b.length,x0=180,x1=W-200,dx=(x1-x0)/(n-1||1),cy=Y0+VH/2;for(let i=0;i<n;i++){const x=x0+i*dx;c.fillStyle='#e8c35a';rr(c,x-18,cy-150,36,300,10);c.fill();c.fillStyle='#10161c';const r=rnd(i*7+3);for(let j=0;j<3;j++){c.beginPath();c.ellipse(x,cy-110+r()*220,10,16,0,0,7);c.fill();}c.beginPath();c.ellipse(x,cy,11,18,0,0,7);c.fill();ctext(c,cs.b[i],x,cy+190,F(600,18),C.txt,dx-10);}
 const p=ez(seg(k,.1,.8));const ax=60+(x1+150-60)*p;arrow(c,60,cy,ax,cy,C.r,6);if(k>.8)ctext(c,'Hazard ➜ harm: every barrier had a hole at the same time',W/2,Y0+30,F(700,26),C.r);else ctext(c,'Barriers that should have stopped it',W/2,Y0+30,F(600,24),C.mut);}

// ---------- story building ----------
function header(c,kind,title,sub,i,n){c.fillStyle=C.bg;c.fillRect(0,0,W,H);c.fillStyle='#0f1418';c.fillRect(0,0,W,84);c.fillStyle=C.y;c.fillRect(0,84,W,3);c.font=F(600,18);c.fillStyle=C.mut;c.fillText(kind,28,30);c.font=F(700,32);c.fillStyle=C.txt;wrap(c,title,28,66,W-300,34,1);c.font=F(700,20);c.fillStyle=C.y;c.textAlign='right';c.fillText('MANUFACTURING POINT',W-28,30);c.fillStyle=C.mut;c.font=F(500,18);c.fillText(sub||'',W-28,60);c.textAlign='left';
 const dw=(W-56)/n;for(let j=0;j<n;j++){c.fillStyle=j<i?C.g:j===i?C.y:'#3a4650';c.fillRect(28+j*dw,H-14,Math.max(2,dw-4),6);}}
function vNarr(v){if(!v)return'';const L=v.label?v.label+'. ':'';const J=(a,sep)=>(a||[]).join(sep||', ');try{switch(v.v){
 case 'flow':return L+'The steps: '+J(v.steps,', then ')+'.';
 case 'check':return L+'Checklist: '+J(v.items,'; ')+'.';
 case 'text':return v.big?v.big+'.':'';
 case 'bars':return L+(v.items||[]).map(x=>x[0]+', '+x[1]).join('; ')+'.';
 case 'gauge':return L+'Reading '+v.val+' '+(v.unit||'')+', limits '+v.lo+' to '+v.hi+(v.val>=v.lo&&v.val<=v.hi?'. In tolerance.':'. Out of tolerance.');
 case 'spc':return L;
 case 'sample':return L+'Sample of '+v.n+', '+(v.def||[]).length+' defect'+((v.def||[]).length===1?'':'s')+' found, accept number '+v.ac+'.';
 case 'cap':return L+'Mean '+v.mu+', specification limits '+v.lsl+' to '+v.usl+'.';
 case 'sign':return (v.kind||'')+' sign: '+(v.text||'')+'.';
 case 'fish':return 'Fishbone for '+v.head+'. '+(v.cats||[]).map(c=>c[0]+': '+J(c[1])).join('. ')+'.';
 case 'pareto':return L+(v.items||[]).map(x=>x[0]+', '+x[1]).join('; ')+'.';
 case 'ppe':return L+'Required: '+J(v.items)+'.';
 case 'tri':return L+J(v.items,', ')+'.';
 default:return v.label?v.label+'.':'';}}catch(e){return'';}}
function caption(c,txt,k,narr){if(window.KPN&&KPN.on&&P&&P.story&&P.play)KPN.cap(narr||txt);const a=Math.min(1,k*6);c.globalAlpha=a;c.fillStyle='rgba(15,20,24,.96)';c.fillRect(0,Y0+VH+12,W,H-(Y0+VH+12)-22);c.fillStyle=C.y;c.fillRect(0,Y0+VH+12,6,H-(Y0+VH+12)-22);c.font=F(500,25);c.fillStyle=C.txt;wrap(c,txt,30,Y0+VH+48,W-60,31,5);c.globalAlpha=1;}
const durFor=t=>cl(4+String(t).split(/\s+/).length*.33,6,16);
function lessonStory(kind,i){const set=kind==='q'?L.Q:L.S,ls=set[i],label=(kind==='q'?'QUALITY LESSON ':'SAFETY LESSON ')+(i+1)+' / '+set.length;const n=ls.s.length+2;const st=S.st[ls.st];const where=st?ls.st+' · '+st.def.n:'';
 const sc=[{dur:4,st:ls.st,draw(c,k){header(c,label,ls.t,where,0,n);ctext(c,kind==='q'?'📏':'🦺',W/2,Y0+150,F(400,120),'#fff');ctext(c,ls.t,W/2,Y0+290,F(700,52),C.y,1000);ctext(c,where?'Seen at '+where:'Manufacturing Point campus',W/2,Y0+360,F(500,24),C.mut);caption(c,'In this lesson: '+ls.s.map((x,j)=>(j+1)+') '+x.c.split(/[.:]/)[0]).join('  '),k,(kind==='q'?'Quality lesson ':'Safety lesson ')+(i+1)+'. '+ls.t+'. '+(where?'Seen at '+where+'. ':'')+'In this lesson: '+ls.s.map((x,j)=>(j+1)+', '+x.c.split(/[.:]/)[0]).join('. ')+'.');}}];
 ls.s.forEach((s,j)=>sc.push({dur:durFor(s.c),st:ls.st,draw(c,k,t){header(c,label,ls.t,where,j+1,n);(V[s.v.v]||V.text)(c,s.v,k,t);caption(c,s.c,k,s.c+' '+vNarr(s.v));}}));
 sc.push({dur:5,draw(c,k){header(c,label,ls.t,where,n-1,n);ctext(c,'Key points',W/2,Y0+50,F(700,30),C.y);ls.s.forEach((s,j)=>{const ap=seg(k,j*.2,.2+j*.2);c.globalAlpha=ap;box(c,120,Y0+90+j*100,W-240,84,C.panel,C.line,10);c.font=F(500,21);c.fillStyle=C.txt;wrap(c,'✓ '+s.c,140,Y0+124+j*100,W-280,24,2);c.globalAlpha=1;});caption(c,'Lesson complete. Use ◀ ▶ to review, or ⏺ to save this lesson as an MP4.',k,'Key points. '+ls.s.map((x,j)=>(j+1)+', '+x.c.split(/(?<=[.!?])\s/)[0]).join(' ')+' Lesson complete.');}});
 return {title:ls.t,file:'manufacturing-'+(kind==='q'?'quality':'safety')+'-lesson-'+String(i+1).padStart(2,'0'),sc};}
function caseStory(set,i){const cs=(set==='CP'?L.CP:L.CW)[i];const kind=(set==='CP'?'PLANT CASE STUDY ':'WAREHOUSE CASE STUDY ')+(i+1)+' / 50';const sub=(cs.y?cs.y+' · ':'')+cs.pl;const n=8;const real=!!cs.y;
 const sc=[{dur:6,draw(c,k){header(c,kind,cs.t,sub,0,n);ctext(c,cs.tag==='q'?'🔍':'🚨',W/2,Y0+130,F(400,110),'#fff');ctext(c,cs.t,W/2,Y0+260,F(700,46),C.y,1100);ctext(c,real?'Based on a real event · '+sub:'Composite case built from common incident patterns',W/2,Y0+330,F(500,24),C.mut);
  caption(c,(real?'A simplified training summary of a real-world incident, written to show which quality and safety controls matter. Details are shortened; see the official investigation reports for the full facts.':'This is not one specific event. It combines patterns that investigators report again and again, so you can practise the root-cause method.'),k,(set==='CP'?'Plant case study ':'Warehouse case study ')+(i+1)+'. '+cs.t+'. '+sub+'. '+(real?'A simplified training summary of a real incident.':'A composite case built from common incident patterns.'));}}];
 cs.tl.forEach((e,j)=>sc.push({dur:durFor(e)+1,draw(c,k,t){header(c,kind,cs.t,sub,1+j,n);scene(c,cs,j,k,t);ctext(c,['BEFORE','WARNING SIGNS','THE EVENT'][j],W/2,Y0+58,F(800,30),[C.g,C.y,C.r][j]);caption(c,(j+1)+'. '+e,k,['Before.','Warning signs.','The event.'][j]+' '+e);}}));
 sc.push({dur:Math.max(10,cs.wy.length*3.2),draw(c,k){header(c,kind,cs.t,sub,4,n);whys(c,cs,k);caption(c,'Root-cause analysis — 5 Whys. Keep asking why until you reach a cause the organisation controls: a system, not a person.',k,'Root cause analysis, five whys. '+cs.wy.map((w,j)=>(j+1)+'. '+w.replace(/\.$/,'')+'.').join(' ')+' The root cause: '+String(cs.wy[cs.wy.length-1]).replace(/^.*\?\s*/,'').replace(/\.$/,'')+'.');}});
 sc.push({dur:9,draw(c,k,t){header(c,kind,cs.t,sub,5,n);cheese(c,cs,k,t);caption(c,'Swiss-cheese model: these barriers should each have stopped it. Accidents happen when the holes in several barriers line up.',k,'Swiss cheese model. These barriers should each have stopped it: '+cs.b.join('; ')+'. Accidents happen when the holes in several barriers line up.');}});
 sc.push({dur:Math.max(9,cs.le.length*3),draw(c,k){header(c,kind,cs.t,sub,6,n);V.check(c,{items:cs.le,label:'Lessons — the controls that prevent a repeat'},k);caption(c,'Investigation findings turned into controls: '+cs.le.join('; ')+'.',k,'Lessons, the controls that prevent a repeat: '+cs.le.join('; ')+'.');}});
 sc.push({dur:6,draw(c,k){header(c,kind,cs.t,sub,7,n);ctext(c,cs.tag==='q'?'Quality controls protect people too.':'Safety controls only work if they are maintained, tested and respected.',W/2,Y0+VH/2,F(700,36),C.y,1000);caption(c,'Ask: which of these barriers exist at your station today, and when were they last checked?',k);}});
 return {title:cs.t,file:'manufacturing-'+(set==='CP'?'plant':'warehouse')+'-case-'+String(i+1).padStart(2,'0'),sc,plant:cs.p};}

// ---------- player overlay ----------
const css=document.createElement('style');css.textContent=`
#kp-story{position:fixed;inset:0;z-index:300;background:#05080bcc;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;padding:10px}#kp-story[hidden]{display:none}
#kp-story canvas{max-width:100%;max-height:calc(100vh - 90px);aspect-ratio:16/9;background:#0c1116;border-radius:10px;box-shadow:0 10px 40px #000a}
#kp-story .bar{display:flex;gap:6px;flex-wrap:wrap;justify-content:center}#kp-story .bar button,#kp-guide button{min-height:44px;min-width:44px;font:600 15px Barlow,sans-serif;background:#141b22;color:#e7ecef;border:1px solid #26303a;border-radius:8px;padding:6px 12px;cursor:pointer}
#kp-story .bar button:hover,#kp-guide button:hover{border-color:#ffcf1f}#kp-story .bar .rec{background:#7a1510;border-color:#a3241c}
#kp-guide{position:fixed;left:50%;bottom:56px;transform:translateX(-50%);z-index:90;width:min(760px,96vw);background:#0f1418f2;border:1px solid #26303a;border-top:3px solid #2fbf71;border-radius:10px;padding:10px 14px;color:#e7ecef;font:15px Barlow,sans-serif;box-shadow:0 6px 24px #0009}#kp-guide[hidden]{display:none}
#kp-guide h4{margin:0 0 2px;color:#2fbf71;font-size:13px;letter-spacing:.06em}#kp-guide h3{margin:0 0 4px;font-size:19px}#kp-guide p{margin:4px 0;max-height:96px;overflow:auto}#kp-guide .row{display:flex;gap:6px;flex-wrap:wrap;margin-top:6px}
body.kp-guiding #hud,body.kp-guiding #panel,body.kp-guiding #kp-ctl{display:none!important}
#kp-ride{position:fixed;top:70px;left:50%;transform:translateX(-50%);z-index:41;background:#1f7a4dee;color:#fff;font:600 16px Barlow,sans-serif;padding:8px 16px;border-radius:20px;pointer-events:none}#kp-ride[hidden]{display:none}
.kp-cases{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:6px}.kp-cases .btn{text-align:left;min-height:58px}
.kp-les{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:6px}.kp-les .btn{text-align:left;min-height:52px}
.kp-focus{outline:3px solid #ffcf1f!important;outline-offset:2px}
#kp-joy{position:fixed;left:18px;bottom:18px;width:130px;height:130px;border-radius:50%;background:#ffffff14;border:2px solid #ffffff33;z-index:35;touch-action:none;display:none}#kp-joy i{position:absolute;left:40px;top:40px;width:50px;height:50px;border-radius:50%;background:#ffcf1fcc}
#kp-tbtns{position:fixed;right:12px;bottom:18px;z-index:35;display:none;flex-direction:column;gap:8px}#kp-tbtns button{width:56px;height:56px;border-radius:50%;background:#141b22e6;color:#fff;border:1px solid #ffffff33;font:600 20px Barlow,sans-serif}
body.kp-touch #kp-tbtns{display:flex}body.kp-touch.kp-walk #kp-joy{display:block}
@media (max-width:700px){#kp-guide{font-size:14px;bottom:6px}#kp-guide p{max-height:70px}#kp-story .bar button{padding:6px 8px;font-size:14px}}`;document.head.appendChild(css);
const ov=document.createElement('div');ov.id='kp-story';ov.hidden=true;ov.innerHTML=`<canvas width="${W}" height="${H}"></canvas><div class="bar"><button data-act="kpsPrev" aria-label="Previous">◀</button><button data-act="kpsPlay" id="kps-play">❚❚ Pause</button><button data-act="kpsNext" aria-label="Next">▶</button><button data-act="kpsRec" class="rec">⏺ Download MP4</button><button data-kpn="toggle" title="Narration on/off (N)">🔇 Narration</button><button data-kpn="voice" title="Change voice (Y)">🗣 Voice</button><button data-act="kpMusic">🎵 Soundtrack</button><button data-act="kpsList">☰ List</button><button data-act="kpsClose">✕ Close</button></div>`;document.body.appendChild(ov);
const cv=ov.querySelector('canvas'),cx=cv.getContext('2d');
const P={story:null,i:0,t:0,play:true,last:0,rec:null,list:null};
function focus3D(s){try{if(s&&s.st&&S.st[s.st]&&S.view&&S.view.focusStation)S.view.focusStation(s.st);else if(P.story&&P.story.plant&&S.view&&S.view.focusPlant&&S.plants[P.story.plant])S.view.focusPlant(P.story.plant);}catch(e){}}
function open(story,list){P.story=story;P.list=list||P.list;P.i=0;P.t=0;P.play=true;ov.hidden=false;if(window.KPN){KPN.stop();KPN.sync();}S.mclose&&S.mclose();focus3D(story.sc[0]);if(!P.raf)loop(performance.now());}
function close(){if(window.KPN)KPN.stop();if(P.rec){P.rec.cancel=true;try{P.rec.mr.stop();}catch(e){}}ov.hidden=true;P.story=null;}
function go(i){if(!P.story)return;if(window.KPN){KPN.stop();}P.i=cl(i,0,P.story.sc.length-1);P.t=0;focus3D(P.story.sc[P.i]);}
function loop(now){P.raf=requestAnimationFrame(loop);if(!P.story){P.last=now;return;}const dt=Math.min(.1,(now-(P.last||now))/1000);P.last=now;const s=P.story.sc[P.i];if(P.play)P.t+=dt/(S.kpStoryScale||1);const k=Math.min(1,P.t/s.dur);try{s.draw(cx,k,P.t);}catch(e){console.warn(e);}
 if(P.rec){cx.fillStyle='#ef4136';cx.beginPath();cx.arc(W-40,H-40,0,0,7);cx.fill();}
 if(P.play&&P.t>=s.dur+(P.rec?0:.6)&&!(window.KPN&&KPN.busy())){if(P.i<P.story.sc.length-1)go(P.i+1);else{P.play=false;if(P.rec)setTimeout(()=>P.rec&&P.rec.mr.state!=='inactive'&&P.rec.mr.stop(),400);}}
 const pb=$('#kps-play');if(pb)pb.textContent=P.play?'❚❚ Pause':'▶ Play';}
A.kpsPrev=()=>{if(!P.rec)go(P.i-1);};A.kpsNext=()=>{if(!P.rec)go(P.i+1);};A.kpsPlay=()=>{if(P.rec)return;if(!P.play&&P.i===P.story.sc.length-1&&P.t>=P.story.sc[P.i].dur)go(0);P.play=!P.play;if(window.KPN)KPN.pause(!P.play);};A.kpsClose=close;
A.kpsList=()=>{const l=P.list;close();if(l==='specs'){A.tab&&A.tab('kpspecs');return;}if(l==='q'||l==='s'){A.tab&&A.tab(l==='q'?'kples':'kpsaf');}else if(l)S.pause('cat');};
const vmimes=['video/mp4;codecs=avc1.640028','video/mp4;codecs=avc1.42E01E','video/mp4;codecs=avc1','video/mp4','video/webm;codecs=vp9','video/webm;codecs=vp8','video/webm'];
A.kpsRec=async()=>{if(P.rec||!P.story)return;if(typeof MediaRecorder==='undefined'||!cv.captureStream){toast('This browser cannot record video','bad');return;}const mime=(KPC.music?KPC.amimes||[]:[]).concat(vmimes).find(x=>MediaRecorder.isTypeSupported(x));if(!mime){toast('No video format available in this browser','bad');return;}
 const nar=window.KPN&&KPN.on?await KPN.captureAudio():null;const stream=cv.captureStream(30);const mus=KPC.musicTrack();const detach=window.KPN?KPN.attach(stream,mus,nar):(mus&&stream.addTrack(mus.track),()=>{});const chunks=[];const mr=new MediaRecorder(stream,{mimeType:mime,videoBitsPerSecond:5000000,audioBitsPerSecond:160000});P.rec={mr,cancel:false};mr.ondataavailable=e=>{if(e.data&&e.data.size)chunks.push(e.data);};
 const done=new Promise(r=>mr.onstop=r);go(0);P.play=true;const rb=ov.querySelector('.rec');rb.textContent='● Recording… (plays to the end)';mr.start(500);await done;if(mus)mus.stop();if(nar)nar.stop();detach();const cancelled=P.rec&&P.rec.cancel;const file=P.story?P.story.file:'manufacturing-video';P.rec=null;rb.textContent='⏺ Download MP4';
 if(cancelled||!chunks.length){toast('Recording cancelled','warn');return;}const isMp4=/mp4/.test(mime);const blob=new Blob(chunks,{type:mime.split(';')[0]});const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=file+(isMp4?'.mp4':'.webm');document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove();},4000);toast(isMp4?'Saved '+a.download:'This browser records WebM, not MP4 — saved '+a.download,'ok');};
document.addEventListener('keydown',e=>{if(ov.hidden)return;if(e.key==='Escape'){e.stopPropagation();e.preventDefault();close();}else if(e.key==='ArrowRight')A.kpsNext();else if(e.key==='ArrowLeft')A.kpsPrev();else if(e.key===' '){e.preventDefault();A.kpsPlay();}},true);
A.kpLesson=v=>{const [k,i]=v.split(':');open(lessonStory(k,+i),k);};A.kpCase=v=>{const [k,i]=v.split(':');open(caseStory(k,+i),k);};
S.kpOpenLesson=(k,i)=>A.kpLesson(k+':'+i);
S.kpStory={open,V,header,caption,wrap,lines,ctext,box,rr,arrow,C,F,W,H,Y0,VH,seg,ez,cl,durFor,rnd,gauss};S.kpOpenCase=(k,i)=>A.kpCase(k+':'+i);

// ---------- lesson tabs (God mode) and Documented information (campaign) ----------
S.panelExt=S.panelExt||{};
const lesHTML=k=>{const set=k==='q'?L.Q:L.S;return `<h2>${k==='q'?'Quality':'Safety'} lessons</h2><p class="muted">${set.length} short animated lessons. Each one flies the camera to a station where the topic matters, then plays animated examples with captions. Use ⏺ Download MP4 in the player to save any lesson as a video (add an optional looping MP3 with 🎵).</p><div class="kpci" style="margin-bottom:8px"><div class="kp-musbox">${musicHTML()}</div></div><div class="kp-les">${set.map((l,i)=>(k==='q'&&i===50?'</div><h4>Quality lessons 51–100: industry &amp; advanced</h4><div class="kp-les">':'')+`<button class="btn" data-act="kpLesson" data-v="${k}:${i}"><b>${i+1}. ${esc(l.t)}</b><br><small class="muted">${esc(l.st)}${S.st[l.st]?' · '+esc(S.st[l.st].def.n):''} · ${l.s.length} animated steps</small></button>`).join('')}</div>`;};
S.panelExt.kples=()=>lesHTML('q');S.panelExt.kpsaf=()=>lesHTML('s');
const DOCS=()=>{const sel=KPC.mode==='campaign'&&KPC.sel?[...KPC.sel]:D.PLANTS.map(p=>p.id);const ps=D.PLANTS.filter(p=>sel.includes(p.id));let n=0;const num=()=>String(++n).padStart(3,'0');
 const row=(no,title,kind,v)=>`<tr><td>${no}</td><td>${esc(title)}</td><td>${kind}</td><td>Rev C</td><td><button class="lnk" data-act="manual" data-v="${v}">Open</button></td></tr>`;
 let rows=[row('KP-QM-'+num(),'Quality manual — whole campus','Manual','quality:all'),row('KP-SM-'+num(),'Safety manual — whole campus','Manual','safety:all'),row('KP-OM-'+num(),'Operations manual — whole campus','Manual','ops:all')];
 ps.forEach(p=>{[['quality','Quality manual','QM'],['safety','Safety manual','SM'],['ops','Operations manual','OM']].forEach(([k,t,c])=>rows.push(row(`${p.code}-${c}-${num()}`,`${t} — ${p.code} ${p.short}`,'Manual',`${k}:${p.id}`)));});
 return `<h2>Documented information</h2><p class="muted">ISO 9001 clause 7.5 — the controlled documents for ${KPC.mode==='campaign'?'the plants on your campus':'every site'}. Each manual is generated from the live plant data, so stations, hazards, standards and routes always match the simulator. Open one and use Print to save it as a PDF.</p>${typeof S.manualHTML==='function'?'':'<p class="warn">Manuals are not available in this build.</p>'}<table class="tbl"><thead><tr><th>Doc no.</th><th>Title</th><th>Type</th><th>Revision</th><th></th></tr></thead><tbody>${rows.join('')}</tbody></table>`;};
S.panelExt.kpdocs=DOCS;
const oldHook=S.tabsHook;S.tabsHook=G=>{const r=oldHook?oldHook(G):G;if(KPC.mode==='campaign'){if(r[0]&&r[0][1]&&!r[0][1].find(x=>x[0]==='kpdocs'))r[0][1].push(['kpdocs','Documented information']);return r;}return (r||[]).concat([['Lessons',[['kples','Quality lessons ('+L.Q.length+')'],['kpsaf','Safety lessons (50)'],['kpdocs','Documented information']]]]);};

// ---------- pause menu: floor guide, case studies, settings ----------
S.kpPauseMain=()=>`<button class="btn" data-act="kpGuideTog">🚶 Floor guide: <b>${S.guideOn&&S.guideOn()?'On':'Off'}</b></button>`+(KPC.mode==='campaign'?'':`<button class="btn" data-act="kpCasesOpen">🔍 Real-world catastrophes &amp; investigations (100)</button><button class="btn" data-act="kpLesTab" data-v="kples">📏 Quality lessons</button><button class="btn" data-act="kpLesTab" data-v="kpsaf">🦺 Safety lessons</button>`);
S.kpCasesTop=()=>KPC.mode==='campaign'?'':`<p><button class="btn pri" onclick="document.getElementById('kp-cases').scrollIntoView({behavior:'smooth'})">🔍 Jump to 100 real-world catastrophes &amp; investigations ↓</button></p>`;
S.kpCasesHTML=()=>KPC.mode==='campaign'?'':`<h4 id="kp-cases">Real-world catastrophes — root cause analysis &amp; investigations</h4><p class="muted">Animated, simplified training summaries: what happened, the warning signs, a 5-Whys root-cause analysis, the barriers that failed (Swiss-cheese model) and the controls that prevent a repeat. Every one can be saved as an MP4. Cases marked “composite” are built from common incident patterns rather than one event.</p>
 <h4>Plants &amp; process industry (50)</h4><div class="kp-cases">${L.CP.map((c,i)=>`<button class="btn" data-act="kpCase" data-v="CP:${i}"><b>${c.tag==='q'?'🔍':'🚨'} ${esc(c.t)}</b><br><small class="muted">${c.y?c.y+' · ':''}${esc(c.pl)}</small></button>`).join('')}</div>
 <h4>Warehouses &amp; storage (50)</h4><div class="kp-cases">${L.CW.map((c,i)=>`<button class="btn" data-act="kpCase" data-v="CW:${i}"><b>${c.tag==='q'?'🔍':'📦'} ${esc(c.t)}</b><br><small class="muted">${c.y?c.y+' · ':'Composite · '}${esc(c.pl)}</small></button>`).join('')}</div>`;
S.kpSettings=()=>`<h4>Camera style</h4><div class="row" style="gap:6px;flex-wrap:wrap">${(S.camStyles||[]).map(([v,n])=>`<button class="btn ${S.camStyle&&S.camStyle()===v?'pri':''}" data-act="kpCamSet" data-v="${v}">${n}</button>`).join('')}</div><p class="muted">Applies while the camera follows a run, the floor guide or a cart ride, and around whatever you are looking at. K / Shift+K cycle styles; dragging or scrolling switches to Free.</p>`+(KPC.mode==='campaign'?'':`<h4>Floating tags</h4><div class="row" style="gap:6px">${['off','plants','all'].map(v=>`<button class="btn ${S.kpTags===v?'pri':''}" data-act="kpTagsSet" data-v="${v}">${{off:'Off',plants:'Plant tags',all:'Plant + station tags'}[v]}</button>`).join('')}</div><p class="muted">Every plant has a large illuminated sign on its building. Floating tags are off by default; the selected station always keeps its tag.</p>`)+`<h4>Visual polish layer</h4><label class="chip"><input type="checkbox" id="kpPol" ${(()=>{try{return localStorage.getItem('kp.polish')!=='0'}catch(e){return true}})()?'checked':''}> Landscaping, site lighting, rooftop plant, clouds &amp; colour grade</label><p class="muted">Turn off on slow devices. Takes effect the next time the simulator loads.</p><h4>Industrial Park</h4><label class="chip"><input type="checkbox" id="kpPark" ${(()=>{try{return localStorage.getItem('kp.park')!=='0'}catch(e){return true}})()?'checked':''}> Build the Industrial Park (100 extra plants north of the campus)</label><label class="chip"><input type="checkbox" id="kpPark2" ${(()=>{try{return localStorage.getItem('kp.park2')!=='0'}catch(e){return true}})()?'checked':''}> Industrial Park North (100 more plants)</label><p class="muted">The park roughly triples what the simulator draws. Turn it off on slow devices; takes effect on the next load.</p><h4>Travel between areas</h4><label class="chip"><input type="checkbox" id="kpShut" ${S.kpShuttle?'checked':''}> Show shuttle &amp; golf-cart ride scenes</label><p class="muted">On: your character rides a golf cart or the campus shuttle to the next area during Make, Inspect and the floor guide. Off: the camera moves straight there.</p>
 <h4>Floor guide</h4><label>Seconds at each station <input type="number" id="kpGdw" min="4" max="60" value="${S.kpGuideDwell}" style="width:70px"></label> <button class="btn" data-act="kpGuideTog">${S.guideOn&&S.guideOn()?'Turn floor guide off':'Turn floor guide on'}</button>
 <h4>Video soundtrack</h4><div class="kp-musbox">${musicHTML()}</div>`;
document.addEventListener('change',e=>{if(e.target.id==='kpPark2'){try{localStorage.setItem('kp.park2',e.target.checked?'1':'0');}catch(_){}toast('Industrial Park North '+(e.target.checked?'on':'off')+' — reload to apply');}if(e.target.id==='kpPark'){try{localStorage.setItem('kp.park',e.target.checked?'1':'0');}catch(_){}toast('Industrial Park '+(e.target.checked?'on':'off')+' — reload to apply');}if(e.target.id==='kpPol'){try{localStorage.setItem('kp.polish',e.target.checked?'1':'0');}catch(_){}toast('Polish layer '+(e.target.checked?'on':'off')+' — reload to apply');}if(e.target.id==='kpShut'){S.kpShuttle=e.target.checked;LS.set('kp.shuttle',S.kpShuttle);toast('Ride scenes '+(S.kpShuttle?'on':'off'));}if(e.target.id==='kpGdw'){S.kpGuideDwell=cl(+e.target.value||11,4,60);LS.set('kp.guideDwell',S.kpGuideDwell);}});
A.kpCasesOpen=()=>S.pause('cat');A.kpCamSet=v=>{S.setCamStyle&&S.setCamStyle(v);S.pause('settings');};A.kpTagsSet=v=>{A.kpTags(v);S.pause('settings');};A.kpLesTab=v=>{S.mclose();A.tab&&A.tab(v);};
A.kpGuideTog=()=>{S.mclose();if(S.guideOn&&S.guideOn()){S.guideStop();}else if(S.guideStart){if(S.paused&&S.pause){}S.guideStart(0);}};

// floor guide panel
const gp=document.createElement('div');gp.id='kp-guide';gp.hidden=true;document.body.appendChild(gp);
const rideTag=document.createElement('div');rideTag.id='kp-ride';rideTag.hidden=true;document.body.appendChild(rideTag);
S.kpRideMsg=m=>{rideTag.hidden=!m;if(m)rideTag.textContent='🛺 '+m;};
S.kpGuideShow=(id,i,n,moving,end)=>{document.body.classList.toggle('kp-guiding',!!id);if(!id){gp.hidden=true;return;}const s=S.st[id];if(!s)return;const pl=S.plants[s.plant]&&S.plants[s.plant].def;const d=s.def;gp.hidden=false;
 gp.innerHTML=`<h4>FLOOR GUIDE · STOP ${i+1} OF ${n}${moving?' · WALKING THERE…':''}</h4><h3>${esc(id)} · ${esc(d.n)}</h3><small class="muted">${pl?esc(pl.code+' '+(pl.name||pl.short)):''}</small><p>${esc(d.d||'')}${d.std&&d.std.length?`<br><b>Standards:</b> ${esc(d.std.slice(0,3).join(' · '))}`:''}${d.ppe&&d.ppe.length?`<br><b>PPE:</b> ${esc(d.ppe.join(', '))}`:''}${end?'<br><b>End of the tour.</b>':''}</p>
 <div class="row"><button data-act="kpgNav" data-v="-1">◀ Back</button><button data-act="kpgPause">${end?'↺ Restart':'❚❚ / ▶'}</button><button data-act="kpgNav" data-v="1">Next ▶</button><button data-act="kpgPlant">⏭ Next area</button><button data-act="kpgOff">✕ Guide off</button></div>`;};
A.kpgNav=v=>S.guideNav(+v);A.kpgPause=()=>{const end=gp.textContent.includes('End of the tour');if(end){S.guideStart(0);return;}const p=S.guidePause();toast(p?'Guide paused':'Guide resumed');};A.kpgOff=()=>S.guideStop();
A.kpgPlant=()=>S.guideNextArea&&S.guideNextArea();
document.addEventListener('keydown',e=>{if(!(S.guideOn&&S.guideOn())||!ov.hidden)return;if(/INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName))return;if(e.key==='Escape'&&$('#modal').hidden){e.stopPropagation();e.preventDefault();S.guideStop();}},true);

// add music + guide buttons to the Make/Inspect control bar
const ctl=$('#kp-ctl');if(ctl){const b=document.createElement('button');b.dataset.act='kpMusic';b.textContent='🎵';b.title='Optional MP3 soundtrack for exported videos';ctl.insertBefore(b,ctl.lastElementChild);}

// ---------- touch: joystick + buttons ----------
const touch=matchMedia('(pointer:coarse)').matches||'ontouchstart' in window;
const joy=document.createElement('div');joy.id='kp-joy';joy.innerHTML='<i></i>';document.body.appendChild(joy);
const tb=document.createElement('div');tb.id='kp-tbtns';tb.innerHTML='<button data-act="kpTPause" aria-label="Pause menu">⏸</button><button data-act="kpCam" aria-label="Camera style">🎥</button><button data-act="kpTWalk" aria-label="Walk or orbit">🚶</button><button data-act="kpTZin" aria-label="Zoom in">＋</button><button data-act="kpTZout" aria-label="Zoom out">－</button>';document.body.appendChild(tb);
if(touch)document.body.classList.add('kp-touch');
const keyEv=(code,down)=>window.dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code,key:{KeyW:'w',KeyA:'a',KeyS:'s',KeyD:'d'}[code]||code,bubbles:true}));
const held={};function setKey(code,on){if(!!held[code]===on)return;held[code]=on;keyEv(code,on);}
let jid=null;const knob=joy.querySelector('i');
joy.addEventListener('pointerdown',e=>{jid=e.pointerId;joy.setPointerCapture(jid);jm(e);});joy.addEventListener('pointermove',e=>{if(e.pointerId===jid)jm(e);});
const jend=()=>{jid=null;knob.style.left='40px';knob.style.top='40px';['KeyW','KeyA','KeyS','KeyD'].forEach(k=>setKey(k,false));};joy.addEventListener('pointerup',jend);joy.addEventListener('pointercancel',jend);
function jm(e){const r=joy.getBoundingClientRect();let x=e.clientX-r.left-65,y=e.clientY-r.top-65;const m=Math.hypot(x,y);if(m>50){x*=50/m;y*=50/m;}knob.style.left=(40+x)+'px';knob.style.top=(40+y)+'px';setKey('KeyW',y<-15);setKey('KeyS',y>15);setKey('KeyA',x<-15);setKey('KeyD',x>15);}
A.kpTPause=()=>{if(!$('#modal').hidden)S.mclose();else S.pause();};A.kpTWalk=()=>{const m=S.kpMode&&S.kpMode();if(S.view&&S.view.setMode)S.view.setMode(m==='walk'?'orbit':'walk');};A.kpTZin=()=>S.kpZoom&&S.kpZoom(.8);A.kpTZout=()=>S.kpZoom&&S.kpZoom(1.25);
setInterval(()=>{const m=S.kpMode&&S.kpMode();document.body.classList.toggle('kp-walk',m==='walk'&&!(S.guideOn&&S.guideOn()));},400);
// make story canvas tappable: tap left/right half = prev/next
cv.addEventListener('click',e=>{const r=cv.getBoundingClientRect();if(e.clientX-r.left<r.width*.3)A.kpsPrev();else if(e.clientX-r.left>r.width*.7)A.kpsNext();else A.kpsPlay();});

// ---------- gamepad ----------
let pads=0,prevB=[],focusEl=null,lastNav=0;
window.addEventListener('gamepadconnected',e=>{pads++;toast('Controller connected: D-pad/left stick move focus in menus · A select · B back · Start pause · sticks walk & look · right-stick click = camera style','ok');document.body.classList.add('kp-pad');});
window.addEventListener('gamepaddisconnected',()=>{pads=Math.max(0,pads-1);});
function vis(el){if(!el||el.disabled)return false;const r=el.getBoundingClientRect();if(r.width<4||r.height<4)return false;if(r.bottom<0||r.top>innerHeight||r.right<0||r.left>innerWidth)return false;const st=getComputedStyle(el);return st.visibility!=='hidden'&&st.display!=='none';}
function focusables(){const root=!ov.hidden?ov:(!$('#modal').hidden?$('#modal'):document);return [...root.querySelectorAll('button,[data-act],input,select,a[href],label.btn')].filter(vis);}
function setFocus(el){if(focusEl)focusEl.classList.remove('kp-focus');focusEl=el;if(el){el.classList.add('kp-focus');el.scrollIntoView({block:'nearest',inline:'nearest'});if(el.focus)el.focus({preventScroll:true});}}
function nav(dx,dy){const L_=focusables();if(!L_.length)return;if(!focusEl||!L_.includes(focusEl)){setFocus(L_[0]);return;}const a=focusEl.getBoundingClientRect(),ax=a.left+a.width/2,ay=a.top+a.height/2;let best=null,bd=1e9;
 for(const el of L_){if(el===focusEl)continue;const b=el.getBoundingClientRect(),bx=b.left+b.width/2,by=b.top+b.height/2,vx=bx-ax,vy=by-ay;const along=vx*dx+vy*dy;if(along<=4)continue;const perp=Math.abs(vx*dy-vy*dx);const d=along+perp*2.5;if(d<bd){bd=d;best=el;}}if(best)setFocus(best);}
function press(el){if(!el)return;if(el.tagName==='INPUT'&&(el.type==='checkbox'||el.type==='radio')){el.click();}else if(el.tagName==='SELECT'){el.selectedIndex=(el.selectedIndex+1)%el.options.length;el.dispatchEvent(new Event('change',{bubbles:true}));}else el.click();}
function padLoop(){requestAnimationFrame(padLoop);if(!pads||!navigator.getGamepads)return;const gp_=[...navigator.getGamepads()].find(g=>g&&g.connected);if(!gp_)return;const B=gp_.buttons.map(b=>b.pressed),ax=gp_.axes;const edge=i=>B[i]&&!prevB[i];const now=performance.now();
 const menu=!ov.hidden||!$('#modal').hidden;
 // A / B / X / Y / LB / RB / Start / Back
 if(edge(0)){if(menu||focusEl)press(focusEl&&document.contains(focusEl)?focusEl:null);}
 if(edge(1)){setFocus(null);if(!ov.hidden)close();else if(!$('#modal').hidden)S.mclose();else if(S.guideOn&&S.guideOn())S.guideStop();else document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',code:'Escape',bubbles:true}));}
 if(edge(9)){if(!$('#modal').hidden)S.mclose();else S.pause();}
 if(edge(8))document.dispatchEvent(new KeyboardEvent('keydown',{key:'h',code:'KeyH',bubbles:true}));
 if(edge(2)){keyEv('KeyE',true);setTimeout(()=>keyEv('KeyE',false),60);}
 if(edge(11)&&S.cycleCam)S.cycleCam(1);
 if(edge(3))document.dispatchEvent(new KeyboardEvent('keydown',{key:'v',code:'KeyV',bubbles:true}));
 if(edge(4)||edge(5)){const d=edge(4)?-1:1;if(!ov.hidden)go(P.i+d);else if(S.guideOn&&S.guideOn())S.guideNav(d);else if(S.make&&S.makeGo)S.makeGo(S.make.i+d);}
 // D-pad: menus → focus, otherwise nothing
 const dp=[[12,0,-1],[13,0,1],[14,-1,0],[15,1,0]];for(const [i,dx,dy] of dp){if(B[i]&&(!prevB[i]||now-lastNav>220)){if(!prevB[i]||now-lastNav>220){nav(dx,dy);lastNav=now;}}}
 // left stick: menu focus when a menu is open, otherwise walk / pan
 const lx=Math.abs(ax[0])>.3?ax[0]:0,ly=Math.abs(ax[1])>.3?ax[1]:0;
 if(menu||document.querySelector('.kp-focus')&&!$('#modal').hidden){if((lx||ly)&&now-lastNav>220){Math.abs(lx)>Math.abs(ly)?nav(Math.sign(lx),0):nav(0,Math.sign(ly));lastNav=now;}['KeyW','KeyA','KeyS','KeyD'].forEach(k=>setKey(k,false));}
 else{setKey('KeyW',ly<-.3);setKey('KeyS',ly>.3);setKey('KeyA',lx<-.3);setKey('KeyD',lx>.3);setKey('ShiftLeft',!!B[10]);}
 // right stick: look; triggers: zoom
 const rx=Math.abs(ax[2])>.15?ax[2]:0,ry=Math.abs(ax[3])>.15?ax[3]:0;if((rx||ry)&&!menu&&S.kpLook)S.kpLook(rx*.045,ry*.03);
 const lt=gp_.buttons[6]?gp_.buttons[6].value:0,rt=gp_.buttons[7]?gp_.buttons[7].value:0;if(!menu&&S.kpZoom){if(rt>.2)S.kpZoom(1-.03*rt);if(lt>.2)S.kpZoom(1+.03*lt);}
 prevB=B;}
padLoop();
})();
