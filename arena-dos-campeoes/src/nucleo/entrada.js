// Toque, mouse e teclado convertidos nos mesmos comandos.
import { limitar } from './util.js';

export class Entrada {
  constructor(area, manche, cfg) {
    this.cfg = cfg; this.x = 0; this.y = 0; this.dx = 0; this.dy = 0; this.zoom = 1; this.ativo = false; this.teclas = new Set(); this.acoes = {}; this.guarda = false; this.escudoMouse = false; this.clicar = null;
    this.manche = manche; this.pino = manche.firstElementChild; this.idM = null; this.cam = new Map(); this.pinca = 0;
    area.addEventListener('pointerdown', (e) => this.desce(e)); addEventListener('pointermove', (e) => this.move(e)); for (const n of ['pointerup', 'pointercancel']) addEventListener(n, (e) => this.sobe(e));
    area.addEventListener('wheel', (e) => { e.preventDefault(); if (this.ativo) this.zoom *= 1 + e.deltaY * 0.001; }, { passive: false }); area.addEventListener('contextmenu', (e) => e.preventDefault());
    addEventListener('keydown', (e) => { if (e.target.matches?.('input')) return; const k = e.key.toLowerCase(); if (/^(arrow|\s)/.test(k)) e.preventDefault(); if (!e.repeat) { this.teclas.add(k); this.acoes[k]?.(); } });
    addEventListener('keyup', (e) => this.teclas.delete(e.key.toLowerCase())); addEventListener('blur', () => this.soltar());
  }
  soltar() { this.guarda = this.escudoMouse = false; this.teclas.clear(); this.idM = null; this.cam.clear(); this.x = this.y = this.mx = this.my = 0; this.manche.classList.remove('ativo'); this.pino.style.transform = ''; }
  desce(e) {
    if (!this.ativo) return; if (e.button === 2) { this.escudoMouse = true; return; } this.inicio = e.pointerType === 'mouse' ? [e.clientX, e.clientY, performance.now()] : null; const esq = this.cfg().canhoto ? e.clientX > innerWidth * 0.55 : e.clientX < innerWidth * 0.45;
    if (e.pointerType !== 'mouse' && esq && this.idM === null && e.clientY > innerHeight * 0.25) {
      this.idM = e.pointerId; const r = this.raio(); this.ox = limitar(e.clientX, r, innerWidth - r); this.oy = limitar(e.clientY, r, innerHeight - r); this.manche.style.left = this.ox + 'px'; this.manche.style.top = this.oy + 'px'; this.manche.classList.add('ativo'); this.move(e);
    } else { this.cam.set(e.pointerId, [e.clientX, e.clientY]); this.pinca = 0; }
  }
  raio() { return 62 * this.cfg().escala; }
  move(e) {
    if (e.pointerId === this.idM) { let x = e.clientX - this.ox, y = e.clientY - this.oy; const r = this.raio(), d = Math.hypot(x, y); if (d > r) { x *= r / d; y *= r / d; } this.pino.style.transform = `translate(${x}px,${y}px)`; const m = limitar((Math.min(d, r) / r - 0.12) / 0.88), k = m / (Math.min(d, r) / r || 1); this.mx = (x / r) * k; this.my = (y / r) * k; this.manche.classList.toggle('cheio', m > 0.72); return; }
    const c = this.cam.get(e.pointerId); if (!c) return; const s = this.cfg().sens * (e.pointerType === 'mouse' ? 0.0042 : 0.0062);
    if (this.cam.size === 1) { this.dx += (e.clientX - c[0]) * s; this.dy += (e.clientY - c[1]) * s * (this.cfg().inverter ? -1 : 1); }
    c[0] = e.clientX; c[1] = e.clientY;
    if (this.cam.size === 2) { const [a, b] = [...this.cam.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (this.pinca) this.zoom *= this.pinca / d; this.pinca = d; }
  }
  sobe(e) { if (e.button === 2) { this.escudoMouse = false; return; } if (this.inicio && this.cam.has(e.pointerId) && Math.hypot(e.clientX - this.inicio[0], e.clientY - this.inicio[1]) < 7 && performance.now() - this.inicio[2] < 260) this.clicar?.(); this.inicio = null; if (e.pointerId === this.idM) { this.idM = null; this.mx = this.my = 0; this.pino.style.transform = ''; this.manche.classList.remove('ativo', 'cheio'); } this.cam.delete(e.pointerId); this.pinca = 0; }
  /** Escudo erguido por botão, tecla L ou botão direito do mouse. */
  get defesa() { return this.guarda || this.escudoMouse || this.teclas.has('l'); }
  /** Lê e zera os acumulados do quadro. */
  ler() {
    const t = (...k) => k.some((n) => this.teclas.has(n)); let x = this.mx || 0, y = this.my || 0; const kx = (t('d', 'arrowright') ? 1 : 0) - (t('a', 'arrowleft') ? 1 : 0), ky = (t('s', 'arrowdown') ? 1 : 0) - (t('w', 'arrowup') ? 1 : 0);
    if (kx || ky) { const l = Math.hypot(kx, ky), f = t('shift') ? 0.45 : 1; x = (kx / l) * f; y = (ky / l) * f; }
    const r = { x, y, dx: this.dx + ((t('e') ? 0 : 0) + (t('z') ? -1 : 0) + (t('x') ? 1 : 0)) * 0.035, dy: this.dy, zoom: this.zoom }; this.dx = this.dy = 0; this.zoom = 1; return r;
  }
}
