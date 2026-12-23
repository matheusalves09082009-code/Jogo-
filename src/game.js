// Núcleo: laço principal, câmera, combate, inimigos e salvamento.
import * as THREE from '../vendor/three.module.min.js';
import { clamp, lerp, dist, rng, hash } from './util.js';
import { buildSprites, POSE } from './sprites.js';
import { createWorld, POI, U, heightAt, biomeName, move, walkable, pathDist } from './world.js';
import { EQUIP, ITENS, INIMIGOS, CHEFES, MAGIAS, xpPara } from './data.js';
import * as ui from './ui.js';
import * as story from './story.js';
import { startAudio, setSound, setMood, sfx, tickMusic } from './audio.js';

const { toast, input } = ui, SAVE = 'ilha-dos-farois-1', $ = s => document.querySelector(s);
const rand = (a, b) => a + Math.random() * (b - a);

const novo = () => ({
  lv: 1, xp: 0, pts: 0, forca: 1, luz: 1, vigor: 1, moeda: 10, inv: { erva: 0, ferro: 0, gosma: 0, pocao: 1 },
  bag: ['treino', 'tunica'], equip: { arma: 'treino', roupa: 'tunica', amuleto: null }, forja: 0,
  lit: [], boss: [], baus: [], gal: [], espectros: 0, q: { intro: 0, baku: 0, tina: 0, olavo: 0 }, hora: .3, x: 1.6, z: 6.4, opt: { som: true, leve: false },
});
function load() { try { const d = JSON.parse(localStorage.getItem(SAVE)); return d && { ...novo(), ...d }; } catch { return null; } }

/* ---------- Renderização em baixa resolução com contorno ---------- */
const renderer = new THREE.WebGLRenderer({ canvas: $('#tela'), antialias: false, powerPreference: 'high-performance' });
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.BasicShadowMap;
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(34, 1, 1, 130);
const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, magFilter: THREE.NearestFilter, minFilter: THREE.NearestFilter, depthTexture: new THREE.DepthTexture(4, 4) });
const post = new THREE.ShaderMaterial({
  uniforms: { c: { value: rt.texture }, d: { value: rt.depthTexture }, px: { value: new THREE.Vector2() }, hurt: { value: 0 } }, depthTest: false, depthWrite: false,
  vertexShader: 'varying vec2 u; void main(){ u=uv; gl_Position=vec4(position.xy,0.,1.); }',
  fragmentShader: `varying vec2 u; uniform sampler2D c,d; uniform vec2 px; uniform float hurt;
    float z(vec2 p){ float v=texture2D(d,p).r; return 130./(130.-v*129.); }
    void main(){
      vec3 k=texture2D(c,u).rgb; float m=z(u);
      float e=max(max(z(u+vec2(px.x,0.)),z(u-vec2(px.x,0.))),max(z(u+vec2(0.,px.y)),z(u-vec2(0.,px.y))))-m;
      k*=1.-.5*smoothstep(1.,1.5,e)*(1.-smoothstep(30.,55.,m));
      float l=dot(k,vec3(.3,.6,.1)); k=mix(vec3(l),k,1.12); k=k/(1.+max(l-.75,0.)*.55);
      vec2 q=u-.5; float v=dot(q,q); k*=1.-v*.45; k=mix(k,vec3(.7,.05,.05),hurt*v*1.6);
      gl_FragColor=vec4(k,1.);
      #include <colorspace_fragment>
    }` });
const postScene = new THREE.Scene(), postCam = new THREE.Camera();
{ const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), post); m.frustumCulled = false; postScene.add(m); }
let W = 1, HH = 1;
function resize() {
  W = innerWidth; HH = innerHeight; const px = Math.max(1, Math.min(W, HH) / (G.S.opt.leve ? 220 : 300)), w = Math.max(2, Math.round(W / px)), h = Math.max(2, Math.round(HH / px));
  renderer.setPixelRatio(1); renderer.setSize(w, h, false); rt.setSize(w, h); post.uniforms.px.value.set(1 / w, 1 / h);
  camera.aspect = W / HH; camera.fov = W < HH ? 46 : 34; camera.updateProjectionMatrix();
}
const v = new THREE.Vector3();
const project = (x, y, z) => { v.set(x, y, z).project(camera); return { x: (v.x + 1) / 2 * W, y: (1 - v.y) / 2 * HH }; };

/* ---------- Bonecos 2D no mundo 3D ---------- */
const shadowGeo = new THREE.CircleGeometry(1, 12).rotateX(-Math.PI / 2), shadowMat = new THREE.MeshBasicMaterial({ color: 0x0a1030, transparent: true, opacity: .34, depthWrite: false });
class Actor {
  constructor(sh, alt, shadow = .3) {
    this.sh = sh; this.alt = alt; const g = this.geo = new THREE.PlaneGeometry(alt * sh.w / sh.h, alt).translate(0, alt / 2 - alt * 1.5 / sh.h, 0);
    for (let i = 0; i < 4; i++) g.attributes.normal.setXYZ(i, 0, 1, 0);
    this.mat = new THREE.MeshLambertMaterial({ map: sh.tex, alphaTest: .5, emissive: 0xffffff, emissiveIntensity: .05 });
    this.mesh = new THREE.Mesh(g, this.mat); this.mesh.receiveShadow = true; scene.add(this.mesh);
    if (shadow) { this.blob = new THREE.Mesh(shadowGeo, shadowMat); this.blob.scale.setScalar(alt * shadow * Math.min(1.4, sh.w / sh.h)); scene.add(this.blob); }
    this.key = -1; this.frame(0, false);
  }
  frame(i, flip) {
    const k = i * 2 + (flip ? 1 : 0); if (k === this.key) return; this.key = k;
    const { cols, rows } = this.sh, c = i % cols, r = Math.floor(i / cols), a = c / cols, b = (c + 1) / cols, t = 1 - r / rows, o = 1 - (r + 1) / rows, uv = this.geo.attributes.uv, [l, d] = flip ? [b, a] : [a, b];
    uv.setXY(0, l, t); uv.setXY(1, d, t); uv.setXY(2, l, o); uv.setXY(3, d, o); uv.needsUpdate = true;
  }
  place(x, y, z, lift = 0, roll = 0) {
    this.mesh.position.set(x, y + lift, z); this.mesh.rotation.set(0, G.yaw, roll);
    if (roll) { const c = this.alt * .45; this.mesh.position.x += Math.sin(roll) * c * Math.cos(G.yaw); this.mesh.position.z -= Math.sin(roll) * c * Math.sin(G.yaw); this.mesh.position.y += (1 - Math.cos(roll)) * c; }
    if (this.blob) this.blob.position.set(x, y + .07, z);
  }
  tint(hex, k) { this.mat.emissive.set(hex); this.mat.emissiveIntensity = k; }
  show(on) { this.mesh.visible = on; if (this.blob) this.blob.visible = on; }
  kill() { scene.remove(this.mesh); if (this.blob) scene.remove(this.blob); this.geo.dispose(); this.mat.dispose(); }
}
// Escolhe frente, lado ou costas conforme o ângulo da câmera.
function facing(o) {
  const c = Math.cos(G.yaw), s = Math.sin(G.yaw), side = o.fx * c - o.fz * s, away = -o.fx * s - o.fz * c;
  if (Math.abs(side) > Math.abs(away) * .85) return [1, side < 0]; return [away > 0 ? 2 : 0, false];
}

