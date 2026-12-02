import * as THREE from './three.module.min.js';

// Printer assembly walkthrough. The printer cannot print until this is finished.
const KEY = 'printlab-built';
export const isBuilt = () => localStorage.getItem(KEY) === '1';
const $ = s => document.querySelector(s);

const mat = (c, r = .5, m = .1) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m });
const M = {
  frame: mat('#3a4445', .4, .6), rail: mat('#c4cac2', .3, .8), dark: mat('#202829', .5, .3), belt: mat('#2f3b3c', .6, .2),
  screen: mat('#1c2a2c', .3, .2), spool: mat('#2878dd', .35, .05), tube: mat('#e9e6dc', .3, 0), handle: mat('#e0a04a', .5, 0),
  wire: mat('#e7a33e', .6, 0), steel: mat('#9aa39d', .3, .7)
};
function box(p, size, pos, m) { const o = new THREE.Mesh(new THREE.BoxGeometry(...size), m); o.position.set(...pos); o.castShadow = o.receiveShadow = true; p.add(o); return o }
function cyl(p, r, h, pos, m, axis = 'y') { const o = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 20), m); o.position.set(...pos); if (axis === 'x') o.rotation.z = Math.PI / 2; if (axis === 'z') o.rotation.x = Math.PI / 2; o.castShadow = true; p.add(o); return o }
function tube(p, pts, r, m) { const c = new THREE.CatmullRomCurve3(pts.map(a => new THREE.Vector3(...a))); const o = new THREE.Mesh(new THREE.TubeGeometry(c, 48, r, 10), m); o.castShadow = true; p.add(o); return o }

// tray = where the part sits unpacked; final = where it is installed (group origin)
const PARTS = {
  base: { tray: [-4.2, 0, 3.9], final: [0, 0, 0], make: g => { box(g, [3.2, .5, 2.3], [0, .25, 0], M.frame); box(g, [2.9, .06, 2], [0, .53, 0], M.dark); box(g, [2.2, .05, 1.6], [0, .56, -.1], M.belt); box(g, [.9, .5, .9], [1.2, .75, -.7], M.dark) } },
  gantry: { tray: [-1.2, 0, 3.9], final: [0, .5, -.2], make: g => { for (const x of [-1.15, 1.15]) box(g, [.22, 3.2, .22], [x, 1.6, 0], M.rail); box(g, [2.52, .22, .22], [0, 3.2, 0], M.rail); cyl(g, .035, 3.1, [0, 1.6, -.25], M.steel); box(g, [.6, .5, .5], [0, 2.4, 0], M.dark) } },
  handle: { tray: [1.4, 0, 3.9], final: [0, 3.7, -.2], make: g => { box(g, [1.6, .16, .16], [0, .08, 0], M.handle); box(g, [.16, .25, .16], [-.7, -.08, 0], M.handle); box(g, [.16, .25, .16], [.7, -.08, 0], M.handle) } },
  spool: { tray: [3.6, 0, 3.9], final: [2.1, .5, -.2], make: g => { box(g, [.12, 1.4, .12], [0, .7, 0], M.rail); box(g, [.9, .1, .1], [.4, 1.35, 0], M.rail); cyl(g, .42, .3, [.8, 1.35, 0], M.spool, 'x'); cyl(g, .44, .04, [.8, 1.35, .15], M.dark, 'x'); cyl(g, .44, .04, [.8, 1.35, -.15], M.dark, 'x') } },
  screen: { tray: [5.8, 0, 3.9], final: [0, .5, 1.22], make: g => { box(g, [1.1, .7, .1], [0, .45, 0], M.screen); box(g, [1, .6, .02], [0, .45, .06], mat('#7fa7a0', .2, 0)); box(g, [.18, .1, .2], [0, 0, -.1], M.dark) } },
  tube: { tray: [-4.5, 0, 6.5], final: [0, 0, 0], make: g => { tube(g, [[2.9, 1.85, -.2], [2.2, 2.8, -.4], [1.1, 3.6, -.4], [.35, 3.85, -.3]], .04, M.tube) } },
  cables: { tray: [1.5, 0, 6.5], final: [0, 0, 0], make: g => { [-.25, 0, .25].forEach((dx, i) => tube(g, [[-1.2 + dx, .6, -1.1], [-1.5 + dx, 1.6, -1.0], [-1.3 + dx, 2.6, -.6], [-1.15 + dx, 3.4, -.45]], .035, [M.wire, M.belt, M.rail][i])) } },
  switch: { tray: [4, 0, 6.5], final: [-1.2, .25, -1.3], make: g => { box(g, [.6, .36, .22], [0, 0, 0], M.dark); box(g, [.2, .14, .03], [0, 0, .13], M.wire) } },
  power: { tray: [-6.2, 0, 6.5], final: [0, .2, -1.45], make: g => { box(g, [.5, .3, .3], [0, 0, 0], M.dark); tube(g, [[.25, 0, 0], [.6, 0, .4], [.9, .1, .9], [.9, .1, 1.5]], .045, M.dark) } },
  extras: { tray: [-6, 0, 3.9], final: null, make: g => { box(g, [.7, .5, .6], [0, .25, 0], M.dark); box(g, [.5, .05, .4], [0, .53, 0], M.rail); cyl(g, .03, .9, [.9, .03, 0], M.handle, 'x') } },
  hardware: { tray: [6, 0, 6.5], final: null, make: g => { for (let i = 0; i < 4; i++) { const x = -.3 + i * .2; cyl(g, .035, .18, [x, .035, 0], M.steel, 'x'); cyl(g, .06, .04, [x + .09, .035, 0], M.steel, 'x') } } }
};

