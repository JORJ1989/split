// Dev-only smoke test: runs the real game modules against stubbed Three.js and DOM to catch runtime errors in game code.
const U=new Proxy(function(){}, {get(t,k){if(k===Symbol.toPrimitive)return()=>0;if(k==='then')return undefined;if(k===Symbol.iterator)return function*(){};return U;},apply(){return U;},construct(){return U;},set(){return true;}});
const handlers={};let raf=null;const mem=new Map();
globalThis.window=globalThis;globalThis.innerWidth=1280;globalThis.innerHeight=720;globalThis.devicePixelRatio=1;
globalThis.addEventListener=(n,f)=>{(handlers[n]=handlers[n]||[]).push(f);};
globalThis.document={getElementById:()=>U,createElement:()=>U,body:U,hidden:false,pointerLockElement:null,addEventListener(){},exitPointerLock(){}};
let rq=[];globalThis.requestAnimationFrame=f=>{rq.push(f);};let timers=[],NOW=0;globalThis.setTimeout=(f,ms)=>{timers.push({at:NOW+(ms||0),f});return timers.length;};globalThis.clearTimeout=()=>{};
globalThis.localStorage={getItem:k=>mem.has(k)?mem.get(k):null,setItem:(k,v)=>mem.set(k,String(v))};
const errs=[];const ce=console.error;console.error=(...a)=>{errs.push(a);ce(...a);};
await import('../js/main.js');
const g=globalThis.__LR;const store3=o=>{mem.set('lr_save_3',JSON.stringify(o));g.load('3');for(let i=0;i<3;i++){}if(g.inside||g.ride)throw new Error('old save restored a stale interior or ride');};let T=0;const frames=n=>{for(let i=0;i<n;i++){T+=16.7;NOW=T;const due=timers.filter(x=>x.at<=NOW);timers=timers.filter(x=>x.at>NOW);for(const x of due)x.f();const cur=rq;rq=[];for(const f of cur)f(T);if(g.crashed)throw new Error('frame crashed');}};
const key=code=>{for(const f of handlers.keydown)f({code,target:{},preventDefault(){},repeat:false});};
const {SERVICES,NPCS}=await import('../js/data.js');
g.testSpeed=5;
frames(30);
for(const m of ['newGame','settings','help','resources','credits','menu'])g.ui[m]();g.ui.saves(false);g.ui.menu();
g.start({name:'Tess',seed:4242,backstory:'eviction',diff:'realistic',map:process.env.MAP||'city'});if(g.city.mapId!==(process.env.MAP||'city'))throw new Error('wrong map loaded');
key('Space');key('Space');key('Space');if(g.ui.blocking())throw new Error('cards did not clear');
g.keys.add('KeyW');g.keys.add('ShiftLeft');frames(400);g.keys.clear();
const p0={x:g.player.pos.x,z:g.player.pos.z};if(Math.hypot(p0.x-g.city.spawn.x,p0.z-g.city.spawn.z)<5)throw new Error('player did not move');
for(const k of ['Tab','Tab','KeyJ','KeyJ','KeyM','KeyM','KeyH','KeyC','KeyC','KeyX','KeyX','KeyG','Escape','KeyP','Escape'])key(k),frames(3);
for(let i=0;i<5;i++){g.ui.journal(i);frames(1);}g.ui.close();
const sim=g.sim,s=sim.s;s.money=500;
// every service: open it at a time it is open, run every enabled action
for(const id in SERVICES){
  if(!g.city.services[id])continue;
  if(id==='warming'&&g.city.map.cool){s.t=22*1440+12*60;}
  else if(id==='warming'){s.t=Math.floor(s.t/1440)*1440+1440+21*60;s.flags.coldNight=sim.day();}
  let t=s.t;for(let k=0;k<400&&!sim.isOpen(id,t);k++)t+=30;s.t=t;s.weather.until=t+999;
  if(id==='restroom')while(sim.restroomState()!=='ok'){s.t+=1440;s.weather.until=s.t+999;}
  const sv=g.city.services[id];g.player.pos.set(sv.x,0,sv.z);frames(2);
  if(!g.near||g.near.type!=='door')console.warn('no door prompt at',id,g.near&&g.near.type);
  key('KeyE');frames(20);if(!g.inside)throw new Error('could not enter '+id);
  for(const it of g.inside.lay.inter){if(it.type==='exit')continue;g.player.pos.set(it.x,0,it.z);frames(2);if(!g.near)throw new Error('no prompt at '+id+' '+it.label);key('KeyE');frames(2);let gd=0;while((s.activity||s.choice||g.ui.cardOn||g.ui.kind)&&gd++<4000){if(s.choice){g.ui.choice(s.choice);key('Digit2');}else if(g.ui.cardOn)key('Space');else if(g.ui.kind)key('Escape');frames(1);}}
  if(!g.inside)g.enter('svc:'+id,true);g.ui.service(id);
  const n=sim.svc(id).actions.length;
  for(let i=0;i<n;i++){Object.assign(s.stats,{hunger:60,thirst:60,warmth:60,energy:60,hygiene:60,health:60,morale:60});s.money=500;g.ui.service(id);const a=sim.svc(id).actions[i];if(!a||!a.ok||/ends the game|one-way/.test(a.label))continue;
    a.run();g.ui.close();frames(2);let guard=0;while((s.activity||s.choice||g.ui.cardOn||g.ui.kind==='mini'||g.stage.cur)&&guard++<4000){if(g.ui.kind==='mini')key('Escape');else if(s.choice){g.ui.choice(s.choice);key('Digit2');}if(g.ui.cardOn)key('Space');frames(1);}
    if(g.stage.cur)throw new Error('stage stuck after '+id+' '+a.label);
    if(s.ended)throw new Error('unexpected ending at '+id);}
  g.ui.close();if(g.inside){g.leave();frames(20);if(g.inside)throw new Error('could not leave '+id);}
}
for(const id in NPCS){let v=sim.talk(id);g.ui.talk(v);frames(1);key('Digit1');frames(2);let guard=0;while((s.activity||g.ui.blocking())&&guard++<2000){if(g.ui.cardOn)key('Space');else if(g.ui.kind)key('Escape');frames(1);}g.ui.close();}
g.ui.fire();key('Escape');g.ui.here(null);key('Digit1');frames(300);
sim.give('harmonica');g.ui.here(null);key('Digit2');for(let i=0;i<700;i++){if(i%37===0)key('Space');frames(1);}
if(g.ui.kind==='busk')throw new Error('busking never finished');frames(200);
// outdoor interactables
for(const it of g.inter.filter((x,i)=>i%40===0||x.type==='fire'||x.type==='fountain'||x.type==='npc'||x.type==='spot')){g.player.pos.set(it.x+.5,0,it.z+.5);frames(2);key('KeyE');frames(22);let guard=0;while(g.ui.blocking()&&guard++<10)key('Escape');if(g.inside)g.leave(true);}
if(process.env.MAP){g.ui.pause();frames(3);key('Escape');g.ui.map();frames(3);key('Escape');g.save('1');g.load('1');frames(60);if(g.city.mapId!==process.env.MAP)throw new Error('map not kept through save and load');if(errs.length)throw new Error('console errors: '+errs.length);console.log('MAP SMOKE OK',g.city.map.name);process.exit(0);}
// sleep through a night outdoors
s.t=Math.floor(s.t/1440)*1440+22*60;sim.sleepAt(g.city.spots.find(x=>x.type==='underpass'));let guard=0;while((s.activity||g.ui.cardOn||s.choice)&&guard++<5000){if(g.ui.cardOn)key('Space');if(s.choice){g.ui.choice(s.choice);key('Digit1');}frames(1);}
// buses: timetable, wait, board, pull the cord, skip ahead
{const st=g.city.stops[3];s.money=50;s.t=Math.floor(s.t/1440)*1440+1440+10*60;Object.assign(s.stats,{hunger:80,thirst:80,warmth:80,energy:80,hygiene:80,health:90,morale:70});
 g.player.pos.set(st.x,0,st.z);frames(2);if(!g.near||g.near.type!=='stop')throw new Error('no bus stop prompt');
 key('KeyE');frames(1);if(g.ui.kind!=='service')throw new Error('timetable did not open');
 if(g.busHere(st)){key('Digit1');}else{key('Digit1');let gd=0;while(s.activity&&gd++<3000)frames(1);frames(2);}
 if(g.ui.kind!=='service')throw new Error('bus did not arrive (no boarding panel)');
 key('Digit1');frames(2);if(!g.ride)throw new Error('could not board');if(s.money!==48)throw new Error('fare not charged: '+s.money);
 frames(240);key('KeyE');let gd=0;while(g.ride&&gd++<20000)frames(1);if(g.ride)throw new Error('never got off');
 const d=Math.hypot(g.player.pos.x-st.x,g.player.pos.z-st.z);if(d<5)throw new Error('ride went nowhere');console.log('rode',Math.round(d),'m to',g.city.stops.find(x=>Math.hypot(x.x-g.player.pos.x,x.z-g.player.pos.z)<1).name);
 // second ride: skip ahead by clicking, then pull the cord while standing
 const st2=g.city.stops.find(x=>Math.hypot(x.x-g.player.pos.x,x.z-g.player.pos.z)<1);let tries=0;
 while(!g.busHere(st2)&&tries++<5000){s.t+=.5;frames(1);}g.ui.board(st2,g.busHere(st2));key('Digit2');frames(2);if(!g.ride||!g.ride.sneak)throw new Error('could not board without paying');
 frames(200);g.ride.ff=true;gd=0;while(g.ride&&g.ride.ff&&gd++<5000)frames(1);if(g.ride){key('KeyE');frames(2);}
 if(g.ride)throw new Error('skip/alight failed');
 // night bus
 s.t=Math.floor(s.t/1440)*1440+1440+23*60;tries=0;while(!g.busHere(st)&&tries++<20000){s.t+=.5;frames(0);}g.player.pos.set(st.x,0,st.z);g.ui.board(st,g.busHere(st));
 key('Digit3');frames(2);if(!g.ride||!s.activity)throw new Error('night bus sleep did not start');gd=0;while((s.activity||g.ui.cardOn)&&gd++<20000){if(g.ui.cardOn)key('Space');if(s.choice){g.ui.choice(s.choice);key('Digit1');}frames(1);}
 if(g.ride){key('KeyE');gd=0;while(g.ride&&gd++<20000)frames(1);}if(g.ride)throw new Error('still on the night bus');
 g.save('2');g.load('2');frames(3);
 g.settings.buses=false;g.applySettings();g.player.pos.set(st.x,0,st.z);frames(2);if(g.near&&g.near.type==='stop')throw new Error('stop still active with buses off');
 g.settings.buses=true;g.applySettings();frames(5);}
