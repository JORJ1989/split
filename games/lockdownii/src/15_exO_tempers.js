/* ==========================================================================
   SECTION 39: RELEASE 2.1 - TEMPERS, AND LIFE AT THE BARS (the Pod)
   - Inmates mind their space. Walk into someone and they remember it; run
     into them and they remember it twice. A warning, then a shove, then a
     face-off: apologise, pay a soup, or stand your ground (a scuffle the
     officers may see). Someone angry enough comes looking for you. Anger
     cools over a few hours, and gifts and peace kites cool it faster.
   - The officers keep score as heat. Out of your cell when the doors lock
     and they come for you: get in before they reach you, or be written up,
     then sent to the hole (six hours, then twelve, added to your sentence).
     High heat costs you the phone and work, brings shakedowns and a shadow.
     Hands on an officer: a lot of heat at once.
   - At your cell bars: bang on them (the tier joins in, if they like you),
     fish a kite to anyone you have met (ask a favour, make peace, say
     thanks, warn them off; replies come back the same way, and sometimes
     kites arrive unasked), and yell down the tier.
   ========================================================================== */
PODI.paper = { n: 'Writing paper', v: 1, $: 1, d: 'For letters and kites.' };
if (POD_SHOP.indexOf('paper') < 0) POD_SHOP.push('paper');
Object.assign(FUN_FEATS, {
  p_hole: { n: 'The Hole', d: 'Spend time in solitary.' }, p_scrap: { n: 'Stood My Ground', d: 'Win a scuffle on the pod.' }, p_kite: { n: 'Air Mail', d: 'Get a reply to a kite.' },
  p_peace: { n: 'Peacemaker', d: 'Calm three angry people in one stay.' }, p_tier: { n: 'The Whole Tier', d: 'Get five cells banging with you.' }, p_clean: { n: 'Model Inmate', d: 'Finish a stay with no heat and no write-ups.' }
});
const TEMPER = {
  warn: ['Watch it.', 'Hey!', 'Excuse YOU.', 'Eyes open.', 'Easy.', 'You lost?'],
  shove: ['I said watch it.', 'You want a problem?', 'Do that again. Go on.', 'Back. Up.', 'Twice now.'],
  square: ['You and me, right here.', 'I am done being polite.', 'Everybody saw that. Now what?', 'You owe me, new face.'],
  co: ['Hands off the officer!', 'Touch me again and see.', 'Step back, inmate.'],
  late: ['CELL! NOW!', 'You! Get in your cell!', 'Lockdown means you!', 'Move it!', 'I see you!'],
  grace: ['Lockdown! Cells!', 'Doors are rolling!', 'Count time, people!'],
  yellBack: ['Yeah, I hear you!', 'Who is that? Oh, it is you.', 'Keep it down, some of us are sleeping!', 'Still alive over here!', 'Tomorrow, the tables. You and me.', 'Love you too, now hush.'],
  night: ['Goodnight!', 'Night, tier!', 'Sleep tight, do not let the COs bite!', 'Shut up and sleep!', 'Night, ' ],
  kiteAsk: ['Here, take it. Do not make it a habit.', 'Sending what I can spare.', 'You owe me one.'],
  kiteNo: ['Got nothing for you.', 'Who are you again?', 'Ask somebody who likes you.'],
  kitePeace: ['Fine. We are square.', 'Alright. Forget it.', 'Respect for writing. We are good.'],
  kiteThanks: ['Any time.', 'Means something in here. Thanks.', 'You are alright.'],
  kiteWarn: ['Big words on small paper.', 'Come say it to my face.', 'I keep this. Remember that.'],
  kiteGossip: ['Word is they toss tier 3 next count.', 'Lou lost big last night. He is grumpy. Play him now.', 'Quill has coffee, cheap, today only.', 'Somebody on 5 has a spoon. Not me.', 'Nails is sick today. No rent.', 'Chow is chili tonight. Save your soups.']
};

