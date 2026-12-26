// Animações por poses-chave. Cada pose é { osso: [x, y, z] em graus }.
// Os ciclos de passo são assentados no chão pela própria geometria das pernas.
import * as T from 'three';
import { RAD, limitar, aproximar, suavizar } from '../nucleo/util.js';
import { OSSOS } from './esqueleto.js';
import { Solucionador } from './cinematica.js';
import { POSE_DEFESA } from './golpes.js';

const NOMES = OSSOS.map((o) => o[0]);
const COXA = 0.425, CANELA = 0.415, TORNOZELO = 0.1;

// Interpolação cúbica periódica entre valores igualmente espaçados.
function curva(ch, f) {
  const n = ch.length, x = (((f % 1) + 1) % 1) * n, i = Math.floor(x), t = x - i;
  const a = ch[(i - 1 + n) % n], b = ch[i], c = ch[(i + 1) % n], d = ch[(i + 2) % n];
  return b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)));
}

// Fase 0 = calcanhar toca o chão. `pe` é a inclinação global do pé (negativo = ponta para cima).
const PASSOS = {
  andar: { coxa: [-27, -21, -8, 7, 19, 8, -17, -29], joelho: [6, 16, 11, 6, 22, 56, 52, 18], pe: [-20, 0, 0, 4, 32, 48, 14, -14] },
  correr: { coxa: [-42, -34, -12, 12, 26, 12, -28, -52], joelho: [22, 38, 30, 14, 26, 88, 104, 58], pe: [-8, 2, 0, 12, 48, 80, 58, 8] },
};

function pontoMaisBaixo(coxa, joelho, pe) {
  const a = coxa * RAD, b = (coxa + joelho) * RAD, p = pe * RAD;
  const y = -COXA * Math.cos(a) - CANELA * Math.cos(b), z = -COXA * Math.sin(a) - CANELA * Math.sin(b);
  const ponta = y - TORNOZELO * Math.cos(p) - 0.15 * Math.sin(p), calc = y - TORNOZELO * Math.cos(p) + 0.07 * Math.sin(p);
  return [Math.min(ponta, calc), z];
}

/** Distância percorrida em um ciclo, medida pelo próprio pé de apoio: evita que o pé deslize. */
function comprimento(ciclo, apoio) {
  const P = PASSOS[ciclo], z = (f) => pontoMaisBaixo(curva(P.coxa, f), curva(P.joelho, f), curva(P.pe, f))[1];
  return ((z(0.04) - z(apoio - 0.04)) / (apoio - 0.08));
}
export const CICLO = { andar: comprimento('andar', 0.5), correr: comprimento('correr', 0.42) };

function passo(ciclo, f, inc = 0, amp = 1) {
  const P = PASSOS[ciclo], r = {}; let baixo = 9;
  for (const [s, d] of [['E', 0], ['D', 0.5]]) {
    const c = curva(P.coxa, f + d) * amp, j = curva(P.joelho, f + d) * amp + 3 * (1 - amp), p = curva(P.pe, f + d) * amp;
    r['coxa' + s] = [c - inc, 0, 0]; r['canela' + s] = [j, 0, 0]; r['pe' + s] = [p - c - j, 0, 0];
    baixo = Math.min(baixo, pontoMaisBaixo(c, j, p)[0]);
  }
  r.altura = -(baixo + 0.94); // desce ou sobe o quadril até a sola tocar o chão
  return r;
}

const onda = Math.sin, V = Math.PI * 2;

