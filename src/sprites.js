// Toda a pixel art do jogo é desenhada por código aqui: nenhum arquivo de imagem.
import * as THREE from '../vendor/three.module.min.js';

const INK = '#1d1730';

class Grid {
  constructor(w, h) { this.w = w; this.h = h; this.p = new Array(w * h).fill(null); }
  set(x, y, c) { x = Math.round(x); y = Math.round(y); if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.p[y * this.w + x] = c; }
  get(x, y) { return x >= 0 && y >= 0 && x < this.w && y < this.h ? this.p[y * this.w + x] : null; }
  rect(x, y, w, h, c) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.set(x + i, y + j, c); return this; }
  ell(cx, cy, rx, ry, c, test) {
    for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
      if (((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1 && (!test || test(x, y))) this.set(x, y, c);
    }
    return this;
  }
  // Volume: tom base, luz em cima à esquerda, sombra embaixo à direita.
  ball(cx, cy, rx, ry, [dark, mid, light]) {
    this.ell(cx, cy, rx, ry, dark);
    this.ell(cx - rx * .1, cy - ry * .12, rx * .88, ry * .86, mid);
    this.ell(cx - rx * .25, cy - ry * .38, rx * .5, ry * .42, light);
    return this;
  }
  line(x0, y0, x1, y1, c, w = 1) {
    const n = Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1));
    for (let i = 0; i <= n; i++) this.rect(Math.round(x0 + (x1 - x0) * i / n), Math.round(y0 + (y1 - y0) * i / n), w, w, c);
    return this;
  }
  outline(c = INK) {
    const add = [];
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++)
      if (!this.get(x, y) && (this.get(x - 1, y) || this.get(x + 1, y) || this.get(x, y - 1) || this.get(x, y + 1))) add.push([x, y]);
    add.forEach(([x, y]) => this.set(x, y, c));
    return this;
  }
  blit(ctx, ox, oy) {
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) {
      const c = this.p[y * this.w + x];
      if (c) { ctx.fillStyle = c; ctx.fillRect(ox + x, oy + y, 1, 1); }
    }
  }
}

function sheet(frames, cols) {
  const { w, h } = frames[0], rows = Math.ceil(frames.length / cols);
  const cv = document.createElement('canvas');
  cv.width = w * cols; cv.height = h * rows;
  const ctx = cv.getContext('2d');
  frames.forEach((f, i) => f.blit(ctx, (i % cols) * w, Math.floor(i / cols) * h));
  const tex = new THREE.CanvasTexture(cv);
  tex.magFilter = tex.minFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.colorSpace = THREE.SRGBColorSpace;
  return { tex, cv, w, h, cols, rows };
}

/* ---------- Pessoas ---------- */
// Colunas: 0-1 parado, 2-5 andando, 6-8 ataque, 9 ferido. Linhas: frente, lado, costas.
export const POSE = { idle: 0, walk: 2, atk: 6, hurt: 9 };

