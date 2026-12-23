// Efeitos e música gerados na hora com WebAudio.
let ac, master, musicBus, on = true, next = 0, step = 0;
let mood = 'campo', fight = false;
const SCALES = { titulo: [0, 2, 3, 7, 8], campo: [0, 2, 3, 7, 10], floresta: [0, 2, 3, 5, 10], deserto: [0, 1, 4, 5, 8], neve: [0, 3, 7, 8, 10], pantano: [0, 1, 3, 6, 8], cinzas: [0, 1, 5, 6, 8], chefe: [0, 1, 3, 6, 7] };
const ROOT = { titulo: 50, campo: 55, floresta: 52, deserto: 50, neve: 57, pantano: 48, cinzas: 45, chefe: 45 };
const hz = n => 440 * 2 ** ((n - 69) / 12);

export function startAudio() {
  if (ac) { ac.resume(); return; }
  try {
    ac = new (window.AudioContext || window.webkitAudioContext)();
    master = ac.createGain(); master.gain.value = on ? .5 : 0; master.connect(ac.destination);
    musicBus = ac.createGain(); musicBus.gain.value = .5; musicBus.connect(master);
    // salão de pedra: eco longo para dar peso à trilha
    const rv = ac.createConvolver(), n = ac.sampleRate * 3, ib = ac.createBuffer(2, n, ac.sampleRate); for (let c = 0; c < 2; c++) { const d = ib.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 3.2; } rv.buffer = ib; const wet = ac.createGain(); wet.gain.value = .55; musicBus.connect(rv).connect(wet).connect(master);
    next = ac.currentTime + .1;
  } catch { ac = null; }
}
export function setSound(v) { on = v; if (ac) master.gain.value = v ? .5 : 0; }
export function setMood(m, f) { mood = SCALES[m] ? m : 'campo'; fight = f; }

function tone(f, t, len, type, vol, to, bus = master) {
  const o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + len);
  g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(vol, t + Math.min(.02, len / 4)); g.gain.exponentialRampToValueAtTime(.0001, t + len);
  o.connect(g).connect(bus); o.start(t); o.stop(t + len + .02);
}
function voice(type, f, t, len, vol, cut, atk) { const o = ac.createOscillator(), l = ac.createBiquadFilter(), g = ac.createGain(); o.type = type; o.frequency.value = f; l.type = 'lowpass'; l.frequency.setValueAtTime(cut[0], t); l.frequency.exponentialRampToValueAtTime(cut[1], t + len); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(vol, t + atk); g.gain.exponentialRampToValueAtTime(.0001, t + len); o.connect(l).connect(g).connect(musicBus); o.start(t); o.stop(t + len + .05); }
const pad = (f, t, len, v) => { voice('sawtooth', f, t, len, v * .5, [260, 420], len * .35); voice('sawtooth', f * 1.006, t, len, v * .5, [240, 380], len * .4); };
const pluck = (f, t, len, v) => voice('sawtooth', f, t, len, v, [2200, 220], .008);
let nb;
function hiss(t, len, vol, freq, bus = master) {
  if (!nb) { nb = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
  s.buffer = nb; f.type = 'bandpass'; f.frequency.value = freq; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + len);
  s.connect(f).connect(g).connect(bus); s.start(t, Math.random() * .5, len);
}
const FX = {
  corte: t => hiss(t, .13, .35, 2600), acerto: t => { hiss(t, .1, .5, 700); tone(180, t, .1, 'square', .16, 70); },
  dano: t => { tone(240, t, .2, 'sawtooth', .16, 80); hiss(t, .12, .3, 400); }, rolar: t => hiss(t, .22, .2, 900),
  raio: t => tone(720, t, .14, 'triangle', .16, 1300), fogo: t => { hiss(t, .4, .4, 500); tone(160, t, .35, 'sawtooth', .13, 60); },
  cura: t => [0, 4, 7, 12].forEach((n, i) => tone(hz(72 + n), t + i * .06, .3, 'sine', .14)),
  vento: t => { hiss(t, .7, .4, 1100); hiss(t + .15, .6, .3, 1700); }, gelo: t => [0, 7, 11, 14, 19].forEach((n, i) => tone(hz(80 + n), t + i * .03, .35, 'triangle', .09)),
  item: t => { tone(hz(69), t, .2, 'triangle', .13); tone(hz(76), t + .07, .35, 'triangle', .13); }, clique: t => { tone(240, t, .05, 'triangle', .13, 160); hiss(t, .03, .12, 1800); },
  flecha: t => { hiss(t, .12, .3, 3400); tone(320, t, .06, 'triangle', .12, 140); }, agua: t => hiss(t, .18, .1, 700), asas: t => { for (let i = 0; i < 5; i++) hiss(t + i * .07, .05, .14, 900); },
  fala: t => tone(110 + Math.random() * 30, t, .05, 'triangle', .05), aviso: t => tone(150, t, .4, 'sawtooth', .09, 210),
  nivel: t => [0, 3, 7, 12, 15].forEach((n, i) => tone(hz(55 + n), t + i * .1, .8, 'triangle', .14)),
  farol: t => [0, 7, 12, 16, 19, 24].forEach((n, i) => { tone(hz(55 + n), t + i * .16, 1.6, 'triangle', .13); tone(hz(43 + n), t + i * .16, 1.6, 'sine', .1); }),
  pancada: t => { tone(110, t, .4, 'sine', .5, 35); hiss(t, .3, .5, 200); }, queda: t => [12, 7, 3, 0].forEach((n, i) => tone(hz(50 + n), t + i * .18, .4, 'triangle', .16)),
};
export function sfx(name) { if (ac && on && ac.state === 'running') FX[name](ac.currentTime); }

// Chamada a cada quadro: agenda as próximas notas.
export function tickMusic() {
  if (!ac || !on || ac.state !== 'running') return;
  if (next < ac.currentTime - 1) next = ac.currentTime;
  while (next < ac.currentTime + .25) {
    const sc = SCALES[mood], root = ROOT[mood], beat = fight ? .19 : .4, bar = Math.floor(step / 16), s = step % 16;
    const deg = [0, 3, 1, 4][bar % 4], n = i => root + sc[((i % 5) + 5) % 5] + 12 * Math.floor(i / 5);
    if (s === 0) for (const [k, v] of [[-12, .2], [-5, .07], [0, .1]]) { pad(hz(n(deg) + k), next, beat * 17, v); }
    const r = Math.abs(Math.sin(step * 12.9898 + bar * 3.1) * 43758.5) % 1;
    if (s % 2 === 0 && r > (fight ? .2 : .55)) pluck(hz(n(deg + [0, 2, 4, 5, 4, 2, 3, 1][s / 2] + (r > .88 ? 2 : 0)) + 12), next, beat * 5, fight ? .1 : .13);
    if (fight) { if (s % 8 === 0 || s % 8 === 3 || s % 8 === 6) { tone(90, next, .3, 'sine', .6, 34, musicBus); hiss(next, .16, .22, 160, musicBus); } if (s % 4 === 2) hiss(next, .08, .12, 2600, musicBus); if (s % 2 === 0) pluck(hz(n(deg) - 12), next, beat * 1.6, .16); }
    next += beat; step++;
  }
}