// timetable and locker screens
{const s=g.sim.s;key('KeyB');frames(2);if(g.ui.kind!=='sched')throw new Error('B did not open the timetable');key('KeyB');if(g.ui.kind)throw new Error('B did not close the timetable');
 g.net.lines.forEach((L,li)=>[0,1].forEach(d=>{g.ui.schedule(li,d);frames(1);}));g.ui.close();
 s.flags.lockerUntil=s.t+5000;g.sim.give('beans');g.ui.locker();g.sim.lockerPut(s.inv.findIndex(e=>e.id==='beans'));g.ui.locker();g.sim.lockerTake(0);g.ui.locker();key('Escape');
 const old=JSON.parse(g.sim.serialize());old.v=2;old.ride={dir:0,k:1};old.inside='b:5';store3(old);}
// maps
g.ui.map();key('Digit1');frames(3);if(g.ui.kind!=='citymap')throw new Error('city map did not open from M');g.ui.mapResize();key('Escape');
g.ui.pause();if(g.ui.kind!=='phone')throw new Error('phone did not open');key('Digit2');frames(3);if(g.ui.kind!=='citymap')throw new Error('city map did not open from the phone');key('Escape');frames(2);if(g.ui.kind!=='phone')throw new Error('back did not return to the phone');
for(const app of ['weather','calendar','clock']){g.ui.pause();const k=g.ui.keys[{weather:5,calendar:6,clock:7}[app]];k();if(g.ui.phoneApp!==app)throw new Error('app did not open: '+app);key('Escape');if(g.ui.kind!=='phone'||g.ui.phoneApp)throw new Error('home did not return from '+app);}
for(let i=2;i<12;i++){g.ui.pause();g.ui.keys[Math.min(i,8)]();frames(1);g.ui.close();}
{const s=g.sim.s;g.ui.pause();g.ui.keys[8]();if(g.ui.phoneApp!=='calls')throw new Error('Phone app did not open');
 g.sim.give('phone');s.flags.sim=s.t;for(const k in NPCS)s.known['npc_'+k]=1;for(const k in SERVICES)s.known['svc_'+k]=1;
 const C=g.sim.contacts();if(C.people.length!==6||C.places.length<30)throw new Error('contacts wrong');
 for(const c of C.people.concat(C.places)){if(!c.ok)continue;const r=g.sim.call(c.id);if(!r.lines.length)throw new Error('silent call: '+c.id);g.ui.phoneWrap=false;(await import('../js/phone.js')).openPhone(g.ui,'call',r);if(g.ui.phoneApp!=='call')throw new Error('call screen');key('Escape');}
 g.ui.close();g.settings.tempUnit='C';g.applySettings();if(!/°C$/.test(g.sim.tempText()))throw new Error('C');g.settings.tempUnit='F';g.applySettings();if(!/°F$/.test(g.sim.tempText(0))||g.sim.tempText(0)!=='32°F')throw new Error('F');}
