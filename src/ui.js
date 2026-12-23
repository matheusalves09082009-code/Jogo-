// HUD, falas, menu e entrada por toque/teclado.
import { EQUIP, TIPOS, ITENS, MAGIAS, xpPara } from './data.js';
import { POI } from './world.js';
import { portrait } from './sprites.js';
import { sfx } from './audio.js';
import { clamp } from './util.js';

const $ = s => document.querySelector(s);
const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };

/* ---------- Ícones em pixels ---------- */
const COR = { w: '#fff2dc', c: '#a9dbe2', y: '#ffd97a', o: '#ff8a4c', r: '#e0483f', g: '#7fdc7a', d: '#3f8048', b: '#6a4636', s: '#8fe4ff' };
const ICO = {
  atacar: ['.......ww', '......wwc', '.....wwc.', '....wwc..', 'y..wwc...', '.ywwc....', '..yc.....', '.b.y.....', 'b...y....'],
  rolar: ['...www...', '.ww...w..', '.w.....w.', 'w......w.', 'w.....www', 'w......w.', '.w.......', '.ww...w..', '...www...'],
  trocar: ['..o......', '.oo......', 'oooooooo.', '.oo......', '..o...s..', '......ss.', '.ssssssss', '......ss.', '......s..'],
  pocao: ['...bbb...', '...www...', '...w.w...', '..w...w..', '.wrrrrrw.', '.wrwrrrw.', '.wrrrrrw.', '.wrrrrrw.', '..wwwww..'],
  m0: ['....o....', '...oo....', '...ooo.o.', '.o.oyoo..', '.oooyyoo.', '.ooyyyoo.', '.ooywyoo.', '..oywyo..', '...ooo...'],
  m1: ['......ggg', '....ggggd', '...gggdg.', '..ggggdg.', '..gggdgg.', '..ggdgg..', '..gdgg...', '..d......', '.d.......'],
  m2: ['.yyyyyyy.', 'y.......y', '.......yy', '..yyyyy..', '.y.......', '..yyyy...', '......y..', '...yy....', '....y....'],
  m3: ['....s....', '.s..s..s.', '..s.s.s..', '...sws...', 'ssswwwsss', '...sws...', '..s.s.s..', '.s..s..s.', '....s....'],
};
const icon = k => `<svg viewBox="0 0 9 9" shape-rendering="crispEdges" aria-hidden="true">${ICO[k].map((l, y) => [...l].map((c, x) => c === '.' ? '' : `<rect x="${x}" y="${y}" width="1.02" height="1.02" fill="${COR[c]}"/>`).join('')).join('')}</svg>`;

