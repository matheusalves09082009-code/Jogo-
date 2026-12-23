// Quem existe na ilha: esqueletos, roupas, armas, animais e chefes, mais as texturas de folha e capim.
import * as THREE from '../vendor/three.module.min.js';
import { Rig, buildModel, bakePortrait, MAT } from './bake.js';
import { clamp, lerp, rng } from './util.js';
const { pano, couro, metal, pele, pelo, luz, osso } = MAT, sin = Math.sin, cos = Math.cos, PI = Math.PI;

/* ================= Humanoides ================= */
const HB = b => [['root', null, 0, .98, 0], ['spine', 'root', 0, .1, 0], ['chest', 'spine', 0, .2, 0], ['neck', 'chest', 0, .26, 0], ['head', 'neck', 0, .075, 0],
  ['armR', 'chest', -.2 * b, .2, 0], ['foreR', 'armR', 0, -.29, 0], ['handR', 'foreR', 0, -.27, 0], ['armL', 'chest', .2 * b, .2, 0], ['foreL', 'armL', 0, -.29, 0], ['handL', 'foreL', 0, -.27, 0],
  ['legR', 'root', -.1, -.04, 0], ['shinR', 'legR', 0, -.44, 0], ['footR', 'shinR', 0, -.43, 0], ['legL', 'root', .1, -.04, 0], ['shinL', 'legL', 0, -.44, 0], ['footL', 'shinL', 0, -.43, 0],
  ['cape1', 'chest', 0, .2, -.13], ['cape2', 'cape1', 0, -.4, 0], ['cape3', 'cape2', 0, -.4, 0], ['skirt', 'root', 0, .02, 0], ['hair1', 'head', 0, .1, -.09], ['hair2', 'hair1', 0, -.2, 0],
  ['x1', 'chest', .15, .1, -.12], ['x2', 'x1', 0, .55, 0], ['x3', 'chest', -.15, .1, -.12], ['x4', 'x3', 0, .55, 0]];

/* Armas: o cabo corre no eixo z da mão. */
const A = {
  espada: (r, h, o) => { const L = o.l || .92, w = o.w || .036; r.cap(h, 0, -.07, -.1, 0, -.07, .07, .016, .016, o.cabo || 0x3a2418, couro).ell(h, 0, -.07, -.13, .026, .026, .026, o.guarda || 0xb08a3c, metal).box(h, 0, -.07, .09, .035, .2, .03, o.guarda || 0xb08a3c, metal);
    const c = o.curva || 0, P = []; for (let i = 0; i <= 5; i++) { const t = i / 5; P.push([0, -.07 + c * t * t, .1 + t * L, t === 1 ? .003 : w * (o.larga ? 1 + t * .5 : 1 - t * .25), .011]); } r.loft(h, P, o.cor || 0xaeb8c2, o.luz ? luz : metal); if (o.fio) r.loft(h, P.map(([x, y, z, a]) => [x, y, z, a * .3, .014]), o.fio, luz); },
  montante: (r, h, o) => { r.cap(h, 0, -.07, -.32, 0, -.07, .1, .018, .018, 0x33221a, couro).ell(h, 0, -.07, -.35, .034, .034, .034, o.guarda || 0x77706a, metal).box(h, 0, -.07, .12, .045, .36, .04, o.guarda || 0x77706a, metal); r.loft(h, [[0, -.07, .13, .07, .018], [0, -.07, .8, .068, .016], [0, -.07, 1.25, .055, .014], [0, -.07, 1.42, .004, .004]], o.cor || 0x9aa2aa, metal); if (o.fio) r.loft(h, [[0, -.07, .2, .018, .021], [0, -.07, 1.2, .014, .018]], o.fio, luz); },
  machado: (r, h, o) => { r.cap(h, 0, -.07, -.35, 0, -.07, .85, .02, .022, 0x4a3020, couro); for (const s of o.duplo ? [1, -1] : [1]) r.loft(h, [[0, -.07 - s * .02, .72, .06, .024], [0, -.07 - s * .14, .72, .13, .016], [0, -.07 - s * .26, .72, .23, .004]], o.cor || 0x8f979e, metal, [0, 0, 1]); r.box(h, 0, -.07, .72, .06, .08, .14, 0x4d4a4a, metal); if (o.fio) r.ell(h, 0, -.07, .72, .05, .05, .05, o.fio, luz); },
  lanca: (r, h, o) => { r.cap(h, 0, -.07, -.75, 0, -.07, .85, .017, .017, o.cabo || 0x5a4028, couro).cap(h, 0, -.07, .8, 0, -.07, .88, .028, .028, 0x7a2a22, pano); r.loft(h, [[0, -.07, .86, .02, .012], [0, -.07, .98, .06, .013], [0, -.07, 1.22, .003, .003]], o.cor || 0xaab4bc, metal); if (o.gancho) for (const s of [1, -1]) r.loft(h, [[0, -.07, .9, .016, .01], [0, -.07 + s * .1, .94, .016, .01], [0, -.07 + s * .13, .84, .003, .003]], o.cor, metal, [0, 0, 1]); },
  cajado: (r, h, o) => { r.cap(h, 0, -.07, -.8, 0, -.07, .7, .018, .022, o.cabo || 0x4d3a2a, couro);
    if (o.foice) { const P = []; for (let i = 0; i <= 6; i++) { const a = i / 6 * 2; P.push([0, -.07 - sin(a) * .4, .7 + cos(a) * .22 - .05, .05 * (1 - i / 6) + .004, .012]); } r.loft(h, P, 0xb8c4d8, metal, [0, 0, 1]); r.ell(h, 0, -.07, .72, .05, .05, .05, 0x9ad8ff, luz); }
    else if (o.raiz) { for (let i = 0; i < 4; i++) { const a = i * 1.57; r.cap(h, 0, -.07, .68, cos(a) * .09, -.07 + sin(a) * .09, .8, .018, .014, 0x5c452e, couro).cap(h, cos(a) * .09, -.07 + sin(a) * .09, .8, cos(a) * .03, -.07 + sin(a) * .03, .96, .014, .006, 0x5c452e, couro); } r.ell(h, 0, -.07, .82, .055, .055, .06, 0x9dff8a, luz); }
    else { r.cap(h, 0, -.07, .7, 0, -.2, .8, .015, .012, 0x3b3638, metal).cap(h, 0, -.2, .8, 0, -.26, .74, .012, .01, 0x3b3638, metal); r.box(h, 0, -.26, .6, .1, .1, .15, 0xffc56a, luz).box(h, 0, -.26, .69, .13, .13, .03, 0x3b3638, metal).box(h, 0, -.26, .52, .13, .13, .03, 0x3b3638, metal); for (const [i, j] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) r.box(h, i * .055, -.26 + j * .055, .6, .016, .016, .16, 0x3b3638, metal); } },
  arco: (r, h, o) => { const P = []; for (let i = -6; i <= 6; i++) { const t = i / 6; P.push([0, -.07 - (1 - t * t) * .02 + t * t * .24 - (Math.abs(t) > .85 ? .06 : 0), t * (o.l || .68), .024 * (1.3 - Math.abs(t)), .014]); } r.loft(h, P, o.cor || 0x6b4526, o.osso ? osso : couro); if (o.fio) r.ell(h, 0, -.07, .0, .03, .035, .06, o.fio, luz); r.cap(h, 0, .11, -(o.l || .68), 0, .11, o.l || .68, .004, .004, 0xd8d0c0, pano); },
};
export const ARMAS3D = {
  treino: ['espada', { cor: 0x8d8c88, guarda: 0x5a5048, l: .78 }], temperada: ['espada', { l: .98 }], duna: ['espada', { curva: .24, larga: 1, l: .9, cor: 0xc9c0a8, guarda: 0xd09a3a }], presa: ['espada', { cor: 0x9fd4e8, fio: 0xbff2ff, guarda: 0x4a5a78, l: 1 }], aurora: ['espada', { cor: 0xf0dcae, fio: 0xffd27a, guarda: 0xe0b050, l: 1.06, w: .044 }],
  vigia: ['lanca', {}], arpao: ['lanca', { gancho: 1, cor: 0x7fa8a4, cabo: 0x3b4a48 }],
  rachado: ['montante', { cor: 0x85868a }], lenhador: ['machado', {}], executor: ['machado', { duplo: 1, cor: 0x4a4548, fio: 0xff6a2a }], pedraviva: ['montante', { cor: 0x6d7a80, fio: 0x7fe0c0 }],
  lampiao: ['cajado', {}], raiz: ['cajado', { raiz: 1 }], foice: ['cajado', { foice: 1, cabo: 0x2c2a38 }],
  caca: ['arco', {}], chifre: ['arco', { cor: 0xcbb894, osso: 1, l: .74 }], mare: ['arco', { cor: 0x3f5a78, fio: 0x7fe4ff, l: .8 }],
};
export const ESTILO = id => { const t = ARMAS3D[id]?.[0]; return t === 'montante' || t === 'machado' ? 'pesada' : t; };

