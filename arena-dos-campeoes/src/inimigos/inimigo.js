// Uma criatura viva: corpo, vida, percepção, decisão e ataques. Cumpre o contrato de alvo descrito em combate/treino.js.
// Estados: nascer, ronda, alerta, luta, ataque, recuo, salta, dor, tonto, guarda, some (teleporte), festa, morte.
import * as T from 'three';
import { Humanoide, pegada } from '../personagens/esqueleto.js';
import { Animador } from '../personagens/animacoes.js';
import { materialPersonagem } from '../personagens/superficie.js';
import { ARMAS, MODELOS, flecha } from './modelos.js';
import { Lobo, geometriaLobo } from './lobo.js';
import { ATAQUES, REACOES } from './golpes.js';
import { RAD, aproximar, difAngulo, limitar, suavizar } from '../nucleo/util.js';

/** Números de cada criatura. anel = distância em que ela rodeia; firme = quanto aguenta antes de se abalar; vagas = peso no grupo. */
export const CRIATURAS = {
  goblin: { nome: 'Goblin saqueador', papel: 'Rápido', vida: 95, raio: 0.34, altura: 1.3, esc: 1.08, passo: 1.9, corrida: 5.2, anel: 3.5, firme: 24, espera: [0.9, 2], massa: 0.8, lasca: [0x6d2f26, 0x7f9a3c, 0x5b3a22], voz: 'goblin', brasa: 0xff8a2a },
  esqueleto: { nome: 'Esqueleto arqueiro', papel: 'À distância', vida: 80, raio: 0.34, altura: 1.9, esc: 1.02, passo: 1.7, corrida: 3.7, anel: 8.2, firme: 12, espera: [1.3, 2.6], massa: 0.8, lasca: [0xe8dcc0, 0xc8b894, 0xa8987a], voz: 'osso', brasa: 0x4fe6ff, longe: true },
  orc: { nome: 'Orc quebra-escudos', papel: 'Resistente', vida: 460, raio: 0.6, altura: 2.15, esc: 1.14, passo: 1.7, corrida: 3.6, anel: 3.2, firme: 120, espera: [1.1, 2.2], massa: 3, lasca: [0x8b8f5a, 0x6b482a, 0x7a2a20], voz: 'orc', brasa: 0xff6a2a, blindado: true },
  lobo: { nome: 'Lobo sombrio', papel: 'Matilha', vida: 110, raio: 0.45, altura: 1.25, esc: 1.12, passo: 1.6, corrida: 7.2, anel: 5, firme: 28, espera: [0.8, 2.2], massa: 0.9, lasca: [0x3a3850, 0x6d6a88, 0x1d1a28], voz: 'lobo', brasa: 0xb050ff },
  espectro: { nome: 'Espectro do véu', papel: 'Magia', vida: 150, raio: 0.36, altura: 2.0, esc: 1.05, passo: 2.2, corrida: 3.4, anel: 7, firme: 20, espera: [1.2, 2.4], massa: 0.7, lasca: [0x3a2f6a, 0x2f9a98, 0x5fe8d8], voz: 'espectro', brasa: 0x5fe8d8, longe: true, flutua: 0.28 },
  corrompido: { nome: 'Campeão corrompido', papel: 'Elite', vida: 760, raio: 0.42, altura: 2.05, esc: 1.08, passo: 1.9, corrida: 4.4, anel: 3.4, firme: 110, espera: [0.6, 1.4], massa: 1.8, lasca: [0x474456, 0x25232e, 0xb050ff], voz: 'corrompido', brasa: 0xb050ff, metal: true, elite: true },
};
/** Peso geral do dano das criaturas; é aqui que se regula a dificuldade. */
export const DANO = 1.5;
const guardados = {};
/** Monta a geometria de um tipo uma única vez; chamado durante a abertura do portal para não travar a luta. */
export function preparar(tipo) { return (guardados[tipo] ??= tipo === 'lobo' ? geometriaLobo() : MODELOS[tipo]()); }

const _a = new T.Vector3(), _b = new T.Vector3(), _c = new T.Vector3(), _q = new T.Vector3(), CIMA = { x: 0, y: 1, z: 0 }, sorteia = (a, b) => a + Math.random() * (b - a);
let serie = 0;

