// WebGL2 renderer, fly / street cameras, play mode (drive and walk) and minimap.
import { WorldStreamer, worldToGeo, geoToWorld, nearestRoad } from './client.js';
import { TouchStick, PadReader, PAD } from './controls.js';
import { Colliders, angleDiff, forwardOf } from './sim.js';
import { City } from './city.js';
import { daylight, GameClock } from './daylight.js';
import { Sound, Radio } from './audio.js';
import { CAR_COLOURS, SHIRTS, VEHICLES, puffModel, bodyModel, legModel, personModel, fallenModel, policeModel, sirenModel, markerModel, modelMatrix } from './models.js';

const VS = `#version 300 es
layout(location=0) in vec3 p; layout(location=1) in vec3 n; layout(location=2) in vec4 c;
uniform mat4 vp; uniform mat4 model; out vec3 wp; out vec3 wn; out vec4 col;
void main(){ vec4 w=model*vec4(p,1.0); wp=w.xyz; wn=mat3(model)*n; col=c; gl_Position=vp*w; }`;
const FS = `#version 300 es
precision highp float; in vec3 wp; in vec3 wn; in vec4 col;
uniform vec3 eye; uniform float fogFar; uniform int windows; uniform vec3 tint; uniform float time;
uniform vec3 lightDir; uniform vec3 sunLight; uniform vec3 ambient; uniform vec3 fogCol; uniform float night;
uniform vec3 headPos; uniform vec2 headDir; uniform vec3 lamps[24]; uniform int lampCount;
out vec4 o;
float h21(vec2 q){ return fract(sin(dot(q,vec2(127.1,311.7)))*43758.5453); }
void main(){
  vec3 n=normalize(wn); vec3 base=col.rgb*tint;
  bool glow=col.a<0.75; // vertex alpha 0.5 marks lamps and car lights
  float lit=0.0;
  if(windows==2){ // water: moving ripples
    float r=sin(wp.x*0.35+time*1.3)*sin(wp.z*0.29-time*1.1)+0.5*sin((wp.x+wp.z)*0.8+time*2.1);
    base*=1.0+0.07*r;
  }
  if(windows==1){
    base*=mix(0.62,1.0,smoothstep(0.0,2.8,wp.y)); // darker where walls meet the ground
    float along=dot(wp.xz, vec2(-n.z,n.x));
    vec2 g=vec2(along/2.6, wp.y/3.2); vec2 f=fract(g);
    float w=step(0.22,f.x)*step(f.x,0.78)*step(0.3,f.y)*step(f.y,0.78)*step(1.0,wp.y)*(1.0-abs(n.y));
    float fade=1.0-smoothstep(150.0,420.0,distance(eye,wp));
    base=mix(base, vec3(0.045,0.075,0.12), mix(0.2, w*0.85, fade));
    lit=w*step(0.55, h21(floor(g)+floor(wp.xz/37.0)*7.0)); // some rooms have the light on
  }
  vec3 light=ambient*(0.75+0.25*n.y)+sunLight*max(dot(n,lightDir),0.0);
  if(night>0.01){
    for(int i=0;i<24;i++){
      if(i>=lampCount) break;
      vec3 d=lamps[i]-wp; float dist=length(d); float k=max(0.0,1.0-dist/17.0);
      light+=vec3(1.0,0.76,0.42)*night*k*k*(0.35+0.65*max(dot(n,d/dist),0.0))*1.7;
    }
    vec3 hd=wp-headPos; float hl=length(hd.xz);
    if(hl>0.3 && hl<50.0 && wp.y<headPos.y+3.0){
      float cone=smoothstep(0.8,0.965,dot(hd.xz/hl, headDir));
      light+=vec3(1.0,0.95,0.82)*night*cone*pow(1.0-hl/50.0,1.4)*2.4*max(max(n.y,0.0),max(dot(n,-normalize(hd)),0.0));
    }
  }
  vec3 c3=base*light;
  if(windows==2){ vec3 v=normalize(eye-wp); c3+=sunLight*pow(max(dot(n,normalize(lightDir+v)),0.0),90.0)*0.9; }
  if(glow) c3=mix(c3, base*1.35, max(night,0.3));
  if(windows==1) c3=mix(c3, vec3(1.0,0.74,0.4), night*lit*0.9);
  float fog=smoothstep(fogFar*0.45,fogFar,distance(eye,wp));
  c3=mix(c3, fogCol, fog);
  o=vec4(pow(c3,vec3(1.0/2.2)),1.0);
}`;
const SKY_VS = `#version 300 es
out vec2 s; void main(){ vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2))*2.0-1.0; s=p; gl_Position=vec4(p,0.9999,1.0); }`;
const SKY_FS = `#version 300 es
precision highp float; in vec2 s; uniform vec3 right; uniform vec3 up; uniform vec3 forward; uniform vec2 span;
uniform vec3 sunDir; uniform vec3 top; uniform vec3 horizon; uniform float night; uniform float dusk; out vec4 o;
float h21(vec2 q){ return fract(sin(dot(q,vec2(127.1,311.7)))*43758.5453); }
void main(){
  vec3 d=normalize(forward+s.x*span.x*right+s.y*span.y*up);
  float h=max(d.y,0.0);
  vec3 c=mix(horizon, top, pow(h,0.6));
  float sun=max(dot(d,sunDir),0.0);
  c+=vec3(1.0,0.9,0.7)*(pow(sun,400.0)*1.2+pow(sun,12.0)*0.12)*(1.0-night);
  c+=vec3(0.55,0.22,0.05)*dusk*pow(sun,4.0)*(1.0-h);
  c+=vec3(0.9,0.92,1.0)*pow(max(dot(d,-sunDir),0.0),1200.0)*night*1.6; // moon
  if(d.y>0.0){ vec2 q=floor(vec2(atan(d.z,d.x)*160.0, asin(d.y)*160.0)); c+=step(0.997,h21(q))*night*0.85*smoothstep(0.0,0.3,d.y); }
  o=vec4(c,1.0);
}`;
const ORDER = ['terrain', 'areas', 'water', 'sidewalks', 'paths', 'rail', 'roads', 'markings', 'barriers', 'walls', 'roofs', 'trees', 'props'];
const FLAT = ['terrain', 'areas', 'water', 'sidewalks', 'paths', 'rail', 'roads', 'markings'];

