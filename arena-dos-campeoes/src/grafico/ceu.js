// Céu de fim de tarde, reflexos do ambiente, montanhas e mar de nuvens em volta da fortaleza.
import * as T from 'three';
import { fbm, TAU, suavizar, limitar, semente } from '../nucleo/util.js';
import { pedra } from './geometria.js';

export const DIR_SOL = new T.Vector3(-0.62, 0.62, 0.56).normalize();
export const COR_NEVOA = 0x9088c6;

const CEU = `
  vec3 fundo(vec3 d){
    float h = d.y; vec3 s = normalize(vec3(-0.80,0.16,0.10));
    float az = pow(max(dot(normalize(vec3(d.x,0.0,d.z)+1e-5), normalize(vec3(s.x,0.0,s.z))),0.0),2.0);
    vec3 c = mix(vec3(0.29,0.25,0.56), vec3(0.075,0.095,0.33), smoothstep(0.0,0.5,h));
    c = mix(c, vec3(0.030,0.040,0.19), smoothstep(0.42,1.0,h));
    c += mix(vec3(0.20,0.11,0.19), vec3(0.98,0.42,0.17), az) * exp(-max(h,0.0)*mix(8.0,5.0,az)) * 0.85;
    float so = max(dot(d,s),0.0); c += vec3(1.0,0.6,0.3)*pow(so,16.0)*0.45 + vec3(1.0,0.8,0.55)*pow(so,300.0)*2.2;
    return c;
  }
  float hs(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
  float ns(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),f.x),f.y); }
  float fb(vec2 p){ float s=0.0,a=0.5; for(int i=0;i<6;i++){ s+=a*ns(p); p=p*2.03+7.1; a*=0.5; } return s; }`;

/** Pinta o céu uma única vez em uma textura: depois ele custa quase nada por quadro. */
export function criarCeu(render, cena, n) {
  const alvo = new T.WebGLRenderTarget(n, n / 2, { type: T.HalfFloatType, depthBuffer: false, wrapS: T.RepeatWrapping, generateMipmaps: false });
  const mat = new T.ShaderMaterial({ depthTest: false, depthWrite: false, toneMapped: false, vertexShader: 'varying vec2 u; void main(){ u=uv; gl_Position=vec4(position.xy,0.0,1.0); }', fragmentShader: `varying vec2 u; ${CEU}
    void main(){ float a=(u.x-0.5)*6.2831853, e=(u.y-0.5)*3.14159265; vec3 d=vec3(cos(a)*cos(e), sin(e), sin(a)*cos(e)); vec3 c=fundo(d);
      vec2 q=d.xz/(d.y+0.22)*1.15; float w=fb(q*0.7+3.0); float n=fb(q*vec2(1.0,1.5)+w*1.6); float l=fb((q+vec2(0.16,-0.05))*vec2(1.0,1.5)+w*1.6);
      float dens=smoothstep(0.50,0.74,n)*smoothstep(0.0,0.14,d.y); float luz=clamp((n-l)*4.0+0.5,0.0,1.0);
      vec3 nv=mix(vec3(0.22,0.17,0.42), vec3(0.95,0.56,0.46), luz*0.75+0.1); nv=mix(nv,fundo(d)*1.25,0.3);
      c=mix(c,nv,dens*0.86);
      vec2 g=vec2(a*90.0,e*90.0); float st=step(0.9965,hs(floor(g)))*smoothstep(0.35,0.75,d.y)*(1.0-dens); c+=st*vec3(0.8,0.85,1.0)*0.55*smoothstep(0.5,0.1,length(fract(g)-0.5));
      gl_FragColor=vec4(c,1.0); }` });
  const q = new T.Mesh(new T.PlaneGeometry(2, 2), mat), s = new T.Scene(); s.add(q); q.frustumCulled = false;
  render.setRenderTarget(alvo); render.render(s, new T.Camera()); render.setRenderTarget(null); mat.dispose();
  const domo = new T.Mesh(new T.SphereGeometry(900, 40, 24), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false, uniforms: { t: { value: alvo.texture } }, vertexShader: 'varying vec3 p; void main(){ p=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
    fragmentShader: 'uniform sampler2D t; varying vec3 p; void main(){ vec3 d=normalize(p); vec2 u=vec2(atan(d.z,d.x)/6.2831853+0.5, asin(clamp(d.y,-1.0,1.0))/3.14159265+0.5); gl_FragColor=vec4(textureLod(t,u,0.0).rgb,1.0);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n }' }));
  domo.renderOrder = -10; domo.name = 'ceu'; cena.add(domo);
  // reflexos nas armaduras: céu + chão escuro + clarão do sol
  const amb = new T.Scene(), d2 = domo.clone(); d2.scale.setScalar(0.05); amb.add(d2);
  const chao = new T.Mesh(new T.CircleGeometry(40, 24).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: 0x4d3c4e })); chao.position.y = -4; amb.add(chao);
  const sol = new T.Mesh(new T.SphereGeometry(4), new T.MeshBasicMaterial({ color: new T.Color(14, 8.5, 5) })); sol.position.copy(DIR_SOL).multiplyScalar(22); amb.add(sol);
  const pm = new T.PMREMGenerator(render); cena.environment = pm.fromScene(amb, 0.03, 0.1, 100).texture; pm.dispose();
  return domo;
}

