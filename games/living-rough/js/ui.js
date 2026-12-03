/** All DOM interface: HUD, panels, dialogue, journal, map, menus, the busking minigame. */
import {SERVICES,NPCS,ITEMS,WEEKDAYS,SEASONS,WEATHER,DISTRICTS,ENDINGS,WAY,TUT,HELP,VERSION,SHOPS,BARKS} from './data.js';
import {BACKSTORIES,BACKSTORY_GROUPS} from './backstories.js';
import {MAPS} from './maps.js';
import {districtAt} from './citygen.js';
import {clamp,hashStr} from './core.js';
import {TUNING} from './data.js';
import {BUS} from './buses.js';
import {openCityMap} from './mapview.js';
import {runMini} from './minigames.js';
import {itemIcon,statIcon,drawPicto} from './icons.js';
import {openPhone,phoneFrame} from './phone.js';


const $=id=>document.getElementById(id);
function mk(tag,cls,text){const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e;}
const STATS=['hunger','thirst','warmth','energy','hygiene','health','morale'];
const relWord=r=>r>=60?'Close':r>=30?'Trusts you':r>=10?'Knows you':r>=0?'Acquaintance':'Wary of you';
const safeWord=v=>v>=.8?'about as safe as outdoors gets':v>=.6?'fairly sheltered':v>=.45?'exposed':'risky';

export class UI{
  constructor(g){
    this.g=g;this.kind=null;this.cards=[];this.cardOn=false;this.hudT=0;this.keys=[];this.jtab=0;this.mapBase=null;
    this.bars={};const S=$('stats');
    for(const k of STATS){const r=mk('div','st');r.appendChild(statIcon(k));r.appendChild(mk('span','',k[0].toUpperCase()+k.slice(1)));const b=mk('div','bar'),i=mk('i');b.appendChild(i);r.appendChild(b);S.appendChild(r);this.bars[k]={r,i};}
    $('card').addEventListener('click',()=>this.nextCard());
    const dr=$('drops');for(let i=0;i<16;i++){const d=mk('i');d.style.left=(3+(i*37)%94)+'%';d.style.top=((i*53)%80)+'%';d.style.animationDelay=(-(i*.7)%6)+'s';d.style.width=d.style.height=(10+(i*7)%16)+'px';dr.appendChild(d);}
  }
  blocking(){return this.kind!==null||this.cardOn;}

  // ---- building blocks ----
  show(kind,title,sub,nodes){
    this.kind=kind;const P=$('panel');P.innerHTML='';$('dlg').className='';
    if(this.phoneWrap&&kind!=='phone'){P.className='on phone';const w=mk('div','body');w.appendChild(phoneFrame(this,title,sub,nodes));P.appendChild(w);P.scrollTop=0;this.g.unlock();return;}
    P.className='on '+kind;
    const hd=mk('div','hd');hd.appendChild(mk('h2','',title));if(sub)hd.appendChild(mk('div','sub',sub));
    const x=mk('button','x','×');x.setAttribute('aria-label','Close');x.onclick=()=>this.back();hd.appendChild(x);P.appendChild(hd);
    const b=mk('div','body');for(const n of nodes)if(n)b.appendChild(n);P.appendChild(b);P.scrollTop=0;this.g.unlock();
  }
  close(){this.kind=null;this.keys=[];this.fromPhone=false;this.phoneApp=null;this.phoneWrap=false;$('panel').className='';$('dlg').className='';}
  back(){
    const k=this.kind;if(k==='menu'||k==='ending'||k==='choice'||k==='busk'||k==='mini')return;
    if(k==='phone'){if(this.phoneApp)openPhone(this);else this.close();return;}
    if(this.g.mode==='menu'){this.menu();return;}
    if(this.fromPhone||k==='settings'||k==='saves'||k==='help')this.pause();else this.close();
  }
  btn(label,fn,o={}){
    const b=mk('button','b');if(o.key)b.appendChild(mk('kbd','',o.key));b.appendChild(mk('span','',label));if(o.why)b.appendChild(mk('em','',o.why));
    b.disabled=o.ok===false;b.onclick=()=>{this.g.audio.blip();fn();};return b;
  }
  opts(list){
    const w=mk('div','opts');this.keys=[];
    list.forEach((o,i)=>{w.appendChild(this.btn(o.label,o.run,{ok:o.ok,why:o.why,key:i<9?String(i+1):''}));if(i<9)this.keys[i]=o.ok===false?null:o.run;});
    return w;
  }
  /** Keyboard routing while something is open. Returns true if the key was consumed. */
  key(code){
    if(this.cardOn){if(['Space','Enter','KeyE','Escape'].includes(code))this.nextCard();return true;}
    if(!this.kind)return false;
    if(this.kind==='busk'){if(code==='Space')this.buskHit();return true;}
    if(this.kind==='mini'){if(code==='Escape'){if(this.miniDone)this.miniDone(.5);return true;}if(this.miniKey&&this.miniKey(code))return true;}
    if(code==='Escape'){this.back();return true;}
    const m=/^Digit(\d)$/.exec(code);if(m){const f=this.keys[+m[1]-1];if(f){this.g.audio.blip();f();}return true;}
    if((this.kind==='inv'&&(code==='Tab'||code==='KeyI'))||(this.kind==='journal'&&code==='KeyJ')||(this.kind==='map'&&code==='KeyM')||(this.kind==='sched'&&code==='KeyB'))this.close();
    return true;
  }

