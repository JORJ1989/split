/** Low-poly people with knees, elbows, hands, feet, round heads, faces and hair. Faces +z. */
import * as THREE from 'three';
const FIG_BOX=new THREE.BoxGeometry(1,1,1),FIG_BALL=new THREE.SphereGeometry(.5,12,9),FIG_ROLL=new THREE.CylinderGeometry(.5,.5,1,10);
const HAIRS=[0x1c1612,0x3a2a1c,0x6a4a2a,0x9a7a4a,0x8a8a8a,0xd8d8d0,0x7a2a1a];
/** o: {skin,top,legs,hat,hair:'short'|'long'|'bun'|'bald',hairCol,build,height,coat,extra:'cap'|'glasses'|'scarf'|'apron'|'vest'|'lanyard',extraCol} */
export function makeFigure(o){
  const g=new THREE.Group(),M=c=>new THREE.MeshStandardMaterial({color:c,roughness:.9});
  const top=M(o.top),legs=M(o.legs),skin=M(o.skin),shoe=M(0x2a2622),dark=M(0x1a1a1a);
  const box=(w,h,d,m,x,y,z,p)=>{const k=new THREE.Mesh(FIG_BOX,m);k.scale.set(w,h,d);k.position.set(x,y,z);k.castShadow=true;(p||g).add(k);return k;};
  const grp=(x,y,z,p)=>{const k=new THREE.Group();k.position.set(x,y,z);(p||g).add(k);return k;};
  const ball=(sx,sy,sz,m,x,y,z,p)=>{const k=new THREE.Mesh(FIG_BALL,m);k.scale.set(sx,sy,sz);k.position.set(x,y,z);k.castShadow=true;p.add(k);return k;};
  const torso=box(.46,.62,.26,top,0,1.16,0),coat=box(.5,.36,.3,top,0,.74,0);coat.visible=!!o.coat;
  const head=grp(0,1.63,0);ball(.29,.32,.3,skin,0,0,0,head);
  box(.04,.045,.02,dark,-.06,.02,.14,head);box(.04,.045,.02,dark,.06,.02,.14,head);box(.03,.05,.04,skin,0,-.02,.155,head);
  const browL=box(.07,.018,.02,dark,-.06,.075,.14,head),browR=box(.07,.018,.02,dark,.06,.075,.14,head),mouth=box(.09,.02,.02,M(0x6a3030),0,-.075,.135,head);
  const hc=M(o.hairCol!==undefined?o.hairCol:HAIRS[Math.abs((o.top^o.skin)|0)%4]),style=o.hair||'short';
  if(style!=='bald'){ball(.31,.24,.32,hc,0,.07,-.02,head);if(style==='long')box(.3,.3,.1,hc,0,-.1,-.13,head);if(style==='bun')ball(.13,.13,.13,hc,0,.14,-.14,head);}
  const hat=ball(.33,.22,.34,M(o.hat||0x2b2f3a),0,.1,-.01,head);hat.visible=!!o.hat;
  if(o.extra==='cap'){box(.3,.07,.34,M(o.extraCol||0x2f3a2a),0,.15,0,head);box(.24,.02,.16,M(o.extraCol||0x2f3a2a),0,.13,.2,head);}
  if(o.extra==='glasses')box(.25,.02,.02,dark,0,.03,.15,head);
  if(o.extra==='scarf')box(.34,.1,.3,M(o.extraCol||0xb03030),0,1.46,0);
  if(o.extra==='apron')box(.4,.6,.02,M(o.extraCol||0xe8e4d8),0,1.05,.14);
  if(o.extra==='vest')box(.48,.3,.28,M(o.extraCol||0xd8d020),0,1.25,0);
  if(o.extra==='lanyard')box(.03,.3,.02,M(o.extraCol||0x2a6ab0),0,1.25,.135);
  const arm=sx=>{const a=grp(sx*.31,1.42,0);box(.13,.3,.14,top,0,-.15,0,a);const e=grp(0,-.3,0,a);box(.115,.28,.125,top,0,-.14,0,e);box(.1,.1,.11,skin,0,-.33,0,e);return [a,e];};
  const leg=sx=>{const l=grp(sx*.12,.86,0);box(.17,.43,.18,legs,0,-.215,0,l);const k=grp(0,-.43,0,l);box(.15,.36,.16,legs,0,-.18,0,k);box(.16,.08,.27,shoe,0,-.39,.05,k);return [l,k];};
  const [aL,eL]=arm(-1),[aR,eR]=arm(1),[lL,kL]=leg(-1),[lR,kR]=leg(1);
  const pack=box(.36,.46,.18,M(0x3d4a3a),0,1.2,-.22);pack.visible=false;
  const roll=new THREE.Mesh(FIG_ROLL,M(0x4a5a7a));roll.scale.set(.2,.42,.2);roll.rotation.z=Math.PI/2;roll.position.set(0,1.5,-.24);g.add(roll);roll.visible=false;
  const d1=box(.2,.16,.02,M(0x3a3026),.08,1.08,.135),d2=box(.14,.1,.02,M(0x3a3026),-.1,1.28,.135);d1.visible=d2.visible=false;
  if(o.build||o.height)g.scale.set(o.build||1,o.height||1,o.build||1);
  return {g,torso,coat,head,aL,aR,eL,eR,lL,lR,kL,kR,hat,pack,roll,top,legsM:legs,browL,browR,mouth,dirt:[d1,d2]};
}
/** Facial expression: 'tired', 'cold', 'content', 'worried' or anything else for neutral. */
export function setFace(F,e){
  const L=F.browL,R=F.browR,m=F.mouth;if(!L)return;L.rotation.z=R.rotation.z=0;L.position.y=R.position.y=.075;m.scale.set(.09,.02,.02);
  if(e==='tired'){L.rotation.z=.25;R.rotation.z=-.25;L.position.y=R.position.y=.06;m.scale.x=.06;}
  else if(e==='cold'){L.position.y=R.position.y=.062;m.scale.set(.05,.03,.02);}
  else if(e==='content'){L.position.y=R.position.y=.088;m.scale.set(.12,.03,.02);}
  else if(e==='worried'){L.rotation.z=-.3;R.rotation.z=.3;m.scale.x=.07;}
}