/* ---------- Efeitos ---------- */
const PN = 260, parts = Array.from({ length: PN }, () => ({ t: 0 })); let pi = 0;
const pMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial(), PN); pMesh.frustumCulled = false; scene.add(pMesh);
const mat4 = new THREE.Matrix4(), col = new THREE.Color();
for (let i = 0; i < PN; i++) { pMesh.setMatrixAt(i, mat4.makeScale(0, 0, 0)); pMesh.setColorAt(i, col.set(0xffffff)); }
function burst(x, y, z, n, cor, sp = 4, up = 3, size = .13) {
  for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, s = sp * (.3 + Math.random() * .7), p = parts[pi = (pi + 1) % PN]; Object.assign(p, { x, y, z, vx: Math.cos(a) * s, vz: Math.sin(a) * s, vy: up * (.4 + Math.random()), t: .35 + Math.random() * .35, s: size * (.7 + Math.random() * .7) }); pMesh.setColorAt(pi, col.set(cor)); }
  pMesh.instanceColor.needsUpdate = true;
}
function tickParts(dt) {
  parts.forEach((p, i) => { if (p.t <= 0) return; p.t -= dt; p.vy -= 11 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; const s = p.t > 0 ? p.s * Math.min(1, p.t * 4) : 0; pMesh.setMatrixAt(i, mat4.makeScale(s, s, s).setPosition(p.x, p.y, p.z)); });
  pMesh.instanceMatrix.needsUpdate = true;
}
const flat = (geo, cor, op, add) => new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: cor, transparent: true, opacity: op, depthWrite: false, side: THREE.DoubleSide, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending }));
const arcGeo = new THREE.RingGeometry(.75, 1, 18, 1, -1.15, 2.3).rotateX(-Math.PI / 2), ringGeo = new THREE.RingGeometry(.9, 1, 32).rotateX(-Math.PI / 2), discGeo = new THREE.CircleGeometry(1, 32).rotateX(-Math.PI / 2);
const fx = []; // {mesh, t, dur, tick}
function effect(mesh, dur, tick) { scene.add(mesh); fx.push({ mesh, t: 0, dur, tick }); }
function wave(x, y, z, r, cor, dur = .45) { const m = flat(ringGeo, cor, .9); m.position.set(x, y + .18, z); effect(m, dur, k => { m.scale.setScalar(.3 + r * k); m.material.opacity = 1 - k; }); }
const marks = [];
function mark(x, z, r, dur, dmg, cor = 0xff3a2a) {
  const g = new THREE.Group(), a = flat(ringGeo, cor, .95), b = flat(discGeo, cor, .4); g.add(a, b); g.position.set(x, heightAt(x, z) + .14, z); a.scale.setScalar(r); scene.add(g); marks.push({ g, b, x, z, r, t: 0, dur, dmg }); sfx('aviso');
}
const shots = [], octa = new THREE.OctahedronGeometry(.2), shotMats = {};
function shoot(from, y, dx, dz, sp, dmg, cor, mine, extra = {}) {
  const d = Math.hypot(dx, dz) || 1, g = new THREE.Group(), core = new THREE.Mesh(octa, shotMats[cor] ||= new THREE.MeshBasicMaterial({ color: cor }));
  const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: G.world.glowTex, color: cor, blending: THREE.AdditiveBlending, depthWrite: false })); gl.scale.setScalar(1.5); g.add(core, gl); if (extra.big) g.scale.setScalar(extra.big); scene.add(g);
  shots.push({ g, x: from.x, y, z: from.z, vx: dx / d * sp, vz: dz / d * sp, t: extra.life || 1.6, dmg, mine, cor, ...extra });
}
let shake = 0, stop = 0, hurtK = 0;

/* ---------- Estado ---------- */
const G = window.jogo = {
  S: load() || novo(), sheets: buildSprites(), yaw: .35, mp: 50, maxMp: 50, cds: [0, 0, 0, 0], enemies: [], npcs: [], boss: null, near: null, mode: 'titulo', time: 0,
  objetivo: () => story.objetivo(G), missoes: () => story.missoes(G),
};
const E = G.enemies, things = [], camps = [];

G.stats = () => {
  const { S } = G, e = Object.values(S.equip).map(i => EQUIP[i] || {}), sum = k => e.reduce((a, i) => a + (i[k] || 0), 0);
  return { espada: 8 + S.lv * 1.3 + S.forca * 2 + sum('atk') + S.forja * 3, magia: 7 + S.lv * 1.2 + S.luz * 2 + sum('mag'), def: sum('def'), vel: 1 + sum('vel'), hpN: Math.round(66 + S.lv * 6 + S.vigor * 9 + sum('hp')), hpL: Math.round(48 + S.lv * 5 + S.vigor * 7 + sum('hp')) };
};
let st;
G.refresh = () => { st = G.stats(); for (const h of G.heroes) { const m = h.id === 'nilo' ? st.hpN : st.hpL; if (h.max && h.hp > 0) h.hp = Math.min(m, h.hp + Math.max(0, m - h.max)); h.max = m; } G.maxMp = 50 + G.S.luz * 3; };
G.heal = () => { for (const h of G.heroes) { h.hp = h.max; h.down = 0; } G.mp = G.maxMp; };
G.addXp = n => {
  const { S } = G; S.xp += n; let up = false; while (S.xp >= xpPara(S.lv)) { S.xp -= xpPara(S.lv); S.lv++; S.pts += 2; up = true; }
  if (up) { G.refresh(); G.heal(); sfx('nivel'); toast(`Nível ${S.lv}! +2 pontos no menu`, true); for (const h of G.heroes) burst(h.x, h.y + 1, h.z, 22, 0xffd97a, 4, 6); }
};
G.save = () => { if (G.mode !== 'jogo') return; const { S } = G; if (!G.boss) { S.x = G.lead.x; S.z = G.lead.z; } try { localStorage.setItem(SAVE, JSON.stringify(S)); } catch { /* sem armazenamento: segue sem salvar */ } };
G.setOpt = (k, on) => { G.S.opt[k] = on; if (k === 'som') setSound(on); else applyQuality(); };
function applyQuality() { G.world.sun.castShadow = !G.S.opt.leve; resize(); }

const hero = (id, x, z) => ({ id, x, z, y: 0, fx: 0, fz: 1, hp: 1, max: 0, atk: 0, combo: 0, comboT: 0, cd: 0, roll: 0, rcd: 0, inv: 0, hurt: 0, kx: 0, kz: 0, walk: 0, down: 0, stuck: 0, a: new Actor(G.sheets[id], 2.15) });
G.world = createWorld(scene);
G.heroes = [hero('nilo', 0, 0), hero('luma', 0, 0)]; const [nilo, luma] = G.heroes; G.lead = nilo;

