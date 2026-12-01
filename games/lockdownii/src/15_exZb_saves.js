/* ==========================================================================
   SAVE GAMES (v2.3)
   - Saved games: six manual slots plus two rolling autosaves (every dawn). Save from the pause menu, load from the
     title menu or the pause menu. A slot holds the whole shelter and every survivor as they were at the last safe
     moment (a night out cannot be frozen mid-way, so saving during one keeps the state from the night's start).
   - Save all / Import all (profile file) is now format 2: it carries settings, unlocks, saved runs, the slots and the
     A Year Inside save, with a checksum so a damaged or edited file is caught instead of half-loaded.
   - Everything is plain text (JSON, or a compact "save code"), so it moves between browsers and devices by file or clipboard.
   - Importing keeps a backup of what it replaced (Settings > Save data > Restore the last backup).
   ========================================================================== */
const SLOT_COUNT = 6, BACKUP_KEY = 'ashen-windows-backup';
const sumOf = s => { let h = 2166136261 >>> 0; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return h.toString(16); };
const b64 = {
  enc: s => { const u = new TextEncoder().encode(s); let bin = ''; for (let i = 0; i < u.length; i++) bin += String.fromCharCode(u[i]); return btoa(bin); },
  dec: t => { const bin = atob(t.replace(/\s+/g, '').replace(/-/g, '+').replace(/_/g, '/')); const u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return new TextDecoder().decode(u); }
};

