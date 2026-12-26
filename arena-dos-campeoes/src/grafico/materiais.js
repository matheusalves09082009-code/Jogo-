// Materiais do cenário. A cor vem dos vértices; a textura traz o acabamento e o relevo já pintados.
import * as T from 'three';
import { tinta } from './tinta.js';
export { relogio } from './tinta.js';

export function criarMateriais(t) {
  const M = {}, por = (nome, op = {}) => { M[nome] = tinta(op); M[nome].name = nome; };
  por('muro', { map: t.muro.cor }); por('laje', { map: t.laje.cor }); por('telha', { map: t.telha.cor }); por('madeira', { map: t.madeira.cor }); por('chao', { map: t.chao.cor });
  por('pedra'); por('folha', { dupla: true }); por('metal', { metal: 1 }); por('pano', { dupla: true }); por('papel', { map: t.pergaminho, dupla: true });
  por('estandarte', { map: t.estandarte, dupla: true, vento: true }); // ondula no vértice: custo zero de CPU
  M.brilho = new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false }); M.brilho.userData.semSombra = true; // janelas, runas e lava
  return M;
}
