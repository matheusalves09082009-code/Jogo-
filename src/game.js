// Núcleo: laço principal, câmera, combate, inimigos e salvamento.
import * as THREE from '../vendor/three.module.min.js';
import { clamp, lerp, dist, rng, hash } from './util.js';
import { initBaker } from './bake.js';
import { getSheet, useSheet, trimSheets, setGear } from './sprites.js';
import { createWorld, POI, LOCAIS, U, HALF, TAM, heightAt, biomeName, move, walkable } from './world.js';
import { EQUIP, ITENS, INIMIGOS, CHEFES, MAGIAS, HEROIS, ESTILOS, BANDOS, HABITAT, TESOUROS, ESPECIES, xpPara } from './data.js';
import { createFauna } from './fauna.js';
import * as ui from './ui.js';
import * as story from './story.js';
import { startAudio, setSound, setMood, sfx, tickMusic } from './audio.js';

const { toast, input } = ui, SAVE = 'ilha-dos-farois-2', $ = s => document.querySelector(s);
const rand = (a, b) => a + Math.random() * (b - a);

/* ---------- Salvamento ---------- */
const novo = () => ({
  lv: 1, xp: 0, pts: 0, forca: 1, luz: 1, vigor: 1, moeda: 10, inv: { erva: 0, ferro: 0, pele: 0, carne: 0, pocao: 1 }, herois: ['nilo', 'luma'],
  bag: ['treino', 'lampiao', 'caca', 'rachado', 'tunica'], arma: { nilo: 'treino', luma: 'lampiao', kaira: 'caca', dorn: 'rachado' }, equip: { roupa: 'tunica', amuleto: null }, forja: 0,
  lit: [], boss: [], baus: [], gal: [], locais: [], especies: [], espectros: 0, contrato: null, vis: '0'.repeat(576), q: { intro: 0, baku: 0, tina: 0, olavo: 0, voss: 0, celene: 0 }, hora: .3, x: 1.6, z: 6.4, opt: { som: true, leve: false },
});
function merge(d) { const n = novo(), s = { ...n, ...d }; for (const k of ['inv', 'arma', 'equip', 'q', 'opt']) s[k] = { ...n[k], ...d[k] }; return s; }
function load() {
  try {
    const d = JSON.parse(localStorage.getItem(SAVE)); if (d) return merge(d);
    // Save da primeira versão: guarda o progresso, volta para a vila do mapa novo.
    const v = JSON.parse(localStorage.getItem('ilha-dos-farois-1')); if (!v) return null; const n = novo(), s = {}; for (const k of ['lv', 'xp', 'pts', 'forca', 'luz', 'vigor', 'moeda', 'forja', 'lit', 'boss', 'gal', 'espectros', 'q', 'hora', 'opt']) if (v[k] != null) s[k] = v[k];
    s.inv = {}; for (const k in n.inv) if (v.inv?.[k]) s.inv[k] = v.inv[k]; s.bag = [...new Set([...n.bag, ...(v.bag || []).filter(i => EQUIP[i])])]; const e = v.equip || {}; if (EQUIP[e.arma]?.tipo === 'espada') s.arma = { nilo: e.arma }; s.equip = {}; if (EQUIP[e.roupa]?.tipo === 'roupa') s.equip.roupa = e.roupa; if (EQUIP[e.amuleto]?.tipo === 'amuleto') s.equip.amuleto = e.amuleto; return merge(s);
  } catch { return null; }
}

/* ---------- Renderização ---------- */
const renderer = new THREE.WebGLRenderer({ canvas: $('#tela'), antialias: false, powerPreference: 'high-performance' });
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.info.autoReset = false;
const NEAR = 1, FAR = 240, scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(34, 1, NEAR, FAR), hdr = { type: THREE.HalfFloatType, depthBuffer: false };
const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, magFilter: THREE.NearestFilter, minFilter: THREE.NearestFilter, depthTexture: new THREE.DepthTexture(4, 4) }), b1 = new THREE.WebGLRenderTarget(4, 4, hdr), b2 = new THREE.WebGLRenderTarget(4, 4, hdr);
const QV = 'varying vec2 u; void main(){ u=uv; gl_Position=vec4(position.xy,0.,1.); }', quad = (uniforms, fragmentShader) => new THREE.ShaderMaterial({ uniforms, fragmentShader, vertexShader: QV, depthTest: false, depthWrite: false });
const bright = quad({ c: { value: rt.texture }, px: { value: new THREE.Vector2() } }, 'varying vec2 u; uniform sampler2D c; uniform vec2 px; void main(){ vec3 s=vec3(0.); for(int i=0;i<4;i++){ vec2 o=vec2(i%2==0?-1.:1.,i<2?-1.:1.); vec3 k=min(texture2D(c,u+o*px).rgb,vec3(6.)); float l=max(k.r,max(k.g,k.b)); s+=k*smoothstep(.95,1.9,l); } gl_FragColor=vec4(s*.25,1.); }');
const blur = quad({ c: { value: null }, d: { value: new THREE.Vector2() } }, 'varying vec2 u; uniform sampler2D c; uniform vec2 d; void main(){ vec3 s=texture2D(c,u).rgb*.2; s+=(texture2D(c,u+d*1.4).rgb+texture2D(c,u-d*1.4).rgb)*.24; s+=(texture2D(c,u+d*3.3).rgb+texture2D(c,u-d*3.3).rgb)*.12; s+=(texture2D(c,u+d*5.2).rgb+texture2D(c,u-d*5.2).rgb)*.04; gl_FragColor=vec4(s,1.); }');
const post = quad({ c: { value: rt.texture }, d: { value: rt.depthTexture }, g: { value: b1.texture }, px: { value: new THREE.Vector2() }, hurt: { value: 0 }, ao: { value: 1 }, tom: { value: new THREE.Color(1, 1, 1) }, uTime: U.uTime }, `
  varying vec2 u; uniform sampler2D c,d,g; uniform vec2 px; uniform float hurt,ao,uTime; uniform vec3 tom;
  float z(vec2 p){ float v=texture2D(d,p).r; return ${NEAR * FAR}./(${FAR}.-v*${FAR - NEAR}.); }
  float h(vec2 p){ return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5); }
  void main(){
    vec3 k=texture2D(c,u).rgb; float m=z(u), far=1.-smoothstep(28.,60.,m);
    float e=max(max(z(u+vec2(px.x,0.)),z(u-vec2(px.x,0.))),max(z(u+vec2(0.,px.y)),z(u-vec2(0.,px.y))))-m; k*=1.-.34*smoothstep(1.,1.8,e)*far;
    if(ao>.5&&m<60.){ float o=0., r=h(gl_FragCoord.xy)*6.28, R=14./m; for(int i=0;i<8;i++){ float a=r+float(i)*2.4, q=R*(.25+float(i)*.11); float w=m-z(u+vec2(cos(a),sin(a))*q*px*22.); o+=smoothstep(.08,.5,w)*(1.-smoothstep(.9,2.2,w)); } k*=1.-smoothstep(.12,1.,o/8.)*.75*far; }
    k+=texture2D(g,u).rgb*.55; k*=tom; k=k*(2.2*k+.06)/(k*(2.0*k+.62)+.14);
    float l=dot(k,vec3(.3,.59,.11)); k=mix(vec3(l),k,.98); k=mix(k,k*vec3(.86,.98,1.1),(1.-smoothstep(.0,.35,l))*.55); k*=mix(vec3(1.),vec3(1.03,1.,.96),smoothstep(.4,.9,l));
    vec2 q=u-.5; float v=dot(q,q); k*=1.-v*.7; k=mix(k,vec3(.45,.02,.02),hurt*v*1.8); k*=1.+(h(gl_FragCoord.xy+uTime)-.5)*.07;
    gl_FragColor=vec4(max(k,0.),1.);
    #include <colorspace_fragment>
  }`);
const quadMesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), post), quadScene = new THREE.Scene(), quadCam = new THREE.Camera(); quadMesh.frustumCulled = false; quadScene.add(quadMesh);
const pass = (mat, to) => { quadMesh.material = mat; renderer.setRenderTarget(to); renderer.render(quadScene, quadCam); };
let W = 1, HH = 1;
function resize() {
  W = innerWidth; HH = innerHeight; const px = Math.max(1 / Math.min(2, devicePixelRatio || 1), Math.min(W, HH) / (G.S.opt.leve ? 290 : 420)), w = Math.max(2, Math.round(W / px)), h = Math.max(2, Math.round(HH / px));
  renderer.setPixelRatio(1); renderer.setSize(w, h, false); rt.setSize(w, h); const bw = Math.max(2, w >> 2), bh = Math.max(2, h >> 2); b1.setSize(bw, bh); b2.setSize(bw, bh); post.uniforms.px.value.set(1 / w, 1 / h); bright.uniforms.px.value.set(1 / w, 1 / h); G.bw = 1 / bw; G.bh = 1 / bh;
  camera.aspect = W / HH; camera.fov = W < HH ? 46 : 34; camera.updateProjectionMatrix();
}
function render() {
  renderer.info.reset(); renderer.setRenderTarget(rt); renderer.render(scene, camera); pass(bright, b1); blur.uniforms.c.value = b1.texture; blur.uniforms.d.value.set(G.bw, 0); pass(blur, b2); blur.uniforms.c.value = b2.texture; blur.uniforms.d.value.set(0, G.bh); pass(blur, b1); post.uniforms.ao.value = G.S.opt.leve ? 0 : 1; pass(post, null);
}
const v = new THREE.Vector3();
const project = (x, y, z) => { v.set(x, y, z).project(camera); return { x: (v.x + 1) / 2 * W, y: (1 - v.y) / 2 * HH }; };

