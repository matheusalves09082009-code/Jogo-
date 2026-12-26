// NPCs da fortaleza. Mesma anatomia e esqueleto do campeão, roupas e portes próprios.
import * as T from 'three';
import { loft, tubo, bloco } from '../grafico/geometria.js';
import { Corpo, Humanoide, tronco } from './esqueleto.js';
import { Animador } from './animacoes.js';
import { lanca, martelo, cajado, espadaLonga } from './armas.js';
import { A, M, cabeca, barba, braco, punho, pernas, bota, troncoPano, saia } from './partes.js';
import { couraca, ombreiras, manoplas, grevas, cintura } from './guerreiro.js';

const cache = {};
const uma = (nome, fn) => (cache[nome] ??= fn());

/** Elmo fechado com viseira em fenda. */
function elmo(C, { base = 0x8d97ad, ouro = 0xc08a35, pluma = null, coroa = false } = {}) {
  const q = (a) => 1 + 0.12 * Math.max(0, Math.cos(a)) ** 8;
  C.add('metal', loft([A(1.565, 0.115, 0.125, 0.125, 0, { f: q }), A(1.63, 0.118, 0.132, 0.13, 0, { f: q }), A(1.71, 0.122, 0.134, 0.138, 0, { f: q })], { lados: 16 }), 'cabeca', base);
  C.add('metal', loft([A(1.735, 0.124, 0.134, 0.142, 0, { f: q }), A(1.8, 0.12, 0.128, 0.138, 0, { f: q }), A(1.87, 0.095, 0.1, 0.112), A(1.915, 0.05, 0.055, 0.062), A(1.93, 0.012, 0.012, 0.012)], { lados: 16 }), 'cabeca', base);
  C.add('pano', loft([A(1.7, 0.112, 0.12, 0.126), A(1.74, 0.112, 0.12, 0.126)], { lados: 12 }), 'cabeca', 0x07050a);
  C.add('metal', loft([A(1.58, 0.012, 0.008, 0.02, 0.138), A(1.7, 0.013, 0.008, 0.02, 0.148), A(1.8, 0.012, 0.008, 0.02, 0.142), A(1.9, 0.01, 0.008, 0.02, 0.075)], { lados: 6 }), 'cabeca', ouro);
  C.lados((l) => { for (let i = 0; i < 3; i++) C.add('pano', bloco(0.006, 0.026, 0.01, 0.002), 'cabeca', 0x07050a, { m: M(l * (0.036 + i * 0.02), 1.64, 0.133 - i * 0.011, 0, l * 0.4, 0) }); });
  if (pluma) for (let i = 0; i < 5; i++) C.add('pano', tubo([[0, 1.9, 0.03 - i * 0.02], [0, 1.99 - i * 0.006, -0.02 - i * 0.03], [0, 1.95 - i * 0.02, -0.12 - i * 0.03], [0, 1.82 - i * 0.02, -0.19 - i * 0.02]], [0.016, 0.03, 0.026, 0.004], 6, 0.7), 'cabeca', new T.Color(pluma).multiplyScalar(1 - i * 0.1));
  if (coroa) for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2; C.add('metal', loft([A(1.83, 0.026, 0.008), A(1.86, 0.03, 0.009), A(1.95 + (i % 2) * 0.03, 0.002, 0.002)], { lados: 4 }), 'cabeca', ouro, { m: M(Math.sin(a) * 0.118, 0, Math.cos(a) * 0.125, 0, a, 0) }); }
}

