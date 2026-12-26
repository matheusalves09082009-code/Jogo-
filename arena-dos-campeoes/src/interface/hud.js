// HUD do lobby: retrato, moedas, missão em destaque, placas dos locais, avisos e diálogo.
import * as T from 'three';
import { MISSOES } from '../dados/missoes.js';
export const $ = (s, r = document) => r.querySelector(s);
export const icone = (n) => `<svg viewBox="0 0 24 24" aria-hidden="true"><use href="#i-${n}"/></svg>`;
const _v = new T.Vector3();

export class Hud {
  constructor(jogo) {
    this.j = jogo; this.raiz = $('#hud'); this.placas = [];
    $('#cameraBt').onclick = () => jogo.trocarCamera(); $('#configBt').onclick = () => jogo.abrir('config'); $('#missoesBt').onclick = () => jogo.abrir('quadro'); $('#perfil').onclick = () => jogo.abrir('salao'); $('#usar').onclick = () => jogo.interagir();
    $('#fala .botao').onclick = () => jogo.avancarFala();
  }
  mostrar(v) { this.raiz.hidden = !v; document.body.classList.toggle('jogando', v); }
  esconder(v) { document.body.classList.toggle('ocupado', v); }
  criarPlacas(locais) { for (const l of locais) { const d = document.createElement('div'); d.textContent = l.nome; $('#placas').append(d); this.placas.push({ l, d, op: -1 }); } }
  /** Projeta as placas na tela; só escreve no DOM quando algo muda. */
  atualizarPlacas(cam, p, l, a, visitados) {
    for (const x of this.placas) {
      _v.copy(x.l.placa); const d = Math.hypot(_v.x - p.x, _v.z - p.z); _v.project(cam); const fora = _v.z > 1 || Math.abs(_v.x) > 1.15 || Math.abs(_v.y) > 1.1, op = fora ? 0 : Math.round(Math.min(1, Math.max(0, Math.min((52 - d) / 14, (d - 6.5) / 2.5))) * 20) / 20;
      if (op !== x.op) { x.op = op; x.d.style.opacity = op; } if (op) { const s = Math.min(1.12, Math.max(0.74, 17 / d)); x.d.style.transform = `translate(${((_v.x * 0.5 + 0.5) * l).toFixed(1)}px,${((0.5 - _v.y * 0.5) * a).toFixed(1)}px) translate(-50%,-50%) scale(${s.toFixed(2)})`; }
      const novo = !visitados.includes(x.l.id); if (novo !== x.novo) { x.novo = novo; x.d.classList.toggle('novo', novo); }
    }
  }
  dados(s) {
    const d = s.d; $('#moedas b').textContent = d.moedas.toLocaleString('pt-BR'); $('#nivel').textContent = d.nivel; $('#xp').style.width = (d.xp / s.xpPara(d.nivel)) * 100 + '%';
    const pend = MISSOES.filter((m) => !d.missoes[m.id]), pronta = pend.find((m) => m.feito(d.stats) >= m.meta), m = pronta || pend.sort((a, b) => b.feito(d.stats) / b.meta - a.feito(d.stats) / a.meta)[0], b = $('#missoesBt');
    const tx = pronta ? 'Recompensa pronta' : m ? `${m.nome} ${m.feito(d.stats)}/${m.meta}` : 'Desafios completos'; if (tx !== this.tx) { this.tx = tx; b.innerHTML = icone('pergaminho') + '<span></span>'; $('span', b).textContent = tx; b.classList.toggle('pronta', !!pronta); }
  }
  usar(txt) { const b = $('#usar'); if (txt === this.uso) return; this.uso = txt; b.hidden = !txt; if (txt) $('span', b).textContent = txt; }
  lugar(nome, sub) { const e = $('#lugar'); $('b', e).textContent = nome; $('span', e).textContent = sub || ''; e.classList.add('on'); clearTimeout(this.tl); this.tl = setTimeout(() => e.classList.remove('on'), 2400); }
  /** Durante uma prova os avisos esperam, para não cobrir a luta; saem juntos no fim. */
  soltarAvisos() { this.guardarAvisos = false; const l = this.guardados || []; this.guardados = []; l.forEach((a) => this.aviso(...a)); }
  aviso(txt, ic = 'check') { if (this.guardarAvisos) { (this.guardados ??= []).push([txt, ic]); return; } const p = document.createElement('p'); p.innerHTML = icone(ic); p.append(txt); const c = $('#avisos'); if (c.children.length > 2) c.firstChild.remove(); c.append(p); setTimeout(() => p.classList.add('fim'), 2600); setTimeout(() => p.remove(), 3100); }
  fala(nome, txt, ultima) { const f = $('#fala'); this.esconder(!!nome); f.hidden = !nome; if (nome) { $('b', f).textContent = nome; $('p', f).textContent = txt; $('.botao', f).textContent = ultima ? 'Até mais' : 'Continuar'; } }
}
