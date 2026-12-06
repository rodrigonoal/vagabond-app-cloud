# Verificação da migração

**READY WITH LIMITATIONS — pronta para validação em preview.** A interface, o banco isolado e o artefato executável da Vercel estão verificados localmente. A publicação e o teste integrado no serviço gerenciado dependem de projetos Vercel e Supabase autorizados.

## O que mudou

O checkout da migração parte de `ebb2036` e usa `rodrigonoal/vagabond-app-vercel` como `origin`. Os arquivos do React e seus assets foram movidos para `apps/web`. As regras, os cálculos e os formatos de backup foram extraídos para workspaces compartilhados. As funções Node.js 24 usam os mesmos cálculos em TypeScript. O build empacota a entrada da API em um módulo para que o runtime consiga resolver todos os imports sem depender dos links dos workspaces.

As mudanças incluem bibliotecas de heróis e campanhas, login OAuth, níveis de permissão por campanha, revisão otimista, lixeira e restauração, upload direto privado, reservas de quota e verificação de arquivos. A interface da ficha e da Mesa ainda oferece o fluxo local de criação, uso e exportação. A lista de funções existentes e seu vínculo com os testes de regressão está na [matriz de preservação](baseline.md).

As quatro migrações criam tabelas de heróis, campanhas, membros, associações, sessões, encontros, objetos, recibos e transferências temporárias da Mesa. Políticas de leitura limitam os dados ao proprietário ou membro autorizado. As RPCs de escrita exigem a credencial do servidor e também verificam o ator e o registro antes de atualizar. [Arquitetura, procedimentos e contrato REST](architecture.md)

## Resultados de validação

- O build de produção, com TypeScript, Vite e o bundle do servidor, foi executado localmente.
- `vercel build` 59.15.1 executou `npm ci` e gerou, a partir de uma cópia limpa da branch, os arquivos estáticos e a função empacotada para Node.js 24, com limite declarado de 15 segundos. A versão 68.6.0 da CLI havia falhado no Windows ao instalar o builder por falta de permissão de symlink. A verificação usou um perfil local de build, sem publicação.
- Um servidor HTTP local serviu os arquivos de `.vercel/output`, aplicou a regra de encaminhamento gerada e executou o handler empacotado. A consulta em inglês preservou seus parâmetros e retornou `304` com o ETag correto. O `POST` de derivação validou uma ficha. Conta, heróis e campanhas sem sessão retornaram `401` com `Cache-Control: private, no-store`. A descoberta de Auth recusou configuração exclusiva de produção e host repetido. Com um host de preview separado, retornou somente a chave publicável fictícia.
- No mesmo artefato, Chromium conferiu a entrada direta e a recarga da Referência e do Guia, a ficha e a Mesa sem conexão à nuvem. A apresentação recuperou o inimigo publicado após recarregar e omitiu o texto privado verificado. O Guia manteve a largura de 390 px no celular.
- Um segundo build recebeu chaves publicáveis e secretas fictícias de produção e preview. A busca pelos quatro valores em todos os 33 arquivos estáticos retornou zero ocorrências.
- A suíte unitária e de integração passou com 3.288 testes em 30 arquivos. A suíte original cobre 3.273 casos da ficha, das regras, da Mesa e dos formatos. Os testes novos exercitam o roteamento, cache, validação, fluxo de heróis, RLS de heróis e campanhas, revisões, reenvios e metadados de mapas. O handler de preview desativa o acesso à nuvem quando recebe apenas a configuração de produção. Os testes SQL usam PostgreSQL isolado via PGlite. Um teste envia à API um backup com mais de 3 MiB, interrompe e retoma a transferência, confirma duas solicitações concorrentes, reabre a revisão por partes e verifica que o papel de jogador não acessa o conteúdo.
- A suíte principal passou com 139 casos no Chromium. Os dois cenários visuais opcionais passaram em uma execução separada, totalizando 141 cenários distintos. A execução incluiu a navegação offline, a apresentação em outra janela e a restauração de mapas e backups.
- Uma execução focada verificou o callback OAuth com PKCE em Chromium. O provedor simulado retorna um código, o SDK troca o código por uma sessão e a biblioteca de campanhas reabre na Mesa. O navegador remove o código da URL e conserva a sessão após recarregar.
- Um teste Chromium simula o evento de perda de sessão do Supabase. A ficha e a campanha saem da tela do visitante, e a mesma conta retoma a anotação pendente e a edição de ficha ainda sem confirmação. O teste também confere o descarte da edição recuperada e a limpeza dos dois rascunhos na saída voluntária confirmada.
- Outro cenário parte de um rascunho de ficha cuja revisão é anterior à versão remota. Ele confere que o navegador preserva a revisão local durante a edição, exporta um JSON importável, cria um registro separado e só descarta o rascunho depois de confirmar a reabertura da ficha original.
- Os testes de recuperação da Mesa cobrem conflitos de revisão, indisponibilidade temporária dos mapas na mesma revisão e acesso negado. Eles validam a imagem exportada no backup e conferem que uma edição feita durante o carregamento mantém o rascunho. Quando os mapas voltam, a sincronização envia as alterações do rascunho da mesma revisão e a resolução explícita de um conflito reabre a versão remota.
- O teste de mapas na nuvem usa o handler TypeScript, o SDK do Supabase, PostgreSQL isolado e um serviço simulado para os binários. Verifica checksum, originais, quota, reutilização entre encontros e bloqueio de novos links após a remoção de um mestre. Em dois contextos Chromium, outro teste verifica o aviso de quota e a retomada do envio, a restauração pendente até confirmação da nuvem e a reabertura do mapa com a anotação restaurada.
- A verificação da prévia em worker passou em 15 cenários de navegador, incluindo o caminho sem worker, mapas locais e remotos, backups, gestos por toque e apresentação em outra janela.
- As cópias estáticas e o monorepo compartilham a regra de visibilidade dos inimigos, os controles de apresentação e a sincronização da câmera da Mesa.
- O roteiro local de Wet Dreams foi repetido do preparo ao retorno, incluindo os oito capítulos, quatro heróis, mapa da travessia, cavidade, convés, apresentação separada e restauração do backup em perfil novo. A repetição registrou 29 operações aprovadas, incluindo cenários de recuperação, tamanhos de janela e cinquenta ajustes de rodada. Os artefatos ficaram na pasta ignorada `test-results-migration-simulation`. Esta repetição verificou o fluxo local da Mesa, independente do teste de biblioteca com transporte simulado.
- O mesmo roteiro de cinco checkpoints locais de Wet Dreams passou com o handler TypeScript de desenvolvimento e com a função empacotada pela Vercel. No artefato, o Chromium carregou a interface compilada e enviou as operações por HTTP ao handler gerado. Todas as migrações rodaram em PostgreSQL isolado. O último checkpoint recuperou 11 encontros, quatro protagonistas, cinco mapas únicos e oito usos de imagem. Em outro contexto, um mestre abriu os encontros e conferiu as imagens e os marcadores da apresentação. O jogador recebeu o resumo autorizado e gravou uma alteração de PV na ficha de nível 2. O fluxo conferiu criação, importação, consulta, avanço, edição, lixeira, restauração e exportação de fichas, além de impedir a consulta e o arquivamento por outra conta. Os backups privados permaneceram em diretórios ignorados pelo Git.

