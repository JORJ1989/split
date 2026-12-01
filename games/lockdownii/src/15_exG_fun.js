/* ==========================================================================
   SECTION 31: RELEASE 1.6 - THE FUN LAYER
   Something to chase in every mode, and more feel in every action.
   - Streaks: chain searches, close calls, lures, escapes and good deeds.
     Every action scores more the longer the chain runs; milestones pay out
     lucky finds and borrowed time. Being spotted or hurt breaks the chain.
   - Jackpot caches (a glint gives them away), mid-night events (supply
     drops, distant shelling, a second wind) and photo finishes at dawn.
   - A graded stamp (S to D) after every sortie and night at home, with a
     best score kept per site and per mode.
   - Home days: "spark" moments, where a neighbour is up to something and
     anyone else can join in for morale.
   - Hot Meal and Ledger Winter: a fortune card to turn over most mornings.
   - The Long Walk: a run timer, a ghost of your best run, medals per level,
     star chains, and a quicker get-up after a fall.
   - Renown: experience from everything above, 20 levels with titles,
     and 24 feats, all under "Feats and Renown".
   - Settings > Arcade extras switches the whole layer off.
   UI rule for this layer: square corners only.
   ========================================================================== */
const FUN_FEATS = {
  roll: { n: 'On a Roll', d: 'Reach a streak of 5.' },
  untouch: { n: 'Untouchable', d: 'Reach a streak of 10.' },
  legend: { n: 'Greywater Legend', d: 'Reach a streak of 15.' },
  lucky: { n: 'Lucky Break', d: 'Earn a lucky find from a streak.' },
  jackpot: { n: 'Jackpot', d: 'Open a jackpot cache.' },
  magpie: { n: "Magpie's Envy", d: 'Open 10 jackpot caches.' },
  drop: { n: 'Special Delivery', d: 'Search a supply drop.' },
  photo: { n: 'Photo Finish', d: 'Get home with under ten seconds to dawn.' },
  rankS: { n: 'Ghost of Greywater', d: 'Earn an S on a sortie.' },
  steady: { n: 'Steady Hands', d: 'Earn five sorties graded A or better.' },
  homeS: { n: 'Night Owl', d: 'Earn an S on a night at home.' },
  best: { n: 'Personal Best', d: 'Beat your best score on a site or mode.' },
  spark: { n: 'Bright Spot', d: 'Join in a spark moment at home.' },
  hearth: { n: 'Warm Hearth', d: 'Join in 15 spark moments.' },
  card: { n: 'Card Sharp', d: 'Turn over a fortune card.' },
  gold: { n: 'Gold Star', d: 'Win a gold medal on The Long Walk.' },
  gold10: { n: 'Constellation', d: 'Win 10 gold medals on The Long Walk.' },
  chain: { n: 'Shooting Star', d: 'Chain 5 paper stars on The Long Walk.' },
  ghost: { n: 'Faster Than Yesterday', d: 'Beat your own ghost on The Long Walk.' },
  shell: { n: 'Cover of Noise', d: 'Live through a night of distant shelling.' },
  wind: { n: 'Second Wind', d: 'Catch a second wind out on a sortie.' },
  r5: { n: 'Known on the Landing', d: 'Reach renown level 5.' },
  r10: { n: 'Known on the Street', d: 'Reach renown level 10.' },
  r20: { n: 'Known in Greywater', d: 'Reach renown level 20.' }
};
const RENOWN = ['Newcomer', 'Stray', 'Night Walker', 'Stair Counter', 'Quiet Feet', 'Good Neighbour', 'Cupboard Whisperer', 'Lamp Bearer', 'Door Holder',
  'Soup Saint', 'Rooftop Runner', 'Shadow Dancer', 'Keeper of Keys', 'Patron of Cats', 'Ledger Wizard', 'River Ghost', 'Star Catcher', 'The Unseen', 'Heart of the Block', 'Legend of Greywater'];
const STREAK_PTS = { loot: 40, salvage: 35, box: 70, fuse: 45, close: 70, lure: 55, hide: 25, lost: 90, goal: 120, keep: 90, carry: 70, help: 60, swing: 50, chore: 35, craft: 30, pet: 30, drop: 120 };
const STREAK_LABEL = { loot: 'Search', salvage: 'Salvage', box: 'Strongbox', fuse: 'Fuses', close: 'Close call', lure: 'Lure', hide: 'Hidden', lost: 'Lost them', goal: 'Objective', keep: 'Keepsake', carry: 'Carry', help: 'Kindness', swing: 'Swing', chore: 'Repair', craft: 'Craft', pet: 'Cat', drop: 'Supply drop' };
const LUCKY = [['can', 5], ['bandage', 4], ['battery', 3], ['water', 4], ['matches', 2], ['meds', 1], ['parts', 2], ['cloth', 3]];
const SPARKS = ['is humming an old song', 'found a joke in a book', 'wants an arm-wrestle', 'is showing a card trick', 'folded a paper bird', 'is telling a story about the sea', 'is dancing badly on purpose', 'started a game of I-spy'];

