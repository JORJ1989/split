/* Runs first on the home screen: drop or repair damaged saved data, and watch for updates. */
(function(){
function obj(v){return !!v&&typeof v==='object'&&!Array.isArray(v)}
try{
 var OBJ=/^(adv\.p|arc\..+|bg\..+|bgs\..+|deck\.s\..+|deck\.v1|deck\.x|deck\.day|deck\.mus|hs\.v1|imp\.cfg|imp\.p|imp\.vis|jw\.x2?|lch\.s|lch\.v|su\.best|su\.x|tour\.p|ws\.x|[a-z]{2}\.st|golf\.st|[a-z]{2}\.stats2?|golf\.stats|fc\.stats)$/;
 var ARR=/^(hub\.recent|hub\.fav|lch\.err)$/,NUM=/^(hub\.scroll|lch\.lv|lch\.b0|lch\.tip)$/;
 var NEST={'imp.p':{plays:obj,last:obj,day:obj,ach:obj,q:Array.isArray},'imp.vis':{ids:Array.isArray},'lch.v':{days:Array.isArray}};
 Object.keys(localStorage).forEach(function(k){
  var kind=OBJ.test(k)?obj:ARR.test(k)?Array.isArray:NUM.test(k)?function(v){return typeof v==='number'}:null;
  if(!kind)return;
  var v;try{v=JSON.parse(localStorage.getItem(k))}catch(e){localStorage.removeItem(k);return}
  if(!kind(v)){localStorage.removeItem(k);return}
  var n=NEST[k];if(!n)return;
  var changed=false;Object.keys(n).forEach(function(f){if(f in v&&!n[f](v[f])){delete v[f];changed=true}});
  if(k==='imp.p')Object.keys(n).forEach(function(f){if(!(f in v)){v[f]=f==='q'?[]:{};changed=true}});
  if(k==='lch.v'&&!v.days){v.days=[];changed=true}
  if(k==='imp.vis'){if(!v.ids){v.ids=[];changed=true}if(v.mode!=='simple'&&v.mode!=='full'){v.mode='simple';changed=true}}
  if(changed)localStorage.setItem(k,JSON.stringify(v));
 });
}catch(e){}
try{
 var sw=navigator.serviceWorker;
 if(sw){var had=!!sw.controller;sw.addEventListener('controllerchange',function(){if(had){window.__qaNew=1;window.__qaOffer&&window.__qaOffer()}had=true})}
}catch(e){}
})();
