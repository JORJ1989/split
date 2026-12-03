/** Interior layouts for every building, as plain data (boxes, solid footprints, interaction points, figures, lights).
 * Local space: room centred on the origin, x across, z deep, the street door in the middle of the +z wall. No Three.js here. */
import {RNG,hash3,hashStr,clamp} from './core.js';
import {SERVICES,SHOPS} from './data.js';
import {SVC2,DIMS2,SCENES} from './interiors2.js';

const SKIN=[0xe0b896,0xc49a7a,0x9a6a48,0x6b4a3a,0xd8a888],TOP=[0x3a4250,0x5a4a44,0x44524a,0x6a6258,0x7a5a4a,0x505a6a,0x8a3a3a,0x3a6a6a],LEG=[0x2a3040,0x3a3a44,0x33362e,0x4a4038];
const GOODS=[0xc84a3a,0x3a7ac8,0xe0b040,0x4aa86a,0xe8e0d0,0x8a4ac8,0xd87a3a,0x6a8a9a];

class Kit{
  constructor(W,D,H,o={}){
    Object.assign(this,{W,D,H,boxes:[],glow:[],solid:[],inter:[],lights:[],figs:[],anchors:[],queues:[],tabs:[],way:null,floor:o.floor||'tile',heated:o.heated!==false,warm:o.warm||0,flicker:!!o.flicker,dim:o.dim||1,guard:o.guard||0,name:o.name||'',r:o.r});
    const t=.2,hw=W/2,hd=D/2,wc=o.wall||0xd8d2c4,gap=1.8,seg=(W-gap)/2;
    this.b(0,0,-hd-t/2,W+2*t,H,t,wc).b(-hw-t/2,0,0,t,H,D,wc).b(hw+t/2,0,0,t,H,D,wc);
    this.b(-gap/2-seg/2,0,hd+t/2,seg,H,t,wc).b(gap/2+seg/2,0,hd+t/2,seg,H,t,wc).b(0,2.4,hd+t/2,gap,H-2.4,t,wc,false);
    this.b(0,H,0,W+.4,.15,D+.4,o.ceil||0xe4e0d8,false);
    this.b(0,0,hd+.32,gap,2.4,.06,0x1a1c20,false);
    this.g(0,2.48,hd-.03,.6,.2,.03,0x3fbf6a);
    this.act('exit',0,hd-.6,'Leave');this.spawn={x:0,z:hd-1.5};
    if(o.lights!==false)this.ceilLights(o.lightCol||0xfff4e4);
    this.wallCol=wc;this.wallTex=o.wallTex||{tile:'tile',checker:'tile',wood:'paper',carpet:'paint',lino:'paint',concrete:'brick',stone:'panel'}[this.floor]||'paint';
    this.door={x:-gap/2,z:hd-.03,w:gap};this.wins=[];const sk=0x4a4640,fr=0xe8e4d8;
    this.b(0,0,-hd+.03,W,.12,.06,sk,false).b(-hw+.03,0,0,.06,.12,D,sk,false).b(hw-.03,0,0,.06,.12,D,sk,false);
    if(o.win!==false&&H>=2.8)for(const sx of [-1,1])for(const z of [-D/4,D/4]){const x=sx*(hw-.05);this.wins.push([sx*(hw-.03),1.78,z,1.56,1.1]);
      this.b(x,2.33,z,.09,.07,1.72,fr,false).b(x,1.16,z,.16,.07,1.84,fr,false).b(x,1.2,z-.82,.09,1.15,.07,fr,false).b(x,1.2,z+.82,.09,1.15,.07,fr,false).b(x,1.2,z,.07,1.15,.04,fr,false);}
    this.b(gap/2+1.3,1.7,hd-.04,1.4,.06,.05,0x5a4030,false);for(let i=0;i<3;i++)if(o.r&&o.r.chance(.65))this.b(gap/2+.8+i*.5,1.05,hd-.1,.34,.62,.12,[0x3a4250,0x7a5a4a,0x44524a,0x8a3a3a][o.r.int(0,3)],false);
    if(o.lightCol&&![0xfff4e4,0xf0f8ff,0xe8f4ff].includes(o.lightCol))this.lamp(-hw+.6,-hd+.6);
  }
  b(x,y0,z,w,h,d,col,solid=true){this.boxes.push([x,y0+h/2,z,w,h,d,col]);if(solid&&y0<1.5)this.solid.push({x0:x-w/2,x1:x+w/2,z0:z-d/2,z1:z+d/2});return this;}
  g(x,y0,z,w,h,d,col){this.glow.push([x,y0+h/2,z,w,h,d,col]);return this;}
  act(type,x,z,label,o){this.inter.push(Object.assign({type,x,z,label},o));return this;}
  /** A named place to do something: type seat, bed, wash, floor, pool or sink. ry = facing, h = height of the surface. */
  an(type,x,z,ry=0,h=0,o){this.anchors.push(Object.assign({type,x,z,cx:x,cz:z,ry,h},o));return this;}
  /** A queue of n people: head at (hx,hz), each next person one step (dx,dz) behind. */
  queue(hx,hz,dx,dz,n=3){const r=this.r,looks=[];for(let i=0;i<n;i++)looks.push({skin:r.pick(SKIN),top:r.pick(TOP),legs:r.pick(LEG),hat:r.chance(.25)?r.pick(TOP):0,hair:r.pick(['short','long','bun']),height:r.range(.9,1.08),build:r.range(.9,1.15),coat:r.chance(.4)});this.queues.push({hx,hz,dx,dz,n,looks});return this;}
  /** Which way someone sitting at (x,z) should face: towards the nearest table or counter, else away from a backrest. */
  /** A standing lamp with a warm shade. */
  lamp(x,z){return this.b(x,0,z,.28,.04,.28,0x2a2a2a,false).b(x,0,z,.04,1.5,.04,0x2a2a2a,false).g(x,1.5,z,.36,.3,.36,0xffd9a0);}
  face(x,z,tablesOnly){
    let best=null,bd=1.7;
    for(const t of this.tabs){const nx=clamp(x,t.x0,t.x1),nz=clamp(z,t.z0,t.z1),d=Math.hypot(nx-x,nz-z);if(d>.05&&d<bd){bd=d;best=Math.atan2(nx-x,nz-z);}}
    if(best!==null||tablesOnly)return best||0;let bb=.6;best=0;
    for(const [bx,cy,bz,w,h,d] of this.boxes){const y0=cy-h/2;if(y0<.4||y0>.56||h<.35||h>.7)continue;const nx=clamp(x,bx-w/2,bx+w/2),nz=clamp(z,bz-d/2,bz+d/2),dd=Math.hypot(nx-x,nz-z);if(dd>.05&&dd<bb){bb=dd;best=Math.atan2(x-nx,z-nz);}}
    return best;
  }
  /** Work out where people can sit: every chair, bench, sofa, pew and stool becomes a seat anchor. Call once the room is furnished. */
  finish(){
    const beds=this.anchors.filter(a=>a.type==='bed');
    for(const [x,cy,z,w,h,d] of this.boxes.slice()){
      if(Math.abs(cy-h/2)>.02)continue;const stool=h>=.68&&h<=.78&&w<=.4&&d<=.4;
      if(!stool&&!(h>=.4&&h<=.56&&Math.min(w,d)>=.34&&Math.max(w,d)<=7))continue;
      if(beds.some(b=>Math.hypot(b.x-x,b.z-z)<1.2))continue;
      const alongX=w>=d,len=alongX?w:d,n=Math.max(1,Math.floor(len/.7));
      for(let i=0;i<n;i++){const o=-len/2+(i+.5)*len/n,sx=alongX?x+o:x,sz=alongX?z:z+o;this.anchors.push({type:'seat',x:sx,z:sz,cx:x,cz:z,h,long:alongX?Math.PI/2:0,ry:this.face(sx,sz)});}
    }
    for(const a of this.anchors)if(this.figs.some(f=>Math.hypot(f.x-a.x,f.z-a.z)<.5))a.taken=true;
    return this;
  }
  ceilLights(col){
    const nx=Math.max(1,Math.round(this.W/5)),nz=Math.max(1,Math.round(this.D/5));
    for(let i=0;i<nx;i++)for(let j=0;j<nz;j++)this.g(-this.W/2+(i+.5)*this.W/nx,this.H-.06,-this.D/2+(j+.5)*this.D/nz,1.2,.05,.5,col);
    const pts=this.W>this.D?[[-this.W/4,0],[this.W/4,0]]:[[0,-this.D/4],[0,this.D/4]];if(this.W*this.D>200)pts.push([0,0]);
    for(const [x,z] of pts)this.lights.push({x,y:this.H-.5,z,col,i:1});
  }
  fig(x,z,ry,o={}){const r=this.r,age=r.next();let look={skin:r.pick(SKIN),top:r.pick(TOP),legs:r.pick(LEG),hat:r.chance(.15)?r.pick(TOP):0,hair:r.pick(['short','short','long','bun','bald']),hairCol:age>.75?r.pick([0x8a8a8a,0xd8d8d0]):r.pick([0x1c1612,0x3a2a1c,0x6a4a2a,0x9a7a4a,0x7a2a1a]),height:r.range(.9,1.08),build:r.range(.88,1.18)};
    if(o.role==='owen')look={skin:0xe0b896,top:0x6a7a5a,legs:0x4a4038,hair:'short',hairCol:0x6a4a2a,extra:'glasses',height:1.04,build:.92};
    if(o.role==='tasha')look={skin:0x6b4a3a,top:0x8a4a6a,legs:0x2a3040,hair:'bun',hairCol:0x1c1612,extra:'lanyard',height:.98,build:1};
    if(o.role==='guard')look.extra='cap';if(o.role==='clerk'||o.role==='staff')look.extra=r.pick(['apron','lanyard','vest',null]);if(o.role==='worker'){look.extra='vest';look.hat=0xd8a020;}
    this.figs.push(Object.assign({x,z,ry,look},o));if(o.sit||o.solid)this.solid.push({x0:x-.3,x1:x+.3,z0:z-.3,z1:z+.3});return this;}
  // furniture
  /** A table on four legs, with whatever people left on it. */
  table(x,z,w,d,col=0x8a6a4a){this.b(x,.72,z,w,.06,d,col);for(const sx of [-1,1])for(const sz of [-1,1])this.b(x+sx*(w/2-.08),0,z+sz*(d/2-.08),.07,.72,.07,0x3a3a3a,false);
    const r=this.r;if(r){if(r.chance(.55))this.b(x+r.range(-.3,.3)*w,.78,z+r.range(-.3,.3)*d,.09,.1,.09,[0xf0f0f0,0x4a7a9a,0xc85a4a][r.int(0,2)],false);if(r.chance(.4))this.b(x+r.range(-.3,.3)*w,.78,z+r.range(-.3,.3)*d,.22,.012,.3,0xf4f0e4,false);if(r.chance(.25))this.b(x+r.range(-.3,.3)*w,.78,z+r.range(-.3,.3)*d,.2,.05,.27,[0x7a3a2a,0x2a4a6a,0x3a6a3a][r.int(0,2)],false);}const rc={x0:x-w/2,x1:x+w/2,z0:z-d/2,z1:z+d/2};this.solid.push(rc);this.tabs.push(rc);return this;}
  /** A chair with a back and a seat pad, turned towards the nearest table. */
  chair(x,z,col=0x5a4a3a){const a=this.face(x,z,true),ax=Math.abs(Math.sin(a))>.7;
    return this.b(x,0,z,.45,.45,.45,col).b(x-Math.sin(a)*.2,.45,z-Math.cos(a)*.2,ax?.06:.45,.5,ax?.45:.06,col,false).b(x,.45,z,.47,.04,.47,0x3a3028,false);}
  counter(x,z,w,d,col=0x6a5a4a,top=0xc8c0b0){this.tabs.push({x0:x-w/2,x1:x+w/2,z0:z-d/2,z1:z+d/2});const r=this.r;if(r&&r.chance(.6))this.b(x+r.range(-.3,.3)*w,1.05,z+r.range(-.2,.2)*d,.22,.012,.3,0xf4f0e4,false);if(r&&r.chance(.5))this.b(x+r.range(-.3,.3)*w,1.05,z+r.range(-.2,.2)*d,.09,.1,.09,0xf0f0f0,false);return this.b(x,0,z,w,1,d,col).b(x,1,z,w+.06,.05,d+.06,top,false);}
  shelf(x,z,w,d,h,col,goods=true){
    this.b(x,0,z,w,h,d,col);if(!goods)return this;const r=this.r,alongX=w>=d,len=alongX?w:d,n=Math.max(1,Math.floor(len/.45));
    for(const y of [.35,.85,1.35].concat(h>1.9?[1.75]:[]))for(let i=0;i<n;i++){if(r.chance(.18))continue;const o=-len/2+(i+.5)*len/n,sx=alongX?len/n*.8:d+.04,sz=alongX?d+.04:len/n*.8;
      this.b(alongX?x+o:x,y,alongX?z:z+o,sx,.3,sz,r.pick(GOODS),false);}
    return this;
  }
  bunk(x,z){
    this.an('bed',x,z,0,.54);this.b(x,0,z,.95,.4,2,0x5a5f66).b(x,.4,z,.9,.14,1.9,0x8a9aa8,false).b(x,1.3,z,.95,.07,2,0x5a5f66,false).b(x,1.37,z,.9,.14,1.9,0x9aa4b0,false);
    for(const [a,c] of [[-.44,-.96],[.44,-.96],[-.44,.96],[.44,.96]])this.b(x+a,0,z+c,.06,1.6,.06,0x4a4f56,false);return this;
  }
  pew(x,z,w){return this.b(x,0,z,w,.45,.5,0x6a4a30).b(x,.45,z+.22,w,.55,.08,0x6a4a30,false);}
  sofa(x,z,w,col,back=1){return this.b(x,0,z,w,.45,.9,col).b(x,.45,z+back*.38,w,.45,.15,col,false);}
  plant(x,z){return this.b(x,0,z,.45,.45,.45,0x6a5040).b(x,.45,z,.7,.9,.7,0x4a7a3a,false);}
  rug(x,z,w,d,col){return this.b(x,.005,z,w,.01,d,col,false);}
  /** Wall from (x0,z0) to (x1,z1), axis-aligned, with 1.2 m door gaps centred at positions along it. */
  wall(x0,z0,x1,z1,gaps=[],col=0xd0cabc,h){
    h=h||this.H;const alongX=z0===z1,a=alongX?Math.min(x0,x1):Math.min(z0,z1),bE=alongX?Math.max(x0,x1):Math.max(z0,z1),cuts=[a];
    for(const gp of gaps.slice().sort((p,q)=>p-q))cuts.push(gp-.6,gp+.6);cuts.push(bE);
    for(let i=0;i<cuts.length;i+=2){const s=cuts[i],e=cuts[i+1];if(e-s<.05)continue;const m=(s+e)/2;
      if(alongX)this.b(m,0,z0,e-s,h,.15,col);else this.b(x0,0,m,.15,h,e-s,col);}
    return this;
  }
  poster(x,y,z,w,h,onX,col){return onX?this.b(x,y,z,.03,h,w,col,false):this.b(x,y,z,w,h,.03,col,false);}
}

