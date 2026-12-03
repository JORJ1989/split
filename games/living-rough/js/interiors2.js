/** Interior layouts for the 20 places added in 0.4. Each function furnishes a Kit (see interiors.js). No imports: the Kit is passed in. */
export const DIMS2={
  foodbank:[16,12,3.2,'lino',{}],restroom:[8,8,2.8,'tile',{lightCol:0xe8f4ff,flicker:true,win:false}],gym:[20,14,4,'tile',{}],community:[16,12,3,'wood',{}],
  hospital:[24,16,3.4,'lino',{lightCol:0xf0f8ff}],police:[14,10,3.2,'lino',{}],post:[12,12,3.2,'tile',{}],bank:[16,12,4.5,'stone',{}],cityhall:[22,16,6,'stone',{}],
  hostel:[16,14,3,'wood',{}],motel:[14,10,2.8,'carpet',{lightCol:0xffe0b0}],gas:[14,10,3,'tile',{lightCol:0xf0f8ff}],fridge:[6,6,2.6,'concrete',{heated:false,warm:2}],
  gurdwara:[18,20,5,'carpet',{lightCol:0xffe8c0}],rail:[28,18,8,'stone',{}],benefits:[16,12,3.2,'carpet',{}],warming:[18,14,4,'wood',{lightCol:0xffd8a0,dim:.8}],
  cinema:[16,18,5,'carpet',{dim:.5,lightCol:0xffc0a0,win:false}],museum:[22,18,5,'wood',{}],storage:[16,14,4,'concrete',{heated:false,warm:3}]
};
export const SVC2={
  foodbank(k){
    for(const x of [-5,0,5])k.table(x,-3,3.5,1.2,0xb8a888).shelf(x,-5.4,3.5,.6,1.8,0x7a6a5a);
    k.counter(-4.5,2.2,3.5,.9).fig(-4.5,1.3,0,{role:'staff'}).act('svc',-4.5,3.4,'Sign-in desk',{svc:'foodbank'}).act('svc',0,-1.6,'Parcel tables',{svc:'foodbank'});
    k.b(6.5,0,2.5,1,.9,.6,0x8a8a8a).b(6.5,.9,2.5,.3,.4,.3,0xd0d0d0,false).act('svc',5.4,2.5,'Tea urn',{svc:'foodbank'});k.queue(-2.2,3.3,.9,0,3);for(const z of [3,3.7])k.chair(-7.2,z);
  },
  restroom(k){
    for(const x of [-2.6,-1.4,-.2])k.b(x,0,-3.4,.9,.85,.5,0xc8ccd0).g(x,1.2,-3.95,.7,.6,.03,0xbfd0d8);
    k.wall(1.2,-4,1.2,.5,[],0x9aa4a8,2.2);for(const z of [-2.6,-1,.5])k.b(2.6,0,z,2.8,2.2,.08,0x9aa4a8,false);
    k.act('svc',-1.4,-2.3,'Basins',{svc:'restroom'}).act('svc',.4,1.4,'Cubicles',{svc:'restroom'});k.b(-3.7,0,1,.4,1.2,.5,0xd8d8d8).poster(-3.97,1.4,-1,1,.7,true,0xf0e8c0);
  },
  gym(k){
    k.counter(-5,3.5,4,.9,0x3a5a7a).fig(-5,2.6,0,{role:'staff'}).act('svc',-5,4.7,'Reception',{svc:'gym'});
    k.b(3,0,-3.5,10,.1,5,0x4a9ac8);k.g(3,.11,-3.5,9.6,.02,4.6,0x6ac0e8);for(const z of [-5.2,-4.1,-3,-1.9])k.g(3,.13,z,9.6,.02,.08,0xe8f4ff);
    k.wall(-9.8,-1,-3,-1,[-6.5],0xc0d0d8);for(const x of [-8.8,-7.2,-5.6,-4])k.b(x,0,-6.5,.08,2.2,1.6,0xb8c4c8,false);k.act('svc',-6.5,-3,'Showers',{svc:'gym'});k.an('wash',-8,-6.2,Math.PI).an('pool',3,-3.5,Math.PI/2,.1,{lane:3.8});
    for(const x of [5,6.6,8.2]){k.table(x,3.5,.9,.9).chair(x,4.4);}k.act('svc',6.6,2.2,'Café tables',{svc:'gym'});k.b(-9.6,0,2,.5,.9,.4,0xa0a4a8).act('water',-8.7,2,'Water fountain');
  },
  community(k){
    k.b(-6.5,0,-5.3,2.4,.9,.7,0x8a7a6a).b(-6.5,.9,-5.3,.35,.45,.35,0xd0d0d0,false).act('svc',-6.5,-4.1,'Tea urn',{svc:'community'});
    k.table(0,-2,2,2,0x4a6a4a);for(const [x,z] of [[0,-3.5],[0,-.5],[-1.5,-2],[1.5,-2]])k.chair(x,z);k.fig(-1.5,-2,Math.PI/2,{sit:true}).fig(0,-3.5,0,{sit:true}).act('svc',2.2,-.2,'Card table',{svc:'community'});
    k.poster(7.97,1.3,-1,3,1.4,true,0xc8a070).act('svc',7,-1,'Noticeboard',{svc:'community'});
    k.sofa(-5.5,2.5,2.6,0x7a5a4a,-1).rug(-5.5,3.6,3,1.6,0x8a4a3a);for(let x=3;x<=6;x+=.7)k.b(x,0,-5.6,.5,.8,.5,0x5a5a6a);k.plant(7.3,5.3);
  },
  hospital(k){
    k.counter(0,-1,5,1,0xd8dcdc).fig(0,-2,0,{role:'staff'}).act('svc',0,.4,'Triage desk',{svc:'hospital'});
    for(const z of [2,3.6])for(let x=-10;x<=-4;x+=.6)k.chair(x,z,0x4a7a8a);k.fig(-8.2,2,0,{sit:true}).fig(-5.2,3.6,0,{sit:true}).act('svc',-7,.8,'Waiting area',{svc:'hospital'});
    k.wall(-12,-4,12,-4,[-8,-3,3,8],0xe0e4e4);for(const x of [-8,-3,3,8])k.b(x-1.6,0,-6.4,1,.6,2,0xd8dcdc).b(x+1.3,0,-6,.06,2,3.6,0x9ac0c8,false);
    for(const z of [3,4.4])k.b(11.4,0,z,.8,1.8,.7,0x2a4a8a).g(10.98,.6,z,.03,1,.5,0x8ac8ff);k.act('svc',10.2,3.7,'Vending machines',{svc:'hospital'});
    k.b(7,0,7.6,.5,1.1,.4,0xa0c0d8).act('water',7,6.6,'Water cooler');k.poster(-11.97,1.4,5,1.4,1,true,0x8ab0c8).act('svc',-11,5.6,'Chaplaincy door',{svc:'hospital'});k.g(0,2.6,-3.9,3,.4,.03,0xe04040);
  },
  police(k){
    k.counter(0,-1.6,8,.9,0x3a4a5a).b(0,1,-1.6,8,1.2,.06,0x9ab8c8,false).fig(-1.5,-2.6,0,{role:'guard'}).act('svc',-1.5,-.4,'Front desk',{svc:'police'});
    for(let x=-6;x<=-3.6;x+=.6)k.chair(x,3,0x3a4a5a);k.act('svc',-4.8,1.8,'Foyer seats',{svc:'police'});
    k.b(5.5,0,3.6,1.6,1.4,.6,0x5a5a5a).act('svc',5.5,2.5,'Lost property hatch',{svc:'police'});for(const z of [-.5,1.5])k.poster(6.97,1.3,z,1.2,.9,true,0xe8e0c8);
  },
  post(k){
    k.counter(0,-2.5,9,.9,0x8a2a2a,0xd8d0c0).fig(-2.5,-3.5,0,{role:'clerk'}).fig(2.5,-3.5,0,{role:'clerk'}).act('svc',2.5,-1.3,'General delivery window',{svc:'post'}).act('svc',-2.5,-1.3,'Counter',{svc:'post'});k.queue(.2,-1,0,.9,3);
    k.table(-4.6,2.5,1.2,2.4,0x9a7a5a).act('svc',-3.4,2.5,'Writing desk',{svc:'post'});for(let i=0;i<5;i++)k.b(4.2,0,.4+i*.9,.08,1,.08,0x3a3a3a,false);k.b(5.4,0,4.6,.7,1.3,.7,0xb03030);
    for(let i=0;i<8;i++)k.b(-5.85,.5+(i%4)*.4,-1+Math.floor(i/4)*.5,.2,.35,.45,0x8a8f96,false);
  },
  bank(k){
    for(const x of [-4.5,-1.5,1.5,4.5])k.counter(x,-3.5,2.4,.9,0x4a3a2a,0x2a2a2a).b(x,1,-3.5,2.4,1.1,.05,0xa8c8d0,false);
    k.fig(-1.5,-4.5,0,{role:'clerk'}).fig(1.5,-4.5,0,{role:'clerk'}).act('svc',0,-2.2,'Tellers',{svc:'bank'});k.queue(0,-1.9,0,.9,3);
    k.table(-6,2,1.6,1,0x5a4a3a).chair(-6,1.1).chair(-6,2.9).fig(-6,1.1,0,{sit:true}).act('svc',-4.6,2,'New accounts desk',{svc:'bank'});
    for(let i=0;i<4;i++)k.b(3+i,0,1.5,.08,1,.08,0xb89a40,false);k.plant(7.2,-5.2).plant(-7.2,-5.2);k.fig(5.5,4.5,Math.PI,{role:'guard',solid:true});k.rug(0,2,5,3,0x6a2a2a);
  },
  cityhall(k){
    k.b(0,2.6,4,2.5,.3,.5,0x6a6a6a,false).b(-1.1,0,4,.25,2.6,.5,0x6a6a6a).b(1.1,0,4,.25,2.6,.5,0x6a6a6a);
    k.counter(-7,-3,5,.9,0x5a4a3a).fig(-7,-4,0,{role:'clerk'}).act('svc',-7,-1.8,'Records office',{svc:'cityhall'});
    k.b(6,0,-5.5,8,.3,3.5,0x6a5a4a);k.b(6,.3,-6.2,2,1,.6,0x4a3a2a,false);for(const z of [-2.5,-1.3])for(let x=3;x<=9;x+=.7)k.chair(x,z,0x3a4a5a);k.act('svc',6,-.2,'Council chamber',{svc:'cityhall'});
    k.sofa(-8,3,3,0x5a5a6a,-1).act('svc',-6,4.4,'Atrium benches',{svc:'cityhall'});k.poster(10.97,1.5,3,3,1.6,true,0xe8e0c8).act('svc',10,3,'Planning notices',{svc:'cityhall'});k.plant(-10,6.8).plant(10,6.8);
  },
  hostel(k){
    k.counter(4.5,3.5,3.5,.9,0x4a6a5a).fig(4.5,2.6,0,{role:'clerk'}).act('svc',4.5,4.7,'Reception',{svc:'hostel'});
    k.wall(-8,-1.5,2,-1.5,[-3],0xc8d0c0).wall(2,-7,2,-1.5,[],0xc8d0c0);for(const x of [-7,-5.2,-.8,1])k.bunk(x,-4.6);k.act('svc',-3,-3.2,'Dorm',{svc:'hostel'});
    k.sofa(-5.5,3.5,2.8,0xa0603a,-1).table(-5.5,1.6,1.4,.8).rug(-5.5,2.4,3.4,2.6,0x3a6a6a).act('svc',-3.2,2.4,'Common room',{svc:'hostel'});
    k.b(6.5,0,-5.6,2.6,.9,.7,0xd8d0c0).b(4,0,-5.6,.7,1.8,.7,0xe8e8e8).act('svc',5.5,-4.2,'Guest kitchen',{svc:'hostel'});k.b(7.4,0,-.5,.9,.6,2.4,0x6a5040);
  },
  motel(k){
    k.counter(-3.5,-1,3.5,.9,0x7a4a2a).fig(-3.5,-2,0,{role:'clerk'}).act('svc',-3.5,.2,'Office desk',{svc:'motel'});for(let i=0;i<10;i++)k.g(-5+i%5*.3,1.5+Math.floor(i/5)*.25,-4.95,.1,.14,.02,0xd8b040);
    k.wall(1,-5,1,2,[],0xd8c8a8);k.b(4.5,0,-3,2,.5,2.4,0x8a6a4a).b(4.5,.5,-3,1.9,.2,2.3,0xd8d0e0,false).b(6.3,0,-.4,.9,.6,.5,0x3a3a3a).g(6.3,.65,-.4,.8,.5,.05,0x6a8ab8);
    k.act('svc',3.4,.6,'Room 14',{svc:'motel'});k.an('bed',4.5,-3,0,.7);k.b(-6.4,0,3,.8,1.6,.8,0xd0d8e0).act('svc',-5.3,3,'Ice machine',{svc:'motel'});
  },
  gas(k){
    k.shelf(-3.5,-1,.7,4,1.5,0x8a8f96).shelf(-1,-1,.7,4,1.5,0x8a8f96);for(let x=-5.5;x<=-.5;x+=1.4)k.b(x,0,-4.6,1.2,2,.6,0xdde3e8).g(x,.2,-4.28,1,1.6,.03,0xcfe6ff);
    k.counter(4.5,-1.5,.9,4,0x3a5a8a).fig(5.5,-1.5,-Math.PI/2,{role:'clerk'}).act('svc',3.3,-1.5,'Till',{svc:'gas'});k.b(4.5,1.05,-3,.5,.4,.8,0xc04040,false);
    k.b(2,0,-4.5,1.2,1.5,.6,0x4a3a2a).act('svc',2,-3.4,'Coffee machine',{svc:'gas'});k.b(6.92,0,3.5,.1,2.1,1,0x5a5a5a,false).act('svc',6.1,3.5,'Restroom',{svc:'gas'});
    k.g(2.2,2.3,4.9,1.6,.25,.3,0xff7030).act('svc',2.2,3.6,'Door heater',{svc:'gas'});
  },
  fridge(k){
    k.b(-1.8,0,-2.4,.9,1.9,.8,0xe8ecec).g(-1.8,.3,-1.98,.7,1.4,.03,0xd8f0ff).shelf(.6,-2.5,2.4,.5,1.7,0x8a6a4a).act('svc',-.6,-1,'Fridge and shelves',{svc:'fridge'});
    for(let i=0;i<5;i++)k.g(2.97,1+i*.3,-1+i*.5,.03,.5,.5,[0xf0c030,0xe07030,0x60a040][i%3]);k.poster(-2.97,1.4,.5,1.2,.8,true,0xf0ead8);
  },
  gurdwara(k){
    k.b(-8.2,0,8,1.2,1,2.4,0x8a6a4a).act('svc',-6.9,8,'Shoe racks and head coverings',{svc:'gurdwara'});
    k.rug(-4,-2,7,12,0x8a2a3a).b(-4,0,-8.6,3,.5,1.6,0xd8b040).b(-4,.5,-8.6,2,.8,1,0xf0e0b0,false).g(-4,2.4,-9.4,3.4,.3,.3,0xffd870).act('svc',-4,-1,'Prayer hall',{svc:'gurdwara'});
    k.wall(1,-10,1,4,[-2],0xe8dcc0);for(const z of [-6,-3,0])k.rug(5.2,z,6,.8,0x4a6a8a);k.fig(4,-6,0,{sit:true}).fig(6.5,-3,0,{sit:true});
    k.counter(5.2,-8.6,6,.9,0x9a9a9a,0xd0d0d0).fig(4,-9.4,0,{role:'staff'}).fig(6.5,-9.4,0,{role:'staff'}).act('svc',5.2,-7.3,'Langar hall',{svc:'gurdwara'});k.queue(3,-7.6,.9,0,3).an('floor',3.2,-3,Math.PI).an('floor',-4,1,Math.PI);
    k.b(8.5,0,2.5,.6,.9,.6,0x8a8a8a).act('svc',7.4,2.5,'Chai urn',{svc:'gurdwara'});
  },
  rail(k){
    k.g(0,5,-8.96,10,2,.03,0x10202e);for(let i=0;i<7;i++)k.g(0,5.8-i*.24,-8.93,9.2,.1,.02,i%2?0xe0a030:0xf0c050);k.act('sched',0,-7.4,'Bus departures board');
    for(const x of [-8,0,8])for(const z of [-2,1])k.b(x,0,z,5,.45,.5,0x4a4a5a);k.fig(-9,1,0,{sit:true}).fig(7,-2,0,{sit:true}).act('svc',0,-.5,'Concourse benches',{svc:'rail'});
    k.counter(-12.3,-5,.9,4,0x4a3a5a).fig(-13.2,-5,Math.PI/2,{role:'clerk'}).act('svc',-11,-5,'Ticket office',{svc:'rail'});
    k.b(12.5,0,5,1,1.1,2,0x8a8f96).b(13.92,0,5,.1,2.1,1.4,0x5a5a5a,false).act('svc',11.4,5,'Pay toilets',{svc:'rail'});for(const x of [-13,-11.6])k.b(x,0,6,.9,1.8,.7,0x2a4a8a);
    k.fig(9,6.5,Math.PI,{role:'guard',solid:true});k.b(6,0,-7.6,3,1,1.6,0x6a4a3a).g(6,1.05,-7.6,2.6,.2,1.2,0xe8c890);
  },
  benefits(k){
    k.b(-1.8,0,4,.5,1.3,.4,0xd0d4d8).g(-1.8,1.05,3.78,.36,.2,.03,0xe0a030).act('svc',-3,4,'Ticket machine',{svc:'benefits'});
    for(const z of [0,1.4])for(let x=-6.5;x<=1;x+=.6)k.chair(x,z,0x5a6a4a);k.fig(-4.7,0,0,{sit:true}).fig(-1.1,1.4,0,{sit:true}).act('svc',3,.7,'Waiting area',{svc:'benefits'});
    for(const x of [-5,-1.5,2,5.5])k.counter(x,-3.5,2.6,.8,0x7a7a6a).b(x,1,-3.5,2.6,1.2,.05,0xa8c0c8,false).b(x+1.5,0,-2.9,.08,1.8,1.2,0x9a9a8a,false);
    k.fig(-1.5,-4.4,0,{role:'clerk'}).fig(2,-4.4,0,{role:'clerk'}).act('svc',.2,-2.2,'Booth 3',{svc:'benefits'});k.queue(3,-1.8,.9,0,3);k.g(0,2.6,-5.96,1.6,.5,.03,0xe04040);k.poster(7.97,1.3,2,2,1.2,true,0xe8e4d8);
  },
  warming(k){
    for(const z of [-4.5,-1.5])for(let x=-7;x<=3;x+=2)k.b(x,0,z,.8,.35,1.9,0x5a6a5a).b(x,.35,z,.75,.1,1.8,0xa8a090,false).an('bed',x,z,0,.45);k.fig(-5,-4.5,0,{sit:true}).act('svc',4.6,-3,'Camp beds',{svc:'warming'});
    k.table(6.5,2.5,1,2.6,0x9a8a6a).b(6.5,.78,2,.4,.5,.4,0xd0d0d0,false).fig(7.6,2.5,-Math.PI/2,{role:'staff'}).act('svc',5.3,2.5,'Soup and tea table',{svc:'warming'});
    for(const z of [-5,-1,3])k.b(-8.75,.1,z,.2,.7,1.6,0xe8e8e8,false).g(-8.6,.2,z,.03,.5,1.4,0xffb070);k.chair(-7.8,2.6).chair(-7.8,4.4).act('svc',-6.8,3.5,'Radiator',{svc:'warming'});
    k.b(2.6,0,6.2,2,.8,.8,0x6a5a7a).act('svc',2.6,5,'Blanket pile',{svc:'warming'});
  },
  cinema(k){
    k.counter(-4.5,5,4,.9,0x8a2a4a).fig(-4.5,4.1,0,{role:'clerk'}).act('svc',-4.5,6.2,'Box office',{svc:'cinema'});k.b(4.5,0,5.6,2.4,1.2,.8,0xc04040).g(4.5,1.2,5.6,2,.5,.6,0xf0e0a0).act('svc',4.5,4.4,'Popcorn stand',{svc:'cinema'});
    k.wall(-8,2.5,8,2.5,[0],0x3a2028);k.g(0,1.6,-8.9,11,3.2,.03,0xd8e0f0);
    for(const z of [-5,-3.4,-1.8,-.2])for(let x=-6;x<=6;x+=.75){if(Math.abs(x)<.6)continue;k.b(x,0,z,.6,.5,.6,0x8a2030).b(x,.5,z+.25,.6,.5,.1,0x8a2030,false);}
    k.act('svc',0,1,'Screen 1',{svc:'cinema'});
  },
  museum(k){
    k.counter(-7,5.5,3.5,.9,0x5a4a3a).fig(-7,4.6,0,{role:'clerk'}).act('svc',-7,6.7,'Front desk',{svc:'museum'});
    for(const [x,z] of [[-6,-2],[0,-1.5],[6,-2]])k.b(x,0,z,1.2,1,1.2,0x4a4038).b(x,1,z,1.1,.7,1.1,0xb8d0d8,false);k.g(0,2.6,-8.94,5,3,.03,0x6a8a9a).g(-7,2.2,-8.94,2,1.6,.03,0xa86a4a).g(7,2.2,-8.94,2,1.6,.03,0x8a9a5a);
    k.b(0,0,-6,3,.45,.6,0x6a5040).act('svc',0,-4.8,'The big painting',{svc:'museum'}).act('svc',3,.5,'Galleries',{svc:'museum'});
    k.wall(5,3,11,3,[8],0xd8d0c0).poster(10.97,1.4,6,3,1.5,true,0xc8b890).act('svc',8,5.5,'Local history room',{svc:'museum'});
    k.b(-10.6,0,0,.5,.9,.4,0xa0a4a8).act('water',-9.7,0,'Drinking fountain');k.b(-10.92,0,-5,.1,2.1,1,0x5a5a5a,false).act('svc',-10,-5,'Restrooms',{svc:'museum'});
  },
  storage(k){
    k.counter(-5,3.5,3.5,.9,0x5a5a3a).fig(-5,2.6,0,{role:'clerk'}).act('svc',-5,4.7,'Front desk',{svc:'storage'});
    for(let i=0;i<24;i++)k.b(7.7,(i%4)*.55,-5.5+Math.floor(i/4)*1.1,.5,.5,1,i%5?0xd8a030:0xc89020,i%4===0);k.act('locker',6.6,-2.7,'Your locker');
    for(const x of [-6,-3,0])k.b(x,0,-6.6,2.6,2.6,.5,0xc86a2a).b(x,0,-6.3,2.4,2.4,.06,0xd87a3a,false);k.b(3,0,-5.5,1.2,.25,1.8,0x8a7a5a);
  }
};

