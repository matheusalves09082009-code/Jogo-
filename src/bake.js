// Fábrica de sprites: monta um boneco 3D articulado, fotografa cada pose em baixa
// resolução e guarda cor + relevo (normais) num atlas 2D. No jogo só existe o sprite.
import * as THREE from '../vendor/three.module.min.js';

export const PITCH = .45, DIRS = 5, MAXB = 30;
export const MAT = { pano: 0, couro: 1, metal: 2, pele: 3, pelo: 4, luz: 5, osso: 6 };
const M = new THREE.Matrix4(), M2 = new THREE.Matrix4(), Q = new THREE.Quaternion(), Eu = new THREE.Euler(), C = new THREE.Color();
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0), ONE = V(1, 1, 1);
const SPH = new THREE.SphereGeometry(1, 12, 9).toNonIndexed(), BOX = new THREE.BoxGeometry(1, 1, 1).toNonIndexed();

export class Rig {
  constructor(bones) { this.bones = bones; this.ix = {}; bones.forEach((b, i) => { this.ix[b[0]] = i; }); this.p = []; this.n = []; this.c = []; this.b = []; this.m = []; this.mats = bones.map(() => new THREE.Matrix4()); }
  add(bone, geo, m4, col, mat = 0) {
    const g = geo.clone().applyMatrix4(m4), P = g.attributes.position.array, N = g.attributes.normal.array, i = this.ix[bone]; C.set(col);
    for (let k = 0; k < P.length; k += 3) { this.p.push(P[k], P[k + 1], P[k + 2]); this.n.push(N[k], N[k + 1], N[k + 2]); this.c.push(C.r, C.g, C.b); this.b.push(i); this.m.push(mat); }
    return this;
  }
  ell(b, x, y, z, rx, ry, rz, col, mat, rot = [0, 0, 0]) { return this.add(b, SPH, M.compose(V(x, y, z), Q.setFromEuler(Eu.set(...rot)), V(rx, ry, rz)), col, mat); }
  box(b, x, y, z, w, h, d, col, mat, rot = [0, 0, 0]) { return this.add(b, BOX, M.compose(V(x, y, z), Q.setFromEuler(Eu.set(...rot)), V(w, h, d)), col, mat); }
  // Membro: tronco de cone com pontas arredondadas.
  cap(b, x0, y0, z0, x1, y1, z1, r0, r1, col, mat) {
    const a = V(x0, y0, z0), d = V(x1, y1, z1).sub(a), l = d.length() || .001; Q.setFromUnitVectors(UP, d.clone().normalize());
    const g = new THREE.CylinderGeometry(r1, r0, l, 10, 1, true).toNonIndexed(); this.add(b, g, M.compose(a.clone().addScaledVector(d, .5), Q, ONE), col, mat);
    this.ell(b, x0, y0, z0, r0, r0, r0, col, mat); return this.ell(b, x1, y1, z1, r1, r1, r1, col, mat);
  }
  // Lâmina: seção em losango ao longo de uma linha. pts = [x, y, z, largura, espessura]; larg = eixo da largura.
  loft(b, pts, col, mat, w = [0, 1, 0], t = [1, 0, 0]) {
    const v = [], R = pts.map(([x, y, z, a, e]) => [[1, 0], [0, 1], [-1, 0], [0, -1]].map(([i, j]) => [x + w[0] * a * i + t[0] * e * j, y + w[1] * a * i + t[1] * e * j, z + w[2] * a * i + t[2] * e * j]));
    for (let i = 0; i < R.length - 1; i++) for (let k = 0; k < 4; k++) { const A = R[i][k], B = R[i][(k + 1) % 4], D = R[i + 1][k], E = R[i + 1][(k + 1) % 4]; v.push(...A, ...B, ...E, ...A, ...E, ...D); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.computeVertexNormals(); return this.add(b, g, M.identity(), col, mat);
  }
  // Saia, manto ou capuz: anel aberto que abre de r0 para r1.
  cone(b, y0, y1, r0, r1, col, mat, sx = 1, sz = 1, z = 0, arc = [0, 6.2832]) {
    const g = new THREE.CylinderGeometry(r0, r1, y0 - y1, 14, 3, true, ...arc).toNonIndexed(); return this.add(b, g, M.compose(V(0, (y0 + y1) / 2, z), Q.identity(), V(sx, 1, sz)), col, mat);
  }
  solve(pose) {
    this.bones.forEach(([name, par, x, y, z], i) => {
      const r = pose[name] || [0, 0, 0], o = name === 'root' && pose.pos ? pose.pos : [0, 0, 0];
      M.compose(V(x + o[0], y + o[1], z + o[2]), Q.setFromEuler(Eu.set(r[0], r[1], r[2], 'YXZ')), name === 'head' ? V(this.cab || 1, this.cab || 1, this.cab || 1) : ONE);
      if (par) this.mats[i].multiplyMatrices(this.mats[this.ix[par]], M); else this.mats[i].copy(M);
    });
    if (pose.grip != null) this.ik(pose.gripFrom || 'handR', pose.grip, pose.gripTo || 'L');
  }
  // Leva a outra mão até o cabo da arma.
  ik(from, z, side) {
    const ix = this.ix, tgt = V(0, -.07, z).applyMatrix4(this.mats[ix[from]]), S = V().setFromMatrixPosition(this.mats[ix['arm' + side]]), l1 = -this.bones[ix['fore' + side]][3], l2 = -this.bones[ix['hand' + side]][3] + .05;
    const d = tgt.clone().sub(S); let D = Math.min(d.length(), l1 + l2 - .01); d.normalize(); const a = (l1 * l1 - l2 * l2 + D * D) / (2 * D), h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
    const pole = V(side === 'L' ? .6 : -.6, -1, -.3); pole.addScaledVector(d, -pole.dot(d)).normalize(); const E = S.clone().addScaledVector(d, a).addScaledVector(pole, h), W = S.clone().addScaledVector(d, D);
    const put = (n, A, B) => { Q.setFromUnitVectors(V(0, -1, 0), B.clone().sub(A).normalize()); this.mats[ix[n]].compose(A, Q, ONE); }; put('arm' + side, S, E); put('fore' + side, E, W);
    this.mats[ix['hand' + side]].copy(this.mats[ix[from]]).setPosition(W);
  }
  geometry() {
    if (this.g) return this.g; const g = this.g = new THREE.BufferGeometry(), f = (k, a, n) => g.setAttribute(k, new THREE.Float32BufferAttribute(a, n));
    f('position', this.p, 3); f('normal', this.n, 3); f('color', this.c, 3); f('aB', this.b, 1); f('aM', this.m, 1); return g;
  }
}

const VERT = `in vec3 color; in float aB, aM; uniform mat4 uB[${MAXB}]; uniform mat4 uV; uniform vec4 uF; out vec3 vN, vC, vL; out float vM, vZ;
  void main(){ mat4 b=uB[int(aB+.5)]; vec4 w=uV*b*vec4(position,1.); vN=mat3(uV)*mat3(b)*normal; vC=color; vL=position+aB*3.7; vM=aM; vZ=w.z;
    gl_Position=vec4(w.x*uF.x, w.y*uF.y+uF.z, -w.z/uF.w, 1.); }`;
const FRAG = `precision highp float; in vec3 vN, vC, vL; in float vM, vZ; uniform float uD; layout(location=0) out vec4 o0; layout(location=1) out vec4 o1;
  float h(vec3 p){ p=fract(p*.1031); p+=dot(p,p.zyx+31.32); return fract((p.x+p.y)*p.z); }
  float ns(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z); }
  void main(){ vec3 n=normalize(gl_FrontFacing?vN:-vN); vec3 L=normalize(vec3(-.45,.75,.6)); float l=dot(n,L), m=floor(vM+.5); vec3 c=vC;
    float t=l<-.15?.6:l<.2?.8:l<.62?1.:1.17;
    if(m<.5) c*=.88+.24*ns(vL*vec3(34.,12.,34.)); else if(m<1.5) c*=.78+.4*ns(vL*26.);
    else if(m<2.5){ float s=pow(max(dot(n,normalize(L+vec3(0,0,1))),0.),14.); t=l<-.1?.45:l<.3?.75:1.; c=c*(.85+.25*ns(vL*40.))+s*.5; }
    else if(m<3.5) c*=.94+.1*ns(vL*30.); else if(m<4.5) c*=.66+.62*ns(vL*vec3(46.,15.,30.)); else if(m>5.5) c*=.76+.4*ns(vL*20.);
    float e=0.; if(m>4.5&&m<5.5){ t=1.; e=1.; } else { vec3 cool=vec3(.92,.96,1.12); if(t<.9) c*=cool; c+= (1.-smoothstep(.0,.42,n.z))*max(n.y,0.)*.05; }
    o0=vec4(sqrt(clamp(c*t,0.,1.)),.5+e*.5); o1=vec4(n*.5+.5, clamp(.5+vZ/uD,.0,1.)); }`;
const QV = 'out vec2 u; void main(){ u=uv; gl_Position=vec4(position.xy,0.,1.); }';
const EDGE = `precision highp float; in vec2 u; uniform sampler2D a,b; uniform vec2 px; uniform float uD; layout(location=0) out vec4 o0; layout(location=1) out vec4 o1;
  void main(){ vec4 c=texture(a,u), n=texture(b,u); vec2 D[4]=vec2[4](vec2(1,0),vec2(-1,0),vec2(0,1),vec2(0,-1));
    if(c.a<.25){ o0=vec4(0.); o1=vec4(.5,.5,1.,0.); for(int i=0;i<4;i++){ vec4 q=texture(a,u+D[i]*px); if(q.a>.25){ o0=vec4(q.rgb*.3,1.); o1=vec4(texture(b,u+D[i]*px).xyz,0.); } } return; }
    float k=1.; for(int i=0;i<4;i++){ vec4 q=texture(a,u+D[i]*px); if(q.a>.25){ float z=(texture(b,u+D[i]*px).a-n.a)*uD; if(z>.085) k=.6; } }
    o0=vec4(c.rgb*k,1.); o1=vec4(n.xyz,(c.a-.5)*2.); }`;
const LIT = `precision highp float; in vec2 u; uniform sampler2D a,b; uniform vec2 px; uniform float uD; layout(location=0) out vec4 o0; layout(location=1) out vec4 o1;
  void main(){ vec4 c=texture(a,u), n=texture(b,u); o1=vec4(0.); if(c.a<.25){ o0=vec4(0.); return; } vec3 N=n.xyz*2.-1., k=c.rgb*c.rgb; float e=(c.a-.5)*2.;
    float d=max(dot(N,normalize(vec3(-.7,.45,.55))),0.), r=pow(1.-max(N.z,0.),2.)*max(N.x+.25,0.); d=floor(d*6.+.5)/6.;
    vec3 L=vec3(.2,.23,.33)+vec3(1.5,1.2,.88)*d+vec3(.3,.55,.8)*r*1.6; float s=1.; vec2 D[4]=vec2[4](vec2(1,0),vec2(-1,0),vec2(0,1),vec2(0,-1)); for(int i=0;i<4;i++){ vec4 q=texture(b,u+D[i]*px); if(texture(a,u+D[i]*px).a>.25&&(q.a-n.a)*uD>.05) s=.55; }
    o0=vec4(sqrt(clamp(mix(k*L*s,k*1.5,e),0.,1.)),1.); }`;

let R, scene, cam, mesh, bakeMat, qScene, edge, lit;
export function initBaker(renderer) {
  R = renderer; cam = new THREE.Camera(); scene = new THREE.Scene(); qScene = new THREE.Scene();
  const rs = o => new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, ...o });
  bakeMat = rs({ uniforms: { uB: { value: Array.from({ length: MAXB }, () => new THREE.Matrix4()) }, uV: { value: new THREE.Matrix4() }, uF: { value: new THREE.Vector4() }, uD: { value: 8 } }, side: THREE.DoubleSide, vertexShader: 'precision highp float; in vec3 position, normal;' + VERT, fragmentShader: FRAG });
  mesh = new THREE.Mesh(BOX, bakeMat); mesh.frustumCulled = false; scene.add(mesh);
  const q = f => rs({ uniforms: { a: { value: null }, b: { value: null }, px: { value: new THREE.Vector2() }, uD: { value: 8 } }, depthTest: false, depthWrite: false, vertexShader: 'precision highp float; in vec3 position; in vec2 uv;' + QV, fragmentShader: f });
  edge = q(EDGE); lit = q(LIT); const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), edge); m.frustumCulled = false; qScene.add(m);
}
const target = (w, h, depth) => new THREE.WebGLRenderTarget(w, h, { count: 2, magFilter: THREE.NearestFilter, minFilter: THREE.NearestFilter, depthBuffer: depth, generateMipmaps: false });
const col0 = new THREE.Color();
function begin(rt) { const s = { rt: R.getRenderTarget(), ac: R.autoClear, a: R.getClearAlpha(), sh: R.shadowMap.enabled }; R.getClearColor(col0); s.c = col0.clone(); R.autoClear = false; R.shadowMap.enabled = false; R.setClearColor(0, 0); R.setRenderTarget(rt); R.clear(); return s; }
function end(s) { R.setRenderTarget(s.rt); R.autoClear = s.ac; R.shadowMap.enabled = s.sh; R.setClearColor(s.c, s.a); }
function shot(rig, pose, ang, pitch) { rig.solve(pose); rig.mats.forEach((m, i) => bakeMat.uniforms.uB.value[i].copy(m)); bakeMat.uniforms.uV.value.makeRotationX(pitch).multiply(M2.makeRotationY(ang)); R.render(scene, cam); }
function finish(raw, mat, w, h) { const out = target(w, h, false), m = qScene.children[0]; m.material = mat; mat.uniforms.a.value = raw.textures[0]; mat.uniforms.b.value = raw.textures[1]; mat.uniforms.px.value.set(1 / w, 1 / h); mat.uniforms.uD.value = bakeMat.uniforms.uD.value; R.setRenderTarget(out); R.clear(); R.render(qScene, cam); raw.dispose(); return out; }

