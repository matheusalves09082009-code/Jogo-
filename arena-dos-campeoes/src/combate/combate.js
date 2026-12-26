// Combate do herói: fila de comandos, cadeia de golpes, defesa, aparo, esquiva, habilidades e impactos.
// Não conhece inimigos específicos: fala só com o contrato de alvo descrito em treino.js.
import * as T from 'three';
import { GOLPES, COMBOS } from '../personagens/golpes.js';
import { atributos } from './atributos.js';
import { RAD, aproximar, difAngulo, limitar } from '../nucleo/util.js';

export const RECARGA = 8, CUSTO = { esquiva: 24, bloqueio: 1.1 };
const JANELA_APARO = 0.24, LADO = { r1: 1, r2: -1, giro: 1 };
const _a = new T.Vector3(), _b = new T.Vector3(), _c = new T.Vector3(), _z = new T.Vector3();

export class Combate {
  constructor(jogo, fx, alvos) { this.j = jogo; this.fx = fx; this.alvos = alvos; this.recalcular(); this.vida = this.at.vida; this.folego = this.at.folego; this.furia = 0; this.estado = 'livre'; this.t = 0; this.tempo = 1; this.pausa = 0; this.recarga = 0; this.quente = 0; this.invul = 0; this.contra = 0; this.combo = 0; this.comboT = 0; this.comboDano = 0; this.semDano = 9; this.semGasto = 9; this.seq = []; this.graca = 0; this.mov = null; this.vel = new T.Vector2(); this.defendendo = false; this.tdef = 0; this.soltouDef = 9; this.rumoAlvo = null; this.fila = null; this.lentidao = 0; }
  recalcular() { this.at = atributos(this.j.save.d); this.vida = Math.min(this.vida ?? 1e9, this.at.vida); }
  get vivo() { return this.estado !== 'derrota' && this.estado !== 'levantar'; }
  get lutando() { return this.quente > 0 || this.defendendo; }

  /** r = rápido, p = pesado, e = esquiva, h = habilidade, u = ultimate. O comando espera um instante se o herói estiver ocupado. */
  pedir(tipo) {
    if (this.j.estado !== 'jogo' || !this.j.entrada.ativo || !this.vivo) return;
    if (tipo === 'h' && this.recarga > 0) return this.negar(tipo); if (tipo === 'u' && this.furia < 100) return this.negar(tipo); if (tipo === 'e' && this.folego < CUSTO.esquiva) return this.negar(tipo);
    this.fila = { tipo, t: 0.32 };
  }
  negar(tipo) { this.j.audio.negar(); this.j.hud.combate.negar(tipo); }

  /** Avança o combate e devolve o tempo que o herói deve viver neste quadro (menor durante a pausa do impacto). */
  passo(dt, e, defesa) {
    this.lentidao = Math.max(0, this.lentidao - dt); this.tempo = aproximar(this.tempo, this.lentidao > 0 ? 0.3 : 1, 14, dt); let h = dt * this.tempo; if (this.pausa > 0) { this.pausa -= dt; h *= 0.05; }
    const A = this.at; for (const k of ['quente', 'invul', 'contra', 'graca', 'recarga']) this[k] = Math.max(0, this[k] - h); this.semDano += h; this.semGasto += h; this.soltouDef += h;
    if (this.semGasto > 0.6) this.folego = Math.min(A.folego, this.folego + (this.defendendo ? 11 : 30) * h); if (this.semDano > 5 && this.vivo) this.vida = Math.min(A.vida, this.vida + A.vida * (this.j.provas?.ativa ? 0.004 : 0.09) * h);
    if (this.combo && (this.comboT -= h) <= 0) { this.combo = 0; this.comboDano = 0; } if (this.fila && this.estado !== 'golpe' && (this.fila.t -= dt) <= 0) this.fila = null; // durante um golpe o comando espera a hora de encadear
    // direção pedida, no mundo
    const y = this.j.cam.yaw, c = Math.cos(y), s = Math.sin(y); this.dx = e.x * c + e.y * s; this.dz = -e.x * s + e.y * c; this.forca = Math.min(1, Math.hypot(e.x, e.y)); this.rumoPedido = this.forca > 0.25 ? Math.atan2(this.dx, this.dz) : null;
    this.t += h; this.mov = null; const q = this.fila?.tipo; this[this.estado](h, q, defesa); return h;
  }