const STEPS = [
  { title: 'Unpack and inspect', text: 'Everything is on the tray. Set the pre-assembled base down first. Lift it by the frame, never by the cables. Check the screws, tools and card are in the pack.', parts: ['base'], q: 'How do you lift the printer?', choices: ['By the frame', 'By the cables', 'By the screen'], correct: 0, why: 'Lift by the frame. Pulling on cables can damage the wiring.' },
  { title: 'Mount the XZ gantry', text: 'Stand the gantry on the base with the front aligned. Secure it from the front with two M4x16 socket button head screws.', parts: ['gantry'], q: 'Which screw secures the gantry from the front?', choices: ['M4x16 socket button head', 'M5x14 button head', 'M3x8 self-tapping'], correct: 0, why: 'M4x16 from the front. The bottom takes two M5x45 screws.' },
  { title: 'Install the spool holder', text: 'Fix the material rack to the side of the base with one M5x40 socket button head screw, then fit the PTFE tube to the extruder.', parts: ['spool', 'tube'], q: 'Which screw fixes the material rack?', choices: ['M5x40 socket button head', 'M4x16 socket button head', 'M3x10 screw'], correct: 0, why: 'M5x40 holds the rack. The tube guides filament to the extruder.' },
  { title: 'Attach the top handle', text: 'Align the handle with the top of the Z extrusion and fasten it with two M5x14 screws.', parts: ['handle'], q: 'How many M5x14 screws hold the handle?', choices: ['One', 'Two', 'Four'], correct: 1, why: 'Two M5x14 screws, one on each side.' },
  { title: 'Connect the cables', text: 'Plug in the labelled X, Z and E stepper and limit switch wires. Match the labels and never force a plug.', parts: ['cables'], q: 'How do you connect the stepper wires?', choices: ['Match the labels', 'Any socket works', 'Force them in'], correct: 0, why: 'Each wire is labelled for one socket.' },
  { title: 'Mount the screen', text: 'Connect the screen ribbon, then slide the display into its bracket on the front of the base.', parts: ['screen'], q: 'Where does the screen mount?', choices: ['In its bracket on the base', 'On top of the handle', 'Taped to the spool'], correct: 0, why: 'The bracket is on the front of the base.' },
  { title: 'Set the voltage', text: 'Check the voltage selector matches your outlet before you plug in the power cord.', parts: ['switch', 'power'], q: 'Which setting is right for a US outlet?', choices: ['115V', '230V'], correct: 0, why: 'US outlets are 115V. Set the selector to match your outlet.' },
  { title: 'Check and level the bed', text: 'Check belt tension and the Z limit switch, home all axes, then level the bed. Only then is the printer ready.', parts: [], q: 'What comes before the first print?', choices: ['Home all axes, then level the bed', 'Start a print straight away', 'Remove the limit switches'], correct: 0, why: 'Homing and leveling make the first layer stick.' }
];