/** Encosta da fortaleza e cordilheira: um único relevo polar com neve nos picos. */
export function criarMontanhas(mat) {
  const A = 144, raios = [38, 43, 46, 50, 56, 64, 74, 86, 100, 116, 132, 150, 168, 188, 210, 234, 262, 294, 330, 372, 420, 480], P = [], C = [], I = [];
  const alt = (a, r) => {
    const x = Math.cos(a) * r, z = Math.sin(a) * r, q = suavizar(42, 84, r) * -46;
    const rid = 1 - Math.abs(fbm(x * 0.0085 + 40, z * 0.0085 + 40, 4) * 2 - 1), env = suavizar(105, 225, r) * (0.55 + 0.75 * fbm(Math.cos(a) * 1.7 + 9, Math.sin(a) * 1.7 + 9, 2));
    const vale = 1 - 0.62 * suavizar(0.8, 0.98, Math.cos(a - Math.PI)); // abre o horizonte para o pôr do sol
    return q + (fbm(x * 0.07, z * 0.07, 3) - 0.5) * 12 * suavizar(43, 60, r) + rid ** 2.4 * 118 * env * vale + env * 10;
  };
  raios.forEach((r, i) => { for (let j = 0; j < A; j++) { const a = (j / A) * TAU + (i % 2) * 0.02, rr = r * (1 + (i > 5 ? (fbm(j * 0.7, i * 3.1, 2) - 0.5) * 0.12 : 0)); P.push(Math.cos(a) * rr, i === 0 ? -0.6 : alt(a, rr), Math.sin(a) * rr); } });
  for (let i = 0; i < raios.length - 1; i++) for (let j = 0; j < A; j++) { const k = (j + 1) % A, a = i * A + j, b = i * A + k, c = (i + 1) * A + k, d = (i + 1) * A + j; (i + j) % 2 ? I.push(a, b, c, a, c, d) : I.push(a, b, d, b, c, d); }
  let g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setIndex(I); g = g.toNonIndexed(); g.computeVertexNormals();
  const p = g.attributes.position, n = g.attributes.normal, c = new T.Color(), roc = new T.Color(0x62587f), roc2 = new T.Color(0x877aa0), neve = new T.Color(0xe9ecff), mata = new T.Color(0x4a6a58);
  for (let i = 0; i < p.count; i += 3) {
    const y = (p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3, ny = n.getY(i), r = Math.hypot(p.getX(i), p.getZ(i));
    c.copy(roc).lerp(roc2, fbm(i * 0.37, y * 0.05, 2)); if (r < 60) c.lerp(mata, limitar(ny * 1.4 - 0.7) * 0.8);
    c.lerp(neve, suavizar(26, 50, y + ny * 20) * suavizar(0.12, 0.5, ny));
    for (let k = 0; k < 3; k++) C.push(c.r, c.g, c.b);
  }
  g.setAttribute('color', new T.Float32BufferAttribute(C, 3));
  const m = new T.Mesh(g, mat); m.name = 'montanhas'; m.matrixAutoUpdate = false; return m;
}

export function criarNuvens() {
  const al = semente(77), g = pedra(1, al, 0.42, 1); g.computeVertexNormals();
  const m = new T.InstancedMesh(g, new T.MeshLambertMaterial({ color: 0xd9ccf2, emissive: 0x4b3f78, emissiveIntensity: 0.55 }), 120), o = new T.Object3D();
  for (let i = 0; i < 120; i++) { const a = al() * TAU, r = 84 + al() ** 0.7 * 200, s = 13 + al() * 26; o.position.set(Math.cos(a) * r, -30 + al() * 7, Math.sin(a) * r); o.scale.set(s * 1.3, s * 0.62, s); o.rotation.y = al() * 6; o.updateMatrix(); m.setMatrixAt(i, o.matrix); }
  m.frustumCulled = false; m.name = 'nuvens'; return m;
}
