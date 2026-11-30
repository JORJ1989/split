'use strict';
/* ===== MORE BUILDINGS ===== */
const roofCol=()=>pick(PAL.roof);
function buildSmall(F,q){                                  // small starter house
  const {hw,hd}=F.f, bw=rr(7,9), bd=rr(6.5,8), h=rr(3,3.6), bz=-hd+bd/2+3;
  const wall=pick(q===3?PAL.adobe:PAL.wall);
  F.bld(0,bz,bw,bd,h,wall,{win:true}); F.roof(0,bz,bw+1,bd+1,2,roofCol(),h);
  F.box(rr(-1,1),bz+bd/2+.08,1.2,.2,2.1,0x4a3223,{nj:true});
  F.flat('lot',-hw+4,(bz+bd/2+hd)/2,2.4,hd-bz-bd/2,0x8a8c92,.05);
  if(rnd()<.6) F.tree(hw-3.5,hd-5,rr(.7,1)); F.box(0,hd-.5,2*hw-2,.15,.9,0xffffff,{nj:true});
}
function buildCheap(F,q){                                  // worn low-cost house, trailer and junk
  const {hw,hd}=F.f, bw=rr(8,10), bd=rr(5.5,6.5), bz=-hd+bd/2+4, wall=pick([0xb9a98c,0x9aa0a6,0xa6957f,0x8c9a8a]);
  if(rnd()<.45){ F.bld(0,bz,bw+3,3.3,2.8,0xd7d9dc,{win:true}); F.box(0,bz,bw+3.3,3.6,.25,0x8a8f98,{y:2.8,nj:true}); }
  else{ F.bld(0,bz,bw,bd,3,wall,{win:true}); F.box(0,bz,bw+.6,bd+.6,.3,0x6f7378,{y:3,nj:true}); }
  F.box(-hw+3,hd-4,2.2,1.4,1.1,0x8a6a45,{nj:true}); F.box(hw-3,hd-5,3,1.2,.9,0x6a7078,{nj:true}); F.cyl(hw-5,bz,.8,1.3,0x3a6a8a,{nj:true});
  if(rnd()<.5) F.car(-3,hd-6,rnd()*.6,0x8a8f98);
}
function buildMansion(F,q){                                // expensive house: wings, columns, pool, fountain, gate
  const {hw,hd}=F.f, bz=-hd+11;
  F.grass(0,0,2*hw,2*hd,0x74b85a);
  F.bld(0,bz,22,13,8.5,0xf1e9d8,{win:true}); F.roof(0,bz,24,15,4.5,0x4a4f58,8.5);
  for(const s of [-1,1]){ F.bld(s*16,bz+1,10,10,6,0xf1e9d8,{win:true}); F.roof(s*16,bz+1,11.2,11.2,3.2,0x4a4f58,6); }
  for(let i=-2;i<=2;i++) F.cyl(i*3.6,bz+7.4,.45,8.5,0xffffff,{s:true,seg:8,nj:true});
  F.box(0,bz+8,14,2,.4,0xe0d8c6,{y:8.5,nj:true});
  F.flat('lot',0,(bz+hd)/2+4,5,hd-bz-6,0xbfb7a2,.05);
  F.cyl(0,hd-16,3.2,.9,0xcfd6dc,{s:true,seg:12}); F.cyl(0,hd-16,.5,2.4,0xe8f0f8,{seg:8});
  F.paint(-hw+11,bz+14,14,7,0x3ea6e0); F.paint(-hw+11,bz+14,15.4,8.4,0xe8e2d0);
  for(const s of [-1,1]) F.cyl(s*4,hd-1.5,.7,3.2,0xcfc7b4,{s:true,nj:true});
  for(const [x,z] of [[-hw+4,-hd+6],[hw-4,-hd+6],[hw-4,hd-18],[-hw+4,hd-18],[hw-6,bz]]) F.tree(x,z,rr(1,1.4));
  F.box(0,hd-.4,2*hw-2,.2,1.2,0x2f6a3a,{nj:true});
  F.car(hw-9,hd-8,0,0x14161a);
}
function buildTownhouses(F,q){                             // attached row of narrow houses
  const {hw,hd}=F.f, n=4, uw=Math.min(10,(2*hw-2)/n), bd=11, bz=-hd+bd/2+3, hs=rr(8,10.5);
  const cols=[0xb5614a,0xc8a06a,0x8d9bb0,0xa5b08a,0xd5c1a0,0x9a6a58];
  for(let i=0;i<n;i++){
    const x=(i-(n-1)/2)*uw, c=pick(cols);
    F.bld(x,bz,uw-.3,bd,hs+(i%2)*.8,c,{win:true});
    F.roof(x,bz,uw,bd+1,2.2,roofCol(),hs+(i%2)*.8);
    F.box(x,bz+bd/2+.08,1.5,.2,2.3,0x3a2a22,{nj:true});
    F.box(x,bz+bd/2+1.2,2.4,2,.4,0xb8b8b8,{nj:true});
  }
  F.flat('lot',0,(bz+bd/2+hd)/2,2*hw-2,hd-bz-bd/2,0x6a6c72,.05);
  F.tree(-hw+3,hd-4,.8); F.tree(hw-3,hd-4,.8);
}
function buildApt(F){                                      // apartment block with balconies
  const {hw,hd}=F.f, bw=hw*2-6, bd=15, bz=-hd+bd/2+2, fl=Math.floor(rr(5,8)), h=fl*3.2;
  F.bld(0,bz,bw,bd,h,pick([0xc9b79c,0xb88a78,0xa9b3bd,0xd0c9b8]),{win:true});
  F.box(0,bz,bw+.5,bd+.5,.5,0x6a6e75,{y:h,nj:true});
  for(let k=1;k<fl;k++) F.box(0,bz+bd/2+.7,bw-1,1.4,.2,0x4c5058,{y:k*3.2,nj:true});
  F.box(0,bz+bd/2+.08,4,.2,2.6,0x2a2e36,{nj:true}); F.box(0,bz+bd/2+2,6,3.4,.4,0x3a3d44,{y:3,nj:true});
  F.lot(0,(bz+bd/2+hd)/2+1,2*hw,hd-bz-bd/2-2); F.row(-hw+3,hd-5,Math.floor((2*hw-6)/3.1),.6);
}
function buildJail(F){
  const {hw,hd}=F.f, t=.7, fh=4;
  F.grass(0,0,2*hw,2*hd,0x8a8f86);
  for(const [x,z,w,d] of [[0,-hd+2,2*hw-4,t],[0,hd-4,2*hw-4,t],[-hw+2,0,t,2*hd-6],[hw-2,0,t,2*hd-6]]) F.bld(x,z,w,d,fh,0x9a9da3,{nj:true});
  for(const [x,z] of [[-hw+2,-hd+2],[hw-2,-hd+2],[-hw+2,hd-4],[hw-2,hd-4]]){ F.cyl(x,z,1.4,10,0x80838a,{s:true,seg:8}); F.box(x,z,3.4,3.4,2,0x4c5158,{y:10}); }
  F.bld(0,-hd+14,34,16,8,0xb4b0a6,{win:true}); F.box(0,-hd+14,34.6,16.6,.6,0x666a72,{y:8,nj:true});
  F.bld(0,-hd+28,14,8,5,0x8a8f98,{win:true});
  F.box(0,hd-4+.1,6,.8,3.2,0x3a3d44,{nj:true});
  F.paint(0,6,26,14,0xa5a8ac); F.sign(0,6.5,-hd+22.2,10,2.2,'JAIL');
  F.car(-14,hd-10,0,0xf4f4f4); F.car(14,hd-10,Math.PI,0xf4f4f4);
}
function buildCity(F){
  const {hw,hd}=F.f, bz=-hd+12;
  F.lot(0,hd-10,2*hw,18,0xcfc9b8);
  F.bld(0,bz,46,20,12,0xe8e0cc,{win:true}); F.box(0,bz,47,21,1,0xcfc6ae,{y:12,nj:true});
  F.roof(0,bz+4,34,12,4.6,0x7e8a96,13);
  for(let i=-5;i<=5;i++) F.cyl(i*3.6,bz+11,.75,10,0xf4f0e4,{s:true,seg:8,nj:true});
  F.box(0,bz+11,40,3,.7,0xe0d8c4,{y:10,nj:true});
  F.bld(0,bz-2,7,7,28,0xd6cfba,{win:true}); F.cone(0,bz-2,5.2,8,0x3f5a7a,28,4);
  F.box(0,bz-2+3.6,3,.3,3,0xffffff,{y:21,nj:true});
  F.sign(0,6.2,bz+10.8,14,2.4,'CITY HALL');
  F.cyl(hw-6,hd-8,.25,16,0xdddddd,{s:true,seg:5,nj:true}); F.box(hw-6+1.4,hd-8,2.6,.1,1.5,0xb22234,{y:14,nj:true});
  for(let i=0;i<5;i++) F.box(0,bz+13.4+i*.5,22-i*2,.5,.3,0xcfc6ae,{nj:true});
  F.tree(-hw+5,hd-6,1.2); F.tree(hw-12,hd-6,1.2);
}
function buildBank(F){
  const {hw,hd}=F.f, bz=-hd+10;
  F.lot(0,hd-9,2*hw,14,0x9a9ca2);
  F.bld(0,bz,22,14,8.5,0xd9d2c0,{win:true}); F.box(0,bz,23,15,.8,0x6a6258,{y:8.5,nj:true});
  F.roof(0,bz,20,12,2.4,0x59606a,9.3);
  for(let i=-2;i<=2;i++) F.cyl(i*4,bz+8.2,.7,7.5,0xf0ece0,{s:true,seg:8,nj:true});
  F.box(0,bz+8,22,3,.5,0xe0dac8,{y:7.5,nj:true});
  F.sign(0,6,bz+7.6,10,2,'BANK'); F.box(hw-6,hd-14,2.8,7,2.8,0x6a737c,{y:.4,s:true}); F.box(hw-6,hd-14,2.5,.2,.5,0x1d4e9e,{y:2.4,nj:true});
  F.cyl(-hw+4,hd-5,.25,4,0x666b72,{s:true,seg:5,nj:true}); F.box(-hw+4,hd-5,2.4,.2,.8,0x1f5f4a,{y:3.4,nj:true});
}
function buildHosp(F){
  const {hw,hd}=F.f, bz=-hd+14, W=0xf1f3f6;
  F.lot(0,hd-12,2*hw,22,0x3c3e44);
  F.bld(0,bz,44,22,19,W,{win:true}); F.box(0,bz,44.5,22.5,.6,0xa9b2bc,{y:19,nj:true});
  for(const s of [-1,1]) F.bld(s*28,bz+5,14,14,11,W,{win:true});
  F.cyl(0,bz,5,.3,0xd8302a,{y:19.6,seg:16,nj:true}); F.box(0,bz,6,1.4,.3,0xffffff,{y:19.9,nj:true}); F.box(0,bz,1.4,6,.3,0xffffff,{y:19.9,nj:true});
  F.box(0,bz+11.1,4,.3,1.3,0xd8302a,{y:13,nj:true}); F.box(0,bz+11.1,1.3,.3,4,0xd8302a,{y:11.3,nj:true});
  F.sign(0,5.5,bz+11.3,14,2.6,'HOSPITAL');
  F.box(-14,bz+12,12,6,.5,0xd0d4da,{y:3.8,nj:true}); for(const x of [-19,-9]) F.cyl(x,bz+14.5,.3,3.8,0xcccccc,{s:true,nj:true});
  F.car(-16,bz+15,0,0xf4f4f4); F.car(-11,bz+15,0,0xf4f4f4);
  F.row(-hw+3,hd-5,Math.floor((2*hw-6)/3.1),.6); F.row(-hw+3,hd-16,Math.floor((2*hw-6)/3.1),.5);
}
function buildFire(F){
  const {hw,hd}=F.f, bz=-hd+10;
  F.lot(0,hd-12,2*hw,22,0x4a4c52);
  F.bld(0,bz,30,16,7,0xa8402e,{win:true}); F.box(0,bz,30.6,16.6,.6,0x7a2c20,{y:7,nj:true});
  for(const x of [-9,0,9]) F.box(x,bz+8.08,6,.2,5.2,0xe8e8e8,{nj:true});
  F.bld(-hw+5,bz-3,6,6,17,0x8a3426,{win:true}); F.box(-hw+5,bz-3,7,7,1,0x5a2018,{y:17,nj:true});
  F.sign(0,6.4,bz+8.2,10,2,'FIRE DEPT');
  for(const x of [-9,9]){ F.box(x,hd-13,3,9.5,3,0xc8161d,{y:.5,s:true}); F.box(x,hd-17.6,2.6,.2,1.2,0x1b2430,{y:2,nj:true}); F.box(x,hd-13,2.4,.4,.5,0xd8d8d8,{y:3.5,nj:true}); }
  F.cyl(hw-4,hd-4,.2,5,0xcccccc,{s:true,seg:5,nj:true});
}
function buildTaxi(F){
  const {hw,hd}=F.f, bz=-hd+6;
  F.lot(0,0,2*hw,2*hd,0x44464c);
  F.bld(-hw+8,bz,12,8,4.2,0xf2c230,{win:true}); F.box(-hw+8,bz,12.4,8.4,.3,0x222222,{y:4.2,nj:true});
  F.box(-hw+8,bz+4.1,12,.15,.6,0x111111,{y:3,nj:true});
  F.sign(-hw+8,5.6,bz+4.3,7,1.8,'TAXI');
  F.box(4,hd-12,hw*1.2,4,.4,0x8a8f98,{y:4.2,nj:true});
  for(let i=0;i<6;i++) F.car(-hw+16+i*3.4,hd-8,Math.PI/2*0,0xf2c230);
  for(let i=0;i<5;i++) F.car(-hw+16+i*3.4,hd-18,0,rnd()<.7?0xf2c230:undefined);
}
function buildShelter(F){
  const {hw,hd}=F.f, bz=-hd+9;
  F.lot(0,hd-10,2*hw,16,0x7a7c82);
  F.bld(-4,bz,28,12,4.4,0x8aa08f,{win:true}); F.box(-4,bz,28.6,12.6,.4,0x58625a,{y:4.4,nj:true});
  F.box(-4,bz+6.08,3,.2,2.4,0x2a3a5a,{nj:true}); F.sign(-4,5.6,bz+6.2,9,2,'SHELTER');
  for(let i=0;i<4;i++){ const x=-hw+5+i*6.5; F.roof(x,hd-10,4.4,3.6,2.3,pick([0x3a6ea5,0xc8782a,0x5a8a4a,0x8a5a8a]),0); }
  F.box(0,hd-1,2*hw-2,.2,1.6,0x777b82,{nj:true});
  F.box(hw-6,bz+4,4,3,1.8,0x4d4f57,{nj:true,s:true});
}
function buildHotel(F){
  const {hw,hd}=F.f, bw=2*hw-8, bd=15, bz=-hd+bd/2+2, fl=Math.floor(rr(8,14)), h=fl*3.4;
  F.lot(0,hd-10,2*hw,18,0x45484f);
  F.bld(0,bz,bw,bd,h,pick([0xb9c4d0,0xcdb89a,0x9fb2c0]),{win:true}); F.bld(0,bz+bd/2+3.5,14,7,4.6,0xd9d2c0,{win:true});
  F.box(0,bz,bw+.6,bd+.6,2,0x2b2f6b,{y:h,nj:true}); F.sign(0,h+1.2,bz+bd/2+.4,18,3,'HOTEL');
  F.box(0,bz+bd/2+9.5,10,8,.4,0x2b2f6b,{y:4.4,nj:true}); for(const x of [-4,4]) F.cyl(x,bz+bd/2+13,.3,4.4,0xd8d8d8,{s:true,nj:true});
  F.car(0,bz+bd/2+14,0,0x14161a); F.row(-hw+3,hd-4,Math.floor((2*hw-6)/3.1),.4);
}
function buildRel(F){
  const {hw,hd}=F.f, v=Math.floor(rnd()*3), bz=-hd+12;
  F.grass(0,0,2*hw,2*hd,0x72ad58); F.lot(0,hd-8,2*hw,12,0xa7a9ae);
  if(v===0){                                                   // church: nave, steeple, cross
    F.bld(0,bz+2,14,24,8,0xf1ede2,{win:true}); F.roof(0,bz+2,15.4,25.4,5,0x59606a,8);
    F.bld(0,bz+15,6,6,16,0xe6e1d3,{win:true}); F.cone(0,bz+15,4.6,9,0x59606a,16,4);
    F.box(0,bz+15,.3,.3,2.6,0xf2d58a,{y:25,nj:true}); F.box(0,bz+15,1.6,.3,.3,0xf2d58a,{y:25.9,nj:true});
    F.sign(0,6,bz+18.2,8,1.6,'CHURCH');
  }else if(v===1){                                             // mosque: hall, dome, minarets
    F.bld(0,bz+4,24,22,8,0xefe6d2,{win:true});
    F.cyl(0,bz+4,8,2,0xefe6d2,{y:8,seg:14,nj:true}); F.cone(0,bz+4,8,6.5,0x2a8f78,10,14);
    for(const s of [-1,1]){ F.cyl(s*14,bz+13,1.2,22,0xf4efe0,{s:true,seg:8,nj:true}); F.cone(s*14,bz+13,1.6,4,0x2a8f78,22,8); }
    F.sign(0,5,bz+15.2,9,1.7,'MOSQUE');
  }else{                                                       // temple: stepped roofs
    F.bld(0,bz+4,22,18,6,0xc9452c,{win:true});
    for(let i=0;i<3;i++){ F.box(0,bz+4,26-i*5,22-i*4.5,.7,0x3a2a22,{y:6+i*3.4,nj:true}); F.bld(0,bz+4,20-i*5,16-i*4.5,2.7,0xc9452c,{y:6.7+i*3.4,nj:true}); }
    F.roof(0,bz+4,10,8,4,0xd9a52a,16.8);
    for(const x of [-hw+4,hw-4]) F.cyl(x,hd-6,.5,3,0xd9a52a,{s:true,nj:true});
    F.sign(0,4.4,bz+13.2,9,1.7,'TEMPLE');
  }
  for(const [x,z] of [[-hw+4,-hd+4],[hw-4,-hd+4],[-hw+4,hd-12],[hw-4,hd-12]]) F.tree(x,z,rr(.9,1.2));
}
function buildCityPark(F){
  const {hw,hd}=F.f;
  F.grass(0,0,2*hw,2*hd,0x6fb255);
  F.paint(0,0,3.4,2*hd-2,0xd8cba8); F.paint(0,0,2*hw-2,3.4,0xd8cba8);
  F.cyl(0,0,7,.5,0xcfd6dc,{s:true,seg:16}); F.cyl(0,0,6,.62,0x3d97d4,{seg:16,nj:true}); F.cyl(0,0,.7,2.8,0xe8f0f8,{seg:8});
  F.paint(-hw/2,-hd/2,hw*.6,hd*.45,0x3d97d4); F.paint(-hw/2,-hd/2,hw*.6+2,hd*.45+2,0xcdbf90);     // pond with a sandy rim
  F.box(hw/2,hd/2,10,8,.4,0xd6b25a,{nj:true}); F.bld(hw/2-3,hd/2,.4,.4,3,0xd8302a,{nj:true});     // playground
  F.box(hw/2+3,hd/2,.4,.4,3,0x1d4e9e,{nj:true}); F.box(hw/2,hd/2,6,.4,.3,0x2a7f4f,{y:3,nj:true});
  F.cyl(hw/2,-hd/2,3,.5,0xcfc6ae,{seg:10,s:true}); F.cyl(hw/2,-hd/2,.25,3.4,0x9a8f78,{seg:6,nj:true}); F.cone(hw/2,-hd/2,3.6,2.2,0x7a2f2f,3.4,10);   // bandstand
  for(let i=0;i<16;i++){
    const x=rr(-hw+4,hw-4), z=rr(-hd+4,hd-4);
    if(Math.abs(x)<3.5||Math.abs(z)<3.5||Math.hypot(x,z)<9||(x<-2&&z<-2&&x>-hw*.85&&z>-hd*.8&&x<-hw*.2&&z<-hd*.25)) continue;
    F.tree(x,z,rr(.9,1.4));
  }
  for(const [x,z] of [[-5,7],[5,-7],[7,5],[-7,-5]]) F.box(x,z,2,.6,.5,0x8a5a30,{nj:true});
}

