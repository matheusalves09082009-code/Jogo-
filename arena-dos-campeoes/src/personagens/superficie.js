// Acabamento dos personagens: um só material para aço, tecido, couro, pele e pelo (uma chamada de desenho por corpo).
// O tipo de superfície, a sombra de contato e as quinas gastas ficam gravados nos vértices quando o modelo é montado.
import * as T from 'three';
import { fbm, hash, limitar, ruido, suavizar } from '../nucleo/util.js';

// metalico, aspereza, brilho próprio, camada da textura (0 aço, 1 tecido, 2 couro, 3 pelo, 4 lisa), ângulo que vira quina, desgaste
export const TIPOS = {
  metal: [0.82, 0.38, 0, 0, 34, 1], pano: [0, 0.92, 0, 1, 52, 0.25], couro: [0, 0.6, 0, 2, 44, 0.45], cabelo: [0.05, 0.52, 0, 3, 40, 0.3], pelo: [0, 0.9, 0, 3, 46, 0.12],
  pele: [0, 0.58, 0, 4, 66, 0], osso: [0, 0.66, 0, 2, 40, 0.55], brilho: [0, 1, 1, 4, 30, 0],
};
const ESC = 1 / 0.34; // a textura de detalhe se repete a cada 34 cm

/** Normais por ângulo e distância até as quinas vivas. Recebe triângulos soltos; devolve arrays por vértice. */
export function acabar(P, tipo) {
  const n = P.length / 3, nt = n / 3, [, , , , ang] = TIPOS[tipo], lim = Math.cos((ang * Math.PI) / 180), id = new Int32Array(n), mapa = new Map(); let u = 0;
  for (let i = 0; i < n; i++) { const k = Math.round(P[i * 3] * 8000) + ',' + Math.round(P[i * 3 + 1] * 8000) + ',' + Math.round(P[i * 3 + 2] * 8000); let v = mapa.get(k); if (v === undefined) mapa.set(k, (v = u++)); id[i] = v; }
  const F = new Float32Array(nt * 3), area = new Float32Array(nt), donos = Array.from({ length: u }, () => []), a = new T.Vector3(), b = new T.Vector3(), c = new T.Vector3(), arestas = new Map();
  for (let t = 0; t < nt; t++) {
    a.fromArray(P, t * 9); b.fromArray(P, t * 9 + 3).sub(a); c.fromArray(P, t * 9 + 6).sub(a); b.cross(c); const l = b.length(); area[t] = l; if (l > 1e-12) b.divideScalar(l); b.toArray(F, t * 3);
    for (let k = 0; k < 3; k++) { donos[id[t * 3 + k]].push(t); const p = id[t * 3 + ((k + 1) % 3)], q = id[t * 3 + ((k + 2) % 3)], e = p < q ? p * 1e6 + q : q * 1e6 + p; const x = arestas.get(e); x ? x.push(t * 3 + k) : arestas.set(e, [t * 3 + k]); }
  }
  const N = new Float32Array(n * 3), B = new Float32Array(n * 3).fill(1), D = new Float32Array(n * 2);
  for (let t = 0; t < nt; t++) for (let k = 0; k < 3; k++) {
    const i = t * 3 + k; let x = 0, y = 0, z = 0; const fx = F[t * 3], fy = F[t * 3 + 1], fz = F[t * 3 + 2];
    for (const o of donos[id[i]]) { const gx = F[o * 3], gy = F[o * 3 + 1], gz = F[o * 3 + 2]; if (gx * fx + gy * fy + gz * fz > lim) { x += gx * area[o]; y += gy * area[o]; z += gz * area[o]; } }
    const l = Math.hypot(x, y, z) || 1; N[i * 3] = l > 1e-9 ? x / l : fx; N[i * 3 + 1] = y / l; N[i * 3 + 2] = z / l;
  }
  // quina convexa: guarda, em cada vértice, a altura até a aresta oposta (0 nos dois que a formam)
  for (const v of arestas.values()) {
    if (v.length !== 2) continue; const [i, j] = v, s = (i / 3) | 0, t = (j / 3) | 0; if (area[s] < 1e-9 || area[t] < 1e-9) continue; if (F[s * 3] * F[t * 3] + F[s * 3 + 1] * F[t * 3 + 1] + F[s * 3 + 2] * F[t * 3 + 2] > lim) continue;
    a.fromArray(P, j * 3); b.fromArray(P, (((i / 3) | 0) * 3 + ((i + 1) % 3)) * 3); if (a.sub(b).dot(c.fromArray(F, s * 3)) > 1e-5) continue; // côncava
    for (const w of [i, j]) { const q = ((w / 3) | 0) * 3, k = w % 3; a.fromArray(P, (q + ((k + 1) % 3)) * 3); b.fromArray(P, (q + ((k + 2) % 3)) * 3); const h = area[(w / 3) | 0] / (a.distanceTo(b) || 1); B[w * 3 + k] = h; B[(q + ((k + 1) % 3)) * 3 + k] = 0; B[(q + ((k + 2) % 3)) * 3 + k] = 0; }
  }
  for (let t = 0; t < nt; t++) { const x = Math.abs(F[t * 3]), y = Math.abs(F[t * 3 + 1]), z = Math.abs(F[t * 3 + 2]); for (let k = 0; k < 3; k++) { const i = t * 3 + k, p = i * 3; const [q, r] = y > x && y > z ? [P[p], P[p + 2]] : x > z ? [P[p + 2], P[p + 1]] : [P[p], P[p + 1]]; D[i * 2] = q * ESC; D[i * 2 + 1] = r * ESC; } }
  return { N, B, D };
}

