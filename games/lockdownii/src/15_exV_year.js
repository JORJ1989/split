/* ==========================================================================
   SECTION 46: RELEASE 2.2 - A YEAR INSIDE (the jail-only mode)
   - A new mode: one year, 365 days, nothing but the jail. Sentenced on a
     real calendar date, booked into County for intake, and from there you
     work your way down (or up) through the system to the day they let you go.
   - Classification: an intake interview, then a review every 30 days.
     Custody points move with your record: Close custody sends you to
     Northgate, Medium to Riverside or Harbour, Minimum to the Old Armoury,
     and Trustee is earned. Every change of custody is a ride on the chain
     bus to a new jail, new faces and new politics (a friend may follow).
   - Work: seven jobs from tier orderly to trustee runner, each with a
     custody floor, pay per shift and a perk; Helper, Worker and Lead ranks.
   - Programs: GED, anger management, recovery group, culinary arts,
     carpentry, chapel study and re-entry; sessions on set weekdays,
     certificates, and days off your sentence.
   - Good time: clean months, programs and trustee status take days off;
     tickets put them back. The parole board sits at the halfway mark.
   - Time: play any day live, or do time from your bunk: get through
     today, a week, or until something happens. Skipped days are lived by
     your routine (work, classes, rec, hustle, canteen, calls), with letters,
     visits, drama, tickets and turnover on the tiers, and a log of it all.
   - Seasons and holidays, a birthday, milestones, a year book, autosave
     every morning and Continue from the mode menu.
   ========================================================================== */
const YEAR_KEY = 'ashen-year-1';
const YMONTHS = [['January', 31], ['February', 28], ['March', 31], ['April', 30], ['May', 31], ['June', 30], ['July', 31], ['August', 31], ['September', 30], ['October', 31], ['November', 30], ['December', 31]];
const YWEEK = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const YCUSTODY = {
  intake: { n: 'Intake', s: 'INTAKE', r: 0, fac: 'county', d: 'County, while they work out what to do with you.' },
  close: { n: 'Close custody', s: 'CLOSE', r: 1, fac: 'northgate', d: 'Northgate: cameras, four officers, and very little you are allowed to do.' },
  medium: { n: 'Medium custody', s: 'MEDIUM', r: 2, fac: ['riverside', 'harbour'], d: 'Riverside or Harbour: jobs, classes, glass visits.' },
  minimum: { n: 'Minimum custody', s: 'MINIMUM', r: 3, fac: 'armoury', d: 'The Old Armoury: two officers, cold stone, contact visits, the good jobs.' },
  trustee: { n: 'Trustee', s: 'TRUSTEE', r: 4, fac: null, d: 'Trusted. Extra pay, extra good time, the runner job, contact visits.' }
};
const YCUST_ORDER = ['close', 'medium', 'minimum', 'trustee'];
const YJOBS = {
  orderly: { n: 'Tier orderly', min: 1, pay: [0.5, 0.75, 1], d: 'Mop, sweep, hand out tissue. Nobody wants it, everybody needs it.' },
  kitchen: { n: 'Kitchen', min: 2, pay: [1, 1.5, 2], d: 'Four a.m. starts. You eat better than anyone.' },
  laundry: { n: 'Laundry', min: 2, pay: [0.75, 1.25, 1.5], d: 'Hot, loud, and you hear everything.' },
  library: { n: 'Library clerk', min: 2, pay: [0.75, 1, 1.5], d: 'Quiet. Classes go faster when you work among books.' },
  maintenance: { n: 'Maintenance crew', min: 3, pay: [1.25, 2, 2.75], d: 'Pipes, wiring and keys you are not allowed to keep.' },
  barber: { n: 'Barbershop', min: 3, pay: [1, 1.5, 2], d: 'Everybody comes to you eventually. Tips in soups.' },
  runner: { n: 'Trustee runner', min: 4, pay: [2, 3, 4], d: 'Messages, carts and errands all over the jail. The best job there is.' }
};
const YJOB_RANKS = [['Helper', 0], ['Worker', 12], ['Lead', 35]];
const YPROGS = {
  ged: { n: 'GED class', ses: 24, days: [0, 2, 4], gt: 20, cp: 8, min: 1, d: 'Reading, writing, maths. A diploma at the end.' },
  anger: { n: 'Anger management', ses: 12, days: [1, 3], gt: 7, cp: 6, min: 1, d: 'Twelve sessions in a circle of plastic chairs.' },
  recovery: { n: 'Recovery group', ses: 16, days: [0, 3], gt: 10, cp: 4, min: 1, d: 'Coffee, stories and one day at a time.' },
  culinary: { n: 'Culinary arts', ses: 20, days: [1, 3, 5], gt: 10, cp: 5, min: 2, d: 'Knife skills with plastic knives. A food handler card at the end.' },
  carpentry: { n: 'Carpentry shop', ses: 20, days: [0, 2, 4], gt: 10, cp: 5, min: 3, d: 'Real tools, counted twice a day.' },
  chapel: { n: 'Chapel study', ses: 10, days: [6], gt: 5, cp: 3, min: 1, d: 'Sunday mornings with Deacon and a borrowed book.' },
  reentry: { n: 'Re-entry class', ses: 8, days: [2], gt: 5, cp: 2, min: 1, after: 240, d: 'Housing, work, how to fill in a form. For the last months.' }
};
const YHOLIDAYS = [[0, 1, 'New Year\'s Day', 'A paper hat on every tray. Someone counts down at noon, just to have done it.'], [1, 14, 'Valentine\'s Day', 'Cards drawn on the backs of commissary forms go out with the mail.'], [5, 21, 'Midsummer', 'The longest day. The light through the high windows lasts until lockdown.'], [9, 31, 'Halloween', 'Somebody made a mask out of a paper plate. The officers pretend not to see.'], [10, 26, 'Harvest Supper', 'Turkey loaf, real gravy and a slice of pie. The whole jail goes quiet to eat.'], [11, 25, 'Midwinter', 'A tree made of green trays on the dayroom wall. Carols on tier 3.'], [11, 31, 'New Year\'s Eve', 'At midnight the whole jail bangs on the bars. Nobody gets written up.']];
const YEAR_LOG_FIGHT = ['Got into it with someone over the TV.', 'A shove at chow turned into a fight.', 'Somebody owed you, and would not pay.', 'You stepped in when someone was jumped.'];
Object.assign(FUN_FEATS, {
  y_30: { n: 'Thirty Days', d: 'Do thirty days in A Year Inside.' }, y_90: { n: 'A Season Inside', d: 'Do ninety days.' }, y_180: { n: 'Halfway', d: 'Reach the halfway mark of a year.' },
  y_out: { n: 'A Year Inside', d: 'Walk out at the end of a one-year sentence.' }, y_parole: { n: 'Paroled', d: 'Get parole from the board.' }, y_ged: { n: 'Diploma', d: 'Finish the GED class.' },
  y_trustee: { n: 'Trustee', d: 'Make trustee.' }, y_lead: { n: 'Lead Hand', d: 'Make Lead at a job.' }, y_clean: { n: 'Clean Ninety', d: 'Ninety days without a ticket.' },
  y_prog3: { n: 'Lifelong Learner', d: 'Finish three programs in one sentence.' }, y_wait: { n: 'Somebody Waiting', d: 'Walk out with three people still close to you.' }, y_bus: { n: 'Chain Bus', d: 'Be transferred to another jail.' }
});
MODES.push({ id: 'year', n: 'A Year Inside', d: 'A one-year sentence, nothing but the jail. Intake, classification, transfers, jobs, classes, visits, the parole board, and the day they let you go. Saves every morning.', kind: 'scene', scene: 'Pod', coop: 1, more: true });
MODE_BY_ID.year = MODES[MODES.length - 1];