function hand(r, h, s, col, mat) { // palma, quatro dedos fechados no cabo e polegar
  r.ell(h, s * .012, -.045, 0, .032, .052, .05, col, mat);
  for (let i = 0; i < 4; i++) { const z = -.042 + i * .028; r.cap(h, s * .036, -.06, z, s * .03, -.105, z, .0145, .013, col, mat).cap(h, s * .03, -.105, z, -s * .02, -.108, z, .013, .011, col, mat); }
  r.cap(h, -s * .02, -.03, .04, -s * .032, -.085, .05, .015, .012, col, mat);
}
function human(s) {
  const b = s.br || 1, r = new Rig(HB(b)); r.cab = (s.cab || 1.17) * 1.28; r.reto = true; const sk = s.skin, T = s.torso || 'pano', c1 = s.c1, c2 = s.c2, c3 = s.c3 || 0x3a2a20, f = s.fem, st = 0x8b9299;
  // pernas
  for (const [k, x] of [['R', -1], ['L', 1]]) {
    const placa = T === 'placa'; r.cap('leg' + k, 0, 0, 0, 0, -.42, 0, .088 * (f ? 1.02 : b), .058, s.calca || 0x3b3632, pano).cap('shin' + k, 0, 0, 0, 0, -.38, 0, .06, .042, s.calca || 0x3b3632, pano);
    if (s.bare) r.cap('shin' + k, 0, 0, .005, 0, -.4, 0, .058, .042, sk, pele); else { r.cap('shin' + k, 0, -.12, 0, 0, -.4, 0, .073, .055, s.bota || 0x2e221b, couro).cap('shin' + k, 0, -.1, 0, 0, -.13, 0, .08, .078, c3, couro); }
    r.ell('foot' + k, 0, -.025, .05, .052, .045, .13, s.bare ? sk : s.bota || 0x2e221b, s.bare ? pele : couro).box('foot' + k, 0, -.058, .045, .09, .02, .22, 0x15110f, couro);
    if (placa) r.ell('shin' + k, 0, 0, .035, .066, .075, .05, st, metal).cap('shin' + k, 0, -.1, .02, 0, -.36, .015, .07, .055, st, metal).cap('leg' + k, x * .02, -.08, .015, 0, -.3, .02, .094, .074, st, metal);
    if (s.joelho) r.ell('shin' + k, 0, 0, .03, .06, .07, .05, c3, couro);
  }
  // quadril e tronco
  r.ell('root', 0, 0, 0, f ? .165 : .15 * b, .12, .115, s.calca || 0x3b3632, pano);
  r.cap('spine', 0, -.05, 0, 0, .12, 0, f ? .118 : .135 * b, f ? .12 : .145 * b, c1, T === 'pele' ? pele : pano);
  r.ell('chest', 0, .06, 0, (f ? .165 : .195) * b, .2, f ? .12 : .135, c1, T === 'pele' ? pele : pano).ell('chest', 0, .19, -.01, (f ? .15 : .19) * b, .085, .1, c1, T === 'pele' ? pele : pano); if (f) r.ell('chest', 0, .06, .055, .135, .085, .085, c1, pano);
  if (T === 'couro' || T === 'placa') {
    const cc = T === 'placa' ? st : c2, mm = T === 'placa' ? metal : couro; r.ell('chest', 0, .06, .012, .207 * b * (f ? .87 : 1), .185, .145, cc, mm).cap('spine', 0, -.03, .005, 0, .08, .005, .143 * b * (f ? .86 : 1), .148 * b * (f ? .86 : 1), cc, mm);
    for (let i = 0; i < 3; i++) r.box('spine', 0, -.03 + i * .06, .005, .3 * b * (f ? .86 : 1), .014, .295, c3, couro);
    if (T === 'placa') r.box('chest', 0, .07, .15, .02, .28, .02, 0xb9c0c6, metal);
    for (let i = 0; i < 7; i++) { const a = (i - 3) * .52; r.box('skirt', sin(a) * .165 * b, -.13, cos(a) * .125, .085, .22, .02, i % 2 ? c2 : c3, couro, [.12, a, 0]); }
  }
  if (T === 'tunica') { r.cone('skirt', .02, -.34, .15 * b, .22 * b, c1, pano, 1, .85).cone('skirt', -.31, -.35, .222 * b, .226 * b, c2, pano, 1, .85); r.box('chest', 0, .05, .13, .035, .26, .02, c2, pano); }
  if (T === 'manto') { r.cone('skirt', .06, -.84, .14, .32, c1, pano, 1, .92).cone('skirt', -.8, -.86, .315, .325, c2, pano, 1, .92).box('skirt', 0, -.38, .2, .12, .84, .02, c2, pano, [-.17, 0, 0]); r.box('chest', 0, .04, .125, .1, .34, .03, c2, pano); }
  r.cap('root', -.14 * b, .06, 0, .14 * b, .06, 0, .05, .05, c3, couro).cone('root', .1, .02, .163 * b, .168 * b, c3, couro, 1, .82).box('root', 0, .06, .14, .06, .06, .025, 0xb08a3c, metal);
  if (s.bolsa !== 0) r.box('root', .15 * b, .0, .06, .07, .11, .09, 0x4d3421, couro).box('root', -.13 * b, 0, -.09, .08, .1, .06, 0x5a3f28, couro).cap('root', .1, .0, .12, .1, -.06, .12, .025, .025, 0x5a7a68, metal);
  if (s.faixa) r.cap('chest', -.15 * b, .2, .08, .14 * b, -.14, .115, .022, .022, s.faixa, couro).cap('chest', -.15 * b, .2, -.08, .14 * b, -.14, -.115, .022, .022, s.faixa, couro);
  // braços
  for (const [k, x] of [['R', -1], ['L', 1]]) {
    const w = (f ? .82 : 1) * (s.forte || 1), mg = s.manga == null ? c1 : s.manga, nu = s.manga === 0;
    r.ell('arm' + k, 0, 0, 0, .066 * w, .07 * w, .07 * w, nu ? sk : mg, nu ? pele : pano).cap('arm' + k, 0, 0, 0, 0, -.27, 0, .064 * w, .048 * w, nu ? sk : mg, nu ? pele : pano).cap('fore' + k, 0, 0, 0, 0, -.24, 0, .05 * w, .035 * w, nu ? sk : mg, nu ? pele : pano);
    if (s.largaManga) r.add('fore' + k, new THREE.CylinderGeometry(.05, .12, .24, 10, 1, true).toNonIndexed(), new THREE.Matrix4().makeTranslation(0, -.14, 0), c1, pano);
    if (s.brac) r.cap('fore' + k, 0, -.06, 0, 0, -.22, 0, .056 * w, .046 * w, s.brac, s.bracM || couro).cap('fore' + k, 0, -.1, 0, 0, -.115, 0, .06 * w, .06 * w, c3, couro);
    if (s.ombro && !(s.ombro1 && k === 'L')) { const m = T === 'placa' ? metal : couro, oc = s.ombro; r.ell('arm' + k, x * .015, .025, 0, .098 * b, .085, .105, oc, m).ell('arm' + k, x * .03, -.045, 0, .09 * b, .06, .095, oc, m).ell('arm' + k, x * .035, -.1, 0, .08 * b, .05, .085, oc, m); if (s.espinho) r.cap('arm' + k, x * .05, .08, 0, x * .12, .2, 0, .025, .003, 0xb8b0a0, osso); }
    hand(r, 'hand' + k, x, s.luva || sk, s.luva ? couro : pele);
  }
  // pescoço e cabeça
  r.cap('neck', 0, -.03, 0, 0, .08, .005, f ? .045 : .058, f ? .042 : .054, sk, pele);
  if (s.caveira) {
    const R = r.rosto = [], px = (x, y, h, m = osso) => R.push([x, y, h, m], [-x, y, h, m]), fundo = s.sombra ? 0x08070c : 0xc9bea2;
    for (let y = 0; y < 5; y++) for (let x = 0; x < 3; x++) px(x, y, fundo, s.sombra ? pele : osso); px(1, 3, s.olho || 0x7fe0ff, luz); px(2, 3, s.sombra ? s.olho : 0x0c0a0c, s.sombra ? luz : pele);
    if (!s.sombra) { px(1, 2, 0x0c0a0c, pele); px(2, 2, 0x0c0a0c, pele); px(0, 2, 0x15100e, pele); px(0, 0, 0x15100e, pele); px(2, 0, 0x15100e, pele); }
    r.ell('head', 0, .125, -.01, .088, .1, .105, 0xcfc4a8, osso).box('head', 0, .03, .045, .09, .055, .07, 0xc2b698, osso); for (const x of [-1, 1]) r.ell('head', x * .036, .11, .078, .026, .028, .025, 0x0c0a0c, pele).ell('head', x * .036, .11, .098, .01, .01, .01, s.olho || 0x7fe0ff, luz); r.ell('head', 0, .065, .093, .012, .018, .012, 0x15100e, pele); for (let i = -2; i < 3; i++) r.box('head', i * .015, .028, .082, .009, .022, .01, 0xe4dcc4, osso);
  } else {
    r.ell('head', 0, .12, -.005, .082, .108, .1, sk, pele).ell('head', 0, .055, .02, f ? .056 : .067, .062, .072, sk, pele).ell('head', 0, .025, .055, f ? .026 : .036, .022, .03, sk, pele);
    r.cap('head', 0, .115, .092, 0, .082, .116, .011, .0155, sk, pele); for (const x of [-1, 1]) { r.ell('head', x * .084, .1, -.005, .012, .03, .02, sk, pele); r.ell('head', x * .034, .112, .082, .02, .012, .015, 0xe8e0d4, pele).ell('head', x * .033, .111, .094, .0095, .0105, .006, s.olho || 0x2a1c14, s.olhoLuz ? luz : pele); r.cap('head', x * .016, .134, .097, x * .054, .137 + (f ? .004 : 0), .08, f ? .006 : .009, .006, s.hairC || 0x2a1d16, pelo); }
    if (!s.visor && !s.sombra) { // rosto em pixels: pele, sobrancelha, olho, nariz e boca
      const R = r.rosto = [], esc = (h, k) => '#' + new THREE.Color(h).multiplyScalar(k).getHexString(), px = (x, y, h, m = pele) => { R.push([x, y, h, m]); if (x) R.push([-x, y, h, m]); }, hc = s.hairC || 0x2a1d16;
      for (let y = 0; y < 5; y++) for (let x = 0; x < 3; x++) px(x, y, y && x < 2 ? sk : esc(sk, .86)); px(1, 4, hc, pelo); px(2, 4, hc, pelo); if (s.hair !== 'careca') { px(0, 4, hc, pelo); if (!s.elmo) for (let y = 5; y < 9; y++) for (let x = 0; x < 3; x++) px(x, y, hc, pelo); } px(2, 3, 0xcfc8bc); px(1, 3, s.olho || 0x2a1c14, s.olhoLuz ? luz : pele); px(0, 2, esc(sk, .74));
      if (s.barba) { for (const [x, y] of [[0, 0], [1, 0], [2, 0], [1, 1], [2, 1]]) px(x, y, s.barba, pelo); px(0, 1, 0x6d3a30); } else { px(0, 1, f ? 0x9a4a42 : 0x7a4238); if (!f) px(1, 1, 0x7a4238); }
      if (s.pintura) px(2, 2, s.pintura); if (s.cicatriz) R.push([1, 2, 0xd9988a, pele]);
    }
    r.box('head', 0, .048, .09, .04, .008, .012, f ? 0x9a4a42 : 0x6d3a30, pele); if (s.cicatriz) r.cap('head', .05, .165, .078, .042, .06, .088, .005, .004, 0xd9988a, pele); if (s.pintura) for (const x of [-1, 1]) r.cap('head', x * .03, .088, .094, x * .055, .075, .078, .006, .006, s.pintura, pele);
  }
  const hc = s.hairC, H = s.hair;
  if (H) {
    if (H !== 'careca') { r.ell('head', 0, .155, -.022, .09, .092, .105, hc, pelo).ell('head', 0, .1, -.05, .088, .1, .078, hc, pelo); for (let i = 0; i < 6; i++) { const a = -1.1 + i * .44; r.cap('head', sin(a) * .05, .235, .02, sin(a) * .088, .175 - Math.abs(a) * .03, .062 + cos(a) * .012, .022, .012, hc, pelo); } }
    if (H === 'curto') for (let i = 0; i < 7; i++) r.cap('head', -.06 + i * .02, .225, -.02 + (i % 2) * .03, -.08 + i * .027, .262, .01 - (i % 3) * .03, .024, .008, hc, pelo);
    if (H === 'longo' || H === 'solto') { r.cap('hair1', 0, .02, .0, 0, -.2, -.02, .085, .09, hc, pelo).cap('hair2', 0, 0, -.02, 0, -.2, -.02, .088, .03, hc, pelo); for (const x of [-1, 1]) r.cap('head', x * .08, .16, .035, x * .092, -.05, .045, .024, .016, hc, pelo).cap('head', x * .092, -.05, .045, x * .085, -.17, .06, .016, .006, hc, pelo); }
    if (H === 'tranca') { r.ell('hair1', 0, .06, -.02, .045, .045, .045, hc, pelo); for (let i = 0; i < 4; i++) r.ell(i < 2 ? 'hair1' : 'hair2', 0, (i % 2) * -.1 - .02, -.03, .036 - i * .003, .06, .034, hc, pelo); r.box('hair2', 0, -.16, -.03, .05, .025, .05, 0xb08a3c, metal); for (const x of [-1, 1]) r.cap('head', x * .078, .15, .045, x * .086, .03, .05, .016, .006, hc, pelo); }
    if (H === 'coque') r.ell('head', 0, .23, -.09, .055, .05, .055, hc, pelo);
  }
  if (s.barba) { r.ell('head', 0, .025, .03, .062, .042, .056, s.barba, pelo).cap('head', 0, .01, .055, 0, -.035 - (s.barbaL || 0), .06, .04, .012, s.barba, pelo); }
  if (s.capuz) { const h = s.capuz; r.ell('head', 0, .125, -.045, .112, .135, .118, h, pano).cone('head', .1, -.08, .1, .17, h, pano, 1, .85, -.02, [.75, 4.78]).cap('head', -.085, .05, .055, 0, .24, .06, .024, .026, h, pano).cap('head', .085, .05, .055, 0, .24, .06, .024, .026, h, pano).cap('head', 0, .22, -.08, 0, .19, -.19, .06, .012, h, pano).ell('chest', 0, .24, -.01, .17 * b, .065, .13, h, pano); if (s.sombra) r.ell('head', 0, .11, .03, .078, .1, .07, 0x08070c, pele); }
  if (s.elmo) { const e = s.elmo; (s.visor ? r.ell('head', 0, .14, -.005, .1, .115, .118, e, metal) : r.ell('head', 0, .215, -.005, .104, .062, .12, e, metal).ell('head', 0, .12, -.07, .104, .1, .055, e, metal)).box('head', 0, .19, 0, .018, .16, .25, 0xaab0b6, metal); if (s.visor) r.box('head', 0, .07, .055, .165, .14, .115, e, metal).box('head', 0, .115, .112, .13, .016, .02, s.visorLuz || 0x0a0808, s.visorLuz ? luz : pele).box('head', 0, .07, .115, .014, .13, .012, 0xaab0b6, metal); else r.box('head', 0, .11, .108, .02, .11, .02, e, metal); if (s.pluma) for (let i = 0; i < 6; i++) r.ell('head', 0, .26 - i * .012, .05 - i * .05, .022, .055, .035, s.pluma, pelo); }
  if (s.chifre) for (const x of [-1, 1]) { r.cap('head', x * .07, .19, 0, x * .19, .26, -.02, .034, .026, s.chifre, osso).cap('head', x * .19, .26, -.02, x * .2, .42, .04, .026, .005, s.chifre, osso); }
  if (s.galhada) for (const x of [-1, 1]) { r.cap('head', x * .05, .2, 0, x * .2, .42, -.04, .026, .018, s.galhada, osso).cap('head', x * .2, .42, -.04, x * .24, .68, .02, .018, .006, s.galhada, osso).cap('head', x * .15, .34, -.02, x * .32, .42, .06, .015, .005, s.galhada, osso).cap('head', x * .2, .45, -.03, x * .1, .62, .05, .014, .005, s.galhada, osso); }
  if (s.antena) for (const x of [-1, 1]) r.cap('head', x * .03, .21, .05, x * .09, .32, .09, .006, .005, 0x2c2430, pele).ell('head', x * .09, .325, .092, .016, .016, .016, 0xffd98a, luz);
  if (s.cachecol) r.ell('neck', 0, .01, .005, .095 * b, .055, .09, s.cachecol, pano).cap('chest', .05, .24, -.1, .1, .0, -.17, .035, .03, s.cachecol, pano);
  if (s.pelica) for (let i = 0; i < 11; i++) { const a = i / 11 * 6.28; r.ell('chest', sin(a) * .16 * b, .235 + (i % 2) * .015, cos(a) * .105, .06, .05, .055, s.pelica, pelo, [0, a, 0]); }
  if (s.capa) { const w = .19 * b; r.box('cape1', 0, -.19, -.02, w * 2.1, .42, .025, s.capa, pano).box('cape2', 0, -.19, -.02, w * 2.3, .42, .025, s.capa, pano); for (let i = 0; i < 5; i++) r.box('cape3', (i - 2) * w * .48, -.1 - (i * 7 % 3) * .025, -.02, w * .5, .26 + (i * 7 % 3) * .05, .022, s.capa, pano); r.cap('chest', -.14 * b, .22, .07, -.14 * b, .21, .09, .025, .025, 0xb08a3c, metal); if (s.asas) for (const x of [-1, 1]) for (const [k, y, z] of [['cape1', -.1, .13], ['cape2', -.05, .16]]) r.loft(k, [[x * .03, y + .1, -.05, .02, .006], [x * .2, y + .05, -.07, z, .006], [x * .42, y - .06, -.12, .02, .004]], s.asas, luz); }
  if (s.aljava) { r.cap('chest', .1, -.14, -.17, -.09, .2, -.19, .05, .058, 0x51351f, couro); for (let i = 0; i < 4; i++) r.cap('chest', -.1 + (i - 1.5) * .024, .2, -.19 + (i % 2) * .025, -.155 + (i - 1.5) * .024, .33, -.19 + (i % 2) * .025, .005, .005, 0xc8b890, couro).ell('chest', -.15 + (i - 1.5) * .024, .32, -.19 + (i % 2) * .025, .014, .036, .014, i % 2 ? 0xb8402c : 0xd8d0bc, pano); }
  if (s.avental) r.box('spine', 0, -.06, .15, .26, .42, .02, s.avental, couro).box('root', 0, -.22, .15, .3, .36, .02, s.avental, couro, [-.08, 0, 0]);
  if (s.escudo) { r.ell('foreL', .075, -.14, .02, .03, .27, .22, s.escudo, metal).ell('foreL', .09, -.14, .02, .03, .24, .19, s.escudoC || 0x5a2a26, couro).ell('foreL', .115, -.14, .02, .03, .07, .07, 0xb08a3c, metal); }
  if (s.costelas) for (let i = 0; i < 4; i++) r.cone('chest', .15 - i * .075, .115 - i * .075, .135 - i * .008, .135 - i * .008, 0xcfc4a8, osso, 1, .75, .012);
  if (s.casca) { const R2 = rng(5); for (let i = 0; i < 46; i++) { const k = ['chest', 'spine', 'armR', 'armL', 'foreR', 'foreL', 'legR', 'legL', 'shinR', 'shinL', 'root'][i % 11], a = R2() * 6.28, q = k === 'chest' || k === 'root' ? .17 : k === 'spine' ? .14 : .06, y = k === 'chest' || k === 'spine' || k === 'root' ? R2() * .2 : -R2() * .3; r.cap(k, sin(a) * q, y, cos(a) * q * .8, sin(a) * (q + .035), y + .16, cos(a) * (q + .02), .03, .01, i % 3 ? 0x4c3828 : 0x35271d, couro); } for (let i = 0; i < 26; i++) { const a = R2() * 6.28, q = R2() * .3; r.ell(i % 3 ? 'chest' : 'head', sin(a) * q, .2 + R2() * .22, cos(a) * q * .7 - .06, .1, .055, .1, [0x4b6a34, 0x6d8a3c, 0x35502c][i % 3], pelo); } }
  if (s.pelagem) { const R2 = rng(9); for (let i = 0; i < 90; i++) { const k = ['chest', 'spine', 'root', 'armR', 'armL', 'foreR', 'foreL', 'legR', 'legL', 'shinR', 'shinL', 'head'][i % 12], big = 'chest spine root'.includes(k), a = R2() * 6.28, q = k === 'head' ? .1 : big ? .2 * b : .075, y = k === 'head' ? .06 + R2() * .14 : big ? R2() * .28 - .08 : -R2() * .3; if (k === 'head' && cos(a) > .3) continue; r.cap(k, sin(a) * q, y, cos(a) * q * .75, sin(a) * (q + .07), y - .13, cos(a) * (q + .05), .055, .012, i % 3 ? s.pelagem : s.pelagem2, pelo); } }
  if (s.brasas) { const R2 = rng(3); for (let i = 0; i < 18; i++) { const a = (R2() - .5) * 3, k = i % 3 ? 'chest' : i % 2 ? 'armR' : 'armL', q = k === 'chest' ? .2 : .1; r.box(k, sin(a) * q, R2() * .25 - (k === 'chest' ? .05 : .2), cos(a) * q * .75, .02, .05, .02, s.brasas, luz, [0, a, R2()]); } }
  if (s.tentac) for (const k of [1, 3]) { const x = k === 1 ? 1 : -1; r.cap('x' + k, 0, 0, 0, x * .2, .3, -.1, .07, .055, s.tentac, couro).cap('x' + k, x * .2, .3, -.1, 0, .55, 0, .055, .045, s.tentac, couro).cap('x' + (k + 1), 0, 0, 0, x * .22, .22, .2, .045, .03, s.tentac, couro).cap('x' + (k + 1), x * .22, .22, .2, x * .05, .4, .42, .03, .005, s.tentac, couro); for (let i = 0; i < 3; i++) r.ell('x' + (k + 1), x * .1 * (i + .5), .1 + i * .06, .08 + i * .07, .018, .018, .018, 0x6ff0ff, luz); }
  if (s.arma) { const [t, o] = ARMAS3D[s.arma]; A[t](r, t === 'arco' ? 'handL' : 'handR', o); }
  return r;
}