const Slots = {
  all() { const d = Save.data; if (!d.slots || typeof d.slots !== 'object') d.slots = {}; return d.slots; },
  names: ['1', '2', '3', '4', '5', '6'],
  describe(r) {
    if (!r) return '';
    const m = MODE_BY_ID[r.mode] ? MODE_BY_ID[r.mode].n : 'Run', who = (r.who || []).slice(0, 4).join(', ');
    return m + ', day ' + r.day + (who ? ' · ' + who : '');
  },
  when(r) { try { const d = new Date(r.saved); return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) + ' ' + d.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' }); } catch (e) { return ''; } },
  record(run, label) {
    return { saved: new Date().toISOString(), version: VERSION, label: label || '', mode: run.mode, day: run.day,
      who: (run.surv || []).filter(s => !s.gone).map(s => (SURVIVORS[s.id] || {}).short || s.id), run: Run.serialize(run) };
  },
  /* the run to save: the live one at a safe moment, otherwise the last autosave */
  current() {
    const run = Game.run, nm = Game.scene && Game.scene.constructor && Game.scene.constructor.name;
    const night = /Sortie|NightHome|Pod|Walk/.test(nm || '');
    if (run && !run.ended && SAVEABLE[run.mode] && !run.free && !night) return { rec: this.record(run), exact: true };
    const s = Save.data.story; if (s && s.surv && !s.ended) return { rec: this.record(Run.restore(s)), exact: false };
    return null;
  },
  save(slot) {
    const c = this.current(); if (!c) { Snd.sfx('deny'); Game.note('There is nothing to save here. Saving works in the story, endless, custom and quick modes.', 5); return false; }
    this.all()[slot] = c.rec; Save.write(); Snd.sfx('chime');
    Game.note('Saved to slot ' + slot + ': ' + this.describe(c.rec) + (c.exact ? '.' : '. (A night out cannot be frozen, so this is the state from the start of the night.)'), 6); return true;
  },
  load(slot) {
    const r = this.all()[slot]; if (!r || !r.run || !r.run.surv) { Snd.sfx('deny'); Game.note('That slot is empty or damaged.', 4); return false; }
    let run; try { run = Run.restore(r.run); } catch (e) { Snd.sfx('deny'); Game.note('That save could not be read: ' + e.message, 5); return false; }
    Game.ov.length = 0; Snd.sfx('unlock'); Game.players.length = 1; Game.padOwner = {}; Flow.last = { mode: run.mode, o: {} }; Game.run = run;
    Save.data.story = Run.serialize(run); Save.write(); Flow.day(); return true;
  },
  remove(slot) { delete this.all()[slot]; Save.write(); },
  /* rolling autosaves: the latest dawn, and the one before it */
  auto() {
    const s = Save.data.story, A = this.all(); if (!s || !s.surv || s.ended) return;
    const a = A.auto; if (a && a.mode === s.mode && a.day === s.day) { a.run = s; a.saved = new Date().toISOString(); return; }
    if (a) A.auto2 = a;
    A.auto = { saved: new Date().toISOString(), version: VERSION, label: 'Autosave', mode: s.mode, day: s.day, who: (s.surv || []).filter(z => !z.gone).map(z => (SURVIVORS[z.id] || {}).short || z.id), run: s };
  }
};
(function () { const w = Save.write; Save.write = function () { try { Slots.auto(); } catch (e) { /* never block a save */ } return w.apply(this, arguments); }; })();

/* ---------- the file and clipboard format ---------- */
Object.assign(SaveIO, {
  pack(kind, extra) {
    let year = null; try { year = localStorage.getItem(YEAR_KEY); } catch (e) { /* none */ }
    const payload = JSON.stringify(kind === 'slot' ? { kind: 'slot', slot: extra } : { kind: 'profile', data: Save.data, year });
    return JSON.stringify({ game: 'ashen-windows', format: 2, version: VERSION, saved: new Date().toISOString(), sum: sumOf(payload), payload });
  },
  download(text, name) {
    let ok = false;
    try { const blob = new Blob([text], { type: 'application/json' }), url = URL.createObjectURL(blob), a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 4000); ok = true; } catch (e) { ok = false; }
    try { if (navigator.clipboard) navigator.clipboard.writeText(text).catch(() => {}); } catch (e) { /* ignore */ }
    return ok;
  },
  exportAll() {
    Save.write(); const name = 'ashen-windows-save-' + new Date().toISOString().slice(0, 10) + '.json', ok = this.download(this.pack('profile'), name);
    Snd.sfx('chime'); Game.note(ok ? 'Saved everything to ' + name + ' (also copied to the clipboard).' : 'Your browser blocked the download. The save was copied to the clipboard instead.', 6);
  },
  exportSlot(slot) {
    const r = Slots.all()[slot]; if (!r) { Snd.sfx('deny'); return; }
    const name = 'ashen-windows-slot-' + slot + '-day' + r.day + '.json', ok = this.download(this.pack('slot', r), name);
    Snd.sfx('chime'); Game.note(ok ? 'Slot ' + slot + ' saved to ' + name + '.' : 'Download blocked. The slot was copied to the clipboard.', 5);
  },
  /* parse any supported text: format 2, an old format 1 file, a bare save object, or a pasted save code */
  parse(text) {
    text = String(text || '').trim(); if (!text) throw new Error('Nothing to import.');
    if (text[0] !== '{') { try { text = b64.dec(text.replace(/^LD2:/, '')); } catch (e) { throw new Error('That is not a LockDown save.'); } }
    let o; try { o = JSON.parse(text); } catch (e) { throw new Error('That file is not a LockDown save, or it was cut short.'); }
    if (o && o.game === 'ashen-windows' && o.format === 2) {
      if (typeof o.payload !== 'string' || sumOf(o.payload) !== o.sum) throw new Error('This save looks damaged or was edited (checksum mismatch). Nothing was changed.');
      let p; try { p = JSON.parse(o.payload); } catch (e) { throw new Error('This save is damaged. Nothing was changed.'); } return p;
    }
    const d = o && o.game === 'ashen-windows' ? o.data : o;
    if (!d || d.v !== 1 || typeof d.settings !== 'object') throw new Error('That file is not a LockDown save.');
    return { kind: 'profile', data: d, year: null };
  },
  sane(d) {
    if (!Array.isArray(d.group)) d.group = DEFAULT_GROUP.slice(); d.group = d.group.filter(id => SURVIVORS[id] && (id !== 'lamp' || (d.unlocks && d.unlocks.lamp))).slice(0, 5); if (!d.group.length) d.group = DEFAULT_GROUP.slice();
    if (d.story && !(d.story.surv && Array.isArray(d.story.surv))) d.story = null;
    if (d.slots) for (const k of Object.keys(d.slots)) { const r = d.slots[k]; if (!r || !r.run || !Array.isArray(r.run.surv)) delete d.slots[k]; }
    return d;
  },
  apply(text) {
    let p; try { p = this.parse(text); } catch (e) { return e.message; }
    if (p.kind === 'slot') {
      const r = p.slot; if (!r || !r.run || !Array.isArray(r.run.surv)) return 'That slot file is damaged.';
      const A = Slots.all(); let k = Slots.names.find(n => !A[n]) || '6'; A[k] = r; Save.write(); this.lastSlot = k; return null;
    }
    const d = this.sane(p.data);
    try { localStorage.setItem(BACKUP_KEY, JSON.stringify(Save.data)); } catch (e) { /* no room for a backup: carry on */ }
    Save.data = deepMerge(Save.defaults(), d); if (!Save.data.slots) Save.data.slots = {};
    try { if (p.year) localStorage.setItem(YEAR_KEY, p.year); } catch (e) { /* ignore */ }
    Save.write(); Snd.applyVol(); return null;
  },
  restoreBackup() {
    let t = null; try { t = localStorage.getItem(BACKUP_KEY); } catch (e) { /* ignore */ }
    if (!t) { Snd.sfx('deny'); Game.note('There is no backup to restore.', 4); return; }
    try { Save.data = deepMerge(Save.defaults(), this.sane(JSON.parse(t))); Save.write(); Snd.sfx('unlock'); Game.ov.length = 0; Game.go('Title', {}, 'flicker'); setTimeout(() => Game.note('Restored the save from before the last import.', 5), 700); } catch (e) { Snd.sfx('deny'); Game.note('The backup could not be read.', 4); }
  },
  finish(text) {
    const err = this.apply(text);
    if (err) { Snd.sfx('deny'); Game.note(err, 6); return; }
    Snd.sfx('unlock');
    if (this.lastSlot) { const k = this.lastSlot; this.lastSlot = null; Game.note('Imported into slot ' + k + '. Open Saved games to load it.', 6); return; }
    Game.ov.length = 0; Game.go('Title', {}, 'flicker'); setTimeout(() => Game.note('Imported. Your settings, unlocks, saved games and progress are back. (A backup of what it replaced is kept.)', 7), 700);
  },
  fromPrompt() { let t = null; try { t = window.prompt('Paste a save (the file contents or a save code):'); } catch (e) { /* blocked */ } if (t) this.finish(t); },
  async code() {
    const text = this.pack('profile'); let out = 'LD2:' + b64.enc(text);
    try { if (typeof CompressionStream !== 'undefined') { const cs = new Blob([text]).stream().pipeThrough(new CompressionStream('gzip')), buf = new Uint8Array(await new Response(cs).arrayBuffer()); let bin = ''; for (let i = 0; i < buf.length; i++) bin += String.fromCharCode(buf[i]); out = 'LD3:' + btoa(bin); } } catch (e) { /* plain code */ }
    try { await navigator.clipboard.writeText(out); Game.note('Save code copied (' + out.length + ' characters). Paste it into Import on another device.', 6); } catch (e) { window.prompt('Copy this save code:', out); }
  }
});
{ // LD3 (compressed) codes
  const parse = SaveIO.parse;
  SaveIO.parse = function (text) { text = String(text || '').trim(); if (/^LD3:/.test(text)) throw new Error('compressed'); return parse.call(this, text); };
  const apply = SaveIO.apply;
  SaveIO.apply = function (text) { return apply.call(this, text); };
  const finish = SaveIO.finish;
  SaveIO.finish = async function (text) {
    text = String(text || '').trim();
    if (/^LD3:/.test(text)) { try { const bin = atob(text.slice(4).replace(/\s+/g, '')), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); const ds = new Blob([u]).stream().pipeThrough(new DecompressionStream('gzip')); text = await new Response(ds).text(); } catch (e) { Snd.sfx('deny'); Game.note('That save code is damaged or this browser cannot unpack it.', 6); return; } }
    return finish.call(this, text);
  };
}

