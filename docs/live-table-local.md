
# Mesa ao Vivo no branch vtt

Piloto local baseado em `master` e `full-stack-preview` no commit `f64fa85`. Os três endereços servem o mesmo frontend Vite, com um único servidor HTTP, Better Auth, uma base Postgres em memória via PGlite e o armazenamento privado simulado pelo fixture existente.

## Abrir o piloto

Na raiz do worktree `Vagabond - vtt`, com Node.js 24 conforme o projeto:

```powershell
npm ci
npm run dev:live
```

O terminal imprime uma senha temporária por conta a cada inicialização. Use o endereço com `127.0.0.1` conforme mostrado.

| Perfil | Usuário | Endereço |
| --- | --- | --- |
| Mestre, proprietário da campanha | `fixture.0` | [Mesa do Mestre](http://127.0.0.1:5173/#gm) |
| Jogadora de Lia, Mara e Bruma | `fixture.1` | [Mesa do jogador](http://127.0.0.1:5174/#mesa) |
| Jogador de Nilo, Iara, Fagulha e Junco | `fixture.2` | [Mesa do segundo jogador](http://127.0.0.1:5175/#mesa) |

Use três perfis distintos do navegador, contêineres do Firefox ou navegadores diferentes. Os cookies se aplicam ao host e podem ser compartilhados entre portas. Use a conta do Mestre para abrir a campanha, independentemente da porta. As contas, fichas, campanha, mapa e alterações duram até o encerramento do processo local.

1. Entre com `fixture.0`. Abra **Mesa → Campanhas na nuvem → Piloto · Mesa ao Vivo → Abrir mesa**. A **Várzea do Corvo** abre por padrão. O seletor **Encontro** também oferece **Galerias da Cisterna**, **Fortaleza da Vigia Partida** e **Pátio das Marés**.
2. Clique em **Abrir Mesa ao Vivo**. Publique a imagem de fundo, **Aura publicada**, **Linha publicada** e os peões que devem aparecer na cena. Deixe **Vigia oculto** e **Barreira oculta** sem publicação.
3. Use **Reutilizar publicação anterior** quando houver uma configuração para revisar. Em **Controle**, atribua Lia e Bruma a **Lia · fixture.1**, Mara a **Mara · fixture.1**, Nilo e Fagulha a **Nilo · fixture.2**, e Iara e Junco a **Iara · fixture.2**. Confirme e clique em **Liberar movimento**.
4. Entre com as outras contas e abra **Mesa**. Arraste um peão autorizado. Com **Acompanhar** ativo, selecione Mara e use **Correr** para adicionar 16 m ao saldo do turno.
5. Teste **Pausar movimento** e use **Publicação e controle** para escolher **Somente Mestre** em um peão. **Encerrar** fecha a vista dos jogadores e conserva as posições no encontro.

## Implementação

- Os comandos HTTP ficam em `/api/v1/live`. `GET /live` lista sessões acessíveis, `GET /live/campaigns/{id}` lê os controles do Mestre e `POST` no mesmo caminho abre a sala. `GET /live/{id}` entrega a projeção, `GET /live/{id}/map` entrega a imagem aprovada e `POST /live/{id}/{moves,rush,tracking,mode,new-turn,presence,movement,publication,end}` executa comandos específicos. A fronteira usa a conta verificada pelo Better Auth e associações vigentes de campanha e ficha. [API](../packages/server/src/live-table.ts)
- A migração acrescenta metadados privados da sessão, concessões, presença e recibos de movimento. A posição é escrita em `campaign_encounters` com o mesmo bloqueio e a mesma revisão de campanha usados pela gravação normal. Uma concessão liga conta, ficha e identidade de peão daquela sessão. Remoção da associação ou do peão invalida a concessão. [Migração](../supabase/migrations/202612130017_live_table.sql)
- O Mestre continua com `GmWorkspace` e `GmMap`. A vista restrita usa `PublicMap`, que já atende à projeção local. Grade, imagem calibrada, áreas, corpo/orientação e ícones têm implementação compartilhada. A projeção remota seleciona campos e objetos publicados explicitamente. A imagem aprovada é entregue pela API com autorização, sem endereço do Storage. [Renderizador](../apps/web/src/sheet/GmPresentation.tsx) · [Vista do jogador](../apps/web/src/sheet/LivePlayerTable.tsx)
- O salvamento do Mestre reaplica exclusivamente as posições novas quando a versão em nuvem mudou apenas por deslocamento. Uma cor editada enquanto o peão se move é preservada. Mudanças simultâneas na posição do mesmo peão exigem recarregar e resolver o conflito. Rascunhos mantêm a revisão que realmente serviu de base. A incorporação de movimentos externos limpa os históricos locais que poderiam restaurar posições antigas. [Salvamento](../apps/web/src/cloud/campaign-desk.ts) · [Reconciliação](../packages/domain/src/gm-live-rebase.ts)
- O transporte usa consulta condicional a cada 2 s em primeiro plano. O autor aplica a confirmação do comando de movimento imediatamente. A volta à aba solicita a cena de novo. A presença do Mestre é renovada a cada 15 s, com pausa após 60 s de ausência e expiração após 8 h. Uma perda de conexão deixa o último estado visível enquanto reconecta. Movimentos exigem confirmação do servidor. [Transporte](../apps/web/src/cloud/live-table.ts)

## Validação local

O ensaio em três contextos autenticados passou pelo fluxo de publicação, movimentação por clique e toque, reposicionamento pelo Mestre, gravação atrasada que preserva posição e cor, reconexão, pausa, revogação e encerramento. Os testes de integração conferem as permissões no endpoint, os campos da resposta, o bloqueio de imagem privada, os conflitos e a persistência.

- `npm run build` passou, incluindo TypeScript, bundle da API e build Vite.
- `npm test` passou com 3.294 testes em 41 arquivos.
- O Playwright passou 30 testes nos arquivos de Mesa ao Vivo, cabeçalho, ferramentas do mapa, apresentação local e biblioteca em nuvem. O caso de três contas usa as rotas reais e o mesmo banco, inclusive ao recuperar peões e áreas de um encontro sem identificadores estáveis.

Em uma execução local com polling de 2 s, do clique à confirmação foram aproximadamente 0,11 s. O segundo jogador viu a posição 2,38 s após a confirmação. O Mestre sem gravação pendente viu o movimento mobile 0,29 s após a confirmação. Com uma gravação do Mestre bloqueada de propósito até o movimento do jogador ser aceito, a posição e a cor apareceram juntas após 4,39 s. O reposicionamento pelo Mestre levou 3,82 s até os dois jogadores, incluindo o atraso do salvamento normal. Esses valores são observações de um ensaio, sem medição de percentis.

Capturas do piloto autenticado. [Mesa do Mestre](ui-review/live-table/mestre.png) · [Jogador no desktop](ui-review/live-table/jogador.png) · [Jogador no celular](ui-review/live-table/jogador-mobile.png)

## Limites do piloto

Grade quadrada, um encontro ativo por campanha e um operador por sessão. Personagens e criaturas recebem controle manual. A vista dos jogadores envia destinos por arraste, clique, toque ou teclado. O modo **Acompanhar** cobra as regras de terreno publicadas. O modo **Livre** preserva o saldo. O Mestre arbitra as restrições fora da projeção pública. Para divulgar áreas, marque-as como públicas no mapa e selecione-as no painel da sessão. O arquivo da imagem deve estar livre de segredos antes da publicação.

O ambiente é temporário e local. O fixture serializa entradas HTTP porque PGlite compartilha a sessão PostgreSQL e usa uma simulação de Storage, então as medições servem à interação de um pequeno grupo local. Antes de qualquer publicação, validar concorrência e custo com PostgreSQL e Storage reais, política de retenção de sessões, cotas e limitação de tráfego. O servidor materializa a projeção antes de comparar o ETag, então a resposta 304 economiza tráfego e ainda faz a leitura e a autorização. A implantação da Vercel fica como está.
