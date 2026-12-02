/* Back to Projects: adds a small "Projects" control to a game or tool.
   Mouse: hidden until the pointer nears the top-left corner (so it never blocks buttons),
   and shown for a few seconds at load and when Esc, P or M is pressed.
   Touch: a small button at the bottom-left. */
(function(){
 if(window.__btp||window.top!==window.self)return;window.__btp=1;
 var href;try{href=new URL('../projects/#home',(document.currentScript&&document.currentScript.src)||location.href).href}catch(e){return}
 function mk(){
  var a=document.createElement('a');a.href=href;a.id='btp-link';a.setAttribute('aria-label','Back to Projects');a.title='Back to Projects';
  a.innerHTML='<span aria-hidden="true">\u25C2</span> Projects';
  var st=document.createElement('style');
  st.textContent='#btp-link{position:fixed;left:8px;top:8px;z-index:2147483000;display:inline-flex;gap:5px;align-items:center;padding:5px 10px;border-radius:999px;background:rgba(16,24,34,.88);color:#dbe8f3;font:600 12px/1 system-ui,Arial,sans-serif;text-decoration:none;border:1px solid rgba(120,170,210,.45);opacity:0;pointer-events:none;transition:opacity .2s;backdrop-filter:blur(4px);-webkit-tap-highlight-color:transparent}#btp-link.on,#btp-link:focus-visible{opacity:1;pointer-events:auto}#btp-link:focus-visible{outline:2px solid #66c0f4;outline-offset:2px}@media (pointer:coarse){#btp-link{top:auto;bottom:8px;opacity:.5;pointer-events:auto;padding:4px 9px;font-size:11px}#btp-link.on{opacity:1}}@media print{#btp-link{display:none}}';
  document.head.appendChild(st);document.body.appendChild(a);
  var t,hold=false;function show(ms){a.classList.add('on');hold=true;clearTimeout(t);t=setTimeout(function(){hold=false;a.classList.remove('on')},ms)}
  addEventListener('keydown',function(e){if(e.key==='Escape'||e.key==='p'||e.key==='P'||e.key==='m'||e.key==='M')show(5000)},true);
  addEventListener('mousemove',function(e){if(hold)return;if(e.clientX<130&&e.clientY<56)a.classList.add('on');else a.classList.remove('on')},{passive:true});
  show(3000);
 }
 if(document.body)mk();else addEventListener('DOMContentLoaded',mk);
})();
