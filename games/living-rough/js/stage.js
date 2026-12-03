/** Shows what you are doing: moves your character to the right spot, poses them, gives them props, runs queues and work scenes. */
import {pose} from './poses.js';
import {stageFor,NOSEAT} from './staging.js';
import {addProp,removeProp,addFx,removeFx} from './fx3d.js';

export class Stage{
  constructor(g){this.g=g;this.cur=null;}
  reset(){this.cur=null;}
  /** Nearest free anchor of a type in the current room. */
  pick(type,near){const I=this.g.inside;if(!I)return null;let b=null,bd=1e9;for(const a of I.lay.anchors){if(a.type!==type||a.taken)continue;const d=(a.x-near.x)**2+(a.z-near.z)**2;if(d<bd){bd=d;b=a;}}return b;}
  /** Begin showing spec. a = the activity it belongs to (or null for a gesture); dur = seconds for gestures. */
  start(spec,a,dur){
    this.stop();const g=this.g,p=g.player,PI=Math.PI;if(!p)return;
    const scene=!!(spec.scene&&a);if(scene)g.toScene(spec.scene);
    const c=this.cur={spec,a,t:0,t0:0,dur:dur||Infinity,scene,home:{x:p.pos.x,z:p.pos.z,h:p.heading},from:{x:p.pos.x,z:p.pos.z},phase:'main',wi:0,wt:0,pause:0};
    const lie=spec.pose==='lie';let tg=null;
    if(g.inside){if(spec.at)tg=this.pick(spec.at,c.home);if(!tg&&lie)tg=this.pick('seat',c.home);}
    else{const b=g.lastSpot;if(b&&b.type==='bench'&&(spec.at==='seat'||lie)&&(b.x-c.home.x)**2+(b.z-c.home.z)**2<25)tg={type:'seat',x:b.x,z:b.z,cx:b.x,cz:b.z,ry:b.horiz?PI:-PI/2,long:b.horiz?PI/2:0,h:.5};}
    c.pose=(!tg||tg.type==='floor')?(NOSEAT[spec.pose]||spec.pose):spec.pose;
    if(!tg){let ry=c.home.h;if(spec.fire){const f=g.city.fire;ry=Math.atan2(f.x-c.home.x,f.z-c.home.z);}c.T={x:c.home.x,z:c.home.z,ry,h:0,y:lie?.15:0,lane:0};}
    else if(lie){const ry=tg.type==='bed'?tg.ry:tg.long;c.T={x:tg.cx+Math.sin(ry)*.9,z:tg.cz+Math.cos(ry)*.9,ry,h:tg.h,y:tg.h+.15,lane:0};}
    else c.T={x:tg.x,z:tg.z,ry:tg.ry,h:tg.h,y:0,lane:tg.lane||0};
    if(spec.queue&&a&&g.inside&&g.inside.I.queues.length){let Q=null,bd=1e9;for(const q of g.inside.I.queues){const d=(q.hx-c.home.x)**2+(q.hz-c.home.z)**2;if(d<bd){bd=d;Q=q;}}
      const real=a.total/a.rate;c.q=Q;c.qdur=spec.all?real:Math.min(5,real*.45);Q.join(c.qdur);c.phase='queue';}
    if(spec.wander&&g.inside){const L=g.inside.lay,w=L.way||L.inter.filter(i=>i.type!=='exit').map(i=>[i.x,i.z]);c.way=w.length>1?w:null;}
    const pk=spec.sign?(g.sim.has('cardboard')?'sign':null):spec.prop;
    c.prop=pk?addProp(p.fig,pk):null;c.fx=spec.fx?addFx(p.fig,spec.fx):null;
  }
  stop(){
    const c=this.cur;if(!c)return;this.cur=null;const g=this.g,p=g.player;
    removeProp(c.prop);removeFx(c.fx);if(c.q)c.q.release();if(!p)return;
    p.staged=null;
    if(c.scene)g.fromScene();else{p.pos.x=c.home.x;p.pos.z=c.home.z;p.heading=c.home.h;}
  }
  update(dt){
    const g=this.g,sim=g.sim,p=g.player;if(!sim||!p)return;const a=sim.s.activity,PI=Math.PI;
    if(g.ride){if(this.cur)this.stop();return;}
    if(this.cur&&this.cur.a&&a!==this.cur.a)this.stop();
    if(a&&(!this.cur||this.cur.a!==a))this.start(stageFor(a),a);
    const c=this.cur;if(!c)return;c.t+=dt;if(c.fx)c.fx.update(dt);
    if(c.t>c.dur){this.stop();return;}
    let x,z,h=c.T.ry,ps=c.pose,y=c.T.y;
    if(c.phase==='queue'){
      const Q=c.q,P=Q.slot(Q.playerSlot());x=P.x;z=P.z;h=Q.ry;ps=Q.moving()?'walk':'queue';y=0;
      if(c.t>=c.qdur&&!c.spec.all){c.phase='main';c.from={x,z};c.t0=c.t;Q.release();c.q=null;}
    }else if(c.way){
      const tgt=c.way[c.wi%c.way.length],dx=tgt[0]-p.pos.x,dz=tgt[1]-p.pos.z,d=Math.hypot(dx,dz);c.wt+=dt;x=p.pos.x;z=p.pos.z;h=p.heading;y=0;
      if(c.pause>0)c.pause-=dt;
      else if(d<.9||c.wt>6){c.wi++;c.wt=0;c.pause=c.spec.move?1.8:.3;}
      else{const q={x:x+dx/d*1.7*dt,z:z+dz/d*1.7*dt};p.space.collide(q,.4);x=q.x;z=q.z;h=Math.atan2(dx,dz);ps=c.spec.move||c.pose;}
    }else{
      const k=Math.min(1,(c.t-c.t0)/.7);x=c.from.x+(c.T.x-c.from.x)*k;z=c.from.z+(c.T.z-c.from.z)*k;
      if(k<1){const dx=c.T.x-c.from.x,dz=c.T.z-c.from.z;if(dx*dx+dz*dz>.02){ps='walk';y=0;h=Math.atan2(dx,dz);}}
      else if(c.T.lane){x=c.T.x+c.T.lane*Math.sin(c.t*.5);h=Math.cos(c.t*.5)>0?PI/2:-PI/2;}
    }
    p.pos.x=x;p.pos.z=z;p.heading=h;p.staged={pose:ps,t:c.t,seatH:c.T.h||.45,y};
  }
}
