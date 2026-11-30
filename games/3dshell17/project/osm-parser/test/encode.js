// Tiny PBF writer, only for building test fixtures.
import zlib from 'node:zlib';
import { writeFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

export function varint(n) {
  let v = BigInt.asUintN(64, BigInt(n));
  const out = [];
  do { let b = Number(v & 0x7fn); v >>= 7n; if (v) b |= 0x80; out.push(b); } while (v);
  return Buffer.from(out);
}
export const zig = (n) => { const v = BigInt(n); return v >= 0n ? v * 2n : -v * 2n - 1n; };
export const num = (field, n) => Buffer.concat([varint(field * 8), varint(n)]);
export const len = (field, body) => {
  const b = Buffer.isBuffer(body) ? body : Array.isArray(body) ? Buffer.concat(body) : Buffer.from(body);
  return Buffer.concat([varint(field * 8 + 2), varint(b.length), b]);
};
export const packed = (field, values) => len(field, values.map(varint));
export const packedS = (field, values) => packed(field, values.map(zig));

export function frame(type, payload, codec = 'zlib', rawSize = payload.length) {
  const data = codec === 'raw' ? len(1, payload)
    : codec === 'zstd' ? len(7, zlib.zstdCompressSync(payload))
    : codec === 'lz4' ? len(6, payload)
    : len(3, zlib.deflateSync(payload));
  const blob = Buffer.concat([num(2, rawSize), data]);
  const header = Buffer.concat([len(1, type), num(3, blob.length)]);
  const size = Buffer.alloc(4);
  size.writeUInt32BE(header.length);
  return Buffer.concat([size, header, blob]);
}

export const headerFrame = (features = ['OsmSchema-V0.6', 'DenseNodes']) =>
  frame('OSMHeader', Buffer.concat(features.map((f) => len(4, f))));

export const block = (strings, groups, extra = []) =>
  Buffer.concat([len(1, strings.map((s) => len(1, s))), ...groups.map((g) => len(2, g)), ...extra]);

const dir = mkdtempSync(join(tmpdir(), 'pbf-'));
let n = 0;
export function file(...parts) {
  const path = join(dir, `t${n++}.pbf`);
  writeFileSync(path, Buffer.concat(parts));
  return path;
}