const modelos = {
  guarda: () => { const C = new Corpo(), o = { base: 0x5b6070, claro: 0x9aa3b8, ouro: 0xa87a35 }; troncoPano(C, 0x2a2838); braco(C, 0x2a2838, { ate: 0.92 }); pernas(C, 0x2a2838); couraca(C, o); ombreiras(C, { ...o, aba: false, grande: 0.94 }); manoplas(C, o); grevas(C, o); cintura(C, { ...o, pano: 0x3a2f78 }); elmo(C, { pluma: 0xa3182a }); return C.geometrias(); },
  estatua: () => { const C = new Corpo(); troncoPano(C, 0); braco(C, 0, { ate: 0.92 }); pernas(C, 0); couraca(C); ombreiras(C); manoplas(C); grevas(C); cintura(C); elmo(C, { coroa: true }); saia(C, 0, { y0: 1.42, y1: 0.12, r0: 0.21, r1: 0.42, pregas: 8, arco: [2.0, 4.28], esp: 0.03 }); return C.geometrias(); },
  ferreiro: () => {
    const C = new Corpo(), pele = 0xb97a55;
    troncoPano(C, 0x5d4a3a, { barriga: 0.03, larg: 1.12 }); pernas(C, 0x3a3340, { grosso: 1.08 }); braco(C, pele, { grosso: 1.3, mao: pele });
    C.lados((l, s) => { bota(C, l, s, 0x3d2a20, 'pano', { alto: 0.3, larg: 1.15 }); C.add('pano', loft([A(0.93, 0.053, 0.054, 0.053, -0.008, { x: l * 0.245 }), A(1.05, 0.066, 0.068, 0.066, -0.008, { x: l * 0.245 })], { lados: 10 }), 'antebraco' + s, 0x3a2318); C.add('pano', loft([A(1.36, 0.098, 0.098, 0.098, -0.008, { x: l * 0.25 }), A(1.46, 0.1, 0.1, 0.1, -0.008, { x: l * 0.24 }), A(1.52, 0.05, 0.06, 0.06, -0.008, { x: l * 0.2 })], { lados: 10 }), () => [['clavicula' + s, 0.5], ['braco' + s, 0.5]], 0x5d4a3a); });
    C.add('pano', loft([A(0.55, 0.21, 0.19, 0.1), A(0.8, 0.2, 0.18, 0.1), A(1.0, 0.196, 0.168, 0.1), A(1.18, 0.19, 0.166, 0.1), A(1.4, 0.15, 0.15, 0.1)], { lados: 8, arco: [-1.15, 1.15], esp: 0.012 }), (v) => v.y > 1 ? tronco(v) : [['quadril', 0.5 + (v.y - 0.55)], ['coxaE', 0.25 - (v.y - 0.55) / 2], ['coxaD', 0.25 - (v.y - 0.55) / 2]], 0x6a3d22, { pintar: (v, c) => c.multiplyScalar(0.75 + v.y * 0.25) });
    C.add('pano', loft([A(0.99, 0.212, 0.182, 0.15), A(1.04, 0.212, 0.182, 0.15)], { lados: 14 }), 'quadril', 0x2f1c14); C.add('metal', bloco(0.07, 0.06, 0.02, 0.006), 'quadril', 0xc8963e, { m: M(0, 1.015, 0.186) });
    const m = cabeca(C, { pele, cabelo: 0x6a3a1c, olhos: 0x5a4028, sobrancelha: 4, esc: 1.2 }); barba(C, m, 0x7a4420, 0.13);
    C.add('pano', loft([A(1.75, 0.097, 0.1, 0.118), A(1.785, 0.099, 0.102, 0.12)], { lados: 12 }), 'cabeca', 0x8b1f22, { m });
    return C.geometrias();
  },
  mercador: () => {
    const C = new Corpo(), pele = 0x8a5638, verde = 0x1f6a5e;
    troncoPano(C, verde, { barriga: 0.05, larg: 1.08 }); braco(C, verde, { grosso: 1.2, mao: pele }); pernas(C, 0x3a2a3a); C.lados((l, s) => { bota(C, l, s, 0x7a4a24, 'pano', { alto: 0.16 }); C.add('pano', loft([A(0.93, 0.074, 0.078, 0.074, -0.01, { x: l * 0.245 }), A(1.0, 0.064, 0.066, 0.064, -0.01, { x: l * 0.245 }), A(1.08, 0.056, 0.058, 0.056, -0.01, { x: l * 0.245 })], { lados: 10, tampas: false }), 'antebraco' + s, 0xd9a441); });
    saia(C, 0x2b8574, { y0: 1.05, y1: 0.28, r0: 0.2, r1: 0.31, clara: 0xd9a441 });
    C.add('pano', loft([A(1.0, 0.215, 0.185, 0.15), A(1.03, 0.226, 0.196, 0.16), A(1.08, 0.215, 0.186, 0.15)], { lados: 14 }), 'quadril', 0xb3362a);
    C.add('pano', loft([A(1.36, 0.225, 0.17, 0.16), A(1.46, 0.2, 0.142, 0.142), A(1.52, 0.12, 0.1, 0.11), A(1.56, 0.09, 0.08, 0.09)], { lados: 16 }), 'peito', 0x8c2f6a);
    const m = cabeca(C, { pele, cabelo: 0x1a1210, olhos: 0x4a3018, sobrancelha: -4 }); barba(C, m, 0x1f1512, 0.05);
    for (let i = 0; i < 4; i++) C.add('pano', loft([A(-0.022, 0.108 - i * 0.012, 0.118 - i * 0.012), A(0, 0.124 - i * 0.015, 0.134 - i * 0.015), A(0.024, 0.108 - i * 0.014, 0.116 - i * 0.014)], { lados: 12 }), 'cabeca', i % 2 ? 0xf0dcae : 0xd8b06a, { m: m.clone().multiply(M(0, 1.775 + i * 0.03, -0.008, 0.1, i * 0.5, (i % 2 ? 1 : -1) * 0.12)) });
    C.add('metal', new T.OctahedronGeometry(0.02), 'cabeca', 0x3fd0b0, { m: m.clone().multiply(M(0, 1.8, 0.122)) });
    C.add('metal', loft([A(1.835, 0.07, 0.075), A(1.88, 0.04, 0.04), A(1.9, 0.01, 0.01)], { lados: 10 }), 'cabeca', 0xe0b060, { m });
    return C.geometrias();
  },
  cronista: () => {
    const C = new Corpo(), pele = 0xd8a88c, roxo = 0x4a3a78;
    troncoPano(C, roxo, { larg: 0.94 }); braco(C, roxo, { grosso: 1.05, mao: pele }); C.lados((l, s) => { bota(C, l, s, 0x4a3024, 'pano', { alto: 0.12 }); C.add('pano', loft([A(0.915, 0.088, 0.094, 0.088, -0.01, { x: l * 0.245 }), A(1.02, 0.064, 0.066, 0.064, -0.01, { x: l * 0.245 }), A(1.14, 0.056, 0.058, 0.056, -0.01, { x: l * 0.245 })], { lados: 10, tampas: false }), 'antebraco' + s, 0x5d4a92); });
    saia(C, 0x54428a, { y0: 1.08, y1: 0.06, r0: 0.165, r1: 0.33, clara: 0xd0b070 });
    C.add('pano', loft([A(1.03, 0.166, 0.128, 0.128), A(1.07, 0.16, 0.122, 0.122)], { lados: 14 }), 'quadril', 0xd0b070);
    C.add('pano', loft([A(1.3, 0.23, 0.17, 0.165), A(1.44, 0.2, 0.142, 0.142), A(1.52, 0.12, 0.1, 0.11), A(1.55, 0.1, 0.09, 0.1)], { lados: 16 }), 'peito', 0x3b2d66);
    const m = cabeca(C, { pele, cabelo: 0xe2e0ea, olhos: 0x6a7f9a, sobrancelha: -6, idade: 1, esc: 1.15 });
    // cabelos brancos presos e capuz caído
    C.add('cabelo', loft([A(1.62, 0.08, 0.004, 0.1, -0.022), A(1.7, 0.1, 0.02, 0.12, -0.012), A(1.76, 0.102, 0.05, 0.127, -0.006), A(1.79, 0.1, 0.098, 0.124), A(1.84, 0.074, 0.078, 0.092), A(1.868, 0.02, 0.02, 0.03)], { lados: 14 }), 'cabeca', 0xdad8e6, { m });
    C.add('cabelo', new T.IcosahedronGeometry(0.056, 1), 'cabeca', 0xeceaf4, { m: m.clone().multiply(M(0, 1.8, -0.135)) });
    C.add('pano', loft([A(1.49, 0.125, 0.09, 0.15, -0.02), A(1.55, 0.15, 0.09, 0.19, -0.03), A(1.6, 0.13, 0.05, 0.175, -0.04), A(1.58, 0.09, 0.03, 0.12, -0.04)], { lados: 14, tampas: false }), 'peito', 0x3b2d66);
    return C.geometrias();
  },
};

