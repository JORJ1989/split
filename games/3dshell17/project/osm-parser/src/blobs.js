// File framing: [4-byte BE header length][BlobHeader][Blob] repeated.
import { open } from 'node:fs/promises';
import { promisify } from 'node:util';
import zlib from 'node:zlib';
import { Reader } from './protobuf.js';
import { PbfError } from './errors.js';

const MAX_HEADER_SIZE = 64 * 1024;
const MAX_BLOB_SIZE = 32 * 1024 * 1024; // limit from the OSM PBF specification

const inflate = promisify(zlib.inflate);
const zstd = zlib.zstdDecompress ? promisify(zlib.zstdDecompress) : null;

async function readExact(handle, length, position) {
  const buf = Buffer.allocUnsafe(length);
  let done = 0;
  while (done < length) {
    const { bytesRead } = await handle.read(buf, done, length - done, position + done);
    if (bytesRead === 0) throw new PbfError('unexpected end of file (truncated?)', { offset: position + done });
    done += bytesRead;
  }
  return buf;
}

function parseBlobHeader(buf) {
  const r = new Reader(buf);
  let type = null;
  let size = null;
  while (r.more) {
    const k = r.key();
    if (k === 0x0a) type = r.string();
    else if (k === 0x18) size = r.int();
    else r.skip(k & 7);
  }
  if (type === null || size === null) throw new PbfError('BlobHeader lacks type or datasize');
  return { type, size };
}

/** Walk the file's blob frames without reading or decompressing the payloads. */
export async function* scanBlobs(path) {
  const handle = await open(path, 'r');
  try {
    const { size: fileSize } = await handle.stat();
    let offset = 0;
    let index = 0;
    while (offset < fileSize) {
      if (offset + 4 > fileSize) throw new PbfError('truncated blob header length', { offset });
      const headerLength = (await readExact(handle, 4, offset)).readUInt32BE(0);
      if (headerLength === 0 || headerLength > MAX_HEADER_SIZE) {
        throw new PbfError(`invalid BlobHeader length ${headerLength}; not an OSM PBF file or corrupted`, { offset });
      }
      let header;
      try {
        header = parseBlobHeader(await readExact(handle, headerLength, offset + 4));
      } catch (err) {
        throw new PbfError(`bad BlobHeader: ${err.message}`, { offset, cause: err });
      }
      const dataOffset = offset + 4 + headerLength;
      if (header.size < 0 || header.size > MAX_BLOB_SIZE) {
        throw new PbfError(`invalid blob size ${header.size}`, { offset });
      }
      if (dataOffset + header.size > fileSize) throw new PbfError('blob extends past end of file (truncated?)', { offset });
      yield { index: index++, offset, type: header.type, dataOffset, size: header.size };
      offset = dataOffset + header.size;
    }
  } finally {
    await handle.close();
  }
}

const UNSUPPORTED = { 4: 'lzma', 5: 'bzip2', 6: 'lz4' };

/** Read one blob and return its decompressed payload. */
export async function readBlob(handle, blob) {
  try {
    const r = new Reader(await readExact(handle, blob.size, blob.dataOffset));
    let rawSize = null;
    let data = null;
    let codec = null;
    while (r.more) {
      const k = r.key();
      const field = k >>> 3;
      if (field === 2 && (k & 7) === 0) rawSize = r.int();
      else if ((k & 7) === 2 && field >= 1 && field <= 7 && field !== 2) { codec = field; data = r.bytes(); }
      else r.skip(k & 7);
    }
    if (data === null) throw new PbfError('blob has no data');
    if (rawSize !== null && (rawSize < 0 || rawSize > MAX_BLOB_SIZE)) throw new PbfError(`invalid raw_size ${rawSize}`);

    let out;
    const options = { maxOutputLength: MAX_BLOB_SIZE };
    if (codec === 1) out = data;
    else if (codec === 3) out = await inflate(data, options);
    else if (codec === 7 && zstd) out = await zstd(data, options);
    else throw new PbfError(`unsupported blob compression: ${UNSUPPORTED[codec] ?? 'zstd (needs Node 22.15+)'}`);

    if (rawSize !== null && out.length !== rawSize) {
      throw new PbfError(`decompressed size ${out.length} does not match raw_size ${rawSize}`);
    }
    return out;
  } catch (err) {
    throw new PbfError(`blob #${blob.index}: ${err.message}`, { offset: blob.offset, cause: err });
  }
}
