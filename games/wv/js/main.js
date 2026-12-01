import * as THREE from './three.module.min.js';
import { World, TS, CFG, lonlatToTile, tileToLonLat, loadJSON, DRIVE, segDist, ENV, decode, COVC } from './world.js';
import { Life, makePerson, animatePerson, pretty } from './life.js';
import { Atlas } from './atlas.js';
import { Sky } from './sky.js';
import { initTouch, TOUCH_CSS } from './touch.js';
import { Post } from './post.js';
import { Grass } from './grass.js';
import { initGame5 } from './game5.js';
import { initModes } from './modes5.js';
import { initStart } from './start.js';
import { initExtras } from './extras6.js';
import { initHouse } from './house6.js';
import { initRoute } from './route6.js';
import { initAutoWalk } from './autowalk.js';
import { initRide } from './ride6.js';
import './roadfx6.js';
import { initPhone, initGas } from './phone6.js';

const $ = id => document.getElementById(id);
const STARTS = [
  ['Charleston, WV', -81.6326, 38.3498], ['Morgantown, WV', -79.9559, 39.6295], ['Harpers Ferry, WV', -77.7303, 39.3254],
  ['Pittsburgh, PA', -80.0029, 40.4416], ['Philadelphia, PA', -75.1652, 39.9526], ['Columbus, OH', -82.9988, 39.9612],
  ['Cleveland, OH', -81.6944, 41.4993], ['Louisville, KY', -85.7585, 38.2527], ['Lexington, KY', -84.5037, 38.0406],
  ['Baltimore, MD', -76.6122, 39.2904], ['Richmond, VA', -77.436, 37.5407], ['Roanoke, VA', -79.9414, 37.271],
].concat(CFG.starts || []);
const startList = CFG.onlyStarts ? CFG.starts : STARTS;

// ---------- renderer ----------
const canvas = $('gl');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', logarithmicDepthBuffer: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.6));
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
const postFx = new Post(renderer); // v5: HDR post-processing (bloom, grading, vignette); off on Low detail
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(62, 1, 0.4, 60000);
function resize() { renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); }
addEventListener('resize', resize); resize();
const sky = new Sky(scene, renderer);
const sea = new THREE.Mesh(new THREE.PlaneGeometry(80000, 80000).rotateX(-Math.PI / 2), new THREE.MeshPhongMaterial({ color: 0x2f6470, specular: 0xfff1cf, shininess: 60 }));
sea.position.y = 0.3; scene.add(sea);

const world = new World(scene);
const grass = new Grass(scene, world);

// ---------- player: truck + walker ----------
const truck = new THREE.Group();
{
  const body = truck.userData.body = new THREE.MeshLambertMaterial({ color: 0xffc23d }), dark = new THREE.MeshLambertMaterial({ color: 0x222628 }), glass = new THREE.MeshPhongMaterial({ color: 0x223a44, shininess: 80 });
  const add = (g, m, x, y, z) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = true; truck.add(o); return o; };
  add(new THREE.BoxGeometry(2.2, 1.0, 5.0), body, 0, 0.95, 0); add(new THREE.BoxGeometry(2.1, 1.7, 3.0), body, 0, 2.2, -0.8);
  add(new THREE.BoxGeometry(2.0, 0.8, 1.2), glass, 0, 2.0, 0.75); add(new THREE.BoxGeometry(2.24, 0.25, 5.04), dark, 0, 0.5, 0);
  truck.userData.lamp = add(new THREE.BoxGeometry(2.12, 0.5, 0.1), new THREE.MeshBasicMaterial({ color: 0xfff6d8 }), 0, 1.1, 2.52);
  // v5: soft headlight beams in the night air (a fading cone per lamp, drawn additively)
  { const bg = new THREE.ConeGeometry(2.6, 18, 20, 1, true); bg.rotateX(-Math.PI / 2); bg.translate(0, 0, 9.2);
    const bm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { k: { value: 0 } },
      vertexShader: 'varying float vz; varying vec3 vN, vV; void main(){ vz = position.z / 18.0; vec4 mv = modelViewMatrix * vec4(position,1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }',
      fragmentShader: 'uniform float k; varying float vz; varying vec3 vN, vV; void main(){ float e = pow(abs(dot(vN, vV)), 1.5); gl_FragColor = vec4(vec3(1.0, 0.95, 0.82) * k * (1.0 - vz) * (1.0 - vz) * e * 0.16, 1.0); }' });
    truck.userData.beams = [-0.75, 0.75].map(x => { const m = new THREE.Mesh(bg, bm); m.position.set(x, 1.1, 2.5); m.rotation.x = 0.06; truck.add(m); return m; }); truck.userData.beamMat = bm; }
  truck.userData.rev = add(new THREE.BoxGeometry(0.4, 0.2, 0.1), new THREE.MeshBasicMaterial({ color: 0x3a3a38 }), 0.7, 0.85, -2.53);
  truck.userData.brake = add(new THREE.BoxGeometry(2.12, 0.3, 0.1), new THREE.MeshBasicMaterial({ color: 0x6a1a10 }), 0, 1.2, -2.52);
  const hl = new THREE.SpotLight(0xfff1d0, 0, 140, 0.5, 0.45, 1.2); hl.position.set(0, 1.2, 2.4); hl.target.position.set(0, -2, 30); truck.add(hl, hl.target); truck.userData.hl = hl;
  const wg = new THREE.CylinderGeometry(0.48, 0.48, 0.4, 12); wg.rotateZ(Math.PI / 2);
  truck.userData.wheels = [[-1.05, 1.6], [1.05, 1.6], [-1.05, -1.6], [1.05, -1.6]].map(([x, z]) => add(wg, dark, x, 0.48, z));
  scene.add(truck);
}
const walker = makePerson(7, 0xffc23d); walker.visible = false; scene.add(walker);
const S = { x: 0, z: 0, y: 0, vy: 0, h: 0, vx: 0, vz: 0, steer: 0, pitch: 0, roll: 0, onRoad: true, deck: false, mode: 'drive', fwd: 0 };
const P = { x: 0, z: 0, y: 0, vy: 0, h: 0, v: 0, phase: 0, swim: false }; // walker
const life = new Life(scene, world, S);
let curLimit = 0, bumpK = 0, g5 = null, MD = null; const LAMPC = new THREE.Color(0xfff6d8);
life.stateAt = (lon, lat) => regionAt(lon, lat);
world.listeners.push((dx, dz) => { S.x += dx; S.z += dz; P.x += dx; P.z += dz; camPos.x += dx; camPos.z += dz; camLook.x += dx; camLook.z += dz; if (job) { for (const t of [job.a, job.b]) { t.x += dx; t.z += dz; } } beacon.position.x += dx; beacon.position.z += dz; if (safe) { safe.x += dx; safe.z += dz; } });

// beacon for jobs
const beacon = new THREE.Group();
{
  const bm = new THREE.MeshBasicMaterial({ color: 0xffc23d, transparent: true, opacity: 0.35, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(3, 3, 160, 20, 1, true), bm); beam.position.y = 80; beacon.add(beam);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(8, 0.5, 8, 40), new THREE.MeshBasicMaterial({ color: 0xffc23d })); ring.rotation.x = Math.PI / 2; ring.position.y = 0.6; beacon.add(ring);
  beacon.userData = { bm, ring }; beacon.visible = false; scene.add(beacon);
}

