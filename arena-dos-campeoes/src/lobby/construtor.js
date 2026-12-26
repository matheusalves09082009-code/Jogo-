// Peças de construção medieval reutilizáveis: muros, torres, arcos, tochas, barris...
import * as T from 'three';
import { Lote, loft, tubo, bloco, recorte, pedra } from '../grafico/geometria.js';
import { Mundo } from '../nucleo/colisao.js';
import { TAU, semente } from '../nucleo/util.js';

const box = (x, y, z) => new T.BoxGeometry(x, y, z);
const an = (y, r, rz = r, o = {}) => ({ c: [0, y, 0], rx: r, rf: rz, rb: rz, ...o });
export { box, an };

// Paleta da fortaleza (as texturas escurecem ~40%, por isso os tons são claros)
export const COR = { muro: 0xcfc4e6, muroEsc: 0x9c92bb, quente: 0xf0d8c4, laje: 0xf3d9c2, telha: 0x6473c4, telhaV: 0xb04a48, madeira: 0xc58f62, madeiraEsc: 0x8a5c40, ferro: 0x4a4d60, ouro: 0xe0a63f, pano: 0xc22a34, escuro: 0x14101e, janela: new T.Color(1.35, 0.78, 0.32) };

export class Construtor {
  constructor() {
    this.alea = semente(2026); this.lote = new Lote(this.alea); this.mundo = new Mundo();
    this.chamas = []; this.halos = []; this.luzes = []; this.particulas = []; this.moveis = []; this.arvores = []; this.arbustos = []; this.pedras = [];
  }
  em(m, fn) { this.lote.em(m, fn); return this; }
  ponto(x, y, z) { return new T.Vector3(x, y, z).applyMatrix4(this.lote.matriz); }
  add(mat, g, op) { this.lote.add(mat, g, op); return this; }
  bloqueia(x, z, hx, hz, topo, ang = 0, cam) { this.mundo.caixa(this.lote.matriz, x, z, hx, hz, topo, ang, cam); }
  bloqueiaC(x, z, r, topo, cam) { this.mundo.circulo(this.lote.matriz, x, z, r, topo, cam); }

  fogo(x, y, z, t = 0.6, { cor = 0xff7a24, luz = 14, brasas = 6, halo = 5, alc } = {}) {
    const p = this.ponto(x, y, z);
    this.chamas.push({ p, t, cor }); if (t > 0.8) this.chamas.push({ p: p.clone().add(new T.Vector3(0.12 * t, -0.05, 0.1 * t)), t: t * 0.7, cor }, { p: p.clone().add(new T.Vector3(-0.14 * t, -0.05, -0.05 * t)), t: t * 0.62, cor });
    const up = p.clone().add(new T.Vector3(0, t * 0.55, 0));
    this.halos.push({ p: up, t: t * halo, cor: new T.Color(cor).multiplyScalar(0.34) });
    if (luz) this.luzes.push({ p: up.clone().add(new T.Vector3(0, 0.35, 0)), cor: 0xff9448, i: luz, alc });
    if (brasas) this.particulas.push({ p, n: brasas, r: t * 0.5, tam: 0.05, cor: 0xffa040, tipo: 0 });
  }

  /** Ameias alinhadas a x, de -L/2 a L/2. */
  ameias(L, y, z, { passo = 1.5, alt = 1.0, esp = 0.55, cor = COR.muro } = {}) {
    const n = Math.max(1, Math.round(L / passo)), p = L / n;
    this.add('muro', box(L, 0.42, esp), { p: [0, y + 0.21, z], cor });
    for (let i = 0; i < n; i++) { const x = -L / 2 + p * (i + 0.5); this.add('muro', box(p * 0.56, alt, esp), { p: [x, y + 0.42 + alt / 2, z], cor }); this.add('pedra', bloco(p * 0.64, 0.14, esp + 0.12, 0.04), { p: [x, y + 0.42 + alt + 0.05, z], cor: 0xa39ac0 }); }
  }

