import template from './plaquinha-expositor-template.json' with {type: 'json'};
import bambuProject from './plaquinha-bambu-project-settings.json' with {type: 'json'};
import {xmlMesh,zip} from './three-mf-archive.mjs';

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
    for (const vertex of mesh.v) v.push(vertex);
    for (const triangle of mesh.t) t.push(triangle.map(index => index + offset));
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

export function textMesh(bitmap, width, height, {inverse = false, front = -3.8, back = -3.2} = {}) {
  if (bitmap.length !== width * height) throw Error('Dimensões do texto inválidas.');
  const v = [], t = [], pitch = 52 / width, index = new Map();
  // A face legível aponta para -Z; nesse lado o eixo X é visto ao contrário.
  const filled = (x, y) => x >= 0 && x < width && y >= 0 && y < height && (bitmap[y * width + width - 1 - x] > 127) !== inverse;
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
    t.push([ids[0], ids[2], ids[1]], [ids[0], ids[3], ids[2]]);
  };
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    if (!filled(x, y)) continue;
    const x0 = (x - width / 2) * pitch, x1 = x0 + pitch;
    const y1 = (height / 2 - y) * pitch, y0 = y1 - pitch;
    face([x0, y0, front], [x1, y0, front], [x1, y1, front], [x0, y1, front], x, y);
    face([x0, y0, back], [x0, y1, back], [x1, y1, back], [x1, y0, back], x, y);
    if (!filled(x - 1, y)) face([x0, y0, front], [x0, y1, front], [x0, y1, back], [x0, y0, back], x, y);
    if (!filled(x + 1, y)) face([x1, y0, front], [x1, y0, back], [x1, y1, back], [x1, y1, front], x, y);
    if (!filled(x, y - 1)) face([x0, y1, front], [x1, y1, front], [x1, y1, back], [x0, y1, back], x, y);
    if (!filled(x, y + 1)) face([x0, y0, front], [x0, y0, back], [x1, y0, back], [x1, y0, front], x, y);
  }
  return {v, t};
}

function innerBorderLoop() {
  const vertices = template.border.v, edges = new Map();
  for (const triangle of template.border.t) {
    if (!triangle.every(i => Math.abs(vertices[i][2] + 3.8) < 0.0001)) continue;
    for (const [a, b] of [[triangle[0], triangle[1]], [triangle[1], triangle[2]], [triangle[2], triangle[0]]]) {
      const key = [a, b].sort((x, y) => x - y).join(',');
      edges.set(key, {a, b, count: (edges.get(key)?.count || 0) + 1});
    }
  }
  const neighbors = new Map();
  for (const {a, b, count} of edges.values()) if (count === 1) {
    if (!neighbors.has(a)) neighbors.set(a, []);
    if (!neighbors.has(b)) neighbors.set(b, []);
    neighbors.get(a).push(b); neighbors.get(b).push(a);
  }
  const loops = [], visited = new Set();
  for (const start of neighbors.keys()) {
    if (visited.has(start)) continue;
    const loop = []; let current = start, previous = null;
    do {
      loop.push(current); visited.add(current);
      const next = neighbors.get(current).find(i => i !== previous);
      previous = current; current = next;
    } while (current !== start && loop.length <= neighbors.size);
    loops.push(loop.map(i => vertices[i].slice(0, 2)));
  }
  return loops.sort((a, b) => Math.max(...a.map(p => Math.abs(p[0]))) - Math.max(...b.map(p => Math.abs(p[0]))))[0];
}

