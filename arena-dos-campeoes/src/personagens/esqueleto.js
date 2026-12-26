// Esqueleto humanoide e construtor de malha com pele (skinning) para todos os personagens.
// Convenção: personagem olha para +z; lado esquerdo dele = +x. Pose de repouso sem rotações.
import * as T from 'three';
import { suavizar } from '../nucleo/util.js';
import { indexar, Superficie } from './superficie.js';
import { CAMADA } from '../grafico/tinta.js';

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
const POS_BASE = POS; export const posOsso = (n) => POS[n];

const PADRAO = { perna: 1, tronco: 1, ombro: 1, braco: 1, cabeca: 1, mao: 1, pe: 1, gPerna: 1, gBraco: 1, largo: 1, fundo: 1, pesco: 0 };
/** Corpos diferentes com o mesmo esqueleto: novas posições dos ossos e quanto cada região estica. */
export function proporcao(op) {
  const p = { ...PADRAO, ...op }, N = {}, escala = (n) => /coxa|canela/.test(n) ? [p.gPerna, p.perna, p.gPerna] : /^pe[ED]/.test(n) ? [p.pe, p.pe, p.pe] : /mao/.test(n) ? [p.mao, p.mao, p.mao] : /braco/.test(n) ? [p.gBraco, p.braco, p.gBraco] : /cabeca/.test(n) ? [p.cabeca, p.cabeca, p.cabeca] : /pescoco/.test(n) ? [p.cabeca, 1, p.cabeca] : [p.largo, p.tronco, p.fundo];
  for (const [n, pai, x, y, z] of OSSOS) {
    if (!pai) { N[n] = [0, 0.1 * p.pe + 0.84 * p.perna + 0.04 * p.tronco, z]; continue; } const o = POS[pai], q = N[pai], dx = x - o[0], dy = y - o[1], dz = z - o[2];
    const f = /^coxa/.test(n) ? [p.largo, p.tronco, 1] : /canela/.test(n) ? [1, p.perna, 1] : /^pe[ED]/.test(n) ? [1, p.perna, 1] : /clavicula/.test(n) ? [p.ombro, p.tronco, 1] : /^braco/.test(n) ? [p.ombro, p.tronco, 1] : /antebraco|mao/.test(n) ? [1, p.braco, 1] : [1, p.tronco, 1];
    N[n] = [q[0] + dx * f[0], q[1] + dy * f[1], q[2] + dz * f[2] + (n === 'pescoco' ? p.pesco : 0)];
  }
  return { ...p, pos: N, escala };
}

/** Porte de cartum dos campeões e da guarda: cabeça grande, ombros e mãos largos, pernas curtas e firmes. */
export const HEROICO = proporcao({ perna: 0.76, tronco: 1.02, ombro: 1.26, braco: 1.02, cabeca: 1.3, mao: 1.4, pe: 1.32, gPerna: 1.26, gBraco: 1.34, largo: 1.16, fundo: 1.14 });
/** Distância do pulso ao centro da mão fechada. */
export const pegada = (prop) => -0.074 * (prop?.mao || 1);

// Peso suave na dobra: acima de y0 pertence a `a`, abaixo a `b`.
export const dobra = (a, b, y0, r = 0.05) => (v) => { const k = suavizar(y0 + r, y0 - r, v.y); return [[a, 1 - k], [b, k]]; };

// Tronco: distribui entre quadril, coluna e peito conforme a altura.
export const tronco = (v) => {
  if (v.y < 1.14) { const k = suavizar(1.02, 1.14, v.y); return [['quadril', 1 - k], ['coluna', k]]; }
  const k = suavizar(1.16, 1.32, v.y); return [['coluna', 1 - k], ['peito', k]];
};

