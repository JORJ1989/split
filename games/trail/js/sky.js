// Sky dome (sun, stars, clouds), ocean surface and rain overlay.
import { program, buffer, vao, tex2D, COMMON, VS_LOGZ, FS_COMMON } from './gl.js';

const SKY_VS = `
layout(location=0) in vec2 aP;
uniform mat4 uInvVP;
out vec3 vDir;
void main() {
  vec4 p = uInvVP * vec4(aP, 1.0, 1.0);
  vDir = p.xyz / p.w;
  gl_Position = vec4(aP, 0.9999, 1.0);
}`;
const SKY_FS = COMMON + `
uniform sampler2D uNoise;
uniform vec2 uCloudOff;
uniform vec3 uZenith;
uniform float uNight;
uniform float uCloud;
in vec3 vDir;
out vec4 frag;
vec3 tonemap(vec3 c) { c *= 0.68; c = (c * (2.51 * c + 0.03)) / (c * (2.43 * c + 0.59) + 0.14); return pow(clamp(c, 0.0, 1.0), vec3(1.0 / 2.2)); }
float hash(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
void main() {
  vec3 d = normalize(vDir);
  float up = max(d.y, 0.0);
  vec3 col = mix(uFogCol, uZenith, pow(up, 0.55));
  float s = max(dot(d, uSunDir), 0.0);
  col += uHazeCol * pow(s, 5.0) * 0.6;
  col += uSunCol * (pow(s, 900.0) * 30.0 + pow(s, 60.0) * 0.35) * step(-0.02, uSunDir.y + 0.03);
  // moon opposite-ish the sun
  vec3 md = normalize(vec3(-uSunDir.x, abs(uSunDir.y) * 0.8 + 0.25, -uSunDir.z));
  float m = max(dot(d, md), 0.0);
  col += vec3(0.8, 0.85, 1.0) * smoothstep(0.9993, 0.9996, m) * uNight * 1.6;
  // stars
  if (uNight > 0.01 && d.y > 0.0) {
    vec3 q = floor(d * 380.0);
    float h = hash(q);
    col += vec3(0.9, 0.95, 1.0) * step(0.9975, h) * uNight * (0.6 + 0.8 * hash(q + 3.1)) * smoothstep(0.0, 0.2, d.y);
  }
  // clouds on a layer ~1800 m up
  if (d.y > 0.01) {
    vec2 cp = d.xz / (d.y + 0.08) * 0.32 + uCloudOff;
    float c = texture(uNoise, cp).r * 0.6 + texture(uNoise, cp * 2.7 + 0.3).g * 0.3 + texture(uNoise, cp * 7.0).b * 0.1;
    c = smoothstep(1.0 - uCloud - 0.15, 1.0 - uCloud + 0.25, c) * smoothstep(0.01, 0.25, d.y);
    vec3 cc = mix(uSkyAmb * 1.6 + uSunCol * 0.6, uFogCol * 1.1, 0.35) + uHazeCol * pow(s, 4.0) * 0.5;
    col = mix(col, cc, c * 0.92);
  } else {
    col = mix(col, uFogCol, rsmooth(0.0, -0.08, d.y));
  }
  frag = vec4(tonemap(col), 1.0);
}`;

