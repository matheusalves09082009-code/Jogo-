// Fogo, halos, brasas, fumaça e portais. Tudo animado na GPU: a CPU só avança o relógio.
import * as T from 'three';
import { relogio } from './materiais.js';

const QUAD = new T.PlaneGeometry(1, 1);
const billboard = (geo, itens, cols) => {
  const g = new T.InstancedBufferGeometry(); g.index = geo.index; g.attributes.position = geo.attributes.position; g.attributes.uv = geo.attributes.uv; g.instanceCount = itens.length;
  const p = [], c = [], e = []; itens.forEach((i) => { p.push(i.p.x, i.p.y, i.p.z, i.t); const k = new T.Color(i.cor); c.push(k.r, k.g, k.b); e.push(i.fase ?? Math.random() * 10); });
  g.setAttribute('ip', new T.InstancedBufferAttribute(new Float32Array(p), 4)); g.setAttribute('ic', new T.InstancedBufferAttribute(new Float32Array(c), 3)); g.setAttribute('ie', new T.InstancedBufferAttribute(new Float32Array(e), 1));
  return g;
};

export function criarChamas(itens) {
  const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { t: relogio },
    vertexShader: `attribute vec4 ip; attribute vec3 ic; attribute float ie; varying vec2 u; varying vec3 c; varying float f; void main(){ u=uv; c=ic; f=ie;
      vec3 r=normalize(vec3(viewMatrix[0][0],0.0,viewMatrix[2][0])); vec3 w=ip.xyz + r*position.x*ip.w*0.86 + vec3(0,1,0)*(position.y+0.42)*ip.w*1.5; gl_Position=projectionMatrix*viewMatrix*vec4(w,1.0); }`,
    fragmentShader: `uniform float t; varying vec2 u; varying vec3 c; varying float f;
      float h(vec2 p){ return fract(sin(dot(p,vec2(41.3,289.1)))*4758.5); } float n(vec2 p){ vec2 i=floor(p),g=fract(p); g=g*g*(3.0-2.0*g); return mix(mix(h(i),h(i+vec2(1,0)),g.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),g.x),g.y); }
      void main(){ vec2 p=vec2((u.x-0.5)*2.0,u.y); float s=t*1.9+f; float d=n(vec2(p.x*2.2+f,p.y*2.6-s*1.5))*0.65+n(vec2(p.x*5.0,p.y*5.5-s*2.7))*0.35;
        p.x+=(d-0.5)*0.75*p.y; float w=0.62*pow(1.0-p.y,0.72)*smoothstep(-0.05,0.16,p.y); float b=w-abs(p.x)-d*0.34*p.y; float a=smoothstep(0.0,0.16,b); float k=smoothstep(0.1,0.42,b);
        vec3 q=mix(c*vec3(1.0,0.75,0.7),mix(c*1.6+0.12,vec3(1.0,0.93,0.72),0.62),k); gl_FragColor=vec4(q*a*(1.0-p.y*0.35),a); }` });
  const x = new T.Mesh(billboard(QUAD, itens), m); x.frustumCulled = false; x.renderOrder = 5; x.name = 'chamas'; return x;
}

export function criarHalos(itens, textura) {
  const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { t: relogio, m: { value: textura } },
    vertexShader: `uniform float t; attribute vec4 ip; attribute vec3 ic; attribute float ie; varying vec2 u; varying vec3 c; void main(){ u=uv; float q=0.9+0.1*sin(t*9.0+ie*7.0)*sin(t*5.3+ie); vec4 v=viewMatrix*vec4(ip.xyz,1.0);
      float d=-v.z; c=ic*q*smoothstep(0.8,3.0,d); v.xy+=position.xy*ip.w; v.z+=min(0.4,d*0.1); gl_Position=projectionMatrix*v; }`,
    fragmentShader: 'uniform sampler2D m; varying vec2 u; varying vec3 c; void main(){ gl_FragColor=vec4(c*texture2D(m,u).a,1.0); }' });
  const x = new T.Mesh(billboard(QUAD, itens), m); x.frustumCulled = false; x.renderOrder = 4; x.name = 'halos'; return x;
}

