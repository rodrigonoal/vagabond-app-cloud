# Consolidação técnica do Vagabond Codex

Referência de código e dados em `1a1597ba`, na árvore `full-stack`. O ponto de recuperação local anterior à limpeza é `recovery/full-stack-before-consolidation-1a1597ba`. A versão de distribuição em `master` partiu de `24b68f19`. Os dois pontos tinham os mesmos arquivos de execução e catálogos, com diferenças nos estudos, ferramentas de arte e testes. As estatísticas de repositório referem-se à árvore de desenvolvimento.

## Caminhos de execução

| Área | Onde acompanhar | Resultado da revisão |
|---|---|---|
| Entrada | `apps/web/src/main.tsx`, `navigation.ts`, `App.tsx`, `vercel.json` | `/` e `/ficha` abrem a ficha. `/gm` mantém o controle de acesso. Links internos preservam histórico e consultas. Favoritos antigos são traduzidos no navegador. A apresentação usa uma entrada pública separada. |
| Criação e jogo | `packages/domain/src`, `packages/rulebook/src`, `apps/web/src/sheet` | O redutor mantém decisões. Ficha, inventário, perícias, magia e exportação derivam delas. Mantivemos o catálogo mecânico compartilhado e o mesmo formato de salvamento. |
| Renderização da ficha | `startup-portrait.ts`, `art/SheetSprite.tsx`, `art/miniature.ts` | O build executa o compositor na ficha inicial e empacota apenas essa imagem indexada no caminho inicial. A primeira alteração carrega o compositor real. As demais combinações, máscaras, dimensões e dados das miniaturas continuam disponíveis. Guia do jogador, gaveta e calculadora continuam disponíveis quando a conexão cai após abrir a ficha. Os nove diagramas ficam incorporados para que a consulta offline preserve as imagens. Sem instalação e sem rede, uma primeira alteração de aparência aguarda a reconexão para buscar o compositor. |
| Mesa e linha de visão | `gm-movement-judge.ts`, `gm-movement.ts`, `gm-path.ts` | A preparação dos níveis e do custo das arestas se repetia na busca. O reaproveitamento dura uma única busca e mantém o tabuleiro como fonte de verdade. A geração continua determinística no servidor e no navegador. |
| Apresentação | `gm-presentation.ts`, `GmPresentation.tsx` | O mestre projeta campos públicos antes de calcular diferenças. O canal local usa BroadcastChannel. Uma mudança em PV preserva as referências gráficas. Câmera e fichas públicas usam atualizações relativas à revisão recebida. Mudanças na lista de marcadores e no cenário utilizam uma cena completa. A perda de uma revisão pede nova cena. O sinal de presença e o salvamento em nuvem ficam fora do caminho de publicação. |
| Relevo | `gm-relief.ts`, `GmRelief.tsx`, `gm-relief.css`, `GmSceneArt.tsx` | Cada nível equivale a 2 m. Na projeção ortográfica, 1, 2 e 3 níveis deslocam 0,36, 0,72 e 0,96 linha. O limite mantém a fileira de trás selecionável. Topos, faces conectadas, bordas internas, apoios e acessos compartilham a transformação inversa. O modo plano preserva a grade. |
| Iluminação | `gm-lights.ts`, `gm-light-film.ts`, `gm-surface-light.ts`, `GmLighting.tsx` | A grade calcula alcance e oclusão. As três contribuições mais fortes por superfície produzem gradientes direcionais recortados pelo alfa. A altura do objeto, a diferença de nível, a lateral, o tampo e os painéis de paredes modulam a resposta. Emissão, contato e sombra projetada são independentes. O piso guarda os dois resultados mais recentes por mapa, com chaves que distinguem mudanças nas fontes, materiais, relevo e bloqueadores. O efeito aproxima a orientação de uma ilustração plana. |
| Persistência | `sheet/draft.ts`, `storage/local-record.ts`, `storage/gm-map-library.ts`, `cloud/hero-draft.ts` | Compara o registro lido antes de escrever e evita gravações idênticas. Uma divergência exige intervenção e mantém o registro novo. Imagens seguem no IndexedDB. A saída da página preserva o rascunho associado à conta. Comparar e escrever em localStorage ainda permite uma corrida se duas janelas gravarem exatamente ao mesmo tempo. |
| Jogo instalado | `mesa-local/index.html`, `table-offline.ts`, `map-offline.ts`, `table-worker.js` | A partir de Sobre, instale e guarde `/mesa-local/gm`. `/mesa-local/ficha` abre o mesmo aplicativo. O gerador usa o domínio local. Os dois escopos instalados têm caches versionados e uma implementação de worker. O build acompanha os módulos dinâmicos, CSS, imagens e worker de mapas. A lista exclui a API. Os caches podem duplicar recursos entre os escopos. |
| Liga Ruinosa | `apps/web/src/ruinous-league` | Entrada e salvamento independentes. Reutiliza regras, cenário e sprites. A volta para a ficha permanece no escopo instalado quando a partida começa ali. |
| Nuvem | `api/index.ts`, `packages/server/src/router.ts`, `packages/contracts/src`, `supabase/migrations` | O mesmo handler atende desenvolvimento e Vercel. Better Auth identifica o usuário. As consultas usam seu principal, papéis e políticas SQL. Leitura de campanhas, revisões, recibos e transferência em blocos continuam no servidor. Nenhuma alteração de esquema ou permissão foi necessária. |