const SEA_VS = COMMON + VS_LOGZ + `
layout(location=0) in vec2 aP;
uniform vec2 uCam;       // camera world x,y
uniform vec2 uWorld0;    // X0,Y0
uniform float uR;
out vec3 vRel; out vec2 vW;
void main() {
  vec2 lp = aP * uR;
  vRel = vec3(lp.x, -uCamH, lp.y);
  vW = uCam + vec2(lp.x, -lp.y);   // world x,y
  gl_Position = project(vRel);
}`;
const SEA_FS = COMMON + FS_COMMON + `
uniform sampler2D uNoise;
uniform sampler2D uDepth;   // overview heights (R16F)
uniform vec2 uWorld0;
uniform vec2 uOvSize;
in vec3 vRel; in vec2 vW;
out vec4 frag;
void main() {
  writeDepth();
  vec2 uv = (vW - uWorld0) / 250.0 / uOvSize;
  float ground = texture(uDepth, uv + 0.5 / uOvSize).r;
  float depth = max(-ground, 0.0);
  vec2 wp = mod(vW, 4096.0);
  float t = uTime;
  vec2 a = vec2(texture(uNoise, wp / 41.0 + vec2(t * 0.011, t * 0.007)).r, texture(uNoise, wp / 41.0 + vec2(t * 0.011, t * 0.007) + 0.5).g) - 0.5;
  vec2 b = vec2(texture(uNoise, wp / 9.0 - vec2(t * 0.03, t * 0.017)).b, texture(uNoise, wp / 9.0 - vec2(t * 0.03, t * 0.017) + 0.25).r) - 0.5;
  vec3 n = normalize(vec3(a.x * 0.9 + b.x * 0.5, 1.0, a.y * 0.9 + b.y * 0.5));
  float dist = length(vRel);
  n = normalize(mix(n, vec3(0, 1, 0), clamp(dist / 9000.0, 0.0, 0.85)));
  vec3 v = -vRel / dist;
  float fres = 0.02 + 0.98 * pow(1.0 - max(dot(n, v), 0.0), 5.0);
  vec3 r = reflect(-v, n); r.y = abs(r.y);
  vec3 sky = mix(uFogCol, uSkyAmb * 2.2, pow(r.y, 0.5)) + uHazeCol * pow(max(dot(r, uSunDir), 0.0), 6.0) * 0.4;
  vec3 deep = vec3(0.01, 0.07, 0.16), shallow = vec3(0.05, 0.42, 0.45);
  vec3 body = mix(shallow, deep, 1.0 - exp(-depth * 0.035)) * (uSkyAmb * 1.3 + uSunCol * 0.45 * max(uSunDir.y, 0.0));
  vec3 col = mix(body, sky, fres);
  vec3 h = normalize(uSunDir + v);
  col += uSunCol * pow(max(dot(n, h), 0.0), 380.0) * 7.0 * step(0.0, uSunDir.y);
  col += lampLight(vRel, n) * 0.15;
  col = applyFog(col, vRel);
  float alpha = mix(0.45, 0.97, clamp(depth / 9.0, 0.0, 1.0));
  alpha = max(alpha, fres);
  frag = vec4(tonemap(col), alpha);
}`;

const RAIN_FS = `
uniform float uTime; uniform float uRain; uniform vec2 uRes; uniform float uYaw; uniform float uSlant;
out vec4 frag;
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float rsmooth(float a, float b, float x) { return 1.0 - smoothstep(b, a, x); }
void main() {
  vec2 uv = gl_FragCoord.xy / uRes.y;
  float a = 0.0;
  for (int i = 0; i < 3; i++) {
    float sc = 22.0 + float(i) * 17.0;
    vec2 p = uv * vec2(sc, sc * 0.08) + vec2(uYaw * 3.0 + float(i) * 7.3, uTime * (3.2 + float(i)));
    vec2 c = floor(p); vec2 f = fract(p);
    float h = hash(c);
    float x = abs(f.x - h - uSlant * (f.y - 0.5));
    a += step(0.82, hash(c + 1.7)) * rsmooth(0.035, 0.0, x) * smoothstep(0.0, 0.3, f.y) * rsmooth(1.0, 0.6, f.y);
  }
  frag = vec4(vec3(0.75, 0.8, 0.88), clamp(a * uRain * 0.35, 0.0, 0.5));
}`;

