// Esqueleto humanoide e construtor de malha com pele (skinning) para todos os personagens.
// Convenção: personagem olha para +z; lado esquerdo dele = +x. Pose de repouso sem rotações.
import * as T from 'three';
import { suavizar, limitar } from '../nucleo/util.js';

export const OSSOS = [
  ['quadril', null, 0, 0.98, 0], ['coluna', 'quadril', 0, 1.1, 0], ['peito', 'coluna', 0, 1.27, 0],
  ['pescoco', 'peito', 0, 1.535, -0.012], ['cabeca', 'pescoco', 0, 1.6, 0],
  ['claviculaE', 'peito', 0.07, 1.47, 0], ['bracoE', 'claviculaE', 0.245, 1.45, -0.01], ['antebracoE', 'bracoE', 0.245, 1.17, -0.01], ['maoE', 'antebracoE', 0.245, 0.915, -0.005],
  ['claviculaD', 'peito', -0.07, 1.47, 0], ['bracoD', 'claviculaD', -0.245, 1.45, -0.01], ['antebracoD', 'bracoD', -0.245, 1.17, -0.01], ['maoD', 'antebracoD', -0.245, 0.915, -0.005],
  ['coxaE', 'quadril', 0.108, 0.94, 0], ['canelaE', 'coxaE', 0.108, 0.515, 0.004], ['peE', 'canelaE', 0.108, 0.1, -0.02],
  ['coxaD', 'quadril', -0.108, 0.94, 0], ['canelaD', 'coxaD', -0.108, 0.515, 0.004], ['peD', 'canelaD', -0.108, 0.1, -0.02],
];
export const INDICE = Object.fromEntries(OSSOS.map(([n], i) => [n, i]));
const POS = Object.fromEntries(OSSOS.map(([n, , x, y, z]) => [n, [x, y, z]]));
export const posOsso = (n) => POS[n];

// Peso suave na dobra: acima de y0 pertence a `a`, abaixo a `b`.
export const dobra = (a, b, y0, r = 0.05) => (v) => { const k = suavizar(y0 + r, y0 - r, v.y); return [[a, 1 - k], [b, k]]; };

// Tronco: distribui entre quadril, coluna e peito conforme a altura.
export const tronco = (v) => {
  if (v.y < 1.14) { const k = suavizar(1.02, 1.14, v.y); return [['quadril', 1 - k], ['coluna', k]]; }
  const k = suavizar(1.16, 1.32, v.y); return [['coluna', 1 - k], ['peito', k]];
};

/** Junta peças em malhas com pele, uma por material. */
export class Corpo {
  constructor() { this.mats = new Map(); this.transf = null; }
  /** ossos: nome de um osso (peça rígida) ou função(v) => [[osso, peso], ...] */
  add(mat, geo, ossos, cor, op = {}) {
    if (op.m) geo.applyMatrix4(op.m);
    if (op.suave) geo.computeVertexNormals();
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    if (!op.suave) g.computeVertexNormals();
    if (!this.mats.has(mat)) this.mats.set(mat, { p: [], n: [], c: [], si: [], sw: [] });
    const M = this.mats.get(mat), P = g.attributes.position, N = g.attributes.normal, v = new T.Vector3(), c = new T.Color(), base = new T.Color(cor), nr = new T.Vector3();
    for (let i = 0; i < P.count; i++) {
      v.fromBufferAttribute(P, i); nr.fromBufferAttribute(N, i);
      M.p.push(v.x, v.y, v.z); M.n.push(nr.x, nr.y, nr.z);
      c.copy(base);
      if (op.pintar) op.pintar(v, c, nr);
      // faces voltadas para baixo escurecem um pouco: oclusão barata
      const s = 0.8 + 0.2 * limitar(nr.y * 0.7 + 0.75); M.c.push(c.r * s, c.g * s, c.b * s);
      const w = typeof ossos === 'string' ? [[ossos, 1]] : ossos(v);
      const o = [0, 0, 0, 0], q = [0, 0, 0, 0];
      w.slice(0, 4).forEach(([nome, p], k) => { o[k] = INDICE[nome]; q[k] = p; });
      M.si.push(...o); M.sw.push(...q);
    }
    return this;
  }
  /** Espelha uma peça para os dois lados. fn(lado, sufixo) com lado = 1 (esquerdo) ou -1. */
  lados(fn) { fn(1, 'E'); fn(-1, 'D'); return this; }
  geometrias() {
    const r = {};
    for (const [mat, M] of this.mats) {
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(M.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(M.n, 3));
      g.setAttribute('color', new T.Float32BufferAttribute(M.c, 3));
      g.setAttribute('skinIndex', new T.Uint16BufferAttribute(M.si, 4)); g.setAttribute('skinWeight', new T.Float32BufferAttribute(M.sw, 4));
      r[mat] = g;
    }
    return r;
  }
}

/** Personagem pronto para uso: grupo, ossos nomeados e soquetes para armas. */
export class Humanoide {
  constructor(geometrias, materiais, escala = 1) {
    this.grupo = new T.Group(); this.corpo = new T.Group(); this.grupo.add(this.corpo); this.corpo.scale.setScalar(escala);
    this.ossos = {};
    const lista = OSSOS.map(([n, pai, x, y, z]) => {
      const o = new T.Bone(); o.name = n; const q = pai ? POS[pai] : [0, 0, 0];
      o.position.set(x - q[0], y - q[1], z - q[2]); this.ossos[n] = o;
      if (pai) this.ossos[pai].add(o); else this.corpo.add(o);
      return o;
    });
    this.corpo.updateMatrixWorld(true);
    const esq = new T.Skeleton(lista);
    this.esqueleto = esq; this.malhas = [];
    for (const mat in geometrias) {
      const m = new T.SkinnedMesh(geometrias[mat], materiais[mat]);
      m.castShadow = m.receiveShadow = true; m.boundingSphere = new T.Sphere(new T.Vector3(0, 1, 0), 1.9); // cobre qualquer pose, sem recalcular
      this.corpo.add(m); m.bind(esq); this.malhas.push(m);
    }
  }
  prender(osso, objeto) { this.ossos[osso].add(objeto); objeto.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); return objeto; }
}

/** Congela a pose atual em geometria estática. Usado na estátua do antigo campeão. */
export function congelar(h, extras = []) {
  h.grupo.updateMatrixWorld(true); h.esqueleto.update();
  const saida = [], v = new T.Vector3(), inv = h.grupo.matrixWorld.clone().invert();
  for (const m of h.malhas) {
    const g = m.geometry, p = new Float32Array(g.attributes.position.count * 3);
    for (let i = 0; i < p.length / 3; i++) { m.getVertexPosition(i, v); v.applyMatrix4(m.matrixWorld).applyMatrix4(inv); v.toArray(p, i * 3); }
    const r = new T.BufferGeometry(); r.setAttribute('position', new T.BufferAttribute(p, 3)); saida.push(r);
  }
  for (const o of extras) o.traverse((m) => {
    if (!m.isMesh) return;
    const g = (m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone()).applyMatrix4(m.matrixWorld).applyMatrix4(inv);
    const r = new T.BufferGeometry(); r.setAttribute('position', g.attributes.position); saida.push(r);
  });
  return saida;
}
