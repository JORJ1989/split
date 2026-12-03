// Checks for the six maps and the 100 new items. Pure logic: no browser needed.
import {MAPS,useMap} from '../js/maps.js';
import {genCity} from '../js/citygen.js';
import {busNet} from '../js/buses.js';
import {Sim,newState} from '../js/sim.js';
import {SERVICES,NPCS,DIALOGUE,ITEMS,SHOPS,DISTRICTS} from '../js/data.js';
import {NEW_ITEMS,FIND,COLLECTIBLES} from '../js/items2.js';
let fails=0;const ok=(c,m)=>{if(!c){fails++;console.log('FAIL',m);}};
const CORE=['shelter','soupkitchen','library','outreach','clinic','foodbank','church','store','pawn','depot','busstation','jobcenter','dmv'];
for(const id in MAPS){
  const city=genCity(1234,id),M=city.map,net=busNet(city);
  ok(city.mapId===id,id+' id');
  const have=Object.keys(city.services);
  for(const k of CORE)if(SERVICES[k])ok(have.includes(k),id+' missing core service '+k);
  for(const k of (M.drop||[]))ok(!have.includes(k),id+' should not have '+k);
  for(const slot of ['camp','bridge','station','church','library','outreach']){const n=M.cast[slot];ok(NPCS[n]&&DIALOGUE[n],id+' cast '+slot);
    if(!NPCS[n].inside)ok(city.npc[n]&&isFinite(city.npc[n].x),id+' position for '+n);}
  for(const n of Object.values(M.cast))for(const k in DIALOGUE[n].nodes)for(const o of DIALOGUE[n].nodes[k].o){const e=o.e||{};
    for(const it of [].concat(e.give||[],e.take||[],(o.c&&o.c.has)||[]))ok(ITEMS[it],id+' '+n+' unknown item '+it);
    if(o.go)ok(DIALOGUE[n].nodes[o.go],id+' '+n+' bad link '+o.go);}
  ok(net.lines.length===3&&net.lines.every(l=>l.title),id+' lines');
  if(M.grid){ok(M.grid.length===16&&M.grid.every(r=>r.length===16&&/^[rosdpixw~]+$/.test(r)),id+' grid shape');for(const k of 'rosdpi')ok(M.grid.join('').includes(k),id+' has no '+k+' district');}
  // nothing you need is in the water, and everything can be walked to from where you start
  const wetAt=(x,z)=>city.big.some(r=>x>r.x0&&x<r.x1&&z>r.z0&&z<r.z1),G=5,W=400,seen=new Uint8Array(W*W),ix=(x,z)=>Math.floor((x+1000)/G)+Math.floor((z+1000)/G)*W,stk=[[city.spawn.x,city.spawn.z]];
  ok(!wetAt(city.spawn.x,city.spawn.z),id+' start is in water');seen[ix(city.spawn.x,city.spawn.z)]=1;
  while(stk.length){const [x,z]=stk.pop();for(const [dx,dz] of [[G,0],[-G,0],[0,G],[0,-G]]){const nx=x+dx,nz=z+dz;if(Math.abs(nx)>=1000||Math.abs(nz)>=1000||seen[ix(nx,nz)]||wetAt(nx,nz))continue;seen[ix(nx,nz)]=1;stk.push([nx,nz]);}}
  const need=[...Object.values(city.services).map(s=>['door '+s.id,s.x,s.z]),...city.stops.map(s=>['stop '+s.name,s.x,s.z]),...city.spots.map(s=>['spot '+s.name,s.x,s.z]),...Object.entries(city.npc).map(([k,p])=>['person '+k,p.x,p.z]),['fire',city.fire.x,city.fire.z],['fountain',city.fountain.x,city.fountain.z]];
  for(const [nm,x,z] of need){ok(!wetAt(x,z),id+' in water: '+nm);ok(seen[ix(x,z)]||seen[ix(x+G,z)]||seen[ix(x-G,z)]||seen[ix(x,z+G)]||seen[ix(x,z-G)],id+' cannot be reached: '+nm);}
  for(const L of city.lines)for(let i=0;i+1<L.out.length;i++){const p=L.out[i],q=L.out[i+1];ok(Math.abs(p.x-q.x)<.01||Math.abs(p.z-q.z)<.01,id+' diagonal route leg');for(let t=0;t<=1;t+=.05){const x=p.x+(q.x-p.x)*t,z=p.z+(q.z-p.z)*t;if(city.big.some(r=>x>r.x0+1&&x<r.x1-1&&z>r.z0+1&&z<r.z1-1)){ok(false,id+' route in water on line '+L.id);break;}
    if(t>0&&t<1)ok(city.segOn(Math.abs(p.x-q.x)<.01,Math.round((Math.abs(p.x-q.x)<.01?x:z)/125)+8,Math.abs(p.x-q.x)<.01?z:x),id+' route leaves the road');}}
  ok(Object.keys(city.services).every(k=>!!city.services[k].b),id+' service buildings');
  const st=newState({seed:1234,map:id,name:'T',backstory:null,diff:'realistic'});const sim=new Sim(city,st);
  ok(st.map===id,id+' saved map');
  const temps=[0,1,2,3].map(q=>sim.temp(q*7*1440+15*60));ok(temps.every(isFinite),id+' temps');
  for(let i=0;i<40;i++)sim.rollWeather();ok(typeof sim.s.weather.type==='string',id+' weather');
  for(const k of have){const v=sim.svc(k);ok(v&&Array.isArray(v.actions),id+' service panel '+k);}
  const c=sim.contacts();ok(Array.isArray(c.people)&&Array.isArray(c.places),id+' contacts');
  let ran=0;for(let h=0;h<24;h++)for(let k=0;k<8;k++)if(net.active(k,h))ran++;ok(ran>0,id+' has running services');
  console.log(M.name.padEnd(14),'services',String(have.length).padStart(2),'· buildings',city.buildings.length,'· 3pm temps by season',temps.map(t=>Math.round(t*9/5+32)+'F').join(' '),'·',M.transit.noun,'every',M.transit.head,'min');
}
ok(DISTRICTS.downtown.name==='The Galleria','district names follow the last map');
for(const seed of [1,7,99,4242,31337,271828])for(const id in MAPS){try{const c=genCity(seed,id);ok(Object.keys(c.services).length>=26&&c.lines.length===3&&c.spots.filter(s=>s.type==='underpass').length===3,id+' seed '+seed+' incomplete');}catch(e){ok(false,id+' seed '+seed+' threw '+e.message);}}
useMap('city');ok(SERVICES.shelter.name.includes('Harbor Light')&&!SERVICES.rail.off&&DISTRICTS.downtown.name==='Downtown','city restores cleanly');
// items
ok(Object.keys(NEW_ITEMS).length===100,'100 new items');ok(COLLECTIBLES.length===20,'20 collectibles');
for(const id in NEW_ITEMS){const d=ITEMS[id];ok(d.n&&d.type,'item '+id+' name/type');
  const src=(d.shop&&SHOPS[d.shop]&&SHOPS[d.shop].items.some(x=>(x.id||x[0]||x)===id))||d.svc||Object.values(FIND).some(a=>a.includes(id))||COLLECTIBLES.includes(id)||d.price!==undefined;
  if(!src)console.log('note: no listed source for',id);}
{const city=genCity(7,'city');const sim=new Sim(city,newState({seed:7,name:'T',diff:'realistic'}));let used=0,err=0;
  for(const id in NEW_ITEMS){try{sim.s.inv.length=0;sim.give(id);const i=sim.s.inv.findIndex(x=>x.id===id);if(i>=0&&sim.use){sim.use(i);used++;}}catch(e){err++;console.log('FAIL use',id,e.message);}}
  ok(err===0,'every new item can be picked up and used');console.log('items exercised',used);}
console.log(fails?fails+' MAP/ITEM CHECKS FAILED':'ALL MAP AND ITEM CHECKS PASSED');process.exit(fails?1:0);
