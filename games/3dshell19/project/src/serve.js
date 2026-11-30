// Local static server for the viewer and one baked world. Binds to loopback only.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { resolve, join, sep, extname } from 'node:path';
import { fileURLToPath } from 'node:url';

const VIEWER = fileURLToPath(new URL('../viewer/', import.meta.url));
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json', '.glb': 'model/gltf-binary' };

export async function serve(worldDir, { port = 8080 } = {}) {
  const world = resolve(worldDir);
  await readFile(join(world, 'manifest.json')); // fail early
  const server = createServer(async (req, res) => {
    try {
      const path = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
      let body;
      let type;
      if (path === '/') {
        const page = await readFile(join(VIEWER, 'page.html'), 'utf8');
        body = page.replace('__TITLE__', 'OSM 3D map viewer').replace('__SCRIPT__', '<script type="module" src="./main.js"></script>');
        type = TYPES['.html'];
      } else {
        const [root, rest] = path.startsWith('/world/') ? [world, path.slice(7)] : [resolve(VIEWER), path.slice(1)];
        const file = resolve(root, rest);
        if (!file.startsWith(root + sep)) throw new Error('outside root');
        body = await readFile(file);
        type = TYPES[extname(file)] ?? 'application/octet-stream';
      }
      res.writeHead(200, { 'content-type': type, 'cache-control': 'no-cache' });
      res.end(body);
    } catch {
      res.writeHead(404);
      res.end('not found');
    }
  });
  await new Promise((ok, fail) => server.once('error', fail).listen(port, '127.0.0.1', ok));
  return server;
}
