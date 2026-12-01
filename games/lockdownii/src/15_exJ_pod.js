/* ==========================================================================
   SECTION 34: RELEASE 1.9 - THE POD (a top-down jail sim)
   - County Pod C: five tiers, ten cells a tier, two to a cell, a hundred
     people counting you. Seen from above. Forty-eight hours inside.
   - You come in with nothing. Phone home and your people put money on your
     books; mop the tiers for the CO; buy from the commissary window; trade
     with the others; cook spreads, burritos and cake in your cell with hot
     water or a bootleg stinger; play War at the dayroom tables.
   - Count three times a day and lockdown at night: be in your cell.
   - Every mode (except the Long Walk) now begins here: do your time, then
     walk out to your party and the game you picked.
   - Beaten or caught on a sortie or a night at home: back to the pod for
     another 48 hours. Your confiscated things come back at release.
   - Tier 5 has a loose vent. With a bent spoon handle you can try it: that
     is the 1.8 lockup level, now the way out of the building. Caught: +24h.
   ========================================================================== */
const POD = { MW: 1400, MH: 760, CX: [300, 470, 640, 810, 980], SENT: 48 * 60, BOOK: 18 * 60, RATE: 3, GRID: 20 };
const PODI = {
  ramen: { n: 'Ramen soup', v: 1, $: 1, food: 8 }, chips: { n: 'Chips', v: 2, $: 2, food: 6 }, sausage: { n: 'Summer sausage', v: 4, $: 4, food: 14 },
  cheese: { n: 'Cheese squeeze', v: 3, $: 3, food: 6 }, tortilla: { n: 'Tortillas', v: 3, $: 3, food: 8 }, honeybun: { n: 'Honey bun', v: 2, $: 2, food: 10, mood: 4 },
  pb: { n: 'Peanut butter', v: 3, $: 3, food: 8 }, candy: { n: 'Candy bar', v: 1, $: 1, food: 4, mood: 3 }, coffee: { n: 'Instant coffee', v: 4, $: 4 },
  hotsauce: { n: 'Hot sauce', v: 2, $: 2 }, stamps: { n: 'Stamps', v: 1, $: 1 }, soap: { n: 'Soap', v: 1, $: 1 },
  hotwater: { n: 'Cup of hot water', v: 0 },
  spread: { n: 'Spread', v: 12, food: 60, mood: 15, dish: 1 }, burrito: { n: 'Jail burrito', v: 9, food: 45, mood: 8, dish: 1 },
  cake: { n: 'Honey bun cake', v: 14, food: 30, mood: 30, dish: 1 }, brew: { n: 'Hot coffee', v: 5, food: 0, mood: 12, dish: 1 },
  stinger: { n: 'Stinger', v: 10, contra: 1, d: 'A bootleg water heater: two wires and a prayer.' }, spoon: { n: 'Bent spoon handle', v: 8, contra: 1, d: 'Flat, hard, and not allowed.' }
};
const POD_SHOP = ['ramen', 'chips', 'sausage', 'cheese', 'tortilla', 'honeybun', 'pb', 'candy', 'coffee', 'hotsauce', 'stamps', 'soap'];
const POD_RECIPES = [
  { id: 'spread', need: { ramen: 2, chips: 1, sausage: 1 }, hot: true, d: 'Crush two soups and the chips in the bag, cut the sausage in, add hot water, wrap it in a towel and wait.' },
  { id: 'burrito', need: { tortilla: 1, ramen: 1, cheese: 1 }, hot: true, d: 'Soften the noodles, roll them up with cheese in a tortilla, press it under a book.' },
  { id: 'cake', need: { honeybun: 2, pb: 1, candy: 1 }, hot: false, d: 'Press the buns flat in a bowl, ice them with peanut butter and the melted candy bar.' },
  { id: 'brew', need: { coffee: 1 }, hot: true, d: 'Strong enough to stand a spoon in. Mind the spoon.' }
];
const POD_FIRST = ['Andre', 'Benny', 'Cass', 'Dario', 'Eli', 'Fitz', 'Gus', 'Hector', 'Ike', 'Jules', 'Kofi', 'Lalo', 'Manny', 'Nico', 'Ozzie', 'Pete', 'Quin', 'Rafa', 'Sal', 'Tomas', 'Ugo', 'Vic', 'Wes', 'Yuri', 'Zeke', 'Abe', 'Bo', 'Cyril', 'Dez', 'Emil', 'Flynn', 'Gil', 'Hank', 'Ivo', 'Jojo', 'Kip', 'Lev', 'Mo', 'Ned', 'Orlo', 'Pax', 'Rudy', 'Sid', 'Teo', 'Van', 'Walt', 'Xavi', 'Yan', 'Arlo', 'Rosa', 'Mags', 'Inge', 'Tova', 'Lena', 'Kat', 'Bree', 'Noor', 'Ada'];
const POD_NICK = ['Two-Sheets', 'Biscuit', 'Lefty', 'Smalls', 'Professor', 'Spoons', 'Tank', 'Whisper', 'Deuce', 'Rook', 'Shadow', 'Peanut', 'Sarge', 'Lucky', 'Bones', 'Chef', 'Moth', 'Tiny', 'Hustle', 'Radio', 'Socks', 'Pigeon', 'Doc', 'Static'];
const POD_TYPES = ['chatty', 'quiet', 'gambler', 'trader', 'homesick', 'joker'];
const POD_LINES = {
  any: ['They picked me up for curfew. Curfew! I was walking the dog.', 'Chow is beans again. It is always beans.', 'You hear the radio? They say the ceasefire is close.', 'Count in a bit. Do not be the one they have to look for.',
    'Cook a spread, cook it for two. People remember.', 'Grey Coats took my coat. It is winter. Who takes a coat?', 'Stamps are money in here. Soups are money too. Money is not money.',
    'Do not let Nails catch you without a soup.', 'Old Pike can make a stove out of a pen and a prayer.', 'Tier five has a draft. Something up there is loose.', 'Visiting day got cancelled again.',
    'I am out Thursday. Been out Thursday for three Thursdays.', 'Phone is free once a day. Call somebody who loves you.', 'The CO on the desk pays for mopping. Not much. Something.'],
  chatty: ['You play War? Everybody plays War. Nobody is good at it, that is the beauty.', 'My cellie talks in his sleep. Mostly about soup.', 'I had a bakery once. Before. Rye on Tuesdays.'],
  quiet: ['...', 'Mm.', 'Leave me be, I am counting days.'],
  gambler: ['Sit down at a table, I will take your soups fair and square.', 'Luck comes in streaks. Mine is due.', 'War is the only honest game. Nobody can cheat a deck that does not care.'],
  trader: ['Got goods? I got goods. Let us talk.', 'Spread sells better than soup. Remember I said that.', 'Coffee is gold after lockdown.'],
  homesick: ['My girl draws me pictures. Look. That is a horse, I think.', 'Forty more hours. Thirty-nine and a half.', 'My mother does not know I am here. Do not tell her.'],
  joker: ['What do you call a con with a pen? Write-up.', 'I am not saying the beans are bad, but the rats ordered pizza.', 'They say I am in for laughing at a Grey Coat. I was laughing WITH him.']
};

/* ---------- the map: five tiers, built once ---------- */
const PodMap = {
  tiers: [],
  build() {
    if (this.tiers.length) return;
    for (let t = 1; t <= 5; t++) {
      const solid = [], doors = [], cells = [], objs = [];
      const S = (x, y, w, h) => solid.push({ x, y, w, h });
      S(-40, -40, POD.MW + 80, 40); S(-40, POD.MH, POD.MW + 80, 40); S(-40, 0, 40, POD.MH); S(POD.MW, 0, 40, POD.MH);
      for (const top of [true, false]) {
        const y0 = top ? 0 : 636, fy = top ? 116 : 636; let prev = 286;
        POD.CX.forEach((cx, i) => {
          const ix0 = cx + 6, ix1 = cx + 144; S(prev, y0, ix0 - prev, 124);
          S(ix0, fy, 47, 8); S(ix0 + 91, fy, 47, 8); const door = { x: ix0 + 47, y: fy, w: 44, h: 8 }; doors.push(door);
          const iy0 = top ? 0 : 644, iy1 = top ? 116 : 760, k = cells.length;
          cells.push({ t, i: k, top, x0: ix0, x1: ix1, y0: iy0, y1: iy1, door, dx: ix0 + 69, inY: top ? 92 : 668, outY: top ? 148 : 612,
            bunk: [{ x: ix0 + 22, y: top ? 30 : 730 }, { x: ix0 + 22, y: top ? 82 : 678 }], spot: { x: ix0 + 62, y: top ? 58 : 702 }, no: t + '-' + String(k + 1).padStart(2, '0') });
          prev = ix1;
        });
        S(prev, y0, 1144 - prev, 124);
      }
      if (t === 1) {
        [[470, 320], [670, 320], [870, 320], [470, 450], [670, 450], [870, 450]].forEach(([x, y], j) => { S(x - 40, y - 25, 80, 50); objs.push({ type: 'table', j, x, y, seats: [[x - 58, y], [x + 58, y], [x, y - 44], [x, y + 44]] }); });
        S(90, 300, 100, 50); objs.push({ type: 'desk', x: 140, y: 368 });
        S(1040, 360, 70, 40); objs.push({ type: 'chow', x: 1075, y: 418 });
        objs.push({ type: 'window', x: 140, y: 26 }, { type: 'phone', x: 130, y: 734 }, { type: 'tap', x: 1250, y: 24 }, { type: 'tv', x: 1300, y: 600 }, { type: 'port', x: 22, y: 390 });
      } else {
        S(300, 232, 838, 296);
        if (t === 5) objs.push({ type: 'vent', x: 24, y: 380 });
        objs.push({ type: 'bench', x: 120, y: 200 }, { type: 'bench', x: 120, y: 560 });
      }
      if (t < 5) objs.push({ type: 'up', x: 1320, y: 340 });
      if (t > 1) objs.push({ type: 'down', x: 1320, y: 424 });
      this.tiers[t] = { t, solid, doors, cells, objs, grid: {} };
    }
  },
  /* a walkability grid per tier, with the cell doors open or shut */
  grid(t, open) {
    const T = this.tiers[t], key = open ? 'o' : 'c'; if (T.grid[key]) return T.grid[key];
    const g = POD.GRID, gw = Math.ceil(POD.MW / g), gh = Math.ceil(POD.MH / g), a = new Uint8Array(gw * gh), rs = T.solid.concat(open ? [] : T.doors), pad = 9;
    for (let gy = 0; gy < gh; gy++) for (let gx = 0; gx < gw; gx++) { const cx = gx * g + g / 2, cy = gy * g + g / 2; let b = 0; for (const r of rs) if (cx > r.x - pad && cx < r.x + r.w + pad && cy > r.y - pad && cy < r.y + r.h + pad) { b = 1; break; } a[gy * gw + gx] = b; }
    return (T.grid[key] = { a, gw, gh });
  },
  path(t, x0, y0, x1, y1) {
    const G2 = this.grid(t, true), g = POD.GRID, { a, gw, gh } = G2, idx = (x, y) => clamp(Math.floor(y / g), 0, gh - 1) * gw + clamp(Math.floor(x / g), 0, gw - 1);
    const near = i => { if (!a[i]) return i; const x = i % gw, y = (i / gw) | 0; for (let r = 1; r < 4; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) { const nx = x + dx, ny = y + dy; if (nx >= 0 && ny >= 0 && nx < gw && ny < gh && !a[ny * gw + nx]) return ny * gw + nx; } return i; };
    const s = near(idx(x0, y0)), e = near(idx(x1, y1)); if (s === e) return [{ x: x1, y: y1 }];
    const prev = new Int32Array(gw * gh).fill(-1); prev[s] = s; const q = [s]; let qi = 0, found = false;
    const D = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
    while (qi < q.length) { const c = q[qi++]; if (c === e) { found = true; break; } const cx = c % gw, cy = (c / gw) | 0;
      for (const [dx, dy] of D) { const nx = cx + dx, ny = cy + dy; if (nx < 0 || ny < 0 || nx >= gw || ny >= gh) continue; const n = ny * gw + nx; if (prev[n] >= 0 || a[n]) continue; if (dx && dy && (a[cy * gw + nx] || a[ny * gw + cx])) continue; prev[n] = c; q.push(n); } }
    if (!found) return [{ x: x1, y: y1 }];
    const out = []; for (let c = e; c !== s; c = prev[c]) out.push({ x: (c % gw) * g + g / 2, y: ((c / gw) | 0) * g + g / 2 });
    out.reverse(); out.push({ x: x1, y: y1 }); return out;
  }
};

/* ---------- time ---------- */
function podClock(st) { const abs = POD.BOOK + st.t; return { day: Math.floor(abs / 1440) + 1, m: abs % 1440 }; }
function podPhase(m) {
  const meal = m >= 390 && m < 450 ? 'Breakfast' : m >= 720 && m < 780 ? 'Lunch' : m >= 1050 && m < 1110 ? 'Dinner' : null;
  if (m < 360 || m >= 1320) return { id: 'lock', n: 'LOCKDOWN', locked: m < 360 || m >= 1350, grace: m >= 1320 && m < 1350 };
  if (m < 390) return { id: 'count', n: 'MORNING COUNT', locked: true };
  if (m >= 660 && m < 720) return { id: 'count', n: 'COUNT', locked: m >= 690, grace: m < 690 };
  if (m >= 990 && m < 1050) return { id: 'count', n: 'COUNT', locked: m >= 1020, grace: m < 1020 };
  const soon = (m >= 645 && m < 660) || (m >= 975 && m < 990) || (m >= 1305 && m < 1320);
  return { id: 'open', n: soon ? (m >= 1305 ? 'LOCKDOWN IN 15 MINUTES' : 'COUNT IN 15 MINUTES') : meal ? 'DAYROOM OPEN - ' + meal.toUpperCase() : 'DAYROOM OPEN', locked: false, meal, soon };
}
function hhmm(m) { m = Math.floor(m); return String(Math.floor(m / 60) % 24).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); }
/* soups are money in here: "ramen" counts every flavour of noodle soup you hold (2.1) */
function podSoupKeys(o) { return Object.keys(o).filter(k => k === 'ramen' || (PODI[k] && PODI[k].fam === 'ramen')); }
function podN(o, k) { if (k === 'ramen') return podSoupKeys(o).reduce((a, q) => a + num(o[q]), 0); return num(o[k]); }
function podAdd(o, k, n) {
  if (k === 'ramen' && n < 0) { let need = -n; const ks = podSoupKeys(o).sort((a, b) => (a === 'ramen' ? -1 : b === 'ramen' ? 1 : num(PODI[a].$) - num(PODI[b].$))); for (const q of ks) { const t = Math.min(need, num(o[q])); o[q] -= t; need -= t; if (!o[q]) delete o[q]; if (!need) break; } return; }
  o[k] = Math.max(0, num(o[k]) + n); if (!o[k]) delete o[k];
}
function podVal(inv) { let v = 0; for (const k in inv) v += (PODI[k] ? PODI[k].v : 0) * inv[k]; return v; }
function podList(inv) { return Object.keys(inv).filter(k => inv[k] > 0).map(k => (inv[k] > 1 ? inv[k] + ' ' : '') + PODI[k].n).join(', ') || 'nothing'; }

