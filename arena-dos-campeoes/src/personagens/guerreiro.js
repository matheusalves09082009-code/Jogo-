// GUERREIRO: primeiro campeão jogável. Espada longa, escudo do lobo e armadura de placas.
import * as T from 'three';
import { loft, tubo, bloco } from '../grafico/geometria.js';
import { contornoDeLuz } from '../grafico/materiais.js';
import { capaTextura } from '../grafico/texturas.js';
import { RAD, limitar } from '../nucleo/util.js';
import { Corpo, Humanoide, dobra, tronco } from './esqueleto.js';
import { Animador } from './animacoes.js';
import { GOLPES } from './golpes.js';
import { Capa } from './capa.js';
import { espadaLonga, escudo } from './armas.js';
import { A, M, cabeca, cabeloRepicado, braco, punho, pernas, bota, troncoPano, saia } from './partes.js';

export const AÇO = 0x5a6480, CLARO = 0xc3cce0, OURO = 0xe3a53c;

export function materiaisPersonagem() {
  const m = {
    metal: new T.MeshStandardMaterial({ vertexColors: true, metalness: 0.78, roughness: 0.36, envMapIntensity: 1.5 }),
    pano: new T.MeshStandardMaterial({ vertexColors: true, metalness: 0, roughness: 0.88, side: T.DoubleSide }),
    pele: new T.MeshStandardMaterial({ vertexColors: true, metalness: 0, roughness: 0.62 }),
    cabelo: new T.MeshStandardMaterial({ vertexColors: true, metalness: 0.1, roughness: 0.55 }),
    brilho: new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false }),
  };
  contornoDeLuz(m.metal); contornoDeLuz(m.pele, 0xa9b6ff, 0.35); contornoDeLuz(m.cabelo); contornoDeLuz(m.pano, 0xa9b6ff, 0.16);
  return m;
}

/** Couraça com quilha central, lâminas do abdômen e gorjal. */
export function couraca(C, { base = AÇO, claro = CLARO, ouro = OURO } = {}) {
  const quilha = (k) => (a) => 1 + k * Math.max(0, Math.cos(a)) ** 6;
  C.add('metal', loft([A(1.165, 0.166, 0.124, 0.116, 0, { f: quilha(0.1) }), A(1.23, 0.192, 0.152, 0.128, 0, { f: quilha(0.12) }), A(1.32, 0.216, 0.168, 0.138, 0, { f: quilha(0.1) }), A(1.4, 0.214, 0.152, 0.138, 0, { f: quilha(0.05) }), A(1.462, 0.178, 0.114, 0.124), A(1.5, 0.12, 0.09, 0.104)], { lados: 18 }), tronco, base);
  // peitoral claro sobreposto, dos dois lados da quilha
  C.lados((l) => C.add('metal', loft([A(1.215, 0.196, 0.155, 0.13, 0, { f: quilha(0.12) }), A(1.32, 0.223, 0.175, 0.14, 0, { f: quilha(0.1) }), A(1.395, 0.22, 0.158, 0.14, 0, { f: quilha(0.05) }), A(1.442, 0.196, 0.133, 0.13)], { lados: 5, arco: l > 0 ? [0.1, 1.2] : [-1.2, -0.1], esp: 0.012 }), tronco, claro));
  C.add('metal', loft([A(1.2, 0.014, 0.006, 0.02, 0.172), A(1.33, 0.012, 0.007, 0.02, 0.187), A(1.44, 0.016, 0.006, 0.02, 0.142)], { lados: 6 }), 'peito', ouro);
  C.add('metal', new T.OctahedronGeometry(0.026), 'peito', 0xd6202e, { m: M(0, 1.372, 0.176, -0.3, 0, 0, [1, 1.25, 0.6]) });
  C.add('metal', loft([A(1.352, 0.034, 0.007, 0.02, 0.17), A(1.372, 0.04, 0.008, 0.02, 0.167), A(1.392, 0.034, 0.007, 0.02, 0.158)], { lados: 8 }), 'peito', ouro);
  for (let i = 0; i < 3; i++) { const y = 1.05 + i * 0.042; C.add('metal', loft([A(y - 0.006, 0.164 - i * 0.002, 0.126, 0.119, 0, { f: quilha(0.07) }), A(y + 0.042, 0.158, 0.119, 0.112, 0, { f: quilha(0.06) }), A(y + 0.05, 0.15, 0.112, 0.105)], { lados: 16 }), tronco, i % 2 ? base : new T.Color(claro).lerp(new T.Color(base), 0.45)); }
  C.add('metal', loft([A(1.49, 0.128, 0.104, 0.112, -0.004), A(1.515, 0.1, 0.086, 0.094, -0.008), A(1.55, 0.092, 0.08, 0.088, -0.01)], { lados: 12, tampas: false }), 'peito', claro);
}

