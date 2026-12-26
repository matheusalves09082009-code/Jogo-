// Monta o lobby completo e devolve o que o jogo precisa atualizar a cada quadro.
import * as T from 'three';
import { Construtor } from './construtor.js';
import { praca, estatua, muralhas, castelo } from './fortaleza.js';
import { LOCAIS, construirLocais } from './locais.js';
import { natureza } from './natureza.js';
import { criarCeu, criarMontanhas, criarNuvens, DIR_SOL, COR_NEVOA } from '../grafico/ceu.js';
import { criarChamas, criarHalos, criarParticulas, LuzesProximas } from '../grafico/efeitos.js';
import { loft, recorte } from '../grafico/geometria.js';
import { Figurante } from '../personagens/figurantes.js';
import { FALAS } from '../dados/falas.js';
import { TAU, difAngulo } from '../nucleo/util.js';

// Coroas perdidas: colecionáveis escondidos pela fortaleza.
const COROAS = [[0, 2.4, -35.2], [-31.5, 0, 8.5], [31, 0, 11.2], [-11.8, 0, 32.5], [11.5, 2.4, -27.2], [-14.6, 0, -23.6], [24.4, 0, 21.8]];

export async function criarLobby(render, mats, matsPers, tex, passo) {
  const cena = new T.Scene(); cena.fog = new T.Fog(COR_NEVOA, 55, 430); cena.environmentIntensity = 0.62;
  const ceu = criarCeu(render, cena, 2048); await passo('Pintando o céu');
  const k = new Construtor();
  k.pedraFlutuante = (g) => { const n = g.attributes.position.count; g.setAttribute('color', new T.Float32BufferAttribute(new Float32Array(n * 3).fill(0.42), 3)); const m = new T.Mesh(g, mats.pedra); m.castShadow = true; return m; };
  cena.add(criarMontanhas(mats.pedra), criarNuvens()); await passo('Erguendo as montanhas');
  praca(k, LOCAIS); await passo('Assentando a praça'); estatua(k, matsPers); await passo('Fundindo a estátua');
  muralhas(k); await passo('Levantando as muralhas'); castelo(k); await passo('Construindo o castelo');
  construirLocais(k); await passo('Abrindo os portais'); const { tufos } = natureza(k, cena, mats); await passo('Plantando o jardim');
  cena.add(k.lote.construir(mats)); await passo('Acendendo as tochas');

  // sol com sombra que acompanha o jogador
  const sol = new T.DirectionalLight(0xffcf9c, 3.1); sol.castShadow = true; const s = sol.shadow; s.camera.near = 10; s.camera.far = 130; s.bias = -0.0004; s.normalBias = 0.045; cena.add(sol, sol.target);
  cena.add(new T.HemisphereLight(0xb0aef2, 0x7a5a62, 1.45));

  // partículas ambientes
  for (const [x, z] of [[-20, 12], [18, -16], [-14, -20], [22, 16], [0, 24]]) k.particulas.push({ p: new T.Vector3(x, 0.4, z), n: 12, r: 7, tam: 0.075, cor: 0xffd98a, tipo: 2 });
  const chamas = criarChamas(k.chamas), halos = criarHalos(k.halos, tex.mancha), part = criarParticulas(k.particulas, tex.mancha); cena.add(chamas, halos, part);
  k.moveis.forEach((m) => cena.add(m.o));
  const luzes = new LuzesProximas(cena, k.luzes);

  // NPCs
  const npcs = [];
  const npc = (tipo, id, p, olha, esc, t) => { const f = new Figurante(tipo, matsPers, esc, t); f.grupo.position.copy(p); f.rumo = f.grupo.rotation.y = Math.atan2(olha.x - p.x, olha.z - p.z); f.id = id; f.tipo = tipo; f.dados = FALAS[id]; cena.add(f.grupo); npcs.push(f); return f; };
  const v = (x, y, z) => new T.Vector3(x, y, z);
  const bruno = npc('ferreiro', 'ferreiro', k.npcFerreiro.p, k.npcFerreiro.olha, 1.08); npc('mercador', 'mercador', k.npcMercador.p, k.npcMercador.olha, 1.0); npc('cronista', 'cronista', k.npcCronista.p, k.npcCronista.olha, 0.96);
  npc('guarda', 'guarda1', v(-3.4, 2.4, -33.6), v(-3.0, 0, 0), 1.08, 1); npc('guarda', 'guarda2', v(3.4, 2.4, -33.6), v(3.0, 0, 0), 1.08, 6); npc('guarda', 'guarda3', v(3.4, 0, 33.8), v(2.4, 0, 0), 1.06, 3);
  npcs.filter((n) => n.tipo === 'guarda').forEach((n) => k.mundo.circulo(new T.Matrix4(), n.grupo.position.x, n.grupo.position.z, 0.45, 9, false));
  await passo('Chamando os moradores');

  // coroas
  const gc = [recorte([[-0.24, -0.1], [-0.3, 0.17], [-0.13, 0.05], [0, 0.26], [0.13, 0.05], [0.3, 0.17], [0.24, -0.1]], 0.08, { chanfro: 0.015 })].map((g) => { const n = g.index ? g.toNonIndexed() : g; n.computeVertexNormals(); return n; })[0];
  const mc = new T.MeshStandardMaterial({ color: 0xffc04a, metalness: 0.9, roughness: 0.28, emissive: 0x7a4200, emissiveIntensity: 0.9 });
  const coroas = COROAS.map(([x, y, z], i) => { const m = new T.Mesh(gc, mc); m.position.set(x, y + 1, z); cena.add(m); const h = new T.Sprite(new T.SpriteMaterial({ map: tex.mancha, color: 0xffb040, blending: T.AdditiveBlending, depthWrite: false, opacity: 0.55 })); h.scale.setScalar(1.7); m.add(h); return { id: i, o: m, y: y + 1 }; });

  // pássaros sobre as torres
  const gp = new T.BufferGeometry(); gp.setAttribute('position', new T.Float32BufferAttribute([0, 0, 0.3, 0, 0, -0.3, 0.9, 0.12, -0.1, 0, 0, -0.3, 0, 0, 0.3, -0.9, 0.12, -0.1], 3));
  const aves = new T.InstancedMesh(gp, new T.MeshBasicMaterial({ color: 0x231d38, side: T.DoubleSide }), 11), oa = new T.Object3D(); aves.frustumCulled = false; cena.add(aves);

  // faíscas da bigorna: buffer fixo, reaproveitado a cada martelada
  const F = 26, fp = new Float32Array(F * 3).fill(-50), fv = new Float32Array(F * 3), fg = new T.BufferGeometry(); fg.setAttribute('position', new T.BufferAttribute(fp, 3));
  const faiscas = new T.Points(fg, new T.PointsMaterial({ color: 0xffc060, size: 0.07, map: tex.mancha, transparent: true, blending: T.AdditiveBlending, depthWrite: false })); faiscas.frustumCulled = false; cena.add(faiscas); let fvida = 0, golpe = 0;

  const alvoSol = new T.Vector3();
  return {
    cena, mundo: k.mundo, locais: LOCAIS, npcs, coroas, sol, luzes, tufos, part, ceu, fontes: k.luzes, aoMartelar: null,
    atualizar(dt, t, p, camPos) {
      // a sombra anda em passos do tamanho de um texel, para não tremer
      const l = s.camera.right * 2, q = l / s.mapSize.x; alvoSol.set(p.x, p.y, p.z); const lado = new T.Vector3(DIR_SOL.z, 0, -DIR_SOL.x).normalize(), cima = lado.clone().cross(DIR_SOL).negate();
      const a = Math.round(alvoSol.dot(lado) / q) * q - alvoSol.dot(lado), b = Math.round(alvoSol.dot(cima) / q) * q - alvoSol.dot(cima); alvoSol.addScaledVector(lado, a).addScaledVector(cima, b);
      sol.target.position.copy(alvoSol); sol.position.copy(alvoSol).addScaledVector(DIR_SOL, 60);
      ceu.position.copy(camPos); luzes.atualizar(dt, p, t);
      for (const m of k.moveis) if (m.tipo === 'flutua') { m.o.position.y = m.y + Math.sin(t * 0.9 + m.f) * 0.16; m.o.rotation.set(t * 0.2 + m.f, t * 0.3, 0); }
      for (const c of coroas) if (c.o.visible) { c.o.rotation.y = t * 1.6 + c.id; c.o.position.y = c.y + Math.sin(t * 2 + c.id) * 0.09; }
      for (const n of npcs) {
        const g = n.grupo.position, d = Math.hypot(p.x - g.x, p.z - g.z); if (Math.hypot(camPos.x - g.x, camPos.z - g.z) > 48) continue;
        // viram a cabeça para quem chega perto
        const perto = d < 5.5 && n.tipo !== 'ferreiro' ? difAngulo(n.grupo.rotation.y, Math.atan2(p.x - g.x, p.z - g.z)) : 0; n.atualizar(dt, { olhar: [Math.abs(perto) < 2 ? perto : 0, 0] });
      }
      for (let i = 0; i < 11; i++) { const v0 = 0.09 + (i % 3) * 0.012, an = t * v0 + i * 1.9, r = 24 + (i % 4) * 9; oa.position.set(Math.cos(an) * r + 5, 34 + (i % 5) * 4 + Math.sin(t * 0.3 + i) * 2, Math.sin(an) * r - 26); oa.rotation.set(0, -an, 0.25); oa.scale.set(1, 1 + 0, 1); oa.scale.y = 5 * Math.sin(t * (5 + (i % 3)) + i); oa.updateMatrix(); aves.setMatrixAt(i, oa.matrix); } aves.instanceMatrix.needsUpdate = true;
      const f = (bruno.animador.t * 0.75) % 1; if (golpe < 0.71 && f >= 0.71) { fvida = 0.7; for (let i = 0; i < F; i++) { k.faisca.toArray(fp, i * 3); const an = Math.random() * TAU, h = 1 + Math.random() * 1.6; fv[i * 3] = Math.cos(an) * h; fv[i * 3 + 1] = 1.2 + Math.random() * 2.2; fv[i * 3 + 2] = Math.sin(an) * h; } this.aoMartelar?.(k.faisca); } golpe = f;
      if (fvida > 0) { fvida -= dt; for (let i = 0; i < F; i++) { fv[i * 3 + 1] -= 8 * dt; for (let e = 0; e < 3; e++) fp[i * 3 + e] += fv[i * 3 + e] * dt; if (fvida <= 0) fp[i * 3 + 1] = -50; } fg.attributes.position.needsUpdate = true; }
    },
  };
}