function person(o, dir, f) {
  const g = new Grid(34, 38), walk = f >= 2 && f <= 5, k = f - 2, atk = f >= 6 && f <= 8, a = f - 6;
  const bob = f === 1 || (walk && k % 2) ? 1 : 0;
  const lift = walk ? [1, 0, -1, 0][k] : 0;
  const cx = 16, side = dir === 1, back = dir === 2;
  const y = bob + (f === 9 ? 1 : 0), lean = side && (atk ? [-1, 1, 2][a] : f === 9 ? -2 : 0) || 0;
  const [skD, sk, skL] = o.skin, [hD, hM, hL] = o.hair, [cD, cM, cL] = o.cloth;

  if (o.wings) {
    const fl = f % 2 ? 1 : 0, w1 = '#bff5e6', w2 = '#7fd9d0';
    if (side) { g.ell(8 - fl, 20 + fl, 5, 7, w2); g.ell(8 - fl, 19 + fl, 3, 5, w1); }
    else if (!back) for (const s of [-1, 1]) { g.ell(cx + s * (9 + fl), 20, 5, 7, w2); g.ell(cx + s * (9 + fl), 19, 3, 5, w1); }
  }
  if (o.cape && !back) { g.rect(side ? 9 + lean : 10, 21 + y, side ? 6 : 13, 9 - y, o.cape[0]); }

  // pernas
  const leg = (x, up) => { g.rect(x, 29, 3, 4 - up, o.pants); g.rect(x, 33 - up, side ? 4 : 3, 2, o.boots); };
  if (o.robe) {
    g.rect(cx - 4 + lean, 28 + y, 9, 6 - y, cM).rect(cx + 3 + lean, 28 + y, 2, 6 - y, cD).rect(cx - 5 + lean, 32, 11, 2, o.trim || cL);
    g.rect(cx - 3 + (lift > 0 ? 1 : 0), 34, 2, 1, o.boots).rect(cx + 2 - (lift < 0 ? 1 : 0), 34, 2, 1, o.boots);
  } else if (side) { leg(cx - 1 - lift * 3, lift < 0 ? 1 : 0); leg(cx - 1 + lift * 3, lift > 0 ? 1 : 0); }
  else { leg(cx - 4, lift > 0 ? 2 : 0); leg(cx + 2, lift < 0 ? 2 : 0); }

  // tronco
  const bx = side ? cx - 3 + lean : cx - 5, bw = side ? 7 : 11;
  g.rect(bx, 21 + y, bw, 9 - y, cM).rect(bx + bw - 2, 21 + y, 2, 9 - y, cD).rect(bx + 1, 22 + y, 2, 5, cL);
  if (o.belt) g.rect(bx, 27, bw, 1, o.belt);
  if (o.apron && !back) g.rect(bx + 2, 24 + y, bw - 4, 7 - y, o.apron);

  // arma + braços
  const blade = (x0, y0, x1, y1) => {
    if (!o.sword) return g.line(x0, y0, x1, y1, '#8a5a3a').ell(x1, y1, 2, 2, '#ffe28a');
    g.line(x0, y0, x1, y1, '#dff3f5', 2).line(x0, y0, x1, y1, '#8fb4c4');
    g.rect(x0 - 1, y0 - 1, 3, 3, '#e0a33a');
  };
  const arm = (x, yy, hy) => g.rect(x, yy, 2, hy, cM).rect(x, yy + hy, 2, 2, sk);
  if (atk) {
    if (side) {
      const P = [[9, 19, 5, 8], [24, 23, 32, 19], [23, 28, 30, 34]][a];
      g.line(cx + lean, 23, P[0], P[1], cL, 2).rect(P[0], P[1], 2, 2, sk);
      blade(...P);
    } else {
      const P = back ? [[24, 20, 30, 9], [16, 17, 14, 4], [8, 20, 2, 12]][a] : [[7, 19, 3, 8], [15, 28, 19, 36], [24, 26, 31, 32]][a];
      arm(P[0] < cx ? 23 : 8, 22 + y, 4);
      g.line(P[0] < cx ? 9 : 22, 23, P[0], P[1], cL, 2);
      if (!back) blade(...P); else { const q = new Grid(34, 38); q.p = g.p.slice(); blade(...P); q.p.forEach((c, i) => c && (g.p[i] = c)); }
    }
  } else if (side) {
    arm(cx - 1 + lean - lift * 3, 23 + y, 4);
    if (o.sword) g.line(10, 25 + y, 5, 32 + y, '#6a4a3a', 2);
  } else {
    arm(cx - 7, 22 + y + (lift > 0 ? -1 : 0), 4); arm(cx + 6, 22 + y + (lift < 0 ? -1 : 0), 4);
    if (o.sword && back) g.line(12, 21 + y, 20, 30 + y, '#6a4a3a', 2).rect(10, 19 + y, 3, 3, '#e0a33a');
  }
  if (o.cape && back) g.rect(cx - 5, 21 + y, 11, 10 - y, o.cape[0]).rect(cx - 4, 21 + y, 5, 9 - y, o.cape[1]);
  if (o.wings && back) for (const s of [-1, 1]) { g.ell(cx + s * (7 + f % 2), 23, 5, 7, '#7fd9d0'); g.ell(cx + s * (7 + f % 2), 22, 3, 5, '#bff5e6'); }

  // cabeça
  const hx = cx + lean + (side ? 1 : 0), hy = 13 + y;
  g.ell(hx, hy, 7.4, 7, skD).ell(hx - .4, hy - .4, 6.8, 6.4, sk);
  if (back) { g.ball(hx, hy - 1, 7.8, 7.6, o.hair); if (o.long) g.rect(hx - 6, hy + 2, 13, 9, hM).rect(hx + 4, hy + 2, 3, 9, hD).rect(hx - 4, hy + 3, 2, 6, hL); }
  else if (side) {
    g.ell(hx - 1, hy - 2, 7.8, 6.6, hM, (x, yy) => yy < hy - 2 || x < hx - 1).ell(hx - 2, hy - 4, 4, 2.4, hL).rect(hx + 3, hy - 3, 3, 1, hD);
    g.rect(hx - 7, hy, 3, 4, hD);
    if (o.long) g.rect(hx - 7, hy, 5, 12, hM).rect(hx - 7, hy + 2, 2, 10, hD);
    g.rect(hx + 3, hy, 2, 3, INK).set(hx + 3, hy, '#fff'); g.set(hx + 2, hy + 4, '#e98b7c');
  } else {
    g.ell(hx, hy - 2, 7.8, 6.6, hM, (x, yy) => yy < hy - 2 || Math.abs(x - hx) > 5.6).ell(hx - 2, hy - 5, 4, 2.2, hL);
    g.rect(hx - 5, hy - 2, 3, 1, hD).rect(hx - 1, hy - 2, 2, 1, hM).rect(hx + 3, hy - 2, 3, 1, hD);
    if (o.long) g.rect(hx - 8, hy, 3, 12, hM).rect(hx + 6, hy, 3, 12, hD);
    const e = f === 1 ? 1 : 0;
    for (const x of [hx - 4, hx + 2]) { g.rect(x, hy + e, 2, 3 - e, o.eye || INK); if (!e) g.set(x, hy, '#fff'); }
    g.set(hx - 5, hy + 4, '#e98b7c'); g.set(hx + 4, hy + 4, '#e98b7c'); g.rect(hx - 1, hy + 4, 2, 1, skD);
    if (o.beard) g.ell(hx, hy + 6.4, 5.4, 2.6, o.beard);
  }
  if (o.scarf) {
    g.rect(bx, 20 + y, bw, 3, o.scarf[1]).rect(bx + 1, 22 + y, bw - 2, 1, o.scarf[0]);
    if (side) g.line(bx, 21 + y, bx - 6, 21 + (f % 2) * 2, o.scarf[1], 2).set(bx - 6, 22, o.scarf[0]);
    if (back) g.rect(cx, 22 + y, 3, 7 + f % 2, o.scarf[0]);
  }
  if (o.antenna) for (const s of side ? [1] : [-1, 1]) {
    g.line(hx + s * 2, hy - 8, hx + s * 5, hy - 11 + f % 2, hD).rect(hx + s * 5, hy - 12 + f % 2, 2, 2, '#fff3a8');
  }
  if (o.hat) {
    const [d, m, l] = o.hat;
    g.rect(hx - 9, hy - 5, 19, 2, d).rect(hx - 8, hy - 6, 17, 1, m).ell(hx, hy - 7, 6, 4.6, m, (_, yy) => yy < hy - 5).rect(hx - 4, hy - 10, 4, 2, l);
  }
  return g.outline();
}
function people(o) {
  const fr = [];
  for (let d = 0; d < 3; d++) for (let f = 0; f < 10; f++) fr.push(person(o, d, f));
  return sheet(fr, 10);
}
const SKIN = { a: ['#a8663f', '#d3925f', '#eab582'], b: ['#6b3f2c', '#8f5a3c', '#b0744f'], c: ['#d99a78', '#f6c9a3', '#ffe0c2'] };