/** Estilos de porte: mudam a posição dos braços conforme o que o personagem carrega. */
export const CICLOS = {
  parado(t, e) {
    const r = onda(t * 1.7), s = onda(t * 0.55), p = {
      quadril: [0, -14 + s * 1.5, s * 1.2], coluna: [2 + r * 0.6, 5, -s * 0.8], peito: [1 + r * 1.6, 7, -s * 0.6], pescoco: [2 - r * 0.6, 1, 0], cabeca: [-3 - r * 0.6, 1 + onda(t * 0.31) * 5, 0],
      coxaE: [-13, 12, 6 - s], canelaE: [17, 0, 0], peE: [-4, 4, -6], coxaD: [5, -14, -8 - s], canelaD: [9, 0, 0], peD: [-14, -10, 8],
      claviculaE: [0, 0, r * 1.2], claviculaD: [0, 0, -r * 1.2],
      altura: -0.022 + r * 0.004,
    };
    return Object.assign(p, e.parado(t, r));
  },
  andar(f, e) {
    const p = passo('andar', f, 2), a = onda(f * V + 0.5), b = Math.cos(f * V * 2);
    Object.assign(p, { quadril: [2, a * 7, onda(f * V) * 2.4], coluna: [3, -a * 5, -onda(f * V) * 1.5], peito: [2, -a * 8, -onda(f * V) * 1.2], pescoco: [0, a * 3, 0], cabeca: [-4 + b, a * 3, 0] });
    return Object.assign(p, e.andar(a, b));
  },
  correr(f, e) {
    const p = passo('correr', f, 9), a = onda(f * V + 0.5), b = Math.cos(f * V * 2 + 0.6);
    p.altura += 0.045 * Math.max(0, onda(f * V * 2 - 2.6)); // fase aérea
    Object.assign(p, { quadril: [9, a * 10, onda(f * V) * 3], coluna: [7, -a * 8, -onda(f * V) * 2], peito: [6 + b * 1.5, -a * 13, -onda(f * V) * 2], pescoco: [-6, a * 5, 0], cabeca: [-13 - b, a * 6, 0] });
    return Object.assign(p, e.correr(a, b));
  },
};