const Fun = {
  st: null, stamp: null, pops: [],
  pop(text, big) {                                      // small pops rise from the streak panel, big ones stack mid-screen
    const live = this.pops.filter(p => !!p.big === !!big && p.t < 1.1).length;
    this.pops.push(big ? { text, t: 0, x: W / 2, y: 170 + live * 22, big: true } : { text, t: 0, x: 225, y: 486 - live * 16 });
  },
  get d() { const D = Save.data; const f = D.fun || (D.fun = { xp: 0, feats: {}, best: {}, n: {}, walk: {} }); f.feats = f.feats || {}; f.best = f.best || {}; f.n = f.n || {}; f.walk = f.walk || {}; return f; },
  on() { return !!Save.data && Save.s.arcade !== false; },
  pays(run) { return !!run && run.mode !== 'daily'; },                    // the daily challenge stays equal for everyone
  lvl(xp) { let l = 1, need = 120; while (xp >= need && l < 20) { xp -= need; l++; need = 120 + l * 40; } return { l, into: xp, need }; },
  title(l) { return RENOWN[clamp(l - 1, 0, RENOWN.length - 1)]; },
  xp(n) {
    if (!this.on() || n <= 0) return; const before = this.lvl(this.d.xp).l; this.d.xp += Math.round(n); const now = this.lvl(this.d.xp).l;
    if (now > before) { Snd.sting('unlock'); Game.toast('Renown ' + now + ': ' + this.title(now), 'Your name is getting around.', 'star'); if (now >= 5) this.feat('r5'); if (now >= 10) this.feat('r10'); if (now >= 20) this.feat('r20'); }
    Save.write();
  },
  feat(id) { if (!this.on() || this.d.feats[id] || !FUN_FEATS[id]) return; this.d.feats[id] = Date.now(); Snd.sfx('unlock'); Game.toast('Feat: ' + FUN_FEATS[id].n, FUN_FEATS[id].d, 'star'); this.xp(60); Save.write(); },
  count(k, n) { this.d.n[k] = num(this.d.n[k]) + (n || 1); return this.d.n[k]; },
  /* ---------- streaks ---------- */
  begin(kind, sc) { this.st = { kind, sc, n: 0, t: 0, score: 0, best: 0, mult: 1, wind: 0, flash: 0, broke: 0, last: '' }; },
  win() { return (this.st && this.st.wind > 0 ? 16 : 8) * (CFG.timeScale || 1); },
  bump(what, x, y) {
    const S = this.st; if (!this.on() || !S || Game.scene !== S.sc || S.sc.over) return;
    S.n = S.t > 0 ? S.n + 1 : 1; S.t = this.win(); S.mult = Math.min(5, 1 + (S.n - 1) * 0.25); S.best = Math.max(S.best, S.n); S.flash = 1; S.last = STREAK_LABEL[what] || what;
    const pts = Math.round((STREAK_PTS[what] || 30) * S.mult); S.score += pts;
    Snd.tn(Snd.nf(Math.min(S.n, 16) + 2, 1), 0.3, 'triangle', 0.06); if (S.n >= 3) Snd.tn(Snd.nf(Math.min(S.n, 16) + 6, 1), 0.25, 'sine', 0.04, { when: 0.06 });
    this.pop('+' + pts + '  ' + S.last);
    if (S.n === 5) this.feat('roll'); if (S.n === 10) this.feat('untouch'); if (S.n === 15) this.feat('legend');
    if (S.n % 3 === 0) this.milestone(S);
  },
  milestone(S) {
    const sc = S.sc, w = sc.w, run = Game.run;
    Snd.sting('good'); if (!calm()) Input.rumble(0.3, 120);
    if (S.kind === 'sortie' && w && this.pays(run) && w.packCount() < w.pack.cap) {
      const tot = LUCKY.reduce((a, b) => a + b[1], 0); let r = Math.random() * tot, id = 'can'; for (const [k, v] of LUCKY) { r -= v; if (r <= 0) { id = k; break; } }
      const s = sc.activeS(0) || w.surv[0];
      if (ITEMS[id] && w.give(id, 1, s)) { this.pop('LUCKY FIND: ' + ITEMS[id].n, true); this.feat('lucky'); }
    }
    if (S.kind === 'sortie' && S.n === 6 && sc.timeLeft != null) { const add = 15 * (CFG.timeScale || 1); sc.timeLeft = Math.min(sc.total, sc.timeLeft + add); this.pop('THE NIGHT STRETCHES  +15s', true); }
  },
  breakIt(why) {
    const S = this.st; if (!S || S.t <= 0 || S.n < 2) { if (S) { S.t = 0; S.n = 0; } return; }
    this.pop('Streak lost: ' + why); Snd.tn(Snd.nf(4, 0), 0.35, 'triangle', 0.06, { slide: Snd.nf(0, 0) });
    S.t = 0; S.n = 0; S.mult = 1; S.broke = 0.6;
  },
  tick(dt) {
    const S = this.st;
    if (S && Game.scene === S.sc && !Game.ov.length) { if (S.t > 0) { S.t -= dt; if (S.t <= 0) { S.n = 0; S.mult = 1; } } S.wind = Math.max(0, S.wind - dt); S.flash = Math.max(0, S.flash - dt * 3); S.broke = Math.max(0, S.broke - dt); }
    for (let i = this.pops.length - 1; i >= 0; i--) { this.pops[i].t += dt; if (this.pops[i].t > 1.6) this.pops.splice(i, 1); }
    if (this.stamp) { this.stamp.t += dt; if (this.stamp.t > 6) this.stamp = null; }
  },
  grade(score, cut) { return score >= cut[0] ? 'S' : score >= cut[1] ? 'A' : score >= cut[2] ? 'B' : score >= cut[3] ? 'C' : 'D'; },
  record(key, score) { const b = num(this.d.best[key]); if (score > b) { this.d.best[key] = score; Save.write(); return b > 0; } return false; },
  showStamp(o) { if (this.on()) { this.stamp = Object.assign({ t: 0 }, o); Snd.sfx('thud'); Snd.sting(o.grade === 'S' || o.grade === 'A' || o.grade === 'GOLD' ? 'unlock' : 'good'); } },
  /* ---------- drawing (screen space, square corners) ---------- */
  draw(ctx) {
    if (!this.on()) return;
    const S = this.st, t = Game.time;
    if (S && Game.scene === S.sc && !Game.ov.length && !S.sc.over && (S.t > 0 || S.broke > 0 || S.score > 0)) {
      const x = 135, y = 500, k = S.t > 0 ? clamp(S.t / this.win(), 0, 1) : 0, pop = 1 + S.flash * 0.25;
      ctx.fillStyle = grey(0, 0.6); ctx.fillRect(x, y, 180, 26);
      ctx.fillStyle = grey(S.wind > 0 ? 255 : 210, 0.9); ctx.fillRect(x, y + 22, 180 * k, 4);
      if (S.n > 1) { ctx.save(); ctx.translate(x + 40, y + 18); ctx.scale(pop, pop); txt(ctx, 'x' + S.n, 0, 0, 16, S.broke > 0 ? G.fog : G.white, 'center', { fixed: true }); ctx.restore(); }
      txt(ctx, S.n > 1 ? 'STREAK  ×' + (Math.round(S.mult * 100) / 100) : S.broke > 0 ? 'STREAK BROKEN' : 'SCORE', x + (S.n > 1 ? 72 : 10), y + 12, 8, G.pewter, 'left', { fixed: true, outline: false });
      txt(ctx, String(S.score), x + 172, y + 17, 12, G.bone, 'right', { fixed: true, outline: false });
      if (S.wind > 0) txt(ctx, 'SECOND WIND ' + Math.ceil(S.wind) + 's', x + 90, y - 6, 9, G.white, 'center', { fixed: true });
    }
    for (const p of this.pops) { const a = p.t < 0.15 ? p.t / 0.15 : p.t > 1.1 ? Math.max(0, (1.6 - p.t) / 0.5) : 1; ctx.globalAlpha = a; txt(ctx, p.text, p.x, p.y - p.t * 22, p.big ? 14 : 11, p.big ? G.white : G.bone, 'center', { fixed: true }); ctx.globalAlpha = 1; }
    const st = this.stamp; if (st && !Game.ov.length) {
      const k = Ease.outBack(clamp(st.t * 3, 0, 1)), fade = st.t > 5.2 ? Math.max(0, (6 - st.t) / 0.8) : 1, x = 30, y = 150;
      ctx.save(); ctx.globalAlpha = fade; ctx.translate(x + 110, y + 90); ctx.rotate(0.05); ctx.scale(0.6 + 0.4 * k, 0.6 + 0.4 * k); ctx.translate(-110, -90);
      ctx.fillStyle = grey(222); ctx.fillRect(0, 0, 220, 180); ctx.strokeStyle = G.ink; ctx.lineWidth = 3; ctx.strokeRect(8, 8, 204, 164); ctx.lineWidth = 1; ctx.strokeRect(13, 13, 194, 154);
      txt(ctx, st.title, 110, 34, 10, G.iron, 'center', { fixed: true, outline: false });
      txt(ctx, st.grade, 110, st.grade.length > 1 ? 92 : 104, st.grade.length > 1 ? 34 : 64, G.ink, 'center', { fixed: true, outline: false, serif: true });
      txt(ctx, st.line1 || '', 110, 128, 11, G.coal, 'center', { fixed: true, outline: false });
      txt(ctx, st.line2 || '', 110, 146, 9, G.iron, 'center', { fixed: true, outline: false, normal: true });
      if (st.best) { ctx.fillStyle = G.ink; ctx.fillRect(130, -10, 100, 22); txt(ctx, 'NEW BEST', 180, 5, 10, G.bone, 'center', { fixed: true, outline: false }); }
      ctx.restore();
    }
  }
};

