// v6 extras: a crowd of wandering NPCs who say funny things, and a Christmas mode (light strings, inflatables, decorated trees,
// snowfall you can dial up and down, snow that sticks to the ground, and a night switch).
import * as THREE from './three.module.min.js';
import { HOOKS } from './life.js';
import { TS } from './world.js';

const LINES = [
  "I'm not saying I'm lost, but I've seen this mailbox four times.", "My GPS says 'recalculating' more than my ex.", "Is it Tuesday? It feels like a Tuesday.", "I came out for one thing and forgot what it was. It's going great.",
  "Nice truck! Does it come in a bigger truck?", "I just walked into a glass door. Don't look.", "Pepperoni rolls: the real WV food group.", "I'd run, but I'm allergic to cardio.",
  "Somebody told me the hills are alive. I told them to keep it down.", "I put my phone on airplane mode but it still hasn't flown anywhere.", "My dog thinks I'm a genius. He is also eating a sock.", "Careful, the squirrels here have unions.",
  "I have 14 tabs open and I'm one of them.", "I tried to catch some fog, but I mist.", "I'm on a seafood diet. I see food, I eat it. In West Virginia. Somehow.", "That bridge has seen things.",
  "I only trust people who signal at roundabouts. So, nobody.", "Every road here is scenic. Mostly the ones with potholes.", "You look like someone who parks in the middle of two spaces. Respect.", "Can you honk twice if you believe in free refills?",
  "I'm a very busy person. Ask my couch.", "Local tip: if it's raining, wait ten minutes. Then it'll rain differently.", "My GPS and I are no longer on speaking terms.", "I'd tell you a construction joke, but it's still working out.",
  "Coffee: because adulting is hard.", "Why do they call it rush hour when nothing moves?", "I have the energy of a sloth on a Monday.", "I waved at a stranger. It was a mailbox. We're friends now.",
  "Do mountains get tired of being in the way?", "They said money doesn't grow on trees. Then why do the leaves look like cash in October?", "I read the whole instruction manual. Nobody has ever done that. I'm special.", "Free advice: never trust a squirrel with a plan.",
  "Is this the line for the fun? I've been waiting since 1998.", "I got lost in a corn maze. Then I got lost in the gift shop.", "My cousin's a tour guide. He says 'left' is the best direction.", "Yes, I talk to myself. Sometimes I need expert advice.",
  "The speed limit is a suggestion, said no officer ever.", "I like my coffee like I like my mornings: nonexistent.", "I once saw a deer use a crosswalk. Better manners than most drivers.", "That building is older than my knees. And my knees are very old.",
  "Beep beep! Oh wait, that was me. I'm the one honking at the pigeons.", "A pigeon just stole my fries and made eye contact.", "I'm not short, I'm fun-sized.", "I paid for the whole speedometer, so I'm going to use the whole speedometer.",
  "Wanna hear a joke about pavement? Never mind, it's a little rough.", "Why did the chicken cross the road? Honestly, same.", "I walk everywhere because I never found my keys. Or my car.", "If you see a ghost in this town, tip them. They work nights.",
  "I put the 'pro' in procrastinate. I'll tell you about it later.", "Bad news: the bakery's out of donuts. Good news: I'm not.", "Sorry, my brain has 400 tabs open and one is playing music.", "I'm on a roll! Down a hill! Please help!",
  "They don't make 'em like this old road anymore. Thank goodness.", "I asked the river for directions. It just kept going.", "I love this town. Everything is within walking distance if you're patient.", "Fun fact: I have no fun facts. That's the fact.",
  "Someone parked in my imaginary spot again.", "You drive like you've got a pizza to deliver. Do you? Is there extra?", "My shadow and I are not speaking. It keeps following me.", "I'm 90% coffee, 10% regret, and 100% late.",
  "If you hear a loud noise, it's either thunder or my stomach.", "Excuse me, do you know where the nearest nap is?", "I don't trip. I do random gravity checks.", "I'm learning to juggle. So far I'm just good at dropping things.",
  "A guy just told me to have a nice day. I had other plans, but fine.", "I'm taking a walk. My legs insisted.", "This is my happy place. It is also my sad place. It's a very versatile bench.", "Ever notice nobody's ever on time but everybody's always in a hurry?",
  "I'd be a great mountain goat. I already complain about the stairs.", "I bring a map and still ask for directions. It's tradition.", "Where's the nearest tunnel? I want to hear myself echo.", "Fresh air! Sunshine! Allergies! The full outdoor experience!",
];
const XMAS_LINES = [
  "Is it too early for hot cocoa? It's never too early for hot cocoa.", "I made a list. Then I lost the list. Then I found a better list.", "Those lights are so bright I can see my future. It's a tax bill.", "That inflatable snowman has better posture than me.",
  "I'm dreaming of a white Christmas. And a nap.", "I don't need a sleigh, I have a truck. Ho ho ho!", "My neighbor's lights are visible from space. We're not allowed to compete.", "I'm only here for the cookies. And the lights. Mostly the cookies.",
  "I was good this year! Mostly. Okay, somewhat.", "Santa just asked for my autograph. I think he's mixing me up with someone.", "Who put a nutcracker on the sidewalk? He's judging my outfit.", "Deck the halls? I can barely deck my sofa.",
  "The reindeer left a note: 'We're on strike until the carrots improve.'", "I'm fluent in two languages: sarcasm and Christmas carols.", "Careful, that ice is slippery. I'm an expert, I've been down three times.", "Why is it 'wrapping paper' if it's never wrapped around anything good?",
  "I'm snowed in. By choice. I'm out for the cocoa.", "Snow day! My favorite kind of unscheduled nothing.", "I built a snowman. He looks exactly like my uncle.", "These lights are festive AND they make the dog confused. Win-win.",
  "Someone put tinsel on my cat. She's plotting.", "Every year I say I'll start early. Every year I'm wrapping on the 24th.", "Fa la la la... what's the next line? Fa la la again? Okay.", "My eggnog has a lot of opinions.",
];
const DRIVE_LINES = ["Nice ride! Zero to sixty in 'eventually'?", "Hey, you dropped something. Oh wait, that's the speed limit.", "Honk if you love sandwiches!", "Mind the pothole, it's been there since the Carter administration.", "Taxi? No? It was worth a shot.", "That's a lot of truck for one human!"];