/* ---------- Criaturas (quadros 0-2 movimento, 3 ataque) ---------- */
const slime = c => f => {
  const g = new Grid(30, 26), s = [0, 1.5, -1, -3][f];
  g.ball(15, 17 + s * .5, 10 + s * .7, 7.5 - s * .7, c);
  g.ell(11, 13 + s, 2.4, 1.4, '#ffffff');
  for (const x of [11, 18]) g.rect(x, 16 + s, 2, 3, INK).set(x, 16 + s, '#fff');
  if (f === 3) g.rect(13, 20 + s, 5, 2, '#7a2440');
  return g.outline();
};
const wolf = ([d, m, l]) => f => {
  const g = new Grid(38, 28), r = [0, 2, -2, 4][f], up = f === 3 ? -2 : 0;
  for (const [x, s] of [[9, 1], [13, -1], [23, 1], [27, -1]]) g.line(x, 18, x + s * r, 25, s > 0 ? m : d, 2);
  g.ball(18, 16 + up / 2, 11, 5.5, [d, m, l]);
  g.line(8, 14, 2, 9 + (f % 2) * 2, m, 3).rect(2, 9 + (f % 2) * 2, 3, 2, l);
  g.ball(29, 12 + up, 5.5, 5, [d, m, l]).rect(32, 12 + up, 5, 3, l).rect(36, 12 + up, 1, 2, INK);
  g.line(26, 8 + up, 25, 3 + up, d, 2).line(30, 7 + up, 31, 3 + up, m, 2);
  g.rect(30, 10 + up, 2, 2, '#ffd23f');
  if (f === 3) g.rect(32, 15 + up, 4, 2, '#c43d55').set(33, 15 + up, '#fff');
  return g.outline();
};
const shroom = f => {
  const g = new Grid(30, 30), s = [0, 1, 0, -2][f];
  g.rect(11, 17, 9, 10, '#e9d9b8').rect(17, 17, 3, 10, '#bfa883').rect(10, 26, 4, 2, '#bfa883').rect(17, 26, 4, 2, '#8f7a5e');
  g.ell(15, 13 + s, 12, 8, '#7a2a62', (_, y) => y < 17 + s).ell(14, 12 + s, 11, 7, '#b8428a', (_, y) => y < 15 + s).ell(11, 9 + s, 5, 3, '#e378b4');
  for (const [x, y] of [[7, 12], [15, 8], [21, 12]]) g.ell(x, y + s, 1.8, 1.6, '#ffe9c4');
  for (const x of [12, 17]) g.rect(x, 20, 2, 3, INK);
  if (f === 3) g.ell(15, 25, 2, 1.6, '#7a2440');
  return g.outline();
};
const scorpion = f => {
  const g = new Grid(38, 30), k = f % 2, c = ['#7d3320', '#c25a2e', '#f09a4a'];
  for (let i = 0; i < 4; i++) g.line(12 + i * 4, 22, 9 + i * 5 + (i % 2 ? k : -k), 28, c[0], 2);
  g.ball(18, 21, 9, 5, c);
  const tip = f === 3 ? [31, 12] : [17 + k, 5];
  g.line(10, 19, 5, 13, c[1], 4).line(5, 13, 9, 6, c[1], 3).line(9, 6, ...tip, c[2], 3).rect(tip[0], tip[1], 3, 3, '#ffe15a');
  for (const y of [17, 24]) g.line(25, 21, 30, y, c[1], 2).ball(32, y, 3.4, 2.8, c);
  g.rect(23, 18, 2, 2, '#ffe15a');
  return g.outline();
};
const imp = f => {
  const g = new Grid(30, 32), k = [0, 1, -1, -2][f], c = ['#7f9fc4', '#cfe3f2', '#ffffff'];
  g.rect(9, 26, 4, 4 + Math.min(k, 0), c[0]).rect(17, 26, 4, 4 - Math.max(k, 0), c[0]);
  g.ball(15, 19 + k / 2, 9.5, 9, c).ell(15, 19 + k / 2, 5.5, 4.6, '#4f7bb0');
  for (const s of [-1, 1]) { g.line(15 + s * 6, 11, 15 + s * 9, 4 + k, '#5b6c96', 2); g.ell(15 + s * 10, f === 3 ? 12 : 21, 2.8, 3.4, c[1]); }
  for (const x of [11, 17]) g.rect(x, 18 + k / 2, 2, 2, '#e8ff9a');
  if (f === 3) g.ell(15, 3, 3, 3, '#a8f0ff');
  return g.outline();
};
const wraith = f => {
  const g = new Grid(30, 34), k = [0, 1, 2, 1][f], c = ['#2b2050', '#4a3a80', '#7864b8'];
  g.ball(15, 12, 8, 9, c).rect(7, 13, 17, 12, c[1]).rect(20, 13, 4, 12, c[0]);
  for (let i = 0; i < 4; i++) g.rect(7 + i * 4 + (i > 2 ? 1 : 0), 25, 3, 3 + (i + k) % 3 * 2, i > 2 ? c[0] : c[1]);
  g.ell(15, 13, 5, 5.5, '#0f0a22');
  for (const x of [12, 17]) g.rect(x, 12, 2, 2, '#5ff5ff');
  for (const s of [-1, 1]) g.line(15 + s * 8, 17, 15 + s * 12, f === 3 ? 10 : 21, c[2], 2);
  return g.outline('#120c28');
};
const chicken = f => {
  const g = new Grid(22, 20), k = f % 2;
  g.rect(9, 16, 1, 3, '#e08a2a').rect(12, 16, 1, 3 - k, '#e08a2a');
  g.ball(10, 12, 6, 4.6, ['#cbb9a0', '#fff6e4', '#ffffff']).rect(3, 8, 3, 4, '#e8d8bf').ball(15, 7 + k, 3.4, 3.6, ['#e8d8bf', '#fff6e4', '#ffffff']);
  g.rect(18, 7 + k, 2, 2, '#f0a030').rect(14, 2 + k, 3, 2, '#e0413a').rect(16, 6 + k, 1, 2, INK);
  return g.outline();
};

