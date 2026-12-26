// Efeitos de combate com memória fixa: nada é criado durante a luta, só reaproveitado.
import * as T from 'three';
import { CAMADA, tinta } from './tinta.js';
import { espadaLonga } from '../personagens/armas.js';
import { TAU, limitar, suavizar } from '../nucleo/util.js';

const RUIDO = 'float h(vec2 p){ return fract(sin(dot(p,vec2(41.3,289.1)))*4758.5); } float n(vec2 p){ vec2 i=floor(p),g=fract(p); g=g*g*(3.0-2.0*g); return mix(mix(h(i),h(i+vec2(1,0)),g.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),g.x),g.y); }';
const _a = new T.Vector3(), _b = new T.Vector3(), _c = new T.Color(), _o = new T.Object3D(), _d = new T.Vector3();
export const FORMA = { risco: 0, nuvem: 1, estrela: 2, lasca: 3 };

/** Fita luminosa que segue a lâmina. Interpola entre quadros para o arco não ficar facetado. */
class Rastro {
  constructor(cena) {
    this.N = 13; this.SUB = 4; this.q = Array.from({ length: this.N }, () => ({ a: new T.Vector3(), b: new T.Vector3(), t: -9 })); this.i = 0; this.n = 0;
    const V = (this.N - 1) * this.SUB + 1, g = new T.BufferGeometry(), idx = []; this.pos = new Float32Array(V * 6); this.idade = new Float32Array(V * 4); for (let i = 0; i < V - 1; i++) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
    g.setAttribute('position', new T.BufferAttribute(this.pos, 3)); g.setAttribute('k', new T.BufferAttribute(this.idade, 2)); g.setIndex(idx); this.V = V;
    this.mat = new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: { cor: { value: new T.Color() }, forca: { value: 1 } }, vertexShader: 'attribute vec2 k; varying vec2 v; void main(){ v=k; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.0); }',
      fragmentShader: 'uniform vec3 cor; uniform float forca; varying vec2 v; void main(){ float a=v.x*v.x*smoothstep(0.0,0.75,v.y); vec3 c=mix(cor,vec3(1.0),smoothstep(0.72,1.0,v.y)*v.x*0.75); gl_FragColor=vec4(c*a*forca,1.0); }' });
    this.m = new T.Mesh(g, this.mat); this.m.frustumCulled = false; this.m.visible = false; this.m.renderOrder = 7; cena.add(this.m); this.t = 0;
  }
  comecar(cor, forca) { this.n = 0; this.mat.uniforms.cor.value.set(cor); this.mat.uniforms.forca.value = forca; }
  ponto(a, b) { const q = this.q[this.i = (this.i + 1) % this.N]; q.a.copy(a); q.b.copy(b); q.t = this.t; this.n = Math.min(this.N, this.n + 1); }
  atualizar(dt) {
    this.t += dt; const L = this.n; if (L < 2 || this.t - this.q[this.i].t > 0.16) { this.m.visible = false; return; }
    const pega = (j) => this.q[(this.i - limitar(j, 0, L - 1) + this.N * 2) % this.N], cr = (p0, p1, p2, p3, u, o) => { const u2 = u * u, u3 = u2 * u; for (const e of ['x', 'y', 'z']) o[e] = 0.5 * (2 * p1[e] + (p2[e] - p0[e]) * u + (2 * p0[e] - 5 * p1[e] + 4 * p2[e] - p3[e]) * u2 + (3 * p1[e] - p0[e] - 3 * p2[e] + p3[e]) * u3); return o; };
    let v = 0; for (let j = 0; j < this.N - 1; j++) for (let s = 0; s < this.SUB; s++) { const u = s / this.SUB, A = pega(j - 1), B = pega(j), C = pega(j + 1), D = pega(j + 2); this.grava(v++, cr(A.a, B.a, C.a, D.a, u, _a), cr(A.b, B.b, C.b, D.b, u, _b), B.t + (C.t - B.t) * u); } this.grava(v, pega(this.N - 1).a, pega(this.N - 1).b, pega(this.N - 1).t);
    this.m.geometry.attributes.position.needsUpdate = this.m.geometry.attributes.k.needsUpdate = true; this.m.visible = true;
  }
  grava(v, a, b, t) { a.toArray(this.pos, v * 6); b.toArray(this.pos, v * 6 + 3); const k = limitar(1 - (this.t - t) / 0.15); this.idade.set([k, 0, k, 1], v * 4); }
}

