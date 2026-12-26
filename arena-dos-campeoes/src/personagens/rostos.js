// Cabeças pintadas à mão. A malha e a pintura vêm do boneco de referência; cada morador recebe formato, pelos e tons próprios.
import * as T from 'three';
import { CABECA } from '../dados/cabeca.js';

const tex = new T.Texture(); tex.flipY = false; tex.colorSpace = T.SRGBColorSpace; tex.minFilter = T.LinearMipmapLinearFilter; tex.anisotropy = 4;
/** Uniforme com a pintura dos rostos, dividido por todos os personagens. */
export const ROSTOS = { value: tex };
export const carregarRostos = () => new Promise((ok) => { const i = new Image(); i.onerror = ok; i.onload = () => {
  // terceira fileira: pele lisa e clara, que recebe o tom de cada morador
  const c = document.createElement('canvas'), L = 146, W = (c.width = 1022), t = (c.height = L * 3) - L, x = c.getContext('2d'); x.drawImage(i, 0, 0); const g = x.createLinearGradient(0, t, 0, t + L); g.addColorStop(0, '#fff2e6'); g.addColorStop(0.4, '#fbe0cc'); g.addColorStop(0.75, '#f0bfa4'); g.addColorStop(1, '#c98a70'); x.fillStyle = g; x.fillRect(0, t, W, L);
  tex.image = c; tex.needsUpdate = true; ok(); }; i.src = CABECA.img; });

const ler = (s, Tipo) => new Tipo(Uint8Array.from(atob(s), (c) => c.charCodeAt(0)).buffer);
let dados = null;
function parte(nome, liso) {
  dados ??= { v: ler(CABECA.v, Int16Array), i: ler(CABECA.i, Uint16Array) }; const [, a, n] = CABECA.partes.find((p) => p[0] === nome), P = new Float32Array(n * 3), U = new Float32Array(n * 2);
  for (let k = 0; k < n; k++) { const v = dados.i[a + k] * 5; for (let e = 0; e < 3; e++) P[k * 3 + e] = dados.v[v + e] / 8000; const u = dados.v[v + 3] / 32000, w = dados.v[v + 4] / 16000; U[k * 2] = liso ? (u * 7 % 1) / 7 : u; U[k * 2 + 1] = liso ? (2 + w % 1) / 3 : w / 3; }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('uv', new T.BufferAttribute(U, 2)); return g;
}

/** Leva do espaço do boneco (origem no pescoço, ~0,8 de altura) para a cabeça em repouso do esqueleto. */
export const NA_CABECA = 0.44, ORIGEM = [0, 1.6, 0];
/** Chapéus e cabelos modelados para a cabeça antiga vestem a nova com esta matriz. */
export const VESTE = new T.Matrix4().makeTranslation(0, 1.585, 0.006).multiply(new T.Matrix4().makeScale(1.42, 1.25, 1.38)).multiply(new T.Matrix4().makeTranslation(0, -1.585, 0));
export const matrizCabeca = (k = 1) => new T.Matrix4().makeTranslation(...ORIGEM).multiply(new T.Matrix4().makeScale(NA_CABECA * k, NA_CABECA * k, NA_CABECA * k));
/**
 * partes: quais peças do rosto usar. tons: cor que multiplica cada peça (branco = pintura original).
 * molde(v, parte): muda o formato do crânio, queixo e nariz, para ninguém ter o rosto de ninguém.
 */
export function cabecaPintada(C, { partes = ['rosto', 'nariz', 'orelha', 'pescoco', 'cabelo', 'barba', 'costeleta', 'bigode', 'sobrancelha'], tom = 0xffffff, tons = {}, liso = false, molde = null, k = 1, olhos = 0x5a3216, palpebra = 0.18, boca = false } = {}) {
  const m = matrizCabeca(k), v = new T.Vector3();
  for (const n of partes) {
    const g = parte(n, liso && /rosto|nariz|orelha|pescoco/.test(n)), p = g.attributes.position; if (molde) for (let i = 0; i < p.count; i++) { molde(v.fromBufferAttribute(p, i), n); p.setXYZ(i, v.x, v.y, v.z); }
    g.applyMatrix4(m); C.add('rosto', g, n === 'pescoco' ? (q) => q.y > 1.6 ? [['cabeca', 1]] : [['pescoco', 0.7], ['peito', 0.3]] : 'cabeca', tons[n] ?? tom);
  }
  if (partes.includes('rosto')) for (const l of [1, -1]) { // olhos em peças, para ficarem nítidos de perto
    const o = (x, y, z, sx, sy, cor, g) => { v.set(l * x, y, z); molde?.(v, 'olho'); C.add('pele', g || new T.CircleGeometry(1, 14), 'cabeca', cor, { m: m.clone().multiply(new T.Matrix4().compose(v, new T.Quaternion().setFromEuler(new T.Euler(-0.05, l * 0.2, 0)), new T.Vector3(sx, sy, 0.5))) }); };
    o(0.12, 0.317, 0.319, 0.06, 0.038, 0xf1e6da); o(0.116, 0.319, 0.3225, 0.03, 0.033, olhos); o(0.116, 0.319, 0.325, 0.016, 0.019, 0x120a0a); o(0.106, 0.332, 0.3275, 0.008, 0.008, 0xffffff);
    o(0.122, 0.317 + 0.037 * (1 - palpebra * 0.55), 0.329, 0.066, 0.055 * palpebra, liso ? new T.Color(tom).multiply(new T.Color(0xd8b8a8)) : 0xb8664a, new T.CircleGeometry(1, 12, 0, Math.PI)); o(0.122, 0.317 + 0.037 * (0.94 - palpebra * 0.6), 0.3305, 0.062, 0.0065, 0x2a1512);
  }
  if (boca) { const b = (y, z, sx, sy, cor) => { v.set(0, y, z); molde?.(v, 'boca'); C.add('pele', new T.SphereGeometry(1, 8, 5), 'cabeca', cor, { m: m.clone().multiply(new T.Matrix4().compose(v, new T.Quaternion(), new T.Vector3(sx, sy, 0.02))) }); }; b(0.128, 0.277, 0.06, 0.011, 0x5a2018); b(0.112, 0.274, 0.045, 0.013, 0xc4624e); }
  return m;
}
