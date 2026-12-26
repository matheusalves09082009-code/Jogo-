// Lobo sombrio: esqueleto de quadrúpede próprio, patas por cinemática inversa e poses de caça.
import * as T from 'three';
import { CAMADA } from '../grafico/tinta.js';
import { Corpo } from '../personagens/esqueleto.js';
import { A, M } from '../personagens/partes.js';
import { bloco, loft, tubo } from '../grafico/geometria.js';
import { aproximar, limitar, semente, suavizar } from '../nucleo/util.js';

// nome, pai, posição em repouso (olha para +z, esquerda = +x)
const OSSOS = [
  ['quadril', null, 0, 0.84, -0.4], ['lombo', 'quadril', 0, 0.87, -0.08], ['peito', 'lombo', 0, 0.85, 0.26], ['pescoco', 'peito', 0, 0.95, 0.5], ['cabeca', 'pescoco', 0, 1.08, 0.72], ['queixo', 'cabeca', 0, 1.02, 0.76],
  ['cauda1', 'quadril', 0, 0.88, -0.58], ['cauda2', 'cauda1', 0, 0.8, -0.82], ['cauda3', 'cauda2', 0, 0.7, -1.02],
  ...[['E', 0.15], ['D', -0.15]].flatMap(([s, x]) => [['ombro' + s, 'peito', x, 0.78, 0.32], ['ante' + s, 'ombro' + s, x, 0.45, 0.24], ['mao' + s, 'ante' + s, x, 0.12, 0.3], ['coxa' + s, 'quadril', x * 0.95, 0.78, -0.42], ['perna' + s, 'coxa' + s, x * 0.95, 0.47, -0.3], ['jarrete' + s, 'perna' + s, x * 0.95, 0.27, -0.56], ['pata' + s, 'jarrete' + s, x * 0.95, 0.07, -0.49]]),
];
const IND = Object.fromEntries(OSSOS.map(([n], i) => [n, i])), POS = Object.fromEntries(OSSOS.map(([n, , x, y, z]) => [n, [x, y, z]]));
const W = (a, b, c, eixo = 'z', r = 0.09) => (v) => { const k = suavizar(c - r, c + r, v[eixo]); return [[a, 1 - k], [b, k]]; };