/* ---------- streak events ---------- */
(function () {
  const map = { closeCall: 'close', distraction: 'lure', hidden: 'hide', lostThem: 'lost', salvaged: 'salvage', cracked: 'box', fusePulled: 'fuse', goalReached: 'goal', keepsakeFound: 'keep', carry: 'carry', helped: 'help', swing: 'swing', choreDone: 'chore', craftComplete: 'craft', catPet: 'pet' };
  for (const ev in map) Bus.on(ev, () => Fun.bump(map[ev]));
  Bus.on('spotted', () => Fun.breakIt('spotted'));
  Bus.on('hit', d => { if (d && d.s && d.s instanceof Survivor) Fun.breakIt('hurt'); });
  Bus.on('survivorDown', () => Fun.breakIt('down'));
})();

/* ---------- searches: streaks, jackpots and supply drops ---------- */
(function () {
  const cont = OBJDEF.cont.act;
  OBJDEF.cont.act = function (w, s, o) {
    const a = cont.call(this, w, s, o); if (!a || !a.fn) return a;
    const fn = a.fn;
    a.fn = function () {
      const before = num(w.looted), orig = o.items.slice(); fn.apply(this, arguments);
      const got = num(w.looted) - before; if (got <= 0 || w.L.home) return;
      Fun.bump(o.fundrop ? 'drop' : 'loot');
      if (o.fundrop) { o.fundrop = false; Fun.feat('drop'); }
      if (o.jackpot && Fun.on()) {
        o.jackpot = false; let extra = 0;
        if (Fun.pays(w.run)) for (const it of orig) if (it !== 'musicbox' && ITEMS[it] && w.give(it, 1, s)) extra++;
        Snd.sfx('unlock'); Snd.sting('unlock'); if (!calm()) { w.impact(o.x, w.floorY(o.f) - 30, 0.35); Input.rumble(0.5, 200); }
        Parts.emit('glint', o.x, w.floorY(o.f) - 34, 14, { sx: 40, sy: 26 });
        Fun.pop('JACKPOT!' + (extra ? '  +' + extra + ' more' : ''), true);
        if (Fun.st) Fun.st.score += 150; Fun.feat('jackpot'); if (Fun.count('jackpots') >= 10) Fun.feat('magpie');
      }
    };
    if (o.jackpot && Fun.on()) a.label = a.label.replace('Search', 'Search the glinting ' + (o.kind || 'cupboard'));
    return a;
  };
  OBJDEF.fundrop = {};                                   // a crate still falling: nothing to do with it yet
  OBJDEF.spark = { r: 34, act(w, s, o) {
    if (!o.who || o.who === s || !Fun.on()) return null;
    return { label: 'Join in: ' + o.who.name + ' ' + o.text, pri: 4, hold: 0.5, sfx: 'page', fn() {
      o.type = 'gone'; s.addMorale(6); o.who.addMorale(8); for (const p of w.surv) if (p !== s && p !== o.who && p.f === s.f) p.addMorale(3);
      Run.trust(w.run, s, o.who, 4); s.act('interact', 1.0); o.who.act('interact', 1.0); o.who.say(['Ha! Again!', 'You remembered!', 'Best part of the day.', 'Thank you. Really.'][Math.floor(Math.random() * 4)], 2.5);
      Snd.sfx('harp'); Snd.sfx('chime'); Parts.emit('glint', o.who.x, w.entY(o.who) - 60, 8, { sx: 20, sy: 14 });
      Fun.pop('SPARK  +morale', true); Fun.xp(15); Fun.feat('spark'); if (Fun.count('sparks') >= 15) Fun.feat('hearth');
    } };
  } };
})();

