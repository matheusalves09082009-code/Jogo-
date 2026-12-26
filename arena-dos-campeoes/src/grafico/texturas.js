// Texturas pintadas por código na abertura do jogo: cor + relevo (mapa normal), sem emendas.
import * as T from 'three';
import { hash, fbm, ruido, suavizar, limitar } from '../nucleo/util.js';

/** fn(u,v) devolve [altura 0..1, tom r, g, b] com u,v em 0..1. */
function gerar(n, fn, forca, metros) {
  const cor = new Uint8ClampedArray(n * n * 4), alt = new Float32Array(n * n);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const r = fn(x / n, y / n), i = y * n + x;
    alt[i] = r[0]; cor[i * 4] = r[1] * 255; cor[i * 4 + 1] = r[2] * 255; cor[i * 4 + 2] = r[3] * 255; cor[i * 4 + 3] = 255;
  }
  // o relevo é pintado na própria cor, com luz vinda do alto à esquerda: dispensa mapa normal
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const a = (dx, dy) => alt[((y + dy + n) % n) * n + ((x + dx + n) % n)];
    const dx = (a(-1, 0) - a(1, 0)) * forca, dy = (a(0, -1) - a(0, 1)) * forca, l = Math.hypot(dx, dy, 1), i = (y * n + x) * 4, k = 1 + limitar((dy * 0.62 - dx * 0.5) / l, -0.42, 0.5) * 0.85;
    cor[i] *= k; cor[i + 1] *= k; cor[i + 2] *= k;
  }
  const tex = (d, srgb) => {
    const t = new T.DataTexture(d, n, n);
    t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter;
    t.generateMipmaps = true; t.anisotropy = 4; if (srgb) t.colorSpace = T.SRGBColorSpace;
    t.repeat.set(1 / metros, 1 / metros); t.needsUpdate = true;
    return t;
  };
  return { cor: tex(cor, true) };
}

const cinza = (h, t, frio = 0) => [h, t * (1 - frio * 0.05), t, limitar(t * (1 + frio * 0.09))];

// Fiadas de pedra com blocos de tamanhos variados, bordas gastas e rachaduras.
function alvenaria(fiadas, cols, metros, n) {
  return gerar(n, (u, v) => {
    const wu = u + (ruido(u * 24, v * 24, 24) - 0.5) * 0.008, wv = v + (ruido(u * 24 + 7, v * 24, 24) - 0.5) * 0.008;
    const fy = wv * fiadas, l = ((Math.floor(fy) % fiadas) + fiadas) % fiadas, dy = Math.min(fy % 1, 1 - (fy % 1)) / fiadas;
    const desl = hash(l, 91) * 0.8;
    let fx = wu * cols + desl, c = Math.floor(fx);
    // junta deslocada em cada bloco, para larguras diferentes
    const j0 = c + (hash(((c % cols) + cols) % cols, l) - 0.5) * 0.5;
    if (fx < j0) c -= 1;
    const cc = ((c % cols) + cols) % cols, cp = (((c + 1) % cols) + cols) % cols;
    const a = c + (hash(cc, l) - 0.5) * 0.5, b = c + 1 + (hash(cp, l) - 0.5) * 0.5;
    const dx = Math.min(fx - a, b - fx) / cols, d = Math.min(Math.abs(dx), Math.abs(dy));
    const borda = suavizar(0.003, 0.02, d + (ruido(u * 40, v * 40, 40) - 0.5) * 0.008);
    const tomB = hash(cc + 17, l + 5), gr = fbm(u * 16, v * 16, 4, 16);
    const h = borda * (0.6 + tomB * 0.25) + gr * 0.22;
    const luz = suavizar(0, 0.5, (fy % 1)) * 0.07; // topo do bloco mais claro
    const t = 0.43 + borda * (0.2 + tomB * 0.2 + luz) + (gr - 0.5) * 0.26;
    return cinza(h, limitar(t), hash(cc, l + 40) * 1.4 - 0.3);
  }, n / 120, metros);
}

