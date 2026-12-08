# Evolução autônoma do mundo da Mesa Solo

## Decisão em estudo

O menor piloto que acrescenta autonomia de fato usa relógios de objetivo para poucos atores, apurados em uma cadência semanal do calendário da campanha. Cada relógio precisa de um alvo válido, uma consequência executável e um meio de o jogador descobrir o que está acontecendo. Prazos publicados de Icemark seguem o instante correspondente. Combate, movimento, testes e progressão continuam regidos por Vagabond.

Esta é uma proposta de Fase B. A [auditoria da Fase A](icemark-world-persistence.md) continua em andamento. Suas lacunas de persistência e cartografia são dependências explícitas do piloto.

## O que muda no mundo

| Conceito | Pergunta | Exemplo |
|---|---|---|
| Persistência | A próxima visita encontra o mesmo estado já estabelecido? | O inimigo nomeado derrotado permanece no histórico e sai da seleção. |
| Reação | Uma ação já jogada altera o mundo? | Retirar-se deixa o adversário vivo e preserva sua identidade. |
| Consequência programada | Um gatilho conhecido foi alcançado? | A companhia continua na fortaleza quando chega o dia dos reforços. |
| Evolução autônoma | Um ator avança um objetivo concreto enquanto a companhia está ocupada em outro lugar? | Um posto de bandidos cresce ao longo de duas semanas e passa a afetar um trecho da estrada. |

O aplicativo guarda lugares visitados, dungeons simples e seus registros táticos, contratos com etapas, alguns efeitos de clima e reforços das fortalezas. A Mesa do Mestre possui fichas de inimigos e NPCs. A Mesa Solo ganhou registros com identidade no fronte e fichas vinculadas para aliados. O mapa posiciona e conecta hexágonos de Icemark, com classificação de terrenos e fronteiras restrita a controles verificados. Uma rede de atores com objetivos, recursos, precedências e visibilidade é trabalho novo. Rotinas diárias para a população inteira, relações numéricas universais e uma economia simulada seriam expansão de escopo.

## Mecânicas publicadas e o que aproveitar