let geo = null;
export function geometriaLobo() {
  if (geo) return geo; const C = new Corpo(IND), PELO = 0x3a3850, ESC = 0x1d1a28, CLARO = 0x6d6a88, al = semente(17), t = 'pelo', deita = (g) => g.rotateX(Math.PI / 2);
  const espinha = (v) => { const z = v.z; if (z < -0.24) return W('quadril', 'lombo', -0.24)(v); if (z < 0.09) return W('lombo', 'peito', 0.09)(v).map(([n, k]) => [n, k]); return W('peito', 'pescoco', 0.42)(v); };
  // tronco: anéis ao longo de z. No loft o eixo é y e a frente do anel (rz) vira o lado de baixo depois do giro.
  const an = (z, y, rx, sobe, desce) => ({ c: [0, z, -y], rx, rf: desce, rb: sobe });
  C.add(t, deita(loft([an(-0.62, 0.84, 0.05, 0.05, 0.05), an(-0.56, 0.83, 0.125, 0.1, 0.13), an(-0.42, 0.82, 0.16, 0.12, 0.16), an(-0.22, 0.83, 0.135, 0.105, 0.13), an(-0.04, 0.84, 0.14, 0.11, 0.155), an(0.14, 0.83, 0.17, 0.13, 0.2), an(0.3, 0.83, 0.185, 0.155, 0.215), an(0.44, 0.86, 0.16, 0.15, 0.18), an(0.55, 0.92, 0.12, 0.12, 0.13)].map((r) => r), { lados: 18 })), espinha, PELO, { pintar: (v, c) => { if (v.y > 0.88) c.lerp(new T.Color(ESC), limitar((v.y - 0.88) * 9)); if (v.y < 0.74) c.lerp(new T.Color(CLARO), limitar((0.74 - v.y) * 7)); } });
  C.add(t, loft([A(0, 0.15, 0.14, 0.15), A(0.12, 0.13, 0.125, 0.13), A(0.24, 0.11, 0.1, 0.11), A(0.32, 0.09, 0.08, 0.09)], { lados: 14 }), (v) => W('pescoco', 'cabeca', 0.66)(v), PELO, { m: M(0, 0.88, 0.44, 0.85) });
  // juba e tufos do dorso em mechas
  const tufo = (x, y, z, rx, rz, comp, larg, o, cor) => C.add(t, loft([A(-0.03, larg * 0.8, larg * 0.5), A(comp * 0.3, larg, larg * 0.5), A(comp * 0.7, larg * 0.55, larg * 0.3), A(comp, 0.002, 0.002)], { lados: 5 }), o, cor, { m: M(x, y, z, rx, 0, rz) });
  for (let i = 0; i < 70; i++) { const u = al(), z = 0.64 - u * 0.6, a = (al() - 0.5) * 3.8, h = 0.865 + Math.max(0, z - 0.3) * 0.72, r = 0.14 + (1 - u) * 0.01; tufo(Math.sin(a) * r, h + Math.cos(a) * r * 0.75 - 0.02, z - 0.02, -1.72 - Math.cos(a) * 0.1 + al() * 0.22, -a * 0.36, 0.13 + al() * 0.1, 0.04 + al() * 0.016, z > 0.42 ? 'pescoco' : 'peito', al() < 0.35 ? CLARO : al() < 0.6 ? PELO : ESC); }
  for (let i = 0; i < 16; i++) { const z = 0.05 - i * 0.042; tufo((al() - 0.5) * 0.05, 0.92, z, -1.75 + al() * 0.2, 0, 0.13 + al() * 0.06, 0.026, espinha, ESC); }
  for (let i = 0; i < 12; i++) { const s = i % 2 ? 1 : -1; tufo(s * (0.07 + al() * 0.05), 0.68, 0.38 - i * 0.022, -2.5, s * 0.2, 0.13 + al() * 0.05, 0.028, 'peito', CLARO); }
  // cabeça
  const k = 'cabeca', hm = M(0, 1.1, 0.7, 0.1); C.add(t, deita(loft([an(-0.07, 0, 0.08, 0.075, 0.07), an(0.0, 0, 0.105, 0.09, 0.08), an(0.07, 0, 0.1, 0.08, 0.07), an(0.115, -0.005, 0.07, 0.056, 0.05), an(0.16, -0.02, 0.05, 0.036, 0.03), an(0.24, -0.028, 0.044, 0.03, 0.022), an(0.29, -0.03, 0.036, 0.026, 0.016), an(0.305, -0.032, 0.018, 0.012, 0.01)], { lados: 14 })), k, PELO, { m: hm, pintar: (v, c) => { if (v.z > 0.83 && v.y > 1.06) c.lerp(new T.Color(ESC), 0.5); if (v.y < 1.05) c.lerp(new T.Color(CLARO), 0.7); } });
  C.add('pele', deita(loft([an(-0.012, 0, 0.012, 0.01, 0.01), an(0, 0, 0.02, 0.014, 0.014), an(0.012, 0, 0.012, 0.008, 0.008)], { lados: 8 })), k, 0x0a080c, { m: hm.clone().multiply(M(0, -0.016, 0.302)) });
  C.add(t, deita(loft([an(-0.02, 0, 0.055, 0.012, 0.024), an(0.06, 0, 0.042, 0.01, 0.022), an(0.14, 0, 0.034, 0.008, 0.018), an(0.19, 0.004, 0.018, 0.006, 0.01)], { lados: 9 })), 'queixo', CLARO, { m: hm.clone().multiply(M(0, -0.07, 0.07)) }); C.add('pele', bloco(0.05, 0.01, 0.17, 0.004), 'queixo', 0x5a1c28, { m: hm.clone().multiply(M(0, -0.058, 0.15)) });
  C.lados((l) => {
    const hx = (...a) => ({ m: hm.clone().multiply(M(...a)) }); for (let i = 0; i < 4; i++) { const g = i === 0 ? 0.045 : 0.02; C.add('osso', loft([A(0, 0.0085), A(g, 0.001)], { lados: 5 }), k, 0xe8dcc0, hx(l * (0.024 + i * 0.004), -0.042, 0.275 - i * 0.038, Math.PI)); C.add('osso', loft([A(0, 0.0075), A(g * 0.85, 0.001)], { lados: 5 }), 'queixo', 0xe8dcc0, hx(l * (0.018 + i * 0.005), -0.062, 0.25 - i * 0.036)); }
    C.add('brilho', loft([A(-0.02, 0.002), A(0, 0.0105, 0.007), A(0.022, 0.002)], { lados: 6 }), k, 0xff4f3a, hx(l * 0.058, 0.026, 0.112, 0.2, l * 0.55, l * 1.2)); C.add(t, loft([A(-0.032, 0.008), A(0, 0.014, 0.012), A(0.032, 0.006)], { lados: 5 }).rotateZ(Math.PI / 2), k, ESC, hx(l * 0.056, 0.042, 0.115, 0, l * 0.6, l * 0.4));
    C.add(t, loft([A(-0.02, 0.036, 0.018), A(0.04, 0.034, 0.014), A(0.1, 0.018, 0.009), A(0.145, 0.001, 0.001)], { lados: 7 }), k, ESC, hx(l * 0.062, 0.075, -0.02, -0.32, l * 0.2, -l * 0.28)); C.add('pele', loft([A(0, 0.02, 0.004), A(0.05, 0.018, 0.004), A(0.105, 0.001, 0.001)], { lados: 5 }), k, 0x4a2a3a, hx(l * 0.066, 0.082, -0.004, -0.32, l * 0.2, -l * 0.28));
    for (let i = 0; i < 5; i++) { const g = M(l * 0.085, -0.01 - i * 0.018, -0.01 - i * 0.012, -1.9 - i * 0.12, 0, -l * (0.55 - i * 0.03)); C.add(t, loft([A(-0.02, 0.02, 0.012), A(0.03, 0.022, 0.012), A(0.12, 0.001, 0.001)], { lados: 5 }), k, i % 2 ? CLARO : PELO, { m: hm.clone().multiply(g) }); }
    const s = l > 0 ? 'E' : 'D', x = l * 0.15, q = l * 0.1425, dir = (a, b, r0, r1, r2, oa, ob, c, extra = {}) => { const A0 = POS[a], B0 = POS[b], d = new T.Vector3(B0[0] - A0[0], B0[1] - A0[1], B0[2] - A0[2]), L = d.length(); C.add(t, loft([A(-0.05, r0 * 0.6), A(0.02, r0, r0 * 1.15), A(L * 0.5, r1, r1 * 1.15), A(L * 0.92, r2), A(L + 0.03, r2 * 0.75)], { lados: 9 }), oa === ob ? oa : (v) => { const u = Math.hypot(v.y - A0[1], v.z - A0[2]) / L; const w = suavizar(0.8, 1.1, u) * 0.5; return [[oa, 1 - w], [ob, w]]; }, c, { m: new T.Matrix4().compose(new T.Vector3(...A0), new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize()), new T.Vector3(1, 1, 1)), ...extra }); };
    C.add(t, new T.SphereGeometry(1, 10, 8), W('ombro' + s, 'peito', 0.76, 'y', 0.12), PELO, { m: M(x * 0.95, 0.76, 0.31, 0, 0, 0, [0.075, 0.15, 0.12]) }); C.add(t, new T.SphereGeometry(1, 10, 8), W('coxa' + s, 'quadril', 0.76, 'y', 0.12), PELO, { m: M(q * 0.95, 0.73, -0.42, 0.35, 0, 0, [0.075, 0.17, 0.135]) });
    dir('ombro' + s, 'ante' + s, 0.082, 0.07, 0.048, 'ombro' + s, 'ante' + s, PELO); C.add(t, new T.SphereGeometry(1, 8, 6), 'mao' + s, ESC, { m: M(x, 0.1, 0.305, 0, 0, 0, [0.036, 0.075, 0.04]) }); C.add(t, new T.SphereGeometry(1, 8, 6), 'pata' + s, ESC, { m: M(q, 0.07, -0.485, 0, 0, 0, [0.034, 0.055, 0.042]) }); C.add(t, new T.SphereGeometry(1, 8, 6), 'jarrete' + s, PELO, { m: M(q, 0.275, -0.555, 0, 0, 0, [0.032, 0.045, 0.04]) }); dir('ante' + s, 'mao' + s, 0.05, 0.038, 0.032, 'ante' + s, 'mao' + s, ESC); dir('coxa' + s, 'perna' + s, 0.1, 0.085, 0.052, 'coxa' + s, 'perna' + s, PELO); dir('perna' + s, 'jarrete' + s, 0.056, 0.042, 0.03, 'perna' + s, 'jarrete' + s, PELO); dir('jarrete' + s, 'pata' + s, 0.032, 0.027, 0.03, 'jarrete' + s, 'pata' + s, ESC);
    for (let i = 0; i < 3; i++) { tufo(x + l * 0.01, 0.5 - i * 0.05, 0.22 - i * 0.005, -2.4, 0, 0.09, 0.02, 'ante' + s, ESC); tufo(q + l * 0.01, 0.6 - i * 0.06, -0.42 - i * 0.02, -2.2, 0, 0.12, 0.028, 'coxa' + s, PELO); }
    for (const [o, z, xx] of [['mao' + s, 0.32, x], ['pata' + s, -0.46, q]]) { C.add(t, deita(loft([an(-0.055, 0.045, 0.035, 0.035, 0.04), an(0.0, 0.045, 0.046, 0.045, 0.04), an(0.06, 0.036, 0.044, 0.03, 0.032), an(0.08, 0.03, 0.03, 0.018, 0.024)], { lados: 9 })), o, ESC, { m: M(xx, 0, z) }); for (let i = 0; i < 4; i++) { const dx = (i - 1.5) * 0.022; C.add(t, new T.IcosahedronGeometry(0.018, 1), o, ESC, { m: M(xx + dx, 0.024, z + 0.075 - Math.abs(i - 1.5) * 0.008) }); C.add('osso', loft([A(0, 0.006), A(0.03, 0.001)], { lados: 4 }), o, 0xb8b0a0, { m: M(xx + dx, 0.02, z + 0.088 - Math.abs(i - 1.5) * 0.008, 1.9) }); } }
  });
  // cauda felpuda
  const wc = (v) => v.z > -0.7 ? W('cauda2', 'cauda1', -0.78)(v) : W('cauda3', 'cauda2', -0.98)(v); C.add(t, tubo([[0, 0.88, -0.54], [0, 0.86, -0.7], [0, 0.78, -0.88], [0, 0.68, -1.04], [0, 0.6, -1.14]], [0.04, 0.07, 0.085, 0.065, 0.004], 9), wc, PELO, { pintar: (v, c) => { if (v.z < -1.0) c.lerp(new T.Color(CLARO), 0.6); } }); for (let i = 0; i < 16; i++) { const u = al(), a = al() * 6.28; tufo(Math.sin(a) * 0.05, 0.86 - u * 0.24 + Math.cos(a) * 0.05, -0.66 - u * 0.4, -2.1 + al() * 0.3, Math.sin(a) * 0.3, 0.13, 0.03, wc, al() < 0.4 ? CLARO : PELO); }
  return (geo = C.geometrias({ cel: 0.034, forca: 0.55 }).unico);
}