/** Sombra de contato: espalha os triângulos numa grade e vê quanto de cada direção está tapado. Barato e feito uma vez. */
export function sombrear(P, N, C, { cel = 0.03, forca = 0.62, chao = null } = {}) {
  const n = P.length / 3, G = new Set(), k = (x, y, z) => (Math.floor(x / cel) + 512) * 1048576 + (Math.floor(y / cel) + 512) * 1024 + Math.floor(z / cel) + 512, a = new T.Vector3(), b = new T.Vector3(), c = new T.Vector3();
  for (let t = 0; t < n; t += 3) { a.fromArray(P, t * 3); b.fromArray(P, t * 3 + 3); c.fromArray(P, t * 3 + 6); const m = Math.min(24, Math.ceil(Math.max(a.distanceTo(b), b.distanceTo(c), c.distanceTo(a)) / (cel * 0.7))); for (let i = 0; i <= m; i++) for (let j = 0; j <= m - i; j++) { const u = i / m, v = j / m, w = 1 - u - v; G.add(k(a.x * w + b.x * u + c.x * v, a.y * w + b.y * u + c.y * v, a.z * w + b.z * u + c.z * v)); } }
  const t = new T.Vector3(), s = new T.Vector3(), nr = new T.Vector3(), memo = new Map();
  for (let i = 0; i < n; i++) {
    const chave = Math.round(P[i * 3] * 400) + ',' + Math.round(P[i * 3 + 1] * 400) + ',' + Math.round(P[i * 3 + 2] * 400) + ',' + Math.round(N[i * 3] * 4) + Math.round(N[i * 3 + 1] * 4) + Math.round(N[i * 3 + 2] * 4); let f = memo.get(chave);
    if (f === undefined) {
      nr.fromArray(N, i * 3); t.set(Math.abs(nr.y) < 0.9 ? 0 : 1, Math.abs(nr.y) < 0.9 ? 1 : 0, 0).cross(nr).normalize(); s.crossVectors(nr, t); let o = 0, tot = 0;
      for (let d = 0; d < 7; d++) { const an = d * 1.047, l = d === 6 ? 0 : 0.86, m = d === 6 ? 1 : 0.55, x = nr.x * m + (t.x * Math.cos(an) + s.x * Math.sin(an)) * l, y = nr.y * m + (t.y * Math.cos(an) + s.y * Math.sin(an)) * l, z = nr.z * m + (t.z * Math.cos(an) + s.z * Math.sin(an)) * l; tot++; for (const r of [1.7, 2.8, 4.2]) if (G.has(k(P[i * 3] + x * r * cel + nr.x * cel * 0.6, P[i * 3 + 1] + y * r * cel + nr.y * cel * 0.6, P[i * 3 + 2] + z * r * cel + nr.z * cel * 0.6))) { o += 1.25 - r * 0.2; break; } }
      f = 1 - forca * limitar((o / tot) * 1.35); memo.set(chave, f);
    }
    const y = P[i * 3 + 1], q = f * (0.84 + 0.16 * limitar(N[i * 3 + 1] * 0.7 + 0.75)) * (chao === null ? 1 : 0.8 + 0.2 * suavizar(chao, chao + 0.9, y)); C[i * 3] *= q; C[i * 3 + 1] *= q; C[i * 3 + 2] *= q;
  }
}

