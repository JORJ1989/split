'use strict';
/* ===== BUILDERS ===== */
function buildHouse(F,q){
  const {hw,hd}=F.f, style=q===3?0:q===2?1:2;       // adobe, beach, suburban
  const bw=rr(10,14), bd=rr(9,12), h=rr(4,5.4), bz=-hd+bd/2+3, bx=rr(-1,1)*Math.max(0,hw-bw/2-7);
  const wall=pick(style===0?PAL.adobe:style===1?PAL.beach:PAL.wall);
  F.bld(bx,bz,bw,bd,h,wall,{win:true});
  if(style===2) F.roof(bx,bz,bw+1.4,bd+1.4,rr(2.2,3),pick(PAL.roof),h);
  else F.box(bx,bz,bw+.8,bd+.8,.5,style===0?0xefe2c4:0xffffff,{y:h});
  F.box(bx+rr(-2,2),bz+bd/2+.08,1.5,.2,2.3,0x4a3223,{nj:true});
  if(rnd()<.55){
    const gw=5.2, gx=bx+(rnd()<.5?-1:1)*(bw/2+gw/2);
    if(Math.abs(gx)+gw/2<hw-1){
      const z0=bz+1+(bd-2)/2;
      F.bld(gx,bz+1,gw,bd-2,3.2,wall,{});
      F.box(gx,z0+.08,3.8,.2,2.4,0xdedede,{nj:true});
      F.flat('lot',gx,(z0+hd)/2,3.8,hd-z0,0x8a8c92,.05);
    }
  }
  if(rnd()<.5) F.tree(bx+(rnd()<.5?-1:1)*(bw/2+rr(3,6)),hd-rr(4,8),rr(.8,1.2));
}
function buildFarm(F){
  const {hw,hd}=F.f;
  F.grass(0,0,2*hw,2*hd,0x9ab957);
  F.bld(-14,-hd+8,12,9,5,0xf1ece0,{win:true});
  F.roof(-14,-hd+8,13.4,10.4,3,0x7a2f2f,5);
  F.box(-14+rr(-2,2),-hd+8+4.58,1.5,.2,2.3,0x4a3223,{nj:true});
  F.bld(9.5,-hd+9,17,12,7,0xa8322c,{});
  F.roof(9.5,-hd+9,18.4,13.4,4.4,0x4a2a22,7);
  F.box(9.5,-hd+9+6.08,5,.2,5,0x3a2b25,{nj:true});
  F.cyl(22.5,-hd+8,3,12,0xb9bec6,{s:true,seg:8});
  F.cone(22.5,-hd+8,3.3,3,0x555a60,12,8);
  F.tree(-hw+6,hd-6,1.1); F.tree(hw-6,hd-8,1);
}
function buildShop(F,kind){
  const {hw,hd}=F.f, rest=kind==='rest';
  const bw=2*hw-4, bd=rest?11:13, h=rest?5.5:rr(7,9), zb=-hd+bd/2, zf=zb+bd/2;
  F.bld(0,zb,bw,bd,h,pick(rest?PAL.rest:PAL.store),{win:true});
  F.box(0,zb,bw+.6,bd+.6,.5,0x6b6f78,{y:h,nj:true});
  F.box(0,zf+1.4,bw*.8,2.8,.35,rest?pick([0xc1121f,0x2a6f4e,0xd98324]):pick([0x2563a8,0x7b2cbf,0x2a9d8f]),{y:3.4,nj:true});
  F.box(0,zf+.08,2.4,.2,2.6,0x3a2f28,{nj:true});
  const lab=rest?pick(['DINER','PIZZA','CAFE','BURGERS']):pick(['STORE','PHARMACY','BOOKS']);
  if(rest) F.sign(0,h+1.4,zf-.6,Math.min(bw-2,12),2.2,lab); else F.sign(0,h-1.6,zf+.2,Math.min(bw-3,13),2.3,lab);
  const lotD=2*hd-bd;
  F.lot(0,zf+lotD/2,2*hw,lotD);
  let x0=-hw+2;
  if(rest){
    x0=-hw+16;
    F.paint(-hw+8.5,zf+3.2,13,5.4,0xe2d6bc);
    for(let i=0;i<2;i++){
      const tx=-hw+5+i*7.5;
      F.cyl(tx,zf+3.2,.6,.85,0x7a5a3a,{s:true});
      F.cyl(tx,zf+3.2,.08,2.6,0x777777,{nj:true});
      F.cone(tx,zf+3.2,1.9,.8,pick([0xc1121f,0xd98324,0x2a6f4e]),2.6,8);
    }
  }
  F.row(x0,zf+3.2,Math.floor((hw-2-x0)/3.1),.5);
}
function buildMech(F){
  const {hw,hd}=F.f, bw=24, bd=13, zb=-hd+bd/2, zf=zb+bd/2;
  F.lot(0,zf+(2*hd-bd)/2,2*hw,2*hd-bd);
  F.bld(0,zb,bw,bd,5.2,pick([0x7f8fa6,0x8a8f98,0x9a8f84]),{});
  F.box(0,zb,bw+.4,bd+.4,.9,0xf28c28,{y:4.3,nj:true});
  for(let i=0;i<3;i++) F.box(-7+i*7,zf+.08,5,.2,3.8,0x2b2e35,{nj:true});
  F.sign(0,6.7,zf-.5,13,2.6,'AUTO REPAIR');
  F.car(-6,zf+4.5,0); F.car(6,zf+4.5,Math.PI);
  for(let k=0;k<3;k++) F.cyl(hw-4,zf+2.5,.55,.35,0x1a1a1a,{y:k*.35,seg:8,nj:true});
  F.cyl(hw-2.5,zf+2.5,.45,1,0x1d4e9e,{s:true,nj:true});
}
function buildGas(F){
  const {hw,hd}=F.f, cz=hd-13;
  F.lot(0,0,2*hw,2*hd);
  F.bld(-11,-hd+6,12,7,4.2,0xe9e4d6,{win:true});
  F.box(-11,-hd+6,12.6,7.6,.5,0xd62828,{y:4.2,nj:true});
  F.box(4,cz,22,11,1.4,0xf4f4f4,{y:4.6,bottom:true,nj:true});
  F.box(4,cz+5.6,22.4,.4,1.4,0xd62828,{y:4.6,nj:true});
  for(const sx of [-9,9]) for(const sz of [-3.5,3.5]) F.cyl(4+sx,cz+sz,.4,4.6,0xdddddd,{s:true,nj:true});
  for(const x of [-1,9]){
    F.box(x,cz,1.6,8,.25,0x9a9a9a,{nj:true});
    for(const z of [-2.2,2.2]) F.bld(x,cz+z,.9,.9,1.7,pick([0xd62828,0x1d4e9e]),{nj:true});
  }
  F.sign(4,5.3,cz+5.9,10,1.1,'GAS');
  F.cyl(hw-3,hd-3,.3,9,0x555a60,{s:true,nj:true});
  F.sign(hw-3,10.4,hd-3,5.4,2.4,'GAS');
}
function buildGroc(F){
  const {hw,hd}=F.f, bx=-10, bw=44, bd=24, zb=-hd+bd/2, zf=zb+bd/2;
  F.lot(0,(zf+hd)/2,2*hw,hd-zf);                       // customer lot
  F.lot(23,-hd+13,18,26,0x45484f);                      // receiving yard
  F.bld(bx,zb,bw,bd,8.5,0xe6dfcf,{win:true});
  F.box(bx,zb,bw+.4,bd+.4,1.6,0x2d6a4f,{y:6.4,nj:true});
  F.box(bx,zf+2.2,14,4.4,.5,0xdddddd,{y:3.6,nj:true});
  for(const sx of [-6.5,6.5]) F.cyl(bx+sx,zf+4,.3,3.6,0xcccccc,{s:true,nj:true});
  F.sign(bx,10.3,zf-.6,16,3.2,'MARKET');
  const dx=bx+bw/2;                                     // dock doors on the side wall
  for(const dz of [-4,5]) F.box(dx+.1,zb+dz,.2,4,3.6,0x34373d,{nj:true});
  F.bld(dx+7,zb-4,12,3,3.2,0xf4f4f4,{y:.9,nj:true});
  F.bld(dx+14.4,zb-4,2.8,2.8,2.7,0x2f5fa8,{y:.4,nj:true});
  F.bld(30,-hd+3,3,1.8,1.5,0x2d6a4f,{nj:true}); F.bld(26.5,-hd+3,3,1.8,1.5,0x2d6a4f,{nj:true});
  F.bld(24,zb+9,2.4,2.4,1.4,0xc9a46a,{nj:true});
  for(const z of [-9.6,4,9.6,23.6,29.2]) F.row(-hw+2,z,Math.floor((2*hw-4)/3.1),.35);
}
function buildPost(F){
  const {hw,hd}=F.f, bw=22, bd=13, zb=-hd+bd/2, zf=zb+bd/2;
  F.lot(0,(zf+hd)/2,2*hw,hd-zf);
  F.bld(0,zb,bw,bd,6.2,0xdfe3ea,{win:true});
  F.box(0,zb,bw+.4,bd+.4,1.1,0x2a4fa0,{y:4.4,nj:true});
  F.box(0,zf+.08,2.6,.2,2.6,0x2a4fa0,{nj:true});
  F.sign(0,7.6,zf-.5,12,2.4,'POST OFFICE');
  F.cyl(-hw+3,hd-3.5,.15,9,0xdddddd,{s:true,seg:5,nj:true});
  F.box(-hw+4.2,hd-3.5,2.2,.1,1.4,0xb22234,{y:7.4,nj:true});
  for(let i=0;i<3;i++) F.bld(hw-6+i*1.3,zf+2.6,.9,.9,1.4,0x1d4e9e,{nj:true});
  F.bld(0,hd-4,2.4,6,2.8,0xf4f4f4,{y:.4,nj:true});
  F.row(-hw+8,zf+2.9,Math.floor((hw-8+hw-8)/3.1),.5);
}
function buildLib(F){
  const {hw,hd}=F.f, bw=28, bd=18, zb=-hd+bd/2, zf=zb+bd/2;
  F.lot(0,(zf+hd)/2,2*hw,hd-zf);
  F.bld(0,zb,bw,bd,9,0xd8cdb8,{win:true});
  F.roof(0,zb,bw+1.5,bd+1.5,3.6,0x7a5a46,9);
  F.box(0,zf+3,24,6,.5,0xbdb6a6,{nj:true});
  F.box(0,zf+2.4,23,4.8,.8,0xe8e2d4,{y:7.4,nj:true});
  for(let i=0;i<6;i++) F.cyl(-10+i*4,zf+4.2,.7,7.4,0xf0ece2,{s:true,seg:8,nj:true,y:.5});
  F.sign(0,9.5,zf+4.6,9,1.8,'LIBRARY');
  F.row(-hw+3,zf+9.5,Math.floor((2*hw-6)/3.1),.45);
}
function buildDock(F){
  const {hw,hd}=F.f, bw=2*hw-6, bd=30, zb=-hd+bd/2, zf=zb+bd/2;
  F.lot(0,0,2*hw,2*hd);
  F.bld(0,zb,bw,bd,10,pick([0xaeb6c2,0xc4c0b4,0x9fb2a8]),{});
  F.box(0,zb,bw+.4,bd+.4,1.4,pick([0x2f5f8a,0x8a3b2c,0x3f6f4f]),{y:8.6,nj:true});
  for(let i=0;i<3;i++) F.box(rr(-bw/3,bw/3),zb+rr(-8,8),5,3,2,0x7a7f87,{y:10,nj:true});
  F.bld(0,zf+2,bw,4,1.3,0x9c9a94,{nj:true});                  // raised dock platform
  const n=Math.floor(bw/11);
  for(let i=0;i<n;i++){
    const x=(i-(n-1)/2)*11;
    F.box(x,zf+.08,5,.2,4,0x2b2e35,{y:1.3,nj:true});           // dock door
    if(rnd()<.55){                                              // trailer backed up to the door
      F.bld(x,zf+4+6.5,3,13,3.3,pick([0xf2f2f2,0xd62828,0x2a6f9e,0xc9c9c9]),{y:1,nj:true});
      F.bld(x,zf+4+13+1.6,2.8,3,2.9,pick([0x23272e,0x8a2020,0x2a4f7a]),{y:.4,nj:true});
    }
  }
  F.sign(-bw/2+10,7,zf+.2,14,2.2,'WAREHOUSE');
  F.sign(bw/2-9,6.9,zf+.2,10,1.5,'LOADING DOCK');
}
function buildRecv(F){
  const {hw,hd}=F.f, fc=0x8a8f98;
  F.lot(0,0,2*hw,2*hd,0x4a4d54);
  F.box(0,-hd+.3,2*hw,.4,2.6,fc,{s:true,nj:true});
  F.box(-hw+.2,0,.4,2*hd,2.6,fc,{s:true,nj:true});
  F.box(hw-.2,0,.4,2*hd,2.6,fc,{s:true,nj:true});
  F.box(-20,hd-.3,24,.4,2.6,fc,{s:true,nj:true});
  F.box(20,hd-.3,24,.4,2.6,fc,{s:true,nj:true});
  F.bld(-hw+8,-hd+7,10,6,3.3,0xe8e4d8,{win:true});
  F.sign(-hw+8,2.6,-hd+10.2,8,1.4,'RECEIVING');
  for(const x of [-21,-7,7,21]) for(const z of [-8,3]) if(rnd()<.62) F.stack(x,z,1+Math.floor(rnd()*3),pick(PAL.cont));
  F.bld(16,hd-8,12,3,3.3,0xeeeeee,{y:1,nj:true});
  F.bld(23.4,hd-8,2.8,3,2.9,0x23272e,{y:.4,nj:true});
  F.paint(0,hd-5,16,.5,0xf2c230); F.paint(-8,hd-3,.5,5,0xf2c230); F.paint(8,hd-3,.5,5,0xf2c230);
  F.cyl(-10,hd-1.5,.25,7,0x555a60,{s:true,seg:5,nj:true});
  F.sign(-10,7.8,hd-1.5,8,1.6,'RECEIVING');
}
function buildLot(F){
  const {hw,hd}=F.f;
  F.lot(0,0,2*hw,2*hd);
  const n=Math.floor((2*hw-4)/3.1);
  for(const z of [-15.2,-2.6,3,15.6]) F.row(-hw+2,z,n,.55);
  F.cyl(hw-1.2,hd-1.2,.2,7,0x555a60,{s:true,seg:5,nj:true});
  F.sign(hw-1.2,7.6,hd-1.2,6,2,'PARKING');
}
function buildTower(F,mid){
  const {hw,hd}=F.f, h=mid?rr(18,34):rr(36,56)+rnd()*rnd()*64;
  F.bld(0,0,2*hw,2*hd,5,0x4a4e57,{nj:true});
  F.bld(0,0,2*hw-4,2*hd-4,h,pick(mid?PAL.store:PAL.glass),{win:true});
  F.box(rr(-3,3),rr(-3,3),6,6,2.5,0x6b6f78,{y:h,nj:true});
  if(h>70) F.cyl(0,0,.3,16,0x999999,{y:h,seg:4,nj:true});
}
function buildPark(F){
  const {hw,hd}=F.f;
  F.grass(0,0,2*hw,2*hd,0x6fae52);
  F.paint(0,0,3,2*hd-2,0xd8cba8); F.paint(0,0,2*hw-2,3,0xd8cba8);
  F.paint(9,-9,9,7,0x4d8fc9);
  for(let i=0;i<8;i++){
    const x=rr(-hw+3,hw-3), z=rr(-hd+3,hd-3);
    if(Math.abs(x)<3||Math.abs(z)<3||(x>3&&x<15&&z<-4&&z>-14)) continue;
    F.tree(x,z,rr(.9,1.3));
  }
  F.box(-6,6,2,.6,.5,0x8a5a30,{nj:true}); F.box(6,-6,2,.6,.5,0x8a5a30,{nj:true});
}
