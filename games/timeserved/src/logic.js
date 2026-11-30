(function(G){
'use strict';
// ===================== TIME SERVED — simulation core (no DOM, no 3D) =====================
const AS_OF='2026-11-30';
const D=1440;
let CAL=[2026,11,1]; // calendar base (local Y, M, D) of day 0 — set per run
function useCalendar(S){if(S&&S.cal)CAL=S.cal.slice()}
function dayDate(day){return new Date(CAL[0],CAL[1],CAL[2]+day)}
function fnv(s){let h=2166136261>>>0;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)>>>0}return h>>>0}
function mulberry(a){return function(){a|=0;a=(a+0x6D2B79F5)|0;let t=Math.imul(a^(a>>>15),1|a);t=(t+Math.imul(t^(t>>>7),61|t))^t;return((t^(t>>>14))>>>0)/4294967296}}
function rnd(S){S.rng=(S.rng+0x6D2B79F5)|0;let t=S.rng;t=Math.imul(t^(t>>>15),1|t);t=(t+Math.imul(t^(t>>>7),61|t))^t;return((t^(t>>>14))>>>0)/4294967296}
function ri(S,a,b){return a+Math.floor(rnd(S)*(b-a+1))}
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const r2=v=>Math.round(v*100)/100;

// ===================== STATES & RULES =====================
const STATES=[["AL","Alabama"],["AK","Alaska"],["AZ","Arizona"],["AR","Arkansas"],["CA","California"],["CO","Colorado"],["CT","Connecticut"],["DE","Delaware"],["FL","Florida"],["GA","Georgia"],["HI","Hawaii"],["ID","Idaho"],["IL","Illinois"],["IN","Indiana"],["IA","Iowa"],["KS","Kansas"],["KY","Kentucky"],["LA","Louisiana"],["ME","Maine"],["MD","Maryland"],["MA","Massachusetts"],["MI","Michigan"],["MN","Minnesota"],["MS","Mississippi"],["MO","Missouri"],["MT","Montana"],["NE","Nebraska"],["NV","Nevada"],["NH","New Hampshire"],["NJ","New Jersey"],["NM","New Mexico"],["NY","New York"],["NC","North Carolina"],["ND","North Dakota"],["OH","Ohio"],["OK","Oklahoma"],["OR","Oregon"],["PA","Pennsylvania"],["RI","Rhode Island"],["SC","South Carolina"],["SD","South Dakota"],["TN","Tennessee"],["TX","Texas"],["UT","Utah"],["VT","Vermont"],["VA","Virginia"],["WA","Washington"],["WV","West Virginia"],["WI","Wisconsin"],["WY","Wyoming"]];
const UNIFIED=new Set(["AK","CT","DE","HI","RI","VT"]);
const SRC_PPI='Prison Policy Initiative state tablet table (viewed 2026-11-30; may lag contract changes)';
const SRC_FREE='Worth Rises report as covered by Truthout / The Nation / Stateline (May–Jul 2026)';
const VENDOR={AL:'Securus/JPay',AK:'ViaPath/GTL (pilot)',AZ:'Securus/JPay',AR:'Securus/JPay',CO:'Securus/JPay',CT:'Securus/JPay',DE:'ViaPath/GTL',FL:'Securus/JPay',GA:'Securus/JPay',HI:'ViaPath/GTL',ID:'Securus/JPay',IL:'ViaPath/GTL',IN:'ViaPath/GTL',IA:'Advanced Technologies Group',KS:'CenturyLink Public Communications',KY:'Securus/JPay',ME:'ViaPath/GTL',MD:'ViaPath/GTL',MA:'APDS/Orijin',MI:'Securus/JPay',MN:'Securus/JPay',MO:'Securus/JPay',MT:'ViaPath/GTL',NE:'ViaPath/GTL',NH:'ViaPath/GTL',NJ:'Securus/JPay (switch to ViaPath reported 2025)',NM:'Smart Communications'};
const T=(v,src)=>({v,tag:'TYPICAL',src:src||'Generic baseline — approximation, not official'});
const V=(v,src)=>({v,tag:'VERIFIED',src});
const U=(v)=>({v,tag:'UNKNOWN',src:'No data found for this build'});
const ISSUED_JAIL=[['Uniform top',2],['Uniform pants',2],['Underwear',2],['Socks (pair)',2],['Shower sandals',1],['Towel',1],['Sheet',2],['Blanket',1],['Mattress',1],['Hygiene kit (soap, short toothbrush, toothpaste, comb)',1],['Inmate handbook',1],['ID wristband',1],['Cup and spork',1]];
const ISSUED_PRISON=[['Shirt',3],['Pants',3],['T-shirt',3],['Underwear',5],['Socks (pair)',5],['Work boots',1],['Shower sandals',1],['Towel',2],['Washcloth',2],['Sheet',2],['Blanket',2],['Pillow',1],['Pillowcase',1],['Mattress',1],['Seasonal jacket',1],['Hygiene kit (soap, toothbrush, toothpaste, deodorant)',1],['Inmate handbook',1],['Photo ID card',1],['Laundry bag',1]];
const TECH_ALL=['tablet','earbuds','charger','radio','mp3','tv','fan','lamp','watch','calculator','typewriter','batteries'];
const RULES={};
function makeRules(abbr,name){
  const h=fnv(abbr);
  const R={abbr,name,asOf:AS_OF,
    agency:T(name+' Department of Corrections (agency name approximated)'),
    unified:UNIFIED.has(abbr)?T(true,'Commonly cited unified jail/prison system'):T(false),
    jailName:T('County Jail (fictional county)'),
    uniformJail:T('orange'),uniformPrison:T(['khaki','tan','gray','green','blue'][h%5]),
    issuedJail:T(ISSUED_JAIL),issuedPrison:T(ISSUED_PRISON),
    propLimitJail:T(30,'Typical: property must fit in one bin'),propLimitPrison:T(70,'Typical: property must fit in assigned locker/boxes'),
    spendJail:T(75),spendPrison:T(100),orderFreq:T('weekly'),
    priceMult:T(r2(0.9+(h%30)/100)),
    techJail:T(['tablet','earbuds','calculator']),techPrison:T(TECH_ALL.slice()),
    tabletIssued:T(true,'Most systems issue tablets (Prison Policy Initiative)'),
    vendor:VENDOR[abbr]?V(VENDOR[abbr],SRC_PPI):U('Unknown vendor'),
    phoneJail:T(0.21,'Typical jail per-minute rate; county jails vary'),phonePrison:T(0.06,'Typical prison per-minute rate'),
    callMinutes:T(15),msgCost:T(0.25),videoPerMin:T(0.20),
    songCost:T(1.49,'Prison Legal News reports roughly $0.99–$2.23 per song'),
    wageJail:T(0),wagePrison:T(r2(0.20+(h%40)/100)),
    goodTimePct:T(0.15),jailGoodTimePct:T(0.25),
    parole:T(true),paroleAt:T(0.5),
    appealDays:T(30),
    visitDays:T('Sat/Sun'),visitMax:T(3),visitApprovalDays:T(7),
    copay:T(3.00),trade:T('prohibited','Most handbooks prohibit trading/bartering'),
    sentenceMult:T(r2(0.9+(h%25)/100)),transferDay:T(21,'Typical jail-to-prison intake wait'),
    freeCalls:T(false)
  };
  if(['CT','MA','MN'].includes(abbr)){R.phonePrison=V(0,SRC_FREE);R.freeCalls=V(true,SRC_FREE)}
  if(abbr==='CT'){R.msgCost=V(0,'Maryland legislative testimony (2025): CT covers all communication services');R.videoPerMin=V(0,'Same source')}
  if(abbr==='CO'){R.phonePrison=T(0,'Colorado phase-in of free calls through 2026 — current status not confirmed');R.freeCalls=T(true,'Phase-in; not confirmed')}
  if(abbr==='NV')R.vendor=V('ViaPath/GTL and Securus','Prison Legal News, Sep 2026');
  if(abbr==='TN')R.vendor=V('ViaPath (replaced JPay 2025)','Truthout, 2026');
  if(abbr==='CA'){
    R.agency=V('California Department of Corrections and Rehabilitation (CDCR)','cdcr.ca.gov Tablets and Telephones page');
    R.vendor=V('ViaPath → Securus (institutions transitioning from Feb 2026)','cdcr.ca.gov Tablets and Telephones page');
    R.phonePrison=V(0,'Calls paid by CDCR (cdcr.ca.gov); free since 2023 (The Nation, May 2026)');R.freeCalls=V(true,SRC_FREE);
    R.callMinutes=V(15,'The Nation, May 2026: calls end after 15 minutes, no limit on number');
    R.msgCost=V(0.03,'Promised e-message rate (Prison Legal News, Apr 2026); higher charges reported');
    R.uniformPrison=T('blue ("state blues")');R.copay=T(0,'CA ended prison medical copays (recalled, not re-checked)');
    R.wagePrison=T(0.35);R.appealDays=T(60,'Felony notice of appeal ~60 days (recalled, not re-checked)');
    R.goodTimePct=T(0.33,'Credit-earning rates vary widely by offense');R.sentenceMult=T(1.0,'Game tuning');
    R.spendPrison=T(60,'Monthly draw limits exist; weekly figure approximated');
    R.jailName=T('County Jail (California county; fictional)');
  }
  if(abbr==='NY'){
    R.agency=T('NYS Department of Corrections and Community Supervision (DOCCS)');
    R.phonePrison=V(0,'Free calls since Aug 1 2025 (Stateline / Broadband Breakfast)');R.freeCalls=V(true,SRC_FREE);
    R.wagePrison=V(0.40,'UVM "Prison Telecommunications Policy Changes" (Oct 2025)');
    R.uniformPrison=T('green');R.goodTimePct=T(0.17,'Good time up to ~1/7 for many sentences (recalled)');
    R.appealDays=T(30,'Notice of appeal ~30 days (recalled)');R.sentenceMult=T(1.0,'Game tuning');
    R.visitDays=T('Varies by facility; many allow daily visits');R.copay=T(0,'NY eliminated copays (recalled, not re-checked)');
  }
  if(abbr==='TX'){
    R.agency=T('Texas Department of Criminal Justice (TDCJ)');R.uniformPrison=T('white');
    R.wagePrison=T(0,'TDCJ generally does not pay wages for most jobs (recalled, not re-checked)');
    R.phonePrison=T(0.06);R.vendor=U('Not found in this build');R.appealDays=T(30,'Notice of appeal ~30 days (recalled)');
    R.sentenceMult=T(1.2,'Game tuning: longer sentences');R.copay=T(13.55,'Annual health services fee model (recalled, not re-checked)');
    R.goodTimePct=T(0.25,'Good conduct time affects parole eligibility, not discharge (simplified)');
    R.spendPrison=T(95,'Biweekly spend limit exists; weekly approximated');
  }
  return R;
}
STATES.forEach(([a,n])=>RULES[a]=makeRules(a,n));
const rv=(S,k)=>RULES[S.state][k].v;
const facKey=(S,base)=>base+(S.facility==='jail'?'Jail':'Prison');