/** Reúne peças de vários tipos em uma geometria com todos os atributos do material. */
export class Superficie {
  constructor() { this.p = []; this.n = []; this.c = []; this.b = []; this.d = []; this.a = []; }
  por(tipo, P, cor) { // cor(i, normal) devolve T.Color
    const { N, B, D } = acabar(P, tipo), t = TIPOS[tipo], nr = new T.Vector3(), base = this.p.length / 3;
    for (let i = 0; i < P.length / 3; i++) { const c = cor(i, nr.fromArray(N, i * 3)); this.p.push(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]); this.n.push(N[i * 3], N[i * 3 + 1], N[i * 3 + 2]); this.c.push(c.r, c.g, c.b); this.b.push(B[i * 3], B[i * 3 + 1], B[i * 3 + 2]); this.d.push(D[i * 2], D[i * 2 + 1]); this.a.push(t[0] * 255, t[1] * 255, t[2] * 255, t[3] * 40 + Math.round(t[5] * 30)); }
    return base;
  }
  geometria(op) {
    sombrear(this.p, this.n, this.c, op); const g = new T.BufferGeometry(), f = (n, v, t) => g.setAttribute(n, new T.Float32BufferAttribute(v, t));
    f('position', this.p, 3); f('normal', this.n, 3); f('color', this.c, 3); f('borda', this.b, 3); f('det', this.d, 2); g.setAttribute('acab', new T.BufferAttribute(new Uint8Array(this.a), 4)); return g;
  }
}

let det = null;
/** Quatro acabamentos em uma textura: R aço martelado, G trama, B couro, A fios. */
function detalhe() {
  if (det) return det; const n = 256, d = new Uint8Array(n * n * 4);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const u = x / n, v = y / n, i = (y * n + x) * 4, g = fbm(u * 6, v * 6, 4, 6);
    const amassado = ruido(u * 14, v * 14, 14), poro = hash(x, y);
    d[i] = 255 * limitar(0.18 + g * 0.42 + amassado * 0.22 + (poro - 0.5) * 0.04);
    const t = Math.sin(u * Math.PI * 2 * 64), w = Math.sin(v * Math.PI * 2 * 64); d[i + 1] = 255 * limitar(0.5 + ((Math.floor(u * 128) + Math.floor(v * 128)) % 2 ? Math.abs(t) : Math.abs(w)) * 0.025 - 0.01 + (fbm(u * 5, v * 5, 5, 5) - 0.5) * 0.8);
    let m = 9; const K = 26, cx = Math.floor(u * K), cy = Math.floor(v * K); for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const p = (cx + a + K) % K, q = (cy + b + K) % K; m = Math.min(m, Math.hypot(cx + a + 0.5 + (hash(p, q) - 0.5) * 0.8 - u * K, cy + b + 0.5 + (hash(p + 40, q) - 0.5) * 0.8 - v * K)); }
    d[i + 2] = 255 * limitar(0.72 - m * 0.32 + (g - 0.5) * 0.6); d[i + 3] = 255 * limitar(0.5 + (ruido(u * 40 + ruido(u * 6, v * 6, 6) * 3, v * 6, 0) - 0.5) * 0.7 * suavizar(0, 0.06, Math.min(u, 1 - u) * 4) + (g - 0.5) * 0.4);
  }
  det = new T.DataTexture(d, n, n); det.wrapS = det.wrapT = T.RepeatWrapping; det.magFilter = T.LinearFilter; det.minFilter = T.LinearMipmapLinearFilter; det.generateMipmaps = true; det.anisotropy = 2; det.needsUpdate = true; return det;
}

const RELEVO = { v: true };
/** Liga o relevo fino e avisa os materiais já criados. */
const criados = new Set();
export function relevoPersonagens(v) { if (RELEVO.v === v) return; RELEVO.v = v; for (const m of criados) m.needsUpdate = true; }