/* ---------- the people ---------- */
function podPeople(st, rng) {
  const used = {}, name = () => { for (let k = 0; k < 40; k++) { const n = rng.pick(POD_FIRST) + (rng.chance(0.5) ? ' "' + rng.pick(POD_NICK) + '"' : ''); if (!used[n]) { used[n] = 1; return n; } } return 'Inmate ' + rng.i(100, 999); };
  const P = [], beds = [];
  for (let t = 1; t <= 5; t++) for (let c = 0; c < 10; c++) for (let b = 0; b < 2; b++) beds.push({ t, c, b });
  const mine = beds.findIndex(z => z.t === st.cell.t && z.c === st.cell.c && z.b === 1); beds.splice(mine, 1);
  const special = { cellie: null, pike: { t: 1, c: 2, b: 0 }, quill: { t: 2, c: 4, b: 0 }, lou: { t: 1, c: 0, b: 0 }, nails: { t: 3, c: 7, b: 0 }, deacon: { t: 4, c: 1, b: 0 } };
  special.cellie = { t: st.cell.t, c: st.cell.c, b: 0 };
  const names = { cellie: name(), pike: 'Old Pike', quill: 'Quill', lou: 'Big Lou', nails: 'Nails', deacon: 'Deacon' };
  for (const bd of beds) {
    let role = null; for (const k in special) { const z = special[k]; if (z && z.t === bd.t && z.c === bd.c && z.b === bd.b) role = k; }
    if (!role) for (const k in special) { const z = special[k]; if (k !== 'cellie' && z.t === bd.t && z.c === bd.c && z.b === bd.b) role = k; }
    const type = role || rng.pick(POD_TYPES), inv = {};
    for (let k = 0; k < rng.i(2, 5); k++) podAdd(inv, rng.pick(POD_SHOP), rng.i(1, 4));
    podAdd(inv, 'ramen', rng.i(3, 12)); if (type === 'gambler' || role === 'lou') podAdd(inv, 'ramen', 15);
    const T = PodMap.tiers[bd.t], cell = T.cells[bd.c], bunk = cell.bunk[bd.b];
    P.push({ id: P.length, name: role ? names[role] : name(), role: role || null, type, t: bd.t, ht: bd.t, c: bd.c, b: bd.b, x: bunk.x + rng.r(20, 60), y: cell.top ? 60 : 700, path: [], tt: bd.t, wait: rng.r(0, 40),
      act: 'idle', ang: rng.r(0, TAU), skin: rng.i(28, 72), hair: rng.i(8, 40), resp: 0, inv, met: false, deals: null, dealDay: 0, seat: null, said: 0, wobble: rng.r(0, 9) });
  }
  return P;
}
function podDeals(st, n) {
  const day = podClock(st).day; if (n.deals && n.dealDay === day) return n.deals;
  const r = new RNG(hashStr('deal' + n.id + ':' + day + ':' + st.seed)), out = [], mark = clamp(1.3 - st.respect / 120 - n.resp / 150, 0.8, 1.35);
  const wants = n.role === 'quill' ? ['ramen', 'stamps', 'coffee'] : ['ramen', 'stamps', 'coffee', 'honeybun', 'soap', 'chips'];
  const pool = Object.keys(n.inv).filter(k => PODI[k] && !PODI[k].dish && k !== 'hotwater');
  for (let k = 0; k < (n.role === 'quill' ? 4 : 2) && pool.length; k++) {
    const give = r.pick(pool); let want = r.pick(wants); if (want === give) want = give === 'ramen' ? 'stamps' : 'ramen';
    const gn = r.i(1, 2), wn = Math.max(1, Math.round(PODI[give].v * gn * mark / PODI[want].v));
    if (!out.some(d => d.give === give)) out.push({ give, gn, want, wn });
  }
  for (const dish of ['spread', 'cake', 'burrito']) if (r.chance(n.type === 'trader' || n.role === 'quill' ? 0.9 : 0.35)) out.push({ give: 'ramen', gn: Math.round(PODI[dish].v * 1.2 / mark), want: dish, wn: 1, buy: true });
  if (n.role === 'quill') out.push({ give: 'spoon', gn: 1, want: 'ramen', wn: Math.round(10 * mark), contra: true });
  n.deals = out; n.dealDay = day; return out;
}

/* ---------- a square-edged menu overlay ---------- */
function podMenu(title, items, o) {
  o = o || {}; const list = () => (typeof items === 'function' ? items() : items);
  const m = { sel: 0, scroll: 0, t: 0, title, rows: [],
    pickable(i) { const r = this.rows[i]; return r && !r.head; },
    update(dt) {
      this.t += dt; this.rows = list(); const I = Input.menu, n = this.rows.length;
      if (!this.pickable(this.sel)) { for (let i = 0; i < n; i++) if (this.pickable(i)) { this.sel = i; break; } }
      const step = d => { for (let k = 0; k < n; k++) { this.sel = (this.sel + d + n) % n; if (this.pickable(this.sel)) break; } Snd.sfx('move'); };
      if (I.up) step(-1); if (I.down) step(1);
      const L = this.layout(), p = Input.ptr;
      if (p.moved || p.click) { const i = Math.floor((p.y - L.y0) / L.rh) + this.scroll; if (p.x > L.x && p.x < L.x + L.w && i >= this.scroll && i < Math.min(n, this.scroll + L.vis) && this.pickable(i)) { if (this.sel !== i && p.moved) this.sel = i; if (p.click) { this.sel = i; this.choose(); return; } } else if (p.click && (p.x < L.x || p.x > L.x + L.w || p.y < L.y || p.y > L.y + L.h)) { this.close(); return; } }
      if (I.back || (o.inv && Input.dev.main.press.inv)) { this.close(); return; }
      if (I.ok) this.choose();
      if (this.sel < this.scroll) this.scroll = this.sel; if (this.sel >= this.scroll + L.vis) this.scroll = this.sel - L.vis + 1;
    },
    close() { if (Game.ov[Game.ov.length - 1] === this) Game.pop(); Snd.sfx('back'); if (o.onClose) o.onClose(); },
    choose() { const r = this.rows[this.sel]; if (!r) return; if (r.dis) { Snd.sfx('deny'); Fun.pop(typeof r.dis === 'string' ? r.dis : 'Not now.'); return; } Snd.sfx('select'); if (r.act) r.act(this); },
    layout() { const w = o.w || 470, rh = 34, vis = Math.min(this.rows.length, o.vis || 10), head = o.text ? wrapText(Render.ctx, o.text, w - 32, 11).length * 16 + 10 : 0, h = 58 + head + vis * rh + 26; const x = Math.round(W / 2 - w / 2), y = Math.round(clamp(H / 2 - h / 2, 8, H - h - 8)); return { x, y, w, h, rh, vis, y0: y + 50 + head, head }; },
    render(ctx) {
      const L = this.layout(); ctx.fillStyle = grey(0, 0.55); ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = grey(14, 0.97); ctx.fillRect(L.x, L.y, L.w, L.h); ctx.strokeStyle = grey(235); ctx.lineWidth = 2; ctx.strokeRect(L.x + 0.5, L.y + 0.5, L.w - 1, L.h - 1);
      ctx.fillStyle = grey(235); ctx.fillRect(L.x, L.y, L.w, 34); txt(ctx, this.title, L.x + 14, L.y + 23, 14, G.ink, 'left', { outline: false });
      if (o.right) txt(ctx, o.right(), L.x + L.w - 14, L.y + 23, 11, G.ink, 'right', { outline: false });
      if (o.text) txtWrap(ctx, o.text, L.x + 16, L.y + 54, L.w - 32, 11, G.chalk, { outline: false, normal: true, lh: 1.4 });
      for (let i = this.scroll; i < Math.min(this.rows.length, this.scroll + L.vis); i++) {
        const r = this.rows[i], y = L.y0 + (i - this.scroll) * L.rh;
        if (r.head) { txt(ctx, r.head, L.x + 14, y + 22, 9.5, G.dust, 'left', { outline: false }); ctx.fillStyle = grey(80); ctx.fillRect(L.x + 14, y + 27, L.w - 28, 1); continue; }
        const on = i === this.sel; if (on) { ctx.fillStyle = grey(240); ctx.fillRect(L.x + 8, y + 2, L.w - 16, L.rh - 4); }
        const c = on ? G.ink : r.dis ? G.stone : G.bone;
        txt(ctx, r.label, L.x + 18, y + (r.sub ? 16 : 22), 11.5, c, 'left', { outline: false });
        if (r.sub) txt(ctx, r.sub, L.x + 18, y + 29, 8.5, on ? G.iron : G.fog, 'left', { outline: false, normal: true });
        if (r.right) txt(ctx, r.right, L.x + L.w - 18, y + 22, 11, c, 'right', { outline: false });
      }
      if (this.rows.length > L.vis) { const k = L.vis / this.rows.length, sy = L.y0 + (this.scroll / this.rows.length) * L.vis * L.rh; ctx.fillStyle = grey(120); ctx.fillRect(L.x + L.w - 5, sy, 3, k * L.vis * L.rh); }
      txt(ctx, o.foot || '[E] choose    [Esc] back', L.x + L.w / 2, L.y + L.h - 9, 8.5, G.fog, 'center', { outline: false, normal: true });
    }
  };
  m.rows = list(); return m;
}

/* ---------- War: the card game at the dayroom tables ---------- */
function warOverlay(sc, n, stake) {
  const st = sc.st, deck = []; for (const s of ['♠', '♥', '♦', '♣']) for (let r = 2; r <= 14; r++) deck.push({ r, s });
  for (let i = deck.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [deck[i], deck[j]] = [deck[j], deck[i]]; }
  const me = deck.slice(0, 26), them = deck.slice(26), RN = r => (r <= 10 ? String(r) : ['J', 'Q', 'K', 'A'][r - 11]);
  podAdd(st.inv, 'ramen', -stake); podAdd(n.inv, 'ramen', -stake);
  const o = { me, them, a: null, b: null, pot: [], down: 0, wins: [0, 0], phase: 'ready', t: 0, msg: 'Flip when you are ready. First to win 7 battles takes the pot.', war: 0, auto: 0, over: false, res: null, pulse: 0,
    flip() {
      if (!this.me.length || !this.them.length) return this.end(this.me.length ? 0 : 1);
      this.a = this.me.shift(); this.b = this.them.shift(); this.pot.push(this.a, this.b); this.phase = 'show'; this.t = 0; Snd.sfx('page');
    },
    resolve() {
      const A = this.a.r, B = this.b.r;
      if (A === B) {
        this.war++; this.msg = 'WAR! Three down, one up.'; Snd.sting('warn'); this.pulse = 1;
        for (let k = 0; k < 3; k++) { if (this.me.length > 1) this.pot.push(this.me.shift()); if (this.them.length > 1) this.pot.push(this.them.shift()); }
        this.down = this.pot.length - 2; this.phase = 'war'; this.t = 0; return;
      }
      const w = A > B ? 0 : 1, pile = this.pot.splice(0); pile.sort(() => Math.random() - 0.5); (w ? this.them : this.me).push(...pile); this.wins[w]++;
      this.msg = (w ? n.name + ' takes it' : 'You take it') + (pile.length > 2 ? ': ' + pile.length + ' cards!' : '.'); Snd.sfx(w ? 'deny' : 'pickup'); this.down = 0;
      if (this.wins[w] >= 7) return this.end(w);
      this.phase = 'ready'; this.t = 0;
    },
    end(w) {
      this.over = true; this.phase = 'over'; this.res = w; const pot = stake * 2;
      if (w === 0) { podAdd(st.inv, 'ramen', pot); st.stats.warW++; st.respect += n.role === 'lou' ? 8 : 2; n.resp += 3; this.msg = 'You win ' + pot + ' soups.'; Snd.sting('good'); Fun.pop('WAR WON  +' + pot + ' SOUPS', true); if (st.stats.warW >= 3) Fun.feat('pod_war'); if (n.role === 'lou') Fun.feat('pod_lou'); }
      else { podAdd(n.inv, 'ramen', pot); st.stats.warL++; st.respect += 1; n.resp += 1; this.msg = n.name + ' wins the pot. Good game.'; Snd.sting('bad'); }
      st.mood = clamp(st.mood + (w ? -6 : 12), 0, 100);
    },
    update(dt) {
      this.t += dt; this.pulse = Math.max(0, this.pulse - dt * 2); const I = Input.menu, held = Input.dev.main.held.interact || Input.ptr.down;
      if (this.over) { if (I.ok || I.back || Input.ptr.click) { if (this.t > 0.4) Game.pop(); } return; }
      if (I.back) { if (this.wins[0] + this.wins[1] === 0) { podAdd(st.inv, 'ramen', stake); podAdd(n.inv, 'ramen', stake); Game.pop(); return; } this.msg = 'You do not walk away from a War in the middle.'; }
      if (this.phase === 'ready' && (I.ok || Input.ptr.click || (held && this.t > 0.25))) this.flip();
      else if (this.phase === 'show' && this.t > (held ? 0.45 : 0.8)) this.resolve();
      else if (this.phase === 'war' && this.t > 1.0) this.flip();
    },
    card(ctx, x, y, c, faceUp, k) {
      ctx.fillStyle = faceUp ? grey(240) : grey(60); ctx.fillRect(x - 32, y - 46, 64, 92); ctx.strokeStyle = grey(10); ctx.lineWidth = 2; ctx.strokeRect(x - 32, y - 46, 64, 92);
      if (!faceUp) { ctx.strokeStyle = grey(120); ctx.lineWidth = 1; for (let k = 6; k < 30; k += 6) ctx.strokeRect(x - 32 + k, y - 46 + k, 64 - k * 2, 92 - k * 2); return; }
      const red = c.s === '♥' || c.s === '♦', col = red ? '#a8423c' : G.ink;
      txt(ctx, RN(c.r), x - 26, y - 26, 15, col, 'left', { outline: false }); txt(ctx, c.s, x, y + 14, 30, col, 'center', { outline: false, normal: true });
      txt(ctx, RN(c.r), x + 26, y + 40, 11, col, 'right', { outline: false });
    },
    render(ctx) {
      ctx.fillStyle = grey(0, 0.7); ctx.fillRect(0, 0, W, H);
      const x = W / 2 - 300, y = 40, w = 600, h = 460; ctx.fillStyle = grey(30); ctx.fillRect(x, y, w, h); ctx.strokeStyle = grey(220); ctx.lineWidth = 2; ctx.strokeRect(x, y, w, h);
      ctx.fillStyle = grey(46); ctx.fillRect(x + 20, y + 70, w - 40, h - 150);
      txt(ctx, 'WAR  vs  ' + n.name.toUpperCase(), x + 20, y + 30, 15, G.bone, 'left', { outline: false }); txt(ctx, 'Pot: ' + stake * 2 + ' soups', x + w - 20, y + 30, 12, G.bone, 'right', { outline: false });
      txt(ctx, 'Battles  ' + this.wins[0] + ' - ' + this.wins[1] + '   (first to 7)', x + w / 2, y + 56, 12, G.chalk, 'center', { outline: false });
      const cy = y + 70 + (h - 150) / 2;
      // piles
      this.card(ctx, x + 80, y + 140, null, false); txt(ctx, this.them.length + ' cards', x + 80, y + 205, 9, G.dust, 'center', { outline: false, normal: true }); txt(ctx, n.name, x + 80, y + 225, 9, G.dust, 'center', { outline: false, normal: true });
      this.card(ctx, x + w - 80, y + h - 160, null, false); txt(ctx, this.me.length + ' cards', x + w - 80, y + h - 95, 9, G.dust, 'center', { outline: false, normal: true }); txt(ctx, 'You', x + w - 80, y + h - 80, 9, G.dust, 'center', { outline: false, normal: true });
      for (let k = 0; k < Math.min(6, this.down); k++) { ctx.save(); ctx.globalAlpha = 0.85; this.card(ctx, x + w / 2 - 150 + k * 10, cy - 4 + k * 2, null, false); ctx.restore(); }
      if (this.a && (this.phase === 'show' || this.phase === 'war' || this.phase === 'ready' || this.phase === 'over')) {
        const k = this.phase === 'show' ? Ease.outBack(clamp(this.t / 0.25, 0, 1)) : 1, sh = this.pulse * 6 * Math.sin(this.t * 60);
        this.card(ctx, lerp(x + w - 80, x + w / 2 + 50, k) + sh, lerp(y + h - 160, cy, k), this.a, true);
        this.card(ctx, lerp(x + 80, x + w / 2 - 50, k) - sh, lerp(y + 140, cy, k), this.b, true);
      }
      if (this.phase === 'war') txt(ctx, 'WAR!', x + w / 2, cy - 64, 30 + this.pulse * 14, G.white, 'center', { lw: 5 });
      txt(ctx, this.msg, x + w / 2, y + h - 52, 12, G.bone, 'center', { outline: false });
      txt(ctx, this.over ? '[E] back to the dayroom' : '[E] flip     hold [E] to play fast', x + w / 2, y + h - 24, 9.5, G.fog, 'center', { outline: false, normal: true });
    }
  };
  return o;
}

