// Luz e material "pintado" usados por tudo que é sólido no jogo.
// O que é caro foi calculado uma vez: as tochas viram um mapa de luz visto de cima e o cenário grava a própria sombra.
// A cada quadro só a sombra de quem se mexe é refeita. Cada ponto da tela custa poucas leituras de textura.
import * as T from 'three';

export const relogio = { value: 0 }; // tempo global lido pelos shaders
const M4 = () => ({ value: new T.Matrix4() });
/** Uniformes compartilhados por todos os materiais; a vitrine troca os valores enquanto desenha. */
export const LUZ = {
  uSol: { value: new T.Vector3(0, 1, 0) }, uSolCor: { value: new T.Color(1.25, 0.9, 0.62).multiplyScalar(1.6) }, uCeu: { value: new T.Color(0.5, 0.5, 0.86) }, uChao: { value: new T.Color(0.36, 0.25, 0.32) },
  uNev: { value: new T.Vector2(55, 430) }, uNevCor: { value: new T.Color() }, uTocha: { value: null }, uArea: { value: new T.Vector4(-48, -48, 1 / 96, 1 / 96) }, uChama: { value: 1 },
  uSF: { value: null }, uMF: M4(), uSM: { value: null }, uMM: M4(), uSomb: { value: new T.Vector2(0, 0) }, uContra: { value: new T.Color(0.5, 0.52, 0.95) }, uT: relogio,
};

const COMUM = `
precision highp sampler2DShadow;
uniform vec3 uSol, uSolCor, uCeu, uChao, uNevCor, uContra; uniform vec2 uNev, uSomb; uniform vec4 uArea; uniform float uChama; uniform sampler2D uTocha; uniform sampler2DShadow uSF, uSM; uniform mat4 uMF, uMM;
varying vec3 vN, vW, vC; varying float vProf;
/* 1 = sol direto. Uma leitura já sai suavizada pela placa de vídeo. */
float sombra(vec3 p, vec3 n){ float s = 1.0; p += n * 0.055;
  if (uSomb.x > 0.5) { vec3 q = (uMF * vec4(p, 1.0)).xyz; if (q.x > 0.0 && q.y > 0.0 && q.x < 1.0 && q.y < 1.0) {
    #ifdef MACIA
      vec2 o = vec2(0.00042); s = 0.25 * (texture(uSF, vec3(q.xy + o * vec2(-1.0, -0.4), q.z)) + texture(uSF, vec3(q.xy + o * vec2(0.4, -1.0), q.z)) + texture(uSF, vec3(q.xy + o * vec2(1.0, 0.4), q.z)) + texture(uSF, vec3(q.xy + o * vec2(-0.4, 1.0), q.z)));
    #else
      s = texture(uSF, q);
    #endif
  } }
  if (uSomb.y > 0.5) { vec3 q = (uMM * vec4(p, 1.0)).xyz; vec2 b = abs(q.xy - 0.5); float f = 1.0 - smoothstep(0.42, 0.49, max(b.x, b.y)); if (f > 0.0) s = min(s, mix(1.0, texture(uSM, q), f)); }
  return s; }
vec3 tochas(vec3 p, vec3 n){ vec4 t = texture2D(uTocha, (p.xz + n.xz * 0.7 - uArea.xy) * uArea.zw); float h = (p.y - t.a * 12.0) / 3.6; vec3 c = t.rgb * t.rgb * 6.0 * exp(-h * h) * uChama; return c / (1.0 + 0.55 * max(c.r, max(c.g, c.b))); }
vec3 nevoa(vec3 c){ return mix(c, uNevCor, smoothstep(uNev.x, uNev.y, vProf)); }
`;
const VERT = `
uniform float uT; attribute vec3 cor0; varying vec3 vN, vW, vC; varying float vProf; varying vec2 vU;
#include <common>
#include <skinning_pars_vertex>
/*PARS*/
void main(){
  #ifdef COM_COR
    vC = color;
  #else
    vC = vec3(1.0);
  #endif
  #include <beginnormal_vertex>
  #include <skinbase_vertex>
  #include <skinnormal_vertex>
  vec3 transformed = position;
  /*CORPO*/
  #include <skinning_vertex>
  vec4 w = vec4(transformed, 1.0); vec3 n = objectNormal;
  #ifdef USE_INSTANCING
    w = instanceMatrix * w; n = mat3(instanceMatrix) * n;
    #ifdef USE_INSTANCING_COLOR
      vC *= instanceColor;
    #endif
  #endif
  w = modelMatrix * w; vN = mat3(modelMatrix) * n; vW = w.xyz; vec4 mv = viewMatrix * w; vProf = -mv.z; gl_Position = projectionMatrix * mv;
}`.replace(' attribute vec3 cor0;', '');