/* ---------- the calendar ---------- */
const Year = {
  dayStart: d => (d - 1) * 1440 - POD.BOOK,
  date(y, day) { let m = y.sm, d = y.sd + day - 1; while (d > YMONTHS[m][1]) { d -= YMONTHS[m][1]; m = (m + 1) % 12; } return { m, d, wd: (y.wd0 + day - 1) % 7 }; },
  fmt(y, day, long) { const D = this.date(y, day); return long ? YWEEK[D.wd] + ' ' + D.d + ' ' + YMONTHS[D.m][0] : YWEEK[D.wd].slice(0, 3) + ' ' + D.d + ' ' + YMONTHS[D.m][0].slice(0, 3); },
  season(y, day) { const m = this.date(y, day).m; return m === 11 || m <= 1 ? 'winter' : m <= 4 ? 'spring' : m <= 7 ? 'summer' : 'autumn'; },
  holiday(y, day) { const D = this.date(y, day); if (D.m === y.bm && D.d === y.bd) return [D.m, D.d, 'Your birthday', 'Nobody in here knows. Then somebody does: a honey bun with a match stuck in it.']; return YHOLIDAYS.find(h => h[0] === D.m && h[1] === D.d) || null; },
  relDay(y) { let r = 366 - y.good + y.lost; if (y.parole.state === 'granted') r = Math.min(r, y.parole.date); return r; },
  custodyFor(y, pts) { const served = num(y.cur) - 1; if (pts >= 85 && served >= 90 && y.clean >= 45) return 'trustee'; return pts >= 65 ? 'minimum' : pts >= 35 ? 'medium' : 'close'; },
  facFor(c, cur) { const f = YCUSTODY[c].fac; if (!f) return cur; return Array.isArray(f) ? (f.indexOf(cur) >= 0 ? cur : f[Math.floor(Math.random() * f.length)]) : f; },
  rank: c => YCUSTODY[c].r,
  jobRank: j => (j.shifts >= YJOB_RANKS[2][1] ? 2 : j.shifts >= YJOB_RANKS[1][1] ? 1 : 0),
  /* saving: people and officers by reference, the facility by id */
  pack(st) {
    const ppl = new Set(st.people), cos = new Set(st.cos);
    return JSON.stringify(st, function (k, v) {
      if (this === st && (k === 'p' || k === 'search' || k === 'ball' || k === 'vroom')) return undefined;
      if (this === st && k === 'fac') return { __fac: v.id };
      if (k === 'plot' && ppl.has(this)) return undefined;
      if (v && typeof v === 'object') { if (ppl.has(v) && this !== st.people) return { __p: v.id }; if (cos.has(v) && this !== st.cos) return { __c: st.cos.indexOf(v) }; }
      return v;
    });
  },
  unpack(s) {
    const st = JSON.parse(s), fix = o => { if (!o || typeof o !== 'object') return o; if (o.__p != null) return st.people[o.__p]; if (o.__c != null) return st.cos[o.__c]; if (o.__fac) return FAC[o.__fac] || FAC.county; for (const k in o) o[k] = fix(o[k]); return o; };
    for (const k in st) if (k !== 'people' && k !== 'cos') st[k] = fix(st[k]);
    for (const n of st.people) for (const k in n) n[k] = fix(n[k]);
    if (st.plots) for (const q of st.plots.list) if (q.state === 'live' && q.A && q.A.resp != null) q.A.plot = q;
    return st;
  },
  save(st) { try { localStorage.setItem(YEAR_KEY, this.pack(st)); st.year.savedAt = Date.now(); return true; } catch (e) { return false; } },
  load() { try { const s = localStorage.getItem(YEAR_KEY); return s ? this.unpack(s) : null; } catch (e) { return null; } },
  peek() { try { const s = localStorage.getItem(YEAR_KEY); if (!s) return null; const m = /"cur":(\d+)/.exec(s), f = /"fac":\{"__fac":"(\w+)"\}/.exec(s), c = /"custody":"(\w+)"/.exec(s); return { day: m ? +m[1] : 1, fac: f ? f[1] : 'county', custody: c ? c[1] : 'intake' }; } catch (e) { return null; } },
  wipe() { try { localStorage.removeItem(YEAR_KEY); } catch (e) { /* ignore */ } }
};
const FAC_CO_NAMES = { riverside: ['Warder Gray', 'Warder Pell', 'Warder Moss'], armoury: ['Grey Coat Hale', 'Grey Coat Sorn'], northgate: ['CO Harlan', 'CO Vance', 'CO Ruiz', 'CO Okafor'], harbour: ['Guard Dorsey', 'Guard Kim', 'Guard Wexler'] };
function facCos(F) {
  const c = [{ name: 'CO Harlan', t: 1, x: 200, y: 420, path: [], wait: 0 }, { name: 'CO Vance', t: 1, x: 1180, y: 300, path: [], wait: 5 }, { name: 'CO Ruiz', t: 3, x: 1250, y: 500, path: [], wait: 2, roam: true }];
  if (F.cos === 4) c.push({ name: 'CO Okafor', t: 4, x: 1250, y: 560, path: [], wait: 3, roam: true }); else if (F.cos === 2) c.splice(1, 1);
  const nm = FAC_CO_NAMES[F.id]; if (nm) c.forEach((o, i) => { if (nm[i]) o.name = nm[i]; }); return c;
}

