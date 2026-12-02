// Screen-space finishing: vignette + colour grade (multiply pass) and sun glow / lens flare (additive pass).
import { program } from './gl.js';

const VS = `
out vec2 vUv;
void main() { vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); vUv = p; gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0); }`;
const FS = `
in vec2 vUv; out vec4 frag;
uniform int uMode;          // 0 = multiply grade, 1 = additive glow
uniform vec2 uSun;          // sun position in 0..1 screen space
uniform float uVis, uAspect, uVig, uHurt, uCold, uNight, uTime;
uniform vec3 uSunCol, uGrade;
float ring(vec2 p, float r, float w) { return smoothstep(w, 0.0, abs(length(p) - r)); }
void main() {
  vec2 uv = vUv, c = (uv - 0.5) * vec2(uAspect, 1.0);
  if (uMode == 0) {
    float r = length(c) / (0.5 * sqrt(uAspect * uAspect + 1.0) * 0.82);
    float v = smoothstep(0.55, 1.15, r);
    vec3 m = uGrade * (1.0 - v * uVig);
    m = mix(m, m * vec3(1.0, 0.45, 0.4), v * uHurt);           // red edges when hurt
    m = mix(m, m * vec3(0.7, 0.85, 1.0), v * uCold);           // cold, bluish edges
    frag = vec4(m, 1.0);
  } else {
    vec2 s = (uSun - 0.5) * vec2(uAspect, 1.0), d = c - s;
    float L = length(d);
    vec3 col = uSunCol * (0.30 * exp(-L * 3.0) + 0.55 * exp(-L * 11.0) + 0.9 * exp(-L * 38.0));
    // anamorphic streak + soft starburst
    col += uSunCol * 0.35 * exp(-abs(d.y) * 55.0) * exp(-abs(d.x) * 2.6);
    float ang = atan(d.y, d.x); col += uSunCol * 0.10 * exp(-L * 6.0) * (0.5 + 0.5 * cos(ang * 7.0 + 0.6));
    // ghosts mirrored through the screen centre
    vec2 dir = -s;
    for (int i = 0; i < 4; i++) {
      float k = 0.45 + float(i) * 0.55; vec2 gp = c - (s + dir * k * 1.6 * 1.0) ;
      float sz = 0.045 + 0.03 * float(i);
      vec3 tint = mix(vec3(1.0, 0.7, 0.4), vec3(0.4, 0.7, 1.0), float(i) / 3.0);
      col += tint * uSunCol * (0.5 * smoothstep(sz, sz * 0.3, length(gp)) + 0.25 * ring(gp, sz * 1.6, 0.012)) * 0.35;
    }
    frag = vec4(col * uVis * (1.0 - uNight), 1.0);
  }
}`;

export class Post {
  constructor(gl) { this.gl = gl; this.prog = program(gl, VS, FS, 'post'); this.vao = gl.createVertexArray(); this.vis = 0; }
  // o: {sunScr:[x,y]|null, vis(target 0..1), aspect, vig, hurt, cold, night, grade:[r,g,b], sunCol, time, dt}
  draw(o) {
    const gl = this.gl, p = this.prog, u = p.u;
    this.vis += ((o.sunScr ? o.vis : 0) - this.vis) * Math.min(1, o.dt * 6);
    gl.useProgram(p.p); gl.bindVertexArray(this.vao);
    gl.disable(gl.DEPTH_TEST); gl.depthMask(false); gl.enable(gl.BLEND);
    gl.uniform1f(u.uAspect, o.aspect); gl.uniform1f(u.uVig, o.vig); gl.uniform1f(u.uHurt, o.hurt); gl.uniform1f(u.uCold, o.cold); gl.uniform1f(u.uNight, o.night); gl.uniform1f(u.uTime, o.time);
    gl.uniform3fv(u.uGrade, o.grade); gl.uniform3fv(u.uSunCol, o.sunCol);
    gl.uniform1i(u.uMode, 0); gl.blendFunc(gl.DST_COLOR, gl.ZERO); gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (this.vis > 0.01 && o.sunScr) {
      gl.uniform1i(u.uMode, 1); gl.uniform2f(u.uSun, o.sunScr[0], o.sunScr[1]); gl.uniform1f(u.uVis, this.vis);
      gl.blendFunc(gl.ONE, gl.ONE); gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    gl.disable(gl.BLEND); gl.depthMask(true); gl.enable(gl.DEPTH_TEST); gl.bindVertexArray(null);
  }
}
