/* Woodworking Sim — v3 catalog expansion: double the tools, dowel stock, new categories */
const OLD_GRITS=GRITS.slice();
GRITS.splice(0,GRITS.length,24,36,40,50,60,80,100,120,150,180,220,240,320,400,600,800,1000,1500,2000);
GT.splice(0,GT.length,.18,.24,.3,.35,.4,.5,.58,.66,.73,.8,.86,.88,.92,.96,.97,.975,.98,.985,.99);
CATS.splice(0,CATS.length,['hand','Hand'],['mark','Mark'],['saw','Saw'],['drill','Drill'],['plane','Plane'],['sand','Sand'],['join','Join'],['finish','Finish'],['burn','Burn'],['pry','Pry'],['measure','Measure'],['router','Router'],['chisel','Chisel'],['clamp','Clamp']);
/* dowel stock: board W=L=diameter, T=length */
[['birch',.25],['birch',.375],['birch',.5],['roak',.625],['roak',.75],['hmaple',.875],['hmaple',1],['roak',1.25],['poplar',1.5]].forEach(([sp,d])=>STOCK.push({sp,prof:`${fmtIn(d)} dowel`,nm:`${SP[sp].n.replace(/^(Yellow|Hard) /,'')} ${fmtIn(d)} dowel`,T:36,W:d,L:d,dowel:1}));
STOCK.push({sp:'cedar',prof:'1×8',nm:'Cedar 1×8',T:.75,W:7.25,L:[16,40]},{sp:'cedar',prof:'1×10',nm:'Cedar 1×10',T:.75,W:9.25,L:[16,36]},{sp:'cedar',prof:'2×6',nm:'Cedar 2×6',T:1.5,W:5.5,L:[24,48]},{sp:'pine',prof:'2×2',nm:'Pine 2×2',T:1.5,W:1.5,L:[24,48]},{sp:'poplar',prof:'1×8',nm:'Poplar 1×8',T:.75,W:7.25,L:[16,40]},{sp:'hmaple',prof:'1×2',nm:'Hard maple 1×2',T:.75,W:1.5,L:[24,48]},{sp:'walnut',prof:'1×2',nm:'Walnut 1×2',T:.75,W:1.5,L:[24,48]},{sp:'cherry',prof:'1×6',nm:'Cherry 1×6',T:.75,W:5.5,L:[16,40]});
const MEASURES=[
 {id:'tape',n:'25′ tape measure',d:'Overall length and width to 1/16″. Hook slides for inside or outside reads.',m:'tape',read:'dims',den:16},
 {id:'fold',n:'Folding rule',d:'Wooden zig-zag rule. Lengths to 1/16″.',m:'fold',read:'dims',den:16},
 {id:'rule',n:'12″ steel rule',d:'Fine graduations: reads to 1/32″, plus hole positions.',m:'rule',read:'holes',den:32},
 {id:'calipers',n:'Digital calipers',d:'Thickness, hole and dowel diameters to 0.001″.',m:'calipers',read:'thick'},
 {id:'combo',n:'Combination square',d:'Checks every corner angle of a part.',m:'combo',read:'angles'},
 {id:'protractor',n:'Protractor',d:'Reads edge angles, miters and tapers.',m:'protractor',read:'angles'},
 {id:'moisture',n:'Moisture meter',d:'Pin meter. Furniture wants 6–9%; wetter wood will move.',m:'moisture',read:'mc'},
 {id:'straight',n:'Straightedge',d:'Checks a face for cup and twist.',m:'straight',read:'flat'},
 {id:'contour',n:'Contour gauge',d:'Copies edge profiles and curves.',m:'contour',read:'profile'},
 {id:'story',n:'Story stick',d:'Click a part to copy its length — the next exact mark uses it.',m:'story',read:'story'}
];
MARKERS.push(
 {id:'framing',n:'Framing square',d:'24″ steel square for long, dead-square lines.',snap:16,w:.04,acc:.85,mode:'line',m:'framing'},
 {id:'comb',n:'Combination square',d:'90° and 45° lines that track the edge.',snap:32,w:.03,acc:.75,mode:'line',angles:1,m:'combo'},
 {id:'bevel',n:'Sliding bevel',d:'Locks any angle and repeats it.',snap:16,w:.035,acc:.8,mode:'line',m:'bevelg'},
 {id:'awl',n:'Scratch awl',d:'Scored line, snaps to 1/32″. Starts drill bits cleanly.',snap:32,w:.015,acc:.6,mode:'line',m:'awl'},
 {id:'white',n:'White pencil',d:'Shows up on walnut, wenge and charred wood.',snap:16,w:.045,acc:1,mode:'line',col:0xf2efe8,m:'wpencil'},
 {id:'scribe',n:'Carbide scribe',d:'Hair-thin line. Snaps to 1/64″.',snap:64,w:.01,acc:.4,mode:'line',m:'scribe'},
 {id:'dividers',n:'Dividers',d:'Precise circles and repeated spacings.',snap:32,w:.02,acc:.6,mode:'circle',m:'compass'},
 {id:'template',n:'Circle template',d:'Plastic template for small circles and corner radii.',snap:16,w:.03,acc:.7,mode:'circle',m:'template'}
);
SAWS.push(
 {id:'carcass',n:'Carcass saw',d:'12″ backsaw for cutting case parts and tenons.',cuts:{cross:.9,rip:.8},acc:.5,kerf:.025,maxT:2.25,m:{t:'back',len:12,h:3}},
 {id:'roubo',n:'Frame saw (resaw)',d:'Two-person style frame saw. Resaws boards by hand.',cuts:{rip:.9,resaw:.45},acc:1.2,kerf:.06,m:{t:'frame',k:'roubo'}},
 {id:'veneer',n:'Veneer saw',d:'Tiny curved blade for thin stock.',cuts:{cross:.5,rip:.5},acc:.4,kerf:.015,maxT:.3,m:{t:'flush'}},
 {id:'pruning',n:'Pruning saw',d:'Aggressive curved blade. Fast, rough.',cuts:{cross:1,curve:.3},acc:1.6,kerf:.08,m:{t:'keyhole'}},
 {id:'kugihiki',n:'Kugihiki flush saw',d:'No-set Japanese saw for trimming pegs and plugs.',cuts:{cross:.6},acc:.4,kerf:.01,cap:2.5,m:{t:'flush'}},
 {id:'azebiki',n:'Azebiki saw',d:'Curved-edge pull saw that starts cuts mid-panel.',cuts:{cross:.6,rip:.6},acc:.5,kerf:.02,cap:3,m:{t:'pull',len:5,h:2.4,dbl:1}},
 {id:'ryoba300',n:'Ryoba 300 mm',d:'Big double-edged pull saw for breakdown.',cuts:{cross:1.3,rip:1.35},acc:.7,kerf:.04,m:{t:'pull',len:12,h:5,dbl:1}},
 {id:'compass',n:'Compass saw',d:'Tapered blade for interior curves.',cuts:{curve:.55,cross:.45},acc:1.2,kerf:.05,maxT:1.6,m:{t:'keyhole'}},
 {id:'jeweler',n:'Jeweler’s saw',d:'Tiny frame and blade for inlay and fretwork.',cuts:{curve:.3,cross:.2},acc:.3,kerf:.01,maxT:.3,m:{t:'frame',k:'fret',s:.6}},
 {id:'turning',n:'Turning saw',d:'Small bow saw with a rotating blade for curves in thick stock.',cuts:{curve:.7,cross:.6},acc:1.1,kerf:.04,maxT:1.75,m:{t:'frame',k:'bow',s:.6}},
 {id:'dtrip',n:'Rip dovetail saw',d:'Rip-filed backsaw for dovetails and tenon cheeks.',cuts:{rip:1,cross:.5},acc:.35,kerf:.02,maxT:1.25,m:{t:'back',len:9,h:2}},
 {id:'cordcirc',n:'Cordless circular saw',d:'6½″ blade on a battery.',pw:1,cuts:{cross:.95,rip:.95},acc:.55,kerf:.09,minL:8,m:{t:'circ',c:'yellow'}},
 {id:'worm',n:'Worm-drive circular saw',d:'Heavy torque, long reach.',pw:1,cuts:{cross:1.15,rip:1.2},acc:.6,kerf:.1,minL:10,m:{t:'circ',c:'red'}},
 {id:'compactcirc',n:'Compact circular saw',d:'4½″ blade for thin stock.',pw:1,cuts:{cross:.8,rip:.8},acc:.5,kerf:.07,minL:6,maxT:1.6,m:{t:'circ',c:'green'}},
 {id:'multi',n:'Oscillating multi-tool',d:'Plunge-cuts anywhere and slices through nails.',pw:1,cuts:{cross:.35,curve:.2},acc:.9,kerf:.04,cap:2.5,metal:1,m:{t:'multi'}},
 {id:'cordjig',n:'Cordless jigsaw',d:'Battery jigsaw for curves anywhere.',pw:1,cuts:{curve:.95,cross:.7,rip:.65},acc:1,kerf:.06,maxT:1.5,m:{t:'jig',c:'yellow'}},
 {id:'cordrecip',n:'Cordless recip saw',d:'One-handed demolition saw.',pw:1,cuts:{cross:.9,curve:.3},acc:2,kerf:.07,metal:1,m:{t:'recip',c:'yellow'}},
 {id:'jobsite',n:'Jobsite table saw',d:'Portable 10″ saw with a rack-and-pinion fence.',pw:1,cuts:{rip:1.05},acc:.1,kerf:.125,minL:8,m:{t:'table',s:.85}},
 {id:'hybrid',n:'Hybrid table saw',d:'Heavier trunnions, smoother rips.',pw:1,cuts:{rip:1.15},acc:.07,kerf:.125,minL:8,m:{t:'table'}},
 {id:'sled',n:'Table saw + crosscut sled',d:'Sled for dead-square crosscuts and miters; rips too.',pw:1,cuts:{cross:1,rip:1.2},acc:.05,kerf:.125,minL:4,cap:18,angles:1,m:{t:'table',sled:1}},
 {id:'radial',n:'Radial arm saw',d:'Overhead arm. Crosscuts and miters up to 16″.',pw:1,cuts:{cross:1.1,rip:.8},acc:.1,kerf:.125,cap:16,minL:6,angles:1,m:{t:'radial'}},
 {id:'panelsaw',n:'Vertical panel saw',d:'Wall-frame saw for sheet goods.',pw:1,cuts:{cross:1,rip:1},acc:.08,kerf:.1,minL:12,m:{t:'panel2'}},
 {id:'band9',n:'Benchtop band saw',d:'9″ saw. Curves, small rips, 3½″ resaw.',pw:1,cuts:{curve:1,rip:.8,cross:.7,resaw:.6},acc:.5,kerf:.04,maxT:3.5,m:{t:'band',s:.7}},
 {id:'chainsaw',n:'Chainsaw',d:'Breaks down logs and slabs. Very rough.',pw:1,cuts:{cross:2,rip:1.6},acc:3.5,kerf:.3,minL:10,m:{t:'chainsaw'}},
 {id:'flooring',n:'Flooring saw',d:'Portable chop saw sized for boards to 4½″.',pw:1,cuts:{cross:1},acc:.1,kerf:.08,cap:4.5,minL:4,angles:1,m:{t:'miter'}},
 {id:'scroll21',n:'21″ scroll saw',d:'Deep throat, variable speed. Fine curves in 2″ stock.',pw:1,cuts:{curve:1.15,cross:.7},acc:.2,kerf:.02,maxT:2,m:{t:'scroll'}}
);
DRILLS.push(
 {id:'impact',n:'Impact driver',d:'Hex-shank bits to 1/2″. Fast, a little rough.',max:.5,speed:1.3,wob:.02,m:'impact'},
 {id:'hammer',n:'Hammer drill (no hammer)',d:'Corded, high torque. Bits to 1½″.',max:1.5,speed:1.2,wob:.015,m:'hammerd'},
 {id:'rightangle',n:'Right-angle drill',d:'Fits where nothing else will. To 1¼″.',max:1.25,speed:.9,wob:.02,m:'rightangle'},
 {id:'benchpress',n:'Benchtop drill press',d:'Square holes, bits to 2″.',max:2,speed:1.3,wob:0,m:'press',s:.65},
 {id:'guide',n:'Portable drill guide',d:'Rails that hold a hand drill square. To 1″.',max:1,speed:.9,wob:.004,m:'dguide'}
);
[['7/64″ twist','twist',.109],['9/64″ twist','twist',.14],['5/32″ twist','twist',.156],['7/32″ twist','twist',.219],['1/8″ brad-point','brad',.125],['3/16″ brad-point','brad',.1875],['5/16″ brad-point','brad',.3125],['5/8″ brad-point','brad',.625],['3/4″ brad-point','brad',.75],
 ['3/8″ spade','spade',.375],['5/8″ spade','spade',.625],['7/8″ spade','spade',.875],['5/8″ Forstner','forstner',.625],['7/8″ Forstner','forstner',.875],['1 1/8″ Forstner','forstner',1.125],['1 1/4″ Forstner','forstner',1.25],['1 3/4″ Forstner','forstner',1.75],['2 1/8″ Forstner','forstner',2.125],
 ['1/2″ auger','auger',.5],['1 1/4″ auger','auger',1.25],['2″ hole saw','holesaw',2],['2 1/4″ hole saw','holesaw',2.25],['3 1/2″ hole saw','holesaw',3.5],['1/2″ plug cutter','plug',.5],['#8 countersink-pilot','csink',.5],['Pocket-hole step bit','pocket',.375],['1″ multi-spur','forstner',1]
].forEach(([n,t,d])=>BITS.push({n,t,d}));
DEPTHS.push(['2″',2],['3″',3]);
const ROUTERS=[
 {id:'trim',n:'Trim router',d:'Palm router. Bits up to 3/8″ radius.',max:.375,speed:1,acc:.9,m:'trimr'},
 {id:'plunge',n:'Plunge router',d:'2¼ hp. Any bit, any edge.',max:1,speed:1.2,acc:.8,m:'plunger'},
 {id:'rtable',n:'Router table',d:'Router under a table with a fence. Steady and safe for small parts.',max:1,speed:1.4,acc:.6,m:'rtable'}
];
const RBITS=[['1/16″ edge-easing','round',.0625],['1/8″ roundover','round',.125],['1/4″ roundover','round',.25],['3/8″ roundover','round',.375],['1/2″ roundover','round',.5],
 ['1/8″ chamfer','chamfer',.125],['1/4″ chamfer','chamfer',.25],['3/8″ chamfer','chamfer',.375],['1/2″ chamfer','chamfer',.5],['1/4″ cove','cove',.25],['3/8″ cove','cove',.375],['1/2″ cove','cove',.5]].map(([n,t,r])=>({n,t,r}));