const FACILITIES=[{"id":"AL1","st":"AL","k":"j","g":"B","n":"Jefferson County Jail","c":"Birmingham","y":"j","sec":"multi","note":""},{"id":"AL2","st":"AL","k":"p","g":"M","n":"Holman Correctional Facility","c":"Atmore","y":"s","sec":"max","note":""},{"id":"AL3","st":"AL","k":"p","g":"M","n":"Donaldson Correctional Facility","c":"Bessemer","y":"m","sec":"max","note":""},{"id":"AL4","st":"AL","k":"p","g":"F","n":"Julia Tutwiler Prison for Women","c":"Wetumpka","y":"h","sec":"multi","note":""},{"id":"AK1","st":"AK","k":"j","g":"B","n":"Anchorage Correctional Complex","c":"Anchorage","y":"j","sec":"multi","note":""},{"id":"AK2","st":"AK","k":"p","g":"M","n":"Spring Creek Correctional Center","c":"Seward","y":"s","sec":"max","note":""},{"id":"AK3","st":"AK","k":"p","g":"F","n":"Hiland Mountain Correctional Center","c":"Eagle River","y":"c","sec":"multi","note":""},{"id":"AZ1","st":"AZ","k":"j","g":"B","n":"Maricopa County Lower Buckeye Jail","c":"Phoenix","y":"j","sec":"multi","note":""},{"id":"AZ2","st":"AZ","k":"p","g":"M","n":"ASPC-Eyman","c":"Florence","y":"s","sec":"max","note":""},{"id":"AZ3","st":"AZ","k":"p","g":"M","n":"ASPC-Florence","c":"Florence","y":"h","sec":"multi","note":""},{"id":"AZ4","st":"AZ","k":"p","g":"F","n":"ASPC-Perryville","c":"Goodyear","y":"c","sec":"multi","note":""},{"id":"AR1","st":"AR","k":"j","g":"B","n":"Pulaski County Regional Detention Facility","c":"Little Rock","y":"j","sec":"multi","note":""},{"id":"AR2","st":"AR","k":"p","g":"M","n":"Cummins Unit","c":"Grady","y":"h","sec":"med","note":""},{"id":"AR3","st":"AR","k":"p","g":"M","n":"Varner Unit","c":"Grady","y":"s","sec":"max","note":""},{"id":"AR4","st":"AR","k":"p","g":"F","n":"McPherson Unit","c":"Newport","y":"c","sec":"multi","note":""},{"id":"CA1","st":"CA","k":"j","g":"M","n":"Men's Central Jail (Los Angeles County)","c":"Los Angeles","y":"j","sec":"multi","note":""},{"id":"CA2","st":"CA","k":"j","g":"F","n":"Century Regional Detention Facility (Los Angeles County)","c":"Lynwood","y":"j","sec":"multi","note":""},{"id":"CA3","st":"CA","k":"p","g":"M","n":"San Quentin Rehabilitation Center","c":"San Quentin","y":"h","sec":"multi","note":"Oldest prison in California (1852); being converted to a rehabilitation-focused center"},{"id":"CA4","st":"CA","k":"p","g":"M","n":"Folsom State Prison","c":"Represa","y":"h","sec":"multi","note":"Opened 1880; granite walls"},{"id":"CA5","st":"CA","k":"p","g":"M","n":"Pelican Bay State Prison","c":"Crescent City","y":"s","sec":"max","note":"Known for its long-term solitary (SHU) units"},{"id":"CA6","st":"CA","k":"p","g":"F","n":"Central California Women's Facility","c":"Chowchilla","y":"c","sec":"multi","note":""},{"id":"CO1","st":"CO","k":"j","g":"B","n":"Denver Downtown Detention Center","c":"Denver","y":"j","sec":"multi","note":""},{"id":"CO2","st":"CO","k":"p","g":"M","n":"Colorado State Penitentiary","c":"Cañon City","y":"s","sec":"max","note":""},{"id":"CO3","st":"CO","k":"p","g":"M","n":"Sterling Correctional Facility","c":"Sterling","y":"m","sec":"multi","note":""},{"id":"CO4","st":"CO","k":"p","g":"F","n":"Denver Women's Correctional Facility","c":"Denver","y":"c","sec":"multi","note":""},{"id":"CT1","st":"CT","k":"j","g":"M","n":"Bridgeport Correctional Center","c":"Bridgeport","y":"j","sec":"multi","note":"Unified system: jail and prison run by the state"},{"id":"CT2","st":"CT","k":"p","g":"M","n":"MacDougall-Walker Correctional Institution","c":"Suffield","y":"m","sec":"max","note":""},{"id":"CT3","st":"CT","k":"p","g":"M","n":"Cheshire Correctional Institution","c":"Cheshire","y":"h","sec":"multi","note":""},{"id":"CT4","st":"CT","k":"p","g":"F","n":"York Community Reintegration Center","c":"Niantic","y":"c","sec":"multi","note":"Formerly York Correctional Institution; the state's only women's facility"},{"id":"DE1","st":"DE","k":"j","g":"M","n":"Howard R. Young Correctional Institution","c":"Wilmington","y":"j","sec":"multi","note":"Unified system"},{"id":"DE2","st":"DE","k":"p","g":"M","n":"James T. Vaughn Correctional Center","c":"Smyrna","y":"m","sec":"max","note":""},{"id":"DE3","st":"DE","k":"j","g":"F","n":"Delores J. Baylor Women's Correctional Institution","c":"New Castle","y":"c","sec":"multi","note":"Unified system"},{"id":"DE4","st":"DE","k":"p","g":"F","n":"Delores J. Baylor Women's Correctional Institution","c":"New Castle","y":"c","sec":"multi","note":""},{"id":"FL1","st":"FL","k":"j","g":"B","n":"Turner Guilford Knight Correctional Center (Miami-Dade)","c":"Miami","y":"j","sec":"multi","note":""},{"id":"FL2","st":"FL","k":"p","g":"M","n":"Florida State Prison","c":"Raiford","y":"s","sec":"max","note":""},{"id":"FL3","st":"FL","k":"p","g":"M","n":"Union Correctional Institution","c":"Raiford","y":"h","sec":"multi","note":""},{"id":"FL4","st":"FL","k":"p","g":"F","n":"Lowell Correctional Institution","c":"Ocala","y":"c","sec":"multi","note":""},{"id":"GA1","st":"GA","k":"j","g":"B","n":"Fulton County Jail","c":"Atlanta","y":"j","sec":"multi","note":""},{"id":"GA2","st":"GA","k":"p","g":"M","n":"Georgia Diagnostic and Classification Prison","c":"Jackson","y":"m","sec":"max","note":""},{"id":"GA3","st":"GA","k":"p","g":"M","n":"Hays State Prison","c":"Trion","y":"m","sec":"max","note":""},{"id":"GA4","st":"GA","k":"p","g":"F","n":"Lee Arrendale State Prison","c":"Alto","y":"c","sec":"multi","note":""},{"id":"HI1","st":"HI","k":"j","g":"B","n":"Oahu Community Correctional Center","c":"Honolulu","y":"j","sec":"multi","note":"Unified system"},{"id":"HI2","st":"HI","k":"p","g":"M","n":"Halawa Correctional Facility","c":"Aiea","y":"m","sec":"multi","note":""},{"id":"HI3","st":"HI","k":"p","g":"F","n":"Women's Community Correctional Center","c":"Kailua","y":"c","sec":"multi","note":""},{"id":"ID1","st":"ID","k":"j","g":"B","n":"Ada County Jail","c":"Boise","y":"j","sec":"multi","note":""},{"id":"ID2","st":"ID","k":"p","g":"M","n":"Idaho Maximum Security Institution","c":"Kuna","y":"s","sec":"max","note":""},{"id":"ID3","st":"ID","k":"p","g":"M","n":"Idaho State Correctional Institution","c":"Kuna","y":"m","sec":"med","note":""},{"id":"ID4","st":"ID","k":"p","g":"F","n":"Pocatello Women's Correctional Center","c":"Pocatello","y":"c","sec":"multi","note":""},{"id":"IL1","st":"IL","k":"j","g":"B","n":"Cook County Jail","c":"Chicago","y":"j","sec":"multi","note":""},{"id":"IL2","st":"IL","k":"p","g":"M","n":"Stateville Correctional Center","c":"Crest Hill","y":"h","sec":"max","note":"Historic roundhouse design; replacement planned"},{"id":"IL3","st":"IL","k":"p","g":"M","n":"Menard Correctional Center","c":"Chester","y":"h","sec":"max","note":""},{"id":"IL4","st":"IL","k":"p","g":"F","n":"Logan Correctional Center","c":"Lincoln","y":"c","sec":"multi","note":""},{"id":"IN1","st":"IN","k":"j","g":"B","n":"Marion County Adult Detention Center","c":"Indianapolis","y":"j","sec":"multi","note":""},{"id":"IN2","st":"IN","k":"p","g":"M","n":"Indiana State Prison","c":"Michigan City","y":"h","sec":"max","note":""},{"id":"IN3","st":"IN","k":"p","g":"M","n":"Wabash Valley Correctional Facility","c":"Carlisle","y":"s","sec":"max","note":""},{"id":"IN4","st":"IN","k":"p","g":"F","n":"Indiana Women's Prison","c":"Indianapolis","y":"c","sec":"multi","note":""},{"id":"IA1","st":"IA","k":"j","g":"B","n":"Polk County Jail","c":"Des Moines","y":"j","sec":"multi","note":""},{"id":"IA2","st":"IA","k":"p","g":"M","n":"Iowa State Penitentiary","c":"Fort Madison","y":"m","sec":"max","note":""},{"id":"IA3","st":"IA","k":"p","g":"M","n":"Anamosa State Penitentiary","c":"Anamosa","y":"h","sec":"med","note":"Castle-like limestone buildings"},{"id":"IA4","st":"IA","k":"p","g":"F","n":"Iowa Correctional Institution for Women","c":"Mitchellville","y":"c","sec":"multi","note":""},{"id":"KS1","st":"KS","k":"j","g":"B","n":"Sedgwick County Adult Detention Facility","c":"Wichita","y":"j","sec":"multi","note":""},{"id":"KS2","st":"KS","k":"p","g":"M","n":"Lansing Correctional Facility","c":"Lansing","y":"m","sec":"multi","note":""},{"id":"KS3","st":"KS","k":"p","g":"M","n":"El Dorado Correctional Facility","c":"El Dorado","y":"s","sec":"max","note":""},{"id":"KS4","st":"KS","k":"p","g":"F","n":"Topeka Correctional Facility","c":"Topeka","y":"c","sec":"multi","note":""},{"id":"KY1","st":"KY","k":"j","g":"B","n":"Louisville Metro Department of Corrections","c":"Louisville","y":"j","sec":"multi","note":""},{"id":"KY2","st":"KY","k":"p","g":"M","n":"Kentucky State Penitentiary","c":"Eddyville","y":"h","sec":"max","note":"\"Castle on the Cumberland\""},{"id":"KY3","st":"KY","k":"p","g":"M","n":"Kentucky State Reformatory","c":"LaGrange","y":"h","sec":"med","note":""},{"id":"KY4","st":"KY","k":"p","g":"F","n":"Kentucky Correctional Institution for Women","c":"Pewee Valley","y":"c","sec":"multi","note":""},{"id":"LA1","st":"LA","k":"j","g":"B","n":"Orleans Justice Center","c":"New Orleans","y":"j","sec":"multi","note":""},{"id":"LA2","st":"LA","k":"p","g":"M","n":"Louisiana State Penitentiary (Angola)","c":"Angola","y":"h","sec":"max","note":"Former plantation; largest maximum-security prison in the US"},{"id":"LA3","st":"LA","k":"p","g":"M","n":"Elayn Hunt Correctional Center","c":"St. Gabriel","y":"m","sec":"multi","note":""},{"id":"LA4","st":"LA","k":"p","g":"F","n":"Louisiana Correctional Institute for Women","c":"St. Gabriel","y":"c","sec":"multi","note":"Displaced by 2016 flooding; location may have changed"},{"id":"ME1","st":"ME","k":"j","g":"B","n":"Cumberland County Jail","c":"Portland","y":"j","sec":"multi","note":""},{"id":"ME2","st":"ME","k":"p","g":"M","n":"Maine State Prison","c":"Warren","y":"m","sec":"max","note":""},{"id":"ME3","st":"ME","k":"p","g":"F","n":"Maine Correctional Center","c":"Windham","y":"c","sec":"multi","note":""},{"id":"MD1","st":"MD","k":"j","g":"B","n":"Baltimore Central Booking and Intake Center","c":"Baltimore","y":"j","sec":"multi","note":""},{"id":"MD2","st":"MD","k":"p","g":"M","n":"Jessup Correctional Institution","c":"Jessup","y":"m","sec":"max","note":""},{"id":"MD3","st":"MD","k":"p","g":"M","n":"Western Correctional Institution","c":"Cumberland","y":"m","sec":"max","note":""},{"id":"MD4","st":"MD","k":"p","g":"F","n":"Maryland Correctional Institution for Women","c":"Jessup","y":"c","sec":"multi","note":""},{"id":"MA1","st":"MA","k":"j","g":"B","n":"Suffolk County Jail (Nashua Street)","c":"Boston","y":"j","sec":"multi","note":""},{"id":"MA2","st":"MA","k":"p","g":"M","n":"Souza-Baranowski Correctional Center","c":"Lancaster","y":"s","sec":"max","note":""},{"id":"MA3","st":"MA","k":"p","g":"M","n":"MCI-Norfolk","c":"Norfolk","y":"h","sec":"med","note":"Walled campus of brick housing units"},{"id":"MA4","st":"MA","k":"p","g":"F","n":"MCI-Framingham","c":"Framingham","y":"h","sec":"multi","note":"Oldest operating women's prison in the US (1877)"},{"id":"MI1","st":"MI","k":"j","g":"B","n":"Wayne County Jail","c":"Detroit","y":"j","sec":"multi","note":""},{"id":"MI2","st":"MI","k":"p","g":"M","n":"Marquette Branch Prison","c":"Marquette","y":"h","sec":"max","note":""},{"id":"MI3","st":"MI","k":"p","g":"M","n":"Ionia Correctional Facility","c":"Ionia","y":"s","sec":"max","note":""},{"id":"MI4","st":"MI","k":"p","g":"F","n":"Women's Huron Valley Correctional Facility","c":"Ypsilanti","y":"c","sec":"multi","note":""},{"id":"MN1","st":"MN","k":"j","g":"B","n":"Hennepin County Jail","c":"Minneapolis","y":"j","sec":"multi","note":""},{"id":"MN2","st":"MN","k":"p","g":"M","n":"MCF-Oak Park Heights","c":"Oak Park Heights","y":"s","sec":"max","note":"Built into a hillside"},{"id":"MN3","st":"MN","k":"p","g":"M","n":"MCF-Stillwater","c":"Bayport","y":"h","sec":"max","note":""},{"id":"MN4","st":"MN","k":"p","g":"F","n":"MCF-Shakopee","c":"Shakopee","y":"c","sec":"multi","note":""},{"id":"MS1","st":"MS","k":"j","g":"B","n":"Hinds County Detention Center","c":"Raymond","y":"j","sec":"multi","note":""},{"id":"MS2","st":"MS","k":"p","g":"M","n":"Mississippi State Penitentiary (Parchman)","c":"Parchman","y":"h","sec":"max","note":""},{"id":"MS3","st":"MS","k":"p","g":"M","n":"Central Mississippi Correctional Facility","c":"Pearl","y":"m","sec":"multi","note":""},{"id":"MS4","st":"MS","k":"p","g":"F","n":"Central Mississippi Correctional Facility (women's units)","c":"Pearl","y":"c","sec":"multi","note":""},{"id":"MO1","st":"MO","k":"j","g":"B","n":"St. Louis City Justice Center","c":"St. Louis","y":"j","sec":"multi","note":""},{"id":"MO2","st":"MO","k":"p","g":"M","n":"Jefferson City Correctional Center","c":"Jefferson City","y":"m","sec":"max","note":""},{"id":"MO3","st":"MO","k":"p","g":"M","n":"Potosi Correctional Center","c":"Mineral Point","y":"s","sec":"max","note":""},{"id":"MO4","st":"MO","k":"p","g":"F","n":"Chillicothe Correctional Center","c":"Chillicothe","y":"c","sec":"multi","note":""},{"id":"MT1","st":"MT","k":"j","g":"B","n":"Yellowstone County Detention Facility","c":"Billings","y":"j","sec":"multi","note":""},{"id":"MT2","st":"MT","k":"p","g":"M","n":"Montana State Prison","c":"Deer Lodge","y":"m","sec":"multi","note":""},{"id":"MT3","st":"MT","k":"p","g":"F","n":"Montana Women's Prison","c":"Billings","y":"c","sec":"multi","note":""},{"id":"NE1","st":"NE","k":"j","g":"B","n":"Douglas County Correctional Center","c":"Omaha","y":"j","sec":"multi","note":""},{"id":"NE2","st":"NE","k":"p","g":"M","n":"Nebraska State Penitentiary","c":"Lincoln","y":"h","sec":"multi","note":""},{"id":"NE3","st":"NE","k":"p","g":"M","n":"Tecumseh State Correctional Institution","c":"Tecumseh","y":"s","sec":"max","note":""},{"id":"NE4","st":"NE","k":"p","g":"F","n":"Nebraska Correctional Center for Women","c":"York","y":"c","sec":"multi","note":""},{"id":"NV1","st":"NV","k":"j","g":"B","n":"Clark County Detention Center","c":"Las Vegas","y":"j","sec":"multi","note":""},{"id":"NV2","st":"NV","k":"p","g":"M","n":"Ely State Prison","c":"Ely","y":"s","sec":"max","note":""},{"id":"NV3","st":"NV","k":"p","g":"M","n":"High Desert State Prison","c":"Indian Springs","y":"m","sec":"multi","note":""},{"id":"NV4","st":"NV","k":"p","g":"F","n":"Florence McClure Women's Correctional Center","c":"North Las Vegas","y":"c","sec":"multi","note":""},{"id":"NH1","st":"NH","k":"j","g":"B","n":"Hillsborough County House of Corrections","c":"Manchester","y":"j","sec":"multi","note":""},{"id":"NH2","st":"NH","k":"p","g":"M","n":"New Hampshire State Prison for Men","c":"Concord","y":"h","sec":"multi","note":""},{"id":"NH3","st":"NH","k":"p","g":"F","n":"New Hampshire Correctional Facility for Women","c":"Concord","y":"c","sec":"multi","note":""},{"id":"NJ1","st":"NJ","k":"j","g":"B","n":"Essex County Correctional Facility","c":"Newark","y":"j","sec":"multi","note":""},{"id":"NJ2","st":"NJ","k":"p","g":"M","n":"New Jersey State Prison","c":"Trenton","y":"h","sec":"max","note":"Dates to 1836"},{"id":"NJ3","st":"NJ","k":"p","g":"M","n":"East Jersey State Prison","c":"Rahway","y":"h","sec":"multi","note":"Domed rotunda"},{"id":"NJ4","st":"NJ","k":"p","g":"F","n":"Edna Mahan Correctional Facility for Women","c":"Clinton","y":"c","sec":"multi","note":"Closure was announced in 2021; current status not re-checked"},{"id":"NM1","st":"NM","k":"j","g":"B","n":"Bernalillo County Metropolitan Detention Center","c":"Albuquerque","y":"j","sec":"multi","note":""},{"id":"NM2","st":"NM","k":"p","g":"M","n":"Penitentiary of New Mexico","c":"Santa Fe","y":"m","sec":"max","note":""},{"id":"NM3","st":"NM","k":"p","g":"F","n":"Western New Mexico Correctional Facility","c":"Grants","y":"c","sec":"multi","note":""},{"id":"NY1","st":"NY","k":"j","g":"B","n":"Rikers Island (NYC Department of Correction)","c":"East Elmhurst, Queens","y":"j","sec":"multi","note":"Island jail complex; legally required to close"},{"id":"NY2","st":"NY","k":"p","g":"M","n":"Attica Correctional Facility","c":"Attica","y":"h","sec":"max","note":"Opened 1931; site of the 1971 uprising"},{"id":"NY3","st":"NY","k":"p","g":"M","n":"Sing Sing Correctional Facility","c":"Ossining","y":"h","sec":"max","note":"On the Hudson River since 1826"},{"id":"NY4","st":"NY","k":"p","g":"M","n":"Clinton Correctional Facility","c":"Dannemora","y":"h","sec":"max","note":""},{"id":"NY5","st":"NY","k":"p","g":"F","n":"Bedford Hills Correctional Facility for Women","c":"Bedford Hills","y":"c","sec":"max","note":""},{"id":"NC1","st":"NC","k":"j","g":"B","n":"Mecklenburg County Detention Center","c":"Charlotte","y":"j","sec":"multi","note":""},{"id":"NC2","st":"NC","k":"p","g":"M","n":"Central Prison","c":"Raleigh","y":"m","sec":"max","note":""},{"id":"NC3","st":"NC","k":"p","g":"M","n":"Nash Correctional Institution","c":"Nashville","y":"m","sec":"med","note":""},{"id":"NC4","st":"NC","k":"p","g":"F","n":"North Carolina Correctional Institution for Women","c":"Raleigh","y":"c","sec":"multi","note":""},{"id":"ND1","st":"ND","k":"j","g":"B","n":"Cass County Jail","c":"Fargo","y":"j","sec":"multi","note":""},{"id":"ND2","st":"ND","k":"p","g":"M","n":"North Dakota State Penitentiary","c":"Bismarck","y":"h","sec":"multi","note":""},{"id":"ND3","st":"ND","k":"p","g":"F","n":"Dakota Women's Correctional and Rehabilitation Center","c":"New England","y":"c","sec":"multi","note":""},{"id":"OH1","st":"OH","k":"j","g":"B","n":"Cuyahoga County Corrections Center","c":"Cleveland","y":"j","sec":"multi","note":""},{"id":"OH2","st":"OH","k":"p","g":"M","n":"Southern Ohio Correctional Facility","c":"Lucasville","y":"s","sec":"max","note":""},{"id":"OH3","st":"OH","k":"p","g":"M","n":"Chillicothe Correctional Institution","c":"Chillicothe","y":"m","sec":"med","note":""},{"id":"OH4","st":"OH","k":"p","g":"F","n":"Ohio Reformatory for Women","c":"Marysville","y":"c","sec":"multi","note":""},{"id":"OK1","st":"OK","k":"j","g":"B","n":"Oklahoma County Detention Center","c":"Oklahoma City","y":"j","sec":"multi","note":""},{"id":"OK2","st":"OK","k":"p","g":"M","n":"Oklahoma State Penitentiary","c":"McAlester","y":"h","sec":"max","note":""},{"id":"OK3","st":"OK","k":"p","g":"F","n":"Mabel Bassett Correctional Center","c":"McLoud","y":"c","sec":"multi","note":""},{"id":"OR1","st":"OR","k":"j","g":"B","n":"Multnomah County Detention Center","c":"Portland","y":"j","sec":"multi","note":""},{"id":"OR2","st":"OR","k":"p","g":"M","n":"Oregon State Penitentiary","c":"Salem","y":"h","sec":"max","note":""},{"id":"OR3","st":"OR","k":"p","g":"M","n":"Snake River Correctional Institution","c":"Ontario","y":"m","sec":"multi","note":""},{"id":"OR4","st":"OR","k":"p","g":"F","n":"Coffee Creek Correctional Facility","c":"Wilsonville","y":"c","sec":"multi","note":""},{"id":"PA1","st":"PA","k":"j","g":"B","n":"Curran-Fromhold Correctional Facility","c":"Philadelphia","y":"j","sec":"multi","note":""},{"id":"PA2","st":"PA","k":"p","g":"M","n":"SCI Phoenix","c":"Collegeville","y":"s","sec":"max","note":""},{"id":"PA3","st":"PA","k":"p","g":"M","n":"SCI Huntingdon","c":"Huntingdon","y":"h","sec":"multi","note":""},{"id":"PA4","st":"PA","k":"p","g":"F","n":"SCI Muncy","c":"Muncy","y":"c","sec":"multi","note":""},{"id":"RI1","st":"RI","k":"j","g":"B","n":"ACI Intake Service Center","c":"Cranston","y":"j","sec":"multi","note":"Unified system"},{"id":"RI2","st":"RI","k":"p","g":"M","n":"ACI Maximum Security","c":"Cranston","y":"h","sec":"max","note":""},{"id":"RI3","st":"RI","k":"p","g":"F","n":"ACI Women's Facilities","c":"Cranston","y":"c","sec":"multi","note":""},{"id":"SC1","st":"SC","k":"j","g":"B","n":"Alvin S. Glenn Detention Center","c":"Columbia","y":"j","sec":"multi","note":""},{"id":"SC2","st":"SC","k":"p","g":"M","n":"Lieber Correctional Institution","c":"Ridgeville","y":"s","sec":"max","note":""},{"id":"SC3","st":"SC","k":"p","g":"M","n":"Broad River Correctional Institution","c":"Columbia","y":"m","sec":"max","note":""},{"id":"SC4","st":"SC","k":"p","g":"F","n":"Camille Griffin Graham Correctional Institution","c":"Columbia","y":"c","sec":"multi","note":""},{"id":"SD1","st":"SD","k":"j","g":"B","n":"Minnehaha County Jail","c":"Sioux Falls","y":"j","sec":"multi","note":""},{"id":"SD2","st":"SD","k":"p","g":"M","n":"South Dakota State Penitentiary","c":"Sioux Falls","y":"h","sec":"max","note":""},{"id":"SD3","st":"SD","k":"p","g":"F","n":"South Dakota Women's Prison","c":"Pierre","y":"c","sec":"multi","note":""},{"id":"TN1","st":"TN","k":"j","g":"B","n":"Shelby County Criminal Justice Center","c":"Memphis","y":"j","sec":"multi","note":""},{"id":"TN2","st":"TN","k":"p","g":"M","n":"Riverbend Maximum Security Institution","c":"Nashville","y":"s","sec":"max","note":""},{"id":"TN3","st":"TN","k":"p","g":"M","n":"West Tennessee State Penitentiary","c":"Henning","y":"m","sec":"multi","note":""},{"id":"TN4","st":"TN","k":"p","g":"F","n":"Debra K. Johnson Rehabilitation Center","c":"Nashville","y":"c","sec":"multi","note":""},{"id":"TX1","st":"TX","k":"j","g":"B","n":"Harris County Jail","c":"Houston","y":"j","sec":"multi","note":""},{"id":"TX2","st":"TX","k":"p","g":"M","n":"Huntsville Unit (\"The Walls\")","c":"Huntsville","y":"h","sec":"multi","note":"Oldest Texas prison (1849); red-brick walls"},{"id":"TX3","st":"TX","k":"p","g":"M","n":"Coffield Unit","c":"Tennessee Colony","y":"m","sec":"multi","note":""},{"id":"TX4","st":"TX","k":"p","g":"M","n":"Allan B. Polunsky Unit","c":"Livingston","y":"s","sec":"max","note":""},{"id":"TX5","st":"TX","k":"p","g":"F","n":"Christina Crain Unit","c":"Gatesville","y":"c","sec":"multi","note":""},{"id":"UT1","st":"UT","k":"j","g":"B","n":"Salt Lake County Metro Jail","c":"South Salt Lake","y":"j","sec":"multi","note":""},{"id":"UT2","st":"UT","k":"p","g":"M","n":"Utah State Correctional Facility","c":"Salt Lake City","y":"m","sec":"multi","note":"Replaced the Draper prison in 2022"},{"id":"UT3","st":"UT","k":"p","g":"M","n":"Central Utah Correctional Facility","c":"Gunnison","y":"m","sec":"multi","note":""},{"id":"UT4","st":"UT","k":"p","g":"F","n":"Utah State Correctional Facility (women's housing)","c":"Salt Lake City","y":"c","sec":"multi","note":""},{"id":"VT1","st":"VT","k":"j","g":"M","n":"Northern State Correctional Facility","c":"Newport","y":"j","sec":"multi","note":"Unified system"},{"id":"VT2","st":"VT","k":"p","g":"M","n":"Southern State Correctional Facility","c":"Springfield","y":"m","sec":"multi","note":""},{"id":"VT3","st":"VT","k":"j","g":"F","n":"Chittenden Regional Correctional Facility","c":"South Burlington","y":"c","sec":"multi","note":"Unified system; the state's women's facility"},{"id":"VT4","st":"VT","k":"p","g":"F","n":"Chittenden Regional Correctional Facility","c":"South Burlington","y":"c","sec":"multi","note":""},{"id":"VA1","st":"VA","k":"j","g":"B","n":"Richmond City Justice Center","c":"Richmond","y":"j","sec":"multi","note":""},{"id":"VA2","st":"VA","k":"p","g":"M","n":"Red Onion State Prison","c":"Pound","y":"s","sec":"max","note":""},{"id":"VA3","st":"VA","k":"p","g":"M","n":"Sussex I State Prison","c":"Waverly","y":"m","sec":"max","note":""},{"id":"VA4","st":"VA","k":"p","g":"F","n":"Fluvanna Correctional Center for Women","c":"Troy","y":"c","sec":"multi","note":""},{"id":"WA1","st":"WA","k":"j","g":"B","n":"King County Correctional Facility","c":"Seattle","y":"j","sec":"multi","note":""},{"id":"WA2","st":"WA","k":"p","g":"M","n":"Washington State Penitentiary","c":"Walla Walla","y":"h","sec":"multi","note":""},{"id":"WA3","st":"WA","k":"p","g":"M","n":"Monroe Correctional Complex","c":"Monroe","y":"h","sec":"multi","note":""},{"id":"WA4","st":"WA","k":"p","g":"F","n":"Washington Corrections Center for Women","c":"Gig Harbor","y":"c","sec":"multi","note":""},{"id":"WV1","st":"WV","k":"j","g":"B","n":"South Central Regional Jail","c":"Charleston","y":"j","sec":"multi","note":""},{"id":"WV2","st":"WV","k":"p","g":"M","n":"Mount Olive Correctional Complex","c":"Mount Olive","y":"s","sec":"max","note":""},{"id":"WV3","st":"WV","k":"p","g":"F","n":"Lakin Correctional Center","c":"West Columbia","y":"c","sec":"multi","note":""},{"id":"WI1","st":"WI","k":"j","g":"B","n":"Milwaukee County Jail","c":"Milwaukee","y":"j","sec":"multi","note":""},{"id":"WI2","st":"WI","k":"p","g":"M","n":"Waupun Correctional Institution","c":"Waupun","y":"h","sec":"max","note":"Opened 1851"},{"id":"WI3","st":"WI","k":"p","g":"M","n":"Wisconsin Secure Program Facility","c":"Boscobel","y":"s","sec":"max","note":""},{"id":"WI4","st":"WI","k":"p","g":"F","n":"Taycheedah Correctional Institution","c":"Fond du Lac","y":"c","sec":"multi","note":""},{"id":"WY1","st":"WY","k":"j","g":"B","n":"Laramie County Detention Center","c":"Cheyenne","y":"j","sec":"multi","note":""},{"id":"WY2","st":"WY","k":"p","g":"M","n":"Wyoming State Penitentiary","c":"Rawlins","y":"s","sec":"max","note":""},{"id":"WY3","st":"WY","k":"p","g":"F","n":"Wyoming Women's Center","c":"Lusk","y":"c","sec":"multi","note":""},{"id":"CT5","st":"CT","k":"j","g":"F","n":"York Community Reintegration Center (intake)","c":"Niantic","y":"c","sec":"multi","note":"Unified system; women are admitted here directly"}];
FACILITIES.push(...[{"id":"ALR1","st":"AL","k":"r","g":"M","n":"Kilby Correctional Facility (receiving center)","c":"Mount Meigs","y":"m","sec":"multi","note":"Reception & classification (intake) center: medical, testing, classification and assignment, usually several weeks"},{"id":"ALR2","st":"AL","k":"r","g":"F","n":"Julia Tutwiler Prison for Women (intake)","c":"Wetumpka","y":"c","sec":"multi","note":"Reception & classification (intake) for women"},{"id":"AKR1","st":"AK","k":"r","g":"M","n":"Anchorage Correctional Complex (intake)","c":"Anchorage","y":"m","sec":"multi","note":"Reception & classification (intake) center: medical, testing, classification and assignment, usually several weeks"},{"id":"AKR2","st":"AK","k":"r","g":"F","n":"Hiland Mountain Correctional Center (intake)","c":"Eagle River","y":"c","sec":"multi","note":"Reception & classification (intake) for women"},{"id":"AZR1","st":"AZ","k":"r","g":"M","n":"ASPC-Phoenix (Alhambra reception)","c":"Phoenix","y":"m","sec":"multi","note":"Reception & classification (intake) center: medical, testing, classification and assignment, usually several weeks"},{"id":"AZR2","st":"AZ","k":"r","g":"F","n":"ASPC-Perryville (reception)","c":"Goodyear","y":"c","sec":"multi","note":"Reception & classification (intake) for women"},{"id":"ARR1","st":"AR","k":"r","g":"M","n":"Ouachita River Unit (diagnostic)","c":"Malvern","y":"m","sec":"multi","note":"Reception & classification (intake) center: medical, testing, classification and assignment, usually several weeks"},{"id":"ARR2","st":"AR","k":"r","g":"F","n":"McPherson Unit (intake)","c":"Newport","y":"c","sec":"multi","note":"Reception & classification (intake) for women"},{"id":"CAR1","st":"CA","k":"r","g":"M","n":"North Kern State Prison (reception center)","c":"Delano","y":"m","sec":"multi","note":"Reception & classification (intake) center: medical, testing, classification and assignment, usually several weeks"},{"id":"CAR2","st":"CA","k":"r","g":"F","n":"Central California Women's Facility (reception)","c":"Chowchilla","y":"c","sec":"multi","note":"Reception & classification (intake) for women"},{"id":"COR1","st":"CO","k":"r","g":"M","n":"Denver Reception & Diagnostic Center","c":"Denver","y":"m","sec":"multi","note":"Reception & classification (intake) center: medical, testing, classification and assignment, usually several weeks"},{"id":"COR2","st":"CO","k":"r","g":"F","n":"Denver Women's Correctional Facility (intake)","c":"Denver","y":"c","sec":"multi","note":"Reception & classification (intake) for women"},{"id":"CTR1","st":"CT","k":"r","g":"M","n":"Hartford Correctional Center (intake)","c":"Hartford","y":"m","sec":"multi","note":"Reception & classification (intake) center: medical, testing, classification and assignment, usually several weeks"},{"id":"CTR2","st":"CT","k":"r","g":"F","n":"York Community Reintegration Center (intake)","c":"Niantic","y":"c","sec":"multi","note":"Reception & classification (intake) for women"},{"id":"DER1","st":"DE","k":"r","g":"M","n":"Howard R. Young Correctional Institution (intake)","c":"Wilmington","y":"m","sec":"multi","note":"Reception & classification (intake) center: medical, testing, classification and assignment, usually several weeks"},{"id":"DER2","st":"DE","k":"r","g":"F","n":"Delores J. Baylor Women's Correctional Institution (intake)","c":"New Castle","y":"c","sec":"multi","note":"Reception & classification (intake) for women"},{"id":"FLR1","st":"FL","k":"r","g":"M","n":"Central Florida Reception Center","c":"Orlando","y":"m","sec":"multi","note":"Reception & classification (intake) center: medical, testing, classification and assignment, usually several weeks"},{"id":"FLR2","st":"FL","k":"r","g":"F","n":"Florida Women's Reception Center","c":"Ocala","y":"c","sec":"multi","note":"Reception & classification (intake) for women"},{"id":"GAR1","st":"GA","k":"r","g":"M","n":"Georgia Diagnostic and Classification Prison","c":"Jackson","y":"m","sec":"multi","note":"Reception & classification (intake) center: medical, testing, classification and assignment, usually several weeks"},{"id":"GAR2","st":"GA","k":"r","g":"F","n":"Lee Arrendale State Prison (intake)","c":"Alto","y":"c","sec":"multi","note":"Reception & classification (intake) for women"},{"id":"HIR1","st":"HI","k":"r","g":"M","n":"Oahu Community Correctional Center (intake)","c":"Honolulu","y":"m","sec":"multi","note":"Reception & classification (intake) center: medical, testing, classification and assignment, usually several weeks"},{"id":"HIR2","st":"HI","k":"r","g":"F","n":"Women's Community Correctional Center (intake)","c":"Kailua","y":"c","sec":"multi","note":"Reception & classification (intake) for women"},{"id":"IDR1","st":"ID","k":"r","g":"M","n":"Idaho State Correctional Institution (reception & diagnostic unit)","c":"Kuna","y":"m","sec":"multi","note":"Reception & classification (intake) center: medical, testing, classification and assignment, usually several weeks"},{"id":"IDR2","st":"ID","k":"r","g":"F","n":"Pocatello Women's Correctional Center (intake)","c":"Pocatello","y":"c","sec":"multi","note":"Reception & classification (intake) for women"},{"id":"ILR1","st":"IL","k":"r","g":"M","n":"Northern Reception and Classification Center","c":"Crest Hill","y":"m","sec":"multi","note":"Reception & classification (intake) center: medical, testing, classification and assignment, usually several weeks"},{"id":"ILR2","st":"IL","k":"r","g":"F","n":"Logan Correctional Center (reception)","c":"Lincoln","y":"c","sec":"multi","note":"Reception & classification (intake) for women"},{"id":"INR1","st":"IN","k":"r","g":"M","n":"Reception Diagnostic Center","c":"Plainfield","y":"m","sec":"multi","note":"Reception & classification (intake) center: medical, testing, classification and assignment, usually several weeks"},{"id":"INR2","st":"IN","k":"r","g":"F","n":"Indiana Women's Prison (intake)","c":"Indianapolis","y":"c","sec":"multi","note":"Reception & classification (intake) for women"},{"id":"IAR1","st":"IA","k":"r","g":"M","n":"Iowa Medical and Classification Center","c":"Coralville","y":"m","sec":"multi","note":"Reception & classification (intake) center: medical, testing, classification and assignment, usually several weeks"},{"id":"IAR2","st":"IA","k":"r","g":"F","n":"Iowa Medical and Classification Center","c":"Coralville","y":"c","sec":"multi","note":"Reception & classification (intake) for women"},{"id":"KSR1","st":"KS","k":"r","g":"M","n":"El Dorado Correctional Facility (reception)","c":"El Dorado","y":"m","sec":"multi","note":"Reception & classification (intake) center: medical, testing, classification and assignment, usually several weeks"},{"id":"KSR2","st":"KS","k":"r","g":"F","n":"Topeka Correctional Facility (reception)","c":"Topeka","y":"c","sec":"multi","note":"Reception & classification (intake) for women"},{"id":"KYR1","st":"KY","k":"r","g":"M","n":"Roederer Correctional Complex (assessment center)","c":"La Grange","y":"m","sec":"multi","note":"Reception & classification (intake) center: medical, testing, classification and assignment, usually several weeks"},{"id":"KYR2","st":"KY","k":"r","g":"F","n":"Kentucky Correctional Institution for Women (intake)","c":"Pewee Valley","y":"c","sec":"multi","note":"Reception & classification (intake) for women"},{"id":"LAR1","st":"LA","k":"r","g":"M","n":"Elayn Hunt Correctional Center (reception & diagnostic)","c":"St. Gabriel","y":"m","sec":"multi","note":"Reception & classification (intake) center: medical, testing, classification and assignment, usually several weeks"},{"id":"LAR2","st":"LA","k":"r","g":"F","n":"Louisiana Correctional Institute for Women (intake)","c":"St. Gabriel","y":"c","sec":"multi","note":"Reception & classification (intake) for women"},{"id":"MER1","st":"ME","k":"r","g":"M","n":"Maine Correctional Center (reception)","c":"Windham","y":"m","sec":"multi","note":"Reception & classification (intake) center: medical, testing, classification and assignment, usually several weeks"},{"id":"MER2","st":"ME","k":"r","g":"F","n":"Maine Correctional Center (reception)","c":"Windham","y":"c","sec":"multi","note":"Reception & classification (intake) for women"},{"id":"MDR1","st":"MD","k":"r","g":"M","n":"Maryland Reception, Diagnostic and Classification Center","c":"Baltimore","y":"m","sec":"multi","note":"Reception & classification (intake) center: medical, testing, classification and assignment, usually several weeks"},{"id":"MDR2","st":"MD","k":"r","g":"F","n":"Maryland Correctional Institution for Women (intake)","c":"Jessup","y":"c","sec":"multi","note":"Reception & classification (intake) for women"},{"id":"MAR1","st":"MA","k":"r","g":"M","n":"MCI-Concord (reception)","c":"Concord","y":"m","sec":"multi","note":"Reception & classification (intake) center: medical, testing, classification and assignment, usually several weeks"},{"id":"MAR2","st":"MA","k":"r","g":"F","n":"MCI-Framingham (intake)","c":"Framingham","y":"c","sec":"multi","note":"Reception & classification (intake) for women"},{"id":"MIR1","st":"MI","k":"r","g":"M","n":"Charles E. Egeler Reception & Guidance Center","c":"Jackson","y":"m","sec":"multi","note":"Reception & classification (intake) center: medical, testing, classification and assignment, usually several weeks"},{"id":"MIR2","st":"MI","k":"r","g":"F","n":"Women's Huron Valley Correctional Facility (intake)","c":"Ypsilanti","y":"c","sec":"multi","note":"Reception & classification (intake) for women"},{"id":"MNR1","st":"MN","k":"r","g":"M","n":"MCF-St. Cloud (intake)","c":"St. Cloud","y":"m","sec":"multi","note":"Reception & classification (intake) center: medical, testing, classification and assignment, usually several weeks"},{"id":"MNR2","st":"MN","k":"r","g":"F","n":"MCF-Shakopee (intake)","c":"Shakopee","y":"c","sec":"multi","note":"Reception & classification (intake) for women"},{"id":"MSR1","st":"MS","k":"r","g":"M","n":"Central Mississippi Correctional Facility (reception)","c":"Pearl","y":"m","sec":"multi","note":"Reception & classification (intake) center: medical, testing, classification and assignment, usually several weeks"},{"id":"MSR2","st":"MS","k":"r","g":"F","n":"Central Mississippi Correctional Facility (reception)","c":"Pearl","y":"c","sec":"multi","note":"Reception & classification (intake) for women"},{"id":"MOR1","st":"MO","k":"r","g":"M","n":"Fulton Reception & Diagnostic Center","c":"Fulton","y":"m","sec":"multi","note":"Reception & classification (intake) center: medical, testing, classification and assignment, usually several weeks"},{"id":"MOR2","st":"MO","k":"r","g":"F","n":"Women's Eastern Reception, Diagnostic & Correctional Center","c":"Vandalia","y":"c","sec":"multi","note":"Reception & classification (intake) for women"},{"id":"MTR1","st":"MT","k":"r","g":"M","n":"Montana State Prison (reception)","c":"Deer Lodge","y":"m","sec":"multi","note":"Reception & classification (intake) center: medical, testing, classification and assignment, usually several weeks"},{"id":"MTR2","st":"MT","k":"r","g":"F","n":"Montana Women's Prison (intake)","c":"Billings","y":"c","sec":"multi","note":"Reception & classification (intake) for women"},{"id":"NER1","st":"NE","k":"r","g":"M","n":"Diagnostic and Evaluation Center","c":"Lincoln","y":"m","sec":"multi","note":"Reception & classification (intake) center: medical, testing, classification and assignment, usually several weeks"},{"id":"NER2","st":"NE","k":"r","g":"F","n":"Nebraska Correctional Center for Women (intake)","c":"York","y":"c","sec":"multi","note":"Reception & classification (intake) for women"},{"id":"NVR1","st":"NV","k":"r","g":"M","n":"Northern Nevada Correctional Center (intake)","c":"Carson City","y":"m","sec":"multi","note":"Reception & classification (intake) center: medical, testing, classification and assignment, usually several weeks"},{"id":"NVR2","st":"NV","k":"r","g":"F","n":"Florence McClure Women's Correctional Center (intake)","c":"North Las Vegas","y":"c","sec":"multi","note":"Reception & classification (intake) for women"},{"id":"NHR1","st":"NH","k":"r","g":"M","n":"New Hampshire State Prison for Men (reception)","c":"Concord","y":"m","sec":"multi","note":"Reception & classification (intake) center: medical, testing, classification and assignment, usually several weeks"},{"id":"NHR2","st":"NH","k":"r","g":"F","n":"New Hampshire Correctional Facility for Women (intake)","c":"Concord","y":"c","sec":"multi","note":"Reception & classification (intake) for women"},{"id":"NJR1","st":"NJ","k":"r","g":"M","n":"Central Reception and Assignment Facility","c":"Trenton","y":"m","sec":"multi","note":"Reception & classification (intake) center: medical, testing, classification and assignment, usually several weeks"},{"id":"NJR2","st":"NJ","k":"r","g":"F","n":"Edna Mahan Correctional Facility (intake)","c":"Clinton","y":"c","sec":"multi","note":"Reception & classification (intake) for women"},{"id":"NMR1","st":"NM","k":"r","g":"M","n":"Central New Mexico Correctional Facility (reception & diagnostic)","c":"Los Lunas","y":"m","sec":"multi","note":"Reception & classification (intake) center: medical, testing, classification and assignment, usually several weeks"},{"id":"NMR2","st":"NM","k":"r","g":"F","n":"Western New Mexico Correctional Facility (intake)","c":"Grants","y":"c","sec":"multi","note":"Reception & classification (intake) for women"},{"id":"NYR1","st":"NY","k":"r","g":"M","n":"Elmira Correctional Facility (reception)","c":"Elmira","y":"m","sec":"multi","note":"Reception & classification (intake) center: medical, testing, classification and assignment, usually several weeks"},{"id":"NYR2","st":"NY","k":"r","g":"F","n":"Bedford Hills Correctional Facility (reception)","c":"Bedford Hills","y":"c","sec":"multi","note":"Reception & classification (intake) for women"},{"id":"NCR1","st":"NC","k":"r","g":"M","n":"Central Prison (processing)","c":"Raleigh","y":"m","sec":"multi","note":"Reception & classification (intake) center: medical, testing, classification and assignment, usually several weeks"},{"id":"NCR2","st":"NC","k":"r","g":"F","n":"North Carolina Correctional Institution for Women (processing)","c":"Raleigh","y":"c","sec":"multi","note":"Reception & classification (intake) for women"},{"id":"NDR1","st":"ND","k":"r","g":"M","n":"North Dakota State Penitentiary (orientation unit)","c":"Bismarck","y":"m","sec":"multi","note":"Reception & classification (intake) center: medical, testing, classification and assignment, usually several weeks"},{"id":"NDR2","st":"ND","k":"r","g":"F","n":"Dakota Women's Correctional and Rehabilitation Center (intake)","c":"New England","y":"c","sec":"multi","note":"Reception & classification (intake) for women"},{"id":"OHR1","st":"OH","k":"r","g":"M","n":"Correctional Reception Center","c":"Orient","y":"m","sec":"multi","note":"Reception & classification (intake) center: medical, testing, classification and assignment, usually several weeks"},{"id":"OHR2","st":"OH","k":"r","g":"F","n":"Ohio Reformatory for Women (reception)","c":"Marysville","y":"c","sec":"multi","note":"Reception & classification (intake) for women"},{"id":"OKR1","st":"OK","k":"r","g":"M","n":"Lexington Assessment and Reception Center","c":"Lexington","y":"m","sec":"multi","note":"Reception & classification (intake) center: medical, testing, classification and assignment, usually several weeks"},{"id":"OKR2","st":"OK","k":"r","g":"F","n":"Mabel Bassett Correctional Center (reception)","c":"McLoud","y":"c","sec":"multi","note":"Reception & classification (intake) for women"},{"id":"ORR1","st":"OR","k":"r","g":"M","n":"Coffee Creek Intake Center","c":"Wilsonville","y":"m","sec":"multi","note":"Reception & classification (intake) center: medical, testing, classification and assignment, usually several weeks"},{"id":"ORR2","st":"OR","k":"r","g":"F","n":"Coffee Creek Intake Center","c":"Wilsonville","y":"c","sec":"multi","note":"Reception & classification (intake) for women"},{"id":"PAR1","st":"PA","k":"r","g":"M","n":"SCI Camp Hill (diagnostic & classification)","c":"Camp Hill","y":"m","sec":"multi","note":"Reception & classification (intake) center: medical, testing, classification and assignment, usually several weeks"},{"id":"PAR2","st":"PA","k":"r","g":"F","n":"SCI Muncy (diagnostic & classification)","c":"Muncy","y":"c","sec":"multi","note":"Reception & classification (intake) for women"},{"id":"RIR1","st":"RI","k":"r","g":"M","n":"ACI Intake Service Center","c":"Cranston","y":"m","sec":"multi","note":"Reception & classification (intake) center: medical, testing, classification and assignment, usually several weeks"},{"id":"RIR2","st":"RI","k":"r","g":"F","n":"ACI Women's Facilities (intake)","c":"Cranston","y":"c","sec":"multi","note":"Reception & classification (intake) for women"},{"id":"SCR1","st":"SC","k":"r","g":"M","n":"Kirkland Reception & Evaluation Center","c":"Columbia","y":"m","sec":"multi","note":"Reception & classification (intake) center: medical, testing, classification and assignment, usually several weeks"},{"id":"SCR2","st":"SC","k":"r","g":"F","n":"Camille Griffin Graham Correctional Institution (reception)","c":"Columbia","y":"c","sec":"multi","note":"Reception & classification (intake) for women"},{"id":"SDR1","st":"SD","k":"r","g":"M","n":"South Dakota State Penitentiary (admissions & orientation)","c":"Sioux Falls","y":"m","sec":"multi","note":"Reception & classification (intake) center: medical, testing, classification and assignment, usually several weeks"},{"id":"SDR2","st":"SD","k":"r","g":"F","n":"South Dakota Women's Prison (intake)","c":"Pierre","y":"c","sec":"multi","note":"Reception & classification (intake) for women"},{"id":"TNR1","st":"TN","k":"r","g":"M","n":"Bledsoe County Correctional Complex (classification)","c":"Pikeville","y":"m","sec":"multi","note":"Reception & classification (intake) center: medical, testing, classification and assignment, usually several weeks"},{"id":"TNR2","st":"TN","k":"r","g":"F","n":"Debra K. Johnson Rehabilitation Center (intake)","c":"Nashville","y":"c","sec":"multi","note":"Reception & classification (intake) for women"},{"id":"TXR1","st":"TX","k":"r","g":"M","n":"Byrd Unit (diagnostic)","c":"Huntsville","y":"m","sec":"multi","note":"Reception & classification (intake) center: medical, testing, classification and assignment, usually several weeks"},{"id":"TXR2","st":"TX","k":"r","g":"F","n":"Woodman State Jail (reception)","c":"Gatesville","y":"c","sec":"multi","note":"Reception & classification (intake) for women"},{"id":"UTR1","st":"UT","k":"r","g":"M","n":"Utah State Correctional Facility (intake)","c":"Salt Lake City","y":"m","sec":"multi","note":"Reception & classification (intake) center: medical, testing, classification and assignment, usually several weeks"},{"id":"UTR2","st":"UT","k":"r","g":"F","n":"Utah State Correctional Facility (intake)","c":"Salt Lake City","y":"c","sec":"multi","note":"Reception & classification (intake) for women"},{"id":"VTR1","st":"VT","k":"r","g":"M","n":"Southern State Correctional Facility (intake)","c":"Springfield","y":"m","sec":"multi","note":"Reception & classification (intake) center: medical, testing, classification and assignment, usually several weeks"},{"id":"VTR2","st":"VT","k":"r","g":"F","n":"Chittenden Regional Correctional Facility (intake)","c":"South Burlington","y":"c","sec":"multi","note":"Reception & classification (intake) for women"},{"id":"VAR1","st":"VA","k":"r","g":"M","n":"Local or regional jail, then VADOC Central Classification Services","c":"Richmond","y":"m","sec":"multi","note":"Reception & classification (intake) center: medical, testing, classification and assignment, usually several weeks"},{"id":"VAR2","st":"VA","k":"r","g":"F","n":"Fluvanna Correctional Center for Women (intake)","c":"Troy","y":"c","sec":"multi","note":"Reception & classification (intake) for women"},{"id":"WAR1","st":"WA","k":"r","g":"M","n":"Washington Corrections Center (reception)","c":"Shelton","y":"m","sec":"multi","note":"Reception & classification (intake) center: medical, testing, classification and assignment, usually several weeks"},{"id":"WAR2","st":"WA","k":"r","g":"F","n":"Washington Corrections Center for Women (reception)","c":"Gig Harbor","y":"c","sec":"multi","note":"Reception & classification (intake) for women"},{"id":"WVR1","st":"WV","k":"r","g":"M","n":"Regional jail, then WVDCR classification","c":"Charleston","y":"m","sec":"multi","note":"Reception & classification (intake) center: medical, testing, classification and assignment, usually several weeks"},{"id":"WVR2","st":"WV","k":"r","g":"F","n":"Lakin Correctional Center (intake)","c":"West Columbia","y":"c","sec":"multi","note":"Reception & classification (intake) for women"},{"id":"WIR1","st":"WI","k":"r","g":"M","n":"Dodge Correctional Institution (assessment & evaluation)","c":"Waupun","y":"m","sec":"multi","note":"Reception & classification (intake) center: medical, testing, classification and assignment, usually several weeks"},{"id":"WIR2","st":"WI","k":"r","g":"F","n":"Taycheedah Correctional Institution (intake)","c":"Fond du Lac","y":"c","sec":"multi","note":"Reception & classification (intake) for women"},{"id":"WYR1","st":"WY","k":"r","g":"M","n":"Wyoming State Penitentiary (reception)","c":"Rawlins","y":"m","sec":"multi","note":"Reception & classification (intake) center: medical, testing, classification and assignment, usually several weeks"},{"id":"WYR2","st":"WY","k":"r","g":"F","n":"Wyoming Women's Center (intake)","c":"Lusk","y":"c","sec":"multi","note":"Reception & classification (intake) for women"}]);
const FAC=Object.fromEntries(FACILITIES.map(f=>[f.id,f]));
const FAC_SRC='Facility names and locations recalled from general knowledge (not re-verified for this build); renames and closures after 2025 may be missing';
const FAC_VERIFIED={'CT4':'Stateline photo caption, 2025 (York Community Reintegration Center, Niantic)','CT5':'Stateline photo caption, 2025 (York Community Reintegration Center, Niantic)','NY5':'Truthout, 2026 (Bedford Hills Correctional Facility)','WA4':'WA DOC commissary list page (WCCW)'};
function facTag(id){return FAC_VERIFIED[id]?{tag:'VERIFIED',src:FAC_VERIFIED[id]}:{tag:'TYPICAL',src:FAC_SRC}}
function facilitiesFor(state,kind,gender){return FACILITIES.filter(f=>f.st===state&&f.k===kind&&(f.g==='B'||f.g===gender))}
// ===================== 500 CHARGES (generated from real offense types) =====================
// base: [name, category, minMonths, maxMonths, evidence tags, variant set]
const BASE_OFFENSES=[
['Petty theft','property',1,6,['witness','video'],'prop'],['Grand theft','property',12,36,['video','records'],'prop'],['Shoplifting','property',1,6,['video','witness'],'prop'],
['Organized retail theft','property',12,48,['video','phone','records'],'prop'],['Burglary of a dwelling','property',24,84,['search_home','forensic','witness'],'viol'],['Burglary of a vehicle','property',6,24,['forensic','video'],'prop'],
['Commercial burglary','property',12,48,['video','forensic'],'prop'],['Motor vehicle theft','property',12,36,['vehicle_stop','video'],'prop'],['Carjacking','violent',60,180,['witness','lineup','vehicle_stop'],'viol'],
['Unauthorized use of a vehicle','property',3,12,['vehicle_stop'],'prop'],['Receiving stolen property','property',6,36,['search_home','records'],'prop'],['Possession of burglary tools','property',2,12,['vehicle_stop','search_home'],'prop'],
['Criminal trespass','public order',1,6,['witness'],'minor'],['Criminal mischief','property',1,12,['video','witness'],'prop'],['Arson','property',36,180,['forensic','witness'],'viol'],
['Reckless burning','property',3,12,['witness'],'minor'],['Graffiti / vandalism','property',1,6,['video'],'minor'],['Theft of services','property',1,12,['records'],'prop'],
['Embezzlement','white collar',12,96,['records','phone'],'prop'],['Check fraud','white collar',6,36,['records'],'prop'],['Credit card fraud','white collar',12,48,['records','phone'],'prop'],
['Identity theft','white collar',12,60,['phone','records','cell_location'],'prop'],['Forgery','white collar',12,42,['records','forensic'],'prop'],['Counterfeiting','white collar',24,96,['search_home','forensic'],'prop'],
['Insurance fraud','white collar',12,60,['records'],'prop'],['Scheme to defraud','white collar',12,84,['records','phone'],'prop'],['Public assistance fraud','white collar',6,36,['records'],'prop'],
['Tax evasion','white collar',12,60,['records'],'prop'],['Money laundering','white collar',24,120,['records','phone'],'prop'],['Racketeering (state RICO)','white collar',60,240,['phone','records','cell_location'],'org'],
['Extortion','violent',24,120,['phone','witness'],'viol'],['Bribery of a public official','white collar',24,96,['records','phone'],'prop'],['Perjury','justice',12,60,['records'],'minor'],
['Obstruction of justice','justice',6,48,['phone','witness'],'minor'],['Tampering with evidence','justice',12,60,['forensic','witness'],'minor'],['Witness intimidation','justice',12,84,['phone','witness'],'viol'],
['Computer intrusion','white collar',12,60,['phone','records','cell_location'],'prop'],['Harassment','public order',1,12,['phone','witness'],'minor'],['Stalking','violent',12,60,['phone','cell_location','witness'],'viol'],
['Criminal threats','violent',6,36,['phone','witness'],'viol'],['Simple assault','violent',1,11,['witness'],'viol'],['Aggravated assault','violent',24,120,['witness','forensic'],'viol'],
['Battery','violent',1,12,['witness','video'],'viol'],['Domestic battery (adult)','violent',3,24,['witness','statement'],'viol'],['Assault on a police officer','violent',12,60,['video','witness'],'viol'],
['Resisting arrest','public order',2,11,['video','witness'],'minor'],['Disorderly conduct','public order',1,3,['witness'],'minor'],['Public intoxication','public order',1,2,['witness'],'minor'],
['Driving under the influence','traffic',1,6,['vehicle_stop','blood_test','statement'],'dui'],['DUI causing serious injury','traffic',24,96,['vehicle_stop','blood_test','forensic'],'dui2'],['Vehicular manslaughter','violent',36,180,['blood_test','forensic','witness'],'dui2'],
['Leaving the scene of an accident','traffic',3,36,['video','vehicle_stop'],'prop'],['Reckless driving','traffic',1,6,['vehicle_stop','video'],'minor'],['Driving with a suspended license','traffic',1,6,['vehicle_stop'],'minor'],
['Evading police in a vehicle','traffic',12,36,['vehicle_stop','video'],'prop'],['Possession of a controlled substance','drug',6,36,['search_home','vehicle_stop','dog_sniff'],'drug'],['Possession with intent to distribute','drug',24,120,['search_home','dog_sniff','phone'],'drug'],
['Drug trafficking','drug',60,240,['phone','cell_location','search_home'],'drug'],['Drug manufacturing','drug',36,180,['search_home','forensic'],'drug'],['Cultivation of marijuana (where illegal)','drug',6,36,['search_home','thermal'],'minor'],
['Possession of drug paraphernalia','drug',1,6,['vehicle_stop','dog_sniff'],'minor'],['Prescription fraud','drug',6,36,['records'],'prop'],['Unlawful possession of a firearm','weapons',12,48,['vehicle_stop','search_home'],'gun'],
['Felon in possession of a firearm','weapons',24,96,['vehicle_stop','search_home','phone'],'gun'],['Carrying a concealed weapon without a license','weapons',3,24,['vehicle_stop','frisk'],'gun'],['Possession of a stolen firearm','weapons',12,60,['search_home'],'gun'],
['Unlawful discharge of a firearm','weapons',12,48,['witness','forensic'],'gun'],['Firearms trafficking','weapons',36,180,['phone','records'],'gun'],['Robbery','violent',36,120,['witness','lineup','video'],'viol'],
['Armed robbery','violent',60,240,['witness','lineup','video'],'viol'],['Home-invasion robbery','violent',72,300,['witness','forensic','search_home'],'viol'],['Kidnapping (adult victim)','violent',60,300,['witness','cell_location'],'viol'],
['False imprisonment','violent',12,48,['witness'],'viol'],['Involuntary manslaughter','violent',24,96,['forensic','witness'],'hom'],['Voluntary manslaughter','violent',48,180,['forensic','witness','statement'],'hom'],
['Second-degree murder','violent',180,480,['forensic','witness','statement'],'hom'],['First-degree murder','violent',300,600,['forensic','cell_location','statement'],'hom'],['Probation violation','justice',6,30,['records'],'minor'],
['Parole violation','justice',6,24,['records'],'minor'],['Failure to appear','justice',1,12,['records'],'minor'],['Bail jumping','justice',12,36,['records'],'minor'],
['Escape from custody','justice',12,60,['video','witness'],'minor'],['Animal cruelty','property',3,24,['witness','video'],'prop'],['Illegal gambling operation','public order',6,36,['records','phone'],'prop'],
['Poaching','environmental',1,12,['witness','forensic'],'minor'],['Illegal dumping of hazardous waste','environmental',6,36,['records','forensic'],'prop'],['Unlicensed contracting fraud','white collar',3,24,['records'],'prop'],
['Financial exploitation of an elderly adult','white collar',12,96,['records','phone'],'prop'],['Securities fraud','white collar',24,120,['records','phone'],'prop'],['Mortgage fraud','white collar',24,96,['records'],'prop'],
['Health care fraud','white collar',24,120,['records'],'prop'],['Unemployment insurance fraud','white collar',6,36,['records'],'prop'],['Cargo theft','property',12,60,['video','cell_location'],'prop'],
['Catalytic converter theft','property',6,24,['video','vehicle_stop'],'prop'],['Metal theft (copper wire)','property',6,24,['video','records'],'prop'],['Package theft','property',1,12,['video'],'prop'],
['Smash-and-grab burglary','property',12,48,['video','cell_location'],'prop'],['Wildlife trafficking','environmental',12,60,['records','phone'],'prop'],['Contempt of court','justice',1,6,['records'],'minor']];
const VARIANTS={
 prop:[['',1],[' (value over $1,000)',1.5],[' (value over $25,000)',2.5],[' — second offense',1.5],[' — attempted',0.6],[' — conspiracy to commit',0.8]],
 viol:[['',1],[' with a deadly weapon',1.8],[' causing serious bodily injury',2],[' — attempted',0.6],[' — habitual offender',2.2],[' — accessory after the fact',0.4]],
 minor:[['',1],[' — second offense',1.5],[' — third or subsequent offense',2.2],[' — while on probation',1.6]],
 dui:[['',1],[' — second offense',2],[' — third offense (felony)',8],[' with BAC of 0.15 or higher',1.6],[' with a passenger under supervision',1.3],[' on a suspended license',1.5]],
 dui2:[['',1],[' — prior DUI conviction',1.5],[' — fled the scene',1.6]],
 drug:[[' (cocaine)',1],[' (heroin)',1.1],[' (methamphetamine)',1.1],[' (fentanyl)',1.4],[' (MDMA)',0.9],[' (LSD)',0.8],[' (psilocybin)',0.7],[' (oxycodone without prescription)',0.9],[' (marijuana, large quantity)',0.6],[' — near a school zone',1.6],[' — second offense',1.6]],
 gun:[['',1],[' — loaded',1.3],[' — with altered serial number',1.6],[' — second offense',1.7],[' — during a drug offense',2.2]],
 org:[['',1],[' — leader of enterprise',1.6],[' — conspiracy',0.8]],
 hom:[['',1],[' — attempted',0.6],[' — with a firearm enhancement',1.3]]};
