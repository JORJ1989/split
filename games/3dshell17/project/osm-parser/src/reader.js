import { open } from 'node:fs/promises';
import { scanBlobs, readBlob } from './blobs.js';
import { decodeHeader, decodeBlock, KIND_NODE, KIND_WAY, KIND_RELATION } from './decode.js';
import { PbfError } from './errors.js';

const KIND_BY_NAME = { node: KIND_NODE, way: KIND_WAY, relation: KIND_RELATION };

export class OsmPbfReader {
  constructor(path, { concurrency = 4 } = {}) {
    this.path = path;
    this.concurrency = Math.max(1, concurrency);
    this.header = null;
    this.index = null; // data blob frames; `kinds` is filled in after a blob's first decode
  }

  async open() {
    if (this.index) return this;
    const index = [];
    let headerBlob = null;
    for await (const blob of scanBlobs(this.path)) {
      if (blob.type === 'OSMHeader') {
        if (headerBlob || index.length) throw new PbfError('unexpected extra OSMHeader', { offset: blob.offset });
        headerBlob = blob;
      } else if (blob.type === 'OSMData') {
        if (!headerBlob) throw new PbfError('OSMData before OSMHeader', { offset: blob.offset });
        index.push(blob);
      } // unknown blob types must be skipped, per the specification
    }
    if (!headerBlob) throw new PbfError('no OSMHeader blob: file is empty or not OSM PBF');
    const handle = await open(this.path, 'r');
    try {
      this.header = decodeHeader(await readBlob(handle, headerBlob));
    } finally {
      await handle.close();
    }
    this.index = index;
    return this;
  }

  /**
   * Iterate decoded blocks in file order. Decompression of upcoming blobs runs on
   * libuv's thread pool while the current block is decoded.
   */
  async *blocks({ types = ['node', 'way', 'relation'], metadata = false, onProgress, skip } = {}) {
    await this.open();
    const want = types.reduce((mask, t) => {
      if (!KIND_BY_NAME[t]) throw new TypeError(`unknown element type "${t}"`);
      return mask | KIND_BY_NAME[t];
    }, 0);
    const todo = this.index.filter((b) => (b.kinds === undefined || b.kinds & want) && !skip?.(b));
    const handle = await open(this.path, 'r');
    const pending = [];
    try {
      let next = 0;
      for (let i = 0; i < todo.length; i++) {
        while (next < todo.length && next < i + this.concurrency) {
          const p = readBlob(handle, todo[next++]);
          p.catch(() => {}); // surfaced when awaited below
          pending.push(p);
        }
        const blob = todo[i];
        const buf = await pending.shift();
        let block;
        try {
          block = decodeBlock(buf, { want, metadata });
        } catch (err) {
          throw new PbfError(`blob #${blob.index}: ${err.message}`, { offset: blob.offset, cause: err });
        }
        blob.kinds = block.kinds;
        onProgress?.((i + 1) / todo.length);
        block.blob = blob; // lets callers attach their own per-blob notes for later reads
        if (block.kinds & want) yield block;
      }
    } finally {
      await Promise.allSettled(pending);
      await handle.close();
    }
  }

  /** Convenience per-element iteration (slower than blocks()). */
  async *elements(options) {
    for await (const { nodes, ways, relations } of this.blocks(options)) {
      for (let i = 0; i < nodes.ids.length; i++) {
        const node = { type: 'node', id: nodes.ids[i], lat: nodes.lats[i], lon: nodes.lons[i], tags: nodes.tags[i] ?? Object.create(null) };
        if (nodes.info) node.info = nodes.info[i];
        yield node;
      }
      yield* ways;
      yield* relations;
    }
  }
}
