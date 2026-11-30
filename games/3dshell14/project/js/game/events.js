'use strict';
/* ===== EVENTS (pickup stops) ===== */
const EVENTS=[
 {name:'Downtown',color:0xff3377,at:[-540,-540]},
 {name:'Ring Road',color:0x33ddff,at:[0,750]},
 {name:'Countryside',color:0x66ff44,at:[0,-405]},
 {name:'Dune Stop',color:0xff8800,at:[375,0]},
 {name:'Coastline',color:0xbb66ff,at:[0,375]},
 {name:'Midtown Marina',color:0xffd23f,wat:[-GP*8,250+96*7]},
 {name:'Boardwalk',color:0x3fffd0,wat:[-GP*3,250+96*11]}
];
for(const e of EVENTS) e.start=nodes[e.wat?node(e.wat[0],e.wat[1]):node(e.at[0]*K,e.at[1]*K)];
