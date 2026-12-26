# Arena dos Campeões

Jogo 3D de ação e combate por ondas para Android e navegador, em Three.js. Esta versão cobre a **Fase 1 (fundação 3D)** e a **Fase 2 (personagem)** do documento mestre.

## Jogar

Abra `index.html`. É um arquivo único, com código, estilo e fontes embutidos, e funciona sem internet.

| Ação | Celular | Teclado e mouse |
| --- | --- | --- |
| Andar e correr | Joystick na esquerda (até a borda corre) | WASD ou setas, Shift anda devagar |
| Olhar | Arrastar na direita | Arrastar o mouse |
| Aproximar | Pinça | Roda |
| Interagir | Botão dourado | E |
| Trocar câmera | Ícone de câmera | C |
| Configurações | Engrenagem | Esc |

## Desenvolver

```sh
npm install
npm run dev     # http://localhost:8080, remonta a cada recarga
npm run build   # gera index.html
npm test        # testes no navegador (precisa do Playwright com Chromium)
```

O código fica em `src/`. O `index.html` é gerado: não edite à mão.

## Arquitetura

| Pasta | Responsabilidade |
| --- | --- |
| `src/principal.js` | Laço do jogo, estados, movimento do herói, ligação entre os sistemas |
| `src/nucleo/` | Câmera, entrada (toque, mouse, teclado), colisão, salvamento, áudio, qualidade gráfica |
| `src/grafico/` | Modelagem (lofts e lotes), texturas, materiais, céu, fogo, partículas e portais |
| `src/personagens/` | Esqueleto, animações, capa com física, peças do corpo, armas, Guerreiro e moradores |
| `src/lobby/` | Fortaleza: peças de construção, estrutura, locais interativos e vegetação |
| `src/interface/` | HUD, painéis e sala de exibição 3D |
| `src/dados/` | Textos e números: campeões, capas, missões e falas |

Decisões que as próximas fases aproveitam:

- **Personagens** usam um esqueleto comum de 19 ossos com pele articulada. Um campeão novo é uma lista de peças mais um porte em `animacoes.js`.
- **Contrato do campeão** (fim de `guerreiro.js`): `grupo`, `malhaCapa`, `atualizar`, `tocar`, `trocarCapa`. Um modelo GLB pode entrar cumprindo o mesmo contrato. O carregador de GLB ainda não existe.
- **Passos** têm o comprimento medido pela própria perna, para o pé não deslizar em nenhuma velocidade.
- **Cenário** é juntado por material e por setor: poucas chamadas de desenho e descarte do que está fora da câmera.
- **Colisão** é analítica (círculos, caixas e rampas) e também serve à câmera. Uma arena cria o próprio `Mundo`.
- **Luzes**: até 5 luzes reais migram para as fontes mais próximas do jogador.
- **Qualidade**: três perfis e resolução dinâmica, que cede nitidez antes de perder fluidez.

## Situação

| Sistema | Estado |
| --- | --- |
| Lobby, iluminação, sombras, céu, partículas | Funciona |
| Guerreiro: modelo, andar, correr, gestos, capa | Funciona |
| Três câmeras, toque, teclado, configurações | Funciona |
| Missões do lobby, moedas, nível, coroas, loja de capas | Funciona |
| Salvamento em LocalStorage, com cópia em IndexedDB | Funciona |
| Música do lobby e sons | Funciona (sintetizados) |
| Nível do personagem | Sobe, mas ainda não altera atributos |
| Atributos e habilidade do Guerreiro | Só texto, até a Fase 3 |
| Ferreiro, Portal das Arenas, Portal dos Titãs | Painel informativo, sem função até as Fases 7, 5 e 6 |
| Outros cinco campeões | Só ficha, até a Fase 8 |
| Combate, inimigos, ondas, chefes, equipamentos | Não iniciados |

## Licenças

[three.js](https://threejs.org) (MIT). Fontes Grenze e Barlow Semi Condensed (OFL, em `src/fontes/`).
