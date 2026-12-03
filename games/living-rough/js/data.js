/** All game content and tuning. Edit this file to change text, prices, hours and balance. */
export const VERSION='0.8.1';
export const SAVE_VERSION=3;

export const TUNING={
  drain:{hunger:4,thirst:6,energy:3,hygiene:1.5}, // per in-game hour at Realistic
  diff:{story:{drain:.65,gen:1.3,theft:.5,police:.6},realistic:{drain:1,gen:1,theft:1,police:1},hard:{drain:1.25,gen:.8,theft:1.5,police:1.4}},
  savings1:400,savings2:900,rent:40,shiftPay:55,busFare:2,benefit:45
};
export const SEASONS=['Autumn','Winter','Spring','Summer'];
export const WEEKDAYS=['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'];
export const WEATHER={clear:'Clear',overcast:'Overcast',rain:'Rain',heavyrain:'Heavy rain',wind:'Windy',fog:'Fog',snow:'Snow'};

export const DISTRICTS={
  downtown:{name:'Downtown',ask:3.2,police:.6,safe:.4,ground:0x6c6d70,map:'#d3cdbd',tints:[0x8e9aa6,0x7c8894,0x9aa3a8,0x6f7b88]},
  oldtown:{name:'Old Town',ask:2,police:.25,safe:.5,ground:0x6b6259,map:'#dcc7ae',tints:[0x9a6a55,0x8a5a4a,0xa07860,0x7d5548,0x94705c]},
  services:{name:'Services Hub',ask:1.5,police:.2,safe:.55,ground:0x666a66,map:'#cfd4c4',tints:[0xa8a294,0x969c94,0xb0a898,0x8c9490]},
  residential:{name:'Residential',ask:.6,police:.5,safe:.6,ground:0x4f6a45,map:'#d6ddc0',tints:[0xc9c0ae,0xb8b4a6,0xa9b3b8,0xc4b49c,0x9fae9c]},
  industrial:{name:'Rail Yard',ask:.3,police:.1,safe:.45,ground:0x5a5550,map:'#cfc8bf',tints:[0x7a7770,0x6c6a66,0x80786c,0x70686a]},
  park:{name:'Riverside Park',ask:1,police:.15,safe:.6,ground:0x4a6b3f,map:'#bfd1a8',tints:[0x888888]},
  river:{name:'The River',ask:.5,police:.1,safe:.5,ground:0x2c3a40,map:'#9fb6bd',tints:[0x888888]}
};