  /** Pedras em cunha formando um arco. ap = 0 arco pleno; > 0 arco ogival. */
  arco(r, esp, prof, { y = 0, ap = 0, n = 11, cor = COR.quente, z = 0, mat = 'pedra', chave = true } = {}) {
    for (let i = 0; i < n; i++) {
      const a = Math.PI * ((i + 0.5) / n), s = Math.cos(a), h = Math.sin(a), R = r + esp / 2, x = s * R, yy = h * R * (1 + ap) + (ap ? (1 - Math.abs(s)) * r * ap * 0.4 : 0);
      const k = chave && i === (n - 1) / 2, comp = ((Math.PI * R) / n) * (1 + ap * 0.55) * 0.97;
      this.add(mat, bloco(comp, esp * (k ? 1.35 : 0.96 + (i % 2) * 0.1), prof * (k ? 1.15 : 1), 0.05), { p: [x, y + yy, z], r: [0, 0, a - Math.PI / 2 + (ap ? -Math.sign(s) * ap * 0.35 * Math.abs(s) * h : 0)], cor });
    }
  }

  /** Janela em arco, acesa por dentro. Fica na face +z. */
  janela(x, y, z, l = 0.8, a = 1.5, { cor = COR.janela, moldura = COR.quente } = {}) {
    this.em(Lote.pos(x, y, z), () => {
      const pts = [[-l / 2, 0], [l / 2, 0], [l / 2, a - l / 2], [l * 0.36, a - l * 0.16], [0, a + l * 0.1], [-l * 0.36, a - l * 0.16], [-l / 2, a - l / 2]];
      this.add('brilho', recorte(pts, 0.04), { p: [0, 0, 0.01], cor, var: 0.4, pintar: (v, c) => c.multiplyScalar(0.55 + 0.45 * (1 - v.y / a)) });
      const m = pts.map(([X, Y]) => [X * 1.38, Y * 1.1 - 0.05]);
      this.add('pedra', recorte(m, 0.2, { furos: [pts] }), { p: [0, 0, 0.05], cor: moldura });
      this.add('pedra', bloco(l * 1.7, 0.16, 0.34, 0.04), { p: [0, -0.1, 0.1], cor: moldura });
      this.add('metal', box(0.045, a, 0.05), { p: [0, a / 2, 0.05], cor: COR.ferro }); this.add('metal', box(l, 0.045, 0.05), { p: [0, a * 0.42, 0.05], cor: COR.ferro });
    });
  }