// Lajes irregulares do pátio (Voronoi sem emendas).
function lajes(n) {
  const K = 6;
  return gerar(n, (u, v) => {
    const x = (u + (ruido(u * 16, v * 16, 16) - 0.5) * 0.02) * K, y = (v + (ruido(u * 16 + 9, v * 16, 16) - 0.5) * 0.02) * K;
    const xi = Math.floor(x), yi = Math.floor(y);
    let d1 = 9, d2 = 9, id = 0, px = 0, py = 0, qx = 0, qy = 0;
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
      const cx = (((xi + i) % K) + K) % K, cy = (((yi + j) % K) + K) % K;
      const ox = xi + i + 0.5 + (hash(cx, cy) - 0.5) * 0.72, oy = yi + j + 0.5 + (hash(cx + 31, cy) - 0.5) * 0.72;
      const d = Math.hypot(ox - x, oy - y);
      if (d < d1) { d2 = d1; qx = px; qy = py; d1 = d; id = cx * 13 + cy * 7; px = ox; py = oy; } else if (d < d2) { d2 = d; qx = ox; qy = oy; }
    }
    const e = ((d2 * d2 - d1 * d1) / (2 * Math.hypot(qx - px, qy - py) + 1e-5));
    const gr = fbm(u * 16, v * 16, 4, 16), borda = suavizar(0.01, 0.062, e + (gr - 0.5) * 0.035);
    const tom = hash(id, 3), rach = suavizar(0.0, 0.03, Math.abs(fbm(u * 8 + 3, v * 8, 3, 8) - 0.5)) * 0.1 + 0.9;
    const t = (0.34 + borda * (0.28 + tom * 0.17) + (gr - 0.5) * 0.2) * (tom > 0.5 ? rach : 1);
    return cinza(borda * (0.7 + tom * 0.2) + gr * 0.14, limitar(t), hash(id, 8) * 1.2 - 0.7);
  }, n / 110, 4.6);
}

function telhas(n) {
  return gerar(n, (u, v) => {
    const L = 8, C = 8, fy = v * L, l = Math.floor(fy), fx = u * C + (l % 2) * 0.5, c = ((Math.floor(fx) % C) + C) % C;
    const x = (fx % 1) - 0.5, y = fy % 1, r = Math.min(1, Math.abs(x) * 2);
    const ponta = 0.2 * (1 - Math.sqrt(1 - r * r)) + 0.02, dentro = suavizar(ponta, ponta + 0.06, y), lado = suavizar(0.5, 0.45, Math.abs(x));
    const tom = hash(c, l), gr = fbm(u * 24, v * 24, 3, 24);
    const h = dentro * lado * (1 - y * 0.6) + gr * 0.1;
    return cinza(h, limitar(0.3 + dentro * lado * (0.34 + tom * 0.24 - y * 0.16) + (gr - 0.5) * 0.2), tom);
  }, n / 110, 2.4);
}

function madeira(n) {
  return gerar(n, (u, v) => {
    const K = 5, f = v * K, p = Math.floor(f), d = Math.min(f % 1, 1 - (f % 1));
    const j = hash(p, 2), junta = Math.min(Math.abs(u - j), 1 - Math.abs(u - j)), g = fbm(u * 6 + p * 9, v * 64, 3, 0);
    // o veio se repete na horizontal
    const veio = ruido(u * 5 + Math.floor(p) * 5, v * 60, 0) * (1 - u) + ruido((u - 1) * 5 + p * 5, v * 60, 0) * u;
    const b = suavizar(0.01, 0.07, d) * suavizar(0.001, 0.007, junta), t = 0.36 + b * (0.24 + hash(p, 7) * 0.16) + (veio - 0.5) * 0.24 + (g - 0.5) * 0.1;
    return [b * 0.7 + veio * 0.25, limitar(t * 1.03), limitar(t), limitar(t * 0.95)];
  }, n / 110, 1.6);
}

function chao(n) {
  return gerar(n, (u, v) => {
    const g = fbm(u * 8, v * 8, 5, 8), f = ruido(u * 90, v * 90, 90), m = fbm(u * 20 + 5, v * 20, 3, 20);
    const t = 0.52 + (g - 0.5) * 0.3 + (f - 0.5) * 0.2 + (m - 0.5) * 0.2;
    return [g * 0.6 + f * 0.25 + m * 0.3, limitar(t * 1.02), limitar(t), limitar(t * 0.94)];
  }, n / 160, 5);
}

const tela = (l, a) => { const c = document.createElement('canvas'); c.width = l; c.height = a; return [c, c.getContext('2d')]; };
export const deTela = (c) => { const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t; };

export const CAMINHOS = {
  lobo: 'M50 98 40 90 36 76 24 72 26 64 10 58 16 48 6 36 14 30 14 2 34 20 42 30 50 27 58 30 66 20 86 2 86 30 94 36 84 48 90 58 74 64 76 72 64 76 60 90ZM30 44 45 55 42 60 32 53ZM70 44 55 55 58 60 68 53ZM43 80 50 88 57 80 50 76Z',
  coroa: 'M10 82 4 30 28 52 50 14 72 52 96 30 90 82ZM12 88H88V96H12Z',
};