/** Partículas em ciclo. tipo: 0 brasa sobe do fogo, 1 fumaça, 2 vaga-lume, 3 espiral de portal. */
export function criarParticulas(emissores, textura) {
  const o = [], d = [], c = [], k = new T.Color();
  for (const e of emissores) for (let i = 0; i < e.n; i++) { o.push(e.p.x, e.p.y, e.p.z); d.push(e.tipo, Math.random(), e.r, e.tam); k.set(e.cor); c.push(k.r, k.g, k.b); }
  // embaralha para que reduzir a quantidade (qualidade baixa) atinja todos os emissores por igual
  const n = d.length / 4, ord = [...Array(n).keys()].sort(() => Math.random() - 0.5), g = new T.BufferGeometry();
  const pega = (a, t) => new T.Float32BufferAttribute(ord.flatMap((i) => a.slice(i * t, i * t + t)), t);
  g.setAttribute('position', pega(o, 3)); g.setAttribute('d', pega(d, 4)); g.setAttribute('c', pega(c, 3));
  const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, uniforms: { t: relogio, m: { value: textura }, esc: { value: 600 } },
    vertexShader: `uniform float t,esc; attribute vec4 d; attribute vec3 c; varying vec4 v; float h(float n){ return fract(sin(n*91.17)*4375.5); }
      void main(){ float s=d.y*100.0, a; vec3 p=position; float tam=d.w; float mis=0.0;
        if(d.x<0.5){ float f=fract(t*(0.22+h(s)*0.25)+d.y); float g=h(s+floor(t*(0.22+h(s)*0.25)+d.y)); p+=vec3((h(s+g)-0.5)*d.z+sin(t*2.0+s)*0.25*f, f*(2.2+g*2.2), (h(s+g+3.0)-0.5)*d.z+cos(t*1.7+s)*0.25*f); a=(1.0-f)*smoothstep(0.0,0.08,f); tam*=0.6+h(s+5.0)*0.8; }
        else if(d.x<1.5){ float f=fract(t*0.07+d.y); p+=vec3(f*f*3.4+sin(s+t*0.5)*0.35*f, f*7.5, -f*1.6+cos(s+t*0.4)*0.3*f); a=0.20*smoothstep(0.0,0.12,f)*(1.0-f); tam*=0.5+f*2.4; mis=1.0; }
        else if(d.x<2.5){ p+=vec3((h(s)-0.5)*2.0*d.z+sin(t*0.4+s)*1.3, h(s+1.0)*5.0+sin(t*0.7+s*2.0)*0.6, (h(s+2.0)-0.5)*2.0*d.z+cos(t*0.33+s*1.3)*1.3); a=0.75*pow(0.5+0.5*sin(t*(0.8+h(s+4.0))+s),2.0); }
        else { float f=fract(t*0.16+d.y), g=s+t*0.9; float r=d.z*(1.1-f*0.95); p+=vec3(cos(g)*r, sin(g)*r, 0.0); a=smoothstep(0.0,0.2,f)*(1.0-f*0.4); }
        v=vec4(c*a,a*mis); vec4 q=viewMatrix*vec4(p,1.0); gl_Position=projectionMatrix*q; gl_PointSize=clamp(tam*esc/max(-q.z,0.5),1.0,esc*0.4); }`,
    fragmentShader: 'uniform sampler2D m; varying vec4 v; void main(){ gl_FragColor=v*texture2D(m,gl_PointCoord).a; }' });
  const x = new T.Points(g, m); x.frustumCulled = false; x.renderOrder = 6; x.userData.total = n; x.name = 'particulas'; return x;
}

/** Superfície de energia em espiral. */
export function criarPortal(r, a, b, oval = 1) {
  const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: { t: relogio, a: { value: new T.Color(a) }, b: { value: new T.Color(b) } },
    vertexShader: 'varying vec2 u; void main(){ u=uv*2.0-1.0; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
    fragmentShader: `uniform float t; uniform vec3 a,b; varying vec2 u; float h(vec2 p){ return fract(sin(dot(p,vec2(41.3,289.1)))*4758.5); } float n(vec2 p){ vec2 i=floor(p),g=fract(p); g=g*g*(3.0-2.0*g); return mix(mix(h(i),h(i+vec2(1,0)),g.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),g.x),g.y); }
      void main(){ float r=length(u), an=atan(u.y,u.x)+r*3.6-t*0.75; vec2 q=vec2(cos(an),sin(an))*r*3.0; float k=n(q+t*0.22)*0.6+n(q*2.3-t*0.35)*0.4; float br=smoothstep(0.42,0.78,k+0.16*sin(an*3.0+r*7.0));
        vec3 c=mix(a*0.32,b,br*0.85); c+=b*smoothstep(0.66,0.97,r)*0.95; c+=mix(b,vec3(1.0),0.65)*pow(max(0.0,1.0-r*2.0),2.4)*0.75; float al=smoothstep(1.0,0.95,r)*(0.95+0.05*br); gl_FragColor=vec4(c,al);\n#include <colorspace_fragment>\n }` });
  const x = new T.Mesh(new T.CircleGeometry(r, 40).scale(1, oval, 1), m); x.renderOrder = 3; x.name = 'portal'; return x;
}

/** Poucas luzes reais que migram para as fontes mais próximas do jogador, sem piscar. */
export class LuzesProximas {
  constructor(cena, fontes) { this.cena = cena; this.fontes = fontes; this.luzes = []; this.espera = 0; }
  quantidade(n) {
    while (this.luzes.length > n) { const l = this.luzes.pop(); this.cena.remove(l.o); l.o.dispose(); }
    while (this.luzes.length < n) { const o = new T.PointLight(0xffffff, 0, 13, 1.7); this.cena.add(o); this.luzes.push({ o, f: null, k: 0 }); }
    this.espera = 0;
  }
  atualizar(dt, p, t) {
    if (!this.luzes.length) return;
    if ((this.espera -= dt) <= 0) { this.espera = 0.4; this.perto = [...this.fontes].sort((a, b) => a.p.distanceToSquared(p) - b.p.distanceToSquared(p)).slice(0, this.luzes.length); }
    const usadas = new Set(this.luzes.filter((l) => this.perto.includes(l.f)).map((l) => l.f));
    for (const l of this.luzes) {
      const fica = l.f && this.perto.includes(l.f); l.k += ((fica ? 1 : 0) - l.k) * Math.min(1, dt * 5);
      if (!fica && l.k < 0.03) { const n = this.perto.find((f) => !usadas.has(f)); if (n) { l.f = n; usadas.add(n); l.o.position.copy(n.p); l.o.color.set(n.cor); l.o.distance = n.alc || 13; } }
      if (l.f) l.o.intensity = l.k * l.f.i * (l.f.fixa ? 1 : 0.86 + 0.14 * Math.sin(t * 11 + l.f.p.x) * Math.sin(t * 7.3 + l.f.p.z));
    }
  }
}
