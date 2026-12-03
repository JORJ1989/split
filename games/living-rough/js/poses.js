/** Poses for the jointed figures (player and other people). Pure maths: sets joint rotations, returns body offset. */
export const POSES=['stand','wait','queue','walk','carry','sit','watch','doze','sitfloor','sad','beg','eat','eatfloor','bite','drink','sip','read','browse','write','type','talk','cards','lie','swim','wash','shower','scrub','wipe','work','cook','play','search','knock','take','warm'];
const NOJ={x:0,y:0,z:0,set(){}};
const JOINTS=['lL','lR','aL','aR','head','torso','kL','kR','eL','eR'];
/** Apply a pose at time t. seatH = height of whatever is sat on. Returns {y, pitch} for the body. */
export function pose(F,name,t,seatH=.45){
  const sn=Math.sin,PI=Math.PI,L=F.lL.rotation,R=F.lR.rotation,A=F.aL.rotation,B=F.aR.rotation,H=F.head.rotation,T=F.torso.rotation;
  const KL=F.kL?F.kL.rotation:NOJ,KR=F.kR?F.kR.rotation:NOJ,EL=F.eL?F.eL.rotation:NOJ,ER=F.eR?F.eR.rotation:NOJ;
  for(const j of [L,R,A,B,H,T,KL,KR,EL,ER])j.set(0,0,0);
  let y=0,pitch=0;
  const up=k=>Math.max(0,sn(t*k)),arms=(a,e)=>{A.x=B.x=a;EL.x=ER.x=e;};
  const sit=()=>{L.x=R.x=-1.5;KL.x=KR.x=1.5;arms(-.25,-.5);y=seatH-.82;},flo=()=>{L.x=R.x=-1.95;KL.x=KR.x=2.25;arms(-.5,-.6);y=-.72;};
  switch(name){
    case 'wait':case 'queue':H.y=.5*sn(t*.6);A.x=.06*sn(t*1.1);B.x=-A.x;EL.x=ER.x=-.12;break;
    case 'walk':L.x=.6*sn(t*7);R.x=-L.x;KL.x=.8*Math.max(0,sn(t*7+PI/2));KR.x=.8*Math.max(0,-sn(t*7+PI/2));A.x=-.45*sn(t*7);B.x=-A.x;EL.x=ER.x=-.35;y=Math.abs(sn(t*7))*.04;break;
    case 'carry':L.x=.5*sn(t*7);R.x=-L.x;KL.x=.7*Math.max(0,sn(t*7+PI/2));KR.x=.7*Math.max(0,-sn(t*7+PI/2));arms(-.55,-1.05);y=Math.abs(sn(t*7))*.03;break;
    case 'sit':case 'watch':sit();break;
    case 'doze':sit();H.x=.5+.05*sn(t);break;
    case 'sitfloor':flo();break;
    case 'sad':flo();H.x=.6;arms(-1,-1.3);break;
    case 'beg':flo();B.x=-.7;ER.x=-.8;H.x=.2;break;
    case 'eat':sit();A.x=-.4;EL.x=-1;B.x=-.55;ER.x=-1-.95*up(3);H.x=.22*up(3);break;
    case 'eatfloor':flo();A.x=-.4;EL.x=-1;B.x=-.55;ER.x=-1-.95*up(3);H.x=.22*up(3);break;
    case 'bite':B.x=-.5;ER.x=-.9-1.2*up(4);break;
    case 'drink':sit();B.x=-.5;ER.x=-.7-1.5*up(1.4)**2;H.x=-.2*up(1.4)**2;break;
    case 'sip':B.x=-.5;ER.x=-.7-1.5*up(3)**2;H.x=-.2*up(3)**2;break;
    case 'read':sit();arms(-.5,-1.3);H.x=.35;break;
    case 'browse':arms(-.5,-1.3);H.x=.3;H.y=.25*sn(t*.5);break;
    case 'write':sit();A.x=-.5;EL.x=-1;B.x=-.6;ER.x=-1.05+.07*sn(t*10);H.x=.4;break;
    case 'type':sit();A.x=B.x=-.5;EL.x=-1.1+.06*sn(t*14);ER.x=-1.1+.06*sn(t*14+2);H.x=.1;break;
    case 'talk':sit();B.x=-.4;ER.x=-.6-.8*up(1.7);H.y=.2*sn(t*.8);break;
    case 'cards':sit();A.x=B.x=-.5;EL.x=-1.2;ER.x=-1.2-.4*up(2.2);H.x=.2;break;
    case 'lie':pitch=-PI/2;break;
    case 'swim':pitch=PI/2;y=.35;A.x=t*5;B.x=t*5+PI;L.x=.3*sn(t*12);R.x=-L.x;break;
    case 'wash':T.x=.25;H.x=.3;A.x=B.x=-.7;EL.x=ER.x=-.8+.2*sn(t*7);break;
    case 'shower':A.x=-2.5;B.x=-2.5;EL.x=-.7+.3*sn(t*5);ER.x=-.7+.3*sn(t*5+1.5);H.x=-.2;break;
    case 'scrub':T.x=.2;A.x=-.7;EL.x=-.8;B.x=-.7;ER.x=-.9+.3*sn(t*9);H.x=.25;break;
    case 'wipe':T.x=.35;A.x=-.3;B.x=-1.1;ER.x=-.3;B.z=.5*sn(t*5);break;
    case 'work':T.x=.3;A.x=-.7;EL.x=-.5;B.x=-1.2+.7*Math.abs(sn(t*4));ER.x=-.7;break;
    case 'cook':A.x=-.5;EL.x=-.8;B.x=-.6;ER.x=-.9;B.z=.3*sn(t*4);H.x=.2;break;
    case 'play':A.x=B.x=-1.1;EL.x=ER.x=-1.7;A.z=.35;B.z=-.35;T.x=.08*sn(t*4);break;
    case 'search':T.x=.6;H.x=.4;A.x=-1.2+.3*sn(t*10);B.x=-1.2+.3*sn(t*10+1.6);EL.x=ER.x=-.4;break;
    case 'knock':B.x=-1.1;ER.x=-1.1+.3*sn(t*18);break;
    case 'take':{const k=sn(Math.min(1,t/1.1)*PI);B.x=-.9*k;ER.x=-.6*k;break;}
    case 'warm':arms(-.8,-1);A.z=.3+.12*sn(t*8);B.z=-.3-.12*sn(t*8);break;
  }
  return {y,pitch};
}
/** Remember every joint angle, for blending from one pose into the next. */
export function snapshot(F){const o=[];for(const j of JOINTS){const r=F[j]?F[j].rotation:NOJ;o.push(r.x,r.y,r.z);}return o;}
/** Mix the current joint angles with a snapshot: u=0 is the snapshot, u=1 is the current pose. */
export function mixFrom(F,snap,u){let i=0;for(const j of JOINTS){const r=F[j]?F[j].rotation:NOJ;if(F[j]){r.x=snap[i]+(r.x-snap[i])*u;r.y=snap[i+1]+(r.y-snap[i+1])*u;r.z=snap[i+2]+(r.z-snap[i+2])*u;}i+=3;}}