## Integridade, limites e privacidade

- Reproduzimos a entrada antiga da apresentação instalada mostrando a mesa privada. A janela identificada para os jogadores agora permanece pública inclusive após recarregar ou alterar um favorito. O identificador do canal fica na janela. A projeção exclui oponentes ocultos, descobertas secretas, anotações e PV numérico inimigo. A validação de câmeras, revisões e marcadores vale para cenas e atualizações. O uso local pressupõe controle do dispositivo e do perfil do navegador.
- Verificamos origem nas mutações autenticadas, sessões, limites do Better Auth em banco, separação entre proprietário, mestre e jogador, diretório administrativo, perda de sessão, isolamento entre contas, conflitos de revisão, transferência interrompida e recuperação de mapas. Os testes usam identidades isoladas e PostgreSQL em PGlite. O papel de mestre local não autoriza operações da API.
- `http.ts` limita o corpo também durante a leitura, restringe profundidade a 32 e rejeita propriedades perigosas. Os contratos limitam os campos, os arquivos de jogo passam pelos leitores de backup e a API de imagens verifica formato, dimensões, tamanho e digest antes de concluir o envio. As migrações limitam acesso às tabelas e aos arquivos privados. Erros inesperados retornam mensagem genérica. O lint verifica importações entre camadas, avaliação dinâmica e escrita de HTML no código de UI e regras.
- O levantamento inicial encontrou 4.330 arquivos rastreados. Incluiu 402 de interface, 83 de domínio, 61 de regras, 7 de contratos, 15 de servidor, 17 em Supabase, 140 de teste e 74 em scripts. A análise estática de caminhos, hashes e imports foi complementada por leitura dos fluxos críticos e por execução. Uma inspeção por padrões de credenciais em 1.076 arquivos de texto da árvore inicial ainda presentes e em 43 módulos emitidos encontrou zero correspondências de chaves privadas, formatos de provedor verificados e tokens JWT longos. Apenas o modelo de ambiente era rastreado. Essa verificação não cobre segredos remotos nem o histórico Git.
- O relatório de `npm audit` registrou zero alertas no lockfile consultado. React, MUI, Emotion, fontes, ícones e pdfmake atendem a interface e exportação. Supabase, Better Auth, Kysely, pg e image-size atendem banco, identidade e arquivos. PGlite, Playwright, Vitest e esbuild continuam em uso. Não adicionamos biblioteca de renderização nem alteramos versões de dependências.
- O ensaio de nuvem mediu 38 pedidos instrumentados no ambiente isolado. O processamento mediano foi 12,64 ms e o p95 foi 35,44 ms. O percurso com a interceptação do navegador teve mediana de 21,36 ms e p95 de 40,10 ms. Esse percurso inclui espera e transporte interno. Latência de internet, instâncias frias da Vercel, políticas aplicadas em banco hospedado e dados reais de contas ficam fora desse ensaio. A apresentação entre janelas neste ramo é local.

## Inventário gráfico e remoções

No início havia 3.005 arquivos gráficos, 2.957 conteúdos distintos. O diretório público tinha 540 arquivos, incluindo 293 miniaturas e 238 recursos de ambiente. Não havia cópias binárias idênticas dentro do conteúdo público. Foram considerados imports estáticos, caminhos formados por direção, catálogo e material, IDs de salvamento, revisão de atlas, imagens de teste e os manifests instalados. Não removemos uma opção de personagem para diminuir o build.