export function ombreiras(C, { base = AÇO, claro = CLARO, ouro = OURO, grande = 1, aba = true } = {}) {
  C.lados((l, s) => {
    const x = l * 0.262, k = grande, i = -l * 0.24, o = { x, iz: i };
    const w = (p) => () => [['clavicula' + s, 1 - p], ['braco' + s, p]];
    const dome = (y0, y1, r, cor, p, topo = 0.25) => {
      C.add('metal', loft([A(y1, r * k, r * 1.04 * k, r * 1.04 * k, -0.008, o), A(y1 + (y0 - y1) * 0.35, r * 0.985 * k, r * 1.02 * k, r * 1.02 * k, -0.008, o), A(y1 + (y0 - y1) * 0.72, r * 0.8 * k, r * 0.84 * k, r * 0.84 * k, -0.008, { ...o, x: x - l * 0.006 }), A(y0, r * topo * k, r * topo * k, r * topo * k, -0.008, { ...o, x: x - l * 0.018 })], { lados: 12 }), w(p), cor);
      C.add('metal', loft([A(y1 - 0.006, r * 1.045 * k, r * 1.08 * k, r * 1.08 * k, -0.008, o), A(y1 + 0.009, r * 1.045 * k, r * 1.08 * k, r * 1.08 * k, -0.008, o)], { lados: 12 }), w(p), ouro);
    };
    dome(1.44, 1.345, 0.078, base, 1, 0.7); dome(1.5, 1.395, 0.094, new T.Color(base).lerp(new T.Color(claro), 0.4), 0.8, 0.6); dome(1.572, 1.448, 0.112, claro, 0.55);
    if (aba) C.add('metal', loft([A(1.535, 0.074, 0.088, 0.088, -0.008, { x: x - l * 0.02, iz: i }), A(1.565, 0.084, 0.098, 0.098, -0.008, { x: x - l * 0.026, iz: i }), A(1.588, 0.087, 0.102, 0.102, -0.008, { x: x - l * 0.034, iz: i })], { lados: 7, arco: l > 0 ? [-2.7, -0.45] : [0.45, 2.7], esp: 0.011 }), w(0.4), base);
    C.add('metal', new T.IcosahedronGeometry(0.02, 0), w(0.55), ouro, { m: M(x + l * 0.088 * k, 1.5, -0.008) });
  });
}

