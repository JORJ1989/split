'use strict';
/* ===== VEHICLES: real-world style specs, torque curve, gearbox ===== */
const MPH=.44704;
const VEH=[
 {name:'Compact Hatch',kind:'hatch',color:0x2e8bc9,zero60:9.2,top:115,mpg:36,tank:11,mass:1250,gears:5,red:6500},
 {name:'Family Sedan',kind:'sedan',color:0x7a7f87,zero60:7.4,top:130,mpg:30,tank:15,mass:1500,gears:6,red:6200},
 {name:'Pickup Truck',kind:'pickup',color:0xb0302a,zero60:6.6,top:110,mpg:20,tank:26,mass:2400,gears:6,red:5600},
 {name:'Sports Coupe',kind:'coupe',color:0xe8222e,zero60:4.0,top:180,mpg:22,tank:16,mass:1500,gears:7,red:7500},
 {name:'Electric Crossover',kind:'suv',color:0x2ac8c0,zero60:5.2,top:125,mpg:110,tank:75,ev:true,mass:2000,gears:1,red:16000},
 {name:'Hypercar',kind:'coupe',color:0xf2c230,zero60:2.8,top:215,mpg:12,tank:19,mass:1400,gears:8,red:8500}
];
VEH.push(
 {name:'Police Cruiser',kind:'sedan',color:0xf4f4f4,cop:1,role:'cop',zero60:6.8,top:125,mpg:20,tank:16,mass:1650,gears:6,red:6400},
 {name:'Ambulance',kind:'van',color:0xf4f4f4,role:'amb',zero60:9.5,top:105,mpg:9,tank:30,mass:3200,gears:6,red:5800},
 {name:'Taxi',kind:'sedan',color:0xf2c230,taxi:1,role:'taxi',zero60:7.6,top:120,mpg:30,tank:15,mass:1450,gears:6,red:6200},
 {name:'School Bus',kind:'bus',color:0xf2b400,role:'school',zero60:22,top:62,mpg:7,tank:50,mass:11000,gears:6,red:3200},
 {name:'City Bus',kind:'bus',color:0xf4f4f4,city:1,role:'city',zero60:24,top:66,mpg:6,tank:60,mass:14000,gears:6,red:3000},
 {name:'Fire Truck',kind:'fire',color:0xc8161d,role:'fire',zero60:14,top:75,mpg:5,tank:60,mass:16000,gears:6,red:3200},
 {name:'Motorbike',kind:'bike',color:0x1a1a1a,mode:'land',simple:1,zero60:6.5,vmax:42.5,accel:26.8/6.5,drag:.02,turn:2.4,life:260,tank:4,mpg:60,mass:230},
 {name:'On Foot',kind:'foot',color:0xd8334a,mode:'foot',simple:1,vmax:6.5,accel:14,turn:2.8,drag:2.5,mass:80},
 {name:'Tank',kind:'tank',color:0x4f5b3a,mode:'land',simple:1,zero60:16,vmax:27.7,accel:26.8/14.9,drag:.05,turn:1.1,life:500,tank:80,mpg:2,mass:45000},
 {name:'Plane',kind:'plane',color:0xf4f4f4,mode:'plane',simple:1,vmax:95,mass:900},
 {name:'Boat',kind:'boat',color:0xe8e8e8,mode:'boat',simple:1,vmax:18,accel:6,turn:1.6,drag:.9,mass:900}
);
/* ===== 100 MORE VEHICLES ===== */
{
  const v=(name,kind,color,zero60,top,mpg,tank,mass,gears,red,x={})=>VEH.push({name,kind,color,zero60,top,mpg,tank,mass,gears:x.ev?1:gears,red:x.ev?16000:red,...x});
  // hatchbacks
  v('Compact Hatchback','hatch',0x3a7bd5,9.2,115,36,11,1150,5,6200);
  v('City Mini','hatch',0xf2753a,11.5,98,42,9,950,5,6000);
  v('Hot Hatch','hatch',0xd8302a,6.0,150,28,13,1300,6,7000);
  v('Eco Hatch','hatch',0x6fbf73,10.2,108,52,10,1100,5,5800);
  v('Electric Hatch','hatch',0x27e0ff,7.8,100,120,40,1500,1,16000,{ev:true});
  v('Hyper Hatch','hatch',0xf2b400,4.6,165,22,14,1400,6,7600);
  v('Kei Car','hatch',0xe8e8e8,12.5,88,55,7,800,5,5200);
  v('Retro Hatch','hatch',0x9a5a2a,10.5,105,30,11,1050,4,5600);
  v('Rally Hatch','hatch',0x1d4e9e,4.9,140,24,13,1350,6,7400);
  // sedans
  v('Economy Sedan','sedan',0xb0b5bd,9.5,115,38,13,1300,5,6000);
  v('Luxury Sedan','sedan',0x1a1a22,5.2,155,24,19,1950,8,6400);
  v('Executive Sedan','sedan',0x3a3d44,6.5,140,28,16,1700,7,6200);
  v('Hybrid Sedan','sedan',0xdfe5ea,8.2,118,52,11,1450,1,6000,{ev:false});
  v('Electric Sedan','sedan',0x8a1c2a,3.4,160,110,100,2100,1,16000,{ev:true});
  v('Sport Sedan','sedan',0x2a5fd8,4.3,170,22,17,1750,8,7400);
  v('Muscle Sedan','sedan',0xd8782a,4.8,165,17,18,1850,6,6200);
  v('Limousine','sedan',0x101014,11,110,12,24,2900,6,5400);
  v('Police Interceptor','sedan',0x1a2a4a,5.6,140,18,19,1900,6,6400,{cop:1,role:'cop'});
  v('Checker Taxi','sedan',0xf2c230,10,100,22,16,1700,4,5400,{taxi:1,role:'taxi'});
  v('Electric Taxi','sedan',0xf4d23a,6.8,110,115,60,1800,1,16000,{ev:true,taxi:1,role:'taxi'});
  v('Station Wagon','sedan',0x4a6a5a,8.6,125,28,17,1550,6,6000);
  v('Vintage Cruiser','sedan',0x7ad0c8,11,100,14,20,1900,3,4800);
  v('Armored Sedan','sedan',0x30343a,9.8,120,12,22,3200,6,5600);
  // coupes
  v('Sport Coupe II','coupe',0xf2753a,4.4,170,22,16,1450,7,7500);
  v('Grand Tourer','coupe',0x2a3a5a,3.9,190,19,20,1700,8,7000);
  v('Roadster','coupe',0xe8222e,4.8,155,26,13,1150,6,7600);
  v('Muscle Coupe','coupe',0xf2b400,4.2,175,15,19,1800,6,6400);
  v('Track Coupe','coupe',0x17b898,3.6,185,18,15,1250,7,8200);
  v('Supercar','coupe',0xff6a1a,2.9,205,14,18,1450,8,8500);
  v('Electric Supercar','coupe',0xf2f2f2,2.4,200,95,100,2100,1,16000,{ev:true});
  v('Drift Coupe','coupe',0x7a3fb0,5.0,160,24,14,1300,6,7500);
  v('Classic 70s Coupe','coupe',0xc8461e,6.8,135,14,19,1650,4,5800);
  v('Rocket Coupe','coupe',0xd8302a,3.2,200,16,17,1500,8,8200);
  v('Police Pursuit Coupe','coupe',0xf4f4f4,4.3,165,18,16,1700,6,7000,{cop:1,role:'cop'});
  v('Hyper GT','coupe',0x1a1a1a,2.6,215,13,20,1500,8,8600);
  // SUVs
  v('Compact SUV','suv',0x5a8a6a,8.6,118,30,14,1500,6,6200);
  v('Family SUV','suv',0x8a6a4a,7.8,122,24,19,2000,8,6000);
  v('Luxury SUV','suv',0x1a1a22,5.6,145,19,23,2500,8,6400);
  v('Off-Road SUV','suv',0x3a5a3a,8.8,105,16,23,2300,6,5600);
  v('Electric SUV','suv',0x6a7fd8,4.6,135,95,100,2500,1,16000,{ev:true});
  v('Sport SUV','suv',0xd8302a,4.2,165,17,22,2400,8,7200);
  v('Hybrid SUV','suv',0xdfe5ea,7.6,115,40,15,1900,1,6000);
  v('Police SUV','suv',0x14161a,6.4,130,17,24,2400,6,6000,{cop:1,role:'cop'});
  v('Safari Jeep','suv',0xc8a050,10.5,92,18,17,1700,5,5400);
  v('Armored SUV','suv',0x303236,9.4,115,10,28,4200,6,5600);
  v('Compact Crossover','suv',0xf2b400,9.0,115,34,13,1450,6,6200);
  v('Station SUV','suv',0x8a8f98,8.0,120,22,22,2200,7,6000);
  v('Camper SUV','suv',0xe8d8b0,11,95,15,26,2600,5,5400);
  v('Rally SUV','suv',0x2a5fd8,4.8,140,18,18,1900,6,7000);
  v('Taxi Minivan SUV','suv',0xf2c230,9.4,110,26,19,2100,6,5800,{taxi:1,role:'taxi'});
  // pickups
  v('Compact Pickup','pickup',0x5a7a9a,9.0,108,26,16,1700,6,5800);
  v('Heavy-Duty Pickup','pickup',0x8a2a22,8.0,105,13,34,3200,8,4800);
  v('Off-Road Pickup','pickup',0x4a5a2a,7.4,110,17,26,2700,6,5600);
  v('Electric Pickup','pickup',0xb0b5bd,4.0,125,70,130,3000,1,16000,{ev:true});
  v('Sport Truck','pickup',0xd8782a,4.6,150,16,23,2600,8,6800);
  v('Farm Truck','pickup',0x3a6a3a,10.8,95,15,25,2400,4,4800);
  v('Classic Pickup','pickup',0x2a8a8a,12,90,12,22,1900,3,4500);
  v('Tow Truck','pickup',0xf2f2f2,12.5,85,10,30,4200,6,4800,{role:null});
  v('Police Pickup','pickup',0xf4f4f4,7.2,115,15,28,2900,6,5600,{cop:1,role:'cop'});
  v('Monster Truck','pickup',0x2fa047,6.0,80,5,40,5500,4,4400);
  v('Hydrogen Sedan','sedan',0x9ad0f0,6.6,125,95,60,1900,1,16000,{ev:true});
  // vans
  v('Delivery Van','van',0xf2f2f2,11,95,18,24,2800,6,5400);
  v('Cargo Van','van',0xb0b5bd,10.5,100,19,22,2500,6,5600);
  v('Passenger Van','van',0x8a9aaa,10,105,20,24,2700,6,5600);
  v('Electric Van','van',0x6fbf73,9.0,90,70,100,3000,1,16000,{ev:true});
  v('Camper Van','van',0xe8d8b0,13,85,15,24,3000,5,5200);
  v('Minibus','van',0xf2b400,13,90,16,26,3600,6,5200);
  v('Paramedic Van','van',0xf4f4f4,10,100,14,26,3300,6,5600,{role:'amb'});
  v('Prisoner Van','van',0x3a3d44,11,90,13,26,3800,6,5200,{cop:1,role:'cop'});
  v('Armored Truck','van',0x4a4f58,13,80,9,36,6500,6,4600);
  // buses
  v('Coach Bus','bus',0x2a5fd8,22,75,7,60,13000,6,3000);
  v('Mini Shuttle Bus','bus',0xf4f4f4,16,75,10,35,6500,6,4000,{role:'city',city:1});
  v('Electric City Bus','bus',0x27e0ff,18,62,40,300,12500,1,16000,{ev:true,role:'city',city:1});
  v('Charter School Bus','bus',0xf2b400,24,66,7,50,10800,6,3200,{role:'school'});
  // fire / rescue
  v('Ladder Truck','fire',0xd8302a,15,70,4,70,19000,6,3000,{role:'fire'});
  v('Rescue Pumper','fire',0xf2753a,13,78,5,60,15000,6,3200,{role:'fire'});
  // armour
  v('Light Tank','tank',0x6a7a4a,12,40,3,70,18000,1,1,{mode:'land',simple:1,vmax:21,accel:2.2,drag:.05,turn:1.4,life:500,tank:70});
  v('Desert Tank','tank',0xc8a868,17,34,2,90,52000,1,1,{mode:'land',simple:1,vmax:15,accel:1.6,drag:.05,turn:1.0,life:520,tank:90});
  // bikes
  v('Scooter','bike',0xf2753a,8,35,90,2,120,1,1,{mode:'land',simple:1,vmax:15,accel:26.8/9,drag:.03,turn:2.6,life:300,tank:2});
  v('Sport Bike','bike',0xd8302a,3.2,170,40,4,200,1,1,{mode:'land',simple:1,vmax:75,accel:26.8/3.2,drag:.015,turn:2.5,life:240,tank:4});
  v('Cruiser Bike','bike',0x1a1a1a,5,115,45,5,330,1,1,{mode:'land',simple:1,vmax:50,accel:26.8/5,drag:.018,turn:2.2,life:280,tank:5});
  v('Dirt Bike','bike',0x2fa047,4.5,80,50,2,100,1,1,{mode:'land',simple:1,vmax:36,accel:26.8/4.5,drag:.02,turn:2.8,life:260,tank:2});
  v('Electric Moped','bike',0x27e0ff,7,30,150,1,110,1,1,{mode:'land',simple:1,vmax:13,accel:26.8/7,drag:.03,turn:2.7,life:360,tank:1});
  v('Police Motorcycle','bike',0xf4f4f4,3.8,140,35,5,280,1,1,{mode:'land',simple:1,vmax:62,accel:26.8/3.8,drag:.016,turn:2.4,life:260,tank:5,cop:0});
  v('Touring Bike','bike',0x2a5fd8,4.6,120,38,6,380,1,1,{mode:'land',simple:1,vmax:54,accel:26.8/4.6,drag:.018,turn:2.2,life:300,tank:6});
  v('Superbike','bike',0xf2b400,2.8,185,32,4,190,1,1,{mode:'land',simple:1,vmax:82,accel:26.8/2.8,drag:.014,turn:2.5,life:220,tank:4});
  v('Mini Bike','bike',0x7a3fb0,10,30,80,1,60,1,1,{mode:'land',simple:1,vmax:13,accel:26.8/10,drag:.03,turn:2.9,life:300,tank:1});
  // on foot
  v('Jogger','foot',0x2fa047,0,15,0,0,75,1,1,{mode:'foot',simple:1,vmax:3.9,accel:12,turn:2.8,drag:2.2});
  v('Sprinter','foot',0xf2b400,0,25,0,0,70,1,1,{mode:'foot',simple:1,vmax:10,accel:20,turn:3.2,drag:2.8});
  // boats
  v('Speedboat','boat',0xd8302a,0,70,0,0,1200,1,1,{mode:'boat',simple:1,vmax:31,accel:9,turn:1.7,drag:.9});
  v('Fishing Boat','boat',0x2a5fd8,0,25,0,0,2000,1,1,{mode:'boat',simple:1,vmax:11,accel:4,turn:1.3,drag:.9});
  v('Pontoon Boat','boat',0xe8e8e8,0,15,0,0,2500,1,1,{mode:'boat',simple:1,vmax:7,accel:3,turn:1.2,drag:.9});
  v('Jet Ski','boat',0xf2753a,0,60,0,0,400,1,1,{mode:'boat',simple:1,vmax:27,accel:11,turn:2.4,drag:.9});
  v('Patrol Boat','boat',0x1a2a4a,0,55,0,0,3500,1,1,{mode:'boat',simple:1,vmax:24,accel:7,turn:1.5,drag:.9});
  v('Racing Boat','boat',0xf2b400,0,100,0,0,900,1,1,{mode:'boat',simple:1,vmax:44,accel:12,turn:1.9,drag:.9});
  v('Rescue Boat','boat',0xf2753a,0,40,0,0,2800,1,1,{mode:'boat',simple:1,vmax:18,accel:6,turn:1.6,drag:.9});
  // planes
  v('Biplane','plane',0xf2b400,0,100,0,0,700,1,1,{mode:'plane',simple:1,vmax:95});
  v('Sport Plane','plane',0xd8302a,0,110,0,0,800,1,1,{mode:'plane',simple:1,vmax:95});
  v('Cargo Plane','plane',0x8a8f98,0,95,0,0,1100,1,1,{mode:'plane',simple:1,vmax:95});
  v('Seaside Plane','plane',0x6fd0f0,0,100,0,0,900,1,1,{mode:'plane',simple:1,vmax:95});
}

