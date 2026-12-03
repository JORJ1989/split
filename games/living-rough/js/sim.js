/** Game simulation: time, weather, stats, inventory, services, sleep, people, the Way Out. Pure logic, no DOM or Three.js. */
import {RNG,clamp,hash3,hashStr} from './core.js';
import {TUNING,ITEMS,SERVICES,SEASONS,WEEKDAYS,DISTRICTS,NPCS,DIALOGUE,VIGNETTES,WAY,TUT,SAVE_VERSION,SHOPS,NOTES} from './data.js';
import {BACKSTORIES} from './backstories.js';
import {placeActions,restroomState} from './places.js';
import {FIND,COLLECTIBLES,NEW_ITEMS} from './items2.js';
import {SLOT_OF} from './maps.js';

const FREE=id=>{const t=ITEMS[id].type;return t==='doc'||t==='key';};
export const WEIGHTS=[
  {clear:3,overcast:4,rain:3,heavyrain:1,wind:2,fog:2},
  {clear:2,overcast:4,snow:4,wind:2,fog:1,rain:1},
  {clear:4,overcast:3,rain:3,heavyrain:1,wind:1,fog:1},
  {clear:7,overcast:2,rain:1,heavyrain:1,wind:1}
];

/** Create a fresh save state. o: {seed,name,backstory,diff,perma} */
export function newState(o){
  const b=BACKSTORIES[o.backstory]||BACKSTORIES.eviction;
  return {v:SAVE_VERSION,map:o.map||'city',inside:null,seed:o.seed>>>0,diff:o.diff||'realistic',perma:!!o.perma,name:o.name||'Sam',backstory:b.id,
    t:5*60+30,rngS:hash3(o.seed,91,3),weather:{type:'overcast',until:0},wet:0,
    stats:{hunger:62,thirst:55,warmth:70,energy:72,hygiene:70,health:90,morale:55},
    money:b.money,inv:[],worn:[],slots:8,pos:null,flags:{},rel:Object.assign({},b.rel),q:{},qt:{},way:{step:0},looted:{},camp:0,sick:0,hosp:0,
    day:{earned:0,spent:0,meals:0,talked:0},lastSleepQ:0,known:{svc_shelter:1,svc_library:1,svc_soupkitchen:1,svc_outreach:1},
    bank:0,benDue:0,locker:[],found:[],journal:[],labourDays:0,shifts:0,tut:0,activity:null,choice:null,ended:null,appts:[],start:b.items.slice()};
}
/** Upgrade an older save to the current format. */
export function migrate(s){
  if(!s||typeof s!=='object'||!s.stats)throw new Error('Not a Living Rough save');
  if((s.v||0)<SAVE_VERSION){console.info('[save] migrating v'+(s.v||0)+' → v'+SAVE_VERSION);if(!s.map)s.map='city';if(s.slots>=18&&!s.flags.own_backpack)s.flags.own_backpack=1;
  if((s.v||0)<3){s.pos=null;s.inside=null;s.ride=null;console.info('[save] the city layout changed: you will start outside the shelter');}s.v=SAVE_VERSION;}
  s.locker=s.locker||[];s.bank=s.bank||0;s.benDue=s.benDue||0;s.found=s.found||[];if(s.ride&&s.ride.li===undefined)s.ride=null;
  s.appts=s.appts||[];s.known=s.known||{};s.qt=s.qt||{};s.looted=s.looted||{};s.journal=s.journal||[];
  return s;
}

export class Sim{
  constructor(city,state){
    this.city=city;this.s=state;this.rng=new RNG(state.rngS);this.out=[];this.dayMinutes=24;
    this.env={district:'services',fire:false,cover:false,fast:false,inside:null,place:''};this.unit='F';
    if(state.start){for(const id of state.start)this.give(id);delete state.start;
      for(const k in state.rel){const to=SLOT_OF[k]&&city.cast[SLOT_OF[k]];if(to&&to!==k){state.rel[to]=state.rel[k];delete state.rel[k];}}   // a contact from your past is whoever fills that role here
      if(this.has('id')&&state.way.step===0)state.way.step=1;}
  }
  // ---- time ----
  get minPerSec(){return 1440/(this.dayMinutes*60);}
  hour(t=this.s.t){return (t/60)%24;}
  day(t=this.s.t){return Math.floor(t/1440)+1;}
  weekday(t=this.s.t){return Math.floor(t/1440)%7;}
  season(t=this.s.t){return Math.floor(Math.floor(t/1440)/7)%4;}
  clockText(t=this.s.t){const h=Math.floor(this.hour(t)),m=Math.floor(t%60);return ((h+11)%12+1)+':'+String(m).padStart(2,'0')+(h<12?' AM':' PM');}
  when(t){return WEEKDAYS[this.weekday(t)]+' (day '+this.day(t)+') at '+this.clockText(t);}
  nextWeekday(hour){let d=this.day(),t;do{t=d*1440+hour*60;d++;}while(this.weekday(t)>=5);return t;}
  temp(t=this.s.t){const hr=this.hour(t),base=this.city.map.temps[this.season(t)],w={clear:1,overcast:0,rain:-2,heavyrain:-3,wind:-1,fog:-1,snow:-3}[this.s.weather.type];return base+Math.cos((hr-15)/24*Math.PI*2)*(this.city.map.swing||5)+w;}
  isOpen(id,t=this.s.t){
    const S=SERVICES[id],h=this.hour(t);if(!this.city.services[id])return false;
    if(id==='warming'&&this.city.map.cool)return h>=11&&h<19&&this.temp(Math.floor(t/1440)*1440+15*60)>=32;   // a cooling centre opens on hot days
    if(id==='warming'&&this.season(t)!==1&&this.s.flags.coldNight!==(h>=20?this.day(t):this.day(t)-1))return false;
    return !!S.days[this.weekday(t)]&&S.spans.some(([a,b])=>h>=a&&h<b);
  }
  /** Temperature as text in the chosen unit (F by default). */
  tempText(c=this.temp()){return this.unit==='C'?Math.round(c)+'°C':Math.round(c*9/5+32)+'°F';}
  // ---- phone calls: need a phone and a SIM ----
  canCall(){return this.has('phone')&&!!this.s.flags.sim;}
  /** Who you can ring: people you have met and places you have found. */
  contacts(){
    const s=this.s,people=[],places=[],here=Object.values(this.city.cast);
    for(const k of here)if(s.known['npc_'+k])people.push({id:'npc:'+k,name:NPCS[k].name,ok:!!NPCS[k].phone,why:NPCS[k].phone?(NPCS[k].inside?SERVICES[NPCS[k].inside].short+' desk':'Mobile'):'No phone. '+NPCS[k].where});
    for(const id in this.city.services)if(s.known['svc_'+id]&&id!=='fridge'&&id!=='restroom')places.push({id:'svc:'+id,name:SERVICES[id].name,ok:true,why:this.isOpen(id)?'Open now':'Closed now'});
    return {people,places};
  }
  /** Ring someone. Takes four minutes. Returns {name, lines, actions:[{label,run}]}; actions are things you can settle over the phone. */
  call(cid){
    const s=this.s,[kind,id]=cid.split(':'),out={name:'',lines:[],actions:[]},OK={outreach:/Request a caseworker/,benefits:/Ask about your claim|Ask about your appeal|Check your claim/,jobcenter:/Apply for a steady job/};
    this.advance(4);if(s.ended)return out;
    const desk=(sid,max)=>{for(const a of this.svc(sid).actions){if(OK[sid]&&OK[sid].test(a.label)&&a.ok)out.actions.push({label:a.label+' (by phone)',run:a.run});
      else if(out.lines.length<max&&!/Sit |Talk to/.test(a.label))out.lines.push((a.ok?'If you come in: ':'Not right now: ')+a.label.replace(/ · .*$/,'')+(a.ok?'.':' ('+a.why+').'));}};
    if(kind==='svc'){
      const S=SERVICES[id];out.name=S.name;
      if(!this.isOpen(id)){out.lines.push('A recorded message: "You have reached '+S.name+'. We are closed. '+S.hrs+'"');return out;}
      out.lines.push('"'+S.name+'. How can I help?"');out.lines.push('Hours: '+S.hrs);
      if(id==='depot')out.lines.push('Today\'s rates: cans $'+this.canRate().toFixed(2)+' each, scrap $'+this.scrapRate().toFixed(2)+' each.');
      if(id==='shelter')out.lines.push('"Beds go by the queue at six. '+(this.season()===1?'It is winter, so come early.':'Most nights about half the queue gets in.')+'"');
      if(id==='bank'&&s.flags.bank)out.lines.push('Your balance is $'+(s.bank||0).toFixed(2)+'.');
      if(id==='post')out.lines.push(s.benDue>0||(s.flags.letter&&s.t-s.flags.letter>=4320)?'"There is something here for you at general delivery."':'"Nothing waiting under your name."');
      if(id==='warming')out.lines.push('"We are open tonight. Camp beds until they run out."');
      desk(id,8);return out;
    }
    const N=NPCS[id],q=s.q[id]||0,up=N.inside?this.isOpen(N.inside):(this.hour()>=8&&this.hour()<22);out.name=N.name;
    if(!up){out.lines.push('It rings out. '+(N.inside?'Nobody is at the desk at this hour.':'No answer. Probably asleep, or out of battery.'));return out;}
    s.flags.lastTalk=s.t;if(s.flags['call_'+id]!==this.day()){s.flags['call_'+id]=this.day();this.addRel(id,1);s.day.talked++;}
    if(!['tasha','owen','dev','lucia'].includes(id)){if(N.inside==='outreach'){out.lines.push('"Outreach, '+N.name+' speaking. Where you are: '+this.wayHint()+'"');desk('outreach',5);}else out.lines.push(N.callLine||'"Hello? …Oh, it is you. Come by when you can."');}
    else if(id==='tasha'){out.lines.push('"Outreach, Tasha speaking. …Hi'+((s.rel.tasha||0)>=20?', '+s.name:'')+'. Where you are: '+this.wayHint()+'"');desk('outreach',5);}
    else if(id==='owen')out.lines.push('"Public Library. …Oh, hello. We close at seven. '+(q===1&&(s.rel.owen||0)>=15?'Come by the desk, I have a form for you.':'The computers are quiet this afternoon, if you need one.')+'"');
    else if(id==='dev')out.lines.push({0:'"Who is this? …Oh. Hey. Come find me outside the bus station."',1:'"Got a line on a job. Come by, I want your opinion on something."',2:s.flags.dev_checked?'"You looked them up? Do not tell me on the phone. Come by."':'"Did you look them up yet? Library computers. I am not paying forty dollars for nothing."',10:'"Start Monday! …Probably. Come by."',3:'"So what do people do for real money? Come and tell me."',4:s.flags.dev_laboured?'"Come by. I have got something for you."':'"Six a.m., Job Center. I will be there. Four alarms."',5:'"Cannot talk long, shift tomorrow. Listen to me. Shift tomorrow."'}[q]||'"Hey. Come by the bus station."');
    else out.lines.push({0:'"Yes? …Sorry, I thought you were the school."',1:'"Registration is at nine and I cannot leave the car. If you could come by the church early…"',2:'"We are waiting to hear. Come by when you can."',3:'"Ana says hello. She wants to know if you got a hat yet."'}[q]||'"Hello?"');
    return out;
  }
  restroomState(){return restroomState(this.s.seed,this.day());}
  /** Cash plus bank balance. */
  total(){return this.s.money+(this.s.bank||0);}
  /** Pay from cash first, then the bank. Returns false if you cannot cover it. */
  pay(n){const s=this.s;if(this.total()<n)return false;const c=Math.min(s.money,n);s.money=Math.round((s.money-c)*100)/100;s.bank=Math.round(((s.bank||0)-(n-c))*100)/100;s.day.spent+=n;return true;}
  lockerPut(i){const s=this.s,e=s.inv[i];if(!e||e.id==='keepsake')return;s.locker=s.locker||[];if(s.locker.length>=12){this.note('The locker is full.','warn');return;}s.inv.splice(i,1);s.locker.push(e);}
  lockerTake(i){const s=this.s,e=(s.locker||[])[i];if(!e)return;if(!FREE(e.id)&&this.slotsUsed()>=s.slots){this.note('No room to carry it.','warn');return;}s.locker.splice(i,1);s.inv.push(e);}