export function initExtras(G) {
  const { scene, world, life, camera, S, P, ENV, sky, makePerson, animatePerson, toast } = G;
  const X = { xmas: false, holdNight: false, snowLock: null, dens: 0.6, npcOn: true };
  const css = document.createElement('style'); css.textContent = '.npcSay{position:fixed;z-index:3;pointer-events:none;max-width:min(260px,56vw);padding:7px 11px;border-radius:12px;background:rgba(255,250,240,.96);color:#1b1405;font:600 13px/1.25 Archivo,system-ui,sans-serif;box-shadow:0 4px 16px rgba(0,0,0,.35);transform:translate(-50%,-100%);display:none}.npcSay:after{content:"";position:absolute;left:50%;bottom:-6px;margin-left:-6px;border:6px solid transparent;border-bottom:0;border-top-color:rgba(255,250,240,.96)}body.nohud .npcSay{display:none!important}';
  document.head.appendChild(css);

  // ================= NPC crowd =================
  const NPC_N = 56, npcs = [], bub = [];
  for (let i = 0; i < 6; i++) { const d = document.createElement('div'); d.className = 'npcSay'; document.body.appendChild(d); bub.push(d); }
  const NPC_TYPES = [undefined, undefined, undefined, 'shopper', 'jogger', 'commuter', 'student', 'worker', 'kid'];
  let seedN = 5000;
  function mkNpc() { const type = NPC_TYPES[Math.floor(Math.random() * NPC_TYPES.length)]; const obj = makePerson(seedN++, undefined, type); obj.visible = false; scene.add(obj); return { obj, x: 0, z: 0, h: 0, v: 0, tv: 1.2, state: 'dead', t: 0, say: '', sayT: 0, cool: Math.random() * 6, ph: Math.random() * 6, chk: Math.random(), phase: 0 }; }
  for (let i = 0; i < NPC_N; i++) npcs.push(mkNpc());
  const pos = () => (S.mode === 'drive' ? S : P);
  function respawn(n, me) {
    for (let k = 0; k < 6; k++) {
      const a = Math.random() * 6.283, d = 25 + Math.random() * 100, x = me.x + Math.sin(a) * d, z = me.z + Math.cos(a) * d;
      const r = world.nearestRoad(x, z, p => p.type !== 'motorway' && p.type !== 'trunk');
      if (!r || r.d > 40) continue;
      const nx = (x - r.x) / (r.d || 1), nz = (z - r.z) / (r.d || 1), off = (r.seg.hw || 3) + 1.6, px = r.x + nx * off, pz = r.z + nz * off, gy = world.heightAt(px, pz);
      if (!(gy === gy) || world.collide(px, pz, 0.4, gy).hit) continue;
      n.x = px; n.z = pz; n.h = Math.atan2(r.seg.bx - r.seg.ax, r.seg.bz - r.seg.az) + (Math.random() < 0.5 ? 0 : Math.PI); n.v = 0; n.tv = 0.9 + Math.random() * 0.9; n.state = 'walk'; n.t = 3 + Math.random() * 10; n.sayT = 0; n.obj.visible = true; n.obj.position.set(px, gy, pz); return;
    }
    n.state = 'dead'; n.obj.visible = false;
  }
  const lineFor = () => { const r = Math.random(); if (X.xmas && r < 0.5) return XMAS_LINES[Math.floor(Math.random() * XMAS_LINES.length)]; if (S.mode === 'drive' && r < 0.18) return DRIVE_LINES[Math.floor(Math.random() * DRIVE_LINES.length)]; return LINES[Math.floor(Math.random() * LINES.length)]; };
  const v3 = new THREE.Vector3();
  let said = 0;
  function stepNpcs(dt) {
    const me = pos(); let b = 0;
    for (const n of npcs) {
      if (!X.npcOn) { n.obj.visible = false; continue; }
      if (n.state === 'dead') { n.chk -= dt; if (n.chk < 0) { n.chk = 0.4 + Math.random(); respawn(n, me); } continue; }
      const dx = me.x - n.x, dz = me.z - n.z, d = Math.hypot(dx, dz);
      if (d > 170) { n.state = 'dead'; n.obj.visible = false; continue; }
      n.t -= dt; n.cool -= dt;
      if (n.state === 'walk') {
        n.v += (n.tv - n.v) * Math.min(1, dt * 3);
        n.chk -= dt; if (n.chk < 0) { n.chk = 0.5; const r = world.nearestRoad(n.x, n.z, p => p.type !== 'motorway'); if (r) { const sd = Math.atan2(r.seg.bx - r.seg.ax, r.seg.bz - r.seg.az), rel = Math.atan2(Math.sin(n.h - sd), Math.cos(n.h - sd)); n.h = (Math.abs(rel) < Math.PI / 2 ? sd : sd + Math.PI) + (Math.random() - 0.5) * 0.3; const off = r.d - (r.seg.hw || 3); if (off < 0.7) n.h += (Math.atan2(n.x - r.x, n.z - r.z) - n.h) * 0.6; else if (off > 7) n.h += (Math.atan2(r.x - n.x, r.z - n.z) - n.h) * 0.6; } }
        if (n.t < 0) { n.state = 'idle'; n.t = 2 + Math.random() * 6; }
      } else if (n.state === 'idle') { n.v *= Math.max(0, 1 - dt * 5); if (n.t < 0) { n.state = 'walk'; n.t = 6 + Math.random() * 14; n.h += (Math.random() - 0.5) * 3; } }
      else if (n.state === 'talk') { n.v *= Math.max(0, 1 - dt * 6); n.h += (Math.atan2(dx, dz) - n.h) * Math.min(1, dt * 4) * (Math.abs(Math.atan2(Math.sin(Math.atan2(dx, dz) - n.h), Math.cos(Math.atan2(dx, dz) - n.h))) > 0.05 ? 1 : 0); if (n.sayT <= 0) { n.state = 'walk'; n.t = 6; } }
      let nx = n.x + Math.sin(n.h) * n.v * dt, nz = n.z + Math.cos(n.h) * n.v * dt;
      const c = world.collide(nx, nz, 0.4, n.obj.position.y); if (c.hit) { n.h += 2 + Math.random(); } nx = c.x; nz = c.z;
      const gy = world.heightAt(nx, nz); if (gy === gy) { n.x = nx; n.z = nz; n.obj.position.set(nx, gy, nz); }
      n.obj.rotation.y = n.h; n.phase += n.v * dt * 3.2; animatePerson(n.obj, n.phase, Math.min(0.7, n.v * 0.5));
      if (n.state === 'talk') { const arm = n.obj.userData.limbs[3]; arm.rotation.x = -2.5 + Math.sin(performance.now() / 160 + n.ph) * 0.4; }
      // speech
      if (n.sayT > 0) n.sayT -= dt;
      else if (d < 13 && n.cool < 0 && said < 3 && Math.random() < dt * 0.9) { n.say = lineFor(); n.sayT = 4.2 + n.say.length * 0.03; n.cool = 14 + Math.random() * 16; n.state = 'talk'; said++; }
      if (n.sayT > 0 && b < bub.length) {
        v3.set(n.x, n.obj.position.y + 2.15 * n.obj.scale.y, n.z).project(camera); const el = bub[b++];
        if (v3.z < 1 && Math.abs(v3.x) < 1.1 && v3.y > -1 && v3.y < 1.05) { el.style.display = 'block'; el.textContent = n.say; el.style.left = ((v3.x + 1) / 2 * innerWidth) + 'px'; el.style.top = ((1 - v3.y) / 2 * innerHeight) + 'px'; } else el.style.display = 'none';
      }
    }
    said = 0; for (; b < bub.length; b++) bub[b].style.display = 'none';
    said = 0; for (const n of npcs) if (n.sayT > 0) said++;
  }

  // ================= Christmas =================
  const sph = new THREE.SphereGeometry(0.5, 10, 8), box = new THREE.BoxGeometry(1, 1, 1), cone = new THREE.ConeGeometry(0.5, 1, 10), cyl = new THREE.CylinderGeometry(0.5, 0.5, 1, 10), tor = new THREE.TorusGeometry(0.5, 0.12, 6, 14), oct = new THREE.OctahedronGeometry(0.5);
  for (const g of [sph, box, cone, cyl, tor, oct]) g.userData.shared = true;
  const mats = new Map(); const lam = (c, em = 0) => { const k = c + ':' + em; let m = mats.get(k); if (!m) { m = new THREE.MeshLambertMaterial({ color: c, emissive: em ? new THREE.Color(c).multiplyScalar(em) : 0x000000 }); mats.set(k, m); } return m; };
  const bulbA = new THREE.MeshBasicMaterial({ color: 0xffffff }), bulbB = new THREE.MeshBasicMaterial({ color: 0xffffff }), bulbG = new THREE.SphereGeometry(0.1, 6, 5); bulbG.userData.shared = true;
  const BC = [0xff2a2a, 0x2aff5a, 0xffd23a, 0x3a7dff, 0xfff0d0, 0xff5ad0].map(c => new THREE.Color(c));
  const RED = 0xd8202a, GRN = 0x1f7a3a, WHT = 0xf6f6fa, GLD = 0xffc83a, BRN = 0x6a4428;
  const P_ = (g, c, em, x, y, z, sx, sy, sz, rx = 0, ry = 0, rz = 0) => ({ g, c, em, x, y, z, sx, sy, sz, rx, ry, rz });
  const PROPS = {
    snowman: { s: 1.5, parts: [P_(sph, WHT, 0.25, 0, 0.6, 0, 1.2, 1.2, 1.2), P_(sph, WHT, 0.25, 0, 1.5, 0, 0.9, 0.9, 0.9), P_(sph, WHT, 0.25, 0, 2.15, 0, 0.64, 0.64, 0.64), P_(cyl, 0x15151a, 0, 0, 2.55, 0, 0.42, 0.35, 0.42), P_(cyl, 0x15151a, 0, 0, 2.4, 0, 0.7, 0.05, 0.7), P_(cone, 0xff7a1a, 0.3, 0, 2.15, 0.36, 0.1, 0.4, 0.1, 1.57), P_(tor, RED, 0.2, 0, 1.88, 0, 0.9, 0.9, 0.5, 1.57), P_(sph, 0x111111, 0, -0.1, 2.25, 0.29, 0.07, 0.07, 0.07), P_(sph, 0x111111, 0, 0.1, 2.25, 0.29, 0.07, 0.07, 0.07), P_(sph, 0x111111, 0, 0, 1.5, 0.43, 0.09, 0.09, 0.09), P_(sph, 0x111111, 0, 0, 1.25, 0.44, 0.09, 0.09, 0.09)] },
    santa: { s: 1.4, parts: [P_(cone, RED, 0.35, 0, 1.0, 0, 1.8, 2.0, 1.8), P_(cyl, 0x151515, 0, 0, 0.95, 0, 1.18, 0.16, 1.18), P_(sph, GLD, 0.5, 0, 0.95, 0.6, 0.2, 0.18, 0.05), P_(sph, 0xf1c9a5, 0.2, 0, 2.2, 0, 0.6, 0.6, 0.6), P_(sph, WHT, 0.3, 0, 2.0, 0.22, 0.52, 0.46, 0.3), P_(cone, RED, 0.35, 0, 2.7, 0, 0.7, 0.8, 0.7), P_(sph, WHT, 0.4, 0, 3.1, 0, 0.2, 0.2, 0.2), P_(tor, WHT, 0.3, 0, 2.42, 0, 0.7, 0.7, 0.4, 1.57), P_(sph, WHT, 0.3, -0.75, 1.3, 0.1, 0.35, 0.35, 0.35), P_(sph, WHT, 0.75, 1.3, 0.1, 0.35, 0.35, 0.35), P_(box, 0x151515, 0, -0.3, 0.1, 0.1, 0.4, 0.2, 0.5), P_(box, 0x151515, 0, 0.3, 0.1, 0.1, 0.4, 0.2, 0.5)] },
    reindeer: { s: 1.5, parts: [P_(box, BRN, 0.2, 0, 1.2, 0, 0.6, 0.7, 1.3), P_(box, BRN, 0.2, 0, 1.9, 0.65, 0.3, 0.7, 0.3, 0.5), P_(box, BRN, 0.2, 0, 2.25, 0.85, 0.34, 0.36, 0.5), P_(sph, 0xff2a2a, 1.2, 0, 2.2, 1.12, 0.14, 0.14, 0.14), P_(cyl, 0xcaa070, 0.1, -0.2, 2.65, 0.8, 0.05, 0.6, 0.05, 0, 0, 0.5), P_(cyl, 0xcaa070, 0.1, 0.2, 2.65, 0.8, 0.05, 0.6, 0.05, 0, 0, -0.5), P_(box, BRN, 0.2, -0.22, 0.45, 0.5, 0.14, 0.9, 0.14), P_(box, BRN, 0.2, 0.22, 0.45, 0.5, 0.14, 0.9, 0.14), P_(box, BRN, 0.2, -0.22, 0.45, -0.5, 0.14, 0.9, 0.14), P_(box, BRN, 0.2, 0.22, 0.45, -0.5, 0.14, 0.9, 0.14)] },
    tree: { s: 1.8, parts: [P_(cyl, BRN, 0, 0, 0.25, 0, 0.3, 0.5, 0.3), P_(cone, GRN, 0.25, 0, 1.2, 0, 2.0, 1.6, 2.0), P_(cone, GRN, 0.25, 0, 2.2, 0, 1.6, 1.4, 1.6), P_(cone, GRN, 0.25, 0, 3.1, 0, 1.1, 1.2, 1.1), P_(oct, GLD, 1.2, 0, 3.85, 0, 0.5, 0.5, 0.5), P_(sph, RED, 0.6, 0.7, 0.9, 0.3, 0.2, 0.2, 0.2), P_(sph, 0x3a7dff, 0.6, -0.6, 1.2, 0.5, 0.2, 0.2, 0.2), P_(sph, GLD, 0.8, 0.3, 1.9, 0.5, 0.18, 0.18, 0.18), P_(sph, RED, 0.6, -0.4, 2.4, -0.4, 0.18, 0.18, 0.18), P_(sph, 0xff5ad0, 0.6, 0.4, 2.9, 0.2, 0.16, 0.16, 0.16), P_(box, RED, 0.2, 0.9, 0.2, 0.7, 0.5, 0.4, 0.5), P_(box, GLD, 0.3, -0.9, 0.2, 0.6, 0.4, 0.4, 0.4)] },
    presents: { s: 1.2, parts: [P_(box, RED, 0.3, 0, 0.35, 0, 0.9, 0.7, 0.9), P_(box, GLD, 0.6, 0, 0.35, 0, 0.12, 0.72, 0.92), P_(box, GLD, 0.6, 0, 0.35, 0, 0.92, 0.72, 0.12), P_(box, 0x3a7dff, 0.3, 0.9, 0.25, 0.2, 0.6, 0.5, 0.6), P_(box, WHT, 0.5, 0.9, 0.25, 0.2, 0.1, 0.52, 0.62), P_(box, GRN, 0.3, -0.7, 0.3, 0.5, 0.7, 0.6, 0.7), P_(box, RED, 0.5, -0.7, 0.3, 0.5, 0.1, 0.62, 0.72), P_(sph, GLD, 0.8, 0, 0.8, 0, 0.3, 0.2, 0.3)] },
    cane: { s: 1.4, parts: [P_(cyl, RED, 0.4, 0, 0.3, 0, 0.16, 0.6, 0.16), P_(cyl, WHT, 0.4, 0, 0.8, 0, 0.17, 0.4, 0.17), P_(cyl, RED, 0.4, 0, 1.2, 0, 0.16, 0.4, 0.16), P_(cyl, WHT, 0.4, 0, 1.6, 0, 0.17, 0.4, 0.17), P_(cyl, RED, 0.4, 0, 2.0, 0, 0.16, 0.4, 0.16), P_(tor, RED, 0.5, 0.25, 2.25, 0, 0.6, 0.6, 0.6)] },
    ginger: { s: 1.6, parts: [P_(box, 0xb9773a, 0.2, 0, 0.7, 0, 2.2, 1.4, 1.8), P_(cone, WHT, 0.4, 0, 1.9, 0, 2.7, 1.2, 2.7, 0, 0.785), P_(box, RED, 0.3, 0, 0.45, 0.91, 0.5, 0.9, 0.05), P_(sph, RED, 0.8, -0.7, 0.95, 0.92, 0.18, 0.18, 0.05), P_(sph, GRN, 0.8, 0.7, 0.95, 0.92, 0.18, 0.18, 0.05), P_(sph, GLD, 0.8, 0, 1.3, 0.92, 0.2, 0.2, 0.05)] },
    nutcracker: { s: 1.5, parts: [P_(box, RED, 0.3, 0, 0.8, 0, 0.6, 1.0, 0.4), P_(box, GLD, 0.6, 0, 0.85, 0.21, 0.5, 0.12, 0.02), P_(box, 0x151515, 0, -0.17, 0.15, 0, 0.18, 0.3, 0.2), P_(box, 0x151515, 0, 0.17, 0.15, 0, 0.18, 0.3, 0.2), P_(sph, 0xf1c9a5, 0.2, 0, 1.55, 0, 0.42, 0.42, 0.42), P_(cyl, 0x151515, 0, 0, 1.95, 0, 0.4, 0.5, 0.4), P_(sph, GLD, 0.8, 0, 2.22, 0, 0.14, 0.14, 0.14), P_(box, WHT, 0.4, 0, 1.4, 0.2, 0.3, 0.1, 0.08)] },
    penguin: { s: 1.3, parts: [P_(sph, 0x15161c, 0.1, 0, 0.9, 0, 1.0, 1.7, 0.8), P_(sph, WHT, 0.35, 0, 0.85, 0.2, 0.7, 1.3, 0.5), P_(cone, 0xff9a1a, 0.4, 0, 1.45, 0.45, 0.14, 0.3, 0.14, 1.57), P_(sph, 0x111111, 0, -0.1, 1.55, 0.35, 0.07, 0.07, 0.07), P_(sph, 0x111111, 0, 0.1, 1.55, 0.35, 0.07, 0.07, 0.07), P_(tor, RED, 0.3, 0, 1.25, 0, 0.7, 0.7, 0.4, 1.57), P_(box, 0xff9a1a, 0.3, -0.2, 0.05, 0.15, 0.25, 0.1, 0.35), P_(box, 0xff9a1a, 0.3, 0.2, 0.05, 0.15, 0.25, 0.1, 0.35)] },
    ornament: { s: 1.6, parts: [P_(cyl, 0x8a8a90, 0, 0, 0.1, 0, 0.5, 0.2, 0.5), P_(sph, RED, 0.7, 0, 1.2, 0, 1.8, 1.8, 1.8), P_(cyl, 0xc9c9d0, 0.4, 0, 2.15, 0, 0.35, 0.25, 0.35), P_(tor, GLD, 0.7, 0, 2.45, 0, 0.3, 0.3, 0.3)] },
    star: { s: 1.2, parts: [P_(cyl, 0x8a8a90, 0, 0, 1.5, 0, 0.1, 3.0, 0.1), P_(oct, GLD, 1.4, 0, 3.3, 0, 1.4, 1.4, 0.4), P_(oct, 0xfff0a0, 1.2, 0, 3.3, 0, 0.8, 0.8, 0.5)] },
  };
  const KEYS = Object.keys(PROPS), tmpM = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), sc = new THREE.Vector3(), pp = new THREE.Vector3(), lm = new THREE.Matrix4(), col = new THREE.Color();
  const rnd = (a, b) => { const x = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return x - Math.floor(x); };
  function decorate(t, grp, H, nearRoad) {
    const R = i => rnd(t.tx * 1.7 + i, t.ty * 2.3 - i * 0.37);
    // 1) light strings along building eaves
    const segs = new Set(); if (t.bgrid) for (const a of t.bgrid.values()) for (const s of a) segs.add(s);
    const bulbs = []; let nb = 0;
    for (const s of segs) { const L = Math.hypot(s[2] - s[0], s[3] - s[1]); if (L < 2.5) continue; const n = Math.min(40, Math.floor(L / 1.0)), gy = H(s[0], s[1]);
      const hgt = Math.max(2.2, Math.min(3.6, (s[4] - gy) * 0.85)); for (let i = 0; i <= n && nb < 2600; i++) { const u = i / n, x = s[0] + (s[2] - s[0]) * u, z = s[1] + (s[3] - s[1]) * u, g = H(x, z); bulbs.push(x, g + hgt - 0.13 * Math.sin(u * n * Math.PI), z, nb++ % BC.length); } }
    // 2) lights spiralling round tall trees
    if (t.solids) { let nt = 0; for (const s of t.solids) { if (nt > 45) break; const gy = H(s[0], s[1]); if (s[3] - gy < 13 || s[2] < 0.4) continue; nt++;
      for (let k = 0; k < 34; k++) { const h = 1.2 + k * 0.28, a = k * 0.95, r = Math.max(0.25, (9.8 - h) * 0.3); bulbs.push(s[0] + Math.cos(a) * r, gy + h, s[1] + Math.sin(a) * r, (k + nt) % BC.length); } } }
    if (bulbs.length) for (const [mat, par] of [[bulbA, 0], [bulbB, 1]]) { const idx = []; for (let i = 0; i < bulbs.length; i += 4) if ((i / 4 + (i / 4 > 0 ? 0 : 0)) % 2 === par) idx.push(i);
      const im = new THREE.InstancedMesh(bulbG, mat, idx.length); idx.forEach((bi, j) => { tmpM.makeTranslation(bulbs[bi], bulbs[bi + 1], bulbs[bi + 2]); im.setMatrixAt(j, tmpM); im.setColorAt(j, BC[bulbs[bi + 3]]); }); im.frustumCulled = false; im.userData.xm = 1; grp.add(im); }
    // 3) scenes: inflatables, trees, reindeer, presents... placed beside buildings, away from the road
    const spots = []; const sa = [...segs]; const want = Math.min(26, 6 + Math.floor(sa.length / 6));
    for (let i = 0; i < want && sa.length; i++) { const s = sa[Math.floor(R(i * 3.1) * sa.length)], u = 0.2 + R(i * 5.7) * 0.6, L = Math.hypot(s[2] - s[0], s[3] - s[1]) || 1, nx = -(s[3] - s[1]) / L, nz = (s[2] - s[0]) / L;
      for (const sd of [1, -1]) { const d = 3 + R(i * 7.3) * 2.5, x = s[0] + (s[2] - s[0]) * u + nx * d * sd, z = s[1] + (s[3] - s[1]) * u + nz * d * sd; if (x < 2 || z < 2 || x > TS - 2 || z > TS - 2) continue; if (nearRoad(x, z, 1.5)) continue; if (t.bgrid && t.bgrid.has(((x / 16) | 0) * 1000 + ((z / 16) | 0)) && R(i + 9) < 0.5) continue; spots.push([x, z, Math.atan2(-nx * sd, -nz * sd), KEYS[Math.floor(R(i * 11.9) * KEYS.length)]]); break; } }
    const byType = {}; for (const sp of spots) (byType[sp[3]] = byType[sp[3]] || []).push(sp);
    for (const [k, list] of Object.entries(byType)) { const def = PROPS[k]; def.parts.forEach(part => { const im = new THREE.InstancedMesh(part.g, lam(part.c, part.em), list.length);
      list.forEach((sp, j) => { const gy = H(sp[0], sp[1]); e.set(0, sp[2], 0); q.setFromEuler(e); lm.compose(pp.set(part.x * def.s, part.y * def.s, part.z * def.s), new THREE.Quaternion().setFromEuler(e.set(part.rx, part.ry, part.rz)), sc.set(part.sx * def.s, part.sy * def.s, part.sz * def.s));
        tmpM.compose(pp.set(sp[0], gy, sp[1]), q.setFromEuler(e.set(0, sp[2], 0)), sc.set(1, 1, 1)); tmpM.multiply(lm); im.setMatrixAt(j, tmpM); });
      im.castShadow = true; im.frustumCulled = false; grp.add(im); }); }
  }
  function setXmas(on) {
    X.xmas = on; HOOKS.decorate = on ? decorate : null;
    for (const t of world.tiles.values()) if (t.status === 'built' && t.level > 0) t.level = -1; // rebuild the near tiles with (or without) decorations
    toast(on ? '🎄 Christmas mode on' : 'Christmas mode off', 1400);
    if (on) { setSnowfall(X.dens > 0 ? X.dens : 0.4); }
  }
  function setSnowfall(d) { // 0 = off
    X.dens = d;
    if (d <= 0) { sky.weather = 'clear'; sky.wT = 1e7; } else { sky.weather = 'snow'; sky.wT = 1e7; if (G.MD) G.MD.live = false; }
    const sn = sky.snow; if (sn) { const N = sky.snowPos.length / 3; sn.geometry.setDrawRange(0, Math.max(50, Math.floor(N * Math.min(1, d)))); sn.material.size = 0.22 + d * 0.3; sn.material.opacity = 0.55 + d * 0.4; sn.material.needsUpdate = true; }
  }
  let ft = 0;
  function update(dt) {
    stepNpcs(dt);
    if (X.snowLock !== null) ENV.snowCover.value = X.snowLock;
    if (X.holdNight) { ENV.hour = 21.5; sky.rate = 0; }
    if (X.xmas) { ft += dt; const a = 0.55 + 0.45 * Math.sin(ft * 3), b = 0.55 + 0.45 * Math.sin(ft * 3 + Math.PI); bulbA.color.setScalar(a); bulbB.color.setScalar(b); }
  }
  return { X, update, setXmas, setSnowfall, setNight(on) { X.holdNight = on; if (on) { ENV.hour = 21.5; sky.rate = 0; } else sky.rate = 1; }, setSnowGround(v) { X.snowLock = v === null ? null : v; }, setNpcs(on) { X.npcOn = on; } };
}
