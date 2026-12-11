# Beta privado do Vagabond

## Ambientes

O checkout de publicação usa `rodrigonoal/vagabond-app-cloud` e a branch local `full-stack-preview`. O projeto Vercel da conta `noal3` também se chama `vagabond-app-cloud`. A publicação usa o artefato verificado do checkout. Para ativar publicações automáticas no futuro, valide a branch de publicação antes de conectá-la ao projeto Vercel.

| Ambiente | Supabase | Variáveis do app | Acesso |
| --- | --- | --- | --- |
| Production | `vagabond-beta`, Frankfurt, Free | `DATABASE_URL`, `SUPABASE_URL`, `SUPABASE_SECRET_KEY`, `BETTER_AUTH_URL`, `BETTER_AUTH_SECRET` | Domínio estável da Vercel, com login do Vagabond para dados privados |
| Preview | `vagabond-preview`, Frankfurt, Free | `DATABASE_PREVIEW_URL`, `SUPABASE_PREVIEW_URL`, `SUPABASE_PREVIEW_SECRET_KEY`, `BETTER_AUTH_PREVIEW_SECRET`, `SUPABASE_PRODUCTION_PROJECT_REF` | Proteção da Vercel para testes |

O banco de produção tem as onze migrações aplicadas. Os buckets `vagabond-campaign-maps` e `vagabond-campaign-originals` são privados. Cada ambiente tem conexão PostgreSQL, chave de Storage e segredo Better Auth próprios. O pooler de transação atende as funções e o pooler de sessão atende os comandos administrativos. O runtime está em Node.js 24 e `vercel.json` define `fra1` e 15 s por invocação. [Ambientes da Vercel](https://vercel.com/docs/environment-variables) · [Conexões do Supabase](https://supabase.com/docs/guides/database/connecting-to-postgres)

Visitantes têm acesso à ficha local, ao Guia do Jogador e à Referência. O cadastro do Vagabond funciona por convite. A permissão administrativa habilita a Mesa, a Referência do Mestre e os capítulos exclusivos do Guia. O endereço anterior continua disponível para abrir dados vinculados àquele navegador e domínio. O preview segue protegido pela Vercel. [Produção](https://vagabond-app-cloud.vercel.app) · [Endereço anterior](https://vagabond-app-vercel-deploy.vercel.app) · [GitHub Pages](https://rodrigonoal.github.io/)

## Publicação autorizada

Em 6 de dezembro de 2026, foi publicada a versão full-stack com as correções do beta privado, com base em `66a8e42` e nas alterações locais de `full-stack-preview`. O primeiro deployment foi `dpl_CfJDbNVx8j5kJKt5h1WzeUpYJb6z`.

A atualização de Heróis e retratos entrou em produção no mesmo dia pelo deployment `dpl_23EL6kJD9QoV3ja4jb17UuGxZKSD`. A função roda em Frankfurt. As migrações `202612060009` e `202612060010` foram aplicadas ao `vagabond-beta`. A conta `admin` recebeu a permissão de consultar todos os heróis. [Deployment na Vercel](https://vercel.com/noal3/vagabond-app-vercel-deploy/23EL6kJD9QoV3ja4jb17UuGxZKSD)

A atualização de arquivamento e restauração por administrador está em produção no deployment `dpl_27d6kEBkhQFbfey8sgwQKQ226Y3D`. O ensaio arquivou e restaurou a ficha de uma conta de teste, confirmou o acesso pela lixeira do dono e verificou o registro do responsável pelas duas ações. [Deployment na Vercel](https://vercel.com/noal3/vagabond-app-vercel-deploy/27d6kEBkhQFbfey8sgwQKQ226Y3D)

A versão `dpl_7QssUd2rvqzpk55moCzUgrkoTBJu` unifica margens e cabeçalhos, reúne os Guias por permissão e usa modais de entrada e saída no cabeçalho. A Mesa copia os dados da ficha ao cadastrar o protagonista. Os PV e as demais alterações no encontro ficam na Mesa. A migração `202612060012` permite guardar o retrato já no primeiro envio da ficha. O teste em produção confirmou entrada nos dois endereços, acesso administrativo, troca de retrato e ajuste de PV na Mesa sem alterar a ficha. [Deployment na Vercel](https://vercel.com/noal3/vagabond-app-cloud/7QssUd2rvqzpk55moCzUgrkoTBJu)

Nas próximas telas, use as mesmas margens e a mesma escala de título da Ficha e das Referências. Preserve as colunas da Ficha, a área de trabalho do mapa e o formato das tabelas. Organize as regras do Guia por tarefa, com subtítulos para consulta, exemplos curtos e tabelas quando houver valores para comparar.

1. No checkout local correto, confirme `git remote get-url origin` e `git status --short --branch`. Preserve as mudanças locais da migração ao preparar a publicação.
2. Confira no painel da Vercel o projeto, as variáveis Production, o runtime e a proteção. Preserve o domínio de produção acessível a visitantes. Mantenha os builds de preview protegidos.
3. Use Node.js 24. Execute `npm ci`, `npm test` e `npm run build`. Confira a suíte de navegador e os resultados abaixo.
4. Vincule a CLI ao projeto com `vercel link --yes --project vagabond-app-cloud --scope noal3`. Gere o artefato de produção pelo comando `vercel build --prod`. Use um ambiente que permita os links de workspaces do npm. Se o builder do Windows bloquear a criação desses links, rode essa etapa num terminal Linux ou WSL.
5. Execute `npm exec -- tsx docs/migration/check-vercel-build.ts .vercel/output`. Confira Node.js 24, o encaminhamento de `/api/v1` e os arquivos estáticos. O build da interface usa variáveis públicas e deixa as credenciais no runtime.
6. Com autorização de publicação, rode `vercel deploy --prebuilt --prod --scope noal3 --project vagabond-app-cloud` a partir do artefato verificado. Use o endereço estável para conferir, em janela anônima, as referências, a ficha local e a resposta `{"enabled":true}` em `/api/v1/auth/config`.
7. Cadastre uma primeira conta de teste com um convite de produção. Reabra a ficha salva em outra janela, crie uma campanha de teste, confirme a exclusão mútua dos ambientes e confira o GitHub Pages. Emita convites do grupo depois dessa verificação.

Se a implantação falhar, retenha os dados. Restaure o deployment anterior pelo painel da Vercel. Exporte os dados escritos na nova versão antes de executar qualquer recuperação de banco. [Deploy pela CLI](https://vercel.com/docs/cli/deploy) · [Rollback da Vercel](https://vercel.com/docs/instant-rollback)

## Administração do grupo

### Retenção das rolagens digitais

O PostgreSQL guarda somente a configuração e as faces de cada rolagem autenticada. O painel deixa de exibir uma rolagem após 24 horas. A tarefa `vagabond-purge-unregistered-records` do Supabase Cron remove as linhas expiradas às 4h no horário de São Paulo, junto com os registros órfãos e os itens da lixeira elegíveis. Se o banco estiver pausado ou indisponível, a remoção física ocorre na próxima execução diária bem-sucedida. O limite de consulta continua sendo de 24 horas mesmo se a limpeza atrasar. [Supabase Cron](https://supabase.com/docs/guides/cron)

Um mestre de campanha abre a Mesa por **Heróis → Campanhas na nuvem → Abrir mesa**. O painel **Rolagens** mostra suas próprias rolagens e as de fichas de participantes compartilhadas com aquela campanha. O vínculo da ficha e o papel do mestre são verificados a cada consulta. Administradores têm consulta global às rolagens. O co-GM pode excluir sessões e encontros que criou. Os registros anteriores à migração são atribuídos ao dono da campanha.

Use um terminal administrativo de acesso restrito no checkout, com Node.js 24. Em **Supabase → vagabond-beta → Connect**, copie a conexão do pooler de sessão (porta 5432). No PowerShell 7, carregue os valores na sessão. O valor temporário de `BETTER_AUTH_SECRET` inicializa a CLI no terminal. Os convites e códigos de recuperação passam pelo banco de produção.

```powershell
$env:DATABASE_URL = Read-Host 'Conexão PostgreSQL do pooler de sessão do vagabond-beta' -MaskInput
$env:BETTER_AUTH_URL = 'https://vagabond-app-cloud.vercel.app'
$env:BETTER_AUTH_SECRET = [Convert]::ToBase64String([Security.Cryptography.RandomNumberGenerator]::GetBytes(32))
node --import tsx scripts/manage-accounts.ts invite 168
```

Para emitir cinco convites de uma vez, use o PowerShell abaixo. Cada execução produz um código diferente, válido por sete dias. Rode em sessão privada sem transcrição e entregue um código por pessoa.

```powershell
1..5 | ForEach-Object {
  node --import tsx scripts/manage-accounts.ts invite 168
  if ($LASTEXITCODE) { throw 'Falha ao emitir o convite. Confira os códigos já emitidos antes de repetir.' }
}
```

| Comando depois de `node --import tsx scripts/manage-accounts.ts` | Operação |
| --- | --- |
| `invite 168` | Gera um convite de uso único, válido por sete dias. O argumento aceita de 1 a 168 h |
| `list` | Mostra usuários, IDs, estado da conta e contagem de sessões ativas |
| `revoke nome` | Encerra as sessões atuais |
| `disable nome` | Impede novas sessões e encerra sessões e códigos de recuperação do usuário. Preserva seus registros e vínculos |
| `enable nome` | Libera um novo login. As sessões anteriores continuam encerradas |
| `recover nome` | Gera um código de 30 minutos, válido uma vez para conta ativa. A recuperação encerra as sessões anteriores |
| `usage` | Mostra tamanho do banco e quantidade e bytes dos arquivos nos dois buckets |
| `migrate UUID` | Emite um convite para vincular um titular já verificado a dados legados |

### Consulta geral de heróis

**Heróis** está na navegação após o login. Cada jogador gerencia as próprias fichas. Contas com acesso à consulta geral podem alternar entre **Todos os heróis** e **Meus heróis**. A ficha de terceiros abre em modo de leitura. No cartão de **Todos os heróis**, a conta administradora pode arquivar a ficha e restaurá-la pela **Lixeira**. A migração `202612060011_hero_moderation.sql` registra o responsável por cada uma dessas ações.

Após aplicar a migração `202612060009_hero_directory.sql` no ambiente escolhido, confirme o UUID da conta com `node --import tsx scripts/manage-accounts.ts list`. Conceda o acesso com `node --import tsx scripts/manage-accounts.ts grant-hero-admin <UUID>` e retire com `node --import tsx scripts/manage-accounts.ts revoke-hero-admin <UUID>`. O acesso fica vinculado ao UUID da conta.

Fichas já salvas na nuvem aceitam retratos. Abra a ficha em **Criar/Editar** e use o ícone de imagem no cabeçalho. O navegador prepara um recorte quadrado e envia apenas o JPEG reduzido. A migração `202612060010_hero_portraits.sql` guarda o retrato no PostgreSQL privado, separado dos dados da ficha. O dono pode trocar ou remover o retrato em **Criar/Editar**. Na consulta geral, a imagem segue as permissões de leitura da ficha. Arquivar e restaurar a ficha preserva o retrato.

A prévia local também permite adicionar o retrato antes de entrar na conta. Use o controle de zoom e arraste a imagem para enquadrá-la. A imagem usada no editor fica no navegador para reenquadramento. O primeiro salvamento na nuvem envia o recorte com a ficha na mesma transação, pela migração `202612060012_create_hero_portrait.sql`.

Ao terminar, feche o terminal ou remova `DATABASE_URL`, `BETTER_AUTH_URL` e `BETTER_AUTH_SECRET` do ambiente. Envie convites e códigos de recuperação individualmente pelo canal privado do grupo.

Para criar a conta, abra **Ficha → Biblioteca na nuvem → Usar convite**. Preencha **Código de convite**, **Usuário** e **Nova senha** com pelo menos 12 caracteres. Clique em **Criar conta**. Nas próximas visitas, abra **Biblioteca na nuvem**, informe o mesmo usuário e senha e clique em **Entrar**. Para recuperar o acesso, emita `node --import tsx scripts/manage-accounts.ts recover nome` e entregue o código em particular. O titular abre **Biblioteca na nuvem → Recuperar senha**, insere o código e a nova senha, clica em **Salvar senha** e entra novamente.

Para incluir um jogador na campanha, o titular abre **Campanhas → Participantes**, informa o usuário e escolhe **Jogador** ou **Mestre**. IDs continuam aceitos. O jogador guarda a ficha com **Guardar ficha atual na nuvem**, abre **Participantes** e usa **Vincular meu herói → Vincular ficha**. O papel de jogador permite vincular a própria ficha e dá acesso aos resumos autorizados. O papel de mestre dá acesso aos encontros e às imagens. O titular altera ou remove esses papéis na mesma tela.

## Exportação e recuperação

- **Heróis**. Use **Exportar → JSON (.json)** na ficha. O arquivo contém as escolhas necessárias para importar em uma ficha local ou guardar em outra conta. A lixeira da biblioteca recupera um registro arquivado com sua revisão.
- **Mesa**. Use **Backup da mesa** na campanha ativa. O arquivo inclui as sessões, os encontros, as notas, os relógios, os marcadores, os mapas, as imagens de exibição e os originais disponíveis. Backups antigos continuam aceitos. Se a nuvem estiver indisponível durante o download dos originais, o arquivo leva o sufixo `-parcial`, preserva a Mesa e informa que alguns originais podem faltar.
- **Importação**. Use **Importar mesa** em um perfil local ou em uma campanha de recuperação. Em uma campanha remota, aguarde **Campanha salva na nuvem** antes de fechar ou trocar de navegador. Reexporte uma amostra e confira se os arquivos originais continuam presentes. O JSON da Mesa preserva seus participantes como registros de jogo. Backup completo de contas, permissões e fichas vinculadas requer o dump administrativo.
- **Cópia administrativa**. Exporte os dados com `pg_dump` usando a URI do pooler de sessão com TLS verificado e salve fora de pastas públicas. Guarde em conjunto o esquema, os dados da aplicação e de identidade e os objetos dos dois buckets. A restauração dos binários deve usar a API do Storage. Teste o dump e os objetos em um destino isolado. [Backup de banco e objetos do Supabase](https://supabase.com/docs/guides/platform/migrating-within-supabase/backup-restore)
- **Sincronização**. Se a ficha ou a Mesa mostrar erro ou alterações pendentes, preserve o rascunho e exporte o backup antes de substituir a versão atual. Para erro temporário, use **Tentar novamente**. Em conflito, recupere o arquivo local antes de escolher **Reabrir versão da nuvem**. [Detalhes sobre os rascunhos](architecture.md#edição-e-recuperação)

## Custos e operação

Vercel Hobby e Supabase Free atendem ao uso pessoal do grupo. O plano Supabase da integração indica US$ 0 por mês e dispensa forma de pagamento. Os dois projetos Free usam as vagas gratuitas da conta. O plano oferece 500 MB de banco e 1 GB de arquivos, com 5 GB de egress sem cache e 5 GB de egress com cache. No Hobby, acompanhe especialmente as invocações, as 4 h de CPU ativa e a transferência. A função rejeita payloads acima do limite da Vercel. Uploads de mapas vão direto ao Storage. [Planos do Supabase](https://supabase.com/pricing) · [Egress do Supabase](https://supabase.com/docs/guides/storage/serving/bandwidth) · [Vercel Hobby](https://vercel.com/docs/plans/hobby) · [Limites das funções](https://vercel.com/docs/functions/limitations)

1. Em **Vercel → noal3 → Usage**, confira o plano e filtre o projeto para ver **Functions**, **Active CPU**, **Provisioned Memory** e **Fast Data Transfer**. Em **Observability**, confira erros e invocações recentes. Consulte os limites do painel antes de aumentar o grupo ou alterar parâmetros.
2. Abra cada projeto pelo recurso Supabase conectado à Vercel. Confira **Usage** da organização para banco, arquivos e egress. Use a CLI `usage` ou **Campanhas → Imagens** para conferir tamanhos locais e identificar arquivos que ocupam a biblioteca.
3. Quando o app recusar um upload por quota, preserve o arquivo fonte e a Mesa. Pare de repetir o upload até liberar espaço. Use **Campanhas → Imagens** para remover imagens dispensáveis, respeitando referências e reservas de upload ainda válidas. A mescla com a versão existente acontece depois da confirmação do banco.
4. Se um Supabase Free for pausado por inatividade prolongada, restaure o projeto no painel do Supabase e confira sessão, uma leitura e uma gravação antes da próxima sessão de jogo. Preserve os backups fora da Vercel e do Supabase. [Pausa e restauração no plano Free](https://supabase.com/docs/guides/platform/free-project-pausing)

## Resultados da rodada do beta

O fluxo hospedado usou o preview protegido com PostgreSQL e Storage reais. Em perfis independentes, um jogador recebeu convite, criou ficha do zero, guardou na nuvem, entrou em outro navegador, abriu a ficha, ingressou por nome de usuário numa campanha e vinculou o herói. Depois de ajustar PV, o exportador gerou um JSON com o valor persistido. A CLI encerrou as sessões ao desativar a conta, impediu outro login e permitiu a reentrada depois da reativação. O teste de navegador também confirmou que, após um cadastro aceito e um primeiro login interrompido, o jogador pode entrar com o usuário já preenchido e o convite permanece consumido uma única vez. [Preview do candidato](https://vagabond-app-vercel-deploy-9dvzltq55-noal3.vercel.app)

O ensaio de Wet Dreams restaurou os cinco checkpoints, com 11 encontros, quatro protagonistas, cinco mapas e oito usos verificados de imagens. Um backup adicional de 8.568.162 bytes foi importado e reexportado com o mesmo SHA-256 do original de 5.505.050 bytes. O navegador também reabriu os encontros após perda de rede, persistiu as alterações recuperadas, refez o login após expiração de sessão e verificou o bloqueio de novos downloads após remoção do mestre. O ensaio local importou e reexportou o original em outro perfil com a API bloqueada. A reserva de mapa de teste foi retomada após interrupção, e uma segunda reserva foi rejeitada por quota. A recusa não exigiu transmitir um binário para encher o bucket.

| Operação | Tempo percebido no ensaio |
| --- | ---: |
| Convite e cadastro | 2,47 s |
| Salvar a ficha | 0,98 s |
| Login no segundo navegador | 1,90 s |
| Abrir ficha salva | 0,46 s |
| Criar campanha | 0,94 s |
| Persistir ajuste de PV | 1,59 s |
| Importar o maior backup antigo sem o original adicional | 5,15 s |
| Upload da maior imagem no ensaio | 1,53 s |
| Download do original mais demorado | 0,96 s |

O teste de concorrência enviou 21 leituras simultâneas de duas contas. Foram 21 respostas de sucesso, 6.028 bytes de resposta e 320 ms até receber e ler as respostas. A medição cobre requisições HTTP de duas sessões.

Em uma amostra de 195 invocações em Frankfurt, a Vercel registrou 8.973 ms de CPU ativa, pico de 406 MB de memória, execução de até 982 ms e seis partidas frias entre 551 e 645 ms. No momento da consulta, o banco de preview ocupava 13.006.515 bytes e os buckets armazenavam 8.215.730 bytes. O banco de produção tinha 12.277.427 bytes e os buckets estavam vazios. Esses números são da rodada de teste. Os painéis dos provedores mostram o consumo mensal e o egress faturável. [Comparação com as medições anteriores](verification.md#verificação-em-ambiente-gerenciado)

O candidato reabriu os 11 encontros após 769 segundos sem alterações naquela campanha e gravou o avanço de um relógio. Um teste isolado cortou a conexão PostgreSQL, recebeu HTTP 503 e recuperou a mesma sessão quando a conexão voltou. O teste de navegador também verificou que uma gravação recusada temporariamente preserva a edição e pode ser repetida. A rodada exercitou partidas frias e interrupções. A pausa automática do plano Free por cerca de uma semana continua sendo uma restrição operacional do provedor.

O Node.js 24 passou na checagem de tipos e nos 3.294 testes unitários e de integração em 31 arquivos. A rodada ampla de navegador passou em 138 casos. Cinco casos falharam na primeira rodada concorrente do Windows e passaram nas reexecuções em portas dedicadas. Os dois cenários visuais e a nova regressão de login interrompido foram executados separadamente. Ao todo, os 146 cenários distintos de navegador passaram pelo menos uma vez nessa rodada de validação.

A CLI da Vercel gerou o artefato com alvo `production` em modo local. O verificador executou a função empacotada e conferiu a API, o isolamento de ambiente, o acesso de visitantes, a ficha, a Mesa, a apresentação e a referência móvel. O working tree de `full-stack-preview` está em `66a8e42`, com as alterações da migração e do beta no checkout. O servidor público da implantação anterior e o GitHub Pages responderam HTTP 200.

## Verificação de produção

No domínio definitivo, um perfil anônimo abriu a referência e a ficha, e `/api/v1/auth/config` retornou `{"enabled":true}`. Uma conta de teste fez cadastro por convite, manteve a sessão após recarregar e entrou com usuário e senha num segundo perfil Chromium. A ficha foi criada, salva, reaberta, teve os PV alterados e foi arquivada e restaurada. A conta criou uma campanha e enviou uma imagem pela Mesa. O segundo perfil reabriu o mapa, recuperou o original com o mesmo SHA-256 e o PostgreSQL de produção confirmou os objetos nos dois buckets privados. Após sair, as consultas à conta, ficha, Mesa e imagens retornaram HTTP 401. O teste também confirmou que o código de recuperação permite trocar a senha e entrar novamente. A conta de teste foi desativada.

O preview continuou redirecionando visitantes sem sessão para o login da Vercel, e o GitHub Pages original respondeu HTTP 200.

Na atualização de Heróis e retratos, uma conta de teste salvou um retrato em **Criar/Editar** e reabriu o cartão em outro perfil. Em **Jogar**, a ficha exibiu o retrato e não ofereceu edição. O mesmo teste criou uma campanha, enviou um mapa pela Mesa e recuperou o original do Storage privado com o mesmo SHA-256. A API recusou acesso ao retrato após o logout.

## Checklist de produção

- [x] Repositório e projeto de destino identificados.
- [x] PostgreSQL, Storage privado e variáveis de cada ambiente configurados separadamente.
- [x] Runtime Node.js 24 e região da função definidos.
- [x] GitHub Pages e implantação de produção anterior preservados.
- [x] Conferir resultados finais de navegador e ensaios gerenciados desta versão.
- [x] Publicar o artefato de produção autorizado no domínio definitivo.
- [x] Confirmar a URL de produção em janela anônima e completar o teste com convite de produção.
- [x] Emitir e verificar seis convites de uso único, com 168 horas de validade, entregues em arquivo local privado.
