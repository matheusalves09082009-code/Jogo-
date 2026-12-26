// Missões do lobby. `feito(stats)` devolve o progresso real, calculado das estatísticas salvas.
export const MISSOES = [
  { id: 'locais', nome: 'Conheça a fortaleza', txt: 'Visite os seis locais do pátio', meta: 6, feito: (s) => s.locais.length, moedas: 150, xp: 60 },
  { id: 'conversas', nome: 'Vozes da fortaleza', txt: 'Converse com quatro moradores', meta: 4, feito: (s) => s.conversas.length, moedas: 120, xp: 50 },
  { id: 'cameras', nome: 'Todos os ângulos', txt: 'Use as três câmeras', meta: 3, feito: (s) => s.cameras.length, moedas: 80, xp: 30 },
  { id: 'terraco', nome: 'Vista do alto', txt: 'Suba ao terraço do castelo', meta: 1, feito: (s) => +s.terraco, moedas: 80, xp: 30 },
  { id: 'metros', nome: 'Pernas de campeão', txt: 'Percorra 800 metros', meta: 800, feito: (s) => Math.floor(s.metros), moedas: 150, xp: 60 },
  { id: 'coroas', nome: 'Coroas perdidas', txt: 'Encontre as sete coroas escondidas', meta: 7, feito: (s) => s.coroas.length, moedas: 400, xp: 150 },
  { id: 'derrubados', nome: 'Palha ao vento', txt: 'Derrube oito alvos no pátio de treino', meta: 8, feito: (s) => s.derrubados, moedas: 150, xp: 70 },
  { id: 'combos', nome: 'Mestre da lâmina', txt: 'Complete os quatro combos do Guerreiro', meta: 4, feito: (s) => s.combos.length, moedas: 200, xp: 90 },
  { id: 'contras', nome: 'Olho por olho', txt: 'Apare o autômato e contra-ataque três vezes', meta: 3, feito: (s) => s.contras, moedas: 250, xp: 110 },
  { id: 'cacador', nome: 'Caçador de criaturas', txt: 'Vença quinze criaturas nas provas do portal', meta: 15, feito: (s) => Object.values(s.criaturas).reduce((a, b) => a + b, 0), moedas: 250, xp: 120 },
  { id: 'especies', nome: 'Bestiário vivo', txt: 'Vença uma criatura de cada espécie', meta: 6, feito: (s) => Object.keys(s.criaturas).length, moedas: 300, xp: 140 },
  { id: 'provas', nome: 'Digno do portal', txt: 'Vença as sete provas', meta: 7, feito: (s) => s.provas.length, moedas: 500, xp: 250 },
];
