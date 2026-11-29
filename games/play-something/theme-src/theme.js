(function(){
if(window.__gxInit)return;window.__gxInit=1;
var D=document,H=D.documentElement,W=window;
var cur=W.__cur||W.__SELF||'';
var SOL='golf klondike freecell acesup spider yukon thieves scorpion bakers canfield eightoff castle calc simon pyramid tripeaks clock accordion'.split(' ');
var PKR='holdem omaha draw stud vpoker deuces tcpoker caribbean letitride pokerd baccarat casinowar reddog slots'.split(' ');
var BJ=['blackjack'];
var fam=SOL.indexOf(cur)>=0?'sol':PKR.indexOf(cur)>=0?'pkr':BJ.indexOf(cur)>=0?'bj':'';
H.classList.add('gxm');
if(fam)H.classList.add('gx','gx-'+fam);
function LSg(k){try{return localStorage.getItem(k)}catch(e){return null}}
function LSs(k,v){try{localStorage.setItem(k,v)}catch(e){}}

/* fonts: shared from the hub page so they are stored once */
try{var fp=W.parent&&W.parent!==W&&W.parent.document.getElementById('gxfont');if(fp){var fs=D.createElement('style');fs.id='gxfont';fs.textContent=fp.textContent;(D.head||H).appendChild(fs)}}catch(e){}

/* styles, kept last in <head> so they win ties */
var st=D.createElement('style');st.id='gxcss';st.textContent=__GXCSS__;
function last(){var h=D.head||H;if(h.lastElementChild!==st)h.appendChild(st)}
last();
try{new MutationObserver(function(){var h=D.head;if(h&&h.lastElementChild!==st)h.appendChild(st)}).observe(D.head,{childList:true})}catch(e){}
/* the older "square corners everywhere" layer is retired */
function unsq(){var q=D.getElementById('impsq');if(q)q.remove()}
unsq();

/* first run: start with the deck & table bar folded into the header button */
if(fam==='sol'&&!LSg('gx.v1')){LSs('ui2.bar','1');LSs('gx.v1','1')}

/* deck / table state -> classes (our cards & felt only on Classic deck + default table) */
function deckState(){var p=W.__deck||{};var t=p.t||'classic',bg=p.bg||'default';
  H.classList.toggle('gx-cl',t==='classic'||t==='random'||t==='matchbg'&&bg==='default');
  H.classList.toggle('gx-bd',bg==='default'||bg==='random'||bg==='match'&&t==='classic')}
deckState();

/* header: title subtitle from the ticker, saved count badge, deck toggle */
function header(){
  var nav=D.querySelector('#homebar .nav');if(!nav)return;
  var ttl=nav.querySelector('.ttl');
  var nb=D.querySelector('#nowbar .nbt span');
  if(ttl&&nb){var parts=nb.textContent.split('•').map(function(s){return s.trim()}).filter(Boolean).slice(1),sub='';
    for(var i=0;i<parts.length;i++){var m=/^Mode:\s*(.+)$/.exec(parts[i]);if(m){sub=m[1];break}}
    if(!sub&&parts[0])sub=parts[0];
    if(sub&&ttl.getAttribute('data-sub')!==sub)ttl.setAttribute('data-sub',sub)}
  var sv=D.getElementById('msv');
  if(sv){if(sv.parentNode!==nav&&fam){var tb=nav.querySelector('#toolsb');nav.insertBefore(sv,tb||null)}
    var n=(sv.textContent.match(/\d+/)||['0'])[0];if(sv.getAttribute('data-n')!==n)sv.setAttribute('data-n',n);
    if(!sv.getAttribute('aria-label'))sv.setAttribute('aria-label','Saved games')}
  var db=D.getElementById('deckbar');
  if(db&&fam==='sol'&&!D.getElementById('gxdeckb')){
    var b=D.createElement('button');b.type='button';b.id='gxdeckb';b.title='Deck and table';b.setAttribute('aria-label','Deck and table style');
    b.addEventListener('click',function(e){e.stopPropagation();var t=D.querySelector('#deckbar [data-k=tg]');if(t)t.click();setTimeout(header,30)});
    var tb2=nav.querySelector('#msv')||nav.querySelector('#toolsb');nav.insertBefore(b,tb2||null)}
  var gb=D.getElementById('gxdeckb');if(gb&&db){var open=!db.classList.contains('col');gb.classList.toggle('on',open);gb.setAttribute('aria-pressed',open?'true':'false')}
}
/* deck & table bar: two compact steppers that drive the original buttons */
function deckbar(){
  var db=D.getElementById('deckbar');if(!db)return;
  if(!db.classList.contains('gxd')){
    db.classList.add('gxd');
    var w=D.createElement('div');w.className='gxdk';
    w.innerHTML='<div class="gxst"><button type="button" data-p="dp" aria-label="Previous deck">‹</button><span class="gxdn"></span><button type="button" data-p="dn" aria-label="Next deck">›</button></div>'+
      '<div class="gxst"><button type="button" data-p="bp" aria-label="Previous table">‹</button><span class="gxbn"></span><button type="button" data-p="bn" aria-label="Next table">›</button></div>';
    w.addEventListener('click',function(e){var b=e.target.closest('button[data-p]');if(!b)return;e.stopPropagation();var o=db.querySelector('[data-k='+b.getAttribute('data-p')+']');if(o)o.click();setTimeout(deckbar,40);setTimeout(deckState,60)});
    db.appendChild(w);
  }
  var cap=(D.getElementById('deckcap')||{}).textContent||'';
  var m=/Deck:\s*(.*?)\s*·\s*Table:\s*(.*)$/.exec(cap);
  if(m){var dn=db.querySelector('.gxdn'),bn=db.querySelector('.gxbn');
    var a='Deck <b>'+esc(m[1])+'</b>',c='Table <b>'+esc(m[2]==='Game default'?'House felt':m[2])+'</b>';
    if(dn&&dn.innerHTML!==a)dn.innerHTML=a;if(bn&&bn.innerHTML!==c)bn.innerHTML=c}
}
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}

/* menus: tidy copy, give the title emoji a medallion */
var EMO=/^([☀-➿️‍←-⇿⬀-⯿]|\uD83C[\uDC00-\uDFFF]|\uD83D[\uDC00-\uDFFF]|\uD83E[\uDD00-\uDFFF])+\s*/;
function menus(){
  [].forEach.call(D.querySelectorAll('#menu h1,#picker h1'),function(h){
    if(h.querySelector('.gxem'))return;var t=h.firstChild;if(!t||t.nodeType!==3)return;var m=EMO.exec(t.textContent);if(!m)return;
    var s=D.createElement('span');s.className='gxem';s.setAttribute('aria-hidden','true');s.textContent=m[0].trim();t.textContent=t.textContent.slice(m[0].length);h.insertBefore(s,t)});
  [].forEach.call(D.querySelectorAll('#menu em.new'),function(e){if(e.textContent==='NEW')e.textContent='New'});
  [].forEach.call(D.querySelectorAll('#menu .howbtn'),function(b){
    if(b.__gx)return;b.__gx=1;var t=b.textContent;
    if(/How to play\s*[—-]\s*Ace shows you/.test(t))b.textContent='🎓 Guided tutorial';
    else if(/Board Tour\s*[—-]/.test(t))b.textContent='🧭 Board tour: every board in order'});
  /* casino "Table look": the first swatch is now the house felt */
  if(fam==='pkr'||fam==='bj'){var t0=D.querySelector('#menu .tblg .tbl[data-table="0"]');
    if(t0&&!t0.__gx){t0.__gx=1;t0.style.setProperty('background',FELT[fam],'important');t0.textContent=fam==='bj'?'House green':'House oxblood'}}
}
/* casino felts: replace the stock "Classic Green" inline background */
var FELT={
  pkr:'var(--gx-noise),radial-gradient(120% 75% at 50% 32%,#7d2b35 0%,#5d1f28 45%,#3d1219 80%,#2c0e13 100%)',
  bj:'var(--gx-noise),radial-gradient(120% 75% at 50% 30%,#22805a 0%,#176043 45%,#0f4430 80%,#0b3122 100%)'};
function felt(){
  if(fam!=='pkr'&&fam!=='bj')return;var g=D.getElementById('game');if(!g||!D.getElementById('felt'))return;
  var v=g.style.getPropertyValue('background')||g.style.getPropertyValue('background-image')||'';
  var stock=!v||/29,\s*122,\s*74|#1d7a4a/i.test(v);
  if(stock&&H.classList.contains('gx-bd')&&v.indexOf('gx-noise')<0&&v.indexOf('128, 43')<0){g.style.setProperty('background',FELT[fam],'important');g.__gxF=1}
}
if(fam==='pkr'||fam==='bj'){
  var gw=0;(function watch(){var g=D.getElementById('game');if(!g){if(++gw<40)setTimeout(watch,150);return}
    felt();try{new MutationObserver(function(){felt()}).observe(g,{attributes:true,attributeFilter:['style']})}catch(e){}})();
}

/* tools drawer: give icon-only emoji buttons a consistent tint */
function tools(){[].forEach.call(D.querySelectorAll('#tdd #tools>button'),function(b){
  if(b.__gx||b.querySelector('svg,img'))return;var t=b.textContent.trim();if(!t||/[A-Za-z0-9]/.test(t))return;
  b.__gx=1;b.setAttribute('data-ico',t);b.classList.add('gxi')})}

var q=0;function run(){q=0;try{unsq();header();if(fam==='sol')deckbar();menus();tools();last()}catch(e){}}
function sched(){if(q)return;q=1;(W.requestAnimationFrame||setTimeout)(run)}
run();
try{new MutationObserver(sched).observe(D.body,{childList:true,subtree:true})}catch(e){}
setInterval(function(){deckState();run()},700);
setTimeout(run,300);setTimeout(run,1200);setTimeout(run,3000);
})();
