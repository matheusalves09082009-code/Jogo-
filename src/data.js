// Tabelas do RPG: itens, inimigos, magias e textos de missão.
export const EQUIP = {
  treino: { nome: 'Espada de treino', tipo: 'arma', atk: 0, desc: 'Lascada, mas é sua.' },
  temperada: { nome: 'Espada temperada', tipo: 'arma', atk: 5, desc: 'Obra de Baku. Ataque +5.' },
  duna: { nome: 'Lâmina da duna', tipo: 'arma', atk: 9, desc: 'Curva como o vento. Ataque +9.' },
  presa: { nome: 'Presa de gelo', tipo: 'arma', atk: 13, desc: 'Nunca derrete. Ataque +13.' },
  tunica: { nome: 'Túnica de faroleiro', tipo: 'roupa', def: 0, desc: 'Cheira a sal e óleo de lampião.' },
  couro: { nome: 'Colete de couro', tipo: 'roupa', def: 3, desc: 'Defesa +3.' },
  casco: { nome: 'Peitoral de casco', tipo: 'roupa', def: 6, desc: 'Feito de escaravelho. Defesa +6.' },
  trevo: { nome: 'Broche de trevo', tipo: 'amuleto', hp: 25, desc: 'Vida +25 para os dois.' },
  concha: { nome: 'Concha cantante', tipo: 'amuleto', mag: 5, desc: 'Magia +5.' },
  pena: { nome: 'Pena dourada', tipo: 'amuleto', vel: .12, desc: 'Vocês correm 12% mais rápido.' },
};
export const TIPOS = { arma: 'Arma', roupa: 'Roupa', amuleto: 'Amuleto' };
export const ITENS = { erva: 'Erva-brasa', ferro: 'Minério', gosma: 'Gosma', pocao: 'Poção' };

export const MAGIAS = [
  { id: 'faisca', nome: 'Faísca', mp: 12, cd: 2.5, cor: '#ff8a4c', desc: 'Explosão de fogo no inimigo mais próximo.' },
  { id: 'seiva', nome: 'Seiva', mp: 18, cd: 8, cor: '#7fdc7a', farol: 'floresta', desc: 'Cura os dois heróis.' },
  { id: 'redemoinho', nome: 'Vento', mp: 20, cd: 7, cor: '#ffcf6a', farol: 'deserto', desc: 'Redemoinho que puxa e fere em volta.' },
  { id: 'geada', nome: 'Geada', mp: 24, cd: 10, cor: '#8fe4ff', farol: 'neve', desc: 'Congela todos por perto por 3 segundos.' },
];

// tipo: 'salto' avança no alvo; 'tiro' dispara de longe.
export const INIMIGOS = {
  gosma: { nome: 'Gosma', hp: 22, atk: 7, vel: 2.4, xp: 8, moeda: 4, alt: 1.35, tipo: 'salto', drop: ['gosma', .6] },
  gosmaAreia: { nome: 'Gosma de areia', hp: 40, atk: 11, vel: 2.7, xp: 15, moeda: 7, alt: 1.5, tipo: 'salto', drop: ['gosma', .7] },
  lobo: { nome: 'Lobo', hp: 32, atk: 10, vel: 4, xp: 13, moeda: 6, alt: 1.6, tipo: 'salto', drop: ['erva', .3] },
  loboNeve: { nome: 'Lobo branco', hp: 54, atk: 15, vel: 4.2, xp: 22, moeda: 10, alt: 1.75, tipo: 'salto', drop: ['erva', .3] },
  cogumelo: { nome: 'Cogumelo azedo', hp: 28, atk: 9, vel: 1.8, xp: 13, moeda: 6, alt: 1.6, tipo: 'tiro', cor: 0xe378b4, drop: ['erva', .6] },
  escorpiao: { nome: 'Escorpião', hp: 48, atk: 13, vel: 3.2, xp: 19, moeda: 9, alt: 1.6, tipo: 'salto', drop: ['ferro', .4] },
  diabrete: { nome: 'Diabrete', hp: 42, atk: 13, vel: 2.6, xp: 21, moeda: 10, alt: 1.75, tipo: 'tiro', cor: 0xa8f0ff, drop: ['ferro', .4] },
  espectro: { nome: 'Espectro', hp: 44, atk: 12, vel: 3, xp: 24, moeda: 12, alt: 1.95, tipo: 'tiro', cor: 0xa07aff, drop: ['pocao', .15], voa: true },
};
export const CHEFES = {
  floresta: { sprite: 'troncudo', nome: 'Troncudo, o Raiz-Velha', hp: 360, atk: 14, vel: 2, alt: 4.4, xp: 120, moeda: 80, golpes: ['pisao', 'chuva', 'leque'], cria: 'cogumelo', cor: 0xb8e06a, premio: 'couro' },
  deserto: { sprite: 'escaravelho', nome: 'Khepra, o Escaravelho-Rei', hp: 740, atk: 17, vel: 2.7, alt: 4, xp: 170, moeda: 110, golpes: ['investida', 'leque', 'pisao'], cria: 'escorpiao', cor: 0xffc45a, premio: 'casco' },
  neve: { sprite: 'yeti', nome: 'Bruma, a Yeti', hp: 820, atk: 20, vel: 2.5, alt: 4.5, xp: 220, moeda: 140, golpes: ['pisao', 'investida', 'chuva'], cria: 'diabrete', cor: 0xa8f0ff, premio: 'presa' },
  mae: { sprite: 'mare', nome: 'A Maré Sem Lua', hp: 1900, atk: 24, vel: 2.6, alt: 5.4, xp: 500, moeda: 400, golpes: ['leque', 'chuva', 'investida', 'pisao'], cria: 'espectro', cor: 0xa07aff },
};
export const PRECO = { pocao: 15, erva: 3 };
export const forja = n => ({ ferro: 2 + n * 2, moeda: 30 + n * 35 });
export const xpPara = n => Math.round(28 * n ** 1.45);