  // ---- inventory ----
  has(id){return this.s.worn.includes(id)||this.s.inv.some(e=>e.id===id);}
  count(id){return this.s.inv.reduce((n,e)=>n+(e.id===id?e.q:0),0);}
  slotsUsed(){return this.s.inv.filter(e=>!FREE(e.id)).length;}
  hasFood(){return this.s.inv.some(e=>ITEMS[e.id].type==='food');}
  give(id,q=1){
    const s=this.s,d=ITEMS[id];if(!d)return false;
    if(id==='backpack'||d.slots){if(!s.flags['own_'+id]){s.flags['own_'+id]=1;s.slots+=d.slots||10;}return true;}   // bags add pockets and are not carried themselves
    if(d.type==='collect'){s.col=s.col||[];if(!s.col.includes(id)){s.col.push(id);if(s.col.length===COLLECTIBLES.length)this.note('That is all twenty. A whole city\'s worth of small lost things, and you found them.','good');}}
    if(d.type==='wear'&&!s.worn.includes(id)){s.worn.push(id);return true;}
    if(d.stack){let e=s.inv.find(x=>x.id===id&&x.q<d.stack);
      while(q>0){if(!e){if(this.slotsUsed()>=s.slots)return false;e={id,q:0};s.inv.push(e);}const n=Math.min(q,d.stack-e.q);e.q+=n;q-=n;if(q>0)e=null;}
      return true;}
    for(let i=0;i<q;i++){if(!FREE(id)&&this.slotsUsed()>=s.slots)return false;s.inv.push({id,q:1,born:s.t});}
    return true;
  }
  take(id,q=1){const s=this.s;for(let i=s.inv.length-1;i>=0&&q>0;i--){const e=s.inv[i];if(e.id!==id)continue;const n=Math.min(q,e.q);e.q-=n;q-=n;if(e.q<=0)s.inv.splice(i,1);}return q<=0;}
  unwear(id){const s=this.s,i=s.worn.indexOf(id);if(i<0)return;if(this.slotsUsed()>=s.slots){this.note('No room to carry it.','warn');return;}s.worn.splice(i,1);s.inv.push({id,q:1,born:s.t});}
  use(i){
    const s=this.s,e=s.inv[i];if(!e)return;const d=ITEMS[e.id],st=s.stats,F=s.flags;
    const apply=skip=>{for(const k of ['hunger','thirst','health','morale','warmth','energy','hygiene'])if(d[k]&&k!==skip)st[k]=clamp(st[k]+d[k],0,100);},one=()=>{if(d.stack)this.take(e.id,1);else s.inv.splice(i,1);};
    if(d.re){   // reusable things: a book, a radio, a toothbrush
      if(F['use_'+e.id]&&s.t-F['use_'+e.id]<d.re*60){this.note('Not again so soon. Give it a few hours.');return;}
      F['use_'+e.id]=s.t;apply();this.advance(d.type==='hygiene'?5:20);this.note(d.useNote||'You use the '+d.n.toLowerCase()+'.');return;}
    switch(d.type){
      case 'food':{const off=d.spoil&&s.t-e.born>d.spoil*60;apply();s.inv.splice(i,1);s.day.meals++;F.ate=s.t;
        if((off&&this.rng.chance(.5))||(d.risky&&this.rng.chance(d.risky))){s.sick=1;this.note('That was a mistake. Your stomach turns within the hour.','bad');}
        else this.note(off?'Past its best. You eat it anyway.':'You eat the '+d.n.toLowerCase()+'.');break;}
      case 'drink':{const off=d.spoil&&s.t-e.born>d.spoil*60;apply();s.inv.splice(i,1);F.drank=s.t;
        if(e.id==='water'){this.give('emptybottle');this.note('You drink. You keep the bottle.');}else if(off&&this.rng.chance(.5)){s.sick=1;this.note('It had turned. You will regret that.','bad');}else this.note('You drink the '+d.n.toLowerCase()+'.');break;}
      case 'med':one();
        if(e.id==='medicine'){st.health=clamp(st.health+10,0,100);if(s.sick){s.sick=0;this.note('The fever eases off by degrees.','good');}else this.note('You take it. It helps a little.');}
        else{apply();if(d.cure&&s.sick&&this.rng.chance(d.cure)){s.sick=0;this.note('It settles your chest. By evening the fever has gone.','good');}else this.note('You use the '+d.n.toLowerCase()+'.');}break;
      case 'hygiene':one();apply();this.note(e.id==='hygienekit'?'Teeth, face, hands. It changes how you stand.':'You clean up with the '+d.n.toLowerCase()+'.');break;
      case 'use':one();apply();if(d.flag)F[d.flag]=d.flag==='passDay'?this.day():s.t;this.note(d.useNote||'You use the '+d.n.toLowerCase()+'.');break;
      case 'wear':if(!s.worn.includes(e.id)){s.inv.splice(i,1);s.worn.push(e.id);}else this.note('You are already wearing one.');break;
      default:this.note(d.desc||'Nothing to do with that right now.');
    }
  }
  drop(i){const e=this.s.inv[i];if(!e||FREE(e.id))return;this.s.inv.splice(i,1);this.note('You leave the '+ITEMS[e.id].n.toLowerCase()+' behind.');}
  clothWarm(){return Math.min(18,this.s.worn.reduce((n,id)=>n+(ITEMS[id].warm||0),0));}
  /** Everything you own, carried or worn. */
  owned(){return this.s.worn.concat(this.s.inv.map(e=>e.id));}
  /** How much rain or sun still gets through what you have: 1 = all of it. */
  shield(key){let k=1;for(const id of this.owned()){const v=ITEMS[id][key];if(v&&(ITEMS[id].type!=='wear'||this.s.worn.includes(id)))k=Math.min(k,v);}return k;}
  /** The best instrument you carry, or null. */
  instrument(){let b=null;for(const e of this.s.inv)if(ITEMS[e.id].busk&&(!b||ITEMS[e.id].busk>ITEMS[b].busk))b=e.id;return b;}
  sleepGear(){let g=0;for(const id of new Set(this.owned()))g+=ITEMS[id].sleep||0;return Math.min(22,g);}
  price(id){const r=new RNG(hash3(this.s.seed,Math.floor(this.s.t/10080),hashStr(id)));return Math.max(1,Math.round(ITEMS[id].price*(.88+r.next()*.24)));}
  canRate(){const r=new RNG(hash3(this.s.seed,Math.floor(this.s.t/10080),77));return Math.round((.08+r.next()*.08)*100)/100;}
  scrapRate(){const r=new RNG(hash3(this.s.seed,Math.floor(this.s.t/10080),78));return Math.round((.6+r.next()*.8)*100)/100;}