/* ---------- Guardiões ---------- */
const treant = f => {
  const g = new Grid(72, 68), k = [0, 1, 2, -2][f], w = ['#4a2e26', '#7a4e36', '#a87449'], l = ['#24503a', '#3f8048', '#8fc25a'];
  for (const [x, t] of [[24, 14], [30, 26], [42, 46], [48, 60]]) g.line(x, 52, t, 64, w[0], 5);
  g.rect(24, 24, 26, 32, w[1]).rect(43, 24, 7, 32, w[0]).rect(27, 26, 4, 26, w[2]);
  for (const s of [-1, 1]) {
    const y = f === 3 ? 12 : 44 + k;
    g.line(36 + s * 12, 32, 36 + s * 25, y, w[1], 6);
    for (let i = -1; i < 2; i++) g.line(36 + s * 26, y + 2, 36 + s * 31, y + i * 5 + 3, w[2], 2);
  }
  for (const [x, y, r] of [[20, 18, 11], [52, 18, 11], [36, 13, 14], [28, 8, 8], [46, 8, 8]]) g.ball(x, y + k / 2, r, r * .82, l);
  g.rect(27, 33, 7, 5, INK).rect(40, 33, 7, 5, INK).rect(29, 34, 3, 3, '#ffb52e').rect(42, 34, 3, 3, '#ffb52e');
  g.rect(28, 44, 18, f === 3 ? 8 : 4, INK); for (let i = 0; i < 4; i++) g.rect(30 + i * 4, 44, 2, 2, w[2]);
  return g.outline();
};
const beetle = f => {
  const g = new Grid(76, 60), k = f % 2, c = ['#123f52', '#1f7a86', '#5fd0b8'];
  for (let i = 0; i < 3; i++) for (const s of [-1, 1]) g.line(38 + s * 18, 34 + i * 5, 38 + s * (31 + i), 40 + i * 8 + (i % 2 ? k : -k) * 2, '#2a2038', 4);
  g.ball(38, 30, 25, 21, c).line(38, 10, 38, 50, c[0], 2);
  g.ell(27, 22, 7, 5, '#c6f5df').ball(38, 45, 13, 9, ['#2a2038', '#4a3a58', '#7a6488']);
  for (const x of [29, 43]) g.ell(x + 2, 44, 3, 3, '#ffd23f').rect(x + 2, 43, 2, 3, INK);
  g.line(38, 42, 38, f === 3 ? 58 : 22, '#e0a33a', 5).rect(33, f === 3 ? 54 : 20, 15, 4, '#ffd97a');
  return g.outline();
};
const yeti = f => {
  const g = new Grid(76, 68), k = [0, 1, -1, 0][f], c = ['#7d9cc6', '#d4e6f4', '#ffffff'];
  g.ball(27, 58 + Math.min(k, 0), 8, 7, c).ball(49, 58 - Math.max(k, 0), 8, 7, c);
  g.ball(38, 38 + k, 22, 22, c);
  for (const s of [-1, 1]) { const y = f === 3 ? 12 : 46 + k * s; g.line(38 + s * 18 - 3, 28, 38 + s * 27 - 3, y, c[1], 9).ball(38 + s * 28, y + 5, 7, 7, c); }
  g.ball(38, 19 + k, 15, 13, c).ell(38, 21 + k, 10, 8, '#48679c').ell(38, 25 + k, 6, 3.4, '#2b3a66');
  for (const s of [-1, 1]) { g.line(38 + s * 11, 10 + k, 38 + s * 19, 3 + k, '#5b6c96', 4); g.rect(38 + s * 5 - 2, 17 + k, 4, 3, '#ffef9a'); }
  g.rect(33, 25 + k, 2, 3, '#fff').rect(41, 25 + k, 2, 3, '#fff');
  for (let i = 0; i < 9; i++) g.line(24 + i * 3.4, 40 + (i % 3) * 5, 25 + i * 3.4, 44 + (i % 3) * 5, c[0]);
  return g.outline();
};
const tide = f => {
  const g = new Grid(80, 80), k = [0, 1, 2, 1][f], c = ['#1a1238', '#352663', '#6d4fae'];
  for (let i = 0; i < 6; i++) { const s = i < 3 ? -1 : 1, n = i % 3; g.line(40 + s * 8, 52, 40 + s * (14 + n * 9), 74 - n * 6 + ((i + k) % 3) * 2, n % 2 ? c[1] : c[0], 6); g.rect(40 + s * (14 + n * 9), 70 - n * 6 + ((i + k) % 3) * 2, 3, 3, '#5ff5ff'); }
  g.ball(40, 46, 21, 19, c).ball(40, 26, 18, 20, c);
  for (const s of [-1, 1]) { g.line(40 + s * 13 - 2, 12, 40 + s * 22 - 2, 1, c[2], 5); g.line(40 + s * 19, 40, 40 + s * 32, f === 3 ? 20 : 52, c[1], 6); for (let i = -1; i < 2; i++) g.line(40 + s * 33, (f === 3 ? 20 : 52) + 2, 40 + s * 37, (f === 3 ? 16 : 57) + i * 4, '#5ff5ff', 2); }
  g.ell(40, 28, 12, 13, '#0a0618').ell(40, 28, 7, 8 - (f === 1 ? 4 : 0), '#ff5a5a').ell(40, 28, 4, 6 - (f === 1 ? 3 : 0), '#ffd23f').rect(39, 23, 2, 10, '#0a0618');
  return g.outline('#080414');
};
const beasts = (fn, n = 4) => sheet(Array.from({ length: n }, (_, i) => fn(i)), n);

