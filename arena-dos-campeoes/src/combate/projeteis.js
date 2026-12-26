// Flechas e orbes: memória fixa, voo em linha (o orbe corrige pouco a rota) e colisão com o herói e o cenário.
// Aparar no tempo certo devolve o projétil a quem atirou.
import * as T from 'three';
import { flecha } from '../inimigos/modelos.js';
import { difAngulo, limitar } from '../nucleo/util.js';

const _v = new T.Vector3(), _d = new T.Vector3(), _p = new T.Vector3(), PARADO = new T.Vector3();
export class Projeteis {
  constructor(cena, mats, fx) {
    this.fx = fx; this.l = []; const base = flecha(mats), novo = (o, tipo) => { o.visible = false; cena.add(o); this.l.push({ o, tipo, on: false, p: new T.Vector3(), v: new T.Vector3(), t: 0 }); };
    for (let i = 0; i < 8; i++) novo(base.clone(), 'flecha'); const g = new T.IcosahedronGeometry(0.13, 1), m = new T.MeshBasicMaterial({ color: new T.Color(0x9ff8ea).multiplyScalar(1.7), toneMapped: false }), halo = new T.MeshBasicMaterial({ color: 0x1f9c90, transparent: true, opacity: 0.5, blending: T.AdditiveBlending, depthWrite: false });
    for (let i = 0; i < 9; i++) { const o = new T.Group(); o.add(new T.Mesh(g, m)); const h = new T.Mesh(g, halo); h.scale.setScalar(2); o.add(h); novo(o, 'orbe'); }
  }
  soltar(tipo, de, dir, { vel, dano, dono, vida = 2.6, curva = 0 }) { const q = this.l.find((x) => x.tipo === tipo && !x.on); if (!q) return; q.on = true; q.p.copy(de); q.v.copy(dir).normalize().multiplyScalar(vel); q.vel = vel; q.dano = dano; q.dono = dono; q.t = 0; q.vida = vida; q.curva = curva; q.volta = false; q.preso = 0; q.passou = false; q.o.visible = true; q.o.scale.setScalar(1); this.por(q); }
  por(q) { q.o.position.copy(q.p); if (q.tipo === 'flecha') { _v.copy(q.p).add(q.v); q.o.lookAt(_v); } }
  limpar() { for (const q of this.l) { q.on = false; q.o.visible = false; } }
  fim(q) { if (q.tipo === 'orbe') { this.fx.faiscas(q.p, PARADO, { n: 9, cor: 0x5fe8d8, forca: 3, tam: 0.06, brilho: 0.9 }); } q.on = false; q.o.visible = false; }
  atualizar(dt, x, vivos) {
    for (const q of this.l) {
      if (!q.on) continue; q.t += dt; if (q.preso) { if (q.t > q.preso) { q.o.scale.setScalar(Math.max(0.01, 1 - (q.t - q.preso) * 4)); if (q.t > q.preso + 0.25) this.fim(q); } continue; }
      if (q.t > q.vida) { this.fim(q); continue; } const h = x.heroi;
      if (q.curva && !q.volta && !q.passou) { const a = Math.atan2(q.v.x, q.v.z), g = limitar(difAngulo(a, Math.atan2(h.x - q.p.x, h.z - q.p.z)), -q.curva * dt, q.curva * dt), c = Math.cos(g), s = Math.sin(g), vx = q.v.x; q.v.x = vx * c + q.v.z * s; q.v.z = -vx * s + q.v.z * c; q.v.y += (h.y + 1.1 - q.p.y) * 3 * dt; q.v.setLength(q.vel); }
      const n = Math.max(1, Math.ceil((q.vel * dt) / 0.25)); for (let i = 0; i < n && q.on && !q.preso; i++) {
        q.p.addScaledVector(q.v, dt / n);
        if (q.volta) { for (const a of vivos) if (a.vivo && Math.hypot(a.pos.x - q.p.x, a.pos.z - q.p.z) < a.raio + 0.25 && q.p.y < a.pos.y + a.altura + 0.3) { _d.copy(q.v).normalize(); x.devolver(a, q.dano * 3, _d); this.fim(q); break; } }
        else if (!q.passou && x.vivo && Math.hypot(h.x - q.p.x, h.z - q.p.z) < 0.46 && q.p.y > h.y && q.p.y < h.y + 1.95) {
          _d.copy(q.v).normalize(); const r = x.ferir(q.dano, { pos: _p.copy(q.p).addScaledVector(_d, -2).clone(), pausa: 0 }, {});
          if (r === 'esquivou' || r === 'nada') q.passou = true; else if (r === 'aparou') { const a = q.dono?.vivo ? q.dono : null; a ? a.centro(_v).sub(q.p) : _v.copy(q.v).negate(); q.v.copy(_v).setLength((q.vel *= 1.5)); q.volta = true; q.t = 0; } else this.fim(q);
        }
        if (!q.on) break; const ch = x.mundo.altura(q.p.x, q.p.z), t = _p.set(q.p.x, q.p.y - 0.55, q.p.z); if (q.p.y < ch + 0.05 || x.mundo.resolver(t, 0.04)) { if (q.tipo === 'orbe') this.fim(q); else { q.preso = q.t + 1.4; this.fx.faiscas(q.p, _d.copy(q.v).normalize().negate(), { n: 4, forca: 2.4, tam: 0.05, brilho: 0.4 }); } }
      }
      if (!q.on) continue; this.por(q); if (q.tipo === 'orbe') { q.rasto = (q.rasto || 0) - dt; if (q.rasto <= 0) { q.rasto = 0.035; this.fx.p.soltar(q.p, _d.set((Math.random() - 0.5) * 0.6, (Math.random() - 0.5) * 0.6, (Math.random() - 0.5) * 0.6), 0x2fc8b8, 0.32, 0.4, { forma: 1 }); } } else if (q.vel > 5 && Math.random() < 0.5) this.fx.p.soltar(q.p, _d.copy(q.v).multiplyScalar(0.15), q.volta ? 0x9fd8ff : 0xffe0b0, 0.07, 0.16);
    }
  }
}