  // ---- HUD ----
  hud(dt){
    const g=this.g,sim=g.sim,s=sim.s;if(this.kind==='busk')this.buskTick(dt);if(this.kind==='mini'&&this.miniTick)this.miniTick(dt);
    const a=s.activity,A=$('act');
    if(a){A.className='on'+(a.kind==='sleep'?' sleep':'');$('actl').textContent=a.label+'…';$('actb').style.width=(100*(1-a.left/a.total))+'%';$('acth').textContent=sim.clockText()+' · hold Space to speed up'+(a.locked?'':' · Esc to stop');}
    else A.className='';
    this.hudT-=dt;if(this.hudT>0)return;this.hudT=.2;
    for(const k of STATS){const v=s.stats[k],b=this.bars[k];b.i.style.width=v+'%';b.i.style.background=v<20?'#c8553d':v<40?'#d9a441':'#a9b8a2';b.r.style.opacity=v<40?1:v<65?.75:.4;}
    $('clock1').textContent=sim.clockText();
    $('clock2').textContent='Day '+sim.day()+' · '+WEEKDAYS[sim.weekday()]+' · '+SEASONS[sim.season()];
    $('clock3').textContent=WEATHER[s.weather.type]+' · '+sim.tempText()+' · '+(g.ride?'On the bus':g.inside?sim.env.place:DISTRICTS[sim.env.district].name);
    $('money').textContent='$'+s.money.toFixed(2)+(s.flags.bank?'  ·  bank $'+(s.bank||0).toFixed(2):'');
    $('goal').textContent='▸ '+sim.goal();
    const tags=[];if(s.sick)tags.push('Ill');if(s.wet>60)tags.push('Soaked');if(s.flags._bed&&s.t-s.flags._bed<960)tags.push('Bed tonight');if(g.player.slow)tags.push('Slow walk');$('tags').textContent=tags.join(' · ');
    $('vig').style.opacity=String(.55+(s.stats.energy<15?.3:0)+(s.stats.health<25?.15:0));
    $('frost').style.opacity=String(clamp((30-s.stats.warmth)/30,0,1)*.8);
    // colour grade: a tone for the season, a tone for the district, bleached summer noons, grey when low, blurred when exhausted
    const se=sim.season(),h2=sim.hour(),fl=[['sepia(.14) saturate(1.06)','hue-rotate(-8deg) saturate(.82) brightness(1.03)','saturate(1.14) hue-rotate(4deg)','saturate(1.08) contrast(1.04)'][se]];
    if(se===3&&h2>=11&&h2<16&&s.weather.type==='clear'&&!g.inside)fl.push('brightness(1.1) saturate(.8)');
    if(!g.inside){const dg={downtown:'saturate(.9) contrast(1.05)',oldtown:'sepia(.1)',industrial:'saturate(.78)',park:'saturate(1.12)',residential:'brightness(1.02)'}[sim.env.district];if(dg)fl.push(dg);}
    if(s.stats.morale<25)fl.push('saturate('+(.35+s.stats.morale/25*.65).toFixed(2)+')');
    if(s.stats.energy<15)fl.push('blur('+((15-s.stats.energy)/15*1.6).toFixed(1)+'px)');
    const fs=fl.join(' ');if(fs!==this.lastFilter){this.lastFilter=fs;g.canvas.style.filter=fs;}
    const wt=s.weather.type;$('drops').className=(wt==='rain'||wt==='heavyrain')&&!g.inside&&!g.ride&&!sim.env.cover&&!(s.activity&&s.activity.indoors)?'on':'';
    this.mini();
  }
  prompt(t){const p=$('prompt');if(p.textContent!==t)p.textContent=t;p.className=t?'on':'';}
  note(text,kind){const n=$('notes'),d=mk('div','n '+(kind||'info'),text);n.appendChild(d);while(n.children.length>5)n.removeChild(n.firstChild);setTimeout(()=>{d.classList.add('out');setTimeout(()=>d.remove(),600);},7500);}
  thought(text){const t=$('thought');t.textContent=text;t.className='on';clearTimeout(this.thT);this.thT=setTimeout(()=>t.className='',5500);}
  card(c){this.cards.push(c);if(!this.cardOn)this.nextCard();}
  nextCard(){
    const c=this.cards.shift(),C=$('card');if(!c){this.cardOn=false;C.className='';return;}
    this.cardOn=true;C.innerHTML='';const w=mk('div','in');if(c.sub)w.appendChild(mk('div','sub',c.sub));w.appendChild(mk('h1','',c.title));w.appendChild(mk('p','',c.text));w.appendChild(mk('div','hint','Click, or press Space'));C.appendChild(w);
    C.className='';void C.offsetWidth;C.className='on';this.g.unlock();
  }