function buildSchool(F){
  const {hw,hd}=F.f, bz=-hd+10;
  F.lot(0,hd-9,2*hw,16,0x4a4c52);
  F.bld(-6,bz,38,14,7.5,0xc9744a,{win:true}); F.box(-6,bz,38.6,14.6,.5,0x8a3f26,{y:7.5,nj:true});
  F.bld(hw-12,bz+3,14,12,6,0xc9744a,{win:true});
  F.box(-6,bz+7.08,4,.2,2.6,0x2a3a5a,{nj:true}); F.box(-6,bz+9,8,3.2,.4,0x2a3a5a,{y:3.4,nj:true});
  F.sign(-6,8.6,bz+7.4,14,2.4,'SCHOOL');
  F.cyl(-hw+6,hd-16,.25,12,0xdddddd,{s:true,seg:5,nj:true}); F.box(-hw+6+1.5,hd-16,3,.1,1.8,0xb22234,{y:9.6,nj:true});
  F.grass(hw/2,-hd+hd*.0+bz+2,hw*.8,hd*.8,0x6fb255);                                 // playing field behind
  F.paint(hw/2,bz+2,hw*.6,hd*.5,0xe8e8e8);
  for(const x of [-hw+5,hw-5]) F.box(x,hd-4,.3,.3,4,0x666b72,{nj:true});
  F.box(0,hd-1,2*hw-2,.2,1.5,0x777b82,{nj:true});
  F.car(-hw+10,hd-5,0,0xf2b400); F.car(-hw+16,hd-5,0,0xf2b400); F.row(0,hd-5,Math.floor((hw-4)/3.1),.5);
}
function buildStorage(F){
  const {hw,hd}=F.f;
  F.lot(0,0,2*hw,2*hd,0x6e7076);
  const cols=[0xd9731c,0x2d6fb8,0xb8b8b8];
  for(let r=0;r<3;r++){
    const z=-hd+7+r*13, c=cols[r%3];
    F.bld(0,z,2*hw-8,6,3,0xd8d6cf,{nj:true}); F.box(0,z,2*hw-7.4,6.6,.3,0x6a6e75,{y:3,nj:true});
    const n=Math.floor((2*hw-8)/3.2);
    for(let i=0;i<n;i++){F.box(-(n-1)*1.6+i*3.2,z+3.08,2.6,.15,2.5,c,{nj:true});}
  }
  F.bld(-hw+8,hd-6,10,6,3.6,0xe9e4d6,{win:true}); F.sign(-hw+8,5,hd-2.8,7,1.8,'STORAGE');
  F.box(0,hd-1,2*hw-2,.2,1.8,0x4d5158,{nj:true});
  F.box(hw-8,hd-4,5,.3,2.2,0x3a3d44,{nj:true,s:true});
}
