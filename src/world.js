// A ilha: relevo, biomas, árvores, vila, faróis, água, capim e ciclo do dia.
import * as THREE from '../vendor/three.module.min.js';
import { clamp, lerp, smooth, noise, hash, rng } from './util.js';
import { grassTexture, leafTexture, glowTexture } from './sprites.js';

export const POI = {
  vila: { x: 0, z: 0, r: 17, nome: 'Vila Maré Mansa' },
  floresta: { x: -72, z: 8, r: 12, nome: 'Farol do Musgo', cor: 0x8dff9a, faixa: 0x3f8f5a },
  deserto: { x: 72, z: 12, r: 12, nome: 'Farol da Duna', cor: 0xffc45a, faixa: 0xd8703a },
  neve: { x: 4, z: -74, r: 12, nome: 'Farol do Gelo', cor: 0x8fe4ff, faixa: 0x3f74b8 },
  mae: { x: 0, z: 76, r: 13, nome: 'Farol-Mãe', cor: 0xfff0c0, faixa: 0xc8433a },
};
const PATHS = [
  [[0, 0], [-22, 6], [-44, -4], [-72, 8]], [[0, 0], [24, -5], [46, 8], [72, 12]],
  [[0, 0], [8, -24], [-6, -48], [4, -74]], [[0, 0], [-7, 26], [8, 50], [0, 76]],
];
const LAKES = [[-34, -36, 10], [36, 46, 9]];
const N = 121, CELL = 2, HALF = 120;

export function pathDist(x, z) {
  let best = 99;
  for (const p of PATHS) for (let i = 0; i < p.length - 1; i++) {
    const [ax, az] = p[i], [bx, bz] = p[i + 1], dx = bx - ax, dz = bz - az;
    const t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz));
    best = Math.min(best, Math.hypot(x - ax - dx * t, z - az - dz * t));
  }
  return best + noise(x * .25, z * .25) * .7;
}
export function biomes(x, z) {
  const n = noise(x * .07, z * .07) * 6;
  const neve = smooth(-34, -44, z + n);
  const deserto = smooth(34, 44, x + n) * (1 - neve);
  const floresta = smooth(-26, -36, x + n) * (1 - neve);
  return { neve, deserto, floresta };
}
export function biomeName(x, z) {
  const b = biomes(x, z);
  return b.neve > .5 ? 'neve' : b.deserto > .5 ? 'deserto' : b.floresta > .5 ? 'floresta' : 'campo';
}
function rawHeight(x, z) {
  const b = biomes(x, z), d = Math.hypot(x, z) + noise(x * .05, z * .05) * 9;
  const land = 1 - smooth(90, 112, d);
  let h = 1.7 + noise(x * .045 + 9, z * .045) * .9 + noise(x * .13, z * .13) * .25;
  h += b.neve * (2.2 + noise(x * .08, z * .08 + 40) * 1.9) + b.deserto * (Math.sin(x * .22 + noise(x * .05, z * .05) * 4) * .9 + .5) + b.floresta * noise(x * .1, z * .1 + 7) * .7;
  h = Math.max(h, .8);
  for (const [lx, lz, r] of LAKES) h = lerp(-1.6, h, smooth(r * .5, r + 2, Math.hypot(x - lx, z - lz) + noise(x * .3, z * .3)));
  h = lerp(-3, h, land);
  for (const k in POI) {
    const p = POI[k];
    h = lerp(k === 'neve' ? 3.6 : 1.9, h, smooth(p.r, p.r + 9, Math.hypot(x - p.x, z - p.z)));
  }
  return h;
}
const H = new Float32Array(N * N);
for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) H[j * N + i] = rawHeight(i * CELL - HALF, j * CELL - HALF);

// Altura exata da malha (mesmos triângulos que são desenhados).
export function heightAt(x, z) {
  const gx = clamp((x + HALF) / CELL, 0, N - 1.001), gz = clamp((z + HALF) / CELL, 0, N - 1.001);
  const i = Math.floor(gx), j = Math.floor(gz), u = gx - i, v = gz - j;
  const a = H[j * N + i], b = H[(j + 1) * N + i], c = H[(j + 1) * N + i + 1], d = H[j * N + i + 1];
  return u + v < 1 ? a + (d - a) * u + (b - a) * v : c + (b - c) * (1 - u) + (d - c) * (1 - v);
}

/* ---------- Colisão ---------- */
const buckets = new Map(), bk = (x, z) => Math.floor(x / 8) * 1000 + Math.floor(z / 8);
function addCollider(x, z, r) {
  const c = { x, z, r }, seen = new Set();
  for (const dx of [-r, 0, r]) for (const dz of [-r, 0, r]) {
    const k = bk(x + dx, z + dz);
    if (!seen.has(k)) { seen.add(k); buckets.has(k) || buckets.set(k, []); buckets.get(k).push(c); }
  }
  return c;
}
export function collide(o, r) {
  for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) {
    const list = buckets.get((Math.floor(o.x / 8) + dx) * 1000 + Math.floor(o.z / 8) + dz);
    if (list) for (const c of list) {
      const ex = o.x - c.x, ez = o.z - c.z, d = Math.hypot(ex, ez), m = c.r + r;
      if (d < m) { if (d < .001) o.x += m; else { o.x = c.x + ex / d * m; o.z = c.z + ez / d * m; } }
    }
  }
}
export const walkable = (x, z) => heightAt(x, z) > .12;
export function move(o, dx, dz, r = .4) {
  if (walkable(o.x + dx, o.z)) o.x += dx;
  if (walkable(o.x, o.z + dz)) o.z += dz;
  const ox = o.x, oz = o.z;
  collide(o, r);
  if (!walkable(o.x, o.z)) { o.x = ox; o.z = oz; }
}