const variantes = new Set(); let macia = false;
/** Monta um ShaderMaterial que usa a luz global. `corpo` calcula a variável `cor` a partir de N, som e nl. */
export function shader({ frag, pars = '', vertPars = '', vert = '', uniforms = {}, defines = {}, ...op }) {
  const m = new T.ShaderMaterial({ uniforms: { ...uniforms, ...LUZ }, defines: { ...defines, ...(op.vertexColors ? { COM_COR: 1 } : {}), ...(macia ? { MACIA: 1 } : {}) }, vertexShader: VERT.replace('/*PARS*/', vertPars).replace('/*CORPO*/', vert), fragmentShader: `${COMUM}\nvarying vec2 vU;\n${pars}\nvoid main(){\n${frag}\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}`, ...op });
  variantes.add(m); m.addEventListener('dispose', () => variantes.delete(m)); return m;
}
/** Sombra do cenário com quatro leituras em vez de uma. */
export function sombraMacia(v) { if (v === macia) return; macia = v; for (const m of variantes) { if (v) m.defines.MACIA = 1; else delete m.defines.MACIA; m.needsUpdate = true; } }

/** Material do cenário. map: textura já com o relevo pintado; liso: metal polido pintado; vento: bandeira. */
export function tinta({ map = null, color = 0xffffff, dupla = false, metal = 0, vento = false, brilho = 0, plano = false, vertexColors = true, vertPars = '', vert = '' } = {}) {
  const u = { uCor: { value: new T.Color(color) }, uLuz: { value: 0 }, uAceso: { value: new T.Color(brilho || 0) } }; if (map) { u.uMapa = { value: map }; u.uRep = { value: map.repeat.clone() }; }
  const m = shader({
    uniforms: u, vertexColors, side: dupla ? T.DoubleSide : T.FrontSide,
    vertPars: (map ? 'uniform vec2 uRep;' : '') + (vento ? 'attribute float vento;' : '') + vertPars,
    vert: (map ? 'vU = uv * uRep;' : 'vU = vec2(0.0);') + (vento ? 'float fz = position.x * 0.9 + position.z * 1.1, on = sin(uT * 2.1 + fz - vento * 3.4) * 0.16 + sin(uT * 3.7 + fz * 2.0 - vento * 6.0) * 0.06; transformed += objectNormal * (on + 0.1) * vento;' : '') + vert,
    pars: `uniform vec3 uCor, uAceso; uniform float uLuz; ${map ? 'uniform sampler2D uMapa;' : ''}`,
    frag: `vec3 N = ${plano ? 'normalize(cross(dFdx(vW), dFdy(vW)))' : 'normalize(vN)'}; ${dupla ? 'if (!gl_FrontFacing) N = -N;' : ''} vec3 a = vC * uCor; ${map ? 'a *= texture2D(uMapa, vU).rgb;' : ''}
      float nl = dot(N, uSol), s = nl > -0.05 ? sombra(vW, N) : 0.0; vec3 l = mix(uChao, uCeu, N.y * 0.5 + 0.5) + uSolCor * max(nl${dupla ? ' * 0.8 + 0.2' : ''}, 0.0) * s + tochas(vW, N);
      vec3 c = a * l; ${metal ? `vec3 v = normalize(cameraPosition - vW), r = reflect(-v, N); float b = smoothstep(-0.15, 0.55, r.y) * 0.75 + smoothstep(0.55, 0.62, r.y) * 0.5 - smoothstep(0.72, 0.8, r.y) * 0.35; c = c * ${(1 - metal * 0.45).toFixed(2)} + a * (uCeu * b + uSolCor * pow(max(dot(r, uSol), 0.0), 24.0) * s * 1.4) * ${metal.toFixed(2)};` : ''}
      c += a * uAceso + vec3(1.0, 0.82, 0.6) * uLuz; gl_FragColor = vec4(nevoa(c), 1.0);`,
  });
  m.userData.u = u; m.clone = () => { const n = tinta({ map, color, dupla, metal, vento, brilho, plano, vertexColors, vertPars, vert }); n.name = m.name; return n; }; return m;
}