- O lote inicial eliminou 184 arquivos de auditorias e protótipos superados e capturas redundantes. O segundo substituiu 27 cópias exatas por referências relativas, economizando 3.072.841 bytes. As galerias foram abertas no navegador. Referências independentes de comparação e arquivos usados pelo empacotador foram conservados.
- A entrada privada antiga e o segundo plugin e worker offline foram substituídos pelo fluxo compartilhado. O build de produção usa `apps/web/dist`. Ilustrações mestre, provas, scripts, catálogos de revisão e comparações ficam fora dele.
- O conjunto de arte distribuído já coincidia com o da revisão `44dc87d3`. Preservamos os 21 arquivos comprimidos de entrada e verificamos os 34.088 casos ao migrar os resultados esperados. A revisão anterior tinha 32.014 digests divergentes. A árvore de desenvolvimento passou a incluir os mestres e receitas correspondentes para reproduzir o atlas. O verificador cobre 767 posições do atlas textual. As expansões JSON têm cobertura de renderização. A recuperação dessas fontes custa espaço na árvore de trabalho.
- A verificação visual usa [cenas de referência](sprite-studies/production/environment/surfaces/README.md). O roteiro `npm run review:surfaces` captura mestre e jogadores em cada cena, inclusive o ator com tocha ao lado de uma árvore, a taverna com lareira, a caverna, o fosso com criaturas em níveis diferentes e o castelo com três acessos.

## Estratégia de validação

| Nível | Comando e uso |
|---|---|
| Alteração específica | `npm test -- tests/gm-path.test.ts` ou o arquivo afetado. Para interface, `npm run test:e2e -- site-navigation.spec.ts` ou o fluxo e viewport alterados. |
| Rápido | `npm run test:quick` para rascunho, apresentação e superfícies. |
| Integração | `npm run test:integration` e as regressões da alteração. Inclui lint de fronteiras, TypeScript, persistência, contratos e API. |
| Publicação | `npm run test:release` para build, suíte de regras, integração, Playwright, instalação local e Liga. Na árvore de desenvolvimento execute também a verificação de produção da arte e o percurso de geração desconectada. |
| Arte e cenário | `node --test scripts/player-art/verify.mjs`, `node --import tsx scripts/player-art/environment-offline.mjs` e a variante `--discoveries`. Use o build atual. Inspecione as cenas antes de aprovar. |

O [inventário de testes](test-inventory.md) identifica arquivos, categorias e tempos. Mantivemos regras, regressões, permissões e interações. O estudo de composição captura as plantas vazias e povoadas. O de expedição captura o cenário de referência povoado e executa as interações. A preparação comum elimina pelo menos 245 recargas equivalentes. A Liga compartilha a mesma preparação offline em 93 casos, mantendo as asserções específicas de cada recarga. As capturas da miniatura verificam o canvas real e as combinações do catálogo. Os testes da galeria usam coordenadas sem sobreposição. A inspeção de paredes usa o ponto real do mapa, onde ocorre a delegação do clique.

Duas tarefas simultâneas são o padrão do Vitest. Para comparar duração sem concorrência utilize `npm test -- --maxWorkers=1`. Não execute cronometragem junto com outras suítes. As sessões do Playwright usam perfis novos. Reutilizar o armazenamento do navegador entre testes invalidaria as provas de instalação e isolamento.

## Como repetir as medições

Use Node 24, `npm ci`, `npx playwright install chromium` e `npm run build`. Grave resultados em diretórios separados.

```sh
npm run measure -- test-results/base
npm run measure -- test-results/lit lit
npm run measure:generation
npm run measure:sheet -- 100
npm run measure:soak -- 120 test-results/session.jsonl
npm run measure:soak -- 90 test-results/lighting.jsonl lit
npm run review:surfaces -- test-results/surfaces 32
```

Aplique o mesmo roteiro às duas distribuições. O caminho inicial mede cinco contextos frios, até o primeiro quadro com o cabeçalho, e soma bytes JavaScript decodificados. A taverna de 14 × 11 usa duas janelas a 1490 × 1090. São quatro aquecimentos e vinte observações por ação comum. A contagem começa no evento confirmado no mestre e termina após a mutação correspondente e uma oportunidade de pintura na janela pública. O p95 usa o posto superior. O ensaio iluminado mede também vinte trocas alternadas com um acampamento de 19 × 15 contendo doze inimigos e noventa marcadores. O teste de câmera usa rolagem e cliques de zoom acionados por quadro no Chromium sem janela. O resultado depende da rasterização disponível.

