# Mesa Ao Vivo — estudo de viabilidade

Base examinada em 13 de dezembro de 2026. Branch `full-stack-preview`, revisão `69f843214e8ed59f1c141b0578dedf776affc474`. A análise combina leitura do repositório, documentação oficial dos serviços e estimativas para uma mesa pequena. As propostas a seguir dependem de aprovação para implementação.

## A. Viabilidade

A Mesa Ao Vivo é viável com a aplicação Vite, a API HTTP na Vercel, a autenticação Better Auth e o Postgres do Supabase que o Codex já utiliza. Para um Mestre e dois a seis jogadores, a opção inicial é **polling condicional a cada 2 segundos em primeiro plano** e um comando HTTP por movimento concluído. O encontro persistido continua sendo a autoridade. O jogador recebe uma projeção própria e o Mestre continua operando na Mesa do Mestre.

O trabalho de maior risco está em três pontos.

1. **Conciliar as gravações do Mestre e dos jogadores.** A Mesa do Mestre edita localmente e envia mudanças agrupadas por encontro. Uma gravação atrasada da cópia local pode disputar a mesma posição com um movimento aceito. A revisão atual evita algumas sobrescritas, mas o fluxo em tempo real precisa preservar edições independentes e tratar conflitos no mesmo peão.
2. **Controlar quais dados atravessam a rede.** A apresentação existente tem valores padrão adequados à exibição local e pode publicar PV, condições, relógios e a imagem inteira. Uma projeção remota precisa de campos permitidos explícitos e de uma imagem aprovada para jogadores.
3. **Vincular controle a um peão específico.** A propriedade da ficha identifica o jogador elegível. O Mestre concede controle separadamente, para um peão daquela sessão, e o servidor verifica se a concessão continua válida na hora de gravar.

A primeira entrega comporta uma campanha em nuvem, um encontro quadrado ativo por campanha, movimentação manual e visibilidade explicitamente concedida. Um encontro local pode continuar a ser jogado localmente ou ser associado a uma campanha pelo fluxo em nuvem já existente antes de abrir a Mesa Ao Vivo.

## B. Inventário do repositório

