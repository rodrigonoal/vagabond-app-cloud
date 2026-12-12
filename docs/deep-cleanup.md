# Limpeza do repositório

O escopo atual e os comandos de desenvolvimento estão no [README](../README.md). As regras entram pelos catálogos de `packages/rulebook` e pelos cálculos de `packages/domain`. A comparação parte da árvore de trabalho de `full-stack-preview` com o ajuste de Fabricar. A linha de base foi copiada antes das edições e instalada separadamente com o mesmo lockfile.

## Inventário

| Área | Responsabilidade e evidência consultada |
|---|---|
| Interface e seletores | `App` monta a ficha, as rotas e os fluxos de uso. `PeopleSheet`, `GearSheet` e `SpellPicker` têm caminhos de apresentação condicionados ao antigo modo de desenvolvimento. Conferi o caminho inicial de produção, as flags, a marca do tema e os seletores Playwright. |
| Magia, itens e criaturas | `SpellDeliveryCalculator` organiza escolha, custo, preparo e acionamento. `SpellCastReview` usa o Rolador compartilhado. O orçamento está em `spell-calculator`; `sheet-tracking`, `item-use` e `play-creatures` guardam estados e efeitos por exemplar. Preservei a distinção mecânica entre preparo, resolução e efeitos persistidos. |
| Fabricação e equipamento | `character` já fornece o limite de Ofício por Jornada. `crafting` repetia a tabela numérica para calcular a previsão. O recebimento e a despesa usam `sheet-inventory`. O catálogo de armaduras, armas e materiais é evidência mecânica independente em `gear-source`. |
| Mesa | `GmWorkspace` mantém estado, histórico, armazenamento e contexto de campanha. `GmMap` mantém geometria, sobreposições e entrada por mouse e toque. A API, o trabalhador de prévia e a apresentação possuem entradas distintas. Conferi importações dinâmicas e `new Worker`, além dos caminhos de leitura legados. |
| Persistência | Rascunhos de campanha, retratos e imagens da Mesa têm bancos e chaves distintos. Os três repetiam abertura e fechamento de IndexedDB. A API e o PostgreSQL mantêm autorizações e revisões. Os codecs de versões anteriores continuam consumidos pela exportação, importação e restauração de campanhas. |
| Infraestrutura | `api/index.ts`, o bundle do servidor, a configuração de Vercel, as migrações SQL e os comandos de gestão de conta têm consumidores operacionais. As licenças de fonte/PDF, ícones do manifesto e diagramas de entrega têm consumidores diretos. Capturas ignoradas pelo Git não entram nos totais. |
| Dados e regras | Os maiores arquivos de `rulebook` concentram equipamento, pessoas, magia e dados bilíngues. JSON de fonte independente, catálogos e resultados mecânicos têm papéis diferentes nos testes. |

## Lotes

1. Retirei Neutral Owl e candidatos de Odyssey da interface desta branch após conferir as referências no código, nos testes e na configuração. Mantive as paletas claro/escuro do produto e da apresentação e reaproveitei a inicialização do tema. A previsão de fabricação passou a consultar o limite de Ofício já derivado, incluindo o tratamento anterior de dificuldade fora das faixas. Verificação inicial com 81 testes Vitest e quatro testes funcionais Playwright. As duas capturas opcionais ficaram reservadas para a rodada visual.
2. Comparei os exports por símbolo no compilador TypeScript em 396 arquivos e rastreei os casos de importação dinâmica. Removi código de posicionamento da Mesa sem chamada, um limite de fera obsoleto e declarações de contrato internas sem consumidor. Fechei 70 exports usados apenas localmente. Mantive a importação dinâmica do PDF e a configuração de ambiente acessada pelo middleware de Vite. Rascunhos de campanha, retratos e mapas passaram a compartilhar o ciclo da transação do IndexedDB com seus nomes de bancos, chaves e transações preservados.

3. Consolidei a referência de desenvolvimento no catálogo usado em produção. Saíram seletores antigos de identidade, feitiços, habilidades e pacotes, resumos paralelos, flags da URL e estilos associados. A verificação atual abre as regras completas no catálogo, escolhe e troca entradas por identificação pública e verifica o mesmo estado serializado. A origem Homebrew continua indicada nas regras da escolha, na Referência e na ficha de jogo.
4. Arquivei 121 relatórios, capturas e arquivos de apoio de etapas anteriores em um índice próprio. A documentação primária liga a arquitetura, as regras de implantação, os comandos de verificação e as decisões de mesa. Duas capturas de migração tinham conteúdo idêntico já preservado no comparativo. Atualizei os links para a cópia única.
5. A biblioteca autenticada passou a carregar as telas de campanhas e retratos quando abertas. Uma única definição do IndexedDB de imagens de campanha preserva o banco, a loja e as chaves de sessão compartilhadas pela limpeza no logout e pela Mesa.