function levelFor(max){if(max<=6)return'Misdemeanor';if(max<=12)return'Gross misdemeanor';if(max<=36)return'Felony – 4th degree';if(max<=84)return'Felony – 3rd degree';if(max<=180)return'Felony – 2nd degree';return'Felony – 1st degree'}
function buildCharges(){const out=[],seen=new Set();
  const all=[];BASE_OFFENSES.forEach(b=>VARIANTS[b[5]].forEach((v,vi)=>all.push([b,v,vi])));
  all.sort((a,b)=>a[2]-b[2]); // base offenses first, then first variant of each, etc.
  for(const [b,[suf,m]] of all){const name=b[0]+suf;if(seen.has(name))continue;seen.add(name);
    const mn=Math.max(1,Math.round(b[2]*m)),mx=Math.max(mn+1,Math.min(720,Math.round(b[3]*m)));const sev=mx<=12?1:mx<=96?2:3;
    out.push([name,levelFor(mx),mn,mx,sev,b[1],b[4]]);if(out.length===500)break}
  return out}
const CHARGES=buildCharges();

// ===================== REAL CASE LAW (landmark U.S. Supreme Court decisions) =====================
const LAW={
 miranda:['Miranda v. Arizona','384 U.S. 436 (1966)','Statements from custodial interrogation are inadmissible unless the suspect was warned of the right to silence and to counsel.'],
 gideon:['Gideon v. Wainwright','372 U.S. 335 (1963)','A defendant who cannot afford a lawyer in a felony case must be appointed one.'],
 argersinger:['Argersinger v. Hamlin','407 U.S. 25 (1972)','No one may be jailed for any offense, even a misdemeanor, without counsel unless they waived it.'],
 stack:['Stack v. Boyle','342 U.S. 1 (1951)','Bail set higher than reasonably needed to ensure appearance is "excessive" under the Eighth Amendment.'],
 salerno:['United States v. Salerno','481 U.S. 739 (1987)','Pretrial detention without bail for dangerousness can be constitutional with proper procedures.'],
 hurtado:['Hurtado v. California','110 U.S. 516 (1884)','States are not required to use grand juries; a preliminary hearing and information can be used instead.'],
 mapp:['Mapp v. Ohio','367 U.S. 643 (1961)','Evidence from an unconstitutional search is excluded from state criminal trials.'],
 terry:['Terry v. Ohio','392 U.S. 1 (1968)','Police may stop and frisk with reasonable suspicion that a person is armed and dangerous.'],
 riley:['Riley v. California','573 U.S. 373 (2014)','Police generally need a warrant to search a cell phone seized at arrest.'],
 carpenter:['Carpenter v. United States','585 U.S. 296 (2018)','Getting historical cell-site location records is a search that generally needs a warrant.'],
 gant:['Arizona v. Gant','556 U.S. 332 (2009)','A car may be searched after arrest only if the arrestee can reach it or it likely holds evidence of the crime of arrest.'],
 rodriguez:['Rodriguez v. United States','575 U.S. 348 (2015)','Police may not prolong a traffic stop for a dog sniff without reasonable suspicion.'],
 caballes:['Illinois v. Caballes','543 U.S. 405 (2005)','A dog sniff during a lawful, not-prolonged traffic stop is not a search.'],
 jardines:['Florida v. Jardines','569 U.S. 1 (2013)','Bringing a drug dog onto a home\'s front porch is a search.'],
 kyllo:['Kyllo v. United States','533 U.S. 27 (2001)','Using thermal imaging to see inside a home is a search requiring a warrant.'],
 payton:['Payton v. New York','445 U.S. 573 (1980)','Police need a warrant to enter a home to make a routine arrest.'],
 mcneely:['Missouri v. McNeely','569 U.S. 141 (2013)','Alcohol dissipating in the blood does not automatically justify a warrantless blood draw.'],
 birchfield:['Birchfield v. North Dakota','579 U.S. 438 (2016)','Breath tests may be taken without a warrant after a DUI arrest; blood tests may not.'],
 manson:['Manson v. Brathwaite','432 U.S. 98 (1977)','Suggestive identifications are admitted if reliable under the totality of circumstances.'],
 brady:['Brady v. Maryland','373 U.S. 83 (1963)','Prosecutors must disclose evidence favorable to the accused that is material to guilt or punishment.'],
 barker:['Barker v. Wingo','407 U.S. 514 (1972)','Speedy-trial claims weigh length of delay, the reason, the defendant\'s assertion of the right and prejudice.'],
 santobello:['Santobello v. New York','404 U.S. 257 (1971)','When a plea rests on a prosecutor\'s promise, the promise must be kept.'],
 boykin:['Boykin v. Alabama','395 U.S. 238 (1969)','A guilty plea must be shown on the record to be knowing and voluntary.'],
 alford:['North Carolina v. Alford','400 U.S. 25 (1970)','A defendant may plead guilty while maintaining innocence if the evidence strongly supports guilt.'],
 frye:['Missouri v. Frye','566 U.S. 134 (2012)','Defense counsel must communicate formal plea offers to the defendant.'],
 lafler:['Lafler v. Cooper','566 U.S. 156 (2012)','Bad advice that leads a defendant to reject a plea offer can be ineffective assistance.'],
 baldwin:['Baldwin v. New York','399 U.S. 66 (1970)','The jury right applies when more than six months\' imprisonment is authorized; petty offenses can be tried by a judge.'],
 duncan:['Duncan v. Louisiana','391 U.S. 145 (1968)','The Sixth Amendment right to a jury trial applies to serious offenses in state courts.'],
 ramos:['Ramos v. Louisiana','590 U.S. 83 (2020)','A state jury must be unanimous to convict of a serious offense.'],
 batson:['Batson v. Kentucky','476 U.S. 79 (1986)','Prosecutors may not strike jurors because of race.'],
 crawford:['Crawford v. Washington','541 U.S. 36 (2004)','Testimonial statements of absent witnesses are barred unless the defendant had a chance to cross-examine.'],
 smithaz:['Smith v. Arizona','602 U.S. 779 (2024)','A substitute expert cannot relay an absent lab analyst\'s statements as the basis for an opinion if they are testimonial.'],
 faretta:['Faretta v. California','422 U.S. 806 (1975)','A defendant may choose to represent themselves if the waiver of counsel is knowing and intelligent.'],
 griffin:['Griffin v. California','380 U.S. 609 (1965)','The prosecution may not comment on a defendant\'s decision not to testify.'],
 winship:['In re Winship','397 U.S. 358 (1970)','Every element of a crime must be proved beyond a reasonable doubt.'],
 apprendi:['Apprendi v. New Jersey','530 U.S. 466 (2000)','Any fact (other than a prior conviction) that raises the maximum sentence must be found by a jury beyond a reasonable doubt.'],
 blakely:['Blakely v. Washington','542 U.S. 296 (2004)','The "statutory maximum" for Apprendi is the most a judge may impose based on facts found by the jury or admitted.'],
 erlinger:['Erlinger v. United States','602 U.S. 821 (2024)','Whether prior offenses happened on different occasions (for a career-offender enhancement) must be decided by a jury.'],
 strickland:['Strickland v. Washington','466 U.S. 668 (1984)','Ineffective-assistance claims require deficient performance and a reasonable probability of a different result.'],
 jackson:['Jackson v. Virginia','443 U.S. 307 (1979)','On review, evidence is sufficient if any rational juror could find guilt beyond a reasonable doubt.'],
 bruen:['New York State Rifle & Pistol Ass\'n v. Bruen','597 U.S. 1 (2022)','Gun regulations must be consistent with the nation\'s historical tradition of firearm regulation.'],
 rahimi:['United States v. Rahimi','602 U.S. 680 (2024)','Disarming people found to pose a credible threat to others is consistent with the Second Amendment.'],
 melendez:['Melendez-Diaz v. Massachusetts','557 U.S. 305 (2009)','Forensic lab certificates are testimonial; the analyst must be available for cross-examination.'],
 miller:['United States v. Miller','425 U.S. 435 (1976)','Bank records held by a third party are not protected by the Fourth Amendment.'],
 douglas:['Douglas v. California','372 U.S. 353 (1963)','Indigent defendants have a right to appointed counsel for their first appeal as of right.']};
