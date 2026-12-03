/** Procedural audio: ambience layers, footsteps, UI and voice blips, a soft pad score. Web Audio only, no files. */
const CHORDS=[[110,164.8,220,261.6],[87.3,130.8,174.6,261.6],[98,146.8,196,246.9],[130.8,164.8,196,293.7]];

export class Sound{
  constructor(){this.ctx=null;this.vol=.7;this.chordT=0;this.chord=0;this.birdT=4;}
  /** Must be called from a user gesture. */
  start(){
    if(this.ctx){if(this.ctx.state==='suspended')this.ctx.resume().catch(()=>{});return;}
    const C=window.AudioContext||window.webkitAudioContext;if(!C)return;
    try{
      const c=this.ctx=new C();this.master=c.createGain();this.master.gain.value=this.vol;this.master.connect(c.destination);
      const len=c.sampleRate*2,buf=c.createBuffer(1,len,c.sampleRate),d=buf.getChannelData(0);for(let i=0;i<len;i++)d[i]=Math.random()*2-1;this.noise=buf;
      const layer=(type,freq,q)=>{const s=c.createBufferSource();s.buffer=buf;s.loop=true;const f=c.createBiquadFilter();f.type=type;f.frequency.value=freq;f.Q.value=q;const g=c.createGain();g.gain.value=0;s.connect(f);f.connect(g);g.connect(this.master);s.start();return g;};
      this.traffic=layer('lowpass',170,.4);this.rain=layer('bandpass',3200,.4);this.wind=layer('bandpass',420,1.2);
      this.pad=c.createGain();this.pad.gain.value=0;const lp=c.createBiquadFilter();lp.type='lowpass';lp.frequency.value=700;this.pad.connect(lp);lp.connect(this.master);
      this.osc=CHORDS[0].map((f,i)=>{const o=c.createOscillator();o.type=i%2?'triangle':'sine';o.frequency.value=f;o.detune.value=(i-1.5)*5;o.connect(this.pad);o.start();return o;});
    }catch(e){this.ctx=null;}
  }
  setVolume(v){this.vol=v;if(this.master)this.master.gain.value=v;}
  /** o: {traffic,rain,wind,music,dawn} each 0..1 */
  update(dt,o){
    const c=this.ctx;if(!c||c.state!=='running')return;const t=c.currentTime;
    this.traffic.gain.setTargetAtTime(o.traffic*.5,t,.8);this.rain.gain.setTargetAtTime(o.rain*.35,t,1.2);
    this.wind.gain.setTargetAtTime(o.wind*(.16+.08*Math.sin(t*.7)),t,.6);this.pad.gain.setTargetAtTime(o.music*.05,t,3);
    this.chordT-=dt;if(this.chordT<=0){this.chordT=11;this.chord=(this.chord+1)%CHORDS.length;CHORDS[this.chord].forEach((f,i)=>this.osc[i].frequency.setTargetAtTime(f,t,2.5));}
    if(o.dawn){this.birdT-=dt;if(this.birdT<=0){this.birdT=1+Math.random()*4;this.tone(2400+Math.random()*1400,.09,.03,'sine',600);}}
  }
  tone(freq,dur=.1,vol=.08,type='sine',slide=0){
    const c=this.ctx;if(!c||c.state!=='running')return;const t=c.currentTime,o=c.createOscillator(),g=c.createGain();
    o.type=type;o.frequency.setValueAtTime(freq,t);if(slide)o.frequency.linearRampToValueAtTime(freq+slide,t+dur);
    g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.0001,t+dur);o.connect(g);g.connect(this.master);o.start(t);o.stop(t+dur+.02);
  }
  burst(freq,dur,vol){
    const c=this.ctx;if(!c||c.state!=='running')return;const t=c.currentTime,s=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain();
    s.buffer=this.noise;f.type='lowpass';f.frequency.value=freq;g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.0001,t+dur);
    s.connect(f);f.connect(g);g.connect(this.master);s.start(t,Math.random());s.stop(t+dur+.02);
  }
  step(wet){this.burst(wet?1800:700+Math.random()*300,.07,wet?.09:.06);}
  rustle(){this.burst(2600,.25,.07);}
  blip(){this.tone(520,.06,.05,'triangle');}
  coin(){this.tone(1200,.08,.05);setTimeout(()=>this.tone(1600,.1,.05),70);}
  voice(npc){let h=0;for(let i=0;i<npc.length;i++)h=(h*31+npc.charCodeAt(i))%97;const f=150+h*2;this.tone(f,.08,.06,'triangle',20);setTimeout(()=>this.tone(f*1.12,.07,.05,'triangle',-15),90);}
}