// ---------------------------------------------------------------- services
const SVC={
  shelter(k){
    k.counter(-5,6.2,4,.9).fig(-5,5.3,0,{role:'staff'}).act('svc',-5,7.3,'Intake desk',{svc:'shelter'});
    k.poster(-10.97,1.1,6,2,1,true,0xe8e0c8);
    for(const z of [-7.6,-2.4])for(const x of [-9.5,-7.7,-5.9,-4.1,4.1,5.9,7.7,9.5])k.bunk(x,z);
    k.act('bunk',-5,-5,'Bunk 14');
    k.fig(-7.7,-1.1,0,{sit:true}).fig(7.7,-1.1,0,{sit:true}).fig(9.5,-6.4,Math.PI,{sit:true});
    for(let z=1;z<=8;z+=.6)k.b(10.7,0,z,.5,1.9,.55,0x7a8088);
    k.b(6,0,.8,1.6,.6,.4,0x333333).g(6,.65,.8,1.4,.8,.06,0x6a8ab8).sofa(6,3.2,3,0x5a6a5a).act('svc',6,4.6,'TV room',{svc:'shelter'});
    k.wall(-8.5,-.6,-8.5,3.6,[],0xc8d0d4,2.2);for(const z of [0,1.4,2.8])k.b(-9.9,0,z,2.2,2.2,.08,0xb8c4c8,false);
    k.act('svc',-7.5,1.5,'Shower block',{svc:'shelter'});k.an('wash',-9.2,.7,-Math.PI/2).queue(-3.4,7.4,.9,0,3);
  },
  library(k){
    k.counter(4.5,5.2,5,.9,0x5a4a3a).fig(4.5,4.3,0,{role:k.cast.library==='owen'?'owen':'staff'}).act('talk',4.5,6.3,'Talk to the librarian',{npc:k.cast.library}).act('svc',7.4,6.3,'Front desk',{svc:'library'});
    for(const z of [-7,-4.4,-1.8,.8])k.shelf(-6.5,z,8,.6,2.1,0x6a5038);
    for(const [x,z] of [[4,-6],[8.5,-6],[4,-2.5],[8.5,-2.5]]){k.table(x,z,2.4,1.2,0x9a7a5a).chair(x,z-.85).chair(x,z+.85);}
    k.fig(8.5,-6.85,0,{sit:true}).act('svc',6.25,-4.25,'Reading tables',{svc:'library'});
    k.b(1,0,-8.3,6,.75,.8,0x7a6a5a);for(let x=-1.5;x<=3.6;x+=1.25)k.g(x,.8,-8.5,.5,.35,.05,0x9ab8d8);
    k.act('svc',1,-7.2,'Computers',{svc:'library'});
    k.rug(-8,5.5,4,3,0xc86a4a).b(-11.6,0,5.5,.6,.9,3,0xd8a040);
    k.b(-3.5,0,8.6,.6,.9,.4,0xa0a4a8).act('water',-3.5,7.7,'Drinking fountain');
    k.b(11.92,0,6.5,.1,2.1,1,0x6a5a4a,false).g(11.88,2.2,6.5,.03,.25,.6,0xe8e8e8).act('wash',11,6.5,'Restroom (10-minute limit)',{need:null});
    k.plant(-11.4,8.4).plant(11.4,-8.4);
  },
  clinic(k){
    k.b(-2.2,0,5.6,.5,1.3,.4,0xd0d4d8).g(-2.2,1.05,5.38,.36,.2,.03,0xe04040).act('svc',-2.2,4.8,'Take a number',{svc:'clinic'});
    for(const z of [1.5,3])for(let x=-7;x<=-1;x+=.6)k.chair(x,z,0x4a7a8a);
    k.fig(-5.2,1.5,0,{sit:true}).fig(-3.4,3,0,{sit:true}).act('svc',-4,.2,'Waiting room',{svc:'clinic'});
    k.counter(6.8,2.5,.9,3.2,0xd8dcdc).fig(7.8,2.5,-Math.PI/2,{role:'staff'}).act('svc',5.6,2.5,'Triage window',{svc:'clinic'});
    k.counter(6.8,-2.5,.9,3.2,0xd8dcdc).fig(7.8,-2.5,-Math.PI/2,{role:'staff'}).act('svc',5.6,-2.5,'Pharmacy window',{svc:'clinic'});
    k.wall(-9,-3.8,4,-3.8,[-6,-1.5]).wall(-4,-7,-4,-3.8).b(-7,0,-5.8,1,.6,2,0xd8dcdc).b(-1,0,-5.8,1,.6,2,0xd8dcdc);
    k.poster(-8.97,1.2,0,1.2,.9,true,0x6aa0c8).poster(0,1.4,-3.72,1,.8,false,0xc8a06a);
  },
  outreach(k){
    k.table(-2.8,-1.6,2.2,1,0x8a7a6a).table(2.8,-1.6,2.2,1,0x8a7a6a).chair(2.8,-.65).chair(-2.8,-.65);
    k.fig(2.8,-2.5,0,{role:k.cast.outreach==='tasha'?'tasha':'staff'}).fig(-2.8,-2.5,0,{role:'staff'});
    k.act('talk',2.8,.25,'Talk to the outreach worker',{npc:k.cast.outreach}).act('svc',-2.8,.25,'Front desk',{svc:'outreach'});
    for(const z of [-1,1.6])k.b(-5.75,0,z,.3,1.6,2.2,0x6a7a8a);for(let i=0;i<10;i++)k.b(-5.58,.3+(i%5)*.26,-1.8+Math.floor(i/5)*2.6+(i%3)*.5,.04,.2,.35,GOODS[i%8],false);
    k.b(4.8,0,3,.8,.9,1.6,0x7a6a5a).b(4.8,.9,3.3,.25,.3,.25,0xd8d8d8,false);
    for(const z of [-3.5,-2.8])k.chair(5.5,z,0x5a6a7a);
  },
  jobcenter(k){
    k.counter(0,-2.2,10,.9,0x6a6a5a).fig(-3,-3.1,0,{role:'staff'}).fig(2,-3.1,0,{role:'staff'}).act('svc',-1,-1,'Counter',{svc:'jobcenter'});k.queue(1.6,-1.1,.9,0,3);
    for(const [x,z] of [[-7.97,-1],[-7.97,2.5],[7.97,-1],[7.97,2.5]])k.poster(x,1,z,2.2,1.2,true,0xe8e4d8);
    for(const x0 of [-6,2])for(let x=x0;x<=x0+4;x+=.6)k.chair(x,1.8,0x4a5a6a);
    k.fig(-4.2,1.8,0,{sit:true}).fig(3.2,1.8,0,{sit:true}).fig(5,1.8,0,{sit:true});
  },
  soupkitchen(k){
    k.counter(0,-4.6,12,.9,0x8a8a8a,0xd0d0d0);for(const x of [-4,-1.5,1,3.5])k.g(x,1.06,-4.6,1.6,.04,.5,0xd8b070);
    k.fig(-3,-5.5,0,{role:'staff'}).fig(0,-5.5,0,{role:'staff'}).fig(3,-5.5,0,{role:'staff'}).act('svc',0,-3.4,'Serving line',{svc:'soupkitchen'});k.queue(-1.6,-3.5,-.9,0,4);
    for(const x of [-5,5])for(const z of [0,3.4]){k.table(x,z,6,1,0x9a8a6a).b(x,0,z-.75,6,.45,.35,0x6a5a4a).b(x,0,z+.75,6,.45,.35,0x6a5a4a);}
    k.fig(-6,-.75,Math.PI,{sit:true,solid:false}).fig(-3.5,.75,0,{sit:true,solid:false}).fig(4,2.65,Math.PI,{sit:true,solid:false}).fig(6.5,4.15,0,{sit:true,solid:false});
    k.act('svc',0,1.7,'Long tables',{svc:'soupkitchen'});
    k.poster(9.97,1.3,-2,1,.8,true,0xf0ead8).act('svc',9.1,-2,'Volunteer sign-up sheet',{svc:'soupkitchen'});
  },
  church(k){
    for(let z=9;z>=-5;z-=2){k.pew(-4.4,z,5.6).pew(4.4,z,5.6);}
    k.fig(-3,3,Math.PI,{sit:true,solid:false}).fig(5,-1,Math.PI,{sit:true,solid:false});
    k.b(0,0,-10.5,8,.4,3,0x8a7a60).b(0,.4,-10.3,2.4,.9,.9,0xe8e0d0);for(const x of [-.8,.8])k.g(x,1.3,-10.3,.06,.3,.06,0xffd890);
    k.act('svc',0,2,'Sit in a pew',{svc:'church'});
    k.b(4.5,0,11.6,.5,1,.5,0x5a4030).act('svc',3.6,10.8,'Donation box',{svc:'church'});
    const SG=[0x7a3a8a,0x3a5a9a,0xb08a3a,0x3a8a6a];for(const z of [-8,-3,2,7])for(const x of [-7.97,7.97])k.g(x,3,z,.03,3,1.1,SG[(z+8)%4]);
  },
  laundromat(k){
    for(let z=-6;z<=3;z+=.9){k.b(-5.6,0,z,.75,.95,.8,0xe8eaec).g(-5.2,.32,z,.03,.42,.42,0x6a8aa8);k.b(5.6,0,z,.75,1.9,.8,0xd8dadc).g(5.2,.32,z,.03,.4,.4,0x5a7a98).g(5.2,1.25,z,.03,.4,.4,0x5a7a98);}
    k.table(0,-2,1.2,4,0xc8c0b0).b(5.6,0,4.8,.5,1.5,.5,0x8a8f96).g(5.33,1,4.8,.03,.25,.3,0x40c060);
    for(let x=2.5;x<=4.5;x+=.6)k.chair(x,6.2,0x3a6a8a);k.fig(3.1,6.2,Math.PI,{sit:true});
    k.b(-5.6,0,5.6,.6,.9,.9,0xc8ccd0).act('svc',-4.6,5.6,'Sink',{svc:'laundromat'}).act('svc',-4.5,-1.5,'Washers',{svc:'laundromat'});
    k.poster(0,1.3,-6.97,1.6,1,false,0xe8dcc8).b(-2.5,0,-6.4,.6,.7,.6,0x4a6a8a);
  },
  store(k){storeLike(k,'svc','store');},
  pawn(k){
    k.counter(0,-1.5,6,.8,0x3a3a3a,0xb8d0d8).g(0,1.06,-1.5,5.8,.02,.7,0xd8e8f0).fig(0,-2.5,0,{role:'staff'}).act('svc',0,-.3,'Counter',{svc:'pawn'});
    for(let i=0;i<7;i++)k.b(-3+i,1.1,-5.88,.4,1.1,.12,GOODS[i%8],false);
    k.shelf(-4.6,2,.6,4,1.8,0x5a4030).shelf(4.6,2,.6,4,1.8,0x5a4030);
  },
  diner(k){
    k.counter(-2,-2.8,8,.8,0x8a2a2a,0xd8d8d8);for(let x=-5.5;x<=1.5;x+=1)k.b(x,0,-1.9,.35,.7,.35,0xc04040);
    k.g(-2,1.2,-5.97,3,.8,.03,0xffd8a0).fig(-2,-4.4,0,{role:'staff'}).act('svc',-2,-.9,'Counter',{svc:'diner'});
    for(const z of [-3.5,-.5,2.5]){k.table(6.4,z,1,1.4,0xd8d0c0).b(5.5,0,z,.5,.5,1.4,0xa03030).b(5.3,.5,z,.1,.6,1.4,0xa03030,false).b(7.4,0,z,.5,.5,1.4,0xa03030).b(7.6,.5,z,.1,.6,1.4,0xa03030,false);}
    k.fig(7.4,2.5,-Math.PI/2,{sit:true,solid:false}).act('svc',4.4,-.5,'Booth',{svc:'diner'});
    k.b(-7.5,0,3,.7,1.4,.6,0x8a3a3a).g(-7.13,.8,3,.03,.5,.4,0xffb040).g(5,1.8,-5.95,1.2,.7,.03,0x7a9ac8);
  },
  busstation(k){
    k.act('sched',0,-6.4,'Departure board');
    k.g(0,2.9,-7.96,6,1.3,.03,0x1a2a3a);for(let i=0;i<5;i++)k.g(0,3.0+i*.22,-7.93,5.4,.1,.02,i%2?0xe0a030:0xd09020);
    for(const x of [-7,7])for(const z of [-1.5,.5,2.5])k.b(x,0,z,5,.45,.5,0x5a6a7a);
    k.fig(-6,.5,0,{sit:true,solid:false}).fig(8,2.5,0,{sit:true,solid:false}).act('svc',0,.5,'Benches',{svc:'busstation'});
    k.counter(11.3,-4,.9,3,0x4a5a6a).fig(11.8,-4,-Math.PI/2,{role:'staff'}).act('svc',10.1,-4,'Ticket window',{svc:'busstation'});
    for(let z=-6;z<=-2;z+=.6)k.b(-11.7,0,z,.5,1.9,.55,0x7a8088);
    for(const z of [2.5,4])k.b(-11.55,0,z,.8,1.8,.7,0x2a4a8a).g(-11.13,.6,z,.03,1,.5,0x8ac8ff);
    k.b(-11.92,0,6.4,.1,2.1,1,0x5a5a5a,false).act('svc',-11,6.4,'Restrooms',{svc:'busstation'});
    k.fig(8,5,Math.PI,{role:'guard',solid:true});
  },
  depot(k){
    k.b(0,0,-2,4,.08,3,0x5a5f66,false).b(6.5,0,-4,3,2.4,2.5,0x8a8f7a).g(5,1.4,-4,.03,.6,1.2,0xd8e0c0).fig(5,-2.2,Math.PI/2,{role:'staff',solid:true});
    k.b(0,1.4,-7.94,3,1.6,.06,0x2f4a3a,false);for(let i=0;i<4;i++)k.g(-.6+i*.3,1.7+(i%2)*.4,-7.9,.25,.04,.02,0xe8e8e8);
    for(const z of [-6,-4.4])for(const x of [-8,-6.4])k.b(x,0,z,1.4,1.4,1.4,0x8a8f96);k.b(-6,0,4,3,1.2,1.8,0x2f5a44);
    k.act('svc',0,.5,'Weighbridge',{svc:'depot'});
  }
};
function storeLike(k,mode,arg){
  k.shelf(-3.6,-2,.7,7,1.8,0x8a8f96).shelf(0,-2.5,.7,6,1.6,0x8a8f96).shelf(3.6,-3,.7,5,1.8,0x8a8f96);
  for(let x=-4.5;x<=4.5;x+=1.5)k.b(x,0,-6.6,1.2,2,.7,0xdde3e8).g(x,.2,-6.22,1,1.6,.03,0xcfe6ff);
  k.counter(4.6,3.6,.9,2.6).fig(5.5,3.6,-Math.PI/2,{role:'clerk'});
  if(mode==='svc')k.act('svc',3.5,3.6,'Counter',{svc:arg});else k.act('shop',3.5,3.6,'Counter');
}