// Poses de ação. y altura do corpo, a arfagem, g curva da coluna, n pescoço, h cabeça, b boca, s salto, r tombo,
// fz/fy patas da frente (deslocamento e altura), tz/ty patas de trás, c cauda. Ângulos em radianos.
const ZERO = { y: 0, a: 0, g: 0, n: 0, h: 0, b: 0, s: 0, r: 0, fz: 0, fy: 0, tz: 0, ty: 0, c: 0 }, CH = Object.keys(ZERO);
const faz = (...ks) => { let u = ZERO; return ks.map(([t, k]) => [t, (u = { ...u, ...k })]); };
export const POSES = {
  mordida: { dur: 0.95, k: faz([0, { y: -0.06, a: 0.04, n: 0.2 }], [0.34, { y: -0.13, a: -0.06, n: 0.62, h: -0.5, b: 0.12, tz: 0.06, fz: -0.06 }], [0.44, { y: -0.04, a: 0.06, n: 0.15, h: 0.05, b: 0.75, fz: 0.16, s: 0.05 }], [0.52, { b: 0, n: 0.32, h: 0.2, y: -0.07 }], [0.62, { n: 0.2, h: -0.1, g: 0.18 }], [0.95, ZERO]) },
  bote: { dur: 1.35, k: faz([0, { y: -0.06 }], [0.3, { y: -0.24, a: 0.12, n: 0.4, h: -0.5, fz: 0.14, tz: 0.12, b: 0.15, c: 0.5 }], [0.55, { y: -0.27, a: 0.05, n: 0.5, h: -0.55, tz: 0.18, fz: 0.18, b: 0.2 }], [0.66, { y: 0.06, a: -0.42, n: 0.1, h: 0.1, s: 0.34, fz: 0.3, fy: 0.42, tz: -0.12, b: 0.8, c: 0.2 }], [0.82, { a: 0.02, s: 0.46, fz: 0.42, fy: 0.26, tz: -0.34, ty: 0.16 }], [0.96, { a: 0.3, s: 0.1, fz: 0.2, fy: 0.02, tz: -0.1, ty: 0.26, b: 0.1 }], [1.06, { y: -0.18, a: 0.1, s: 0, fy: 0, tz: 0.2, ty: 0.04, b: 0 }], [1.35, ZERO]) },
  uivo: { dur: 1.5, k: faz([0, ZERO], [0.4, { y: -0.03, a: -0.1, n: -0.55, h: -0.65, b: 0.1 }], [0.6, { n: -0.7, h: -0.75, b: 0.5 }], [1.15, { b: 0.45 }], [1.5, ZERO]) },
  dor: { dur: 0.42, k: faz([0, ZERO], [0.07, { y: -0.12, a: -0.12, n: -0.25, h: 0.5, g: 0.35, b: 0.4 }], [0.42, ZERO]) },
  salta: { dur: 0.46, k: faz([0, ZERO], [0.1, { y: -0.15, a: 0.05 }], [0.24, { y: 0.02, s: 0.24, fy: 0.16, ty: 0.16, a: -0.1 }], [0.38, { y: -0.12, s: 0, fy: 0, ty: 0 }], [0.46, ZERO]) },
  tonto: { dur: 9, k: faz([0, ZERO], [0.15, { y: -0.2, a: 0.1, n: 0.5, h: 0.25, b: 0.25 }], [9, {}]) },
  morte: { dur: 9, segura: true, k: faz([0, ZERO], [0.12, { y: -0.05, a: -0.2, n: -0.3, h: 0.4, b: 0.5, s: 0.12 }], [0.42, { y: -0.52, a: 0, s: 0, r: 1.35, n: 0.2, h: 0.2, fz: 0.2, tz: -0.1, fy: 0.05, ty: 0.05, c: 0.6 }], [9, {}]) },
};

