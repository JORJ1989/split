/* Offcut Workshop — species, stock, tools, plans */
const BENCH_Y=34,BX=35.5,BZ=13.5;
const SP={
 pine:{n:'Eastern white pine',base:[226,194,146],grain:[184,128,72],hard:.8,dens:7,knots:1,cath:1,lw:2.2,cat:'soft'},
 spf:{n:'Spruce-pine-fir',base:[232,210,166],grain:[190,150,98],hard:.75,dens:6,knots:.7,cath:1,lw:2,cat:'soft'},
 cedar:{n:'Western red cedar',base:[178,108,74],grain:[118,60,38],hard:.55,dens:9,knots:.4,cath:1,lw:1.6,cat:'soft',out:1},
 redwood:{n:'Redwood',base:[168,82,58],grain:[112,48,32],hard:.6,dens:10,knots:.3,cath:1,lw:1.5,cat:'soft',out:1},
 cypress:{n:'Bald cypress',base:[214,178,128],grain:[160,118,70],hard:.7,dens:8,knots:.5,cath:1,lw:1.8,cat:'soft',out:1},
 dfir:{n:'Douglas fir',base:[214,160,112],grain:[166,98,56],hard:.95,dens:9,knots:.4,cath:1,lw:2.4,cat:'soft'},
 hemlock:{n:'Hemlock',base:[222,196,160],grain:[176,140,100],hard:.85,dens:9,knots:.3,cath:1,lw:1.6,cat:'soft'},
 poplar:{n:'Poplar',base:[212,204,164],grain:[146,150,108],hard:1,dens:12,knots:.08,lw:1,streak:1,cat:'hard'},
 basswood:{n:'Basswood',base:[236,222,192],grain:[214,196,160],hard:.7,dens:18,knots:.02,lw:.7,cat:'hard'},
 roak:{n:'Red oak',base:[206,156,118],grain:[150,96,64],hard:1.5,dens:9,knots:.08,cath:1,pores:1,lw:1.8,cat:'hard'},
 woak:{n:'White oak',base:[196,160,116],grain:[140,104,68],hard:1.6,dens:10,knots:.06,cath:1,pores:.8,ray:1,lw:1.6,cat:'hard',out:1,food:1},
 hmaple:{n:'Hard maple',base:[238,220,188],grain:[208,182,140],hard:1.7,dens:16,knots:.04,lw:.8,cat:'hard',food:1},
 smaple:{n:'Soft maple',base:[228,204,170],grain:[196,164,124],hard:1.3,dens:14,knots:.05,lw:.9,cat:'hard',food:1},
 birch:{n:'Yellow birch',base:[232,208,170],grain:[200,170,128],hard:1.5,dens:14,knots:.04,lw:.9,cat:'hard',food:1},
 ash:{n:'White ash',base:[222,200,160],grain:[160,128,88],hard:1.6,dens:7,knots:.05,cath:1,pores:.8,lw:2.2,cat:'hard'},
 hickory:{n:'Hickory',base:[214,180,140],grain:[150,108,74],hard:2,dens:9,knots:.06,lw:1.6,cat:'hard'},
 beech:{n:'American beech',base:[222,182,142],grain:[186,140,102],hard:1.6,dens:15,knots:.03,ray:1,lw:.8,cat:'hard',food:1},
 walnut:{n:'Black walnut',base:[110,76,54],grain:[66,42,30],hard:1.4,dens:11,knots:.04,pores:.5,lw:1.2,cat:'hard',food:1},
 cherry:{n:'Cherry',base:[196,118,82],grain:[150,80,54],hard:1.3,dens:12,knots:.04,lw:1,cat:'hard',food:1},
 mahogany:{n:'Mahogany',base:[168,84,56],grain:[120,54,36],hard:1.1,dens:12,knots:0,pores:.6,lw:1,cat:'exotic',out:1},
 teak:{n:'Teak',base:[176,132,78],grain:[120,84,44],hard:1.3,dens:10,knots:0,lw:1.2,cat:'exotic',out:1,food:1},
 sapele:{n:'Sapele',base:[160,84,54],grain:[110,52,32],hard:1.4,dens:8,knots:0,tex:'stripe',sw:.35,cat:'exotic'},
 purpleheart:{n:'Purpleheart',base:[128,58,92],grain:[90,36,62],hard:2.2,dens:12,knots:0,lw:1,cat:'exotic'},
 padauk:{n:'Padauk',base:[206,72,44],grain:[150,44,26],hard:1.7,dens:11,knots:0,pores:.5,lw:1,cat:'exotic'},
 zebrawood:{n:'Zebrawood',base:[214,182,128],grain:[70,48,30],hard:1.8,dens:3,knots:0,tex:'stripe',sw:.9,cat:'exotic'},
 wenge:{n:'Wenge',base:[64,46,36],grain:[126,96,70],hard:2,dens:5,knots:0,tex:'stripe',sw:.45,cat:'exotic'},
 bply:{n:'Birch plywood',base:[234,216,182],grain:[204,182,146],hard:1.2,dens:3,knots:0,ply:1,lw:1.4,cat:'sheet'},
 mdf:{n:'MDF',base:[182,146,104],grain:[160,124,86],hard:1,dens:0,knots:0,tex:'flat',cat:'sheet',core:1},
 osb:{n:'OSB',base:[196,160,104],grain:[150,112,64],hard:1,dens:0,knots:0,tex:'flake',cat:'sheet',core:1},
 hardboard:{n:'Hardboard',base:[120,84,54],grain:[100,70,44],hard:1.1,dens:0,knots:0,tex:'flat',cat:'sheet',core:1}
};
const PROF={'1×2':[.75,1.5],'1×3':[.75,2.5],'1×4':[.75,3.5],'1×6':[.75,5.5],'1×8':[.75,7.25],'1×10':[.75,9.25],'1×12':[.75,11.25],'2×2':[1.5,1.5],'2×4':[1.5,3.5],'2×6':[1.5,5.5],'4×4':[3.5,3.5],
 'fence picket':[.625,5.5],'5/4 deck board':[1,5.5],'4/4 board':[.875,[3.5,8]],'8/4 board':[1.75,[4,7.5]],'live-edge slab':[1.75,[11,16]],'¾″ sheet':[.75,[16,24]],'½″ sheet':[.5,[16,24]],'¼″ sheet':[.25,[16,24]]};
