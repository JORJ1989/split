/* ==========================================================================
   SECTION 45: RELEASE 2.2 - THE VISITING ROOM
   - A new place off tier 1: the visiting room. Eight glass booths with
     phones on both sides, and a contact room with tables, vending machines
     and a kids' corner, watched by an officer at a podium.
   - Visits are scheduled, not handed out: an officer calls your name, and
     you have twenty minutes to get to the visiting door by the sally port.
     Miss it and they leave. In the hole, on lockdown or on a sanction and
     they are turned away at the gate.
   - Your visitors are your own people (the survivors from your run), or
     family when you have none. Each has a bond with you that visits,
     calls and letters keep alive.
   - At the glass you pick up the phone and talk: news from outside, how
     they really are, how it is in here, money on your books, letters, the
     plan for after. A hand on the glass. At a contact visit you can hold
     hands, and ask them to bring something in, which means a strip search
     on the way out.
   - Other inmates have visits too: the booths fill up, people laugh, cry
     and argue behind the glass.
   ========================================================================== */
const VISIT_WIN = [[540, 640], [840, 970], [1140, 1260]];
const VISIT_BOOTHS = [0, 1, 2, 3, 4, 5, 6, 7].map(i => ({ i, x0: 80 + i * 110, bx: 135 + i * 110 }));
const VISIT_TABLES = [[1110, 300], [1270, 300], [1110, 530], [1270, 530]];
const OUTSIDE_FAMILY = [['Ruth', 'your sister'], ['Mama Iris', 'your mother'], ['Theo', 'your brother'], ['Nell', 'your oldest friend'], ['Sam', 'your partner'], ['Aunt Vera', 'your aunt'], ['Jonah', 'your cousin'], ['Pip', 'your kid']];
const VISIT_NEWS = ['The roof held through the storm. Mostly.', 'The ration lines are shorter this month. Nobody knows why.', 'The bakery on Mill Street opened again. Two loaves a family.', 'There was a wedding on our street. Everyone brought one thing.', 'The Grey Coats moved their checkpoint to the bridge.', 'The kids planted beans in the yard. Three came up.', 'The radio says the talks are going well. The radio always says that.', 'We traded the old bike for a sack of potatoes. Good potatoes.', 'The neighbour\'s dog had puppies. Eight of them. We are keeping none. Probably.', 'The power came on for two hours on Sunday. Everyone ran a bath.', 'Somebody painted your name on the wall by the school. Nice letters.', 'The water is clean again. They say.', 'We fixed the stove. It only smokes a little now.', 'The market moved to the old church. Better roof.', 'Old Hoskins asked after you. He says keep your chin up.', 'The snow came early. We are burning the bad chairs first.', 'A letter came for you from the council. We will keep it.', 'The cat came back. Thin, but back.', 'Prices went up again. Eggs are a fortune.', 'We have been saving your bed for you. Nobody sleeps in it.'];
const VISIT_SELF = ['Honestly? Tired. But okay.', 'I got work at the depot. Long days.', 'I have not been sleeping well. I worry about you in here.', 'I am angry at you, a little. I am mostly glad to see you.', 'I started reading again. The library has three books.', 'I am fine. Stop asking. I am fine.', 'I took the long way here so I would have time to stop crying.', 'Better than last time. The cough is gone.', 'I keep setting a place for you at dinner. Habit.', 'I met someone. I will tell you about it next time.', 'Busy. Good busy.', 'I miss you. That is all of it, really.', 'I sold my coat to pay for the bus. Do not make that face.', 'I have been walking a lot. It helps.', 'Scared, sometimes. Of the street. Of everything.'];
const VISIT_ROOM_LINES = ['I love you.', 'Did you get my letter?', 'You look thin.', 'Tell Mama I am fine.', 'Three more months. Three.', 'Do not cry. Do not.', 'How are the kids?', 'Put money on my books?', 'I am sorry. I am.', 'Look at you!', 'Hold the phone closer.', 'Ten minutes!', 'He drew you a picture.', 'I said no. NO.', 'You promised.', 'I will be home for her birthday.'];
Object.assign(PODI, { pouch: { n: 'Tobacco pouch', v: 12, contra: 1, d: 'Came in through the visiting room. Worth a lot on the tier.' } });
Object.assign(FUN_FEATS, {
  v_first: { n: 'Behind the Glass', d: 'Have a visit in the visiting room.' }, v_ten: { n: 'Regulars', d: 'Have ten visits.' },
  v_contact: { n: 'Contact', d: 'Have a contact visit.' }, v_smuggle: { n: 'Under the Table', d: 'Get something through a contact visit and the strip search.' }, v_hands: { n: 'Hand on the Glass', d: 'Put your hand on the glass five times.' }
});
POD_PLACES[9] = 'VISITING ROOM';

