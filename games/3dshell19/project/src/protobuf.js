// Minimal, bounds-checked protobuf wire-format reader.
import { PbfError } from './errors.js';

const MAX_SAFE = BigInt(Number.MAX_SAFE_INTEGER);

export class Reader {
  constructor(buf, start = 0, end = buf.length) {
    this.buf = buf;
    this.pos = start;
    this.end = end;
  }

  get more() { return this.pos < this.end; }

  // Unsigned varint as a Number. Exact up to 7 bytes (49 bits); longer ones take the BigInt path.
  varint() {
    const { buf, end } = this;
    let p = this.pos;
    let result = 0;
    let mul = 1;
    for (let i = 0; i < 7; i++) {
      if (p >= end) throw new PbfError('truncated varint');
      const b = buf[p++];
      result += (b & 0x7f) * mul;
      if (b < 0x80) { this.pos = p; return result; }
      mul *= 128;
    }
    const big = this.bigVarint();
    if (big > MAX_SAFE) throw new PbfError('varint exceeds safe integer range');
    return Number(big);
  }

  bigVarint() {
    let result = 0n;
    for (let i = 0; i < 10; i++) {
      if (this.pos >= this.end) throw new PbfError('truncated varint');
      const b = this.buf[this.pos++];
      result |= BigInt(b & 0x7f) << BigInt(7 * i);
      if (b < 0x80) return BigInt.asUintN(64, result);
    }
    throw new PbfError('varint longer than 10 bytes');
  }

  // int32 / int64 (two's complement)
  int() {
    const start = this.pos;
    // Short encodings are always non-negative.
    let p = start;
    while (p < this.end && this.buf[p] >= 0x80) p++;
    if (p - start < 7) return this.varint();
    const big = BigInt.asIntN(64, this.bigVarint());
    if (big > MAX_SAFE || big < -MAX_SAFE) throw new PbfError('int64 exceeds safe integer range');
    return Number(big);
  }

  // sint32 / sint64 (zigzag)
  sint() {
    const start = this.pos;
    const v = this.varintOrNull();
    if (v !== null) return v % 2 === 0 ? v / 2 : -(v + 1) / 2;
    this.pos = start;
    const u = this.bigVarint();
    const s = (u >> 1n) ^ -(u & 1n);
    if (s > MAX_SAFE || s < -MAX_SAFE) throw new PbfError('sint64 exceeds safe integer range');
    return Number(s);
  }

  // Fast path for <= 7 byte varints, null otherwise.
  varintOrNull() {
    const { buf, end } = this;
    let p = this.pos;
    let result = 0;
    let mul = 1;
    for (let i = 0; i < 7; i++) {
      if (p >= end) throw new PbfError('truncated varint');
      const b = buf[p++];
      result += (b & 0x7f) * mul;
      if (b < 0x80) { this.pos = p; return result; }
      mul *= 128;
    }
    return null;
  }

  // Returns the field key, split by the caller: field = key >>> 3, wire = key & 7.
  key() { return this.varint(); }

  // Length-delimited field as [start, end) without copying.
  span() {
    const len = this.varint();
    const start = this.pos;
    if (start + len > this.end) throw new PbfError('length-delimited field overruns its message');
    this.pos = start + len;
    return [start, start + len];
  }

  bytes() {
    const [s, e] = this.span();
    return this.buf.subarray(s, e);
  }

  sub() {
    const [s, e] = this.span();
    return new Reader(this.buf, s, e);
  }

  string() {
    const [s, e] = this.span();
    return this.buf.toString('utf8', s, e);
  }

  skip(wire) {
    if (wire === 0) this.bigVarint();
    else if (wire === 2) this.span();
    else if (wire === 1) this.fixed(8);
    else if (wire === 5) this.fixed(4);
    else throw new PbfError(`unsupported wire type ${wire}`);
  }

  fixed(n) {
    if (this.pos + n > this.end) throw new PbfError('truncated fixed field');
    this.pos += n;
  }

  // Repeated scalar field: accepts both packed and unpacked encodings.
  repeated(wire, out, kind) {
    if (wire === 2) {
      const r = this.sub();
      if (kind === 'sint') while (r.more) out.push(r.sint());
      else if (kind === 'int') while (r.more) out.push(r.int());
      else while (r.more) out.push(r.varint());
    } else if (wire === 0) {
      out.push(kind === 'sint' ? this.sint() : kind === 'int' ? this.int() : this.varint());
    } else {
      throw new PbfError(`bad wire type ${wire} for repeated scalar`);
    }
    return out;
  }
}