const ALL=[1,1,1,1,1,1,1],WK=[1,1,1,1,1,0,0],MS=[1,1,1,1,1,1,0];
export const SERVICES={
  shelter:{short:'Shelter',name:'Harbor Light Shelter',district:'services',days:ALL,spans:[[18,24],[0,8]],hrs:'Every night, 6 PM – 8 AM. Bed queue at 6 PM.',blurb:'Sixty beds and more than sixty people. No carts, no pets, lights out at ten.',col:'#4f6f82'},
  library:{short:'Library',name:'Public Library',district:'services',days:MS,spans:[[9,19]],hrs:'Mon–Sat, 9 AM – 7 PM. Closed Sunday.',blurb:'Warm, quiet, and nobody asks why you are here. Water fountain by the stairs.',col:'#6a5a7a'},
  clinic:{short:'Clinic',name:'Free Clinic',district:'services',days:WK,spans:[[9,16]],hrs:'Mon–Fri, 9 AM – 4 PM.',blurb:'Numbered tickets, a long wait, and staff who do not rush you once it is your turn.',col:'#4f8272'},
  outreach:{short:'Outreach',name:'Outreach Office',district:'services',days:WK,spans:[[9,17]],hrs:'Mon–Fri, 9 AM – 5 PM.',blurb:'Two desks, a kettle, and a wall of leaflets. The way out starts here.',col:'#8a6a3f'},
  jobcenter:{short:'Job Center',name:'Job Center',district:'services',days:MS,spans:[[5.5,17]],hrs:'Mon–Sat, 5:30 AM – 5 PM. Day-labour van leaves at 6 AM sharp.',blurb:'A car park full of people before dawn, hoping to be picked.',col:'#5a6a4a'},
  soupkitchen:{short:'Soup kitchen',name:"St. Brendan's Kitchen",district:'oldtown',days:ALL,spans:[[11.5,13.5],[17,18.5]],hrs:'Daily, 11:30 AM – 1:30 PM and 5 – 6:30 PM.',blurb:'A serving line, long tables, and people who sit in the same seats every day.',col:'#8a4f3f'},
  church:{short:'Church',name:"St. Brendan's Church",district:'oldtown',days:ALL,spans:[[7,20]],hrs:'Daily, 7 AM – 8 PM. Community meal Sundays, 9 AM – noon.',blurb:'The doors are open. Nobody minds if you only came in to sit.',col:'#6f6456'},
  laundromat:{short:'Laundromat',name:'Suds Laundromat',district:'oldtown',days:ALL,spans:[[7,22]],hrs:'Daily, 7 AM – 10 PM.',blurb:'Warm air, the smell of detergent, a row of machines with blinking lights.',col:'#3f7a8a'},
  store:{short:'Corner Store',name:'Corner Store',district:'oldtown',days:ALL,spans:[[6,23]],hrs:'Daily, 6 AM – 11 PM.',blurb:'Narrow aisles and a clerk who watches the mirror in the corner.',col:'#8a7a3f'},
  pawn:{short:'Pawn & Loan',name:'Pawn & Loan',district:'oldtown',days:MS,spans:[[10,17]],hrs:'Mon–Sat, 10 AM – 5 PM.',blurb:'Guitars, drills, wedding rings. Everything here was somebody\'s last option.',col:'#7a3f5a'},
  diner:{short:'Diner',name:'24h Diner',district:'downtown',days:ALL,spans:[[0,24]],hrs:'Always open.',blurb:'One coffee buys an hour in a booth. The cook pretends not to notice the second hour.',col:'#9a5a3a'},
  busstation:{short:'Bus station',name:'Central Bus Station',district:'downtown',days:ALL,spans:[[0,24]],hrs:'Always open. Security does rounds at night.',blurb:'Plastic seats, a departure board, a restroom with a working tap.',col:'#4a5a7a'},
  depot:{short:'Recycling',name:'Recycling Depot',district:'industrial',days:MS,spans:[[8,15]],hrs:'Mon–Sat, 8 AM – 3 PM.',blurb:'A weighbridge, a chalkboard with today\'s rates, and a queue of carts.',col:'#5a7a4a'},
  // ---- added in 0.4 ----
  foodbank:{short:'Food Bank',name:'Eastside Food Bank',district:'services',zone:[8,9,3,6],days:[0,1,0,1,0,1,0],spans:[[10,14]],hrs:'Tue, Thu and Sat, 10 AM – 2 PM. One parcel a week; bring ID or a proof of address.',blurb:'Trestle tables, tins in rows, and a volunteer with a clipboard who apologises for the clipboard.',col:'#7a6a3a'},
  restroom:{short:'Restroom',name:'Public Restroom',district:'services',zone:[6,9,8,9],days:ALL,spans:[[7,21]],nostop:1,hrs:'Daily, 7 AM – 9 PM, when it is not locked.',blurb:'Steel basins, a hand dryer like a jet engine, and an opening-hours sign somebody has corrected in pen.',col:'#5a7a8a'},
  gym:{short:'Leisure Centre',name:'Westgate Leisure Centre',district:'downtown',zone:[12,13,3,6],days:ALL,spans:[[6,22]],hrs:'Daily, 6 AM – 10 PM. Day pass with a hot shower $8.',blurb:'Chlorine, squeaking trainers, and hot showers on the other side of an eight-dollar day pass.',col:'#3a6a9a'},
  community:{short:'Community Centre',name:'Mill Lane Community Centre',district:'services',zone:[8,9,6,9],days:MS,spans:[[9,17]],hrs:'Mon–Sat, 9 AM – 5 PM. Free tea, a card table, a noticeboard.',blurb:'A kettle that never cools, a card table, and a noticeboard three layers deep.',col:'#8a5a7a'},
  hospital:{short:'Hospital',name:'St. Anne\'s Hospital',district:'services',zone:[8,9,3,5],days:ALL,spans:[[0,24]],hrs:'A&E always open.',blurb:'Bright lights, long waits, and a triage nurse who has seen everything twice.',col:'#a03a3a'},
  police:{short:'Police',name:'Central Police Station',district:'downtown',zone:[10,12,7,9],days:ALL,spans:[[0,24]],hrs:'Front desk always open.',blurb:'A front desk behind glass, a ticket machine, and posters about bicycle theft.',col:'#2a3a5a'},
  post:{short:'Post Office',name:'Old Town Post Office',district:'oldtown',zone:[2,4,4,7],days:MS,spans:[[9,17]],hrs:'Mon–Sat, 9 AM – 5 PM. General delivery for people with no address.',blurb:'Queue ropes, a set of scales, and a "general delivery" window for people with no fixed address.',col:'#b03030'},
  bank:{short:'Bank',name:'Northgate Bank',district:'downtown',zone:[10,12,3,5],days:WK,spans:[[9,17]],hrs:'Mon–Fri, 9 AM – 5 PM. Accounts need ID and an address.',blurb:'Marble floor, quiet carpet, and a greeter whose job is to look at your shoes.',col:'#3a5a4a'},
  cityhall:{short:'City Hall',name:'City Hall',district:'downtown',zone:[12,14,6,8],days:WK,spans:[[9,19]],hrs:'Mon–Fri, 9 AM – 7 PM. Public comment Wednesdays, 5 – 7 PM.',blurb:'Stone steps, a security arch, and a records office that runs on its own time.',col:'#6a6a7a'},
  hostel:{short:'Hostel',name:'Harbour Backpackers',district:'oldtown',zone:[3,5,7,9],days:ALL,spans:[[0,24]],hrs:'Reception always open. Dorm beds $15 a night, ID required.',blurb:'Bunk dorms, a shelf of lost walking boots, and travellers who are only passing through.',col:'#4a8a6a'},
  motel:{short:'Motel',name:'Starlite Motel',district:'industrial',zone:[10,13,12,13],days:ALL,spans:[[0,24]],hrs:'Office always open. Rooms $38 a night.',blurb:'A buzzing sign, a car park, and rooms that rent by the night and do not ask questions.',col:'#c06a3a'},
  gas:{short:'Gas Station',name:'QuikFuel Gas Station',district:'residential',zone:[7,9,1,2],days:ALL,spans:[[0,24]],hrs:'Always open.',blurb:'Hot dogs turning on rollers, a coffee machine, and a restroom key on a plank of wood.',col:'#c8a030'},
  fridge:{short:'Community Fridge',name:'Community Fridge',district:'oldtown',zone:[1,3,6,9],days:ALL,spans:[[0,24]],nostop:1,hrs:'Always open. Take what you need, leave what you can.',blurb:'A fridge and a shelf in a lean-to, painted with sunflowers. Run by nobody in particular.',col:'#4a9a8a'},
  gurdwara:{short:'Gurdwara',name:'Gurdwara Sahib',district:'residential',zone:[3,5,1,2],days:ALL,spans:[[6,21]],hrs:'Daily, 6 AM – 9 PM. Langar (a free meal for anyone) 11 AM – 3 PM and 6 – 8 PM.',blurb:'Shoes off at the door, a head covering from the basket, and a free meal for anyone who comes.',col:'#d08a30'},
  rail:{short:'Rail Station',name:'Union Rail Station',district:'downtown',zone:[13,15,7,9],days:ALL,spans:[[5,24],[0,1]],hrs:'Daily, 5 AM – 1 AM.',blurb:'A high roof, a departures board, and a concourse that stays warm until the doors lock at one.',col:'#5a4a6a'},
  benefits:{short:'Benefits Office',name:'Benefits Office',district:'services',zone:[6,7,6,9],days:WK,spans:[[9,16]],hrs:'Mon–Fri, 9 AM – 4 PM.',blurb:'Numbered tickets, booths behind glass, and forms that ask for the same thing three ways.',col:'#6a7a4a'},
  warming:{short:'Warming Centre',name:'St. Brendan\'s Hall (Warming Centre)',district:'oldtown',zone:[0,2,4,7],days:ALL,spans:[[20,24],[0,8]],hrs:'8 PM – 8 AM, but only in winter or when it drops near freezing.',blurb:'Camp beds in rows, an urn of tea, and the radiators turned right up.',col:'#3a7aaa'},
  cinema:{short:'Cinema',name:'Regent Cinema',district:'downtown',zone:[13,15,3,6],days:ALL,spans:[[12,24]],hrs:'Daily, noon – midnight. Tickets $6.',blurb:'Red seats, a sticky carpet, and two hours where nobody can ask you to move.',col:'#8a2a4a'},
  museum:{short:'Museum',name:'City Museum',district:'downtown',zone:[10,11,7,9],days:[0,1,1,1,1,1,1],spans:[[10,17]],hrs:'Tue–Sun, 10 AM – 5 PM. Free entry.',blurb:'High ceilings, old maps of this city, and benches nobody is meant to sleep on.',col:'#7a6a5a'},
  storage:{short:'Self Storage',name:'Lock-Up Self Storage',district:'industrial',zone:[2,5,13,14],days:ALL,spans:[[7,20]],hrs:'Daily, 7 AM – 8 PM. Lockers $5 a week.',blurb:'Corridors of roller doors and a wall of small lockers. Somewhere for things to stay put.',col:'#5a5a3a'}
};