// ---------------------------------------------------------------- shops
function shopLayout(b,r){
  const sub=b.sub,big=sub==='bar',W=big?14:11,D=12,hw=W/2,
    k=new Kit(W,D,big?3.4:3.2,{r,floor:['books','thrift','barber','bar','cafe'].includes(sub)?'wood':'tile',wall:{cafe:0xd8c4a8,bar:0x5a3a30,books:0xc8b89a,bakery:0xe8dcc0,barber:0xd0d8d8}[sub]||0xd8d4c8,lightCol:sub==='bar'?0xffb070:0xfff4e4,name:b.name,dim:sub==='bar'?.6:1});
  const clerk=(x,z)=>k.fig(x,z,0,{role:'clerk'});
  if(sub==='grocer'||sub==='pharmacy'||sub==='hardware'){
    const sc=sub==='pharmacy'?0xe8e8e8:sub==='hardware'?0x7a7f84:0x8a6a4a;
    k.shelf(-3.4,-.8,.7,5.5,1.8,sc).shelf(3.4,-.8,.7,5.5,1.8,sc);
    if(sub==='grocer')for(let i=0;i<4;i++)k.b(-1+i%2*2,0,-1.5+Math.floor(i/2)*2.4,1.2,.8,.8,0x9a7a4a).b(-1+i%2*2,.8,-1.5+Math.floor(i/2)*2.4,1.1,.12,.7,GOODS[i],false);
    k.counter(0,-4.4,4,.9).fig(0,-5.3,0,{role:'clerk'}).act('shop',0,-3.3,'Counter');return k;
  }
  if(sub==='bar'){
    k.counter(-1,-3.6,8,.8,0x3a2418,0x6a4a30);for(let x=-4.5;x<=2.5;x+=1)k.b(x,0,-2.8,.35,.75,.35,0x2a1a10);
    for(let i=0;i<12;i++)k.g(-4.6+i*.75,1.4+(i%3)*.35,-5.9,.12,.3,.12,GOODS[i%8]);
    clerk(-1,-4.6);k.act('shop',.6,-1.9,'Bar');
    for(const [x,z] of [[4.5,0],[4.5,3.2],[-4.5,2.6]]){k.table(x,z,1,1,0x4a2a1a).chair(x-.8,z,0x2a1a10).chair(x+.8,z,0x2a1a10);}
    k.fig(3.7,0,Math.PI/2,{sit:true,solid:false}).fig(-5.3,2.6,Math.PI/2,{sit:true,solid:false}).act('seat',2.6,1.6,'Sit at a table',{min:60,need:'hyg'});
    k.b(6.5,0,-1.5,.7,1.4,.6,0x6a2a5a).g(6.13,.8,-1.5,.03,.5,.4,0xff70c0);
    k.b(6.92,0,4.5,.1,2.1,1,0x3a2a20,false).act('wash',6.1,4.5,'Restroom',{need:'hyg'});return k;
  }
  // counter at the back for everything else
  k.counter(-1.5,-3.6,4,.9,0x6a5a4a);clerk(-1.5,-4.5);k.act('shop',-1.5,-2.5,'Counter');
  if(sub==='cafe'){
    k.g(-1.5,1.06,-3.6,3.6,.25,.6,0xe8c890);
    for(const [x,z] of [[2.8,-.5],[2.8,2.6],[-3.3,1.2]]){k.table(x,z,.9,.9,0x8a6a4a).chair(x-.75,z).chair(x+.75,z);}
    k.fig(2.05,-.5,Math.PI/2,{sit:true,solid:false}).act('seat',1.1,1.1,'Sit with your drink',{min:45,need:'cust'});
    k.b(5.42,0,-4.6,.1,2.1,1,0x5a4a3a,false).act('wash',4.6,-4.6,'Restroom (customers only)',{need:'cust'});
  }else if(sub==='bakery'){
    k.b(2.4,0,-3.6,2.6,1,.9,0xd8c8a0).g(2.4,1.0,-3.6,2.4,.3,.7,0xf0d8a0);
    for(let i=0;i<8;i++)k.b(-5.1,.4+(i%4)*.4,-3+Math.floor(i/4)*1.4,.6,.25,1.1,[0xc8903a,0xa86a2a,0xe0b060][i%3],false);k.b(-5.2,0,-2.3,.4,2,3,0x7a5a3a);
  }else if(sub==='thrift'){
    for(const x of [-2.5,2.5]){k.b(x,0,.6,2.2,.04,.5,0x444444).b(x,1.55,.6,2.2,.04,.04,0x777777,false);for(let i=0;i<9;i++)k.b(x-1+i*.25,.75,.6,.14,.8,.5,GOODS[(i+(x>0?3:0))%8],false);}
    k.shelf(-5.1,-1,.6,4,1.8,0x6a5a4a).shelf(5.1,-1,.6,4,1.8,0x6a5a4a);
  }else if(sub==='barber'){
    for(const x of [2,3.6]){k.b(x,0,-4.4,.7,.8,.7,0x8a2a2a).g(x,1.1,-5.95,1.1,1,.03,0xbfd0d8);}
    k.fig(2,-4.4,Math.PI,{sit:true}).sofa(3,3.6,2.4,0x4a4a4a,1).act('seat',3,2.5,'Wait on the bench',{min:30});
  }else if(sub==='books'){
    k.shelf(-5.1,0,.6,8,2.2,0x6a4a30).shelf(5.1,0,.6,8,2.2,0x6a4a30).shelf(-1,.8,3,.6,1.6,0x6a4a30).shelf(2.2,.8,2,.6,1.6,0x6a4a30);
    k.b(3.4,0,3.6,1,.5,1,0x7a3a2a).b(3.4,.5,4.05,1,.5,.15,0x7a3a2a,false).act('seat',3.4,2.6,'Sit in the armchair',{min:30});
  }else if(sub==='takeaway'){
    k.g(-1.5,1.9,-5.96,3.4,1.1,.03,0x2a2a2a);for(let i=0;i<6;i++)k.g(-2.8+i*.5,2.2,-5.93,.4,.08,.02,0xf0e0a0);
    for(const x of [2.5,3.4,4.3])k.b(x,0,2,.35,.7,.35,0xc04040);k.b(3.4,0,1.1,2.8,1.05,.4,0xa09080);
  }
  return k;
}

