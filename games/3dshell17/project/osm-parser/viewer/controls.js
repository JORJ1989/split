// Input devices beyond the keyboard: an on-screen joystick and game controllers.
// (Keep imports out of this file: the single-file exporter inlines it. Names here share
// one scope with the other modules there, so they are all prefixed.)

/** Drag-anywhere-inside stick. value is {x, y} in -1..1; y is negative when pushed up. */
export class TouchStick {
  constructor(el) {
    this.el = el;
    this.knob = el.firstElementChild;
    this.value = { x: 0, y: 0 };
    this.id = null;
    const move = (e) => {
      if (e.pointerId !== this.id) return;
      const r = this.el.getBoundingClientRect();
      const half = r.width / 2;
      let x = (e.clientX - r.left - half) / half;
      let y = (e.clientY - r.top - half) / half;
      const len = Math.hypot(x, y);
      if (len > 1) { x /= len; y /= len; }
      this.value = { x, y };
      this.knob.style.transform = `translate(${x * half * 0.55}px, ${y * half * 0.55}px)`;
    };
    const end = (e) => {
      if (e.pointerId !== this.id) return;
      this.id = null;
      this.value = { x: 0, y: 0 };
      this.knob.style.transform = '';
    };
    el.addEventListener('pointerdown', (e) => { e.preventDefault(); this.id = e.pointerId; el.setPointerCapture(e.pointerId); move(e); });
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerup', end);
    el.addEventListener('pointercancel', end);
  }
}

const padDead = (v) => (Math.abs(v) < 0.15 ? 0 : (v - Math.sign(v) * 0.15) / 0.85);

/**
 * Standard-mapping controller (Xbox, PlayStation, Switch Pro, most Android pads).
 * Returns null when none is connected, else analog values plus buttons pressed this frame.
 */
export class PadReader {
  constructor() { this.last = []; }

  read() {
    if (this.blocked) return null;
    let pads = [];
    // Some embedded previews forbid controller access and throw; then just do without.
    try { pads = navigator.getGamepads?.() ?? []; } catch { this.blocked = true; return null; }
    const pad = [...pads].find((p) => p && p.connected);
    if (!pad) { this.last = []; return null; }
    const down = (i) => !!(pad.buttons[i] && (pad.buttons[i].pressed || pad.buttons[i].value > 0.5));
    const value = (i) => pad.buttons[i]?.value ?? 0;
    const now = pad.buttons.map((_, i) => down(i));
    const before = this.last;
    const pressed = (i) => now[i] && !before[i];
    const out = {
      lx: padDead(pad.axes[0] ?? 0), ly: padDead(pad.axes[1] ?? 0),
      rx: padDead(pad.axes[2] ?? 0), ry: padDead(pad.axes[3] ?? 0),
      lt: value(6), rt: value(7), held: (i) => now[i], pressed,
    };
    this.last = now;
    return out;
  }
}

export const PAD = { A: 0, B: 1, X: 2, Y: 3, LB: 4, RB: 5, BACK: 8, START: 9, L3: 10, R3: 11, UP: 12, DOWN: 13, LEFT: 14, RIGHT: 15 };