/** Partículas animadas na GPU: a CPU só escreve no nascimento. Riscos, nuvens, estrelas e lascas em um desenho só. */
class Particulas {
  constructor(cena, N = 300) {
    this.N = N; this.i = 0; this.t = { value: 0 }; const q = new T.PlaneGeometry(1, 1), g = (this.g = new T.InstancedBufferGeometry()); g.index = q.index; g.attributes.position = q.attributes.position; g.instanceCount = N;
    this.d = {}; for (const [n, t] of [['pa', 4], ['pv', 4], ['pc', 4], ['pd', 4]]) { this.d[n] = new Float32Array(N * t); const a = new T.InstancedBufferAttribute(this.d[n], t); a.setUsage(T.DynamicDrawUsage); g.setAttribute(n, a); } for (let i = 0; i < N; i++) this.d.pa[i * 4 + 3] = -99;
    const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, uniforms: { t: this.t },
      vertexShader: `uniform float t; attribute vec4 pa,pv,pc,pd; varying vec2 u; varying vec4 c; varying float fo,f; void main(){ float i=t-pa.w; f=i/pv.w; fo=pd.z; u=position.xy*2.0; if(f<0.0||f>1.0){ gl_Position=vec4(2.0,2.0,2.0,1.0); return; }
        float k=fo>0.5&&fo<1.5?3.2:1.6; float e=exp(-k*i); vec3 p=pa.xyz+pv.xyz*(1.0-e)/k-vec3(0.0,pd.x*i*i*0.5,0.0), v=pv.xyz*e-vec3(0.0,pd.x*i,0.0); if(pd.x>0.0&&p.y<pd.y){ p.y=pd.y; v*=0.05; }
        vec4 q=viewMatrix*vec4(p,1.0); vec3 vv=(viewMatrix*vec4(v,0.0)).xyz; float s=pc.w; vec2 o;
        if(fo<0.5){ vec2 d=length(vv.xy)>0.01?normalize(vv.xy):vec2(0,1); o=d*position.y*s*(1.0+min(5.0,length(vv)*0.55))+vec2(-d.y,d.x)*position.x*s*0.42*(1.0-f*0.7); }
        else if(fo<1.5){ float g=s*(0.45+1.5*sqrt(f)); o=position.xy*g+vec2(0.0,g*0.3); }
        else if(fo<2.5){ float a=pd.y; mat2 r=mat2(cos(a),sin(a),-sin(a),cos(a)); o=r*position.xy*s*(0.5+0.8*sqrt(f)); }
        else { float a=pa.x*40.0+i*9.0; mat2 r=mat2(cos(a),sin(a),-sin(a),cos(a)); o=r*(position.xy*vec2(0.34,1.0))*s; }
        q.xy+=o; c=vec4(pc.rgb,pd.w); gl_Position=projectionMatrix*q; }`,
      fragmentShader: `varying vec2 u; varying vec4 c; varying float fo,f; void main(){ float r=length(u),a;
        if(fo<0.5){ a=max(0.0,1.0-abs(u.x))*max(0.0,1.0-abs(u.y)); a=smoothstep(0.0,0.5,a)*(1.0-f*f); gl_FragColor=vec4(mix(c.rgb,vec3(1.0),smoothstep(0.35,0.9,a)*0.7*(1.0-f))*a,a*c.a); }
        else if(fo<1.5){ a=(1.0-smoothstep(0.05,0.95,r))*smoothstep(-0.8,0.0,u.y)*(1.0-f)*smoothstep(0.0,0.08,f)*0.6; gl_FragColor=vec4(c.rgb*a,a*c.a); }
        else if(fo<2.5){ float x=max(0.0,1.0-abs(u.x)*9.0*(0.35+abs(u.y)))*max(0.0,1.0-abs(u.y)), y=max(0.0,1.0-abs(u.y)*9.0*(0.35+abs(u.x)))*max(0.0,1.0-abs(u.x)); a=(max(x,y)+pow(max(0.0,1.0-r*1.6),2.0))*(1.0-f); gl_FragColor=vec4(mix(c.rgb,vec3(1.0),min(1.0,a))*a*1.3,0.0); }
        else { a=1.0-smoothstep(0.7,1.0,f); gl_FragColor=vec4(c.rgb*(0.8+0.2*u.y)*a,a); } }` });
    const o = new T.Mesh(g, m); o.frustumCulled = false; o.renderOrder = 8; o.name = 'impactos'; cena.add(o); this.m = o;
  }
  /** grav m/s², chao = altura em que para; opac 0 = luz somada, 1 = matéria opaca */
  soltar(p, v, cor, tam, vida, { grav = 0, chao = -9, forma = 0, opac = 0 } = {}) {
    const i = this.i * 4, d = this.d; this.i = (this.i + 1) % this.N; _c.set(cor); d.pa.set([p.x, p.y, p.z, this.t.value], i); d.pv.set([v.x, v.y, v.z, vida], i); d.pc.set([_c.r, _c.g, _c.b, tam], i); d.pd.set([grav, chao, forma, opac], i); this.sujo = true;
  }
  atualizar(dt) { this.t.value += dt; if (this.sujo) { for (const n in this.d) this.g.attributes[n].needsUpdate = true; this.sujo = false; } }
}