// Poses. sw = braço para a frente; valores em radianos.
const arm = (P, k, sw, out, ry, el, wr = 0) => { const x = k === 'R' ? -1 : 1; P['arm' + k] = [-sw, ry, x * out]; P['fore' + k] = [-el, 0, 0]; P['hand' + k] = [wr, 0, 0]; };
const leg = (P, k, sw, kn, out = .05) => { P['leg' + k] = [-sw, 0, (k === 'R' ? -1 : 1) * out]; P['shin' + k] = [kn, 0, 0]; P['foot' + k] = [clamp(sw - kn, -.5, .4) * .6, 0, 0]; };
const capa = (P, a, t = 0) => { P.cape1 = [a, 0, sin(t) * .03]; P.cape2 = [a * .7 + sin(t) * .08, 0, 0]; P.cape3 = [a * .5 + sin(t + 1) * .12, 0, 0]; P.hair1 = [a * .5 + sin(t) * .05, 0, 0]; P.hair2 = [a * .5, 0, 0]; P.x1 = [sin(t) * .25 - .2, 0, -.6 + cos(t) * .2]; P.x2 = [cos(t) * .4, 0, 0]; P.x3 = [cos(t) * .25 - .2, 0, .6 - sin(t) * .2]; P.x4 = [sin(t) * .4, 0, 0]; };
const hold = (P, st) => { if (st === 'cajado' || st === 'lanca') { arm(P, 'R', .25, .3, 0, 1.25, .08); } else if (st === 'pesada') { arm(P, 'R', .35, .25, .1, 1.05, 1.25); P.grip = -.24; } else if (st === 'arco') { arm(P, 'L', .3, .2, 0, .8, .5); arm(P, 'R', -.05, .16, 0, .45); } else arm(P, 'R', .1, .22, 0, .5, .75); };
export const HUM = {
  idle: (st, m = {}) => u => { const t = u * 2 * PI, b = sin(t), P = { pos: [0, -.02 + b * .006, 0], spine: [.03 + (m.curva || 0), 0, 0], chest: [b * .025 + (m.curva || 0), .12, 0], head: [-.02 - (m.curva || 0) * 1.6, -.1, 0], skirt: [0, 0, 0] }; leg(P, 'R', -.12, .1, .1); leg(P, 'L', .14, .12, .09); arm(P, 'L', .08 + b * .03, .18, 0, .42); hold(P, st); if (m.garra) { arm(P, 'L', .7, .3, 0, .9 + b * .1); arm(P, 'R', .55, .35, 0, 1 - b * .1); } capa(P, .1 + b * .02, t); return P; },
  run: (st, m = {}) => u => { const t = u * 2 * PI, s = sin(t), c = cos(t), k = m.passo || 1, P = { pos: [0, -.05 + Math.abs(c) * .05, 0], root: [0, s * .12 * k, 0], spine: [.14 * k + (m.curva || 0), -s * .1, 0], chest: [.1 * k + (m.curva || 0), -s * .22 * k, 0], head: [-.14 * k - (m.curva || 0) * 1.6, s * .15, 0], skirt: [.12, 0, 0] };
    leg(P, 'R', .12 + s * .8 * k, .2 + 1.15 * Math.max(0, c) * k); leg(P, 'L', .12 - s * .8 * k, .2 + 1.15 * Math.max(0, -c) * k); arm(P, 'L', s * .75 * k, .16, 0, .95); if (st === 'espada' || !st) arm(P, 'R', -s * .55 * k, .2, 0, .8, .9); else { hold(P, st); P.armR[0] += s * .12; } if (m.garra) { arm(P, 'L', .9 + s * .2, .25, 0, .6); arm(P, 'R', .9 - s * .2, .25, 0, .6); } capa(P, .5 * k, t); return P; },
  hurt: st => () => { const P = { pos: [0, -.06, -.05], spine: [-.2, .2, 0], chest: [-.2, .3, .1], head: [.3, 0, .2] }; leg(P, 'R', -.35, .5); leg(P, 'L', .3, .5); hold(P, st); P.grip = undefined; arm(P, 'L', .6, .7, 0, .9); arm(P, 'R', .3, .8, 0, .7, .6); capa(P, .3); return P; },
  dead: st => () => { const P = { pos: [0, -.8, .1], root: [-1.5, 0, 0], head: [.1, .6, 0] }; leg(P, 'R', .15, .3, .15); leg(P, 'L', .4, .8, .1); hold(P, st); P.grip = undefined; arm(P, 'L', .3, 1, 0, .4); arm(P, 'R', .2, .8, 0, .3, .9); capa(P, 0); return P; },
  roll: st => u => { const P = { pos: [0, -.5 - sin(u * PI) * .06, 0], root: [u * 5.6, 0, 0], spine: [.7, 0, 0], chest: [.6, 0, 0], head: [.6, 0, 0] }; leg(P, 'R', 1.7, 2); leg(P, 'L', 1.9, 2.1); arm(P, 'L', .9, .2, 0, 1.6); arm(P, 'R', .9, .2, 0, 1.4, .6); capa(P, .1); return P; },
  // golpes: 0 = preparo, .5 = impacto, 1 = fim
  atkA: st => u => { const k = clamp(u * 1.6 - .1), e = k * k * (3 - 2 * k), P = { pos: [0, -.1, .1 * e], root: [0, lerp(-.35, .3, e), 0], spine: [.12, lerp(-.3, .3, e), 0], chest: [.1, lerp(-.5, .55, e), 0], head: [0, lerp(.7, -.7, e), 0] }; leg(P, 'L', .55, .45); leg(P, 'R', -.5, .35);
    if (st === 'lanca') { arm(P, 'R', lerp(.2, 1.35, e), .2, lerp(-.3, .1, e), lerp(1.7, .15, e), 1.45); P.grip = .32; }
    else if (st === 'arco') { P.root = [0, -1.1, 0]; P.spine = P.chest = [0, 0, 0]; P.head = [0, 1.05, 0]; arm(P, 'L', 1.5, 0, 1.1, .05); arm(P, 'R', 1.5, 0, lerp(.9, -.3, clamp(u * 2)), u > .55 ? 1.2 : lerp(1.1, 2.2, clamp(u * 2))); }
    else if (st === 'cajado') { P.chest = [lerp(-.2, .25, e), 0, 0]; P.root = P.spine = [0, 0, 0]; P.head = [0, 0, 0]; arm(P, 'R', lerp(1.7, 1.3, e), .2, 0, lerp(1, .25, e), lerp(-.3, .5, e)); arm(P, 'L', lerp(.3, 1.4, e), .2, 0, lerp(1.2, .2, e)); }
    else { arm(P, 'R', st === 'pesada' ? 1.15 : 1.35, .1, lerp(-1.3, 1, e), lerp(.8, .15, e), 1.25); if (st === 'pesada') P.grip = -.24; else arm(P, 'L', .3, .5, 0, .9); } capa(P, .35, e * 3); return P; },
  atkB: st => u => { if (st === 'lanca' || st === 'arco' || st === 'cajado') return HUM.atkA(st)(u); const k = clamp(u * 1.6 - .1), e = k * k * (3 - 2 * k), P = { pos: [0, -.12, .12 * e], root: [0, lerp(.35, -.3, e), 0], spine: [.15, lerp(.3, -.35, e), 0], chest: [.1, lerp(.5, -.5, e), 0], head: [0, lerp(-.7, .7, e), 0] }; leg(P, 'R', .5, .45); leg(P, 'L', -.5, .35); arm(P, 'R', lerp(1, 1.5, e), .1, lerp(1.1, -1.3, e), lerp(1, .15, e), 1.2); if (st === 'pesada') P.grip = -.24; else arm(P, 'L', .2, .6, 0, .7); capa(P, .35, 3 - e * 3); return P; },
  atkC: st => u => { if (st === 'arco' || st === 'cajado') return HUM.cast(st)(u); const k = clamp(u * 1.7 - .15), e = k * k, P = { pos: [0, lerp(.04, -.24, e), .18 * e], spine: [lerp(-.25, .35, e), 0, 0], chest: [lerp(-.25, .3, e), lerp(-.2, .15, e), 0], head: [lerp(.2, -.3, e), 0, 0] }; leg(P, 'L', lerp(.3, 1, e), lerp(.3, 1, e)); leg(P, 'R', lerp(-.1, -.6, e), .4); arm(P, 'R', lerp(2.9, .75, e), .1, .15, lerp(1, .1, e), lerp(.7, 1.15, e)); if (st === 'pesada' || st === 'lanca') P.grip = st === 'lanca' ? .3 : -.24; else arm(P, 'L', lerp(1.2, -.4, e), .4, 0, .5); capa(P, lerp(.2, .8, e)); return P; },
  cast: st => u => { const e = sin(clamp(u * 1.2) * PI / 2), P = { pos: [0, .02, 0], spine: [-.1 * e, 0, 0], chest: [-.18 * e, 0, 0], head: [-.25 * e, 0, 0] }; leg(P, 'R', -.2, .15, .12); leg(P, 'L', .25, .2, .12); arm(P, 'R', lerp(.6, 2.5, e), .25, 0, lerp(1.2, .35, e), lerp(0, -1.1, e)); arm(P, 'L', lerp(.5, 2.1, e), .6, 0, .5); capa(P, .3 + e * .3, u * 6); return P; },
  garraA: () => u => { const k = clamp(u * 1.7 - .15), e = k * k, P = { pos: [0, lerp(.02, -.2, e), .15 * e], spine: [lerp(-.3, .4, e), 0, 0], chest: [lerp(-.3, .35, e), 0, 0], head: [lerp(.3, -.5, e), 0, 0] }; leg(P, 'L', .5, .5, .12); leg(P, 'R', -.4, .4, .12); arm(P, 'R', lerp(2.8, .7, e), .35, 0, lerp(.7, .3, e)); arm(P, 'L', lerp(2.7, .8, e), .35, 0, lerp(.7, .3, e)); capa(P, .4, u * 4); return P; },
};
const heroAnims = (st, m) => ({ idle: [4, HUM.idle(st, m)], run: [8, HUM.run(st, m)], atkA: [5, HUM.atkA(st)], atkB: [5, HUM.atkB(st)], atkC: [5, HUM.atkC(st)], cast: [4, HUM.cast(st)], roll: [4, HUM.roll(st)], hurt: [1, HUM.hurt(st)], dead: [1, HUM.dead(st)] });
const mobAnims = (st, m = {}) => ({ idle: [3, HUM.idle(st, m)], run: [6, HUM.run(st, m)], atk: [5, m.garra ? HUM.garraA() : m.alto ? HUM.atkC(st) : HUM.atkA(st)], hurt: [1, HUM.hurt(st)] });