  // ---- messages ----
  note(text,kind='info'){this.out.push({type:'note',text,kind});const j=this.s.journal;j.push('Day '+this.day()+', '+this.clockText()+': '+text);if(j.length>60)j.shift();}
  think(key,text){const f=this.s.flags;if(f['th_'+key]&&this.s.t-f['th_'+key]<300)return;f['th_'+key]=this.s.t;this.out.push({type:'thought',text});}
  card(title,text,sub){this.out.push({type:'card',title,text,sub});}
  addRel(n,d){this.s.rel[n]=clamp((this.s.rel[n]||0)+d,-100,100);}

  // ---- conditions and effects (shared by dialogue and services) ----
  ok(c,npc){
    if(!c)return true;const s=this.s;
    if(c.q&&(s.q[c.q[0]]||0)!==c.q[1])return false;
    if(c.qmin&&(s.q[c.qmin[0]]||0)<c.qmin[1])return false;
    if(c.flag&&!s.flags[c.flag])return false;
    if(c.nflag&&s.flags[c.nflag])return false;
    if(c.has&&!this.has(c.has))return false;
    if(c.nhas&&this.has(c.nhas))return false;
    if(c.food&&!this.hasFood())return false;
    if(c.rel&&(s.rel[c.rel[0]]||0)<c.rel[1])return false;
    if(c.w&&s.t-(s.qt[npc]||0)<c.w*60)return false;
    if(c.camp&&s.camp<c.camp)return false;
    return true;
  }
  eff(e){
    if(!e)return;const s=this.s;
    if(e.st)for(const k in e.st)s.stats[k]=clamp(s.stats[k]+e.st[k],0,100);
    if(e.money){s.money=Math.max(0,Math.round((s.money+e.money)*100)/100);if(e.money>0)s.day.earned+=e.money;else s.day.spent-=e.money;}
    if(e.take)for(const id of [].concat(e.take))this.take(id);
    if(e.takeFood){const i=s.inv.findIndex(x=>ITEMS[x.id].type==='food');if(i>=0)s.inv.splice(i,1);}
    if(e.give)for(const id of [].concat(e.give)){if(id==='phone'&&this.has('phone')){s.money+=20;continue;}if(id==='sleepingbag'&&this.has('sleepingbag')){s.money+=25;continue;}if(!this.give(id,id==='hygienekit'?3:1))this.note('No room for the '+ITEMS[id].n.toLowerCase()+'. You leave it.','warn');}
    if(e.flag)s.flags[e.flag]=s.t;
    if(e.rel)this.addRel(e.rel[0],e.rel[1]);
    if(e.q){s.q[e.q[0]]=e.q[1];s.qt[e.q[0]]=s.t;}
    if(e.camp)s.camp=clamp(s.camp+e.camp,0,100);
    if(e.reveal)s.known['grp_'+e.reveal]=1;
    if(e.sick!==undefined)s.sick=e.sick;
    if(e.wet!==undefined)s.wet=e.wet;
    if(e.meal){s.day.meals++;s.flags.ate=s.t;}
    if(e.talk)s.flags.lastTalk=s.t;
    if(e.vig){this.note(this.rng.pick(VIGNETTES));s.flags.lastTalk=s.t;}
    if(e.jobday)s.flags.lastShiftDay=this.day();
    if(e.labour){s.labourDays++;if((s.q.dev||0)===4&&s.flags.dev_invited&&!s.flags.dev_laboured){s.flags.dev_laboured=s.t;this.note('Dev showed up ten minutes early, and worked like he had something to prove.','good');}}
    if(e.shift){s.shifts++;if(s.way.step===4&&s.shifts>=3)this.setWay(5);else this.note('Shift done. $'+TUNING.shiftPay+', and a staff meal eaten standing up.','good');}
    if(e.note)this.note(e.note);
    if(e.way!==undefined)this.setWay(e.way);
    if(e.act)this.act('do',e.act.min,e.act.label,{eff:e.act.eff,locked:true});
    if(e.busHere)this.out.push({type:'busHere'});
    if(e.leave)this.out.push({type:'leave'});
    if(e.end)this.end(e.end);
  }
  setWay(n){const s=this.s,up=n>s.way.step;s.way.step=n;if(up)this.card('Chapter '+(n+1)+' · '+WAY[n].title,WAY[n].line,'The Way Out');}
  wayHint(){return WAY[this.s.way.step].hint;}
  goal(){return this.s.tut<TUT.length?TUT[this.s.tut]:this.wayHint();}
  goalTarget(){const s=this.s;if(s.tut<4)return ['library','soupkitchen','outreach','shelter'][s.tut];const W=s.way.step;if(W===0)return this.has('idform')?'library':'outreach';if(W===2)return this.has('phone')?'store':'pawn';if(W===4)return 'jobcenter';return 'outreach';}
  speedFactor(){return (this.s.stats.morale<20?.85:1)*(this.s.sick?.9:1);}
  hint(){
    const s=this.s,st=s.stats,open=id=>this.isOpen(id);
    if(s.sick||st.health<35)return open('clinic')?'You need the clinic. It is open now.':'You need the clinic (Mon–Fri, 9–4). Until then: rest, water, warmth.';
    if(st.thirst<35)return this.has('water')?'Drink the water you are carrying (Tab).':open('library')?'Thirst first. The library has a fountain.':'Thirst first. The park fountain, or a bottle from the Corner Store.';
    if(st.warmth<35)return open('warming')?'St. Brendan\'s Hall is open as a warming centre tonight. Go there.':'Get out of the weather: the library, the church, the museum or the diner. Dry off before night.';
    if(st.hunger<35)return open('soupkitchen')?"St. Brendan's Kitchen is serving now.":"Food: St. Brendan's Kitchen, 11:30–1:30 and 5–6:30. Bins as a last resort.";
    if(st.energy<25)return 'You need rest. Sit indoors, or find somewhere to sleep if it is late.';
    if(st.hygiene<30)return 'Wash: the laundromat sink, the bus station restroom, or a shelter shower.';
    if(st.morale<30)return 'Talk to someone. The fire at the encampment in the evening, or counselling at the clinic.';
    return this.goal();
  }

