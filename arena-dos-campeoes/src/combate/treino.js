// Alvos do pátio de treino. Todos cumprem o contrato de alvo que os inimigos da Fase 4 vão seguir:
//  pos, raio, altura, vivo, vida, max, centro(v), receber(golpe) -> { dano, metal, morreu }, atualizar(dt, ctx)
import * as T from 'three';
import { Lote, loft, bloco, tubo } from '../grafico/geometria.js';
import { an, COR } from '../lobby/construtor.js';
import { PATIO } from '../lobby/patio.js';
import { RAD, TAU, aproximar, difAngulo, limitar, semente, suavizar } from '../nucleo/util.js';

const PALHA = [0xe3bd72, 0xcfa560, 0xb98a48], _v = new T.Vector3(), _w = new T.Vector3();
const montar = (mats, fn) => { const l = new Lote(semente(9)); fn(l); return l.construir(mats, { setorizar: false }); };
const clonar = (mats, nomes) => Object.fromEntries(nomes.map((n) => [n, mats[n].clone()]));

class Alvo {
  constructor(mundo, p, raio, altura, max) { this.pos = p.clone(); this.raio = raio; this.altura = altura; this.max = this.vida = max; this.vivo = true; this.pausa = 0; this.luz = 0; this.colisor = mundo.circulo(new T.Matrix4(), p.x, p.z, raio, 2, false); this.grupo = new T.Group(); this.grupo.position.copy(p); this.visto = 0; }
  centro(v) { return v.set(this.pos.x, this.pos.y + this.altura * 0.62, this.pos.z); }
  piscar(dt) { this.luz = Math.max(0, this.luz - dt * 7); for (const k in this.mats) if (this.mats[k].userData.u) this.mats[k].userData.u.uLuz.value = this.luz * 0.4; }
}