/* ---------- drawing helpers ---------- */
const Look_E = () => (typeof Look !== 'undefined' ? Look.EMBER : '#e39a45');
const x1s = c => c.x1;

/* ---------- the scene ---------- */
class PodScene {
  enter(p) {
    PodMap.build(); this.p = p; Input.wantControls = true; Snd.setTrack('sortie');
    this.st = p.resume || this.fresh(p); this.st.p = p; this.fl = []; this.cook = null; this.hold = 0; this.tipT = 3; this.blink = 0; this.view = this.st.me.t; this.fade = 1; this.talkT = 0; this.sleeping = false;
    if (p.resume && p.resumeMsg) Game.banner(p.resumeMsg, 'warn', 6);
    if (!p.resume) this.intro();
  }
  fresh(p) {
    const run = Game.run, rng = new RNG(((run ? run.seed : 7) ^ hashStr('pod' + Date.now())) >>> 0);
    const s = run && (run.surv.find(z => z.id === p.who) || run.surv.find(z => z.id === 'marta') || run.surv[0]);
    const ct = rng.i(2, 4), cc = rng.i(0, 9), cell = PodMap.tiers[ct].cells[cc];
    const st = { seed: rng.i(1, 1e9), kind: p.kind || 'free', t: 0, sentence: POD.SENT, cell: { t: ct, c: cc }, me: { t: ct, x: cell.spot.x, y: cell.spot.y, ang: Math.PI / 2, id: s ? s.id : 'marta', name: s ? s.name : 'Marta', hue: s ? s.hueC() : [4, 74, 50] },
      inv: {}, stash: {}, books: 0, hunger: 62, mood: 45, respect: 8, stats: { cooked: 0, warW: 0, warL: 0, trades: 0, met: 0, mopped: 0 }, day: {}, chat: {}, flags: {}, loot: p.loot || {}, mop: null, released: false, cos: [] };
    st.people = podPeople(st, rng);
    st.cos = [{ name: 'CO Harlan', t: 1, x: 200, y: 420, path: [], wait: 0 }, { name: 'CO Vance', t: 1, x: 1180, y: 300, path: [], wait: 5 }, { name: 'CO Ruiz', t: 3, x: 1250, y: 500, path: [], wait: 2, roam: true }];
    return st;
  }
  intro() {
    const st = this.st, c = PodMap.tiers[st.cell.t].cells[st.cell.c];
    const fac = (st.fac ? st.fac.n : 'County, Pod C'), mates = st.people.filter(n => n.mate).length;
    const why = st.kind === 'caught' ? 'The Grey Coats took you out in the dark. Booked into ' + fac + ', cell ' + c.no + '. Forty-eight hours, and they kept your things. Back on the landing the candle stays lit until you are home.'
      : st.kind === 'intro' ? 'Before the winter starts: the Grey Coats swept the street at curfew and you were still out. Booked into ' + fac + ', cell ' + c.no + '. Forty-eight hours, and you came in with nothing.' + (mates ? ' Some of your neighbours were swept up with you. Press Tab to take over as one of them.' : '') + ' The landing is holding the candle for you. Do your time, get out, get home.'
      : fac + ', cell ' + c.no + '. Forty-eight hours. You came in with nothing.';
    Game.note(why, 8); Snd.sfx('unlock');
    st.tips = ['Move with WASD or the stick. [E] talks, uses and picks up. [Tab] shows your pockets and the people you have met.', 'Your cellie is on the other bunk. Say hello.', 'Tier 1 is the dayroom: commissary window, the phone, hot water, chow, and the War tables. The stairs are on the right.', 'Count at 11:00 and 16:00, lockdown at 22:00. The bell warns you fifteen minutes ahead. Be in your cell when the doors roll shut.'];
  }
  me() { return this.st.me; }
  cellOf(n) { return PodMap.tiers[n.ht || n.t].cells[n.c]; }   // n.ht: the tier the person lives on (n.t is where they are now)
  myCell() { return PodMap.tiers[this.st.cell.t].cells[this.st.cell.c]; }
  inCell(x, y, cell) { return x > cell.x0 && x < cell.x1 && y > cell.y0 - 2 && y < cell.y1; }
  phase() { return podPhase(podClock(this.st).m); }
  solids(t) { const T = PodMap.tiers[t], ph = this.phase(); if (!ph.locked) return T.solid; const ds = T.doors.filter(d => !(this.st.released && t === this.st.cell.t && d === this.myCell().door)); return T.solid.concat(ds); }
  hit(t, x, y, r) { for (const q of this.solids(t)) if (x + r > q.x && x - r < q.x + q.w && y + r > q.y && y - r < q.y + q.h) return true; return false; }
  float(text, x, y, t) { this.fl.push({ text, x, y, t: t || this.st.me.t, a: 0 }); }

  /* ---------- update ---------- */
  update(dt) {
    const st = this.st, me = st.me; this.blink += dt; this.fade = Math.max(0, this.fade - dt * 2.5);
    const ph0 = this.phase(), rate = this.sleeping ? 160 : POD.RATE * (this.ff || 1), dm = dt * rate; st.t += dm;
    const ck = podClock(st), ph = this.phase();
    if (ph.id !== ph0.id || ph.locked !== ph0.locked || !!ph.soon !== !!ph0.soon || ph.meal !== ph0.meal) this.onPhase(ph0, ph, ck);
    if (this.sleeping && !ph.locked && !(ph.id === 'lock')) { this.sleeping = false; Game.note('Morning. The doors roll back with a bang.', 3); }
    if (this.sleeping && st.t >= st.sentence) this.sleeping = false;
    st.hunger = clamp(st.hunger - dm * (this.sleeping ? 1.5 : 4) / 60, 0, 100);
    st.mood = clamp(st.mood + ((st.hunger <= 0 ? -3 : 0) + (40 - st.mood) * 0.02) * dm / 60, 0, 100);
    if (st.t >= st.sentence && !st.released) { st.released = true; Game.banner('"' + me.name + '! Roll it up, you are going home." Walk out through the sally port, tier 1. The candle is still lit.', 'star', 8); Snd.sting('good'); }
    if (st.mop && st.t > st.mop.until) { Game.note('The CO takes the mop back. "Not your calling."', 3); st.mop = null; }
    for (const f of this.fl) f.a += dt; this.fl = this.fl.filter(f => f.a < 1.6);
    if (this.tipT > 0 && st.tips && st.tips.length) { this.tipT -= dt; if (this.tipT <= 0) { Game.note(st.tips.shift(), 7); this.tipT = 8.5; } }
    this.people(dt, dm, ph);
    if (this.sleeping) return;
    const P = Input.state(['main']), press = P.press;
    if (press.pause || Input.menu.back) { this.pauseMenu(); return; }
    if (press.ff) { const L = [1, 2, 4, 8]; this.ff = L[(L.indexOf(this.ff || 1) + 1) % L.length]; Game.note(this.ff > 1 ? 'Clock x' + this.ff + ' (T to change)' : 'Clock at normal speed', 1.5); }
    if (press.inv) { this.pockets(); return; }
    // movement
    let mx = P.mx, my = P.my; const len = Math.hypot(mx, my); if (len > 1) { mx /= len; my /= len; }
    const sp = (P.held.sprint ? 210 : 150) * dt;
    if (this.cook) { if (P.held.interact || P.held.use || Input.ptr.down) { this.cook.p += dt; if (Math.random() < dt * 6) Snd.sfx(this.cook.stinger ? 'sizzle' : 'hiss'); if (this.cook.p >= this.cook.need) this.cooked(); } if (len > 0.3) { this.cook = null; Fun.pop('You stop cooking.'); } }
    else if (len > 0.05) {
      const nx = me.x + mx * sp, ny = me.y + my * sp; if (!this.hit(me.t, nx, me.y, 11)) me.x = nx; if (!this.hit(me.t, me.x, ny, 11)) me.y = ny; me.ang = Math.atan2(my, mx); me.walk = (me.walk || 0) + dt * 9;
      for (const n of st.people) if (n.t === me.t) { const d = Math.hypot(n.x - me.x, n.y - me.y); if (d < 20 && d > 0.1) { me.x += (me.x - n.x) / d * (20 - d) * 0.5; me.y += (me.y - n.y) / d * (20 - d) * 0.5; } }
      if (this.hit(me.t, me.x, me.y, 10)) { me.x -= mx * sp; me.y -= my * sp; }
    }
    // interacting
    this.act = this.cook ? null : this.findAct();
    if (this.act && this.act.hold) { if (P.held.interact || Input.tHeld.interact) { this.hold += dt; if (this.hold >= this.act.hold) { this.hold = 0; this.act.fn(); } } else this.hold = 0; }
    else { this.hold = 0; if (this.act && (press.interact || press.use)) this.act.fn(); }
    if (st.t >= st.sentence + 60 * 6 && !this.p.noAuto) this.walkOut();
  }
  onPhase(a, b, ck) {
    const st = this.st, me = st.me;
    if (b.id === 'count' && a.id !== 'count') { Game.banner(b.n + ': back to your cell, now.', 'warn', 5); Snd.sfx('bell'); this.shakedown(ck); }
    if (b.id === 'lock' && a.id !== 'lock' && !b.major) { Game.banner('Lockdown at 22:00. Doors shut at 22:30.', 'warn', 5); Snd.sfx('bell'); }
    if (b.soon && !a.soon) { Game.banner(b.n.charAt(0) + b.n.slice(1).toLowerCase() + '. Head for your cell.', 'warn', 4); Snd.sfx('bell'); }
    if (b.locked && !a.locked) {
      Snd.sfx('thud'); const c = this.myCell();
      if (!st.released && !(me.t === c.t && this.inCell(me.x, me.y, c))) { st.respect = Math.max(0, st.respect - 2); st.flags.writeups = num(st.flags.writeups) + 1; Game.banner('Not in your cell at count. A CO walks you back and writes you up.', 'warn', 5); me.t = c.t; me.x = c.spot.x; me.y = c.spot.y; this.view = me.t; this.fade = 1; }
      if (st.mop) { st.mop = null; }
    }
    if (!b.locked && a.locked) { Snd.sfx('creak'); if (b.meal) Game.note(b.meal + '. The chow cart is on tier 1.', 3.5); }
    else if (b.meal && !a.meal) Game.note(b.meal + '. The chow cart is on tier 1.', 3.5);
  }
  shakedown(ck) {
    const st = this.st; if (st.flags['shk' + ck.day] || Math.random() > 0.4) return; st.flags['shk' + ck.day] = 1;
    let lost = []; for (const k of ['stinger', 'spoon']) { const n = podN(st.inv, k) + podN(st.stash, k); if (n) { lost.push(PODI[k].n); delete st.inv[k]; delete st.stash[k]; } }
    if (lost.length) { st.mood = Math.max(0, st.mood - 8); st.respect += 2; Game.banner('Shakedown. They found your ' + lost.join(' and ') + '. You did not say where you got it.', 'warn', 6); Snd.sting('bad'); }
    else Game.note('Shakedown on your tier. They toss the cell and find nothing worth taking.', 4);
  }

