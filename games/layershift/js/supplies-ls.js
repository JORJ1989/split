/* Layer Shift — shared filament (650 types, 1,000 colours) and toolbox (500 tools) */
(function(g){
'use strict';
const LS=g.LS,S=LS.S||g.S||null,Su=g.Supplies;if(!Su)return;
const slug=s=>s.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
// colours: any of the 1,000 names resolve to a hex
const _hex=LS.colorHex;LS.colorHex=n=>{const h=Su.colorHex(n);return h||_hex(n)};
// types: add to the materials list as an extended filament category
Su.types.forEach((t,k)=>{
  const cols=[];for(let j=0;j<24;j++)cols.push(Su.colors[(k*37+j*41)%Su.colors.length].name);
  const o={cat:'Filament (extended)',eng:'fdm',var:'fff',name:t.name,tn:t.nozzle,tb:t.bed,enc:t.enc,abr:t.abr,dry:t.dry,flex:t.flex,price:t.price,dens:t.dens,diff:t.diff,cols,pack:'1 kg spool',unit:'g',amt:1000,sup:t.id};
  o.id=slug(o.cat+'-'+o.name);LS.MATS.push(o);
});
LS.MATS.forEach((m,i)=>{m.idx=i});LS.MAT_CATS=[...new Set(LS.MATS.map(m=>m.cat))];
const byType={};LS.MATS.forEach(m=>{if(m.sup)byType[m.sup]=m});
const G=LS.G||g.G;
function state(){return LS.S||g.S}
const spend=c=>{const s=state();if(!s||s.cash<c){(LS.G||g.G||{toast(){}}).toast&&(LS.G||g.G).toast('Not enough cash ($'+Math.ceil(c)+' needed)','bad');return false}s.cash-=c;try{(LS.G||g.G).save()}catch{}const el=document.getElementById('cash');if(el&&(LS.G||g.G).money)el.textContent=(LS.G||g.G).money(s.cash);return true};
const money=n=>'$'+(Math.round(n*100)/100);
LS.openFilamentLibrary=()=>Su.open('filament',{money,spoolKg:1,action:'Buy 1 kg spool',spend,onChoose:({type,color})=>{const m=byType[type.id],s=state();if(!m||!s)return;const key=m.id+'|'+color.name;s.inv[key]=(s.inv[key]||0)+1000;const gg=LS.G||g.G;gg.toast&&gg.toast(type.name+' · '+color.name+' added to your materials (1 kg)','good');gg.save&&gg.save();LS.UI&&LS.UI.render&&LS.UI.render()}});
LS.openToolbox=()=>Su.open('tools',{money:n=>'$'+Math.round(n),spend:c=>spend(Math.round(c))});
const nav=document.getElementById('nav');
if(nav){for(const [id,label,fn] of [['navfil','🎨 Filament',LS.openFilamentLibrary],['navtools','🧰 Tools',LS.openToolbox],['navexp','⬇ Export zip',()=>LS.UI.exportCurrent()],['navreal','🔌 Real printer',()=>LS.UI.realPrinter()]]){const b=document.createElement('button');b.className='btn';b.id=id;b.innerHTML=label;b.onclick=fn;nav.insertBefore(b,nav.firstChild)}}
})(window);
