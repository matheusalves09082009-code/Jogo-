// HUD, falas, menu e entrada por toque/teclado.
import { EQUIP, TIPOS, ITENS, MAGIAS, HEROIS, ESPECIES, DONS, xpPara } from './data.js';
import { POI, LOCAIS, TAM, HALF } from './world.js';
import { portrait } from './sprites.js';
import { sfx } from './audio.js';
import { clamp } from './util.js';

const $ = s => document.querySelector(s);
const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
const face = (id, cv = el('canvas')) => { const p = portrait(id); cv.width = p.width; cv.height = p.height; cv.getContext('2d').drawImage(p, 0, 0); return cv; };

/* ---------- Ícones ---------- */
const ICO = {
  atacar: '<path d="M20 3 9.5 13.5M20 3l-3.2.6L7.6 12.4M20 3l-.6 3.2-8.8 9.2M5.5 11l7.5 7.5M8 16l-4.5 4.5"/>', rolar: '<path d="M4 13a8 8 0 1 1 3 6M4 13l-1.6-3M4 13l3.2-1.4"/>', trocar: '<path d="M4 8h13l-3.5-3.5M20 16H7l3.5 3.5"/>', pocao: '<path d="M9.5 3h5M10.5 3v5.5L5.8 17a2.6 2.6 0 0 0 2.3 4h7.8a2.6 2.6 0 0 0 2.3-4l-4.7-8.5V3M7.6 14.5h8.8"/>', especial: '<path d="m12 2 2.2 7.8L22 12l-7.8 2.2L12 22l-2.2-7.8L2 12l7.8-2.2z"/>',
  m0: '<path stroke="#ff9a5a" d="M12 3c1 4 6 6 6 11.5A6 6 0 0 1 6 14.500c0-3 2-4 2.500-6.500 1.500 1 2 2 2 3.500C12.500 9.500 12.500 6 12 3z"/>', m1: '<path stroke="#9fdc8a" d="M5 19C4 10 9 4 20 4c0 11-6 16-13 14M5 21c1-6 4-9 9-11"/>', m2: '<path stroke="#e8c88a" d="M3 9h11a3 3 0 1 0-3-3M3 13h15a3 3 0 1 1-3 3M3 17h7a2 2 0 1 1-2 2"/>', m3: '<path stroke="#a4e4f8" d="M12 2v20M3.500 7l17 10M20.500 7l-17 10M9.500 3.500 12 6l2.500-2.500M9.500 20.500 12 18l2.500 2.500"/>',
};
const icon = k => `<svg viewBox="0 0 24 24" aria-hidden="true">${ICO[k]}</svg>`;

/* ---------- Entrada ---------- */
export const input = { x: 0, y: 0, yaw: 0, zoom: 0, pit: 0, held: new Set(), press: [] };
const NOMES = { atacar: 'Atacar', rolar: 'Rolar', trocar: 'Trocar de herói', pocao: 'Beber poção', especial: 'Técnica especial', m0: 'Faísca', m1: 'Seiva', m2: 'Vento', m3: 'Geada' };
const TECLAS = { KeyJ: 'atacar', Space: 'rolar', KeyK: 'rolar', KeyQ: 'trocar', KeyR: 'pocao', KeyF: 'especial', KeyL: 'especial', Digit1: 'm0', Digit2: 'm1', Digit3: 'm2', Digit4: 'm3', KeyE: 'usar', KeyM: 'menu', Escape: 'menu' };