O teste `npm run test:e2e -- tests/e2e/campaign-rehearsal.spec.ts` usa backups sintéticos se executado sem configuração adicional. Para conferir backups locais, defina `VAGABOND_REHEARSAL_ARCHIVES` como um array JSON com seus caminhos na ordem da restauração. O teste simula identidade e transporte de Storage e aplica as regras de acesso e gravação no PostgreSQL isolado.

Depois de `vercel build`, execute `npm exec -- tsx docs/migration/check-vercel-build.ts .vercel/output` para repetir as verificações de HTTP e Chromium no artefato. O verificador usa um servidor temporário em loopback e variáveis de teste no próprio processo.

Para repetir o fluxo de campanha no pacote da Vercel, defina `VAGABOND_VERCEL_ARTIFACT` com o caminho de `.vercel/output` e execute `npm run test:e2e -- campaign-rehearsal.spec.ts`. A opção executa o roteiro com um servidor HTTP local que serve a interface compilada e usa a função gerada pela Vercel. A identidade e o transporte de Storage são simulados e o banco aplica as migrações reais. Remova a variável ao voltar à suíte padrão do Vite.

## Medições

As tabelas abaixo mostram amostras locais. Chromium usou três contextos novos por rota com 80 ms de latência emulada. Havia outros testes no computador, então as medianas indicam a ordem de grandeza. [Dados do baseline a 80 ms](baseline/browser-metrics-80ms.json) · [Dados e capturas da versão migrada](current/browser-metrics.json)

