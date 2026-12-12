# Criaturas e interações mecânicas

[Índice](README.md) · [Auditoria de feitiços](spells.md) · [Variantes](variants.md)

## Perfis elegíveis por nível

O quadro conta o retorno dos seletores para cada nível do personagem. Despertar os Mortos e Conjurar Fera usam o nível efetivo quando amplificado. O total de corpos ou Feras é limitado pela soma de DV, independentemente do tamanho da lista de opções. O catálogo de formas usa o perfil de Fera. A lista persistente usa perfis com PV numéricos e desdobra variantes de tamanho e PV quando estruturadas, como Cão Pequeno e Cão Médio. O perfil individual não ocupa uma entrada independente de habilidade. [Elegibilidade de referência](../../../packages/rulebook/src/creature-profiles.ts#L29) · [Perfis de Jogar](../../../packages/domain/src/play-creatures.ts#L23) · [Formas de Jogar](../../../packages/domain/src/player-creatures.ts#L22).

| Uso | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Forma Selvagem | 19 | 29 | 40 | 55 | 61 | 63 | 70 | 73 | 74 | 75 |
| Metamorfose comum | 19 | 29 | 40 | 50 | 55 | 61 | 63 | 70 | 71 | 73 |
| Companheiro Animal | 20 | 30 | 41 | 51 | 56 | 62 | 64 | 71 | 72 | 74 |
| Familiar | 30 | 30 | 30 | 30 | 30 | 30 | 30 | 30 | 30 | 30 |
| Invocador | 44 | 72 | 102 | 132 | 153 | 175 | 184 | 205 | 214 | 226 |
| Reanimador | 58 | 86 | 117 | 142 | 159 | 178 | 186 | 204 | 213 | 223 |
| Despertar os Mortos | 58 | 86 | 117 | 142 | 159 | 178 | 186 | 204 | 213 | 223 |

### Forma Selvagem e Selvageria · Wild Shape e Savagery

**Origem e regra.** Druida, p. 37 na referência local de classes, com a regra de Metamorfose da p. 97. A forma selecionada substitui velocidade, sentidos, armadura, defesas, ações e habilidades de Fera, preservando PV próprios. A nível 4/8, Selvageria soma +1/+2 a dano e nível efetivo, e ataques passam a contar como de Relíquia.

**Estado e avaliação.** Forma Selvagem tem lista, perfil ativo, interrupção pela perda de Concentração e retorno à forma original. Tamanho não médio aparece junto à forma. Selvageria aparece nas habilidades da Fera e o limite de DV cresce. A rolagem da Fera ainda usa o dano do perfil bruto. A forma contínua e o gatilho em 0 PV de níveis posteriores exigem cobertura adicional. Refinar · níveis 2–4 · P1/P2. Utilidade e redução de contabilidade altas para Druida recorrente. Visibilidade limitada à forma ativa, esforço alto e risco alto na reversão. [Forma Selvagem](classes.md#classes-feral-shift) · [Selvageria](classes.md#classes-druid-savagery) · [Só a Fera](classes.md#classes-druid-beast-mode) · [PlayWildShape](../../../apps/web/src/sheet/PlayWildShape.tsx) · [Testes de sessão](../../../tests/e2e/session-play.spec.ts#L52).

- [ ] Aprovar o uso dos dados da forma ativa em Ataques e da mesma área de forma para as durações adicionais, após validar os gatilhos próprios.

### Metamorfose no próprio personagem e em terceiros · Polymorph

**Origem e regra.** Feitiço, p. 97. Tanto alvos quanto forma devem atender aos DV do nível efetivo, e os alvos precisam caber na Entrega. Alvos conservam PV e capacidades próprias quando a forma permite usar essas capacidades.

**Estado e avaliação.** O modal em Jogar aceita forma mesmo para conjuradores de outras classes e mostra o limite comum. O painel autônomo registra a forma diretamente, enquanto a Calculadora verifica custo e alvo/forma permanecem sem vínculo. Os registros de terceiros devem permanecer na mesa. A ficha tem uma forma própria por vez. Refinar · nível 3 · P1. Utilidade alta por transformação, redução moderada de contabilidade, controle pequeno, esforço médio e risco alto por custo e estado. [Metamorfose](spells.md#spells-polymorph) · [PlayWildShape](../../../apps/web/src/sheet/PlayWildShape.tsx#L30) · [Teste do conjurador comum](../../../tests/e2e/session-play.spec.ts#L155).

- [ ] Aprovar a distinção de registro manual pós-resolução e o vínculo opcional ao lançamento confirmado, inclusive para DV amplificados.

### Companheiro Animal · Animal Companion

**Origem e regra.** Habilidade geral, p. 64 no catálogo. Caçador também recebe sua capacidade de classe. O companheiro é uma Fera elegível até o nível, mantida com perfil próprio e resolvida com a perícia indicada.

**Estado e avaliação.** Cadastro no modal, nome, PV, ações e regras no cartão Criaturas. Importação rejeita perfis incompatíveis e PV fora do limite do perfil. Teste móvel inclui ajuste e persistência de PV. Manter · nível 4 · N/A. Uso recorrente, contabilidade reduzida, zero interface adicional e risco baixo no fluxo habitual. Ver a avaliação individual para economia de ações e suas restrições. [Companheiro Animal](general.md#general-animal-companion) · [PlayCreatures](../../../apps/web/src/sheet/PlayCreatures.tsx#L57) · [Teste móvel e persistência](../../../tests/e2e/play-creatures.spec.ts#L25).

### Familiar · Familiar

**Origem e regra.** Habilidade geral. O ritual registra um Ser Pequeno de 1 DV, com um único familiar por ficha e sem vaga de Concentração. Use a página e requisitos do registro individual.

**Estado e avaliação.** Registro pelo Ritual, cartão próprio de Criaturas, substituição de escolha e remoção em 0 PV. A interface móvel e continuidade sem consumo de Mana ou Concentração estão cobertas pelo teste. Manter · nível 4 · N/A. Uso recorrente enquanto ativo, alteração de PV útil, zero interface adicional e baixa complexidade na manutenção atual. [Familiar](general.md#general-familiar) · [PlayRituals](../../../apps/web/src/sheet/PlayRituals.tsx) · [Teste móvel](../../../tests/e2e/play-creatures.spec.ts#L103).

### Invocador · Conjurer

**Origem e regra.** Habilidade geral. As opções usam DV do nível e excluem Humanoides. O registro de uso separa o perfil persistido de sua manifestação atual. A manifestação usa Mana e Concentração conforme a habilidade.

**Estado e avaliação.** Encerrar seu Foco esconde a manifestação e retém escolha e anotações. Renovação, PV e ações mágicas são apresentadas em Criaturas. Falta lembrar o custo recorrente de 1 Mana. Refinar · nível 3 · P2. Uso recorrente, contabilidade moderada, intervenção compacta e risco baixo se o débito permanecer explícito. [Invocador](general.md#general-conjurer) · [Limpeza de vínculo](../../../packages/domain/src/play-creatures.ts#L62) · [Testes de Mana e ações](../../../tests/e2e/play-creatures.spec.ts#L59).

- [ ] Aprovar lembrete de 1 Mana enquanto a invocação estiver ativa. Registrar decisão sobre a exclusão de Humanoides.

### Reanimador · Reanimator

**Origem e regra.** Habilidade geral. O ritual escolhe um corpo elegível e dá acesso aos valores e ações do perfil reanimado. O corpo usa seu vínculo próprio fora da Concentração. Regras e requisitos no registro individual.

**Estado e avaliação.** Jogar registra ritual e perfil, guarda PV e substitui a escolha anterior. A adaga precisa estar na carga, com a condição de não exigir empunhadura exercitada no navegador. Manter · nível 4 · N/A. Utilidade e redução de registros altas quando ativo, zero interface adicional, baixa intrusão atual. [Reanimador](general.md#general-reanimator) · [Registro](../../../apps/web/src/sheet/PlayCreatures.tsx#L57) · [Testes de reanimação e adaga](../../../tests/e2e/play-creatures.spec.ts#L164).

### Despertar os Mortos e Cadáver Explosivo · Raise e Infesting Burst

**Origem e regra.** Feitiço, p. 97, com variante da habilidade geral. Corpos de Artificiais e Mortos-Vivos são inelegíveis, DV somam até o nível efetivo, e o perfil torna-se Morto-Vivo com os ajustes descritos. A variante explosiva conserva o corpo de origem para cálculo de DV.

**Estado e avaliação.** Na confirmação, o jogador escolhe cadáveres, nomeia e registra o grupo. Grupo sustentado vincula-se ao feitiço, substitui grupo sustentado anterior e é removido ao acabar a Concentração. Grupos sem vínculo exigem remoção manual. O teste termina um vínculo após explodir apenas o zumbi escolhido. O seletor e o carregamento já filtram por tipo. Vínculo a uma Maldição é mutuamente exclusivo no diálogo e a modelagem dos corpos não acompanha esse caminho. Refinar · nível 3 · P2. Uso frequente por Conjuração desse tipo, contabilidade alta, alteração contextual, complexidade média e risco alto de deixar criaturas sem origem. [Despertar os Mortos](spells.md#spells-raise) · [Explosão](general.md#general-infesting-burst) · [Planejamento do grupo](../../../packages/domain/src/play-creatures.ts#L46) · [Teste de grupo e limpeza](../../../tests/e2e/play-creatures.spec.ts#L316).

- [ ] Aprovar revisão do vínculo por origem e da elegibilidade após esclarecer com o proprietário como Maldição deve tratar cadáveres.

### Conjurar Fera, Animar Objetos e Mão Etérea · Beast, Animate e Hand

**Origem e regra.** Feitiços, pp. 93 e 95. Conjurar Fera compartilha um orçamento de DV, Animar Objetos usa Espaços e perfil de Artificial, e Mão Etérea cria apêndices com Voo e quantidade por amplificação. Cada registro contém os casos de encerramento e valores próprios.

**Estado e avaliação.** A Calculadora estima os limites. O registro de Criaturas é especializado em outras origens e a confirmação especial só cria grupos para Despertar os Mortos. Para Feras, o seletor e grupo atuais oferecem ponto de partida. Para objeto e mão, a mesma ficha compacta precisaria aceitar perfil adequado, sem a obrigação de escolher do Bestiário. Refinar · nível 3 · P1 para Feras e P2 para objeto/mão. Uso por Conjuração, contabilidade alta para grupos, alteração contextual, esforço médio e risco de perda de vínculo ao terminar a origem. [Beast](spells.md#spells-beast) · [Animate](spells.md#spells-animate) · [Hand](spells.md#spells-hand) · [Revisão de Conjuração](../../../apps/web/src/sheet/SpellCastReview.tsx#L46).

- [ ] Aprovar registro opcional de Feras conjuradas com orçamento compartilhado.
- [ ] Aprovar perfil simplificado para objetos e mãos somente se o mesmo registro demonstrar utilidade.

## Interações entre mecânicas

| Combinação | Comportamento observado | Avaliação |
|---|---|---|
| Fúria + armadura + estados | Jogar sinaliza Fúria em Ataques, muda dado de arma e mostra redução condicionada à armadura. Restrições de Concentração são aplicadas quando o estado entra. | Separar Fúria, o estado genérico, dos bônus de classe. Manter término por não sofrer dano ou atacar como decisão de turno. [Ataques](../../../apps/web/src/sheet/GearSheet.tsx) · [Estados e limpeza](../../../packages/domain/src/sheet-tracking.ts#L176). |
| Marca + propriedade de arma + Ataque Furtivo | O cabeçalho de Ataques destaca alvo e efeitos, cada ataque elegível apresenta a propriedade complementar quando Afiada e Brutal diferem. Ataque Furtivo é apresentado separadamente. | Manter propriedades condicionais ao alvo, sem regravar o perfil base ou assumir que todo ataque é contra a Marca. [Marcador de combate](../../../apps/web/src/sheet/GearSheet.tsx#L391) · [Cabeçalho](../../../apps/web/src/sheet/GearSheet.tsx#L578). |
| Pistoleiro + equipamento à distância + crítico | Etiqueta usa floor((nível + 2)/4) como quantidade de dados, e a mesma janela para explosão. Requer ataque que use Pontaria. | P0. Continuar exibindo o crítico base na entrada. Separar Remédio Amargo (margem e linha), Fibra (explosão e bônus fixo) e acúmulos de Mira. [Ataques](../../../apps/web/src/sheet/GearSheet.tsx#L458) · [Referência inglesa](../../../packages/rulebook/src/class-reference.json#L699). |
| Infernal e Draconato + fontes de dano | Redução do Infernal deriva do tipo de dano do feitiço escolhido e se aplica a esse tipo em qualquer origem. Draconato lista redução pela metade do tipo escolhido em Resistências. | Manter as duas regras visíveis na seção compacta. O jogador informa a origem/tipo do dano. [Infernal](ancestries.md#ancestries-fiend-devilish-resilience) · [Draconato](ancestries.md#ancestries-draken-draconic-resilience). |
| Forma + equipamento próprio + condições | Forma aplica dados da Fera e apresenta ações próprias quando permitido. Imunidade condicional abafa efeitos sem apagar seus registros. Condição que impede Foco remove forma e vínculos sustentados. | O mecanismo evita carregar atributos de Fera para a forma original. Qualquer duração contínua depende de separar a restauração do fim de Foco. [Derivação dos estados](../../../packages/domain/src/sheet-tracking.ts#L143) · [Forma](../../../packages/domain/src/player-creatures.ts#L33). |
| Concentração + várias magias do Mago + habilidade | Limite de feitiços é 1/2/3/4 nos níveis 1/2/6/10. Concentrações de habilidade substituem a lista, e um novo feitiço no limite exige encerrar um antes. | Preservar a diferença se refletir a regra de Paralelismo. A lista existente oferece encerramento explícito. [Planejamento](../../../packages/domain/src/concentration.ts#L63). |
| Concentração + Imbuir/Glifo + desconto e pagamento | A área de preparo registra Concentração sem rolagem e com total zero. O estimador calcula custo de preparo, desconto ancestral, redução de Armadilha de Raízes e bônus de Surto Arcano, mas a interface de preparo não chama essa estimativa. | A semântica de registro manual versus cobrança deve ser decidida antes de apresentar o custo. Preservar o fluxo de preparo testado e oferecer custo no ponto correto, sem cobrança duplicada. [Calculadora](../../../apps/web/src/sheet/SpellDeliveryCalculator.tsx#L133) · [Estimador](../../../packages/domain/src/spell-calculator.ts#L193) · [Teste de preparo sem débito](../../../tests/e2e/spell-calculator.spec.ts#L107). |
| Maldição + Concentração + Despertar os Mortos | Êxito permite registrar Maldição ou Concentração. Selecionar uma desmarca a outra. Aplicar Maldição oculta corpos. Maldição tem limite por nível e transfere efeitos conforme Rancor. | Validar se Despertar os Mortos deveria ser selecionável para o alvo de Maldição. Manter rastreabilidade do alvo e da origem. [Resolução](../../../apps/web/src/sheet/SpellCastReview.tsx#L107) · [Maldição](../../../packages/domain/src/hex.ts). |
| Segredo Mágico + Elfo + fixo de classe | A derivação retém fontes ou abre a escolha de substituição quando a concessão obrigatória se sobrepõe. Equipamento, perícia e desconto resultante chegam à Calculadora. | Reusar a proveniência nas outras propostas de escolha. A troca iterativa não pode remover magia obrigatória ou liberar desconto de origem errada. [Concessões](../../../packages/domain/src/abilities.ts#L195) · [Escolhas de classe](../../../packages/domain/src/class-choices.ts#L21). |
| Conjuração + pagamento com PV + Pausa/Descanso | Estimativa verifica Mana, PV e limite. Registro pode usar ajuste manual. Pausa e Descanso reavaliam o máximo, e Descanso limpa o consumo de PV pela Conjuração. | Preservar a opção de registrar resultado externamente e o débito único autorizado para o mesmo lançamento. [Resolução](../../../apps/web/src/sheet/SpellCastReview.tsx#L44) · [Recuperação](../../../packages/domain/src/sheet-tracking.ts#L334) · [Teste de recursos](../../../tests/e2e/spell-calculator.spec.ts#L68). |
| Importação ou perda de acesso + conjurações antigas | Leitura valida formato, perfil, PV e relação de foco. Reconciliação de estados trata bloqueio e imunidades. Alterar classe ou habilidade depois de gravar uma entrada exige revisão específica por origem. | A auditoria confirma validações estruturais. A preservação/limpeza automática para todas as mudanças de classe e as capacidades reaprendidas ficou em aberto. [Leitura de criaturas](../../../packages/domain/src/play-creatures.ts#L89) · [Reconciliação](../../../packages/domain/src/sheet-tracking.ts#L176). |
| Manifestação de Fera + companheiro + Familiar | Fera própria substitui atributos de combate. Os outros perfis preservam PV próprios e sua origem em Criaturas. A seleção de perfis usa filtros distintos. | Usar a mesma coleção compacta para novas criaturas e preservar a apresentação de forma ativa em sua própria seção, inclusive quando houver várias origens funcionando. [Painel de criaturas](../../../apps/web/src/sheet/PlayCreatures.tsx#L199) · [Forma em Jogar](../../../apps/web/src/sheet/PlayWildShape.tsx#L30). |

- [ ] Aprovar a revisão do momento da cobrança de Glifo/Imbuir e da exposição dos descontos, após esclarecer a finalidade do registro de preparo.
- [ ] Aprovar uma verificação de validade por origem ao mudar habilidades, classe ou nível, mantendo registro manual quando legítimo.