  /* ---------- estados ---------- */
  liberar(h) { this.estado = 'livre'; this.t = 0; this.g = null; this.rumoAlvo = null; if (h) this.j.heroi.animador.soltarGolpe(h); }
  executar(q) {
    this.fila = null; if (q === 'e') return this.esquivar(); this.defendendo = false;
    if (q === 'h') { this.recarga = RECARGA; return this.golpear('impacto'); } if (q === 'u') { this.furia = 0; return this.golpear('juizo'); }
    if (this.contra > 0) { this.contra = 0; return this.golpear('contra', true); }
    const prox = this.graca > 0 && this.ultimo ? GOLPES[this.ultimo].prox[q] : null; this.golpear(prox || (q === 'r' ? 'r1' : 'p1'), !!prox);
  }
  golpear(id, cadeia = false) {
    const g = GOLPES[id]; this.g = g; this.estado = 'golpe'; this.t = 0; this.quente = 6; this.feridos = new Set(); this.marcou = this.invocou = false; this.seq = cadeia ? [...this.seq, id] : [id]; this.ultimo = id; this.graca = 0;
    if (g.folego) { this.folego = Math.max(0, this.folego - g.folego); this.semGasto = 0; }
    // mira: vira para o alvo mais provável e ajusta o avanço para parar na distância certa
    const p = this.j.pos, base = this.rumoPedido ?? this.j.rumo, m = this.mirar(base, this.rumoPedido === null ? 2.5 : 1.25, g.arco >= 360 ? 3 : 4.4); this.alvoAtual = m; this.rumoAlvo = m ? Math.atan2(m.pos.x - p.x, m.pos.z - p.z) : base;
    if (g.avanco) { const d = m ? Math.hypot(m.pos.x - p.x, m.pos.z - p.z) - m.raio - 0.95 : 9; this.passada = limitar(d, 0, g.avanco[2] * (m ? 1.7 : 1)); }
    this.j.heroi.golpear(id, cadeia ? 0.06 : 0.08); if (g.rastro) this.fx.rastro.comecar(id === 'contra' ? 0x9fd8ff : g.quebra || g.critico ? 0xffa23a : 0xc4d2ff, g.quebra ? 1.15 : 0.8);
    if (id === 'juizo') { this.invul = 2.2; this.j.audio.juizo(); this.j.hud.combate.titulo(g.nome); } else if (id === 'impacto') { this.invul = 0.7; this.j.hud.combate.titulo(g.nome); } else if (id === 'contra') this.invul = 0.45;
  }
  mirar(rumo, abre, longe) { let r = null, n = 99; const p = this.j.pos; for (const a of this.alvos) { if (!a.vivo || Math.abs(a.pos.y - p.y) > 1.2) continue; const d = Math.hypot(a.pos.x - p.x, a.pos.z - p.z) - a.raio, g = Math.abs(difAngulo(rumo, Math.atan2(a.pos.x - p.x, a.pos.z - p.z))); if (d > longe || (g > abre && d > 0.9)) continue; const k = d + g * 1.5; if (k < n) { n = k; r = a; } } return r; }

