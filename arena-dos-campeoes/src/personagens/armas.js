// Armas e escudos como objetos próprios, presos às mãos. Lâminas apontam para +z.
import * as T from 'three';
import { loft, tubo, bloco, recorte, deformar } from '../grafico/geometria.js';
import { A, M, emblemaGeo } from './partes.js';
import { Superficie } from './superficie.js';

/** Junta peças coloridas em uma malha. Com `mats.unico` usa o material dos personagens; sem ele, uma malha por tipo. */
export class Peca {
  constructor() { this.l = []; }
  add(tipo, geo, cor, m) { if (m) geo.applyMatrix4(m); this.l.push([tipo, geo.index ? geo.toNonIndexed() : geo, new T.Color(cor)]); return this; }
  construir(mats) {
    const g = new T.Group(); if (mats.unico) { const s = new Superficie(); for (const [t, b, c] of this.l) s.por(t, b.attributes.position.array, () => c); g.add(new T.Mesh(s.geometria({ cel: 0.022, forca: 0.5 }), mats.unico)); return g; }
    const m = new Map(); for (const [t, b, c] of this.l) { if (!m.has(t)) m.set(t, { p: [], c: [] }); const o = m.get(t), P = b.attributes.position.array; for (let i = 0; i < P.length; i += 3) { o.p.push(P[i], P[i + 1], P[i + 2]); o.c.push(c.r, c.g, c.b); } }
    for (const [t, o] of m) { const b = new T.BufferGeometry(); b.setAttribute('position', new T.Float32BufferAttribute(o.p, 3)); b.setAttribute('color', new T.Float32BufferAttribute(o.c, 3)); b.computeVertexNormals(); g.add(new T.Mesh(b, mats[t] || mats.pano)); }
    return g;
  }
}

/** Espada longa de lâmina larga. y vira z (comprimento) e a largura fica em y. */
export function espadaLonga(mats, { aco = 0xc2cbdd, ouro = 0xd9983a, couro = 0x4a1d1a, gema = 0xd01f2f, compr = 0.98, larg = 1.5 } = {}) {
  const p = new Peca(), dz = M(0, 0, 0, Math.PI / 2, 0, 0).multiply(M(0, 0, 0, 0, Math.PI / 2, 0)), L = compr, y0 = 0.075, w = larg;
  // corpo da lâmina com ricasso, fio alargando e ponta em bisel
  p.add('metal', loft([A(y0, 0.026 * w, 0.01), A(y0 + 0.06, 0.026 * w, 0.01), A(y0 + 0.085, 0.034 * w, 0.0085), A(y0 + 0.13, 0.031 * w, 0.0085), A(y0 + L * 0.6, 0.0325 * w, 0.0075), A(y0 + L * 0.82, 0.03 * w, 0.006), A(y0 + L, 0.001, 0.001)], { lados: 4 }), aco, dz);
  p.add('metal', loft([A(y0 + 0.02, 0.011 * w, 0.012), A(y0 + L * 0.58, 0.008 * w, 0.0092), A(y0 + L * 0.66, 0.001, 0.007)], { lados: 4 }), 0x3c4358, dz);
  // guarda em asas
  p.add('metal', tubo([[-0.165, y0 + 0.05, 0], [-0.12, y0 + 0.008, 0], [-0.06, y0 - 0.006, 0], [0, y0 - 0.01, 0], [0.06, y0 - 0.006, 0], [0.12, y0 + 0.008, 0], [0.165, y0 + 0.05, 0]], [0.003, 0.013, 0.017, 0.023, 0.017, 0.013, 0.003], 6, 0.8), ouro, dz);
  p.add('metal', loft([A(y0 - 0.03, 0.02, 0.016), A(y0, 0.036, 0.022), A(y0 + 0.03, 0.03, 0.017), A(y0 + 0.062, 0.004, 0.011)], { lados: 6 }), ouro, dz);
  for (const s of [1, -1]) p.add('metal', new T.OctahedronGeometry(0.017), gema, dz.clone().multiply(M(0, y0 + 0.004, s * 0.021, 0, 0, 0, [1, 1.35, 0.5])));
  p.add('couro', loft([-0.115, -0.09, -0.06, -0.03, 0.0, 0.03, 0.06].map((y, i) => A(y, i % 2 ? 0.0168 : 0.0145)), { lados: 8 }), couro, dz);
  p.add('metal', loft([A(-0.17, 0.006), A(-0.158, 0.024), A(-0.14, 0.029), A(-0.12, 0.018)], { lados: 8 }), ouro, dz);
  return p.construir(mats);
}

