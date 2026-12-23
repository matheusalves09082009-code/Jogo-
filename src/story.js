// Falas, missões, loja e forja.
import { talk, toast, openMenu, endScreen } from './ui.js';
import { EQUIP, PRECO, forja, MAGIAS } from './data.js';
import { POI } from './world.js';
import { sfx } from './audio.js';

export const NPCS = [
  { id: 'zuri', nome: 'Dona Zuri', x: 3.2, z: 4.6 }, { id: 'baku', nome: 'Baku', x: 7, z: -2.5 }, { id: 'mirela', nome: 'Mirela', x: -4, z: 8.3 },
  { id: 'tina', nome: 'Tina', x: 9.8, z: 7.4 }, { id: 'olavo', nome: 'Seu Olavo', x: -8.6, z: -2.8 },
];
export const GALINHAS = [[-27, 16], [25, -19], [16, 34]];

export function objetivo(G) {
  const { S } = G, falta = ['floresta', 'deserto', 'neve'].filter(k => !S.lit.includes(k));
  if (!S.q.intro) return { titulo: 'O apagão', texto: 'Fale com Dona Zuri', x: 3.2, z: 4.6 };
  if (falta.length) { const k = falta[0]; return { titulo: `Faróis acesos: ${3 - falta.length} de 3`, texto: S.boss.includes(k) ? `Acenda o ${POI[k].nome}` : `Siga até o ${POI[k].nome}`, x: POI[k].x, z: POI[k].z }; }
  if (!S.lit.includes('mae')) return { titulo: 'A última chama', texto: S.boss.includes('mae') ? 'Acenda o Farol-Mãe' : 'Enfrente a Maré no Farol-Mãe', x: 0, z: 76 };
  return { titulo: 'A ilha brilha', texto: 'Explore à vontade' };
}
export function missoes(G) {
  const { S } = G, l = [{ nome: 'O apagão', texto: `${objetivo(G).texto}.`, feita: S.lit.includes('mae') }];
  if (S.q.baku) l.push({ nome: 'Fogo na forja', texto: `Leve 4 minérios para Baku. Você tem ${S.inv.ferro}. Quebre as pedras com pontos alaranjados.`, feita: S.q.baku === 2 });
  if (S.q.tina) l.push({ nome: 'Galinhas fujonas', texto: `Encontre as galinhas de Tina em volta da vila: ${S.gal.length} de 3.${S.gal.length === 3 ? ' Volte e fale com Tina.' : ''}`, feita: S.q.tina === 2 });
  if (S.q.olavo) l.push({ nome: 'Sombras da noite', texto: `Vença espectros à noite, fora da vila: ${Math.min(3, S.espectros)} de 3.${S.espectros >= 3 ? ' Volte e fale com Seu Olavo.' : ''}`, feita: S.q.olavo === 2 });
  return l;
}
const give = (G, id) => { if (!G.S.bag.includes(id)) G.S.bag.push(id); toast(`Você ganhou: ${EQUIP[id].nome}`); sfx('nivel'); };

export async function intro(G) {
  await talk('zuri', 'Dona Zuri', ['Nilo! Luma! Graças às marés vocês acordaram.', 'Esta noite os três faróis da ilha se apagaram, um por um. E sem luz, a Maré Sem Lua sobe.', 'Os guardiões dos faróis enlouqueceram no escuro. Vocês vão ter que vencê-los para chegar às lâmpadas.']);
  await talk('luma', 'Luma', ['Eu ainda tenho um restinho de brilho nas asas. Dá para acender três faróis, se o Nilo não me deixar virar jantar de lobo.']);
  await talk('nilo', 'Nilo', ['Combinado. Eu bato, você ilumina.']);
  await talk('zuri', 'Dona Zuri', ['Comecem pelo Farol do Musgo, a oeste. Sigam a trilha e o ponto amarelo no mapa. Quando se cansarem, a fogueira da vila cura tudo.']);
  G.S.q.intro = 1; G.S.inv.pocao += 2; toast('Você ganhou: 2 poções'); G.save();
}

