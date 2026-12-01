/* Runs in every game before its own code. */
(function(){
if(window.__qaEarly)return;window.__qaEarly=1;
/* never pass a negative radius to canvas (crashed Chinese Checkers) */
var C=window.CanvasRenderingContext2D&&CanvasRenderingContext2D.prototype;
if(C){var arc=C.arc;C.arc=function(x,y,r,a,b,c){return arc.call(this,x,y,r<0?0:r,a,b,c)};
 var rg=C.createRadialGradient;C.createRadialGradient=function(x0,y0,r0,x1,y1,r1){return rg.call(this,x0,y0,r0<0?0:r0,x1,y1,r1<0?0:r1)}}
/* audio: remember contexts so they can sleep with the tab and wake on touch */
var list=window.__qaAudio=[];
['AudioContext','webkitAudioContext'].forEach(function(n){var A=window[n];if(!A||!window.Reflect)return;
 var W=function(o){var c=Reflect.construct(A,o===undefined?[]:[o],new.target||W);list.push(c);return c};
 W.prototype=A.prototype;Object.setPrototypeOf(W,A);window[n]=W;});
var P=(window.BaseAudioContext&&window.AudioContext)&&window.AudioContext.prototype;
if(P&&P.suspend){var s=P.suspend,r=P.resume;P.suspend=function(){this.__held=1;return s.call(this)};P.resume=function(){this.__held=0;return r.call(this)};
 var slept=[];
 document.addEventListener('visibilitychange',function(){
  if(document.hidden){list.forEach(function(c){if(c.state==='running'){slept.push(c);s.call(c)}})}
  else{slept.splice(0).forEach(function(c){if(!c.__held)r.call(c)})}});
 document.addEventListener('pointerdown',function(){list.forEach(function(c){if(c.state==='suspended'&&!c.__held)r.call(c)})},true);
}
})();