/* ---------- night sorties ---------- */
(function () {
  const enter = SortieScene.prototype.enter;
  SortieScene.prototype.enter = function (p) {
    enter.call(this, p); Fun.begin('sortie', this);
    const w = this.w, conts = (w.L.conts || []).filter(c => c.items && c.items.length);
    if (!this.tut && conts.length) { const r = new RNG((this.run.seed ^ hashStr('jack' + p.loc + this.run.day)) >>> 0); conts.forEach(c => { if (r.chance(0.08)) c.jackpot = true; }); r.pick(conts).jackpot = true; }
    this.funEv = { at: this.tut ? 9e9 : 0.22 + Math.random() * 0.3, done: 0, max: Math.random() < 0.35 ? 2 : 1 };
  };
  const update = SortieScene.prototype.update;
  SortieScene.prototype.update = function (dt) {
    update.call(this, dt); if (this.over || !Fun.on()) return;
    const E = this.funEv, w = this.w; if (!E || !w) return;
    const k = 1 - this.timeLeft / this.total;
    if (E.done < E.max && k > E.at && this.timeLeft > 50) { E.done++; E.at = k + 0.22; this.funEvent(); }
    for (const o of w.L.objs) if (o.type === 'fundrop') {
      o.fall += dt; if (o.fall >= 2.6) { o.type = 'cont'; o.items = o.load; o.load = null; Snd.sfx('thud'); Parts.emit('dust', o.x, w.floorY(o.f) - 4, 16, { sx: 30 }); w.noise(o.x, o.f, 160, 'drop'); if (!calm()) w.impact(o.x, w.floorY(o.f) - 20, 0.4); }
    }
  };
  SortieScene.prototype.funEvent = function () {
    const w = this.w, L = w.L, roll = Math.random(), fl = L.floors, lab = f => (f === fl.length - 1 ? 'the ground floor' : 'floor ' + (fl.length - 1 - f));
    if (roll < 0.5 && fl.length && fl[0].x1 != null) {
      const me = this.activeS(0), opts = fl.map((q, i) => i).filter(i => !me || i !== me.f), f = opts.length ? opts[Math.floor(Math.random() * opts.length)] : 0, q = fl[f];
      const x = clamp(q.x0 + 120 + Math.random() * Math.max(10, q.x1 - q.x0 - 240), q.x0 + 60, q.x1 - 60);
      const load = [L.loc && L.loc.guarantee || 'can', 'can', 'bandage', Math.random() < 0.5 ? 'battery' : 'water', Math.random() < 0.3 ? 'meds' : 'cloth'].filter(id => ITEMS[id]);
      const o = { type: 'fundrop', kind: 'crate', x, f, items: [], load, fall: 0, jackpot: true, fundrop: true }; L.objs.push(o); if (L.conts) L.conts.push(o);
      Game.banner('A supply drop is coming down on ' + lab(f) + '. It will be loud when it lands.', 'pack', 5); Snd.sfx('rise', { d: 1.5 });
    } else if (roll < 0.75) {
      const me = this.activeS(0) || w.surv[0], far = me && me.x > L.w / 2 ? 120 : L.w - 120;
      Snd.sfx('rumble', { d: 2.2 }); if (!calm()) w.impact(me ? me.x : far, w.floorY(fl.length - 1) - 40, 0.6);
      for (const n of w.npcs) if (n.T && n.T.hostile && n.st !== 'chase') { n.tgt = { x: far, f: n.f }; n.st = 'investigate'; }
      Game.banner('Shelling across the river. Every patrol turns toward the noise. Move now.', 'warn', 5); Fun.shelled = this;
    } else {
      if (Fun.st) Fun.st.wind = 25; Snd.sting('good'); Game.banner('A second wind! For 25 seconds your streak waits twice as long.', 'star', 4.5); Fun.feat('wind');
    }
  };
  const finish = SortieScene.prototype.finish;
  SortieScene.prototype.finish = function (o) {
    if (this.over) return; o = o || {};
    try {
      const S = Fun.st, w = this.w;
      if (Fun.on() && S && S.sc === this && !this.tut && !o.abort) {
        const photo = !o.late && !o.failed && this.timeLeft < 10, unseen = !w.spotted && !o.failed && !o.late;
        let score = S.score + w.packCount() * 20 + (unseen ? 250 : 0) + (photo ? 200 : 0) + S.best * 25;
        if (o.late) score = Math.round(score * 0.6); if (o.failed) score = Math.round(score * 0.3);
        const g = o.failed ? 'D' : Fun.grade(score, [1500, 1000, 600, 300]), key = 'sortie:' + (this.p.loc || '?') + ':' + (this.run.mode || '');
        const best = Fun.record(key, score);
        if (photo) { Fun.feat('photo'); }
        if (g === 'S') Fun.feat('rankS'); if ((g === 'S' || g === 'A') && Fun.count('goodRuns') >= 5) Fun.feat('steady'); if (best) Fun.feat('best');
        if (Fun.shelled === this && !o.failed) Fun.feat('shell');
        Fun.showStamp({ title: 'SORTIE GRADE', grade: g, line1: score + ' points' + (photo ? '  · photo finish' : ''), line2: 'best chain x' + S.best + (unseen ? '  · unseen' : ''), best });
        Fun.xp(score / 10);
      }
    } catch (e) { console.warn('fun layer: sortie grade skipped', e); }
    Fun.st = null; Fun.shelled = null;
    return finish.call(this, o);
  };
})();