const TESLA={name:'Autonomous Tesla',kind:'sedan',color:0xf2f2f2,zero60:4.8,top:135,mpg:110,tank:75,ev:true,mass:1900,gears:1,red:16000,ai:true};
const rpmAt=(sp,v,g)=>v/sp.wr*sp.T[g-1]*60/TAU;
const TCAP=1.25;                      // peak tyre grip in g on dry asphalt
function engineForce(sp,st,thr,v,dt){
  let g=st.gear;
  if(st.shift>0) st.shift-=dt;
  else if(sp.gears>1){                // automatic gearbox: shift up earlier on light throttle, kick down on heavy throttle
    const r=rpmAt(sp,v,g);
    if(g<sp.gears&&r>sp.red*(.55+.38*thr)){st.gear=++g;st.shift=sp.shT;st.shifted=1;}
    else if(g>1&&rpmAt(sp,v,g-1)<sp.red*.92&&(r<sp.red*.3||(thr>.85&&r<sp.red*.5))){st.gear=--g;st.shifted=1;}
  }
  let rpm=rpmAt(sp,v,g);
  if(!sp.ev) rpm=Math.max(rpm,g===1?sp.idle+thr*(sp.red*.42-sp.idle):sp.idle);
  st.rpm=rpm;
  if(st.shift>0||thr<=0) return 0;
  const x=rpm/sp.red;
  if(x>1.02) return 0;                // rev limiter
  const c=sp.ev?Math.min(1,.38/Math.max(x,.001)):clamp(1-1.9*(x-.58)*(x-.58),.35,1);
  return sp.tq*c*thr*sp.T[g-1]*sp.eff/sp.wr;
}
// build gear ratios from the top speed and fit the engine torque so the car really does 0-60 mph in its listed time
function tune(sp){
  if(sp.simple){sp.top=Math.round(sp.vmax/MPH); sp.red=1; sp.ev=sp.mode!=='land'; sp.gears=1; sp.T=[1]; sp.wr=1; sp.eff=1; sp.rr=0; sp.kd=0; sp.tq=0; sp.idle=0; sp.shT=0; sp.life=sp.life||1; if(sp.mode!=='land') sp.zero60=0; return;}
  sp.vmax=sp.top*MPH; sp.wr=.33; sp.eff=.9; sp.rr=.012; sp.idle=sp.ev?0:800; sp.shT=sp.ev?0:(sp.zero60<3.4?.1:.2);
  const Ttop=sp.red*.93*TAU/60*sp.wr/sp.vmax, T1=Ttop/.22; sp.T=[];
  for(let i=0;i<sp.gears;i++) sp.T.push(sp.gears===1?Ttop:T1*Math.pow(Ttop/T1,i/(sp.gears-1)));
  const sim=tq=>{
    sp.tq=tq;
    const x=.93, c=sp.ev?Math.min(1,.38/x):clamp(1-1.9*(x-.58)*(x-.58),.35,1);
    sp.kd=Math.max(.05,tq*c*Ttop*sp.eff/sp.wr-sp.rr*sp.mass*9.81)/(sp.vmax*sp.vmax);
    const st={gear:1,shift:0,rpm:0}; let v=0,t=0;
    while(v<60*MPH&&t<40){
      const F=Math.min(engineForce(sp,st,1,v,.01),TCAP*sp.mass*9.81);
      v+=(F-sp.kd*v*v-sp.rr*sp.mass*9.81)/sp.mass*.01; t+=.01;
    }
    return t;
  };
  let lo=20,hi=4000;
  for(let i=0;i<42;i++){const m=(lo+hi)/2; if(sim(m)>sp.zero60) lo=m; else hi=m;}
  sim(hi);
  sp.life=clamp(420*(sp.mpg/28)*Math.sqrt(sp.tank/15),150,900);   // seconds a tank lasts at full burn
}
for(const sp of [...VEH,TESLA]) tune(sp);
