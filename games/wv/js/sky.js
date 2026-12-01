// Sky, sun and moon from the real clock and the player's latitude, stars, clouds, weather, fog and night lighting.
import * as THREE from './three.module.min.js';
import { ENV, LIT_MATS, MAT } from './world.js';

const C = h => new THREE.Color(h);
const SKY = { dayTop: C(0x4f86c9), dayHor: C(0xbfd0da), setHor: C(0xf0a46a), setTop: C(0x4a5f9a), nightTop: C(0x050912), nightHor: C(0x141c2a), greyTop: C(0x7f8a94), greyHor: C(0xaab2b8) };
const WEATHER = ['clear', 'fair', 'cloudy', 'overcast', 'rain', 'storm', 'fog', 'snow'];
const WLABEL = { clear: 'Clear', fair: 'Fair', cloudy: 'Partly cloudy', overcast: 'Overcast', rain: 'Rain', storm: 'Thunderstorm', fog: 'Fog', snow: 'Snow' };
const sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

export class Sky {
  constructor(scene, renderer) {
    this.scene = scene; this.renderer = renderer;
    this.hemi = new THREE.HemisphereLight(0xcfe2ff, 0x5b4a33, 1.1); scene.add(this.hemi);
    this.sun = new THREE.DirectionalLight(0xffe2b8, 2.3); this.sun.castShadow = true; this.sun.shadow.mapSize.set(2048, 2048);
    Object.assign(this.sun.shadow.camera, { left: -150, right: 150, top: 150, bottom: -150, near: 10, far: 1200 });
    this.sun.shadow.bias = -0.0005; this.sun.shadow.normalBias = 0.6; scene.add(this.sun, this.sun.target);
    this.moon = new THREE.DirectionalLight(0x8aa0d0, 0); scene.add(this.moon, this.moon.target);
    this.sunDir = new THREE.Vector3(0, 1, 0); this.moonDir = new THREE.Vector3(0, 1, 0);
    this.fogC = new THREE.Color(0xb9c3c9); scene.fog = new THREE.Fog(this.fogC, 1500, 24000); scene.background = this.fogC;
    // dome: gradient, sun disc and glow, moon, stars
    this.U = { top: { value: new THREE.Color() }, hor: { value: this.fogC }, sun: { value: this.sunDir }, moon: { value: this.moonDir }, night: { value: 0 }, sunCol: { value: new THREE.Color(1, 0.8, 0.5) }, cloud: { value: 0 }, uTime: ENV.time, bow: { value: 0 }, halo: { value: 0 }, phase: { value: 0.5 }, dusk: { value: 0 } };
    this.dome = new THREE.Mesh(new THREE.SphereGeometry(50000, 32, 16), new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false, uniforms: this.U,
      vertexShader: 'varying vec3 v;void main(){v=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `uniform vec3 top,hor,sun,moon,sunCol;uniform float night,cloud,uTime,bow,halo,phase,dusk;varying vec3 v;
        float h3(vec3 p){p=fract(p*0.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
        float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
        void main(){float h=clamp(v.y*1.6,0.,1.);vec3 c=mix(hor,top,pow(h,.6));
          float s=max(dot(v,sun),0.);c+=sunCol*(pow(s,900.)*4.+pow(s,10.)*.28)*(1.-cloud*.8);
          c+=sunCol*pow(s,3.)*.18*(1.-h)*(1.-night);
          float anti=max(dot(v,-normalize(vec3(sun.x,0.,sun.z))),0.);c+=vec3(.55,.3,.45)*dusk*smoothstep(.0,.08,v.y)*(1.-smoothstep(.08,.3,v.y))*pow(anti,2.)*.35;
          float ang=acos(clamp(dot(v,-sun),-1.,1.));float b=(ang-.705)/.035;if(abs(b)<1.&&v.y>0.){vec3 rb=clamp(vec3(abs(b*3.-1.5)-.5,1.5-abs(b*3.),1.5-abs(b*3.+1.5)),0.,1.);c+=rb*bow*.22*(1.-abs(b));}
          float ha=abs(acos(clamp(dot(v,sun),-1.,1.))-.384);c+=vec3(1.,.97,.92)*halo*.12*smoothstep(.025,0.,ha);
          float m=max(dot(v,moon),0.);vec3 off=v-moon*dot(v,moon);vec3 sp=sun-moon*dot(sun,moon);float lit=smoothstep(-.06,.06,dot(normalize(off+1e-5),normalize(sp+1e-5))-cos(phase*6.2832));
          c+=vec3(.85,.88,.95)*smoothstep(.99965,.9998,m)*night*(1.-cloud)*(.08+.92*lit);c+=vec3(.2,.25,.35)*pow(m,40.)*night*.4*(.3+.7*(1.-abs(phase*2.-1.)));
          vec3 q=floor(v*420.);float st=h3(q);c+=vec3(1.)*step(.9975,st)*night*(1.-cloud)*smoothstep(0.,.15,v.y)*(.5+.5*h3(q+3.))*(.65+.35*sin(uTime*(2.+h3(q+7.)*5.)+h3(q)*40.));
          vec3 gp=normalize(vec3(.35,.55,.76));float mw=exp(-pow(dot(v,gp)/.13,2.))*(.4+.6*n3(v*9.))*(.6+.4*n3(v*31.));c+=vec3(.55,.55,.68)*mw*.16*night*night*(1.-cloud)*smoothstep(0.,.2,v.y);
          gl_FragColor=vec4(c,1.);}`,
    }));
    this.dome.renderOrder = -2; scene.add(this.dome);
    // cloud deck: drifting noise, lit by the sun, darker under storms
    this.CU = { uTime: ENV.time, cov: { value: 0.5 }, dark: { value: 0 }, sunCol: this.U.sunCol, night: this.U.night, sunDir: { value: this.sunDir } };
    this.clouds = new THREE.Mesh(new THREE.PlaneGeometry(60000, 60000).rotateX(Math.PI / 2), new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide, uniforms: this.CU,
      vertexShader: 'varying vec3 wp;void main(){vec4 w=modelMatrix*vec4(position,1.);wp=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
      fragmentShader: `uniform float uTime,cov,dark,night;uniform vec3 sunCol,sunDir;varying vec3 wp;
        float hs(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
        float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),f.x),f.y);}
        float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*n2(p);p*=2.03;a*=.5;}return s;}
        void main(){vec2 p=wp.xz/2600.+vec2(uTime*.004,uTime*.0015);float n=fbm(p);float a=smoothstep(1.-cov,1.-cov+.28,n);
          float d=length(wp.xz-cameraPosition.xz);a*=1.-smoothstep(14000.,29000.,d);
          vec3 base=mix(vec3(1.),vec3(.42,.45,.5),dark);base=mix(base,base*sunCol*1.4,clamp(1.-sunDir.y*3.,0.,1.)*.6);base*=mix(1.,.12,night);
          gl_FragColor=vec4(base*(.75+.25*n),a*.92);}`,
    }));
    this.clouds.renderOrder = -1; scene.add(this.clouds);
    // precipitation
    const N = 2600; this.rainPos = new Float32Array(N * 6); this.rnd = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) { this.rnd[i * 3] = (Math.random() - 0.5) * 160; this.rnd[i * 3 + 1] = Math.random() * 80; this.rnd[i * 3 + 2] = (Math.random() - 0.5) * 160; }
    const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.BufferAttribute(this.rainPos, 3));
    this.rain = new THREE.LineSegments(rg, new THREE.LineBasicMaterial({ color: 0xaab8c8, transparent: true, opacity: 0.5, fog: false })); this.rain.frustumCulled = false; this.rain.visible = false; scene.add(this.rain);
    this.snowPos = new Float32Array(N * 3); const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(this.snowPos, 3));
    this.snow = new THREE.Points(sg, new THREE.PointsMaterial({ color: 0xffffff, size: 0.35, transparent: true, opacity: 0.9, fog: false })); this.snow.frustumCulled = false; this.snow.visible = false; scene.add(this.snow);
    this.fallT = 0;
    // shooting stars and lightning bolts
    this.meteor = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]), new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, fog: false })); this.meteor.frustumCulled = false; scene.add(this.meteor); this.metT = 0;
    this.bolt = new THREE.Line(new THREE.BufferGeometry().setFromPoints(Array.from({ length: 14 }, () => new THREE.Vector3())), new THREE.LineBasicMaterial({ color: 0xe8eaff, transparent: true, opacity: 0, fog: false })); this.bolt.frustumCulled = false; scene.add(this.bolt);
    // glare around the sun
    { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,250,235,1)'); g.addColorStop(0.15, 'rgba(255,235,200,.55)'); g.addColorStop(0.5, 'rgba(255,220,180,.12)'); g.addColorStop(1, 'rgba(255,220,180,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128);
      this.glare = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, depthTest: true, blending: THREE.AdditiveBlending, fog: false })); this.glare.scale.setScalar(9000); this.glare.renderOrder = -1; scene.add(this.glare); }
    // a sheet of valley fog that you can look down on from the ridges
    this.FU = { uTime: ENV.time, op: { value: 0 }, col: { value: new THREE.Color() } };
    this.vfog = new THREE.Mesh(new THREE.PlaneGeometry(14000, 14000).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: this.FU,
      vertexShader: 'varying vec3 wp;void main(){vec4 w=modelMatrix*vec4(position,1.);wp=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
      fragmentShader: `uniform float uTime,op;uniform vec3 col;varying vec3 wp;float hs(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),f.x),f.y);}
        void main(){vec2 p=wp.xz/420.+uTime*.004;float n=n2(p)*.6+n2(p*2.3)*.3+n2(p*5.1)*.1;float d=length(wp.xz-cameraPosition.xz);gl_FragColor=vec4(col,op*smoothstep(.25,.6,n)*(1.-smoothstep(4000.,7000.,d)));}` }));
    this.vfog.visible = false; scene.add(this.vfog);
    ENV.snowCover = ENV.snowCover || { value: 0 }; ENV.frost = ENV.frost || { value: 0 }; ENV.cloudCov = ENV.cloudCov || { value: 0.4 };
    { const mo = ENV.month; ENV.snowCover.value = (mo === 0 || mo === 1) ? 0.35 : mo === 11 ? 0.15 : 0; }
    this.gust = 0;
    // weather: chosen by season, changes every few minutes
    const m = ENV.month; this.weather = this.pickWeather(m); this.wT = 240 + Math.random() * 300; this.wet = 0; this.flash = 0; this.mix = { cov: 0.4, dark: 0, fog: 0 };
    // clock: real local time; T toggles a time-lapse, [ ] shift by an hour
    const d = new Date(); ENV.hour = d.getHours() + d.getMinutes() / 60; ENV.day = d.getDate(); ENV.weekday = d.getDay(); this.rate = 1; this.doy = Math.floor((d - new Date(d.getFullYear(), 0, 0)) / 864e5);
    this.headUser = null;
  }
  pickWeather(m) {
    const r = Math.random(), winter = m === 11 || m <= 2, RG = ENV.region || {}, hr = ENV.hour ?? 12;
    if (winter && RG.erie && r < 0.35) return 'snow'; // lake-effect snow off Lake Erie
    if (RG.mtn && r < 0.12) return winter ? 'snow' : 'fog'; // upslope fog and snow on the high ridges
    if (m >= 5 && m <= 7 && hr > 13 && hr < 19 && r < 0.22) return 'storm'; // afternoon thunderstorms
    if (RG.bay && !winter && r < 0.1) return 'fog'; // sea fog on the bay
    if (winter) return r < 0.25 ? 'clear' : r < 0.45 ? 'cloudy' : r < 0.7 ? 'overcast' : r < 0.88 ? 'snow' : 'fog';
    if (m >= 5 && m <= 7) return r < 0.4 ? 'clear' : r < 0.65 ? 'fair' : r < 0.78 ? 'cloudy' : r < 0.9 ? 'storm' : 'rain';
    return r < 0.3 ? 'clear' : r < 0.5 ? 'fair' : r < 0.68 ? 'cloudy' : r < 0.8 ? 'overcast' : r < 0.93 ? 'rain' : 'fog';
  }
  cycleWeather() { this.weather = WEATHER[(WEATHER.indexOf(this.weather) + 1) % WEATHER.length]; this.wT = 600; return WLABEL[this.weather]; }
  toggleLapse() { this.rate = this.rate === 1 ? 120 : 1; return this.rate > 1 ? 'Time-lapse on' : 'Real time'; }
  shift(h) { ENV.hour = (ENV.hour + h + 24) % 24; }
  label() { const h = Math.floor(ENV.hour), mm = Math.floor((ENV.hour - h) * 60); return `${((h + 11) % 12) + 1}:${String(mm).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}${ENV.central ? ' CT' : ''} · ${WLABEL[this.effWeather || this.weather]}`; }
  update(dt, cam, lat, lon, camGround, fwd, valleyY) {
    ENV.time.value += dt; ENV.hour = (ENV.hour + dt * this.rate / 3600) % 24;
    this.wT -= dt; if (this.wT < 0) { this.weather = this.pickWeather(ENV.month); this.wT = 240 + Math.random() * 360; }
    // rain turns to snow up high in the cold months
    let wx = this.weather; if ((wx === 'rain') && (ENV.month === 11 || ENV.month <= 2 || (ENV.month === 10 && camGround > 800))) wx = 'snow';
    if (wx === 'snow' && ENV.month >= 4 && ENV.month <= 9) wx = 'rain';
    this.effWeather = wx;
    // sun position (NOAA approximation, Eastern time)
    const decl = 23.44 * Math.sin(2 * Math.PI * (284 + this.doy) / 365) * Math.PI / 180, la = lat * Math.PI / 180;
    const solar = ENV.hour + (lon + (ENV.central ? 90 : 75)) / 15, H = (solar - 12) * 15 * Math.PI / 180;
    const sinEl = Math.sin(la) * Math.sin(decl) + Math.cos(la) * Math.cos(decl) * Math.cos(H), el = Math.asin(sinEl);
    const az = Math.atan2(-Math.sin(H), Math.tan(decl) * Math.cos(la) - Math.sin(la) * Math.cos(H));
    this.sunDir.set(Math.cos(el) * Math.sin(az), sinEl, -Math.cos(el) * Math.cos(az)).normalize();
    this.moonDir.set(-this.sunDir.x * 0.9 + 0.2, Math.abs(this.sunDir.y) * 0.8 + 0.25, -this.sunDir.z * 0.9).normalize();
    const day = sstep(-0.1, 0.22, sinEl), night = 1 - sstep(-0.2, 0.03, sinEl), dusk = sstep(-0.15, 0.02, sinEl) * (1 - sstep(0.02, 0.3, sinEl));
    ENV.night = night; this.U.dusk.value = dusk;
    // weather blend targets
    const T = { clear: [0.12, 0, 0], fair: [0.38, 0, 0], cloudy: [0.6, 0.15, 0], overcast: [0.92, 0.45, 0.15], rain: [0.95, 0.6, 0.35], storm: [1, 0.85, 0.45], fog: [0.7, 0.3, 1], snow: [0.95, 0.4, 0.55] }[wx];
    const k = Math.min(1, dt * 0.25); this.mix.cov += (T[0] - this.mix.cov) * k; this.mix.dark += (T[1] - this.mix.dark) * k; this.mix.fog += (T[2] - this.mix.fog) * k;
    const grey = sstep(0.5, 1, this.mix.cov) * 0.8;
    // valley fog on calm mornings in the low country
    const morning = ENV.hour > 4.5 && ENV.hour < 9.5 && (wx === 'clear' || wx === 'fair' || wx === 'fog') ? sstep(4.5, 6, ENV.hour) * (1 - sstep(8, 9.5, ENV.hour)) * (1 - sstep(250, 700, camGround)) : 0;
    const fogAmt = Math.max(this.mix.fog, morning * 0.7);
    // colours
    const top = SKY.dayTop.clone().lerp(SKY.setTop, dusk).lerp(SKY.greyTop, grey).lerp(SKY.nightTop, night);
    const hor = SKY.dayHor.clone().lerp(SKY.setHor, dusk * (1 - grey)).lerp(SKY.greyHor, grey).lerp(SKY.nightHor, night);
    this.U.top.value.copy(top); this.fogC.copy(hor); this.U.night.value = night; this.U.cloud.value = grey;
    this.U.sunCol.value.setRGB(1, 0.55 + 0.35 * sstep(0, 0.4, sinEl), 0.3 + 0.5 * sstep(0, 0.5, sinEl));
    this.CU.cov.value = this.mix.cov; this.CU.dark.value = this.mix.dark; ENV.cloudCov.value = this.mix.cov * (1 - night);
    // moon phase from the date (synodic month from a known new moon)
    this.U.phase.value = ((Date.now() / 864e5 - 10957.76) / 29.5306) % 1;
    // rainbow when the sun comes out after rain; ice halo in thin high cloud
    const after = this.wet > 0.25 && !(wx === 'rain' || wx === 'storm') && sinEl > 0.02 && sinEl < 0.7;
    this.U.bow.value += ((after ? (1 - grey) * Math.min(1, this.wet * 1.5) : 0) - this.U.bow.value) * Math.min(1, dt * 0.3);
    this.U.halo.value += (((wx === 'fair' || wx === 'cloudy') && sinEl > 0.15 ? 1 : 0) - this.U.halo.value) * Math.min(1, dt * 0.2);
    // snow settles while it snows and melts slowly; frost on clear cold mornings
    const cold = ENV.month === 11 || ENV.month <= 2, snowing = wx === 'snow';
    ENV.snowCover.value = Math.max(0, Math.min(1, ENV.snowCover.value + (snowing ? dt / 90 : -(dt / (cold ? 1200 : 200)) * (1 + day))));
    const frostT = (cold || ENV.month === 10 || ENV.month === 3) && (wx === 'clear' || wx === 'fair') ? sstep(4, 6, ENV.hour) * (1 - sstep(8.5, 10.5, ENV.hour)) + (ENV.hour < 4 ? 1 : 0) : 0;
    ENV.frost.value += (frostT * 0.8 - ENV.frost.value) * Math.min(1, dt * 0.05);
    const fogFar = 24000 * (1 - fogAmt * 0.93) * (1 - this.mix.dark * 0.35), fogNear = 1500 * (1 - fogAmt * 0.95);
    this.scene.fog.near = fogNear; this.scene.fog.far = Math.max(450, fogFar);
    // lights
    const shade = 1 - this.mix.dark * 0.7;
    this.sun.intensity = 2.5 * day * shade; this.sun.color.copy(this.U.sunCol.value).lerp(C(0xfff4e0), sstep(0.1, 0.5, sinEl));
    this.hemi.intensity = (0.45 + 0.7 * day) * (1 - this.mix.dark * 0.25); this.hemi.color.copy(top).lerp(C(0xcfe2ff), 0.5 - night * 0.2).lerp(C(0x5a6a9a), night * 0.5); this.hemi.groundColor.setHex(0x5b4a33).lerp(C(0x1a1c26), night);
    this.moon.intensity = 0.32 * night * (1 - grey);
    this.flash = Math.max(0, this.flash - dt * 6);
    if (wx === 'storm' && Math.random() < dt * 0.12) {
      this.flash = 1; const a = Math.random() * 6.28, d = 1500 + Math.random() * 4500, bx = cam.x + Math.sin(a) * d, bz = cam.z + Math.cos(a) * d, pa = this.bolt.geometry.attributes.position, top = camGround + 1400;
      for (let i = 0; i < pa.count; i++) { const f = i / (pa.count - 1); pa.setXYZ(i, bx + (Math.random() - 0.5) * 120 * (i ? 1 : 0) + Math.sin(f * 9) * 40, top - f * (top - camGround + 50), bz + (Math.random() - 0.5) * 120 * (i ? 1 : 0)); }
      pa.needsUpdate = true; this.bolt.material.opacity = 1; if (this.onThunder) this.onThunder(d);
    }
    this.bolt.material.opacity = Math.max(0, this.bolt.material.opacity - dt * 5);
    if (this.flash > 0) this.hemi.intensity += this.flash * 2.5;
    this.renderer.toneMappingExposure = 1.05 + night * 0.35;
    for (const m of LIT_MATS) m.emissiveIntensity = night * 0.55 + this.mix.dark * 0.08;
    // wet roads darken and shine; wind picks up with weather
    const raining = wx === 'rain' || wx === 'storm'; this.wet = Math.max(0, Math.min(1, this.wet + (raining ? dt / 40 : -dt / 300)));
    MAT.road.color.setScalar(1 - this.wet * 0.35); ENV.wet.value = this.wet;
    this.gust += (Math.max(0, Math.sin(ENV.time.value * 0.31) * Math.sin(ENV.time.value * 0.73 + 1.3)) - this.gust) * Math.min(1, dt);
    ENV.windU.value = 0.5 + this.mix.dark * 1.5 + (wx === 'storm' ? 1 : 0) + this.gust * (0.4 + this.mix.dark); ENV.rain = raining ? 1 : 0; ENV.snow = wx === 'snow' ? 1 : 0;
    // follow the camera
    this.dome.position.copy(cam); this.clouds.position.set(cam.x, Math.max(cam.y + 600, camGround + 1500), cam.z);
    const p = new THREE.Vector3().copy(cam); if (fwd) { p.x += fwd.x * 70; p.z += fwd.z * 70; }
    this.sun.target.position.copy(p); this.sun.position.copy(p).addScaledVector(this.sunDir.y > 0.05 ? this.sunDir : this.moonDir, 500);
    // snap the shadow camera to texels so shadows do not shimmer
    const texel = (this.shR || 150) * 2 / this.sun.shadow.mapSize.x; this.sun.target.position.x = Math.round(p.x / texel) * texel; this.sun.target.position.z = Math.round(p.z / texel) * texel; this.sun.position.x += this.sun.target.position.x - p.x; this.sun.position.z += this.sun.target.position.z - p.z;
    this.moon.target.position.copy(p); this.moon.position.copy(p).addScaledVector(this.moonDir, 500);
    // shooting stars on clear nights
    this.metT -= dt;
    if (night > 0.8 && this.mix.cov < 0.5 && this.metT < 0 && Math.random() < dt * 0.05) { const a = Math.random() * 6.28, el = 0.5 + Math.random() * 0.6, R0 = 20000, sx = cam.x + Math.cos(el) * Math.sin(a) * R0, sy = cam.y + Math.sin(el) * R0, sz = cam.z + Math.cos(el) * Math.cos(a) * R0; this.met = { s: new THREE.Vector3(sx, sy, sz), d: new THREE.Vector3(Math.random() - 0.5, -0.35, Math.random() - 0.5).normalize().multiplyScalar(9000), t: 0 }; this.metT = 0.8; }
    if (this.met) { this.met.t += dt / 0.7; const pa = this.meteor.geometry.attributes.position, a = this.met.s.clone().addScaledVector(this.met.d, this.met.t), b = this.met.s.clone().addScaledVector(this.met.d, Math.max(0, this.met.t - 0.25)); pa.setXYZ(0, a.x, a.y, a.z); pa.setXYZ(1, b.x, b.y, b.z); pa.needsUpdate = true; this.meteor.material.opacity = Math.sin(Math.min(1, this.met.t) * Math.PI); if (this.met.t > 1) { this.met = null; this.meteor.material.opacity = 0; } }
    // sun glare
    this.glare.position.copy(cam).addScaledVector(this.sunDir, 40000); this.glare.material.opacity = sstep(-0.02, 0.1, sinEl) * (1 - grey) * 0.9; this.glare.visible = this.glare.material.opacity > 0.01;
    // valley fog sheet: lies over the valley floor on calm mornings
    const vf = morning * (valleyY !== undefined ? 1 : 0);
    this.vfog.visible = vf > 0.03; if (this.vfog.visible) { this.vfog.position.set(cam.x, valleyY + 45, cam.z); this.FU.op.value = vf * 0.85; this.FU.col.value.copy(hor).lerp(C(0xffffff), 0.35); }
    // precipitation particles around the camera
    this.rain.visible = raining; this.snow.visible = wx === 'snow';
    this.fallT += dt;
    if (this.rain.visible || this.snow.visible) {
      const N = this.rnd.length / 3, R = this.rnd, rp = this.rainPos, sp = this.snowPos, wind = ENV.windU.value;
      for (let i = 0; i < N; i++) {
        if (this.rain.visible) {
          const y = 40 - ((R[i * 3 + 1] + this.fallT * 28) % 80), x = cam.x + R[i * 3] + y * 0.08 * wind, z = cam.z + R[i * 3 + 2];
          rp[i * 6] = x; rp[i * 6 + 1] = cam.y + y; rp[i * 6 + 2] = z; rp[i * 6 + 3] = x - 0.12 * wind; rp[i * 6 + 4] = cam.y + y + 1.1; rp[i * 6 + 5] = z;
        } else {
          const y = 40 - ((R[i * 3 + 1] + this.fallT * 1.6) % 80);
          sp[i * 3] = cam.x + ((R[i * 3] + Math.sin(this.fallT * 0.7 + i) * 2 + this.fallT * wind * 1.5 + 80) % 160) - 80; sp[i * 3 + 1] = cam.y + y; sp[i * 3 + 2] = cam.z + R[i * 3 + 2] + Math.cos(this.fallT * 0.5 + i * 0.3) * 2;
        }
      }
      if (this.rain.visible) this.rain.geometry.attributes.position.needsUpdate = true; else this.snow.geometry.attributes.position.needsUpdate = true;
    }
    return { night, day, sinEl, fog: fogAmt, weather: wx };
  }
}

// v4: shadow coverage grows with the detail level
Sky.prototype.setShadowRange = function (r, size) {
  this.shR = r; Object.assign(this.sun.shadow.camera, { left: -r, right: r, top: r, bottom: -r }); this.sun.shadow.camera.updateProjectionMatrix();
  if (this.sun.shadow.mapSize.x !== size) { this.sun.shadow.mapSize.set(size, size); if (this.sun.shadow.map) { this.sun.shadow.map.dispose(); this.sun.shadow.map = null; } }
};
