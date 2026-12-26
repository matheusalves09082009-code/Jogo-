// ARENA DOS CAMPEÕES. Ponto de entrada: monta os sistemas e roda o laço do jogo.
import * as T from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { aproximar, difAngulo, limitar } from './nucleo/util.js';
import { CameraJogo, MODOS } from './nucleo/camera.js';
import { Entrada } from './nucleo/entrada.js';
import { Salvamento } from './nucleo/salvamento.js';
import { Audio } from './nucleo/audio.js';
import { PERFIS, detectar, ResolucaoDinamica } from './nucleo/qualidade.js';
import { criarTexturas } from './grafico/texturas.js';
import { criarMateriais, aplicarRelevo, relogio } from './grafico/materiais.js';
import { criarLobby } from './lobby/lobby.js';
import { RAIO_PRACA } from './lobby/fortaleza.js';
import { Guerreiro, materiaisPersonagem } from './personagens/guerreiro.js';
import { relevoPersonagens } from './personagens/superficie.js';
import { Hud, $ } from './interface/hud.js';
import { Paineis } from './interface/paineis.js';
import { Vitrine } from './interface/vitrine.js';
import { CAPAS } from './dados/campeoes.js';
import { MISSOES } from './dados/missoes.js';
import { Combate } from './combate/combate.js';
import { criarTreino } from './combate/treino.js';
import { Impactos } from './grafico/impactos.js';
import { Provas } from './combate/provas.js';
import { HudCombate } from './interface/hudCombate.js';
import { PATIO } from './lobby/patio.js';

const RAIO = 0.38, vibra = navigator.vibrate?.bind(navigator);

class Jogo {
  constructor() { this.save = new Salvamento(); this.estado = 'carga'; this.pos = new T.Vector3(0, 0, 14.5); this.vel = new T.Vector2(); this.rumo = Math.PI; this.t = 0; this.fila = []; }

