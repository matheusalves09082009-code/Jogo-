// Colisão analítica: círculos e caixas giradas com altura. Barata e previsível no celular.
import * as T from 'three';
import { suavizar, limitar } from './util.js';

export class Mundo {
  constructor() { this.circulos = []; this.caixas = []; this.degraus = []; this.rampas = []; this._v = new T.Vector3(); }

  circulo(m, x, z, r, topo = 9, cam = topo > 2.6) {
    const v = new T.Vector3(x, 0, z).applyMatrix4(m); const c = { x: v.x, z: v.z, r, base: v.y, topo: v.y + topo, cam }; this.circulos.push(c); return c;
  }
  caixa(m, x, z, hx, hz, topo = 9, ang = 0, cam = topo > 2.6, base = 0) {
    const v = new T.Vector3(x, 0, z).applyMatrix4(m), d = new T.Vector3(Math.cos(ang), 0, -Math.sin(ang)).transformDirection(m);
    this.caixas.push({ x: v.x, z: v.z, hx, hz, c: d.x, s: d.z, base: v.y + base, topo: v.y + topo, cam });
  }
  /** Plataforma redonda com borda em rampa suave (os degraus visuais ficam por cima). */
  degrau(m, x, z, r0, r1, h) { const v = new T.Vector3(x, 0, z).applyMatrix4(m); this.degraus.push({ x: v.x, z: v.z, r0, r1, h }); }
  /** Região retangular alinhada aos eixos: altura h constante ou rampa em z de z0 (0) até z1 (h). */
  rampa(x0, x1, z0, z1, h, plana = false) { this.rampas.push({ x0, x1, z0, z1, h, plana }); }

  altura(x, z) {
    let y = 0;
    for (const d of this.degraus) { const r = Math.hypot(x - d.x, z - d.z); if (r < d.r1) y = Math.max(y, d.h * suavizar(d.r1, d.r0, r)); }
    for (const r of this.rampas) if (x > r.x0 && x < r.x1 && z <= Math.max(r.z0, r.z1) && z >= Math.min(r.z0, r.z1)) y = Math.max(y, r.plana ? r.h : r.h * limitar((z - r.z0) / (r.z1 - r.z0)));
    return y;
  }

  /** Empurra a posição para fora dos obstáculos; devolve true se encostou em algo. */
  resolver(p, r) {
    let bateu = false;
    for (let it = 0; it < 3; it++) {
      for (const c of this.circulos) {
        if (p.y + 0.55 > c.topo || p.y + 1.7 < c.base) continue;
        const dx = p.x - c.x, dz = p.z - c.z, m = r + c.r, d2 = dx * dx + dz * dz;
        if (d2 < m * m) { const d = Math.sqrt(d2) || 1e-4; p.x = c.x + (dx / d) * m; p.z = c.z + (dz / d) * m; bateu = true; }
      }
      for (const b of this.caixas) {
        if (p.y + 0.55 > b.topo || p.y + 1.7 < b.base) continue;
        const dx = p.x - b.x, dz = p.z - b.z, lx = dx * b.c + dz * b.s, lz = -dx * b.s + dz * b.c;
        const qx = limitar(lx, -b.hx, b.hx), qz = limitar(lz, -b.hz, b.hz); let ex = lx - qx, ez = lz - qz; const d = Math.hypot(ex, ez);
        if (d >= r) continue;
        let nx = lx, nz = lz;
        if (d > 1e-4) { nx = qx + (ex / d) * r; nz = qz + (ez / d) * r; }
        else if (b.hx - Math.abs(lx) < b.hz - Math.abs(lz)) nx = Math.sign(lx || 1) * (b.hx + r); else nz = Math.sign(lz || 1) * (b.hz + r);
        p.x = b.x + nx * b.c - nz * b.s; p.z = b.z + nx * b.s + nz * b.c; bateu = true;
      }
    }
    return bateu;
  }

  /** Fração livre (0..1) do segmento a→b para uma câmera de raio `r`. */
  livre(a, b, r = 0.35) {
    let t = 1; const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z;
    const emY = (k, o) => { const y = a.y + dy * k; return y < o.topo + r && y > o.base - r; };
    for (const c of this.circulos) {
      if (!c.cam) continue;
      const fx = a.x - c.x, fz = a.z - c.z, R = c.r + r, A = dx * dx + dz * dz, B = 2 * (fx * dx + fz * dz), C = fx * fx + fz * fz - R * R;
      if (C < 0 || A < 1e-6) continue;
      const D = B * B - 4 * A * C; if (D < 0) continue;
      const k = (-B - Math.sqrt(D)) / (2 * A); if (k > 0 && k < t && emY(k, c)) t = k;
    }
    for (const q of this.caixas) {
      if (!q.cam) continue;
      const ox = (a.x - q.x) * q.c + (a.z - q.z) * q.s, oz = -(a.x - q.x) * q.s + (a.z - q.z) * q.c, vx = dx * q.c + dz * q.s, vz = -dx * q.s + dz * q.c;
      let e = 0, s = 1, ok = true;
      for (const [o, v, lo, hi] of [[ox, vx, -q.hx - r, q.hx + r], [oz, vz, -q.hz - r, q.hz + r], [a.y, dy, q.base - r, q.topo + r]]) {
        if (Math.abs(v) < 1e-6) { if (o < lo || o > hi) ok = false; continue; }
        let k0 = (lo - o) / v, k1 = (hi - o) / v; if (k0 > k1) [k0, k1] = [k1, k0];
        e = Math.max(e, k0); s = Math.min(s, k1);
      }
      if (ok && e < s && e > 0 && e < t) t = e;
    }
    return t;
  }
}
