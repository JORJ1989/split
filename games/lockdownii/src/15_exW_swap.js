/* Switch player in jail (v2.3).
   Other people from your household are booked in with you. Press the Switch key (Tab) or use the pause menu to take over
   one of them. The person you were playing carries on by themselves in the pod, on the same schedule as every other inmate.
   Hunger, mood, books and pockets are shared: the crew looks after its own. */
(function () {
  const P = PodScene.prototype;
  const fresh = P.fresh;
  P.fresh = function (p) {
    const st = fresh.call(this, p), run = Game.run; if (!run || !run.surv) return st;
    const others = run.surv.filter(s => s.id !== st.me.id).slice(0, 3);
    const pool = st.people.filter(n => !n.role && n.t === st.cell.t && n.c !== st.cell.c);
    if (pool.length < others.length) pool.push(...st.people.filter(n => !n.role && !pool.includes(n)));
    others.forEach((s, i) => { const n = pool[i]; if (!n) return; n.mate = s.id; n.name = s.name; n.hue = s.hueC(); n.met = true; n.skin = 40 + i * 6; n.hair = 14 + i * 5; n.type = 'friend'; n.friend = true; });
    return st;
  };
  P.mates = function () { return this.st.people.filter(n => n.mate); };
  P.switchTo = function (n) {
    const st = this.st, me = st.me; if (!n || !n.mate || this.sleeping) return false;
    const mine = { id: me.id, name: me.name, hue: me.hue, t: me.t, x: me.x, y: me.y, ang: me.ang, cell: st.cell };
    const theirCell = { t: n.ht || n.t, c: n.c };
    // you become them, standing where they stand
    const sid = n.mate, s = Game.run && Game.run.surv.find(z => z.id === sid);
    me.id = sid; me.name = n.name; me.hue = s ? s.hueC() : n.hue; me.t = n.t; me.x = n.x; me.y = n.y; me.ang = n.ang || 0; me.walk = 0;
    // they become the person you were: a bunk-bound inmate on autopilot
    n.mate = mine.id; n.name = mine.name; n.hue = mine.hue; n.t = mine.t; n.x = mine.x; n.y = mine.y; n.ang = mine.ang; n.path = []; n.wait = 0; n.act = 'idle'; n.seat = null; n.goal = null;
    n.ht = st.cell.t; n.c = st.cell.c; n.b = 1;
    st.cell = { t: theirCell.t, c: theirCell.c }; this.view = me.t; this.act = null; this.cook = null; this.hold = 0;
    st.flags.swaps = (st.flags.swaps || 0) + 1;
    Snd.sfx('unlock'); Game.note('Now playing ' + me.name + '. ' + mine.name + ' carries on without you.', 4); this.fade = 1;
    return true;
  };
  P.switchMenu = function () {
    const m = this.mates(); if (!m.length) return Fun.pop('There is nobody from your household in here with you.');
    Game.push(podMenu('Switch player', m.map(n => ({ label: n.name, sub: 'On tier ' + n.t + '. Play as them; you carry on by yourself.', act: () => { Game.pop(); this.switchTo(n); } })).concat([{ label: 'Stay as ' + this.st.me.name, act: () => Game.pop() }])));
  };
  const up = P.update;
  P.update = function (dt) {
    if (!this.sleeping && !this.cook) { const pr = Input.state(['main']).press; if (pr.sw && this.mates().length) { if (this.mates().length === 1) this.switchTo(this.mates()[0]); else this.switchMenu(); return; } }
    return up.call(this, dt);
  };
  const pm = P.pauseMenu;
  P.pauseMenu = function () {
    pm.call(this); const m = Game.ov[Game.ov.length - 1]; if (!m || !m.rows || !this.mates().length) return;
    const i = Math.min(2, m.rows.length); m.rows.splice(i, 0, { label: 'Switch player', sub: 'Also the Tab key. Take over someone from your household.', act: () => { Game.pop(); this.switchMenu(); } });
  };
  const dp = P.drawPerson;
  P.drawPerson = function (ctx, x, y, a, o) {
    dp.call(this, ctx, x, y, a, o);
    if (o && o.mate) { ctx.save(); ctx.translate(x, y); ctx.strokeStyle = 'hsl(' + o.mate[0] + ',' + o.mate[1] + '%,' + Math.max(55, o.mate[2]) + '%)'; ctx.lineWidth = 2; ctx.globalAlpha = 0.85; ctx.beginPath(); ctx.ellipse(0, 0, 15, 15, 0, 0, TAU); ctx.stroke(); ctx.restore(); }
  };
})();
