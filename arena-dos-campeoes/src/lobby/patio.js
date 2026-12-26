// Pátio de treino: parte fixa do cenário (piso marcado, cordas, armeiro e quadro de golpes).
import * as T from 'three';
import { Lote, loft, tubo, bloco } from '../grafico/geometria.js';
import { TAU, limitar, fbm } from '../nucleo/util.js';
import { an, box, COR } from './construtor.js';

const C = new T.Vector3(-11.6, 0, 5.4);
export const PATIO = { id: 'treino', nome: 'Pátio de Treino', sub: 'Teste seus golpes', acao: 'Ver os golpes', p: C, raio: 7.5, rumo: Math.atan2(-C.x, -C.z), alt: 4.1 };

export function construirPatio(k) {
  k.em(Lote.pos(C.x, 0, C.z, PATIO.rumo), () => {
    // areia batida com anel pintado
    const g = new T.RingGeometry(0.01, 5, 44, 12).rotateX(-Math.PI / 2), tinta = new T.Color(0xb23a34);
    k.add('chao', g, { p: [0, 0.018, 0], cor: 0xf0cfa4, var: 0, pintar: (v, c) => { const l = Math.hypot(v.x - C.x, v.z - C.z), q = fbm(v.x * 0.9, v.z * 0.9, 3); c.multiplyScalar(1.7 + q * 0.9); if (l > 3.9 && l < 4.4 && q > 0.36) c.lerp(tinta, 0.8); if (l > 4.6) c.multiplyScalar(0.7); } });
    // mourões e cordas no lado de fora
    const ps = []; for (let i = 0; i < 6; i++) { const a = Math.PI + (i - 2.5) * 0.42; ps.push([Math.sin(a) * 4.9, Math.cos(a) * 4.9]); }
    ps.forEach(([x, z]) => { k.add('madeira', loft([an(0, 0.11), an(1.15, 0.09)], { lados: 7 }), { p: [x, 0, z], cor: COR.madeiraEsc, uv: { cil: 0.1 } }); k.add('metal', loft([an(1.13, 0.1), an(1.2, 0.11), an(1.26, 0.03)], { lados: 7 }), { p: [x, 0, z], cor: COR.ouro }); k.bloqueiaC(x, z, 0.16, 1.2); });
    for (let i = 0; i < 5; i++) for (const y of [0.95, 0.55]) { const [a, b] = ps[i], [c, d] = ps[i + 1]; k.add('pano', tubo([[a, y, b], [(a * 2 + c) / 3, y - 0.13, (b * 2 + d) / 3], [(a + c * 2) / 3, y - 0.13, (b + d * 2) / 3], [c, y, d]], [0.022, 0.022, 0.022, 0.022], 5), { cor: 0xc9a97a }); }
    // armeiro
    k.em(Lote.pos(-4.6, 0, -1.9, 1.15), () => {
      for (const s of [-1, 1]) { k.add('madeira', bloco(0.12, 1.25, 0.12, 0.02), { p: [s * 0.95, 0.62, 0], cor: COR.madeiraEsc }); k.add('madeira', bloco(0.12, 0.1, 0.7, 0.02), { p: [s * 0.95, 0.05, 0], cor: COR.madeira }); }
      for (const y of [0.42, 1.12]) k.add('madeira', bloco(2.1, 0.09, 0.12, 0.02), { p: [0, y, 0.02], cor: COR.madeira });
      for (let i = 0; i < 4; i++) { const x = -0.66 + i * 0.44, l = i % 2 ? 1.0 : 1.25; k.add('metal', loft([an(0, 0.004), an(0.12, 0.034, 0.009), an(l * 0.74, 0.036, 0.01)], { lados: 4 }), { p: [x, 0.1, 0.13], r: [-0.08, 0, 0], cor: 0xc6cfdf }); k.add('metal', bloco(0.24, 0.045, 0.05, 0.012), { p: [x, 0.1 + l * 0.74, 0.07], cor: COR.ouro }); k.add('pano', loft([an(0, 0.018), an(0.2, 0.017)], { lados: 7 }), { p: [x, 0.12 + l * 0.74, 0.065], cor: 0x5a2a20 }); }
      k.bloqueia(0, 0, 1.05, 0.3, 1.3);
    });
    // quadro de golpes, com silhuetas de papel
    k.em(Lote.pos(4.7, 0, -1.7, -1.1), () => {
      for (const s of [-1, 1]) k.add('madeira', bloco(0.13, 2.2, 0.13, 0.02), { p: [s * 0.8, 1.1, 0], cor: COR.madeiraEsc }); k.add('madeira', box(1.6, 1.1, 0.08), { p: [0, 1.45, 0], cor: COR.madeira }); k.add('madeira', bloco(1.9, 0.12, 0.2, 0.03), { p: [0, 2.05, 0], cor: COR.madeiraEsc });
      [[-0.42, 1.48, 0.55, 0.78, 0.04], [0.32, 1.45, 0.62, 0.82, -0.05]].forEach(([x, y, l, a, r]) => k.add('papel', new T.PlaneGeometry(l, a), { p: [x, y, 0.05], r: [0, 0, r], manterUV: true, cor: 0xffffff })); k.bloqueia(0, 0, 0.95, 0.2, 2.2); PATIO.ponto = k.ponto(0, 0, 1.2); PATIO.centro = k.ponto(0, 1.5, 0);
    });
    k.tocha(-2.05, 2.05, -4.75, { luz: 16, brasas: 4 }); k.add('madeira', loft([an(0, 0.1), an(2.3, 0.08)], { lados: 7 }), { p: [-2.05, 0, -4.87], cor: COR.madeiraEsc });
    PATIO.placa = k.ponto(0, PATIO.alt, -3.4); PATIO.bonecos = [[-2.9, -0.4, 0.5], [-1.2, -2.5, 0.2], [1.1, -2.7, -0.2]].map(([x, z, r]) => ({ p: k.ponto(x, 0, z), r: PATIO.rumo + r })); PATIO.automato = { p: k.ponto(2.6, 0, 0.5), r: PATIO.rumo - 0.4 };
  });
}
