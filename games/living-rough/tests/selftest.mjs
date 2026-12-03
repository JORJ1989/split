// Headless checks: city generation, a simulated week, service hours, save/load, dialogue links.
// Run: node tests/selftest.mjs
import {genCity,collide} from '../js/citygen.js';
import {Sim,newState,migrate} from '../js/sim.js';
import {SERVICES,DIALOGUE,ITEMS,NPCS} from '../js/data.js';
import {layoutFor,collideIn} from '../js/interiors.js';
import {busNet} from '../js/buses.js';
import {POSES,pose} from '../js/poses.js';
import {stageFor,gestureFor,NOSEAT} from '../js/staging.js';
import {BACKSTORIES} from '../js/backstories.js';
let fails=0;const ok=(c,m)=>{if(!c){fails++;console.error('FAIL',m);}};
// 1. every seed has every service, spawn is walkable
for(let seed=1;seed<=40;seed++){const c=genCity(seed);for(const id in SERVICES)ok(c.services[id],'seed '+seed+' missing '+id);
  const p={x:c.spawn.x,z:c.spawn.z};collide(c,p,.4);ok(Math.hypot(p.x-c.spawn.x,p.z-c.spawn.z)<.01,'seed '+seed+' spawn inside a wall');
  for(const id in c.services){const s=c.services[id],q={x:s.x,z:s.z};collide(c,q,.4);ok(Math.hypot(q.x-s.x,q.z-s.z)<.6,'seed '+seed+' door blocked: '+id);}
  ok(c.spots.length>20&&c.inter.length>300,'seed '+seed+' too few interactables');ok(Object.keys(c.services).length===33,'seed '+seed+' services placed: '+Object.keys(c.services).length);}
// 2. dialogue validator
for(const npc in DIALOGUE){const D=DIALOGUE[npc];for(const [n] of D.entry)ok(D.nodes[n],npc+': entry → missing node '+n);
  for(const id in D.nodes){const nd=D.nodes[id];ok(nd.t.length<=200,npc+'.'+id+' text over 200 chars ('+nd.t.length+')');for(const o of nd.o||[]){if(o.go)ok(D.nodes[o.go],npc+'.'+id+' → missing '+o.go);
    for(const e of [o.e,o.e&&o.e.act&&o.e.act.eff])if(e){for(const it of [].concat(e.give||[],e.take||[]))ok(ITEMS[it],npc+'.'+id+' unknown item '+it);}}}}