// ---------- input ----------
const keys = {};
const KM = { ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', Space: 'hb', ShiftLeft: 'run', ShiftRight: 'run' };
let camMode = 0, state = 'title', lowGfx = false, orbitA = 0;
const CAM_NAMES = ['Chase', 'High chase', 'Hood', 'Cinematic', 'Orbit', 'Overhead', 'Drone', 'Side tracking',
  'Bumper', 'Roof', 'Low wide chase', 'Far chase', 'Left shoulder', 'Right shoulder', 'Front, looking back', 'Wheel level', 'Top-down', 'Helicopter follow', 'Slow orbit', 'Fast orbit',
  'Dolly side pan', 'Trackside', 'Rear view', 'Dash cam wide', 'Lagging drone', 'Low-angle cinematic', 'Isometric', 'Satellite',
  // v7: 15 more angles
  'Ground crawl', 'Hero low angle', 'Over the shoulder, close', 'Wide establishing shot', 'Crane rise', 'Figure-eight sweep', 'Spiral out', 'Passing shot', 'Front left three-quarter', 'Front right three-quarter', 'High lagging tower', 'Telephoto from far behind', 'Wide-angle close chase', 'Look-ahead high POV', 'Pendulum swing'];
const CAMFOV = { 3: 48, 5: 50, 8: 72, 9: 68, 10: 75, 11: 55, 15: 76, 16: 55, 22: 70, 23: 86, 25: 42, 26: 34, 27: 50, 28: 80, 29: 55, 30: 60, 31: 58, 32: 62, 35: 45, 38: 55, 39: 22, 40: 100, 41: 80, 42: 66 };
const AIR_CAMS = ['Chase', 'Cockpit', 'High chase', 'Wing view', 'Tail close', 'Above', 'Orbit', 'Front view', 'Passenger window', 'Nose low'];
let camStatic = null, camSlow = false, camT = 0;
addEventListener('keydown', e => {
  const tg = e.target && e.target.tagName;
  if (tg === 'INPUT' || tg === 'SELECT' || tg === 'TEXTAREA') {
    // typing in a search box or menu only counts while the title page or the atlas is open; in play, drop stale focus so the game gets the key
    if (state === 'play' && !atlas.isOpen) e.target.blur(); else { if (e.code === 'Escape') atlas.close(); return; }
  }
  if (e.code === 'Escape' && atlas.isOpen) { atlas.close(); return; }
  if (KM[e.code]) { keys[KM[e.code]] = true; e.preventDefault(); }
  if (state !== 'play') return;
  if (atlas.isOpen) return;
  if (MD.onKey(e)) { e.preventDefault(); return; }
  if (g5.onKey(e)) { e.preventDefault(); return; }
  if (e.code === 'KeyC') { camMode = (camMode + 1) % (MD.air ? AIR_CAMS.length : CAM_NAMES.length); toast('Camera: ' + (MD.air ? AIR_CAMS : CAM_NAMES)[camMode], 900); }
  if (e.code === 'KeyR') rescue('Back on the road');
  if (e.code === 'KeyN') toggleSound();
  if (e.code === 'KeyT') toast(sky.toggleLapse(), 1200);
  if (e.code === 'BracketLeft') { sky.shift(-1); toast(sky.label(), 900); }
  if (e.code === 'BracketRight') { sky.shift(1); toast(sky.label(), 900); }
  if (e.code === 'KeyV') toast('Weather: ' + sky.cycleWeather(), 1200);
  if (e.code === 'KeyH') { honk(); }
  if (e.code === 'KeyL') { headOn = headOn === null ? !(ENV.night > 0.3) : !headOn; toast(headOn ? 'Headlights on' : 'Headlights off', 800); }
  if (e.code === 'KeyF') toggleFoot();
  if (e.code === 'KeyJ') { if (!window.__jobsOn && !job) toast('Jobs are off. Turn them on in the pause menu (Esc)', 2200); else job ? cancelJob() : newJob(); }
  if (e.code === 'KeyM') atlas.open(here());
  if (e.code === 'KeyG') { setDetail(BASE_IDS.includes(GFXID) ? (BASE_IDS.indexOf(GFXID) + 1) % 4 : 2); toast('Detail: ' + DETAIL_NAMES[DETAIL] + ' · ' + DETAIL_HINT[DETAIL], 1600); }
});
// v4 detail levels: G cycles Low → Standard → High → Ultra. High (the desktop default) draws full detail out twice as far as v3;
// Ultra doubles the fully-decorated area again. Phones and tablets start on Standard. Choice is remembered; ?detail=0..3 overrides.
const DETAIL_NAMES = ['Low', 'Standard', 'High', 'Ultra'], DETAIL_HINT = ['fastest, shorter view', 'balanced', 'twice the detail range', 'maximum detail, needs a strong GPU'];
let DETAIL = 2;
// v6 graphics modes: 25 presets. [id, name, group, base d, buildRadius, nearRadius, decoScale, post, grass level, shadow map (0 = off), shadow range, pixel ratio cap, supersample?]
const GFX = [
  ['potato', 'Potato (fastest load)', 'Lite', 0, 1, 1, 0.12, 0, 0, 0, 100, 0.5], ['tiny', 'Tiny', 'Lite', 0, 1, 1, 0.2, 0, 0, 0, 100, 0.6], ['fastload', 'Fast load', 'Lite', 0, 1, 1, 0.28, 0, 0, 0, 120, 0.75],
  ['low', 'Low', 'Lite', 0, 1, 1, 0.35, 0, 0, 0, 150, 1], ['lowsharp', 'Low, sharper', 'Lite', 0, 1, 1, 0.35, 0, 0, 0, 150, 1.5], ['lowshadow', 'Low + shadows', 'Lite', 0, 1, 1, 0.35, 0, 0, 1024, 110, 1],
  ['lowgrass', 'Low + grass', 'Lite', 1, 1, 1, 0.5, 0, 1, 0, 150, 1], ['litebal', 'Lite balanced', 'Lite', 1, 2, 1, 0.6, 0, 1, 1024, 120, 1], ['liteplus', 'Lite plus', 'Lite', 1, 2, 1, 0.8, 0, 1, 2048, 130, 1.25], ['nopost', 'Standard, no post-fx', 'Lite', 1, 2, 1, 1, 0, 1, 2048, 150, 1.25],
  ['standard', 'Standard', 'Standard', 1, 2, 1, 1, 1, 1, 2048, 150, 1.5], ['standardplus', 'Standard plus', 'Standard', 1, 2, 1, 1.15, 1, 1, 2048, 170, 1.5], ['medium', 'Medium', 'Standard', 2, 2, 1, 1.25, 1, 2, 2048, 180, 1.5],
  ['highlite', 'High, lighter', 'Standard', 2, 3, 1, 1.25, 1, 2, 2048, 200, 1.5], ['high', 'High (default)', 'Standard', 2, 3, 1, 1.5, 1, 2, 4096, 220, 1.75], ['highsharp', 'High, sharper', 'Standard', 2, 3, 1, 1.5, 1, 2, 4096, 220, 2],
  ['highlong', 'High, long view', 'Standard', 2, 4, 1, 1.5, 1, 2, 4096, 240, 1.75], ['ultralite', 'Ultra, lighter', 'Standard', 3, 4, 1, 1.5, 1, 3, 4096, 260, 1.75], ['ultra', 'Ultra', 'Standard', 3, 4, 2, 2, 1, 3, 4096, 300, 2], ['ultralong', 'Ultra, long view', 'Standard', 3, 5, 2, 2, 1, 3, 4096, 320, 2],
  ['up15', 'Upscaled 1.5× (sharper, polished)', 'Upscaled', 2, 3, 1, 1.7, 1, 2, 4096, 240, 1.5, 1], ['up2', 'Upscaled 2× supersample', 'Upscaled', 2, 3, 1, 1.7, 1, 2, 4096, 240, 2, 1], ['updetail', 'Upscaled + extra detail', 'Upscaled', 3, 4, 2, 2.4, 1, 3, 4096, 300, 2, 1],
  ['upcine', 'Upscaled cinematic', 'Upscaled', 3, 4, 2, 2.6, 1, 3, 8192, 360, 2.5, 1], ['upmax', 'Upscaled maximum (strong GPU)', 'Upscaled', 3, 5, 2, 3, 1, 3, 8192, 420, 3, 1],
].map(a => ({ id: a[0], name: a[1], grp: a[2], d: a[3], bR: a[4], nR: a[5], deco: a[6], post: a[7], grass: a[8], sh: a[9], shR: a[10], px: a[11], up: !!a[12] }));
const BASE_IDS = ['low', 'standard', 'high', 'ultra']; let GFXID = 'high';
function applyGfx(g, keepGS) {
  GFXID = g.id; if (!keepGS) resetGS(true); DETAIL = g.d; lowGfx = g.d === 0; ENV.low = lowGfx; ENV.detail = g.d;
  const deco0 = CFG.decoScale; CFG.buildRadius = g.bR; CFG.nearRadius = g.nR; CFG.decoScale = g.deco;
  postFx.enabled = !!g.post; grass.setDetail(g.grass); renderer.shadowMap.enabled = g.sh > 0; sky.setShadowRange(g.shR, g.sh || 1024);
  renderer.setPixelRatio(g.up ? g.px : Math.min(devicePixelRatio, g.px)); resize();
  scene.traverse(o => { if (o.material) o.material.needsUpdate = true; });
  if (deco0 !== g.deco && state === 'play') for (const t of world.tiles.values()) if (t.status === 'built' && t.level > 0) t.level = -1; // rebuild decoration at the new density
  try { localStorage.setItem('rr.detail', Math.min(3, g.d)); localStorage.setItem('rr.gfx', g.id); } catch (e) {}
}
function setDetail(d, keepGS) { applyGfx(GFX.find(g => g.id === BASE_IDS[d]), keepGS); }
function setGfx(id) { const g = GFX.find(x => x.id === id); if (g) { applyGfx(g); toast('Graphics: ' + g.name, 1400); } }

// v7 advanced graphics: 27 individual controls on top of the presets. Only values you change are stored (rr.gs); picking a preset clears them.
let GS = {};
const px2 = v => Math.pow(2, v);
const GS_DEFS = [
  // [key, label, group, kind, min, max, step, default(g), apply(v), fmt]
  ['scale', 'Render scale', 'Sharpness', 'r', 0.4, 3, 0.05, g => g.up ? g.px : Math.min(devicePixelRatio, g.px), v => { renderer.setPixelRatio(v); resize(); }, v => v.toFixed(2) + '×'],
  ['msaa', 'Anti-aliasing samples', 'Sharpness', 'r', 0, 8, 2, g => 4, v => { if (postFx.main.samples !== v) { postFx.main.samples = v; postFx.main.dispose(); } }, v => v ? v + '×' : 'off'],
  ['sharp', 'Sharpening', 'Sharpness', 'r', 0, 1, 0.05, g => 0.35, v => { postFx.tune.sharp = v; }, v => v.toFixed(2)],
  ['fringe', 'Lens colour fringe', 'Sharpness', 'r', 0, 0.003, 0.0001, g => 0.0004, v => { postFx.tune.fringe = v; }, v => (v * 1e4).toFixed(0)],
  ['bR', 'Build distance (rings)', 'View', 'r', 1, 6, 1, g => g.bR, v => { CFG.buildRadius = v; }, v => v],
  ['nR', 'Near-detail rings', 'View', 'r', 1, 3, 1, g => g.nR, v => { CFG.nearRadius = v; }, v => v],
  ['deco', 'Trees and props density', 'View', 'r', 0, 3, 0.05, g => g.deco, v => { const o = CFG.decoScale; CFG.decoScale = v; if (o !== v && state === 'play') for (const t of world.tiles.values()) if (t.status === 'built' && t.level > 0) t.level = -1; }, v => v.toFixed(2) + '×'],
  ['grass', 'Grass level', 'View', 'r', 0, 3, 1, g => g.grass, v => { grass.setDetail(v); }, v => ['off', 'sparse', 'normal', 'dense'][v]],
  ['far', 'Far clip distance (m)', 'View', 'r', 5000, 60000, 1000, g => 60000, v => { camera.far = v; camera.updateProjectionMatrix(); }, v => (v / 1000) + ' km'],
  ['fogm', 'Haze distance', 'View', 'r', 0.3, 3, 0.05, g => 1, v => {}, v => v.toFixed(2) + '×'],
  ['fov', 'Field of view offset', 'View', 'r', -15, 30, 1, g => 0, v => {}, v => (v > 0 ? '+' : '') + v + '°'],
  ['shOn', 'Shadows', 'Shadows', 'b', 0, 1, 1, g => g.sh > 0, v => { renderer.shadowMap.enabled = v; scene.traverse(o => { if (o.material) o.material.needsUpdate = true; }); }],
  ['shSize', 'Shadow resolution', 'Shadows', 'r', 9, 13, 1, g => Math.log2(g.sh || 1024), v => { sky.setShadowRange(sky.shR || 150, px2(v)); }, v => px2(v)],
  ['shR', 'Shadow range (m)', 'Shadows', 'r', 50, 500, 10, g => g.shR, v => { sky.setShadowRange(v, sky.sun.shadow.mapSize.x); }, v => v],
  ['post', 'Post-processing', 'Look', 'b', 0, 1, 1, g => !!g.post, v => { postFx.enabled = v; }],
  ['bloom', 'Bloom glow', 'Look', 'r', 0, 2, 0.05, g => 1, v => { postFx.tune.bloom = v; }, v => v.toFixed(2) + '×'],
  ['expo', 'Exposure', 'Look', 'r', 0.5, 1.8, 0.05, g => 1, v => { postFx.tune.expo = v; }, v => v.toFixed(2) + '×'],
  ['sat', 'Colour saturation', 'Look', 'r', -0.5, 0.6, 0.02, g => 0, v => { postFx.tune.sat = v; }, v => (v > 0 ? '+' : '') + v.toFixed(2)],
  ['con', 'Contrast', 'Look', 'r', -0.2, 0.3, 0.01, g => 0, v => { postFx.tune.con = v; }, v => (v > 0 ? '+' : '') + v.toFixed(2)],
  ['vig', 'Vignette', 'Look', 'r', 0, 0.8, 0.02, g => 0.28, v => { postFx.tune.vig = v; }, v => v.toFixed(2)],
  ['grain', 'Film grain', 'Look', 'r', 0, 0.12, 0.005, g => 0.025, v => { postFx.tune.grain = v; }, v => v.toFixed(3)],
  ['blur', 'Speed blur', 'Look', 'b', 0, 1, 1, g => true, v => { postFx.tune.blur = v ? 1 : 0; }],
  ['shafts', 'Sun glare and light shafts', 'Look', 'b', 0, 1, 1, g => true, v => { postFx.tune.shafts = v ? 1 : 0; }],
  ['precip', 'Rain and snow', 'Atmosphere', 'b', 0, 1, 1, g => true, v => {}],
  ['vfog', 'Valley fog layer', 'Atmosphere', 'b', 0, 1, 1, g => true, v => {}],
  ['clouds', 'Clouds', 'Atmosphere', 'b', 0, 1, 1, g => true, v => {}],
  ['traffic', 'Traffic and pedestrians', 'World', 'r', 0, 2, 0.1, g => 1, v => { window.__rrGS = { traffic: v }; }, v => v.toFixed(1) + '×'],
];
const gsEff = k => { const d = GS_DEFS.find(x => x[0] === k); const g = GFX.find(x => x.id === GFXID) || GFX[3]; return GS[k] !== undefined ? GS[k] : d[7](g); };
function setGS(k, v) { const d = GS_DEFS.find(x => x[0] === k); if (!d) return; GS[k] = v; try { d[8](v); localStorage.setItem('rr.gs', JSON.stringify(GS)); } catch (e) { console.warn('gfx', k, e); } }
function resetGS(quiet) {
  const had = Object.keys(GS).length; GS = {}; postFx.tune = {}; window.__rrGS = { traffic: 1 };
  try { localStorage.removeItem('rr.gs'); } catch (e) {}
  if (camera.far !== 60000) { camera.far = 60000; camera.updateProjectionMatrix(); } if (postFx.main.samples !== 4 && renderer.capabilities.isWebGL2) { postFx.main.samples = 4; postFx.main.dispose(); }
  if (!quiet && had) { const g = GFX.find(x => x.id === GFXID); if (g) applyGfx(g); }
}
function restoreGS() {
  let o = {}; try { o = JSON.parse(localStorage.getItem('rr.gs') || '{}') || {}; } catch (e) {}
  for (const [k, v] of Object.entries(o)) if (GS_DEFS.some(d => d[0] === k)) setGS(k, v);
}
function gsAfterSky() {
  if (GS.fogm !== undefined && scene.fog) { scene.fog.near *= GS.fogm; scene.fog.far = Math.max(450, scene.fog.far * GS.fogm); }
  if (GS.precip === false) { sky.rain.visible = false; sky.snow.visible = false; }
  if (GS.vfog === false) sky.vfog.visible = false;
  sky.clouds.visible = GS.clouds !== false;
}
addEventListener('keyup', e => { if (KM[e.code]) keys[KM[e.code]] = false; });
addEventListener('blur', () => { for (const k in keys) keys[k] = false; });
// first-person look: drag the mouse (or swipe) to turn and look up/down; when driving in first person the view springs back
canvas.addEventListener('pointermove', e => { if (state !== 'play' || camMode !== 2 || atlas.isOpen || ST.isDemo() || !(e.buttons & 1) || e.pointerType === 'touch') return;
  if (S.mode === 'walk') { P.h -= e.movementX * 0.004; fpPitch = Math.max(-1.2, Math.min(1.2, fpPitch - e.movementY * 0.004)); } else { fpYaw = Math.max(-2.6, Math.min(2.6, fpYaw - e.movementX * 0.005)); fpPitch = Math.max(-0.6, Math.min(0.6, fpPitch - e.movementY * 0.003)); } });
canvas.addEventListener('pointerup', () => { fpYaw = 0; });
// focus helpers: buttons must not keep focus (Space would re-press them); clicking the game gives it the keyboard, even inside an iframe
addEventListener('pointerdown', e => { try { window.focus(); } catch (x) {} }, true);
addEventListener('click', e => { const b = e.target.closest && e.target.closest('button'); if (b && state === 'play' && !b.closest('#atlas')) b.blur(); }, true);
document.addEventListener('visibilitychange', () => { for (const k in keys) keys[k] = false; });
{ const st = document.createElement('style'); st.textContent = TOUCH_CSS; document.head.appendChild(st); }
let TU = null;
for (const b of document.querySelectorAll('.tb')) {
  const k = b.dataset.k;
  const on = e => { e.preventDefault(); if (k === 'act') { toggleFoot(); return; } keys[k] = true; b.classList.add('on'); };
  const off = e => { e.preventDefault(); keys[k] = false; b.classList.remove('on'); };
  b.addEventListener('pointerdown', on); b.addEventListener('pointerup', off); b.addEventListener('pointercancel', off); b.addEventListener('pointerleave', off);
}

// ---------- sound ----------
let audio = null, soundOn = true;
function startSound() {
  try { if (audio) return; const ac = new AudioContext(); const o = ac.createOscillator(), o2 = ac.createOscillator(), f = ac.createBiquadFilter(), g = ac.createGain();
    o.type = 'sawtooth'; o2.type = 'square'; f.type = 'lowpass'; f.frequency.value = 500; g.gain.value = 0.045; o.connect(f); o2.connect(f); f.connect(g); g.connect(ac.destination); o.start(); o2.start(); audio = { ac, o, o2, g };
  } catch (e) { audio = null; }
}
function toggleSound() { soundOn = !soundOn; if (audio) audio.g.gain.value = soundOn && S.mode === 'drive' ? 0.045 : 0; toast(soundOn ? 'Sound on' : 'Sound off', 900); }
function chime(f0) { if (!audio || !soundOn) return; const { ac } = audio, o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = f0; o.type = 'triangle'; g.gain.setValueAtTime(0.15, ac.currentTime); g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + 0.6); o.connect(g); g.connect(ac.destination); o.start(); o.stop(ac.currentTime + 0.6); }

let headOn = null;
function honk() { life.hornT = performance.now() / 1000; if (!audio || !soundOn) return; const { ac } = audio, o = ac.createOscillator(), o2 = ac.createOscillator(), g = ac.createGain(); o.frequency.value = 415; o2.frequency.value = 330; o.type = o2.type = 'square'; g.gain.setValueAtTime(0.08, ac.currentTime); g.gain.setValueAtTime(0.08, ac.currentTime + 0.45); g.gain.linearRampToValueAtTime(0, ac.currentTime + 0.5); o.connect(g); o2.connect(g); g.connect(ac.destination); o.start(); o2.start(); o.stop(ac.currentTime + 0.5); o2.stop(ac.currentTime + 0.5); }
let toastT;
function toast(t, ms = 1600) { const el = $('toast'); el.textContent = t; el.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('on'), ms); }

// ---------- travel / spawn ----------
let pending = null, safe = null;
function here() { const [gx, gy] = world.toGlobal(S.mode === 'drive' ? S.x : P.x, S.mode === 'drive' ? S.z : P.z); return tileToLonLat(gx, gy); }
function travel(lon, lat, label) {
  const pb = CFG.previewBox;
  if (pb && (lon < pb[0] || lat < pb[1] || lon > pb[2] || lat > pb[3])) { toast(CFG.customMap ? 'This map pack only covers the Elk River valley. Switch to the full map on the start page to go elsewhere.' : 'This test page only includes the Charleston area. The full build covers all six states.', 3200); return; }
  if (CFG.onlyStates && mapData) { const st = regionAt(lon, lat).state; if (!CFG.onlyStates.includes(st)) { toast('This build includes ' + CFG.onlyStates.join(' and ') + ' only.', 3200); return; } }
  const [fx, fy] = lonlatToTile(lon, lat);
  world.setOrigin(Math.floor(fx), Math.floor(fy));
  const [x, z] = world.toLocal(fx, fy);
  Object.assign(S, { x, z, y: 0, vx: 0, vz: 0, vy: 0, steer: 0, mode: 'drive' });
  P.x = x; P.z = z; walker.visible = false; truck.visible = true;
  pending = { x, z, label, t: 0 }; job = null; $('job').classList.remove('on'); beacon.visible = false; camInit = false;
  life.clearAll();
  $('loading').classList.add('on');
}
const RAD0 = () => CFG.buildRadius;
function finishSpawn() {
  // snap to the nearest drivable road
  let best = null;
  const [cx, cy] = world.center;
  for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) {
    const t = world.get(cx + dx, cy + dy); if (!t || !t.pieces) continue;
    const ox = (t.tx - world.ox) * TS, oz = (t.ty - world.oy) * TS;
    for (const p of t.pieces) {
      if (!DRIVE.has(p.type) || p.type === 'service' || p.type === 'track' || p.bridge) continue;
      for (let i = 0; i < p.pts.length - 1; i++) {
        const r = segDist(pending.x - ox, pending.z - oz, p.pts[i][0], p.pts[i][1], p.pts[i + 1][0], p.pts[i + 1][1]);
        if (!best || r.d < best.d) best = { d: r.d, x: r.x + ox, z: r.z + oz, h: Math.atan2(p.pts[i + 1][0] - p.pts[i][0], p.pts[i + 1][1] - p.pts[i][1]) };
      }
    }
  }
  const x = best && best.d < 3000 ? best.x : pending.x, z = best && best.d < 3000 ? best.z : pending.z;
  S.x = x; S.z = z; S.h = best ? best.h : 0; const s = world.surface(x, z, 1e5); S.y = s.y;
  safe = { x, z }; $('loading').classList.remove('on');
  if (pending.label) toast(pending.label, 2200);
  { const R1 = CFG.buildRadius; if (R1 > 1) { CFG.buildRadius = 1; clearTimeout(window.__radT); window.__radT = setTimeout(() => { if (CFG.buildRadius === 1) CFG.buildRadius = R1; }, 4500); } } // load the nearest ring first, then widen
  pending = null; lastRegion = null; camInit = false; camPos.set(S.x, S.y + 6, S.z - 12); camLook.set(S.x, S.y + 1.5, S.z); // snap the camera to the new spot
  if (postSpawn) { const o = postSpawn; postSpawn = null; applyPost(o); }
}
function rescue(msg) {
  const ref = safe || { x: S.x, z: S.z };
  const r = world.nearestRoad(ref.x, ref.z, p => DRIVE.has(p.type));
  if (S.mode === 'walk') { P.x = ref.x; P.z = ref.z; P.y = world.heightAt(P.x, P.z); toast(msg, 1200); return; }
  const x = r ? r.x : ref.x, z = r ? r.z : ref.z;
  S.x = x; S.z = z; S.vx = S.vz = S.vy = 0; if (r) S.h = Math.atan2(r.seg.bx - r.seg.ax, r.seg.bz - r.seg.az);
  S.y = world.surface(x, z, 1e5).y; camInit = false; toast(msg, 1200);
}
function toggleFoot() {
  if (state !== 'play' || pending) return;
  if (S.mode === 'drive') {
    if (Math.hypot(S.vx, S.vz) > 3) { toast('Slow down to get out', 900); return; }
    S.mode = 'walk'; S.vx = S.vz = 0;
    const lx = Math.cos(S.h) * 2.4, lz = -Math.sin(S.h) * 2.4;
    P.x = S.x + lx; P.z = S.z + lz; P.h = S.h; P.y = world.heightAt(P.x, P.z) || S.y; P.vy = 0; walker.visible = true;
    if (audio) audio.g.gain.value = 0;
  } else {
    if (Math.hypot(P.x - S.x, P.z - S.z) > 7) {
      // call the truck over if it is far away
      const r = world.nearestRoad(P.x, P.z, p => DRIVE.has(p.type));
      if (r && r.d < 60) { S.x = r.x; S.z = r.z; S.y = world.surface(r.x, r.z, 1e5).y; S.h = Math.atan2(r.seg.bx - r.seg.ax, r.seg.bz - r.seg.az); toast('Your truck was brought round', 1300); }
      else { toast('Walk back to the truck, or to a road', 1300); return; }
    }
    S.mode = 'drive'; walker.visible = false; if (audio && soundOn) audio.g.gain.value = 0.045;
  }
  $('mode').innerHTML = (S.mode === 'drive' ? 'Driving' : 'On foot') + ' · <kbd>J</kbd> job · <kbd>M</kbd> atlas';
}