/* ---------- mapa de luz das tochas ---------- */
export function gravarTochas(fontes, n = 192) {
  const d = new Uint8Array(n * n * 4), [x0, z0, sx] = LUZ.uArea.value.toArray(), passo = 1 / sx / n;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const x = x0 + (i + 0.5) * passo, z = z0 + (j + 0.5) * passo; let r = 0, g = 0, b = 0, h = 0, p = 0;
    for (const f of fontes) { const c = (f._c ??= new T.Color(f.cor)), al = f.alc || 13, dx = x - f.p.x, dz = z - f.p.z, d2 = dx * dx + dz * dz + 1.1; if (d2 > al * al) continue; const w = (f.i / Math.PI) * 0.62 * d2 ** -0.85 * (1 - (d2 / (al * al)) ** 2) ** 2; r += c.r * w; g += c.g * w; b += c.b * w; h += f.p.y * w; p += w; }
    const k = (j * n + i) * 4, q = (v) => Math.min(255, Math.sqrt(v / 6) * 255); d[k] = q(r); d[k + 1] = q(g); d[k + 2] = q(b); d[k + 3] = p > 1e-4 ? Math.min(255, Math.max(0, (h / p / 12) * 255)) : 20;
  }
  const t = new T.DataTexture(d, n, n); t.magFilter = t.minFilter = T.LinearFilter; t.needsUpdate = true; LUZ.uTocha.value = t; return t;
}

/* ---------- sombras ---------- */
export const CAMADA = { move: 1, fixa: 2 };
const MEIO = new T.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);
function mapa(n) { const d = new T.DepthTexture(n, n, T.UnsignedIntType); d.compareFunction = T.LessEqualCompare; d.minFilter = d.magFilter = T.LinearFilter; return new T.WebGLRenderTarget(n, n, { depthTexture: d, format: T.RedFormat, generateMipmaps: false }); }
export class Sombras {
  constructor(render, cena, dir) {
    this.r = render; this.cena = cena; this.dir = dir; this.mat = new T.MeshBasicMaterial({ colorWrite: false, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: 2.2, polygonOffsetUnits: 5 }); this.cam = { fixa: new T.OrthographicCamera(-50, 50, 50, -50, 5, 170), move: new T.OrthographicCamera(-1, 1, 1, -1, 5, 90) }; this.cam.fixa.layers.set(CAMADA.fixa); this.cam.move.layers.set(CAMADA.move); this.vazio = mapa(1); LUZ.uSF.value = LUZ.uSM.value = this.vazio.depthTexture;
    this.x = new T.Vector3(dir.z, 0, -dir.x).normalize(); this.y = this.x.clone().cross(dir).negate(); this.desenhar(this.vazio, this.cam.move, LUZ.uMM.value);
  }
  mirar(c, p, d) { c.position.copy(p).addScaledVector(this.dir, d); c.up.set(0, 1, 0); c.lookAt(p); c.updateMatrixWorld(true); }
  desenhar(alvo, c, m) {
    const r = this.r, cena = this.cena, o = cena.overrideMaterial, a = r.autoClear, antes = r.getRenderTarget(), f = cena.background; cena.overrideMaterial = this.mat; cena.background = null; r.autoClear = true; c.updateProjectionMatrix(); r.setRenderTarget(alvo); r.render(cena, c); r.setRenderTarget(antes); cena.overrideMaterial = o; cena.background = f; r.autoClear = a; m.copy(MEIO).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse);
  }
  /** fixa e move: tamanho dos mapas; 0 desliga. area: raio em volta do herói onde os corpos projetam sombra. */
  ajustar({ fixa, move, area }) {
    if (this.nf !== fixa) { this.nf = fixa; this.rf?.depthTexture.dispose(); this.rf?.dispose(); this.rf = null; if (fixa) { this.rf = mapa(fixa); this.mirar(this.cam.fixa, new T.Vector3(0, 0, 0), 85); this.desenhar(this.rf, this.cam.fixa, LUZ.uMF.value); } LUZ.uSF.value = (this.rf || this.vazio).depthTexture; }
    if (this.nm !== move) { this.nm = move; this.rm?.depthTexture.dispose(); this.rm?.dispose(); this.rm = move ? mapa(move) : null; LUZ.uSM.value = (this.rm || this.vazio).depthTexture; }
    if (move) { const c = this.cam.move; c.left = c.bottom = -area; c.right = c.top = area; } this.area = area; this.ligar(true); this.atualizar(this.p?.clone() ?? new T.Vector3()); // o mapa precisa existir antes do primeiro desenho
  }
  ligar(v) { LUZ.uSomb.value.set(v && this.rf ? 1 : 0, v && this.rm ? 1 : 0); }
  /** O quadro da sombra anda em passos de um ponto do mapa, para a borda não tremer. */
  atualizar(p) { if (!this.rm) return; const q = (this.area * 2) / this.nm, s = this.p ??= new T.Vector3(); s.copy(p); const a = p.dot(this.x), b = p.dot(this.y); s.addScaledVector(this.x, Math.round(a / q) * q - a).addScaledVector(this.y, Math.round(b / q) * q - b); this.mirar(this.cam.move, s, 45); this.desenhar(this.rm, this.cam.move, LUZ.uMM.value); }
}