| Sistema e procedimento | Entradas e saídas | Juízo humano e automação | Uso possível e custo |
|---|---|---|---|
| Mythic GME 2e, Destino, eventos e significados | Pergunta, probabilidade, Fator de Caos, contexto, personagens e linhas narrativas. Produz uma resposta, foco e termos para interpretação. | Os sorteios são reproduzíveis. Interpretar a pergunta e converter palavras em ficção são passos humanos. | Listas contextuais podem inspirar a seleção de evidências. Converter diretamente os termos em mutações exigiria autoria ou avaliação de cada consequência. [Word Mill Games](https://www.wordmillgames.com/page/mythic-gme.html) |
| Worlds Without Number, turnos de facção | Facções, objetivo atual, dados, ativos, recursos e escolhas do mestre geram ações e mudanças na campanha. | Os dados e custos são automatizáveis. A escolha de ação, a relevância dos ativos e o efeito ficcional pedem decisão. | Aproveitar o conceito de objetivo com ativos localizados. O subsistema inteiro acrescentaria economia, ações e combate entre facções. [Edição gratuita de Sine Nomine](https://www.drivethrurpg.com/en/product/348809/worlds-without-number-free-edition) · [Capítulo de turnos](https://tesera.ru/images/items/2287261/worldswithoutnumber-free.pdf#page=327) |
| Stars Without Number Revised, objetivos de facção | Atributos, ativos, tesouraria, alcance e objetivos geram aquisições, deslocamentos, conflitos e recompensas no turno. | A contabilidade pode ser determinística. O mestre define as facções relevantes e transforma resultados em aventuras. | Os vínculos entre ativo, lugar e objetivo ajudam a validar alvos. O modelo interplanetário e os atributos faccionais acrescentariam manutenção excessiva. [Edição gratuita de Sine Nomine](https://www.drivethrurpg.com/en/product/230009/stars-without-number-revised-edition-free-version) · [Capítulo de facções](https://tesera.ru/images/items/2287258/stars-without-number-revised_free_edition.pdf#page=215) |
| Ironsworn, votos, marcos e oráculos | Compromisso, dificuldade, marcos e dados registram progresso e podem produzir uma resolução incompleta ou um revés. | Um marco com predicado explícito é reproduzível. Interpretar um oráculo ou julgar o que conta como marco depende do jogador. | Vincular avanço a eventos observáveis e preservar etapas. Os movimentos e o dado de desafio ficam fora da resolução de Vagabond. [Tomkin Press](https://tomkinpress.com/pages/ironsworn) · [SRD, marcos e oráculo](https://tedtschopp.github.io/Ironsworn-SRD/Ironsworn%20SRD.html) |
| Mausritter, objetivos de facção | Poucas facções, recursos próprios e do rival, um d6 e objetivo com marcas geram avanço. A conclusão pode mudar recursos, mapa e rumores. | O cálculo é simples. Alguém determina os recursos relevantes, escreve os objetivos e descreve sinais acionáveis. | Precedente próximo do piloto. Publicar mudanças em mapa e rumores exige um catálogo limitado de efeitos válidos. [Mausritter SRD](https://mausritter.com/srd/hexcrawl-toolbox/) |
| Blades in the Dark, relógios e projetos de facção | Objetivo, relógio, ações durante a folga e avaliação de oposição geram avanço, retrocesso ou conclusão. O jogador também interfere nos relógios. | A atualização do relógio é fácil de automatizar. A escolha do projeto, da oposição e do resultado precisa de interpretação. | Reutilizar a leitura visual dos relógios e aplicar repercussões ligadas a procedimentos confirmados. O cálculo da sorte e os níveis de facção ficam de fora. [Relógios](https://bladesinthedark.com/index.php/progress-clocks) · [Folga e facções](https://bladesinthedark.com/downtime-activities-play) |

## Conteúdo e revisão

Uma combinação de verbo e substantivo pode inspirar ideias. O código precisa saber qual ator, lugar e transição a resposta permite. Uma motivação sorteada também precisa de uma intenção viável, memória de rivalidades e conexão com o percurso do jogador. Tabelas genéricas tendem a repetir crises em lugares inadequados. Regras fixas sem escolha contextual acabam previsíveis. Pesos limitados por pré-condições oferecem variedade sem colocar resultados incompatíveis no sorteio. O software pode combinar entidades válidas, executar cálculos e montar frases com fatos tipados. O desenho das consequências, custos, acessos, prazos, tons e caminhos de reação precisa de revisão humana.

IA pode auxiliar rascunhos offline. O conjunto que chega ao jogador precisa de revisão de repetição, fidelidade e consequências. Para distribuir qualquer tabela publicada, verifique a licença do texto e do cenário daquele material e registre a versão. Uma licença de SRD pode cobrir um subconjunto distinto do livro inteiro. [Licenças da Tomkin Press](https://tomkinpress.com/pages/licensing)

| Tabela ou modelo | Finalidade | Entradas | Saídas | Quantidade estimada | Autoria humana | Dependências |
|---|---|---|---|---:|---|---|
| Objetivos de rota e serviço | Mudanças acionáveis e coerentes | Região, locais, elegibilidade | Objetivo, sinais, efeitos | 4–6 modelos | Projeto e revisão integral | Hexágonos, estabelecimentos, missões |
| Avanço e revés por contexto | Variar a execução | Recursos, oposição, estágio, contribuição da companhia | Progresso, atraso, custo, evidência | 3 formas × 4 famílias | Definir pesos e consequências | Relógio, catálogo de efeitos |
| Sinais e rumores | Tornar mudanças descobríveis | Fato, local, fonte, idioma | Texto e gancho visível | 12–20 pares PT/EN | Revisão de tom e revelação | Diário, NPC, taverna, viagem |
| Disponibilidade de alvos | Filtrar objetivos inviáveis | Terreno, afiliação, serviços, missão vigente | Alvos elegíveis | 6–10 predicados | Definir onde se aplicam | Cartografia verificada |
| Precedência | Proteger resultados da aventura | Dois objetivos, lugar, alvos, missão ativa | Adiar, progredir ou resolver disputa | 4–6 casos | Decisão de design e testes | Identidades, agenda de eventos |

### Modelos ilustrativos

As linhas abaixo definem propostas originais para eventual piloto.

| Objetivo | Ator, intenção e requisitos | Progresso, revés e interferência | Conclusão, falha e sinais visíveis |
|---|---|---|---|
| Estabelecer rota comercial | Mercador com acesso a dois mercados, escolta disponível e uma rota existente. Busca abastecimento regular. | Preparar, testar a primeira passagem, consolidar. Um bloqueio rival adia. Uma escolta bem-sucedida cobre uma etapa. | Registra serviço temporário. Expira se o caminho ficar indisponível por todo o prazo. Remessa prometida, pedido de escolta e chegada de carga são sinais distintos. |
| Controlar um passo | Bando com efetivo e acesso a um passo verificado. Pretende cobrar passagem. | Observar, montar posto, abastecer. Patrulha rival gera atraso. Vitória da companhia sobre o posto cancela o projeto ou remove controle existente. | A viagem pode apresentar o bloqueio e a Casa da Guarda pode oferecer um objetivo de libertação. Relatos de viajantes e presença do posto têm certezas distintas. |
| Recuperar um artefato | Guilda com um patrocinador, um sítio conhecido na ficção e um objetivo livre de exclusividade. Busca devolver o objeto ao patrono. | Obter acesso, alcançar o local, retirar o objeto. A equipe pode falhar no acesso. A posse confirmada pela companhia congela a iniciativa concorrente. | Obtém o objeto se a posse permitir. Se estiver com a companhia, oferece negociar. Qualquer transição exige uma única identidade do item. |
| Negociar um acordo | Autoridade com interlocutor identificado e interesse concreto. Relações vigentes permitem encontro. | Enviar proposta, obter garantias, ratificar. Recusa adia ou encerra. A companhia pode entregar mensagem ou mediar com testes nativos. | Acordo limitado libera acesso específico ou serviço. A afiliação permanece estável até uma regra própria mudar. Rumor de reunião antecede o aviso oficial. |
| Deixar o assentamento | NPC recorrente com rota de saída conhecida e abrigo disponível. Quer escapar de perigo registrado. | Encontrar passagem, reunir suprimentos, sair. Uma rota fechada adia. O jogador pode oferecer escolta. | A ficha de contato aponta para o novo local. Um patrono necessário exige substituto ou continuidade explícita antes da transferência. |

Os estágios podem usar predicados sobre hexágono, presença, posse e efeitos confirmados. A consequência é uma operação conhecida aplicada ao estado. O relato vem dos campos da operação, com variantes que preservam o fato.

## Alternativas e cadência

| Abordagem | Complexidade e autoria | Desempenho e escala | Variedade, agência e custo administrativo | Compatibilidade, risco e teste |
|---|---|---|---|---|
| A. Consequências programadas | Baixa a média. Exige gatilhos, precedências e efeitos por procedimento de Icemark. | Fila curta, proporcional aos vencimentos. | Coerência alta e pouca carga administrativa. A diversidade vem da campanha jogada. | Encaixe direto em Vagabond. Teste por fronteira de tempo. O risco é aplicar um vencimento duas vezes ou em ordem errada. |
| B. Poucos relógios de objetivo | Média. Requer modelos, evidências e regras limitadas de conflito. | Proporcional a regiões ativas e projetos, com teto. | Pode criar oportunidades entre visitas. A companhia interfere por ações existentes e vê apenas sinais descobertos. | Compatível com Icemark se missões publicadas tiverem precedência. Testável por sementes e invariantes. O risco é alterar alvos sem evidência suficiente. |
| C. Simulação de atores e economia | Alta. Exige agendas, mercados, relações, custos e resolução geral de disputas. | Muitas interações por turno e migração mais difícil. | Produz diversidade de combinações e mais inconsistências. Supervisão e compreensão custam mais ao jogador. | Pode invalidar missões antigas. Necessita simulação e revisão de conteúdo em escala. |

Escolha A para entregar as regras publicadas e B como menor arquitetura que produziria evolução independente. Uma Jornada é granular demais para simular atores, embora seja a escala correta dos efeitos nativos de viagem e clima. Turnos diários serviriam a regiões em crise e amplificariam repetição. Semanais reduzem mudanças visíveis, mas precisam conviver com outros prazos. Eventos confirmados resolvem intervenção e disputa no momento certo. A combinação proposta é semanal para progresso autônomo e dirigida a eventos para vencimentos e interferência. A apuração ocorre somente quando o relógio de jogo avança. Caso o jogador passe vários dias de uma vez, a fila processa cada limite determinístico em ordem.

O limite inicial sugerido é de três projetos simultâneos numa pequena região cartografada e um objetivo por ator importante. Dê preferência a conflitos que produzam uma decisão para o jogador. Bloqueie alvos incompatíveis com uma missão principal em curso. Em projetos concorrentes no mesmo local, resolva pré-condições no mesmo retrato, aplique prioridade publicada, precedência de projeto e desempate por identificador estável. Se a ação ficar inválida após uma anterior, adie e registre a causa.

## Integração técnica

- [engine.ts](../../apps/web/src/solo/engine.ts) define o estado da campanha, o redutor dos comandos, a prévia de consequências, as ações disponíveis e o calendário de minutos. Prazos devem entrar no avanço confirmado, junto de recrutamento, viagem, descanso e ação livre. A prévia inclui os efeitos já conhecidos. A interface consulta o mesmo calendário.
- [library.ts](../../apps/web/src/solo/library.ts) valida e reproduz o histórico de comandos. Importar ou voltar de aba refaz o estado e deve produzir as mesmas decisões, independentemente do relógio civil ou de novas rolagens. Use adesão explícita ao piloto para campanhas existentes, com um evento de ativação acompanhado de semente. A trilha anterior mantém a semântica gravada. O backup preserva referências e limites. Cópias herdam o histórico e podem divergir com decisões futuras.
- [icemark-world.ts](../../apps/web/src/solo/icemark-world.ts), [icemark-geometry.ts](../../apps/web/src/solo/icemark-geometry.ts) e [icemark-locations.json](icemark-locations.json) fornecem posições, adjacência e locais comprovados. A simulação pode consultar esses dados estáticos. Mudanças conhecidas de controle ou acesso seriam anotações na campanha por identificador de hexágono, com origem e validade. Alvo desconhecido fica inelegível.
- [catalog.ts](../../apps/web/src/solo/catalog.ts) e [icemark-missions.ts](../../apps/web/src/solo/icemark-missions.ts) oferecem procedimentos e tipos de missão. Uma mudança precisa produzir uma proposta reconhecida pelas ações e prévias existentes, com emissor, indicação geográfica e consequências claras. As atividades existentes continuam sendo os pontos de entrada.
- [Records.tsx](../../apps/web/src/solo/Records.tsx) oferece Mundo, Missões, Diário e os relógios editáveis da Mesa Solo. [ProgressClockFace.tsx](../../apps/web/src/sheet/ProgressClockFace.tsx) e [GmClocks.tsx](../../apps/web/src/sheet/GmClocks.tsx) fornecem apresentação e operações da Mesa do Mestre. Reuse a aparência dos relógios no painel de informações, com atualização automática derivada como leitura. Relógios de um jogador continuam editáveis no fluxo próprio.
- [icemark-people.ts](../../apps/web/src/solo/icemark-people.ts) exemplifica identidade estável, aparições e derrota. [SoloWorkspace.tsx](../../apps/web/src/solo/SoloWorkspace.tsx) separa fichas vinculadas dos eventos de campanha e protege gravações. Uma futura economia de projeto deve operar sobre recursos de mundo. Recompensas ou perdas de ficha seguem a confirmação e o mecanismo de recibos já usados.

O modelo abaixo é conceitual. Um identificador de efeito referencia uma transição única, e uma revisão fixa a interpretação de cada projeto. A seleção de um resultado deriva da semente e de uma chave por execução. Mudanças futuras de pesos exigem nova revisão. Permitir que um desenho diferente de tabela reinterprete backups mudaria a campanha de quem atualizar o app.

```ts
type Project = {
  id: string
  template: string
  revision: number
  actorId: string
  target: { placeId?: string; npcId?: string; routeId?: string }
  stage: number
  progress: number
  dueAt: number
  status: 'active' | 'paused' | 'complete' | 'failed'
}

type Development = {
  id: string
  projectId: string
  at: number
  outcome: string
  effects: readonly { effectId: string; kind: string; targetId: string }[]
}

type Knowledge = {
  evidenceId: string
  developmentId: string
  observedAt: number
  sourceId: string
  confidence: 'rumour' | 'testimony' | 'confirmed'
}
```

```mermaid
flowchart LR
  A[Comando confirmado] --> B[Estado e minuto atualizados]
  B --> C[Consequências publicadas vencidas]
  C --> D[Projetos habilitados na data]
  D --> E[Resolução versionada e validada]
  E --> F[Fatos e evidências possíveis]
  F --> G[Descoberta por taverna viagem ou NPC]
  G --> H[Mundo Missões e Diário]
```

Separar fato, testemunho, rumor e confirmação permite um mundo coerente com informação incompleta. Um rumor indica uma possibilidade concreta e leva a uma ação, sem expor o contador, alvo secreto ou consequência futura. Uma testemunha tem vínculo verificável com o acontecimento. Uma visita, patrulha encontrada ou carta entrega confirmação. Textos com espaço reservado para lugar, ator, ação e consequência bastam para descrever fatos tipados. Textos ambíguos só entram se o catálogo incluir como esclarecer a dúvida. Fontes recorrentes como a Taverna, Casa da Guarda, contatos e eventos de viagem dão saída aos sinais. Um rumor consultado várias vezes mantém a mesma identidade. Serviços, encontros ou controle de uma rota mudam a interface quando a companhia teria acesso à informação.

## Validação de um futuro piloto

1. Reproduzir campanhas de 30, 180 e 720 dias com sementes registradas, incluindo cópias e reimportações. Comparar hashes do estado após cada avanço e validar que navegar, abrir ficha ou recarregar não processa turnos.
2. Cobrir projetos que disputam o mesmo lugar, recursos esgotados, atores movidos ou derrotados e mudança de estado durante a ausência da companhia. Verificar que nenhum inimigo permanente reaparece e que nenhum projeto substitui alvo ou recompensa de missão protegida.
3. Testar intervenção antes e depois do prazo, reapresentação do estabelecimento em revisitas, descoberta repetida e sequência rumor → testemunho → confirmação. Comparar a interface com o estado real para detectar vazamento de informações e evidências contraditórias.
4. Simular falha de gravação e retomar antes e depois do mesmo identificador de efeito. Verificar que nenhuma recompensa é aplicada em duplicidade e checar o limite de tamanho das campanhas. Medir tempo do replay com histórico próximo do limite atual.
5. Pedir a um designer independente para avaliar coerência e variedade e a jogadores cegos para encontrar a primeira decisão jogável. Comparar com a Mesa Solo sem piloto. Registrar tempo para compreender a situação, intervenções úteis, casos em que é preciso improvisar e frequência de resultados repetidos. Definir o limiar de qualidade com o proprietário antes de desenvolver.

## Conclusão e decisões

1. **Icemark já oferece** identidades nomeadas, retorno com continuidade, missões com efeitos no mundo, prazos e consequências específicas. Esses procedimentos orientam a Fase A.
2. **O aplicativo já oferece** histórico de comandos, calendário, lugares e rotas, núcleos de missões, relógios visuais, fichas, consequências selecionadas e o primeiro registro de inimigos nomeados.
3. **Falta** um catálogo de intenções executáveis, regras de alvos e conflitos, estado de projetos versionado e um modelo de descoberta distinto da verdade do mundo.
4. **É viável sem IA.** Poucos atores, efeitos finitos, simulação por chave e textos condicionados ao contexto tornam o resultado explicável e reproduzível.
5. **Começar com** quatro a seis modelos de objetivos, tabelas contextuais de avanço e revés, predicados cartográficos, precedências e 12 a 20 pares de sinais.
6. **Autoria e revisão humanas** são necessárias para consequências, motivos, alvos, ritmo e rumores. O software pode selecionar, validar e apresentar os resultados escritos.
7. **Precedentes aproveitáveis** incluem progresso e recursos de Mausritter, relógios de facção de Blades, marcos de Ironsworn e relações entre ativos, alvos e consequências de Sine Nomine. Mythic inspira listas e descobertas, que mantêm interpretação humana quando viram oráculos.
8. **Arquitetura mínima.** Um único calendário, uma fila de consequências, um avaliador de poucos projetos, efeitos tipados e evidências consumidas pela interface existente.
9. **Estimativa de código.** Após os pré-requisitos da Fase A, cerca de três a cinco semanas de engenharia para um piloto com estado, migração, interface e testes. Simulação geral exigiria um projeto separado e uma nova estimativa.
10. **Estimativa de autoria.** Uma a duas semanas de design e revisão bilíngue para os modelos e sinais do recorte, seguidas de sessões cegas. Cobrir outros reinos depende da cartografia e do resultado desse piloto.
11. **Riscos abertos.** Contradições após migração, eventos repetitivos, excesso de mudanças entre visitas, direitos sobre conteúdo e piora da narrativa se o relógio substituir um objetivo já adotado.
12. **Roteiro recomendado.** Fechar prazos e persistência da Fase A. Revisar modelos em papel. Se aprovado, simular uma região por várias campanhas sem alterar a interface principal. Depois testar sinais e intervenções com jogadores. Só então decidir pela expansão.
13. **Aprovação do proprietário.** Aceitar ou rejeitar o piloto, escolher região e atores, definir cadência e limites, aprovar efeitos sobre missões e territórios, decidir divulgação e política de migração e aprovar fontes, licenças e carga editorial.