const LAW_SRC='Landmark U.S. Supreme Court decisions; holdings paraphrased for the game (not legal advice)';
const EVIDENCE={search_home:{d:'a search of your home',law:['payton','mapp'],p:0.18},vehicle_stop:{d:'a search of your car after a traffic stop',law:['gant','mapp'],p:0.22},phone:{d:'data taken from your phone',law:['riley'],p:0.28},
 cell_location:{d:'months of cell-site location records',law:['carpenter'],p:0.25},dog_sniff:{d:'a drug-dog alert',law:['rodriguez','caballes','jardines'],p:0.24},thermal:{d:'a thermal-imaging scan of your home',law:['kyllo'],p:0.4},
 blood_test:{d:'a blood test drawn after your arrest',law:['mcneely','birchfield'],p:0.3},frisk:{d:'a pat-down on the street',law:['terry'],p:0.2},statement:{d:'statements you made to detectives',law:['miranda'],p:0.25},
 lineup:{d:'an eyewitness identification from a show-up',law:['manson'],p:0.15},forensic:{d:'a forensic lab report',law:['melendez','smithaz'],p:0.12},witness:{d:'a recorded statement from a witness who will not testify',law:['crawford'],p:0.3,ex:1},
 video:{d:'surveillance video that may not be properly authenticated',law:[],p:0.08,ex:1},records:{d:'your bank and business records obtained by subpoena',law:['miller'],p:0.04}};
function lawCard(k){const l=LAW[k];return l?{k,name:l[0],cite:l[1],holding:l[2]}:null}
// Randomized legal process for a case (deterministic from the run seed)
function genProceedings(S,ci){const C=CHARGES[ci];const maxAuth=C[3];const months=S.case.charges[0].months;const st=[];const add=(type,title,text,law,choice)=>st.push({type,title,text,law:(law||[]).map(lawCard).filter(Boolean),choice:choice||null});
  const tag=C[6][Math.floor(rnd(S)*C[6].length)];const ev=EVIDENCE[tag]||EVIDENCE.witness;
  const mirandaOK=rnd(S)<0.8;const felony=maxAuth>12;const grand=felony&&rnd(S)<0.5;const indigent=true;
  const pretrialDays=felony?ri(S,60,300):ri(S,14,90);
  add('arrest','Arrest',`You are arrested for ${C[0]}. Key evidence: ${ev.d}. ${mirandaOK?'Officers read you your Miranda rights before questioning.':'Detectives question you before reading your rights.'}`,mirandaOK?['miranda']:['miranda']);
  add('first','First appearance',`A judge informs you of the charge. You cannot afford a lawyer, so a public defender is appointed.`,felony?['gideon']:['argersinger']);
  const noBail=C[4]===3&&rnd(S)<0.4;const bail=noBail?0:Math.round((C[4]===1?500:C[4]===2?5000:50000)*(0.5+rnd(S)*2)/100)*100;
  add('bail','Bail hearing',noBail?'The prosecution asks for detention without bail as a danger to the community. After a hearing, the judge orders you held.':`Bail is set at $${bail.toLocaleString()}. You can't post it, so you stay in jail awaiting trial.`,noBail?['salerno']:['stack']);
  if(felony)add('charging',grand?'Grand jury':'Preliminary hearing',grand?'A grand jury hears the prosecution\'s evidence in secret and returns an indictment.':'At a preliminary hearing a judge finds probable cause and you are held to answer on an information.',['hurtado']);
  else add('charging','Complaint filed','The prosecutor files a misdemeanor complaint.',[]);
  add('arraign','Arraignment','You enter a plea of not guilty.',[]);
  const supLaw=(!mirandaOK&&tag!=='statement')?['miranda']:ev.law;const supP=(!mirandaOK?0.35:ev.p);
  add('motion','Pretrial motion',`Your lawyer can move to ${ev.ex&&mirandaOK?'exclude':'suppress'} ${!mirandaOK&&tag!=='statement'?'your unwarned statements':ev.d}.`,supLaw,{k:'suppress',opts:['File the motion to suppress','Skip it']});
  const brady=rnd(S)<0.2;if(brady)add('brady','Discovery dispute','Shortly before trial, the defense learns the prosecution withheld a witness interview that helps you. The judge grants a continuance and orders disclosure.',['brady']);
  if(pretrialDays>180)add('speedy','Speedy-trial motion',`It has been ${pretrialDays} days. Your lawyer argues the delay violates your right to a speedy trial. The judge denies the motion after weighing the factors.`,['barker']);
  const offer=Math.max(1,Math.round(months*(0.45+rnd(S)*0.3)));
  add('plea','Plea negotiations',`The prosecutor offers a plea: ${fmtMonths(offer)} if you plead guilty${C[4]>1?' to a reduced count':''}. Going to trial risks ${fmtMonths(months)} or more.`,['frye','santobello','boykin','alford'],{k:'plea',opts:['Accept the plea (guilty)','Alford plea (maintain innocence)','Reject — go to trial']});
  const jury=maxAuth>6;const batson=jury&&rnd(S)<0.18;const lab=C[6].includes('forensic')||tag==='blood_test'||C[5]==='drug';
  st.push({type:'trialinfo',jury,batson,lab,law:[]});
  return{steps:st,offer,months,jury,ev:tag,supP,pretrialDays,lab,batson,maxAuth,enh:C[4]===3&&rnd(S)<0.35}}
function trialSteps(P){const st=[];const add=(type,title,text,law,choice)=>st.push({type,title,text,law:(law||[]).map(lawCard).filter(Boolean),choice:choice||null});
  if(P.jury){add('voir','Jury selection','Twelve jurors are chosen after questioning.'+(P.batson?' The defense objects that the prosecutor struck jurors because of race; the judge requires race-neutral reasons and seats one juror back.':''),P.batson?['duncan','batson']:['duncan'])}
  else add('bench','Bench trial','No jury: the most you can get is six months or less, so a judge decides your case alone.',['baldwin']);
  add('state','Prosecution\'s case','The state calls its witnesses.'+(P.lab?' The lab analyst who ran the tests testifies and is cross-examined.':' Your lawyer cross-examines each one.'),P.lab?['crawford','smithaz']:['crawford']);
  add('defense','Defense case','Do you testify? You have the right not to, and the prosecutor cannot comment on your silence.',['griffin'],{k:'testify',opts:['Testify in your own defense','Remain silent']});
  add('verdict','Verdict',P.jury?'The jury deliberates and returns a unanimous verdict: guilty.':'The judge finds you guilty beyond a reasonable doubt.',P.jury?['ramos','winship']:['winship']);
  if(P.enh)add('enh','Sentencing enhancement','The prosecution seeks a sentence above the normal range. '+(P.jury?'Because it raises the maximum, the jury must find the aggravating fact beyond a reasonable doubt — and it does.':'You did not waive a jury on the enhancement, so it cannot be applied.'),['apprendi','blakely']);
  return st}
function finalizeCourt(S,choices){const P=S.case.proc;const C=CHARGES[S.case.charges[0].idx];let months=P.months,status='Convicted at trial',lesser=false;
  if(choices.suppress===0){const won=rnd(S)<P.supP;P.supWon=won;logA(S,'Motion to suppress '+(won?'GRANTED — key evidence excluded.':'denied.'),true);if(won){months=Math.max(1,Math.round(months*0.65));lesser=true}}
  if(choices.plea===0||choices.plea===1){months=lesser?Math.max(1,Math.round(P.offer*0.7)):P.offer;status=choices.plea===0?'Pleaded guilty':'Alford plea (guilty plea, innocence maintained)';S.case.appeal.status='eligible';S.case.pleaWaiver=true}
  else{if(choices.testify===0){const r=rnd(S);months=Math.round(months*(r<0.4?0.9:r<0.7?1:1.1));P.testified=r<0.4?'helped':r<0.7?'neutral':'hurt'}
    if(P.enh&&P.jury)months=Math.round(months*1.25);if(lesser)status='Convicted of a lesser included offense'}
  months=Math.max(1,months);const ch=S.case.charges[0];ch.months=months;ch.status=status;S.sentenceDays=months*30;
  S.creditDays+=P.pretrialDays;// credit for time served before trial
  const unified=rv(S,'unified');S.finalFacility=months<12?'jail':(unified?'unified':'prison');
  S.events=S.events.filter(e=>e.type!=='transfer');
  if((S.finalFacility==='prison'||(S.finalFacility==='unified'&&S.prisonFac!==S.jailFac))&&!S.case.pending)schedule(S,S.t+rv(S,'transferDay')*D,'transfer',{},true);
  logA(S,'Case resolved: '+status+'. Sentence '+fmtMonths(months)+'. '+P.pretrialDays+' days of pretrial jail credit applied.',true);
  return{months,status}}

// ===================== COMMISSARY =====================
const ITEMS=[];
function I(id,name,cat,price,fx,avail,restr){ITEMS.push({id,name,cat,price,fx:fx||{},avail:avail||'b',restr:restr!==false})}
[['ramen_ch','Ramen noodles, chicken',.35],['ramen_chili','Ramen noodles, chili',.35],['ramen_beef','Ramen noodles, beef',.35],['rice','Instant rice pouch',1.10],['beans','Refried beans pouch',1.95],['chili','Chili with beans pouch',2.75],['tuna','Tuna pouch',1.85],['mackerel','Mackerel pouch',1.75],['chicken','Chicken breast pouch',3.25],['sausage','Summer sausage',2.95],['beefstick','Beef stick',.95],['cheese','Squeeze cheese',2.10],['jcheese','Jalapeño squeeze cheese',2.20],['pb','Peanut butter',2.85],['jelly','Grape jelly',1.95],['honeybun','Honey bun',1.00],['ocookie','Oatmeal cookies',1.50],['scookie','Sandwich cookies',1.90],['choc','Chocolate bar',1.25],['pcandy','Peanut candy bar',1.15],['hcandy','Hard candy bag',1.40],['gummy','Gummy bears',1.35],['tchips','Tortilla chips',1.80],['puffs','Cheese puffs',1.35],['pchips','Potato chips',1.45],['hotfries','Spicy corn fries',1.40],['rinds','Pork rinds',1.25],['pretzel','Pretzels',1.30],['trail','Trail mix',2.10],['peanuts','Salted peanuts',1.10],['seeds','Sunflower seeds',1.05],['crackers','Saltine crackers',1.60],['tortilla','Flour tortillas',2.40],['oats','Instant oatmeal packets',2.25],['cereal','Cereal bowl',1.40],['coffee','Instant coffee',4.50,{stress:-6}],['creamer','Coffee creamer',2.25],['sweet','Sweetener packets',1.50],['tea','Tea bags',2.10,{stress:-4}],['drink','Drink mix',1.20],['cocoa','Hot cocoa mix',1.90,{stress:-4}],['soda','Soda (plastic bottle)',.85],['electro','Electrolyte drink mix',1.40,{health:2}],['hotsauce','Hot sauce',1.60],['season','Seasoning mix',1.25],['mayo','Mayonnaise packets',.50]].forEach((a,i)=>I(a[0],a[1],'Food',a[2],a[3]||{hunger:-(8+(i%5)*3),stress:-1},'b',true));
[['soap','Bar soap',.80],['shampoo','Shampoo',2.25],['condit','Conditioner',2.25],['tpaste','Toothpaste',1.90],['tbrush','Short toothbrush',.55],['floss','Floss loops',1.40],['deod','Deodorant (clear)',2.10],['lotion','Lotion',2.40],['lipbalm','Lip balm',1.10],['comb','Comb',.40],['hairgrease','Hair grease',2.15],['razor','Disposable razor',.90,'p'],['shave','Shave cream',2.30,'p'],['clipper','Nail clipper',1.10,'p'],['tissue','Tissue pack',.95],['detergent','Laundry detergent bag',1.80],['sandals','Shower sandals',2.90],['pads','Menstrual pads',2.10],['tampons','Tampons',2.50]].forEach(a=>I(a[0],a[1],'Hygiene',a[2],{hygiene:12,stress:-1},a[3]||'b',true));
[['apap','Acetaminophen (packet)',1.25,{health:6}],['ibu','Ibuprofen (packet)',1.25,{health:6}],['antacid','Antacid',1.40,{health:3}],['allergy','Allergy tablets',2.00,{health:4}],['cough','Cough drops',1.20,{health:3}],['antifung','Antifungal cream',3.10,{health:5}],['hydro','Hydrocortisone cream',2.80,{health:4}]].forEach(a=>I(a[0],a[1],'OTC medicine',a[2],a[3],'b',true));
[['stamp','First-class stamp',.78],['envelope','Envelope',.10],['paper','Writing paper pad',1.75],['pen','Flexible pen',.45],['card','Greeting card',1.30],['addrbook','Address book',1.10],['legalpad','Legal pad',2.15],['carbon','Carbon paper',1.50],['ribbon','Typewriter ribbon',6.50,'p']].forEach(a=>I(a[0],a[1],'Writing',a[2],{},a[3]||'b',true));
[['tshirt','White T-shirt',4.50],['boxers','Boxer shorts',3.50],['socks3','Socks, 3-pack',4.25],['thermtop','Thermal top',9.00],['thermbot','Thermal bottoms',9.00],['beanie','Knit cap',5.50,'p'],['sweatshirt','Gray sweatshirt',14.00,'p'],['sweatpants','Gray sweatpants',13.00,'p'],['sneakers','Canvas/athletic shoes',48.00,'p'],['shorts','Gym shorts',8.00,'p']].forEach(a=>I(a[0],a[1],'Clothing',a[2],{stress:-2},a[3]||'b',false));
[['tablet','Clear-case tablet','tablet',140],['earbuds','Earbuds','earbuds',12],['charger','Tablet charger','charger',15],['radio','Clear AM/FM radio','radio',35],['mp3','Clear MP3 player','mp3',89],['tv','13-inch clear TV','tv',199],['fan','Clear fan','fan',30],['lamp','Clear reading lamp','lamp',22],['watch','Digital watch','watch',18],['calculator','Calculator','calculator',9],['typewriter','Clear typewriter','typewriter',230],['batteries','AA batteries 4-pack','batteries',4.20]].forEach(a=>I(a[0],a[1],'Electronics',a[3],{tech:a[2]},['earbuds','watch','calculator','tablet'].includes(a[0])?'b':'p',false));
const ITEM=Object.fromEntries(ITEMS.map(i=>[i.id,i]));
function techAllowed(S){return rv(S,facKey(S,'tech'))}
function inRestricted(S){return S.t<S.restrictUntil||S.t<S.segUntil}
function catalog(S){
  const mult=rv(S,'priceMult');const restricted=inRestricted(S);const tech=techAllowed(S);
  return ITEMS.filter(it=>{
    if(it.avail==='p'&&S.facility==='jail')return false;
    if(it.cat==='Electronics'&&!tech.includes(it.fx.tech))return false;
    if(restricted&&(!it.restr||it.cat==='Clothing'))return false;
    if(S.char.gender==='M'&&(it.id==='pads'||it.id==='tampons'))return false;
    return true;
  }).map(it=>({...it,price:r2(it.price*mult)}));
}

