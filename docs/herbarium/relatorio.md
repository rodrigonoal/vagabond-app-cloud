# Herbarium e calculadora de magia

## Direção visual

As três paletas foram comparadas com a mesma ficha de Druida, em Forma Selvagem, com Fadiga, Caído e Concentração. A comparação inclui Combustão em entrega Remota, o catálogo denso de habilidades, um capítulo aberto do Guia e a Mesa com mapa tático. [Comparação das variantes](variantes.webp)

| Variante | Fundo | Cartão | Cabeçalho | Seleção | Ação |
| --- | --- | --- | --- | --- | --- |
| A · Parchment | #D9CDB5 | #EEE3CC | #E1D0AD | #D8BC99 | #80512C |
| B · Herbarium | #C9C1B3 | #E3DDD0 | #D5CCBA | #CDB09D | #83472F |
| C · Earth | #B1A498 | #D3C7B9 | #C6B5A5 | #BC9B86 | #74412D |

Parchment deu mais peso ao papel amarelado nas páginas longas. Earth deu mais peso às superfícies de fundo e reduziu a separação percebida entre as camadas da ficha. Herbarium ficou entre os dois em luminosidade, com os campos bem delimitados no catálogo e uma base discreta para a ficha de jogo. No servidor de desenvolvimento, os parâmetros `herbarium=parchment` e `herbarium=earth` permitem rever as alternativas com o tema Herbarium selecionado.

| Grupo | Tokens de Herbarium |
| --- | --- |
| Estrutura | Painel #D9D2C4, campo #EAE5DA, elevação #E9E2D5, linha #AFA596, borda interativa #706351 |
| Texto | Principal #332F29, secundário #4D453A |
| Interação | Terracota #783E29, foco #7D422A, ação #83472F, texto da ação #FFF5E9, detalhe de capa #D5D0BF |
| Mapa | Fundo #D2C9B9, grade #756957 |
| Validação | Erro #8F2F43, aviso #68480F, êxito #386346, informação #345D7E |

A estrutura usa a mesma paleta do provedor de tema e as variáveis CSS existentes. O ocre quente aparece em superfícies editoriais. Treino, resistências, recursos, categorias e marcadores conservam seus matizes mecânicos. PV usa vermelho, Mana e Estudo usam azuis distintos, Sorte continua verde e Fadiga mantém o marrom. As adaptações escurecem alguns azuis, verdes, violetas, vermelhos e neutros de dano, armadura e estados para leitura nos fundos quentes. Ações primárias gerais usam terracota, ações de magia usam violeta e confirmações destrutivas usam vinho. [Definições completas da paleta](../../apps/web/src/sheet/herbarium.ts)

## Contraste

Razões calculadas pela luminância relativa sRGB. Os testes de interface também compõem as camadas de fundo reais no Chromium para medir texto, foco e bordas renderizados, incluindo superfícies abertas em portais.

| Combinação | Razão |
| --- | ---: |
| Texto principal sobre cartão | 9,83:1 |
| Texto secundário sobre painel | 6,27:1 |
| Texto secundário sobre seleção | 4,62:1 |
| Foco sobre fundo | 4,38:1 |
| Borda de campo sobre fundo | 3,27:1 |
| Texto da ação primária | 6,70:1 |
| Branco na ação destrutiva | 7,91:1 |
| Aviso sobre cartão | 6,15:1 |
| Mana sobre cartão | 6,38:1 |
| Grade sobre o mapa | 3,27:1 |

A revisão usa 4,5:1 para texto comum e 3:1 para indicadores visuais de controle e foco. As linhas de separação puramente decorativas usam a borda estrutural mais suave.

## Cobertura

| Área | Verificação |
| --- | --- |
| Navegação e preferência | Sol, Lua e Folha no local habitual. Claro e português são os padrões. A preferência antiga de Mesa continua válida. Troca em outra aba, recarga e cor inicial antes de montar o React. |
| Ficha de edição | Identidade, criação, lista de seleção, foco, exportação, compras e confirmação destrutiva. |
| Ficha de jogo | Recursos, controles de PV, resistências, perícias, estados, Forma Selvagem, Concentração, progressão, inventário, loja e alquimia. |
| Guias | Capítulo expandido com regras, cabeçalhos, busca, tabelas, painel de leitura e diagramas no Guia do Jogador. Rotas/editorial e bibliotecas do Mestre. |
| Referência | Ancestralidades, classes, habilidades, alquimia, feitiços e bestiário. Inspeções, filtros, ajuda de regras e ausência de resultados. Bestiário, tabelas e itens mágicos do Mestre. |
| Mesa e apresentação | Mesa, mapa com grade, painéis, preferência na apresentação pública. |
| Componentes flutuantes | Rolador, popovers de regras, listas, diálogo em tela pequena, calculadora, avisos e mensagens da loja. |
| Conta e nuvem | Abertura da biblioteca de heróis, formulário de acesso, aviso de credenciais e controles da ficha com sessão simulada no Chromium local. |
| Assets | Os nove diagramas WebP mantêm as geometrias e dimensões. O tema utiliza a mesma apresentação clara desses assets, os ícones canônicos e as cores de marcador do mapa. |

Os testes passam pelos layouts de 1440, 768 e 320 px, com as rotas centrais e a calculadora em português e inglês. [Comparação responsiva](responsivo.webp)

O modo escuro e seu seletor antigo foram usados como controle junto com o modo claro. As capturas antes/depois da inclusão da Folha usam a mesma versão experimental da calculadora e do Guia nos dois lados. Essas capturas registram a integração visual feita durante a avaliação do tema. A comparação de pixels abaixo do cabeçalho da ficha mostrou catálogo, Guia e Mesa idênticos nos dois temas, com diferença de dois pixels na captura da calculadora clara. [Comparação do claro](claro.webp) · [Comparação do escuro](escuro.webp)

## Verificação

O build de produção passou no branch isolado. Os testes do tema cobrem persistência, cor inicial, contraste de controles, autenticação com sessão simulada e navegação em português e inglês em 1440, 768 e 320 px. Parchment e Earth continuam disponíveis apenas no servidor de desenvolvimento.
