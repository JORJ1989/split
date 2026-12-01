/* Autoplay (v2.4).
   Press F2 (or choose Autoplay in the pause menu) while you are in the shelter during the day. The AI takes over the
   survivor you are holding, jobs are handed out by need, time runs faster, and dialogs are answered for you.
   At dusk it stays in if there is enough food; otherwise it stops and leaves the night plan to you, because sorties
   and The Long Walk are not played by the AI. Press F2 again, or use any move key, to take over. */
setTimeout(function () {
  const AUTO = Game.autoplay = { on: false, speed: 4, jobT: 0, ovT: 0, note: '' };
  const HS = HomeScene.prototype, PS = PlayScene.prototype;

  function say(t, sub) { try { Game.toast(t, sub || '', 'star'); } catch (e) { /* toast not ready */ } }
  function stop(why) { if (!AUTO.on) return; AUTO.on = false; say('Autoplay off', why || 'You are in control.'); }
  function start() {
    const sc = Game.scene;
    if (!(sc instanceof HomeScene) || !sc.w || !sc.w.L.home) { say('Autoplay', 'Start it in the shelter during the day.'); return; }
    AUTO.on = true; AUTO.jobT = 0; AUTO.ovT = 0; say('Autoplay on', 'The AI runs the shelter. F2 or a move key takes over.');
  }
  AUTO.toggle = () => (AUTO.on ? stop() : start());

  /* Hand out jobs by need, once every few seconds. */
  function assignJobs(run) {
    const pres = Run.present(run).filter(s => !s.down);
    if (!pres.length) return;
    const free = pres.slice(), take = (pred, score) => { const c = free.filter(pred).sort((a, b) => score(b) - score(a))[0]; if (c) free.splice(free.indexOf(c), 1); return c; };
    const sick = pres.some(s => s.sick || s.wound || s.health < 60), low = pres.some(s => s.morale < 45);
    const wood = Run.count(run, 'wood'), raw = Run.count(run, 'raw'), water = Run.count(run, 'water'), dirty = Run.count(run, 'dirty');
    const night = Game.scene && Game.scene.dayT > 0.78;
    pres.forEach(s => { if (s.health < 25 || s.fatigue < 18) { s.job = 'rest'; free.splice(free.indexOf(s), 1); } });
    const cook = take(() => true, s => s.st.cook + (s.id === 'bea' ? 3 : 0)); if (cook) cook.job = raw > 0 && water > 0 || Run.count(run, 'herbs') > 0 ? 'cook' : (dirty > 0 ? 'water' : 'cook');
    const fix = take(() => true, s => s.st.str + (s.id === 'dov' ? 3 : 0)); if (fix) fix.job = (wood >= 4 || run.fire || run.gas) ? 'repair' : 'guard';
    if (sick || low) { const t = take(() => true, s => s.st.med + (s.id === 'marta' ? 3 : 0)); if (t) t.job = sick ? 'tend' : 'play'; }
    for (const s of free) s.job = night ? 'guard' : (low ? 'play' : (dirty > 0 ? 'water' : 'play'));
  }

  /* Press a key for a moment, the way a player would. */
  function tap(code) {
    try { window.dispatchEvent(new KeyboardEvent('keydown', { code, key: code === 'Enter' ? 'Enter' : code })); setTimeout(() => window.dispatchEvent(new KeyboardEvent('keyup', { code, key: code })), 60); } catch (e) { /* ignore */ }
  }

  /* Dialogs: answer them with the default. The night plan decides by the pantry. */
  function handleOverlay(dt) {
    AUTO.ovT += dt; if (AUTO.ovT < 0.9) return; AUTO.ovT = 0;
    const o = Game.ov[Game.ov.length - 1];
    if (o && o.plan) {
      const run = Game.run, n = Run.present(run).length, food = ['can', 'soup', 'raw', 'egg'].reduce((a, k) => a + Run.count(run, k), 0);
      if (food >= n * 2 + 1) o.plan.scout = 'none';
      else { stop('Supplies are low, so someone has to go out. Plan the night yourself; sorties are manual.'); return; }
    }
    if (AUTO.top !== o) { AUTO.top = o; AUTO.tries = 0; }
    AUTO.tries++;
    tap(o && o.plan ? 'Enter' : (AUTO.tries % 2 ? 'Escape' : 'Enter'));
  }

  /* Faster time while the AI is in charge: run the home update several times per frame. */
  const hu = HS.update;
  HS.update = function (dt) {
    hu.call(this, dt);
    if (!AUTO.on) return;
    const n0 = Game.ov.length;
    for (let i = 1; i < AUTO.speed && Game.ov.length === n0 && !Game.trans; i++) hu.call(this, dt);
  };
  const ctl = PS.control;
  PS.control = function (s) {
    if (AUTO.on && s.pl >= 0 && this.w.L.home) { homeAI(this.w, s, this.stepDt); return null; }
    return ctl.call(this, s);
  };

  /* Per-frame driver: jobs, dialogs, safety stops. */
  const gu = Game.update;
  Game.update = function (dt) {
    if (AUTO.on) {
      const sc = this.scene;
      if (!(sc instanceof HomeScene) || !this.run || this.run.over) stop('The shelter is no longer in play.');
      else if (this.ov.length) handleOverlay(dt);
      else { AUTO.jobT -= dt; if (AUTO.jobT <= 0) { AUTO.jobT = 6; try { assignJobs(this.run); } catch (e) { /* run not ready */ } }
        const st = Input.state(PS.devsFor ? sc.devsFor(0) : ['main']);
        if (st && (Math.abs(st.mx || 0) > 0.5)) stop('You took over.'); }
    }
    return gu.call(this, dt);
  };
  window.addEventListener('keydown', e => { if (e.code === 'F2' && !e.repeat) { e.preventDefault(); AUTO.toggle(); } });
}, 0);
