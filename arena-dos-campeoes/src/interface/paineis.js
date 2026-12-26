// Painéis dos locais. O que ainda não existe aparece dito com todas as letras, sem botão de enfeite.
import { $, icone } from './hud.js';
import { CAMPEOES, CAPAS, ARENAS, MODOS_JOGO, TITAS } from '../dados/campeoes.js';
import { MISSOES } from '../dados/missoes.js';
import { PERFIS } from '../nucleo/qualidade.js';

const cab = (t, s) => `<header><div><h2>${t}</h2><p>${s}</p></div><button class="fechar" aria-label="Fechar"></button></header>`;
const nota = (t) => `<p class="nota">${icone('cadeado')}<span>${t}</span></p>`;
const premio = (n) => `<span class="premio">${icone('moeda')}${n}</span>`;

export class Paineis {
  constructor(jogo) {
    this.j = jogo; this.el = $('#painel'); this.aberto = null; this.sel = 'guerreiro';
    this.el.addEventListener('click', (e) => { if (e.target === this.el && !this.vitrine) return jogo.fechar(); const b = e.target.closest('button'); if (!b) return; if (b.classList.contains('fechar')) return jogo.fechar(); if (b.dataset.a) this.acao(b.dataset.a, b.dataset.v, b); });
    this.el.addEventListener('input', (e) => { const k = e.target.dataset.cfg; if (!k) return; jogo.save.d.cfg[k] = e.target.type === 'checkbox' ? e.target.checked : +e.target.value; jogo.aplicarConfig(k); });
    let x = null; this.el.addEventListener('pointerdown', (e) => { if (this.vitrine && !e.target.closest('section')) x = e.clientX; }); addEventListener('pointermove', (e) => { if (x !== null) { jogo.vitrine.girar((e.clientX - x) * 0.011); x = e.clientX; } }); addEventListener('pointerup', () => (x = null));
  }
  get vitrine() { return this.aberto === 'salao' || this.aberto === 'mercador'; }
  abrir(id) { this.aberto = id; if (id === 'salao') this.sel = 'guerreiro'; if (id === 'mercador') this.prova = this.j.save.d.capa; this.el.hidden = false; this.desenhar(); $('section', this.el).focus({ preventScroll: true }); }
  fechar() { this.aberto = null; this.el.hidden = true; this.el.innerHTML = ''; }
  desenhar() { const y = $('.rola', this.el)?.scrollTop || 0; this.el.classList.toggle('vitrine', this.vitrine); this.el.innerHTML = `<section class="moldura" role="dialog" aria-modal="true" tabindex="-1">${this[this.aberto]()}</section>`; const r = $('.rola', this.el); if (r) r.scrollTop = y; }

