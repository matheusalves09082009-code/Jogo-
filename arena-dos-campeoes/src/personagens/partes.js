// Peças anatômicas e de vestuário, combinadas para criar cada personagem.
import * as T from 'three';
import { loft, tubo, recorte, deformar } from '../grafico/geometria.js';
import { CAMINHOS } from '../grafico/texturas.js';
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

export function braco(C, cor, { grosso = 1, mao = null, ate = 0.9, topo = 9 } = {}) {
  C.lados((l, s) => {
    const x = l * 0.245, b = (v) => v.y > 1.42 ? [['clavicula' + s, 0.35], ['braco' + s, 0.65]] : dobra('braco' + s, 'antebraco' + s, 1.17, 0.045)(v), r = (n) => n * grosso;
    C.add('pano', loft([A(ate, r(0.034), r(0.036), r(0.034), -0.008, { x }), A(1.02, r(0.043), r(0.045), r(0.043), -0.008, { x }), A(1.12, r(0.051), r(0.052), r(0.05), -0.01, { x }), A(1.17, r(0.047), r(0.046), r(0.05), -0.012, { x }), A(1.22, r(0.052), r(0.054), r(0.052), -0.01, { x }), A(1.33, r(0.063), r(0.066), r(0.063), -0.008, { x }), A(1.43, r(0.07), r(0.07), r(0.07), -0.008, { x }), A(1.49, r(0.06), r(0.062), r(0.062), -0.008, { x: l * 0.228 }), A(1.525, r(0.038), r(0.042), r(0.042), -0.008, { x: l * 0.214 }), A(1.538, r(0.012), r(0.014), r(0.014), -0.008, { x: l * 0.206 })].filter((q) => q.c[1] <= topo), { lados: 10 }), b, cor);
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
  C.add('couro', so, 'pe' + s, sola);
  if (cano) C.add(mat, loft([A(0.06, 0.05, 0.05, 0.055, -0.02, { x: l * 0.108 }), A(alto * 0.7, 0.054, 0.054, 0.06, -0.018, { x: l * 0.108 }), A(alto, 0.062, 0.06, 0.07, -0.014, { x: l * 0.108 })], { lados: 10 }), dobra('canela' + s, 'pe' + s, 0.11, 0.03), cor);
}

export function troncoPano(C, cor, { barriga = 0, larg = 1 } = {}) {
  const b = barriga;
  C.add('pano', loft([A(0.88, 0.14 * larg, 0.1, 0.11), A(0.96, 0.168 * larg, 0.12 + b * 0.5, 0.128), A(1.06, 0.152 * larg + b * 0.4, 0.11 + b, 0.108), A(1.16, 0.155 * larg + b * 0.4, 0.114 + b, 0.106), A(1.28, 0.19 * larg, 0.135 + b * 0.5, 0.12), A(1.38, 0.205 * larg, 0.132, 0.126), A(1.46, 0.178 * larg, 0.1, 0.114), A(1.505, 0.095, 0.075, 0.09, -0.008), A(1.525, 0.07, 0.062, 0.07, -0.01)], { lados: 14 }), tronco, cor);
}

/** Saia de túnica ou manto, com pregas. Acompanha as pernas. */
export function saia(C, cor, { y0 = 1.0, y1 = 0.2, r0 = 0.17, r1 = 0.3, pregas = 9, arco = null, esp = 0.012, clara = null } = {}) {
  const pr = (k) => (a) => 1 + Math.sin(a * pregas) * 0.055 * k, N = 6, aneis = [];
  const bt = clara ? 0.05 / (y0 - y1) : 0; for (const t of clara ? [0, 0.17, 0.34, 0.5, 0.67, 0.84, 1 - bt - 0.004, 1 - bt, 1] : [0, 1, 2, 3, 4, 5, 6].map((i) => i / N)) { const r = r0 + (r1 - r0) * t ** 0.85; aneis.push(A(y0 + (y1 - y0) * t, r, r * 0.86, r * 0.92, 0, { f: pr(t) })); }
  C.add('pano', loft(aneis, { lados: pregas * 3, arco, esp, tampas: false }), (v) => {
    const t = Math.max(0, Math.min(1, (y0 - v.y) / 0.45)) * 0.75, k = 0.5 + Math.max(-0.5, Math.min(0.5, v.x * 5));
    return [['quadril', 1 - t], ['coxaE', t * k], ['coxaD', t * (1 - k)]];
  }, cor, clara ? { pintar: (v, c) => { if (v.y < y1 + 0.052) c.set(clara); else c.multiplyScalar(0.72 + 0.4 * Math.min(1, (v.y - y1) / (y0 - y1))); } } : {});
}
