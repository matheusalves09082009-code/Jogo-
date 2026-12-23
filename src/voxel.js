// Pixel art 3D: transforma cada osso do boneco em um bloco de cubinhos (voxels) coloridos.
import * as THREE from '../vendor/three.module.min.js';

// Ossos com detalhe miúdo usam cubos menores.
const FINO = { head: .58, handR: .72, handL: .72, neck: .72 };
const C = new THREE.Color(), DIR = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];

// A superfície é recuada quase meio cubo para o boneco não engordar.
export function voxelGeometry(rig, tam) {
  const { p, n: no, c, b, m } = rig, P = [], N = [], K = [], I = [], X = [];
  for (let osso = 0; osso < rig.bones.length; osso++) {
    const v = tam * (FINO[rig.bones[osso][0]] || 1), cel = new Map(), pal = [], ids = new Map(), lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
    // 1. marca os cubos tocados por cada triângulo; o que foi desenhado por último fica por cima
    for (let t = 0; t < b.length; t += 3) {
      if (b[t] !== osso) continue; const k = t * 3, ck = c[k] + ',' + c[k + 1] + ',' + c[k + 2] + ',' + m[t]; let id = ids.get(ck); if (id == null) { ids.set(ck, id = pal.length); pal.push([c[k], c[k + 1], c[k + 2], m[t]]); }
      const r0 = v * .4, ax = p[k] - no[k] * r0, ay = p[k + 1] - no[k + 1] * r0, az = p[k + 2] - no[k + 2] * r0, ux = p[k + 3] - no[k + 3] * r0 - ax, uy = p[k + 4] - no[k + 4] * r0 - ay, uz = p[k + 5] - no[k + 5] * r0 - az, wx = p[k + 6] - no[k + 6] * r0 - ax, wy = p[k + 7] - no[k + 7] * r0 - ay, wz = p[k + 8] - no[k + 8] * r0 - az;
      const n = Math.max(1, Math.ceil(Math.max(Math.hypot(ux, uy, uz), Math.hypot(wx, wy, wz), Math.hypot(ux - wx, uy - wy, uz - wz)) / (v * .55)));
      for (let i = 0; i <= n; i++) for (let j = 0; j <= n - i; j++) { const s = i / n, r = j / n, x = Math.round((ax + ux * s + wx * r) / v), y = Math.round((ay + uy * s + wy * r) / v), z = Math.round((az + uz * s + wz * r) / v); cel.set((x + 512) * 1048576 + (y + 512) * 1024 + z + 512, id); if (x < lo[0]) lo[0] = x; if (y < lo[1]) lo[1] = y; if (z < lo[2]) lo[2] = z; if (x > hi[0]) hi[0] = x; if (y > hi[1]) hi[1] = y; if (z > hi[2]) hi[2] = z; }
    }
    if (!cel.size) continue;
    // 2. grade com borda vazia; inunda por fora para descobrir o que é interior
    const d = [0, 1, 2].map(i => hi[i] - lo[i] + 3), at = (x, y, z) => (x * d[1] + y) * d[2] + z, g = new Int16Array(d[0] * d[1] * d[2]);
    for (const [k, id] of cel) g[at(Math.floor(k / 1048576) - 512 - lo[0] + 1, (Math.floor(k / 1024) & 1023) - 512 - lo[1] + 1, (k & 1023) - 512 - lo[2] + 1)] = id + 1;
    // rosto pintado à mão: [x, y, cor, material] no cubo mais à frente de cada coluna
    if (rig.rosto && rig.bones[osso][0] === 'head') for (const [x, y, hex, mt] of rig.rosto) {
      const i = x - lo[0] + 1, j = y - lo[1] + 1; if (i < 1 || j < 1 || i > d[0] - 2 || j > d[1] - 2) continue; C.set(hex); const ck = hex + ',' + mt; let id = ids.get(ck); if (id == null) { ids.set(ck, id = pal.length); pal.push([C.r, C.g, C.b, mt]); }
      for (let l = d[2] - 2; l > 0; l--) if (g[at(i, j, l)]) { g[at(i, j, l)] = id + 1; break; }
    }
    const q = [0]; g[0] = -1; while (q.length) { const k = q.pop(), z = k % d[2], y = Math.floor(k / d[2]) % d[1], x = Math.floor(k / d[2] / d[1]); for (const [a, e, f] of DIR) { const i = x + a, j = y + e, l = z + f; if (i < 0 || j < 0 || l < 0 || i >= d[0] || j >= d[1] || l >= d[2]) continue; const o = at(i, j, l); if (!g[o]) { g[o] = -1; q.push(o); } } }
    // 3. faces externas, juntando vizinhas da mesma cor em retângulos
    for (const D of DIR) {
      const e = D[0] ? 0 : D[1] ? 1 : 2, s = D[e], u = (e + 1) % 3, w = (e + 2) % 3, mask = new Int16Array(d[u] * d[w]), o = [0, 0, 0];
      for (let n = 1; n < d[e] - 1; n++) {
        o[e] = n; for (let j = 0; j < d[w]; j++) for (let i = 0; i < d[u]; i++) { o[u] = i; o[w] = j; const k = at(...o), id = g[k]; if (id > 0) { o[e] = n + s; mask[j * d[u] + i] = g[at(...o)] === -1 ? id : 0; o[e] = n; } else mask[j * d[u] + i] = 0; }
        for (let j = 0; j < d[w]; j++) for (let i = 0; i < d[u];) {
          const id = mask[j * d[u] + i]; if (!id) { i++; continue; } let a = 1, h = 1; while (i + a < d[u] && mask[j * d[u] + i + a] === id) a++;
          out: while (j + h < d[w]) { for (let k = 0; k < a; k++) if (mask[(j + h) * d[u] + i + k] !== id) break out; h++; } for (let y = 0; y < h; y++) mask.fill(0, (j + y) * d[u] + i, (j + y) * d[u] + i + a);
          const cor = pal[id - 1], base = P.length / 3, put = (x, y) => { const r = [0, 0, 0]; r[e] = n + s * .5; r[u] = x - .5; r[w] = y - .5; for (let k = 0; k < 3; k++) { const l = r[k] + lo[k] - 1; P.push(l * v); N.push(D[k]); } K.push(cor[0], cor[1], cor[2]); I.push(osso, cor[3], v); };
          put(i, j); put(i + a, j); put(i + a, j + h); put(i, j + h); s > 0 ? X.push(base, base + 1, base + 2, base, base + 2, base + 3) : X.push(base, base + 2, base + 1, base, base + 3, base + 2); i += a;
        }
      }
    }
  }
  const G = new THREE.BufferGeometry(), f = (k, a) => G.setAttribute(k, new THREE.Float32BufferAttribute(a, 3)); f('position', P); f('normal', N); f('color', K); f('aI', I); G.setIndex(X); G.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1, 0), 3); return G;
}
