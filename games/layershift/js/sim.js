/* Layer Shift — G-code program parser + machine interpreter (thermals, motion, extrusion physics, faults) + assessment */
(function(g){
'use strict';
const LS=g.LS,G=LS.geo,PI=Math.PI;
const rnd=(a,b)=>a+Math.random()*(b-a);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const f2=n=>(Math.round(n*100)/100).toFixed(2);

/* ---------- machine physical condition ---------- */
LS.factoryCond=function(mc){return{factory:true,trueEsteps:93,zErr:.07,tilt:[0,0,0,0],beltX:60,beltY:60,wheelX:48,wheelY:48,zAlign:52,yrailSquare:0,zSquare:0,loose:0,strip:0,nozzleTight:true,wire:{},pidTrue:{kp:22.2,ki:1.08,kd:114},zeroSet:false,commission:{}}};
LS.newBuildCond=function(){const r=rnd;return{factory:false,trueEsteps:+(93*(1+r(-.07,.09))).toFixed(2),zErr:+r(.22,.5).toFixed(3),tilt:[0,1,2,3].map(()=>+r(-.35,.35).toFixed(3)),beltX:60,beltY:60,wheelX:48,wheelY:48,zAlign:52,yrailSquare:+r(-.5,.5).toFixed(2),zSquare:+r(-.6,.6).toFixed(2),loose:0,strip:0,nozzleTight:false,wire:{},pidTrue:{kp:+r(18,26).toFixed(2),ki:+r(.9,1.6).toFixed(2),kd:+r(70,120).toFixed(2)},zeroSet:false,commission:{}}};

/* ---------- program parser: executed lines -> visual segments ---------- */
LS.parseProgram=function(text,mode){
 const lines=text.split('\n'),segs=[],lineSeg=new Int32Array(lines.length).fill(-1),layerStart=[];
 let x=0,y=0,z=0,e=0,abs=true,absE=false,layer=0,type='',on=false,maxZ=0;
 for(let li=0;li<lines.length;li++){
  let l=lines[li];const sc=l.indexOf(';');
  if(sc>=0){const c=l.slice(sc+1).trim();if(c.startsWith('LAYER:')){layer=+c.slice(6);layerStart[layer]=segs.length}else if(c.startsWith('TYPE:'))type=c.slice(5);l=l.slice(0,sc)}
  l=l.trim();if(!l)continue;const w=l.split(/\s+/),cmd=w[0].toUpperCase();
  if(cmd==='G0'||cmd==='G1'||cmd==='G2'||cmd==='G3'){
   let X=null,Y=null,Z=null,E=null;for(let k=1;k<w.length;k++){const c=w[k][0].toUpperCase(),v=parseFloat(w[k].slice(1));if(c==='X')X=v;else if(c==='Y')Y=v;else if(c==='Z')Z=v;else if(c==='E')E=v}
   const nx=X==null?x:abs?X:x+X,ny=Y==null?y:abs?Y:y+Y,nz=Z==null?z:abs?Z:z+Z;
   let dE=0;if(E!=null){dE=absE?E-e:E;e=absE?E:e+E}
   const moved=nx!==x||ny!==y;
   let cut=false;
   if(cmd!=='G0'&&moved){if(mode==='fdm')cut=dE>0.0001;else if(mode==='cnc')cut=on&&nz<=0.001;else if(mode==='cut')cut=on}
   if(cut){lineSeg[li]=segs.length;segs.push({x0:x,y0:y,z0:z,x1:nx,y1:ny,z1:nz,line:li,layer,type,e:dE})}
   x=nx;y=ny;z=nz;if(z>maxZ)maxZ=z;continue}
  if(cmd==='G90')abs=true;else if(cmd==='G91')abs=false;else if(cmd==='M82')absE=true;else if(cmd==='M83')absE=false;
  else if(cmd==='G92'){for(let k=1;k<w.length;k++){const c=w[k][0].toUpperCase(),v=parseFloat(w[k].slice(1));if(c==='E')e=v;else if(c==='X')x=v;else if(c==='Y')y=v;else if(c==='Z')z=v}}
  else if(cmd==='M3'||cmd==='M4')on=true;else if(cmd==='M5')on=false;
 }
 return{segs,lineSeg,lines,layerStart,layers:layer+1,maxZ}};

/* ---------- interpreter ---------- */
function Sim(mc,cond,opts){this.mc=mc;this.cond=cond||LS.factoryCond(mc);this.opts=opts||{};this.kind=(opts&&opts.kind)||'fdm';this.onEvent=null;this.reset();}
Sim.prototype.reset=function(){
 const mc=this.mc,c=this.cond;
 this.amb=22;this.pos={x:0,y:0,z:0,e:0};this.cur={x:0,y:0,z:0};this.abs=true;this.absE=false;this.feed=1500;
 this.hot=this.amb;this.hotTarget=0;this.bed=this.amb;this.bedTarget=0;this.fan=0;this.homed={x:false,y:false,z:false};this.motors=false;
 this.flow=100;this.speedPct=100;this.fw={esteps:c.factory?c.trueEsteps:93,pid:c.factory?Object.assign({},c.pidTrue):{kp:22.2,ki:1.08,kd:114},zoff:0};
 this.saved=this.saved||{esteps:this.fw.esteps,pid:Object.assign({},this.fw.pid),zoff:0};
 if(this.saved&&!this._firstReset){this._firstReset=true}else{this.fw.esteps=this.saved.esteps;this.fw.pid=Object.assign({},this.saved.pid);this.fw.zoff=this.saved.zoff}
 this.log=this.log||[];this.hist=this.hist||[];this.queue=[];this.prog=null;this.pi=0;this.op=null;this.halted=false;this.paused=false;
 this.spindle=false;this.rpm=0;this.layer=0;this.job=null;this.pid=this.pid||null;this.estepsDone=this.estepsDone||false;this.heatT0=0;this.heatStart=null;this.t=0;this.lcd='';this.busyLoad=false;
};
Sim.prototype.out=function(s){this.log.push(s);if(this.log.length>400)this.log.shift();if(this.onEvent)this.onEvent({t:'log',text:s})};
Sim.prototype.ev=function(o){if(this.onEvent)this.onEvent(o)};
Sim.prototype.pidErr=function(){const a=this.fw.pid,b=this.cond.pidTrue;return Math.max(Math.abs(a.kp-b.kp)/b.kp,Math.abs(a.ki-b.ki)/b.ki,Math.abs(a.kd-b.kd)/b.kd)};
Sim.prototype.tuned=function(){return this.pidErr()<.3};
Sim.prototype.gap0=function(x,y){const c=this.cond,vx=this.mc.vol[0],vy=this.mc.vol[1],u=clamp(x/vx,0,1),v=clamp(y/vy,0,1),t=c.tilt;
 const tilt=t[0]*(1-u)*(1-v)+t[1]*u*(1-v)+t[2]*(1-u)*v+t[3]*u*v;return c.zErr+tilt+this.fw.zoff};
Sim.prototype.load=function(text){this.prog=text.split('\n');this.pi=0;this.paused=false;this.job={total:this.prog.length,bad1:0,tot1:0,codes:{},hotMin:1e9,hotMax:0,fanSeen:0,segs:0,layer:0,failed:null,flowSum:0,startT:this.t,under:0,over:0,flip:0,failAt:null,stringy:0,tempDev:0}};
Sim.prototype.stop=function(){this.prog=null;this.pi=0;this.queue=[];this.op=null;this.hotTarget=0;this.bedTarget=0;this.fan=0;this.job=null};
Sim.prototype.pause=function(on){this.paused=on};
Sim.prototype.progress=function(){return this.prog?this.pi/this.prog.length:0};
Sim.prototype.send=function(cmd){cmd=cmd.trim();if(!cmd)return;this.hist.push(cmd.toUpperCase().split(';')[0].trim());if(this.hist.length>200)this.hist.shift();this.out('> '+cmd);this.queue.push(cmd)};
Sim.prototype.busy=function(){return !!this.op||this.queue.length>0||(this.prog&&this.pi<this.prog.length)};
/* ----- thermals ----- */
Sim.prototype.thermal=function(dt){
 const c=this.cond,w=c.wire||{};this.t+=dt;
 const err=this.pidErr(),amp=this.hotTarget>0?Math.min(5,(this.tuned()?.5:1.2+err*6)):0;
 if(this.hotTarget>0&&!w.heaterSwap){
  const e=this.hotTarget-this.hot,h0=this.hot;let rate=e>0?Math.min(2.6,e*.12+.15):Math.max(-1.2,e*.08);
  this.hot+=rate*dt+Math.sin(this.t*.9)*amp*.12*dt;
  if(this.hot>this.hotTarget+40&&this.hot>h0&&!this.halted){this.halt('Thermal runaway: hotend overheated')}
 }else this.hot+=(this.amb-this.hot)*(.012+this.fan/255*.008)*dt;
 if(this.bedTarget>0&&!w.bedSwap){const e=this.bedTarget-this.bed;const rate=e>0?Math.min(.38,e*.03+.06):Math.max(-.2,e*.02);this.bed+=rate*dt}else this.bed+=(this.amb-this.bed)*.004*dt;
 // heating failure watchdog
 if(this.hotTarget>this.hot+25&&!this.halted){this.heatT0+=dt;if(this.heatT0>45&&this.hot<this.heatStart+4){this.halt('Heating failed, system stopped! Heater_ID: E0 — check heater and thermistor wiring')}}else{this.heatT0=0;this.heatStart=this.hot}
 if(w.thermSwap&&this.hotTarget>0&&!this.halted&&this.t>1)this.halt('MINTEMP triggered, system stopped! Check thermistor wiring');
};
Sim.prototype.halt=function(msg){this.halted=true;this.hotTarget=0;this.bedTarget=0;this.op=null;this.out('Error:'+msg);this.ev({t:'error',msg});if(this.job&&!this.job.failed)this.job.failed={why:msg,layer:this.layer}};
/* ----- command execution ----- */
const num=(w,c)=>{for(let k=1;k<w.length;k++)if(w[k][0].toUpperCase()===c){const v=parseFloat(w[k].slice(1));return isNaN(v)?0:v}return null};
const has=(w,c)=>{for(let k=1;k<w.length;k++)if(w[k][0].toUpperCase()===c)return true;return false};
/* start executing one line; returns seconds consumed immediately, or sets this.op */
Sim.prototype.exec=function(line,fromProg){
 const raw=line;let l=line;const sc=l.indexOf(';');
 if(sc>=0){const c=l.slice(sc+1).trim();if(fromProg){if(c.startsWith('LAYER:')){this.layer=+c.slice(6);if(this.job)this.job.layer=this.layer;this.ev({t:'layer',n:this.layer});this.layerHook()}}l=l.slice(0,sc)}
 l=l.trim();if(!l)return;
 const w=l.split(/\s+/),cmd=w[0].toUpperCase(),mc=this.mc,isM=this.kind==='fdm';
 const ok=()=>{if(!fromProg)this.out('ok')};
 if(this.halted&&cmd!=='M999'&&cmd!=='M112'){if(!fromProg)this.out('Error:Printer halted. kill() called!');return}
 switch(cmd){
  case'G0':case'G1':case'G2':case'G3':return this.startMove(w,cmd==='G0',fromProg);
  case'G4':{let ms=num(w,'P');if(ms==null){const s=num(w,'S');ms=(s||0)*1000}this.op={type:'wait',rem:ms/1000};return}
  case'G20':ok();return;case'G21':ok();return;case'G17':case'G54':case'G55':ok();return;
  case'G28':case'$H':return this.startHome(w,fromProg);
  case'G90':this.abs=true;ok();return;case'G91':this.abs=false;ok();return;
  case'G92':{['X','Y','Z','E'].forEach(c=>{const v=num(w,c);if(v!=null)this.pos[c.toLowerCase()]=v});if(!isM&&(has(w,'X')||has(w,'Y')||has(w,'Z'))){this.cond.zeroSet=true}ok();return}
  case'M82':this.absE=true;ok();return;case'M83':this.absE=false;ok();return;
  case'M104':case'M109':{const s=num(w,'S');if(s!=null){this.hotTarget=Math.min(s,mc.tMax||300);if(s>(mc.tMax||300))this.out('echo:Hotend temp limited to '+(mc.tMax||300))}if(cmd==='M109'&&this.hotTarget>0){this.op={type:'hotwait',target:this.hotTarget};return}ok();return}
  case'M140':case'M190':{const s=num(w,'S');if(s!=null)this.bedTarget=Math.min(s,mc.bedMax||100);if(cmd==='M190'&&this.bedTarget>0){this.op={type:'bedwait',target:this.bedTarget};return}ok();return}
  case'M105':if(!fromProg)this.out('ok T:'+f2(this.cond.wire&&this.cond.wire.thermSwap?this.bed:this.hot)+' /'+f2(this.hotTarget)+' B:'+f2(this.bed)+' /'+f2(this.bedTarget)+' @:'+(this.hotTarget>0?127:0)+' B@:'+(this.bedTarget>0?127:0));return;
  case'M106':{const s=num(w,'S');this.fan=s==null?255:clamp(s,0,255);ok();return}
  case'M107':this.fan=0;ok();return;
  case'M84':case'M18':case'M17':if(cmd==='M17'){this.motors=true}else{this.motors=false;this.homed={x:false,y:false,z:false}}ok();return;
  case'M114':if(!fromProg)this.out('X:'+f2(this.pos.x)+' Y:'+f2(this.pos.y)+' Z:'+f2(this.pos.z)+' E:'+f2(this.pos.e)+' Count X:'+Math.round(this.pos.x*80)+' Y:'+Math.round(this.pos.y*80)+' Z:'+Math.round(this.pos.z*400)+'\nok');return;
  case'M115':if(!fromProg)this.out('FIRMWARE_NAME:Marlin 2.0.9.3 ('+mc.name+') SOURCE_CODE_URL:github.com/MarlinFirmware/Marlin PROTOCOL_VERSION:1.0 MACHINE_TYPE:'+mc.name+' EXTRUDER_COUNT:1 UUID:cede2a2f-41a2-4748-9b12-c55c62f367ff\nCap:SERIAL_XON_XOFF:0\nCap:EEPROM:1\nCap:AUTOREPORT_TEMP:1\nCap:PROGRESS:0\nCap:PRINT_JOB:1\nCap:AUTOLEVEL:0\nCap:Z_PROBE:0\nok');return;
  case'M119':if(!fromProg)this.out('Reporting endstop status\nx_min: '+(this.homed.x&&false?'TRIGGERED':'open')+'\ny_min: open\nz_min: open\nok');return;
  case'M92':{const e=num(w,'E');if(e!=null){this.fw.esteps=e;this.out('echo:E-steps/mm set to '+e)}ok();if(!fromProg&&e==null)this.out('echo:M92 X80.00 Y80.00 Z400.00 E'+f2(this.fw.esteps));return}
  case'M206':{const z=num(w,'Z');if(z!=null){this.fw.zoff=z;this.out('echo:Home offset Z '+f2(z))}ok();return}
  case'M220':{const s=num(w,'S');if(s!=null)this.speedPct=clamp(s,10,300);ok();return}
  case'M221':{const s=num(w,'S');if(s!=null)this.flow=clamp(s,50,150);ok();return}
  case'M301':{const p=num(w,'P'),i=num(w,'I'),d=num(w,'D');if(p!=null)this.fw.pid.kp=p;if(i!=null)this.fw.pid.ki=i;if(d!=null)this.fw.pid.kd=d;if(this.pid)this.pid.applied=this.tuned();ok();return}
  case'M500':this.saved={esteps:this.fw.esteps,pid:Object.assign({},this.fw.pid),zoff:this.fw.zoff};this.out('echo:Settings Stored (432 bytes; crc 54120)');if(Math.abs(this.fw.esteps/this.cond.trueEsteps-1)<.02)this.estepsDone=true;if(this.pid&&this.tuned())this.pid.applied=true;ok();return;
  case'M501':this.fw.esteps=this.saved.esteps;this.fw.pid=Object.assign({},this.saved.pid);this.fw.zoff=this.saved.zoff;this.out('echo:Settings Retrieved');ok();return;
  case'M502':this.fw.esteps=93;this.fw.pid={kp:22.2,ki:1.08,kd:114};this.fw.zoff=0;this.out('echo:Hardcoded Default Settings Loaded');ok();return;
  case'M503':if(!fromProg)this.out('echo:  M92 X80.00 Y80.00 Z400.00 E'+f2(this.fw.esteps)+'\necho:  M203 X500.00 Y500.00 Z10.00 E50.00\necho:  M201 X500 Y500 Z100 E5000\necho:  M204 P500.00 R500.00 T500.00\necho:  M206 X0.00 Y0.00 Z'+f2(this.fw.zoff)+'\necho:  M301 P'+f2(this.fw.pid.kp)+' I'+f2(this.fw.pid.ki)+' D'+f2(this.fw.pid.kd)+'\nok');return;
  case'M303':{if(!isM){return}const s=num(w,'S')||200,cyc=num(w,'C')||5;this.hotTarget=s;this.op={type:'pid',rem:cyc*22,total:cyc*22,target:s};this.out('PID Autotune start');return}
  case'M117':this.lcd=l.slice(5);ok();return;case'M300':ok();return;
  case'M0':case'M1':this.paused=true;this.ev({t:'pause',msg:l.slice(3)||'Paused by program'});ok();return;
  case'M999':this.halted=false;this.reset();this.out('echo:Printer restarted');ok();return;
  case'M112':this.halt('Emergency stop (M112)');return;
  case'M3':case'M4':{const s=num(w,'S');this.spindle=true;if(s!=null)this.rpm=s;ok();return}
  case'M5':this.spindle=false;ok();return;
  case'M6':case'T1':case'T0':this.op={type:'wait',rem:this.mc.atc?3:8};ok();return;
  case'M7':case'M8':case'M9':case'M10':case'M11':case'M30':case'M2':case'M107':ok();return;
  case'M6054':ok();return;
  case'G29':if(!fromProg)this.out('echo:Unknown command: "G29"');return;
  default:
   if(!fromProg)this.out('echo:Unknown command: "'+cmd+'"');
 }
};
Sim.prototype.layerHook=function(){
 const j=this.job;if(!j||this.kind!=='fdm')return;
 if(this.layer===1&&j.tot1>0){const frac=j.bad1/j.tot1;j.firstFrac=frac;if(frac>.35&&j.failAt==null){j.failAt=this.layer+Math.round(rnd(2,12))}}
 if(j.failAt!=null&&this.layer>=j.failAt&&!j.failed){j.failed={why:'The print lost adhesion and detached from the bed',layer:this.layer};this.out('echo:Print detached — spaghetti');this.ev({t:'fail',msg:j.failed.why})}
};
Sim.prototype.startHome=function(w,fromProg){
 const c=this.cond,wr=c.wire||{};
 if(wr.motorSwap||wr.endstopSwap){this.out('Error:Homing failed (check motor and endstop wiring)');this.halt('Homing failed (X/Y motors or endstops are swapped)');return}
 const ax=['X','Y','Z'].filter(a=>has(w,a));const axes=ax.length?ax:['X','Y','Z'];
 this.op={type:'home',rem:6+axes.length*2.5,axes};
};
Sim.prototype.startMove=function(w,rapid,fromProg){
 const mc=this.mc,isM=this.kind==='fdm';
 let X=num(w,'X'),Y=num(w,'Y'),Z=num(w,'Z'),E=num(w,'E'),F=num(w,'F');
 if(F!=null)this.feed=F;
 const p=this.pos,t={x:p.x,y:p.y,z:p.z,e:p.e};
 const needHome=(X!=null||Y!=null||Z!=null)&&(isM||this.kind==='layer')&&!(this.kind==='layer');
 if(needHome&&!(this.homed.x&&this.homed.y&&this.homed.z)&&isM){if(!fromProg)this.out('echo:Home X/Y/Z first');else this.out('echo:Home X/Y/Z first');return}
 if(X!=null)t.x=this.abs?X:p.x+X;if(Y!=null)t.y=this.abs?Y:p.y+Y;if(Z!=null)t.z=this.abs?Z:p.z+Z;
 let dE=0;if(E!=null){t.e=this.absE?E:p.e+E;dE=t.e-p.e}
 if(isM){t.x=clamp(t.x,0,mc.vol[0]);t.y=clamp(t.y,0,mc.vol[1]);t.z=clamp(t.z,0,mc.vol[2])}
 if(dE>0&&this.hot<170&&isM){this.out('echo:Error:Cold extrusion prevented');t.e=p.e;dE=0}
 const dx=t.x-p.x,dy=t.y-p.y,dz=t.z-p.z;let d=Math.hypot(dx,dy,dz);const xy=Math.hypot(dx,dy);
 let v=(this.feed/60)*this.speedPct/100;
 const vmax=Math.max(...(this.kind==='cnc'?[mc.feedMax/60]:[mc.vmax||200]),1);
 if(rapid&&this.kind==='cnc')v=Math.max(v,mc.feedMax/60);
 if(Math.abs(dz)>0&&isM&&xy<1e-6)v=Math.min(v,10);
 v=Math.min(v,vmax);
 if(d<1e-6)d=Math.abs(dE);
 const dur=d/Math.max(.05,v)+.002;
 this.op={type:'move',rem:dur,total:dur,from:{x:p.x,y:p.y,z:p.z},to:t,dE,xy,line:this.pi-1,rapid,ext:dE>0&&xy>1e-6};
};
Sim.prototype.finishMove=function(op){
 const p=this.pos,t=op.to;p.x=t.x;p.y=t.y;p.z=t.z;p.e=t.e;this.cur.x=p.x;this.cur.y=p.y;this.cur.z=p.z;
 const j=this.job;
 if(this.kind==='fdm'&&op.ext&&j){
  // physical effects of this extruded segment
  const c=this.cond,mat=this.opts.mat||{tn:200},ratio=this.fw.esteps/c.trueEsteps;
  let flow=ratio*this.flow/100;
  const dT=this.hot-(mat.tn||200);let thermal=1;if(dT<-12)thermal=Math.max(.45,1+(dT+12)/60);if(!c.nozzleTight)thermal*=.88;
  if(c.zAlign&&Math.abs(c.zAlign-52)>14&&Math.random()<.05)thermal*=.93;
  flow*=thermal;
  const first=t.z<=(this.opts.firstH||.2)*1.55;let q=0;
  if(first){
   const g=this.gap0((op.from.x+t.x)/2,(op.from.y+t.y)/2);
   if(g>.25)q=2;else if(g<-.04)q=3;else if(g>.14)q=1;
   j.tot1++;if(q===2||q===3||q===1&&g>.18)j.bad1++;
  }
  if(!q){if(flow<.88)q=4;else if(flow>1.12)q=5;else if(dT>28)q=6}
  if(j.failed)q=9;
  j.segs++;j.flowSum+=flow;j.codes[q]=(j.codes[q]||0)+1;
  if(this.hot<j.hotMin)j.hotMin=this.hot;if(this.hot>j.hotMax)j.hotMax=this.hot;
  if(t.z>.6&&this.fan>0)j.fanSeen++;
  if(flow<.88)j.under++;else if(flow>1.12)j.over++;
  this.ev({t:'seg',line:op.line,q,flow,hot:this.hot});
 }else if(this.kind==='cnc'&&op.dE===0&&this.spindle&&t.z<0&&!op.rapid&&op.xy>1e-6&&j){
  const tool=this.opts.tool||{fl:2,d:6},mat=this.opts.mat||{chip:.1},feed=this.feed;
  const chip=feed/(Math.max(1,this.rpm)*tool.fl),ideal=mat.chip*(tool.d/6)**.6;const ratio=chip/ideal;let q=0;
  if(!this.cond.zeroSet&&!j.warned){j.warned=true;this.out('WARNING: work zero never set — Z0 is wherever the spindle was!');j.zeroBad=true}
  if(ratio<.45)q=1;else if(ratio>2.6){q=3;if(!j.failed){j.failed={why:'The bit snapped (chip load '+f2(ratio)+'× the ideal)',layer:0};this.ev({t:'fail',msg:j.failed.why})}}else if(ratio>1.7)q=2;
  if(j.failed&&q!==3)q=9;
  j.segs++;j.codes[q]=(j.codes[q]||0)+1;this.ev({t:'seg',line:op.line,q,ratio});
 }else if(op.dE===0&&(this.kind==='cut')&&this.spindle&&j){j.segs++;this.ev({t:'seg',line:op.line,q:0})}
 else if(this.kind==='fdm'&&op.dE<0&&false){}
};
Sim.prototype.stepExec=function(budget){
 let used=0,guard=0;
 while(budget-used>1e-9&&guard++<20000){
  if(this.halted)return budget;
  if(this.op){
   const op=this.op,left=budget-used;
   if(op.type==='move'||op.type==='wait'||op.type==='home'){
    const take=Math.min(left,op.rem);op.rem-=take;used+=take;
    if(op.type==='move'){const f=1-Math.max(0,op.rem)/op.total;this.cur.x=op.from.x+(op.to.x-op.from.x)*f;this.cur.y=op.from.y+(op.to.y-op.from.y)*f;this.cur.z=op.from.z+(op.to.z-op.from.z)*f}
    if(op.rem<=1e-9){this.op=null;
     if(op.type==='move')this.finishMove(op);
     else if(op.type==='home'){op.axes.forEach(a=>{this.homed[a.toLowerCase()]=true;this.pos[a.toLowerCase()]=0;this.cur[a.toLowerCase()]=0});if(this.kind==='cnc'&&false)this.cond.zeroSet=true;this.motors=true;if(!this.prog||this.queue.length)this.out('ok')}
     else if(op.type==='wait'){}
    }
    if(!this.op&&this.queue.length===0&&op.type==='home')continue;
    continue}
   if(op.type==='hotwait'||op.type==='bedwait'){
    const cur=op.type==='hotwait'?this.hot:this.bed;
    if(Math.abs(cur-op.target)<=3||(op.type==='hotwait'&&this.hotTarget===0)||(op.type==='bedwait'&&this.bedTarget===0)){this.op=null;this.out('ok');continue}
    return budget} // blocked: consume all time (thermal is stepped by caller)
   if(op.type==='pid'){const take=Math.min(left,op.rem);op.rem-=take;used+=take;
    if(op.rem<=1e-9){this.op=null;const tr=this.cond.pidTrue,n=()=>1+rnd(-.04,.04);const kp=+(tr.kp*n()).toFixed(2),ki=+(tr.ki*n()).toFixed(2),kd=+(tr.kd*n()).toFixed(2);
     this.pid={done:true,kp,ki,kd,applied:false};this.hotTarget=0;
     this.out('PID Autotune finished! Put the last Kp, Ki and Kd constants from below into Configuration.h (or send M301)\n#define DEFAULT_Kp '+kp+'\n#define DEFAULT_Ki '+ki+'\n#define DEFAULT_Kd '+kd+'\nok')}
    continue}
  }
  // next command: manual queue has priority
  let line=null,fromProg=false;
  if(this.queue.length)line=this.queue.shift();
  else if(this.prog&&!this.paused&&this.pi<this.prog.length){line=this.prog[this.pi++];fromProg=true}
  else return used;
  this.exec(line,fromProg);
  if(this.prog&&this.pi>=this.prog.length&&!this.op&&!this.queue.length&&!this.progDone){this.progDone=true;this.ev({t:'done'})}
 }
 return used};
Sim.prototype.update=function(dt){
 if(dt<=0)return;let left=dt,guard=0;
 const a=this.prog&&this.pi===0;if(a)this.progDone=false;
 while(left>1e-9&&guard++<4000){
  const st=Math.min(left,.5);
  this.thermal(st);
  const used=this.stepExec(st);
  // when blocked on a wait, the full step passes (thermal drives it)
  left-=st;
 }
};
Sim.prototype.isDone=function(){return !!this.prog&&this.pi>=this.prog.length&&!this.op&&!this.queue.length};
LS.Sim=Sim;

/* ---------- assessment of a finished print ---------- */
LS.assessFDM=function(sim,model,cfg,mat){
 const c=sim.cond,j=sim.job||{},list=[],R=(sev,id,what,cause,fix)=>list.push({sev,id,what,cause,fix});
 let score=100;const segs=Math.max(1,j.segs||1);const codes=j.codes||{};
 const frac=k=>(codes[k]||0)/segs;
 const f1=j.firstFrac!=null?j.firstFrac:(j.tot1?j.bad1/j.tot1:0);
 if(j.failed){score=Math.min(score,30);R(3,'fail','The print failed: '+j.failed.why,'Usually poor first-layer adhesion (leveling / Z-offset), a wiring or heater fault, or a clog.','Re-level the bed, tune the Z offset (M206 Z), check temperatures and try again.')}
 // first layer
 const gHi=frac(2),gLo=frac(3),gMid=frac(1);
 if(f1>.2||gHi>.02||gLo>.02||gMid>.05){
  const low=(codes[3]||0)>(codes[2]||0)+(codes[1]||0);
  score-=Math.min(35,f1*60+gHi*60+gLo*40+gMid*20);
  R(low?2:3,'first',low?'The first layer is over-squished (ridged, translucent lines).':'The first layer is weak: lines are round and not fused to each other or the bed.',low?'The nozzle is too close to the bed at part of the plate.':'The nozzle is too high above the bed at part of the plate (uneven leveling or Z offset too large).','Re-level the bed with the paper test; lower the nozzle by about 0.05 mm with M206 Z-0.05 if the whole layer is high.')}
 if(frac(4)>.1||j.under>segs*.12){score-=Math.min(25,frac(4)*70);R(2,'under','Under-extrusion: gaps between lines and thin walls.',(c.nozzleTight?'':'The nozzle was not hot-tightened (leak). ')+'E-steps are off (firmware '+f2(sim.fw.esteps)+' vs real '+f2(c.trueEsteps)+') or the temperature is too low.','Calibrate E-steps (extrude 100 mm and measure), check nozzle temperature and flow.')}
 if(frac(5)>.1||j.over>segs*.12){score-=Math.min(22,frac(5)*60);R(2,'over','Over-extrusion: blobs, rough surface and bulging corners.','E-steps are too high compared with the real extruder, or flow is above 100%.','Calibrate E-steps (M92 E…) and set M221 S100.')}
 if(frac(6)>.2||(j.hotMax-(mat&&mat.tn||200))>18){score-=8;R(1,'hot','Stringing and glossy surface from a hot nozzle.','Printing well above the material\'s ideal temperature.','Lower the nozzle temperature by 5–10 °C.')}
 if(!sim.tuned()){score-=6;R(1,'pid','Temperature oscillates during the print (PID not tuned).','Factory PID values do not match this hotend.','Run M303 E0 S200 C8 and apply with M301 + M500.')}
 // belts & frame
 const bd=Math.abs(c.beltX-60)+Math.abs(c.beltY-60);
 let ring=bd/30+c.loose*.18+Math.abs(c.wheelX-48)/40+Math.abs(c.wheelY-48)/40+Math.abs(c.zAlign-52)/60;
 if(c.factory)ring=0;
 if(ring>.5){score-=Math.min(20,ring*10);R(ring>1?2:1,'ring','Ringing/ghosting echoes beside sharp corners and visible layer inconsistency.','Belts out of tension ('+Math.round(c.beltX)+'/'+Math.round(c.beltY)+'), loose or over-tight wheels, or loose screws.','Re-tension belts to ~60, set wheel preload ~48%, tighten loose screws.')}
 const sq=Math.abs(c.yrailSquare||0)+Math.abs(c.zSquare||0);
 if(sq>.5&&!c.factory){score-=Math.min(12,sq*8);R(1,'square','The part is slightly skewed (frame not square).','The Y rail or Z column was not squared during assembly.','Re-square the frame (loosen, square, tighten).')}
 if(!(j.fanSeen>segs*.1)&&mat&&mat.tn&&mat.tn<=230&&(cfg.fan||0)>0){score-=8;R(1,'fan','Poor overhangs and soft corners: the part-cooling fan did not run.','Fan wired to the wrong port or disabled.','Check the part-cooling fan wiring.')}
 // measurements
 const flowErr=j.segs?(j.flowSum/j.segs-1):0;
 const sc=1+(c.beltX-60)/60*.01;const sy=1+(c.beltY-60)/60*.01;
 const dims={x:+(20*sc*(1+flowErr*.012)).toFixed(2),y:+(20*sy*(1+flowErr*.012)).toFixed(2),z:+(20+(c.zAlign-52)/52*.05+(j.failed?0:0)).toFixed(2)};
 // skew accuracy bonus
 score=Math.max(0,Math.min(100,score));
 return{score:Math.round(score),list,dims,firstFrac:f1,failed:!!j.failed}};

/* ---------- generic (non-FDM) process assessment ---------- */
LS.assessProcess=function(mc,mat,cfg,model,cond){
 const eng=mc.eng,list=[],R=(sev,what,cause,fix)=>list.push({sev,what,cause,fix});let score=96;const pen=(v,max)=>{score-=Math.min(max,v)};
 const kind=eng==='powder'?(mc.flags.includes('mjf')?'mjf':mc.sub==='metal'?'lpbf':'sls'):eng;
 const cm=cond&&cond.commission||{};
 if(kind==='resin'){const r=cfg.expo/mat.expo;
  if(r<.8){pen((.8-r)*80,40);R(3,'Under-cured layers: soft, delaminating or failed to stick.','Exposure is '+Math.round(r*100)+'% of the resin\'s recommended time.','Raise the exposure towards '+mat.expo+' s.')}
  else if(r>1.35){pen((r-1.35)*40,25);R(2,'Over-cured: bloated details, fused holes.','Exposure is '+Math.round(r*100)+'% of recommended.','Lower exposure.')}
  const a=model.dims?model.dims[0]*model.dims[1]:900;if(cfg.liftSpd>150&&a>1500){pen(15,20);R(2,'Peel forces tore thin supports / layers.','Fast lift speed with a large cross-section.','Lower lift speed or add supports/tilt.')}
  if(cfg.bexpo<mat.expo*5){pen(25,25);R(3,'The part detached from the build plate.','Bottom-layer exposure too short for adhesion.','Raise bottom exposure to ~8–12× normal.')}
  if(!cm.levelOk){pen(25,25);R(3,'The first layers did not bond to the plate (plate not leveled).','Paper-method leveling skipped.','Level the plate.')}}
 else if(kind==='sls'){const E=cfg.laser/(cfg.scan*cfg.hatch),Et=.0055*(mat.tfuse>200?2:1);const r=E/Et;
  if(r<.7){pen(25,35);R(3,'Weakly sintered, porous part.','Energy density is low.','Raise laser power or slow the scan.')}else if(r>1.5){pen(18,25);R(2,'Overheated: growth and rough surface.','Energy density is high.','Lower laser power.')}
  const dT=Math.abs(cfg.bedT-mat.tfuse);if(dT>4){pen(dT*3,30);R(dT>8?3:2,cfg.bedT<mat.tfuse?'Parts curled and cracked (bed too cold).':'Powder caked around the part (bed too hot).','Part-bed temperature should sit within ~3 °C below the material melt point ('+mat.tfuse+' °C).','Set bed temperature near '+mat.tfuse+' °C.')}}
 else if(kind==='lpbf'){const ved=cfg.laser/(cfg.scan*cfg.hatch*cfg.layer/1000),tgt=mat.laser/(mat.scan*.11*mat.layer/1000);const r=ved/tgt;
  if(r<.75){pen(30,35);R(3,'Lack of fusion: porosity and weak parts.','Volumetric energy density is only '+Math.round(r*100)+'% of the qualified value.','Raise laser power or lower scan speed.')}else if(r>1.35){pen(20,25);R(2,'Keyhole porosity and spatter.','Energy density is '+Math.round(r*100)+'% of qualified.','Lower power or speed up scanning.')}
  if(cfg.o2>1000&&/Ti|Al|Sc|Nb|Cu/.test(mat.name)){pen(30,35);R(3,'Oxidised, brittle metal.','O₂ limit was '+cfg.o2+' ppm — too high for this alloy.','Purge below ~1000 ppm (lower for Ti).')}
  if(!cm.supports){pen(12,12);R(2,'Overhangs drooped and the part warped off the plate.','Insufficient supports / stress relief.','Add supports and stress-relieve before cutting off the plate.')}}
 else if(kind==='mjf'){const a=Math.abs(cfg.agent-100)+Math.abs(cfg.lamp-100);if(a>15){pen(a*.6,25);R(2,'Dimensional drift and rough parts.','Agent/lamp settings deviate from the qualified profile.','Return to 100%.')}}
 else if(kind==='binder'){const d=Math.abs(cfg.sat-80);if(d>15){pen(d*.8,30);R(2,cfg.sat<80?'Weak green part, delaminated layers.':'Bleeding and dimensional growth.','Binder saturation '+cfg.sat+'% vs ~80% ideal.','Adjust saturation.')}
  if(cfg.cure<4){pen(10,10);R(1,'Layers cracked from poor drying.','Layer dry time too short.','Increase dry time.')}if(mat.sub==='metal'){R(1,'Green parts shrink ~15–20% during sintering. Scale the model accordingly.','','Apply the sinter-shrink scale factor.')}}
 else if(kind==='jet'){if(cfg.mode===3){pen(10,10);R(1,'Visible layer lines at fast mode.','Mode 3 trades quality for speed.','Use mode 1 for show parts.')}}
 return{score:Math.max(0,Math.round(score)),list}};
})(typeof window!=='undefined'?window:global);
