// Números de luta calculados da ficha do campeão e do nível salvo.
import { CAMPEOES } from '../dados/campeoes.js';
export function atributos(d) {
  const a = CAMPEOES.find((c) => c.id === d.campeao).at, n = d.nivel - 1;
  return { vida: 90 + a.Defesa * 10 + n * 5, poder: (8 + a.Força * 3) * (1 + n * 0.03), reducao: a.Defesa * 0.04, passo: 4.4 + a.Velocidade * 0.4, alcance: 0.9 + a.Alcance * 0.05, folego: 100 };
}