| Área | O que existe e pode ser reaproveitado | O que falta |
| --- | --- | --- |
| Mesa do Mestre e encontros | `GmWorkspace` carrega a mesa local ou conectada e `GmEncounterPanels` monta `GmMap`. `GmTable` contém sessões, encontros, protagonistas e relógios. `GmEncounter` inclui notas e preparação além do estado jogável. `patchGmEncounter` e o histórico operam sobre a cópia da Mesa. | Abertura e encerramento remotos, indicador de sessão, confirmação de visibilidade e um modo de gravação em nuvem compatível com movimentos externos. [GmWorkspace](../apps/web/src/sheet/GmWorkspace.tsx#L74) · [Modelo da Mesa](../packages/domain/src/gm-table.ts#L149) |
| Renderização e interação | `GmMap` consome o encontro completo e uma função de edição, com seleção por célula, arraste com prévia local, navegação, zoom e interação por teclado. `PublicMap` em `GmPresentation` oferece a referência de uma vista reduzida com pan e zoom. A publicação atual usa `BroadcastChannel` entre contextos compatíveis do mesmo navegador. | Extrair uma base de renderização com entrada tipada pela vista e capacidades da interação. Reaproveitar ícones, marcas, estilos, molduras e navegação. O navegador do jogador receberia apenas a vista reduzida, sem montar `GmMap` com um encontro fictício. [GmMap](../apps/web/src/sheet/GmMap.tsx#L78) · [GmPresentation](../apps/web/src/sheet/GmPresentation.tsx#L70) · [BroadcastChannel](https://developer.mozilla.org/en-US/docs/Web/API/Broadcast_Channel_API) |
| Grade, peões e corpos | `gm-grid` resolve a geometria quadrada e hexagonal. `gm-footprint` e `GmFootprintBody` definem células ocupadas, âncora e orientação. `gmMarkerFits` verifica se o corpo cabe no tabuleiro, e `gmTranslateMarkers` usa essa verificação ao mover. O modelo de formas do druida também altera o corpo. | Extrair a validação geométrica pura para uso no servidor, com a mesma resolução de forma e orientação da vista. `gmFitFootprint` é útil na colocação pelo Mestre e pode ajustar o corpo durante o encaixe. A movimentação remota precisa preservar a âncora e a orientação enviadas pela autoridade. [Grade](../packages/domain/src/gm-grid.ts) · [Corpos](../packages/domain/src/gm-footprint.ts) · [Geometria do mapa](../apps/web/src/sheet/gm-map-geometry.ts#L119) |
| Distância e alcance | `gm-path` tem cálculo de centro, destino, distâncias e alcance. A assistência tática do Mestre cruza deslocamento, terreno, participantes e recursos de movimento. A edição normal do Mestre registra deslocamento tático quando aplicável. | Reaproveitar distância geométrica para uma eventual régua. O MVP valida o corpo no destino. Mostrar alcance restante, trajetória válida ou alertas por obstáculos exigiria regras e poderia revelar peças ou terrenos ocultos. [Movimento](../packages/domain/src/gm-path.ts) · [Mapa do Mestre](../apps/web/src/sheet/GmMap.tsx#L227) |
| Áreas mágicas | `GmOverlay` e `GmMapArea` modelam e desenham aura, cone, linha, cubo, esfera e glifo. `projectGmScene` já extrai a geometria de áreas persistidas com `public === true` na grade quadrada. `DeliveryDiagram` ilustra a Forma de Entrega na ficha. | Publicar somente áreas persistidas e escolhidas pelo Mestre, usando a geometria do mapa. A ilustração da ficha e as prévias locais de alcance e de posicionamento continuam no fluxo original. [Modelo de áreas](../packages/domain/src/gm-table.ts#L42) · [Área do mapa](../apps/web/src/sheet/GmMapArea.tsx) · [Projeção](../packages/domain/src/gm-presentation.ts#L71) · [Diagrama de entrega](../apps/web/src/sheet/DeliveryDiagram.tsx) |
| Identidade e compartilhamento | `campaign_members` tem papéis `owner`, `gm` e `player`. A API associa uma ficha a seu proprietário na campanha e `read_campaign_heroes` devolve uma vista conforme o papel. O compartilhamento direto com um Mestre usa `hero_gm_sharing`. Importar essa ficha para a mesa deixa o UUID em `GmHero.cloudHeroId` na cópia do protagonista. | Resolver o UUID com as relações vigentes na sessão. `GmToken.heroId` e `enemyId` são vínculos locais ao encontro. Familiares, companheiros e invocações da ficha ficam em `play-creatures`, sem relação de propriedade com o peão de criatura do Mestre. O vínculo manual é o ponto inicial. [Associações](../packages/server/src/campaigns.ts#L305) · [Compartilhamento direto](../packages/server/src/heroes.ts#L220) · [Participantes](../apps/web/src/sheet/GmParticipants.tsx#L277) · [Criaturas da ficha](../packages/domain/src/play-creatures.ts) |
| Autenticação e API | `authenticate` resolve a conta Better Auth pelo cookie, verifica o estado da conta e aplica a proteção de origem nas mutações. `readAsAccount` usa a identidade resolvida pelo servidor sob RLS. A API encaminha mutações autorizadas para RPC com credenciais de serviço. `http.ts` tem validação de chaves, inteiros, UUID, limites de corpo e respostas privadas. Jogadores já podem ler o resumo permitido da campanha e fichas associadas, enquanto o roteador de campanhas restringe a Mesa e seus ativos. | Acrescentar operações de sessão e leitura restrita, com autorização por operação e dentro da transação do movimento. O papel na campanha e o acesso geral às ferramentas do Mestre são verificações distintas. [Autenticação](../packages/server/src/supabase.ts#L90) · [Identidade](../packages/server/src/identity.ts) · [Postgres](../packages/server/src/postgres.ts) · [HTTP](../packages/server/src/http.ts) · [Escopo da campanha](../packages/server/src/campaigns.ts#L349) |
| Persistência e arquivos | No Supabase, `campaign_encounters` tem estado JSONB identificado por campanha, sessão da Mesa e encontro. A API `save` envia `apply_campaign_mutation` com revisão, validação e idempotência. `connectCampaign` lê e gera alterações segmentadas. `GmWorkspace` espera 1,4 s para salvar e tem cache de rascunho em IndexedDB. A biblioteca local usa armazenamento do navegador. A API de imagens verifica conteúdo e metadados para originais e prévias em Storage privado. Há exportação e restauração versionadas da Mesa. | Manter a linha do encontro como fonte das posições e adicionar metadados de sessão, concessões e recibos de operação. Criar uma referência a um fundo aprovado e um caminho de leitura exclusivo para a sessão. Tratar restauração e importação enquanto houver sessão aberta. [Persistência](../supabase/migrations/202612060002_campaigns.sql) · [Gravação](../packages/server/src/campaigns.ts#L116) · [Restrições posteriores da RPC](../supabase/migrations/202612070014_campaign_record_ownership.sql#L28) · [Conexão em nuvem](../apps/web/src/cloud/campaign-desk.ts) · [Salvamento da Mesa](../apps/web/src/sheet/GmWorkspace.tsx#L268) · [Biblioteca local](../apps/web/src/storage/gm-map-library.ts) · [Imagens](../packages/server/src/assets.ts) · [Modelo e exportação](../packages/domain/src/gm-table.ts) |
| Implantação | Vite serve `apps/web/dist`. `/api/v1` é reescrito para `api/index.ts`, uma função que chama o roteador HTTP. O repositório especifica Node 24, região `fra1` e `maxDuration: 15`. O Vite local adapta as requisições HTTP ao mesmo roteador. | Polling e comandos HTTP cabem na topologia atual. SSE exigiria uma rota de streaming com cancelamento e testes no ambiente local. WebSocket teria de ganhar um ponto de upgrade ou um adaptador fora do handler atual. [Vercel](../vercel.json) · [Runtime](../package.json) · [Entrada da API](../api/index.ts) · [Vite](../apps/web/vite.config.ts) |

## C. Sincronização

A gravação de movimentos deve continuar como comando HTTP autenticado em todas as alternativas abaixo. Push, quando usado, pode transportar só um aviso para buscar a vista autorizada. A reconexão em qualquer transporte começa pela leitura da vista atual, com revalidação da conta, associação e sessão.

| Abordagem | Latência e carga esperadas | Operação, autenticação e recuperação |
| --- | --- | --- |
| **Polling periódico condicional** | A 2 s, atraso médio aproximado de 1 s e p95 de 1,9 s, mais rede e processamento. Sete abas em foco geram até 3,5 consultas/s por mesa em regime contínuo. A resposta sem alteração é pequena, com custo de invocação e autorização. | Compatível com o roteador, os cookies e os planos atuais dentro das respectivas cotas. Sem conexão dedicada. Pausar em segundo plano, consultar ao voltar, espaçar falhas e respeitar `Retry-After`. Recuperação por vista completa se a revisão mudou. [Page Visibility](https://developer.mozilla.org/en-US/docs/Web/API/Page_Visibility_API) |
| **Long polling** | A resposta pode chegar quase imediatamente se avisos entre instâncias estiverem disponíveis. Com esperas de 12 s, sete clientes ainda fazem cerca de 6.300 consultas em três horas de silêncio. Se cada espera sondar o Postgres internamente, a carga no banco pode se aproximar da do polling simples. | Reaproveita cookie e HTTP, mas mantém a função aberta. Precisa de timeout abaixo dos 15 s configurados, cancelamento e um mecanismo compartilhado de notificação para reduzir consultas ao banco. Reabre após cada evento, timeout ou interrupção móvel. O custo incremental depende de duração e memória provisionada. [Duração da função](https://vercel.com/docs/functions/configuring-functions/duration) |
| **Server-Sent Events** | Push unidirecional de baixa latência com publicação entre instâncias. Com a configuração atual, seriam pelo menos 720 aberturas por cliente em três horas se cada conexão durasse 15 s. Encurtar a janela para desligamento limpo eleva esse número. | A Vercel suporta streaming, e `EventSource` pode usar o cookie na mesma origem. Exige stream, cancelamento, sinais de alteração e reconexão em celulares e proxies. Ao retomar, consultar a vista, mesmo usando `Last-Event-ID`. O custo depende de memória, duração e do mecanismo de avisos. [Vercel Streaming](https://vercel.com/docs/functions/streaming-functions) · [EventSource](https://developer.mozilla.org/en-US/docs/Web/API/EventSource) |
| **WebSocket na Vercel** | Push bidirecional de baixa latência. O tráfego de leitura passa a acompanhar os eventos se houver pub/sub, e conexões prolongadas consomem recursos. Com a duração atual, sofre as mesmas reaberturas frequentes do SSE. | A Vercel documenta suporte nativo em todos os planos. A conexão acaba ao atingir a duração da função, pode voltar a outra instância e funciona com um servidor HTTP que trata upgrade. Exige autenticar handshake e origem, revogar acesso contínuo, publicar entre instâncias e recarregar a vista após reconectar. Manter conexões mais longas exigiria rever a configuração. [WebSockets na Vercel](https://vercel.com/docs/functions/websockets) |
| **Supabase Realtime Broadcast privado** | Push de baixa latência fora da função Vercel. Em uma mesa com 80 mudanças e três a sete clientes, aproximadamente 320–640 mensagens de envio e recebimento por sessão, mais conexão, reconexão e leituras autorizadas. | O cookie Better Auth atual requer integração com um JWT aceito pelo Realtime, de escopo curto e apenas para receber avisos. A política do canal fica em cache durante a conexão e é reavaliada ao renovar o token. Conservar a decisão de acesso na API e emitir somente invalidações sem dados secretos. Há dependência operacional dos canais Supabase. [Autorização](https://supabase.com/docs/guides/realtime/authorization) · [JWT](https://supabase.com/docs/guides/auth/jwts) · [Tarifas Realtime](https://supabase.com/docs/guides/realtime/pricing) |
| **WebSocket em mensageria externa** | Modelo equivalente de avisos por evento. Um serviço como Ably assume as conexões e a distribuição, com volume reduzido para uma mesa. | API continua validando comandos e leitura. Seria preciso emitir tokens por canal, tratar revogação e adicionar fornecedor, credenciais e observabilidade. Ably oferece Free para até 500 usuários ativos mensais e anuncia Pro a partir de US$ 29/mês para 1.000, com cobrança anual. O Supabase seria a primeira opção gerenciada se as métricas justificarem push. [Preços Ably](https://ably.com/pricing) |

`BroadcastChannel` continua adequado à apresentação local. WebRTC entre navegadores acrescentaria sinalização, travessia de rede e recuperação quando o Mestre cai, e o Postgres ainda precisaria ser a autoridade.

Para o piloto, usar um temporizador sem requisições sobrepostas, com pequena variação entre clientes. O autor recebe confirmação no próprio comando, e os demais veem a alteração no próximo ciclo. A API reautoriza inclusive a resposta sem alteração. Guardar o identificador opaco da vista na memória do cliente, enviar `If-None-Match` manualmente e responder com `304` quando a vista autorizada for igual, sempre com `Cache-Control: private, no-store`. O identificador representa somente a projeção daquele destinatário. Considerar 5 s quando a mesa está pausada ou se as métricas mostrarem pressão nas cotas. Com a aba suspensa no celular, retomar com consulta imediata ao voltar.

## D. Arquitetura proposta

### Uma autoridade para o encontro

Usar a linha atual de `campaign_encounters` com o identificador composto da campanha, sessão da Mesa e encontro. Um registro de Mesa Ao Vivo aponta para essa linha e guarda somente permissões, publicação e estado operacional. As posições aceitas ficam imediatamente no encontro, inclusive para exportação e reabertura depois do encerramento. Evitar um segundo encontro temporário com sincronização bidirecional, que exigiria reconciliar movimentos, remoções, restaurações e conflitos no fechamento.

```mermaid
flowchart LR
  GM["Mesa do Mestre"]
  P1["Jogador A · mapa restrito"]
  P2["Jogador B · mapa restrito"]

  subgraph SERVER["Fronteira de autorização · API Vercel"]
    AUTH["Better Auth · conta, papel e associação"]
    COMMAND["Comandos · validar, serializar e gravar"]
    VIEW["Projeção por destinatário · campos permitidos"]
  end

  subgraph DATA["Supabase · acesso do servidor"]
    ROOM["Sessão, concessões e recibos"]
    ENC["Encontro canônico · posições e revisão"]
    MAP["Prévia aprovada · Storage privado"]
  end

  GM -->|"Abrir, editar, mover, pausar, encerrar"| AUTH
  P1 -->|"POST movimento · GET periódico"| AUTH
  P2 -->|"POST movimento · GET periódico"| AUTH
  AUTH --> COMMAND
  AUTH --> VIEW
  COMMAND <-->|"Transação"| ENC
  COMMAND <--> ROOM
  VIEW --> ENC
  VIEW --> ROOM
  VIEW --> MAP
  VIEW -->|"Vista autorizada para o Mestre"| GM
  VIEW -->|"Mapa e capacidades de A"| P1
  VIEW -->|"Mapa e capacidades de B"| P2
```

### Concorrência e confirmação

1. Receber o identificador da sessão, o identificador opaco do peão, a célula de destino, as versões esperadas do peão e da geometria e um identificador de tentativa. Rejeitar campos extras e coordenadas que deixem de ser inteiros finitos limitados. Somente o servidor resolve a posição de partida, o corpo e a orientação atuais.
2. Em transação, usar a mesma ordem de bloqueio por campanha da gravação existente. Revalidar campanha, operador, sessão, associação, concessão e autorização do peão. Mudanças que afetam a autorização devem se serializar com movimentos ou garantir verificação transacional equivalente. Validar o escopo do peão antes de consultar um recibo. Uma repetição autorizada do mesmo pedido devolve a confirmação registrada. Mudança de conteúdo com o mesmo identificador é conflito.
3. Checar versões, destino e presença de todas as células ocupadas dentro do tabuleiro. Dois movimentos para peões distintos podem ser aceitos a partir da mesma vista se versões de seus peões e geometria ainda valerem. Para o mesmo peão, prevalece a primeira gravação. Alterações na geometria, remoção, transformação ou rotação invalidam a tentativa baseada na vista antiga. A resposta `409` indica recarregar e escolher o destino novamente.
4. Atualizar posição, recibo e revisões na mesma transação. Incrementar também a revisão da campanha, para que o salvamento antigo jamais trate o encontro modificado como sua base atual. Retornar ao autor o estado da confirmação. Os demais clientes atualizam pela projeção.
5. O Mestre pode reposicionar qualquer peão com comando explícito. Um reposicionamento que veio de uma operação baseada em dados antigos precisa ser reaplicado sobre a posição atual de forma explícita. Os comandos do Mestre mantêm a assistência tática normal quando aplicável. O movimento do jogador grava a âncora do peão, sem consumir deslocamento tático, alterar turno ou interpretar condições.

O salvamento agrupado da Mesa é a dependência crítica. Antes de abrir, gravar o rascunho e confirmar a mesma revisão ativa. Durante a sessão, um operador edita o encontro. As gravações antigas precisam ser bloqueadas no servidor para o encontro ao vivo, ou encaminhadas pelo mesmo caminho de revisão. Preservar os controles do Mestre com alterações condicionais e reconciliação de campos independentes. Exemplo: mudar a cor de um peão após um jogador movê-lo preserva a posição nova. Uma restauração, importação, remoção do encontro ou mudança estrutural deve passar pela revisão vigente e pela política de encerramento. Desfazer gestos do Mestre em sessão só é seguro como nova operação condicionada aos campos atuais. O histórico local e o rascunho recuperado permanecem disponíveis, com tratamento explícito de conflitos ao reabrir.

### Publicação e escopo

| Compartimento | Conteúdo |
| --- | --- |
| Encontro autoritativo | Estado completo já persistido, incluindo preparação, notas, personagens, criaturas, ações e terreno. Posições, orientação, corpos e overlays persistidos vêm daqui. |
| Metadados privados da sessão | Identidade do encontro, operador, estado, intervalo de presença, aprovações de mapa e peões, concessões, revisões e recibos temporários. |
| Projeção do jogador | Título público escolhido, estado da sala, grade, escala e alinhamento, referência da prévia aprovada, peões publicados com identificador opaco, posição, corpo, orientação, aparência e rótulo público opcional. Mostrar a capacidade de mover apenas para quem a possui. Acrescentar geometria e cor das áreas persistidas explicitamente públicas. |
| Privado do Mestre | Peões ocultos, nomes reais que revelem identidade, terreno oculto e dados de preparação, notas, estatísticas, PV, outras fichas e recursos, condições, relógios e metadados administrativos. Os objetos correspondentes ficam fora da serialização pública. |
| Local de cada navegador | Pan, zoom, seleção, foco, gesto em andamento, prévia do destino e aviso de conectividade. |

O padrão remoto exige confirmar a lista de peões e o fundo ao abrir a sessão. `gmMarkerIsPublic` hoje considera visíveis protagonistas e inimigos na ausência de configuração, e `projectGmScene` pode publicar PV e condições de inimigos. A apresentação local pode sugerir a lista que o Mestre revisará. Novos inimigos e objetos entram ocultos por padrão. Na primeira etapa, as pessoas autorizadas compartilham a mesma visibilidade da cena e recebem capacidades individuais. A estrutura da projeção permite acrescentar visibilidade por jogador depois, caso necessária. [Visibilidade atual](../packages/domain/src/gm-table.ts#L132) · [Projeção atual](../packages/domain/src/gm-presentation.ts#L63)

**O mapa é dado sensível.** A prévia existente é derivada do original e pode carregar rótulos, caminhos secretos e outros elementos do próprio desenho. Oferecer grade vazia, prévia explicitamente aprovada ou uma imagem para jogadores com o mesmo enquadramento e transformação. Servir somente a prévia selecionada por um caminho da mesma origem que consulta a autorização atual. Usar Storage privado, tamanho limitado e o modo privado sem cache compartilhado. URLs assinadas curtas são uma alternativa posterior com janela residual de acesso. Despublicar bloqueia acessos futuros. Uma imagem já exibida pode ter sido salva pelo destinatário. [API de imagens](../packages/server/src/assets.ts) · [Pré-visualização](../apps/web/src/sheet/gm-map-preview.ts)

### Controle e prática de mesa

- **Personagem.** O Mestre escolhe o peão publicado e concede controle a uma conta membro da campanha. O servidor confirma `token.heroId → GmHero.cloudHeroId → ficha ativa, associação vigente e proprietário atual`. Vários peões ligados à mesma ficha ainda exigem concessões individuais. Uma ficha compartilhada diretamente com um Mestre pode ajudar a localizar e inserir o personagem. A autorização da Mesa Ao Vivo deriva da associação à campanha e da concessão. Se a associação perder validade, o peão perde o controle. Se apenas o compartilhamento direto for revogado, o controle derivado de uma associação independente segue a política a aprovar na seção H.
- **Criatura.** O Mestre pode conceder controle sobre um peão visível já colocado a uma conta associada a um herói válido da campanha. O mesmo fluxo cobre familiar, companheiro, invocação e outra criatura. O vínculo manual termina ao remover o peão, revogar a associação ou encerrar a sessão. A sincronização de fichas de criatura, PV, Concentração e duração permanece fora desta etapa.
- **Seleção e deslocamento.** Selecionar peão e tocar ou clicar na célula de destino é o fluxo principal. A prévia usa a mesma conversão de célula em âncora em desktop, toque e teclado. Um arraste pode emitir o mesmo comando ao soltar, após a validação do gesto com pan. Durante o pedido, indicar movimento pendente e preservar a última posição confirmada. O participante escolhe o destino e o Mestre arbitra se a jogada é legal. Permitir sobreposição no piloto evita que uma rejeição denuncie um peão invisível. Os únicos bloqueios espaciais do jogador são destino inválido e corpo fora da grade.
- **Visibilidade.** Revogar acesso bloqueia leitura e movimento subsequentes. Ocultar ou apagar um peão remove o controle imediatamente no servidor e no próximo refresh dos clientes. A pausa global suspende todos os jogadores. Uma pausa individual pode suspender todos os peões de uma conta sem apagar as concessões. A geração do peão, ou um identificador que dure por toda sua existência na sessão, impede que um ID numérico reaproveitado por `nextGmId` herde uma permissão. [Numeração dos peões](../packages/domain/src/gm-table.ts#L184)

## E. Fluxos e wireframes

**Mestre no desktop ou mobile.** A entrada fica no cabeçalho do encontro. A abertura revisa convidados elegíveis, fundo e visibilidade. Depois o Mestre volta ao mesmo mapa com a barra de sessão. Em telas estreitas, a barra se resume a estado e menu. Os controles existentes de mapa, preparação e combate continuam na Mesa do Mestre.

```text
Mesa do Mestre › Campanha › Encontro                [Abrir Mesa Ao Vivo]

Abrir Mesa Ao Vivo
[ Fundo para jogadores: Grade / Prévia aprovada / Outra imagem ]
[ Revisar peões e áreas visíveis ]   [ Prévia do jogador ]
[ Contas da campanha e peões que podem mover           ]
[ Abrir com movimento pausado ]

Encontro                                        ● Mesa Ao Vivo
[ Copiar link ] [ Pessoas e visibilidade ] [ Liberar movimento ] [ Encerrar ]
┌───────────────────────────────┬───────────────────────────────────┐
│ Mapa e controles do Mestre    │ Participantes e painéis atuais    │
└───────────────────────────────┴───────────────────────────────────┘
```

**Jogador no desktop.** A vista tem cabeçalho breve, mapa amplo e controles de zoom. Um seletor pequeno aparece quando há vários peões próprios. O destino escolhido ocupa o mapa. O nome da ficha funciona como acesso de retorno.

```text
[← Ficha de Lia]         Câmara das Marés          ● Conectado
                         Movimento liberado

┌──────────────────────────────────────────────────────────────┐
│                                                              │
│  [Lia selecionada]    [Familiar]        [Peões publicados]   │
│                  [célula do destino]                         │
│                                        [−] [+] [Centralizar] │
└──────────────────────────────────────────────────────────────┘
[ Peão: Lia ▾ ]                        Escolha uma célula para mover
```

**Jogador no celular.** Mapa ocupa o espaço livre, com pinça e pan. O rodapé traz peão e instrução ou estado do movimento. Um gesto de pan tem prioridade sobre o toque de destino. Texto e ícone sinalizam conexão, autorização e erro mesmo em temas com contraste diferente.

```text
┌──────────────────────────┐
│ [← Ficha]  Câmara        │
│ ● Reconectando           │
│ ┌──────────────────────┐ │
│ │      Mapa            │ │
│ │  Lia    Familiar     │ │
│ │             [−][+]   │ │
│ └──────────────────────┘ │
│ [Peão: Lia ▾]            │
│ Movimento pausado        │
└──────────────────────────┘
```

| Entrada | Benefício | Custo e proposta |
| --- | --- | --- |
| A · Ação contextual na ficha | O dono retorna direto à ficha que participa, e a descoberta acontece no modo Jogar. | Requer uma consulta estreita de participação ativa e atalho para a mesma rota. Útil quando houver mais de uma associação. Evitar carregar o mapa ou sondar continuamente quando o usuário só está na ficha. |
| B · Link para a vista dedicada | Funciona para chegada tardia, troca de dispositivo e convite durante a partida. A vista dedicada ocupa melhor desktop e mobile. | Implementar primeiro. O link carrega apenas a identidade opaca da sessão. Após login, o servidor ainda exige vínculo à campanha. Oferecer retorno à ficha, se houver. Uma conta participante sem peão pode observar pela mesma rota. |

## F. Modelo e operações propostos

Os nomes abaixo descrevem contratos conceituais. Metadados que precisam ser transacionais ficam próximos do encontro no Postgres. Os campos da jornada remota ficam fora de fichas, arquivos locais e backups portáteis.

| Registro | Conteúdo mínimo |
| --- | --- |
| Sessão ao vivo | Identificador opaco, referência ao encontro, conta do Mestre operador, estado, permissão global, tempos de abertura/encerramento e presença, referências de publicação. Uma sessão ativa por campanha no piloto. |
| Publicação e concessão | Peão e geração na sessão, marca explícita de visibilidade, conta autorizada, associação que sustenta o direito, versão do peão e estado da permissão. Associar a pausa individual à conta ou a seus peões na sessão, sem reaproveitar papéis de iniciativa. Participantes podem ler a cena enquanto conservarem acesso, mesmo sem concessão de movimento. A lista de aprovações de peões pode existir independentemente das concessões. |
| Geometria e revisões | A grade e os atributos espaciais nascem do encontro. Uma versão de geometria ou equivalente invalida comandos baseados em dimensões antigas. Cada peão tem versão ou equivalente. A revisão da campanha protege a gravação antiga. O identificador de projeção depende das mudanças públicas e do destinatário. |
| Recibo de operação | Sessão, conta, identificador do pedido, impressão do conteúdo e resultado mínimo da gravação. Retenção curta e limitada, suficiente para repetir um pedido quando a resposta se perde. Reaproveitar a estratégia de `campaign_mutations` ou um recibo dedicado conforme o escopo. [Idempotência atual](../supabase/migrations/202612060002_campaigns.sql) |

| Operação proposta | Autorização e resultado |
| --- | --- |
| `POST /campaigns/{campaignId}/live` | Mestre habilitado, papel permitido, encontro em nuvem salvo, revisão válida e uma sessão ativa por campanha. Inicia pausada e retorna o identificador da sessão. |
| `GET /live/{id}` | Conta ativa e membro da campanha, sessão válida. Retorna projeção, capacidades e `ETag` do destinatário. O cliente do Mestre usa o canal já autorizado de dados da Mesa para os detalhes privados. Usar resposta genérica de indisponibilidade onde confirmar a existência da sessão revelaria informação. |
| `GET /live/{id}/map` | Mesma autorização da vista, referência aprovada vigente e acesso somente à prévia publicada. O endereço da vista muda quando a imagem publicada mudar. |
| `POST /live/{id}/moves` | Membro e concessão vigentes, movimento liberado, peão visível, versões e destino válidos. A conta que opera como Mestre pode usar reposicionamento autorizado mesmo quando jogadores estão pausados. Retorna confirmação com posição e versão aplicáveis ao destinatário. |
| `PATCH /live/{id}` | Mestre operador habilitado. Atualiza pausa, publicação, concessões, presença ou encerramento com comandos estreitos e versionados. Limites de corpo e requisições conforme as operações. Cada ação de administração tem validação própria. |
| `GET /heroes/{heroId}/live` | Possível consulta do atalho na ficha. Exige propriedade e participação vigente e retorna somente o necessário para abrir a rota dedicada. Pode ficar fora da primeira fatia. |

### Ciclo da sessão e recuperação

```mermaid
stateDiagram-v2
  [*] --> Ausente
  Ausente --> Pausada: Mestre abre encontro salvo
  Pausada --> Liberada: Mestre libera movimento
  Liberada --> Pausada: Mestre pausa ou perde presença
  Pausada --> Encerrada: Mestre encerra ou expira
  Liberada --> Encerrada: Mestre encerra
  Encerrada --> [*]
```

- **Entrada e chegada tardia.** Link pela campanha, login existente e consulta de cena atual. Associação vigente acrescenta a opção de mover se houver concessão. Link encaminhado a outra conta continua sujeito ao mesmo controle, sem expor o mapa previamente.
- **Mestre sem conexão.** Como parâmetros iniciais, renovar presença a cada 15 s enquanto o Mestre opera e suspender os movimentos dos jogadores após 60 s sem presença. Verificar a expiração dentro de cada leitura e gravação. Uma perda breve pode deixar o movimento disponível por até essa janela, com gravações persistidas normalmente. Na retomada, atualizar a visão do Mestre e pedir liberação explícita se tiver ocorrido pausa. Encerrar depois de 8 h sem renovação, sem depender de um agendador para bloquear uma sala vencida. Eventual limpeza usa a política de retenção do backend.
- **Jogador atualiza a aba, volta da suspensão ou perde a conexão.** Buscar a projeção atual antes de voltar a mover. Evitar fila offline. Se perder apenas a resposta de uma operação, reenviar o mesmo identificador dentro da janela de confirmação enquanto a sessão ainda aceitar a tentativa, ou voltar à vista atual. Se o servidor já gravou, todos veem a posição correta. Observar o encontro pausado segue permitido para membros.
- **Mesa ou ficha muda.** Remover membro bloqueia leituras, ativos e movimentos. Arquivar, transferir ou desassociar uma ficha invalida seus controles. Ocultar ou remover peão invalida sua concessão. Trocar de encontro encerra explicitamente a sessão anterior e abre outra, preservando as posições finais do encontro anterior. Se houver troca concorrente de grade ou restauração autorizada, comandos baseados na geometria velha falham de forma recuperável.
- **Sessão encerrada.** Confirmação transacional com o estado canônico intacto e permissões extintas. O link antigo devolve o estado final de acesso permitido sem entregar a cena. Abrir outro encontro ou reabrir o mesmo gera nova identidade de sessão, com revisão das permissões.
- **Limites operacionais.** Cotas pequenas por conta e sessão para leitura e gravação, corpo de comando pequeno e validação estrita. `429` pede espera, e identificadores opacos do peão e da sessão nunca substituem autorização. Registrar latência, taxa de erros e conflitos sem guardar imagem, notas, cookies ou dados de ficha. Verificar respostas condicionais, mapas e URLs de acesso pela mesma política.


## G. Etapas propostas e verificação

Estimativas em dias úteis de desenvolvimento para uma pessoa familiarizada com a base, com revisão e correções nas etapas. Cada entrega pode ser validada com sessões de teste isoladas.

| Etapa | Reuso e trabalho novo | Esforço e dependências | Critério de verificação |
| --- | --- | --- | --- |
| 1 · Sessão e projeção somente leitura | Reusar Better Auth, campanhas, associação, Storage privado e conceitos da apresentação. Adicionar identidade da sessão, política de acesso, publicação explícita e leitura da cena e do fundo. A primeira tela pode começar em grade vazia, com a imagem aprovada entrando antes do piloto. | **3–4 dias, médio a alto.** Depende da política de acesso e de publicação. Risco de vazamento em imagens, DTO, cache ou URLs. | Duas contas membros leem a cena correta, outra conta e uma conta revogada falham. Asserções na resposta HTTP cobrem presença dos campos legítimos, ausência de segredos e acesso cruzado a imagens. |
| 2 · Movimentação autoritativa e edição do Mestre | Reusar RPC, revisão da campanha, idempotência e geometria pura. Adicionar concessões, versões, transação de movimento e coordenação com o caminho de edição do Mestre. | **4–6 dias, alto.** Depende da etapa 1. Riscos de sobrescrita por salvamento tardio, reaproveitamento de IDs e inconsistência de histórico. | Movimentos simultâneos em peões distintos persistem. Duas gravações do mesmo peão conflitam. Pausa, remoção, ajuste de corpo, revogação, repetição e gravação legada são testadas no banco e na API. |
| 3 · Interação e transporte no navegador | Reusar aparência, footprints, grade, pan e zoom. Extrair a superfície comum, implementar destino por clique/toque/teclado, estados de conexão, polling, link autenticado e retorno à ficha. | **3–5 dias, médio a alto.** A parte visual pode avançar após o contrato da etapa 1, e o teste completo depende da etapa 2. Riscos de regressão na Mesa e de ambiguidade no toque. | Três contextos independentes veem o mesmo movimento. Verificar seleção por teclado, toque, pinça, foco, leitores de tela para status e temas suportados. Desconectar um jogador e comparar a cena ao retornar. |
| 4 · Criaturas atribuídas, áreas públicas e piloto | Reutilizar o mesmo mecanismo de concessão para um peão de criatura e a geometria de `GmOverlay` para áreas persistidas públicas. Finalizar controles de pausa, presença, encerramento, métricas e arquivo. | **2–3 dias, médio.** Depende das etapas 1–3. Publicar área é uma extensão visual pequena com teste de confidencialidade. Vincular automaticamente criaturas da ficha exigiria uma etapa independente. | Familiar, companheiro ou invocação escolhido pelo Mestre usa o mesmo controle, inclusive revogação. Um overlay público aparece com alinhamento correto e o secreto fica fora da resposta. Encerrar e reabrir o encontro preserva as posições, com liberação revisada. |
| 5 · Compatibilidade, carga e correções | Reusar testes de mesa local, nuvem, arquivos e autenticação. Medir a consulta com uma mesa de até sete clientes e o custo por sessão. | **2–4 dias, médio.** Depende das anteriores. Riscos de conflito de rede móvel, perda de rascunho e custo de leitura do estado integral. | Rodar os fluxos existentes, medir p95 das vistas, erros, operações concorrentes e egress. Confirmar que restauração, arquivos e ficha local funcionam com e sem sessão em nuvem. |

### Camadas de teste

- **Domínio.** Estender a cobertura de grade e corpos para destinos válidos, limites, orientação e formas do druida. Cobrir tabela de visibilidade com campos públicos esperados e ausência dos outros. Testar ciclo, autorização e expiração com relógio controlado. Reusar os casos de [geometria](../tests/gm-map-geometry.test.ts), [corpos](../tests/gm-footprint.test.ts), [movimento](../tests/gm-path.test.ts) e [projeção](../tests/gm-presentation.test.ts). Os testes de [assistência tática](../tests/gm-tactical-assistance.test.ts) protegem o comportamento original do Mestre.
- **Integração.** Em banco isolado com contas distintas, testar papéis, contas desativadas, link externo, propriedade alterada ou associação revogada, fundos de outra campanha, coordenadas e corpos malformados, pedidos duplicados, revisão vencida, concorrência, pausa e encerramento. Verificar que movimentos negados não deixam gravações na cena, que mudanças em peões distintos não se perdem e que o salvamento antigo não desfaz um movimento confirmado. Cobrir a autorização de respostas condicionais e a perda de confirmação. Reusar fixtures e camadas de [campanha](../tests/integration/campaign-database.test.ts), [Better Auth](../tests/integration/better-auth.test.ts) e [transferência](../tests/integration/campaign-transfer.test.ts).
- **Navegador.** Três fluxos representativos são suficientes. Primeiro, Mestre abre e dois jogadores entram, um move um peão próprio e os demais observam, com UI sem ação para peão alheio e negativa verificada na API. Segundo, Mestre reposiciona, pausa, oculta ou revoga um peão e encerra, com resultado visível nos clientes. Terceiro, mobile reconecta após perder a resposta de um movimento ou trocar de aba, e o encontro permanece no último estado aceito. Aproveitar os contextos isolados de [ensaio de campanha](../tests/e2e/campaign-rehearsal.spec.ts) e [biblioteca em nuvem](../tests/e2e/cloud-library.spec.ts), os fluxos de [apresentação](../tests/e2e/gm-presentation.spec.ts) e [ferramentas de mapa](../tests/e2e/gm-map-tools.spec.ts), e os de [imagens de campanha](../tests/e2e/gm-assets.spec.ts). A matriz de validações fica nas camadas rápidas.

### Compatibilidade e limites da entrega

Fichas e encontros preexistentes funcionam sem sessão. A ativação é explícita em encontros em nuvem. A Mesa local mantém o navegador como autoridade local, e a apresentação local continua usando seu próprio canal. O atalho da ficha pode ser entregue após o fluxo por link, usando a propriedade de ficha existente. Os contratos atuais de jogador permanecem com acesso limitado e os contratos novos são aditivos, com a coordenação de gravações habilitada apenas para o encontro aberto. Arquivos exportam o mapa e as posições canônicas pela política atual de acesso do Mestre. Identidades, concessões, recibos e presença da sessão são efêmeros e ficam fora dos arquivos. Importar cria ou restaura a Mesa sem restaurar o acesso remoto. O Vite local continua exercitando a mesma API HTTP e o primeiro transporte cabe na configuração atual de produção.

Ficam fora do MVP chat, voz, vídeo, comandos contínuos, edição colaborativa do mapa e sincronização de dados de rolagem além da já existente. Iniciativa automática, economia de ações, avanço de turno, ataques, dano, resistências, reações e comportamento inimigo seguem sob controle da mesa. Também ficam para fora exploração automática, iluminação, névoa, linha de visão, física, trajetória automática, colisão complexa, colocação de áreas por jogadores, identificação de alvos e aplicação de efeitos. Um overlay compartilhado é um desenho do Mestre no mapa.

## H. Decisões do proprietário

| Decisão | Recomendação inicial | Alternativa e consequência |
| --- | --- | --- |
| Cobertura de campanha e grade | Encontro em nuvem, grade quadrada e uma sessão ativa por campanha. | Incluir hexagonal amplia testes de encaixe, interação e overlays. Mesa local como autoridade remota exigiria outra infraestrutura e recuperação. |
| Quem abre e edita | Usuário habilitado para a Mesa com papel apropriado na campanha. Um operador por sessão mantém a autoridade editorial. | Promover outro Mestre quando o operador cair exigiria transferência explícita e decisão sobre rascunhos. Permitir edição concorrente desde o início aumenta a complexidade de mesclagem. |
| Quem pode entrar | Conta ativa e membro preexistente. Membros autorizados sem peão observam. Link sem poder de concessão. | Restringir a lista de espectadores à seleção explícita do Mestre reduz visibilidade, mas acrescenta gestão prévia. Convidado externo exigiria nova política de identidade e revogação. |
| Qual vínculo sustenta o controle | Associação ativa do herói à campanha e concessão específica para o peão. Compartilhamento direto serve para descobrir a ficha. Revogar a associação bloqueia o controle e remover o membro bloqueia a sessão. | Tornar a revogação de compartilhamento direto também invalidante, ou aceitar compartilhamento direto como base de controle. Cada caso pede política explícita para participantes já associados à campanha. |
| Quais criaturas podem ser movidas | Concessão manual por peão publicado a participante associado a um herói. | Adiar criaturas economiza uma extensão pequena de UI e verificação. Vincular automaticamente a invocações da ficha exige identidade e ciclo de vida compartilhados. |
| Visibilidade de peões e informações | Revisão explícita ao abrir, ocultação por padrão de novos peões, estado visual comum e permissões individuais. Rótulos públicos opcionais. | Preservar padrões da apresentação reduz cliques e eleva o risco de publicar inimigos. Vistas individuais, PV e condições públicas exigem critérios de divulgação próprios. |
| Publicação do fundo e áreas | Confirmar cada fundo publicado ou usar grade vazia. Aceitar imagem separada alinhada. Incluir áreas persistidas e públicas no piloto se os testes de projeção passarem. | Adiar fundos personalizados ou áreas reduz alcance e custo de entrega. URL assinada facilita download direto, com janela de acesso após revogação. |
| Validação de deslocamento | Âncora inteira e corpo completo na grade, sem colisão. Clicar/tocar no destino com teclado e opção de arraste se a interação ficar estável. Movimento de jogador altera posição. | Aplicar colisão ou desconto tático exigiria decidir como tratar obstáculos ocultos, condições, trajeto e turnos. |
| Concorrência do Mestre | Controle por revisão do peão e geometria, operador único, edição compatível em campos independentes e reposicionamento explícito. Arquivo, troca de encontro ou restauração destrutiva passam por encerramento ou pelo caminho transacional aprovado. | CAS de toda a cena é menor inicialmente, com rejeições adicionais de comandos independentes. Cópia temporária do encontro aumenta risco na reconciliação com a Mesa. |
| Pausa e recuperação | Abrir pausada, com controle global e individual. Presença 15 s, pausa em 60 s, expiração após 8 h sem presença, retomada explícita. | Continuar movimentos enquanto o Mestre está fora ou encerrar de imediato muda a expectativa de supervisão. Os tempos podem ser ajustados com dados do piloto. |
| Navegação | Link para a vista separada com retorno à ficha. Atalho contextual na ficha em etapa posterior. | Entregar ambos juntos melhora descoberta e adiciona trabalho de autorização e UX. |
| Transporte e gasto | Polling HTTP a 2 s no piloto. Aceitar testes com 5 s se o custo da consulta pedir. Medir atraso, falhas, CPU e volume antes de autorizar push ou upgrade. | Supabase Realtime reduz polling quando houver demanda, com custo adicional de autenticação, recuperação e operação de canais. |
| Uso, retenção e implantação | Piloto para uma mesa em primeira instância. Métricas agregadas e recibos de curta duração. Preservar os contratos atuais até os testes da Mesa e da ficha passarem. | Mais mesas, histórico de todos os movimentos ou suporte operacional contínuo exigem metas e estimativas separadas. |

## I. Escopo, consumo e custo

### Premissas e cálculo

Cenário de trabalho, sem medição de produção. Três horas por sessão, de três a sete clientes contando o Mestre, todos em primeiro plano. Até 80 alterações de cena, permissões e peões. Cada cliente poderia receber 81 vistas de 10 KiB, incluindo a abertura, e uma prévia de 450 KiB. Resposta condicional sem mudança com aproximadamente 0,6 KiB em rede. Estimativa adiciona 80 comandos, 720 sinais de presença do Mestre, um download de imagem por cliente e 0,6 KiB por resposta curta de escrita. Para uma operação real, somar tráfego de login, operações da ficha, diretório, chegada tardia, atualizações de fundo e tentativas após falha. Isso é tráfego aproximado da API para os clientes, sem representar egress Postgres/Storage, compressão efetiva ou cobrança final.

| Clientes (inclui Mestre) | Intervalo | Leituras por sessão | Requisições por sessão | Tráfego por sessão | Em 8 sessões/mês |
| --- | --- | ---: | ---: | ---: | ---: |
| 3 | 2 s | 16.200 | 17.003 | 13,5 MiB | 136.024 requisições · 108 MiB |
| 5 | 2 s | 27.000 | 27.805 | 22,2 MiB | 222.440 requisições · 178 MiB |
| 7 | 2 s | 37.800 | 38.607 | 30,9 MiB | 308.856 requisições · 247 MiB |
| 7 | 5 s | 15.120 | 15.927 | 17,6 MiB | 127.416 requisições · 141 MiB |

A 2 s, uma mesa cheia gera até 3,5 leituras HTTP/s, mais comandos e presença. Uma consulta condicional ainda precisa validar sessão e vínculo no servidor. Se a implementação usar de duas a três consultas por leitura, isso equivale a cerca de 7 a 10,5 consultas/s durante a mesa. Medir consultas de conta, revisão, autorização e materialização da projeção separadamente. Evitar manter conexão de banco reservada por jogador. O heartbeat atualiza presença da sala, sem regravar o encontro ou incrementar sua revisão a cada renovação. Se todas as 308.856 requisições mensais consumissem 10–40 ms de CPU ativa cada, seriam 0,86–3,43 CPU-h só para essa mesa. O tempo efetivo por chamada depende do projeto, além do tráfego já usado pelo Codex.

### Fatos de hospedagem e hipótese de despesa

- **Vercel.** Hobby lista 1 milhão de invocações, 4 CPU-h, 360 GB-h de memória provisionada, 100 GB de transferência de saída e 10 GB de transferência de origem incluídos. Pro começa em US$ 20/mês com US$ 20 em crédito de uso, sujeito a consumo e condições do plano. Ficar abaixo da cota de invocações no cenário acima ainda exige medir CPU, memória, origem e uso acumulado. Um plano compatível com o uso final é decisão separada do transporte. [Hobby](https://vercel.com/docs/plans/hobby) · [Preços Vercel](https://vercel.com/pricing)
- **Supabase.** Free publica 500 MB de banco, 1 GB de arquivos, 5 GB de egress sem cache e 5 GB de egress em cache. Pode pausar depois de uma semana de inatividade. Pro parte de US$ 25/mês. Realtime Free inclui 200 conexões simultâneas e 2 milhões de mensagens por mês. Pro inclui 500 conexões de pico na franquia de cobrança e 5 milhões de mensagens por mês, com excedentes publicados de US$ 10 por lote de 1.000 conexões de pico e US$ 2,50 por lote de 1 milhão de mensagens. O teto técnico de conexões é distinto da franquia incluída. [Supabase](https://supabase.com/pricing) · [Limites Realtime](https://supabase.com/docs/guides/realtime/limits) · [Tarifas Realtime](https://supabase.com/docs/guides/realtime/pricing)
- **Estimativa para o piloto.** Pode custar US$ 0 adicionais por mês nos serviços existentes se as cotas aguentarem a carga total. Isso depende do consumo real da aplicação e só pode ser confirmado com as métricas das contas. Se ambos os planos pagos de entrada forem necessários, a referência é US$ 45/mês para Vercel Pro e Supabase Pro, antes de impostos e excedentes. A despesa incremental depende dos planos já contratados. A arquitetura proposta independe de mensageria paga. [Preços Vercel](https://vercel.com/pricing) · [Preços Supabase](https://supabase.com/pricing)

**Esforço total estimado de 14–22 dias úteis.** A maior incerteza é coordenar a gravação da Mesa do Mestre com os movimentos externos sem perder edições locais. Os custos operacionais recorrentes se concentram em medir consultas, cotas e recuperação de rede. Para decidir após o piloto, observar p95 de propagação de até 3 s com polling de 2 s em condições normais, zero gravações indevidas nos testes concorrentes e de autorização, e folga verificada nas cotas somando o tráfego atual. Se o atraso ou a carga forem inconvenientes, medir primeiro a diferença entre 2 s e 5 s. Considerar avisos via Realtime apenas quando houver uma necessidade concreta de entrega mais rápida com menos leituras ociosas.