export async function startViewer(host, ui) {
  const read = host.read;
  const json = async (path) => JSON.parse(new TextDecoder().decode(await read(path)));
  const manifest = await json('manifest.json');
  const graph = await json('roads.json');
  const canvas = ui.canvas;
  const gl = canvas.getContext('webgl2', { antialias: true });
  if (!gl) throw new Error('WebGL2 is not available in this browser');

  const shader = (type, src) => {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    return s;
  };
  const program = gl.createProgram();
  gl.attachShader(program, shader(gl.VERTEX_SHADER, VS));
  gl.attachShader(program, shader(gl.FRAGMENT_SHADER, FS));
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
  const sky = gl.createProgram();
  gl.attachShader(sky, shader(gl.VERTEX_SHADER, SKY_VS));
  gl.attachShader(sky, shader(gl.FRAGMENT_SHADER, SKY_FS));
  gl.linkProgram(sky);
  if (!gl.getProgramParameter(sky, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(sky));
  const skyUniform = Object.fromEntries(['right', 'up', 'forward', 'span', 'sunDir', 'top', 'horizon', 'night', 'dusk'].map((n) => [n, gl.getUniformLocation(sky, n)]));
  const skyVao = gl.createVertexArray();
  gl.useProgram(program);
  const uniform = Object.fromEntries(['vp', 'model', 'eye', 'fogFar', 'windows', 'tint', 'time', 'lightDir', 'sunLight', 'ambient', 'fogCol', 'night', 'headPos', 'headDir', 'lamps', 'lampCount'].map((n) => [n, gl.getUniformLocation(program, n)]));
  gl.uniform3f(uniform.tint, 1, 1, 1);

  const gpu = new Map();
  const createMesh = (name, m) => {
      const vao = gl.createVertexArray();
      gl.bindVertexArray(vao);
      const buffers = [];
      const buffer = (target, data) => {
        const b = gl.createBuffer();
        buffers.push(b);
        gl.bindBuffer(target, b);
        gl.bufferData(target, data, gl.STATIC_DRAW);
      };
      [[m.positions, 3, gl.FLOAT, false], [m.normals, 3, gl.FLOAT, false], [m.colours, 4, gl.UNSIGNED_SHORT, true]]
        .forEach(([data, size, type, normalised], i) => {
          buffer(gl.ARRAY_BUFFER, data);
          gl.enableVertexAttribArray(i);
          gl.vertexAttribPointer(i, size, type, normalised, 0, 0);
        });
      buffer(gl.ELEMENT_ARRAY_BUFFER, m.indices);
      gl.bindVertexArray(null);
      return { name, vao, buffers, count: m.indices.length };
  };
  // Endless ground under everything: the edge of the baked map fades into fog instead of showing the void.
  const SK = 40000;
  const skirt = createMesh('skirt', {
    positions: new Float32Array([-SK, 0, -SK, SK, 0, -SK, SK, 0, SK, -SK, 0, SK]),
    normals: new Float32Array([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0]),
    colours: Uint16Array.from([0.27, 0.36, 0.22, 1, 0.27, 0.36, 0.22, 1, 0.27, 0.36, 0.22, 1, 0.27, 0.36, 0.22, 1], (v) => Math.round(v * 65535)),
    indices: new Uint32Array([0, 2, 1, 0, 3, 2]),
  });
  const colliders = new Colliders();
  const upload = (tile) => {
    gpu.set(tile.info.key, Object.entries(tile.layers).map(([name, m]) => createMesh(name, m)));
    colliders.addTile(tile);
  };
  const release = (tile) => {
    for (const l of gpu.get(tile.info.key) ?? []) { gl.deleteVertexArray(l.vao); l.buffers.forEach((b) => gl.deleteBuffer(b)); }
    gpu.delete(tile.info.key);
    colliders.removeTile(tile.info.key);
  };
  const streamer = new WorldStreamer(manifest, read, { radius: 700, onLoad: upload, onUnload: release, onError: (e) => { console.error(e); ui.status.textContent = `Tile failed: ${e.message}`; } });

  const cam = { x: 0, y: 180, z: 320, yaw: 0, pitch: -0.5, street: false };
  const spawn = manifest.spawnPoints[0];
  const overview = () => {
    const span = Math.min(manifest.bounds.maxX - manifest.bounds.minX, 1400);
    Object.assign(cam, { x: 0, y: span * 0.28, z: span * 0.42, yaw: 0, pitch: -0.55, street: false });
  };
  const goStreet = (point = spawn) => {
    if (!point) return;
    const [x, y, z] = point.position;
    Object.assign(cam, { x, y: y + 1.7, z, yaw: point.heading, pitch: 0, street: true });
  };
  overview();
  let spawnIndex = 0;
  ui.streetButton.onclick = () => (cam.street ? overview() : goStreet());
  ui.playButton.onclick = () => { setPlaying(!playing); ui.playButton.blur(); };
  ui.actionButton.onclick = () => { enterExit(); ui.actionButton.blur(); };
  ui.jobButton.onclick = () => { game.takeJob(); ui.jobButton.blur(); };
  ui.muteButton.onclick = () => { ui.muteButton.textContent = sound.toggleMute() ? 'Sound off (M)' : 'Sound on (M)'; ui.muteButton.blur(); };
  ui.nextButton.onclick = () => { spawnIndex = (spawnIndex + 1) % manifest.spawnPoints.length; goStreet(manifest.spawnPoints[spawnIndex]); };

  // Play mode
  let saved = 0;
  const cashKey = 'osm-city-cash'; // one wallet across every area
  try { saved = Math.max(0, Number(localStorage.getItem(cashKey)) || 0, Number(localStorage.getItem(`${cashKey}:${manifest.name}`)) || 0); } catch { /* storage unavailable */ }
  const game = new City(manifest, graph, colliders, { cash: saved });
  const sound = new Sound();
  const radio = new Radio(sound);
  const tuneRadio = () => { if (gestured || playing) sound.start(); tell(radio.cycle(), 2.5); };
  const saveCash = () => { try { localStorage.setItem(cashKey, String(game.cash)); } catch { /* storage unavailable */ } };
  /** The home start: a spot the player saved, else the driveway, else the street nearest the centre. */
  const startAtHome = () => {
    const home = host.home();
    if (home.world === host.world && home.x != null) game.teleport(home.x, home.z);
    else if (manifest.start) game.placeAt(manifest.start.x, manifest.start.z, manifest.start.heading);
    else game.teleport(0, 0);
  };
  const inHomeWorld = () => host.home().world === host.world;
  if (host.arrival && host.arrival.x !== null) game.teleport(host.arrival.x, host.arrival.z);
  else if (inHomeWorld()) startAtHome();
  else game.teleport(0, 0);
  const people = SHIRTS.map((c) => createMesh('person', personModel(c)));
  const fallen = SHIRTS.map((c) => createMesh('fallen', fallenModel(c)));
  const cop = createMesh('police', policeModel());
  const sirens = [createMesh('red', sirenModel(true)), createMesh('blue', sirenModel(false))];
  const marker = createMesh('marker', markerModel());
  const garageMarker = createMesh('garage', markerModel([60, 220, 120], 12));
  const puffs = [createMesh('smoke', puffModel(150)), createMesh('smoke', puffModel(35))];
  const smoke = [];
  let smokeClock = 0;
  let notice = { text: '', until: 0 };
  const cars = VEHICLES.map((make) => CAR_COLOURS.map((c) => createMesh('car', make(c))));
  const body = createMesh('body', bodyModel());
  const leg = createMesh('leg', legModel());
  let playing = false;
  const chase = { orbit: 0, tilt: 0, heading: game.player.heading, held: 0 };
  const setPlaying = (on) => {
    playing = on;
    document.body.classList.toggle('playing', on);
    keys.clear();
    if (on) {
      if (gestured) sound.start();
      Object.assign(chase, { orbit: 0, tilt: 0, heading: game.player.heading });
      cam.street = false;
    } else {
      overview();
      sound.update({ active: false });
      radio.update(false);
    }
  };
  const tell = (text, seconds = 3) => { notice = { text, until: performance.now() + seconds * 1000 }; ui.hint.textContent = text; };
  const enterExit = () => {
    if (!game.toggleVehicle()) tell(game.driving ? 'Slow down to get out' : 'Walk up to a car');
    else chase.orbit = 0;
  };

  // ---- Locations: warp anywhere ----
  const isOpen = (d) => d.classList.contains('open');
  const dialogOpen = () => isOpen(ui.places) || isOpen(ui.controls) || isOpen(ui.start);
  const note = (t) => { ui.placeNote.textContent = t; };
  const kindLabel = (k) => k.replace(/_/g, ' ');
  let searchSeq = 0;
  const here = () => (playing ? game.player : cam);
  const localWarp = (x, z) => {
    if (playing) { game.teleport(x, z); Object.assign(chase, { orbit: 0, heading: game.player.heading }); }
    else { const n = game.world.surface.nearest(x, z) ?? { x, z }; goStreet({ position: [n.x, (n.y ?? 0), n.z], heading: n.heading ?? 0 }); }
    closeDialogs();
  };
  const warp = async (target) => {
    if (target.x !== undefined && target.world === undefined && target.lat === undefined) return localWarp(target.x, target.z);
    if (target.lat !== undefined && target.world === undefined) { // inside this area already?
      const p = geoToWorld(manifest, target.lat, target.lon);
      const b = manifest.bounds;
      if (p.x > b.minX + 60 && p.x < b.maxX - 60 && p.z > b.minZ + 60 && p.z < b.maxZ - 60) return localWarp(target.x ?? p.x, target.z ?? p.z);
    }
    saveCash();
    ui.loading.classList.add('open');
    ui.loadingText.textContent = `Going to ${target.name ?? 'location'}…`;
    try {
      await host.warp({ ...target, play: playing }, (m) => { ui.loadingText.textContent = m; });
    } catch (err) {
      ui.loading.classList.remove('open');
      note(err.message);
    }
  };
  const goHome = () => {
    const h = host.home();
    if (h.world === host.world) {
      closeDialogs();
      startAtHome();
      if (playing) Object.assign(chase, { orbit: 0, heading: game.player.heading });
      else setPlaying(true);
      return;
    }
    warp(host.mode === 'offline' ? { world: h.world, x: h.x ?? null, z: h.z ?? null, name: h.name } : { lat: h.lat, lon: h.lon, name: h.name, x: h.x ?? null, z: h.z ?? null });
  };
  const row = (label, small, onClick) => {
    const b = document.createElement('button');
    b.textContent = label;
    if (small) { const s = document.createElement('small'); s.textContent = small; b.append(s); }
    b.onclick = onClick;
    return b;
  };
  const heading = (text) => { const h = document.createElement('h3'); h.textContent = text; return h; };
  // Start menu: browse every city, town, village, hamlet, hospital, school and so on by state.
  let browse = null; // { group, label }
  let browseState = '';
  let cats = null;
  const renderBrowse = async (q, seq) => {
    const list = [row('← Back to start menu', '', () => { browse = null; ui.placeSearch.value = ''; renderPlaces(''); })];
    list.push(heading(`${browse.label}${browseState ? ' · ' + browseState : ' · all states'}`));
    note('Loading…');
    const res = await host.browse(browse.group, browseState, q).catch(() => ({ total: 0, places: [] }));
    if (seq !== searchSeq) return;
    note(`${res.total.toLocaleString()} found${res.total > res.places.length ? `, showing the first ${res.places.length} (type to narrow)` : ''}`);
    list.push(...res.places.map((f) => row(f.name, `${kindLabel(f.kind)} · ${f.label}`, () => warp(f))));
    ui.placeList.replaceChildren(...list);
    ui.placeList.scrollTop = 0;
  };
  const renderMenu = async (list) => {
    cats ??= await host.categories().catch(() => null);
    if (!cats) return;
    const sel = document.createElement('select');
    sel.setAttribute('aria-label', 'State');
    sel.append(new Option('All states', ''), ...cats.states.map((st) => new Option(st, st)));
    sel.value = browseState;
    sel.onchange = () => { browseState = sel.value; renderPlaces(''); };
    const count = (g) => (browseState ? cats.byState[browseState]?.[g.id] ?? 0 : g.count);
    list.push(heading('Start location menu'), sel, ...cats.groups.filter((g) => count(g)).map((g) => row(g.label, count(g).toLocaleString(), () => { browse = { group: g.id, label: g.label }; ui.placeSearch.value = ''; renderPlaces(''); })));
  };
  const renderPlaces = async (query) => {
    const q = query.trim();
    const seq = ++searchSeq;
    if (browse && host.mode !== 'offline' && !/^-?\d/.test(q)) return renderBrowse(q, seq);
    const list = [];
    const coords = q.match(/^(-?\d+(?:\.\d+)?)\s*[, ]\s*(-?\d+(?:\.\d+)?)$/);
    if (coords) {
      const lat = Number(coords[1]); const lon = Number(coords[2]);
      list.push(heading('Coordinates'), row(`Go to ${lat}, ${lon}`, '', () => warp({ lat, lon, name: `${lat}, ${lon}` })));
    }
    const home = host.home();
    if (!q) list.push(heading('Home'), row(home.name ?? 'Home base', home.world === host.world ? 'in this area' : '', goHome));
    if (!q && home.x != null) list.push(row('Reset home to the original address', '', () => { host.clearHome(); renderPlaces(''); note('Home is the original address again.'); }));
    const words = q.toLowerCase().split(/\s+/).filter(Boolean);
    const p = here();
    const nearby = (manifest.places ?? [])
      .filter((pl) => words.every((w) => pl.name.toLowerCase().includes(w) || pl.kind.includes(w)))
      .map((pl) => ({ ...pl, d: Math.hypot(pl.x - p.x, pl.z - p.z) }))
      .sort((a, b) => a.d - b.d).slice(0, q ? 40 : 25);
    if (nearby.length) list.push(heading(`In ${manifest.name}`), ...nearby.map((pl) => row(pl.name, `${kindLabel(pl.kind)} · ${Math.round(pl.d)} m`, () => warp({ x: pl.x, z: pl.z }))));
    if (host.mode === 'offline') {
      const areas = await host.search(q);
      if (areas.length) list.push(heading('Areas in this file'), ...areas.map((a) => row(a.name, a.world === host.world ? 'you are here' : '', () => warp({ world: a.world, name: a.name }))));
      if (seq === searchSeq) note(q && !areas.length && !nearby.length ? 'Not in this offline copy. Run "node cli.js play" to go anywhere.' : '');
    } else if (q.length >= 2 && !coords) {
      note('Searching…');
      const found = await host.search(q).catch(() => []);
      if (seq !== searchSeq) return;
      note(found.length ? '' : `Nothing called "${q}" in ${host.states.join(', ')}`);
      if (found.length) list.push(heading(`Everywhere in ${host.states.join(', ')}`), ...found.map((f) => row(f.name, `${kindLabel(f.kind)} · ${f.label}`, () => warp(f))));
    } else if (!q) { await renderMenu(list); note(`Type to search every town and landmark in ${host.states.join(', ')}, or enter coordinates.`); }
    if (seq !== searchSeq) return;
    ui.placeList.replaceChildren(...list);
  };
  let searchTimer = 0;
  ui.placeSearch.addEventListener('input', () => { clearTimeout(searchTimer); searchTimer = setTimeout(() => renderPlaces(ui.placeSearch.value), 220); });
  ui.placeSearch.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') { e.preventDefault(); ui.placeList.querySelector('button')?.click(); }
  });
  const openPlaces = () => {
    keys.clear();
    ui.start.classList.remove('open');
    ui.controls.classList.remove('open');
    ui.places.classList.add('open');
    note('');
    browse = null;
    ui.placeSearch.value = '';
    renderPlaces('');
    if (!document.body.classList.contains('touch')) ui.placeSearch.focus();
  };
  const closeDialogs = () => {
    ui.places.classList.remove('open');
    ui.controls.classList.remove('open');
    ui.placeSearch.blur();
  };
  ui.placesButton.onclick = () => { openPlaces(); ui.placesButton.blur(); };
  ui.placesClose.onclick = closeDialogs;
  ui.controlsButton.onclick = () => { closeDialogs(); ui.controls.classList.add('open'); ui.controlsButton.blur(); };
  ui.controlsClose.onclick = closeDialogs;
  for (const d of [ui.places, ui.controls]) d.addEventListener('pointerdown', (e) => { if (e.target === d) closeDialogs(); });
  ui.homeButton.onclick = goHome;
  ui.setHomeButton.onclick = () => {
    const p = here();
    const road = nearestRoad(graph, p.x, p.z, 60)?.edge.name;
    const geo = worldToGeo(manifest, p.x, p.z);
    host.setHome({ name: road ? `Home (${road})` : 'Home', lat: manifest.origin.lat, lon: manifest.origin.lon, x: p.x, z: p.z, at: geo });
    renderPlaces(ui.placeSearch.value).then(() => note(`Home set here${road ? ` on ${road}` : ''} (${geo.lat.toFixed(5)}, ${geo.lon.toFixed(5)}).`));
  };

  // ---- Full screen (not offered where the browser cannot do it, e.g. iPhone Safari) ----
  const root = document.documentElement;
  const canFull = !!(root.requestFullscreen || root.webkitRequestFullscreen);
  ui.fullButton.hidden = !canFull;
  ui.fullButton.onclick = async () => {
    try {
      if (document.fullscreenElement || document.webkitFullscreenElement) await (document.exitFullscreen ?? document.webkitExitFullscreen).call(document);
      else {
        await (root.requestFullscreen ?? root.webkitRequestFullscreen).call(root);
        await screen.orientation?.lock?.('landscape').catch(() => {});
      }
    } catch { /* refused */ }
    ui.fullButton.blur();
  };

  // ---- Touch: joystick, hold buttons and tap buttons ----
  const stick = new TouchStick(ui.stick);
  const markTouch = () => document.body.classList.add('touch');
  if (matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints > 1 && !matchMedia('(pointer: fine)').matches) markTouch();
  addEventListener('touchstart', markTouch, { passive: true, once: true });
  for (const type of ['gesturestart', 'gesturechange']) document.addEventListener(type, (e) => e.preventDefault()); // iOS pinch zoom
  document.addEventListener('dblclick', (e) => e.preventDefault());
  let gestured = false;
  const unlockAudio = () => { gestured = true; if (playing) sound.start(); };
  for (const type of ['pointerup', 'keydown', 'touchend']) addEventListener(type, unlockAudio, { passive: true });
  for (const b of ui.touchButtons) {
    b.addEventListener('pointerdown', () => { try { navigator.vibrate?.(12); } catch {} });
    if (b.dataset.key) {
      const code = b.dataset.key;
      b.addEventListener('pointerdown', (e) => { e.preventDefault(); b.setPointerCapture(e.pointerId); keys.add(code); b.classList.add('on'); });
      for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(type, () => { keys.delete(code); b.classList.remove('on'); });
    } else {
      b.addEventListener('click', () => { if (b.dataset.tap === 'action') enterExit(); else if (b.dataset.tap === 'reset') game.reset(); else if (b.dataset.tap === 'radio') tuneRadio(); });
    }
  }
  const pad = new PadReader();
  let padState = null;

  // Input
  const keys = new Set();
  addEventListener('keydown', (e) => {
    const typing = e.target instanceof HTMLInputElement;
    if (e.code === 'Escape') { closeDialogs(); return; }
    if (typing) return;
    if (dialogOpen()) {
      if (e.code === 'KeyL') closeDialogs();
      return;
    }
    if (!e.repeat) {
      if (e.code === 'KeyL') { e.preventDefault(); openPlaces(); return; }
      if (e.code === 'Slash' || e.key === '?') { ui.controlsButton.onclick(); return; }
      if (e.code === 'KeyP') setPlaying(!playing);
      else if (e.code === 'KeyV' && !playing) ui.streetButton.onclick();
      else if (e.code === 'KeyF' && playing) enterExit();
      else if (e.code === 'KeyR' && playing) game.reset();
      else if (e.code === 'KeyJ' && playing) game.takeJob();
      else if (e.code === 'KeyT') clock.advance(2);
      else if (e.code === 'KeyB') setWeather(weatherIndex + 1);
      else if (e.code === 'KeyN' && playing) tuneRadio();
      else if (e.code === 'KeyM') ui.muteButton.onclick();
    }
    keys.add(e.code);
    if (e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault();
  });
  addEventListener('keyup', (e) => keys.delete(e.code));
  const tidyKeys = () => { if (dialogOpen()) keys.clear(); };
  addEventListener('blur', () => keys.clear());
  document.addEventListener('visibilitychange', () => { if (document.hidden) { sound.update({ active: false }); radio.update(false); } });
  const touches = new Map();
  canvas.addEventListener('pointerdown', (e) => { canvas.setPointerCapture(e.pointerId); touches.set(e.pointerId, [e.clientX, e.clientY]); });
  const lift = (e) => touches.delete(e.pointerId);
  canvas.addEventListener('pointerup', lift);
  canvas.addEventListener('pointercancel', lift);
  canvas.addEventListener('pointermove', (e) => {
    const last = touches.get(e.pointerId);
    if (!last) return;
    const dx = e.clientX - last[0];
    const dy = e.clientY - last[1];
    touches.set(e.pointerId, [e.clientX, e.clientY]);
    if (playing) {
      chase.orbit += dx * 0.005;
      chase.tilt = Math.max(-0.15, Math.min(0.9, chase.tilt + dy * 0.004));
      chase.held = 1.5;
    } else if (touches.size === 1) {
      cam.yaw += dx * 0.004;
      cam.pitch = Math.max(-1.5, Math.min(1.5, cam.pitch + dy * 0.004));
    } else move(dy / 2 * 0.6, -dx / 2 * 0.6, 0); // two fingers: travel
  });
  canvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    if (!playing) move(-e.deltaY * 0.2, 0, 0);
    else { chase.orbit += e.deltaX * 0.004; chase.held = 1.5; } // trackpad sideways swipe
  }, { passive: false });

  function move(forward, right, up) {
    const sin = Math.sin(cam.yaw);
    const cos = Math.cos(cam.yaw);
    const nx = cam.x - sin * forward + cos * right;
    const nz = cam.z - cos * forward - sin * right;
    const b = manifest.bounds;
    const x = Math.max(b.minX - 200, Math.min(b.maxX + 200, nx));
    const z = Math.max(b.minZ - 200, Math.min(b.maxZ + 200, nz));
    if (cam.street) { // slide along walls
      if (!streamer.buildingAt(x, cam.z, cam.y)) cam.x = x;
      if (!streamer.buildingAt(cam.x, z, cam.y)) cam.z = z;
    } else {
      cam.x = x;
      cam.z = z;
      cam.y = Math.max(2, Math.min(1500, cam.y + up));
    }
  }

  function play(dt) {
    const has = (...codes) => codes.some((c) => keys.has(c));
    const key = (a, b) => (has(...a) ? 1 : 0) - (has(...b) ? 1 : 0);
    const clamp1 = (v) => Math.max(-1, Math.min(1, v));
    const s = stick.value;
    const g = padState;
    const input = {
      up: has('KeyW', 'ArrowUp'), down: has('KeyS', 'ArrowDown'), left: has('KeyA', 'ArrowLeft'), right: has('KeyD', 'ArrowRight'),
      brake: has('Space') || !!g?.held(PAD.B), run: has('ShiftLeft', 'ShiftRight') || !!g?.held(PAD.B) || Math.hypot(s.x, s.y) > 0.92,
      throttle: clamp1(key(['KeyW', 'ArrowUp'], ['KeyS', 'ArrowDown']) + (g ? g.rt - g.lt : 0) - (Math.abs(s.y) > 0.12 ? s.y : 0)),
      steer: clamp1(key(['KeyA', 'ArrowLeft'], ['KeyD', 'ArrowRight']) - (g?.lx ?? 0) - s.x),
      forward: clamp1(key(['KeyW', 'ArrowUp'], ['KeyS', 'ArrowDown']) - (g?.ly ?? 0) - s.y),
      strafe: clamp1(key(['KeyD', 'ArrowRight'], ['KeyA', 'ArrowLeft']) + (g?.lx ?? 0) + s.x),
    };
    if (g && (g.rx || g.ry)) { chase.orbit -= g.rx * dt * 2.4; chase.tilt = Math.max(-0.15, Math.min(0.9, chase.tilt + g.ry * dt * 1.2)); chase.held = 1.5; }
    game.update(dt, input, chase.heading + chase.orbit);
    for (const event of game.events.splice(0)) {
      sound.play(event.type);
      if (event.text) tell(event.text, 4);
      if (event.type === 'delivered' || event.type === 'busted' || event.type === 'repair') saveCash();
    }
    const nearestCop = game.police.cars.reduce((d, c) => Math.min(d, Math.hypot(c.x - game.player.x, c.z - game.player.z)), Infinity);
    // Smoke from a damaged engine: grey below 40%, black once wrecked.
    const car = game.car;
    smokeClock += dt * (car.health <= 0 ? 7 : car.health < 40 ? 3 : 0);
    const f0 = forwardOf(car.heading);
    for (; smokeClock >= 1; smokeClock--) {
      smoke.push({ x: car.x + f0[0] * 1.7 + (Math.random() - 0.5) * 0.6, y: car.y + 0.9, z: car.z + f0[1] * 1.7 + (Math.random() - 0.5) * 0.6, age: 0, dark: car.health <= 0 });
    }
    for (const s of smoke) { s.age += dt; s.y += dt * 1.2; s.x += dt * 0.8; }
    while (smoke.length && smoke[0].age > (smoke[0].dark ? 2.2 : 1.4)) smoke.shift();
    if (smoke.length > 150) smoke.splice(0, smoke.length - 150);
    sound.update({ active: true, alive: car.health > 0, driving: game.driving, speed: game.car.speed, throttle: input.up, siren: Number.isFinite(nearestCop) ? nearestCop : null, horn: (has('KeyH') || !!g?.held(PAD.X)) && game.driving });
    radio.update(game.driving && !sound.muted);
    const p = game.player;
    chase.held -= dt;
    if (game.driving) {
      chase.heading += angleDiff(p.heading, chase.heading) * Math.min(1, dt * 5);
      if (chase.held <= 0 && Math.abs(p.speed) > 2) chase.orbit *= Math.max(0, 1 - dt * 2);
    }
    const yaw = chase.heading + chase.orbit;
    const f = forwardOf(yaw);
    const back = game.driving ? 9 + Math.abs(p.speed) * 0.08 : 4.5;
    const lift = (game.driving ? 3.6 : 2.4) + chase.tilt * back;
    const target = p.y + (game.driving ? 1.4 : 1.5);
    // Pull the camera in rather than let it sit inside a building.
    let d = back;
    while (d > 1.5 && colliders.buildingAt(p.x - f[0] * d, p.z - f[1] * d, p.y + lift - 1.5)) d -= 0.5;
    Object.assign(cam, { x: p.x - f[0] * d, y: p.y + lift, z: p.z - f[1] * d, yaw, pitch: Math.atan2(target - p.y - lift, d) });
  }

  function drawActors() {
    const draw = (mesh, matrix) => {
      gl.uniformMatrix4fv(uniform.model, false, matrix);
      gl.bindVertexArray(mesh.vao);
      gl.drawElements(gl.TRIANGLES, mesh.count, gl.UNSIGNED_INT, 0);
    };
    gl.disable(gl.POLYGON_OFFSET_FILL);
    gl.disable(gl.CULL_FACE);
    gl.uniform1i(uniform.windows, 0);
    const health = game.car.health / 100;
    const shade = 0.5 + 0.5 * health;
    gl.uniform3f(uniform.tint, shade, shade, shade);
    draw(cars[game.car.model ?? 0][game.car.colour], modelMatrix(game.car.x, game.car.y, game.car.z, game.car.heading));
    gl.uniform3f(uniform.tint, 1, 1, 1);
    for (const c of game.traffic.cars) draw(cars[c.model ?? 0][c.colour], modelMatrix(c.x, c.y, c.z, c.heading));
    for (const s of smoke) draw(puffs[s.dark ? 1 : 0], modelMatrix(s.x, s.y, s.z, s.age, 0, 0.25 + s.age * (s.dark ? 0.42 : 0.4)));
    for (const g of game.world.colliders.garages()) {
      if (Math.hypot(g.x - game.player.x, g.z - game.player.z) < 400) draw(garageMarker, modelMatrix(g.x, 0, g.z, 0));
    }
    const person = (mesh, p) => {
      draw(mesh, modelMatrix(p.x, p.y, p.z, p.heading));
      const f = forwardOf(p.heading);
      for (const side of [-1, 1]) {
        const swing = p.speed ? Math.sin(p.stride * 3.2) * 0.6 * side : 0;
        draw(leg, modelMatrix(p.x - f[1] * 0.14 * side, p.y + 0.84, p.z + f[0] * 0.14 * side, p.heading, swing));
      }
    };
    if (!game.driving) person(body, game.walker);
    for (const p of game.people.list) {
      if (p.down > 0) draw(fallen[p.shirt], modelMatrix(p.x, p.y + 0.15, p.z, p.heading));
      else person(people[p.shirt], p);
    }
    const flash = Math.floor(performance.now() / 220) % 2;
    for (const c of game.police.cars) {
      const matrix = modelMatrix(c.x, c.y, c.z, c.heading);
      draw(cop, matrix);
      draw(sirens[flash], matrix);
    }
    const job = game.jobs.current;
    if (job) draw(marker, modelMatrix(job.spot.x, job.spot.y, job.spot.z, 0));
  }

  function viewProjection(aspect) {
    const f = 1 / Math.tan(0.55);
    const near = playing ? 0.5 : cam.street ? 0.3 : 2;
    const far = 4000;
    const cy = Math.cos(cam.yaw); const sy = Math.sin(cam.yaw);
    const cp = Math.cos(cam.pitch); const sp = Math.sin(cam.pitch);
    const right = [cy, 0, -sy];
    const forward = [-sy * cp, sp, -cy * cp];
    const up = [sy * sp, cp, cy * sp];
    const eye = [cam.x, cam.y, cam.z];
    const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    const view = [
      right[0], up[0], -forward[0], 0,
      right[1], up[1], -forward[1], 0,
      right[2], up[2], -forward[2], 0,
      -dot(right, eye), -dot(up, eye), dot(forward, eye), 1,
    ];
    const proj = [f / aspect, 0, 0, 0, 0, f, 0, 0, 0, 0, (far + near) / (near - far), -1, 0, 0, (2 * far * near) / (near - far), 0];
    const out = new Float32Array(16);
    for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) out[c * 4 + r] += proj[k * 4 + r] * view[c * 4 + k];
    return out;
  }

  // Minimap
  const map = ui.minimap.getContext('2d');
  const drawMap = () => {
    const s = ui.minimap.width;
    const scale = s / (playing ? 400 : 600);
    map.fillStyle = '#1d242c';
    map.fillRect(0, 0, s, s);
    map.save();
    map.translate(s / 2, s / 2);
    map.rotate(cam.yaw);
    map.scale(scale, scale);
    const centre = playing ? game.player : cam;
    map.translate(-centre.x, -centre.z);
    map.lineCap = 'round';
    for (const e of graph.edges) {
      if (e.points.every((p) => Math.abs(p[0] - centre.x) > 450 || Math.abs(p[2] - centre.z) > 450)) continue;
      map.strokeStyle = /^(motorway|trunk|primary|secondary)/.test(e.class) ? '#e9a15a' : '#aab4bf';
      map.lineWidth = Math.max(e.width, 5);
      map.beginPath();
      e.points.forEach((p, i) => (i ? map.lineTo(p[0], p[2]) : map.moveTo(p[0], p[2])));
      map.stroke();
    }
    if (playing) {
      const dot = (c, colour) => { map.fillStyle = colour; map.fillRect(c.x - 5, c.z - 5, 10, 10); };
      for (const c of game.traffic.cars) dot(c, '#6fc3ff');
      if (!game.driving) dot(game.car, '#ff5a4d');
      for (const g of game.world.colliders.garages()) { map.fillStyle = '#3cdc78'; map.beginPath(); map.arc(g.x, g.z, 9, 0, Math.PI * 2); map.fill(); }
      for (const c of game.police.cars) dot(c, Math.floor(performance.now() / 220) % 2 ? '#ff3030' : '#3060ff');
      const job = game.jobs.current;
      if (job) {
        map.strokeStyle = '#ffd21e';
        map.lineWidth = 6;
        map.beginPath();
        map.moveTo(game.player.x, game.player.z);
        for (const p of job.route) map.lineTo(p[0], p[2]);
        map.lineTo(job.spot.x, job.spot.z);
        map.stroke();
      }
    }
    map.restore();
    const job = playing && game.jobs.current;
    if (job) { // destination pip, held at the rim when off the map
      const dx = job.spot.x - game.player.x;
      const dz = job.spot.z - game.player.z;
      let px = (dx * Math.cos(cam.yaw) - dz * Math.sin(cam.yaw)) * scale;
      let py = (dx * Math.sin(cam.yaw) + dz * Math.cos(cam.yaw)) * scale;
      const k = Math.min(1, (s / 2 - 8) / Math.max(Math.abs(px), Math.abs(py), 1e-6));
      map.fillStyle = '#ffd21e';
      map.beginPath();
      map.arc(s / 2 + px * k, s / 2 + py * k, 7, 0, Math.PI * 2);
      map.fill();
    }
    map.fillStyle = '#fff';
    map.beginPath();
    map.moveTo(s / 2, s / 2 - 9);
    map.lineTo(s / 2 + 6, s / 2 + 7);
    map.lineTo(s / 2 - 6, s / 2 + 7);
    map.fill();
  };

  ui.title.textContent = manifest.name;
  document.title = `${manifest.name} · OSM City`;
  ui.attribution.textContent = `Map data ${manifest.attribution}`;

  let last = performance.now();
  let hud = 0;
  // ---- Time of day ----
  const clock = new GameClock();
  ui.timeButton.onclick = () => { clock.advance(2); ui.timeButton.blur(); };
  // Weather: clear -> fog -> rain (W key / button). Rain is a 2D streak overlay plus dimmer, greyer, shorter-range light.
  const WEATHER = [{ name: 'Clear', fog: 1, grey: 0, rain: false }, { name: 'Fog', fog: 0.3, grey: 0.7, rain: false }, { name: 'Rain', fog: 0.55, grey: 0.5, rain: true }];
  let weatherIndex = 0;
  const rainCanvas = document.createElement('canvas');
  rainCanvas.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:2;display:none';
  document.body.appendChild(rainCanvas);
  const drops = Array.from({ length: 220 }, () => ({ x: Math.random(), y: Math.random(), s: 0.6 + Math.random() * 0.8 }));
  function drawRain() {
    const w = rainCanvas.width = innerWidth, h = rainCanvas.height = innerHeight, g = rainCanvas.getContext('2d');
    g.strokeStyle = 'rgba(190,205,225,0.45)'; g.lineWidth = 1.2; g.beginPath();
    for (const d of drops) {
      d.y += 0.03 * d.s; d.x -= 0.004 * d.s;
      if (d.y > 1) { d.y = -0.05; d.x = Math.random() * 1.1; }
      g.moveTo(d.x * w, d.y * h); g.lineTo(d.x * w - 5, d.y * h + 22 * d.s);
    }
    g.stroke();
  }
  function setWeather(i) {
    weatherIndex = i % WEATHER.length;
    rainCanvas.style.display = WEATHER[weatherIndex].rain ? 'block' : 'none';
    try { localStorage.setItem('osm-city-weather', String(weatherIndex)); } catch {}
    if (ui.weatherButton) ui.weatherButton.textContent = `Weather: ${WEATHER[weatherIndex].name} (B)`;
  }
  try { setWeather(Number(localStorage.getItem('osm-city-weather')) || 0); } catch { setWeather(0); }
  if (ui.weatherButton) ui.weatherButton.onclick = () => { setWeather(weatherIndex + 1); ui.weatherButton.blur(); };
  const rainTimer = setInterval(() => { if (WEATHER[weatherIndex].rain) drawRain(); }, 33);

  const lampData = new Float32Array(72);
  let lampCount = 0;
  let lampsAt = 0;
  const nearLamps = () => { // the 24 mapped street lamps nearest the camera
    const list = [];
    for (const tile of streamer.loaded.values()) for (const pr of tile.props ?? []) if (pr.kind === 'street_lamp') list.push(pr);
    list.sort((a, b) => Math.hypot(a.x - cam.x, a.z - cam.z) - Math.hypot(b.x - cam.x, b.z - cam.z));
    lampCount = Math.min(24, list.length);
    for (let i = 0; i < lampCount; i++) lampData.set([list[i].x, 5.4, list[i].z], i * 3);
  };
  let frameErrors = 0;
  let startPad = () => {};
  const frame = (now) => {
    requestAnimationFrame(frame); // schedule first, so one failing feature cannot stop drawing
    try { step(now); } catch (err) {
      if (frameErrors++ < 3) { console.error(err); ui.hint.textContent = `Something went wrong: ${err.message}`; }
    }
  };
  const step = (now) => {
    const dt = Math.min((now - last) / 1000, 0.1);
    last = now;
    const fast = keys.has('ShiftLeft') || keys.has('ShiftRight') ? 3 : 1;
    const speed = (cam.street ? 7 : 25 + cam.y * 0.6) * fast * dt;
    const axis = (a, b) => (a.some((k) => keys.has(k)) ? 1 : 0) - (b.some((k) => keys.has(k)) ? 1 : 0);
    tidyKeys();
    padState = pad.read();
    const g = padState;
    if (g && ui.start.classList.contains('open')) { startPad(); }
    else if (g) {
      if (g.pressed(PAD.START)) setPlaying(!playing);
      if (g.pressed(PAD.BACK)) (isOpen(ui.places) ? closeDialogs() : openPlaces());
      if (dialogOpen()) { // move through the list with the d-pad or stick
        const items = [...document.querySelectorAll('.dialog.open button')];
        const i = items.indexOf(document.activeElement);
        if (g.pressed(PAD.DOWN)) items[Math.min(items.length - 1, i + 1)]?.focus();
        if (g.pressed(PAD.UP)) items[Math.max(0, i - 1)]?.focus();
        if (g.pressed(PAD.A)) document.activeElement?.click?.();
        if (g.pressed(PAD.B)) closeDialogs();
      } else if (playing) {
        if (g.pressed(PAD.A)) enterExit();
        if (g.pressed(PAD.Y)) game.takeJob();
        if (g.pressed(PAD.R3)) game.reset();
        if (g.pressed(PAD.LB)) clock.advance(2);
        if (g.pressed(PAD.RB)) tuneRadio();
      }
    }
    const s = stick.value;
    const fwd = axis(['KeyW', 'ArrowUp'], ['KeyS', 'ArrowDown']) - (g?.ly ?? 0) - s.y;
    const side = axis(['KeyD'], ['KeyA']) + (g?.lx ?? 0) + s.x;
    const up = axis(['KeyE', 'Space'], ['KeyQ', 'KeyC']) + (g ? g.rt - g.lt : 0);
    if (!playing && g) { cam.yaw -= g.rx * dt * 2; cam.pitch = Math.max(-1.5, Math.min(1.5, cam.pitch - g.ry * dt * 1.5)); }
    if (playing && dialogOpen()) { /* paused while choosing a place */ }
    else if (playing) play(dt);
    else {
      cam.yaw += axis(['ArrowLeft'], ['ArrowRight']) * dt * 1.8;
      if (fwd || side || up) move(fwd * speed, side * speed, up * speed);
    }

    const ratio = Math.min(devicePixelRatio, 2);
    const w = Math.round(canvas.clientWidth * ratio);
    const h = Math.round(canvas.clientHeight * ratio);
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }

    streamer.radius = playing || cam.street ? 950 : Math.min(1800, 500 + cam.y * 3);
    streamer.update(playing ? game.player.x : cam.x, playing ? game.player.z : cam.z);

    gl.viewport(0, 0, w, h);
    const dl = daylight(clock.time);
    gl.clearColor(dl.horizon[0], dl.horizon[1], dl.horizon[2], 1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    { // sky
      const cy = Math.cos(cam.yaw); const sy = Math.sin(cam.yaw);
      const cp = Math.cos(cam.pitch); const sp = Math.sin(cam.pitch);
      const t = Math.tan(0.55);
      gl.useProgram(sky);
      gl.uniform3f(skyUniform.right, cy, 0, -sy);
      gl.uniform3f(skyUniform.up, sy * sp, cp, cy * sp);
      gl.uniform3f(skyUniform.forward, -sy * cp, sp, -cy * cp);
      gl.uniform2f(skyUniform.span, t * (w / h), t);
      gl.uniform3fv(skyUniform.sunDir, dl.sunDir);
      gl.uniform3fv(skyUniform.top, dl.skyTop);
      gl.uniform3fv(skyUniform.horizon, dl.horizon);
      gl.uniform1f(skyUniform.night, dl.night);
      gl.uniform1f(skyUniform.dusk, dl.dusk);
      gl.disable(gl.DEPTH_TEST);
      gl.bindVertexArray(skyVao);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.useProgram(program);
      gl.uniform1f(uniform.time, now / 1000);
      gl.uniform3fv(uniform.lightDir, dl.lightDir);
      gl.uniform3fv(uniform.sunLight, dl.sunLight);
      gl.uniform3fv(uniform.ambient, dl.ambient);
      const wx = WEATHER[weatherIndex];
      const grey = (dl.horizon[0] + dl.horizon[1] + dl.horizon[2]) / 3;
      gl.uniform3fv(uniform.fogCol, dl.horizon.map((v) => (v + (grey * 0.9 - v) * wx.grey) ** 2.2));
      gl.uniform1f(uniform.night, dl.night);
      if (now - lampsAt > 500) { lampsAt = now; nearLamps(); }
      gl.uniform3fv(uniform.lamps, lampData);
      gl.uniform1i(uniform.lampCount, lampCount);
      const car = game.car;
      const lightsOn = playing && game.driving && car.health > 0;
      const fwd = forwardOf(car.heading);
      gl.uniform3f(uniform.headPos, lightsOn ? car.x + fwd[0] * 2.2 : 0, lightsOn ? car.y + 0.7 : -9999, lightsOn ? car.z + fwd[1] * 2.2 : 0);
      gl.uniform2f(uniform.headDir, fwd[0], fwd[1]);
    }
    gl.enable(gl.DEPTH_TEST);
    gl.enable(gl.CULL_FACE);
    gl.uniformMatrix4fv(uniform.vp, false, viewProjection(w / h));
    gl.uniform3f(uniform.eye, cam.x, cam.y, cam.z);
    gl.uniform1f(uniform.fogFar, streamer.radius * 1.5 * WEATHER[weatherIndex].fog);
    let triangles = 0;
    gl.disable(gl.POLYGON_OFFSET_FILL);
    gl.uniform1i(uniform.windows, 0);
    gl.uniformMatrix4fv(uniform.model, false, modelMatrix(cam.x, -0.6, cam.z, 0));
    gl.bindVertexArray(skirt.vao);
    gl.drawElements(gl.TRIANGLES, skirt.count, gl.UNSIGNED_INT, 0);
    gl.uniformMatrix4fv(uniform.model, false, modelMatrix(0, 0, 0, 0));
    for (const name of ORDER) {
      const level = FLAT.indexOf(name);
      if (level > 0) { gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(-level * 0.5, -level * 2); }
      else gl.disable(gl.POLYGON_OFFSET_FILL);
      gl.uniform1i(uniform.windows, name === 'walls' ? 1 : name === 'water' ? 2 : 0);
      for (const layers of gpu.values()) {
        for (const l of layers) {
          if (l.name !== name) continue;
          gl.bindVertexArray(l.vao);
          gl.drawElements(gl.TRIANGLES, l.count, gl.UNSIGNED_INT, 0);
          triangles += l.count / 3;
        }
      }
    }

    if (playing) drawActors();

    if (now - hud > 150) {
      hud = now;
      const at = playing ? game.player : cam;
      const road = nearestRoad(graph, at.x, at.z, 30);
      const geo = worldToGeo(manifest, at.x, at.z);
      ui.speed.textContent = playing && game.driving ? `${Math.round(Math.abs(game.car.speed) * 2.237)} mph` : '';
      const hp = game.car.health;
      ui.health.style.display = playing && game.driving ? 'block' : 'none';
      ui.health.firstElementChild.style.width = `${hp}%`;
      ui.health.firstElementChild.style.background = hp > 60 ? '#5fd35f' : hp > 30 ? '#f0b429' : '#e5483b';
      const garage = playing && game.driving && hp < 100 && hp > 0 ? game.nearestGarage() : null;
      if (garage && garage.distance < 18 && now > notice.until) tell(game.repairing > 0 ? 'Repairing…' : 'Stop here to repair', 0.3);
      ui.playButton.textContent = playing ? 'Stop playing (P)' : 'Play (P)';
      ui.actionButton.textContent = game.driving ? 'Get out (F)' : 'Get in (F)';
      document.body.classList.toggle('driving', game.driving);
      ui.help.textContent = !playing ? 'Drag to look · WASD move · Q/E down/up · Shift faster'
        : game.driving ? 'W/S gas, brake · A/D steer · Space handbrake · N radio · ? all controls' : 'WASD walk · Shift run · drag to look · ? all controls';
      if (now > notice.until) ui.hint.textContent = game.arrest > 0.3 ? 'Move or be arrested!' : '';
      ui.cash.textContent = playing ? `$${game.cash}` : '';
      ui.clock.textContent = clock.label();
      ui.stars.textContent = playing && game.police.stars ? '★'.repeat(game.police.stars) + '☆'.repeat(3 - game.police.stars) : '';
      ui.job.textContent = playing ? game.jobs.describe() : '';
      ui.jobButton.textContent = game.jobs.current ? 'Cancel job (J)' : 'Get job (J)';
      ui.street.textContent = road?.edge.name ?? '';
      ui.status.textContent = `${geo.lat.toFixed(5)}, ${geo.lon.toFixed(5)} · ${gpu.size}/${manifest.tiles.length} tiles · ${(triangles / 1000).toFixed(0)}k triangles`;
      ui.streetButton.textContent = cam.street ? 'Fly (V)' : 'Street view (V)';
      drawMap();
    }
  };
  requestAnimationFrame(frame);
  // ---- Start screen: Play now pulls out of the home driveway ----
  const homeLabel = () => {
    const h = host.home();
    if (h.x != null) return h.name;
    return (inHomeWorld() && manifest.start?.label) || h.label || h.name || 'home';
  };
  const closeStart = () => ui.start.classList.remove('open');
  const playNow = () => {
    closeStart();
    if (inHomeWorld()) { startAtHome(); setPlaying(true); Object.assign(chase, { orbit: 0, tilt: 0, heading: game.player.heading }); return; }
    goHome();
  };
  ui.startWhere.textContent = homeLabel();
  ui.playNow.onclick = playNow;
  ui.startElsewhere.onclick = () => { closeStart(); openPlaces(); };
  ui.startExplore.onclick = closeStart;
  if (host.arrival?.play) setPlaying(true);
  else {
    ui.start.classList.add('open');
    let embedded = true;
    try { embedded = window.self !== window.top; } catch { /* cross-origin parent */ }
    if (!embedded) ui.playNow.focus(); // previews that embed the page refuse focus
  }
  addEventListener('keydown', (e) => {
    if (!ui.start.classList.contains('open')) return;
    if (e.code === 'Enter' || e.code === 'Space' || e.code === 'KeyP') { e.preventDefault(); e.stopImmediatePropagation(); playNow(); }
    else if (e.code === 'KeyL') { e.preventDefault(); e.stopImmediatePropagation(); closeStart(); openPlaces(); }
  }, true);
  startPad = () => { if (padState && (padState.pressed(PAD.A) || padState.pressed(PAD.START))) playNow(); };
  return { camera: cam, streamer, manifest, graph, goStreet, overview, game, setPlaying, host, openPlaces, warp };
}
