# Ilha dos Faróis

RPG de ação para celular: mundo 3D pixelado com personagens em sprites 2D. Inspirado no estilo visual e na dupla de heróis de *EthrA* (StoneLab Games), com história, personagens, arte e música próprios.

Você controla **Nilo** (espada) e **Luma** (magia). Os faróis da ilha se apagaram: vença os guardiões, reacenda as luzes e enfrente a Maré Sem Lua.

## Jogar

O jogo usa módulos JavaScript, então precisa de um servidor (abrir o arquivo direto não funciona):

```
python3 -m http.server 8000
```

Depois abra `http://localhost:8000`. Para jogar pelo celular, ative o GitHub Pages neste repositório: não há etapa de build.

## Controles

| Ação | Celular | Teclado |
| --- | --- | --- |
| Andar | arrastar no lado esquerdo | WASD ou setas |
| Girar câmera | arrastar no lado direito | mouse, Z e X |
| Atacar / rolar / trocar herói | botões | J / Espaço / Q |
| Magias / poção | botões | 1 a 4 / R |
| Interagir / menu | botões | E / M |

## Código

- `src/game.js`: laço principal, câmera, combate, inimigos, salvamento
- `src/world.js`: relevo, biomas, vila, faróis, água, luz do dia
- `src/sprites.js`: toda a pixel art, desenhada por código
- `src/story.js`: falas, missões, loja e forja
- `src/data.js`: números de itens, magias, inimigos e chefes (mexa aqui para balancear)
- `src/ui.js` e `src/audio.js`: interface, controles, música e efeitos

Bibliotecas incluídas: three.js (MIT) e a fonte Pixelify Sans (OFL).
