/* 3D Shapes - Pack 1: shared loader and picker used by Layer Shift, Print Lab and Print Lab Farm.
   1500 models in 15 packs (3D Shapes, Screws, Bolts, Washers, Trees, Vegetables, Fruit, Allen keys). */
(function(g){
'use strict';
const BASE=(document.currentScript&&document.currentScript.src||location.href).replace(/[^\/]*$/,'');
let idx=null;
const P={base:BASE,icons:{shapes:'◆',screws:'⚙',bolts:'⚒',washers:'◎',trees:'♣',veg:'❦',fruit:'❀',allen:'⬢',springs:'➰',gears:'⚙️',cogs:'✹',pipes:'═',valves:'⛶',flanges:'◉',fittings:'⌐',gaskets:'◌',fasteners:'⬡',wood:'▤',pvc:'⊓',hdpe:'⊏'}};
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
.sp-bx{width:min(1180px,97vw);height:min(760px,94vh);background:#171d26;color:#e6ebf2;border:1px solid #2b3544;border-radius:14px;display:flex;flex-direction:column;overflow:hidden;box-shadow:0 20px 60px #000a}
.sp-hd{display:flex;align-items:center;gap:10px;padding:10px 16px;border-bottom:1px solid #2b3544}.sp-hd b{font-size:16px}.sp-hd small{color:#8d9aae}.sp-hd .sp-x{margin-left:auto;background:#1e2632;border:1px solid #2b3544;color:inherit;border-radius:8px;padding:6px 14px;cursor:pointer}
.sp-main{flex:1;display:flex;min-height:0}.sp-left{flex:1;display:flex;flex-direction:column;min-width:0;min-height:0}.sp-right{width:340px;border-left:1px solid #2b3544;display:flex;flex-direction:column;padding:12px;gap:8px}
.sp-tabs{display:flex;gap:6px;padding:10px 16px 0;flex-wrap:wrap;max-height:112px;overflow:auto}.sp-tabs button{background:#1e2632;border:1px solid #2b3544;color:#c7d0de;border-radius:8px;padding:6px 10px;cursor:pointer;font-size:12.5px}.sp-tabs button.on{background:#ff8a2b;border-color:#ff8a2b;color:#1a1006;font-weight:700}
.sp-q{margin:10px 16px;padding:9px 12px;border-radius:8px;border:1px solid #2b3544;background:#10141a;color:inherit;width:calc(100% - 32px);font-size:15px}
.sp-gr{flex:1;overflow:auto;padding:0 16px 12px;display:grid;grid-template-columns:repeat(auto-fill,minmax(170px,1fr));gap:8px;align-content:start}
.sp-c{background:#1e2632;border:1px solid #2b3544;border-radius:10px;padding:9px 11px;cursor:pointer;text-align:left;color:inherit}.sp-c:hover{border-color:#ff8a2b;background:#273244}.sp-c.on{border-color:#ff8a2b;background:#33291f}.sp-c b{display:block;font-size:13px}.sp-c span{color:#8d9aae;font-size:11.5px}.sp-c i{float:right;font-style:normal;opacity:.7;font-size:16px;margin-left:6px}
.sp-pv{position:relative;flex:1;min-height:200px;background:radial-gradient(circle at 50% 30%,#2a3445,#0f141b);border:1px solid #2b3544;border-radius:10px;overflow:hidden}.sp-pv canvas{width:100%;height:100%;display:block;touch-action:none}.sp-pv em{position:absolute;left:0;right:0;top:50%;text-align:center;color:#8d9aae;font-style:normal}
.sp-info{font-size:12.5px;color:#c7d0de;line-height:1.5;min-height:62px}.sp-info b{color:#fff;font-size:14px}.sp-add{background:#ff8a2b;border:0;color:#1a1006;font-weight:800;border-radius:10px;padding:12px;font-size:15px;cursor:pointer}.sp-add:disabled{opacity:.4}.sp-now{margin-top:6px}
.sp-ft{padding:7px 16px;border-top:1px solid #2b3544;color:#8d9aae;font-size:12px}
@media(max-width:760px){.sp-bx{width:100vw;height:100dvh;border-radius:0}.sp-main{flex-direction:column}.sp-right{width:auto;border-left:0;border-bottom:1px solid #2b3544;order:-1;flex-direction:row;flex-wrap:wrap;padding:8px}.sp-pv{flex:0 0 100%;height:30vh;min-height:150px;flex:none}.sp-info{flex:1;min-width:150px}.sp-add{align-self:stretch;flex:0 0 120px}.sp-gr{grid-template-columns:1fr 1fr}.sp-tabs{max-height:90px;padding:8px 10px 0}.sp-q{margin:8px 10px;width:calc(100% - 20px)}.sp-ft{display:none}}`;
/* tiny WebGL2 flat-shaded previewer (no dependencies) */
function previewer(canvas){
 const gl=canvas.getContext('webgl2',{antialias:true});if(!gl)return null;
 const sh=(t,src)=>{const o=gl.createShader(t);gl.shaderSource(o,src);gl.compileShader(o);return o};
 const pr=gl.createProgram();
 gl.attachShader(pr,sh(gl.VERTEX_SHADER,'#version 300 es\nin vec3 p;uniform mat3 R;uniform vec3 c;uniform float s;uniform vec2 a;out vec3 v;void main(){v=R*(p-c)*s;gl_Position=vec4(v.x*a.x,v.z*a.y,v.y*.45,1.);}'));
 gl.attachShader(pr,sh(gl.FRAGMENT_SHADER,'#version 300 es\nprecision mediump float;in vec3 v;out vec4 o;void main(){vec3 n=normalize(cross(dFdx(v),dFdy(v)));float d=abs(dot(n,normalize(vec3(-.35,-.8,.5))));float r=abs(dot(n,vec3(0.,-1.,0.)));o=vec4(vec3(.36,.62,.95)*(.25+.6*d+.25*r),1.);}'));
 gl.linkProgram(pr);gl.useProgram(pr);
 const buf=gl.createBuffer(),loc=gl.getAttribLocation(pr,'p');gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,3,gl.FLOAT,false,0,0);
 const U=n=>gl.getUniformLocation(pr,n);const uR=U('R'),uc=U('c'),us=U('s'),ua=U('a');
 let n=0,c=[0,0,0],sc=1,yaw=.7,pitch=.5,zoom=1,drag=false,lx=0,ly=0,raf=0,dead=false;
 const draw=()=>{if(dead)return;raf=requestAnimationFrame(draw);if(!drag)yaw+=.006;
  const w=canvas.clientWidth|0,h=canvas.clientHeight|0;if(!w||!h)return;if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
  gl.viewport(0,0,w,h);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);if(!n)return;gl.enable(gl.DEPTH_TEST);
  const cy=Math.cos(yaw),sy=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch);
  // R = Rx(pitch) * Rz(yaw), column-major
  const R=[cy,sy*cp,sy*sp, -sy,cy*cp,cy*sp, 0,-sp,cp];
  gl.uniformMatrix3fv(uR,false,R);gl.uniform3fv(uc,c);gl.uniform1f(us,sc*zoom);gl.uniform2f(ua,w>h?h/w:1,w>h?1:w/h);gl.drawArrays(gl.TRIANGLES,0,n)};
 canvas.addEventListener('pointerdown',e=>{drag=true;lx=e.clientX;ly=e.clientY;canvas.setPointerCapture(e.pointerId)});
 canvas.addEventListener('pointermove',e=>{if(!drag)return;yaw+=(e.clientX-lx)*.01;pitch=Math.max(-1.4,Math.min(1.4,pitch+(e.clientY-ly)*.01));lx=e.clientX;ly=e.clientY});
 canvas.addEventListener('pointerup',()=>drag=false);canvas.addEventListener('wheel',e=>{e.preventDefault();zoom=Math.max(.4,Math.min(4,zoom*(e.deltaY>0?.9:1.1)))},{passive:false});
 draw();
 return{set(m){gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,m.tris,gl.STATIC_DRAW);n=m.count*3;c=[m.dim[0]/2,m.dim[1]/2,m.dim[2]/2];sc=1.7/Math.max(m.dim[0],m.dim[1],m.dim[2],1e-6)*.95;yaw=.7;pitch=.5;zoom=1},clear(){n=0},destroy(){dead=true;cancelAnimationFrame(raf)}}
}
P.previewer=previewer;
P.open=async function(opts){
 opts=opts||{};if(!document.getElementById('sp-css')){const s=document.createElement('style');s.id='sp-css';s.textContent=P.css;document.head.appendChild(s)}
 const ov=document.createElement('div');ov.className='sp-ov';ov.innerHTML='<div class="sp-bx"><div class="sp-hd"><b>3D Shapes</b><small></small><button class="sp-x">Close</button></div><div class="sp-main"><div class="sp-left"><div class="sp-tabs"></div><input class="sp-q" placeholder="Search models (for example M6, apple, oak, gear, valve)..."><div class="sp-gr"></div></div><div class="sp-right"><div class="sp-pv"><canvas></canvas><em>Select a model to preview it</em></div><div class="sp-info">Tap a model to see it in 3D. Drag to rotate, scroll or pinch to zoom.</div><button class="sp-add" disabled>Add to plate</button><button class="sp-add sp-now" disabled style="display:none;background:#2fd4c0">⚡ Print now</button></div></div><div class="sp-ft">Click a model to preview it; double-click or press Add to use it. Sizes are in millimetres.</div></div>';
 document.body.appendChild(ov);let pv=null;const close=()=>{if(pv)pv.destroy();ov.remove();removeEventListener('keydown',esc)};ov.querySelector('.sp-x').onclick=close;ov.addEventListener('mousedown',e=>{if(e.target===ov)close()});
 function esc(e){if(e.key==='Escape')close()}addEventListener('keydown',esc);
 let I;try{I=await P.index()}catch(e){ov.querySelector('.sp-gr').textContent=String(e.message||e);return}
 const total=I.packs.reduce((a,p)=>a+p.count,0);ov.querySelector('.sp-hd small').textContent='Pack 1 - '+total+' models in '+I.packs.length+' packs';
 const tabs=ov.querySelector('.sp-tabs'),gr=ov.querySelector('.sp-gr'),q=ov.querySelector('.sp-q'),info=ov.querySelector('.sp-info'),add=ov.querySelector('.sp-add'),em=ov.querySelector('.sp-pv em');
 try{pv=previewer(ov.querySelector('canvas'))}catch(e){pv=null}if(!pv)em.textContent='3D preview needs WebGL2';
 let cur=opts.pack||'*',sel=null,selItem=null,tk=0;
 const now=ov.querySelector('.sp-now');if(opts.onPrint)now.style.display='';
 const useIt=async(printNow)=>{if(!selItem)return;add.disabled=true;now.disabled=true;try{const m=await P.load(selItem);const it=selItem;close();if(printNow===true&&opts.onPrint)opts.onPrint(m,it);else opts.onPick&&opts.onPick(m,it)}catch(e){alert(e.message||e);add.disabled=false;now.disabled=false}};
 now.onclick=()=>useIt(true);
 add.onclick=()=>useIt();
 const choose=async(it,el)=>{selItem=it;gr.querySelectorAll('.sp-c.on').forEach(x=>x.classList.remove('on'));if(el)el.classList.add('on');add.disabled=true;now.disabled=true;const my=++tk;info.innerHTML='<b></b><br>Loading...';info.querySelector('b').textContent=it.name;
  try{const m=await P.load(it);if(my!==tk)return;em.style.display='none';if(pv)pv.set(m);info.innerHTML='<b></b><br>'+it.dim.map(x=>+(+x).toFixed(1)).join(' x ')+' mm<br>'+it.tris.toLocaleString()+' triangles<br>Pack: '+(I.packs.find(p=>it.id.startsWith(p.id+'/'))||{}).name;info.querySelector('b').textContent=it.name;add.disabled=false;now.disabled=false}catch(e){info.textContent=String(e.message||e)}};
 const draw=()=>{tabs.innerHTML='';const mk=(id,label)=>{const b=document.createElement('button');b.textContent=label;if(id===cur)b.className='on';b.onclick=()=>{cur=id;draw()};tabs.appendChild(b)};
  mk('*','All packs ('+total+')');I.packs.forEach(p=>mk(p.id,(P.icons[p.id]||'')+' '+p.name+' ('+p.count+')'));
  const t=q.value.trim().toLowerCase();gr.innerHTML='';let shown=0;
  for(const p of I.packs){if(cur!=='*'&&p.id!==cur)continue;for(const it of p.items){if(t&&!(it.name.toLowerCase().includes(t)||p.name.toLowerCase().includes(t)))continue;if(shown++>=400)break;
   const c=document.createElement('button');c.className='sp-c'+(selItem&&selItem.id===it.id?' on':'');c.innerHTML='<i>'+(P.icons[p.id]||'')+'</i><b></b><span></span>';c.querySelector('b').textContent=it.name;c.querySelector('span').textContent=it.dim.map(x=>+(+x).toFixed(1)).join(' x ')+' mm';
   c.onclick=()=>choose(it,c);c.ondblclick=()=>{selItem=it;useIt()};gr.appendChild(c)}}
  if(shown>=400){const n=document.createElement('div');n.style.cssText='grid-column:1/-1;color:#8d9aae;padding:6px';n.textContent='Showing the first 400 matches. Narrow the search or pick a pack tab.';gr.appendChild(n)}};
 q.oninput=draw;draw();if(window.innerWidth>760)q.focus()};
g.ShapesPack=P;
})(window);
