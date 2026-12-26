// Os locais interativos da fortaleza, cada um com arquitetura e cor próprias.
import * as T from 'three';
import { Lote, loft, tubo, bloco, recorte, pedra } from '../grafico/geometria.js';
import { criarPortal } from '../grafico/efeitos.js';
import { TAU } from '../nucleo/util.js';
import { box, an, COR } from './construtor.js';

const pol = (g, r) => ({ x: r * Math.sin((g * Math.PI) / 180), z: -r * Math.cos((g * Math.PI) / 180) });

// `alt` = altura da placa com o nome; `frente` = distância do ponto de interação à frente do local
export const LOCAIS = [
  { id: 'salao', nome: 'Salão dos Campeões', sub: 'Conheça seus heróis', ...pol(-47, 28.5), alt: 5.6, frente: 5.4, acao: 'Entrar no salão' },
  { id: 'arenas', nome: 'Portal das Arenas', sub: 'Escolha sua batalha', ...pol(47, 28), alt: 7.0, frente: 3.6, acao: 'Tocar no portal' },
  { id: 'ferreiro', nome: 'Ferreiro', sub: 'Armas e armaduras', ...pol(-91, 27.5), alt: 5.2, frente: 4.4, acao: 'Ver a forja' },
  { id: 'mercador', nome: 'Mercador', sub: 'Capas e raridades', ...pol(91, 27), alt: 5.0, frente: 3.8, acao: 'Ver mercadorias' },
  { id: 'titas', nome: 'Portal dos Titãs', sub: 'Só para os corajosos', ...pol(-137, 29.5), alt: 9.4, frente: 5.2, acao: 'Encarar o portal' },
  { id: 'quadro', nome: 'Quadro de Desafios', sub: 'Missões e recompensas', ...pol(137, 24.5), alt: 4.3, frente: 2.4, acao: 'Ler o quadro' },
];
const base = (l) => Lote.pos(l.x, 0, l.z, Math.atan2(-l.x, -l.z));

export function construirLocais(k) {
  for (const l of LOCAIS) k.em(base(l), () => { CONSTRUIR[l.id](k); l.ponto = k.ponto(0, 0, l.frente); l.placa = k.ponto(0, l.alt, l.id === 'salao' ? 1.4 : 0.6); l.centro = k.ponto(0, 1.6, 0); });
}

const portal = (k, x, y, z, r, a, b, oval, cor) => {
  const p = criarPortal(r, a, b, oval); p.applyMatrix4(k.lote.matriz.clone().multiply(Lote.pos(x, y, z))); k.moveis.push({ o: p });
  const c = k.ponto(x, y, z + 0.6); k.halos.push({ p: c, t: r * 6.5, cor: new T.Color(cor).multiplyScalar(0.32) }); k.luzes.push({ p: k.ponto(x, y, z + 1.6), cor, i: 42, fixa: true, alc: 16 });
};