/* ---------- Personagens: sprite com relevo, iluminado pelo mundo ---------- */
const uSunA = { value: 0 }, planeGeo = new THREE.PlaneGeometry(1, 1), blobGeo = new THREE.CircleGeometry(1, 14).rotateX(-Math.PI / 2), blobMat = new THREE.MeshBasicMaterial({ color: 0x05070c, transparent: true, opacity: .34, depthWrite: false });
const UVV = 'varying vec2 vC; uniform vec4 uR; uniform float uF;', UVS = 'vC=uR.xy+vec2(uF>0.?uv.x:1.-uv.x,uv.y)*uR.zw;';
class Actor {
  constructor(id, shadow = true) {
    this.u = { tM: { value: null }, tN: { value: null }, uR: { value: new THREE.Vector4() }, uF: { value: 1 }, uT: { value: new THREE.Vector4() } };
    const m = this.mat = new THREE.MeshLambertMaterial(), d = this.dep = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, this.u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + UVV).replace('#include <uv_vertex>', '#include <uv_vertex>\n' + UVS)
        .replace('#include <project_vertex>', '#include <project_vertex>\n { vec4 b=projectionMatrix*vec4(mvPosition.xyz*(1.-.75/length(mvPosition.xyz)),1.); gl_Position.z=b.z/b.w*gl_Position.w; }');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vC; uniform sampler2D tM,tN; uniform float uF; uniform vec4 uT; vec4 nT;')
        .replace('#include <map_fragment>', 'vec4 cT=texture2D(tM,vC); if(cT.a<.5) discard; nT=texture2D(tN,vC); diffuseColor.rgb=cT.rgb*cT.rgb*1.5;')
        .replace('#include <normal_fragment_begin>', 'vec3 normal=normalize((nT.xyz*2.-1.)*vec3(uF,1.,1.)); vec3 nonPerturbedNormal=normal;')
        .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=diffuseColor.rgb*(nT.a*1.7+.09)+uT.rgb*uT.a;');
    };
    m.customProgramCacheKey = () => 'ator'; this.mesh = new THREE.Mesh(planeGeo, m);
    d.onBeforeCompile = s => { Object.assign(s.uniforms, this.u, { uSunA }); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uSunA; ' + UVV).replace('#include <begin_vertex>', UVS + ' vec3 transformed=vec3(position.x*cos(uSunA),position.y,-position.x*sin(uSunA)*1.);'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vC; uniform sampler2D tM;').replace('#include <map_fragment>', 'if(texture2D(tM,vC).a<.5) discard;'); };
    d.customProgramCacheKey = () => 'sombra'; this.mesh.customDepthMaterial = d; this.mesh.castShadow = shadow; scene.add(this.mesh); if (shadow) { this.blob = new THREE.Mesh(blobGeo, blobMat); scene.add(this.blob); } this.sheet(id);
  }
  sheet(id) { const sh = getSheet(id); if (sh === this.sh) return; if (this.sh) useSheet(this.sh, -1); useSheet(sh, 1); this.sh = sh; this.u.tM.value = sh.tex; this.u.tN.value = sh.nrm; this.sw = sh.w * sh.scale; this.shh = sh.h * sh.scale; if (this.blob) this.blob.scale.setScalar(Math.min(1.5, this.sw * .15)); this.play('idle', 0, 0, false); }
  play(a, k, dir, flip) { const { map, cols, rows, total } = this.sh, m = map[a] || map.idle, i = dir * total + m.i + Math.min(m.n - 1, Math.floor(k * m.n)); this.u.uR.value.set(i % cols / cols, Math.floor(i / cols) / rows, 1 / cols, 1 / rows); this.u.uF.value = flip ? -1 : 1; }
  place(x, y, z, lift = 0) { const h = this.shh * G.stretch; this.mesh.position.set(x, y + lift + h * (.5 - this.sh.anchor), z); this.mesh.rotation.y = G.yaw; this.mesh.scale.set(this.sw, h, this.sw); if (this.blob) this.blob.position.set(x, y + .06, z); }
  tint(hex, k) { const c = tc.set(hex); this.u.uT.value.set(c.r, c.g, c.b, k); }
  show(on) { this.mesh.visible = on; if (this.blob) this.blob.visible = on; }
  kill() { scene.remove(this.mesh); if (this.blob) scene.remove(this.blob); this.mat.dispose(); this.dep.dispose(); useSheet(this.sh, -1); this.sh = null; }
}
const tc = new THREE.Color();
// Direção (0 = de frente … 4 = de costas) conforme o ângulo da câmera; o lado esquerdo é espelhado.
function facing(o) { const c = Math.cos(G.yaw), s = Math.sin(G.yaw), side = o.fx * c - o.fz * s, away = -o.fx * s - o.fz * c, a = Math.atan2(side, -away); return [Math.min(4, Math.round(Math.abs(a) / Math.PI * 4)), a < 0]; }

/* ---------- Efeitos ---------- */
const PN = 320, parts = Array.from({ length: PN }, () => ({ t: 0 })); let pi = 0;
const pMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial(), PN); pMesh.frustumCulled = false; scene.add(pMesh);
const mat4 = new THREE.Matrix4(), col = new THREE.Color();
for (let i = 0; i < PN; i++) { pMesh.setMatrixAt(i, mat4.makeScale(0, 0, 0)); pMesh.setColorAt(i, col.set(0xffffff)); }
function burst(x, y, z, n, cor, sp = 4, up = 3, size = .08, glow = 1) {
  for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, s = sp * (.3 + Math.random() * .7), p = parts[pi = (pi + 1) % PN]; Object.assign(p, { x, y, z, vx: Math.cos(a) * s, vz: Math.sin(a) * s, vy: up * (.4 + Math.random()), t: .3 + Math.random() * .4, s: size * (.6 + Math.random() * .8) }); pMesh.setColorAt(pi, col.set(cor).multiplyScalar(glow)); }
  pMesh.instanceColor.needsUpdate = true;
}
const dust = (x, y, z, n = 3, sp = 1.4) => burst(x, y + .1, z, n, { neve: 0xe8f0f4, deserto: 0xc8a878, cinzas: 0x4a4444, pantano: 0x55583c }[biomeName(x, z)] || 0x7d6a4c, sp, 1.4, .1);
function tickParts(dt) {
  parts.forEach((p, i) => { if (p.t <= 0) return; p.t -= dt; p.vy -= 11 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; const s = p.t > 0 ? p.s * Math.min(1, p.t * 4) : 0; pMesh.setMatrixAt(i, mat4.makeScale(s, s, s).setPosition(p.x, p.y, p.z)); }); pMesh.instanceMatrix.needsUpdate = true;
}
const flat = (geo, cor, op, add, k = 1) => new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: new THREE.Color(cor).multiplyScalar(k), transparent: true, opacity: op, depthWrite: false, side: THREE.DoubleSide, fog: false, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending }));
// Rastro de lâmina: fino na cauda, brilhante na ponta.
const slashMat = (cor, back) => new THREE.ShaderMaterial({ uniforms: { c: { value: new THREE.Color(cor) }, k: { value: 0 }, s: { value: back ? -1 : 1 } }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, vertexShader: 'varying vec2 q; void main(){ q=position.xz; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec2 q; uniform vec3 c; uniform float k,s; void main(){ float r=length(q), a=atan(-q.y,q.x)*s/1.35*.5+.5, head=1.25-k*1.5; float t=smoothstep(head+.75,head,a)*smoothstep(head-.14,head+.04,a); float w=mix(.97,.76,t); float e=smoothstep(w,w+.12,r)*(1.-smoothstep(.97,1.,r)); gl_FragColor=vec4(c*(1.+t),e*t*(1.-k*k)*.7); }' });
const arcGeo = new THREE.RingGeometry(.5, 1, 40, 1, -1.35, 2.7).rotateX(-Math.PI / 2), ringGeo = new THREE.RingGeometry(.9, 1, 40).rotateX(-Math.PI / 2), discGeo = new THREE.CircleGeometry(1, 36).rotateX(-Math.PI / 2), boxGeo = new THREE.BoxGeometry(1, 1, 1);
const fx = [], agenda = []; // efeitos {mesh, t, dur, tick} e golpes programados {t, fn}
const effect = (mesh, dur, tick) => { scene.add(mesh); fx.push({ mesh, t: 0, dur, tick }); }, later = (t, fn) => agenda.push({ t, fn });
function wave(x, y, z, r, cor, dur = .45) { const m = flat(ringGeo, cor, .8, true, 1.3); m.position.set(x, y + .18, z); effect(m, dur, k => { m.scale.setScalar(.3 + r * k); m.material.opacity = .8 * (1 - k); }); }
function flash(x, y, z, s, cor, dur = .25) { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: G.world.glowTex, color: cor, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); m.position.set(x, y, z); effect(m, dur, k => { m.scale.setScalar(s * (1 - k * .6)); m.material.opacity = 1 - k; }); }
const marks = [];
function mark(x, z, r, dur, dmg, cor = 0xd8261a) {
  const g = new THREE.Group(), a = flat(ringGeo, cor, .9, false, 1.3), b = flat(discGeo, cor, .34); g.add(a, b); g.position.set(x, heightAt(x, z) + .16, z); a.scale.setScalar(r); scene.add(g); marks.push({ g, b, x, z, r, t: 0, dur, dmg }); sfx('aviso');
}
const shots = [], octa = new THREE.OctahedronGeometry(.13), shotMats = {};
function shoot(from, y, dx, dz, sp, dmg, cor, mine, extra = {}) {
  const d = Math.hypot(dx, dz) || 1, g = new THREE.Group(), core = new THREE.Mesh(extra.flecha ? boxGeo : octa, shotMats[cor] ||= new THREE.MeshBasicMaterial({ color: new THREE.Color(cor).multiplyScalar(extra.flecha ? .8 : 1.8) }));
  const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: G.world.glowTex, color: cor, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); gl.scale.setScalar(extra.flecha ? .5 : 1.3); if (extra.flecha) { core.scale.set(.85, .035, .035); core.rotation.y = -Math.atan2(dz, dx); } g.add(core, gl); if (extra.big) g.scale.setScalar(extra.big); g.position.set(from.x, y, from.z); scene.add(g);
  shots.push({ g, x: from.x, y, z: from.z, vx: dx / d * sp, vz: dz / d * sp, t: extra.life || 1.4, dmg, mine, cor, ...extra });
}
let shake = 0, stop = 0, hurtK = 0;

/* ---------- Estado ---------- */
const G = window.jogo = {
  S: load() || novo(), yaw: .35, pit: .5, stretch: 1.14, mp: 50, maxMp: 50, cds: [0, 0, 0, 0], enemies: [], npcs: [], heroes: [], medalhas: [], boss: null, near: null, mode: 'titulo', time: 0, buff: 0, luta: 0,
  info: renderer.info, objetivo: () => story.objetivo(G), missoes: () => story.missoes(G), bw: .1, bh: .1,
};
const E = G.enemies, things = G.things = [], camps = [], gear = () => setGear({ ...G.S.arma, roupa: G.S.equip.roupa });
G.stats = () => {
  const { S } = G, e = Object.values(S.equip).map(i => EQUIP[i] || {}), sum = k => e.reduce((a, i) => a + (i[k] || 0), 0), w = id => EQUIP[S.arma[id]] || {};
  const magia = 7 + S.lv * 1.2 + S.luz * 2 + sum('mag') + (w('luma').mag || 0) + S.forja * 2;
  return { magia, dano: id => id === 'luma' ? magia * .8 : (8 + S.lv * 1.3 + S.forca * 2 + sum('atk') + (w(id).atk || 0) + S.forja * 3) * (ESTILOS[w(id).tipo].k || .92), def: sum('def') + Math.floor(S.vigor / 2), vel: 1 + sum('vel'), hp: id => Math.round(HEROIS[id].hp + S.lv * 6 + S.vigor * 8 + sum('hp')) };
};
let st; const dano = h => st.dano(h.id) * (G.buff > 0 ? 1.2 : 1), estilo = h => ESTILOS[EQUIP[G.S.arma[h.id]].tipo];
G.refresh = () => { st = G.stats(); gear(); for (const h of G.heroes) { h.a.sheet(h.id); const m = st.hp(h.id); if (h.max && h.hp > 0) h.hp = Math.min(m, h.hp + Math.max(0, m - h.max)); h.max = m; } G.maxMp = 50 + G.S.luz * 3; };
G.heal = () => { for (const h of G.heroes) { h.hp = h.max; h.down = 0; } G.mp = G.maxMp; };
G.addXp = n => {
  const { S } = G; S.xp += n; let up = false; while (S.xp >= xpPara(S.lv)) { S.xp -= xpPara(S.lv); S.lv++; S.pts += 2; up = true; }
  if (up) { G.refresh(); G.heal(); sfx('nivel'); toast(`Nível ${S.lv}`, true); toast('Você tem pontos para gastar no menu'); for (const h of G.heroes) { burst(h.x, h.y + .4, h.z, 18, 0xffc45a, 2, 6, .07, 2); flash(h.x, h.y + 1, h.z, 4, 0xffb04a, .7); } }
};
G.save = () => { if (G.mode !== 'jogo') return; const { S } = G; if (!G.boss) { S.x = G.lead.x; S.z = G.lead.z; } try { localStorage.setItem(SAVE, JSON.stringify(S)); } catch { /* sem armazenamento: segue sem salvar */ } };
G.setOpt = (k, on) => { G.S.opt[k] = on; if (k === 'som') setSound(on); else applyQuality(); };
function applyQuality() { G.world.quality(G.S.opt.leve); resize(); }
const hero = (id, x, z) => ({ id, x, z, y: heightAt(x, z), fx: 0, fz: 1, hp: 1, max: 0, atk: 0, atkMax: 1, anim: 'atkA', combo: 0, comboT: 0, cd: 0, ecd: 0, roll: 0, rcd: 0, inv: 0, hurt: 0, kx: 0, kz: 0, walk: 0, down: 0, stuck: 0, run: 0, k: Math.random(), a: new Actor(id) });
G.recrutar = id => { const n = G.npcs.find(o => o.id === id), at = n || G.lead; if (n?.a) { n.a.kill(); n.a = null; n.col.x = 1e6; } const h = hero(id, at.x, at.z); G.heroes.push(h); G.refresh(); h.hp = h.max; if (G.mode === 'jogo') { burst(h.x, h.y + 1, h.z, 20, 0xffc45a, 3, 5, .07, 2); ui.partyHud(); } return h; };
const discover = id => { const { S } = G; if (G.mode !== 'jogo' || S.especies.includes(id) || !ESPECIES[id]) return; S.especies.push(id); toast(`Bestiário: ${ESPECIES[id][0]}`); sfx('item'); G.addXp(6); };

