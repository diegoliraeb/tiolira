import {deflateRawSync} from 'node:zlib';

const encoder = new TextEncoder();

export function xmlMesh({v, t}) {
  return `<mesh><vertices>${v.map(([x, y, z]) => `<vertex x="${x}" y="${y}" z="${z}"/>`).join('')}</vertices><triangles>${t.map(([a, b, c]) => `<triangle v1="${a}" v2="${b}" v3="${c}"/>`).join('')}</triangles></mesh>`;
}

function crc32(bytes) {
  let value = 0xffffffff;
  for (const byte of bytes) {
    value ^= byte;
    for (let i = 0; i < 8; i++) value = (value >>> 1) ^ (value & 1 ? 0xedb88320 : 0);
  }
  return (value ^ 0xffffffff) >>> 0;
}

export function zip(files) {
  const parts = [], directory = [];
  let offset = 0;
  for (const [path, content] of files) {
    const name = encoder.encode(path), bytes = encoder.encode(content), compressed = deflateRawSync(bytes), crc = crc32(bytes);
    const local = new Uint8Array(30 + name.length), head = new DataView(local.buffer);
    head.setUint32(0, 0x04034b50, true); head.setUint16(4, 20, true); head.setUint16(8, 8, true); head.setUint32(14, crc, true);
    head.setUint32(18, compressed.length, true); head.setUint32(22, bytes.length, true); head.setUint16(26, name.length, true);
    local.set(name, 30); parts.push(local, compressed);
    directory.push({name, bytes, compressed, crc, offset}); offset += local.length + compressed.length;
  }
  const dirOffset = offset;
  for (const file of directory) {
    const central = new Uint8Array(46 + file.name.length), head = new DataView(central.buffer);
    head.setUint32(0, 0x02014b50, true); head.setUint16(4, 20, true); head.setUint16(6, 20, true); head.setUint16(10, 8, true);
    head.setUint32(16, file.crc, true); head.setUint32(20, file.compressed.length, true);
    head.setUint32(24, file.bytes.length, true); head.setUint16(28, file.name.length, true);
    head.setUint32(42, file.offset, true); central.set(file.name, 46);
    parts.push(central); offset += central.length;
  }
  const end = new Uint8Array(22), head = new DataView(end.buffer);
  head.setUint32(0, 0x06054b50, true); head.setUint16(8, directory.length, true);
  head.setUint16(10, directory.length, true); head.setUint32(12, offset - dirOffset, true);
  head.setUint32(16, dirOffset, true); parts.push(end);
  const result = new Uint8Array(offset + end.length);
  let cursor = 0; for (const part of parts) { result.set(part, cursor); cursor += part.length; }
  return result;
}
