/* ==========================================================================
   SECTION 42: RELEASE 2.1 - LIFE ON THE POD
   - You: the survivor you pick when a game starts (asked once, remembered),
     drawn as them: their skin, hair and build, and their signature thing.
   - The day: breakfast, lunch and dinner with a chow line (cut it and
     people notice) and a tray extra to cook with; rec time in the gym
     (basketball: shoot around or play one-on-one for soups; weights; a
     pickup game running); random cell searches (yours too); and the odd
     major lockdown, with sack lunches through the slot.
   - Discipline: every write-up becomes a ticket and a hearing (plead
     guilty, not guilty, or say nothing). Sanctions grow with the charge
     and your record: commissary, phone and rec taken away, extra hours,
     solitary in the segregation unit, and administrative segregation.
   - Health, and the infirmary: fights, brawls and hunger wear you down;
     sick call at the desk, the nurse, a bed. Collapse and you wake there.
   - Smarter inmates: needs and routines (chow, cards, friends, the TV,
     the gym, their cells), friendships and crews, conversations with each
     other (they gossip about what you did), witnesses who remember and
     spread it, people who come to you with offers, greetings, glares,
     crowds around a brawl, contraband carriers who keep away from officers.
   ========================================================================== */
const POD_PLACES = { 6: 'GYM', 7: 'SEGREGATION UNIT', 8: 'INFIRMARY' };
function podTierName(t) { return POD_PLACES[t] || 'TIER ' + t; }
Object.assign(FUN_FEATS, {
  l_swish: { n: 'Nothing but Net', d: 'Make seven of ten shots in the gym.' }, l_oneone: { n: 'Street Ball', d: 'Win a one-on-one game in the gym.' }, l_hearing: { n: 'Not Guilty', d: 'Get a charge dismissed at a hearing.' },
  l_adseg: { n: 'Ad-Seg', d: 'Be sent to administrative segregation.' }, l_nurse: { n: 'Sick Call', d: 'Visit the infirmary.' }, l_line: { n: 'Wait Your Turn', d: 'Take a tray without cutting the line five times.' }
});
(function addPlaces() {
  const b0 = PodMap.build;
  PodMap.build = function () {
    const fresh = !this.tiers.length; b0.call(this); if (!fresh && this.tiers[6]) return;
    const box = () => { const s = []; s.push({ x: -40, y: -40, w: POD.MW + 80, h: 40 }, { x: -40, y: POD.MH, w: POD.MW + 80, h: 40 }, { x: -40, y: 0, w: 40, h: POD.MH }, { x: POD.MW, y: 0, w: 40, h: POD.MH }); return s; };
    // the gym
    const g = box(); g.push({ x: 318, y: 350, w: 10, h: 60 }, { x: 1072, y: 350, w: 10, h: 60 });
    this.tiers[6] = { t: 6, solid: g, doors: [], cells: [], grid: {}, objs: [{ type: 'hoop', x: 345, y: 380, side: 0 }, { type: 'hoop', x: 1055, y: 380, side: 1 }, { type: 'weights', x: 110, y: 230 }, { type: 'weights', x: 110, y: 380 }, { type: 'weights', x: 110, y: 530 }, { type: 'fountain', x: 1290, y: 650 }, { type: 'gymdoor', x: 700, y: 742 }] };
    // the segregation unit: eight single cells, a corridor, a rec cage
    const sgs = box(), cells = []; let prev = 0;
    for (let i = 0; i < 8; i++) { const x0 = 150 + i * 132, x1 = x0 + 112; sgs.push({ x: prev, y: 0, w: x0 - prev, h: 160 }); sgs.push({ x: x0, y: 152, w: 112, h: 8 }); cells.push({ i, x0, x1, y0: 0, y1: 152, cx: x0 + 56, cy: 80 }); prev = x1; }
    sgs.push({ x: prev, y: 0, w: POD.MW - prev, h: 160 }); sgs.push({ x: 1080, y: 250, w: 6, h: 300 }, { x: 1080, y: 250, w: 280, h: 6 }, { x: 1080, y: 544, w: 280, h: 6 });
    this.tiers[7] = { t: 7, solid: sgs, doors: [], cells: [], seg: cells, grid: {}, objs: [{ type: 'segdoor', x: 30, y: 400 }, { type: 'cage', x: 1220, y: 400 }] };
    // the infirmary
    const inf = box(); this.tiers[8] = { t: 8, solid: inf, doors: [], cells: [], grid: {}, objs: [{ type: 'infdoor', x: 26, y: 380 }, { type: 'nurse', x: 700, y: 360 }].concat([0, 1, 2, 3, 4, 5].map(i => ({ type: 'bed', x: 300 + i * 160, y: i % 2 ? 640 : 110, k: i }))) };
    this.tiers[1].objs.push({ type: 'gymdoor', x: 1240, y: 744 });
  };
})();

