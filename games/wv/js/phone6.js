// v6.2 cell phone: friends ring you with job offers (accept, decline or let it ring), a contacts list you can call to ask for work,
// a message log, GPS to the nearest gas station, the atlas and settings. Also scattered gas cans to top up the tank.
import * as THREE from './three.module.min.js';

const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const FRIENDS = [
  { n: 'Dana', e: '👩‍💼', ask: ["Hey, it's Dana! I'm buried at work. Got time for a quick job? I'll make it worth your while.", "Dana here. Tell me you're driving around and bored, because I have the perfect job."], thanks: ['You are a lifesaver!', 'Best friend ever. Coffee is on me.'] },
  { n: 'Marcus', e: '🧔', ask: ["Yo! It's Marcus. You still out in that truck? I've got something that needs moving.", "Marcus. Quick favour? Don't ask what's in the box. Kidding. Mostly."], thanks: ['Legend. I owe you one.', 'Told you it was easy money.'] },
  { n: 'Gran', e: '👵', ask: ["Hello dear, it's Gran. Could you do a little errand for me? I'll bake you something.", "It's Gran. These old knees won't do it. Would you mind, sweetheart?"], thanks: ['Such a good kid! There are cookies waiting.', 'I put a little something extra in your pocket.'] },
  { n: 'Big Tony', e: '🕶️', ask: ["Tony here. My guy bailed and a customer is waiting. You in?", "Big Tony. I need a driver I can trust, and you're the only one picking up. Don't make me beg."], thanks: ['Tony does not forget favours.', 'Clean work. Here is a little bonus.'] },
  { n: 'Priya', e: '👩‍🔬', ask: ["Hi, it's Priya! Random question: want a job? It's time sensitive but not scary.", "Priya here. I'd do it myself, but I'm stuck in a meeting that should have been an email."], thanks: ['Perfect timing, thank you!', 'You saved my whole afternoon.'] },
  { n: 'Eli', e: '🧢', ask: ["Eli. Bro. Quick one, you free?", "Eli here, I have a job that is 90% driving and 10% pretending you didn't see anything. Kidding. You in?"], thanks: ['Smooth. I owe you a pizza.', 'Dude, you are a hero. Small hero. Medium hero.'] },
  { n: 'Jess', e: '💁', ask: ["Hiii it's Jess! Can you help me out? I'll Venmo you a little extra!", "Jess here! I know it's last minute but pleeease?"], thanks: ['Thank youuu! Sending you a tip!', 'You rock. I sent you something.'] },
  { n: 'Coach Rudy', e: '🏈', ask: ["Rudy here. Need a hustle job done. Hustle! Hustle! Hustle!", "Coach Rudy. Champions do favours. You a champion?"], thanks: ['That is what I call hustle!', 'Winner. Take this for the team.'] },
];
const TXT = ['Dana: your truck looks lonely lol', 'Gran: Don\'t forget to wear a sweater, dear.', 'Marcus: did you see that deer on the road? Absolute unit.', 'Jess: pls tell me you\'re getting snacks', 'Eli: brb training my goldfish', 'Priya: I just learned a cool fact about gravel. Ask me.', 'Coach Rudy: Hydrate! Then hustle!', 'Big Tony: got a new coffee machine. Life changing.'];
const ld = (k, d) => { try { return JSON.parse(localStorage.getItem(k) || 'null') ?? d; } catch (e) { return d; } };
const sv = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } };

export function initPhone(G) {
  const { toast, S, P } = G;
  let log = ld('rr.phone', []), calls = ld('rr.calls', true), ringing = null, tm = 70 + Math.random() * 50, textT = 120, ac = null, friendJob = null, tab = 'contacts';
  const css = document.createElement('style'); css.textContent = `
  #phBtn{position:fixed;right:12px;bottom:262px;z-index:3;width:46px;height:46px;border-radius:14px;border:0;background:rgba(20,26,28,.86);color:#fff;font-size:22px;cursor:pointer;display:none;box-shadow:0 2px 10px rgba(0,0,0,.4)}
  #phBtn.ring{animation:phr .5s infinite alternate;background:#2fbf71}@keyframes phr{from{transform:rotate(-12deg)}to{transform:rotate(12deg)}}
  #phCall{position:fixed;left:50%;top:14px;transform:translateX(-50%);z-index:9;display:none;min-width:min(92vw,360px);padding:12px 14px;border-radius:18px;background:rgba(20,26,28,.96);color:#fff;font:600 14px Archivo,sans-serif;box-shadow:0 6px 28px rgba(0,0,0,.5)}
  #phCall b{font:800 18px 'Archivo Black',sans-serif;display:block}#phCall .row{display:flex;gap:10px;margin-top:10px}#phCall button{flex:1;padding:10px;border:0;border-radius:12px;font:800 14px Archivo,sans-serif;cursor:pointer}
  #phone{position:fixed;right:14px;bottom:70px;z-index:8;width:min(330px,92vw);max-height:min(560px,80vh);display:none;flex-direction:column;border-radius:30px;background:#0d1214;border:6px solid #2b3236;color:#fff;font:600 14px Archivo,sans-serif;box-shadow:0 10px 40px rgba(0,0,0,.6);overflow:hidden}
  #phone .top{padding:10px 16px 6px;display:flex;justify-content:space-between;font-size:12px;opacity:.8}#phone .tabs{display:flex}#phone .tabs button{flex:1;padding:9px 4px;border:0;background:transparent;color:inherit;font:700 12px Archivo,sans-serif;border-bottom:3px solid transparent;cursor:pointer}
  #phone .tabs button.on{border-color:#2fbf71}#phone .body{padding:8px 12px 14px;overflow:auto;flex:1}.phr{display:flex;gap:10px;align-items:center;padding:8px 0;border-bottom:1px solid rgba(255,255,255,.08)}.phr b{flex:1}.phr button,#phone .btn2{padding:7px 12px;border:0;border-radius:10px;background:#2fbf71;color:#04130a;font:800 12px Archivo,sans-serif;cursor:pointer}
  .phm{padding:7px 10px;margin:5px 0;border-radius:14px;background:rgba(255,255,255,.1);max-width:90%}.phm.me{background:#2fbf71;color:#04130a;margin-left:auto}`;
  document.head.appendChild(css);
  const btn = document.createElement('button'); btn.id = 'phBtn'; btn.textContent = '📱'; btn.title = 'Phone (P)'; document.body.appendChild(btn);
  const card = document.createElement('div'); card.id = 'phCall'; document.body.appendChild(card);
  const ph = document.createElement('div'); ph.id = 'phone'; document.body.appendChild(ph);
  const say = (who, text, me) => { log.push({ who, text, me: !!me, t: Date.now() }); if (log.length > 40) log.shift(); sv('rr.phone', log); if (ph.style.display === 'flex' && tab === 'messages') render(); };
  // ---- ringing ----
  function ring() { try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); } catch (e) { return; } let n = 0; const iv = setInterval(() => { if (!ringing || n++ > 11) { clearInterval(iv); return; } const o = ac.createOscillator(), g = ac.createGain(); o.type = 'sine'; o.frequency.value = n % 2 ? 880 : 660; g.gain.setValueAtTime(0.0001, ac.currentTime); g.gain.exponentialRampToValueAtTime(0.12, ac.currentTime + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + 0.22); o.connect(g); g.connect(ac.destination); o.start(); o.stop(ac.currentTime + 0.24); }, 520); }
  function incoming(f) {
    if (ringing) return; ringing = { f, t: 0 }; btn.classList.add('ring'); const line = f.ask[Math.floor(Math.random() * f.ask.length)]; ringing.line = line; ring();
    card.style.display = 'block'; card.innerHTML = `<b>${f.e} ${esc(f.n)} is calling…</b><span style="opacity:.85">${esc(line)}</span><div class="row"><button id="phNo" style="background:#e5484d;color:#fff">Decline</button><button id="phYes" style="background:#2fbf71;color:#04130a">Accept job</button></div>`;
    $('phYes').onclick = () => answer(true); $('phNo').onclick = () => answer(false);
  }
  function answer(yes) {
    const r = ringing; if (!r) return; ringing = null; btn.classList.remove('ring'); card.style.display = 'none'; say(r.f.n, r.line);
    if (!yes) { say('You', 'Sorry, can\'t right now!', true); toast(`${r.f.n}: no worries!`, 1400); return; }
    say('You', "Sure, I'm on it.", true);
    const before = !!G.activeJob();
    G.startJob();
    if (!G.activeJob() || before) { say(r.f.n, 'Hm, nothing nearby to do after all. Never mind!'); toast(`${r.f.n}: nothing nearby, never mind!`, 2200); return; }
    friendJob = { f: r.f, t0: performance.now() }; const d = G.jobText(); say(r.f.n, d ? `Thanks! ${d}` : 'Thanks! Check your map.'); toast(`${r.f.e} ${r.f.n}: ${d || 'Check your map'}`, 3600); G.chime && G.chime(660);
  }
  function callFriend(f) {
    close(); if (G.activeJob()) { toast('Finish your current job first', 1600); return; }
    toast(`📞 Calling ${f.n}…`, 1200); setTimeout(() => { if (ringing) return; incoming(f); }, 1400);
  }
  // ---- phone UI ----
  function render() {
    const jobTxt = G.activeJob() ? G.jobText() || 'Job in progress' : 'No active job';
    const tabs = [['contacts', '👥 Contacts'], ['messages', '💬 Messages'], ['apps', '🧭 Apps'], ['set', '⚙️']];
    let body = '';
    if (tab === 'contacts') body = FRIENDS.map((f, i) => `<div class="phr"><span style="font-size:24px">${f.e}</span><b>${esc(f.n)}</b><button data-c="${i}">📞 Ask for work</button></div>`).join('');
    else if (tab === 'messages') body = (log.length ? log.slice(-18).map(m => `<div class="phm${m.me ? ' me' : ''}"><small style="opacity:.7">${esc(m.who)}</small><br>${esc(m.text)}</div>`).join('') : '<p style="opacity:.7">No messages yet. Friends will call when they need a hand.</p>');
    else if (tab === 'apps') body = `<div class="phr"><b>🗺️ Map and routes</b><button data-a="map">Open</button></div><div class="phr"><b>⛽ Nearest gas station</b><button data-a="gas">Navigate</button></div><div class="phr"><b>🏠 Go home</b><button data-a="home">Warp</button></div><div class="phr"><b>🎯 ${esc(jobTxt)}</b>${G.activeJob() ? '<button data-a="cancel">Cancel</button>' : ''}</div>`;
    else body = `<div class="phr"><b>Friends can call me with jobs</b><button data-a="calls">${calls ? 'On' : 'Off'}</button></div><div class="phr"><b>Test a call</b><button data-a="test">Ring</button></div>`;
    ph.innerHTML = `<div class="top"><span>Ridgeline</span><span>${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span></div><div class="tabs">${tabs.map(([k, n]) => `<button data-t="${k}" class="${k === tab ? 'on' : ''}">${n}</button>`).join('')}</div><div class="body">${body}</div>`;
    ph.querySelectorAll('[data-t]').forEach(b => b.onclick = () => { tab = b.dataset.t; render(); });
    ph.querySelectorAll('[data-c]').forEach(b => b.onclick = () => callFriend(FRIENDS[+b.dataset.c]));
    ph.querySelectorAll('[data-a]').forEach(b => b.onclick = () => { const a = b.dataset.a; if (a === 'map') { close(); G.openMap(); } else if (a === 'gas') G.navGas(); else if (a === 'home') { close(); G.goHome(); } else if (a === 'cancel') { G.cancelJob(); render(); } else if (a === 'calls') { calls = !calls; sv('rr.calls', calls); render(); } else if (a === 'test') { close(); setTimeout(() => incoming(FRIENDS[Math.floor(Math.random() * FRIENDS.length)]), 600); } });
  }
  function open() { ph.style.display = 'flex'; render(); } function close() { ph.style.display = 'none'; }
  btn.onclick = () => { if (ringing) { return; } ph.style.display === 'flex' ? close() : open(); };
  addEventListener('keydown', e => { if (G.state() !== 'play' || e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT') return; if (e.code === 'Digit1' && ringing) { answer(true); e.stopImmediatePropagation(); } else if (e.code === 'Digit2' && ringing) { answer(false); e.stopImmediatePropagation(); } else if (e.code === 'KeyP' && e.shiftKey === false && e.altKey) { ph.style.display === 'flex' ? close() : open(); } }, true);
  // ---- scheduler ----
  let doneT = 0;
  function update(dt) {
    const play = G.state() === 'play' && !G.paused();
    btn.style.display = G.state() === 'play' ? 'block' : 'none'; if (!play) return;
    if (ringing) { ringing.t += dt; if (ringing.t > 9) { const f = ringing.f; ringing = null; btn.classList.remove('ring'); card.style.display = 'none'; say(f.n, 'Missed call. ' + f.ask[0]); toast(`📵 Missed call from ${f.n}`, 1800); tm = 60 + Math.random() * 60; } return; }
    const busy = G.activeJob() || G.inAir();
    if (friendJob && !busy) { doneT += dt; if (doneT > 1.2) { const f = friendJob.f, tip = 15 + Math.floor(Math.random() * 40); friendJob = null; doneT = 0; if (performance.now() - 0 > 0) { G.addCash(tip); const t = f.thanks[Math.floor(Math.random() * f.thanks.length)]; say(f.n, `${t} Sent you $${tip}.`); toast(`${f.e} ${f.n}: ${t} +$${tip}`, 3200); } } } else doneT = 0;
    if (!calls || busy || friendJob) return;
    tm -= dt; if (tm <= 0) { tm = 150 + Math.random() * 150; incoming(FRIENDS[Math.floor(Math.random() * FRIENDS.length)]); }
    textT -= dt; if (textT <= 0) { textT = 120 + Math.random() * 140; const t = TXT[Math.floor(Math.random() * TXT.length)]; const [w, ...r] = t.split(': '); say(w, r.join(': ')); toast('💬 ' + t, 3000); }
  }
  return { update, incoming: () => incoming(FRIENDS[0]), open };
}

// ---------------- gas cans ----------------
export function initGas(G) {
  const { world, scene, S, P, toast } = G; const cans = []; let want = 4, rt = 0, hint = 0;
  const red = new THREE.MeshLambertMaterial({ color: 0xd8202a, emissive: 0x330000 }), blk = new THREE.MeshLambertMaterial({ color: 0x1b1b1e }), yel = new THREE.MeshLambertMaterial({ color: 0xffd23a });
  const mk = () => { const g = new THREE.Group(), b = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.62, 0.26), red); b.position.y = 0.45; g.add(b); const t = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.2, 0.1), red); t.position.set(-0.12, 0.86, 0); g.add(t); const sp = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.3, 6), yel); sp.rotation.z = 1.0; sp.position.set(0.2, 0.9, 0); g.add(sp); const h = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.05, 0.05), blk); h.position.set(0.0, 0.8, 0); g.add(h); const ring = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.03, 6, 20), new THREE.MeshBasicMaterial({ color: 0xffc23d, transparent: true, opacity: 0.55 })); ring.rotation.x = Math.PI / 2; ring.position.y = 0.05; g.add(ring); g.traverse(o => { o.userData.shared = false; }); return g; };
  const pos = () => (S.mode === 'drive' ? S : P);
  function place(c, me) {
    for (let k = 0; k < 12; k++) {
      const a = Math.random() * 6.28, d = 70 + Math.random() * 380, x = me.x + Math.cos(a) * d, z = me.z + Math.sin(a) * d, r = world.nearestRoad(x, z, p => G.DRIVE.has(p.type)); if (!r || r.d > 120) continue;
      const nx = (x - r.x) / (r.d || 1), nz = (z - r.z) / (r.d || 1), px = r.x + nx * ((r.seg.hw || 3) + 2.6), pz = r.z + nz * ((r.seg.hw || 3) + 2.6), y = world.heightAt(px, pz); if (!(y === y)) continue;
      c.x = px; c.z = pz; c.y = y; c.g.position.set(px, y, pz); c.g.visible = true; c.ok = true; return true;
    }
    c.ok = false; c.g.visible = false; return false;
  }
  function update(dt) {
    const me = pos(), fuel = G.fuel ? G.fuel() : 1; want = fuel < 0.5 ? 6 : 3;
    while (cans.length < want) { const c = { g: mk(), x: 0, z: 0, y: 0, ok: false, ph: Math.random() * 6 }; scene.add(c.g); c.g.visible = false; cans.push(c); }
    rt -= dt; if (rt <= 0) { rt = 1.5; for (let i = 0; i < cans.length; i++) { const c = cans[i]; if (i >= want) { c.g.visible = false; c.ok = false; continue; } if (!c.ok || Math.hypot(c.x - me.x, c.z - me.z) > 650) place(c, me); } }
    hint -= dt;
    for (let i = 0; i < Math.min(cans.length, want); i++) { const c = cans[i]; if (!c.ok) continue; c.ph += dt * 2; c.g.rotation.y += dt * 0.8; c.g.position.y = c.y + 0.12 + Math.sin(c.ph) * 0.06;
      if (Math.hypot(c.x - me.x, c.z - me.z) < 3.2 && Math.abs(c.y - (me.y || 0)) < 5) { if (fuel > 0.92) { if (hint <= 0) { toast('⛽ Gas can: your tank is nearly full, saving it for later', 1600); hint = 6; } continue; } G.addFuel(0.3); toast('⛽ Gas can! +30% fuel', 1800); G.chime && G.chime(740); c.ok = false; c.g.visible = false; } }
  }
  function drawMini(ctx, sc) { for (let i = 0; i < Math.min(cans.length, want); i++) { const c = cans[i]; if (!c.ok) continue; ctx.fillStyle = '#e5484d'; ctx.strokeStyle = '#fff'; ctx.lineWidth = 2 / sc; ctx.beginPath(); ctx.rect(c.x - 5 / sc, c.z - 5 / sc, 10 / sc, 10 / sc); ctx.fill(); ctx.stroke(); } }
  return { update, drawMini };
}