const PELE = { oliva: 0xb0805a, escura: 0x6a4430, clara: 0xd8ab88, palida: 0xc9b4a6, morta: 0x7d8f80 };
const ROUPA = { tunica: { torso: 'tunica' }, couro: { torso: 'couro', ombro: 0x4a3020, ombro1: 1 }, casco: { torso: 'couro', c2: 0x2d5a5e, ombro: 0x2d6a6c }, placas: { torso: 'placa', ombro: 0x8b9299 } };
export const GENTE = {
  nilo: { skin: PELE.oliva, hair: 'curto', hairC: 0x2b1d17, barba: 0x2f2019, c1: 0x37485a, c2: 0x6b4a30, c3: 0x33241a, calca: 0x38332f, bota: 0x33241b, brac: 0x5a3d27, faixa: 0x4a3020, cicatriz: 1, cachecol: 0x7d2a24, joelho: 1, br: 1.04, olho: 0x3a2a1a },
  luma: { fem: 1, skin: PELE.clara, hair: 'longo', hairC: 0xb9c4c0, torso: 'manto', c1: 0x2f2b45, c2: 0x8a6c3a, c3: 0x5a4030, largaManga: 1, capuz: 0x3a3556, br: .94, olho: 0xc08a2a, olhoLuz: 1, capa: 0x2a2640, asas: 0x1d3a42, bolsa: 0 },
  kaira: { fem: 1, skin: PELE.escura, hair: 'tranca', hairC: 0x1c1413, torso: 'couro', c1: 0x5d6a48, c2: 0x5a3d26, c3: 0x2e2018, calca: 0x3f3a2c, bota: 0x3b2a1d, brac: 0x5a3d26, luva: 0x3a2819, aljava: 1, capa: 0x3e4a30, pintura: 0xc23a2a, joelho: 1, br: .95 },
  dorn: { skin: PELE.clara, hair: 'curto', hairC: 0x7a6e62, barba: 0x8a7c6c, barbaL: .06, torso: 'placa', c1: 0x3a3a40, c2: 0x4a2a26, c3: 0x2e2622, calca: 0x2f2d30, bota: 0x3a3b40, brac: 0x8b9299, bracM: metal, luva: 0x3c3532, ombro: 0x8b9299, capa: 0x5e2622, pelica: 0x6b5a48, br: 1.2, forte: 1.2, cicatriz: 1 },
  zuri: { fem: 1, skin: PELE.escura, hair: 'coque', hairC: 0xc6c0b8, torso: 'manto', c1: 0x4a2f32, c2: 0xa07838, c3: 0x33241a, largaManga: 1, arma: 'lampiao', capa: 0x35292c, bolsa: 0 },
  baku: { skin: PELE.escura, hair: 'careca', hairC: 0x201614, barba: 0x201614, barbaL: .05, torso: 'pele', c1: PELE.escura, c2: 0x4a3426, c3: 0x2e2018, manga: 0, avental: 0x4d3626, luva: 0x3a2a1e, br: 1.24, forte: 1.35, arma: 'lenhador' },
  mirela: { fem: 1, skin: PELE.clara, hair: 'solto', hairC: 0x7c3218, torso: 'tunica', c1: 0x3f4f3a, c2: 0x9a7a40, c3: 0x4a3222, faixa: 0x5a3f28, calca: 0x4a3a30, brac: 0x6b4a30 },
  tina: { fem: 1, skin: PELE.oliva, hair: 'tranca', hairC: 0x3a2418, torso: 'couro', c1: 0x74695a, c2: 0x47576a, c3: 0x2f241c, cachecol: 0x9a4a30, brac: 0x47382a, capa: 0x39424e },
  olavo: { skin: PELE.clara, hair: 'curto', hairC: 0xb6b0a8, barba: 0xb6b0a8, barbaL: .1, torso: 'couro', c1: 0x474b58, c2: 0x5a4a3a, c3: 0x2e261f, elmo: 0x7d848b, ombro: 0x5a4a3a, brac: 0x5a4a3a, arma: 'vigia', capa: 0x3a4050 },
  celene: { fem: 1, skin: PELE.palida, hair: 'longo', hairC: 0xe0dccf, torso: 'manto', c1: 0xaeb4bc, c2: 0x5a7a98, c3: 0x5a5048, capuz: 0xc4c8cc, pelica: 0xd8d6d0, largaManga: 1, bolsa: 0 },
  voss: { skin: PELE.palida, hair: 'solto', hairC: 0x5a5a4a, barba: 0x6a6a58, barbaL: .16, torso: 'tunica', c1: 0x4a4e38, c2: 0x6a5a3a, c3: 0x2e2a1e, capuz: 0x3c4230, arma: 'raiz', bare: 1, faixa: 0x4a3a26 },
};
const MOBS = {
  saqueador: [{ skin: PELE.oliva, torso: 'couro', c1: 0x4a3a30, c2: 0x5e3a28, c3: 0x241a14, capuz: 0x4a2a24, sombra: 0, hairC: 0x241a14, ombro: 0x3a2a20, ombro1: 1, brac: 0x3a2a20, luva: 0x241a14, arma: 'duna', joelho: 1 }, 'espada', {}],
  besteiro: [{ skin: PELE.clara, torso: 'couro', c1: 0x4f4a3a, c2: 0x4a3a28, c3: 0x241a14, capuz: 0x3c402e, hairC: 0x3a2a1a, aljava: 1, brac: 0x3a2a20, arma: 'caca' }, 'arco', {}],
  afogado: [{ skin: PELE.morta, torso: 'tunica', c1: 0x3a4a48, c2: 0x55654c, c3: 0x26302c, calca: 0x2f3a38, bare: 1, hair: 'solto', hairC: 0x2a3a30, olho: 0xa8ffd8, olhoLuz: 1, manga: 0, bolsa: 0, tentac: 0 }, null, { garra: 1, curva: .22, passo: .6 }],
  esqueleto: [{ caveira: 1, skin: 0xcfc4a8, torso: 'couro', c1: 0x3a342c, c2: 0x54483a, c3: 0x2a221a, costelas: 1, manga: 0, elmo: 0x6d6a5e, ombro: 0x6d6250, calca: 0x4a4236, arma: 'treino', escudo: 0x6d6a5e, bare: 1, bolsa: 0, olho: 0xffb050 }, 'espada', {}],
  draugr: [{ caveira: 1, skin: 0x8fa4ac, torso: 'placa', c1: 0x3a4450, c2: 0x3a4a5a, c3: 0x222a32, chifre: 0xa89c84, elmo: 0x5a6670, ombro: 0x5f6c78, pelica: 0x5a5650, capa: 0x2f3a48, arma: 'lenhador', olho: 0x8fe8ff, br: 1.12 }, 'pesada', { alto: 1 }],
  cinzento: [{ skin: 0x2a2424, torso: 'placa', c1: 0x241f20, c2: 0x2e2624, c3: 0x171314, elmo: 0x383436, visor: 1, visorLuz: 0xff7a2a, ombro: 0x3a3638, brasas: 0xff6a20, capa: 0x221c1c, arma: 'executor', br: 1.12, luva: 0x1c1818, bolsa: 0 }, 'pesada', {}],
  espectro: [{ caveira: 1, sombra: 1, skin: 0x5a6484, torso: 'manto', c1: 0x23263c, c2: 0x343a5c, c3: 0x1a1c2c, capuz: 0x262a44, capa: 0x1d2036, largaManga: 1, olho: 0x7fd8ff, arma: 'foice', bolsa: 0 }, 'cajado', { passo: .3 }],
  galhudo: [{ skin: 0x4c3828, torso: 'pele', c1: 0x4c3828, c2: 0x35271d, c3: 0x35271d, manga: 0, casca: 1, bare: 1, galhada: 0x4c3828, bolsa: 0, olho: 0xffb02a, olhoLuz: 1, calca: 0x3f2e22 }, null, { garra: 1, curva: .12, passo: .7 }],
};
const BOSS = {
  floresta: [{ skin: 0x47342a, torso: 'pele', c1: 0x47342a, c2: 0x33251c, c3: 0x33251c, manga: 0, casca: 1, bare: 1, galhada: 0x5a4430, barba: 0x55703a, barbaL: .3, bolsa: 0, olho: 0xffa51e, olhoLuz: 1, br: 1.35, forte: 1.7, calca: 0x3a2a20 }, null, { garra: 1, curva: .16, passo: .55 }, 2.5],
  neve: [{ skin: 0x54657e, torso: 'pele', c1: 0x8d9fb0, c2: 0x54657e, c3: 0x4a3c30, manga: 0x8d9fb0, pelagem: 0xb9c8d4, pelagem2: 0x8395a8, chifre: 0x4a4038, bare: 1, bolsa: 0, olho: 0xffe27a, olhoLuz: 1, br: 1.5, forte: 1.8, calca: 0x8d9fb0, luva: 0x3f4c60, hair: 'curto', hairC: 0xb9c8d4 }, null, { garra: 1, curva: .26, passo: .7 }, 2.4],
  cinzas: [{ skin: 0x2a2424, torso: 'placa', c1: 0x1d191a, c2: 0x3a1a14, c3: 0x171314, elmo: 0x2c292b, visor: 1, visorLuz: 0xff5a1a, chifre: 0x2a2526, ombro: 0x322e30, espinho: 1, brasas: 0xff5a14, capa: 0x4a1812, pelica: 0x2a2220, arma: 'pedraviva', br: 1.25, forte: 1.3, luva: 0x1c1818, bolsa: 0 }, 'pesada', { alto: 1 }, 2],
  mae: [{ caveira: 1, sombra: 1, skin: 0x3a4a5c, torso: 'manto', c1: 0x10151f, c2: 0x23404c, c3: 0x0d1018, capuz: 0x141b28, galhada: 0x9fb0a8, capa: 0x0e131d, largaManga: 1, olho: 0xff4a3a, tentac: 0x22384a, arma: 'foice', bolsa: 0, br: 1.2 }, 'cajado', { passo: .35 }, 2.7],
};

