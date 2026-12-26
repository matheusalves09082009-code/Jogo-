// Peças anatômicas e de vestuário, combinadas para criar cada personagem.
import * as T from 'three';
import { loft, tubo, bloco, recorte, deformar } from '../grafico/geometria.js';
import { CAMINHOS } from '../grafico/texturas.js';
import { RAD, semente } from '../nucleo/util.js';
import { dobra, tronco } from './esqueleto.js';

export const M = (x, y, z, rx = 0, ry = 0, rz = 0, s = 1) => new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)), Array.isArray(s) ? new T.Vector3(...s) : new T.Vector3(s, s, s));
// anel: altura, raio lateral, frente, trás, deslocamento z
const A = (y, rx, rf = rx, rb = rf, z = 0, o = {}) => ({ c: [o.x || 0, y, z], rx, rf, rb, ...o });
export { A };

/** Emblema vetorial em relevo (o mesmo desenho da capa e das bandeiras). */
export function emblemaGeo(nome, tam, prof) {
  const subs = CAMINHOS[nome].split('Z').filter((s) => s.trim()).map((s) => {
    const n = s.replace(/([HV])(\d+)/g, ' $1$2 ').match(/[HV]?-?\d+/g), pts = [];
    for (let i = 0; i < n.length;) {
      const u = pts[pts.length - 1];
      if (n[i][0] === 'H') pts.push([+n[i++].slice(1), u[1]]); else if (n[i][0] === 'V') pts.push([u[0], +n[i++].slice(1)]);
      else pts.push([+n[i], +n[i + 1]]), (i += 2);
    }
    return pts.map(([x, y]) => [((x - 50) / 100) * tam, ((50 - y) / 100) * tam]);
  });
  // a coroa é formada por duas peças separadas; o lobo tem furos
  return nome === 'coroa' ? subs.map((s) => recorte(s, prof)) : [recorte(subs[0], prof, { furos: subs.slice(1) })];
}

export function cabeca(C, { pele, cabelo = 0x17131f, olhos = 0x3f8fd0, esc = 1.18, sobrancelha = 8, idade = 0 } = {}) {
  const m = new T.Matrix4().makeTranslation(0, 1.585, 0).multiply(new T.Matrix4().makeScale(esc, esc, esc)).multiply(new T.Matrix4().makeTranslation(0, -1.585, 0));
  const o = { m }, ck = 'cabeca', rosto = (v, c, n) => { // bochechas e sombras do rosto pintadas nos vértices
    const y = (v.y - 1.585) / esc; if (n.y < -0.35) c.multiplyScalar(0.72);
    if (y > 0.07 && y < 0.115 && Math.abs(v.x) > 0.045) c.lerp(new T.Color(0xb8574a), 0.16);
    if (y > 0.115 && y < 0.15 && v.z > 0.07) c.multiplyScalar(0.84);
  };
  C.add('pele', loft([A(1.5, 0.066, 0.06, 0.066, -0.012), A(1.56, 0.06, 0.054, 0.062, -0.01), A(1.65, 0.06, 0.05, 0.062, 0)], { lados: 10 }), (v) => v.y > 1.57 ? [['cabeca', 1]] : [['pescoco', 1]], pele);
  const face = (a) => 1 + 0.02 * Math.cos(a * 2);
  C.add('pele', loft([
    A(1.583, 0.026, 0.072, 0.02, 0.012), A(1.596, 0.046, 0.087, 0.045, 0.01, { f: face }), A(1.628, 0.07, 0.095, 0.07, 0.006, { f: face }), A(1.66, 0.084, 0.095, 0.09, 0.004, { f: face }),
    A(1.69, 0.091, 0.096, 0.1), A(1.713, 0.092, 0.089, 0.107), A(1.733, 0.092, 0.1, 0.112), A(1.765, 0.091, 0.1, 0.115), A(1.805, 0.083, 0.088, 0.108), A(1.84, 0.058, 0.06, 0.08), A(1.856, 0.02, 0.02, 0.03)], { lados: 16 }), ck, pele, { ...o, pintar: rosto });
  // nariz
  C.add('pele', loft([A(1.666, 0.013, 0.01, 0.02, 0.094), A(1.673, 0.015, 0.021, 0.02, 0.094), A(1.7, 0.009, 0.013, 0.02, 0.09), A(1.732, 0.008, 0.007, 0.02, 0.092)], { lados: 6, fase: Math.PI }), ck, pele, o);
  // boca
  C.add('pele', bloco(0.044, 0.006, 0.014, 0.002), ck, 0x6d2f2b, { m: m.clone().multiply(M(0, 1.637, 0.0985)) });
  C.add('pele', bloco(0.03, 0.007, 0.014, 0.002), ck, new T.Color(pele).lerp(new T.Color(0xa8483f), 0.35), { m: m.clone().multiply(M(0, 1.629, 0.0975)) });
  C.lados((l) => {
    const mm = (...a) => ({ m: m.clone().multiply(M(...a)) });
    C.add('pele', new T.SphereGeometry(0.0165, 8, 6), ck, 0xf3efe6, mm(l * 0.037, 1.711, 0.079, 0, l * 0.32, 0, [1.15, 0.72, 0.6]));
    C.add('pele', new T.SphereGeometry(0.0088, 7, 5), ck, olhos, mm(l * 0.0355, 1.711, 0.0875, 0, l * 0.3, 0, [1, 1.15, 0.42]));
    C.add('pele', new T.SphereGeometry(0.0048, 6, 4), ck, 0x08060c, mm(l * 0.035, 1.711, 0.0906, 0, l * 0.3, 0, [1, 1.2, 0.5]));
    C.add('pele', bloco(0.04, 0.005, 0.012, 0.002), ck, 0x2a1512, mm(l * 0.038, 1.7225, 0.0875, 0, l * 0.36, l * 0.1)); // pálpebra
    C.add('cabelo', bloco(0.049, 0.0115, 0.016, 0.003), ck, cabelo, mm(l * 0.04, 1.739, 0.0915, 0, l * 0.34, l * sobrancelha * RAD));
    C.add('pele', loft([A(-0.026, 0.006, 0.011), A(0, 0.009, 0.017), A(0.024, 0.008, 0.019), A(0.034, 0.004, 0.009)], { lados: 6 }), ck, pele, mm(l * 0.094, 1.7, -0.002, 0, -l * 0.3, -l * 0.18));
    if (idade) C.add('pele', bloco(0.004, 0.034, 0.008, 0.001), ck, new T.Color(pele).multiplyScalar(0.6), mm(l * 0.036, 1.655, 0.086, 0, 0, l * 0.35));
  });
  return m;
}