  // ---- in-world panels ----
  service(id){
    const sim=this.g.sim,S=SERVICES[id];sim.s.known['svc_'+id]=1;const r=sim.svc(id),n=[mk('p','dim',S.blurb)],list=[];
    if(!r.open)n.push(mk('p','warn','Closed right now. '+S.hrs));
    else for(const k of Object.values(this.g.city.cast))if(NPCS[k].inside===id)list.push({label:'Talk to '+(sim.s.known['npc_'+k]?NPCS[k].name:NPCS[k].short),run:()=>this.talk(sim.talk(k))});
    for(const a of r.actions)list.push({label:a.label,ok:a.ok,why:a.why,run:()=>{a.run();this.g.audio.coin();if(sim.s.activity||sim.s.ended||sim.s.choice)this.close();else{this.g.gesture(a.label);this.service(id);}}});
    if(list.length)n.push(this.opts(list));
    this.show('service',S.name,r.open?S.hrs:'',n);
  }
  talk(v){
    if(!v){this.close();return;}
    this.kind='dlg';$('panel').className='';const D=$('dlg');D.innerHTML='';D.appendChild(mk('div','who',v.name));D.appendChild(mk('p','',v.text));
    D.appendChild(this.opts(v.opts.map((o,i)=>({label:o.label,run:()=>this.talk(this.g.sim.pick(v,i))}))));D.className='on';this.g.unlock();this.g.audio.voice(v.npc);
  }
  lineBadge(L){const b=mk('span','lb',String(L.id));b.style.background=L.col;return b;}
  /** Departures at a stop: each line and destination, with the option to wait for one. */
  stop(st){
    const g=this.g,sim=g.sim,t=sim.s.t,F=TUNING.busFare,n=[mk('p','dim',(F?'Fare $'+F+'. ':'Free to ride. ')+'A '+g.city.transit.noun+' waits '+BUS.dwell+' minutes at each stop. Be here when it pulls in.')],list=[],all=g.net.all(st.id,t,3);
    for(const r of all){
      const L=g.net.lines[r.li],dest=g.city.stops[g.net.dest(r.li,r.dir)].name,via=g.net.after(st.id,r.li,r.dir,2).map(i=>g.city.stops[i].name);
      const h=mk('h3');h.appendChild(this.lineBadge(L));h.appendChild(mk('span','',' Line '+L.id+' to '+dest));n.push(h);
      n.push(mk('p','',r.arr.length?r.arr.map(a=>a.here?'Here now':sim.clockText(a.t)+' ('+Math.ceil(a.t-t)+' min)').join('  ·  '):'No more buses.'));
      if(via.length)n.push(mk('p','dim small','Next stops: '+via.join(', ')));
      const a=r.arr[0];if(!a)continue;
      if(a.here)list.push({label:'Board Line '+L.id+' to '+dest,run:()=>this.board(st,a)});
      else list.push({label:'Wait for the '+sim.clockText(a.t)+' Line '+L.id+' to '+dest,run:()=>{this.close();g.waitBus(st,a);}});
    }
    if(!all.length)n.push(mk('p','warn','No lines serve this stop.'));
    list.push({label:'See the full timetable',run:()=>this.schedule(all.length?all[0].li:0,all.length?all[0].dir:0,st.id)});
    n.push(this.opts(list));this.show('service',g.city.transit.Noun+' stop: '+st.name,'Departures',n);
  }
  /** The bus is standing at the stop. */
  board(st,a){
    const g=this.g,sim=g.sim,F=TUNING.busFare,h=sim.hour(),via=g.net.after(st.id,a.li,a.dir,3).map(i=>g.city.stops[i].name);
    const list=[{label:F?'Pay $'+F+' and get on':'Get on (free)',ok:sim.s.money>=F,why:'You need $'+F,run:()=>{this.close();g.boardBus(st,a,false,false);}},
      {label:'Get on without paying (risky)',run:()=>{this.close();g.boardBus(st,a,true,false);}}];if(!F)list.pop();
    if(h>=22||h<4.5)list.push({label:(F?'Pay $'+F+' and ride':'Ride')+' until morning (warm, poor sleep)',ok:sim.s.money>=F,why:'You need $'+F,run:()=>{this.close();g.boardBus(st,a,false,true);}});
    list.push({label:'Let it go',run:()=>this.close()});
    this.show('service','The bus pulls in',g.lineName(a.li,a.dir),[mk('p','dim','The doors fold open. Next stops: '+via.join(', ')+'. Once you are on: E pulls the cord for the next stop; click or Space skips ahead.'),this.opts(list)]);
  }
  /** The full bus timetable: every line, both directions, every stop, with the next departures. hl = stop id to highlight. */
  schedule(li,dir,hl){
    const g=this.g,sim=g.sim,net=g.net,city=g.city,t=sim.s.t;
    if(hl===undefined){const p=g.where();let bd=1e18;for(const st of city.stops){const d=(st.x-p.x)**2+(st.z-p.z)**2;if(d<bd){bd=d;hl=st.id;}}}
    if(li===undefined){const sv=net.serving(hl)[0]||{li:0,dir:0};li=sv.li;dir=sv.dir;}
    const L=net.lines[li],D=L.dirs[dir],tabs=mk('div','tabs'),n=[];
    net.lines.forEach((M,mi)=>[0,1].forEach(d=>{const b=mk('button','tab'+(mi===li&&d===dir?' sel':''));b.appendChild(this.lineBadge(M));b.appendChild(mk('span','',' to '+city.stops[net.dest(mi,d)].name));b.onclick=()=>this.schedule(mi,d,hl);tabs.appendChild(b);}));
    n.push(tabs);
    const hw=m=>Math.round(m)+' min';
    n.push(mk('p','dim','Line '+L.id+' · '+L.title+' · '+city.stops[D.stops[0].sid].name+' to '+city.stops[D.stops[D.stops.length-1].sid].name+' · '+Math.round(D.T)+' minutes end to end. Buses leave each end every '+hw(L.h)+' from 6 AM to 8 PM, every '+hw(L.h*2)+' early and late, and every '+hw(L.h*4)+' overnight. It is '+sim.clockText()+' now.'));
    const tb=mk('table','tt'),hd=mk('tr');hd.appendChild(mk('th','','Stop'));hd.appendChild(mk('th','','Next buses'));hd.appendChild(mk('th','','Change for'));tb.appendChild(hd);
    for(const st of D.stops){
      const tr=mk('tr',st.sid===hl?'hl':''),arr=net.arrivals(st.sid,li,dir,t,4),last=st.j===D.stops.length-1;
      tr.appendChild(mk('td','',(st.sid===hl?'▸ ':'')+city.stops[st.sid].name+(st.j===0?' (start)':last?' (end of the line)':'')));
      tr.appendChild(mk('td','tm',arr.map(a=>a.here?'now':sim.clockText(a.t)).join('   ')||'—'));
      const ch=mk('td');net.lines.forEach((M,mi)=>{if(mi!==li&&M.stops.includes(st.sid))ch.appendChild(this.lineBadge(M));});tr.appendChild(ch);tb.appendChild(tr);
    }
    const wrap=mk('div','ttw');wrap.appendChild(tb);n.push(wrap);
    n.push(mk('p','dim small',(TUNING.busFare?'Fare $'+TUNING.busFare+' a ride. ':'Free to ride. ')+'Times are when the bus pulls in; it waits '+BUS.dwell+' minutes. A number in the last column means you can change to that line there.'));
    this.show('sched',g.city.transit.Noun+' timetable · '+g.city.map.name,'Press B at any time to open this',n);
  }
  /** Your storage locker: move things in and out. */
  locker(){
    const sim=this.g.sim,s=sim.s,n=[mk('p','dim','Locker 212. Up to 12 items. Nothing in here can be stolen, soaked or confiscated.')];
    const col=(title,list,verb,fn,skip)=>{n.push(mk('h3','',title));const L=mk('div','inv');if(!list.length)L.appendChild(mk('p','dim','Nothing.'));
      list.forEach((e,i)=>{if(skip&&skip(e))return;const r=mk('div','it');r.appendChild(itemIcon(e.id,ITEMS[e.id].type));r.appendChild(mk('span','',ITEMS[e.id].n+(e.q>1?' ×'+e.q:'')));const b=mk('button','chip',verb);b.onclick=()=>{fn(i);this.locker();};r.appendChild(b);L.appendChild(r);});n.push(L);};
    col('In the locker',s.locker||[],'Take out',i=>sim.lockerTake(i));
    col('What you carry',s.inv,'Put in',i=>sim.lockerPut(i),e=>e.id==='keepsake');
    this.show('inv','Your locker','',n);
  }
  shop(b){
    const sim=this.g.sim,r=sim.shop(b),n=[mk('p','dim',sim.hoursText(b)+'.')];
    if(r.refused)n.push(mk('p','warn',r.refused));
    n.push(this.opts(r.actions.map(a=>({label:a.label,ok:a.ok,why:a.why,run:()=>{a.run();this.g.audio.coin();if(sim.s.activity)this.close();else{this.g.gesture(a.label);this.shop(b);}}}))));
    this.show('service',b.name,SHOPS[b.sub].n,n);
  }
  knock(b){
    const g=this.g,sim=g.sim;
    this.show('service',b.addr,'A private house',[mk('p','dim','A front path, a doormat, a doorbell with a name taped over it. Somebody lives here.'),this.opts([
      {label:'Knock',run:()=>{this.close();g.gesture('knock');if(sim.knock(b)==='invite'){sim.note('The door opens all the way. "You look frozen. Come in a minute, I have just put the kettle on."');g.enter('b:'+b.bi);}}},
      {label:'Leave them be',run:()=>this.close()}])]);
  }
  choice(c){this.show('choice','',null,[mk('p','big',c.text),this.opts(c.opts.map((o,i)=>({label:o.label,run:()=>{this.close();this.g.sim.resolveChoice(i);}})))]);}
  here(spot){
    const g=this.g,sim=g.sim,d=sim.env.district,D=DISTRICTS[d];g.lastSpot=spot||null;
    const sp=spot||{type:'ground',name:'the ground',warm:0,safe:D.safe-.12,police:D.police,cover:sim.env.cover};
    const n=[mk('p','dim',(spot?spot.name+'. ':'')+'It feels '+safeWord(sp.safe)+(sp.cover?', and it is dry overhead.':', and open to the sky.')+(sp.hostile?' Armrests bolted along the seat.':''))];
    n.push(this.opts([
      {label:'Ask for change here (1 hour)',run:()=>{this.close();sim.startAsk();}},
      {label:'Busk'+(sim.instrument()?' with the '+ITEMS[sim.instrument()].n.toLowerCase():''),ok:!!sim.instrument(),why:sim.instrument()?'':'You need an instrument. The pawn shop sells a harmonica, a tin whistle and a guitar',run:()=>this.busk()},
      {label:'Sit and rest (30 minutes)',run:()=>{this.close();sim.act('do',30,'Resting',{rest:true,msg:'You get your breath back.'});}},
      {label:spot?'Sleep here':'Sleep here, on the ground',run:()=>{this.close();sim.sleepAt(sp);}}
    ]));
    this.show('here','What can I do here?',D.name,n);
  }
  fire(){
    const sim=this.g.sim,hr=sim.hour(),lit=hr>=17||hr<2;
    this.show('here','The campfire',lit?'Burning. People come and go.':'Cold ash until about five.',[mk('p','dim','Camp standing: '+(sim.s.camp>=60?'one of us':sim.s.camp>=20?'welcome':'a new face')+'.'),this.opts([
      {label:'Sit by the fire (1 hour)',ok:lit,why:lit?'':'Nobody lights it before 5 PM',run:()=>{this.close();sim.act('do',60,'By the fire',{fire:true,rest:true,cover:false,eff:{st:{morale:6},camp:1,rel:[this.g.city.cast.camp,1],vig:1}});}},
      {label:'Put food in the shared pot',ok:sim.hasFood(),why:sim.hasFood()?'':'You have no food to share',run:()=>{sim.eff({takeFood:1,camp:5,st:{morale:3},note:'It goes into the pot. Somebody hands you a bowl later without being asked.'});this.fire();}},
      {label:'Sleep at a camp pitch',run:()=>{this.close();sim.sleepAt(this.g.city.campSpot);}}
    ])]);
  }
  inv(){
    const sim=this.g.sim,s=sim.s,n=[mk('div','sub','$'+s.money.toFixed(2)+' · '+sim.slotsUsed()+'/'+s.slots+' pockets'+(s.slots>8?' (with backpack)':'')+' · documents and keepsakes take no room')];
    if(s.worn.length){const w=mk('div','worn');w.appendChild(mk('span','dim','Wearing: '));for(const id of s.worn){const b=mk('button','chip',ITEMS[id].n+' ✕');b.title='Take off';b.onclick=()=>{sim.unwear(id);this.inv();};w.appendChild(b);}n.push(w);}
    const L=mk('div','inv');if(!s.inv.length)L.appendChild(mk('p','dim','Empty pockets.'));
    s.inv.forEach((e,i)=>{
      const d=ITEMS[e.id],r=mk('div','it');let nm=d.n+(e.q>1?' ×'+e.q:'');const age=d.spoil?(s.t-e.born)/(d.spoil*60):0;if(age>1)nm+=' (off)';else if(age>.75)nm+=' (turning)';
      r.appendChild(itemIcon(e.id,d.type));const lab=mk('span','',nm);lab.title=e.id==='keepsake'?BACKSTORIES[s.backstory].keep:(d.desc||'');r.appendChild(lab);
      if(e.id==='keepsake')r.appendChild(mk('em','',BACKSTORIES[s.backstory].keep));else if(d.desc)r.appendChild(mk('em','',d.desc));
      const verb={food:'Eat',drink:'Drink',med:'Take',hygiene:'Use',wear:'Wear',use:'Use'}[d.type]||(d.re?'Use':null);
      if(verb){const b=mk('button','chip',verb);b.onclick=()=>{sim.use(i);this.inv();};r.appendChild(b);}
      if(d.type!=='doc'&&d.type!=='key'){const b=mk('button','chip dimb','Drop');b.onclick=()=>{sim.drop(i);this.inv();};r.appendChild(b);}
      L.appendChild(r);});
    n.push(L);this.show('inv','What you carry','',n);
  }
  journal(tab){
    if(tab!==undefined)this.jtab=tab;const sim=this.g.sim,s=sim.s,n=[],tabs=mk('div','tabs');
    ['Goals','People','Places','Appointments','Log'].forEach((t,i)=>{const b=mk('button','tab'+(i===this.jtab?' sel':''),t);b.onclick=()=>this.journal(i);tabs.appendChild(b);});n.push(tabs);
    const pg=mk('div','page');
    if(this.jtab===0){
      const bk=BACKSTORIES[s.backstory];if(bk){pg.appendChild(mk('h3','','How you got here: '+bk.name));pg.appendChild(mk('p','dim',bk.line));pg.appendChild(mk('p','dim','You kept '+bk.keep+'.'));}
      if(s.tut<TUT.length){pg.appendChild(mk('h3','','First day'));TUT.forEach((t,i)=>pg.appendChild(mk('p',i<s.tut?'done':i===s.tut?'cur':'dim',(i<s.tut?'✓ ':i===s.tut?'▸ ':'· ')+t)));}
      if(s.col&&s.col.length){pg.appendChild(mk('h3','','Collection: '+s.col.length+' of 20'));pg.appendChild(mk('p','dim',s.col.map(id=>ITEMS[id].n).join(', ')+'.'));}
      pg.appendChild(mk('h3','','The Way Out'));WAY.forEach((w,i)=>pg.appendChild(mk('p',i<s.way.step?'done':i===s.way.step?'cur':'dim',(i<s.way.step?'✓ ':i===s.way.step?'▸ ':'· ')+w.title+(i===s.way.step?': '+w.hint:''))));
    }else if(this.jtab===1){
      let any=false;for(const k in NPCS){if(!s.known['npc_'+k])continue;any=true;pg.appendChild(mk('h3','',NPCS[k].name+' · '+relWord(s.rel[k]||0)));pg.appendChild(mk('p','dim',NPCS[k].where));}
      if(!any)pg.appendChild(mk('p','dim','Nobody yet. People are what get you through.'));
      pg.appendChild(mk('h3','','The encampment'));pg.appendChild(mk('p','dim','Standing: '+Math.round(s.camp)+' / 100. Sharing food and sitting at the fire raise it.'));
    }else if(this.jtab===2){
      for(const id in SERVICES)if(s.known['svc_'+id]){pg.appendChild(mk('h3','',SERVICES[id].name+(sim.isOpen(id)?' · open now':' · closed')));pg.appendChild(mk('p','dim',SERVICES[id].hrs));}
      if(this.g.settings.buses){pg.appendChild(mk('h3','','Buses'));pg.appendChild(mk('p','dim',''+this.g.net.lines.map(L=>'Line '+L.id+' ('+L.title+'): '+this.g.city.stops[L.ends[0]].name+' to '+this.g.city.stops[L.ends[1]].name).join('. ')+'. About every '+Math.round(this.g.net.lines[0].h)+' minutes by day, less often at night'+(this.g.city.transit.first!==undefined?', none overnight':'')+'. '+(TUNING.busFare?'Fare $'+TUNING.busFare:'Free')+'. Press B for the full timetable.'));}
      const sp=this.g.city.spots.filter(x=>s.known['spot_'+x.id]||(x.group&&s.known['grp_'+x.group]));
      if(sp.length){pg.appendChild(mk('h3','','Places to sleep'));for(const x of sp)pg.appendChild(mk('p','dim',x.name+', '+DISTRICTS[districtAt(Math.floor((x.x+1000)/125),Math.floor((x.z+1000)/125))].name+': '+safeWord(x.safe)+(x.cover?', dry':'')+'.'));}
    if(s.found&&s.found.length){pg.appendChild(mk('h3','','Things found'));for(const f of s.found)pg.appendChild(mk('p','dim',f));}
    }else if(this.jtab===3){
      if(!s.appts.length)pg.appendChild(mk('p','dim','Nothing booked.'));for(const a of s.appts)pg.appendChild(mk('p','cur',sim.when(a.t)+': '+a.label));
      if(s.flags.job)pg.appendChild(mk('p','','Kitchen shifts: weekdays, clock in at the Job Center 7:30–9 AM.'));
      if(s.way.step===7)pg.appendChild(mk('p','','Rent: $40, Monday 9 AM.'));
      pg.appendChild(mk('p','dim','Day labour: Job Center, Mon–Sat, sign on 5:30–6:15 AM.'));
    }else{const j=s.journal.slice(-30).reverse();if(!j.length)pg.appendChild(mk('p','dim','Nothing written yet.'));for(const l of j)pg.appendChild(mk('p','log',l));}
    n.push(pg);this.show('journal','Journal','',n);
  }

