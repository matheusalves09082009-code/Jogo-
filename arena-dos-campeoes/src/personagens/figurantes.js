// NPCs da fortaleza. Mesma anatomia e esqueleto do campeão, roupas e portes próprios.
import * as T from 'three';
import { loft, tubo, bloco, deformar } from '../grafico/geometria.js';
import { Corpo, Humanoide, tronco } from './esqueleto.js';
import { Animador } from './animacoes.js';
import { lanca, martelo, cajado, espadaLonga } from './armas.js';
import { A, M, cabeca, barba, braco, punho, pernas, bota, troncoPano, saia } from './partes.js';
import { couraca, ombreiras, manoplas, grevas, cintura } from './guerreiro.js';

const cache = {};
const uma = (nome, fn) => (cache[nome] ??= fn());

// a manga acompanha o braço embaixo e o ombro em cima
const manga = (s) => (v) => { const k = Math.max(0, Math.min(1, (v.y - 1.4) / 0.12)) * 0.7; return [['clavicula' + s, k], ['braco' + s, 1 - k]]; };

/** Elmo fechado com viseira em fenda. */
export function elmo(C, { base = 0x8d97ad, ouro = 0xc08a35, pluma = null, coroa = false } = {}) {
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
  guarda: () => { const C = new Corpo(), o = { base: 0x4a5064, claro: 0x8a94aa, ouro: 0xa87a35, brasao: 'coroa' }; troncoPano(C, 0x2a2838); braco(C, 0x2a2838, { ate: 0.92 }); pernas(C, 0x2a2838); couraca(C, o); ombreiras(C, { ...o, aba: false, grande: 0.94 }); manoplas(C, o); grevas(C, o); cintura(C, { ...o, pano: 0x3a2f78 }); elmo(C, { pluma: 0xa3182a }); return C.geometrias(); },
  estatua: () => { const C = new Corpo(); troncoPano(C, 0); braco(C, 0, { ate: 0.92 }); pernas(C, 0); couraca(C); ombreiras(C); manoplas(C); grevas(C); cintura(C); elmo(C, { coroa: true }); saia(C, 0, { y0: 1.42, y1: 0.12, r0: 0.21, r1: 0.42, pregas: 8, arco: [2.0, 4.28], esp: 0.03 }); return C.geometrias(); },
  ferreiro: () => {
    const C = new Corpo(), pele = 0xb97a55, x = (l) => l * 0.245;
    troncoPano(C, 0x6a5442, { barriga: 0.03, larg: 1.14 }); pernas(C, 0x2f2a38, { grosso: 1.1 }); braco(C, pele, { grosso: 1.32, mao: pele, topo: 1.4 });
    C.lados((l, s) => {
      bota(C, l, s, 0x3d2a20, 'couro', { alto: 0.3, larg: 1.15 }); C.add('couro', loft([A(0.29, 0.074, 0.074, 0.082, -0.012, { x: l * 0.108 }), A(0.325, 0.078, 0.078, 0.086, -0.012, { x: l * 0.108 })], { lados: 10 }), 'canela' + s, 0x5a3a26);
      C.add('couro', loft([A(0.925, 0.056, 0.058, 0.056, -0.008, { x: x(l) }), A(0.94, 0.06, 0.062, 0.06, -0.008, { x: x(l) }), A(1.05, 0.072, 0.074, 0.072, -0.008, { x: x(l) }), A(1.065, 0.069, 0.071, 0.069, -0.008, { x: x(l) })], { lados: 10 }), 'antebraco' + s, 0x3a2318); for (const y of [0.955, 1.03]) C.add('metal', loft([A(y, 0.069, 0.071, 0.069, -0.008, { x: x(l) }), A(y + 0.012, 0.071, 0.073, 0.071, -0.008, { x: x(l) })], { lados: 10 }), 'antebraco' + s, 0xa8742f);
      C.add('pano', loft([A(1.345, 0.106, 0.108, 0.108, -0.008, { x: l * 0.25 }), A(1.36, 0.112, 0.114, 0.114, -0.008, { x: l * 0.25 }), A(1.46, 0.108, 0.108, 0.108, -0.008, { x: l * 0.235 }), A(1.525, 0.066, 0.074, 0.074, -0.008, { x: l * 0.2 }), A(1.54, 0.02, 0.03, 0.03, -0.008, { x: l * 0.18 })], { lados: 12 }), manga(s), 0x6a5442);
      C.add('couro', tubo([[l * 0.1, 1.4, 0.158], [l * 0.13, 1.51, 0.08], [l * 0.12, 1.53, -0.02], [l * 0.02, 1.4, -0.135], [-l * 0.09, 1.2, -0.13], [-l * 0.15, 1.04, -0.1]], [0.02, 0.02, 0.02, 0.02, 0.02, 0.02], 6, 0.35), tronco, 0x4a2c1c); // alças cruzadas nas costas
      C.add('metal', new T.IcosahedronGeometry(0.014, 1), 'peito', 0xc8963e, { m: M(l * 0.1, 1.392, 0.168) });
    });
    // ombreira de couro só de um lado, com cravos
    for (let i = 0; i < 2; i++) C.add('couro', loft([A(1.38 - i * 0.055, 0.124 - i * 0.004, 0.126, 0.126, -0.008, { x: -0.258, iz: 0.2 }), A(1.45 - i * 0.05, 0.12 - i * 0.006, 0.12, 0.12, -0.008, { x: -0.25, iz: 0.2 }), A(1.54 - i * 0.06, 0.05 + i * 0.03, 0.06 + i * 0.03, 0.06 + i * 0.03, -0.008, { x: -0.205, iz: 0.2 })], { lados: 12 }), manga('D'), i ? 0x4a2c1c : 0x5f3a24);
    for (let i = 0; i < 5; i++) { const a = -0.6 - i * 0.48; C.add('metal', new T.IcosahedronGeometry(0.011, 0), manga('D'), 0xc8963e, { m: M(-0.255 + Math.sin(a) * 0.123, 1.4 + Math.sin(a) * 0.02, -0.008 + Math.cos(a) * 0.125) }); }
    // avental grosso, com barra costurada, bolso e queimados
    const wa = (v) => v.y > 1 ? tronco(v) : [['quadril', 0.5 + (v.y - 0.55)], ['coxaE', 0.25 - (v.y - 0.55) / 2], ['coxaD', 0.25 - (v.y - 0.55) / 2]];
    C.add('couro', loft([A(0.52, 0.222, 0.2, 0.1), A(0.56, 0.22, 0.198, 0.1), A(0.8, 0.208, 0.188, 0.1), A(1.0, 0.202, 0.176, 0.1), A(1.18, 0.198, 0.176, 0.1), A(1.36, 0.17, 0.162, 0.1), A(1.42, 0.135, 0.158, 0.1)], { lados: 10, arco: [-1.1, 1.1], esp: 0.016 }), wa, 0x8a5230, { pintar: (v, c, n) => { c.multiplyScalar(0.62 + v.y * 0.32); if (v.y < 0.57 || Math.abs(v.x) > 0.185) c.multiplyScalar(0.62); void n; } });
    C.add('couro', bloco(0.13, 0.1, 0.02, 0.008), 'quadril', 0x6b3e22, { m: M(0.06, 0.85, 0.192, -0.06) }); C.add('metal', bloco(0.014, 0.13, 0.012, 0.003), 'quadril', 0x9aa4b8, { m: M(0.04, 0.9, 0.2, 0, 0, 0.12) }); C.add('couro', loft([A(-0.05, 0.011), A(0.05, 0.012)], { lados: 6 }), 'quadril', 0x4a2a18, { m: M(0.085, 0.91, 0.2, 0, 0, -0.1) });
    C.add('couro', loft([A(0.985, 0.216, 0.19, 0.152), A(0.995, 0.222, 0.196, 0.158), A(1.04, 0.22, 0.194, 0.156), A(1.048, 0.212, 0.186, 0.15)], { lados: 16 }), 'quadril', 0x2f1c14); C.add('metal', bloco(0.08, 0.066, 0.022, 0.012), 'quadril', 0xc8963e, { m: M(0, 1.015, 0.196) }); C.add('metal', bloco(0.046, 0.034, 0.026, 0.006), 'quadril', 0x2f1c14, { m: M(0, 1.015, 0.198) });
    C.add('metal', bloco(0.05, 0.05, 0.1, 0.01), 'quadril', 0x6a7288, { m: M(-0.23, 0.93, 0.02) }); C.add('couro', loft([A(-0.2, 0.012), A(0.03, 0.011)], { lados: 6 }), 'quadril', 0x6b4529, { m: M(-0.23, 0.92, 0.02) });
    const m = cabeca(C, { pele, cabelo: 0x6a3a1c, olhos: 0x5a4028, sobrancelha: 4, esc: 1.2 }); barba(C, m, 0x7a4420, 0.13); for (let i = 0; i < 5; i++) C.add('cabelo', tubo([[-0.04 + i * 0.02, 1.61, 0.095], [-0.034 + i * 0.017, 1.55, 0.1], [-0.022 + i * 0.011, 1.49 - (i % 2) * 0.012, 0.085]], [0.016, 0.014, 0.002], 5), 'cabeca', i % 2 ? 0x8a5026 : 0x6e3c1c, { m });
    C.add('pano', loft([A(1.748, 0.097, 0.1, 0.118), A(1.753, 0.101, 0.104, 0.122), A(1.785, 0.102, 0.105, 0.123), A(1.79, 0.098, 0.1, 0.118)], { lados: 16 }), 'cabeca', 0x8b1f22, { m }); C.lados((l) => C.add('pano', tubo([[0, 1.77, -0.12], [l * 0.03, 1.72, -0.15], [l * 0.045, 1.63, -0.15]], [0.012, 0.022, 0.004], 5, 0.4), 'cabeca', 0x7a181c, { m }));
    return C.geometrias();
  },
  mercador: () => {
    const C = new Corpo(), pele = 0x8a5638, verde = 0x1f6a5e, ouro = 0xd9a441;
    troncoPano(C, 0xd8c6a0, { barriga: 0.05, larg: 1.08 }); braco(C, 0xd8c6a0, { grosso: 1.16, mao: pele, topo: 1.4 }); pernas(C, 0x3a2a3a); const wo = manga;
    C.lados((l, s) => {
      const x = l * 0.245; bota(C, l, s, 0x7a4a24, 'couro', { alto: 0.16, bico: 0.2 });
      C.add('pano', loft([A(0.92, 0.088, 0.094, 0.088, -0.01, { x }), A(0.945, 0.086, 0.09, 0.086, -0.01, { x }), A(1.0, 0.07, 0.074, 0.07, -0.01, { x }), A(1.1, 0.062, 0.064, 0.062, -0.01, { x })], { lados: 12, tampas: false }), 'antebraco' + s, verde, { pintar: (v, c) => { if (v.y < 0.947) c.set(ouro); } });
      C.add('pano', loft([A(1.29, 0.094, 0.098, 0.096, -0.008, { x }), A(1.31, 0.098, 0.102, 0.1, -0.008, { x }), A(1.32, 0.094, 0.098, 0.096, -0.008, { x }), A(1.42, 0.1, 0.104, 0.102, -0.008, { x: l * 0.238 }), A(1.5, 0.074, 0.08, 0.08, -0.008, { x: l * 0.212 }), A(1.53, 0.02, 0.03, 0.03, -0.008, { x: l * 0.19 })], { lados: 12 }), wo(s), verde, { pintar: (v, c) => { if (v.y < 1.315) c.set(ouro); } });
      // colete aberto com friso
      C.add('pano', loft([A(1.02, 0.214, 0.184, 0.146), A(1.1, 0.206, 0.178, 0.132), A(1.2, 0.202, 0.178, 0.128), A(1.33, 0.22, 0.17, 0.14), A(1.42, 0.212, 0.146, 0.14), A(1.49, 0.14, 0.104, 0.116)], { lados: 12, arco: l > 0 ? [0.36, 3.15] : [-3.15, -0.36], esp: 0.014 }), tronco, verde, { pintar: (v, c) => { if (v.z > 0.05 && Math.abs(v.x) < 0.085) c.set(ouro); else c.multiplyScalar(0.75 + (v.y - 1) * 0.6); } });
      C.add('metal', new T.TorusGeometry(0.014, 0.004, 5, 10), 'cabeca', ouro, { m: M(l * 0.115, 1.655, 0.0, 0, 1.2, 0) });
    });
    saia(C, 0x2b8574, { y0: 1.05, y1: 0.28, r0: 0.2, r1: 0.31, clara: ouro }); saia(C, 0xb8862f, { y0: 1.04, y1: 0.4, r0: 0.212, r1: 0.312, pregas: 9, arco: [-0.3, 0.3], esp: 0.01 });
    for (let i = 0; i < 3; i++) C.add('pano', loft([A(0.99 + i * 0.032, 0.214, 0.188, 0.152, 0, { iz: (i - 1) * 0.07 }), A(1.006 + i * 0.032, 0.232, 0.204, 0.166, 0, { iz: (i - 1) * 0.07 }), A(1.024 + i * 0.032, 0.214, 0.188, 0.152, 0, { iz: (i - 1) * 0.07 })], { lados: 16 }), 'quadril', i % 2 ? 0x9a2a24 : 0xb3362a);
    for (const [x, c] of [[0.13, 0xb3362a], [0.17, 0x9a2a24]]) C.add('pano', loft([A(0.62, 0.028, 0.008), A(0.7, 0.026, 0.01), A(1.0, 0.016, 0.012)], { lados: 6 }), 'quadril', c, { m: M(x, 0, 0.15, 0.06), pintar: (v, q) => { if (v.y < 0.66) q.set(ouro); } });
    // bolsa a tiracolo, colar e anéis
    C.add('couro', tubo([[0.15, 1.5, 0.05], [0.09, 1.42, 0.155], [-0.05, 1.22, 0.186], [-0.19, 1.05, 0.13]], [0.016, 0.016, 0.016, 0.016], 6, 0.4), tronco, 0x4a2c1a); C.add('couro', bloco(0.1, 0.13, 0.17, 0.03), 'quadril', 0x6b4028, { m: M(-0.265, 0.92, 0.04) }); C.add('couro', bloco(0.108, 0.06, 0.18, 0.02), 'quadril', 0x54301e, { m: M(-0.267, 0.965, 0.04) }); C.add('metal', new T.IcosahedronGeometry(0.014, 1), 'quadril', ouro, { m: M(-0.324, 0.94, 0.04) });
    for (let i = 0; i < 9; i++) { const a = -0.95 + i * 0.2375; C.add('metal', new T.IcosahedronGeometry(i === 4 ? 0.026 : 0.014, 1), 'peito', i === 4 ? 0x2fb89c : ouro, { m: M(Math.sin(a) * 0.12, 1.475 - Math.cos(a) * 0.075, 0.085 + Math.cos(a) * 0.075) }); }
    C.add('pano', loft([A(1.47, 0.15, 0.112, 0.12), A(1.5, 0.125, 0.108, 0.112), A(1.535, 0.098, 0.088, 0.096), A(1.565, 0.094, 0.084, 0.092)], { lados: 16, tampas: false }), 'peito', 0x8c2f6a);
    const m = cabeca(C, { pele, cabelo: 0x1a1210, olhos: 0x4a3018, sobrancelha: -4 }); barba(C, m, 0x1f1512, 0.05);
    for (let i = 0; i < 5; i++) C.add('pano', loft([A(-0.026, 0.1 - i * 0.012, 0.112 - i * 0.012), A(-0.012, 0.122 - i * 0.014, 0.132 - i * 0.014), A(0.01, 0.122 - i * 0.014, 0.132 - i * 0.014), A(0.026, 0.1 - i * 0.013, 0.108 - i * 0.013)], { lados: 16 }), 'cabeca', i % 2 ? 0xf0dcae : 0xcfa45e, { m: m.clone().multiply(M(0, 1.77 + i * 0.027, -0.008, 0.1, i * 0.5, (i % 2 ? 1 : -1) * 0.13)) });
    C.add('metal', new T.OctahedronGeometry(0.022), 'cabeca', 0x3fd0b0, { m: m.clone().multiply(M(0, 1.8, 0.13)) }); C.add('pano', tubo([[0, 1.82, 0.13], [0.006, 1.89, 0.13], [-0.004, 1.95, 0.1]], [0.006, 0.022, 0.002], 5, 0.3), 'cabeca', 0xb3362a, { m });
    C.add('metal', loft([A(1.86, 0.05, 0.054), A(1.9, 0.028, 0.03), A(1.925, 0.006, 0.006)], { lados: 12 }), 'cabeca', 0xe0b060, { m });
    return C.geometrias();
  },
  cronista: () => {
    const C = new Corpo(), pele = 0xd8a88c, roxo = 0x4a3a78, ouro = 0xc9a45a;
    troncoPano(C, roxo, { larg: 0.94 }); braco(C, roxo, { grosso: 1.05, mao: pele });
    C.lados((l, s) => { const x = l * 0.245; bota(C, l, s, 0x4a3024, 'couro', { alto: 0.12 }); C.add('pano', loft([A(0.905, 0.104, 0.114, 0.104, -0.01, { x }), A(0.93, 0.1, 0.108, 0.1, -0.01, { x }), A(1.02, 0.072, 0.076, 0.072, -0.01, { x }), A(1.14, 0.06, 0.062, 0.06, -0.01, { x })], { lados: 12, tampas: false }), 'antebraco' + s, 0x5d4a92, { pintar: (v, c) => { if (v.y < 0.935) c.set(ouro); } }); });
    saia(C, 0x54428a, { y0: 1.08, y1: 0.06, r0: 0.165, r1: 0.33, clara: ouro }); saia(C, 0x352858, { y0: 1.07, y1: 0.11, r0: 0.178, r1: 0.334, pregas: 9, arco: [-0.34, 0.34], esp: 0.012 }); C.lados((l) => saia(C, ouro, { y0: 1.07, y1: 0.11, r0: 0.182, r1: 0.34, pregas: 9, arco: l > 0 ? [0.3, 0.38] : [-0.38, -0.3], esp: 0.012 }));
    C.add('couro', loft([A(1.025, 0.17, 0.132, 0.132), A(1.035, 0.176, 0.138, 0.138), A(1.065, 0.172, 0.134, 0.134), A(1.075, 0.164, 0.126, 0.126)], { lados: 16 }), 'quadril', 0x5a3a22); C.add('metal', loft([A(-0.01, 0.034), A(0.006, 0.036), A(0.012, 0.022)], { lados: 8 }), 'quadril', ouro, { m: M(0, 1.05, 0.136, Math.PI / 2) });
    // livro, pergaminhos e chaves no cinto
    C.add('couro', bloco(0.045, 0.15, 0.12, 0.008), 'quadril', 0x7a2430, { m: M(0.2, 0.93, 0.05, 0, 0.1, 0.12) }); C.add('pano', bloco(0.034, 0.138, 0.112, 0.004), 'quadril', 0xe8d8b0, { m: M(0.203, 0.93, 0.058, 0, 0.1, 0.12) }); C.add('metal', bloco(0.05, 0.02, 0.124, 0.004), 'quadril', ouro, { m: M(0.2, 0.93, 0.05, 0, 0.1, 0.12) });
    for (const [x, a] of [[-0.17, 0.1], [-0.2, -0.08]]) { C.add('pano', loft([A(-0.1, 0.018), A(0.1, 0.018)], { lados: 8 }), 'quadril', 0xe0cc9c, { m: M(x, 0.95, 0.06, 0.2, 0, a) }); C.add('metal', loft([A(-0.012, 0.0205), A(0.012, 0.0205)], { lados: 8 }), 'quadril', 0xa82430, { m: M(x, 0.95, 0.06, 0.2, 0, a) }); }
    // xale com barra bordada e capuz caído
    C.add('pano', deformar(loft([A(1.24, 0.25, 0.186, 0.182), A(1.262, 0.252, 0.188, 0.184), A(1.268, 0.25, 0.186, 0.182), A(1.36, 0.238, 0.172, 0.168), A(1.45, 0.205, 0.146, 0.146), A(1.52, 0.125, 0.104, 0.114), A(1.55, 0.104, 0.092, 0.102)], { lados: 24 }), (v) => { v.y -= Math.max(0, 1.4 - v.y) * (0.5 * Math.max(0, 1 - Math.abs(v.x) / 0.2)); }), (v) => { const k = Math.max(0, Math.min(1, (Math.abs(v.x) - 0.15) / 0.12)) * 0.45; return [['peito', 1 - k], [v.x > 0 ? 'bracoE' : 'bracoD', k]]; }, 0x3b2d66, { pintar: (v, c) => { if (v.y < 1.266 - Math.max(0, 1 - Math.abs(v.x) / 0.2) * 0.067) c.set(ouro); } });
    const m = cabeca(C, { pele, cabelo: 0xe2e0ea, olhos: 0x6a7f9a, sobrancelha: -6, idade: 1, esc: 1.15 });
    C.add('cabelo', loft([A(1.62, 0.08, 0.004, 0.1, -0.022), A(1.7, 0.1, 0.02, 0.12, -0.012), A(1.76, 0.102, 0.05, 0.127, -0.006), A(1.79, 0.1, 0.098, 0.124), A(1.84, 0.074, 0.078, 0.092), A(1.868, 0.02, 0.02, 0.03)], { lados: 16 }), 'cabeca', 0xdad8e6, { m });
    for (let i = 0; i < 9; i++) { const a = -1.5 + i * 0.375; C.add('cabelo', tubo([[Math.sin(a) * 0.092, 1.78, Math.cos(a) * 0.094], [Math.sin(a) * 0.088, 1.845, Math.cos(a) * 0.05 - 0.02], [Math.sin(a) * 0.03, 1.86, -0.08]], [0.012, 0.02, 0.012], 5, 0.5), 'cabeca', i % 2 ? 0xeceaf4 : 0xc8c4d8, { m }); }
    C.add('cabelo', new T.IcosahedronGeometry(0.056, 1), 'cabeca', 0xeceaf4, { m: m.clone().multiply(M(0, 1.8, -0.135)) }); C.add('metal', loft([A(-0.09, 0.003), A(0.09, 0.005)], { lados: 5 }), 'cabeca', ouro, { m: m.clone().multiply(M(0, 1.81, -0.135, 0, 0, 1.2)) });
    C.add('pano', loft([A(1.49, 0.125, 0.09, 0.15, -0.02), A(1.55, 0.15, 0.09, 0.19, -0.03), A(1.6, 0.13, 0.05, 0.175, -0.04), A(1.58, 0.09, 0.03, 0.12, -0.04)], { lados: 18, tampas: false }), 'peito', 0x4a3a78);
    for (let i = 0; i < 7; i++) { const a = -0.8 + i * 0.267; C.add(i === 3 ? 'brilho' : 'metal', i === 3 ? new T.OctahedronGeometry(0.022) : new T.IcosahedronGeometry(0.008, 0), 'peito', i === 3 ? 0x6fd0ff : ouro, { m: M(Math.sin(a) * 0.11, 1.44 - Math.cos(a) * 0.08, 0.095 + Math.cos(a) * 0.068) }); }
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