// ---------- jobs ----------
let job = null, cash = 0, deliveries = 0, unlimited = false;
const spend = n => { if (unlimited) return true; if (cash < n) return false; cash -= n; save(); return true; };
try { cash = +localStorage.getItem('rr-cash') || 0; deliveries = +localStorage.getItem('rr-del') || 0; } catch (e) { }
function save() { try { localStorage.setItem('rr-cash', cash); localStorage.setItem('rr-del', deliveries); } catch (e) { } }
function pos() { const f = MD && MD.focus(); return f || (S.mode === 'drive' ? S : P); }
function pickPoi(from, a, b, not) {
  const all = life.allPois().filter(o => { const d = Math.hypot(o.x - from.x, o.z - from.z); return d > a && d < b && o.p !== not && o.p.c !== 'building'; });
  if (!all.length) return null; const o = all[Math.floor(Math.random() * all.length)];
  const r = world.nearestRoad(o.x, o.z, p => DRIVE.has(p.type));
  return { x: r && r.d < 80 ? r.x : o.x, z: r && r.d < 80 ? r.z : o.z, p: o.p };
}
function newJob() {
  const me = pos(), a = pickPoi(me, 200, 1200); if (!a) { toast('No businesses nearby yet. Head into a town.', 1600); return; }
  const b = pickPoi(a, 400, 2200, a.p); if (!b) { toast('Not enough places around here for a job', 1500); return; }
  job = { stage: 'pickup', a, b, t0: performance.now() }; setBeacon(a, 0xffc23d); $('job').classList.add('on');
  g5.onJob(job);
}
function cancelJob() { job = null; beacon.visible = false; $('job').classList.remove('on'); toast('Job cancelled', 900); }
function setBeacon(p, c) { const y = world.heightAt(p.x, p.z); beacon.position.set(p.x, isNaN(y) ? pos().y : y, p.z); beacon.userData.bm.color.setHex(c); beacon.userData.ring.material.color.setHex(c); beacon.visible = true; }

// ---------- HUD helpers ----------
let mapData = null, placeGrid = null, lastRegion = null, lastCounty = null;
function nearestPlace(lon, lat) {
  if (!placeGrid) return null;
  let best = null;
  const gx = Math.floor(lon * 10), gy = Math.floor(lat * 10);
  for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) for (const p of placeGrid.get((gx + dx) * 10000 + gy + dy) || []) {
    const d = Math.hypot((p[0] / 1e5 - lon) * Math.cos(lat * Math.PI / 180), p[1] / 1e5 - lat) * 111;
    const score = d - [4, 2.5, 1, 0.4, 0.6, 0.2][p[3]];
    if (d < [12, 6, 3, 1.5, 1.5, 0.8][p[3]] && (!best || score < best.s)) best = { s: score, p, d };
  }
  return best;
}
function inRings(rings, lon, lat) {
  let inside = false;
  for (const r of rings) {
    let x = r[0], y = r[1]; const pts = [[x, y]]; for (let i = 2; i < r.length; i += 2) { x += r[i]; y += r[i + 1]; pts.push([x, y]); }
    const X = lon * 1e4, Y = lat * 1e4;
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const [xi, yi] = pts[i], [xj, yj] = pts[j];
      if ((yi > Y) !== (yj > Y) && X < (xj - xi) * (Y - yi) / (yj - yi) + xi) inside = !inside;
    }
  }
  return inside;
}
const CENTRAL_KY = new Set(['Adair', 'Allen', 'Ballard', 'Barren', 'Breckinridge', 'Butler', 'Caldwell', 'Calloway', 'Carlisle', 'Christian', 'Clinton', 'Crittenden', 'Cumberland', 'Daviess', 'Edmonson', 'Fulton', 'Graves', 'Grayson', 'Green', 'Hancock', 'Hart', 'Henderson', 'Hickman', 'Hopkins', 'Livingston', 'Logan', 'Lyon', 'Marshall', 'McCracken', 'McLean', 'Metcalfe', 'Monroe', 'Muhlenberg', 'Ohio', 'Russell', 'Simpson', 'Todd', 'Trigg', 'Union', 'Warren', 'Webster']);
function regionAt(lon, lat) {
  if (!mapData) return {};
  const st = mapData.states.find(s => inRings(s.r, lon, lat));
  const ct = mapData.counties.find(c => (!st || c.s === st.n) && inRings(c.r, lon, lat));
  return { state: st && st.n, county: ct && ct.n };
}

// ---------- compass ----------
function drawCompass() {
  const h = S.mode === 'drive' ? S.h : P.h, deg = ((Math.PI - h) * 180 / Math.PI + 360) % 360, el = $('compass'), W = el.clientWidth || 300;
  if (!el.firstChild) el.innerHTML = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'].map((n, i) => `<div data-a="${i * 45}" style="color:${i ? '#fffaf0' : '#ffc23d'}">${n}</div>`).join('') + Array.from({ length: 24 }, (_, i) => `<div data-a="${i * 15 + 7.5}" style="opacity:.35">·</div>`).join('');
  for (const d of el.children) { const a = (+d.dataset.a - deg + 540) % 360 - 180; d.style.left = (W / 2 + a * W / 180) + 'px'; d.style.display = Math.abs(a) < 95 ? '' : 'none'; }
}
// ---------- minimap ----------
const mini = $('mini').getContext('2d');
const pass2Cars = true;
let miniR = 320;
function drawMiniHouses(me) { try { for (const hs of HS.houses()) { if (hs.x === undefined) continue; mini.fillStyle = '#ffc23d'; mini.strokeStyle = '#1b1405'; mini.lineWidth = 6; mini.fillRect(hs.x - 7, hs.z - 6, 14, 12); mini.strokeRect(hs.x - 7, hs.z - 6, 14, 12); } } catch (e) { } }
function drawMini() {
  const W = 380, me = pos(), R = miniR, sc = W / 2 / R;
  mini.save(); mini.fillStyle = '#5c5a3c'; mini.fillRect(0, 0, W, W);
  mini.translate(W / 2, W / 2); mini.rotate(Math.PI + (S.mode === 'drive' ? S.h : P.h)); mini.scale(sc, sc); mini.translate(-me.x, -me.z);
  const [cx, cy] = world.center;
  for (let pass = 0; pass < 3; pass++) for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) {
    const t = world.get(cx + dx, cy + dy); if (!t || !t.group) continue;
    const ox = (t.tx - world.ox) * TS, oz = (t.ty - world.oy) * TS;
    if (pass === 0 && t.data && t.data.b) { // building footprints, cached per tile
      if (!t.miniB) { t.miniB = new Path2D(); for (const b of t.data.b) { const pts = decode(b, 8); pts.forEach((q, i) => t.miniB[i ? 'lineTo' : 'moveTo'](q[0], q[1])); t.miniB.closePath(); } }
      mini.save(); mini.translate(ox, oz); mini.fillStyle = '#8a8270'; mini.fill(t.miniB); mini.restore();
    }
    if (pass === 1 && t.rails) { mini.strokeStyle = '#3a342c'; mini.lineWidth = 2.5 / sc; mini.setLineDash([6 / sc, 4 / sc]); for (const r of t.rails) { mini.beginPath(); r.pts.forEach((q, i) => mini[i ? 'lineTo' : 'moveTo'](q[0] + ox, q[1] + oz)); mini.stroke(); } mini.setLineDash([]); }
    if (pass === 2 && t.poiList) for (const p of t.poiList) { mini.fillStyle = p.color; mini.beginPath(); mini.arc(p.x + ox, p.z + oz, 4 / sc, 0, 7); mini.fill(); }
    if (pass === 0 && t.cover) {
      if (!t.miniC) { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), im = x.createImageData(64, 64); const MC = { 2: [62, 74, 44], 4: [150, 132, 82], 3: [102, 128, 70], 19: [128, 134, 80], 5: [118, 112, 100], 12: [120, 116, 110], 13: [124, 118, 108], 14: [110, 116, 86], 6: [100, 98, 94], 8: [98, 128, 78], 9: [96, 150, 70], 17: [96, 150, 66], 15: [92, 100, 70], 7: [200, 186, 140], 10: [110, 124, 66], 11: [124, 120, 70], 16: [140, 134, 124], 18: [140, 114, 86] };
        for (let k = 0; k < 4096; k++) { const cc = MC[t.cover[k]] || [92, 90, 60]; im.data[k * 4] = cc[0]; im.data[k * 4 + 1] = cc[1]; im.data[k * 4 + 2] = cc[2]; im.data[k * 4 + 3] = 255; } x.putImageData(im, 0, 0); t.miniC = c; }
      mini.imageSmoothingEnabled = true; mini.drawImage(t.miniC, ox, oz, TS, TS);
    }
    if (pass === 0 && t.wl) { mini.fillStyle = '#2f6470'; const c = TS / 64; for (let j = 0; j < 64; j++) for (let i = 0; i < 64; i++) if (t.wl[j * 64 + i] === t.wl[j * 64 + i]) mini.fillRect(ox + i * c - 0.5, oz + j * c - 0.5, c + 1, c + 1); }
    if (pass > 0 && t.pieces) for (const p of t.pieces) {
      const major = p.hw >= 4; if ((pass === 2) !== major) continue;
      mini.strokeStyle = pass === 2 ? '#ffd98a' : DRIVE.has(p.type) ? '#e9e4da' : 'rgba(233,228,218,.45)'; mini.lineWidth = Math.max(p.hw * 2, 3 / sc);
      mini.beginPath(); p.pts.forEach((q, i) => mini[i ? 'lineTo' : 'moveTo'](q[0] + ox, q[1] + oz)); mini.stroke();
    }
  }
  drawMiniHouses(me); try { ROUTE.draw(mini, sc); GAS.drawMini(mini, sc); } catch (e) { }
  if (pass2Cars) { mini.fillStyle = '#f2f0e8'; for (const c of life.cars) { mini.beginPath(); mini.arc(c.obj.position.x, c.obj.position.z, 3.2 / sc, 0, 7); mini.fill(); } mini.fillStyle = '#c8302a'; for (const tr of life.trains) for (const c of tr.cars) { mini.beginPath(); mini.arc(c.position.x, c.position.z, 4 / sc, 0, 7); mini.fill(); } }
  mini.restore();
  // v4 map polish: street names and route shields on the minimap, kept upright, nearest roads first
  { const hh = S.mode === 'drive' ? S.h : P.h, toS = (x, z) => { const dx = x - me.x, dz = z - me.z, ang = Math.atan2(dx, dz) - hh, d = Math.hypot(dx, dz) * sc; return [W / 2 - Math.sin(ang) * d, W / 2 - Math.cos(ang) * d]; };
    if (!drawMini.lab || performance.now() - drawMini.labT > 600) { drawMini.labT = performance.now(); const best = new Map();
      for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) { const t = world.get(cx + dx, cy + dy); if (!t || !t.pieces) continue; const ox = (t.tx - world.ox) * TS, oz = (t.ty - world.oy) * TS;
        for (const p of t.pieces) { const lab = p.ref && p.hw >= 4 ? p.ref.split(';')[0] : p.name; if (!lab || !DRIVE.has(p.type) || p.total < 60) continue;
          const q = p.pts[Math.floor(p.pts.length / 2)], x = q[0] + ox, z = q[1] + oz, d = Math.hypot(x - me.x, z - me.z); if (d > R * 0.85) continue;
          const o = best.get(lab); if (!o || d < o.d) best.set(lab, { d, x, z, lab, shield: !!(p.ref && p.hw >= 4) }); } }
      drawMini.lab = [...best.values()].sort((a, b) => a.d - b.d).slice(0, 7); }
    const boxes = []; mini.textAlign = 'center'; mini.textBaseline = 'middle';
    const big = $('mini').clientWidth >= 140; if (big) for (const L of drawMini.lab) { const [x, y] = toS(L.x, L.z); if (Math.hypot(x - W / 2, y - W / 2) > W / 2 - 24) continue;
      mini.font = L.shield ? "bold 21px 'Archivo Black', sans-serif" : "600 21px Archivo, sans-serif"; const txt = L.shield ? L.lab.replace(/^(I|US|SR|PA|KY|VA|OH|MD|WV)\s*/, (m, a) => a === 'I' ? 'I-' : a + ' ') : L.lab, w = mini.measureText(txt).width + 12, b = [x - w / 2, y - 12, x + w / 2, y + 12];
      if (boxes.some(o => !(b[2] < o[0] || b[0] > o[2] || b[3] < o[1] || b[1] > o[3]))) continue; boxes.push(b);
      if (L.shield) { mini.fillStyle = /^I/.test(L.lab) ? '#1f4fa0' : '#f2f0e8'; mini.strokeStyle = /^I/.test(L.lab) ? '#c8302a' : '#1b1405'; mini.lineWidth = 2.5; mini.beginPath(); mini.roundRect(b[0], b[1] - 2, w, 28, 6); mini.fill(); mini.stroke(); mini.fillStyle = /^I/.test(L.lab) ? '#fff' : '#1b1405'; mini.fillText(txt, x, y + 1); }
      else { mini.lineWidth = 4; mini.strokeStyle = 'rgba(20,24,20,.85)'; mini.strokeText(txt, x, y); mini.fillStyle = '#fffaf0'; mini.fillText(txt, x, y); } }
    // scale bar: 100 m (or 500 ft) at the bottom of the dial
    const mL = (ENV.metric ? 100 : 152.4) * sc; mini.strokeStyle = '#fffaf0'; mini.lineWidth = 3; mini.beginPath(); mini.moveTo(W / 2 - mL / 2, W - 34); mini.lineTo(W / 2 + mL / 2, W - 34); mini.stroke();
    mini.font = "600 13px Archivo, sans-serif"; mini.lineWidth = 3; mini.strokeStyle = 'rgba(20,24,20,.85)'; const st = ENV.metric ? '100 m' : '500 ft'; mini.strokeText(st, W / 2, W - 22); mini.fillStyle = '#fffaf0'; mini.fillText(st, W / 2, W - 22); mini.textAlign = 'left'; }
  { const a = Math.PI + (S.mode === 'drive' ? S.h : P.h), nx = W / 2 - Math.sin(a) * (W / 2 - 16), ny = W / 2 - Math.cos(a) * (W / 2 - 16); mini.fillStyle = '#ffc23d'; mini.strokeStyle = '#1b1405'; mini.lineWidth = 4; mini.font = '800 22px Archivo, sans-serif'; mini.textAlign = 'center'; mini.textBaseline = 'middle'; mini.strokeText('N', nx, ny); mini.fillText('N', nx, ny); }
  MD.drawMini(mini, W, sc, me, S.mode === 'drive' ? S.h : P.h);
  if (job) {
    const t = job.stage === 'pickup' ? job.a : job.b, dx = t.x - me.x, dz = t.z - me.z, ang = Math.atan2(dx, dz) - (S.mode === 'drive' ? S.h : P.h);
    const d = Math.min(Math.hypot(dx, dz) * sc, W / 2 - 14), px = W / 2 - Math.sin(ang) * d, py = W / 2 - Math.cos(ang) * d;
    mini.fillStyle = job.stage === 'pickup' ? '#ffc23d' : '#3fd3c6'; mini.strokeStyle = '#1b1405'; mini.lineWidth = 3; mini.beginPath(); mini.arc(px, py, 10, 0, 7); mini.fill(); mini.stroke();
  }
  mini.fillStyle = '#fffaf0'; mini.strokeStyle = '#1b1405'; mini.lineWidth = 3;
  mini.beginPath(); mini.moveTo(W / 2, W / 2 - 14); mini.lineTo(W / 2 + 10, W / 2 + 10); mini.lineTo(W / 2, W / 2 + 4); mini.lineTo(W / 2 - 10, W / 2 + 10); mini.closePath(); mini.stroke(); mini.fill();
}