O ensaio longo mede ações e reabertura da janela com a rede desligada. As latências desse roteiro incluem o controlador Playwright. A memória é amostrada após coleta forçada, com documentos, nós e listeners. Quando as duas janelas compartilham o processo, não se somam as duas leituras.

## Combate e permanência

A projeção mantém o mesmo encontro. Quando um inimigo chega a zero PV, a mesa mostra os restos automaticamente. O último tipo de dano efetivo determina a aparência. Fogo deixa cinzas, frio deixa gelo e ácido deixa gosma. Os demais tipos usam os restos naturais da criatura. O mestre pode mudar a aparência em **Restos**. O único campo de salvamento novo é `GmEnemy.remains`, opcional. **Restaurar miniatura** corrige a decisão sem alterar a vida. Recuperar PV limpa o campo. O perfil e o histórico continuam acessíveis. Pelas regras de movimento existentes, uma criatura com zero PV não ocupa uma casa para deslocamento. Marque um obstáculo no terreno se o encontro exigir bloqueio.

O catálogo de 325 perfis usa 283 ilustrações distintas para os restos naturais. Uma criatura personalizada sem perfil usa o humanoide genérico. A [revisão de combate](sprite-studies/production/combat/catalog/README.md) registra as pranchas, capturas e ajustes de escala e duração. No build entram só as duas tiras compactadas.

A resolução de criatura contra herói publica o impacto após a confirmação. Para decisões livres, inclusive ações de heróis, múltiplos alvos e absorção, o mestre pode informar o resultado em **Visibilidade da apresentação → Mostrar ataque manual**. Nenhum botão de efeito calcula ou modifica PV. Um valor zero sem causa confirmada permanece neutro. Os nove tipos gráficos usam pulsos de 220 a 365 ms, com sinal de dano de 190 ms. Os controles da mesa e a preferência de movimento reduzido do navegador permitem desligá-los.

O canal envia só os identificadores públicos do atacante e dos alvos visíveis, tipo, resultado, sequência e revisão da cena. Um atacante oculto cancela o envio. O receptor ignora revisões antigas e duplicatas. Impactos não entram no histórico, no backup ou na sincronização de campanha. A recarga da janela recompõe os restos sem repetir o ataque. A integração de banco salva e recupera o campo em campanha, e a projeção continua entre janelas do mesmo navegador.

## Resultados de 16 de dezembro de 2026

Mesma máquina Windows com Core i7-11800H e 16 GB de RAM, Node 24, Chromium local, produção de referência e distribuição de `full-stack` em `665e83a6`. A rodada final já inclui a navegação integrada em `4711449b`. MB usa base decimal. Os dados da ficha incluem o JavaScript solicitado até o primeiro quadro, sem compressão de transporte. O tempo de cabeçalho não mede a primeira edição de uma miniatura personalizada.

| Medida | Base | Entrega |
|---|---:|---:|
| Ficha, mediana | 699,3 ms | 295,4 ms |
| Ficha, p95 de cinco aberturas | 1.328,6 ms | 749,5 ms |
| JS inicial | 6.430.163 B | 2.792.893 B |
| Heap JS inicial mediano | 37,68 MB | 17,50 MB |
| Distribuição web | 44.085.858 B | 44.346.074 B |
| Arquivos publicados | 605 | 604 |
| JS total | 10.792.692 B | 10.828.328 B |
| CSS total | 379.491 B | 396.939 B |
| Imagens | 32.701.517 B | 32.911.073 B |

A ficha pede 56,6% menos JS. O pacote completo cresceu 0,59% com as mudanças de aplicação e arte. O Vite ainda avisa sobre módulos grandes, incluindo composição de sprites e PDF carregados sob demanda. Há variação de cache e disco. Em outra rodada, a primeira abertura chegou a 1.385 ms. O p95 de cinco amostras é o maior valor. A instalação de produção funcionou nas duas árvores. As diferenças de fim de linha dos atlas nas cópias Windows mudam a minificação e os hashes. Os arquivos de execução versionados são iguais.

| Janela pública, p95 em ms | Base | Entrega |
|---|---:|---:|
| PV | 49,2 | 24,9 |
| Rotação | 59,4 | 46,0 |
| Movimento | 62,7 | 49,0 |
| PV com luz | 73,8 | 26,0 |
| Rotação com luz | 94,9 | 52,4 |
| Movimento com luz | 91,3 | 56,1 |
| Revelar descoberta | 81,3 | 45,9 |
| Alternar fonte | 94,3 | 56,5 |
| Trocar de encontro | 232,3 | 269,9 |