/* ---------- Povoar a ilha ---------- */
for (const n of story.NPCS) { const o = { ...n, y: heightAt(n.x, n.z), fx: 0, fz: 1, a: new Actor(G.sheets[n.id], n.id === 'tina' ? 1.75 : 2.15) }; G.npcs.push(o); things.push({ kind: 'npc', x: n.x, z: n.z, r: 2.7, rotulo: 'Falar', npc: o }); G.world.addCollider(n.x, n.z, .35); }
things.push({ kind: 'fogo', x: 0, z: 0, r: 2.3, rotulo: 'Descansar' });
for (const k in CHEFES) things.push({ kind: 'farol', id: k, x: POI[k].x, z: POI[k].z, r: k === 'mae' ? 5.4 : 4.3, rotulo: 'Acender' });
story.GALINHAS.forEach(([x, z], i) => things.push({ kind: 'galinha', id: i, x, z, ox: x, oz: z, r: 2, rotulo: 'Pegar', a: new Actor(G.sheets.galinha, .95), fx: 1 }));
{
  const R = rng(77), spots = [];
  const free = (x, z, gap) => heightAt(x, z) > .7 && !Object.values(POI).some(p => Math.hypot(x - p.x, z - p.z) < p.r + 5) && !spots.some(s => Math.hypot(s[0] - x, s[1] - z) < gap);
  const scatter = (n, gap, fn) => { for (let i = 0, t = 0; i < n && t < 4000; t++) { const x = R() * 200 - 100, z = R() * 200 - 100, o = { x, z }; if (!free(x, z, gap)) continue; move(o, 0, 0, .8); spots.push([o.x, o.z]); fn(o.x, o.z, i++); } };
  // minérios garantidos perto da vila, para a primeira missão
  for (const [x, z] of [[-24, 10], [-29, 1], [26, -9], [12, -26], [-12, 28], [27, 7]]) { const o = { x, z }; move(o, 0, 0, .8); spots.push([o.x, o.z]); things.push({ kind: 'ferro', ...o, r: 2, rotulo: 'Minerar', a: new Actor(G.sheets.minerio, 1.1) }); }
  scatter(34, 6, (x, z) => things.push({ kind: 'ferro', x, z, r: 2, rotulo: 'Minerar', a: new Actor(G.sheets.minerio, 1.1) }));
  scatter(56, 5, (x, z) => things.push({ kind: 'erva', x, z, r: 1.9, rotulo: 'Colher', a: new Actor(G.sheets.erva, .9, .25) }));
  scatter(16, 9, (x, z, i) => things.push({ kind: 'bau', id: i, x, z, r: 2, rotulo: 'Abrir', a: new Actor(G.sheets.bau, 1.15), b: new Actor(G.sheets.bauAberto, 1.15) }));
  spots.length = 0; scatter(66, 11, (x, z) => camps.push({ x, z, n: 1 + Math.floor(R() * 2.6), alive: false, cd: 0, r: R() }));
}
for (const t of things) { t.y = heightAt(t.x, t.z); t.cd = 0; }

function spawn(id, x, z, camp, bossDef) {
  const def = bossDef || INIMIGOS[id], esc = 1 + (G.S.lv - 1) * .05, hp = Math.round(def.hp * (bossDef ? 1.7 : 1) * esc);
  const e = { id, def, x, z, hx: x, hz: z, y: heightAt(x, z), hp, max: hp, esc, camp, chefe: !!bossDef, fx: 1, t: Math.random() * 9, cd: rand(.6, 1.6), st: 'livre', stT: 0, hurt: 0, kx: 0, kz: 0, gelo: 0, wander: 0, wx: 0, wz: 0, lift: def.voa ? .35 : 0, r: bossDef ? 1.5 : .45, a: new Actor(G.sheets[def.sprite || id], def.alt) };
  E.push(e); return e;
}
const removeEnemy = e => { e.a.kill(); const i = E.indexOf(e); if (i >= 0) E.splice(i, 1); if (G.boss === e) G.boss = null; };

/* ---------- Combate ---------- */
const alive = () => G.heroes.filter(h => h.hp > 0);
const nearest = (o, list, max) => { let b = null, m = max; for (const e of list) { const d = dist(o, e) - (e.chefe ? 1.2 : 0); if (d < m) { m = d; b = e; } } return b; };
function hitEnemy(e, dmg, from, knock = 6, cor = '#fff2dc') {
  if (e.hp <= 0) return; const crit = Math.random() < .1; dmg = Math.max(1, Math.round(dmg * rand(.88, 1.12) * (crit ? 1.7 : 1))); e.hp -= dmg; e.hurt = .16; e.aggro = true;
  const d = dist(from, e) || 1, k = e.chefe ? 0 : knock; e.kx = (e.x - from.x) / d * k; e.kz = (e.z - from.z) / d * k;
  if (!e.chefe && e.st === 'mira' && knock >= 6) { e.st = 'livre'; e.cd = .7; }
  ui.number(e.x, e.y + e.def.alt * .8, e.z, dmg + (crit ? '!' : ''), crit ? '#ffd23f' : cor); burst(e.x, e.y + e.def.alt * .45, e.z, crit ? 12 : 6, crit ? 0xffd23f : 0xfff2dc); sfx('acerto');
  if (e.hp <= 0) die(e);
}
function die(e) {
  const { S } = G, d = e.def; burst(e.x, e.y + d.alt * .4, e.z, e.chefe ? 70 : 18, d.cor || 0x9ff0c0, e.chefe ? 9 : 5, e.chefe ? 8 : 5, e.chefe ? .3 : .16);
  const m = Math.round(d.moeda * rand(.8, 1.3)); S.moeda += m; ui.number(e.x, e.y + 1, e.z, `+${m}`, '#ffd97a');
  if (d.drop && Math.random() < d.drop[1]) gain(d.drop[0], 1);
  if (e.id === 'espectro') { S.espectros++; if (S.q.olavo === 1 && S.espectros <= 3) toast(`Espectros vencidos: ${S.espectros} de 3`); }
  if (e.chefe) {
    S.boss.push(e.id); sfx('pancada'); shake = 1; stop = .25; toast(`${d.nome} foi vencido!`, true);
    if (d.premio && !S.bag.includes(d.premio)) { S.bag.push(d.premio); toast(`Você ganhou: ${EQUIP[d.premio].nome}. Equipe na mochila.`); }
    E.filter(o => o !== e && o.cria).forEach(removeEnemy); shots.filter(s => !s.mine).forEach(s => { s.t = 0; }); marks.forEach(k => { k.dmg = 0; });
  } else if (e.camp && !E.some(o => o !== e && o.camp === e.camp)) { e.camp.alive = false; e.camp.cd = 75; }
  removeEnemy(e); G.addXp(d.xp); if (e.chefe) G.save();
}
function hitHero(h, dmg, from) {
  if (h.inv > 0 || h.roll > 0 || h.hp <= 0) return; dmg = Math.max(1, Math.round(dmg * rand(.9, 1.1) - st.def)); h.hp -= dmg; h.inv = h === G.lead ? .8 : 1.2; h.hurt = .25;
  const d = dist(from, h) || 1; h.kx = (h.x - from.x) / d * 7; h.kz = (h.z - from.z) / d * 7;
  ui.number(h.x, h.y + 2, h.z, dmg, '#ff7a6a'); sfx('dano'); if (h === G.lead) { shake = Math.max(shake, .4); hurtK = 1; }
  if (h.hp <= 0) { h.hp = 0; h.down = 14; burst(h.x, h.y + 1, h.z, 16, 0x8fb4c4); const o = alive()[0]; if (o) { toast(`${h.id === 'nilo' ? 'Nilo caiu' : 'Luma caiu'}! Volta em instantes.`); if (h === G.lead) G.lead = o; } else defeat(); }
}
async function defeat() {
  sfx('queda'); G.mode = 'queda'; await new Promise(r => setTimeout(r, 900));
  await ui.endScreen('A luz apagou', 'Vocês acordam ao lado da fogueira da vila. Nada foi perdido. Suba de nível, prepare poções e tente de novo.', 'Levantar');
  if (G.boss) removeEnemy(G.boss); while (E.length) { if (E[0].camp) { E[0].camp.alive = false; } removeEnemy(E[0]); }
  shots.forEach(s => { s.t = 0; }); marks.forEach(m => { m.dmg = 0; m.t = m.dur; }); G.heal(); G.lead = nilo; warp(1.6, 3); G.mode = 'jogo'; G.save();
}
function warp(x, z) { Object.assign(nilo, { x, z, kx: 0, kz: 0, roll: 0, atk: 0 }); Object.assign(luma, { x: x - 1.3, z: z + .5, kx: 0, kz: 0, roll: 0, atk: 0 }); focus.set(x, heightAt(x, z), z); }