/* ================= Quadrúpedes ================= */
function quad(s) {
  const { L, H, w } = s, N = s.neck || .25, r = new Rig([['root', null, 0, H, 0], ['neck', 'root', 0, w * .45, L / 2], ['head', 'neck', 0, 0, N], ['tail', 'root', 0, w * .35, -L / 2 - w * .4], ['tail2', 'tail', 0, 0, -(s.cauda || .2)],
    ...['FR', 'FL', 'BR', 'BL'].flatMap(k => [['u' + k, 'root', (k[1] === 'R' ? -1 : 1) * w * (s.aberto || .62), -.02, k[0] === 'F' ? L / 2 - w * .1 : -L / 2 + w * .1], ['l' + k, 'u' + k, 0, -H * .48, 0]])]), c = s.c, d = s.d || c, m = s.escama ? couro : pelo, h = s.head || .11, t = s.perna || .035;
  r.ell('root', 0, .02, L * .3, w * 1.02, w * 1.12, L * .36, c, m).ell('root', 0, 0, -L * .28, w * .96, w, L * .36, c, m).cap('root', 0, -.01, L * .3, 0, -.01, -L * .3, w * .95, w * .88, c, m).ell('root', 0, -w * .4, 0, w * .75, w * .62, L * .48, d, m);
  if (s.corcova) r.ell('root', 0, w * 1.1, -.02, w * .7, w * .85, L * .24, c, m); if (s.juba) for (let i = 0; i < 10; i++) r.cap('root', 0, w * .9, L * .55 - i * L * .11, 0, w * 1.35, L * .48 - i * L * .11, .045, .01, s.juba, pelo);
  if (s.casco) r.ell('root', 0, w * .35, 0, w * 1.5, w * 1.2, L * .85, s.casco, couro).ell('root', 0, w * .15, 0, w * 1.65, w * .5, L * .93, d, couro); if (s.placas) for (let i = 0; i < 9; i++) r.cap('root', (i % 2 - .5) * w, w * .8, L * .5 - i * L * .12, (i % 2 - .5) * w * 1.1, w * 1.3, L * .47 - i * L * .12, .035, .008, s.placas, s.brasa ? luz : couro);
  if (s.pintas) { const R2 = rng(4); for (let i = 0; i < 14; i++) { const a = (R2() - .5) * 2.6; r.ell('root', sin(a) * w * 1, cos(a) * w * .9, (R2() - .5) * L, .025, .02, .03, s.pintas, pelo); } }
  r.cap('neck', 0, -.02, -.04, 0, 0, N, w * (s.pesc || .62), h * .75, c, m); if (s.gola) for (let i = 0; i < 8; i++) { const a = i / 8 * 6.28; r.ell('neck', sin(a) * w * .5, cos(a) * w * .5, .03, w * .4, w * .4, .09, s.gola, pelo); }
  const f = s.foc || .15; r.ell('head', 0, 0, .02, h * .82, h * .88, h * 1.05, c, m).cap('head', 0, -h * .2, h * .5, 0, -h * .35, h * .6 + f, h * .55, h * (s.larg || .36), d, m).ell('head', 0, -h * .25, h * .68 + f + h * .2, h * .2, h * .17, h * .14, s.nariz || 0x1a1412, couro);
  if (s.dentes) for (const x of [-1, 1]) for (let i = 0; i < 3; i++) r.cap('head', x * h * .3, -h * .5, h * .6 + f * (.4 + i * .25), x * h * .3, -h * .78, h * .6 + f * (.4 + i * .25), .012, .003, 0xe8e0c8, osso);
  for (const x of [-1, 1]) { r.ell('head', x * h * .6, h * .22, h * .55, h * .16, h * .16, h * .14, s.olho || 0x120c0a, s.olhoLuz ? luz : pele); if (s.orelha) r.loft('head', [[x * h * .5, h * .6, -.01, h * .24, .012], [x * h * (s.orelhaAb || .75), h * .6 + s.orelha * .55, -.02, h * .28, .012], [x * h * (s.orelhaAb || .75), h * .6 + s.orelha, -.03, .004, .004]], c, m, [1, 0, 0], [0, 0, 1]);
    if (s.presa) r.cap('head', x * h * .4, -h * .35, h * .6 + f * .7, x * h * .7, h * .35, h * .7 + f * .8, .018, .004, 0xe8dcc0, osso);
    if (s.chifres) { const k = s.chifres; r.cap('head', x * h * .4, h * .7, -.02, x * h * .8, h * .7 + k * .5, -.1, .022, .018, 0x8a7a62, osso).cap('head', x * h * .8, h * .7 + k * .5, -.1, x * h * .9, h * .5 + k * .55, -.28, .018, .005, 0x8a7a62, osso); }
    if (s.galhos) { const k = s.galhos, g = (a, b, q, e) => r.cap('head', ...a, ...b, q, e, 0x7d6848, osso), A0 = [x * h * .4, h * .7, -.02], A1 = [x * k * .5, h + k * .45, -.12], A2 = [x * k * .65, h + k * 1, .02]; g(A0, A1, .02, .016); g(A1, A2, .016, .005); g(A0, [x * k * .3, h + k * .35, .16], .013, .004); g(A1, [x * k * .8, h + k * .6, .1], .013, .004); g(A1, [x * k * .3, h + k * .9, -.12], .012, .004); } }
  if (s.cauda) r.cap('tail', 0, 0, .04, 0, 0, -s.cauda, s.caudaG || .04, (s.caudaG || .04) * .9, c, m).cap('tail2', 0, 0, 0, 0, 0, -s.cauda * .8, (s.caudaG || .04) * .9, .012, s.caudaC || c, m); else r.ell('tail', 0, 0, 0, .045, .06, .045, s.caudaC || d, m);
  for (const k of ['FR', 'FL', 'BR', 'BL']) { const B = k[0] === 'B'; r.cap('u' + k, 0, .02, 0, 0, -H * .46, 0, w * (B ? .5 : .42), t * 1.25, c, m).cap('l' + k, 0, 0, 0, 0, -H * .44, 0, t * 1.15, t * .85, s.meia || d, m).ell('l' + k, 0, -H * .47, .02, t * 1.4, .032, t * 1.9, s.pata || 0x1c1613, couro); if (s.garras) for (let i = -1; i < 2; i++) r.cap('l' + k, i * t * .7, -H * .47, .05, i * t * .8, -H * .5, .11, .012, .003, 0xd8d0b8, osso); }
  return r;
}
const quadPose = s => { const nk = s.nk == null ? .7 : s.nk, base = () => ({ neck: [-nk, 0, 0], head: [nk * .85 + .1, 0, 0], tail: [s.caudaA == null ? -.7 : s.caudaA, 0, 0] }), L4 = (P, a) => ['FR', 'FL', 'BR', 'BL'].forEach((k, i) => { P['u' + k] = [-a[i][0], 0, (s.aberto > .8 ? (k[1] === 'R' ? -.7 : .7) : 0)]; P['l' + k] = [a[i][1], 0, (s.aberto > .8 ? (k[1] === 'R' ? .7 : -.7) : 0)]; });
  return { idle: [4, u => { const P = base(), g = s.pasta && u >= .5; L4(P, [[0, .05], [.08, .05], [-.05, .1], [.05, .1]]); if (g) { P.neck = [.75, 0, 0]; P.head = [.35 + (u > .7 ? .12 : 0), 0, 0]; } else P.head[1] = u > .2 ? .3 : 0; P.tail[1] = sin(u * 6.28) * .3; P.pos = [0, sin(u * 6.28) * .006, 0]; return P; }],
    run: [6, u => { const P = base(), t = u * 2 * PI, A = s.amp || .75, q = o => [sin(t + o) * A + .05, Math.max(0, cos(t + o)) * 1.1 * A]; L4(P, [q(0), q(.6), q(PI + .2), q(PI + .8)]); P.pos = [0, sin(t) * (s.salto || .05), 0]; P.root = [sin(t + 1) * .1 * A, 0, 0]; P.neck[0] += sin(t) * .12 + .15; P.tail = [-.2 + sin(t) * .2, 0, 0]; if (s.aberto > .8) { P.root = [0, sin(t) * .12, 0]; P.tail = [0, sin(t) * .5, 0]; P.tail2 = [0, sin(t - 1) * .6, 0]; } return P; }],
    atk: [4, u => { const P = base(), e = clamp(u * 1.6 - .2); P.root = [lerp(-.28, .12, e), 0, 0]; P.pos = [0, lerp(-.05, .1, e), lerp(-.1, .2, e)]; P.neck = [lerp(-nk - .3, .1, e), 0, 0]; P.head = [lerp(.5, -.05, e), 0, 0]; L4(P, [[lerp(.2, 1, e), lerp(1, .2, e)], [lerp(0, .8, e), lerp(1, .3, e)], [lerp(.5, -.6, e), .4], [lerp(.4, -.5, e), .4]]); return P; }],
    hurt: [1, () => { const P = base(); P.root = [-.12, .2, .15]; P.neck[1] = .6; L4(P, [[.4, .5], [-.1, .3], [.2, .5], [-.3, .4]]); return P; }] }; };
