/* 3D Shapes - Pack 1: shared loader and picker used by Layer Shift, Print Lab and Print Lab Farm.
   1500 models in 15 packs (3D Shapes, Screws, Bolts, Washers, Trees, Vegetables, Fruit, Allen keys). */
(function(g){
'use strict';
const BASE=(document.currentScript&&document.currentScript.src||location.href).replace(/[^\/]*$/,'');
let idx=null;
const P={base:BASE,icons:{shapes:'◆',screws:'⚙',bolts:'⚒',washers:'◎',trees:'♣',veg:'❦',fruit:'❀',allen:'⬢',springs:'➰',gears:'⚙️',cogs:'✹',pipes:'═',valves:'⛶',flanges:'◉',fittings:'⌐'}};
P.index=async function(){if(idx)return idx;const r=await fetch(BASE+'index.json');if(!r.ok)throw new Error('Shapes pack index not found');idx=await r.json();return idx};
async function gunzip(buf){
 if(typeof DecompressionStream==='undefined')throw new Error('This browser cannot unpack the shapes (needs DecompressionStream).');
 const s=new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'));return await new Response(s).arrayBuffer()}
const cache=new Map();
/* returns {name,dim:[x,y,z],tris:Float32Array(9 per triangle), count} with min corner at the origin, z up, millimetres */
P.load=async function(item){
 if(cache.has(item.id))return cache.get(item.id);
 const r=await fetch(BASE+item.file);if(!r.ok)throw new Error('Could not load '+item.name);
 const raw=await gunzip(await r.arrayBuffer());const dv=new DataView(raw);
 if(dv.getUint8(0)!==0x53||dv.getUint8(1)!==0x50)throw new Error('Bad shape file');
 const mn=[0,1,2].map(i=>dv.getFloat32(4+i*4,true)),sz=[0,1,2].map(i=>dv.getFloat32(16+i*4,true));
 const nV=dv.getUint32(28,true),nT=dv.getUint32(32,true),big=dv.getUint32(36,true);
 let o=40;const q=new Int16Array(raw.slice(o,o+nV*6));o+=nV*6;
 const ix=big?new Uint32Array(raw.slice(o,o+nT*12)):new Uint16Array(raw.slice(o,o+nT*6));
 const V=new Float32Array(nV*3);for(let i=0;i<nV;i++)for(let k=0;k<3;k++)V[i*3+k]=(q[i*3+k]+32768)/65535*sz[k];
 const T=new Float32Array(nT*9);for(let t=0;t<nT*3;t++){const v=ix[t]*3;T[t*3]=V[v];T[t*3+1]=V[v+1];T[t*3+2]=V[v+2]}
 const m={id:item.id,name:item.name,dim:sz,tris:T,count:nT};cache.set(item.id,m);return m};
P.css=`.sp-ov{position:fixed;inset:0;background:#000b;z-index:99999;display:flex;align-items:center;justify-content:center;font:14px system-ui,Segoe UI,Roboto,sans-serif}
.sp-bx{width:min(980px,96vw);height:min(720px,92vh);background:#171d26;color:#e6ebf2;border:1px solid #2b3544;border-radius:14px;display:flex;flex-direction:column;overflow:hidden;box-shadow:0 20px 60px #000a}
.sp-hd{display:flex;align-items:center;gap:10px;padding:12px 16px;border-bottom:1px solid #2b3544}.sp-hd b{font-size:16px}.sp-hd small{color:#8d9aae}.sp-hd .sp-x{margin-left:auto;background:#1e2632;border:1px solid #2b3544;color:inherit;border-radius:8px;padding:5px 12px;cursor:pointer}
.sp-tabs{display:flex;gap:6px;padding:10px 16px 0;flex-wrap:wrap}.sp-tabs button{background:#1e2632;border:1px solid #2b3544;color:#c7d0de;border-radius:8px;padding:6px 12px;cursor:pointer}.sp-tabs button.on{background:#ff8a2b;border-color:#ff8a2b;color:#1a1006;font-weight:700}
.sp-q{margin:10px 16px;padding:8px 12px;border-radius:8px;border:1px solid #2b3544;background:#10141a;color:inherit;width:calc(100% - 32px)}
.sp-gr{flex:1;overflow:auto;padding:0 16px 16px;display:grid;grid-template-columns:repeat(auto-fill,minmax(180px,1fr));gap:8px;align-content:start}
.sp-c{background:#1e2632;border:1px solid #2b3544;border-radius:10px;padding:9px 11px;cursor:pointer;text-align:left;color:inherit}.sp-c:hover{border-color:#ff8a2b;background:#273244}.sp-c b{display:block;font-size:13px}.sp-c span{color:#8d9aae;font-size:11.5px}.sp-c i{float:right;font-style:normal;opacity:.7;font-size:16px;margin-left:6px}
.sp-ft{padding:8px 16px;border-top:1px solid #2b3544;color:#8d9aae;font-size:12px}`;
P.open=async function(opts){
 opts=opts||{};if(!document.getElementById('sp-css')){const s=document.createElement('style');s.id='sp-css';s.textContent=P.css;document.head.appendChild(s)}
 const ov=document.createElement('div');ov.className='sp-ov';ov.innerHTML='<div class="sp-bx"><div class="sp-hd"><b>3D Shapes</b><small>Pack 1 - 1500 models</small><button class="sp-x">Close</button></div><div class="sp-tabs"></div><input class="sp-q" placeholder="Search this pack (for example M6, apple, oak, gear)..."><div class="sp-gr"></div><div class="sp-ft">Click a model to add it. Sizes are in millimetres.</div></div>';
 document.body.appendChild(ov);const close=()=>ov.remove();ov.querySelector('.sp-x').onclick=close;ov.addEventListener('mousedown',e=>{if(e.target===ov)close()});
 const esc=e=>{if(e.key==='Escape'){close();removeEventListener('keydown',esc)}};addEventListener('keydown',esc);
 let I;try{I=await P.index()}catch(e){ov.querySelector('.sp-gr').textContent=String(e.message||e);return}
 const tabs=ov.querySelector('.sp-tabs'),gr=ov.querySelector('.sp-gr'),q=ov.querySelector('.sp-q');let cur=opts.pack||I.packs[0].id;
 const draw=()=>{tabs.innerHTML='';I.packs.forEach(p=>{const b=document.createElement('button');b.textContent=(P.icons[p.id]||'')+' '+p.name+' ('+p.count+')';if(p.id===cur)b.className='on';b.onclick=()=>{cur=p.id;draw()};tabs.appendChild(b)});
  const p=I.packs.find(x=>x.id===cur),t=q.value.trim().toLowerCase();gr.innerHTML='';
  p.items.filter(it=>!t||it.name.toLowerCase().includes(t)).forEach(it=>{const c=document.createElement('button');c.className='sp-c';c.innerHTML='<i>'+(P.icons[p.id]||'')+'</i><b></b><span></span>';c.querySelector('b').textContent=it.name;c.querySelector('span').textContent=it.dim.map(x=>+(+x).toFixed(1)).join(' x ')+' mm';c.onclick=async()=>{c.style.opacity=.5;try{const m=await P.load(it);close();opts.onPick&&opts.onPick(m,it)}catch(e){alert(e.message||e);c.style.opacity=1}};gr.appendChild(c)})};
 q.oninput=draw;draw();q.focus()};
g.ShapesPack=P;
})(window);