function attack(h) {
  if (h.cd > 0 || h.roll > 0 || h.hurt > 0) return; const t = nearest(h, E, h === nilo ? 3.6 : 11);
  if (t) { const d = dist(h, t) || 1; h.fx = (t.x - h.x) / d; h.fz = (t.z - h.z) / d; }
  if (h === luma) { h.cd = .42; h.atk = h.atkMax = .3; shoot(h, h.y + 1.1, h.fx, h.fz, 15, st.magia * .8, 0xfff0a0, true); sfx('raio'); return; }
  h.combo = h.comboT > 0 ? (h.combo + 1) % 3 : 0; h.comboT = .75; const forte = h.combo === 2; h.cd = forte ? .48 : .29; h.atk = h.atkMax = .28; h.hit = .09; sfx('corte');
  if (!t || dist(h, t) > 1.6) { h.kx = h.fx * 5; h.kz = h.fz * 5; }
  const m = flat(arcGeo, forte ? 0xffd97a : 0xffffff, .95), a = Math.atan2(-h.fz, h.fx), dir = h.combo % 2 ? -1 : 1, R = forte ? 2.7 : 2.25;
  effect(m, .2, k => { m.position.set(h.x, h.y + .95, h.z); m.rotation.y = a + dir * (.9 - k * 1.8); m.scale.setScalar(R * (.8 + k * .25)); m.material.opacity = 1 - k * k; });
}
function swordHit(h) {
  const forte = h.combo === 2, R = forte ? 2.9 : 2.4; let any = false;
  for (const e of [...E]) { const dx = e.x - h.x, dz = e.z - h.z, d = Math.hypot(dx, dz); if (d < R + e.r && (d < 1 + e.r || (dx * h.fx + dz * h.fz) / d > (forte ? -.2 : .2))) { hitEnemy(e, st.espada * (forte ? 1.6 : 1), h, forte ? 11 : 6); any = true; } }
  if (any) { stop = forte ? .07 : .035; shake = Math.max(shake, forte ? .3 : .14); G.mp = Math.min(G.maxMp, G.mp + 4); }
  const o = things.find(t => t.kind === 'ferro' && t.cd <= 0 && dist(t, h) < 2.3); if (o) use(o);
}
function cast(i) {
  const m = MAGIAS[i], L = luma; if (m.farol && !G.S.lit.includes(m.farol)) return;
  if (L.hp <= 0) return toast('Luma está caída'); if (G.cds[i] > 0) return; if (G.mp < m.mp) return toast('Energia baixa. Acerte golpes para recuperar.');
  const near = nearest(G.lead, E, 13); if (m.id === 'faisca' && !near && dist(L, G.lead) > 30) return;
  G.mp -= m.mp; G.cds[i] = m.cd; L.atk = L.atkMax = .4; burst(L.x, L.y + 1.2, L.z, 12, m.cor, 3, 4);
  if (m.id === 'faisca') { const dx = near ? near.x - L.x : L.fx, dz = near ? near.z - L.z : L.fz; const d = Math.hypot(dx, dz) || 1; L.fx = dx / d; L.fz = dz / d; shoot(L, L.y + 1.2, dx, dz, 13, st.magia * 2.2, 0xff7a3a, true, { big: 2, area: 2.8 }); sfx('fogo'); }
  if (m.id === 'seiva') { for (const h of alive()) { const n = Math.round(h.max * .35 + st.magia); h.hp = Math.min(h.max, h.hp + n); ui.number(h.x, h.y + 2, h.z, `+${n}`, '#7fdc7a'); burst(h.x, h.y + .6, h.z, 16, 0x7fdc7a, 2, 6); wave(h.x, h.y, h.z, 2, 0x7fdc7a); } sfx('cura'); }
  const c = near && dist(near, G.lead) < 7 ? near : G.lead;
  if (m.id === 'redemoinho') {
    const o = { x: c.x, z: c.z, n: 0 }; const g = new THREE.Group(); for (let k = 0; k < 5; k++) { const r = flat(ringGeo, k % 2 ? 0xffcf6a : 0xfff2dc, .7); r.position.y = .3 + k * .65; r.scale.setScalar(.7 + k * .45); g.add(r); } g.position.set(o.x, heightAt(o.x, o.z), o.z); sfx('vento');
    effect(g, 2, k => { g.children.forEach((r, j) => { r.position.x = Math.sin(k * 40 + j) * .25; r.position.z = Math.cos(k * 40 + j) * .25; r.material.opacity = .7 * (1 - k * k); }); for (const e of E) { const d = dist(e, o); if (d < 6 && d > .8 && !e.chefe) move(e, (o.x - e.x) / d * .09, (o.z - e.z) / d * .09, .3); } if (k * 5 > o.n) { o.n++; burst(o.x, g.position.y + .4, o.z, 8, 0xffcf6a, 5, 7); for (const e of [...E]) if (dist(e, o) < 4.2 + e.r) hitEnemy(e, st.magia * .85, o, 0, '#ffcf6a'); } });
  }
  if (m.id === 'geada') { wave(c.x, heightAt(c.x, c.z), c.z, 6, 0x8fe4ff, .5); wave(c.x, heightAt(c.x, c.z), c.z, 4, 0xffffff, .6); burst(c.x, heightAt(c.x, c.z) + .5, c.z, 40, 0xc8f4ff, 9, 5, .2); for (const e of [...E]) if (dist(e, c) < 6.2) { e.gelo = e.chefe ? 1.2 : 3; hitEnemy(e, st.magia * 1.7, c, 0, '#8fe4ff'); } sfx('gelo'); }
}
function drink() {
  const { S } = G; if (!S.inv.pocao) return toast('Sem poções. Mirela vende na vila.'); if (G.heroes.every(h => h.hp >= h.max)) return toast('Vida cheia');
  S.inv.pocao--; for (const h of alive()) { const n = Math.round(h.max * .5); h.hp = Math.min(h.max, h.hp + n); ui.number(h.x, h.y + 2, h.z, `+${n}`, '#7fdc7a'); burst(h.x, h.y + .8, h.z, 12, 0xff7a8a, 2, 5); } sfx('cura');
}
function gain(k, n) { G.S.inv[k] += n; toast(`+${n} ${ITENS[k]}`); sfx('item'); }