const CONSTRUIR = {
  salao(k) {
    // templo de pedra com colunata, frontão e um portal violeta na entrada
    for (let i = 0; i < 3; i++) k.add('laje', bloco(11.6 - i * 0.7, 0.16, 8.4 - i * 0.7, 0.04), { p: [0, 0.08 + i * 0.15, -1.2 + i * 0.05], cor: COR.quente });
    k.add('muro', box(9.4, 6, 5), { p: [0, 3.3, -3], cor: COR.muro, ao: [0.4, 4, 0.45] });
    for (const s of [-1, 1]) for (const x of [1.95, 4.35]) {
      k.add('pedra', loft([an(0.45, 0.56), an(0.7, 0.56), an(0.78, 0.44)], { lados: 10 }), { p: [s * x, 0, 1.6], cor: COR.quente }); const can = (a) => 1 - 0.05 * Math.abs(Math.sin(a * 5));
      k.add('muro', loft([an(0.75, 0.42, 0.42, { f: can }), an(3, 0.4, 0.4, { f: can }), an(4.9, 0.35, 0.35, { f: can })], { lados: 20 }), { p: [s * x, 0, 1.6], cor: 0xe6d8f0, uv: { cil: 0.42 }, ao: [0.4, 3, 0.35] });
      k.add('pedra', loft([an(4.85, 0.36), an(5.1, 0.55), an(5.3, 0.58)], { lados: 10 }), { p: [s * x, 0, 1.6], cor: COR.quente }); k.add('metal', loft([an(4.72, 0.4), an(4.82, 0.4)], { lados: 12 }), { p: [s * x, 0, 1.6], cor: COR.ouro }); k.bloqueiaC(s * x, 1.6, 0.5, 5, false);
    }
    k.add('muro', box(10.6, 0.75, 7.8), { p: [0, 5.65, -1.6], cor: COR.muro }); k.add('pedra', box(11, 0.22, 8.1), { p: [0, 6.1, -1.6], cor: COR.quente });
    k.add('muro', recorte([[-5.2, 0], [5.2, 0], [0, 2.7]], 7.4), { p: [0, 6.2, -1.6], cor: COR.muro }); k.add('pedra', recorte([[-5.5, -0.02], [-4.6, -0.02], [0, 2.35], [4.6, -0.02], [5.5, -0.02], [0, 3.0]], 0.5), { p: [0, 6.2, 2.05], cor: COR.quente });
    k.add('telha', recorte([[-5.8, -0.1], [0, 3.0], [5.8, -0.1], [5.8, 0.16], [0, 3.3], [-5.8, 0.16]], 7.6), { p: [0, 6.22, -2], cor: COR.telha });
    k.em(Lote.pos(0, 7.25, 2.3), () => { k.add('metal', recorte([[-0.8, -0.35], [-0.95, 0.5], [-0.45, 0.12], [0, 0.85], [0.45, 0.12], [0.95, 0.5], [0.8, -0.35]], 0.14, { chanfro: 0.03 }), { cor: COR.ouro }); k.add('metal', box(1.66, 0.16, 0.18), { p: [0, -0.52, 0], cor: COR.ouro }); for (const x of [-0.45, 0, 0.45]) k.add('metal', new T.OctahedronGeometry(0.1), { p: [x, -0.1, 0.08], cor: 0xb03ad8 }); });
    k.em(Lote.pos(0, 0.45, -0.42), () => { k.arco(1.5, 0.5, 0.5, { y: 2.2, n: 11, ap: 0.1 }); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) k.add('pedra', bloco(0.52, 0.54, 0.5, 0.05), { p: [s * 1.76, 0.28 + i * 0.55, 0], cor: COR.quente }); });
    k.add('pedra', recorte([[-1.5, 0], [1.5, 0], [1.5, 2.2], [1.1, 3.3], [0, 3.8], [-1.1, 3.3], [-1.5, 2.2]], 0.1), { p: [0, 0.45, -0.46], cor: 0x1a1030 });
    portal(k, 0, 2.15, -0.25, 1.35, 0x3a0d8a, 0xb86bff, 1.25, 0xa45cff);
    for (const s of [-1, 1]) { k.estandarte(s * 3.15, 5.0, -0.32, 1.25, 3.4, { cor: 0x7a3fc0 }); k.tocha(s * 4.35, 2.7, -0.48, { luz: 0 }); }
    for (const s of [-1, 1]) k.em(Lote.pos(s * 5.7, 0, 3.4, s * -0.15), () => { // vasos com chama ladeando a escada
      k.add('pedra', bloco(0.9, 1, 0.9, 0.08), { p: [0, 0.5, 0], cor: COR.muro }); k.add('pedra', loft([an(1, 0.24), an(1.1, 0.42), an(1.35, 0.5), an(1.42, 0.44)], { lados: 10 }), { cor: COR.quente }); k.fogo(0, 1.38, 0, 0.8, { cor: 0xa050ff, luz: 0, brasas: 5 }); k.bloqueia(0, 0, 0.45, 0.45, 1.5);
    });
    k.bloqueia(0, -3, 4.7, 2.5, 8); k.mundo.degrau(k.lote.matriz, 0, -1.2, 4.6, 5.9, 0.42);
  },

  arenas(k) {
    for (let i = 0; i < 3; i++) k.add('laje', loft([an(i * 0.16, 4.4 - i * 0.55), an((i + 1) * 0.16, 4.36 - i * 0.55)], { lados: 24 }), { cor: COR.quente, var: 0.2 });
    k.mundo.degrau(k.lote.matriz, 0, 0, 3.2, 4.5, 0.46);
    // anel de pedra com runas acesas
    const N = 22, R = 2.75, y = 3.5; for (let i = 0; i < N; i++) { const a = (i / N) * TAU, g = i % 2; k.add('pedra', bloco(0.8, g ? 0.72 : 0.92, g ? 0.8 : 0.98, 0.09), { p: [Math.cos(a) * R, y + Math.sin(a) * R, 0], r: [0, 0, a - Math.PI / 2], cor: g ? COR.muroEsc : COR.muro, var: 0.3 }); if (!g) for (const z of [-1, 1]) k.add('brilho', recorte(i % 4 ? [[-0.05, -0.2], [0.05, -0.2], [0.05, 0], [0.16, 0.12], [0.08, 0.2], [-0.05, 0.08]] : [[-0.14, -0.12], [0, -0.2], [0.14, -0.12], [0.05, -0.04], [0.05, 0.2], [-0.05, 0.2], [-0.05, -0.04]], 0.05), { p: [Math.cos(a) * R, y + Math.sin(a) * R, z * 0.49], r: [0, 0, a - Math.PI / 2], cor: new T.Color(0.45, 1.25, 2), var: 0 }); }
    k.add('metal', new T.TorusGeometry(2.3, 0.09, 6, 44), { p: [0, y, 0], cor: COR.ouro }); portal(k, 0, y, 0, 2.28, 0x0a2f9a, 0x58c8ff, 1, 0x4fa8ff); k.particulas.push({ p: k.ponto(0, y, 0.3), n: 26, r: 2.6, tam: 0.07, cor: 0x7fd4ff, tipo: 2 });
    for (const s of [-1, 1]) { // garras de pedra que seguram o anel
      k.add('pedra', tubo([[s * 3.5, 0, 0], [s * 3.9, 1.6, 0], [s * 3.6, 3.4, 0], [s * 3.15, 4.9, 0]], [0.85, 0.72, 0.5, 0.05], 7, 0.9), { cor: COR.muro, ao: [0, 3, 0.4] }); k.add('pedra', bloco(1.7, 0.6, 1.7, 0.12), { p: [s * 3.55, 0.35, 0], cor: COR.muroEsc });
      k.add('brilho', new T.OctahedronGeometry(0.32), { p: [s * 4.35, 3.0, 0], s: [1, 1.9, 1], cor: new T.Color(0.4, 1.0, 1.8), var: 0 }); k.halos.push({ p: k.ponto(s * 4.35, 3.0, 0.2), t: 2.4, cor: new T.Color(0x3f9cff).multiplyScalar(0.4) });
      k.em(Lote.pos(s * 4.6, 0, 3, s * -0.4), () => { k.add('muro', bloco(0.85, 2.0, 0.85, 0.09), { p: [0, 1, 0], cor: COR.muro, ao: [0, 1.8, 0.4] }); k.add('pedra', bloco(1.05, 0.2, 1.05, 0.05), { p: [0, 2.05, 0], cor: COR.quente }); k.add('metal', loft([an(2.12, 0.16), an(2.3, 0.36), an(2.4, 0.32)], { lados: 8 }), { cor: COR.ferro }); k.fogo(0, 2.38, 0, 0.75, { cor: 0x3a8cff, luz: 0, brasas: 4 }); k.bloqueia(0, 0, 0.45, 0.45, 2.4); });
    }
    k.bloqueia(0, 0, 4.2, 0.7, 7); k.bloqueiaC(-3.5, 0, 1); k.bloqueiaC(3.5, 0, 1);
    for (let i = 0; i < 6; i++) { const a = 0.35 + (i / 5) * (Math.PI - 0.7), g = pedra(0.2 + k.alea() * 0.22, k.alea), n = g; n.computeVertexNormals(); const m = k.pedraFlutuante(n); m.position.copy(k.ponto(Math.cos(a) * 4.1, y + Math.sin(a) * 3.9, -0.3)); k.moveis.push({ o: m, tipo: 'flutua', f: i * 1.3, y: m.position.y }); }
  },

  ferreiro(k) {
    k.add('laje', box(9, 0.12, 6.6), { p: [0, 0.03, -0.4], cor: 0xb9a49c });
    k.add('muro', box(8.6, 3.9, 0.7), { p: [0, 1.95, -3.3], cor: COR.muro, ao: [0, 3, 0.45] }); k.add('muro', box(0.7, 3.4, 3.4), { p: [-4, 1.7, -1.7], cor: COR.muro, ao: [0, 3, 0.45] });
    for (const x of [-4, -0.2, 4]) { k.add('madeira', bloco(0.36, 3.7, 0.36, 0.05), { p: [x, 1.85, 2.2], cor: COR.madeiraEsc }); k.add('pedra', bloco(0.62, 0.4, 0.62, 0.06), { p: [x, 0.2, 2.2], cor: COR.muroEsc }); for (const s of [-1, 1]) if (Math.abs(x + s) < 4.6) k.add('madeira', bloco(0.16, 1.2, 0.16, 0.03), { p: [x + s * 0.42, 3.2, 2.2], r: [0, 0, s * -0.8], cor: COR.madeiraEsc }); k.bloqueiaC(x, 2.2, 0.3, 4, false); }
    k.add('madeira', bloco(9, 0.34, 0.36, 0.05), { p: [0, 3.8, 2.2], cor: COR.madeira }); for (let i = 0; i < 7; i++) k.add('madeira', bloco(0.2, 0.24, 7, 0.04), { p: [-4.2 + i * 1.4, 4.3, -0.5], r: [0.18, 0, 0], cor: COR.madeiraEsc });
    k.add('telha', box(9.8, 0.24, 7.4), { p: [0, 4.55, -0.5], r: [0.18, 0, 0], cor: COR.telhaV }); k.add('madeira', bloco(9.9, 0.3, 0.16, 0.03), { p: [0, 3.86, 3.14], cor: COR.madeira });
    // forja com coifa e chaminé
    k.add('muro', box(2.9, 1.05, 1.9), { p: [2.2, 0.52, -2.1], cor: 0xb8a4b4, ao: [0, 1, 0.4] }); k.add('pedra', bloco(3.1, 0.18, 2.1, 0.05), { p: [2.2, 1.1, -2.1], cor: COR.muroEsc }); k.add('brilho', loft([an(1.15, 1, 0.62), an(1.34, 0.6, 0.35)], { lados: 9 }), { p: [2.2, 0, -2.0], cor: new T.Color(1.6, 0.42, 0.08), var: 0 });
    for (let i = 0; i < 12; i++) { const g = pedra(0.13, k.alea); k.add('pedra', g, { p: [2.2 + (k.alea() - 0.5) * 1.9, 1.24, -2.0 + (k.alea() - 0.5) * 1.1], cor: 0x2c2024 }); }
    k.add('muro', recorte([[-1.45, 0], [1.45, 0], [0.62, 1.7], [-0.62, 1.7]], 1.7), { p: [2.2, 2.35, -2.35], cor: 0xa895ac }); k.add('muro', box(1.25, 4.4, 1.2), { p: [2.2, 6, -2.5], cor: COR.muro }); k.add('pedra', bloco(1.6, 0.3, 1.5, 0.06), { p: [2.2, 8.1, -2.5], cor: COR.muroEsc });
    k.fogo(2.2, 1.24, -1.9, 1.15, { luz: 34, brasas: 20, halo: 5 }); k.particulas.push({ p: k.ponto(2.2, 8.3, -2.5), n: 16, r: 0.3, tam: 1.5, cor: 0x9d95b4, tipo: 1 });
    // bigorna no cepo
    k.add('madeira', loft([an(0, 0.42), an(0.62, 0.38)], { lados: 10 }), { p: [-0.75, 0.05, 0.55], cor: COR.madeira, uv: { cil: 0.4 } }); k.add('metal', loft([an(0.66, 0.2, 0.3), an(0.74, 0.12, 0.2), an(0.84, 0.13, 0.24), an(0.88, 0.17, 0.44), an(1.02, 0.17, 0.46)], { lados: 8 }), { p: [-0.75, 0, 0.55], r: [0, Math.PI / 2, 0], cor: 0x5f667c }); k.add('metal', loft([an(0, 0.14, 0.07), an(0.45, 0.02, 0.02)], { lados: 8 }), { p: [-0.35, 0.96, 0.55], r: [0, 0, -Math.PI / 2], cor: 0x5f667c }); k.add('brilho', bloco(0.6, 0.04, 0.09, 0.01), { p: [-0.85, 1.05, 0.55], cor: new T.Color(1.7, 0.55, 0.12), var: 0 });
    k.bloqueiaC(-0.75, 0.55, 0.5, 1.1); k.faisca = k.ponto(-0.8, 1.1, 0.55); k.npcFerreiro = { p: k.ponto(-1.15, 0.09, -0.12), olha: k.ponto(-0.55, 0, 2) };
    // cavalete de espadas, escudos na parede e tina de têmpera
    k.em(Lote.pos(-3.0, 0.1, -2.6), () => { for (const y of [0.55, 1.35]) k.add('madeira', bloco(1.9, 0.1, 0.14, 0.03), { p: [0, y, 0.1], cor: COR.madeira }); for (const s of [-1, 1]) k.add('madeira', bloco(0.12, 1.6, 0.4, 0.03), { p: [s * 0.95, 0.8, 0], cor: COR.madeiraEsc }); for (let i = 0; i < 5; i++) k.em(Lote.pos(-0.7 + i * 0.35, 0.12, 0.24, 0, -0.12), () => { k.add('metal', loft([an(0.02, 0.005), an(0.18, 0.05, 0.012), an(1.05, 0.055, 0.014)], { lados: 4 }), { cor: 0xc9d3e6 }); k.add('metal', bloco(0.26, 0.05, 0.06, 0.015), { p: [0, 1.08, 0], cor: COR.ouro }); k.add('pano', loft([an(1.1, 0.02), an(1.32, 0.022)], { lados: 6 }), { cor: 0x5a2a20 }); }); });
    for (const [x, c] of [[-2.9, 0x9c1822], [-1.2, 0x2c4f9c]]) k.em(Lote.pos(x, 2.75, -2.9), () => { k.add('metal', loft([an(0, 0.5), an(0.06, 0.52), an(0.12, 0.44)], { lados: 16 }), { r: [Math.PI / 2, 0, 0], cor: 0x9aa4ba }); k.add('madeira', loft([an(0.1, 0.42), an(0.17, 0.2)], { lados: 16 }), { r: [Math.PI / 2, 0, 0], cor: c }); k.add('metal', new T.IcosahedronGeometry(0.12, 1), { p: [0, 0, 0.17], cor: COR.ouro }); });
    k.barril(3.6, 0.6, 1); k.add('brilho', loft([an(0.9, 0.33), an(0.92, 0.33)], { lados: 12 }), { p: [3.6, 0, 0.6], cor: 0x274a6a, var: 0 }); k.caixote(-4.7, 2.9, 0.8, 0.3); k.add('metal', tubo([[-4.9, 0.9, 2.9], [-4.4, 1.0, 2.95]], [0.05, 0.05], 5), { cor: 0xb0b8c8 });
    // placa com martelo
    k.add('metal', tubo([[-4, 3.3, 2.4], [-4, 3.4, 3.4]], [0.04, 0.04], 5), { cor: COR.ferro }); k.add('madeira', bloco(0.12, 0.85, 0.95, 0.03), { p: [-4, 2.8, 3.1], cor: COR.madeira }); k.add('metal', bloco(0.2, 0.2, 0.44, 0.03), { p: [-4, 2.98, 3.1], cor: 0xc9d3e6 }); k.add('metal', bloco(0.18, 0.5, 0.08, 0.02), { p: [-4, 2.7, 3.1], cor: COR.ouro });
    k.bloqueia(0, -3.1, 4.4, 0.7, 5); k.bloqueia(-4, -1.6, 0.45, 1.9, 5); k.bloqueia(2.2, -2.1, 1.6, 1.1, 5); k.bloqueia(-3, -2.4, 1.1, 0.5, 2);
  },

  mercador(k) {
    k.add('pano', box(6.4, 0.04, 4.6), { p: [0, 0.05, 0.3], cor: 0x7a2432 }); k.add('pano', box(5.7, 0.045, 3.9), { p: [0, 0.055, 0.3], cor: 0xc79a4a }); k.add('pano', box(5.4, 0.05, 3.6), { p: [0, 0.06, 0.3], cor: 0x8f2c3c });
    // tenda listrada
    const N = 16; for (let i = 0; i < N; i++) { const a = (i / N) * TAU, b = ((i + 1) / N) * TAU, c = i % 2 ? 0xe9d8b8 : 0x1f8f86; k.add('pano', loft([an(5.1, 0.12), an(4.5, 1.0), an(3.7, 2.5), an(3.25, 3.7)], { lados: 1, arco: [a, b], esp: 0.05 }), { p: [0, 0, -1], s: [1, 1, 0.82], cor: c, var: 0.06 }); k.add('pano', recorte([[-0.72, 0], [0.72, 0], [0.72, -0.35], [0, -0.75], [-0.72, -0.35]], 0.04), { p: [Math.sin((a + b) / 2) * 3.66, 3.27, -1 + Math.cos((a + b) / 2) * 3.0], r: [0, (a + b) / 2, 0], cor: c, var: 0.06 }); }
    k.add('metal', loft([an(5.05, 0.1), an(5.3, 0.2), an(5.5, 0.08), an(6, 0.01)], { lados: 8 }), { p: [0, 0, -1], cor: COR.ouro });
    for (const [x, z] of [[-2.9, 0.75], [2.9, 0.75], [-2.7, -2.8], [2.7, -2.8]]) { k.add('madeira', loft([an(0, 0.11), an(3.5, 0.09)], { lados: 8 }), { p: [x, 0, z], cor: COR.madeira, uv: { cil: 0.1 } }); k.bloqueiaC(x, z, 0.2, 3.5, false); }
    // balcão com poções, gemas e tecidos
    k.add('madeira', box(4.2, 0.95, 0.9), { p: [0, 0.5, 0.5], cor: COR.madeira, ao: [0, 0.9, 0.4] }); k.add('madeira', bloco(4.6, 0.12, 1.15, 0.04), { p: [0, 1.02, 0.5], cor: COR.madeiraEsc }); k.add('pano', recorte([[-1.1, 0], [1.1, 0], [1.1, -0.6], [0, -0.85], [-1.1, -0.6]], 0.05), { p: [0, 1.06, 1.09], cor: 0x7b2f8a }); k.bloqueia(0, 0.5, 2.3, 0.6, 1.2);
    [[-1.8, [0.4, 1.5, 0.6]], [-1.45, [1.6, 0.35, 0.4]], [-1.12, [0.4, 0.7, 1.8]], [-0.8, [1.5, 0.5, 1.5]]].forEach(([x, c], i) => { const o = { p: [x, 1.08, 0.45 + (i % 2) * 0.24] }; k.add('brilho', loft([an(0, 0.09), an(0.06, 0.13), an(0.17, 0.11), an(0.23, 0.045)], { lados: 8 }), { ...o, cor: new T.Color(...c).multiplyScalar(0.75), var: 0 }); k.add('metal', loft([an(0.22, 0.045), an(0.32, 0.045), an(0.34, 0.06)], { lados: 8 }), { ...o, cor: 0xbfd0da }); });
    [0x8f1420, 0x2347a8, 0x2a7a4a, 0xd0a040].forEach((c, i) => k.add('pano', loft([an(-0.42, 0.095), an(0.42, 0.095)], { lados: 9 }), { p: [1.25 + (i % 2) * 0.22 - (i > 1 ? 0.0 : 0), 1.17 + (i > 1 ? 0.17 : 0), 0.5 ], r: [Math.PI / 2, 0, 0], cor: c })); k.add('metal', loft([an(0, 0.17), an(0.05, 0.2), an(0.12, 0.23)], { lados: 10 }), { p: [0.35, 1.08, 0.55], cor: COR.ouro }); for (let i = 0; i < 9; i++) k.add('metal', loft([an(0, 0.045), an(0.015, 0.045)], { lados: 8 }), { p: [0.35 + (k.alea() - 0.5) * 0.26, 1.18 + k.alea() * 0.05, 0.55 + (k.alea() - 0.5) * 0.26], r: [k.alea() - 0.5, 0, k.alea() - 0.5], cor: 0xffc850 });
    // carroça carregada
    k.em(Lote.pos(4.6, 0, -1.4, -0.5), () => { k.add('madeira', box(2, 0.14, 3.2), { p: [0, 0.95, 0], cor: COR.madeira }); for (const s of [-1, 1]) { k.add('madeira', box(0.1, 0.6, 3.2), { p: [s * 1, 1.25, 0], cor: COR.madeiraEsc }); for (const z of [-0.95, 0.95]) { k.add('madeira', new T.TorusGeometry(0.62, 0.07, 6, 18), { p: [s * 1.16, 0.66, z], r: [0, Math.PI / 2, 0], cor: COR.madeiraEsc }); for (let i = 0; i < 4; i++) k.add('madeira', box(0.06, 1.2, 0.08), { p: [s * 1.16, 0.66, z], r: [(i * Math.PI) / 4, 0, 0], cor: COR.madeira }); k.add('metal', new T.OctahedronGeometry(0.13), { p: [s * 1.2, 0.66, z], cor: COR.ferro }); } } k.add('madeira', box(2, 0.6, 0.1), { p: [0, 1.25, -1.6], cor: COR.madeiraEsc }); k.caixote(-0.4, -0.9, 0.85, 0.2, 1.02); k.saco(0.5, -0.8, 1.1, 0xc9a97a, 1.02); k.saco(0.35, 0.1, 1, 0xb08a60, 1.02); k.barril(-0.45, 0.35, 0.85, 1.02); k.bloqueia(0, 0, 1.3, 1.7, 2.2); });
    k.barril(-3.7, 1.2); k.barril(-4.2, 0.4, 0.9); k.caixote(-3.9, -0.7, 0.95, 0.2); k.caixote(-3.85, -0.7, 0.7, 0.6, 0.95); k.saco(-3.2, 2, 0.9); k.saco(3.4, 1.8, 0.95, 0xbd9c6c);
    for (const x of [-1.9, 1.9]) { k.add('metal', tubo([[x, 3.5, 0.9], [x, 2.95, 0.9]], [0.015, 0.015], 4), { cor: COR.ferro }); k.add('brilho', loft([an(2.5, 0.09), an(2.62, 0.17), an(2.82, 0.17), an(2.94, 0.08)], { lados: 8 }), { p: [x, 0, 0.9], cor: new T.Color(1.6, 0.85, 0.32), var: 0 }); k.halos.push({ p: k.ponto(x, 2.7, 1), t: 2.6, cor: new T.Color(0xffa040).multiplyScalar(0.36) }); }
    k.luzes.push({ p: k.ponto(0, 2.5, 1.3), cor: 0xffaa58, i: 24, fixa: true }); k.npcMercador = { p: k.ponto(0, 0.08, -0.55), olha: k.ponto(0, 0, 5) }; k.bloqueiaC(0, -0.6, 0.5, 1.8, false);
  },

  titas(k) {
    // arco de rocha vulcânica com presas colossais, crânio e veios de lava
    k.add('pedra', loft([an(-0.2, 7), an(0.1, 6.6), an(0.16, 6.2)], { lados: 14 }), { p: [0, 0, 0.6], cor: 0x5c4a5c, var: 0.1 });
    const al = k.alea; for (const s of [-1, 1]) {
      k.add('pedra', tubo([[s * 4.6, -0.3, -0.4], [s * 4.9, 2.4, -0.5], [s * 4.3, 5.2, -0.4], [s * 2.4, 7.5, -0.3], [0, 8.2, -0.3]], [1.75, 1.45, 1.25, 1.1, 1.05], 8), { cor: 0x6a5468, ao: [0, 5, 0.5] });
      for (let i = 0; i < 9; i++) k.add('pedra', pedra(0.6 + al() * 0.85, al, 0.9), { p: [s * (3.9 + al() * 2.4), 0.2 + al() * 0.5, -1.5 + al() * 3.2], cor: 0x594759, ao: [-0.2, 1.5, 0.4], var: 0.3 });
      k.add('brilho', tubo([[s * 3.62, 0.5, 0.75], [s * 3.5, 1.8, 0.62], [s * 3.75, 2.7, 0.78], [s * 3.35, 4.2, 0.72], [s * 2.6, 5.6, 0.62]], [0.02, 0.085, 0.05, 0.08, 0.01], 5), { cor: new T.Color(1.8, 0.34, 0.08), var: 0 }); k.add('brilho', tubo([[s * 5.1, 0.9, 1.0], [s * 5.35, 2.1, 0.92], [s * 4.95, 3.3, 0.85]], [0.01, 0.07, 0.01], 5), { cor: new T.Color(1.8, 0.34, 0.08), var: 0 });
      k.add('pedra', tubo([[s * 5.6, 0, 1.6], [s * 6.5, 1.9, 1.9], [s * 6.2, 3.8, 2.2], [s * 4.9, 5.3, 2.5]], [0.62, 0.52, 0.32, 0.02], 8), { cor: 0xd8c8b4, ao: [0, 3, 0.45] }); k.add('pedra', tubo([[s * 4.4, 0, 3], [s * 5.2, 1.2, 3.3], [s * 5.0, 2.4, 3.6], [s * 4.2, 3.3, 3.9]], [0.4, 0.34, 0.2, 0.02], 7), { cor: 0xd8c8b4, ao: [0, 2, 0.45] });
      k.bloqueiaC(s * 4.8, -0.2, 1.8, 8); k.bloqueiaC(s * 5.8, 1.8, 0.8, 5, false); k.bloqueiaC(s * 4.6, 3.1, 0.55, 3, false);
      k.fogo(s * 3.2, 0.15, 2.4, 0.7, { luz: 0, cor: 0xff3a14, brasas: 8 }); k.add('pedra', loft([an(0, 0.5), an(0.25, 0.36)], { lados: 8 }), { p: [s * 3.2, 0, 2.4], cor: 0x3c2f3c });
    }
    k.em(Lote.pos(0, 7.9, 0.75, 0, 0.24, 0, 1.5), () => { // crânio de titã
      const O = 0xe0d2bc; k.add('pedra', loft([an(-0.55, 0.42, 0.5), an(-0.35, 0.62, 0.72), an(0.05, 0.86, 0.86), an(0.5, 0.92, 0.9), an(0.95, 0.7, 0.72), an(1.15, 0.2, 0.2)], { lados: 12 }), { cor: O }); k.add('pedra', loft([an(-0.98, 0.3, 0.5), an(-0.78, 0.45, 0.62), an(-0.55, 0.4, 0.5)], { lados: 10 }), { cor: O });
      for (const s of [-1, 1]) { k.add('brilho', new T.IcosahedronGeometry(0.2, 1), { p: [s * 0.36, 0.2, 0.74], s: [1.1, 0.85, 0.5], cor: new T.Color(2, 0.5, 0.1), var: 0 }); k.add('pedra', bloco(0.62, 0.17, 0.35, 0.05), { p: [s * 0.4, 0.46, 0.76], r: [0, s * 0.3, s * 0.35], cor: O }); k.add('pedra', tubo([[s * 0.75, 0.55, 0], [s * 1.6, 0.8, 0.1], [s * 2.2, 1.5, 0.3], [s * 2.1, 2.4, 0.7]], [0.3, 0.26, 0.17, 0.01], 8), { cor: 0x4c3a40 }); k.halos.push({ p: k.ponto(s * 0.36, 0.2, 1.0), t: 2.2, cor: new T.Color(0xff4a10).multiplyScalar(0.4) }); }
      for (let i = 0; i < 6; i++) k.add('pedra', loft([an(0, 0.06), an(-0.24, 0.01)], { lados: 5 }), { p: [-0.35 + i * 0.14, -0.5, 0.56 - Math.abs(i - 2.5) * 0.035], cor: O }); k.add('pedra', recorte([[-0.1, -0.12], [0.1, -0.12], [0, 0.14]], 0.1), { p: [0, -0.1, 0.84], cor: 0x1a1016 });
    });
    portal(k, 0, 3.5, -0.2, 3.35, 0x5a0808, 0xff5a1e, 1.08, 0xff4a1a); k.particulas.push({ p: k.ponto(0, 0.3, 1), n: 34, r: 7, tam: 0.07, cor: 0xff6a24, tipo: 0 });
    k.bloqueia(0, -0.6, 4.6, 0.6, 8); for (let i = 0; i < 5; i++) k.add('brilho', tubo([[(i - 2) * 1.1, 0.13, 1.2], [(i - 2) * 1.5 + 0.3, 0.13, 2.6], [(i - 2) * 1.7, 0.12, 4.2 + (i % 2)]], [0.02, 0.07, 0.01], 4, 1), { s: [1, 1, 1], cor: new T.Color(1.7, 0.3, 0.06), var: 0 });
  },

  quadro(k) {
    for (const s of [-1, 1]) { k.add('madeira', bloco(0.28, 3.4, 0.28, 0.04), { p: [s * 1.75, 1.7, 0], cor: COR.madeiraEsc }); k.add('pedra', bloco(0.6, 0.36, 0.6, 0.07), { p: [s * 1.75, 0.16, 0], cor: COR.muroEsc }); }
    k.add('madeira', box(3.3, 1.9, 0.14), { p: [0, 1.95, 0], cor: COR.madeira }); for (const y of [0.98, 2.92]) k.add('madeira', bloco(3.7, 0.18, 0.24, 0.04), { p: [0, y, 0], cor: COR.madeiraEsc });
    for (const s of [-1, 1]) k.add('telha', box(4.5, 0.12, 0.95), { p: [0, 3.5, s * 0.36], r: [s * 0.62, 0, 0], cor: COR.telhaV }); k.add('madeira', bloco(4.6, 0.14, 0.14, 0.03), { p: [0, 3.78, 0], cor: COR.madeiraEsc });
    [[-1.15, 2.2, 0.8, 1, -0.06], [-0.25, 2.3, 0.72, 0.86, 0.05], [0.55, 2.12, 0.78, 1.05, -0.03], [1.28, 2.32, 0.58, 0.72, 0.09], [-0.7, 1.4, 0.6, 0.6, 0.08], [1.2, 1.48, 0.7, 0.72, -0.07]].forEach(([x, y, l, a, r]) => { k.add('papel', new T.PlaneGeometry(l, a), { p: [x, y, 0.09], r: [0, 0, r], manterUV: true, cor: 0xffffff, var: 0.2 }); k.add('metal', new T.OctahedronGeometry(0.04), { p: [x, y + a * 0.42, 0.11], cor: 0xc22a34 }); });
    k.tocha(-2.05, 2.1, 0.05, { luz: 12, brasas: 4 }); k.bloqueia(0, 0, 2, 0.35, 3.8, 0, true); k.poste(3.6, 0.6); k.banco(-3.9, 0.8, 0.4);
    k.npcCronista = { p: k.ponto(2.35, 0, 1.5), olha: k.ponto(0.4, 0, 6) }; k.bloqueiaC(2.35, 1.5, 0.45, 1.8, false);
  },
};