let ui, scene, cam, renderer, running = false, loopId = 0, finished = false, onBuiltCb = null;
const parts = {}, anims = [];
let cur = 0, answered = false, installed = false;
const orbit = { theta: .62, phi: 1.0, r: 19 }, target = new THREE.Vector3(0, 1.6, 3.2);
const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

function placeCam() {
  orbit.phi = THREE.MathUtils.clamp(orbit.phi, .3, 1.45);
  cam.position.set(target.x + orbit.r * Math.sin(orbit.phi) * Math.sin(orbit.theta), target.y + orbit.r * Math.cos(orbit.phi), target.z + orbit.r * Math.sin(orbit.phi) * Math.cos(orbit.theta));
  cam.lookAt(target);
}
function fit() { const w = ui.canvas.clientWidth, h = ui.canvas.clientHeight; if (!w || !h) return; renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix() }

function init() {
  ui = { root: $('#assembly'), canvas: $('#asm-canvas'), count: $('#asm-count'), title: $('#asm-title'), text: $('#asm-text'), choices: $('#asm-choices'), feedback: $('#asm-feedback'), action: $('#asm-action'), close: $('#asm-close') };
  renderer = new THREE.WebGLRenderer({ canvas: ui.canvas, antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5));
  renderer.shadowMap.enabled = true;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  scene = new THREE.Scene(); scene.background = new THREE.Color('#1b2528');
  cam = new THREE.PerspectiveCamera(35, 1, .1, 100);
  scene.add(new THREE.HemisphereLight('#f3f4e8', '#40494a', 2.2));
  const sun = new THREE.DirectionalLight('#fff1d9', 2.6); sun.position.set(-5, 9, 6); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); scene.add(sun);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 40), mat('#2a3537', .9, 0)); floor.rotation.x = -Math.PI / 2; floor.position.y = -.02; floor.receiveShadow = true; scene.add(floor);
  const tray = new THREE.Mesh(new THREE.BoxGeometry(14, .1, 5), mat('#8d9993', .8, 0)); tray.position.set(0, -.05, 5.2); tray.receiveShadow = true; scene.add(tray);
  for (const [key, def] of Object.entries(PARTS)) {
    const obj = new THREE.Group(); def.make(obj); scene.add(obj);
    const entry = { obj, def };
    if (def.final) {
      obj.position.set(...def.final); obj.updateMatrixWorld(true);
      const b = new THREE.Box3().setFromObject(obj), size = b.getSize(new THREE.Vector3()), c = b.getCenter(new THREE.Vector3());
      const ghost = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(size.x, size.y, size.z)), new THREE.LineBasicMaterial({ color: '#bbd87a' }));
      ghost.position.copy(c); ghost.visible = false; scene.add(ghost); entry.ghost = ghost;
    }
    parts[key] = entry;
  }
  let drag = null;
  ui.canvas.addEventListener('pointerdown', e => { drag = { x: e.clientX, y: e.clientY }; ui.canvas.setPointerCapture(e.pointerId) });
  ui.canvas.addEventListener('pointermove', e => { if (!drag) return; orbit.theta -= (e.clientX - drag.x) * .006; orbit.phi += (e.clientY - drag.y) * .005; drag = { x: e.clientX, y: e.clientY } });
  const stopDrag = () => { drag = null }; ui.canvas.addEventListener('pointerup', stopDrag); ui.canvas.addEventListener('pointercancel', stopDrag);
  window.addEventListener('resize', () => { if (!ui.root.hidden) fit() });
  ui.action.addEventListener('click', onAction);
  ui.close.addEventListener('click', close);
  { const sk = document.createElement('button'); sk.className = 'asm-skip'; sk.type = 'button'; sk.textContent = 'Skip to print';
    sk.addEventListener('click', () => { localStorage.setItem(KEY, '1'); close(); if (onBuiltCb) onBuiltCb() });
    ui.close.before(sk) }
}