/* ---------- Objetos ---------- */
const single = fn => sheet([fn()], 1);
const herb = () => {
  const g = new Grid(18, 18);
  for (const [x, y] of [[4, 7], [9, 3], [14, 7]]) g.line(9, 16, x, y, '#3f8048', 2).ball(x, y, 2.8, 2.8, ['#c9562a', '#ff9a3c', '#ffe08a']);
  return g.outline();
};
const ore = () => {
  const g = new Grid(26, 20);
  g.ball(10, 13, 9, 6.5, ['#4b4a66', '#7b7c98', '#b4b8cc']).ball(18, 14, 6.5, 5, ['#4b4a66', '#7b7c98', '#b4b8cc']);
  for (const [x, y] of [[6, 11], [12, 8], [18, 12], [11, 15]]) g.rect(x, y, 3, 3, '#ff8a4c').set(x, y, '#ffe0b0');
  return g.outline();
};
const chest = open => () => {
  const g = new Grid(24, 22);
  if (open) g.rect(3, 3, 18, 5, '#5a3320').rect(4, 7, 16, 4, '#241528'); else g.rect(3, 6, 18, 5, '#a8673a').rect(3, 6, 18, 1, '#d8955a');
  g.rect(3, 11, 18, 9, '#8a5030').rect(3, 18, 18, 2, '#5a3320');
  for (const x of [3, 19]) g.rect(x, open ? 11 : 6, 2, open ? 9 : 14, '#f0bb4a');
  if (!open) g.rect(10, 9, 4, 5, '#f0bb4a').rect(11, 11, 2, 2, INK);
  return g.outline();
};

