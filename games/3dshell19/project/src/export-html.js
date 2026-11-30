// Pack the viewer and a whole baked world into one HTML file that opens offline.
import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';

/** worldDirs: one or more baked worlds; the first is home. Player can warp between them. */
export async function exportHtml(worldDirs, outFile) {
  worldDirs = [].concat(worldDirs);
  const index = {};
  const worlds = [];
  const chunks = [];
  let offset = 0;
  for (const [n, worldDir] of worldDirs.entries()) {
    const manifest = JSON.parse(await readFile(join(worldDir, 'manifest.json'), 'utf8'));
    const id = `w${n}-${manifest.origin.lat.toFixed(4)}_${manifest.origin.lon.toFixed(4)}`.replace(/\./g, 'p'); // stable across exports
    const g = manifest.origin;
    worlds.push({ id, name: manifest.name, lat: g.lat, lon: g.lon });
    for (const name of ['manifest.json', 'roads.json', ...manifest.tiles.flatMap((t) => [t.mesh, t.data])]) {
      const packed = gzipSync(await readFile(join(worldDir, name)), { level: 9 });
      index[`${id}/${name}`] = [offset, packed.length];
      chunks.push(packed);
      offset += packed.length;
    }
  }
  const manifest = { name: worlds[0].name };
  const source = async (name) => (await readFile(new URL(`../viewer/${name}`, import.meta.url), 'utf8'))
    .replace(/^import .*$/gm, '').replace(/^export /gm, '');
  const main = (await source('main.js')).replace(/\/\/ HOST START[\s\S]*?\/\/ HOST END\n/, `const index = ${JSON.stringify(index)};
const pack = Uint8Array.from(atob(document.getElementById('pack').textContent), (c) => c.charCodeAt(0));
const host = offlineHost(${JSON.stringify(worlds)}, async (path) => {
  const entry = index[path];
  if (!entry) throw new Error(\`missing \${path}\`);
  const stream = new Blob([pack.subarray(entry[0], entry[0] + entry[1])]).stream().pipeThrough(new DecompressionStream('gzip'));
  return new Response(stream).arrayBuffer();
});
`);
  const script = `<script type="application/octet-stream" id="pack">${Buffer.concat(chunks).toString('base64')}</script>
<script type="module">
${await source('client.js')}
${await source('sim.js')}
${await source('city.js')}
${await source('audio.js')}
${await source('models.js')}
${await source('daylight.js')}
${await source('controls.js')}
${await source('host.js')}
${await source('viewer.js')}
${main}
</script>`;
  const title = manifest.name.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
  const page = await readFile(new URL('../viewer/page.html', import.meta.url), 'utf8');
  // Function replacers: "$" sequences in the payload must stay literal.
  const html = page.replace('__TITLE__', () => title).replace('__SCRIPT__', () => script);
  await writeFile(outFile, html);
  return Buffer.byteLength(html);
}