/** uLuz: clarão ao apanhar. uSome: 0 inteiro, 1 dissolvido. uCorSome: cor da borda que queima. */
export function materialPersonagem() {
  const m = new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, envMapIntensity: 1.35 }), u = (m.userData.u = { uDet: { value: detalhe() }, uLuz: { value: 0 }, uCorLuz: { value: new T.Color(0xffe2c0) }, uSome: { value: 0 }, uCorSome: { value: new T.Color(0xff7a2a) }, uAceso: { value: 1 }, uContorno: { value: new T.Color(0xaab4ff) } });
  m.customProgramCacheKey = () => 'personagem' + RELEVO.v; criados.add(m); m.addEventListener('dispose', () => criados.delete(m));
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 borda; attribute vec2 det; attribute vec4 acab; varying vec3 vBorda; varying vec2 vDet; varying vec3 vAcab; varying vec4 vMasc; varying float vGasto;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvBorda = borda; vDet = det; vAcab = acab.xyz / 255.0; float cam = floor(acab.w / 40.0 + 0.001); vGasto = (acab.w - cam * 40.0) / 30.0; vMasc = vec4(cam < 0.5, cam > 0.5 && cam < 1.5, cam > 1.5 && cam < 2.5, cam > 2.5 && cam < 3.5);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      uniform sampler2D uDet; uniform float uLuz, uSome, uAceso; uniform vec3 uCorLuz, uCorSome, uContorno; varying vec3 vBorda; varying vec2 vDet; varying vec3 vAcab; varying vec4 vMasc; varying float vGasto; float gAlt, gAresta, gQueima;`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      vec4 dt = texture2D(uDet, vDet); float lisa = 1.0 - dot(vMasc, vec4(1.0)); gAlt = dot(dt, vMasc) + 0.5 * lisa;
      gQueima = 0.0; if (uSome > 0.001) { float q = dt.r * 0.45 + dt.b * 0.55 + 0.08; float lim = uSome * 1.15; if (q < lim) discard; gQueima = 1.0 - smoothstep(0.0, 0.09, q - lim); }
      float bd = min(vBorda.x, min(vBorda.y, vBorda.z)), px = fwidth(bd) + 1e-5; gAresta = (1.0 - smoothstep(0.0, 0.0042 + px * 0.9, bd + (gAlt - 0.5) * 0.007)) * vGasto * (1.0 - smoothstep(0.004, 0.02, px));
      diffuseColor.rgb *= 1.0 + (gAlt - 0.5) * dot(vMasc, vec4(0.7, 0.62, 0.8, 0.8));
      diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 1.75 + 0.07, gAresta * 0.85);`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(vAcab.y + (0.5 - gAlt) * 0.5 * (vMasc.x + vMasc.z * 0.5) - gAresta * 0.12, 0.12, 1.0);')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vAcab.x;')
      .replace('#include <normal_fragment_maps>', RELEVO.v ? `#include <normal_fragment_maps>
      { float al = gAlt * 0.0052 * (1.0 - 0.65 * vMasc.w); vec2 dh = vec2(dFdx(al), dFdy(al)); vec3 sx = dFdx(vViewPosition), sy = dFdy(vViewPosition), r1 = cross(sy, normal), r2 = cross(normal, sx); float dtm = dot(sx, r1) * faceDirection; normal = normalize(abs(dtm) * normal + sign(dtm) * (dh.x * r1 + dh.y * r2) * (1.0 - lisa)); }` : '#include <normal_fragment_maps>')
      .replace('#include <opaque_fragment>', `float cl = pow(1.0 - saturate(dot(normalize(vViewPosition), normal)), 3.0);
      outgoingLight += uContorno * cl * (0.4 + 0.6 * saturate(normal.y + 0.4)) * (0.2 + 0.36 * vMasc.x + 0.18 * vMasc.w + 0.12 * lisa);
      outgoingLight = mix(outgoingLight, vColor.rgb * 2.4 * uAceso, vAcab.z);
      outgoingLight += uCorLuz * uLuz * (0.35 + 0.65 * cl) + uCorSome * gQueima * 3.5;\n#include <opaque_fragment>`);
  };
  return m;
}
