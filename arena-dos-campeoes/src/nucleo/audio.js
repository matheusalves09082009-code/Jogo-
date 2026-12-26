// Som sintetizado (nenhum arquivo externo): música do lobby, ambiente, passos e interface.
const nota = (n) => 440 * 2 ** ((n - 69) / 12);
export class Audio {
  constructor(cfg) { this.cfg = cfg; this.ctx = null; }
  iniciar() {
    if (this.ctx) { this.ctx.resume(); return; }
    const C = window.AudioContext || window.webkitAudioContext; if (!C) return; const c = (this.ctx = new C()); this.saida = c.createGain(); const comp = c.createDynamicsCompressor(); this.saida.connect(comp).connect(c.destination);
    this.canais = {}; for (const k of ['musica', 'efeitos', 'ambiente']) { this.canais[k] = c.createGain(); this.canais[k].connect(this.saida); }
    const n = c.sampleRate * 2, b = (this.ruido = c.createBuffer(1, n, c.sampleRate)), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    // eco de pátio de pedra
    const ir = c.createBuffer(2, c.sampleRate * 2.2, c.sampleRate); for (let e = 0; e < 2; e++) { const q = ir.getChannelData(e); for (let i = 0; i < q.length; i++) q[i] = (Math.random() * 2 - 1) * (1 - i / q.length) ** 3.2; } this.eco = c.createConvolver(); this.eco.buffer = ir; const ge = c.createGain(); ge.gain.value = 0.32; this.eco.connect(ge).connect(this.canais.musica);
    this.volumes(); this.vento(); this.passo = 0; this.prox = c.currentTime + 0.3; this.tocador = setInterval(() => this.agendar(), 200);
    document.addEventListener('visibilitychange', () => (document.hidden ? c.suspend() : c.resume()));
  }
  volumes() { if (!this.ctx) return; const g = this.cfg(), t = this.ctx.currentTime; this.saida.gain.setTargetAtTime(g.geral, t, 0.05); this.canais.musica.gain.setTargetAtTime(g.musica * 0.5, t, 0.05); this.canais.efeitos.gain.setTargetAtTime(g.efeitos, t, 0.05); this.canais.ambiente.gain.setTargetAtTime(g.ambiente, t, 0.05); }
  filtroRuido(canal, tipo, freq, q, ganho) { const c = this.ctx, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.ruido; s.loop = true; f.type = tipo; f.frequency.value = freq; f.Q.value = q; g.gain.value = ganho; s.connect(f).connect(g).connect(this.canais[canal]); return { s, f, g }; }
  vento() {
    const v = this.filtroRuido('ambiente', 'bandpass', 380, 0.8, 0.05), l = this.ctx.createOscillator(), lg = this.ctx.createGain(); l.frequency.value = 0.07; lg.gain.value = 0.03; l.connect(lg).connect(v.g.gain); l.start(); v.s.start();
    this.fogo = this.filtroRuido('ambiente', 'lowpass', 520, 0.4, 0); this.fogo.s.start(); this.portal = this.ctx.createOscillator(); this.portal.type = 'sawtooth'; this.portal.frequency.value = 55; const pf = this.ctx.createBiquadFilter(); pf.type = 'lowpass'; pf.frequency.value = 190; pf.Q.value = 5; this.gp = this.ctx.createGain(); this.gp.gain.value = 0; this.portal.connect(pf).connect(this.gp).connect(this.canais.ambiente); this.portal.start();
  }
  /** Volume do fogo e dos portais pela distância do jogador. */
  ambiente(dFogo, dPortal, tom) { if (!this.ctx) return; const t = this.ctx.currentTime; this.fogo.g.gain.setTargetAtTime(0.16 * Math.max(0, 1 - dFogo / 9) ** 2, t, 0.2); if (dFogo < 8 && Math.random() < 0.06) this.sopro(1800 + Math.random() * 2500, 0.012, 0.05 * (1 - dFogo / 8), 'ambiente'); this.gp.gain.setTargetAtTime(0.13 * Math.max(0, 1 - dPortal / 12) ** 2, t, 0.2); this.portal.frequency.setTargetAtTime(tom, t, 0.4); }
  sopro(freq, dur, vol, canal = 'efeitos', q = 1, tipo = 'bandpass') { if (!this.ctx) return; const c = this.ctx, t = c.currentTime, n = this.filtroRuido(canal, tipo, freq, q, 0); n.g.gain.setValueAtTime(vol, t); n.g.gain.exponentialRampToValueAtTime(0.0001, t + dur); n.s.start(t, Math.random()); n.s.stop(t + dur + 0.02); }
  tom(f, dur, vol, { tipo = 'triangle', canal = 'efeitos', em = 0, ate = f, eco = false } = {}) { if (!this.ctx) return; const c = this.ctx, t = Math.max(c.currentTime, em || c.currentTime), o = c.createOscillator(), g = c.createGain(); o.type = tipo; o.frequency.setValueAtTime(f, t); if (ate !== f) o.frequency.exponentialRampToValueAtTime(ate, t + dur); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(g).connect(this.canais[canal]); if (eco) g.connect(this.eco); o.start(t); o.stop(t + dur + 0.03); }
  pisada(corr, grama) { grama ? this.sopro(900 + Math.random() * 300, 0.09, 0.07 + corr * 0.05, 'efeitos', 0.7) : (this.sopro(210 + Math.random() * 70, 0.08, 0.2 + corr * 0.14, 'efeitos', 1.2), this.sopro(2600, 0.03, 0.02 + corr * 0.02)); if (Math.random() < 0.5) this.sopro(5200 + Math.random() * 900, 0.035, 0.012 + corr * 0.012, 'efeitos', 6); }
  martelo(d) { const v = 0.16 * Math.max(0, 1 - d / 24) ** 2; if (v < 0.004) return; for (const [f, k] of [[1320, 1], [2790, 0.6], [4180, 0.35]]) this.tom(f * (0.99 + Math.random() * 0.02), 0.5, v * k, { tipo: 'sine', canal: 'ambiente' }); this.sopro(3000, 0.03, v, 'ambiente'); }
  clique() { this.tom(620, 0.07, 0.09, { ate: 880 }); } abrir() { this.tom(330, 0.16, 0.09, { ate: 495 }); this.sopro(1400, 0.12, 0.03); } fechar() { this.tom(495, 0.12, 0.07, { ate: 330 }); } negar() { this.tom(190, 0.18, 0.12, { tipo: 'square', ate: 150 }); }
  premio() { if (!this.ctx) return; const t = this.ctx.currentTime; [72, 76, 79, 84].forEach((n, i) => this.tom(nota(n), 0.5, 0.11, { em: t + i * 0.075, eco: true })); } moeda() { if (!this.ctx) return; const t = this.ctx.currentTime; this.tom(1320, 0.1, 0.08, { tipo: 'sine' }); this.tom(1980, 0.32, 0.09, { tipo: 'sine', em: t + 0.07, eco: true }); }
  /* ---------- combate ---------- */
  balanco(tipo = 'leve', v = 1) { const [f, d, g] = { leve: [2600, 0.16, 0.13], medio: [1700, 0.22, 0.17], pesado: [1050, 0.3, 0.22], contra: [3400, 0.2, 0.2], escudo: [700, 0.18, 0.16] }[tipo] || [2000, 0.2, 0.15]; this.varrida(f * 0.45, f, d, g * v); if (tipo !== 'escudo') this.tom(f * 1.4, d * 1.2, 0.012 * v, { tipo: 'sine', ate: f * 0.9 }); }
  /** Ruído cujo tom sobe e desce: o ar cortado pela lâmina. */
  varrida(a, b, dur, vol) { if (!this.ctx) return; const t = this.ctx.currentTime, n = this.filtroRuido('efeitos', 'bandpass', a, 1.6, 0); n.f.frequency.setValueAtTime(a, t); n.f.frequency.exponentialRampToValueAtTime(b, t + dur * 0.45); n.f.frequency.exponentialRampToValueAtTime(a * 0.8, t + dur); n.g.gain.setValueAtTime(0.0001, t); n.g.gain.exponentialRampToValueAtTime(vol, t + dur * 0.4); n.g.gain.exponentialRampToValueAtTime(0.0001, t + dur); n.s.start(t, Math.random()); n.s.stop(t + dur + 0.02); }
  acerto(metal, f = 0.6) { const r = 0.94 + Math.random() * 0.12; this.tom(150 * r, 0.14 + f * 0.08, 0.32 * f + 0.1, { tipo: 'sine', ate: 52 }); if (metal) { for (const [q, k] of [[1180, 1], [2310, 0.55], [3720, 0.3]]) this.tom(q * r, 0.22 + f * 0.2, 0.06 * k * (0.6 + f), { tipo: 'triangle' }); this.sopro(4200, 0.05, 0.22 * f + 0.06); } else { this.sopro(900 * r, 0.12, 0.34 * f + 0.14, 'efeitos', 0.8); this.sopro(3200, 0.09, 0.1); } }
  escudo(v = 0.6) { this.tom(240, 0.12, 0.1 * v, { ate: 170 }); this.sopro(1500, 0.06, 0.08 * v); }
  bloqueio() { this.tom(210, 0.2, 0.26, { ate: 90 }); for (const f of [760, 1490, 2870]) this.tom(f * (0.98 + Math.random() * 0.04), 0.3, 0.05); this.sopro(2600, 0.07, 0.22); }
  aparo() { this.tom(160, 0.2, 0.24, { tipo: 'sine', ate: 60 }); for (const [f, d] of [[1760, 0.9], [2640, 1.1], [3950, 0.8]]) this.tom(f, d, 0.07, { tipo: 'sine', eco: true }); this.sopro(5200, 0.12, 0.2, 'efeitos', 2); }
  esquiva() { this.varrida(420, 1300, 0.26, 0.2); } lento() { this.tom(880, 0.6, 0.05, { tipo: 'sine', ate: 220, eco: true }); }
  baque() { this.tom(120, 0.32, 0.38, { tipo: 'sine', ate: 38 }); this.sopro(260, 0.25, 0.36, 'efeitos', 0.6, 'lowpass'); }
  impacto(v = 1) { this.tom(95, 0.9, 0.55 * v, { tipo: 'sine', ate: 26 }); this.tom(190, 0.3, 0.3 * v, { ate: 45 }); this.sopro(420, 0.7, 0.55 * v, 'efeitos', 0.5, 'lowpass'); this.sopro(1900, 0.35, 0.24 * v); for (const f of [523, 784]) this.tom(f, 1.2, 0.035 * v, { tipo: 'sine', eco: true }); }
  juizo() { if (!this.ctx) return; const t = this.ctx.currentTime; [50, 57, 62, 66, 69, 74].forEach((n, i) => this.tom(nota(n), 1.7 - i * 0.1, 0.05, { em: t + 0.1 + i * 0.11, tipo: i < 2 ? 'sawtooth' : 'triangle', eco: true })); this.varrida(300, 2400, 1.4, 0.12); }
  dor() { this.tom(170, 0.22, 0.26, { tipo: 'square', ate: 70 }); this.sopro(700, 0.14, 0.26); } derrota() { if (!this.ctx) return; const t = this.ctx.currentTime; [62, 58, 55, 50].forEach((n, i) => this.tom(nota(n), 0.9, 0.09, { em: t + i * 0.2, eco: true })); this.baque(); }
  /* ---------- criaturas ---------- */
  arco() { this.tom(180, 0.12, 0.2, { ate: 90 }); this.varrida(900, 3200, 0.2, 0.2); } magia() { for (const f of [392, 587, 880]) this.tom(f, 0.5, 0.05, { tipo: 'sine', ate: f * 1.5, eco: true }); this.varrida(500, 1900, 0.4, 0.14); }
  surgir() { this.tom(62, 0.9, 0.26, { tipo: 'sawtooth', ate: 110 }); this.varrida(200, 900, 0.8, 0.14); } protecao() { for (const f of [523, 698, 1046]) this.tom(f, 0.7, 0.04, { tipo: 'sine', eco: true }); }
  vitoria() { if (!this.ctx) return; const t = this.ctx.currentTime; [62, 66, 69, 74, 78].forEach((n, i) => this.tom(nota(n), 0.9, 0.12, { em: t + i * 0.11, eco: true })); this.tom(nota(50), 1.4, 0.16, { em: t + 0.44, tipo: 'sawtooth' }); }
  /** Voz de cada espécie. que: alerta, ataque, dor, morte, some. v = volume pela distância. */
  criatura(voz, que, v = 1, forte = false) {
    if (!this.ctx) return; const t = this.ctx.currentTime, r = 0.92 + Math.random() * 0.16, sobe = que === 'alerta' ? 1.4 : que === 'morte' ? 0.45 : que === 'dor' ? 0.7 : 1.15, dur = { alerta: 0.45, ataque: 0.2, dor: 0.16, morte: 0.6, some: 0.5 }[que] || 0.2;
    if (voz === 'goblin') { for (let i = 0; i < (que === 'alerta' ? 3 : que === 'morte' ? 2 : 1); i++) this.tom((520 + i * 90) * r, 0.13 + dur * 0.3, 0.09 * v, { tipo: 'sawtooth', em: t + i * 0.11, ate: 520 * r * sobe }); this.sopro(1900 * r, 0.1, 0.07 * v, 'efeitos', 2); }
    else if (voz === 'osso') { const n = que === 'morte' ? 11 : que === 'alerta' ? 7 : 3; for (let i = 0; i < n; i++) this.tom((900 + Math.random() * 900) * r, 0.045, 0.085 * v, { tipo: 'square', em: t + i * 0.05 + Math.random() * 0.02, ate: 500 }); }
    else if (voz === 'orc') { this.tom(88 * r, 0.3 + dur, (forte ? 0.32 : 0.24) * v, { tipo: 'sawtooth', ate: 88 * r * (sobe > 1 ? 1.25 : 0.6) }); this.tom(131 * r, 0.25 + dur, 0.12 * v, { tipo: 'square', ate: 70 }); this.sopro(420, 0.3 + dur * 0.6, 0.24 * v, 'efeitos', 0.8); }
    else if (voz === 'lobo') { if (que === 'alerta') { this.tom(290 * r, 0.5, 0.09 * v, { tipo: 'triangle', ate: 610 * r, eco: true }); this.tom(610 * r, 0.9, 0.09 * v, { tipo: 'triangle', em: t + 0.45, ate: 440 * r, eco: true }); } else { for (let i = 0; i < 4; i++) this.tom((que === 'dor' || que === 'morte' ? 620 - i * 90 : 105 + i * 8) * r, 0.09, 0.13 * v, { tipo: 'sawtooth', em: t + i * 0.05 }); this.sopro(600, 0.25, 0.16 * v, 'efeitos', 1.2); } }
    else if (voz === 'espectro') { for (const f of [330, 349, 494]) this.tom(f * r, 0.5 + dur, 0.045 * v, { tipo: 'sine', ate: f * r * sobe, eco: true }); this.varrida(700, 1600, 0.5, 0.09 * v); }
    else { this.tom(66 * r, 0.35 + dur, 0.22 * v, { tipo: 'sawtooth', ate: 66 * sobe }); this.tom(99 * r, 0.3 + dur, 0.1 * v, { tipo: 'square', ate: 99 * sobe, eco: true }); this.sopro(300, 0.35, 0.16 * v, 'efeitos', 0.7); }
  }
  engrenagem() { if (!this.ctx) return; const t = this.ctx.currentTime; for (let i = 0; i < 6; i++) this.tom(320 + i * 40, 0.04, 0.05, { tipo: 'square', em: t + i * 0.09 }); }
  espada() { this.sopro(3800, 0.28, 0.09, 'efeitos', 3); this.tom(2400, 0.5, 0.025, { tipo: 'sine', ate: 2650 }); }