  salao() {
    const c = CAMPEOES.find((x) => x.id === this.sel);
    return cab('Salão dos Campeões', 'Arraste o campeão para girar') + `<div class="rola"><div class="elenco">${CAMPEOES.map((x) => `<button data-a="sel" data-v="${x.id}" class="${x.id === this.sel ? 'on' : ''}" style="--c:${x.cor}">${x.nome}<small>${x.pronto ? 'Em uso' : 'Em breve'}</small></button>`).join('')}</div>
      <h3>${c.nome}: ${c.lema.toLowerCase()}</h3>${c.pronto ? '' : nota('Este campeão ainda não foi modelado. Ele chega na Fase 8; o que você vê ao lado é o Guerreiro.')}
      <div class="at">${Object.entries(c.at).map(([k, v]) => `<span>${k}</span><i>${[1, 2, 3, 4, 5].map((n) => `<u class="${n <= v ? 'on' : ''}"></u>`).join('')}</i>`).join('')}</div>
      <p><b>Equipamento:</b> ${c.arma}</p><p style="margin-top:6px"><b>${c.hab}:</b> ${c.habTxt} <span style="color:var(--nevoa)">Disponível quando o combate chegar, na Fase 3.</span></p>
      ${c.pronto ? `<h3>Ver animações</h3><div class="gestos">${[['parado', 'Parado'], ['andar', 'Andar'], ['correr', 'Correr'], ['saudacao', 'Saudação'], ['inspecionar', 'Conferir lâmina'], ['vitoria', 'Vitória']].map(([v, t]) => `<button data-a="anim" data-v="${v}">${t}</button>`).join('')}</div>` : ''}</div>`;
  }
  mercador() {
    const d = this.j.save.d, c = CAPAS.find((x) => x.id === this.prova), tem = d.capas.includes(c.id), usa = d.capa === c.id;
    return cab('Mercador', `Você tem ${d.moedas.toLocaleString('pt-BR')} moedas`) + `<div class="rola"><div class="capas">${CAPAS.map((x) => `<button data-a="prova" data-v="${x.id}" class="${x.id === c.id ? 'on' : ''}" style="--a:${x.cor};--b:${x.claro}"><i></i>${x.nome}${d.capas.includes(x.id) ? `<small style="display:block;color:var(--nevoa)">${d.capa === x.id ? 'Vestida' : 'Sua'}</small>` : premio(x.preco)}</button>`).join('')}</div>
      <h3>${c.nome}</h3>${usa ? '<p>Você está usando esta capa.</p>' : tem ? '<button class="botao" data-a="vestir">Vestir</button>' : d.moedas >= c.preco ? `<button class="botao" data-a="comprar">Comprar por ${c.preco}</button>` : `<p style="margin-bottom:10px">Faltam ${c.preco - d.moedas} moedas. Cumpra os desafios do quadro para ganhar mais.</p><button class="botao fraco" data-a="ir" data-v="quadro">Ver desafios</button>`}
      </div>`;
  }
  quadro() {
    const d = this.j.save.d; return cab('Quadro de Desafios', 'Cumpra, volte e receba') + `<div class="rola">${MISSOES.map((m) => { const f = Math.min(m.meta, m.feito(d.stats)), ok = f >= m.meta, pg = d.missoes[m.id]; return `<div class="linha"><div><b>${m.nome}</b><small>${m.txt}</small></div>${pg ? `<span class="premio">${icone('check')}Recebida</span>` : ok ? `<button class="botao" data-a="receber" data-v="${m.id}">Receber ${m.moedas}</button>` : `<div>${premio(m.moedas)}<small style="text-align:right">${f} de ${m.meta}</small></div>`}${pg ? '' : `<div class="barra"><i style="width:${(f / m.meta) * 100}%"></i></div>`}</div>`; }).join('')}</div>`;
  }
  arenas() { return cab('Portal das Arenas', 'Cinco arenas, cinco modos') + `<div class="rola">${nota('O portal ainda não pode ser atravessado. A primeira arena abre na Fase 5, depois do combate e dos inimigos.')}<div class="arenas">${ARENAS.map((a) => `<div style="--a:${a.a};--b:${a.b}"><b>${a.nome}</b><small>${a.txt}</small></div>`).join('')}</div><h3>Modos planejados</h3>${MODOS_JOGO.map(([n, t]) => `<div class="linha"><div><b>${n}</b><small>${t}</small></div></div>`).join('')}</div>`; }
  titas() { return cab('Portal dos Titãs', 'Eles estão acordando') + `<div class="rola">${nota('Os chefes ainda não existem no jogo. O primeiro, o Rei Colosso, chega na Fase 6.')}${TITAS.map(([n, t]) => `<div class="linha"><div><b>${n}</b><small>${t}</small></div></div>`).join('')}</div>`; }
  ferreiro() { return cab('Ferreiro', 'A forja está acesa') + `<div class="rola">${nota('A forja ainda não fabrica nada. Equipamentos, raridades e melhorias chegam na Fase 7, quando houver itens para ganhar nas arenas.')}<h3>O que você veste hoje</h3>${[['Espada longa do lobo', 'Lâmina de aço com sulco, guarda dourada e punho de couro'], ['Escudo do lobo', 'Madeira pintada, aro de aço e brasão em relevo'], ['Armadura de placas', 'Couraça, ombreiras, manoplas e grevas']].map(([n, t]) => `<div class="linha"><div><b>${n}</b><small>${t}</small></div></div>`).join('')}</div>`; }
  config() {
    const c = this.j.save.d.cfg, faixa = (k, n, a, b, p) => `<label class="linha"><b>${n}</b><input type="range" data-cfg="${k}" min="${a}" max="${b}" step="${p}" value="${c[k]}"></label>`, liga = (k, n, t = '') => `<label class="linha"><span><b>${n}</b>${t && `<small>${t}</small>`}</span><input type="checkbox" data-cfg="${k}" ${c[k] ? 'checked' : ''}></label>`;
    return cab('Configurações', 'Tudo é salvo neste aparelho') + `<div class="rola"><h3>Gráficos</h3><div class="linha"><span><b>Qualidade</b><small>Agora: ${PERFIS[this.j.perfil].nome.toLowerCase()}</small></span><div class="escolha">${[['auto', 'Auto'], ['baixa', 'Baixa'], ['media', 'Média'], ['alta', 'Alta']].map(([v, t]) => `<button data-a="qual" data-v="${v}" class="${c.qualidade === v ? 'on' : ''}">${t}</button>`).join('')}</div></div>${liga('fps', 'Mostrar quadros por segundo')}
      <div class="linha"><b>Tela cheia</b><button class="botao fraco" data-a="cheia">${document.fullscreenElement ? 'Sair' : 'Ativar'}</button></div>
      <h3>Controles</h3>${faixa('sens', 'Sensibilidade da câmera', 0.4, 2, 0.1)}${faixa('escala', 'Tamanho dos botões', 0.8, 1.3, 0.05)}${liga('inverter', 'Inverter câmera na vertical')}${liga('canhoto', 'Modo canhoto', 'Joystick na direita, ação na esquerda')}
      <h3>Áudio</h3>${faixa('geral', 'Volume geral', 0, 1, 0.05)}${faixa('musica', 'Música', 0, 1, 0.05)}${faixa('efeitos', 'Efeitos', 0, 1, 0.05)}${faixa('ambiente', 'Ambiente', 0, 1, 0.05)}
      <h3>Teclado</h3><p>WASD ou setas para andar, Shift para andar devagar, arraste o mouse para olhar, roda para aproximar, E para interagir, C para trocar a câmera.</p>
      <h3>Progresso</h3><div class="linha"><small>${this.j.save.ok ? 'Salvamento automático ligado.' : 'Este navegador bloqueou o salvamento. O progresso vale só até fechar a página.'}</small><button class="botao fraco" data-a="apagar">Apagar progresso</button></div></div>`;
  }