  livre(h, q, defesa) { // estado parado ou andando
    if (q) return this.executar(q); const antes = this.defendendo; this.defendendo = !!defesa && this.folego > 1;
    if (this.defendendo && !antes) { this.aparoOk = this.soltouDef > 0.35; this.tdef = 0; this.j.audio.escudo(); } if (!this.defendendo && antes) this.soltouDef = 0; this.tdef += h;
    const m = this.defendendo ? this.mirar(this.j.rumo, 3.2, 6) : null; this.rumoAlvo = m ? Math.atan2(m.pos.x - this.j.pos.x, m.pos.z - this.j.pos.z) : null;
  }
  golpe(h, q, defesa) {
    const g = this.g, t = this.t, p = this.j.pos; let v = 0; if (g.avanco && t > g.avanco[0] && t < g.avanco[1]) v = this.passada / (g.avanco[1] - g.avanco[0]);
    if (t > g.avanco?.[0] && this.passada > 0.2 && this.rumoPedido !== null && !this.alvoAtual && t < g.janela[0]) this.rumoAlvo += limitar(difAngulo(this.rumoAlvo, this.rumoPedido), -5 * h, 5 * h); this.mov = this.vel.set(Math.sin(this.rumoAlvo) * v, Math.cos(this.rumoAlvo) * v);
    if (g.id === 'juizo' && t > 0.92 && !this.invocou) { this.invocou = true; this.foco(g, _z); this.fx.invocar(_z, g.janela[0] - 0.92, this.j.cam.cam.position); }
    if (t >= g.janela[0] && !this.marcou) { this.marcou = true; if (g.som === 'impacto' || g.som === 'juizo') this.explodir(g); else this.j.audio.balanco(g.som); }
    if (t >= g.janela[0] && t <= g.janela[1] + h) this.varrer(g, t);
    if (q === 'e' && (!g.blindado || t >= g.encadeia)) { this.fila = null; return this.esquivar(); }
    if (q && t >= g.encadeia) { const n = q === 'h' || q === 'u' ? null : g.prox[q]; this.graca = 0; if (n) { this.fila = null; return this.golpear(n, true); } return this.executar(q); }
    if (defesa && t >= g.encadeia) { this.graca = 0.3; this.liberar(0.12); return; } if (this.forca > 0.3 && t >= g.solta) { this.graca = 0.35; return this.liberar(0.2); } if (t >= g.dur) { this.graca = 0.25; this.liberar(0); }
  }
  esquiva(h, q) {
    const D = this.esq, k = this.t / D.dur, v = D.dist / D.dur * (1.55 - 1.1 * limitar(k)); this.mov = this.vel.set(D.x * v, D.z * v); this.poeirou -= h; if (this.poeirou < 0 && k < 0.7) { this.poeirou = 0.07; this.fx.poeira(this.j.pos, { n: 3, r: 0.2, forca: 0.7, tam: 0.6 }); }
    if (this.t >= D.dur) { this.mov.multiplyScalar(0.4); if (q) return this.executar(q); this.liberar(0.16); }
  }
  dor(h, q) { const k = Math.exp(-7 * this.t); this.mov = this.vel.set(this.kx * k, this.kz * k); if (this.t > this.durDor) { if (q) return this.executar(q); this.liberar(0.15); } }
  derrota() { this.mov = this.vel.set(0, 0); if (this.t > 2.8) { this.estado = 'levantar'; this.t = 0; this.j.heroi.golpear('levantar', 0.05); this.vida = this.at.vida; this.folego = this.at.folego; this.invul = 2.2; this.j.hud.combate.caido(false); } }
  levantar() { this.mov = this.vel.set(0, 0); if (this.t > 0.85) this.liberar(0.1); }

  esquivar() {
    if (this.folego < CUSTO.esquiva) return this.negar('e'); this.folego -= CUSTO.esquiva; this.semGasto = 0; this.quente = Math.max(this.quente, 2); this.defendendo = false; this.estado = 'esquiva'; this.t = 0; this.poeirou = 0; this.graca = 0; this.seq = [];
    if (this.rumoPedido !== null) { const r = (this.rumoAlvo = this.rumoPedido); this.j.rumo = r; this.esq = { x: Math.sin(r), z: Math.cos(r), dist: 4.3, dur: 0.34 }; this.j.heroi.golpear('esquiva', 0.04); } else { const r = (this.rumoAlvo = this.j.rumo); this.esq = { x: -Math.sin(r), z: -Math.cos(r), dist: 2.9, dur: 0.32 }; this.j.heroi.golpear('recuo', 0.04); }
    this.invul = 0.32; this.invulEsq = true; this.j.audio.esquiva();
  }

