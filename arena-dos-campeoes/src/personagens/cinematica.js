// Poses de combate por cinemática inversa: a chave diz onde estão a mão, a lâmina e os pés;
// braços e pernas são resolvidos a cada quadro. Assim o fio da espada segue um arco limpo e os pés ficam no chão.
import * as T from 'three';
import { RAD, limitar } from '../nucleo/util.js';
import { OSSOS, posOsso } from './esqueleto.js';

const PAI = Object.fromEntries(OSSOS.map(([n, p]) => [n, p]));
const locais = (pos) => Object.fromEntries(OSSOS.map(([n, p]) => { const a = pos(n), b = p ? pos(p) : [0, 0, 0]; return [n, new T.Vector3(a[0] - b[0], a[1] - b[1], a[2] - b[2])]; })), LOCAL0 = locais(posOsso);

// Canais de uma chave. Ângulos em graus; posições em metros no espaço do personagem (olha para +z, direita = -x).
//  q/qr quadril (deslocamento/giro)  c coluna  p peito  n pescoço  h cabeça
//  m mão direita  l direção da lâmina  e eixo em torno do qual a lâmina gira (define para onde vai o fio)
//  be/ae/me braço esquerdo em ângulos   mi mão esquerda por posição   wi peso de `mi`
//  pe/pd pés: [x, z, giro, altura, ponta]   s salto   gira volta do corpo inteiro
export const GUARDA = {
  q: [0, -0.075, 0.01], qr: [3, -22, 0], c: [5, 6, 0], p: [4, 8, 0], n: [-2, 4, 0], h: [-6, 6, 0],
  m: [-0.4, 1.02, 0.27], l: [0.16, 0.72, 0.68], e: [1, 0, 0], be: [-34, 16, 24], ae: [-74, 0, 0], me: [0, 0, 0], mi: [0.1, 1.1, 0.35], wi: [0],
  pe: [0.13, 0.19, 8, 0, 0], pd: [-0.17, -0.22, -38, 0, 0], s: [0], gira: [0],
};
const CANAIS = Object.keys(GUARDA);

/** Completa cada chave com o valor da anterior e calcula as tangentes uma única vez. */
export function compilar(chaves) {
  let ant = GUARDA; const ks = chaves.map(([t, k]) => { ant = { ...ant, ...(k === 'guarda' ? GUARDA : k) }; if (k === 'guarda') ant.gira = chaves.gira || [0]; return { t, v: ant, para: k.para }; });
  const r = { t: ks.map((k) => k.t), c: {} };
  for (const n of CANAIS) {
    const v = ks.map((k) => k.v[n]);
    const tg = v.map((x, i) => x.map((_, d) => { if (!i || i === v.length - 1 || ks[i].para) return 0; const a = (v[i][d] - v[i - 1][d]) / (ks[i].t - ks[i - 1].t), b = (v[i + 1][d] - v[i][d]) / (ks[i + 1].t - ks[i].t); return a * b <= 0 ? 0 : (2 * a * b) / (a + b); })); // média harmônica: não passa do ponto
    r.c[n] = { v, tg };
  }
  return r;
}
const _o = {};
function amostrar(k, t) {
  let i = 0; while (i < k.t.length - 2 && t > k.t[i + 1]) i++;
  const h = k.t[i + 1] - k.t[i], u = limitar((t - k.t[i]) / h), u2 = u * u, u3 = u2 * u, a = 2 * u3 - 3 * u2 + 1, b = (u3 - 2 * u2 + u) * h, c = 1 - a, d = (u3 - u2) * h;
  for (const n of CANAIS) { const { v, tg } = k.c[n], o = (_o[n] ??= []), A = v[i], B = v[i + 1], P = tg[i], Q = tg[i + 1]; for (let j = 0; j < A.length; j++) o[j] = a * A[j] + b * P[j] + c * B[j] + d * Q[j]; }
  return _o;
}

const _e = new T.Euler(), _m = new T.Matrix4(), _u = new T.Vector3(), _v = new T.Vector3(), _w = new T.Vector3(), _x = new T.Vector3(), _y = new T.Vector3(), _z = new T.Vector3(), _polo = new T.Vector3(), _alvo = new T.Vector3(), _q = new T.Quaternion(), _q2 = new T.Quaternion();
const base = (y, z, q) => { _x.crossVectors(y, z).normalize(); _z.crossVectors(_x, y).normalize(); return q.setFromRotationMatrix(_m.makeBasis(_x, y, _z)); };

