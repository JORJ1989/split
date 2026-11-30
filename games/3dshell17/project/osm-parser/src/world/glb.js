// Minimal binary glTF 2.0 writer: one node + mesh + material per layer.

export function writeGlb(layers, { generator = 'osm-pbf-parser', extras } = {}) {
  const json = {
    asset: { version: '2.0', generator, copyright: '© OpenStreetMap contributors, ODbL 1.0' },
    scene: 0, scenes: [{ nodes: [] }], nodes: [], meshes: [], materials: [],
    accessors: [], bufferViews: [], buffers: [{ byteLength: 0 }],
  };
  if (extras) json.asset.extras = extras;
  const chunks = [];
  let offset = 0;
  const addView = (typed, target) => {
    const bytes = Buffer.from(typed.buffer, typed.byteOffset, typed.byteLength);
    json.bufferViews.push({ buffer: 0, byteOffset: offset, byteLength: bytes.length, target });
    chunks.push(bytes);
    offset += bytes.length;
    const pad = (4 - (offset % 4)) % 4;
    if (pad) { chunks.push(Buffer.alloc(pad)); offset += pad; }
    return json.bufferViews.length - 1;
  };
  const addAccessor = (view, componentType, count, type, extra) =>
    json.accessors.push({ bufferView: view, componentType, count, type, ...extra }) - 1;

  for (const [name, mesh] of Object.entries(layers)) {
    if (!mesh.indices.length) continue;
    const positions = Float32Array.from(mesh.positions);
    const count = positions.length / 3;
    const min = [Infinity, Infinity, Infinity];
    const max = [-Infinity, -Infinity, -Infinity];
    for (let i = 0; i < positions.length; i++) {
      min[i % 3] = Math.min(min[i % 3], positions[i]);
      max[i % 3] = Math.max(max[i % 3], positions[i]);
    }
    const attributes = {
      POSITION: addAccessor(addView(positions, 34962), 5126, count, 'VEC3', { min, max }),
      NORMAL: addAccessor(addView(Float32Array.from(mesh.normals), 34962), 5126, count, 'VEC3'),
      COLOR_0: addAccessor(addView(Uint16Array.from(mesh.colours), 34962), 5123, count, 'VEC4', { normalized: true }),
    };
    const indices = addAccessor(addView(Uint32Array.from(mesh.indices), 34963), 5125, mesh.indices.length, 'SCALAR');
    const material = json.materials.push({ name, pbrMetallicRoughness: { metallicFactor: 0, roughnessFactor: 1 } }) - 1;
    const m = json.meshes.push({ name, primitives: [{ attributes, indices, material }] }) - 1;
    json.scenes[0].nodes.push(json.nodes.push({ name, mesh: m }) - 1);
  }

  json.buffers[0].byteLength = offset;
  if (!json.nodes.length) for (const k of ['nodes', 'meshes', 'materials', 'accessors', 'bufferViews', 'buffers']) delete json[k];
  if (!json.nodes) delete json.scenes[0].nodes;

  let text = Buffer.from(JSON.stringify(json));
  if (text.length % 4) text = Buffer.concat([text, Buffer.alloc(4 - (text.length % 4), 0x20)]);
  const header = (...words) => { const b = Buffer.alloc(words.length * 4); words.forEach((w, i) => b.writeUInt32LE(w, i * 4)); return b; };
  const body = [header(text.length, 0x4e4f534a), text];
  if (offset) body.push(header(offset, 0x004e4942), ...chunks);
  const total = 12 + body.reduce((n, b) => n + b.length, 0);
  return Buffer.concat([header(0x46546c67, 2, total), ...body]);
}