// 3. a simulated week per backstory with a simple routine
for(const bs in BACKSTORIES)for(const diff of ['story','realistic','hard']){
  const city=genCity(777),sim=new Sim(city,newState({seed:777,backstory:bs,diff}));let steps=0;
  while(sim.s.t<7*1440+330&&!sim.s.ended&&steps++<400000){
    const s=sim.s,hr=sim.hour();
    if(s.choice)sim.resolveChoice(0);
    if(!s.activity){
      const run=(svc,re)=>{const r=sim.svc(svc);const a=r.actions.find(a=>a.ok&&re.test(a.label));if(a)a.run();return !!a;};
      sim.env.district='services';
      if(s.stats.thirst<55&&sim.isOpen('library'))sim.refill();
      else if(s.stats.thirst<40){sim.fountain();}
      else if(sim.isOpen('soupkitchen')&&run('soupkitchen',/hot meal/)){}
      else if(hr>=18&&hr<20&&run('shelter',/bed queue/)){}
      else if((hr>=20||hr<5)&&(run('shelter',/bunk/)||(sim.sleepAt(city.spots.find(x=>x.type==='underpass')),true))){}
      else if(hr>=9&&hr<17&&s.stats.hunger<40&&sim.hasFood())sim.use(s.inv.findIndex(e=>ITEMS[e.id].type==='food'));
      else if(hr>=8&&hr<18)sim.startAsk();
    }
    sim.tick(1);sim.out.length=0;
    for(const k in s.stats)ok(Number.isFinite(s.stats[k])&&s.stats[k]>=0&&s.stats[k]<=100,bs+'/'+diff+' stat out of bounds: '+k+'='+s.stats[k]);
    ok(Number.isFinite(s.money)&&s.money>=0,'money invalid');
  }
  console.log(bs.padEnd(9),diff.padEnd(9),'day',sim.day(),'hosp',sim.s.hosp,'ended',sim.s.ended?sim.s.ended.id:'-','$'+sim.s.money.toFixed(2),Object.entries(sim.s.stats).map(([k,v])=>k.slice(0,3)+Math.round(v)).join(' '));
  // save/load round trip
  const raw=sim.serialize(),sim2=new Sim(city,migrate(JSON.parse(raw)));ok(sim2.serialize()===raw,'save/load round trip differs');
}
// 4. opening hours
{const sim=new Sim(genCity(5),newState({seed:5}));const at=(d,h)=>d*1440+h*60;
 ok(!sim.isOpen('library',at(6,12)),'library open on Sunday');ok(sim.isOpen('library',at(0,12)),'library shut Monday noon');ok(!sim.isOpen('library',at(0,20)),'library open at 8 PM');
 ok(sim.isOpen('shelter',at(2,19))&&sim.isOpen('shelter',at(2,3))&&!sim.isOpen('shelter',at(2,12)),'shelter hours');
 ok(sim.isOpen('soupkitchen',at(3,12))&&!sim.isOpen('soupkitchen',at(3,15))&&sim.isOpen('soupkitchen',at(3,17.5)),'soup kitchen hours');
 ok(!sim.isOpen('outreach',at(5,10))&&sim.isOpen('outreach',at(4,10)),'outreach weekend');ok(sim.isOpen('diner',at(6,3)),'diner 24h');
 ok(sim.isOpen('jobcenter',at(0,5.75))&&!sim.isOpen('depot',at(6,10)),'job center / depot');}
// 5. the Way Out can be walked end to end (time-skipping, no luck involved except interview retries)
{const city=genCity(42),sim=new Sim(city,newState({seed:42,backstory:'leaving',diff:'story'})),s=sim.s;
 const keep=()=>{Object.assign(s.stats,{hunger:90,thirst:90,warmth:90,energy:90,hygiene:90,health:90,morale:80});};
 const skipTo=t=>{keep();s.t=t;s.weather.until=t+600;s.activity=null;sim.out.length=0;};
 const nextOpen=(svc,h)=>{let t=sim.nextWeekday(h);skipTo(t);};
 const run=(svc,re)=>{keep();const r=sim.svc(svc),a=r.actions.find(a=>re.test(a.label));ok(a&&a.ok,'way out: cannot "'+re+'" at '+svc+(a?' ('+a.why+')':''));if(a&&a.ok)a.run();while(s.activity){keep();sim.tick(1);}sim.out.length=0;};
 nextOpen('outreach',10);let v=sim.talk('tasha');sim.pick(v,0);s.money=2000;
 run('outreach',/birth certificate/);skipTo(s.t+3*1440);nextOpen('outreach',10);run('outreach',/Collect your birth/);run('outreach',/Pick up an ID/);
 run('library',/Print and fill/);run('outreach',/Submit/);skipTo(s.t+4*1440);nextOpen('outreach',10);run('outreach',/Collect your ID/);ok(s.way.step===1,'step 1');
 run('outreach',/mailing address/);ok(s.way.step===2,'step 2');
 nextOpen('pawn',11);run('pawn',/phone/);run('store',/SIM/);sim.tick(1);ok(s.way.step===3,'step 3, got '+s.way.step);
 nextOpen('outreach',11);run('outreach',/Request a caseworker/);skipTo(s.appts[0].t);run('outreach',/Attend/);ok(s.way.step===4,'step 4');
 for(let tries=0;tries<12&&!s.flags.job;tries++){skipTo(s.t+1440);nextOpen('jobcenter',10);run('jobcenter',/Apply for a steady/);skipTo(s.appts[0].t);run('jobcenter',/Attend your interview/);}
 ok(s.flags.job,'hired');
 for(let i=0;i<3;i++){skipTo(sim.nextWeekday(8));run('jobcenter',/Work your shift/);}ok(s.way.step===5,'step 5, got '+s.way.step);
 nextOpen('outreach',10);run('outreach',/Review your savings/);ok(s.way.step===6,'step 6');
 skipTo(s.t+4*1440);nextOpen('outreach',10);run('outreach',/Accept the transitional/);ok(s.way.step===7,'step 7');
 skipTo(s.t+8*1440);nextOpen('outreach',10);s.money=2000;run('outreach',/Sign the lease/);ok(s.ended&&s.ended.id==='housed','housed ending, got '+JSON.stringify(s.ended));}