const QUAD = {
  cervo: { L: .72, H: .78, w: .19, neck: .4, head: .1, foc: .15, c: 0x7a5236, d: 0xa88a68, galhos: .5, orelha: .13, orelhaAb: 1.5, nk: .95, pasta: 1, caudaC: 0xd8ccb4 },
  corca: { L: .6, H: .66, w: .155, neck: .34, head: .09, foc: .12, c: 0x94643e, d: 0xc4a47c, orelha: .13, orelhaAb: 1.5, nk: .95, pasta: 1, pintas: 0xd8c4a0, caudaC: 0xe4dcc8 },
  coelho: { L: .2, H: .16, w: .085, neck: .06, head: .06, foc: .02, c: 0x806a52, d: 0xb4a48c, orelha: .14, perna: .02, pasta: 1, salto: .1, caudaC: 0xe8e0d0, nk: .5 },
  lebre: { L: .22, H: .19, w: .085, neck: .07, head: .062, foc: .02, c: 0xc4ccd2, d: 0xe4e8ea, orelha: .16, perna: .02, pasta: 1, salto: .1, caudaC: 0xf0f0f0, nk: .5 },
  raposa: { L: .42, H: .36, w: .1, neck: .14, head: .08, foc: .11, c: 0xa4501f, d: 0xd8c8b0, orelha: .11, cauda: .24, caudaG: .07, caudaC: 0xe4dcd0, meia: 0x2a1c18, nk: .6, caudaA: -.1 },
  lince: { L: .48, H: .42, w: .115, neck: .12, head: .1, foc: .05, c: 0x9a8064, d: 0xc8b89c, orelha: .12, pintas: 0x4a3828, nk: .4 },
  javali: { L: .62, H: .42, w: .21, neck: .16, head: .13, foc: .2, c: 0x40342c, d: 0x57483c, orelha: .09, presa: 1, juba: 0x241c18, nk: -.05, cauda: .1, caudaG: .015, amp: .6, larg: .5 },
  cabra: { L: .52, H: .52, w: .165, neck: .24, head: .09, foc: .12, c: 0xb8b0a4, d: 0xd4cec4, chifres: .36, orelha: .08, orelhaAb: 1.5, nk: .85, pasta: 1, gola: 0xcac4b8 },
  rena: { L: .74, H: .72, w: .2, neck: .34, head: .11, foc: .16, c: 0x6c5e54, d: 0xb4a898, galhos: .62, orelha: .1, orelhaAb: 1.4, nk: .7, pasta: 1, gola: 0xc8c0b4 },
  camelo: { L: .86, H: 1, w: .24, neck: .55, head: .12, foc: .17, c: 0xa8814e, d: 0xc4a472, corcova: 1, orelha: .07, nk: .8, cauda: .25, caudaG: .02, pasta: 1, perna: .042 },
  urso: { L: .86, H: .58, w: .32, neck: .2, head: .18, foc: .16, c: 0x3d2c22, d: 0x5a4434, orelha: .09, perna: .085, nk: .1, garras: 1, dentes: 1, larg: .5, pesc: .75, amp: .6 },
  lobo: { L: .62, H: .56, w: .165, neck: .22, head: .11, foc: .16, c: 0x4a4744, d: 0x77706a, orelha: .13, cauda: .26, caudaG: .055, nk: .3, gola: 0x5a5550, dentes: 1, olho: 0xffb82a, olhoLuz: 1, garras: 1, caudaA: -.5, perna: .042 },
  loboNeve: { L: .7, H: .62, w: .185, neck: .24, head: .125, foc: .17, c: 0xaeb8c0, d: 0xd8dee2, orelha: .14, cauda: .28, caudaG: .065, nk: .3, gola: 0xccd4da, dentes: 1, olho: 0x7fd8ff, olhoLuz: 1, garras: 1, caudaA: -.5, perna: .046 },
  jacare: { L: .8, H: .2, w: .2, neck: .12, head: .15, foc: .42, c: 0x48533a, d: 0x56603f, escama: 1, placas: 0x353e2b, cauda: .45, caudaG: .11, nk: 0, aberto: .95, dentes: 1, caudaA: 0, larg: .5, amp: .5, salto: .01, olho: 0xffd23f, olhoLuz: 1, perna: .055, garras: 1 },
  lagarto: { L: .26, H: .09, w: .06, neck: .06, head: .05, foc: .06, c: 0xa87c46, d: 0xd4b078, escama: 1, cauda: .2, caudaG: .035, nk: .2, aberto: .95, caudaA: 0, salto: .005, perna: .016 },
  salamandra: { L: .8, H: .26, w: .19, neck: .16, head: .14, foc: .16, c: 0x231c1c, d: 0x4a2018, escama: 1, placas: 0xff6a1e, brasa: 1, cauda: .4, caudaG: .1, nk: .15, aberto: .95, caudaA: 0, dentes: 1, amp: .5, salto: .01, olho: 0xffb03a, olhoLuz: 1, perna: .055, garras: 1 },
  tartaruga: { L: .34, H: .14, w: .13, neck: .14, head: .065, foc: .03, c: 0x5e6b45, d: 0x8a8a5c, escama: 1, casco: 0x4a4a30, nk: .25, aberto: .95, amp: .35, salto: 0, perna: .04, pata: 0x5e6b45 },
};

