# Arquitetura e implantação

A hospedagem usa um projeto Vercel com recursos estáticos do Vite e um handler Node.js 24 em TypeScript. O desenvolvimento monta o mesmo handler como middleware do Vite. As rotas hash, a ficha local e a apresentação entre abas continuam disponíveis. O estado local e as prévias ficam no React. [Node.js Functions](https://vercel.com/docs/functions/runtimes/node-js) · [Vite na Vercel](https://vercel.com/docs/frameworks/frontend/vite)

| Caminho | Responsabilidade |
| --- | --- |
| `apps/web` | React, CSS, edição e cálculos interativos, drivers de armazenamento local e cliente da API |
| `packages/domain` | Derivação, progressão, magia, inventário, Mesa do Mestre, geometria e validação de backups |
| `packages/rulebook` | Catálogos TypeScript/JSON canônicos, identificadores estáveis, referências Alpha 4 e traduções |
| `packages/contracts` | Tipos REST usados nos dois lados |
| `packages/server` | Regras de API, validação, Better Auth, acesso a dados e autorização |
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

O preview do Vite serve a compilação estática em `apps/web/dist`. Para testar a API local junto da interface, use `npm start`. Playwright sobe sua própria instância, com porta configurável por `VAGABOND_E2E_PORT`. Os testes de integração usam Better Auth e PostgreSQL isolado via PGlite. O transporte até o PostgREST e os objetos do Storage é simulado.

O Supabase CLI local requer Docker. Rode `npx supabase start` e `npx supabase db reset` **somente no projeto local**. O reset reaplica as migrações em ordem. Configure `.env.local` a partir de `.env.example` e gere um convite para criar uma conta de teste. Use a mesma origem em `BETTER_AUTH_URL` e no navegador. [Desenvolvimento local do Supabase](https://supabase.com/docs/guides/local-development)

## Variáveis

| Variável | Valor |
| --- | --- |
| `DATABASE_URL` | Conexão PostgreSQL do mesmo projeto que armazena as fichas e campanhas |
| `BETTER_AUTH_URL` | Origem do app, sem caminho. Use HTTPS no ambiente hospedado |
| `BETTER_AUTH_SECRET` | Segredo aleatório de assinatura, com pelo menos 32 caracteres |
| `SUPABASE_URL` | URL base do projeto de dados e Storage |
| `SUPABASE_SECRET_KEY` | Chave do backend para RPCs de escrita e URLs de arquivos |
| `DATABASE_PREVIEW_URL` | Conexão PostgreSQL do projeto isolado de preview |
| `BETTER_AUTH_PREVIEW_URL` | Origem estável de preview. Quando omitida, o app usa a URL da implantação fornecida pela Vercel |
| `BETTER_AUTH_PREVIEW_SECRET` | Segredo de assinatura dedicado ao preview |
| `SUPABASE_PREVIEW_URL` | URL base do projeto Supabase reservado ao Preview da Vercel |
| `SUPABASE_PREVIEW_SECRET_KEY` | Chave secreta do projeto de preview. Usar só no servidor |
| `SUPABASE_PRODUCTION_PROJECT_REF` | Referência pública do projeto de produção. Exponha ao Preview se as variáveis de produção estiverem restritas ao ambiente Production |
| `CAMPAIGN_IMAGE_GLOBAL_BYTES` | Orçamento do projeto para imagens, padrão 800 MB |
| `CAMPAIGN_IMAGE_USER_BYTES` | Orçamento por conta, padrão 80 MB |
| `CAMPAIGN_IMAGE_CAMPAIGN_BYTES` | Orçamento por campanha, padrão 38,4 MB |

O endpoint de descoberta de contas retorna somente `enabled`. Better Auth armazena contas, credenciais e sessões no schema privado `vagabond_identity` da mesma base PostgreSQL. O plugin Username valida o usuário e a biblioteca calcula o hash da senha. A sessão usa cookie HttpOnly, SameSite Lax e Secure em HTTPS. Cada requisição privada consulta a sessão no banco. Operações de escrita exigem a origem configurada e tentativas de login, convite e recuperação são limitadas por IP com contadores no banco. [Username no Better Auth](https://better-auth.com/docs/plugins/username) · [Limites de requisição](https://better-auth.com/docs/concepts/rate-limit)

O preview usa o banco, o Storage e o segredo do conjunto de variáveis de preview. A nuvem fica desativada se faltar configuração, se o banco e o Storage identificarem projetos Supabase diferentes ou se houver reutilização de um projeto ou segredo conhecido de produção. A referência pública de produção protege também o preview que recebe somente as variáveis do seu próprio ambiente. Ative as variáveis de sistema no painel da Vercel. Use o pool de conexões do PostgreSQL para a função serverless. [Conexões PostgreSQL no Supabase](https://supabase.com/docs/guides/database/connecting-to-postgres) · [Variáveis de sistema da Vercel](https://vercel.com/docs/environment-variables/system-environment-variables)

## Contas e convites

Execute os comandos abaixo em um terminal administrativo com as variáveis do ambiente de destino. Compartilhe convites e códigos de recuperação individualmente pelo canal privado já usado pelo grupo.

```sh
node --env-file=.env.local --import tsx scripts/manage-accounts.ts invite
node --env-file=.env.local --import tsx scripts/manage-accounts.ts recover nome.de.usuario
node --env-file=.env.local --import tsx scripts/manage-accounts.ts revoke nome.de.usuario
```

O convite vale 24 horas por padrão e é consumido junto da criação da conta. Um argumento entre 1 e 168 define outra validade em horas. Na biblioteca em nuvem, **Usar convite** pede nome de usuário e senha. **Recuperar senha** aceita o código administrativo de uso único, válido por 30 minutos. Trocar a senha encerra as demais sessões e a recuperação encerra todas as sessões.

Para contas da integração anterior que possuam fichas ou campanhas, use `migrate UUID` no lugar de `invite` depois de verificar a identidade do titular. Esse convite preserva o UUID e as permissões que já pertenciam à conta. As credenciais antigas ficam fora do novo fluxo. A migração preserva também o acesso aos backups por conta quando a pessoa retorna à mesma origem do navegador.

## Dados e permissões

`heroes` mantém o documento de escolhas completo, revisão, versões, dono e metadados para listagem. A edição passa pelo domínio compartilhado e o backup versão 1 entra pelo leitor existente. O backend abre cada consulta em uma transação PostgreSQL com o papel de leitura `vagabond_reader` e configura o UUID da sessão validada no escopo daquela transação. As políticas RLS usam esse UUID. As gravações passam por RPC autorizada apenas para o servidor, com condição explícita de dono, revisão otimista e recibo de idempotência. Arquivar preserva os registros e suas referências.

O modelo de campanha mantém metadados, participantes autorizados e associações a heróis em tabelas distintas. A Mesa separa documento geral, sessões e encontros, preservando IDs locais em cada escopo. Um jogador lê metadados autorizados da campanha e resumos explicitamente vinculados. Mestre e proprietário leem a Mesa. Jogadores recebem somente identificação, nome, nível, classe e ancestralidade de heróis vinculados. Mestres recebem também recursos, defesas e deslocamentos compartilhados para preparar o encontro. PV e estado de combate gerenciados na Mesa são do encontro. A projeção da apresentação usa o canal local existente entre abas do navegador.

Os mapas aprovados ficam em bucket privado com metadados no PostgreSQL. O cliente pede upload autorizado, envia o binário diretamente ao Storage e solicita verificação. O servidor confere tamanho, tipo, dimensões e digest do mapa. Uma transação impede referenciar arquivos pendentes. Cada carga existente da biblioteca é reutilizada pelo hash dentro da campanha. O app deriva uma URL de leitura autorizada com duração de 120 segundos e recupera os arquivos ao abrir a Mesa. Backups independem dessas URLs. Binários de backups antigos são migrados separadamente. Novos uploads da Mesa na nuvem também guardam o arquivo original, separado da cópia WebP de exibição. Em **Campanhas › Imagens**, o mestre pode baixar a cópia ou o original e consultar o espaço ocupado. Backups locais antigos contêm a cópia de exibição e podem ser importados mesmo quando o arquivo original não estiver disponível. [URLs de upload do Supabase](https://supabase.com/docs/reference/javascript/file-buckets-createsigneduploadurl)

Em caso de erro no upload, o registro pendente reserva espaço até a operação ser repetida ou sua validade expirar. A remoção via API verifica referências e a expiração do token de gravação antes de apagar objetos. Use a Storage API para remover binários. A exclusão direta de metadados deixaria objetos órfãos. [Limpeza e expiração no Storage](https://supabase.com/docs/guides/storage/uploads/faq)

A prévia do mapa é decodificada e codificada em um Web Worker com `OffscreenCanvas`. Quando o worker está indisponível, o navegador usa `HTMLCanvasElement.toBlob()` de forma assíncrona. As duas opções usam o mesmo redimensionamento, qualidade e limite do arquivo derivado. A calibração usa as dimensões da imagem decodificada e o upload do original usa o arquivo selecionado. A função TypeScript valida os binários enviados ao Storage. [OffscreenCanvas](https://developer.mozilla.org/en-US/docs/Web/API/OffscreenCanvas) · [Medições da prévia](verification.md#prévia-de-mapas)

## API

| Recurso | Operações |
| --- | --- |
| `GET /api/v1/health` | Estado do handler |
| `GET /api/v1/auth/config`, `GET /api/v1/auth/get-session` e `GET /api/v1/account` | Disponibilidade de contas e identificação da sessão |
| `POST /api/v1/auth/{register,sign-in/username,sign-out,change-password,reset-password}` | Cadastro com convite, login, saída, troca e recuperação de senha |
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
4. No ambiente **Preview** do projeto Vercel, cadastre `DATABASE_PREVIEW_URL`, `BETTER_AUTH_PREVIEW_SECRET`, `SUPABASE_PREVIEW_URL` e `SUPABASE_PREVIEW_SECRET_KEY` do projeto isolado. Cadastre `BETTER_AUTH_PREVIEW_URL` se usar uma origem estável.
5. Execute `npx vercel deploy` no checkout vinculado. Em `/api/v1/auth/config`, confirme `enabled: true`. Emita convites no banco de preview, crie contas de teste e verifique permissões cruzadas, uploads privados, recargas e restauração antes de autorizar produção. [Deploy pela CLI](https://vercel.com/docs/cli/deploy)

A branch de preview preserva a base da migração e o histórico da branch `master` do repositório de destino. Vincule o preview ao Supabase isolado e verifique os fluxos antes de qualquer publicação de produção.

### Supabase Free pelo Marketplace

Na conta `noal3`, o Marketplace pede que o titular aceite os termos do Supabase uma vez no navegador. Depois, o projeto isolado pode ser provisionado pela CLI na mesma região das funções. O comando seleciona explicitamente o plano Free e deixa o projeto sem associação automática aos ambientes da Vercel. [Aceitar termos do Supabase na Vercel](https://vercel.com/noal3/~/integrations/accept-terms/supabase?source=cli) · [Integração oficial do Supabase](https://supabase.com/docs/guides/integrations/vercel-marketplace)

```sh
vercel integration add supabase --scope noal3 --name vagabond-preview --billing-plan free --meta region=fra1 --no-connect --no-env-pull
```

Após o provisionamento, use o painel do recurso para abrir o Supabase e conferir o plano e a referência do projeto. Use a conexão do pooler de sessão ao aplicar as migrações da cópia local que contém Better Auth. Confira a lista de migrações aplicadas e os buckets privados `vagabond-campaign-maps` e `vagabond-campaign-originals`. Cadastre as quatro variáveis de preview da etapa 4 em **Settings → Environment Variables** do projeto `vagabond-app-vercel-deploy`. Guarde a conexão PostgreSQL, a chave secreta do Supabase e o segredo do Better Auth como variáveis sensíveis. Gere um segredo exclusivo para essa implantação com pelo menos 32 caracteres. O backend e a CLI de contas validam o certificado e o hostname do PostgreSQL gerenciado usando a CA pública do Supabase. [SSL no Supabase](https://supabase.com/docs/guides/platform/ssl-enforcement)

### Ensaio com infraestrutura gerenciada

O teste de recuperação pode executar contra um preview protegido da Vercel com a biblioteca habilitada. Identifique a implantação de preview no painel, prepare três convites exclusivos de teste e informe os caminhos dos checkpoints de Wet Dreams em ordem. Execute no checkout local com acesso ao arquivo. Nenhuma credencial ou backup deve ir para o Git.

| Variável | Valor |
| --- | --- |
| `VAGABOND_REHEARSAL_URL` | URL HTTPS exclusiva da implantação de preview |
| `VAGABOND_PREVIEW_TEST_ACCESS` | Credencial temporária para a proteção da implantação |
| `VAGABOND_REHEARSAL_INVITES` | Objeto JSON com os códigos de teste para `owner`, `gm` e `player` |
| `VAGABOND_REHEARSAL_ARCHIVES` | Array JSON com caminhos dos checkpoints reais em ordem |

```sh
npm run test:e2e -- --output=test-results-managed-rehearsal tests/e2e/campaign-rehearsal.spec.ts
```

O ensaio bloqueia o carregamento de fixtures sintéticas nesse modo, usa três perfis de navegador e reinicia a campanha em outra conta. Com mapas presentes, confere os binários pelo digest, a recusa do acesso público, a remoção da permissão de mestre e a expiração do link emitido antes da remoção. Os traces do Playwright ficam desativados para esse modo. Revogue a credencial temporária quando terminar.

## Backups

Na origem antiga, exporte a ficha JSON e o backup da Mesa. Na nova origem, importe a ficha com o seletor existente, confira as escolhas e use **Guardar ficha atual na nuvem**. Para uma campanha existente, crie a campanha na biblioteca, abra a Mesa dela, importe o backup e aguarde a confirmação de salvamento. A exportação da Mesa permanece no cabeçalho com os binários embutidos. Verifique a restauração em uma conta ou campanha de teste. A origem antiga retém seus registros.

Durante a importação, mapas embutidos que já existem na biblioteca aproveitam a referência da cópia existente. A Mesa informa quando um arquivo ultrapassa o limite de mapas da campanha na nuvem. Nesse caso, abra o backup na Mesa local para recuperar os encontros.

Para recuperação operacional, o Supabase Free permite exportar o banco pelo PostgreSQL nos limites do plano. Gere backups fora do ambiente público, mantenha as credenciais fora dos arquivos e exporte também os objetos do bucket ou use os backups portáveis das campanhas. O dump SQL inclui o schema privado de identidade e deve ser guardado com o mesmo cuidado que os dados da campanha.
