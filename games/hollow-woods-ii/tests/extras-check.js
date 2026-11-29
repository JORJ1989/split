// Every lethal extra on every story level must be passable: from just before it, some
// choice of waiting then running (with or without a jump, or crouching) gets past alive.
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const root = path.join(__dirname, '..');
const ctx = { console, Math, JSON, Date, Object, Array, Number, String, Set, Map, Uint8Array, Int16Array, Error, isFinite }; ctx.globalThis = ctx; vm.createContext(ctx);
for (const f of ['src/input.js', 'src/physics.js', 'src/hazards.js', 'src/monsters.js', 'src/pickups.js', 'src/extras.js', 'src/tunnels.js', 'src/player.js', 'src/world.js', 'src/odd.js', 'src/levels.js', 'src/save.js']) vm.runInContext(fs.readFileSync(path.join(root, f), 'utf8'), ctx, { filename: f });
for (const f of fs.readdirSync(path.join(root, 'levels'))) if (f.endsWith('.js')) vm.runInContext(fs.readFileSync(path.join(root, 'levels', f), 'utf8'), ctx);
const H = ctx.Hollow, LETHAL = ['thorn', 'flame', 'icicle', 'bolt', 'snap', 'hands'], dt = H.PHYS.STEP;
let total = 0; const bad = [];
for (const id of H.LEVEL_ORDER) {
  const count = new H.World(H.levels[id]).extras.api.list.length;
  for (let k = 0; k < count; k++) {
    const probe = new H.World(H.levels[id]).extras.api.list[k];
    if (!LETHAL.includes(probe.type)) continue;
    total++;
    let passed = false;
    for (const mode of (probe.low ? ['duck'] : ['run', 'jump', 'duck'])) {
      for (let wait = 0; wait < 240 && !passed; wait += 6) {
        const w = new H.World(H.levels[id]), o = w.extras.api.list[k], input = new H.Input();
        w.monsters = []; w.player.reset(o.x - (o.low ? 100 : 80), o.y - 34, 1);
        for (let i = 0; i < 700; i++) {
          const go = i > wait, dx = o.x - (w.player.x + 9);
          input.virtual = { right: go, run: go && mode !== 'duck', down: mode === 'duck' && go, jump: mode === 'jump' && go && dx < 40 && dx > -10 };
          input.poll(); w.step(dt, input);
          if (w.player.dead) break;
          if (w.player.x > o.x + 40) { passed = true; break; }
        }
      }
      if (passed) break;
    }
    if (!passed) bad.push(id + ':' + probe.type + '@' + probe.x);
  }
}
console.log(`lethal extras checked ${total}, not passable ${bad.length}`, bad.slice(0, 20));
process.exit(bad.length ? 1 : 0);