/* ---------- Objetos do mundo ---------- */
const lam = (c, e = 0) => new THREE.MeshLambertMaterial({ color: c, emissive: e }), GEO = { rock: new THREE.IcosahedronGeometry(1, 1), cone: new THREE.ConeGeometry(1, 1, 5), ico: new THREE.IcosahedronGeometry(1, 0), coin: new THREE.CylinderGeometry(1, 1, .16, 12) };
{ const p = GEO.rock.attributes.position; for (let i = 0; i < p.count; i++) { const k = .82 + hash(p.getX(i) * 50, p.getY(i) * 90 + p.getZ(i) * 30) * .4; p.setXYZ(i, p.getX(i) * k, p.getY(i) * k, p.getZ(i) * k); } GEO.rock.computeVertexNormals(); }
const MT = { pedra: lam(0x4c4a4c), veio: new THREE.MeshBasicMaterial({ color: new THREE.Color(0xff7a2a).multiplyScalar(1.6) }), folha: lam(0x4a5c30), brasa: new THREE.MeshBasicMaterial({ color: new THREE.Color(0xff8a3c).multiplyScalar(1.5) }), madeira: lam(0x4a3220), ferro: lam(0x5d5a54), ouro: lam(0xc89a4a, 0x3a2408) };
const obj = list => { const g = new THREE.Group(); for (const [geo, mat, x, y, z, sx, sy, sz, rx = 0, ry = 0, rz = 0] of list) { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.scale.set(sx, sy, sz); m.rotation.set(rx, ry, rz); m.castShadow = m.receiveShadow = true; g.add(m); } g.visible = false; scene.add(g); return g; };
const mkOre = () => obj([[GEO.rock, MT.pedra, 0, .3, 0, .62, .5, .55], [GEO.rock, MT.pedra, .5, .15, .2, .3, .28, .3], ...[0, 1, 2, 3, 4].map(i => [GEO.ico, MT.veio, Math.cos(i * 1.3) * .5, .32 + (i % 3) * .15, Math.sin(i * 1.3) * .46, .09, .13, .09, i, i, 0])]);
const mkHerb = () => obj([...[0, 1, 2, 3, 4, 5].map(i => [GEO.cone, MT.folha, Math.cos(i * 1.05) * .14, .24, Math.sin(i * 1.05) * .14, .07, .55, .03, Math.sin(i * 1.05) * .5, -i * 1.05, -Math.cos(i * 1.05) * .5]), ...[0, 1, 2].map(i => [GEO.ico, MT.brasa, Math.cos(i * 2.1) * .13, .55 + i * .07, Math.sin(i * 2.1) * .13, .07, .1, .07])]);
const mkChest = () => { const g = obj([[boxGeo, MT.madeira, 0, .28, 0, .95, .5, .62], [boxGeo, MT.ferro, -.36, .29, 0, .08, .54, .66], [boxGeo, MT.ferro, .36, .29, 0, .08, .54, .66]]), l = obj([[boxGeo, MT.madeira, 0, .1, .31, .97, .22, .64], [boxGeo, MT.ferro, -.36, .11, .31, .08, .26, .68], [boxGeo, MT.ferro, .36, .11, .31, .08, .26, .68], [boxGeo, MT.ouro, 0, .02, .65, .14, .2, .05]]); l.visible = true; l.position.set(0, .52, -.31); g.add(l); g.lid = l; return g; };
const mkMedal = () => { const g = obj([[GEO.coin, MT.ouro, 0, .5, 0, .2, .2, .2, 1.57]]), s = new THREE.Sprite(new THREE.SpriteMaterial({ map: G.world.glowTex, color: 0xffb04a, blending: THREE.AdditiveBlending, depthWrite: false })); s.position.y = .5; s.scale.setScalar(1.8); g.add(s); return g; };

function povoar() {
  for (const n of story.NPCS) { const o = { ...n, y: heightAt(n.x, n.z), fx: 0, fz: 1, a: new Actor(n.id), col: G.world.addCollider(n.x, n.z, .35) }; G.npcs.push(o); things.push({ kind: 'npc', x: n.x, z: n.z, r: 2.7, rotulo: 'Falar', npc: o }); }
  things.push({ kind: 'fogo', x: 0, z: 0, r: 2.4, rotulo: 'Descansar' }, { kind: 'fogo', x: -69, z: 25.6, r: 2.2, rotulo: 'Descansar' }, { kind: 'quadro', x: 6.4, z: 5.9, r: 2.1, rotulo: 'Ver contratos' });
  for (const k in CHEFES) things.push({ kind: 'farol', id: k, x: POI[k].x, z: POI[k].z, r: k === 'mae' ? 5.4 : 4.4, rotulo: 'Acender' });
  story.MEDALHAS.forEach(([x, z], i) => { const o = { x, z }; move(o, 0, 0, .8); const t = { kind: 'medalha', id: i, ...o, r: 2, rotulo: 'Recolher', g: mkMedal() }; things.push(t); G.medalhas.push(t); });
  const OFF = { torre: [0, 0], naufragio: [-1, 4.4], abadia: [0, -2.4], circulo: [0, 2.6], carvalho: [0, 5], forja: [3, 3.6], covil: [2, -5.6], oasis: [-4, -4] };
  for (const l of LOCAIS) { const T = TESOUROS[l.id]; if (!T) continue; const [ox, oz] = OFF[l.id] || [2.4, 2.6], o = { x: l.x + ox, z: l.z + oz }; move(o, 0, 0, .8); things.push({ kind: 'bau', id: l.id, ...o, r: 2.1, rotulo: 'Abrir', premio: T[1], g: mkChest() }); if (T[0].length) camps.push({ x: l.x, z: l.z + 1, local: 1, bando: T[0], n: T[0].length, alive: false, cd: 0 }); }
  const R = rng(77), spots = [], free = (x, z, gap) => heightAt(x, z) > .7 && walkable(x, z) && !Object.values(POI).some(p => Math.hypot(x - p.x, z - p.z) < p.r + 6) && !LOCAIS.some(p => Math.hypot(x - p.x, z - p.z) < 11) && !spots.some(s => Math.hypot(s[0] - x, s[1] - z) < gap);
  const scatter = (n, gap, fn) => { for (let i = 0, t = 0; i < n && t < 6000; t++) { const x = R() * 410 - 205, z = R() * 410 - 205, o = { x, z }; if (!free(x, z, gap)) continue; move(o, 0, 0, .8); spots.push([o.x, o.z]); fn(o.x, o.z, i++); } }, ore = (x, z) => things.push({ kind: 'ferro', x, z, r: 2, rotulo: 'Minerar', g: mkOre() });
  for (const [x, z] of [[-28, 14], [-34, -2], [30, -12], [26, 12], [12, -30], [-16, 30]]) { const o = { x, z }; move(o, 0, 0, .8); spots.push([o.x, o.z]); ore(o.x, o.z); } // garantidos perto da vila
  scatter(85, 8, ore); scatter(130, 6, (x, z) => things.push({ kind: 'erva', x, z, r: 1.9, rotulo: 'Colher', g: mkHerb() })); scatter(22, 14, (x, z, i) => things.push({ kind: 'bau', id: i, x, z, r: 2, rotulo: 'Abrir', g: mkChest() }));
  spots.length = 0; scatter(120, 19, (x, z) => camps.push({ x, z, n: 1 + Math.floor(R() * 2.7), alive: false, cd: 0 })); for (const t of things) { t.y = heightAt(t.x, t.z); t.cd = 0; if (t.g) { t.g.position.set(t.x, t.y, t.z); t.g.rotation.y = t.kind === 'bau' ? .4 : R() * 6; } }
}

function spawn(id, x, z, camp, bossDef) {
  const def = bossDef || INIMIGOS[id], esc = 1 + (G.S.lv - 1) * .05, hp = Math.round(def.hp * (bossDef ? 1.9 : 1) * esc * (1 + (G.heroes.length - 2) * .22));
  const e = { id, def, x, z, hx: x, hz: z, y: heightAt(x, z), hp, max: hp, esc, camp, chefe: !!bossDef, fx: 0, fz: 1, t: Math.random() * 9, k: 0, v: 0, vis: 0, cd: rand(.6, 1.6), st: 'livre', stT: 0, stD: 1, hurt: 0, kx: 0, kz: 0, gelo: 0, tonto: 0, wander: 0, wx: 0, wz: 0, lift: def.voa ? .25 : 0, r: bossDef ? 1.5 : .45, a: new Actor(bossDef ? 'chefe-' + id : id) };
  E.push(e); return e;
}
const removeEnemy = e => { e.a.kill(); const i = E.indexOf(e); if (i >= 0) E.splice(i, 1); if (G.boss === e) G.boss = null; };