export const ITEMS={
  sandwich:{n:'Sandwich',type:'food',hunger:30,price:5,spoil:30},
  beans:{n:'Tin of beans',type:'food',hunger:26,price:4,val:1},
  bread:{n:'Bread roll',type:'food',hunger:14,price:2,spoil:60},
  apple:{n:'Apple',type:'food',hunger:9,health:2,price:1,spoil:96},
  scraps:{n:'Binned food',type:'food',hunger:18,risky:.22,spoil:18},
  water:{n:'Water bottle',type:'drink',thirst:40,price:2},
  emptybottle:{n:'Empty bottle',type:'misc',stack:6,desc:'Refill it at the library or the park fountain.'},
  can:{n:'Cans',type:'scrap',stack:40,desc:'Worth a little at the Recycling Depot.'},
  scrap:{n:'Scrap metal',type:'scrap',stack:8,desc:'Worth more than cans at the Recycling Depot.'},
  cardboard:{n:'Cardboard',type:'gear',sleep:3,desc:'Keeps the ground off you at night. Doubles as a sign when asking for change.'},
  sleepingbag:{n:'Sleeping bag',type:'gear',sleep:10,price:25,val:10,desc:'The difference between a bad night and a dangerous one.'},
  tarp:{n:'Tarp',type:'gear',price:10,val:4,desc:'Keeps the rain off wherever you sleep.'},
  blanket:{n:'Blanket',type:'gear',sleep:4,val:2,desc:'Extra warmth at night.'},
  coat:{n:'Winter coat',type:'wear',warm:7,val:8},
  hoodie:{n:'Hoodie',type:'wear',warm:4,val:3},
  hat:{n:'Wool hat',type:'wear',warm:2,val:1},
  socks:{n:'Dry socks',type:'wear',warm:1.5,price:4},
  hygienekit:{n:'Hygiene kit',type:'hygiene',stack:3,price:6},
  medicine:{n:'Medicine',type:'med',price:8,val:2},
  harmonica:{n:'Harmonica',type:'gear',price:15,val:6,desc:'Press G outdoors to busk.'},
  phone:{n:'Phone',type:'key',price:40,desc:'Needs a SIM from the Corner Store before anyone can ring you.'},
  backpack:{n:'Backpack',type:'gear',price:20},
  keepsake:{n:'Keepsake',type:'key',desc:'You are not going to lose this.'},
  id:{n:'State ID',type:'doc'},
  birthcert:{n:'Birth certificate',type:'doc'},
  idform:{n:'ID application (blank)',type:'doc'},
  idform_done:{n:'ID application (completed)',type:'doc'},
  rx:{n:"Marguerite's prescription",type:'doc'},
  rayform:{n:'Benefit claim form',type:'doc'},
  raypapers:{n:"Ray's discharge papers",type:'doc'},
  raycopies:{n:'Photocopies',type:'doc'}
};


export const TUT=[
  'Find water. The Public Library has a fountain; so does Riverside Park.',
  "Get a meal. St. Brendan's Kitchen in Old Town serves 11:30 AM – 1:30 PM.",
  'Talk to Tasha at the Outreach Office (Mon–Fri, 9 AM – 5 PM).',
  'Find somewhere to sleep before dark. The shelter bed queue forms at 6 PM.'
];

export const WAY=[
  {title:'No Papers',hint:'Replace your ID. Tasha at the Outreach Office knows the order things go in.',line:'Everything asks for ID. Getting ID asks for everything else.'},
  {title:'A Name on a Card',hint:'Register a mailing address at the Outreach Office.',line:'It is a rectangle of plastic. I keep checking it is still in my pocket.'},
  {title:'An Address',hint:'Get a phone (Pawn & Loan) and a SIM (Corner Store).',line:'Care of the outreach office. Not home. But somewhere a letter can find me.'},
  {title:'A Number',hint:'Request a caseworker at the Outreach Office, and keep the appointment.',line:'Somebody can ring me now. Strange, how much that is.'},
  {title:'Someone in Your Corner',hint:'Apply for steady work at the Job Center. Turn up clean, and on time.',line:'She wrote my name at the top of a file. It is a thin file. It exists.'},
  {title:'Payday',hint:'Save $400, then review it with your caseworker at the Outreach Office.',line:'A payslip with deductions on it. I never thought I would be glad of deductions.'},
  {title:'On the List',hint:'Wait for a transitional room. Keep working. Keep the savings.',line:'A list is not a room. But I am on it, and yesterday I was not.'},
  {title:'A Door That Locks',hint:'Pay $40 rent each Monday. Save $900 and keep a clean week, then sign a lease at the Outreach Office.',line:'I locked the door, then unlocked it, then locked it again. Just to hear it.'}
];