const STOCK=[];
[['pine','1×2|1×3|1×4|1×6|1×8|1×10|1×12'],['spf','2×2|2×4|2×6|4×4'],['cedar','fence picket|1×4|1×6|2×4|4×4'],['redwood','1×4|2×4|1×6'],['cypress','1×6|1×8'],['dfir','2×4|2×6|4×4'],['hemlock','1×6'],
 ['poplar','1×2|1×3|1×4|1×6'],['basswood','4/4 board'],['roak','1×2|1×4|1×6|4/4 board'],['woak','4/4 board|8/4 board|5/4 deck board'],['hmaple','4/4 board|8/4 board|1×6'],['smaple','4/4 board'],['birch','4/4 board'],
 ['ash','4/4 board|8/4 board'],['hickory','4/4 board'],['beech','4/4 board'],['walnut','4/4 board|8/4 board|live-edge slab'],['cherry','4/4 board|live-edge slab'],['mahogany','4/4 board'],['teak','4/4 board'],
 ['sapele','4/4 board'],['purpleheart','4/4 board'],['padauk','4/4 board'],['zebrawood','4/4 board'],['wenge','4/4 board'],['bply','¾″ sheet|½″ sheet|¼″ sheet'],['mdf','¾″ sheet|½″ sheet'],['osb','½″ sheet'],['hardboard','¼″ sheet']
].forEach(([sp,list])=>list.split('|').forEach(pr=>{
 const P=PROF[pr];if(!P)return;const sheet=/sheet/.test(pr),big=/4×4|2×6|8\/4|slab/.test(pr);
 STOCK.push({sp,prof:pr,nm:`${(n=>n[0].toUpperCase()+n.slice(1))(SP[sp].n.replace(/^(Eastern white|Western red|Bald|American|Yellow|Black) /,''))} ${pr}`,T:P[0],W:P[1],L:sheet?[24,48]:big?[10,30]:[16,48],live:/slab/.test(pr)?1:0,rough:/picket/.test(pr)?1:0});}));
const RACK_POOL=STOCK.filter(s=>!Array.isArray(s.W)&&s.W<=5.6&&!/sheet|slab/.test(s.prof));

