/* Layer Shift — data: machine catalog, materials, models, tools, Ender-2 build manual */
(function(g){
'use strict';
const LS=g.LS=g.LS||{};
const slug=s=>s.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');

/* ================= COLORS ================= */
LS.COLORS={r:['Red','#e03b3b'],b:['Blue','#3b7be0'],w:['White','#eeeeee'],k:['Black','#25282e'],g:['Green','#3bbf6b'],o:['Orange','#f28a30'],p:['Purple','#8e5bd6'],y:['Yellow','#f2d230'],s:['Grey','#8a9099'],c:['Clear','#cfe8f0'],n:['Natural','#e7dcc4'],d:['Gold','#d4af37'],v:['Silver','#c0c4cc'],h:['Pink','#f08ab8'],t:['Teal','#2bb5a6']};
LS.colorHex=n=>{for(const k in LS.COLORS)if(LS.COLORS[k][0]===n)return LS.COLORS[k][1];return '#888888'};

/* ================= MACHINE CATALOG ================= */
// group header: #key|Label|engine|sub   rows: name|kin-or-flag|XxYxZ|price
const RAW=`
#fdm|Material extrusion — FDM / FFF|fdm
Creality Ender-2 (kit)|bed,kit|150x150x200|130
Bambu Lab A1|bed|256x256x256|399
Bambu Lab P1S|corexy,enc|256x256x256|599
Bambu Lab P2S|corexy,enc|256x256x256|799
Bambu Lab H2D|corexy,enc,hi|350x320x325|1899
Bambu Lab A2L|bed|300x300x300|999
Prusa CORE One|corexy,enc|250x220x270|1049
Prusa CORE One L|corexy,enc|300x300x330|1799
Creality K2 Plus|corexy,enc,hi|350x350x350|1199
Flashforge Adventurer 5M|corexy,enc|220x220x220|299
Flashforge AD5X|corexy,enc|220x220x220|349
QIDI Q2|corexy,enc|270x270x256|499
Anycubic Kobra X|bed|250x250x260|429
Prusa XL|corexy|360x360x360|2000
UltiMaker S5|bed,enc,hi|330x240x300|6000
#other|Other & emerging extrusion / hybrid (generic class machines)|fdm
Pellet-extrusion printer (generic)|pellet,floor|600x600x600|18000
Direct-ink-writing paste printer (generic)|paste|200x200x150|4000
Bioprinter (generic)|bio|120x80x60|9000
Continuous-fiber printer (generic)|cf,enc|330x270x200|9000
Gantry concrete construction printer (generic)|concrete,floor|4000x4000x2500|90000
#resin|Vat photopolymerization — SLA / DLP / MSLA|resin
Elegoo Saturn 4 Ultra 16K|msla|218x123x220|329
Elegoo Mars 5|msla|143x89x150|199
Elegoo Mars 5 Ultra|msla|153x77x165|279
Elegoo Mars 3|msla|143x89x175|199
Anycubic Photon Mono 4|msla|153x77x165|219
Creality Halot R6|msla|218x123x260|349
Formlabs Form 4|msla,pro|200x125x210|4499
Formlabs Form 3+|sla,pro|145x145x185|3750
Phrozen Sonic Mighty 8K|msla|218x123x235|699
Asiga MAX|dlp,pro|119x67x75|6500
ETEC Envision One|dlp,pro|96x54x100|30000
Volumetric / tomographic printer (research)|volumetric|50x50x50|60000
#sls|Powder bed fusion — polymer (SLS / MJF)|powder|polymer
Formlabs Fuse 1+ 30W|sls|165x165x300|22000
Sinterit Lisa|sls|110x160x245|12000
Sinterit Lisa X|sls|130x180x330|18000
Sinterit Nils 480|sls|200x200x330|20000
Sintratec S2|sls|140x140x145|25000
Raise3D RMS220|sls|220x220x300|30000
3D Systems SLS 380|sls,ind|381x330x460|180000
3D Systems SLS 300|sls,ind|381x330x460|150000
EOS Formiga P 110 Velocis|sls,ind|200x250x330|200000
HP Jet Fusion 5200|mjf,ind|380x284x380|300000
HP Jet Fusion 4200|mjf,ind|380x284x380|250000
#lpbf|Powder bed fusion — metal (LPBF / EBM)|powder|metal
Xact Metal XM200C|lpbf|127x127x127|110000
Farsoon FS271M|lpbf,ind|275x275x320|250000
EOS M 290|lpbf,ind|250x250x325|500000
EOS M 400-4|lpbf,ind|400x400x400|1200000
Nikon SLM 280|lpbf,ind|280x280x365|700000
Nikon SLM NXG XII 600|lpbf,ind|600x600x600|2500000
Renishaw RenAM 500Q|lpbf,ind|250x250x350|600000
Trumpf TruPrint 3000|lpbf,ind|300x300x400|650000
3D Systems DMP Flex 350|lpbf,ind|275x275x420|700000
Velo3D Sapphire|lpbf,ind|315x315x400|1500000
GE Additive Arcam EBM Spectra L|ebm,ind|350x350x430|1800000
#binder|Binder jetting|binder
HP Metal Jet S100|metal|430x309x140|400000
Desktop Metal Production System P1|metal|490x380x260|600000
Desktop Metal Shop System|metal|350x220x200|120000
ExOne Innovent X|metal|160x65x65|130000
ExOne X25Pro|metal|400x250x250|500000
ExOne M-Flex|metal|400x250x250|600000
Digital Metal DM P2500|metal|203x180x69|350000
voxeljet VX1000|sand|1000x600x500|400000
3D Systems ProJet CJP 860Pro|gypsum|508x381x229|90000
#jet|Material jetting (PolyJet / MJP / NPJ / wax)|jet
Stratasys J850 Prime|poly|490x390x200|300000
Stratasys J826 Prime|poly|255x252x200|200000
Stratasys J850 Pro|poly|490x390x200|250000
Stratasys J850 Core|poly|490x390x200|220000
Stratasys J850 Digital Anatomy|poly|490x390x200|330000
Stratasys J850 TechStyle|poly|490x390x200|330000
Stratasys Objet30 Prime|poly|294x192x148|50000
Mimaki 3DUJ-553|poly|508x508x300|280000
XJet Carmel 1400|npj|500x280x200|500000
Wax drop-on-demand (3D Systems MJP)|wax|294x211x144|120000
#ded|Directed energy deposition|ded
AddUp Magic 800|laser|800x800x800|1000000
Norsk Titanium RPD|plasma|900x700x600|2000000
Prima Additive Laser Next 214|laser|2100x1400x750|900000
Addilan P1200-4x (WAAM)|waam|1200x800x800|350000
Addilan 1000-5X (WAAM)|waam|1000x1000x800|450000
Optomec LENS 860|laser|900x1500x900|600000
DMG Mori Lasertec DED hybrid|hybrid|1000x1000x800|1200000
Sciaky EBAM 300|ebeam|5800x1200x1200|2500000
Cold spray cell (generic)|coldspray|600x600x400|350000
#sheet|Sheet lamination (LOM / UAM)|sheet
Fabrisonic SonicLayer 7200|uam|1800x1800x900|900000
Fabrisonic SonicLayer R200|uam|508x305x152|250000
Mcor / Solido-class paper LOM|lom|256x169x150|40000
#cnc1|CNC router — desktop / hobby|cnc|hobby
Genmitsu 3018-PRO|g|300x180x45|250
Genmitsu 3018-PROVer V2|g|300x180x45|350
Genmitsu 3030-PROVer Ultra|g|300x300x75|550
Genmitsu 4040-PRO|g|400x400x78|600
FoxAlien Masuter 3S|g|300x300x60|400
FoxAlien Masuter Pro|g|300x300x60|450
FoxAlien XE-PRO|g|400x400x60|700
Twotrees TTC450 Ultra|g|450x450x75|500
NYMOLABS NBS-6040|g|600x400x80|900
BobsCNC Evolution 4|g|600x600x80|1100
#cnc2|CNC router — benchtop / prosumer|cnc|pro
Carbide 3D Shapeoko 5 Pro|g|838x838x100|3500
Carbide 3D Shapeoko 4|g|838x838x100|2200
Onefinity Woodworker X-35|g|816x816x133|2500
Onefinity Journeyman X-50|g|1219x816x133|3000
Onefinity Apprentice|g|450x450x100|995
Sienci LongMill MK2.5|g|800x800x114|1800
Inventables X-Carve|g|750x750x90|1500
Carbide 3D Nomad 3|g,enc|200x200x76|3400
Axiom Precision Iconic 8|g|1000x1000x120|4000
Makera Carvera|g,enc,atc|300x200x140|2500
#cnc3|CNC router — mid-range 4x4 / 4x8 production|cnc|mid
Avid CNC PRO 4848|g|1219x1219x150|9000
Avid CNC PRO 4896|g|1219x2438x150|12000
Laguna Swift 4x4|g|1219x1219x150|11000
Laguna SmartShop|g,atc|1219x2438x200|22000
ShopBot Desktop MAX|g|1000x600x150|9000
ShopBot PRSalpha|g|1219x2438x200|20000
Next Wave Shark|g|1219x1219x150|7000
Camaster Stinger|g|1219x2438x200|18000
MakerMade M2|g|1219x2438x100|4500
ShopSabre Pro|g,atc|1219x2438x200|25000
#cnc4|CNC router — industrial ATC / nesting|cnc|ind
Biesse Rover A|g,atc|1500x3000x300|120000
Biesse Klever|g,atc|1500x3000x300|100000
MultiCam 5000 Series|g,atc|1500x3000x250|90000
MultiCam 7000 Series|g,atc|2000x4000x300|160000
Thermwood Model 43|g,atc|1500x3000x300|110000
ShopSabre Industrial Series|g,atc|1500x3000x250|75000
AXYZ Woodworker|g,atc|1500x3000x250|95000
Techno LC series|g,atc|1500x3000x250|60000
Homag Centateq|g,atc|1500x3000x300|130000
SCM Morbidelli|g,atc|1500x3000x300|130000
Blue Elephant ELECNC-1325 ATC|g,atc|1300x2500x200|18000
#cnc5|CNC router — 5-axis|cnc|ax5
Laguna SmartShop 5-axis|g,atc|1219x2438x300|150000
Thermwood Model 77|g,atc|3000x1500x600|400000
Biesse Rover B|g,atc|1500x3000x400|200000
MultiCam 5-axis|g,atc|1500x3000x450|250000
Blue Elephant ELECNC-1325 5-axis|g,atc|1300x2500x300|80000
STYLECNC STM1325-5A|g,atc|1300x2500x300|107000
BCAMCNC BCM1325D-5|g,atc|1300x2500x300|60000
BCAMCNC BCM2550DL-5|g,atc|2500x5000x400|120000
CMS Poseidon (stone)|g,atc|2000x3000x500|300000
#cnc6|CNC router — handheld & portable|cnc|hand
Shaper Origin|hand|600x600x43|2899
Shaper Origin + Workstation|hand|600x600x43|3500
Shaper BenchPilot|hand|600x600x43|4400
OpenBuilds MiniMill|g|300x300x80|1100
Maslow 4x8|g|1219x2438x50|650
#cutter|Cricut — cutting machines|cutter
Cricut Maker 4|maker|305x610x2|399
Cricut Explore 5|explore|305x610x2|199
Cricut Explore 4|explore|305x610x2|199
Cricut Joy 2|joy|114x600x1|99
Cricut Joy Xtra|joy|203x600x1|179
Cricut Venture|venture|610x3600x2|999
Cricut Maker 3|maker|305x610x2|299
Cricut Joy|joy|114x600x1|149
#press|Cricut — heat presses & specialty presses|press
Cricut Autopress|auto|381x305x30|999
Cricut EasyPress 3 (12x10)|ep|305x254x20|250
Cricut EasyPress 3 (9x9)|ep|229x229x20|200
Cricut EasyPress SE|ep|229x229x20|200
Cricut EasyPress Mini|mini|80x80x20|70
Cricut Mug Press|mug|90x90x20|200
Cricut Hat Press|hat|150x100x20|160
`;
LS.GROUPS=[];LS.MACHINES=[];
(function(){
 let grp=null;
 RAW.split('\n').forEach(line=>{
  line=line.trim();if(!line)return;
  if(line[0]==='#'){const p=line.slice(1).split('|');grp={key:p[0],label:p[1],eng:p[2],sub:p[3]||''};LS.GROUPS.push(grp);return}
  const p=line.split('|'),flags=(p[1]||'').split(','),v=p[2].split('x').map(Number);
  const eng=grp.eng,kin=flags.includes('corexy')?'corexy':'bed';
  const m={id:slug(p[0]),name:p[0],grp:grp.key,grpLabel:grp.label,eng,sub:grp.sub,flags,vol:v,price:+p[3],kit:flags.includes('kit'),
   enc:flags.includes('enc'),floor:Math.max(v[0],v[1],v[2])>=450&&eng!=='cnc'||(eng==='cnc'&&+p[3]>8000)||flags.includes('floor'),kin,approx:true};
  // process-specific defaults
  if(eng==='fdm'){
   const hi=flags.includes('hi'),pellet=flags.includes('pellet'),paste=flags.includes('paste')||flags.includes('bio')||flags.includes('concrete');
   m.variant=pellet?'pellet':paste?(flags.includes('bio')?'bio':flags.includes('concrete')?'concrete':'paste'):flags.includes('cf')?'cf':'fff';
   m.tMax=m.name.includes('Ender-2')?260:hi?350:m.enc?300:m.price>1500?300:260;m.bedMax=m.name.includes('Ender-2')?100:hi?120:100;
   m.vmax=m.name.includes('Ender-2')?100:m.price>1000?300:200;m.accel=m.name.includes('Ender-2')?500:m.price>1000?5000:2500;m.nozzle=.4;m.fil=1.75;
   m.hardened=m.price>1000;m.ams=m.name.includes('H2D')||m.name.includes('P2S')||m.name.includes('A1')||m.name.includes('K2')||m.name.includes('AD5X')||m.name.includes('Kobra X');
   if(paste){m.nozzle=1.2;m.fil=0;m.tMax=80;m.bedMax=40}
   if(pellet){m.nozzle=1.5;m.fil=0;m.tMax=300;m.vmax=100;m.accel=1000}
   if(m.variant==='concrete'){m.nozzle=25;m.vmax=100}
  }
  if(eng==='cnc'){m.rig={hobby:1,pro:2,mid:3,ind:4,ax5:5,hand:2}[grp.sub]||1;m.spindleW={hobby:200,pro:1000,mid:5000,ind:12000,ax5:15000,hand:720}[grp.sub];m.rpmMax={hobby:10000,pro:25000,mid:24000,ind:24000,ax5:24000,hand:26000}[grp.sub];m.feedMax={hobby:1500,pro:5000,mid:15000,ind:30000,ax5:30000,hand:1500}[grp.sub];m.atc=flags.includes('atc');m.axes=grp.sub==='ax5'?5:3;m.hand=grp.sub==='hand'}
  if(!m.sub&&['binder','jet','ded','sheet','cutter','press'].includes(eng))m.sub=flags[0]||'';
  LS.MACHINES.push(m);
 });
})();
LS.machine=id=>LS.MACHINES.find(m=>m.id===id);
LS.ENDER=LS.MACHINES[0];

/* ================= MATERIALS ================= */
LS.MATS=[];
const M=LS.MATS;
function add(o){o.id=slug(o.cat+'-'+o.name);M.push(o);return o}
// ---- FDM filaments: name,nozzle,bed,enc,abr,dry,flex,$/kg,density,diff,colors
[['PLA',200,60,0,0,1,0,20,1.24,1,'rbwkgoyshtc'],['PLA+',215,60,0,0,1,0,23,1.24,1,'rbwkgoys'],['Silk PLA',215,60,0,0,1,0,26,1.25,2,'dvhbpr'],['Matte PLA',210,60,0,0,1,0,24,1.24,1,'kwsrbg'],
 ['Galaxy / sparkle PLA',210,60,0,0,1,0,27,1.25,2,'kbp'],['Rainbow PLA',205,60,0,0,1,0,25,1.24,1,'o'],['Wood-fill PLA',200,55,0,0,1,0,32,1.2,2,'n'],['Marble PLA',205,60,0,0,1,0,28,1.25,2,'s'],
 ['Glow-in-the-dark PLA',205,60,0,1,1,0,30,1.25,2,'g'],['Metal-fill PLA (bronze)',205,60,0,1,1,0,45,3.2,3,'d'],['Metal-fill PLA (copper)',205,60,0,1,1,0,45,3.0,3,'o'],['Metal-fill PLA (stainless)',205,60,0,1,1,0,48,3.5,3,'v'],
 ['PLA-CF',220,60,0,1,1,0,38,1.3,3,'k'],['Tough PLA',215,60,0,0,1,0,28,1.24,2,'kws'],['High-speed PLA',225,60,0,0,1,0,24,1.25,1,'kwrb'],['Transparent PLA',205,60,0,0,1,0,26,1.24,2,'c'],
 ['Conductive PLA',215,60,0,1,1,0,70,1.3,4,'k'],['Magnetic PLA',210,60,0,1,1,0,60,1.8,3,'s'],['Recycled PLA',200,60,0,0,1,0,22,1.24,2,'g'],['Cork-fill PLA',210,60,0,0,1,0,35,1.2,2,'n'],
 ['PETG',235,80,0,0,2,0,24,1.27,2,'rbwkgoyspct'],['PETG-CF',255,80,0,1,2,0,45,1.3,3,'k'],['PETG-GF',250,80,0,1,2,0,40,1.35,3,'k'],['Transparent PETG',235,80,0,0,2,0,26,1.27,2,'c'],['PCTG',250,80,0,0,2,0,35,1.23,3,'c'],
 ['ABS',245,100,2,0,1,0,22,1.04,3,'kwrbg'],['ABS-CF',255,100,2,1,1,0,45,1.1,4,'k'],['ABS-GF',250,100,2,1,1,0,40,1.12,4,'k'],['ESD-safe ABS',250,100,2,1,1,0,70,1.1,4,'k'],
 ['ASA',250,100,2,0,1,0,28,1.07,3,'kwsrb'],['ASA-CF',260,100,2,1,1,0,50,1.12,4,'k'],['PC (polycarbonate)',270,110,2,0,3,0,45,1.2,4,'ck'],['PC-ABS',265,105,2,0,2,0,40,1.15,4,'k'],['PC-CF',280,110,2,1,3,0,70,1.25,5,'k'],
 ['PA6 (nylon 6)',260,90,2,0,3,0,42,1.14,4,'nk'],['PA12 (nylon 12)',250,80,2,0,2,0,55,1.01,4,'nk'],['PA66',270,95,2,0,3,0,55,1.14,4,'n'],['PA6-CF',280,90,2,1,3,0,68,1.2,5,'k'],
 ['PA12-CF',270,90,2,1,2,0,75,1.1,4,'k'],['PA6-GF',275,90,2,1,3,0,58,1.3,4,'k'],['PPA-CF',300,110,2,1,3,0,110,1.2,5,'k'],['PET-CF',270,80,1,1,2,0,50,1.35,3,'k'],
 ['TPU 95A',225,50,0,0,2,2,32,1.21,3,'kwrbn'],['TPU 85A',225,50,0,0,2,3,36,1.2,4,'kn'],['TPU 70A',215,45,0,0,2,3,45,1.15,5,'kn'],['TPE',230,50,0,0,2,3,38,1.1,4,'k'],['TPC (flexible copolyester)',240,70,0,0,2,2,55,1.2,4,'k'],
 ['PVA (water-soluble support)',190,60,0,0,3,0,70,1.23,4,'n'],['BVOH (support)',210,60,0,0,3,0,95,1.2,4,'n'],['HIPS (dissolvable support)',240,100,2,0,1,0,28,1.04,3,'wn'],['Breakaway support',230,70,0,0,2,0,60,1.1,3,'w'],
 ['PP (polypropylene)',230,90,1,0,1,1,45,0.9,5,'n'],['PP-GF',240,90,1,1,1,0,60,1.1,5,'n'],['HDPE',240,90,1,0,1,1,50,0.95,5,'n'],['POM (acetal)',225,100,2,0,1,0,60,1.4,5,'wk'],
 ['PVDF',260,110,2,0,2,0,160,1.78,5,'n'],['PPS-CF',320,120,2,1,2,0,180,1.4,5,'k'],['PEEK',400,130,2,0,3,0,450,1.3,5,'n'],['PEEK-CF',400,130,2,1,3,0,520,1.4,5,'k'],
 ['PEKK',360,130,2,0,3,0,420,1.3,5,'n'],['PEI (ULTEM 1010)',380,150,2,0,3,0,380,1.27,5,'n'],['PEI/PC (ULTEM 9085)',350,140,2,0,3,0,330,1.34,5,'n'],['PPSU',360,140,2,0,3,0,300,1.29,5,'n']
].forEach(r=>add({cat:'Filament',eng:'fdm',var:'fff',name:r[0],tn:r[1],tb:r[2],enc:r[3],abr:r[4],dry:r[5],flex:r[6],price:r[7],dens:r[8],diff:r[9],cols:r[10].split('').map(c=>LS.COLORS[c][0]),pack:'1 kg spool',unit:'g',amt:1000}));
// continuous fiber reinforcements
[['Continuous carbon fiber (1K tow)',60],['Continuous fiberglass (tow)',35],['Continuous Kevlar (tow)',70]].forEach(r=>add({cat:'Filament',eng:'fdm',var:'cf',name:r[0],tn:0,tb:0,enc:0,abr:1,dry:1,flex:0,price:r[1]*8,dens:1.5,diff:4,cols:['Black'],pack:'150 cc spool',unit:'g',amt:150,note:'Needs a continuous-fiber printer and a nylon matrix.'}));
// pellets
[['ABS pellets',245,100,2,10],['PETG pellets',235,80,0,9],['PLA pellets',200,60,0,7],['PP-GF pellets',240,90,1,12],['TPU pellets',225,50,0,14],['Recycled PET-G pellets',230,80,0,6],['ASA-CF pellets',260,100,2,20]].forEach(r=>add({cat:'Pellets',eng:'fdm',var:'pellet',name:r[0],tn:r[1],tb:r[2],enc:r[3],abr:r[0].includes('CF')||r[0].includes('GF')?1:0,dry:2,flex:0,price:r[4],dens:1.1,diff:3,cols:['Natural'],pack:'25 kg bag',unit:'g',amt:25000}));
// pastes
[['Terracotta clay (soft-extrusion)',22],['Porcelain slip-clay',30],['Silicone (2-part cartridge)',45],['Chocolate (tempered)',18],['Alginate bio-ink',160],['GelMA bio-ink',380],['Collagen bio-ink',420],['Epoxy paste (structural)',60],['Printable mortar (fine)',2],['Geopolymer concrete mix',1.5]].forEach(r=>{
 const conc=/mortar|concrete|Geopolymer/.test(r[0]),bio=/bio-ink/.test(r[0]);
 add({cat:'Paste / bio / concrete',eng:'fdm',var:conc?'concrete':bio?'bio':'paste',name:r[0],tn:bio?30:20,tb:bio?25:20,enc:0,abr:conc?1:0,dry:0,flex:0,price:r[1],dens:conc?2.2:1.1,diff:4,cols:['Natural'],pack:conc?'25 kg bag':'cartridge',unit:'g',amt:conc?25000:300})});
// ---- resins: name,exposure s,layer µm,wash,cure min,visc,$/L,tags
[['Standard resin',2.5,50,'ipa',5,2,28,''],['ABS-like resin',2.8,50,'ipa',6,2,32,''],['Water-washable resin',3.0,50,'water',5,2,30,''],['Plant-based resin',3.0,50,'ipa',5,2,34,''],['Tough resin',3.5,50,'ipa',10,3,45,'tough'],
 ['Flexible 70A resin',6,50,'ipa',10,3,60,'flex'],['Elastic 50A resin',5,50,'ipa',12,3,150,'flex'],['Castable wax-like resin',3.2,50,'ipa',3,2,80,'cast'],['Jewelry castable resin',2.5,25,'ipa',3,2,120,'cast'],
 ['Dental model resin',2.2,50,'ipa',5,2,70,'dental'],['Dental surgical-guide resin (biocompatible)',5,50,'ipa',20,3,180,'bio,dental'],['Dental crown resin (permanent)',4,50,'ipa',20,3,260,'bio,dental'],['Denture-base resin',4,50,'ipa',20,3,240,'bio,dental'],
 ['Clear resin',3.0,50,'ipa',6,2,35,'clear'],['High-temp resin (HDT ~238°C)',5,50,'ipa',30,4,220,'hot'],['Ceramic-filled resin',7,50,'ipa',20,5,160,'abr'],['Rigid 10K (glass-filled)',5,50,'ipa',20,4,200,'abr'],
 ['Engineering nylon-like resin',4,50,'ipa',15,3,110,'tough'],['Draft resin (100 µm)',1.8,100,'ipa',4,2,55,''],['Fast-cure resin',1.6,50,'ipa',4,2,38,''],['Silicone-like 40A resin',6,50,'ipa',12,3,190,'flex'],['ESD-safe resin',4,50,'ipa',15,3,170,''],
 ['Flame-retardant resin',4.5,50,'ipa',20,3,210,''],['Biocompatible Class I resin',4.5,50,'ipa',20,3,230,'bio'],['Durable (PP-like) resin',3.5,50,'ipa',8,3,70,'tough'],['8K miniatures resin',2.2,30,'ipa',5,2,45,''],['Translucent red resin',2.8,50,'ipa',5,2,36,'clear'],
 ['Volumetric photopolymer (low-viscosity)',0.1,0,'ipa',4,1,200,'volumetric']].forEach(r=>add({cat:'Resin',eng:'resin',name:r[0],expo:r[1],layer:r[2],wash:r[3],cure:r[4],visc:r[5],price:r[6],tags:r[7],cols:['Grey','White','Black','Clear'].slice(0,/clear|Clear|Translucent|Volumetric/.test(r[0])?1:3),pack:'1 L bottle',unit:'ml',amt:1000,dens:1.1,diff:Math.min(5,r[5])}));
// ---- polymer powders: name,proc,fuse°C,layer µm,atm,refresh%,$/kg
[['PA12 (SLS)','sls',172,100,'n2',30,60],['PA11 (SLS)','sls',185,100,'n2',30,95],['PA12-GB glass-bead (SLS)','sls',172,100,'n2',50,70],['PA12-CF (SLS)','sls',175,100,'n2',50,130],['Alumide (aluminium-filled PA12)','sls',172,100,'n2',100,85],
 ['TPU 90A powder (SLS)','sls',130,100,'n2',50,120],['PP powder (SLS)','sls',140,100,'n2',50,70],['PEKK powder (SLS)','sls',300,100,'n2',100,500],['PA12 (HP 3D HR PA12 – MJF)','mjf',170,80,'air',20,65],['PA11 (HP 3D HR PA11 – MJF)','mjf',185,80,'air',20,110],
 ['PA12 glass beads (MJF)','mjf',170,80,'air',20,70],['TPU01 (MJF)','mjf',130,80,'air',20,130],['Polystyrene casting powder (SLS)','sls',90,100,'air',100,60]].forEach(r=>add({cat:'Polymer powder',eng:'powder',sub:'polymer',proc:r[1],name:r[0],tfuse:r[2],layer:r[3],atm:r[4],refresh:r[5],price:r[6],cols:['Natural','Grey','Black'].slice(0,r[1]==='mjf'?2:1),pack:'10 kg bag',unit:'g',amt:10000,dens:1.0,diff:4}));
// ---- metal powders: name,proc,laserW,scan mm/s,layer µm,atm,$/kg,density
[['316L stainless steel','lpbf',200,900,30,'argon',90,7.9],['17-4PH stainless steel','lpbf',250,900,40,'argon',95,7.8],['15-5PH stainless steel','lpbf',250,900,40,'argon',100,7.8],['Maraging steel MS1 (18Ni300)','lpbf',285,960,40,'argon',140,8.0],
 ['H13 tool steel','lpbf',300,800,40,'argon',130,7.8],['Ti-6Al-4V Grade 5','lpbf',280,1200,30,'argon',320,4.4],['Ti-6Al-4V ELI Grade 23','lpbf',280,1200,30,'argon',380,4.4],['CP-Ti Grade 2','lpbf',250,1000,30,'argon',300,4.5],
 ['AlSi10Mg','lpbf',370,1300,30,'argon',75,2.7],['AlSi7Mg0.6','lpbf',370,1300,30,'argon',80,2.7],['Scalmalloy (Al-Mg-Sc)','lpbf',370,1300,30,'argon',260,2.7],['Inconel 718','lpbf',285,960,40,'argon',180,8.2],
 ['Inconel 625','lpbf',285,960,40,'argon',170,8.4],['Hastelloy X','lpbf',285,960,40,'argon',200,8.2],['CoCrMo (ASTM F75)','lpbf',200,800,30,'argon',210,8.3],['CuCr1Zr copper alloy','lpbf',500,700,30,'argon',210,8.9],
 ['Pure copper','lpbf',500,600,30,'argon',150,8.9],['Tungsten','lpbf',400,400,30,'argon',320,19.3],['Niobium C103','lpbf',400,500,30,'argon',900,8.8],['Ti-6Al-4V (EBM)','ebm',3000,4000,50,'vacuum',250,4.4],['Inconel 718 (EBM)','ebm',3000,4000,50,'vacuum',200,8.2]]
 .forEach(r=>add({cat:'Metal powder (PBF)',eng:'powder',sub:'metal',proc:r[1],name:r[0],laser:r[2],scan:r[3],layer:r[4],atm:r[5],price:r[6],dens:r[7],cols:['Silver'],pack:'20 kg canister',unit:'g',amt:20000,diff:5,hazard:/Ti|Al|Sc|Niobium/.test(r[0])?'reactive powder':''}));
// ---- binder jetting
[['316L metal powder (binder jet)','metal',50,95],['17-4PH metal powder (binder jet)','metal',50,100],['Inconel 625 powder (binder jet)','metal',50,180],['Ti-6Al-4V powder (binder jet)','metal',50,320],['Tungsten-carbide / cobalt (binder jet)','metal',30,200],
 ['Silica foundry sand','sand',280,6],['Chromite sand','sand',280,20],['Ceramic (cerabeads) sand','sand',280,35],['Full-colour gypsum powder','gypsum',100,25],['Alumina ceramic powder','ceramic',50,60],['Zirconia ceramic powder','ceramic',50,120]]
 .forEach(r=>add({cat:'Binder-jet powder',eng:'binder',sub:r[1],name:r[0],layer:r[2],price:r[3],cols:r[1]==='gypsum'?['White']:['Natural'],pack:'25 kg bag',unit:'g',amt:25000,dens:r[1]==='metal'?7.8:1.6,diff:4}));
[['Aqueous metal binder (cartridge)','metal',160],['Furan sand binder + catalyst','sand',60],['Phenolic sand binder','sand',70],['Water-based colour binder set (CMYK)','gypsum',300],['Ceramic binder (aqueous)','ceramic',140]]
 .forEach(r=>add({cat:'Binder fluid',eng:'binder',sub:r[1],name:r[0],price:r[2],cols:['Clear'],pack:'1 L cartridge',unit:'ml',amt:1000,isBinder:true,dens:1,diff:2}));
// ---- material jetting
[['VeroWhitePlus (rigid)','model',150],['VeroBlackPlus (rigid)','model',150],['VeroCyan / Magenta / Yellow','model',170],['VeroClear (transparent)','model',170],['VeroPureWhite','model',160],['VeroUltra White','model',190],
 ['Agilus30 (rubber-like)','model',200],['TangoPlus (flexible, transparent)','model',200],['Rigur (polypropylene-like)','model',180],['Durus (flexible white)','model',180],['Digital ABS Plus','model',210],['High-temp (RGD525)','model',230],
 ['MED610 (biocompatible clear)','model',400],['Bone Matrix (anatomy)','model',350],['SUP706 (water-jet support)','support',130],['SUP705 (support)','support',120],['VisiJet M3 Crystal (MJP)','model',220],['VisiJet M3 X (MJP)','model',240],
 ['Wax support (MJP)','support',90],['Castable wax (MJP)','model',180],['XJet stainless-steel nanoparticle ink','model',900],['XJet alumina ceramic ink','model',600],['XJet zirconia ceramic ink','model',700],['Mimaki UV full-colour ink set','model',250]]
 .forEach(r=>add({cat:'Jetting resin / ink',eng:'jet',sub:r[1],name:r[0],price:r[2],cols:/Cyan|Mimaki|Pure|Ultra/.test(r[0])?['White','Blue']:['White'],pack:'3.6 kg cartridge',unit:'g',amt:3600,dens:1.15,diff:3}));
// ---- DED feedstock
[['Ti-6Al-4V wire (1.0 mm)','wire',220],['316L wire ER316LSi (1.2 mm)','wire',18],['308LSi wire (1.2 mm)','wire',16],['ER70S-6 mild-steel wire (1.2 mm)','wire',4],['ER4043 aluminium wire (1.2 mm)','wire',12],['ER5356 aluminium wire (1.2 mm)','wire',13],
 ['Inconel 625 wire (1.2 mm)','wire',110],['Invar 36 wire','wire',90],['CuAl8 bronze wire','wire',35],['Ti-6Al-4V powder (DED)','powder',260],['316L powder (DED)','powder',70],['Inconel 718 powder (DED)','powder',160],['Stellite 6 cladding powder','powder',120],['Cold-spray aluminium powder','powder',45],['Cold-spray copper powder','powder',40]]
 .forEach(r=>add({cat:'DED feedstock',eng:'ded',sub:r[1],name:r[0],price:r[2],cols:['Silver'],pack:r[1]==='wire'?'15 kg spool':'10 kg canister',unit:'g',amt:r[1]==='wire'?15000:10000,dens:7,diff:4}));
// ---- sheet stock
[['A4 copy paper (80 gsm)','lom',2],['PVC film sheet','lom',20],['Aluminium 3003 foil','uam',45],['Copper 110 foil','uam',60],['Titanium foil (Gr 1)','uam',250],['Stainless 304 foil','uam',70],['Plastic acetate film','lom',12]]
 .forEach(r=>add({cat:'Sheet stock',eng:'sheet',sub:r[1],name:r[0],price:r[2],cols:['Natural'],pack:'sheet stack / roll',unit:'sheets',amt:500,dens:1,diff:3}));
// ---- CNC stock: name,class,chip mm/tooth @6mm,Vc m/min,rig needed,$/block,abrasive
[['Pine (softwood)','wood',.12,300,1,12],['Poplar','wood',.12,300,1,16],['Hard maple','wood',.10,280,1,40],['White oak','wood',.10,280,1,45],['Black walnut','wood',.10,280,1,60],['Cherry','wood',.10,280,1,50],['Baltic birch plywood 12 mm','wood',.11,280,1,55],
 ['MDF 18 mm','wood',.12,300,1,30,1],['Hardboard','wood',.12,300,1,10],['Bamboo plywood','wood',.10,260,1,70],['Cedar','wood',.12,300,1,25],['Basswood','wood',.12,300,1,18],['Balsa sheet','wood',.15,300,1,8],
 ['XPS foam (blue)','foam',.3,600,1,15],['HD urethane tooling board','foam',.2,500,1,120],['PVC foam board','plastic',.18,400,1,35],['HDPE sheet','plastic',.15,350,1,50],['UHMW-PE','plastic',.15,300,1,70],['Delrin / acetal','plastic',.1,300,1,80],
 ['Cast acrylic','plastic',.09,250,1,60],['Polycarbonate sheet','plastic',.08,250,1,75],['Nylon 6 block','plastic',.1,250,2,90],['Machinable wax','wax',.2,400,1,40],['Corian-type solid surface','plastic',.07,300,2,110,1],['FR4 / G10 laminate','composite',.04,150,3,90,1],['Carbon-fibre plate','composite',.03,150,3,200,1],
 ['Aluminium 6061','metal',.02,250,2,60],['Aluminium 7075','metal',.018,220,3,110],['Aluminium 5052 sheet','metal',.02,250,2,50],['Brass C360','metal',.02,150,3,95],['Copper C110','metal',.015,150,3,120],['Mild steel 1018','steel',.015,100,4,60],['Stainless steel 304','steel',.01,60,4,120],
 ['Titanium Grade 5','steel',.008,40,5,420],['Inconel 718','steel',.006,30,5,600],['Soapstone','stone',.04,120,3,80,1],['Granite slab','stone',.02,60,4,300,1],['Marble slab','stone',.03,90,4,250,1]]
 .forEach(r=>add({cat:'CNC stock',eng:'cnc',cls:r[1],chip:r[2],vc:r[3],rig:r[4],name:r[0],price:r[5],abr:r[6]||0,cols:['Natural'],pack:'blank / sheet',unit:'pcs',amt:10,dens:1,diff:r[4]}));
// ---- cutter stock: name,blade,force g,$/sheet
[['Permanent adhesive vinyl','fine',200,2],['Removable adhesive vinyl','fine',180,2],['Glitter vinyl','deep',300,4],['Holographic vinyl','fine',230,4],['Smart Vinyl (no mat)','fine',200,3],['Window cling','fine',180,3],['Sticker paper (printable)','fine',130,1.5],
 ['Cardstock 65 lb','fine',210,.5],['Heavy cardstock 110 lb','deep',330,1],['Construction paper','fine',120,.2],['Poster board','deep',300,1.5],['Vellum','fine',140,1.5],['Glitter cardstock','deep',300,1.5],['Kraft board','deep',320,1.5],
 ['Felt','rotary',0,2],['Cotton fabric (bonded)','rotary',0,3],['Denim (bonded)','rotary',0,4],['Faux leather','deep',320,5],['Genuine leather (2 oz)','deep',380,12],['Balsa wood 1/32"','knife',0,4],['Basswood 1/16"','knife',0,5],
 ['Chipboard 1 mm','knife',0,3],['Craft foam','deep',250,2],['Acetate / stencil film','deep',300,2],['Copper foil sheet','fine',200,6],['Magnet sheet','deep',330,6],['Cork sheet','deep',320,5],['Infusible Ink transfer sheet','fine',200,6],['Cut-and-score cardstock (scoring wheel)','score',0,1]]
 .forEach(r=>add({cat:'Cutting stock',eng:'cutter',blade:r[1],force:r[2],name:r[0],price:r[3],cols:['White'],pack:'12x12 in sheets (10)',unit:'sheets',amt:10,dens:1,diff:r[1]==='knife'?4:r[1]==='rotary'?3:1}));
// ---- press materials: name,°C,sec,pressure(l/m/h),$
[['Iron-on vinyl (HTV, standard)',160,30,'m',3],['Glitter HTV',160,30,'m',4],['Flock HTV',150,20,'h',4],['Foil HTV',150,25,'m',4],['Puff HTV',150,25,'l',4],['Infusible Ink sheet (cotton-poly blank)',190,40,'m',6],['Sublimation transfer paper',195,60,'m',4],
 ['DTF transfer film',150,15,'m',5],['Screen-print transfers',160,15,'m',5],['Heat-transfer vinyl for hats',155,25,'m',4],['Infusible Ink mug wrap',190,180,'m',6]]
 .forEach(r=>add({cat:'Heat transfer',eng:'press',temp:r[1],time:r[2],pres:r[3],name:r[0],price:r[4],cols:['White'],pack:'pack',unit:'sheets',amt:10,dens:1,diff:2}));
LS.MATS.forEach((m,i)=>{m.idx=i});
LS.mat=id=>LS.MATS.find(m=>m.id===id);
LS.MAT_CATS=[...new Set(LS.MATS.map(m=>m.cat))];

/* compatibility of a material with a machine -> {ok, why[], warn[]} */
LS.compat=function(mc,mt){
 const why=[],warn=[];
 const eng=mc.eng;
 if(mt.eng!==eng)return{ok:false,why:['Not for this machine type'],warn};
 if(eng==='fdm'){
  if(mt.var!==mc.variant&&!(mt.var==='fff'&&mc.variant==='cf'))why.push('Needs a '+mt.var+' feed system');
  if(mt.var==='cf'&&mc.variant!=='cf')why.push('Needs a continuous-fiber toolhead');
  if(mt.tn>mc.tMax&&mt.var!=='cf')why.push('Needs '+mt.tn+'°C nozzle (max '+mc.tMax+'°C)');
  if(mt.tb>mc.bedMax)why.push('Needs '+mt.tb+'°C bed (max '+mc.bedMax+'°C)');
  if(mt.enc===2&&!mc.enc)warn.push('Warps without an enclosure');
  if(mt.abr&&!mc.hardened)warn.push('Abrasive: wears a brass nozzle quickly');
  if(mt.flex>=3&&mc.name.includes('Ender-2'))warn.push('Very soft TPU is tough on a Bowden extruder');
 }else if(eng==='powder'){
  if(mt.sub!==mc.sub)why.push(mt.sub==='metal'?'Metal powder needs an LPBF/EBM machine':'Polymer powder needs SLS/MJF');
  else if(mt.proc==='mjf'&&!mc.flags.includes('mjf'))why.push('HP MJF-specific powder');
  else if(mt.proc==='sls'&&mc.flags.includes('mjf'))why.push('SLS powder, MJF needs HP-qualified powder');
  else if(mt.proc==='ebm'&&!mc.flags.includes('ebm'))why.push('Needs an electron-beam machine');
  else if(mt.proc==='lpbf'&&mc.flags.includes('ebm'))why.push('Laser powder, EBM needs EBM-grade powder');
 }else if(eng==='binder'){
  if(mt.sub!==mc.sub)why.push('Needs a '+mt.sub+' binder-jet system');
 }else if(eng==='jet'){
  if(mc.sub==='npj'&&!/XJet/.test(mt.name))why.push('NanoParticle Jetting uses XJet inks');
  if(mc.sub==='wax'&&!/wax|Wax/.test(mt.name))why.push('Wax printer needs wax materials');
  if(mc.sub==='poly'&&/XJet|Wax|wax|VisiJet/.test(mt.name)&&!/Mimaki/.test(mc.name))why.push('Different jetting platform');
  if(/Mimaki/.test(mc.name)&&!/Mimaki/.test(mt.name)&&mt.sub!=='support')why.push('Mimaki uses its own UV inks');
 }else if(eng==='ded'){
  if(mc.sub==='waam'&&mt.sub!=='wire')why.push('Arc/wire process needs wire');
  if(mc.sub==='plasma'&&mt.sub!=='wire')why.push('Plasma system uses wire');
  if(mc.sub==='ebeam'&&mt.sub!=='wire')why.push('E-beam system uses wire');
  if(mc.sub==='coldspray'&&!/Cold-spray/.test(mt.name))why.push('Cold spray needs cold-spray powder');
  if((mc.sub==='laser'||mc.sub==='hybrid')&&mt.sub==='wire'&&!/AddUp/.test(mc.name))warn.push('Laser wire feed head required');
 }else if(eng==='sheet'){
  if(mc.sub!==mt.sub)why.push('This sheet process uses '+(mt.sub==='lom'?'paper/plastic':'metal foil'));
 }else if(eng==='cnc'){
  if(mt.rig>mc.rig)why.push('Needs a stiffer machine (rigidity '+mt.rig+')');
  if(mt.cls==='steel'&&mc.rig<4)why.push('Steel needs an industrial machine');
  if(mt.cls==='stone'&&mc.rig<3)why.push('Stone needs a mid-range or better router');
  if(mt.cls==='metal'&&mc.rig<2)why.push('Hobby routers can only scratch aluminium');
  if(mt.abr)warn.push('Abrasive: wears bits fast, dust hazard');
 }else if(eng==='cutter'){
  const bl={maker:['fine','deep','knife','rotary','score'],explore:['fine','deep','score'],joy:['fine'],venture:['fine','deep']}[mc.sub]||['fine'];
  if(!bl.includes(mt.blade))why.push('Needs a '+mt.blade+' blade this machine cannot use');
  if(mc.sub==='joy'&&mt.force>250)why.push('Joy cannot cut this thick');
 }else if(eng==='press'){
  if(mc.sub==='mug'&&!/mug/i.test(mt.name))why.push('Mug press only presses mug wraps');
  if(mc.sub==='hat'&&!/hat/i.test(mt.name))why.push('Hat press only presses hat transfers');
  if((mc.sub==='ep'||mc.sub==='auto'||mc.sub==='mini')&&/mug/i.test(mt.name))why.push('Needs a mug press');
 }
 return{ok:!why.length,why,warn}};

/* ================= 3D MODELS (shared by slicer & visuals) ================= */
// type 'ext' polygon(s) extruded; 'rev' revolve radius r(z) with wall; 'sph','tor'
const circ=(r,n,cx,cy)=>{const p=[];for(let i=0;i<n;i++){const a=i/n*Math.PI*2;p.push([(cx||0)+Math.cos(a)*r,(cy||0)+Math.sin(a)*r])}return p};
const rect=(w,d,cx,cy)=>[[(cx||0)-w/2,(cy||0)-d/2],[(cx||0)+w/2,(cy||0)-d/2],[(cx||0)+w/2,(cy||0)+d/2],[(cx||0)-w/2,(cy||0)+d/2]];
function gearPoly(teeth,ro,ri){const p=[];for(let k=0;k<teeth;k++){const a=k/teeth*Math.PI*2,w=Math.PI*2/teeth;[[ri,a],[ro,a+w*.18],[ro,a+w*.5],[ri,a+w*.68]].forEach(q=>p.push([Math.cos(q[1])*q[0],Math.sin(q[1])*q[0]]))}return p}
LS.MODELS={
 cube:{name:'Calibration cube 20 mm',h:20,fdm:1,type:'ext',polys:()=>[rect(20,20)],blurb:'The classic. Tests dimensional accuracy and layer quality.'},
 square:{name:'First-layer test square',h:.2,fdm:1,type:'ext',polys:()=>[rect(60,60)],blurb:'One layer only. Judge your bed leveling.',firstLayer:true},
 cyl:{name:'Cylinder 30 × 30 mm',h:30,type:'ext',polys:()=>[circ(15,48)],blurb:'Round walls. Tests X/Y motion.'},
 tube:{name:'Tube 30 mm OD',h:30,type:'ext',polys:()=>[circ(15,48),circ(11,48).reverse()],blurb:'Thin walls; tests shell and flow.'},
 vase:{name:'Vase',h:50,type:'rev',r:z=>13+6*Math.sin(z/50*Math.PI*1.3),wall:1.6,blurb:'Smooth curves; few infill layers.'},
 cone:{name:'Cone',h:30,type:'rev',r:z=>14*(1-z/30)+.4,wall:0,blurb:'Tests cooling on shrinking layers.'},
 sphere:{name:'Sphere 30 mm',h:30,type:'rev',r:z=>Math.sqrt(Math.max(.01,225-(z-15)*(z-15))),wall:0,blurb:'Overhang test — gets steep near the equator.'},
 gear:{name:'Spur gear (16 teeth)',h:8,type:'ext',polys:()=>[gearPoly(16,18,15),circ(4,24).reverse()],blurb:'Detailed outline with a bore.'},
 bracket:{name:'L-bracket with holes',h:6,type:'ext',polys:()=>[[[-25,-15],[25,-15],[25,0],[-10,0],[-10,25],[-25,25]],circ(3,20,-17,10).reverse(),circ(3,20,17,-7.5).reverse()],blurb:'Functional part, tests hole accuracy.'},
 stand:{name:'Phone stand (profile)',h:60,type:'ext',polys:()=>[[[-35,-5],[35,-5],[35,5],[-35,5]],],blurb:'Simple slab. Quick strength-oriented print.'},
 bar:{name:'Tensile test bar',h:4,type:'ext',polys:()=>[[[-40,-3],[-20,-3],[-18,-6],[-12,-6],[-10,-3],[10,-3],[12,-6],[18,-6],[20,-3],[40,-3],[40,3],[20,3],[18,6],[12,6],[10,3],[-10,3],[-12,6],[-18,6],[-20,3],[-40,3]]],blurb:'Dog-bone for strength testing.'},
 torus:{name:'Torus ring',h:12,type:'tor',R:14,rr:6,blurb:'Round overhangs, a good cooling test.'},
 tower:{name:'Temperature tower',h:50,fdm:1,type:'ext',polys:()=>[rect(20,14)],tempTower:true,blurb:'Steps down 5 °C every 10 mm — find the best temperature.'}
};
LS.MODEL_IDS=Object.keys(LS.MODELS);
/* cross-section at height z (mm) -> array of polygons (outer CCW, holes CW) */
LS.section=function(id,z){
 const m=LS.MODELS[id];
 if(m.type==='ext')return m.polys().map(p=>p.map(q=>q.slice()));
 if(m.type==='rev'){const r=m.r(z);const out=[circ(r,Math.max(24,Math.round(r*3)))];if(m.wall&&r>m.wall+.5)out.push(circ(r-m.wall,Math.max(24,Math.round(r*3))).reverse());return out}
 if(m.type==='tor'){const dz=z-m.rr;if(Math.abs(dz)>=m.rr)return[];const w=Math.sqrt(m.rr*m.rr-dz*dz);return[circ(m.R+w,56),circ(m.R-w,56).reverse()]}
 return[]};
LS.polyArea=p=>{let a=0;for(let i=0;i<p.length;i++){const q=p[(i+1)%p.length];a+=p[i][0]*q[1]-q[0]*p[i][1]}return a/2};
LS.modelMass=(id,infill)=>{const m=LS.MODELS[id];let v=0,steps=Math.max(1,Math.round(m.h/1));for(let i=0;i<steps;i++){const s=LS.section(id,(i+.5)*m.h/steps);let a=0;s.forEach(p=>a+=LS.polyArea(p));v+=Math.abs(a)*m.h/steps}return v*(0.35+0.65*(infill==null?.2:infill))/1000}; // cm3

/* ================= TOOLS & PARTS (Ender-2 build) ================= */
LS.TOOLS={hex15:'1.5 mm hex key',hex2:'2 mm hex key',hex25:'2.5 mm hex key',hex3:'3 mm hex key',sp8:'8 mm spanner',sp10:'10 mm spanner',phil:'Phillips screwdriver',cutters:'Flush cutters',calipers:'Digital calipers',square:'Engineer\'s square',multi:'Multimeter',paper:'A4 paper (80 gsm)',pliers:'Needle-nose pliers',ruler:'Steel ruler',marker:'Marker pen',gauge:'Belt tension gauge (Hz)'};
LS.PARTS={
 base:'Printer base (pre-assembled)',yrail:'Y-axis linear rail',ycar:'Y carriage plate with V-wheels',ymotor:'Y-axis stepper (NEMA 17)',ybelt:'Y-axis GT2 belt + idler',bed:'Heated bed (150×150) + glass',bedknob:'Leveling springs + knobs (×4)',
 zup:'Z upright column',zmotor:'Z-axis stepper motor',zscrew:'T8 lead screw + coupler',xbeam:'X-axis beam + Z carriage',xmotor:'X-axis stepper motor',xbelt:'X-axis GT2 belt + tensioner',
 extruder:'Bowden extruder (geared)',hotend:'Hotend (heat block, nozzle, heater, thermistor)',duct:'Fan duct + 4010 part-cooling fan',endstops:'Limit switches (X, Y, Z)',psu:'24 V power supply',board:'Mainboard (32-bit, TMC2209)',lcd:'LCD controller + knob',
 wiring:'Labelled cable set + ties',holder:'Material rack (spool holder)',spool:'Starter spool PLA',xz:'XZ-axis gantry kit (pre-assembled)',tube:'Material (Bowden) tube',handle:'Top handle',
 // decoys
 d_m3:'M3×8 bolts (wrong for this)',d_idler:'Spare idler pulley (not needed here)',d_ptfe:'Spare PTFE liner',d_psu12:'12 V supply (wrong voltage!)',d_belt2:'GT2 belt, 6 mm — spare (wrong length)',d_nema:'NEMA 23 motor (too large)',d_ender5:'Dual-Z coupler set (other model)',d_glass:'Mirror tile 200 mm (wrong size)',d_fan:'12 V 4010 fan (wrong voltage)',d_nozzle:'0.8 mm nozzle (spare)',d_sd:'SD card reader (spare)',d_rod:'8 mm smooth rod (not used)'};
// visibility ids used by the 3D model
LS.PART_VIS=['base','yrail','ycar','ymotor','ybelt','bed','bedknob','zup','zmotor','zscrew','xbeam','xmotor','xbelt','extruder','hotend','duct','endstops','psu','board','lcd','wiring','holder','spool','tube','handle'];
/* connector -> socket (wiring step) */
LS.SOCKETS=['X-motor','Y-motor','Z-motor','E-motor','X-endstop','Y-endstop','Z-endstop','Hotend heater','Hotend thermistor','Bed heater','Bed thermistor','Part fan','Hotend fan','LCD','PSU 24 V'];

/* ---- action helpers ---- */
const A={
 info:(text,btn)=>({k:'info',text,btn:btn||'Understood'}),
 check:(label,items)=>({k:'check',label,items}),
 part:(label,ans,decoys,vis)=>({k:'part',label,ans,decoys,vis}),
 fasten:(label,tool,n,cond,vis)=>({k:'fasten',label,tool,n,cond,vis}),
 tension:(label,key,lo,hi,unit,hint,vis)=>({k:'tension',label,key,lo,hi,unit,hint,vis}),
 plug:(label,pairs)=>({k:'plug',label,pairs}),
 measure:(label,key,tol,hint)=>({k:'measure',label,key,tol,hint}),
 cmd:(label,test,hint,cmds)=>({k:'cmd',label,test,hint,cmds}),
 level:()=>({k:'level'}),
 choose:(label,opts,ans,onWrong)=>({k:'choose',label,opts,ans,onWrong}),
 wait:(label,sec)=>({k:'wait',label,sec}),
 slice:(label,model,opts)=>({k:'slice',label,model,opts}),
 inspect:(label)=>({k:'inspect',label})
};
LS.A=A;

/* ================= ENDER-2 BUILD MANUAL ================= */
LS.ENDER_STEPS=[
 {t:'Safety & workspace',txt:'Clear a stable bench, good light, ESD-safe mat. Unplug everything. Never power the printer while assembling.',acts:[
   A.check('Workspace checklist',['Bench is stable and flat','Power cord NOT connected','Good lighting and a parts tray','Eye protection / cutters within reach']),
   A.check('Count the hardware bags against the packing list',['Aluminium extrusions & plates (3)','Stepper motors (4)','Belts, pulleys & V-wheels','Electronics box (PSU, board, LCD)','Hotend kit, extruder, fan duct','Bag of M3/M4/M5 screws, T-nuts, ties','Spool holder & PLA starter spool'])]},
 {t:'1 · Unpack & inspect the kit',txt:'The Ender-2 ships mostly pre-assembled: a base with the Y-axis, bed, power supply and mainboard, plus a separate XZ-axis gantry kit, screen, material rack, handle and a bag of screws. Check everything before you start.',acts:[
   A.check('Check the box against the parts list',['Printer base (pre-assembled: Y axis, heated bed, PSU, mainboard)','XZ-axis kit (pre-assembled Z column, X beam, extruder, hotend)','Screen kit + ribbon cable','Material rack, material (Bowden) tube and sample filament','Top handle','Power cord, microSD card + reader','M4×16 ×2, M5×45 ×2, M5×40 ×1, M5×14 ×2 screws','Hex keys, spanner, screwdriver, cutters, cleaning needle'])]},
 {t:'2 · Place the pre-assembled base',txt:'The base already contains the mainboard, power supply, Y-axis rail, heated bed and belt. Set it on a flat bench and check that the bed glides smoothly.',acts:[
   A.part('Take the pre-assembled printer base out of the box','base',['d_ender5','d_nema','d_glass'],['base','yrail','ycar','bed','bedknob','ymotor','ybelt','psu','board']),
   A.tension('Check the bed V-wheels (eccentric nuts): no wobble, still glides with light finger pressure','wheelY',35,60,'%','Aim for no wobble, yet the bed should still glide with light finger pressure.'),
   A.tension('Check the Y belt tension (gauge)','beltY',45,75,' Hz×10','A "twang" in the 90–110 Hz range. Too tight kills bearings, too slack gives ringing.')]},
 {t:'3 · Mount the XZ-axis gantry kit',txt:'The Z column, X beam, lead screw, extruder and hotend come pre-assembled as one kit. Stand it on the base facing front, then fasten it with the M4 and M5 screws.',acts:[
   A.part('Take the XZ-axis kit and stand it on the base (front facing you)','xz',['d_ender5','d_rod','d_belt2'],['zup','zmotor','zscrew','xbeam','xmotor','xbelt','extruder','hotend','duct','endstops']),
   A.fasten('Fasten the gantry from the front: 2× M4×16 (2.5 mm hex key)','hex25',2,'xzFront'),
   A.fasten('Fasten the gantry from below: 2× M5×45 with washers (3 mm hex key)','hex3',2,'xzBottom'),
   A.measure('Check the column is 90° to the bed (engineer\'s square)','zSquare',.3,'Slacken the base bolts, push the column true, re-tighten.'),
   A.tension('Check the Z-carriage wheels (eccentric nuts)','wheelX',35,60,'%','No play, still smooth.'),
   A.tension('Check the lead-screw coupler: turn the screw by hand, no wobble','zAlign',40,65,'%','Run the screw by hand and look for wobble; ideal alignment avoids Z-banding.'),
   A.tension('Check the X belt tension','beltX',45,75,' Hz×10','Match the Y belt feel. Consistent tension keeps squares square.'),
   A.fasten('Check the limit switches (X, Y, Z) trigger just before the hard stop','hex25',3,'endstopFast'),
   A.info('The hotend nozzle will be re-tightened hot (~200 °C) before the first print. Cold-tight nozzles leak.')]},
 {t:'4 · Material rack, tube & spool',txt:'The rack holds the spool so it turns freely and feeds the Bowden tube straight to the extruder.',acts:[
   A.part('Take the material rack (spool holder)','holder',['d_m3','d_idler'],['holder']),
   A.fasten('Attach the rack to the base: 1× M5×40 (3 mm hex key)','hex3',1,'rackFast'),
   A.part('Take the material (Bowden) tube','tube',['d_ptfe','d_idler'],['tube']),
   A.part('Hang the starter spool on the rack','spool',['d_m3'],['spool'])]},
 {t:'5 · Top handle',txt:'The carrying handle sits on top of the Z extrusion.',acts:[
   A.part('Take the top handle','handle',['d_m3','d_idler'],['handle']),
   A.fasten('Fasten the handle: 2× M5×14 (3 mm hex key)','hex3',2,'handleFast')]},
 {t:'6 · Screen kit',txt:'The display mounts on the base front and connects with its ribbon cable.',acts:[
   A.part('Take the screen kit (LCD + knob + ribbon cable)','lcd',['d_sd','d_m3'],['lcd']),
   A.fasten('Secure the screen in its bracket (Phillips screws)','phil',2,'lcdFast')]},
 {t:'7 · Connect the cables',txt:'Every connector goes to exactly one socket. Plug it wrongly and heaters, fans or the board can burn.',acts:[
   A.part('Take the labelled cable set','wiring',['d_ptfe','d_sd'],['wiring']),
   A.plug('Connect each cable to its board socket',[['X stepper cable','X-motor'],['Y stepper cable','Y-motor'],['Z stepper cable','Z-motor'],['Extruder stepper cable','E-motor'],['X limit switch','X-endstop'],['Y limit switch','Y-endstop'],['Z limit switch','Z-endstop'],['Hotend heater cartridge','Hotend heater'],['Hotend thermistor','Hotend thermistor'],['Heated bed power','Bed heater'],['Bed thermistor','Bed thermistor'],['Part-cooling fan','Part fan'],['Hotend heatsink fan','Hotend fan'],['LCD ribbon','LCD'],['PSU 24 V output','PSU 24 V']]),
   A.fasten('Route and zip-tie the cables (clear of moving parts)','cutters',3,'cableTies')]},
 {t:'8 · Set the voltage',txt:'Set the PSU mains selector for your country BEFORE you plug it in.',acts:[
   A.choose('Set the PSU mains selector for a US outlet (120 V)',['115 V','230 V'],'115 V','The PSU is damaged by the wrong setting! (Set to 115 V for US mains.)')]},
 {t:'9 · First power-on checks',txt:'Verify heaters, thermistors, motors and endstops BEFORE you trust them. Use the terminal (below) to send commands.',acts:[
   A.cmd('Ask the firmware for its version: send M115',s=>s.log.some(l=>/FIRMWARE_NAME/.test(l)),'Type M115 and press Enter.'),
   A.cmd('Read the temperatures: send M105 (both should read about room temp, ~20–30°C)',s=>s.hist.includes('M105'),'Type M105.'),
   A.cmd('Check endstops: send M119 (all should say "open")',s=>s.hist.includes('M119'),'Type M119.'),
   A.cmd('Home all axes: send G28 — watch for crashes, be ready to power off',s=>s.homed.x&&s.homed.y&&s.homed.z,'Type G28.'),
   A.cmd('Heater test: send M104 S50 — hotend temperature must RISE within a minute',s=>s.hot>40,'Type M104 S50 and watch the temperature. If it does not rise: wrong thermistor/heater wiring.'),
   A.cmd('Turn the heater off: M104 S0',s=>s.hotTarget===0&&s.hist.includes('M104 S0'),'Type M104 S0.')]},
 {t:'10 · Firmware calibration',txt:'PID tuning keeps temperatures stable; E-steps make the extruder push exactly the commanded length.',acts:[
   A.cmd('Tune the hotend PID: M303 E0 S200 C8 (about 3 min of simulated time)',s=>s.pid&&s.pid.done,'Type M303 E0 S200 C8, then wait for "PID Autotune finished".',['M303 E0 S200 C8']),
   A.cmd('Apply the results: M301 P.. I.. D.. (use the numbers printed above) then M500 to save',s=>s.pid&&s.pid.applied,'Copy Kp/Ki/Kd into M301 P<kp> I<ki> D<kd>, then M500.'),
   A.cmd('Hot-tighten the nozzle: heat to 200 °C, then use the "Hot-tighten nozzle" button in the Machine panel',s=>s.cond.nozzleTight,'Heat the hotend (M104 S200), wait, then press the button. Cold-tight nozzles leak when hot.'),
   A.cmd('Preheat to 200 °C, then run the E-steps routine from the Machine panel (extrude 100 mm, measure, set M92 E…, M500)',s=>s.estepsDone,'Use the "E-steps calibration" button in the machine panel after loading filament; set the corrected value with M92 E<value> and save with M500.'),
 ]},
 {t:'11 · Bed leveling (paper method)',txt:'Heat the bed, home, and set the gap at each corner so that a sheet of paper drags slightly.',acts:[
   A.level()]},
 {t:'12 · First-layer test',txt:'A single layer shows everything about your leveling and Z-offset.',acts:[
   A.slice('Slice and print the first-layer test square','square',{}),
   A.inspect('Inspect the first layer. Adjust leveling or Z offset (M206 Z) and retry until it is good.')]},
 {t:'13 · Test print: calibration cube',txt:'Print the 20 mm calibration cube. Measure it with the calipers: the printer is commissioned when it is accurate and clean.',acts:[
   A.slice('Slice and print the 20 mm calibration cube','cube',{}),
   A.inspect('Inspect and measure the cube.')]}
];

/* ================= GENERIC COMMISSIONING (other machines) ================= */
const GEN=(...a)=>a;
LS.COMMISSION={
 fdm:[{t:'Unbox & set up',txt:'The printer arrives assembled. Remove transit locks and check the belts.',acts:[A.check('Unboxing checklist',['Remove foam, tape and transit screws','Check belts / rods by hand','Level the printer on the bench','Connect power and run the first-boot wizard'])]},
  {t:'Calibrate',txt:'Auto-calibration (vibration, bed mesh, flow) then manual checks.',acts:[A.cmd('Home all axes: G28',s=>s.homed.x&&s.homed.y&&s.homed.z,'Type G28.'),A.cmd('Heater test: M104 S60 then M105',s=>s.hot>40,'Type M104 S60.'),A.cmd('Turn the heater off: M104 S0',s=>s.hotTarget===0,'M104 S0')]},
  {t:'First-layer & test print',txt:'Print the first-layer square then the calibration cube.',acts:[A.slice('Slice and print the first-layer test square','square',{}),A.slice('Print the calibration cube','cube',{}),A.inspect('Inspect the test cube.')]}],
 resin:[{t:'Unbox & prepare',txt:'Remove the transport film, install the vat and plate.',acts:[A.check('Setup checklist',['Remove the screen protector / shipping film','Install the build plate and tighten the lock','Install the resin vat (FEP is clean and taut)','Connect power; calibrate Z'])]},
  {t:'Level the build plate',txt:'Use the paper method: loosen plate screws, lower to the LCD, tighten.',acts:[A.choose('Paper test: tighten with the plate pressed on the paper, then set Z=0. Which is correct?',['Tighten the plate while it sits flat on the paper, then set Z=0','Lock the plate at an angle for better adhesion','Skip leveling; the auto-bed does it'],'Tighten the plate while it sits flat on the paper, then set Z=0','Prints will not stick / peel off the plate.')]},
  {t:'Exposure test',txt:'Print an exposure test (RERF / Ameralabs). Choose the exposure that gives crisp detail without bloom.',acts:[A.choose('Wearing nitrile gloves, pour resin to the vat marks. Which is right?',['Fill between the MIN and MAX lines','Fill to the brim for more prints','Pour straight through the screen cover'],'Fill between the MIN and MAX lines','Overflowing resin ruins the screen.'),A.slice('Print the calibration cube with test exposure','cube',{}),A.inspect('Inspect the test print.')]}],
 powder:[{t:'Install & inspect',txt:'Check the recoater, laser window and powder system.',acts:[A.check('Setup checklist',['Verify the laser window is clean','Inspect the recoater blade / roller','Install the build plate (level it)','Load fresh powder and sieve it','Fit gloves, respirator, grounding strap'])]},
  {t:'Atmosphere & thermals',txt:'Sinter / melt in a controlled atmosphere and a pre-heated bed.',acts:[A.choose('Before a metal or reactive-powder build, what must be true?',['Oxygen is purged to a safe low level (inert gas)','The chamber door is open for ventilation','Nothing; powder is inert'],'Oxygen is purged to a safe low level (inert gas)','Oxygen contamination ruins parts and risks fire.'),A.wait('Pre-heating the chamber / bed',8)]},
  {t:'Test build',txt:'Build a calibration cube and measure it.',acts:[A.slice('Run the test build (calibration cube)','cube',{}),A.inspect('Depowder and inspect the cube.')]}],
 binder:[{t:'Install & prime',txt:'Prime the printheads, load powder and binder.',acts:[A.check('Setup checklist',['Prime and purge the printheads','Load powder into the feed bed','Install binder cartridge','Run a nozzle-check pattern'])]},
  {t:'Test build',txt:'Print the cube, cure, depowder and sinter.',acts:[A.slice('Run the test build (calibration cube)','cube',{}),A.inspect('Inspect the green part.')]}],
 jet:[{t:'Install & purge',txt:'Install cartridges, purge the heads, calibrate the roller.',acts:[A.check('Setup checklist',['Install model & support cartridges','Purge and wipe the printheads','Run the head alignment test','Apply tray glue (if required)'])]},
  {t:'Test build',txt:'Print the cube, then remove supports with the water-jet station.',acts:[A.slice('Run the test build (calibration cube)','cube',{}),A.inspect('Inspect the cube.')]}],
 ded:[{t:'Install & shield gas',txt:'Verify wire feed, shield gas flow and arc/laser safety interlocks.',acts:[A.check('Setup checklist',['Load wire / powder feedstock','Check shield gas flow (argon) and nozzle','Verify interlocks and eye protection','Clamp the substrate plate'])]},
  {t:'Test build',txt:'Deposit a single-wall wall or block.',acts:[A.slice('Run the test build (calibration cube)','cube',{}),A.inspect('Inspect the deposit.')]}],
 sheet:[{t:'Install & load',txt:'Load the sheet stock, set bonding / cutting parameters.',acts:[A.check('Setup checklist',['Load the sheet roll / stack','Check bonding heat / sonotrode pressure','Align the cutting head'])]},
  {t:'Test build',txt:'Laminate and cut the first test part.',acts:[A.slice('Run the test build (calibration cube)','cube',{}),A.inspect('Inspect the laminate.')]}],
 cnc:[{t:'Assemble & square',txt:'Square the gantry, tram the spindle, set up the spoilboard.',acts:[A.check('Setup checklist',['Gantry is square (diagonals match)','Spindle is trammed to the spoilboard','Spoilboard is surfaced flat','E-stop and dust shoe tested'])]},
  {t:'Set zero & test cut',txt:'Install a bit, probe/zero, and cut a test pocket.',acts:[A.cmd('Home the machine: G28',s=>s.homed.x&&s.homed.y&&s.homed.z,'Type G28 (or $H).'),A.slice('Run a test pocket cut','cnc-pocket',{}),A.inspect('Inspect the cut.')]}],
 cutter:[{t:'Setup',txt:'Install the right blade and load the mat.',acts:[A.check('Setup checklist',['Install the fine-point blade','Load a clean light-grip mat','Connect to Design Space (Bluetooth/USB)','Calibrate the machine (Print-then-Cut calibration)'])]},
  {t:'Test cut',txt:'Cut a small star decal to confirm blade depth.',acts:[A.slice('Run a test cut (star)','cut-star',{}),A.inspect('Inspect the test cut.')]}],
 press:[{t:'Setup',txt:'Place the press on a firm surface and learn the three dials: temperature, time, pressure.',acts:[A.check('Setup checklist',['Firm, flat, heat-safe surface','Plug in; preheat to the recipe temperature','Use a pressing pillow / Teflon sheet'])]},
  {t:'Test press',txt:'Press a test blank.',acts:[A.slice('Run a test press','press-test',{}),A.inspect('Inspect the transfer.')]}]
};

/* ============ non-3D "job" designs ============ */
LS.CNC_JOBS={
 'cnc-pocket':{name:'Coaster pocket (round)',desc:'Pocket a 60 mm round, 3 mm deep'},
 'cnc-sign':{name:'V-carved name sign',desc:'Engrave "LAYER" with a 60° V-bit'},
 'cnc-profile':{name:'Profile cut: 80×50 plaque',desc:'Cut through, with tabs'},
 'cnc-drill':{name:'Drilled pegboard (4×4)',desc:'16 holes, peck drilling'},
 'cnc-surface':{name:'Surfacing pass',desc:'Face the stock flat'}
};
LS.CUT_JOBS={'cut-star':{name:'Star decal',desc:'Simple 5-point star'},'cut-card':{name:'Greeting card',desc:'Cut + score fold line'},'cut-stencil':{name:'Letter stencil',desc:'Block letters, stencil film'},'cut-tag':{name:'Gift tag',desc:'Small tag with a hole'}};
LS.PRESS_JOBS={'press-test':{name:'Test transfer',desc:'Small design on a blank'},'press-tee':{name:'T-shirt transfer',desc:'Full chest design'},'press-mug':{name:'Mug sublimation wrap',desc:'11 oz mug wrap'}};
})(typeof window!=='undefined'?window:global);