function frame(token) {
  if (!running || token !== loopId) return;
  requestAnimationFrame(() => frame(token));
  const now = performance.now();
  for (let i = anims.length - 1; i >= 0; i--) {
    const a = anims[i]; if (now < a.start) continue;
    const t = Math.min(1, (now - a.start) / a.dur);
    a.o.position.lerpVectors(a.from, a.to, ease(t));
    if (t >= 1) { anims.splice(i, 1); a.done() }
  }
  placeCam(); renderer.render(scene, cam);
}

function install(keys) {
  return new Promise(resolve => {
    if (!keys.length) { resolve(); return }
    const t0 = performance.now(); let left = keys.length;
    keys.forEach((k, i) => {
      const p = parts[k]; if (p.ghost) p.ghost.visible = false;
      anims.push({ o: p.obj, from: p.obj.position.clone(), to: new THREE.Vector3(...p.def.final), start: t0 + i * 300, dur: 1300, done: () => { if (--left === 0) resolve() } });
    });
  });
}

function refreshAction() {
  const s = STEPS[cur], last = cur === STEPS.length - 1;
  if (finished) { ui.action.textContent = 'START PRINTING'; ui.action.disabled = false; return }
  let label;
  if (!answered) label = s.parts.length ? 'INSTALL' : last ? 'FINISH' : 'NEXT';
  else if (s.parts.length && !installed) label = 'INSTALL';
  else label = last ? 'FINISH' : 'NEXT';
  ui.action.textContent = label; ui.action.disabled = !answered;
}

function showStep(i) {
  cur = i; answered = false; installed = false;
  const s = STEPS[i];
  ui.count.textContent = 'STEP ' + (i + 1) + ' / ' + STEPS.length;
  ui.title.textContent = s.title; ui.text.textContent = s.text;
  ui.feedback.textContent = ''; ui.feedback.className = 'asm-feedback';
  ui.choices.replaceChildren();
  s.choices.forEach((c, k) => {
    const b = document.createElement('button'); b.type = 'button';
    b.className = 'asm-choice' + (k === s.correct ? ' is-correct' : '');
    const span = document.createElement('span'); span.textContent = c; b.append(span);
    if (k === s.correct) { const tag = document.createElement('i'); tag.textContent = '✓ CORRECT'; b.append(tag) }
    b.addEventListener('click', () => pick(k));
    ui.choices.append(b);
  });
  Object.values(parts).forEach(p => { if (p.ghost) p.ghost.visible = false });
  s.parts.forEach(k => { if (parts[k].ghost) parts[k].ghost.visible = true });
  refreshAction();
}

function pick(k) {
  const s = STEPS[cur];
  ui.choices.querySelectorAll('.asm-choice').forEach((b, j) => b.classList.toggle('is-wrong', j !== s.correct && j === k));
  if (k === s.correct) { answered = true; ui.feedback.textContent = '✓ ' + s.why; ui.feedback.className = 'asm-feedback good' }
  else { ui.feedback.textContent = 'Not that one. The highlighted answer is correct.'; ui.feedback.className = 'asm-feedback' }
  refreshAction();
}

async function onAction() {
  if (finished) { close(); return }
  if (!answered) return;
  const s = STEPS[cur];
  if (s.parts.length && !installed) {
    ui.action.disabled = true; ui.action.textContent = 'INSTALLING…';
    await install(s.parts);
    installed = true; refreshAction(); return;
  }
  if (cur < STEPS.length - 1) showStep(cur + 1); else finish();
}

function finish() {
  finished = true; localStorage.setItem(KEY, '1');
  ui.count.textContent = 'BUILT';
  ui.title.textContent = 'Printer ready';
  ui.text.textContent = 'Every module is installed, the bed is homed and level. The printer can start jobs now.';
  ui.choices.replaceChildren(); ui.feedback.textContent = ''; ui.feedback.className = 'asm-feedback';
  refreshAction();
  if (onBuiltCb) onBuiltCb();
}

function close() { running = false; ui.root.hidden = true; Object.values(parts).forEach(p => { if (p.ghost) p.ghost.visible = false }) }

export function openAssembly(onBuilt) {
  if (!ui) init();
  onBuiltCb = onBuilt || null;
  Object.values(parts).forEach(p => p.obj.position.set(...p.def.tray));
  anims.length = 0; finished = false;
  ui.root.hidden = false; fit();
  running = true; loopId++; requestAnimationFrame(() => frame(loopId));
  showStep(0);
}