  // ---- map ----
  buildMap(city){
    const c=document.createElement('canvas');c.width=c.height=800;const g=c.getContext('2d'),S=.4,o=v=>(v+1000)*S;
    g.fillStyle='#e9e0c9';g.fillRect(0,0,800,800);
    for(let bz=0;bz<16;bz++)for(let bx=0;bx<16;bx++){const d=districtAt(bx,bz),ch=city.cell(bx,bz);if(ch==='w'){g.fillStyle=DISTRICTS.river.map;g.fillRect(bx*50-.5,bz*50-.5,51,51);continue;}if(d==='river')continue;g.fillStyle=DISTRICTS[d].map;if(d==='wild')g.fillRect(bx*50-.5,bz*50-.5,51,51);else g.fillRect(bx*50+3.2,bz*50+3.2,43.6,43.6);}
    g.fillStyle='#e9e0c9';for(let gi=0;gi<=16;gi++)for(let k=0;k<16;k++){if(city.rv[gi][k]&&(city.cell(gi-1,k)==='x'||city.cell(gi,k)==='x'))g.fillRect(gi*50-3.2,k*50,6.4,50);if(city.rh[gi][k]&&(city.cell(k,gi-1)==='x'||city.cell(k,gi)==='x'))g.fillRect(k*50,gi*50-3.2,50,6.4);}
    g.fillStyle=DISTRICTS.river.map;g.fillRect(0,o(city.river.z0),800,(city.river.z1-city.river.z0)*S);
    g.fillStyle='#e9e0c9';for(const b of city.bridges)g.fillRect(o(b)-3.2,o(city.river.z0)-1,6.4,(city.river.z1-city.river.z0)*S+2);
    g.fillStyle='rgba(84,72,58,.33)';for(const b of city.buildings)g.fillRect(o(b.x-b.w/2),o(b.z-b.d/2),b.w*S,b.d*S);
    g.fillStyle='rgba(60,90,50,.5)';for(const t of city.trees){g.beginPath();g.arc(o(t.x),o(t.z),1.1,0,7);g.fill();}
    g.fillStyle='rgba(70,60,50,.6)';g.font='italic 13px Georgia,serif';g.textAlign='center';
    for(const [t,x,z] of ['residential','oldtown','services','downtown','park','industrial'].filter(k=>city.centroid[k]).map(k=>[DISTRICTS[k].name,city.centroid[k][0],city.centroid[k][1]]))g.fillText(t,o(x),o(z));
    this.mapBase=c;
  }
  marks(g,scale,ox,oz,size){
    const s=this.g.sim.s,city=this.g.city;let i=1;const out=[];
    for(const id in city.services){if(!s.known['svc_'+id]){continue;}const sv=city.services[id],x=(sv.x-ox)*scale,y=(sv.z-oz)*scale;out.push([i,SERVICES[id].name]);
      if(x>4&&y>4&&x<size-4&&y<size-4){g.fillStyle=SERVICES[id].col;g.beginPath();g.arc(x,y,size>300?8:5,0,7);g.fill();if(size>300){g.fillStyle='#fff';g.font='bold 10px system-ui,sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(String(i),x,y+.5);}}i++;}
    return out;
  }
  /** Bottom-right map: 500 m across, north up. Services, bus stops, the route and live buses, landmarks, known sleeping spots, you. */
  mini(){
    const g=this.g,c=$('mini'),p=g.where();if(!this.mapBase)return;
    const Z=200,dpr=Math.min(2,window.devicePixelRatio||1);if(c.width!==Z*dpr){c.width=c.height=Z*dpr;}
    const x=c.getContext('2d'),S=.4,H=Z/2,toM=(wx,wz)=>[(wx-p.x)*S+H,(wz-p.z)*S+H],inV=(a,b,m=0)=>a>m&&b>m&&a<Z-m&&b<Z-m;
    x.setTransform(dpr,0,0,dpr,0,0);x.fillStyle='#e9e0c9';x.fillRect(0,0,Z,Z);
    x.drawImage(this.mapBase,(p.x+1000)*S-H,(p.z+1000)*S-H,Z,Z,0,0,Z,Z);
    const label=(t,a,b,col)=>{x.font='600 9.5px system-ui,sans-serif';x.textAlign='left';x.textBaseline='middle';x.lineWidth=3;x.strokeStyle='rgba(240,234,218,.9)';x.strokeText(t,a,b);x.fillStyle=col||'#2b2620';x.fillText(t,a,b);};
    const city=g.city,s=g.sim.s;
    // bus route, live buses, stops
    if(g.settings.buses){
      const t=s.t;x.lineWidth=2;x.globalAlpha=.55;
      for(const L of city.lines){x.strokeStyle=L.col;x.beginPath();L.out.forEach((q,i)=>{const [a,b]=toM(q.x,q.z);if(i)x.lineTo(a,b);else x.moveTo(a,b);});x.stroke();}
      x.globalAlpha=1;
      g.net.lines.forEach((L,li)=>{for(let k=0;k<L.N;k++){const mine=g.ride&&g.ride.li===li&&g.ride.k===k;if(!mine&&!g.net.running(li,k,t))continue;const P=g.net.pos(li,k,t),[a,b]=toM(P.x,P.z);if(!inV(a,b))continue;
        x.save();x.translate(a,b);x.rotate(-P.ry);x.fillStyle=L.col;x.fillRect(-2.5,-5,5,10);x.strokeStyle='#fff';x.lineWidth=1;x.strokeRect(-2.5,-5,5,10);x.restore();}});
      for(const st of city.stops){const [a,b]=toM(st.x,st.z);if(!inV(a,b,3))continue;
        x.fillStyle='#2d5fa0';x.fillRect(a-5,b-5,10,10);x.fillStyle='#fff';x.font='bold 8px system-ui,sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText('B',a,b+.5);}
    }
    // places to sleep you know
    for(const sp of city.spots)if(s.known['spot_'+sp.id]||(sp.group&&s.known['grp_'+sp.group])){const [a,b]=toM(sp.x,sp.z);if(!inV(a,b,3))continue;x.fillStyle=sp.safe>=.6?'#3f6a4a':'#8a5a2a';x.beginPath();x.moveTo(a,b-5);x.lineTo(a+4.5,b+3.5);x.lineTo(a-4.5,b+3.5);x.closePath();x.fill();}
    // landmarks
    for(const L of city.landmarks){if(L.kind==='fountain'||L.kind==='bandstand')continue;const [a,b]=toM(L.x,L.z);if(!inV(a,b,2))continue;
      x.fillStyle='#2b2620';x.beginPath();x.arc(a,b,3,0,7);x.fill();label(L.name.replace(" (Ray's bridge)",''),a+5,b,'#4a3f32');}
    // services, all of them, with short names
    for(const id in city.services){const sv=city.services[id],[a,b]=toM(sv.x,sv.z);if(!inV(a,b,2))continue;
      x.fillStyle=SERVICES[id].col;x.beginPath();x.arc(a,b,6.5,0,7);x.fill();x.strokeStyle='#fff';x.lineWidth=1.5;x.stroke();drawPicto(x,id,a,b);
      label(SERVICES[id].short||SERVICES[id].name,a+8,b,g.sim.isOpen(id)?'#1f1b16':'#7a7062');}
    // goal marker or edge arrow
    const tg=city.services[g.sim.goalTarget()];
    if(tg){const dx=tg.x-p.x,dz=tg.z-p.z,d=Math.hypot(dx,dz),[a,b]=toM(tg.x,tg.z);
      if(!inV(a,b,6)){const an=Math.atan2(dz,dx),r=H-9;x.save();x.translate(H+Math.cos(an)*r,H+Math.sin(an)*r);x.rotate(an);x.fillStyle='#b5562e';x.beginPath();x.moveTo(7,0);x.lineTo(-5,-5);x.lineTo(-5,5);x.closePath();x.fill();x.restore();}
      else{x.strokeStyle='#b5562e';x.lineWidth=2;x.beginPath();x.arc(a,b,9,0,7);x.stroke();}
      $('dist').textContent='Goal: '+(SERVICES[g.sim.goalTarget()].short||'')+' · '+Math.round(d)+' m';}
    // north, and you
    x.fillStyle='rgba(43,38,32,.75)';x.font='bold 10px system-ui,sans-serif';x.textAlign='center';x.fillText('N',H,9);
    x.save();x.translate(H,H);x.rotate(-g.player.heading+Math.PI);x.fillStyle='#b5562e';x.strokeStyle='#fff';x.lineWidth=1.5;x.beginPath();x.moveTo(0,-8);x.lineTo(6,7);x.lineTo(0,3.5);x.lineTo(-6,7);x.closePath();x.fill();x.stroke();x.restore();
  }
  map(){
    const g=this.g,c=document.createElement('canvas');c.width=c.height=640;c.className='mapc';const x=c.getContext('2d'),p=g.where(),S=.32;
    x.drawImage(this.mapBase,0,0,640,640);const legend=this.marks(x,S,-1000,-1000,640);
    for(const sp of g.city.spots)if(g.sim.s.known['spot_'+sp.id]||(sp.group&&g.sim.s.known['grp_'+sp.group])){const a=(sp.x+1000)*S,b=(sp.z+1000)*S;x.fillStyle=sp.safe>=.6?'#3f6a4a':'#8a5a2a';x.beginPath();x.moveTo(a,b-5);x.lineTo(a+5,b+4);x.lineTo(a-5,b+4);x.closePath();x.fill();}
    if(g.settings.buses){x.lineWidth=2;x.globalAlpha=.6;for(const L of g.city.lines){x.strokeStyle=L.col;x.beginPath();L.out.forEach((q,i)=>{const a=(q.x+1000)*S,b=(q.z+1000)*S;if(i)x.lineTo(a,b);else x.moveTo(a,b);});x.stroke();}x.globalAlpha=1;
      x.fillStyle='#2d5fa0';for(const st of g.city.stops)x.fillRect((st.x+1000)*S-3,(st.z+1000)*S-3,6,6);}
    x.fillStyle='#b5562e';x.beginPath();x.arc((p.x+1000)*S,(p.z+1000)*S,5,0,7);x.fill();x.strokeStyle='#fff';x.lineWidth=2;x.stroke();
    const lg=mk('div','legend');lg.appendChild(mk('p','','● You are here   ▲ Places to sleep (green: safer)'+(g.settings.buses?'   ■ Bus stops (coloured lines: bus routes; B opens the timetable)':'')));for(const [i,name] of legend)lg.appendChild(mk('p','',i+'. '+name));
    lg.appendChild(mk('p','dim','Services appear once you have found or heard of them.'));
    const w=mk('div','mapw');w.appendChild(c);w.appendChild(lg);const fb=this.btn('Open the whole city map (all services, landmarks, street names)',()=>openCityMap(this));this.keys=[()=>openCityMap(this)];fb.prepend(mk('kbd','','1'));this.show('map','City map','Seed '+g.sim.s.seed,[fb,w]);
  }

  // ---- busking ----
  busk(){
    this.bk={t:0,hits:0,notes:[]};for(let i=0;i<14;i++)this.bk.notes.push({t:1.6+i*.62+(i%4===3?.31:0),s:0});
    const c=mk('canvas','buskc');c.width=560;c.height=110;c.id='buskc';c.onmousedown=()=>this.buskHit();
    this.show('busk','Busking','Press Space, or click, as each note reaches the line.',[c]);
  }
  buskHit(){
    const b=this.bk;let best=null;for(const nt of b.notes)if(!nt.s&&Math.abs(nt.t-b.t)<.17&&(!best||Math.abs(nt.t-b.t)<Math.abs(best.t-b.t)))best=nt;
    if(best){best.s=1;b.hits++;this.g.audio.tone(392*[1,1.125,1.25,1.5,1.667][b.hits%5],.28,.09,'triangle');}else this.g.audio.tone(150,.08,.05,'sawtooth');
  }
  buskTick(dt){
    const b=this.bk,c=$('buskc');if(!c)return;b.t+=dt;const x=c.getContext('2d');
    x.fillStyle='#1d1c1a';x.fillRect(0,0,560,110);x.fillStyle='#e0a458';x.fillRect(98,10,4,90);
    for(const nt of b.notes){if(!nt.s&&nt.t<b.t-.17)nt.s=2;const px=100+(nt.t-b.t)*180;if(px<-20||px>580)continue;x.fillStyle=nt.s===1?'#8fbf8a':nt.s===2?'#6a4038':'#e8e2d2';x.beginPath();x.arc(px,55,nt.s===1?13:10,0,7);x.fill();}
    x.fillStyle='#e8e2d2';x.font='13px system-ui,sans-serif';x.fillText(b.hits+' / '+b.notes.length,500,22);
    if(b.t>b.notes[b.notes.length-1].t+1){const score=b.hits/b.notes.length;this.close();this.g.sim.busk(score);}
  }

  // ---- menus ----
  menu(){
    const g=this.g,latest=g.latestSave(),n=[mk('p','tag','A survival and life simulator about being homeless in a modern city.')];
    n.push(this.opts([
      {label:'Continue',ok:!!latest,why:latest?latest.info:'No saved game',run:()=>g.load(latest.slot)},
      {label:'New Game',run:()=>this.newGame()},{label:'Load',run:()=>this.saves(false)},{label:'Settings',run:()=>this.settings()},
      {label:'How to Play',run:()=>this.help()},{label:'Support & Resources',run:()=>this.resources()},{label:'Credits',run:()=>this.credits()}]));
    n.push(mk('p','note','Content note: this game depicts homelessness, cold, hunger, illness and loss. It tries to do so plainly and with respect. Nobody in it is a joke.'));
    this.show('menu','LIVING ROUGH','Part 1 · version '+VERSION,n);
  }
  newGame(){
    const g=this.g,f=mk('div','form'),row=(label,el)=>{const r=mk('label','row');r.appendChild(mk('span','',label));r.appendChild(el);f.appendChild(r);return el;};
    const name=row('Your name',Object.assign(mk('input'),{value:'Sam',maxLength:16}));
    const seed=row('City seed',Object.assign(mk('input'),{value:String(10000+Math.floor(Math.random()*89999)),maxLength:12}));
    const bs=row('How you got here',mk('select'));{const o=mk('option','','Surprise me (random)');o.value='random';bs.appendChild(o);}
    for(const grp of BACKSTORY_GROUPS){const og=document.createElement('optgroup');og.label=grp;for(const k in BACKSTORIES)if(BACKSTORIES[k].group===grp){const o=mk('option','',BACKSTORIES[k].name);o.value=k;og.appendChild(o);}bs.appendChild(og);}
    bs.value='eviction';
    const bd=mk('p','dim'),bx=mk('p','dim small');f.appendChild(bd);f.appendChild(bx);
    const upd=()=>{const b=BACKSTORIES[bs.value];if(!b){bd.textContent='One of the '+Object.keys(BACKSTORIES).length+' stories, picked for you. You find out which when you start.';bx.textContent='';return;}
      bd.textContent=b.line;const it=b.items.filter(i=>i!=='keepsake'),docs=it.includes('id')?'You still have your ID.':it.includes('birthcert')?'You have your birth certificate, but no ID.':'No ID and no birth certificate.';
      bx.textContent='Starting with $'+b.money+' · '+it.filter(i=>i!=='id'&&i!=='birthcert').map(i=>ITEMS[i].n.toLowerCase()).join(', ')+' · '+docs+(Object.keys(b.rel).length?' Someone in the city already knows you.':'');};
    bs.onchange=upd;upd();
    const mp=row('Where',mk('select'));for(const k in MAPS){const o=mk('option','',MAPS[k].name);o.value=k;mp.appendChild(o);}const md=mk('p','dim');f.appendChild(md);const mu=()=>{const M=MAPS[mp.value]||MAPS.city;md.textContent=M.tag+' Getting around: '+M.transit.noun+(M.transit.fare?', $'+M.transit.fare+' a ride':', free')+', about every '+(M.transit.head>=60?Math.round(M.transit.head/30)/2+' hours':M.transit.head+' minutes')+(M.transit.first!==undefined?', '+M.transit.first+' AM to '+(M.transit.last-12)+' PM only.':', day and night.');};mp.onchange=mu;mu();
    const diff=row('Difficulty',mk('select'));for(const [v,t] of [['story','Story: gentler, kinder strangers'],['realistic','Realistic'],['hard','Hard: harsher, more theft']]){const o=mk('option','',t);o.value=v;diff.appendChild(o);}diff.value='realistic';
    const pd=row('Permadeath',Object.assign(mk('input'),{type:'checkbox'}));
    this.show('new','New Game','',[f,this.opts([{label:'Begin',run:()=>{const sv=seed.value.trim();const keys=Object.keys(BACKSTORIES),pickB=bs.value==='random'?keys[Math.floor(Math.random()*keys.length)]:bs.value;g.start({name:name.value.trim()||'Sam',seed:/^\d+$/.test(sv)?Number(sv)>>>0:hashStr(sv||'living'),backstory:pickB,diff:diff.value,perma:pd.checked,map:MAPS[mp.value]?mp.value:'city'});}},{label:'Back',run:()=>this.menu()}])]);
  }
  /** The pause menu is a phone: apps for the map, buses, journal, weather, calendar, clock, saving and settings. */
  pause(){openPhone(this);}
  /** A minigame inside an action: play it, then the action runs with a result scaled by how you did. */
  minigame(o){
    const g=this.g,sim=g.sim;g.stage.start(o.hold||{pose:'wait'},null,Infinity);
    runMini(this,o,score=>{this.close();g.stage.stop();const e=JSON.parse(JSON.stringify(o.eff));e.st=e.st||{};e.st.morale=Math.round((e.st.morale||0)*(.5+score));
      if(o.notes)e.note=o.notes[score>=.67?2:score>=.34?1:0];sim.act('do',o.min,o.label,{indoors:true,locked:true,rest:!!o.rest,eff:e});});
  }
  saves(saving){
    const g=this.g,list=[];
    for(const slot of ['auto','1','2','3']){const info=g.saveInfo(slot),nm=slot==='auto'?'Autosave':'Slot '+slot;
      if(saving){if(slot!=='auto')list.push({label:'Save to '+nm,why:info||'Empty',run:()=>{g.save(slot);this.saves(true);}});}
      else list.push({label:'Load '+nm,ok:!!info,why:info||'Empty',run:()=>g.load(slot)});}
    list.push({label:'Back',run:()=>this.back()});
    this.show('saves',saving?'Save game':'Load game','The game also autosaves each morning.',[this.opts(list)]);
  }
  settings(){
    const g=this.g,S=g.settings,f=mk('div','form'),ch=()=>g.applySettings();
    const row=(label,el)=>{const r=mk('label','row');r.appendChild(mk('span','',label));r.appendChild(el);f.appendChild(r);return el;};
    const range=(label,key,min,max,step)=>{const e=row(label,Object.assign(mk('input'),{type:'range',min,max,step,value:S[key]}));e.oninput=()=>{S[key]=Number(e.value);ch();};};
    const sel=(label,key,opts)=>{const e=row(label,mk('select'));for(const [v,t] of opts){const o=mk('option','',t);o.value=v;e.appendChild(o);}e.value=String(S[key]);e.onchange=()=>{S[key]=isNaN(Number(e.value))?e.value:Number(e.value);ch();};};
    sel('Graphics quality','quality',[['low','Low: no shadows'],['medium','Medium'],['high','High']]);
    sel('Length of a day','dayLen',[[12,'12 minutes'],[24,'24 minutes'],[48,'48 minutes']]);
    sel('Temperature','tempUnit',[['F','Fahrenheit (°F)'],['C','Celsius (°C)']]);
    range('Field of view','fov',50,90,1);range('Mouse sensitivity','sens',.3,2.5,.1);range('Volume','vol',0,1,.05);
    const bu=row('Buses',Object.assign(mk('input'),{type:'checkbox',checked:S.buses}));bu.onchange=()=>{S.buses=bu.checked;ch();};
    const iv=row('Invert vertical look',Object.assign(mk('input'),{type:'checkbox',checked:S.invertY}));iv.onchange=()=>{S.invertY=iv.checked;ch();};
    this.show('settings','Settings','Changes apply immediately and are remembered.',[f,this.opts([{label:'Back',run:()=>this.back()}])]);
  }
  help(){const n=[];for(const [h,t] of HELP){n.push(mk('h3','',h));n.push(mk('p','',t));}n.push(this.opts([{label:'Back',run:()=>this.back()}]));this.show('help','How to Play','',n);}
  resources(){
    this.show('help','Support & Resources','',[
      mk('p','','If you, or someone you know, has nowhere safe to stay tonight, help exists, and asking for it is ordinary.'),
      mk('p','','Most places have a local housing or social services office, emergency shelters, and a free helpline that can tell you what is open near you. Libraries and community centres can usually point you to them, and outreach teams exist to be asked.'),
      mk('p','','If someone is in immediate danger, contact your local emergency number.'),
      mk('p','dim','This page is deliberately general. Services differ by country and city, and this game does not want to give you a wrong phone number.'),
      this.opts([{label:'Back',run:()=>this.back()}])]);
  }
  credits(){this.show('help','Credits','',[mk('p','','Living Rough, Part 1. Design, code and writing generated with Claude. Built on Three.js. Every model, texture and sound is made in code at load time.'),mk('p','dim','With respect to everyone for whom this is not a game.'),this.opts([{label:'Back',run:()=>this.back()}])]);}
  ending(id){
    const g=this.g,s=g.sim.s,E=ENDINGS[id],n=[mk('p','big',E.text)],ep=mk('div','epi');
    for(const k in NPCS)if(s.known['npc_'+k])ep.appendChild(mk('p','',(s.rel[k]||0)>=30?NPCS[k].epiGood:NPCS[k].epiOk));
    n.push(ep);n.push(mk('p','dim',s.name+' · '+(BACKSTORIES[s.backstory]?BACKSTORIES[s.backstory].name+' · ':'')+s.ended.day+' days · seed '+s.seed+' · '+s.diff));n.push(this.opts([{label:'Main menu',run:()=>g.toMenu()}]));
    this.show('ending',E.title,'',n);
  }
}