// 6. the three written quest lines complete
{const city=genCity(9),sim=new Sim(city,newState({seed:9,diff:'story'})),s=sim.s;
 const keep=()=>Object.assign(s.stats,{hunger:90,thirst:90,warmth:90,energy:90,hygiene:90,health:90,morale:80});
 const wait=h=>{keep();s.t+=h*60;s.weather.until=s.t+600;};const fin=()=>{while(s.activity){keep();sim.tick(1);}sim.out.length=0;};
 const say=(npc,re)=>{let v=sim.talk(npc),n=0;while(v&&n++<6){const i=v.opts.findIndex(o=>re.test(o.label));ok(i>=0,npc+': no option '+re+' in "'+v.text.slice(0,40)+'…" ['+v.opts.map(o=>o.label).join(' | ')+']');if(i<0)return;v=sim.pick(v,i);re=/./;if(v&&v.opts.length===1)break;}fin();};
 s.rel.marguerite=40;s.rel.ray=40;s.money=100;
 say('marguerite',/Can I do anything/);sim.give('water');say('marguerite',/Here/);wait(20);say('marguerite',/pick it up/);sim.give('rx');say('marguerite',/Here it is/);wait(22);say('marguerite',/walk over/);wait(42);say('marguerite',/Show me/);ok(s.q.marguerite===6&&s.flags.firstaid,'marguerite quest, q='+s.q.marguerite);
 say('ray',/First week/);ok(s.q.ray===1,'ray met, q='+s.q.ray);wait(14);say('ray',/get it/);sim.give('rayform');say('ray',/Here/);sim.give('raycopies');say('ray',/Originals/);wait(62);say('ray',/appeal/);wait(74);say('ray',/Thank you/);ok(s.q.ray===6&&sim.has('sleepingbag'),'ray quest, q='+s.q.ray);
 sim.give('bread');say('dev',/take this/);wait(12);say('dev',/look them up/);s.flags.dev_checked=1;say('dev',/scam/);say('dev',/Day labour/);sim.eff({labour:1});say('dev',/How did it go/);ok(s.q.dev===5&&sim.has('phone'),'dev quest, q='+s.q.dev);
 s.camp=80;const v=sim.talk('ray');ok(/stay/i.test(v.opts[0].label),'community ending offered');sim.pick(v,0);ok(s.ended&&s.ended.id==='community','community ending');}