6. A regressão em ambiente equivalente à produção mostrou duas diferenças que a apresentação anterior ocultava. O botão de pacote passou a consultar a tabela do d66 com o mesmo rolador da aplicação. Limpar o pacote passa a reconciliar o equipamento pela rotina que já atende trocas de inventário. O cabeçalho de Equipamento permite quebrar a linha do saldo e da Loja em 320 px. Desloquei levemente dois tons da paleta clara para manter a legibilidade exigida em botões, filtros e controles de PV. [Cenários da ficha](../tests/e2e/sheet.spec.ts) · [Revisão de contraste](../tests/e2e/theme-review.spec.ts)

### Remoções de código e arquivos

- **Pré-visualizações.** Saíram NeutralOwlShowcase.tsx, NeutralOwlSurfacesPreview.tsx, neutral-owl-surfaces.css, neutral-owl-preview.ts, OdysseyPreview.tsx, odyssey-preview.css, odyssey-preview.ts e night-rpg-preview.ts. As rotas e parâmetros locais usados exclusivamente para alternar essas variantes saíram junto.
- **Apresentações duplicadas.** Saíram PackDetails, PerkSelectOptions, o componente ClassIndicators e a tabela paralela de resumos de povos. Continuam os marcadores de classe usados pela ficha, o catálogo modal e o texto canônico bilíngue.
- **Símbolos sem consumidor.** Saíram firstOpenSquare, highestBeastLevel, damageKindNames, damageKinds, DamageKind, isDamageKind, CampaignEdit, HeroInput, HeroUpdate, HeroLevelUp e RuleSummary. As declarações ainda chamadas dentro do próprio módulo passaram a ser internas.
- **Documentos duplicados.** Duas capturas da migração, player-guide.png e reference-mobile.png, tinham a mesma sequência de bytes na série atual e no baseline. Os links agora apontam para as cópias preservadas.

## Sobreposições de teste

| Família | Evidência independente a preservar |
|---|---|
| Derivação e progressão | Valores impressos de atributo, Ofício, classe e catálogo. Patamares, fonte do feitiço, escolhas obrigatórias, efeitos e importação de ficha. Não substituir dados impressos por expectativas obtidas do próprio catálogo testado. |
| Equipamento e catálogos | Tabelas impressas de preço, requisitos, ocupação e efeitos. Casos de aquisição, estado por exemplar e cenários de uso/conjuração permanecem nas camadas que exercitam essa transação. |
| Magia | Cobertura por modo, entrega, descontos, limite de Mana, preparo, concentração e resolução. O navegador tem valor adicional nas etapas da interface, no custo confirmado e nas escolhas em dispositivos distintos. |
| Conta, nuvem e Mesa | Contratos e banco isolado cobrem acesso, escrita concorrente e migração. O navegador cobre gestos, seleção, rascunhos offline, restauração, navegação e compartilhamento. |
| Temas e idioma | Contraste, navegação, foco e catálogos em português/inglês. Conservar as capturas associadas a decisões que não podem ser verificadas por testes mecânicos. |

A matriz classe × feitiço repetia o contrato de exportação para todo feitiço em sete classes. A seleção de classe usa o mesmo catálogo e a mesma resolução; as diferenças são perícia, quantidade, concessão fixa e exigência de base de dano. A verificação mantém a lista impressa completa em uma classe e casos representativos de cada classe, além dos testes de concessões e sobreposição. A matriz de metais já contém todas as versões da adaga, incluindo preço, equipamento e orçamento. Cada linha independente de alquimia continua cobrindo o preço impresso, a apresentação bilíngue e a compra, com uma única verificação do custo por linha.

As matrizes de cabeçalho, alvos e Rolador repetiam a mesma sequência para todas as combinações de largura e cor. Mantive os layouts desktop e de toque curto, teclado, mudança de modo, retrato com nome longo, os três grupos de ícones e os dois temas. Os testes de contraste existentes continuam nas duas cores. A verificação de identidade em Playwright exercita nomes, texto e pontuações representativas. A tabela completa das dificuldades e as descrições bilíngues continuam em [people-help.test.ts](../tests/people-help.test.ts).