  acao(a, v, b) {
    const j = this.j, d = j.save.d;
    if (a === 'sel') { this.sel = v; j.audio.clique(); this.desenhar(); }
    if (a === 'anim') { j.audio.clique(); const h = j.vitrine; h.vel = v === 'andar' ? 1.7 : v === 'correr' ? 5.4 : 0; if (!['parado', 'andar', 'correr'].includes(v)) { h.heroi.tocar(v); if (v !== 'inspecionar') j.audio.espada(); } this.el.querySelectorAll('[data-a=anim]').forEach((x) => x.classList.toggle('on', x === b)); }
    if (a === 'prova') { this.prova = v; j.audio.clique(); j.vitrine.heroi.trocarCapa(CAPAS.find((c) => c.id === v)); this.desenhar(); }
    if (a === 'comprar') { const c = CAPAS.find((x) => x.id === this.prova); if (d.moedas < c.preco || d.capas.includes(c.id)) return; d.moedas -= c.preco; d.capas.push(c.id); j.audio.moeda(); j.vestir(c.id); this.desenhar(); }
    if (a === 'vestir') { j.audio.clique(); j.vestir(this.prova); this.desenhar(); }
    if (a === 'receber') { j.receber(v); this.desenhar(); }
    if (a === 'ir') { j.fechar(); j.abrir(v); }
    if (a === 'qual') { d.cfg.qualidade = v; j.audio.clique(); j.aplicarConfig('qualidade'); this.desenhar(); }
    if (a === 'cheia') { const f = document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.({ navigationUI: 'hide' }); Promise.resolve(f).then(() => { screen.orientation?.lock?.('landscape').catch(() => {}); if (this.aberto === 'config') this.desenhar(); }).catch(() => j.hud.aviso('A tela cheia não é permitida aqui', 'cadeado')); }
    if (a === 'apagar') { if (b.dataset.certeza) { j.save.apagar().then(() => location.reload()); } else { b.dataset.certeza = 1; b.textContent = 'Toque de novo para apagar'; setTimeout(() => { if (b.isConnected) { delete b.dataset.certeza; b.textContent = 'Apagar progresso'; } }, 3500); } }
  }
}