/** Cabelo repicado, penteado para trás, em mechas curvas com volume. */
export function cabeloRepicado(C, m, cor, claro) {
  const al = semente(12), cn = (k) => new T.Color(cor).lerp(new T.Color(claro), k);
  C.add('cabelo', loft([A(1.655, 0.088, 0.012, 0.106, -0.014), A(1.7, 0.099, 0.022, 0.12, -0.01), A(1.745, 0.101, 0.05, 0.127, -0.006), A(1.775, 0.101, 0.102, 0.126, -0.002), A(1.815, 0.095, 0.1, 0.118), A(1.85, 0.072, 0.076, 0.09), A(1.872, 0.022, 0.024, 0.03)], { lados: 14 }), 'cabeca', cor, { m });
  // mecha: nasce no crânio em (ângulo, altura), parte na direção dir e cai com a gravidade
  const mecha = (a, y, dir, comp, queda, larg, tom) => {
    const r = 0.092 * Math.sqrt(Math.max(0.05, 1 - Math.max(0, (y - 1.775) / 0.1) ** 2)), x = Math.sin(a) * r, z = Math.cos(a) * r * 1.12 - 0.004;
    const d = new T.Vector3(...dir).normalize(), q = (k) => [x + d.x * comp * k, y + d.y * comp * k - queda * comp * k * k, z + d.z * comp * k];
    C.add('cabelo', tubo([q(-0.12), q(0.3), q(0.68), q(1)], [larg * 0.8, larg, larg * 0.62, 0.001], 5, 0.66), 'cabeca', cn(tom), { m });
  };
  const va = () => (al() - 0.5) * 0.24;
  for (let i = 0; i < 8; i++) { const a = -1.6 + i * 0.457; mecha(a, 1.822, [Math.sin(a) * 0.8 + va(), 0.75 + va(), 0.2 + va()], 0.1 + al() * 0.025, 0.45, 0.033, al() * 0.55); } // topete
  for (let i = 0; i < 9; i++) { const a = 1.5 + i * 0.4; mecha(a, 1.832, [Math.sin(a) * 0.7 + va(), 0.5 + va(), Math.cos(a) * 0.6 - 0.3], 0.1 + al() * 0.02, 0.6, 0.034, al() * 0.5); }
  for (let i = 0; i < 7; i++) { const a = i * 0.9; mecha(a, 1.862, [Math.sin(a) * 0.6, 0.6, Math.cos(a) * 0.35 - 0.55], 0.095 + al() * 0.02, 0.62, 0.034, al() * 0.5); }
  for (let i = 0; i < 6; i++) mecha(-0.8 + i * 0.32, 1.8, [0.35 + i * 0.05, 0.1, 0.62], 0.082 + (i % 2) * 0.02, 0.85, 0.026, al() * 0.6); // franja de lado
  for (const [y, n, c, q] of [[1.79, 9, 0.095, 0.55], [1.74, 9, 0.085, 0.75], [1.69, 8, 0.075, 0.9]]) for (let i = 0; i < n; i++) {
    const a = 1.25 + ((i + (y > 1.75 ? 0 : 0.5)) / n) * 3.9; mecha(a, y, [Math.sin(a) * 0.6 + va(), 0.12, Math.cos(a) * 0.6 - 0.35 + va()], c + al() * 0.02, q, 0.032, al() * 0.45);
  }
  C.lados((l) => mecha(l * 1.32, 1.72, [l * 0.12, -1, 0.12], 0.065, 0, 0.02, 0.1)); // costeletas
}

