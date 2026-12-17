# Combate na mesa e na ficha

## Estados

[Comparativo dos 16 estados](comparison.png) com a legenda ampliada e a mesa na escala de jogo. Leia os ícones da esquerda para a direita. Na terceira e na quarta fileiras, os heróis 17, 18 e 19 mostram dois, três e cinco estados. No último caso, +2 abre a lista completa junto com os três símbolos. [Toque em uma tela de 390 px](tap.png).

O herói 8 é um mago com o estado Em Fúria. Os heróis 20 a 22 são bárbaros orc, elfa e humano. A fileira de inimigos mostra três caveiras de Maldição, em tamanhos diferentes, ao lado dos corações de Enfeitiçado. O mestre pode ver o estado Invisível do próprio herói 13. Na [apresentação pública](player.png), os indicadores invisíveis e o marcador privado 55 ficam ocultos.

Compare [grama](comparison.png), [madeira](wood-lit.png), [neve](snow-lit.png), [pedra na penumbra](stone-dim.png) e [escuridão](stone-dark.png). Os símbolos de `StatusPixel.tsx` usam as cores dos estados e as descrições de `statusRules`. O nome de um alvo de Maldição precisa identificar um único inimigo. O mestre também pode registrar o efeito temporário diretamente no alvo.

## Fúria

[Repouso](idle.png) · [Fúria e Maldição](active.png) · [Bloqueio](block.png) · [Retrato da ficha](barbarian.png) · [Ataques com Dilacerar](rage-4.png)

O tamanho visual aumenta 5% ao redor da base. A ocupação das casas e a iluminação continuam iguais. O brilho dos olhos usa os pixels visíveis da íris. O botão de ataque compara os dados e os bônus com a mesma ficha sem Fúria. Os testes cobrem a adaga nos níveis 1, 4 e 8, o dano desarmado e a volta ao estado normal.

### Draconato com duas lanças

[Repouso](draken-rest.png) · [Fúria anterior](draken-rage-before.png) · [Fúria atual](draken-rage-after.png)

Na mesa do mestre, desligar os indicadores de estados ocultava também o efeito da Fúria. Em `GmMap.tsx`, o efeito agora independe dos rótulos locais. A apresentação continua respeitando as permissões de cada personagem. O inspetor e a lista de protagonistas acompanham a miniatura.

As capturas usam a mesma escala no Diorama, com pele cobre, cabelo laranja e chifres curvos. A máscara de íris de `miniature.ts` já cobria os olhos. O ajuste em `rage.ts` reforça o contorno vermelho e clareia o centro da íris. A ilustração original permanece intacta. O teste em `gm-class-controls.spec.ts` confirma o gesto de ataque nas duas telas com o estado mantido privado.

## Gestos

[Humano em repouso](rest.png) · [Humano em ação](human-action.png) · [Orc](orc-action.png) · [Harpia](harpy-action.png)

1. Espada na direita, espada na esquerda, espada com as duas mãos e golpe com o escudo.
2. Arco, besta, arma de fogo e cajado.
3. Arremesso de adaga, carta, soco e conjuração com foco.

O teste dispara os gestos juntos para comparação e desacelera o relógio de efeitos. No jogo, a preparação leva 100 ms e a pose de ação dura 160 ms na velocidade padrão. O teste compara a imagem de cada personagem antes do gesto e após o retorno ao repouso. A harpia mantém os pés no solo quando lança a carta com a mão livre. Isso evita cortar as asas no espaço da pose em pé.

Os gestos usam as camadas da miniatura e os efeitos de impacto de `combat-vfx.png`. Os desenhos dos projéteis e da fumaça são originais. Nenhuma nova ilustração de personagem ou geração por prompt foi necessária. Veja também [mãos e armas de Briga](../brawl/README.md) e [Agarrão e Bully](../bully/README.md).

## Transformação

[Antes](original.png) · [Pico da fumaça](smoke.png) · [Lobo](wolf.png) · [Gato na ficha](cat.png) · [Retrato após reverter](reverted.png)

A sequência de cinco quadros em `form-smoke.svg` dura 500 ms. A troca visual ocorre no terceiro quadro, aos 220 ms. A preferência de movimento reduzido faz a troca imediatamente. O teste usa o seletor do mestre, a apresentação pública e a ficha móvel. A reversão recupera os pixels do retrato inicial.

## Porte no mapa

O sapo comum é Pequeno e o sapo gigante é Médio. Antes, a mesma ilustração ocupava quase toda a casa nos dois casos. A mesa agora aplica 62% da escala original aos Pequenos. O teste mede os desenhos e as áreas de seleção nas visões Tática, Diorama e pública.

![Sapo comum, personagem Médio e sapo gigante](size.png)

## Reprodução

Na raiz do projeto, execute `npm run test:e2e -- gm-scale.spec.ts gm-class-controls.spec.ts gm-indicators.spec.ts gm-gestures.spec.ts session-play.spec.ts --workers=1`. As capturas ficam na pasta de resultados configurada para o Playwright.


## Magias e efeitos na mesa

A opção **Mostrar área aos jogadores** usa o contorno contínuo da área pública. O mestre continua vendo cada casa. O ataque usa a área tática mesmo quando a projeção pública omite obstáculos privados. No menu de magias de um herói, **Sucesso** vem marcado. Informar o d20 muda a avaliação para o resultado do teste.

- Em **Gás Tóxico**, escolha **Posicionar nuvem** ou um alvo. A [nuvem](gas.png) acompanha a área, aplica Enjoado e Vulnerável e retira apenas os estados que ela causou. Use **Dispersar gás** quando houver vento forte. Uma nuvem crítica indica uma hora. O mestre acompanha esse prazo.
- Em [Fogo Frio](blue.png), o desenho da chama usa a paleta azul e o dano continua sendo Frio. O modo **Ambos** combina o dano informado com o efeito. Use **Encerrar efeito** para calor extremo.
- A reação de **Escudo Arcano** tem confirmação própria. O mestre informa o teste e a redução, gastando a Mana da reação. A confirmação de dano é separada.
- **Despertar os Mortos** usa os cadáveres selecionados e o limite de DV. O mestre controla os comandos, a concentração, as restrições de luz e sal e a passagem de tempo.

A revisão capturou o canvas da janela conectada em [área livre](livre.png) e [área ocupada](ocupada.png). Cada quadro contém a camada da magia sem o fundo, com nove tipos de impacto e cinco entregas. Para repetir, defina `GM_ATLAS=1` e execute `npm run test:e2e -- gm-living.spec.ts --grep "atlas na"`.

## Ensaio de inverno

[Neve e neblina na tela dos jogadores](neve.png) e [mapas da aventura](../../environment/titio/README.md). O painel tático mostra a proteção do Titio. A cobertura do mapa e o botão **Sob cobertura** bloqueiam a proteção. Só as coberturas explicitamente públicas recortam a neve para os jogadores. Encerrar a nevasca não remove neve do terreno.

Cada ataque múltiplo avança um golpe por confirmação e reaproveita o último protagonista válido. Para mudar de alvo, use o seletor ou **Visar no mapa**. A Embrulhadora tem oito braços independentes. Contra ela, escolha **Mirar** para informar o braço. Ao registrar somente sucesso ou fracasso, inclua a penalidade no resultado. Ao registrar a face do d20, a mesa aplica a penalidade. O mestre decide deslocamentos forçados, audição, iluminação especial, ocupantes e consequências narrativas.