export const NPCS={
  marguerite:{name:'Marguerite',short:'an older woman with a first-aid tin',where:'At the encampment in Riverside Park.',hours:[0,24],camp:1,look:{skin:0x6b4a3a,top:0x7a3f52,legs:0x3a3a44,hair:'bun',hairCol:0xc8c8c0,extra:'scarf',extraCol:0x8a8f6a,height:.92,build:1.06,coat:true},
    thanks:'"You eat first, next time. But thank you."',
    epiGood:'Marguerite took the flat with the lift. She runs a first-aid hour in the lobby on Thursdays, and has opinions about your posture.',
    epiOk:'Marguerite is still at the camp, patching people up. Her knees are worse each winter.'},
  ray:{name:'Big Ray',short:'a broad man keeping an eye on the bridge',where:'Under the middle bridge, most hours.',hours:[0,24],camp:1,look:{skin:0xc49a7a,top:0x4a5540,legs:0x33362e,hair:'bald',extra:'cap',extraCol:0x2f3a2a,height:1.1,build:1.28,coat:true},
    thanks:'"Decent of you." He splits it three ways without being asked.',
    epiGood:'Big Ray gets his pension on the first of the month. He still sleeps under the bridge most nights, by choice now, and keeps a spare bag for whoever turns up.',
    epiOk:'Big Ray is still under the bridge, still waiting on a letter.'},
  dev:{name:'Dev',short:'a teenager fiddling with a cracked phone',where:'Outside the bus station, 8 AM – 10 PM.',hours:[8,22],look:{skin:0x9a6a48,top:0xc8b040,legs:0x2a3040,hair:'short',hairCol:0x1c1612,height:.97,build:.88},
    thanks:'"Legend. I owe you one. I am keeping count."',
    epiGood:'Dev has a payslip, a shared room, and a second-hand laptop he is far too proud of. He texts you photos of his lunch.',
    epiOk:'Dev is still around the bus station, still hustling, a little thinner.'},
  lucia:{name:'Lucía',short:'a woman beside a packed car',where:"By her car near St. Brendan's, evenings and early mornings.",hours:[16,10],look:{skin:0xb98a66,top:0x3f6a7a,legs:0x2e2e38,hair:'long',hairCol:0x2a1c14,height:.95,build:.95},
    thanks:'"Ana, say thank you." A small voice from the back seat does.',
    epiGood:'Lucía and Ana got a two-room flat near the school. Ana\'s drawing of you is on their fridge.',
    epiOk:'Lucía\'s car is still parked near the church. Ana is still in school. That much held.'},
  owen:{name:'Owen',short:'the librarian',where:'At the Public Library desk.',inside:'library',
    thanks:'"I cannot take that. Policy. …Thank you, though."',
    epiGood:'Owen kept his job. The "length of stay" policy was quietly shelved after a letter-writing campaign he swears he had nothing to do with.',
    epiOk:'Owen still works the library desk, reading new policies slowly.'},
  tasha:{name:'Tasha',short:'the outreach worker',where:'At the Outreach Office, weekdays.',inside:'outreach',
    thanks:'"Keep it. I have a desk drawer full of biscuits and a salary."',
    epiGood:'Tasha stayed. The funding came through for one more year, and she framed nothing and celebrated nothing and came in on Monday.',
    epiOk:'Tasha is still at the outreach office, for now.'}
};

/* Dialogue graph. entry: first [node, condition] whose condition holds. Options: t=text, go=next node, e=effects, c=condition.
   Conditions: q:[npc,step] qmin flag nflag has nhas food rel:[npc,min] w:hours-since-last-quest-step camp
   Effects: st money give take takeFood flag rel q camp reveal note act end */