export function manoplas(C, { base = AÇO, claro = CLARO, ouro = OURO, mao = 0x3a3f50 } = {}) {
  C.lados((l, s) => {
    const x = l * 0.245, z = -0.01;
    C.add('metal', loft([A(1.2, 0.06, 0.062, 0.06, z, { x }), A(1.27, 0.07, 0.074, 0.07, z, { x }), A(1.335, 0.073, 0.077, 0.074, z, { x })], { lados: 10 }), 'braco' + s, base);
    C.add('metal', loft([A(1.125, 0.05, 0.03, 0.055, z, { x }), A(1.17, 0.061, 0.04, 0.074, z, { x }), A(1.212, 0.05, 0.03, 0.058, z, { x })], { lados: 10 }), () => [['braco' + s, 0.5], ['antebraco' + s, 0.5]], claro); // cotoveleira
    C.add('metal', loft([A(1.15, 0.01, 0.03, 0.04, z, { x: x + l * 0.05 }), A(1.17, 0.018, 0.036, 0.05, z, { x: x + l * 0.056 }), A(1.19, 0.01, 0.03, 0.04, z, { x: x + l * 0.05 })], { lados: 8 }), () => [['braco' + s, 0.5], ['antebraco' + s, 0.5]], ouro);
    C.add('metal', loft([A(0.915, 0.043, 0.045, 0.043, z, { x }), A(0.98, 0.047, 0.05, 0.047, z, { x }), A(1.07, 0.061, 0.063, 0.061, z, { x }), A(1.125, 0.068, 0.066, 0.072, z, { x })], { lados: 10 }), 'antebraco' + s, claro);
    C.add('metal', loft([A(0.94, 0.012, 0.03, 0.03, z, { x: x + l * 0.043 }), A(1.03, 0.014, 0.034, 0.034, z, { x: x + l * 0.053 }), A(1.12, 0.012, 0.026, 0.026, z, { x: x + l * 0.066 })], { lados: 6 }), 'antebraco' + s, base);
    for (const y of [0.914, 1.118]) C.add('metal', loft([A(y, y > 1 ? 0.071 : 0.046, y > 1 ? 0.069 : 0.048, y > 1 ? 0.075 : 0.046, z, { x }), A(y + 0.013, y > 1 ? 0.071 : 0.046, y > 1 ? 0.069 : 0.048, y > 1 ? 0.075 : 0.046, z, { x })], { lados: 10 }), 'antebraco' + s, ouro);
    punho(C, l, s, mao, 'metal', 1.14);
    C.add('metal', loft([A(0.838, 0.01, 0.042, 0.042, 0, { x: x + l * 0.036 }), A(0.88, 0.012, 0.046, 0.046, 0, { x: x + l * 0.036 }), A(0.918, 0.01, 0.04, 0.04, 0, { x: x + l * 0.034 })], { lados: 6 }), 'mao' + s, claro);
  });
}

export function grevas(C, { base = AÇO, claro = CLARO, ouro = OURO } = {}) {
  C.lados((l, s) => {
    const x = l * 0.108, arc = [-1.75, 1.75];
    C.add('metal', loft([A(0.575, 0.068, 0.076, 0.07, 0, { x }), A(0.66, 0.08, 0.088, 0.08, 0, { x }), A(0.77, 0.091, 0.1, 0.09, 0, { x }), A(0.83, 0.094, 0.1, 0.095, 0, { x })], { lados: 9, arco: arc, esp: 0.01 }), 'coxa' + s, base);
    const j = () => [['coxa' + s, 0.45], ['canela' + s, 0.55]];
    C.add('metal', loft([A(0.455, 0.05, 0.062, 0.03, 0.004, { x }), A(0.49, 0.068, 0.088, 0.04, 0.004, { x }), A(0.525, 0.072, 0.1, 0.044, 0.004, { x }), A(0.562, 0.066, 0.086, 0.04, 0.004, { x }), A(0.592, 0.05, 0.064, 0.03, 0.004, { x })], { lados: 10 }), j, claro);
    C.add('metal', loft([A(0.49, 0.008, 0.028, 0.034, 0.01, { x: x + l * 0.066 }), A(0.525, 0.014, 0.036, 0.046, 0.01, { x: x + l * 0.074 }), A(0.56, 0.008, 0.028, 0.034, 0.01, { x: x + l * 0.066 })], { lados: 8 }), j, ouro);
    C.add('metal', loft([A(0.115, 0.053, 0.055, 0.056, -0.016, { x }), A(0.2, 0.054, 0.058, 0.06, -0.014, { x }), A(0.33, 0.066, 0.068, 0.076, -0.01, { x }), A(0.42, 0.07, 0.076, 0.073, -0.004, { x }), A(0.478, 0.074, 0.086, 0.068, 0, { x })], { lados: 12 }), 'canela' + s, claro);
    C.add('metal', loft([A(0.13, 0.013, 0.012, 0.02, 0.036, { x }), A(0.3, 0.014, 0.014, 0.02, 0.054, { x }), A(0.47, 0.018, 0.013, 0.02, 0.082, { x })], { lados: 6 }), 'canela' + s, base);
    C.add('metal', loft([A(0.468, 0.077, 0.089, 0.071, 0, { x }), A(0.482, 0.077, 0.089, 0.071, 0, { x })], { lados: 12 }), 'canela' + s, ouro);
    bota(C, l, s, base, 'metal', { alto: 0.14, larg: 1.08 });
    for (let i = 0; i < 3; i++) { const g = loft([A(0.02 + i * 0.045, 0.054 - i * 0.001, 0.056 - i * 0.009), A(0.06 + i * 0.045, 0.057 - i * 0.002, 0.05 - i * 0.009)], { lados: 10 }); g.rotateX(Math.PI / 2); g.translate(l * (0.116 + i * 0.005), 0.056 - i * 0.003, 0); C.add('metal', g, 'pe' + s, claro); }
  });
}