O caso das formas de druida levou 2,7 minutos na linha de base. A lista do seletor ainda é comparada integralmente nos níveis 1 e 10. Sete perfis representativos, incluindo as duas variantes de cão, exercitam seleção, marcador, Tático, apresentação e restauração no navegador. [gm-druid.test.ts](../tests/gm-druid.test.ts) mantém as 76 combinações com marcador, ações, movimento, estado, apresentação, gravação em nuvem e restauração.

## Cobertura por camada

| Fluxo | Camada que protege o contrato e evidência que depende do navegador |
|---|---|
| Ficha, progresso e exportação | Build Matrix, People, Class Choices, Play Progress, Creation Regressions, Manual Sheet, Backup, Play Draft e Markdown Export cobrem pré-requisitos, validação, autoria de escolhas, versões e resultados. Os percursos da ficha, revisão de decisões, avanço, backup e layout de edição verificam preenchimento, revisão ao editar, importação, foco e arquivos efetivamente baixados. |
| Magia e criaturas na ficha | As suítes do cálculo e da ficha de magia, Casting Equipment e Magic Source protegem moeda de Mana/PV, custo incremental, confirmação, condições, preparo, descontos, formatos e regras. Spell Calculator, Session Play, Play Creatures e Play Mechanical Implementation exercitam seleção e consequências após sucesso, falha ou cancelamento. |
| Equipamento, itens e fabricação | Gear Source, Gear Acquisition, Distance e Equipment Integration mantêm tabelas independentes, unidades, carga e transações. Equipment Integration, Sheet e Session Play passam pelo inventário, alvo e confirmação, incluindo cópias distintas, materiais carregados e alternativas de perícia. |
| Catálogos e Guia | People Help, Reference Coverage, Player Guide Raw e as suítes de fonte mantêm dados em ambos os idiomas e relações impressas. Catalog Chooser, Selection Review, Rules Reference, Class Beast Reference, Compendium, Player Reference e Site Navigation mantêm filtros combinados, leitura de regras, teclado, toque, tamanho e navegação offline. |
| Dados locais, nuvem e acesso | As oito suítes de integração exercitam banco relacional, Better Auth, sessões, transferência, autorização, revisões concorrentes e retenção. Cloud Library, Backup, GM Assets, GM Workspace, Site Navigation e Campaign Rehearsal verificam rascunhos, rede, imagens, contas, importações legadas e compartilhamento na interface. |
| Mesa e apresentação | As suítes da Mesa no domínio cobrem distâncias, geometria, caminho, formato dos arquivos, ocupação, formas, táticas, biblioteca e projeção pública. As suítes da Mesa no navegador exercitam mapa e ferramentas reais, turnos, consultas táticas, relógios, imagens, importação e a janela de jogadores. |
| Rolagem, cartas, temas e responsividade | Quick Roll e Card Draw conferem resultados isolados, modos e esgotamento. Quick Dice e Card Drawer verificam transições, resultado, preferências e acesso às rolagens. Theme, Theme Review, Character Header, Mobile Refinement e Site Navigation protegem alternância, foco, layout e estado na navegação. |

## Medições

As duas árvores usam Node.js 24 e o mesmo lockfile. A contagem de produção considera TS, TSX, JS, MJS e CSS em web e pacotes. A contagem de testes inclui auxiliares e fixtures. Catálogos JSON, fontes, imagens e saídas geradas aparecem no inventário e no build, fora das contagens de código. As linhas de documentação excluem as capturas ignoradas pelo Git.

| Medida | Linha de base | Depois |
|---|---:|---:|
| Arquivos de produção | 320 | 314 |
| Linhas de produção | 53.432 | 52.595 |
| Arquivos de teste e apoio | 89 | 89 |
| Linhas de teste e apoio | 26.436 | 26.312 |
| Suítes Vitest / Playwright | 40 / 37 | 40 / 37 |
| Casos Vitest | 3.716 | 3.293 |
| Casos Playwright incluindo capturas opcionais | 386 | 376 |
| Playwright, três workers, rodada de diagnóstico | 28,7 min | 19,5 min |
| Playwright, quatro workers com casos do mesmo arquivo em paralelo | — | 14,1 min |
| Dependências declaradas | 41 | 41 |
| Entradas instaláveis únicas no lockfile, excluindo links internos | 367 | 367 |
| Markdown em docs fora do arquivo histórico | 54 | 11 |
| Documentação total, incluindo os arquivos históricos | 13,27 MB | 13,13 MB |
| Verificação de tipos | 21,82 s | 21,62 s |
| Build incluindo TypeScript, servidor e web | 33,76 s | 33,39 s |
| Vitest, um worker | 77,70 s | 84,87–85,92 s |
| Saída web total | 5.282.170 B | 5.258.947 B |
| Ficha, bytes solicitados na primeira visita | 2.994.805 B | 2.942.390 B |
| Ficha, corpo transferido com gzip | 1.166.245 B | 1.150.321 B |
| Guia ou Referência, bytes solicitados na primeira visita | 2.979.137 B | 2.926.722 B |
| Guia ou Referência, corpo transferido com gzip | 1.150.577 B | 1.134.653 B |