  /* ---------- the hundred others ---------- */
  people(dt, dm, ph) {
    const st = this.st, cl = podClock(st), tables = PodMap.tiers[1].objs.filter(o => o.type === 'table');
    const seatTaken = {}; for (const n of st.people) if (n.seat) seatTaken[n.seat] = n;
    for (const n of st.people) {
      const cell = this.cellOf(n), bunk = cell.bunk[n.b];
      const home = ph.id === 'lock' || ph.id === 'count';
      if (home) {
        n.seat = null; n.ret = n.ret || 0;
        if (ph.locked) { if (n.t !== cell.t || !this.inCell(n.x, n.y, cell)) { n.t = cell.t; n.x = bunk.x; n.y = bunk.y; n.path = []; } if (!n.path.length) { n.act = ph.id === 'lock' && cl.m < 330 || cl.m >= 1350 ? 'sleep' : 'idle'; if (n.act === 'sleep') { n.x = bunk.x; n.y = bunk.y; } } }
        else if (n.goal !== 'home') { n.goal = 'home'; this.route(n, cell.t, cell.spot.x + (n.b ? 14 : -14), cell.spot.y); }
      } else if ((n.wait -= dm) <= 0 && !n.path.length) {
        n.goal = 'out'; n.seat = null; n.act = 'idle'; const r = Math.random(), lou = n.role === 'lou';
        n.wait = 25 + Math.random() * 70;
        if (lou || (ph.meal && r < 0.45) || (!ph.meal && r < 0.32)) {
          if (lou) { n.seat = '0:0'; this.route(n, 1, tables[0].seats[0][0], tables[0].seats[0][1]); n.wait = 600; }
          else { const free = []; tables.forEach(tb => tb.seats.forEach((s, k) => { const key = tb.j + ':' + k; if (!seatTaken[key] && key !== '0:0') free.push({ key, s }); })); if (free.length) { const f = free[Math.floor(Math.random() * free.length)]; n.seat = f.key; seatTaken[f.key] = n; this.route(n, 1, f.s[0], f.s[1]); } else if (Math.random() < 0.3) this.route(n, 1, 1220 + Math.random() * 120, 580 + Math.random() * 100); else this.route(n, cell.t, cell.spot.x + (n.b ? 14 : -14), cell.spot.y); }
        } else if (r < 0.55) this.route(n, cell.t, cell.spot.x + (n.b ? 14 : -14), cell.spot.y);
        else if (r < 0.8) { const top = cell.top; this.route(n, n.t === cell.t ? cell.t : n.t, cell.dx + (Math.random() - 0.5) * 120, top ? 160 + Math.random() * 40 : 560 + Math.random() * 40); }
        else { const tt = 1 + Math.floor(Math.random() * 5); this.route(n, tt, 60 + Math.random() * 1300, Math.random() < 0.5 ? 170 : 590); }
      }
      // walk
      if (n.path.length) {
        const q = n.path[0];
        if (q.tier) { n.t = q.tier; n.x = q.x; n.y = q.y; n.path.shift(); continue; }
        const dx = q.x - n.x, dy = q.y - n.y, d = Math.hypot(dx, dy), v = (n.goal === 'home' ? 150 : 115) * dt;
        if (d <= v) { n.x = q.x; n.y = q.y; n.path.shift(); if (!n.path.length) { n.act = n.seat ? 'sit' : 'idle'; if (n.seat) { const [j] = n.seat.split(':'); n.ang = Math.atan2(tables[+j].y - n.y, tables[+j].x - n.x); } } }
        else { n.x += dx / d * v; n.y += dy / d * v; n.ang = Math.atan2(dy, dx); n.act = 'walk'; n.walk = (n.walk || 0) + dt * 9; }
      }
    }
    for (const c of st.cos) {
      if (c.path.length) { const q = c.path[0]; if (q.tier) { c.t = q.tier; c.x = q.x; c.y = q.y; c.path.shift(); continue; } const dx = q.x - c.x, dy = q.y - c.y, d = Math.hypot(dx, dy), v = (c.chase ? 150 : 85) * dt; if (d <= v) { c.x = q.x; c.y = q.y; c.path.shift(); } else { c.x += dx / d * v; c.y += dy / d * v; c.ang = Math.atan2(dy, dx); c.walk = (c.walk || 0) + dt * 8; } }
      else if (!c.chase && (c.wait -= dm) <= 0) { c.wait = 30 + Math.random() * 60; const tt = c.roam ? (ph.id === 'count' ? st.me.t : 1 + Math.floor(Math.random() * 5)) : 1; this.route(c, tt, c.roam ? 200 + Math.random() * 1000 : 150 + Math.random() * 1050, c.roam ? (Math.random() < 0.5 ? 175 : 585) : 200 + Math.random() * 380); }
    }
  }
  route(n, tt, x, y) {
    const out = [];
    if (n.t !== tt) { out.push(...PodMap.path(n.t, n.x, n.y, 1290, 382)); out.push({ tier: tt, x: 1290, y: 382 }); out.push(...PodMap.path(tt, 1290, 382, x, y)); }
    else out.push(...PodMap.path(n.t, n.x, n.y, x, y));
    n.path = out;
  }

  /* ---------- what is in reach ---------- */
  findAct() {
    const st = this.st, me = st.me, ph = this.phase(), ck = podClock(st), T = PodMap.tiers[me.t];
    let best = null, bd = 44; const cand = (d, a) => { if (d < bd) { bd = d; best = a; } };
    for (const n of st.people) if (n.t === me.t) { const d = Math.hypot(n.x - me.x, n.y - me.y); if (d < 40) cand(d - 4, { label: (n.met ? 'Talk to ' : 'Meet ') + n.name, fn: () => this.talk(n), who: n }); }
    for (const c of st.cos) if (c.t === me.t) { const d = Math.hypot(c.x - me.x, c.y - me.y); if (d < 36) cand(d, { label: 'Talk to ' + c.name, fn: () => this.coTalk(c) }); }
    const mc = this.myCell(); if (me.t === mc.t) { const d = Math.hypot(mc.spot.x - me.x, mc.spot.y - me.y); if (d < 48) cand(d - 6, { label: 'Your bunk', fn: () => this.bunk() }); }
    if (st.mop) for (const s of st.mop.spots) if (!s.done && s.t === me.t) { const d = Math.hypot(s.x - me.x, s.y - me.y); if (d < 34) cand(d - 10, { label: 'Mop the spill', hold: 0.8, fn: () => this.mopped(s) }); }
    for (const o of T.objs) {
      const d = Math.hypot(o.x - me.x, o.y - me.y) - (o.type === 'table' ? 0 : 18); if (d > 40) continue;
      if (o.type === 'up') cand(d, { label: 'Stairs up to tier ' + (me.t + 1), fn: () => this.stairs(1) });
      if (o.type === 'down') cand(d, { label: 'Stairs down to tier ' + (me.t - 1), fn: () => this.stairs(-1) });
      if (o.type === 'window') cand(d, ph.id === 'open' ? { label: 'Commissary window', fn: () => this.shop() } : { label: 'Commissary (closed)', fn: () => Fun.pop('The shutter is down.') });
      if (o.type === 'phone') cand(d, { label: st.day['ph' + ck.day] ? 'Phone (already called today)' : 'Call home', fn: () => this.phone() });
      if (o.type === 'tap') cand(d, { label: 'Fill a cup with hot water', fn: () => { if (podN(st.inv, 'hotwater') >= 2) return Fun.pop('Both hands are full of hot cups.'); podAdd(st.inv, 'hotwater', 1); Snd.sfx('splash'); this.float('+ hot water', me.x, me.y - 30); } });
      if (o.type === 'chow') { const key = 'meal' + ck.day + ph.meal; cand(d, ph.meal ? (st.day[key] ? { label: 'You already ate', fn: () => Fun.pop('One tray each.') } : { label: 'Take a tray (' + ph.meal + ')', fn: () => { st.day[key] = 1; st.hunger = clamp(st.hunger + 32, 0, 100); Snd.sfx('pan'); this.float('Beans, cornbread, something brown. +hunger', me.x, me.y - 30); } }) : { label: 'Chow cart (empty)', fn: () => Fun.pop('Chow at 06:30, 12:00 and 17:30.') }); }
      if (o.type === 'desk') cand(d, { label: 'Ask the desk CO for work', fn: () => this.work() });
      if (o.type === 'tv') cand(d, { label: 'Watch the TV', fn: () => { st.mood = clamp(st.mood + 3, 0, 100); Game.note(rngPickTV(), 4); } });
      if (o.type === 'port') cand(d, st.released ? { label: 'Walk out', fn: () => this.walkOut() } : { label: 'Sally port (locked)', fn: () => Fun.pop('Not yet. ' + Math.ceil((st.sentence - st.t) / 60) + ' hours to go.') });
      if (o.type === 'vent') cand(d, podN(st.inv, 'spoon') ? (ph.id === 'open' ? { label: 'Work the vent loose (escape)', hold: 2.4, fn: () => this.vent() } : { label: 'The vent (not during count)', fn: () => Fun.pop('Wait for the doors to open.') }) : { label: 'A loose vent', fn: () => Game.note('The grille wobbles. You would need something flat and hard to work the screws. Quill on tier 2 might know.', 4) });
      if (o.type === 'table') { const sitter = st.people.find(n => n.seat && n.seat.split(':')[0] == o.j && n.act === 'sit'); cand(d + 6, sitter ? { label: 'Play War with ' + sitter.name, fn: () => this.warAsk(sitter) } : { label: 'Empty table', fn: () => Fun.pop('Nobody sitting here. Come back at chow.') }); }
    }
    return best;
  }

