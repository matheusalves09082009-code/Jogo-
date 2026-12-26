// Ferramentas de modelagem: lofts, arcos, pedras e o Lote, que junta tudo em poucas malhas.
import * as T from 'three';
import { TAU, limitar } from '../nucleo/util.js';

/**
 * Loft: liga uma sequência de anéis formando troncos, membros, placas de armadura, torres...
 * anel = { c:[x,y,z], rx, rz, rf?, rb?, q?, ix?, iz? }
 *   rf/rb = raio da frente (+z) e de trás; q = expoente (2 = elipse, 4 = quase quadrado)
 *   ix/iz = inclinação do anel; f(angulo) = multiplicador do raio
 * op = { lados, arco:[a0,a1], esp (espessura para placas abertas), tampas, fase }
 */
export function loft(aneis, op = {}) {
  const { lados = 10, arco = null, esp = 0, tampas = true, fase = 0 } = op;
  const n = arco ? lados + 1 : lados;
  const P = [], I = [], C = [];
  const v = new T.Vector3(), e = new T.Euler();
  const anel = (r, enc) => {
    const q = 2 / (r.q || 2), rf = (r.rf ?? r.rz ?? r.rx) - enc, rb = (r.rb ?? r.rz ?? r.rx) - enc, rx = r.rx - enc;
    for (let i = 0; i < n; i++) {
      const a = arco ? arco[0] + ((arco[1] - arco[0]) * i) / lados : fase + (TAU * i) / lados;
      const s = Math.sin(a), c = Math.cos(a), m = r.f ? r.f(a) : 1;
      v.set(rx * m * Math.sign(s) * Math.abs(s) ** q, 0, (c > 0 ? rf : rb) * m * Math.sign(c) * Math.abs(c) ** q);
      if (r.ix || r.iz) v.applyEuler(e.set(r.ix || 0, 0, r.iz || 0));
      P.push(v.x + r.c[0], v.y + r.c[1], v.z + r.c[2]);
    }
  };
  aneis.forEach((r) => anel(r, 0));
  const N = aneis.length;
  const quad = (a, b, c, d) => I.push(a, b, c, a, c, d);
  const passos = arco ? lados : n;
  for (let r = 0; r < N - 1; r++)
    for (let i = 0; i < passos; i++) {
      const j = (i + 1) % n;
      quad(r * n + i, r * n + j, (r + 1) * n + j, (r + 1) * n + i);
    }
  if (arco && esp) {
    const b = N * n;
    aneis.forEach((r) => anel(r, esp));
    for (let r = 0; r < N - 1; r++) {
      for (let i = 0; i < lados; i++) quad(b + r * n + i + 1, b + r * n + i, b + (r + 1) * n + i, b + (r + 1) * n + i + 1);
      quad(b + r * n, r * n, (r + 1) * n, b + (r + 1) * n);
      quad(r * n + lados, b + r * n + lados, b + (r + 1) * n + lados, (r + 1) * n + lados);
    }
    for (let i = 0; i < lados; i++) {
      quad(b + i, b + i + 1, i + 1, i);
      const t = (N - 1) * n;
      quad(t + i, t + i + 1, b + t + i + 1, b + t + i);
    }
  } else if (!arco && tampas) {
    [[0, 1], [N - 1, 0]].forEach(([r, inv]) => {
      const k = P.length / 3; P.push(...aneis[r].c);
      for (let i = 0; i < n; i++) { const a = r * n + i, b = r * n + ((i + 1) % n); inv ? I.push(k, b, a) : I.push(k, a, b); }
    });
  }
  // Corrige a orientação quando os anéis descem em vez de subir.
  const p = (i) => new T.Vector3(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]);
  let soma = 0;
  for (let r = 0; r < N - 1; r++) for (let i = 0; i < passos; i += 2) {
    const a = p(r * n + i), b = p(r * n + ((i + 1) % n)), c = p((r + 1) * n + i);
    const nrm = b.clone().sub(a).cross(c.sub(a));
    soma += nrm.dot(a.add(b).multiplyScalar(0.5).sub(new T.Vector3(...aneis[r].c)));
  }
  if (soma < 0) for (let i = 0; i < I.length; i += 3) { const t = I[i]; I[i] = I[i + 1]; I[i + 1] = t; }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(P, 3));
  g.setIndex(I);
  return g;
}

