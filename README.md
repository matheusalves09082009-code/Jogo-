# Ilha dos Faróis

RPG de ação de fantasia sombria para celular: mundo 3D aberto com personagens em pixel art 3D. Roda direto no navegador, sem instalação.

**História:** os cinco faróis da ilha se apagaram na mesma noite, e os afogados começaram a voltar andando. Nilo e Luma partem para reacender as torres antes que a Maré Sem Lua tome tudo.

## O que tem

- 4 heróis jogáveis, trocados na hora: Nilo (espada e lança), Luma (cajado e magia), Kaira (arco) e Dorn (armas pesadas). Kaira e Dorn são recrutados na aventura.
- 17 armas em 5 estilos de luta, visíveis no personagem, e 4 armaduras.
- Seis biomas, 15 lugares para descobrir, sete torres e viagem rápida entre faróis acesos.
- 6 chefes e 15 tipos de inimigos.
- 19 espécies de animais que pastam, fogem e voam, com caça, culinária e um bestiário de 34 criaturas.
- Missões, contratos de caça, forja, botica, dia e noite, clima e salvamento automático.

## Como rodar

O jogo usa módulos ES, então precisa de um servidor local simples:

```sh
python3 -m http.server 8000
```

Abra `http://localhost:8000` no navegador. Para jogar no celular, publique a pasta em qualquer hospedagem estática, como o GitHub Pages.

## Controles

| Ação | Celular | Teclado |
| --- | --- | --- |
| Andar | Arrastar no lado esquerdo | WASD ou setas |
| Câmera | Arrastar no lado direito | Arrastar o mouse, Z e X, roda para zoom |
| Atacar | Espada | J |
| Rolar | Seta circular | Espaço |
| Técnica especial | Estrela | F |
| Trocar de herói | Setas ou retrato | Q |
| Magias | Botões coloridos | 1 a 4 |
| Poção | Frasco | R |
| Interagir | Botão central | E |
| Menu | Menu | M |

## Como o código está dividido

| Arquivo | Papel |
| --- | --- |
| `src/game.js` | Laço principal, câmera, luz, combate e salvamento |
| `src/world.js` | Relevo, biomas, vegetação, construções, água, céu e clima |
| `src/voxel.js` | Transforma cada personagem em cubinhos coloridos |
| `src/bake.js` | Esqueletos, poses e retratos |
| `src/sprites.js` | Corpos, roupas, armas, animais e poses |
| `src/fauna.js` | Comportamento da vida selvagem |
| `src/data.js` | Heróis, armas, inimigos, chefes e espécies (mexa aqui para balancear) |
| `src/story.js` | Falas, missões, loja e contratos |
| `src/ui.js` | HUD, menus e controles |
| `src/audio.js` | Música e efeitos sintetizados |

Nenhuma imagem é carregada: todos os personagens são gerados por código quando o jogo abre.

Usa [three.js](https://threejs.org) (licença MIT) e as fontes Grenze Gotisch e Alegreya Sans (licença OFL), incluídas na pasta.

## Floresta dos Goblins RPG (v10)

Outro jogo, em um arquivo só: `Floresta_dos_Goblins_RPG_v10.html`. Basta abrir no navegador, sem servidor e sem internet. Ele continua os saves da v9 quando é aberto no mesmo endereço.
