/* Model export to a zip: STL (binary + ASCII), OBJ, PLY, OFF, AMF, 3MF, SVG (3 views), G-code, JSON info, README.
   window.Exporter.exportModel({name,tris,gcode,thumb,note}) where tris = Float32Array, 9 floats per triangle, millimetres, z up. */
(function(g){
'use strict';
const E=g.Exporter={};
const te=new TextEncoder();
const crcT=(()=>{const t=new Uint32Array(256);for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;t[n]=c>>>0}return t})();
const crc32=u=>{let c=~0;for(let i=0;i<u.length;i++)c=crcT[(c^u[i])&255]^(c>>>8);return(~c)>>>0};
const bytes=d=>d instanceof Uint8Array?d:typeof d==='string'?te.encode(d):new Uint8Array(d);
/* STORE-only zip writer */
E.zip=function(files){
  const parts=[],cd=[];let off=0;const now=new Date(),dt=((now.getFullYear()-1980)<<9|(now.getMonth()+1)<<5|now.getDate())&0xffff,tm=(now.getHours()<<11|now.getMinutes()<<5|now.getSeconds()>>1)&0xffff;
  for(const f of files){const nm=te.encode(f.name),d=bytes(f.data),crc=crc32(d);
    const h=new DataView(new ArrayBuffer(30));h.setUint32(0,0x04034b50,true);h.setUint16(4,20,true);h.setUint16(6,0x0800,true);h.setUint16(8,0,true);h.setUint16(10,tm,true);h.setUint16(12,dt,true);h.setUint32(14,crc,true);h.setUint32(18,d.length,true);h.setUint32(22,d.length,true);h.setUint16(26,nm.length,true);h.setUint16(28,0,true);
    parts.push(new Uint8Array(h.buffer),nm,d);
    const c=new DataView(new ArrayBuffer(46));c.setUint32(0,0x02014b50,true);c.setUint16(4,20,true);c.setUint16(6,20,true);c.setUint16(8,0x0800,true);c.setUint16(10,0,true);c.setUint16(12,tm,true);c.setUint16(14,dt,true);c.setUint32(16,crc,true);c.setUint32(20,d.length,true);c.setUint32(24,d.length,true);c.setUint16(28,nm.length,true);c.setUint32(42,off,true);
    cd.push(new Uint8Array(c.buffer),nm);off+=30+nm.length+d.length}
  let cdl=0;for(const p of cd)cdl+=p.length;
  const e=new DataView(new ArrayBuffer(22));e.setUint32(0,0x06054b50,true);e.setUint16(8,files.length,true);e.setUint16(10,files.length,true);e.setUint32(12,cdl,true);e.setUint32(16,off,true);
  return new Blob([...parts,...cd,new Uint8Array(e.buffer)],{type:'application/zip'});
};
async function blobBytes(b){return new Uint8Array(await b.arrayBuffer())}
/* geometry helpers */
function weld(tris){const map=new Map(),V=[],T=new Uint32Array(tris.length/3);
  for(let i=0;i<tris.length;i+=3){const k=Math.round(tris[i]*1000)+','+Math.round(tris[i+1]*1000)+','+Math.round(tris[i+2]*1000);let id=map.get(k);if(id===undefined){id=V.length/3;map.set(k,id);V.push(tris[i],tris[i+1],tris[i+2])}T[i/3]=id}
  return{V:new Float32Array(V),T}}
function stats(tris){let mn=[1e30,1e30,1e30],mx=[-1e30,-1e30,-1e30],vol=0,area=0;const n=tris.length/9;
  for(let t=0;t<n;t++){const o=t*9;for(let v=0;v<3;v++)for(let k=0;k<3;k++){const x=tris[o+v*3+k];if(x<mn[k])mn[k]=x;if(x>mx[k])mx[k]=x}
    const ax=tris[o],ay=tris[o+1],az=tris[o+2],bx=tris[o+3],by=tris[o+4],bz=tris[o+5],cx=tris[o+6],cy=tris[o+7],cz=tris[o+8];
    vol+=(ax*(by*cz-bz*cy)-ay*(bx*cz-bz*cx)+az*(bx*cy-by*cx))/6;
    const ux=bx-ax,uy=by-ay,uz=bz-az,vx=cx-ax,vy=cy-ay,vz=cz-az;area+=.5*Math.hypot(uy*vz-uz*vy,uz*vx-ux*vz,ux*vy-uy*vx)}
  return{triangles:n,min:mn,max:mx,size:mx.map((m,i)=>m-mn[i]),volume_mm3:Math.abs(vol),area_mm2:area}}
const f6=x=>(+x.toFixed(5)).toString();
function normal(t,o){const ux=t[o+3]-t[o],uy=t[o+4]-t[o+1],uz=t[o+5]-t[o+2],vx=t[o+6]-t[o],vy=t[o+7]-t[o+1],vz=t[o+8]-t[o+2];let nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;const l=Math.hypot(nx,ny,nz)||1;return[nx/l,ny/l,nz/l]}
E.stlBinary=function(tris,name){const n=tris.length/9,b=new ArrayBuffer(84+n*50),dv=new DataView(b);const h=te.encode(('Binary STL '+(name||'')).slice(0,79));new Uint8Array(b).set(h,0);dv.setUint32(80,n,true);let o=84;
  for(let t=0;t<n;t++){const nn=normal(tris,t*9);for(let k=0;k<3;k++)dv.setFloat32(o+k*4,nn[k],true);o+=12;for(let k=0;k<9;k++)dv.setFloat32(o+k*4,tris[t*9+k],true);o+=36;dv.setUint16(o,0,true);o+=2}return new Uint8Array(b)};
E.stlAscii=function(tris,name){const L=['solid '+(name||'model')];for(let t=0;t<tris.length/9;t++){const o=t*9,n=normal(tris,o);L.push(`facet normal ${f6(n[0])} ${f6(n[1])} ${f6(n[2])}`,' outer loop');for(let v=0;v<3;v++)L.push(`  vertex ${f6(tris[o+v*3])} ${f6(tris[o+v*3+1])} ${f6(tris[o+v*3+2])}`);L.push(' endloop','endfacet')}L.push('endsolid '+(name||'model'));return L.join('\n')+'\n'};
E.obj=function(w,name){const L=['# Exported from the 3D printer sims','# units: millimetres, z up','o '+(name||'model')];for(let i=0;i<w.V.length;i+=3)L.push(`v ${f6(w.V[i])} ${f6(w.V[i+1])} ${f6(w.V[i+2])}`);for(let i=0;i<w.T.length;i+=3)L.push(`f ${w.T[i]+1} ${w.T[i+1]+1} ${w.T[i+2]+1}`);return L.join('\n')+'\n'};
E.ply=function(w){const L=['ply','format ascii 1.0','comment millimetres, z up','element vertex '+w.V.length/3,'property float x','property float y','property float z','element face '+w.T.length/3,'property list uchar int vertex_indices','end_header'];for(let i=0;i<w.V.length;i+=3)L.push(`${f6(w.V[i])} ${f6(w.V[i+1])} ${f6(w.V[i+2])}`);for(let i=0;i<w.T.length;i+=3)L.push(`3 ${w.T[i]} ${w.T[i+1]} ${w.T[i+2]}`);return L.join('\n')+'\n'};
E.off=function(w){const L=['OFF',w.V.length/3+' '+w.T.length/3+' 0'];for(let i=0;i<w.V.length;i+=3)L.push(`${f6(w.V[i])} ${f6(w.V[i+1])} ${f6(w.V[i+2])}`);for(let i=0;i<w.T.length;i+=3)L.push(`3 ${w.T[i]} ${w.T[i+1]} ${w.T[i+2]}`);return L.join('\n')+'\n'};
E.amf=function(w,name){const L=['<?xml version="1.0" encoding="UTF-8"?>','<amf unit="millimeter" version="1.1">',`<metadata type="name">${esc(name)}</metadata>`,'<object id="0"><mesh><vertices>'];for(let i=0;i<w.V.length;i+=3)L.push(`<vertex><coordinates><x>${f6(w.V[i])}</x><y>${f6(w.V[i+1])}</y><z>${f6(w.V[i+2])}</z></coordinates></vertex>`);L.push('</vertices><volume>');for(let i=0;i<w.T.length;i+=3)L.push(`<triangle><v1>${w.T[i]}</v1><v2>${w.T[i+1]}</v2><v3>${w.T[i+2]}</v3></triangle>`);L.push('</volume></mesh></object></amf>');return L.join('\n')};
const esc=s=>String(s==null?'':s).replace(/[<>&"]/g,c=>({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;'}[c]));
E.threeMF=async function(w,name){
  const L=['<?xml version="1.0" encoding="UTF-8"?>','<model unit="millimeter" xml:lang="en-US" xmlns="http://schemas.microsoft.com/3dmanufacturing/core/2015/02">',`<metadata name="Title">${esc(name)}</metadata>`,'<resources><object id="1" type="model"><mesh><vertices>'];
  for(let i=0;i<w.V.length;i+=3)L.push(`<vertex x="${f6(w.V[i])}" y="${f6(w.V[i+1])}" z="${f6(w.V[i+2])}"/>`);L.push('</vertices><triangles>');
  for(let i=0;i<w.T.length;i+=3)L.push(`<triangle v1="${w.T[i]}" v2="${w.T[i+1]}" v3="${w.T[i+2]}"/>`);L.push('</triangles></mesh></object></resources><build><item objectid="1"/></build></model>');
  return blobBytes(E.zip([{name:'[Content_Types].xml',data:'<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="model" ContentType="application/vnd.ms-package.3dmanufacturing-3dmodel+xml"/></Types>'},{name:'_rels/.rels',data:'<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Target="/3D/3dmodel.model" Id="rel0" Type="http://schemas.microsoft.com/3dmanufacturing/2013/01/3dmodel"/></Relationships>'},{name:'3D/3dmodel.model',data:L.join('\n')}]))};
E.svg=function(tris,st,name){
  const n=tris.length/9,stride=Math.max(1,Math.ceil(n/20000)),[sx,sy,sz]=st.size,pad=10,gap=16,W=sx+sy+sx+gap*2+pad*2,H=Math.max(sy,sz)+pad*2+14;
  const view=(a,b,ox,oy,h)=>{const d=[];for(let t=0;t<n;t+=stride){const o=t*9;let s='';for(let v=0;v<3;v++){const x=tris[o+v*3+a]-st.min[a]+ox,y=h-(tris[o+v*3+b]-st.min[b])+oy;s+=(v?'L':'M')+x.toFixed(2)+' '+y.toFixed(2)}d.push(s+'Z')}return d.join('')};
  const base=pad+14;
  return `<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W.toFixed(1)} ${H.toFixed(1)}" width="${(W*4).toFixed(0)}" height="${(H*4).toFixed(0)}" font-family="monospace" font-size="5">
<rect width="100%" height="100%" fill="#f4f6f1"/><text x="${pad}" y="9" fill="#31413b">${esc(name)} · ${sx.toFixed(1)} x ${sy.toFixed(1)} x ${sz.toFixed(1)} mm · orthographic views (top, front, right), millimetres${stride>1?' · '+n+' triangles sampled 1 in '+stride:''}</text>
<g fill="#5b92d6" stroke="#2a5aa0" stroke-width=".08" fill-opacity=".55"><path id="top" d="${view(0,1,pad,base,sy)}"/><path id="front" d="${view(0,2,pad+sx+gap,base,sz)}"/><path id="right" d="${view(1,2,pad+sx+gap+sx+gap,base,sz)}"/></g>
<g fill="#31413b"><text x="${pad}" y="${H-3}">TOP (x,y)</text><text x="${pad+sx+gap}" y="${H-3}">FRONT (x,z)</text><text x="${pad+sx*2+gap*2}" y="${H-3}">RIGHT (y,z)</text></g></svg>\n`};
E.exportModel=async function(o){
  const tris=o.tris;if(!tris||!tris.length)throw new Error('Nothing to export: no model geometry on the plate.');
  const name=(o.name||'model').replace(/[^A-Za-z0-9._-]+/g,'_').slice(0,48)||'model',st=stats(tris),w=weld(tris),files=[];
  files.push({name:`${name}/${name}.stl`,data:E.stlBinary(tris,name)},{name:`${name}/${name}_ascii.stl`,data:E.stlAscii(tris,name)},{name:`${name}/${name}.obj`,data:E.obj(w,name)},{name:`${name}/${name}.ply`,data:E.ply(w)},{name:`${name}/${name}.off`,data:E.off(w)},{name:`${name}/${name}.amf`,data:E.amf(w,name)});
  files.push({name:`${name}/${name}.3mf`,data:await E.threeMF(w,name)},{name:`${name}/${name}_views.svg`,data:E.svg(tris,st,name)});
  if(o.gcode)files.push({name:`${name}/${name}.gcode`,data:o.gcode});
  if(o.thumb){try{const r=await fetch(o.thumb);files.push({name:`${name}/${name}_thumbnail.png`,data:new Uint8Array(await (await r.blob()).arrayBuffer())})}catch(e){}}
  const info={name,units:'millimetres',up_axis:'z',triangles:st.triangles,welded_vertices:w.V.length/3,bounding_box_min:st.min.map(x=>+x.toFixed(3)),bounding_box_max:st.max.map(x=>+x.toFixed(3)),size_mm:st.size.map(x=>+x.toFixed(3)),volume_mm3:+st.volume_mm3.toFixed(2),surface_area_mm2:+st.area_mm2.toFixed(2),exported:new Date().toISOString(),note:o.note||''};
  files.push({name:`${name}/${name}_info.json`,data:JSON.stringify(info,null,2)});
  files.push({name:`${name}/README.txt`,data:`${name}\nExported from the 3D printer sims.\n\nFiles\n  .stl (binary and ASCII)  any slicer (Cura, PrusaSlicer, Bambu Studio...)\n  .obj .ply .off           general 3D tools (Blender, MeshLab)\n  .amf .3mf                slicer project formats\n  _views.svg               top, front and right outline views\n  .gcode                   ${o.gcode?'sliced G-code from the sim (check it matches your printer before use)':'not included (slice the model first to include it)'}\n  _info.json               size, volume, triangle count\n\nSize ${st.size.map(x=>x.toFixed(1)).join(' x ')} mm, volume ${(st.volume_mm3/1000).toFixed(2)} cm3, ${st.triangles} triangles.\n`});
  const blob=E.zip(files),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name+'_export.zip';document.body.appendChild(a);a.click();setTimeout(()=>{a.remove();URL.revokeObjectURL(url)},4000);
  return{files:files.map(f=>f.name),size:blob.size,info};
};
})(window);
