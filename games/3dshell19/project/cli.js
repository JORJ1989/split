#!/usr/bin/env node
import { writeFile, readdir, stat } from 'node:fs/promises';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import { OsmPbfReader, extractArea, bboxAround, sceneToSvg, findPlaces, bake, serve, exportHtml } from './src/index.js';
import { collectStats } from './src/stats.js';
import { GameServer, lanAddresses } from './src/game-server.js';

const USAGE = `Usage:
  node cli.js play        <state.pbf|folder> [...] [--home lat,lon] [--home-name "Home"] [--home-label "address"] [--port 8080] [--lan]
                          --home is the house: play starts in its driveway, facing the road.
                          Play anywhere in the given files; open the printed address in a browser.
  node cli.js find        <file.pbf> <place name>
  node cli.js bake        <file.pbf> <area> --out <world folder> [--tile 250] [--name "Title"]
  node cli.js serve       <world folder> [--port 8080]
  node cli.js export-html <world folder> [more world folders ...] --out game.html
  node cli.js info        <file.pbf>
  node cli.js stats       <file.pbf> [--out stats.json]
  node cli.js extract     <file.pbf> <area> [--out scene.json] [--svg preview.svg]

  <area> is  --center lat,lon [--radius metres]   or   --bbox minLon,minLat,maxLon,maxLat`;

const numbers = (text, n, name) => {
  const v = text.split(',').map((s) => (s.trim() === '' ? NaN : Number(s)));
  if (v.length !== n || !v.every(Number.isFinite)) throw new Error(`${name} needs ${n} comma-separated numbers`);
  return v;
};

function areaFrom(values) {
  if (values.bbox) {
    const [minLon, minLat, maxLon, maxLat] = numbers(values.bbox, 4, '--bbox');
    return { minLon, minLat, maxLon, maxLat };
  }
  if (values.center) {
    const [lat, lon] = numbers(values.center, 2, '--center');
    const [radius] = numbers(values.radius, 1, '--radius');
    return bboxAround(lat, lon, radius);
  }
  throw new Error('an area is required: --center or --bbox');
}

async function main() {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      center: { type: 'string' }, radius: { type: 'string', default: '800' }, bbox: { type: 'string' },
      out: { type: 'string' }, svg: { type: 'string' }, tile: { type: 'string', default: '250' },
      name: { type: 'string' }, port: { type: 'string', default: '8080' }, help: { type: 'boolean', short: 'h' },
      home: { type: 'string' }, 'home-name': { type: 'string' }, 'home-label': { type: 'string' }, lan: { type: 'boolean' }, cache: { type: 'string', default: 'game-cache' },
    },
  });
  const [command, target, ...rest] = positionals;
  if (values.help || !command || !target) { console.log(USAGE); process.exitCode = values.help ? 0 : 1; return; }
  const json = (o) => JSON.stringify(o, (_, v) => (typeof v === 'bigint' ? v.toString() : v), 2);
  const log = (m) => console.error(m);
  const started = Date.now();
  const seconds = () => (Date.now() - started) / 1000;

  if (command === 'play') {
    const [port] = numbers(values.port, 1, '--port');
    let home;
    if (values.home) { const [lat, lon] = numbers(values.home, 2, '--home'); home = { lat, lon }; }
    // A folder stands for every .pbf inside it (Windows shells do not expand *.pbf).
    const pbfs = [];
    for (const arg of [target, ...rest]) {
      if ((await stat(arg)).isDirectory()) pbfs.push(...(await readdir(arg)).filter((f) => /\.(pbf|osm)$/i.test(f)).sort().map((f) => join(arg, f)));
      else pbfs.push(arg);
    }
    if (!pbfs.length) throw new Error('no .pbf files found');
    const game = new GameServer(pbfs, { cache: values.cache, home, homeName: values['home-name'] ?? 'Home base', homeLabel: values['home-label'], radius: 800, log });
    log('preparing (the first run indexes places and bakes home; later runs are quick)…');
    await game.start();
    await game.listen(port, values.lan ? '0.0.0.0' : '127.0.0.1');
    console.log(`\nPlay on this computer:  http://localhost:${port}/`);
    if (values.lan) for (const ip of lanAddresses()) console.log(`Phones/tablets on the same Wi-Fi:  http://${ip}:${port}/`);
    else console.log('(add --lan to play from phones on the same Wi-Fi)');
    console.log('Ctrl+C to stop');
    return;
  }
  if (command === 'info') {
    const reader = await new OsmPbfReader(target).open();
    console.log(json({ ...reader.header, dataBlobs: reader.index.length }));
  } else if (command === 'stats') {
    const stats = await collectStats(target);
    stats.seconds = seconds();
    stats.peakMemoryMB = Math.round(process.resourceUsage().maxRSS / 1024);
    if (values.out) await writeFile(values.out, json(stats));
    console.log(json(stats));
  } else if (command === 'find') {
    if (!rest.length) throw new Error('find needs a place name');
    const places = await findPlaces(target, rest.join(' '));
    if (!places.length) console.log('no matching place found');
    for (const p of places) console.log(`${p.lat.toFixed(5)},${p.lon.toFixed(5)}  ${p.name} (${p.place}${p.population ? `, pop ${p.population}` : ''})`);
  } else if (command === 'extract') {
    const scene = await extractArea(target, areaFrom(values), { log });
    const out = values.out ?? 'scene.json';
    await writeFile(out, JSON.stringify(scene));
    if (values.svg) await writeFile(values.svg, sceneToSvg(scene));
    if (!scene.roads.length && !scene.buildings.length) log('warning: nothing found; is the area inside this file?');
    console.log(json({ out, seconds: seconds(), counts: scene.meta.counts, warnings: scene.meta.warnings }));
  } else if (command === 'bake') {
    if (!values.out) throw new Error('bake needs --out <folder>');
    const [tileSize] = numbers(values.tile, 1, '--tile');
    const manifest = await bake(target, areaFrom(values), values.out, { log, tileSize, name: values.name });
    console.log(json({ out: values.out, seconds: seconds(), ...manifest.totals }));
  } else if (command === 'serve') {
    const [port] = numbers(values.port, 1, '--port');
    await serve(target, { port });
    console.log(`Viewer: http://localhost:${port}/   (Ctrl+C to stop)`);
  } else if (command === 'export-html') {
    const out = values.out ?? 'game.html';
    const bytes = await exportHtml([target, ...rest], out);
    console.log(`${out}: ${(bytes / 1e6).toFixed(1)} MB`);
  } else {
    throw new Error(`unknown command "${command}"\n${USAGE}`);
  }
}

main().catch((err) => {
  console.error(`${err.name}: ${err.message}`);
  process.exitCode = 1;
});