  /* ---------- acertos ---------- */
  foco(g, o) { const f = g.frente || 0, r = this.rumoAlvo, p = this.j.pos; if (f && this.alvoAtual?.vivo) return o.copy(this.alvoAtual.pos); return o.set(p.x + Math.sin(r) * f, p.y, p.z + Math.cos(r) * f); }
  varrer(g, t) {
    const p = this.j.pos, R = g.alcance * (g.onda ? 1 : this.at.alcance); if (g.onda) { if (!this.centroOnda) return; } const C = g.onda ? this.centroOnda : p, raio = g.onda ? Math.min(R, (t - g.janela[0]) * g.onda + 1.2) : R;
    for (const a of this.alvos) {
      if (!a.vivo || this.feridos.has(a)) continue; const dx = a.pos.x - C.x, dz = a.pos.z - C.z, d = Math.hypot(dx, dz); if (d - a.raio > raio || Math.abs(a.pos.y - p.y) > 1.6) continue;
      if (g.arco < 360 && d > a.raio + 0.35 && Math.abs(difAngulo(this.j.rumo, Math.atan2(dx, dz))) > (g.arco / 2) * RAD + Math.asin(Math.min(1, a.raio / d))) continue;
      this.feridos.add(a); this.acertar(g, a, dx / (d || 1), dz / (d || 1));
    }
  }
  acertar(g, a, x, z) {
    const sorte = !g.critico && Math.random() < 0.1, dano = Math.round(this.at.poder * g.dano * (0.93 + Math.random() * 0.14) * (sorte ? 1.5 : 1)), r = a.receber({ dano, dir: { x, z }, empurra: g.empurra, quebra: g.quebra, atordoa: g.atordoa, lado: LADO[g.id] || 0 }); if (!r) return; if (r.bloqueou) return this.travar(a, x, z);
    const J = this.j, forte = g.quebra || g.critico; a.centro(_c); _c.x -= x * a.raio * 0.9; _c.z -= z * a.raio * 0.9; _c.y += (Math.random() - 0.5) * 0.25; const lado = LADO[g.id] || 0; _z.set(x - z * lado * -0.8, 0, z + x * lado * -0.8);
    if (r.metal) this.fx.faiscas(_c, _z, { n: forte ? 22 : 13, forca: forte ? 7 : 5, brilho: forte ? 1.5 : 1 }); else { this.fx.lascas(_c, _z, r.cores || [0xf0cf86, 0xd9ab60, 0xb98a48], { n: forte ? 20 : 11, forca: forte ? 4.6 : 3.3 }); this.fx.faiscas(_c, _z, { n: 5, cor: 0xffe0a0, forca: 3.4, tam: 0.055, brilho: forte ? 1.3 : 0.85 }); }
    if (r.morreu) { this.fx.poeira(a.pos, { n: 10, r: 0.5, tam: 1 }); this.fx.lascas(_c, _z, r.cores || (r.metal ? [0x8a92a6, 0xc58f62] : [0xf0cf86, 0xd9ab60]), { n: 16, forca: 5 }); }
    J.audio.acerto(r.metal, forte ? 1 : 0.6); if (g.id === 'escudo') J.audio.escudo(1.6); const ps = g.pausa * (r.morreu ? 1.5 : 1); if (!g.onda || this.feridos.size === 1) this.pausa = Math.max(this.pausa, ps); a.pausa = ps; J.cam.tremer((g.tremor || 0.05) * (r.morreu ? 1.3 : 1));
    this.combo++; this.comboT = 2.4; this.comboDano += r.dano; if (this.estado !== 'golpe' || (g.id !== 'juizo' && g.id !== 'impacto')) this.furia = Math.min(100, this.furia + (g.furia || 5)); J.hud.combate.numero(a.centro(_a), r.dano, sorte || g.critico ? 'critico' : forte ? 'forte' : ''); J.vibrar(forte ? 28 : 12);
    const d = J.save.d.stats; if (this.combo > d.maiorCombo) { d.maiorCombo = this.combo; J.save.marcar(); } if (g.id === 'contra') { d.contras++; J.progresso(); } if (r.morreu && !a.inimigo) { d.derrubados++; J.progresso(); }
    const cb = COMBOS.find((c) => c.seq.length === this.seq.length && c.seq.every((s, i) => s === this.seq[i])); if (cb && this.anunciado !== this.seq) { this.anunciado = this.seq; J.hud.combate.titulo(cb.nome, 'combo'); J.registrar('combos', cb.id); }
  }
  /** O alvo aparou com a arma: sem dano, com faíscas e um tranco. */
  travar(a, x, z) { a.centro(_c); _c.x -= x * a.raio * 1.4; _c.z -= z * a.raio * 1.4; this.fx.faiscas(_c, _z.set(-x, 0, -z), { n: 16, cor: 0xd8b0ff, forca: 5.5, brilho: 1.2 }); this.j.audio.bloqueio(); this.j.cam.tremer(0.12); this.pausa = Math.max(this.pausa, 0.07); a.pausa = 0.05; this.j.hud.combate.numero(a.centro(_a), 'Bloqueou', 'bloqueio'); this.j.vibrar(14); }
  /** Golpes de área que batem no chão. */
  explodir(g) {
    const u = g.id === 'juizo', o = (this.centroOnda ??= new T.Vector3()); if (u) this.foco(g, o); else { this.j.heroi.lamina(_a, _b); o.set(_b.x, this.j.pos.y, _b.z); }
    this.fx.onda(o, u ? 7.5 : 6, u ? 0.7 : 0.55, 0xffa540); this.fx.onda(o, u ? 4.2 : 3.2, 0.4, 0xffe0a0); this.fx.rachar(o, u ? 4.6 : 3.4, 3.6); this.fx.estilhacar(o, u ? 18 : 12, u ? 0.9 : 0.5, u ? 7 : 5.5); this.fx.poeira(o, { n: 14, r: 0.7, forca: 5, tam: 1.3 }); this.fx.faiscas(_a.copy(o).setY(o.y + 0.25), _b.set(0, 1, 0), { n: 30, forca: 9, tam: 0.1, brilho: 3 });
    this.j.audio.impacto(u ? 1.25 : 1); this.j.cam.tremer(g.tremor); this.j.vibrar(u ? 90 : 55);
  }