A suíte serial de Vitest levou entre 7,17 s e 8,22 s a mais nas duas execuções. O custo de transformação e importação, a integração Better Auth e os componentes de magia baseados no catálogo de produção continuam relevantes. Better Auth levou cerca de 14,1 s ante 12,2 s. A matriz de construção ficou em 10,8 s ante 10,0 s, apesar de repetir menos combinações. As reduções de casos refletem menos verificações duplicadas. O tempo de unidade e integração ainda cresceu. A redução de 423 casos Vitest inclui 328 cruzamentos na matriz de construção, nove verificações duplicadas de metais e 86 casos de alquimia reunidos numa única tabela independente de compras. Cada asserção de metal e de alquimia tem cobertura nas tabelas completas. A linha de base do navegador mediu 382 aprovados, duas capturas opcionais e dois estouros de tempo em 28,7 min com três workers. Esse tempo sofreu interferência da investigação paralela. A comparação funcional usa a regressão bem-sucedida anterior e os testes do ajuste de Fabricar. Os tempos por arquivo indicaram principalmente Sheet, Session Play, Player Reference, Decision Revisions e GM Workspace em duração acumulada. A matriz de sete perfis de Druida passou em 29,2 s na rodada dirigida, ante 162,4 s para todos os perfis no navegador.

O bundle gerado da API passou de 14.946.003 B para 14.937.974 B. A saída web tem 4.771.418 B de JavaScript, 301.013 B de CSS, 141.576 B de fontes web, 24.155 B de PNG/SVG e 20.785 B de HTML, manifesto e licenças. Os nove diagramas WebP somam 321.642 B antes de embutir no JavaScript. O PDF ocupa 1.720.750 B em um chunk carregado na exportação, principalmente o PDFMake e suas fontes. A prévia de mapa, as telas da Mesa e a biblioteca carregam seus módulos por rota ou ação. O módulo inicial de conta caiu de 46.749 B para 29.765 B. Campanhas e retratos têm entrada própria por ação autenticada.

Os avisos de tamanho restantes referem-se ao PDF, a App e ao chunk compartilhado com ThemeToggle. O mapa de módulos do Rollup mostra que App inclui o código da interface, os diagramas e componentes do MUI. O chunk de ThemeToggle concentra catálogos, parte da mecânica de domínio e dependências da interface. A etiqueta do chunk não representa seu conteúdo principal. React tem chunk compartilhado de 222.532 B. MUI, Emotion, Lucide e as fontes declaradas têm consumidores de produção. As demais dependências têm consumidores em execução do servidor, testes, geração do bundle ou resolução do workspace.

Cada rota foi aberta em contexto novo no Chromium, com cache desativado pelo servidor estático, janela de 1440 × 900 e coleta dos assets até a inatividade da rede e o carregamento de fontes. O servidor de medição usa gzip nível 6 para texto e transfere fontes e imagens comprimidas de origem. Bytes transferidos excluem cabeçalhos. O acesso às regras e aos diagramas offline justifica manter os dados necessários à primeira navegação no carregamento inicial.

### Regressão final

- **Node.js 24.24.0.** TypeScript, servidor e build web passaram. As 40 suítes Vitest passaram com 3.293 testes.
- **Chromium.** Os 376 cenários Playwright passaram em 14,1 min, incluindo as duas capturas opcionais. A configuração final usou quatro workers e permitiu paralelismo dentro de cada arquivo. A primeira rodada com três workers foi diagnóstica e apontou expectativas antigas, contraste e casos de troca de pacote. O tempo da rodada final usa um agendamento diferente e deve ser lido à parte da comparação com três workers.
- **Cobertura final.** Português e inglês, claro e escuro, criação e jogo em desktop e celular, primeira navegação offline, sessão e permissões, biblioteca e sincronização, backup legado com imagens privadas, importação e exportação JSON, Markdown e PDF, compartilhamento, Mesa, Tático e apresentação.

