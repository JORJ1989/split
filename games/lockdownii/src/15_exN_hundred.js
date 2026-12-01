/* ==========================================================================
   SECTION 38: RELEASE 2.0 - ONE HUNDRED IMPROVEMENTS
   Numbered to match the list in CHANGELOG.md. Grouped:
     1-14   phones, tablets and the system
     15-26  feedback and the HUD
     27-46  site variety, more of it
     47-92  the Pod
     93-100 settings and records
   ========================================================================== */
const H100 = { fpsT: 0, fpsN: 0, fpsShow: 0, slowT: 0, eased: false, lock: null, hidT: 0, flash: 0, flashCol: '255,255,255', verbPrev: '', verbPulse: 0, away: false };

/* ---------- 1-14: phones, tablets and the system ---------- */
(function () {
  // #1 save the moment the page is hidden (switching apps, locking the phone)
  // #2 pause a game in progress when hidden
  // #3 silence the audio while hidden, bring it back on return
  // #4 keep the screen awake while playing (wake lock), re-taken on return (#5)
  // #6 a "paused while you were away" note on return
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      try { Save.write(); } catch (e) { /* storage may be full */ }
      try { Game.onBlur(); if (Game.name === 'Pod' && Game.scene && !Game.ov.length) Game.scene.pauseMenu(); } catch (e) { /* optional */ }
      try { if (Snd.ctx && Snd.ctx.state === 'running') Snd.ctx.suspend(); } catch (e) { /* optional */ }
      H100.away = true;
    } else {
      try { if (Snd.ctx && Save.s && !Save.s.mute) Snd.ctx.resume(); } catch (e) { /* optional */ }
      H100.wake();
      if (H100.away && Game.ov.length) Game.toast('Paused while you were away', 'Pick up where you left off.', 'clock');
      H100.away = false;
    }
  });
  H100.wake = function () {
    if (!Save.data || Save.s.wake === false || !navigator.wakeLock || document.hidden) return;
    const play = typeof PLAY_SCENES !== 'undefined' && PLAY_SCENES.indexOf(Game.name) >= 0;
    if (play && !this.lock) navigator.wakeLock.request('screen').then(l => { this.lock = l; l.addEventListener('release', () => { this.lock = null; }); }).catch(() => {});
    if (!play && this.lock) { try { this.lock.release(); } catch (e) { /* optional */ } this.lock = null; }
  };
  // #7 Android's back button opens the pause menu instead of leaving the game
  try {
    history.pushState({ ashen: 1 }, '');
    window.addEventListener('popstate', () => {
      history.pushState({ ashen: 1 }, '');
      if (Game.ov.length) { const o = Game.ov[Game.ov.length - 1]; if (o.close) o.close(); else Game.pop(); return; }
      if (Game.scene instanceof PlayScene) Game.scene.openPause(); else if (Game.name === 'Pod') Game.scene.pauseMenu(); else if (Game.name === 'Walk' && Game.scene.openPause) Game.scene.openPause();
    });
  } catch (e) { /* history is optional */ }
})();
H100.tick = function (dt) {
  // #8 frames per second, measured every half second (shown by #96)
  this.fpsT += Game.rdt || dt; this.fpsN++; if (this.fpsT >= 0.5) { this.fpsShow = Math.round(this.fpsN / this.fpsT); this.fpsT = 0; this.fpsN = 0; }
  // #9 on a slow device, ease the heaviest effects once (bloom, film grain) and say so
  const play = typeof PLAY_SCENES !== 'undefined' && PLAY_SCENES.indexOf(Game.name) >= 0;
  if (play && !this.eased && Save.s.autoEase !== false && Save.s.quality === 'high' && this.fpsShow && this.fpsShow < 34) { this.slowT += dt; if (this.slowT > 6) { this.eased = true; Save.s.quality = 'medium'; Save.write(); Game.toast('Effects eased', 'This device was struggling. Quality set to Medium.', 'gear'); } } else this.slowT = Math.max(0, this.slowT - dt);
  this.hidT -= dt; if (this.hidT <= 0) { this.hidT = 2; this.wake(); }
  this.flash = Math.max(0, this.flash - dt * 2.5); this.verbPulse = Math.max(0, this.verbPulse - dt * 2);
  // #10 the touch ACTION button pulses when something new can be done
  if (typeof Touch !== 'undefined' && Touch.verb !== this.verbPrev) { if (Touch.verb !== 'ACT') this.verbPulse = 1; this.verbPrev = Touch.verb; }
};
(function () {
  // #11 a buzz on Android when someone is hurt, #12 a shorter one when you are spotted
  Bus.on('hazardImpact', () => Input.haptic(40)); Bus.on('survivorDown', () => Input.haptic(90)); Bus.on('spotted', () => Input.haptic(25));
  // #13 the touch ACTION button dims when there is nothing to do, and #10 pulses
  const td = Touch.draw;
  Touch.draw = function (ctx) {
    td.call(this, ctx); if (!this.ok()) return; const b = this.btns.find(z => z.id === 'act'); if (!b) return;
    if (this.verb === 'ACT' && !this.held.act) { ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(b.x, b.y, b.s, b.s); }
    if (H100.verbPulse > 0) { const k = H100.verbPulse, e = 6 + (1 - k) * 10; ctx.strokeStyle = 'rgba(227,154,69,' + k + ')'; ctx.lineWidth = 2; ctx.strokeRect(b.x - e, b.y - e, b.s + e * 2, b.s + e * 2); }
  };
  // #14 a long press anywhere outside the pad does not open the browser's menu or select text (iOS)
  document.addEventListener('selectstart', e => { if (e.target && e.target.tagName === 'CANVAS') e.preventDefault(); });
})();