export const DIALOGUE={
  marguerite:{entry:[['m6',{q:['marguerite',6]}],['m5',{q:['marguerite',5],w:40}],['m5w',{q:['marguerite',5]}],['m4',{q:['marguerite',4],w:20}],['m4w',{q:['marguerite',4]}],['m3',{q:['marguerite',3]}],['m2',{q:['marguerite',2],w:18}],['m2w',{q:['marguerite',2]}],['m1',{q:['marguerite',1]}],['m0',null]],
    nodes:{
      m0:{t:'"Hold still. That hand is cut. When did that happen? …There. I nursed for thirty-one years, I cannot walk past it. I\'m Marguerite."',o:[{t:'Thank you. Can I do anything for you?',go:'m0b',e:{q:['marguerite',1],rel:['marguerite',4]}},{t:'Thanks.',e:{rel:['marguerite',1]}}]},
      m0b:{t:'"Clean water. The fountain by the bandstand is a long walk on these knees. Bring me a bottle and I will tell you where it is safe to sleep."',o:[]},
      m1:{t:'"Did you manage that water?"',o:[{t:'Here. It\'s full.',c:{has:'water'},go:'m1b',e:{take:'water',q:['marguerite',2],rel:['marguerite',10],reveal:'underpass'}},{t:'Not yet.'}]},
      m1b:{t:'"Bless you. Right. Beside each bridge, north bank, there is a dry slab. Downtown benches look fine and are not: they move you on by one in the morning."',o:[]},
      m2w:{t:'"My knees say rain. They are right more often than the radio{n}."',o:[]},
      m2:{t:'"My prescription has sat at the clinic since Tuesday. It is six blocks. I would go myself, only… well. Would you collect it? It is under Oyelaran."',o:[{t:'I\'ll pick it up.',e:{q:['marguerite',3],rel:['marguerite',3]}},{t:'I can\'t today.'}]},
      m3:{t:'"Any luck at the clinic{n}?"',o:[{t:'Here it is.',c:{has:'rx'},go:'m3b',e:{take:'rx',q:['marguerite',4],rel:['marguerite',10],give:'medicine'}},{t:'Not yet. Mon–Fri, nine to four, right?',go:'m3c'}]},
      m3b:{t:'"You are a good sort. Take these, I had spares. For when you run a fever, not before. Do not argue with a nurse."',o:[]},
      m3c:{t:'"Nine to four. And the pharmacist with the glasses is the quick one."',o:[]},
      m4w:{t:'"The tablets help. Do not tell anyone I said so{n}."',o:[]},
      m4:{t:'"They want me in about the knees. A referral. I told people to take referrals my whole working life."',o:[{t:'I\'ll walk over with you. No fuss.',c:{rel:['marguerite',30]},e:{act:{min:120,label:'Walking Marguerite to the clinic',eff:{q:['marguerite',5],rel:['marguerite',12],st:{morale:5}}}}},{t:'You should go.',go:'m4b'},{t:'It\'s your call.',go:'m4c',e:{rel:['marguerite',3]}}]},
      m4b:{t:'"I know I should. Knowing was never the hard part."',o:[]},
      m4c:{t:'"It is. Thank you for saying so. Ask me again when I have slept on it."',o:[]},
      m5w:{t:'"They took pictures of both knees. Now we wait. I am told I am bad at it."',o:[]},
      m5:{t:'"Injections, and a place on the list for a flat with a lift. I said yes. Sit down. I am going to show you how to dress a wound properly. Someone here should know."',o:[{t:'Show me.',e:{flag:'firstaid',q:['marguerite',6],camp:15,rel:['marguerite',10],note:'Marguerite taught you first aid. You recover health faster now.'}}]},
      m6:{t:'"Keep your feet dry{n}. Everything else follows from the feet."',o:[]}
    }},
  ray:{entry:[['r6s',{q:['ray',6],camp:60,qmin:['marguerite',6]}],['r6',{q:['ray',6]}],['r5',{q:['ray',5],w:72}],['r5w',{q:['ray',5]}],['r4',{q:['ray',4],w:60}],['r4w',{q:['ray',4]}],['r3',{q:['ray',3]}],['r2',{q:['ray',2]}],['r1',{q:['ray',1],w:12}],['r1w',{q:['ray',1]}],['r0',null]],
    nodes:{
      r0:{t:'"This is my bridge. Not mine-mine. But somebody has to keep it straight or the city has its excuse. You new?"',o:[{t:'First week.',go:'r0b'},{t:'Just passing.'}]},
      r0b:{t:'"Rules. Pack out your rubbish. No fires near the supports. You do not touch another person\'s kit. Keep to that and there is a dry spot here for you."',o:[{t:'I can keep to that.',e:{q:['ray',1],rel:['ray',6],reveal:'bridge',flag:'rayspot',note:'Ray has given you a spot under the middle bridge, and you can use a pitch at the camp.'}},{t:'I\'ll think about it.'}]},
      r1w:{t:'"Quiet night. I like a quiet night{n}."',o:[]},
      r1:{t:'"You read forms? I am owed a service pension top-up. Eleven years owed. Outreach has the claim form. Tasha knows which. Fetch me one?"',o:[{t:'I\'ll get it.',e:{q:['ray',2],rel:['ray',3]}},{t:'Not right now.'}]},
      r2:{t:'"Tasha give you that form?"',o:[{t:'Here.',c:{has:'rayform'},go:'r2b',e:{take:'rayform',give:'raypapers',q:['ray',3]}},{t:'Not yet.'}]},
      r2b:{t:'"Good. Now they want my discharge papers copied. These are the only ones I have got. The library does copies. Bring back both."',o:[]},
      r3:{t:'"Those are the only papers I have{n}. You have still got them?"',o:[{t:'Originals and two copies.',c:{has:'raycopies'},go:'r3b',e:{take:['raycopies','raypapers'],q:['ray',4],rel:['ray',10]}},{t:'Safe. Copies soon.'}]},
      r3b:{t:'"Both. Right. I will post it today. Now we wait, which is the part I am good at."',o:[]},
      r4w:{t:'"Nothing in the post. Nothing is not a no."',o:[]},
      r4:{t:'"Denied. \'Insufficient evidence of address.\' Six years under the same bridge. How is that for an address."',o:[{t:'We appeal. I\'ll come with you.',c:{rel:['ray',20]},e:{act:{min:180,label:'At the appeals desk with Ray',eff:{q:['ray',5],rel:['ray',12],note:'Three hours in plastic chairs. The appeal is lodged, with the outreach office as his address.'}}}},{t:'I\'m sorry, Ray.',go:'r4b'}]},
      r4b:{t:'"Yeah." He looks at the river for a while.',o:[]},
      r5w:{t:'"Appeal is in. I walk past the outreach office twice a day to see if there is a letter. Do not tell Tasha."',o:[]},
      r5:{t:'"Approved. Back-dated. I read it four times. …Take this. Spare bag, army issue, good to minus ten. And your name is good here. I have said so."',o:[{t:'Thank you, Ray.',e:{give:'sleepingbag',camp:20,q:['ray',6],rel:['ray',10]}}]},
      r6:{t:'"First of the month, regular as rain{n}. Still does not feel real."',o:[]},
      r6s:{t:'"People listen to you here now. If you ever wanted to stop looking for the door out, and help me run this place properly… it would be a life."',o:[{t:'I\'ll stay. (Ends the game)',e:{end:'community'}},{t:'Not yet. Ask me again.'}]}
    }},
  dev:{entry:[['d5',{q:['dev',5]}],['d4',{q:['dev',4]}],['d3',{q:['dev',3]}],['d10',{q:['dev',10],w:30}],['d10w',{q:['dev',10]}],['d2',{q:['dev',2]}],['d1',{q:['dev',1],w:10}],['d1w',{q:['dev',1]}],['d0',null]],
    nodes:{
      d0:{t:'"Hey. You got a phone? No? I fix them, unlock them, whatever. I\'m Dev. …You would not have anything to eat, would you. Skipped a couple."',o:[{t:'Here, take this.',c:{food:1},go:'d0b',e:{takeFood:1,q:['dev',1],rel:['dev',10]}},{t:'Sorry. Nothing on me.'}]},
      d0b:{t:'"Legend. I will remember that. I remember everything, it is a problem."',o:[]},
      d1w:{t:'"Battery is at four percent and I am living dangerously{n}."',o:[]},
      d1:{t:'"Got a job lined up. Warehouse, cash weekly. The guy just needs forty dollars for \'registration\' before I start. That is normal, right?"',o:[{t:'That sounds off. Let me look them up first.',e:{q:['dev',2],rel:['dev',3],note:'The library computers can look up Dev\'s employer.'}},{t:'Go for it.',e:{q:['dev',10],rel:['dev',-3]}},{t:'Not my business.'}]},
      d2:{t:'"So? Are they legit?"',o:[{t:'No company on record. Three warnings online. It\'s a scam, Dev.',c:{flag:'dev_checked'},go:'d2b',e:{q:['dev',3],rel:['dev',8]}},{t:'Haven\'t checked yet.'}]},
      d2b:{t:'"…Yeah. Yeah, I sort of knew. Forty is everything I have got. Had. Have. Okay."',o:[]},
      d10w:{t:'"Start Monday. Paid the fee and everything. Why are you looking at me like that."',o:[]},
      d10:{t:'"He is gone. Number is dead. Forty dollars. Do not say it."',o:[{t:'I won\'t. Come do day labour with me. Six a.m., Job Center.',e:{q:['dev',4],rel:['dev',6],flag:'dev_invited'}}]},
      d3:{t:'"So what do people do, then? For real money?"',o:[{t:'Day labour. Six a.m. at the Job Center. I\'ll be there.',e:{q:['dev',4],flag:'dev_invited',rel:['dev',3]}},{t:'I\'m still working that out.'}]},
      d4:{t:'"Six a.m. That is a fake time. I am setting four alarms."',o:[{t:'How did it go?',c:{flag:'dev_laboured'},go:'d4b',e:{q:['dev',5],rel:['dev',10],give:'phone'}},{t:'See you there.'}]},
      d4b:{t:'"They asked me back. Three days a week, a real payslip. Here. Had this in the bag, works fine, I checked. Now you have a phone."',o:[]},
      d5:{t:'"Cannot talk long, shift tomorrow. Listen to me. \'Shift tomorrow.\'"',o:[]}
    }},
  lucia:{entry:[['l3',{q:['lucia',3]}],['l2',{q:['lucia',2],w:4}],['l2w',{q:['lucia',2]}],['l1',{q:['lucia',1],w:10}],['l1w',{q:['lucia',1]}],['l0',null]],
    nodes:{
      l0:{t:'"Sorry. Do you know if the school on Mill takes late registrations? Ana has missed two weeks. I\'m Lucía. That is our car. It is also the house."',o:[{t:'I don\'t. But the outreach office might.',e:{q:['lucia',1],rel:['lucia',5]}},{t:'Sorry, no.'}]},
      l1w:{t:'"Outreach gave me a form and a name. That is more than I had{n}."',o:[]},
      l1:{t:'"Registration is at nine and I cannot leave the car. They tow from here. Could you sit with it for an hour? I have nothing to pay you with."',o:[{t:'Go. I\'ll watch it.',e:{act:{min:60,label:'Watching Lucía\'s car',eff:{q:['lucia',2],rel:['lucia',12],st:{morale:4}}}}},{t:'I can\'t today.'}]},
      l2w:{t:'"We are waiting to hear. Ana has packed her bag three times."',o:[]},
      l2:{t:'"She is in. She starts Monday. Ana drew you. Look: that is you, and that is the car. Take the blanket, we have two."',o:[{t:'Tell her it\'s a good likeness.',e:{give:'blanket',q:['lucia',3],rel:['lucia',8],st:{morale:8}}}]},
      l3:{t:'"Ana says hello{n}. She also says you should get a hat."',o:[]}
    }},
  owen:{entry:[['o2',{q:['owen',2]}],['o1',{q:['owen',1],rel:['owen',15]}],['o1w',{q:['owen',1]}],['o0',null]],
    nodes:{
      o0:{t:'"We do not mind people sitting. Whatever the new sign says. I\'m Owen. If you need the computers, tell me it is for a job search. It is, isn\'t it?"',o:[{t:'It is now.',e:{q:['owen',1],rel:['owen',5]}}]},
      o1w:{t:'"There is a new policy coming about \'length of stay\'. I am choosing to read it slowly."',o:[]},
      o1:{t:'"Fill this in. Library card. You do not need an address, I have put the branch. Printing is free with it. Do not tell the regional office."',o:[{t:'Thank you, Owen.',e:{flag:'libcard',q:['owen',2],rel:['owen',5],note:'You have a library card. Printing is free.'}}]},
      o2:{t:'"Long books are on the back wall, if the day is long{n}."',o:[]}
    }},
  tasha:{entry:[['t1',{q:['tasha',1]}],['t0',null]],
    nodes:{
      t0:{t:'"Hi. Sit, if you want. I\'m Tasha. I cannot fix it today, I will say that up front. But there is an order things go in, and I know the order. ID first. Everything hangs off ID."',o:[{t:'Where do I start?',e:{flag:'met_tasha',q:['tasha',1],rel:['tasha',5],note:'The Way Out is in your journal (J). Each step is done at a service counter.'}}]},
      t1:{t:'"Where you are{n}: {way}"',o:[]}
    }}
};