/* ---------- Interações ---------- */
const usable = t => t.cd <= 0 && (t.kind !== 'farol' || (G.S.boss.includes(t.id) && !G.S.lit.includes(t.id))) && (t.kind !== 'bau' || !G.S.baus.includes(t.id)) && (t.kind !== 'galinha' || (G.S.q.tina === 1 && !G.S.gal.includes(t.id)));
async function use(t) {
  const { S } = G, y = t.y + .6;
  if (t.kind === 'npc') { const d = dist(G.lead, t) || 1; t.npc.fx = (G.lead.x - t.x) / d; t.npc.fz = (G.lead.z - t.z) / d; await story.conversa(G, t.npc.id); G.save(); }
  if (t.kind === 'fogo') {
    G.heal(); sfx('cura'); const k = await ui.talk('luma', 'Luma', ['Que quentinho... Vida e energia cheias. Quer dormir um pouco?'], ['Seguir viagem', 'Até de manhã', 'Até a noite']);
    if (k === 1) S.hora = .3; if (k === 2) S.hora = .86; G.save(); toast('Jogo salvo');
  }
  if (t.kind === 'erva') { t.cd = 120; gain('erva', 1); burst(t.x, y, t.z, 8, 0xff9a3c); }
  if (t.kind === 'ferro') { t.cd = 150; gain('ferro', Math.random() < .3 ? 2 : 1); burst(t.x, y, t.z, 14, 0xb4b8cc); sfx('pancada'); }
  if (t.kind === 'galinha') { S.gal.push(t.id); sfx('item'); burst(t.x, y, t.z, 14, 0xffffff); toast(`Galinha a salvo: ${S.gal.length} de 3`); G.save(); }
  if (t.kind === 'bau') { S.baus.push(t.id); burst(t.x, y, t.z, 20, 0xffd97a, 3, 7); if (t.id === 5 && !S.bag.includes('duna')) { S.bag.push('duna'); toast(`Você ganhou: ${EQUIP.duna.nome}`); } const m = 18 + Math.floor(hash(t.id, 5) * 40); S.moeda += m; toast(`+${m} moedas`); gain(['pocao', 'ferro', 'erva'][t.id % 3], 1 + t.id % 2); G.save(); }
  if (t.kind === 'farol') await story.acender(G, t.id);
}

/* ---------- Heróis ---------- */
function stepHero(h, dt) {
  for (const k of ['cd', 'atk', 'roll', 'rcd', 'inv', 'hurt', 'comboT']) h[k] = Math.max(0, h[k] - dt);
  if (h.hp <= 0) { h.down -= dt; if (h.down <= 0) { h.hp = Math.round(h.max * .4); h.inv = 2; h.x = G.lead.x - .8; h.z = G.lead.z; move(h, 0, 0); burst(h.x, h.y + 1, h.z, 18, 0xffd97a, 3, 6); sfx('cura'); } return; }
  if (h.hit > 0 && (h.hit -= dt) <= 0) swordHit(h);
  let mx = 0, mz = 0; const sp = 5.3 * st.vel, c = Math.cos(G.yaw), s = Math.sin(G.yaw);
  if (h === G.lead) {
    const a = ui.axis(); mx = a.x * c + a.y * s; mz = -a.x * s + a.y * c;
    if (input.held.has('atacar')) attack(h);
  } else {
    const L = G.lead, d = dist(h, L), e = nearest(L, E, 8); let tx = null, tz, stopAt = 1.7;
    if (d > 20) { h.x = L.x - L.fx; h.z = L.z - L.fz; move(h, 0, 0); }
    // foge das marcas vermelhas no chão
    const m = marks.find(k => k.dmg && dist(k, h) < k.r + .5);
    if (m) { const k = dist(m, h) || 1; mx = (h.x - m.x) / k; mz = (h.z - m.z) / k; }
    else if (e && d < 11) {
      const de = dist(h, e) || 1;
      if (h === luma) { if (de < 3.6) { mx = (h.x - e.x) / de; mz = (h.z - e.z) / de; } else if (de > 7) { tx = e.x; tz = e.z; stopAt = 6; } if (h.cd <= 0 && de < 9) { attack(h); h.cd = 1.05; } }
      else { tx = e.x; tz = e.z; stopAt = 1.5 + e.r; if (de < 2 + e.r && h.cd <= 0) { attack(h); h.cd += .4; } }
    } else { tx = L.x - L.fx * 1.2 + L.fz * .7; tz = L.z - L.fz * 1.2 - L.fx * .7; stopAt = h.walk ? .4 : 1.1; }
    if (tx !== null) { const k = Math.hypot(tx - h.x, tz - h.z); if (k > stopAt) { const f = Math.min(1.1, .5 + k * .25); mx = (tx - h.x) / k * f; mz = (tz - h.z) / k * f; } }
  }
  const len = Math.hypot(mx, mz), ox = h.x, oz = h.z;
  if (h.roll > 0) move(h, h.rx * 12.5 * dt, h.rz * 12.5 * dt);
  else {
    const slow = h.atk > 0 ? .3 : 1; if (len > .08) { if (h.atk <= 0) { h.fx = mx / len; h.fz = mz / len; } move(h, mx * sp * slow * dt, mz * sp * slow * dt); }
    move(h, h.kx * dt, h.kz * dt);
  }
  h.kx *= Math.exp(-9 * dt); h.kz *= Math.exp(-9 * dt);
  if (h !== G.lead && len > .3 && Math.hypot(h.x - ox, h.z - oz) < sp * dt * .2) { if ((h.stuck += dt) > 1.6 && dist(h, G.lead) > 3) { h.x = G.lead.x; h.z = G.lead.z; h.stuck = 0; } } else h.stuck = 0;
  if (!G.S.lit.includes('mae') && G.S.lit.length < 3) { const p = POI.mae, d = dist(h, p); if (d < 14.7) { h.x = p.x + (h.x - p.x) / d * 14.7; h.z = p.z + (h.z - p.z) / d * 14.7; if (h === G.lead && !(G.warn > G.time)) { G.warn = G.time + 6; toast('Uma barreira de sombra. Acenda os três faróis primeiro.'); } } }
  h.walk = len > .1 && h.roll <= 0 ? (h.walk || .01) + dt * len : 0; if (h.walk && h === G.lead && Math.floor(h.walk * 5) !== h.pst) { h.pst = Math.floor(h.walk * 5); burst(h.x, h.y + .1, h.z, 1, 0xe8d8b0, .8, 1.2, .1); }
}
function drawHero(h, dt) {
  h.y = lerp(h.y, heightAt(h.x, h.z), 1 - Math.exp(-22 * dt)); const [row, flip] = facing(h); let f = POSE.idle + (Math.floor(G.time * 2.2) % 2), roll = 0, lift = h === luma ? .12 + Math.sin(G.time * 3) * .06 : 0;
  if (h.hp <= 0) { roll = 1.45; f = POSE.hurt; } else if (h.roll > 0) { const k = 1 - h.roll / .34; roll = -(flip ? -1 : 1) * k * 6.283; lift = Math.sin(k * 3.14) * .5; f = POSE.walk; }
  else if (h.hurt > 0) f = POSE.hurt; else if (h.atk > 0) f = POSE.atk + Math.min(2, Math.floor((1 - h.atk / h.atkMax) * 3.4)); else if (h.walk) f = POSE.walk + Math.floor(h.walk * 9) % 4;
  h.a.frame(row * 10 + f, flip); h.a.place(h.x, h.y, h.z, lift, roll); h.a.show(!(h.inv > 0 && h.hurt <= 0 && h.roll <= 0 && h.hp > 0 && Math.floor(G.time * 16) % 2)); h.a.tint(h.hurt > 0 ? 0xff5040 : 0xffffff, h.hurt > 0 ? .5 : .05 + G.world.night * (h === luma ? .3 : .04));
}

