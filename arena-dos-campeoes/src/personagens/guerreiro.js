// GUERREIRO: primeiro campeão jogável. Espada longa, escudo do lobo e armadura de placas.
import * as T from 'three';
import { loft, bloco, deformar } from '../grafico/geometria.js';
import { materialPersonagem } from './superficie.js';
import { capaTextura } from '../grafico/texturas.js';
import { RAD, limitar } from '../nucleo/util.js';
import { Corpo, dobra, HEROICO, Humanoide, pegada, tronco } from './esqueleto.js';
import { Animador } from './animacoes.js';
import { GOLPES } from './golpes.js';
import { Capa } from './capa.js';
import { espadaLonga, escudo } from './armas.js';
import { cabecaPintada } from './rostos.js';
import { A, M, emblemaGeo, punho, pernas, bota, troncoPano } from './partes.js';

export const AÇO = 0x3d455e, CLARO = 0x8792ac, OURO = 0xd9983a;

/** Um material para o corpo todo. Quem precisa piscar ou sumir sozinho (inimigos) cria o seu. */
export const materiaisPersonagem = () => ({ unico: materialPersonagem() });

/** Couraça: peitoral esculpido em duas placas, gorjal alto e lâminas da cintura sobre couro. */
export function couraca(C, { base = AÇO, claro = CLARO, ouro = OURO, brasao = 'lobo', couro = 0x3a2620 } = {}) {
  const g = (a, c, l) => Math.exp(-(((a - c) / l) ** 2)), peit = (k) => (a) => { const b = Math.atan2(Math.sin(a), Math.cos(a)); return 1 + k * 0.5 * (g(Math.abs(b), 0.6, 0.5) - 0.8 * g(b, 0, 0.1)) + 0.02 * g(Math.abs(b), 1.57, 0.4); };
  const bico = (y0, k) => (v) => { if (v.z > 0 && v.y < y0 + 0.02) v.y -= k * Math.max(0, 1 - Math.abs(v.x) / 0.17); return v; };
  C.add('metal', deformar(loft([A(1.2, 0.17, 0.13, 0.12, 0, { f: peit(0.03) }), A(1.25, 0.196, 0.153, 0.134, 0, { f: peit(0.05) }), A(1.31, 0.216, 0.17, 0.142, 0, { f: peit(0.085) }), A(1.365, 0.224, 0.17, 0.146, 0, { f: peit(0.09) }), A(1.415, 0.212, 0.146, 0.142, 0, { f: peit(0.055) }), A(1.455, 0.182, 0.116, 0.126), A(1.49, 0.13, 0.092, 0.108)], { lados: 26 }), bico(1.2, 0.05)), tronco, claro, { pintar: (v, c) => { if (v.z < 0.02) c.set(base); else c.multiplyScalar(0.72 + 0.5 * limitar((v.y - 1.2) / 0.22)); } });
  // friso da barra e da cava, acompanhando o bico
  C.add('metal', deformar(loft([A(1.194, 0.174, 0.135, 0.124, 0, { f: peit(0.03) }), A(1.202, 0.18, 0.141, 0.13, 0, { f: peit(0.032) }), A(1.214, 0.182, 0.142, 0.131, 0, { f: peit(0.036) }), A(1.221, 0.179, 0.139, 0.128, 0, { f: peit(0.036) })], { lados: 26, tampas: false }), bico(1.2, 0.05)), tronco, ouro);
  C.lados((l) => C.add('metal', loft([A(1.24, 0.205, 0.165, 0.13, 0, { f: peit(0.05) }), A(1.31, 0.226, 0.183, 0.14, 0, { f: peit(0.085) }), A(1.37, 0.232, 0.181, 0.14, 0, { f: peit(0.09) }), A(1.418, 0.214, 0.153, 0.13, 0, { f: peit(0.055) })], { lados: 6, arco: l > 0 ? [0.62, 1.4] : [-1.4, -0.62], esp: 0.014 }), tronco, base));
  if (brasao) emblemaGeo(brasao, 0.125, 0.014).forEach((e) => C.add('metal', deformar(e, (v) => { v.z -= v.x * v.x * 2.6; }), 'peito', ouro, { m: M(0, 1.335, 0.186, -0.1) }));
  // lâminas da cintura, em bico, sobre couro
  C.add('couro', loft([A(1.0, 0.168, 0.128, 0.128), A(1.08, 0.15, 0.114, 0.112), A(1.16, 0.154, 0.116, 0.112), A(1.23, 0.18, 0.136, 0.122)], { lados: 14 }), tronco, couro);
  for (let i = 0; i < 4; i++) { const y = 1.035 + i * 0.043, r = 0.163 - (i > 0 ? 0.006 : 0) - (i === 1 || i === 2 ? 0.004 : 0); C.add('metal', deformar(loft([A(y - 0.012, r + 0.004, 0.129, 0.12), A(y + 0.026, r, 0.124, 0.116), A(y + 0.04, r - 0.008, 0.115, 0.108)], { lados: 18, arco: [-2.0, 2.0], esp: 0.008 }), (v) => { if (v.z > 0) v.y -= 0.03 * Math.max(0, 1 - Math.abs(v.x) / 0.14); }), tronco, i % 2 ? base : new T.Color(base).lerp(new T.Color(claro), 0.45)); }
  C.lados((l) => { C.add('couro', loft([A(1.05, 0.166, 0.126, 0.13), A(1.21, 0.186, 0.146, 0.134)], { lados: 2, arco: l > 0 ? [1.42, 1.66] : [-1.66, -1.42], esp: 0.01 }), tronco, 0x6b4028); C.add('metal', bloco(0.012, 0.03, 0.036, 0.004), tronco, ouro, { m: M(l * 0.172, 1.13, -0.005) }); });
  C.add('metal', loft([A(1.47, 0.15, 0.108, 0.118), A(1.5, 0.118, 0.1, 0.108, -0.006), A(1.545, 0.104, 0.094, 0.1, -0.01), A(1.565, 0.108, 0.1, 0.104, -0.012)], { lados: 14, tampas: false }), 'peito', base);
  C.add('metal', loft([A(1.56, 0.11, 0.102, 0.106, -0.012), A(1.572, 0.111, 0.103, 0.107, -0.012)], { lados: 14, tampas: false }), 'peito', ouro);
}

