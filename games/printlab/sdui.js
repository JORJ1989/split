// SD-card browser for the virtual printer.
import {listSd,getSdFile,removeSd,downloadText,safeName} from './sdcard.js';
import {fmtDuration} from './slicer.js';
let modal;
export function openSd({onLoad,toast}){
 if(!modal){
  modal=document.createElement('div');modal.className='st-modal sd-modal';modal.hidden=true;
  modal.innerHTML='<div class="st-card st-wide"><h2>SD card</h2><p>G-code saved from Print Studio is stored here. Load a file to put it on the virtual printer, or download it for a real one.</p><div class="sd-list"></div><div class="st-card-foot"><button class="st-btn" data-x>CLOSE</button></div></div>';
  document.body.append(modal);
  modal.addEventListener('click',e=>{if(e.target===modal||e.target.closest('[data-x]'))modal.hidden=true});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!modal.hidden)modal.hidden=true});
 }
 const list=modal.querySelector('.sd-list');
 const render=()=>{
  list.replaceChildren();const files=listSd();
  if(!files.length){list.innerHTML='<p class="st-none">The card is empty. Slice something in Print Studio and press SAVE G-CODE.</p>';return}
  for(const f of files){
   const row=document.createElement('div');row.className='sd-row';
   const img=document.createElement('img');img.alt='';if(f.thumb)img.src=f.thumb;
   const info=document.createElement('div');info.className='sd-info';
   const kb=Math.max(1,Math.round((f.size||0)/1024));
   info.innerHTML='<b></b><span></span>';info.querySelector('b').textContent=f.name;
   info.querySelector('span').textContent=[f.machine,f.layers?f.layers+' layers':'',f.seconds?fmtDuration(f.seconds):'',kb>1023?(kb/1024).toFixed(1)+' MB':kb+' KB'].filter(Boolean).join(' · ');
   const load=document.createElement('button');load.className='st-btn st-primary';load.textContent='LOAD';
   load.addEventListener('click',()=>{const text=getSdFile(f.id);if(!text){toast('That file could not be read from the card.');return}modal.hidden=true;onLoad(f,text)});
   const dl=document.createElement('button');dl.className='st-btn';dl.textContent='⇩';dl.title='Download .gcode';dl.setAttribute('aria-label','Download '+f.name);
   dl.addEventListener('click',()=>{const text=getSdFile(f.id);if(text)downloadText(f.file||safeName(f.name)+'.gcode',text)});
   const del=document.createElement('button');del.className='st-btn';del.textContent='✕';del.title='Delete';del.setAttribute('aria-label','Delete '+f.name);
   del.addEventListener('click',()=>{removeSd(f.id);render()});
   row.append(img,info,load,dl,del);list.append(row);
  }
 };
 render();modal.hidden=false;
}