// 7. bus lines: every stop reachable and on a line; lines stay on streets and cross the river only on bridges
for(let seed=1;seed<=40;seed++){const c=genCity(seed);
  for(const st of c.stops){const q={x:st.x,z:st.z};collide(c,q,.4);ok(Math.hypot(q.x-st.x,q.z-st.z)<.3,'seed '+seed+' stop inside a wall: '+st.name);}
  const on=new Set();ok(c.lines.length===3,'seed '+seed+' has '+c.lines.length+' lines');
  for(const L of c.lines){L.stops.forEach(x=>on.add(x));ok(L.stops.length>=2,'seed '+seed+' line '+L.id+' too short');
    ok(new Set(L.out.filter(p=>p.stop!==undefined).map(p=>p.stop)).size===L.stops.length,'seed '+seed+' line '+L.id+' path misses stops');
    for(let i=0;i+1<L.out.length;i++){const a=L.out[i],b=L.out[i+1];
      ok(Math.abs(a.x-b.x)<.01||Math.abs(a.z-b.z)<.01,'seed '+seed+' diagonal segment on line '+L.id);
      if(Math.abs(a.x-b.x)<.01){ok(Math.abs(a.x/125-Math.round(a.x/125))<1e-6,'seed '+seed+' segment off a street x='+a.x);
        if(Math.min(a.z,b.z)<c.river.z1&&Math.max(a.z,b.z)>c.river.z0&&Math.abs(a.z-b.z)>.01)ok(c.bridges.includes(a.x),'seed '+seed+' line '+L.id+' crosses the river off a bridge at x='+a.x);}
      else ok(Math.abs(a.z/125-Math.round(a.z/125))<1e-6,'seed '+seed+' segment off a street z='+a.z);}}
  ok(on.size===c.stops.length,'seed '+seed+': '+(c.stops.length-on.size)+' stops are on no line');
  ok(c.lines[2].stops.some(x=>c.lines[0].stops.includes(x))&&c.lines[2].stops.some(x=>c.lines[1].stops.includes(x)),'seed '+seed+' lines do not interchange');}
// 8. timetable: every listed departure is a real bus standing at that stop, heading the right way; buses terminate; nothing vanishes mid-trip
for(let seed=1;seed<=8;seed++){const c=genCity(seed),net=busNet(c);
  for(const st of c.stops){const sv=net.serving(st.id);ok(sv.length>=1,'seed '+seed+' nothing departs from '+st.name);
    for(const v of sv)for(const h of [8,13,21,2]){const t=1440*2+h*60,arr=net.arrivals(st.id,v.li,v.dir,t,3);ok(arr.length>=2,'seed '+seed+' '+st.name+' line '+v.li+' at '+h+':00 has '+arr.length+' departures');
      for(const a of arr){const S=net.state(a.li,a.k,a.t+.1);ok(S.at===st.id&&S.dir===a.dir,'seed '+seed+' bus not at '+st.name+' when timetabled');ok(net.running(a.li,a.k,a.t+.1),'seed '+seed+' timetabled bus is not running');}
      if(h===13&&arr.length>=2)ok(Math.abs(arr[1].t-arr[0].t-net.lines[v.li].h)<1,'seed '+seed+' daytime headway '+(arr[1].t-arr[0].t).toFixed(1));}}
  net.lines.forEach((L,li)=>{for(let k=0;k<L.N;k+=5){let prev=null,ends=0;for(let t=0;t<L.C;t+=.5){const S=net.state(li,k,t);if(S.end&&!(prev&&prev.end))ends++;
      if(prev&&net.running(li,k,t-.5)&&!net.running(li,k,t))ok(S.lay||prev.lay||S.j<=0||prev.end,'seed '+seed+' bus vanished mid-trip on line '+L.id);prev=S;}ok(ends===2,'seed '+seed+' line '+L.id+' bus '+k+' reached '+ends+' terminals in a cycle');}});
  if(seed===1)for(const L of net.lines)console.log('Line',L.id,L.title+':',c.stops[L.ends[0]].name,'↔',c.stops[L.ends[1]].name,'·',L.stops.length,'stops ·',Math.round(L.dirs[0].T),'min end to end · every',Math.round(L.h),'min ·',L.N,'buses');}
{const c=genCity(11),sim=new Sim(c,newState({seed:11,diff:'realistic'})),s=sim.s;let put=0;
 for(let i=0;i<400;i++){s.money=10;Object.assign(s.stats,{health:90});if(sim.inspect())put++;}ok(put>8&&put<60,'inspector rate '+put+'/400');
 s.money=1;ok(!sim.boardBus(false),'cannot pay with $1');s.money=5;ok(sim.boardBus(false)&&s.money===3,'fare charged');ok(sim.boardBus(true)&&s.money===3,'dodging costs nothing up front');}
