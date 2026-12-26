# Arena dos Campeões

Jogo 3D de ação e combate por ondas para Android e navegador, em Three.js. Esta versão cobre a **Fase 1 (fundação 3D)**, a **Fase 2 (personagem)**, a **Fase 3 (combate)** e a **Fase 4 (inimigos)** do documento mestre. Treine no pátio e lute nas sete provas do Portal das Arenas.

## Jogar

Abra `index.html`. É um arquivo único, com código, estilo e fontes embutidos, e funciona sem internet.

| Ação | Celular | Teclado e mouse |
| --- | --- | --- |
| Andar e correr | Joystick na esquerda (até a borda corre) | WASD ou setas, Shift anda devagar |
| Olhar | Arrastar na direita | Arrastar o mouse |
| Aproximar | Pinça | Roda |
| Interagir | Botão que aparece perto do local | E |
| Ataque rápido | Botão dourado da espada | J, ou clique no pátio |
| Ataque pesado | Botão do martelo | K |
| Defender (segurar) e aparar | Botão do escudo | L, ou botão direito |
| Esquivar | Botão da seta | Espaço |
| Impacto do Titã | Botão com anel de recarga | Q |
| Juízo de Aldren | Botão com anel de fúria | R |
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
| `src/combate/` | Regras do combate, atributos, alvos de treino, projéteis e provas |
| `src/inimigos/` | Modelos, golpes, inteligência de cada criatura e coordenação do grupo |
| `src/lobby/` | Fortaleza: peças de construção, estrutura, locais interativos, pátio de treino e vegetação |
| `src/interface/` | HUD, painéis e sala de exibição 3D |
| `src/dados/` | Textos e números: campeões, capas, missões e falas |

Decisões que as próximas fases aproveitam:

- **Personagens** usam um esqueleto comum de 19 ossos com pele articulada. Um campeão novo é uma lista de peças mais um porte em `animacoes.js`.
- **Contrato do campeão** (fim de `guerreiro.js`): `grupo`, `malhaCapa`, `atualizar`, `tocar`, `trocarCapa`. Um modelo GLB pode entrar cumprindo o mesmo contrato. O carregador de GLB ainda não existe.
- **Golpes** são dados em `golpes.js`: poses por posição de mão, lâmina e pés, mais dano, alcance, janela de acerto e encadeamento. `cinematica.js` resolve as juntas.
- **Contrato do alvo** (topo de `treino.js`): `pos`, `raio`, `vida`, `receber`, `atualizar`, `atordoar`. Os inimigos entram na lista `combate.alvos` cumprindo o mesmo contrato e ferem o herói por `ctx.ferir`.
- **Criatura nova**: geometria em `modelos.js`, ataques em `golpes.js`, números em `CRIATURAS` e manias em `pensar` (`inimigo.js`). `DANO` regula a dificuldade geral.
- **Grupo** (`bando.js`): distribui lugares em volta do herói, libera no máximo dois ataques de perto e dois de longe e escolhe caminhos livres. As ondas da Fase 5 só precisam chamar `bando.criar`.
- **Rosto pintado** (`rostos.js`, `dados/cabeca.js`): a cabeça do Guerreiro é a malha e a pintura do boneco enviado como referência. Os moradores usam a mesma base com crânio, nariz, pelos e tom próprios. O porte de cartum sai de `proporcao()` (`HEROICO` no `esqueleto.js`).
- **Superfície única** (`superficie.js`): metal, couro, pano, pele e osso são dados por vértice de um só material, então cada personagem é uma chamada de desenho, mais a arma.
- **Impactos** têm memória fixa e rodam na GPU: nada é criado durante a luta.
- **Passos** têm o comprimento medido pela própria perna, para o pé não deslizar em nenhuma velocidade.
- **Cenário** é juntado por material e por setor: poucas chamadas de desenho e descarte do que está fora da câmera.
- **Colisão** é analítica (círculos, caixas e rampas) e também serve à câmera. Uma arena cria o próprio `Mundo`.
- **Luz pintada** (`grafico/tinta.js`): todas as tochas viram um mapa de luz visto de cima, calculado uma vez. O cenário grava a própria sombra uma vez e só quem se move refaz a sua a cada quadro. Não há luzes reais, mapa normal nem reflexo do ambiente.
- **Qualidade que se ajusta** (`nucleo/qualidade.js`): abaixo de 46 quadros por segundo a resolução cai na medida do atraso; se ainda faltar, o jogo desce um perfil e avisa.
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
| Combate do Guerreiro: 4 combos, esquiva, bloqueio, aparo, contra-ataque, habilidade e ultimate | Funciona |
| Atributos e nível | Valem na luta: vida, dano, proteção, alcance e velocidade |
| Alvos de treino | Três bonecos e um autômato com dois ataques. Não são os inimigos do jogo |
| Inimigos: goblin, esqueleto, orc, lobo, espectro e campeão corrompido | Funciona. Percepção, cerco em grupo, ataques próprios, vida e reação a dano |
| Provas do Portal das Arenas | Funciona. Sete lutas na praça, provisórias até as arenas próprias da Fase 5 |
| Ferreiro, Portal dos Titãs | Painel informativo, sem função até as Fases 7 e 6 |
| Outros cinco campeões | Só ficha, até a Fase 8 |
| Arenas, ondas, chefes e monstros gigantes, equipamentos | Não iniciados |

## Licenças

[three.js](https://threejs.org) (MIT). Fontes Grenze e Barlow Semi Condensed (OFL, em `src/fontes/`).