/** Tubo que segue uma lista de pontos, com raio variável. Bom para mechas, chifres, galhos e raízes. */
export function tubo(pontos, raios, lados = 6, achatar = 1) {
  const curva = new T.CatmullRomCurve3(pontos.map((p) => new T.Vector3(...p)));
  const seg = Math.max(3, (pontos.length - 1) * 2), P = [], I = [];
  const fr = curva.computeFrenetFrames(seg, false), c = new T.Vector3();
  for (let i = 0; i <= seg; i++) {
    const t = i / seg, k = t * (raios.length - 1), a = Math.min(Math.floor(k), raios.length - 2);
    const r = raios[a] + (raios[a + 1] - raios[a]) * (k - a);
    curva.getPointAt(t, c);
    for (let j = 0; j < lados; j++) {
      const an = (TAU * j) / lados, s = Math.sin(an) * r, o = Math.cos(an) * r * achatar;
      P.push(c.x + fr.normals[i].x * o + fr.binormals[i].x * s, c.y + fr.normals[i].y * o + fr.binormals[i].y * s, c.z + fr.normals[i].z * o + fr.binormals[i].z * s);
    }
  }
  for (let i = 0; i < seg; i++) for (let j = 0; j < lados; j++) {
    const k = (j + 1) % lados, a = i * lados + j, b = i * lados + k, d = (i + 1) * lados + j, e = (i + 1) * lados + k;
    I.push(a, b, e, a, e, d);
  }
  const fecha = (r, inv) => { for (let j = 1; j < lados - 1; j++) inv ? I.push(r, r + j + 1, r + j) : I.push(r, r + j, r + j + 1); };
  fecha(0, true); fecha(seg * lados, false);
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(P, 3));
  g.setIndex(I);
  return g;
}

/** Caixa com cantos chanfrados: nenhuma aresta de pedra fica com cara de cubo puro. */
export function bloco(x, y, z, ch = 0.04) {
  ch = Math.min(ch, x / 3, y / 3, z / 3);
  const hx = x / 2, hz = z / 2, pontos = (o) => [
    [hx - o - ch, hz - o], [hx - o, hz - o - ch], [hx - o, -hz + o + ch], [hx - o - ch, -hz + o],
    [-hx + o + ch, -hz + o], [-hx + o, -hz + o + ch], [-hx + o, hz - o - ch], [-hx + o + ch, hz - o]];
  const niveis = [[-y / 2, ch], [-y / 2 + ch, 0], [y / 2 - ch, 0], [y / 2, ch]];
  const P = [], I = [];
  niveis.forEach(([h, o]) => pontos(o).forEach(([a, b]) => P.push(a, h, b)));
  for (let r = 0; r < 3; r++) for (let i = 0; i < 8; i++) {
    const j = (i + 1) % 8; I.push(r * 8 + i, r * 8 + j, (r + 1) * 8 + j, r * 8 + i, (r + 1) * 8 + j, (r + 1) * 8 + i);
  }
  for (let i = 1; i < 7; i++) I.push(0, i + 1, i, 24, 24 + i, 24 + i + 1);
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(P, 3));
  g.setIndex(I);
  return g;
}

