// Estrutura principal: praça, estátua, muralhas, portão, terraço e castelo.
import * as T from 'three';
import { Lote, loft, bloco, recorte, tubo } from '../grafico/geometria.js';
import { fbm, TAU, suavizar } from '../nucleo/util.js';
import { box, an, COR } from './construtor.js';
import { congelar } from '../personagens/esqueleto.js';
import { posarEstatua } from '../personagens/figurantes.js';

export const RAIO_PRACA = 19.5, RAIO_MURO = 38, TERRACO = 2.4;

/** Disco polar com cor por vértice. */
function disco(raios, seg, y = () => 0) {
  const P = [], I = []; raios.forEach((r) => { for (let i = 0; i < seg; i++) { const a = (i / seg) * TAU; P.push(Math.sin(a) * r, y(Math.sin(a) * r, Math.cos(a) * r), Math.cos(a) * r); } });
  for (let k = 0; k < raios.length - 1; k++) for (let i = 0; i < seg; i++) { const j = (i + 1) % seg, a = k * seg + i, b = k * seg + j, c = b + seg, d = a + seg; I.push(a, d, c, a, c, b); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setIndex(I); return g;
}

export function praca(k, locais) {
  const c = new T.Color();
  // piso com anéis e estrela de oito pontas em pedra mais escura
  k.add('laje', disco([0.01, 3, 4.6, 6.4, 6.9, 8.2, 8.7, 10.5, 12, 13.8, 14.3, 16, 17.6, RAIO_PRACA], 96), { cor: COR.laje, var: 0, pintar: (v, q) => {
    const r = Math.hypot(v.x, v.z), a = Math.atan2(v.x, v.z), e = Math.abs(((a / TAU) * 8 + 8.5) % 1 - 0.5) * 2;
    q.multiplyScalar(0.8 + fbm(v.x * 0.18 + 5, v.z * 0.18, 3) * 0.42);
    if ((r > 6.3 && r < 8.3) || (r > 13.7 && r < 14.4)) q.lerp(c.set(0x8c83b4), 0.62);
    if (r > 8.3 && r < 13.6 && e > 0.72 + (r - 8.3) * 0.045) q.lerp(c.set(0x9d8fb8), 0.5);
    if (r < 5) q.multiplyScalar(0.72 + r * 0.056); // sombra de contato do pedestal
  } });
  // meio-fio, com vãos onde saem os caminhos
  const vaos = [...locais.map((l) => Math.atan2(l.x, l.z)), Math.PI, 0];
  for (let i = 0; i < 100; i++) { const a = (i / 100) * TAU, perto = vaos.some((v) => Math.abs(((a - v + 9.4248) % TAU) - Math.PI) < 0.135); if (!perto) k.add('pedra', bloco(1.2, 0.22, 0.42, 0.06), { p: [Math.sin(a) * (RAIO_PRACA + 0.15), 0.05, Math.cos(a) * (RAIO_PRACA + 0.15)], r: [0, a, 0], cor: COR.muroEsc, var: 0.25 }); }
  // gramado e terra batida
  const dist = (x, z, l) => { const n = Math.hypot(l.x, l.z), t = Math.max(0, Math.min(n, (x * l.x + z * l.z) / n)); return Math.hypot(x - (l.x / n) * t, z - (l.z / n) * t); };
  k.add('chao', disco([19.4, 20.5, 22, 24, 26, 28, 30, 32, 34, 36, 38, 41], 120, (x, z) => -0.03 + (Math.hypot(x, z) > 40 ? -0.7 : 0)), { cor: 0xa4cc7c, var: 0, pintar: (v, q) => {
    const r = Math.hypot(v.x, v.z), f = fbm(v.x * 0.16 + 20, v.z * 0.16, 4); q.lerp(c.set(0x78ad7c), f).multiplyScalar(0.85 + f * 0.5);
    const d = Math.min(...locais.map((l) => dist(v.x, v.z, l)), Math.abs(v.x) + (v.z > 0 ? 0 : 4)); q.lerp(c.set(0xb59a7e), 1 - suavizar(1.6, 4.2, d + (f - 0.5) * 3)); q.lerp(c.set(0x7d7488), suavizar(34, 37, r) * 0.6);
  } });
  // caminhos de laje até cada local
  for (const l of [...locais, { x: 0, z: 34 }]) {
    const n = Math.hypot(l.x, l.z), a = Math.atan2(l.x, l.z);
    k.em(Lote.pos(0, 0, 0, a), () => { for (let r = RAIO_PRACA - 0.1; r < n - 2; r += 1.05) for (let s = -1; s <= 1; s++) if (k.alea() > 0.06) k.add('pedra', bloco(1.12 + k.alea() * 0.2, 0.12, 0.94 + k.alea() * 0.12, 0.05), { p: [s * 1.2 + (k.alea() - 0.5) * 0.14, -0.015 + k.alea() * 0.03, r + 0.5], r: [0, (k.alea() - 0.5) * 0.12, 0], cor: 0xc7ab9b, var: 0.35 }); });
  }
}

export function estatua(k, matsPers) {
  // pedestal octogonal em três níveis
  const f = Math.PI / 8;
  k.add('laje', loft([an(0, 3.5), an(0.26, 3.5), an(0.3, 3.44)], { lados: 8, fase: f }), { cor: COR.quente, ao: [-0.1, 0.4, 0.35] }); k.add('laje', loft([an(0.28, 2.9), an(0.56, 2.9), an(0.6, 2.84)], { lados: 8, fase: f }), { cor: COR.quente, ao: [0.1, 0.7, 0.35] });
  k.add('muro', loft([an(0.55, 2.2), an(0.95, 2.2), an(1.1, 1.85), an(3.2, 1.7), an(3.35, 2.02), an(3.75, 2.06), an(3.85, 1.9)], { lados: 8, fase: f }), { cor: COR.muro, ao: [0.4, 2.4, 0.45] });
  k.add('metal', loft([an(3.38, 2.1), an(3.52, 2.1)], { lados: 8, fase: f }), { cor: COR.ouro }); k.add('metal', loft([an(1.02, 2.0), an(1.12, 2.0)], { lados: 8, fase: f }), { cor: COR.ouro });
  for (let i = 0; i < 4; i++) k.em(Lote.pos(0, 0, 0, (i * Math.PI) / 2), () => { k.add('metal', bloco(1.05, 1.15, 0.08, 0.04), { p: [0, 2.15, 1.67], r: [-0.06, 0, 0], cor: 0x8d6a3a }); for (let j = 0; j < 4; j++) k.add('metal', box(0.7 - (j % 2) * 0.18, 0.06, 0.03), { p: [0, 2.48 - j * 0.2, 1.7 + j * 0.012], cor: 0x4f3a24 }); });
  k.bloqueiaC(0, 0, 2.95, 4); k.bloqueiaC(0, 0, 1.3, 11);
  // o antigo campeão, em bronze
  const [h, e] = posarEstatua(matsPers), partes = congelar(h, [e]);
  for (const g of partes) k.add('metal', g, { p: [0, 3.84, 0], s: 3.9, cor: 0xb99a6c, var: 0, pintar: (v, c, n) => { c.multiplyScalar(0.62 + 0.38 * Math.max(0, n.y * 0.6 + 0.5)); if (fbm(v.x * 1.6 + 9, v.y * 0.9 + v.z, 3) > 0.56) c.lerp(new T.Color(0x5f9a8a), 0.4); } });
  for (let i = 0; i < 4; i++) { const a = Math.PI / 4 + (i * Math.PI) / 2; k.braseiro(Math.sin(a) * 5.6, Math.cos(a) * 5.6, 1.05); }
}

export function muralhas(k) {
  const P = (g) => [RAIO_MURO * Math.sin((g * Math.PI) / 180), -RAIO_MURO * Math.cos((g * Math.PI) / 180)], h = 8.2;
  for (const s of [1, -1]) {
    const a = [28, 60, 92, 124, 153, 169.5].map((g) => P(g * s));
    for (let i = 0; i < a.length - 1; i++) { const [x0, z0] = a[i], [x1, z1] = a[i + 1], x = (x0 + x1) / 2, z = (z0 + z1) / 2, L = Math.hypot(x1 - x0, z1 - z0); let ry = Math.atan2(-(z1 - z0), x1 - x0); if (Math.sin(ry) * -x + Math.cos(ry) * -z < 0) ry += Math.PI; k.em(Lote.pos(x, 0, z, ry), () => k.muralha(L, h, 2.2, { tochas: i === 4 ? 0 : 2, bandeiras: i === 4 ? 0 : i % 2 ? 2 : 1 })); }
    a.slice(1, 5).forEach(([x, z], i) => k.torre(x, z, 2.9, i % 2 ? 11.5 : 13.5, { frente: Math.atan2(-x, -z), telha: i % 2 ? COR.telha : 0x5a63ae }));
  }
  portao(k);
}

function portao(k) {
  k.em(Lote.pos(0, 0, 38, Math.PI), () => {
    for (const s of [-1, 1]) k.torre(s * 5.9, 0, 2.7, 13, { frente: s * -0.2, janelas: 2 });
    k.add('muro', recorte([[-3.6, 0], [-2.3, 0], [-2.3, 3.6], [-1.7, 5], [0, 5.9], [1.7, 5], [2.3, 3.6], [2.3, 0], [3.6, 0], [3.6, 10], [-3.6, 10]], 3), { cor: COR.muro, ao: [0, 4, 0.45] });
    k.em(Lote.pos(0, 0, 1.5), () => { k.arco(2.3, 0.6, 0.5, { y: 3.55, ap: 0.12, n: 11 }); for (const s of [-1, 1]) for (let i = 0; i < 5; i++) k.add('pedra', bloco(0.62, 0.7, 0.5, 0.05), { p: [s * 2.6, 0.36 + i * 0.7, 0], cor: COR.quente }); });
    k.em(Lote.pos(0, 0, 1.6), () => k.ameias(7, 10, 0));
    // portas fechadas e grade levadiça
    for (const s of [-1, 1]) { k.add('madeira', box(2.25, 6, 0.3), { p: [s * 1.14, 2.9, -0.6], cor: COR.madeira, ao: [0, 3, 0.4] }); for (let i = 0; i < 4; i++) k.add('metal', bloco(2.1, 0.16, 0.08, 0.02), { p: [s * 1.14, 0.7 + i * 1.25, -0.42], cor: COR.ferro }); k.add('metal', new T.TorusGeometry(0.2, 0.035, 5, 10), { p: [s * 0.35, 2.3, -0.38], cor: COR.ouro }); }
    for (let i = 0; i < 6; i++) k.add('metal', box(0.13, 2.6, 0.13), { p: [-1.9 + i * 0.76, 5.0, 0.7], cor: COR.ferro }); for (let i = 0; i < 3; i++) k.add('metal', box(4.6, 0.12, 0.12), { p: [0, 4 + i * 0.7, 0.72], cor: COR.ferro });
    for (const s of [-1, 1]) { k.estandarte(s * 5.6, 9.6, 2.95, 1.7, 4.6); k.tocha(s * 3.25, 3.1, 1.75); }
    k.bloqueia(0, 0, 3.6, 1.6, 10);
  });
}

export function castelo(k) {
  const y = TERRACO, m = k.mundo;
  // terraço e escadaria
  k.add('muro', box(27, y, 13), { p: [0, y / 2, -31.5], cor: COR.muro, ao: [0, 2.2, 0.45] }); k.add('laje', box(27.2, 0.16, 13.1), { p: [0, y - 0.02, -31.45], cor: COR.laje });
  k.em(Lote.pos(0, 0, -19), () => k.escada(9.6, y, 6, 10));
  for (const s of [-1, 1]) {
    k.add('muro', recorte([[0, 0], [6.4, 0], [6.4, y + 0.5], [5.8, y + 0.5], [0.8, 0.75], [0, 0.75]], 0.8), { p: [s * 5.2, 0, -18.7], r: [0, Math.PI / 2, 0], cor: COR.muro, ao: [0, 2, 0.4] });
    m.caixa(new T.Matrix4(), s * 5.2, -22, 0.4, 3.2, y + 0.8, 0, false); m.caixa(new T.Matrix4(), s * 9.4, -31.5, 4.1, 6.5, y, 0, false); m.caixa(new T.Matrix4(), s * 12.8, -36.8, 1.2, 1, 9, 0, false); // fecha o vão entre as torres
    k.em(Lote.pos(s * 5.2, 0, -18.4), () => { k.add('muro', bloco(1.25, 1.7, 1.25, 0.08), { p: [0, 0.85, 0], cor: COR.muro, ao: [0, 1.6, 0.4] }); k.add('pedra', bloco(1.5, 0.22, 1.5, 0.06), { p: [0, 1.75, 0], cor: COR.quente }); k.bloqueia(0, 0, 0.7, 0.7, 2.4); }); k.braseiro(s * 5.2, -18.4, 0.8, 1.85);
    // balaustrada
    for (const [x, z, L, r] of [[s * 9.4, -25.25, 7.4, 0], [s * 13.3, -31, 11.6, Math.PI / 2]]) k.em(Lote.pos(x, y, z, r), () => { k.add('pedra', bloco(L, 0.18, 0.5, 0.05), { p: [0, 0.1, 0], cor: COR.quente }); k.add('pedra', bloco(L, 0.2, 0.55, 0.06), { p: [0, 1.0, 0], cor: COR.quente }); const n = Math.round(L / 0.62); for (let i = 0; i < n; i++) k.add('pedra', loft([an(0.18, 0.13), an(0.42, 0.17), an(0.62, 0.08), an(0.92, 0.13)], { lados: 6 }), { p: [-L / 2 + (i + 0.5) * (L / n), 0, 0], cor: COR.muro }); k.bloqueia(0, 0, L / 2, 0.28, 1.1, 0, false); });
    k.em(Lote.pos(s * 5.4, y, -25.25), () => { k.add('muro', bloco(0.95, 1.5, 0.95, 0.06), { p: [0, 0.75, 0], cor: COR.muro }); k.add('pedra', bloco(1.15, 0.18, 1.15, 0.05), { p: [0, 1.56, 0], cor: COR.quente }); k.add('pedra', new T.IcosahedronGeometry(0.42, 1), { p: [0, 2.02, 0], cor: COR.muro }); k.bloqueia(0, 0, 0.45, 0.45, 2); });
  }
  m.rampa(-4.8, 4.8, -19, -25, y); m.rampa(-13.3, 13.3, -38, -25, y, true);

  // fachada da torre de menagem
  k.em(Lote.pos(0, y, -38), () => {
    const H = 15;
    k.add('muro', recorte([[-7, 0], [-2.1, 0], [-2.1, 4], [-1.5, 5.6], [0, 6.7], [1.5, 5.6], [2.1, 4], [2.1, 0], [7, 0], [7, H], [-7, H]], 5), { cor: COR.muro, ao: [0, 5, 0.45] });
    k.add('madeira', box(4.4, 7, 0.4), { p: [0, 3.5, 1], cor: COR.madeiraEsc, ao: [0, 4, 0.4] }); k.add('metal', box(0.08, 6.8, 0.1), { p: [0, 3.4, 1.22], cor: 0x201c2c });
    for (const s of [-1, 1]) { for (let i = 0; i < 4; i++) k.add('metal', bloco(1.9, 0.18, 0.1, 0.03), { p: [s * 1.05, 0.8 + i * 1.3, 1.22], cor: COR.ouro }); k.add('metal', new T.TorusGeometry(0.28, 0.05, 6, 12), { p: [s * 0.42, 2.7, 1.3], cor: COR.ouro }); }
    k.em(Lote.pos(0, 0, 2.5), () => { k.arco(2.1, 0.75, 0.7, { y: 3.95, ap: 0.24, n: 13 }); for (const s of [-1, 1]) { for (let i = 0; i < 5; i++) k.add('pedra', bloco(0.78, 0.78, 0.7, 0.06), { p: [s * 2.46, 0.4 + i * 0.78, 0], cor: COR.quente }); k.estandarte(s * 4.9, 11.2, 0.35, 2.3, 7.2); k.tocha(s * 3.35, 3.2, 0.05, { luz: 16 }); } k.ameias(14.4, H, -0.1, { cor: COR.muro }); });
    for (const x of [-2.6, 0, 2.6]) k.janela(x, 9.4, 2.5, 1.1, 2.6);
    k.add('pedra', box(14.4, 0.4, 5.4), { p: [0, 8.4, 0], cor: COR.muroEsc }); k.add('pedra', box(14.4, 0.4, 5.4), { p: [0, H - 0.4, 0], cor: COR.muroEsc });
    k.bloqueia(0, 0, 7, 2.6, H);
  });
  for (const s of [-1, 1]) {
    k.torre(s * 9.2, -38.5, 3.3, 19, { y, frente: s * -0.15 }); k.torre(s * 17.2, -35.5, 3.6, 15.5, { frente: s * -0.5, telha: 0x5a63ae });
    k.torre(s * 14.5, -49, 3.4, 27, { y, frente: s * -0.25, telha: 0x5a63ae, solida: false }); k.torre(s * 5.4, -47.5, 2.2, 31, { y, frente: 0, solida: false, janelas: 2 });
  }
  // corpo principal e grande torre
  k.em(Lote.pos(0, y, -49), () => {
    k.add('muro', box(25, 20, 13), { p: [0, 10, 0], cor: COR.muro, ao: [0, 14, 0.4] }); k.em(Lote.pos(0, 0, 6.5), () => { k.ameias(25, 20, 0); for (const x of [-9.6, 9.6]) k.janela(x, 14.5, 0, 1.2, 2.8); });
    k.add('telha', recorte([[-7, 0], [7, 0], [0, 7.5]], 22), { p: [0, 21, 0], r: [0, Math.PI / 2, 0], cor: COR.telha });
    k.torre(0, -3, 5.4, 34, { solida: false, janelas: 3, telha: COR.telha });
    for (const s of [-1, 1]) k.em(Lote.pos(s * 9.2, 0, 6.6), () => k.add('muro', recorte([[0, 0], [2, 0], [1.2, 12], [0, 17]], 1.4), { p: [0, 0, 0], r: [0, -Math.PI / 2, 0], cor: COR.muro }));
  });
}