  // ---- the clock ----
  /** Advance by real seconds. Activities run time faster. */
  tick(dt){
    const s=this.s;if(s.ended||s.choice)return;
    const a=s.activity;let dm=a?Math.min(a.left,a.rate*dt):this.minPerSec*dt;
    while(dm>1e-6){const st=Math.min(dm,10);this.advance(st);dm-=st;if(s.ended)return;if(a){if(s.activity!==a)return;a.left-=st;}}
    if(a&&a.left<=1e-3){s.activity=null;this.finish(a);}
  }
  envNow(){const a=this.s.activity,e=this.env,I=e.inside;return {indoors:!!((a&&a.indoors)||(I&&I.heated)),cover:!!(I||e.cover||(a&&(a.cover||a.indoors))),fire:!!(e.fire||(a&&a.fire)),warm:((a&&a.warm)||0)+(I&&!I.heated?I.warm:0)};}
  rollWeather(){const s=this.s,W=(this.city.map.weather||WEIGHTS)[this.season()];let tot=0;for(const k in W)tot+=W[k];let r=this.rng.next()*tot;for(const k in W){r-=W[k];if(r<=0){s.weather.type=k;break;}}s.weather.until=s.t+this.rng.range(180,480);}
  advance(m){
    const s=this.s,h=m/60,st=s.stats,D=TUNING.diff[s.diff],a=s.activity,sleeping=!!(a&&a.kind==='sleep'),prev=s.t;
    s.t+=m;
    if(s.t>=s.weather.until)this.rollWeather();
    const env=this.envNow(),w=s.weather.type,wetting=(w==='rain'||w==='heavyrain'||w==='snow')&&!env.cover;
    s.wet=clamp(s.wet+(wetting?(w==='heavyrain'?80:w==='rain'?40:15)*this.shield('rain'):-(env.indoors?45:env.fire?60:12))*h,0,100);
    let Te=env.indoors?21:this.temp()+this.clothWarm()+env.warm+(env.fire?10:0)-s.wet/100*7-(w==='wind'&&!env.cover?3:0);
    if(sleeping&&!env.indoors)Te+=a.gear-2;
    st.warmth+=(clamp(100-Math.max(0,16-Te)*5,0,100)-st.warmth)*Math.min(1,.6*h);
    const k=D.drain*(sleeping?.55:1);
    // heat: out in the open above about 31°C (88°F) you dry out fast; a sun hat or sunscreen takes the edge off
    const hot=!env.indoors&&!env.cover&&this.temp()>31?Math.min(this.shield('sun'),s.flags.sunscreen&&s.t-s.flags.sunscreen<360?.6:1):0;
    if(hot&&!a)this.think('heat','The heat is coming up off the pavement. Shade and water, now.');
    st.hunger-=TUNING.drain.hunger*k*h;st.thirst-=TUNING.drain.thirst*k*h*(1+.9*hot);if(hot)st.energy-=1.2*hot*h;
    if(this.has('luckycharm'))st.morale+=.08*h;
    if(sleeping){const q=(a.q||clamp(.3+.4*a.safe+(a.gear>0?.1:0),.2,.85))*(a.indoors?1:.55+.45*st.warmth/100);st.energy+=q*12.5*h;a.sumQ+=q*m;}
    else if(a&&a.rest)st.energy+=4*h;
    else st.energy-=TUNING.drain.energy*D.drain*(st.warmth<30?1.5:1)*(s.sick?1.4:1)*(this.env.fast?2.2:1)*h;
    st.hygiene-=TUNING.drain.hygiene*D.drain*(s.wet>60?1.3:1)*h;
    let dmr=-.35;if(st.hunger<20||st.thirst<20)dmr-=1;if(st.hygiene<25)dmr-=.4;if(st.warmth<25)dmr-=.8;if(this.has('keepsake'))dmr+=.25;if(s.t-(s.flags.lastTalk||0)>2880)dmr-=.4;if(env.fire)dmr+=1.5;
    st.morale+=dmr*h*(sleeping?.3:1);
    let dh=0;if(st.hunger<=0)dh-=3;if(st.thirst<=0)dh-=5;if(st.warmth<15)dh-=st.warmth<=1?6:2;if(s.sick)dh-=1;if(st.energy<=0)dh-=1.5;
    if(dh===0&&st.hunger>45&&st.thirst>45&&st.warmth>45)dh=s.flags.firstaid?1.6:1;
    st.health+=dh*h;
    if(!s.sick&&(st.warmth<20||s.wet>80)&&this.rng.chance(.04*h)){s.sick=1;this.note('A shiver that does not stop. You are coming down with something.','bad');}
    for(const key in st)st[key]=clamp(st[key],0,100);
    if(st.health<=0){this.hospital();return;}
    if(!a){
      if(st.thirst<25)this.think('thirst','Mouth like paper. Water first, everything else after.');
      else if(st.hunger<25)this.think('hunger','Stomach is past growling. Need to eat something today.');
      else if(st.warmth<30)this.think('cold','Cannot feel my fingers properly. Need to get out of this.');
      else if(s.wet>70)this.think('wet','Soaked through. Wet clothes at night is how people get ill.');
      else if(st.energy<15)this.think('tired','Legs are going. I need to stop somewhere.');
      else if(st.hygiene<25)this.think('hyg','People are giving me room on the pavement. I know why.');
      else if(st.morale<20)this.think('low','What is the point of the list. …No. Do the next thing on the list.');
    }
    const f=s.flags;
    while(s.tut<4&&[f.drank,f.ate,f.met_tasha,f.slept][s.tut])s.tut++;
    if(s.way.step===2&&this.has('phone')&&f.sim)this.setWay(3);
    if(Math.floor(s.t/60)>Math.floor(prev/60))this.hourly();
  }
  hourly(){
    const s=this.s,hr=Math.floor(this.hour()+1e-6),a=s.activity,day=this.day(),wd=this.weekday(),f=s.flags;
    if(a&&a.kind==='sleep')this.nightEvent(a);
    if(hr===6&&!s.activity)this.out.push({type:'autosave'});
    for(const ap of s.appts.slice())if(s.t>ap.t+50){s.appts.splice(s.appts.indexOf(ap),1);
      if(ap.id==='cw'){f.cw_block=s.t;this.addRel(this.city.cast.outreach,-5);s.stats.morale=clamp(s.stats.morale-8,0,100);this.note('You missed your caseworker appointment. They waited twenty minutes. You will have to rebook.','bad');}
      else{f.iv_block=s.t;s.stats.morale=clamp(s.stats.morale-6,0,100);this.note('You missed the interview. They gave the slot to someone else.','bad');}}
    if(hr===9&&wd===0&&s.way.step===7&&f.rentDay!==day){f.rentDay=day;
      if(this.pay(TUNING.rent)){f.missedRent=0;this.note('Rent paid: $'+TUNING.rent+'.');}
      else{f.missedRent=(f.missedRent||0)+1;if(f.missedRent>=2){s.way.step=5;delete f.roomSince;this.note('Two missed rents. The room has gone to the next name on the list. You can get back on it: it has happened to better people.','bad');s.stats.morale=clamp(s.stats.morale-15,0,100);}else this.note('You could not make rent. One more miss and the room goes.','bad');}}
    if(hr===12&&f.job&&wd<5&&day-(f.lastShiftDay||day)>=4){delete f.job;s.stats.morale=clamp(s.stats.morale-10,0,100);if(s.way.step===5)s.way.step=4;this.note('A voicemail from the kitchen: too many missed shifts. They have let you go. The Job Center will take another application.','bad');}
    if(hr===20)f.coldNight=(this.season()===1||this.temp()<5)?day:0;
    if(hr===20&&f.coldNight===day&&this.season()!==1&&!a)this.note('Word on the street: it is dropping near freezing tonight. St. Brendan\'s Hall is opening as a warming centre.');
    if(hr===9&&wd===0&&f.ben&&f.benDay!==day){f.benDay=day;if(f.bank){s.bank=(s.bank||0)+TUNING.benefit;this.note('Benefit payment: $'+TUNING.benefit+' into your account.','good');}else{s.benDue=(s.benDue||0)+TUNING.benefit;this.note('Benefit payment day. $'+s.benDue+' is waiting at the Post Office general delivery window.','good');}s.day.earned+=TUNING.benefit;}
    if(hr===17&&!a&&s.way.step<7)this.think('dusk','Light is going. Shelter queue forms at six.');
  }

  // ---- activities ----
  act(kind,min,label,o={}){if(this.s.ended)return;const secs=Math.max(.5,Math.min(clamp(min/10,6,18),min/this.minPerSec));this.s.activity=Object.assign({kind,left:min,total:min,label,rate:min/secs},o);}
  finish(a){if(a.kind==='sleep')this.wake(a,'');else if(a.kind==='ask')this.askDone(a);else{if(a.eff)this.eff(a.eff);if(a.msg)this.note(a.msg);}}
  cancel(){const s=this.s,a=s.activity;if(!a||a.locked)return;s.activity=null;if(a.kind==='sleep')this.wake(a,'You get up.');else this.note('You stop.');}
  resolveChoice(i){const c=this.s.choice;if(!c)return;this.s.choice=null;this.eff(c.opts[i].e);}

