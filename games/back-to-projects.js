/* Back to Projects: adds a small "Projects" control to a game or tool.
   It stays faint during play, brightens on hover/touch, and shows itself fully
   when Esc, P or M (common pause/menu keys) is pressed. */
(function(){
 if(window.__btp||window.top!==window.self)return;window.__btp=1;
 var s=document.currentScript,base=s&&s.src?s.src:location.href;
 var href;try{href=new URL('../projects/#home',base).href}catch(e){return}
 function mk(){
  var a=document.createElement('a');a.href=href;a.id='btp-link';a.setAttribute('aria-label','Back to Projects');a.title='Back to Projects';
  a.innerHTML='<span aria-hidden="true">◂</span> Projects';
  var st=document.createElement('style');
  st.textContent='#btp-link{position:fixed;left:8px;top:8px;z-index:2147483000;display:inline-flex;gap:5px;align-items:center;padding:5px 10px;border-radius:999px;background:rgba(16,24,34,.82);color:#dbe8f3;font:600 12px/1 system-ui,Arial,sans-serif;text-decoration:none;border:1px solid rgba(120,170,210,.45);opacity:.32;transition:opacity .2s,transform .2s;backdrop-filter:blur(4px);-webkit-tap-highlight-color:transparent}#btp-link:hover,#btp-link:focus-visible,#btp-link.on{opacity:1}#btp-link:focus-visible{outline:2px solid #66c0f4;outline-offset:2px}@media (pointer:coarse){#btp-link{padding:8px 12px;font-size:13px}}@media print{#btp-link{display:none}}';
  document.head.appendChild(st);document.body.appendChild(a);
  var t;addEventListener('keydown',function(e){if(e.key==='Escape'||e.key==='p'||e.key==='P'||e.key==='m'||e.key==='M'){a.classList.add('on');clearTimeout(t);t=setTimeout(function(){a.classList.remove('on')},5000)}},true);
  a.classList.add('on');setTimeout(function(){a.classList.remove('on')},4000);
 }
 if(document.body)mk();else addEventListener('DOMContentLoaded',mk);
})();
