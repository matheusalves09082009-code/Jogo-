// Vegetação instanciada (uma malha por espécie), rochas, adereços soltos e pátio de treino.
import * as T from 'three';
import { Lote, loft, tubo, bloco, pedra } from '../grafico/geometria.js';
import { relogio } from '../grafico/materiais.js';
import { fbm, TAU, limitar } from '../nucleo/util.js';
import { an, box, COR } from './construtor.js';
import { LOCAIS } from './locais.js';

/** Balanço suave das folhas, mais forte no alto. */
function balanco(m, forca) {
  m.onBeforeCompile = (s) => { s.uniforms.uT = relogio; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT;').replace('#include <begin_vertex>', `#include <begin_vertex>
    #ifdef USE_INSTANCING
      float fz=instanceMatrix[3].x*0.7+instanceMatrix[3].z*0.9; transformed.xz += vec2(sin(uT*1.4+fz+position.y),cos(uT*1.1+fz))*${forca.toFixed(3)}*position.y*position.y;
    #endif`); };
  m.customProgramCacheKey = () => 'balanco' + forca; return m;
}
function malhaUnica(fn, alea, mats) { const l = new Lote(alea); fn(l); const g = l.construir(mats, { setorizar: false }); return g.children.map((c) => [c.geometry, c.material]); }
function instanciar(cena, partes, lista, sombra = true) {
  const o = new T.Object3D();
  return partes.map(([g, m]) => { const x = new T.InstancedMesh(g, m, lista.length); lista.forEach((i, n) => { o.position.set(i.x, i.y || 0, i.z); o.rotation.set(0, i.r, 0); o.scale.setScalar(i.e); o.updateMatrix(); x.setMatrixAt(n, o.matrix); }); x.castShadow = sombra; x.receiveShadow = true; x.computeBoundingSphere(); x.matrixAutoUpdate = false; cena.add(x); return x; });
}

export function natureza(k, cena, mats) {
  const al = k.alea, M = { ...mats, copa: balanco(new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }), 0.0012), capim: balanco(new T.MeshStandardMaterial({ vertexColors: true, roughness: 1, side: T.DoubleSide }), 0.22) };
  const copa = (l, x, y, z, r, c1, c2) => l.add('copa', pedra(r, al, 0.82, 1), { p: [x, y, z], cor: 0xffffff, var: 0.14, pintar: (v, c, n) => c.lerpColors(new T.Color(c1), new T.Color(c2), limitar(n.y * 0.5 + 0.42 + (v.y - y) / r * 0.2)) });
  const arvores = [
    (l) => { l.add('pedra', tubo([[0, -0.2, 0], [0.12, 1.3, 0.05], [-0.1, 2.6, 0], [0.1, 3.7, 0.1]], [0.42, 0.27, 0.22, 0.12], 7), { cor: 0x6b4a42, ao: [0, 1.5, 0.35] }); l.add('pedra', tubo([[-0.05, 2.2, 0], [0.8, 3.1, 0.3], [1.2, 3.7, 0.4]], [0.14, 0.1, 0.05], 5), { cor: 0x6b4a42 }); for (let i = 0; i < 4; i++) { const a = i * 1.6; l.add('pedra', tubo([[0, 0.45, 0], [Math.sin(a) * 0.45, 0.12, Math.cos(a) * 0.45], [Math.sin(a) * 0.85, -0.12, Math.cos(a) * 0.85]], [0.2, 0.13, 0.03], 5), { cor: 0x5c3f3a }); } [[0, 4.6, 0, 1.55], [1.15, 4.0, 0.5, 1.05], [-1.1, 4.1, -0.3, 1.15], [0.2, 4.0, -1.1, 1.05], [-0.4, 4.1, 1.1, 1.0], [0.35, 5.5, 0.2, 0.95]].forEach((c) => copa(l, ...c, 0x2f5a5c, 0x9ac06a)); },
    (l) => { l.add('pedra', tubo([[0, -0.2, 0], [-0.2, 1.2, 0], [0.15, 2.4, 0.1], [0, 3.2, 0]], [0.36, 0.25, 0.2, 0.12], 7), { cor: 0x5f4440, ao: [0, 1.5, 0.35] }); [[0, 3.6, 0, 1.3], [0.95, 3.3, -0.3, 0.9], [-0.9, 3.4, 0.4, 0.95], [0.1, 3.3, 1, 0.85], [-0.2, 4.5, -0.1, 0.9]].forEach((c) => copa(l, ...c, 0x7a3a5c, 0xe88a9a)); },
    (l) => { l.add('pedra', loft([an(-0.2, 0.3), an(1.6, 0.17)], { lados: 7 }), { cor: 0x5a4038 }); for (let i = 0; i < 5; i++) { const y = 1.1 + i * 1.05, r = 1.75 - i * 0.32; l.add('copa', loft([an(y, r * 0.55), an(y + 0.1, r, r, { f: (a) => 1 + 0.13 * Math.sin(a * 5 + i) }), an(y + 0.75, r * 0.5), an(y + 1.5, 0.04)], { lados: 11 }), { cor: 0xffffff, pintar: (v, c, n) => c.lerpColors(new T.Color(0x1f4650), new T.Color(0x6fa678), limitar(n.y * 0.7 + 0.3)) }); } },
  ];
  // distribuição: faixa entre a praça e a muralha, longe de caminhos e construções
  const ocupados = [...LOCAIS.map((l) => [l.x, l.z, l.id === 'titas' ? 8.6 : 7.4]), [0, -28, 15.5], [0, 33, 6]];
  const livre = (x, z, r) => ocupados.every(([a, b, q]) => Math.hypot(x - a, z - b) > q + r) && LOCAIS.every((l) => { const n = Math.hypot(l.x, l.z), t = Math.max(0, Math.min(n, (x * l.x + z * l.z) / n)); return Math.hypot(x - (l.x / n) * t, z - (l.z / n) * t) > 2.4 + r; }) && !(Math.abs(x) < 2.6 + r && z > 0);
  const posicoes = (n, r0, r1, esp, tent = 4000) => { const o = []; while (o.length < n && tent--) { const a = al() * TAU, r = r0 + al() * (r1 - r0), x = Math.sin(a) * r, z = Math.cos(a) * r; if (livre(x, z, esp * 0.6) && o.every((p) => Math.hypot(p.x - x, p.z - z) > esp)) o.push({ x, z, r: al() * TAU, e: 0.85 + al() * 0.45 }); } return o; };
  const arv = posicoes(26, 22.8, 34, 3.4); arv.forEach((p) => { ocupados.push([p.x, p.z, 0.8]); k.mundo.circulo(new T.Matrix4(), p.x, p.z, 0.45 * p.e, 3, false); });
  arvores.forEach((fn, i) => instanciar(cena, malhaUnica(fn, al, M), arv.filter((_, n) => n % 5 === i * 2 || (i === 0 && n % 5 === 1) || (i === 2 && n % 5 === 3))));
  // pinheiros na encosta externa
  const fora = []; for (let i = 0; i < 60; i++) { const a = al() * TAU, r = 43 + al() * 7; if (Math.cos(a) < -0.62) continue; fora.push({ x: Math.sin(a) * r, z: Math.cos(a) * r, y: -1.5 - (r - 43) * 0.95, r: al() * 6, e: 1.1 + al() * 0.9 }); } instanciar(cena, malhaUnica(arvores[2], al, M), fora, false);
  instanciar(cena, malhaUnica((l) => { copa(l, 0, 0.35, 0, 0.62, 0x2f5a5c, 0x8ab56a); copa(l, 0.55, 0.25, 0.2, 0.42, 0x2f5a5c, 0x8ab56a); copa(l, -0.45, 0.22, 0.25, 0.4, 0x2f5a5c, 0x9ac06a); for (let i = 0; i < 9; i++) l.add('copa', new T.OctahedronGeometry(0.055), { p: [Math.sin(i * 2.4) * 0.5, 0.55 + (i % 3) * 0.12, Math.cos(i * 2.4) * 0.42], cor: i % 2 ? 0xffd9f0 : 0xff9ab8 }); }, al, M), posicoes(46, 21, 35, 1.8), false);
  instanciar(cena, malhaUnica((l) => { l.add('pedra', pedra(0.55, al, 0.75), { cor: 0xa59cbc, ao: [-0.3, 0.4, 0.4] }); l.add('pedra', pedra(0.3, al, 0.7), { p: [0.6, -0.05, 0.2], cor: 0x9188aa }); }, al, M), posicoes(34, 21.5, 36, 2));
  // tufos de capim e flores
  const tufo = (flor) => (l) => { for (let i = 0; i < 7; i++) { const a = i * 0.9 + al(), h = 0.26 + al() * 0.26, g = new T.BufferGeometry(), x = Math.sin(a) * 0.1, z = Math.cos(a) * 0.1, dx = Math.cos(a) * 0.032, dz = -Math.sin(a) * 0.032, c = 1.9 + al(); g.setAttribute('position', new T.Float32BufferAttribute([x - dx, 0, z - dz, x + dx, 0, z + dz, x * c, h, z * c], 3)); g.setIndex([0, 1, 2]); l.add('capim', g, { cor: 0xffffff, pintar: (v, q) => q.lerpColors(new T.Color(0x44684f), new T.Color(0xb4cf7c), v.y / 0.5) }); } if (flor) for (let i = 0; i < 3; i++) l.add('capim', new T.OctahedronGeometry(0.05), { p: [Math.sin(i * 2) * 0.16, 0.34 + i * 0.05, Math.cos(i * 2) * 0.16], s: [1, 0.6, 1], cor: flor }); };
  const cap = posicoes(1500, 20.6, 36.5, 0.42, 9000), tufos = [];
  [null, null, 0xffe08a, 0xc9a2ff].forEach((f, i) => tufos.push(...instanciar(cena, malhaUnica(tufo(f), al, M), cap.filter((p, n) => (i < 2 ? n % 5 === i || n % 5 === i + 2 : n % 10 === (i === 2 ? 4 : 9))).map((p) => ({ ...p, e: p.e * 1.15 })), false)));
  tufos.forEach((t) => (t.userData.total = t.count));
  aderecos(k); return { tufos };
}

