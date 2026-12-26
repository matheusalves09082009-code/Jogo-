// Três câmeras com transição contínua: isométrica, terceira pessoa e livre 360°.
import * as T from 'three';
import { aproximar, difAngulo, limitar, RAD, TAU } from './util.js';

export const MODOS = {
  terceira: { nome: 'Terceira pessoa', dist: 5.4, pitch: 13 * RAD, fov: 58, alvo: 1.62, lado: 0.55, min: -12 * RAD, max: 55 * RAD, dmin: 3.4, dmax: 9 },
  isometrica: { nome: 'Isométrica', dist: 21, pitch: 47 * RAD, fov: 33, alvo: 1.0, lado: 0, min: 47 * RAD, max: 47 * RAD, dmin: 14, dmax: 28, yaw: 38 * RAD },
  livre: { nome: 'Livre 360°', dist: 7.5, pitch: 20 * RAD, fov: 56, alvo: 1.35, lado: 0, min: -14 * RAD, max: 80 * RAD, dmin: 2.6, dmax: 16 },
};
export const ORDEM = ['terceira', 'isometrica', 'livre'];

export class CameraJogo {
  constructor(aspecto, mundo) {
    this.cam = new T.PerspectiveCamera(58, aspecto, 0.1, 1200); this.mundo = mundo; this.modo = 'terceira';
    this.yaw = 0; this.pitch = 0.24; this.yawAlvo = 0; this.pitchAlvo = 0.24; this.zoom = { terceira: 1, isometrica: 1, livre: 1 };
    this.p = { dist: 5.4, fov: 58, alvo: 1.62, lado: 0.55 }; this.trans = 1; this.semToque = 9; this.recuo = 1; this.sobe = 0; this.foco = new T.Vector3(); this.altura = 0; this.t = 0; this.luta = 0; this.lutaAlvo = 0; this.rumoLuta = null;
  }
  trocar(modo) {
    if (!MODOS[modo] || modo === this.modo) return; this.modo = modo; this.trans = 0; const m = MODOS[modo];
    if (m.yaw !== undefined) this.yawAlvo = m.yaw + Math.round((this.yaw - m.yaw) / (Math.PI / 2)) * (Math.PI / 2); // o quadrante mais próximo
    this.pitchAlvo = m.pitch;
  }
  proxima() { this.trocar(ORDEM[(ORDEM.indexOf(this.modo) + 1) % ORDEM.length]); return this.modo; }
  girar(dx, dy) { const m = MODOS[this.modo]; this.semToque = 0; this.yawAlvo -= dx; this.pitchAlvo = limitar(this.pitchAlvo + dy, m.min, m.max); }
  aproximarZoom(f) { const m = MODOS[this.modo]; this.zoom[this.modo] = limitar(this.zoom[this.modo] * f, m.dmin / m.dist, m.dmax / m.dist); }

  /** Tremor de impacto, de 0 a 1. */
  tremer(f) { if (this.semTremor) return; this.abalo = Math.min(1.1, Math.max(this.abalo || 0, Math.sqrt(f))); }
  /** Volta para trás do personagem imediatamente (início de jogo, teleporte). */
  alinhar(rumo, p) { this.yaw = this.yawAlvo = rumo + Math.PI; this.foco.copy(p); this.altura = p.y; }