/* ---------- Materiais ---------- */
export const U = {
  uYaw: { value: 0 }, uTime: { value: 0 }, uP: { value: new THREE.Vector3(0, 0, -10) },
  uUp: { value: new THREE.Vector3(0, 1, 0) }, uGround: { value: null }, uPush: { value: new THREE.Vector3() },
};
const CUT = `
  { vec3 q = -vViewPosition; float dd = distance(q.xy / -q.z, uP.xy / -uP.z);
    if (-q.z < -uP.z - 1.3 && dd < .17) { float ch = mod(floor(gl_FragCoord.x) + floor(gl_FragCoord.y), 2.); if (dd < .115 || ch < .5) discard; } }`;
function patch(mat, { ground, card, cut } = {}) {
  mat.onBeforeCompile = s => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vWp; uniform float uYaw, uTime; uniform vec3 uUp, uPush; attribute float aCell;')
      .replace('#include <fog_vertex>', '#include <fog_vertex>\nvWp = (modelMatrix * vec4(transformed, 1.)).xyz;');
    if (card) s.vertexShader = s.vertexShader
      .replace('#include <uv_vertex>', '#include <uv_vertex>\n' + (card === 'grass' ? 'vMapUv.x = (vMapUv.x + aCell) * .25;' : ''))
      .replace('#include <begin_vertex>', `
        vec3 ori = instanceMatrix[3].xyz; vec3 rgt = vec3(cos(uYaw), 0., -sin(uYaw));
        float wind = sin(uTime * 1.7 + ori.x * .35 + ori.z * .25) * .5 + sin(uTime * 3.1 + ori.x) * .2;
        vec3 transformed = ${card === 'grass'
    ? `rgt * (position.x + wind * .16 * position.y) + vec3(0., position.y, 0.);
        vec2 away = ori.xz - uPush.xz; float pd = length(away); transformed.xz += away / max(pd, .1) * smoothstep(1.1, .2, pd) * position.y * .8;`
    : 'rgt * (position.x + wind * .1) + uUp * (position.y + wind * .05);'}`);
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>
        varying vec3 vWp; uniform vec3 uP; uniform sampler2D uGround;
        float h3(vec3 p) { p = fract(p * .1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }`)
      .replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>' + (cut ? CUT : ''));
    if (ground) s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', `
        vec2 cell = floor(vWp.xz * 7.); float r1 = h3(vec3(cell, 1.)), r2 = h3(vec3(cell, 7.)), r3 = h3(vec3(floor(cell / 3.), 3.));
        vec2 guv = ((cell + .5) / 7. + (vec2(r1, r2) - .5) * .75 + 120.) / 240.;
        diffuseColor.rgb = texture2D(uGround, guv).rgb * (.93 + r3 * .1 + (r1 > .9 ? .09 : 0.));`);
    else if (!card) s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
        diffuseColor.rgb *= .9 + .2 * h3(floor(vWp * 6. + .037));`);
  };
  mat.customProgramCacheKey = () => `p${ground ? 1 : 0}${card || ''}${cut ? 1 : 0}`;
  return mat;
}

/* ---------- Geometria estática agrupada por região ---------- */
const chunks = new Map(), C = new THREE.Color(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler();
const v3 = (x, y, z) => new THREE.Vector3(x, y, z);
function solid(geo, color, x, y, z, { rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1 } = {}, root) {
  let g = geo.index ? geo.toNonIndexed() : geo.clone();
  M.compose(v3(x, y, z), Q.setFromEuler(E.set(rx, ry, rz)), v3(sx, sy, sz));
  g.applyMatrix4(M);
  if (root) g.applyMatrix4(root);
  g.computeVertexNormals();
  g.computeBoundingBox();
  const c = g.boundingBox.getCenter(v3(0, 0, 0)), k = Math.floor(c.x / 40) + ',' + Math.floor(c.z / 40);
  let b = chunks.get(k); if (!b) chunks.set(k, b = { p: [], n: [], c: [] });
  C.set(color);
  const P = g.attributes.position.array, Nn = g.attributes.normal.array;
  for (let i = 0; i < P.length; i++) { b.p.push(P[i]); b.n.push(Nn[i]); }
  for (let i = 0; i < P.length / 3; i++) b.c.push(C.r, C.g, C.b);
}
const G = {
  box: new THREE.BoxGeometry(1, 1, 1), ico: new THREE.IcosahedronGeometry(1, 0), ico1: new THREE.IcosahedronGeometry(1, 1),
  trunk: new THREE.CylinderGeometry(.6, 1, 1, 6), cone: new THREE.ConeGeometry(1, 1, 7), cyl: new THREE.CylinderGeometry(1, 1, 1, 14),
  taper: new THREE.CylinderGeometry(.9, 1, 1, 14), roof: new THREE.ConeGeometry(1, 1, 14),
  prism: (() => { const s = new THREE.Shape([new THREE.Vector2(-.5, 0), new THREE.Vector2(.5, 0), new THREE.Vector2(0, 1)]); return new THREE.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false }).translate(0, 0, -.5); })(),
};