/** Pedra irregular (icosaedro deformado). */
export function pedra(r, alea, achat = 0.7, det = 1) {
  const g = new T.IcosahedronGeometry(r, det), p = g.attributes.position, mapa = new Map();
  for (let i = 0; i < p.count; i++) {
    const k = [p.getX(i), p.getY(i), p.getZ(i)].map((n) => Math.round(n * 500)).join();
    if (!mapa.has(k)) mapa.set(k, 0.78 + alea() * 0.4);
    const m = mapa.get(k);
    p.setXYZ(i, p.getX(i) * m, p.getY(i) * m * achat, p.getZ(i) * m);
  }
  g.deleteAttribute('uv'); g.deleteAttribute('normal');
  return g;
}

/** Peça extrudada a partir de um contorno 2D, centrada em z. */
export function recorte(contorno, prof, op = {}) {
  const f = new T.Shape(contorno.map(([x, y]) => new T.Vector2(x, y)));
  (op.furos || []).forEach((h) => f.holes.push(new T.Path(h.map(([x, y]) => new T.Vector2(x, y)))));
  const b = op.chanfro || 0;
  const g = new T.ExtrudeGeometry(f, { depth: prof - b * 2, bevelEnabled: b > 0, bevelSize: b, bevelThickness: b, bevelOffset: -b, bevelSegments: 1, curveSegments: 6 });
  g.translate(0, 0, -prof / 2 + b);
  g.deleteAttribute('uv'); g.deleteAttribute('normal');
  return g;
}

/** Deforma cada vértice no lugar. fn recebe um Vector3 e o altera. */
export function deformar(g, fn) {
  const p = g.attributes.position, v = new T.Vector3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); fn(v); p.setXYZ(i, v.x, v.y, v.z); }
  return g;
}

/** UV por projeção em caixa (ou cilíndrica), em metros: a textura mantém a escala real em qualquer peça. */
function mapearUV(g, modo) {
  const p = g.attributes.position, n = g.attributes.normal, uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i += 3) {
    const nx = Math.abs(n.getX(i)), ny = Math.abs(n.getY(i)), nz = Math.abs(n.getZ(i));
    let base = 0;
    for (let k = 0; k < 3; k++) {
      const j = i + k, x = p.getX(j), y = p.getY(j), z = p.getZ(j);
      let u, w;
      if (ny > 0.75) { u = x; w = z; }
      else if (modo?.cil) {
        let a = Math.atan2(x, z);
        if (k === 0) base = a; else if (a - base > Math.PI) a -= TAU; else if (a - base < -Math.PI) a += TAU;
        u = a * modo.cil; w = y;
      } else if (nx > nz) { u = z; w = y; } else { u = x; w = y; }
      uv[j * 2] = u; uv[j * 2 + 1] = w;
    }
  }
  g.setAttribute('uv', new T.BufferAttribute(uv, 2));
}

const _cor = new T.Color();

/**
 * Lote de geometria estática. Cada peça recebe cor e sombreamento por vértice;
 * no fim, tudo com o mesmo material vira uma única malha (poucas chamadas de desenho).
 */