/* ---------- nights at home: Hold the Door, The Long Night, raids and the rest ---------- */
(function () {
  const enter = NightHome.prototype.enter;
  NightHome.prototype.enter = function (p) { enter.call(this, p); Fun.begin('night', this); };
  const finish = NightHome.prototype.finish;
  NightHome.prototype.finish = function (res) {
    if (this.over) return; res = res || {};
    try {
      const S = Fun.st;
      if (Fun.on() && S && S.sc === this && !res.quit) {
        const base = num(res.score), bonus = S.score; if (res.score != null) res.score = base + bonus;
        const tot = base + bonus, g = res.win === false ? (bonus >= 300 ? 'C' : 'D') : bonus >= 700 ? 'S' : bonus >= 350 ? 'A' : 'B';
        const key = 'night:' + (this.p.rules || '?'), best = Fun.record(key, tot);
        if (res.lines) res.lines = res.lines.concat(['Streak bonus: +' + bonus + ' (best chain x' + S.best + ')']);
        if (g === 'S') Fun.feat('homeS'); if (best) Fun.feat('best');
        Fun.showStamp({ title: 'NIGHT GRADE', grade: g, line1: tot + ' points', line2: 'best chain x' + S.best, best });
        Fun.xp(tot / 12);
      }
    } catch (e) { console.warn('fun layer: night grade skipped', e); }
    Fun.st = null;
    return finish.call(this, res);
  };
})();

/* ---------- home days: spark moments ---------- */
(function () {
  const enter = HomeScene.prototype.enter;
  HomeScene.prototype.enter = function (p) { enter.call(this, p); Fun.begin('home', this); this.sparkT = 14 + Math.random() * 10; };
  const update = HomeScene.prototype.update;
  HomeScene.prototype.update = function (dt) {
    update.call(this, dt); const w = this.w; if (!w || !Fun.on() || Game.scene !== this) return;
    const live = w.L.objs.find(o => o.type === 'spark');
    if (live) { const s = live.who; live.ttl -= dt; if (live.ttl <= 0 || !s || s.down || s.sleeping) { live.type = 'gone'; return; } live.x = s.x; live.f = s.f; return; }
    this.sparkT -= dt; if (this.sparkT > 0) return; this.sparkT = 35 + Math.random() * 25;
    const me = [0, 1].map(i => this.activeS(i)), pool = w.surv.filter(s => me.indexOf(s) < 0 && !s.sleeping && !s.down && !s.cl && !s.busy);
    if (!pool.length) return;
    const s = pool[Math.floor(Math.random() * pool.length)], text = SPARKS[Math.floor(Math.random() * SPARKS.length)];
    w.L.objs.push({ type: 'spark', x: s.x, f: s.f, who: s, text, ttl: 28 }); s.say('Psst! Come here.', 2.4); Snd.sfx('chime', {});
    Fun.pop(s.name + ' ' + text + '. Go join in!');
  };
})();

/* ---------- world-space extras: jackpot glints, falling crates, sparks ---------- */
(function () {
  const echoes = Render.echoes;
  Render.echoes = function (c, w) {
    echoes.call(this, c, w); if (!Fun.on() || !w || !w.L) return;
    const t = Game.time;
    for (const o of w.L.objs) {
      if (o.type === 'cont' && o.jackpot && o.items && o.items.length) {
        const ph = (t * 0.6 + o.x * 0.013) % 2.2, y = w.floorY(o.f) - 40 - (o.kind === 'shelf' || o.kind === 'locker' ? 14 : 0);
        if (ph < 0.6) { const k = Math.sin(ph / 0.6 * Math.PI), r = 3 + k * 9; c.fillStyle = grey(255, 0.85 * k); c.beginPath(); c.moveTo(o.x, y - r); c.lineTo(o.x + 2, y - 2); c.lineTo(o.x + r, y); c.lineTo(o.x + 2, y + 2); c.lineTo(o.x, y + r); c.lineTo(o.x - 2, y + 2); c.lineTo(o.x - r, y); c.lineTo(o.x - 2, y - 2); c.closePath(); c.fill(); }
      }
      if (o.type === 'fundrop') {
        const fy = w.floorY(o.f), k = clamp(o.fall / 2.6, 0, 1), y = fy - 22 - (1 - k) * 260, sway = Math.sin(o.fall * 3) * 10 * (1 - k);
        c.strokeStyle = grey(200, 0.8); c.lineWidth = 1; c.beginPath(); c.moveTo(o.x - 11 + sway, y); c.lineTo(o.x - 26 + sway, y - 44); c.moveTo(o.x + 11 + sway, y); c.lineTo(o.x + 26 + sway, y - 44); c.stroke();
        c.fillStyle = grey(210); c.beginPath(); c.moveTo(o.x - 32 + sway, y - 42); c.quadraticCurveTo(o.x + sway, y - 78, o.x + 32 + sway, y - 42); c.closePath(); c.fill();
        c.fillStyle = grey(120); c.fillRect(o.x - 12 + sway, y, 24, 20); c.strokeStyle = grey(60); c.strokeRect(o.x - 12 + sway, y, 24, 20);
        c.strokeStyle = grey(255, 0.35 + 0.3 * Math.sin(t * 8)); c.setLineDash([5, 4]); c.strokeRect(o.x - 30, fy - 6, 60, 4); c.setLineDash([]);
      }
      if (o.type === 'spark' && o.who) {
        const y = w.entY(o.who) - 82 - Math.sin(t * 4) * 3, s = 7 + Math.sin(t * 6) * 1.2;
        c.fillStyle = grey(255, 0.92); c.fillRect(o.x - 13, y - 13, 26, 26); c.fillStyle = G.ink;
        c.beginPath(); c.moveTo(o.x, y + s * 0.8); c.bezierCurveTo(o.x - s * 1.4, y - s * 0.2, o.x - s * 0.5, y - s * 1.2, o.x, y - s * 0.3); c.bezierCurveTo(o.x + s * 0.5, y - s * 1.2, o.x + s * 1.4, y - s * 0.2, o.x, y + s * 0.8); c.fill();
      }
    }
  };
})();