export function createWorld(scene) {
  const R = rng(20260), leaves = [], glows = [], lights = {};
  const glowTex = glowTexture();
  const glow = (x, y, z, s, color, op = 1) => {
    const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: op, fog: false }));
    m.position.set(x, y, z); m.scale.setScalar(s); m.userData.op = op; scene.add(m); return m;
  };

  /* chão */
  const S = 512, cv = document.createElement('canvas'); cv.width = cv.height = S;
  const ctx = cv.getContext('2d'), img = ctx.createImageData(S, S);
  const rgb = h => [h >> 16, (h >> 8) & 255, h & 255];
  const PAL = { campo: rgb(0x86b84c), campo2: rgb(0x9cc658), floresta: rgb(0x4a8a4c), floresta2: rgb(0x3a7547), deserto: rgb(0xf0c27a), deserto2: rgb(0xe3a861), neve: rgb(0xeaf2fa), neve2: rgb(0xcfdff0), praia: rgb(0xf5dfa6), trilha: rgb(0xcfa068), fundo: rgb(0x2f8a90), pedra: rgb(0xb9b2ac), pedra2: rgb(0xa39c9c) };
  const mix = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
  const step = t => Math.round(clamp(t) * 3) / 3;
  for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) {
    const x = (i + .5) / S * 240 - 120, z = (j + .5) / S * 240 - 120, h = heightAt(x, z);
    let c;
    if (h < -.5) c = PAL.fundo;
    else {
      const b = biomes(x, z), n = step(noise(x * .12, z * .12) * .5 + .5);
      c = mix(PAL.campo, PAL.campo2, n);
      c = mix(c, mix(PAL.floresta, PAL.floresta2, n), step(b.floresta));
      c = mix(c, mix(PAL.deserto, PAL.deserto2, n), step(b.deserto));
      c = mix(c, mix(PAL.neve, PAL.neve2, n), step(b.neve));
      if (h < .75) c = mix(PAL.praia, c, step((h - .45) / .3));
      const pd = pathDist(x, z);
      if (pd < 1.9 && h > .3) c = mix(PAL.trilha, c, step((pd - 1.2) / .7) * .8);
      for (const k in POI) {
        const p = POI[k], d = Math.hypot(x - p.x, z - p.z);
        if (k === 'vila' ? d < 7 : d < 11.5) c = (Math.floor(x * .8) + Math.floor(z * .8)) % 2 ? PAL.pedra : PAL.pedra2;
        if (k === 'vila' && d >= 7 && d < 8.5) c = PAL.trilha;
      }
    }
    const o = (j * S + i) * 4; img.data[o] = c[0]; img.data[o + 1] = c[1]; img.data[o + 2] = c[2]; img.data[o + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  const groundTex = new THREE.CanvasTexture(cv);
  groundTex.flipY = false; groundTex.magFilter = groundTex.minFilter = THREE.NearestFilter; groundTex.generateMipmaps = false; groundTex.colorSpace = THREE.SRGBColorSpace;
  U.uGround.value = groundTex;
  const groundColor = (x, z) => {
    const o = (clamp(Math.floor((z + 120) / 240 * S), 0, S - 1) * S + clamp(Math.floor((x + 120) / 240 * S), 0, S - 1)) * 4;
    return [img.data[o], img.data[o + 1], img.data[o + 2]];
  };
  const tg = new THREE.PlaneGeometry(240, 240, N - 1, N - 1).rotateX(-Math.PI / 2);
  for (let i = 0; i < N * N; i++) tg.attributes.position.setY(i, H[i]);
  tg.computeVertexNormals();
  const ground = new THREE.Mesh(tg, patch(new THREE.MeshLambertMaterial(), { ground: true }));
  ground.receiveShadow = true; scene.add(ground);

  /* água */
  const hd = new Uint8Array(N * N); H.forEach((h, i) => { hd[i] = clamp((h + 3) / 4) * 255; });
  const hTex = new THREE.DataTexture(hd, N, N, THREE.RedFormat); hTex.unpackAlignment = 1; hTex.magFilter = hTex.minFilter = THREE.LinearFilter; hTex.needsUpdate = true;
  const wU = { uTime: U.uTime, tH: { value: hTex }, uFog: { value: new THREE.Color() }, uLight: { value: new THREE.Color(1, 1, 1) }, uNear: { value: 30 }, uFar: { value: 70 } };
  const water = new THREE.Mesh(new THREE.PlaneGeometry(520, 520).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
    uniforms: wU, transparent: true, depthWrite: true,
    vertexShader: 'varying vec3 w; varying float vd; void main(){ w=(modelMatrix*vec4(position,1.)).xyz; vec4 m=viewMatrix*vec4(w,1.); vd=-m.z; gl_Position=projectionMatrix*m; }',
    fragmentShader: `varying vec3 w; varying float vd; uniform float uTime,uNear,uFar; uniform sampler2D tH; uniform vec3 uFog,uLight;
      float h2(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
      float n2(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y); }
      void main(){
        vec2 p=floor(w.xz*7.)/7.; float t=floor(uTime*8.)/8.;
        float h=texture2D(tH,(p+121.)/242.).r*4.-3.; if(max(abs(w.x),abs(w.z))>119.) h=-3.;
        float n=n2(p*.7+vec2(t*.35,t*.2))+n2(p*1.6-vec2(t*.3,-t*.25))*.5;
        vec3 c=mix(vec3(.035,.23,.33),vec3(.12,.55,.58),smoothstep(-2.4,-.1,h));
        c=mix(c,c*1.35+.03,step(.98,n)); if(n>1.24) c=mix(c,vec3(.75,.95,.95),.6);
        float wave=h+.35+sin(t*1.3+n*3.)*.16; float foam=step(.0,wave)*step(wave,.13)+step(.28+n*.1,wave);
        c=mix(c,vec3(.88,.98,.95),clamp(foam,0.,1.)*.85);
        c*=uLight; c=mix(c,uFog,smoothstep(uNear,uFar,vd));
        gl_FragColor=vec4(c,mix(.93,.62,smoothstep(-1.4,0.,h)));
      }` }));
  water.position.y = 0; scene.add(water);

  /* peças do cenário */
  const rock = (x, z, s, col = 0x8f8b9c) => {
    solid(G.ico, col, x, heightAt(x, z) + s * .25, z, { rx: R() * 3, ry: R() * 3, sx: s, sy: s * .8, sz: s * (.7 + R() * .5) });
    if (s > .5) addCollider(x, z, s * .85);
  };
  const oak = (x, z, s, cols) => {
    const y = heightAt(x, z), lean = (R() - .5) * .16;
    solid(G.trunk, 0x7a5138, x, y + 1.1 * s, z, { sx: .3 * s, sz: .3 * s, sy: 2.6 * s, rz: lean });
    addCollider(x, z, .45 * s);
    for (const [bx, by, bz, r] of [[0, 3.1, 0, 1.35], [.9, 2.6, .3, .95], [-.8, 2.7, -.4, 1]]) {
      const cx = x + bx * s, cy = y + by * s, cz = z + bz * s, rr = r * s;
      solid(G.ico1, cols[0], cx, cy, cz, { ry: R() * 3, sx: rr, sy: rr * .85, sz: rr });
      const n = r > 1.2 ? 24 : 15;
      for (let i = 0; i < n; i++) {
        const t = 1 - (i + .5) / n * 1.7, a = i * 2.4 + x, q = Math.sqrt(1 - t * t);
        const l = clamp((t + .75) / 1.7 + q * Math.cos(a - .8) * .22);
        leaves.push([cx + Math.cos(a) * q * rr, cy + t * rr * .85, cz + Math.sin(a) * q * rr, (1 + R() * .45) * s, l < .33 ? cols[1] : l < .68 ? cols[2] : cols[3]]);
      }
    }
  };
  const pine = (x, z, s, snow) => {
    const y = heightAt(x, z), a = R() * 3;
    solid(G.trunk, 0x5f4438, x, y + .6 * s, z, { sx: .26 * s, sz: .26 * s, sy: 1.4 * s });
    addCollider(x, z, .5 * s);
    [[1.5, 1.45, 1.7], [2.5, 1.12, 1.5], [3.4, .75, 1.4]].forEach(([h, r, l], i) => {
      solid(G.cone, i % 2 ? 0x2f6a5c : 0x285a54, x, y + h * s, z, { ry: a + i, sx: r * s, sy: l * s, sz: r * s });
      if (snow) solid(G.cone, 0xf2f8ff, x, y + (h + l * .19) * s, z, { ry: a + i, sx: r * .66 * s, sy: l * .66 * s, sz: r * .66 * s });
    });
  };
  const cactus = (x, z, s) => {
    const y = heightAt(x, z), c = 0x5a9a58, r = R() * 6;
    solid(G.box, c, x, y + 1 * s, z, { ry: r, sx: .5 * s, sy: 2.3 * s, sz: .5 * s });
    for (const k of [-1, 1]) {
      const ax = Math.cos(r) * k, az = -Math.sin(r) * k, h = (k > 0 ? 1.1 : .75) * s;
      solid(G.box, c, x + ax * .45 * s, y + h, z + az * .45 * s, { ry: r, sx: .6 * s, sy: .34 * s, sz: .34 * s });
      solid(G.box, 0x6fb066, x + ax * .75 * s, y + h + .35 * s, z + az * .75 * s, { ry: r, sx: .34 * s, sy: .95 * s, sz: .34 * s });
    }
    solid(G.box, 0xff6f91, x, y + 2.22 * s, z, { ry: r, sx: .3 * s, sy: .2 * s, sz: .3 * s });
    addCollider(x, z, .5 * s);
  };
  const palm = (x, z, s) => {
    const y = heightAt(x, z), a = R() * 6;
    let px = x, pz = z, py = y;
    for (let i = 0; i < 4; i++) { solid(G.trunk, i % 2 ? 0xa87a4c : 0x96693f, px, py + .5 * s, pz, { sx: .22 * s, sz: .22 * s, sy: 1.15 * s }); px += Math.cos(a) * .2 * s; pz += Math.sin(a) * .2 * s; py += .95 * s; }
    for (let i = 0; i < 7; i++) {
      const b = i / 7 * Math.PI * 2, c = i % 2 ? 0x5fa84e : 0x478f4a;
      solid(G.box, c, px + Math.cos(b) * .75 * s, py + .1 * s, pz + Math.sin(b) * .75 * s, { ry: -b, rz: .12, sx: 1.5 * s, sy: .08, sz: .45 * s });
      solid(G.box, c, px + Math.cos(b) * 1.75 * s, py - .16 * s, pz + Math.sin(b) * 1.75 * s, { ry: -b, rz: -.65, sx: .95 * s, sy: .07, sz: .34 * s });
    }
    addCollider(x, z, .35 * s);
  };

  // vegetação espalhada
  for (let gx = -104; gx <= 104; gx += 4.6) for (let gz = -104; gz <= 104; gz += 4.6) {
    const x = gx + (R() - .5) * 4, z = gz + (R() - .5) * 4, h = heightAt(x, z), r = R();
    if (h < .5 || pathDist(x, z) < 3.4) continue;
    let near = false;
    for (const k in POI) if (Math.hypot(x - POI[k].x, z - POI[k].z) < POI[k].r + (k === 'vila' ? 4 : 2.5)) near = true;
    if (near) continue;
    const b = biomeName(x, z), s = .85 + R() * .5;
    if (h < .85) { if (r < .22 && b !== 'neve') palm(x, z, s); else if (r < .3) rock(x, z, .4 + R() * .6); continue; }
    if (b === 'floresta') { if (r < .5) oak(x, z, s * 1.12, [0x2b5a40, 0x2f6b48, 0x46914f, 0x82bf5c]); else if (r < .58) rock(x, z, .5 + R() * .7, 0x7d8a80); }
    else if (b === 'neve') { if (r < .34) pine(x, z, s * 1.1, true); else if (r < .43) rock(x, z, .6 + R(), 0x9fb0c8); }
    else if (b === 'deserto') { if (r < .12) cactus(x, z, s); else if (r < .22) rock(x, z, .5 + R() * 1.1, 0xc98a5c); }
    else if (r < .1) oak(x, z, s, [0x4f7f3a, 0x5b8f3e, 0x86b84a, 0xc4dc6a]);
    else if (r < .15) oak(x, z, s, [0xa8482f, 0xb9502f, 0xe07a3a, 0xffb85a]);
    else if (r < .19) rock(x, z, .4 + R() * .5);
  }

  /* faróis */
  for (const id of ['floresta', 'deserto', 'neve', 'mae']) {
    const p = POI[id], y = heightAt(p.x, p.z), k = id === 'mae' ? 1.45 : 1, hgt = 7 * k, r = 1.7 * k;
    solid(G.cyl, 0x8a8494, p.x, y + .25, p.z, { sx: r + 1.3, sy: .6, sz: r + 1.3 });
    solid(G.cyl, 0xa8a2ae, p.x, y + .65, p.z, { sx: r + .7, sy: .4, sz: r + .7 });
    for (let i = 0; i < 5; i++) solid(G.taper, i % 2 ? p.faixa : 0xf3ead8, p.x, y + .8 + (i + .5) * hgt / 5, p.z, { sx: r * (1 - i * .09), sz: r * (1 - i * .09), sy: hgt / 5 });
    const top = y + .8 + hgt;
    solid(G.cyl, 0x4d465c, p.x, top + .12, p.z, { sx: r * .92, sy: .25, sz: r * .92 });
    solid(G.roof, p.faixa, p.x, top + 1.95, p.z, { sx: r * .85, sy: 1.1, sz: r * .85 });
    for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; solid(G.box, 0x4d465c, p.x + Math.cos(a) * r * .6, top + .8, p.z + Math.sin(a) * r * .6, { ry: -a, sx: .12, sy: 1.3, sz: .12 }); }
    solid(G.box, 0x5a3a2c, p.x, y + 1.5, p.z + r * .96, { sx: .95, sy: 1.5, sz: .25 });
    solid(G.box, 0xe0a33a, p.x + .28, y + 1.5, p.z + r * .96 + .15, { sx: .12, sy: .12, sz: .08 });
    addCollider(p.x, p.z, r + .9);
    for (let i = 0; i < 12; i++) {
      const a = i / 12 * 6.283 + .26, x = p.x + Math.cos(a) * (p.r - 1.2), z = p.z + Math.sin(a) * (p.r - 1.2);
      if (pathDist(x, z) < 3) continue;
      const h = .7 + R() * 2.4;
      solid(G.box, 0x9a94a2, x, y + h / 2, z, { ry: a, sx: .9, sy: h, sz: .9 }); solid(G.box, 0xb8b2bc, x, y + .15, z, { ry: a, sx: 1.25, sy: .4, sz: 1.25 });
      addCollider(x, z, .75);
    }
    const lampMat = new THREE.MeshBasicMaterial({ color: 0x3a3550 });
    const lamp = new THREE.Mesh(G.cyl, lampMat); lamp.position.set(p.x, top + .8, p.z); lamp.scale.set(r * .42, 1.1, r * .42); scene.add(lamp);
    const beam = new THREE.Group(); beam.position.set(p.x, top + .8, p.z); beam.visible = false; scene.add(beam);
    for (const s of [0, Math.PI]) {
      const g = new THREE.CylinderGeometry(.35, 3, 26, 10, 1, true).rotateZ(Math.PI / 2).translate(13, 0, 0).rotateY(s);
      beam.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: p.cor, transparent: true, opacity: .11, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false })));
    }
    const gl = glow(p.x, top + .8, p.z, 7 * k, p.cor, .9); gl.visible = false;
    lights[id] = { lampMat, beam, gl, lit: false };
  }
  // barreira de sombra em volta do Farol-Mãe
  const barrier = new THREE.Mesh(new THREE.CylinderGeometry(14, 14, 7, 40, 1, true), new THREE.ShaderMaterial({
    uniforms: { uTime: U.uTime }, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: 'varying vec2 u; void main(){ u=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec2 u; uniform float uTime; void main(){ vec2 p=floor(u*vec2(220.,20.)); float t=floor(uTime*6.);
      float n=sin(p.x*.35+t*.5)+sin(p.x*.13-t*.3)+sin(p.y*.8-t*.7+p.x*.2); float a=(1.-u.y)*.85+n*.12-.05; a=floor(a*5.)/5.; if(a<.1) discard;
      gl_FragColor=vec4(mix(vec3(.03,.01,.09),vec3(.32,.14,.6),step(1.4,n)),a); }` }));
  barrier.position.set(POI.mae.x, heightAt(0, 76) + 3.4, POI.mae.z); scene.add(barrier);

  /* vila */
  const winMat = new THREE.MeshBasicMaterial({ color: 0xffd98a }), wins = [];
  const house = (x, z, ry, wall, roof, w = 4.6, d = 3.8) => {
    const y = heightAt(x, z), root = new THREE.Matrix4().makeRotationY(ry).setPosition(x, y, z), put = (g, c, a, b, e, o) => solid(g, c, a, b, e, o, root);
    put(G.box, 0x9a92a0, 0, .2, 0, { sx: w + .3, sy: .6, sz: d + .3 });
    put(G.box, wall, 0, 1.6, 0, { sx: w, sy: 2.4, sz: d });
    for (const a of [-1, 1]) for (const b of [-1, 1]) put(G.box, 0x6a4636, a * w / 2, 1.6, b * d / 2, { sx: .24, sy: 2.5, sz: .24 });
    put(G.box, 0x6a4636, 0, 2.72, 0, { sx: w + .15, sy: .2, sz: d + .15 });
    put(G.prism, wall, 0, 2.8, 0, { sx: d * .96, sy: 1.9, sz: w * .96, ry: Math.PI / 2 });
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) {
      const t = i / 4; put(G.box, i % 2 ? roof[0] : roof[1], 0, 2.72 + (t + .125) * 2.05, s * (d / 2 + .3) * (1 - t - .125), { rx: s * .76, sx: w + .8, sy: .16, sz: .92 });
    }
    put(G.box, roof[0], 0, 4.85, 0, { sx: w + .9, sy: .22, sz: .3 });
    put(G.box, 0x8a8494, w * .28, 4.6, -d * .2, { sx: .6, sy: 1.6, sz: .6 });
    put(G.box, 0x5a3a2c, 0, 1.15, d / 2 + .06, { sx: 1, sy: 1.75, sz: .14 }); put(G.box, 0xe0a33a, .3, 1.15, d / 2 + .16, { sx: .12, sy: .12, sz: .08 });
    for (const s of [-1, 1]) {
      put(G.box, 0xf4e6c8, s * 1.5, 1.7, d / 2 + .04, { sx: 1, sy: .95, sz: .12 });
      const m = new THREE.Mesh(G.box, winMat); m.applyMatrix4(new THREE.Matrix4().compose(v3(s * 1.5, 1.7, d / 2 + .08), new THREE.Quaternion(), v3(.74, .7, .12)).premultiply(root)); scene.add(m);
      put(G.box, 0x8a5a3c, s * 1.5, 1.12, d / 2 + .22, { sx: 1.1, sy: .25, sz: .35 });
      for (let i = 0; i < 3; i++) put(G.box, [0xff6a4a, 0xffd23f, 0xff9ac0][i], s * 1.5 - .32 + i * .32, 1.32, d / 2 + .24, { sx: .2, sy: .22, sz: .2 });
      wins.push(v3(s * 1.5, 1.7, d / 2 + .5).applyMatrix4(root));
    }
    const off = v3(w * .26, 0, 0).applyAxisAngle(v3(0, 1, 0), ry);
    addCollider(x + off.x, z + off.z, d * .55); addCollider(x - off.x, z - off.z, d * .55);
  };
  house(-9, -9.5, .55, 0xf4e2c0, [0xb8453a, 0xd85f48]); house(9.5, -10, -.5, 0xe9d3b0, [0x2f7391, 0x4a94ac]);
  house(-14.2, 10, 1.9, 0xf6e8cc, [0x4f8f58, 0x6fae66]); house(14, 4.5, -1.35, 0xeedbb8, [0xc9822f, 0xe8a24a]);
  house(-3.2, -15, .12, 0xf4e2c0, [0x7a4a8a, 0x9a68a8], 5.4, 4);
  const vy = heightAt(0, 0);
  for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283; solid(G.ico, 0x8f8b9c, Math.cos(a) * 1.05, vy + .12, Math.sin(a) * 1.05, { ry: a, sx: .32, sy: .28, sz: .32 }); }
  for (const a of [0, 1.05, 2.1]) solid(G.box, 0x6a4636, 0, vy + .25, 0, { ry: a, sx: 1.4, sy: .22, sz: .24 });
  addCollider(0, 0, .9);
  const fire = [glow(0, vy + .7, 0, 2.6, 0xff8a3a), glow(0, vy + .95, 0, 1.4, 0xffe08a)];
  for (const [x, z, a] of [[-3, 1.4, .4], [3, 1.4, -.4], [0, -3.2, 0]]) { solid(G.box, 0x8a5a3c, x, vy + .4, z, { ry: a + (x ? Math.PI / 2 : 0), sx: 1.9, sy: .2, sz: .55 }); solid(G.box, 0x6a4636, x, vy + .18, z, { ry: a + (x ? Math.PI / 2 : 0), sx: 1.4, sy: .36, sz: .36 }); addCollider(x, z, .6); }
  // poço, bancas e postes
  solid(G.cyl, 0x9a94a2, 11, vy + .45, 11.5, { sx: 1, sy: .95, sz: 1 }); solid(G.cyl, 0x2a6a80, 11, vy + .94, 11.5, { sx: .74, sy: .04, sz: .74 });
  for (const s of [-1, 1]) solid(G.box, 0x6a4636, 11 + s * .85, vy + 1.5, 11.5, { sx: .16, sy: 2, sz: .16 });
  solid(G.prism, 0xb8453a, 11, vy + 2.4, 11.5, { ry: Math.PI / 2, sx: 1.7, sy: .8, sz: 2.4 }); addCollider(11, 11.5, 1.1);
  const stall = (x, z, c) => {
    solid(G.box, 0x8a5a3c, x, vy + .5, z, { sx: 2.8, sy: 1, sz: .9 });
    for (const s of [-1, 1]) solid(G.box, 0x6a4636, x + s * 1.35, vy + 1.2, z, { sx: .14, sy: 2.4, sz: .14 });
    for (let i = 0; i < 6; i++) solid(G.box, i % 2 ? 0xfff2dc : c, x - 1.35 + i * .54, vy + 2.45, z + .15, { rx: .3, sx: .54, sy: .1, sz: 1.7 });
    for (let i = 0; i < 5; i++) solid(G.ico, [0xff6a4a, 0x8fc25a, 0xffd23f, 0xb06ad0, 0xff9a3c][i], x - 1 + i * .5, vy + 1.12, z + .1, { sx: .2, sy: .2, sz: .2 });
    addCollider(x - .8, z, .7); addCollider(x + .8, z, .7); addCollider(x, z, .7);
  };
  stall(-6.5, 8.8, 0x4f8f58);
  solid(G.box, 0x4d465c, 8.2, vy + .4, -3.6, { sx: .5, sy: .8, sz: .5 }); solid(G.box, 0x6d667c, 8.2, vy + .92, -3.6, { sx: 1.1, sy: .3, sz: .5 }); addCollider(8.2, -3.6, .6);
  const posts = [];
  for (const [x, z] of [[-8, 15.5], [3.5, 15], [-17, -2.5], [17, 1.2], [8.5, -16.5], [-4.5, -7], [5, -7]]) {
    const y = heightAt(x, z); solid(G.box, 0x4d465c, x, y + 1.2, z, { sx: .16, sy: 2.4, sz: .16 }); solid(G.box, 0xffe6a0, x, y + 2.5, z, { sx: .36, sy: .42, sz: .36 }); solid(G.box, 0x4d465c, x, y + 2.8, z, { sx: .5, sy: .14, sz: .5 });
    addCollider(x, z, .25); posts.push(glow(x, y + 2.5, z, 3, 0xffc46a, .8));
  }
  wins.forEach(p => posts.push(glow(p.x, p.y, p.z, 1.8, 0xffb85a, .55)));
  for (let i = 0; i < 44; i++) {
    const a = i / 44 * 6.283, x = Math.cos(a) * 19.5, z = Math.sin(a) * 19.5; if (pathDist(x, z) < 3.2) continue;
    const y = heightAt(x, z); solid(G.box, 0xa87a54, x, y + .45, z, { ry: -a, sx: .18, sy: 1.1, sz: .18 }); solid(G.box, 0xc29468, x, y + .65, z, { ry: -a + Math.PI / 2, sx: 2.75, sy: .13, sz: .1 }); solid(G.box, 0xc29468, x, y + .3, z, { ry: -a + Math.PI / 2, sx: 2.75, sy: .13, sz: .1 });
    addCollider(x, z, .5);
    const a2 = a + .071; addCollider(Math.cos(a2) * 19.5, Math.sin(a2) * 19.5, .5);
  }
  // barco na praia
  { const x = 24, z = 82, y = heightAt(x, z) + .3; solid(G.box, 0x8a5a3c, x, y, z, { ry: .5, sx: 1.4, sy: .5, sz: 3.6 }); solid(G.box, 0xd85f48, x, y + .3, z, { ry: .5, sx: 1.7, sy: .18, sz: 3.9 }); addCollider(x, z, 1.4); }

  const solidMat = patch(new THREE.MeshLambertMaterial({ vertexColors: true }), { cut: true });
  for (const b of chunks.values()) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(b.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(b.n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(b.c, 3));
    const m = new THREE.Mesh(g, solidMat); m.castShadow = m.receiveShadow = true; scene.add(m);
  }
  chunks.clear();

  /* folhas e capim: cartões que encaram a câmera */
  const card = (w, h, oy) => { const g = new THREE.PlaneGeometry(w, h).translate(0, oy, 0); for (let i = 0; i < 4; i++) g.attributes.normal.setXYZ(i, 0, 1, 0); return g; };
  const leafMesh = new THREE.InstancedMesh(card(1, 1, 0), patch(new THREE.MeshLambertMaterial({ map: leafTexture(), alphaTest: .5 }), { card: 'leaf', cut: true }), leaves.length);
  leaves.forEach(([x, y, z, s, c], i) => { leafMesh.setMatrixAt(i, M.makeScale(s, s, s).setPosition(x, y, z)); leafMesh.setColorAt(i, C.set(c)); });
  leafMesh.frustumCulled = false; scene.add(leafMesh);

  const GN = 6500, SPAN = 54, gg = card(.62, .62, .3), cells = new Float32Array(GN);
  gg.setAttribute('aCell', new THREE.InstancedBufferAttribute(cells, 1));
  const grass = new THREE.InstancedMesh(gg, patch(new THREE.MeshLambertMaterial({ map: grassTexture(), alphaTest: .5 }), { card: 'grass' }), GN);
  grass.frustumCulled = false; grass.receiveShadow = true; scene.add(grass);
  const gb = Array.from({ length: GN }, () => [R() * SPAN, R() * SPAN, NaN, NaN]);
  const FL = [0xffffff, 0xff8a7a, 0xffd23f, 0xc9a0ff];
  function updateGrass(px, pz) {
    let dirty = false;
    for (let i = 0; i < GN; i++) {
      const b = gb[i], x = b[0] + Math.round((px - b[0]) / SPAN) * SPAN, z = b[1] + Math.round((pz - b[1]) / SPAN) * SPAN;
      if (x === b[2] && z === b[3]) continue;
      b[2] = x; b[3] = z; dirty = true;
      const h = heightAt(x, z), r = hash(x * 91, z * 77), bi = biomes(x, z);
      let s = h > .7 && Math.max(Math.abs(x), Math.abs(z)) < 118 && pathDist(x, z) > 1.7 ? .75 + r * .6 : 0, c = groundColor(x, z), cell = r < .55 ? 0 : 1;
      for (const k in POI) if (Math.hypot(x - POI[k].x, z - POI[k].z) < (k === 'vila' ? 8.8 : 11.8)) s = 0;
      if (bi.deserto > .4 || bi.neve > .4) { cell = 3; if (r > .22) s = 0; c = bi.neve > .4 ? [190, 210, 226] : [205, 160, 84]; }
      else {
        if (bi.floresta > .5) s *= 1.15;
        if (r > .955) { cell = 2; C.set(FL[Math.floor(r * 1000) % 4]); }
      }
      cells[i] = cell;
      if (cell !== 2) C.setRGB(Math.min(1, c[0] / 215), Math.min(1, c[1] / 215), Math.min(1, c[2] / 215), THREE.SRGBColorSpace);
      grass.setMatrixAt(i, M.makeScale(s, s, s).setPosition(x, h, z)); grass.setColorAt(i, C);
    }
    if (dirty) { grass.instanceMatrix.needsUpdate = true; grass.instanceColor.needsUpdate = true; gg.attributes.aCell.needsUpdate = true; }
  }

  /* clima: folhas, areia, neve ou vaga-lumes em volta da câmera */
  const WN = 170, wp = new Float32Array(WN * 3), wg = new THREE.BufferGeometry(); for (let i = 0; i < WN * 3; i++) wp[i] = R() * 30;
  wg.setAttribute('position', new THREE.BufferAttribute(wp, 3));
  const wm = new THREE.PointsMaterial({ size: .1, color: 0xffffff, fog: false, transparent: true, depthWrite: false }), weather = new THREE.Points(wg, wm); weather.frustumCulled = false; scene.add(weather);

  /* luz */
  const hemi = new THREE.HemisphereLight(0xffffff, 0x88a070, 1.4), sun = new THREE.DirectionalLight(0xffffff, 2.4);
  sun.castShadow = true; sun.shadow.mapSize.set(1536, 1536); sun.shadow.bias = -.0012; sun.shadow.normalBias = .05;
  Object.assign(sun.shadow.camera, { left: -27, right: 27, top: 27, bottom: -27, near: 1, far: 110 });
  scene.add(hemi, sun, sun.target);
  const lantern = new THREE.PointLight(0xffe0a0, 0, 13, 1.4), camp = new THREE.PointLight(0xff9a4a, 0, 15, 1.4); camp.position.set(0, vy + 1.6, 0); scene.add(lantern, camp);
  scene.fog = new THREE.Fog(0xffffff, 26, 62); scene.background = new THREE.Color();
  // hora: 0 = meia-noite, .5 = meio-dia
  const KEYS = [
    [0, 0x18264f, 0x6f8fe0, .62, 0x4a5fae, .85], [.2, 0x24305f, 0x7f90e0, .6, 0x5565ae, .85], [.27, 0xf0a08a, 0xffb27a, 1.7, 0xc09ab8, 1.15],
    [.36, 0xa8dce8, 0xfff0d0, 2.6, 0xc8e4f4, 1.35], [.62, 0xa8dce8, 0xfff0d0, 2.6, 0xc8e4f4, 1.35], [.74, 0xf5a878, 0xff9a5a, 2, 0xd0a0b0, 1.15], [.82, 0x4a3f78, 0x9a86d8, .75, 0x6a62b0, .95], [1, 0x18264f, 0x6f8fe0, .62, 0x4a5fae, .85],
  ];
  const c1 = new THREE.Color(), blend = (o, a, b, t) => o.set(a).lerp(c1.set(b), t);
  let gt = 0, nightV = 0;
  function update(dt, time, hour, focus, biome) {
    U.uTime.value = time;
    let i = 0; while (KEYS[i + 1][0] < hour) i++;
    const a = KEYS[i], b = KEYS[i + 1], t = (hour - a[0]) / (b[0] - a[0]);
    blend(scene.fog.color, a[1], b[1], t); scene.background.copy(scene.fog.color); wU.uFog.value.copy(scene.fog.color);
    blend(sun.color, a[2], b[2], t); sun.intensity = lerp(a[3], b[3], t); blend(hemi.color, a[4], b[4], t); hemi.intensity = lerp(a[5], b[5], t);
    nightV = 1 - clamp((sun.intensity - .7) / 1); wU.uLight.value.setScalar(lerp(1.05, .42, nightV));
    const sa = (hour - .5) * 2.6, tx = Math.round(focus.x * 2) / 2, tz = Math.round(focus.z * 2) / 2;
    sun.target.position.set(tx, focus.y, tz); sun.position.set(tx + Math.sin(sa) * 26 - 10, focus.y + 42, tz + 20);
    lantern.position.set(focus.x, focus.y + 2.2, focus.z); lantern.intensity = nightV * 14; camp.intensity = (8 + nightV * 22) * (1 + Math.sin(time * 11) * .08 + Math.sin(time * 17) * .06);
    posts.forEach(p => { p.material.opacity = p.userData.op * nightV; p.visible = nightV > .02; }); winMat.color.set(nightV > .4 ? 0xffd98a : 0x7fa8b8);
    fire[0].scale.setScalar(2.5 + Math.sin(time * 9) * .3); fire[1].scale.set(1.2 + Math.sin(time * 13) * .2, 1.7 + Math.sin(time * 10) * .35, 1);
    for (const k in lights) if (lights[k].lit) { lights[k].beam.rotation.y = time * .5; lights[k].gl.material.opacity = .75 + Math.sin(time * 3) * .15; }
    if ((gt -= dt) < 0) { gt = .2; updateGrass(focus.x, focus.z); }
    const wv = { neve: [.5, -1.5, .2, 0xffffff, .12], deserto: [4, -.25, .8, 0xffe2a8, .08], floresta: [.7, -.6, .3, 0xa8d860, .11], campo: [.6, -.35, .2, 0xfff6d0, .07] }[biome];
    const nightFly = nightV > .5 && biome !== 'neve' && biome !== 'deserto'; wm.color.set(nightFly ? 0xe8ff7a : wv[3]); wm.size = wv[4];
    for (let i = 0; i < WN; i++) {
      wp[i * 3] += (nightFly ? Math.sin(time + i) * .6 : wv[0] + Math.sin(time + i) * .4) * dt; wp[i * 3 + 1] += (nightFly ? Math.cos(time * .8 + i) * .3 : wv[1]) * dt; wp[i * 3 + 2] += wv[2] * dt;
      for (const [k, c, s] of [[0, focus.x, 30], [1, focus.y + 4, 11], [2, focus.z, 30]]) wp[i * 3 + k] -= Math.round((wp[i * 3 + k] - c) / s) * s;
    }
    wg.attributes.position.needsUpdate = true;
  }
  return {
    update, ground: cv, sun, glowTex, barrier, addCollider,
    get night() { return nightV; },
    setLit(id, on = true) { const l = lights[id]; l.lit = on; l.beam.visible = l.gl.visible = on; l.lampMat.color.set(on ? POI[id].cor : 0x3a3550); },
  };
}
