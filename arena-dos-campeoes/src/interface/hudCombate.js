// HUD de combate: botões, vida, fôlego, fúria, recarga, números de dano, barras dos alvos e contador de golpes.
import * as T from 'three';
import { $ } from './hud.js';
import { RECARGA, CUSTO } from '../combate/combate.js';
const _v = new T.Vector3(), BOTOES = { r: '#btR', p: '#btP', e: '#btE', h: '#btH', u: '#btU' };

export class HudCombate {
  constructor(jogo) {
    this.j = jogo; this.ant = {}; const seg = $('#btD'), E = jogo.entrada;
    for (const k in BOTOES) { const b = $(BOTOES[k]); b.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); b.classList.add('ap'); jogo.combate.pedir(k); }); for (const n of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(n, () => b.classList.remove('ap')); }
    seg.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); seg.setPointerCapture?.(e.pointerId); E.guarda = E.ativo; seg.classList.add('ap'); }); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) seg.addEventListener(n, () => { E.guarda = false; seg.classList.remove('ap'); });
    $('#combate').addEventListener('contextmenu', (e) => e.preventDefault());
    this.num = Array.from({ length: 16 }, () => { const d = document.createElement('div'); $('#numeros').append(d); return { d, t: 9, p: new T.Vector3(), x: 0 }; }); this.i = 0;
    this.barras = []; this.sobra = []; for (const a of jogo.combate.alvos) this.vigiar(a); this.setas = Array.from({ length: 4 }, () => { const d = document.createElement('div'); $('#perigos').append(d); return d; });
  }
  /** Dá uma barra de vida ao alvo; as barras são reaproveitadas. */
  vigiar(a) { let b = this.sobra.pop(); if (!b) { const d = document.createElement('div'); d.innerHTML = '<b></b><i><u></u><s></s></i>'; $('#barras').append(d); b = { d, u: $('u', d), s: $('s', d) }; } Object.assign(b, { a, v: -1, on: false }); b.d.style.opacity = 0; $('b', b.d).textContent = a.nome; b.d.className = a.inimigo ? (a.max > 200 ? 'elite' : 'comum') : ''; this.barras.push(b); }
  largar(a) { const k = this.barras.findIndex((b) => b.a === a); if (k < 0) return; const [b] = this.barras.splice(k, 1); b.d.style.opacity = 0; b.a = null; this.sobra.push(b); }
  /** Escreve um número flutuante na posição do acerto. */
  numero(p, txt, tipo) { if (!this.j.save.d.cfg.numeros) return; const n = this.num[(this.i = (this.i + 1) % 16)]; n.t = 0; n.p.copy(p); n.x = (Math.random() - 0.5) * 46; n.d.textContent = txt; n.d.className = tipo; n.tipo = tipo; }
  titulo(txt, tipo = '') { const e = $('#feito'); e.className = tipo; e.textContent = txt; void e.offsetWidth; e.classList.add('on'); $('#lugar').classList.remove('on'); clearTimeout(this.tt); this.tt = setTimeout(() => e.classList.remove('on'), 1100); }
  negar(k) { const b = $(k === 'e' ? '#folego' : BOTOES[k]); b.classList.remove('nega'); void b.offsetWidth; b.classList.add('nega'); }
  ferido() { const e = $('#ferida'); e.classList.remove('on'); void e.offsetWidth; e.classList.add('on'); }
  caido(v) { document.body.classList.toggle('caido', v); if (v) this.titulo(this.j.provas?.ativa ? 'Derrotado' : 'Derrotado no treino', 'mau'); }
  por(k, v, fn) { if (this.ant[k] !== v) { this.ant[k] = v; fn(v); } }
  atualizar(dt, cam, l, a, zona) {
    const C = this.j.combate, A = C.at, on = zona || C.quente > 0 || C.vida < A.vida; this.por('on', on, (v) => document.body.classList.toggle('luta', v)); if (on) {
      this.por('vida', Math.ceil(C.vida), (v) => { $('#vida u').style.width = $('#vida s').style.width = (v / A.vida) * 100 + '%'; $('#vida b').textContent = `${v}/${A.vida}`; }); this.por('baixa', C.vida < A.vida * 0.3, (v) => document.body.classList.toggle('baixa', v));
      this.por('folego', Math.round(C.folego), (v) => { $('#folego u').style.width = (v / A.folego) * 100 + '%'; $('#btE').classList.toggle('sem', v < CUSTO.esquiva); }); this.por('furia', Math.floor(C.furia), (v) => { const b = $('#btU'); b.style.setProperty('--k', v / 100); b.classList.toggle('cheio', v >= 100); });
      this.por('rec', Math.ceil(C.recarga * 10), (v) => { const b = $('#btH'); b.style.setProperty('--k', 1 - v / 10 / RECARGA); b.classList.toggle('espera', v > 0); $('b', b).textContent = v > 0 ? Math.ceil(v / 10) : ''; }); this.por('contra', C.contra > 0, (v) => $('#btR').classList.toggle('contra', v));
      this.por('combo', C.combo, (v) => { const e = $('#golpes'); e.classList.toggle('on', v > 1); if (v > 1) { $('b', e).textContent = v; $('span', e).textContent = `${C.comboDano} de dano`; e.classList.remove('pulsa'); void e.offsetWidth; e.classList.add('pulsa'); } });
    }
    const tela = (p) => { _v.copy(p).project(cam); return _v.z < 1 && Math.abs(_v.x) < 1.1 && Math.abs(_v.y) < 1.1; };
    for (const n of this.num) { if (n.t > 1.05) continue; n.t += dt; const vis = n.t <= 0.95 && tela(n.p); if (!vis) { n.d.style.opacity = 0; n.t = n.t > 0.95 ? 9 : n.t; continue; } const k = n.t / 0.95, e = n.t < 0.09 ? 0.6 + n.t * 8 : Math.max(1, 1.32 - (n.t - 0.09) * 3.2); n.d.style.opacity = k > 0.65 ? ((1 - k) / 0.35).toFixed(2) : 1; n.d.style.transform = `translate(${((_v.x * 0.5 + 0.5) * l + n.x * (0.4 + k)).toFixed(1)}px,${((0.5 - _v.y * 0.5) * a - 62 * (1 - (1 - k) ** 2)).toFixed(1)}px) translate(-50%,-50%) scale(${e.toFixed(2)})`; }
    // setas na borda: alguém fora da tela está preparando um golpe
    let k = 0; for (const { a: q } of this.barras) { if (!q.inimigo || q.estado !== 'ataque' || q.t > q.at.janela[0] || k > 3 || tela(q.centro(_c))) continue; const e = this.setas[k++]; q.centro(_v).applyMatrix4(cam.matrixWorldInverse); const g = Math.atan2(_v.x, -_v.z); e.style.opacity = 1; e.style.transform = `translate(${(l / 2 + Math.sin(g) * Math.min(l * 0.4, a * 0.62)).toFixed(0)}px,${(a / 2 - Math.cos(g) * a * 0.33).toFixed(0)}px) rotate(${g.toFixed(2)}rad)`; } for (; k < 4; k++) if (this.setas[k].style.opacity !== '0') this.setas[k].style.opacity = 0;
    for (const b of this.barras) { const q = b.a, vis = q.visto > 0 && q.vivo && tela(_c.set(q.pos.x, q.pos.y + q.altura + 0.42, q.pos.z)); if (vis !== b.on) { b.on = vis; b.d.style.opacity = vis ? 1 : 0; } if (vis) b.d.style.transform = `translate(${((_v.x * 0.5 + 0.5) * l).toFixed(1)}px,${((0.5 - _v.y * 0.5) * a).toFixed(1)}px) translate(-50%,-100%)`; if (q.vida !== b.v) { b.v = q.vida; b.u.style.width = b.s.style.width = (Math.max(0, q.vida) / q.max) * 100 + '%'; } }
  }
}
const _c = new T.Vector3();