/* ---------- Hot Meal and Ledger Winter: a fortune card most mornings ---------- */
const FORTUNES = {
  meal: [['A neighbour leaves onions', 'Two more raw vegetables.', sc => { sc.pan.raw += 2; }], ['The rain barrel is full', 'Three more water.', sc => { sc.pan.water += 3; }], ['Someone finds the good tin', 'One more tin.', sc => { sc.pan.can += 1; }],
    ['A letter from far away', 'Everyone feels a little lighter.', sc => { sc.all(5); }], ['Granny remembers a trick', 'One more bunch of herbs.', sc => { sc.pan.herbs = num(sc.pan.herbs) + 1; }], ['A dry morning', 'Nothing happens. Which is nice.', () => {}]],
  ledger: [['An old debt is repaid', '+3 to the book.', sc => { sc.led += 3; }], ['A good rumour', '+2 to the book.', sc => { sc.led += 2; }], ['Laughter on the stairs', 'Everyone feels a little lighter.', sc => { sc.all(5); }],
    ['The lender is in a good mood', 'Any debt shrinks by a third.', sc => { sc.debt = Math.floor(num(sc.debt) * 0.66); }], ['Found coins in a coat', '+1 to the book.', sc => { sc.led += 1; }], ['A quiet day', 'Nothing happens. Which is nice.', () => {}]]
};
function fortuneOverlay(sc) {
  const deck = FORTUNES[sc.mode].slice().sort(() => Math.random() - 0.5).slice(0, 3); let pick = 1, shown = -1, t = 0, outT = 0;
  return {
    update(dt) {
      t += dt; const M = Input.menu, p = Input.ptr;
      if (shown >= 0) { outT += dt; if (outT > 2.2 || ((M.ok || p.click) && outT > 0.5)) { p.click = false; Game.pop(); } return; }
      if (M.left) { pick = (pick + 2) % 3; Snd.sfx('tick'); } if (M.right) { pick = (pick + 1) % 3; Snd.sfx('tick'); }
      for (let i = 0; i < 3; i++) { const x = W / 2 - 230 + i * 160; if (p.x > x && p.x < x + 140 && p.y > 170 && p.y < 370) { if (pick !== i && !Input.touch) pick = i; if (p.click) { p.click = false; pick = i; this.flip(); return; } } }
      if (M.ok) this.flip(); if (M.back) { Game.pop(); }
    },
    flip() { shown = pick; Snd.sfx('page'); Snd.sfx('chime'); try { deck[pick][2](sc); } catch (e) { /* a card never breaks the day */ } Fun.feat('card'); Fun.xp(10); },
    render(ctx) {
      ctx.fillStyle = 'rgba(0,0,0,0.7)'; ctx.fillRect(0, 0, W, H);
      txt(ctx, shown < 0 ? 'Turn over a card for the morning' : deck[shown][0], W / 2, 140, 18, G.bone, 'center', { serif: true });
      for (let i = 0; i < 3; i++) {
        const x = W / 2 - 230 + i * 160, lift = i === pick && shown < 0 ? -10 - Math.sin(t * 4) * 2 : 0, y = 170 + lift, face = shown === i;
        ctx.fillStyle = face ? grey(232) : grey(46); ctx.fillRect(x, y, 140, 200); ctx.strokeStyle = i === pick ? G.white : grey(110); ctx.lineWidth = i === pick ? 3 : 1.5; ctx.strokeRect(x, y, 140, 200);
        if (face) { const lines = wrapText(ctx, deck[i][0], 116, 12, { serif: true }); lines.forEach((l, j) => txt(ctx, l, x + 70, y + 60 + j * 16, 12, G.ink, 'center', { outline: false, serif: true })); const sub = wrapText(ctx, deck[i][1], 116, 10, { normal: true }); sub.forEach((l, j) => txt(ctx, l, x + 70, y + 130 + j * 14, 10, G.iron, 'center', { outline: false, normal: true })); }
        else { ctx.strokeStyle = grey(shown >= 0 ? 70 : 120); ctx.lineWidth = 1; ctx.strokeRect(x + 12, y + 12, 116, 176); txt(ctx, '?', x + 70, y + 118, 44, grey(shown >= 0 ? 80 : 140), 'center', { outline: false, serif: true }); }
      }
      txt(ctx, shown < 0 ? 'Left / right to choose, ' + Input.glyph('interact') + ' or tap to turn it over.' : deck[shown][1], W / 2, 410, 11, G.pewter, 'center', { normal: true });
    }
  };
}
(function () {
  const build = PanelScene.prototype.build;
  PanelScene.prototype.build = function () {
    const r = build.apply(this, arguments);
    if (Fun.on() && (this.mode === 'meal' || this.mode === 'ledger') && this.day > 1 && this.day <= this.days && this.fortuneDay !== this.day && Game.scene === this) {
      this.fortuneDay = this.day; if (Math.random() < 0.6) Game.push(fortuneOverlay(this));
    }
    return r;
  };
})();

