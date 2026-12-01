/* Shared improvements added to every game. */
(function(){
if(window.__qa||!document.body)return;window.__qa=1;
var D=document,$=function(i){return D.getElementById(i)};
var st=D.createElement('style');st.id='qacss';st.textContent=__QACSS__;D.body.appendChild(st);
var NAMES={'⌫':'Delete','⏎':'Enter','↵':'Enter','−':'Minus','-':'Minus','+':'Plus','×':'Multiply','÷':'Divide','.':'Decimal point',
 '◀':'Left','▶':'Right','▲':'Up','▼':'Down','↻':'Rotate','⟲':'Rotate left','⟳':'Rotate right','✕':'Close','✖':'Close','⚙':'Settings','⚙️':'Settings',
 '☰':'Menu','🎲':'Random','⏭':'Skip','⏭️':'Skip','🔇':'Sound off','🎵':'Music','🎼':'Songs','💾':'Saved games','🏠':'Home','?':'Help','🔒':'Locked','❔':'Hidden'};
var EMO=/^[\u2190-\u2BFF\u2600-\u27BF\uFE0F\u200D\u{1F000}-\u{1FAFF}\s]+$/u;
function attr(e,k,v){if(e&&e.getAttribute(k)!==v)e.setAttribute(k,v)}
function label(){
 D.querySelectorAll('button').forEach(function(b){
  if(b.hasAttribute('aria-label')&&!b.__qaL)return;
  var t=(b.textContent||'').trim();
  if(/[A-Za-z0-9]/.test(t))return;
  var n=NAMES[t]||b.title;
  if(!n&&b.parentElement){var i=[].indexOf.call(b.parentElement.children,b)+1;
   n=/mcell|cell|tile/.test(b.className)?'Cell '+i:/\bdis\b|lock/.test(b.className)?'Unavailable '+i:(t?t+' ':'')+'button '+i}
  if(n){b.__qaL=1;attr(b,'aria-label',n);if(!b.title&&NAMES[t])b.title=n}
 });
 D.querySelectorAll('#table .mcell:not(button)').forEach(function(c){var i=[].indexOf.call(c.parentElement.children,c)+1;attr(c,'role','img');attr(c,'aria-label','Cell '+i+(/\blit\b/.test(c.className)?', lit':''))});
 D.querySelectorAll('#ctl button>span:first-child').forEach(function(s){if(EMO.test(s.textContent))attr(s,'aria-hidden','true')});
 ['msg','kmsg'].forEach(function(i){var e=$(i);if(e){attr(e,'role','status');attr(e,'aria-live','polite')}});
 var h=$('hud');if(h){attr(h,'role','group');attr(h,'aria-label','Game statistics')}
 [['menu','Game setup'],['modal','Message']].forEach(function(m){var e=$(m[0]);if(e){attr(e,'role','dialog');attr(e,'aria-label',m[1])}});
 var tt=D.querySelector('#homebar .ttl');if(tt){attr(tt,'role','heading');attr(tt,'aria-level','1')}
 var tb=$('table')||$('game');if(tb){attr(tb,'role','main')}
 var ct=$('ctl');if(ct){attr(ct,'role','group');attr(ct,'aria-label','Game controls')}
 var nb=D.querySelectorAll('#nowbar .nbt>span');for(var k=1;k<nb.length;k++)attr(nb[k],'aria-hidden','true');
 D.querySelectorAll('#menu .seg').forEach(function(g){var row=g.parentElement,l=row&&row.querySelector('.lab b,.lab2,.lab,label');var tx=l&&(l.textContent||'').trim();if(tx){attr(g,'role','group');attr(g,'aria-label',tx)}});
 var name=title();
 D.querySelectorAll('canvas').forEach(function(c){if(c.id==='fxc'||/fx|confetti|dust/.test(c.id+c.className)){attr(c,'aria-hidden','true')}else{attr(c,'role','img');attr(c,'aria-label',name+' play area')}});
 D.querySelectorAll('#ctl button').forEach(function(b){attr(b,'aria-disabled',String(b.disabled));if(/(^|\s)(on|active)(\s|$)/.test(b.className)){b.__qaP=1;attr(b,'aria-pressed','true')}else if(b.__qaP)attr(b,'aria-pressed','false')});
 D.querySelectorAll('#menu .seg button[data-v],#menu .chips button[data-v]').forEach(function(b){attr(b,'aria-pressed',String(/(^|\s)(on|sel|active)(\s|$)/.test(b.className)))});
}
function title(){var t=D.querySelector('#homebar .ttl');return t?t.textContent.replace(/^[^A-Za-z0-9]+/,'').trim():(D.title||'Game')}
/* shrink text that does not fit instead of cutting it off */
function shrink(e,min){
 if(!e.clientWidth)return;
 if(e.__qaF){e.style.removeProperty('font-size');e.__qaF=0}
 var s=parseFloat(getComputedStyle(e).fontSize),n=0;
 while(e.scrollWidth>e.clientWidth+1&&s>min&&n++<14){s-=1;e.style.setProperty('font-size',s+'px','important');e.__qaF=1}
}
function fit(){
 D.querySelectorAll('#hud b').forEach(function(b){b.style.display='block';b.style.overflow='hidden';b.style.textOverflow='ellipsis';shrink(b,9)});
 var t=D.querySelector('#homebar .ttl');if(t){shrink(t,9)}
 var tb=$('table');if(tb){var cs=getComputedStyle(tb);if(cs.display==='flex'&&cs.justifyContent==='center'&&cs.flexDirection==='column')tb.style.justifyContent='safe center'}
 var r=$('reels');if(r&&r.parentElement){r.style.zoom='';var w=r.parentElement.clientWidth-4,rw=r.getBoundingClientRect().width;if(w>0&&rw>w)r.style.zoom=String(Math.floor(w/rw*1000)/1000)}
}
/* keyboards and number pads must stay reachable on short screens: scale the playing area to fit */
var fitted=[];
function squeeze(){
 var t=$('table');if(!t||t.querySelector('canvas:not(#fxc)'))return;
 var kids=[].filter.call(t.children,function(c){var p=getComputedStyle(c);return p.position!=='absolute'&&p.position!=='fixed'&&p.display!=='none'&&c.id!=='msg'});
 if(!kids.length||!(t.querySelector('.kk,.kp,.wbtn,[style*="repeat(3,48px)"]')||t.querySelectorAll('button').length>=20))return;
 fitted.forEach(function(c){c.style.removeProperty('zoom');c.style.removeProperty('height')});fitted=[];
 var wrap=kids.length===1&&kids[0].style.height==='100%'?kids[0]:null;
 if(wrap){wrap.style.height='auto';fitted=[wrap]}
 var top=Infinity,bottom=0;kids.forEach(function(c){var r=c.getBoundingClientRect(),m=getComputedStyle(c);top=Math.min(top,r.top-parseFloat(m.marginTop));bottom=Math.max(bottom,r.bottom+parseFloat(m.marginBottom))});
 var need=bottom-top,have=t.clientHeight-8;
 if(need>have&&have>0){var z=Math.max(.5,Math.floor(have/need*100)/100);kids.forEach(function(c){c.style.zoom=z});fitted=kids}
 else if(wrap){wrap.style.height='100%';fitted=[]}
}
var queued=0;
function run(){queued=0;try{label();fit();squeeze()}catch(e){}}
function later(){if(!queued){queued=1;setTimeout(run,60)}}
new MutationObserver(later).observe(D.body,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:['class','disabled']});
addEventListener('resize',later);
addEventListener('orientationchange',function(){setTimeout(function(){dispatchEvent(new Event('resize'))},250)});
/* keyboard */
function open(e){return e&&e.classList.contains('on')&&!e.classList.contains('peek')}
D.addEventListener('keydown',function(ev){
 var m=$('menu'),a=D.activeElement;
 if(ev.key==='Enter'&&open(m)&&(!a||a===D.body)){var s=$('mStart');if(s){ev.preventDefault();s.click()}}
 if(ev.key==='Escape'&&open(m)){var x=m.querySelector('.impx,#mResume,#mClose');if(x){ev.preventDefault();x.click()}}
},true);
var was=false;
setInterval(function(){var m=$('menu'),now=!!open(m);if(now&&!was){var s=$('mStart');if(s&&(!D.activeElement||D.activeElement===D.body))s.focus({preventScroll:true})}was=now},300);
run();setTimeout(run,700);
})();