// every phone-launched screen is wrapped in the phone
for(const i of [1,2,3,4,9,10,11,12]){g.ui.pause();const f=g.ui.keys[i]||null;if(i<9){f();if(!g.ui.phoneWrap)throw new Error('screen '+i+' not in the phone');key('Escape');if(g.ui.kind!=='phone')throw new Error('back from screen '+i);}g.ui.close();}key('Escape');frames(1);key('Escape');if(g.ui.kind)throw new Error('phone did not close');frames(2);
// every kind of building: walk in, use everything, walk out
{const kinds={};for(const b of g.city.buildings){const k=b.kind+(b.sub||'');if(b.kind==='svc'||kinds[k])continue;kinds[k]=1;const s=g.sim.s;const sim=g.sim;
  s.t=Math.floor(s.t/1440)*1440+1440+(b.kind==='shop'&&b.sub==='bar'?20:14)*60;while(sim.weekday()>=5)s.t+=1440;s.money=80;Object.assign(s.stats,{hunger:80,thirst:80,warmth:80,energy:80,hygiene:80,health:90,morale:70});
  const D=b.door;g.player.pos.set(D.x+D.nx*1.3,0,D.z+D.nz*1.3);frames(2);if(!g.near||g.near.type!=='bdoor')throw new Error('no door prompt for '+k);
  g.near={type:'bdoor',ref:b};g.interact();frames(20);if(b.kind==='house'){if(g.ui.kind!=='service')throw new Error('no knock panel');key('Escape');g.enter('b:'+b.bi);frames(20);}
  if(!g.inside){if(g.sim.boarded(b))continue;throw new Error('could not enter '+k);}
  for(const it of g.inside.lay.inter){if(it.type==='exit')continue;s.t=Math.min(s.t,Math.floor(s.t/1440)*1440+20*60);g.player.pos.set(it.x,0,it.z);frames(2);key('KeyE');frames(2);
    if(g.ui.kind==='service'){key('Digit1');frames(2);}let gd=0;while((s.activity||s.choice||g.ui.cardOn||g.ui.kind)&&gd++<6000){if(s.choice){g.ui.choice(s.choice);key('Digit2');}else if(g.ui.cardOn)key('Space');else if(g.ui.kind)key('Escape');frames(1);}
    if(!g.inside)break;}
  if(g.inside){g.save('3');g.load('3');frames(3);if(!g.inside)throw new Error('save inside '+k+' did not restore');g.leave();frames(20);}
  if(g.inside)throw new Error('stuck inside '+k);}
 console.log('entered building types:',Object.keys(kinds).join(', '));}
g.save('1');g.load('1');frames(5);if(g.sim.s.name!=='Tess')throw new Error('load lost state');
if(!g.latestSave())throw new Error('no latest save');g.ui.pause();g.ui.saves(true);g.ui.saves(false);g.ui.close();
{const s=g.sim.s;}g.sim.hospital();frames(3);key('Space');frames(3);
g.sim.end('housed');frames(3);if(g.ui.kind!=='ending')throw new Error('ending screen missing');
g.toMenu();frames(10);g.load('auto');frames(5);g.toMenu();frames(5);
console.log(errs.length?'SMOKE: '+errs.length+' console errors':'SMOKE TEST PASSED');process.exit(errs.length?1:0);