// 8b. new places: every action list builds at every hour; bank, benefits, locker and warming centre behave
{const c=genCity(21),sim=new Sim(c,newState({seed:21,backstory:'cafe',diff:'realistic'})),s=sim.s,keep=()=>Object.assign(s.stats,{hunger:80,thirst:80,warmth:80,energy:80,hygiene:80,health:90,morale:70});
 ok(Object.keys(SERVICES).length===33,'service count '+Object.keys(SERVICES).length);
 for(const id in SERVICES){ok(SERVICES[id].short&&SERVICES[id].hrs&&SERVICES[id].blurb&&SERVICES[id].col,id+' missing data');let opened=0;
   for(let h=0;h<24*7;h++){s.t=1440*7+h*60;s.flags.coldNight=sim.day()-(sim.hour()<20?1:0);if(sim.isOpen(id)){opened++;ok(sim.svc(id).actions.length>0,id+' is open with nothing to do at hour '+h);}}
   ok(opened>0,id+' never opens');}
 const run=(id,re)=>{keep();const a=sim.svc(id).actions.find(a=>re.test(a.label));ok(a&&a.ok,'place: cannot "'+re+'" at '+id+(a?' ('+a.why+')':''));if(a&&a.ok)a.run();let g=0;while(s.activity&&g++<9000){keep();sim.tick(1);}sim.out.length=0;};
 s.t=sim.nextWeekday(10);s.weather.until=s.t+99999;s.money=300;s.way.step=2;
 run('bank',/Open a basic/);ok(s.flags.bank,'bank account');run('bank',/Deposit everything/);ok(s.money===10&&s.bank===290,'deposit: cash '+s.money+' bank '+s.bank);
 ok(sim.total()===300&&sim.pay(50)&&s.money===0&&s.bank===250,'pay() draws cash then bank');run('bank',/Withdraw \$20/);ok(s.money===20&&s.bank===230,'withdraw');
 run('benefits',/Make a claim/);ok(s.flags.ben_applied,'claim lodged');s.t+=6*1440;s.t=sim.nextWeekday(10);s.weather.until=s.t+99999;run('benefits',/Ask about your claim/);
 if(s.flags.ben_denied&&!s.flags.ben){run('benefits',/Lodge an appeal/);s.t+=4*1440;s.t=sim.nextWeekday(10);s.weather.until=s.t+99999;run('benefits',/Ask about your appeal/);}
 ok(s.flags.ben,'benefit approved (directly or on appeal)');{const b0=s.bank;while(sim.weekday()===0){keep();sim.tick(30);}while(!(sim.weekday()===0&&sim.hour()>=9.5)){keep();sim.tick(30);}ok(s.bank===b0+45,'benefit paid into the bank: '+b0+' → '+s.bank);}
 s.t=sim.nextWeekday(10);s.weather.until=s.t+99999;s.money=40;sim.out.length=0;run('storage',/Rent a locker/);sim.give('beans');const n0=s.inv.length;sim.lockerPut(s.inv.findIndex(e=>e.id==='beans'));ok(s.locker.length===1&&s.inv.length===n0-1,'locker put');
 const raw=sim.serialize(),sim2=new Sim(c,migrate(JSON.parse(raw)));ok(sim2.s.locker.length===1&&sim2.s.bank===s.bank,'locker and bank survive save/load');sim.lockerTake(0);ok(s.locker.length===0&&sim.has('beans'),'locker take');
 s.flags.coldNight=0;const tn=Math.floor(s.t/1440)*1440+22*60;ok(!sim.isOpen('warming',tn),'warming centre shut on a mild night');s.flags.coldNight=sim.day(tn);ok(sim.isOpen('warming',tn),'warming centre open on a cold night');
 s.t=tn;run('warming',/camp bed/);ok(sim.hour()>5&&sim.hour()<6,'slept at the warming centre until '+sim.hour());
 s.t=sim.nextWeekday(12);s.weather.until=s.t+99999;s.money=30;run('post',/Write and post/);s.t+=4*1440;s.t=sim.nextWeekday(12);s.weather.until=s.t+99999;const m0=s.stats.morale;keep();sim.svc('post').actions[0].run();ok(!s.flags.letter,'letter answered or returned');
 s.money=60;s.t=Math.floor(s.t/1440)*1440+1440+16*60;run('hostel',/Dorm bed/);ok(s.flags._hbed,'hostel bed');s.t=Math.floor(s.t/1440)*1440+21*60;run('hostel',/bunk/);
 s.money=60;s.t=Math.floor(s.t/1440)*1440+13*60;run('gurdwara',/langar/);run('cinema',/Ticket/);run('gym',/Day pass/);while(sim.weekday()!==1)s.t+=1440;s.t=Math.floor(s.t/1440)*1440+11*60;s.weather.until=s.t+99999;run('foodbank',/tea/);run('foodbank',/food parcel/);ok(sim.has('beans'),'food parcel received');}