/* ---------- Combate ---------- */
const alive = () => G.heroes.filter(h => h.hp > 0), presas = () => [...E, ...G.fauna.list];
const nearest = (o, list, max) => { let b = null, m = max; for (const e of list) { const d = dist(o, e) - (e.chefe ? 1.2 : 0); if (d < m) { m = d; b = e; } } return b; };
function hitEnemy(e, dmg, from, knock = 6, cor = '#f4ead2') {
  if (e.hp <= 0) return; const crit = Math.random() < .1; dmg = Math.max(1, Math.round(dmg * rand(.88, 1.12) * (crit ? 1.7 : 1))); const d = dist(from, e) || 1, k = e.chefe ? 0 : knock; e.kx = (e.x - from.x) / d * k; e.kz = (e.z - from.z) / d * k; const top = e.y + e.lift + e.def.alt;
  ui.number(e.x, top * .8 + e.y * .2, e.z, dmg + (crit ? '!' : ''), crit ? '#ffc23f' : cor); burst(e.x, lerp(e.y, top, .5), e.z, crit ? 12 : 7, crit ? 0xffc23f : 0xffe0a8, 5, 3, .055, 2.4); flash(e.x, lerp(e.y, top, .5), e.z, crit ? 2.6 : 1.7, crit ? 0xffb03a : 0xfff0d0, .14); sfx('acerto');
  if (e.fauna) return G.fauna.hit(e, dmg); e.hp -= dmg; e.hurt = .16; e.aggro = true; if (!e.chefe && e.st === 'mira' && knock >= 6) { e.st = 'livre'; e.cd = .7; } if (e.hp <= 0) die(e);
}
function die(e) {
  const { S } = G, d = e.def; burst(e.x, e.y + d.alt * .4, e.z, e.chefe ? 90 : 22, d.cor || 0x2c2a2c, e.chefe ? 9 : 4, e.chefe ? 8 : 4, e.chefe ? .2 : .11, d.cor ? 1.4 : 1); if (e.chefe || d.cor) flash(e.x, e.y + d.alt * .5, e.z, e.chefe ? 16 : 4, d.cor, e.chefe ? 1.2 : .4);
  const m = Math.round(d.moeda * rand(.8, 1.3)); if (m) { S.moeda += m; ui.number(e.x, e.y + 1, e.z, `+${m}`, '#f0c86a'); } if (d.drop && Math.random() < d.drop[1]) gain(d.drop[0], 1);
  if (e.id === 'espectro') { S.espectros++; if (S.q.olavo === 1 && S.espectros <= 3) toast(`Espectros vencidos: ${S.espectros} de 3`); }
  if (S.contrato?.id === e.id && S.contrato.f < S.contrato.n) { S.contrato.f++; toast(S.contrato.f >= S.contrato.n ? 'Contrato cumprido. Receba no quadro da vila.' : `Contrato: ${S.contrato.f} de ${S.contrato.n}`); }
  if (e.chefe) {
    S.boss.push(e.id); sfx('pancada'); shake = 1; stop = .25; toast('Guardião vencido', true); if (d.premio && !S.bag.includes(d.premio)) { S.bag.push(d.premio); toast(`Você ganhou: ${EQUIP[d.premio].nome}. Equipe no Arsenal.`); }
    E.filter(o => o !== e && o.cria).forEach(removeEnemy); shots.filter(s => !s.mine).forEach(s => { s.t = 0; }); marks.forEach(k => { k.dmg = 0; });
  } else if (e.camp && !E.some(o => o !== e && o.camp === e.camp)) { e.camp.alive = false; e.camp.cd = e.camp.local ? 400 : 110; }
  removeEnemy(e); G.addXp(d.xp); if (e.chefe) G.save();
}
function hitHero(h, dmg, from) {
  if (h.inv > 0 || h.roll > 0 || h.hp <= 0) return; dmg = Math.max(1, Math.round((dmg * rand(.9, 1.1) - st.def) * (h.id === 'dorn' ? .75 : 1))); h.hp -= dmg; h.inv = h === G.lead ? .8 : 1.3; h.hurt = .22; h.hit = 0;
  const d = dist(from, h) || 1; h.kx = (h.x - from.x) / d * 6; h.kz = (h.z - from.z) / d * 6; ui.number(h.x, h.y + 1.9, h.z, dmg, '#ff6a56'); burst(h.x, h.y + 1.1, h.z, 6, 0x9a2018, 3, 3, .05); sfx('dano'); if (h === G.lead) { shake = Math.max(shake, .4); hurtK = 1; }
  if (h.hp <= 0) { h.hp = 0; h.down = 15; const o = alive()[0]; if (o) { toast(`${HEROIS[h.id].nome} caiu. Levanta em instantes.`); if (h === G.lead) G.lead = o; } else defeat(); }
}
const limpar = () => { if (G.boss) removeEnemy(G.boss); while (E.length) { if (E[0].camp) { E[0].camp.alive = false; E[0].camp.cd = 4; } removeEnemy(E[0]); } shots.forEach(s => { s.t = 0; s.area = 0; }); marks.forEach(m => { m.dmg = 0; m.t = m.dur; }); agenda.length = 0; G.fauna.clear(); };
async function defeat() {
  sfx('queda'); G.mode = 'queda'; await new Promise(r => setTimeout(r, 1400)); await ui.endScreen('A luz apagou', 'Olavo encontrou vocês na trilha e arrastou todos até a fogueira. Nada foi perdido. Gaste seus pontos, prepare poções e volte.', 'Levantar');
  limpar(); G.heal(); G.lead = G.heroes[0]; warp(1.6, 3); G.mode = 'jogo'; G.save();
}
function warp(x, z) { const l = [G.lead, ...G.heroes.filter(h => h !== G.lead)]; l.forEach((h, i) => { Object.assign(h, { x: x - (i ? 1 : 0) * 1.2 * (i % 2 ? 1 : -1), z: z + Math.ceil(i / 2) * .9, kx: 0, kz: 0, roll: 0, atk: 0, hit: 0 }); move(h, 0, 0); h.y = heightAt(h.x, h.z); }); focus.set(l[0].x, l[0].y, l[0].z); }
G.viajar = k => { const p = POI[k]; limpar(); if (k === 'vila') warp(1.6, 3); else warp(p.x + 1, p.z + p.r - 5); sfx('farol'); flash(focus.x, focus.y + 1, focus.z, 14, 0xffd08a, 1); toast(p.nome, true); G.save(); };