  // Tema do lobby: alaúde dedilhado em ré dórico, bordão grave e flauta, com variação a cada volta.
  agendar() {
    const c = this.ctx; if (!c || c.state !== 'running') return; const bat = 60 / 76 / 2;
    const ACORDES = [[38, 62, 65, 69], [36, 60, 64, 67], [41, 60, 65, 69], [43, 59, 62, 67], [38, 62, 65, 69], [34, 58, 62, 65], [36, 60, 64, 67], [38, 57, 62, 65]], MELODIA = [74, 0, 77, 76, 74, 0, 72, 0, 72, 0, 74, 76, 72, 0, 67, 0, 69, 0, 72, 77, 76, 0, 72, 0, 74, 0, 71, 0, 67, 0, 0, 0, 74, 0, 77, 81, 79, 0, 77, 0, 77, 0, 74, 0, 70, 0, 74, 0, 76, 0, 72, 74, 76, 0, 79, 0, 74, 0, 0, 0, 0, 0, 0, 0];
    while (this.prox < c.currentTime + 0.5) {
      const p = this.passo % 64, volta = Math.floor(this.passo / 64), a = ACORDES[Math.floor(p / 8)], t = this.prox, i = p % 8;
      const dedo = a[1 + [0, 1, 2, 1, 2, 1, 0, 1][i]] + (i === 4 ? 12 : 0); this.tom(nota(dedo), 0.9, 0.05, { canal: 'musica', em: t, eco: true }); this.tom(nota(dedo) * 2.003, 0.3, 0.014, { canal: 'musica', em: t, tipo: 'sine' });
      if (i === 0) { this.corda(nota(a[0]), bat * 8.4, 0.055, t); this.corda(nota(a[0] + 7), bat * 8.4, 0.03, t); if (volta % 2) this.corda(nota(a[2]), bat * 8.4, 0.022, t); } if (i === 0 || (i === 5 && volta % 2)) this.tambor(t, i ? 0.1 : 0.17);
      if (volta % 3 !== 0 && MELODIA[p]) this.flauta(nota(MELODIA[p]), bat * (MELODIA[(p + 1) % 64] ? 1 : 2.4), 0.034, t);
      this.passo++; this.prox += bat;
    }
  }
  corda(f, dur, vol, t) { const c = this.ctx, g = c.createGain(), l = c.createBiquadFilter(); l.type = 'lowpass'; l.frequency.value = 620; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.7); g.gain.setValueAtTime(vol, t + dur - 0.8); g.gain.linearRampToValueAtTime(0.0001, t + dur); for (const d of [-5, 5]) { const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = d; o.connect(l); o.start(t); o.stop(t + dur + 0.05); } l.connect(g).connect(this.canais.musica); g.connect(this.eco); }
  flauta(f, dur, vol, t) { const c = this.ctx, o = c.createOscillator(), g = c.createGain(), v = c.createOscillator(), vg = c.createGain(); o.type = 'sine'; o.frequency.value = f; v.frequency.value = 5.2; vg.gain.value = f * 0.006; v.connect(vg).connect(o.frequency); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.07); g.gain.linearRampToValueAtTime(vol * 0.7, t + dur * 0.7); g.gain.linearRampToValueAtTime(0.0001, t + dur); o.connect(g).connect(this.canais.musica); g.connect(this.eco); for (const x of [o, v]) { x.start(t); x.stop(t + dur + 0.05); } }
  tambor(t, vol) { const c = this.ctx, o = c.createOscillator(), g = c.createGain(); o.frequency.setValueAtTime(120, t); o.frequency.exponentialRampToValueAtTime(46, t + 0.18); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.4); o.connect(g).connect(this.canais.musica); g.connect(this.eco); o.start(t); o.stop(t + 0.45); }
}