// ===================== FIXED NPC REGISTRY (1,000) =====================
const FIRST_M=['James','Robert','Michael','David','Carlos','Anthony','Kevin','Brian','Jose','Daniel','Marcus','Eric','Jason','Travis','Derek','Miguel','Aaron','Nathan','Shawn','Keith','Luis','Gregory','Terrence','Dustin','Omar','Patrick','Raymond','Victor','Wesley','Hector','Curtis','Jerome','Kyle','Andre','Felix'];
const FIRST_F=['Maria','Jessica','Ashley','Angela','Brenda','Crystal','Danielle','Erica','Gina','Heather','Isabel','Jasmine','Karen','Latoya','Melissa','Nicole','Pamela','Rachel','Sandra','Tiffany','Vanessa','Wendy','Yolanda','Amber','Carmen','Diane','Felicia','Kimberly','Lorena','Monique'];
const LAST=['Adams','Alvarez','Baker','Barnes','Bennett','Brooks','Bryant','Butler','Campbell','Carter','Castro','Coleman','Collins','Cooper','Cruz','Diaz','Edwards','Evans','Flores','Foster','Garcia','Gomez','Gonzalez','Gray','Griffin','Hall','Harris','Henderson','Hernandez','Hill','Howard','Jackson','Jenkins','Johnson','Jones','Kelly','Lee','Lewis','Long','Lopez','Martin','Martinez','Mitchell','Moore','Morgan','Murphy','Nelson','Ortiz','Parker','Patterson','Perez','Peterson','Phillips','Powell','Ramirez','Reed','Richardson','Rivera','Rogers','Ross'];
const TRAITS=['calm','hot-tempered','talkative','quiet','funny','religious','studious','loyal','suspicious','generous','anxious','ambitious','weary','proud','patient','blunt'];
const JOBS=['kitchen','laundry','porter','library','yard crew','maintenance','tutor','barber','unassigned','commissary runner'];
const SPEECH=['formal','casual','soft-spoken','rapid','dry humor','preachy','few words','storyteller'];
const LIKES=['chess','cards','basketball','handball','drawing','letters','music','reading','workouts','cooking spreads','TV','dominoes','poetry','scripture study'];
const OFFENSES=['property','drug','violent','fraud','DUI','weapons','probation violation'];
const HAIR=['bald','buzz','short','braids','curly','long','gray','ponytail'];
const SCHED=['early riser','worker','yard regular','reader','night owl'];
// 24 hand-written characters: [poolIndex, gender, first, last, nick, age, job, likes, backstory, steps]
// steps: [text, [label, fx], [label, fx]]
const HAND=[
[0,'M','Walter','Price','Deacon',61,'library',['scripture study','chess'],'Twenty-two years in. Runs a quiet Bible study and keeps the peace on the tier.',[
 ['"New faces always look at the floor first. Look up. Nobody here is going to hand you hope — you build it."',['Ask how he lasted 22 years',{rel:4,stress:-4}],['Say you don\'t need advice',{rel:-3}]],
 ['"My granddaughter turns eighteen next month. I write like a man who learned in here. Help me with a letter?"',['Help him write it (1 hr)',{rel:8,time:60,rep:2}],['Say you\'re busy',{rel:-2}]],
 ['"Parole board in three weeks. Twenty-two years and my hands still shake."',['Practice his statement with him',{rel:10,stress:-5,flag:'deacon_board'}],['Tell him not to get his hopes up',{rel:-6}]]]],
[1,'M','Luis','Ocampo','Chef',34,'kitchen',['cooking spreads','cards'],'Kitchen lead. Can turn ramen, chips and a squeeze cheese into a holiday.',[
 ['"You eat the tray food? Brave. Bring me ramen and chips sometime, I\'ll show you a real spread."',['Ask him to teach you',{rel:4,flag:'spread_lesson'}],['Shrug him off',{rel:-1}]],
 ['"I\'m sick and the kitchen boss counts heads. Cover my shift? Officer already okayed it."',['Cover the shift (4 hrs)',{rel:8,time:240,rep:3}],['Decline',{rel:-4}]],
 ['"When I get out I want a food truck. Help me write the numbers down?"',['Work on his business plan',{rel:10,stress:-4,time:60}],['Tell him it\'s a dream',{rel:-5}]]]],
[2,'M','Darnell','Hughes','Counsel',28,'library',['reading','chess'],'Self-taught in the law library. Knows filing deadlines by heart.',[
 ['"Let me see your paperwork. Most folks here never read their own judgment."',['Show him your case file',{rel:4,prep:3}],['Keep it private',{rel:0}]],
 ['"I\'ve got a brief due and my hands cramp. You type?"',['Type his brief (2 hrs)',{rel:8,time:120,prep:2}],['Say no',{rel:-3}]],
 ['"Got a ruling back. They affirmed. I\'m still filing the next one."',['Help him start the petition',{rel:10,prep:3,time:60}],['Tell him to let it go',{rel:-6}]]]],
[3,'M','Kevin','Moss','Ledger',45,'tutor',['reading','cards'],'Former accountant. Anxious, precise, terrified of the yard.',[
 ['"Do you know if count usually runs late? I need to call my wife before she leaves for work."',['Tell him what you know',{rel:4}],['Ignore him',{rel:-2}]],
 ['"She filed for divorce. I keep doing math on how long until I\'m out and it never comes out right."',['Sit with him a while',{rel:8,stress:2,time:30}],['Tell him to toughen up',{rel:-6,stress:-1}]],
 ['"Let me show you how to stretch your account. Nobody budgets in here and everybody\'s broke."',['Learn budgeting',{rel:8,stress:-5,flag:'budget'}],['Pass',{rel:-1}]]]],
[4,'M','Tommy','Reyes','Kid',22,'unassigned',['basketball','music'],'First time inside. Talks too much when he\'s scared, which is always.',[
 ['"Yo — is it true they take your stuff if your box is too full? I don\'t even have stuff."',['Explain property rules',{rel:5,rep:1}],['Laugh at him',{rel:-5}]],
 ['"Some guys keep asking me to hold things for them. I don\'t know what to say."',['Tell him to say no and talk to staff',{rel:8,rep:2}],['Stay out of it',{rel:-2,stress:-1}]],
 ['"I got into the GED class. You think I can actually pass?"',['Quiz him on fractions',{rel:10,time:60,stress:-3}],['Shrug',{rel:-3}]]]],
[5,'M','Arthur','Bell','Pops',70,'unassigned',['dominoes','TV'],'Seventy and diabetic. Moves slowly, misses nothing.',[
 ['"Sit down, sit down. You play dominoes or you just stand around?"',['Play a game (30 min)',{rel:5,stress:-5,time:30}],['Not now',{rel:-1}]],
 ['"My sugar\'s off and sick call is a two-day wait. Walk with me to medical?"',['Walk him to medical',{rel:10,rep:3,time:30}],['Tell him to file a request',{rel:-3}]],
 ['"I\'m getting moved to the medical unit. Take my old radio — paperwork\'s done, it\'s legit."',['Thank him',{rel:6,item:{radio:1},stress:-3}],['Refuse politely',{rel:2}]]]],
[6,'M','Andre','Fields','Clippers',39,'barber',['music','cards'],'Tier barber. Hears every rumor first and repeats about half.',[
 ['"Sit, I\'ll line you up. Tell me something nobody knows."',['Get a haircut, small talk',{rel:4,hygiene:10,time:30}],['Pass',{rel:0}]],
 ['"Word is there\'s a shakedown this week. Don\'t keep nothing extra."',['Thank him',{rel:5,flag:'shakedown_tip'}],['Call it gossip',{rel:-3}]],
 ['"My son made honor roll. Eleventh grade. I cut his hair in a photo — look."',['Celebrate with him',{rel:10,stress:-4}],['Nod and leave',{rel:-2}]]]],
[7,'M','Cole','Brennan','Red',31,'laundry',['handball','workouts'],'Quick temper, quicker apology. Owes money to people he shouldn\'t.',[
 ['"You looking at me? ...Sorry. Long day. Long year."',['Tell him it\'s fine',{rel:5}],['Stare back',{rel:-6,stress:6}]],
 ['"I need ten bucks of store till Friday. I\'m good for it."',['Lend him ramen and coffee',{rel:8,money:-5,flag:'lent_cole'}],['Say no',{rel:-4}]],
 ['"I signed up for anger management. Don\'t laugh."',['Encourage him',{rel:10,rep:2}],['Laugh',{rel:-10,stress:4}]]]],
[8,'M','Victor','Kane','Bishop',50,'porter',['chess','reading'],'Tier chess champion eleven years running.',[
 ['"Chess? I\'ll spot you a rook."',['Play (45 min)',{rel:5,stress:-4,time:45}],['Decline',{rel:-1}]],
 ['"Tournament Saturday in the dayroom. You\'re entered. Don\'t embarrass me."',['Practice openings with him',{rel:8,time:60,rep:2}],['Withdraw',{rel:-4}]],
 ['"You took a game off me. Nobody\'s done that since 2019."',['Shake his hand',{rel:10,rep:4}],['Gloat',{rel:-4,rep:1}]]]],
[9,'M','Sam','Whitfield','Books',26,'kitchen',['basketball','reading'],'Working on his GED for the third time.',[
 ['"Reading out loud makes me feel dumb."',['Offer to read with him',{rel:5}],['Say nothing',{rel:-1}]],
 ['"Practice test tomorrow. Help me study?"',['Study with him (1 hr)',{rel:8,time:60,stress:-2}],['Not tonight',{rel:-3}]],
 ['"I passed. I PASSED."',['Celebrate loudly',{rel:12,stress:-6,rep:2}],['Congratulate him',{rel:8}]]]],
[10,'M','Ray','Dominguez','Mop',44,'porter',['TV','dominoes'],'Porter. Knows the officers\' moods better than they do.',[
 ['"Watch the new officer on second shift. Not mean, just by the book."',['Thank him',{rel:4,flag:'officer_tip'}],['Ignore',{rel:-1}]],
 ['"Help me mop the dayroom and the sergeant might remember your name for a job."',['Help (1 hr)',{rel:8,time:60,flag:'job_ref',rep:2}],['Decline',{rel:-3}]],
 ['"My mom passed. They let me watch the service on video."',['Sit with him',{rel:12,stress:3}],['Give him space',{rel:4}]]]],
[11,'M','Pete','Lindqvist','Swede',57,'maintenance',['reading','letters'],'Fourth DUI. Runs the Thursday recovery meeting.',[
 ['"Thursday meeting, classroom, seven. Coffee\'s terrible. Come anyway."',['Say you\'ll come',{rel:5,stress:-3}],['Decline',{rel:-1}]],
 ['"I\'m two years sober inside. That\'s the easy part, they tell me."',['Ask what the hard part is',{rel:8,stress:-3}],['Change the subject',{rel:-2}]],
 ['"My daughter wrote back for the first time in six years."',['Read the letter with him',{rel:12,stress:-5}],['Congratulate him',{rel:6}]]]],
[12,'M','Marcus','Okafor','Sketch',35,'unassigned',['drawing','poetry'],'Draws portraits from photographs for a few stamps.',[
 ['"Got a photo of your people? I can draw it. Pencils only."',['Ask him to draw your family',{rel:5,flag:'portrait'}],['Not now',{rel:0}]],
 ['"Portrait\'s done. Took me four nights."',['Pay him 5 stamps-worth',{rel:8,money:-4,bond:6}],['Just thank him',{rel:3,bond:3}]],
 ['"Art program wants to show my work in the visiting room."',['Help him pick pieces',{rel:10,stress:-3,rep:2}],['Shrug',{rel:-3}]]]],
[13,'M','Hank','Doyle','Sarge',48,'maintenance',['workouts','reading'],'Army veteran. Nights are the hard part.',[
 ['"Don\'t mind me at night. I talk in my sleep. Sometimes I yell."',['Say it\'s okay',{rel:5}],['Complain',{rel:-6}]],
 ['"The VA rep comes Tuesdays. I never go."',['Offer to walk over with him',{rel:10,rep:2}],['Leave it',{rel:-1}]],
 ['"Slept six hours straight. First time this year."',['Be glad with him',{rel:10,stress:-4}],['Nod',{rel:3}]]]],
[14,'M','Eli','Navarro','Strings',30,'yard crew',['music','handball'],'Plays guitar in the music program on Wednesdays.',[
 ['"You like music? What\'d you listen to outside?"',['Talk music',{rel:5,stress:-4}],['Shrug',{rel:-1}]],
 ['"I wrote a song for my mom. Will you listen?"',['Listen (20 min)',{rel:8,stress:-5,time:20}],['Not now',{rel:-3}]],
 ['"Program\'s doing a show for families. I want you on the sign-up sheet."',['Sign up',{rel:10,rep:3,bond:4}],['Decline',{rel:-4}]]]],
[15,'M','Bobby','Tran','Fold',41,'laundry',['cards','TV'],'Runs laundry. Gets clothes back faster for people he likes.',[
 ['"Your whites are gray. Bring them Tuesday."',['Thank him',{rel:4,hygiene:8}],['Ignore',{rel:-1}]],
 ['"Lost a set of sheets. Sergeant thinks I sold them. I didn\'t."',['Offer to vouch for him',{rel:10,rep:-1}],['Stay out of it',{rel:-3}]],
 ['"Cleared. Found them in the wrong cart. I owe you."',['Accept',{rel:10,rep:2}],['Say forget it',{rel:8}]]]],
[700,'F','Gloria','Hayes','Mama G',52,'tutor',['scripture study','reading'],'Mentor to every new arrival. Firm, warm, tired.',[
 ['"First week is the worst. Eat, sleep, call home. That\'s the job."',['Thank her',{rel:5,stress:-5}],['Brush her off',{rel:-3}]],
 ['"I\'m tutoring reading. Need a helper Tuesdays."',['Volunteer (1 hr)',{rel:8,time:60,rep:3}],['Decline',{rel:-3}]],
 ['"I\'m up for clemency review. Help me gather letters?"',['Help her',{rel:12,prep:1,time:60}],['Too much',{rel:-4}]]]],
[701,'F','Nina','Castillo','Nina',24,'kitchen',['letters','music'],'Has a three-year-old son with her mother. Counts days by his birthdays.',[
 ['"Do you think he\'ll remember me? He\'s three."',['Say yes, if she keeps writing',{rel:6,stress:-2}],['Say you don\'t know',{rel:0}]],
 ['"Help me pick a card for his birthday?"',['Help her pick',{rel:8}],['Not now',{rel:-2}]],
 ['"Video visit was approved. He sang to me."',['Celebrate',{rel:12,stress:-5}],['Smile',{rel:5}]]]],
[702,'F','Becky','Lowe','Becks',37,'laundry',['workouts','cards'],'In recovery. Brutally honest. Never misses yard.',[
 ['"Yard\'s at one. Walk laps with me or don\'t."',['Walk laps',{rel:5,health:4,time:30}],['Don\'t',{rel:-1}]],
 ['"Ninety days clean in here. Feels like nothing and everything."',['Ask how she\'s doing it',{rel:8,stress:-3}],['Change subject',{rel:-2}]],
 ['"Got into the treatment unit. I leave the tier Monday."',['Wish her well',{rel:10,stress:-2}],['Say you\'ll miss her',{rel:12,stress:2}]]]],
[703,'F','Tasha','Green','Clerk',29,'library',['reading','letters'],'Law library clerk. Knows where every form lives.',[
 ['"Need forms? Appeals, grievances, property — I\'ve got all of them."',['Ask for appeal forms',{rel:4,prep:3}],['Not now',{rel:0}]],
 ['"People miss deadlines because nobody writes the date down. Write it down."',['Mark your deadline',{rel:5,prep:2}],['Laugh it off',{rel:-2}]],
 ['"I start paralegal correspondence classes next month."',['Encourage her',{rel:10,rep:2}],['Shrug',{rel:-3}]]]],
[704,'F','Mei','Zhou','Teach',33,'tutor',['chess','reading'],'Former bookkeeper. Teaches math with commissary prices.',[
 ['"If ramen\'s 35 cents and you get 40 cents an hour, how long for a coffee?"',['Do the math with her',{rel:5,stress:-2}],['Groan',{rel:-1}]],
 ['"Want to co-teach the budgeting class?"',['Yes (2 hrs)',{rel:8,time:120,rep:3,flag:'budget'}],['No',{rel:-3}]],
 ['"Three of my students got jobs in commissary."',['Congratulate her',{rel:10}],['Nod',{rel:3}]]]],
[705,'F','Dottie','Fisher','Grandma',66,'unassigned',['letters','TV'],'Thirty years in. Knits for anyone who asks, when yarn is allowed.',[
 ['"Sit down, honey. You look like a weather report."',['Sit and talk',{rel:5,stress:-5,time:20}],['Keep moving',{rel:-1}]],
 ['"I knit you a cap. Don\'t tell anyone, they\'ll all want one."',['Thank her',{rel:8,stress:-3}],['Refuse',{rel:-4}]],
 ['"My hearing\'s Thursday. Thirty years. I don\'t know who I\'ll be out there."',['Stay with her that evening',{rel:12,stress:2}],['Say good luck',{rel:5}]]]],
[706,'F','Rosa','Ibarra','Rosie',41,'kitchen',['cooking spreads','music'],'Kitchen. Sings while she works. Feeds the new ones.',[
 ['"You\'re skin and bones. Here — extra tortilla, don\'t tell."',['Thank her',{rel:5,hunger:-15}],['Decline',{rel:0}]],
 ['"Spread night Friday. Bring something."',['Bring ramen and cheese',{rel:8,stress:-5}],['Skip it',{rel:-3}]],
 ['"My daughter\'s getting married. They\'ll video call me in."',['Help her plan what to say',{rel:12}],['Congratulate',{rel:5}]]]],
[707,'F','Kara','Novak','Bolt',27,'yard crew',['basketball','workouts'],'Former college athlete. Short fuse, big heart.',[
 ['"You play? We\'re one short."',['Play a game',{rel:5,health:3,stress:-4,time:45}],['Pass',{rel:-2}]],
 ['"Got a write-up for mouthing off. Stupid."',['Talk her down',{rel:8}],['Agree it was stupid',{rel:-3}]],
 ['"Coach program wants me as a trainer."',['Encourage her',{rel:10,rep:2}],['Shrug',{rel:-3}]]]]
];
const HAND_BY_POOL={};HAND.forEach(h=>HAND_BY_POOL[h[0]]=h);
function buildRegistry(){
  const rng=mulberry(20261130);const R=[];
  for(let id=0;id<1000;id++){
    const male=id<700;const k=male?id:id-700;
    const nf=male?35:30;const a=k%nf,b=Math.floor(k/nf);
    let first=(male?FIRST_M:FIRST_F)[a],last=LAST[(a*7+b)%60];
    const r=()=>rng();
    const p={id,num:(male?'M':'W')+String(100000+id*37%90000).padStart(6,'0'),gender:male?'M':'F',
      age:19+Math.floor(r()*50),height:+(1.55+r()*0.4).toFixed(2),build:['slim','average','heavy','muscular'][Math.floor(r()*4)],
      skin:Math.floor(r()*8),hair:HAIR[Math.floor(r()*HAIR.length)],facial:male&&r()<0.4,
      traits:[TRAITS[Math.floor(r()*16)],TRAITS[Math.floor(r()*16)]],offense:OFFENSES[Math.floor(r()*OFFENSES.length)],
      monthsLeft:1+Math.floor(r()*120),job:JOBS[Math.floor(r()*JOBS.length)],schedule:SCHED[Math.floor(r()*SCHED.length)],
      speech:SPEECH[Math.floor(r()*SPEECH.length)],likes:[LIKES[Math.floor(r()*LIKES.length)],LIKES[Math.floor(r()*LIKES.length)]],
      dislikes:[LIKES[Math.floor(r()*LIKES.length)]],rels:[]};
    if(p.traits[0]===p.traits[1])p.traits.pop();
    if(p.likes[0]===p.likes[1])p.likes.pop();
    const h=HAND_BY_POOL[id];
    if(h){first=h[2];last=h[3];p.nick=h[4];p.age=h[5];p.job=h[6];p.likes=h[7];p.backstory=h[8];p.hand=true}
    p.name=first+' '+last;
    const pool=male?700:300,base=male?0:700;
    p.rels=[{id:base+((k+11)%pool),type:['friend','rival','cousin','former cellmate'][k%4]},{id:base+((k*3+5)%pool),type:['friend','owes money to','card partner','rival'][(k>>1)%4]}];
    R.push(p);
  }
  return R;
}
const REG=buildRegistry();
const regHash=R=>fnv(R.map(p=>p.id+':'+p.name+':'+p.age+':'+p.job).join('|'));
const REGISTRY_HASH=regHash(REG);
function facilitySet(state,ftype,gender){
  const h=fnv(state+'|'+ftype+'|'+gender);
  const male=gender==='M';const pool=male?700:300,base=male?0:700;
  const ids=[];const used=new Set();
  const handPool=male?HAND.filter(x=>x[1]==='M').map(x=>x[0]):HAND.filter(x=>x[1]==='F').map(x=>x[0]);
  const si=STATES.findIndex(s=>s[0]===state);
  for(let j=0;j<6;j++){const id=handPool[(si*3+j+(ftype==='jail'?0:5))%handPool.length];if(!used.has(id)){used.add(id);ids.push(id)}}
  let k=0;while(ids.length<60){const id=base+((h+k*97)%pool);k++;if(!used.has(id)){used.add(id);ids.push(id)}}
  return ids;
}

// ===================== FAMILY =====================
const FAMILY=[
 {name:'Carol',rel:'Mother',age:63,means:40,dist:'45 min drive',bond:70},
 {name:'Marcus',rel:'Brother',age:35,means:25,dist:'3 hr drive',bond:50},
 {name:'Jordan',rel:'Partner',age:31,means:30,dist:'20 min, no car',bond:65},
 {name:'Riley',rel:'Daughter',age:19,means:5,dist:'college, 5 hr bus',bond:60},
 {name:'Ray',rel:'Uncle',age:58,means:50,dist:'out of state',bond:40,visitDenied:true}];