/** Ombreiras em três lâminas largas, com aresta central, friso e gola de proteção contra a lâmina. */
export function ombreiras(C, { base = AÇO, claro = CLARO, ouro = OURO, grande = 1, aba = true, espinhos = 0 } = {}) {
  C.lados((l, s) => {
    const x = l * 0.268, k = grande, i = -l * 0.3, o = { x, iz: i }, w = (p) => () => [['clavicula' + s, 1 - p], ['braco' + s, p]], fora = l > 0 ? Math.PI / 2 : -Math.PI / 2;
    const f = (q) => (a) => { const d = Math.atan2(Math.sin(a - fora), Math.cos(a - fora)); return 1 + q * Math.exp(-((d / 0.22) ** 2)); };
    const lamina = (y0, y1, r, cor, p, topo) => {
      const R = r * k, h = y0 - y1;
      C.add('metal', loft([A(y1, R * 1.05, R * 1.08, R * 1.08, -0.008, { ...o, f: f(0.13) }), A(y1 + h * 0.3, R, R * 1.05, R * 1.05, -0.008, { ...o, f: f(0.12) }), A(y1 + h * 0.65, R * 0.86, R * 0.92, R * 0.92, -0.008, { ...o, x: x - l * 0.005, f: f(0.1) }), A(y1 + h * 0.9, R * 0.58, R * 0.64, R * 0.64, -0.008, { ...o, x: x - l * 0.014, f: f(0.06) }), A(y0, R * topo, R * topo, R * topo, -0.008, { ...o, x: x - l * 0.018 })], { lados: 18 }), w(p), cor, { pintar: (v, c) => c.multiplyScalar(0.78 + 0.4 * limitar((v.y - y1) / h)) });
      C.add('metal', loft([A(y1 - 0.009, R * 1.07, R * 1.1, R * 1.1, -0.008, { ...o, f: f(0.13) }), A(y1 - 0.003, R * 1.1, R * 1.13, R * 1.13, -0.008, { ...o, f: f(0.13) }), A(y1 + 0.008, R * 1.08, R * 1.11, R * 1.11, -0.008, { ...o, f: f(0.13) })], { lados: 18, tampas: false }), w(p), ouro);
    };
    lamina(1.43, 1.312, 0.084, base, 1, 0.75); lamina(1.5, 1.375, 0.103, new T.Color(base).lerp(new T.Color(claro), 0.35), 0.8, 0.65); lamina(1.6, 1.445, 0.126, claro, 0.5, 0.2);
    if (aba) { const g = (e) => [A(1.55, 0.082 + e, 0.1 + e, 0.1 + e, -0.008, { x: x - l * 0.024, iz: i * 0.6 }), A(1.592, 0.098 + e, 0.115 + e, 0.115 + e, -0.008, { x: x - l * 0.034, iz: i * 0.6 }), A(1.626, 0.105 + e, 0.122 + e, 0.122 + e, -0.008, { x: x - l * 0.046, iz: i * 0.6 })]; C.add('metal', loft(g(0), { lados: 9, arco: l > 0 ? [-2.7, -0.4] : [0.4, 2.7], esp: 0.012 }), w(0.35), base); C.add('metal', loft(g(0.003).slice(2).concat(A(1.636, 0.109, 0.126, 0.126, -0.008, { x: x - l * 0.049, iz: i * 0.6 })), { lados: 9, arco: l > 0 ? [-2.7, -0.4] : [0.4, 2.7], esp: 0.018 }), w(0.35), ouro); }
    for (const z of [-0.075, 0.06]) C.add('metal', new T.IcosahedronGeometry(0.013, 1), w(0.5), ouro, { m: M(x + l * 0.088 * k, 1.485, z * k) });
    for (let n = 0; n < espinhos; n++) { const a = fora + (n - (espinhos - 1) / 2) * 0.7; C.add('metal', loft([A(0, 0.024), A(0.05, 0.017), A(0.13, 0.001)], { lados: 5 }), w(0.5), 0x2a2832, { m: M(x + Math.sin(a) * 0.075 * k - l * 0.012, 1.555, -0.008 + Math.cos(a) * 0.09 * k, Math.cos(a) * 0.6, 0, -Math.sin(a) * 0.75) }); }
  });
}