export const VIGNETTES=[
  'Marguerite tells the one about the registrar who fainted in theatre, and how she finished the stitches herself. She tells it well. She has told it before, and nobody minds.',
  'A man called Petey explains, at length, which bakery bins are worth it. Tuesday is the answer. It is always Tuesday.',
  'Ray does not say much. Late on, he says the hardest thing about the army was the quiet afterwards. Then he pokes the fire, and that is the end of that.',
  'Someone has a radio. The council is voting on a camping ban again. Someone else turns it to music.',
  'A woman your age passes round a photo of her kid in a school play. Everybody says the right things. She puts it back in the same pocket, carefully.'
];

export const ENDINGS={
  housed:{title:'Housed',text:'The key is ordinary. Brass, a little loose in the lock. You stand inside with the door shut behind you for a long time, listening to nobody telling you to move along.'},
  left:{title:'Left the City',text:'The bus pulls out at the hour printed on the ticket. The city gets smaller, the way cities do. Whatever comes next starts somewhere that does not know you yet.'},
  community:{title:'Stayed with the Community',text:'You stop counting days until you leave, and start counting what needs fixing before winter. It is not housing. It is, most nights, a home, and it is better run than it was.'},
  bittersweet:{title:'Taken In',text:'The third time on the ward, a discharge planner finds you a bed in supported housing two counties over. A warm room, a door, a nurse on call. Nobody there knows your name yet. Everyone who does is here.'},
  died:{title:'The Street Took You',text:'The city went on the next morning as though nothing had happened. That is the part that ought to bother people. One practical thing: cold and thirst do the damage long before hunger does.'}
};