A meta de 100 ms foi atendida nas ações comuns. Com iluminação, o p95 até publicar o movimento caiu de 28,5 para 14,3 ms. Até receber, caiu de 56,1 para 39,4 ms. A mediana de escritas de imagem no canvas monitorado durante as três ações passou de uma a zero. Na primeira correção de luz o p95 da alternância subiu para 113,7 ms. Reutilizar os dois últimos pisos reduziu esse custo. A cena de combate com 96 restos, três luzes e oito alvos simultâneos em três escalas teve mediana de 19,0 ms e p95 de 53,9 ms em 24 disparos, com máximo de 55,0 ms.

A troca de encontro segue como ponto de atenção. A mediana pelo posto inferior caiu de 190,5 para 183,8 ms e o p95 piorou. No mapa grande, a rolagem passou de 52,9 para 47,0 quadros/s e o zoom de 29,4 para 28,8. A meta de 60 não foi atingida neste equipamento. A nova geometria e luz foram mantidas, com o custo registrado. A troca completa não ocorre a cada operação local.

## Estabilidade, testes e espaço

- Em 100 ciclos de edição móvel, equipamento e aparência, o heap passou de 32,09 MB no ciclo 10 para 33,94 MB no 100. Foram mantidos 1.418 nós, 596 listeners e nenhum erro.
- Em modo instalado desconectado durante 120 minutos, executamos 468 ciclos de PV, rotação e movimento com reaberturas da apresentação. O heap foi de 50,95 para 57,09 MB no ciclo 100 e 58,57 MB ao fim. Os nós passaram de 1.979 para 1.968. Em outros 90 minutos com iluminação, foram 347 ciclos e 51,37, 57,68 e 59,02 MB nos mesmos pontos de controle. Os dois percursos terminaram com 936 listeners e nenhum erro. As amostras mostram crescimento inicial e crescimento menor após o aquecimento. Os ensaios longos antecederam a integração de navegação e combate. A carga com restos foi verificada separadamente.
- Em 49 ambientes com cinco sementes cada, o tempo acumulado de geração passou de 75,93 para 50,30 segundos. Os 49 hashes dos grupos permaneceram idênticos. Os tempos dependem da carga da máquina.
- Vitest com um trabalhador passou de 468,31 s com 51 falhas de referências visuais antigas em 4.166 casos para 257,62 s com os 4.204 casos aprovados. A matriz de expedição passou de 341,95 para 135,83 s e ainda é o arquivo mais lento. O comando rápido aprovou 22 verificações em 5,36 s. A integração passou no lint e em tipos, seguida de 79 testes em 33,23 s. A concorrência em testes com banco e CLI causava estouro de prazo sob carga. A integração agora os serializa.
- A rodada ampla de navegador durou 111,4 minutos, com 710 aprovações, duas omissões e 26 falhas. Os estudos de mapas tiveram 146 aprovações e três falhas em 83,5 minutos. A Liga instalada teve 131 aprovações e quatro falhas em 21,4 minutos. As falhas passaram em repetições direcionadas após correções, inclusive esperas de salvamento, navegação, desconexão e espaço de mapa em telas pequenas. Essas rodadas se sobrepõem e cobrem revisões diferentes. Não houve uma nova execução integral de navegador em uma única revisão final.
- A revisão de arte passou em 52 verificações. A geração instalada percorreu os 74 modelos e variantes e o roteiro de descobertas sem rede. Os arquivos e as durações estão no inventário.
- A árvore inicial tinha 4.330 arquivos e 619.369.589 bytes. Removemos 214 arquivos antigos com 16.058.158 bytes. Antes deste relatório, em `81e2a913`, havia 4.264 arquivos e 647.024.676 bytes. O crescimento líquido de 27,66 MB vem sobretudo dos mestres recuperados, evidências de navegação e comparações de terreno e combate. Esses arquivos pertencem ao desenvolvimento. Não entram em `apps/web/dist`.
- Na revisão final, passaram os 26 casos de combate e assistência tática, os quatro casos de Liga revistos e os quatro de recuperação de campanha e sessão. O ensaio isolado de campanha registrou um aviso de conexão PostgreSQL ociosa depois de verificar a restauração. O teste terminou com sucesso. A causa do aviso não foi isolada.