(function addVisitRoom() {
  const b0 = PodMap.build;
  PodMap.build = function () {
    b0.call(this); if (this.tiers[9]) return;
    const s = [{ x: -40, y: -40, w: POD.MW + 80, h: 40 }, { x: -40, y: POD.MH, w: POD.MW + 80, h: 40 }, { x: -40, y: 0, w: 40, h: POD.MH }, { x: POD.MW, y: 0, w: 40, h: POD.MH }];
    s.push({ x: 0, y: 0, w: 990, h: 346 });                                  // the visitors' side, behind the glass and the counter
    for (const b of VISIT_BOOTHS) s.push({ x: b.x0 - 3, y: 346, w: 6, h: 80 });   // booth dividers
    s.push({ x: VISIT_BOOTHS[7].x0 + 107, y: 346, w: 6, h: 80 });
    s.push({ x: 990, y: 0, w: 16, h: 560 }, { x: 990, y: 640, w: 16, h: 120 });   // the wall to the contact room, with a door
    s.push({ x: 1006, y: 0, w: 394, h: 56 });                                // vending machines
    for (const [x, y] of VISIT_TABLES) s.push({ x: x - 36, y: y - 22, w: 72, h: 44 });
    s.push({ x: 660, y: 590, w: 80, h: 34 });                                 // the officer's podium
    this.tiers[9] = { t: 9, solid: s, doors: [], cells: [], grid: {}, objs: [{ type: 'vdoor', x: 60, y: 730 }] };
    this.tiers[1].objs.push({ type: 'visitdoor', x: 24, y: 560 });
  };
})();