  atualizar(dt, p, rumo, vel, retrato, conversa) {
    const m = MODOS[this.modo], P = this.p; this.semToque += dt; this.trans = Math.min(1, this.trans + dt / 1.1);
    const rig = 3.2 + this.trans * 6; // começa devagar após a troca e depois firma
    // em luta contra grupos a terceira pessoa sobe e recua, para o campo todo caber na tela
    this.luta = aproximar(this.luta, this.modo === 'isometrica' ? 0 : this.lutaAlvo, 2.4, dt); const L = this.luta;
    P.lado = aproximar(P.lado, m.lado * (1 - L), rig, dt); P.alvo = aproximar(P.alvo, m.alvo - (conversa && !retrato ? 0.75 : 0), conversa ? 4 : rig, dt); // na conversa, sobe os personagens acima do texto
    P.fov = aproximar(P.fov, m.fov * (retrato ? 1.16 : 1), rig, dt); P.dist = aproximar(P.dist, m.dist * this.zoom[this.modo] * (retrato ? 1.12 : 1) * (1 + L * (this.modo === 'terceira' ? 0.3 : 0.1)), rig, dt);
    // terceira pessoa: acompanha a direção do movimento quando o jogador não está girando a câmera
    if (this.lutaAlvo && this.rumoLuta !== null && this.modo !== 'isometrica' && this.semToque > 1) { const d = difAngulo(this.yawAlvo, this.rumoLuta + Math.PI), s = Math.max(0, Math.abs(d) - 0.55); this.yawAlvo += Math.sign(d) * Math.min(s, dt * Math.min(1.5, s * 1.6)); } // mantém os inimigos à vista sem brigar com o dedo
    else if (this.modo === 'terceira' && vel > 0.8 && this.semToque > 0.9) { const d = difAngulo(this.yawAlvo, rumo + Math.PI), k = Math.abs(Math.sin(d)) * (Math.cos(d) > -0.5 ? 1 : 0.35); this.yawAlvo += Math.sign(d) * Math.min(Math.abs(d), dt * 1.9 * k * Math.min(1, vel / 4)); this.pitchAlvo = aproximar(this.pitchAlvo, m.pitch, 0.7, dt); }
    this.yaw += difAngulo(this.yaw, this.yawAlvo) * (1 - Math.exp(-(this.semToque < 0.2 ? 26 : 5 + this.trans * 9) * dt)); this.pitch = aproximar(this.pitch, this.pitchAlvo, this.semToque < 0.2 ? 26 : rig, dt);
    // foco suave na altura (escadas) e firme no plano
    this.altura = aproximar(this.altura, p.y, 9, dt); this.foco.x = aproximar(this.foco.x, p.x, 18, dt); this.foco.z = aproximar(this.foco.z, p.z, 18, dt); this.foco.y = this.altura;
    const pit = Math.min(1.35, this.pitch + this.sobe + L * (this.modo === 'terceira' ? 0.27 : 0.08)), cp = Math.cos(pit), sx = Math.sin(this.yaw), cz = Math.cos(this.yaw), alvo = new T.Vector3(this.foco.x, this.foco.y + P.alvo, this.foco.z), des = new T.Vector3(alvo.x + sx * cp * P.dist + cz * P.lado, alvo.y + Math.sin(pit) * P.dist, alvo.z + cz * cp * P.dist - sx * P.lado);
    // colisão: aproxima rápido, afasta devagar
    const livre = this.mundo.livre(alvo, des); this.sobe = aproximar(this.sobe, livre < 0.5 && this.modo !== 'isometrica' ? 0.75 : livre < 0.75 ? this.sobe : 0, 3, dt); // encurralada numa parede: olha de cima
    const k = Math.max(0.12, livre); this.recuo = k < this.recuo ? aproximar(this.recuo, k, 24, dt) : aproximar(this.recuo, k, 3.5, dt); if (this.recuo > livre + 0.02 && livre < 1) this.recuo = Math.max(0.12, livre);
    const c = this.cam.position.lerpVectors(alvo, des, this.recuo); c.y = Math.max(c.y, this.mundo.altura(c.x, c.z) + 0.35);
    this.cam.lookAt(alvo.x + cz * P.lado * this.recuo * 0.9, alvo.y, alvo.z - sx * P.lado * this.recuo * 0.9);
    this.perto = c.distanceTo(alvo);
    if (this.abalo > 0.001) { this.abalo *= Math.exp(-7.5 * dt); const f = this.abalo * this.abalo * 0.3, q = this.t2 = (this.t2 || 0) + dt * 34; c.x += Math.sin(q * 1.3) * f; c.y += Math.sin(q * 1.7 + 1) * f; this.cam.rotateZ(Math.sin(q) * f * 0.09); }
    if (Math.abs(this.cam.fov - P.fov) > 0.01) { this.cam.fov = P.fov; this.cam.updateProjectionMatrix(); }
  }
  /** Passeio de abertura, usado na tela de título. */
  cinema(dt, retrato) { this.t += dt; const a = Math.sin(this.t * 0.07) * 0.5, r = 25; this.cam.fov = retrato ? 74 : 52; this.cam.updateProjectionMatrix(); this.cam.position.set(Math.sin(a) * r, 5.2 + Math.sin(this.t * 0.11) * 1.2, Math.cos(a) * r); this.cam.lookAt(Math.sin(a) * -2, 9.5, -14); }
}
