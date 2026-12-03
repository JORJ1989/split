/** Counter actions for the 20 places added in 0.4. Called from Sim.svc(). H = helpers built there. */
import {RNG,hash3} from './core.js';
import {ITEMS,TUNING,HISTORY} from './data.js';
import {FIND} from './items2.js';

/** Public restroom state for a given day: 'ok', 'locked' or 'broken'. */
export function restroomState(seed,day){const r=new RNG(hash3(seed,day,555)).next();return r<.14?'locked':r<.28?'broken':'ok';}

export function placeActions(sim,id,H){
  const {add,go,cd,s,st,F,hr,day,wd,canSleep}=H,money=s.money,left=(f,m)=>Math.max(1,Math.ceil((m-(s.t-F[f]))/1440));
  const wash=()=>go(10,'Washing up',{st:{hygiene:14},flag:'washT'});
  switch(id){
    case 'foodbank':{
      const wk=Math.floor(s.t/10080),elig=sim.has('id')||s.way.step>=2||F.met_tasha;
      add('Collect this week\'s food parcel',elig&&F.parcel!==wk,!elig?'They need ID, a proof of address, or a referral. The Outreach Office can refer you':'One parcel a week, and you have had yours',()=>{
        const got=[];for(const it of ['beans','beans','bread','apple','water'])if(sim.give(it))got.push(ITEMS[it].n);
        if(got.length){F.parcel=wk;sim.note('A carrier bag: '+got.join(', ')+'.','good');}else sim.note('Your pockets are full. They will keep a parcel back for you.','warn');});
      add('Have a cup of tea while you wait',cd('fbtea',4),'You have had one',go(15,'Tea at the food bank',{st:{thirst:15,warmth:5,morale:3},flag:'fbtea',talk:1}));
      add('Help unload the van (1 hour)',cd('fbhelp',44),'They are fine for hands today',()=>sim.out.push({type:'mini',id:'tins',hold:{pose:'carry',prop:'box'},min:60,label:'Unloading the van',eff:{st:{energy:-6,morale:7},flag:'fbhelp',talk:1,give:'apple'},notes:['Half of it ends up on the wrong shelf. Nobody minds; they re-sort it while you carry.','Crates in, shelves filled. An apple from a box that would not have lasted anyway.','"You have done this before." Every crate where it belongs, and an apple for your pocket.']}));
      break;}
    case 'restroom':{
      const state=restroomState(s.seed,day);
      if(state==='locked'){add('Use the restroom',false,'Padlocked. A laminated sign says "Closed due to misuse"');break;}
      add('Wash at the basin (10 min)',state==='ok'&&cd('washT',3),state!=='ok'?'Out of order: the taps are taped over':'You washed not long ago',wash());
      add('Drink from the tap and refill bottles',state==='ok','Out of order: the taps are taped over',()=>sim.refill());
      add('Use a cubicle',true,'',go(5,'A locked door, for five minutes',{st:{morale:2}}));
      break;}
    case 'gym':
      add('Day pass: hot shower and a swim · $8 (1 hour)',money>=8,'You need $8',()=>{sim.eff({money:-8});go(60,'Showering, then floating',{st:{hygiene:70,morale:8,warmth:10,energy:-2},wet:0,flag:'shower'})();});
      add('Refill bottles at the water fountain',true,'',()=>sim.refill());
      add('Sit in the café area (30 min)',st.hygiene>=30,'The receptionist is already watching you. Not today',go(30,'Sitting near the café',{st:{morale:2}},{rest:true}));
      break;
    case 'community':
      add('Free tea and a biscuit',cd('cctea',3),'Give the urn a chance to refill',go(15,'Tea and a biscuit',{st:{thirst:18,hunger:6,warmth:6,morale:3},flag:'cctea'}));
      add('Join the card table (1 hour)',true,'',()=>sim.out.push({type:'mini',id:'cards',hold:{pose:'cards',at:'seat',prop:'cards'},min:60,rest:1,label:'Playing cards',eff:{st:{morale:9},talk:1},notes:['Stan takes every hand and keeps score on the back of a gas bill. He deals you in again anyway.','Honours about even. Stan keeps score on the back of a gas bill.','You clean Stan out of matchsticks. He demands a rematch on Thursday.']}));
      add('Wednesday mutual-aid lunch',wd===2&&hr>=12&&hr<14&&F.ccMeal!==day,'Wednesdays, noon – 2 PM',()=>{F.ccMeal=day;go(40,'Mutual-aid lunch',{st:{hunger:55,thirst:15,morale:7},meal:1,talk:1})();});
      add('Check the noticeboard for odd jobs',cd('ccjob',40),'Nothing new pinned up since you looked',()=>{F.ccjob=s.t;
        if(sim.rng.chance(.6)){const pay=sim.rng.int(12,20);s.choice={text:'A card on the board: "Help wanted moving furniture, this afternoon, cash." Two hours, $'+pay+'.',opts:[{label:'Take the job (2 hours)',e:{act:{min:120,label:'Moving furniture',eff:{money:pay,st:{energy:-12,morale:5},give:'sandwich',note:'A sofa, a wardrobe, three flights of stairs. $'+pay+' and a sandwich.'}}}},{label:'Leave it',e:null}]};}
        else sim.note('Lost cats, a choir, a room to let at a price you read twice. No work today.');});
      add('Charge your phone (30 min)',sim.has('phone')&&cd('charge',20),sim.has('phone')?'It is charged':'You have no phone',go(30,'Waiting on the charger',{flag:'charge',st:{morale:1}},{rest:true}));
      break;
    case 'hospital':
      add('Be seen in A&E (about 4 hours)',!!s.sick||st.health<55,'Triage says you are not an emergency. The clinic, Mon–Fri, is the place',go(240,'Waiting in A&E',{sick:0,st:{health:35,morale:2},note:'Four hours, eleven minutes with a doctor, and a prescription filled before you leave.'},{rest:true}));
      add('Sit in the waiting area (1 hour)',cd('hospSit',5),'A porter has started to recognise you. Give it a few hours',go(60,'Sitting in the waiting area',{st:{morale:1},flag:'hospSit'},{rest:true}));
      add('Vending machine snack · $2',money>=2,'You need $2',()=>sim.eff({money:-2,st:{hunger:12}}));
      add('Ask the chaplaincy for a meal voucher',cd('chap',168),'One a week',()=>sim.eff({flag:'chap',give:'sandwich',st:{morale:4},talk:1,note:'The chaplain does not ask what you believe. She asks when you last ate.'}));
      break;
    case 'police':
      add('Report a theft',!!F.robbed&&s.t-F.robbed<4320&&!F.reported,F.reported?'Already reported':'You have nothing to report',()=>sim.eff({flag:'reported',st:{morale:2},note:'A form, a crime number, and an honest "we probably will not find it". The number waives the records fee if your papers were taken.'}));
      add('Ask at lost property',cd('lostprop',168),'Nothing handed in since you asked',()=>{F.lostprop=s.t;const it=sim.rng.chance(.5)?sim.rng.pick(FIND.s):sim.rng.pick(['hat','socks','emptybottle','backpack','blanket']);
        if(sim.rng.chance(.55))sim.eff({give:it,note:'Unclaimed for ninety days, so it is yours: '+ITEMS[it].n.toLowerCase()+'.'});else sim.note('A box of single gloves and phone chargers. Nothing for you.');});
      add('Sit in the foyer (30 min)',hr>=6&&hr<23,'The desk sergeant shakes her head. Not overnight',go(30,'Sitting in the foyer',{st:{morale:-1}},{rest:true}));
      break;
    case 'post':
      add('Ask at the general delivery window',true,'',()=>{let any=false;
        if(F.letter&&s.t-F.letter>=4320){any=true;delete F.letter;const r=sim.rng.next();
          if(r<.4)sim.eff({money:20,st:{morale:16},talk:1,note:'A reply. Two pages, both sides, and a twenty folded inside. "Write again. Please."'});
          else if(r<.75)sim.eff({st:{morale:10},talk:1,note:'A reply, short and careful. It ends: "I am glad you wrote."'});
          else sim.eff({st:{morale:-4},note:'Your own envelope, stamped RETURN TO SENDER. The address must have changed.'});}
        if(s.benDue>0){any=true;const n=s.benDue;s.benDue=0;sim.eff({money:n,note:'A benefits payment, cashed at the counter: $'+n+'.'});}
        if(!any)sim.note('"Nothing under that name today." She checks twice, which is kind.');});
      add('Write and post a letter home · $1',money>=1&&!F.letter,F.letter?'Your last letter is still out there. Give it a few days':'You need $1 for the stamp',go(30,'Writing a letter',{money:-1,flag:'letter',st:{morale:3},note:'It takes four starts. You post the fifth before you can change your mind. A reply would come here, to general delivery, in about three days.'}));
      break;
    case 'bank':{
      if(!F.bank){add('Open a basic account (30 min)',sim.has('id')&&s.way.step>=2&&st.hygiene>=25,!sim.has('id')?'They need photo ID':s.way.step<2?'They need a mailing address. The Outreach Office can be yours':'The greeter steers you back towards the door. Clean up first',go(30,'Opening an account',{flag:'bank',st:{morale:6},note:'A basic account, no overdraft. Money in here cannot be taken off you in the night, and it counts towards your savings.'}));break;}
      const b=s.bank||0;
      add('Deposit everything but $10 · you are carrying $'+money.toFixed(2),money>10,'You have $10 or less on you',()=>{const n=Math.floor((s.money-10)*100)/100;s.money=Math.round((s.money-n)*100)/100;s.bank=Math.round(((s.bank||0)+n)*100)/100;sim.note('Deposited $'+n.toFixed(2)+'. Balance $'+s.bank.toFixed(2)+'.');});
      add('Deposit $20',money>=20,'You do not have $20 on you',()=>{s.money-=20;s.bank=(s.bank||0)+20;sim.note('Balance $'+s.bank.toFixed(2)+'.');});
      add('Withdraw $20 · balance $'+b.toFixed(2),b>=20,'Not enough in the account',()=>{s.bank-=20;s.money+=20;});
      add('Withdraw everything',b>0,'The account is empty',()=>{s.money=Math.round((s.money+s.bank)*100)/100;s.bank=0;});
      break;}
    case 'cityhall':
      if(!sim.has('birthcert')&&!sim.has('id')){
        if(!F.bc_order)add('Records office: order a birth certificate · '+(F.reported?'fee waived':'$10'),!!F.reported||money>=10,'You need $10 for the records fee',()=>sim.eff({money:F.reported?0:-10,flag:'bc_order',note:'Ordered. Two days. Collect it here or at the Outreach Office.'}));
        else add('Records office: collect your birth certificate',s.t-F.bc_order>=2880,'Not ready: about '+left('bc_order',2880)+' more day(s)',()=>sim.eff({give:'birthcert'}));}
      add('Speak at public comment',wd===2&&hr>=17&&hr<19&&F.spokeDay!==day,F.spokeDay===day?'You have had your two minutes':'Wednesdays, 5 – 7 PM',()=>{F.spokeDay=day;F.spoke=(F.spoke||0)+1;go(60,'Waiting for your two minutes',{st:{morale:9},talk:1,note:'Two minutes at a microphone. One councillor wrote something down. That is one more than you expected.'})();});
      add('Sit in the atrium (30 min)',hr<17,'Security clears the atrium at five',go(30,'Sitting in the atrium',{st:{morale:1}},{rest:true}));
      add('Read the planning notices',cd('notices',160),'Nothing new posted',()=>{F.notices=s.t;sim.note('On the board: another block in Old Town, "change of use to residential (luxury)". Comments close Friday.');});
      break;
    case 'hostel':{
      const bed=F._hbed&&s.t-F._hbed<18*60;
      if(!bed)add('Dorm bed for tonight · $15',sim.has('id')&&money>=15&&(hr>=15||hr<3),!sim.has('id')?'Reception needs photo ID for a bed':money<15?'You need $15':'Check-in is from 3 PM',()=>sim.eff({money:-15,flag:'_hbed',st:{morale:5},note:'A key card and a bottom bunk in a six-bed dorm. Showers down the hall.'}));
      else{
        add('Go to your bunk and sleep',canSleep,'Too early to sleep',()=>sim.sleepAt({type:'hostel',indoors:true,q:.9,safe:.95}));
        add('Hot shower',cd('shower',6),'You showered not long ago',go(20,'Showering',{st:{hygiene:60,morale:4},wet:0,flag:'shower'}));
        add('Heat a tin of beans in the guest kitchen',sim.has('beans'),'You have no tin to heat',go(20,'Cooking',{take:'beans',st:{hunger:38,warmth:8,morale:5},meal:1}));}
      add('Shower only · $3',!bed&&money>=3&&cd('shower',6),bed?'Included with your bed':money<3?'You need $3':'You showered not long ago',()=>{sim.eff({money:-3});go(20,'Showering',{st:{hygiene:60,morale:4},wet:0,flag:'shower'})();});
      add('Sit in the common room (1 hour)',!!bed||st.hygiene>=35,'Guests only, says the look from reception',go(60,'In the common room',{st:{morale:4}},{rest:true}));
      break;}
    case 'motel':{
      const room=F._room&&s.t-F._room<20*60;
      if(!room)add('A room for the night · $38',money>=38,'You need $38',()=>sim.eff({money:-38,flag:'_room',st:{morale:8},note:'Room 14. A door that locks from the inside, and a bath.'}));
      else{
        add('Sleep in your room',canSleep,'Too early to sleep',()=>sim.sleepAt({type:'motel',indoors:true,q:1,safe:1}));
        add('Run a bath',cd('shower',6),'You are as clean as you get',go(30,'In the bath',{st:{hygiene:70,morale:8,warmth:15},wet:0,flag:'shower'}));
        add('Watch television (1 hour)',true,'',go(60,'Watching television',{st:{morale:5}},{rest:true}));}
      add('Ice machine: fill your bottles',true,'',()=>sim.refill());
      break;}
    case 'gas':
      add('Coffee · $1.50',money>=1.5,'You need $1.50',()=>{F.gasCust=day;sim.eff({money:-1.5,st:{warmth:7,energy:4,thirst:8}});});
      add('Hot dog · $3',money>=3,'You need $3',()=>{F.gasCust=day;sim.eff({money:-3,st:{hunger:24,warmth:4},meal:1});});
      add('Water bottle · $2',money>=2,'You need $2',()=>{F.gasCust=day;sim.eff({money:-2,give:'water'});});
      add('Ask for the restroom key',F.gasCust===day&&cd('washT',3),F.gasCust!==day?'"Key is for customers."':'You washed not long ago',wash());
      add('Stand by the door heater (20 min)',cd('gasHeat',2),'The cashier is giving you the look',go(20,'Warming up',{st:{warmth:14},flag:'gasHeat'}));
      break;
    case 'fridge':{
      const r=new RNG(hash3(s.seed,day,321)),stock=['sandwich','apple','bread','beans','apple','bread'].filter(()=>r.chance(.4));
      add('Take something from the fridge',F.fridgeDay!==day&&stock.length>0,F.fridgeDay===day?'You have taken your share today':'Empty shelves today. A note says "more Thursday"',()=>{F.fridgeDay=day;const it=stock[0];sim.eff({give:it,st:{morale:2},note:'You take the '+ITEMS[it].n.toLowerCase()+' and leave the rest for whoever is next.'});});
      add('Leave some food for someone else',sim.hasFood(),'You have nothing to leave',()=>sim.eff({takeFood:1,st:{morale:6},camp:2,note:'You put it on the middle shelf. It will be gone by evening, which is the point.'}));
      break;}
    case 'gurdwara':{
      const sit=(hr>=11&&hr<15)?1:(hr>=18&&hr<20)?2:0;
      add('Eat langar (a free meal, for anyone)',sit>0&&F.langar!==day*3+sit,sit?'You have eaten this sitting':'Langar is served 11 AM – 3 PM and 6 – 8 PM',()=>{F.langar=day*3+sit;go(40,'Eating langar',{st:{hunger:60,thirst:20,warmth:8,morale:8},meal:1,talk:1,note:'Dal, roti and rice, sat in a row on the floor with everyone else. Nobody asks you anything except whether you want more.'})();});
      add('Help wash up afterwards (30 min)',sit>0&&cd('seva',20),sit?'You helped earlier':'The kitchen is quiet just now',()=>sim.out.push({type:'mini',id:'trays',hold:{pose:'scrub',fx:'tap'},min:30,label:'Washing steel trays',eff:{st:{morale:7,energy:-3},flag:'seva',talk:1},notes:['You get through a few trays. The woman beside you does four in the time you do one, and says thank you all the same.','A decent stack of clean trays. Somebody hands you a towel.','Every tray spotless. "Come back any day," says the man drying up.']}));
      add('Sit quietly in the hall (1 hour)',true,'',go(60,'Sitting in the hall',{st:{morale:6}},{rest:true}));
      add('Take a cup of chai',cd('chai',3),'You have just had one',()=>sim.eff({flag:'chai',st:{thirst:15,warmth:8,morale:2}}));
      break;}
    case 'rail':{
      const toClose=hr>=5?(25-hr)*60:(1-hr)*60;
      add('Sit on the concourse (1 hour)',true,'',go(60,'Watching the departures board',{st:{morale:2}},{rest:true}));
      add('Doze on a bench until the station locks at 1 AM',(hr>=21||hr<1)&&toClose>20,'Transport police move sleepers on before 9 PM',()=>{const m=Math.round(toClose-5);sim.act('do',m,'Dozing on a bench',{indoors:true,rest:true,eff:{st:{energy:Math.round(m/60*6),morale:-2},note:'"Station is closing." You are walked to the doors with everyone else who had nowhere to be.'}});});
      add('Pay toilets: wash up · $0.50',money>=.5&&cd('washT',3),money<.5?'You need 50 cents for the turnstile':'You washed not long ago',()=>{sim.eff({money:-.5});wash()();});
      add('Buy a one-way train ticket out of the city · $45',money>=45,'You need $45',()=>{s.choice={text:'A one-way ticket, platform 3. You would be leaving the city, and everyone in it, for good.',opts:[{label:'Buy the ticket and go (ends the game)',e:{money:-45,end:'left'}},{label:'Not today',e:null}]};});
      break;}
    case 'benefits':{
      const elig=sim.has('id')&&s.way.step>=2;
      if(F.ben)add('Check your claim',true,'',()=>sim.note('Active. $'+TUNING.benefit+' every Monday'+(F.bank?', paid into your bank account.':', collected at the Post Office general delivery window.')));
      else if(F.ben_appeal)add('Ask about your appeal',s.t-F.ben_appeal>=4320,'Still with the decision maker: about '+left('ben_appeal',4320)+' more day(s)',()=>sim.eff({flag:'ben',st:{morale:12},note:'Overturned. "The original decision was made in error." Nobody says sorry. $'+TUNING.benefit+' a week from Monday.'}));
      else if(F.ben_denied)add('Lodge an appeal (1 hour)',true,'',go(60,'Filling in the appeal form',{flag:'ben_appeal',note:'Eleven pages. Decisions on appeals take three days.'}));
      else if(F.ben_applied)add('Ask about your claim',s.t-F.ben_applied>=7200,'Being assessed: about '+left('ben_applied',7200)+' more day(s)',()=>{
        if(sim.rng.chance(s.diff==='story'?.1:.35))sim.eff({flag:'ben_denied',st:{morale:-8},note:'Refused. "Insufficient evidence of circumstances." You can appeal. Most appeals succeed, which tells you something.'});
        else sim.eff({flag:'ben',st:{morale:12},note:'Approved. $'+TUNING.benefit+' a week, from Monday.'});});
      else add('Make a claim (about 90 minutes)',elig,!sim.has('id')?'They cannot start a claim without ID':'They need a mailing address for the letters',go(90,'Ticket 47, then the forms',{flag:'ben_applied',note:'Claim lodged. Five days for a decision.'},{rest:true}));
      add('Sit and wait your turn (30 min)',true,'',go(30,'Waiting',{st:{morale:-1}},{rest:true}));
      break;}
    case 'warming':
      if(sim.city.map.cool){
        add('Sit in the cool air (1 hour)',true,'',go(60,'Sitting under the fans',{st:{morale:4,thirst:10}},{rest:true}));
        add('Cold water, and refill your bottles',true,'',()=>sim.refill());
        add('Take a sun hat from the box',cd('wblanket',168)&&!sim.has('sunhat'),sim.has('sunhat')?'You have one':'One each',()=>sim.eff({flag:'wblanket',give:'sunhat'}));
        add('Ice lolly',F.wsoup!==day,'One each, so they last',()=>{F.wsoup=day;sim.eff({st:{thirst:12,morale:5}});});break;}
      add('Take a camp bed for the night',canSleep,'Lights go down at ten',()=>sim.sleepAt({type:'warming',indoors:true,q:.8,safe:.9}));
      add('Soup and a hot drink',F.wsoup!==day,'One round each, so it lasts',()=>{F.wsoup=day;sim.eff({st:{hunger:25,thirst:20,warmth:15,morale:5},meal:1});});
      add('Sit by the radiator (1 hour)',true,'',go(60,'By the radiator',{st:{morale:3}},{rest:true}));
      add('Take a blanket',cd('wblanket',168)&&!sim.has('blanket'),sim.has('blanket')?'You have one':'One each',()=>sim.eff({flag:'wblanket',give:'blanket'}));
      break;
    case 'cinema':
      add('Ticket for the next showing · $6 (2 hours)',money>=6&&hr<22,money<6?'You need $6':'The last showing has started',()=>{sim.eff({money:-6});go(120,'In the dark, in a red seat',{st:{morale:14,energy:8},note:'You could not say how it ended. Two hours of nobody looking at you.'},{rest:true})();});
      add('Popcorn · $3',money>=3,'You need $3',()=>sim.eff({money:-3,st:{hunger:12,morale:2}}));
      add('Ask about unsold popcorn at closing',hr>=23&&F.popDay!==day,hr<23?'Only as they close up, after 11 PM':'You asked already',()=>{F.popDay=day;if(sim.rng.chance(.6))sim.eff({st:{hunger:15,morale:3},note:'A bin bag\'s worth, still warm. "Saves me carrying it out."'});else sim.note('"Manager is in tonight. Sorry."');});
      break;
    case 'museum':
      add('Walk the galleries (1 hour)',true,'',go(60,'Walking the galleries',{st:{morale:8,energy:-1}}));
      add('Sit in front of the big painting (30 min)',st.hygiene>=25,'An attendant drifts over as soon as you sit. You stand up again',go(30,'Sitting with a painting',{st:{morale:5}},{rest:true}));
      add('Read the local history room',cd('histroom',72),'You have read every panel for now',()=>{F.histroom=s.t;const n=HISTORY[sim.rng.int(0,HISTORY.length-1)];s.found=s.found||[];if(!s.found.includes(n))s.found.push(n);sim.eff({st:{morale:3},note:n});});
      add('Wash up in the restrooms (10 min)',cd('washT',3),'You washed not long ago',wash());
      break;
    case 'storage':{
      const paid=!!F.lockerUntil&&s.t<F.lockerUntil,n=(s.locker||[]).length;
      add(paid?'Extend your locker by a week · $5':'Rent a locker for a week · $5',money>=5,'You need $5',()=>{F.lockerUntil=Math.max(s.t,F.lockerUntil||0)+10080;sim.eff({money:-5,note:'Locker 212. Paid until '+sim.when(F.lockerUntil)+'.'});});
      add('Open your locker · '+n+(n===1?' item':' items')+' inside',paid,F.lockerUntil?'Your rental has lapsed. Your things are still inside; pay to reopen it':'You have no locker',()=>sim.out.push({type:'locker'}));
      break;}
  }
}
