// Painéis dos locais. O que ainda não existe aparece dito com todas as letras, sem botão de enfeite.
import { $, icone } from './hud.js';
import { CAMPEOES, CAPAS, ARENAS, MODOS_JOGO, TITAS } from '../dados/campeoes.js';
import { PROVAS, DICAS } from '../dados/provas.js';
import { CRIATURAS } from '../inimigos/inimigo.js';
import { MISSOES } from '../dados/missoes.js';
import { PERFIS } from '../nucleo/qualidade.js';
import { COMBOS } from '../personagens/golpes.js';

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
      <p><b>Equipamento:</b> ${c.arma}</p><p style="margin-top:6px"><b>${c.hab}:</b> ${c.habTxt}</p>${c.pronto ? `<p style="margin-top:6px"><b>Juízo de Aldren:</b> com a fúria cheia, chama a espada do Primeiro para cair sobre o alvo.</p><p style="margin-top:6px;color:var(--nevoa)">No nível ${this.j.save.d.nivel}: ${this.j.combate.at.vida} de vida, ${Math.round(this.j.combate.at.poder)} de dano por corte, ${Math.round(this.j.combate.at.reducao * 100)}% de proteção.</p>` : ''}
      ${c.pronto ? `<h3>Ver animações</h3><div class="gestos">${[['parado', 'Parado'], ['andar', 'Andar'], ['correr', 'Correr'], ['saudacao', 'Saudação'], ['inspecionar', 'Conferir lâmina'], ['vitoria', 'Vitória'], ['g:r1,r2,r3', 'Matilha'], ['g:r1,escudo', 'Aríete'], ['g:r1,r2,giro', 'Redemoinho'], ['g:p1,p2', 'Bigorna'], ['g:impacto', 'Impacto do Titã'], ['g:juizo', 'Juízo de Aldren'], ['g:esquiva', 'Esquiva']].map(([v, t]) => `<button data-a="anim" data-v="${v}">${t}</button>`).join('')}</div>` : ''}</div>`;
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
  arenas() {
    const s = this.j.save.d.stats, grupo = (b) => Object.entries(b.reduce((o, t) => ({ ...o, [t]: (o[t] || 0) + 1 }), {})).map(([t, n]) => `${n > 1 ? n + ' × ' : ''}${CRIATURAS[t].nome.split(' ')[0].toLowerCase()}`).join(', ');
    return cab('Portal das Arenas', `${s.provas.length} de ${PROVAS.length} provas vencidas`) + `<div class="rola"><h3>Provas na praça</h3><div class="provas">${PROVAS.map((p) => `<div style="--c:${p.cor}"><b>${p.nome}</b><i aria-label="Dificuldade ${p.dif} de 5">${[1, 2, 3, 4, 5].map((n) => `<u class="${n <= p.dif ? 'on' : ''}"></u>`).join('')}</i><small>${p.txt}</small><small class="quem">${grupo(p.bando)}</small><div>${s.provas.includes(p.id) ? `<span class="premio">${icone('check')}${s.recordes[p.id]} s</span>` : premio(p.moedas)}<button class="botao" data-a="lutar" data-v="${p.id}">Lutar</button></div></div>`).join('')}</div>
      <h3>Criaturas</h3>${Object.entries(CRIATURAS).map(([t, c]) => `<div class="linha"><div><b>${c.nome}</b><small>${s.criaturas[t] ? DICAS[t] : 'Vença uma para anotar o ponto fraco.'}</small></div><small style="text-align:right">${c.papel}<br>${s.criaturas[t] || 0} vencidas</small></div>`).join('')}
      <h3>Arenas</h3>${nota('As cinco arenas ainda não foram construídas. A primeira, com ondas e recompensas, chega na Fase 5.')}<div class="arenas">${ARENAS.map((a) => `<div style="--a:${a.a};--b:${a.b}"><b>${a.nome}</b><small>${a.txt}</small></div>`).join('')}</div><h3>Modos planejados</h3>${MODOS_JOGO.map(([n, t]) => `<div class="linha"><div><b>${n}</b><small>${t}</small></div></div>`).join('')}</div>`;
  }
  titas() { return cab('Portal dos Titãs', 'Eles estão acordando') + `<div class="rola">${nota('Os chefes ainda não existem no jogo. O primeiro, o Rei Colosso, chega na Fase 6.')}${TITAS.map(([n, t]) => `<div class="linha"><div><b>${n}</b><small>${t}</small></div></div>`).join('')}</div>`; }
  ferreiro() { return cab('Ferreiro', 'A forja está acesa') + `<div class="rola">${nota('A forja ainda não fabrica nada. Equipamentos, raridades e melhorias chegam na Fase 7, quando houver itens para ganhar nas arenas.')}<h3>O que você veste hoje</h3>${[['Espada longa do lobo', 'Lâmina de aço com sulco, guarda dourada e punho de couro'], ['Escudo do lobo', 'Madeira pintada, aro de aço e brasão em relevo'], ['Armadura de placas', 'Couraça, ombreiras, manoplas e grevas']].map(([n, t]) => `<div class="linha"><div><b>${n}</b><small>${t}</small></div></div>`).join('')}</div>`; }
  treino() {
    const s = this.j.save.d.stats, t = matchMedia('(pointer: coarse)').matches, B = { R: t ? icone('espada') : 'J', P: t ? icone('pesado') : 'K' }, tecla = (i, k) => `<kbd>${t ? icone(i) : k}</kbd>`, item = (k, n, d) => `<div class="linha"><div><b>${n}</b><small>${d}</small></div><div>${k}</div></div>`;
    return cab('Quadro de Golpes', `Maior sequência: ${s.maiorCombo} golpes`) + `<div class="rola golpesLista"><h3>Combos do Guerreiro</h3>${COMBOS.map((c) => `<div class="linha"><div><b>${c.nome}</b><small>${c.txt}</small></div><div style="white-space:nowrap">${[...c.botoes].map((x) => `<kbd>${B[x]}</kbd>`).join('')}${s.combos.includes(c.id) ? `<small class="premio" style="display:flex;justify-content:flex-end;color:var(--ouro)">${icone('check')}Feito</small>` : ''}</div></div>`).join('')}
      <h3>Defesa</h3>${item(tecla('escudo', 'L'), 'Bloqueio', 'Segure. Gasta fôlego a cada golpe; sem fôlego, a guarda quebra.')}${item(tecla('escudo', 'L') + tecla('espada', 'J'), 'Aparo e contra-ataque', 'Erga o escudo no instante do golpe. O inimigo fica tonto e seu próximo ataque vira contra-ataque.')}${item(tecla('esquiva', 'Espaço'), 'Esquiva', 'Vai na direção em que você anda; parado, recua. No instante certo, o tempo desacelera.')}
      <h3>Habilidades</h3>${item(tecla('impacto', 'Q'), 'Impacto do Titã', 'Onda de choque em volta. Recarrega em 8 segundos.')}${item(tecla('juizo', 'R'), 'Juízo de Aldren', 'Precisa da fúria cheia. Acertar, aparar e esquivar na hora enchem a fúria.')}
      <h3>O autômato</h3><p>Ele acorda quando apanha. Os olhos ficam vermelhos e o chão mostra onde o golpe vai cair. Golpes pesados interrompem o preparo. Afaste-se e ele volta a dormir.</p></div>`;
  }
  config() {
    const c = this.j.save.d.cfg, faixa = (k, n, a, b, p) => `<label class="linha"><b>${n}</b><input type="range" data-cfg="${k}" min="${a}" max="${b}" step="${p}" value="${c[k]}"></label>`, liga = (k, n, t = '') => `<label class="linha"><span><b>${n}</b>${t && `<small>${t}</small>`}</span><input type="checkbox" data-cfg="${k}" ${c[k] ? 'checked' : ''}></label>`;
    return cab('Configurações', 'Tudo é salvo neste aparelho') + `<div class="rola"><h3>Gráficos</h3><div class="linha"><span><b>Qualidade</b><small>Agora: ${PERFIS[this.j.perfil].nome.toLowerCase()}</small></span><div class="escolha">${[['auto', 'Auto'], ['baixa', 'Baixa'], ['media', 'Média'], ['alta', 'Alta']].map(([v, t]) => `<button data-a="qual" data-v="${v}" class="${c.qualidade === v ? 'on' : ''}">${t}</button>`).join('')}</div></div>${liga('fps', 'Mostrar quadros por segundo')}
      <div class="linha"><b>Tela cheia</b><button class="botao fraco" data-a="cheia">${document.fullscreenElement ? 'Sair' : 'Ativar'}</button></div>
      <h3>Controles</h3>${faixa('sens', 'Sensibilidade da câmera', 0.4, 2, 0.1)}${faixa('escala', 'Tamanho dos botões', 0.8, 1.3, 0.05)}${liga('inverter', 'Inverter câmera na vertical')}${liga('canhoto', 'Modo canhoto', 'Joystick na direita, ação na esquerda')}
      <h3>Combate</h3>${liga('numeros', 'Números de dano')}${liga('tremor', 'Tremor da câmera nos impactos')}${liga('vibrar', 'Vibração do aparelho')}
      <h3>Áudio</h3>${faixa('geral', 'Volume geral', 0, 1, 0.05)}${faixa('musica', 'Música', 0, 1, 0.05)}${faixa('efeitos', 'Efeitos', 0, 1, 0.05)}${faixa('ambiente', 'Ambiente', 0, 1, 0.05)}
      <h3>Teclado</h3><p>WASD ou setas para andar, Shift para andar devagar, arraste o mouse para olhar, roda para aproximar, E para interagir, C para trocar a câmera.</p><p style="margin-top:6px">J ataca, K golpe pesado, L defende, Espaço esquiva, Q habilidade, R ultimate. No pátio e nas provas, o clique esquerdo também ataca e o direito defende.</p>
      <h3>Progresso</h3><div class="linha"><small>${this.j.save.ok ? 'Salvamento automático ligado.' : 'Este navegador bloqueou o salvamento. O progresso vale só até fechar a página.'}</small><button class="botao fraco" data-a="apagar">Apagar progresso</button></div></div>`;
  }

  acao(a, v, b) {
    const j = this.j, d = j.save.d;
    if (a === 'sel') { this.sel = v; j.audio.clique(); this.desenhar(); }
    if (a === 'anim' && v.startsWith('g:')) { j.audio.clique(); j.vitrine.encadear(v.slice(2).split(',')); } else if (a === 'anim') { j.audio.clique(); const h = j.vitrine; h.sequencia = null; h.heroi.animador.soltarGolpe(0.15); h.vel = v === 'andar' ? 1.7 : v === 'correr' ? 5.4 : 0; if (!['parado', 'andar', 'correr'].includes(v)) { h.heroi.tocar(v); if (v !== 'inspecionar') j.audio.espada(); } this.el.querySelectorAll('[data-a=anim]').forEach((x) => x.classList.toggle('on', x === b)); }
    if (a === 'prova') { this.prova = v; j.audio.clique(); j.vitrine.heroi.trocarCapa(CAPAS.find((c) => c.id === v)); this.desenhar(); }
    if (a === 'comprar') { const c = CAPAS.find((x) => x.id === this.prova); if (d.moedas < c.preco || d.capas.includes(c.id)) return; d.moedas -= c.preco; d.capas.push(c.id); j.audio.moeda(); j.vestir(c.id); this.desenhar(); }
    if (a === 'vestir') { j.audio.clique(); j.vestir(this.prova); this.desenhar(); }
    if (a === 'receber') { j.receber(v); this.desenhar(); }
    if (a === 'lutar') j.provas.comecar(v);
    if (a === 'ir') { j.fechar(); j.abrir(v); }
    if (a === 'qual') { d.cfg.qualidade = v; j.audio.clique(); j.aplicarConfig('qualidade'); this.desenhar(); }
    if (a === 'cheia') { const f = document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.({ navigationUI: 'hide' }); Promise.resolve(f).then(() => { screen.orientation?.lock?.('landscape').catch(() => {}); if (this.aberto === 'config') this.desenhar(); }).catch(() => j.hud.aviso('A tela cheia não é permitida aqui', 'cadeado')); }
    if (a === 'apagar') { if (b.dataset.certeza) { j.save.apagar().then(() => location.reload()); } else { b.dataset.certeza = 1; b.textContent = 'Toque de novo para apagar'; setTimeout(() => { if (b.isConnected) { delete b.dataset.certeza; b.textContent = 'Apagar progresso'; } }, 3500); } }
  }
}
