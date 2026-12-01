// v5 gameplay layer: job types with clocks, cargo care and streaks; driver ranks and XP; tips; stats, achievements and
// daily challenges; fuel and gas stations; cruise control; turn signals and hazards; gears, reverse beeper, tyre squeal,
// wind noise and skid marks; look-back, photo mode, screenshots, pause with help, units and truck paints.
import * as THREE from './three.module.min.js';

const $ = id => document.getElementById(id);
const LS = { get(k, d) { try { const v = localStorage.getItem('rr5.' + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem('rr5.' + k, JSON.stringify(v)); } catch (e) { } } };

export const JOB_TYPES = [
  { id: 'parcel', name: 'Parcel', w: 5, pay: 1, par: 1, care: 1, verb: 'Parcel loaded', col: '#ffc23d' },
  { id: 'food', name: 'Hot food', w: 3, pay: 1.5, par: 0.7, care: 0.6, verb: 'Order picked up. Keep it hot!', col: '#ff7a3d' },
  { id: 'fare', name: 'Passenger', w: 3, pay: 1.3, par: 0.9, care: 1.6, verb: 'Passenger aboard. Smooth ride please', col: '#7ad1ff' },
  { id: 'freight', name: 'Farm freight', w: 2, pay: 1.8, par: 1.5, care: 1.2, heavy: true, verb: 'Freight loaded. She is heavy', col: '#9ccf5a' },
  { id: 'medical', name: 'Medical courier', w: 1, pay: 2.4, par: 0.6, care: 2, verb: 'Medical samples aboard. Hurry!', col: '#ff5b7a' },
];
const RANKS = ['Rookie', 'Learner', 'Courier', 'Route Runner', 'Hill Climber', 'Hollow Hauler', 'County Pro', 'Ridge Driver', 'Valley Veteran', 'Tri-State Ace', 'Road Master', 'Ridgeline Legend'];
const xpFor = l => Math.round(120 * l * l + 80 * l);
const PAINTS = [['School-bus yellow', 0xffc23d, 0], ['Fire red', 0xc8281e, 1], ['Forest green', 0x2f6b3a, 2], ['Mountaineer blue', 0x1f3f8a, 3], ['Coal black', 0x1c1d20, 4], ['Barn red', 0x8e2a1e, 5], ['Ohio River teal', 0x2a8a8a, 6], ['Bluegrass blue', 0x4a7ac8, 7], ['Amish buggy grey', 0x6a6c6e, 8], ['Chrome silver', 0xc0c4c8, 10], ['Legend gold', 0xd8a830, 11]];
const ACH = [
  ['first', 'First delivery', 'Complete a delivery'], ['ten', 'Regular', '10 deliveries'], ['fifty', 'Route veteran', '50 deliveries'],
  ['hot', 'Still hot', 'Deliver hot food early'], ['doc', 'Lifesaver', 'Complete a medical run'], ['fare', 'Five stars', 'A passenger fare with no bumps'],
  ['heavy', 'Heavy hauler', 'Deliver farm freight'], ['streak3', 'On a roll', 'Three on-time deliveries in a row'], ['streak5', 'Unstoppable', 'Five in a row'],
  ['mile1', 'Out of the lot', 'Drive 1 mile'], ['mile50', 'Long haul', 'Drive 50 miles'], ['mile250', 'Odometer turning', 'Drive 250 miles'],
  ['county5', 'County hopper', 'Visit 5 counties'], ['county20', 'Back roads', 'Visit 20 counties'], ['state2', 'State line', 'Visit 2 states'], ['state6', 'All six', 'Visit all six states'],
  ['town10', 'Small-town tour', 'Pass through 10 towns'], ['speed', 'Pedal down', 'Reach 80 mph'], ['fuel', 'Fill her up', 'Refuel at a gas station'],
  ['photo', 'Shutterbug', 'Save a photo'], ['night', 'Night shift', 'Deliver after dark'], ['rain', 'Rain or shine', 'Deliver in the rain'],
  ['cash1k', 'Four figures', 'Earn $1,000'], ['cash10k', 'Big money', 'Earn $10,000'], ['rank5', 'Hill Climber', 'Reach rank 5'], ['daily', 'Daily driver', 'Finish a daily challenge'],
];

export function initGame5(G) {
  const st = LS.get('stats', {}), D = Object.assign({ miles: 0, top: 0, secs: 0, counties: [], states: [], towns: [], xp: 0, earned: 0, streak: 0, best: 0, ach: [], paint: 0, units: 'mph', jobs: {}, fuel: 1, trip: 0 }, st);
  const save = () => LS.set('stats', D);
  const me = { paused: false, photo: false, lookBack: false, cruise: 0, sig: 0, hazard: false, gear: 1, shift: 0, unitsKm: D.units === 'kmh' };
  // ---------- UI ----------
  const css = document.createElement('style');
  css.textContent = `#g5fuel{position:absolute;left:12px;bottom:118px;width:150px;padding:6px 10px;font:600 11px system-ui;color:#f4ecdc}
  #g5fuel .bar{height:6px;border-radius:3px;background:rgba(255,255,255,.15);margin-top:4px;overflow:hidden}#g5fuel .bar i{display:block;height:100%;background:#7fd46a;border-radius:3px}
  #g5fuel.low .bar i{background:#ff6a3d}#g5fuel .row{display:flex;justify-content:space-between;gap:6px}
  #g5rank{position:absolute;right:12px;top:108px;padding:6px 10px;font:600 11px system-ui;color:#f4ecdc;min-width:150px}#g5rank .bar{height:4px;background:rgba(255,255,255,.15);border-radius:2px;margin-top:4px}#g5rank .bar i{display:block;height:100%;background:#ffc23d;border-radius:2px}
  #g5ind{position:absolute;left:50%;bottom:86px;transform:translateX(-50%);display:flex;gap:10px;font:700 20px system-ui;pointer-events:none}#g5ind span{opacity:0;color:#7fd46a;text-shadow:0 0 6px #000}#g5ind span.on{opacity:1}#g5ind .cc{font-size:12px;color:#7ad1ff;align-self:center}
  #g5jt{font:700 12px system-ui;margin-top:2px}#g5jt.late{color:#ff6a3d}
  #g5pan{position:fixed;inset:0;display:none;place-items:center;background:rgba(10,12,14,.72);z-index:50;color:#f4ecdc;font:14px system-ui}#g5pan.on{display:grid}
  #g5pan .box{background:#1b1f22;border-radius:14px;padding:20px 24px;max-width:min(720px,92vw);max-height:84vh;overflow:auto;box-shadow:0 10px 40px #000}
  #g5pan h2{margin:0 0 10px;font:800 20px system-ui}#g5pan h3{margin:14px 0 6px;font:700 14px system-ui;color:#ffc23d}#g5pan table{border-collapse:collapse;width:100%}#g5pan td{padding:2px 8px 2px 0;vertical-align:top}
  #g5pan .ach{display:inline-block;margin:3px;padding:4px 8px;border-radius:8px;background:#2a2f33;font-size:12px}#g5pan .ach.got{background:#3a5a2a}#g5pan kbd{background:#333;border-radius:4px;padding:0 5px;font:600 12px monospace}
  #g5pan .btn{margin-top:14px;padding:8px 16px;border:0;border-radius:8px;background:#ffc23d;font:700 14px system-ui;cursor:pointer}
  #g5slip{position:fixed;right:12px;top:50%;transform:translateY(-50%);background:rgba(20,22,24,.9);color:#f4ecdc;border-radius:12px;padding:12px 16px;font:13px system-ui;display:none;min-width:220px;z-index:30}#g5slip.on{display:block}#g5slip b{font-size:16px}#g5slip .t{display:flex;justify-content:space-between;gap:16px}
  body.photo .hud,body.photo #tui,body.photo #g5fuel,body.photo #g5rank,body.photo #g5ind{display:none!important}
  body.nohud #g5fuel,body.nohud #g5rank,body.nohud #g5ind,body.nohud #g5slip{display:none!important}
  @media (max-width:700px){#g5rank{display:none}#g5fuel{bottom:auto;top:150px;left:auto;right:12px;width:104px}#g5fuel .row:last-child{display:none}}`;
  document.head.appendChild(css);
  const mk = (id, cls, html) => { const d = document.createElement('div'); d.id = id; if (cls) d.className = cls; d.innerHTML = html || ''; document.body.appendChild(d); return d; };
  mk('g5fuel', 'hud card', '<div class="row"><span>⛽ Fuel</span><span id="g5fv"></span></div><div class="bar"><i id="g5fb"></i></div><div class="row" style="margin-top:4px;opacity:.75"><span id="g5odo"></span><span id="g5trip"></span></div>');
  mk('g5rank', 'hud card', '<div class="row" style="display:flex;justify-content:space-between"><span id="g5rn"></span><span id="g5rl"></span></div><div class="bar"><i id="g5rb"></i></div><div id="g5str" style="opacity:.75;margin-top:3px"></div>');
  mk('g5ind', '', '<span id="g5L">◀</span><span class="cc" id="g5cc"></span><span id="g5R">▶</span>');
  mk('g5pan', '', '<div class="box" id="g5box"></div>');
  mk('g5slip', '', '');
  { const j = $('jsub'); if (j) { const t = document.createElement('div'); t.id = 'g5jt'; j.parentNode.appendChild(t); } }
  // ---------- sound helpers ----------
  const ac = () => { const a = G.audio(); return a && G.soundOn() ? a.ac : null; };
  const beep = (f, len = 0.08, vol = 0.05, type = 'square') => { const c = ac(); if (!c) return; const o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.value = f; g.gain.setValueAtTime(vol, c.currentTime); g.gain.exponentialRampToValueAtTime(0.0005, c.currentTime + len); o.connect(g); g.connect(c.destination); o.start(); o.stop(c.currentTime + len + 0.02); };
  const fanfare = () => [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => beep(f, 0.22, 0.06, 'triangle'), i * 110));
  let noise = null;
  function noiseNodes() {
    const c = ac(); if (!c || noise) return noise;
    const len = c.sampleRate * 2, buf = c.createBuffer(1, len, c.sampleRate), d = buf.getChannelData(0); for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    const mkN = (type, f, q) => { const s = c.createBufferSource(); s.buffer = buf; s.loop = true; const fl = c.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q; const g = c.createGain(); g.gain.value = 0; s.connect(fl); fl.connect(g); g.connect(c.destination); s.start(); return { g, fl }; };
    noise = { wind: mkN('lowpass', 700, 0.3), squeal: mkN('bandpass', 1800, 12), gravel: mkN('bandpass', 350, 1.2) }; return noise;
  }
  // ---------- skid marks ----------
  const SK = 600, skPos = new Float32Array(SK * 4 * 3), skG = new THREE.BufferGeometry(); let skI = 0;
  skG.setAttribute('position', new THREE.BufferAttribute(skPos, 3)); { const idx = []; for (let i = 0; i < SK; i++) { const b = i * 4; idx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); } skG.setIndex(idx); }
  const skids = new THREE.Mesh(skG, new THREE.MeshBasicMaterial({ color: 0x0a0a0a, transparent: true, opacity: 0.55, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }));
  skids.frustumCulled = false; skids.renderOrder = 1; G.scene.add(skids);
  const lastW = [null, null];
  function skid(on) {
    const S = G.S, fx = Math.sin(S.h), fz = Math.cos(S.h);
    for (let w = 0; w < 2; w++) {
      const sx = w ? 1 : -1, x = S.x - fx * 1.6 + fz * sx * 1.0, z = S.z - fz * 1.6 - fx * sx * 1.0, y = S.y + 0.06;
      const p = [x, y, z];
      if (on && lastW[w] && Math.hypot(p[0] - lastW[w][0], p[2] - lastW[w][2]) > 0.5) {
        const a = lastW[w], b = i3 => p[i3], o = skI * 12, nx = fz * 0.13, nz = -fx * 0.13;
        skPos.set([a[0] - nx, a[1], a[2] - nz, a[0] + nx, a[1], a[2] + nz, p[0] - nx, p[1], p[2] - nz, p[0] + nx, p[1], p[2] + nz], o);
        skI = (skI + 1) % SK; skG.attributes.position.needsUpdate = true; lastW[w] = p;
      } else if (!on || !lastW[w]) lastW[w] = on ? p : null;
    }
  }
  G.world.listeners.push((dx, dz) => { for (let i = 0; i < skPos.length; i += 3) { skPos[i] += dx; skPos[i + 2] += dz; } skG.attributes.position.needsUpdate = true; lastW[0] = lastW[1] = null; });
  // ---------- exhaust vapour on cold days ----------
  const EX = 140, exPos = new Float32Array(EX * 3), exV = new Float32Array(EX * 4), exG = new THREE.BufferGeometry(); exG.setAttribute('position', new THREE.BufferAttribute(exPos, 3));
  const puffTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,0.9)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
  const exhaust = new THREE.Points(exG, new THREE.PointsMaterial({ color: 0xe8ecef, size: 0.4, map: puffTex, transparent: true, opacity: 0.08, depthWrite: false })); exhaust.frustumCulled = false; G.scene.add(exhaust);
  let exI = 0, exT = 0;
  G.world.listeners.push((dx, dz) => { for (let i = 0; i < EX; i++) { exPos[i * 3] += dx; exPos[i * 3 + 2] += dz; } });
  function updExhaust(dt, S, cold) {
    exT -= dt;
    if (cold && S.mode === 'drive' && exT < 0) { exT = 0.035; const fx = Math.sin(S.h), fz = Math.cos(S.h), i = exI++ % EX; exPos.set([S.x - fx * 2.7 + fz * 0.7, S.y + 0.45, S.z - fz * 2.7 - fx * 0.7], i * 3); exV.set([-fx * 0.6 + (Math.random() - 0.5) * 0.3, 0.35 + Math.random() * 0.2, -fz * 0.6 + (Math.random() - 0.5) * 0.3, 1], i * 4); }
    for (let i = 0; i < EX; i++) { if (exV[i * 4 + 3] <= 0) { exPos[i * 3 + 1] = -1e5; continue; } exV[i * 4 + 3] -= dt * 0.8; exPos[i * 3] += exV[i * 4] * dt; exPos[i * 3 + 1] += exV[i * 4 + 1] * dt; exPos[i * 3 + 2] += exV[i * 4 + 2] * dt; }
    exG.attributes.position.needsUpdate = true;
  }
  let speedWarn = 0;
  if (D.miles > 0.5) setTimeout(() => notify(`Welcome back, ${RANKS[level()]} · ${fmtDist(D.miles * 1609.34, true)} driven · ${Object.values(D.jobs).reduce((a, b) => a + b, 0)} deliveries · I for your logbook`, 3200), 4000);
  else setTimeout(() => notify('Tip: press J for a delivery job, I for your logbook and Esc to pause', 3200), 6000);
  // ---------- turn signals ----------
  const amber = new THREE.MeshBasicMaterial({ color: 0x5a3a08 }), amberR = amber.clone(), sigGeo = new THREE.BoxGeometry(0.25, 0.18, 0.08);
  const sigs = [[-0.95, 2.52, amber], [-0.95, -2.53, amber], [0.95, 2.52, amberR], [0.95, -2.53, amberR]].map(([x, z, m]) => { const o = new THREE.Mesh(sigGeo, m); o.position.set(x, 1.32, z); G.truck.add(o); return o; });
  let sigH0 = 0, blinkT = 0;
  // ---------- paints ----------
  const applyPaint = () => { const p = PAINTS[D.paint] || PAINTS[0]; G.truck.userData.body && G.truck.userData.body.color.setHex(p[1]); };
  applyPaint();
  // ---------- toast queue for unlocks ----------
  const q = []; let qT = 0;
  const notify = (t, ms = 2200) => q.push([t, ms]);
  function unlock(id) { if (D.ach.includes(id)) return; const a = ACH.find(x => x[0] === id); if (!a) return; D.ach.push(id); save(); notify('🏆 Achievement: ' + a[1] + ' · ' + a[2], 2600); setTimeout(fanfare, 50); }
  const level = () => { let l = 0; while (l < RANKS.length - 1 && D.xp >= xpFor(l + 1)) l++; return l; };
  function addXP(n) { const l0 = level(); D.xp += n; const l1 = level(); if (l1 > l0) { notify(`⭐ Promoted to ${RANKS[l1]} (rank ${l1 + 1})`, 3000); fanfare(); const pnt = PAINTS.filter(p => p[2] === l1); if (pnt.length) notify(`New truck paint unlocked: ${pnt.map(p => p[0]).join(', ')} · press Y`, 3000); if (l1 >= 4) unlock('rank5'); } }
  // ---------- daily challenges ----------
  const today = new Date().toISOString().slice(0, 10);
  let daily = LS.get('daily', null);
  if (!daily || daily.day !== today) {
    let s = [...today].reduce((a, c) => a * 31 + c.charCodeAt(0), 7) >>> 0; const r = () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
    const pool = [['del', 'Make 3 deliveries', 3, 150], ['miles', 'Drive 15 miles', 15, 120], ['county', 'Visit 2 new counties', 2, 140], ['ontime', 'Two on-time deliveries', 2, 160], ['food', 'Deliver a hot food order', 1, 100], ['fare', 'Carry a passenger', 1, 100], ['fuel', 'Fill up at a gas station', 1, 60], ['town', 'Pass through 4 towns', 4, 120]];
    const pick = []; while (pick.length < 3) { const c = pool[Math.floor(r() * pool.length)]; if (!pick.find(p => p[0] === c[0])) pick.push(c); }
    daily = { day: today, list: pick.map(([id, text, goal, cash]) => ({ id, text, goal, cash, n: 0, done: false })) }; LS.set('daily', daily);
  }
  function prog(id, n = 1) { for (const c of daily.list) if (c.id === id && !c.done) { c.n += n; if (c.n >= c.goal) { c.done = true; G.addCash(c.cash); addXP(60); notify(`✅ Daily challenge done: ${c.text} · +$${c.cash}`, 3000); fanfare(); unlock('daily'); } } LS.set('daily', daily); }
  // ---------- panels ----------
  function showPanel(kind) {
    me.paused = kind === 'pause'; const l = level();
    const fm = v => v.toLocaleString();
    let h = '';
    if (kind === 'pause') h += `<h2>Paused</h2><p>Press <kbd>Esc</kbd> or <kbd>Pause</kbd> to carry on.</p>`;
    h += `<h3>Driver</h3><table><tr><td>Rank</td><td><b>${RANKS[l]}</b> (rank ${l + 1} of ${RANKS.length}) · ${fm(D.xp)} XP${l < RANKS.length - 1 ? ` · next at ${fm(xpFor(l + 1))}` : ''}</td></tr>
      <tr><td>Earned</td><td>$${fm(Math.round(D.earned))}</td></tr><tr><td>Deliveries</td><td>${Object.entries(D.jobs).map(([k, v]) => `${(JOB_TYPES.find(j => j.id === k) || {}).name || k} ${v}`).join(' · ') || 'none yet'}</td></tr>
      <tr><td>Best streak</td><td>${D.best} on time in a row</td></tr><tr><td>Odometer</td><td>${fmtDist(D.miles * 1609.34, true)}</td></tr>
      <tr><td>Top speed</td><td>${fmtSpeed(D.top)}</td></tr><tr><td>Time driving</td><td>${Math.floor(D.secs / 3600)} h ${Math.floor(D.secs / 60) % 60} min</td></tr>
      <tr><td>States</td><td>${D.states.join(', ') || '—'}</td></tr><tr><td>Counties</td><td>${D.counties.length}${D.counties.length ? ': ' + D.counties.slice(-12).join(', ') + (D.counties.length > 12 ? '…' : '') : ''}</td></tr><tr><td>Towns</td><td>${D.towns.length}</td></tr></table>
      <h3>Today's challenges</h3>${daily.list.map(c => `<div>${c.done ? '✅' : '⬜'} ${c.text} <span style="opacity:.6">(${Math.min(c.n, c.goal)}/${c.goal} · $${c.cash})</span></div>`).join('')}
      <h3>Achievements · ${D.ach.length} of ${ACH.length}</h3>${ACH.map(a => `<span class="ach ${D.ach.includes(a[0]) ? 'got' : ''}" title="${a[2]}">${D.ach.includes(a[0]) ? '🏆' : '🔒'} ${a[1]}</span>`).join('')}
      <h3>Controls</h3><table>
      <tr><td><kbd>W A S D</kbd> / arrows</td><td>drive · <kbd>Space</kbd> handbrake · <kbd>H</kbd> horn</td></tr><tr><td><kbd>J</kbd></td><td>new job / cancel job</td></tr>
      <tr><td><kbd>Q</kbd> <kbd>E</kbd> <kbd>X</kbd></td><td>left and right signals, hazards</td></tr><tr><td><kbd>K</kbd></td><td>cruise control (brake cancels)</td></tr>
      <tr><td><kbd>B</kbd> (hold)</td><td>look back</td></tr><tr><td><kbd>C</kbd></td><td>camera · <kbd>L</kbd> lights · <kbd>F</kbd> on foot</td></tr>
      <tr><td><kbd>M</kbd></td><td>atlas and travel · <kbd>G</kbd> detail level</td></tr><tr><td><kbd>T</kbd> <kbd>[</kbd> <kbd>]</kbd> <kbd>V</kbd></td><td>time-lapse, hour, weather</td></tr>
      <tr><td><kbd>P</kbd></td><td>photo mode · <kbd>O</kbd> save a photo</td></tr><tr><td><kbd>Y</kbd></td><td>truck paint · <kbd>U</kbd> mph or km/h · <kbd>0</kbd> reset trip</td></tr>
      <tr><td><kbd>I</kbd></td><td>this logbook · <kbd>Esc</kbd> pause · <kbd>N</kbd> sound</td></tr></table>
      <button class="btn" id="g5close">${kind === 'pause' ? 'Resume' : 'Close'}</button>`;
    $('g5box').innerHTML = h; $('g5pan').classList.add('on'); me.panel = kind;
    $('g5close').onclick = hidePanel;
    if (kind === 'pause' && G.pauseMenu) G.pauseMenu($('g5box'), hidePanel);
  }
  function hidePanel() { $('g5pan').classList.remove('on'); me.paused = false; me.panel = null; }
  $('g5pan').addEventListener('pointerdown', e => { if (e.target.id === 'g5pan') hidePanel(); });
  // ---------- units ----------
  function fmtSpeed(ms) { return me.unitsKm ? Math.round(ms * 3.6) + ' km/h' : Math.round(ms * 2.237) + ' mph'; }
  function fmtDist(m, long) { if (me.unitsKm) return m >= 1000 || long ? (m / 1000).toFixed(m < 10000 ? 1 : 0) + ' km' : Math.round(m) + ' m'; const mi = m / 1609.34; return mi >= 0.19 || long ? mi.toFixed(mi < 10 ? 1 : 0) + ' mi' : Math.round(m * 3.281 / 10) * 10 + ' ft'; }
  // ---------- jobs ----------
  function pickType() { const tot = JOB_TYPES.reduce((a, j) => a + j.w, 0); let r = Math.random() * tot; for (const j of JOB_TYPES) { r -= j.w; if (r <= 0) return j; } return JOB_TYPES[0]; }
  me.onJob = job => { job.type = pickType(); job.care = 1; job.bumps = 0; job.speeding = false; const d = Math.hypot(job.a.x - job.b.x, job.a.z - job.b.z); job.par = Math.round((30 + d / 11) * job.type.par); notify(`${job.type.name} job: pick up at ${job.a.p.n}`, 2000); if (G.beacon) { G.beacon.userData.bm.color.set(job.type.col); G.beacon.userData.ring.material.color.set(job.type.col); } };
  me.onPickup = job => { job.tp = performance.now(); notify(job.type.verb, 1600); };
  me.deliver = (job, base) => {
    const T = job.type, secs = (performance.now() - (job.tp || job.t0)) / 1000, par = job.par, early = Math.max(0, par - secs), late = Math.max(0, secs - par);
    const lines = [['Base fare', Math.round(base * T.pay)]];
    let pay = base * T.pay;
    const time = late > 0 ? Math.max(0.4, 1 - late / par) : 1 + Math.min(0.3, early / par * 0.6); pay *= time;
    lines.push([late > 0 ? `Late by ${Math.round(late)} s` : `On time, ${Math.round(early)} s early`, Math.round(base * T.pay * (time - 1))]);
    const care = Math.max(0.3, job.care); if (care < 1) { lines.push([`Cargo care ${Math.round(care * 100)}%`, -Math.round(pay * (1 - care))]); pay *= care; }
    if (!job.speeding) { lines.push(['Clean driving', Math.round(pay * 0.05)]); pay *= 1.05; }
    if (late === 0) D.streak++; else D.streak = 0; D.best = Math.max(D.best, D.streak);
    const mult = Math.min(1.5, 1 + Math.max(0, D.streak - 1) * 0.1); if (mult > 1) { lines.push([`Streak ×${mult.toFixed(1)}`, Math.round(pay * (mult - 1))]); pay *= mult; }
    let tip = 0; if (late === 0 && care > 0.85 && Math.random() < 0.6) { tip = Math.round(2 + Math.random() * 8 * T.pay); lines.push(['Tip', tip]); }
    pay = Math.round(pay + tip); D.earned += pay; D.jobs[T.id] = (D.jobs[T.id] || 0) + 1;
    addXP(Math.round(30 + pay * 0.8));
    const total = Object.values(D.jobs).reduce((a, b) => a + b, 0);
    unlock('first'); if (total >= 10) unlock('ten'); if (total >= 50) unlock('fifty');
    if (T.id === 'food' && late === 0) unlock('hot'); if (T.id === 'medical') unlock('doc'); if (T.id === 'fare' && job.bumps === 0) unlock('fare'); if (T.id === 'freight') unlock('heavy');
    if (D.streak >= 3) unlock('streak3'); if (D.streak >= 5) unlock('streak5'); if ((G.ENV.night || 0) > 0.5) unlock('night'); if (G.ENV.rain) unlock('rain');
    if (D.earned >= 1000) unlock('cash1k'); if (D.earned >= 10000) unlock('cash10k');
    prog('del'); if (late === 0) prog('ontime'); if (T.id === 'food') prog('food'); if (T.id === 'fare') prog('fare');
    save();
    $('g5slip').innerHTML = `<b>${T.name} delivered</b><div style="opacity:.7;margin-bottom:6px">${job.b.p.n}</div>` + lines.map(([k, v]) => `<div class="t"><span>${k}</span><span>${v >= 0 ? '+' : '−'}$${Math.abs(v)}</span></div>`).join('') + `<div class="t" style="border-top:1px solid #555;margin-top:4px;padding-top:4px"><b>Total</b><b>$${pay}</b></div>`;
    $('g5slip').classList.add('on'); clearTimeout(me.slipT); me.slipT = setTimeout(() => $('g5slip').classList.remove('on'), 5200);
    return pay;
  };
  // ---------- keys ----------
  me.onKey = e => {
    const c = e.code;
    if (c === 'Escape' || c === 'Pause') { if (me.panel) hidePanel(); else if (me.photo) togglePhoto(); else showPanel('pause'); return true; }
    if (me.panel && c !== 'KeyI') return true;
    if (c === 'KeyI') { if (me.panel) hidePanel(); else showPanel('log'); return true; }
    if (c === 'KeyQ') { me.sig = me.sig === -1 ? 0 : -1; me.hazard = false; sigH0 = G.S.h; return true; }
    if (c === 'KeyE') { me.sig = me.sig === 1 ? 0 : 1; me.hazard = false; sigH0 = G.S.h; return true; }
    if (c === 'KeyX') { me.hazard = !me.hazard; me.sig = 0; G.toast(me.hazard ? 'Hazards on' : 'Hazards off', 700); return true; }
    if (c === 'KeyK') { const v = G.S.fwd || 0; if (me.cruise) { me.cruise = 0; G.toast('Cruise off', 700); } else if (v > 6) { me.cruise = v; G.toast('Cruise set · ' + fmtSpeed(v), 900); } else G.toast('Cruise needs at least ' + fmtSpeed(6.5), 900); return true; }
    if (c === 'KeyB') { me.lookBack = true; return true; }
    if (c === 'KeyP') { togglePhoto(); return true; }
    if (c === 'KeyO') { me.snap = true; return true; }
    if (c === 'KeyU') { me.unitsKm = !me.unitsKm; D.units = me.unitsKm ? 'kmh' : 'mph'; save(); G.toast('Units: ' + (me.unitsKm ? 'km/h and kilometres' : 'mph and miles'), 1000); return true; }
    if (c === 'KeyY') { const l = level(), av = PAINTS.map((p, i) => [p, i]).filter(([p]) => p[2] <= l); const k = av.findIndex(([, i]) => i === D.paint); D.paint = av[(k + 1) % av.length][1]; applyPaint(); save(); G.toast('Paint: ' + PAINTS[D.paint][0] + (av.length < PAINTS.length ? ` · ${PAINTS.length - av.length} more to unlock` : ''), 1200); return true; }
    if (c === 'Digit0') { D.trip = 0; save(); G.toast('Trip meter reset', 800); return true; }
    return false;
  };
  addEventListener('keyup', e => { if (e.code === 'KeyB') me.lookBack = false; });
  function togglePhoto() { me.photo = !me.photo; document.body.classList.toggle('photo', me.photo); window.__noBlur = me.photo; G.toast(me.photo ? 'Photo mode · O saves a photo · P to exit' : 'Photo mode off', 1400); }
  // ---------- per-frame ----------
  let hudT = 0, lastV = 0, regT = 0, beepT = 0;
  me.update = (dt, now) => {
    const S = G.S, K = G.keys, drive = S.mode === 'drive' && G.playing();
    if (qT > 0) qT -= dt; else if (q.length) { const [t, ms] = q.shift(); G.toast(t, ms); qT = ms / 1000 + 0.2; }
    if (!drive) { if (noise) { noise.wind.g.gain.value = 0; noise.squeal.g.gain.value = 0; noise.gravel.g.gain.value = 0; } skid(false); }
    const v = Math.hypot(S.vx, S.vz), fwd = S.fwd || 0, job = G.job();
    if (drive && !me.paused) {
      // odometer, fuel, time, top speed
      const dm = v * dt / 1609.34; D.miles += dm; D.trip += dm; D.secs += dt; prog('miles', dm);
      if (v > D.top) { D.top = v; } if (v * 2.237 >= 80) unlock('speed');
      if (D.miles >= 1) unlock('mile1'); if (D.miles >= 50) unlock('mile50'); if (D.miles >= 250) unlock('mile250');
      const tank = 20, mpg = (job && job.type && job.type.heavy ? 9 : 13) * (K.up ? 0.8 : 1.1);
      D.fuel = Math.max(0, D.fuel - dm / mpg / tank - (Math.abs(fwd) < 0.5 ? dt * 0.000004 : 0));
      if (D.fuel <= 0) { const fx = Math.sin(S.h), fz = Math.cos(S.h); if (fwd > 8) { S.vx -= fx * (fwd - 8) * dt * 2; S.vz -= fz * (fwd - 8) * dt * 2; } }
      if (D.fuel < 0.12 && !me.lowWarned) { me.lowWarned = true; notify('⛽ Fuel low · stop at any gas station to fill up', 2600); beep(440, 0.3, 0.05, 'sine'); }
      // heavy freight: lower top speed and slower pull
      if (job && job.type && job.type.heavy && job.stage === 'deliver' && fwd > 26) { const fx = Math.sin(S.h), fz = Math.cos(S.h); S.vx -= fx * (fwd - 26) * dt; S.vz -= fz * (fwd - 26) * dt; }
      // cruise control
      if (me.cruise) { if (K.down || K.hb || !S.onRoad && S.vy === 0 && v < 2) { me.cruise = 0; G.toast('Cruise off', 700); } else if (!K.up && fwd < me.cruise - 0.2) { const fx = Math.sin(S.h), fz = Math.cos(S.h), a = Math.min(6, (me.cruise - fwd) * 3) + 2.2; S.vx += fx * a * dt; S.vz += fz * a * dt; } }
      // bumps: a sudden loss of speed counts against cargo care
      const dv = lastV - v; if (dv > 5 * Math.max(dt * 30, 1) && lastV > 6) { if (job && job.stage === 'deliver') { job.bumps++; job.care -= Math.min(0.3, dv / 40) * (job.type ? job.type.care : 1); notify(`Ouch · cargo care ${Math.max(0, Math.round(job.care * 100))}%`, 1000); } G.shake && G.shake(Math.min(1, dv / 15)); }
      if (job && job.stage === 'deliver' && S.onRoad && G.limit && G.limit() && v * 2.237 > G.limit() + 10) job.speeding = true;
      // refuel at gas stations
      if (v < 1 && D.fuel < 0.97) { regT -= dt; if (regT < 0) { regT = 0.5; const st = G.life.nearbyPois(S.x, S.z, 30).find(o => o.p.v === 'fuel'); if (st) { const gal = (1 - D.fuel) * tank, price = 3.1 + ((st.p.n || '').length % 7) * 0.06, cost = Math.round(gal * price * 100) / 100; D.fuel = 1; me.lowWarned = false; G.addCash(-Math.round(cost)); notify(`⛽ Filled ${gal.toFixed(1)} gal at ${st.p.n} · $${price.toFixed(2)}/gal · −$${Math.round(cost)}`, 2800); unlock('fuel'); prog('fuel'); save(); } } }
      // gears for the engine note
      const kmh = Math.abs(fwd) * 3.6, edges = [0, 22, 45, 70, 95, 125], g = Math.max(1, edges.filter(e => kmh >= e).length);
      if (g !== me.gear) { me.shift = 0.18; me.gear = g; }
      me.shift = Math.max(0, me.shift - dt);
      // signals cancel themselves after a turn
      if (me.sig && Math.abs(Math.atan2(Math.sin(S.h - sigH0), Math.cos(S.h - sigH0))) > 1.1 && Math.abs(S.steer) < 0.2) me.sig = 0;
      // skid marks and tyre squeal when sliding or braking hard
      const fx = Math.sin(S.h), fz = Math.cos(S.h), lat = Math.abs(S.vx * fz - S.vz * fx), slide = (K.hb && v > 6) || lat > 3.5 || (K.down && fwd > 14);
      skid(slide && S.vy === 0 && S.onRoad);
      const N = noiseNodes(); if (N) { N.wind.g.gain.value = Math.min(0.06, Math.max(0, v - 8) * 0.0018); N.wind.fl.frequency.value = 300 + v * 18; N.squeal.g.gain.value = slide && S.onRoad && S.vy === 0 ? Math.min(0.035, lat * 0.004 + 0.012) : 0; N.gravel.g.gain.value = !S.onRoad && S.vy === 0 ? Math.min(0.05, v * 0.004) : 0; }
      // reverse beeper
      if (fwd < -0.5) { beepT -= dt; if (beepT < 0) { beepT = 0.9; beep(1250, 0.35, 0.035, 'sine'); } } else beepT = 0;
      lastV = v;
    } else lastV = v;
    updExhaust(dt, S, (G.ENV.temp !== undefined ? G.ENV.temp < 8 : (G.ENV.month >= 10 || G.ENV.month <= 2)) || G.ENV.snowCover.value > 0.05);
    if (drive && G.limit && G.limit() && v * 2.237 > G.limit() + 10) { speedWarn -= dt; if (speedWarn < 0) { speedWarn = 8; beep(880, 0.12, 0.04, 'sine'); setTimeout(() => beep(880, 0.12, 0.04, 'sine'), 160); } } else speedWarn = Math.min(speedWarn, 1);
    // indicators blink, with a relay tick
    blinkT += dt; const on = (me.sig || me.hazard) && (blinkT % 0.8) < 0.4;
    if ((me.sig || me.hazard) && Math.abs((blinkT % 0.8) - 0.4) < dt) beep(on ? 1800 : 1400, 0.02, 0.03);
    amber.color.setHex(on && (me.sig === -1 || me.hazard) ? 0xffa21a : 0x5a3a08); amberR.color.setHex(on && (me.sig === 1 || me.hazard) ? 0xffa21a : 0x5a3a08);
    $('g5L').classList.toggle('on', !!(on && (me.sig === -1 || me.hazard))); $('g5R').classList.toggle('on', !!(on && (me.sig === 1 || me.hazard)));
    $('g5cc').textContent = me.cruise ? 'CRUISE ' + fmtSpeed(me.cruise) : '';
    // HUD
    hudT -= dt; if (hudT < 0) {
      hudT = 0.3;
      $('g5fv').textContent = Math.round(D.fuel * 100) + '%'; $('g5fb').style.width = (D.fuel * 100).toFixed(1) + '%'; $('g5fuel').classList.toggle('low', D.fuel < 0.15);
      $('g5odo').textContent = 'ODO ' + fmtDist(D.miles * 1609.34, true); $('g5trip').textContent = 'TRIP ' + fmtDist(D.trip * 1609.34, true);
      const l = level(), a = xpFor(l), b = xpFor(l + 1); $('g5rn').textContent = RANKS[l]; $('g5rl').textContent = 'Rank ' + (l + 1);
      $('g5rb').style.width = l >= RANKS.length - 1 ? '100%' : Math.min(100, (D.xp - (l ? a : 0)) / (b - (l ? a : 0)) * 100).toFixed(1) + '%';
      $('g5str').textContent = (D.streak > 1 ? `🔥 Streak ${D.streak} · ` : '') + `${daily.list.filter(c => c.done).length}/3 daily`;
      if (job && job.type) {
        const t = job.stage === 'deliver' ? (performance.now() - (job.tp || job.t0)) / 1000 : 0, left = job.par - t, el = $('g5jt');
        if (el) { el.textContent = job.stage === 'deliver' ? `${job.type.name} · ${left >= 0 ? 'par ' + fmtT(left) + ' left' : fmtT(-left) + ' late'}${job.care < 1 ? ` · care ${Math.max(0, Math.round(job.care * 100))}%` : ''}` : `${job.type.name} · pay ×${job.type.pay}`; el.classList.toggle('late', left < 0); el.style.color = left < 0 ? '' : job.type.col; }
      } else if ($('g5jt')) $('g5jt').textContent = '';
      if (!me.paused) save();
    }
    if (drive && me.panel !== 'pause') { const sp = $('spd'); if (sp && me.unitsKm) { sp.firstChild.nodeValue = Math.round(Math.abs(fwd) * 3.6); if (sp.lastChild && sp.lastChild.textContent !== 'km/h') sp.lastChild.textContent = 'km/h'; } else if (sp && sp.lastChild && sp.lastChild.textContent !== 'mph') sp.lastChild.textContent = 'mph'; }
  };
  const fmtT = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
  // region bookkeeping, called by main with each HUD refresh
  me.onPlace = (state, county, town) => {
    let ch = false;
    if (state && !D.states.includes(state)) { D.states.push(state); ch = true; if (D.states.length >= 2) unlock('state2'); if (D.states.length >= 6) unlock('state6'); }
    if (county && !D.counties.includes(county + ', ' + state)) { D.counties.push(county + ', ' + state); ch = true; if (D.counties.length > 1) prog('county'); if (D.counties.length >= 5) unlock('county5'); if (D.counties.length >= 20) unlock('county20'); }
    if (town && !D.towns.includes(town)) { D.towns.push(town); ch = true; if (D.towns.length > 1) prog('town'); if (D.towns.length >= 10) unlock('town10'); }
    if (ch) save();
  };
  me.engineHz = base => base * (me.shift > 0 ? 0.82 : 1) * (1.15 - (me.gear - 1) * 0.05);
  me.camera = (camera) => { if (me.lookBack && G.S.mode === 'drive') camera.rotateY(Math.PI); };
  me.afterRender = canvas => {
    if (!me.snap) return; me.snap = false;
    try { const a = document.createElement('a'); a.download = `ridgeline-roads-${new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19)}.png`; a.href = canvas.toDataURL('image/png'); a.click(); G.toast('📸 Photo saved', 1000); unlock('photo'); } catch (e) { G.toast('Could not save the photo', 1000); }
  };
  me.fmtDist = fmtDist; me.data = D;
  return me;
}