  /* ---------- actions ---------- */
  stairs(d) { const me = this.st.me; me.t += d; me.x = 1290; me.y = d > 0 ? 350 : 414; this.view = me.t; this.fade = 1; Snd.sfx('step'); Fun.pop('Tier ' + me.t); }
  meet(n) {
    const st = this.st; if (n.met) return; n.met = true; st.stats.met++; st.respect += 1; n.resp += 2;
    if (st.stats.met >= 12) Fun.feat('pod_meet');
    if (n.role === 'deacon') { podAdd(st.inv, 'stamps', 2); this.float('+2 stamps', n.x, n.y - 30, n.t); }
  }
  introLine(n) {
    const me = this.st.me.name;
    return { cellie: 'So you are the new one. Bottom bunk is yours. I am ' + n.name + '. Commissary window is on tier 1, phone is free once a day, and nobody touches nobody\'s stuff.',
      pike: 'Thirty winters in and out of places like this. You want to eat like a person in here? Bring me two honey buns, and I will show you a trick with a wire.',
      quill: 'I run the store on tier 2. Straight trades, fair-ish. I can also get you things that are not on the commissary list.',
      lou: 'Table one is mine. You want to play War with me, come back when people on this pod know your name.',
      nails: 'New faces pay rent. One soup. Every day.',
      deacon: 'Peace be with you, ' + me + '. Need work? The desk CO pays to mop the tiers. Here, stamps. Write your people.' }[n.role] || ('Name is ' + n.name + '. ' + (POD_LINES[n.type] || POD_LINES.any)[0]);
  }
  talk(n) {
    const st = this.st, ck = podClock(st), first = !n.met, line = first ? this.introLine(n) : this.chatLine(n); this.meet(n);
    n.ang = Math.atan2(st.me.y - n.y, st.me.x - n.x);
    if (n.role === 'nails' && !st.day['rent' + ck.day]) return Game.push(podMenu(n.name, [
      { label: 'Pay him a soup', sub: podN(st.inv, 'ramen') ? 'Keeps the peace. For today.' : 'You do not have one.', dis: podN(st.inv, 'ramen') ? false : 'No soup to give.', act: () => { Game.pop(); podAdd(st.inv, 'ramen', -1); podAdd(n.inv, 'ramen', 1); st.day['rent' + ck.day] = 1; n.resp += 3; Game.note('"Smart." He pockets it without looking.', 3); } },
      { label: 'Tell him no', sub: 'People will hear about it either way.', act: () => { Game.pop(); st.day['rent' + ck.day] = 1; st.respect += 5; st.mood = Math.max(0, st.mood - 8); n.resp -= 5; Snd.sfx('thud'); this.float('He shoulders past you. Respect +5', st.me.x, st.me.y - 30); } }
    ], { text: line }));
    const rows = () => {
      const r = [], cd = st.chat[n.id] === ck.day;
      r.push({ label: 'Chat', sub: cd ? 'You already talked today.' : 'Pass the time. They will remember you.', act: m => { if (!cd) { st.chat[n.id] = ck.day; n.resp += 2; st.respect += 1; st.mood = clamp(st.mood + 4, 0, 100); } m.text = this.chatLine(n); Game.note(n.name + ': ' + m.text, 5); Game.pop(); } });
      r.push({ label: 'Trade', sub: 'See what ' + n.name.split(' ')[0] + ' has.', act: () => { Game.pop(); this.trade(n); } });
      if (n.act === 'sit' || n.type === 'gambler' || n.role === 'lou') r.push({ label: 'Play War', sub: 'Bet soups at the table.', act: () => { Game.pop(); this.warAsk(n); } });
      r.push({ label: 'Give something', sub: 'Gifts build respect.', dis: Object.keys(st.inv).some(k => PODI[k].v > 0) ? false : 'Your pockets are empty.', act: () => { Game.pop(); this.gift(n); } });
      if (n.role === 'pike') {
        r.push({ label: st.flags.pike ? 'Ask Pike for another stinger' : 'Give Pike two honey buns', sub: st.flags.pike ? 'Costs a honey bun cake now.' : 'He promised you a trick with a wire.', dis: (st.flags.pike ? podN(st.inv, 'cake') : podN(st.inv, 'honeybun') >= 2) ? false : (st.flags.pike ? 'You need a honey bun cake.' : 'You need two honey buns.'), act: () => { Game.pop(); if (st.flags.pike) podAdd(st.inv, 'cake', -1); else podAdd(st.inv, 'honeybun', -2); st.flags.pike = 1; podAdd(st.inv, 'stinger', 1); n.resp += 6; Snd.sfx('unlock'); Game.note('Pike strips two wires out of a radio cord and twists them on a pair of nail clippers. "A stinger. Drop it in the cup, never touch the water. Hide it at count."', 8); } });
        r.push({ label: 'Ask about recipes', sub: 'Spread, burrito, cake, coffee.', act: () => { Game.pop(); Game.note('"Spread: two soups, chips, summer sausage, hot water, a towel. Burrito: tortilla, soup, cheese. Cake: two honey buns, peanut butter, a candy bar, no heat. Cook in your cell. Spread sells for a dozen soups."', 9); } });
        r.push({ label: 'Ask about getting out early', act: () => { Game.pop(); Game.note('"Tier five, by the closet. The vent screws are soft. Quill sells spoon handles, if you can pay. You will come out in the admin block. Get your things from evidence and run."', 8); } });
      }
      if (n.role === 'deacon') r.push({ label: 'Ask about work', act: () => { Game.pop(); this.work(); } });
      if (n.role === 'cellie') r.push({ label: 'Ask for advice', act: () => { Game.pop(); Game.note(n.name + ': "' + ['Call home first thing. Money on your books is everything.', 'Hot water is free on tier 1. Fill a cup, bring it back, cook.', 'Lou plays big. Do not sit at his table broke.', 'Mop for the CO. Three dollars is three dollars.', 'Trade spreads to Quill. He pays in soup and soup is money.'][(st.flags.adv = num(st.flags.adv) + 1) % 5] + '"', 6); } });
      return r;
    };
    Game.push(podMenu(n.name + (n.role ? '' : '  (' + n.type + ')'), rows, { text: line, right: () => 'Respect ' + Math.round(n.resp) }));
    Snd.sfx('page');
  }
  chatLine(n) { const pool = (POD_LINES[n.type] || []).concat(POD_LINES.any); n.said = (n.said + 1 + Math.floor(Math.random() * 3)) % pool.length; return pool[n.said]; }
  coTalk(c) { Game.note(c.name + ': "' + ['Keep it moving.', 'Count is count. Be in your cell.', 'You want work, ask the desk.', 'I do not see anything. I never see anything.'][Math.floor(Math.random() * 4)] + '"', 3.5); }
  gift(n) {
    const st = this.st, rows = () => Object.keys(st.inv).filter(k => PODI[k].v > 0).map(k => ({ label: PODI[k].n, right: 'x' + st.inv[k], sub: 'Worth ' + PODI[k].v + ' soups.', act: () => { podAdd(st.inv, k, -1); podAdd(n.inv, k, 1); const v = PODI[k].v; n.resp += v * 2; st.respect += Math.max(1, Math.round(v / 2)); st.mood = clamp(st.mood + 3, 0, 100); Snd.sfx('pickup'); Fun.pop(n.name.split(' ')[0] + ' takes the ' + PODI[k].n.toLowerCase() + '. Respect +' + Math.max(1, Math.round(v / 2))); Fun.bump && Fun.bump('help'); } }));
    Game.push(podMenu('Give to ' + n.name, rows, { right: () => 'Respect ' + Math.round(n.resp) }));
  }
  trade(n) {
    const st = this.st, rows = () => {
      const r = [{ head: 'THEY HAVE ' + podList(n.inv).toUpperCase().slice(0, 60) }];
      for (const d of podDeals(st, n)) {
        const can = podN(d.buy ? st.inv : st.inv, d.buy ? d.want : d.want) >= d.wn, has = podN(n.inv, d.give) >= d.gn || d.give === 'spoon' || d.buy;
        const label = d.buy ? 'Sell ' + PODI[d.want].n + '  for  ' + d.gn + ' ' + PODI[d.give].n : 'Get ' + d.gn + ' ' + PODI[d.give].n + '  for  ' + d.wn + ' ' + PODI[d.want].n;
        r.push({ label, sub: d.contra ? 'Contraband. Hide it from shakedowns.' : d.buy ? 'They pay in soup.' : 'You have ' + podN(st.inv, d.want) + ' ' + PODI[d.want].n.toLowerCase() + '.', dis: !can ? 'You do not have ' + d.wn + ' ' + PODI[d.want].n.toLowerCase() + '.' : !has ? 'They are out of it.' : d.done ? 'Done for today.' : false,
          act: () => { podAdd(st.inv, d.want, -d.wn); podAdd(n.inv, d.want, d.wn); if (!d.buy && d.give !== 'spoon') podAdd(n.inv, d.give, -d.gn); podAdd(st.inv, d.give, d.gn); if (d.contra || d.buy) d.done = true; st.stats.trades++; n.resp += 1; Snd.sfx('box'); Fun.pop('TRADED: +' + d.gn + ' ' + PODI[d.give].n, true); Fun.bump && Fun.bump('help'); } });
      }
      return r;
    };
    Game.push(podMenu('Trade with ' + n.name, rows, { w: 520, right: () => 'You: ' + podVal(st.inv) + ' soups of goods' }));
  }
  warAsk(n) {
    const st = this.st, ph = this.phase();
    if (ph.id !== 'open') return Fun.pop('Not during count.');
    if (n.role === 'lou' && st.respect < 25) return Game.note('Big Lou: "Come back when people know your name." (Respect ' + st.respect + ' of 25)', 4);
    const min = n.role === 'lou' ? 5 : 1, stakes = n.role === 'lou' ? [5, 8, 12] : [1, 2, 5];
    Game.push(podMenu('War with ' + n.name, stakes.map(s => ({ label: 'Bet ' + s + ' soup' + (s > 1 ? 's' : ''), sub: 'Winner takes ' + s * 2 + '.', dis: podN(st.inv, 'ramen') < s ? 'You need ' + s + ' soups.' : podN(n.inv, 'ramen') < s ? n.name + ' cannot cover it.' : false, act: () => { Game.pop(); this.meet(n); Game.push(warOverlay(this, n, s)); } })), { text: 'War: both flip, high card takes both. A tie is a war: three down, one up, winner takes the lot. First to win seven battles takes the pot. Minimum bet ' + min + '.' }));
  }
  shop() {
    const st = this.st, rows = () => POD_SHOP.map(k => ({ label: PODI[k].n, right: '$' + PODI[k].$, sub: 'In your pockets: ' + podN(st.inv, k), dis: st.books < PODI[k].$ ? 'Not enough on your books. Call home, or mop.' : false, act: () => { st.books -= PODI[k].$; podAdd(st.inv, k, 1); Snd.sfx('can'); } }));
    Game.push(podMenu('Commissary', rows, { right: () => 'Books: $' + st.books, text: st.books ? null : 'Your books are empty. The phone on tier 1 is free once a day: call home. The desk CO pays for mopping.' }));
  }
  phone() {
    const st = this.st, ck = podClock(st); if (this.phase().id !== 'open') return Fun.pop('Phones are off during count.');
    if (st.day['ph' + ck.day]) return Fun.pop('One call a day.');
    st.day['ph' + ck.day] = 1; const run = Game.run, mates = run ? run.surv.filter(s => s.id !== st.me.id && !s.dead) : [], who = mates.length ? mates[Math.floor(Math.random() * mates.length)].name : 'Your sister';
    const amt = 8 + Math.floor(Math.random() * 6); st.books += amt; st.mood = clamp(st.mood + 12, 0, 100); Snd.sfx('chime');
    Game.note(who + ' on the line: "We are all still here. Hold on." ' + who + ' puts $' + amt + ' on your books.', 7); Fun.pop('+$' + amt + ' ON YOUR BOOKS', true);
  }
  work() {
    const st = this.st, ck = podClock(st);
    if (this.phase().id !== 'open') return Fun.pop('No work during count.');
    if (st.mop) return Fun.pop(st.mop.spots.filter(s => !s.done).length + ' spills left. Tiers ' + [...new Set(st.mop.spots.filter(s => !s.done).map(s => s.t))].join(', ') + '.');
    if (st.day['mop' + ck.day]) return Game.note('"Already paid you today. Come back tomorrow."', 3);
    st.day['mop' + ck.day] = 1; const spots = [];
    for (let k = 0; k < 5; k++) { const t = 1 + (k % 5), lanes = t === 1 ? [[300 + Math.random() * 800, 200 + Math.random() * 380]] : [[320 + Math.random() * 780, Math.random() < 0.5 ? 178 : 582]]; spots.push({ t, x: lanes[0][0], y: lanes[0][1], done: false }); }
    st.mop = { spots, until: st.t + 180 }; Snd.sfx('splash');
    Game.note('The CO hands you a mop. "Five spills, one on every tier. Three hours. Three dollars."', 6);
  }
  mopped(s) { const st = this.st; s.done = true; Snd.sfx('splash'); this.float('mopped', s.x, s.y - 20); if (st.mop.spots.every(z => z.done)) { st.books += 4; st.respect += 1; st.stats.mopped++; st.mop = null; Fun.pop('JOB DONE  +$4 ON YOUR BOOKS', true); Snd.sting('good'); } }
  bunk() {
    const st = this.st, ph = this.phase(), rows = [];
    if (ph.locked || ph.id === 'lock') rows.push({ label: 'Sleep', sub: ph.id === 'lock' ? 'Until the doors open at 06:30.' : 'Until count clears.', act: () => { Game.pop(); this.sleeping = true; Game.note('You pull the thin blanket up. The pod breathes around you.', 3); } });
    rows.push({ label: 'Cook something', sub: podN(st.inv, 'stinger') ? 'You have a stinger: no hot water needed, and quicker.' : 'Hot dishes need a cup of hot water from tier 1.', act: () => { Game.pop(); this.cookMenu(); } });
    rows.push({ label: 'Eat', sub: 'Hunger ' + Math.round(st.hunger) + ' / 100', dis: Object.keys(st.inv).some(k => PODI[k].food || PODI[k].mood) ? false : 'Nothing to eat.', act: () => { Game.pop(); this.eatMenu(); } });
    rows.push({ label: 'Put things in your locker', sub: 'Stashed: ' + podList(st.stash), dis: Object.keys(st.inv).length ? false : 'Pockets empty.', act: () => { for (const k in st.inv) podAdd(st.stash, k, st.inv[k]); st.inv = {}; Snd.sfx('box'); Game.pop(); Fun.pop('Stashed.'); } });
    rows.push({ label: 'Take things from your locker', dis: Object.keys(st.stash).length ? false : 'Locker empty.', act: () => { for (const k in st.stash) podAdd(st.inv, k, st.stash[k]); st.stash = {}; Snd.sfx('box'); Game.pop(); Fun.pop('Pockets full.'); } });
    Game.push(podMenu('Cell ' + this.myCell().no, rows, { right: () => hhmm(podClock(st).m) }));
  }
  cookMenu() {
    const st = this.st, sting = podN(st.inv, 'stinger') > 0, rows = POD_RECIPES.map(r => {
      const miss = Object.keys(r.need).filter(k => podN(st.inv, k) < r.need[k]).map(k => r.need[k] + ' ' + PODI[k].n.toLowerCase());
      const heat = !r.hot || sting || podN(st.inv, 'hotwater') > 0;
      return { label: PODI[r.id].n, sub: Object.keys(r.need).map(k => r.need[k] + ' ' + PODI[k].n.toLowerCase()).join(' + ') + (r.hot ? (sting ? ' (stinger)' : ' + hot water') : ''), dis: miss.length ? 'Missing ' + miss.join(', ') + '.' : !heat ? 'You need a cup of hot water (tier 1 tap) or a stinger.' : false,
        act: () => { Game.pop(); for (const k in r.need) podAdd(st.inv, k, -r.need[k]); if (r.hot && !sting) podAdd(st.inv, 'hotwater', -1); this.cook = { r, p: 0, need: r.hot && sting ? 1.4 : 3, stinger: r.hot && sting }; Game.note(r.d + '  (Hold [E].)', 6); } };
    });
    Game.push(podMenu('Cook in your cell', rows, { w: 520, text: sting ? 'The stinger hums in the cup. Quick, hot, very much against the rules.' : 'No stove. A plastic bag, hot water, a towel and patience.' }));
  }
  cooked() {
    const st = this.st, r = this.cook.r; this.cook = null; podAdd(st.inv, r.id, 1); st.stats.cooked++; st.mood = clamp(st.mood + 4, 0, 100);
    Snd.sting('good'); Fun.pop('COOKED: ' + PODI[r.id].n.toUpperCase(), true); if (r.id === 'spread') Fun.feat('pod_spread');
    const c = st.people.find(n => n.role === 'cellie'); if (c && c.t === st.me.t && Math.hypot(c.x - st.me.x, c.y - st.me.y) < 120) Game.note(c.name + ': "That smells like a holiday."', 3);
  }
  eatMenu() {
    const st = this.st, rows = () => Object.keys(st.inv).filter(k => PODI[k].food || PODI[k].mood).map(k => ({ label: PODI[k].n, right: 'x' + st.inv[k], sub: (PODI[k].food ? '+' + PODI[k].food + ' hunger ' : '') + (PODI[k].mood ? '+' + PODI[k].mood + ' mood' : ''), act: () => { podAdd(st.inv, k, -1); st.hunger = clamp(st.hunger + num(PODI[k].food), 0, 100); st.mood = clamp(st.mood + num(PODI[k].mood), 0, 100); Snd.sfx('sip'); } }));
    Game.push(podMenu('Eat', rows, { right: () => 'Hunger ' + Math.round(st.hunger) }));
  }
  pockets() {
    const st = this.st, rows = () => {
      const r = [{ head: 'POCKETS  (worth ' + podVal(st.inv) + ' soups)' }];
      for (const k in st.inv) r.push({ label: PODI[k].n, right: 'x' + st.inv[k], sub: PODI[k].d || (PODI[k].dish ? 'Cooked. Eat it, or sell it.' : ''), act: () => {} });
      if (!Object.keys(st.inv).length) r.push({ label: 'Nothing. County issue: a blanket and a cup.', act: () => {} });
      r.push({ head: 'LOCKER' }, { label: podList(st.stash), act: () => {} });
      r.push({ head: 'PEOPLE YOU HAVE MET  (' + st.stats.met + ' of 99)' });
      const met = st.people.filter(n => n.met); if (!met.length) r.push({ label: 'Nobody yet. Start with your cellie.', act: () => {} });
      for (const n of met) r.push({ label: n.name, sub: (n.role ? { cellie: 'Your cellie', pike: 'Old-timer, knows the tricks', quill: 'Runs the store', lou: 'Shot-caller, table one', nails: 'Collects rent', deacon: 'Finds work, shares stamps' }[n.role] : n.type) + ', cell ' + this.cellOf(n).no, right: 'R ' + Math.round(n.resp), act: () => {} });
      return r;
    };
    Game.push(podMenu('Pockets and people', rows, { w: 500, vis: 11, inv: true, right: () => 'Books $' + st.books + '   Respect ' + st.respect }));
  }
  pauseMenu() {
    const st = this.st;
    Game.push(podMenu('Paused', [
      { label: 'Back to it', act: () => Game.pop() },
      { label: 'Pockets and people', act: () => { Game.pop(); this.pockets(); } },
      { label: 'Clock speed: x' + (this.ff || 1), sub: 'Also the T key. Cycles x1, x2, x4, x8.', act: () => { const L = [1, 2, 4, 8]; this.ff = L[(L.indexOf(this.ff || 1) + 1) % L.length]; Game.pop(); } },
      { label: 'Do the rest of your time', sub: 'Skip to release day. Your stash comes with you.', act: () => { Game.pop(); st.t = Math.max(st.t, st.sentence); this.walkOut(); } },
      { label: 'Quit to the title', sub: 'The run is not saved from in here.', act: () => { Game.pop(); Game.go('Title', {}, 'flicker'); } }
    ], { text: 'County Pod C. ' + Math.max(0, Math.ceil((st.sentence - st.t) / 60)) + ' hours left on your sentence.' }));
  }

