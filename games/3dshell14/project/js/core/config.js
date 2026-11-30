'use strict';
/* ===== TUNING ===== */
const MAX_SPEED=55, BOOST_SPEED=76, ACCEL=30, BRAKE=48, TURN=2.3, GRAVITY=25, CAR_R=1.8;
const SURF={asphalt:{grip:8,max:1},dirt:{grip:5,max:.9},sand:{grip:4,max:.72},grass:{grip:5,max:.75},pave:{grip:7,max:.85}};
const K=2.25;                  // world scale: 1 was the old 2 km map, 2.25 is about 5x the area
const GP=45*K;                 // downtown street pitch
const LAND=1000*K;             // half size of the land
const EDGE=950*K;              // soft world edge
const WATER_Z=850*K;           // where the sea starts on the west side
const WIDTH={ring:24,road:16,street:12,dirt:15,track:26};
const SEG_Y={track:.056,dirt:.040,street:.043,road:.046,ring:.049};
const ROAD_COL={track:0x2f3137,ring:0x34363c,road:0x484b52,street:0x50535a,dirt:0x9a7048};
const TAU=Math.PI*2;
const $=id=>document.getElementById(id);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
let seed=7;
const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
const lcg=s=>()=>(s=(s*16807)%2147483647)/2147483647;
const rr=(a,b)=>a+rnd()*(b-a);
const pick=a=>a[Math.floor(rnd()*a.length)];
const quadOf=(x,z)=>(x>=0?1:0)+(z>=0?2:0);   // 0 downtown, 1 countryside, 2 coast, 3 desert