  // ---- sleep ----
  sleepAt(sp){
    const s=this.s,hr=this.hour();if(s.activity)return;
    if(!(hr>=20||hr<5.5)&&s.stats.energy>50){this.note('Too early. You are tired, but not that kind of tired.');return;}
    if(sp.hostile){this.note('Armrests every half metre. You can sit here. You cannot lie down.','warn');return;}
    if(sp.type==='tent'&&s.camp<20&&!s.flags.rayspot){this.note('These pitches are spoken for. Talk to '+NPCS[this.city.cast.bridge].name+' by the middle crossing, or pitch in at the fire first.','warn');return;}
    let min=hr>=20?(24-hr+5.5)*60:hr<5.5?(5.5-hr)*60:120;min=Math.max(60,min);
    this.act('sleep',min,sp.indoors?'Sleeping':'Sleeping rough',{indoors:!!sp.indoors,cover:!!(sp.cover||sp.indoors||this.has('tarp')||this.has('tent')),warm:sp.warm||0,safe:clamp((sp.safe===undefined?.5:sp.safe)+Math.min(.12,[...new Set(this.owned())].reduce((n,id)=>n+(ITEMS[id].safe||0),0)),0,.97),police:sp.police||0,q:sp.q||0,spType:sp.type,sumQ:0,start:s.t,loss:[],gear:this.sleepGear()});
    s.flags.slept=s.t;if(sp.id)s.known['spot_'+sp.id]=1;
  }
  nightEvent(a){
    const s=this.s,D=TUNING.diff[s.diff],r=this.rng,hr=Math.floor(this.hour());
    if(a.spType==='bus'){if(r.chance(.12)){this.endSleep(a,'"Last stop for you, friend." The driver waits while you gather your things.',-2);this.out.push({type:'busOff'});}return;}
    if(a.spType==='squat'){
      if(r.chance((1-a.safe)*.05*D.theft)){const c=s.inv.filter(e=>!FREE(e.id));if(c.length){const e=r.pick(c);s.inv.splice(s.inv.indexOf(e),1);a.loss.push(ITEMS[e.id].n);}}
      else if(r.chance(a.police*.08*D.police)){const c=s.inv.filter(e=>!FREE(e.id));if(c.length&&r.chance(.5)){const e=r.pick(c);s.inv.splice(s.inv.indexOf(e),1);a.loss.push(ITEMS[e.id].n+' (left behind)');}
        this.endSleep(a,'Torches, and two officers. "This is private property." You get your bag. Most of it.',-6);this.out.push({type:'leave'});}
      return;}
    if(a.spType==='station'){if(hr>=1&&hr<5&&r.chance(.18*D.police))this.endSleep(a,'A guard taps the bench with his torch. "Cannot sleep here. Next bus, or out."',-4);return;}
    if(a.indoors)return;
    if(r.chance((1-a.safe)*.05*D.theft)){
      if(s.money>2&&r.chance(.6)){const n=Math.ceil(s.money*.4);s.money-=n;a.loss.push('$'+n);}
      else{const c=s.inv.filter(e=>!FREE(e.id));if(c.length){const e=r.pick(c);s.inv.splice(s.inv.indexOf(e),1);a.loss.push(ITEMS[e.id].n);}}
    }else if((hr>=23||hr<5)&&r.chance(a.police*.07*D.police))this.endSleep(a,'A torch in your face. "You cannot stay here. Move along." There is no point arguing.',-5);
    else if(r.chance(.012*D.gen))a.gift=1;
    else if(a.spType==='tent'&&r.chance(.02)){this.endSleep(a,'',0);
      s.choice={text:'Someone is shaking your shoulder. The wind has taken a neighbour\'s tarp, and her things are getting soaked.',opts:[{label:'Get up and help',e:{st:{energy:-8,morale:4},camp:8,note:'Twenty cold minutes. Four people say thanks, by name.'}},{label:'Stay put',e:{st:{morale:-2}}}]};}
  }
  endSleep(a,msg,morale){const s=this.s;if(s.activity!==a)return;s.activity=null;if(morale)s.stats.morale=clamp(s.stats.morale+morale,0,100);this.wake(a,msg);}
  wake(a,msg){
    const s=this.s,slept=s.t-a.start,q=slept>0?a.sumQ/slept:0;s.lastSleepQ=q;
    if(msg)this.note(msg,'warn');
    if(a.loss.length){s.flags.robbed=s.t;delete s.flags.reported;this.note('Something is missing: '+a.loss.join(', ')+'. Taken while you slept.','bad');s.stats.morale=clamp(s.stats.morale-6,0,100);}
    if(a.gift){const g=this.rng.pick(['sandwich','socks','hat']);this.give(g);s.money+=5;s.stats.morale=clamp(s.stats.morale+10,0,100);this.note('Someone left a paper bag by your head: '+ITEMS[g].n.toLowerCase()+', five dollars, and a note. "Take care of yourself."','good');}
    if(a.spType==='bed')s.flags.stays=(s.flags.stays||0)+1;
    if(slept>=180){
      const ql=q>.8?'Slept properly, for once.':q>.55?'Slept in pieces, but slept.':q>.35?'Dozed. Woke at every sound.':'Barely slept.',d=s.day;
      this.card('Day '+this.day()+' · '+WEEKDAYS[this.weekday()],ql+' Since last time: $'+d.earned.toFixed(2)+' in, $'+d.spent.toFixed(2)+' out, '+d.meals+(d.meals===1?' meal, ':' meals, ')+d.talked+(d.talked===1?' conversation.':' conversations.'),SEASONS[this.season()]+' · '+this.tempText());
      s.day={earned:0,spent:0,meals:0,talked:0};
      if(s.stats.morale<12&&!a.indoors)this.act('wait',120,'Cannot face it yet',{msg:'Two hours gone before you could make yourself stand up.'});
      this.out.push({type:'autosave'});
    }
  }
  hospital(){
    const s=this.s;s.hosp++;s.activity=null;s.choice=null;
    if(s.perma){this.end('died');return;}
    if(s.hosp>=3){this.end('bittersweet');return;}
    s.t=(Math.floor(s.t/1440)+2)*1440+9*60;
    const lost=[];if(s.money>1){const n=Math.floor(s.money/2);s.money-=n;lost.push('$'+n);}
    for(let k=0;k<2;k++){const c=s.inv.filter(e=>!FREE(e.id));if(!c.length)break;const e=this.rng.pick(c);s.inv.splice(s.inv.indexOf(e),1);lost.push(ITEMS[e.id].n);}
    Object.assign(s.stats,{hunger:70,thirst:80,warmth:80,energy:70,hygiene:60,health:55,morale:Math.max(20,s.stats.morale-15)});s.sick=0;s.wet=0;
    const c=this.city.services.clinic;this.out.push({type:'teleport',x:c.x+c.face*2,z:c.z});
    this.card('Two days later','You collapsed. Someone called it in. You do not know who. You wake on a ward with a drip in your arm.'+(lost.length?' Gone by the time you are discharged: '+lost.join(', ')+'.':''),'One thing to do differently: cold and thirst do the damage long before hunger. Get indoors and drink before either bar runs out.');
  }
  end(id){this.s.ended={id,day:this.day()};this.s.activity=null;this.s.choice=null;this.out.push({type:'ending',id});}

  // ---- getting by ----
  askRate(d){
    const s=this.s,hr=this.hour(),peak=(hr>=7.5&&hr<9.5)||(hr>=12&&hr<13.5)||(hr>=16.5&&hr<18.5),tr=hr<6||hr>=23?.15:hr>=21?.45:peak?1.5:1;
    const w={clear:1,overcast:1,wind:.85,fog:.8,rain:.6,heavyrain:.35,snow:.85}[s.weather.type];
    return DISTRICTS[d].ask*tr*w*(.45+s.stats.hygiene/100*.75)*(this.has('cardboard')?1.2:1)*TUNING.diff[s.diff].gen*(this.weekday()===6?.7:1);
  }
  startAsk(){if(this.s.activity)return;this.act('ask',60,'Asking for change',{district:this.env.district});}
  askDone(a){
    const s=this.s,D=TUNING.diff[s.diff],amt=Math.round(this.askRate(a.district)*this.rng.range(.4,1.6)*4)/4;
    s.money+=amt;s.day.earned+=amt;s.stats.morale=clamp(s.stats.morale-1.5,0,100);
    this.note(amt<=0?'An hour. Nobody met your eye.':amt<2?'An hour for $'+amt.toFixed(2)+'. Mostly people studying their phones.':amt<5?'$'+amt.toFixed(2)+'. One woman stopped to ask your name.':'$'+amt.toFixed(2)+'. A good hour.',amt>=2?'good':'info');
    if(this.rng.chance(DISTRICTS[a.district].police*.3*D.police)){
      if(s.flags.askWarn===this.day()){const f=Math.min(10,s.money);s.money-=f;s.stats.morale=clamp(s.stats.morale-5,0,100);this.note('Same officer. This time it is a ticket. $'+f.toFixed(2)+' gone.','bad');}
      else{s.flags.askWarn=this.day();this.note('An officer stops. "Not here. If I see you on this block again today, it is a ticket."','warn');}
    }
  }
  busk(score){
    const inst=this.instrument(),amt=Math.round(this.askRate(this.env.district)*.5*(.6+score*2.4)*this.rng.range(.7,1.3)*(inst?ITEMS[inst].busk:1)*4)/4;
    this.act('do',30,'Packing up',{eff:{money:amt,st:{morale:6*score-1},note:score>.75?'People stopped. One of them clapped. $'+amt.toFixed(2)+' in the hat.':score>.4?'A few coins and a nod or two. $'+amt.toFixed(2)+'.':'Rough set. $'+amt.toFixed(2)+'.'}});
  }
  loot(c){
    const s=this.s,per=c.kind==='dumpster'?36:24,cyc=Math.floor(s.t/60/per);
    if(s.looted[c.id]===cyc){this.note('Nothing new in there since you last looked.');return;}
    s.looted[c.id]=cyc;const r=new RNG(hash3(s.seed,c.id,cyc)),got=[],left=[];
    const g=(id,q=1)=>{(this.give(id,q)?got:left).push(ITEMS[id].n+(q>1?' ×'+q:''));};
    if(c.kind==='bin'){if(r.chance(.7))g('can',r.int(1,4));if(r.chance(.22))g('emptybottle');if(r.chance(.12))g('scraps');if(r.chance(.06)){const m=r.int(1,6)*.25;s.money+=m;got.push('$'+m.toFixed(2)+' in coins');}}
    else{g('can',r.int(2,9));if(r.chance(.4))g('scraps');if(r.chance(.4))g('cardboard');if(r.chance(c.ind?.7:.25))g('scrap',r.int(1,3));if(r.chance(.12))g('bread');if(r.chance(.05))g(r.pick(['hat','hoodie']));s.stats.hygiene=clamp(s.stats.hygiene-2,0,100);}
    // now and then, something more particular
    if(r.chance(c.kind==='bin'?.16:.38)){const pool=FIND[c.kind==='bin'?'b':'d'];g(pool[r.int(0,pool.length-1)]);}
    this.advance(c.kind==='bin'?5:12);
    this.note(got.length?'Found: '+got.join(', ')+'.':'Nothing worth taking.',got.length?'good':'info');
    if(left.length)this.note('No room for: '+left.join(', ')+'.','warn');
  }
  refill(){
    const s=this.s;s.stats.thirst=clamp(s.stats.thirst+45,0,100);s.flags.drank=s.t;let n=0;
    while(this.count('emptybottle')>0){this.take('emptybottle');if(!this.give('water')){this.give('emptybottle');break;}n++;}
    this.note(n?'You drink your fill and refill '+n+(n>1?' bottles.':' bottle.'):'You drink your fill.');
  }
  fountain(){if(this.season()===1){this.note('The fountain is shut off for winter. A taped sign says "back in spring".','warn');return;}this.refill();}

