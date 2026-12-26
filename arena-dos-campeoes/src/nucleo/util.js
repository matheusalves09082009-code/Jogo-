// Funções matemáticas pequenas usadas por todos os sistemas.
export const TAU = Math.PI * 2;
export const RAD = Math.PI / 180;
export const limitar = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const misturar = (a, b, t) => a + (b - a) * t;
export const suavizar = (a, b, v) => { const t = limitar((v - a) / (b - a)); return t * t * (3 - 2 * t); };

// Aproximação exponencial independente da taxa de quadros.
export const aproximar = (atual, alvo, rigidez, dt) => alvo + (atual - alvo) * Math.exp(-rigidez * dt);

export function difAngulo(de, para) {
  let d = (para - de) % TAU;
  if (d > Math.PI) d -= TAU;
  if (d < -Math.PI) d += TAU;
  return d;
}

// Gerador determinístico: o cenário nasce igual em todos os aparelhos.
export function semente(s) {
  return () => {
    s |= 0; s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const hash = (x, y) => {
  let h = Math.imul(x, 374761393) + Math.imul(y, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
export { hash };

// Ruído de valor. Com `per` > 0 ele se repete sem emendas (para texturas).
export function ruido(x, y, per = 0) {
  const xi = Math.floor(x), yi = Math.floor(y);
  let fx = x - xi, fy = y - yi;
  fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
  const m = per ? (n) => ((n % per) + per) % per : (n) => n;
  const a = hash(m(xi), m(yi)), b = hash(m(xi + 1), m(yi));
  const c = hash(m(xi), m(yi + 1)), d = hash(m(xi + 1), m(yi + 1));
  return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
}

export function fbm(x, y, oit = 4, per = 0) {
  let s = 0, a = 0.5, f = 1, t = 0;
  for (let i = 0; i < oit; i++) { s += a * ruido(x * f, y * f, per * f); t += a; a *= 0.5; f *= 2; }
  return s / t;
}

export const respirar = () => new Promise((r) => setTimeout(r, 0));