// ---------------------------------------------------------------- other buildings
function officeLayout(b,r){
  const k=new Kit(18,12,5,{r,floor:'stone',wall:0xd8d8d4,name:b.name,guard:40});
  k.counter(4,-1,3,1.1,0x3a3f48,0x8a8f96).fig(4,-2,0,{role:'guard'}).act('bark',4,.4,'Security desk',{role:'guard'});
  for(const x of [-4,-1.5])k.b(x,0,-5.92,1.4,2.6,.12,0x9aa0a8,false).g(x+.85,1.3,-5.9,.12,.2,.02,0xff4040);
  k.act('locked',-2.75,-4.8,'Lifts',{msg:'The lifts need a pass card. The light stays red.'});
  k.sofa(-6.5,1,2.6,0x4a5a6a,-1).sofa(-6.5,3.6,2.6,0x4a5a6a,-1).act('seat',-4.6,2.3,'Lobby seating',{min:30});
  k.plant(-8.4,-5.4).plant(8.4,-5.4).plant(8.4,5.4);
  k.b(8.92,0,3,.1,2.1,1,0x6a6a6a,false).act('wash',8.1,3,'Restroom',{need:'hyg'});
  k.poster(0,3,-5.97,4,.6,false,0x2a3a4a);return k;
}
function apartLayout(b,r){
  const k=new Kit(10,14,3,{r,floor:'lino',wall:0xc8c0b0,name:b.name});
  k.b(4.75,.9,3.5,.4,1.2,2.4,0x8a8f7a).act('bark',4,3.5,'Mailboxes',{role:'resident'});
  for(let i=0;i<12;i++)k.b(-3.5,0,-.2-i*.4,2,(i+1)*.24,.4,0x8a8478);
  k.act('sleep',-1.8,-3.6,'Under the stairs',{spot:{type:'squat',name:'Under the stairs',indoors:true,q:.55,safe:.6,police:.4}});
  const S=['Mendes','Okafor','Haddad','Quinn','Varga','Sato'];
  for(const x of [1,3.5])k.b(x,0,-6.9,1,2.1,.1,0x6a4a3a,false).g(x+.35,1,-6.84,.06,.06,.02,0xe0c070);
  k.act('locked',2.2,-5.8,'Flat doors',{msg:'A name on the door: "'+r.pick(S)+'". You do not knock.'});
  k.plant(4.4,6.2);return k;
}
function wareLayout(b,r,aband){
  const k=new Kit(24,18,7,{r,floor:'concrete',wall:aband?0x8a847a:0xb8b4a8,name:b.name,heated:false,warm:aband?4:2,guard:aband?0:20,lights:!aband,dim:aband?.35:1});
  if(!aband){
    for(const z of [-6,-2.5])k.shelf(-3,z,12,1.2,4,0x3a5a8a);
    for(const [x,z] of [[6,-6],[7.5,-6],[6,-4.4],[9,-2]])k.b(x,0,z,1.2,1,1.2,0x9a8a6a);
    k.b(7,0,2,1.2,1.4,2.2,0xd8a030).b(7,1.4,3,.2,2.2,.2,0x333333,false);
    k.fig(5,4,Math.PI,{role:'worker',solid:true}).act('bark',5,5.2,'Worker',{role:'worker'});return k;
  }
  k.lights.push({x:-4,y:6,z:0,col:0xbfd0e0,i:.7});
  for(const [x,z,w,h] of [[-6,-6,3,.8],[3,-6,4,.5],[8,1,2,1.1],[-9,-2,2.5,.6]])k.b(x,0,z,w,h,w*.7,0x6a6660);
  k.shelf(2,-2,6,1,1.3,0x5a5a5a,false);
  k.an('bed',-8,4,0,.31);k.b(-8,0,4,1,.25,2,0x8a7a6a,false).b(-8,.25,4.5,.9,.06,1,0x5a6a7a,false).rug(-1,1,3,2,0x2a2c2e);
  k.act('sleep',-6.8,4,'Mattress in the corner',{spot:{type:'squat',name:'Disused warehouse',indoors:false,cover:true,warm:4,safe:+r.range(.45,.8).toFixed(2),police:.3}});
  k.b(6,0,-5,2,.6,1.4,0x6a6058).act('search',6,-3.8,'What people left behind',{key:'aband'+b.bi});
  for(let i=0;i<5;i++)k.g(r.range(-10,10),r.range(.8,2.2),-8.98,r.range(.8,2.4),r.range(.3,.8),.02,r.pick([0x4a8aa8,0xa84a6a,0xc8a03a,0x5aa85a]));
  return k;
}
function houseLayout(b,r,vacant){
  const k=new Kit(12,10,2.8,{r,floor:'wood',wall:vacant?0xb8b0a0:r.pick([0xd8c8b0,0xc8d0c0,0xd0c0c8]),name:b.addr,heated:!vacant,warm:vacant?3:0,lightCol:0xffe0b0,dim:vacant?.4:1,lights:!vacant});
  k.wall(-6,-1,6,-1,[-2]);
  if(vacant){
    k.lights.push({x:0,y:2.3,z:2,col:0xd0d8e0,i:.5});
    for(const [x,z] of [[-4,2],[4.5,3.5],[3,-3.5]])k.b(x,0,z,.8,.6,.8,0x9a8a6a);
    k.act('sleep',2,1.5,'Bare floorboards',{spot:{type:'squat',name:'Empty house',indoors:false,cover:true,warm:3,safe:.6,police:.35}});
    k.act('search',-3,-3,'Boxes left behind',{key:'house'+b.bi});return k;
  }
  k.sofa(2.5,1.6,2.4,0x6a5a7a,1).b(2.5,0,-.75,1.6,.5,.4,0x3a3a3a).g(2.5,.55,-.75,1.4,.8,.05,0x6a8ab8).rug(2.5,1.4,3,2,0x8a4a3a);
  k.shelf(-5.6,2.5,.5,2,1.8,0x6a4a30);
  k.b(1.5,0,-4.6,6,.9,.7,0xd8d0c0).b(1.5,.9,-4.6,6,.05,.72,0x8a8f96,false);
  k.table(-3,-3,1.2,1.2,0x9a7a5a).chair(-3,-3.9).fig(-3,-3.9,0,{sit:true,role:'host'});
  k.act('tea',-3,-1.75,'Sit at the kitchen table');k.plant(-5.4,4.4);return k;
}