// anims: { nome: [quadros, u => pose] }; w e h em unidades do mundo.
export function bakeSheet(rig, { anims, w = 2.8, h = 2.8, ppu = 44, anchor = .2 }) {
  const cw = Math.round(w * ppu), ch = Math.round(h * ppu), list = [], map = {};
  for (const k in anims) { map[k] = { i: list.length, n: anims[k][0] }; for (let f = 0; f < anims[k][0]; f++) list.push(anims[k][1](anims[k][0] > 1 ? f / (k === 'run' || k === 'idle' || k === 'fly' ? anims[k][0] : anims[k][0] - 1) : 0)); }
  const n = list.length * DIRS, cols = Math.min(n, Math.floor(4096 / cw), Math.ceil(Math.sqrt(n * ch / cw))), rows = Math.ceil(n / cols), W = cols * cw, H = rows * ch, raw = target(W, H, true), s = begin(raw);
  mesh.geometry = rig.geometry(); bakeMat.uniforms.uD.value = Math.max(w, h) * 2.4; bakeMat.uniforms.uF.value.set(2 / w, 2 / h, anchor * 2 - 1, Math.max(w, h) * 1.5);
  for (let d = 0; d < DIRS; d++) list.forEach((p, f) => { const i = d * list.length + f, x = i % cols * cw, y = Math.floor(i / cols) * ch; raw.viewport.set(x, y, cw, ch); R.setRenderTarget(raw); shot(rig, p, d * Math.PI / 4, PITCH); });
  const out = finish(raw, edge, W, H); end(s);
  return { rt: out, tex: out.textures[0], nrm: out.textures[1], cols, rows, w, h, anchor, map, total: list.length };
}
// Retrato iluminado, devolvido como canvas.
export function bakePortrait(rig, pose, { y = 1.6, span = .75, size = 96, ang = .45, pitch = .08 } = {}) {
  const raw = target(size, size, true), s = begin(raw); mesh.geometry = rig.geometry(); bakeMat.uniforms.uD.value = 5; bakeMat.uniforms.uF.value.set(2 / span, 2 / span, -y * Math.cos(pitch) * 2 / span, 6);
  shot(rig, pose, ang, pitch); const out = finish(raw, lit, size, size), b = new Uint8Array(size * size * 4); R.readRenderTargetPixels(out, 0, 0, size, size, b); end(s); out.dispose();
  const cv = document.createElement('canvas'); cv.width = cv.height = size; const x = cv.getContext('2d'), im = x.createImageData(size, size); for (let j = 0; j < size; j++) im.data.set(b.subarray((size - 1 - j) * size * 4, (size - j) * size * 4), j * size * 4); x.putImageData(im, 0, 0); return cv;
}