const HEATER = [[-0.25, 0.33], [-0.12, 0.345], [0, 0.375], [0.12, 0.345], [0.25, 0.33], [0.262, 0.1], [0.235, -0.1], [0.165, -0.27], [0, -0.43], [-0.165, -0.27], [-0.235, -0.1], [-0.262, 0.1]];
export function escudo(mats, { campo = 0x8c1420, aro = 0x77829c, ouro = 0xd9983a, emblema = 'lobo' } = {}) {
  const p = new Peca(), curva = (g) => deformar(g, (v) => { v.z -= v.x * v.x * 1.15 + v.y * v.y * 0.1; });
  const esc = (k) => HEATER.map(([x, y]) => [x * k, (y + 0.02) * k - 0.02]);
  // subdivide a largura para a peça realmente curvar
  const placa = (k, prof, z) => {
    const pts = esc(k), g = [], n = 8, corte = (x) => { const ys = []; for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; if ((a[0] - x) * (b[0] - x) <= 0 && a[0] !== b[0]) ys.push(a[1] + ((x - a[0]) / (b[0] - a[0])) * (b[1] - a[1])); } return [Math.min(...ys), Math.max(...ys)]; };
    const W = 0.249 * k, P = [], I = [];
    for (let i = 0; i <= n; i++) { const x = -W + (2 * W * i) / n, [a, b] = corte(x), mid = (a + b) / 2 + 0.06; for (const y of [a, mid, b]) for (const zz of [z + prof, z]) P.push(x, y, zz + (zz > z ? (y === mid ? 0.012 : 0) : 0)); }
    const id = (i, l, f) => i * 6 + l * 2 + f, q = (a, b, c, d) => I.push(a, b, c, a, c, d);
    for (let i = 0; i < n; i++) { for (let l = 0; l < 2; l++) { q(id(i, l, 0), id(i + 1, l, 0), id(i + 1, l + 1, 0), id(i, l + 1, 0)); q(id(i + 1, l, 1), id(i, l, 1), id(i, l + 1, 1), id(i + 1, l + 1, 1)); } q(id(i, 0, 1), id(i + 1, 0, 1), id(i + 1, 0, 0), id(i, 0, 0)); q(id(i, 2, 0), id(i + 1, 2, 0), id(i + 1, 2, 1), id(i, 2, 1)); }
    for (let l = 0; l < 2; l++) { q(id(0, l, 1), id(0, l, 0), id(0, l + 1, 0), id(0, l + 1, 1)); q(id(n, l, 0), id(n, l, 1), id(n, l + 1, 1), id(n, l + 1, 0)); }
    const r = new T.BufferGeometry(); r.setAttribute('position', new T.Float32BufferAttribute(P, 3)); r.setIndex(I); return curva(r);
  };
  p.add('metal', placa(1, 0.022, -0.012), aro); p.add('metal', placa(0.925, 0.012, 0.0125), ouro); p.add('pano', placa(0.895, 0.014, 0.0135), campo);
  emblemaGeo(emblema, 0.3, 0.012).forEach((g) => p.add('metal', curva(deformar(g, (v) => { v.y += 0.03; v.z += 0.04; })), 0xe6ebf5));
  [[-0.215, 0.29], [0.215, 0.29], [-0.225, 0.08], [0.225, 0.08], [-0.17, -0.2], [0.17, -0.2], [0, -0.385], [0, 0.335]].forEach(([x, y]) => p.add('metal', new T.IcosahedronGeometry(0.013, 0), ouro, M(x, y, 0.014 - x * x * 1.15 - y * y * 0.1)));
  p.add('couro', bloco(0.05, 0.03, 0.03, 0.006), 0x3a2118, M(0, 0.02, -0.03)); 
  return p.construir(mats);
}

export function lanca(mats) {
  const p = new Peca(), dz = M(0, 0, 0, Math.PI / 2, 0, 0);
  p.add('pano', loft([A(-1.0, 0.014), A(1.05, 0.013)], { lados: 7 }), 0x5b3a22, dz);
  p.add('metal', loft([A(1.03, 0.022), A(1.1, 0.02), A(1.12, 0.05, 0.01), A(1.2, 0.055, 0.012), A(1.42, 0.001, 0.001)], { lados: 6 }), 0xc6cfdf, dz);
  p.add('metal', loft([A(-1.05, 0.004), A(-0.98, 0.018)], { lados: 6 }), 0x7d8698, dz);
  p.add('pano', tubo([[0.01, 1.02, 0.01], [0.05, 0.94, 0.02], [0.03, 0.8, 0.02]], [0.012, 0.03, 0.004], 5, 0.4), 0xa3182a, dz);
  return p.construir(mats);
}
export function martelo(mats) {
  const p = new Peca(), dz = M(0, 0, 0, Math.PI / 2, 0, 0);
  p.add('pano', loft([A(-0.1, 0.014), A(0.3, 0.013)], { lados: 7 }), 0x6b4529, dz);
  p.add('metal', bloco(0.07, 0.07, 0.17, 0.014), 0x80889a, dz.clone().multiply(M(0, 0.3, 0)));
  return p.construir(mats);
}
export function cajado(mats) {
  const p = new Peca(), dz = M(0, 0, 0, Math.PI / 2, 0, 0);
  p.add('pano', tubo([[0, -0.95, 0], [0.015, -0.4, 0.01], [-0.012, 0.2, 0], [0.01, 0.62, 0.01], [0.07, 0.8, 0], [0.02, 0.94, 0], [-0.06, 0.86, 0]], [0.015, 0.018, 0.017, 0.022, 0.02, 0.014, 0.005], 7), 0x5a4030, dz);
  p.add('brilho', new T.OctahedronGeometry(0.036), 0x8fe0ff, dz.clone().multiply(M(0, 0.84, 0, 0, 0, 0, [1, 1.5, 1])));
  return p.construir(mats);
}
