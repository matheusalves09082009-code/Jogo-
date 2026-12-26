// O grupo: quem ataca agora, onde cada um fica em volta do herói e por onde andar sem trombar.
import * as T from 'three';
import { Inimigo, preparar } from './inimigo.js';
import { Projeteis } from '../combate/projeteis.js';
import { TAU, difAngulo, limitar } from '../nucleo/util.js';

const _p = new T.Vector3(), _a = new T.Vector3(), _b = new T.Vector3(), _d = new T.Vector3(), LEQUE = [0, 0.55, -0.55, 1.1, -1.1, 1.7, -1.7, 2.5, -2.5];

export class Bando {
  constructor(jogo, fx, matsPers, tex) { this.j = jogo; this.cena = jogo.lobby.cena; this.mundo = jogo.lobby.mundo; this.fx = fx; this.audio = jogo.audio; this.tex = tex; this.tiros = new Projeteis(this.cena, matsPers, fx); this.vivos = []; this.reserva = {}; this.centro = { x: 0, z: 0, r: 17.4 }; this.furia = false; this.calma = 1; this.ult = 0; this.tv = 0; this.t = 0; this.aoCair = null; this.vozT = 0; }
  /** Deixa pronta na reserva mais uma criatura do tipo, se faltar. */
  preparar(tipo, n) { const r = (this.reserva[tipo] ??= []), l = this.vivos.filter((i) => i.tipo === tipo).length; preparar(tipo); if (r.length + l < n) r.push(new Inimigo(tipo, this, this.tex)); }
  criar(tipo, x, z, rumo, atraso) { if (!this.vivos.length) this.barulho = 0; const i = (this.reserva[tipo] ??= []).pop() || new Inimigo(tipo, this, this.tex); i.surgir(x, z, rumo, atraso); this.vivos.push(i); this.j.combate.alvos.push(i); this.j.hud.combate.vigiar(i); return i; }
  /** Tira de cena os que já sumiram e guarda para reaproveitar. */
  recolher() { for (let k = this.vivos.length - 1; k >= 0; k--) { const i = this.vivos[k]; if (!i.morreu) continue; this.vivos.splice(k, 1); const a = this.j.combate.alvos, n = a.indexOf(i); if (n >= 0) a.splice(n, 1); this.j.hud.combate.largar(i); (this.reserva[i.tipo] ??= []).push(i); } }
  dissolver() { for (const i of this.vivos) i.dissolver(); this.tiros.limpar(); }
  caiu(i) { this.aoCair?.(i); }

  /** Um viu, os de perto ficam sabendo. */
  avisar(i) { this.barulho ||= this.t; for (const o of this.vivos) if (o !== i && !o.ciente && Math.hypot(o.pos.x - i.pos.x, o.pos.z - i.pos.z) < 11) { o.ciente = true; o.espera += Math.random() * 0.8; } }

  /** Vagas de ataque: no máximo dois de perto e dois de longe, com intervalo entre um golpe e outro. */
  vez(i, a) {
    const C = this.j.combate; if (this.t - this.ult < (this.vivos.length > 3 ? 0.45 : 0.3) || C.estado === 'dor' || C.semDano < 0.6 || !C.vivo) return false; let perto = 0, longe = 0; for (const o of this.vivos) if (o.estado === 'ataque') o.at.distante ? longe++ : perto++;
    if (a.distante ? longe >= 2 : perto >= 2) return false; if (a.forte && this.vivos.some((o) => o.estado === 'ataque' && o.at.forte)) return false;
    const c = this.j.cam.cam, fora = _a.copy(i.pos).setY(i.pos.y + 1).project(c); if ((Math.abs(fora.x) > 1 || fora.z > 1) && (perto || Math.random() > 0.35)) { i.espera = 0.35; return false; } // fora da tela ataca menos
    this.ult = this.t; return true;
  }