export const ESTILOS = {
  // espada na direita, escudo na esquerda
  guerreiro: {
    parado: (t, r) => ({ bracoE: [-14 + r, 12, 17], antebracoE: [-52 - r, 0, 0], maoE: [0, 0, 0], bracoD: [8 + r, -8, -20 - r], antebracoD: [-24, 0, 0], maoD: [58, 0, 14] }),
    andar: (a) => ({ bracoE: [-8 - a * 13, 8, 14], antebracoE: [-46 - a * 6, 0, 0], maoE: [0, 0, 0], bracoD: [6 + a * 17, -6, -17], antebracoD: [-24 + a * 6, 0, 0], maoD: [74, 0, 10] }),
    correr: (a) => ({ bracoE: [-6 - a * 26, 14, 18], antebracoE: [-78 - a * 8, 0, 0], maoE: [0, 0, 0], bracoD: [16 + a * 26, -10, -25], antebracoD: [-46 + a * 12, 0, 0], maoD: [128, 0, 14] }),
  },
  livre: {
    parado: (t, r) => ({ bracoE: [2, 0, 11 + r], antebracoE: [-16, 0, 0], bracoD: [2, 0, -11 - r], antebracoD: [-16, 0, 0] }),
    andar: (a) => ({ bracoE: [-a * 24, 0, 9], antebracoE: [-20, 0, 0], bracoD: [a * 24, 0, -9], antebracoD: [-20, 0, 0] }),
    correr: (a) => ({ bracoE: [-a * 45, 0, 14], antebracoE: [-80, 0, 0], bracoD: [a * 45, 0, -14], antebracoD: [-80, 0, 0] }),
  },
  // lança apoiada no chão, mão direita à frente
  sentinela: { parado: (t, r) => ({ bracoE: [4, 0, 12 + r * 0.5], antebracoE: [-12, 0, 0], bracoD: [-24, 0, -20], antebracoD: [-62, 0, 0], maoD: [-4, 0, 0], quadril: [0, 0, 0], coluna: [0, 0, 0], peito: [r, 0, 0], cabeca: [0, onda(t * 0.4) * 16, 0], coxaE: [-1, 8, 7], canelaE: [2, 0, 0], peE: [-1, 0, -7], coxaD: [-1, -8, -7], canelaD: [2, 0, 0], peD: [-1, 0, 7], altura: 0 }) },
  // martelando a bigorna: sobe devagar, desce rápido
  ferreiro: {
    parado: (t) => {
      const f = (t * 0.75) % 1, s = f < 0.62 ? suavizar(0, 0.55, f) : 1 - suavizar(0.62, 0.72, f);
      return { quadril: [6, -10, 0], coluna: [10 - s * 8, -4 - s * 12, 0], peito: [12 - s * 14, -6 - s * 12, 0], pescoco: [8, 4 + s * 8, 0], cabeca: [16 - s * 4, 6 + s * 10, 0], bracoD: [-42 - s * 88, 0, -16 - s * 12], antebracoD: [-34 - s * 62, 0, 0], maoD: [10 - s * 14, 0, 0], bracoE: [-46, 6, 14], antebracoE: [-42, 0, 0], coxaE: [-20, 8, 8], canelaE: [26, 0, 0], peE: [-10, 0, -6], coxaD: [10, -10, -8], canelaD: [12, 0, 0], peD: [-26, 0, 8], altura: -0.045 };
    },
  },
  mercador: { parado: (t, r) => { const g = Math.max(0, onda(t * 0.8)) ** 2; return { bracoE: [-34 - g * 22, 18, 20 + g * 10], antebracoE: [-76 + g * 22, 0, 0], maoE: [0, 0, 24 * g], bracoD: [-30, -30, -10], antebracoD: [-92, -10, 0], cabeca: [2 + onda(t * 1.1) * 3, onda(t * 0.5) * 12, g * 6], quadril: [0, 0, onda(t * 0.55) * 2] }; } },
  // apoiada no cajado
  cronista: { parado: (t, r) => ({ quadril: [6, 0, 0], coluna: [12 + r, 0, 0], peito: [14 + r, 0, 0], pescoco: [-4, 0, 0], cabeca: [-10, onda(t * 0.45) * 14, 0], bracoD: [-46, 0, -18], antebracoD: [-52, 0, 0], maoD: [-26, 0, 0], bracoE: [-18, 30, 8], antebracoE: [-86, 0, 0], coxaE: [-14, 6, 4], canelaE: [18, 0, 0], peE: [-10, 0, 0], coxaD: [-10, -8, -4], canelaD: [18, 0, 0], peD: [-14, 0, 0], altura: -0.02 }) },
};