  async iniciar() {
    await this.save.carregar();
    const cfg = () => this.save.d.cfg; let etapa = 0; const total = 21, barra = $('#carga u'), rotulo = $('#carga p');
    const passo = async (txt) => { if (txt) rotulo.textContent = txt; barra.style.width = Math.min(100, (++etapa / total) * 100) + '%'; await new Promise((r) => setTimeout(r, 0)); };
    try { this.r = new T.WebGLRenderer({ canvas: $('#tela'), antialias: true, powerPreference: 'high-performance' }); } catch { rotulo.textContent = 'Este aparelho não conseguiu abrir o 3D (WebGL). Atualize o navegador ou tente no Chrome.'; return; }
    const r = this.r; r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = 1.12; r.shadowMap.type = T.PCFSoftShadowMap; r.info.autoReset = false;
    r.domElement.addEventListener('webglcontextlost', (e) => { e.preventDefault(); this.save.gravar(); this.estado = 'perdido'; this.hud?.aviso('O 3D foi interrompido pelo aparelho. Recarregando...', 'engrenagem'); setTimeout(() => location.reload(), 1800); });
    this.perfil = cfg().qualidade === 'auto' ? detectar() : cfg().qualidade;
    await passo('Talhando as pedras'); const tex = await criarTexturas(512, () => passo()); this.mats = criarMateriais(tex); const mp = materiaisPersonagem();
    const capa = CAPAS.find((c) => c.id === this.save.d.capa) || CAPAS[0]; this.heroi = new Guerreiro(mp, capa); await passo('Vestindo o campeão');
    this.lobby = await criarLobby(r, this.mats, mp, tex, passo); const L = this.lobby; L.cena.add(this.heroi.grupo, this.heroi.malhaCapa);
    // sombra de contato: ancora o herói no chão mesmo sem sombras em tempo real
    this.contato = new T.Mesh(new T.PlaneGeometry(1.5, 1.5).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ map: tex.mancha, color: 0x0a0618, transparent: true, opacity: 0.6, depthWrite: false })); this.contato.renderOrder = 1; L.cena.add(this.contato);
    this.vitrine = new Vitrine(r, this.mats, new Guerreiro(mp, capa), L.cena.environment, tex);
    this.audio = new Audio(cfg); this.cam = new CameraJogo(1, L.mundo); this.entrada = new Entrada($('#toque'), $('#manche'), cfg); this.hud = new Hud(this); this.paineis = new Paineis(this); this.hud.criarPlacas([...L.locais, PATIO]);
    this.combate = new Combate(this, new Impactos(L.cena, L.mundo), criarTreino(L, this.mats)); this.hud.combate = new HudCombate(this); this.provas = new Provas(this, mp, tex); this.entrada.clicar = () => this.hud.combate.ant.on && this.combate.pedir('r'); await passo('Armando o pátio de treino');
    this.res = new ResolucaoDinamica(() => this.redimensionar()); this.heroi.animador.aoPisar = (c) => this.audio.pisada(c, this.naGrama()); L.aoMartelar = (p) => this.audio.martelo(p.distanceTo(this.pos));
    L.coroas.forEach((c) => (c.o.visible = !this.save.d.stats.coroas.includes(c.id)));
    const golpe = (k) => () => !this.fila.length && this.combate.pedir(k);
    Object.assign(this.entrada.acoes, { j: golpe('r'), k: golpe('p'), ' ': golpe('e'), q: golpe('h'), r: golpe('u'), e: () => (this.fila.length ? this.avancarFala() : this.interagir()), enter: () => this.fila.length && this.avancarFala(), c: () => this.estado === 'jogo' && !this.paineis.aberto && this.trocarCamera(), escape: () => (this.paineis.aberto ? this.fechar() : this.fila.length ? this.encerrarFala() : this.estado === 'jogo' && this.abrir('config')) });
    addEventListener('resize', () => this.redimensionar()); this.cam.alinhar(this.rumo, this.pos); this.aplicarConfig('tudo'); this.vitrine.retrato($('#perfil canvas')); this.hud.dados(this.save);
    this.cam.cinema(0, innerHeight > innerWidth); await passo('Polindo a armadura'); await r.compileAsync(L.cena, this.cam.cam); barra.style.width = '100%';
    this.moverHeroi(0.016, { x: 0, y: 0 }); this.estado = 'titulo'; $('#carga').hidden = true; const b = $('#jogar'); b.hidden = false; if (!this.save.novo) b.textContent = 'Voltar à fortaleza'; b.onclick = () => this.entrar(); b.focus({ preventScroll: true });
    this.ultimo = performance.now(); r.setAnimationLoop((t) => this.quadro(t));
  }

  entrar() {
    if (this.estado !== 'titulo') return; this.audio.iniciar(); this.audio.espada(); this.estado = 'jogo'; $('#titulo').classList.add('sai'); setTimeout(() => $('#titulo').remove(), 800); this.hud.mostrar(true); this.entrada.ativo = true;
    this.cam.modo = MODOS[this.save.d.camera] ? this.save.d.camera : 'terceira'; const m = MODOS[this.cam.modo]; this.cam.pitchAlvo = m.pitch; if (m.yaw) this.cam.yawAlvo = m.yaw; this.cam.p.dist = 13; this.cam.trans = 0; this.usarCamera(this.cam.modo); this.heroi.tocar('saudacao'); this.save.gravar();
    setTimeout(() => this.hud.lugar('Fortaleza do Primeiro', 'Explore a praça e fale com os moradores'), 900);
  }

  /* ---------- configuração ---------- */
  aplicarConfig(k) {
    const c = this.save.d.cfg; document.documentElement.style.setProperty('--e', c.escala); document.body.classList.toggle('canhoto', c.canhoto); $('#fps').hidden = !c.fps; this.audio.volumes(); this.cam.semTremor = !c.tremor; this.save.marcar(); if (!['qualidade', 'tudo'].includes(k)) return;
    this.perfil = c.qualidade === 'auto' ? detectar() : c.qualidade; const q = PERFIS[this.perfil], L = this.lobby, s = L.sol.shadow; this.r.shadowMap.enabled = q.sombra > 0; L.sol.castShadow = q.sombra > 0;
    if (q.sombra) { s.mapSize.set(q.sombra, q.sombra); s.map?.dispose(); s.map = null; s.camera.left = s.camera.bottom = -q.area; s.camera.right = s.camera.top = q.area; s.camera.updateProjectionMatrix(); }
    L.luzes.quantidade(q.luzes); aplicarRelevo(this.mats, q.relevo); relevoPersonagens(q.relevo); L.part.geometry.setDrawRange(0, Math.floor(L.part.userData.total * q.part)); L.tufos.forEach((t) => (t.count = Math.floor(t.userData.total * q.capim))); L.cena.traverse((o) => { if (o.isMesh && o.material) [].concat(o.material).forEach((m) => (m.needsUpdate = true)); });
    this.composer?.dispose(); this.composer = null; this.res.f = 1; this.res.espera = 3;
    if (q.brilho) { const rt = new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, samples: 4 }); this.composer = new EffectComposer(this.r, rt); this.composer.addPass(new RenderPass(L.cena, this.cam.cam)); this.composer.addPass((this.bloom = new UnrealBloomPass(new T.Vector2(4, 4), 0.34, 0.55, 0.86))); this.composer.addPass(new OutputPass()); }
    this.redimensionar();
  }
  redimensionar() {
    const l = innerWidth, a = innerHeight, px = Math.min(devicePixelRatio || 1, PERFIS[this.perfil].px) * this.res.f; this.l = l; this.a = a; this.r.setPixelRatio(px); this.r.setSize(l, a, false); if (this.composer) { this.composer.setPixelRatio(px); this.composer.setSize(l, a); this.bloom.setSize((l * px) / 2, (a * px) / 2); }
    this.cam.cam.aspect = l / a; this.cam.cam.updateProjectionMatrix(); this.lobby.part.material.uniforms.esc.value = a * px;
  }

  /** Locais já visitados, com o pátio: só para apagar o ponto dourado das placas. */
  vistos() { const s = this.save.d.stats; return s.treino ? [...s.locais, 'treino'] : s.locais; }

  /* ---------- ações ---------- */
  trocarCamera() { this.cam.proxima(); this.audio.clique(); this.usarCamera(this.cam.modo); this.hud.aviso(MODOS[this.cam.modo].nome, 'camera'); }
  usarCamera(m) { this.save.d.camera = m; this.registrar('cameras', m); }
  registrar(lista, id) { const s = this.save.d.stats[lista]; if (s.includes(id)) return false; s.push(id); this.progresso(); return true; }
  /** Confere missões recém-cumpridas e atualiza o HUD. */
  progresso() { const d = this.save.d; this.prontas ??= new Set(MISSOES.filter((m) => m.feito(d.stats) >= m.meta).map((m) => m.id)); for (const m of MISSOES) if (!this.prontas.has(m.id) && m.feito(d.stats) >= m.meta) { this.prontas.add(m.id); this.hud.aviso(`Desafio cumprido: ${m.nome}`); this.audio.premio(); } this.hud.dados(this.save); this.save.marcar(); }
  receber(id) { const m = MISSOES.find((x) => x.id === id), d = this.save.d; if (!m || d.missoes[id] || m.feito(d.stats) < m.meta) return; d.missoes[id] = true; const s = this.save.ganhar(m.moedas, m.xp); this.audio.moeda(); this.hud.aviso(`+${m.moedas} moedas, +${m.xp} de experiência`, 'moeda'); if (s) { this.combate.recalcular(); this.combate.vida = this.combate.at.vida; this.hud.aviso(`Nível ${d.nivel} alcançado`, 'espadas'); this.audio.premio(); } this.hud.dados(this.save); }
  vestir(id) { this.save.d.capa = id; const c = CAPAS.find((x) => x.id === id); this.heroi.trocarCapa(c); this.vitrine.heroi.trocarCapa(c); this.save.gravar(); this.hud.dados(this.save); }
  abrir(id) { if (this.estado !== 'jogo' || this.fila.length) return; if (this.paineis.aberto) this.fechar(); this.entrada.soltar(); this.entrada.ativo = false; this.audio.abrir(); this.vitrine.vel = 0; this.vitrine.alvo = this.vitrine.giro = id === 'mercador' ? Math.PI - 0.55 : 0.35; this.paineis.abrir(id); this.hud.esconder(true); if (this.paineis.vitrine) { this.vitrine.heroi.grupo.rotation.y = this.vitrine.giro; this.vitrine.heroi.capa.reiniciar(); if (id === 'salao') this.vitrine.heroi.tocar('saudacao'); } }
  fechar() { if (!this.paineis.aberto) return; const m = this.paineis.aberto === 'mercador'; this.paineis.fechar(); this.audio.fechar(); this.entrada.ativo = true; this.hud.esconder(false); if (m) this.vitrine.heroi.trocarCapa(CAPAS.find((c) => c.id === this.save.d.capa)); this.save.gravar(); }
  interagir() { if (this.estado !== 'jogo' || this.paineis.aberto || !this.alvo || this.provas.ativa) return; const a = this.alvo; if (a.dados) { this.npc = a; this.fila = [...a.dados.falas]; this.entrada.soltar(); this.entrada.ativo = false; this.audio.abrir(); this.hud.usar(null); this.hud.fala(a.dados.nome, this.fila[0], this.fila.length === 1); this.registrar('conversas', a.id); } else this.abrir(a.id); }
  avancarFala() { this.fila.shift(); this.audio.clique(); if (!this.fila.length) return this.encerrarFala(); this.hud.fala(this.npc.dados.nome, this.fila[0], this.fila.length === 1); }
  encerrarFala() { this.fila = []; this.npc = null; this.hud.fala(null); this.entrada.ativo = true; }

  vibrar(ms) { if (this.save.d.cfg.vibrar) try { vibra?.(ms); } catch { /* sem vibração */ } }

  /* ---------- simulação ---------- */
  naGrama() { const p = this.pos, r = Math.hypot(p.x, p.z); return r > RAIO_PRACA + 0.5 && p.y < 0.1 && !this.lobby.locais.some((l) => { const n = Math.hypot(l.x, l.z); return Math.abs((p.x * l.z - p.z * l.x) / n) < 1.9 && p.x * l.x + p.z * l.z > 0; }) && !(Math.abs(p.x) < 1.9 && p.z > 0); }
  moverHeroi(dt, e) {
    const y = this.cam.yaw, c = Math.cos(y), s = Math.sin(y), dx = e.x * c + e.y * s, dz = -e.x * s + e.y * c, m = Math.min(1, Math.hypot(e.x, e.y)), v = this.vel, k = m > 0.01 ? 9 : 12, C = this.combate, trava = C?.mov, guarda = C?.defendendo, VEL_MAX = (C?.at.passo || 5.6) * (guarda ? 0.42 : 1);
    if (trava) v.copy(trava); else { v.x = aproximar(v.x, dx * VEL_MAX, k, dt); v.y = aproximar(v.y, dz * VEL_MAX, k, dt); } if (guarda && C.recuoDef > 0) { C.recuoDef -= dt; v.set(C.kx, C.kz); } let vel = v.length(); if (m < 0.01 && vel < 0.12) { v.set(0, 0); vel = 0; }
    const p = this.pos, ax = p.x, az = p.z, n = Math.max(1, Math.ceil((vel * dt) / 0.25)); for (let i = 0; i < n; i++) { p.x += (v.x * dt) / n; p.z += (v.y * dt) / n; this.lobby.mundo.resolver(p, RAIO); this.provas?.conter(p, RAIO); }
    const alt = this.lobby.mundo.altura(p.x, p.z); p.y = Math.abs(alt - p.y) > 1.2 ? alt : aproximar(p.y, alt, 20, dt);
    const real = dt > 0 ? Math.hypot(p.x - ax, p.z - az) / dt : 0; let gira = 0;
    const mira = C?.rumoAlvo ?? null; if (mira !== null) this.rumo += difAngulo(this.rumo, mira) * (1 - Math.exp(-(trava ? 24 : 12) * dt)); else if (vel > 0.15 && !trava) { const d = difAngulo(this.rumo, Math.atan2(v.x, v.y)), g = d * (1 - Math.exp(-11 * dt)); this.rumo += g; gira = dt > 0 ? g / dt : 0; }
    this.andou = trava ? 0 : Math.min(real, VEL_MAX); const h = this.heroi; h.grupo.position.copy(p); h.grupo.rotation.y = this.rumo;
    let olhar = [0, 0]; const o = this.npc?.grupo.position || (this.alvo && (this.alvo.centro || this.alvo.grupo.position)); if (o && this.andou < 3) { const a = difAngulo(this.rumo, Math.atan2(o.x - p.x, o.z - p.z)); if (Math.abs(a) < 1.9) olhar = [a, 0]; }
    if (this.npc && vel < 0.1) this.rumo += difAngulo(this.rumo, Math.atan2(o.x - p.x, o.z - p.z)) * (1 - Math.exp(-6 * dt));
    // andando de lado em guarda: as pernas seguem o passo e o tronco continua de frente para o alvo
    let sentido = 1, torcao = 0; if (guarda && vel > 0.2) { const a = difAngulo(this.rumo, Math.atan2(v.x, v.y)); sentido = Math.abs(a) > 1.75 ? -1 : 1; torcao = limitar(sentido > 0 ? a : difAngulo(Math.PI, a), -0.9, 0.9); }
    h.atualizar(dt, this.andou < 0.15 ? 0 : this.andou, { defesa: guarda, sentido, torcao, alerta: C?.quente > 0, olhar, incl: limitar(-gira * 0.028 * Math.min(1, this.andou / 4), -0.16, 0.16), chao: alt });
    this.contato.position.set(p.x, alt + 0.03, p.z);
  }
  explorar(dt) {
    const p = this.pos, L = this.lobby, s = this.save.d.stats; this.noPatio = Math.hypot(p.x - PATIO.p.x, p.z - PATIO.p.z); s.segundos += dt; const m0 = Math.floor(s.metros / 10); s.metros += this.andou * dt; if (Math.floor(s.metros / 10) !== m0) this.progresso(); if (this.provas.ativa) { this.alvo = null; return; }
    let melhor = null, md = 9; for (const l of L.locais) { const d = Math.hypot(l.ponto.x - p.x, l.ponto.z - p.z); if (d < 2.7 && d < md) { melhor = l; md = d; } if (d < 4.2 && this.aqui !== l.id) { this.aqui = l.id; this.registrar('locais', l.id); this.hud.lugar(l.nome, l.sub); } }
    if (Math.hypot(PATIO.ponto.x - p.x, PATIO.ponto.z - p.z) < 1.5) { melhor = PATIO; md = 1.5; } if (this.noPatio < PATIO.raio && this.aqui !== 'treino') { this.aqui = 'treino'; this.hud.lugar(PATIO.nome, PATIO.sub); if (!s.treino) { s.treino = true; this.save.marcar(); this.hud.aviso(matchMedia('(pointer: coarse)').matches ? 'Botão dourado ataca. O quadro ensina os combos.' : 'J ataca, K é o golpe pesado. O quadro ensina o resto.', 'espadas'); } }
    for (const n of L.npcs) { const g = n.grupo.position, d = Math.hypot(g.x - p.x, g.z - p.z) - 0.4; if (d < 2.2 && d < md) { melhor = n; md = d; } }
    if (this.aqui && this.noPatio > PATIO.raio + 1.5 && L.locais.every((l) => Math.hypot(l.ponto.x - p.x, l.ponto.z - p.z) > 8)) this.aqui = null;
    this.alvo = melhor; this.hud.usar(melhor ? melhor.dados?.acao || melhor.acao : null);
    if (!s.terraco && p.y > 2.2 && p.z < -26) { s.terraco = true; this.hud.lugar('Terraço do Castelo', 'A fortaleza inteira aos seus pés'); this.progresso(); }
    for (const c of L.coroas) if (c.o.visible && Math.hypot(c.o.position.x - p.x, c.o.position.z - p.z) < 1.1 && Math.abs(c.y - 1 - p.y) < 1) { c.o.visible = false; this.audio.premio(); this.registrar('coroas', c.id); this.hud.aviso(`Coroa perdida ${s.coroas.length} de ${L.coroas.length}`, 'moeda'); }
    // ambiente sonoro
    if ((this.ta = (this.ta || 0) - dt) < 0) { this.ta = 0.25; let f = 99, o = 99, tom = 55; for (const x of L.fontes) { const d = x.p.distanceTo(p); x.i >= 40 ? d < o && ((o = d), (tom = x.cor === 0xff4a1a ? 41 : x.cor === 0x4fa8ff ? 65 : 55)) : x.fixa || (f = Math.min(f, d)); } this.audio.ambiente(f, o, tom); }
  }

  quadro(agora) {
    if (this.estado === 'perdido') return; const bruto = (agora - this.ultimo) / 1000; this.ultimo = agora; const dt = limitar(bruto, 0, 0.05); this.t += dt; relogio.value = this.t; const retrato = this.a > this.l, r = this.r; r.info.reset(); this.res.quadro(bruto); this.save.tique(dt);
    if (this.paineis.vitrine) { this.vitrine.desenhar(dt, this.l, this.a, retrato); return; }
    const e = this.entrada.ler(), parado = this.provas.ativa && !!this.paineis.aberto; // abrir as configurações pausa a luta
    if (this.estado === 'titulo') { this.cam.cinema(dt, retrato); this.moverHeroi(dt, { x: 0, y: 0 }); }
    else if (!parado) { if (e.dx || e.dy) this.cam.girar(e.dx, e.dy); if (e.zoom !== 1) this.cam.aproximarZoom(e.zoom); const ent = this.entrada.ativo ? e : { x: 0, y: 0 }, C = this.combate, dh = C.passo(dt, ent, this.entrada.ativo && this.entrada.defesa); this.moverHeroi(dh, ent); C.depois(dt, dh); this.provas.atualizar(dt); if (this.entrada.ativo) this.explorar(dt); this.cam.atualizar(dt, this.pos, this.rumo, C.lutando && C.alvoAtual ? 0 : this.andou, retrato, !!this.npc); this.hud.atualizarPlacas(this.cam.cam, this.pos, this.l, this.a, this.vistos()); const v = this.cam.perto > 1.1; this.heroi.grupo.visible = this.heroi.malhaCapa.visible = v; }
    if (this.estado === 'jogo') this.hud.combate.atualizar(dt, this.cam.cam, this.l, this.a, this.noPatio < PATIO.raio + 1.5 || this.provas.ativa);
    this.lobby.atualizar(dt, this.t, this.pos, this.cam.cam.position);
    this.composer ? this.composer.render(dt) : r.render(this.lobby.cena, this.cam.cam);
    if (this.save.d.cfg.fps && (this.tf = (this.tf || 0) - dt) < 0) { this.tf = 0.5; $('#fps').textContent = `${Math.round(this.res.fps)} qps, ${r.info.render.calls} desenhos, ${Math.round(r.info.render.triangles / 1000)} mil triângulos`; }
  }
}

const jogo = new Jogo(); window.arena = jogo; // acesso para testes automáticos
jogo.iniciar().catch((e) => { console.error(e); const p = $('#carga p'); if (p) p.textContent = 'Algo deu errado ao abrir o jogo: ' + e.message; });