const CHISELS=[
 {id:'b14',n:'1/4″ bench chisel',d:'For narrow mortises and dovetail pins.',w:.25,fit:1,m:{t:'chisel',w:.25}},
 {id:'b38',n:'3/8″ bench chisel',d:'Everyday joinery size.',w:.375,fit:1,m:{t:'chisel',w:.375}},
 {id:'b12',n:'1/2″ bench chisel',d:'The workhorse.',w:.5,fit:1.01,m:{t:'chisel',w:.5}},
 {id:'b34',n:'3/4″ bench chisel',d:'Paring tenon cheeks and chamfers.',w:.75,fit:1.01,m:{t:'chisel',w:.75}},
 {id:'b1',n:'1″ bench chisel',d:'Wide paring and chamfering.',w:1,fit:1,m:{t:'chisel',w:1}},
 {id:'m14',n:'1/4″ mortise chisel',d:'Heavy chisel you strike with a mallet.',w:.25,fit:1.03,m:{t:'chisel',w:.25,mortise:1}},
 {id:'m38',n:'3/8″ mortise chisel',d:'Chops mortises for 3/4″–1¼″ stock.',w:.375,fit:1.03,m:{t:'chisel',w:.375,mortise:1}},
 {id:'paring',n:'1″ paring chisel',d:'Long and thin for delicate cleanup.',w:1,fit:1.02,m:{t:'chisel',w:1,long:1}},
 {id:'skew',n:'1/2″ skew chisel',d:'Reaches into dovetail corners.',w:.5,fit:1.02,m:{t:'chisel',w:.5,skew:1}},
 {id:'fish',n:'1/2″ fishtail chisel',d:'Flared tip for tight half-blind dovetails.',w:.5,fit:1.02,m:{t:'chisel',w:.5,fish:1}},
 {id:'corner',n:'3/8″ corner chisel',d:'Squares round router mortises.',w:.375,fit:1,m:{t:'chisel',w:.375,corner:1}}
];
const CLAMPS=[
 {id:'bar24',n:'24″ bar clamp',d:'The everyday glue-up clamp.',span:22,pr:1,m:{t:'barclamp',len:24}},
 {id:'bar36',n:'36″ bar clamp',d:'Longer reach for panels.',span:34,pr:1,m:{t:'barclamp',len:36}},
 {id:'pipe',n:'48″ pipe clamp',d:'Fixtures on 3/4″ black pipe. Huge pressure.',span:46,pr:1.05,m:{t:'pipeclamp'}},
 {id:'parallel',n:'36″ parallel clamp',d:'Big flat jaws keep glue-ups square.',span:34,pr:1.08,m:{t:'parallel'}},
 {id:'f12',n:'12″ F-clamp',d:'Quick, strong, everywhere.',span:10,pr:.95,m:{t:'fclamp'}},
 {id:'quick',n:'12″ quick-grip clamp',d:'One-handed. Light pressure.',span:10,pr:.85,m:{t:'quickgrip'}},
 {id:'c6',n:'6″ C-clamp',d:'Screw clamp for small parts.',span:6,pr:.95,m:{t:'cclamp'}},
 {id:'spring',n:'2″ spring clamp',d:'Light pressure for small glue-ups.',span:2,pr:.7,m:{t:'springclamp'}},
 {id:'handscrew',n:'10″ hand screw',d:'Wooden jaws that grip angled parts.',span:8,pr:.95,m:{t:'handscrew'}},
 {id:'band',n:'Band clamp',d:'Strap with corners. Made for frames and boxes.',span:80,pr:.9,frame:1,m:{t:'bandclamp'}},
 {id:'corner',n:'Corner clamp',d:'Holds two parts at exactly 90°.',span:4,pr:.9,corner:1,m:{t:'cornerclamp'}}
];
JOINS.push(
 {id:'pu',n:'Polyurethane glue',d:'Foaming, waterproof, fills small gaps.',long:.95,end:.42,cure:6,clamp:1,gap:.15,out:1,hw:'polyurethane glue',m:{t:'bottle',c:0xb58b3b}},
 {id:'contact',n:'Contact cement',d:'Instant bond for veneer and laminate. No clamps.',long:.6,end:.25,cure:1,m:{t:'can2'}},
 {id:'hotmelt',n:'Hot-melt glue',d:'Fast tacking for jigs and prototypes.',long:.35,end:.2,cure:.3,m:{t:'hotglue'}},
 {id:'lhide',n:'Liquid hide glue',d:'Long open time, reversible with heat.',long:.88,end:.3,cure:6,clamp:1,rev:1,m:{t:'bottle',c:0x6b4a2a}},
 {id:'resin',n:'Plastic resin glue',d:'Rigid, waterproof, no creep. Mix with water.',long:1,end:.38,cure:8,clamp:1,out:1,m:{t:'can2',c:0xd9d2c3}},
 {id:'staple',n:'Crown staples + glue',d:'1/4″ crown staples. Backs and bottoms.',long:.9,end:.58,head:.04,kind:'staple',cure:1,m:{t:'staple'}},
 {id:'ring',n:'Ring-shank nails',d:'Barbed shanks that don’t back out.',long:.8,end:.78,head:.12,kind:'nail',cure:.4,nails:1,out:1,m:{t:'nail',s:1.1}},
 {id:'cut',n:'Cut nails',d:'Square, tapered, historic. Clinch-tight.',long:.75,end:.72,head:.1,kind:'nail',cure:.4,nails:1,m:{t:'nail',s:1,sq:1}},
 {id:'trim',n:'Trim-head screws',d:'Tiny heads that hide like finish nails.',long:.95,end:.86,head:.08,kind:'screw',cure:.8,m:{t:'screw',c:0x9a7a52}},
 {id:'lag',n:'Lag screws',d:'Hex-head 1/4″ lags for heavy frames.',long:.95,end:.92,head:.22,kind:'bolt',cure:1,out:1,m:{t:'bolt'}},
 {id:'carriage',n:'Carriage bolts',d:'Through-bolted with washer and nut.',long:1,end:.95,head:.25,kind:'bolt',cure:1.2,out:1,m:{t:'bolt',round:1}},
 {id:'insert',n:'Threaded inserts + bolts',d:'Knock-down joints you can take apart.',long:.9,end:.88,head:.2,kind:'bolt',cure:1,m:{t:'insert'}},
 {id:'cam',n:'Cam locks',d:'Flat-pack style knock-down fittings.',long:.75,end:.75,head:.3,kind:'cam',cure:.8,m:{t:'cam'}},
 {id:'spline',n:'Splined miter',d:'Thin keys across a miter corner. Strong and decorative.',long:.9,end:.92,cure:5,clamp:1,joinery:1,m:{t:'spline'}},
 {id:'bowtie',n:'Bowtie keys',d:'Butterfly keys across a joint or a crack.',long:1,end:.8,cure:5,clamp:1,joinery:1,m:{t:'bowtie'}},
 {id:'bridle',n:'Bridle joint',d:'Open mortise and tenon at a corner.',long:.85,end:.96,cure:5,clamp:1,joinery:1,corner:1,m:{t:'bridle'}},
 {id:'tg',n:'Tongue and groove',d:'Interlocking edges for panels and backs.',long:1,end:.6,cure:4,clamp:1,joinery:1,m:{t:'tg'}},
 {id:'dado',n:'Dado and rabbet',d:'Shelves housed in grooves. The bookcase joint.',long:.9,end:.9,cure:4,clamp:1,joinery:1,m:{t:'dado'}},
 {id:'sdove',n:'Sliding dovetail',d:'Locks a shelf or leg mechanically.',long:.9,end:1,cure:5,clamp:1,joinery:1,m:{t:'sdove'}},
 {id:'drawbore',n:'Drawbored M&T',d:'Offset peg pulls the tenon tight — no clamps needed.',long:.85,end:1,cure:4,joinery:1,m:{t:'mt',peg:1}},
 {id:'gblock',n:'Glue blocks',d:'Small triangular blocks reinforcing an inside corner.',long:.95,end:.6,cure:4,clamp:1,m:{t:'gblock'}},
 {id:'mending',n:'Mending plates',d:'Flat steel plates screwed across a joint.',long:.8,end:.75,head:.4,kind:'plate',cure:.8,out:1,m:{t:'plate'}}
);
Object.assign(FINISH,{
 tung:{n:'Pure tung oil',note:'Food-safe once cured',col:[.86,.74,.58],str:.36,rough:.45,cc:.3,food:1},
 blo:{n:'Boiled linseed oil',note:'Amber glow, slow cure',col:[.82,.66,.46],str:.42,rough:.5,cc:.22},
 woil:{n:'Walnut oil',note:'Food-safe salad-bowl oil',col:[.88,.78,.62],str:.34,rough:.5,cc:.2,food:1},
 paste:{n:'Paste wax',note:'Soft hand-rubbed sheen',col:[.94,.88,.78],str:.22,rough:.42,cc:.25,food:1},
 wbsatin:{n:'Water-based poly, satin',note:'Clear, non-yellowing topcoat',col:[.98,.97,.95],str:.15,rough:.4,cc:.5,top:1},
 obsatin:{n:'Oil-based poly, satin',note:'Warm, durable topcoat',col:[.95,.88,.76],str:.2,rough:.4,cc:.55,top:1},
 wipe:{n:'Wipe-on poly',note:'Thin coats, no brush marks',col:[.96,.9,.8],str:.18,rough:.3,cc:.75,top:1},
 lacquer:{n:'Spray lacquer',note:'Fast, glassy',col:[.97,.94,.88],str:.16,rough:.2,cc:.95,top:1},
 epoxycoat:{n:'Epoxy flood coat',note:'Thick, glass-like, waterproof',col:[.96,.9,.8],str:.2,rough:.08,cc:1,top:1,out:1},
 gelcherry:{n:'Cherry gel stain',note:'Even color on blotchy woods',col:[.66,.34,.22],str:.6,rough:.6,cc:.1},
 redmahog:{n:'Red mahogany stain',note:'Warm red-brown',col:[.56,.27,.18],str:.6,rough:.6,cc:.08},
 earlyam:{n:'Early American stain',note:'Classic medium brown',col:[.6,.42,.26],str:.58,rough:.6,cc:.08},
 pickle:{n:'Pickling white',note:'Whitewash that lets grain show',col:[1,.98,.94],str:.45,rough:.65,cc:.05,white:1},
 ebonize:{n:'Ebonizing solution',note:'Iron & vinegar: black on tannin-rich oak and walnut',col:[.14,.13,.13],str:.75,rough:.65,cc:.05,tannin:1},
 mustard:{n:'Milk paint, mustard',note:'Two coats to cover',col:[.78,.62,.24],str:.7,rough:.82,cc:0,paint:1},
 charcoal:{n:'Chalk paint, charcoal',note:'Two coats to cover',col:[.24,.24,.25],str:.7,rough:.86,cc:0,paint:1},
 deckstain:{n:'Exterior deck stain, cedar tone',note:'Outdoor penetrating stain',col:[.72,.44,.26],str:.6,rough:.6,cc:.06,out:1},
 shou:{n:'Shou sugi ban (charred)',note:'Torch-charred surface. Weatherproof.',col:[.08,.07,.07],str:.95,rough:.95,cc:0,out:1,char:1}
});
BURNS.push(
 {id:'skew',n:'Skew tip',d:'Knife-edge for crisp outlines.',r:.025,dark:1,m:'pen'},
 {id:'ball',n:'Ball tip',d:'Smooth, even lines for curves.',r:.05,dark:.9,m:'pen'},
 {id:'spoon',n:'Spoon shader',d:'Broad soft shading.',r:.12,dark:.35,m:'pen'},
 {id:'mini',n:'Mini ball tip',d:'Fine detail and stippling.',r:.02,dark:.95,m:'pen'},
 {id:'arrow',n:'Arrow brand',d:'Branding iron. Click to stamp.',stamp:'arrow',r:.04,dark:.95,m:'brand'},
 {id:'sun',n:'Sun brand',d:'Branding iron. Click to stamp.',stamp:'sun',r:.04,dark:.95,m:'brand'},
 {id:'mtn',n:'Mountain brand',d:'Branding iron. Click to stamp.',stamp:'mtn',r:.04,dark:.95,m:'brand'}
);
PRYS.push(
 {id:'nippers',n:'End nippers',d:'Bites nail heads and pulls them clean.',speed:1.1,dmg:.12,m:'pincers'},
 {id:'pincers',n:'Nail-puller pincers',d:'Rolls nails out with little marring.',speed:1,dmg:.1,m:'pincers'},
 {id:'minibar',n:'Mini pry bar',d:'Small and gentle for trim.',speed:1,dmg:.12,m:'flatbar',s:.6},
 {id:'crow',n:'36″ crowbar',d:'Maximum leverage. Splits things.',speed:2.1,dmg:.38,m:'wrecking',s:1.3},
 {id:'deadblow',n:'Dead-blow hammer',d:'Shot-filled head. Taps dry joints apart without damage.',speed:.9,dmg:.03,soft:1,m:'mallet'}
);
SANDERS.push(
 {id:'sheet',n:'Folded sandpaper',d:'A quarter sheet folded in thirds. Follows any shape.',rate:.8,m:'sheet'},
 {id:'stick',n:'Sanding stick',d:'Paper on a stick for edges and inside curves.',rate:.8,edges:1,m:'sstick'},
 {id:'profile',n:'Profile sander',d:'Shaped pads for coves and roundovers.',rate:1.3,pw:1,edges:1,m:'detail'},
 {id:'ros6',n:'6″ random-orbit sander',d:'Bigger pad, faster flattening.',rate:4.2,pw:1,m:'ros'},
 {id:'spindle',n:'Oscillating spindle sander',d:'Machine for fairing curves and holes.',rate:3,pw:1,edges:1,m:'spindle'},
 {id:'disc',n:'12″ disc sander',d:'Trues ends and miters. 120 grit and coarser.',rate:4,pw:1,edges:1,maxGrit:120,m:'discs'},
 {id:'beltdisc',n:'Belt/disc combo sander',d:'Belt for faces, disc for ends. To 150 grit.',rate:4.5,pw:1,edges:1,maxGrit:150,m:'beltdisc'},
 {id:'drumdrill',n:'Sanding drum in a drill',d:'Cheap curve fairing.',rate:2,pw:1,edges:1,m:'drumdrill'},
 {id:'flap',n:'Flap disc',d:'Angle-grinder disc. Shapes fast, gouges easily.',rate:3,pw:1,maxGrit:120,gouge:1,m:'flap'}
);
PLANES.push(
 {id:'lajack',n:'Low-angle jack plane',d:'Bevel-up jack. Great on end grain and figure.',depth:1/32,smooth:.82,end:1,modes:['face','edge'],m:{t:'hplane',len:15,low:0}},
 {id:'no3',n:'No. 3 smoothing plane',d:'Small smoother for small parts.',depth:1/64,smooth:.87,modes:['face','edge'],m:{t:'hplane',len:8}},
 {id:'scrub',n:'Scrub plane',d:'Cambered iron. Hogs off weathering and cup fast.',depth:1/16,smooth:.5,modes:['face'],scrub:1,m:{t:'hplane',len:10.5,w:.7}},
 {id:'shoulder',n:'Shoulder plane',d:'Trims tenons and rabbets to fit.',depth:1/64,smooth:.8,end:1,modes:['edge'],m:{t:'shoulder'}},
 {id:'spoke',n:'Spokeshave',d:'Fairs curved edges and rounds corners.',depth:1/64,smooth:.82,modes:['edge'],curve:1,m:{t:'spoke'}},
 {id:'jointerm',n:'6″ jointer (machine)',d:'Flattens faces and squares edges. 8″ and longer.',depth:1/32,smooth:.76,pw:1,minL:8,modes:['face','edge'],m:{t:'jointerm'}}
);
const HAND=[{id:'hand',n:'Work gloves',d:'Grab, move, turn and stack parts on the bench.',m:'hand'}];