  // ---- buses (the timetable and positions live in buses.js; the ride itself is run by main.js) ----
  /** Pay on boarding. Returns false if you cannot pay. */
  boardBus(sneak){
    const s=this.s;if(sneak)return true;
    if(s.flags.passDay===this.day()){this.note('You show your day pass.');return true;}
    if(!TUNING.busFare)return true;
    if(s.money<TUNING.busFare){this.note('You need $'+TUNING.busFare+' for the fare.','warn');return false;}
    s.money-=TUNING.busFare;s.day.spent+=TUNING.busFare;return true;
  }
  /** At each stop a fare-dodger may meet an inspector. Returns true if you are put off. */
  inspect(){
    const s=this.s;if(!this.rng.chance(.06*TUNING.diff[s.diff].police))return false;
    const f=Math.min(10,s.money);s.money=Math.round((s.money-f)*100)/100;s.stats.morale=clamp(s.stats.morale-5,0,100);
    this.note('An inspector gets on. "Ticket, please." '+(f>0?'A $'+f.toFixed(2)+' penalty fare, and you are walked off at this stop.':'You have nothing to pay with. Your name is taken and you are put off here.'),'bad');return true;
  }
  /** Let time pass with nothing to do (waiting, skipping a bus ride). */
  skip(m){while(m>1e-6&&!this.s.ended){const st=Math.min(m,10);this.advance(st);m-=st;}}

  // ---- other buildings ----
  bHours(b){if(b.kind==='shop')return {span:SHOPS[b.sub].hours,days:[1,1,1,1,1,1,1]};if(b.kind==='office')return {span:[7,19],days:[1,1,1,1,1,0,0]};if(b.kind==='ware')return {span:[7,17],days:[1,1,1,1,1,0,0]};return null;}
  bOpen(b,t=this.s.t){
    if(b.kind==='svc')return this.isOpen(b.service,t);const H=this.bHours(b);if(!H)return true;
    const h=this.hour(t),wd=this.weekday(t),[a,e]=H.span;return (!!H.days[wd]&&h>=a&&h<Math.min(e,24))||(e>24&&h<e-24&&!!H.days[(wd+6)%7]);
  }
  hoursText(b){if(b.kind==='svc')return SERVICES[b.service].hrs;const H=this.bHours(b);if(!H)return '';const f=h=>{h%=24;return ((h+11)%12+1)+(h<12?' AM':' PM');};return (H.days[5]?'Daily':'Mon–Fri')+', '+f(H.span[0])+' – '+f(H.span[1]);}
  boarded(b){return b.kind==='aband'&&new RNG(hash3(this.s.seed,b.bi,Math.floor(this.s.t/10080))).chance(.15);}
  /** Counter actions in a shop: {actions:[{label,ok,why,run}]} */
  shop(b){
    const s=this.s,S=SHOPS[b.sub],F=s.flags,day=this.day(),h=this.hour(),A=[];
    if(s.stats.hygiene<12&&b.sub!=='bar')return {refused:'The clerk is shaking his head before you reach the counter. "Not like that. Sorry."',actions:[]};
    for(const it of S.items){
      const c=it.c||{},key='sh'+b.bi+'_'+it.t;let ok=true,why='';
      if(it.p&&s.money<it.p){ok=false;why='You cannot afford it';}
      if(c.after&&!(h>=c.after||h<5)){ok=false;why='Only after '+((c.after+11)%12+1)+' PM';}
      if(c.once&&F[key]===day){ok=false;why='Not again today';}
      A.push({label:it.t+(it.p?' · $'+it.p:''),ok,why,run:()=>{
        if(c.once)F[key]=day;
        if(c.hyg&&s.stats.hygiene<c.hyg){this.note(it.no,'warn');return;}
        if(c.chance&&!this.rng.chance(c.chance*TUNING.diff[s.diff].gen)){this.note(it.no||'No luck.');return;}
        const e=Object.assign({},it.e);if(it.p){e.money=-it.p;F['cust_'+b.bi]=day;}
        if(it.min)this.act('do',it.min,it.t,{indoors:true,rest:true,eff:e});else this.eff(e);}});
    }
    return {actions:A};
  }
  wash(b,need){
    const s=this.s,F=s.flags;
    if(F.washT&&s.t-F.washT<180){this.note('You washed up not long ago.');return;}
    if(need==='cust'&&F['cust_'+(b?b.bi:'')]!==this.day()){this.note('"Restrooms are for customers only."','warn');return;}
    if(need==='hyg'&&s.stats.hygiene<35){this.note('Someone steps into your way before you reach the door. "Customers and visitors only."','warn');return;}
    F.washT=s.t;this.act('do',10,'Washing up',{indoors:true,eff:{st:{hygiene:12}}});
  }
  /** Search what was left behind in an empty building. Refills weekly. */
  stash(key){
    const s=this.s,wk=Math.floor(s.t/10080),f='stash_'+key;
    if(s.flags[f]===wk){this.note('You have been through this already. Nothing new.');return;}
    s.flags[f]=wk;const r=new RNG(hash3(s.seed,hashStr(key),wk)),got=[];
    for(const [id,p] of [['cardboard',.5],['blanket',.2],['can',.5],['scrap',.35],['hoodie',.1],['socks',.12],['tarp',.08],['beans',.12],['emptybottle',.3]])
      if(r.chance(p)&&this.give(id,id==='can'?r.int(2,6):1))got.push(ITEMS[id].n);
    for(let k=0;k<2;k++)if(r.chance(.55)){const id=FIND.s[r.int(0,FIND.s.length-1)];if(this.give(id))got.push(ITEMS[id].n);}
    this.advance(10);
    this.note(got.length?'You sift through what was left behind: '+got.join(', ')+'.':'Nothing useful. Only what people could not carry.');
    if(r.chance(.6)){const n=NOTES[r.int(0,NOTES.length-1)];s.found=s.found||[];if(!s.found.includes(n))s.found.push(n);this.note('Found: '+n);}
  }
  /** Knock on a house door. Returns 'invite' when you are asked in. */
  knock(b){
    const s=this.s,h=this.hour(),day=this.day(),F=s.flags,k='knock_'+b.bi;
    if(h<8||h>=21){this.note('Too late to knock on a stranger\'s door. Or too early. Either way, no.');return null;}
    if(F[k]===day){this.note('You already knocked here today.');return null;}
    F[k]=day;this.advance(3);
    const g=TUNING.diff[s.diff].gen*(.65+s.stats.hygiene/200),r=this.rng.next();
    if(r<.42){this.note('Nobody answers. A curtain moves, or does not.');return null;}
    if(r<.42+.25/g){s.stats.morale=clamp(s.stats.morale-2,0,100);this.note(this.rng.pick(['The door opens on the chain. "Not interested." It closes.','"You can\'t be on the porch." The door shuts before you can say anything.','A man watches you from the window until you are back on the pavement.']),'warn');return null;}
    if(r<.42+.25/g+.17*g){this.give('water');this.give(this.rng.pick(['apple','sandwich']));s.stats.morale=clamp(s.stats.morale+6,0,100);s.flags.lastTalk=s.t;this.note('A woman hands over a bottle of water and something wrapped in cling film. "Take care, love."','good');return null;}
    if(r<.42+.25/g+.17*g+.11*g){s.choice={text:'"I could use a hand clearing the garden, if you are after work. Two hours? Twenty dollars."',opts:[{label:'Do the job (2 hours)',e:{act:{min:120,label:'Clearing a garden',eff:{money:20,st:{energy:-10,morale:6,hygiene:-5},talk:1,note:'Twenty dollars and a glass of squash. "Same time next month?"'}}}},{label:'Not today, thanks',e:null}]};return null;}
    F['invite_'+b.bi]=s.t;s.flags.lastTalk=s.t;return 'invite';
  }

  // ---- people ----
  fmt(t,npc){const s=this.s;return t.replace('{n}',(s.rel[npc]||0)>=20?', '+s.name:'').replace('{way}',this.wayHint());}
  talk(npc){
    const s=this.s,D=DIALOGUE[npc],day=this.day();
    if(s.flags['talk_'+npc]!==day){s.flags['talk_'+npc]=day;this.addRel(npc,2);s.day.talked++;}
    s.flags.lastTalk=s.t;s.known['npc_'+npc]=1;
    return this.view(npc,(D.entry.find(e=>this.ok(e[1],npc))||D.entry[D.entry.length-1])[0],true);
  }
  view(npc,id,root){
    const n=DIALOGUE[npc].nodes[id],opts=(n.o||[]).filter(o=>this.ok(o.c,npc)).map(o=>({label:this.fmt(o.t,npc),o}));
    if(root&&this.hasFood()&&this.s.flags['gift_'+npc]!==this.day())opts.push({label:'[Share some food]',gift:1});
    opts.push({label:opts.length?'[Leave]':'[Nod, and move on]',leave:1});
    return {npc,name:NPCS[npc].name,text:this.fmt(n.t,npc),opts};
  }
  pick(v,i){
    const op=v.opts[i];if(!op||op.leave)return null;
    if(op.gift){this.eff({takeFood:1,rel:[v.npc,6],camp:NPCS[v.npc].camp?3:0});this.s.flags['gift_'+v.npc]=this.day();return {npc:v.npc,name:v.name,text:NPCS[v.npc].thanks,opts:[{label:'[Leave]',leave:1}]};}
    this.eff(op.o.e);if(this.s.ended||this.s.activity)return null;
    return op.o.go?this.view(v.npc,op.o.go,false):null;
  }

