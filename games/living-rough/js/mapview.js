/** Full-city map: pan (drag), zoom (wheel, buttons, pinch), hover for building names, click legend entries to jump. */
import {SERVICES,DISTRICTS,SHOPS} from './data.js';
import {districtAt} from './citygen.js';

const KIND={shop:['#b9875a','Shop or café'],office:['#8a96a2','Offices'],apart:['#a89a86','Apartments'],house:['#c9b89e','House'],vacant:['#9a8f80','Empty house'],ware:['#9a948a','Warehouse'],aband:['#6f6a63','Disused building']};
const LM_ICON={clock:'⌚',water:'◍',camp:'▲',bandstand:'◠',fountain:'💧',bridge:'═'};
function mkEl(tag,cls,text){const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e;}

/** Describe a building for the tooltip: [name, kind line, address, hours line]. */
export function describe(sim,b){
  const kind=b.kind==='svc'?'Service':b.kind==='shop'?SHOPS[b.sub].n:KIND[b.kind][1];
  const hrs=sim.hoursText(b);return [b.name,kind,b.addr,hrs?hrs+(sim.bOpen(b)?' · open now':' · closed now'):''];
}

export function openCityMap(ui){
  const g=ui.g,city=g.city,sim=g.sim,P=g.where();
  const wrap=mkEl('div','cmap'),cv=mkEl('canvas','cmapc'),tip=mkEl('div','ctip'),side=mkEl('div','cside'),bar=mkEl('div','cbar');
  const view={cx:P.x,cz:P.z,s:.5};let W=0,H=0,dpr=1,drag=null,pinch=null,hover=null;
  const fit=()=>{view.cx=0;view.cz=0;view.s=Math.min(W,H)/2080;};
  const clampV=()=>{view.s=Math.max(Math.min(W,H)/2600,Math.min(6,view.s));view.cx=Math.max(-1000,Math.min(1000,view.cx));view.cz=Math.max(-1000,Math.min(1000,view.cz));};
  const toS=(x,z)=>[(x-view.cx)*view.s+W/2,(z-view.cz)*view.s+H/2],toW=(sx,sy)=>[(sx-W/2)/view.s+view.cx,(sy-H/2)/view.s+view.cz];
  const svcIds=Object.keys(city.services);

  function draw(){
    const x=cv.getContext('2d');if(!W)return;x.setTransform(dpr,0,0,dpr,0,0);const s=view.s;
    x.fillStyle='#e9e0c9';x.fillRect(0,0,W,H);
    for(let bz=0;bz<16;bz++)for(let bx=0;bx<16;bx++){const d=districtAt(bx,bz),ch=city.cell(bx,bz);if(d==='river'&&ch!=='w')continue;const full=ch==='w'||d==='wild',[a,b]=toS((bx-8)*125+(full?-.5:8),(bz-8)*125+(full?-.5:8));x.fillStyle=DISTRICTS[d].map;x.fillRect(a,b,(full?126:109)*s,(full?126:109)*s);}
    x.fillStyle='#e9e0c9';for(let gi=0;gi<=16;gi++)for(let k=0;k<16;k++){if(city.rv[gi][k]&&(city.cell(gi-1,k)==='x'||city.cell(gi,k)==='x')){const [a,b]=toS((gi-8)*125-8,(k-8)*125);x.fillRect(a,b,16*s,125*s);}if(city.rh[gi][k]&&(city.cell(k,gi-1)==='x'||city.cell(k,gi)==='x')){const [a,b]=toS((k-8)*125,(gi-8)*125-8);x.fillRect(a,b,125*s,16*s);}}
    {const [a,b]=toS(-1000,city.river.z0);x.fillStyle=DISTRICTS.river.map;x.fillRect(a,b,2000*s,(city.river.z1-city.river.z0)*s);x.fillStyle='#e9e0c9';for(const br of city.bridges){const [c,d]=toS(br-8,city.river.z0);x.fillRect(c,d-1,16*s,(city.river.z1-city.river.z0)*s+2);}}
    x.fillStyle='rgba(60,90,50,.45)';const tr=Math.max(1,1.6*s);for(const t of city.trees){const [a,b]=toS(t.x,t.z);if(a<-5||b<-5||a>W+5||b>H+5)continue;x.beginPath();x.arc(a,b,tr,0,7);x.fill();}
    for(const b of city.buildings){const [a,c]=toS(b.x-b.w/2,b.z-b.d/2),w=b.w*s,h=b.d*s;if(a>W||c>H||a+w<0||c+h<0)continue;
      x.fillStyle=b.kind==='svc'?SERVICES[b.service].col:KIND[b.kind][0];x.globalAlpha=b===hover?1:.82;x.fillRect(a,c,w,h);
      if(s>.9&&b.door){const [dx,dz]=toS(b.door.x,b.door.z);x.fillStyle='#2b2620';x.globalAlpha=1;x.fillRect(dx-1.5,dz-1.5,3,3);}}
    x.globalAlpha=1;
    // street names
    if(s>.32){x.fillStyle='rgba(60,52,42,.8)';x.font=Math.min(13,6+s*5)+'px system-ui,sans-serif';x.textAlign='center';x.textBaseline='middle';
      const step=s>1.5?250:500;
      for(let gi=0;gi<=16;gi++){const gx=(gi-8)*125;for(let z=-1000+step/2;z<1000;z+=step){if(!city.segOn(true,gi,z))continue;const [a,b]=toS(gx,z);if(a<-60||a>W+60||b<-60||b>H+60)continue;x.save();x.translate(a,b);x.rotate(-Math.PI/2);x.fillText(city.names.v[gi],0,0);x.restore();}
        const gz=(gi-8)*125;for(let xx=-1000+step/2+62;xx<1000;xx+=step){if(!city.segOn(false,gi,xx))continue;const [a,b]=toS(xx,gz);if(a<-60||a>W+60||b<-60||b>H+60)continue;x.fillText(city.names.h[gi],a,b);}}}
    // district labels at low zoom
    if(s<.9){x.fillStyle='rgba(70,60,50,.55)';x.font='italic '+Math.max(12,s*28)+'px Georgia,serif';x.textAlign='center';
      for(const [t,wx,wz] of [...['residential','oldtown','services','downtown','park','industrial','wild'].filter(k=>city.centroid[k]).map(k=>[DISTRICTS[k].name,city.centroid[k][0],city.centroid[k][1]]),...(city.band!==null?[[DISTRICTS.river.name,300,(city.river.z0+city.river.z1)/2]]:[])]){const [a,b]=toS(wx,wz);x.fillText(t,a,b);}}
    // buses
    if(g.settings.buses){x.lineWidth=Math.max(2,2.5*Math.min(1.6,s));x.globalAlpha=.6;x.lineJoin='round';
      city.lines.forEach((L,li)=>{x.strokeStyle=L.col;x.beginPath();const o=(li-1)*1.6;L.out.forEach((q,i)=>{const [a,b]=toS(q.x,q.z);if(i)x.lineTo(a+o,b+o);else x.moveTo(a+o,b+o);});x.stroke();});
      x.globalAlpha=1;
      for(const st of city.stops){const [a,b]=toS(st.x,st.z);x.fillStyle='#2b3a55';x.fillRect(a-4,b-4,8,8);x.fillStyle='#fff';x.font='bold 7px system-ui,sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText('B',a,b+.5);}
      const t=sim.s.t;g.net.lines.forEach((L,li)=>{for(let k=0;k<L.N;k++){if(!g.net.running(li,k,t))continue;const P=g.net.pos(li,k,t),[a,b]=toS(P.x,P.z);x.save();x.translate(a,b);x.rotate(-P.ry);x.fillStyle=L.col;x.fillRect(-3,-6,6,12);x.strokeStyle='#fff';x.lineWidth=1;x.strokeRect(-3,-6,6,12);x.restore();}});}
    // sleeping spots you know
    for(const sp of city.spots)if(sim.s.known['spot_'+sp.id]||(sp.group&&sim.s.known['grp_'+sp.group])){const [a,b]=toS(sp.x,sp.z);x.fillStyle=sp.safe>=.6?'#3f6a4a':'#8a5a2a';x.beginPath();x.moveTo(a,b-6);x.lineTo(a+6,b+5);x.lineTo(a-6,b+5);x.closePath();x.fill();}
    // landmarks
    x.textAlign='left';x.textBaseline='middle';
    for(const L of city.landmarks){const [a,b]=toS(L.x,L.z);x.fillStyle='#2b2620';x.font='bold 15px system-ui,sans-serif';x.fillText(LM_ICON[L.kind]||'★',a-6,b);
      if(s>.45||L.kind==='clock'||L.kind==='water'||L.kind==='camp'){x.font='12.5px Georgia,serif';x.fillStyle='rgba(43,38,32,.9)';x.fillText(L.name,a+10,b);}}
    // services
    svcIds.forEach((id,i)=>{const sv=city.services[id],[a,b]=toS(sv.x,sv.z),r=s>.6?10:8;x.fillStyle=SERVICES[id].col;x.beginPath();x.arc(a,b,r,0,7);x.fill();x.strokeStyle='#fff';x.lineWidth=1.5;x.stroke();
      x.fillStyle='#fff';x.font='bold 11px system-ui,sans-serif';x.textAlign='center';x.fillText(String(i+1),a,b+.5);
      if(s>.6){x.textAlign='left';x.font='600 12.5px system-ui,sans-serif';x.fillStyle='#1f1b16';x.fillText(SERVICES[id].name,a+r+4,b);}});
    // you
    const [px,pz]=toS(P.x,P.z);x.fillStyle='#b5562e';x.beginPath();x.arc(px,pz,7,0,7);x.fill();x.strokeStyle='#fff';x.lineWidth=2.5;x.stroke();
    x.fillStyle='rgba(43,38,32,.75)';x.font='12px system-ui,sans-serif';x.textAlign='left';x.fillText(Math.round(view.s*100)+'% · drag to move · wheel to zoom',10,H-12);
  }
  function size(){const r=cv.getBoundingClientRect();dpr=Math.min(2,window.devicePixelRatio||1);W=Math.max(200,r.width);H=Math.max(200,r.height);cv.width=W*dpr;cv.height=H*dpr;clampV();draw();}
  const jump=(x,z,s)=>{view.cx=x;view.cz=z;view.s=Math.max(view.s,s||1.3);clampV();draw();};
  const zoomAt=(f,sx,sy)=>{const [wx,wz]=toW(sx,sy);view.s*=f;clampV();const [nx,nz]=toW(sx,sy);view.cx+=wx-nx;view.cz+=wz-nz;clampV();draw();};
  const pick=(sx,sy)=>{const [wx,wz]=toW(sx,sy);for(const b of city.buildings)if(wx>b.x-b.w/2&&wx<b.x+b.w/2&&wz>b.z-b.d/2&&wz<b.z+b.d/2)return b;return null;};

  cv.addEventListener('pointerdown',e=>{cv.setPointerCapture(e.pointerId);(drag=drag||{})[e.pointerId]={x:e.offsetX,y:e.offsetY};});
  cv.addEventListener('pointermove',e=>{
    const ids=drag?Object.keys(drag):[];
    if(ids.length===2&&drag[e.pointerId]){const o=ids.find(k=>k!=String(e.pointerId)),a=drag[o],d0=Math.hypot(drag[e.pointerId].x-a.x,drag[e.pointerId].y-a.y),d1=Math.hypot(e.offsetX-a.x,e.offsetY-a.y);if(d0>10)zoomAt(d1/d0,(a.x+e.offsetX)/2,(a.y+e.offsetY)/2);drag[e.pointerId]={x:e.offsetX,y:e.offsetY};return;}
    if(ids.length===1&&drag[e.pointerId]){const p=drag[e.pointerId];view.cx-=(e.offsetX-p.x)/view.s;view.cz-=(e.offsetY-p.y)/view.s;drag[e.pointerId]={x:e.offsetX,y:e.offsetY};clampV();draw();tip.style.display='none';return;}
    const b=pick(e.offsetX,e.offsetY);if(b!==hover){hover=b;draw();}
    if(b){const d=describe(sim,b);tip.innerHTML='';tip.appendChild(mkEl('b','',d[0]));for(const l of d.slice(1))if(l)tip.appendChild(mkEl('div','',l));tip.style.display='block';tip.style.left=Math.min(e.offsetX+14,W-230)+'px';tip.style.top=Math.min(e.offsetY+14,H-90)+'px';}
    else tip.style.display='none';
  });
  const up=e=>{if(drag){delete drag[e.pointerId];if(!Object.keys(drag).length)drag=null;}};
  cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);
  cv.addEventListener('pointerleave',()=>{tip.style.display='none';if(hover){hover=null;draw();}});
  cv.addEventListener('wheel',e=>{e.preventDefault();zoomAt(e.deltaY>0?1/1.25:1.25,e.offsetX,e.offsetY);},{passive:false});

  const btn=(t,f)=>{const b=mkEl('button','chip',t);b.onclick=f;bar.appendChild(b);return b;};
  btn('＋',()=>zoomAt(1.4,W/2,H/2));btn('－',()=>zoomAt(1/1.4,W/2,H/2));btn('Centre on me',()=>jump(P.x,P.z,1.2));btn('Whole city',()=>{fit();draw();});
  // legend
  const sec=t=>side.appendChild(mkEl('h3','',t));
  sec('Services');svcIds.forEach((id,i)=>{const S=SERVICES[id],r=mkEl('button','lrow'),sw=mkEl('i');sw.style.background=S.col;sw.textContent=i+1;r.appendChild(sw);
    const t=mkEl('span');t.appendChild(mkEl('b','',S.name));t.appendChild(mkEl('em','',(sim.isOpen(id)?'Open now · ':'Closed now · ')+S.hrs));r.appendChild(t);r.onclick=()=>jump(city.services[id].x,city.services[id].z,1.6);side.appendChild(r);});
  if(g.settings.buses){sec('Bus lines');g.net.lines.forEach((L,li)=>{const r=mkEl('button','lrow'),sw=mkEl('i','',String(L.id));sw.style.background=L.col;sw.style.borderRadius='4px';r.appendChild(sw);const tx=mkEl('span');tx.appendChild(mkEl('b','',L.title));tx.appendChild(mkEl('em','',city.stops[L.ends[0]].name+' to '+city.stops[L.ends[1]].name+' · '+L.stops.length+' stops · every '+Math.round(L.h)+' min by day · click for the timetable'));r.appendChild(tx);r.onclick=()=>ui.schedule(li,0);side.appendChild(r);});}
  sec('Landmarks');for(const L of city.landmarks){const r=mkEl('button','lrow'),sw=mkEl('i','ic',LM_ICON[L.kind]||'★');r.appendChild(sw);r.appendChild(mkEl('span','',L.name));r.onclick=()=>jump(L.x,L.z,1.4);side.appendChild(r);}
  sec('Districts');for(const [id,wx,wz] of ['residential','oldtown','services','downtown','park','industrial'].filter(k=>city.centroid[k]).map(k=>[k,city.centroid[k][0],city.centroid[k][1]])){const r=mkEl('button','lrow'),sw=mkEl('i');sw.style.background=DISTRICTS[id].map;r.appendChild(sw);r.appendChild(mkEl('span','',DISTRICTS[id].name));r.onclick=()=>jump(wx,wz,.7);side.appendChild(r);}
  sec('Key');for(const k in KIND){const r=mkEl('div','lrow'),sw=mkEl('i');sw.style.background=KIND[k][0];r.appendChild(sw);r.appendChild(mkEl('span','',KIND[k][1]));side.appendChild(r);}
  for(const [c,t] of [['#2b3a55','Bus stop'],['#3f6a4a','Place to sleep you know (green: safer)'],['#b5562e','You']]){if(c==='#2b3a55'&&!g.settings.buses)continue;const r=mkEl('div','lrow'),sw=mkEl('i');sw.style.background=c;r.appendChild(sw);r.appendChild(mkEl('span','',t));side.appendChild(r);}
  side.appendChild(mkEl('p','dim small','Hover over any building for its name, address and hours.'));

  const left=mkEl('div','cleft');left.appendChild(bar);const holder=mkEl('div','chold');holder.appendChild(cv);holder.appendChild(tip);left.appendChild(holder);wrap.appendChild(left);wrap.appendChild(side);
  ui.show('citymap',city.map.name,'Seed '+sim.s.seed+' · '+city.buildings.length+' buildings',[wrap]);
  requestAnimationFrame(()=>{size();view.s=Math.max(view.s,Math.min(W,H)/2080*1.6);clampV();draw();});
  ui.mapResize=size;
}