/* ---------- Entrada ---------- */
export const input = { x: 0, y: 0, yaw: 0, zoom: 0, held: new Set(), press: [] };
const NOMES = { atacar: 'Atacar', rolar: 'Rolar', trocar: 'Trocar de herói', pocao: 'Beber poção', m0: 'Faísca', m1: 'Seiva', m2: 'Vento', m3: 'Geada' };
const TECLAS = { KeyJ: 'atacar', Space: 'rolar', KeyK: 'rolar', KeyQ: 'trocar', KeyR: 'pocao', Digit1: 'm0', Digit2: 'm1', Digit3: 'm2', Digit4: 'm3', KeyE: 'usar', KeyM: 'menu', Escape: 'menu' };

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
  let sid = null, sx = 0, sy = 0, cid = null, cx = 0;
  const rest = () => { sid = null; input.x = input.y = 0; st.removeAttribute('style'); knob.style.transform = ''; };
  cv.addEventListener('pointerdown', e => {
    if (e.pointerType !== 'mouse' && e.clientX < innerWidth * .45 && sid === null) {
      sid = e.pointerId; sx = e.clientX; sy = e.clientY; const r = st.offsetWidth / 2;
      Object.assign(st.style, { left: sx - r + 'px', top: sy - r + 'px', bottom: 'auto', opacity: 1 });
    } else if (cid === null) { cid = e.pointerId; cx = e.clientX; }
    try { cv.setPointerCapture(e.pointerId); } catch { /* ponteiro já solto */ }
  });
  cv.addEventListener('pointermove', e => {
    if (e.pointerId === sid) {
      let dx = e.clientX - sx, dy = e.clientY - sy; const d = Math.hypot(dx, dy), m = 46;
      if (d > m) { dx *= m / d; dy *= m / d; }
      input.x = dx / m; input.y = dy / m; if (d < 8) input.x = input.y = 0;
      knob.style.transform = `translate(${dx}px,${dy}px)`;
    } else if (e.pointerId === cid) { input.yaw -= (e.clientX - cx) * .0075; cx = e.clientX; }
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
let sheets, talking = false;
export const busy = () => talking || !$('#painel').hidden || !$('#fim').hidden;
export async function talk(who, nome, lines, options) {
  const box = $('#fala'), p = box.querySelector('p'), nav = box.querySelector('nav');
  talking = true; document.body.classList.add('falando'); box.hidden = false; box.querySelector('b').textContent = nome; portrait(sheets[who], box.querySelector('canvas'));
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
export function initUI(game) {
  G = game; sheets = G.sheets;
  for (const id of ['nilo', 'luma']) {
    const d = el('div', 'heroi'); d.innerHTML = `<canvas></canvas><div><b></b><span class="barra"><u></u></span>${id === 'nilo' ? '<span class="barra mp"><u></u></span><span class="barra xp"><u></u></span>' : ''}</div>`;
    portrait(sheets[id], d.querySelector('canvas')); $('#grupo').append(d); hud[id] = d;
  }
}
export const showHud = v => { $('#hud').hidden = !v; };
const pct = (e, v) => { const w = Math.round(clamp(v) * 100) + '%'; if (e.style.width !== w) e.style.width = w; };
const text = (e, t) => { if (e.textContent !== t) e.textContent = t; };
export function tickHud() {
  const { S, heroes } = G;
  for (const h of heroes) {
    const d = hud[h.id]; d.classList.toggle('ativo', h === G.lead); d.classList.toggle('caido', h.hp <= 0);
    text(d.querySelector('b'), h.id === 'nilo' ? `Nilo  nv ${S.lv}` : 'Luma'); pct(d.querySelector('.barra u'), h.hp / h.max);
  }
  pct(hud.nilo.querySelector('.mp u'), G.mp / G.maxMp); pct(hud.nilo.querySelector('.xp u'), S.xp / xpPara(S.lv));
  const o = G.objetivo(); text($('#missao b'), o.titulo); text($('#missao span'), o.x == null ? o.texto : `${o.texto} (${Math.round(Math.hypot(o.x - G.lead.x, o.z - G.lead.z))} m)`);
  $('#chefe').hidden = !G.boss; if (G.boss) { text($('#chefe b'), G.boss.def.nome); pct($('#chefe u'), G.boss.hp / G.boss.max); }
  const u = $('#usar'); u.hidden = !G.near; if (G.near) text(u, G.near.rotulo);
  MAGIAS.forEach((m, i) => {
    const b = $(`[data-a=m${i}]`); b.classList.toggle('trancada', !!m.farol && !S.lit.includes(m.farol)); b.classList.toggle('semMp', G.mp < m.mp);
    b.querySelector('em').style.transform = `scaleY(${clamp(G.cds[i] / m.cd)})`;
  });
  text($('[data-a=pocao] small'), String(S.inv.pocao));
  const c = $('#mini canvas'), k = c.getContext('2d'), z = 1.15, L = G.lead;
  k.setTransform(1, 0, 0, 1, 0, 0); k.imageSmoothingEnabled = false; k.fillStyle = '#2f8a90'; k.fillRect(0, 0, 104, 104);
  k.translate(52, 52); k.rotate(G.yaw); k.scale(z, z); k.translate(-L.x, -L.z); k.drawImage(G.world.ground, -120, -120, 240, 240);
  const dot = (x, y, cor, r = 3) => { // pontos fora do alcance ficam presos na borda
    const a = (x - L.x) * z, b = (y - L.z) * z, ca = Math.cos(G.yaw), sa = Math.sin(G.yaw); let X = a * ca - b * sa, Y = a * sa + b * ca; const d = Math.hypot(X, Y); if (d > 44) { if (r < 4) return; X *= 44 / d; Y *= 44 / d; }
    k.setTransform(1, 0, 0, 1, 52, 52); k.fillStyle = '#0a2029'; k.fillRect(X - r - 1, Y - r - 1, r * 2 + 2, r * 2 + 2); k.fillStyle = cor; k.fillRect(X - r, Y - r, r * 2, r * 2);
  };
  G.enemies.forEach(e => dot(e.x, e.z, '#ff5a4a', 2)); G.npcs.forEach(n => dot(n.x, n.z, '#8fe4ff', 2)); if (o.x != null) dot(o.x, o.z, '#ffd97a', 4); dot(L.x, L.z, '#fff', 3);
}

/* ---------- Menu ---------- */
const ABAS = { grupo: 'Grupo', mochila: 'Mochila', missoes: 'Missões', mapa: 'Mapa', ajustes: 'Ajustes' };
let aba = 'grupo';
const row = (nome, desc, btn, fn, off) => { const d = el('div', 'linha'), t = el('div'); t.append(el('b', '', nome), el('small', '', desc)); d.append(t); if (btn) { const b = el('button', 'px', btn); b.disabled = !!off; b.onclick = () => { sfx('clique'); fn(); draw(); }; d.append(b); } return d; };
let shop = null;
export function openMenu(tab, loja) { shop = loja || null; aba = tab || aba; $('#painel').hidden = false; sfx('clique'); draw(); }
export function closeMenu() { $('#painel').hidden = true; shop = null; input.press.length = 0; G.save(); }
function draw() {
  const p = $('#painel'), top = p.querySelector('main')?.scrollTop || 0, head = el('header'), main = el('main'), { S } = G;
  if (!shop) for (const k in ABAS) { const b = el('button', k === aba ? 'on' : '', ABAS[k]); b.onclick = () => { aba = k; sfx('clique'); draw(); }; head.append(b); }
  const x = el('button', 'x', 'Fechar'); x.onclick = closeMenu; head.append(x);
  const h2 = t => main.append(el('h2', '', t));
  if (shop) { h2(shop.titulo); main.append(el('p', '', `Moedas: ${S.moeda}`)); shop.itens().forEach(i => main.append(row(i.nome, i.desc, i.btn, i.fn, i.off))); }
  else if (aba === 'grupo') {
    h2(`Nível ${S.lv}`); main.append(el('p', '', `${S.xp} de ${xpPara(S.lv)} de experiência. Pontos para gastar: ${S.pts}`));
    const st = G.stats(), up = k => () => { S[k]++; S.pts--; G.refresh(); };
    main.append(row(`Força ${S.forca}`, `Dano da espada de Nilo: ${Math.round(st.espada)}`, 'Mais 1', up('forca'), !S.pts), row(`Luz ${S.luz}`, `Dano e cura de Luma: ${Math.round(st.magia)}`, 'Mais 1', up('luz'), !S.pts), row(`Vigor ${S.vigor}`, `Vida: Nilo ${st.hpN}, Luma ${st.hpL}`, 'Mais 1', up('vigor'), !S.pts));
    h2('Magias de Luma'); MAGIAS.forEach(m => { const ok = !m.farol || S.lit.includes(m.farol), r = row(m.nome, ok ? `${m.desc} Custa ${m.mp} de energia.` : `Acenda o ${POI[m.farol].nome} para aprender.`); if (!ok) r.classList.add('feita'); main.append(r); });
  } else if (aba === 'mochila') {
    h2('Itens'); const d = el('div', 'itens'); for (const [k, n] of [['Moedas', S.moeda], ...Object.keys(ITENS).map(i => [ITENS[i], S.inv[i]])]) { const s = el('span', '', k + ' '); s.append(el('b', '', n)); d.append(s); } main.append(d);
    h2('Equipamento'); S.bag.forEach(id => { const e = EQUIP[id], on = S.equip[e.tipo] === id; main.append(row(e.nome + (e.tipo === 'arma' && S.forja ? ` +${S.forja}` : ''), `${TIPOS[e.tipo]}. ${e.desc}`, on ? 'Em uso' : 'Usar', () => { S.equip[e.tipo] = id; G.refresh(); }, on)); });
  } else if (aba === 'missoes') { h2('Missões'); G.missoes().forEach(m => { const r = row(m.nome, m.feita ? 'Concluída' : m.texto); if (m.feita) r.classList.add('feita'); main.append(r); }); }
  else if (aba === 'mapa') {
    const m = el('div'); m.id = 'mapa'; const c = el('canvas'); c.width = c.height = 256; c.getContext('2d').drawImage(G.world.ground, 0, 0, 256, 256); m.append(c);
    const pin = (q, n, cor, cls) => { const s = el('span', cls, n); s.style.cssText = `left:${(q.x + 120) / 2.4}%;top:${(q.z + 120) / 2.4}%;--c:${cor}`; m.append(s); };
    for (const k in POI) pin(POI[k], POI[k].nome, k === 'vila' ? '#8fe4ff' : S.lit.includes(k) ? '#ffd97a' : '#4a3a80'); pin(G.lead, 'Você', '#fff', 'eu'); main.append(m);
  } else {
    h2('Ajustes'); main.append(row('Som', 'Música e efeitos', S.opt.som ? 'Ligado' : 'Desligado', () => G.setOpt('som', !S.opt.som)), row('Gráficos', 'Use o modo leve se o jogo travar', S.opt.leve ? 'Leve' : 'Bonito', () => G.setOpt('leve', !S.opt.leve)));
    h2('Controles'); main.append(el('p', '', 'No celular: arraste do lado esquerdo para andar e do lado direito para girar a câmera.'), el('p', '', 'No teclado: WASD anda, J ataca, Espaço rola, Q troca de herói, 1 a 4 lançam magias, R bebe poção, E interage, M abre o menu. Arraste o mouse para girar a câmera.'));
  }
  p.replaceChildren(head, main); main.scrollTop = top;
}
export function endScreen(titulo, texto, botao) {
  return new Promise(done => { const f = $('#fim'), b = el('button', 'px forte', botao); f.replaceChildren(el('h2', '', titulo), el('p', '', texto), b); f.hidden = false; b.onclick = () => { f.hidden = true; input.press.length = 0; done(); }; });
}