function swing(h, cor, R, anim) {
  const a = Math.atan2(-h.fz, h.fx);
  if (estilo(h) === ESTILOS.lanca && anim !== 'atkC') { const m = flat(boxGeo, cor, .7, true, 1.4); effect(m, .16, k => { const q = .8 + k * (R - 1.6); m.position.set(h.x + h.fx * q, h.y + 1.05, h.z + h.fz * q); m.rotation.y = a; m.scale.set(1.7, .04, .05 * (1 - k)); m.material.opacity = 1 - k; }); return; }
  const back = anim === 'atkB', m = new THREE.Mesh(arcGeo, slashMat(cor, !back)); effect(m, .24, k => { m.position.set(h.x, h.y + (anim === 'atkC' ? .8 : 1.05), h.z); m.rotation.set(anim === 'atkC' ? .25 : back ? -.12 : .12, a, 0, 'YXZ'); m.scale.setScalar(R); m.material.uniforms.k.value = k; });
}
function attack(h) {
  if (h.cd > 0 || h.roll > 0 || h.hurt > 0) return; const s = estilo(h), alc = s.tiro ? 11.5 : s.r + 1.4, t = nearest(h, E, alc) || nearest(h, G.fauna.list, s.tiro ? 9 : 2.6); if (t) { const d = dist(h, t) || 1; h.fx = (t.x - h.x) / d; h.fz = (t.z - h.z) / d; }
  if (s.tiro) {
    h.cd = s.cd[0]; h.atk = h.atkMax = .36; h.anim = 'atkA'; const arco = s === ESTILOS.arco; later(arco ? .13 : .1, () => { if (h.hp <= 0) return; const o = { x: h.x + h.fx * .5, z: h.z + h.fz * .5 }; if (arco) shoot(o, h.y + 1.25, h.fx, h.fz, 24, dano(h), 0xe8d8b0, true, { flecha: 1, life: .7 }); else { shoot(o, h.y + 1.4, h.fx, h.fz, 16, dano(h), 0xffb84a, true); flash(o.x, h.y + 1.6, o.z, 1.6, 0xffb84a, .12); } sfx(arco ? 'flecha' : 'raio'); }); return;
  }
  h.combo = h.comboT > 0 ? (h.combo + 1) % 3 : 0; const c = h.combo; h.cd = s.cd[c]; h.comboT = h.cd + .5; h.atk = h.atkMax = Math.max(.3, h.cd * .95); h.anim = 'atk' + 'ABC'[c]; h.hit = s.hit * (c === 2 ? 1.25 : 1); sfx('corte'); if (!t || dist(h, t) > s.r * .75) { h.kx = h.fx * 5.5; h.kz = h.fz * 5.5; }
}
function meleeHit(h) {
  const s = estilo(h), forte = h.combo === 2, R = s.r + (forte ? .5 : 0); let any = false; swing(h, forte ? 0xffc46a : 0xdfe8ee, R, h.anim);
  for (const e of presas()) { const dx = e.x - h.x, dz = e.z - h.z, d = Math.hypot(dx, dz), r = e.r; if (d < R + r && (d < .9 + r || (dx * h.fx + dz * h.fz) / d > (forte ? s.arc - .3 : s.arc))) { hitEnemy(e, dano(h) * (forte ? 1.6 : 1), h, (forte ? 11 : 6) * (s.k > 1.5 ? 1.4 : 1)); any = true; } }
  if (any) { if (h === G.lead) { stop = forte ? .08 : .04; shake = Math.max(shake, forte ? .32 : .15); } G.mp = Math.min(G.maxMp, G.mp + 4); }
  if (s.k > 1.5 && forte) { wave(h.x + h.fx * 1.6, h.y, h.z + h.fz * 1.6, 2.2, 0xd8b88a, .3); dust(h.x + h.fx * 1.8, h.y, h.z + h.fz * 1.8, 10, 4); sfx('pancada'); }
  const o = h === G.lead && things.find(t => t.kind === 'ferro' && t.cd <= 0 && dist(t, h) < 2.3); if (o) use(o);
}
const area = (o, r, dmg, k, cor) => { for (const e of presas()) if (dist(e, o) < r + e.r) hitEnemy(e, dmg, o, k, cor); };
function especial(h) {
  if (h.ecd > 0 || h.hp <= 0 || h.roll > 0) return; h.ecd = 9; h.hit = 0; const t = nearest(h, E, 11); if (t) { const d = dist(h, t) || 1; h.fx = (t.x - h.x) / d; h.fz = (t.z - h.z) / d; }
  if (h.id === 'nilo') { h.giro = .6; h.atk = h.atkMax = .6; h.anim = 'atkB'; h.inv = Math.max(h.inv, .6); for (let i = 0; i < 3; i++) later(.08 + i * .18, () => { if (h.hp <= 0) return; for (const k of [0, 1]) { const m = new THREE.Mesh(arcGeo, slashMat(0xffc46a, true)); effect(m, .26, q => { m.position.set(h.x, h.y + .9 + k * .3, h.z); m.rotation.y = i * 1.3 + k * 3.14 + q * 2.5; m.scale.setScalar(2.9); m.material.uniforms.k.value = q; }); } area(h, 3.1, dano(h) * 1.15, 5); sfx('corte'); shake = Math.max(shake, .25); }); }
  if (h.id === 'luma') { h.atk = h.atkMax = .55; h.anim = 'cast'; later(.18, () => { flash(h.x, h.y + 1.4, h.z, 18, 0xffd890, .7); wave(h.x, h.y, h.z, 6, 0xffe0a0, .5); wave(h.x, h.y, h.z, 4, 0xffffff, .6); for (const e of E) if (dist(e, h) < 6 + e.r) e.tonto = e.chefe ? .8 : 2; area(h, 6, st.magia * 1.6, 8, '#ffe0a0'); shake = .4; sfx('fogo'); }); }
  if (h.id === 'kaira') { h.atk = h.atkMax = .5; h.anim = 'atkC'; const o = t ? { x: t.x, z: t.z } : { x: h.x + h.fx * 6, z: h.z + h.fz * 6 }, y = heightAt(o.x, o.z); sfx('flecha'); for (let i = 0; i < 22; i++) later(.3 + i * .05, () => { const a = Math.random() * 6.28, q = Math.sqrt(Math.random()) * 3.4, x = o.x + Math.cos(a) * q, z = o.z + Math.sin(a) * q, m = flat(boxGeo, 0xffe4b0, .9, false, 1.3); m.scale.set(.05, 1.1, .05); effect(m, .2, k => { m.position.set(x, y + 7 * (1 - k) + .5, z); if (k === 1) dust(x, y, z, 2, 2); }); if (i % 6 === 5) { area(o, 3.5, dano(h) * .95, 3); sfx('flecha'); } }); wave(o.x, y, o.z, 3.5, 0xffc46a, .6); }
  if (h.id === 'dorn') { h.atk = h.atkMax = .8; h.anim = 'atkC'; h.inv = Math.max(h.inv, .8); const fx0 = h.fx, fz0 = h.fz, x0 = h.x, z0 = h.z; for (let i = 0; i < 6; i++) later(.3 + i * .07, () => { const o = { x: x0 + fx0 * (1.5 + i * 1.5), z: z0 + fz0 * (1.5 + i * 1.5) }, y = heightAt(o.x, o.z); burst(o.x, y + .2, o.z, 12, 0x6a5c4a, 3.5, 8, .18); burst(o.x, y + .2, o.z, 6, 0xffa04a, 3, 7, .07, 2); wave(o.x, y, o.z, 1.9, 0xffb060, .3); area(o, 1.6, dano(h) * .75, 9); shake = .55; if (i % 2 === 0) sfx('pancada'); }); }
}
function cast(i) {
  const m = MAGIAS[i], L = G.heroes.find(h => h.id === 'luma'), { lit } = G.S; if (m.farol && !lit.includes(m.farol)) return; if (L.hp <= 0) return toast('Luma está caída'); if (G.cds[i] > 0) return; if (G.mp < m.mp) return toast('Energia baixa. Acerte golpes para recuperar.');
  const near = nearest(G.lead, E, 13), meteoro = m.id === 'faisca' && lit.includes('cinzas'); G.mp -= m.mp; G.cds[i] = m.cd; L.atk = L.atkMax = .5; L.anim = 'cast'; burst(L.x, L.y + 2, L.z, 12, m.cor, 2.5, 3, .06, 2); flash(L.x, L.y + 2.1, L.z, 3, m.cor, .4);
  if (m.id === 'faisca' && !meteoro) { const dx = near ? near.x - L.x : L.fx, dz = near ? near.z - L.z : L.fz, d = Math.hypot(dx, dz) || 1; L.fx = dx / d; L.fz = dz / d; shoot(L, L.y + 1.4, dx, dz, 14, st.magia * 2.2, 0xff6a24, true, { big: 2, area: 2.8, fogo: 1 }); sfx('fogo'); }
  const c = near && dist(near, G.lead) < 9 ? { x: near.x, z: near.z } : { x: G.lead.x + (meteoro ? G.lead.fx * 5 : 0), z: G.lead.z + (meteoro ? G.lead.fz * 5 : 0) }, y = heightAt(c.x, c.z);
  if (meteoro) { const g = new THREE.Group(), r = new THREE.Mesh(GEO.rock, MT.veio), s = new THREE.Sprite(new THREE.SpriteMaterial({ map: G.world.glowTex, color: 0xff6a24, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); s.scale.setScalar(7); r.scale.setScalar(.8); g.add(r, s); sfx('vento'); effect(g, .55, k => { g.position.set(c.x - (1 - k) * 6, y + (1 - k) * 14, c.z - (1 - k) * 4); burst(g.position.x, g.position.y, g.position.z, 2, 0xff8a3c, 1, 1, .16, 2); }); later(.55, () => explode(c, y, 5.4, st.magia * 4.2)); }
  if (m.id === 'seiva') { for (const h of G.heroes) { if (h.hp <= 0) { if (!lit.includes('pantano')) continue; h.down = 0; h.inv = 1.5; } const n = Math.round(h.max * .35 + st.magia); h.hp = Math.min(h.max, h.hp + n); ui.number(h.x, h.y + 2, h.z, `+${n}`, '#8fdc8a'); burst(h.x, h.y + .3, h.z, 16, 0x7fd87a, 1.2, 5, .06, 1.8); wave(h.x, h.y, h.z, 1.8, 0x6fc86a); } sfx('cura'); }
  if (m.id === 'redemoinho') {
    const o = { ...c, n: 0 }, g = new THREE.Group(); for (let k = 0; k < 9; k++) { const r = new THREE.Mesh(arcGeo, slashMat(0xe8c890, k % 2)); r.position.y = .2 + k * .4; r.scale.setScalar(.8 + k * .26); r.material.uniforms.k.value = .35; g.add(r); } g.position.set(o.x, y, o.z); sfx('vento');
    effect(g, 2, k => { g.children.forEach((r, j) => { r.rotation.y = -k * (34 - j * 2) + j; r.position.x = Math.sin(k * 20 + j) * .2; r.material.uniforms.k.value = .35 + k * .5; }); for (const e of E) { const d = dist(e, o); if (d < 6 && d > .8 && !e.chefe) move(e, (o.x - e.x) / d * .09, (o.z - e.z) / d * .09, .3); } if (k * 5 > o.n) { o.n++; dust(o.x, y + .4, o.z, 8, 5); area(o, 3.4, st.magia * .75, 0, '#e8c890'); } });
  }
  if (m.id === 'geada') { wave(c.x, y, c.z, 6, 0x8fe4ff, .5); wave(c.x, y, c.z, 4, 0xffffff, .6); flash(c.x, y + 1, c.z, 12, 0x8fd8ff, .6); burst(c.x, y + .4, c.z, 40, 0xc8f0ff, 9, 5, .12, 1.4); for (const e of E) if (dist(e, c) < 6.2) e.gelo = e.chefe ? 1.2 : 3; area(c, 6.2, st.magia * 1.7, 0, '#a4e4f8'); sfx('gelo'); }
}
function explode(o, y, r, dmg) { wave(o.x, y, o.z, r, 0xff8a3c); flash(o.x, y + 1, o.z, r * 3.4, 0xff7a2a, .45); burst(o.x, y + .5, o.z, 30, 0xff6a24, r * 2.2, 6, .12, 2.4); burst(o.x, y + .4, o.z, 14, 0x2a2422, r * 1.6, 7, .2); shake = Math.max(shake, r > 4 ? .8 : .35); area(o, r, dmg, 9, '#ff9a5a'); sfx('fogo'); if (r > 4) sfx('pancada'); }
function drink() {
  const { S } = G; if (!S.inv.pocao) return toast('Sem poções. Mirela vende na vila.'); if (alive().every(h => h.hp >= h.max)) return toast('Vida cheia');
  S.inv.pocao--; for (const h of alive()) { const n = Math.round(h.max * .5); h.hp = Math.min(h.max, h.hp + n); ui.number(h.x, h.y + 2, h.z, `+${n}`, '#8fdc8a'); burst(h.x, h.y + .6, h.z, 12, 0xd84a4a, 1.5, 5, .06, 1.6); } sfx('cura');
}
function gain(k, n) { G.S.inv[k] += n; toast(`+${n} ${ITENS[k]}`); sfx('item'); }

/* ---------- Interações ---------- */
const usable = t => t.cd <= 0 && (t.kind !== 'npc' || t.npc.a) && (t.kind !== 'farol' || (G.S.boss.includes(t.id) && !G.S.lit.includes(t.id))) && (t.kind !== 'bau' || !G.S.baus.includes(t.id)) && (t.kind !== 'medalha' || (G.S.q.tina === 1 && !G.S.gal.includes(t.id)));
async function use(t) {
  const { S } = G, y = t.y + .5;
  if (t.kind === 'npc') { await story.conversa(G, t.npc); if (t.npc.recruta && S.herois.includes(t.npc.id)) sfx('nivel'); G.save(); }
  if (t.kind === 'quadro') story.abrirContratos(G);
  if (t.kind === 'fogo') {
    G.heal(); sfx('cura'); const op = ['Seguir viagem', 'Dormir até de manhã', 'Esperar a noite']; if (S.inv.carne >= 2) op.push('Assar carne'); const k = await ui.talk('luma', 'Luma', [S.inv.carne >= 2 ? 'Feridas fechadas, energia cheia. Temos carne. Uma refeição quente deixa todos mais fortes por um tempo.' : 'Feridas fechadas, energia cheia. Se caçarmos, dá para cozinhar aqui.'], op);
    if (k === 1) S.hora = .3; if (k === 2) S.hora = .86; if (k === 3) { S.inv.carne -= 2; G.buff = 300; toast('Bem alimentados: dano +20% por 5 minutos'); sfx('fogo'); } G.save(); toast('Jogo salvo');
  }
  if (t.kind === 'erva') { t.cd = 160; gain('erva', 1); burst(t.x, y, t.z, 8, 0xff8a3c, 2, 3, .06, 2); }
  if (t.kind === 'ferro') { t.cd = 200; gain('ferro', Math.random() < .35 ? 2 : 1); burst(t.x, y, t.z, 12, 0x5a585a, 3, 4, .12); burst(t.x, y, t.z, 8, 0xff8a3c, 3, 4, .06, 2); sfx('pancada'); }
  if (t.kind === 'medalha') { S.gal.push(t.id); sfx('item'); burst(t.x, y, t.z, 14, 0xffc45a, 2, 4, .06, 2); toast(['Medalha de Joana, imediata', 'Medalha de Pedro, cozinheiro', 'Medalha de Caio, grumete'][t.id]); G.save(); }
  if (t.kind === 'bau') {
    S.baus.push(t.id); sfx('item'); burst(t.x, y, t.z, 20, 0xffc45a, 2, 6, .06, 2); flash(t.x, y, t.z, 5, 0xffb04a, .6); const n = typeof t.id === 'number' ? t.id : 7, m = 20 + Math.floor(hash(n, 5) * 45) + (t.premio ? 40 : 0); S.moeda += m; toast(`+${m} moedas`);
    if (typeof t.premio === 'string') { if (!S.bag.includes(t.premio)) S.bag.push(t.premio); toast(EQUIP[t.premio].nome, true); toast('Equipe no Arsenal, dentro do menu'); sfx('nivel'); } else if (t.premio) for (const k in t.premio) gain(k, t.premio[k]); else gain(['pocao', 'ferro', 'erva'][n % 3], 1 + n % 2); G.save();
  }
  if (t.kind === 'farol') { t.cd = 9; await story.acender(G, t.id); }
}

/* ---------- Heróis ---------- */
function stepHero(h, dt) {
  for (const k of ['cd', 'atk', 'roll', 'rcd', 'inv', 'hurt', 'comboT', 'ecd']) h[k] = Math.max(0, h[k] - dt); h.giro = Math.max(0, (h.giro || 0) - dt);
  if (h.hp <= 0) { h.down -= dt; if (h.down <= 0) { h.hp = Math.round(h.max * .4); h.inv = 2; h.x = G.lead.x - .8; h.z = G.lead.z; move(h, 0, 0); burst(h.x, h.y + .5, h.z, 18, 0xffc45a, 2, 5, .06, 2); sfx('cura'); } return; }
  if (h.hit > 0 && (h.hit -= dt) <= 0) meleeHit(h); let mx = 0, mz = 0; const s = estilo(h), L = G.lead, agua = h.y < -.05, sp = 5.4 * st.vel * (agua ? .7 : 1) * (G.luta <= 0 && L.run > 1.2 ? 1.42 : 1), c = Math.cos(G.yaw), sn = Math.sin(G.yaw);
  if (h === L) { const a = ui.axis(); mx = a.x * c + a.y * sn; mz = -a.x * sn + a.y * c; h.run = Math.hypot(mx, mz) > .85 ? h.run + dt : 0; if (input.held.has('atacar')) attack(h); }
  else {
    const i = G.heroes.filter(o => o !== L).indexOf(h), d = dist(h, L), e = nearest(L, E.filter(o => o.aggro || o.chefe || dist(o, L) < 7), 11); let tx = null, tz, stopAt = 1.7; if (d > 22) { h.x = L.x - L.fx; h.z = L.z - L.fz; move(h, 0, 0); }
    const m = marks.find(k => k.dmg && dist(k, h) < k.r + .5); // foge das marcas vermelhas no chão
    if (m) { const k = dist(m, h) || 1; mx = (h.x - m.x) / k; mz = (h.z - m.z) / k; }
    else if (e && d < 13) {
      const de = dist(h, e) || 1;
      if (s.tiro) { if (de < 4) { mx = (h.x - e.x) / de; mz = (h.z - e.z) / de; } else if (de > 8) { tx = e.x; tz = e.z; stopAt = 7; } if (h.cd <= 0 && de < 10) { attack(h); h.cd = 1 + Math.random() * .3; } }
      else { const a = i * 2.1 + 1; tx = e.x + Math.cos(a) * .8; tz = e.z + Math.sin(a) * .8; stopAt = s.r * .6 + e.r; if (de < s.r + e.r && h.cd <= 0) { attack(h); h.cd += .45; } }
    } else { const [lado, tras] = [[1, 1.3], [-1.1, 1.5], [.1, 2.5]][i]; tx = L.x - L.fx * tras + L.fz * lado; tz = L.z - L.fz * tras - L.fx * lado; stopAt = h.walk ? .35 : 1.1; }
    if (tx !== null) { const k = Math.hypot(tx - h.x, tz - h.z); if (k > stopAt) { const f = Math.min(1.12, .45 + k * .28); mx = (tx - h.x) / k * f; mz = (tz - h.z) / k * f; } } for (const o of G.heroes) if (o !== h && o.hp > 0) { const q = dist(o, h); if (q < .75 && q > .01) { mx += (h.x - o.x) / q * .4; mz += (h.z - o.z) / q * .4; } }
  }
  const len = Math.hypot(mx, mz), ox = h.x, oz = h.z;
  if (h.roll > 0) move(h, h.rx * 12 * dt, h.rz * 12 * dt); else { const slow = h.atk > 0 && !h.giro ? (s.tiro ? .45 : .28) : 1; if (len > .08) { if (h.atk <= 0) { h.fx = mx / len; h.fz = mz / len; } move(h, mx * sp * slow * dt, mz * sp * slow * dt); } move(h, h.kx * dt, h.kz * dt); }
  h.kx *= Math.exp(-9 * dt); h.kz *= Math.exp(-9 * dt); const foi = Math.hypot(h.x - ox, h.z - oz); if (h !== L && len > .3 && foi < sp * dt * .2) { if ((h.stuck += dt) > 1.6 && dist(h, L) > 3) { h.x = L.x; h.z = L.z; h.stuck = 0; } } else h.stuck = 0;
  if (G.world.barrier.visible) { const p = POI.mae, d = dist(h, p); if (d < 14.9) { h.x = p.x + (h.x - p.x) / d * 14.9; h.z = p.z + (h.z - p.z) / d * 14.9; if (h === L && !(G.warn > G.time)) { G.warn = G.time + 6; toast('Uma muralha de sombra. Acenda os cinco faróis primeiro.'); } } }
  h.walk = len > .1 && h.roll <= 0 ? (h.walk || .01) + foi / 2.7 : 0; const ps = Math.floor(h.walk * 2); if (h.walk && ps !== h.pst) { h.pst = ps; if (agua) { burst(h.x, .05, h.z, 5, 0x9ab8b4, 1.4, 2.4, .05); if (h === L) sfx('agua'); } else dust(h.x, h.y, h.z, L.run > 1.2 ? 3 : 1, 1); }
}
function drawHero(h, dt) {
  h.y = lerp(h.y, heightAt(h.x, h.z), 1 - Math.exp(-22 * dt)); h.k += dt; let [dir, flip] = facing(h), lift = 0; const { a } = h;
  if (h.giro > 0) { const q = Math.floor(h.giro * 22) % 8; dir = q < 5 ? q : 8 - q; flip = q > 4; }
  if (h.hp <= 0) a.play('dead', 0, dir, flip); else if (h.roll > 0) { const k = 1 - h.roll / .38; a.play('roll', k, dir, flip); lift = Math.sin(k * 3.14) * .25; } else if (h.hurt > 0) a.play('hurt', 0, dir, flip); else if (h.atk > 0) a.play(h.anim, 1 - h.atk / h.atkMax, dir, flip); else if (h.walk) a.play('run', h.walk % 1, dir, flip); else a.play('idle', h.k * .3 % 1, dir, flip);
  a.place(h.x, h.y, h.z, lift); const pisca = h.inv > 0 && h.hurt <= 0 && h.roll <= 0 && h.hp > 0 && Math.floor(G.time * 14) % 2; a.tint(h.hurt > 0 ? 0xc02818 : 0xffffff, h.hurt > 0 ? .4 : pisca ? .08 : 0);
}

/* ---------- Inimigos ---------- */
const golpe = (e, s, t) => { e.st = s; e.stT = e.stD = t; };
function stepEnemy(e, dt) {
  const d = e.def; e.t += dt; e.hurt = Math.max(0, e.hurt - dt); move(e, e.kx * dt, e.kz * dt, e.r); e.kx *= Math.exp(-8 * dt); e.kz *= Math.exp(-8 * dt); e.v = 0; e.tonto = Math.max(0, e.tonto - dt); if (e.gelo > 0) { e.gelo -= dt; return; } if (e.tonto > 0) return;
  let h = null, best = 1e9; for (const o of alive()) { const q = dist(e, o) * (o.id === 'dorn' ? .75 : 1); if (q < best) { best = q; h = o; } } if (!h) return; const dx = h.x - e.x, dz = h.z - e.z, D = Math.hypot(dx, dz) || 1; e.cd -= dt; e.stT -= dt; let mx = 0, mz = 0; if (e.chefe) return stepBoss(e, h, dx / D, dz / D, D, dt);
  if (D < 12 && !G.S.especies.includes(e.id) && (e.vis += dt) > .5) discover(e.id); const see = D < 9 || (e.aggro && D < 19); if (see && !e.aggro) { e.aggro = true; for (const o of E) if (o.camp && o.camp === e.camp) o.aggro = true; } if (D > 24) e.aggro = false; if (see) G.luta = 3; const tiro = d.tipo === 'tiro';
  if (e.st === 'mira') { e.fx = dx / D; e.fz = dz / D; if (e.stT <= 0) { if (tiro) { shoot(e, e.y + d.alt * .6, dx, dz, d.flecha ? 15 : 9, d.atk * e.esc, d.cor, false, { life: d.flecha ? 1 : 1.8, flecha: d.flecha, big: d.flecha ? 1 : 1.3 }); sfx(d.flecha ? 'flecha' : 'raio'); golpe(e, 'solta', .3); } else { golpe(e, 'bote', .32); e.bx = dx / D; e.bz = dz / D; } } }
  else if (e.st === 'solta') { if (e.stT <= 0) { e.st = 'livre'; e.cd = rand(1.5, 2.5); } }
  else if (e.st === 'bote') { move(e, e.bx * 9.5 * dt, e.bz * 9.5 * dt, e.r); if (D < 1.3 + e.r * .4) hitHero(h, d.atk * e.esc, e); if (e.stT <= 0) { e.st = 'livre'; e.cd = rand(1.1, 2.1); } }
  else if (see) {
    const want = tiro ? 7 : 1.8; if (D > want + .4) { mx = dx / D; mz = dz / D; } else if (tiro && D < 4) { mx = -dx / D; mz = -dz / D; } else if (!tiro) { const s = Math.sin(e.hx * 7) > 0 ? 1 : -1; mx = -dz / D * s * .35; mz = dx / D * s * .35; }
    if (e.cd <= 0 && D < (tiro ? 10 : 3.2)) { golpe(e, 'mira', tiro ? .6 : .46); flash(e.x, e.y + d.alt * .9, e.z, 1.3, 0xff3a24, .3); }
  } else { if ((e.wander -= dt) < 0) { e.wander = rand(1.5, 4); const a = Math.random() * 6.283, go = Math.random() < .5; e.wx = go ? Math.cos(a) * .32 : 0; e.wz = go ? Math.sin(a) * .32 : 0; const k = Math.hypot(e.hx - e.x, e.hz - e.z); if (k > 6) { e.wx = (e.hx - e.x) / k * .5; e.wz = (e.hz - e.z) / k * .5; } } mx = e.wx; mz = e.wz; }
  for (const o of E) if (o !== e) { const q = dist(o, e); if (q < 1.15 && q > .01) { mx += (e.x - o.x) / q * .6; mz += (e.z - o.z) / q * .6; } } if (Math.hypot(e.x, e.z) < 23.5) { const k = Math.hypot(e.x, e.z) || 1; mx = e.x / k; mz = e.z / k; e.aggro = false; } // a vila é segura
  move(e, mx * d.vel * dt, mz * d.vel * dt, e.r); e.v = Math.hypot(mx, mz); if (see && e.st === 'livre') { e.fx = dx / D; e.fz = dz / D; } else if (e.st === 'livre' && e.v > .1) { e.fx = mx / e.v; e.fz = mz / e.v; }
}
function stepBoss(e, h, ux, uz, D, dt) {
  const d = e.def, raiva = e.hp < e.max * .45, at = d.atk * e.esc, p = POI[e.id]; G.luta = 3; if (e.st === 'livre') { e.fx = ux; e.fz = uz; }
  if (raiva && !e.raiva) { e.raiva = true; toast('O guardião está em fúria'); shake = .7; sfx('pancada'); wave(e.x, e.y, e.z, 7, d.cor); flash(e.x, e.y + d.alt * .5, e.z, 14, d.cor, .8); for (const k of [-1, 1]) { const m = spawn(d.cria, e.x + k * 3.5, e.z + 2); move(m, 0, 0, .5); m.cria = m.aggro = true; } }
  if (e.st === 'golpe') { if (e.golpe === 'investida' && e.stT < .3 && e.stT > 0) { move(e, e.bx * dt / .3, e.bz * dt / .3, 1); dust(e.x, e.y + .2, e.z, 3, 3); } if (e.stT <= 0) { e.st = 'livre'; e.cd = rand(1, 1.8) * (raiva ? .6 : 1); } return; }
  if (e.st === 'leque') { if (e.stT <= 0) { const n = raiva ? 14 : 10, o = Math.random() * 6.283; for (let i = 0; i < n; i++) { const a = o + i / n * 6.283; shoot(e, e.y + 1, Math.cos(a), Math.sin(a), 6.5, at * .8, d.cor, false, { life: 2.4, big: 1.5 }); } sfx('raio'); shake = .25; if (--e.ondas > 0) e.stT = e.stD = .6; else { e.st = 'livre'; e.cd = rand(1.2, 2); } } return; }
  if (e.cd <= 0) {
    let g; do g = d.golpes[Math.floor(Math.random() * d.golpes.length)]; while (g === e.golpe); if (g === 'pisao' && D > 6) g = d.golpes.find(x => x !== 'pisao'); e.golpe = g; const w = raiva ? .8 : 1;
    if (g === 'pisao') { mark(e.x, e.z, 4.8, .95 * w, at * 1.2); golpe(e, 'golpe', 1.1 * w); }
    if (g === 'chuva') { for (const q of alive()) mark(q.x, q.z, 2, 1.1 * w, at); for (let i = 0; i < (raiva ? 7 : 4); i++) mark(h.x + rand(-6, 6), h.z + rand(-6, 6), 1.9, rand(1.1, 1.8) * w, at); golpe(e, 'golpe', 1.3); }
    if (g === 'investida') { const l = Math.min(D + 1.5, 11); e.bx = ux * l; e.bz = uz * l; mark(e.x + e.bx, e.z + e.bz, 3, .95, at * 1.2); golpe(e, 'golpe', 1.05); }
    if (g === 'leque') { golpe(e, 'leque', .6); e.ondas = raiva ? 3 : 2; burst(e.x, e.y + d.alt * .6, e.z, 16, d.cor, 3, 4, .1, 2); flash(e.x, e.y + d.alt * .6, e.z, 6, d.cor, .5); } return;
  }
  const tR = (e.id === 'mae' ? 3.5 : 2.7) + 2.6, px = e.x - p.x, pz = e.z - p.z, pd = Math.hypot(px, pz) || 1; // contorna a torre em vez de empurrar a parede
  if (pd < tR && (px * ux + pz * uz) / pd < -.25) { const s = px * uz - pz * ux > 0 ? 1 : -1; ux = -pz / pd * s + px / pd * .15; uz = px / pd * s + pz / pd * .15; }
  if (D > 2.9) { move(e, ux * d.vel * dt * (raiva ? 1.3 : 1), uz * d.vel * dt * (raiva ? 1.3 : 1), 1); e.v = 1; } else if (D < 1.8) hitHero(h, at * .6, e); const o = dist(e, p); if (o > p.r - 1.6) { e.x = p.x + (e.x - p.x) / o * (p.r - 1.6); e.z = p.z + (e.z - p.z) / o * (p.r - 1.6); }
}
function drawEnemy(e, dt) {
  e.y = lerp(e.y, heightAt(e.x, e.z), 1 - Math.exp(-20 * dt)); const [dir, flip] = facing(e), { a, def: d } = e, k = clamp(1 - e.stT / e.stD); if (e.gelo <= 0) e.k += dt * (e.v > .1 ? clamp(d.vel * e.v / (e.chefe ? 3.4 : 2.2), .3, 2.4) : .3);
  if (e.st === 'mira') a.play('atk', k * .4, dir, flip); else if (e.st === 'bote' || e.st === 'solta') a.play('atk', .4 + k * .59, dir, flip); else if (e.st === 'golpe' || e.st === 'leque') a.play('atk', k < .75 ? k * .5 : .4 + (k - .75) * 2.3, dir, flip); else if (e.hurt > 0 && !e.chefe) a.play('hurt', 0, dir, flip); else a.play(e.v > .1 ? 'run' : 'idle', e.k % 1, dir, flip);
  a.place(e.x + (e.st === 'mira' ? Math.sin(e.t * 60) * .03 : 0), e.y, e.z, e.lift + (e.lift ? Math.sin(e.t * 2.4) * .12 : 0)); if (e.gelo > 0) a.tint(0x3a9ae0, .4); else if (e.hurt > 0) a.tint(0xffe8d0, e.chefe ? .1 : .26); else if (e.tonto > 0) a.tint(0xffc060, .22); else if (e.st === 'mira') a.tint(0xd82414, .3 * k + .06); else a.tint(0, 0);
}
let nightT = 5;
function populate(dt) {
  const L = G.lead, borda = Math.hypot(L.x, L.z) > 26;
  for (const c of camps) {
    const d = dist(c, L); if (!c.alive) { c.cd -= dt; if (!G.boss && c.cd <= 0 && d < 38 && d > 20 && E.length < 16) { c.alive = true; const T = c.bando || BANDOS[biomeName(c.x, c.z)]; let n = 0; for (let i = 0; i < c.n; i++) { const o = { x: c.x + rand(-3, 3), z: c.z + rand(-3, 3) }; if (!walkable(o.x, o.z)) continue; move(o, 0, 0, .5); spawn(c.bando ? T[i] : T[Math.floor(Math.random() * T.length)], o.x, o.z, c); n++; } if (!n) { c.alive = false; c.cd = 20; } } }
    else if (d > 50) { E.filter(e => e.camp === c).forEach(removeEnemy); c.alive = false; c.cd = 0; }
  }
  if (G.world.night > .75) { if ((nightT -= dt) < 0) { nightT = 9; if (!G.boss && borda && E.filter(e => e.id === 'espectro').length < 3) { const a = Math.random() * 6.283, x = L.x + Math.cos(a) * 12, z = L.z + Math.sin(a) * 12; if (walkable(x, z) && Math.hypot(x, z) > 25) { const e = spawn('espectro', x, z); e.aggro = true; flash(x, e.y + 1, z, 5, 0x5a9ad8, .6); } } } }
  else if (G.world.night < .4) E.filter(e => e.id === 'espectro').forEach(e => { flash(e.x, e.y + 1, e.z, 4, 0x5a9ad8, .5); removeEnemy(e); }); E.filter(e => e.id === 'espectro' && dist(e, L) > 32).forEach(removeEnemy);
  if (G.boss) { if (dist(L, POI[G.boss.id]) > 24) { E.filter(e => e.cria).forEach(removeEnemy); removeEnemy(G.boss); toast('O guardião voltou ao seu posto'); } }
  else for (const k in CHEFES) if (!G.S.boss.includes(k) && dist(L, POI[k]) < 10.5 && (k !== 'mae' || !G.world.barrier.visible)) {
    const p = POI[k], a = Math.atan2(L.z - p.z, L.x - p.x) + 1.15, s = { x: p.x + Math.cos(a) * 7.4, z: p.z + Math.sin(a) * 7.4 }; for (const e of [...E]) { if (e.camp) { e.camp.alive = false; e.camp.cd = 60; } removeEnemy(e); } const b = G.boss = spawn(k, s.x, s.z, null, CHEFES[k]); b.cd = 1.8; toast(CHEFES[k].nome, true); sfx('pancada'); shake = .8; burst(b.x, b.y + 1, b.z, 40, b.def.cor, 7, 7, .12, 1.8); flash(b.x, b.y + 2, b.z, 16, b.def.cor, 1); break;
  }
}
function stepShots(dt) {
  for (let i = shots.length - 1; i >= 0; i--) {
    const s = shots[i]; s.t -= dt; s.x += s.vx * dt; s.z += s.vz * dt; s.y = Math.max(s.y - dt * .3, heightAt(s.x, s.z) + .6); s.g.position.set(s.x, s.y, s.z); if (!s.flecha) s.g.children[0].rotation.y += dt * 9; if (s.fogo) burst(s.x, s.y, s.z, 1, 0xff8a3c, .6, .8, .12, 2); let end = s.t <= 0;
    if (!end) for (const o of s.mine ? presas() : alive()) if (dist(s, o) < (s.mine ? o.r + .45 : .55) && !(o.lift > 2)) { if (s.mine) { if (!s.area) hitEnemy(o, s.dmg, s, 3); end = true; } else if (o.roll <= 0) { hitHero(o, s.dmg, s); end = true; } break; }
    if (end) { if (s.area && s.dmg) explode(s, s.y - .6, s.area, s.dmg); else burst(s.x, s.y, s.z, 4, s.cor, 2, 2, .05, 1.6); scene.remove(s.g); s.g.children[1].material.dispose(); shots.splice(i, 1); }
  }
  for (let i = marks.length - 1; i >= 0; i--) { const m = marks[i]; m.t += dt; m.b.scale.setScalar(Math.max(.01, m.r * clamp(m.t / m.dur))); if (m.t >= m.dur) { if (m.dmg) { for (const h of alive()) if (dist(h, m) < m.r) hitHero(h, m.dmg, m); dust(m.x, m.g.position.y, m.z, 20, m.r * 2.4); burst(m.x, m.g.position.y + .2, m.z, 12, 0x4a4038, m.r * 1.6, 7, .18); wave(m.x, m.g.position.y, m.z, m.r, 0xffb080, .3); shake = Math.max(shake, .35); sfx('pancada'); } scene.remove(m.g); m.g.children.forEach(c => c.material.dispose()); marks.splice(i, 1); } }
  for (let i = agenda.length - 1; i >= 0; i--) { const a = agenda[i]; if ((a.t -= dt) <= 0) { agenda.splice(i, 1); a.fn(); } }
}

/* ---------- Laço ---------- */
const focus = new THREE.Vector3(), look = new THREE.Vector3(); let expT = 0, warmT = 0, warmB = '', warm = [];
function tickThings(dt) {
  G.near = null; let best = 99; const { S } = G, L = G.lead;
  for (const t of things) {
    if (t.cd > 0) t.cd -= dt; const d = dist(t, L); if (t.g) { const on = d < 48 && (t.kind === 'bau' || (t.kind === 'medalha' ? S.q.tina === 1 && !S.gal.includes(t.id) : t.cd <= 0)); t.g.visible = on; if (on && t.kind === 'medalha') t.g.children[0].rotation.z = G.time * 1.5; if (on && t.g.lid) t.g.lid.rotation.x = lerp(t.g.lid.rotation.x, S.baus.includes(t.id) ? -1.9 : 0, .12); }
    if (d < t.r && d < best && usable(t)) { best = d; G.near = t; }
  }
  const T = G.mode === 'titulo'; for (const n of G.npcs) if (n.a) { let { x, z, y } = n; if (T && n.recruta) { [x, z] = TIT[n.id]; y = heightAt(x, z); n.fx = Math.sin(G.yaw); n.fz = Math.cos(G.yaw); } const d = Math.hypot(x - L.x, z - L.z); n.a.show(d < 55); if (d > 55) continue; if (d < 5 && !T) { n.fx = (L.x - x) / d; n.fz = (L.z - z) / d; } const [r, f] = facing(n); n.a.play('idle', (G.time * .26 + n.x) % 1 + (n.x < 0 && (G.time * .26 + n.x) % 1 < 0 ? 1 : 0), r, f); n.a.place(x, y, z); }
}
const TIT = { nilo: [.75, 5.4], luma: [-.75, 5.7], kaira: [-2.2, 5.1], dorn: [2.35, 4.9] };
function explorar(dt) {
  if ((expT -= dt) < 0) {
    expT = .5; const { S } = G, L = G.lead, cx = Math.floor((L.x + HALF) / TAM * 24), cz = Math.floor((L.z + HALF) / TAM * 24); let a = null; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const x = cx + i, z = cz + j, k = z * 24 + x; if (x >= 0 && z >= 0 && x < 24 && z < 24 && S.vis[k] !== '1') { a ||= S.vis.split(''); a[k] = '1'; } } if (a) S.vis = a.join('');
    for (const l of LOCAIS) if (!S.locais.includes(l.id) && dist(l, L) < 12) { S.locais.push(l.id); toast(l.nome, true); toast('Lugar descoberto'); sfx('nivel'); G.addXp(25); G.save(); }
  }
  // prepara aos poucos os sprites do bioma atual para não engasgar na hora do encontro
  if ((warmT -= dt) < 0) { warmT = .35; const b = biomeName(G.lead.x, G.lead.z); if (b !== warmB) { warmB = b; warm = [...new Set([...BANDOS[b], ...HABITAT[b]])]; } if (warm.length) { const s = getSheet(warm.shift()); useSheet(s, 0); trimSheets(G.S.opt.leve ? 10 : 16); } }
}
function act(a) {
  const L = G.lead; if (a.startsWith('heroi:') || a === 'trocar') { const l = G.heroes, o = a === 'trocar' ? [...l.slice(l.indexOf(L) + 1), ...l].find(h => h.hp > 0) : l.find(h => h.id === a.slice(6)); if (!o || o === L) return; if (o.hp <= 0) return toast(`${HEROIS[o.id].nome} ainda está no chão`); o.run = L.run; G.lead = o; sfx('clique'); wave(o.x, o.y, o.z, 1.3, 0xffc46a, .35); return; }
  if (a === 'menu') ui.openMenu(); else if (a === 'mapa') ui.openMenu('mapa'); else if (a === 'atacar') attack(L); else if (a === 'especial') especial(L); else if (a === 'pocao') drink(); else if (a[0] === 'm') cast(+a[1]); else if (a === 'usar') { if (G.near) use(G.near); }
  else if (a === 'rolar' && L.rcd <= 0) { const i = ui.axis(), c = Math.cos(G.yaw), s = Math.sin(G.yaw); let x = i.x * c + i.y * s, z = -i.x * s + i.y * c; const d = Math.hypot(x, z); if (d > .1) { x /= d; z /= d; } else { x = L.fx; z = L.fz; } Object.assign(L, { roll: .38, rcd: .66, rx: x, rz: z, fx: x, fz: z, atk: 0, hit: 0 }); dust(L.x, L.y, L.z, 8, 3); sfx('rolar'); }
}
let last = 0, saveT = 0, hudT = 0, slow = 0;
function frame(now) {
  requestAnimationFrame(frame); let dt = Math.min(.05, (now - last) / 1000 || .016); const real = dt; last = now;
  const play = G.mode === 'jogo', paused = ui.busy(), press = input.press.splice(0);
  G.time += real; G.yaw += input.yaw; G.pit = clamp(G.pit + input.pit, .16, .95); input.yaw = input.pit = 0; if (input.held.has('KeyZ')) G.yaw += real * 2; if (input.held.has('KeyX')) G.yaw -= real * 2; if (stop > 0) { stop -= real; dt = 0; }
  if (play && paused) { if (press.includes('menu') && !$('#painel').hidden) ui.closeMenu(); }
  if (play && !paused) {
    for (const a of press) { act(a); if (ui.busy()) break; } G.S.hora = (G.S.hora + dt / 540) % 1; G.mp = Math.min(G.maxMp, G.mp + dt * 2.6); G.buff = Math.max(0, G.buff - dt); G.luta -= dt; for (let i = 0; i < 4; i++) G.cds[i] = Math.max(0, G.cds[i] - dt);
    if (dt) { for (const h of G.heroes) stepHero(h, dt); for (const e of [...E]) if (e.hp > 0) stepEnemy(e, dt); G.fauna.step(dt); stepShots(dt); populate(dt); explorar(dt); } if ((saveT += real) > 12) { saveT = 0; G.save(); }
  }
  if (!paused) { tickParts(dt); for (let i = fx.length - 1; i >= 0; i--) { const f = fx[i]; f.t += dt; const k = Math.min(1, f.t / f.dur); if (dt || f.t === 0) f.tick(k); if (k >= 1) { scene.remove(f.mesh); f.mesh.traverse(m => m.material && m.material !== MT.veio && m.material.dispose()); fx.splice(i, 1); } } }

  const L = G.lead, title = G.mode === 'titulo', pit = title ? .2 : G.pit; if (title) { G.yaw = .1 + Math.sin(G.time * .14) * .22; for (const h of G.heroes) { [h.x, h.z] = TIT[h.id]; h.fx = Math.sin(G.yaw); h.fz = Math.cos(G.yaw); } }
  G.stretch = 1 / Math.cos(clamp(pit + .02, 0, .9)); uSunA.value = Math.atan2(G.world.sdir.x, G.world.sdir.z) - G.yaw;
  for (const h of G.heroes) drawHero(h, real); for (const e of E) drawEnemy(e, real); G.fauna.draw(real); tickThings(paused ? 0 : dt);

  // câmera
  const k = 1 - Math.exp(-7 * real); const bx = G.boss ? (G.boss.x - L.x) * .38 : L.fx * .6, bz = G.boss ? (G.boss.z - L.z) * .38 : L.fz * .6; focus.x = lerp(focus.x, L.x + bx, k); focus.y = lerp(focus.y, L.y, k); focus.z = lerp(focus.z, L.z + bz, k); if (title) focus.set(0, heightAt(0, 5), 4.6);
  const D = (title ? (W < HH ? 11.5 : 8.6) : G.boss ? 18 : G.luta > 0 ? 15 : 13) * (1 + input.zoom) * (W < HH ? 1.02 : 1); G.D = lerp(G.D || D, D, 1 - Math.exp(-2.2 * real)); shake = Math.max(0, shake - real * 2.4); const q = shake * shake * .45; hurtK = Math.max(0, hurtK - real * 2.5); post.uniforms.hurt.value = hurtK;
  const alvo = title ? 1.5 : 1.15, lado = title && W > HH ? -2.1 : 0; camera.position.set(focus.x + Math.sin(G.yaw) * Math.cos(pit) * G.D + rand(-q, q), focus.y + alvo + Math.sin(pit) * G.D + rand(-q, q), focus.z + Math.cos(G.yaw) * Math.cos(pit) * G.D); camera.position.y = Math.max(camera.position.y, heightAt(camera.position.x, camera.position.z) + .9, .7);
  look.set(focus.x, focus.y + alvo, focus.z); if (lado) { const ox = Math.cos(G.yaw) * lado, oz = -Math.sin(G.yaw) * lado; look.x += ox; look.z += oz; camera.position.x += ox; camera.position.z += oz; } camera.lookAt(look); camera.updateMatrixWorld();
  U.uYaw.value = G.yaw; U.uUp.value.set(0, 1, 0).applyQuaternion(camera.quaternion); U.uP.value.set(L.x, L.y + 1, L.z).applyMatrix4(camera.matrixWorldInverse); if (title) U.uP.value.set(0, 0, -.5); U.uPush.value.set(L.x, L.y, L.z);
  const bio = biomeName(focus.x, focus.z); G.world.update(real, G.time, title ? .775 : G.S.hora, focus, bio, camera); post.uniforms.tom.value.setScalar(lerp(1, 2, G.world.night)); setMood(title ? 'titulo' : G.boss ? 'chefe' : bio, !!G.boss); tickMusic();
  ui.tickNumbers(real, project); if (play && (hudT += real) > .07) { hudT = 0; ui.tickHud(); } render();

  // se o aparelho não acompanhar, liga o modo leve sozinho
  if (play && !paused && !G.S.opt.leve && !document.hidden) { slow = real > .042 ? slow + real : Math.max(0, slow - real * .5); if (slow > 3.5) { G.setOpt('leve', true); toast('Gráficos leves ligados. Mude em Ajustes.'); } }
}

/* ---------- Início ---------- */
function begin(fresh) {
  if (fresh) G.S = { ...novo(), opt: G.S.opt }; const { S } = G; startAudio(); setSound(S.opt.som); for (const k of S.lit) G.world.setLit(k); G.world.barrier.visible = story.acesos(S) < 5 && !S.lit.includes('mae'); G.refresh();
  for (const id of S.herois.slice(2)) G.recrutar(id); G.heal(); G.yaw = .35; G.pit = .5; G.D = 0; warp(S.x, S.z); G.mode = 'jogo'; $('#titulo').hidden = true; ui.partyHud(); ui.showHud(true); applyQuality(); input.press.length = 0; ui.tickHud(); G.save(); if (!S.q.intro) story.intro(G);
}
const progress = (t, k) => { $('#carregando span').textContent = t; $('#carregando u').style.width = k * 100 + '%'; return new Promise(r => setTimeout(r, 20)); };
async function boot() {
  $('#titulo').classList.add('carga'); initBaker(renderer); gear(); await progress('Abrindo o mapa', .05); G.world = await createWorld(scene, progress);
  G.fauna = createFauna(G, { actor: id => new Actor(id), discover, hitHero, gain, facing, sfx }); await progress('Vestindo os heróis', .93); for (const id of ['nilo', 'luma']) { G.heroes.push(hero(id, ...TIT[id])); await progress('Vestindo os heróis', .95); } G.lead = G.heroes[0]; povoar(); await progress('Acendendo a fogueira', 1);
  ui.setupInput(); ui.initUI(G); G.refresh(); G.heal(); applyQuality(); addEventListener('resize', resize); document.addEventListener('visibilitychange', () => { if (document.hidden) G.save(); }); addEventListener('pagehide', G.save);
  const tem = !!load(); $('#titulo').classList.remove('carga'); $('#carregando').hidden = true; $('#titulo nav').hidden = false; $('#continuar').hidden = !tem; $('#continuar').onclick = () => begin(false);
  let sure = false; $('#nova').onclick = e => { if (tem && !sure) { sure = true; e.target.textContent = 'Apagar jogo salvo e começar?'; return; } begin(true); }; if (!tem) $('#nova').classList.add('forte'); requestAnimationFrame(frame);
}
boot();