| Rota | Baseline p50 | Migração p50 | JavaScript decodificado |
| --- | ---: | ---: | ---: |
| Ficha | 1.122 ms | 1.291 ms | 1.446.827 → 1.449.384 bytes |
| Guia | 1.056 ms | 1.102 ms | 1.446.827 → 1.449.384 bytes |
| Mesa | 1.678 ms | 1.569 ms | 1.836.256 → 1.843.530 bytes |
| Referência móvel | 1.200 ms | 1.178 ms | 1.446.827 → 1.449.384 bytes |

O chunk de biblioteca na nuvem tem cerca de 259 kB minificados e é carregado ao abrir o controle da nuvem. O chunk de PDF já era separado. Os catálogos continuam disponíveis offline depois de carregar a ficha. Um ensaio atrasando o carregamento da Referência quebrou esse fluxo offline e foi revertido. As mudanças de desempenho priorizaram enviar apenas documentos alterados à Mesa, cache de regras e separação do conteúdo da nuvem. Nesta amostra o início da ficha ficou mais lento. Uma implantação precisa repetir a medição de download, tempo de uso, rede e CPU antes de declarar melhora.

### Entrada direta nas rotas

O formulário da ficha é montado na primeira visita, e o índice bilíngue do Guia é criado na primeira busca. O código e os dados da ficha, do Guia e da Referência continuam disponíveis para navegação offline após a entrada em uma dessas rotas. Um teste abriu a Referência, desligou a rede, editou a ficha e pesquisou no Guia no mesmo contexto Chromium.

A comparação local usou o build de produção, 80 ms de latência emulada e cinco contextos Chromium novos para cada rota, antes e depois. O tempo até a rota visível e o tempo de script são medianas. O tamanho do JavaScript decodificado aumentou 78 bytes por rota. [Amostras da comparação](startup-metrics.json)

| Rota | Tempo até ficar visível | Tempo de script (CDP) | Elementos no documento |
| --- | ---: | ---: | ---: |
| Ficha | 976 → 1.005 ms | 151 → 162 ms | 1.179 → 1.179 |
| Guia | 905 → 862 ms | 155 → 109 ms | 2.238 → 1.128 |
| Mesa | 1.401 → 1.327 ms | 203 → 151 ms | 1.621 → 511 |
| Referência móvel | 955 → 917 ms | 198 → 159 ms | 2.250 → 1.140 |

A abertura direta da ficha ficou 29 ms mais lenta nesta amostra. Os ganhos foram observados na entrada direta pelo Guia, pela Mesa e pela Referência. Use `VAGABOND_BENCH_SAMPLES=5` para repetir com cinco contextos por rota.

### Interações depois de abrir a ficha

O mesmo roteiro rodou no build do GitHub Pages `9d48b6d` e no build da migração `f19c40d`, servidos localmente. Chromium executou dez amostras por versão, em ordem alternada, com 80 ms de latência emulada. Após cada evento, o roteiro mediu o tempo até o resultado mudar no DOM. Para abrir a Mesa, a medida vai da troca de rota até a presença da peça restaurada e da imagem de teste decodificada. [Amostras, tempo de script e contagem de chamadas](interaction-metrics.json)

| Operação | GitHub Pages p50 | Migração p50 |
| --- | ---: | ---: |
| Calcular entrega de feitiço em cone | 3,6 ms | 3,5 ms |
| Ajustar e salvar PV na ficha local | 17,6 ms | 17,9 ms |
| Confirmar avanço ao nível 2 | 17,3 ms | 18,1 ms |
| Buscar feitiço pelo nome em inglês | 8,5 ms | 9,9 ms |
| Validar a ficha após mudar os valores de atributos | 28,1 ms | 29,2 ms |
| Abrir encontro local com peça e imagem | 391,1 ms | 392,0 ms |
| Mover a peça um quadrado pelo teclado | 17,4 ms | 16,5 ms |

A maior variação de mediana entre versões foi de 1,4 ms. As janelas medidas tiveram zero chamadas à API. Os cálculos interativos continuam no navegador, e o backend valida as gravações remotas. O roteiro conferiu a gravação local dos PV e do avanço, e que editar os atributos sem confirmar preserva o rascunho salvo. A abertura usa uma imagem sintética pequena. A prévia de arquivos grandes e a persistência via API têm ensaios próprios nas seções seguintes.

Com os dois builds de produção servidos localmente, rode `npm exec -- tsx docs/migration/measure-interactions.ts URL_BASE URL_MIGRADA ARQUIVO_JSON`. O roteiro usa fichas e encontros fictícios em novos contextos e preserva os registros do navegador em uso.

### API e banco

A carga HTTP local alternou busca, catálogos e derivação. Foram 1.380 chamadas, todas com HTTP 200. [Medições brutas](api-load.json)