// 9. backstories
{const ids=Object.keys(BACKSTORIES);ok(ids.length===56,'backstory count '+ids.length);
 for(const id of ids){const b=BACKSTORIES[id];ok(b.line.length<=200,id+' line too long ('+b.line.length+')');ok(b.items.includes('keepsake'),id+' has no keepsake');
   for(const it of b.items)ok(ITEMS[it],id+' unknown item '+it);for(const n in b.rel)ok(NPCS[n],id+' unknown contact '+n);
   const sim=new Sim(genCity(3),newState({seed:3,backstory:id}));ok(sim.has('keepsake'),id+' keepsake not given');ok(sim.s.money===b.money,id+' money');
   ok(sim.s.way.step===(b.items.includes('id')?1:0),id+' way step '+sim.s.way.step);}}
// 10. interiors: every interaction point and the exit can be reached on foot from the door
function audit(k,tag){
  const G=.3,nx=Math.ceil(k.W/G),nz=Math.ceil(k.D/G),free=new Uint8Array(nx*nz),seen=new Uint8Array(nx*nz),cx=i=>-k.W/2+(i+.5)*G,cz=j=>-k.D/2+(j+.5)*G;
  for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){const p={x:cx(i),z:cz(j)};collideIn(k,p,.4);free[i+j*nx]=Math.hypot(p.x-cx(i),p.z-cz(j))<1e-6?1:0;}
  const si=Math.floor((k.spawn.x+k.W/2)/G),sj=Math.floor((k.spawn.z+k.D/2)/G);ok(free[si+sj*nx],tag+' spawn blocked');
  const q=[si+sj*nx];seen[q[0]]=1;while(q.length){const c=q.pop(),i=c%nx,j=(c-i)/nx;for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]]){const I=i+a,J=j+b;if(I<0||J<0||I>=nx||J>=nz)continue;const n=I+J*nx;if(free[n]&&!seen[n]){seen[n]=1;q.push(n);}}}
  for(const it of k.inter){let r=false;for(let i=0;i<nx&&!r;i++)for(let j=0;j<nz;j++)if(seen[i+j*nx]&&Math.hypot(cx(i)-it.x,cz(j)-it.z)<1.6){r=true;break;}ok(r,tag+': cannot reach "'+it.label+'" at '+it.x+','+it.z);}
}
{let n=0;for(const seed of [1,2,3]){const c=genCity(seed);for(const id in SERVICES){audit(layoutFor(c,'svc:'+id),'seed '+seed+' '+id);n++;}}
 const c=genCity(1),kinds={};for(const b of c.buildings){const key=b.kind+(b.sub||'');if(b.kind==='svc'||(kinds[key]||0)>=6)continue;kinds[key]=(kinds[key]||0)+1;audit(layoutFor(c,'b:'+b.bi),'building '+b.bi+' '+key);n++;}
 for(const b of c.buildings)if(b.kind!=='svc'){const k=layoutFor(c,'b:'+b.bi);ok(k.inter.some(x=>x.type==='exit'),'building '+b.bi+' has no exit');}
 console.log('interiors audited:',n,'('+Object.keys(kinds).length+' building types) · every one of',c.buildings.length,'buildings generates an interior');}