export function buildSprites() {
  const p = {
    nilo: people({ skin: SKIN.a, hair: ['#3a2233', '#5f3644', '#8a5256'], cloth: ['#1f4a63', '#2f7391', '#5aa8bd'], pants: '#5b4a45', boots: '#3a2a30', belt: '#e0a33a', scarf: ['#c23a34', '#ff6a4a'], sword: true }),
    luma: people({ skin: SKIN.c, hair: ['#4aa79f', '#8fe3cf', '#dcfff0'], cloth: ['#5a3a7a', '#8a5fb0', '#c39be0'], robe: true, trim: '#ffe28a', boots: '#3a2a50', eye: '#3a2a70', long: true, wings: true, antenna: true }),
    zuri: people({ skin: SKIN.b, hair: ['#8f8a9c', '#c9c6d4', '#f4f2f8'], cloth: ['#7a2f3a', '#b0484a', '#e07a62'], robe: true, trim: '#ffd97a', boots: '#3a2a30', long: true }),
    baku: people({ skin: SKIN.a, hair: ['#5a2a1c', '#8a4426', '#b5663a'], cloth: ['#5a4a3a', '#84705a', '#ab957a'], pants: '#3f3a4a', boots: '#2a2230', apron: '#4a3028', beard: '#8a4426' }),
    mirela: people({ skin: SKIN.c, hair: ['#a03f22', '#d8662e', '#ffa050'], cloth: ['#2f5a3f', '#4f8f58', '#90c87a'], robe: true, trim: '#f4e6b8', boots: '#4a3028', long: true }),
    tina: people({ skin: SKIN.a, hair: ['#2a1d28', '#4a3040', '#6d4a58'], cloth: ['#b88a2a', '#f0c04a', '#ffe28a'], pants: '#4a7a9a', boots: '#7a4a30', hat: ['#a8803a', '#dcb460', '#f6dc98'] }),
    olavo: people({ skin: SKIN.c, hair: ['#a8a4b0', '#dedbe4', '#ffffff'], cloth: ['#33406a', '#4d5f94', '#7d90c4'], pants: '#4a4454', boots: '#2a2230', beard: '#f0eef4', cape: ['#28304f', '#3c4774'] }),
  };
  return {
    ...p,
    gosma: beasts(slime(['#2a7f6a', '#4fc48a', '#a8f0b0'])), gosmaAreia: beasts(slime(['#a8622a', '#e8a04a', '#ffdf90'])),
    lobo: beasts(wolf(['#3f3a56', '#6a6684', '#a09cb8'])), loboNeve: beasts(wolf(['#7f98bc', '#c9dcec', '#ffffff'])),
    cogumelo: beasts(shroom), escorpiao: beasts(scorpion), diabrete: beasts(imp), espectro: beasts(wraith), galinha: beasts(chicken, 2),
    troncudo: beasts(treant), escaravelho: beasts(beetle), yeti: beasts(yeti), mare: beasts(tide),
    erva: single(herb), minerio: single(ore), bau: single(chest(false)), bauAberto: single(chest(true)),
  };
}

