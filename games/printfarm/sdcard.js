// "SD card" for the virtual printer: saved G-code files, kept in localStorage (falls back to memory).
const INDEX='printlab.sd.index',FILE='printlab.sd.file.';
const mem={index:[],files:new Map()};
const store={get(k){try{return localStorage.getItem(k)}catch{return null}},set(k,v){try{localStorage.setItem(k,v);return true}catch{return false}},del(k){try{localStorage.removeItem(k)}catch{}}};
function readIndex(){const raw=store.get(INDEX);if(raw){try{return JSON.parse(raw)}catch{}}return mem.index}
function writeIndex(list){mem.index=list;store.set(INDEX,JSON.stringify(list))}
export function listSd(){return readIndex().slice().sort((a,b)=>b.created-a.created)}
export function saveSd(meta,gcode){
 const entry={id:meta.id||('f'+Date.now().toString(36)+Math.random().toString(36).slice(2,6)),created:Date.now(),size:gcode.length,...meta};
 mem.files.set(entry.id,gcode);let persisted=store.set(FILE+entry.id,gcode);
 const idx=readIndex().filter(e=>e.id!==entry.id);idx.push(entry);writeIndex(idx);
 return{entry,persisted};
}
export function getSdFile(id){return mem.files.get(id)||store.get(FILE+id)}
export function removeSd(id){mem.files.delete(id);store.del(FILE+id);writeIndex(readIndex().filter(e=>e.id!==id))}
export function downloadText(name,text){const url=URL.createObjectURL(new Blob([text],{type:'text/plain'})),a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),4000)}
export const safeName=s=>String(s||'print').replace(/[^\w.\-]+/g,'_').replace(/^_+|_+$/g,'').slice(0,48)||'print';