const MARKERS=[
 {id:'pencil',n:'Carpenter’s pencil',d:'Flat lead, bold line. Snaps to 1/16″.',snap:16,w:.045,acc:1,mode:'line',m:'pencil'},
 {id:'mech',n:'Mechanical pencil',d:'0.5 mm lead. Snaps to 1/32″.',snap:32,w:.022,acc:.8,mode:'line',m:'mech'},
 {id:'knife',n:'Marking knife',d:'Scores the fibers. Snaps to 1/64″, and saws track a knife line tightly.',snap:64,w:.012,acc:.45,mode:'line',m:'knife'},
 {id:'speed',n:'Speed square',d:'Fast angle lines: 0°, 15°, 22.5°, 30°, 45°.',snap:16,w:.04,acc:.9,mode:'line',angles:1,m:'speed'},
 {id:'gauge',n:'Marking gauge',d:'Scribes a rip line parallel to the nearest edge at an exact width.',snap:32,w:.016,acc:.55,mode:'gauge',m:'gauge'},
 {id:'compass',n:'Compass',d:'Draws circles for curve saws, hole saws and disc cutouts.',snap:16,w:.03,acc:.9,mode:'circle',m:'compass'},
 {id:'chalk',n:'Chalk line',d:'Snaps a long blue rip line end to end. Bold but fuzzy.',snap:8,w:.09,acc:1.4,mode:'rip',col:0x2d6fd0,m:'chalk'},
 {id:'center',n:'Center finder',d:'Marks the exact center with crossed lines.',snap:64,w:.02,acc:.7,mode:'center',m:'center'}
];
const SAWS=[
 {id:'hand',n:'Crosscut handsaw',d:'26″ western saw, 10 TPI. Slices across the grain.',cuts:{cross:1,rip:.55},acc:1,kerf:.07,m:{t:'panel',len:26,h:6}},
 {id:'rip',n:'Rip saw',d:'5½ TPI chisel teeth that plow along the grain.',cuts:{cross:.5,rip:1.15},acc:1.1,kerf:.08,m:{t:'panel',len:26,h:6.4,c:'walnut'}},
 {id:'panel',n:'Panel saw',d:'Short 20″ handsaw that fits in a toolbox.',cuts:{cross:.9,rip:.7},acc:.95,kerf:.06,m:{t:'panel',len:20,h:5}},
 {id:'dovetail',n:'Dovetail saw',d:'Fine 15 TPI backsaw for joinery. Cuts 1¼″ deep.',cuts:{cross:.8,rip:.85},acc:.4,kerf:.02,maxT:1.25,m:{t:'back',len:10,h:2.2}},
 {id:'tenon',n:'Tenon saw',d:'14″ backsaw. Accurate and stiff.',cuts:{cross:.95,rip:.85},acc:.55,kerf:.03,maxT:2.5,m:{t:'back',len:14,h:3.6}},
 {id:'gent',n:'Gent’s saw',d:'Tiny straight-handled backsaw for small work.',cuts:{cross:.7,rip:.6},acc:.45,kerf:.02,maxT:.8,cap:4,m:{t:'back',len:8,h:1.6,straight:1}},
 {id:'miterbox',n:'Miter box & backsaw',d:'A guided saw that holds 45° and 90° dead on.',cuts:{cross:.9},acc:.25,kerf:.04,maxT:2,cap:5,angles:1,m:{t:'back',len:20,h:4,box:1}},
 {id:'ryoba',n:'Ryoba pull saw',d:'Japanese double-edged saw: rip teeth one side, crosscut the other. Cuts on the pull.',cuts:{cross:1.2,rip:1.25},acc:.6,kerf:.035,m:{t:'pull',len:9.5,h:4,dbl:1}},
 {id:'dozuki',n:'Dozuki pull saw',d:'Spine-backed pull saw. Glass-smooth joinery cuts.',cuts:{cross:1,rip:.9},acc:.3,kerf:.02,maxT:2,m:{t:'pull',len:9.5,h:2.4,spine:1}},
 {id:'kataba',n:'Kataba pull saw',d:'Single-edged, no spine, so it cuts as deep as you like.',cuts:{cross:1.1,rip:1},acc:.6,kerf:.03,m:{t:'pull',len:10,h:3.2}},
 {id:'flush',n:'Flush-cut saw',d:'Flexible, no-set teeth. Trims dowels and plugs.',cuts:{cross:.6},acc:.55,kerf:.015,cap:3,m:{t:'flush'}},
 {id:'coping',n:'Coping saw',d:'Thin blade in a sprung frame. Cuts curves and circles.',cuts:{curve:.6,cross:.4},acc:1,kerf:.03,maxT:.8,m:{t:'frame',k:'coping'}},
 {id:'fret',n:'Fret saw',d:'Deep 12″ throat, hair-thin blade. Slow and precise.',cuts:{curve:.4,cross:.3},acc:.5,kerf:.015,maxT:.5,m:{t:'frame',k:'fret'}},
 {id:'keyhole',n:'Keyhole saw',d:'Pointed blade for cutouts. Rough curves.',cuts:{curve:.5,cross:.4},acc:1.4,kerf:.05,maxT:1.6,m:{t:'keyhole'}},
 {id:'hack',n:'Hacksaw',d:'Metal blade. Slow in wood but shrugs off nails.',cuts:{cross:.35,rip:.25},acc:1,kerf:.03,metal:1,m:{t:'frame',k:'hack'}},
 {id:'bow',n:'Bow saw',d:'Big frame saw for green wood and rough breakdown.',cuts:{cross:1.4,rip:1},acc:1.5,kerf:.1,m:{t:'frame',k:'bow'}},
 {id:'circ',n:'Circular saw',d:'7¼″ blade. Fast, loud, a little wild.',pw:1,cuts:{cross:1,rip:1},acc:.5,kerf:.1,minL:8,m:{t:'circ'}},
 {id:'jig',n:'Jigsaw',d:'Powered curves, cutouts and rough straight cuts.',pw:1,cuts:{curve:1,cross:.75,rip:.7},acc:1,kerf:.06,maxT:1.6,m:{t:'jig'}},
 {id:'miter',n:'Miter saw',d:'10″ chop saw. Crosscuts and miters to ±45°.',pw:1,cuts:{cross:1},acc:.08,kerf:.1,cap:11,minL:5,angles:1,m:{t:'miter'}},
 {id:'slider',n:'Sliding compound miter',d:'12″ slider. Crosscuts up to 14″ wide.',pw:1,cuts:{cross:1.1},acc:.06,kerf:.11,cap:14,minL:5,angles:1,m:{t:'slider'}},
 {id:'table',n:'Table saw',d:'Cabinet saw with a rip fence. Boards 8″ and longer.',pw:1,cuts:{rip:1.2},acc:.06,kerf:.125,minL:8,m:{t:'table'}},
 {id:'track',n:'Track saw',d:'Plunge saw on a rail. Perfect sheet-goods cuts.',pw:1,cuts:{cross:1,rip:1},acc:.05,kerf:.09,minL:6,m:{t:'track'}},
 {id:'band',n:'Band saw',d:'Curves, rips and resawing boards into thinner boards.',pw:1,cuts:{curve:1.2,rip:1,cross:.8,resaw:1},acc:.4,kerf:.05,maxT:6,m:{t:'band'}},
 {id:'scroll',n:'Scroll saw',d:'Tiny reciprocating blade. The finest curves.',pw:1,cuts:{curve:1,cross:.6},acc:.25,kerf:.02,maxT:1.5,m:{t:'scroll'}},
 {id:'recip',n:'Reciprocating saw',d:'Demolition saw. Cuts through nails. Not pretty.',pw:1,cuts:{cross:1.1,curve:.4},acc:2.2,kerf:.07,metal:1,m:{t:'recip'}}
];
const DRILLS=[
 {id:'egg',n:'Eggbeater hand drill',d:'Geared hand crank. Bits up to 3/8″.',max:.375,speed:.45,wob:.03,m:'egg'},
 {id:'brace',n:'Brace & auger bit',d:'Old-school crank for big holes up to 1½″.',max:1.5,speed:.4,wob:.025,m:'brace'},
 {id:'cordless',n:'Cordless drill',d:'18V drill/driver. Holes up to 2½″.',max:2.5,speed:1,wob:.012,m:'cordless'},
 {id:'corded',n:'Corded drill',d:'½″ chuck, high torque. Hole saws to 4″.',max:4,speed:1.25,wob:.012,m:'corded'},
 {id:'press',n:'Drill press',d:'Dead-square holes at any depth, any size.',max:4,speed:1.5,wob:0,m:'press'}
];
const BITS=[['1/16″ twist','twist',.0625],['1/8″ twist','twist',.125],['3/16″ twist','twist',.1875],['1/4″ twist','twist',.25],['5/16″ twist','twist',.3125],['3/8″ twist','twist',.375],['1/2″ twist','twist',.5],
 ['1/4″ brad-point','brad',.25],['3/8″ brad-point','brad',.375],['1/2″ brad-point','brad',.5],['3/4″ auger','auger',.75],['1″ auger','auger',1],
 ['3/4″ spade','spade',.75],['1″ spade','spade',1],['1 1/4″ spade','spade',1.25],['1 1/2″ spade','spade',1.5],
 ['1/2″ Forstner','forstner',.5],['3/4″ Forstner','forstner',.75],['1″ Forstner','forstner',1],['1 3/8″ Forstner','forstner',1.375],['1 1/2″ Forstner','forstner',1.5],['2″ Forstner','forstner',2],
 ['2 1/2″ hole saw','holesaw',2.5],['3″ hole saw','holesaw',3],['4″ hole saw','holesaw',4],['3/8″ plug cutter','plug',.375],['Countersink','csink',.5]
].map(([n,t,d])=>({n,t,d}));
const DEPTHS=[['Through',99],['1/4″',.25],['1/2″',.5],['3/4″',.75],['1″',1],['1 1/2″',1.5]];
const PLANES=[
 {id:'block',n:'Block plane',d:'Low-angle palm plane. Handles end grain and chamfers.',depth:1/64,smooth:.8,end:1,modes:['face','edge'],m:{t:'hplane',len:6.5,low:1}},
 {id:'smooth',n:'No. 4 smoothing plane',d:'The finishing plane. Leaves a surface sandpaper can’t match.',depth:1/64,smooth:.88,modes:['face','edge'],m:{t:'hplane',len:9.5}},
 {id:'jack',n:'No. 5 jack plane',d:'Takes heavy shavings. Flattens and thicknesses.',depth:1/32,smooth:.7,modes:['face','edge'],m:{t:'hplane',len:14}},
 {id:'jointer',n:'No. 7 jointer plane',d:'22″ sole for dead-straight edges.',depth:1/32,smooth:.8,modes:['edge','face'],m:{t:'hplane',len:22}},
 {id:'power',n:'Power planer',d:'Electric. 1/16″ per pass, rough finish.',depth:1/16,smooth:.6,pw:1,modes:['face','edge'],m:{t:'pplane'}},
 {id:'thick',n:'Thickness planer',d:'Machine. Mills a board to an exact thickness. 12″ and longer.',depth:1/16,smooth:.74,pw:1,modes:['thick'],minL:12,m:{t:'thick'}}
];
const GRITS=[40,60,80,100,120,150,180,220,320,400],GT=[.3,.4,.5,.58,.66,.73,.8,.86,.92,.96];
const SANDERS=[
 {id:'block',n:'Sanding block',d:'Paper on a rubber block. Keeps surfaces flat.',rate:1,m:'sblock'},
 {id:'sponge',n:'Sanding sponge',d:'Flexible foam. Gentle and slow.',rate:.7,m:'sponge'},
 {id:'palm',n:'Sheet sander',d:'Quarter-sheet orbital. Swirls if you skip grits.',rate:2.4,pw:1,m:'palm'},
 {id:'ros',n:'Random-orbit sander',d:'5″ disc. Fast and swirl-free.',rate:3.6,pw:1,m:'ros'},
 {id:'detail',n:'Detail sander',d:'Pointed pad for corners. Slow.',rate:1.4,pw:1,m:'detail'},
 {id:'belt',n:'Belt sander',d:'Hogs off wood fast. 120 grit and coarser only.',rate:7,pw:1,maxGrit:120,gouge:1,m:'belt'},
 {id:'drum',n:'Drum sander',d:'Machine. Click and hold — it sands the whole face evenly.',rate:5,pw:1,auto:1,m:'drum'},
 {id:'scraper',n:'Card scraper',d:'Spring steel. Smooth to 84% with no dust and no grit sequence.',rate:1.3,scraper:1,m:'scraper'},
 {id:'wool',n:'Steel wool #0000',d:'Between finish coats: knocks gloss down to satin.',rate:1,wool:1,m:'wool'}
];
const JOINS=[
 {id:'pva',n:'Wood glue',d:'Yellow PVA. Stronger than wood on long grain.',long:1,end:.35,cure:4,clamp:1,m:{t:'bottle',c:0xe8c34a}},
 {id:'tb3',n:'Waterproof glue',d:'Exterior-rated PVA for outdoor projects.',long:1,end:.38,cure:5,clamp:1,out:1,m:{t:'bottle',c:0x2f7a3e}},
 {id:'hide',n:'Hide glue',d:'Traditional and reversible — pries apart clean.',long:.9,end:.3,cure:5,clamp:1,rev:1,m:{t:'bottle',c:0x8b5a2b}},
 {id:'ca',n:'CA super glue',d:'Sets in seconds. Brittle.',long:.55,end:.3,cure:.6,m:{t:'tube'}},
 {id:'epoxy',n:'Epoxy',d:'Fills gaps up to 1/4″. Waterproof.',long:1,end:.55,cure:6,gap:.25,out:1,m:{t:'syringe'}},
 {id:'cadh',n:'Construction adhesive',d:'Gap-filling, outdoor-rated, ugly.',long:.8,end:.5,cure:3,gap:.2,out:1,m:{t:'caulk'}},
 {id:'brad',n:'Brad nails + glue',d:'18-gauge pins. Tiny holes.',long:1,end:.62,head:.035,cure:1,m:{t:'nail',s:.6}},
 {id:'fnail',n:'Finish nails + glue',d:'Small heads, set below the surface.',long:1,end:.7,head:.05,cure:1,m:{t:'nail',s:.85}},
 {id:'common',n:'Common nails',d:'Big heads, no glue. Barn-style.',long:.7,end:.7,head:.13,cure:.4,nails:1,m:{t:'nail',s:1.3}},
 {id:'screw',n:'Wood screws + glue',d:'#8 flat heads. Strong anywhere.',long:1,end:.9,head:.16,cure:1,m:{t:'screw'}},
 {id:'deck',n:'Deck screws',d:'Coated for outdoors. No glue needed.',long:.86,end:.85,head:.15,cure:.8,out:1,m:{t:'screw',c:0x6f7a3a}},
 {id:'pocket',n:'Pocket screws',d:'Angled from the hidden side.',long:.9,end:.85,cure:1.2,m:{t:'pocket'}},
 {id:'dowel',n:'Dowels + glue',d:'Fluted 3/8″ pins.',long:1,end:.85,cure:4,clamp:1,dowel:1,m:{t:'dowel'}},
 {id:'biscuit',n:'Biscuits + glue',d:'Compressed beech ovals. Great for alignment.',long:1,end:.6,cure:4,clamp:1,m:{t:'biscuit'}},
 {id:'domino',n:'Loose tenons',d:'Floating tenons in matching mortises.',long:1,end:.9,cure:4,clamp:1,m:{t:'domino'}},
 {id:'dovetail',n:'Hand-cut dovetails',d:'Corner joinery. Strength depends on your cut accuracy.',long:.7,end:1,cure:5,joinery:1,corner:1,m:{t:'dovetail'}},
 {id:'box',n:'Box joint',d:'Square fingers at a corner. Huge glue area.',long:.7,end:.95,cure:4,joinery:1,corner:1,m:{t:'boxj'}},
 {id:'mt',n:'Mortise & tenon',d:'The classic frame joint.',long:.8,end:1,cure:5,joinery:1,m:{t:'mt'}},
 {id:'lap',n:'Half-lap',d:'Overlapping notches. Simple and strong.',long:1,end:.82,cure:4,joinery:1,m:{t:'lap'}},
 {id:'bracket',n:'Steel corner brackets',d:'Screwed-on L brackets. Visible but sturdy.',long:.82,end:.82,cure:.8,bracket:1,out:1,m:{t:'bracket'}}
];
const FINISH={
 mineral:{n:'Mineral oil',note:'Food-safe',col:[.9,.82,.72],str:.32,rough:.55,cc:.15,food:1},
 wax:{n:'Beeswax blend',note:'Food-safe, soft sheen',col:[.95,.88,.76],str:.25,rough:.5,cc:.2,food:1},
 danish:{n:'Danish oil',note:'Warm satin',col:[.84,.68,.5],str:.4,rough:.45,cc:.25},
 teakoil:{n:'Teak oil',note:'Outdoor oil',col:[.8,.62,.42],str:.42,rough:.45,cc:.25,out:1},
 shellac:{n:'Amber shellac',note:'Quick-drying, glowing',col:[.86,.66,.4],str:.45,rough:.3,cc:.55,food:1},
 golden:{n:'Golden oak stain',note:'Honey tone',col:[.78,.54,.3],str:.55,rough:.62,cc:.08},
 walnutst:{n:'Dark walnut stain',note:'Deep brown',col:[.42,.28,.18],str:.6,rough:.62,cc:.08},
 ebony:{n:'Ebony stain',note:'Near black',col:[.2,.16,.14],str:.65,rough:.62,cc:.08},
 grey:{n:'Weathered grey stain',note:'Driftwood look',col:[.62,.6,.56],str:.6,rough:.7,cc:.05},
 sage:{n:'Milk paint, sage',note:'Two coats to cover',col:[.56,.64,.52],str:.7,rough:.82,cc:0,paint:1},
 red:{n:'Milk paint, barn red',note:'Two coats to cover',col:[.58,.17,.12],str:.7,rough:.82,cc:0,paint:1},
 navy:{n:'Milk paint, navy',note:'Two coats to cover',col:[.16,.22,.36],str:.7,rough:.8,cc:0,paint:1},
 white:{n:'Chalk paint, white',note:'Two coats to cover',col:[.93,.91,.86],str:.7,rough:.85,cc:0,paint:1},
 expaint:{n:'Exterior paint, slate',note:'Outdoor-rated',col:[.36,.42,.46],str:.7,rough:.6,cc:.1,paint:1,out:1},
 poly:{n:'Polyurethane, gloss',note:'Clear topcoat',col:[.96,.9,.8],str:.2,rough:.25,cc:1,top:1},
 spar:{n:'Spar urethane',note:'Outdoor clear topcoat',col:[.94,.86,.72],str:.22,rough:.28,cc:.9,top:1,out:1}
};
const BURNS=[
 {id:'fine',n:'Writing tip',d:'Crisp dark lines for lettering.',r:.03,dark:1,m:'pen'},
 {id:'shade',n:'Shading tip',d:'Wide, soft toning.',r:.09,dark:.45,m:'pen'},
 {id:'calli',n:'Calligraphy tip',d:'Broad strokes that thin on the turn.',r:.06,dark:.85,m:'pen'},
 {id:'heart',n:'Heart brand',d:'Branding iron. Click to stamp.',stamp:'heart',r:.04,dark:.95,m:'brand'},
 {id:'star',n:'Star brand',d:'Branding iron. Click to stamp.',stamp:'star',r:.04,dark:.95,m:'brand'},
 {id:'leaf',n:'Leaf brand',d:'Branding iron. Click to stamp.',stamp:'leaf',r:.04,dark:.95,m:'brand'},
 {id:'maker',n:'Maker’s mark',d:'Your shop brand: a circle and an anvil-ish W.',stamp:'mark',r:.035,dark:1,m:'brand'}
];
const PRYS=[
 {id:'hammer',n:'Claw hammer',d:'Pulls nails and pries boards. The all-rounder.',speed:1,dmg:.25,m:'hammer'},
 {id:'cat',n:'Cat’s paw',d:'Digs under nail heads. Fast, leaves dents.',speed:1.25,dmg:.35,m:'catspaw'},
 {id:'flat',n:'Flat pry bar',d:'Thin blade slips into joints gently.',speed:1.2,dmg:.14,m:'flatbar'},
 {id:'wreck',n:'Wrecking bar',d:'30″ of leverage. Fast and brutal.',speed:1.9,dmg:.32,m:'wrecking'},
 {id:'mallet',n:'Rubber mallet',d:'Knocks apart hide glue and dry joints with no damage.',speed:.8,dmg:.04,soft:1,m:'mallet'}
];
const CATS=[['hand','Hand'],['mark','Mark'],['saw','Saw'],['drill','Drill'],['plane','Plane'],['sand','Sand'],['join','Join'],['finish','Finish'],['burn','Burn'],['pry','Pry']];