/* ================= Aves e artrópodes ================= */
function bird(s) {
  const k = s.k || 1, H = s.H, r = new Rig([['root', null, 0, H, 0], ['neck', 'root', 0, .05 * k, .11 * k], ['head', 'neck', 0, s.neck, 0], ['wL', 'root', .07 * k, .05 * k, .03], ['wL2', 'wL', .26 * k, 0, 0], ['wR', 'root', -.07 * k, .05 * k, .03], ['wR2', 'wR', -.26 * k, 0, 0], ['lL', 'root', .04 * k, -.05 * k, 0], ['lR', 'root', -.04 * k, -.05 * k, 0]]), c = s.c, d = s.d || c, z = s.asa || c;
  r.ell('root', 0, 0, 0, .085 * k, .09 * k, .17 * k, c, pelo).ell('root', 0, -.03 * k, .04 * k, .07 * k, .075 * k, .12 * k, d, pelo).loft('root', [[0, .01, -.12 * k, .05 * k, .02], [0, 0, -.33 * k, .07 * k, .006]], z, pelo, [1, 0, 0], [0, 1, 0]);
  r.cap('neck', 0, 0, 0, 0, s.neck, 0, .042 * k * (s.fino || 1), .03 * k * (s.fino || 1), d, pelo).ell('head', 0, .02, .01, s.cab || .045 * k, s.cab || .045 * k, (s.cab || .045 * k) * 1.1, s.cor2 || d, pelo).cap('head', 0, .015, .045 * k, 0, -.01 + (s.gancho ? -.03 : 0), .05 * k + s.bico, .016 * k, .004, s.bicoC || 0x3a3028, osso);
  for (const x of [-1, 1]) { r.ell('head', x * (s.cab || .045 * k) * .75, .035, .035 * k, .011, .011, .011, s.olho || 0x0c0808, s.olhoLuz ? luz : pele); const W = x > 0 ? 'wL' : 'wR'; r.loft(W, [[0, 0, 0, .1 * k, .02], [x * .28 * k, 0, 0, .1 * k, .012]], z, pelo, [0, 0, 1], [0, 1, 0]).loft(W + '2', [[0, 0, 0, .1 * k, .012], [x * .2 * k, 0, -.03, .075 * k, .008], [x * .34 * k, 0, -.07 * k, .01, .004]], s.ponta || z, pelo, [0, 0, 1], [0, 1, 0]); r.cap(x > 0 ? 'lL' : 'lR', 0, 0, 0, 0, -H + .06 * k, 0, .012 * k, .008 * k, s.pern || 0x5a4a30, osso).ell(x > 0 ? 'lL' : 'lR', 0, -H + .06 * k, .025, .022 * k, .008, .045 * k, s.pern || 0x5a4a30, osso); }
  return r;
}
const birdPose = s => { const W = (P, a, b) => { P.wL = [0, 0, a]; P.wL2 = [0, 0, b]; P.wR = [0, 0, -a]; P.wR2 = [0, 0, -b]; }, fold = P => { P.wL = [0, 1.35, -.25]; P.wR = [0, -1.35, .25]; P.wL2 = [0, .35, 0]; P.wR2 = [0, -.35, 0]; }; return {
  idle: [4, u => { const P = { root: [s.incl == null ? -.2 : s.incl, 0, 0], neck: [s.curvo || 0, 0, 0], head: [-(s.curvo || 0) + .2, u > .4 ? .7 : 0, 0] }; fold(P); if (u >= .75) { P.neck = [1.7, 0, 0]; P.head = [.2, 0, 0]; } return P; }],
  run: [4, u => { const t = u * 6.283, P = { root: [-.1, 0, 0], neck: [sin(t * 2) * .15 + .1, 0, 0], lL: [sin(t) * .6, 0, 0], lR: [-sin(t) * .6, 0, 0] }; fold(P); return P; }],
  fly: [6, u => { const t = u * 6.283, P = { pos: [0, -sin(t) * .05, 0], root: [.05, 0, 0], neck: [s.neck > .2 ? 1.2 : .7, 0, 0], head: [s.neck > .2 ? -1.1 : -.6, 0, 0], lL: [1.4, 0, 0], lR: [1.4, 0, 0] }; W(P, sin(t) * .8, sin(t - .8) * .6); return P; }] }; };
const BIRD = {
  garca: { H: .62, neck: .38, c: 0x8c98a4, d: 0xd4d8d8, asa: 0x5c6874, ponta: 0x2c343c, bico: .17, bicoC: 0xc8963a, fino: .6, pern: 0x6a6038 },
  flamingo: { H: .72, neck: .42, c: 0xc87a74, d: 0xd89a92, asa: 0xb85a58, ponta: 0x241a1c, bico: .09, gancho: 1, fino: .55, pern: 0xb87a74 },
  gaivota: { H: .2, neck: .07, c: 0xe0e0dc, asa: 0x9aa2aa, ponta: 0x2c2e34, bico: .06, bicoC: 0xd8a030, pern: 0xc89040, k: .9 },
  corvo: { H: .2, neck: .06, c: 0x1c1c24, asa: 0x24242e, bico: .07, k: .9 },
  coruja: { H: .24, neck: .08, c: 0x6a543c, d: 0xa89474, asa: 0x54402c, bico: .025, gancho: 1, cab: .085, olho: 0xffc23a, olhoLuz: 1, incl: -.9, k: 1 },
  abutre: { H: .34, neck: .16, c: 0x3a2c24, d: 0x8a6a5a, asa: 0x2c221c, bico: .07, gancho: 1, cor2: 0xb87a6a, k: 1.3, curvo: .5 },
};
function bug(s) {
  const n = s.pares || 4, y = s.H, r = new Rig([['root', null, 0, y, 0], ['abd', 'root', 0, .02, -s.r * .7], ...Array.from({ length: n * 2 }, (_, i) => ['p' + i, 'root', (i % 2 ? -1 : 1) * s.r * .6, 0, s.r * (.55 - (i >> 1) * 1.1 / (n - 1))]), ...(s.garra ? [['gL', 'root', s.r * .5, 0, s.r * .8], ['gR', 'root', -s.r * .5, 0, s.r * .8]] : []), ...(s.rabo ? [1, 2, 3, 4, 5].map(i => ['t' + i, i === 1 ? 'abd' : 't' + (i - 1), 0, i === 1 ? 0 : 0, i === 1 ? -s.r * .7 : -s.r * .55]) : [])]), c = s.c, d = s.d, m = s.pelo ? pelo : couro;
  r.ell('root', 0, 0, .02, s.r * .75, s.r * .42, s.r * .8, c, m).ell('root', 0, s.r * .08, s.r * .5, s.r * .5, s.r * .32, s.r * .45, d, m);
  if (s.abd) r.ell('abd', 0, s.abd * .25, -s.abd * .75, s.abd * .95, s.abd * .85, s.abd * 1.1, c, m); if (s.marca) for (const [x, z, q] of [[0, -.4, .28], [0, -.95, .34], [0, -1.35, .18]]) r.ell('abd', x, s.abd * (1.02 - Math.abs(z + .75) * .45), z * s.abd, s.abd * q, s.abd * .1, s.abd * .16, s.marca, luz);
  if (s.rabo) for (let i = 1; i <= 5; i++) r.ell('t' + i, 0, 0, -s.r * .27, s.r * (.3 - i * .03), s.r * (.27 - i * .025), s.r * .33, i % 2 ? c : d, m); if (s.rabo) r.ell('t5', 0, 0, -s.r * .6, s.r * .2, s.r * .2, s.r * .24, d, m).cap('t5', 0, .02, -s.r * .75, 0, -s.r * .3, -s.r * 1.05, s.r * .08, .004, 0xe8b04a, luz);
  if (s.asaC) for (const x of [-1, 1]) r.ell('abd', x * s.r * .36, s.r * .22, -s.r * .1, s.r * .55, s.r * .5, s.r * 1.05, s.asaC, metal, [0, x * .08, 0]).cap('abd', x * s.r * .75, s.r * .3, s.r * .4, x * s.r * .55, s.r * .35, -s.r * .9, .03, .02, s.fio, luz);
  if (s.corno) r.cap('root', 0, s.r * .15, s.r * .9, 0, s.r * .45, s.r * 1.4, s.r * .13, s.r * .09, d, couro).cap('root', 0, s.r * .45, s.r * 1.4, 0, s.r * 1, s.r * 1.6, s.r * .09, .01, 0xb8924a, metal).cap('root', 0, s.r * .62, s.r * 1.47, s.r * .22, s.r * .95, s.r * 1.65, s.r * .05, .01, 0xb8924a, metal).cap('root', 0, s.r * .62, s.r * 1.47, -s.r * .22, s.r * .95, s.r * 1.65, s.r * .05, .01, 0xb8924a, metal);
  for (const x of [-1, 1]) { for (let i = 0; i < (s.olhos || 1); i++) r.ell('root', x * s.r * (.14 + i * .14), s.r * (.3 - i * .06), s.r * (.88 - i * .08), s.r * .07, s.r * .07, s.r * .05, s.olho || 0xffc23a, luz); r.cap('root', x * s.r * .14, -s.r * .05, s.r * .85, x * s.r * .08, -s.r * .3, s.r * 1.05, s.r * .08, .006, 0x1c1412, osso); }
  const l = s.perna; for (let i = 0; i < n * 2; i++) { const x = i % 2 ? -1 : 1; r.cap('p' + i, 0, 0, 0, x * l * .45, l * .4, 0, s.fina || .03, (s.fina || .03) * .8, d, m).cap('p' + i, x * l * .45, l * .4, 0, x * l * .85, -y * .35, 0, (s.fina || .03) * .8, (s.fina || .03) * .55, c, m).cap('p' + i, x * l * .85, -y * .35, 0, x * l, -y, 0, (s.fina || .03) * .5, .006, d, m); }
  if (s.garra) for (const [k, x] of [['gL', 1], ['gR', -1]]) { const g = s.garra; r.cap(k, 0, 0, 0, x * g * 1.1, .02, g * .7, g * .2, g * .16, d, m).ell(k, x * g * .95, .02, g * 1.25, g * .36, g * .26, g * .5, c, m).cap(k, x * g * 1.12, .02, g * 1.55, x * g * .95, .02, g * 2.15, g * .16, .01, c, m).cap(k, x * g * .75, .02, g * 1.55, x * g * .82, .02, g * 2.1, g * .12, .01, d, m); }
  return r;
}
const bugPose = s => { const n = s.pares || 4, L = (P, t, a) => { for (let i = 0; i < n * 2; i++) { const x = i % 2 ? -1 : 1, q = (i >> 1) + i % 2, f = (i >> 1) / (n - 1) - .5; P['p' + i] = [0, x * f * 1.5 + sin(t + q * PI) * a, x * Math.max(0, cos(t + q * PI)) * a * .7]; } return P; }, tail = (P, k) => { if (s.rabo) { P.t1 = [.5 + k, 0, 0]; for (let i = 2; i <= 5; i++) P['t' + i] = [.62 + (i > 3 ? k * .6 : 0), 0, 0]; } return P; }; return {
  idle: [3, u => tail(L({ pos: [0, sin(u * 6.28) * .012, 0], gL: [0, sin(u * 6.28) * .15, 0], gR: [0, -sin(u * 6.28) * .15, 0] }, 0, 0), sin(u * 6.28) * .04)], run: [4, u => tail(L({ pos: [0, .01, 0], root: [0, sin(u * 6.28) * .04, 0], abd: [0, -sin(u * 6.28) * .08, 0] }, u * 6.283, .38), 0)],
  atk: [4, u => { const e = clamp(u * 1.6 - .2), P = tail(L({ pos: [0, lerp(.1, -.02, e) * (s.r * 2), lerp(-.1, .2, e)], root: [lerp(-.35, .15, e), 0, 0], gL: [0, lerp(.5, -.4, e), 0], gR: [0, lerp(-.5, .4, e), 0] }, 0, 0), lerp(-.12, .3, e)); P.p0 = [0, .9, lerp(.9, .1, e)]; P.p1 = [0, -.9, -lerp(.9, .1, e)]; return P; }], hurt: [1, () => tail(L({ root: [-.1, .2, .2] }, 1, .3), 0)] }; };