  // ---- services ----
  /** Actions available at a service right now: {open, actions:[{label,ok,why,run}]} */
  svc(id){
    const s=this.s,st=s.stats,F=s.flags,A=[],hr=this.hour(),day=this.day(),wd=this.weekday(),open=this.isOpen(id);
    const add=(label,ok,why,run,o)=>A.push(Object.assign({label,ok:!!ok,why:ok?'':(why||''),run},o));
    const go=(min,label,eff,o)=>()=>this.act('do',min,label,Object.assign({eff,indoors:true,locked:true},o));
    const cd=(f,hrs)=>!F[f]||s.t-F[f]>=hrs*60;
    const days=(f,n)=>!!F[f]&&s.t-F[f]>=n*1440,left=(f,n)=>Math.max(1,Math.ceil((n*1440-(s.t-F[f]))/1440));
    const buy=(iid,label)=>{const p=this.price(iid);add((label||'Buy a '+ITEMS[iid].n.toLowerCase())+' · $'+p,s.money>=p,'You cannot afford it',()=>this.eff({money:-p,give:iid}));};
    const canSleep=hr>=20||hr<5.5||st.energy<=50;
    switch(id){
      case 'shelter':{
        const bed=F._bed&&s.t-F._bed<16*60,tried=F.bedTry===day;
        add('Join the bed queue',hr>=18&&hr<21&&!tried&&!bed,bed?'You already have a bed tonight':tried?'No beds left tonight':'The queue forms at 6 PM',()=>{
          F.bedTry=day;const p=.45+(st.hygiene>40?.08:0)+Math.min(.3,(F.stays||0)*.03)+(s.diff==='story'?.15:0)-(this.season()===1?.1:0);
          this.act('do',30,'Waiting in the bed queue',{locked:true,eff:this.rng.chance(p)?{flag:'_bed',st:{morale:4},note:'Your number comes up. Bed 14, top bunk. Dinner till ten, lights out at ten, up at half five.'}:{st:{morale:-5},note:'"Sorry. Full tonight." The door closes on the ones still waiting.'}});});
        if(bed){
          add('Eat dinner',hr>=18&&hr<22&&cd('shMeal',12),'Dinner is served 6–10 PM, once',go(30,'Eating dinner',{st:{hunger:50,thirst:25,morale:3},flag:'shMeal',meal:1}));
          add('Take a shower',cd('shower',6),'You showered not long ago',go(20,'Showering',{st:{hygiene:60,morale:4},flag:'shower',wet:0}));
          add('Sit in the TV room (1 hour)',true,'',go(60,'In the TV room',{st:{morale:2}},{rest:true}));
          add('Go to your bunk and sleep',canSleep,'Lights out is at ten. Too early to sleep',()=>this.sleepAt({type:'bed',indoors:true,q:1,safe:1,bed:true}));
        }
        if(s.way.step>=7){
          add('Go up to your room and sleep',canSleep,'Too early to sleep',()=>this.sleepAt({type:'room',indoors:true,q:1,safe:1}),{always:true});
          add('Rest in your room (1 hour)',true,'',go(60,'In your room',{st:{morale:4}},{rest:true}),{always:true});
        }
        break;}
      case 'library':
        add('Sit and warm up (1 hour)',true,'',go(60,'Sitting in the reading room',{st:{morale:2}},{rest:true}));
        add('Read for a while (1 hour)',true,'',go(60,'Reading',{st:{morale:7}},{rest:true}));
        add('Drink from the fountain and refill bottles',true,'',()=>this.refill());
        if(this.has('idform'))add(F.libcard?'Print and fill in the ID form · free with your card':'Print and fill in the ID form · $1',F.libcard||s.money>=1,'You need $1 for printing',go(40,'Filling in the form',{money:F.libcard?0:-1,take:'idform',give:'idform_done',note:'Every box filled. Take it back to the Outreach Office.'}));
        if(this.has('raypapers')&&!this.has('raycopies'))add("Photocopy Ray's discharge papers · $1",s.money>=1,'You need $1',()=>this.eff({money:-1,give:'raycopies',note:'Two warm copies. You put the originals back in their envelope.'}));
        if((s.q.dev||0)===2&&!F.dev_checked)add("Look up Dev's 'employer' on a computer",true,'',go(30,'Searching',{flag:'dev_checked',note:'No registered company. Three posts warning about a "registration fee". It is a scam.'}));
        break;
      case 'soupkitchen':{
        const sit=day*2+(hr>15?1:0);
        add('Join the line for a hot meal',F.soupSit!==sit,'You have eaten this sitting. Leave some for the others',()=>{F.soupSit=sit;go(40,'Eating a hot meal',{st:{hunger:55,thirst:15,warmth:12,morale:6},meal:1})();});
        add('Take a bread roll for later',F.rollDay!==day,'One each per day',()=>{F.rollDay=day;this.eff({give:'bread'});});
        add('Stay and wipe down tables (30 min)',cd('volun',20),'You helped earlier',go(30,'Wiping tables',{st:{morale:5,energy:-3},flag:'volun',talk:1,note:'The volunteer in the green apron learns your name. She uses it when she says thanks.'}));
        break;}
      case 'church':
        add('Sit quietly (1 hour)',true,'',go(60,'Sitting in a back pew',{st:{morale:6}},{rest:true}));
        add('Sunday community meal',wd===6&&hr>=9&&hr<12&&F.sunMeal!==day,'Sundays, 9 AM – noon',()=>{F.sunMeal=day;go(40,'Sunday meal',{st:{hunger:50,thirst:20,morale:8},meal:1,talk:1})();});
        add('Look in the donation box',cd('donbox',120),'Nothing new since you last looked',()=>{const c=['coat','hoodie','hat','socks'].filter(i=>!s.worn.includes(i));this.eff({flag:'donbox',give:c.length?c[0]:'blanket',note:'Somebody folded these before they left them.'});});
        break;
      case 'laundromat':
        add('Wash and dry your clothes · $5 (45 min)',s.money>=5,'You need $5 in coins',()=>{this.eff({money:-5});go(45,'Waiting on the dryer',{st:{hygiene:35,morale:3},wet:0},{rest:true})();});
        add('Wash up at the sink (10 min)',cd('sink',6),'The attendant is watching the sink now',go(10,'Washing up',{st:{hygiene:10},flag:'sink'}));
        break;
      case 'store':
        if(st.hygiene<15){add('Shop',false,'The clerk shakes his head before you are through the door. Wash first');break;}
        buy('sandwich');buy('beans');buy('bread');buy('apple','Buy an apple');buy('water');buy('socks','Buy dry socks');buy('hygienekit');buy('medicine','Buy medicine');
        for(const id in NEW_ITEMS)if(NEW_ITEMS[id].shop==='store')buy(id,'Buy '+ITEMS[id].n.toLowerCase());
        add('Hot coffee · $2',s.money>=2,'You cannot afford it',()=>this.eff({money:-2,st:{warmth:8,energy:5,thirst:8}}));
        if(this.has('phone')&&!F.sim)add('Buy a prepaid SIM · $5',s.money>=5,'You cannot afford it',()=>this.eff({money:-5,flag:'sim',note:'The phone finds a signal. You have a number.'}));
        add('Ask for an empty cardboard box',F.boxDay!==day,'He gave you one already today',()=>{F.boxDay=day;this.eff({give:'cardboard'});});
        break;
      case 'pawn':{
        if(!F.own_backpack)buy('backpack','Buy a backpack (10 more pockets)');
        buy('sleepingbag');buy('tarp');buy('harmonica');if(!this.has('phone'))buy('phone','Buy a used phone');
        if(!F.sim)add('Buy a used SIM card · $3',s.money>=3,'You cannot afford it',()=>this.eff({money:-3,flag:'sim',note:this.has('phone')?'Someone else\'s old number, wiped. The phone finds a signal.':'A used SIM, wiped. It needs a phone to go in.'}));
        for(const id in NEW_ITEMS)if(NEW_ITEMS[id].shop==='pawn')buy(id,'Buy '+ITEMS[id].n.toLowerCase());
        const seen={};for(const e of s.inv){const d=ITEMS[e.id];if(!d.val||seen[e.id])continue;seen[e.id]=1;add('Sell '+d.n.toLowerCase()+' · $'+d.val,true,'',()=>{this.take(e.id);this.eff({money:d.val});});}
        break;}
      case 'clinic':
        add('See the nurse (about 2 hours)',s.sick||st.health<70,'You are not unwell enough to take a slot from someone',go(120,'In the waiting room',{sick:0,st:{health:25,morale:3},note:'Antibiotics, a clean dressing, and a nurse who looked at you while she talked.'},{rest:true}));
        add('Counselling drop-in (1 hour)',cd('counsel',44),'The next drop-in slot is in a couple of days',go(60,'Talking it through',{st:{morale:18},flag:'counsel',talk:1,note:'Nothing is fixed. It is lighter, though, said out loud.'},{rest:true}));
        add('Ask for a hygiene kit',cd('kit',168),'One a week',()=>this.eff({give:'hygienekit',flag:'kit'}));
        if((s.q.marguerite||0)===3&&!this.has('rx'))add("Collect Marguerite Oyelaran's prescription",true,'',()=>this.eff({give:'rx',note:'"For Marguerite? Tell her the knee clinic keeps asking after her."'}));
        break;
      case 'outreach':{
        const W=s.way.step;
        add('Ask for socks and a blanket',cd('socks',168),'One pack a week',()=>this.eff({give:['socks','blanket'],flag:'socks'}));
        if((s.q.ray||0)===2&&!this.has('rayform'))add("Ask for Ray's benefit claim form",true,'',()=>this.eff({give:'rayform',note:'Tasha finds it without looking. "SP-40. Tell Ray I said about time."'}));
        if(!F.met_tasha){add('Start on the Way Out',false,'Talk to '+NPCS[this.city.cast.outreach].name+' first');break;}
        if(W===0){
          if(F.id_sub)add('Collect your ID',days('id_sub',3),'Being processed: about '+left('id_sub',3)+' more day(s)',()=>{this.eff({give:'id'});this.setWay(1);});
          else if(this.has('idform_done'))add('Submit your ID application',true,'',()=>this.eff({take:'idform_done',flag:'id_sub',note:'Stamped, and in the tray. Three days.'}));
          else if(this.has('idform'))add('Submit your ID application',false,'Fill the form in at the library first');
          else if(this.has('birthcert'))add('Pick up an ID application form',true,'',()=>this.eff({give:'idform',note:'Fill it in at the library. Printing costs $1 unless you have a library card.'}));
          else if(!F.bc_order)add('Order a replacement birth certificate · '+(F.reported?'fee waived':'$10'),!!F.reported||s.money>=10,'You need $10 for the records fee. ID needs a birth certificate first',()=>this.eff({money:F.reported?0:-10,flag:'bc_order',note:'Ordered. Two days. Everything else waits on it.'}));
          else add('Collect your birth certificate',days('bc_order',2),'Not in yet: about '+left('bc_order',2)+' more day(s)',()=>this.eff({give:'birthcert'}));
        }
        else if(W===1)add('Register this office as your mailing address',this.has('id'),'You need your ID',()=>this.setWay(2));
        else if(W===2)add('Next: a phone with a number',false,this.has('phone')?'Buy a prepaid SIM at the Corner Store':'Pawn & Loan sells phones. The Corner Store sells SIMs');
        else if(W===3){
          const ap=s.appts.find(a=>a.id==='cw');
          if(!ap)add('Request a caseworker',cd('cw_block',24),'They can rebook you tomorrow',()=>{const t=this.nextWeekday(10);s.appts.push({id:'cw',t,label:'Caseworker appointment, Outreach Office'});this.note('Booked: '+this.when(t)+'. Be here. They do not wait long.');});
          else add('Attend your caseworker appointment',s.t>=ap.t-30&&s.t<=ap.t+50,'Your appointment is '+this.when(ap.t),()=>{s.appts.splice(s.appts.indexOf(ap),1);this.act('do',45,'With your caseworker',{indoors:true,locked:true,rest:true,eff:{way:4,rel:[this.city.cast.outreach,6],talk:1}});});
        }
        else if(W===4)add('Next: steady work',false,F.job?'Work three shifts at the Job Center':'Apply at the Job Center');
        else if(W===5)add('Review your savings with your caseworker',this.total()>=TUNING.savings1,'You have $'+this.total().toFixed(2)+' (cash and bank) of the $'+TUNING.savings1+' they want to see',()=>{F.list=s.t;this.setWay(6);});
        else if(W===6)add('Accept the transitional room',days('list',3),'On the list: about '+left('list',3)+' more day(s)',()=>{F.roomSince=s.t;F.missedRent=0;this.setWay(7);this.note('Room 9, second floor, above '+SERVICES.shelter.name+'. Rent is $'+TUNING.rent+' every Monday morning.');});
        else if(W===7)add('Sign the lease on your own place · $'+TUNING.savings2,this.total()>=TUNING.savings2&&days('roomSince',7),this.total()<TUNING.savings2?'Deposit and first month: you have $'+this.total().toFixed(2)+' (cash and bank) of $'+TUNING.savings2:'A full week of clean tenancy first',()=>{this.pay(TUNING.savings2);this.end('housed');});
        break;}
      case 'jobcenter':{
        const early=hr>=5.5&&hr<6.25;
        add('Sign on for day labour (van leaves 6 AM)',early&&st.energy>=50&&st.hygiene>=20,!early?'The van leaves at six. Be here by 6 AM':st.energy<50?'You are too worn out. They will not take you':'The foreman looks you over and shakes his head. Wash first',()=>{
          const pay=this.rng.int(60,90)+(s.worn.includes('hivis')?10:0);this.act('do',540,'Day labour',{locked:true,cover:true,eff:{money:pay,st:{energy:-23,thirst:30,hygiene:-10,morale:4},labour:1,note:'Nine hours hauling drywall. $'+pay+' in an envelope, cash.'}});});
        if(s.way.step>=4&&!F.job){
          const ap=s.appts.find(a=>a.id==='iv');
          if(!ap)add('Apply for a steady job',this.has('id')&&F.sim&&st.hygiene>=40&&cd('iv_block',20),!this.has('id')||!F.sim?'They need ID and a phone number':st.hygiene<40?'Clean up before you hand in an application':'Try again tomorrow',()=>{const t=this.nextWeekday(14);s.appts.push({id:'iv',t,label:'Job interview, Job Center'});this.note('Interview: '+this.when(t)+'. Clean clothes, if you can manage it.');});
          else add('Attend your interview',s.t>=ap.t-30&&s.t<=ap.t+50,'Your interview is '+this.when(ap.t),()=>{
            s.appts.splice(s.appts.indexOf(ap),1);const p=.5+s.labourDays*.08+(st.hygiene>60?.12:0)+(s.diff==='story'?.15:0);
            this.act('do',40,'In the interview',{indoors:true,locked:true,eff:this.rng.chance(p)?{flag:'job',jobday:1,st:{morale:12},note:'"Can you start tomorrow? Eight sharp." Kitchen porter, weekdays, $'+TUNING.shiftPay+' a shift.'}:{flag:'iv_block',st:{morale:-6},note:'"We will keep your details on file." You know what that means. You can apply again tomorrow.'}});});
        }
        if(F.job)add('Work your shift (8 hours, $'+TUNING.shiftPay+')',wd<5&&hr>=7.5&&hr<9&&F.shiftDay!==day,wd>=5?'No shifts at the weekend':F.shiftDay===day?'You have worked today':'Clock in between 7:30 and 9 AM',()=>{F.shiftDay=day;F.lastShiftDay=day;this.act('do',480,'Working your shift',{indoors:true,locked:true,eff:{money:TUNING.shiftPay,st:{energy:-14,hunger:25,thirst:35,morale:3},shift:1}});});
        break;}
      case 'diner':{
        const night=hr>=22||hr<5;
        add(night?'Coffee · $2 (doze in a booth for an hour)':'Coffee · $2 (sit for an hour)',s.money>=2,'You need $2. The booth is not free',()=>{this.eff({money:-2});go(60,night?'Dozing over a coffee':'Nursing a coffee',{st:{energy:night?7:4,thirst:10,morale:2}},{rest:true})();});
        add('Hot plate · $7',s.money>=7,'You cannot afford it',()=>{this.eff({money:-7});go(30,'Eating',{st:{hunger:60,thirst:10,warmth:10,morale:5},meal:1})();});
        break;}
      case 'busstation':
        add('Wash up in the restroom (10 min)',cd('wash',6),'You washed here not long ago',go(10,'Washing up',{st:{hygiene:15},flag:'wash'}));
        add('Sleep on a bench inside',canSleep,'Too early to sleep',()=>this.sleepAt({type:'station',indoors:true,q:.45,safe:.75,police:.5}));
        add('Buy a one-way ticket out of the city · $60',s.money>=60,'You need $60',()=>{s.choice={text:'A one-way ticket. You would be leaving the city, and everyone in it, for good.',opts:[{label:'Buy the ticket and go (ends the game)',e:{money:-60,end:'left'}},{label:'Not today',e:null}]};});
        break;
      case 'depot':{
        const n=this.count('can'),m=this.count('scrap'),cr=this.canRate(),sr=this.scrapRate();
        add('Cash in '+n+' cans · $'+(n*cr).toFixed(2)+' (today: $'+cr.toFixed(2)+' each)',n>0,'You have no cans',()=>{this.take('can',n);this.eff({money:n*cr,note:'The scale reads, the till opens.'});});
        add('Cash in '+m+' scrap · $'+(m*sr).toFixed(2)+' (today: $'+sr.toFixed(2)+' each)',m>0,'You have no scrap',()=>{this.take('scrap',m);this.eff({money:m*sr});});
        break;}
      default:placeActions(this,id,{add,go,cd,s,st,F,hr,day,wd,canSleep});
    }
    return {open,actions:open?A:A.filter(a=>a.always)};
  }

  serialize(){this.s.rngS=this.rng.s;return JSON.stringify(this.s);}
}
