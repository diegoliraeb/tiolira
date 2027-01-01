import template from './plaquinha-expositor-template.json' with {type: 'json'};

const encoder = new TextEncoder();

function prism(width, height, depth, radius, front) {
  const outline = [];
  for (const [cx, cy, start] of [
    [width / 2 - radius, height / 2 - radius, 0],
    [-width / 2 + radius, height / 2 - radius, 90],
    [-width / 2 + radius, -height / 2 + radius, 180],
    [width / 2 - radius, -height / 2 + radius, 270],
  ]) {
    for (let i = 0; i <= 6; i++) {
      const angle = (start + i * 15) * Math.PI / 180;
      outline.push([cx + radius * Math.cos(angle), cy + radius * Math.sin(angle)]);
    }
  }
  const count = outline.length;
  const v = [...outline.map(([x, y]) => [x, y, front]), ...outline.map(([x, y]) => [x, y, front + depth])];
  const t = [];
  for (let i = 1; i < count - 1; i++) { t.push([0, i + 1, i], [count, count + i, count + i + 1]); }
  for (let i = 0; i < count; i++) {
    const j = (i + 1) % count;
    t.push([i, j, count + j], [i, count + j, count + i]);
  }
  return {v, t};
}

function merge(meshes) {
  const v = [], t = [];
  for (const mesh of meshes) {
    const offset = v.length;
    v.push(...mesh.v);
    t.push(...mesh.t.map(triangle => triangle.map(index => index + offset)));
  }
  return {v, t};
}

function tightenPins(mesh) {
  return {
    ...mesh,
    v: mesh.v.map(([x, y, z]) => {
      if (z < 2.9 || Math.abs(x) < 15) return [x, y, z];
      const center = x < 0 ? -19 : 19;
      const radius = Math.hypot(x - center, y);
      if (radius < 0.1 || radius > 2.3) return [x, y, z];
      const scale = (radius + 0.15) / radius;
      return [+(center + (x - center) * scale).toFixed(4), +(y * scale).toFixed(4), z];
    }),
  };
}

export function textMesh(bitmap, width, height) {
  if (bitmap.length !== width * height) throw Error('Dimensões do texto inválidas.');
  const v = [], t = [], pitch = 0.18, index = new Map();
  const filled = (x, y) => x >= 0 && x < width && y >= 0 && y < height && bitmap[y * width + x] > 127;
  const vertex = (point, pixelX, pixelY) => {
    const rounded = point.map(value => Math.round(value * 10000) / 10000);
    const cornerX = Math.round(point[0] / pitch + width / 2);
    const cornerY = Math.round(height / 2 - point[1] / pitch);
    const nw = filled(cornerX - 1, cornerY - 1);
    const ne = filled(cornerX, cornerY - 1);
    const sw = filled(cornerX - 1, cornerY);
    const se = filled(cornerX, cornerY);
    // Pixels que só se tocam pela quina precisam de vértices separados;
    // um mesmo vértice 3D nas duas partes cria arestas não-manifold.
    const diagonal = (nw && se && !ne && !sw) || (ne && sw && !nw && !se);
    const key = rounded.join(',') + (diagonal ? `:${pixelX},${pixelY}` : '');
    if (!index.has(key)) { index.set(key, v.length); v.push(rounded); }
    return index.get(key);
  };
  const face = (a, b, c, d, pixelX, pixelY) => {
    const ids = [a, b, c, d].map(point => vertex(point, pixelX, pixelY));
    t.push([ids[0], ids[1], ids[2]], [ids[0], ids[2], ids[3]]);
  };
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    if (!filled(x, y)) continue;
    const x0 = (x - width / 2) * pitch, x1 = x0 + pitch;
    const y1 = (height / 2 - y) * pitch, y0 = y1 - pitch;
    const back = -4.0, front = -4.6;
    face([x0, y0, front], [x1, y0, front], [x1, y1, front], [x0, y1, front], x, y);
    face([x0, y0, back], [x0, y1, back], [x1, y1, back], [x1, y0, back], x, y);
    if (!filled(x - 1, y)) face([x0, y0, front], [x0, y1, front], [x0, y1, back], [x0, y0, back], x, y);
    if (!filled(x + 1, y)) face([x1, y0, front], [x1, y0, back], [x1, y1, back], [x1, y1, front], x, y);
    if (!filled(x, y - 1)) face([x0, y1, front], [x1, y1, front], [x1, y1, back], [x0, y1, back], x, y);
    if (!filled(x, y + 1)) face([x0, y0, front], [x0, y0, back], [x1, y0, back], [x1, y0, front], x, y);
  }
  return {v, t};
}

function xmlMesh({v, t}) {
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

function zip(files) {
  const parts = [], directory = [];
  let offset = 0;
  for (const [path, content] of files) {
    const name = encoder.encode(path), bytes = encoder.encode(content), crc = crc32(bytes);
    const local = new Uint8Array(30 + name.length), head = new DataView(local.buffer);
    head.setUint32(0, 0x04034b50, true); head.setUint16(4, 20, true); head.setUint32(14, crc, true);
    head.setUint32(18, bytes.length, true); head.setUint32(22, bytes.length, true); head.setUint16(26, name.length, true);
    local.set(name, 30); parts.push(local, bytes);
    directory.push({name, bytes, crc, offset}); offset += local.length + bytes.length;
  }
  const dirOffset = offset;
  for (const file of directory) {
    const central = new Uint8Array(46 + file.name.length), head = new DataView(central.buffer);
    head.setUint32(0, 0x02014b50, true); head.setUint16(4, 20, true); head.setUint16(6, 20, true);
    head.setUint32(16, file.crc, true); head.setUint32(20, file.bytes.length, true);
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

export function buildPlaquinha3mf(bitmap, width, height, name) {
  const base = merge([tightenPins(template.base), prism(57, 13.4, 0.2, 1.2, -4.0)]);
  const border = {v: template.border.v.map(([x, y, z]) => [x, y, z - 0.8]), t: template.border.t};
  const gold = merge([border, textMesh(bitmap, width, height)]);
  const model = `<?xml version="1.0" encoding="UTF-8"?><model xmlns="http://schemas.microsoft.com/3dmanufacturing/core/2015/02" unit="millimeter" xml:lang="pt-BR"><metadata name="Title">Plaquinha Click Sanctis - ${name.replace(/[<>&"']/g, '')}</metadata><metadata name="Designer">Tio Lira</metadata><resources><basematerials id="1"><base name="Azul marinho" displaycolor="#173451"/><base name="Dourado" displaycolor="#D8A84C"/></basematerials><object id="2" type="model" pid="1" pindex="0">${xmlMesh(base)}</object><object id="3" type="model" pid="1" pindex="1">${xmlMesh(gold)}</object></resources><build><item objectid="2" transform="1 0 0 0 1 0 0 0 1 30 8 4.6"/><item objectid="3" transform="1 0 0 0 1 0 0 0 1 30 8 4.6"/></build></model>`;
  return zip([
    ['[Content_Types].xml', '<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="model" ContentType="application/vnd.ms-package.3dmanufacturing-3dmodel+xml"/></Types>'],
    ['_rels/.rels', '<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Target="/3D/3dmodel.model" Id="rel0" Type="http://schemas.microsoft.com/3dmanufacturing/2013/01/3dmodel"/></Relationships>'],
    ['3D/3dmodel.model', model],
  ]);
}