(function () {
  const P = PodScene.prototype, say = (w, t, d) => { w.bub = { text: Array.isArray(t) ? t[Math.floor(Math.random() * t.length)] : t, t: d || 2.8 }; };
  const short = n => n.name.split(' ')[0];

  /* ---------- you ---------- */
  const lookOf = id => { const d = SURVIVORS[id] || SURVIVORS.marta, b = d.b || {}; return { skin: d.skin || [24, 40, 50], hair: num(d.hair, 20), style: b.hair || 'short', acc: b.acc || '', bw: num(b.w, 1), bh: num(b.h, 1), hue: d.hue || [20, 60, 50] }; };
  const adults = () => { const run = Game.run, pool = run ? run.surv.filter(s => !s.dead && !s.gone).map(s => s.id) : Object.keys(SURVIVORS); return pool.filter(id => SURVIVORS[id] && num(SURVIVORS[id].age) >= 16); };
  const setMe = (st, id) => { const d = SURVIVORS[id]; if (!d) return; st.me.id = id; st.me.name = d.short || d.name; st.me.look = lookOf(id); const run = Game.run, s = run && run.surv.find(z => z.id === id); st.me.hue = s ? s.hueC() : d.hue; };
  P.lookOf = lookOf; P.adults = adults;
  const en = P.enter;
  P.enter = function (p) {
    if (!p.resume) { const pool = adults(), want = Save.s.podWho; if (want && pool.indexOf(want) >= 0) p.who = want; else if (p.who && pool.indexOf(p.who) < 0) p.who = pool[0]; }
    en.call(this, p); const st = this.st;
    if (!p.resume) {
      setMe(st, adults().indexOf(st.me.id) >= 0 ? st.me.id : (adults()[0] || 'marta'));
      st.health = 100; st.disc = { tickets: [], hearing: null, noComm: 0, noPhone: 0, noRec: 0, wu: num(st.flags.writeups) }; st.searchAt = []; st.chowQ = []; st.court = []; st.ball = null; st.gymScore = [0, 0];
      this.planDay(); for (const n of st.people) this.mind(n);
      const pool = adults(); if (p.kind !== 'caught' && pool.length > 1 && !this.picked) setTimeout(() => { if (Game.scene === this) this.pickMe(); }, 400);
    }
  };
  P.pickMe = function () {
    const st = this.st, pool = adults(), sc = this;
    const m = podMenu('Who did they pick up?', pool.map(id => { const d = SURVIVORS[id]; return { label: d.short || d.name, sub: d.age + ', ' + d.role + '. ' + (d.skill || ''), right: Save.s.podWho === id ? 'LAST TIME' : '', id, act: () => { Save.s.podWho = id; Save.write(); setMe(st, id); sc.picked = true; Game.pop(); Game.note('County has ' + st.me.name + ' now. The rest of your people are outside, waiting.', 5); } }; }), { w: 560, text: 'Your character in the pod. They look like themselves in here, in county orange. You can change it next time.' });
    const r0 = m.render; m.render = function (ctx) { r0.call(this, ctx); const row = this.rows[this.sel]; if (!row) return; const L = this.layout(), x = L.x + L.w + 70, y = L.y + 120; if (x + 60 > W) return; ctx.fillStyle = 'rgba(14,15,17,0.92)'; ctx.fillRect(x - 60, y - 70, 120, 150); ctx.strokeStyle = 'rgba(255,255,255,0.2)'; ctx.strokeRect(x - 59.5, y - 69.5, 119, 149); ctx.save(); ctx.translate(x, y); ctx.scale(3, 3); sc.drawMe(ctx, 0, 0, -Math.PI / 2, lookOf(row.id), 0); ctx.restore(); txt(ctx, (SURVIVORS[row.id].short || '').toUpperCase(), x, y + 70, 10, G.white, 'center', { outline: false }); };
    Game.push(m);
  };
  P.drawMe = function (ctx, x, y, a, L, walk) {
    const skin = 'hsl(' + L.skin[0] + ',' + L.skin[1] + '%,' + L.skin[2] + '%)', hair = L.style === 'grey' ? 'hsl(30,6%,78%)' : 'hsl(28,' + (L.hair > 60 ? 30 : 25) + '%,' + clamp(L.hair, 8, 80) + '%)', hue = 'hsl(' + L.hue[0] + ',' + L.hue[1] + '%,' + L.hue[2] + '%)', sw = Math.sin(num(walk)), bw = 8.5 * L.bw, bl = 13 * L.bh;
    ctx.save(); ctx.translate(x, y); ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.beginPath(); ctx.ellipse(3, 4, bw + 5, bl - 3, 0, 0, TAU); ctx.fill(); ctx.rotate(a);
    ctx.fillStyle = 'hsl(20,62%,32%)'; ctx.fillRect(-3 + sw * 4, -bl, 9, 5); ctx.fillRect(-3 - sw * 4, bl - 5, 9, 5);
    ctx.fillStyle = this._civ || ((this.st && this.st.fac) ? this.st.fac.suitMe : 'hsl(24,80%,52%)'); ctx.beginPath(); ctx.ellipse(0, 0, bw, bl, 0, 0, TAU); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,0.15)'; ctx.beginPath(); ctx.ellipse(-2, -3, bw * 0.45, bl * 0.6, 0, 0, TAU); ctx.fill();
    // the signature thing they kept, or were allowed to keep
    if (/scarf|shawl|wind/.test(L.acc)) { ctx.strokeStyle = hue; ctx.lineWidth = 3.5; ctx.beginPath(); ctx.arc(1, 0, 8, -1.2, 1.2); ctx.stroke(); if (L.acc === 'scarf') { ctx.fillStyle = hue; ctx.fillRect(-9, 4, 7, 3); } }
    else if (/cardigan|jacket/.test(L.acc)) { ctx.strokeStyle = hue; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.ellipse(0, 0, bw, bl, 0, 0, TAU); ctx.stroke(); }
    else { ctx.fillStyle = hue; ctx.fillRect(-2, bl - 6, 5, 4); }
    ctx.fillStyle = skin; ctx.beginPath(); ctx.arc(2, 0, 6.6, 0, TAU); ctx.fill();
    ctx.fillStyle = hair;
    if (L.style === 'bun') { ctx.beginPath(); ctx.arc(0.5, 0, 6.8, Math.PI * 0.5, Math.PI * 1.5); ctx.fill(); ctx.beginPath(); ctx.arc(-5.5, 0, 3.4, 0, TAU); ctx.fill(); }
    else if (L.style === 'pony') { ctx.beginPath(); ctx.arc(0.5, 0, 6.8, Math.PI * 0.55, Math.PI * 1.45); ctx.fill(); ctx.fillRect(-11, -1.5, 6, 3); }
    else if (/cap|hat|beanie/.test(L.style)) { ctx.fillStyle = L.style === 'beanie' ? hue : 'hsl(30,10%,26%)'; ctx.beginPath(); ctx.arc(1, 0, 7, Math.PI * 0.42, Math.PI * 1.58); ctx.fill(); if (L.style === 'cap') ctx.fillRect(6, -4, 4, 8); }
    else { ctx.beginPath(); ctx.arc(0.5, 0, 6.8, Math.PI * 0.55, Math.PI * 1.45); ctx.fill(); }
    ctx.restore();
  };
  const dp = P.drawPerson;
  P.drawPerson = function (ctx, x, y, a, o) {
    const L = this.st && this.st.me.look; if (!o.me || !L || o.act === 'sleep') return dp.call(this, ctx, x, y, a, o);
    ctx.strokeStyle = Look_E(); ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(x, y, 17, 17, 0, 0, TAU); ctx.stroke();
    this.drawMe(ctx, x, y, a, L, o.walk);
  };

  /* ---------- the day ---------- */
  const pp = podPhase;
  podPhase = function (m) { const r = pp(m); if (r.id === 'open' && !r.soon && ((m >= 780 && m < 900) || (m >= 1110 && m < 1230))) { r.rec = true; r.n = r.meal ? r.n : 'REC TIME  ·  GYM OPEN'; } return r; };
  const phase = P.phase;
  P.phase = function () { const st = this.st, M = st.major; if (M && st.t < M.until) return { id: 'lock', n: 'MAJOR LOCKDOWN', major: true, locked: st.t >= M.since + 15, grace: st.t < M.since + 15 }; return phase.call(this); };
  P.planDay = function () { const st = this.st, ck = podClock(st), base = (ck.day - 1) * 1440 - POD.BOOK; st.searchAt = st.searchAt || []; for (let d = 0; d < 3; d++) for (let k = 0; k < 2 + Math.floor(Math.random() * 2); k++) st.searchAt.push(base + d * 1440 + 420 + Math.random() * 840); st.majorAt = base + 1440 * (1 + Math.floor(Math.random() * 2)) + 540 + Math.random() * 480; };

  /* ---------- discipline ---------- */
  const sev = t => /fight|brawl|officer|assault|hands on/i.test(t) ? 3 : /late|caught|lockdown|found your|contraband|shakedown/i.test(t) ? 2 : 1;
  P.hearing = function (tk) {
    const st = this.st, D = st.disc, prior = D.tickets.filter(x => x !== tk && x.done).length, majors = D.tickets.filter(x => x.done && x.lvl >= 3).length;
    const sanction = lvl => {
      tk.done = true; tk.lvl = lvl; const h = 24 * 60, why = [];
      if (lvl >= 1) { D.noComm = Math.max(D.noComm, st.t + h); why.push('no commissary for a day'); }
      if (lvl >= 2) { D.noPhone = Math.max(D.noPhone, st.t + h); D.noRec = Math.max(D.noRec, st.t + h); st.sentence += 240; why.push('no phone or rec for a day', '4 hours on your sentence'); }
      Game.pop();
      if (lvl >= 4 || (lvl >= 3 && majors >= 1)) { Fun.feat('l_adseg'); this.toSeg('adseg', 24, 'Administrative segregation: the board says you are a risk to the pod.'); return; }
      if (lvl >= 3) { this.toSeg('hole', 12, 'Sanction: twelve hours in solitary.'); return; }
      Game.banner('Hearing over. Sanction: ' + why.join(', ') + '.', 'warn', 6);
    };
    Game.push(podMenu('Disciplinary hearing', [
      { label: 'Plead guilty', sub: 'The board goes easier on you.', act: () => sanction(Math.max(1, tk.sev - 1 + (prior >= 2 ? 1 : 0))) },
      { label: 'Plead not guilty', sub: 'Maybe they drop it. Maybe they throw the book.', act: () => { if (Math.random() < 0.35) { tk.done = true; tk.lvl = 0; Game.pop(); Fun.feat('l_hearing'); Game.banner('Charge dismissed. The officer who wrote it does not look at you.', 'star', 5); st.heat = clamp(num(st.heat) + 8, 0, 100); } else sanction(tk.sev + 1 + (prior >= 2 ? 1 : 0)); } },
      { label: 'Say nothing', act: () => sanction(tk.sev + (prior >= 2 ? 1 : 0)) }
    ], { w: 560, text: 'Charge: ' + tk.why + '  Prior tickets: ' + prior + '. A lieutenant, a clipboard, a room with no window.' }));
  };
  P.toSeg = function (kind, hours, why) {
    const st = this.st, cells = PodMap.tiers[7].seg, c = cells[3]; this.cook = null; this.sleeping = false; st.late = null; for (const co of st.cos) co.chase = false;
    for (const k of ['stinger', 'spoon']) delete st.inv[k];
    st.seg = { kind, until: st.t + hours * 60, hours, rec: false }; st.sentence += kind === 'hole' ? hours * 60 / 2 : 0; st.me.t = 7; st.me.x = c.cx; st.me.y = c.cy; this.view = 7; this.fade = 1; st.mood = clamp(st.mood - 10, 0, 100);
    st.flags.hole = num(st.flags.hole) + (kind === 'hole' ? 1 : 0); if (kind === 'hole') Fun.feat('p_hole');
    Game.banner(why + ' (' + hours + ' hours)', 'warn', 6); Snd.sting('bad'); Snd.sfx('thud');
    if (st.pol) Pol.rec(st, kind === 'hole' ? 'You did ' + hours + ' hours in solitary.' : 'You were sent to administrative segregation.', 'coll', 3, null);
    if (!st.segPeople) st.segPeople = [1, 2, 5, 6].map(i => ({ i, name: ['Rook', 'Socks', 'Whisper', 'Deuce'][i % 4], x: cells[i].cx, y: cells[i].cy, ang: Math.PI / 2, skin: 30 + i * 8, hair: 12 + i * 5 }));
  };
  // the old instant hole now takes you to the segregation unit
  P.goHole = function (hours, why) { this.toSeg('hole', hours, why); };
  const leaveSeg = sc => { const st = sc.st, c = sc.myCell(), k = st.seg.kind; st.seg = null; st.me.t = c.t; st.me.x = c.spot.x; st.me.y = c.spot.y; sc.view = c.t; sc.fade = 1; st.heat = Math.min(num(st.heat), 30); Game.banner(k === 'adseg' ? 'Ad-seg review: back to general population. Behave.' : 'A CO opens the door. "Back to the pod."', 'star', 5); };

  /* ---------- health and the infirmary ---------- */
  P.toInf = function (why, hours) { const st = this.st; st.inf = { until: st.t + (hours || 0) * 60 }; st.me.t = 8; st.me.x = 120; st.me.y = 380; this.view = 8; this.fade = 1; Fun.feat('l_nurse'); Game.banner(why, 'warn', 5); };
  const scf = P.scuffle;
  P.scuffle = function (n) { const st = this.st, r0 = st.respect; scf.call(this, n); st.health = clamp(num(st.health, 100) - (st.respect > r0 ? 8 : 22), 0, 100); };
  const jb = P.joinBrawl;
  if (jb) P.joinBrawl = function (c) { jb.call(this, c); this.st.health = clamp(num(this.st.health, 100) - 15, 0, 100); };

  /* ---------- interactions in the new places ---------- */
  const fa = P.findAct;
  P.findAct = function () {
    const st = this.st, me = st.me, ph = this.phase(), T = PodMap.tiers[me.t], ck = podClock(st), D = st.disc || {};
    if (st.seg) {
      const c = PodMap.tiers[7].seg[3];
      if (Math.hypot(me.x - c.cx, me.y - c.cy) < 70) return { label: 'Wait it out', fn: () => this.segMenu() };
      return null;
    }
    const a = fa.call(this);
    let best = a, bd = a ? 30 : 999;
    const cand = (d, act) => { if (d < bd) { bd = d; best = act; } };
    for (const o of T.objs) {
      const d = Math.hypot(o.x - me.x, o.y - me.y); if (d > 60) continue;
      if (o.type === 'gymdoor' && me.t === 1) cand(d - 20, ph.rec && !(D.noRec > st.t) ? { label: 'Go to the gym', fn: () => { me.t = 6; me.x = 700; me.y = 700; this.view = 6; this.fade = 1; Snd.sfx('creak'); } } : { label: D.noRec > st.t ? 'Gym (no rec for you: sanction)' : 'Gym (closed: rec 13:00 and 18:30)', fn: () => Fun.pop('Not now.') });
      if (o.type === 'gymdoor' && me.t === 6) cand(d - 20, { label: 'Back to the dayroom', fn: () => { me.t = 1; me.x = 1240; me.y = 712; this.view = 1; this.fade = 1; } });
      if (o.type === 'hoop') cand(d - 10, { label: 'Shoot around', fn: () => Game.push(this.shootOverlay(null)) });
      if (o.type === 'weights') cand(d - 10, { label: 'Lift weights', hold: 1.4, fn: () => { const k = 'lift' + ck.day; st.day[k] = num(st.day[k]) + 1; if (st.day[k] > 3) return Fun.pop('Your arms are done.'); st.mood = clamp(st.mood + 4, 0, 100); st.respect += 1; st.hunger = clamp(st.hunger - 3, 0, 100); st.health = clamp(num(st.health, 100) + 3, 0, 100); Fun.pop('LIFTED  +4 MOOD  +3 HEALTH', true); Snd.sfx('thud'); } });
      if (o.type === 'fountain') cand(d - 10, { label: 'Drink from the fountain', fn: () => { st.mood = clamp(st.mood + 1, 0, 100); Snd.sfx('splash'); } });
      if (o.type === 'infdoor') cand(d - 10, { label: 'Back to the pod', fn: () => { st.inf = null; me.t = 1; me.x = 160; me.y = 430; this.view = 1; this.fade = 1; } });
      if (o.type === 'nurse') cand(d - 20, { label: 'See the nurse', fn: () => { if (st.day['nurse' + ck.day]) return Game.note('Nurse: "I saw you already today. Rest."', 3); st.day['nurse' + ck.day] = 1; st.health = clamp(num(st.health, 100) + 25, 0, 100); st.mood = clamp(st.mood + 5, 0, 100); Game.note('The nurse checks your eyes, your ribs, your hands. Two pills in a paper cup. "Drink water. Eat something."', 5); Snd.sfx('chime'); } });
      if (o.type === 'bed') cand(d - 10, { label: 'Rest in a bed', fn: () => { st.t += 120; st.health = clamp(num(st.health, 100) + 30, 0, 100); st.mood = clamp(st.mood + 4, 0, 100); Game.note('Two hours on a real mattress. You feel human.', 3.5); } });
    }
    // sick call at the CO desk
    if (me.t === 1 && Math.hypot(140 - me.x, 368 - me.y) < 56 && ph.id === 'open' && num(st.health, 100) < 60) return { label: 'Ask for sick call', fn: () => { const free = num(st.health, 100) < 50; if (!free && st.books < 2) return Game.note('"Sick call is a two-dollar copay." Your books say no.', 3.5); if (!free) st.books -= 2; this.toInf('Sick call. An officer walks you to the infirmary.' + (free ? '' : ' ($2 copay)'), 0); } };
    // basketball: challenge someone on the court
    if (me.t === 6 && a && a.who && st.court.indexOf(a.who.id) >= 0) { const n = a.who; return { label: 'Play ' + short(n) + ' one-on-one', who: n, fn: () => this.oneOnOne(n) }; }
    return best;
  };
  P.segMenu = function () {
    const st = this.st, S = st.seg, left = Math.max(0, Math.ceil((S.until - st.t) / 60)), ck = podClock(st);
    const rows = [
      { label: 'Wait it out', sub: left + ' hours left. Time crawls in here.', act: () => { Game.pop(); this.segWait = true; Game.note('You lie on the slab and count the bricks. Press any key to stop waiting.', 4); } },
      { label: 'Push-ups', sub: '+mood. The only thing that is yours in here.', act: () => { Game.pop(); st.mood = clamp(st.mood + 5, 0, 100); st.hunger = clamp(st.hunger - 3, 0, 100); Fun.pop('PUSH-UPS  +5 MOOD', true); } },
      { label: 'Talk through the vent', sub: 'Someone in the next cell is awake.', act: () => { Game.pop(); const nb = (st.segPeople || [])[1]; Game.note((nb ? nb.name : 'A voice') + ' through the vent: "' + ['First time in the box? Count the meals, not the hours.', 'They turn the light down at night. A little.', 'Do not bang. They like it when you bang. Gives them something to do.', 'I been here nine days. Or eight.'][Math.floor(Math.random() * 4)] + '"', 6); st.mood = clamp(st.mood + 3, 0, 100); } },
      { label: 'Bang on the door', sub: 'They will add it to your file.', act: () => { Game.pop(); Snd.sfx('thud'); st.heat = clamp(num(st.heat) + 10, 0, 100); S.until += 60; Game.note('The slot opens. "One more hour, for the noise." The slot closes.', 4); } }
    ];
    if (S.kind === 'adseg' && !st.day['cage' + ck.day]) rows.push({ label: 'Your hour in the rec cage', sub: 'Ad-seg gets one hour alone in the cage a day.', act: () => { Game.pop(); st.day['cage' + ck.day] = 1; st.me.x = 1220; st.me.y = 400; this.fade = 1; st.mood = clamp(st.mood + 8, 0, 100); setTimeout(() => { if (Game.scene === this && st.seg) { const c = PodMap.tiers[7].seg[3]; st.me.x = c.cx; st.me.y = c.cy; this.fade = 1; } }, 6000); } });
    Game.push(podMenu(S.kind === 'adseg' ? 'Administrative segregation' : 'Solitary', rows, { text: S.kind === 'adseg' ? 'A cell to yourself, all day. Meals through the slot. No phone, no commissary, no pod.' : 'A concrete box, a slot in the door, a light that never goes off.' }));
  };

  /* ---------- basketball ---------- */
  P.shootOverlay = function (vs, done) {
    const st = this.st, sc = this, o = { t: 0, k: 0, dir: 1, shots: 0, made: 0, them: 0, my: !vs || true, res: null, flight: 0, msg: vs ? 'First to 5. You shoot first.' : 'Ten shots. Stop the marker in the bright zone.', zone: 0.16, turn: 'me', over: false,
      update(dt) {
        this.t += dt; const I = Input.menu, press = I.ok || Input.ptr.click || Input.state(['main']).press.interact;
        if (this.flight > 0) { this.flight -= dt; if (this.flight <= 0) this.after(); return; }
        if (this.over) { if (this.t > 0.6 && (press || I.back)) { Game.pop(); if (done) done(this); } return; }
        if (I.back) { Game.pop(); if (done) done(Object.assign(this, { quit: true })); return; }
        if (this.turn === 'them') { this.thinkT = num(this.thinkT) + dt; if (this.thinkT > 0.9) { this.thinkT = 0; const ok = Math.random() < vs.skill; this.res = ok; this.flight = 0.7; this.who = 'them'; } return; }
        this.k += dt * this.dir * (1.1 + this.shots * 0.05); if (this.k > 1) { this.k = 1; this.dir = -1; } if (this.k < 0) { this.k = 0; this.dir = 1; }
        if (press && this.t > 0.3) { const c = 0.62, ok = Math.abs(this.k - c) < this.zone / 2; this.res = ok; this.flight = 0.7; this.who = 'me'; Snd.sfx('swing'); }
      },
      after() {
        if (this.who === 'me') { this.shots++; if (this.res) { this.made++; Snd.sfx('pickup'); } else Snd.sfx('deny'); this.msg = this.res ? 'Swish.' : 'Off the rim.'; }
        else { if (this.res) this.them++; this.msg = vs.name.split(' ')[0] + (this.res ? ' scores.' : ' misses.'); }
        if (vs) { if (this.made >= 5 || this.them >= 5) return this.finish(); this.turn = this.who === 'me' ? 'them' : 'me'; return; }
        if (this.shots >= 10) this.finish();
      },
      finish() { this.over = true; this.t = 0; st.mood = clamp(st.mood + 4 + this.made, 0, 100);
        if (vs) { const won = this.made >= 5; this.msg = won ? 'You win ' + this.made + '-' + this.them + '.' : vs.name.split(' ')[0] + ' wins ' + this.them + '-' + this.made + '.'; if (won) { Fun.feat('l_oneone'); st.respect += 3; vs.resp += 2; } else vs.resp += 1; }
        else { this.msg = this.made + ' of 10.' + (this.made >= 7 ? ' People on the bleachers clap.' : ''); if (this.made >= 7) { Fun.feat('l_swish'); st.respect += 2; } }
        Snd.sting(this.made >= 5 ? 'good' : 'bad');
      },
      render(ctx) {
        ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(0, 0, W, H); const w = 440, h = 300, x = W / 2 - w / 2, y = H / 2 - h / 2;
        ctx.fillStyle = 'rgb(170,120,70)'; ctx.fillRect(x, y, w, h); ctx.fillStyle = 'rgba(0,0,0,0.12)'; for (let i = 0; i < w; i += 22) ctx.fillRect(x + i, y, 1, h); ctx.strokeStyle = '#f3efe6'; ctx.lineWidth = 2; ctx.strokeRect(x + 1, y + 1, w - 2, h - 2);
        // backboard and rim
        ctx.fillStyle = '#f3efe6'; ctx.fillRect(x + w / 2 - 40, y + 26, 80, 46); ctx.strokeStyle = '#d0463c'; ctx.lineWidth = 2; ctx.strokeRect(x + w / 2 - 16, y + 46, 32, 22); ctx.strokeStyle = '#e0602a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(x + w / 2, y + 80, 18, 5, 0, 0, TAU); ctx.stroke();
        // the ball in flight
        if (this.flight > 0) { const k = 1 - this.flight / 0.7, bx = lerp(x + w / 2 + (this.who === 'me' ? 0 : 90), x + w / 2 + (this.res ? 0 : 22), k), by = lerp(y + h - 50, y + 80, k) - Math.sin(k * Math.PI) * 80; ctx.fillStyle = '#e0702a'; ctx.beginPath(); ctx.arc(bx, by, 9, 0, TAU); ctx.fill(); ctx.strokeStyle = '#3a2010'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(bx - 9, by); ctx.lineTo(bx + 9, by); ctx.stroke(); }
        // the meter
        if (this.turn === 'me' && !this.over) { const mx = x + 40, mw = w - 80, my = y + h - 40; ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fillRect(mx, my, mw, 14); ctx.fillStyle = '#e39a45'; ctx.fillRect(mx + mw * (0.62 - this.zone / 2), my, mw * this.zone, 14); ctx.fillStyle = '#fff'; ctx.fillRect(mx + mw * this.k - 2, my - 4, 4, 22); }
        txt(ctx, vs ? 'You ' + this.made + '  ·  ' + vs.name.split(' ')[0] + ' ' + this.them : this.made + ' / ' + this.shots, x + 14, y + 22, 13, G.white, 'left');
        txt(ctx, this.msg, x + w / 2, y + h - 56, 12, G.white, 'center');
        txt(ctx, this.over ? '[E] done' : this.turn === 'me' ? '[E] shoot' : '', x + w - 14, y + 22, 10, G.white, 'right');
      } };
    return o;
  };
  P.oneOnOne = function (n) {
    const st = this.st; if (num(n.anger) >= 2) return Fun.pop(short(n) + ' will not play you.');
    Game.push(podMenu('One-on-one with ' + n.name, [0, 2, 5].map(b => ({ label: b ? 'For ' + b + ' soups' : 'Just for fun', sub: b ? 'Winner takes ' + b * 2 + '.' : 'Bragging rights.', dis: b && podN(st.inv, 'ramen') < b ? 'You need ' + b + ' soups.' : false, act: () => { Game.pop(); if (b) { podAdd(st.inv, 'ramen', -b); } const sk = clamp(0.35 + (n.type === 'joker' ? 0.1 : 0) + (n.role ? 0.1 : 0) + Math.random() * 0.15, 0.3, 0.7); Game.push(this.shootOverlay({ name: n.name, skill: sk }, o => { if (o.quit) { if (b) podAdd(st.inv, 'ramen', b); return; } if (b && o.made >= 5) podAdd(st.inv, 'ramen', b * 2); if (st.pol) Pol.rec(st, (o.made >= 5 ? 'You beat ' : 'You lost to ') + n.name + ' one-on-one in the gym.', n.crew, o.made >= 5 ? 0 : 2, n, o.made >= 5 ? 'you beat him at ball' : 'he beat you at ball'); })); } })), { text: 'Alternate shots, first to five.' }));
  };

  /* ---------- the minds of a hundred people ---------- */
  P.mind = function (n) {
    const st = this.st; n.need = n.need || { hun: 40 + Math.random() * 40, soc: 40 + Math.random() * 40, fun: 40 + Math.random() * 40 };
    if (!n.friends) { const same = st.people.filter(z => z !== n && ((n.crew && z.crew === n.crew) || (z.t === n.t && Math.abs(z.c - n.c) <= 1))); n.friends = []; for (let i = 0; i < 2 && same.length; i++) n.friends.push(same.splice(Math.floor(Math.random() * same.length), 1)[0].id); }
    n.contra = n.contra != null ? n.contra : Math.random() < 0.12; n.skill = 0.3 + Math.random() * 0.4;
  };
  const TALK = ['You hear about the ceasefire?', 'Chow was bad. Even for chow.', 'My lawyer says Thursday.', 'I miss real coffee.', 'Lou is up big this week.', 'They moved my cousin to tier 5.', 'Who has stamps?', 'I had a dream about a sandwich.', 'Quill raised his prices again.', 'Watch Nails today, he is in a mood.'];
  const gossip = (st, n) => { const m = (n.mem || []).filter(x => /^(saw|heard): /.test(x)); if (m.length && Math.random() < 0.6) return 'Did you hear? ' + st.me.name.split(' ')[0] + ' ' + m[m.length - 1].replace(/^(saw|heard): you /, '').replace(/^(saw|heard): /, '') + '.'; return TALK[Math.floor(Math.random() * TALK.length)]; };
  P.think = function (n, ph, ck) {
    const st = this.st, me = st.me, tables = PodMap.tiers[1].objs.filter(o => o.type === 'table'), cell = this.cellOf(n), mk = 'm' + ck.day + (ph.meal || '');
    this.mind(n);
    const opts = [];
    if (ph.meal && n.ate !== mk) opts.push(['chow', 60 + (100 - n.need.hun) * 0.6]);
    if (ph.rec && !(n.role && n.role !== 'lou')) opts.push(['gym', 35 + (n.type === 'joker' || n.type === 'gambler' ? 25 : 0) + (100 - n.need.fun) * 0.3]);
    opts.push(['friend', 20 + (100 - n.need.soc) * 0.5 + (n.type === 'chatty' ? 25 : 0)]);
    opts.push(['cards', (n.crew === 'table' || n.type === 'gambler' ? 35 : 8) + (100 - n.need.fun) * 0.2]);
    opts.push(['cell', n.type === 'quiet' || n.type === 'homesick' ? 34 : 10]);
    opts.push(['tv', 12 + (100 - n.need.fun) * 0.15]); opts.push(['pace', 10]);
    if (n.met && n.resp >= 8 && num(n.anger) < 1 && me.t === n.t && !st.seg && Object.keys(st.inv).length && Math.random() < 0.3) opts.push(['offer', 28]);
    let tot = 0; for (const o of opts) tot += o[1] * o[1]; let r = Math.random() * tot, pick = opts[0][0]; for (const o of opts) { r -= o[1] * o[1]; if (r <= 0) { pick = o[0]; break; } }
    n.plan = pick; n.chat = null; n.goal = 'out'; n.seat = null;
    const seatFree = () => { const taken = {}; for (const z of st.people) if (z.seat) taken[z.seat] = 1; const free = []; tables.forEach(tb => tb.seats.forEach((s, k) => { const key = tb.j + ':' + k; if (!taken[key] && key !== '0:0') free.push({ key, s }); })); return free.length ? free[Math.floor(Math.random() * free.length)] : null; };
    if (pick === 'chow') { st.chowQ = (st.chowQ || []).filter(id => st.people[id].plan === 'chow'); if (st.chowQ.indexOf(n.id) < 0) st.chowQ.push(n.id); const k = st.chowQ.indexOf(n.id); this.route(n, 1, 1010 - k * 22, 446); n.wait = 999; n.mk = mk; return; }
    if (pick === 'gym') { const onCourt = st.court.length < 6 && Math.random() < 0.7; if (onCourt) { st.court.push(n.id); this.route(n, 6, 450 + Math.random() * 500, 200 + Math.random() * 360); } else this.route(n, 6, Math.random() < 0.5 ? 400 + Math.random() * 600 : 160, Math.random() < 0.5 ? 80 : 200 + Math.random() * 360); n.wait = 60 + Math.random() * 40; n.need.fun = Math.min(100, n.need.fun + 30); return; }
    if (pick === 'friend') { const f = (n.friends || []).map(id => st.people[id]).find(z => z && !z.sleeping && z.plan !== 'chow'); if (f) { const t = f.t === 6 && !ph.rec ? 1 : f.t; this.route(n, t, f.x + (Math.random() < 0.5 ? -22 : 22), f.y + 4); n.chat = { with: f.id, at: st.t + 30 + Math.random() * 40 }; n.wait = 50; n.need.soc = Math.min(100, n.need.soc + 35); return; } }
    if (pick === 'cards' || pick === 'friend') { const s = seatFree(); if (s) { n.seat = s.key; this.route(n, 1, s.s[0], s.s[1]); n.wait = 40 + Math.random() * 60; n.need.fun = Math.min(100, n.need.fun + 20); return; } }
    if (pick === 'cell') { this.route(n, cell.t, cell.spot.x + (n.b ? 14 : -14), cell.spot.y); n.wait = 60 + Math.random() * 80; return; }
    if (pick === 'tv') { this.route(n, 1, 1240 + Math.random() * 110, 560 + Math.random() * 110); n.wait = 30 + Math.random() * 40; n.need.fun = Math.min(100, n.need.fun + 15); return; }
    if (pick === 'offer') { const give = Object.keys(n.inv).filter(k => PODI[k] && !PODI[k].contra && n.inv[k] > 0 && PODI[k].v <= 3), want = Object.keys(st.inv).filter(k => PODI[k] && PODI[k].v > 0 && !PODI[k].contra && k !== 'hotwater'); if (give.length && want.length) { const g = give[Math.floor(Math.random() * give.length)], w = want[Math.floor(Math.random() * want.length)], gn = Math.max(1, Math.round(PODI[w].v / Math.max(1, PODI[g].v))); n.offer = { give: g, gn, want: w, until: st.t + 90 }; this.route(n, me.t, me.x + 26, me.y); n.wait = 25; return; } }
    const tt = n.t === 6 ? 1 : n.t; this.route(n, tt, 80 + Math.random() * 1240, Math.random() < 0.5 ? 172 : 590); n.wait = 20 + Math.random() * 40;
  };
  const people = P.people;
  P.people = function (dt, dm, ph) {
    const st = this.st, ck = podClock(st), me = st.me;
    if (ph.id === 'open') for (const n of st.people) {
      if (n.hunt > 0 || (st.pol && st.pol.brawl && (st.pol.brawl.A.indexOf(n.id) >= 0 || st.pol.brawl.B.indexOf(n.id) >= 0))) continue;
      n.need && (n.need.hun -= dm * 0.06, n.need.soc -= dm * 0.05, n.need.fun -= dm * 0.04);
      // keep contraband away from officers
      if (n.contra && !n.path.length) { const co = st.cos.find(c => c.t === n.t && Math.hypot(c.x - n.x, c.y - n.y) < 130); if (co) { this.route(n, n.t, clamp(n.x + (n.x - co.x) * 2, 60, 1340), n.y); n.wait = 15; continue; } }
      if (n.wait - dm <= 0 && !n.path.length) this.think(n, ph, ck);
      if (n.chat && !n.path.length) { const f = st.people[n.chat.with]; if (!f || st.t > n.chat.at) { n.chat = null; n.wait = 0; } else { n.ang = Math.atan2(f.y - n.y, f.x - n.x); n.act = 'idle'; if (n.t === me.t && Math.random() < dt * 0.25 && Math.hypot(n.x - me.x, n.y - me.y) < 360) { say(n, gossip(st, n), 3); if (f.mem && n.mem && n.mem.length) { const g = n.mem[n.mem.length - 1].replace(/^saw: /, 'heard: '); if (f.mem.indexOf(g) < 0) { f.mem.push(g); if (f.mem.length > 4) f.mem.shift(); } } } } }
    }
    // the chow line: the front gets served, everyone shuffles up
    if (ph.meal && st.chowQ && st.chowQ.length) { this.chowT = num(this.chowT) - dt; const f = st.people[st.chowQ[0]]; if (this.chowT <= 0 && f && !f.path.length && f.t === 1 && Math.abs(f.x - 1010) < 30) { this.chowT = 1.4; st.chowQ.shift(); f.ate = f.mk; f.need.hun = 100; f.plan = 'eat'; const tables = PodMap.tiers[1].objs.filter(o => o.type === 'table'), tb = tables[1 + Math.floor(Math.random() * 5)], s = tb.seats[Math.floor(Math.random() * 4)]; this.route(f, 1, s[0], s[1]); f.seat = tb.j + ':' + 9; f.wait = 30; st.chowQ.forEach((id, k) => { const z = st.people[id]; if (z.t === 1) this.route(z, 1, 1010 - k * 22, 446); }); } }
    else if (!ph.meal && st.chowQ && st.chowQ.length) { for (const id of st.chowQ) st.people[id].wait = 0; st.chowQ = []; }
    people.call(this, dt, dm, ph);
    if (!ph.rec && ph.id === 'open') for (const n of st.people) if (n.t === 6 && !n.path.length) { this.route(n, 1, 600 + Math.random() * 300, 600); n.wait = 5; }
    if (!ph.rec) st.court = [];
  };
  // route through the gym door, and to the gym
  P.route = function (n, tt, x, y) {
    const out = []; let ct = n.t, cx = n.x, cy = n.y;
    const go = (t, x1, y1) => { out.push(...PodMap.path(t, cx, cy, x1, y1)); cx = x1; cy = y1; };
    const hop = (t, x1, y1) => { out.push({ tier: t, x: x1, y: y1 }); ct = t; cx = x1; cy = y1; };
    if (ct >= 7 || tt >= 7) { n.path = [{ x, y }]; return; }
    if (ct === 6 && tt !== 6) { go(6, 700, 720); hop(1, 1240, 712); }
    if (tt === 6) { if (ct !== 1 && ct !== 6) { go(ct, 1290, 382); hop(1, 1290, 382); } if (ct !== 6) { go(1, 1240, 720); hop(6, 700, 700); } go(6, x, y); n.path = out; return; }
    if (ct !== tt) { go(ct, 1290, 382); hop(tt, 1290, 382); }
    go(tt, x, y); n.path = out;
  };
  // offers and greetings
  const talk = P.talk;
  P.talk = function (n) {
    const st = this.st; if (n.offer && st.t < n.offer.until && num(st.inv[n.offer.want]) > 0 && num(n.anger) < 2) { const o = n.offer; Game.push(podMenu(n.name + ' has an offer', [
      { label: 'Take it: ' + o.gn + ' ' + PODI[o.give].n + ' for 1 ' + PODI[o.want].n, act: () => { Game.pop(); podAdd(st.inv, o.want, -1); podAdd(n.inv, o.want, 1); podAdd(n.inv, o.give, -o.gn); podAdd(st.inv, o.give, o.gn); n.offer = null; n.resp += 2; st.stats.trades++; Snd.sfx('box'); if (st.pol) Pol.rec(st, 'You took a trade from ' + n.name + '.', n.crew, 2, n, 'you traded fair'); } },
      { label: 'No thanks', act: () => { Game.pop(); n.offer = null; } }, { label: 'Just talk', act: () => { Game.pop(); n.offer = null; talk.call(this, n); } }
    ], { text: '"Saw you had ' + PODI[o.want].n.toLowerCase() + '. I will give you ' + o.gn + ' ' + PODI[o.give].n.toLowerCase() + ' for it."' })); return; }
    return talk.call(this, n);
  };
  // witnesses: the people who saw it remember, and their crews hear about it
  const rec = Pol.rec;
  Pol.rec = function (st, text, crew, d, n, theirs) {
    rec.call(this, st, text, crew, d, n, theirs);
    if (!/^You /.test(text) || !st.people) return; const me = st.me, w = st.people.filter(z => z !== n && z.t === me.t && Math.hypot(z.x - me.x, z.y - me.y) < 240 && z.act !== 'sleep');
    for (const z of w.slice(0, 6)) { z.mem = z.mem || []; z.mem.push('saw: ' + text.replace(/\.$/, '').replace(/^You /, 'you ').toLowerCase()); if (z.mem.length > 4) z.mem.shift(); }
    if (crew && d && w.length) { const extra = d * Math.min(0.5, w.filter(z => z.crew === crew).length * 0.12); st.pol.stand[crew] = clamp(st.pol.stand[crew] + extra, -100, 100); }
  };

  /* ---------- every frame ---------- */
  const up = P.update;
  P.update = function (dt) {
    const st = this.st, t0 = st.t, ph0 = this.phase();
    if (st.seg && this.segWait) { const pr = Input.state(['main']).press; if (Object.keys(pr).some(k => pr[k]) || Input.ptr.click) this.segWait = false; else st.t += dt * POD.RATE * 25; }
    up.call(this, dt); if (Game.scene !== this) return;
    const ph = this.phase(), ck = podClock(st), gm = Math.max(0, st.t - t0), me = st.me, D = st.disc;
    if (!D) return;
    if (st.seg) { st.t += dt * POD.RATE * 2; st.health = clamp(num(st.health, 100) - gm * 1 / 60, 20, 100); if (ph.meal && !st.day['slot' + ck.day + ph.meal]) { st.day['slot' + ck.day + ph.meal] = 1; st.hunger = clamp(st.hunger + 22, 0, 100); Game.note('A tray through the slot. ' + ph.meal + '.', 2.5); } if (st.t >= st.seg.until) { this.segWait = false; leaveSeg(this); } return; }
    // write-ups become tickets and hearings
    const wu = num(st.flags.writeups); if (wu > D.wu) { for (let i = D.wu; i < wu; i++) { const why = (Game.lastWarn || 'Breaking pod rules.').replace(/\s*\(.*\)$/, ''); D.tickets.push({ why, sev: sev(why), day: ck.day, m: ck.m, done: false }); } D.wu = wu; if (!D.hearing) D.hearing = st.t + 90; Game.toast('Written up', 'A hearing in about an hour and a half.', 'warn'); }
    if (D.hearing && st.t >= D.hearing && !Game.ov.length && !this.sleeping && ph.id !== 'lock') { D.hearing = null; const tk = D.tickets.find(x => !x.done); if (tk) { this.hearing(tk); if (D.tickets.some(x => !x.done && x !== tk)) D.hearing = st.t + 60; } }
    // health: hunger wears you down; collapse and wake in the infirmary
    if (st.hunger <= 0) st.health = clamp(num(st.health, 100) - gm * 6 / 60, 0, 100);
    if (num(st.health, 100) < 25 && !st.inf) { st.health = 70; st.hunger = Math.max(st.hunger, 40); this.toInf('You go down hard. You wake up in the infirmary with a drip in your arm.', 6); st.t += 360; }
    if (st.inf && me.t !== 8) st.inf = null;
    // random cell searches
    if (st.searchAt && st.searchAt.length && st.t >= st.searchAt[0] && ph.id === 'open' && !st.search) {
      st.searchAt.shift(); const mine = Math.random() < 0.3, T = PodMap.tiers[mine ? st.cell.t : 2 + Math.floor(Math.random() * 4)], cell = mine ? this.myCell() : T.cells[Math.floor(Math.random() * T.cells.length)], co = st.cos.find(c => c.roam) || st.cos[1];
      st.search = { cell, mine, co, t: 22, phase: 'walk' }; co.chase = true; this.route(co, cell.t, cell.dx, cell.top ? 150 : 610);
      if (mine) { Game.banner('Officers are heading to your cell (' + cell.no + ') for a search!', 'warn', 5); const friend = st.people.find(n => n.resp >= 10 && n.t === me.t && Math.hypot(n.x - me.x, n.y - me.y) < 300); if (friend) say(friend, 'They are hitting your cell! Move your stuff!', 3); }
      else if (me.t === cell.t) Game.note('Officers are tossing cell ' + cell.no + '.', 3);
    }
    if (st.search) { const S = st.search; S.t -= dt; if (S.phase === 'walk' && (!S.co.path.length || S.t < 10)) { S.phase = 'toss'; S.t = Math.min(S.t, 8); S.co.path = []; S.co.chase = false; }
      if (S.t <= 0) { S.co.chase = false; S.co.wait = 10; st.search = null;
        if (S.mine) { const lost = []; const inCell = me.t === S.cell.t && this.inCell(me.x, me.y, S.cell); for (const k of ['stinger', 'spoon']) { if (num(st.stash[k]) && Math.random() < 0.6) { delete st.stash[k]; lost.push(PODI[k].n); } if (inCell && num(st.inv[k])) { delete st.inv[k]; lost.push(PODI[k].n); } } if (lost.length) { st.heat = clamp(num(st.heat) + 12, 0, 100); Game.banner('Cell search. They found your ' + lost.join(' and ') + '. Contraband: written up.', 'warn', 6); st.flags.writeups = num(st.flags.writeups) + 1; } else { st.mood = clamp(st.mood - 3, 0, 100); Game.note('They tossed your cell: mattress flipped, everything on the floor. Nothing found.', 4.5); } }
        else { const who = st.people.find(n => n.ht === S.cell.t && n.c === S.cell.i); if (who && who.contra) { who.contra = false; who.anger = Math.max(num(who.anger), 0); if (me.t === S.cell.t) Game.note('They walk out of ' + S.cell.no + ' with something in a bag. ' + who.name + ' is not happy.', 4); } } } }
    // major lockdown
    if (!st.major && st.majorAt && st.t >= st.majorAt && ph.id === 'open') { st.majorAt = null; const hrs = 3 + Math.floor(Math.random() * 3); st.major = { since: st.t, until: st.t + hrs * 60 }; Game.banner('MAJOR LOCKDOWN. A fight on another unit. Everyone to their cells, now. (' + hrs + ' hours)', 'warn', 7); Snd.sting('bad'); Snd.sfx('bell'); for (const c of st.cos) say(c, 'Lockdown! Cells!', 3); }
    if (st.major && st.t >= st.major.until) { st.major = null; Game.banner('Lockdown lifted. Doors are rolling.', 'star', 4); Snd.sfx('creak'); }
    if (st.major && ph.meal && !st.day['sack' + ck.day + ph.meal] && st.t > st.major.since + 15) { st.day['sack' + ck.day + ph.meal] = 1; st.hunger = clamp(st.hunger + 18, 0, 100); Game.note('Sack lunches through the slot: a bologna sandwich and an apple.', 3); podAdd(st.inv, 'apple', 1); }
    if (st.pol && st.pol.brawl && !st.major && st.pol.brawl.t < 1 && Math.random() < 0.6) { st.majorAt = st.t + 5; }
    // greetings and glares as you pass
    this.greetT = num(this.greetT) - dt; if (this.greetT <= 0 && ph.id === 'open') { this.greetT = 1.2; const n = st.people.find(z => z.t === me.t && z.met && !z.bub && Math.hypot(z.x - me.x, z.y - me.y) < 70 && st.t - num(z.greeted) > 120); if (n) { n.greeted = st.t; const side = st.pol && st.pol.side; say(n, num(n.anger) >= 2 ? ['...', 'Keep walking.', 'I see you.'] : side && n.crew === side ? [CREWS[side].n + '!', 'We good?', 'Got your back.'] : n.resp >= 10 ? ['Hey, ' + me.name.split(' ')[0] + '!', 'There they are.', 'You good?'] : ['Hey.', 'Mm.', 'Sup.'], 2.2); } }
    // offers expire; onlookers crowd a brawl
    for (const n of st.people) { if (n.offer && st.t > n.offer.until) n.offer = null; if (n.offer && n.t === me.t && Math.hypot(n.x - me.x, n.y - me.y) < 60 && !n.bub && !n.offerSaid) { n.offerSaid = true; say(n, 'Psst. Got a deal for you.', 2.5); } }
    const B = st.pol && st.pol.brawl; if (B && !B.crowd) { B.crowd = true; for (const n of st.people) if (n.t === 1 && B.A.indexOf(n.id) < 0 && B.B.indexOf(n.id) < 0 && Math.hypot(n.x - B.x, n.y - B.y) < 500 && Math.random() < 0.6) { const a = Math.random() * TAU; this.route(n, 1, B.x + Math.cos(a) * 110, B.y + Math.sin(a) * 80); n.wait = 20; setTimeout(() => { if (Game.scene === this) say(n, ['Get him!', 'Ohhh!', 'Somebody call it!', 'Break it up! Nah, keep going.'], 2); }, 1500 + Math.random() * 3000); } }
    // the pickup game in the gym
    this.ballTick(dt);
    // the chow line: cutting
    void ph0;
  };
  const fa2 = P.findAct;
  P.findAct = function () { const a = fa2.call(this); if (a && /^Take a tray/.test(a.label)) { const st = this.st, ph = this.phase(), fn = a.fn, me = st.me, q = (st.chowQ || []).map(id => st.people[id]).filter(n => n.t === 1 && Math.abs(n.y - 446) < 30); a.fn = () => { fn(); const extra = Kitchen.tray(ph.meal)[Math.floor(Math.random() * Kitchen.tray(ph.meal).length)]; podAdd(st.inv, extra, 1); this.float('+ ' + PODI[extra].n.replace(/ \(from chow\)/, ''), me.x, me.y - 46); if (q.length >= 2 && me.x > q[q.length - 1].x - 10) { for (const n of q.slice(0, 2)) { n.anger = num(n.anger) + 1; say(n, ['Back of the line!', 'Hey! We were waiting!', 'Line cutter.'], 2.5); } if (st.pol) Pol.rec(st, 'You cut the chow line.', q[0].crew, -3, q[0], 'you cut the line'); } else { st.flags.waited = num(st.flags.waited) + 1; if (st.flags.waited >= 5) Fun.feat('l_line'); } }; } return a; };
  P.ballTick = function (dt) {
    const st = this.st, ph = this.phase(); if (!ph.rec) { st.ball = null; return; }
    const court = (st.court || []).map(id => st.people[id]).filter(n => n.t === 6 && !n.path.length); if (court.length < 2) { st.ball = null; return; }
    const B = st.ball || (st.ball = { holder: court[0].id, x: court[0].x, y: court[0].y, fly: 0, t: 1.2 });
    if (B.fly > 0) { B.fly -= dt; const k = 1 - B.fly / B.dur; B.x = lerp(B.x0, B.tx, k); B.y = lerp(B.y0, B.ty, k); B.z = Math.sin(k * Math.PI) * (B.shot ? 60 : 24); if (B.fly <= 0) { if (B.shot) { const made = Math.random() < 0.45; if (made) st.gymScore[B.side]++; const n = court[Math.floor(Math.random() * court.length)]; B.holder = n.id; if (st.me.t === 6 && made && Math.random() < 0.5) say(st.people[B.from], ['Buckets!', 'Count it!', 'Too easy.'], 1.6); } B.shot = false; } return; }
    const h = st.people[B.holder]; if (!h || h.t !== 6) { B.holder = court[0].id; return; } B.x = h.x + 6; B.y = h.y; B.z = Math.abs(Math.sin(Game.time * 9)) * 8;
    B.t -= dt; if (B.t > 0) return; B.t = 0.9 + Math.random() * 1.2;
    for (const n of court) if (Math.random() < 0.5) { n.path = PodMap.path(6, n.x, n.y, 420 + Math.random() * 560, 170 + Math.random() * 420); }
    if (Math.random() < 0.3) { const side = h.x < 700 ? 0 : 1, hp = side ? { x: 345, y: 380 } : { x: 1055, y: 380 }; Object.assign(B, { shot: true, side: side ? 0 : 1, from: h.id, x0: B.x, y0: B.y, tx: hp.x, ty: hp.y, fly: 0.8, dur: 0.8 }); }
    else { const to = court.filter(n => n !== h)[Math.floor(Math.random() * (court.length - 1))]; Object.assign(B, { shot: false, x0: B.x, y0: B.y, tx: to.x, ty: to.y, fly: 0.45, dur: 0.45, holder: to.id }); }
  };
  // the seg unit and the infirmary keep you out of count trouble; sanctions bite
  const op = P.onPhase;
  P.onPhase = function (a, b, ck) { const st = this.st; if (!(st.seg || st.inf)) return op.call(this, a, b, ck); const rel = st.released; st.released = true; try { return op.call(this, a, b, ck); } finally { st.released = rel; } };
  for (const m of ['shop', 'phone']) { const f = P[m]; P[m] = function () { const D = this.st.disc, k = m === 'shop' ? 'noComm' : 'noPhone'; if (D && D[k] > this.st.t) return Game.note('Sanction: no ' + (m === 'shop' ? 'commissary' : 'phone') + ' for another ' + Math.ceil((D[k] - this.st.t) / 60) + ' hours.', 3.5); return f.apply(this, arguments); }; }
  const solids = P.solids;
  P.solids = function (t) { if (t >= 6) return PodMap.tiers[t].solid; return solids.call(this, t); };

  /* ---------- drawing the new places, the ball, health and sanctions ---------- */
  P.drawArea = function (ctx, t, ph) {
    const st = this.st, tm = Game.time;
    if (t === 6) {
      ctx.fillStyle = '#b07c48'; ctx.fillRect(300, 120, 800, 520); ctx.fillStyle = 'rgba(0,0,0,0.07)'; for (let x = 300; x < 1100; x += 20) ctx.fillRect(x, 120, 1, 520); ctx.fillStyle = 'rgba(255,255,255,0.05)'; ctx.fillRect(300, 120, 800, 260);
      ctx.strokeStyle = '#f3efe6'; ctx.lineWidth = 3; ctx.strokeRect(320, 140, 760, 480); ctx.beginPath(); ctx.moveTo(700, 140); ctx.lineTo(700, 620); ctx.stroke(); ctx.beginPath(); ctx.arc(700, 380, 60, 0, TAU); ctx.stroke();
      for (const s of [0, 1]) { const x = s ? 1080 : 320; ctx.strokeRect(s ? x - 150 : x, 310, 150, 140); ctx.beginPath(); if (s) ctx.arc(x, 380, 220, Math.PI / 2, Math.PI * 1.5); else ctx.arc(x, 380, 220, -Math.PI / 2, Math.PI / 2); ctx.stroke(); }
      ctx.fillStyle = '#5b6066'; ctx.fillRect(300, 20, 800, 50); ctx.fillStyle = '#7d838a'; for (let r = 0; r < 3; r++) ctx.fillRect(300, 24 + r * 16, 800, 6);
      txt(ctx, 'COUNTY  ·  REC', 700, 104, 10, 'rgba(240,240,240,0.5)', 'center', { outline: false });
      for (const [x, y] of [[110, 230], [110, 380], [110, 530]]) { ctx.fillStyle = '#3c4046'; ctx.fillRect(x - 40, y - 10, 80, 20); ctx.fillStyle = '#9aa0a6'; ctx.fillRect(x - 52, y - 3, 104, 6); ctx.fillStyle = '#1c1e22'; ctx.fillRect(x - 56, y - 14, 8, 28); ctx.fillRect(x + 48, y - 14, 8, 28); }
      ctx.fillStyle = '#b9bfc5'; ctx.fillRect(1276, 640, 28, 20); ctx.fillStyle = '#3c4046'; ctx.fillRect(660, 744, 80, 16); txt(ctx, 'DAYROOM', 700, 736, 8, '#e0e0e0', 'center');
      txt(ctx, (st.gymScore || [0, 0])[0] + ' - ' + (st.gymScore || [0, 0])[1], 700, 92, 14, '#f3efe6', 'center');
    } else if (t === 7) {
      ctx.fillStyle = '#4c4f54'; ctx.fillRect(0, 0, POD.MW, POD.MH);
      for (const c of PodMap.tiers[7].seg) { ctx.fillStyle = '#5d6066'; ctx.fillRect(c.x0, 0, 112, 152); ctx.fillStyle = '#878d93'; ctx.fillRect(c.x0 + 8, 12, 34, 70); ctx.fillStyle = '#b9bfc5'; ctx.fillRect(c.x1 - 26, 10, 18, 14); ctx.fillStyle = '#2a2c30'; ctx.fillRect(c.x0 + 46, 148, 20, 4); }
      for (const p of st.segPeople || []) this.drawPerson(ctx, p.x, p.y, p.ang + Math.sin(tm * 0.3 + p.i) * 0.6, { skin: p.skin, hair: p.hair, act: 'idle' });
      ctx.strokeStyle = '#9aa0a6'; ctx.lineWidth = 1; for (let x = 1086; x < 1360; x += 12) { ctx.beginPath(); ctx.moveTo(x, 256); ctx.lineTo(x, 544); ctx.stroke(); }
      txt(ctx, 'SEGREGATION', 600, 250, 12, 'rgba(255,255,255,0.35)', 'center', { outline: false }); txt(ctx, 'REC CAGE', 1220, 240, 9, '#e0e0e0', 'center');
    } else if (t === 8) {
      ctx.fillStyle = '#dfe4e6'; ctx.fillRect(0, 0, POD.MW, POD.MH); ctx.fillStyle = 'rgba(0,0,0,0.05)'; for (let x = 0; x < POD.MW; x += 40) ctx.fillRect(x, 0, 1, POD.MH); for (let y = 0; y < POD.MH; y += 40) ctx.fillRect(0, y, POD.MW, 1);
      for (let i = 0; i < 6; i++) { const x = 300 + i * 160, y = i % 2 ? 640 : 110; ctx.fillStyle = '#9aa7b4'; ctx.fillRect(x - 30, y - 50, 60, 100); ctx.fillStyle = '#f4f6f7'; ctx.fillRect(x - 26, y - 46, 52, 30); ctx.fillStyle = '#b9d0e0'; ctx.fillRect(x - 26, y - 14, 52, 60); ctx.fillStyle = 'rgba(120,160,200,0.35)'; ctx.fillRect(x + 34, y - 50, 4, 100); }
      ctx.fillStyle = '#6a7684'; ctx.fillRect(620, 330, 160, 40); ctx.fillStyle = '#f4f6f7'; ctx.fillRect(630, 336, 40, 24); this.drawPerson(ctx, 700, 395, -Math.PI / 2, { skin: 60, hair: 70, act: 'idle', co: false });
      txt(ctx, 'NURSE', 700, 324, 9, '#3a4048', 'center', { outline: false }); txt(ctx, 'INFIRMARY', 700, 260, 14, 'rgba(60,70,80,0.4)', 'center', { outline: false });
    }
    if (t === 1) { ctx.fillStyle = '#3c4046'; ctx.fillRect(1200, 752, 80, 8); txt(ctx, 'GYM', 1240, 744, 8, ph.rec ? Look_E() : '#c8c8c8', 'center'); }
    if (st.search && st.search.phase === 'toss' && st.search.cell.t === t) { const c = st.search.cell; txt(ctx, 'SEARCH', c.dx, c.top ? 60 : 700, 11, '#ff7a66', 'center'); }
  };
  const rd = P.render;
  P.render = function (ctx) {
    rd.call(this, ctx); const st = this.st, me = st.me, B = st.ball; if (!B || me.t !== 6) return;
    const Z = 1.25, vw = W / Z, vh = H / Z, cx = clamp(me.x - vw / 2, Math.min(0, POD.MW - vw), Math.max(0, POD.MW - vw)), cy = clamp(me.y - vh / 2 - 10, -50, POD.MH - vh + 40), sx = (B.x - cx) * Z, sy = (B.y - cy) * Z, z = num(B.z) * Z;
    ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.beginPath(); ctx.ellipse(sx, sy + 4, 7, 4, 0, 0, TAU); ctx.fill(); ctx.fillStyle = '#e0702a'; ctx.beginPath(); ctx.arc(sx, sy - z, 7, 0, TAU); ctx.fill(); ctx.strokeStyle = '#3a2010'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(sx - 7, sy - z); ctx.lineTo(sx + 7, sy - z); ctx.stroke();
  };
  const hud = P.hud;
  P.hud = function (ctx, st, ph, ck) {
    hud.call(this, ctx, st, ph, ck); const rx = W - 300, h = num(st.health, 100), D = st.disc;
    ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(rx + 66, 66, 144, 5); ctx.fillStyle = h < 35 ? '#d0463c' : '#7fc08a'; ctx.fillRect(rx + 66, 66, 144 * h / 100, 5); txt(ctx, 'Health', rx + 10, 71, 8, G.chalk, 'left', { outline: false, normal: true });
    if (D) { const r = []; if (D.noComm > st.t) r.push('commissary'); if (D.noPhone > st.t) r.push('phone'); if (D.noRec > st.t) r.push('rec'); const open = D.tickets.filter(x => !x.done).length; if (r.length || open) { const s = (r.length ? 'SANCTIONS: no ' + r.join(', no ') : '') + (open ? (r.length ? '   ·   ' : '') + open + ' ticket' + (open > 1 ? 's' : '') + ' pending a hearing' : ''); setFont(ctx, 9); const w = ctx.measureText(s).width + 20; ctx.fillStyle = 'rgba(40,10,10,0.8)'; ctx.fillRect(8, H - 56, w, 20); ctx.fillStyle = '#d0463c'; ctx.fillRect(8, H - 56, 3, 20); txt(ctx, s, 16, H - 42, 9, '#ffb4a8', 'left', { outline: false }); } }
    if (st.seg) { const left = Math.max(0, Math.ceil((st.seg.until - st.t) / 60)); txt(ctx, (st.seg.kind === 'adseg' ? 'AD-SEG' : 'SOLITARY') + ': ' + left + 'h left' + (this.segWait ? '   (waiting)' : ''), W / 2, 156, 14, '#ffb4a8', 'center'); }
  };
})();
function hookLife() { const ban = Game.banner; Game.banner = function (text, kind, d) { if (kind === 'warn') Game.lastWarn = text; return ban.call(this, text, kind, d); }; }
if (DEBUG) window.__life = { podTierName };
