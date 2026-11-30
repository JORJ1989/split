'use strict';
/* ===== SAVE ===== */
let save={gems:[],best:{},won:{},score:0,money:0,rides:0,veh:0,units:'mph',birds:[],plants:[]};
try{
  const old=JSON.parse(localStorage.getItem('openroad1')||'null');
  if(old) for(const k of ['money','rides','score']) if(old[k]) save[k]=old[k];
  Object.assign(save,JSON.parse(localStorage.getItem('openroad2'))||{});
}catch(e){}
function persist(){try{localStorage.setItem('openroad2',JSON.stringify(save));}catch(e){}}
