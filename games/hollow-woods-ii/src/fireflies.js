// Animated fireflies drifting over the play area (visual only; never takes input).
(function () {
  'use strict';
  var game = document.querySelector('canvas');
  if (!game) return;
  var cv = document.createElement('canvas'), g = cv.getContext('2d'), N = 26, flies = [], last = 0, W = 0, H = 0;
  cv.id = 'fireflies';
  cv.setAttribute('aria-hidden', 'true');
  document.body.appendChild(cv);
  for (var i = 0; i < N; i++) flies.push({ x: Math.random(), y: 0.25 + Math.random() * 0.7, a: Math.random() * 6.283, s: 0.012 + Math.random() * 0.022, p: Math.random() * 6.283, f: 0.8 + Math.random() * 1.6, r: 1 + Math.random() * 1.4 });
  // one soft glow, drawn once and reused
  var glow = document.createElement('canvas'); glow.width = glow.height = 64;
  var gg = glow.getContext('2d'), gr = gg.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,255,205,1)'); gr.addColorStop(0.18, 'rgba(225,255,120,.75)'); gr.addColorStop(1, 'rgba(170,230,60,0)');
  gg.fillStyle = gr; gg.fillRect(0, 0, 64, 64);
  function frame(now) {
    requestAnimationFrame(frame);
    var dt = Math.min(0.05, (now - last) / 1000 || 0.016); last = now;
    var r = game.getBoundingClientRect(), d = Math.min(2, window.devicePixelRatio || 1);
    if (r.width !== W || r.height !== H || cv.width !== Math.round(r.width * d)) { W = r.width; H = r.height; cv.width = Math.round(W * d); cv.height = Math.round(H * d); }
    cv.style.cssText = 'position:fixed;pointer-events:none;background:transparent;box-shadow:none;border:0;margin:0;max-width:none;max-height:none;aspect-ratio:auto;display:block;z-index:2147482000;left:' + r.left + 'px;top:' + r.top + 'px;width:' + W + 'px;height:' + H + 'px';
    g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, W, H); g.globalCompositeOperation = 'lighter';
    var k = Math.max(0.7, H / 540), t = now / 1000;
    var n = Math.max(8, Math.min(N, Math.round(W / 40)));
    cv.style.opacity = W < 700 ? '0.55' : '0.8';
    for (var i = 0; i < n; i++) {
      var q = flies[i];
      q.a += (Math.random() - 0.5) * 3 * dt;
      q.x = (q.x + Math.cos(q.a) * q.s * dt + 1) % 1;
      q.y += Math.sin(q.a) * q.s * dt + Math.sin(t * 1.3 + q.p) * 0.006 * dt;
      if (q.y < 0.15 || q.y > 0.97) { q.a = -q.a; q.y = Math.max(0.15, Math.min(0.97, q.y)); }
      var b = Math.pow(0.5 + 0.5 * Math.sin(t * q.f + q.p), 2), size = q.r * 9 * k;
      g.globalAlpha = 0.12 + 0.78 * b;
      g.drawImage(glow, q.x * W - size / 2, q.y * H - size / 2, size, size);
    }
    g.globalAlpha = 1;
  }
  requestAnimationFrame(frame);
})();