export function manoplas(C, { base = AÇO, claro = CLARO, ouro = OURO, mao = 0x3a3f50, nu = false } = {}) {
  C.lados((l, s) => {
    const x = l * 0.245, z = -0.01;
    if (!nu) C.add('metal', loft([A(1.2, 0.06, 0.062, 0.06, z, { x }), A(1.27, 0.07, 0.074, 0.07, z, { x }), A(1.335, 0.073, 0.077, 0.074, z, { x })], { lados: 10 }), 'braco' + s, base);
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

/** Cinturão duplo, tiras de couro, escarcelas em camadas e tabardo de ponta rasgada. */
export function cintura(C, { base = AÇO, claro = CLARO, ouro = OURO, couro = 0x5a3524, pano = 0x9c1420 } = {}) {
  const w = (peso) => (v) => { const t = limitar((0.98 - v.y) / 0.2) * peso, k = limitar(0.5 + v.x * 6); return [['quadril', 1 - t], ['coxaE', t * k], ['coxaD', t * (1 - k)]]; };
  C.add('couro', loft([A(0.98, 0.18, 0.136, 0.14), A(0.99, 0.186, 0.142, 0.146), A(1.03, 0.18, 0.138, 0.138), A(1.038, 0.172, 0.13, 0.13)], { lados: 18 }), 'quadril', couro);
  C.add('couro', loft([A(0.945, 0.192, 0.15, 0.154, 0, { iz: 0.12 }), A(0.985, 0.19, 0.147, 0.15, 0, { iz: 0.12 })], { lados: 18, tampas: false }), 'quadril', new T.Color(couro).multiplyScalar(0.7));
  C.add('metal', loft([A(-0.014, 0.044, 0.036), A(0.002, 0.05, 0.042), A(0.012, 0.036, 0.03)], { lados: 8, fase: 0.39 }), 'quadril', ouro, { m: M(0, 1.008, 0.142, Math.PI / 2) }); C.add('metal', new T.OctahedronGeometry(0.017), 'quadril', 0xb01824, { m: M(0, 1.008, 0.158, 0, 0, 0, [1, 1, 0.6]) });
  // tiras de couro por baixo, escarcelas de aço por cima
  for (let i = 0; i < 13; i++) { const a = 0.42 + (i / 12) * (Math.PI * 2 - 0.84); C.add('couro', loft([A(0.72 + (i % 2) * 0.02, 0.222, 0.186, 0.196), A(0.86, 0.205, 0.168, 0.178), A(0.985, 0.18, 0.138, 0.142)], { lados: 2, arco: [a - 0.2, a + 0.2], esp: 0.008 }), w(0.75), new T.Color(couro).multiplyScalar(0.55 + (i % 3) * 0.12)); }
  C.lados((l) => {
    [[0.4, 1.16], [1.22, 2.06], [2.12, 2.72]].forEach(([a, b], n) => { for (let i = 0; i < 3; i++) {
      const y = 0.985 - i * 0.066, r = 0.192 + i * 0.016 + (n === 1 ? 0.006 : 0), arco = l > 0 ? [a, b] : [-b, -a], ult = i === 2;
      C.add('metal', loft([A(y - 0.086, r + 0.024, r * 0.84 + 0.02, r * 0.87 + 0.02), A(y - 0.03, r + 0.013, r * 0.83 + 0.01, r * 0.86 + 0.01), A(y, r - 0.004, r * 0.79, r * 0.81)], { lados: 5, arco, esp: 0.012 }), w(0.62), ult ? claro : i ? new T.Color(base).lerp(new T.Color(claro), 0.3) : base, { pintar: (v, c) => c.multiplyScalar(0.8 + 0.4 * limitar((v.y - y + 0.086) / 0.086)) });
      if (ult) C.add('metal', loft([A(y - 0.094, r + 0.028, r * 0.84 + 0.024, r * 0.87 + 0.024), A(y - 0.08, r + 0.027, r * 0.84 + 0.023, r * 0.87 + 0.023)], { lados: 5, arco, esp: 0.018 }), w(0.62), ouro);
    } });
  });
  // tabardo com barra dourada e ponta
  C.add('pano', deformar(loft([A(1.0, 0.18, 0.15, 0.14), A(0.86, 0.2, 0.17, 0.15), A(0.72, 0.21, 0.182, 0.16), A(0.6, 0.225, 0.19, 0.16), A(0.535, 0.235, 0.193, 0.16), A(0.5, 0.24, 0.194, 0.16)], { lados: 8, arco: [-0.42, 0.42], esp: 0.009 }), (v) => { if (v.y < 0.62) v.y += 0.09 * (Math.abs(v.x) / 0.1) - 0.05 + Math.sin(v.x * 95) * 0.008; v.z += Math.cos(v.x * 46) * 0.007; }), w(0.8), pano, { pintar: (v, c) => { const b = 0.45 + 0.9 * Math.abs(v.x) + 0.02; c.multiplyScalar(0.62 + 0.5 * limitar((v.y - 0.45) / 0.5)); if (Math.abs(v.x) > 0.078 || v.y < b + 0.01) c.set(ouro).multiplyScalar(0.6); } });
  C.add('couro', bloco(0.08, 0.09, 0.055, 0.016), 'quadril', 0x6b4028, { m: M(-0.165, 0.975, 0.115, 0, -0.75, 0) }); C.add('couro', bloco(0.086, 0.035, 0.062, 0.012), 'quadril', 0x54301e, { m: M(-0.166, 1.006, 0.116, 0, -0.75, 0) }); C.add('metal', bloco(0.02, 0.02, 0.066, 0.004), 'quadril', ouro, { m: M(-0.168, 0.985, 0.118, 0, -0.75, 0) });
  C.add('couro', loft([A(-0.035, 0.014, 0.014), A(-0.03, 0.024, 0.02), A(0.02, 0.022, 0.02), A(0.03, 0.012, 0.012)], { lados: 8 }), 'quadril', 0x7a4a2a, { m: M(0.17, 0.965, 0.115) });
}

export const PELE = 0xd98a62, VINCO = 0x8a3a24;
/** Braço forte à mostra: deltoide, bíceps e antebraço, com os vincos pintados como no resto da pele. */
export function bracoNu(C, { pele = PELE, vinco = VINCO, k = 1, ate = 0.92, topo = 9 } = {}) {
  const cv = new T.Color(vinco), cl = new T.Color(pele).lerp(new T.Color(0xffd0a0), 0.45);
  C.lados((l, s) => {
    const x = l * 0.245, r = (n) => n * k, b = (v) => v.y > 1.42 ? [['clavicula' + s, 0.35], ['braco' + s, 0.65]] : dobra('braco' + s, 'antebraco' + s, 1.17, 0.045)(v);
    C.add('pele', loft([A(ate, r(0.036), r(0.038), r(0.036), -0.008, { x }), A(1.0, r(0.045), r(0.047), r(0.046), -0.008, { x }), A(1.09, r(0.058), r(0.056), r(0.056), -0.01, { x }), A(1.14, r(0.054), r(0.05), r(0.054), -0.012, { x }), A(1.175, r(0.048), r(0.049), r(0.05), -0.012, { x }), A(1.205, r(0.053), r(0.058), r(0.056), -0.01, { x }), A(1.255, r(0.064), r(0.075), r(0.066), -0.006, { x }), A(1.31, r(0.067), r(0.077), r(0.071), -0.006, { x }), A(1.355, r(0.064), r(0.068), r(0.069), -0.008, { x }), A(1.4, r(0.07), r(0.072), r(0.072), -0.008, { x }), A(1.49, r(0.06), r(0.062), r(0.062), -0.008, { x: l * 0.228 }), A(1.53, r(0.03), r(0.03), r(0.03), -0.008, { x: l * 0.21 })].filter((q) => q.c[1] <= topo), { lados: 14 }), b, pele, { pintar: (v, c) => {
      const px = (v.x - x) * l, a = Math.atan2(px, v.z + 0.008), t = (q, w) => Math.exp(-(((v.y - q) / w) ** 2)); c.lerp(cl, limitar(0.5 * t(1.29, 0.045) * Math.max(0, Math.cos(a - 0.3)) + 0.3 * t(1.08, 0.04))); c.lerp(cv, limitar(0.75 * t(1.355, 0.012) + 0.6 * t(1.188, 0.014) * Math.max(0, Math.cos(a)) + 0.35 * Math.max(0, -px / 0.06))); } });
  });
}

let geo = null;
function modelar() {
  if (geo) return geo;
  const C = new Corpo();
  troncoPano(C, 0x211d28); bracoNu(C); pernas(C, 0x25212c, { grosso: 1.05 });
  couraca(C); ombreiras(C); manoplas(C, { nu: true }); grevas(C); cintura(C);
  cabecaPintada(C);
  // cachecol: duas voltas com dobras irregulares
  const dobras = (f, k) => (a) => 1 + Math.sin(a * 5 + f) * k + Math.sin(a * 9 + f * 2) * k * 0.6, v = 0xa81622;
  C.add('pano', loft([A(1.482, 0.105, 0.1, 0.1, 0.004, { f: dobras(0, 0.05) }), A(1.5, 0.138, 0.134, 0.126, 0.002, { f: dobras(0.4, 0.06) }), A(1.532, 0.136, 0.132, 0.122, 0, { f: dobras(0.9, 0.05) }), A(1.556, 0.108, 0.104, 0.1, -0.002, { f: dobras(1.2, 0.04) }), A(1.55, 0.075, 0.07, 0.07, -0.002)], { lados: 18, tampas: false }), 'peito', v);
  C.add('pano', loft([A(1.545, 0.095, 0.09, 0.092, 0, { f: dobras(2, 0.05), ix: 0.12 }), A(1.562, 0.118, 0.116, 0.11, 0, { f: dobras(2.4, 0.06), ix: 0.12 }), A(1.588, 0.112, 0.108, 0.106, -0.002, { f: dobras(3, 0.05), ix: 0.12 }), A(1.6, 0.085, 0.08, 0.084, -0.004, { ix: 0.12 }), A(1.585, 0.062, 0.058, 0.064, -0.006)], { lados: 18, tampas: false }), () => [['peito', 0.55], ['pescoco', 0.45]], 0xbd1c29);
  C.add('pano', loft([A(1.385, 0.004, 0.006, 0.006, 0.212, { x: 0.092 }), A(1.425, 0.04, 0.012, 0.01, 0.192, { x: 0.075 }), A(1.47, 0.05, 0.02, 0.014, 0.148, { x: 0.05 }), A(1.53, 0.035, 0.02, 0.02, 0.108, { x: 0.04 })], { lados: 7 }), 'peito', 0x98131f);
  // broches da capa
  C.lados((l) => C.add('metal', loft([A(-0.01, 0.022), A(0.004, 0.026), A(0.013, 0.014)], { lados: 8 }), 'peito', OURO, { m: M(l * 0.13, 1.475, 0.108, 1.0, 0, -l * 0.35) }));
  return (geo = C.geometrias({ prop: HEROICO, cel: 0.034 }));
}

/**
 * Contrato que todo campeão segue. Um modelo GLB futuro só precisa entregar os mesmos campos:
 * grupo (posicionado pelo jogo), malhaCapa (em espaço do mundo), atualizar(dt, vel, op), tocar(gesto), trocarCapa(),
 * golpear(id) e lamina(a, b), usados pelo combate.
 */
export class Guerreiro extends Humanoide {
  constructor(mats, capa = { cor: '#8f1420', claro: '#c62836' }) {
    super(modelar(), mats, 1.04);
    this.espada = espadaLonga(mats); this.espada.position.set(0, pegada(this.prop), 0); this.prender('maoD', this.espada);
    this.escudo = escudo(mats); this.escudo.position.set(0.105, -0.12, 0.015); this.escudo.quaternion.setFromEuler(new T.Euler(68 * RAD, 0, 0)).multiply(new T.Quaternion().setFromEuler(new T.Euler(0, 82 * RAD, 0)));
    this.prender('antebracoE', this.escudo);
    this.animador = new Animador(this, 'guerreiro', { escala: 1.04, ocioso: ['inspecionar', 'alongar'] });
    this.animador.atualizar(1, 0);
    this.capa = new Capa(this, capaTextura(capa.cor, capa.claro, 'lobo')); this.malhaCapa = this.capa.malha;
  }
  tocar(g) { this.animador.tocar(g); }
  golpear(id, entrada) { this.animador.golpear(GOLPES[id], entrada); }
  /** Base e ponta da lâmina no mundo, para o rastro e os impactos. */
  lamina(a, b) { const m = this.ossos.maoD.matrixWorld; const y = pegada(this.prop); a.set(0, y, 0.3).applyMatrix4(m); b.set(0, y, 1.06).applyMatrix4(m); }
  trocarCapa(c) { this.capa.trocarTextura(capaTextura(c.cor, c.claro, 'lobo')); }
  atualizar(dt, vel, op = {}) { this.animador.atualizar(dt, vel, op); this.capa.atualizar(dt, op.chao ?? this.grupo.position.y, op.vento ?? 1); }
}
