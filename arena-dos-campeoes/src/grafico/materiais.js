// Materiais compartilhados. A cor vem dos vértices; a textura dá o acabamento.
import * as T from 'three';

export const relogio = { value: 0 }; // tempo global lido pelos shaders

/** Luz de contorno discreta, para o personagem se destacar do fundo. */
export function contornoDeLuz(m, cor = 0xa9b6ff, forca = 0.5) {
  m.onBeforeCompile = (s) => {
    s.uniforms.uContorno = { value: new T.Color(cor).multiplyScalar(forca) };
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uContorno;')
      .replace('#include <opaque_fragment>', `float cl = pow(1.0 - saturate(dot(normalize(vViewPosition), normal)), 3.2);
        outgoingLight += uContorno * cl * (0.45 + 0.55 * saturate(normal.y + 0.4));\n#include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'contorno';
  return m;
}

export function criarMateriais(t) {
  const M = {};
  const std = (nome, op) => { M[nome] = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, metalness: 0, ...op }); M[nome].name = nome; return M[nome]; };
  const com = (x, n = 1) => ({ map: x.cor, normalMap: x.normal, normalScale: new T.Vector2(n, n) });
  std('muro', com(t.muro, 0.9));
  std('laje', { ...com(t.laje, 0.8), roughness: 0.82 });
  std('telha', com(t.telha, 0.9));
  std('madeira', com(t.madeira, 0.7));
  std('chao', { ...com(t.chao, 0.6), roughness: 1 });
  std('pedra', { roughness: 0.95 });
  std('folha', { roughness: 0.95, side: T.DoubleSide });
  std('metal', { roughness: 0.42, metalness: 0.85, envMapIntensity: 1.3 });
  std('pano', { roughness: 0.95, side: T.DoubleSide });
  std('papel', { map: t.pergaminho, side: T.DoubleSide });
  M.brilho = new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false }); // janelas, runas e lava
  M.brilho.userData.semSombra = true;
  std('estandarte', { map: t.estandarte, side: T.DoubleSide, roughness: 0.9 });
  // As bandeiras ondulam no vértice: custo zero de CPU.
  M.estandarte.onBeforeCompile = (s) => {
    s.uniforms.uT = relogio;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float vento;\nuniform float uT;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        float fz = position.x * 0.9 + position.z * 1.1;
        float on = sin(uT * 2.1 + fz - vento * 3.4) * 0.16 + sin(uT * 3.7 + fz * 2.0 - vento * 6.0) * 0.06;
        transformed += objectNormal * (on + 0.1) * vento;`);
  };
  M.mapasNormais = Object.fromEntries(Object.entries(M).filter(([, m]) => m.normalMap).map(([k, m]) => [k, m.normalMap]));
  return M;
}

/** Liga ou desliga os mapas de relevo conforme a qualidade escolhida. */
export function aplicarRelevo(M, ligado) {
  for (const k in M.mapasNormais) { M[k].normalMap = ligado ? M.mapasNormais[k] : null; M[k].needsUpdate = true; }
}