(function () {
  const P = PodScene.prototype;
  const myIn = (sc, deep) => { const st = sc.st, me = st.me, c = sc.myCell(); if (me.t !== c.t || !sc.inCell(me.x, me.y, c)) return false; if (!deep) return true; return c.top ? me.y < c.y1 - 16 : me.y > c.y0 + 16; };
  const say = (who, lines, t) => { who.bub = { text: Array.isArray(lines) ? lines[Math.floor(Math.random() * lines.length)] : lines, t: t || 2.6 }; };
  const heat = (st, n, why) => { const before = num(st.heat); st.heat = clamp(before + n, 0, 100); if (n > 0 && why) Fun.pop('CO HEAT +' + Math.round(n) + '  ' + why); if (before < 60 && st.heat >= 60) Game.note('The officers have your name now. Expect a shakedown, and company.', 5); };
  const sameTierCO = (sc, r) => sc.st.cos.find(c => c.t === sc.st.me.t && Math.hypot(c.x - sc.st.me.x, c.y - sc.st.me.y) < r);
  const toCell = sc => { const st = sc.st, c = sc.myCell(); st.me.t = c.t; st.me.x = c.spot.x; st.me.y = c.spot.y; sc.view = c.t; sc.fade = 1; };
  P.goHole = function (hours, why) {
    const st = this.st; this.cook = null; this.sleeping = false; st.late = null; for (const c of st.cos) c.chase = false;
    st.t += hours * 60; st.sentence += hours * 60; st.hunger = clamp(st.hunger - hours * 2.5, 0, 100); st.mood = clamp(st.mood - 15, 0, 100);
    for (const k of ['stinger', 'spoon']) delete st.inv[k]; st.heat = 35; st.flags.hole = num(st.flags.hole) + 1; st.flags.writeups = num(st.flags.writeups) + 1;
    toCell(this); Snd.sting('bad'); Fun.feat('p_hole');
    Game.banner(why + ' ' + hours + ' hours in the hole, and ' + hours + ' hours on your sentence.', 'warn', 7);
    Game.note('A concrete box, a slot in the door, a light that never goes off. Then they walk you back to your cell.', 6);
  };
  // ---- the doors lock and you are out
  const onPhase = P.onPhase;
  P.onPhase = function (a, b, ck) {
    const st = this.st, me = st.me, lockingNow = b.locked && !a.locked, out = lockingNow && !st.released && !myIn(this, false);
    if (b.grace && !a.grace) for (const c of st.cos) say(c, TEMPER.grace, 2.4);
    if (!out) return onPhase.call(this, a, b, ck);
    const rel = st.released; st.released = true;   // the old walk-back is replaced by the chase below
    try { onPhase.call(this, a, b, ck); } finally { st.released = rel; }
    st.late = { since: st.t, kind: b.id }; heat(st, 10, 'out after doors');
    Game.banner('Doors are shut and you are not in your cell. Get in before an officer gets to you!', 'warn', 6); Snd.sting('warn');
    for (const c of st.cos) { c.chase = true; c.rt = 0; say(c, TEMPER.late, 2.5); }
  };
  // your own door stays open for you while you are late
  const solids = P.solids;
  P.solids = function (t) { const st = this.st, s = solids.call(this, t); if (!st.late || t !== st.cell.t) return s; const d = this.myCell().door; return s.filter(q => q !== d); };
  // ---- every frame
  const up = P.update;
  P.update = function (dt) {
    const st = this.st, t0 = st.t, me = st.me, px = me.x, py = me.y, pt = me.t;
    up.call(this, dt);
    if (Game.scene !== this || this.sleeping) return;
    const gm = Math.max(0, st.t - t0), ph = this.phase();
    st.heat = Math.max(0, num(st.heat) - gm * 4 / 60);
    // late for lockdown: the officers come for you
    if (st.late) {
      if (myIn(this, true)) {
        const mins = st.t - st.late.since; st.late = null; for (const c of st.cos) { c.chase = false; c.path = []; c.wait = 10; }
        if (mins <= 12) { heat(st, 6); Game.note('You slip in as the bars roll. A CO looks at you a long time. "Next time is a write-up."', 4.5); }
        else { heat(st, 16, 'late'); st.flags.writeups = num(st.flags.writeups) + 1; st.respect = Math.max(0, st.respect - 1); Game.banner('In, but late. Written up.', 'warn', 4); }
        Snd.sfx('thud');
      } else {
        for (const c of st.cos) { c.rt = num(c.rt) - dt; if (c.rt <= 0) { c.rt = 1.1; c.chase = true; this.route(c, me.t, me.x, me.y); if (Math.random() < 0.4) say(c, TEMPER.late, 1.8); } }
        if (sameTierCO(this, 26)) {
          st.flags.lateCount = num(st.flags.lateCount) + 1; const n = st.flags.lateCount; for (const c of st.cos) { c.chase = false; c.path = []; c.wait = 20; }
          st.late = null;
          if (n === 1) { heat(st, 25, 'caught out'); st.flags.writeups = num(st.flags.writeups) + 1; st.respect = Math.max(0, st.respect - 2); st.flags.noshop = podClock(st).day; toCell(this); Game.banner('Caught out after lockdown. Cuffed, walked back, written up: no commissary tomorrow.', 'warn', 6); Snd.sting('bad'); st.flags.noshop = podClock(st).day + 1; }
          else this.goHole(n === 2 ? 6 : 12, 'Caught out after lockdown again.');
          return;
        }
      }
    }
    // the shadow: with high heat an officer keeps near you in the day
    if (num(st.heat) >= 50 && ph.id === 'open') { const c = st.cos.find(z => z.roam) || st.cos[0]; c.sh = num(c.sh) - dt; if (c.sh <= 0) { c.sh = 6; this.route(c, me.t, me.x + (Math.random() - 0.5) * 160, me.y + (Math.random() - 0.5) * 80); } }
    // bumping people and officers
    const vx = me.x - px, vy = me.y - py, sp = Math.hypot(vx, vy), running = Input.dev.main.held.sprint;
    const touch = (o, isCO) => {
      if (o.t !== me.t || pt !== me.t) return;
      o.bumpCD = Math.max(0, num(o.bumpCD) - dt);
      const dx = o.x - me.x, dy = o.y - me.y, d = Math.hypot(dx, dy);
      if (d > 23 || sp < 0.35 || (vx * dx + vy * dy) / (d * sp + 1e-6) < 0.35) { o.bumpT = 0; return; }
      o.bumpT = num(o.bumpT) + dt; if (o.bumpCD > 0 || (o.bumpT < 0.12 && !running)) return;
      o.bumpCD = 2.4; o.bumpT = 0; Snd.sfx('thud', { v: 0.4 });
      if (isCO) { heat(st, 25, 'hands on an officer'); say(o, TEMPER.co, 2.4); me.x -= dx / d * 22; me.y -= dy / d * 22; if (this.hit(me.t, me.x, me.y, 11)) { me.x += dx / d * 22; me.y += dy / d * 22; } return; }
      this.bump(o, running ? 2 : 1);
    };
    for (const n of st.people) touch(n, false);
    for (const c of st.cos) touch(c, true);
    // anger cools, and the angriest come looking for you
    let hunter = null;
    for (const n of st.people) {
      if (n.anger > 0) n.anger = Math.max(0, n.anger - gm / 240);
      n.confCD = Math.max(0, num(n.confCD) - dt);
      if (n.hunt > 0) { n.hunt -= dt; if (ph.id !== 'open' || n.anger < 3) n.hunt = 0; else hunter = n; }
    }
    if (hunter) {
      hunter.rt = num(hunter.rt) - dt; if (hunter.rt <= 0) { hunter.rt = 1.6; hunter.wait = 999; this.route(hunter, me.t, me.x, me.y); }
      if (hunter.t === me.t && Math.hypot(hunter.x - me.x, hunter.y - me.y) < 34 && hunter.confCD <= 0 && !Game.ov.length) { hunter.hunt = 0; hunter.path = []; this.confront(hunter); }
    } else if (ph.id === 'open' && Math.random() < dt * 0.05) { const h = st.people.find(n => n.anger >= 3 && !n.hunt && n.confCD <= 0); if (h) { h.hunt = 40; Game.note(h.name + ' is looking for you.', 3.5); } }
    // kites and replies on their way
    if (st.q && st.q.length) { const due = st.q.filter(e => e.at <= st.t); if (due.length) { st.q = st.q.filter(e => e.at > st.t); for (const e of due) this.kiteArrives(e); } }
    // kites sometimes come unasked
    if (gm > 0 && st.stats.met >= 3 && Math.random() < gm / 60 * 0.05) { const fr = st.people.filter(n => n.met && n.resp >= 8 && !(n.anger >= 2)); if (fr.length) { const n = fr[Math.floor(Math.random() * fr.length)]; (st.q = st.q || []).push({ at: st.t + 1, from: n.id, kind: 'gossip' }); } }
    if (this.myBub) { this.myBub.t -= dt; if (this.myBub.t <= 0) this.myBub = null; }
    for (const c of st.cos) if (c.bub) { c.bub.t -= dt; if (c.bub.t <= 0) c.bub = null; }
    for (const b of (this.bangs || [])) b.t -= dt; this.bangs = (this.bangs || []).filter(b => b.t > -0.6);
  };
  P.bump = function (n, k) {
    const st = this.st, mult = n.role === 'nails' || n.role === 'lou' ? 1.5 : n.role === 'deacon' ? 0.5 : 1;
    n.anger = num(n.anger) + k * mult; n.resp -= 2 * k; n.ang = Math.atan2(st.me.y - n.y, st.me.x - n.x);
    const lv = Math.floor(n.anger);
    if (n.role === 'deacon' && lv <= 1) { say(n, 'Peace, friend. Mind your feet.'); return; }
    if (lv <= 1) { say(n, TEMPER.warn); return; }
    if (lv === 2) { say(n, TEMPER.shove); st.respect = Math.max(0, st.respect - 1); st.mood = clamp(st.mood - 3, 0, 100); const dx = st.me.x - n.x, dy = st.me.y - n.y, d = Math.hypot(dx, dy) || 1; for (let i = 0; i < 6; i++) { const nx = st.me.x + dx / d * 4, ny = st.me.y + dy / d * 4; if (!this.hit(st.me.t, nx, ny, 11)) { st.me.x = nx; st.me.y = ny; } } Input.haptic(30); return; }
    if (n.confCD <= 0 && !Game.ov.length) this.confront(n);
  };
  P.confront = function (n) {
    const st = this.st; n.confCD = 25; n.ang = Math.atan2(st.me.y - n.y, st.me.x - n.x); n.path = []; say(n, TEMPER.square, 3);
    const soups = podN(st.inv, 'ramen'), calm = () => { st.flags.calmed = num(st.flags.calmed) + 1; if (st.flags.calmed >= 3) Fun.feat('p_peace'); };
    Game.push(podMenu(n.name + ' squares up', [
      { label: 'Apologise', sub: 'He cools down a lot. People see you back off.', act: () => { Game.pop(); n.anger = 1; st.respect = Math.max(0, st.respect - 2); st.mood = clamp(st.mood - 4, 0, 100); say(n, 'Yeah. You are sorry.'); calm(); } },
      { label: 'Pay him a soup', sub: soups ? 'Square it with a soup. No hard feelings.' : 'You have no soups.', dis: soups ? false : 'No soups.', act: () => { Game.pop(); podAdd(st.inv, 'ramen', -1); podAdd(n.inv, 'ramen', 1); n.anger = 0; n.resp += 1; say(n, 'We are square.'); calm(); } },
      { label: 'Stand your ground', sub: 'A scuffle. You may win respect, or lose a lot. Officers nearby will see.', act: () => { Game.pop(); this.scuffle(n); } }
    ], { text: '"' + n.bub.text + '" ' + n.name + ' is in your face, and people are turning to look.', onClose: () => { n.hunt = 30; } }));
    Snd.sting('warn');
  };
  P.scuffle = function (n) {
    const st = this.st, odds = clamp(0.35 + st.respect / 120 + (st.hunger - 50) / 300 - (n.role === 'lou' || n.role === 'nails' ? 0.15 : 0), 0.15, 0.85), win = Math.random() < odds;
    Snd.sfx('thud'); Snd.sfx('thud', { v: 0.6 }); Input.haptic(60); this.fade = 0.35;
    if (win) { st.respect += 6; n.anger = 2; n.resp += 2; Fun.feat('p_scrap'); Game.banner('A shove, a scramble, and ' + n.name.split(' ')[0] + ' backs off. People saw. Respect +6.', 'star', 5); }
    else { st.respect = Math.max(0, st.respect - 3); st.mood = clamp(st.mood - 15, 0, 100); st.hunger = clamp(st.hunger - 8, 0, 100); n.anger = 1.5; Game.banner('You end up on the floor. ' + n.name.split(' ')[0] + ' walks off. Respect -3.', 'warn', 5); }
    const co = sameTierCO(this, 380);
    if (co) { say(co, 'Break it up!', 2.4); heat(st, 35, 'fighting'); if (num(st.heat) >= 70) this.goHole(6, 'Fighting on the tier.'); else { st.flags.writeups = num(st.flags.writeups) + 1; Game.note(co.name + ' saw it. Written up for fighting.', 4); } }
  };
  // ---- angry people will not deal with you, and gifts cool them
  const talk = P.talk;
  P.talk = function (n) {
    if (num(n.anger) < 2 || !n.met) return talk.call(this, n);
    const st = this.st; if (n.anger >= 3) return this.confront(n);
    Game.push(podMenu(n.name + ' (angry)', [
      { label: 'Apologise', sub: 'Swallow it. He cools down.', act: () => { Game.pop(); n.anger = Math.max(0, n.anger - 1.5); st.respect = Math.max(0, st.respect - 1); say(n, 'Hm. Fine.'); } },
      { label: 'Give something', sub: 'A gift goes a long way.', act: () => { Game.pop(); this.gift(n); } },
      { label: 'Leave it', act: () => Game.pop() }
    ], { text: n.name + ' does not want to talk to you. "' + TEMPER.shove[Math.floor(Math.random() * TEMPER.shove.length)] + '"' }));
  };
  for (const m of ['trade', 'warAsk']) { const f = P[m]; P[m] = function (n) { if (num(n.anger) >= 2) { Fun.pop(n.name.split(' ')[0] + ' will not deal with you right now.'); return; } return f.call(this, n); }; }
  const gift = P.gift;
  P.gift = function (n) { const r0 = n.resp; gift.call(this, n); const m = Game.ov[Game.ov.length - 1]; if (!m || !m.close) return; const c = m.close; m.close = function () { if (n.resp > r0 && num(n.anger) > 0) { n.anger = Math.max(0, n.anger - 2); Fun.pop(n.name.split(' ')[0] + ' cools off.'); } return c.apply(this, arguments); }; };
  // ---- heat costs you
  for (const m of ['phone', 'work']) { const f = P[m]; P[m] = function () { if (num(this.st.heat) >= 40) { Game.note('"Not for you. Not today." The officer does not even look up. (CO heat ' + Math.round(this.st.heat) + ')', 3.5); return; } return f.apply(this, arguments); }; }
  const sk = P.shakedown;
  P.shakedown = function (ck) { if (num(this.st.heat) < 60) return sk.call(this, ck); const r0 = Math.random; let first = true; Math.random = () => (first ? (first = false, 0.05) : r0()); try { return sk.call(this, ck); } finally { Math.random = r0; } };

  // ---- at the bars
  const fa = P.findAct;
  P.findAct = function () {
    const a = fa.call(this), st = this.st, me = st.me, c = this.myCell();
    if (me.t === c.t && myIn(this, false) && Math.hypot(me.x - c.dx, me.y - (c.top ? 104 : 656)) < 30) return { label: 'At the bars', fn: () => this.bars() };
    return a;
  };
  P.bars = function () {
    const st = this.st, ph = this.phase(), paper = podN(st.inv, 'paper');
    Game.push(podMenu('At the bars', [
      { label: 'Bang on the bars', sub: ph.id === 'open' ? 'Noise. Officers do not like noise.' : 'The tier may join in. The officers will not like it.', act: () => { Game.pop(); this.bang(); } },
      { label: 'Fish a kite', sub: paper ? 'Write a note and send it down the line to someone you know.' : 'You need writing paper (commissary, $1).', dis: paper ? (st.stats.met ? false : 'You do not know anyone yet.') : 'No paper.', act: () => { Game.pop(); this.kiteTo(); } },
      { label: 'Yell down the tier', sub: 'Call to people, ask for a soup, say goodnight.', act: () => { Game.pop(); this.yell(); } }
    ], { text: ph.locked ? 'The bars are cold. The tier is quiet, mostly.' : 'You lean on the bars and watch the tier.' }));
  };
  P.bang = function () {
    const st = this.st, ph = this.phase(), c = this.myCell(), T = PodMap.tiers[c.t], ck = podClock(st), recent = st.t - num(st.lastBang) < 30;
    st.lastBang = st.t; this.bangs = this.bangs || []; this.bangs.push({ x: c.dx, y: c.top ? 120 : 640, t: 0.8, t0: 0.8, me: true }); Snd.sfx('thud'); setTimeout(() => Snd.sfx('thud'), 160); setTimeout(() => Snd.sfx('thud'), 320); Input.haptic(40);
    let join = 0; const odds = clamp(0.15 + st.respect / 60, 0.15, 0.9);
    if (ph.id !== 'open') for (const cc of T.cells) { if (cc === c) continue; const who = st.people.filter(n => n.ht === cc.t && n.t === cc.t && n.c === cc.i && n.act !== 'sleep'); if (who.length && Math.random() < odds) { join++; this.bangs.push({ x: cc.dx, y: cc.top ? 120 : 640, t: 0.8 + join * 0.18, t0: 0.8 + join * 0.18 }); } }
    heat(st, (recent ? 12 : 6) + join, 'banging');
    if (join) { Game.note(join + (join === 1 ? ' cell bangs' : ' cells bang') + ' along with you. The whole tier rattles.', 3.5); st.mood = clamp(st.mood + 4, 0, 100); if (join >= 3 && !st.day['bangR' + ck.day]) { st.day['bangR' + ck.day] = 1; st.respect += 2; } if (join >= 5) Fun.feat('p_tier'); }
    else if (ph.id !== 'open') Game.note('Nobody joins in. Somebody yells "Shut up!"', 3);
    if (ph.id !== 'open' && st.hunger < 30 && !st.day['sack' + ck.day]) { st.day['sack' + ck.day] = 1; st.hunger = clamp(st.hunger + 25, 0, 100); heat(st, 8); setTimeout(() => { if (Game.scene === this) Game.note('A CO comes to the bars. "What." You point at your stomach. He slides a sack lunch through the slot. "Not again."', 6); }, 900); }
    else if (num(st.heat) >= 70) { st.flags.writeups = num(st.flags.writeups) + 1; Game.banner('An officer bangs back with a baton. Written up for disturbing the tier.', 'warn', 5); }
  };
  P.kiteTo = function () {
    const st = this.st, met = st.people.filter(n => n.met).sort((a, b) => b.resp - a.resp);
    const pick = n => { Game.pop(); Game.push(podMenu('Kite to ' + n.name, [
      { label: 'Ask a favour', sub: 'If they like you, they send something.', act: () => send(n, 'ask') },
      { label: 'Make peace', sub: num(n.anger) >= 1 ? 'They are angry with you. This helps.' : 'Clear the air.', act: () => send(n, 'peace') },
      { label: 'Say thanks', sub: 'A kind word on paper. They will remember it.', act: () => send(n, 'thanks') },
      { label: 'Warn them off', sub: 'People will hear you are not soft. They will not like you for it.', act: () => send(n, 'warn') }
    ], { text: 'Tier ' + n.t + ', cell ' + this.cellOf(n).no + '. Respect ' + Math.round(n.resp) + (num(n.anger) >= 1 ? ', angry with you' : '') + '.' })); };
    const send = (n, kind) => { Game.pop(); podAdd(st.inv, 'paper', -1); const mins = 25 + Math.floor(Math.random() * 70) + Math.abs(n.t - st.cell.t) * 15; (st.q = st.q || []).push({ at: st.t + mins, to: n.id, kind }); this.kiteFly = { t: 1.4 }; Snd.sfx('page'); Fun.pop('KITE SENT  ·  ~' + Math.round(mins / 60 * 10) / 10 + ' h'); };
    Game.push(podMenu('Fish a kite to...', met.map(n => ({ label: n.name, sub: 'Tier ' + n.t + '  ·  respect ' + Math.round(n.resp) + (num(n.anger) >= 1 ? '  ·  angry' : ''), act: () => pick(n) })), { vis: 9 }));
  };
  P.kiteArrives = function (e) {
    const st = this.st, n = st.people[e.to != null ? e.to : e.from]; if (!n) return; const first = n.name.split(' ')[0], pickL = l => l[Math.floor(Math.random() * l.length)];
    if (e.reply) {
      let line = e.text; if (e.item) { podAdd(st.inv, e.item, 1); line += '  (+1 ' + PODI[e.item].n + ')'; }
      Game.banner('A kite slides under your door from ' + first + ': "' + line + '"', 'star', 6); Snd.sfx('page'); Fun.feat('p_kite'); return;
    }
    if (e.kind === 'gossip') { Game.banner('A kite from ' + first + ': "' + pickL(TEMPER.kiteGossip) + '"', 'star', 6); Snd.sfx('page'); return; }
    const back = (text, item) => (st.q = st.q || []).push({ at: st.t + 20 + Math.floor(Math.random() * 60), to: n.id, reply: true, text, item });
    if (e.kind === 'ask') { const can = Object.keys(n.inv).filter(k => PODI[k] && !PODI[k].dish && !PODI[k].contra && PODI[k].v <= 3 && n.inv[k] > 0); if (n.resp >= 8 && num(n.anger) < 1 && can.length) { const k = can[Math.floor(Math.random() * can.length)]; podAdd(n.inv, k, -1); n.resp -= 2; back(pickL(TEMPER.kiteAsk), k); } else back(pickL(TEMPER.kiteNo)); }
    else if (e.kind === 'peace') { const a0 = num(n.anger); n.anger = Math.max(0, a0 - 2); n.resp += 2; back(a0 >= 1 ? pickL(TEMPER.kitePeace) : 'We were never at war. Thanks though.'); if (a0 >= 1) { st.flags.calmed = num(st.flags.calmed) + 1; if (st.flags.calmed >= 3) Fun.feat('p_peace'); } }
    else if (e.kind === 'thanks') { n.resp += 3; back(pickL(TEMPER.kiteThanks)); }
    else if (e.kind === 'warn') { n.anger = num(n.anger) + 2; st.respect += 2; back(pickL(TEMPER.kiteWarn)); }
  };
  P.yell = function () {
    const st = this.st, me = st.me, ph = this.phase(), ck = podClock(st), tierMet = st.people.filter(n => n.met && n.t === me.t).sort((a, b) => b.resp - a.resp).slice(0, 5);
    const shout = text => { this.myBub = { text, t: 2.6 }; Snd.sfx('chime', { v: 0.25 }); if (ph.id !== 'open') heat(st, 3); };
    const rows = tierMet.map(n => ({ label: 'Call out to ' + n.name.split(' ')[0], sub: 'Cell ' + this.cellOf(n).no, act: () => { Game.pop(); shout('Hey! ' + n.name.split(' ')[0] + '!'); setTimeout(() => { if (Game.scene === this) say(n, num(n.anger) >= 2 ? 'Do not talk to me.' : TEMPER.yellBack, 3); }, 700); if (!st.day['yell' + n.id + ck.day] && num(n.anger) < 2) { st.day['yell' + n.id + ck.day] = 1; n.resp += 1; } } }));
    rows.push({ label: '"Anybody got a soup?"', sub: st.day['soup' + ck.day] ? 'You already asked today.' : 'Someone who likes you might fish one over.', dis: st.day['soup' + ck.day] ? 'Already asked today.' : false, act: () => { Game.pop(); shout('Anybody got a soup?'); st.day['soup' + ck.day] = 1; const giver = st.people.find(n => n.t === me.t && n.resp >= 5 && num(n.anger) < 1 && podN(n.inv, 'ramen') > 2 && st.respect >= 12); if (giver) { podAdd(giver.inv, 'ramen', -1); (st.q = st.q || []).push({ at: st.t + 15, to: giver.id, reply: true, text: 'Here. You owe me.', item: 'ramen' }); setTimeout(() => { if (Game.scene === this) say(giver, 'Sending one down!', 2.5); }, 700); } else setTimeout(() => { if (Game.scene === this) Game.note('Silence, then laughter from somewhere on the tier.', 3); }, 800); } });
    if (ph.id === 'lock') rows.push({ label: '"Goodnight, tier!"', sub: 'Most nights somebody answers.', act: () => { Game.pop(); shout('Goodnight, tier!'); const awake = st.people.filter(n => n.t === me.t && n.met).slice(0, 4); awake.forEach((n, i) => setTimeout(() => { if (Game.scene === this) say(n, TEMPER.night[Math.floor(Math.random() * TEMPER.night.length)], 2.6); }, 600 + i * 450)); if (!st.day['gn' + ck.day]) { st.day['gn' + ck.day] = 1; st.mood = clamp(st.mood + 6, 0, 100); } } });
    rows.push({ label: 'Holler at the officers', sub: 'Feels good for a second. Heat +10.', act: () => { Game.pop(); shout('Hey, CO! When is chow?!'); heat(st, 10, 'hollering'); const co = st.cos.find(c => c.t === me.t) || st.cos[0]; setTimeout(() => { if (Game.scene === this) say(co, 'Pipe down!', 2.4); }, 700); st.respect += st.day['holler' + ck.day] ? 0 : 1; st.day['holler' + ck.day] = 1; } });
    Game.push(podMenu('Yell down the tier', rows, { text: ph.id === 'open' ? 'Half the tier is out. Your voice carries anyway.' : 'Voices carry at night, bar to bar.' }));
  };

  // ---- drawing: anger marks, officer shouts, your shout, banging, a kite on the line, the heat gauge
  const rd = P.render;
  P.render = function (ctx) {
    rd.call(this, ctx);
    const st = this.st, me = st.me, Z = 1.25, vw = W / Z, vh = H / Z, cx = clamp(me.x - vw / 2, Math.min(0, POD.MW - vw), Math.max(0, POD.MW - vw)), cy = clamp(me.y - vh / 2 - 10, -50, POD.MH - vh + 40), S = (x, y) => [(x - cx) * Z, (y - cy) * Z];
    for (const n of st.people) {
      if (n.t !== me.t || num(n.anger) < 1) continue; const [sx, sy] = S(n.x, n.y), lv = Math.floor(n.anger), col = lv >= 3 ? '#d0463c' : lv === 2 ? '#e39a45' : 'rgba(230,230,230,0.8)';
      ctx.fillStyle = 'rgba(0,0,0,0.7)'; ctx.fillRect(sx - 8, sy - 38, 16, 13); ctx.strokeStyle = col; ctx.lineWidth = 1.5; ctx.strokeRect(sx - 7.5, sy - 37.5, 15, 12); txt(ctx, lv >= 3 ? '!!' : '!', sx, sy - 27.5, 9, col, 'center', { outline: false, fixed: true });
      if (n.hunt > 0) { ctx.strokeStyle = 'rgba(208,70,60,' + (0.5 + 0.4 * Math.sin(Game.time * 8)) + ')'; ctx.lineWidth = 2; ctx.strokeRect(sx - 17, sy - 17, 34, 34); }
    }
    for (const c of st.cos) { if (c.t !== me.t) continue; const [sx, sy] = S(c.x, c.y); if (c.bub) UI.bubble(ctx, c.bub.text, sx, sy - 22, clamp(c.bub.t * 2, 0, 1)); if (c.chase) { ctx.strokeStyle = 'rgba(208,70,60,' + (0.5 + 0.5 * Math.sin(Game.time * 10)) + ')'; ctx.lineWidth = 2; ctx.strokeRect(sx - 18, sy - 18, 36, 36); } }
    if (this.myBub) { const [sx, sy] = S(me.x, me.y); UI.bubble(ctx, this.myBub.text, sx, sy - 30, clamp(this.myBub.t * 2, 0, 1)); }
    for (const b of (this.bangs || [])) { if (b.t > b.t0 - 0.05 || b.t < -0.5 || me.t !== (b.tier || st.cell.t)) continue; const [sx, sy] = S(b.x, b.y), k = clamp(-b.t / 0.5, 0, 1), j = (1 - k) * 3 * Math.sin(Game.time * 60); txt(ctx, 'BANG', sx + j, sy - 10 - k * 14, 11 + (b.me ? 3 : 0), 'rgba(255,255,255,' + (1 - k) + ')', 'center', { fixed: true }); }
    for (const b of (this.bangs || [])) if (b.t <= b.t0 && b.t > b.t0 - 0.05) b.t0 = b.t - 0.06;
    if (this.kiteFly) { this.kiteFly.t -= Game.rdt || 0.016; const c = this.myCell(), k = 1 - this.kiteFly.t / 1.4; if (me.t === c.t) { const [sx, sy] = S(c.dx + k * 500, c.top ? 128 : 632); ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(S(c.dx, 0)[0], sy); ctx.lineTo(sx, sy); ctx.stroke(); ctx.fillStyle = '#f2efe8'; ctx.fillRect(sx - 5, sy - 3, 10, 6); } if (this.kiteFly.t <= 0) this.kiteFly = null; }
  };
  const hud = P.hud;
  P.hud = function (ctx, st, ph, ck) {
    hud.call(this, ctx, st, ph, ck);
    const h = num(st.heat); if (h >= 1) { ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(8, 86, 250, 5); ctx.fillStyle = h >= 60 ? '#d0463c' : '#e39a45'; ctx.fillRect(8, 86, 250 * h / 100, 5); txt(ctx, 'CO HEAT ' + Math.round(h), 250, 61, 9, h >= 60 ? '#e8705f' : '#e39a45', 'right', { outline: false }); }
    if (st.late) { const k = 0.5 + 0.5 * Math.sin(Game.time * 9); ctx.fillStyle = 'rgba(208,70,60,' + (0.15 + 0.15 * k) + ')'; ctx.fillRect(0, 0, W, 6); ctx.fillRect(0, H - 6, W, 6); txt(ctx, 'GET IN YOUR CELL', W / 2, 156, 16, '#ff7a66', 'center'); }
  };
  // minimap: angry people in red
  const hud2 = P.hud;
  P.hud = function (ctx, st, ph, ck) {
    hud2.call(this, ctx, st, ph, ck); if (Save.s.podMap === false) return;
    const mw = 140, mh = 76, k = mw / POD.MW, x0 = W - 228 - 72, y0 = 92, me = st.me;
    for (const n of st.people) if (n.t === me.t && num(n.anger) >= 2) { ctx.fillStyle = n.anger >= 3 ? '#d0463c' : '#e39a45'; ctx.fillRect(x0 + n.x * k - 1.5, y0 + n.y * (mh / POD.MH) - 1.5, 3, 3); }
  };
  // a tip on arrival, and a feat for a clean stay
  const en = P.enter;
  P.enter = function (p) { en.call(this, p); const st = this.st; if (!p.resume && st.tips) st.tips.splice(2, 0, 'Mind your space. Walk into people and they take it personally; run into them and they take it worse. And be in your cell when the doors lock: the officers keep score.', 'At your cell bars you can bang, fish a kite to someone you know, or yell down the tier. Kites need writing paper from the commissary.'); };
  const pf = podFinish;
  podFinish = function (st, p, esc) { if (!num(st.flags.writeups) && num(st.heat) < 1 && !esc) Fun.feat('p_clean'); return pf(st, p, esc); };
})();
if (DEBUG) window.__tempers = TEMPER;