### Testes contra cálculos incorretos

Em uma cópia isolada, removi o multiplicador de metal do preço da compra e a tabela de preços rejeitou uma adaga de adamante a 1.000 c, esperando 50.000 c. Em outra execução, removi a dedução de Mana por desconto da fórmula e o exemplo composto de conjuração élfica e Aura de Paladino falhou. Restaurei a cópia depois de cada execução. [Tabela de metais](../tests/gear-source.test.ts) · [Custo e descontos](../tests/spell-calculator.test.ts)

### Ajuste solicitado na ficha de Jogar

Mira Letal usa a cor de Percepção. O contador e os controles de − e + ficam agrupados no centro. Zerar fica à direita. Os três controles usam borda quadrada e a escala dos dados de dano. O cursor permanece normal quando um controle está indisponível. O aviso e a ação de Ataque Furtivo usam o tom de Reflexo. O teste de Mira Letal verifica dimensões e alinhamento a 320 px, reaplicação após recarregar e a variação do crítico. O teste de Ataque Furtivo verifica a cor no modo escuro e o preparo das rolagens de Arma Letal. [Cenários da ficha](../tests/e2e/play-mechanical-implementation.spec.ts)

## Complexidade que permanece

| Arquivo | Linhas atuais | Por que permanece nessa fronteira |
|---|---:|---|
| Catálogos de equipamento, povos e magia | 2.566 / 2.045 / 1.714 | Dados editoriais independentes, consultas e perfis mecânicos consumidos pelo domínio e pela Referência. |
| App, GmMap e GmWorkspace | 1.341 / 1.288 / 1.193 | Coordenação de rotas e estados, interação espacial e orquestração do fluxo de Mestre. |
| SpellDeliveryCalculator e GearSheet | 735 / 676 | Controles de configuração e inspeção na Calculadora, equipamento e ataques derivados na ficha, com decisões delegadas ao domínio. |
| Gear, Sheet Tracking e GM Table | 642 / 618 / 583 | Derivação do equipamento, recursos e efeitos persistidos e codecs da Mesa. |

- **Catálogos.** Equipamento, pessoas e magia concentram a maior parte do código de regras. Os perfis, textos, traduções, chaves e cláusulas impressas servem busca, derivação e exportação. As suítes de fonte usam evidência independente do código que a consome.
- **Ficha.** App concentra navegação e coordenação de estado entre edição, Jogar, conta, arquivos e instâncias em nuvem. Gear Sheet, Gear e Sheet Tracking mantêm fronteiras entre apresentação, derivação e atualização persistida. Confirmar combinações de efeitos, compra, armadura, armas na mão, cópia, turno e persistência continua valioso.
- **Magia.** A Calculadora e a revisão agem sobre a mesma configuração em momentos distintos. O cálculo no domínio já serve visualização e resolução. Preparar e acionar têm custos, registros e momentos diferentes. Isso mantém as formas de resolução manual e os efeitos de concentração.
- **Mesa.** GmWorkspace e GmMap concentram seleção, posição, relógio, comandos, histórico e projeção. Os consumidores da malha são o Mestre, a janela dos jogadores e o trabalhador da prévia. Cada um usa o mesmo perfil de criatura com permissões e ciclos de vida distintos.
- **Compatibilidade.** Codecs históricos, preferências antigas de idioma e tema e migrações do PostgreSQL possuem leitores ativos. Os bancos do IndexedDB mantêm identidade e versões para conservar dados locais. O servidor compilado, as migrações, os contratos REST e os scripts de auditoria e ensaio são usados na operação de conta ou revisão da implantação.

## Decisões reservadas ao responsável pelo produto

- O Herbarium continua vinculado à sua branch, conforme a decisão anterior.
- As paletas da apresentação continuam separadas das da ficha até haver uma decisão de produto sobre a aparência da janela de jogadores.
- A primeira consulta a catálogos, Guia e diagramas precisa continuar disponível offline depois de carregar a ficha. Qualquer estratégia futura de pré-carregamento ou cache deve cumprir esse requisito. Separar grandes módulos de conteúdo apenas para reduzir o tamanho de um chunk movimentaria bytes necessários àquela leitura.
- O suporte a formatos de dados anteriores, migrações SQL e referências de edição fica em vigor. Uma futura retirada exige saber quais formatos ainda são usados e definir uma estratégia de migração.
- Efeitos que ainda dependem da mesa e interpretações de regras abertas seguem a tabela de escopo. [Escopo atual](stabilization/README.md)