/** Emblema em tela 2D, compartilhado por bandeiras, escudo e capa. */
export function desenharEmblema(x, nome, cx, cy, tam, cor) {
  x.save(); x.translate(cx - tam / 2, cy - tam / 2); x.scale(tam / 100, tam / 100); x.fillStyle = cor; x.fill(new Path2D(CAMINHOS[nome]), 'evenodd'); x.restore();
}

function trama(x, l, a, f) {
  for (let i = 0; i < 2600; i++) { x.fillStyle = `rgba(${Math.random() > 0.5 ? '255,220,200' : '10,0,20'},${f * Math.random()})`; x.fillRect(Math.random() * l, Math.random() * a, 1 + Math.random() * 2, 6 + Math.random() * 26); }
}

/** Estandarte: tecido com borda dourada e emblema. */
export function estandarte(emblema = 'coroa') {
  const [c, x] = tela(256, 512), g = x.createLinearGradient(0, 0, 0, 512);
  g.addColorStop(0, '#e8e8e8'); g.addColorStop(1, '#a8a0a8'); x.fillStyle = g; x.fillRect(0, 0, 256, 512);
  trama(x, 256, 512, 0.1);
  x.fillStyle = '#ffce6a'; x.fillRect(12, 0, 9, 512); x.fillRect(235, 0, 9, 512); x.fillRect(0, 24, 256, 9);
  desenharEmblema(x, emblema, 128, 215, 150, '#ffd98a');
  x.strokeStyle = '#ffd98a'; x.lineWidth = 6; x.beginPath(); x.moveTo(60, 330); x.lineTo(128, 372); x.lineTo(196, 330); x.stroke();
  return deTela(c);
}

/** Capa do campeão. `cor` e `claro` vêm da loja do mercador. */
export function capaTextura(cor, claro, emblema) {
  const [c, x] = tela(384, 512), g = x.createLinearGradient(0, 0, 0, 512);
  g.addColorStop(0, claro); g.addColorStop(0.35, cor); g.addColorStop(1, '#0c060c'); x.fillStyle = cor; x.fillRect(0, 0, 384, 512);
  x.globalAlpha = 0.55; x.fillStyle = g; x.fillRect(0, 0, 384, 512); x.globalAlpha = 1;
  trama(x, 384, 512, 0.07);
  x.fillStyle = 'rgba(255,214,130,.75)'; x.fillRect(10, 0, 5, 512); x.fillRect(369, 0, 5, 512); x.fillRect(0, 492, 384, 5);
  desenharEmblema(x, emblema, 192, 205, 176, 'rgba(236,226,220,.92)');
  return deTela(c);
}

/** Folha de pergaminho do quadro de desafios. */
export function pergaminhos() {
  const [c, x] = tela(256, 256); x.fillStyle = '#e6cf9f'; x.fillRect(0, 0, 256, 256);
  const g = x.createRadialGradient(128, 128, 40, 128, 128, 190); g.addColorStop(0, 'rgba(255,240,200,.5)'); g.addColorStop(1, 'rgba(110,60,20,.55)'); x.fillStyle = g; x.fillRect(0, 0, 256, 256);
  x.fillStyle = '#4a2a18'; x.fillRect(44, 34, 168, 12); for (let i = 0; i < 6; i++) x.fillRect(34, 150 + i * 14, 120 + ((i * 53) % 66), 4);
  desenharEmblema(x, 'lobo', 128, 98, 78, '#7a1d1a');
  return deTela(c);
}

/** Mancha radial suave: halos de luz, sombras de contato e partículas. */
export function mancha() {
  const [c, x] = tela(128, 128), g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.25, 'rgba(255,255,255,.5)'); g.addColorStop(0.6, 'rgba(255,255,255,.12)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, 128, 128);
  return deTela(c);
}

export async function criarTexturas(n, passo) {
  const t = {};
  const lista = [['muro', () => alvenaria(8, 5, 4, n)], ['laje', () => lajes(n)], ['telha', () => telhas(n / 2)], ['madeira', () => madeira(n / 2)], ['chao', () => chao(n / 2)]];
  for (const [nome, fn] of lista) { t[nome] = fn(); await passo(); }
  t.estandarte = estandarte(); t.pergaminho = pergaminhos(); t.mancha = mancha();
  return t;
}