/* ---------- Inimigos ---------- */
function stepEnemy(e, dt) {
  const d = e.def; e.t += dt; e.hurt = Math.max(0, e.hurt - dt); move(e, e.kx * dt, e.kz * dt, e.r); e.kx *= Math.exp(-8 * dt); e.kz *= Math.exp(-8 * dt);
  if (e.gelo > 0) { e.gelo -= dt; return; }
  const h = nearest(e, alive(), 99); if (!h) return; const dx = h.x - e.x, dz = h.z - e.z, D = Math.hypot(dx, dz) || 1; e.cd -= dt; e.stT -= dt; let mx = 0, mz = 0;
  if (e.chefe) return stepBoss(e, h, dx / D, dz / D, D, dt);
  const see = D < 9.5 || (e.aggro && D < 18); if (D > 22) e.aggro = false;
  if (e.st === 'mira') {
    if (e.stT <= 0) {
      if (d.tipo === 'tiro') { shoot(e, e.y + d.alt * .55, dx, dz, 8.5, d.atk * e.esc, d.cor, false, { life: 1.9 }); sfx('raio'); e.st = 'livre'; e.cd = rand(1.6, 2.6); }
      else { e.st = 'bote'; e.stT = .3; e.bx = dx / D; e.bz = dz / D; }
    }
  } else if (e.st === 'bote') { move(e, e.bx * 11 * dt, e.bz * 11 * dt, e.r); if (D < 1.15) hitHero(h, d.atk * e.esc, e); if (e.stT <= 0) { e.st = 'livre'; e.cd = rand(1.2, 2.2); } }
  else if (see) {
    const want = d.tipo === 'tiro' ? 6 : 1.9; if (D > want + .4) { mx = dx / D; mz = dz / D; } else if (d.tipo === 'tiro' && D < 3.6) { mx = -dx / D; mz = -dz / D; }
    if (e.cd <= 0 && D < (d.tipo === 'tiro' ? 8.5 : 3)) { e.st = 'mira'; e.stT = d.tipo === 'tiro' ? .55 : .42; burst(e.x, e.y + d.alt + .2, e.z, 4, 0xff5a4a, 1, 2, .16); }
  } else { if ((e.wander -= dt) < 0) { e.wander = rand(1.5, 4); const a = Math.random() * 6.283, go = Math.random() < .55; e.wx = go ? Math.cos(a) * .35 : 0; e.wz = go ? Math.sin(a) * .35 : 0; if (Math.hypot(e.x - e.hx, e.z - e.hz) > 6) { const k = Math.hypot(e.hx - e.x, e.hz - e.z); e.wx = (e.hx - e.x) / k * .5; e.wz = (e.hz - e.z) / k * .5; } } mx = e.wx; mz = e.wz; }
  for (const o of E) if (o !== e) { const q = dist(o, e); if (q < 1.1 && q > .01) { mx += (e.x - o.x) / q * .7; mz += (e.z - o.z) / q * .7; } }
  if (Math.hypot(e.x, e.z) < 20.5) { const k = Math.hypot(e.x, e.z) || 1; mx = e.x / k; mz = e.z / k; } // a vila é segura
  move(e, mx * d.vel * dt, mz * d.vel * dt, e.r);
  const face = see ? [dx, dz] : [mx, mz], sd = face[0] * Math.cos(G.yaw) - face[1] * Math.sin(G.yaw); if (Math.abs(sd) > .1) e.fx = sd;
}
function stepBoss(e, h, ux, uz, D, dt) {
  const d = e.def, raiva = e.hp < e.max * .45, at = d.atk * e.esc, p = POI[e.id]; e.fx = ux * Math.cos(G.yaw) - uz * Math.sin(G.yaw);
  if (raiva && !e.raiva) { e.raiva = true; toast(`${d.nome.split(',')[0]} está em fúria!`); shake = .7; sfx('pancada'); wave(e.x, e.y, e.z, 7, d.cor); for (const k of [-1, 1]) { const m = spawn(d.cria, e.x + k * 3.5, e.z + 2); m.cria = m.aggro = true; } }
  if (e.st === 'golpe') {
    if (e.golpe === 'investida' && e.stT < .3 && e.stT > 0) { move(e, e.bx * dt / .3, e.bz * dt / .3, 1); burst(e.x, e.y + .3, e.z, 2, 0xe8d8b0, 3, 3, .2); }
    if (e.stT <= 0) { e.st = 'livre'; e.cd = rand(1, 1.8) * (raiva ? .6 : 1); } return;
  }
  if (e.st === 'leque') { if (e.stT <= 0) { const n = raiva ? 14 : 10, o = Math.random() * 6.283; for (let i = 0; i < n; i++) { const a = o + i / n * 6.283; shoot(e, e.y + 1, Math.cos(a), Math.sin(a), 6.5, at * .8, d.cor, false, { life: 2.4, big: 1.3 }); } sfx('raio'); shake = .25; if (--e.ondas > 0) e.stT = .6; else { e.st = 'livre'; e.cd = rand(1.2, 2); } } return; }
  if (e.cd <= 0) {
    let g; do g = d.golpes[Math.floor(Math.random() * d.golpes.length)]; while (g === e.golpe); if (g === 'pisao' && D > 6) g = d.golpes.find(x => x !== 'pisao'); e.golpe = g; const v = raiva ? .8 : 1;
    if (g === 'pisao') { mark(e.x, e.z, 4.6, .95 * v, at * 1.2); e.st = 'golpe'; e.stT = 1.05 * v; }
    if (g === 'chuva') { for (const q of alive()) mark(q.x, q.z, 2, 1.1 * v, at); for (let i = 0; i < (raiva ? 7 : 4); i++) mark(h.x + rand(-6, 6), h.z + rand(-6, 6), 1.9, rand(1.1, 1.8) * v, at); e.st = 'golpe'; e.stT = 1.3; }
    if (g === 'investida') { const l = Math.min(D + 1.5, 11); e.bx = ux * l; e.bz = uz * l; mark(e.x + e.bx, e.z + e.bz, 3, .95, at * 1.2); e.st = 'golpe'; e.stT = 1.05; }
    if (g === 'leque') { e.st = 'leque'; e.stT = .6; e.ondas = raiva ? 3 : 2; burst(e.x, e.y + d.alt * .6, e.z, 16, d.cor, 3, 4, .22); }
    return;
  }
  // contorna a torre em vez de empurrar a parede
  const tR = (e.id === 'mae' ? 2.5 : 1.7) + 3.4, px = e.x - p.x, pz = e.z - p.z, pd = Math.hypot(px, pz) || 1;
  if (pd < tR && (px * ux + pz * uz) / pd < -.25) { const s = px * uz - pz * ux > 0 ? 1 : -1; ux = -pz / pd * s + px / pd * .15; uz = px / pd * s + pz / pd * .15; }
  if (D > 2.8) move(e, ux * d.vel * dt * (raiva ? 1.3 : 1), uz * d.vel * dt * (raiva ? 1.3 : 1), 1); else if (D < 1.7) hitHero(h, at * .6, e);
  const o = dist(e, p); if (o > p.r - 1) { e.x = p.x + (e.x - p.x) / o * (p.r - 1); e.z = p.z + (e.z - p.z) / o * (p.r - 1); }
}
function drawEnemy(e, dt) {
  e.y = lerp(e.y, heightAt(e.x, e.z), 1 - Math.exp(-20 * dt)); const hop = e.id.startsWith('gosma'), f = e.st === 'mira' ? 1 : e.st === 'bote' || e.st === 'leque' || (e.st === 'golpe' && e.stT > .2) ? 3 : Math.floor(e.t * 5) % 3;
  e.a.frame(f, e.fx < 0); e.a.place(e.x + (e.st === 'mira' ? Math.sin(e.t * 60) * .05 : 0), e.y, e.z, e.lift + (e.lift ? Math.sin(e.t * 2.4) * .15 : 0) + (hop ? Math.abs(Math.sin(e.t * 5)) * .25 : 0) + (e.st === 'bote' ? Math.sin(clamp(e.stT / .3) * 3.14) * .5 : 0));
  if (e.gelo > 0) e.a.tint(0x4fb8ff, .55); else if (e.hurt > 0) e.a.tint(0xffffff, .85); else if (e.st === 'mira' && Math.floor(e.t * 14) % 2) e.a.tint(0xff4030, .45); else e.a.tint(0xffffff, .05 + (e.lift ? .25 : 0));
}
let nightT = 5;
function populate(dt) {
  const L = G.lead;
  for (const c of camps) {
    const d = dist(c, L); if (!c.alive) { c.cd -= dt; if (!G.boss && c.cd <= 0 && d < 36 && d > 21) { c.alive = true; const b = biomeName(c.x, c.z), T = { campo: ['gosma', 'gosma', 'lobo'], floresta: ['cogumelo', 'lobo', 'gosma'], deserto: ['escorpiao', 'gosmaAreia', 'escorpiao'], neve: ['diabrete', 'loboNeve', 'loboNeve'] }[b]; for (let i = 0; i < c.n; i++) { const x = c.x + rand(-2, 2), z = c.z + rand(-2, 2); if (walkable(x, z)) spawn(T[Math.floor((c.r * 7 + i) % 3)], x, z, c); } if (!E.some(e => e.camp === c)) { c.alive = false; c.cd = 999; } } }
    else if (d > 48) { E.filter(e => e.camp === c).forEach(removeEnemy); c.alive = false; c.cd = 0; }
  }
  if (G.world.night > .75) { if ((nightT -= dt) < 0) { nightT = 7; if (!G.boss && Math.hypot(L.x, L.z) > 23 && E.filter(e => e.id === 'espectro').length < 3) { const a = Math.random() * 6.283, x = L.x + Math.cos(a) * 11, z = L.z + Math.sin(a) * 11; if (walkable(x, z) && Math.hypot(x, z) > 22) { const e = spawn('espectro', x, z); e.aggro = true; burst(x, e.y + 1, z, 16, 0x7a5ad0); } } } }
  else if (G.world.night < .4) E.filter(e => e.id === 'espectro' && !e.cria).forEach(e => { burst(e.x, e.y + 1, e.z, 12, 0x7a5ad0); removeEnemy(e); });
  E.filter(e => e.id === 'espectro' && !e.cria && dist(e, L) > 30).forEach(removeEnemy);
  // guardiões
  if (G.boss) { if (dist(L, POI[G.boss.id]) > 23) { E.filter(e => e.cria).forEach(removeEnemy); removeEnemy(G.boss); toast('O guardião voltou ao seu posto'); } }
  else for (const k in CHEFES) if (!G.S.boss.includes(k) && dist(L, POI[k]) < 10.5 && (k !== 'mae' || G.S.lit.length >= 3)) {
    const p = POI[k], s = L.z > p.z ? -1 : 1; for (const e of [...E]) { if (e.camp) { e.camp.alive = false; e.camp.cd = 60; } removeEnemy(e); }
    G.boss = spawn(k, p.x + 1, p.z + s * 6.5, null, CHEFES[k]); G.boss.cd = 1.6; toast(CHEFES[k].nome, true); sfx('pancada'); shake = .8; burst(G.boss.x, G.boss.y + 1, G.boss.z, 40, CHEFES[k].cor, 7, 7, .25); break;
  }
}
function stepShots(dt) {
  for (let i = shots.length - 1; i >= 0; i--) {
    const s = shots[i]; s.t -= dt; s.x += s.vx * dt; s.z += s.vz * dt; s.y = Math.max(s.y - dt * .3, heightAt(s.x, s.z) + .6); s.g.position.set(s.x, s.y, s.z); s.g.children[0].rotation.y += dt * 9; let end = s.t <= 0;
    if (!end) for (const o of s.mine ? E : alive()) if (dist(s, o) < (s.mine ? o.r + .45 : .6)) {
      if (s.mine) { if (!s.area) hitEnemy(o, s.dmg, s, 3, '#fff0a0'); end = true; } else if (o.roll <= 0) { hitHero(o, s.dmg, s); end = true; } break;
    }
    if (end) {
      if (s.area && s.dmg) { wave(s.x, heightAt(s.x, s.z), s.z, s.area, 0xff8a4c); burst(s.x, s.y, s.z, 34, 0xff8a4c, 7, 6, .2); burst(s.x, s.y, s.z, 12, 0xffe08a, 4, 7, .2); shake = Math.max(shake, .35); for (const e of [...E]) if (dist(e, s) < s.area + e.r) hitEnemy(e, s.dmg, s, 9, '#ff9a5a'); sfx('fogo'); } else burst(s.x, s.y, s.z, 4, s.cor, 2, 2);
      scene.remove(s.g); s.g.children[1].material.dispose(); shots.splice(i, 1);
    }
  }
  for (let i = marks.length - 1; i >= 0; i--) {
    const m = marks[i]; m.t += dt; m.b.scale.setScalar(Math.max(.01, m.r * clamp(m.t / m.dur)));
    if (m.t >= m.dur) { if (m.dmg) { for (const h of alive()) if (dist(h, m) < m.r) hitHero(h, m.dmg, m); burst(m.x, m.g.position.y, m.z, 20, 0xd8c0a0, m.r * 2, 6, .2); wave(m.x, m.g.position.y, m.z, m.r, 0xffe0b0, .3); shake = Math.max(shake, .35); sfx('pancada'); } scene.remove(m.g); m.g.children.forEach(c => c.material.dispose()); marks.splice(i, 1); }
  }
}