/* ---------- 15-26: feedback and the HUD ---------- */
(function () {
  // #15 a white edge flash when you are spotted, #16 a warm one when someone is hurt
  Bus.on('spotted', () => { if (!Save.s.reduce) { H100.flash = 1; H100.flashCol = '255,255,255'; } });
  Bus.on('hazardImpact', () => { if (!Save.s.reduce) { H100.flash = 1; H100.flashCol = '227,120,60'; } });
  // #17 the banner gets an ember edge and a solid square frame in the Ember look
  // #18 subtitles get an ember edge
  // #19 a frame counter in the corner when asked for (#96)
  H100.hookRender = function () {
  const common = Game.renderCommon;
  Game.renderCommon = function (ctx) {
    if (H100.flash > 0) { const k = H100.flash, g = ctx.createRadialGradient(W / 2, H / 2, H * 0.35, W / 2, H / 2, H * 0.85); g.addColorStop(0, 'rgba(' + H100.flashCol + ',0)'); g.addColorStop(1, 'rgba(' + H100.flashCol + ',' + (0.35 * k) + ')'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); }
    common.call(this, ctx);
    const ember = typeof Look !== 'undefined' && Look.on();
    if (ember && this.bannerS) { const b = this.bannerS; setFont(ctx, 12); const tw = Math.min(620, ctx.measureText(b.text).width + 54), x = W / 2 - tw / 2, y = 92, a = clamp(b.t * 3, 0, 1); ctx.globalAlpha = a; ctx.fillStyle = Look.EMBER; ctx.fillRect(x, y, 4, 28); ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 1; ctx.strokeRect(x + 0.5, y + 0.5, tw - 1, 27); ctx.globalAlpha = 1; }
    if (ember && this.noteS && Save.s.subtitles) { const n = this.noteS, lines = wrapText(ctx, n.text, 560, 11.5), h = lines.length * 16 * textScale() + 14, y = (Input.touch && Input.last === 'touch' && Input.wantControls) ? 124 : H - 6 - h, a = clamp(Math.min(n.t * 5, (n.max - n.t) * 3), 0, 1); ctx.globalAlpha = a; ctx.fillStyle = Look.EMBER; ctx.fillRect(330, y, 4, h); ctx.globalAlpha = 1; }
    if (Save.s.showFps) { const f = H100.fpsShow; ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(W - 58, H - 20, 52, 16); txt(ctx, f + ' FPS', W - 32, H - 8, 9, f < 30 ? '#e39a45' : G.chalk, 'center', { outline: false, fixed: true }); }
  };
  };
  // #20 the journal records which version of a site you went into, #21 and the night's result lines say it
  const fin = SortieScene.prototype.finish;
  SortieScene.prototype.finish = function (o) {
    const L = this.w && this.w.L, v = L && L.variant;
    if (v && !this.over && !(this.p && this.p.jail)) {
      try { Run.log(this.run, 'Went into ' + L.name + ' (' + L.variantName + ').'); } catch (e) { /* optional */ }
      const done = this.p.onDone; this.p.onDone = res => { this.p.onDone = done; if (res && res.lines) res.lines.push('Tonight: ' + L.variantName); done(res); };
      // #22 a record of every version seen, #23 a feat for ten different ones, #24 one for every condition, #25 one for a blackout without being seen
      const d = Fun.d; d.sites = d.sites || {}; const key = L.name + '|' + v.label + '|' + v.conds.slice().sort().join('+'); d.sites[key] = 1;
      d.condSeen = d.condSeen || {}; for (const c of v.conds) d.condSeen[c] = 1;
      if (Object.keys(d.sites).length >= 10) Fun.feat('v_ten');
      if (Object.keys(SITE_CONDS).every(c => d.condSeen[c])) Fun.feat('v_all');
      if (v.conds.indexOf('blackout') >= 0 && !this.w.spotted && !(o && (o.failed || o.late))) Fun.feat('v_dark');
      Save.write();
    }
    return fin.call(this, o);
  };
  // #26 a rare find: an untouched site with a storeroom gets a banner and a feat
  const en = SortieScene.prototype.enter;
  SortieScene.prototype.enter = function (p) {
    en.call(this, p); const v = this.w && this.w.L && this.w.L.variant;
    if (v && v.conds.indexOf('untouched') >= 0 && (v.conds.indexOf('storeroom') >= 0 || v.conds.indexOf('tracks') >= 0)) setTimeout(() => { if (Game.scene === this && !this.over) { Game.toast('A rare find', 'Nobody has touched this place. Take your time.', 'star'); Fun.feat('v_rare'); } }, 2600);
  };
})();
Object.assign(FUN_FEATS, {
  v_ten: { n: 'Never the Same Twice', d: 'Go into ten different versions of the sites.' }, v_all: { n: 'Seen It All', d: 'Go into a site with every condition at least once.' },
  v_dark: { n: 'Lights Out', d: 'Get through a blackout site without being seen.' }, v_rare: { n: 'A Rare Find', d: 'Go into an untouched site with something extra in it.' },
  p_mail: { n: 'Mail Call', d: 'Get a letter in the pod.' }, p_letter: { n: 'Dear Home', d: 'Write a letter home from the pod.' }, p_fit: { n: 'Yard Fit', d: 'Do push-ups on the bench three times.' },
  p_kept: { n: 'Nothing to See', d: 'Keep your contraband through a shakedown.' }, p_spree: { n: 'Big Spender', d: 'Spend $20 at the commissary in one stay.' }, p_host: { n: 'Spread Party', d: 'Cook a spread with two people close by.' },
  p_mop3: { n: 'Clean Tiers', d: 'Finish the mop job twice in one stay.' }, p_title: { n: 'Shot-caller', d: 'Reach 60 respect on the pod.' }
});