export const HELP=[
  ['Places','New Game lets you pick where: a river city, a fishing port, a desert highway town, a ski town, a farm market town or a freeway suburb. Each has its own weather, places, opening days, transport and people. In the desert the danger is heat: drink before you are thirsty and find shade or the cooling centre.'],
  ['Items','Tab opens your pockets. Food, drink, medicine and wash things are used from there; clothes and bags work just by being carried. Some things can be used again after a while. Collectibles you find are kept in the journal and can be sold at Pawn & Loan.'],
  ['Moving','W A S D to walk. Hold Shift for a brisk walk (costs energy). X toggles a slow, careful walk. Mouse to look (click the view to capture the mouse, or hold the button and drag). Arrow keys also turn the camera. Mouse wheel zooms. C switches first and third person.'],
  ['Doing things','E interacts with whatever the prompt names: doors, bins, benches, people. G opens "what can I do here": ask for change, busk, rest, or sleep where you stand. H suggests your most urgent need.'],
  ['Screens','Tab or I: inventory. J: journal. M: city map. B: bus timetable. Esc or P opens your phone: tap an app for the map, buses, journal, pockets, weather, calendar, clock, save, load, settings or help. The bar at the bottom of the phone goes back, like a home button.'],
  ['Phone calls','With a phone and a SIM card (Corner Store, $5) the Phone app lets you ring people you have met and places you have found. Places tell you their hours and what you could do there right now; some things can be settled by phone: booking a caseworker, checking a benefits claim, applying for a job. Each call takes about four minutes. Marguerite and Ray have no phones.'],
  ['Seeing it happen','Whatever you do, your character does it where it happens: sits on a real chair, lies on a real bed, queues with the others, eats, washes, reads, works. Hold Space to speed an action up; Esc stops most of them. Three actions are small games: sorting the delivery at the food bank, cards at the community centre, and washing up at the gurdwara.'],
  ['Staying alive','Thirst falls fastest, then hunger. Cold and wet clothes drain energy and make you ill. Indoors is always warm: the library, the church, a coffee at the diner. Sleeping rough gives partial rest; safer, drier spots give more.'],
  ['Getting by','Ask for change where people walk (Downtown pays best and is policed hardest). Collect cans from bins and cash them at the Recycling Depot. Day labour leaves the Job Center at 6 AM. The pawn shop buys and sells.'],
  ['Getting out','Tasha at the Outreach Office starts the Way Out: ID, address, phone, caseworker, steady work, savings, a transitional room, your own lease. Appointments are at set times. Miss one and you wait.'],
  ['Buses','Three numbered lines run between named terminals: Line 1 and Line 2 cross town east to west, Line 3 runs north to south over the river, and they share stops where you can change. Press B for the full timetable: every stop on every line, with the next departure times. At a blue shelter, press E to see what is due and wait for it. Fare $2, or risk riding without paying. On board the camera follows the bus; E pulls the cord for the next stop, click or Space skips ahead, and everyone gets off at the end of the line. From 10 PM you can pay to ride until morning. Turn buses off in Settings if you prefer to walk.'],
  ['More places','Twenty more kinds of place are on the map: food bank, public restroom, leisure centre, community centre, hospital, police station, post office, bank, city hall, hostel, motel, gas station, community fridge, gurdwara, rail station, benefits office, warming centre, cinema, museum and self storage. A bank account keeps money safe from theft and counts towards your savings. A storage locker keeps belongings safe. A benefits claim pays weekly once approved. The warming centre only opens on winter nights or when it drops near freezing.'],
  ['Buildings','Every building has a front door and an inside. Services, shops, cafés, offices, apartment blocks and warehouses keep their own hours. Indoors is warm and dry. Lobbies and working warehouses have staff who will move you on after a while. Disused buildings and empty houses are unheated and unofficial: you can sleep and search there, but the police sometimes come. Private houses you can only knock at. Most people will not answer; a few will.'],
  ['Maps','M opens your map, which fills in as you find places. From there, or from the pause menu, open the whole city map: every service with its hours, the landmarks, street names and bus routes. Drag to move, scroll to zoom, hover over a building for its name and hours, click a list entry to jump to it.'],
  ['People','Talk to the people you meet, and share food when you can. Trust opens up safer sleeping spots, favours and help. The fire at the encampment burns from 5 PM.']
];

/* ---- Shops (generic buildings). p=price, e=effects, min=activity minutes, c=conditions:
   after/before: hour window; cust: bought something here today; hyg: minimum hygiene; once: once per day; chance: success odds */