export class Lote {
  constructor(alea) { this.pecas = new Map(); this.pilha = [new T.Matrix4()]; this.alea = alea; }
  get matriz() { return this.pilha[this.pilha.length - 1]; }
  em(m, fn) { this.pilha.push(this.matriz.clone().multiply(m)); fn(); this.pilha.pop(); return this; }
  /** Matriz a partir de posição e rotação em y. */
  static pos(x, y, z, ry = 0, rx = 0, rz = 0, s = 1) {
    return new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz, 'YXZ')), Array.isArray(s) ? new T.Vector3(...s) : new T.Vector3(s, s, s));
  }
  /**
   * op: cor, p:[x,y,z], r:[rx,ry,rz], s:escala, uv:{cil:raio}, var (variação de tom),
   *     ao:[y0,y1,força] em coordenadas do grupo atual, pintar(v, cor, normal), suave, vento(v)=>peso
   */
  add(mat, geo, op = {}) {
    let g = geo.index ? geo.toNonIndexed() : geo.clone();
    if (op.s) { const s = Array.isArray(op.s) ? op.s : [op.s, op.s, op.s]; g.scale(...s); }
    if (op.suave) { geo.computeVertexNormals(); g = geo.index ? geo.toNonIndexed() : geo.clone(); if (op.s) g.scale(...[].concat(op.s, op.s, op.s).slice(0, 3)); }
    else g.computeVertexNormals();
    if (!op.manterUV) mapearUV(g, op.uv);
    const n = g.attributes.position.count, cores = new Float32Array(n * 3);
    const m = new T.Matrix4();
    if (op.p || op.r) { const [x, y, z] = op.p || [0, 0, 0], [rx, ry, rz] = op.r || [0, 0, 0]; m.copy(Lote.pos(x, y, z, ry, rx, rz)); }
    if (op.vento) {
      const w = new Float32Array(n), v = new T.Vector3();
      for (let i = 0; i < n; i++) w[i] = op.vento(v.fromBufferAttribute(g.attributes.position, i));
      g.setAttribute('vento', new T.BufferAttribute(w, 1));
    }
    g.applyMatrix4(m);
    const tom = 1 + (this.alea() - 0.5) * (op.var ?? 0.12), base = new T.Color(op.cor ?? 0xffffff);
    const v = new T.Vector3(), nr = new T.Vector3(), ao = op.ao;
    for (let i = 0; i < n; i++) {
      v.fromBufferAttribute(g.attributes.position, i);
      _cor.copy(base).multiplyScalar(tom);
      if (ao) _cor.multiplyScalar(1 - (ao[2] ?? 0.45) * (1 - limitar((v.y - ao[0]) / (ao[1] - ao[0]))));
      if (op.pintar) { nr.fromBufferAttribute(g.attributes.normal, i); op.pintar(v, _cor, nr); }
      cores[i * 3] = _cor.r; cores[i * 3 + 1] = _cor.g; cores[i * 3 + 2] = _cor.b;
    }
    g.setAttribute('color', new T.BufferAttribute(cores, 3));
    g.applyMatrix4(this.matriz);
    if (!this.pecas.has(mat)) this.pecas.set(mat, []);
    this.pecas.get(mat).push(g);
    return this;
  }
  /** Junta tudo. `setorizar` divide por quadrantes para o descarte de objetos fora da câmera. */
  construir(materiais, { setorizar = true, sombra = true } = {}) {
    const grupo = new T.Group();
    for (const [mat, lista] of this.pecas) {
      const setores = new Map();
      for (const g of lista) {
        g.computeBoundingSphere();
        const c = g.boundingSphere.center;
        const k = setorizar ? (c.length() < 21 ? 'c' : Math.floor(((Math.atan2(c.x, c.z) + Math.PI) / TAU) * 6)) : 0;
        if (!setores.has(k)) setores.set(k, []);
        setores.get(k).push(g);
      }
      for (const gs of setores.values()) {
        const malha = new T.Mesh(fundir(gs), materiais[mat]);
        malha.name = mat;
        malha.castShadow = sombra && !materiais[mat].userData.semSombra;
        malha.receiveShadow = true;
        malha.matrixAutoUpdate = false;
        grupo.add(malha);
      }
    }
    this.pecas.clear();
    return grupo;
  }
}

export function fundir(gs) {
  const nomes = ['position', 'normal', 'uv', 'color'];
  if (gs.some((g) => g.attributes.vento)) nomes.push('vento');
  const total = gs.reduce((s, g) => s + g.attributes.position.count, 0), r = new T.BufferGeometry();
  for (const nome of nomes) {
    const t = nome === 'uv' ? 2 : nome === 'vento' ? 1 : 3, arr = new Float32Array(total * t);
    let o = 0;
    for (const g of gs) { if (g.attributes[nome]) arr.set(g.attributes[nome].array, o); o += g.attributes.position.count * t; }
    r.setAttribute(nome, new T.BufferAttribute(arr, t));
  }
  r.computeBoundingSphere();
  return r;
}