/* ---------- plans (requirements are checked live) ---------- */
const PLANS=[
 {n:'Coaster set',tip:'A 1×4 is 3 1/2″ wide, so crosscut every 3 1/2″ for squares.',set:{count:4,sq:[3.4,4.6],grit:180,fin:'any'}},
 {n:'Round coasters',tip:'Compass a 4″ circle and cut it out with a coping, scroll or band saw — or use a 4″ hole saw and keep the slug.',set:{count:4,disc:[3.4,4.6],grit:180,fin:'any'}},
 {n:'Cutting board',tip:'Maple, walnut, cherry, beech or birch. Glue strips edge to edge for width.',r:{sp:'food',size:[10,6,.7],grit:180,fin:'food'}},
 {n:'Serving tray',tip:'A base and two raised sides with hand holes.',r:{parts:3,size:[14,8],holes:[.7,1.6,2],grit:180,fin:'food'}},
 {n:'Picture frame',tip:'1×2 stock, 45° miters both ends (flip to −45° for the second end). Brads and glue.',r:{parts:4,miters:4,fin:'any'}},
 {n:'Wren birdhouse',tip:'Cedar or pine. Drill a 1 1/4″ entrance before assembly.',r:{parts:5,holes:[1,1.5,1],tall:6,sp:['cedar','pine','spf','redwood','cypress'],fin:'any'}},
 {n:'Wall shelf',tip:'An 18″ shelf on two supports. Screw it — glued end grain fails.',r:{parts:3,size:[18],strong:.7,fin:'any'}},
 {n:'Tealight log',tip:'2×4 offcut, three 1 1/2″ Forstner holes, 3/4″ deep.',r:{one:1,minT:1.4,holes:[1.5,1.5,3,'stopped'],grit:120,fin:'any'}},
 {n:'Cedar planter',tip:'Rot-resistant wood, waterproof joints and an outdoor finish.',r:{parts:5,sp:'out',outdoor:1,size:[16,6,6],fin:'out'}},
 {n:'Bird feeder',tip:'A tray with a roof on posts, all weatherproof.',r:{parts:4,sp:'out',outdoor:1,tall:6,fin:'out'}},
 {n:'Bookend',tip:'An L of two thick boards, screwed. Make it heavy.',r:{parts:2,tall:5,size:[5,5],strong:.6,fin:'any'}},
 {n:'Phone stand',tip:'A base and an angled back no bigger than 8″.',r:{parts:2,maxSize:[8,6,7],grit:150,fin:'any'}},
 {n:'Key holder',tip:'A board with four 1/4″–1/2″ peg holes.',r:{one:1,size:[8,3],holes:[.25,.5,4],grit:120,fin:'any'}},
 {n:'Spice rack',tip:'Back, two sides and a shelf.',r:{parts:4,size:[14,3],tall:6,fin:'any'}},
 {n:'Step stool',tip:'Strong enough to stand on: every joint 85%+.',r:{parts:4,tall:8,strong:.85,size:[14,10],fin:'any'}},
 {n:'Pallet coffee table',tip:'Salvaged boards only. Pry a pallet apart.',r:{parts:6,salv:1,size:[30,16],tall:10,fin:'any'}},
 {n:'Reclaimed sign',tip:'A weathered board with burned lettering.',r:{one:1,salv:1,burn:60,size:[12,5],fin:'any'}},
 {n:'Burned plaque',tip:'Hardwood, rounded corners, a burned design, sanded glassy.',r:{one:1,sp:'hard',burn:120,rounded:2,grit:220,fin:'any'}},
 {n:'Jewelry box',tip:'Dovetail or box-joint corners in hardwood.',r:{parts:6,joins:['dovetail','box'],size:[8,5,3],sp:'hard',grit:220,fin:'any'}},
 {n:'Recipe box',tip:'Six parts, any joinery.',r:{parts:6,size:[7,4,4],fin:'any'}},
 {n:'Tool tote',tip:'Two ends with holes for a dowel handle.',r:{parts:5,holes:[.7,1.3,2],strong:.7,size:[18,8,8],fin:'any'}},
 {n:'Dog bowl stand',tip:'Two 4″ holes in the top, on legs.',r:{parts:4,holes:[3.8,4.6,2],tall:6,fin:'any'}},
 {n:'Napkin holder',tip:'Two rounded uprights on a base.',r:{parts:3,rounded:2,size:[7,3],fin:'any'}},
 {n:'Hardwood trivet',tip:'Five or more slats, hardwood only.',r:{parts:5,size:[7,7],sp:'hard',fin:'any'}},
 {n:'Bat house',tip:'Rough cedar, outdoor joints and finish.',r:{parts:5,sp:'out',outdoor:1,size:[14,10],fin:'out'}},
 {n:'Candle holders',tip:'Three discs, each with a stopped 1 1/2″ hole.',set:{count:3,disc:[2.5,5],holes:[1.5,1.5,1,'stopped'],fin:'any'}},
 {n:'Wall clock',tip:'A disc 8″ or bigger with a 5/16″ center hole.',r:{one:1,disc:[8,16],holes:[.28,.4,1],grit:180,fin:'any'}},
 {n:'Bookshelf',tip:'Two tall sides, three shelves.',r:{parts:5,tall:20,strong:.7,fin:'any'}},
 {n:'Cornhole board',tip:'Plywood deck with a 6″ hole — compass it, then cut the disc out.',r:{parts:5,size:[24,12],holes:[5.8,6.3,1],fin:'paint'}},
 {n:'Toy block set',tip:'Six cubes from 2×2 stock, sanded silky.',set:{count:6,cube:[1.3,2],grit:220,fin:'food'}}
];