/** Work scenes: where day labour and kitchen shifts are shown. */
export const SCENES={
  site:{dims:[20,14,5,'concrete',{heated:false,warm:2,name:'A building site across town',wall:0xa8a498}],build(k){
    k.b(-7.5,0,-4.5,2.4,.9,1.2,0xd8d4c8).b(7.5,0,3.5,2.4,.6,1.2,0xd8d4c8).b(7.5,0,-4.5,1.6,1.4,1.6,0x8a7a5a).b(-8,0,4,1.2,1,1.2,0x8a8f96);
    for(const x of [-2,2])for(const z of [-6,-2])k.b(x,0,z,.12,4.2,.12,0x9a9a9a,false);k.b(0,2.6,-4,4.4,.1,4.4,0x8a6a4a,false);
    k.fig(2.5,-5.2,0,{role:'worker',solid:true}).fig(-8,1,Math.PI/2,{role:'worker',solid:true});k.way=[[-6,-3],[6,2],[-6,2.5],[6,-3]];}},
  kitchen:{dims:[10,8,3,'tile',{name:'A restaurant kitchen',lightCol:0xf0f8ff}],build(k){
    k.counter(-2,-3.4,4,.8,0x9a9a9a,0xd0d0d0).b(-2,1.05,-3.4,1.2,.2,.6,0xb0b8c0,false).an('sink',-2,-2.6,Math.PI);
    for(let i=0;i<6;i++)k.b(-3.6+i*.12,1.06,-3.5,.03,.3,.3,0xf0f0f0,false);
    k.b(3,0,-3.3,2,.9,.8,0x3a3a3a).g(2.6,.92,-3.3,.4,.03,.4,0xff7030).g(3.5,.92,-3.3,.4,.03,.4,0xff7030).fig(3,-2.2,Math.PI,{role:'worker',solid:true});
    k.shelf(4.4,1.5,.6,3,1.8,0x8a8f96).table(0,1,2.4,1,0xb0b4b8);}}
};