/** Cinto, bolsas, escarcelas (placas do quadril) e tabardo. */
export function cintura(C, { base = AÇO, claro = CLARO, ouro = OURO, couro = 0x5a3524, pano = 0x9c1420 } = {}) {
  C.add('pano', loft([A(0.985, 0.178, 0.134, 0.138), A(1.0, 0.182, 0.138, 0.142), A(1.035, 0.176, 0.134, 0.134), A(1.045, 0.168, 0.126, 0.126)], { lados: 16 }), 'quadril', couro);
  C.add('metal', bloco(0.07, 0.056, 0.022, 0.008), 'quadril', ouro, { m: M(0, 1.013, 0.14) }); C.add('metal', bloco(0.042, 0.03, 0.026, 0.006), 'quadril', 0x3a2118, { m: M(0, 1.013, 0.141) });
  const w = (peso) => (v) => { const t = limitar((0.98 - v.y) / 0.2) * peso, k = limitar(0.5 + v.x * 6); return [['quadril', 1 - t], ['coxaE', t * k], ['coxaD', t * (1 - k)]]; };
  C.lados((l) => {
    const arcos = [[0.3, 1.12], [1.18, 2.02], [2.08, 2.75]];
    arcos.forEach(([a, b], n) => { for (let i = 0; i < 3; i++) {
      const y = 0.985 - i * 0.062, r = 0.186 + i * 0.014 + (n === 1 ? 0.004 : 0);
      C.add('metal', loft([A(y - 0.078, r + 0.018, r * 0.83 + 0.012, r * 0.86 + 0.012), A(y - 0.03, r + 0.01, r * 0.82 + 0.004, r * 0.85 + 0.004), A(y, r - 0.004, r * 0.78, r * 0.8)], { lados: 4, arco: l > 0 ? [a, b] : [-b, -a], esp: 0.01 }), w(0.62), i === 2 ? claro : i % 2 ? claro : base);
      if (i === 2) C.add('metal', loft([A(y - 0.086, r + 0.021, r * 0.83 + 0.015, r * 0.86 + 0.015), A(y - 0.073, r + 0.02, r * 0.83 + 0.014, r * 0.86 + 0.014)], { lados: 4, arco: l > 0 ? [a, b] : [-b, -a], esp: 0.014 }), w(0.62), ouro);
    } });
  });
  // tabardo da frente
  C.add('pano', loft([A(1.0, 0.18, 0.146, 0.14), A(0.86, 0.2, 0.158, 0.15), A(0.7, 0.22, 0.168, 0.16), A(0.57, 0.24, 0.176, 0.16), A(0.5, 0.25, 0.18, 0.16)], { lados: 4, arco: [-0.33, 0.33], esp: 0.01 }), w(0.8), pano, { pintar: (v, c) => { if (v.y < 0.54) c.set(ouro).multiplyScalar(0.8); else if (Math.abs(v.x) < 0.03) c.multiplyScalar(1.15); } });
  C.add('pano', bloco(0.075, 0.085, 0.05, 0.014), 'quadril', 0x6b4028, { m: M(-0.15, 0.985, 0.112, 0, -0.75, 0) }); C.add('metal', bloco(0.018, 0.018, 0.06, 0.004), 'quadril', ouro, { m: M(-0.153, 0.985, 0.114, 0, -0.75, 0) });
}

