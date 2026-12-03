/** Bus network: numbered lines running out and back between two terminals, to a fixed timetable in game time. Pure maths, no Three.js.
 * A bus's position is a function of the clock, so buses keep time while you sleep, wait or stand indoors. */
export const BUS={speed:22,dwell:2,lay:6,head:20};   // metres per game minute; minutes at a stop; layover at each terminal; daytime minutes between buses (approx.)
const mod=(a,n)=>((a%n)+n)%n;

function direction(pts){
  const seg=[];let L=0;
  for(let i=0;i+1<pts.length;i++){const a=pts[i],b=pts[i+1],len=Math.hypot(b.x-a.x,b.z-a.z);if(len<.01)continue;seg.push({a,b,s:L,len});L+=len;}
  const stops=[];
  for(const g of seg)if(g.a.stop!==undefined&&!stops.some(x=>x.sid===g.a.stop))stops.push({sid:g.a.stop,d:g.s});
  const last=pts[pts.length-1];if(last.stop!==undefined&&!stops.some(x=>x.sid===last.stop))stops.push({sid:last.stop,d:L});
  stops.sort((p,q)=>p.d-q.d);stops.forEach((st,j)=>{st.j=j;st.arr=st.d/BUS.speed+j*BUS.dwell;});
  return {seg,L,stops,T:L/BUS.speed+stops.length*BUS.dwell};
}

export function busNet(city){
  const lines=city.lines.map(l=>{
    const out=direction(l.out),back=direction(l.back),C=out.T+BUS.lay+back.T+BUS.lay,HD=(city.transit&&city.transit.head)||BUS.head,N=HD>=60?Math.max(2,Math.ceil(C/HD/2)*2):Math.min(40,Math.max(4,Math.ceil(C/HD/4)*4));
    return Object.assign({},l,{dirs:[out,back],C,N,h:C/N,ends:[l.stops[0],l.stops[l.stops.length-1]]});
  });
  const net={lines,
    /** Is bus k of a line in service at this hour? Day: all. Early and late: every other one. Small hours: every fourth. */
    active(k,h){h=mod(h,24);const T=city.transit;if(T&&T.first!==undefined&&(h<T.first||h>=T.last))return false;return h>=6&&h<20?true:h>=5?k%2===0:k%4===0;},   // some maps have no service at night
    /** Minutes between buses at this hour. */
    headway(li,h){h=mod(h,24);const L=lines[li];return L.h*(h>=6&&h<20?1:h>=5?2:4);},
    /** Destination (terminal stop id) of a line in one direction. */
    dest(li,dir){return lines[li].ends[dir===0?1:0];},
    tau(li,k,t){const L=lines[li];return mod(t-k*L.h,L.C);},
    /** {dir, dist, at (stop id standing at, or null), j, next, lay (laying over at a terminal), end (at the last stop of this direction)} */
    state(li,k,t){
      const L=lines[li],[O,B]=L.dirs;let ta=net.tau(li,k,t),dir=0,D=O;
      if(ta>=O.T&&ta<O.T+BUS.lay)return {dir:0,dist:O.L,at:null,lay:true,next:B.stops[0].sid,j:O.stops.length-1};
      if(ta>=O.T+BUS.lay){ta-=O.T+BUS.lay;dir=1;D=B;
        if(ta>=B.T)return {dir:1,dist:B.L,at:null,lay:true,next:O.stops[0].sid,j:B.stops.length-1};}
      let done=0;
      for(const st of D.stops){if(ta<st.arr)break;if(ta<st.arr+BUS.dwell)return {dir,dist:st.d,at:st.sid,j:st.j,end:st.j===D.stops.length-1,next:D.stops[Math.min(st.j+1,D.stops.length-1)].sid,leaves:t+(st.arr+BUS.dwell-ta)};done++;}
      return {dir,dist:Math.min(D.L,(ta-done*BUS.dwell)*BUS.speed),at:null,j:done-1,next:D.stops[Math.min(done,D.stops.length-1)].sid};
    },
    /** Is bus k out on the road? Decided once per trip, by the hour the trip left its terminal, so a bus never vanishes mid-route. */
    running(li,k,t){
      const L=lines[li],O=L.dirs[0],ta=net.tau(li,k,t);let t0;
      if(ta<O.T)t0=t-ta;else if(ta<O.T+BUS.lay)t0=t+(O.T+BUS.lay-ta);else if(ta<L.C-BUS.lay)t0=t-(ta-O.T-BUS.lay);else t0=t+(L.C-ta);
      return net.active(k,t0/60);
    },
    /** World position and heading of bus k, kept 4 m to the right of the centre line. */
    pos(li,k,t){
      const st=net.state(li,k,t),D=lines[li].dirs[st.dir];let g=D.seg[0];
      for(const s of D.seg){if(s.s<=st.dist)g=s;else break;}
      const f=g.len?Math.min(1,(st.dist-g.s)/g.len):0,dx=g.b.x-g.a.x,dz=g.b.z-g.a.z,l=Math.hypot(dx,dz)||1;
      return Object.assign({x:g.a.x+dx*f-dz/l*2.1,z:g.a.z+dz*f+dx/l*2.1,ry:Math.atan2(dx,dz),fx:dx/l,fz:dz/l},st);
    },
    /** Lines (and directions) you can board at a stop: [{li,dir}]. A terminal only has departures away from it. */
    serving(sid){const r=[];lines.forEach((L,li)=>L.dirs.forEach((D,dir)=>{const e=D.stops.find(s=>s.sid===sid);if(e&&e.j<D.stops.length-1)r.push({li,dir});}));return r;},
    /** The next n departures from a stop on one line and direction: [{t,k,li,dir,here}] (here = standing at the stop now). */
    arrivals(sid,li,dir,t,n=3){
      const L=lines[li],D=L.dirs[dir],e=D.stops.find(s=>s.sid===sid);if(!e)return [];
      const ph=(dir===0?0:L.dirs[0].T+BUS.lay)+e.arr,out=[];
      for(let k=0;k<L.N;k++){const ta=net.tau(li,k,t);
        if(ta>=ph&&ta<ph+BUS.dwell){const at=t-(ta-ph);if(net.active(k,(at-e.arr)/60))out.push({t:at,k,li,dir,here:true});}
        const base=t+mod(ph-ta,L.C);
        for(let c=0;c<4;c++){const at=base+c*L.C;if(at-t<1e-9)continue;if(net.active(k,(at-e.arr)/60))out.push({t:at,k,li,dir,here:false});}}
      return out.sort((a,b)=>a.t-b.t).slice(0,n);
    },
    /** Next departures at a stop across every line serving it. */
    all(sid,t,n=3){return net.serving(sid).map(s=>({li:s.li,dir:s.dir,arr:net.arrivals(sid,s.li,s.dir,t,n)}));},
    /** The next few stop ids after a stop in one direction, for "via …" labels. */
    after(sid,li,dir,n=2){const D=lines[li].dirs[dir],e=D.stops.find(s=>s.sid===sid);if(!e)return [];const r=[];for(let i=1;i<=n&&e.j+i<D.stops.length;i++)r.push(D.stops[e.j+i].sid);return r;}
  };
  return net;
}