  /** Dano recebido. Decide entre esquiva, aparo, bloqueio e ferimento. */
  ferir(dano, quem, op = {}) {
    if (!this.vivo || this.j.estado !== 'jogo') return 'nada'; const J = this.j, p = J.pos, x = p.x - quem.pos.x, z = p.z - quem.pos.z, d = Math.hypot(x, z) || 1, dx = x / d, dz = z / d; this.quente = 6;
    if (this.invul > 0) { if (this.estado === 'esquiva' && this.invulEsq) { this.invulEsq = false; this.lentidao = 0.35; this.furia = Math.min(100, this.furia + 12); J.hud.combate.titulo('Esquiva perfeita', 'bom'); J.audio.lento(); } return 'esquivou'; }
    const frente = Math.abs(difAngulo(J.rumo, Math.atan2(-dx, -dz))) < 1.35; _c.set(p.x - dx * 0.55, p.y + 1.25, p.z - dz * 0.55); _z.set(-dx, 0, -dz);
    if (this.defendendo && frente) {
      if (this.aparoOk && this.tdef <= JANELA_APARO) { quem.atordoar?.(1.7); this.contra = 1.5; this.pausa = quem.pausa = 0.12; this.lentidao = 0.3; this.furia = Math.min(100, this.furia + 15); J.heroi.golpear('aparar', 0.03); this.fx.faiscas(_c, _z, { n: 26, cor: 0x9fd8ff, forca: 7.5, brilho: 2.4 }); this.fx.onda(p, 1.8, 0.35, 0x8fd0ff); J.audio.aparo(); J.cam.tremer(0.25); J.vibrar(35); J.hud.combate.titulo('Aparo perfeito', 'bom'); this.tdef = 9; return 'aparou'; }
      this.folego -= dano * CUSTO.bloqueio; this.semGasto = 0; this.fx.faiscas(_c, _z, { n: 14, forca: 5 }); J.audio.bloqueio(); J.cam.tremer(op.forte ? 0.3 : 0.16); J.vibrar(20); this.pausa = 0.06; this.kx = dx * (op.forte ? 5 : 2.6); this.kz = dz * (op.forte ? 5 : 2.6);
      if (this.folego <= 0) { this.folego = 0; this.defendendo = false; this.vida -= Math.round(dano * 0.3); J.hud.combate.titulo('Guarda quebrada', 'mau'); J.heroi.golpear('dor', 0.04); this.estado = 'dor'; this.t = 0; this.durDor = 0.75; if (this.vida <= 0) this.cair(); return 'quebrou'; }
      J.heroi.golpear('bloqueio', 0.03); J.hud.combate.numero(_c, 'Bloqueio', 'bloqueio'); this.recuoDef = 0.14; return 'bloqueou';
    }
    const n = Math.max(1, Math.round(dano * (1 - this.at.reducao))); this.vida -= n; this.semDano = 0; this.combo = 0; this.comboDano = 0; this.fila = null; this.defendendo = false; this.invul = 0.5; this.invulEsq = false; J.hud.combate.numero(_a.set(p.x, p.y + 1.7, p.z), n, 'ferido'); J.hud.combate.ferido(); J.audio.dor(); J.cam.tremer(op.forte ? 0.5 : 0.3); J.vibrar(45); this.fx.faiscas(_c, _z, { n: 9, cor: 0xff6a5a, forca: 4 });
    if (this.vida <= 0) { this.cair(); return 'caiu'; } if (this.estado === 'golpe' && this.g.blindado) return 'feriu'; this.kx = dx * (op.forte ? 9 : 5); this.kz = dz * (op.forte ? 9 : 5); this.estado = 'dor'; this.t = 0; this.durDor = op.forte ? 0.5 : 0.32; this.rumoAlvo = Math.atan2(-dx, -dz); J.heroi.golpear('dor', 0.03); return 'feriu';
  }
  cair() { this.vida = 0; this.estado = 'derrota'; this.t = 0; this.fila = null; this.defendendo = false; this.mov = null; this.lentidao = 0.5; this.j.heroi.golpear('derrota', 0.06); this.j.audio.derrota(); this.j.hud.combate.caido(true); }