/* ---------- The Long Walk: timer, ghost, medals, star chains, quick get-up ---------- */
const GHOSTS = {
  key: 'ashen-windows-ghosts', cache: null,
  all() { if (this.cache) return this.cache; try { this.cache = JSON.parse(localStorage.getItem(this.key) || '{}') || {}; } catch (e) { this.cache = {}; } return this.cache; },
  get(i) { return this.all()[i] || null; },
  put(i, t, pts) { const a = this.all(); a[i] = { t, pts, at: Date.now() }; const ks = Object.keys(a); if (ks.length > 16) { ks.sort((x, y) => a[x].at - a[y].at); delete a[ks[0]]; } try { localStorage.setItem(this.key, JSON.stringify(a)); } catch (e) { /* storage full: keep it for this session */ } }
};
const MEDAL_N = ['', 'BRONZE', 'SILVER', 'GOLD'];
const fmtT = s => Math.floor(s / 60) + ':' + (s % 60).toFixed(1).padStart(4, '0');
(function () {
  const enter = WalkScene.prototype.enter;
  WalkScene.prototype.enter = function (p) { this.fun = { t: 0, rec: [], recT: 0, chain: 0, chainT: 0, got: 0, ghost: GHOSTS.get(this.i) }; enter.call(this, p); };
  const update = WalkScene.prototype.update;
  WalkScene.prototype.update = function (dt) {
    const F = this.fun || (this.fun = { t: 0, rec: [], recT: 0, chain: 0, chainT: 0, got: 0, ghost: null });
    if (Fun.on() && this.P && this.P.dead) this.P.dead += dt * 0.8;          // get up again sooner after a fall
    update.call(this, dt);
    if (Game.scene !== this || Game.ov.length) return;
    if (!this.done) { F.t += dt; F.recT -= dt; if (F.recT <= 0 && F.rec.length < 12000) { F.recT = 0.05; F.rec.push(Math.round(this.P.x), Math.round(this.P.y), this.P.dead ? 1 : 0); } }
    F.chainT -= dt; if (F.chainT <= 0) F.chain = 0;
  };
  /* called for each star caught (the 1.7 layer decides what counts as caught) */
  WalkScene.prototype.funStar = function () {
    const F = this.fun; if (!F || !Fun.on()) return;
    F.chain = F.chainT > 0 ? F.chain + 1 : 1; F.chainT = 2.2;
    if (F.chain > 1) { Snd.tn(Snd.nf(Math.min(F.chain, 12) + 4, 2), 0.3, 'sine', 0.07); Fun.pop('STAR CHAIN x' + F.chain); }
    if (F.chain >= 5) Fun.feat('chain');
    if (this.L.stars.every(s => s.got)) { Snd.sting('good'); Fun.pop('EVERY STAR', true); }
  };
  const render = WalkScene.prototype.render;
  WalkScene.prototype.render = function (ctx) {
    render.call(this, ctx); const F = this.fun; if (!F || !Fun.on()) return;
    const g = F.ghost, cx = this.cam.x, cy = this.cam.y, X = x => x - cx + W / 2, Y = y => y - cy + H / 2 - 40;
    if (g && g.pts && g.pts.length > 2) {
      const i = Math.min(Math.floor(F.t / 0.05), g.pts.length / 3 - 1) * 3, gx = g.pts[i], gy = g.pts[i + 1];
      if (!g.pts[i + 2]) {
        ctx.save(); walkZoom(ctx, this); ctx.globalAlpha = 0.3; ctx.fillStyle = G.white; const sx = X(gx), sy = Y(gy);
        ctx.fillRect(sx + 2, sy + 10, 10, 13); ctx.fillRect(sx + 3, sy + 23, 3, 7); ctx.fillRect(sx + 8, sy + 23, 3, 7); ctx.beginPath(); ctx.arc(sx + 7, sy + 5, 5, 0, TAU); ctx.fill();
        ctx.globalAlpha = 0.55; txt(ctx, 'best', sx + 7, sy - 6, 8, G.white, 'center', { fixed: true, normal: true }); ctx.restore();
      }
    }
    const best = num(Fun.d.walk[this.i] && Fun.d.walk[this.i].t), m = num(Fun.d.walk[this.i] && Fun.d.walk[this.i].m);
    ctx.fillStyle = grey(0, 0.55); ctx.fillRect(W / 2 - 80, 8, 160, 34);
    txt(ctx, fmtT(F.t), W / 2, 27, 14, this.done ? G.white : G.bone, 'center', { fixed: true, outline: false });
    txt(ctx, (best ? 'best ' + fmtT(best) : 'no time yet') + (m ? '   ' + MEDAL_N[m] : ''), W / 2, 38, 8, G.fog, 'center', { fixed: true, outline: false, normal: true });
  };
  const finish = WalkScene.prototype.finish;
  WalkScene.prototype.finish = function () {
    try {
      const F = this.fun;
      if (F && Fun.on()) {
        const stars = this.L.stars.length && this.L.stars.every(s => s.got), clean = !this.deaths, medal = 1 + (stars ? 1 : 0) + (clean ? 1 : 0);
        const rec = Fun.d.walk[this.i] || (Fun.d.walk[this.i] = { t: 0, m: 0 }), newT = !rec.t || F.t < rec.t, hadGhost = !!(F.ghost && F.ghost.t);
        if (newT) { rec.t = Math.round(F.t * 10) / 10; GHOSTS.put(this.i, F.t, F.rec); if (hadGhost) Fun.feat('ghost'); }
        const up = medal > num(rec.m); rec.m = Math.max(num(rec.m), medal); Save.write();
        if (medal === 3) { Fun.feat('gold'); if (Object.keys(Fun.d.walk).filter(k => Fun.d.walk[k].m >= 3).length >= 10) Fun.feat('gold10'); }
        Fun.showStamp({ title: 'LEVEL ' + (Math.floor(this.i / 10) + 1) + '-' + (this.i % 10 + 1), grade: MEDAL_N[medal], line1: fmtT(F.t) + (newT && rec.t ? '  · record' : ''), line2: (stars ? 'every star' : 'missed a star') + ' · ' + (clean ? 'no falls' : this.deaths + ' fall' + (this.deaths > 1 ? 's' : '')), best: newT && hadGhost || (up && medal === 3) });
        Fun.xp(20 + medal * 10);
      }
    } catch (e) { console.warn('fun layer: walk medal skipped', e); }
    return finish.call(this);
  };
})();

