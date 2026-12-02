/* Layer Shift - walk-up machine care and multicam (farm mode) */
(function(g){
'use strict';
const LS=g.LS,W=LS.W,S=LS.S,G=LS.G,UI=LS.UI;const $=s=>document.querySelector(s);
const TH=.84,TW=10.2,ZB=-4.55;
function unitPos(i){const cfg=G.farmCfg&&G.farmCfg();if(!cfg||!S.units)return null;const cols=cfg.cols,cw=TW/cols,r=Math.floor(i/cols),c=i%cols,mc=S.units[i].mc;
 const tall=Math.min(.72,.3+Math.cbrt(mc.vol[2]/200)*.16);return{x:-TW/2+cw*(c+.5),y:.075+r*TH+(mc.eng==='fdm'?tall/2:.2),z:ZB,cw}}
G.unitPos=unitPos;
/* ---- walk-up prompt ---- */
let prompt=null,near=-1;
function ensurePrompt(){if(prompt)return prompt;prompt=document.createElement('div');prompt.id='walkprompt';prompt.style.cssText='position:fixed;left:50%;bottom:92px;transform:translateX(-50%);background:#10141aee;border:1px solid #ff8a2b;color:#e6ebf2;border-radius:12px;padding:9px 16px;z-index:30;display:none;font:14px system-ui;text-align:center;pointer-events:none';document.body.appendChild(prompt);return prompt}
function scan(){
 if(!S.units||!G.cam){if(prompt)prompt.style.display='none';near=-1;return}
 const c=G.cam;if(c.z>-2.6||S.panel){ensurePrompt().style.display='none';near=-1;return}
 const fx=-Math.sin(c.yaw)*Math.cos(c.pitch),fy=Math.sin(c.pitch),fz=-Math.cos(c.yaw)*Math.cos(c.pitch);
 if(fz>=-.05){ensurePrompt().style.display='none';near=-1;return}
 const t=(ZB-c.z)/fz,hx=c.x+fx*t,hy=(c.y||1.6)+fy*t;let best=-1,bd=1e9;
 S.units.forEach((u,i)=>{const p=unitPos(i);if(!p)return;const d=Math.hypot(hx-p.x,(hy-p.y)*1.2);if(d<bd){bd=d;best=i}});
 const p=best>=0&&unitPos(best);
 if(best<0||bd>Math.max(.4,p.cw*.55)){ensurePrompt().style.display='none';near=-1;return}
 near=best;const st=G.unitStatus(best),pr=ensurePrompt();pr.style.display='block';
 pr.innerHTML='<b style="color:#ff8a2b">E</b> &nbsp;Work on Unit '+(best+1)+' &middot; '+S.units[best].mc.name+'<br><span style="color:#8d9aae;font-size:12px">'+st.t+' &middot; configure, fix, load supplies, calibrate, check the job</span>'}
setInterval(scan,150);
addEventListener('keydown',e=>{if(/INPUT|TEXTAREA|SELECT/.test(e.target.tagName))return;const k=e.key.toLowerCase();
 if(k==='e'&&near>=0&&S.units){G.switchUnit(near)}
 if(k==='v'&&S.units){toggleCam()}});
/* ---- multicam ---- */
let ov=null,timer=null,ti=0;
function build(){
 ov=document.createElement('div');ov.id='multicam';ov.style.cssText='position:fixed;inset:0;background:#0a0d12f2;z-index:60;display:none;flex-direction:column;font:13px system-ui;color:#e6ebf2';
 ov.innerHTML='<div style="display:flex;align-items:center;gap:12px;padding:10px 16px;border-bottom:1px solid #2b3544"><b style="font-size:16px;color:#ff8a2b;letter-spacing:.1em">MULTICAM</b><span id="mc-sub" style="color:#8d9aae"></span><span style="flex:1"></span><button class="btn" id="mc-batch">Start sliced job on all ready</button><button class="btn" id="mc-close">Close (V)</button></div><div id="mc-grid" style="flex:1;overflow:auto;padding:12px;display:grid;gap:10px;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));align-content:start"></div>';
 document.body.appendChild(ov);$('#mc-close').onclick=toggleCam;$('#mc-batch').onclick=()=>{G.batchRun&&G.batchRun()}}
function fill(){
 const gr=$('#mc-grid');gr.innerHTML='';
 S.units.forEach((u,i)=>{const d=document.createElement('div');d.style.cssText='background:#171d26;border:1px solid #2b3544;border-radius:10px;overflow:hidden;cursor:pointer';
  d.innerHTML='<canvas width="320" height="180" style="width:100%;display:block;background:#10141a"></canvas><div style="padding:6px 10px"><b>Unit '+(i+1)+'</b> <span style="color:#8d9aae">'+u.mc.name+'</span><div class="mc-st" style="margin-top:2px"></div><div style="height:4px;background:#0006;margin-top:5px;border-radius:3px"><i class="mc-pr" style="display:block;height:4px;width:0;background:#2fd4c0;border-radius:3px"></i></div></div>';
  d.onclick=()=>{toggleCam();G.switchUnit(i)};gr.appendChild(d)});
 $('#mc-sub').textContent=S.farmName||(G.farmCfg()?G.farmCfg().name:'')+' - click a camera to walk up to that machine'}
function status(){
 const gr=$('#mc-grid');if(!gr)return;[...gr.children].forEach((d,i)=>{const st=G.unitStatus(i);const e=d.querySelector('.mc-st');e.textContent=st.t;e.style.color='#'+st.c.toString(16).padStart(6,'0');d.querySelector('.mc-pr').style.width=Math.round((st.pr||0)*100)+'%'})}
function tick(){
 if(!ov||ov.style.display==='none'||!S.units)return;const gr=$('#mc-grid');const n=S.units.length;if(!n)return;ti=(ti+1)%n;
 const cv=gr.children[ti]&&gr.children[ti].querySelector('canvas');const p=unitPos(ti);
 if(cv&&p)try{W.snapView(cv,[p.x,p.y+.12,ZB+.95],[p.x,p.y-.02,ZB])}catch(e){}
 status()}
function toggleCam(){
 if(!S.units){G.toast('Multicam is for Farm mode. Start Farm mode from the start screen.','warn');return}
 if(!ov)build();
 if(ov.style.display==='none'){fill();ov.style.display='flex';status();timer=setInterval(tick,90)}else{ov.style.display='none';clearInterval(timer);timer=null}}
G.toggleMulticam=toggleCam;
const nav=$('#nav');if(nav){const b=document.createElement('button');b.className='btn';b.id='navcam';b.style.display='none';b.innerHTML='🎥 Multicam<small>V</small>';b.onclick=toggleCam;nav.insertBefore(b,nav.firstChild);
 setInterval(()=>{b.style.display=S.units?'':'none'},500)}
})(window);
