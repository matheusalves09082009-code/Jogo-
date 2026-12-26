// Provas: leva o herói à praça, ergue a barreira, abre as fendas, conta quem falta e encerra a luta.
import * as T from 'three';
import { $, icone } from '../interface/hud.js';
import { Bando } from '../inimigos/bando.js';
import { CRIATURAS } from '../inimigos/inimigo.js';
import { PROVAS } from '../dados/provas.js';
import { aproximar } from '../nucleo/util.js';

const R = 17.8, espera = (ms) => new Promise((r) => setTimeout(r, ms));
export class Provas {
  constructor(jogo, matsPers, tex) {
    this.j = jogo; this.bando = new Bando(jogo, jogo.combate.fx, matsPers, tex); this.estado = 'fora'; this.t = 0; this.forca = 0; this.bando.aoCair = (i) => this.caiu(i);
    this.muro = new T.Mesh(new T.CylinderGeometry(R + 0.25, R + 0.25, 3.4, 72, 1, true).translate(0, 1.7, 0), new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: { t: { value: 0 }, f: { value: 0 }, h: { value: new T.Vector3() } },
      vertexShader: 'varying vec2 u; varying vec3 p; void main(){ u=uv; p=(modelMatrix*vec4(position,1.0)).xyz; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.0); }',
      fragmentShader: 'uniform float t,f; uniform vec3 h; varying vec2 u; varying vec3 p; float r(float x){ return fract(sin(x*91.7)*437.5); } void main(){ float c=floor(u.x*220.0), k=r(c), l=smoothstep(0.5,0.1,abs(fract(u.x*220.0)-0.5)); float a=smoothstep(0.35+0.6*k,0.0,u.y/max(f,0.01)+0.12*sin(t*1.7+k*20.0))*l*(0.25+0.75*k); a*=0.4+0.6*fract(k*7.0+t*0.25-u.y*0.8); a+=smoothstep(0.035,0.0,u.y)*0.9; float d=1.0-smoothstep(1.0,6.0,distance(p.xz,h.xz)); vec3 cor=mix(vec3(0.42,0.2,0.85),vec3(1.0,0.62,0.25),d); gl_FragColor=vec4(cor*a*(0.42+d*0.9)*f,1.0); }' }));
    this.muro.visible = false; this.muro.renderOrder = 4; jogo.lobby.cena.add(this.muro);
    $('#placar button').onclick = () => { jogo.audio.clique(); this.sair(); }; $('#resultado').addEventListener('click', (e) => { const a = e.target.closest('button')?.dataset.r; if (!a) return; jogo.audio.clique(); const id = this.p.id; $('#resultado').hidden = true; if (a === 'de-novo') this.comecar(id); else { this.sair(); if (a === 'outra') jogo.abrir('arenas'); } });
  }
  get ativa() { return this.estado !== 'fora'; }

  async comecar(id) {
    const j = this.j, p = PROVAS.find((x) => x.id === id); if (!p || this.estado === 'abrindo') return; if (j.paineis.aberto) j.fechar(); const vez = (this.vez = (this.vez || 0) + 1);
    this.p = p; this.estado = 'abrindo'; this.t = 0; this.bando.dissolver(); j.entrada.soltar(); j.entrada.ativo = false; $('#veu').classList.add('on'); j.audio.surgir(); $('#resultado').hidden = true;
    await espera(380); const conta = {}; for (const t of p.bando) { this.bando.preparar(t, (conta[t] = (conta[t] || 0) + 1)); await espera(0); } if (vez !== this.vez || this.estado !== 'abrindo') return;
    const C = j.combate; j.pos.set(0, j.lobby.mundo.altura(0, 12.5), 12.5); j.vel.set(0, 0); j.rumo = Math.PI; if (C.estado !== 'livre') { C.liberar(0.01); j.hud.combate.caido(false); } C.vida = C.at.vida; C.folego = C.at.folego; C.recarga = 0; C.quente = 6; C.invul = 1.2; C.fila = null; j.cam.alinhar(j.rumo, j.pos); j.heroi.grupo.position.copy(j.pos); j.heroi.grupo.rotation.y = j.rumo; j.heroi.grupo.updateMatrixWorld(true); j.heroi.capa.reiniciar(); j.aqui = 'prova'; j.alvo = null; j.hud.usar(null);
    this.muro.visible = true; j.entrada.ativo = true; this.estado = 'fendas'; this.t = 0; this.tempo = 0; this.total = p.bando.length; this.vencidos = 0; this.placar(); $('#placar').hidden = false; j.hud.guardarAvisos = true; document.body.classList.add('prova'); $('#veu').classList.remove('on'); j.hud.lugar(p.nome, this.total > 1 ? `${this.total} criaturas` : 'Duelo');
  }
  /** As criaturas nascem do outro lado da praça, espalhadas e ainda sem ver o herói. */
  abrir() {
    const j = this.j, n = this.p.bando.length; this.p.bando.forEach((t, k) => { const a = Math.atan2(0 - j.pos.x, 0 - j.pos.z) + (n > 1 ? (k / (n - 1) - 0.5) * 2.0 : 0), l = this.bando.lugar({ x: 0, z: 0 }, 9.5 + (k % 3) * 2.2, a, CRIATURAS[t].raio); this.bando.criar(t, l.x, l.z, Math.atan2(j.pos.x - l.x, j.pos.z - l.z) + (Math.random() - 0.5) * 2.6, k * 0.22); });
  }
  caiu(i) { const s = this.j.save.d.stats; s.criaturas[i.tipo] = (s.criaturas[i.tipo] || 0) + 1; this.vencidos++; this.placar(); this.j.combate.furia = Math.min(100, this.j.combate.furia + 6); this.j.progresso(); }
  placar() { const f = this.total - this.vencidos; $('#placar b').textContent = this.p.nome; $('#placar span').textContent = f > 1 ? `Faltam ${f}` : f ? 'Falta 1' : 'Vencida'; }

  /** Diz à câmera para onde fica o grosso do bando; quem está perto pesa mais. */
  enquadrar() { const c = this.j.cam, h = this.j.pos; c.lutaAlvo = this.ativa && this.estado !== 'fim' ? 1 : 0; c.rumoLuta = null; if (this.estado !== 'luta') return; let x = 0, z = 0; for (const i of this.bando.vivos) { if (!i.vivo) continue; const dx = i.pos.x - h.x, dz = i.pos.z - h.z, d = Math.hypot(dx, dz) || 1, p = 1 / (d * (d + 2)); x += dx * p; z += dz * p; } if (Math.hypot(x, z) > 0.02) c.rumoLuta = Math.atan2(x, z); }

  atualizar(dt) {
    this.enquadrar();
    if (!this.ativa && this.forca < 0.01) { this.muro.visible = false; return; } const j = this.j, u = this.muro.material.uniforms; this.forca = aproximar(this.forca, this.ativa && this.estado !== 'fim' ? 1 : 0, 3, dt); u.f.value = this.forca; u.t.value += dt; u.h.value.copy(j.pos); if (!this.ativa) return; this.t += dt;
    if (this.estado === 'fendas') { if (this.t > 1) { this.abrir(); this.estado = 'luta'; this.t = 0; } }
    else if (this.estado === 'luta') { this.tempo += dt; if (j.combate.estado === 'derrota') { this.estado = 'perdeu'; this.t = 0; } else if (this.vencidos >= this.total) { this.estado = 'venceu'; this.t = 0; j.combate.lentidao = 0.9; j.hud.combate.titulo('Prova vencida', 'combo'); j.audio.vitoria(); } if (this.t > 14 && !this.bando.vivos.some((i) => i.ciente)) for (const i of this.bando.vivos) i.ciente = true; }
    else if (this.estado === 'venceu') { if (this.t > 1.2 && !this.pose) { this.pose = true; if (j.combate.estado === 'livre' && j.andou < 0.3) j.heroi.tocar('vitoria'); } if (this.t > 2.6) this.fim(true); }
    else if (this.estado === 'perdeu') { if (this.t > 2 && this.bando.vivos.some((i) => i.vivo)) this.bando.dissolver(); if (this.t > 3.6) this.fim(false); }
  }
  fim(ganhou) {
    const j = this.j, d = j.save.d, s = d.stats, p = this.p, seg = Math.round(this.tempo), rec = s.recordes[p.id]; this.estado = 'fim'; this.pose = false; let txt = ganhou ? `Tempo: ${seg} s` : `${this.vencidos} de ${this.total} vencidos`, novo = '';
    if (ganhou) { const primeira = !s.provas.includes(p.id); if (primeira) { s.provas.push(p.id); const subiu = j.save.ganhar(p.moedas, p.xp); novo = `<p class="premio">${icone('moeda')}+${p.moedas} moedas, +${p.xp} de experiência</p>`; j.audio.moeda(); if (subiu) { j.combate.recalcular(); j.combate.vida = j.combate.at.vida; j.hud.aviso(`Nível ${d.nivel} alcançado`, 'espadas'); } } if (rec === undefined || seg < rec) { s.recordes[p.id] = seg; if (rec !== undefined) txt += `, novo recorde (antes ${rec} s)`; } else txt += `, recorde: ${rec} s`; j.progresso(); }
    $('#resultado h2').textContent = ganhou ? p.nome : 'Derrotado'; $('#resultado .txt').innerHTML = `<p>${txt}</p>${novo}`; $('#resultado').hidden = false; $('#placar').hidden = true; j.hud.soltarAvisos(); j.save.gravar();
  }
  sair() { this.vez = (this.vez || 0) + 1; const j = this.j; this.estado = 'fora'; this.pose = false; j.hud.soltarAvisos(); this.bando.dissolver(); $('#placar').hidden = $('#resultado').hidden = true; $('#veu').classList.remove('on'); document.body.classList.remove('prova'); if (!j.paineis.aberto) j.entrada.ativo = true; j.aqui = null; j.save.gravar(); }
  conter(p, r) { if (this.ativa && this.estado !== 'abrindo') { const d = Math.hypot(p.x, p.z), m = R - r; if (d > m) { p.x *= m / d; p.z *= m / d; } } }
}