/** Junta peças em uma única malha com pele. O tipo (metal, pano, couro...) fica gravado nos vértices. */
export class Corpo {
  /** indice: nome do osso -> posição; criaturas com esqueleto próprio passam o seu. */
  constructor(indice = INDICE) { this.ind = indice; this.s = new Superficie(); this.si = []; this.sw = []; }
  /** ossos: nome de um osso (peça rígida) ou função(v) => [[osso, peso], ...] */
  add(tipo, geo, ossos, cor, op = {}) {
    if (op.m) geo.applyMatrix4(op.m);
    const g = geo.index ? geo.toNonIndexed() : geo, P = g.attributes.position.array, v = new T.Vector3(), c = new T.Color(), base = new T.Color(cor);
    this.s.por(tipo, P, (i, nr) => { c.copy(base); if (op.pintar) op.pintar(v.fromArray(P, i * 3), c, nr); return c; }, tipo === 'rosto' ? g.attributes.uv.array : null);
    for (let i = 0; i < P.length / 3; i++) {
      const w = typeof ossos === 'string' ? [[ossos, 1]] : ossos(v.fromArray(P, i * 3)), o = [0, 0, 0, 0], q = [0, 0, 0, 0];
      w.slice(0, 4).forEach(([nome, p], k) => { o[k] = this.ind[nome]; q[k] = p; }); this.si.push(...o); this.sw.push(...q);
    }
    return this;
  }
  /** Espelha uma peça para os dois lados. fn(lado, sufixo) com lado = 1 (esquerdo) ou -1. */
  lados(fn) { fn(1, 'E'); fn(-1, 'D'); return this; }
  /** op.prop: resultado de proporcao(); leva cada vértice para o corpo novo seguindo os pesos dos ossos. */
  geometrias(op = {}) {
    if (op.prop) {
      const { pos, escala } = op.prop, P = this.s.p, nomes = OSSOS.map((o) => o[0]), E = nomes.map(escala);
      for (let i = 0; i < P.length / 3; i++) { const v = [0, 0, 0]; for (let k = 0; k < 4; k++) { const w = this.sw[i * 4 + k]; if (!w) continue; const b = this.si[i * 4 + k], a = POS[nomes[b]], n = pos[nomes[b]]; for (let e = 0; e < 3; e++) v[e] += w * (n[e] + (P[i * 3 + e] - a[e]) * E[b][e]); } P[i * 3] = v[0]; P[i * 3 + 1] = v[1]; P[i * 3 + 2] = v[2]; }
    }
    const g = this.s.geometria({ chao: 0, ...op }); g.setAttribute('skinIndex', new T.Uint16BufferAttribute(this.si, 4)); g.setAttribute('skinWeight', new T.Float32BufferAttribute(this.sw, 4)); this.s = null; if (op.prop) g.userData.prop = op.prop; return { unico: indexar(g) };
  }
}

/** Personagem pronto para uso: grupo, ossos nomeados e soquetes para armas. */
export class Humanoide {
  constructor(geometrias, materiais, escala = 1) {
    this.grupo = new T.Group(); this.corpo = new T.Group(); this.grupo.add(this.corpo); this.corpo.scale.setScalar(escala);
    this.ossos = {}; const POS = (this.prop = geometrias.unico.userData.prop)?.pos || POS_BASE;
    const lista = OSSOS.map(([n, pai]) => {
      const o = new T.Bone(); o.name = n; const q = pai ? POS[pai] : [0, 0, 0], a = POS[n];
      o.position.set(a[0] - q[0], a[1] - q[1], a[2] - q[2]); this.ossos[n] = o;
      if (pai) this.ossos[pai].add(o); else this.corpo.add(o);
      return o;
    });
    this.corpo.updateMatrixWorld(true);
    const esq = new T.Skeleton(lista);
    this.esqueleto = esq; this.malhas = [];
    for (const mat in geometrias) {
      const m = new T.SkinnedMesh(geometrias[mat], materiais[mat]);
      m.castShadow = true; m.layers.enable(CAMADA.move); m.boundingSphere = new T.Sphere(new T.Vector3(0, 1, 0), 1.9); // cobre qualquer pose, sem recalcular
      this.corpo.add(m); m.bind(esq); this.malhas.push(m);
    }
  }
  prender(osso, objeto) { this.ossos[osso].add(objeto); objeto.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.layers.enable(CAMADA.move); } }); return objeto; }
}

/** Congela a pose atual em geometria estática. Usado na estátua do antigo campeão. */
export function congelar(h, extras = []) {
  h.grupo.updateMatrixWorld(true); h.esqueleto.update();
  const saida = [], v = new T.Vector3(), inv = h.grupo.matrixWorld.clone().invert();
  for (const m of h.malhas) {
    const g = m.geometry, ix = g.index, p = new Float32Array(ix.count * 3);
    for (let i = 0; i < p.length / 3; i++) { m.getVertexPosition(ix.getX(i), v); v.applyMatrix4(m.matrixWorld).applyMatrix4(inv); v.toArray(p, i * 3); }
    const r = new T.BufferGeometry(); r.setAttribute('position', new T.BufferAttribute(p, 3)); saida.push(r);
  }
  for (const o of extras) o.traverse((m) => {
    if (!m.isMesh) return;
    const g = (m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone()).applyMatrix4(m.matrixWorld).applyMatrix4(inv);
    const r = new T.BufferGeometry(); r.setAttribute('position', g.attributes.position); saida.push(r);
  });
  return saida;
}