// Gestos: tocam uma vez por cima do ciclo. [tempo em s, pose]. `corpo` = usa as pernas também.
export const GESTOS = {
  saudacao: { dur: 2.3, chaves: [
    [0, {}], [0.45, { peito: [2, -14, 0], coluna: [0, -8, 0], bracoD: [-60, 12, -8], antebracoD: [-112, 0, 0], maoD: [84, 0, 0], cabeca: [4, 12, 0] }],
    [1.35, { peito: [0, -14, 0], coluna: [0, -8, 0], bracoD: [-64, 12, -8], antebracoD: [-114, 0, 0], maoD: [88, 0, 0], cabeca: [12, 12, 0] }],
    [1.8, { peito: [4, 14, 0], bracoD: [-10, 0, -48], antebracoD: [-22, 0, 0], maoD: [40, 0, 10] }], [2.3, {}]] },
  vitoria: { dur: 3, corpo: true, chaves: [
    [0, {}], [0.3, { quadril: [8, 0, 0], coluna: [14, 0, 0], peito: [14, -10, 0], bracoD: [20, 0, -30], antebracoD: [-70, 0, 0], maoD: [60, 0, 0], coxaE: [-34, 8, 6], canelaE: [52, 0, 0], peE: [-18, 0, 0], coxaD: [-26, -8, -6], canelaD: [52, 0, 0], peD: [-26, 0, 0], altura: -0.1 }],
    [0.62, { quadril: [-4, 0, 0], coluna: [-8, 0, 0], peito: [-12, 6, 0], bracoD: [-168, 0, -16], antebracoD: [-8, 0, 0], maoD: [82, 0, 0], bracoE: [-20, 10, 46], antebracoE: [-70, 0, 0], cabeca: [-16, -8, 0], coxaE: [-6, 10, 10], canelaE: [4, 0, 0], peE: [0, 0, -8], coxaD: [4, -12, -12], canelaD: [4, 0, 0], peD: [-8, 0, 10], altura: 0 }],
    [2.4, { quadril: [-4, 0, 0], coluna: [-8, 0, 0], peito: [-14, 6, 0], bracoD: [-172, 0, -14], antebracoD: [-6, 0, 0], maoD: [82, 0, 0], bracoE: [-20, 10, 50], antebracoE: [-76, 0, 0], cabeca: [-18, -8, 0], coxaE: [-6, 10, 10], canelaE: [4, 0, 0], peE: [0, 0, -8], coxaD: [4, -12, -12], canelaD: [4, 0, 0], peD: [-8, 0, 10], altura: 0 }], [3, {}]] },
  // confere o fio da lâmina; toca sozinho depois de um tempo parado
  inspecionar: { dur: 4.2, chaves: [
    [0, {}], [0.8, { peito: [2, 14, 0], bracoD: [-48, 34, -6], antebracoD: [-92, 0, 0], maoD: [62, 40, 0], cabeca: [16, -12, 0] }],
    [2, { peito: [2, 14, 0], bracoD: [-50, 34, -6], antebracoD: [-94, 0, 0], maoD: [70, 62, 20], cabeca: [14, -20, -4] }],
    [3.2, { peito: [2, 10, 0], bracoD: [-48, 30, -6], antebracoD: [-90, 0, 0], maoD: [64, 36, 0], cabeca: [10, -8, 0] }], [4.2, {}]] },
  alongar: { dur: 3, chaves: [
    [0, {}], [0.7, { peito: [-8, 0, 4], claviculaE: [0, 0, 10], claviculaD: [0, 0, -10], bracoE: [16, 0, 34], antebracoE: [-70, 0, 0], bracoD: [18, 0, -34], cabeca: [-6, 28, 8] }],
    [1.6, { peito: [-8, 0, -4], claviculaE: [0, 0, 12], claviculaD: [0, 0, -12], bracoE: [18, 0, 36], antebracoE: [-74, 0, 0], bracoD: [18, 0, -36], cabeca: [-6, -28, -8] }], [3, {}]] },
};

// Defesa: braços e tronco por cima das pernas, para poder andar com o escudo erguido.
const SUPERIOR = /coluna|peito|pescoco|cabeca|clavicula|braco|mao/; let defesaQ = null;
const defesa = () => { if (!defesaQ) { const k = new Solucionador(); k.avaliar(POSE_DEFESA, 0); defesaQ = Object.fromEntries(NOMES.filter((n) => SUPERIOR.test(n)).map((n) => [n, k.q[n].clone()])); } return defesaQ; };
const _e = new T.Euler(), _q = new T.Quaternion(), _q2 = new T.Quaternion();
const PERNAS = /coxa|canela|^pe[ED]/;