/** Boneco de palha: mola no mourão. Balança com o golpe, tomba quando a vida acaba e volta sozinho. */
class Boneco extends Alvo {
  constructor(mundo, mats, { p, r }) {
    super(mundo, p, 0.42, 1.9, 130); this.nome = 'Boneco de palha'; this.mats = clonar(mats, ['pano', 'madeira', 'metal']); this.grupo.rotation.y = r;
    this.grupo.add(montar(mats, (k) => { for (const a of [0, Math.PI / 2]) k.add('madeira', bloco(1, 0.12, 0.14, 0.03), { p: [0, 0.07, 0], r: [0, a, 0], cor: COR.madeira }); k.add('metal', loft([an(0.1, 0.17), an(0.2, 0.14)], { lados: 9 }), { cor: 0x6a7288 }); }));
    this.haste = new T.Group(); this.haste.position.y = 0.16; this.torre = new T.Group(); this.haste.add(this.torre); this.grupo.add(this.haste);
    this.torre.add(montar(this.mats, (k) => {
      k.add('madeira', loft([an(0, 0.075), an(1.5, 0.07)], { lados: 7 }), { cor: COR.madeiraEsc, uv: { cil: 0.1 } }); k.add('madeira', bloco(1.35, 0.09, 0.09, 0.02), { p: [0, 1.2, 0], cor: COR.madeiraEsc });
      k.add('pano', loft([an(0.58, 0.15), an(0.72, 0.26), an(1.12, 0.31), an(1.36, 0.21), an(1.41, 0.09)], { lados: 11 }), { cor: 0xcfa560, ao: [0.4, 1.2, 0.3] }); for (const y of [0.78, 1.08]) k.add('pano', loft([an(y, 0.3), an(y + 0.05, 0.315)], { lados: 11, tampas: false }), { cor: 0x7a4a2c });
      k.add('pano', new T.CircleGeometry(0.15, 14), { p: [0, 0.98, 0.312], cor: 0xf2e6cf }); k.add('pano', new T.CircleGeometry(0.095, 12), { p: [0, 0.98, 0.318], cor: 0xb8303a }); k.add('pano', new T.CircleGeometry(0.04, 10), { p: [0, 0.98, 0.324], cor: 0xf2e6cf });
      for (const s of [-1, 1]) { k.add('pano', loft([an(-0.16, 0.05), an(0, 0.095), an(0.18, 0.05)], { lados: 7 }), { p: [s * 0.55, 1.2, 0], r: [0, 0, 1.57], cor: 0xcfa560 }); for (let i = 0; i < 5; i++) k.add('pano', loft([an(0, 0.012), an(0.2, 0.003)], { lados: 4 }), { p: [s * 0.68, 1.2, 0], r: [Math.sin(i * 2) * 0.5, 0, -s * 1.57 + Math.cos(i * 2) * 0.5], cor: PALHA[i % 3] }); }
      for (let i = 0; i < 12; i++) { const a = i * 0.524; k.add('pano', loft([an(0, 0.014), an(0.24, 0.004)], { lados: 4 }), { p: [Math.sin(a) * 0.17, 0.6, Math.cos(a) * 0.17], r: [Math.PI - Math.cos(a) * 0.35, 0, Math.sin(a) * 0.35], cor: PALHA[i % 3] }); }
    }));
    this.cabeca = new T.Group(); this.cabeca.position.y = 1.42; this.torre.add(this.cabeca); this.cabeca.add(montar(this.mats, (k) => { k.add('pano', loft([an(0.02, 0.1), an(0.14, 0.17), an(0.32, 0.17), an(0.44, 0.08)], { lados: 10 }), { cor: 0xd8b070 }); k.add('metal', loft([an(0.26, 0.2), an(0.37, 0.185), an(0.53, 0.05)], { lados: 11 }), { cor: 0x707a90 }); k.add('metal', loft([an(0.25, 0.225), an(0.28, 0.225)], { lados: 11 }), { cor: 0x8d97ac }); for (const s of [-1, 1]) k.add('madeira', bloco(0.05, 0.05, 0.02, 0.008), { p: [s * 0.065, 0.18, 0.165], r: [0, 0, 0.78], cor: 0x3a2418 }); }));
    this.x = this.z = this.vx = this.vz = this.g = this.vg = this.hx = this.hz = 0; this.caiu = 0;
  }
  receber(g) {
    if (!this.vivo) return null; const m = Math.min(this.vida, g.dano); this.vida -= m; this.luz = 1; this.visto = 4; const f = 1.6 + g.empurra * 0.85, a = -this.grupo.rotation.y, dx = g.dir.x * Math.cos(a) + g.dir.z * Math.sin(a), dz = -g.dir.x * Math.sin(a) + g.dir.z * Math.cos(a);
    this.vx += dz * f; this.vz -= dx * f; this.vg += (g.lado || 0) * f * 1.6; if (this.vida <= 0) { this.vivo = false; this.caiu = 3.2; this.qx = dz; this.qz = -dx; return { dano: g.dano, morreu: true }; } return { dano: g.dano };
  }
  atualizar(dt) {
    this.piscar(dt); this.visto = Math.max(0, this.visto - dt); if (this.pausa > 0) { this.pausa -= dt; this.torre.position.x = Math.sin(this.pausa * 160) * 0.025; return; } this.torre.position.x = 0;
    let ax = 0, az = 0; if (!this.vivo) { this.caiu -= dt; const k = this.caiu > 0.7 ? 1.38 : 0; ax = this.qx * k; az = this.qz * k; if (this.caiu <= 0) { this.vivo = true; this.vida = this.max; this.luz = 0.6; } }
    const n = Math.max(1, Math.ceil(dt / 0.012)), h = dt / n, K = this.vivo ? 95 : 42, D = this.vivo ? 5.2 : 6.5; for (let i = 0; i < n; i++) { this.vx += (K * (ax - this.x) - D * this.vx) * h; this.vz += (K * (az - this.z) - D * this.vz) * h; this.x = limitar(this.x + this.vx * h, -1.45, 1.45); this.z = limitar(this.z + this.vz * h, -1.45, 1.45); this.vg += (-70 * this.g - 3.4 * this.vg) * h; this.g += this.vg * h; }
    this.hx = aproximar(this.hx, this.x, 7, dt); this.hz = aproximar(this.hz, this.z, 7, dt); this.haste.rotation.set(this.x, 0, this.z); this.torre.rotation.y = this.g; this.cabeca.rotation.set((this.hx - this.x) * 0.9, 0, (this.hz - this.z) * 0.9);
  }
}

