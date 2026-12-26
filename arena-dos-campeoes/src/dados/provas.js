// Provas do Portal das Arenas (Fase 4): lutas avulsas na praça. As arenas com ondas da Fase 5 vão usar as mesmas criaturas.
export const PROVAS = [
  { id: 'saqueadores', nome: 'Saqueadores', txt: 'Três goblins rápidos que buscam as suas costas.', dif: 1, bando: ['goblin', 'goblin', 'goblin'], moedas: 60, xp: 40, cor: '#7f9a3c' },
  { id: 'ossos', nome: 'Flechas de osso', txt: 'Arqueiros mantêm distância enquanto um goblin distrai.', dif: 2, bando: ['esqueleto', 'esqueleto', 'goblin'], moedas: 80, xp: 50, cor: '#4aa6b8' },
  { id: 'matilha', nome: 'A matilha', txt: 'Quatro lobos rodeiam e dão o bote um de cada vez.', dif: 2, bando: ['lobo', 'lobo', 'lobo', 'lobo'], moedas: 90, xp: 60, cor: '#6d6a98' },
  { id: 'clava', nome: 'Quebra-escudos', txt: 'Um orc que não recua com golpe leve, com dois goblins.', dif: 3, bando: ['orc', 'goblin', 'goblin'], moedas: 120, xp: 80, cor: '#b0502c' },
  { id: 'veu', nome: 'O véu', txt: 'Um espectro protege os aliados e some quando você chega perto.', dif: 3, bando: ['espectro', 'esqueleto', 'lobo', 'lobo'], moedas: 140, xp: 90, cor: '#2f9a98' },
  { id: 'corrompido', nome: 'O campeão corrompido', txt: 'Duelo. Ele bloqueia, encadeia golpes e contra-ataca.', dif: 4, bando: ['corrompido'], moedas: 180, xp: 120, cor: '#8a3fd0' },
  { id: 'horda', nome: 'Todos de uma vez', txt: 'Sete criaturas de todas as espécies.', dif: 5, bando: ['orc', 'goblin', 'goblin', 'lobo', 'esqueleto', 'espectro', 'corrompido'], moedas: 260, xp: 180, cor: '#c22a34' },
];
// Como vencer cada uma: aparece no painel depois do primeiro encontro.
export const DICAS = {
  goblin: 'Cai rápido, mas desvia. Espere o salto e puna a queda.', esqueleto: 'A linha no chão mostra a flecha. Aparar devolve o tiro.', lobo: 'Agacha antes do bote. Saia da linha e ataque quando ele pousar.',
  orc: 'Só golpes pesados interrompem. Faça a investida dele bater em uma parede.', espectro: 'Derrube primeiro: ele protege os outros. As orbes podem ser aparadas.', corrompido: 'Golpe pesado abre a guarda. Três cortes bloqueados e ele contra-ataca.',
};
