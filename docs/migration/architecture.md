# Arquitetura e implantação

A hospedagem usa um projeto Vercel com recursos estáticos do Vite e um handler Node.js 24 em TypeScript. O desenvolvimento monta o mesmo handler como middleware do Vite. As rotas hash, a ficha local e a apresentação entre abas continuam disponíveis. O estado local e as prévias ficam no React. [Node.js Functions](https://vercel.com/docs/functions/runtimes/node-js) · [Vite na Vercel](https://vercel.com/docs/frameworks/frontend/vite)

| Caminho | Responsabilidade |
| --- | --- |
| `apps/web` | React, CSS, edição e cálculos interativos, drivers de armazenamento local e cliente da API |
| `packages/domain` | Derivação, progressão, magia, inventário, Mesa do Mestre, geometria e validação de backups |
| `packages/rulebook` | Catálogos TypeScript/JSON canônicos, identificadores estáveis, referências Alpha 4 e traduções |
| `packages/contracts` | Tipos REST usados nos dois lados |
| `packages/server` | Regras de API, validação, Supabase Auth, acesso a dados e autorização |
| `api/index.ts` | Entrada de Functions para `/api/v1` |
| `supabase/migrations` | Schema versionado, RLS, RPCs transacionais e bucket privado |

## Desenvolvimento

Use Node.js 24 e npm. `npm ci` instala todos os workspaces. `npm start` serve o React e a API na mesma origem. Sem variáveis Supabase, é possível usar a ficha e a Mesa locais e testar as APIs públicas.

```sh
npm ci
npm start
npm run typecheck
npm test
npx playwright install chromium
npm run test:e2e
npm run build
npm run preview
```

O preview do Vite serve a compilação estática em `apps/web/dist`. Para testar a API local junto da interface, use `npm start`. Playwright sobe sua própria instância, com porta configurável por `VAGABOND_E2E_PORT`. Os testes de integração SQL inicializam PostgreSQL isolado em WASM e simulam somente a identidade de banco necessária ao RLS. Testes do pipeline real de Auth, PostgREST e Storage precisam de um Supabase local ou de preview.

O Supabase CLI local requer Docker. Rode `npx supabase start` e `npx supabase db reset` **somente no projeto local**. O reset reaplica as migrações em ordem. Configure `.env.local` a partir de `.env.example`. Para verificar login OAuth local, configure um aplicativo OAuth dedicado e habilite o provedor no projeto local. As contas de teste e seeds devem usar dados fictícios. [Desenvolvimento local do Supabase](https://supabase.com/docs/guides/local-development)

## Variáveis

| Variável | Valor |
| --- | --- |
| `SUPABASE_URL` | URL base do projeto |
| `SUPABASE_PUBLISHABLE_KEY` | Chave publicável do projeto ou chave JWT cujo papel é `anon` |
| `SUPABASE_SECRET_KEY` | Chave secreta da API. Mantê-la somente na configuração do servidor |
| `SUPABASE_PREVIEW_URL` | URL base do projeto Supabase reservado ao Preview da Vercel |
| `SUPABASE_PREVIEW_PUBLISHABLE_KEY` | Chave publicável do projeto de preview ou JWT com papel `anon` |
| `SUPABASE_PREVIEW_SECRET_KEY` | Chave secreta do projeto de preview. Usar só no servidor |
| `AUTH_OAUTH_PROVIDER` | `github` por padrão ou `google` |
| `CAMPAIGN_IMAGE_GLOBAL_BYTES` | Orçamento do projeto para imagens, padrão 800 MB |
| `CAMPAIGN_IMAGE_USER_BYTES` | Orçamento por conta, padrão 80 MB |
| `CAMPAIGN_IMAGE_CAMPAIGN_BYTES` | Orçamento por campanha, padrão 38,4 MB |

O endpoint de descoberta de Auth valida o tipo da chave antes de retorná-la. O Supabase verifica cada bearer token privado. A recuperação da conta segue o provedor OAuth. Para controle de grupo, habilite a entrada inicial de cada participante e limite acesso às campanhas por membresia. O serviço de email padrão do Supabase tem restrições de destinatário. [SMTP do Supabase](https://supabase.com/docs/guides/auth/auth-smtp)

No desenvolvimento, `npm start` usa as variáveis `SUPABASE_*` do projeto local. Na função da Vercel, `VERCEL_ENV=production` usa `SUPABASE_*` e `VERCEL_ENV=preview` exige as três variáveis `SUPABASE_PREVIEW_*`. A nuvem fica desativada no preview quando falta uma variável ou quando os dois conjuntos apontam para o mesmo host. Ative o acesso às variáveis de sistema no painel do projeto. [Variáveis de sistema da Vercel](https://vercel.com/docs/environment-variables/system-environment-variables)

## Dados e permissões

`heroes` mantém o documento de escolhas completo, revisão, versões, dono e metadados para listagem. A edição passa pelo domínio compartilhado e o backup versão 1 entra pelo leitor existente. O PostgREST autenticado tem leitura do próprio herói sob RLS. As gravações passam por RPC autorizada apenas para o servidor, com condição explícita de dono, revisão otimista e recibo de idempotência. Arquivar preserva os registros e suas referências.

O modelo de campanha mantém metadados, participantes autorizados e associações a heróis em tabelas distintas. A Mesa separa documento geral, sessões e encontros, preservando IDs locais em cada escopo. Um jogador lê metadados autorizados da campanha e resumos explicitamente vinculados. Mestre e proprietário leem a Mesa. Jogadores recebem somente identificação, nome, nível, classe e ancestralidade de heróis vinculados. Mestres recebem também recursos, defesas e deslocamentos compartilhados para preparar o encontro. PV e estado de combate gerenciados na Mesa são do encontro. A projeção da apresentação usa o canal local existente entre abas do navegador.

Os mapas aprovados ficam em bucket privado com metadados no PostgreSQL. O cliente pede upload autorizado, envia o binário diretamente ao Storage e solicita verificação. O servidor confere tamanho, tipo, dimensões e digest do mapa. Uma transação impede referenciar arquivos pendentes. Cada carga existente da biblioteca é reutilizada pelo hash dentro da campanha. O app deriva uma URL de leitura autorizada com duração de 120 segundos e recupera os arquivos ao abrir a Mesa. Backups independem dessas URLs. Binários de backups antigos são migrados separadamente. Novos uploads da Mesa na nuvem também guardam o arquivo original, separado da cópia WebP de exibição. Em **Campanhas › Imagens**, o mestre pode baixar a cópia ou o original e consultar o espaço ocupado. Backups locais antigos contêm a cópia de exibição e podem ser importados mesmo quando o arquivo original não estiver disponível. [URLs de upload do Supabase](https://supabase.com/docs/reference/javascript/file-buckets-createsigneduploadurl)

Em caso de erro no upload, o registro pendente reserva espaço até a operação ser repetida ou sua validade expirar. A remoção via API verifica referências e a expiração do token de gravação antes de apagar objetos. Use a Storage API para remover binários. A exclusão direta de metadados deixaria objetos órfãos. [Limpeza e expiração no Storage](https://supabase.com/docs/guides/storage/uploads/faq)

A prévia do mapa é decodificada e codificada em um Web Worker com `OffscreenCanvas`. Quando o worker está indisponível, o navegador usa `HTMLCanvasElement.toBlob()` de forma assíncrona. As duas opções usam o mesmo redimensionamento, qualidade e limite do arquivo derivado. A calibração usa as dimensões da imagem decodificada e o upload do original usa o arquivo selecionado. A função TypeScript valida os binários enviados ao Storage. [OffscreenCanvas](https://developer.mozilla.org/en-US/docs/Web/API/OffscreenCanvas) · [Medições da prévia](verification.md#prévia-de-mapas)

## API

| Recurso | Operações |
| --- | --- |
| `GET /api/v1/health` | Estado do handler |
| `GET /api/v1/auth/config` e `GET /api/v1/account` | Configuração publicável e identidade da sessão |
| `GET /api/v1/rules/:catalog[/:id]` | Versão, catálogos, busca bilíngue, detalhes, filtros e lotes. `lang`, `offset`, `limit`, `q`, `ids`, `sort`, `version` |
| `POST /api/v1/characters/:operation` | `validate`, `derive`, `preview`, `progression-options` |
| `POST /api/v1/magic/calculate` | Cálculo determinístico de magia |
| `/api/v1/heroes` | Listar ativos ou lixeira, criar e importar |
| `/api/v1/heroes/:id` | Abrir, editar, arquivar, restaurar, duplicar, avançar e exportar |
| `/api/v1/campaigns` | Listar ativas ou lixeira e criar |
| `/api/v1/campaigns/:id` | Metadados, carregar Mesa em `/desk`, editar documentos por delta, arquivar e restaurar |
| `/api/v1/campaigns/:id/desk?offset=…&revision=…` | Partes de uma Mesa grande, fixadas na mesma revisão |
| `/api/v1/campaigns/:id/desk/uploads/:upload` | `PUT` prepara partes de um delta grande e `POST` confirma a gravação |
| `/api/v1/campaigns/:id/members` | Proprietário gerencia contas e papéis |
| `/api/v1/campaigns/:id/heroes` | Vincular e gerenciar resumos compartilhados |
| `/api/v1/campaigns/:id/assets` | Listar, assinar upload e obter URLs temporárias para leitura |
| `/api/v1/campaigns/:id/assets/:hash/complete` | Verificar e disponibilizar um objeto enviado |

Gravações de heróis e campanhas usam `Idempotency-Key` com UUID. Atualizações de registros existentes enviam `revision`. O cliente mantém o valor anterior em caso de conflito e permite recuperar o rascunho. Gravações de Mesa até 3 MiB usam uma requisição. Deltas maiores, até 16 MiB de JSON, são enviados em partes de até 1 MiB por requisição. O servidor recompõe e valida o delta e grava a nova revisão em uma única transação. As partes preparadas expiram em 30 minutos. Leituras acima de 3 MiB são transferidas em partes da mesma revisão. Respostas privadas têm `Cache-Control: private, no-store`. Catálogos públicos têm ETag e cache por URL. As falhas HTTP usam `{ error: { code, message, details? } }`.

Se a sessão terminar fora do comando **Sair**, a ficha e a Mesa da conta são fechadas e seus rascunhos ficam separados por conta neste navegador. Entre novamente na mesma conta e reabra o registro para recuperar as mudanças pendentes. Uma ficha em edição reabre em **Editar** e pede confirmação antes de salvar as mudanças. **Sair** pede confirmação para apagar os rascunhos locais da conta.

Se a ficha na nuvem tiver avançado de revisão, **Abrir** recupera o rascunho local e suspende o salvamento automático. Quando a ficha estiver válida, você pode exportar o JSON ou concluir a edição e usar **Salvar como nova ficha**. **Reabrir versão da nuvem** pede confirmação antes de descartar o rascunho. A cópia nova e a ficha original têm registros independentes.

Depois que a API autoriza o acesso à Mesa, o rascunho abre com os mapas guardados no navegador quando há conflito de revisão ou uma falha temporária no serviço de imagens. A sincronização fica suspensa nesses casos. **Backup da mesa** inclui as anotações e as imagens do rascunho. Com a revisão em dia, **Retomar sincronização** volta a carregar os mapas da nuvem e mantém as edições locais. A Mesa conserva o rascunho se a tentativa falhar ou se houver novas edições durante o carregamento.

## Aplicação isolada na Vercel

Para preparar uma nova cópia local de verificação, clone a branch de preview já publicada e gere o build.

```sh
git clone --branch full-stack-preview https://github.com/rodrigonoal/vagabond-app-vercel.git vagabond-preview
cd vagabond-preview
npm ci
npm run build
```

1. Crie ou selecione um Supabase Free **de preview** em Frankfurt, `eu-central-1`. Crie um projeto distinto de produção quando houver autorização. [Regiões do Supabase](https://supabase.com/docs/guides/platform/regions)
2. Aplique as migrações versionadas no projeto de preview. Com a CLI autenticada, use `npx supabase link --project-ref REF_DE_PREVIEW` e `npx supabase db push`. Verifique o schema e as entidades de Storage no painel.
3. Na raiz de um checkout limpo da branch `full-stack-preview`, autentique a CLI da Vercel com `npx vercel login` e vincule ao projeto Hobby destinado ao Vagabond com `npx vercel link`. `vercel.json` define `npm ci`, `npm run build`, `apps/web/dist`, a reescrita da API e a região `fra1`. [Vincular um projeto pela CLI](https://vercel.com/docs/cli/link)
4. No ambiente **Preview** do projeto Vercel, cadastre `SUPABASE_PREVIEW_URL`, `SUPABASE_PREVIEW_PUBLISHABLE_KEY` e `SUPABASE_PREVIEW_SECRET_KEY` do projeto isolado. Use o callback que o painel Supabase informa ao configurar o GitHub ou Google.
5. Execute `npx vercel deploy` no checkout vinculado para gerar o URL de preview. Adicione a origem estável de preview às URLs de redirecionamento do Supabase. Em `/api/v1/auth/config`, confirme `enabled: true` e o host do projeto Supabase de preview. Depois valide login, permissões cruzadas, dados persistentes, mapas, links, recargas e restauração antes de autorizar produção. [Deploy pela CLI](https://vercel.com/docs/cli/deploy) · [Redirecionamentos OAuth](https://supabase.com/docs/guides/auth/redirect-urls)

A branch de preview preserva a base da migração e o histórico da branch `master` do repositório de destino. Vincule o preview ao Supabase isolado e verifique os fluxos antes de qualquer publicação de produção.

## Backups

Na origem antiga, exporte a ficha JSON e o backup da Mesa. Na nova origem, importe a ficha com o seletor existente, confira as escolhas e use **Guardar ficha atual na nuvem**. Para uma campanha existente, crie a campanha na biblioteca, abra a Mesa dela, importe o backup e aguarde a confirmação de salvamento. A exportação da Mesa permanece no cabeçalho com os binários embutidos. Verifique a restauração em uma conta ou campanha de teste. A origem antiga retém seus registros.

Durante a importação, mapas embutidos que já existem na biblioteca aproveitam a referência da cópia existente. A Mesa informa quando um arquivo ultrapassa o limite de mapas da campanha na nuvem. Nesse caso, abra o backup na Mesa local para recuperar os encontros.

Para recuperação operacional, o Supabase Free permite exportar o banco pelo PostgreSQL nos limites do plano. Gere backups fora do ambiente público, mantenha as credenciais fora dos arquivos e exporte também os objetos do bucket ou use os backups portáveis das campanhas. Um dump SQL protege metadados e relações. Os binários e as credenciais OAuth são recuperados à parte.