// Ataques do autômato: preparo (com aviso no chão), golpe e recuperação, em segundos.
const ATAQUES = {
  varre: { prep: 0.8, bate: 0.2, rec: 0.95, arco: 150 * RAD, raio: 2.75, dano: 15 },
  esmaga: { prep: 1.05, bate: 0.16, rec: 1.25, arco: 56 * RAD, raio: 3.2, dano: 28, forte: true },
};
const OLHO = { dormindo: 0x1c2436, atento: 0x59c8ff, prepara: 0xff3a1a, tonto: 0xffd23a, quebrado: 0x20140f };

/** Autômato de treino: acorda quando apanha, avisa cada golpe no chão e pode ser interrompido por golpes pesados. */
class Automato extends Alvo {
  constructor(mundo, mats, { p, r }) {
    super(mundo, p, 0.55, 2.15, 420); this.nome = 'Autômato de treino'; this.mundo = mundo; this.casa = p.clone(); this.metal = true; this.mats = clonar(mats, ['pano', 'madeira', 'metal']); this.mats.brilho = new T.MeshBasicMaterial({ color: OLHO.dormindo, toneMapped: false }); this.rumo = this.grupo.rotation.y = r; this.estado = 'dormindo'; this.t = 0; this.seq = 0; this.empurrao = new T.Vector3();
    const M = this.mats, novo = (pai, x, y, z) => { const g = new T.Group(); g.position.set(x, y, z); pai.add(g); return g; };
    this.grupo.add(montar(M, (k) => { k.add('metal', loft([an(0.14, 0.52), an(0.24, 0.54), an(0.3, 0.44)], { lados: 12 }), { cor: 0x5a6278 }); k.add('madeira', loft([an(0.28, 0.4), an(0.42, 0.3)], { lados: 12 }), { cor: COR.madeira }); for (let i = 0; i < 4; i++) { const a = i * 1.571 + 0.785; k.add('madeira', loft([an(-0.05, 0.15), an(0.05, 0.15)], { lados: 10 }), { p: [Math.sin(a) * 0.46, 0.15, Math.cos(a) * 0.46], r: [0, a, 1.571], cor: COR.madeiraEsc }); k.add('metal', loft([an(-0.065, 0.05), an(0.065, 0.05)], { lados: 8 }), { p: [Math.sin(a) * 0.46, 0.15, Math.cos(a) * 0.46], r: [0, a, 1.571], cor: COR.ouro }); } k.add('metal', loft([an(0.4, 0.12), an(0.62, 0.1), an(0.74, 0.16)], { lados: 10 }), { cor: 0x7d869c }); }));
    this.tronco = novo(this.grupo, 0, 0.74, 0); this.dorso = novo(this.tronco, 0, 0, 0);
    this.dorso.add(montar(M, (k) => {
      k.add('madeira', loft([an(0, 0.2), an(0.1, 0.29), an(0.42, 0.37), an(0.74, 0.34), an(0.86, 0.22)], { lados: 12 }), { cor: COR.madeira, uv: { cil: 0.35 } }); for (const [y, r] of [[0.12, 0.315], [0.56, 0.382]]) k.add('metal', loft([an(y, r), an(y + 0.07, r + 0.008)], { lados: 12 }), { cor: 0x5a6278 });
      k.add('metal', loft([an(0.8, 0.24), an(0.9, 0.2), an(0.94, 0.1)], { lados: 12 }), { cor: 0x7d869c }); k.add('metal', new T.OctahedronGeometry(0.1), { p: [0, 0.4, 0.37], s: [1, 1.3, 0.5], cor: COR.ouro }); for (const s of [-1, 1]) { k.add('metal', loft([an(-0.06, 0.16), an(0, 0.21), an(0.07, 0.17)], { lados: 11 }), { p: [s * 0.45, 0.7, 0], r: [0, 0, 1.571], cor: 0x8f9ab2 }); k.add('metal', new T.IcosahedronGeometry(0.05, 0), { p: [s * 0.55, 0.7, 0], cor: COR.ouro }); }
    }));
    this.cabeca = novo(this.dorso, 0, 0.94, 0); this.cabeca.add(montar(M, (k) => { k.add('metal', loft([an(0, 0.15), an(0.08, 0.185), an(0.26, 0.19), an(0.4, 0.13), an(0.46, 0.03)], { lados: 10 }), { cor: 0x8f9ab2 }); k.add('metal', bloco(0.045, 0.36, 0.05, 0.01), { p: [0, 0.18, 0.18], cor: COR.ouro }); k.add('metal', loft([an(0.06, 0.2), an(0.1, 0.2)], { lados: 10 }), { cor: 0x5a6278 }); k.add('pano', tubo([[0, 0.44, 0], [0, 0.6, -0.06], [0, 0.56, -0.24], [0, 0.4, -0.34]], [0.03, 0.06, 0.05, 0.01], 6), { cor: 0xa8242e }); }));
    this.olhos = new T.Group(); for (const s of [-1, 1]) { const o = new T.Mesh(new T.BoxGeometry(0.105, 0.032, 0.04), M.brilho); o.position.set(s * 0.082, 0.22, 0.165); o.rotation.y = s * 0.42; this.olhos.add(o); } this.cabeca.add(this.olhos);
    const braco = (s) => { const o = novo(this.dorso, s * 0.5, 0.7, 0); o.add(montar(M, (k) => { k.add('madeira', loft([an(-0.44, 0.06), an(0, 0.075)], { lados: 8 }), { cor: COR.madeiraEsc }); k.add('metal', new T.IcosahedronGeometry(0.09, 0), { p: [0, -0.46, 0], cor: 0x8f9ab2 }); })); const c = novo(o, 0, -0.46, 0); c.add(montar(M, (k) => { k.add('madeira', loft([an(-0.4, 0.055), an(0, 0.065)], { lados: 8 }), { cor: COR.madeiraEsc }); k.add('metal', loft([an(-0.46, 0.075), an(-0.34, 0.085)], { lados: 8 }), { cor: 0x7d869c }); })); return [o, c]; };
    [this.bd, this.cd] = braco(-1); [this.be, this.ce] = braco(1);
    this.cd.add(montar(M, (k) => { k.em(Lote.pos(0, -0.44, 0, 0, 1.571), () => { k.add('madeira', loft([an(-0.22, 0.035), an(0.75, 0.042)], { lados: 8 }), { cor: 0x6b4529 }); k.add('metal', loft([an(0.72, 0.08), an(0.8, 0.17), an(0.98, 0.19), an(1.1, 0.1), an(1.14, 0.02)], { lados: 8 }), { cor: 0x5a6278 }); for (let i = 0; i < 8; i++) { const a = i * 0.785; k.add('metal', loft([an(0, 0.036), an(0.13, 0.002)], { lados: 5 }), { p: [Math.sin(a) * 0.16, 0.9, Math.cos(a) * 0.16], r: [Math.PI / 2 * Math.cos(a), 0, -Math.PI / 2 * Math.sin(a)], cor: 0xc3cce0 }); } }); }));
    this.ce.add(montar(M, (k) => { k.em(Lote.pos(0.1, -0.2, 0, 0, 0, -1.571), () => { k.add('madeira', loft([an(-0.03, 0.4), an(0.03, 0.42), an(0.06, 0.36)], { lados: 14 }), { cor: COR.madeira }); k.add('metal', loft([an(-0.035, 0.43), an(0.04, 0.43)], { lados: 14, tampas: false }), { cor: 0x5a6278 }); k.add('metal', loft([an(0.05, 0.13), an(0.12, 0.09), an(0.15, 0.02)], { lados: 9 }), { cor: COR.ouro }); }); }));
    // pose: [giro da cintura, inclinação, braço direito x, z, cotovelo, braço esquerdo x, z, cotovelo, cabeça]
    this.pose = [0, 0.32, 0.1, 0.1, -0.2, 0.1, 0.1, -0.2, 0.5]; this.alvoPose = [...this.pose];
  }
  receber(g) {
    if (!this.vivo) return null; if (this.estado === 'dormindo') this.mudar('acordando'); const livre = this.estado === 'tonto', dano = Math.round(g.dano * (livre ? 1.25 : 1)); this.vida -= dano; this.luz = 1; this.visto = 6; this.longe = 0; this.empurrao.x += g.dir.x * g.empurra * 0.42; this.empurrao.z += g.dir.z * g.empurra * 0.42; this.pose[1] -= 0.05 + g.empurra * 0.025; this.pose[0] += (g.lado || 0) * (0.1 + g.empurra * 0.04);
    if (this.vida <= 0) { this.vida = 0; this.vivo = false; this.mudar('quebrado'); return { dano, metal: true, morreu: true }; }
    if (g.quebra && this.estado !== 'acordando') this.atordoar(g.atordoa || 0.7); return { dano, metal: true };
  }
  atordoar(s) { if (!this.vivo) return; this.mudar('tonto'); this.dur = s; }
  mudar(e) { this.estado = e; this.t = 0; this.bateu = false; }
  atualizar(dt, x) {
    this.piscar(dt); this.visto = Math.max(0, this.visto - dt); if (this.pausa > 0) { this.pausa -= dt; this.dorso.position.x = Math.sin(this.pausa * 170) * 0.02; return; } this.dorso.position.x = 0; this.t += dt; const h = x.heroi, d = Math.hypot(h.x - this.pos.x, h.z - this.pos.z), mira = Math.atan2(h.x - this.pos.x, h.z - this.pos.z), e = this.estado, P = this.alvoPose; let rig = 9, olho = OLHO.atento, aviso = 0, A = this.ataque;
    if (e === 'dormindo') { P.splice(0, 9, 0, 0.32, 0.1, -0.1, -0.2, 0.1, 0.1, -0.2, 0.5); olho = OLHO.dormindo; rig = 3; }
    else if (e === 'acordando') { P.splice(0, 9, 0, 0, -0.5, -0.25, -0.9, -0.5, 0.2, -1.1, 0); if (this.t > 0.7) this.mudar('atento'); }
    else if (e === 'atento') {
      P.splice(0, 9, Math.sin(this.t * 1.3) * 0.12, 0.02 + Math.sin(this.t * 2.1) * 0.02, -0.55, -0.3, -0.95, -0.75, 0.1, -1.0, 0); this.rumo += limitar(difAngulo(this.rumo, mira), -2.4 * dt, 2.4 * dt);
      this.longe = d > 8 || !x.vivo ? (this.longe || 0) + dt : 0; if (this.longe > 4) this.mudar('voltando'); else if (this.t > 0.75 && d < 3.1 && x.vivo && Math.abs(difAngulo(this.rumo, mira)) < 0.5) { this.ataque = ATAQUES[++this.seq % 3 ? 'varre' : 'esmaga']; this.mudar('prepara'); x.audio.engrenagem(); }
    } else if (e === 'prepara') {
      olho = OLHO.prepara; aviso = limitar(this.t / A.prep); rig = 6; if (aviso < 0.7) this.rumo += limitar(difAngulo(this.rumo, mira), -1.8 * dt, 1.8 * dt);
      A.forte ? P.splice(0, 9, 0.1, -0.22, -2.75, -0.1, -0.5, -0.5, 0.4, -0.8, -0.15) : P.splice(0, 9, -1.35, 0.05, -1.3, -0.55, -0.35, -0.4, 0.3, -1.1, 0.05); if (this.t >= A.prep) { this.mudar('golpeia'); x.audio.balanco(A.forte ? 'pesado' : 'medio', 0.7); }
    } else if (e === 'golpeia') {
      olho = OLHO.prepara; aviso = 1; rig = 34; A.forte ? P.splice(0, 9, 0, 0.62, -0.75, -0.05, -0.1, 0.1, 0.4, -0.7, 0) : P.splice(0, 9, 1.35, 0.12, -1.42, -0.5, -0.1, 0.1, 0.5, -0.6, 0);
      if (!this.bateu && this.t > A.bate * 0.45) { this.bateu = true; const g = Math.abs(difAngulo(this.rumo, mira)); if (A.forte) x.impacto(_v.set(this.pos.x + Math.sin(this.rumo) * 1.9, 0, this.pos.z + Math.cos(this.rumo) * 1.9)); if (d < A.raio + 0.3 && g < A.arco / 2 + 0.12) x.ferir(A.dano, this, A); } if (this.t > A.bate) this.mudar('recupera');
    } else if (e === 'recupera') { rig = 5; if (this.t > A.rec) this.mudar('atento'); }
    else if (e === 'tonto') { olho = OLHO.tonto; P.splice(0, 9, Math.sin(this.t * 7) * 0.28, 0.2 + Math.sin(this.t * 5) * 0.1, 0.1, -0.35, -0.3, 0.15, 0.35, -0.3, 0.35); if (this.t > this.dur) this.mudar('atento'); }
    else if (e === 'quebrado') { olho = this.t > 3 ? OLHO.dormindo : OLHO.quebrado; P.splice(0, 9, 0.35, 0.95, -0.5, -0.1, 0, -0.5, 0.15, 0, 0.5); rig = 7; if (this.t > 4.2) { this.vivo = true; this.vida = this.max; this.mudar('acordando'); } }
    else if (e === 'voltando') { P.splice(0, 9, 0, 0.1, 0, -0.1, -0.4, 0, 0.1, -0.4, 0.2); _w.copy(this.casa).sub(this.pos); const l = _w.length(); this.vida = Math.min(this.max, this.vida + dt * 160); if (l < 0.05) { if (this.t > 0.8) { this.vida = this.max; this.visto = 0; this.mudar('dormindo'); } } else { this.pos.addScaledVector(_w, Math.min(1, (1.5 * dt) / l)); this.rumo += difAngulo(this.rumo, Math.atan2(_w.x, _w.z)) * Math.min(1, dt * 4); } }
    // empurrão com atrito das rodas; não sai do pátio
    const E = this.empurrao; if (E.lengthSq() > 0.002) { this.colisor.topo = -9; const p = _w.copy(this.pos).addScaledVector(E, dt); x.mundo.resolver(p, this.raio); this.colisor.topo = 2; const q = Math.hypot(p.x - PATIO.p.x, p.z - PATIO.p.z); if (q > 4.4) { p.x = PATIO.p.x + ((p.x - PATIO.p.x) / q) * 4.4; p.z = PATIO.p.z + ((p.z - PATIO.p.z) / q) * 4.4; } this.pos.x = p.x; this.pos.z = p.z; E.multiplyScalar(Math.exp(-6.5 * dt)); }
    this.pos.y = this.mundo.altura(this.pos.x, this.pos.z); this.colisor.x = this.pos.x; this.colisor.z = this.pos.z; this.grupo.position.copy(this.pos); this.grupo.rotation.y = this.rumo;
    const p = this.pose; for (let i = 0; i < 9; i++) p[i] = aproximar(p[i], P[i], rig, dt); this.dorso.rotation.set(p[1], p[0], 0, 'YXZ'); this.bd.rotation.set(p[2], 0, p[3]); this.cd.rotation.x = p[4]; this.be.rotation.set(p[5], 0, p[6]); this.ce.rotation.x = p[7]; this.cabeca.rotation.set(p[8], -p[0] * 0.7, 0);
    this.mats.brilho.color.lerp(_cor.set(olho).multiplyScalar(e === 'prepara' || e === 'golpeia' ? 2.2 : 1.5), Math.min(1, dt * 12)); x.fx.setor(0, this.pos, this.rumo, A ? A.raio : 1, A ? A.arco : 1, aviso, A?.forte ? 0xff7a10 : 0xff3a1a);
  }
}
const _cor = new T.Color();

export function criarTreino(lobby, mats) {
  const alvos = [...PATIO.bonecos.map((b) => new Boneco(lobby.mundo, mats, b)), new Automato(lobby.mundo, mats, PATIO.automato)]; alvos.forEach((a, i) => { a.id = i; lobby.cena.add(a.grupo); }); return alvos;
}