// Rosto de um personagem para o HUD e as falas.
export function portrait(sh, cv, frame = 0) {
  const c = cv.getContext('2d'); cv.width = 24; cv.height = 24;
  c.clearRect(0, 0, 24, 24);
  const w = Math.min(24, sh.w), h = Math.min(24, sh.h);
  if (sh.rows === 3) c.drawImage(sh.cv, 4, 1, 24, 24, 0, 0, 24, 24); else c.drawImage(sh.cv, 0, 0, sh.w, sh.h, (24 - w) / 2, (24 - h) / 2, w, h);
}

const canvasTex = (w, h, draw) => {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h; draw(cv.getContext('2d'));
  const t = new THREE.CanvasTexture(cv); t.magFilter = t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; t.colorSpace = THREE.SRGBColorSpace; return t;
};
// Atlas do capim: 4 células em tons de cinza (a cor vem de cada instância); a flor é a célula 2.
export const grassTexture = () => canvasTex(64, 16, c => {
  const blade = (x, h, b, tilt, s) => { for (let i = 0; i < h; i++) { const v = Math.round(s + 85 * i / h); c.fillStyle = `rgb(${v},${v},${v})`; c.fillRect(Math.round(x + tilt * i / h), 15 - i, b && i < h * .6 ? 2 : 1, 1); } };
  [[2, 7, 1, -2], [5, 11, 1, -1], [8, 13, 1, 1], [11, 9, 1, 2], [13, 6, 0, 2]].forEach(b => blade(...b, 170));
  [[19, 5, 1, -2], [22, 8, 1, 0], [26, 6, 1, 2], [29, 4, 0, 1]].forEach(b => blade(...b, 170));
  blade(40, 10, 0, 0, 120); blade(37, 5, 0, -2, 120); c.fillStyle = '#fff'; c.fillRect(38, 3, 5, 3); c.fillRect(39, 2, 3, 5); c.fillStyle = '#ffd97a'; c.fillRect(40, 4, 1, 1);
  [[50, 5, 0, -2], [53, 8, 0, -1], [56, 6, 0, 1], [59, 7, 0, 2]].forEach(b => blade(...b, 170));
});
export const leafTexture = () => canvasTex(16, 16, c => {
  for (const [x, y, w, h] of [[5, 1, 5, 3], [2, 4, 5, 4], [9, 4, 5, 4], [5, 6, 6, 5], [1, 9, 4, 3], [11, 9, 4, 3], [4, 12, 4, 3], [9, 12, 3, 2]]) {
    c.fillStyle = '#d2d2d2'; c.fillRect(x, y, w, h); c.fillStyle = '#ffffff'; c.fillRect(x, y, w - 1, 1); c.fillStyle = '#a4a4a4'; c.fillRect(x + 1, y + h - 1, w - 1, 1);
  }
});
export const glowTexture = () => canvasTex(32, 32, c => {
  for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) {
    const d = Math.hypot(x - 15.5, y - 15.5) / 16, a = d < .22 ? 1 : d < 1 ? Math.round((1 - d) ** 2 * 7) / 9 : 0;
    c.fillStyle = `rgba(255,255,255,${a})`; c.fillRect(x, y, 1, 1);
  }
});