/* ---------- the screens ---------- */
function slotMenu(slot) {
  const A = Slots.all(), r = A[slot], isAuto = slot === 'auto' || slot === 'auto2', title = (slot === 'auto' ? 'Autosave (latest dawn)' : slot === 'auto2' ? 'Autosave (the dawn before)' : 'Slot ' + slot);
  const items = [];
  if (r) items.push({ label: 'Load this game', sub: Slots.describe(r) + '  ·  ' + Slots.when(r), act: () => Slots.load(slot) });
  if (!isAuto) items.push({ label: r ? 'Save over it' : 'Save here', sub: 'Saves the game you are in now.', act: () => { if (Slots.save(slot)) { Game.pop(); Game.pop(); Game.push(savesOverlay()); } } });
  if (r) items.push({ label: 'Save to a file', sub: 'Download this slot to carry to another browser or device.', act: () => SaveIO.exportSlot(slot) });
  if (r) items.push({ label: 'Delete', sub: 'Press twice.', act: it => { if (it.armed) { Slots.remove(slot); Game.pop(); Game.pop(); Game.push(savesOverlay()); } else { it.armed = true; it.label = 'Press again to delete'; } } });
  items.push({ label: 'Back', act: () => Game.pop() });
  return menuOverlay({ title, key: 'slot' + slot, w: 460, y: 120, maxRows: 7, items, onBack: () => Game.pop() });
}
function savesOverlay() {
  const A = Slots.all(), rows = [];
  for (const n of Slots.names) { const r = A[n]; rows.push({ label: 'Slot ' + n + (r ? '' : '  (empty)'), right: r ? Slots.when(r) : '', sub: r ? Slots.describe(r) : 'Save the game you are in now.', act: () => Game.push(slotMenu(n)) }); }
  for (const n of ['auto', 'auto2']) { const r = A[n]; if (r) rows.push({ label: n === 'auto' ? 'Autosave' : 'Autosave (before)', right: Slots.when(r), sub: Slots.describe(r), act: () => Game.push(slotMenu(n)) }); }
  rows.push({ type: 'head', label: 'MOVE YOUR GAME' });
  rows.push({ label: 'Save everything to a file', sub: 'One file: settings, unlocks, every slot, your Year Inside. Also copied to the clipboard.', act: () => SaveIO.exportAll() });
  rows.push({ label: 'Copy a save code', sub: 'A short piece of text to paste on another device.', act: () => SaveIO.code() });
  rows.push({ label: 'Import from a file', sub: 'A full save file, or a single slot file.', act: () => SaveIO.importAll() });
  rows.push({ label: 'Import from the clipboard or a pasted code', sub: 'Works with the file contents or a save code.', act: () => SaveIO.fromClipboard() });
  rows.push({ label: 'Restore the save from before the last import', sub: 'Undo an import.', act: () => SaveIO.restoreBackup() });
  rows.push({ label: 'Back', act: () => Game.pop() });
  return menuOverlay({ title: 'Saved games', key: 'saves', w: 560, y: 56, maxRows: 11, items: rows, onBack: () => Game.pop() });
}
(function () {
  // title menu, pause menu, settings
  const T = TitleScene.prototype.enter;
  TitleScene.prototype.enter = function () {
    T.apply(this, arguments);
    const it = this.menu && this.menu.items; if (!it) return;
    const i = it.findIndex(z => z.label === 'Continue');
    it.splice(i >= 0 ? i + 1 : 1, 0, { label: 'Saved games', sub: () => { const A = Slots.all(), n = Object.keys(A).length; return n ? n + ' saved. Load, save, export or import.' : 'Save slots, and moving your game between devices.'; }, act: () => Game.push(savesOverlay()) });
  };
  const sI = settingsItems;
  settingsItems = function () {
    const a = sI.apply(this, arguments), i = a.findIndex(z => z.label === 'Save all to a file');
    a.splice(i >= 0 ? i : a.length, 0, { label: 'Saved games', sub: 'Six save slots plus autosaves, and moving your game between devices.', act: () => Game.push(savesOverlay()) });
    a.push({ label: 'Import: paste text or a save code', sub: 'For when the clipboard button is blocked.', act: () => SaveIO.fromPrompt() }, { label: 'Restore the save from before the last import', act: () => SaveIO.restoreBackup() });
    return a;
  };
})();