  estandarte(x, y, z, l, a, { cor = COR.pano, haste = true } = {}) {
    // plano recortado em ponta, com UV próprio e peso de vento crescendo até a barra
    const g = new T.PlaneGeometry(l, a, 3, 9), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const t = 0.5 - p.getY(i) / a; if (t > 0.8) p.setY(i, p.getY(i) + ((t - 0.8) / 0.2) * Math.abs(p.getX(i) / l) * 2 * a * 0.12); }
    this.add('estandarte', g, { p: [x, y - a / 2, z], cor, manterUV: true, vento: (v) => Math.max(0, 0.5 - v.y / a), var: 0.05 });
    if (haste) { this.add('metal', loft([an(-l * 0.6, 0.035), an(l * 0.6, 0.035)], { lados: 6 }), { p: [x, y + 0.02, z], r: [0, 0, Math.PI / 2], cor: COR.ouro }); for (const s of [-1, 1]) this.add('metal', new T.OctahedronGeometry(0.09), { p: [x + s * l * 0.62, y + 0.02, z], cor: COR.ouro }); }
  }

  tocha(x, y, z, op) { // presa à parede, face +z
    this.em(Lote.pos(x, y, z), () => {
      this.add('metal', bloco(0.16, 0.42, 0.06, 0.02), { p: [0, 0, 0.03], cor: COR.ferro });
      this.add('metal', tubo([[0, -0.12, 0.04], [0, -0.16, 0.24], [0, 0.02, 0.36]], [0.03, 0.03, 0.03], 5), { cor: COR.ferro });
      this.add('madeira', loft([an(-0.25, 0.04), an(0.3, 0.065)], { lados: 7 }), { p: [0, 0.05, 0.36], r: [0.16, 0, 0], cor: COR.madeiraEsc });
      this.add('metal', loft([an(0, 0.08), an(0.1, 0.12), an(0.18, 0.1)], { lados: 8 }), { p: [0, 0.3, 0.4], cor: COR.ferro });
      this.fogo(0, 0.42, 0.41, 0.55, op);
    });
  }

  braseiro(x, z, e = 1, y = 0) {
    this.em(Lote.pos(x, y, z, 0, 0, 0, e), () => {
      this.add('pedra', loft([an(0, 0.55), an(0.14, 0.55), an(0.2, 0.42)], { lados: 8 }), { cor: COR.muroEsc });
      for (let i = 0; i < 3; i++) { const a = (i / 3) * TAU; this.add('metal', tubo([[Math.sin(a) * 0.4, 0.15, Math.cos(a) * 0.4], [Math.sin(a) * 0.15, 0.6, Math.cos(a) * 0.15], [Math.sin(a) * 0.42, 1.08, Math.cos(a) * 0.42]], [0.05, 0.04, 0.045], 5), { cor: COR.ferro }); }
      this.add('metal', loft([an(0.86, 0.2), an(0.95, 0.42), an(1.15, 0.56), an(1.2, 0.58), an(1.2, 0.48), an(1.05, 0.3)], { lados: 12, tampas: false }), { cor: 0x6b5a48 });
      this.add('brilho', loft([an(1.05, 0.46), an(1.12, 0.3)], { lados: 9 }), { cor: new T.Color(1.2, 0.36, 0.08), var: 0 });
      this.fogo(0, 1.12, 0, 1.05 * e, { luz: 26, brasas: 14, halo: 5.5 }); this.bloqueiaC(0, 0, 0.6 * e, 1.6);
    });
  }

  /** Torre redonda completa: base alargada, frisos, janelas, mísulas, ameias e telhado cônico. */
  torre(x, z, r, h, { telha = COR.telha, y = 0, topo = true, janelas = 3, flamula = true, cor = COR.muro, solida = true, frente = 0 } = {}) {
    this.em(Lote.pos(x, y, z), () => {
      const L = 14;
      this.add('muro', loft([an(0, r * 1.22), an(1.6, r * 1.06), an(2.2, r), an(h * 0.6, r * 0.97), an(h, r * 0.97)], { lados: L }), { cor, uv: { cil: r }, ao: [0, 4, 0.45] });
      this.add('pedra', loft([an(2.1, r * 1.07), an(2.4, r * 1.07)], { lados: L }), { cor: COR.quente }); this.add('pedra', loft([an(h * 0.62, r * 1.04), an(h * 0.62 + 0.28, r * 1.04)], { lados: L }), { cor: COR.muroEsc });
      for (let i = 0; i < janelas; i++) { const a = frente + (i - (janelas - 1) / 2) * 0.95, yy = h * (0.42 + (i % 2) * 0.24); this.em(Lote.pos(Math.sin(a) * r * 0.955, yy, Math.cos(a) * r * 0.955, a), () => this.janela(0, 0, 0, 0.6 + r * 0.05, 1.5)); }
      const n = Math.round(r * 5);
      for (let i = 0; i < n; i++) { const a = (i / n) * TAU; this.add('pedra', box(0.34, 0.7, 0.55), { p: [Math.sin(a) * r * 1.03, h - 0.3, Math.cos(a) * r * 1.03], r: [0, a, 0], cor: COR.muroEsc }); }
      this.add('muro', loft([an(h, r * 1.2), an(h + 0.9, r * 1.2)], { lados: L }), { cor, uv: { cil: r } });
      const m = Math.round(r * 4.4); for (let i = 0; i < m; i++) { const a = (i / m) * TAU; this.add('muro', box(((TAU * r * 1.15) / m) * 0.56, 0.9, 0.5), { p: [Math.sin(a) * r * 1.09, h + 1.35, Math.cos(a) * r * 1.09], r: [0, a, 0], cor }); }
      if (topo) {
        const t = r * 2.5;
        this.add('muro', loft([an(h + 0.8, r * 0.82), an(h + 2.3, r * 0.82)], { lados: L }), { cor, uv: { cil: r } });
        this.add('telha', loft([an(h + 2.05, r * 1.16), an(h + 2.3, r * 1.12), an(h + 2.3 + t * 0.3, r * 0.72), an(h + 2.3 + t * 0.68, r * 0.31), an(h + 2.3 + t, 0.06)], { lados: L }), { cor: telha, uv: { cil: r * 0.7 }, ao: [h + 1.6, h + 4, 0.3] });
        this.add('metal', loft([an(h + 2.2 + t, 0.09), an(h + 2.5 + t, 0.2), an(h + 2.8 + t, 0.07), an(h + 3.9 + t, 0.02)], { lados: 6 }), { cor: COR.ouro });
        if (flamula) { const g = new T.PlaneGeometry(2.4, 0.95, 6, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const u = p.getX(i) / 2.4 + 0.5; p.setY(i, p.getY(i) * (1 - u * 0.85)); } this.add('pano', g, { p: [1.2, h + 3.35 + t, 0], cor: COR.pano }); }
      }
      if (solida) this.bloqueiaC(0, 0, r * 1.12, h);
    });
  }

  /** Trecho de muralha centrado em x, com o interior voltado para +z. */
  muralha(L, h, esp, { tochas = 2, bandeiras = 1 } = {}) {
    this.add('muro', box(L, h, esp), { p: [0, h / 2, 0], cor: COR.muro, ao: [0, 4.5, 0.5] });
    this.add('muro', recorte([[-esp / 2 - 0.7, 0], [esp / 2 + 0.7, 0], [esp / 2, 2.1], [-esp / 2, 2.1]], L), { r: [0, Math.PI / 2, 0], cor: COR.muroEsc, ao: [0, 2.4, 0.5] });
    this.add('pedra', box(L, 0.26, esp + 0.24), { p: [0, 2.2, 0], cor: COR.quente }); this.add('pedra', box(L, 0.3, esp + 0.9), { p: [0, h, 0], cor: COR.muroEsc });
    for (const s of [1, -1]) this.em(Lote.pos(0, 0, s * (esp / 2 + 0.18)), () => this.ameias(L, h + 0.14, 0, { alt: s > 0 ? 0.35 : 1 }));
    const n = Math.round(L / 1.15); for (let i = 0; i < n; i++) this.add('pedra', box(0.32, 0.55, 0.42), { p: [-L / 2 + (i + 0.5) * (L / n), h - 0.42, esp / 2 + 0.2], cor: COR.muroEsc });
    const c = Math.max(2, Math.round(L / 6)); for (let i = 1; i < c; i++) { const x = -L / 2 + (L / c) * i; this.add('muro', recorte([[0, 0], [1.25, 0], [0.75, h * 0.55], [0, h * 0.78]], 1), { p: [x, 0, esp / 2], r: [0, -Math.PI / 2, 0], cor: COR.muro, ao: [0, 4, 0.45] }); }
    for (let i = 0; i < tochas; i++) this.tocha((i - (tochas - 1) / 2) * (L / Math.max(1, tochas)) + L * 0.07, 3.3, esp / 2 + 0.02, { brasas: 3, luz: 9 });
    for (let i = 0; i < bandeiras; i++) this.estandarte((i - (bandeiras - 1) / 2) * 5 - L * 0.12, h - 0.9, esp / 2 + 0.3, 1.5, 3.7);
    this.bloqueia(0, 0, L / 2, esp / 2 + 0.6, h + 1);
  }

  escada(L, h, prof, n, { cor = COR.quente, z0 = 0 } = {}) { // sobe em direção a -z
    for (let i = 0; i < n; i++) this.add('pedra', bloco(L - (i % 2) * 0.05, h / n + 0.02, prof / n + 0.1, 0.03), { p: [0, (h / n) * (i + 0.5), z0 - (prof / n) * (i + 0.5)], cor, ao: [(h / n) * i - 0.2, (h / n) * (i + 1), 0.3] }).add('pedra', box(L, (h / n) * i + 0.01, prof / n), { p: [0, (h / n) * i * 0.5, z0 - (prof / n) * (i + 0.5)], cor: COR.muroEsc });
  }

  barril(x, z, e = 1, y = 0, deitado = false) {
    this.em(Lote.pos(x, y + (deitado ? 0.38 * e : 0), z, this.alea() * 6, deitado ? Math.PI / 2 : 0, 0, e), () => {
      const o = deitado ? -0.5 : 0;
      this.add('madeira', loft([an(o, 0.32), an(o + 0.25, 0.39), an(o + 0.5, 0.41), an(o + 0.75, 0.39), an(o + 1, 0.32)], { lados: 12, tampas: false }), { cor: COR.madeira, uv: { cil: 0.4 }, ao: [o, o + 0.5, 0.3] });
      for (const yy of [0.04, 0.94]) this.add('madeira', loft([an(o + yy, 0.31), an(o + yy + 0.01, 0.31)], { lados: 12 }), { cor: COR.madeiraEsc });
      for (const yy of [0.12, 0.34, 0.66, 0.86]) this.add('metal', loft([an(o + yy - 0.03, 0.36 + 0.06 * Math.sin(yy * 3.14)), an(o + yy + 0.03, 0.36 + 0.06 * Math.sin(yy * 3.14))], { lados: 12, tampas: false }), { cor: COR.ferro });
    });
    if (!deitado) this.bloqueiaC(x, z, 0.42 * e, y + e);
  }
  caixote(x, z, e = 0.9, ry = 0, y = 0) {
    this.em(Lote.pos(x, y, z, ry, 0, 0, e), () => {
      this.add('madeira', box(0.92, 0.92, 0.92), { p: [0, 0.5, 0], cor: COR.madeira, ao: [0, 0.8, 0.35] });
      for (const a of [-1, 1]) for (const b of [-1, 1]) { this.add('madeira', bloco(0.12, 1, 0.12, 0.02), { p: [a * 0.45, 0.5, b * 0.45], cor: COR.madeiraEsc }); this.add('madeira', bloco(1, 0.12, 0.12, 0.02), { p: [0, 0.5 + a * 0.45, b * 0.45], cor: COR.madeiraEsc }); this.add('madeira', bloco(0.12, 0.12, 1, 0.02), { p: [a * 0.45, 0.5 + b * 0.45, 0], cor: COR.madeiraEsc }); }
    });
    if (!y) this.bloqueia(x, z, 0.5 * e, 0.5 * e, e, ry);
  }
  saco(x, z, e = 1, cor = 0xc9a97a, y = 0) { this.add('pano', loft([an(0, 0.24), an(0.08, 0.34), an(0.3, 0.35), an(0.5, 0.26), an(0.6, 0.1), an(0.66, 0.15), an(0.72, 0.13)], { lados: 9 }), { p: [x, y, z], s: e, r: [0, this.alea() * 6, (this.alea() - 0.5) * 0.2], cor, ao: [y, y + 0.4, 0.35] }); }
  poste(x, z, y = 0) { // lampião de rua
    this.em(Lote.pos(x, y, z), () => {
      this.add('pedra', loft([an(0, 0.3), an(0.3, 0.26), an(0.36, 0.16)], { lados: 8 }), { cor: COR.muroEsc }); this.add('metal', loft([an(0.3, 0.075), an(0.9, 0.055), an(1, 0.085), an(1.1, 0.055), an(2.9, 0.045)], { lados: 7 }), { cor: COR.ferro });
      this.add('metal', tubo([[0, 2.85, 0], [0, 3.15, 0.1], [0, 3.2, 0.42], [0, 3.02, 0.55]], [0.04, 0.035, 0.03, 0.022], 5), { cor: COR.ferro });
      this.add('metal', loft([an(2.9, 0.17), an(2.95, 0.19), an(3.05, 0.05)], { lados: 6 }), { p: [0, 0, 0.55], cor: COR.ferro }); this.add('metal', loft([an(2.45, 0.09), an(2.5, 0.14)], { lados: 6 }), { p: [0, 0, 0.55], cor: COR.ferro });
      this.add('brilho', loft([an(2.5, 0.1), an(2.9, 0.145)], { lados: 6 }), { p: [0, 0, 0.55], cor: new T.Color(1.5, 0.85, 0.35), var: 0 }); for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; this.add('metal', box(0.02, 0.42, 0.02), { p: [Math.sin(a) * 0.135, 2.7, 0.55 + Math.cos(a) * 0.135], cor: COR.ferro }); }
      this.halos.push({ p: this.ponto(0, 2.7, 0.55), t: 2.6, cor: new T.Color(0xff9a45).multiplyScalar(0.4) }); this.luzes.push({ p: this.ponto(0, 2.6, 0.75), cor: 0xffab5e, i: 9, fixa: true }); this.bloqueiaC(0, 0, 0.28, 3, false);
    });
  }
  banco(x, z, ry) { this.em(Lote.pos(x, 0, z, ry), () => { this.add('madeira', bloco(1.7, 0.1, 0.46, 0.03), { p: [0, 0.48, 0], cor: COR.madeira }); for (const s of [-1, 1]) this.add('pedra', bloco(0.22, 0.44, 0.42, 0.04), { p: [s * 0.62, 0.22, 0], cor: COR.muroEsc }); this.bloqueia(0, 0, 0.85, 0.25, 0.6); }); }
}