| Usuários concorrentes | Chamadas | p50 | p95 |
| --- | ---: | ---: | ---: |
| 1 | 20 | 5,91 ms | 7,61 ms |
| 5 | 100 | 21,63 ms | 41,99 ms |
| 10 | 200 | 47,29 ms | 97,79 ms |
| 21 | 420 | 93,86 ms | 196,39 ms |
| 32 | 640 | 115,60 ms | 209,56 ms |

O uso estimado para 21 usuários considera chamadas, CPU ativa, armazenamento e egress. Os limites do provedor devem ser conferidos no painel do ambiente real. [Modelo de consumo](free-tier.md)


O ensaio em PostgreSQL isolado alternou leitura e escrita de heróis, carregamento da Mesa, atualização de um encontro e leitura de metadados de mapas. Foram 1.380 operações. Entre dois avanços concorrentes a partir da mesma revisão, um foi gravado e o outro recebeu conflito. A memória é do processo de teste com PostgreSQL em WASM. [Dados do banco](database-load.json)

| Usuários | Operações | p50 | p95 | CPU do processo | RSS |
| --- | ---: | ---: | ---: | ---: | ---: |
| 1 | 20 | 4,25 ms | 9,30 ms | 93 ms | 395 MiB |
| 5 | 100 | 9,33 ms | 14,59 ms | 313 ms | 396 MiB |
| 10 | 200 | 13,22 ms | 17,31 ms | 391 ms | 398 MiB |
| 21 | 420 | 33,28 ms | 46,72 ms | 984 ms | 400 MiB |
| 32 | 640 | 67,08 ms | 135,82 ms | 1.359 ms | 405 MiB |

Para repetir, use `npm exec -- tsx docs/migration/measure-api.mjs URL_LOCAL ARQUIVO` com o Vite em execução e `npm exec -- tsx docs/migration/measure-database.mjs ARQUIVO` para o banco descartável. O roteiro de navegador é `docs/migration/measure-browser.mjs`. Seus argumentos são a URL e o diretório de saída. A variável `VAGABOND_BENCH_LATENCY_MS=80` ativa o perfil de rede usado acima.

### Prévia de mapas

A medição usou Chromium 159, um PNG sintético de 3.072 × 2.048 pixels e 9.742.516 bytes, e cinco amostras por versão após um aquecimento. Cada amostra começa na seleção do arquivo e termina quando a prévia entra na interface.

| Mediana | Canvas síncrono | Web Worker |
| --- | ---: | ---: |
| Tempo até a prévia | 1.375 ms | 1.265 ms |
| Maior intervalo entre quadros | 1.200 ms | 17 ms |
| Maior tarefa de pelo menos 50 ms na interface | 1.224 ms | 0 registradas |
| Arquivo WebP derivado | 404.766 bytes | 404.766 bytes |

O SHA-256 da URL de dados do WebP foi idêntico nas dez amostras da tabela e em cinco verificações adicionais do build de produção. O build também abriu PNG, JPEG e WebP com o worker incluído nos assets estáticos. Mapas novos no modo nuvem enviam a prévia e o arquivo original. A preparação da prévia usa CPU do navegador e o servidor verifica tamanho, tipo, dimensões e digest. Para repetir, rode `node docs/migration/measure-map-preview.mjs URL_LOCAL test-results-map-preview/profile.json` com o aplicativo em execução. [Dados das amostras](map-preview-metrics.json)

## Verificação pendente em ambiente gerenciado

O CLI Vercel estava deslogado e a máquina não tinha credenciais Supabase nem um stack Supabase completo em execução. O teste final com OAuth real, banco e Storage gerenciados, revogação de acesso e a repetição de Wet Dreams inteira usando registros remotos precisa de um ambiente isolado de preview. Também faltam latências observadas da Alemanha, de outros locais do grupo e medições reais de função, conexão e egress.

Backups portáteis continuam restaurando as imagens de exibição. Os originais novos da nuvem são armazenados separadamente e podem ser baixados no painel de imagens da campanha. A Mesa transfere metadados acima de 3 MiB em partes e aceita até 16 MiB por delta. Um backup grande só atualiza a Mesa depois que todas as partes passam pela validação e a transação é confirmada. O teste de restauração grande usa transporte Supabase simulado e executa as RPCs e políticas reais em PostgreSQL isolado.

O GitHub Pages recebe as correções da apresentação pela sua branch `master`. A migração full-stack usa a branch `full-stack-preview` do repositório Vercel. A verificação de produção depende de um preview integrado com o Supabase. [Instruções precisas de implantação](architecture.md)