function aderecos(k) {
  // pátio de treino: bonecos e alvo, prontos para receber o combate da Fase 3
  const b = (x, z, r) => k.em(Lote.pos(x, 0, z, r), () => {
    k.add('madeira', loft([an(0, 0.09), an(1.9, 0.075)], { lados: 7 }), { cor: COR.madeiraEsc, uv: { cil: 0.1 } }); k.add('madeira', bloco(1.45, 0.1, 0.1, 0.02), { p: [0, 1.35, 0], cor: COR.madeiraEsc }); for (const a of [0, Math.PI / 2]) k.add('madeira', bloco(1, 0.12, 0.14, 0.03), { p: [0, 0.07, 0], r: [0, a, 0], cor: COR.madeira });
    k.add('pano', loft([an(0.75, 0.16), an(0.9, 0.27), an(1.3, 0.31), an(1.52, 0.2), an(1.56, 0.09)], { lados: 10 }), { cor: 0xcfa560, ao: [0.6, 1.4, 0.3] }); k.add('pano', loft([an(1.6, 0.1), an(1.72, 0.17), an(1.9, 0.17), an(2.02, 0.08)], { lados: 9 }), { cor: 0xd8b070 }); for (const y of [0.95, 1.25]) k.add('pano', loft([an(y, 0.3), an(y + 0.05, 0.31)], { lados: 10, tampas: false }), { cor: 0x7a4a2c }); for (const s of [-1, 1]) k.add('pano', loft([an(-0.16, 0.05), an(0, 0.09), an(0.18, 0.05)], { lados: 7 }), { p: [s * 0.62, 1.35, 0], r: [0, 0, 1.57], cor: 0xcfa560 }); k.add('metal', loft([an(1.84, 0.2), an(1.95, 0.18), an(2.1, 0.05)], { lados: 10 }), { cor: 0x707a90 }); k.bloqueiaC(0, 0, 0.4, 2);
  });
  b(-24.5, 8.6, 1.9); b(-26.8, 6.4, 1.6); b(-22.6, 11, 2.2);
  k.poste(-20.8, 6.2); k.poste(20.8, -6.4); k.poste(-20.6, -6.6); k.poste(3.4, 21.4); k.poste(-3.4, 21.4); k.poste(20.9, 6);
  k.banco(-17.2, 9.6, 2.08); k.banco(17.2, 9.6, -2.08); k.banco(-17.2, -9, 1.09); k.banco(17.2, -9, -1.09);
  // acampamento junto ao portão: fogueira, troncos e barris
  k.em(Lote.pos(13.5, 0, 27.5, 0.4), () => {
    for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU; k.add('pedra', pedra(0.27, k.alea), { p: [Math.sin(a) * 0.95, 0.08, Math.cos(a) * 0.95], cor: COR.muroEsc }); } for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU; k.add('madeira', loft([an(0, 0.1), an(1.1, 0.07)], { lados: 6 }), { p: [Math.sin(a) * 0.55, 0.05, Math.cos(a) * 0.55], r: [-0.85 * Math.cos(a), 0, 0.85 * Math.sin(a)], cor: 0x5a3a2c, uv: { cil: 0.1 } }); } k.fogo(0, 0.2, 0, 1.15, { luz: 30, brasas: 18 }); k.bloqueiaC(0, 0, 1, 0.8);
    for (const [x, z, r] of [[2.3, 0.4, 0.2], [-1.2, 2.2, 1.9], [-1.7, -1.7, -0.8]]) { k.add('madeira', loft([an(-0.95, 0.27), an(0.95, 0.25)], { lados: 9 }), { p: [x, 0.24, z], r: [Math.PI / 2, 0, r], cor: COR.madeiraEsc, uv: { cil: 0.27 } }); k.bloqueiaC(x, z, 0.6, 0.55); }
  });
  k.barril(8.2, 34.2); k.barril(9, 33.8, 0.9); k.caixote(10, 34.2, 1.1, 0.3); k.barril(-8.4, 34.3, 1); k.caixote(-9.6, 34, 1, -0.2); k.caixote(-9.5, 34, 0.75, 0.3, 1); k.saco(-10.6, 33.6); k.barril(-15.2, -26.4, 1); k.barril(15.2, -26.2, 1); k.caixote(16.2, -25.4, 0.9, 0.5);
}