const ARMAS = { guarda: lanca, ferreiro: martelo, cronista: cajado };
const PORTE = { guarda: 'sentinela', ferreiro: 'ferreiro', mercador: 'mercador', cronista: 'cronista', estatua: 'livre' };

export class Figurante extends Humanoide {
  constructor(tipo, mats, escala = 1.02, t = 0) {
    super(uma(tipo, modelos[tipo]), mats, escala);
    if (ARMAS[tipo]) { const a = ARMAS[tipo](mats); a.position.set(0, -0.074, 0); this.prender('maoD', a); this.arma = a; }
    this.animador = new Animador(this, PORTE[tipo], { t, escala });
    this.animador.atualizar(1, 0);
  }
  atualizar(dt, op) { this.animador.atualizar(dt, 0, op); }
}

/** Pose da estátua: espada cravada no pedestal, mãos sobre o punho. */
export function posarEstatua(mats) {
  const h = new Humanoide(uma('estatua', modelos.estatua), mats), g = (n, x, y, z) => h.ossos[n].rotation.set(x * Math.PI / 180, y * Math.PI / 180, z * Math.PI / 180);
  g('coxaE', -9, 12, 9); g('canelaE', 10, 0, 0); g('peE', -1, 0, -9); g('coxaD', 1, -14, -9); g('canelaD', 5, 0, 0); g('peD', -6, 0, 9); g('peito', -4, 0, 0); g('cabeca', 10, 0, 0);
  g('bracoE', -33, 0, -12); g('antebracoE', -34, 0, -18); g('bracoD', -33, 0, 12); g('antebracoD', -34, 0, 18);
  const e = espadaLonga(mats, { compr: 0.96 }); e.scale.set(1.5, 1.5, 1.12); e.rotation.x = Math.PI / 2; e.position.set(0, 1.17, 0.37); h.corpo.add(e);
  return [h, e];
}