/* ---------- 27-46: site variety, more of it ---------- */
Object.assign(SITE_CONDS, {
  rubble: { n: 'Rubble-strewn', d: 'Loose bricks everywhere: plenty to throw for a distraction.' },          // #27
  openplan: { n: 'Open plan', d: 'No doors at all. Nothing between you and anyone.' },                        // #28
  warren: { n: 'Warren', d: 'Doors every few steps, most of them unlocked.' },                                 // #29
  penthouse: { n: 'Penthouse', d: 'The top floor was somebody\'s good flat. The best cupboards are up there.' }, // #30
  drop: { n: 'Smugglers\' drop', d: 'Two crates were left on the ground floor for someone else.' },           // #31
  shanty: { n: 'Shanty', d: 'Two fires and the people who keep them.' },                                     // #32
  traders: { n: 'Night traders', d: 'A few traders work the place after dark.' },                             // #33
  failing: { n: 'Failing power', d: 'Every bulb flickers. Watch the dark moments.' },                         // #34
  ladders: { n: 'Many ways up', d: 'Extra ladders between the floors.' },                                    // #35
  cold: { n: 'Bitter cold', d: 'Broken windows on every floor. A fire would help.' }                         // #36
});
Object.assign(SITE_CLASH, { openplan: ['barricaded', 'warren', 'storeroom'], warren: ['openplan'], failing: ['blackout', 'lamplit'], shanty: ['squatters', 'quiet'], traders: ['quiet'], cold: ['flooded'] });
(function () {
  const sv = siteVariant;
  siteVariant = function (id, seed, o) {
    const v = sv(id, seed, o), r = new RNG(((seed | 0) ^ 0xa11ce) >>> 0);
    // #37 rare nights roll a third condition
    if (v.conds.length === 2 && r.chance(0.12)) { const keys = Object.keys(SITE_CONDS); for (let k = 0; k < 20; k++) { const c = r.pick(keys); if (v.conds.indexOf(c) < 0 && !v.conds.some(x => (SITE_CLASH[x] || []).indexOf(c) >= 0 || (SITE_CLASH[c] || []).indexOf(x) >= 0)) { v.conds.push(c); break; } } }
    return v;
  };
  const b0 = buildSite;
  buildSite = function (id, seed, o) {
    o = o || {}; const v0 = LOCS[id] && id !== 'lockup' && !o.noVariety && Save.s.variety !== false ? siteVariant(id, seed, o) : null;
    if (v0 && v0.conds.indexOf('openplan') >= 0) o = Object.assign({}, o, { noDoors: true });
    const L = b0(id, seed, o), v = L.variant; if (!v) return L;
    const r = new RNG(((seed | 0) ^ 0xb0b) >>> 0), has = c => v.conds.indexOf(c) >= 0, nF = L.floors.length, Gf = nF - 1, w = L.w, q = f => L.floors[f], loc = L.loc || LOCS[id];
    const spot = (f, a, b) => { const z = q(f); a = Math.max(a, z.x0 + 50); b = Math.min(b, z.x1 - 50); if (b <= a) return null; for (let k = 0; k < 30; k++) { const x = Math.round(r.r(a, b)); if (!L.objs.some(t => t.f === f && Math.abs(t.x - x) < 46) && !L.blockers.some(t => t.f === f && Math.abs(t.x - x) < 46) && !L.ladders.some(l => (l.fa === f && Math.abs(l.xa - x) < 50) || (l.fb === f && Math.abs(l.xb - x) < 50))) return x; } return null; };
    if (has('rubble')) for (let k = 0; k < 6; k++) { const f = r.i(0, Gf), x = spot(f, 200, w - 60); if (x != null) L.objs.push({ type: 'brick', x, f }); }
    if (has('warren')) for (let f = 0; f < nF; f++) for (let x = q(f).x0 + 260; x < q(f).x1 - 160; x += 280 + r.i(0, 80)) { const xx = spot(f, x - 40, x + 40); if (xx != null) L.blockers.push({ type: 'door', x: xx, f, open: false, locked: r.chance(0.12) }); }
    if (has('penthouse')) for (const c of L.objs) if (c.type === 'cont' && c.f === 0 && !c.story) { c.items.push(r.w(loc.loot), r.w(loc.loot)); c.rich = true; }
    if (has('drop')) for (let k = 0; k < 2; k++) { const x = spot(Gf, w * 0.3, w - 80); if (x != null) L.objs.push({ type: 'crate', x, f: Gf }); }
    if (has('shanty')) for (let k = 0; k < 2; k++) { const f = k ? r.i(0, Gf) : Gf, x = spot(f, w * 0.25, w - 120); if (x != null) { L.objs.push({ type: 'firebarrel', x, f, lit: true, camp: true }); L.lights.push({ x, f, r: 150, flick: true, bulb: false }); L.npcSpec.push({ type: 'civ', x: x + 60, f, p0: x - 120, p1: x + 120 }); } }
    if (has('traders')) for (let k = 0; k < 3; k++) { const f = r.i(0, Gf), z = q(f), x = Math.round(z.x0 + (z.x1 - z.x0) * r.r(0.3, 0.85)); L.npcSpec.push({ type: 'civ', x, f, p0: Math.max(z.x0 + 30, x - 90), p1: Math.min(z.x1 - 30, x + 90) }); }
    if (has('failing')) for (const li of L.lights) if (li.bulb) li.flick = true;
    if (has('ladders')) for (let i = 0; i < nF - 1; i++) { const a = Math.max(q(i).x0, q(i + 1).x0) + 120, b = Math.min(q(i).x1, q(i + 1).x1) - 120; for (let k = 0; k < 2 && b > a; k++) { const x = Math.round(r.r(a, b)); if (!L.ladders.some(l => Math.abs(l.xa - x) < 90 || Math.abs(l.xb - x) < 90) && !L.blockers.some(t => (t.f === i || t.f === i + 1) && Math.abs(t.x - x) < 50)) L.ladders.push({ xa: x, xb: x, fa: i, fb: i + 1 }); } }
    if (has('cold')) { L.cold = true; const x = spot(Gf, w * 0.4, w * 0.8); if (x != null) { L.objs.push({ type: 'firebarrel', x, f: Gf, lit: true, camp: true }); L.lights.push({ x, f: Gf, r: 140, flick: true, bulb: false }); } }
    L.variantName = variantName(v);
    return L;
  };
  // #38 bitter cold sites chill the people in them a little faster
  const up = SortieScene.prototype.update;
  SortieScene.prototype.update = function (dt) { up.call(this, dt); const L = this.w && this.w.L; if (L && L.cold && !this.over) for (const s of this.w.surv) if (!s.down) s.cold = Math.max(0, num(s.cold) - dt * 0.12); };
})();
// #39 versions now cover nine shapes, 28 conditions (up to three at once), seven loot themes, four interiors, 3-4 floors and widths from 0.72x to 1.4x
// #40 each condition explains itself in the arrival note; #41 shapes are kept for story set pieces; #42 the lockup never varies
// #43 variety is deterministic per seed, so a replayed night is the same place; #44 the same site on another day is a different version
// #45 test/t24.js builds 4800 versions and checks every one; #46 the arrival banner is short enough never to cover the side jobs

