/* =====================================================================
   VIEW OPTIONS: play-area zoom (all modes) and the wide full screen view
   Zoom magnifies the world only; the HUD stays put and the view never
   shows anything outside what you could already see at 1x.
   ===================================================================== */
const ZOOMS = [1, 1.25, 1.5, 1.75, 2];
const zoomNow = () => (Save.data && ZOOMS.indexOf(Save.s.zoom) >= 0 ? Save.s.zoom : 1);
function cycleZoom() {
  Save.s.zoom = ZOOMS[(ZOOMS.indexOf(zoomNow()) + 1) % ZOOMS.length]; Save.write();
  Game.note('Zoom ' + Save.s.zoom + 'x', 1.4);
}
/* Called by the mobile controller: aspect of a full screen view, or null for the normal 16:9. */
function setViewAspect(a) {
  const w = a ? clamp(Math.round(H * a / 2) * 2, 960, 1300) : 960;
  if (w === W) return;
  W = w; if (Render.canvas) Render.resize();
}
(function () {
  /* Home, night runs and raids share the world camera. Zoom it for the length of one draw. */
  for (const C of [HomeScene, SortieScene, NightHome]) {
    const draw = C.prototype.render;
    C.prototype.render = function (ctx) {
      const Z = zoomNow(), w = this.w;
      if (Z === 1 || !w) return draw.call(this, ctx);
      const c = w.cam, base = { x: c.x, y: c.y, px: c.px, py: c.py, zoom: c.zoom };
      const who = [0, 1].map(i => this.activeS(i)).filter(Boolean);
      let fx = c.x, fy = c.y;
      if (who.length) { fx = who.reduce((n, s) => n + s.x + s.face * 40, 0) / who.length; fy = who.reduce((n, s) => n + w.entY(s) - 40, 0) / who.length; }
      const f = this.zf || (this.zf = { x: fx, y: fy });
      f.x += (fx - f.x) * 0.12; f.y += (fy - f.y) * 0.12;
      const hx = W / 2 / c.zoom * (1 - 1 / Z), hy = H / 2 / c.zoom * (1 - 1 / Z);
      const dx = clamp(f.x, c.x - hx, c.x + hx) - c.x, dy = clamp(f.y, c.y - hy, c.y + hy) - c.y;
      c.x += dx; c.y += dy; if (c.px != null) c.px += dx; if (c.py != null) c.py += dy; c.zoom *= Z;
      try { draw.call(this, ctx); } finally { Object.assign(c, base); }
    };
  }
})();
/* The Long Walk draws in screen space, so it zooms with a transform around Toby. */
function walkZoom(ctx, sc) {
  const Z = zoomNow(); if (Z === 1) return;
  const P = sc.P, half = v => v / 2 / Z;
  const fx = clamp(P.x + 7 - sc.cam.x + W / 2, half(W), W - half(W)), fy = clamp(P.y - sc.cam.y + H / 2 - 40, half(H), H - half(H));
  ctx.translate(W / 2, H / 2); ctx.scale(Z, Z); ctx.translate(-fx, -fy);
}
const PLAY_SCENES = ['HomeDay', 'NightSortie', 'NightHome', 'Walk'];
/* The mobile controller lives outside the game closure, so it asks through here. */
window.lockdownPlaying = () => PLAY_SCENES.indexOf(Game.name) >= 0 && !Game.ov.length;
window.lockdownView = setViewAspect;
window.addEventListener('keydown', e => {
  if (e.code !== 'KeyZ' || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
  if (PLAY_SCENES.indexOf(Game.name) >= 0) cycleZoom();
});
