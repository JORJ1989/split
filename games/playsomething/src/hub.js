/* Home screen improvements. */
(function(){
if(window.__qaHub)return;window.__qaHub=1;
var D=document;
var css=D.createElement('style');css.textContent='.impsq{position:relative}#qaclr{position:absolute;right:6px;top:50%;transform:translateY(-50%);width:40px;height:40px;border:0;background:transparent;color:inherit;font-size:18px;cursor:pointer;display:none}#impsmq{padding-right:48px!important}#qacount{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}#qaupd{position:fixed;left:50%;bottom:calc(16px + env(safe-area-inset-bottom));transform:translateX(-50%);z-index:2147483000;background:#ffc83d;color:#241a15;border:0;padding:12px 18px;font:700 15px/1.2 system-ui,sans-serif;cursor:pointer;box-shadow:0 6px 20px rgba(0,0,0,.45)}@media (prefers-reduced-motion:reduce){#grid *,#impsm *{animation:none!important;transition:none!important}}';
D.head.appendChild(css);
var q,clr,count;
function results(){return [].slice.call(D.querySelectorAll('#impsmb .go'))}
function set(v){q.value=v;q.dispatchEvent(new Event('input',{bubbles:true}));sync()}
function sync(){clr.style.display=q.value?'block':'none';setTimeout(function(){var n=results().length;count.textContent=q.value.trim()?n+(n===1?' game found':' games found'):''},150)}
function wire(){
 q=D.getElementById('impsmq');if(!q)return setTimeout(wire,300);
 clr=D.createElement('button');clr.id='qaclr';clr.type='button';clr.textContent='✕';clr.setAttribute('aria-label','Clear search');
 clr.onclick=function(){set('');q.focus()};q.parentNode.appendChild(clr);
 count=D.createElement('div');count.id='qacount';count.setAttribute('role','status');count.setAttribute('aria-live','polite');q.parentNode.appendChild(count);
 q.setAttribute('aria-label','Search all games');
 q.addEventListener('input',sync);
 q.addEventListener('keydown',function(e){
  if(e.key==='Enter'){var r=results()[0];if(r){e.preventDefault();q.blur();r.click()}}
  if(e.key==='Escape'&&q.value){e.preventDefault();e.stopPropagation();set('')}
 });
}
wire();
D.addEventListener('keydown',function(e){
 if(e.key==='/'&&q&&q.offsetParent&&!/INPUT|TEXTAREA|SELECT/.test(D.activeElement.tagName)&&!location.hash.slice(1)){e.preventDefault();q.focus()}
});
/* tab and task switcher show the game being played */
var base=D.title,last='';
setInterval(function(){
 var h=location.hash;if(h===last)return;
 var g=(window.__GAMES||[]).filter(function(x){return x.url===h})[0];
 if(h&&!g&&!(window.__GAMES||[]).length)return;
 last=h;D.title=g?g.name+' · '+base:base;
},500);
/* tell the player when a newer version has been installed (store.js watches from the very start) */
if('serviceWorker' in navigator){
 var offer=function(){if(D.getElementById('qaupd'))return;var b=D.createElement('button');b.id='qaupd';b.type='button';b.textContent='New version ready. Tap to reload';b.onclick=function(){location.reload()};D.body.appendChild(b)};
 window.__qaOffer=offer;
 if(window.__qaNew)offer();
}
})();