/** Mistura ciclos por velocidade e aplica nos ossos. */
export class Animador {
  constructor(h, estilo, op = {}) {
    this.h = h; this.estilo = ESTILOS[estilo]; this.t = op.t || 0; this.fase = 0; this.vel = 0;
    this.gesto = null; this.pg = 0; this.ocio = 0; this.ocioso = op.ocioso || []; this.olhar = [0, 0]; this.incl = 0; this.escala = (op.escala || 1) * (h.prop?.perna || 1);
    this.base = this.h.ossos.quadril.position.y; this.aoPisar = null; this.atual = {};
    for (const n of NOMES) this.atual[n] = new T.Quaternion();
    this.pesos = { andar: 0, correr: 0 };
    this.ik = new Solucionador(h.prop); this.kp = h.prop?.perna || 1; this.golpe = null; this.tg = 0; this.troca = null; this.defesa = 0; this.torcao = 0;
  }
  /** Inicia um golpe resolvido por cinemática, emendando com a pose que está na tela. */
  golpear(g, entrada = 0.07) { this.fotografar(entrada); this.golpe = g; this.tg = 0; this.gesto = null; this.ocio = 0; }
  soltarGolpe(saida = 0.2) { if (!this.golpe) return; this.fotografar(saida); this.golpe = null; }
  fotografar(dur) {
    const o = this.h.ossos, f = this.foto || (this.foto = { q: Object.fromEntries(NOMES.map((n) => [n, new T.Quaternion()])), p: new T.Vector3() });
    for (const n of NOMES) f.q[n].copy(o[n].quaternion); f.p.copy(o.quadril.position); f.s = this.h.corpo.position.y; f.g = Math.atan2(Math.sin(this.h.corpo.rotation.y), Math.cos(this.h.corpo.rotation.y)); this.troca = { t: 0, dur };
  }
  /** Última camada: golpe por cima do ciclo e emenda suave entre um e outro. */
  combinar(dt) {
    const o = this.h.ossos, c = this.h.corpo, e = this.h.corpo.scale.x, q = o.quadril.position; let s = 0, g = 0; q.x = q.z = 0;
    if (this.golpe) { this.tg += dt; if (this.tg >= this.golpe.dur && !this.golpe.segura) this.soltarGolpe(); else { const k = this.ik; k.avaliar(this.golpe.k, this.tg); for (const n of NOMES) o[n].quaternion.copy(k.q[n]); q.copy(k.quadril); s = k.salto * e; g = k.gira; } }
    if (this.troca) { const t = this.troca; t.t += dt; const k = suavizar(0, t.dur, t.t), f = this.foto; if (k >= 1) this.troca = null; else { for (const n of NOMES) o[n].quaternion.slerpQuaternions(f.q[n], _q.copy(o[n].quaternion), k); q.lerpVectors(f.p, q.clone(), k); s = f.s + (s - f.s) * k; g = f.g + (g - f.g) * k; } }
    c.position.y = s; c.rotation.y = g;
  }
  tocar(nome) { this.gesto = GESTOS[nome]; this.pg = 0; this.nomeGesto = nome; this.ocio = 0; }
  get ocupado() { return !!this.gesto || !!this.golpe; }