// ===================== RUN STATE =====================
function newRun(o){
  o=o||{};const f=o.force||{};
  const seed=(o.seed>>>0)||((fnv(String(o.state)+String(Date.now()))>>>0)||1);
  const st=new Date(o.start!=null?o.start:Date.now());const cal=[st.getFullYear(),st.getMonth(),st.getDate()];CAL=cal.slice();
  const S={v:1,seed,rng:seed|0,t:st.getHours()*60+st.getMinutes(),cal,state:o.state||'CA',
    char:{name:o.name||'Alex Doe',age:Math.max(18,o.age||30),gender:o.gender==='F'?'F':'M'},
    money:0,inv:{},issued:[],meters:{health:80,stress:60,hunger:30,hygiene:70,rep:50},
    npcRel:{},npcMem:{},npcStep:{},family:FAMILY.map(m=>({...m,approved:false})),
    events:[],log:[],bookmarks:[],flags:{},orders:[],songs:[],battery:100,techOn:{},
    restrictUntil:0,segUntil:0,lockdownUntil:0,writeups:0,creditDays:0,lostDays:0,weekSpend:0,
    job:null,hoursWorked:0,course:null,annSeq:0,ann:'',stop:null,pendingChoice:null,activeVisit:null,released:false,summary:null};
  const ci=(f.charge!=null&&f.charge>=0)?f.charge:Math.floor(rnd(S)*CHARGES.length);
  const C=CHARGES[ci];
  const months=Math.max(1,Math.round((C[2]+rnd(S)*(C[3]-C[2]))*rv(S,'sentenceMult')));
  S.sentenceDays=months*30;
  const unified=rv(S,'unified');
  S.finalFacility=months<12?'jail':(unified?'unified':'prison');
  S.facility=unified?'unified':'jail';
  const jl=facilitiesFor(S.state,'j',S.char.gender),pl=facilitiesFor(S.state,'p',S.char.gender);
  S.jailFac=(o.jailFac&&FAC[o.jailFac]&&jl.includes(FAC[o.jailFac]))?o.jailFac:jl[0].id;S.prisonFac=(o.prisonFac&&FAC[o.prisonFac]&&pl.includes(FAC[o.prisonFac]))?o.prisonFac:pl[0].id;S.facId=S.jailFac;
  S.custody=['minimum','medium','maximum'][C[4]-1];
  S.case={charges:[{name:C[0],level:C[1],status:'Convicted at trial',months,day:0,idx:ci}],
    appeal:{status:'eligible',deadline:rv(S,'appealDays')*D+S.t,lawyer:null,outcome:null},pending:null,prep:0,petitions:[],parole:null};
  S.case.proc=genProceedings(S,ci);
  const isPending=f.pending!=null?!!f.pending:rnd(S)<0.35;
  if(isPending){
    let pi=Math.floor(rnd(S)*CHARGES.length);if(CHARGES[pi][4]>2)pi=pi%20;
    S.case.pending={idx:pi,name:CHARGES[pi][0],level:CHARGES[pi][1],status:'Pending — awaiting hearing',hearings:0};
    schedule(S,S.t+ri(S,8,16)*D+(9*60-S.t%D+D)%D,'hearing',{},true);
  }
  assignCell(S,f.cellmate);
  S.issued=issueFor(S);
  if(rv(S,'tabletIssued')&&techAllowed(S).includes('tablet'))S.inv.tablet=1;
  S.vendor=rv(S,'vendor');
  S.family.forEach((m,i)=>schedule(S,S.t+(2+i)*D+600,'approval',{i},false));
  schedule(S,S.t+2*D+700,'deposit',{i:0,amt:40},true);
  if((S.finalFacility==='prison'||(S.finalFacility==='unified'&&S.prisonFac!==S.jailFac))&&!isPending)schedule(S,S.t+rv(S,'transferDay')*D,'transfer',{},true);
  classify(S,S.facility==='jail'?'jail':'reception');
  logA(S,'Booked into '+facilityName(S)+'. Charge: '+C[0]+'. Sentence: '+fmtMonths(months)+'.',true);
  return S;
}
function fmtMonths(m){return m>=12?(Math.floor(m/12)+' yr'+(m>=24?'s':'')+(m%12?' '+(m%12)+' mo':'')):m+' mo'}
function curFac(S){return FAC[S.facId]||null}
function facilityName(S){const f=curFac(S);if(f)return f.n+', '+f.c+', '+S.state;
  if(S.facility==='jail')return rv(S,'jailName');
  return (S.facility==='unified'?'Unified Correctional Center — ':'State Correctional Facility — ')+RULES[S.state].name+' (fictional facility)';
}
function assignCell(S,force){
  const set=facilitySet(S.state,S.facId||S.facility,S.char.gender);S.npcSet=set;
  const p=S.custody==='maximum'?0.45:S.custody==='medium'?0.65:0.8;
  const has=force!=null?!!force:rnd(S)<p;
  S.cellmate=has?set[Math.floor(rnd(S)*set.length)]:null;
  if(S.cellmate!=null&&S.npcRel[S.cellmate]==null)S.npcRel[S.cellmate]=50;
}
function issueFor(S){
  const list=rv(S,facKey(S,'issued')).map(([n,q])=>({name:n,qty:q,wear:100}));
  if(S.char.gender==='F')list.push({name:'Bra',qty:3,wear:100},{name:'Menstrual pads (monthly)',qty:1,wear:100});
  return list;
}
function logA(S,text,imp){S.log.push({t:S.t,text,imp:!!imp});if(S.log.length>400)S.log.shift();if(imp)S.bookmarks.push({t:S.t,label:text.slice(0,60)});if(S.bookmarks.length>200)S.bookmarks.shift()}
function announce(S,text){S.ann=text;S.annSeq++}
function schedule(S,t,type,data,imp){S.events.push({t,type,data:data||{},imp:!!imp});S.events.sort((a,b)=>a.t-b.t)}
const dayOf=S=>Math.floor(S.t/D), mod=S=>S.t%D, wday=S=>{useCalendar(S);return dayDate(dayOf(S)).getDay()};
function served(S){return dayOf(S)}
function projectedRelease(S){
  const gt=S.facility==='jail'?rv(S,'jailGoodTimePct'):rv(S,'goodTimePct');
  return Math.max(1,Math.round(S.sentenceDays*(1-gt)-S.creditDays+S.lostDays));
}
function dateStr(t){const d=dayDate(Math.floor(t/D));return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')}
function dateOf(t){return dayDate(Math.floor(t/D))}
function tOfDate(y,m,d){const a=dayDate(0);return Math.round((new Date(y,m,d)-a)/86400000)*D}
function timeStr(t){const m=t%D;return String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0')}
function isLocked(S){const m=mod(S);return m>=1290||m<390||(m>=900&&m<930)||S.t<S.lockdownUntil||S.t<S.segUntil}
function stop(S,label){if(!S.stop)S.stop=label}

// ===================== SIMULATION =====================
function simMinute(S){
  if(S.released)return;
  S.t++;if(S.role==='guard')guardMinute(S);const m=mod(S),M=S.meters;
  M.hunger=clamp(M.hunger+0.035,0,100);M.hygiene=clamp(M.hygiene-0.02,0,100);
  if(m%60===0){
    let st=0;if(S.cellmate!=null)st+=(50-(S.npcRel[S.cellmate]||50))*0.01;
    st+=(isLocked(S)?0.15:-0.1)+(M.hunger>80?0.4:0)+(S.writeups*0.05);
    if(S.techOn.radio||S.techOn.mp3||S.techOn.tv)st-=0.3;
    M.stress=clamp(M.stress+st,0,100);
    if(M.hunger>85||M.hygiene<15)M.health=clamp(M.health-0.3,0,100);else M.health=clamp(M.health+0.05,0,100);
    if(S.techOn.radio||S.techOn.mp3||S.techOn.tablet){S.battery=clamp(S.battery-2,0,100);if(S.battery<=0){S.techOn={};announce(S,'Your batteries died.')}}
  }
  if(m===0)dailyTick(S);
  if(m===360){announce(S,'COUNT TIME. Stand for count.');}
  if(m===390){announce(S,'Count clear. Breakfast — chow hall.');meal(S)}
  if(m===690){announce(S,'Lunch — chow hall.');meal(S)}
  if(m===900){announce(S,'COUNT TIME. Return to your cell.')}
  if(m===930)announce(S,'Count clear. Dayroom open.');
  if(m===1020){announce(S,'Dinner — chow hall.');meal(S)}
  if(m===1290)announce(S,'Lockdown. Return to cells.');
  if(m===1320)announce(S,'Lights out.');
  if(S.job&&m>=480&&m<840&&m%60===0&&wday(S)>0&&wday(S)<6&&!isLocked(S))S.hoursWorked++;
  while(S.events.length&&S.events[0].t<=S.t){const e=S.events.shift();processEvent(S,e)}
  if(S.activeVisit&&S.t>S.activeVisit.until){const fm=S.family[S.activeVisit.i];fm.bond=clamp(fm.bond-4,0,100);logA(S,'Missed a visit from '+fm.name+'. They waited.',true);S.activeVisit=null}
  if(S.t%60===0)TL.push(S);
}
function meal(S){S.meters.hunger=clamp(S.meters.hunger-28,0,100)}
function dailyTick(S){
  if(S.role==='guard'){S.weekSpend=0;return}
  const wd=wday(S);
  S.issued.forEach(it=>it.wear=clamp(it.wear-0.6,0,100));
  S.family.forEach(f=>f.bond=clamp(f.bond-0.4,0,100));
  if(wd===1)S.weekSpend=0;
  if(wd===5&&S.job){const pay=r2(S.hoursWorked*rv(S,facKey(S,'wage')));S.hoursWorked=0;if(pay>0){S.money=r2(S.money+pay);logA(S,'Wages posted: $'+pay.toFixed(2)+'.')}else logA(S,'Work week logged. This assignment is unpaid here.')}
  if(wd===0)S.family.forEach((f,i)=>{if(f.means>0&&f.bond>35&&rnd(S)<0.25+f.bond/300){const amt=Math.round(f.means*(0.4+rnd(S)*0.8));schedule(S,S.t+ri(S,1,3)*D+600,'deposit',{i,amt},false)}});
  if(rnd(S)<0.14){const i=Math.floor(rnd(S)*S.family.length);if(S.family[i].bond>30)schedule(S,S.t+660,'mail',{i,kind:'letter'},true)}
  const r=rnd(S);
  if(r<0.03){S.lockdownUntil=S.t+D;announce(S,'Facility lockdown. All movement suspended.');logA(S,'Facility-wide lockdown for 24 hours.',true)}
  else if(r<0.07)schedule(S,S.t+ri(S,9,15)*60,'shakedown',{},true);
  else if(r<0.10)schedule(S,S.t+ri(S,13,16)*60,'conflict',{},true);
  if(S.meters.stress>88&&rnd(S)<0.15)writeUp(S,'Disrespect to staff (stress-related)');
  if(served(S)>=projectedRelease(S)&&!S.case.pending&&!(S.case.appeal.status==='retrial'))release(S,'Sentence completed');
}
function writeUp(S,why){S.writeups++;S.lostDays+=10;S.restrictUntil=S.t+14*D;S.meters.rep=clamp(S.meters.rep+2,0,100);logA(S,'Disciplinary write-up: '+why+'. Lost 10 days good time; commissary restricted 14 days.',true);stop(S,'Write-up')}
function release(S,why){S.released=true;S.summary={why,days:served(S),writeups:S.writeups,credit:S.creditDays,money:S.money,bonds:S.family.map(f=>f.name+': '+Math.round(f.bond)),friends:Object.entries(S.npcRel).filter(([k,v])=>v>=70).length};logA(S,'RELEASED — '+why,true);stop(S,'Release')}
function processEvent(S,e){
  const d=e.data;
  switch(e.type){
  case 'approval':{const f=S.family[d.i];f.approved=true;logA(S,f.name+' ('+f.rel+') approved for calls'+(f.visitDenied?'; visit application denied (old record).':' and visits.'));break}
  case 'deposit':{const f=S.family[d.i];S.money=r2(S.money+d.amt);logA(S,f.name+' deposited $'+d.amt+' to your trust account.',true);break}
  case 'mail':{const f=S.family[d.i];f.bond=clamp(f.bond+3,0,100);S.meters.stress=clamp(S.meters.stress-6,0,100);logA(S,'Mail call: '+(d.kind==='reply'?'reply':'letter')+' from '+f.name+'.',true);stop(S,'Mail');break}
  case 'delivery':{const o=S.orders.find(x=>x.id===d.oid);if(!o)break;S.orders=S.orders.filter(x=>x!==o);let refund=0,out=[];
    o.lines.forEach(l=>{if(rnd(S)<0.06){refund+=l.price*l.qty;out.push(ITEM[l.id].name)}else{S.inv[l.id]=(S.inv[l.id]||0)+l.qty}});
    if(refund){S.money=r2(S.money+refund)}logA(S,'Commissary delivered.'+(out.length?' Out of stock (refunded): '+out.join(', '):''),true);break}
  case 'hearing':{const p=S.case.pending;if(!p)break;p.hearings++;const offer=Math.max(1,Math.round((CHARGES[p.idx][2]+CHARGES[p.idx][3])/4));p.status='Hearing held — plea offered';
    S.pendingChoice={type:'plea',offer,text:'Pending charge: '+p.name+'. The prosecutor offers a plea: '+fmtMonths(offer)+' added to your sentence. Reject it and the case goes to trial.'};logA(S,'Court hearing on pending charge.',true);stop(S,'Court');break}
  case 'trial':{const p=S.case.pending;if(!p)break;const pc=clamp(0.68-S.case.prep*0.02,0.35,0.9);
    if(rnd(S)<pc){const C=CHARGES[p.idx];const mo=Math.round(C[2]+rnd(S)*(C[3]-C[2]));S.sentenceDays+=mo*30;S.case.charges.push({name:p.name,level:p.level,status:'Convicted at trial (formerly pending)',months:mo,day:served(S)});logA(S,'Trial on pending charge: GUILTY. '+fmtMonths(mo)+' added.',true)}
    else{S.case.charges.push({name:p.name,level:p.level,status:'Acquitted',months:0,day:served(S)});logA(S,'Trial on pending charge: NOT GUILTY.',true)}
    S.case.pending=null;afterPending(S);stop(S,'Court');break}
  case 'retrial':{const ch=S.case.charges[0];if(rnd(S)<clamp(0.6-S.case.prep*0.02,0.3,0.85)){ch.status='Convicted again at retrial';logA(S,'Retrial: convicted again. Original sentence stands.',true)}else{ch.status='Acquitted at retrial';S.sentenceDays=Math.min(S.sentenceDays,served(S)+1);logA(S,'Retrial: NOT GUILTY on original charge.',true)}S.case.appeal.status='decided';stop(S,'Court');break}
  case 'transfer':{if(S.case.pending){schedule(S,S.t+7*D,'transfer',{},true);break}
    S.facility=rv(S,'unified')?'unified':'prison';const rc=rv(S,'unified')?null:facilitiesFor(S.state,'r',S.char.gender)[0];if(rc&&rc.id!==S.prisonFac&&FAC[S.prisonFac]&&FAC[S.prisonFac].n!==rc.n){S.facId=rc.id;S.atReception=true;schedule(S,S.t+ri(S,21,45)*D,'assign',{},true)}else S.facId=S.prisonFac||S.facId;classify(S,'reception');{const pf=FAC[S.facId];if(pf&&pf.sec==='max'&&S.custody!=='maximum'){S.custody='maximum';logA(S,'Assigned to a maximum-security facility; housed at maximum custody.')}}S.issued=issueFor(S);S.techOn={};
    const keep=techAllowed(S);Object.keys(S.inv).forEach(k=>{const it=ITEM[k];if(it&&it.cat==='Electronics'&&!keep.includes(it.fx.tech))delete S.inv[k]});
    if(rv(S,'tabletIssued'))S.inv.tablet=1;assignCell(S,null);S.npcRel[S.cellmate]=S.npcRel[S.cellmate]||50;
    logA(S,'Transferred to '+facilityName(S)+'. Jail clothing returned; new property issued. Custody: '+S.custody+'.',true);
    if(S.state==='CA')schedule(S,S.t+30*D,'vendorChange',{},true);
    stop(S,'Transfer');break}
  case 'vendorChange':{const lost=S.songs.length;S.songs=[];S.vendor='Securus (new contract)';logA(S,'Tablet vendor changed: ViaPath tablet exchanged for a Securus tablet. '+(lost?lost+' purchased songs did not transfer.':'')+' (Mirrors the 2026 CDCR transition.)',true);stop(S,'Vendor change');break}
  case 'shakedown':{const lim=rv(S,facKey(S,'propLimit'));let total=Object.values(S.inv).reduce((a,b)=>a+b,0);const taken=[];
    if(S.flags.shakedown_tip){logA(S,'Shakedown — you were ready. Nothing taken.',true);delete S.flags.shakedown_tip;break}
    for(const k of Object.keys(S.inv)){if(total<=lim)break;const ex=Math.min(S.inv[k],total-lim);S.inv[k]-=ex;total-=ex;if(!S.inv[k])delete S.inv[k];taken.push(ITEM[k].name)}
    const tech=techAllowed(S);Object.keys(S.inv).forEach(k=>{const it=ITEM[k];if(it.cat==='Electronics'&&!tech.includes(it.fx.tech)){delete S.inv[k];taken.push(it.name)}});
    logA(S,'Cell shakedown. '+(taken.length?'Confiscated (over property limit): '+[...new Set(taken)].join(', '):'Nothing confiscated.'),true);stop(S,'Shakedown');break}
  case 'conflict':{if(S.t<S.segUntil)break;S.pendingChoice={type:'conflict',text:'In the dayroom someone accuses you of taking their seat at the TV and steps close. Officers are across the room.'};stop(S,'Incident');break}
  case 'visit':{const f=S.family[d.i];S.activeVisit={i:d.i,until:S.t+120,step:0};announce(S,'Visit: '+f.name+' is in the visiting room.');logA(S,'Visit: '+f.name+' arrived. Go to the visiting room (2 hours).',true);stop(S,'Visit');break}
  case 'appeal':{const A=S.case.appeal;
    if(d.step==='record'){A.status='record prepared';schedule(S,S.t+45*D,'appeal',{step:'briefs'},false);logA(S,'Appeal: trial record prepared.')}
    else if(d.step==='briefs'){A.status='briefs filed';const oral=rnd(S)<0.3;schedule(S,S.t+(oral?40:60)*D,'appeal',{step:oral?'argument':'ruling'},true);logA(S,'Appeal: briefs filed.'+(oral?' Oral argument scheduled.':''))}
    else if(d.step==='argument'){A.status='argued';schedule(S,S.t+30*D,'appeal',{step:'ruling'},true);logA(S,'Appeal: oral argument held.',true)}
    else if(d.step==='ruling'){const bonus=Math.min(0.08,S.case.prep*0.006)+(A.lawyer==='hired'?0.04:0);const r=rnd(S);
      if(r<0.05){A.outcome='Dismissed (procedural)';}
      else if(r<0.05+0.10+bonus){A.outcome='Sentence modified (reduced 20%)';S.sentenceDays=Math.round(S.sentenceDays*0.8)}
      else if(r<0.05+0.10+bonus+0.07+bonus/2){A.outcome='Reversed and remanded for new trial';schedule(S,S.t+60*D,'retrial',{},true)}
      else A.outcome='Affirmed';
      A.status=A.outcome.startsWith('Reversed')?'retrial':'decided';logA(S,'APPEAL RULING: '+A.outcome+'.',true);stop(S,'Appeal ruling')}
    break}
  case 'petition':{const P=S.case.petitions.find(p=>p.id===d.id);if(!P)break;const ok=rnd(S)<0.06+Math.min(0.06,S.case.prep*0.004);P.status=ok?'Granted — sentence reduced 15%':'Denied';if(ok)S.sentenceDays=Math.round(S.sentenceDays*0.85);logA(S,'Post-conviction petition: '+P.status+'.',true);stop(S,'Petition ruling');break}
  case 'parole':{const score=0.25+Math.min(0.2,S.creditDays/300)+(S.meters.rep-50)/400-S.writeups*0.08+S.family.reduce((a,f)=>a+f.bond,0)/2500+(S.flags.deacon_board?0.02:0);
    if(rnd(S)<score){S.case.parole='Granted';logA(S,'PAROLE GRANTED. Release in 30 days.',true);schedule(S,S.t+30*D,'paroleRelease',{},true)}
    else{S.case.parole='Denied — next review in 12 months';logA(S,'Parole denied. Next review in 12 months.',true);schedule(S,S.t+365*D,'parole',{},true)}
    stop(S,'Parole hearing');break}
  case 'paroleRelease':release(S,'Released on parole');break;
  case 'assign':{S.facId=S.prisonFac;S.atReception=false;assignCell(S,null);S.npcRel[S.cellmate]=S.npcRel[S.cellmate]||50;logA(S,'Classification complete. Transferred from reception to '+facilityName(S)+'.',true);stop(S,'Transfer');break}
  case 'reclass':classify(S,'reclass');stop(S,'Reclassification');break;
  }
}
function afterPending(S){
  if(S.finalFacility==='jail'&&S.sentenceDays>=360)S.finalFacility=rv(S,'unified')?'unified':'prison';
  if((S.finalFacility==='prison'&&S.facility==='jail'||S.finalFacility==='unified'&&S.facId===S.jailFac&&S.prisonFac!==S.jailFac)&&!S.events.some(e=>e.type==='transfer'))schedule(S,S.t+7*D,'transfer',{},true);
  if(S.facility!=='jail'&&rv(S,'parole')&&!S.events.some(e=>e.type==='parole'))scheduleParole(S);
}
function scheduleParole(S){const at=Math.round(S.sentenceDays*rv(S,'paroleAt'));const when=Math.max(dayOf(S)+30,at);if(when<projectedRelease(S)-30)schedule(S,when*D+600,'parole',{},true)}

// ===================== TIMELINE (snapshots + rewind/branch) =====================
const TL={hourly:[],daily:[],seq:0,push(S){const s={t:S.t,q:++this.seq,j:JSON.stringify(S)};this.hourly.push(s);if(this.hourly.length>24*21)this.hourly.shift();if(S.t%D===0){this.daily.push(s);if(this.daily.length>800)this.daily.shift()}},
  reset(S){this.hourly=[];this.daily=[];this.push(S)},
  restore(target){const all=this.hourly.concat(this.daily).filter(s=>s.t<=target);let best=null;
    if(all.length)best=all.reduce((a,b)=>(b.t>a.t||(b.t===a.t&&b.q>a.q))?b:a);else{const pool=this.hourly.concat(this.daily);if(!pool.length)return null;best=pool.reduce((a,b)=>b.t<a.t?b:a)}
    this.hourly=this.hourly.filter(s=>s.t<=best.t);this.daily=this.daily.filter(s=>s.t<=best.t);const S=JSON.parse(best.j);S.stop=null;if(!S.cal)S.cal=[2026,11,1];useCalendar(S);return S},
  earliest(){const pool=this.hourly.concat(this.daily);return pool.length?Math.min(...pool.map(s=>s.t)):0}};
function simMinutes(S,n,stopOnImportant){
  for(let i=0;i<n;i++){
    if(S.released||S.pendingChoice)return S.stop||'choice';
    simMinute(S);
    if(S.stop&&stopOnImportant)return S.stop;
  }
  return null;
}
function timePass(S,mins){simMinutes(S,mins,false)}

// ===================== PLAYER ACTIONS =====================
function fx(S,e,npc){
  if(!e)return;const M=S.meters;
  ['health','stress','hunger','hygiene','rep'].forEach(k=>{if(e[k])M[k]=clamp(M[k]+e[k],0,100)});
  if(e.rel&&npc!=null){S.npcRel[npc]=clamp((S.npcRel[npc]??50)+e.rel,0,100)}
  if(e.prep)S.case.prep+=e.prep;
  if(e.money)S.money=r2(Math.max(0,S.money+e.money));
  if(e.bond)S.family.forEach(f=>f.bond=clamp(f.bond+e.bond/2,0,100));
  if(e.item)Object.entries(e.item).forEach(([k,q])=>S.inv[k]=(S.inv[k]||0)+q);
  if(e.flag)S.flags[e.flag]=true;
  if(e.credit)S.creditDays+=e.credit;
  if(e.time)timePass(S,e.time);
}
const A={
  buy(S,cart){ // cart: [{id,qty}]
    if(S.released)return{ok:false,msg:'Released.'};
    const cat=Object.fromEntries(catalog(S).map(i=>[i.id,i]));const lines=[];let total=0;
    for(const c of cart){const it=cat[c.id];if(!it)return{ok:false,msg:'Item not available here: '+c.id};const q=clamp(c.qty|0,1,10);lines.push({id:c.id,qty:q,price:it.price});total+=it.price*q}
    total=r2(total);const lim=rv(S,facKey(S,'spend'));
    if(total>S.money)return{ok:false,msg:'Insufficient funds ($'+S.money.toFixed(2)+').'};
    if(S.weekSpend+total>lim)return{ok:false,msg:'Over weekly spending limit ($'+lim+').'};
    S.money=r2(S.money-total);S.weekSpend=r2(S.weekSpend+total);
    const oid=S.t+'-'+lines.length+'-'+S.orders.length;S.orders.push({id:oid,lines,total});
    const next=(Math.floor(S.t/D)+1)*D+840;schedule(S,next,'delivery',{oid},false);
    logA(S,'Commissary order submitted: $'+total.toFixed(2)+'. Delivery tomorrow 14:00.');return{ok:true,total};
  },
  use(S,id){
    const it=ITEM[id];if(!it||!S.inv[id])return'You don\'t have that.';
    if(it.cat==='Electronics'){const k=it.fx.tech;
      if(k==='batteries'){S.inv[id]--;if(!S.inv[id])delete S.inv[id];S.battery=100;return'Batteries replaced (100%).'}
      if(['radio','mp3','tv','fan','lamp'].includes(k)){S.techOn[k]=!S.techOn[k];if(k==='fan'&&S.techOn.fan)fx(S,{stress:-3});return it.name+(S.techOn[k]?' on.':' off.')}
      return'Open it from the tablet/locker menus.';}
    if(it.cat==='Writing')return'Used when writing letters.';
    if(it.cat==='Clothing'){S.inv[id]--;if(!S.inv[id])delete S.inv[id];S.issued.push({name:it.name+' (personal)',qty:1,wear:100});fx(S,it.fx);return'Added '+it.name+' to your clothing.'}
    S.inv[id]--;if(!S.inv[id])delete S.inv[id];fx(S,it.fx);timePass(S,10);return'Used '+it.name+'.';
  },
  cookSpread(S){
    const foods=Object.keys(S.inv).filter(k=>ITEM[k].cat==='Food');
    if(!foods.some(k=>k.startsWith('ramen'))||foods.length<3)return'You need ramen plus two other food items.';
    let used=0;for(const k of ['ramen_ch','ramen_chili','ramen_beef'])if(S.inv[k]&&!used){S.inv[k]--;if(!S.inv[k])delete S.inv[k];used++}
    foods.filter(k=>!k.startsWith('ramen')).slice(0,2).forEach(k=>{S.inv[k]--;if(!S.inv[k])delete S.inv[k]});
    fx(S,{hunger:-45,stress:-10});timePass(S,40);
    if(S.cellmate!=null){fx(S,{rel:8},S.cellmate);mem(S,S.cellmate,'shared a spread');return'You cook a spread and share it with your cellmate.'}
    return'You cook a spread. Best meal in weeks.';
  },
  sleep(S){const m=mod(S);let mins=60;if(m>=1290||m<330)mins=((360-m)+D)%D||60;fx(S,{health:mins>180?6:1,stress:mins>180?-8:-2});timePass(S,mins);return'You sleep '+Math.round(mins/60)+' hr.'},
  wash(S){fx(S,{hygiene:15});timePass(S,10);return'You wash up at the sink.'},
  shower(S){if(isLocked(S))return'Showers are closed during lock-in.';const has=S.inv.soap||S.inv.shampoo;fx(S,{hygiene:has?45:30,stress:-3});timePass(S,20);return'You shower'+(has?' with your own soap.':' with issued soap.')},
  exercise(S){if(isLocked(S))return'Yard is closed.';fx(S,{health:4,stress:-8,hunger:8});timePass(S,45);return'You work out on the yard.'},
  read(S){fx(S,{stress:-6});timePass(S,60);return'You read for an hour.'},
  study(S){fx(S,{prep:2,stress:2});timePass(S,60);return'You spend an hour in the law library. Case preparation +2 (total '+S.case.prep+').'},
  program(S){if(isLocked(S))return'Classroom closed.';if(!S.course)S.course={name:S.facility==='jail'?'Life Skills':'GED / Vocational Certificate',progress:0};
    S.course.progress+=10;fx(S,{stress:-2,rep:1});timePass(S,120);
    if(S.course.progress>=100){const c=S.facility==='jail'?7:30;S.creditDays+=c;logA(S,'Completed '+S.course.name+'. Earned '+c+' days program credit.',true);S.course=null;return'Course completed! +'+c+' days credit.'}
    return'Class attended. '+S.course.name+': '+S.course.progress+'%.'},
  sickCall(S){const c=rv(S,'copay');if(S.money<c)return'Copay $'+c.toFixed(2)+' — insufficient funds (care is not denied in reality; game simplification: health still improves less).';
    S.money=r2(S.money-c);fx(S,{health:18,stress:-3});timePass(S,90);return'Sick call. Copay $'+c.toFixed(2)+'. Health improved.'},
  requestJob(S){if(S.job)return'You already work: '+S.job+'.';const jobs=['kitchen','laundry','porter','library','yard crew'];const j=S.flags.job_ref?'porter':jobs[S.t%jobs.length];S.job=j;logA(S,'Job assigned: '+j+'. Pay: $'+rv(S,facKey(S,'wage')).toFixed(2)+'/hr.',true);return'Assigned to '+j+'.'},
  exchange(S){let n=0;S.issued.forEach(it=>{if(it.wear<40){it.wear=100;n++}});timePass(S,15);return n?'Exchanged '+n+' worn items.':'Nothing worn enough to exchange.'},
  charge(S){if(!S.inv.charger&&S.facility!=='jail')return'You need a charger (or use the dayroom kiosk).';S.battery=100;timePass(S,60);return'Tablet charged.'},
  call(S,i,topic){const f=S.family[i];if(!f.approved)return'Not on your approved list yet.';if(isLocked(S))return'Phones are off during lock-in.';
    const cost=r2(rv(S,facKey(S,'phone'))*rv(S,'callMinutes'));if(S.money<cost)return'Insufficient funds for a call ($'+cost.toFixed(2)+').';
    S.money=r2(S.money-cost);timePass(S,rv(S,'callMinutes'));
    if(topic==='money'){f.bond=clamp(f.bond-2,0,100);if(f.means>10&&rnd(S)<0.6){const amt=Math.round(f.means*0.5);schedule(S,S.t+D,'deposit',{i,amt},true);return f.name+': "I\'ll send what I can." (Call $'+cost.toFixed(2)+')'}return f.name+': "Things are tight right now. I\'m sorry."'}
    if(topic==='case'){fx(S,{stress:-6});f.bond=clamp(f.bond+2,0,100);return f.name+' listens to you talk about the case.'}
    if(topic==='visit')return A.requestVisit(S,i);
    f.bond=clamp(f.bond+5,0,100);fx(S,{stress:-5});return'You talk with '+f.name+' for '+rv(S,'callMinutes')+' minutes.'+(cost?' ($'+cost.toFixed(2)+')':' (free call)')},
  message(S,i){const f=S.family[i];const c=rv(S,'msgCost');if(!f.approved)return'Not approved yet.';if(S.money<c)return'Insufficient funds.';if(!S.inv.tablet)return'No tablet.';
    S.money=r2(S.money-c);S.battery=clamp(S.battery-3,0,100);f.bond=clamp(f.bond+2,0,100);if(rnd(S)<0.7)schedule(S,S.t+ri(S,2,10)*60,'mail',{i,kind:'reply'},true);return'Message sent to '+f.name+' ($'+c.toFixed(2)+').'},
  video(S,i){const f=S.family[i];const c=r2(rv(S,'videoPerMin')*20);if(!f.approved)return'Not approved yet.';if(S.money<c)return'Insufficient funds ($'+c.toFixed(2)+').';S.money=r2(S.money-c);f.bond=clamp(f.bond+7,0,100);fx(S,{stress:-8});timePass(S,20);return'20-minute video call with '+f.name+' ($'+c.toFixed(2)+').'},
  letter(S,i){const f=S.family[i];if(!(S.inv.paper&&S.inv.envelope&&S.inv.stamp)&&!(S.inv.legalpad&&S.inv.envelope&&S.inv.stamp))return'You need paper, an envelope and a stamp.';
    ['envelope','stamp'].forEach(k=>{S.inv[k]--;if(!S.inv[k])delete S.inv[k]});if(rnd(S)<0.25){const p=S.inv.paper?'paper':'legalpad';S.inv[p]--;if(!S.inv[p])delete S.inv[p]}
    f.bond=clamp(f.bond+6,0,100);timePass(S,45);schedule(S,S.t+ri(S,5,9)*D+660,'mail',{i,kind:'reply'},true);return'Letter mailed to '+f.name+'.'},
  requestVisit(S,i){const f=S.family[i];if(!f.approved)return'Not approved yet.';if(f.visitDenied)return f.name+'\'s visiting application was denied.';if(S.t<S.segUntil)return'No visits while in segregation.';
    if(S.events.some(e=>e.type==='visit'))return'A visit is already scheduled.';const wd=wday(S);let add=(6-wd+7)%7||7;
    if(f.bond<30&&rnd(S)<0.5)return f.name+' says they can\'t make the trip this week.';
    schedule(S,(dayOf(S)+add)*D+600,'visit',{i},true);logA(S,'Visit scheduled with '+f.name+' on '+dateStr((dayOf(S)+add)*D)+' 10:00.');return'Visit scheduled for Saturday 10:00.'},
  visitTalk(S,choice){const v=S.activeVisit;if(!v)return'No visit right now.';const f=S.family[v.i];
    const fxs={hope:{bond:6,stress:-8},honest:{bond:9,stress:2},ask:{bond:-1,stress:-2},listen:{bond:10,stress:-4}};
    const e=fxs[choice]||fxs.listen;f.bond=clamp(f.bond+(e.bond||0),0,100);fx(S,{stress:e.stress});
    if(choice==='ask'&&f.means>10){schedule(S,S.t+D,'deposit',{i:v.i,amt:Math.round(f.means*0.6)},true)}
    v.step++;timePass(S,30);if(v.step>=3){S.activeVisit=null;logA(S,'Visit with '+f.name+' ended.',true);return'Visit ends. '+f.name+' hugs you goodbye at the officer\'s signal.'}return null},
  fileAppeal(S,lawyer){const Ap=S.case.appeal;if(Ap.status!=='eligible')return'Appeal not available ('+Ap.status+').';if(S.t>Ap.deadline){Ap.status='waived';return'Deadline missed — direct appeal waived.'}
    if(lawyer==='hired'){if(S.money<2500)return'A private appellate lawyer wants a $2,500 retainer.';S.money=r2(S.money-2500)}
    Ap.lawyer=lawyer;Ap.status='notice filed';schedule(S,S.t+30*D,'appeal',{step:'record'},false);logA(S,'Notice of appeal filed ('+lawyer+' counsel).',true);return'Notice of appeal filed.'},
  petition(S){const id=S.case.petitions.length+1;S.case.petitions.push({id,status:'Filed',day:served(S)});schedule(S,S.t+120*D,'petition',{id},true);logA(S,'Post-conviction petition #'+id+' filed.',true);timePass(S,60);return'Petition filed. Ruling expected in ~120 days.'},
  resolve(S,idx){const c=S.pendingChoice;if(!c)return'';S.pendingChoice=null;S.stop=null;
    if(c.type==='plea'){const p=S.case.pending;
      if(idx===0){S.sentenceDays+=c.offer*30;S.case.charges.push({name:p.name,level:p.level,status:'Pleaded guilty',months:c.offer,day:served(S)});S.case.pending=null;logA(S,'Accepted plea: '+fmtMonths(c.offer)+' added.',true);afterPending(S);return'Plea accepted.'}
      p.status='Plea rejected — trial set';schedule(S,S.t+ri(S,45,75)*D,'trial',{},true);logA(S,'Rejected plea. Trial scheduled.',true);return'Plea rejected. Trial scheduled.'}
    if(c.type==='conflict'){
      if(idx===0){fx(S,{rep:-2,stress:4});logA(S,'Walked away from a confrontation.');return'You walk away. Some people see weakness; officers see good judgment.'}
      if(idx===1){fx(S,{rep:2,stress:-1});return'You talk it down. It ends with a shrug.'}
      fx(S,{rep:5,health:-12,stress:10});writeUp(S,'Fighting');S.segUntil=S.t+3*D;
      if(rnd(S)<0.25){const pi=CHARGES.findIndex(c=>c[0]==='Simple assault');S.case.pending={idx:pi,name:'Assault (from conduct inside)',level:'Misdemeanor',status:'Pending — new charge from conduct inside',hearings:0};schedule(S,S.t+14*D+540,'hearing',{},true);logA(S,'New charge filed from conduct inside: Assault.',true)}
      return'A brief scuffle; officers separate you. Write-up and 3 days in segregation.'}
    return''},
};
function mem(S,id,what){(S.npcMem[id]=S.npcMem[id]||[]).push(what);if(S.npcMem[id].length>8)S.npcMem[id].shift()}
const LINES={formal:'Good afternoon. I keep to myself, but I don\'t mind a conversation.',casual:'Hey. You settling in alright?','soft-spoken':'...hey. You doing okay?',rapid:'Hey-hey, you hear count\'s running late? Course you did, everybody did.','dry humor':'Welcome to paradise. The view is mostly wall.',preachy:'Every day in here is a day you can use. Don\'t waste it.','few words':'Hm. Hey.',storyteller:'You remind me of a guy I knew years back. Long story. Sit down.'};
function npcTalk(S,id){
  const p=REG[id];const rel=S.npcRel[id]??50;const m=S.npcMem[id]||[];
  const h=HAND_BY_POOL[id];
  if(h){const st=S.npcStep[id]||0;if(st<3&&rel>=40+st*8){const s=h[9][st];return{text:s[0],hand:true,step:st,choices:[s[1][0],s[2][0]]}}}
  const dd=npcDay(S,id);let t=LINES[p.speech]+' '+(fnv(id+':'+dayOf(S))%2?MOOD_LINES[dd.mood][fnv(id+'m'+dayOf(S))%MOOD_LINES[dd.mood].length]:EVENT_LINES[dd.ev]);
  if(m.includes('gave gift'))t='Still remember that. Appreciate you. '+t;
  else if(m.includes('was rude'))t='You again. '+(rel<30?'Keep walking.':'What now?');
  else if(m.includes('shared a spread'))t='That spread the other night — not bad. '+t;
  if(S.cellmate===id)t='[Cellmate] '+t;
  return{text:t,hand:false,choices:['Small talk','Ask about their case','Talk about '+p.likes[0],'Offer a food item','Ask for advice','Be rude']};
}
function npcChoose(S,id,ci){
  const p=REG[id];const h=HAND_BY_POOL[id];const node=npcTalk(S,id);
  if(node.hand){const s=h[9][node.step];const ch=ci===0?s[1]:s[2];fx(S,ch[1],id);if(ci===0)S.npcStep[id]=node.step+1;mem(S,id,ci===0?'helped':'declined');return h[4]+' remembers that.'}
  const suspicious=p.traits.includes('suspicious');
  switch(ci){
    case 0:fx(S,{rel:2,stress:-2,time:10},id);return'You make small talk.';
    case 1:if(suspicious){fx(S,{rel:-3},id);mem(S,id,'pried');return'"Why do you want to know?"'}fx(S,{rel:2,time:10},id);return'"'+p.offense+' case. '+p.monthsLeft+' months left."';
    case 2:fx(S,{rel:5,stress:-6,time:30},id);return'You spend half an hour on '+p.likes[0]+'.';
    case 3:{const food=Object.keys(S.inv).find(k=>ITEM[k].cat==='Food');if(!food)return'You have no food to offer.';S.inv[food]--;if(!S.inv[food])delete S.inv[food];fx(S,{rel:7},id);mem(S,id,'gave gift');
      let note='';if(rv(S,'trade')==='prohibited'){note=' (Gifts/trading are prohibited in this facility\'s rules.)';if(rnd(S)<0.08){writeUp(S,'Unauthorized exchange of property');note+=' An officer saw it.'}}
      return'You give them '+ITEM[food].name+'.'+note}
    case 4:{let r='"Keep your head down and write your people."';if(['library','tutor'].includes(p.job)){fx(S,{prep:1},null);r='"Read your judgment line by line. Write down every deadline." (+1 case prep)'}fx(S,{rel:2,time:10},id);return r}
    case 5:fx(S,{rel:-10,rep:1,stress:2},id);mem(S,id,'was rude');return'They stare at you a beat too long.';
  }
}
function npcArea(p,S,isCellmate){
  const m=mod(S);const locked=isLocked(S);
  if(locked)return isCellmate?'mycell':'cells';
  if((m>=390&&m<430)||(m>=690&&m<730)||(m>=1020&&m<1060))return'chow';
  if(m>=480&&m<840){const map={kitchen:'chow',laundry:'showers',porter:'dayroom',library:'library','yard crew':'yard',maintenance:'dayroom',tutor:'classroom',barber:'dayroom',unassigned:'dayroom','commissary runner':'dayroom'};if(m>=780&&p.schedule==='yard regular')return'yard';return map[p.job]}
  if(m>=840&&m<900)return p.schedule==='yard regular'?'yard':(p.schedule==='reader'?'library':'dayroom');
  return(p.id+Math.floor(m/60))%4===0?'yard':'dayroom';
}

// ===================== GUARD MODE (simulation) =====================
const NEEDS=[
 {k:'sick',t:'Medical',urg:3,lines:['My chest has been hurting since breakfast.','I think my tooth is infected — my whole face is swollen.','I can\'t keep food down. Two days now.','My sugar feels off. I need my insulin check.','I fell in the shower and my wrist looks wrong.'],acts:[['Radio medical and stay until the nurse arrives',{xp:25,trust:8,prof:3,wait:20}],['Hand them a sick-call slip',{ok:0.6,xp:10,trust:2,prof:2}],['"Nothing I can do."',{ok:0,trust:-10,prof:-6,tension:6}]]},
 {k:'tp',t:'Supplies',urg:1,lines:['We\'re out of toilet paper in here.','Can I get a new bar of soap? Mine\'s gone.','My mattress is ripped down the middle.','Laundry missed us — I need a clean towel.','No toothpaste since Monday.'],acts:[['Get it from the supply closet',{fetch:'supplies',xp:15,trust:6,prof:2}],['"Next laundry day."',{ok:0.3,trust:-4,tension:2}],['Ignore it',{ok:0,trust:-8,tension:4,prof:-2}]]},
 {k:'phone',t:'Emergency call',urg:2,lines:['My mom is in the hospital. Can I get an emergency call?','My lawyer said to call today or I lose my hearing date.','There was a fire at my sister\'s house. I need to know if they\'re okay.'],acts:[['Verify with the chaplain, then approve the call',{xp:25,trust:10,prof:3,station:1}],['"Use the phones at dayroom time."',{ok:0.5,trust:-2}],['Deny it',{ok:0,trust:-10,tension:5}]]},
 {k:'law',t:'Law library',urg:1,lines:['My appeal deadline is Friday. I need law-library time.','I need copies of my legal paperwork.','The law-library computer ate my brief.'],acts:[['Write a law-library pass',{xp:15,trust:6,prof:3,station:1}],['"Put in a request form."',{ok:0.5,trust:0,prof:1}],['"Not my problem."',{ok:0,trust:-8,prof:-4,tension:3}]]},
 {k:'griev',t:'Grievance',urg:1,lines:['I want to file a grievance — my commissary came short.','Nights keep skipping our shower time. I want it on paper.','My legal mail was opened outside my presence.'],acts:[['Give them a grievance form and log it',{xp:20,trust:8,prof:4,station:1}],['Talk them out of filing',{ok:0.4,trust:-3,prof:-2}],['Refuse the form',{ok:0,trust:-12,prof:-8,tension:6}]]},
 {k:'cellie',t:'Cellmate conflict',urg:2,lines:['Me and my cellie are about to go at it. Move me.','He plays his radio at 3 a.m. I\'m losing it.','My cellie keeps going through my stuff.'],acts:[['Separate them and request a cell move',{xp:25,trust:6,prof:3,tension:-6,station:1}],['Mediate on the spot',{ok:0.6,xp:15,trust:4,tension:-3}],['"Work it out yourselves."',{ok:0.2,trust:-6,tension:10}]]},
 {k:'mental',t:'Wellness check',urg:3,lines:['...I haven\'t slept in four days. I don\'t feel right.','Got bad news from home. I just need someone to talk to.','Everything is too loud today. I can\'t think.'],acts:[['Stay, listen, then refer to mental health',{xp:30,trust:12,prof:4,wait:10}],['Refer to mental health without talking',{ok:0.7,xp:15,trust:3,prof:3}],['"Toughen up."',{ok:0,trust:-15,prof:-8,tension:8}]]},
 {k:'food',t:'Missed meal',urg:2,lines:['They skipped me at chow — I was at medical.','My tray had no diet meal. I\'m on a medical diet.','Chow ran out before our tier ate.'],acts:[['Call the kitchen for a replacement tray',{xp:15,trust:7,prof:2,wait:15}],['"Wait for the next meal."',{ok:0.3,trust:-5,tension:3}],['Ignore it',{ok:0,trust:-8,tension:5}]]},
 {k:'clothes',t:'Clothing exchange',urg:1,lines:['My boots split open.','These pants are two sizes too big.','It\'s freezing in here — can I get a thermal?'],acts:[['Get clothing from the supply closet',{fetch:'clothing',xp:10,trust:5,prof:2}],['"Next exchange day."',{ok:0.5,trust:-2}]]},
 {k:'faith',t:'Religious service',urg:1,lines:['Can I get on the list for Friday service?','I need a religious diet for my holiday.','Can the chaplain come by? It\'s the anniversary of my dad\'s death.'],acts:[['Add them to the chaplain\'s list',{xp:12,trust:6,prof:2,station:1}],['"Ask the chaplain yourself."',{ok:0.5,trust:-2}]]},
 {k:'visit',t:'Visitation',urg:1,lines:['My visitor got turned away yesterday. Why?','Is my wife on my approved list?','My kids are coming Saturday — is the room open?'],acts:[['Check the visiting list at the station',{xp:15,trust:6,prof:2,station:1}],['"Don\'t know."',{ok:0.3,trust:-3}]]},
 {k:'comm',t:'Commissary',urg:1,lines:['My order says delivered but I got nothing.','They charged me twice for coffee.','My hygiene items were missing from the bag.'],acts:[['Log a commissary discrepancy at the station',{xp:12,trust:6,prof:2,station:1}],['"Take it up with commissary."',{ok:0.4,trust:-3}]]}];
const RANKS=[[0,'Officer Trainee'],[200,'Correctional Officer'],[600,'Senior Officer'],[1200,'Corporal'],[2000,'Sergeant'],[3200,'Lieutenant'],[5000,'Captain']];
const SHIFTS={day:[360,840],swing:[840,1320],night:[1320,1800]};
function rankOf(xp){let r=RANKS[0][1];RANKS.forEach(([x,n])=>{if(xp>=x)r=n});return r}
function newGuardRun(o){const S=newRun({...o,force:{pending:false,cellmate:false,charge:0}});
  S.role='guard';S.events=[];S.case.pending=null;S.sentenceDays=1e7;S.log=[];S.bookmarks=[];S.char.title='Officer';
  const fac=(o.guardFac&&FAC[o.guardFac])?FAC[o.guardFac]:facilitiesFor(S.state,'p',S.char.gender)[0];S.facId=fac.id;S.facility=fac.k==='j'?'jail':(rv(S,'unified')?'unified':'prison');
  S.npcSet=facilitySet(S.state,S.facId,S.char.gender==='F'&&fac.g==='F'?'F':(fac.g==='F'?'F':'M'));S.cellmate=null;
  const sh=SHIFTS[o.shift||'day'];const h=fnv(S.state);
  S.g={shiftName:o.shift||'day',shift:sh,onDuty:false,xp:0,tension:22,prof:70,safety:85,trust:{},reqs:[],carry:null,todo:[],count:null,lastCheck:[0,0,0,0,0,0,0,0],intel:null,incident:null,shifts:[],cur:null,seq:0,
    pay:r2((['CA','NY','NJ','MA','WA','CT','IL','OR'].includes(S.state)?30:20)+(h%800)/100),payTag:'TYPICAL — approximate starting wage; real pay varies by state and agency'};
  // start 30 min before shift
  const m=S.t%D;let start=Math.floor(S.t/D)*D+sh[0]-30;if(start<S.t)start+=D;S.t=start;
  logA(S,'Hired at '+fac.n+'. Report to the officer station for your '+S.g.shiftName+' shift.',true);return S}
function gShiftActive(S){const g=S.g;const m=S.t%D;const [a,b]=g.shift;return b>D?(m>=a||m<b-D):(m>=a&&m<b)}
function gLog(S,txt,imp){logA(S,txt,imp)}
function gApply(S,fx,npc){const g=S.g;if(fx.xp){g.xp+=fx.xp;if(g.cur)g.cur.xp+=fx.xp}if(fx.trust&&npc!=null)g.trust[npc]=clamp((g.trust[npc]??50)+fx.trust,0,100);
  if(fx.prof)g.prof=clamp(g.prof+fx.prof,0,100);if(fx.tension)g.tension=clamp(g.tension+fx.tension,0,100);if(fx.safety)g.safety=clamp(g.safety+fx.safety,0,100)}
function guardMinute(S){const g=S.g;const m=S.t%D;
  // shift start/end
  const active=gShiftActive(S);
  if(g.onDuty&&!active){endShift(S)}
  if(!g.onDuty)return;
  // spawn needs
  const pod=S.npcSet.slice(0,30);
  if(rnd(S)<0.014*(1+g.tension/80)&&g.reqs.filter(r=>r.st==='open').length<6){const id=pod[Math.floor(rnd(S)*pod.length)];if(!g.reqs.some(r=>r.npc===id&&r.st!=='done')){const ni=Math.floor(rnd(S)*NEEDS.length);const N=NEEDS[ni];g.reqs.push({id:++g.seq,npc:id,n:ni,line:N.lines[Math.floor(rnd(S)*N.lines.length)],t0:S.t,urg:N.urg,st:'open',esc:0});stop(S,'Inmate request')}}
  // escalation
  g.reqs.forEach(r=>{if(r.st==='done'||r.st==='failed')return;if(r.st==='waiting'&&S.t>=r.until){r.st='done';gApply(S,{xp:5},r.npc);g.cur.handled++;gLog(S,REG[r.npc].name+': '+NEEDS[r.n].t+' resolved.');return}
    if(r.st!=='open')return;const lim=r.urg===3?30:r.urg===2?60:120;if(S.t-r.t0>lim*(r.esc+1)){r.esc++;gApply(S,{tension:5,trust:-5},r.npc);
      if(r.esc>=2){r.st='failed';g.cur.ignored++;const kind=r.urg===3?'medical':['cellie','food','griev'].includes(NEEDS[r.n].k)?'fight':'flood';g.incident={type:kind,npc:r.npc,t0:S.t};gApply(S,{safety:-8,prof:-4});gLog(S,'INCIDENT: '+({medical:'medical emergency',fight:'fight',flood:'flooded cell'}[kind])+' — '+REG[r.npc].name+'. Respond now.',true);stop(S,'Incident')}
      else gLog(S,REG[r.npc].name+' is getting frustrated waiting ('+NEEDS[r.n].t+').')}});
  if(g.incident&&S.t-g.incident.t0>15){gApply(S,{safety:-15,tension:10,prof:-6});g.cur.incidents++;gLog(S,'Incident escalated before you responded. Other staff had to step in.',true);g.incident=null}
  // counts
  if([360,900,1290].includes(m)){g.count={t0:S.t,visited:[]};gLog(S,'COUNT TIME — check every cell door (0/8).',true);stop(S,'Count')}
  if(g.count&&S.t-g.count.t0>=30){const n=g.count.visited.length;if(n>=8){gApply(S,{xp:20,prof:3});gLog(S,'Count cleared: 8/8.')}else{gApply(S,{prof:-8,safety:-5});gLog(S,'Count failed: only '+n+'/8 cells checked. Recount ordered.',true)}g.count=null}
  // security rounds: every 60 min unchecked cells cost safety
  if(m%60===0){let miss=0;g.lastCheck.forEach(t=>{if(S.t-t>60)miss++});if(miss){gApply(S,{safety:-miss*0.6});if(miss>=6)gLog(S,'Security rounds overdue on '+miss+' cells.')}}
  // intel / incidents from tension
  if(!g.intel&&rnd(S)<0.002){g.intel=Math.floor(rnd(S)*8);gLog(S,'Intel: possible contraband in cell '+(101+g.intel)+'. Search it.',true)}
  if(!g.incident&&g.tension>70&&rnd(S)<0.004){const id=pod[Math.floor(rnd(S)*pod.length)];g.incident={type:rnd(S)<0.6?'fight':'refusal',npc:id,t0:S.t};gLog(S,'INCIDENT: '+(g.incident.type==='fight'?'fight breaking out':'inmate refusing to lock in')+' — '+REG[id].name+'.',true);stop(S,'Incident')}
  g.tension=clamp(g.tension-0.004+(g.reqs.filter(r=>r.st==='open').length*0.003),0,100)}
function startShift(S){const g=S.g;if(g.onDuty)return'Already on duty.';g.onDuty=true;g.cur={day:Math.floor(S.t/D),start:S.t,handled:0,ignored:0,incidents:0,xp:0,counts:0};g.lastCheck=g.lastCheck.map(()=>S.t);gLog(S,'Clocked in — '+g.shiftName+' shift. Listen for requests (!) and keep up with counts and rounds.',true);return'Clocked in. Stay alert.'}
function endShift(S){const g=S.g;if(!g.onDuty||!g.cur)return;g.onDuty=false;const c=g.cur;const open=g.reqs.filter(r=>r.st==='open'||r.st==='fetch'||r.st==='station').length;c.ignored+=open;g.reqs=g.reqs.filter(r=>r.st==='waiting');
  const score=clamp(50+c.handled*6-c.ignored*8-c.incidents*12+(g.prof-70)*0.5+(g.safety-80)*0.5,0,100);const grade=score>=90?'A':score>=80?'B':score>=70?'C':score>=60?'D':'F';
  const hrs=8,pay=r2(hrs*g.pay);S.money=r2(S.money+pay);const oldRank=rankOf(g.xp-c.xp);
  c.grade=grade;c.score=Math.round(score);c.pay=pay;c.end=S.t;c.leftOpen=open;g.shifts.push(c);g.cur=null;if(open)gApply(S,{tension:open*3});
  S.shiftReport=c;gLog(S,'Shift over. Grade '+grade+' ('+c.score+'). Handled '+c.handled+', ignored '+c.ignored+', incidents '+c.incidents+'. Pay $'+pay.toFixed(2)+'.',true);
  if(rankOf(g.xp)!==oldRank)gLog(S,'PROMOTED to '+rankOf(g.xp)+'!',true);stop(S,'Shift report')}
const GA={
  listen(S,reqId,ai){const g=S.g;const r=g.reqs.find(x=>x.id===reqId);if(!r||r.st!=='open')return'';const N=NEEDS[r.n],a=N.acts[ai],fx=a[1];g.lastCheck[0]=g.lastCheck[0];
    if(fx.fetch){r.st='fetch';r.item=fx.fetch;r.fx=fx;return'Go to the supply closet at the officer station, then bring the '+fx.fetch+' back.'}
    if(fx.station){r.st='station';r.fx=fx;return'Log it at the officer station terminal to finish.'}
    const ok=fx.ok==null?1:fx.ok;if(rnd(S)<ok){gApply(S,fx,r.npc);if(fx.wait){r.st='waiting';r.until=S.t+fx.wait;timePass(S,Math.min(fx.wait,10));return'Handled — help is on the way.'}r.st='done';g.cur&&g.cur.handled++;return'Request handled.'}
    gApply(S,{...fx,xp:0},r.npc);r.t0=S.t;r.esc=Math.max(r.esc,1);return fx.ok===0?'They glare at you. This isn\'t over.':'It didn\'t settle it. They\'ll be back.'},
  station(S){const g=S.g;let n=0;g.reqs.forEach(r=>{if(r.st==='station'){gApply(S,r.fx,r.npc);r.st='done';n++;g.cur&&g.cur.handled++}});
    if(g.carry===null&&g.reqs.some(r=>r.st==='fetch')){const need=[...new Set(g.reqs.filter(r=>r.st==='fetch').map(r=>r.item))];g.carry=need;timePass(S,3);return'Supply closet: you grab '+need.join(' and ')+'.'+(n?' Also logged '+n+' request(s).':'')}
    timePass(S,n?5:1);return n?'Logged '+n+' request(s) in the system.':'Nothing to log.'},
  deliver(S,reqId){const g=S.g;const r=g.reqs.find(x=>x.id===reqId);if(!r||r.st!=='fetch')return'';if(!g.carry||!g.carry.includes(r.item))return'You need to get '+r.item+' from the supply closet first.';gApply(S,r.fx,r.npc);r.st='done';g.cur&&g.cur.handled++;if(!g.reqs.some(x=>x.st==='fetch'&&x.item===r.item))g.carry=g.carry.filter(i=>i!==r.item);if(!g.carry.length)g.carry=null;timePass(S,2);return'Delivered. "Thanks, officer."'},
  checkCell(S,i){const g=S.g;g.lastCheck[i]=S.t;let msg='Cell '+(101+i)+' checked.';if(g.count&&!g.count.visited.includes(i)){g.count.visited.push(i);msg+=' Count '+g.count.visited.length+'/8.';if(g.count.visited.length===8){gApply(S,{xp:20,prof:3});g.count=null;msg+=' Count clear!'}}gApply(S,{xp:1});return msg},
  search(S,i,writeUp){const g=S.g;if(g.intel!==i)return null;g.intel=null;timePass(S,10);if(rnd(S)<0.55){if(writeUp){gApply(S,{xp:20,prof:4,tension:3});return'Contraband found (homemade alcohol). Write-up issued by the book.'}gApply(S,{xp:10,prof:-2,tension:-3});return'Contraband found. You confiscate it and give a warning.'}gApply(S,{xp:5,tension:2});return'Search complete — nothing found. The cell is messy and the occupants are annoyed.'},
  incident(S,ai){const g=S.g;const I=g.incident;if(!I)return'';const tr=g.trust[I.npc]??50;g.incident=null;g.cur&&g.cur.incidents++;
    if(I.type==='medical'){if(ai===0){gApply(S,{xp:30,safety:5,prof:4});return'You call a medical emergency and start first aid. Medical arrives fast.'}gApply(S,{safety:-10,prof:-6});return'Waiting cost precious minutes.'}
    if(ai===0){const ok=rnd(S)<0.35+tr/150;if(ok){gApply(S,{xp:35,tension:-10,prof:5,trust:5},I.npc);return'Your calm voice works — they step back. Trust you built paid off.'}gApply(S,{tension:5});return'Talking doesn\'t work this time. Backup arrives and separates them.'}
    if(ai===1){gApply(S,{xp:20,tension:-4,prof:3,safety:2});return'Backup arrives; everyone is separated safely. Reports written.'}
    gApply(S,{xp:5,tension:12,prof:-10,trust:-15,safety:-5},I.npc);return'You go hands-on alone. It ends, but the tier is furious and a use-of-force review is opened.'}};
// ===================== INMATE VARIETY (moods, daily events, barks, spontaneous topics) =====================
const MOODS=['upbeat','irritable','homesick','restless','hopeful','tired','chatty','quiet','nervous','proud'];
const DAYEVENTS=['got a letter from home','lost a card game','has a birthday today','has a parole hearing next week','started a new job','just got commissary','is sore from workouts','heard a rumor about a shakedown','learned a new spread recipe','missed a phone call','finished a book','got a visit yesterday','is fighting a cold','won a chess game','is counting down to release'];
const MOOD_LINES={upbeat:['Good day today. Don\'t ruin it.','You see the sky this morning? Almost pretty.'],irritable:['Not now.','Everybody\'s on my nerves today.'],homesick:['My kid starts school this week. I\'m missing it.','I keep thinking about my mom\'s kitchen.'],restless:['I need to move. Walls are closing in.','Can\'t sit still today.'],hopeful:['Lawyer says there\'s a chance.','Got a good feeling about this month.'],tired:['Didn\'t sleep. Somebody snored all night.','I\'m running on fumes.'],chatty:['You hear what happened at chow? Unbelievable.','So anyway, like I was saying —'],quiet:['...','Mm.'],nervous:['Something feels off on the tier today.','You notice the officers seem tense?'],proud:['Passed my GED practice test.','Got moved to the kitchen crew. Better pay.']};
const EVENT_LINES={'got a letter from home':'Got a letter today. Read it five times.','lost a card game':'Lost three soups at cards. Never again. Probably.','has a birthday today':'It\'s my birthday. Nobody here knows. Well — now you do.','has a parole hearing next week':'Board sees me next week. I keep rehearsing.','started a new job':'New job. Early hours but it beats the cell.','just got commissary':'Store came in. Feeling rich for about a day.','is sore from workouts':'Did too many burpees. Can\'t lift my arms.','heard a rumor about a shakedown':'Word is they\'re tossing cells this week.','learned a new spread recipe':'Learned a new spread — crushed chips on top. Game changer.','missed a phone call':'Missed my call window. My daughter waited by the phone.','finished a book':'Finished a 600-page book. Need another.','got a visit yesterday':'Had a visit yesterday. Still riding that high.','is fighting a cold':'This cold is going through the whole tier.','won a chess game':'Beat the tier champ at chess. Tell everyone.','is counting down to release':'Forty-one days. Not that I\'m counting.'};
const BARKS={any:['Who\'s got the remote?','That count took forever.','Mail\'s late again.','Anybody got a stamp?','Lights in here give me a headache.','You hear the yard\'s closing early?','I could kill for real coffee.','Somebody\'s radio is too loud.','When\'s commissary?','My bunk feels like concrete.'],chow:['Mystery meat again.','Trade you my cake for your beans?','This is supposed to be chicken?','At least it\'s hot today.'],yard:['Fresh air, finally.','Next game, I got winners!','Run it back!','Sun feels good.'],night:['Keep it down, some of us sleep.','Lights out already?'],rain:['Rain again. Yard\'s a swamp.'],guard:['Officer! Officer!','Hey CO, you got a minute?','CO, when\'s my request getting answered?','Thanks for earlier, officer.']};
const SPONT=[['offer','"Got an extra honey bun. You want it?"',[['Accept it',{rel:6,item:{honeybun:1}}],['Politely decline',{rel:2}]]],['chess','"You play chess? I set up a board in the dayroom."',[['Play a game (30 min)',{rel:7,stress:-6,time:30}],['Maybe later',{rel:0}]]],
 ['stamp','"Can I borrow a stamp? I\'ll pay you back Friday."',[['Give a stamp',{rel:8,needItem:'stamp'}],['Say you\'re out',{rel:-2}]]],['rumor','"Heads up — I heard there\'s a shakedown coming."',[['Thank them',{rel:4,flag:'shakedown_tip'}],['Shrug it off',{rel:0}]]],
 ['joke','"Why don\'t skeletons fight each other in here? They don\'t have the guts." *laughs*',[['Laugh along',{rel:5,stress:-4}],['Groan',{rel:2,stress:-2}]]],['help','"Can you read this letter to me? My glasses broke."',[['Read it to them (15 min)',{rel:10,time:15}],['Not now',{rel:-3}]]],
 ['vent','"I just need to vent for a minute. This place, man."',[['Listen',{rel:7,stress:1,time:15}],['Change the subject',{rel:-1}]]],['music','"I\'m writing a song. Want to hear the first verse?"',[['Listen',{rel:6,stress:-4,time:10}],['Pass',{rel:-2}]]]];
function npcDay(S,id){const h=fnv(id+':'+dayOf(S)+':'+S.seed);return{mood:MOODS[h%MOODS.length],ev:DAYEVENTS[(h>>>5)%DAYEVENTS.length],act:(h>>>11)%6}}
function npcBark(S,id,ctx){const d=npcDay(S,id);const h=fnv(id+':'+Math.floor(S.t/30)+':'+ctx);const r=h%10;
  if(S.role==='guard'&&r<3)return BARKS.guard[h%BARKS.guard.length];if(r<3)return MOOD_LINES[d.mood][h%MOOD_LINES[d.mood].length];if(r<5)return EVENT_LINES[d.ev];const pool=BARKS[ctx]||BARKS.any;return pool[(h>>>3)%pool.length]}
function npcSpont(S,id){const h=fnv(id+':spont:'+Math.floor(S.t/120));return SPONT[h%SPONT.length]}
function spontChoose(S,id,si,ci){const sp=SPONT[si];const e={...sp[2][ci][1]};if(e.needItem){if(!S.inv[e.needItem])return'You don\'t have one to give.';S.inv[e.needItem]--;if(!S.inv[e.needItem])delete S.inv[e.needItem];mem(S,id,'gave gift')}delete e.needItem;fx(S,e,id);if(ci===0)mem(S,id,'helped');return REG[id].name+' remembers that.'}
// ===================== INMATE CLASSIFICATION (modeled on real U.S. practice) =====================
const CLASS_SRC='Point scale modeled on the Federal Bureau of Prisons security designation (Program Statement 5100.08) and CDCR placement scores; simplified for the game (TYPICAL, not official)';
function classPoints(S,stage){const ch=CHARGES[S.case.charges[0].idx];const h=fnv(S.seed+':hist');const prev=S.class||null;
  const sevPts={1:1,2:3,3:5}[ch[4]]+(ch[3]>180?2:0);
  const hist=(h%7);// criminal history points (0–6), fixed per run
  const viol=ch[5]==='violent'?(ch[4]===3?5:3):0;
  const esc=/Escape/.test(ch[0])?3:0;
  const ageP=S.char.age<25?4:S.char.age<36?2:S.char.age<55?0:-2;
  const det=S.case.pending?3:0;
  const sent=S.sentenceDays>3600?4:S.sentenceDays>1800?2:S.sentenceDays>360?1:0;
  const edu=((h>>>4)%3===0)?1:0;
  const drug=ch[5]==='drug'?1:0;
  const conduct=stage==='reclass'?(S.writeups*2-(Math.min(4,Math.floor(S.creditDays/30)))-(S.writeups===0?2:0)):0;
  const pts={'Severity of current offense':sevPts,'Criminal history':hist,'History of violence':viol,'Escape history':esc,'Age':ageP,'Detainer / pending charge':det,'Sentence length':sent,'Education level (no diploma)':edu,'Substance-use history':drug};
  if(stage==='reclass')pts['Institutional conduct & programs']=conduct;
  const total=Math.max(0,Object.values(pts).reduce((a,b)=>a+b,0));
  const level=total<=11?'Minimum':total<=15?'Low':total<=23?'Medium':'High';
  const cdcr=total<=11?'Level I':total<=15?'Level II':total<=23?'Level III':'Level IV';
  return{pts,total,level,cdcr}}
function classify(S,stage){const c=classPoints(S,stage);const was=S.class?S.class.level:null;
  const screens=stage==='reclass'?[]:[
   ['Booking','Fingerprints, photograph, and property inventory'],['Medical screening','Vitals, medication review, and TB test'],['Mental-health screening','Suicide-risk and mental-health questionnaire'],
   ['PREA risk screening','Sexual-victimization and abusiveness risk screen within 72 hours (28 C.F.R. § 115.41)'],['Security threat group screening','Gang/STG affiliation review'],
   ...(stage==='reception'?[['DNA sample','Collected for the state database after a felony conviction'],['Education testing','Reading and math placement test (e.g., TABE)'],['Program needs','Substance-use, education, and work assignments recommended'],['Classification committee','Custody level, housing, and work eligibility set']]:[['Housing assignment','General population pod based on charge and behavior']])];
  const hist=(S.class&&S.class.history)||[];hist.push({day:dayOf(S),stage,total:c.total,level:c.level});
  S.class={...c,stage,date:dayOf(S),screens,history:hist,next:stage==='jail'?null:dayOf(S)+180};
  S.custody={Minimum:'minimum',Low:'minimum',Medium:'medium',High:'maximum'}[c.level];
  if(stage!=='jail')schedule(S,(dayOf(S)+180)*D+600,'reclass',{},true);
  if(was&&was!==c.level)logA(S,'Reclassified: '+was+' → '+c.level+' custody ('+c.total+' points).',true);
  else if(stage==='reclass')logA(S,'Reclassification review: stays '+c.level+' ('+c.total+' points).',true);
  else logA(S,(stage==='jail'?'Jail intake classification':'Reception & classification')+': '+c.level+' custody ('+c.total+' points).',true);
  return S.class}
// inmate classification for registry people (deterministic)
function npcClass(p){const h=fnv('cls'+p.id);const v=p.offense==='violent'?6:p.offense==='weapons'?5:2;const t=v+(h%9)+(p.age<25?3:p.age>55?-2:0)+(p.monthsLeft>60?3:0);return t<=11?'Minimum':t<=15?'Low':t<=23?'Medium':'High'}

// ===================== TESTS =====================
function runTests(){
  const out=[];const ok=(name,c,extra)=>out.push({name,pass:!!c,extra:extra||''});
  const R2=buildRegistry();ok('Registry has exactly 1,000 inmates',R2.length===1000);
  ok('Registry names unique',new Set(R2.map(p=>p.name)).size===1000);
  ok('Registry identical on rebuild',regHash(R2)===REGISTRY_HASH,'hash '+REGISTRY_HASH);
  ok('All inmates are adults',R2.every(p=>p.age>=18));
  let allStates=true,bad=[];STATES.forEach(([a],i)=>{try{const S=newRun({state:a,seed:1000+i,start:Date.UTC(2026,11,1)});if(!S.npcSet||S.npcSet.length!==60||!S.issued.length)throw 0;TL.reset(S);simMinutes(S,D*2,false)}catch(e){allStates=false;bad.push(a)}});
  ok('New game starts and runs 2 days in all 50 states',allStates,bad.join(','));
  {const S=newRun({state:'TX',seed:42,force:{pending:false}});TL.reset(S);simMinutes(S,3*D,false);S.pendingChoice=null;S.money=100;TL.push(S);const before=S.money,t0=S.t;
   simMinutes(S,5,false);
   const r=A.buy(S,[{id:'ramen_ch',qty:5},{id:'coffee',qty:1}]);simMinutes(S,30,false);const S2=TL.restore(t0);
   ok('Buy then rewind restores money and items',r.ok&&S2&&S2.money===before&&!S2.orders.length&&!S2.inv.ramen_ch,'before $'+before+' after-rewind $'+(S2&&S2.money))}
  {const a=newRun({state:'NY',seed:777,name:'Test',start:1796000000000}),b=newRun({state:'NY',seed:777,name:'Test',start:1796000000000});simMinutes(a,5*D,false);simMinutes(b,5*D,false);a.pendingChoice=b.pendingChoice=null;
   A.call(a,0,'chat');A.call(b,0,'chat');simMinutes(a,2*D,false);simMinutes(b,2*D,false);ok('Same seed + same actions = same outcome',JSON.stringify(a)===JSON.stringify(b))}
  {const S=newRun({state:'OH',seed:9,force:{pending:true,charge:0}});let guard=0;while(S.case.pending&&guard++<400){simMinutes(S,D,false);if(S.pendingChoice)A.resolve(S,1)}
   ok('Pending charge resolves (plea rejected → trial)',!S.case.pending,S.case.charges.map(c=>c.status).join(' / '))}
  {const S=newRun({state:'FL',seed:5,start:1796000000000,force:{pending:false,charge:CHARGES.findIndex(c=>c[0]==='Robbery')}});A.fileAppeal(S,'appointed');let guard=0;while(!['decided','retrial'].includes(S.case.appeal.status)&&guard++<400){simMinutes(S,D,false);if(S.pendingChoice)A.resolve(S,0)}
   ok('Appeal plays to a ruling',['decided','retrial'].includes(S.case.appeal.status),S.case.appeal.outcome)}
  ok('Every state has rules for all fields',STATES.every(([a])=>RULES[a].issuedJail&&RULES[a].phonePrison&&RULES[a].appealDays));
  ok('Commissary has 80+ items',ITEMS.length>=80,ITEMS.length+' items');
  ok('24 hand-written inmates',HAND.length===24);
  {const S=newGuardRun({state:'CA',seed:31,start:1796000000000,shift:'day'});TL.reset(S);let handled=0;simMinutes(S,60,false);startShift(S);
   for(let i=0;i<480;i++){simMinutes(S,1,false);S.stop=null;for(const r of S.g.reqs.filter(r=>r.st==='open'))GA.listen(S,r.id,0);if(S.g.reqs.some(r=>r.st==='station'||r.st==='fetch'))GA.station(S);for(const r of S.g.reqs.filter(r=>r.st==='fetch'))GA.deliver(S,r.id);if(S.g.incident)GA.incident(S,1);if(S.g.count)for(let c=0;c<8;c++)GA.checkCell(S,c)}
   simMinutes(S,120,false);const rep=S.g.shifts[0];ok('Guard mode: full shift with requests, counts and a graded report',!!rep&&rep.handled>0&&!!rep.grade,rep?('grade '+rep.grade+', handled '+rep.handled+', rank '+rankOf(S.g.xp)):'no report')}
  {const S=newRun({state:'TX',seed:12,start:1796000000000,force:{pending:false,charge:CHARGES.findIndex(c=>c[0]==='Armed robbery')}});const c1=S.class.level;S.creditDays=120;let g=0;while(S.class.history.length<3&&g++<500){simMinutes(S,D,false);if(S.pendingChoice)A.resolve(S,0)}
   ok('Classification at intake, reception and 180-day reclassification',S.class.history.length>=3,S.class.history.map(h=>h.stage+':'+h.level+'('+h.total+')').join(' → '))}
  ok('Exactly 500 unique charges',CHARGES.length===500&&new Set(CHARGES.map(c=>c[0])).size===500,CHARGES.length+' charges');
  {let okp=true,kinds=new Set();for(let i=0;i<100;i++){const S=newRun({state:'TX',seed:500+i,start:1796000000000,force:{charge:i*5}});const P=S.case.proc;kinds.add((P.jury?'jury':'bench')+(P.steps.some(x=>x.title==='Grand jury')?'+GJ':''));
    const r=finalizeCourt(S,{suppress:i%2,plea:i%3,testify:i%2});if(!(r.months>0)||!P.steps.every(st=>st.type==='trialinfo'||st.law.every(l=>l&&l.name)))okp=false}
   ok('Legal process varies and resolves (100 cases)',okp&&kinds.size>=3,[...kinds].join(', '))}
  ok('Every state has real jail + men\'s and women\'s prisons',STATES.every(([a])=>['M','F'].every(g=>facilitiesFor(a,'j',g).length&&facilitiesFor(a,'p',g).length)),FACILITIES.length+' facilities');
  {const S=newRun({state:'NY',seed:3,start:1796000000000,force:{pending:false,charge:30},prisonFac:'NY3'});let g=0;while(S.facId!=='NY3'&&g++<120){simMinutes(S,D,false);if(S.pendingChoice)A.resolve(S,0)}ok('Transfer moves you to the chosen prison',S.facId==='NY3',facilityName(S))}
  return out;
}

G.TS={NEEDS,RANKS,SHIFTS,rankOf,newGuardRun,startShift,endShift,GA,gShiftActive,npcDay,npcBark,npcSpont,spontChoose,SPONT,classify,classPoints,npcClass,CLASS_SRC,MOODS,LAW,LAW_SRC,lawCard,trialSteps,finalizeCourt,EVIDENCE,FACILITIES,FAC,facilitiesFor,facTag,curFac,useCalendar,dateOf,tOfDate,AS_OF,D,STATES,RULES,rv,CHARGES,ITEMS,ITEM,catalog,techAllowed,REG,REGISTRY_HASH,HAND_BY_POOL,facilitySet,FAMILY,newRun,simMinutes,timePass,TL,A,npcTalk,npcChoose,npcArea,isLocked,projectedRelease,served,dateStr,timeStr,fmtMonths,facilityName,dayOf,mod,wday,runTests,inRestricted,fnv,mulberry};
})(typeof window!=='undefined'?window:globalThis);
