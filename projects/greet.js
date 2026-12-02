/* Greeting banner on the library start page. Test any day with ?date=YYYY-MM-DD (e.g. ?date=2026-12-25). */
(function(){
 var m=/[?&]date=(\d{4})-(\d{2})-(\d{2})/.exec(location.search),d=m?new Date(+m[1],+m[2]-1,+m[3]):new Date();
 var Y=d.getFullYear(),M=d.getMonth()+1,D=d.getDate(),W=d.getDay();
 function nth(mo,wd,n){var c=0;for(var i=1;i<=31;i++){var x=new Date(Y,mo-1,i);if(x.getMonth()!==mo-1)break;if(x.getDay()===wd&&++c===n)return i;}return 0;}
 function last(mo,wd){var r=0;for(var i=1;i<=31;i++){var x=new Date(Y,mo-1,i);if(x.getMonth()!==mo-1)break;if(x.getDay()===wd)r=i;}return r;}
 function easter(){var a=Y%19,b=Math.floor(Y/100),c=Y%100,dd=Math.floor(b/4),e=b%4,f=Math.floor((b+8)/25),g=Math.floor((b-f+1)/3),h=(19*a+b-dd-g+15)%30,i=Math.floor(c/4),k=c%4,l=(32+2*e+2*i-h-k)%7,mm=Math.floor((a+11*h+22*l)/451),mo=Math.floor((h+l-7*mm+114)/31),da=((h+l-7*mm+114)%31)+1;return [mo,da];}
 var E=easter(),is=function(mo,da){return M===mo&&D===da;},out=null;
 // personal birthdays first
 if(is(10,8))out=['🎂','Happy Birthday Gran!'];
 else if(is(10,19))out=['🎂','Happy Birthday Harmony!'];
 else if(is(6,1))out=['🎂','Happy Birthday Faith!'];
 else if(is(12,25))out=['🎄','Merry Christmas!'];
 else if(is(12,24))out=['🎁','Merry Christmas Eve!'];
 else if(is(12,31))out=['🎆','Happy New Year’s Eve!'];
 else if(is(1,1))out=['🎉','Happy New Year!'];
 else if(is(2,14))out=['❤️','Happy Valentine’s Day!'];
 else if(is(3,17))out=['☘️','Happy St. Patrick’s Day!'];
 else if(is(E[0],E[1]))out=['🐣','Happy Easter!'];
 else if(M===5&&D===nth(5,0,2))out=['🌷','Happy Mother’s Day!'];
 else if(M===5&&D===last(5,1))out=['🇺🇸','Happy Memorial Day!'];
 else if(M===6&&D===nth(6,0,3))out=['👔','Happy Father’s Day!'];
 else if(is(6,19))out=['✊','Happy Juneteenth!'];
 else if(is(7,4))out=['🎆','Happy 4th of July!'];
 else if(M===9&&D===nth(9,1,1))out=['🛠️','Happy Labor Day!'];
 else if(is(10,31))out=['🎃','Happy Halloween!'];
 else if(is(11,11))out=['🎖️','Happy Veterans Day!'];
 else if(M===11&&D===nth(11,4,4))out=['🦃','Happy Thanksgiving!'];
 if(!out)return;
 var st=document.createElement('style');st.textContent='#greet{display:flex;align-items:center;justify-content:center;gap:14px;margin:0 0 14px;padding:16px 20px;background:linear-gradient(90deg,#1b2838,#2a475e,#1b2838);border:1px solid #66c0f4;color:#fff;font:300 30px Calibri,Carlito,"Segoe UI",Arial,sans-serif;letter-spacing:.02em;text-align:center;border-radius:0}#greet span{font-size:36px}';
 document.head.appendChild(st);
 function put(){var main=document.querySelector('#v-home main');if(!main||document.getElementById('greet'))return;var g=document.createElement('div');g.id='greet';g.setAttribute('role','status');g.innerHTML='<span>'+out[0]+'</span>'+out[1]+'<span>'+out[0]+'</span>';main.insertBefore(g,main.firstChild);}
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',put);else put();
})();