  /** Divide o entorno do herói em lugares: rápidos preferem as costas, os outros ficam onde estão. */
  vagas(h, rumo) {
    const l = this.vivos.filter((i) => i.vivo && i.ciente), n = l.length; if (!n) return; const min = Math.min(1.15, (TAU / n) * 0.8);
    for (const i of l) { const ang = Math.atan2(i.pos.x - h.x, i.pos.z - h.z); i.aSo = ang; if ((i.tipo === 'goblin' || i.tipo === 'lobo') && n > 1) { const c = difAngulo(ang, rumo + Math.PI + i.lado * 0.7); i.aSo = ang + limitar(c, -1.1, 1.1); } else i.aSo += Math.sin(i.ruidoA * 0.3) * 0.25 * i.lado; }
    for (let k = 0; k < 5; k++) for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) { const A = l[a], B = l[b], m = A.d.longe !== B.d.longe ? min * 0.5 : min, d = difAngulo(A.aSo, B.aSo); if (Math.abs(d) < m) { const e = ((m - Math.abs(d)) / 2) * (d >= 0 ? 1 : -1); A.aSo -= e; B.aSo += e; } }
    for (const i of l) i.vaga = i.aSo;
  }

  /** Escolhe a direção livre que mais aproxima do destino, afastando dos companheiros. */
  rota(i, q, x) {
    const p = i.pos, dx = q.x - p.x, dz = q.z - p.z, l = Math.hypot(dx, dz); if (l < 0.05) return i.dir.set(0, 0); const base = Math.atan2(dx, dz); let sx = 0, sz = 0;
    for (const o of this.vivos) { if (o === i || !o.vivo) continue; const ex = p.x - o.pos.x, ez = p.z - o.pos.z, d = Math.hypot(ex, ez), m = i.raio + o.raio + 0.95; if (d < m && d > 0.01) { const f = ((m - d) / m) * 1.6; sx += (ex / d) * f; sz += (ez / d) * f; } }
    let m = -9, bx = 0, bz = 0; for (const g of LEQUE) { const a = base + g, ux = Math.sin(a), uz = Math.cos(a), olha = Math.min(l, 1.0) + 0.15; let n = Math.cos(g) + (ux * sx + uz * sz) + (ux * i.dir.x + uz * i.dir.y) * 0.18; for (const k of [olha * 0.5, olha + 0.35]) { _p.set(p.x + ux * k, p.y, p.z + uz * k); const ox = _p.x, oz = _p.z; if (this.mundo.resolver(_p, i.raio)) n -= Math.min(1.6, Math.hypot(_p.x - ox, _p.z - oz) * 3.2); } const hx = x.heroi.x - p.x, hz = x.heroi.z - p.z, hd = Math.hypot(hx, hz); if (hd < i.d.anel * 0.75 && l > hd * 0.6 && (ux * hx + uz * hz) / hd > 0.75) n -= 0.5; if (n > m) { m = n; bx = ux; bz = uz; } if (g === 0 && n > 0.98) break; }
    const k = Math.hypot(bx + sx * 0.6, bz + sz * 0.6) || 1; i.dir.set((bx + sx * 0.6) / k, (bz + sz * 0.6) / k);
  }
  conter(p, r) { const c = this.centro, d = Math.hypot(p.x - c.x, p.z - c.z), m = c.r - r; if (d > m) { p.x = c.x + ((p.x - c.x) / d) * m; p.z = c.z + ((p.z - c.z) / d) * m; } }
  /** Ponto livre perto de um anel em volta de `h`, dentro do limite. */
  lugar(h, raio, ang, r) { for (let k = 0; k < 16; k++) { const a = ang + (k % 2 ? 1 : -1) * k * 0.35, R = raio * (1 - (k >> 2) * 0.12); _p.set(h.x + Math.sin(a) * R, 0, h.z + Math.cos(a) * R); if (Math.hypot(_p.x - this.centro.x, _p.z - this.centro.z) > this.centro.r - 1) continue; _p.y = this.mundo.altura(_p.x, _p.z); if (!this.mundo.resolver(_p, r + 0.2)) return { x: _p.x, z: _p.z }; } return { x: h.x, z: h.z + 3 }; }

  /** Roda antes dos alvos em cada quadro. */
  atualizar(dt, x) {
    this.t += dt; if ((this.tv -= dt) < 0) { this.tv = 0.3; this.vagas(x.heroi, this.j.rumo); } this.calma = this.vivos.length > 4 ? 1.35 : this.vivos.length > 2 ? 1.1 : 0.85; const l = this.vivos;
    // corpos não se atravessam: entre si e com o herói (a esquiva passa)
    for (let a = 0; a < l.length; a++) { const A = l[a]; if (!A.vivo || A.estado === 'some') continue; for (let b = a + 1; b < l.length; b++) { const B = l[b]; if (!B.vivo || B.estado === 'some') continue; const dx = B.pos.x - A.pos.x, dz = B.pos.z - A.pos.z, d = Math.hypot(dx, dz) || 0.01, m = A.raio + B.raio; if (d < m) { const e = (m - d) * 0.5, s = A.d.massa + B.d.massa; A.pos.x -= (dx / d) * e * 2 * (B.d.massa / s); A.pos.z -= (dz / d) * e * 2 * (B.d.massa / s); B.pos.x += (dx / d) * e * 2 * (A.d.massa / s); B.pos.z += (dz / d) * e * 2 * (A.d.massa / s); } }
      const h = x.heroi, dx = h.x - A.pos.x, dz = h.z - A.pos.z, d = Math.hypot(dx, dz) || 0.01, m = A.raio + 0.34; if (d < m && this.j.combate.estado !== 'esquiva' && x.vivo) { const e = m - d, k = limitar(1 / (1 + A.d.massa), 0.2, 0.8); A.pos.x -= (dx / d) * e * k; A.pos.z -= (dz / d) * e * k; h.x += (dx / d) * e * (1 - k); h.z += (dz / d) * e * (1 - k); this.mundo.resolver(h, 0.38); this.conter(h, 0.38); } }
    this.tiros.atualizar(dt, { ...x, devolver: (a, dano, dir) => { const r = a.receber({ dano: Math.round(dano), dir: { x: dir.x, z: dir.z }, empurra: 3, atordoa: 0.9, quebra: true, magia: true }); if (r) { this.j.hud.combate.numero(a.centro(_a), r.dano, 'critico'); this.fx.faiscas(_a, _d.copy(dir), { n: 16, cor: 0x9fd8ff, forca: 6 }); this.audio.acerto(r.metal, 0.9); this.j.hud.combate.titulo('Devolvido', 'bom'); } } }, l); this.recolher();
  }

  /* ---------- efeitos e vozes ---------- */
  fenda(i) { const c = i.d.brasa; this.fx.onda(i.pos, i.raio * 4, 0.9, c); this.fx.rachar(i.pos, i.raio * 4.2, 1.6, c); this.fx.poeira(i.pos, { n: 8, r: i.raio, forca: 1.6, tam: 0.9, cor: 0x6a5a80 }); for (let k = 0; k < 10; k++) { const a = Math.random() * TAU; this.fx.p.soltar(_a.set(i.pos.x + Math.sin(a) * i.raio, i.pos.y + 0.1, i.pos.z + Math.cos(a) * i.raio), _b.set(0, 2 + Math.random() * 2, 0), c, 0.09, 0.8, { grav: -0.5 }); } this.audio.surgir(); }
  /** Fio de luz do espectro até o aliado protegido. */
  elo(a, b) { a.centro(_a); b.centro(_b); for (let k = 0; k <= 14; k++) { _d.lerpVectors(_a, _b, k / 14); _d.y += Math.sin((k / 14) * Math.PI) * 0.7; this.fx.p.soltar(_d, _p.set(0, 0.25, 0), 0x5fe8d8, 0.3, 0.45 + k * 0.03, { forma: 1 }); } this.fx.onda(b.pos, 1.4, 0.5, 0x4fe0d0); this.audio.protecao(); }
  voz(i, que, forte) { if (que !== 'morte' && this.t - this.vozT < 0.16) return; this.vozT = this.t; const d = Math.hypot(i.pos.x - this.j.pos.x, i.pos.z - this.j.pos.z); this.audio.criatura(i.d.voz, que, limitar(1.15 - d / 20, 0.15, 1), forte); }
  somAtaque(a) { const A = this.audio; a.som === 'arco' ? A.arco() : a.som === 'magia' ? A.magia() : a.som === 'mordida' || a.som === 'rosnado' ? A.balanco('leve', 0.8) : A.balanco(a.som, 0.8); }
}