export const SHOPS={
  cafe:{n:'Café',hours:[7,19],seat:1,wash:'cust',items:[
    {t:'Coffee',p:3,e:{st:{warmth:8,thirst:10,energy:4,morale:3}},min:20},
    {t:'Pastry',p:3,e:{st:{hunger:18,morale:2}}},
    {t:'Ask for a glass of tap water',c:{hyg:35,once:1},e:{st:{thirst:20}},no:'The barista says the tap water is for customers.'}]},
  bakery:{n:'Bakery',hours:[6,18],items:[
    {t:'Bread roll',p:2,e:{give:'bread'}},
    {t:'Bag of day-old bread',p:1,c:{after:15},e:{give:['bread','bread']}},
    {t:'Ask if anything is going spare',c:{after:17,once:1,chance:.55},e:{give:'bread',st:{morale:4},note:'She wraps two rolls in paper and does not make a thing of it.'},no:'"Not today, sorry. It all went."'}]},
  thrift:{n:'Thrift Shop',hours:[10,18],items:[
    {t:'Hoodie',p:4,e:{give:'hoodie'}},{t:'Wool hat',p:2,e:{give:'hat'}},{t:'Winter coat',p:12,e:{give:'coat'}},
    {t:'Dry socks',p:2,e:{give:'socks'}},{t:'Blanket',p:3,e:{give:'blanket'}},{t:'Backpack',p:8,e:{give:'backpack'}}]},
  hardware:{n:'Hardware',hours:[8,18],items:[
    {t:'Tarp',p:8,e:{give:'tarp'}},{t:'Ask for a flattened box',c:{once:1},e:{give:'cardboard'}}]},
  pharmacy:{n:'Pharmacy',hours:[8,21],items:[
    {t:'Medicine',p:7,e:{give:'medicine'}},{t:'Hygiene kit',p:5,e:{give:'hygienekit'}},{t:'Dry socks',p:4,e:{give:'socks'}}]},
  barber:{n:'Barbers',hours:[9,18],seat:1,items:[
    {t:'Haircut and a shave (30 min)',p:8,min:30,e:{st:{hygiene:20,morale:9}}}]},
  bar:{n:'Bar',hours:[16,26],seat:1,wash:'hyg',items:[
    {t:'Glass of water',c:{hyg:30,once:1},e:{st:{thirst:20}},no:'The bartender shakes his head before you reach the bar.'},
    {t:'Ask about kitchen leftovers',c:{after:23,once:1,chance:.5},e:{st:{hunger:30,morale:5},note:'A plate of cold chips and half a burger, slid across the bar.'},no:'"Chef binned it already. Sorry, mate."'}]},
  books:{n:'Books',hours:[10,19],seat:1,items:[
    {t:'Browse for half an hour',c:{once:1},min:30,e:{st:{morale:5}}}]},
  takeaway:{n:'Takeaway',hours:[11,23],items:[
    {t:'Portion of hot chips',p:4,e:{st:{hunger:25,warmth:6,morale:2}}},
    {t:'Ask for anything left over',c:{after:22,once:1,chance:.5},e:{st:{hunger:25,warmth:4,morale:4},note:'"Go on." A box of whatever did not sell.'},no:'"Nothing left tonight."'}]},
  grocer:{n:'Grocer',hours:[7,21],items:[
    {t:'Apple',p:1,e:{give:'apple'}},{t:'Tin of beans',p:3,e:{give:'beans'}},{t:'Water bottle',p:2,e:{give:'water'}},{t:'Bread roll',p:2,e:{give:'bread'}}]}
};

/** Notes found in abandoned buildings and empty houses. */
export const NOTES=[
  '"Mum: gone to Kerry\'s. Key under the pot. Do NOT let the cat out." Dated four years ago.',
  'A shopping list: milk, nappies, ask Dave about Friday, ring the council AGAIN.',
  'A school certificate for "Excellent Attendance", Year 4, in a cracked frame.',
  'A rent book, every week stamped PAID, until it simply stops.',
  'A letter that starts "I know you\'re angry" and does not get much further.',
  'A child\'s height marks pencilled up a door frame. The last one says "Jo, 9".',
  'A union card, a pay slip, and a photo of eleven people in overalls, squinting.',
  'A note in marker on the wall: "Safe here. No dogs. Leave it how you found it."',
  'A birthday card: "To Grandad. You\'re the best at everything except cards."',
  'A clinic appointment card. The appointment was in March. Nobody came back for it.',
  'A takeaway menu with "THE GOOD ONE" circled twice.',
  'A list in careful handwriting: "Things to take when we go." Nothing is crossed off.'
];

/** Short lines from staff and residents in generic buildings. */
export const BARKS={
  guard:['"Can I help you? …Then I will have to ask you to move on."','"Lobby is for visitors."','"You waiting for someone?"'],
  clerk:['"Let me know if you need anything."','"We close at the top of the hour."','"Take your time."'],
  worker:['"You are not meant to be in here."','"Mind the forklift, yeah?"','"Office is round the front, if you are looking for work."'],
  resident:['A neighbour nods at you on the stairs. Then looks again.','Somewhere upstairs, a television laughs at something.','A door opens a crack, then closes.'],
  host:['"Sit, sit. Milk? Sugar? I never know with people."','"My son lives in another city. You remind me of him, a bit."']
};

/** Panels in the museum's local history room. */
export const HISTORY=[
  'History room: the river was the city\'s edge until 1891. Everything south of it was marsh, then rail yard.',
  'History room: a photograph of the 1932 soup line outside St. Brendan\'s. The queue turns the same corner it turns now.',
  'History room: the Clock Tower ran eleven minutes fast for forty years. Nobody was late for anything.',
  'History room: a map of streetcar lines, pulled up in 1954. The bus routes still follow them.',
  'History room: the bottling plant employed two thousand people. A scale model of it sits where the plant\'s car park is on the map.',
  'History room: a ledger from the old workhouse. Names, ages, and a column headed "Reason", mostly left blank.'
];
