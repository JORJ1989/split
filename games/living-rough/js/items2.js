/** One hundred more things to buy, find, collect and use. Also where each is sold (shop) and where it turns up (f: b = bins, d = dumpsters, s = left-behind stashes and lost property).
 * Fields: hunger/thirst/health/morale/warmth/energy/hygiene are applied on use. re = reusable, with that many hours between uses. warm = clothing warmth.
 * rain = how much rain still gets through (lower is drier). sun = how much heat still gets through. sleep = added sleep comfort. safe = added safety asleep. slots = extra pockets. busk = busking multiplier. */
import {ITEMS,SHOPS} from './data.js';
const f=(n,hunger,price,shop,o)=>Object.assign({n,type:'food',hunger,price,shop},o),d=(n,thirst,price,shop,o)=>Object.assign({n,type:'drink',thirst,price,shop},o);
const w=(n,warm,price,shop,o)=>Object.assign({n,type:'wear',warm,price,shop,val:Math.max(1,Math.round(price/3))},o),g=(n,price,shop,o)=>Object.assign({n,type:'gear',price,shop},o);
const m=(n,type,price,shop,o)=>Object.assign({n,type,price,shop},o),c=(n,val,desc,fd='s')=>({n,type:'collect',val,desc,f:fd});
export const NEW_ITEMS={
  // food
  banana:f('Banana',10,1,'grocer',{health:1,spoil:72,f:'b'}),orange:f('Orange',9,1,'grocer',{health:2,thirst:6,spoil:120}),carrots:f('Bag of carrots',12,2,'grocer',{health:3,spoil:160}),
  granola:f('Granola bar',14,2,'store',{f:'b'}),crisps:f('Bag of crisps',10,1.5,'store',{thirst:-4,f:'b'}),chocolate:f('Chocolate bar',12,2,'store',{morale:4,f:'b'}),
  noodles:f('Instant noodles',24,2,'store',{warmth:6}),soup:f('Tin of soup',22,3,'grocer',{warmth:5,thirst:8,f:'d'}),tuna:f('Tin of tuna',20,3,'grocer',{health:2,f:'d'}),
  peanutbutter:f('Jar of peanut butter',34,5,'grocer',{}),crackers:f('Crackers',12,2,'grocer',{f:'d'}),cheese:f('Cheese',16,3,'grocer',{spoil:90}),eggs:f('Boiled eggs',18,3,'cafe',{health:2,spoil:36}),
  yoghurt:f('Yoghurt',10,2,'grocer',{health:1,spoil:30}),ricepot:f('Rice pot',26,4,'takeaway',{warmth:6,spoil:20}),pie:f('Hot pie',32,5,'bakery',{warmth:10,morale:3,spoil:16}),
  burger:f('Burger',36,6,'takeaway',{warmth:6,morale:3,spoil:12}),pizza:f('Pizza slice',24,3,'takeaway',{warmth:4,spoil:14,f:'d'}),donut:f('Doughnut',12,1.5,'bakery',{morale:4,spoil:40,f:'b'}),
  trailmix:f('Trail mix',18,4,'grocer',{energy:4}),jerky:f('Jerky',16,4,'store',{thirst:-5}),cereal:f('Box of cereal',28,4,'grocer',{f:'d'}),biscuits:f('Packet of biscuits',16,2,'grocer',{morale:2,f:'d'}),sweets:f('Bag of sweets',6,1,'store',{morale:3,f:'b'}),
  // drinks
  juice:d('Juice box',22,1.5,'store',{health:1,f:'b'}),milk:d('Carton of milk',24,2,'grocer',{hunger:8,spoil:48}),soda:d('Can of soda',20,1.5,'store',{morale:2,energy:3,f:'b'}),energydrink:d('Energy drink',16,3,'store',{energy:18,health:-2}),
  sportsdrink:d('Sports drink',34,2.5,'store',{energy:4}),icedtea:d('Bottle of iced tea',26,2,'cafe',{morale:1}),hotchoc:d('Hot chocolate',14,3,'cafe',{warmth:12,morale:5,hunger:5}),teaflask:d('Flask of tea',30,4,'cafe',{warmth:14,morale:3}),electrolyte:d('Electrolyte sachet',45,2,'pharmacy',{health:3}),
  // clothing
  gloves:w('Gloves',3,3,'thrift',{f:'s'}),scarf:w('Scarf',2.5,3,'thrift'),thermaltop:w('Thermal top',5,9,'thrift'),thermalleggings:w('Thermal leggings',4,8,'thrift'),raincoat:w('Waterproof jacket',2,14,'thrift',{rain:.45}),
  poncho:w('Rain poncho',.5,4,'hardware',{rain:.55,f:'d'}),boots:w('Sturdy boots',3,15,'thrift',{rain:.85}),trainers:w('Trainers',1,8,'thrift',{f:'s'}),sunhat:w('Sun hat',0,4,'thrift',{sun:.6}),
  sunglasses:w('Sunglasses',0,3,'store',{sun:.9}),fleece:w('Fleece',4.5,7,'thrift',{f:'s'}),jumper:w('Wool jumper',4,5,'thrift',{f:'s'}),hivis:w('Hi-vis vest',1,5,'hardware',{desc:'Foremen pick people who look ready. Day labour pays $10 more.'}),
  // gear
  umbrella:g('Umbrella',6,'store',{rain:.4,f:'d',desc:'Keeps most of the rain off while you walk.'}),torch:g('Torch',7,'hardware',{safe:.04,desc:'People think twice about someone who can see them.'}),padlock:g('Padlock',5,'hardware',{safe:.05,desc:'Locks your bag to whatever is bolted down.'}),
  sleepmat:g('Sleeping mat',12,'pawn',{sleep:5,val:4,desc:'Gets you off the cold ground.'}),tent:g('One-person tent',35,'pawn',{sleep:7,cover:1,val:12,desc:'A roof and four thin walls, wherever you sleep rough.'}),pillow:g('Travel pillow',4,'thrift',{sleep:1.5,f:'s'}),
  earplugs:g('Earplugs',2,'pharmacy',{sleep:1,desc:'You sleep through more.'}),candle:g('Candle',2,'hardware',{re:8,warmth:6,morale:2,useNote:'You cup your hands round the flame for a while.'}),multitool:g('Multitool',14,'pawn',{val:6}),
  handwarmers:m('Hand warmers','use',3,'pharmacy',{warmth:28,stack:4,useNote:'You crack one and close your fists round it.'}),sunscreen:m('Sunscreen','use',5,'pharmacy',{flag:'sunscreen',stack:3,useNote:'Face, neck, hands. Good for about six hours.'}),
  totebag:g('Tote bag',3,'thrift',{slots:3}),duffel:g('Duffel bag',10,'thrift',{slots:6}),suitcase:g('Wheeled suitcase',18,'pawn',{slots:8}),
  notebook:g('Notebook',3,'books',{re:10,morale:5,useNote:'You write a page. It helps to see it outside your head.'}),cards:g('Deck of cards',3,'store',{re:6,morale:4,useNote:'A few hands of patience.'}),
  paperback:g('Paperback',2,'books',{re:4,morale:6,f:'s',useNote:'A chapter. For twenty minutes you are somewhere else.'}),radio:g('Pocket radio',12,'pawn',{re:3,morale:5,val:5,useNote:'Music, then the news, then music again.'}),
  buspass:m('Day bus pass','use',5,'store',{flag:'passDay',useNote:'Valid until midnight. Show it instead of paying.'}),guitar:g('Guitar',45,'pawn',{busk:1.6,val:20,desc:'Press G outdoors to busk. Earns more than a harmonica.'}),
  tinwhistle:g('Tin whistle',6,'pawn',{busk:1.15,val:2,desc:'Press G outdoors to busk.'}),chessset:g('Travel chess set',8,'pawn',{re:8,morale:5,val:3,useNote:'You play both sides. White wins, narrowly.'}),lighter:g('Lighter',2,'store',{f:'b'}),
  // medicine and hygiene
  bandages:m('Bandages','med',3,'pharmacy',{health:9,stack:4}),plasters:m('Plasters','med',2,'pharmacy',{health:4,stack:6,f:'s'}),painkillers:m('Painkillers','med',4,'pharmacy',{health:5,morale:4,stack:4}),
  coughsyrup:m('Cough syrup','med',6,'pharmacy',{health:4,cure:.6}),vitamins:m('Vitamins','med',6,'pharmacy',{health:3,stack:10}),antiseptic:m('Antiseptic','med',4,'pharmacy',{health:6,stack:3}),
  toothbrush:m('Toothbrush and paste','hygiene',3,'pharmacy',{re:8,hygiene:10,morale:1,useNote:'Two minutes. You feel more like a person.'}),soap:m('Bar of soap','hygiene',2,'pharmacy',{hygiene:18,stack:4,f:'s'}),
  deodorant:m('Deodorant','hygiene',3,'pharmacy',{hygiene:9,stack:6}),wetwipes:m('Wet wipes','hygiene',2,'store',{hygiene:8,stack:8,f:'d'}),razor:m('Razor','hygiene',3,'pharmacy',{re:24,hygiene:6,morale:3,useNote:'A shave in a mirror that is not a shop window.'}),
  // things to collect (and sell, if it comes to that)
  oldcoin:c('Old coin',3,'Worn smooth. The date is from before your grandparents.'),postcard:c('Postcard',1,'"Weather awful, wish you were here anyway."'),marble:c('Glass marble',1,'A cat\'s-eye. Somebody\'s best one.','b'),
  brassbutton:c('Brass button',1,'An anchor on it. From a coat that went to sea.'),enamelbadge:c('Enamel badge',2,'A union badge, 1974.'),fossil:c('Fossil',4,'A shell older than the river.'),seaglass:c('Sea glass',1,'Green, frosted, worn soft.','b'),
  vinyl:c('Vinyl record',5,'No sleeve. Side one is a band nobody remembers.','d'),pocketwatch:c('Pocket watch',14,'Stopped at ten past four. Engraved: "For thirty years."'),silverring:c('Silver ring',22,'Too small for you. Initials inside.'),
  oldphoto:c('Old photograph',0,'Four people on a porch, squinting. On the back: "Before the move."'),ticketstub:c('Ticket stub',0,'Row G, seat 12. The band broke up that year.','b'),toycar:c('Toy car',2,'Red. One wheel missing.','d'),
  chesspiece:c('Chess piece',1,'A black knight, well handled.'),tinsoldier:c('Tin soldier',3,'The paint is nearly gone.'),feather:c('Feather',0,'Long, barred, from something bigger than a pigeon.','b'),pressedflower:c('Pressed flower',0,'It fell out of a book. Someone kept it on purpose.'),
  luckycharm:c('Lucky charm',2,'A horseshoe the size of a thumbnail. You feel a little steadier with it in your pocket.'),medal:c('Service medal',10,'No name on it. That seems wrong.'),musicbox:c('Music box',9,'Plays eight bars of something, then catches.')
};
Object.assign(ITEMS,NEW_ITEMS);
ITEMS.hygienekit.hygiene=25;ITEMS.harmonica.busk=1;ITEMS.tarp.rain=.9;
for(const id in NEW_ITEMS){const it=NEW_ITEMS[id];if(it.shop&&SHOPS[it.shop])SHOPS[it.shop].items.push({t:it.n,p:it.price,e:{give:id}});}
/** What can turn up where: FIND.b bins, FIND.d dumpsters, FIND.s stashes and lost property. */
export const FIND={b:[],d:[],s:[]};for(const id in ITEMS){const fd=ITEMS[id].f;if(fd)for(const ch of fd)if(FIND[ch])FIND[ch].push(id);}
export const COLLECTIBLES=Object.keys(NEW_ITEMS).filter(id=>NEW_ITEMS[id].type==='collect');