export async function conversa(G, id) {
  const { S } = G, n = S.lit.length;
  if (id === 'zuri') {
    if (!S.q.intro) return intro(G);
    if (S.lit.includes('mae')) return talk(id, 'Dona Zuri', ['Olhem só. Dá para ver os quatro fachos daqui da praça. Obrigada, meus faroleiros.']);
    if (n === 3) return talk(id, 'Dona Zuri', ['Três luzes! A barreira de sombra no sul se desfez.', 'A Maré está enrolada no Farol-Mãe. Quando o olho dela brilhar e o chão ficar vermelho, saiam de cima!']);
    return talk(id, 'Dona Zuri', [['O Farol do Musgo fica a oeste, no meio da floresta. O guardião é lento, mas pisa forte.', 'Um já brilha! Agora sigam a trilha do leste, até as dunas.', 'Falta o Farol do Gelo, ao norte. A Yeti pula longe: rolem na hora certa.'][n], 'Lembrem de gastar os pontos de nível no menu.']);
  }
  if (id === 'baku') {
    if (!S.q.baku) { S.q.baku = 1; await talk(id, 'Baku', ['Essa espada aí? Isso é um palito de dente, garoto.', 'Me traga 4 minérios que eu faço uma de verdade. É a pedra com pontos alaranjados. Tem perto das trilhas.']); if (S.inv.ferro < 4) return; }
    if (S.q.baku === 1) {
      if (S.inv.ferro < 4) return talk(id, 'Baku', [`Você tem ${S.inv.ferro} de 4 minérios. A forja espera.`]);
      S.inv.ferro -= 4; S.q.baku = 2; give(G, 'temperada'); S.equip.arma = 'temperada'; G.refresh(); G.addXp(30);
      return talk(id, 'Baku', ['Isso! Escuta esse som. Toma, já está na sua mão.', 'Se trouxer mais minério e umas moedas, eu afio qualquer lâmina sua.']);
    }
    return openMenu(null, { titulo: 'Forja do Baku', itens: () => {
      const c = forja(S.forja), max = S.forja >= 6;
      return [{ nome: max ? 'Lâmina no limite' : `Afiar para +${S.forja + 1}`, desc: max ? 'Não dá para afiar mais que isso.' : `Ataque +3 em qualquer espada. Custa ${c.ferro} minérios (você tem ${S.inv.ferro}) e ${c.moeda} moedas.`, btn: 'Afiar', off: max || S.inv.ferro < c.ferro || S.moeda < c.moeda, fn: () => { S.inv.ferro -= c.ferro; S.moeda -= c.moeda; S.forja++; G.refresh(); sfx('nivel'); } }];
    } });
  }
  if (id === 'mirela') return openMenu(null, { titulo: 'Banca da Mirela', itens: () => [
    { nome: 'Comprar poção', desc: `Cura metade da vida dos dois. ${PRECO.pocao} moedas. Você tem ${S.inv.pocao}.`, btn: 'Comprar', off: S.moeda < PRECO.pocao, fn: () => { S.moeda -= PRECO.pocao; S.inv.pocao++; sfx('item'); } },
    { nome: 'Preparar poção', desc: `Troque ${PRECO.erva} ervas-brasa por uma poção. Você tem ${S.inv.erva}.`, btn: 'Preparar', off: S.inv.erva < PRECO.erva, fn: () => { S.inv.erva -= PRECO.erva; S.inv.pocao++; sfx('cura'); } },
    { nome: 'Vender gosma', desc: `6 moedas cada. Você tem ${S.inv.gosma}.`, btn: 'Vender', off: !S.inv.gosma, fn: () => { S.inv.gosma--; S.moeda += 6; sfx('item'); } },
    ...(S.bag.includes('concha') ? [] : [{ nome: EQUIP.concha.nome, desc: `Amuleto. ${EQUIP.concha.desc} 120 moedas.`, btn: 'Comprar', off: S.moeda < 120, fn: () => { S.moeda -= 120; give(G, 'concha'); } }]),
  ] });
  if (id === 'tina') {
    if (!S.q.tina) { S.q.tina = 1; await talk(id, 'Tina', ['Minhas galinhas fugiram quando a luz apagou! Eram três.', 'Uma gosta da floresta, outra foi para o lado das dunas e a última desceu para o sul.']); return; }
    if (S.q.tina === 1 && S.gal.length < 3) return talk(id, 'Tina', [`Faltam ${3 - S.gal.length}. Elas ficam ciscando do lado de fora da cerca.`]);
    if (S.q.tina === 1) { S.q.tina = 2; give(G, 'pena'); G.addXp(60); return talk(id, 'Tina', ['Pipoca, Canjica e Farofa! Vocês são demais!', 'Essa pena caiu da Canjica. Quem usa corre mais. Sério. Coloque na mochila.']); }
    return talk(id, 'Tina', ['A Farofa botou um ovo azul hoje. Acho que ela viu coisa demais.']);
  }
  if (!S.q.olavo) { S.q.olavo = 1; return talk('olavo', 'Seu Olavo', ['Não durmo há dias. De noite, espectros rondam a cerca e sussurram meu nome.', 'Derrubem três deles, faz favor. Dá para esperar a noite na fogueira.']); }
  if (S.q.olavo === 1 && S.espectros < 3) return talk('olavo', 'Seu Olavo', [`Foram ${S.espectros} de 3. Eles só aparecem à noite, longe das casas.`]);
  if (S.q.olavo === 1) { S.q.olavo = 2; give(G, 'trevo'); G.addXp(90); return talk('olavo', 'Seu Olavo', ['Que silêncio bonito. Hoje eu durmo.', 'Fiquem com meu broche. Me deu sorte a vida inteira.']); }
  return talk('olavo', 'Seu Olavo', ['Zzz... hã? Ah, são vocês. Boa noite. Ou bom dia.']);
}

export async function acender(G, id) {
  const { S } = G; S.lit.push(id); G.world.setLit(id); sfx('farol'); toast(`${POI[id].nome} aceso!`, true); G.heal(); G.addXp(50); G.save();
  if (id === 'mae') {
    await new Promise(r => setTimeout(r, 2600));
    await talk('luma', 'Luma', ['Conseguimos. Olha o mar, Nilo... ele voltou a ser azul.']);
    await talk('nilo', 'Nilo', ['Eu bati, você iluminou.']);
    await endScreen('A ilha brilha de novo', 'Os quatro faróis estão acesos e a Maré Sem Lua voltou para o fundo. Obrigado por jogar! Você pode continuar explorando, terminar as missões da vila e afiar a sua lâmina.', 'Continuar na ilha');
    return;
  }
  const m = MAGIAS.find(q => q.farol === id);
  await talk('luma', 'Luma', [{ floresta: 'A luz do Musgo é morninha... Sinto a seiva correndo. Agora posso curar a gente!', deserto: 'O vento das dunas está dançando na minha mão. Vou puxar todo mundo para o centro!', neve: 'Brrr! Gelo na ponta dos dedos. Quero ver bicho andar congelado.' }[id]]);
  toast(`Luma aprendeu ${m.nome}`);
  if (S.lit.length === 3) { G.world.barrier.visible = false; await talk('luma', 'Luma', ['Você ouviu isso? A barreira no sul caiu. O Farol-Mãe está nos esperando.']); }
}