  /* ---------- out ---------- */
  vent() {
    const st = this.st, run = Game.run; if (!run) return;
    podAdd(st.inv, 'spoon', -1); Snd.sfx('creak'); Game.note('The last screw gives. Cold air, a duct, and somewhere below, the admin block.', 4);
    const p = this.p, s = run.surv.find(z => z.id === st.me.id) || run.surv[0], ids = [s.id];
    lockupBreakout(run, ids, Object.assign({}, st.loot), (esc, res) => {
      if (esc) { Fun.feat('pod_vent'); st.escaped = true; st.loot = Object.assign({}, res && res.loot ? res.loot : st.loot); this.p = p; podFinish(st, p, true); return; }
      st.sentence += 24 * 60; for (const k of ['stinger', 'spoon']) { delete st.inv[k]; delete st.stash[k]; } st.respect += 4; const c = PodMap.tiers[st.cell.t].cells[st.cell.c];
      st.me.t = c.t; st.me.x = c.spot.x; st.me.y = c.spot.y;
      Game.go('Pod', Object.assign({}, p, { resume: st, resumeMsg: 'Caught in the admin block. Back to the pod, and 24 hours on your sentence.' }), 'iris');
    });
  }
  walkOut() { const st = this.st; if (this.out) return; this.out = true; Game.push(releaseOverlay(st, () => podFinish(st, this.p, false))); }