(function () {
  const P = PodScene.prototype, cl = v => clamp(v, 0, 100), R = () => Math.random();
  const log = (st, t, d) => { const y = st.year; y.log.push({ d: d || y.cur, t }); if (y.log.length > 500) y.log.splice(0, y.log.length - 500); };
  /* ---------- a new sentence ---------- */
  const fr = P.fresh;
  P.fresh = function (p) {
    const st = fr.call(this, p); if (p.mode !== 'year') return st;
    const sm = Math.floor(R() * 12), y = st.year = {
      sm, sd: 1 + Math.floor(R() * 28), wd0: Math.floor(R() * 7), bm: Math.floor(R() * 12), bd: 1 + Math.floor(R() * 28), cur: 1,
      custody: 'intake', cp: 40, nextReview: 9, interview: false, pendingFac: null, transferDay: 0, facs: ['county'],
      job: null, progs: {}, done: [], good: 0, lost: 0, clean: 0, cleanAward: 0,
      parole: { day: 183, state: 'wait', date: 0, tries: 0 },
      routine: { work: true, prog: true, rec: 'gym', hustle: 'none', canteen: true, call: true, visits: 'stop' },
      log: [], stats: { visits: 0, letters: 0, shifts: 0, classes: 0, tickets: 0, fights: 0, deposits: 0, hole: 0, transfers: 0, best: 'intake' }, sinceReview: { tickets: 0, progs: 0 }, holidaysSeen: {}, miles: {}, workDay: 0
    };
    st.kind = 'year'; st.fac = FAC.county; st.cos = facCos(st.fac);
    for (const n of st.people) n.contra = Math.random() < 0.12;
    this.yearRelease(st); log(st, 'Sentenced to one year. Booked into County for intake.', 1);
    return st;
  };
  P.yearRelease = function (st) { st = st || this.st; const y = st.year; st.sentence = Year.dayStart(Year.relDay(y)) + 540; };
  const intro = P.intro;
  P.intro = function () {
    const st = this.st; if (!st.year) return intro.call(this);
    const c = PodMap.tiers[st.cell.t].cells[st.cell.c]; Game.note('One year. The judge did not look up. County, Pod C, cell ' + c.no + ' for intake: ' + Year.fmt(st.year, 1, true) + '. They will classify you in a day or two.', 9); Snd.sfx('unlock');
    if (st.tips) st.tips.unshift('A Year Inside: play any day as long as you like, or do time from your bunk. Pause > Your year shows the calendar, your custody, work, classes and release date.');
  };
  const en = P.enter;
  P.enter = function (p) {
    en.call(this, p); const st = this.st; if (!st.year) return;
    if (p.resume) { Game.banner('Back inside. ' + Year.fmt(st.year, st.year.cur, true) + ', day ' + st.year.cur + '.', 'star', 5); this.sleeping = false; }
    this.yearMorning(st.year.cur, !!p.resume);
  };

  /* ---------- each morning: plan the day ---------- */
  P.yearMorning = function (d, quiet) {
    const st = this.st, y = st.year, base = Year.dayStart(d);
    st.searchAt = (st.searchAt || []).filter(t => t > st.t); const ns = 1 + Math.floor(R() * 2) + (st.fac.searches ? 1 : 0); for (let k = 0; k < ns; k++) st.searchAt.push(base + 450 + R() * 780); st.searchAt.sort((a, b) => a - b);
    if (!(st.majorAt > st.t) || st.majorAt > base + 1440 * 3) st.majorAt = R() < 0.04 ? base + 540 + R() * 480 : 1e12;
    // nobody mails two stamps every single day for a year
    st.flags['mail' + d] = 1; st.flags['recap' + d] = 1;
    // visits today
    if (y.vtoday && y.vday === d) { for (const k of y.vtoday) { const w = VISIT_WIN[Math.floor(R() * 3)], at = base + w[0] + 10 + R() * (w[1] - w[0] - 45); if (at > st.t + 5) this.queueVisit(k, at, Year.rank(y.custody === 'intake' ? 'close' : y.custody) >= 3 && !(num(st.noVisitUntil) > st.t) ? 'contact' : 'glass'); } y.vtoday = null; }
    if (st.plots && Object.keys(st.plots.seen || {}).length > 90) st.plots.seen = {};
    // trim memories so a year fits in a save
    if (st.pol && st.pol.hist && st.pol.hist.length > 160) st.pol.hist.splice(0, st.pol.hist.length - 160);
    for (const n of st.people) if (n.mem && n.mem.length > 10) n.mem.splice(0, n.mem.length - 10);
    if (st.disc && st.disc.tickets.length > 40) st.disc.tickets.splice(0, st.disc.tickets.length - 40);
    const h = Year.holiday(y, d); if (h && !quiet) Game.banner(h[2] + '. ' + h[3], 'star', 7);
    this.yearRelease(st); Year.save(st);
  };
  /* ---------- each dawn: the books for the day that ended ---------- */
  P.yearLedger = function (d) {
    const st = this.st, y = st.year, out = st.outside || this.outside();
    // tickets from live play
    for (const tk of (st.disc ? st.disc.tickets : [])) if (tk.done && !tk.yr) { tk.yr = 1; this.yearTicket(tk.lvl || 0, tk.why, true); }
    y.clean++; if (y.clean >= 90) Fun.feat('y_clean');
    if (y.clean > 0 && y.clean % 30 === 0) { y.good += 4; log(st, 'Thirty clean days: four days of good time.', d); }
    if (y.custody === 'trustee' && d % 30 === 0) { y.good += 3; log(st, 'Trustee time: three more days off.', d); }
    for (const o of out) { o.bond = cl(o.bond - (o.write ? 0.22 : 0.35)); o.money = Math.min(40, num(o.money) + 0.6); }
    this.yearTurnover(d);
    for (const [m, f] of [[30, 'y_30'], [90, 'y_90'], [180, 'y_180']]) if (d - 1 >= m && !y.miles[m]) { y.miles[m] = 1; Fun.feat(f); log(st, m + ' days done.', d); }
    for (const m of [100, 200, 300]) if (d - 1 >= m && !y.miles[m]) { y.miles[m] = 1; log(st, m + ' days done.', d); }
    // who might visit today: weekends and holidays
    const wd = Year.date(y, d).wd, hol = Year.holiday(y, d); y.vday = d; y.vtoday = [];
    if ((wd >= 5 || hol) && !(num(st.noVisitUntil) > Year.dayStart(d) + 600)) {
      const maxN = y.custody === 'close' || y.custody === 'intake' ? 1 : 2;
      for (const o of out.slice().sort(() => R() - 0.5)) if (y.vtoday.length < maxN && R() < clamp(0.08 + o.bond / 260 + (hol ? 0.15 : 0), 0.04, 0.55)) y.vtoday.push(o.k);
    }
    this.yearRelease(st);
  };
  P.yearTicket = function (lvl, why, live) {
    const st = this.st, y = st.year; if (!lvl) return;
    const lose = [0, 2, 5, 10, 15][Math.min(4, lvl)]; y.lost += lose; y.clean = 0; y.cp = clamp(y.cp - lvl * 4, 0, 100); y.stats.tickets++; y.sinceReview.tickets++;
    if (lvl >= 3 && y.job) { log(st, 'Fired from the ' + YJOBS[y.job.id].n.toLowerCase() + ' over the ticket.'); y.job = null; }
    if (lvl >= 3) st.noVisitUntil = Math.max(num(st.noVisitUntil), st.t + 14 * 1440);
    log(st, 'Ticket: ' + (why || 'a write-up') + ' ' + lose + ' days of good time lost' + (lvl >= 3 ? ', no visits for two weeks.' : '.'));
    this.yearRelease(st);
  };
  P.yearTurnover = function (d) {
    const st = this.st, y = st.year, rng = new RNG((st.seed ^ (d * 7919)) >>> 0), n = rng.chance(0.55) ? 1 : 0 + (rng.chance(0.3) ? 1 : 0);
    const used = {}; for (const p of st.people) used[p.name] = 1;
    for (let i = 0; i < n; i++) {
      const p = st.people[rng.i(0, st.people.length - 1)]; if (!p || (p.role && p.role !== 'cellie') || p.t > 5 || p.plot) continue;
      if (p.role === 'cellie' && !rng.chance(0.25)) continue;
      const old = p.name; let nm = ''; for (let k = 0; k < 30 && (!nm || used[nm]); k++) nm = rng.pick(POD_FIRST) + (rng.chance(0.5) ? ' "' + rng.pick(POD_NICK) + '"' : ''); used[nm] = 1;
      if (p.met) log(st, (p.role === 'cellie' ? 'Your cellie ' : '') + old + ' went home. ' + (p.role === 'cellie' ? 'Your new cellie is ' + nm + '.' : 'A new fish took the bunk.'), d);
      Object.assign(p, { name: nm, met: false, resp: 0, anger: 0, mem: [], skin: rng.i(28, 72), hair: rng.i(8, 40), type: rng.pick(POD_TYPES), look: null, plan: null, offer: null, hunt: 0, friends: null, need: null });
      p.look = this.lookFor ? this.lookFor(p) : null; if (this.mind) this.mind(p);
    }
  };

  /* ---------- the days you skip ---------- */
  P.simDay = function (d) {
    const st = this.st, y = st.year, D = Year.date(y, d), wd = D.wd, rt = y.routine, out = st.outside || this.outside(), season = Year.season(y, d);
    const san = st.disc || {}, t0 = Year.dayStart(d) + 600;
    // work
    if (y.job && rt.work && wd < 5) this.doShift(true);
    // classes
    if (rt.prog) for (const id in y.progs) if (YPROGS[id].days.indexOf(wd) >= 0) this.doClass(id, true);
    // rec and the rest of the day
    const rec = rt.rec; if (rec === 'gym') { st.health = cl(num(st.health, 100) + 2); st.mood = cl(st.mood + 1); st.respect += R() < 0.1 ? 1 : 0; } else if (rec === 'cards') { st.mood = cl(st.mood + 2); if (R() < 0.3) { const w = R() < 0.5; podAdd(st.inv, 'ramen', w ? 2 : -Math.min(2, podN(st.inv, 'ramen'))); } } else if (rec === 'yard') st.mood = cl(st.mood + 1.5); else st.mood = cl(st.mood + 0.5);
    const hust = { none: 0, low: 1, high: 3 }[rt.hustle] || 0; if (hust) { st.books += Math.round(hust * (0.5 + R())); st.respect += R() < 0.2 ? 1 : 0; }
    // canteen and food
    const cold = season === 'winter' ? 1.15 : 1;
    if (rt.canteen && st.books >= 3 && !(num(san.noComm) > t0)) { st.books -= 2; st.hunger = cl(70 - R() * 8); st.mood = cl(st.mood + 1); } else { st.hunger = cl(55 - 10 * cold + R() * 6); st.mood = cl(st.mood - 0.5); }
    // trouble
    const base = { intake: 0.022, close: 0.022, medium: 0.012, minimum: 0.007, trustee: 0.004 }[y.custody] * (st.fac.heatK || 1) * (1 + hust * 0.55);
    if (R() < base) {
      const roll = R(); if (roll < 0.4) { y.stats.fights++; st.health = cl(num(st.health, 100) - 15 - R() * 15); const won = R() < 0.5 + st.respect / 400; st.respect += won ? 3 : -1; this.yearTicket(R() < 0.5 ? 3 : 2, YEAR_LOG_FIGHT[Math.floor(R() * YEAR_LOG_FIGHT.length)] + (won ? ' You won.' : ' You lost.'), false); if (R() < 0.4) { y.stats.hole++; log(st, 'Three days in the hole.', d); st.mood = cl(st.mood - 10); } }
      else if (roll < 0.65 && hust) this.yearTicket(2, 'Contraband found in a shakedown.', false);
      else if (roll < 0.85) this.yearTicket(1, 'Late for count.', false);
      else this.yearTicket(1, 'Mouthing off to an officer.', false);
    }
    // drama on the tier
    if (R() < 0.25 && typeof PLOTS !== 'undefined') { const pl = PLOTS[Math.floor(R() * PLOTS.length)]; st.mood = cl(st.mood + (R() < 0.5 ? 1 : -1)); if (R() < 0.35) log(st, 'Pod drama: ' + pl.n + '. You stayed out of it.', d); }
    // people outside: visits, letters, calls
    if (rt.visits !== 'stop' && y.vday === d && y.vtoday) for (const k of y.vtoday) { const o = out[k]; o.visits++; y.stats.visits++; st.vstats.n++; o.bond = cl(o.bond + 7); st.mood = cl(st.mood + 6 + o.bond / 15); let line = 'Visit from ' + o.name + '.'; if (o.bond >= 50 && o.money > 8 && R() < 0.5) { const a = Math.round(5 + R() * Math.min(20, o.money - 3)); o.money -= a; st.books += a; y.stats.deposits += a; line += ' $' + a + ' on your books.'; } log(st, line, d); }
    if (rt.visits !== 'stop' && y.vday === d) y.vtoday = null;
    for (const o of out) if (R() < (o.write ? 0.12 : 0.035) * (0.3 + o.bond / 70)) { o.letters++; y.stats.letters++; o.bond = cl(o.bond + 1); st.mood = cl(st.mood + 4); const mo = R() < 0.2 && o.money > 6; if (mo) { const a = 5 + Math.floor(R() * 6); o.money -= a; st.books += a; } log(st, 'A letter from ' + o.name + (mo ? ', with a money order.' : '.'), d); }
    if (rt.call && wd === 6 && st.books >= 1 && !(num(san.noPhone) > t0)) { const o = out.slice().sort((a, b) => a.bond - b.bond)[0]; if (o) { st.books -= 1; o.bond = cl(o.bond + 4); st.mood = cl(st.mood + 3); } }
    // faces
    if (R() < 0.15) { const n = st.people.find(p => !p.met && p.t <= 5 && R() < 0.05) || st.people.find(p => !p.met); if (n) { n.met = true; st.stats.met++; n.resp += 3; } }
    const hol = Year.holiday(y, d); if (hol) { st.mood = cl(st.mood + 8); st.hunger = cl(st.hunger + 10); log(st, hol[2] + '. ' + hol[3], d); }
    // drift towards a baseline
    const bondAvg = out.reduce((a, o) => a + o.bond, 0) / Math.max(1, out.length), target = 38 + Year.rank(y.custody) * 3 + (y.job ? 5 : 0) + Object.keys(y.progs).length * 2 + bondAvg / 10 - (season === 'winter' ? 4 : 0);
    st.mood = cl(st.mood + (target - st.mood) * 0.15); st.health = cl(num(st.health, 100) + (88 - num(st.health, 100)) * 0.12); st.heat = Math.max(0, num(st.heat) * 0.5);
  };
  // a shift at work, live or skipped
  P.doShift = function (sim) {
    const st = this.st, y = st.year, j = y.job; if (!j) return; const J = YJOBS[j.id], r0 = Year.jobRank(j);
    j.shifts++; y.stats.shifts++; const pay = J.pay[r0]; j.owed = num(j.owed) + pay; const whole = Math.floor(j.owed); st.books += whole; j.owed -= whole;
    st.mood = cl(st.mood + 1); st.respect += R() < 0.08 ? 1 : 0;
    if (j.id === 'kitchen') { st.hunger = cl(st.hunger + 15); if (R() < 0.3) podAdd(st.inv, R() < 0.5 ? 'cheese' : 'rf_chili', 1); }
    if (j.id === 'laundry') st.mood = cl(st.mood + 1);
    if (j.id === 'barber' && R() < 0.5) podAdd(st.inv, 'ramen', 1);
    if (j.id === 'runner' && j.shifts % 10 === 0) { y.good += 1; }
    const r1 = Year.jobRank(j); if (r1 > r0) { log(st, 'Made ' + YJOB_RANKS[r1][0] + ' in the ' + J.n.toLowerCase() + '. Pay goes up.'); if (r1 === 2) Fun.feat('y_lead'); if (!sim) Game.banner('Promoted: ' + YJOB_RANKS[r1][0] + ', ' + J.n + '.', 'star', 5); }
    return pay;
  };
  P.doClass = function (id, sim) {
    const st = this.st, y = st.year, p = y.progs[id], G = YPROGS[id]; if (!p) return;
    p.s += (y.job && y.job.id === 'library' && R() < 0.2) ? 2 : 1; y.stats.classes++; st.mood = cl(st.mood + 1);
    if (p.s >= G.ses) {
      delete y.progs[id]; y.done.push(id); y.good += G.gt; y.cp = clamp(y.cp + G.cp, 0, 100); y.sinceReview.progs++;
      log(st, 'Finished ' + G.n + '. Certificate, and ' + G.gt + ' days off your sentence.'); if (id === 'ged') Fun.feat('y_ged'); if (y.done.length >= 3) Fun.feat('y_prog3');
      if (!sim) { Game.banner('Certificate: ' + G.n + '. ' + G.gt + ' days off your sentence.', 'star', 6); Snd.sting('good'); }
      this.yearRelease(st);
    }
  };

  /* ---------- doing time from your bunk ---------- */
  P.dueEvent = function (d) {
    const st = this.st, y = st.year;
    if (d >= Year.relDay(y)) return 'release';
    if (!y.interview && d >= 2) return 'interview';
    if (y.pendingFac && d >= y.transferDay) return 'transfer';
    if (d >= y.nextReview && y.interview) return 'review';
    if (y.parole.state === 'wait' && d >= y.parole.day && Year.relDay(y) > d + 21) return 'board';
    if (Year.holiday(y, d) && !y.holidaysSeen[d]) return 'holiday';
    if (y.routine.visits === 'stop' && y.vday === d && y.vtoday && y.vtoday.length) return 'visit';
    return null;
  };
  P.doTime = function (kind) {
    const st = this.st, y = st.year, c = podClock(st), start = c.day; let land = null, stop = null;
    const target = kind === 'day' ? start + 1 : kind === 'week' ? start + 7 : kind === 'all' ? 9999 : start + 60;
    const n0 = y.log.length;
    if (c.m < 720) this.simDay(start);
    for (let d = start + 1; d <= target; d++) {
      if (d > y.cur) { this.yearLedger(d); y.cur = d; }
      const ev = this.dueEvent(d);
      if (kind === 'all') { if (ev === 'release') { land = d; stop = ev; break; } this.autoEvent(ev, d); this.simDay(d); continue; }
      if (ev) { land = d; stop = ev; break; }
      if (d === target) { land = d; break; }
      this.simDay(d);
    }
    if (!land) land = Math.min(target, y.cur);
    this.yearLand(land, n0, stop, kind);
  };
  // when serving it all out, the questions answer themselves
  P.autoEvent = function (ev, d) {
    const st = this.st, y = st.year; if (!ev) return;
    if (ev === 'interview') { y.interview = true; y.cp = 42 + Math.floor(R() * 10); log(st, 'Classification interview.', d); }
    else if (ev === 'review') this.review(true);
    else if (ev === 'board') this.board(true);
    else if (ev === 'transfer') { y.facs.push(y.pendingFac); st.fac = FAC[y.pendingFac]; y.pendingFac = null; y.stats.transfers++; log(st, 'Chain bus to ' + st.fac.n + '.', d); }
    else if (ev === 'holiday') y.holidaysSeen[d] = 1;
  };
  P.yearLand = function (d, n0, stop, kind) {
    const st = this.st, y = st.year, me = st.me, c = this.myCell();
    st.t = Year.dayStart(d) + 395; this.sleeping = false; this.cook = null; st.late = null; st.seg = null; st.inf = null; st.search = null; st.major = null; st.ball = null; st.chowQ = []; st.court = []; st.q = []; st.mop = null; st.vroom = null; if (st.pol) st.pol.brawl = null;
    st.searchAt = []; st.majorAt = 1e12; if (st.disc) { st.disc.hearing = null; for (const tk of st.disc.tickets) tk.done = true, tk.yr = 1; st.disc.wu = num(st.flags.writeups); }
    if (st.plots) { st.plots.list = []; st.plots.day = 0; }
    for (const v of st.visits || []) if (v.state !== 'done') v.state = 'done';
    for (const n of st.people) { const cc = PodMap.tiers[n.ht || n.t].cells[n.c]; n.t = n.ht || n.t; n.x = cc.spot.x + (R() - 0.5) * 30; n.y = cc.spot.y + (R() - 0.5) * 20; n.path = []; n.wait = R() * 30; n.anger = 0; n.hunt = 0; n.plot = null; n.offer = null; n.chat = null; n.goal = null; n.seat = null; n.act = 'idle'; }
    for (const co of st.cos) { co.chase = false; co.path = []; if (co.t > 5) co.t = 1; }
    me.t = c.t; me.x = c.spot.x; me.y = c.spot.y; this.view = me.t; this.fade = 1;
    if (stop === 'release' || kind === 'all') st.t = Math.max(st.t, st.sentence);
    if (stop === 'transfer') this.transfer(y.pendingFac);
    y.cur = d; this.yearMorning(d, true);
    // what happened
    const lines = y.log.slice(n0), first = lines.length ? lines[0].d : d;
    const head = kind === 'day' ? 'A day goes by.' : kind === 'week' ? 'A week goes by.' : kind === 'all' ? 'The rest of it goes by.' : 'Time goes by.';
    const why = { release: 'Release day.', interview: 'Classification interview today.', transfer: 'The chain bus is here for you.', review: 'Your classification review is today.', board: 'The parole board sits today.', holiday: (Year.holiday(y, d) || [0, 0, 'A holiday'])[2] + ' today.', visit: 'Someone is coming to visit today.' }[stop] || '';
    const rows = lines.slice(-60).reverse().map(l => ({ label: l.t, sub: Year.fmt(y, l.d), act: () => {} }));
    if (!rows.length) rows.push({ label: 'Nothing worth writing down.', act: () => {} });
    rows.unshift({ label: 'Carry on', sub: Year.fmt(y, d, true) + '  ·  day ' + d + ' of ' + (Year.relDay(y) - 1) + (why ? '  ·  ' + why : ''), act: () => { Game.pop(); if (stop === 'holiday') y.holidaysSeen[d] = 1; if (stop === 'release' || kind === 'all') this.walkOut(); } });
    Game.push(podMenu(head + '  ' + (d - first > 0 ? Year.fmt(y, first) + ' to ' + Year.fmt(y, d) : Year.fmt(y, d)), rows, { w: 680, vis: 11, text: 'Books $' + st.books + '   Mood ' + Math.round(st.mood) + '   Health ' + Math.round(num(st.health, 100)) + '   Good time ' + y.good + 'd' + (y.lost ? ' (lost ' + y.lost + 'd)' : '') + '   Release: ' + Year.fmt(y, Year.relDay(y), true) + '.' }));
    Snd.sfx('page');
  };
  P.doTimeMenu = function () {
    const st = this.st, y = st.year, ck = podClock(st);
    if (st.seg) return Fun.pop('In here, time does itself. Use "Wait it out".');
    if (this.curVisit && this.curVisit()) return Fun.pop('Not with a visit on.');
    const nx = this.nextEvents(ck.day).slice(0, 2).map(e => e[1] + (e[0] === ck.day ? ' today' : ' in ' + (e[0] - ck.day) + ' days')).join('  ·  ');
    Game.push(podMenu('Do time', [
      { label: 'Get through today', sub: 'Your routine runs the day. Wake up tomorrow at 06:30.', act: () => { Game.pop(); this.doTime('day'); } },
      { label: 'Do a week', sub: 'Seven days of routine. Stops early if something needs you.', act: () => { Game.pop(); this.doTime('week'); } },
      { label: 'Until something happens', sub: nx || 'Stops for reviews, the board, transfers, holidays and visits.', act: () => { Game.pop(); this.doTime('event'); } },
      { label: 'Your routine', sub: this.routineText(), act: () => { Game.pop(); this.routineMenu(); } }
    ], { w: 560, text: Year.fmt(y, ck.day, true) + ', day ' + ck.day + '. ' + (Year.relDay(y) - ck.day) + ' days to go. Days you skip are lived by your routine, and the log keeps what happened.' }));
  };
  P.nextEvents = function (d) {
    const st = this.st, y = st.year, ev = [];
    if (!y.interview) ev.push([2, 'Classification interview']); else ev.push([y.nextReview, 'Classification review']);
    if (y.pendingFac) ev.push([y.transferDay, 'Transfer']);
    if (y.parole.state === 'wait') ev.push([y.parole.day, 'Parole board']);
    for (let k = d; k < d + 60; k++) if (Year.holiday(y, k)) { ev.push([k, Year.holiday(y, k)[2]]); break; }
    ev.push([Year.relDay(y), 'Release']);
    return ev.filter(e => e[0] >= d).sort((a, b) => a[0] - b[0]);
  };
  P.routineText = function () { const r = this.st.year.routine; return [r.work ? 'work' : 'no work', r.prog ? 'classes' : 'no classes', 'rec: ' + r.rec, 'hustle: ' + r.hustle, r.canteen ? 'canteen' : 'no canteen', r.visits === 'stop' ? 'stop for visits' : 'visits happen'].join(', '); };
  P.routineMenu = function () {
    const st = this.st, r = st.year.routine, cyc = (k, list) => () => { r[k] = list[(list.indexOf(r[k]) + 1) % list.length]; Snd.sfx('move'); };
    Game.push(podMenu('Your routine', () => [
      { label: 'Go to work', sub: 'Weekdays, if you have a job.', right: r.work ? 'YES' : 'NO', act: () => { r.work = !r.work; } },
      { label: 'Go to class', sub: 'On session days, for every program you are in.', right: r.prog ? 'YES' : 'NO', act: () => { r.prog = !r.prog; } },
      { label: 'Rec time', sub: 'Gym: health. Cards: mood and soups won or lost. Yard: air. Cell: quiet.', right: r.rec.toUpperCase(), act: cyc('rec', ['gym', 'cards', 'yard', 'cell']) },
      { label: 'Hustle', sub: 'Run a little store, take bets. More money, more tickets.', right: r.hustle.toUpperCase(), act: cyc('hustle', ['none', 'low', 'high']) },
      { label: 'Canteen', sub: 'Spend about $2 a day to eat properly.', right: r.canteen ? 'YES' : 'NO', act: () => { r.canteen = !r.canteen; } },
      { label: 'Call home on Sundays', sub: '$1 a call. Keeps the people you call close.', right: r.call ? 'YES' : 'NO', act: () => { r.call = !r.call; } },
      { label: 'Visits', sub: 'Stop and play them, or let them happen while time passes.', right: r.visits === 'stop' ? 'STOP' : 'LET THEM', act: () => { r.visits = r.visits === 'stop' ? 'play' : 'stop'; } },
      { label: 'Done', act: () => Game.pop() }
    ], { w: 560 }));
  };
  // your bunk offers it first
  const bk = P.bunk;
  P.bunk = function () { bk.call(this); const m = Game.ov[Game.ov.length - 1]; if (!this.st.year || !m || !m.rows) return; m.rows.unshift({ label: 'Do time', sub: 'Skip a day, a week, or until something happens.', act: () => { Game.pop(); this.doTimeMenu(); } }); };

  /* ---------- the desk: work and classes ---------- */
  const wk = P.work;
  P.work = function () {
    const st = this.st, y = st.year; if (!y) return wk.call(this); const ck = podClock(st), ph = this.phase(), wd = Year.date(y, ck.day).wd;
    const nextSoon = [645, 975, 1305].find(x => x > ck.m) || 1305, room = nextSoon - ck.m - 5;
    const can = () => (ph.id !== 'open' ? 'Not during count.' : ck.m < 450 ? 'Too early.' : room < 60 ? 'Not enough time before count.' : null);
    const pass = (mins, f) => { const why = can(); if (why) return Fun.pop(why); Game.pop(); const m = Math.min(mins, room); st.t += m; st.hunger = cl(st.hunger - m / 30); f(); const c = this.myCell(); st.me.t = 1; st.me.x = 160; st.me.y = 420; this.view = 1; this.fade = 1; };
    const rows = [];
    if (y.job) { const J = YJOBS[y.job.id], done = y.workDay === ck.day; rows.push({ label: 'Work your shift: ' + J.n, sub: done ? 'Done for today.' : wd >= 5 ? 'Weekend. No shifts.' : YJOB_RANKS[Year.jobRank(y.job)][0] + ', $' + J.pay[Year.jobRank(y.job)].toFixed(2) + ' a shift, about three hours.', dis: done ? 'One shift a day.' : wd >= 5 ? 'Weekend.' : false, act: () => pass(180, () => { y.workDay = ck.day; const pay = this.doShift(false); Game.note('Three hours in the ' + J.n.toLowerCase() + '. $' + pay.toFixed(2) + '.', 3.5); Snd.sfx('box'); }) }); }
    for (const id in y.progs) { const G = YPROGS[id], p = y.progs[id], today = G.days.indexOf(wd) >= 0, done = p.last === ck.day; rows.push({ label: 'Go to class: ' + G.n, sub: p.s + ' of ' + G.ses + ' sessions.  ' + (today ? (done ? 'Done today.' : 'Session today, two hours.') : 'Sessions on ' + G.days.map(k => YWEEK[k].slice(0, 3)).join(', ') + '.'), dis: !today ? 'No session today.' : done ? 'Already went today.' : false, act: () => pass(120, () => { p.last = ck.day; this.doClass(id, false); Game.note(G.n + ': two hours. ' + Math.min(p.s, G.ses) + ' of ' + G.ses + '.', 3.5); Snd.sfx('page'); }) }); }
    rows.push({ label: 'Job board', sub: y.job ? 'You work in the ' + YJOBS[y.job.id].n.toLowerCase() + '. Ask for something else.' : 'Ask for a job.', act: () => { Game.pop(); this.jobMenu(); } });
    rows.push({ label: 'Programs', sub: Object.keys(y.progs).length + ' of 2 enrolled, ' + y.done.length + ' finished.', act: () => { Game.pop(); this.progMenu(); } });
    rows.push({ label: 'Mop the tiers (one-off)', sub: 'The old way: a couple of soups for a mop job.', act: () => { Game.pop(); wk.call(this); } });
    Game.push(podMenu('CO desk', rows, { w: 580, right: () => Year.fmt(y, ck.day) }));
  };
  P.jobMenu = function () {
    const st = this.st, y = st.year, cr = Year.rank(y.custody === 'intake' ? 'close' : y.custody);
    Game.push(podMenu('Job board', Object.keys(YJOBS).map(id => { const J = YJOBS[id], have = y.job && y.job.id === id; return { label: J.n + (have ? '  (yours)' : ''), sub: J.d + '  $' + J.pay[0] + '-' + J.pay[2] + ' a shift.', right: YCUST_ORDER[J.min - 1].toUpperCase() + '+', dis: have ? 'Already yours.' : cr < J.min ? 'Needs ' + YCUSTODY[YCUST_ORDER[J.min - 1]].n.toLowerCase() + ' or better.' : false, act: () => { Game.pop(); const old = y.job; y.job = { id, shifts: 0, owed: 0 }; log(st, (old ? 'Left the ' + YJOBS[old.id].n.toLowerCase() + '. ' : '') + 'New job: ' + J.n + '.'); Game.banner('New job: ' + J.n + '. Shifts on weekdays at the CO desk.', 'star', 5); } }; }).concat([{ label: 'Quit your job', dis: y.job ? false : 'No job.', act: () => { Game.pop(); log(st, 'Quit the ' + YJOBS[y.job.id].n.toLowerCase() + '.'); y.job = null; } }]), { w: 620 }));
  };
  P.progMenu = function () {
    const st = this.st, y = st.year, cr = Year.rank(y.custody === 'intake' ? 'close' : y.custody), d = podClock(st).day;
    Game.push(podMenu('Programs', Object.keys(YPROGS).map(id => { const G = YPROGS[id], on = !!y.progs[id], fin = y.done.indexOf(id) >= 0; return { label: G.n + (on ? '  (' + y.progs[id].s + '/' + G.ses + ')' : fin ? '  (finished)' : ''), sub: G.d + '  ' + G.ses + ' sessions, ' + G.days.map(k => YWEEK[k].slice(0, 3)).join('/') + '. ' + G.gt + ' days off.', right: on ? 'LEAVE' : fin ? 'DONE' : 'JOIN', dis: fin ? 'Finished.' : !on && cr < G.min ? 'Needs ' + YCUSTODY[YCUST_ORDER[G.min - 1]].n.toLowerCase() + '.' : !on && G.after && d < G.after ? 'For the last months (from day ' + G.after + ').' : !on && Object.keys(y.progs).length >= 2 ? 'Two programs at a time.' : false, act: () => { Game.pop(); if (on) { delete y.progs[id]; log(st, 'Dropped ' + G.n + '.'); } else { y.progs[id] = { s: 0, last: 0 }; log(st, 'Signed up for ' + G.n + '.'); Game.banner('Signed up: ' + G.n + '. Sessions at the CO desk on ' + G.days.map(k => YWEEK[k]).join(', ') + '.', 'star', 5); } } }; }), { w: 640 }));
  };

  /* ---------- classification ---------- */
  P.interview = function () {
    const st = this.st, y = st.year; let pts = 40, pref = null;
    const ask = (q, opts, next) => Game.push(podMenu('Classification interview', opts.map(([l, v, f]) => ({ label: l, act: () => { Game.pop(); pts += v; if (f) f(); next(); } })), { w: 580, text: q }));
    const done = () => {
      y.interview = true; y.cp = clamp(pts, 10, 70); const c = Year.custodyFor(y, y.cp); log(st, 'Classification interview. Likely ' + YCUSTODY[c].n.toLowerCase() + '.');
      Game.push(podMenu('Classification', [{ label: 'Back to the pod', act: () => { Game.pop(); if (pref === 'school') this.progMenu(); else if (pref === 'work') this.jobMenu(); } }], { w: 560, text: 'The officer writes for a long time. "Points put you at ' + YCUSTODY[c].n.toLowerCase() + '. You will be assigned on day ' + y.nextReview + '. ' + YCUSTODY[c].d + '" Until then you can sign up for work and classes at the CO desk.' }));
    };
    ask('A classification officer with a laptop that does not work. "Why are you here?"', [['"Curfew. Wrong place, wrong time."', 4], ['"I did what they say I did."', 6], ['"I am not saying anything."', -6]], () =>
      ask('"Any crew? Gang ties? Anybody in here who wants to hurt you?"', [['"No."', 5], ['"I know people."', -8], ['"Not any more."', 1]], () =>
        ask('"What do you want out of this year?"', [['"Work."', 3, () => { pref = 'work'; }], ['"School."', 3, () => { pref = 'school'; }], ['"To be left alone."', 0]], done)));
  };
  P.review = function (auto) {
    const st = this.st, y = st.year, d = y.cur, first = y.custody === 'intake', S = y.sinceReview;
    let delta = first ? 0 : (S.tickets ? -S.tickets * 3 : 8) + S.progs * 4 + (y.job ? 2 + Year.jobRank(y.job) * 2 : 0) + (num(st.heat) < 20 ? 2 : -2) + Object.keys(y.progs).length;
    y.cp = clamp(y.cp + delta, 0, 100); const old = y.custody, nw = Year.custodyFor(y, y.cp); y.custody = nw; y.reviews = num(y.reviews) + 1; y.nextReview = d + 30; y.sinceReview = { tickets: 0, progs: 0 };
    if (Year.rank(nw) > Year.rank(y.stats.best === 'intake' ? 'close' : y.stats.best)) y.stats.best = nw; if (nw === 'trustee') Fun.feat('y_trustee');
    const fac = Year.facFor(nw, st.fac.id), move = fac !== st.fac.id;
    if (y.job && Year.rank(nw) < YJOBS[y.job.id].min) { log(st, 'Lost the ' + YJOBS[y.job.id].n.toLowerCase() + ': custody too high for it.'); y.job = null; }
    const verdict = old === nw ? 'You stay at ' + YCUSTODY[nw].n.toLowerCase() + '.' : (Year.rank(nw) > Year.rank(old === 'intake' ? 'close' : old) || old === 'intake' ? 'Assigned: ' : 'Raised to ') + YCUSTODY[nw].n.toLowerCase() + '.';
    log(st, (first ? 'Initial classification. ' : 'Classification review. ') + verdict + (move ? ' Transfer to ' + FAC[fac].n + '.' : ''));
    if (move) { y.pendingFac = fac; y.transferDay = d + 1; }
    if (auto) return;
    Game.push(podMenu(first ? 'Initial classification' : 'Classification review', [{ label: move ? 'Pack your things' : 'Back to the pod', sub: move ? 'The chain bus leaves tomorrow morning.' : 'Next review on day ' + y.nextReview + '.', act: () => Game.pop() }], { w: 600, text: 'Points: ' + Math.round(y.cp) + (first ? '' : ' (' + (delta >= 0 ? '+' : '') + delta + ')') + '.  Tickets since last time: ' + (first ? '-' : S.tickets) + '.  Programs finished: ' + y.done.length + '.  Job: ' + (y.job ? YJOBS[y.job.id].n : 'none') + '.  ' + verdict + (move ? ' You are going to ' + FAC[fac].n + '. ' + YCUSTODY[nw].d : '') }));
    Snd.sfx('page');
  };
  P.board = function (auto) {
    const st = this.st, y = st.year, d = y.cur, out = st.outside || this.outside(), bond = out.reduce((a, o) => a + o.bond, 0) / Math.max(1, out.length);
    const chance = b => clamp(0.22 + y.done.length * 0.09 + Math.min(1, y.clean / 120) * 0.22 + Year.rank(y.custody === 'intake' ? 'close' : y.custody) * 0.05 - y.stats.tickets * 0.05 + bond / 500 + b, 0.05, 0.9);
    const decide = b => {
      y.parole.tries++; const ok = R() < chance(b);
      if (ok) { y.parole.state = 'granted'; y.parole.date = Math.max(d + 21, Math.min(Year.relDay(y), d + 45)); Fun.feat('y_parole'); log(st, 'The parole board says yes. Out on ' + Year.fmt(y, y.parole.date, true) + '.'); }
      else if (y.parole.tries < 2 && Year.relDay(y) > d + 112) { y.parole.day = d + 91; log(st, 'The parole board says no. They will see you again in three months.'); }
      else { y.parole.state = 'denied'; log(st, 'The parole board says no. You will serve it out.'); }
      this.yearRelease(st); return ok;
    };
    if (auto) return decide(0.05);
    const rec = 'Programs finished: ' + y.done.length + '.  Tickets: ' + y.stats.tickets + '.  Clean days: ' + y.clean + '.  Custody: ' + YCUSTODY[y.custody].n + '.  Job: ' + (y.job ? YJOBS[y.job.id].n : 'none') + '.';
    const say = (b, line) => () => { Game.pop(); const ok = decide(b); Game.push(podMenu(ok ? 'Parole granted' : 'Parole denied', [{ label: 'Back to the pod', act: () => Game.pop() }], { w: 560, text: line + '  ' + (ok ? 'The chair signs something. "Release on ' + Year.fmt(y, y.parole.date, true) + '. Do not make us regret it."' : y.parole.state === 'wait' ? '"Not yet. We will see you on day ' + y.parole.day + '."' : '"Denied. Serve your time."') })); if (ok) Snd.sting('good'); else Snd.sting('bad'); };
    Game.push(podMenu('The parole board', [
      { label: 'Talk about what you have done in here', sub: y.done.length ? 'Certificates on the table.' : 'There is not much to talk about.', act: say(y.done.length * 0.04 - 0.02, '"Tell us about the programs."') },
      { label: 'Talk about the people waiting for you', sub: 'Bond with your people: ' + Math.round(bond) + '.', act: say(bond / 600, '"Who is waiting for you out there?"') },
      { label: '"I am sorry. I want to go home."', act: say(0.04, 'The chair nods without looking up.') },
      { label: 'Say nothing', act: say(-0.08, 'A long silence. Somebody coughs.') }
    ], { w: 620, text: 'Three people behind a long table, a file in front of each of them. ' + rec }));
  };
  P.transfer = function (facId) {
    const st = this.st, y = st.year, F = FAC[facId] || FAC.county, old = st.fac;
    const friend = st.people.filter(n => n.met && n.resp >= 20 && !n.role).sort((a, b) => b.resp - a.resp)[0], fcopy = friend && { name: friend.name, skin: friend.skin, hair: friend.hair, look: friend.look, resp: friend.resp };
    const rng = new RNG((st.seed ^ hashStr(facId + y.cur)) >>> 0);
    st.cell = { t: rng.i(2, 4), c: rng.i(0, 9) }; st.fac = F; st.people = podPeople(st, rng); st.cos = facCos(F);
    st.pol = null; Pol.init(st); st.plots = null; st.segPeople = null; st.heat = 0; st.respect = Math.round(st.respect * 0.5); st.stats.met = 0;
    for (const k of ['stinger', 'spoon', 'pouch']) { delete st.inv[k]; delete st.stash[k]; }
    for (const n of st.people) { n.look = this.lookFor ? this.lookFor(n) : null; n.contra = Math.random() < (F.contra || 0.12); if (this.mind) this.mind(n); }
    let fl = '';
    if (fcopy && rng.chance(0.6)) { const slot = st.people.find(n => !n.role && n.ht !== st.cell.t); if (slot) { Object.assign(slot, fcopy, { met: true }); st.stats.met = 1; fl = ' ' + fcopy.name + ' was on the same bus. One face you know.'; } }
    const c = this.myCell(); st.me.t = c.t; st.me.x = c.spot.x; st.me.y = c.spot.y; this.view = c.t; this.fade = 1;
    y.facs.push(facId); y.pendingFac = null; y.stats.transfers++; Fun.feat('y_bus');
    log(st, 'Chain bus from ' + old.n + ' to ' + F.n + '. Cell ' + c.no + '.' + fl);
    Game.push(podMenu('The chain bus', [{ label: 'Step off the bus', act: () => Game.pop() }], { w: 580, text: 'Shackled at the ankles, two to a seat, four hours with the windows painted over. ' + F.n.charAt(0).toUpperCase() + F.n.slice(1) + ': ' + F.d + ' New faces, new crews, new rules. Your respect did not all make the trip.' + fl }));
    Snd.sfx('thud'); Year.save(st);
  };

  /* ---------- the live day ---------- */
  const up = P.update;
  P.update = function (dt) {
    up.call(this, dt); const st = this.st; if (Game.scene !== this || !st.year) return; const y = st.year, ck = podClock(st), ph = this.phase();
    if (ck.day > y.cur) { for (let d = y.cur + 1; d <= ck.day; d++) this.yearLedger(d); y.cur = ck.day; this.yearMorning(ck.day, false); }
    if (Game.ov.length || st.seg || st.inf || st.me.t > 6 || ph.id !== 'open' || ck.m < 420 || (this.curVisit && this.curVisit())) return;
    const ev = this.dueEvent(ck.day);
    if (ev === 'interview') this.interview();
    else if (ev === 'review' && ck.m >= 600) this.review(false);
    else if (ev === 'board' && ck.m >= 600) this.board(false);
    else if (ev === 'transfer') this.transfer(y.pendingFac);
    else if (ev === 'holiday') { y.holidaysSeen[ck.day] = 1; st.mood = cl(st.mood + 8); st.hunger = cl(st.hunger + 10); }
  };
  // seasons on the light
  const rd = P.render;
  P.render = function (ctx) {
    rd.call(this, ctx); const st = this.st; if (!st.year) return; const s = Year.season(st.year, st.year.cur);
    const tint = { winter: 'rgba(140,170,230,0.07)', summer: 'rgba(255,190,110,0.05)', autumn: 'rgba(210,140,70,0.05)' }[s]; if (tint) { ctx.fillStyle = tint; ctx.fillRect(0, 0, W, H); }
  };
  const hud = P.hud;
  P.hud = function (ctx, st, ph, ck) {
    hud.call(this, ctx, st, ph, ck); if (!st.year) return; const y = st.year, rel = Year.relDay(y);
    ctx.fillStyle = 'rgb(14,15,17)'; ctx.fillRect(12, 67, 244, 16);
    txt(ctx, st.released ? 'RELEASED: go to the sally port' : 'Day ' + ck.day + ' of ' + (rel - 1) + '  ·  out ' + Year.fmt(y, rel), 18, 78, 9.5, st.released ? G.white : G.dust, 'left', { outline: false });
    txt(ctx, Year.fmt(y, ck.day) + '  ·  ' + Year.season(y, ck.day), 250, 44, 9, G.chalk, 'right', { outline: false, normal: true });
    const job = y.job ? YJOBS[y.job.id].n + ' (' + YJOB_RANKS[Year.jobRank(y.job)][0] + ')' : 'no job', pr = Object.keys(y.progs).map(id => YPROGS[id].n.split(' ')[0] + ' ' + y.progs[id].s + '/' + YPROGS[id].ses).join(', ');
    const s = YCUSTODY[y.custody].s + '  ·  ' + job + (pr ? '  ·  ' + pr : '') + '  ·  good time ' + (y.good - y.lost) + 'd';
    setFont(ctx, 9); const w = Math.min(W - 600, ctx.measureText(s).width + 20); ctx.fillStyle = 'rgba(14,15,17,0.88)'; ctx.fillRect(W - w - 8, H - 30, w, 22); ctx.fillStyle = Look_E(); ctx.fillRect(W - w - 8, H - 30, 3, 22);
    txt(ctx, s, W - 16, H - 15, 9, G.bone, 'right', { outline: false, normal: true });
  };
  // the pause menu in a year: your year, do time, save and quit
  const pm = P.pauseMenu;
  P.pauseMenu = function () {
    pm.call(this); const st = this.st, m = Game.ov[Game.ov.length - 1]; if (!st.year || !m || !m.rows) return;
    const keep = m.rows.filter(r => !/^(Skip jail|Do the rest of your time|Quit to the title)$/.test(r.label));
    keep.splice(1, 0, { label: 'Your year', sub: 'Calendar, custody, work, classes, people, the log.', act: () => { Game.pop(); this.yearBook(); } }, { label: 'Do time', sub: 'Skip a day, a week, or until something happens.', act: () => { Game.pop(); this.doTimeMenu(); } });
    keep.push({ label: 'Serve the rest of it', sub: 'Your routine runs every day to release. Reviews and the board decide themselves.', act: () => { Game.pop(); this.doTime('all'); } },
      { label: 'Save and quit', sub: 'Continue from the mode menu: A Year Inside.', act: () => { Game.pop(); Year.save(st); Game.go('Title', {}, 'flicker'); } });
    m.rows.length = 0; m.rows.push(...keep);
  };
  P.yearBook = function () {
    const st = this.st, y = st.year, d = podClock(st).day, rel = Year.relDay(y), out = st.outside || this.outside(), r = [];
    r.push({ head: 'THE CALENDAR' });
    r.push({ label: 'Today: ' + Year.fmt(y, d, true), sub: 'Day ' + d + '. Sentenced ' + Year.fmt(y, 1, true) + '.', act: () => {} });
    r.push({ label: 'Release: ' + Year.fmt(y, rel, true), sub: (rel - d) + ' days to go.  Good time earned ' + y.good + ' days, lost ' + y.lost + '.' + (y.parole.state === 'granted' ? '  Paroled.' : ''), right: (rel - d) + 'd', act: () => {} });
    r.push({ label: 'Parole board', sub: y.parole.state === 'wait' ? 'Sits on day ' + y.parole.day + ' (' + Year.fmt(y, y.parole.day) + ').' : y.parole.state === 'granted' ? 'Granted.' : 'Denied. You serve it out.', act: () => {} });
    for (const e of this.nextEvents(d).filter(e => e[1] !== 'Parole board' && e[1] !== 'Release').slice(0, 3)) r.push({ label: e[1], sub: Year.fmt(y, e[0], true), right: e[0] === d ? 'TODAY' : 'IN ' + (e[0] - d) + 'D', act: () => {} });
    r.push({ head: 'CUSTODY' });
    r.push({ label: YCUSTODY[y.custody].n, sub: YCUSTODY[y.custody].d, right: Math.round(y.cp) + ' PTS', act: () => {} });
    r.push({ label: 'Where you have been', sub: y.facs.map(f => FAC[f].n).join(' > '), act: () => {} });
    r.push({ head: 'WORK AND CLASSES' });
    r.push({ label: y.job ? YJOBS[y.job.id].n + ', ' + YJOB_RANKS[Year.jobRank(y.job)][0] : 'No job', sub: y.job ? y.job.shifts + ' shifts.  $' + YJOBS[y.job.id].pay[Year.jobRank(y.job)] + ' a shift.' : 'The job board is at the CO desk.', act: () => { Game.pop(); this.jobMenu(); } });
    for (const id in y.progs) r.push({ label: YPROGS[id].n, sub: y.progs[id].s + ' of ' + YPROGS[id].ses + ' sessions.', act: () => { Game.pop(); this.progMenu(); } });
    r.push({ label: 'Programs finished: ' + (y.done.length ? y.done.map(id => YPROGS[id].n).join(', ') : 'none yet'), act: () => { Game.pop(); this.progMenu(); } });
    r.push({ label: 'Your routine', sub: this.routineText(), act: () => { Game.pop(); this.routineMenu(); } });
    r.push({ head: 'YOUR PEOPLE OUTSIDE' });
    for (const o of out) r.push({ label: o.name + ' (' + o.rel + ')', sub: 'Bond ' + Math.round(o.bond) + '.  Visits ' + o.visits + ', letters ' + o.letters + '.', right: o.bond >= 70 ? 'CLOSE' : o.bond >= 40 ? 'OKAY' : o.bond >= 20 ? 'DISTANT' : 'LOST', act: () => {} });
    r.push({ head: 'THE RECORD' });
    const S = y.stats; r.push({ label: 'Tickets ' + S.tickets + '   Fights ' + S.fights + '   Hole ' + S.hole + '   Clean days ' + y.clean, act: () => {} }, { label: 'Shifts ' + S.shifts + '   Classes ' + S.classes + '   Visits ' + S.visits + '   Letters ' + S.letters + '   Deposits $' + S.deposits, act: () => {} });
    r.push({ head: 'THE LOG' });
    for (const l of y.log.slice(-14).reverse()) r.push({ label: l.t, sub: Year.fmt(y, l.d), act: () => {} });
    Game.push(podMenu('Your year', r, { w: 680, vis: 12, right: () => 'Day ' + d + ' of ' + (rel - 1) }));
  };
  // walking out at the end of a year
  const wo = P.walkOut;
  P.walkOut = function () {
    const st = this.st; if (!st.year) return wo.call(this); if (this.out) return; this.out = true; const y = st.year, out = st.outside || this.outside(), waiting = out.filter(o => o.bond >= 40), d = podClock(st).day;
    const how = y.parole.state === 'granted' && y.parole.date <= 366 - y.good + y.lost ? 'on parole' : y.good > y.lost ? 'with ' + (y.good - y.lost) + ' days of good time' : 'after every day of it';
    if (waiting.length >= 3) Fun.feat('y_wait'); Fun.feat('y_out'); Year.wipe();
    const S = y.stats, score = 500 + (d - 1) * 2 + y.done.length * 150 + Year.rank(y.stats.best === 'intake' ? 'close' : y.stats.best) * 120 + waiting.length * 100 + Math.round(st.respect * 2) - S.tickets * 40 + (y.parole.state === 'granted' ? 200 : 0);
    const lines = ['Served ' + (d - 1) + ' days, ' + how + '. Out on ' + Year.fmt(y, d, true) + '.', 'Custody: ' + y.facs.map(f => FAC[f].short).join(' > ') + '.  Best: ' + YCUSTODY[y.stats.best].n + '.', 'Work: ' + S.shifts + ' shifts' + (y.job ? ', ' + YJOB_RANKS[Year.jobRank(y.job)][0] + ' in the ' + YJOBS[y.job.id].n.toLowerCase() : '') + '.  Programs: ' + (y.done.length ? y.done.map(id => YPROGS[id].n).join(', ') : 'none') + '.', 'Tickets: ' + S.tickets + '.  Visits: ' + S.visits + '.  Letters: ' + S.letters + '.', waiting.length ? 'Waiting at the gate: ' + waiting.map(o => o.name).join(', ') + '.' : 'Nobody at the gate. You walk.'];
    Game.push(podMenu('RELEASED', [{ label: 'Walk out', act: () => { Game.pop(); Flow.modeResult('year', { win: true, score, lines }); } }], { w: 640, text: lines.join('  ') }));
    Snd.sting('good');
  };
  // a new sentence, or the one you were serving
  const fs = Flow.start;
  Flow.start = function (mode, o) {
    o = o || {}; if (mode !== 'year') return fs.call(this, mode, o);
    const go = cont => { if (cont) { const st = Year.load(); if (st) { Game.run = Run.create('year', { ceasefire: null, count: 4 }); Game.ov.length = 0; Game.go('Pod', { mode: 'year', resume: st }, 'tear'); return; } } Year.wipe(); Game.ov.length = 0; fs.call(this, 'year', Object.assign({}, o, { __pod: true })); };
    if (o.cont) return go(true); if (o.fresh) return go(false);
    const pk = Year.peek(); if (!pk) return go(false);
    Game.push(podMenu('A Year Inside', [
      { label: 'Continue', sub: 'Day ' + pk.day + ', ' + (FAC[pk.fac] || FAC.county).n + ', ' + (YCUSTODY[pk.custody] || YCUSTODY.intake).n.toLowerCase() + '.', act: () => go(true) },
      { label: 'New sentence', sub: 'Starts over. Replaces the saved year.', act: () => go(false) },
      { label: 'Back', act: () => Game.pop() }
    ], { w: 520 }));
  };
})();
if (DEBUG) window.__year = { Year, YCUSTODY, YJOBS, YPROGS, YHOLIDAYS };