/* ---------- 47-92: the Pod ---------- */
(function () {
  const P = PodScene.prototype, has = (inv, k) => podN(inv, k) > 0;
  const titles = r => (r >= 60 ? 'Shot-caller' : r >= 35 ? 'Respected' : r >= 15 ? 'Known' : 'New face');
  // ---- update hooks
  const up = P.update;
  P.update = function (dt) {
    const st = this.st, ck0 = podClock(st), hours0 = Math.floor((st.sentence - st.t) / 60);
    up.call(this, dt);
    if (Game.scene !== this) return;
    const ck = podClock(st), ph = this.phase(), f = st.flags, me = st.me;
    // #47 mail call at 14:00 each day: a letter from your party (+mood, sometimes stamps)
    if (ck.m >= 840 && ck.m < 1000 && !f['mail' + ck.day]) { f['mail' + ck.day] = 1; const run = Game.run, mates = run ? run.surv.filter(s => s.id !== me.id && !s.dead) : [], who = mates.length ? mates[Math.floor(Math.random() * mates.length)].name : 'Your sister'; st.mood = clamp(st.mood + 10, 0, 100); podAdd(st.inv, 'stamps', 2); Game.banner('Mail call. A letter from ' + who + ', and two stamps.', 'star', 5); Snd.sfx('page'); Fun.feat('p_mail'); }
    // #48 visiting hour at 15:00 on day 2: someone comes to see you (+mood, +$5)
    if (ck.day === 2 && ck.m >= 900 && ck.m < 1000 && !f.visit) { f.visit = 1; st.mood = clamp(st.mood + 15, 0, 100); st.books += 5; Game.banner('Visiting hour. Somebody you love sits behind the glass for twenty minutes. $5 on your books.', 'star', 6); Snd.sting('good'); }
    // #49 hunger warnings at 25 and 10
    for (const lv of [25, 10]) if (st.hunger <= lv && !f['hun' + lv + ck.day]) { f['hun' + lv + ck.day] = 1; Game.banner(lv === 10 ? 'You are starving. Eat something, or take a tray at chow.' : 'Your stomach is growling. Chow, or something from your pockets.', 'warn', 4); }
    // #50 low mood says so once a day
    if (st.mood < 20 && !f['low' + ck.day]) { f['low' + ck.day] = 1; Game.note('The walls feel closer today. Call home, play a hand, eat something good.', 5); }
    // #51 sentence milestones: 24 hours, 12 hours, one hour
    const hours = Math.floor((st.sentence - st.t) / 60); for (const m of [24, 12, 1]) if (hours0 >= m && hours < m && !st.released) Game.toast(m + (m === 1 ? ' hour' : ' hours') + ' to go', m === 1 ? 'Almost out.' : 'Keep your head down.', 'clock');
    // #52 a recap each morning
    if (ck.m >= 390 && ck.m < 600 && !f['recap' + ck.day] && (f['recap' + ck.day] = 1)) Game.note('Day ' + ck.day + '. ' + Math.max(0, Math.ceil((st.sentence - st.t) / 60)) + ' hours to go.', 4);
    // #53 a warning from someone who likes you, half an hour before a shakedown roll
    if ((ck.m >= 630 && ck0.m < 630) || (ck.m >= 960 && ck0.m < 960)) { const c = st.people.find(n => n.role === 'cellie'); if ((st.respect >= 20 || (c && c.resp >= 12)) && (has(st.inv, 'stinger') || has(st.inv, 'spoon'))) Game.note((c ? c.name : 'Someone') + ' leans in: "They are tossing cells at count. Put your things in your locker."', 6); }
    // #54 footsteps while you walk
    if (Math.hypot(me.x - (this._lx || me.x), me.y - (this._ly || me.y)) > 0.5) { this._st = num(this._st) - dt; if (this._st <= 0) { this._st = 0.42; Snd.sfx('step', { v: 0.25 }); } } this._lx = me.x; this._ly = me.y;
    // #55 people nearby talk now and then (speech bubbles)
    this._bt = num(this._bt) - dt; if (this._bt <= 0 && ph.id === 'open') { this._bt = 3 + Math.random() * 4; const near = st.people.filter(n => n.t === me.t && Math.hypot(n.x - me.x, n.y - me.y) < 260 && n.act !== 'sleep'); if (near.length) { const n = near[Math.floor(Math.random() * near.length)], pool = (POD_LINES[n.type] || []).concat(POD_LINES.any); n.bub = { text: n.gifted ? 'Hey, ' + me.name.split(' ')[0] + '!' : pool[Math.floor(Math.random() * pool.length)], t: 3.2 }; } }
    for (const n of st.people) if (n.bub) { n.bub.t -= dt; if (n.bub.t <= 0) n.bub = null; }
    // #56 a nudge when Big Lou will play you
    if (st.respect >= 25 && !f.louReady) { f.louReady = 1; Game.toast('Big Lou will play you now', 'Table one, in the dayroom.', 'star'); }
    // #57 Quill restocks each morning
    if (ck.m >= 390 && !f['stock' + ck.day] && (f['stock' + ck.day] = 1)) { const q = st.people.find(n => n.role === 'quill'); if (q) { for (const k of ['ramen', 'coffee', 'stamps', 'honeybun']) podAdd(q.inv, k, 2 + Math.floor(Math.random() * 3)); q.deals = null; } }
    // #58 respect titles, with a feat at the top one
    const t = titles(st.respect); if (t !== f.title) { if (f.title) Game.toast('On the pod you are: ' + t, 'Respect ' + st.respect, 'star'); f.title = t; if (t === 'Shot-caller') Fun.feat('p_title'); }
    // #59 the people you are looking for are marked (#73)
    if (this.seek && !st.people.includes(this.seek)) this.seek = null;
  };
  // ---- more things to do
  const fa = P.findAct;
  P.findAct = function () {
    const a = fa.call(this), st = this.st, me = st.me, ph = this.phase(), T = PodMap.tiers[me.t];
    // #61 push-ups on a bench (+mood, a little hunger, three a day)
    if (!a && ph.id === 'open') for (const o of T.objs) if (o.type === 'bench' && Math.hypot(o.x - me.x, o.y - me.y) < 64) return { label: 'Do push-ups on the bench', hold: 1.2, fn: () => this.pushups() };
    return a;
  };
  P.wash = function () { const st = this.st, ck = podClock(st); if (st.day['wash' + ck.day]) return Fun.pop('Already washed today.'); st.day['wash' + ck.day] = 1; podAdd(st.inv, 'soap', -1); st.mood = clamp(st.mood + 10, 0, 100); Snd.sfx('splash'); Fun.pop('WASHED UP  +10 MOOD', true); };
  P.pushups = function () { const st = this.st, ck = podClock(st), k = 'push' + ck.day; st.day[k] = num(st.day[k]) + 1; if (st.day[k] > 3) return Fun.pop('Your arms say no.'); st.mood = clamp(st.mood + 6, 0, 100); st.hunger = clamp(st.hunger - 4, 0, 100); st.respect += 1; Snd.sfx('thud'); Fun.pop('PUSH-UPS  +6 MOOD', true); st.flags.fit = num(st.flags.fit) + 1; if (st.flags.fit >= 3) Fun.feat('p_fit'); };
  // #60 wash up at your sink with a bar of soap (+mood); #62 write a letter home (a stamp): +mood now, $3 tomorrow; rest an hour
  const bk = P.bunk;
  P.bunk = function () {
    bk.call(this); const m = Game.ov[Game.ov.length - 1], st = this.st; if (!m || !m.rows) return; const ck = podClock(st);
    m.rows.push(
      { label: 'Wash up at the sink', sub: has(st.inv, 'soap') ? 'Uses a bar of soap. +10 mood.' : 'You need soap (commissary, $1).', dis: !has(st.inv, 'soap') ? 'No soap.' : st.day['wash' + ck.day] ? 'Already washed today.' : false, act: () => { Game.pop(); this.wash(); } },
      { label: 'Write a letter home', sub: has(st.inv, 'stamps') ? 'Costs a stamp. Someone will write back.' : 'You need a stamp.', dis: has(st.inv, 'stamps') ? (st.day['letter' + ck.day] ? 'One letter a day.' : false) : 'No stamps.', act: () => { Game.pop(); podAdd(st.inv, 'stamps', -1); st.day['letter' + ck.day] = 1; st.flags.reply = ck.day + 1; st.flags.replied = 0; st.mood = clamp(st.mood + 8, 0, 100); Snd.sfx('page'); Game.note('You write two pages and fold them small. It helps more than you expected.', 4); Fun.feat('p_letter'); } },
      { label: 'Rest an hour', sub: 'Lie on your bunk and let the clock move.', act: () => { Game.pop(); st.t += 60; st.mood = clamp(st.mood + 3, 0, 100); Game.note('An hour goes by, slowly.', 2.5); } });
  };
  // the reply to a letter (#62)
  const up3 = P.update;
  P.update = function (dt) { up3.call(this, dt); const st = this.st, ck = podClock(st); if (st.flags.reply && ck.day >= st.flags.reply && ck.m >= 600 && !st.flags.replied) { st.flags.replied = 1; st.books += 3; Game.banner('A reply to your letter, with $3 folded inside.', 'star', 5); } };
  // #63 contraband in your locker is safer: a shakedown finds it only sometimes; #64 a feat for keeping it
  P.shakedown = function (ck) {
    const st = this.st; if (st.flags['shk' + ck.day] || Math.random() > 0.4) return; st.flags['shk' + ck.day] = 1;
    const lost = []; let kept = false;
    for (const k of ['stinger', 'spoon']) { if (podN(st.inv, k)) { lost.push(PODI[k].n); delete st.inv[k]; } if (podN(st.stash, k)) { if (Math.random() < 0.4) { lost.push(PODI[k].n); delete st.stash[k]; } else kept = true; } }
    if (lost.length) { st.mood = Math.max(0, st.mood - 8); st.respect += 2; st.flags.writeups = num(st.flags.writeups) + 1; st.flags.noshop = ck.day; Game.banner('Shakedown. They found your ' + lost.join(' and ') + '. A write-up, and no commissary for the rest of the day.', 'warn', 6); Snd.sting('bad'); }
    else Game.note(kept ? 'Shakedown. They toss the cell and walk right past your locker.' : 'Shakedown on your tier. They find nothing worth taking.', 4);
    if (kept && !lost.length) Fun.feat('p_kept');
  };
  // #65 a write-up costs you the commissary for the rest of that day
  const sh = P.shop;
  P.shop = function () { const st = this.st, ck = podClock(st); if (st.flags.noshop === ck.day) return Game.note('"Not today. You got written up." The shutter stays down for you.', 3.5); return sh.call(this); };
  // #66 a running total of what you spent, #67 a feat for spending $20
  const sh2 = P.shop;
  P.shop = function () { const st = this.st, b0 = st.books; sh2.call(this); const m = Game.ov[Game.ov.length - 1]; if (!m || !m.close) return; const c = m.close; m.close = function () { const spent = b0 - st.books; if (spent > 0) { st.flags.spent = num(st.flags.spent) + spent; Fun.pop('SPENT $' + spent); if (st.flags.spent >= 20) Fun.feat('p_spree'); } return c.call(this); }; };
  // #68 the stinger can short out (one cook in eight): sparks, and it is gone
  const ckd = P.cooked;
  P.cooked = function () {
    const st = this.st, c = this.cook, stinger = c && c.stinger; ckd.call(this);
    if (stinger && Math.random() < 0.125) { podAdd(st.inv, 'stinger', -1); Snd.sfx('crackle'); Game.banner('The stinger pops and smokes. That was its last cook.', 'warn', 4); }
    // #69 cook a spread with two or more people close by: they each like you more
    const near = st.people.filter(n => n.t === st.me.t && Math.hypot(n.x - st.me.x, n.y - st.me.y) < 110);
    if (c && c.r.id === 'spread' && near.length >= 2) { for (const n of near) n.resp += 3; st.respect += near.length; Fun.pop('SPREAD PARTY  +' + near.length + ' RESPECT', true); Fun.feat('p_host'); }
  };
  // #70 the phone lets you choose who to call, each with a different answer
  P.phone = function () {
    const st = this.st, ck = podClock(st); if (this.phase().id !== 'open') return Fun.pop('Phones are off during count.'); if (st.day['ph' + ck.day]) return Fun.pop('One call a day.');
    const run = Game.run, mates = run ? run.surv.filter(s => s.id !== st.me.id && !s.dead).slice(0, 6) : [];
    const call = (name, amt, line) => { Game.pop(); st.day['ph' + ck.day] = 1; st.books += amt; st.mood = clamp(st.mood + 12, 0, 100); Snd.sfx('chime'); Game.note(name + ': "' + line + '" ' + (amt ? name + ' puts $' + amt + ' on your books.' : ''), 7); if (amt) Fun.pop('+$' + amt + ' ON YOUR BOOKS', true); };
    const lines = ['We are all still here. Hold on.', 'The soup is thinner without you. Come home.', 'I fixed the door. It still sticks.', 'Toby drew you a picture. It is mostly orange.', 'Do not let them see you are scared.', 'We counted. Forty hours. We can do forty hours.'];
    const rows = mates.map((s, i) => ({ label: 'Call ' + s.name, sub: s.d && s.d.role ? s.d.role : '', act: () => call(s.name, 7 + ((s.name.length * 3 + ck.day) % 7), lines[(i + ck.day) % lines.length]) }));
    if (!rows.length) rows.push({ label: 'Call your sister', act: () => call('Your sister', 9, lines[0]) });
    Game.push(podMenu('The phone', rows, { text: 'One call a day, free. Who do you want to hear?' }));
  };
  // #71 trade rows say whether a deal is good, fair or steep
  const tr = P.trade;
  P.trade = function (n) {
    tr.call(this, n); const m = Game.ov[Game.ov.length - 1]; if (!m || !m.rows) return; const base = m.update;
    m.update = function (dt) { base.call(this, dt); for (const r of this.rows) { if (r.head || r._q) continue; const mm = /Get (\d+) (.+?)  for  (\d+) (.+)$/.exec(r.label); if (!mm) continue; const g = Object.keys(PODI).find(k => PODI[k].n === mm[2]), w2 = Object.keys(PODI).find(k => PODI[k].n === mm[4]); if (!g || !w2 || !PODI[w2].v) continue; const ratio = PODI[g].v * +mm[1] / (PODI[w2].v * +mm[3]); r.right = ratio >= 1 ? 'GOOD' : ratio >= 0.78 ? 'FAIR' : 'STEEP'; r._q = 1; } };
  };
  // #72 gifts are remembered: people you gave to greet you (#55) and give a little better trades
  const gf = P.gift;
  P.gift = function (n) { gf.call(this, n); n.gifted = true; };
  // #73 find someone: pick a person in your pockets list and an arrow points the way
  const pk = P.pockets;
  P.pockets = function () {
    pk.call(this); const m = Game.ov[Game.ov.length - 1], sc = this; if (!m || !m.rows) return; const base = m.update;
    m.update = function (dt) { base.call(this, dt); for (const r of this.rows) { if (r.head || r._f) continue; const n = sc.st.people.find(p => p.met && p.name === r.label); if (n) { r._f = 1; r.sub = (r.sub || '') + '  ·  now on tier ' + n.t + '  ·  [E] to find'; r.act = () => { sc.seek = n; Game.pop(); Fun.pop('Looking for ' + n.name.split(' ')[0]); }; } } };
  };
  // #74 pockets are sorted with the most valuable things first
  const pk2 = P.pockets;
  P.pockets = function () { const st = this.st, inv = st.inv, sorted = {}; Object.keys(inv).sort((a, b) => PODI[b].v * inv[b] - PODI[a].v * inv[a]).forEach(k => { sorted[k] = inv[k]; }); st.inv = sorted; return pk2.call(this); };
  // #75 a chow tray that changes with the meal and the day
  const trays = { Breakfast: ['Oatmeal and a carton of milk.', 'Powdered eggs and toast.', 'Grits and a boiled egg.'], Lunch: ['Bologna sandwich and an apple.', 'Beans and cornbread.', 'Soup and crackers.'], Dinner: ['Chili mac and green beans.', 'Rice, beans and something brown.', 'Meatloaf, potatoes, and a cookie.'] };
  const fa2 = P.findAct;
  P.findAct = function () { const a = fa2.call(this); if (a && /^Take a tray/.test(a.label)) { const ph = this.phase(), ck = podClock(this.st), fn = a.fn, me = this.st.me; a.fn = () => { fn(); this.fl.pop(); this.float(trays[ph.meal][(ck.day + ck.m) % 3] + ' +hunger', me.x, me.y - 30); }; } return a; };
  // #76 the mop job shows how many spills are left in the HUD, #77 and an arrow to the nearest one
  // #78 an arrow to your cell when count or lockdown is coming, #79 and to someone you are looking for (#73)
  // #80 a minimap of the tier: walls, cells, stairs, you, the officers
  const hud = P.hud;
  P.hud = function (ctx, st, ph, ck) {
    hud.call(this, ctx, st, ph, ck);
    const me = st.me, T = PodMap.tiers[me.t], E = Look_E();
    if (Save.s.podMap !== false) {
      const mw = 140, mh = 76, k = mw / POD.MW;
      const x0 = W - 228 - 72, y0 = 92; ctx.fillStyle = 'rgba(14,15,17,0.88)'; ctx.fillRect(x0 - 4, y0 - 4, mw + 8, mh + 8); ctx.strokeStyle = 'rgba(255,255,255,0.18)'; ctx.strokeRect(x0 - 3.5, y0 - 3.5, mw + 7, mh + 7);
      ctx.fillStyle = 'rgba(200,200,200,0.25)'; for (const q of T.solid) if (q.x >= 0 && q.y >= 0 && q.x < POD.MW && q.y < POD.MH) ctx.fillRect(x0 + q.x * k, y0 + q.y * k * (mh / (POD.MH * k)), Math.max(1, q.w * k), Math.max(1, q.h * k * (mh / (POD.MH * k))));
      const sy = mh / POD.MH; const pt = (x, y, c, s) => { ctx.fillStyle = c; ctx.fillRect(x0 + x * k - s / 2, y0 + y * sy - s / 2, s, s); };
      if (me.t === st.cell.t) { const c = this.myCell(); ctx.strokeStyle = E; ctx.strokeRect(x0 + c.x0 * k, y0 + c.y0 * sy, (c.x1 - c.x0) * k, (c.y1 - c.y0) * sy); }
      for (const o of T.objs) if (o.type === 'up' || o.type === 'down') pt(o.x, o.y, 'rgba(255,255,255,0.6)', 4);
      for (const c of st.cos) if (c.t === me.t) pt(c.x, c.y, '#7d9cd6', 3);
      if (st.mop) for (const s2 of st.mop.spots) if (!s2.done && s2.t === me.t) pt(s2.x, s2.y, '#9fd0ff', 3);
      if (this.seek && this.seek.t === me.t) pt(this.seek.x, this.seek.y, '#ffffff', 4);
      pt(me.x, me.y, E, 5);
      txt(ctx, 'TIER ' + me.t + (me.t !== st.cell.t ? '  ·  YOUR CELL: T' + st.cell.t : ''), x0, y0 + mh + 14, 8, G.dust, 'left', { outline: false });
    }
    // the respect title under the stats (#58)
    txt(ctx, titles(st.respect).toUpperCase(), W - 82, 100, 8, E, 'right', { outline: false });
    if (st.mop) { const left = st.mop.spots.filter(s2 => !s2.done).length; txt(ctx, 'MOP JOB: ' + left + ' spill' + (left === 1 ? '' : 's') + ' left', W / 2, H - 100, 10, '#9fd0ff', 'center'); }
    // arrows at the edge of the screen
    const arrow = (tx, ty, ttier, label) => {
      const Z = 1.25, vw = W / Z, vh = H / Z, cx = clamp(me.x - vw / 2, Math.min(0, POD.MW - vw), Math.max(0, POD.MW - vw)), cy = clamp(me.y - vh / 2 - 10, -50, POD.MH - vh + 40);
      let sx, sy2; if (ttier !== me.t) { const o = T.objs.find(z => z.type === (ttier > me.t ? 'up' : 'down')); if (!o) return; tx = o.x; ty = o.y; label += ttier > me.t ? ' (up)' : ' (down)'; }
      sx = (tx - cx) * Z; sy2 = (ty - cy) * Z; if (sx > 30 && sx < W - 30 && sy2 > 100 && sy2 < H - 60) return;
      const ax = clamp(sx, 40, W - 40), ay = clamp(sy2, 110, H - 70), ang = Math.atan2(sy2 - H / 2, sx - W / 2);
      ctx.save(); ctx.translate(ax, ay); ctx.rotate(ang); ctx.fillStyle = E; ctx.beginPath(); ctx.moveTo(14, 0); ctx.lineTo(-8, -9); ctx.lineTo(-8, 9); ctx.fill(); ctx.restore();
      txt(ctx, label, clamp(ax, 70, W - 70), ay + (ay > H / 2 ? -16 : 24), 8.5, G.white, 'center');
    };
    const soon = ph.soon || ph.grace || (ph.id === 'lock' && !ph.locked);
    if (soon && !st.released) { const c = this.myCell(); if (!(me.t === c.t && this.inCell(me.x, me.y, c))) arrow(c.spot.x, c.spot.y, c.t, 'YOUR CELL'); }
    if (st.mop && !soon) { const sp = st.mop.spots.filter(s2 => !s2.done).sort((a, b) => (a.t === me.t ? 0 : 1) - (b.t === me.t ? 0 : 1) || Math.hypot(a.x - me.x, a.y - me.y) - Math.hypot(b.x - me.x, b.y - me.y))[0]; if (sp) arrow(sp.x, sp.y, sp.t, 'SPILL'); }
    if (this.seek && !soon) arrow(this.seek.x, this.seek.y, this.seek.t, this.seek.name.split(' ')[0].toUpperCase());
    if (st.released) { const o = { x: 20, y: 390 }; arrow(o.x, o.y, 1, 'WAY OUT'); }
    // #81 a daily to-do list for your first day, ticked off as you go
    if (Save.s.podTodo !== false && podClock(st).day <= 2 && !this.sleeping) {
      const f = st.flags, d = st.stats, list = [['Call home', Object.keys(st.day).some(k => /^ph/.test(k))], ['Buy at the commissary', num(f.spent) > 0 || st.books < 0], ['Cook in your cell', d.cooked > 0], ['Meet three people', d.met >= 3], ['Play a game of War', d.warW + d.warL > 0]];
      if (!list.every(z => z[1])) { const x = 8, y = 94; ctx.fillStyle = 'rgba(14,15,17,0.85)'; ctx.fillRect(x, y, 170, 18 + list.length * 14); ctx.fillStyle = E; ctx.fillRect(x, y, 3, 18 + list.length * 14); txt(ctx, 'FIRST DAY', x + 10, y + 13, 8.5, G.dust, 'left', { outline: false }); list.forEach(([l, done], i) => { ctx.strokeStyle = done ? E : 'rgba(255,255,255,0.5)'; ctx.strokeRect(x + 10.5, y + 20.5 + i * 14, 8, 8); if (done) { ctx.fillStyle = E; ctx.fillRect(x + 12, y + 22 + i * 14, 5, 5); } txt(ctx, l, x + 24, y + 28 + i * 14, 9, done ? G.fog : G.bone, 'left', { outline: false, normal: true }); }); }
    }
  };
  // #82 speech bubbles drawn over the people who speak (#55); #83 sleepers breathe out a slow "z"
  const rd = P.render;
  P.render = function (ctx) {
    rd.call(this, ctx);
    const st = this.st, me = st.me, Z = 1.25, vw = W / Z, vh = H / Z, cx = clamp(me.x - vw / 2, Math.min(0, POD.MW - vw), Math.max(0, POD.MW - vw)), cy = clamp(me.y - vh / 2 - 10, -50, POD.MH - vh + 40);
    for (const n of st.people) {
      if (n.t !== me.t) continue; const sx = (n.x - cx) * Z, sy = (n.y - cy) * Z; if (sx < -40 || sx > W + 40 || sy < 40 || sy > H + 20) continue;
      if (n.bub) UI.bubble(ctx, n.bub.text, sx, sy - 22, clamp(n.bub.t * 2, 0, 1));
      else if (n.act === 'sleep' && !Save.s.reduce && Math.sin(Game.time * 1.3 + n.id) > 0.6) txt(ctx, 'z', sx + 10, sy - 10 - (Game.time * 6 + n.id) % 10, 9, 'rgba(220,225,255,0.7)', 'left', { fixed: true });
      // #84 people who like you have a small mark
      if (n.resp >= 12 && n.met) { ctx.fillStyle = 'rgba(227,154,69,0.8)'; ctx.fillRect(sx - 2, sy + 15, 4, 4); }
    }
  };
  // #85 COs walk the tiers with torches at night
  const rd2 = P.render;
  P.render = function (ctx) {
    rd2.call(this, ctx); const st = this.st, ph = this.phase(); if (ph.id !== 'lock') return;
    const me = st.me, Z = 1.25, vw = W / Z, vh = H / Z, cx = clamp(me.x - vw / 2, Math.min(0, POD.MW - vw), Math.max(0, POD.MW - vw)), cy = clamp(me.y - vh / 2 - 10, -50, POD.MH - vh + 40);
    ctx.save(); ctx.globalCompositeOperation = 'screen';
    for (const c of st.cos) { if (c.t !== me.t) continue; const sx = (c.x - cx) * Z, sy = (c.y - cy) * Z, a = c.ang || 0, L = 120; const g = ctx.createRadialGradient(sx, sy, 0, sx, sy, L); g.addColorStop(0, 'rgba(255,245,215,0.35)'); g.addColorStop(1, 'rgba(255,245,215,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(sx, sy); ctx.arc(sx, sy, L, a - 0.45, a + 0.45); ctx.closePath(); ctx.fill(); }
    ctx.restore();
  };
  // #86 the release card shows your pod title
  const ro = releaseOverlay;
  releaseOverlay = function (st, done) { const o = ro(st, done), r = o.render; o.render = function (ctx) { r.call(this, ctx); const w = 560, h = 410, x = W / 2 - w / 2, y = H / 2 - h / 2 - 6; txt(ctx, 'Known on the pod as: ' + titles(st.respect), x + w - 40, y + 110, 11, '#a0602a', 'right', { outline: false }); }; return o; };
  // #87 stats carry over: total War wins, people met and dishes cooked across every stay
  const pf = podFinish;
  podFinish = function (st, p, esc) { try { Fun.count('podWar', st.stats.warW); Fun.count('podMet', st.stats.met); Fun.count('podCook', st.stats.cooked); Fun.count('podStays'); Save.write(); } catch (e) { /* optional */ } return pf(st, p, esc); };
  // #88 a feat for finishing the mop job twice in one stay
  const mp = P.mopped;
  P.mopped = function (s) { const st = this.st, before = st.stats.mopped; mp.call(this, s); if (st.stats.mopped > before && st.stats.mopped >= 2) Fun.feat('p_mop3'); };
  // #89 War: a second win in a row earns extra respect
  const wo = warOverlay;
  warOverlay = function (sc, n, stake) {
    const o = wo(sc, n, stake), end = o.end;
    o.end = function (w) { end.call(this, w); const st = sc.st; if (w === 0) { st.flags.streak = num(st.flags.streak) + 1; if (st.flags.streak >= 2) { st.respect += 3; this.msg += '  Two in a row: +3 respect.'; } } else st.flags.streak = 0; };
    return o;
  };
  // #90 the pause menu shows your pod title and money, #91 and the time to the next count
  const pm = P.pauseMenu;
  P.pauseMenu = function () { pm.call(this); const m = Game.ov[Game.ov.length - 1]; if (!m) return; const st = this.st, ck = podClock(st), nxt = [660, 990, 1320].find(x => x > ck.m); m.title = 'Paused  ·  ' + titles(st.respect) + '  ·  $' + st.books + (nxt ? '  ·  count at ' + hhmm(nxt) : ''); };
  // #92 the pod's clock can run slower or faster (Settings)
  const rate = () => ({ slow: 3, normal: 5, fast: 8 })[Save.s.podSpeed || 'normal'] || 5;
  Object.defineProperty(POD, 'RATE', { get: rate, configurable: true });
})();

/* ---------- 93-100: settings and records ---------- */
function hookHundred() {
  H100.hookRender();
  const upd = Game.update;
  Game.update = function (dt) { H100.tick(dt); return upd.call(this, dt); };
  const si = settingsItems;
  settingsItems = function () {
    const a = si.apply(this, arguments), s = Save.s, sv = () => Save.write();
    a.push({ type: 'head', label: 'THE POD' },
      { type: 'choice', label: 'Pod clock', choices: ['slow', 'normal', 'fast'], get: () => s.podSpeed || 'normal', set: v => { s.podSpeed = v; sv(); }, fmt: v => ({ slow: 'Slow', normal: 'Normal', fast: 'Fast' })[v], sub: 'How quickly the 48 hours pass. Slow gives more time to meet people.' },   // #93
      { type: 'toggle', label: 'Pod minimap', get: () => s.podMap !== false, set: v => { s.podMap = v; sv(); }, sub: 'A small map of the tier you are on.' },                                                                          // #94
      { type: 'toggle', label: 'First-day checklist', get: () => s.podTodo !== false, set: v => { s.podTodo = v; sv(); }, sub: 'Five things to try on your first day, ticked off as you do them.' },                                 // #95
      { type: 'head', label: 'SYSTEM' },
      { type: 'toggle', label: 'Show frames per second', get: () => !!s.showFps, set: v => { s.showFps = v; sv(); }, sub: 'A small counter in the corner.' },                                                                      // #96
      { type: 'toggle', label: 'Keep the screen awake', get: () => s.wake !== false, set: v => { s.wake = v; sv(); }, sub: 'On phones and tablets, the screen will not dim while you play.' },                                     // #97
      { type: 'toggle', label: 'Ease effects on slow devices', get: () => s.autoEase !== false, set: v => { s.autoEase = v; sv(); }, sub: 'If the game runs slowly for a few seconds, quality drops to Medium once.' });             // #98
    return a;
  };
  // #99 the Feats and Renown screen lists the new feats (they live in the same table)
  // #100 the pod's records: stays, War wins, people met and dishes cooked across every stay, shown on release
  const ro = releaseOverlay;
  releaseOverlay = function (st, done) { const o = ro(st, done), r = o.render; o.render = function (ctx) { r.call(this, ctx); const d = Fun.d.n || {}, x = W / 2 - 280, y = H / 2 - 211; txt(ctx, 'All stays: ' + (num(d.podStays) + 1) + '   War wins: ' + (num(d.podWar) + st.stats.warW) + '   People met: ' + (num(d.podMet) + st.stats.met), x + 280, y + 226, 9.5, G.iron, 'center', { outline: false, normal: true }); }; return o; };
}
if (DEBUG) window.__h100 = H100;
