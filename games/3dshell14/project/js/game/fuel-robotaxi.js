'use strict';
/* ===== FUEL ===== */
function gasAt(c){
  for(const f of gasSites) if(Math.abs(c.x-f.cx)<32&&Math.abs(c.z-f.cz)<32&&inFp(f,c.x,c.z,0)) return f;
  return null;
}
let fuelMsgT=0;
function refuel(dt){
  const c=player, sp=c.sp;
  if(!gasAt(c)||Math.hypot(c.vx,c.vz)>3||c.fuel>=1) return;
  const unit=sp.ev?.8:2.4, add=Math.min(1-c.fuel,.18*dt), cost=add*sp.tank*unit;
  if((save.money||0)<cost){ if(performance.now()-fuelMsgT>3000){fuelMsgT=performance.now();flash('Not enough cash to '+(sp.ev?'charge':'fill up'),2);} return; }
  c.fuel+=add; save.money-=cost;
  if(performance.now()-fuelMsgT>1500){fuelMsgT=performance.now();flash((sp.ev?'Charging ':'Fuelling ')+Math.round(c.fuel*100)+'%  $'+Math.round(save.money),1.2);tone(520,.05,'sine',.05);}
}

/* ===== TESLA ROBOTAXI ===== */
const bot={mode:'idle',path:[],k:1,wait:1,pass:-1,dest:-1,rides:0,earn:0,stuck:0,t:0,len:0,fromT:0};
place(tesla,EVENTS[0].start.x,EVENTS[0].start.z,0);
function nearNode(x,z){const q=nearestRoad(x,z); return q.t<.5?q.s.a:q.s.b;}
function pathLen(p){let l=0;for(let i=1;i<p.length;i++) l+=Math.hypot(p[i].x-p[i-1].x,p[i].z-p[i-1].z);return l;}
function botPlan(path){bot.path=path; bot.k=Math.min(1,path.length-1); bot.stuck=0;}
function botThink(dt){
  if(bot.mode==='idle'||bot.mode==='scan'){
    bot.wait-=dt; if(bot.wait>0) return;
    const from=nearNode(tesla.x,tesla.z); let best=null,bl=1e9;
    for(let i=0;i<EVENTS.length;i++){
      if(!waiting[i]||(race===null&&i===nearEvent&&Math.hypot(player.x-EVENTS[i].start.x,player.z-EVENTS[i].start.z)<45)) continue;
      const p=route(from.i,EVENTS[i].start.i), l=pathLen(p);
      if(l<bl){bl=l;best=[i,p];}
    }
    if(!best){bot.wait=2;return;}
    bot.pass=best[0]; bot.mode='toPickup'; botPlan(best[1]);
  }else if(bot.mode==='toPickup'||bot.mode==='toDrop'){
    const end=bot.path[bot.path.length-1];
    if(Math.hypot(tesla.x-end.x,tesla.z-end.z)<9&&Math.hypot(tesla.vx,tesla.vz)<3){
      if(bot.mode==='toPickup'){
        if(!waiting[bot.pass]){bot.mode='idle';bot.wait=.5;return;}       // someone else took the passenger
        claimPassenger(bot.pass); bot.mode='boarding'; bot.wait=2.2;
      }else{
        const pay=Math.round(25+bot.len*.06); bot.earn+=pay; bot.rides++; bot.mode='alighting'; bot.wait=2.2;
      }
    }
  }else if(bot.mode==='boarding'){
    bot.wait-=dt; if(bot.wait>0) return;
    let d; do d=Math.floor(Math.random()*EVENTS.length); while(d===bot.pass);
    bot.dest=d; const from=nearNode(tesla.x,tesla.z), p=route(from.i,EVENTS[d].start.i);
    bot.len=pathLen(p); bot.mode='toDrop'; botPlan(p);
  }else if(bot.mode==='alighting'){
    bot.wait-=dt; if(bot.wait>0) return;
    bot.mode='idle'; bot.wait=1.5;
  }
}
function botInput(dt){
  const c=tesla, none={gas:0,brake:1,steer:0};
  if(bot.mode!=='toPickup'&&bot.mode!=='toDrop') return none;
  const pts=bot.path;
  if(bot.k<1||bot.k>=pts.length) return none;
  let a=pts[bot.k-1], b=pts[bot.k], len=Math.hypot(b.x-a.x,b.z-a.z)||1;
  let ux=(b.x-a.x)/len, uz=(b.z-a.z)/len;
  let along=(c.x-a.x)*ux+(c.z-a.z)*uz;
  if(along>len-5&&bot.k<pts.length-1){bot.k++; a=pts[bot.k-1]; b=pts[bot.k]; len=Math.hypot(b.x-a.x,b.z-a.z)||1; ux=(b.x-a.x)/len; uz=(b.z-a.z)/len; along=(c.x-a.x)*ux+(c.z-a.z)*uz;}
  const speed=Math.hypot(c.vx,c.vz), look=9+speed*.45, left=len-along, n=pts[bot.k+1];
  const lane=n?3.2:0;                                        // keep to the right-hand lane until the last stretch
  let tx,tz;
  if(look>left&&n){
    const l=Math.hypot(n.x-b.x,n.z-b.z)||1, e=Math.min(look-left,l), vx=(n.x-b.x)/l, vz=(n.z-b.z)/l;
    tx=b.x+vx*e-vz*lane; tz=b.z+vz*e+vx*lane;
  }else{
    const s=Math.min(Math.max(along,0)+look,len);
    tx=a.x+ux*s-uz*lane; tz=a.z+uz*s+ux*lane;
  }
  const turn=n?Math.abs(wrap(Math.atan2(n.x-b.x,n.z-b.z)-Math.atan2(ux,uz))):0;
  const lim=22, corner=clamp(lim*(1-turn/1.7),7,lim);
  const allowed=bot.k>=pts.length-1?Math.sqrt(Math.max(0,2*5*Math.max(0,left-6))):Math.sqrt(corner*corner+2*7*Math.max(0,left-10));
  const diff=wrap(Math.atan2(tx-c.x,tz-c.z)-c.h);
  const me=Math.hypot(c.vx,c.vz);
  bot.stuck=me<1.2?bot.stuck+dt:0;
  if(bot.stuck>3.5){
    const q=nearestRoad(c.x,c.z); place(c,q.x,q.z,Math.atan2(b.x-a.x,b.z-a.z)); bot.stuck=0;
    botPlan(route(nearNode(c.x,c.z).i,pts[pts.length-1].i));
  }
  return {gas:me<Math.min(allowed,lim)?1:0,brake:me>allowed+2?1:0,steer:clamp(-diff*2.8,-1,1)};
}
