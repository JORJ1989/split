// The odd half of every level: a second universe past the tear, its puzzles
// (wandering lights, sleeping things, marked stones), fireflies to collect, and
// the on-screen help for vines and for obstacles that need a jump.
(function (H) {
  'use strict';
  const { TS, PHYS, T } = H;

  const UNIVERSE = {
    forest:  { name: 'The Upside Orchard', sky: ['#2b0f3a', '#e58f6c'], ground: '#170a1c', ink: '255,196,150' },
    caves:   { name: 'The Paper Deep', sky: ['#d9d2bd', '#8d8371'], ground: '#2a261f', ink: '40,34,26' },
    ruins:   { name: 'The Clockwork Sky', sky: ['#06222b', '#63d0c4'], ground: '#041216', ink: '210,255,245' },
    factory: { name: 'The Static Sea', sky: ['#120a2e', '#9a6cff'], ground: '#0a0618', ink: '210,190,255' },
    peaks:   { name: 'The Glass Dream', sky: ['#40102a', '#ffd1e4'], ground: '#1c0713', ink: '255,240,248' },
  };

  // The theme changes when the view passes the tear.
  const baseTheme = H.theme;
  const themed = (fn) => (w) => {
    const th = fn(w), u = w && w.odd && UNIVERSE[w.level.world];
    return u ? Object.assign({}, th, { sky: u.sky, ground: u.ground }) : th;
  };
  if (baseTheme) H.theme = themed(baseTheme);

  const odd = {
    UNIVERSE, themed,
    init(world, level) {
      world.rift = level.rift ? level.rift * TS : 0;
      world.motes = (level.motes || []).map((m, i) => ({ x: m.x * TS, y: m.y * TS, g: m.g, got: false, ph: i * 2.1 }));
      world.runes = (level.runes || []).map((r) => ({ x: r.x * TS, y: r.y * TS, n: r.n, g: r.g, lit: false, bad: 0 }));
      world.sleepers = (level.sleepers || []).map((s, i) => ({ x: s.x * TS, y: s.y * TS, wake: 0, ph: i }));
      // optional fireflies: one a little past every third of the checkpoints, worth a detour upward
      world.flies = [];
      if (!level.runner) {
        const n = world.checkpoints.length;
        for (const k of [1, Math.floor(n / 3), Math.floor((n * 2) / 3), n - 2]) {
          const cp = world.checkpoints[k];
          if (cp && !world.flies.some((f) => Math.abs(f.x - cp.x) < 64)) world.flies.push({ x: cp.x - 6, y: cp.y - 92, got: false, ph: k });
        }
      }
    },
    signals(world, s) {
      if (!world.motes) return;
      const group = {};
      for (const m of world.motes) group[m.g] = (group[m.g] !== false) && m.got;
      for (const r of world.runes) group[r.g] = (group[r.g] !== false) && r.lit;
      Object.assign(s, group);
    },
    snapshot(world) {
      return world.motes ? { m: world.motes.map((m) => m.got), r: world.runes.map((r) => r.lit), f: world.flies.map((f) => f.got) } : undefined;
    },
    restore(world, s) {
      if (!world.motes) return;
      world.motes.forEach((m, i) => { m.got = !!(s && s.m && s.m[i]); });
      world.runes.forEach((r, i) => { r.lit = !!(s && s.r && s.r[i]); r.bad = 0; });
      world.flies.forEach((f, i) => { if (s && s.f && s.f[i]) f.got = true; });
      for (const z of world.sleepers) z.wake = 0;
    },
    runeAt(world) {
      const p = world.player, cx = p.x + p.w / 2;
      return (world.runes || []).find((r) => Math.abs(r.x - cx) < 20 && Math.abs(r.y - (p.y + p.h)) < 12);
    },
    press(world) {
      const r = odd.runeAt(world);
      if (!r || r.lit) return;
      const mates = world.runes.filter((q) => q.g === r.g);
      const next = mates.filter((q) => q.lit).length + 1;
      if (r.n === next) { r.lit = true; world.emit('lever', r.x, r.y, 1); }
      else { for (const q of mates) { q.lit = false; q.bad = 0.8; } world.emit('trap', r.x, r.y, 0.4); }
    },
    step(world, dt) {
      const p = world.player;
      if (p.dead) return;
      const cx = p.x + p.w / 2, cy = p.y + p.h / 2;
      for (const list of [world.motes, world.flies]) for (const m of list) {
        if (!m.got && Math.abs(m.x - cx) < 20 && Math.abs(m.y - cy) < 30) { m.got = true; world.emit('pickup', m.x, m.y, 1); }
      }
      for (const r of world.runes) if (r.bad > 0) r.bad -= dt;
      for (const z of world.sleepers) {
        const near = Math.abs(z.x - cx) < 78 && Math.abs(z.y - (p.y + p.h)) < 90;
        const loud = near && (Math.abs(p.vx) > 75 || (!p.grounded && p.state !== 'ladder'));
        z.wake = Math.max(0, Math.min(1, z.wake + (loud ? dt * 2.6 : -dt * 0.8)));
        if (z.wake >= 1 && near) { world.kill('monster'); z.wake = 0; }
      }
    },

    // ---------- drawing (world coordinates) ----------
    drawWorld(ctx, world, a) {
      const t = world.time, u = world.odd ? UNIVERSE[world.level.world] : null, p = world.player;
      if (world.rift) odd.drawRift(ctx, world, t);
      // vines: a leafy stem with a pale knot to grab, easy to tell from scenery
      for (const rp of world.ropes) {
        const th = rp.prevTheta + (rp.theta - rp.prevTheta) * a;
        const ex = rp.ax + Math.sin(th) * rp.len, ey = rp.ay + Math.cos(th) * rp.len;
        ctx.save(); ctx.lineCap = 'round';
        ctx.fillStyle = '#0a0a0a'; ctx.fillRect(rp.ax - 44, rp.ay - 7, 88, 9);
        ctx.strokeStyle = '#0a0a0a'; ctx.lineWidth = 4.5; ctx.beginPath(); ctx.moveTo(rp.ax, rp.ay); ctx.quadraticCurveTo((rp.ax + ex) / 2 - th * 8, (rp.ay + ey) / 2, ex, ey); ctx.stroke();
        ctx.fillStyle = '#0a0a0a';
        for (let i = 1; i < 11; i++) { const k = i / 11, x = rp.ax + (ex - rp.ax) * k - th * 16 * k * (1 - k), y = rp.ay + (ey - rp.ay) * k; ctx.beginPath(); ctx.ellipse(x + (i % 2 ? 6 : -6), y, 6, 2.6, i % 2 ? 0.6 : -0.6, 0, 6.283); ctx.fill(); }
        if (p.rope !== rp) {
          const pulse = 0.5 + 0.5 * Math.sin(t * 4);
          ctx.shadowColor = 'rgba(225,255,190,.95)'; ctx.shadowBlur = 8 + 8 * pulse; ctx.strokeStyle = 'rgba(232,255,200,.95)'; ctx.lineWidth = 2.5;
          ctx.beginPath(); ctx.arc(ex, ey - 6, 8 + pulse * 2, 0, 6.283); ctx.stroke();
        }
        ctx.restore();
      }
      for (const m of world.motes) if (!m.got) glow(ctx, m.x, m.y + Math.sin(t * 2 + m.ph) * 4, 7, '255,235,150', t + m.ph);
      for (const f of world.flies) if (!f.got) glow(ctx, f.x + Math.sin(t * 1.7 + f.ph) * 8, f.y + Math.cos(t * 2.3 + f.ph) * 5, 3.5, '200,255,170', t + f.ph);
      for (const r of world.runes) {
        ctx.save(); ctx.translate(r.x, r.y);
        ctx.fillStyle = '#0b0b0b'; ctx.beginPath(); ctx.moveTo(-13, 0); ctx.lineTo(-10, -38); ctx.quadraticCurveTo(0, -48, 10, -38); ctx.lineTo(13, 0); ctx.fill();
        ctx.strokeStyle = r.bad > 0 ? '#ff8a8a' : r.lit ? '#fff2a8' : 'rgba(255,255,255,.55)'; ctx.lineWidth = 1.6;
        if (r.lit) { ctx.shadowColor = '#fff2a8'; ctx.shadowBlur = 14; }
        ctx.stroke(); ctx.fillStyle = ctx.strokeStyle;
        for (let i = 0; i < r.n; i++) { ctx.beginPath(); ctx.arc(0, -34 + i * 9, 2.6, 0, 6.283); ctx.fill(); }
        ctx.restore();
      }
      for (const z of world.sleepers) {
        const br = Math.sin(t * 2 + z.ph) * 1.6, w = z.wake;
        ctx.save(); ctx.translate(z.x, z.y);
        ctx.shadowColor = '#fff'; ctx.shadowBlur = 5 + w * 14;
        ctx.fillStyle = '#080808'; ctx.strokeStyle = `rgba(255,255,255,${0.5 + w * 0.5})`; ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.ellipse(0, -9 - br / 2 - w * 8, 21, 10 + br + w * 8, 0, 0, 6.283); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#fff';
        if (w > 0.15) { ctx.beginPath(); ctx.arc(-9, -12 - w * 8, 3 * w + 0.5, 0, 6.283); ctx.arc(3, -12 - w * 8, 3 * w + 0.5, 0, 6.283); ctx.fill(); }
        else { ctx.fillRect(-12, -12, 6, 1.4); ctx.fillRect(0, -12, 6, 1.4); ctx.shadowBlur = 0; ctx.font = 'italic 12px Georgia'; ctx.fillText('z', 16, -24 - ((t * 9) % 14)); }
        ctx.restore();
      }
      if (u) {
        for (let i = 0; i < 14; i++) {
          const x = p.x - 480 + ((i * 197 + t * 9) % 960), y = p.y - 170 + Math.sin(t * 0.7 + i * 1.9) * 40 + (i % 5) * 18;
          ctx.fillStyle = `rgba(${u.ink},.35)`; ctx.save(); ctx.translate(x, y); ctx.rotate(t * 0.4 + i); ctx.fillRect(-2.5, -2.5, 5, 5); ctx.restore();
        }
      }
    },
    drawRift(ctx, world, t) {
      const x = world.rift, p = world.player;
      if (Math.abs(p.x - x) > 700) return;
      const u = UNIVERSE[world.level.world];
      ctx.save();
      const gr = ctx.createLinearGradient(x - 34, 0, x + 34, 0);
      gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.5, `rgba(${u.ink},.55)`); gr.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = gr; ctx.fillRect(x - 34, 0, 68, world.height);
      ctx.strokeStyle = '#fff'; ctx.shadowColor = '#fff'; ctx.shadowBlur = 14; ctx.lineWidth = 2; ctx.beginPath();
      for (let y = p.y - 400; y < p.y + 300; y += 18) ctx.lineTo(x + Math.sin(y * 0.09 + t * 5) * 7, y);
      ctx.stroke(); ctx.restore();
    },

    // ---------- help: what to jump, how to use a vine ----------
    obstacles(world) {
      const p = world.player, f = p.facing >= 0 ? 1 : -1, out = [];
      if (!p.grounded || p.dead) return out;
      const c0 = Math.floor((p.x + p.w / 2) / TS), fr = Math.floor((p.y + p.h - 2) / TS);
      const solid = (c, r) => { const k = world.tileAt(c, r); return k === T.SOLID; };
      for (let d = 1; d <= 4; d++) {
        const c = c0 + d * f, X = c * TS + TS / 2, Y = (fr + 1) * TS;
        if (world.tileAt(c, fr) === T.SPIKE || world.tileAt(c, fr + 1) === T.SPIKE) { out.push({ x: X, y: Y, why: 'spikes' }); break; }
        if (world.traps.some((q) => q.armed && Math.abs(q.x + q.w / 2 - X) < 18 && Math.abs(q.y + q.h - Y) < 14)) { out.push({ x: X, y: Y, why: 'trap' }); break; }
        if (solid(c, fr) && !solid(c - f, fr)) {
          if (!solid(c, fr - 1)) out.push({ x: X - f * 14, y: fr * TS, why: 'ledge' });
          else if (!solid(c, fr - 2)) out.push({ x: X - f * 14, y: (fr - 1) * TS, why: 'ledge' });
          break;
        }
        const empty = (q) => [1, 2, 3, 4, 5].every((k) => world.tileAt(q, fr + k) === T.EMPTY) && world.tileAt(q, fr) === T.EMPTY;
        const bridged = world.movers.some((m) => m.x < X && m.x + m.w > X && Math.abs(m.y - Y) < 40) || world.planks.some((k) => !k.broken && k.x < X && k.x + k.w > X);
        if (empty(c) && !bridged) { if ([1, 2, 3].some((k) => solid(c + k * f, fr + 1))) out.push({ x: X, y: Y, why: 'gap' }); break; }
      }
      return out;
    },
    hud(R, world, cam, settings, runner) {
      const ctx = R.ctx, V = H.VIEW, p = world.player, t = world.time;
      // the camera is already applied by the world renderer; recompute the same offset for overlay marks
      const v = R.view || { z: 1, fx: V.W / 2, fy: V.H / 2, cx: cam.x, cy: cam.y };
      const sx = (x) => (x - v.cx - v.fx) * v.z + V.W / 2, sy = (y) => (y - v.cy - v.fy) * v.z + V.H / 2;
      const label = (s, x, y, size) => { ctx.save(); ctx.font = `${size || 13}px system-ui, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; const w = ctx.measureText(s).width + 16; ctx.fillStyle = 'rgba(0,0,0,.68)'; ctx.fillRect(x - w / 2, y - 12, w, 20); ctx.fillStyle = '#fff'; ctx.fillText(s, x, y + 3); ctx.restore(); };
      if (settings.jumpHints !== false && !runner) {
        for (const o of odd.obstacles(world)) {
          const x = sx(o.x), y = sy(o.y), f = p.facing >= 0 ? 1 : -1, bob = Math.sin(t * 6) * 3;
          ctx.save(); ctx.setLineDash([5, 5]); ctx.lineDashOffset = -t * 30; ctx.strokeStyle = '#fff'; ctx.lineWidth = 2.4; ctx.shadowColor = '#000'; ctx.shadowBlur = 5;
          ctx.beginPath(); ctx.moveTo(x - f * 40, y - 14); ctx.quadraticCurveTo(x, y - 86 + bob, x + f * 38, y - 22); ctx.stroke(); ctx.setLineDash([]);
          ctx.beginPath(); ctx.moveTo(x + f * 28, y - 28); ctx.lineTo(x + f * 39, y - 20); ctx.lineTo(x + f * 40, y - 35); ctx.stroke(); ctx.restore();
          label(o.why === 'ledge' ? '▲ jump up' : o.why === 'gap' ? '▲ jump the gap' : o.why === 'trap' ? '▲ jump the trap' : '▲ jump the spikes', x, y - 70 + bob, 12);
        }
      }
      if (p.state === 'rope' && p.rope) {
        // dotted line: where letting go right now would carry you
        const r = p.rope, L = p.ropeLen, th = r.theta, om = r.omega;
        let x = p.x + p.w / 2, y = p.y + p.h, vx = Math.max(-420, Math.min(420, L * om * Math.cos(th))), vy = -L * om * Math.sin(th) - 260;
        const pts = []; let safe = false;
        for (let i = 0; i < 70; i++) {
          vy += PHYS.G / 40; x += vx / 40; y += vy / 40;
          const k = world.tileAt(Math.floor(x / TS), Math.floor(y / TS));
          if (k !== T.EMPTY && k !== T.LADDER) { safe = k !== T.SPIKE && Math.abs(x - r.ax) > 60 && vy > 0; break; }
          pts.push([x, y]);
        }
        ctx.save(); ctx.fillStyle = safe ? '#dcffb4' : 'rgba(255,255,255,.35)'; ctx.shadowColor = '#000'; ctx.shadowBlur = 3;
        pts.forEach((q, i) => { if (i % 3 === 0) { ctx.beginPath(); ctx.arc(sx(q[0]), sy(q[1]), safe ? 3 : 2, 0, 6.283); ctx.fill(); } });
        ctx.restore();
        label(safe ? 'JUMP now to let go!' : 'swing with ← →  ·  let go when the dots turn green', V.W / 2, V.H - 28);
      } else if (!p.dead && world.ropes.some((r) => Math.abs(r.ax - p.x) < 170 && Math.abs(r.ay + r.len - p.y) < 130)) {
        label('Vine: run and jump at the glowing knot to grab it', V.W / 2, V.H - 28);
      } else if (!p.dead && world.sleepers.some((z) => Math.abs(z.x - p.x) < 200 && Math.abs(z.y - p.y - p.h) < 90)) {
        label('Something sleeps here. Creep past: no running, no jumping', V.W / 2, V.H - 28);
      } else if (!p.dead && odd.runeAt(world)) {
        label('Grab (E) to wake the stones: one mark, then two, then three', V.W / 2, V.H - 28);
      } else if (!p.dead) {
        const m = world.motes.filter((q) => !q.got && Math.abs(q.x - p.x) < 360);
        if (m.length) { const g = world.motes.filter((q) => q.g === m[0].g); label(`Gather the wandering lights to open the gate: ${g.filter((q) => q.got).length}/${g.length}`, V.W / 2, V.H - 28); }
      }
      if (!runner && world.flies.length) R.text(`fireflies ${world.flies.filter((f) => f.got).length}/${world.flies.length}`, V.W - 14, 20, 12.5, 'right', '#fff', 'system-ui, sans-serif');
    },
  };

  function glow(ctx, x, y, r, rgb, t) {
    ctx.save(); ctx.shadowColor = `rgb(${rgb})`; ctx.shadowBlur = 14 + 6 * Math.sin(t * 3); ctx.fillStyle = `rgba(${rgb},.95)`;
    ctx.beginPath(); ctx.arc(x, y, r, 0, 6.283); ctx.fill();
    ctx.strokeStyle = `rgba(${rgb},.5)`; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(x, y, r + 5 + Math.sin(t * 4) * 2, 0, 6.283); ctx.stroke(); ctx.restore();
  }

  H.odd = odd;
})(globalThis.Hollow = globalThis.Hollow || {});