export function setupInput() {
  const box = $('#acoes');
  for (const k in NOMES) {
    const b = el('button'); b.dataset.a = k; b.setAttribute('aria-label', NOMES[k]);
    b.innerHTML = icon(k) + '<em></em>' + (k === 'pocao' ? '<small>0</small>' : '');
    b.addEventListener('pointerdown', e => { e.preventDefault(); input.press.push(k); input.held.add(k); b.classList.add('on'); });
    for (const t of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(t, () => { input.held.delete(k); b.classList.remove('on'); });
    box.append(b);
  }
  $('#usar').addEventListener('click', () => input.press.push('usar'));
  $('#abrirMenu').addEventListener('click', () => input.press.push('menu'));
  $('#mini').addEventListener('click', () => input.press.push('mapa'));

  const cv = $('#tela'), st = $('#stick'), knob = st.firstElementChild;
  let sid = null, sx = 0, sy = 0, cid = null, cx = 0, cy = 0;
  const rest = () => { sid = null; input.x = input.y = 0; st.removeAttribute('style'); knob.style.transform = ''; };
  cv.addEventListener('pointerdown', e => {
    if (e.pointerType !== 'mouse' && e.clientX < innerWidth * .45 && sid === null) {
      sid = e.pointerId; sx = e.clientX; sy = e.clientY; const r = st.offsetWidth / 2;
      Object.assign(st.style, { left: sx - r + 'px', top: sy - r + 'px', bottom: 'auto', opacity: 1 });
    } else if (cid === null) { cid = e.pointerId; cx = e.clientX; cy = e.clientY; }
    try { cv.setPointerCapture(e.pointerId); } catch { /* ponteiro já solto */ }
  });
  cv.addEventListener('pointermove', e => {
    if (e.pointerId === sid) {
      let dx = e.clientX - sx, dy = e.clientY - sy; const d = Math.hypot(dx, dy), m = 46;
      if (d > m) { dx *= m / d; dy *= m / d; }
      input.x = dx / m; input.y = dy / m; if (d < 8) input.x = input.y = 0;
      knob.style.transform = `translate(${dx}px,${dy}px)`;
    } else if (e.pointerId === cid) { input.yaw -= (e.clientX - cx) * .0075; input.pit += (e.clientY - cy) * .004; cx = e.clientX; cy = e.clientY; }
  });
  for (const t of ['pointerup', 'pointercancel']) cv.addEventListener(t, e => { if (e.pointerId === sid) rest(); if (e.pointerId === cid) cid = null; });
  cv.addEventListener('wheel', e => { input.zoom = clamp(input.zoom + Math.sign(e.deltaY) * .1, -.35, .4); }, { passive: true });
  addEventListener('contextmenu', e => e.preventDefault());
  addEventListener('keydown', e => {
    if (e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault();
    if (!e.repeat) { input.held.add(e.code); const a = TECLAS[e.code]; if (a) { input.press.push(a); input.held.add(a); } }
  });
  addEventListener('keyup', e => { input.held.delete(e.code); if (TECLAS[e.code]) input.held.delete(TECLAS[e.code]); });
  addEventListener('blur', () => { input.held.clear(); rest(); cid = null; });
}
export function axis() {
  const h = k => input.held.has(k) ? 1 : 0;
  let x = input.x + h('KeyD') + h('ArrowRight') - h('KeyA') - h('ArrowLeft'), y = input.y + h('KeyS') + h('ArrowDown') - h('KeyW') - h('ArrowUp');
  const d = Math.hypot(x, y); if (d > 1) { x /= d; y /= d; }
  return { x, y };
}

/* ---------- Avisos e números ---------- */
export function toast(txt, big) {
  const box = $('#avisos'), p = el('p', big ? 'grande' : '', txt); box.append(p);
  while (box.children.length > 4) box.firstChild.remove();
  setTimeout(() => p.remove(), 3200);
}
const nums = [];
export function number(x, y, z, txt, cor) {
  const e = el('b', '', txt); e.style.color = cor; $('#numeros').append(e);
  nums.push({ e, x: x + (Math.random() - .5) * .7, y, z, t: 0 });
  if (nums.length > 24) nums.shift().e.remove();
}
export function tickNumbers(dt, project) {
  for (let i = nums.length - 1; i >= 0; i--) {
    const n = nums[i]; n.t += dt;
    if (n.t > .8) { n.e.remove(); nums.splice(i, 1); continue; }
    const p = project(n.x, n.y + Math.sin(Math.min(n.t * 3.4, 1.6)) * .9, n.z);
    n.e.style.transform = `translate(${p.x}px,${p.y}px) translate(-50%,-50%) scale(${n.t < .1 ? 1.5 : 1})`;
  }
}

/* ---------- Falas ---------- */
let talking = false;
export const busy = () => talking || !$('#painel').hidden || !$('#fim').hidden;
export async function talk(who, nome, lines, options) {
  const box = $('#fala'), p = box.querySelector('p'), nav = box.querySelector('nav');
  talking = true; document.body.classList.add('falando'); box.hidden = false; box.querySelector('b').textContent = nome; face(who, box.querySelector('canvas'));
  let choice = 0;
  for (let i = 0; i < lines.length; i++) {
    const last = options && i === lines.length - 1; nav.replaceChildren();
    choice = await new Promise(done => {
      let n = 0; const full = lines[i];
      const show = () => { p.textContent = full; if (last && !nav.children.length) options.forEach((o, k) => { const b = el('button', 'px' + (k ? '' : ' forte'), o); b.onclick = e => { e.stopPropagation(); end(k); }; nav.append(b); }); };
      const timer = setInterval(() => { n += 2; if (n >= full.length) { clearInterval(timer); show(); } else { p.textContent = full.slice(0, n); if (n % 6 === 0) sfx('fala'); } }, 28);
      const end = k => { clearInterval(timer); box.onclick = null; removeEventListener('keydown', key, true); sfx('clique'); done(k); };
      const adv = () => { if (n < full.length) { n = full.length; clearInterval(timer); show(); } else if (!last) end(0); };
      const key = e => { if (['KeyE', 'KeyJ', 'Space', 'Enter'].includes(e.code)) { if (e.target.tagName === 'BUTTON' && nav.contains(e.target)) return; e.preventDefault(); e.stopPropagation(); if (!e.repeat) { if (last && n >= full.length) end(0); else adv(); } } };
      box.onclick = adv; addEventListener('keydown', key, true);
    });
  }
  box.hidden = true; talking = false; document.body.classList.remove('falando'); input.press.length = 0;
  return choice;
}

/* ---------- HUD ---------- */
let G, hud = {};
export const initUI = game => { G = game; };
export function partyHud() {
  $('#grupo').replaceChildren(); hud = {}; G.heroes.forEach(h => { const d = el('button', 'heroi'); d.setAttribute('aria-label', 'Controlar ' + HEROIS[h.id].nome); d.innerHTML = '<canvas></canvas><div><b></b><span class="barra"><u></u></span><span class="barra mp"><u></u></span><span class="barra xp"><u></u></span></div>'; face(h.id, d.querySelector('canvas')); d.onclick = () => input.press.push('heroi:' + h.id); $('#grupo').append(d); hud[h.id] = d; });
}
export const showHud = v => { $('#hud').hidden = !v; };
const pct = (e, v) => { const w = Math.round(clamp(v) * 100) + '%'; if (e.style.width !== w) e.style.width = w; }, text = (e, t) => { if (e.textContent !== t) e.textContent = t; };
export function tickHud() {
  const { S, heroes } = G; for (const h of heroes) { const d = hud[h.id]; if (!d) continue; d.classList.toggle('ativo', h === G.lead); d.classList.toggle('caido', h.hp <= 0); text(d.querySelector('b'), `${HEROIS[h.id].nome}, nível ${S.lv}`); pct(d.querySelector('.barra u'), h.hp / h.max); pct(d.querySelector('.mp u'), G.mp / G.maxMp); pct(d.querySelector('.xp u'), S.xp / xpPara(S.lv)); }
  const o = G.objetivo(); text($('#missao b'), o.titulo); text($('#missao span'), o.x == null ? o.texto : `${o.texto} (${Math.round(Math.hypot(o.x - G.lead.x, o.z - G.lead.z))} m)`);
  $('#chefe').hidden = !G.boss; if (G.boss) { text($('#chefe b'), G.boss.def.nome); pct($('#chefe u'), G.boss.hp / G.boss.max); } const u = $('#usar'); u.hidden = !G.near; if (G.near) text(u, G.near.rotulo);
  MAGIAS.forEach((m, i) => { const b = $(`[data-a=m${i}]`); b.classList.toggle('trancada', !!m.farol && !S.lit.includes(m.farol)); b.classList.toggle('semMp', G.mp < m.mp); b.querySelector('em').style.transform = `scaleY(${clamp(G.cds[i] / m.cd)})`; }); $('[data-a=especial] em').style.transform = `scaleY(${clamp(G.lead.ecd / 9)})`; text($('[data-a=pocao] small'), String(S.inv.pocao));
  const c = $('#mini canvas'), k = c.getContext('2d'), z = 1.9, L = G.lead; k.setTransform(1, 0, 0, 1, 0, 0); k.fillStyle = '#20403f'; k.fillRect(0, 0, 208, 208); k.translate(104, 104); k.rotate(G.yaw); k.scale(z, z); k.translate(-L.x, -L.z); k.drawImage(G.world.ground, -HALF, -HALF, TAM, TAM);
  const dot = (x, y, cor, r = 5, q) => { const a = (x - L.x) * z, b = (y - L.z) * z, ca = Math.cos(G.yaw), sa = Math.sin(G.yaw); let X = a * ca - b * sa, Y = a * sa + b * ca; const d = Math.hypot(X, Y); if (d > 88) { if (!q) return; X *= 88 / d; Y *= 88 / d; } k.setTransform(1, 0, 0, 1, 104 + X, 104 + Y); if (q) k.rotate(.785); k.fillStyle = cor; k.strokeStyle = '#000'; k.lineWidth = 2; k.beginPath(); q ? k.rect(-r, -r, r * 2, r * 2) : k.arc(0, 0, r, 0, 7); k.fill(); k.stroke(); };
  G.fauna.list.forEach(e => dot(e.x, e.z, '#b8c88a', 3)); G.enemies.forEach(e => dot(e.x, e.z, '#d8483a', 4)); G.npcs.forEach(n => n.a && dot(n.x, n.z, '#8fc8d8', 4)); if (S.q.tina === 1) G.medalhas.forEach(m => !S.gal.includes(m.id) && dot(m.x, m.z, '#8fc8d8', 5, 1)); if (o.x != null) dot(o.x, o.z, '#f0b04a', 7, 1); k.setTransform(1, 0, 0, 1, 104, 104); k.fillStyle = '#fff'; k.strokeStyle = '#000'; const f = Math.atan2(L.fx * Math.cos(G.yaw) - L.fz * Math.sin(G.yaw), -(L.fx * Math.sin(G.yaw) + L.fz * Math.cos(G.yaw))); k.rotate(f); k.beginPath(); k.moveTo(0, -10); k.lineTo(7, 8); k.lineTo(0, 4); k.lineTo(-7, 8); k.closePath(); k.fill(); k.stroke();
}

/* ---------- Menu ---------- */
const ABAS = { grupo: 'Grupo', armas: 'Arsenal', missoes: 'Missões', mapa: 'Mapa', feras: 'Bestiário', ajustes: 'Ajustes' };
let aba = 'grupo', quem = 'nilo', shop = null;
const row = (nome, desc, btn, fn, off) => { const d = el('div', 'linha'), t = el('div'); t.append(el('b', '', nome), el('small', '', desc)); d.append(t); if (btn) { const b = el('button', 'px', btn); b.disabled = !!off; b.onclick = () => { sfx('clique'); fn(); if (!$('#painel').hidden) draw(); }; d.append(b); } return d; };
export function openMenu(tab, loja) { shop = loja || null; aba = tab || aba; $('#painel').hidden = false; sfx('clique'); draw(); }
export function closeMenu() { $('#painel').hidden = true; shop = null; input.press.length = 0; partyHud(); G.save(); }
const elenco = main => { const d = el('div', 'elenco'); G.heroes.forEach(h => { const b = el('button', h.id === quem ? 'on' : ''); b.append(face(h.id), el('b', '', HEROIS[h.id].nome), el('small', '', HEROIS[h.id].papel)); b.onclick = () => { quem = h.id; sfx('clique'); draw(); }; d.append(b); }); main.append(d); };
function draw() {
  const p = $('#painel'), top = p.querySelector('main')?.scrollTop || 0, head = el('header'), main = el('main'), { S } = G, st = G.stats(); if (!shop) for (const k in ABAS) { const b = el('button', k === aba ? 'on' : '', ABAS[k]); b.onclick = () => { aba = k; sfx('clique'); draw(); main.scrollTop = 0; }; head.append(b); }
  const x = el('button', 'x', 'Fechar'); x.onclick = closeMenu; head.append(x); const h2 = t => main.append(el('h2', '', t));
  if (shop) { h2(shop.titulo); main.append(el('p', '', `Moedas: ${S.moeda}`)); shop.itens().forEach(i => main.append(row(i.nome, i.desc, i.btn, i.fn, i.off))); }
  else if (aba === 'grupo') {
    elenco(main); h2(`Nível ${S.lv}`); main.append(el('p', '', `${S.xp} de ${xpPara(S.lv)} de experiência. Pontos para gastar: ${S.pts}`)); const up = k => () => { S[k]++; S.pts--; G.refresh(); };
    main.append(row(`Força ${S.forca}`, `Dano de espadas, lanças, arcos e montantes. ${HEROIS[quem].nome} causa ${Math.round(st.dano(quem))}.`, 'Mais 1', up('forca'), !S.pts), row(`Chama ${S.luz}`, `Dano mágico e cura de Luma: ${Math.round(st.magia)}`, 'Mais 1', up('luz'), !S.pts), row(`Vigor ${S.vigor}`, `Vida de ${HEROIS[quem].nome}: ${st.hp(quem)}. Defesa do grupo: ${st.def}`, 'Mais 1', up('vigor'), !S.pts));
    h2('Técnicas'); for (const h of G.heroes) main.append(row(`${HEROIS[h.id].nome}: ${HEROIS[h.id].golpe}`, HEROIS[h.id].desc)); MAGIAS.forEach(m => { const ok = !m.farol || S.lit.includes(m.farol), r = row(`Luma: ${m.nome}`, ok ? `${m.desc} Custa ${m.mp} de energia.` : `Acenda o ${POI[m.farol].nome} para aprender.`); if (!ok) r.classList.add('feita'); main.append(r); }); for (const k in DONS) if (S.lit.includes(k)) main.append(row(POI[k].nome, DONS[k]));
  } else if (aba === 'armas') {
    elenco(main); h2(`Armas de ${HEROIS[quem].nome}`); S.bag.filter(id => HEROIS[quem].usa.includes(EQUIP[id].tipo)).forEach(id => { const e = EQUIP[id], on = S.arma[quem] === id; main.append(row(e.nome + (S.forja ? ` +${S.forja}` : ''), `${TIPOS[e.tipo]}. ${e.mag != null ? `Magia +${e.mag}` : `Ataque +${e.atk}`}. ${e.desc}`, on ? 'Em uso' : 'Empunhar', () => { S.arma[quem] = id; G.refresh(); }, on)); });
    h2('Armadura e amuleto'); S.bag.filter(id => ['roupa', 'amuleto'].includes(EQUIP[id].tipo)).forEach(id => { const e = EQUIP[id], on = S.equip[e.tipo] === id; main.append(row(e.nome, `${TIPOS[e.tipo]}. ${e.def ? `Defesa +${e.def}. ` : ''}${e.desc}`, on ? 'Em uso' : 'Vestir', () => { S.equip[e.tipo] = id; G.refresh(); }, on)); });
    h2('Bolsa'); const d = el('div', 'itens'); for (const [k, n] of [['Moedas', S.moeda], ...Object.keys(ITENS).map(i => [ITENS[i], S.inv[i]])]) { const s = el('span', '', k + ' '); s.append(el('b', '', n)); d.append(s); } main.append(d);
  } else if (aba === 'missoes') { h2('Missões'); G.missoes().forEach(m => { const r = row(m.nome, m.feita ? 'Concluída' : m.texto); if (m.feita) r.classList.add('feita'); main.append(r); }); }
  else if (aba === 'mapa') {
    const m = el('div'); m.id = 'mapa'; const c = el('canvas'); c.width = c.height = 768; const q = c.getContext('2d'); q.drawImage(G.world.ground, 0, 0, 768, 768); q.globalCompositeOperation = 'multiply'; q.fillStyle = '#e0cfa4'; q.fillRect(0, 0, 768, 768); q.globalCompositeOperation = 'source-over'; const F = el('canvas'); F.width = F.height = 24; const f = F.getContext('2d'); f.fillStyle = '#0d1213'; for (let i = 0; i < 576; i++) if (S.vis[i] !== '1') f.fillRect(i % 24, Math.floor(i / 24), 1, 1); q.imageSmoothingEnabled = true; q.globalAlpha = .93; q.drawImage(F, 0, 0, 768, 768); m.append(c);
    const pin = (o, n, cor, cls) => { const s = el('span', cls, n); s.style.cssText = `left:${(o.x + HALF) / TAM * 100}%;top:${(o.z + HALF) / TAM * 100}%;--c:${cor}`; m.append(s); }; for (const k in POI) pin(POI[k], POI[k].nome, k === 'vila' ? '#8fc8d8' : S.lit.includes(k) ? '#ffc45a' : '#5a3a3a'); LOCAIS.forEach(l => S.locais.includes(l.id) && pin(l, l.nome, '#c8c0a8', 'menor')); pin(G.lead, 'Você', '#fff', 'eu'); main.append(m);
    h2('Viajar'); main.append(el('p', '', G.boss ? 'Não dá para viajar durante uma luta.' : 'A luz leva o grupo até a vila ou qualquer farol aceso.')); const v = el('div', 'viajar'); for (const k in POI) if (k === 'vila' || S.lit.includes(k)) { const b = el('button', 'px', POI[k].nome); b.disabled = !!G.boss; b.onclick = () => { closeMenu(); G.viajar(k); }; v.append(b); } main.append(v);
  } else if (aba === 'feras') { h2('Bestiário'); main.append(el('p', '', `${S.especies.length} de ${Object.keys(ESPECIES).length} criaturas observadas. Aproxime-se com calma para registrar.`)); const d = el('div', 'feras'); for (const id in ESPECIES) { const ok = S.especies.includes(id), r = el('div', ok ? '' : 'oculta'), t = el('p'); t.append(el('b', '', ok ? ESPECIES[id][0] : 'Desconhecida'), ok ? ESPECIES[id][1] : 'Ainda não observada.'); r.append(face(id), t); d.append(r); } main.append(d); }
  else { h2('Ajustes'); main.append(row('Som', 'Música e efeitos', S.opt.som ? 'Ligado' : 'Desligado', () => G.setOpt('som', !S.opt.som)), row('Gráficos', 'Use o modo leve se o jogo travar', S.opt.leve ? 'Leve' : 'Alto', () => G.setOpt('leve', !S.opt.leve))); h2('Controles'); main.append(el('p', '', 'No celular: arraste à esquerda para andar e à direita para girar e inclinar a câmera. Toque no retrato de um herói para controlá-lo.'), el('p', '', 'No teclado: WASD anda, J ataca, Espaço rola, F usa a técnica especial, Q troca de herói, 1 a 4 lançam magias, R bebe poção, E interage, M abre o menu. Arraste o mouse para girar a câmera e use a roda para aproximar.')); }
  p.replaceChildren(head, main); main.scrollTop = top;
}
export function endScreen(titulo, texto, botao) {
  return new Promise(done => { const f = $('#fim'), b = el('button', 'px forte', botao); f.replaceChildren(el('h2', '', titulo), el('p', '', texto), b); f.hidden = false; b.onclick = () => { f.hidden = true; input.press.length = 0; done(); }; });
}