(function () {
  const P = PodScene.prototype, short = n => String(n).split(' ')[0], clampv = v => clamp(v, 0, 100);
  const civ = h => 'hsl(' + h + ',32%,44%)';
  const inWin = m => VISIT_WIN.find(w => m >= w[0] && m < w[1]);
  /* ---------- who comes to see you ---------- */
  P.outside = function () {
    const st = this.st;
    if (st.outside) { const i = st.outside.findIndex(o => o.sid && o.sid === st.me.id); if (i >= 0) { const used = st.outside.map(o => o.name), f = OUTSIDE_FAMILY.find(([n]) => used.indexOf(n) < 0) || ['Ruth', 'your sister']; st.outside[i] = { k: i, sid: null, name: f[0], rel: f[1], bond: 55, money: 15, hue: Math.floor(Math.random() * 360), visits: 0, letters: 0, write: false, smuggle: null, skin: 40, hair: 25, style: 'short' }; } return st.outside; }
    const run = Game.run, out = [], used = {};
    const mates = run ? run.surv.filter(s => !s.dead && !s.gone && s.id !== st.me.id && SURVIVORS[s.id]) : [];
    for (const s of mates.slice(0, 4)) { const d = SURVIVORS[s.id]; out.push({ k: out.length, sid: s.id, name: d.short || d.name, rel: 'from the house', bond: 55 + Math.floor(Math.random() * 20), money: 20, hue: (s.hueC ? s.hueC()[0] : (d.hue || [30])[0]), visits: 0, letters: 0, write: false, smuggle: null }); used[d.short || d.name] = 1; }
    const fam = OUTSIDE_FAMILY.slice().sort(() => Math.random() - 0.5);
    while (out.length < 3) { const [n, rel] = fam.pop(); if (used[n]) continue; out.push({ k: out.length, sid: null, name: n, rel, bond: 45 + Math.floor(Math.random() * 30), money: 15, hue: Math.floor(Math.random() * 360), visits: 0, letters: 0, write: false, smuggle: null, skin: 25 + Math.floor(Math.random() * 45), hair: 10 + Math.floor(Math.random() * 60), style: ['short', 'bun', 'pony', 'grey', 'cap'][Math.floor(Math.random() * 5)] }); }
    return (st.outside = out);
  };
  P.visLook = function (v) {
    if (v.sid && this.lookOf) { const L = this.lookOf(v.sid); return Object.assign({}, L, { acc: L.acc }); }
    return { skin: [24, 34, v.skin || 45], hair: v.hair || 25, style: v.style || 'short', acc: '', bw: 1, bh: 1, hue: [v.hue, 40, 45] };
  };
  P.queueVisit = function (k, at, kind) { const st = this.st; st.visits = st.visits || []; st.visits.push({ k, at, kind: kind || 'glass', state: 'wait' }); st.visits.sort((a, b) => a.at - b.at); };
  const fr = P.fresh;
  P.fresh = function (p) {
    const st = fr.call(this, p); st.flags.visit = 1;  // the old instant visit (#48) gives way to the room
    st.visits = []; st.vstats = { n: 0, glass: 0, contact: 0, hands: 0 };
    if (p.mode !== 'year') { const D = d => (d - 1) * 1440 - POD.BOOK; st._planV = [[0, D(2) + 850 + Math.random() * 60], [1, D(3) + 555 + Math.random() * 40, 0.6]]; }
    return st;
  };
  const en = P.enter;
  P.enter = function (p) {
    en.call(this, p); const st = this.st; st.visits = st.visits || []; st.vstats = st.vstats || { n: 0, glass: 0, contact: 0, hands: 0 };
    if (st._planV) { this.outside(); for (const [k, at, ch] of st._planV) if (Math.random() < (ch || 1)) this.queueVisit(k % st.outside.length, at, 'glass'); st._planV = null; }
  };
  P.visitBlocked = function () {
    const st = this.st, D = st.disc || {};
    if (st.seg) return st.seg.kind === 'adseg' ? 'You are in ad-seg.' : 'You are in the hole.';
    if (st.major && st.t < st.major.until) return 'The jail is on major lockdown.';
    if (num(D.noPhone) > st.t) return 'You are on a sanction: no visits.';
    if (num(st.noVisitUntil) > st.t) return 'Your visits are suspended.';
    return null;
  };
  P.curVisit = function () { const st = this.st; return (st.visits || []).find(v => v.state === 'called' || v.state === 'live' || v.state === 'over'); };
  const say = (w, t, d) => { w.bub = { text: t, t: d || 2.8 }; };
  // ---- the clock: calling, waiting, missing, ending
  const up = P.update;
  P.update = function (dt) {
    up.call(this, dt); if (Game.scene !== this || !this.st.visits) return; const st = this.st, me = st.me, ck = podClock(st), ph = this.phase();
    for (const v of st.visits) {
      const who = this.outside()[v.k]; if (!who) { v.state = 'done'; continue; }
      if (v.state === 'over' && me.t !== 9) { v.state = 'done'; continue; }
      if (v.state === 'wait' && st.t >= v.at) {
        const blk = this.visitBlocked(), w = inWin(ck.m);
        if (blk) { v.state = 'turned'; who.bond = clampv(who.bond - 3); st.mood = clampv(st.mood - 6); Game.banner(who.name + ' came to visit and was turned away at the gate. ' + blk, 'warn', 6); if (st.year) st.year.log.push({ d: ck.day, t: who.name + ' was turned away at the gate.' }); continue; }
        if (ph.id !== 'open' || !w || Game.ov.length || this.curVisit() || st.inf) { if (!w || ck.m > w[1] - 25) { v.state = 'missed'; who.bond = clampv(who.bond - 2); } continue; }
        v.state = 'called'; v.until = st.t + 25; v.booth = v.kind === 'contact' ? Math.floor(Math.random() * 4) : [2, 3, 4, 5][Math.floor(Math.random() * 4)];
        Game.banner('"' + short(me.name).toUpperCase() + '! VISIT!" ' + who.name + ' (' + who.rel + ') is here. Visiting door, tier 1, by the sally port.', 'star', 7); Snd.sfx('chime'); Snd.sfx('unlock');
        const co = st.cos.find(c => c.t === me.t); if (co) say(co, 'Visit for ' + short(me.name) + '!', 3);
        this.fillRoom(v);
      } else if (v.state === 'called' && st.t > v.until && me.t !== 9) {
        v.state = 'missed'; who.bond = clampv(who.bond - 6); st.mood = clampv(st.mood - 8); Game.banner(who.name + ' waited twenty minutes and left.', 'warn', 6); Snd.sting('bad'); if (st.year) st.year.log.push({ d: ck.day, t: 'You missed a visit from ' + who.name + '.' });
      } else if (v.state === 'live' || v.state === 'over') {
        // the visitor walks in, sits, and walks out
        const tgt = v.state === 'over' ? v.door : v.seat, vp = v.vp, d = Math.hypot(tgt.x - vp.x, tgt.y - vp.y), sp = 70 * dt;
        if (d > sp) { vp.x += (tgt.x - vp.x) / d * sp; vp.y += (tgt.y - vp.y) / d * sp; vp.ang = Math.atan2(tgt.y - vp.y, tgt.x - vp.x); vp.walk = num(vp.walk) + dt * 9; } else { vp.x = tgt.x; vp.y = tgt.y; vp.ang = v.kind === 'contact' ? Math.PI / 2 : Math.PI / 2; if (v.state === 'over' && !v.gone) v.gone = true; }
        if (me.t === 9 && st.t > num(v.hardEnd) + 20 && v.state === 'over') this.leaveVisit(v, true);
        if (v.state === 'live' && (ph.soon || ph.id !== 'open')) { this.endVisit(v, 'The officer calls time. Count is coming.'); }
        if (me.t !== 9 && v.state === 'live' && st.t > v.until + 30) { v.state = 'done'; who.bond = clampv(who.bond - 4); }
      }
    }
    if (st.visits.length > 40) st.visits = st.visits.filter(v => v.state === 'wait' || v.state === 'called' || v.state === 'live' || v.state === 'over').concat(st.visits.filter(v => !(v.state === 'wait' || v.state === 'called' || v.state === 'live' || v.state === 'over')).slice(-10));
    // the room: other people's visits murmur on
    if (me.t === 9 && st.vroom) for (const p of st.vroom) { p.cd = num(p.cd) - dt; if (p.cd <= 0) { p.cd = 3 + Math.random() * 7; p.bub = { text: VISIT_ROOM_LINES[Math.floor(Math.random() * VISIT_ROOM_LINES.length)], t: 2.6, vis: Math.random() < 0.5 }; } if (p.bub) { p.bub.t -= dt; if (p.bub.t <= 0) p.bub = null; } }
  };
  P.fillRoom = function (v) {
    const st = this.st, pairs = [], used = { [v.booth]: 1 }, r = () => Math.random();
    const n = 2 + Math.floor(r() * 4);
    for (let i = 0; i < n; i++) {
      const contact = v.kind === 'contact' ? r() < 0.6 : r() < 0.35; const max = contact ? 4 : 8; let b = Math.floor(r() * max), tries = 0; while ((used[(contact ? 'c' : '') + b] || (!contact && v.kind === 'glass' && b === v.booth) || (contact && v.kind === 'contact' && b === v.booth)) && tries++ < 10) b = Math.floor(r() * max); if (tries >= 10) continue; used[(contact ? 'c' : '') + b] = 1;
      const pos = contact ? { x: VISIT_TABLES[b][0], y: VISIT_TABLES[b][1] + 46, vx: VISIT_TABLES[b][0], vy: VISIT_TABLES[b][1] - 46 } : { x: VISIT_BOOTHS[b].bx, y: 392, vx: VISIT_BOOTHS[b].bx, vy: 300 };
      pairs.push(Object.assign(pos, { contact, skin: 28 + Math.floor(r() * 44), hair: 8 + Math.floor(r() * 50), look: this.lookFor ? this.lookFor({ id: 900 + Math.floor(r() * 9000) }) : null, vhue: Math.floor(r() * 360), vskin: 28 + Math.floor(r() * 44), vhair: 8 + Math.floor(r() * 60), kid: r() < 0.2, cd: r() * 4 }));
    }
    st.vroom = pairs;
  };
  P.goVisit = function (v) {
    const st = this.st, me = st.me, who = st.outside[v.k];
    v.state = 'live'; v.until = st.t + 30; v.hardEnd = st.t + 45; v.topics = 0; v.used = {};
    if (v.kind === 'contact') { const [tx, ty] = VISIT_TABLES[v.booth]; v.seat = { x: tx, y: ty - 46 }; v.door = { x: 1380, y: 120 }; v.mine = { x: tx, y: ty + 46 }; v.vp = { x: 1380, y: 120, ang: Math.PI }; }
    else { const b = VISIT_BOOTHS[v.booth]; v.seat = { x: b.bx, y: 300 }; v.door = { x: 30, y: 150 }; v.mine = { x: b.bx, y: 392 }; v.vp = { x: 30, y: 150, ang: 0 }; }
    me.t = 9; me.x = 70; me.y = 700; me.ang = -Math.PI / 2; this.view = 9; this.fade = 1; Snd.sfx('creak');
    Game.note(v.kind === 'contact' ? 'The contact room. Table ' + (v.booth + 1) + '. ' + who.name + ' is coming through the far door.' : 'Booth ' + (v.booth + 1) + '. ' + who.name + ' is on the other side of the glass.', 4);
  };
  // ---- the talk
  P.visitTalk = function (v) {
    const st = this.st, who = st.outside[v.k], me = st.me, contact = v.kind === 'contact', ck = podClock(st);
    if (!v.seated) {
      v.seated = true; me.x = v.mine.x; me.y = v.mine.y; me.ang = -Math.PI / 2; st.vstats.n++; who.visits++; st.vstats[contact ? 'contact' : 'glass']++;
      Fun.feat('v_first'); if (st.vstats.n >= 10) Fun.feat('v_ten'); if (contact) Fun.feat('v_contact');
      if (st.year) { st.year.stats.visits = num(st.year.stats.visits) + 1; st.year.log.push({ d: ck.day, t: 'Visit from ' + who.name + (contact ? ' (contact).' : ' (glass).') }); }
      who.bond = clampv(who.bond + 6); st.mood = clampv(st.mood + 6 + Math.round(who.bond / 12));
      if (contact && who.smuggle) { podAdd(st.inv, who.smuggle, 1); v.carry = who.smuggle; who.smuggle = null; }
    }
    const opening = who.bond < 25 ? 'You have not called in weeks. I almost did not come.' : who.bond > 75 ? 'There you are. Let me look at you.' : 'Hey. Hey, you.';
    const O = { w: 600, text: (contact ? who.name + ' hugs you, too long, until the officer clears his throat. ' : who.name + ' picks up the phone on the other side of the glass. ') + '"' + opening + '"' + (v.carry ? '  Under the table, a hand presses something small into yours.' : '') };
    const said = t => { O.text = '"' + t + '"'; };
    const spend = (m, b, mood) => { v.topics++; st.t += m || 6; if (b) who.bond = clampv(who.bond + b); if (mood) st.mood = clampv(st.mood + mood); };
    const rows = () => {
      const r = [], left = 5 - v.topics;
      if (left > 0) {
        if (!v.used.news) r.push({ label: 'How is everyone?', act: () => { v.used.news = 1; spend(6, 2, 3); said(VISIT_NEWS[Math.floor(Math.random() * VISIT_NEWS.length)]); } });
        if (!v.used.self) r.push({ label: 'How are you, really?', act: () => { v.used.self = 1; spend(6, 4, 2); said(VISIT_SELF[Math.floor(Math.random() * VISIT_SELF.length)]); } });
        if (!v.used.inside) r.push({ label: 'Tell them how it is in here', sub: 'The truth, or the easy version.', act: () => Game.push(podMenu('How is it in there?', [
          { label: 'Tell the truth', sub: 'It helps you. It worries them.', act: () => { Game.pop(); v.used.inside = 1; spend(8, 3, 6); said(num(st.flags.writeups) ? 'You got written up? Be careful. Please. Just do your time.' : 'I hate that you are in there. I am glad you told me.'); } },
          { label: '"It is fine. Do not worry about me."', act: () => { Game.pop(); v.used.inside = 1; spend(4, 1, -1); said('You always say that. I never believe you.'); } }
        ], { w: 520 })) });
        if (!v.used.money) r.push({ label: 'Ask for money on your books', sub: who.bond < 25 ? 'They are not feeling generous.' : 'They have ' + (who.money > 10 ? 'a little' : who.money > 0 ? 'not much' : 'nothing') + ' to spare.', act: () => { v.used.money = 1; v.topics++; st.t += 4;
          if (who.bond >= 25 && who.money > 0) { const amt = Math.min(who.money, st.year ? 10 + Math.floor(Math.random() * 25) : 5 + Math.floor(Math.random() * 8)); who.money -= amt; who.asked = num(who.asked) + 1; st.books += amt; who.bond = clampv(who.bond - (who.asked > 2 ? 6 : 2)); said(who.asked > 2 ? 'Again? ... Fine. $' + amt + '. It is the last for a while.' : 'I will put $' + amt + ' on your books on the way out.'); Snd.sfx('box'); if (st.year) st.year.stats.deposits = num(st.year.stats.deposits) + amt; }
          else said(who.bond < 25 ? 'You only ever call when you want something.' : 'We do not have it right now. I am sorry.'); } });
        if (!v.used.write) r.push({ label: 'Ask them to write to you', act: () => { v.used.write = 1; spend(4, 2, 2); who.write = true; said('I will. Every week. You write back, okay?'); if (!st.year) { st.flags.reply = ck.day + 1; st.flags.replied = 0; } } });
        if (!v.used.after) r.push({ label: 'Talk about when you get out', act: () => { v.used.after = 1; spend(7, 5, 6); said(['First thing, a real breakfast. Eggs. Real ones.', 'Your room is waiting. I aired it out.', 'We will go down to the river. Like before.', 'There might be work at the depot. I asked.'][Math.floor(Math.random() * 4)]); } });
        if (!contact && !v.used.hand) r.push({ label: 'Put your hand on the glass', act: () => { v.used.hand = 1; spend(2, 2, 3); st.vstats.hands++; if (st.vstats.hands >= 5) Fun.feat('v_hands'); said('... (They put their hand against yours. The glass is cold.)'); } });
        if (contact && !v.used.hand) r.push({ label: 'Hold their hand', sub: 'The officer at the podium is watching.', act: () => { v.used.hand = 1; spend(3, 3, 4); st.heat = clamp(num(st.heat) + 2, 0, 100); said('... (Their hand is warm. Neither of you says anything for a while.)'); } });
        if (contact && !v.used.ask && !who.smuggle) r.push({ label: 'Ask them to bring something in next time', sub: 'A tobacco pouch is worth a lot in here. If they find it, it is a ticket for you and a ban for them.', act: () => { v.used.ask = 1; v.topics++; if (who.bond < 50 || Math.random() < 0.25) { who.bond = clampv(who.bond - 5); said('No. Do not ask me that. I am not doing that.'); } else { who.smuggle = 'pouch'; said('... (They look at the officer, then back at you, and nod once.)'); } } });
      }
      r.push({ label: 'Say goodbye', sub: left > 0 ? left + ' things left to say before time is up' : 'Time is up.', act: () => { Game.pop(); this.endVisit(v, null); } });
      return r;
    };
    Game.push(podMenu('Visit: ' + who.name + '  (' + who.rel + ')', rows, Object.assign(O, { right: () => (contact ? 'CONTACT' : 'BOOTH ' + (v.booth + 1)) + '   Bond ' + Math.round(who.bond), onClose: () => { if (v.state === 'live') this.endVisit(v, null); } })));
  };
  P.endVisit = function (v, why) {
    const st = this.st, who = st.outside[v.k]; if (v.state !== 'live') return; v.state = 'over'; v.hardEnd = st.t;
    if (!v.seated) { who.bond = clampv(who.bond - 2); }
    Game.note(why || (who.name + (v.kind === 'contact' ? ' hugs you again and walks to the far door. She does not look back. It is easier that way.' : ' puts the phone down, waves, and is gone.').replace('She does', 'They do')), 4.5);
  };
  P.leaveVisit = function (v, escorted) {
    const st = this.st, me = st.me, who = st.outside[v.k]; if (v.leaving) return; v.leaving = true;
    const back = () => { v.state = 'done'; me.t = 1; me.x = 60; me.y = 560; this.view = 1; this.fade = 1; st.vroom = null; Snd.sfx('creak'); if (escorted) Game.note('An officer walks you back to the pod.', 3); };
    if (v.kind !== 'contact') return back();
    // contact visits end in a strip search
    const F = st.fac || {}, k = { northgate: 0.55, riverside: 0.38, county: 0.33, harbour: 0.22, armoury: 0.28 }[F.id] || 0.33, carry = v.carry && num(st.inv[v.carry]) > 0;
    const found = carry && Math.random() < k + num(st.heat) / 250;
    Game.push(podMenu('Strip search', [{ label: 'Get dressed', act: () => {
      Game.pop();
      if (found) { podAdd(st.inv, v.carry, -1); st.flags.writeups = num(st.flags.writeups) + 1; Game.lastWarn = 'Contraband passed at a contact visit.'; st.heat = clamp(num(st.heat) + 25, 0, 100); who.bond = clampv(who.bond - 8); st.noVisitUntil = st.t + (st.year ? 30 * 1440 : 24 * 60); Game.banner('They found it. A write-up for you, and ' + who.name + ' is banned from visits' + (st.year ? ' for thirty days.' : '.'), 'warn', 7); Snd.sting('bad'); if (st.year) st.year.log.push({ d: podClock(st).day, t: 'Caught with contraband after a contact visit. ' + who.name + ' banned for 30 days.' }); }
      else if (carry) { Fun.feat('v_smuggle'); Game.banner('Clean, they say. The pouch is in your pocket. Worth a lot on the tier.', 'star', 5); }
      back();
    } }], { w: 520, text: found ? 'Off. All of it. Squat. Cough. An officer runs a gloved thumb along the seam of your waistband, and stops.' : 'Off. All of it. Squat. Cough. The officer barely looks. "Dress."' }));
  };
  // ---- where you can go and what you can do
  const fa = P.findAct;
  P.findAct = function () {
    const st = this.st, me = st.me, v = this.curVisit && this.curVisit();
    if (me.t === 9) {
      if (v && v.state === 'live') { const d = Math.hypot(v.mine.x - me.x, v.mine.y - me.y); if (d < 46) return { label: v.kind === 'contact' ? 'Sit down with ' + st.outside[v.k].name : 'Pick up the phone', fn: () => this.visitTalk(v) }; }
      if (Math.hypot(60 - me.x, 730 - me.y) < 60) return { label: v && v.state === 'live' && !v.seated ? 'Leave (skip the visit)' : 'Back to the pod', fn: () => { if (v && v.state === 'live') this.endVisit(v, 'You leave before you sit down. ' + st.outside[v.k].name + ' watches you go.'); if (v) this.leaveVisit(v, false); else { me.t = 1; me.x = 60; me.y = 560; this.view = 1; this.fade = 1; } } };
      return null;
    }
    const a = fa.call(this);
    if (me.t === 1 && Math.hypot(24 - me.x, 560 - me.y) < 52) {
      if (v && v.state === 'called') return { label: 'Go to your visit (' + st.outside[v.k].name + ')', fn: () => this.goVisit(v) };
      return a || { label: 'Visiting door', fn: () => Fun.pop(this.nextVisitText()) };
    }
    return a;
  };
  P.nextVisitText = function () {
    const st = this.st, nx = (st.visits || []).find(v => v.state === 'wait');
    if (!nx) return 'No visits on the list for you.';
    const c = podClock({ t: nx.at }), now = podClock(st); return 'Next on the list for you: ' + st.outside[nx.k].name + ', ' + (c.day === now.day ? 'today' : 'day ' + c.day) + ' around ' + hhmm(c.m) + '.';
  };
  // the doors do not lock on you while you are in the visiting room
  const op = P.onPhase;
  P.onPhase = function (a, b, ck) { const st = this.st; if (st.me.t !== 9) return op.call(this, a, b, ck); const v = this.curVisit(); if (v && v.state === 'live') this.endVisit(v, 'Count. The officer calls time.'); if (v) this.leaveVisit(v, true); else { st.me.t = 1; st.me.x = 60; st.me.y = 560; this.view = 1; } return op.call(this, a, b, ck); };

  /* ---------- drawing ---------- */
  const da = P.drawArea;
  P.drawArea = function (ctx, t, ph) {
    if (da) da.call(this, ctx, t, ph); const st = this.st, tm = Game.time, v = this.curVisit && this.curVisit();
    if (t === 1) {
      const called = v && v.state === 'called';
      ctx.fillStyle = '#2a2c30'; ctx.fillRect(0, 520, 14, 80); ctx.fillStyle = called ? '#d9b44a' : '#596069'; ctx.fillRect(0, 524, 10, 72); ctx.fillStyle = 'rgba(255,255,255,0.25)'; ctx.fillRect(2, 528, 2, 64);
      ctx.fillStyle = '#d6dadd'; ctx.fillRect(16, 506, 60, 12); txt(ctx, 'VISITS', 46, 515, 7.5, '#2a2c30', 'center', { outline: false });
      if (called) { const b = Math.sin(tm * 5) * 3; ctx.fillStyle = '#d9b44a'; ctx.fillRect(30 + b, 552, 14, 14); txt(ctx, '!', 37 + b, 563, 10, '#1a1a1a', 'center', { outline: false }); }
      return;
    }
    if (t !== 9) return;
    // the visitors' side: warm floor, the counter, the glass
    ctx.fillStyle = '#8a7a66'; ctx.fillRect(0, 0, 990, 346); ctx.fillStyle = 'rgba(0,0,0,0.06)'; for (let x = 0; x < 990; x += 30) ctx.fillRect(x, 0, 1, 346); for (let y = 0; y < 346; y += 30) ctx.fillRect(0, y, 990, 1);
    ctx.fillStyle = '#a8adb3'; ctx.fillRect(0, 346, 1006, 414); ctx.fillStyle = 'rgba(0,0,0,0.05)'; for (let x = 0; x < 1006; x += 40) ctx.fillRect(x, 346, 1, 414); for (let y = 346; y < 760; y += 40) ctx.fillRect(0, y, 1006, 1);
    ctx.fillStyle = '#5c4632'; ctx.fillRect(20, 0, 40, 10); txt(ctx, 'VISITORS', 40, 22, 7, '#f0e8dc', 'center', { outline: false });
    for (const b of VISIT_BOOTHS) {
      ctx.fillStyle = '#6e5a48'; ctx.fillRect(b.x0 + 4, 300, 102, 18); ctx.fillStyle = '#8c7560'; ctx.fillRect(b.x0 + 4, 300, 102, 3);           // visitor counter
      ctx.fillStyle = '#4a4e55'; ctx.fillRect(b.x0 + 28, 262, 54, 22); ctx.fillStyle = '#6a7078'; ctx.fillRect(b.x0 + 30, 264, 50, 4);            // visitor stool
      ctx.fillStyle = '#c7ccd1'; ctx.fillRect(b.x0 + 4, 346, 102, 22); ctx.fillStyle = '#e4e7ea'; ctx.fillRect(b.x0 + 4, 346, 102, 3);           // our counter
      ctx.fillStyle = '#5b6066'; ctx.fillRect(b.x0 + 38, 380, 34, 26); ctx.fillStyle = '#7a8088'; ctx.fillRect(b.x0 + 40, 382, 30, 4);            // our stool
      for (const y of [322, 350]) { ctx.fillStyle = '#1e2024'; ctx.fillRect(b.x0 + 88, y - 4, 8, 14); ctx.strokeStyle = '#1e2024'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(b.x0 + 92, y + 10); ctx.quadraticCurveTo(b.x0 + 100, y + 18, b.x0 + 92, y + 22); ctx.stroke(); }
      txt(ctx, String(b.i + 1), b.x0 + 14, 362, 8, '#3a3e44', 'center', { outline: false });
    }
    // the glass: a long pane with frames and glare
    ctx.fillStyle = 'rgba(180,215,235,0.35)'; ctx.fillRect(70, 322, 900, 24); ctx.fillStyle = '#7d848c'; ctx.fillRect(70, 320, 900, 3); ctx.fillRect(70, 344, 900, 3);
    for (const b of VISIT_BOOTHS) { ctx.fillStyle = '#7d848c'; ctx.fillRect(b.x0 - 3, 300, 6, 126); }
    ctx.fillStyle = '#7d848c'; ctx.fillRect(VISIT_BOOTHS[7].x0 + 107, 300, 6, 126);
    ctx.save(); ctx.globalAlpha = 0.5; ctx.fillStyle = '#ffffff'; for (let x = 90; x < 960; x += 110) { const g = (x + tm * 12) % 110; ctx.fillRect(x + g * 0.3, 324, 18, 2); } ctx.restore();
    txt(ctx, 'NO PHYSICAL CONTACT  ·  30 MINUTES  ·  KEEP THE PHONE AT YOUR EAR', 530, 456, 8.5, 'rgba(40,44,50,0.55)', 'center', { outline: false });
    // the contact room
    ctx.fillStyle = '#b9a98c'; ctx.fillRect(1006, 56, 394, 704); ctx.fillStyle = 'rgba(0,0,0,0.05)'; for (let x = 1006; x < 1400; x += 36) ctx.fillRect(x, 56, 1, 704);
    ctx.fillStyle = '#2a2c30'; ctx.fillRect(990, 0, 16, 560); ctx.fillRect(990, 640, 16, 120); ctx.fillStyle = '#4d525a'; ctx.fillRect(990, 0, 16, 3);
    for (let i = 0; i < 5; i++) { const x = 1016 + i * 76; ctx.fillStyle = ['#a8423c', '#3c6ea8', '#3c8a5a', '#d9a03c', '#5a4a8a'][i]; ctx.fillRect(x, 6, 66, 46); ctx.fillStyle = 'rgba(210,235,255,0.7)'; ctx.fillRect(x + 6, 12, 36, 28); for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) { ctx.fillStyle = ['#e8c060', '#c04a3a', '#6a9a50'][(r + c + i) % 3]; ctx.fillRect(x + 9 + c * 11, 15 + r * 8, 8, 5); } ctx.fillStyle = '#1e2024'; ctx.fillRect(x + 48, 16, 12, 18); }
    for (const [x, y] of VISIT_TABLES) { ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(x - 33, y - 17, 72, 44); ctx.fillStyle = '#d8d2c4'; ctx.fillRect(x - 36, y - 22, 72, 44); ctx.fillStyle = '#ece8de'; ctx.fillRect(x - 36, y - 22, 72, 3); for (const dy of [-46, 46]) { ctx.fillStyle = '#6a7078'; ctx.fillRect(x - 13, y + dy - 12, 26, 24); ctx.fillStyle = '#8a9098'; ctx.fillRect(x - 11, y + dy - 10, 22, 4); } }
    ctx.fillStyle = '#c96a4a'; ctx.fillRect(1180, 640, 120, 90); ctx.fillStyle = '#e0a060'; ctx.fillRect(1186, 646, 108, 78); for (let i = 0; i < 6; i++) { ctx.fillStyle = ['#d04040', '#4060d0', '#40a050', '#e0c040'][i % 4]; ctx.fillRect(1196 + (i % 3) * 30, 660 + Math.floor(i / 3) * 30, 12, 12); }
    txt(ctx, 'CONTACT VISITS', 1200, 94, 10, 'rgba(60,50,40,0.5)', 'center', { outline: false }); txt(ctx, 'KIDS', 1240, 742, 7.5, '#5a3a2a', 'center', { outline: false });
    ctx.fillStyle = '#d6c08a'; ctx.fillRect(1388, 90, 12, 70); txt(ctx, 'IN', 1380, 84, 7, '#3a3020', 'center', { outline: false });
    // the officer's podium and the door back
    ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.fillRect(664, 596, 80, 34); ctx.fillStyle = '#3c4048'; ctx.fillRect(660, 590, 80, 34); ctx.fillStyle = '#545a63'; ctx.fillRect(660, 590, 80, 3); ctx.fillStyle = '#e8e4da'; ctx.fillRect(690, 598, 20, 14);
    this.drawPerson(ctx, 700, 642, -Math.PI / 2, { co: true, act: 'idle' });
    ctx.fillStyle = '#3c4046'; ctx.fillRect(20, 748, 80, 12); txt(ctx, 'TO THE POD', 60, 742, 7.5, '#e0e0e0', 'center');
    // a wall clock on the visitors' side
    const m = podClock(st).m, cx = 500, cy = 40; ctx.fillStyle = '#f2efe8'; ctx.beginPath(); ctx.arc(cx, cy, 13, 0, TAU); ctx.fill(); ctx.strokeStyle = '#2a2c30'; ctx.lineWidth = 1.6; ctx.stroke(); const ha = (m / 720) * TAU - Math.PI / 2, ma = (m % 60) / 60 * TAU - Math.PI / 2; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(ha) * 7, cy + Math.sin(ha) * 7); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(ma) * 10, cy + Math.sin(ma) * 10); ctx.stroke();
    // everyone else's visits
    for (const p of st.vroom || []) {
      this._civ = civ(p.vhue); this.drawMe(ctx, p.vx, p.vy + (p.kid ? 6 : 0), Math.PI / 2 + Math.sin(tm * 0.4 + p.vx) * 0.25, { skin: [24, 34, p.vskin], hair: p.vhair, style: p.kid ? 'short' : ['short', 'bun', 'pony', 'cap', 'grey'][p.vhair % 5], acc: '', bw: p.kid ? 0.7 : 1, bh: p.kid ? 0.7 : 1, hue: [p.vhue, 40, 45] }, 0); this._civ = null;
      this.drawPerson(ctx, p.x, p.y, -Math.PI / 2 + Math.sin(tm * 0.5 + p.x) * 0.2, { skin: p.skin, hair: p.hair, look: p.look, act: 'idle' });
      if (p.bub) { const bx = p.bub.vis ? p.vx : p.x, by = p.bub.vis ? p.vy - 30 : p.y + 30; setFont(ctx, 8.5); const w = ctx.measureText(p.bub.text).width + 12; ctx.fillStyle = 'rgba(245,242,235,0.92)'; ctx.fillRect(bx - w / 2, by - 12, w, 16); txt(ctx, p.bub.text, bx, by, 8.5, '#1a1a1a', 'center', { outline: false, normal: true }); }
    }
    // your visitor
    if (v && v.vp && (v.state === 'live' || (v.state === 'over' && !v.gone))) {
      const who = st.outside[v.k]; this._civ = civ(who.hue); this.drawMe(ctx, v.vp.x, v.vp.y, v.vp.ang, this.visLook(who), v.vp.walk); this._civ = null;
      txt(ctx, who.name, v.vp.x, v.vp.y - 22, 9, G.white, 'center');
      if (v.state === 'live' && !v.seated) { const b = Math.sin(tm * 5) * 3; ctx.strokeStyle = '#d9b44a'; ctx.lineWidth = 2; ctx.strokeRect(v.mine.x - 18, v.mine.y - 18 + b, 36, 36); }
    }
  };
  // a line in the HUD while a visit is on
  const hud = P.hud;
  P.hud = function (ctx, st, ph, ck) {
    hud.call(this, ctx, st, ph, ck); const v = this.curVisit && this.curVisit(); if (!v || this.sleeping) return; const who = st.outside[v.k];
    const s = v.state === 'called' ? 'VISIT: ' + who.name + ' is waiting  ·  visiting door, tier 1  ·  ' + Math.max(0, Math.ceil(v.until - st.t)) + ' min' : v.state === 'live' ? (v.seated ? 'VISIT: ' + who.name + '  ·  ' + Math.max(0, Math.ceil(v.until - st.t)) + ' min left' : 'VISIT: go to ' + (v.kind === 'contact' ? 'table ' : 'booth ') + (v.booth + 1)) : 'VISIT OVER: back to the pod (door, bottom left)';
    setFont(ctx, 10); const w = ctx.measureText(s).width + 28; ctx.fillStyle = 'rgba(40,32,10,0.88)'; ctx.fillRect(W / 2 - w / 2, 32, w, 20); ctx.fillStyle = '#d9b44a'; ctx.fillRect(W / 2 - w / 2, 32, 3, 20); txt(ctx, s, W / 2, 46, 10, '#f0dfa8', 'center', { outline: false });
  };
  // the pockets screen lists your people outside
  const pk = P.pockets;
  P.pockets = function () {
    pk.call(this); const m = Game.ov[Game.ov.length - 1], st = this.st; if (!m || !m.rows || !st.outside) return;
    m.rows.push({ head: 'YOUR PEOPLE OUTSIDE' });
    for (const o of st.outside) m.rows.push({ label: o.name + ' (' + o.rel + ')', sub: 'Bond ' + Math.round(o.bond) + '   Visits ' + o.visits + (o.letters ? '   Letters ' + o.letters : '') + (o.write ? '   writes to you' : ''), right: o.bond >= 70 ? 'CLOSE' : o.bond >= 40 ? 'OKAY' : o.bond >= 20 ? 'DISTANT' : 'LOST', act: () => {} });
    m.rows.push({ label: 'Visiting list', sub: this.nextVisitText(), act: () => {} });
  };
})();
if (DEBUG) window.__visits = { VISIT_BOOTHS, VISIT_TABLES, VISIT_WIN };
