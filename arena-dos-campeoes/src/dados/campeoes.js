// Elenco. `pronto: true` = modelo, animações e controles existem de verdade no jogo.
export const CAMPEOES = [
  { id: 'guerreiro', nome: 'Guerreiro', lema: 'Força e equilíbrio', pronto: true, cor: '#c62836', arma: 'Espada longa e escudo', hab: 'Impacto do Titã', habTxt: 'Crava a espada no chão e abre uma onda de choque que derruba quem estiver em volta.', at: { Força: 4, Defesa: 4, Velocidade: 3, Alcance: 2 } },
  { id: 'assassino', nome: 'Assassino', lema: 'Velocidade e precisão', cor: '#5a6a9a', arma: 'Duas adagas', hab: 'Dança das Sombras', habTxt: 'Salta entre os inimigos em cortes rápidos.', at: { Força: 3, Defesa: 1, Velocidade: 5, Alcance: 1 } },
  { id: 'arqueiro', nome: 'Arqueiro', lema: 'Distância e mobilidade', cor: '#4a8a4a', arma: 'Arco e flechas especiais', hab: 'Chuva de Flechas', habTxt: 'Cobre uma área com dezenas de flechas.', at: { Força: 3, Defesa: 2, Velocidade: 4, Alcance: 5 } },
  { id: 'mago', nome: 'Mago', lema: 'Magia elemental', cor: '#8a4ac8', arma: 'Cajado e grimório', hab: 'Tempestade Arcana', habTxt: 'Invoca raios que saltam de alvo em alvo.', at: { Força: 5, Defesa: 1, Velocidade: 2, Alcance: 4 } },
  { id: 'berserker', nome: 'Berserker', lema: 'Dano extremo e fúria', cor: '#a03a2a', arma: 'Machado pesado', hab: 'Fúria Sangrenta', habTxt: 'Quanto menos vida, mais forte ele bate.', at: { Força: 5, Defesa: 3, Velocidade: 2, Alcance: 2 } },
  { id: 'paladino', nome: 'Paladino', lema: 'Defesa e proteção', cor: '#c8b060', arma: 'Espada, escudo e armadura pesada', hab: 'Julgamento Celestial', habTxt: 'Um pilar de luz fere os inimigos e cura o campeão.', at: { Força: 3, Defesa: 5, Velocidade: 1, Alcance: 2 } },
];
export const CAPAS = [
  { id: 'carmesim', nome: 'Carmesim do Lobo', cor: '#8f1420', claro: '#c62836', preco: 0 }, { id: 'floresta', nome: 'Verde da Floresta', cor: '#1d5a38', claro: '#3a8a58', preco: 150 }, { id: 'real', nome: 'Azul Real', cor: '#1c3a8a', claro: '#3f68c8', preco: 200 },
  { id: 'arcana', nome: 'Violeta Arcano', cor: '#4a1f86', claro: '#7d48c4', preco: 250 }, { id: 'sombra', nome: 'Manto da Sombra', cor: '#1a1720', claro: '#3a3546', preco: 300 }, { id: 'sol', nome: 'Ouro do Primeiro', cor: '#a8741c', claro: '#e0b04a', preco: 400 },
];
export const ARENAS = [
  { nome: 'Floresta Ancestral', txt: 'Árvores gigantes, ruínas e criaturas selvagens.', a: '#2c5e4c', b: '#8fce78' }, { nome: 'Coliseu dos Condenados', txt: 'Arquibancadas de pedra e guerreiros sem saída.', a: '#7a4a34', b: '#eab87a' }, { nome: 'Terras Congeladas', txt: 'Gelo, vento e feras que não sentem frio.', a: '#2c5a9a', b: '#b8e6ff' }, { nome: 'Vulcão Eterno', txt: 'Chão de lava e rocha instável.', a: '#7a1c10', b: '#ff8a3a' }, { nome: 'Abismo Sombrio', txt: 'Ruínas onde a magia apodreceu.', a: '#35185e', b: '#b06aff' },
];
export const MODOS_JOGO = [['Arena dos Campeões', 'Ondas de inimigos'], ['Sobrevivência', 'Quanto tempo você aguenta?'], ['Caçada aos Titãs', 'Enfrente chefes gigantes'], ['Desafio', 'Regras especiais'], ['Infinito', 'Ondas sem fim']];
export const TITAS = [['Rei Colosso', 'Gigante de pedra. Cada passo abre rachaduras no chão.'], ['Dragão Abissal', 'Alado. Cobre a arena de fogo.'], ['Devorador', 'Uma boca do tamanho de um portão.'], ['Rei Esqueleto', 'Luta com as armas dos campeões que venceu.'], ['Titã da Floresta', 'Madeira, raízes e uma raiva muito antiga.']];