/* ---------- Laço ---------- */
const focus = new THREE.Vector3(), look = new THREE.Vector3();
function tickThings(dt) {
  G.near = null; let best = 99;
  for (const t of things) {
    if (t.cd > 0) t.cd -= dt; const d = dist(t, G.lead), vis = d < 45;
    if (t.kind === 'galinha') { const on = !G.S.gal.includes(t.id) && vis; t.a.show(on); if (on) { const a = Math.floor(G.time * .4 + t.id) * 2.4, w = Math.sin(a * 7) > 0; if (w) { t.x = lerp(t.x, t.ox + Math.cos(a) * 1.8, dt); t.z = lerp(t.z, t.oz + Math.sin(a) * 1.8, dt); t.y = heightAt(t.x, t.z); } t.a.frame(Math.floor(G.time * (w ? 8 : 2)) % 2, Math.cos(a) < 0); t.a.place(t.x, t.y, t.z, w ? Math.abs(Math.sin(G.time * 12)) * .12 : 0); } }
    else if (t.kind === 'bau') { const o = G.S.baus.includes(t.id); t.a.show(vis && !o); t.b.show(vis && o); if (vis) (o ? t.b : t.a).place(t.x, t.y, t.z); }
    else if (t.a) { t.a.show(vis && t.cd <= 0); if (vis) t.a.place(t.x, t.y, t.z); }
    if (d < t.r && d < best && usable(t)) { best = d; G.near = t; }
  }
  for (const n of G.npcs) { const d = dist(n, G.lead); if (d < 5 && G.mode === 'jogo') { n.fx = (G.lead.x - n.x) / d; n.fz = (G.lead.z - n.z) / d; } const [r, f] = facing(n); n.a.frame(r * 10 + Math.floor(G.time * 1.6 + n.x) % 2, f); n.a.place(n.x, n.y, n.z); }
}
function act(a) {
  const L = G.lead;
  if (a === 'menu') ui.openMenu(); else if (a === 'mapa') ui.openMenu('mapa'); else if (a === 'atacar') attack(L); else if (a === 'pocao') drink(); else if (a[0] === 'm') cast(+a[1]);
  else if (a === 'usar') { if (G.near) use(G.near); }
  else if (a === 'trocar') { const o = G.heroes.find(h => h !== L); if (o.hp > 0) { G.lead = o; sfx('clique'); wave(o.x, o.y, o.z, 1.3, o === luma ? 0x8fe3cf : 0xff7a4f, .35); } else toast('Seu par ainda está caído'); }
  else if (a === 'rolar' && L.rcd <= 0) { const i = ui.axis(), c = Math.cos(G.yaw), s = Math.sin(G.yaw); let x = i.x * c + i.y * s, z = -i.x * s + i.y * c; const d = Math.hypot(x, z); if (d > .1) { x /= d; z /= d; } else { x = L.fx; z = L.fz; } Object.assign(L, { roll: .34, rcd: .62, rx: x, rz: z, fx: x, fz: z, atk: 0, hit: 0 }); burst(L.x, L.y + .2, L.z, 8, 0xe8d8b0, 3, 2); sfx('rolar'); }
}
let last = 0, saveT = 0, hudT = 0, slow = 0;
function frame(now) {
  requestAnimationFrame(frame); let dt = Math.min(.05, (now - last) / 1000 || .016); const real = dt; last = now;
  const play = G.mode === 'jogo', paused = ui.busy(), press = input.press.splice(0);
  G.time += real; G.yaw += input.yaw; input.yaw = 0; if (input.held.has('KeyZ')) G.yaw += real * 2; if (input.held.has('KeyX')) G.yaw -= real * 2;
  if (stop > 0) { stop -= real; dt = 0; }
  if (play && paused) { if (press.includes('menu') && !$('#painel').hidden) ui.closeMenu(); }
  if (play && !paused) {
    for (const a of press) { act(a); if (ui.busy()) break; }
    G.S.hora = (G.S.hora + dt / 420) % 1; G.mp = Math.min(G.maxMp, G.mp + dt * 2.6); for (let i = 0; i < 4; i++) G.cds[i] = Math.max(0, G.cds[i] - dt);
    if (dt) { for (const h of G.heroes) stepHero(h, dt); for (const e of [...E]) if (e.hp > 0) stepEnemy(e, dt); stepShots(dt); populate(dt); }
    if ((saveT += real) > 12) { saveT = 0; G.save(); }
  }
  if (!paused) { tickParts(dt); for (let i = fx.length - 1; i >= 0; i--) { const f = fx[i]; f.t += dt; const k = Math.min(1, f.t / f.dur); if (dt || !f.t) f.tick(k); if (k >= 1) { scene.remove(f.mesh); f.mesh.traverse(m => m.material?.dispose()); fx.splice(i, 1); } } }
  for (const h of G.heroes) drawHero(h, real); for (const e of E) drawEnemy(e, real); tickThings(paused ? 0 : dt);

  // câmera
  const L = G.lead, title = G.mode === 'titulo'; if (title) G.yaw = .35 + Math.sin(G.time * .12) * .3;
  const k = 1 - Math.exp(-7 * real); focus.x = lerp(focus.x, L.x + (title ? 0 : L.fx * .5), k); focus.y = lerp(focus.y, L.y, k); focus.z = lerp(focus.z, L.z + (title ? 0 : L.fz * .5), k);
  const D = (title ? 21 : G.boss ? 21 : 18) * (1 + input.zoom) * (W < HH ? 1.02 : 1), pit = title ? .4 : .6; G.D = lerp(G.D || D, D, 1 - Math.exp(-2.5 * real));
  shake = Math.max(0, shake - real * 2.4); const q = shake * shake * .5; hurtK = Math.max(0, hurtK - real * 2.5); post.uniforms.hurt.value = hurtK;
  camera.position.set(focus.x + Math.sin(G.yaw) * Math.cos(pit) * G.D + rand(-q, q), focus.y + 1 + Math.sin(pit) * G.D + rand(-q, q), focus.z + Math.cos(G.yaw) * Math.cos(pit) * G.D); camera.position.y = Math.max(camera.position.y, heightAt(camera.position.x, camera.position.z) + 1.5);
  camera.lookAt(look.set(focus.x, focus.y + (title ? 2.4 : 1), focus.z)); camera.updateMatrixWorld();
  U.uYaw.value = G.yaw; U.uUp.value.set(0, 1, 0).applyQuaternion(camera.quaternion); U.uP.value.set(L.x, L.y + 1, L.z).applyMatrix4(camera.matrixWorldInverse); U.uPush.value.set(L.x, L.y, L.z);
  const bio = biomeName(focus.x, focus.z); G.world.update(real, G.time, title ? .735 : G.S.hora, focus, bio);
  setMood(title ? 'titulo' : G.boss ? 'chefe' : bio, !!G.boss); tickMusic();
  ui.tickNumbers(real, project); if (play && (hudT += real) > .07) { hudT = 0; ui.tickHud(); }
  renderer.setRenderTarget(rt); renderer.render(scene, camera); renderer.setRenderTarget(null); renderer.render(postScene, postCam);

  // se o aparelho não acompanhar, liga o modo leve sozinho
  if (play && !paused && !G.S.opt.leve && !document.hidden) { slow = real > .042 ? slow + real : Math.max(0, slow - real * .5); if (slow > 6) { G.setOpt('leve', true); toast('Gráficos leves ligados. Mude em Ajustes.'); } }
}