function navyBorderInset() {
  const outside = innerBorderLoop();
  const inside = outside.map(([x, y]) => {
    const scale = Math.min(26 / Math.abs(x || 1), 5 / Math.abs(y || 1));
    return [x * scale, y * scale];
  });
  const v = [], t = [], n = outside.length, front = -3.8, back = -3.2;
  for (const loop of [outside, inside]) for (const z of [front, back]) for (const [x, y] of loop) v.push([x, y, z]);
  const area = outside.reduce((sum, [x, y], i) => sum + x * outside[(i + 1) % n][1] - outside[(i + 1) % n][0] * y, 0);
  const tri = (a, b, c) => t.push(area > 0 ? [c, b, a] : [a, b, c]);
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    tri(i, j, 2*n+j); tri(i, 2*n+j, 2*n+i);
    tri(n+i, 3*n+j, n+j); tri(n+i, 3*n+i, 3*n+j);
    tri(i, n+i, n+j); tri(i, n+j, j);
    tri(2*n+i, 2*n+j, 3*n+j); tri(2*n+i, 3*n+j, 3*n+i);
  }
  return {v, t};
}

export function buildPlaquinha3mf(bitmap, width, height, name) {
  if (width !== 520 || height !== 100) throw Error('Dimensões da plaquinha inválidas.');
  const base = merge([tightenPins(template.base), navyBorderInset(), textMesh(bitmap, width, height, {inverse: true})]);
  const gold = merge([template.border, textMesh(bitmap, width, height)]);
  const cleanName = name.replace(/[<>&"']/g, '');
  const model = `<?xml version="1.0" encoding="UTF-8"?><model xmlns="http://schemas.microsoft.com/3dmanufacturing/core/2015/02" xmlns:BambuStudio="http://schemas.bambulab.com/package/2021" unit="millimeter"><metadata name="Application">BambuStudio-02.09.01.70</metadata><metadata name="BambuStudio:3mfVersion">1</metadata><metadata name="Title">Plaquinha Click Sanctis - ${cleanName}</metadata><resources><object id="1100" type="model">${xmlMesh(base)}</object><object id="1101" type="model">${xmlMesh(gold)}</object><object id="10" type="model" name="${cleanName}"><components><component objectid="1100"/><component objectid="1101"/></components></object></resources><build><item objectid="10" transform="1 0 0 0 1 0 0 0 1 128 128 3.8" printable="1"/></build></model>`;
  const config = `<config><object id="10"><metadata key="name" value="${cleanName}"/><metadata key="extruder" value="3"/><metadata key="enable_support" value="0"/><metadata key="brim_type" value="no_brim"/><metadata face_count="${base.t.length + gold.t.length}"/><part id="1100" subtype="normal_part"><metadata key="name" value="${cleanName} - Azul-marinho"/><metadata key="extruder" value="3"/><mesh_stat face_count="${base.t.length}" edges_fixed="0" degenerate_facets="0" facets_removed="0" facets_reversed="0" backwards_edges="0"/></part><part id="1101" subtype="normal_part"><metadata key="name" value="${cleanName} - Dourado"/><metadata key="extruder" value="2"/><mesh_stat face_count="${gold.t.length}" edges_fixed="0" degenerate_facets="0" facets_removed="0" facets_reversed="0" backwards_edges="0"/></part></object><plate><metadata key="plater_id" value="1"/><metadata key="plater_name" value="Plaquinha Click Sanctis"/><metadata key="locked" value="false"/><metadata key="print_sequence" value="by layer"/><model_instance><metadata key="object_id" value="10"/><metadata key="instance_id" value="0"/><metadata key="identify_id" value="210"/></model_instance></plate><assemble><assemble_item object_id="10" instance_id="0" transform="1 0 0 0 1 0 0 0 1 128 128 3.8" offset="0 0 0"/></assemble></config>`;
  return zip([
    ['[Content_Types].xml', '<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="model" ContentType="application/vnd.ms-package.3dmanufacturing-3dmodel+xml"/><Default Extension="config" ContentType="application/octet-stream"/></Types>'],
    ['_rels/.rels', '<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Target="/3D/3dmodel.model" Id="rel0" Type="http://schemas.microsoft.com/3dmanufacturing/2013/01/3dmodel"/></Relationships>'],
    ['3D/3dmodel.model', model],
    ['Metadata/model_settings.config', config],
    ['Metadata/project_settings.config', JSON.stringify(bambuProject)],
  ]);
}