export function barba(C, m, cor, compr = 0.09) {
  C.add('cabelo', loft([A(1.605 - compr, 0.012, 0.018, 0.012, 0.075), A(1.6 - compr * 0.45, 0.042, 0.035, 0.03, 0.062), A(1.592, 0.068, 0.05, 0.05, 0.053), A(1.622, 0.083, 0.05, 0.05, 0.05), A(1.655, 0.092, 0.03, 0.05, 0.028), A(1.7, 0.094, 0.008, 0.03, 0.012)], { lados: 10 }), 'cabeca', cor, { m });
  C.lados((l) => C.add('cabelo', tubo([[0.003 * l, 1.655, 0.1], [0.026 * l, 1.65, 0.102], [0.055 * l, 1.628, 0.088]], [0.01, 0.011, 0.002], 5), 'cabeca', cor, { m }));
}

export function braco(C, cor, { grosso = 1, mao = null, ate = 0.9 } = {}) {
  C.lados((l, s) => {
    const x = l * 0.245, b = (v) => v.y > 1.42 ? [['clavicula' + s, 0.35], ['braco' + s, 0.65]] : dobra('braco' + s, 'antebraco' + s, 1.17, 0.045)(v), r = (n) => n * grosso;
    C.add('pano', loft([A(ate, r(0.034), r(0.036), r(0.034), -0.008, { x }), A(1.02, r(0.043), r(0.045), r(0.043), -0.008, { x }), A(1.12, r(0.051), r(0.052), r(0.05), -0.01, { x }), A(1.17, r(0.047), r(0.046), r(0.05), -0.012, { x }), A(1.22, r(0.052), r(0.054), r(0.052), -0.01, { x }), A(1.33, r(0.063), r(0.066), r(0.063), -0.008, { x }), A(1.43, r(0.07), r(0.07), r(0.07), -0.008, { x }), A(1.5, r(0.052), r(0.055), r(0.055), -0.008, { x: l * 0.225 })], { lados: 10 }), b, cor);
    if (mao) punho(C, l, s, mao, 'pele');
  });
}

/** Mão fechada: palma, quatro dedos dobrados e polegar. O eixo da empunhadura fica em z. */
export function punho(C, l, s, cor, mat, esc = 1) {
  const x = l * 0.245, o = 'mao' + s, e = esc;
  C.add(mat, loft([A(0.832, 0.024 * e, 0.038 * e, 0.036 * e, 0, { x: x + l * 0.008 }), A(0.86, 0.03 * e, 0.044 * e, 0.042 * e, 0, { x: x + l * 0.006 }), A(0.895, 0.028 * e, 0.036 * e, 0.036 * e, 0, { x }), A(0.925, 0.028 * e, 0.032 * e, 0.032 * e, -0.004, { x })], { lados: 8, }), o, cor);
  for (let i = 0; i < 4; i++) {
    const z = (0.031 - i * 0.0205) * e, y = 0.843 - (i === 0 || i === 3 ? 0 : 0.004);
    C.add(mat, tubo([[x + l * 0.026, y + 0.012, z], [x + l * 0.022, y - 0.018, z], [x - l * 0.006, y - 0.028, z], [x - l * 0.026, y - 0.012, z], [x - l * 0.02, y + 0.008, z]], [0.012 * e, 0.0125 * e, 0.012 * e, 0.011 * e, 0.008 * e], 6), o, cor);
  }
  C.add(mat, tubo([[x - l * 0.006, 0.886, 0.03], [x - l * 0.028, 0.862, 0.044 * e], [x - l * 0.034, 0.836, 0.034 * e]], [0.014 * e, 0.0135 * e, 0.009 * e], 6), o, cor);
}