/* ---------- Início ---------- */
function begin(fresh) {
  if (fresh) { const opt = G.S.opt; G.S = { ...novo(), opt }; }
  const { S } = G; startAudio(); setSound(S.opt.som); for (const k of S.lit) G.world.setLit(k); G.world.barrier.visible = S.lit.length < 3;
  G.refresh(); G.heal(); G.yaw = .35; warp(S.x, S.z); G.mode = 'jogo'; $('#titulo').hidden = true; ui.showHud(true); applyQuality(); input.press.length = 0; ui.tickHud(); G.save(); if (!S.q.intro) story.intro(G);
}
ui.setupInput(); ui.initUI(G); G.refresh(); G.heal(); warp(1.2, 3.2); nilo.fz = luma.fz = 1; applyQuality();
addEventListener('resize', resize); document.addEventListener('visibilitychange', () => { if (document.hidden) G.save(); }); addEventListener('pagehide', G.save);
const tem = !!load(); $('#carregando').hidden = true; $('#titulo nav').hidden = false; $('#continuar').hidden = !tem;
$('#continuar').onclick = () => begin(false);
let sure = false; $('#nova').onclick = e => { if (tem && !sure) { sure = true; e.target.textContent = 'Apagar jogo salvo e começar?'; return; } begin(true); };
if (!tem) $('#nova').classList.add('forte');
requestAnimationFrame(frame);