  /** vel em m/s; op.olhar = [yaw, pitch] para onde a cabeça aponta; op.incl = inclinação na curva. */
  atualizar(dt, vel = 0, op = {}) {
    this.t += dt; this.vel = vel;
    const corr = suavizar(2.6, 4.4, vel), mov = suavizar(0.05, 0.9, vel);
    this.pesos.correr = corr * mov; this.pesos.andar = (1 - corr) * mov;
    const antes = this.fase;
    const ciclo = CICLO.andar * (1 - corr) + CICLO.correr * corr;
    this.fase = (this.fase + (vel * dt * (op.sentido ?? 1)) / (ciclo * this.escala) + 1) % 1;
    if (this.aoPisar && mov > 0.5) for (const p of [0.04, 0.54]) if ((antes < p && this.fase >= p) || (antes > 0.9 && this.fase < 0.1 && p < 0.1 && this.fase >= p)) this.aoPisar(corr);

    this.defesa = aproximar(this.defesa, op.defesa ? 1 : 0, op.defesa ? 26 : 12, dt); this.torcao = aproximar(this.torcao, op.torcao || 0, 9, dt);
    if (this.golpe || op.defesa || op.alerta) this.ocio = 0;
    if (vel < 0.05 && !this.gesto && this.ocioso.length) { this.ocio += dt; if (this.ocio > 9) this.tocar(this.ocioso[Math.floor(Math.random() * this.ocioso.length)]); } else if (vel > 0.05) this.ocio = 0;

    const camadas = [[CICLOS.parado(this.t, this.estilo), 1]];
    if (this.pesos.andar > 0.001) camadas.push([CICLOS.andar(this.fase, this.estilo), this.pesos.andar / (this.pesos.andar + (1 - mov))]);
    if (this.pesos.correr > 0.001) camadas.push([CICLOS.correr(this.fase, this.estilo), this.pesos.correr]);

    // gesto: interpola entre chaves e entra/sai suavemente
    let gp = null, gw = 0;
    if (this.gesto) {
      this.pg += dt;
      const c = this.gesto.chaves, d = this.gesto.dur;
      if (this.pg >= d || (vel > 0.4 && this.pg > 0.15 && this.gesto.corpo)) this.gesto = null;
      else {
        let i = 0; while (i < c.length - 2 && this.pg > c[i + 1][0]) i++;
        const k = suavizar(c[i][0], c[i + 1][0], this.pg);
        gp = [c[i][1], c[i + 1][1], k]; gw = 1;
      }
    }

    let alt = 0;
    for (const [p, w] of camadas) alt += ((p.altura || 0) - alt) * w;
    const corpoGesto = this.gesto?.corpo;
    if (gp && corpoGesto) { const a = gp[0].altura ?? alt, b = gp[1].altura ?? alt; alt = a + (b - a) * gp[2]; }
    const rig = 1 - Math.exp(-22 * dt);
    for (const n of NOMES) {
      _q.identity();
      camadas.forEach(([p, w], i) => { const r = p[n]; _e.set(...(r ? r.map((x) => x * RAD) : [0, 0, 0])); _q2.setFromEuler(_e); i ? _q.slerp(_q2, w) : _q.copy(_q2); });
      if (gp && !(PERNAS.test(n) && !corpoGesto) && !(n === 'quadril' && !corpoGesto)) {
        const base = _q.clone(), alvo = (p) => { const r = p[n]; return r ? new T.Quaternion().setFromEuler(new T.Euler(...r.map((x) => x * RAD))) : base.clone(); };
        _q.copy(alvo(gp[0]).slerp(alvo(gp[1]), gp[2]));
      }
      if (this.defesa > 0.01 && SUPERIOR.test(n)) _q.slerp(defesa()[n], this.defesa);
      this.atual[n].slerp(_q, rig);
      this.h.ossos[n].quaternion.copy(this.atual[n]);
    }
    // olhar e inclinação de curva, por cima de tudo
    const [oy, ox] = op.olhar || [0, 0], livre = this.gesto ? 0.2 : 1;
    this.olhar[0] = aproximar(this.olhar[0], limitar(oy, -1.1, 1.1) * livre, 6, dt); this.olhar[1] = aproximar(this.olhar[1], limitar(ox, -0.5, 0.5) * livre, 6, dt);
    const gira = (osso, x, y, z) => { _q.setFromEuler(_e.set(x, y, z)); this.h.ossos[osso].quaternion.multiply(_q); };
    gira('cabeca', this.olhar[1] * 0.6, this.olhar[0] * 0.55, 0); gira('pescoco', this.olhar[1] * 0.3, this.olhar[0] * 0.25, 0); gira('peito', 0, this.olhar[0] * 0.12, 0);
    this.incl = aproximar(this.incl, op.incl || 0, 8, dt); gira('quadril', 0, this.torcao, this.incl); gira('coluna', 0, -this.torcao, 0); gira('coluna', 0, 0, this.incl * 0.5);
    this.alt = this.alt === undefined ? alt : aproximar(this.alt, alt, 26, dt);
    this.h.ossos.quadril.position.y = this.base + this.alt * this.kp - this.defesa * 0.02;
    this.combinar(dt);
  }
}