/* ---------- Feats and Renown screen ---------- */
function funOverlay() {
  const d = Fun.d, L = Fun.lvl(d.xp), got = Object.keys(FUN_FEATS).filter(k => d.feats[k]).length, gold = Object.keys(d.walk).filter(k => d.walk[k].m >= 3).length;
  const items = [
    { type: 'text', label: 'Renown ' + L.l + ': ' + Fun.title(L.l) + (L.l < 20 ? '   (' + L.into + ' / ' + L.need + ' to the next)' : '   (the top)') },
    { type: 'text', label: 'Feats ' + got + ' of ' + Object.keys(FUN_FEATS).length + '   ·   Long Walk gold medals ' + gold + ' of 50   ·   jackpots ' + num(d.n.jackpots) },
    { type: 'head', label: 'FEATS' }
  ];
  for (const k in FUN_FEATS) items.push({ label: (d.feats[k] ? '■ ' : '□ ') + FUN_FEATS[k].n, sub: FUN_FEATS[k].d + (d.feats[k] ? '  (earned)' : ''), act: () => Snd.sfx(d.feats[k] ? 'chime' : 'tick') });
  items.push({ type: 'head', label: 'HOW TO EARN RENOWN' },
    { type: 'text', label: 'Chain actions into streaks. Search glinting cupboards.' },
    { type: 'text', label: 'Grade well on sorties and nights at home. Join sparks.' },
    { type: 'text', label: 'Win medals on The Long Walk. Beat your ghost.' });
  return menuOverlay({ title: 'Feats and Renown', key: 'funfeats', w: 560, y: 40, maxRows: 13, items, onBack: () => Game.pop(), dim: 0.75 });
}

/* ---------- hooks that need Game: called from boot() ---------- */
function hookFun() {
  const up = Game.update;
  Game.update = function (dt) { up.call(this, dt); Fun.tick(dt); };
  const common = Game.renderCommon;
  Game.renderCommon = function (ctx) { Fun.draw(ctx); common.call(this, ctx); };
  const sw = Game.switchTo;
  Game.switchTo = function (name, p) { if (Fun.st && !/NightSortie|NightHome|HomeDay/.test(name)) Fun.st = null; if (/^(NightSortie|NightHome|HomeDay|Walk|Panel|Market)$/.test(name)) Fun.stamp = null; Fun.pops.length = 0; sw.call(this, name, p); };
  const entry = { label: 'Feats and Renown', sub: 'Your streaks, grades, medals and title. New in 1.6.', act: () => Game.push(funOverlay()) };
  const TE = TitleScene.prototype.enter;
  TitleScene.prototype.enter = function (p) { const r = TE.call(this, p); if (this.menu) { this.menu.items.splice(Math.min(9, this.menu.items.length - 1), 0, Object.assign({}, entry)); this.menu.fix(1); } return r; };
  const TR = TitleScene.prototype.render;
  TitleScene.prototype.render = function (ctx) {
    TR.call(this, ctx); if (!Fun.on() || Game.ov.length) return; const L = Fun.lvl(Fun.d.xp), x = 12, y = 10;
    ctx.fillStyle = grey(0, 0.55); ctx.fillRect(x, y, 300, 30); ctx.fillStyle = grey(80); ctx.fillRect(x + 8, y + 22, 284, 3); ctx.fillStyle = G.bone; ctx.fillRect(x + 8, y + 22, 284 * (L.l >= 20 ? 1 : L.into / L.need), 3);
    txt(ctx, 'RENOWN ' + L.l + '  ·  ' + Fun.title(L.l).toUpperCase(), x + 8, y + 15, 9, G.bone, 'left', { fixed: true, outline: false });
  };
  const op = PlayScene.prototype.openPause;
  PlayScene.prototype.openPause = function () {
    const had = Object.prototype.hasOwnProperty.call(this, 'pauseExtra'), pe = this.pauseExtra;
    this.pauseExtra = items => { items.push(Object.assign({}, entry)); if (pe) pe.call(this, items); };
    try { op.call(this); } finally { if (had) this.pauseExtra = pe; else delete this.pauseExtra; }
  };
  const si = settingsItems;
  settingsItems = function () {
    const a = si.apply(this, arguments);
    a.push({ type: 'head', label: 'ARCADE EXTRAS (1.6)' },
      { type: 'toggle', label: 'Arcade extras', get: () => Save.s.arcade !== false, set: v => { Save.s.arcade = v; Save.write(); if (!v) { Fun.st = null; Fun.stamp = null; } }, sub: 'Streaks, jackpots, night events, grades, sparks, fortune cards, Long Walk ghosts and medals, renown.' });
    return a;
  };
}
if (DEBUG) window.__fun = { Fun, FUN_FEATS, GHOSTS, funOverlay, fortuneOverlay };