const BUG = {
  escorpiao: { r: .3, H: .2, perna: .5, c: 0x4a2c1c, d: 0x7d4a26, garra: .26, rabo: 1, olhos: 2 }, aranha: { r: .24, H: .3, perna: .68, c: 0x231c20, d: 0x3c2e34, abd: .32, pelo: 1, olhos: 3, olho: 0xff4a2a, marca: 0xb82a1c, fina: .032 },
  caranguejo: { r: .13, H: .09, perna: .2, c: 0x9a3e26, d: 0xc8683e, garra: .1, fina: .014, olho: 0x1c1010 },
  deserto: { r: 1, H: .75, perna: 1.5, pares: 3, c: 0x1c2428, d: 0x3a3228, corno: 1, asaC: 0x1f5f64, fio: 0x58d8c0, fina: .13, olhos: 2, olho: 0xffb02a }, pantano: { r: .72, H: .95, perna: 1.9, c: 0x1f2320, d: 0x384038, abd: 1, pelo: 1, olhos: 4, olho: 0xb8ff4a, marca: 0x7dff3a, fina: .085 },
};

/* ================= Modelos sob demanda ================= */
const cache = {}, faces = {}; let arming = {};
const heroSpec = id => ({ ...GENTE[id], ...(id === 'nilo' ? ROUPA[arming.roupa] || {} : {}), arma: arming[id] || GENTE[id].arma });
export function setGear(g) { arming = g; }
export const HEROIS = ['nilo', 'luma', 'kaira', 'dorn'];
const def = id => {
  if (GENTE[id]) { const s = heroSpec(id), st = ESTILO(s.arma); return { rig: () => human(s), anims: HEROIS.includes(id) ? heroAnims(st, { passo: s.torso === 'manto' ? .28 : 1 }) : { idle: [4, HUM.idle(st)] }, w: HEROIS.includes(id) ? 3.1 : 2.2, h: HEROIS.includes(id) ? 3 : 2.6, anchor: HEROIS.includes(id) ? .24 : .16, face: { y: 1.7, span: .84 } }; }
  if (MOBS[id]) { const [s, st, m] = MOBS[id]; return { rig: () => human(s), anims: mobAnims(st, m), w: 2.9, h: 2.8, anchor: .22, face: { y: 1.7, span: .9 } }; }
  if (QUAD[id]) { const s = QUAD[id], k = s.L + s.H + (s.neck || .2) + (s.cauda || .1); return { rig: () => quad(s), anims: quadPose(s), w: k * 1.35, h: (s.H + s.w + (s.neck || .2) + (s.galhos || s.chifres || s.orelha || 0)) * 1.25 + k * .45, anchor: .3, face: { y: s.H + .12, span: k * 1.2, ang: .9 }, fit: 1 }; }
  if (BIRD[id]) { const s = BIRD[id], k = s.k || 1; return { rig: () => bird(s), anims: birdPose(s), w: 1.5 * k, h: (s.H + s.neck) * 1.2 + .75, anchor: .3, face: { y: s.H + s.neck * .5, span: (s.H + s.neck) * 1.25 + .3, ang: .9 } }; }
  if (BUG[id] && id.length > 7) { const s = BUG[id], k = s.r + s.perna; return { rig: () => bug(s), anims: bugPose(s), w: k * 2.5, h: k * 2.3, anchor: .36, face: { y: s.H, span: k * 2.2, ang: .6, pitch: .4 } }; }
  return BUG[id] && { rig: () => bug(BUG[id]), anims: bugPose(BUG[id]), w: (BUG[id].r + BUG[id].perna) * 2.6, h: (BUG[id].r + BUG[id].perna) * 2.5, anchor: .38, face: { y: BUG[id].H, span: (BUG[id].r + BUG[id].perna) * 2, ang: .6, pitch: .4 } };
};
const bossDef = id => { if (BUG[id]) { const s = BUG[id], k = s.r + s.perna; return { rig: () => bug(s), anims: bugPose(s), w: k * 2.4, h: k * 2.05, anchor: .38, ppu: 38 }; } const [s, st, m, k] = BOSS[id]; return { rig: () => human(s), anims: mobAnims(st, m), w: 3.1, h: 3.2, anchor: .24, ppu: 38 * Math.min(k, 2.1), scale: k }; };
export function getSheet(id) {
  const key = GENTE[id] ? id + (arming[id] || '') + (id === 'nilo' ? arming.roupa : '') : id; if (cache[key]) return cache[key];
  const boss = id.startsWith('chefe-'), d = boss ? bossDef(id.slice(6)) : def(id), k = d.scale || 1, sh = buildModel(d.rig(), { ...d, tam: boss ? .115 / k : Math.min(.07, d.w / 28) }); sh.scale = k;
  if (HEROIS.includes(id)) for (const k in cache) if (cache[k].dono === id) { cache[k].geo.dispose(); delete cache[k]; } // troca de arma libera o modelo antigo
  sh.dono = id; return cache[key] = sh;
}
// Mantém na memória só os modelos em uso e os mais recentes.
let relogio = 0; export const useSheet = (sh, n) => { sh.refs = (sh.refs || 0) + n; sh.used = ++relogio; };
export function trimSheets(max) { const l = Object.keys(cache).filter(k => !(cache[k].refs > 0) && !HEROIS.includes(cache[k].dono)).sort((a, b) => (cache[a].used || 0) - (cache[b].used || 0)); while (l.length > max) { const k = l.shift(); cache[k].geo.dispose(); delete cache[k]; } }
export function portrait(id) { const fk = id + (arming[id] || '') + (id === 'nilo' ? arming.roupa : ''); if (faces[fk]) return faces[fk]; const d = def(id), s = d.rig(), P = d.anims.idle[1](0); return faces[fk] = bakePortrait(s, P, { ...d.face, tam: Math.min(.07, d.w / 28) }); }

/* ================= Texturas ================= */
const canvasTex = (w, h, draw) => { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; draw(cv.getContext('2d')); const t = new THREE.CanvasTexture(cv); t.magFilter = t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; t.colorSpace = THREE.SRGBColorSpace; return t; };
const G = v => `rgb(${v | 0},${v | 0},${v | 0})`;
// 8 tipos: capim, capim baixo, flor, seco, samambaia, junco, trigo, cogumelo
export const GCELLS = 8, grassTexture = () => canvasTex(32 * GCELLS, 32, c => {
  const R = rng(12), px = (x, y, v) => { c.fillStyle = typeof v === 'string' ? v : G(v); c.fillRect(Math.round(x), Math.round(y), 1, 1); }, blade = (x, h, tilt, s = 96, w = 1) => { for (let i = 0; i < h; i++) { const t = i / h, v = s + 130 * t; for (let k = 0; k < (t < .55 ? w : 1); k++) px(x + tilt * t * t + k, 31 - i, v - k * 26); } };
  for (let i = 0; i < 17; i++) blade(3 + R() * 26, 9 + R() * 18, (R() - .5) * 13, 80 + R() * 40, 2); for (let i = 0; i < 14; i++) blade(35 + R() * 26, 4 + R() * 10, (R() - .5) * 11, 90 + R() * 40);
  for (let i = 0; i < 6; i++) blade(68 + R() * 24, 5 + R() * 8, (R() - .5) * 8, 80); for (const [x, h] of [[74, 20], [82, 25], [89, 17]]) { blade(x, h, 0, 60); const y = 31 - h; for (const [a, b] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [2, 0], [-2, 0]]) px(x + a, y + b, '#ffffff'); px(x, y, '#d8a83a'); }
  for (let i = 0; i < 10; i++) blade(100 + R() * 24, 6 + R() * 13, (R() - .5) * 14, 110 + R() * 40);
  for (let f = 0; f < 7; f++) { const a = -1.25 + f * .42, l = 15 + R() * 6; for (let i = 0; i < l; i++) { const x = 144 + sin(a) * i, y = 31 - cos(a) * i * (1.25 - i / l * .5); px(x, y, 90 + i * 6); if (i % 2 && i > 3) for (let k = 1; k < 4 * (1 - i / l) + 1.5; k++) { px(x + k, y + k * .5, 120 + i * 6); px(x - k, y + k * .5, 105 + i * 6); } } }
  for (let i = 0; i < 9; i++) { const x = 164 + R() * 24, h = 20 + R() * 11; blade(x, h, (R() - .5) * 5, 80, 1); if (i % 2) for (let k = 0; k < 6; k++) { px(x, 31 - h + k, '#8a6248'); px(x + 1, 31 - h + k, '#6b4832'); } }
  for (let i = 0; i < 12; i++) { const x = 196 + R() * 24, h = 14 + R() * 10, t = (R() - .5) * 6; blade(x, h, t, 120); for (let k = 0; k < 6; k++) px(x + t + (k % 2), 31 - h + k, 235); }
  for (const [x, h, r] of [[234, 8, 4], [243, 13, 6], [250, 6, 3]]) { for (let i = 0; i < h; i++) { px(x, 31 - i, 210); px(x + 1, 31 - i, 160); } for (let j = 0; j < r; j++) for (let i = -r + (r - j > 1 ? 0 : 0); i <= r; i++) if (i * i / (r * r) + (r - 1 - j) ** 2 / (r * r) <= 1) px(x + i, 31 - h - r + 1 + j + 1, 255 - j * 14 - (i > r / 2 ? 40 : 0)); }
});
export const leafTexture = () => canvasTex(64, 32, c => { const R = rng(7); for (let k = 0; k < 2; k++) for (let i = 0; i < (k ? 60 : 46); i++) { const a = R() * 6.28, d = Math.sqrt(R()) * 13, x = 16 + k * 32 + cos(a) * d, y = 16 + sin(a) * d * .92, v = 150 + (1 - y / 32) * 80 + (R() - .5) * 50; c.fillStyle = G(v); if (k) { const t = a + 1.57; for (let j = -2; j < 3; j++) c.fillRect(Math.round(x + cos(a) * j), Math.round(y + Math.abs(j) * .4 + sin(t) * .3), 1, 1); } else { c.fillRect(Math.round(x) - 1, Math.round(y), 3, 1); c.fillRect(Math.round(x), Math.round(y) - 1, 2, 3); c.fillStyle = G(v * .72); c.fillRect(Math.round(x) + 1, Math.round(y) + 1, 1, 1); } } });
export const glowTexture = () => { const t = canvasTex(64, 64, c => { const g = c.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,.95)'); g.addColorStop(.18, 'rgba(255,255,255,.45)'); g.addColorStop(.5, 'rgba(255,255,255,.1)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 64, 64); }); t.magFilter = t.minFilter = THREE.LinearFilter; return t; };