let geo = null;
function modelar() {
  if (geo) return geo;
  const C = new Corpo(), pele = 0xe0a981;
  troncoPano(C, 0x2b2530); braco(C, 0x2b2530, { ate: 0.92 }); pernas(C, 0x2a2631);
  couraca(C); ombreiras(C); manoplas(C); grevas(C); cintura(C);
  cabeloRepicado(C, cabeca(C, { pele }), 0x1d1726, 0x4a3b5e);
  // cachecol: duas voltas com dobras irregulares
  const dobras = (f, k) => (a) => 1 + Math.sin(a * 5 + f) * k + Math.sin(a * 9 + f * 2) * k * 0.6, v = 0xa81622;
  C.add('pano', loft([A(1.482, 0.105, 0.1, 0.1, 0.004, { f: dobras(0, 0.05) }), A(1.5, 0.138, 0.134, 0.126, 0.002, { f: dobras(0.4, 0.06) }), A(1.532, 0.136, 0.132, 0.122, 0, { f: dobras(0.9, 0.05) }), A(1.556, 0.108, 0.104, 0.1, -0.002, { f: dobras(1.2, 0.04) }), A(1.55, 0.075, 0.07, 0.07, -0.002)], { lados: 18, tampas: false }), 'peito', v);
  C.add('pano', loft([A(1.545, 0.095, 0.09, 0.092, 0, { f: dobras(2, 0.05), ix: 0.12 }), A(1.562, 0.118, 0.116, 0.11, 0, { f: dobras(2.4, 0.06), ix: 0.12 }), A(1.588, 0.112, 0.108, 0.106, -0.002, { f: dobras(3, 0.05), ix: 0.12 }), A(1.6, 0.085, 0.08, 0.084, -0.004, { ix: 0.12 }), A(1.585, 0.062, 0.058, 0.064, -0.006)], { lados: 18, tampas: false }), () => [['peito', 0.55], ['pescoco', 0.45]], 0xbd1c29);
  C.add('pano', loft([A(1.3, 0.004, 0.006, 0.006, 0.205, { x: 0.07 }), A(1.38, 0.045, 0.012, 0.01, 0.194, { x: 0.06 }), A(1.47, 0.05, 0.02, 0.014, 0.148, { x: 0.05 }), A(1.53, 0.035, 0.02, 0.02, 0.108, { x: 0.04 })], { lados: 7 }), 'peito', 0x98131f);
  // broches da capa
  C.lados((l) => C.add('metal', loft([A(-0.012, 0.03), A(0.004, 0.034), A(0.014, 0.018)], { lados: 8 }), 'peito', OURO, { m: M(l * 0.165, 1.482, 0.085, 1.0, 0, -l * 0.35) }));
  return (geo = C.geometrias());
}

/**
 * Contrato que todo campeão segue. Um modelo GLB futuro só precisa entregar os mesmos campos:
 * grupo (posicionado pelo jogo), malhaCapa (em espaço do mundo), atualizar(dt, vel, op), tocar(gesto), trocarCapa(),
 * golpear(id) e lamina(a, b), usados pelo combate.
 */
export class Guerreiro extends Humanoide {
  constructor(mats, capa = { cor: '#8f1420', claro: '#c62836' }) {
    super(modelar(), mats, 1.04);
    this.espada = espadaLonga(mats); this.espada.position.set(0, -0.074, 0); this.prender('maoD', this.espada);
    this.escudo = escudo(mats); this.escudo.position.set(0.105, -0.12, 0.015); this.escudo.quaternion.setFromEuler(new T.Euler(68 * RAD, 0, 0)).multiply(new T.Quaternion().setFromEuler(new T.Euler(0, 82 * RAD, 0)));
    this.prender('antebracoE', this.escudo);
    this.animador = new Animador(this, 'guerreiro', { escala: 1.04, ocioso: ['inspecionar', 'alongar'] });
    this.animador.atualizar(1, 0);
    this.capa = new Capa(this, capaTextura(capa.cor, capa.claro, 'lobo')); this.malhaCapa = this.capa.malha;
  }
  tocar(g) { this.animador.tocar(g); }
  golpear(id, entrada) { this.animador.golpear(GOLPES[id], entrada); }
  /** Base e ponta da lâmina no mundo, para o rastro e os impactos. */
  lamina(a, b) { const m = this.ossos.maoD.matrixWorld; a.set(0, -0.074, 0.3).applyMatrix4(m); b.set(0, -0.074, 1.06).applyMatrix4(m); }
  trocarCapa(c) { this.capa.trocarTextura(capaTextura(c.cor, c.claro, 'lobo')); }
  atualizar(dt, vel, op = {}) { this.animador.atualizar(dt, vel, op); this.capa.atualizar(dt, op.chao ?? this.grupo.position.y, op.vento ?? 1); }
}