// ---------- v6 handling: faster, grippier, less draggy. SPEEDMUL (pause menu) scales every top speed and acceleration ----------
const SPEEDS = [1, 1.5, 2, 3, 5]; let SPEEDMUL = 2; try { const v = +localStorage.getItem('rr.speed'); if (SPEEDS.includes(v)) SPEEDMUL = v; } catch (e) {}
function cycleSpeed() { SPEEDMUL = SPEEDS[(SPEEDS.indexOf(SPEEDMUL) + 1) % SPEEDS.length]; try { localStorage.setItem('rr.speed', SPEEDMUL); } catch (e) {} toast('Speed ×' + SPEEDMUL, 1100); }
// ---------- physics ----------
function drive(dt) {
  const fx = Math.sin(S.h), fz = Math.cos(S.h);
  let fwd = S.vx * fx + S.vz * fz, latx = S.vx - fx * fwd, latz = S.vz - fz * fwd;
  const up = keys.up && S.mode === 'drive', dn = keys.down && S.mode === 'drive', grounded = S.vy === 0, turbo = keys.run && S.mode === 'drive', maxF = (S.onRoad ? 55 : 30) * Math.sqrt(SPEEDMUL) * (turbo ? 1.5 : 1), acc = 18 * SPEEDMUL * (turbo ? 1.6 : 1);
  if (grounded) {
    if (up) fwd += (fwd < 0 ? 28 : acc * Math.max(0.3, 1 - Math.pow(Math.max(0, fwd) / maxF, 2))) * dt;
    if (dn) fwd -= (fwd > 0.5 ? 32 : 9 * Math.max(0, 1 + fwd / 14)) * dt;
    if (!up && !dn) fwd -= Math.sign(fwd) * Math.min(Math.abs(fwd), (S.mode === 'drive' ? 1.2 : 12) * dt);
    fwd -= fwd * (S.onRoad ? 0.03 : 0.25) * dt; if (fwd > maxF) fwd -= (fwd - maxF) * 2 * dt;
    if (keys.hb && S.mode === 'drive') fwd -= Math.sign(fwd) * Math.min(Math.abs(fwd), 11 * dt);
    const a = world.surface(S.x + fx * 2, S.z + fz * 2, S.y).y, b = world.surface(S.x - fx * 2, S.z - fz * 2, S.y).y;
    if (a === a && b === b) fwd -= 9.8 * ((a - b) / 4) * 0.35 * dt;
  }
  const steerIn = S.mode === 'drive' ? Math.max(-1, Math.min(1, (keys.left ? 1 : 0) - (keys.right ? 1 : 0) + (TU ? TU.steer : 0))) : 0;
  S.steer += (steerIn - S.steer) * Math.min(1, dt * 7);
  const yaw = S.steer * Math.min(1, Math.abs(fwd) / 3) * (keys.hb ? 3 : 2.0) * (1 - Math.min(Math.abs(fwd), 50) / 100) * Math.sign(fwd);
  if (grounded) S.h += yaw * dt;
  // grip: wet roads and snow cut it, gravel and forest floor too (v6)
  const grip = Math.max(0.35, 1 - (sky.wet || 0) * 0.3 - Math.min(0.3, (ENV.snowCover ? ENV.snowCover.value : 0) * 0.35) - (S.onRoad ? 0 : 0.15));
  const k = Math.exp(-(grounded ? keys.hb && S.mode === 'drive' ? 1.6 : 11 * grip : 0) * dt); latx *= k; latz *= k;
  if (grounded && S.mode === 'drive' && !S.onRoad) { const cv = world.coverAt(S.x, S.z); if (cv === 2 || cv === 10 || cv === 11) fwd -= fwd * 0.35 * dt; } // forest floor, orchards and vineyards drag more
  if (S.mode === 'drive' && grounded && !keys.up && !keys.down && Math.abs(fwd) < 0.4 && !TU?.fwd) fwd = 0; // hill-hold: no creeping when you let go
  if (fwd < -9) fwd = -9; // reverse speed cap
  // stuck watchdog: throttle held, going nowhere for 4 s → tow back to the road
  if (S.mode === 'drive' && (keys.up || keys.down) && Math.hypot(S.vx, S.vz) < 0.4 && grounded) { S.stuck = (S.stuck || 0) + dt; if (S.stuck > 4) { S.stuck = 0; rescue('Stuck? Towed back to the road'); } } else S.stuck = 0;
  S.vx = Math.sin(S.h) * fwd + latx; S.vz = Math.cos(S.h) * fwd + latz;
  let nx = S.x + S.vx * dt, nz = S.z + S.vz * dt;
  const c = world.collide(nx, nz, 2.1, S.y);
  if (c.hit) { const vn = S.vx * c.hit[0] + S.vz * c.hit[1]; if (vn < 0) { S.vx -= c.hit[0] * vn * 1.3; S.vz -= c.hit[1] * vn * 1.3; if (-vn > 8) toast('Bump!', 500); } S.vx *= 0.9; S.vz *= 0.9; }
  nx = c.x; nz = c.z;
  for (const car of life.cars) { // traffic collisions
    const dx = nx - car.obj.position.x, dz = nz - car.obj.position.z, d = Math.hypot(dx, dz), r = 2 + car.len / 2.6;
    if (d < r && Math.abs(car.obj.position.y - S.y) < 3) { nx = car.obj.position.x + dx / d * r; nz = car.obj.position.z + dz / d * r; S.vx *= 0.5; S.vz *= 0.5; car.v = 0; S.vx *= 1.5; S.vz *= 1.5; }
  }
  const surf = world.surface(nx, nz, S.y);
  if (surf.y !== surf.y) { S.vx = S.vz = 0; return 0; }
  S.x = nx; S.z = nz;
  if (S.vy !== 0 || S.y > surf.y + 0.25) { S.vy -= 22 * dt; if (S.vy === 0) S.vy = -0.001; S.y += S.vy * dt; if (S.y <= surf.y) { S.y = surf.y; S.vy = 0; } }
  else { S.y = surf.y; S.vy = 0; }
  S.deck = surf.deck;
  const rr = world.nearestRoad(S.x, S.z, p => DRIVE.has(p.type));
  S.onRoad = (rr && rr.d < rr.seg.hw + 1.5) || S.deck;
  if (S.onRoad && rr && rr.d < 3 && !S.deck) safe = { x: S.x, z: S.z };
  const wl = world.waterLevelAt(S.x, S.z);
  if (!S.deck && wl === wl && S.y < wl - 1.2 && S.mode === 'drive') { S.vx = S.vz = 0; rescue('Splash! Towed back to the road'); }
  return fwd;
}
let WALKMUL = 1, fpPitch = 0, fpYaw = 0, AW = { on: false, heading: () => null, update() {}, stop() {}, toggle() {}, openPanel() {} };
const WALKS = [1, 2, 5, 10, 25, 50, 100];
function cycleWalk() { WALKMUL = WALKS[(WALKS.indexOf(WALKMUL) + 1) % WALKS.length]; toast('Walk speed ×' + WALKMUL + (WALKMUL > 10 ? ' (tiles must load as you go)' : ''), 1500); }
function walk(dt) {
  const run = keys.run; let sp = (P.swim ? 2.4 : run ? 11 : 3.2) * Math.sqrt(SPEEDMUL) * WALKMUL;
  const turn = (keys.left ? 1 : 0) - (keys.right ? 1 : 0) + (TU ? TU.steer : 0); P.h += Math.max(-1, Math.min(1, turn)) * 3.4 * dt;
  if (AW.on) { if (keys.down) AW.stop(); else if (!turn) { const th = AW.heading(dt); if (th !== null) P.h += Math.max(-3.4 * dt, Math.min(3.4 * dt, Math.atan2(Math.sin(th - P.h), Math.cos(th - P.h)))); } }
  const mv = AW.on ? 1 : Math.max(-0.6, Math.min(1, (keys.up ? 1 : 0) - (keys.down ? 0.7 : 0) + (TU ? (TU.fwd > 0 ? TU.fwd : TU.fwd * 0.6) : 0)));
  { const ahead = world.surface(P.x + Math.sin(P.h) * 1.2, P.z + Math.cos(P.h) * 1.2, P.y + 0.6).y; if (ahead === ahead && P.vy === 0) { const sl = (ahead - P.y) / 1.2; sp *= sl > 0.25 ? Math.max(0.45, 1 - (sl - 0.25) * 0.9) : sl < -0.3 ? 1.1 : 1; } // uphill slows, downhill helps
  const wl0 = world.waterLevelAt(P.x, P.z); if (wl0 === wl0 && !P.swim && P.y < wl0 + 0.5) sp *= 0.7; } // wading
  P.v += (mv * sp - P.v) * Math.min(1, dt * 12);
  // sub-steps so fast walking (up to ×100) cannot tunnel through walls or trees
  const nSub = Math.max(1, Math.min(60, Math.ceil(Math.abs(P.v * dt) / 0.9))); let g = null;
  for (let i = 0; i < nSub; i++) {
    let nx = P.x + Math.sin(P.h) * P.v * dt / nSub, nz = P.z + Math.cos(P.h) * P.v * dt / nSub;
    const c = world.collide(nx, nz, 0.45, P.y); nx = c.x; nz = c.z;
    const gg = world.surface(nx, nz, P.y + 0.6); if (gg.y !== gg.y) { if (!g) return; P.v *= 0.2; break; }
    P.x = nx; P.z = nz; g = gg; if (nSub > 1 && P.vy === 0) P.y = gg.y;
  }
  const wl = world.waterLevelAt(P.x, P.z);
  P.swim = wl === wl && g.y < wl - 1.0 && !g.deck;
  if (P.swim) { P.y += (wl - 1.2 - P.y) * Math.min(1, dt * 4); P.vy = 0; }
  else {
    P.air = (P.vy === 0 && Math.abs(P.y - g.y) < 0.3) ? 0 : (P.air || 0) + dt;
    if (keys.hb && (P.vy === 0 && Math.abs(P.y - g.y) < 0.3 || (P.vy < 0 && P.air < 0.12))) { P.vy = 7; P.air = 1; } // coyote time: jump just after leaving a ledge
    if (P.vy !== 0 || P.y > g.y + 0.3) { P.vy -= 22 * dt; if (P.vy === 0) P.vy = -0.001; P.y += P.vy * dt; if (P.y <= g.y) { P.y = g.y; P.vy = 0; } }
    else P.y = g.y;
  }
  P.phase += Math.abs(P.v) * dt * (run ? 2.2 : 3.2);
}

// ---------- loop ----------
const camPos = new THREE.Vector3(), camLook = new THREE.Vector3();
const camFwd = new THREE.Vector3(); let shakeT = 0;
let last = performance.now(), camInit = false, hudT = 0, miniT = 0, lblT = 0, envNow = { night: 0, fog: 0 };
// dust kicked up off-road, spray from water and wet roads
const DUST_N = 90, dustPos = new Float32Array(DUST_N * 3), dustV = new Float32Array(DUST_N * 4);
const dustG = new THREE.BufferGeometry(); dustG.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
const dust = new THREE.Points(dustG, new THREE.PointsMaterial({ color: 0xb8a888, size: 1.8, transparent: true, opacity: 0.5, depthWrite: false, map: (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })() })); dust.frustumCulled = false; scene.add(dust);
let dustI = 0;
function updateDust(dt) {
  const sp = Math.abs(S.fwd || 0), wl = world.waterLevelAt(S.x, S.z), wetSpray = wl === wl && S.y < wl + 0.6;
  if (S.mode === 'drive' && sp > 4 && (!S.onRoad || wetSpray || ENV.rain) && Math.random() < sp / 15) {
    const i = dustI++ % DUST_N, fx = Math.sin(S.h), fz = Math.cos(S.h); dustPos[i * 3] = S.x - fx * 2.6 + (Math.random() - 0.5) * 2; dustPos[i * 3 + 1] = S.y + 0.4; dustPos[i * 3 + 2] = S.z - fz * 2.6 + (Math.random() - 0.5) * 2;
    dustV[i * 4] = -fx * 2 + (Math.random() - 0.5) * 2; dustV[i * 4 + 1] = 1 + Math.random() * 1.5; dustV[i * 4 + 2] = -fz * 2 + (Math.random() - 0.5) * 2; dustV[i * 4 + 3] = 1.6;
    dust.material.color.setHex(wetSpray || (ENV.rain && S.onRoad) ? 0xd8e4ea : 0xb8a888);
  }
  for (let i = 0; i < DUST_N; i++) { if (dustV[i * 4 + 3] <= 0) { dustPos[i * 3 + 1] = -9999; continue; } dustV[i * 4 + 3] -= dt; dustPos[i * 3] += dustV[i * 4] * dt; dustPos[i * 3 + 1] += dustV[i * 4 + 1] * dt; dustPos[i * 3 + 2] += dustV[i * 4 + 2] * dt; }
  dustG.attributes.position.needsUpdate = true;
}
// autumn leaves drifting down near woods, splashes on the ground in rain
const LEAF_N = 160, leafPos = new Float32Array(LEAF_N * 3).fill(-9999), leafCol = new Float32Array(LEAF_N * 3), leafV = new Float32Array(LEAF_N * 4);
const leafG = new THREE.BufferGeometry(); leafG.setAttribute('position', new THREE.BufferAttribute(leafPos, 3)); leafG.setAttribute('color', new THREE.BufferAttribute(leafCol, 3));
const leaves = new THREE.Points(leafG, new THREE.PointsMaterial({ size: 0.28, vertexColors: true })); leaves.frustumCulled = false; scene.add(leaves);
const LCOL = [0xc8502a, 0xd8a030, 0xb8742e, 0x8a4b22, 0xe0c040].map(c => new THREE.Color(c));
function updateLeaves(dt) {
  const fall = ENV.month >= 8 && ENV.month <= 10 && state === 'play'; leaves.visible = fall; if (!fall) return;
  const me = pos(), wind = ENV.windU.value;
  for (let i = 0; i < LEAF_N; i++) {
    if (leafV[i * 4 + 3] <= 0) { const x = me.x + (Math.random() - 0.5) * 80, z = me.z + (Math.random() - 0.5) * 80; { const cv = world.coverAt(x, z); if (cv !== 2 && !((cv === 3 || cv === 14) && Math.random() < 0.25)) continue; } const gh = world.heightAt(x, z); if (isNaN(gh)) continue; leafPos[i * 3] = x; leafPos[i * 3 + 1] = gh + 6 + Math.random() * 8; leafPos[i * 3 + 2] = z; leafV[i * 4] = Math.random() * 6; leafV[i * 4 + 1] = gh; leafV[i * 4 + 3] = 1; const c = LCOL[i % 5]; leafCol[i * 3] = c.r; leafCol[i * 3 + 1] = c.g; leafCol[i * 3 + 2] = c.b; continue; }
    leafV[i * 4] += dt * 3; leafPos[i * 3] += (Math.sin(leafV[i * 4]) * 0.8 + wind * 0.8) * dt; leafPos[i * 3 + 2] += Math.cos(leafV[i * 4] * 0.7) * 0.6 * dt; leafPos[i * 3 + 1] -= 0.9 * dt;
    if (leafPos[i * 3 + 1] < leafV[i * 4 + 1] + 0.05 || Math.hypot(leafPos[i * 3] - me.x, leafPos[i * 3 + 2] - me.z) > 60) { leafV[i * 4 + 3] = 0; leafPos[i * 3 + 1] = -9999; }
  }
  leafG.attributes.position.needsUpdate = true; leafG.attributes.color.needsUpdate = true;
}
const SPL_N = 120, splPos = new Float32Array(SPL_N * 3).fill(-9999), splG = new THREE.BufferGeometry(); splG.setAttribute('position', new THREE.BufferAttribute(splPos, 3));
const splash = new THREE.Points(splG, new THREE.PointsMaterial({ color: 0xdde8f0, size: 0.18, transparent: true, opacity: 0.7, depthWrite: false })); splash.frustumCulled = false; scene.add(splash);
function updateSplash(dt) {
  splash.visible = !!ENV.rain && state === 'play'; if (!splash.visible) return;
  for (let k = 0; k < 30; k++) { const i = Math.floor(Math.random() * SPL_N), x = camPos.x + (Math.random() - 0.5) * 40, z = camPos.z + (Math.random() - 0.5) * 40, g = world.surface(x, z, camPos.y + 50).y; if (g === g) { splPos[i * 3] = x; splPos[i * 3 + 1] = g + 0.05; splPos[i * 3 + 2] = z; } }
  splG.attributes.position.needsUpdate = true;
}
// big cities glow on the horizon at night
const GLOW_CITIES = [['Pittsburgh', -79.99, 40.44, 1.3], ['Philadelphia', -75.16, 39.95, 1.6], ['Columbus', -83.0, 39.96, 1.2], ['Cleveland', -81.69, 41.5, 1.2], ['Louisville', -85.76, 38.25, 1.1], ['Baltimore', -76.61, 39.29, 1.3],
  ['Richmond', -77.44, 37.54, 1.0], ['Lexington', -84.5, 38.04, 0.8], ['Charleston', -81.63, 38.35, 0.7], ['Washington', -77.03, 38.9, 1.6], ['Cincinnati', -84.51, 39.1, 1.2], ['Huntington', -82.44, 38.42, 0.6], ['Roanoke', -79.94, 37.27, 0.6]];
const glowTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(64, 128, 0, 64, 128, 128); g.addColorStop(0, 'rgba(255,190,120,.85)'); g.addColorStop(0.5, 'rgba(255,170,110,.25)'); g.addColorStop(1, 'rgba(255,170,110,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); })();
const glows = GLOW_CITIES.map(([n, lon, lat, s]) => { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, opacity: 0 })); sp.center.set(0.5, 0); sp.userData = { lon, lat, s }; scene.add(sp); return sp; });
function updateGlow() {
  for (const sp of glows) { const [fx, fy] = lonlatToTile(sp.userData.lon, sp.userData.lat), [x, z] = world.toLocal(fx, fy), d = Math.hypot(x - camPos.x, z - camPos.z);
    const on = (ENV.night || 0) * (d > 4000 ? 1 : d / 4000) * (d < 140000 ? 1 : 0); sp.visible = on > 0.02; if (!sp.visible) continue;
    const dir = Math.min(1, 30000 / d), px = camPos.x + (x - camPos.x) * dir, pz = camPos.z + (z - camPos.z) * dir, sc = sp.userData.s * 9000 * dir;
    sp.position.set(px, (world.heightAt(camPos.x, camPos.z) || 0) - 200, pz); sp.scale.set(sc * 2.2, sc * 0.9, 1); sp.material.opacity = on * 0.55 * Math.min(1, 60000 / d); }
}
// ambient sound: rain, crickets on summer nights, birdsong by day, thunder and fireworks
let amb = null;
function ambient(dt) {
  if (!audio || !soundOn) { if (amb) amb.g.gain.value = 0; return; }
  const ac = audio.ac;
  if (!amb) { const len = ac.sampleRate * 2, buf = ac.createBuffer(1, len, ac.sampleRate), d = buf.getChannelData(0); for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1; const src = ac.createBufferSource(); src.buffer = buf; src.loop = true; const f = ac.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 2500; f.Q.value = 0.4; const g = ac.createGain(); g.gain.value = 0; src.connect(f); f.connect(g); g.connect(ac.destination); src.start(); amb = { g, f, t: 0 }; }
  amb.g.gain.value += ((ENV.rain ? 0.05 : 0) - amb.g.gain.value) * Math.min(1, dt);
  amb.t -= dt; if (amb.t > 0) return; amb.t = 0.35 + Math.random() * 0.5;
  const hr = ENV.hour ?? 12, me = pos(), cov = world.coverAt(me.x, me.z), rural = cov !== 5 && cov !== 12 && cov !== 13;
  if (ENV.month >= 5 && ENV.month <= 8 && (ENV.night || 0) > 0.6 && rural && !ENV.rain) { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = 4200 + Math.random() * 600; o.type = 'square'; g.gain.setValueAtTime(0, ac.currentTime); for (let k = 0; k < 3; k++) { g.gain.setValueAtTime(0.006, ac.currentTime + k * 0.07); g.gain.setValueAtTime(0, ac.currentTime + k * 0.07 + 0.04); } o.connect(g); g.connect(ac.destination); o.start(); o.stop(ac.currentTime + 0.25); }
  else if ((ENV.night || 0) < 0.3 && rural && !ENV.rain && !ENV.snow && Math.random() < 0.35 && ENV.month >= 2 && ENV.month <= 9) { const o = ac.createOscillator(), g = ac.createGain(), f0 = 2200 + Math.random() * 1800, t0 = ac.currentTime; o.type = 'sine'; o.frequency.setValueAtTime(f0, t0); o.frequency.linearRampToValueAtTime(f0 * (1.2 + Math.random() * 0.3), t0 + 0.12); o.frequency.linearRampToValueAtTime(f0 * 0.9, t0 + 0.25); g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(0.012, t0 + 0.03); g.gain.linearRampToValueAtTime(0, t0 + 0.28); o.connect(g); g.connect(ac.destination); o.start(); o.stop(t0 + 0.3); }
}
function rumble(dist, big) {
  if (!audio || !soundOn) return; const ac = audio.ac, delay = Math.min(12, dist / 343), len = ac.sampleRate * (big ? 2.5 : 0.8), buf = ac.createBuffer(1, len, ac.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, big ? 1.5 : 3);
  const src = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); src.buffer = buf; f.type = 'lowpass'; f.frequency.value = big ? 160 : 400; g.gain.value = Math.min(0.5, (big ? 900 : 300) / Math.max(200, dist)); src.connect(f); f.connect(g); g.connect(ac.destination); src.start(ac.currentTime + delay);
}
sky.onThunder = d => rumble(d, true); life.onBoom = d => rumble(d, false);
function frame(now) {
  requestAnimationFrame(frame); fpsN++;
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (TU) { TU.setMode(S.mode); TU.tick(dt); }
  const me = pos();
  // origin rebase when far from origin
  if (state === 'play' && (Math.abs(me.x) > TS * 2 || Math.abs(me.z) > TS * 2)) { const [gx, gy] = world.toGlobal(me.x, me.z); world.setOrigin(Math.floor(gx), Math.floor(gy)); }
  if (state === 'play' && !g5.paused) world.update(me.x, me.z);
  if (pending) {
    pending.t += dt;
    const [cx, cy] = world.center, t = world.get(cx, cy);
    if (t && t.status === 'built' && t.level === 2 && world.ready(pending.x, pending.z)) finishSpawn();
    else if (pending.t > 25 && world.ready(pending.x, pending.z)) finishSpawn();
  }
  let fwd = 0;
  if (trail && state === 'play' && !pending) trailTick();
  if (state === 'play' && !pending) { XT.update(dt); HS.update(dt); ROUTE.update(dt); AW.update(dt); GAS.update(dt); PH.update(dt); RIDE.update(dt); }
  if (state === 'play' && S.mode === 'walk') walker.visible = camMode !== 2;
  if (state === 'play' && !pending && !g5.paused) {
    const n = dt > 0.025 ? 2 : 1;
    if (MD.active()) fwd = MD.step(dt); else if (RIDE.active() && S.mode === 'drive') fwd = RIDE.step(dt); else for (let i = 0; i < n; i++) { fwd = drive(dt / n); if (S.mode === 'walk') walk(dt / n); }
    S.fwd = fwd;
    life.update(dt, me.x, me.z, me.y);
    grass.update(me.x, me.z, camera);
  }
  // truck pose
  {
    const fx = Math.sin(S.h), fz = Math.cos(S.h), y = S.y, g = (x, z) => { const v = world.surface(x, z, y).y; return v === v ? v : y; };
    const sf = g(S.x + fx * 1.6, S.z + fz * 1.6), sb = g(S.x - fx * 1.6, S.z - fz * 1.6), sl = g(S.x + fz, S.z - fx), sr = g(S.x - fz, S.z + fx);
    const tp = S.vy === 0 ? Math.atan2(sb - sf, 3.2) : S.pitch, trl = S.vy === 0 ? Math.atan2(sl - sr, 2) : S.roll;
    S.pitch += (Math.max(-0.6, Math.min(0.6, tp)) - S.pitch) * Math.min(1, dt * 12); S.roll += (Math.max(-0.5, Math.min(0.5, trl)) - S.roll) * Math.min(1, dt * 12);
    // ride height: keep the body clear of the road/terrain in dips, on crests and across camber, so it never sinks into the surface
    if (!(S.y === S.y)) S.y = sf === sf ? sf : 0;
    const wantLift = Math.min(1.2, 0.07 + Math.max(0, (sf + sb) / 2 - S.y, (sl + sr) / 2 - S.y, Math.max(sf, sb, sl, sr) - S.y - 0.9));
    if (!(S.lift >= 0 && S.lift < 5)) S.lift = wantLift;
    S.lift += (wantLift - S.lift) * Math.min(1, dt * (wantLift > S.lift ? 20 : 6));
    truck.position.set(S.x, S.y + (S.vy === 0 ? S.lift : 0), S.z); truck.rotation.set(S.pitch, S.h, S.roll, 'YXZ');
    if (!truck.userData.nocull) { truck.userData.nocull = 1; truck.traverse(o => { o.frustumCulled = false; }); }
    for (const w of truck.userData.wheels) w.rotation.x += fwd * dt / 0.48;
    walker.position.set(P.x, P.y, P.z); walker.rotation.y = P.h; animatePerson(walker, P.phase, Math.min(0.7, Math.abs(P.v) * 0.25));
  }
  // jobs
  if (state === 'play' && job) {
    const t = job.stage === 'pickup' ? job.a : job.b, d = Math.hypot(t.x - me.x, t.z - me.z);
    if (d < 10) {
      if (job.stage === 'pickup') { job.stage = 'deliver'; job.t0 = now; setBeacon(job.b, 0x3fd3c6); g5.onPickup(job); chime(660); }
      else { const dist = Math.hypot(job.a.x - job.b.x, job.a.z - job.b.z), secs = (now - job.t0) / 1000, base = Math.round(15 + dist / 25), pay = g5.deliver(job, base);
        cash += pay; deliveries++; save(); toast(`Delivered to ${job.b.p.n}. +$${pay}`, 2000); chime(880); job = null; beacon.visible = false; $('job').classList.remove('on'); }
    }
    if (job) {
      $('job').className = 'hud card on ' + job.stage; $('jlbl').textContent = job.stage === 'pickup' ? 'Pick up at' : 'Deliver to';
      $('jnm').textContent = t.p.n; $('jsub').textContent = `${t.p.cat} · ${g5.fmtDist(d)}`;
      const ang = Math.atan2(t.x - me.x, t.z - me.z) - (S.mode === 'drive' ? S.h : P.h);
      $('arrowp').setAttribute('transform', `rotate(${(-ang * 180 / Math.PI).toFixed(1)})`); $('arrowp').setAttribute('fill', job.stage === 'pickup' ? '#ffc23d' : '#3fd3c6');
    }
  }
  g5.update(dt, now); MD.update(dt, now);
  beacon.userData.ring.rotation.z += dt; beacon.userData.bm.opacity = 0.28 + Math.sin(now / 300) * 0.08;
  // HUD
  hudT -= dt; miniT -= dt; lblT -= dt;
  if (state === 'play' && !pending && hudT < 0) {
    hudT = 0.4;
    const [lon, lat] = here(), pl = nearestPlace(lon, lat), rg = regionAt(lon, lat);
    $('town').textContent = pl ? (pl.d < 1.2 ? pl.p[2] : `Near ${pl.p[2]}`) : 'Open country';
    $('region').textContent = [rg.county, rg.state].filter(Boolean).join(', ') || `${lat.toFixed(3)}°, ${lon.toFixed(3)}°`;
    if (rg.state && lastRegion && rg.state !== lastRegion) { toast('Welcome to ' + rg.state, 2600); chime(520); }
    if (rg.state) lastRegion = rg.state;
    // v4: western and south-central Kentucky keep Central time; clocks, shop hours and the sun all shift an hour when you cross the line
    if (rg.county) { const cen = rg.state === 'Kentucky' && CENTRAL_KY.has(rg.county.replace(/ County$/, ''));
      if (cen !== !!ENV.central) { if (ENV.central !== undefined) { ENV.hour = (ENV.hour + (cen ? -1 : 1) + 24) % 24; toast(cen ? 'Entering Central Time · clocks go back an hour' : 'Entering Eastern Time · clocks go forward an hour', 2400); } ENV.central = cen; } }
    if (rg.county && lastCounty && rg.county !== lastCounty && !(rg.state && lastRegion !== rg.state)) toast('Now entering ' + rg.county, 1800);
    if (rg.county) lastCounty = rg.county;
    g5.onPlace(rg.state, rg.county, pl && pl.d < 1.2 ? pl.p[2] : null);
    { const ct = world.get(world.center[0], world.center[1]); if (ct && ct.reg) ENV.region = ct.reg; }
    const rr = world.nearestRoad(me.x, me.z);
    curLimit = rr && rr.d < 25 && rr.road.maxspeed ? +rr.road.maxspeed : 0;
    $('street').textContent = rr && rr.d < 25 ? (rr.road.name ? rr.road.name.replace(/;/g, ' / ') : pretty(rr.road.type)) : S.mode === 'walk' && P.swim ? 'Swimming' : 'Off road';
    const mph = Math.round(Math.abs(S.mode === 'drive' ? fwd : P.v) * 2.237); $('spd').firstChild.nodeValue = mph; $('spd').classList.toggle('over', !!(rr && rr.d < 25 && rr.road.maxspeed && S.mode === 'drive' && mph > rr.road.maxspeed + 4));
    const nb = life.nearbyPois(me.x, me.z, 45)[0];
    if (nb) {
      const p = nb.p, ex = p.ex || {}, bits = [p.cat + ' · ' + pretty(p.v)];
      if (ex.cu) bits.push(pretty(ex.cu.split(';')[0])); if (ex.br && ex.br !== p.n) bits.push(ex.br);
      if (ex.st) bits.push([ex.hn, ex.st, ex.ci].filter(Boolean).join(' '));
      $('bizN').textContent = p.n; $('bizS').textContent = bits.join(' · '); $('biz').classList.add('on');
    } else $('biz').classList.remove('on');
    $('cash').textContent = `${unlimited ? '$∞' : '$' + cash} · ${deliveries} ${deliveries === 1 ? 'delivery' : 'deliveries'}`;
    const gh = world.heightAt(me.x, me.z); $('envl').textContent = sky.label() + (isNaN(gh) ? '' : ` · ${Math.round(gh * 3.281).toLocaleString()} ft`);
    // speed limit and route shield of the road you are on
    let sg = '';
    if (rr && rr.d < 25) {
      const rd = rr.road; if (rd.maxspeed) sg += `<span class="lim">SPEED LIMIT<b>${rd.maxspeed}</b></span>`;
      if (rd.ref) for (const ref of rd.ref.split(';').slice(0, 2)) { const r2 = ref.trim(), cls = /^I[ -]?\d/.test(r2) ? '' : /^US/.test(r2) ? ' us' : ' st'; sg += `<span class="shield${cls}">${r2}</span>`; }
    }
    if ($('signs').innerHTML !== sg) $('signs').innerHTML = sg;
  }
  if (state === 'play' && !pending && miniT < 0) { miniT = Math.abs(S.mode === 'drive' ? S.fwd || 0 : P.v) < 0.4 ? 0.3 : 0.1; drawMini(); drawCompass(); }
  if (state === 'play' && lblT < 0) {
    lblT = 0.3;
    const items = life.nearbyPois(me.x, me.z, 260).filter(o => o.d > 6 && o.p.v !== 'peak').slice(0, 12);
    // mountain peaks get big labels with their elevation, visible from kilometres away
    for (const o of life.allPois()) if (o.p.v === 'peak') { const d = Math.hypot(o.x - me.x, o.z - me.z); if (d > 60 && d < 4000) { const el = o.p.ex && o.p.ex.el ? Math.round(parseFloat(o.p.ex.el) * 3.281).toLocaleString() + ' ft' : 'Summit'; o.p.big = true; o.p.sub = 'Peak · ' + el; items.push({ ...o, d }); } }
    life.labels.show(items.slice(0, 18), (x, z) => world.heightAt(x, z));
  }
  // camera
  if (state === 'title') {
    const a = now / 20000; camPos.set(Math.sin(a) * 600 + S.x, (world.heightAt(S.x, S.z) || 200) + 220, Math.cos(a) * 600 + S.z); camLook.set(S.x, (world.heightAt(S.x, S.z) || 200), S.z);
  } else {
    let want, look;
    if (S.mode === 'walk') {
      const ty = TU ? TU.yaw : 0, tz = TU && camMode !== 2 ? TU.zoom : 1, fx = Math.sin(P.h + ty), fz = Math.cos(P.h + ty), back = (camMode === 1 ? 9 : camMode === 2 ? 0.3 : 4.5) * tz, up = (camMode === 1 ? 4 : camMode === 2 ? 1.65 : 2.2) * (camMode === 2 ? 1 : Math.sqrt(tz));
      if (camMode === 2) { // first person: eye height, head bob and side sway from the stride, mouse/touch look up and down
        const mv = Math.min(1, Math.abs(P.v) / 3), bob = Math.abs(Math.sin(P.phase)) * 0.05 * mv, sway = Math.sin(P.phase) * 0.025 * mv, rx = Math.cos(P.h + ty), rz = -Math.sin(P.h + ty);
        want = new THREE.Vector3(P.x + fx * 0.12 + rx * sway, P.y + 1.62 + bob + (P.swim ? -0.5 : 0), P.z + fz * 0.12 + rz * sway);
        look = new THREE.Vector3(want.x + fx * 10, want.y + Math.tan(fpPitch) * 10, want.z + fz * 10);
      } else {
      want = new THREE.Vector3(P.x - fx * back, P.y + up, P.z - fz * back); look = new THREE.Vector3(P.x + fx * 2, P.y + 1.5, P.z + fz * 2); }
    } else {
      const ty = (TU && camMode <= 3 ? TU.yaw : 0) + (camMode === 2 ? fpYaw : 0), tz = TU && camMode !== 2 ? TU.zoom : 1, fx = Math.sin(S.h + ty), fz = Math.cos(S.h + ty);
      if (camMode <= 3) {
        const cfg = [[-11, 4.6, 5], [-24, 10, 8], [0.6, 2.4, 20], [-7.5, 1.4, 12]][camMode];
        want = new THREE.Vector3(S.x + fx * cfg[0] * tz, S.y + cfg[1] * (camMode === 2 ? 1 : Math.sqrt(tz)), S.z + fz * cfg[0] * tz); look = new THREE.Vector3(S.x + fx * cfg[2], S.y + (camMode === 2 ? 2 : camMode === 3 ? 2.2 : 1.6), S.z + fz * cfg[2]);
      } else if (camMode === 4) { orbitA += dt * 0.25; want = new THREE.Vector3(S.x + Math.sin(orbitA) * 22 * tz, S.y + 7 * tz, S.z + Math.cos(orbitA) * 22 * tz); look = new THREE.Vector3(S.x, S.y + 1.5, S.z); }
      else if (camMode === 5) { want = new THREE.Vector3(S.x - fx * 2, S.y + 140 * tz, S.z - fz * 2); look = new THREE.Vector3(S.x + fx * 6, S.y, S.z + fz * 6); }
      else if (camMode === 6) { want = new THREE.Vector3(S.x + (-fx * 160 + fz * 60) * tz, S.y + 120 * tz, S.z + (-fz * 160 - fx * 60) * tz); look = new THREE.Vector3(S.x + fx * 40, S.y, S.z + fz * 40); }
      else { want = new THREE.Vector3(S.x + fz * 14 - fx * 2, S.y + 3, S.z - fx * 14 - fz * 2); look = new THREE.Vector3(S.x + fx * 3, S.y + 1.2, S.z + fz * 3); }
    }
    if ((camMode >= 8 || (S.mode === 'walk' && camMode >= 3)) && !MD.air && !MD.free) { // v6 camera rigs 8..27, shared by driving and walking
      camT += dt; const B = S.mode === 'walk' ? { x: P.x, y: P.y, z: P.z, h: P.h, k: 0.55 } : { x: S.x, y: S.y, z: S.z, h: S.h, k: 1 };
      const ty = TU ? TU.yaw : 0, fx = Math.sin(B.h + ty), fz = Math.cos(B.h + ty), rx = fz, rz = -fx, k = B.k, V = (a, b, c) => new THREE.Vector3(a, b, c); camSlow = false;
      const at = (f, r, u) => V(B.x + fx * f * k + rx * r * k, B.y + u * (S.mode === 'walk' ? 0.8 : 1), B.z + fz * f * k + rz * r * k), tgt = (f, u) => V(B.x + fx * f, B.y + u * (S.mode === 'walk' ? 0.8 : 1), B.z + fz * f);
      const orb = (R, u, sp) => V(B.x + Math.sin(camT * sp) * R * k, B.y + u, B.z + Math.cos(camT * sp) * R * k);
      switch (camMode) {
        case 8: want = at(2.2, 0, 0.9); look = tgt(30, 1); break;
        case 9: want = at(0.3, 0, 2.7); look = tgt(25, 1.8); break;
        case 10: want = at(-9, 0, 1.1); look = tgt(15, 1.2); break;
        case 11: want = at(-32, 0, 12); look = tgt(10, 1); break;
        case 12: want = at(-7, -3.5, 2.6); look = tgt(8, 1.4); break;
        case 13: want = at(-7, 3.5, 2.6); look = tgt(8, 1.4); break;
        case 14: want = at(10, 0, 2.8); look = tgt(0, 1.4); break;
        case 15: want = at(-1.6, 1.3, 0.45); look = tgt(20, 0.8); break;
        case 16: want = at(-3, 0, 45); look = tgt(3, 0); break;
        case 17: want = at(-22, 0, 35); look = tgt(4, 0.5); break;
        case 18: want = orb(40, 14, 0.12); look = tgt(0, 1.5); break;
        case 19: want = orb(14, 4, 0.6); look = tgt(0, 1.4); break;
        case 20: { if (!camStatic || Math.hypot(camStatic.x - B.x, camStatic.z - B.z) > 60 || ((camStatic.x - B.x) * fx + (camStatic.z - B.z) * fz) < -10) camStatic = at(28, 14, 3); want = camStatic.clone(); look = tgt(0, 1.4); break; }
        case 21: { if (!camStatic || ((camStatic.x - B.x) * fx + (camStatic.z - B.z) * fz) < -6 || Math.hypot(camStatic.x - B.x, camStatic.z - B.z) > 130) camStatic = at(55, 12, 3); want = camStatic.clone(); look = tgt(0, 1.2); break; }
        case 22: want = at(0.5, 0, 2.2); look = tgt(-20, 1.8); break;
        case 23: want = at(0.8, 0, 1.5); look = tgt(25, 1.2); break;
        case 24: want = at(-14, 0, 9); look = tgt(6, 1); camSlow = true; break;
        case 25: want = at(-12, 4, 0.5); look = tgt(0, 1.5); break;
        case 26: want = V(B.x - 35 * k, B.y + 35 * k, B.z - 35 * k); look = tgt(0, 0.5); break;
        case 3: want = at(-7.5, 0, 1.4); look = tgt(12, 1.2); break;
        case 4: want = orb(22, 7, 0.25); look = tgt(0, 1.5); break;
        case 5: want = at(-2, 0, 140); look = tgt(6, 0); break;
        case 6: want = at(-160, 60, 120); look = tgt(40, 0); break;
        case 7: want = at(-2, 14, 3); look = tgt(3, 1.2); break;
        case 28: want = at(-4, 0, 0.35); look = tgt(18, 0.5); break;
        case 29: want = at(-6, 2, 0.5); look = tgt(0, 2.4); break;
        case 30: want = at(-2.4, 0.8, 1.8); look = tgt(14, 1.4); break;
        case 31: want = at(-60, 25, 30); look = tgt(0, 1); break;
        case 32: want = at(-12, 0, 6 + 10 * (0.5 + 0.5 * Math.sin(camT * 0.25))); look = tgt(4, 1); break;
        case 33: want = V(B.x + Math.sin(camT * 0.3) * 18 * k, B.y + 5, B.z + Math.sin(camT * 0.6) * 10 * k); look = tgt(0, 1.4); break;
        case 34: { const R = (8 + 20 * (0.5 + 0.5 * Math.sin(camT * 0.1))) * k; want = V(B.x + Math.sin(camT * 0.35) * R, B.y + 3 + R * 0.25, B.z + Math.cos(camT * 0.35) * R); look = tgt(0, 1.4); break; }
        case 35: { if (!camStatic || ((camStatic.x - B.x) * fx + (camStatic.z - B.z) * fz) < -4 || Math.hypot(camStatic.x - B.x, camStatic.z - B.z) > 90) camStatic = at(32, 7, 1.8); want = camStatic.clone(); look = tgt(0, 1.2); break; }
        case 36: want = at(7, -5, 1.8); look = tgt(0, 1.2); break;
        case 37: want = at(7, 5, 1.8); look = tgt(0, 1.2); break;
        case 38: want = at(-18, 10, 30); look = tgt(5, 0); camSlow = true; break;
        case 39: want = at(-90, 0, 6); look = tgt(0, 1.3); break;
        case 40: want = at(-3, 0, 1.6); look = tgt(10, 1.2); break;
        case 41: want = at(0, 0, 3.6); look = tgt(40, 0.5); break;
        case 42: { const a = Math.sin(camT * 0.4) * 1.2, R = 11 * k; want = V(B.x - fx * Math.cos(a) * R + rx * Math.sin(a) * R, B.y + 3.2, B.z - fz * Math.cos(a) * R + rz * Math.sin(a) * R); look = tgt(2, 1.3); break; }
        default: want = at(0, 0, 220); look = tgt(0.1, 0);
      }
    } else if (camStatic) camStatic = null;
    { const dv = ST.view(dt); if (dv) { want = dv.pos.clone(); look = dv.look.clone(); } }
    const gh = world.heightAt(want.x, want.z); if (gh === gh && camMode !== 2) want.y = Math.max(want.y, gh + 1.5);
    if (camInit && (camPos.distanceTo(want) > 90 || !(camPos.x === camPos.x))) camInit = false; // teleport, new location or lost camera: snap instead of flying across the map
    if (!(want.x === want.x && want.y === want.y && want.z === want.z)) { want.set(S.x, S.y + 5, S.z - 10); look.set(S.x, S.y + 1, S.z); }
    const k = camMode === 2 || !camInit ? 1 : camSlow ? 1 - Math.exp(-dt * 1.6) : 1 - Math.exp(-dt * (7 + Math.min(8, Math.abs(S.fwd || 0) * 0.15)));
    camPos.lerp(want, k); camLook.lerp(look, camMode === 2 || !camInit ? 1 : 1 - Math.exp(-dt * 8)); camInit = true;
  }
  if (window.__rr && __rr.view) { const v = __rr.view; camPos.set(v.x, v.y, v.z); camLook.set(v.lx, v.ly, v.lz); }
  const mdView = state === 'play' && MD.view(camPos, camLook, dt);
  // camera collision: keep the chase camera out of buildings
  if (state === 'play' && camMode !== 2 && !mdView && !(window.__rr && __rr.view)) { const cc = world.collide(camPos.x, camPos.z, 0.6, camPos.y - 2); if (cc.hit) { camPos.x = cc.x; camPos.z = cc.z; } }
  // speed widens the field of view a little
  const spdNow = Math.abs(S.mode === 'drive' ? S.fwd || 0 : P.v); camera.fov += (((MD.air ? 62 : CAMFOV[camMode]) ?? 62) + (GS.fov || 0) + Math.min(20, spdNow * 0.3) - camera.fov) * Math.min(1, dt * 3); camera.updateProjectionMatrix();
  { const sp = Math.abs(S.fwd || 0), rough = state === 'play' && S.mode === 'drive' && !S.onRoad && S.vy === 0 ? Math.min(1, sp / 15) : 0; shakeT += dt * 30;
    camera.position.copy(camPos); camera.lookAt(camLook); g5.camera(camera); bumpK *= Math.exp(-dt * 6); camera.position.y += Math.sin(shakeT * 3.1) * 0.12 * bumpK; camera.position.y += Math.sin(shakeT * 1.7) * 0.06 * rough; camera.position.x += Math.sin(shakeT * 2.3) * 0.04 * rough; } sea.position.x = camPos.x; sea.position.z = camPos.z;
  { const [lon, lat] = here(), gh = world.heightAt(camPos.x, camPos.z), ct = world.get(world.center[0], world.center[1]);
    if (ct && ct.hg && ct.minH === undefined) { let mn = 1e9; for (const v of ct.hg) mn = Math.min(mn, v); ct.minH = mn; }
    camFwd.set(camLook.x - camPos.x, 0, camLook.z - camPos.z).normalize();
    envNow = sky.update(dt, camPos, lat, lon, isNaN(gh) ? camPos.y : gh, camFwd, ct && ct.minH !== undefined ? ct.minH : undefined); }
  gsAfterSky();
  // headlights and brake lights
  { const on = headOn === null ? envNow.night > 0.3 || envNow.fog > 0.5 || ENV.rain : headOn; truck.userData.hl.intensity = on && S.mode === 'drive' ? 60 : 0; truck.userData.beamMat.uniforms.k.value = on && S.mode === 'drive' ? Math.max(0.15, envNow.night || 0) * (1 + (envNow.fog || 0)) : 0; truck.userData.lamp.material.color.setScalar(on ? 2.6 : 1).multiply(LAMPC); truck.userData.brake.material.color.setHex(keys.down && S.mode === 'drive' ? 0xff2a1a : on ? 0xa0200f : 0x6a1a10); if (keys.down && S.mode === 'drive') truck.userData.brake.material.color.multiplyScalar(2.2); }
  updateDust(dt); updateLeaves(dt); updateSplash(dt); updateGlow();
  truck.userData.rev.material.color.setHex(S.mode === 'drive' && (S.fwd || 0) < -0.5 ? 0xfffff0 : 0x3a3a38);
  ambient(dt);
  if (audio && S.mode === 'drive') { const f = g5.engineHz(40 + Math.abs(fwd) * 4.5 + (keys.up ? 12 : 0)); audio.o.frequency.value = f; audio.o2.frequency.value = f * 0.5; }
  if (scene.fog) ENV.skyCol.value.copy(scene.fog.color); { const se = sky.sunDir ? sky.sunDir.y : 0.5; postFx.render(scene, camera, { night: ENV.night || 0, golden: se > -0.05 ? Math.max(0, 1 - Math.abs(se - 0.08) / 0.18) : 0, grey: sky.mix ? Math.min(1, Math.max(0, (sky.mix.cov - 0.5) * 2)) * 0.8 + (sky.mix.fog || 0) * 0.3 : 0, sun: sky.sunDir, speed: S.mode === 'drive' && !window.__noBlur ? Math.max(0, Math.min(1, (Math.hypot(S.vx || 0, S.vz || 0) - 22) / 18)) : 0 }); g5.afterRender(renderer.domElement); }
}