export function pernas(C, cor, { grosso = 1 } = {}) {
  C.lados((l, s) => {
    const x = l * 0.108, r = (n) => n * grosso, w = (v) => { if (v.y > 0.84) { const k = Math.min(1, (v.y - 0.84) / 0.14); return [['quadril', k], ['coxa' + s, 1 - k]]; } return dobra('coxa' + s, 'canela' + s, 0.515, 0.045)(v); };
    C.add('pano', loft([A(0.1, r(0.04), r(0.042), r(0.044), -0.018, { x }), A(0.25, r(0.05), r(0.048), r(0.058), -0.012, { x }), A(0.36, r(0.057), r(0.052), r(0.068), -0.01, { x }), A(0.47, r(0.054), r(0.054), r(0.055), 0, { x }), A(0.52, r(0.057), r(0.062), r(0.054), 0.002, { x }), A(0.58, r(0.062), r(0.066), r(0.062), 0, { x }), A(0.74, r(0.08), r(0.083), r(0.084), 0, { x }), A(0.88, r(0.092), r(0.094), r(0.1), -0.002, { x: l * 0.104 }), A(0.97, r(0.088), r(0.09), r(0.1), -0.004, { x: l * 0.092 })], { lados: 10 }), w, cor);
  });
}

/** Pé ou bota: perfil ao longo de z, sola plana. */
export function bota(C, l, s, cor, mat, { alto = 0.2, larg = 1, bico = 0.17, sola = 0x1c1418, cano = true } = {}) {
  const x = l * 0.112, g = loft([A(-0.092, 0.028, 0.03), A(-0.075, 0.042, 0.046), A(-0.02, 0.046, 0.066), A(0.04, 0.05, 0.058), A(0.1, 0.055, 0.042), A(bico - 0.03, 0.046, 0.034), A(bico, 0.022, 0.018)].map((r) => ({ ...r, rx: r.rx * larg, q: 2.6 })), { lados: 10 });
  g.rotateX(Math.PI / 2); // y (comprimento) vira z
  deformar(g, (v) => { v.y = Math.max(v.y + 0.052, 0.016); v.x += x + l * v.z * 0.1; });
  C.add(mat, g, 'pe' + s, cor);
  const so = loft([A(0, 0.052 * larg, bico + 0.004, 0.098, 0, { q: 2.8 }), A(0.022, 0.054 * larg, bico + 0.006, 0.1, 0, { q: 2.8 })], { lados: 12 }); deformar(so, (v) => { v.x += x + l * v.z * 0.1; });
  C.add('pano', so, 'pe' + s, sola);
  if (cano) C.add(mat, loft([A(0.06, 0.05, 0.05, 0.055, -0.02, { x: l * 0.108 }), A(alto * 0.7, 0.054, 0.054, 0.06, -0.018, { x: l * 0.108 }), A(alto, 0.062, 0.06, 0.07, -0.014, { x: l * 0.108 })], { lados: 10 }), dobra('canela' + s, 'pe' + s, 0.11, 0.03), cor);
}

export function troncoPano(C, cor, { barriga = 0, larg = 1 } = {}) {
  const b = barriga;
  C.add('pano', loft([A(0.88, 0.14 * larg, 0.1, 0.11), A(0.96, 0.168 * larg, 0.12 + b * 0.5, 0.128), A(1.06, 0.152 * larg + b * 0.4, 0.11 + b, 0.108), A(1.16, 0.155 * larg + b * 0.4, 0.114 + b, 0.106), A(1.28, 0.19 * larg, 0.135 + b * 0.5, 0.12), A(1.38, 0.205 * larg, 0.132, 0.126), A(1.46, 0.178 * larg, 0.1, 0.114), A(1.505, 0.095, 0.075, 0.09, -0.008), A(1.525, 0.07, 0.062, 0.07, -0.01)], { lados: 14 }), tronco, cor);
}

/** Saia de túnica ou manto, com pregas. Acompanha as pernas. */
export function saia(C, cor, { y0 = 1.0, y1 = 0.2, r0 = 0.17, r1 = 0.3, pregas = 9, arco = null, esp = 0.012, clara = null } = {}) {
  const pr = (k) => (a) => 1 + Math.sin(a * pregas) * 0.055 * k, N = 6, aneis = [];
  for (let i = 0; i <= N; i++) { const t = i / N, r = r0 + (r1 - r0) * t ** 0.85; aneis.push(A(y0 + (y1 - y0) * t, r, r * 0.86, r * 0.92, 0, { f: pr(t) })); }
  C.add('pano', loft(aneis, { lados: pregas * 3, arco, esp, tampas: false }), (v) => {
    const t = Math.max(0, Math.min(1, (y0 - v.y) / 0.45)) * 0.75, k = 0.5 + Math.max(-0.5, Math.min(0.5, v.x * 5));
    return [['quadril', 1 - t], ['coxaE', t * k], ['coxaD', t * (1 - k)]];
  }, cor, clara ? { pintar: (v, c) => { if (v.y < y1 + 0.05) c.set(clara); } } : {});
}