  /* ---------- drawing ---------- */
  render(ctx) {
    if (this.artRender) return this.artRender(ctx);
    const st = this.st, me = st.me, t = me.t, T = PodMap.tiers[t], ph = this.phase(), ck = podClock(st), night = ph.id === 'lock', look = typeof Look !== 'undefined' && Look.on(), tm = this.blink;
    const Z = 1.25, vw = W / Z, vh = H / Z, cx = clamp(me.x - vw / 2, Math.min(0, POD.MW - vw), Math.max(0, POD.MW - vw)), cy = clamp(me.y - vh / 2 - 10, -50, POD.MH - vh + 40);
    ctx.fillStyle = '#0d0e10'; ctx.fillRect(0, 0, W, H);
    ctx.save(); ctx.scale(Z, Z); ctx.translate(-cx, -cy);
    // floor: sealed concrete tiles, warmer in the dayroom
    const base = t === 1 ? [138, 134, 126] : [118, 122, 126];
    for (let y = 0; y < POD.MH; y += 40) for (let x = 0; x < POD.MW; x += 40) { const k = ((x / 40 + y / 40) % 2 ? 4 : -3) + ((x * 7 + y * 13) % 11) * 0.4; ctx.fillStyle = 'rgb(' + (base[0] + k | 0) + ',' + (base[1] + k | 0) + ',' + (base[2] + k | 0) + ')'; ctx.fillRect(x, y, 40, 40); }
    ctx.fillStyle = 'rgba(0,0,0,0.07)'; for (let x = 0; x <= POD.MW; x += 40) ctx.fillRect(x, 0, 1, POD.MH); for (let y = 0; y <= POD.MH; y += 40) ctx.fillRect(0, y, POD.MW, 1);
    if (t === 1) { ctx.fillStyle = 'rgba(227,154,69,0.25)'; ctx.fillRect(300, 300, 4, 180); ctx.fillRect(1134, 300, 4, 180); ctx.fillStyle = 'rgba(255,255,255,0.12)'; ctx.fillRect(330, 268, 776, 3); ctx.fillRect(330, 512, 776, 3); }
    if (t > 1 && t < 6) { // the drop to the dayroom, with the tables far below
      const g = ctx.createLinearGradient(0, 232, 0, 528); g.addColorStop(0, '#1b1c1f'); g.addColorStop(0.5, '#26282b'); g.addColorStop(1, '#1b1c1f'); ctx.fillStyle = g; ctx.fillRect(300, 232, 838, 296);
      const sc2 = 1 - (t - 1) * 0.06; ctx.save(); ctx.translate(719, 380); ctx.scale(sc2, sc2); ctx.translate(-719, -380);
      ctx.fillStyle = 'rgba(150,146,138,0.32)'; ctx.fillRect(330, 268, 776, 244);
      ctx.fillStyle = 'rgba(70,70,74,0.9)'; for (const [x, y] of [[470, 320], [670, 320], [870, 320], [470, 450], [670, 450], [870, 450]]) { ctx.fillRect(x - 40, y - 25, 80, 50); }
      for (const n of st.people) if (n.t === 1) { ctx.fillStyle = 'rgba(190,110,50,0.75)'; ctx.fillRect(n.x - 4, n.y - 4, 8, 8); }
      ctx.restore(); ctx.fillStyle = 'rgba(8,9,12,' + (0.12 * t) + ')'; ctx.fillRect(300, 232, 838, 296);
      // railing
      ctx.fillStyle = '#6d7278'; ctx.fillRect(296, 228, 846, 4); ctx.fillRect(296, 528, 846, 4); ctx.fillRect(296, 228, 4, 304); ctx.fillRect(1138, 228, 4, 304);
      ctx.fillStyle = '#9aa0a6'; for (let x = 300; x <= 1138; x += 38) { ctx.fillRect(x, 226, 3, 8); ctx.fillRect(x, 526, 3, 8); }
      ctx.fillStyle = 'rgba(255,255,255,0.18)'; ctx.fillRect(296, 228, 846, 1); ctx.fillRect(296, 528, 846, 1);
      txt(ctx, 'DAYROOM  ·  ' + (t - 1) + ' FLOOR' + (t > 2 ? 'S' : '') + ' DOWN', 719, 254, 8.5, 'rgba(200,200,200,0.45)', 'center', { outline: false });
    }
    if (this.drawArea) this.drawArea(ctx, t, ph);
    // wall shadows, then cell interiors
    ctx.fillStyle = 'rgba(0,0,0,0.26)'; for (const q of T.solid) if (q.x >= 0 && q.y >= 0 && q.x < POD.MW && q.y < POD.MH) ctx.fillRect(q.x + 5, q.y + 7, q.w, q.h);
    for (const c of T.cells) {
      const mine = t === st.cell.t && c.i === st.cell.c, top = c.top, y0 = c.y0, h = c.y1 - c.y0, x0 = c.x0, wd = c.x1 - c.x0;
      ctx.fillStyle = mine ? '#7d7f82' : '#6e7073'; ctx.fillRect(x0, y0, wd, h);
      ctx.fillStyle = 'rgba(0,0,0,0.18)'; ctx.fillRect(x0, top ? y0 : y0 + h - 10, wd, 10);
      // two bunks: steel frame, mattress, blanket, pillow
      for (let b = 0; b < 2; b++) { const by = top ? 8 + b * 52 : 666 + b * 52, bx = x0 + 6;
        ctx.fillStyle = '#9ba1a7'; ctx.fillRect(bx - 2, by - 2, 40, 44); ctx.fillStyle = '#4f5b69'; ctx.fillRect(bx, by, 36, 40);
        ctx.fillStyle = mine && b === 1 ? '#8a6a4a' : '#6f8197'; ctx.fillRect(bx, by + 14, 36, 26); ctx.fillStyle = 'rgba(255,255,255,0.12)'; ctx.fillRect(bx, by + 14, 36, 2);
        ctx.fillStyle = '#dcd8cf'; ctx.fillRect(bx + 4, by + 2, 28, 10); }
      // steel toilet and sink, a shelf
      const ty = top ? 6 : 738; ctx.fillStyle = '#b9bfc5'; ctx.fillRect(x1s(c) - 28, ty, 22, 16); ctx.fillStyle = '#7e858c'; ctx.fillRect(x1s(c) - 24, ty + 3, 14, 10);
      ctx.fillStyle = '#a7adb3'; ctx.fillRect(x1s(c) - 52, ty, 18, 14); ctx.fillStyle = '#6e757c'; ctx.fillRect(x1s(c) - 48, ty + 3, 10, 8);
      ctx.fillStyle = '#5a4a3a'; ctx.fillRect(x1s(c) - 12, top ? 40 : 690, 8, 30);
      txt(ctx, c.no, c.x1 - 8, top ? 110 : 656, 8.5, mine ? Look_E() : 'rgba(230,230,230,0.55)', 'right', { outline: false });
    }
    // walls with a lit top edge
    for (const q of T.solid) { if (q.x < 0 || q.y < 0 || q.x >= POD.MW || q.y >= POD.MH) continue; ctx.fillStyle = '#2a2c30'; ctx.fillRect(q.x, q.y, q.w, q.h); ctx.fillStyle = '#4a4e55'; ctx.fillRect(q.x, q.y, q.w, 2); ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.fillRect(q.x, q.y + q.h - 2, q.w, 2); }
    ctx.fillStyle = '#2a2c30'; ctx.fillRect(0, 0, POD.MW, 4); ctx.fillRect(0, POD.MH - 4, POD.MW, 4); ctx.fillRect(0, 0, 4, POD.MH); ctx.fillRect(POD.MW - 4, 0, 4, POD.MH);
    for (const c of T.cells) if (t === st.cell.t && c.i === st.cell.c) { ctx.strokeStyle = Look_E(); ctx.lineWidth = 2; ctx.strokeRect(c.x0 + 1, c.y0 + 1, c.x1 - c.x0 - 2, c.y1 - c.y0 - 2); }
    // doors: bars, rolled shut or open
    const shut = ph.locked; for (const d of T.doors) { const own = st.released && t === st.cell.t && d === this.myCell().door, closed = shut && !own;
      ctx.fillStyle = closed ? 'rgba(20,22,26,0.35)' : 'rgba(0,0,0,0)'; ctx.fillRect(d.x, d.y, d.w, d.h);
      ctx.fillStyle = closed ? '#c9ced4' : '#6f757b'; for (let x = d.x + 3; x < d.x + d.w; x += 7) ctx.fillRect(x, d.y - (closed ? 1 : 3), 2, d.h + (closed ? 2 : 0));
      if (!closed) { ctx.fillStyle = '#3a3e44'; ctx.fillRect(d.x + d.w, d.y - 1, 7, d.h + 2); } else { ctx.fillStyle = '#e8ecf0'; ctx.fillRect(d.x, d.y + d.h / 2 - 1, d.w, 2); } }
    for (const o of T.objs) this.drawObj(ctx, o, st, ph);
    if (st.mop) for (const s2 of st.mop.spots) if (!s2.done && s2.t === t) { ctx.fillStyle = 'rgba(170,200,220,0.5)'; ctx.beginPath(); ctx.ellipse(s2.x, s2.y, 18, 11, 0.3, 0, TAU); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,' + (0.5 + 0.3 * Math.sin(tm * 5)) + ')'; ctx.fillRect(s2.x - 6, s2.y - 3, 5, 2); }
    // people
    const ppl = st.people.filter(n => n.t === t).sort((a, b) => a.y - b.y);
    for (const n of ppl) this.drawPerson(ctx, n.x, n.y, n.ang, { skin: n.skin, hair: n.hair, act: n.act, walk: n.walk, met: n.met, role: n.role, mate: n.mate ? n.hue : null, focus: this.act && this.act.who === n });
    for (const c of st.cos) if (c.t === t) this.drawPerson(ctx, c.x, c.y, c.ang || 0, { co: true, walk: c.walk, act: 'walk' });
    this.drawPerson(ctx, me.x, me.y, me.ang, { me: true, hue: me.hue, walk: me.walk, act: this.sleeping ? 'sleep' : 'idle', skin: 50, hair: 18 });
    // overhead light: fluorescent pools along the walkways, the dayroom lit flat and bright
    const lamps = []; if (t >= 6) { for (let x = 200; x < 1300; x += 260) lamps.push([x, 200], [x, 560]); } else for (let x = 360; x < 1140; x += 170) { lamps.push([x, 176], [x, 584]); } if (t === 1) for (const x of [470, 670, 870]) lamps.push([x, 385]); lamps.push([120, 280], [120, 500], [1290, 382]);
    ctx.save(); ctx.globalCompositeOperation = 'screen';
    lamps.forEach(([x, y], i) => { const on = !night || i % 3 === 0, a = night ? 0.16 : 0.2, r = night ? 110 : 150; if (!on) return; const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, 'rgba(255,240,214,' + a + ')'); g.addColorStop(1, 'rgba(255,240,214,0)'); ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2); });
    ctx.restore();
    lamps.forEach(([x, y], i) => { if (y === 385) return; ctx.fillStyle = night && i % 3 ? '#555a60' : '#f4f1ea'; ctx.fillRect(x - 14, y - 2, 28, 4); });
    if (night) {
      ctx.fillStyle = 'rgba(8,14,34,0.55)'; ctx.fillRect(0, 0, POD.MW, POD.MH);
      ctx.save(); ctx.globalCompositeOperation = 'screen';
      lamps.forEach(([x, y], i) => { if (i % 3) return; const g = ctx.createRadialGradient(x, y, 0, x, y, 90); g.addColorStop(0, 'rgba(255,236,200,0.28)'); g.addColorStop(1, 'rgba(255,236,200,0)'); ctx.fillStyle = g; ctx.fillRect(x - 90, y - 90, 180, 180); });
      if (t === 1) { const g = ctx.createRadialGradient(14, 340, 0, 14, 340, 70); g.addColorStop(0, 'rgba(255,70,50,0.5)'); g.addColorStop(1, 'rgba(255,70,50,0)'); ctx.fillStyle = g; ctx.fillRect(0, 270, 90, 140); }
      ctx.restore();
    }
    // names, floaters
    for (const n of ppl) if (n.met && Math.hypot(n.x - me.x, n.y - me.y) < 180) txt(ctx, n.name.replace(/ ".*"/, ''), n.x, n.y - 20, 8, 'rgba(240,240,240,0.85)', 'center', { normal: true });
    txt(ctx, me.name, me.x, me.y - 22, 9, G.white, 'center');
    if (this.sleeping) txt(ctx, 'z z z', me.x + 14, me.y - 18 - 4 * Math.sin(tm * 3), 11, G.white, 'left');
    for (const f of this.fl) if (f.t === t) { ctx.globalAlpha = clamp(1.6 - f.a, 0, 1); txt(ctx, f.text, f.x, f.y - f.a * 22, 10, G.white, 'center'); ctx.globalAlpha = 1; }
    ctx.restore();
    // vignette, then the fade between tiers
    const vg = ctx.createRadialGradient(W / 2, H / 2, H * 0.35, W / 2, H / 2, H * 0.9); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,' + (night ? 0.6 : 0.4) + ')'); ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
    if (this.fade > 0) { ctx.fillStyle = grey(0, this.fade); ctx.fillRect(0, 0, W, H); }
    void look; this.hud(ctx, st, ph, ck);
  }
  drawObj(ctx, o, st, ph) {
    const ty = o.type, E = Look_E();
    if (ty === 'table') {
      ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(o.x - 36, o.y - 19, 80, 50);
      ctx.fillStyle = '#9ea3a8'; for (const [sx, sy] of o.seats) { ctx.fillRect(sx - 8, sy - 8, 16, 16); ctx.fillStyle = 'rgba(0,0,0,0.2)'; ctx.fillRect(sx - 8, sy + 5, 16, 3); ctx.fillStyle = '#9ea3a8'; }
      ctx.fillStyle = '#c4c8cc'; ctx.fillRect(o.x - 40, o.y - 25, 80, 50); ctx.fillStyle = '#d8dbde'; ctx.fillRect(o.x - 40, o.y - 25, 80, 3); ctx.strokeStyle = '#5b6066'; ctx.lineWidth = 2; ctx.strokeRect(o.x - 40, o.y - 25, 80, 50);
      if (o.j === 0) txt(ctx, 'TABLE ONE', o.x, o.y + 18, 7.5, '#3a3d42', 'center', { outline: false });
      const sitters = st.people.filter(n => n.seat && n.seat.split(':')[0] == o.j && n.act === 'sit').length;
      if (sitters >= 2) { const k = Math.sin(this.blink * 2 + o.j); ctx.fillStyle = '#f3f1ec'; ctx.fillRect(o.x - 14, o.y - 9, 11, 15); ctx.fillRect(o.x + 3, o.y - 9 + k, 11, 15); ctx.fillStyle = '#a8423c'; ctx.fillRect(o.x - 10, o.y - 4, 3, 3); ctx.fillStyle = '#5d6269'; ctx.fillRect(o.x - 30, o.y - 6, 9, 12); ctx.fillStyle = '#7a8088'; ctx.fillRect(o.x + 22, o.y - 6, 9, 12); }
    }
    else if (ty === 'desk') { ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.fillRect(95, 306, 100, 50); ctx.fillStyle = '#3c4048'; ctx.fillRect(90, 300, 100, 50); ctx.fillStyle = '#545a63'; ctx.fillRect(90, 300, 100, 3); ctx.fillStyle = '#9fd0ff'; ctx.fillRect(100, 306, 30, 18); ctx.fillStyle = '#e8e4da'; ctx.fillRect(140, 312, 18, 24); txt(ctx, 'CO DESK', 140, 345, 7.5, '#c8ccd2', 'center', { outline: false }); }
    else if (ty === 'chow') { ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.fillRect(1045, 366, 70, 40); ctx.fillStyle = '#b8bec4'; ctx.fillRect(1040, 360, 70, 40); ctx.fillStyle = '#d6dadf'; ctx.fillRect(1040, 360, 70, 3); if (ph.meal) { for (let k = 0; k < 4; k++) { ctx.fillStyle = '#e9e6df'; ctx.fillRect(1046 + k * 15, 366, 12, 28); ctx.fillStyle = '#8a6a3e'; ctx.fillRect(1048 + k * 15, 370, 8, 6); } } txt(ctx, 'CHOW', 1075, 416, 7.5, '#2a2d31', 'center', { outline: false }); }
    else if (ty === 'window') { const open = ph.id === 'open'; ctx.fillStyle = '#2a2c30'; ctx.fillRect(76, 0, 128, 14); ctx.fillStyle = open ? '#f3ead8' : '#555a60'; ctx.fillRect(82, 2, 116, 8); if (open) { ctx.fillStyle = 'rgba(255,220,160,0.22)'; ctx.fillRect(82, 10, 116, 26); } txt(ctx, 'COMMISSARY', 140, 30, 8.5, open ? E : '#b0b4ba', 'center'); }
    else if (ty === 'phone') { for (let k = 0; k < 3; k++) { ctx.fillStyle = '#23262b'; ctx.fillRect(90 + k * 30, 744, 18, 16); ctx.fillStyle = '#9aa0a6'; ctx.fillRect(93 + k * 30, 747, 12, 4); ctx.fillStyle = '#111'; ctx.fillRect(96 + k * 30, 752, 6, 6); } txt(ctx, 'PHONES', 130, 738, 8, '#e0e0e0', 'center'); }
    else if (ty === 'tap') { ctx.fillStyle = '#b9bfc5'; ctx.fillRect(1234, 0, 32, 14); ctx.fillStyle = '#a8423c'; ctx.fillRect(1246, 4, 8, 6); if (Math.sin(this.blink * 2) > 0) { ctx.fillStyle = 'rgba(255,255,255,0.4)'; ctx.fillRect(1249, 16 + (this.blink * 30) % 10, 2, 3); } txt(ctx, 'HOT WATER', 1250, 30, 8, '#e0e0e0', 'center'); }
    else if (ty === 'tv') { ctx.fillStyle = '#16181b'; ctx.fillRect(1378, 566, 20, 68); const k = 0.5 + 0.5 * Math.sin(this.blink * 3); ctx.fillStyle = 'rgba(150,190,255,' + (0.55 + 0.3 * k) + ')'; ctx.fillRect(1381, 570, 6, 60); ctx.save(); ctx.globalCompositeOperation = 'screen'; const g = ctx.createRadialGradient(1384, 600, 0, 1384, 600, 90); g.addColorStop(0, 'rgba(120,170,255,' + (0.12 + 0.06 * k) + ')'); g.addColorStop(1, 'rgba(120,170,255,0)'); ctx.fillStyle = g; ctx.fillRect(1294, 510, 180, 180); ctx.restore(); }
    else if (ty === 'port') { const r = st.released; ctx.fillStyle = r ? '#f2efe8' : '#3a3e44'; ctx.fillRect(0, 346, 12, 88); ctx.fillStyle = r ? E : '#a8423c'; ctx.fillRect(14, 334, 26, 9); txt(ctx, r ? 'OUT  <' : 'SALLY PORT', 18, 330, 8.5, r ? G.white : '#d0d0d0', 'left'); }
    else if (ty === 'up' || ty === 'down') { ctx.fillStyle = '#3c4046'; ctx.fillRect(o.x - 34, o.y - 30, 68, 60); for (let k = 0; k < 7; k++) { const yy = o.y - 28 + k * 8; ctx.fillStyle = 'rgba(255,255,255,' + (ty === 'up' ? 0.06 + k * 0.03 : 0.24 - k * 0.03) + ')'; ctx.fillRect(o.x - 32, yy, 64, 6); } ctx.fillStyle = E; ctx.fillRect(o.x - 34, ty === 'up' ? o.y - 30 : o.y + 27, 68, 3); txt(ctx, ty === 'up' ? 'UP' : 'DOWN', o.x, o.y + 4, 10, G.white, 'center'); }
    else if (ty === 'vent') { ctx.fillStyle = '#3a3e44'; ctx.fillRect(0, 354, 18, 52); ctx.fillStyle = '#8a9097'; for (let k = 358; k < 404; k += 6) ctx.fillRect(2, k, 14, 2); if (podN(st.inv, 'spoon')) { ctx.strokeStyle = E; ctx.lineWidth = 1; ctx.strokeRect(0.5, 353.5, 18, 53); } }
    else if (ty === 'bench') { ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(o.x - 46, o.y - 3, 100, 16); ctx.fillStyle = '#8d9399'; ctx.fillRect(o.x - 50, o.y - 8, 100, 16); ctx.fillStyle = '#a6acb2'; ctx.fillRect(o.x - 50, o.y - 8, 100, 3); }
  }
  drawPerson(ctx, x, y, a, o) {
    if (this.artPerson) return this.artPerson(ctx, x, y, a, o);
    ctx.save(); ctx.translate(x, y);
    const suit = o.co ? '#27344c' : o.me ? 'hsl(24,78%,52%)' : 'hsl(22,66%,46%)', dark = o.co ? '#18202e' : 'hsl(20,60%,30%)', skin = 'hsl(24,32%,' + (o.skin || 50) + '%)', hair = 'hsl(25,20%,' + (o.hair || 20) + '%)';
    if (o.act === 'sleep') { ctx.rotate(Math.PI / 2); ctx.fillStyle = 'rgba(0,0,0,0.2)'; ctx.fillRect(-10, -18, 22, 36); ctx.fillStyle = suit; ctx.fillRect(-9, -16, 18, 30); ctx.fillStyle = skin; ctx.beginPath(); ctx.arc(0, -21, 6, 0, TAU); ctx.fill(); ctx.fillStyle = '#7f8fa3'; ctx.fillRect(-11, -6, 22, 22); ctx.fillStyle = 'rgba(255,255,255,0.15)'; ctx.fillRect(-11, -6, 22, 2); ctx.restore(); return; }
    const sw = o.act === 'walk' ? Math.sin(num(o.walk)) : 0;
    ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.beginPath(); ctx.ellipse(3, 4, 13, 10, 0, 0, TAU); ctx.fill();
    if (o.me) { ctx.strokeStyle = Look_E(); ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(0, 0, 17, 17, 0, 0, TAU); ctx.stroke(); }
    ctx.rotate(a);
    ctx.fillStyle = dark; ctx.fillRect(-3 + sw * 4, -13, 9, 5); ctx.fillRect(-3 - sw * 4, 8, 9, 5);           // arms, swinging
    ctx.fillStyle = suit; ctx.beginPath(); ctx.ellipse(0, 0, 8.5, 13, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.14)'; ctx.beginPath(); ctx.ellipse(-2, -3, 4, 8, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = dark; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.ellipse(0, 0, 8.5, 13, 0, 0, TAU); ctx.stroke();
    if (o.co) { ctx.fillStyle = '#d9b44a'; ctx.fillRect(-1, -9, 3, 3); }
    ctx.fillStyle = skin; ctx.beginPath(); ctx.arc(2, 0, 6.4, 0, TAU); ctx.fill();
    ctx.fillStyle = o.co ? '#1a2333' : hair; ctx.beginPath(); ctx.arc(0.5, 0, 6.6, Math.PI * 0.55, Math.PI * 1.45); ctx.fill();
    if (o.co) { ctx.fillStyle = '#1a2333'; ctx.fillRect(4, -5, 4, 10); }
    ctx.restore();
    if (o.focus) { ctx.strokeStyle = Look_E(); ctx.lineWidth = 1.5; ctx.strokeRect(x - 15.5, y - 15.5, 31, 31); }
    if (o.role && o.role !== 'cellie' && !o.co) { ctx.fillStyle = Look_E(); ctx.fillRect(x + 10, y - 15, 5, 5); }
  }
  hud(ctx, st, ph, ck) {
    const left = Math.max(0, st.sentence - st.t);
    ctx.fillStyle = 'rgba(14,15,17,0.9)'; ctx.fillRect(8, 8, 250, 78); ctx.strokeStyle = 'rgba(255,255,255,0.18)'; ctx.strokeRect(8.5, 8.5, 249, 77); ctx.fillStyle = Look_E(); ctx.fillRect(8, 8, 56, 3);
    txt(ctx, (st.fac ? st.fac.short : 'COUNTY POD C') + '  ·  ' + (typeof podTierName === 'function' ? podTierName(st.me.t) : 'TIER ' + st.me.t), 18, 26, 11, G.white, 'left', { outline: false });
    txt(ctx, 'Day ' + ck.day + '   ' + hhmm(ck.m), 18, 44, 13, G.bone, 'left', { outline: false });
    txt(ctx, ph.n, 18, 61, 9.5, ph.locked ? Look_E() : G.chalk, 'left', { outline: false });
    txt(ctx, st.released ? 'RELEASED: go to the sally port' : 'Sentence: ' + Math.floor(left / 60) + 'h ' + String(Math.floor(left % 60)).padStart(2, '0') + 'm left', 18, 78, 9.5, st.released ? G.white : G.dust, 'left', { outline: false });
    const rx = W - 300; ctx.fillStyle = 'rgba(14,15,17,0.9)'; ctx.fillRect(rx, 8, 220, 78); ctx.strokeStyle = 'rgba(255,255,255,0.18)'; ctx.strokeRect(rx + 0.5, 8.5, 219, 77); ctx.fillStyle = Look_E(); ctx.fillRect(rx, 8, 56, 3);
    txt(ctx, 'Books $' + st.books, rx + 10, 26, 11, G.white, 'left', { outline: false }); txt(ctx, 'Respect ' + st.respect, rx + 210, 26, 11, G.white, 'right', { outline: false });
    const bar = (lab, v, y) => { txt(ctx, lab, rx + 10, y + 7, 9, G.chalk, 'left', { outline: false, normal: true }); ctx.fillStyle = grey(60); ctx.fillRect(rx + 66, y, 144, 8); ctx.fillStyle = v < 25 ? Look_E() : grey(225); ctx.fillRect(rx + 66, y, 144 * v / 100, 8); };
    bar('Hunger', st.hunger, 38); bar('Mood', st.mood, 54);
    txt(ctx, 'Met ' + st.stats.met + '   War ' + st.stats.warW + '-' + st.stats.warL + '   Cooked ' + st.stats.cooked, rx + 10, 80, 8.5, G.dust, 'left', { outline: false, normal: true });
    // tier stack
    for (let k = 5; k >= 1; k--) { const y = 46 + (5 - k) * 18, on = k === st.me.t, n = st.people.filter(p => p.t === k).length; ctx.fillStyle = on ? grey(235) : grey(0, 0.6); ctx.fillRect(W - 54, y, 46, 15); txt(ctx, 'T' + k + ' ' + n, W - 31, y + 11, 8.5, on ? G.ink : G.chalk, 'center', { outline: false }); if (k === st.cell.t) { ctx.fillStyle = on ? G.ink : G.white; ctx.fillRect(W - 52, y + 5, 3, 5); } }
    // pockets strip
    const items = Object.keys(st.inv); ctx.fillStyle = grey(0, 0.65); ctx.fillRect(8, H - 30, Math.min(560, 90 + items.length * 92), 22);
    txt(ctx, 'Pockets:', 14, H - 15, 9, G.dust, 'left', { outline: false }); items.slice(0, 5).forEach((k, i) => txt(ctx, st.inv[k] + ' ' + PODI[k].n, 70 + i * 96, H - 15, 9, G.bone, 'left', { outline: false, normal: true }));
    if (!items.length) txt(ctx, 'nothing', 70, H - 15, 9, G.fog, 'left', { outline: false, normal: true });
    // prompt / cooking
    if (this.cook) { const k = this.cook.p / this.cook.need, w = 260, x = W / 2 - w / 2, y = H - 92; ctx.fillStyle = grey(0, 0.8); ctx.fillRect(x, y, w, 40); ctx.strokeStyle = grey(220); ctx.strokeRect(x + 0.5, y + 0.5, w - 1, 39); txt(ctx, 'Cooking ' + PODI[this.cook.r.id].n + ' (hold [E])', W / 2, y + 16, 10, G.white, 'center', { outline: false }); ctx.fillStyle = grey(70); ctx.fillRect(x + 12, y + 24, w - 24, 8); ctx.fillStyle = grey(235); ctx.fillRect(x + 12, y + 24, (w - 24) * k, 8); }
    else if (this.act && !this.sleeping) { const label = '[' + Input.glyph('interact') + ']  ' + this.act.label; setFont(ctx, 11); const w = ctx.measureText(label).width + 30, x = W / 2 - w / 2, y = H - 82; ctx.fillStyle = grey(0, 0.8); ctx.fillRect(x, y, w, 26); ctx.strokeStyle = grey(235); ctx.strokeRect(x + 0.5, y + 0.5, w - 1, 25); txt(ctx, label, W / 2, y + 17, 11, G.white, 'center', { outline: false }); if (this.act.hold && this.hold > 0) { ctx.fillStyle = grey(235); ctx.fillRect(x, y + 24, w * this.hold / this.act.hold, 2); } }
    if (this.sleeping) txt(ctx, 'Sleeping...  ' + hhmm(ck.m), W / 2, H / 2, 18, G.white, 'center');
  }
  exit() { Input.wantControls = false; }
}
function rngPickTV() { const l = ['The TV shows a quiz show. Nobody knows the capital of anything.', 'News: "Ceasefire talks continue." Someone throws a sock at the screen.', 'A cooking show. The whole pod watches in silence.', 'Static, and a man adjusting the antenna with a broom.']; return l[Math.floor(Math.random() * l.length)]; }

