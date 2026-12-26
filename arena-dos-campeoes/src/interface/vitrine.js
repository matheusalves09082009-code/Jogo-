// Sala de exibição 3D usada pelo Salão dos Campeões, pelo mercador e para gerar o retrato do HUD.
import * as T from 'three';
import { LUZ } from '../grafico/tinta.js';
import { Lote, loft, bloco } from '../grafico/geometria.js';
import { an, COR } from '../lobby/construtor.js';
import { aproximar, semente, TAU } from '../nucleo/util.js';
import { GOLPES } from '../personagens/golpes.js';

export class Vitrine {
  constructor(render, mats, heroi, tex) {
    this.r = render; this.heroi = heroi; const s = (this.cena = new T.Scene()); s.background = new T.Color(0x0f0b20);
    const l = new Lote(semente(5));
    l.add('laje', loft([an(-0.4, 1.5), an(-0.12, 1.5), an(-0.06, 1.42), an(0, 1.42)], { lados: 16 }), { cor: 0xd8c8e8 }); l.add('metal', loft([an(-0.2, 1.53), an(-0.13, 1.53)], { lados: 16 }), { cor: COR.ouro }); l.add('laje', loft([an(-0.8, 9), an(-0.38, 9)], { lados: 24 }), { cor: 0x9a8fc0 });
    for (let i = 0; i < 9; i++) { const a = Math.PI + (i - 4) * 0.36, x = Math.sin(a) * 5.6, z = Math.cos(a) * 5.6; l.add('muro', loft([an(-0.4, 0.62), an(0.1, 0.62), an(0.2, 0.45), an(5, 0.4)], { lados: 12 }), { p: [x, 0, z], cor: 0xb8a8dc, uv: { cil: 0.45 } }); if (i % 2 === 0 && i !== 4) l.add('estandarte', new T.PlaneGeometry(1.1, 3), { p: [x * 0.88, 2.6, z * 0.88], r: [0, a + Math.PI, 0], manterUV: true, cor: 0xa8242e, vento: () => 0.12 }); }
    s.add(l.construir(mats, { setorizar: false }));
    s.add(heroi.grupo, heroi.malhaCapa);
    const brilho = new T.Sprite(new T.SpriteMaterial({ map: tex.mancha, color: 0x5a3ab8, blending: T.AdditiveBlending, depthWrite: false, opacity: 0.75, fog: false })); brilho.scale.set(9, 7, 1); brilho.position.set(0, 1.7, -4); s.add(brilho);
    this.cam = new T.PerspectiveCamera(30, 1, 0.1, 40); this.giro = 0.35; this.alvo = 0.35; this.vel = 0;
  }
  /** Empresta a luz do mundo, com sol e contraluz de estúdio, só durante este desenho. */
  iluminar(fn) {
    const E = (this.luz ??= { uSol: new T.Vector3(-2.4, 4.5, 3.6).normalize(), uSolCor: new T.Color(2.5, 2.0, 1.5), uCeu: new T.Color(0.62, 0.56, 1.05), uChao: new T.Color(0.36, 0.24, 0.46), uNev: new T.Vector2(7, 17), uNevCor: new T.Color(0x0f0b20), uContra: new T.Color(1.0, 0.8, 2.2), uSomb: new T.Vector2(), uChama: 0 }), antes = {};
    for (const k in E) { antes[k] = LUZ[k].value; LUZ[k].value = E[k]; } fn(); for (const k in E) LUZ[k].value = antes[k];
  }
  /** Mostra uma cadeia de golpes no pedestal. */
  encadear(ids) { this.vel = 0; this.sequencia = ids.map((id, i) => ({ id, em: i ? GOLPES[ids[i - 1]].encadeia : 0 })); this.heroi.animador.soltarGolpe(0.1); }
  girar(d) { this.alvo += d; }
  desenhar(dt, l, a, retrato) {
    this.giro = aproximar(this.giro, this.alvo, 9, dt); this.heroi.grupo.rotation.y = this.giro; if (this.sequencia?.length && (!this.heroi.animador.golpe || this.heroi.animador.tg >= this.sequencia[0].em)) { this.heroi.golpear(this.sequencia[0].id); this.sequencia.shift(); } this.heroi.atualizar(dt, this.vel, { chao: 0, vento: this.vel ? 2.4 : 0.6 });
    const [x, y, w, h] = retrato ? [0, a * 0.5, l, a * 0.5] : [0, 0, l - Math.min(440, l * 0.46), a], c = this.cam, r = this.r; c.aspect = w / h; c.fov = 30; const d = Math.max(4.9, 2.9 / c.aspect + 1.2); c.position.set(0, 1.42, d); c.lookAt(0, 1.0, 0); c.updateProjectionMatrix();
    r.setViewport(0, 0, l, a); r.setScissorTest(false); r.setClearColor(0x0f0b20); r.clear(); r.setViewport(x, y, w, h); r.setScissor(x, y, w, h); r.setScissorTest(true); this.iluminar(() => r.render(this.cena, c)); r.setScissorTest(false); r.setViewport(0, 0, l, a);
  }
  /** Fotografa o rosto do campeão para o HUD. */
  retrato(tela) {
    const r = this.r, px = r.getPixelRatio(), n = 176, c = new T.PerspectiveCamera(22, 1, 0.1, 40), h = this.heroi, g = h.grupo.rotation.y; h.grupo.rotation.y = 0.42; h.capa.reiniciar(); h.atualizar(0.016, 0, { chao: 0 }); c.position.set(0, 1.78, 1.75); c.lookAt(0.02, 1.72, 0);
    r.setViewport(0, 0, n / px, n / px); r.setScissor(0, 0, n / px, n / px); r.setScissorTest(true); this.iluminar(() => r.render(this.cena, c)); tela.getContext('2d').drawImage(r.domElement, 0, r.domElement.height - n, n, n, 0, 0, n, n); r.setScissorTest(false); r.setViewport(0, 0, innerWidth, innerHeight); h.grupo.rotation.y = g; h.capa.reiniciar();
  }
}
