// Missões do lobby. `feito(stats)` devolve o progresso real, calculado das estatísticas salvas.
export const MISSOES = [
  { id: 'locais', nome: 'Conheça a fortaleza', txt: 'Visite os seis locais do pátio', meta: 6, feito: (s) => s.locais.length, moedas: 150, xp: 60 },
  { id: 'conversas', nome: 'Vozes da fortaleza', txt: 'Converse com quatro moradores', meta: 4, feito: (s) => s.conversas.length, moedas: 120, xp: 50 },
  { id: 'cameras', nome: 'Todos os ângulos', txt: 'Use as três câmeras', meta: 3, feito: (s) => s.cameras.length, moedas: 80, xp: 30 },
  { id: 'terraco', nome: 'Vista do alto', txt: 'Suba ao terraço do castelo', meta: 1, feito: (s) => +s.terraco, moedas: 80, xp: 30 },
  { id: 'metros', nome: 'Pernas de campeão', txt: 'Percorra 800 metros', meta: 800, feito: (s) => Math.floor(s.metros), moedas: 150, xp: 60 },
  { id: 'coroas', nome: 'Coroas perdidas', txt: 'Encontre as sete coroas escondidas', meta: 7, feito: (s) => s.coroas.length, moedas: 400, xp: 150 },
];
