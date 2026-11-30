// Top-down preview of a scene, for eyeballing parser output.
export function sceneToSvg(scene, { width = 1600 } = {}) {
  const { bbox, metresPerDegree: m } = scene.meta;
  const w = (bbox.maxLon - bbox.minLon) * m.lon;
  const h = (bbox.maxLat - bbox.minLat) * m.lat;
  const pts = (ring) => ring.map(([x, y]) => `${x},${-y}`).join(' L');
  const poly = (f, fill) => `<path fill="${fill}" fill-rule="evenodd" d="${[f.outer, ...f.holes].map((r) => `M${pts(r)}Z`).join('')}"/>`;
  const stroke = (f, colour, size) => `<path fill="none" stroke="${colour}" stroke-width="${size}" stroke-linecap="round" stroke-linejoin="round" d="M${pts(f.points)}"/>`;
  const green = new Set(['park', 'wood', 'forest', 'grass', 'meadow', 'garden', 'golf_course', 'cemetery', 'nature_reserve', 'recreation_ground', 'pitch', 'scrub']);
  const major = /^(motorway|trunk|primary|secondary)/;
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${Math.round((width * h) / w)}" viewBox="${-w / 2} ${-h / 2} ${w} ${h}">`,
    `<rect x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h}" fill="#ecebe4"/>`,
    ...scene.areas.map((f) => poly(f, green.has(f.kind) ? '#bcd9a8' : f.kind === 'parking' ? '#d4d2cc' : '#e3e0d6')),
    ...scene.water.map((f) => poly(f, '#8fc1e3')),
    ...scene.waterways.map((f) => stroke(f, '#8fc1e3', f.kind === 'river' ? 12 : 3)),
    ...scene.roads.filter((r) => !r.tunnel).sort((a, b) => a.layer - b.layer || a.width - b.width)
      .map((r) => stroke(r, !r.drivable ? '#b9a58c' : major.test(r.class) ? '#e8963c' : '#555', r.drivable ? r.width : 1)),
    ...scene.railways.filter((r) => !r.tunnel).map((r) => stroke(r, '#8a4f9e', 2)),
    ...scene.buildings.map((f) => poly(f, f.height > 20 ? '#7c5f55' : '#b39b8d')),
    '</svg>',
  ].join('\n');
}