/** Marca no chão: onda de choque que se abre ou rachaduras em brasa. */
const chaoMat = (frag) => new T.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, uniforms: { f: { value: 0 }, cor: { value: new T.Color() }, s: { value: 0 } }, vertexShader: 'varying vec2 u; void main(){ u=uv*2.0-1.0; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }', fragmentShader: `uniform float f,s; uniform vec3 cor; varying vec2 u; ${RUIDO} void main(){ float r=length(u),an=atan(u.y,u.x); ${frag} }` });

export class Impactos {
  constructor(cena, mundo) {
    this.cena = cena; this.mundo = mundo; this.rastro = new Rastro(cena); this.p = new Particulas(cena); const quad = new T.PlaneGeometry(2, 2).rotateX(-Math.PI / 2);
    const marca = (frag, n) => Array.from({ length: n }, () => { const m = new T.Mesh(quad, chaoMat(frag)); m.visible = false; m.renderOrder = 2; cena.add(m); return { m, t: 0, dur: 0 }; });
    this.ondas = marca('float e=1.0-pow(1.0-f,2.4), w=0.05+0.12*(1.0-f); float d=r-e*0.94; float a=smoothstep(w,0.0,abs(d+w*0.5))*(1.0-f); float q=n(vec2(an*7.0+s,r*9.0-f*6.0)); a+=smoothstep(0.0,0.5,e-r)*smoothstep(e-0.45,e,r)*q*0.55*(1.0-f); a*=smoothstep(1.0,0.96,r); gl_FragColor=vec4(mix(cor*vec3(1.0,0.75,0.5),cor,a)*a*0.95,a*0.35);', 5);
    this.rachas = marca('float k=0.0; for(int i=0;i<9;i++){ float b=float(i)*0.698+sin(float(i)*7.3+s)*0.3, d=mod(an-b+3.1416,6.2832)-3.1416; d+=((n(vec2(r*9.0,float(i)*5.0+s))-0.5)*0.5+(n(vec2(r*26.0,float(i)*9.0+s))-0.5)*0.2)*smoothstep(0.02,0.35,r); float L=0.62+0.36*h(vec2(float(i),s)); k=max(k,smoothstep(0.036*(1.0-r/L)+0.004,0.0,abs(d)*r)*step(r,L)); } float v=1.0-smoothstep(0.75,1.0,f); float q=pow(1.0-f,2.2); float z=smoothstep(0.42,0.0,r)*0.45*v; gl_FragColor=vec4(cor*k*q*2.2+cor*smoothstep(0.5,0.0,r)*q*0.3,(k*0.8+z)*v);', 3);
    // pedaços de pedra que saltam
    this.pedras = new T.InstancedMesh(new T.DodecahedronGeometry(0.13, 0), tinta({ color: 0xa99bb8, vertexColors: false, plano: true }), 28); this.pedras.frustumCulled = false; this.pedras.layers.enable(CAMADA.move); this.pedras.visible = false; cena.add(this.pedras); this.pd = Array.from({ length: 28 }, () => ({ p: new T.Vector3(0, -50, 0), v: new T.Vector3(), r: new T.Vector3(), e: 0, t: 9 })); this.ip = 0;
    // espada de Aldren
    const mz = (this.mzEspada = new T.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: T.AdditiveBlending, depthWrite: false, opacity: 0, side: T.DoubleSide, fog: false })); this.espada = espadaLonga({ metal: mz, pano: mz }, { aco: 0x9a6424, ouro: 0xc85a10, couro: 0xa03c08, gema: 0xffe0a0 }); this.espada.scale.set(7.5, 15, 7.5); this.espada.rotation.order = 'YXZ'; this.espada.visible = false; this.espada.traverse((o) => { o.frustumCulled = false; o.renderOrder = 6; }); cena.add(this.espada); this.te = 9;
    const setor = () => { const m = new T.Mesh(quad, new T.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, uniforms: { f: { value: 0 }, arco: { value: 1 }, lin: { value: 0 }, cor: { value: new T.Color(0xff3a1a) } }, vertexShader: 'varying vec2 u; void main(){ u=uv*2.0-1.0; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
      fragmentShader: 'uniform float f,arco,lin; uniform vec3 cor; varying vec2 u; void main(){ if(lin>0.0){ float y=-u.y, w=lin*(1.0-smoothstep(0.86,1.0,y)); float d=abs(u.x)/max(w,0.001); if(d>1.0||y<0.0) discard; float e=smoothstep(0.7,0.95,d), s=step(y,f); float q=smoothstep(0.35,0.5,abs(fract(y*7.0-f*2.0+abs(u.x)*1.4)-0.5)); gl_FragColor=vec4(cor,(0.13+0.27*s+0.5*e+0.14*q)*smoothstep(0.0,0.12,f)*smoothstep(0.0,0.06,y)); return; } float r=length(u), a=abs(atan(u.x,-u.y)); float b=smoothstep(arco,arco-0.03/max(r,0.2),a)*smoothstep(1.0,0.985,r); float borda=max(smoothstep(0.95,0.985,r),smoothstep(arco-0.05/max(r,0.2),arco,a)); float cheio=step(r,f); gl_FragColor=vec4(cor,b*(0.16+0.3*cheio+0.5*borda)*smoothstep(0.0,0.12,f)); }' })); m.visible = false; m.renderOrder = 2; cena.add(m); return m; };
    this.setores = Array.from({ length: 10 }, setor); this.livres = [2, 3, 4, 5, 6, 7, 8, 9]; // 0 e 1 são do pátio de treino
  }
  chao(p) { return this.mundo.altura(p.x, p.z); }

  /** Estalo de metal: riscos saindo na direção do golpe. */
  faiscas(p, dir, { n = 14, cor = 0xffb04a, forca = 5, tam = 0.075, brilho = 1 } = {}) {
    const y = this.chao(p) + 0.02; for (let i = 0; i < n; i++) { const a = Math.random() * TAU, e = Math.random(), f = forca * (0.35 + Math.random() * 0.9); _d.set(dir.x * 1.1 + Math.cos(a) * 0.8, 0.15 + e * 1.1, dir.z * 1.1 + Math.sin(a) * 0.8).normalize().multiplyScalar(f); this.p.soltar(p, _d, i % 3 ? cor : 0xfff0c8, tam * (0.6 + e * 0.8), 0.22 + Math.random() * 0.35, { grav: 11, chao: y }); }
    if (brilho) { this.p.soltar(p, _d.set(0, 0, 0), cor, 0.85 * brilho, 0.14, { forma: 2, chao: Math.random() * 3 }); this.p.soltar(p, _d, cor, 0.55 * brilho, 0.12, { forma: 1 }); }
  }
  /** Lascas opacas: palha, madeira ou folhas. */
  lascas(p, dir, cores, { n = 12, forca = 3.4, tam = 0.16 } = {}) { const y = this.chao(p) + 0.03; for (let i = 0; i < n; i++) { const a = Math.random() * TAU, e = Math.random(); _d.set(dir.x * 0.9 + Math.cos(a), 0.5 + e * 1.3, dir.z * 0.9 + Math.sin(a)).normalize().multiplyScalar(forca * (0.4 + e)); this.p.soltar(p, _d, cores[i % cores.length], tam * (0.5 + Math.random() * 0.7), 0.7 + Math.random() * 0.7, { grav: 8.5, chao: y, forma: 3, opac: 1 }); } }
  poeira(p, { n = 8, r = 0.4, forca = 1.8, tam = 0.7, cor = 0xb6a3b4, dir } = {}) { const y = this.chao(p) + 0.12; for (let i = 0; i < n; i++) { const a = (i / n) * TAU + Math.random() * 0.6; _a.set(p.x + Math.cos(a) * r, y, p.z + Math.sin(a) * r); _d.set(Math.cos(a) * forca + (dir ? dir.x * forca : 0), 0.35 + Math.random() * 0.5, Math.sin(a) * forca + (dir ? dir.z * forca : 0)); this.p.soltar(_a, _d, cor, tam * (0.7 + Math.random() * 0.6), 0.5 + Math.random() * 0.4, { forma: 1, opac: 0.8 }); } }
  usar(lista, p, raio, dur, cor) { const o = lista.reduce((a, b) => (b.t / (b.dur || 0.01) > a.t / (a.dur || 0.01) || !b.m.visible ? b : a)), u = o.m.material.uniforms; o.t = 0; o.dur = dur; o.m.visible = true; o.m.position.set(p.x, this.chao(p) + 0.05, p.z); o.m.scale.setScalar(raio); o.m.rotation.y = Math.random() * TAU; u.cor.value.set(cor); u.s.value = Math.floor(Math.random() * 40); u.f.value = 0; }
  onda(p, raio, dur = 0.5, cor = 0xffa040) { this.usar(this.ondas, p, raio, dur, cor); }
  rachar(p, raio, dur = 3.2, cor = 0xff7a20) { this.usar(this.rachas, p, raio, dur, cor); }
  estilhacar(p, n = 10, raio = 0.6, forca = 4.5) { this.pedras.visible = true; for (let i = 0; i < n; i++) { const o = this.pd[(this.ip = (this.ip + 1) % 28)], a = Math.random() * TAU, e = Math.random(); o.p.set(p.x + Math.cos(a) * raio, this.chao(p) + 0.1, p.z + Math.sin(a) * raio); o.v.set(Math.cos(a) * forca * (0.3 + e * 0.6), forca * (0.7 + Math.random() * 0.7), Math.sin(a) * forca * (0.3 + e * 0.6)); o.r.set(Math.random() * 9, Math.random() * 9, Math.random() * 9); o.e = 0.5 + Math.random() * 1.1; o.t = 0; } }
  /** Queda da espada de luz: `cai` segundos até tocar o chão. */
  invocar(p, cai, cam) { this.espada.rotation.set(Math.PI / 2, Math.atan2(cam.x - p.x, cam.z - p.z) + Math.PI / 2, 0); // a face larga fica para a câmera
    this.espada.visible = true; this.te = 0; this.cai = cai; this.pe = this.chao(p); this.espada.position.set(p.x, 40, p.z); }
  pedirAviso() { return this.livres.pop() ?? -1; }
  devolverAviso(i) { this.livres.push(i); }
  /** Área de perigo. Em `linha`, `arco` é a meia largura em metros e `raio` o comprimento. */
  setor(i, p, rumo, raio, arco, f, cor = 0xff3a1a, linha = false) { const m = this.setores[i], u = m.material.uniforms; m.visible = f > 0; if (!m.visible) return; m.position.set(p.x, this.chao(p) + 0.045, p.z); m.rotation.y = rumo; m.scale.setScalar(raio); u.f.value = f; u.arco.value = arco / 2; u.lin.value = linha ? arco / raio : 0; u.cor.value.set(cor); }

  /** h = tempo do herói: o rastro congela junto com ele na pausa do impacto. */
  atualizar(dt, h = dt) {
    this.rastro.atualizar(h); this.p.atualizar(dt);
    for (const l of [this.ondas, this.rachas]) for (const o of l) if (o.m.visible) { o.t += dt; const f = o.t / o.dur; o.m.material.uniforms.f.value = f; if (f >= 1) o.m.visible = false; }
    if (this.pedras.visible) { let viva = false; this.pd.forEach((o, i) => { if (o.t > 2.2) _o.scale.setScalar(0); else { viva = true; o.t += dt; const y = this.mundo.altura(o.p.x, o.p.z) + 0.07; o.v.y -= 15 * dt; o.p.addScaledVector(o.v, dt); if (o.p.y < y) { o.p.y = y; o.v.y = Math.abs(o.v.y) > 1.2 ? -o.v.y * 0.35 : 0; o.v.x *= 0.6; o.v.z *= 0.6; o.r.multiplyScalar(0.6); } _o.position.copy(o.p); _o.rotation.set(o.r.x * o.t, o.r.y * o.t, o.r.z * o.t); _o.scale.setScalar(o.e * (1 - suavizar(1.6, 2.2, o.t))); } _o.updateMatrix(); this.pedras.setMatrixAt(i, _o.matrix); }); this.pedras.instanceMatrix.needsUpdate = true; this.pedras.visible = viva; }
    if (this.espada.visible) { this.te += dt; const k = this.te / this.cai, q = limitar(k), alto = this.pe + 7.2; this.espada.position.y = alto + (1 - q ** 3) * 26; this.mzEspada.opacity = k < 1 ? suavizar(0, 0.5, q) * 0.7 : 0.8 * (1 - suavizar(1, 1 + 1.1 / this.cai, k)); if (this.te > this.cai + 1.1) this.espada.visible = false; }
  }
}