/** Build the layout for an interior key: 'svc:<id>' or 'b:<building index>'. */
export function layoutFor(city,key){
  const [kind,id]=key.split(':');
  if(kind==='x'){const S=SCENES[id],r=new RNG(hash3(city.seed,hashStr(id),7)),k=new Kit(S.dims[0],S.dims[1],S.dims[2],Object.assign({r,floor:S.dims[3]},S.dims[4]));S.build(k);k.key=key;return k.finish();}
  if(kind==='svc'){
    const r=new RNG(hash3(city.seed,hashStr(id),99)),S=SERVICES[id];
    const dims={shelter:[22,20,3.2,'lino',{flicker:true,lightCol:0xe8f4ff}],library:[24,18,3.6,'carpet',{}],clinic:[18,14,3.2,'tile',{lightCol:0xf0f8ff}],outreach:[12,10,3,'carpet',{}],jobcenter:[16,12,3.2,'lino',{}],
      soupkitchen:[20,14,3.2,'lino',{}],church:[16,26,8,'wood',{lightCol:0xffd8a0,dim:.8}],laundromat:[12,14,3,'tile',{lightCol:0xf0f8ff}],store:[12,14,3,'tile',{}],pawn:[10,12,3,'wood',{}],
      diner:[16,12,3,'checker',{lightCol:0xffe8c0}],busstation:[24,16,5,'tile',{}],depot:[20,16,6,'concrete',{heated:false,warm:3}]}[id]||DIMS2[id];
    const k=new Kit(dims[0],dims[1],dims[2],Object.assign({r,floor:dims[3],name:S.name},dims[4]));k.cast=city.cast;(SVC[id]||SVC2[id])(k);k.svc=id;k.key=key;return k.finish();
  }
  const b=city.buildings[+id],r=new RNG(hash3(city.seed,b.bi+1,99));let k;
  if(b.kind==='shop')k=shopLayout(b,r);else if(b.kind==='office')k=officeLayout(b,r);else if(b.kind==='apart')k=apartLayout(b,r);
  else if(b.kind==='ware'||b.kind==='aband')k=wareLayout(b,r,b.kind==='aband');else k=houseLayout(b,r,b.kind==='vacant');
  k.b0=b;k.key=key;return k.finish();
}

/** Circle-vs-boxes collision inside an interior, with sliding. */
export function collideIn(k,p,r){
  for(const c of k.solid){
    const nx=clamp(p.x,c.x0,c.x1),nz=clamp(p.z,c.z0,c.z1),dx=p.x-nx,dz=p.z-nz,d2=dx*dx+dz*dz;if(d2>=r*r)continue;
    if(d2>1e-9){const d=Math.sqrt(d2);p.x=nx+dx/d*r;p.z=nz+dz/d*r;}
    else{const l=p.x-c.x0,rr=c.x1-p.x,t=p.z-c.z0,bb=c.z1-p.z,m=Math.min(l,rr,t,bb);if(m===l)p.x=c.x0-r;else if(m===rr)p.x=c.x1+r;else if(m===t)p.z=c.z0-r;else p.z=c.z1+r;}
  }
  p.x=clamp(p.x,-k.W/2+r,k.W/2-r);p.z=clamp(p.z,-k.D/2+r,k.D/2+.9);
}
/** True when a camera point would sit inside furniture or outside the room. */
export function blockedIn(k,x,z){
  if(Math.abs(x)>k.W/2-.25||z<-k.D/2+.25||z>k.D/2-.25)return true;
  return false;
}
