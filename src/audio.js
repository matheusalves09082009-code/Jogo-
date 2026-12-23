// Efeitos e música gerados na hora com WebAudio.
let ac, master, musicBus, on = true, next = 0, step = 0;
let mood = 'campo', fight = false;
const SCALES = { titulo: [0, 2, 4, 7, 9], campo: [0, 2, 4, 7, 9], floresta: [0, 2, 3, 7, 10], deserto: [0, 1, 4, 5, 8], neve: [0, 2, 7, 9, 11], chefe: [0, 1, 3, 6, 7] };
const ROOT = { titulo: 57, campo: 60, floresta: 57, deserto: 55, neve: 62, chefe: 50 };
const hz = n => 440 * 2 ** ((n - 69) / 12);

export function startAudio() {
  if (ac) { ac.resume(); return; }
  try {
    ac = new (window.AudioContext || window.webkitAudioContext)();
    master = ac.createGain(); master.gain.value = on ? .5 : 0; master.connect(ac.destination);
    musicBus = ac.createGain(); musicBus.gain.value = .4; musicBus.connect(master);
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
  item: t => { tone(hz(76), t, .09, 'square', .07); tone(hz(83), t + .08, .16, 'square', .07); }, clique: t => tone(520, t, .05, 'square', .05),
  fala: t => tone(260 + Math.random() * 120, t, .04, 'square', .035), aviso: t => tone(880, t, .12, 'square', .06, 660),
  nivel: t => [0, 4, 7, 12, 16].forEach((n, i) => tone(hz(67 + n), t + i * .09, .3, 'square', .08)),
  farol: t => [0, 7, 12, 16, 19, 24].forEach((n, i) => { tone(hz(55 + n), t + i * .16, 1.6, 'triangle', .13); tone(hz(43 + n), t + i * .16, 1.6, 'sine', .1); }),
  pancada: t => { tone(110, t, .4, 'sine', .5, 35); hiss(t, .3, .5, 200); }, queda: t => [12, 7, 3, 0].forEach((n, i) => tone(hz(50 + n), t + i * .18, .4, 'triangle', .16)),
};
export function sfx(name) { if (ac && on && ac.state === 'running') FX[name](ac.currentTime); }

// Chamada a cada quadro: agenda as próximas notas.
export function tickMusic() {
  if (!ac || !on || ac.state !== 'running') return;
  if (next < ac.currentTime - 1) next = ac.currentTime;
  while (next < ac.currentTime + .25) {
    const sc = SCALES[mood], root = ROOT[mood], beat = fight ? .2 : .32, bar = Math.floor(step / 16), s = step % 16;
    const deg = [0, 3, 1, 4][bar % 4], n = i => root + sc[((i % 5) + 5) % 5] + 12 * Math.floor(i / 5);
    if (s === 0) { tone(hz(n(deg) - 12), next, beat * 15, 'triangle', .22, 0, musicBus); tone(hz(n(deg + 2)), next, beat * 14, 'sine', .1, 0, musicBus); }
    const r = Math.abs(Math.sin(step * 12.9898 + bar * 3.1) * 43758.5) % 1;
    if (s % 2 === 0 && r > .28) tone(hz(n(deg + [0, 2, 4, 5, 4, 2, 3, 1][s / 2] + (r > .85 ? 2 : 0)) + 12), next, beat * 2.6, fight ? 'square' : 'triangle', fight ? .055 : .13, 0, musicBus);
    if (fight) { if (s % 4 === 0) tone(120, next, .16, 'sine', .5, 40, musicBus); if (s % 4 === 2) hiss(next, .06, .3, 4000, musicBus); if (s % 2 === 0) tone(hz(n(deg) - 12), next, beat, 'sawtooth', .07, 0, musicBus); }
    next += beat; step++;
  }
}
