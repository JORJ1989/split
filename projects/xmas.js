/* Christmas theme: on automatically from Dec 1 until Jan 1 (any year). Toggle with the tree button in the header. */
(function(){
 var d=new Date(),on=d.getMonth()===11,KEY='projects_xmas_off';
 var qs=location.search;if(/[?&]xmas=1/.test(qs))on=true;if(/[?&]xmas=0/.test(qs))on=false;
 if(!on)return;
 var off=false;try{off=localStorage.getItem(KEY)==='1'}catch(e){}
 var st=document.createElement('style');
 st.textContent=
 'html.xmas{--top:#2b0d12;--bg:#122a22;--panel:#0f211b;--panel2:#1a3a2e;--line:#3f7a5a;--ink:#e6efe4;--dim:#a9bfae;--blue:#ffd35e;--btn1:#8e1b24;--btn2:#c8283a;--cta:#d4243a}'+
 'html.xmas body{background:radial-gradient(ellipse at 50% -10%,#1d4a38 0%,#122a22 55%,#0b1a15 100%) fixed}'+
 'html.xmas .gh{border-bottom:3px solid #c8283a;box-shadow:0 2px 0 #1f7a4a}'+
 '#xm-lights{display:none;height:22px;position:relative;z-index:30;overflow:hidden;background:linear-gradient(#0000,#0000)}'+
 'html.xmas #xm-lights{display:block}'+
 '#xm-lights:before{content:"";position:absolute;left:0;right:0;top:3px;height:2px;background:#0a0f0c}'+
 '#xm-lights i{position:absolute;top:4px;width:9px;height:13px;border-radius:50% 50% 50% 50%/40% 40% 60% 60%;animation:xmt 1.6s ease-in-out infinite}'+
 '@keyframes xmt{0%,100%{opacity:1;filter:brightness(1.3)}50%{opacity:.35;filter:brightness(.7)}}'+
 '#xm-bar{display:none;text-align:center;font:600 13px Calibri,Carlito,"Segoe UI",Arial,sans-serif;letter-spacing:.4px;color:#fff;background:linear-gradient(90deg,#8e1b24,#1f7a4a,#8e1b24);padding:5px 10px}'+
 'html.xmas #xm-bar{display:block}'+
 '#xm-snow{position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:40}'+
 '#xm-tgl{position:fixed;right:12px;bottom:12px;z-index:60;width:40px;height:40px;border-radius:50%;border:2px solid #ffd35e;background:#1f7a4a;color:#fff;font-size:20px;cursor:pointer;box-shadow:0 2px 8px #0008}'+
 'html:not(.xmas) #xm-tgl{background:#333;border-color:#777;opacity:.7}'+
 'html.xmas .hc:hover,html.xmas .hero:hover{box-shadow:0 0 0 2px #ffd35e,0 0 14px #c8283a88}'+
 '@media (prefers-reduced-motion:reduce){#xm-lights i{animation:none}}';
 document.head.appendChild(st);
 var lights=document.createElement('div');lights.id='xm-lights';
 var cols=['#ff3b4a','#ffd35e','#3ddc84','#4db8ff','#ff9a3d'];
 for(var k=0;k<60;k++){var b=document.createElement('i');b.style.left=(k*1.7+.4)+'%';b.style.top=(4+Math.round(Math.sin(k*.7)*2))+'px';b.style.background=cols[k%5];b.style.boxShadow='0 0 8px '+cols[k%5];b.style.animationDelay=((k%5)*.32)+'s';lights.appendChild(b)}
 var bar=document.createElement('div');bar.id='xm-bar';bar.textContent='🎄 Happy Holidays from Projects — festive theme on through January 1 🎄';
 var hdr=document.querySelector('header.gh');
 if(hdr){hdr.parentNode.insertBefore(bar,hdr);hdr.insertAdjacentElement('afterend',lights)}
 var cv=document.createElement('canvas');cv.id='xm-snow';document.body.appendChild(cv);
 var tg=document.createElement('button');tg.id='xm-tgl';tg.textContent='🎄';tg.title='Turn the Christmas theme on or off';tg.setAttribute('aria-label','Toggle Christmas theme');document.body.appendChild(tg);
 var raf=0,fl=[],ctx=cv.getContext('2d');
 function size(){cv.width=innerWidth;cv.height=innerHeight}
 function init(){fl=[];var n=Math.min(120,Math.round(innerWidth/12));for(var i=0;i<n;i++)fl.push({x:Math.random()*innerWidth,y:Math.random()*innerHeight,r:Math.random()*2.6+.8,v:Math.random()*.8+.4,s:Math.random()*Math.PI*2})}
 function frame(){ctx.clearRect(0,0,cv.width,cv.height);ctx.fillStyle='rgba(255,255,255,.85)';
  for(var i=0;i<fl.length;i++){var f=fl[i];f.y+=f.v;f.s+=.02;f.x+=Math.sin(f.s)*.4;if(f.y>cv.height+4){f.y=-4;f.x=Math.random()*cv.width}ctx.beginPath();ctx.arc(f.x,f.y,f.r,0,6.283);ctx.fill()}
  raf=requestAnimationFrame(frame)}
 var still=window.matchMedia&&matchMedia('(prefers-reduced-motion:reduce)').matches;
 function apply(){document.documentElement.classList.toggle('xmas',!off);cancelAnimationFrame(raf);ctx.clearRect(0,0,cv.width,cv.height);
  if(!off&&!still){size();init();frame()}}
 addEventListener('resize',function(){if(!off){size();init()}});
 document.addEventListener('visibilitychange',function(){if(document.hidden)cancelAnimationFrame(raf);else if(!off&&!still){cancelAnimationFrame(raf);frame()}});
 tg.addEventListener('click',function(){off=!off;try{localStorage.setItem(KEY,off?'1':'0')}catch(e){}apply()});
 apply();
})();