  /** Depois que o herói se moveu: rastro da lâmina, marcas no chão e alvos. */
  depois(dt, h) {
    const g = this.g; if (this.estado === 'golpe' && g.rastro && this.t > g.rastro[0] && this.t < g.rastro[1] && this.pausa <= 0) { this.j.heroi.lamina(_a, _b); this.fx.rastro.ponto(_a, _b); }
    if (this.estado === 'golpe' && g.chao && this.marcou !== 2 && this.t > g.janela[1]) { this.marcou = 2; this.j.heroi.lamina(_a, _b); _b.y = this.j.pos.y; this.fx.poeira(_b, { n: 9, r: 0.3, forca: 2.4, tam: 0.9 }); this.fx.rachar(_b, 1.5, 2); this.fx.estilhacar(_b, 6, 0.3, 3.2); this.j.audio.baque(); this.j.cam.tremer(0.18); }
    const x = { heroi: this.j.pos, vivo: this.vivo, mundo: this.j.lobby.mundo, fx: this.fx, audio: this.j.audio, ferir: (d, q, o) => this.ferir(d, q, o), impacto: (p) => { this.fx.onda(p, 2.4, 0.4, 0xff9a50); this.fx.poeira(p, { n: 10, r: 0.4, forca: 3, tam: 1 }); this.fx.estilhacar(p, 5, 0.4, 3.4); this.j.audio.baque(); this.j.cam.tremer(0.25); } }, v = dt * this.tempo; this.j.provas?.bando.atualizar(v, x);
    const c = this.j.cam.cam.position; for (const a of this.alvos) { a.atualizar(v, x); if (a.oculto) continue; a.grupo.visible = Math.hypot(c.x - a.pos.x, c.z - a.pos.z) > a.raio + (a.inimigo ? 0.7 : 1.35) || c.y > a.pos.y + a.altura + 1; } this.fx.atualizar(v, h);
  }
}
