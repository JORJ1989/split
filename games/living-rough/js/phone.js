/** The pause menu, drawn as a phone: a home screen of apps, plus Weather, Calendar and Clock apps. */
import {SERVICES,WEEKDAYS,SEASONS,WEATHER,TUNING} from './data.js';
import {WEIGHTS} from './sim.js';
import {openCityMap} from './mapview.js';
function mkP(tag,cls,text){const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e;}
const WXI={clear:'☀️',overcast:'☁️',rain:'🌧️',heavyrain:'⛈️',wind:'💨',fog:'🌫️',snow:'❄️'};
const hm=h=>{h=((h%24)+24)%24;const H=Math.floor(h),m=Math.round((h-H)*60);return ((H+11)%12+1)+(m?':'+String(m).padStart(2,'0'):'')+(H<12?' AM':' PM');};

/** Wrap any screen (map, journal, settings…) in the phone, with a back button and the home bar. */
export function phoneFrame(ui,title,sub,nodes){
  const g=ui.g,sim=g.sim,hr=sim?sim.hour():12,scr=mkP('div','ph-screen '+(hr>=6&&hr<18?'day':hr>=18&&hr<21?'dusk':'night')),bar=mkP('div','ph-status');
  bar.appendChild(mkP('span','',sim?sim.clockText():''));bar.appendChild(mkP('span','ph-cam'));bar.appendChild(mkP('span','',(sim&&sim.canCall()?'●●●○ ':'No SIM ')+'▮▮▮▯'));scr.appendChild(bar);
  const body=mkP('div','ph-body app'),h=mkP('div','ph-head'),b=mkP('button','ph-back','‹ Back');b.onclick=()=>{g.audio.blip();ui.back();};h.appendChild(b);h.appendChild(mkP('span','',title||''));body.appendChild(h);
  if(sub)body.appendChild(mkP('div','ph-note left',sub));for(const n of nodes)if(n)body.appendChild(n);scr.appendChild(body);
  const home=mkP('button','ph-home');home.setAttribute('aria-label','Home screen');home.onclick=()=>{g.audio.blip();ui.pause();};scr.appendChild(home);
  const f=mkP('div','ph-frame');f.appendChild(scr);return f;
}
export function openPhone(ui,app,data){
  const g=ui.g,sim=g.sim,s=sim.s,hr=sim.hour(),day=sim.day(),wd=sim.weekday();
  ui.phoneWrap=false;
  const launch=fn=>()=>{ui.phoneWrap=true;fn();ui.fromPhone=true;};
  const scr=mkP('div','ph-screen '+(hr>=6&&hr<18?'day':hr>=18&&hr<21?'dusk':'night')),bar=mkP('div','ph-status');
  bar.appendChild(mkP('span','',sim.clockText()));bar.appendChild(mkP('span','ph-cam'));bar.appendChild(mkP('span','',(sim.canCall()?'●●●○ ':'No SIM ')+'▮▮▮▯'));scr.appendChild(bar);
  const body=mkP('div','ph-body');scr.appendChild(body);
  const home=mkP('button','ph-home');home.setAttribute('aria-label',app?'Home screen':'Back to the game');home.onclick=()=>{g.audio.blip();ui.back();};scr.appendChild(home);
  const row=(a,b,cls)=>{const r=mkP('div','ph-row'+(cls?' '+cls:''));r.appendChild(mkP('span','',a));r.appendChild(mkP('b','',b));return r;};
  const head=t=>{const h=mkP('div','ph-head');const b=mkP('button','ph-back','‹ Home');b.onclick=()=>{g.audio.blip();openPhone(ui);};h.appendChild(b);h.appendChild(mkP('span','',t));body.appendChild(h);};
  let keys=[];

  if(app==='weather'){
    head('Weather');const w=s.weather.type,deg=c=>sim.tempText(c).replace(/[CF]$/,''),feels=sim.temp()+sim.clothWarm()-s.wet/100*7-(w==='wind'?3:0);
    const top=mkP('div','ph-big');top.appendChild(mkP('div','ph-glyph',WXI[w]));top.appendChild(mkP('div','ph-temp',deg(sim.temp())));top.appendChild(mkP('div','',WEATHER[w]+' · '+SEASONS[sim.season()]));body.appendChild(top);
    body.appendChild(row('Feels like, in what you are wearing',sim.tempText(feels)));
    body.appendChild(row('Your clothes',s.wet>60?'Soaked':s.wet>25?'Damp':'Dry'));
    body.appendChild(mkP('div','ph-sub','Next 12 hours, if this weather holds'));
    const strip=mkP('div','ph-strip');for(let k=0;k<=12;k+=2){const t=s.t+k*60,c=mkP('div','ph-hr');c.appendChild(mkP('span','',k?hm(sim.hour(t)).replace(':00',''):'Now'));c.appendChild(mkP('b','',deg(sim.temp(t))));strip.appendChild(c);}body.appendChild(strip);
    let low=99;for(let k=0;k<24;k++)low=Math.min(low,sim.temp(s.t+k*60));
    body.appendChild(row('Coldest in the next 24 hours',sim.tempText(low),low<3?'warn':''));
    body.appendChild(row('Warming centre tonight',sim.season()===1||low<5?'Expected to open at 8 PM':'Not expected to open'));
    body.appendChild(mkP('div','ph-sub',SEASONS[sim.season()]+' outlook'));
    const W=WEIGHTS[sim.season()];let tot=0;for(const k in W)tot+=W[k];
    for(const k of Object.keys(W).sort((a,b)=>W[b]-W[a]).slice(0,4))body.appendChild(row(WXI[k]+'  '+WEATHER[k],Math.round(W[k]/tot*100)+'% of the time'));
  }
  else if(app==='calendar'){
    head('Calendar');const yd=(day-1)%28,y0=day-yd;
    body.appendChild(mkP('div','ph-title',WEEKDAYS[wd]+', day '+day));body.appendChild(mkP('div','ph-sub','Year '+(Math.floor((day-1)/28)+1)+' · each season lasts one week'));
    const grid=mkP('div','ph-cal');for(const d of WEEKDAYS)grid.appendChild(mkP('div','ph-dow',d.slice(0,2)));
    const first=Math.floor((y0-1)/7)%4;
    for(let i=0;i<28;i++){const c=mkP('div','ph-day s'+((first+Math.floor(i/7))%4)+(i===yd?' today':''),String(y0+i));if(i%7===0)c.title=SEASONS[(first+Math.floor(i/7))%4];grid.appendChild(c);}
    body.appendChild(grid);
    const lg=mkP('div','ph-legend');for(let k=0;k<4;k++){const c=mkP('span','s'+((first+k)%4),SEASONS[(first+k)%4]);lg.appendChild(c);}body.appendChild(lg);
    body.appendChild(mkP('div','ph-sub','Coming up'));const F=s.flags,ev=[];
    for(const a of s.appts)ev.push([a.t,a.label]);
    const due=(f,d,label)=>{if(F[f])ev.push([F[f]+d*1440,label]);};
    if(!sim.has('id'))due('id_sub',3,'ID ready to collect');if(!sim.has('birthcert')&&!sim.has('id'))due('bc_order',2,'Birth certificate ready');
    if(!F.ben&&!F.ben_denied)due('ben_applied',5,'Benefits decision');if(!F.ben)due('ben_appeal',3,'Appeal decision');
    if(s.way.step===6)due('list',3,'Transitional room may be offered');due('letter',3,'A reply to your letter may arrive');
    if(F.lockerUntil)ev.push([F.lockerUntil,'Storage locker rental runs out']);
    const mon=(Math.floor(s.t/10080)+1)*10080+9*60;if(s.way.step===7)ev.push([mon,'Rent due: $'+TUNING.rent]);if(F.ben)ev.push([mon,'Benefit payment: $'+TUNING.benefit]);
    ev.sort((a,b)=>a[0]-b[0]);if(!ev.length)body.appendChild(mkP('div','ph-note','Nothing booked.'));
    for(const [t,l] of ev)body.appendChild(row(l,t<s.t?'Now':WEEKDAYS[sim.weekday(t)].slice(0,3)+' day '+sim.day(t)+', '+sim.clockText(t),t-s.t<1440?'warn':''));
    body.appendChild(mkP('div','ph-sub','Every week'));
    for(const [d,l,on] of [['Every day','Shelter bed queue, 6 PM',1],['Mon–Sat','Day-labour van, 6 AM',wd<6],['Tue · Thu · Sat','Food bank, 10 AM – 2 PM',wd===1||wd===3||wd===5],['Wednesday','Community centre lunch, noon – 2 PM',wd===2],['Wednesday','Public comment at City Hall, 5 – 7 PM',wd===2],['Sunday','Church community meal, 9 AM – noon',wd===6]])body.appendChild(row(l,d,on?'on':''));
  }
  else if(app==='calls'){
    head('Phone');
    if(!sim.has('phone'))body.appendChild(mkP('div','ph-msg','You do not have a phone'+(s.flags.sim?'':' or a SIM card')+'. Pawn & Loan sells used ones, and phones.'));
    else if(!s.flags.sim)body.appendChild(mkP('div','ph-msg','You do not have a SIM card. Pawn & Loan sells used ones for $3, and the Corner Store sells new ones for $5.'));
    else{
      const C=sim.contacts(),sec=(t,list,empty)=>{body.appendChild(mkP('div','ph-sub',t));if(!list.length)body.appendChild(mkP('div','ph-note left',empty));
        for(const c of list){const r=mkP('button','ph-row ph-call'+(c.ok?'':' off'));r.appendChild(mkP('span','',c.name));r.appendChild(mkP('b','',c.ok?'📞 '+c.why:c.why));r.disabled=!c.ok;
          r.onclick=()=>{g.audio.tone(440,.35,.05);setTimeout(()=>g.audio.tone(440,.35,.05),500);const res=sim.call(c.id);openPhone(ui,'call',res);};body.appendChild(r);}};
      body.appendChild(mkP('div','ph-note left','Each call takes about four minutes. You can ring people you have met and places you have found.'));
      sec('People',C.people,'Nobody yet. Meet people first.');sec('Places',C.places,'No numbers yet.');
    }
  }
  else if(app==='call'){
    head(data.name);const top=mkP('div','ph-big');top.appendChild(mkP('div','ph-glyph','📞'));top.appendChild(mkP('div','','Call · '+sim.clockText()));body.appendChild(top);
    for(const l of data.lines)body.appendChild(mkP('div','ph-msg',l));
    for(const a of data.actions){const b=mkP('button','ph-btn',a.label);b.onclick=()=>{g.audio.blip();a.run();openPhone(ui,'call',{name:data.name,lines:['Done. It is noted on their side, and in your journal.'],actions:[]});};body.appendChild(b);}
    const hang=mkP('button','ph-btn red','Hang up');hang.onclick=()=>{g.audio.blip();openPhone(ui,'calls');};body.appendChild(hang);app='calls2';
  }
  else if(app==='clock'){
    head('Clock');const top=mkP('div','ph-big');top.appendChild(mkP('div','ph-temp',sim.clockText()));top.appendChild(mkP('div','',WEEKDAYS[wd]+' · day '+day+' · '+SEASONS[sim.season()]));body.appendChild(top);
    body.appendChild(row('Sunrise','6:00 AM'));body.appendChild(row('Sunset','6:00 PM'));
    body.appendChild(row(hr>=6&&hr<18?'Daylight left':'Until sunrise',(()=>{const h=hr>=6&&hr<18?18-hr:(30-hr)%24;return Math.floor(h)+' h '+Math.round((h%1)*60)+' min';})()));
    body.appendChild(row('One game day lasts',g.settings.dayLen+' real minutes'));
    if(s.appts.length){const a=s.appts.slice().sort((p,q)=>p.t-q.t)[0],m=Math.max(0,a.t-s.t);body.appendChild(row('Next: '+a.label,'in '+Math.floor(m/60)+' h '+Math.round(m%60)+' min','warn'));}
    const open=[],shut=[];
    for(const id in g.city.services){const S=SERVICES[id];if(sim.isOpen(id)){const sp=S.spans.find(([a,b])=>hr>=a&&hr<b);open.push([sp&&sp[1]<24?sp[1]:99,S.short,sp&&sp[1]<24?'until '+hm(sp[1]):'open late']);}
      else{let t=null;for(let k=1;k<=48;k++){if(sim.isOpen(id,s.t+k*30)){t=s.t+k*30;break;}}shut.push([t||1e12,S.short,t?'opens about '+sim.clockText(Math.floor(t/30)*30):'closed today']);}}
    body.appendChild(mkP('div','ph-sub','Open now ('+open.length+')'));for(const o of open.sort((a,b)=>a[0]-b[0]))body.appendChild(row(o[1],o[2],o[0]-hr<1?'warn':''));
    body.appendChild(mkP('div','ph-sub','Closed now ('+shut.length+')'));for(const o of shut.sort((a,b)=>a[0]-b[0]))body.appendChild(row(o[1],o[2]));
  }
  else{
    // home screen: two widgets, then the apps
    const wg=mkP('div','ph-widgets'),w1=mkP('button','ph-widget'),w2=mkP('button','ph-widget');
    w1.appendChild(mkP('div','ph-wbig',sim.clockText()));w1.appendChild(mkP('div','',WEEKDAYS[wd]+', day '+day));w1.onclick=()=>openPhone(ui,'clock');
    w2.appendChild(mkP('div','ph-wbig',WXI[s.weather.type]+' '+sim.tempText().replace(/[CF]$/,'')));w2.appendChild(mkP('div','',WEATHER[s.weather.type]+' · '+SEASONS[sim.season()]));w2.onclick=()=>openPhone(ui,'weather');
    wg.appendChild(w1);wg.appendChild(w2);body.appendChild(wg);
    const apps=[
      ['Game','▶','#3a8a5a',()=>ui.close()],['Map','🗺️','#4a7a9a',launch(()=>openCityMap(ui))],
      ['Buses','🚌','#2d5fa0',g.settings.buses?launch(()=>ui.schedule()):()=>ui.note('Buses are switched off in Settings.')],
      ['Journal','📓','#8a6a3a',launch(()=>ui.journal())],['Pockets','🎒','#6a5a4a',launch(()=>ui.inv())],
      ['Weather',WXI[s.weather.type],'#3a7ac8',()=>openPhone(ui,'weather')],['Calendar',String(day),'#f2f2f2',()=>openPhone(ui,'calendar')],['Clock','🕒','#1c1c1e',()=>openPhone(ui,'clock')],['Phone','📞','#2faa4a',()=>openPhone(ui,'calls')],
      ['Save','💾','#5a5a8a',launch(()=>ui.saves(true))],['Load','📂','#8a7a3a',launch(()=>ui.saves(false))],['Settings','⚙️','#6a6a70',launch(()=>ui.settings())],['Help','❓','#3a6a6a',launch(()=>ui.help())],
      ['Quit','⏻','#8a2a2a',()=>g.toMenu()]];
    const grid=mkP('div','ph-grid');
    for(const [name,gl,col,fn] of apps){const b=mkP('button','ph-app'),ic=mkP('span','ph-ic'+(name==='Calendar'?' cal':''),gl);ic.style.background=col;
      if(name==='Calendar'){ic.textContent='';ic.appendChild(mkP('i','',WEEKDAYS[wd].slice(0,3)));ic.appendChild(mkP('b','',gl));}
      b.appendChild(ic);b.appendChild(mkP('span','ph-lab',name));b.onclick=()=>{g.audio.blip();fn();};grid.appendChild(b);}
    body.appendChild(grid);body.appendChild(mkP('div','ph-note',g.city.map.name+' · seed '+s.seed+' · '+s.diff+' · tap the bar below to go back to the game'));
    keys=apps.slice(0,9).map(a=>a[3]);
  }
  const frame=mkP('div','ph-frame');frame.appendChild(scr);
  ui.show('phone','','',[frame]);ui.phoneApp=app||null;ui.keys=keys;
  if(app==='calls2')ui.phoneApp='call';
}
