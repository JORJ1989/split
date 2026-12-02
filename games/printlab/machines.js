// Machine profiles for Print Studio. Bed / height are the machine's nominal build volume;
// Workshop 01's chassis is smaller than some of these, so the effective volume is clamped.
export const CHASSIS={x:300,y:200,z:200};
export const MACHINES=[
 {id:'ender3v3se',brand:'Creality',name:'Ender-3 V3 SE',bed:[220,220],maxZ:250,nozzle:.4,speed:100,maxSpeed:250,travelSpeed:150,accel:2500,retractSpeed:35,nozzleTemp:210,bedTemp:60,blurb:'Reliable bed-slinger, great all-rounder'},
 {id:'ender3v3ke',brand:'Creality',name:'Ender-3 V3 KE',bed:[220,220],maxZ:240,nozzle:.4,speed:150,maxSpeed:500,travelSpeed:300,accel:5000,retractSpeed:40,nozzleTemp:210,bedTemp:60,blurb:'Fast direct-drive, 500 mm/s capable'},
 {id:'k1',brand:'Creality',name:'K1',bed:[220,220],maxZ:250,nozzle:.4,speed:200,maxSpeed:600,travelSpeed:400,accel:20000,retractSpeed:40,nozzleTemp:215,bedTemp:60,blurb:'Enclosed CoreXY speed machine'},
 {id:'k1max',brand:'Creality',name:'K1 Max',bed:[300,300],maxZ:300,nozzle:.4,speed:200,maxSpeed:600,travelSpeed:400,accel:20000,retractSpeed:40,nozzleTemp:215,bedTemp:60,blurb:'Large-format enclosed CoreXY'},
 {id:'ender3v3plus',brand:'Creality',name:'Ender-3 V3 Plus',bed:[300,300],maxZ:330,nozzle:.4,speed:120,maxSpeed:300,travelSpeed:200,accel:3000,retractSpeed:35,nozzleTemp:210,bedTemp:60,blurb:'Big bed, big prints'},
 {id:'cr10se',brand:'Creality',name:'CR-10 SE',bed:[220,220],maxZ:265,nozzle:.4,speed:100,maxSpeed:300,travelSpeed:150,accel:2500,retractSpeed:35,nozzleTemp:210,bedTemp:60,blurb:'Tall build volume, sturdy frame'},
 {id:'ender5max',brand:'Creality',name:'Ender-5 Max',bed:[400,400],maxZ:400,nozzle:.4,speed:80,maxSpeed:200,travelSpeed:150,accel:2000,retractSpeed:30,nozzleTemp:210,bedTemp:60,blurb:'Huge 400 mm cube (clamped in this workshop)'},
 {id:'mk4s',brand:'Prusa',name:'MK4S',bed:[250,210],maxZ:220,nozzle:.4,speed:100,maxSpeed:300,travelSpeed:180,accel:4000,retractSpeed:40,nozzleTemp:215,bedTemp:60,blurb:'Tuned workhorse'},
 {id:'a1mini',brand:'Bambu Lab',name:'A1 mini',bed:[180,180],maxZ:180,nozzle:.4,speed:150,maxSpeed:500,travelSpeed:300,accel:10000,retractSpeed:40,nozzleTemp:220,bedTemp:55,blurb:'Compact and quick'},
 {id:'generic',brand:'Generic',name:'Generic 200×200',bed:[200,200],maxZ:200,nozzle:.4,speed:60,maxSpeed:150,travelSpeed:120,accel:1500,retractSpeed:30,nozzleTemp:205,bedTemp:60,blurb:'Safe defaults for any Marlin printer'}
];
export const findMachine=id=>MACHINES.find(m=>m.id===id)||MACHINES[0];
// Machine as it behaves inside Workshop 01
export function effectiveMachine(m){return{...m,bed:[Math.min(m.bed[0],CHASSIS.x),Math.min(m.bed[1],CHASSIS.y)],maxZ:Math.min(m.maxZ,CHASSIS.z),clamped:m.bed[0]>CHASSIS.x||m.bed[1]>CHASSIS.y||m.maxZ>CHASSIS.z}}