// ---------- v6 walk-a-trail mode: pick a footpath, track or cycleway in the loaded area and walk it ----------
const TRAIL_TYPES = new Set(['footway', 'path', 'track', 'bridleway', 'cycleway']);
let trail = null;
function listTrails() {
  const me = pos(), [cx, cy] = world.center, byName = new Map();
  for (let dx = -2; dx <= 2; dx++) for (let dy = -2; dy <= 2; dy++) {
    const t = world.get(cx + dx, cy + dy); if (!t || !t.pieces) continue;
    const ox = (t.tx - world.ox) * TS, oz = (t.ty - world.oy) * TS;
    for (const p of t.pieces) {
      if (!TRAIL_TYPES.has(p.type) || p.bridge || p.total < 80) continue;
      const nm = p.name || ('Unnamed ' + (p.type === 'track' ? 'track' : p.type === 'cycleway' ? 'cycleway' : 'trail'));
      const pts = p.pts.map(q => [q[0] + ox, q[1] + oz]);
      const d = Math.hypot(pts[0][0] - me.x, pts[0][1] - me.z);
      const e = byName.get(nm) || { name: nm, type: p.type, len: 0, best: null, n: 0 };
      e.len += p.total; e.n++; if (!e.best || p.total > e.best.total) e.best = { pts, total: p.total, d };
      byName.set(nm, e);
    }
  }
  return [...byName.values()].filter(e => e.best.total > 120 || e.name.indexOf('Unnamed') !== 0).sort((a, b) => a.best.d - b.best.d).slice(0, 60);
}
function startTrail(e, reverse) {
  const pts = reverse ? e.best.pts.slice().reverse() : e.best.pts, a = pts[0], b = pts[pts.length - 1];
  const dist = [0]; for (let i = 1; i < pts.length; i++) dist.push(dist[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  if (MD.air) MD.setMode('delivery', true); if (MD.free) MD.toggleFree(false);
  if (S.mode === 'drive') { S.vx = S.vz = 0; S.mode = 'walk'; if (audio) audio.g.gain.value = 0; }
  P.x = a[0]; P.z = a[1]; P.h = Math.atan2(pts[Math.min(3, pts.length - 1)][0] - a[0], pts[Math.min(3, pts.length - 1)][1] - a[1]); P.vy = 0; P.v = 0; P.swim = false; P.y = world.heightAt(P.x, P.z); const settle = !(P.y === P.y); if (settle) P.y = S.y;
  S.x = P.x; S.z = P.z; S.vx = S.vz = 0; try { world.update(P.x, P.z); } catch (e) { }
  walker.visible = true; camInit = false; camMode = 0;
  trail = { name: e.name, pts, dist, total: dist[dist.length - 1], settle };
  setBeacon({ x: b[0], z: b[1] }, 0x6fe08a); toast('🥾 ' + e.name + ' · ' + g5.fmtDist(trail.total), 2600);
}
function stopTrail(msg) { trail = null; beacon.visible = false; if (msg) toast(msg, 2200); $('mode').innerHTML = 'On foot · <kbd>F</kbd> vehicle · <kbd>M</kbd> atlas'; }
function trailTick() {
  if (!trail || S.mode !== 'walk') { if (trail && S.mode !== 'walk') stopTrail(); return; }
  if (trail.settle) { const y = world.heightAt(P.x, P.z); if (y === y) { P.y = y; trail.settle = false; camInit = false; } else { P.vy = 0; return; } }
  let bi = 0, bd = 1e9; for (let i = 0; i < trail.pts.length; i++) { const d = Math.hypot(trail.pts[i][0] - P.x, trail.pts[i][1] - P.z); if (d < bd) { bd = d; bi = i; } }
  const left = trail.total - trail.dist[bi], end = trail.pts[trail.pts.length - 1];
  $('mode').innerHTML = `🥾 ${trail.name} · ${g5.fmtDist(left)} to go${bd > 25 ? ' · off the trail' : ''}`;
  if (Math.hypot(end[0] - P.x, end[1] - P.z) < 9) { stopTrail('🏁 Trail complete: ' + trail.name); g5.chime && g5.chime(); }
}
function openTrailPicker() {
  let ov = $('trailPick'); if (!ov) { ov = document.createElement('div'); ov.id = 'trailPick'; ov.className = 'ov'; ov.style.zIndex = 8; document.body.appendChild(ov); }
  const list = listTrails(); ov.hidden = false;
  ov.innerHTML = '<div class="panel"><h2>Walk a trail</h2><p class="small">Footpaths, tracks and cycleways in the area around you. Pick one to start at its beginning and walk it.</p><div id="trailList" style="max-height:52vh;overflow:auto;display:flex;flex-direction:column;gap:6px"></div><div class="row2"><button class="alt" id="trailX">Cancel</button></div></div>';
  const box = ov.querySelector('#trailList');
  if (!list.length) box.innerHTML = '<p>No trails found nearby. Try the atlas (M) to travel to a park or forest, such as Coopers Rock, Blackwater Falls or Harpers Ferry.</p>';
  for (const e of list) {
    const row = document.createElement('div'); row.style.cssText = 'display:flex;gap:6px';
    const go = document.createElement('button'); go.className = 'alt'; go.style.flex = '1'; go.style.textAlign = 'left';
    go.textContent = `${e.name} · ${e.type} · ${g5.fmtDist(e.best.total)} · ${g5.fmtDist(e.best.d)} away`; go.onclick = () => { ov.hidden = true; startTrail(e, false); };
    const rv = document.createElement('button'); rv.className = 'alt'; rv.textContent = '⇄'; rv.title = 'Walk it from the other end'; rv.onclick = () => { ov.hidden = true; startTrail(e, true); };
    row.append(go, rv); box.appendChild(row);
  }
  $('trailX').onclick = () => { ov.hidden = true; };
}
addEventListener('keydown', e => { const o = $('trailPick'); if (o && !o.hidden && e.code === 'Escape') { o.hidden = true; e.stopImmediatePropagation(); } }, true);

// v5 gameplay layer
g5 = initGame5({ pauseMenu: (box, resume) => {
    const bar = document.createElement('div'); bar.style.cssText = 'display:flex;flex-wrap:wrap;gap:8px;margin:10px 0';
    const add = (t, f) => { const b = document.createElement('button'); b.className = 'btn'; b.textContent = t; b.onclick = () => { resume(); f && setTimeout(f, 30); }; bar.appendChild(b); };
    add('▶ Resume'); add('🗺️ Map, search & routes', () => atlas.open(here())); add('🧭 Modes & weather', () => MD.openMenu()); add('🚗 Ride along', () => { toast('Pick a start and end on the map, then press Ride along', 3600); atlas.open(here()); });
    add(soundOn ? '🔊 Sound on' : '🔈 Sound off', () => toggleSound()); add('⏩ Time-lapse', () => toast(sky.toggleLapse(), 1200)); add('🎥 Camera', () => { camMode = (camMode + 1) % CAM_NAMES.length; toast('Camera: ' + CAM_NAMES[camMode], 900); });
    add('🚀 Speed ×' + SPEEDMUL, () => cycleSpeed()); add('🏃 Walk speed ×' + WALKMUL, () => cycleWalk()); add(AW.on ? '🚶 Auto-walk: stop' : '🚶 Auto-walk: start', () => AW.toggle()); { const b = document.createElement('button'); b.className = 'btn'; b.textContent = '🎬 Auto-walk views…'; b.onclick = () => AW.openPanel(); bar.appendChild(b); } add(S.mode === 'walk' ? '🚚 Get back in (F)' : '🚶 Get out and walk (F)', () => toggleFoot()); add(window.__jobsOn ? '💼 Jobs: on' : '💼 Jobs: off', () => { window.__jobsOn = !window.__jobsOn; try { localStorage.setItem('rr.jobs', window.__jobsOn ? '1' : '0'); } catch (e) { } toast(window.__jobsOn ? 'Jobs on: press J or click a business' : 'Jobs off', 1600); }); add(XT.X.say ? '💬 NPC chat: on' : '💬 NPC chat: off', () => { XT.setSay(!XT.X.say); toast(XT.X.say ? 'NPC chat bubbles on' : 'NPC chat bubbles off', 1400); }); add('🥾 Walk a trail', () => openTrailPicker()); add('📱 Phone', () => PH.open()); add('🔨 Build a shack / shop', () => HS.openShop()); add('🏚️ Go home', () => { const h = HS.nearest(); if (h) travel(h.lon, h.lat, h.n); else toast('You have not built a shack yet', 1600); }); add('🛟 Back on the road', () => rescue('Back on the road')); add('🏠 Start menu', () => location.reload());
    const wx = [['live', 'Real weather'], ['clear', 'Clear'], ['fair', 'Fair'], ['cloudy', 'Partly cloudy'], ['overcast', 'Overcast'], ['rain', 'Rain'], ['storm', 'Thunderstorm'], ['fog', 'Fog'], ['snow', 'Snow']];
    const dd = MD.date || new Date(), iso = `${dd.getFullYear()}-${String(dd.getMonth() + 1).padStart(2, '0')}-${String(dd.getDate()).padStart(2, '0')}`;
    const cur = MD.live ? 'live' : sky.weather, hh = ENV.hour || 12, fmtH = h => `${Math.floor(h) % 12 || 12}:${String(Math.floor((h % 1) * 60)).padStart(2, '0')} ${h % 24 < 12 ? 'AM' : 'PM'}`;
    const tg = document.createElement('div'); tg.style.cssText = 'display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:10px;margin:8px 0;font-size:14px';
    tg.innerHTML = `<label style="display:flex;flex-direction:column;gap:4px">Time of day · <b id="pmHt">${fmtH(hh)}</b><input type="range" id="pmH" min="0" max="23.9" step="0.1" value="${hh}"></label>
      <label style="display:flex;flex-direction:column;gap:4px">Date<input type="date" id="pmD" value="${iso}" style="padding:8px;border-radius:8px"></label>
      <label style="display:flex;flex-direction:column;gap:4px">Weather<select id="pmW" style="padding:9px;border-radius:8px">${wx.map(([k, n]) => `<option value="${k}"${k === cur ? ' selected' : ''}>${n}</option>`).join('')}</select></label>
      <label style="display:flex;gap:8px;align-items:center"><input type="checkbox" id="pmL"${sky.rate > 1 ? ' checked' : ''}> Let time pass quickly</label>`;
    tg.querySelector('#pmH').oninput = e => { ENV.hour = +e.target.value; tg.querySelector('#pmHt').textContent = fmtH(ENV.hour); };
    tg.querySelector('#pmD').onchange = e => { const v = e.target.value; if (v) { const [y, mo, da] = v.split('-').map(Number); MD.applyDate(new Date(y, mo - 1, da, 12)); } };
    tg.querySelector('#pmW').onchange = e => { const v = e.target.value; if (v === 'live') MD.live = true; else { MD.live = false; sky.weather = v; sky.wT = 1e7; } };
    tg.querySelector('#pmL').onchange = e => { sky.rate = e.target.checked ? 900 : 1; };
    { const gs = document.createElement('label'); gs.style.cssText = 'display:flex;flex-direction:column;gap:4px'; gs.innerHTML = 'Graphics mode<select id="pmG" style="padding:9px;border-radius:8px">' + ['Lite', 'Standard', 'Upscaled'].map(gr => `<optgroup label="${gr === 'Lite' ? 'Lite: loads faster, less detail' : gr === 'Upscaled' ? 'Upscaled: sharper, more detail and polish (needs a strong GPU)' : 'Standard to Ultra'}">` + GFX.filter(g => g.grp === gr).map(g => `<option value="${g.id}"${g.id === GFXID ? ' selected' : ''}>${g.name}</option>`).join('') + '</optgroup>').join('') + '</select>'; gs.querySelector('select').onchange = e => setGfx(e.target.value); tg.appendChild(gs); }
    { const xs = document.createElement('div'); xs.style.cssText = 'grid-column:1/-1;border-top:1px solid rgba(255,250,240,.15);padding-top:8px;display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:10px';
      const X = XT.X, dens = X.snowLock !== null ? Math.round(X.snowLock * 100) : Math.round(ENV.snowCover.value * 100);
      xs.innerHTML = `<label style="display:flex;gap:8px;align-items:center"><input type="checkbox" id="pxX"${X.xmas ? ' checked' : ''}> 🎄 Christmas mode (lights, inflatables, scenes)</label>
        <label style="display:flex;flex-direction:column;gap:4px">Light style<select id="pxLs" style="padding:9px;border-radius:8px">${[['calm', 'Calm, slow glow'], ['steady', 'Steady'], ['twinkle', 'Twinkle'], ['wave', 'Slow waves']].map(([v, n]) => `<option value="${v}"${X.style === v ? ' selected' : ''}>${n}</option>`).join('')}</select></label>
        <label style="display:flex;flex-direction:column;gap:4px">Light colours<select id="pxLp" style="padding:9px;border-radius:8px"><option value="-1"${X.pal < 0 ? ' selected' : ''}>A different theme on every house</option>${XT.THEMES.map((t, i) => `<option value="${i}"${X.pal === i ? ' selected' : ''}>${t[0]}</option>`).join('')}</select></label>
        <label style="display:flex;flex-direction:column;gap:4px">Glow brightness<input type="range" id="pxLb" min="30" max="160" value="${Math.round(X.bright * 100)}"></label>
        <label style="display:flex;gap:8px;align-items:center"><input type="checkbox" id="pxN"${X.holdNight ? ' checked' : ''}> 🌙 Make it night</label>
        <label style="display:flex;flex-direction:column;gap:4px">Snowfall<select id="pxS" style="padding:9px;border-radius:8px">${[[0, 'Off'], [0.2, 'Flurries'], [0.4, 'Light'], [0.6, 'Moderate'], [0.85, 'Heavy'], [1, 'Blizzard']].map(([v, n]) => `<option value="${v}"${(sky.weather === 'snow' ? X.dens : 0) === v ? ' selected' : ''}>${n}</option>`).join('')}</select></label>
        <label style="display:flex;flex-direction:column;gap:4px">Snow on the ground · <b id="pxGt">${dens}%</b><input type="range" id="pxG" min="0" max="100" value="${dens}"></label>
        <label style="display:flex;gap:8px;align-items:center"><input type="checkbox" id="pxP"${X.npcOn ? ' checked' : ''}> 🧑 Chatty townspeople</label>`;
      xs.querySelector('#pxX').onchange = e => XT.setXmas(e.target.checked); xs.querySelector('#pxLs').onchange = e => XT.setStyle(e.target.value); xs.querySelector('#pxLp').onchange = e => XT.setTheme(+e.target.value); xs.querySelector('#pxLb').oninput = e => XT.setBright(+e.target.value / 100); xs.querySelector('#pxN').onchange = e => XT.setNight(e.target.checked);
      xs.querySelector('#pxS').onchange = e => XT.setSnowfall(+e.target.value); xs.querySelector('#pxP').onchange = e => XT.setNpcs(e.target.checked);
      xs.querySelector('#pxG').oninput = e => { XT.setSnowGround(+e.target.value / 100); xs.querySelector('#pxGt').textContent = e.target.value + '%'; ENV.snowCover.value = +e.target.value / 100; };
      tg.appendChild(xs); }
    box.insertBefore(tg, box.children[2] || null); box.insertBefore(bar, box.children[2] || null);
  }, S, P, keys, world, life, scene, camera, truck, ENV, beacon, toast, chime, audio: () => audio, soundOn: () => soundOn, playing: () => state === 'play' && !pending, job: () => job,
  addCash: n => { if (!unlimited) { cash += n; save(); } }, limit: () => curLimit, shake: k => { bumpK = Math.max(bumpK, k); } });
MD = initModes({ getCam: () => camMode, S, P, keys, world, life, scene, camera, renderer, truck, ENV, sky, grass, DRIVE, toast, chime, makePerson, toggleFoot, g5,
  audio: () => audio, soundOn: () => soundOn, TU: () => TU, pos, here, fmtDist: d => g5.fmtDist(d), addCash: n => { if (!unlimited) { cash += n; save(); } },
  ll2w: (lon, lat) => { const [fx, fy] = lonlatToTile(lon, lat); return [(fx - world.ox) * TS, (fy - world.oy) * TS]; },
  setBeacon: (p, c) => setBeacon(p, c), hideBeacon: () => { beacon.visible = false; }, rescue: m => { safe = null; rescue(m); }, setCam: m => { camMode = m; },
  atlasWps: l => atlas.setWaypoints && atlas.setWaypoints(l, true), ready: () => state === 'play' && !pending });
// ---------- atlas + title ----------
const atlas = new Atlas({
  onTravel: (lon, lat, label) => { atlas.close(); if (state === 'title') { ST.begin(lon, lat, label); return; } if (ST.isDemo()) ST.stopDemo(); if (MD.air) MD.setMode('delivery', true); if (MD.free) MD.toggleFree(false); if (MD.lapse) MD.stopLapse(); travel(lon, lat, label); MD.travelled(); },
  onWaypoints: l => MD.setWaypoints(l),
  onLapse: (lon, lat, label) => { atlas.close(); if (MD.air) MD.setMode('delivery', true); travel(lon, lat, label); MD.travelled(); MD.lapseAfterSpawn = true; },
  onClose: () => { if (atlas.onCloseTitle && state === 'title') atlas.onCloseTitle(); },
  onRide: r => { atlas.close(); if (state !== 'play') { toast('Start the game first, then pick a ride', 1800); return; } RIDE.start(r); },
  onSpin: (lon, lat, label) => { atlas.close(); if (state === 'title') { $('title').hidden = true; state = 'play'; postSpawn = {}; } if (MD.air) MD.setMode('delivery', true); ST.look(lon, lat, label); },
});
let postSpawn = null, ST = null;
function applyPost(o) { try { ST.apply(o); } catch (e) { console.error(e); } }
function begin(lon, lat, label, o = {}) {
  try { startSound(); if (audio && audio.ac.state === 'suspended') audio.ac.resume(); } catch (e) { console.warn('audio', e); }
  if (o.gfx !== undefined && o.gfx !== DETAIL) setDetail(o.gfx);
  if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
  try { window.focus(); canvas.focus && canvas.focus(); } catch (e) {}
  $('title').hidden = true; state = 'play'; postSpawn = o; travel(lon, lat, label);
  $('mode').innerHTML = 'Driving · <kbd>J</kbd> job · <kbd>M</kbd> atlas';
}
function setSound(on) { if (soundOn !== on) toggleSound(); }
ST = initStart({ saved: () => { try { return JSON.parse(localStorage.getItem('rr.save') || 'null'); } catch (e) { return null; } }, snapCam: () => { camInit = false; }, world, S, P, keys, camera, truck, sky, ENV, MD, toast, atlas, startList, begin, travel, pending: () => !!pending, ll2w: (lon, lat) => { const [fx, fy] = lonlatToTile(lon, lat); return [(fx - world.ox) * TS, (fy - world.oy) * TS]; }, setCam: m => { camMode = m; }, setSound, toggleFoot, get walker() { return walker; } });
const XT = initExtras({ scene, world, life, camera, S, P, ENV, sky, makePerson, animatePerson, toast, MD });
const missionPts = () => { const out = []; if (job) { if (job.stage === 'pickup') out.push(job.a, job.b); else out.push(job.b); } const J = MD.mjob; if (J) { if (J.kind === 'route' && J.stops) { for (let i = J.stage; i < J.stops.length && out.length < 5; i++) out.push(J.stops[i].o); } else { if (J.a) out.push(J.a); if (J.b) out.push(J.b); } } return out.filter(p => p && p.x === p.x && p.z === p.z).slice(0, 5); };
const ROUTE = initRoute({ world, pos, missionPts, miniRot: () => Math.PI + (S.mode === 'drive' ? S.h : P.h) });
let rideOn = false;
AW = initAutoWalk({ world, P, S, toast, camNames: CAM_NAMES, getCam: () => camMode, setCam: m => { camMode = m; }, mode: () => S.mode, state: () => state, toggleFoot: () => toggleFoot(),
  waypoints: () => (atlas.wps || []).map(w => { const [fx, fy] = lonlatToTile(w.lon, w.lat); return { x: (fx - world.ox) * TS, z: (fy - world.oy) * TS }; }), legs: () => ROUTE.legs(), pathTo: (x, z) => ROUTE.pathTo(x, z) });
const RIDE = initRide({ world, S, toast, ll2w: (lon, lat) => { const [fx, fy] = lonlatToTile(lon, lat); return [(fx - world.ox) * TS, (fy - world.oy) * TS]; }, w2ll: (x, z) => tileToLonLat(world.ox + x / TS, world.oy + z / TS), pos, localPath: (x, z) => ROUTE.pathTo(x, z),
  cycleCam: () => { camMode = (camMode + 1) % CAM_NAMES.length; toast('Camera: ' + CAM_NAMES[camMode], 900); }, setRideActive: v => { rideOn = v; }, inAir: () => !!MD.air || !!MD.free || !!MD.active(), mode: () => S.mode, toggleFoot: () => { S.vx = S.vz = 0; toggleFoot(); },
  travel: (lon, lat, label) => travel(lon, lat, label), pending: () => !!pending, state: () => state, noteSafe: (x, z) => { safe = { x, z }; } });
const GAS = initGas({ world, scene, S, P, toast, DRIVE, fuel: () => (g5 && g5.data ? g5.data.fuel : 1), addFuel: n => { if (g5 && g5.data) g5.data.fuel = Math.min(1, g5.data.fuel + n); }, chime });
const PH = initPhone({ toast, S, P, chime, state: () => state, paused: () => g5.paused, activeJob: () => !!job || !!MD.mjob, inAir: () => !!MD.air || !!MD.free,
  startJob: () => { if (MD.mode === 'delivery') newJob(); else MD.newServiceJob(); }, cancelJob: () => { if (job) cancelJob(); else if (MD.mjob) MD.endJob && MD.endJob(null, 'Job cancelled'); },
  jobText: () => job ? (job.stage === 'pickup' ? `Pick up at ${job.a.p.n || 'the shop'} and drop it at ${job.b.p.n || 'the address'}.` : `Drop it at ${job.b.p.n || 'the address'}.`) : MD.mjob ? (MD.mjob.text || MD.mjob.title || 'Check your route.') : '',
  addCash: n => { if (!unlimited) { cash += n; save(); } }, openMap: () => atlas.open(here()),
  navGas: () => { let best = null; for (const o of life.allPois()) { if (o.p.v !== 'fuel') continue; const d = Math.hypot(o.x - pos().x, o.z - pos().z); if (!best || d < best.d) best = { d, o }; } if (!best) { toast('No gas stations loaded nearby', 1600); return; } setBeacon(best.o, 0xffa030); toast(`⛽ ${best.o.p.n || 'Gas station'} · ${g5.fmtDist(best.d)} away. Follow the beacon.`, 3200); },
  goHome: () => { const h = HS.nearest(); if (h) travel(h.lon, h.lat, h.n); else toast('You have not built a shack yet', 1600); } });
window.__jobsOn = false; try { window.__jobsOn = localStorage.getItem('rr.jobs') === '1'; } catch (e) { }
const w2ll = (x, z) => tileToLonLat(world.ox + x / TS, world.oy + z / TS);
const HS = initHouse({ scene, world, S, P, toast, ll2w: (lon, lat) => { const [fx, fy] = lonlatToTile(lon, lat); return [(fx - world.ox) * TS, (fy - world.oy) * TS]; }, w2ll, spend, cash: () => cash, unlimited: () => unlimited, here, ENV, sleep: () => { }, refreshMap: () => { try { atlas.houses = HS.houses(); } catch (e) { } } });
atlas.houses = HS.houses();
window.__setUnlimited = v => { unlimited = !!v; };
mini.canvas.style.pointerEvents = 'auto'; mini.canvas.style.cursor = 'pointer'; mini.canvas.title = 'Open the full map';
mini.canvas.addEventListener('wheel', e => { e.preventDefault(); miniR = Math.max(110, Math.min(1500, miniR * (e.deltaY > 0 ? 1.2 : 1 / 1.2))); toast('Minimap range ' + Math.round(miniR * 2) + ' m', 700); }, { passive: false });
mini.canvas.addEventListener('click', () => { if (state === 'play') atlas.open(here()); });
{ const fb = document.createElement('button'); fb.id = 'footBtn'; fb.className = 'btn'; fb.style.cssText = 'position:fixed;right:12px;bottom:218px;z-index:3;padding:8px 12px;font-size:13px;display:none'; fb.onclick = e => { e.stopPropagation(); toggleFoot(); fb.blur(); }; document.body.appendChild(fb);
  setInterval(() => { fb.style.display = state === 'play' && !atlas.isOpen ? 'block' : 'none'; const t = S.mode === 'walk' ? '🚚 Get back in (F)' : '🚶 Get out and walk (F)'; if (fb.textContent !== t) fb.textContent = t; }, 400); }
// title backdrop: first start city
{ const [, lon, lat] = startList[0]; const [fx, fy] = lonlatToTile(lon, lat); world.setOrigin(Math.floor(fx), Math.floor(fy)); const [x, z] = world.toLocal(fx, fy); S.x = x; S.z = z; world.update(x, z); setInterval(() => { if (state === 'title') world.update(S.x, S.z); }, 200); }
loadJSON(CFG.map).then(d => {
  mapData = d; if (!d) { $('ldmsg').textContent = 'Atlas not found; driving still works.'; $('stInfo').textContent = 'Atlas not found; use Quick start.'; return; }
  ST.mapReady(d);
  placeGrid = new Map();
  for (const p of d.places) { const k = Math.floor(p[0] / 1e4) * 10000 + Math.floor(p[1] / 1e4); let a = placeGrid.get(k); if (!a) placeGrid.set(k, a = []); a.push(p); }
  atlas.setData(d);
});
{ const q = location.search.match(/[?&]detail=(\d)/); let d0 = null; try { d0 = localStorage.getItem('rr.detail'); } catch (e) {}
  const coarse = matchMedia('(pointer:coarse)').matches; let sg = null; try { sg = localStorage.getItem('rr.gfx'); } catch (e) {}
  if (!q && sg && GFX.some(g => g.id === sg)) applyGfx(GFX.find(g => g.id === sg), true); else setDetail(q ? Math.min(3, +q[1]) : d0 !== null ? Math.min(3, +d0) : 0, true);
  restoreGS(); }
TU = initTouch({ keys, onKey: (code, down = true) => document.body.dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', { code, bubbles: true })), toggleFoot });
window.__rr = { AW, RIDE, w2ll, PH, ROUTE, GAS, HS, camera, XT, setGfx, GFX, listTrails, startTrail, openTrailPicker, getTrail: () => trail, g5, MD, atlas, job: () => job, setDetail: d => setDetail(d), ll2w: (lon, lat) => { const [fx, fy] = lonlatToTile(lon, lat); return [(fx - world.ox) * TS, (fy - world.oy) * TS]; }, view: null, S, P, world, life, travel, keys, setCam: m => camMode = m, CAM_NAMES, begin, toggleFoot, newJob, sky, ENV, fps: 0, renderer, TS };
let fpsN = 0, fpsT = performance.now(); let govLow = 0, govSteps = 0;
setInterval(() => { const n = performance.now(); window.__rr.fps = Math.round(fpsN * 1000 / (n - fpsT)); fpsN = 0; fpsT = n;
  // v6.2 adaptive quality: two slow samples in a row (and the tab is visible) steps the detail preset down once, up to two steps
  if (state === 'play' && !pending && !document.hidden && window.__rr.fps > 0 && window.__rr.fps < 18) { govLow++; if (govLow >= 2 && govSteps < 2 && !window.__noGov) { govLow = 0; govSteps++; const i = BASE_IDS.indexOf(GFXID); if (i > 0) { setDetail(i - 1); toast('Running slowly, so graphics were lowered one step. Change it in the pause menu.', 3200); } else if (i < 0) { const lo = GFX.find(g => g.id === 'standard'); if (lo) applyGfx(lo); } } } else govLow = 0; }, 2000);
requestAnimationFrame(frame);


// Graphics button: always visible. Opens the preset picker plus one control per setting. Default is Low.
{
  const btn = document.createElement('button');
  btn.id = 'gfxBtn'; btn.type = 'button'; btn.setAttribute('aria-haspopup', 'true');
  btn.style.cssText = 'position:fixed;right:12px;bottom:44px;z-index:30;padding:8px 12px;border-radius:10px;border:1px solid rgba(255,250,240,.35);background:rgba(20,24,30,.78);color:#fff;font:600 13px/1 system-ui,Arial,sans-serif;cursor:pointer';
  const pan = document.createElement('div');
  pan.id = 'gfxPanel';
  pan.style.cssText = 'position:fixed;right:12px;bottom:84px;z-index:31;width:min(340px,92vw);max-height:min(76vh,640px);overflow:auto;padding:12px;border-radius:12px;border:1px solid rgba(255,250,240,.35);background:rgba(20,24,30,.95);color:#fff;font:13px system-ui,Arial,sans-serif;display:none;flex-direction:column;gap:6px';
  const groups = [...new Set(GS_DEFS.map(d => d[2]))];
  pan.innerHTML = '<b style="font-size:15px">Graphics</b><label style="display:flex;flex-direction:column;gap:4px">Preset<select id="gfxSel" style="padding:9px;border-radius:8px">' + ['Lite', 'Standard', 'Upscaled'].map(gr => `<optgroup label="${gr}">` + GFX.filter(g => g.grp === gr).map(g => `<option value="${g.id}">${g.name}</option>`).join('') + '</optgroup>').join('') + '</select></label>'
    + '<span style="opacity:.75">Low is fastest. Picking a preset resets the fine controls below. Shortcut: <kbd>G</kbd> cycles Low, Standard, High, Ultra.</span>'
    + groups.map(gr => `<div style="margin-top:6px;font-weight:700;opacity:.9;border-top:1px solid rgba(255,255,255,.18);padding-top:6px">${gr}</div>` + GS_DEFS.filter(d => d[2] === gr).map(d => d[3] === 'b'
      ? `<label style="display:flex;justify-content:space-between;align-items:center;gap:8px">${d[1]}<input type="checkbox" data-k="${d[0]}"></label>`
      : `<label style="display:grid;grid-template-columns:1fr auto;gap:2px 8px"><span>${d[1]}</span><output data-o="${d[0]}" style="opacity:.8"></output><input style="grid-column:1/3;width:100%" type="range" data-k="${d[0]}" min="${d[4]}" max="${d[5]}" step="${d[6]}"></label>`).join('')).join('')
    + '<div style="display:flex;gap:8px;margin-top:8px"><button type="button" id="gfxReset" style="flex:1;padding:8px;border-radius:8px">Reset fine controls</button><button type="button" id="gfxLow" style="flex:1;padding:8px;border-radius:8px">Reset to Low</button></div>';
  document.body.appendChild(pan); document.body.appendChild(btn);
  const sel = pan.querySelector('#gfxSel');
  const fmt = (d, v) => d[9] ? d[9](+v) : v;
  const sync = () => { for (const d of GS_DEFS) { const el = pan.querySelector(`[data-k="${d[0]}"]`); if (!el) continue; const v = gsEff(d[0]); if (d[3] === 'b') el.checked = !!v; else { el.value = v; const o = pan.querySelector(`[data-o="${d[0]}"]`); if (o) o.textContent = fmt(d, v); } } };
  const label = () => { const g = GFX.find(x => x.id === GFXID); const nm = (g ? g.name.replace(/ \(.*\)$/, '') : 'Custom') + (Object.keys(GS).length ? ' +' + Object.keys(GS).length : ''); btn.textContent = '⚙ Graphics: ' + nm; if (g && sel.value !== g.id && document.activeElement !== sel) sel.value = g.id; };
  sel.onchange = e => { setGfx(e.target.value); sync(); label(); };
  pan.addEventListener('input', e => { const el = e.target, k = el.dataset.k; if (!k) return; const d = GS_DEFS.find(x => x[0] === k); const v = d[3] === 'b' ? el.checked : +el.value; setGS(k, v); const o = pan.querySelector(`[data-o="${k}"]`); if (o) o.textContent = fmt(d, v); label(); });
  pan.querySelector('#gfxReset').onclick = () => { resetGS(false); sync(); label(); toast('Fine controls reset', 1200); };
  pan.querySelector('#gfxLow').onclick = () => { setGfx('low'); sync(); label(); };
  btn.onclick = () => { pan.style.display = pan.style.display === 'none' ? 'flex' : 'none'; sync(); label(); };
  ['keydown', 'keyup', 'wheel', 'mousedown', 'pointerdown', 'touchstart'].forEach(t => pan.addEventListener(t, e => e.stopPropagation(), { passive: true }));
  label(); setInterval(label, 700);
}