export class Sky {
  constructor(gl, world, noiseTex) {
    this.gl = gl; this.world = world; this.noise = noiseTex;
    this.sky = program(gl, SKY_VS, SKY_FS, 'sky');
    this.sea = program(gl, SEA_VS, SEA_FS, 'sea');
    this.rain = program(gl, `layout(location=0) in vec2 aP; void main(){ gl_Position = vec4(aP, 0.0, 1.0); }`, RAIN_FS, 'rain');
    const tri = buffer(gl, new Float32Array([-1, -1, 3, -1, -1, 3]));
    this.triVao = vao(gl, [{ loc: 0, buf: tri, size: 2 }]);
    // sea: radial grid for decent depth interpolation near the camera
    const pts = [], idx = []; const R = 48, S = 64;
    for (let r = 0; r <= R; r++) {
      const rad = r === 0 ? 0 : Math.pow(r / R, 2.6);
      for (let s = 0; s < S; s++) { const a = s / S * Math.PI * 2; pts.push(Math.cos(a) * rad, Math.sin(a) * rad); }
    }
    for (let r = 0; r < R; r++) for (let s = 0; s < S; s++) {
      const a = r * S + s, b = r * S + (s + 1) % S, c = a + S, d = b + S;
      idx.push(a, c, b, b, c, d);
    }
    this.seaVao = vao(gl, [{ loc: 0, buf: buffer(gl, new Float32Array(pts)), size: 2 }], buffer(gl, new Uint16Array(idx), gl.ELEMENT_ARRAY_BUFFER));
    this.seaN = idx.length;
    const ov = new Float32Array(world.ovHeights);
    const hf = new Uint16Array(ov.length);
    for (let i = 0; i < ov.length; i++) hf[i] = toHalf(ov[i]);
    this.depthTex = tex2D(gl, world.ovW, world.ovH, gl.R16F, gl.RED, gl.HALF_FLOAT, hf, gl.LINEAR);
  }
  drawSky(env, invVP, setCommon) {
    const gl = this.gl, p = this.sky;
    gl.useProgram(p.p); setCommon(p);
    gl.uniformMatrix4fv(p.u.uInvVP, false, invVP);
    gl.uniform2f(p.u.uCloudOff, env.cloudOff[0], env.cloudOff[1]); gl.uniform3fv(p.u.uZenith, env.zenith); gl.uniform1f(p.u.uNight, env.night); gl.uniform1f(p.u.uCloud, env.cloud);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.noise); gl.uniform1i(p.u.uNoise, 1);
    gl.depthMask(false);
    gl.bindVertexArray(this.triVao); gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.depthMask(true);
  }
  drawSea(cam, setCommon) {
    const gl = this.gl, p = this.sea, w = this.world;
    gl.useProgram(p.p); setCommon(p);
    gl.uniform2f(p.u.uCam, cam.x, cam.y); gl.uniform2f(p.u.uWorld0, w.X0, w.Y0); gl.uniform1f(p.u.uR, 160000);
    gl.uniform2f(p.u.uOvSize, w.ovW, w.ovH);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.noise); gl.uniform1i(p.u.uNoise, 1);
    gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, this.depthTex); gl.uniform1i(p.u.uDepth, 3);
    gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    gl.bindVertexArray(this.seaVao); gl.drawElements(gl.TRIANGLES, this.seaN, gl.UNSIGNED_SHORT, 0);
    gl.disable(gl.BLEND);
  }
  drawRain(t, amount, yaw, w, h, slant = 0) {
    if (amount < 0.02) return;
    const gl = this.gl, p = this.rain;
    gl.useProgram(p.p);
    gl.uniform1f(p.u.uTime, t); gl.uniform1f(p.u.uRain, amount); gl.uniform2f(p.u.uRes, w, h); gl.uniform1f(p.u.uYaw, yaw); gl.uniform1f(p.u.uSlant, slant);
    gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.disable(gl.DEPTH_TEST);
    gl.bindVertexArray(this.triVao); gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND);
  }
}

function toHalf(v) {
  const f = new Float32Array([v]), i = new Uint32Array(f.buffer)[0];
  const s = (i >>> 16) & 0x8000; let e = ((i >>> 23) & 0xff) - 112; let m = i & 0x7fffff;
  if (e <= 0) return s;
  if (e >= 31) return s | 0x7c00;
  return s | (e << 10) | (m >>> 13);
}