export class Inimigo {
  constructor(tipo, bando, tex) {
    const d = (this.d = CRIATURAS[tipo]); this.tipo = tipo; this.bando = bando; this.nome = d.nome; this.raio = d.raio; this.altura = d.altura; this.metal = !!d.metal; this.mat = materialPersonagem(); this.u = this.mat.userData.u; this.u.uCorSome.value.set(d.brasa); this.pos = new T.Vector3(); this.vel = new T.Vector2(); this.dir = new T.Vector2(0, 1); this.empurrao = new T.Vector2(); this.sabe = new T.Vector3(); this.inimigo = true;
    if (tipo === 'lobo') { this.corpo = new Lobo(this.mat, d.esc); this.anima = this.corpo; }
    else { const m = { unico: this.mat }; this.corpo = new Humanoide(preparar(tipo), m, d.esc); if (ARMAS[tipo]) { const a = ARMAS[tipo](m); a.position.set(0, pegada(this.corpo.prop), 0); this.corpo.prender(tipo === 'esqueleto' ? 'maoE' : 'maoD', a); this.arma = a; if (tipo === 'esqueleto') { a.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(new T.Vector3(-0.707, 0, 0.707), new T.Vector3(0.707, 0, 0.707), new T.Vector3(0, 1, 0))); this.flecha = flecha(m); this.flecha.position.set(0, -0.074, 0.3); this.corpo.prender('maoD', this.flecha); this.flecha.visible = false; const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array([0, 0.66, 0.13, 0, 0, 0.13, 0, -0.66, 0.13]), 3)); this.corda = new T.Line(g, new T.LineBasicMaterial({ color: 0xe8dcc0 })); this.corda.frustumCulled = false; a.add(this.corda); } }
      this.anima = new Animador(this.corpo, tipo, { escala: d.esc, t: Math.random() * 9 }); }
    this.grupo = this.corpo.grupo; this.dentro = this.corpo.corpo; this.contato = new T.Mesh(new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ map: tex.mancha, color: 0x0a0618, transparent: true, opacity: 0.55, depthWrite: false })); this.contato.scale.set(d.raio * 3.4, 1, d.raio * (tipo === 'lobo' ? 5 : 3.4)); this.contato.renderOrder = 1; bando.cena.add(this.grupo, this.contato); this.grupo.visible = this.contato.visible = false;
  }
  /** Volta à vida em um ponto. A mesma criatura é reaproveitada entre as provas. */
  surgir(x, z, rumo, atraso = 0) {
    const d = this.d; this.id = 'i' + ++serie; this.pos.set(x, this.bando.mundo.altura(x, z), z); this.rumo = rumo; this.max = this.vida = d.vida; this.vivo = false; this.pausa = 0; this.visto = 0; this.luz = 0; this.abalo = 0; this.escudo = 0; this.guardou = 0; this.vel.set(0, 0); this.empurrao.set(0, 0); this.espera = sorteia(...d.espera) + 0.4; this.recarga = {}; this.cd = 0; this.semVer = 0; this.ciente = false; this.lado = Math.random() < 0.5 ? 1 : -1; this.vaga = null; this.tDir = 0; this.ruidoA = Math.random() * 9; this.aviso = -1; this.dtA = 1; this.morreu = false; this.atraso = atraso; this.u.uSome.value = 1; this.anima.soltarGolpe(0); this.anima.golpe = null; this.anima.troca = null; this.mudar('nascer'); this.dentro.rotation.set(0, 0, 0); this.tomba = 0; this.grupo.visible = false; this.oculto = true; this.ponto(x, z);
  }
  ponto(x, z) { this.casa = { x, z }; this.meta = null; }
  centro(v) { return v.set(this.pos.x, this.pos.y + this.altura * 0.6 + (this.d.flutua || 0), this.pos.z); }
  mudar(e, op) { this.estado = e; this.t = 0; if (e !== 'ataque') { this.at = null; this.largarAviso(); } Object.assign(this, op); }
  largarAviso() { if (this.aviso >= 0) { this.bando.fx.setor(this.aviso, this.pos, 0, 1, 1, 0); this.bando.fx.devolverAviso(this.aviso); this.aviso = -1; } }
  tocar(n, e = 0.08) { this.tipo === 'lobo' ? this.anima.golpear(n) : this.anima.golpear(REACOES[n], e); this.dtA = 1; }
  parar(s = 0.18) { this.anima.soltarGolpe(s); }
  get lutando() { return this.vivo && this.ciente; }

  /* ---------- dano ---------- */
  receber(g) {
    if (!this.vivo) return null; const B = this.bando, frente = Math.abs(difAngulo(this.rumo, Math.atan2(-g.dir.x, -g.dir.z))) < 1.2; this.visto = 7; if (!this.ciente) { this.ciente = true; B.avisar(this); }
    if (this.estado === 'guarda' && frente && !g.magia) { // só golpe pesado abre a guarda
      if (g.quebra) { this.atordoar(1.6); B.fx.onda(this.pos, 1.8, 0.35, 0xd0a0ff); B.j.hud.combate.titulo('Guarda aberta', 'bom'); return { dano: Math.max(1, this.tirar(g.dano * 0.5)), metal: true }; }
      this.guardou++; this.anima.golpear(REACOES.aparou, 0.02); this.depoisGuarda = 0.3; this.empurrao.set(g.dir.x * 1.6, g.dir.z * 1.6); if (this.guardou >= 3) this.revidar = true; return { dano: 0, metal: true, bloqueou: true };
    }
    let dano = g.dano * (this.estado === 'tonto' ? 1.3 : 1) * (this.estado === 'some' ? 0 : 1); if (this.escudo > 0) { const s = Math.min(this.escudo, dano); this.escudo -= s; dano -= s * 0.75; if (this.escudo <= 0) B.fx.faiscas(this.centro(_a), CIMA, { n: 14, cor: 0x5fe8d8, forca: 5 }); }
    const n = this.tirar(dano); this.luz = 1; this.empurrao.x += (g.dir.x * g.empurra * 1.25) / this.d.massa; this.empurrao.y += (g.dir.z * g.empurra * 1.25) / this.d.massa;
    if (this.vida <= 0) { this.morrer(g); return { dano: n, metal: this.metal, morreu: true, cores: this.d.lasca }; } this.abalo += dano * (g.quebra ? 1.8 : 1);
    const duro = this.d.blindado || this.d.elite, firme = this.estado === 'ataque' && !g.quebra && (duro || this.t > this.at.aviso * 0.7); // golpe quase saindo não se cancela com corte leve
    if (g.atordoa && (g.quebra || !duro)) this.atordoar(g.atordoa * (duro ? 0.75 : 1), true); else if (this.abalo > this.d.firme && !firme && this.estado !== 'tonto') { this.abalo = 0; this.mudar('dor', { durDor: duro ? 0.45 : 0.38 }); this.tocar('dor', 0.03); B.voz(this, 'dor'); }
    return { dano: n, metal: this.metal, cores: this.d.lasca };
  }
  tirar(d) { const n = Math.max(1, Math.round(d)); this.vida = Math.max(0, this.vida - n); return n; }
  /** Orcs e campeões não ficam tontos duas vezes seguidas, a não ser por aparo ou pela própria investida. */
  atordoar(s, golpe) { if (!this.vivo) return; if (golpe && this.d.massa > 1.5) { if (this.bando.t < (this.resiste || 0)) return; this.resiste = this.bando.t + 6; } this.mudar('tonto', { dur: s }); this.tocar('tonto', 0.05); this.abalo = 0; }
  morrer(g) { this.vivo = false; this.mudar('morte'); this.tocar('morte', 0.05); const k = 2.2 / this.d.massa; this.empurrao.set(g.dir.x * (2 + g.empurra) * k * 0.6, g.dir.z * (2 + g.empurra) * k * 0.6); this.bando.voz(this, 'morte'); this.bando.caiu(this); }
  /** Some sem luta: usado quando a prova termina. */
  dissolver() { if (this.estado === 'morte') return; this.vivo = false; this.mudar('morte', { t: 0.75 }); this.semCorpo = true; }

  /* ---------- quadro a quadro ---------- */
  atualizar(dt, x) {
    this.luz = Math.max(0, this.luz - dt * 7); this.u.uLuz.value = this.luz * 0.9 + (this.escudo > 0 ? 0.16 + Math.sin(this.ruidoA * 9) * 0.05 : 0); this.u.uCorLuz.value.set(this.escudo > 0 && this.luz < 0.1 ? 0x5fe8d8 : 0xffe2c0); this.visto = Math.max(0, this.visto - dt); this.ruidoA += dt;
    if (this.pausa > 0) { this.pausa -= dt; this.dentro.position.x = Math.sin(this.pausa * 170) * 0.025; return; } this.dentro.position.x = 0; this.t += dt; this.espera -= dt; this.cd -= dt; this.abalo = Math.max(0, this.abalo - this.d.firme * 0.22 * dt); for (const k in this.recarga) this.recarga[k] -= dt;
    const h = x.heroi; this.dist = Math.hypot(h.x - this.pos.x, h.z - this.pos.z); this.mira = Math.atan2(h.x - this.pos.x, h.z - this.pos.z); this.perceber(dt, x); this.quer = null; this.olhaHeroi = this.ciente; this[this.estado](dt, x); this.mover(dt, x); this.animar(dt, x);
  }
  /** Visão em cone com obstáculos, audição de perto e aviso dos companheiros. */
  perceber(dt, x) {
    if (!this.vivo || (this.tv = (this.tv || 0) - dt) > 0) return; this.tv = 0.18 + Math.random() * 0.06; const olho = _a.set(this.pos.x, this.pos.y + this.altura * 0.85, this.pos.z), alvo = _b.set(x.heroi.x, x.heroi.y + 1.3, x.heroi.z);
    this.ve = x.vivo && this.dist < 17 && (this.ciente || this.dist < 3.6 || Math.abs(difAngulo(this.rumo, this.mira)) < 1.1) && x.mundo.livre(olho, alvo, 0.02) > 0.98;
    if (this.ve) { this.semVer = 0; this.sabe.copy(x.heroi); if (!this.ciente && this.estado === 'ronda') { this.ciente = true; this.bando.avisar(this); this.mudar('alerta', { dur: this.d.elite || this.tipo === 'orc' ? 1.2 : 0.75 }); this.tipo === 'lobo' ? this.tocar('uivo') : this.tocar(this.tipo === 'orc' || this.tipo === 'corrompido' ? 'urro' : 'alerta'); this.bando.voz(this, 'alerta'); } } else this.semVer += 0.2;
  }
  nascer(dt) { if (this.t < this.atraso) return; const k = (this.t - this.atraso) / 1.1; if (this.oculto) { this.oculto = false; this.grupo.visible = this.contato.visible = true; this.bando.fenda(this); } this.u.uSome.value = 1 - suavizar(0, 0.85, k); this.fundo = -(1 - suavizar(0, 0.9, k)) * this.altura * 0.85; if (k >= 1) { this.fundo = 0; this.u.uSome.value = 0; this.vivo = true; this.mudar(this.bando.furia ? 'luta' : 'ronda'); if (this.bando.furia) this.ciente = true; } }
  /** Sem saber do herói: vigia o entorno e anda entre pontos próximos. */
  ronda(dt) { if (this.ciente) return this.mudar('luta'); if (this.bando.barulho && this.bando.t > this.bando.barulho + 1.6 + this.lado * 0.7) { this.ciente = true; return; } if (!this.meta || Math.hypot(this.meta.x - this.pos.x, this.meta.z - this.pos.z) < 0.6 || this.t > 5) { if ((this.descansa = (this.descansa || 0) - dt) > 0) { this.rumo += Math.sin(this.ruidoA * 0.7) * 0.5 * dt; return; } const a = Math.random() * 6.28, r = 1 + Math.random() * 2.5; this.meta = { x: this.casa.x + Math.sin(a) * r, z: this.casa.z + Math.cos(a) * r }; this.descansa = 1 + Math.random() * 1.8; this.t = 0; } this.quer = { ...this.meta, v: this.d.passo * 0.75 }; }
  alerta() { this.virar(5); if (this.t > this.dur) { this.parar(); this.mudar('luta'); } }
  virar(v, dt = this.dt) { this.rumo += limitar(difAngulo(this.rumo, this.mira), -v * dt, v * dt); }

  luta(dt, x) {
    if (!x.vivo) return this.mudar('festa'); const d = this.d, D = this.dist; if (this.revidar) { this.revidar = false; this.guardou = 0; return this.atacar('corte'); }
    if (this.semVer > 1.4) { if (Math.hypot(this.sabe.x - this.pos.x, this.sabe.z - this.pos.z) > 1.2) this.quer = { x: this.sabe.x, z: this.sabe.z, v: d.corrida * 0.8 }; else { this.sabe.copy(x.heroi); } return; } // foi até onde viu por último e reencontra o rastro
    if (this.pensar(dt, x)) return; // reação própria do tipo
    if (this.espera <= 0) { const id = this.escolher(); if (id && this.bando.vez(this, ATAQUES[this.tipo][id])) return this.atacar(id); }
    // posição no cerco: contorna o herói pelo arco em vez de atravessar
    const h = x.heroi, ang = Math.atan2(this.pos.x - h.x, this.pos.z - h.z), pronto = this.espera <= 0.15 && !d.longe, vaga = this.vaga ?? ang; let dv = difAngulo(ang, vaga), R = d.anel + Math.sin(this.ruidoA * 0.8) * 0.5; if (pronto) R = Math.min(R, this.alcanceMin()); if (d.longe && D < d.anel * 0.6) dv += this.lado * 0.4;
    const passo = limitar(dv, -0.75, 0.75), px = h.x + Math.sin(ang + passo) * R, pz = h.z + Math.cos(ang + passo) * R, falta = Math.hypot(px - this.pos.x, pz - this.pos.z); if (falta > 0.35) this.quer = { x: px, z: pz, v: D > R + 2.5 || falta > 3.4 ? d.corrida : d.passo * (Math.abs(dv) > 0.5 ? 1.35 : 1) };
  }
  alcanceMin() { let m = 9; for (const k in ATAQUES[this.tipo]) { const a = ATAQUES[this.tipo][k]; if (a.de && a.de[0] === 0) m = Math.min(m, a.de[1] - 0.35); } return m; }
  escolher() { const o = []; for (const k in ATAQUES[this.tipo]) { const a = ATAQUES[this.tipo][k]; if (!a.de || (this.recarga[k] || 0) > 0 || this.dist < a.de[0] || this.dist > a.de[1]) continue; if ((a.linha || a.distante) && !this.ve) continue; o.push(k); } return o.length ? o[Math.floor(Math.random() * o.length)] : null; }

  /** Manias de cada criatura. Devolve true quando assume o quadro. */
  pensar(dt, x) {
    const C = this.bando.j.combate, D = this.dist, golpeando = C.estado === 'golpe' && C.t < (C.g?.janela[0] || 0) + 0.02 && Math.abs(difAngulo(this.bando.j.rumo, this.mira + Math.PI)) < 0.9;
    if (this.tipo === 'goblin' && golpeando && D < 2.7 && this.cd <= 0) { this.cd = 2.6; if (Math.random() < 0.45) { this.saltar(Math.random() < 0.5 ? 1.25 * this.lado : Math.PI, 5.6); return true; } }
    if (this.tipo === 'lobo' && golpeando && D < 2.6 && this.cd <= 0) { this.cd = 3; if (Math.random() < 0.35) { this.saltar(1.4 * this.lado, 6.4); return true; } }
    if (this.tipo === 'corrompido' && this.cd <= 0 && D < 3 && golpeando && Math.random() < 0.75) { this.mudar('guarda', { dur: 1.4 + Math.random() * 0.8 }); this.tocar('guarda', 0.07); this.cd = 3.4; this.guardou = 0; this.bando.audio.escudo(); return true; }
    if (this.tipo === 'espectro') { if (D < 2.4 && this.cd <= 0 && (this.recarga.nova || 0) > 0) { this.sumir(); return true; } if ((this.tEsc = (this.tEsc ?? 3) - dt) <= 0) { const a = this.bando.vivos.filter((o) => o !== this && o.vivo && o.ciente && !o.escudo && Math.hypot(o.pos.x - this.pos.x, o.pos.z - this.pos.z) < 11).sort((p, q) => p.vida / p.max - q.vida / q.max)[0]; this.tEsc = a ? 7 : 1.5; if (a) { a.escudo = 45; this.bando.elo(this, a); } } }
    if (this.d.longe && D < this.d.anel * 0.48) { const h = x.heroi, a = Math.atan2(this.pos.x - h.x, this.pos.z - h.z) + this.lado * 0.45; if (this.preso > 0.5) this.lado *= -1, (this.preso = 0); this.quer = { x: h.x + Math.sin(a) * this.d.anel, z: h.z + Math.cos(a) * this.d.anel, v: this.d.corrida }; if (this.espera > 0 || D > 2.2) return true; } // recua para manter distância
    return false;
  }
  saltar(giro, v) { const a = this.mira + giro; this.mudar('salta', { sx: Math.sin(a) * v, sz: Math.cos(a) * v }); this.tocar('salta', 0.03); }
  salta() { const k = this.t > 0.08 && this.t < 0.38 ? 1 : 0; this.vel.set(this.sx * k, this.sz * k); this.trava = true; if (this.t > 0.46) { this.mudar('luta'); this.espera = Math.min(this.espera, 0.5); } }
  sumir() { this.mudar('some'); this.cd = 4.5; this.bando.voz(this, 'some'); this.bando.fx.poeira(this.pos, { n: 10, cor: 0x3f7f88, forca: 2 }); }
  some(dt, x) { const t = this.t; this.trava = true; this.vel.set(0, 0); this.u.uSome.value = t < 0.35 ? t / 0.35 : 1 - suavizar(0.45, 0.85, t); if (t > 0.38 && !this.pulou) { this.pulou = true; const h = x.heroi, p = this.bando.lugar(h, this.d.anel, Math.atan2(this.pos.x - h.x, this.pos.z - h.z) + Math.PI * (0.6 + Math.random() * 0.8), this.raio); this.pos.set(p.x, this.bando.mundo.altura(p.x, p.z), p.z); this.rumo = Math.atan2(h.x - p.x, h.z - p.z); } if (t > 0.88) { this.pulou = false; this.u.uSome.value = 0; this.mudar('luta'); this.espera = Math.min(this.espera, 0.4); } }
  guarda(dt, x) { this.virar(4); this.trava = true; this.vel.set(0, 0); if (this.depoisGuarda > 0 && (this.depoisGuarda -= dt) <= 0) this.tocar('guarda', 0.05); if (this.revidar) { this.revidar = false; this.guardou = 0; return this.atacar('estocada', 'corte'); } if (this.t > this.dur || this.dist > 4.5 || !x.vivo) { this.parar(); this.mudar('luta'); this.espera = 0.2; } }
  dor() { this.trava = true; this.vel.set(0, 0); if (this.t > this.durDor) { this.parar(0.15); this.mudar('luta'); this.espera = this.d.elite ? 0.05 : Math.max(this.espera, 0.35); } }
  tonto() { this.trava = true; this.vel.set(0, 0); if (this.t > this.dur) { this.parar(0.25); this.mudar('luta'); this.espera = 0.5; } }
  recuo(dt, x) { if (this.t > this.dur) return this.mudar('luta'); const a = this.mira + Math.PI + this.lado * 0.6; this.quer = { x: this.pos.x + Math.sin(a) * 2, z: this.pos.z + Math.cos(a) * 2, v: this.d.passo * 1.7 }; }
  festa(dt, x) { if (x.vivo) return this.mudar('luta'); if (this.t > 0.6 && !this.festejou) { this.festejou = true; this.tocar(this.tipo === 'lobo' ? 'uivo' : 'urro'); this.bando.voz(this, 'alerta'); } if (this.t > 5) this.festejou = false; }

  /* ---------- ataque ---------- */
  atacar(id, sentido) {
    const a = ATAQUES[this.tipo][id]; this.mudar('ataque', { at: a, idAt: sentido || id }); this.bateu = false; this.trava = true; this.rumoAt = this.mira; this.recarga[id] = a.linha ? 3.4 : a.forte ? 2.4 : 0.4; if (id === 'nova') this.recarga.nova = 6; this.tiros = 0;
    if (a.pose) this.anima.golpear(a.pose); else this.anima.golpear({ k: a.k, dur: a.gd || a.dur }, 0.12); if (this.flecha) this.flecha.visible = !!a.distante; this.aviso = this.bando.fx.pedirAviso(); this.bando.voz(this, 'ataque', a.forte);
  }
  /** Os golpes copiados do herói esticam o preparo até o aviso terminar; depois correm no tempo normal. */
  ritmo(a) { if (!a.gt) return 1; const pre = a.gt[0] * 0.72, t = this.t; return t < a.aviso * 0.86 ? pre / (a.aviso * 0.86) : t < a.aviso ? (a.gt[0] - pre) / (a.aviso * 0.14) : 0.8; }
  ataque(dt, x) {
    const a = this.at, t = this.t, B = this.bando, h = x.heroi; this.trava = true; this.dtA = this.ritmo(a); const f = t / a.aviso, travou = a.distante ? 0.8 : a.linha ? 0.72 : 0.78; if (f < travou) this.virar(a.linha || a.distante ? 5.5 : 3.6, dt);
    if (f < 1 || t < a.janela[1]) this.avisar(a, limitar(f)); else this.largarAviso(); if (f > 0.72 && !this.brilhou) { this.brilhou = true; this.ponta(_a); B.fx.p.soltar(_a, _b.set(0, 0, 0), a.forte ? 0xff8a3a : 0xffffff, a.forte ? 1.1 : 0.7, 0.24, { forma: 2 }); }
    let v = 0; if (a.avanco && t > a.avanco[0] && t < a.avanco[1]) { let m = a.avanco[2]; if (!a.linha) m = Math.min(m, Math.max(0, this.dist - this.raio - 0.75) + 0.1); v = m / (a.avanco[1] - a.avanco[0]); if (!a.linha && this.dist < this.raio + 0.85) v = 0; } this.vel.set(Math.sin(this.rumo) * v, Math.cos(this.rumo) * v); if (a.corre) this.poeirou = (this.poeirou || 0) - dt; if (a.corre && v && this.poeirou <= 0) { this.poeirou = 0.08; B.fx.poeira(this.pos, { n: 3, r: 0.3, forca: 1.2, tam: 0.8 }); }
    if (a.corre && v && this.encostou && this.vel.length() > 1) { B.fx.estilhacar(this.pos, 8, 0.4, 4); B.audio.baque(); B.j.cam.tremer(0.25); B.j.hud.combate.titulo('Bateu de cara', 'bom'); return this.atordoar(2.1); }
    if (t >= a.janela[0] && !this.soou) { this.soou = true; B.somAtaque(a); if (a.distante) { if (this.flecha) this.flecha.visible = false; this.atirar(a, x); } if (this.idAt === 'nova' || a.arco === 360) { B.fx.onda(this.pos, a.alcance + 0.5, 0.5, 0x4fe0d0); B.fx.poeira(this.pos, { n: 14, cor: 0x3f7f88, forca: 4, tam: 1.1 }); } }
    if (!a.distante && !this.bateu && t >= a.janela[0] && t <= a.janela[1] && x.vivo) {
      const g = Math.abs(difAngulo(this.rumo, this.mira)); if (this.dist < a.alcance + 0.3 && (this.dist < this.raio + 0.5 || g < (a.arco / 2) * RAD + 0.1) && Math.abs(h.y - this.pos.y) < 1.5) { this.bateu = true; const r = x.ferir(Math.round(a.dano * DANO), this, { forte: a.forte }); if (this.estado !== 'ataque') return; if (r === 'esquivou') this.bateu = 'errou'; if (r === 'bloqueou' && !this.d.blindado && !this.d.elite) this.empurrao.set(-Math.sin(this.rumo) * 3, -Math.cos(this.rumo) * 3); }
    }
    if (a.chao && t > a.janela[1] - 0.04 && !this.rachou) { this.rachou = true; x.impacto(_c.set(this.pos.x + Math.sin(this.rumo) * a.chao, this.pos.y, this.pos.z + Math.cos(this.rumo) * a.chao)); }
    if (t >= a.dur || (a.segue && t > a.janela[1] + 0.12 && this.dist < 3.2 && x.vivo && !this.decidiu)) { if (t < a.dur) { this.decidiu = true; if (Math.random() > (a.chance ?? 0.75)) return; } const segue = t < a.dur && a.segue; this.limpaAt(); if (segue) return this.atacar(segue); this.parar(0.2); this.espera = sorteia(...this.d.espera) * B.calma; const leve = this.tipo === 'goblin' || this.tipo === 'lobo'; this.lado = Math.random() < 0.5 ? 1 : -1; this.mudar(leve ? 'recuo' : 'luta', { dur: 0.45 + Math.random() * 0.5 }); }
  }
  limpaAt() { this.brilhou = this.soou = this.rachou = this.decidiu = false; if (this.flecha) this.flecha.visible = false; this.dtA = 1; }
  avisar(a, f) { if (this.aviso < 0) return; const F = this.bando.fx, cor = a.magia ? 0x35d8c8 : a.forte ? 0xff7a10 : 0xff3a1a; if (a.linha) { const c = a.distante ? Math.min(a.alcance, this.dist + 2) : a.avanco[2] + a.alcance * 0.7; F.setor(this.aviso, this.pos, this.rumo, c, a.linha, f, cor, true); } else if (!a.distante) F.setor(this.aviso, this.pos, this.rumo, a.alcance, Math.min(6.283, a.arco * RAD), f, cor); }
  ponta(v) { if (this.tipo === 'lobo') return this.corpo.boca(v); const m = this.corpo.ossos[this.tipo === 'esqueleto' ? 'maoE' : 'maoD'].matrixWorld; return v.set(0, pegada(this.corpo.prop), { orc: 1, goblin: 0.42, corrompido: 0.95 }[this.tipo] || 0.1).applyMatrix4(m); }
  atirar(a, x) {
    const B = this.bando, h = x.heroi; if (this.tipo === 'esqueleto') { this.ponta(_a); _b.set(Math.sin(this.rumo), 0, Math.cos(this.rumo)); _b.y = limitar((h.y + 1.15 - _a.y) / Math.max(2, this.dist), -0.35, 0.35); B.tiros.soltar('flecha', _a, _b, { vel: 17, dano: Math.round(a.dano * DANO), dono: this }); }
    else for (let i = -1; i <= 1; i++) { this.centro(_a); const g = this.rumo + i * 0.5; _a.x += Math.sin(g) * 0.7; _a.z += Math.cos(g) * 0.7; _a.y += 0.2; B.tiros.soltar('orbe', _a, _b.set(Math.sin(g), 0, Math.cos(g)), { vel: 6.2 + i * 0.4, dano: Math.round(a.dano * DANO), dono: this, vida: 3, curva: 0.9 }); }
  }

  /* ---------- corpo ---------- */
  mover(dt, x) {
    const p = this.pos, v = this.vel, B = this.bando; this.dt = dt; if (!this.trava) {
      const q = this.quer; let ax = 0, az = 0; if (q) { if ((this.tDir -= dt) <= 0) { this.tDir = 0.13 + Math.random() * 0.05; B.rota(this, q, x); } ax = this.dir.x * q.v; az = this.dir.y * q.v; } const k = 1 - Math.exp(-(q ? 7 : 11) * dt); v.x += (ax - v.x) * k; v.y += (az - v.y) * k;
    } this.trava = false;
    const E = this.empurrao, ox = p.x, oz = p.z, mx = (v.x + E.x) * dt, mz = (v.y + E.y) * dt; E.multiplyScalar(Math.exp(-7 * dt)); if (this.estado === 'nascer') return this.assentar(dt); const n = Math.max(1, Math.ceil(Math.hypot(mx, mz) / 0.25)); this.encostou = false; for (let i = 0; i < n; i++) { p.x += mx / n; p.z += mz / n; if (x.mundo.resolver(p, this.raio)) this.encostou = true; } B.conter(p, this.raio);
    this.real = dt > 0 ? Math.hypot(p.x - ox, p.z - oz) / dt : 0; if (this.quer && this.real < this.quer.v * 0.3) this.preso = (this.preso || 0) + dt; else this.preso = 0; if (this.encostou && this.real > 1.5) this.encostou = false; const mov = Math.hypot(v.x, v.y);
    if (this.estado === 'luta' || this.estado === 'recuo' || this.estado === 'ronda') { const correndo = mov > this.d.passo * 1.45 && (this.dist > this.d.anel * 0.9 || this.tipo === 'lobo' || this.d.longe) && this.estado !== 'recuo'; const alvo = this.ciente && !correndo && this.semVer < 1 ? this.mira : mov > 0.25 ? Math.atan2(v.x, v.y) : this.rumo; const g = difAngulo(this.rumo, alvo) * (1 - Math.exp(-9 * dt)); this.rumo += g; this.giro = dt > 0 ? g / dt : 0; } else this.giro = 0; this.assentar(dt);
  }
  assentar(dt) { const p = this.pos, y = this.bando.mundo.altura(p.x, p.z); p.y = aproximar(p.y, y, 18, dt); this.grupo.position.copy(p); this.grupo.rotation.y = this.rumo; this.contato.position.set(p.x, y + 0.03, p.z); this.contato.rotation.y = this.rumo; }
  animar(dt, x) {
    let s = 1, tor = 0; const v = this.vel, mov = this.estado === 'ataque' && !this.at?.corre ? 0 : Math.min(Math.hypot(v.x, v.y), this.d.corrida * 1.6), oc = this.anima.ocupado; if (mov > 0.2 && this.estado !== 'ataque') { const a = difAngulo(this.rumo, Math.atan2(v.x, v.y)); s = Math.abs(a) > 1.75 ? -1 : 1; tor = limitar(s > 0 ? a : difAngulo(Math.PI, a), -0.9, 0.9); }
    const olhar = this.ciente && !oc ? [limitar(difAngulo(this.rumo, this.mira), -1.2, 1.2), 0] : [0, 0]; this.anima.atualizar(dt * (this.dtA || 1), this.d.flutua || (oc && !this.at?.corre) ? 0 : mov, { sentido: s, torcao: tor, olhar, alerta: true, tenso: this.ciente && mov < 3, incl: limitar(-this.giro * 0.02, -0.14, 0.14) });
    if (this.at?.corre && v.length() > 1) this.pernas(dt); if (this.d.flutua) { this.dentro.position.y += this.vivo ? this.d.flutua + Math.sin(this.ruidoA * 2.1) * 0.08 : 0; const c = Math.cos(this.rumo), n = Math.sin(this.rumo), fr = v.x * n + v.y * c, la = v.x * c - v.y * n; this.dentro.rotation.x = aproximar(this.dentro.rotation.x, fr * 0.09, 6, dt); this.dentro.rotation.z = aproximar(this.dentro.rotation.z, -la * 0.07, 6, dt); } if (this.fundo) this.dentro.position.y += this.fundo; if (this.estado === 'morte') this.dentro.position.y += this.d.flutua ? -Math.min(0.5, this.t * 0.7) : this.tomba || 0;
    if (this.corda) this.puxar(); if (this.tipo === 'corrompido' && this.vivo && (this.fum = (this.fum || 0) - dt) < 0) { this.fum = 0.22; this.bando.fx.p.soltar(this.centro(_a).add(_b.set((Math.random() - 0.5) * 0.5, 0.3, (Math.random() - 0.5) * 0.4)), _b.set(0, 0.7, 0), 0x5a208a, 0.5, 0.9, { forma: 1 }); }
  }
  /** Investida: o tronco segue o golpe e as pernas correm. */
  pernas(dt) { const o = this.corpo.ossos; this.fc = (this.fc || 0) + dt * 13; for (const [s, f] of [['E', 0], ['D', Math.PI]]) { const c = Math.sin(this.fc + f); o['coxa' + s].rotation.set(-0.5 - c * 0.75, 0, 0); o['canela' + s].rotation.set(0.7 + Math.max(0, Math.cos(this.fc + f)) * 1.0, 0, 0); } }
  /** A corda do arco vai até a mão que puxa. */
  puxar() { const g = this.corda.geometry.attributes.position; if (this.flecha.visible && this.t > 0.3) { _q.set(0, pegada(this.corpo.prop), 0).applyMatrix4(this.corpo.ossos.maoD.matrixWorld); this.arma.worldToLocal(_q); g.setXYZ(1, 0, limitar(_q.y, -0.2, 0.2), limitar(_q.z, 0.13, 0.72)); } else g.setXYZ(1, 0, 0, 0.13); g.needsUpdate = true; }
  morte(dt) {
    if (this.tipo !== 'lobo' && !this.semCorpo && !this.d.flutua) { const k = suavizar(0.08, 0.5, this.t) ** 1.6, q = Math.max(0, Math.sin((this.t - 0.5) * 14)) * Math.exp(-(this.t - 0.5) * 9) * (this.t > 0.5 ? 0.09 : 0); this.dentro.rotation.x = -1.5 * k + q; this.tomba = k * this.raio * 0.42; }
    this.trava = true; this.vel.set(0, 0); if (this.t < 0.8 && !this.semCorpo) return; const k = (this.t - 0.8) / 0.9; this.u.uSome.value = limitar(k); this.contato.material.opacity = 0.55 * (1 - limitar(k)); if (Math.random() < 0.6 && k < 0.9) { this.centro(_a); _a.y = this.pos.y + Math.random() * (this.semCorpo ? this.altura : 0.5); _a.x += (Math.random() - 0.5) * 1.1; _a.z += (Math.random() - 0.5) * 1.1; this.bando.fx.p.soltar(_a, _b.set(0, 1.2 + Math.random(), 0), this.d.brasa, 0.07, 0.7, { grav: -1 }); }
    if (k >= 1) { this.semCorpo = false; this.oculto = true; this.grupo.visible = this.contato.visible = false; this.contato.material.opacity = 0.55; this.morreu = true; }
  }
}
