// Runs the simulation acceptance tests in Node (no browser needed): node tests/run-tests.mjs
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../src/logic.js', import.meta.url), 'utf8');
new Function(src)();
const results = globalThis.TS.runTests();
let fail = 0;
for (const r of results) { console.log((r.pass ? 'PASS ' : 'FAIL ') + r.name + (r.extra ? '  — ' + r.extra : '')); if (!r.pass) fail++; }
console.log(`\n${results.length - fail}/${results.length} passed`);
process.exit(fail ? 1 : 0);