// 11. showing actions: every stage direction uses a real pose; rooms have somewhere to sit, lie and queue
{const P=new Set(POSES);
 for(const [label,want] of [['Eating a hot meal','eat'],['Showering','shower'],['Reading','read'],['Waiting in the bed queue','queue'],['Day labour','carry'],['Working your shift','scrub'],['Playing cards','cards'],['Tea and a biscuit','drink'],['Coffee','drink'],['Filling in the form','write'],['In the TV room','watch'],['Washing up','wash'],['Eating langar','eat'],['Walking the galleries','browse'],['Unloading the van','carry'],['Dozing on a bench','doze'],['Showering, then floating','swim'],['Wiping tables','wipe']]){
   const sp=stageFor({kind:'do',label});ok(sp.pose===want,'stage for "'+label+'" is '+sp.pose+', wanted '+want);}
 ok(stageFor({kind:'sleep',label:'Sleeping'}).pose==='lie'&&stageFor({kind:'ask',label:'x'}).pose==='beg'&&stageFor({kind:'do',label:'zzz',rest:true}).pose==='sit','default stages');
 for(const l of ['a','Coffee','Search the bin','Knock','Hot dog'])ok(P.has(gestureFor(l).pose),'gesture pose');
 for(const k in NOSEAT)ok(P.has(k)&&P.has(NOSEAT[k]),'NOSEAT '+k);
 const F={lL:{},lR:{},aL:{},aR:{},head:{},torso:{}};for(const k in F)F[k]={rotation:{x:0,y:0,z:0,set(a,b,c){this.x=a;this.y=b;this.z=c;}}};
 for(const p of POSES)for(const t of [0,.7,3.1]){const r=pose(F,p,t,.45);ok(Number.isFinite(r.y)&&Number.isFinite(r.pitch)&&Number.isFinite(F.aR.rotation.x),'pose '+p+' not finite');}
 const c=genCity(4),free=(k,t)=>k.anchors.filter(a=>a.type===t&&!a.taken).length;
 for(const id of ['shelter','library','clinic','soupkitchen','church','diner','busstation','cinema','community','hospital','rail','benefits','laundromat','cityhall','gym','museum'])ok(free(layoutFor(c,'svc:'+id),'seat')>0,id+' has no free seat');
 for(const id of ['shelter','hostel','warming','motel'])ok(free(layoutFor(c,'svc:'+id),'bed')>0,id+' has no bed');
 for(const id of ['shelter','soupkitchen','jobcenter','foodbank','benefits','post','gurdwara','bank']){const k=layoutFor(c,'svc:'+id);ok(k.queues.length===1,id+' has no queue');
   for(const q of k.queues)for(let i=0;i<=q.n;i++){const x=q.hx+q.dx*i,z=q.hz+q.dz*i;ok(Math.abs(x)<k.W/2-.3&&Math.abs(z)<k.D/2-.3,id+' queue leaves the room');}}
 for(const id in SERVICES){const k=layoutFor(c,'svc:'+id);for(const a of k.anchors)ok(Math.abs(a.x)<=k.W/2&&Math.abs(a.z)<=k.D/2&&Number.isFinite(a.ry),id+' anchor out of the room');}
 for(const x of ['site','kitchen']){const k=layoutFor(c,'x:'+x);ok(k.inter.some(i=>i.type==='exit'),x+' scene has no exit');audit(k,'scene '+x);}
 ok(layoutFor(c,'x:kitchen').anchors.some(a=>a.type==='sink')&&layoutFor(c,'x:site').way.length>=2,'work scenes set up');}
console.log(fails?fails+' FAILURES':'ALL SELF-TESTS PASSED');process.exit(fails?1:0);
