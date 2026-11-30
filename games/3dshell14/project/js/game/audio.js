'use strict';
/* ===== AUDIO ===== */
let ac,master,engine,engineGain,skidGain,noise,muted=false,sirenOsc,sirenGain;
function initAudio(){
  if(ac){ac.resume();return;}
  ac=new AudioContext();
  master=ac.createGain(); master.gain.value=muted?0:.5; master.connect(ac.destination);
  engine=ac.createOscillator(); engine.type='sawtooth';
  const lp=ac.createBiquadFilter(); lp.type='lowpass'; lp.frequency.value=600;
  engineGain=ac.createGain(); engineGain.gain.value=0;
  engine.connect(lp).connect(engineGain).connect(master); engine.start();
  noise=ac.createBuffer(1,ac.sampleRate,ac.sampleRate);
  const d=noise.getChannelData(0);
  for(let i=0;i<d.length;i++) d[i]=Math.random()*2-1;
  const src=ac.createBufferSource(); src.buffer=noise; src.loop=true;
  const bp=ac.createBiquadFilter(); bp.type='bandpass'; bp.frequency.value=1500;
  skidGain=ac.createGain(); skidGain.gain.value=0;
  src.connect(bp).connect(skidGain).connect(master); src.start();
  sirenOsc=ac.createOscillator(); sirenOsc.type='square';
  const slp=ac.createBiquadFilter(); slp.type='lowpass'; slp.frequency.value=2200;
  sirenGain=ac.createGain(); sirenGain.gain.value=0; sirenOsc.connect(slp).connect(sirenGain).connect(master); sirenOsc.start();
}
function tone(f,dur=.15,type='square',vol=.2){
  if(!ac)return;
  const o=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime;
  o.type=type; o.frequency.value=f;
  g.gain.setValueAtTime(vol,t); g.gain.exponentialRampToValueAtTime(.001,t+dur);
  o.connect(g).connect(master); o.start(t); o.stop(t+dur);
}
function thud(v){
  if(!ac)return;
  const s=ac.createBufferSource(),g=ac.createGain(),f=ac.createBiquadFilter(),t=ac.currentTime;
  s.buffer=noise; f.type='lowpass'; f.frequency.value=350;
  g.gain.setValueAtTime(Math.min(1,v/30),t); g.gain.exponentialRampToValueAtTime(.001,t+.25);
  s.connect(f).connect(g).connect(master); s.start(t); s.stop(t+.25);
}
let lastHit=0;
function impact(c,v){
  if(c===player&&v>6&&performance.now()-lastHit>200){thud(v);lastHit=performance.now();}
}