const _v = new T.Vector3(), _q = new T.Quaternion(), REST = {}; for (const [a, b] of [['ombro', 'ante'], ['ante', 'mao'], ['coxa', 'perna'], ['perna', 'jarrete']]) { const p = POS[a + 'E'], q = POS[b + 'E'], y = q[1] - p[1], z = q[2] - p[2]; REST[a] = { f: Math.atan2(z, y), l: Math.hypot(y, z) }; }
// fase de cada pata no passo e no galope
const FASE = { E: { f: [0.75, 0.55], t: [0.5, 0.0] }, D: { f: [0.25, 0.68], t: [0, 0.12] } };

export class Lobo {
  constructor(mat, escala = 1.12) {
    this.grupo = new T.Group(); this.corpo = new T.Group(); this.corpo.scale.setScalar(escala); this.grupo.add(this.corpo); this.ossos = {}; this.escala = escala;
    const lista = OSSOS.map(([n, pai, x, y, z]) => { const o = new T.Bone(), q = pai ? POS[pai] : [0, 0, 0]; o.name = n; o.position.set(x - q[0], y - q[1], z - q[2]); this.ossos[n] = o; (pai ? this.ossos[pai] : this.corpo).add(o); return o; }); this.corpo.updateMatrixWorld(true);
    lista.forEach((o) => { if (o.name === 'cabeca') o.scale.setScalar(1.34); else if (/^(pata|pe|mao)/.test(o.name)) o.scale.setScalar(1.35); }); // focinho e patas de cartum
    const m = new T.SkinnedMesh(geometriaLobo(), mat); m.castShadow = true; m.layers.enable(CAMADA.move); m.boundingSphere = new T.Sphere(new T.Vector3(0, 0.7, 0), 1.6); this.corpo.add(m); m.bind(new T.Skeleton(lista)); this.malhas = [m];
    this.t = Math.random() * 9; this.fase = 0; this.pose = null; this.tp = 0; this.p = { ...ZERO }; this.incl = 0; this.olhar = 0; this.rabo = [0, 0];
  }
  golpear(n) { this.pose = POSES[n]; this.tp = 0; }
  soltarGolpe() { this.pose = null; }
  get ocupado() { return !!this.pose; }
  boca(v) { return this.ossos.cabeca.localToWorld(v.set(0, -0.02, 0.24)); }
  atualizar(dt, vel = 0, op = {}) {
    this.t += dt; const P = this.p, O = this.ossos, galope = suavizar(3, 5, vel), mov = suavizar(0.1, 0.8, vel); let alvo = ZERO;
    if (this.pose) { this.tp += dt; const k = this.pose.k; if (this.tp >= this.pose.dur && !this.pose.segura) this.pose = null; else { let i = 0; while (i < k.length - 2 && this.tp > k[i + 1][0]) i++; const u = suavizar(k[i][0], k[i + 1][0], this.tp); alvo = {}; for (const c of CH) alvo[c] = k[i][1][c] + (k[i + 1][1][c] - k[i][1][c]) * u; } }
    const rig = 1 - Math.exp(-(this.pose ? 40 : 9) * dt); for (const c of CH) P[c] += (alvo[c] - P[c]) * rig;
    const passada = (1.0 + galope * 1.7) * this.escala; this.fase = (this.fase + (vel * dt * (op.sentido ?? 1)) / passada + 1) % 1; const F = this.fase * Math.PI * 2, r = Math.sin(this.t * 2.2), tenso = op.tenso ? 1 : 0;
    // tronco: respira parado, balança no passo e dobra a coluna no galope
    const flex = galope * mov * Math.sin(F + 0.6); O.quadril.position.set(0, 0.84 + P.y + (1 - mov) * r * 0.006 - tenso * 0.05 + mov * (1 - galope) * Math.sin(F * 2) * 0.012 + galope * mov * (Math.sin(F + 2.2) * 0.05 - 0.02), -0.4);
    this.incl = aproximar(this.incl, op.incl || 0, 8, dt); O.quadril.rotation.set(P.a + flex * 0.16, 0, this.incl + mov * (1 - galope) * Math.sin(F) * 0.03); O.lombo.rotation.set(-flex * 0.2, P.g * 0.5 + mov * (1 - galope) * Math.sin(F) * 0.06, 0); O.peito.rotation.set(-flex * 0.12, P.g * 0.5 - mov * (1 - galope) * Math.sin(F) * 0.05, 0);
    this.olhar = aproximar(this.olhar, limitar(op.olhar?.[0] || 0, -1, 1), 7, dt); O.pescoco.rotation.set(P.n + tenso * 0.28 + galope * mov * (0.22 - flex * 0.1) - (1 - mov) * r * 0.015, this.olhar * 0.5, 0); O.cabeca.rotation.set(P.h - tenso * 0.22 - galope * mov * 0.16, this.olhar * 0.5, 0); O.queixo.rotation.x = P.b + (1 - mov) * 0.05 * (r + 1) + tenso * 0.1;
    this.rabo[0] = aproximar(this.rabo[0], Math.sin(this.t * 1.8) * 0.16 * (1 - galope) - this.olhar * 0.2, 5, dt); const ct = P.c + galope * mov * 0.55 + tenso * 0.18; O.cauda1.rotation.set(-0.1 + ct * 0.6, this.rabo[0], 0); O.cauda2.rotation.set(ct * 0.3 + flex * 0.15, this.rabo[0] * 1.3, 0); O.cauda3.rotation.set(-0.12 + ct * 0.1, this.rabo[0] * 1.3, 0);
    this.corpo.position.y = P.s; this.corpo.rotation.z = P.r; this.corpo.updateMatrixWorld(true);
    const ap = 0.62 - galope * 0.3, amp = (passada / this.escala) * ap * mov, alt = 0.1 + galope * 0.14;
    for (const s of ['E', 'D']) for (const tr of ['f', 't']) {
      const [f0, f1] = FASE[s][tr], f = (this.fase + f0 + (f1 - f0) * galope) % 1, frente = tr === 'f'; let z, y = 0, inc = 0; if (f < ap) z = 0.5 - f / ap; else { const u = (f - ap) / (1 - ap); z = -0.5 + u * u * (3 - 2 * u); y = Math.sin(u * Math.PI) * alt * mov; inc = Math.sin(u * Math.PI) * 0.9 * mov; }
      const o = frente ? 'mao' : 'pata', R = POS[o + s], pz = R[2] + z * amp + (frente ? P.fz : P.tz), py = R[1] + y + (frente ? P.fy : P.ty); if (frente ? P.fy > 0.05 : P.ty > 0.05) inc = Math.max(inc, 0.6);
      if (frente) { this.membro('ombro' + s, 'ante' + s, 'peito', R[0], py, pz, REST.ombro, REST.ante, 1); this.apoio('mao' + s, inc); }
      else { const g = 0.0 + inc * 0.7, jy = 0.2 * Math.cos(g) - -0.07 * Math.sin(g), jz = -0.07 * Math.cos(g) - 0.2 * Math.sin(g); this.membro('coxa' + s, 'perna' + s, 'quadril', R[0], py + jy, pz + jz, REST.coxa, REST.perna, -1); this.apoio('jarrete' + s, g); this.apoio('pata' + s, inc); }
    }
  }
  /** Resolve dois ossos no plano da pata. O alvo está no espaço do corpo (sem o salto). */
  membro(a, b, pai, x, y, z, A0, B0, dobra) {
    const O = this.ossos, o = O[a], v = this.corpo.localToWorld(_v.set(x, y, z)); O[pai].worldToLocal(v).sub(o.position); const d = limitar(Math.hypot(v.y, v.z), 0.12, A0.l + B0.l - 0.004), f = Math.atan2(v.z, v.y), c = Math.acos(limitar((A0.l ** 2 + d * d - B0.l ** 2) / (2 * A0.l * d), -1, 1));
    const f1 = f - dobra * -c, ey = Math.cos(f1) * A0.l, ez = Math.sin(f1) * A0.l, f2 = Math.atan2(Math.sin(f) * d - ez, Math.cos(f) * d - ey), r1 = f1 - A0.f; o.rotation.set(r1, 0, limitar(Math.atan2(v.x, -v.y), -0.4, 0.4)); O[b].rotation.x = f2 - B0.f - r1; o.updateMatrixWorld(true);
  }
  /** Mantém o osso com a inclinação pedida em relação ao corpo. */
  apoio(n, inc) { const o = this.ossos[n]; o.parent.getWorldQuaternion(_q); this.corpo.getWorldQuaternion(_q2); _q.invert().multiply(_q2); o.quaternion.copy(_q).multiply(_q3.setFromAxisAngle(_x, inc)); o.updateMatrixWorld(true); }
}
const _q2 = new T.Quaternion(), _q3 = new T.Quaternion(), _x = new T.Vector3(1, 0, 0);