export class Solucionador {
  /** prop: proporções do corpo. As chaves são escritas no tamanho do herói e esticadas para o corpo de cada um. */
  constructor(prop) {
    this.L = prop ? locais((n) => prop.pos[n]) : LOCAL0; const L = this.L, p = prop || { perna: 1, pe: 1 }; this.lb = -L.antebracoD.y; this.la = -L.maoD.y; this.lc = -L.canelaD.y; this.lp = -L.peD.y; this.perna = this.lc + this.lp - 0.004; this.k = p.perna; this.kp = p.pe; this.quad = L.quadril.y; const o = this.quad + L.coluna.y + L.peito.y + L.claviculaD.y; this.kb = (this.lb + this.la) / 0.535; this.my = (y) => o + (y - 1.47) * (y > 1.47 ? this.kb : (o / 1.47)); this.kx = (Math.abs(L.claviculaD.x + L.bracoD.x) / 0.245) * 0.5 + this.kb * 0.5;
    this.q = {}; this.gq = {}; this.gp = {}; for (const [n] of OSSOS) { this.q[n] = new T.Quaternion(); this.gq[n] = new T.Quaternion(); this.gp[n] = new T.Vector3(); } this.quadril = new T.Vector3(); this.salto = 0; this.gira = 0;
  }
  /** Encadeia um osso cujo giro local já está em `q`. */
  propaga(n) { const p = PAI[n]; if (!p) { this.gp[n].copy(this.quadril); this.gq[n].copy(this.q[n]); return; } this.gp[n].copy(this.L[n]).applyQuaternion(this.gq[p]).add(this.gp[p]); this.gq[n].multiplyQuaternions(this.gq[p], this.q[n]); }
  euler(n, r) { this.q[n].setFromEuler(_e.set(r[0] * RAD, r[1] * RAD, r[2] * RAD)); this.propaga(n); }
  /** Grava o giro global desejado e deduz o local. */
  global(n, q) { const p = PAI[n]; this.gp[n].copy(this.L[n]).applyQuaternion(this.gq[p]).add(this.gp[p]); this.gq[n].copy(q); this.q[n].copy(this.gq[p]).invert().multiply(q); }
  /** Dois ossos até o alvo. `lado` = 1 dobra como joelho, -1 como cotovelo. */
  membro(a, b, L1, L2, alvo, polo, lado) {
    const p = PAI[a], S = this.gp[a].copy(this.L[a]).applyQuaternion(this.gq[p]).add(this.gp[p]);
    _u.copy(alvo).sub(S); const d = limitar(_u.length(), Math.abs(L1 - L2) + 0.02, L1 + L2 - 0.002); _u.normalize();
    const c = limitar((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1), s = Math.sqrt(1 - c * c); _v.copy(polo).addScaledVector(_u, -polo.dot(_u)).normalize();
    _w.copy(_u).multiplyScalar(L1 * c).addScaledVector(_v, L1 * s); // cotovelo ou joelho, a partir da raiz
    const fim = _alvo.copy(_u).multiplyScalar(d).sub(_w).normalize().clone(), z = _v.clone().multiplyScalar(lado);
    this.global(a, base(_y.copy(_w).normalize().negate(), z, _q)); this.global(b, base(_y.copy(fim).negate(), z, _q));
    return fim;
  }
  avaliar(k, t) {
    const o = amostrar(k, t), P = this.gp;
    const K = this.k, S = this.kp; this.quadril.set(o.q[0] * K, this.quad + o.q[1] * K, o.q[2] * K); this.euler('quadril', o.qr);
    // pés primeiro: se a perna não alcança, o quadril desce
    const pes = [['E', o.pe], ['D', o.pd]].map(([s, f]) => { const g = f[2] * RAD, p = f[4] * RAD, dz = (0.15 - 0.15 * Math.cos(p) + 0.1 * Math.sin(p) - 0.02) * S; return { s, g, p, alvo: new T.Vector3(f[0] * K + Math.sin(g) * dz, f[3] * K + (0.1 * Math.cos(p) + 0.15 * Math.sin(p)) * S, f[1] * K + Math.cos(g) * dz) }; });
    let desce = 0; for (const f of pes) { _w.copy(this.L['coxa' + f.s]).applyQuaternion(this.gq.quadril).add(this.quadril); const h = Math.hypot(_w.x - f.alvo.x, _w.z - f.alvo.z); desce = Math.max(desce, _w.y - f.alvo.y - Math.sqrt(Math.max(0.01, this.perna ** 2 - h * h))); }
    this.quadril.y -= desce; this.propaga('quadril');
    for (const f of pes) { _polo.set(Math.sin(f.g) + (f.s === 'E' ? 0.12 : -0.12), 0.1, Math.cos(f.g)); this.membro('coxa' + f.s, 'canela' + f.s, this.lc, this.lp, f.alvo, _polo, 1); this.global('pe' + f.s, _q.setFromEuler(_e.set(f.p, f.g, 0, 'YXZ'))); _e.order = 'XYZ'; }
    this.euler('coluna', o.c); this.euler('peito', o.p); this.euler('pescoco', o.n); this.euler('cabeca', o.h);
    // braço direito: a mão vai ao alvo e a lâmina à direção pedida
    this.euler('claviculaD', [0, 0, 0]); const B = _w.set(...o.l).normalize().clone(), fio = new T.Vector3(...o.e).cross(B).normalize(), mao = new T.Vector3(o.m[0] * this.kx, this.my(o.m[1]), o.m[2] * this.kb);
    _polo.set(-0.75, -0.8, -0.35).applyQuaternion(this.gq.peito); const ante = this.membro('bracoD', 'antebracoD', this.lb, this.la, mao, _polo, -1);
    this.global('maoD', base(_y.copy(fio).negate(), B, _q));
    // metade da torção vai para o antebraço, para o punho não torcer sozinho
    { const y = ante.negate(), zt = B.addScaledVector(y, -B.dot(y)); if (zt.lengthSq() > 0.05) { base(y, zt.normalize(), _q2); const m = this.gq.maoD.clone(); this.global('antebracoD', this.gq.antebracoD.clone().slerp(_q2, 0.4)); this.global('maoD', m); } }
    this.euler('claviculaE', [0, 0, 0]); this.euler('bracoE', o.be); this.euler('antebracoE', o.ae); this.euler('maoE', o.me);
    if (o.wi[0] > 0.01) { const a = this.q.bracoE.clone(), b = this.q.antebracoE.clone(); _polo.set(0.8, -0.8, -0.2).applyQuaternion(this.gq.peito); this.membro('bracoE', 'antebracoE', this.lb, this.la, mao.set(o.mi[0] * this.kx, this.my(o.mi[1]), o.mi[2] * this.kb), _polo, -1); a.slerp(this.q.bracoE, o.wi[0]); b.slerp(this.q.antebracoE, o.wi[0]); this.q.bracoE.copy(a); this.q.antebracoE.copy(b); }
    this.salto = o.s[0]; this.gira = o.gira[0] * RAD; return P;
  }
}