/* the release screen: what you walk out with, and who is waiting */
function releaseOverlay(st, done) {
  const run = Game.run, party = run ? run.surv.filter(s => !s.dead).slice(0, 6) : [];
  const all = Object.assign({}, st.stash); for (const k in st.inv) podAdd(all, k, st.inv[k]); delete all.stinger; delete all.spoon; delete all.hotwater;
  const food = Object.keys(all).reduce((v, k) => v + (PODI[k].food ? PODI[k].v * all[k] : 0), 0), cans = Math.min(5, Math.floor(food / 5)), tea = Math.min(2, Math.floor(num(all.coffee) / 2));
  st.carry = { can: cans, tea }; if (!cans) delete st.carry.can; if (!tea) delete st.carry.tea;
  const back = Object.keys(st.loot || {}).filter(k => st.loot[k] > 0);
  const o = { t: 0,
    update(dt) { this.t += dt; if (this.t > 0.6 && (Input.menu.ok || Input.menu.back || Input.ptr.click)) { Game.pop(); done(); } },
    render(ctx) {
      ctx.fillStyle = grey(0, 0.8); ctx.fillRect(0, 0, W, H); const w = 560, h = 410, x = W / 2 - w / 2, y = H / 2 - h / 2 - 6;
      ctx.fillStyle = grey(232); ctx.fillRect(x, y, w, h); ctx.strokeStyle = G.ink; ctx.lineWidth = 3; ctx.strokeRect(x + 6, y + 6, w - 12, h - 12);
      txt(ctx, st.escaped ? 'OVER THE WALL' : 'RELEASED', x + w / 2, y + 48, 30, G.ink, 'center', { outline: false });
      txt(ctx, st.escaped ? 'You got out through the admin block.' : 'County Pod C. Time served: ' + Math.round(st.t / 60) + ' hours.', x + w / 2, y + 72, 11, G.iron, 'center', { outline: false, normal: true });
      const L = ['People met: ' + st.stats.met + ' of 99', 'War: ' + st.stats.warW + ' won, ' + st.stats.warL + ' lost', 'Dishes cooked: ' + st.stats.cooked + '    Trades: ' + st.stats.trades, 'Respect on the pod: ' + st.respect + (st.flags.writeups ? '    Write-ups: ' + st.flags.writeups : ''),
        'Walking out with: ' + (cans ? cans + ' tins of food' : 'nothing to eat') + (tea ? ', ' + tea + ' tea' : '') + (back.length ? '; your confiscated things returned' : '')];
      L.forEach((l, i) => txt(ctx, l, x + 40, y + 110 + i * 22, 12, G.ink, 'left', { outline: false }));
      txt(ctx, party.length ? 'WAITING AT THE GATE' : 'NOBODY AT THE GATE. YOU WALK.', x + w / 2, y + 240, 10, G.iron, 'center', { outline: false });
      party.forEach((s, i) => { const px = x + w / 2 + (i - (party.length - 1) / 2) * 82, py = y + 290, h2 = s.hueC(), k = Ease.outBack(clamp(this.t * 2 - i * 0.15, 0, 1));
        ctx.fillStyle = 'hsl(' + h2[0] + ',' + h2[1] + '%,' + h2[2] + '%)'; ctx.fillRect(px - 16, py - 20 * k, 32, 40 * k); ctx.strokeStyle = G.ink; ctx.lineWidth = 2; ctx.strokeRect(px - 16, py - 20 * k, 32, 40 * k); txt(ctx, s.name, px, py + 38, 10, G.ink, 'center', { outline: false }); });
      txt(ctx, '[E] walk out', x + w / 2, y + h - 22, 11, G.iron, 'center', { outline: false });
    }
  };
  Snd.sting('good'); if (!st.escaped) Fun.feat('pod_out');
  return o;
}

/* where release leads */
function podFinish(st, p, escaped) {
  const run = Game.run, carry = st.carry || {};
  const give = r => { if (!r) return; for (const k in carry) if (ITEMS[k]) Run.add(r, k, carry[k]); };
  if (escaped && !st.carry) { st.carry = {}; }
  if (p.kind === 'intro' && p.next) { const nx = p.next; Game.go(nx.name, nx.p, nx.type || 'iris'); give(run); if (run) Run.log(run, (st.escaped ? 'Escaped' : 'Released') + ' from County after ' + Math.round(st.t / 60) + ' hours.'); return; }
  if (p.kind === 'caught' && p.back) { const loot = Object.assign({}, st.loot || {}); for (const k in carry) if (ITEMS[k]) loot[k] = num(loot[k]) + carry[k]; p.back(loot, st); return; }
  const score = 300 + st.stats.met * 10 + st.stats.warW * 40 + st.stats.cooked * 30 + st.respect * 5 + (st.escaped ? 300 : 0);
  Flow.modeResult('pod', { win: true, score, lines: [(st.escaped ? 'Out over the wall after ' : 'Served ') + Math.round(st.t / 60) + ' hours.', 'People met: ' + st.stats.met + '   War: ' + st.stats.warW + '-' + st.stats.warL, 'Dishes cooked: ' + st.stats.cooked + '   Respect: ' + st.respect] });
}

/* the 1.8 lockup level, now the far side of the tier 5 vent */
function lockupBreakout(run, ids, loot, done) {
  Fun.st = null; Snd.sting('warn'); run.jails = num(run.jails) + 1;
  Game.go('NightSortie', {
    loc: 'lockup', scouts: ids, pack: {}, battery: 0, time: JAIL_TIME, track: 'danger', n: 3, _drafted: true,
    lv: { w: 1700, floors: 3, cont: 3, npcs: ['patrol', 'patrol', 'dog'], extraNpc: Math.min(2, run.jails * 0.4) }, jail: { loot },
    objective: 'Through the vent and into the admin block. Get your things from the evidence locker and reach the yard door before dawn.',
    onDone: res => { const esc = !res.failed && !res.late && !res.abort; if (esc) { Fun.feat('jail'); if (Fun.count('jailbreaks') >= 5) Fun.feat('jail5'); Fun.xp(60); } done(esc, res); }
  }, 'iris');
}

/* defeat now means the pod. back(res, true) is called at release. */
goToJail = function (sc, loot, back) {
  const run = sc.run || Game.run;
  const finishPod = (who, base) => Game.go('Pod', { kind: 'caught', who, loot, back: (out, st) => back(base(out, st), true) }, 'iris');
  if (sc instanceof SortieScene) {
    const P = sc.p, keep = P.onDone, who = (sc.w.surv[0] || {}).id; let res = null;
    P.jail = true; P.onDone = r => { res = r; }; sc.finish({ failed: true }); P.jail = false; P.onDone = keep;
    sc.over = true; Snd.sting('bad'); Fun.st = null; Run.log(run, 'Caught by the Grey Coats. Forty-eight hours in County.');
    finishPod(who, out => Object.assign({}, res || {}, { failed: false, late: false, down: [], jailed: true, escaped: true, loot: out }));
    return;
  }
  sc.over = true; const w = sc.w;
  for (const s of w.surv) { s.light = false; if (s.hidden) s.hidden.occ = null; s.hidden = null; s.carry = null; s.carriedBy = null; s.crouch = false; s.busy = null; s.lantern = null; s.bundle = false; if (s.down) { s.down = false; s.health = Math.max(s.health, 10); } }
  Fun.st = null; Snd.sting('bad'); Run.log(run, 'Dragged off by raiders and handed to the Grey Coats. Forty-eight hours in County.');
  finishPod((w.surv[0] || {}).id, () => ({}));
};

Object.assign(FUN_FEATS, {
  pod_out: { n: 'Time Served', d: 'Walk out of County Pod C.' }, pod_spread: { n: 'Spread Day', d: 'Cook a spread in your cell.' },
  pod_war: { n: 'War Hero', d: 'Win three games of War in the pod.' }, pod_lou: { n: 'Table One', d: 'Beat Big Lou at War.' },
  pod_meet: { n: 'Everybody Knows You', d: 'Meet twelve people in the pod.' }, pod_vent: { n: 'Through the Ceiling', d: 'Escape the pod through the tier 5 vent.' }
});
MODES.push({ id: 'pod', n: 'The Pod', d: 'Forty-eight hours in County. Start with nothing. Trade, cook, play War, get out.', kind: 'scene', scene: 'Pod', coop: 1, more: true });
MODE_BY_ID.pod = MODES[MODES.length - 1];

/* every mode starts in the pod: hold the mode's first scene until release */
const PodStart = { hold: false, pending: null };
(function () {
  const start = Flow.start;
  Flow.start = function (mode, o) {
    o = o || {};
    const skip = mode === 'pod' || o.cont || o.__pod || window.__noPodIntro || !Fun.on() || Save.s.podStart === false || Save.s.jailOff;
    if (skip) return start.call(this, mode, o);
    PodStart.hold = true; PodStart.pending = null;
    try { start.call(this, mode, o); } finally { PodStart.hold = false; }
    const nx = PodStart.pending; PodStart.pending = null;
    if (nx && Game.run) Game.go('Pod', { kind: 'intro', next: nx, mode }, 'flicker'); else if (nx) Game.go(nx.name, nx.p, nx.type);
  };
})();
function hookPod() {
  SCENES.Pod = PodScene;
  const go = Game.go;
  Game.go = function (name, p, type) { if (PodStart.hold) { if (!PodStart.pending) PodStart.pending = { name, p, type }; return; } return go.call(this, name, p, type); };
  const si = settingsItems;
  settingsItems = function () {
    const a = si.apply(this, arguments);
    a.push({ type: 'toggle', label: 'Jail when caught', get: () => !Save.s.jailOff, set: v => { Save.s.jailOff = !v; Save.write(); }, sub: 'Off: no jail at all. Getting caught ends the night and you go straight back home; defeats at home are just defeats; no pod at the start of games. The Pod and A Year Inside stay in the mode menu.' });
    a.push({ type: 'toggle', label: 'Start every mode in the pod', get: () => Save.s.podStart !== false, set: v => { Save.s.podStart = v; Save.write(); }, sub: 'Forty-eight hours in County before each new game (not the Long Walk). Off: start straight in the mode. Defeats still lead to the pod.' });
    return a;
  };
}
if (DEBUG) window.__pod = { PodMap, PodScene, podPhase, podClock, PODI, PodStart, warOverlay, releaseOverlay, podFinish };
