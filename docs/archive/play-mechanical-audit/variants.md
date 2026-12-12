# Concessões, variantes e progressão

[Índice](README.md) · [Cobertura completa](coverage.md)

## Concessões fixas e permissões

Concessões foram confrontadas com as chaves das habilidades gerais. Se a mesma habilidade fixa vier das duas origens, o fluxo concede a primeira e abre uma vaga normal de substituição. O registro de cada habilidade avalia seu efeito em Jogar. A reivindicação de concessão é verificada pela origem e pela lista final derivada. [Derivação de habilidades](../../../packages/domain/src/abilities.ts#L149).

| Origem | Concessão fixa de habilidade geral |
|---|---|
| Anão | [Visão Noturna](general.md#general-infravision), [Robusto](general.md#general-tough) |
| Goblin | [Visão Noturna](general.md#general-infravision), [Mobilidade Tática](general.md#general-skirmisher) |
| Grimalkin | [Reflexos felinos](general.md#general-cat-like-reflexes) |
| Hobbit | [Mobilidade Tática](general.md#general-skirmisher) |
| Orc | [Visão Noturna](general.md#general-infravision) |
| Alquimista | [Mãos rápidas](general.md#general-deft-hands) |
| Bárbaro | [Superar limites](general.md#general-limit-break) |
| Arlequim | [Provocador](general.md#general-provoker) |
| Dançarino | [Passar a rasteira](general.md#general-fallaway-reverse) |
| Druida | [Metamorfo](general.md#general-shapechanger) |
| Pistoleiro | [Saque rápido](general.md#general-quick-draw) |
| Clérigo | [Cura aprimorada](general.md#general-assured-healer) |
| Cavaleiro Arcano | [Mago de Batalha](general.md#general-gish) |
| Mercador | [Mãos rápidas](general.md#general-deft-hands) |
| Pugilista | [Punhos de ferro](general.md#general-dusted-knuckle) |
| Paladino | [Mago de Batalha](general.md#general-gish) |
| Ladino | [Sempre preparado](general.md#general-resourceful) |
| Feiticeiro | [Magia explosiva](general.md#general-vehement-magic) |
| Vanguarda | [Protetor](general.md#general-protector) |
| Mago | [Rato de biblioteca](general.md#general-bookworm) |

**22 vínculos fixos** de ancestralidade ou classe. Concessões repetidas de Visão Noturna em traços especiais também podem ser implementadas pelo atributo de visão da ancestralidade, avaliado nos respectivos registros.

## Ancestralidades com variantes

| Origem | Escolhas ou concessões de feitiço/treino | Como chegam a Jogar |
|---|---|---|
| Boreal | Feitiço [Congelar](spells.md#spells-freeze) · perícia de Conjuração escolhida entre Armas Brancas, Briga, Acuidade, Furtividade, Detecção, Misticismo, Sobrevivência, Pontaria, Arcanismo, Ofício, Medicina, Influência, Liderança, Atuação · desconto de 1 na Entrega | Deriva os valores, registra a escolha e apresenta a origem nos controles existentes. |
| Centauro | Treino Medicina, Sobrevivência, Pontaria | Deriva os valores, registra a escolha e apresenta a origem nos controles existentes. |
| Draconato | Elemento Ácido, Frio, Fogo, Choque | O elemento é usado na resistência e na indicação do Sopro. Ver os registros do Draconato para alcance e frequência. |
| Dúplice | Treino fixo Influência | Deriva os valores, registra a escolha e apresenta a origem nos controles existentes. |
| Elfo | Treino Armas Brancas, Briga, Acuidade, Furtividade, Detecção, Misticismo, Sobrevivência, Pontaria, Arcanismo, Ofício, Medicina, Influência, Liderança, Atuação · um feitiço livre entre os 60 registros e perícia de Conjuração · Treino fixo Detecção | O feitiço e a perícia aparecem em Jogar. Sobreposição com feitiço obrigatório abre decisão de substituição e pode preservar fonte adicional. |
| Harpia | Feitiço [Enfeitiçar](spells.md#spells-charm) · perícia de Conjuração escolhida entre Armas Brancas, Briga, Acuidade, Furtividade, Detecção, Misticismo, Sobrevivência, Pontaria, Arcanismo, Ofício, Medicina, Influência, Liderança, Atuação | Deriva os valores, registra a escolha e apresenta a origem nos controles existentes. |
| Humano | Treino Armas Brancas, Briga, Acuidade, Furtividade, Detecção, Misticismo, Sobrevivência, Pontaria, Arcanismo, Ofício, Medicina, Influência, Liderança, Atuação · Potencial em Força, Destreza, Percepção, Razão, Carisma, Sorte abaixo de 7 e uma vaga normal de habilidade | Deriva os valores, registra a escolha e apresenta a origem nos controles existentes. |
| Ifrite | Feitiço [Combustão](spells.md#spells-burn) · perícia de Conjuração escolhida entre Armas Brancas, Briga, Acuidade, Furtividade, Detecção, Misticismo, Sobrevivência, Pontaria, Arcanismo, Ofício, Medicina, Influência, Liderança, Atuação · desconto de 1 na Entrega | Deriva os valores, registra a escolha e apresenta a origem nos controles existentes. |
| Infernal | Feitiço [Combustão](spells.md#spells-burn), [Fogo frio](spells.md#spells-frostburn), [Gás Tóxico](spells.md#spells-gas) · perícia de Conjuração escolhida entre Armas Brancas, Briga, Acuidade, Furtividade, Detecção, Misticismo, Sobrevivência, Pontaria, Arcanismo, Ofício, Medicina, Influência, Liderança, Atuação · desconto de 1 na Entrega | Combustão → Fogo, Fogo Frio → Frio, Gás Tóxico → Veneno. Resistência cobre todo dano do tipo escolhido. |
| Kobold | Treino fixo Ofício | Deriva os valores, registra a escolha e apresenta a origem nos controles existentes. |
| Ondino | Feitiço [Hidrocinese](spells.md#spells-aqua) · perícia de Conjuração escolhida entre Armas Brancas, Briga, Acuidade, Furtividade, Detecção, Misticismo, Sobrevivência, Pontaria, Arcanismo, Ofício, Medicina, Influência, Liderança, Atuação · desconto de 1 na Entrega | Deriva os valores, registra a escolha e apresenta a origem nos controles existentes. |
| Orc | Escolha [Brutamontes](general.md#general-bully), [Burro de carga](general.md#general-pack-mule) | Deriva os valores, registra a escolha e apresenta a origem nos controles existentes. |
| Raijin | Feitiço [Relâmpago](spells.md#spells-zap) · perícia de Conjuração escolhida entre Armas Brancas, Briga, Acuidade, Furtividade, Detecção, Misticismo, Sobrevivência, Pontaria, Arcanismo, Ofício, Medicina, Influência, Liderança, Atuação · desconto de 1 na Entrega | Deriva os valores, registra a escolha e apresenta a origem nos controles existentes. |
| Silfo | Feitiço [Brisa](spells.md#spells-gust) · perícia de Conjuração escolhida entre Armas Brancas, Briga, Acuidade, Furtividade, Detecção, Misticismo, Sobrevivência, Pontaria, Arcanismo, Ofício, Medicina, Influência, Liderança, Atuação · desconto de 1 na Entrega | Deriva os valores, registra a escolha e apresenta a origem nos controles existentes. |
| Slime | Feitiço [Gosma](spells.md#spells-goop) · perícia de Conjuração escolhida entre Armas Brancas, Briga, Acuidade, Furtividade, Detecção, Misticismo, Sobrevivência, Pontaria, Arcanismo, Ofício, Medicina, Influência, Liderança, Atuação · desconto de 1 na Entrega | Deriva os valores, registra a escolha e apresenta a origem nos controles existentes. |

## Especializações de habilidades gerais

| Habilidade | Alternativas de catálogo | Verificação funcional |
|---|---|---|
| [Aprimorar atributo](general.md#general-advancement) | Força, Destreza, Percepção, Razão, Carisma, Sorte | Validação exige atributo atribuído e inferior a 7. A ficha recalcula seus derivados. |
| [Criptozoólogo](general.md#general-cryptozoologist) | Artificial, Fera, Criptídeo, Feérico, Humanoide, Extraplanar, Primordial, Morto-vivo, Ser do Além, Divino, Gênio, Infernal, Planta, Metamorfo, Limo, Dragão | Validação impede repetir o mesmo tipo. O efeito de combate depende de encontro, identificação e uso de Sorte. |
| [Segredo arcano](general.md#general-magical-secret) | Os 60 [feitiços auditados](spells.md), com escolha de Arcanismo, Influência, Misticismo | Validação impede feitiço conhecido salvo substituição autorizada. A fonte e perícia seguem para Jogar e para a Calculadora. |
| [Treinamento adicional](general.md#general-new-training) | Armas Brancas, Briga, Acuidade, Furtividade, Detecção, Misticismo, Sobrevivência, Pontaria, Arcanismo, Ofício, Medicina, Influência, Liderança, Atuação | Validação impede escolher perícia já treinada. Dificuldade e origem usam o treino adicionado. |

**Habilidades com repetição explícita.** [Aprimorar atributo](general.md#general-advancement) (sem limite explícito), [Rato de biblioteca](general.md#general-bookworm) (sem limite explícito), [Criptozoólogo](general.md#general-cryptozoologist) (sem limite explícito), [Segredo arcano](general.md#general-magical-secret) (sem limite explícito), [Treinamento adicional](general.md#general-new-training) (sem limite explícito), [Burro de carga](general.md#general-pack-mule) (sem limite explícito), [Reserva arcana](general.md#general-secret-of-mana) (sem limite explícito), [Língua de prata](general.md#general-silver-tongued) (4), [Mobilidade Tática](general.md#general-skirmisher) (3), [Nadador](general.md#general-swimmer) (2), [Robusto](general.md#general-tough) (sem limite explícito), [Passos leves](general.md#general-treads-lightly) (sem limite explícito). A validação combina limite e variante. Valores limitados e duplicação de concessões passam pela mesma derivação. [Validação de variantes](../../../packages/domain/src/abilities.ts#L266).

## Especializações e empréstimos das classes

- **Arlequim.** Escolhe [Virtuoso](classes.md#classes-virtuoso) ou [Ataque furtivo](classes.md#classes-sneak-attack) no nível 1 e recebe a outra no 6. No 10 escolhe o final do Bardo ou do Ladino. O primeiro conserva o efeito de Clímax. O segundo é uma variante que permite explosão dos dados de Ataque Furtivo, com texto próprio e sem herdar mecanicamente todos os bônus do Ladino. Ver a [derivação da concessão](../../../packages/domain/src/character.ts#L124).
- **Virtuoso.** Inspiração, Resolução e Valor compartilham um único registro ativo em Jogar. Resolução repercute em Resistências. A duração exige atualização manual entre rodadas e Descanso remove o registro. Ver [PlayVirtuoso](../../../apps/web/src/sheet/PlayVirtuoso.tsx) e [sheet-tracking](../../../packages/domain/src/sheet-tracking.ts).
- **Bardo.** Vaga normal de habilidade no primeiro nível. Todos os registros de habilidades gerais participam, respeitados os requisitos e o limite de ocorrências. A habilidade escolhida conserva sua mecânica de origem.
- **Guerreiro, Caçador e Bruxo.** A lista-base abaixo deriva da presença de treino nos requisitos. Guerreiro recebe opções adicionais nos níveis 4/8. Guerreiro e Caçador usam requisitos adaptados de suas vagas. Bruxo mantém os demais requisitos do catálogo. O personagem precisa preencher as condições reais de escolha.

- **Guerreiro (29 opções-base).** [Gatilhos duplos](general.md#general-akimbo-trigger), [Investida desarmada](general.md#general-beat-rush), [Duelista](general.md#general-bravado), [Brutamontes](general.md#general-bully), [Reflexos felinos](general.md#general-cat-like-reflexes), [Contra-ataque arriscado](general.md#general-cross-counter), [Mãos rápidas](general.md#general-deft-hands), [Mestre bêbado](general.md#general-drunken-master), [Punhos de ferro](general.md#general-dusted-knuckle), [Vigor incansável](general.md#general-endless-stamina), [Passar a rasteira](general.md#general-fallaway-reverse), [Mago de Batalha](general.md#general-gish), [Mestre em armas grandes](general.md#general-heavy-arms), [Atirador de facas](general.md#general-knife-juggler), [Pontaria letal](general.md#general-marksmanship), [Mestre arrombador](general.md#general-master-breaker), [Burro de carga](general.md#general-pack-mule), [Floreio defensivo](general.md#general-panache), [Atleta exímio](general.md#general-peerless-athlete), [Envenenador](general.md#general-poisoner), [Protetor](general.md#general-protector), [Saque rápido](general.md#general-quick-draw), [Retomar o fôlego](general.md#general-second-wind), [Sentinela](general.md#general-sentinel), [Atirador de elite](general.md#general-sharpshooter), [Mobilidade Tática](general.md#general-skirmisher), [Mira firme](general.md#general-steady-aim), [Fogo de Cobertura](general.md#general-covering-fire), [Mestre do Escudo](general.md#general-shieldmaster).
- **Caçador (8 opções-base).** [Instinto Natural](general.md#general-natural-instinct), [Companheiro animal](general.md#general-animal-companion), [Criptozoólogo](general.md#general-cryptozoologist), [Mestre-cuca](general.md#general-master-chef), [Curandeiro](general.md#general-medic), [Combatente montado](general.md#general-mounted-combatant), [Batedor](general.md#general-scout), [Andarilho das estepes](general.md#general-wander-the-wooded).
- **Bruxa (12 opções-base).** [Adaga ritual](general.md#general-athame), [Invocador](general.md#general-conjurer), [Criptozoólogo](general.md#general-cryptozoologist), [Repertório flexível](general.md#general-esoteric-recall), [Familiar](general.md#general-familiar), [Segredo arcano](general.md#general-magical-secret), [Médium](general.md#general-medium), [Reanimador](general.md#general-reanimator), [Ritualista](general.md#general-ritualist), [Mestre dos óleos](general.md#general-salbenist), [Invocador de tempestades](general.md#general-storm-raiser), [Visão verdadeira](general.md#general-witchsight).

- **Estudo e Recordação Esotérica.** Os diálogos usam as mesmas fontes de habilidade, feitiço e fórmula. Estudo inclui escolhas de classe e fórmulas conhecidas. Recordação inclui Segredo Mágico e as vagas aplicáveis. Feitiço obrigatório não pode ser substituído pelo fluxo geral. Revisões preservam a origem e retornam ao estado de progressão ao retroceder quando aplicável. [class-choices.ts](../../../packages/domain/src/class-choices.ts).
- **Vagas de feitiço de classe.** Requeridos por classe e concessões raciais estão na tabela. Vagas livres são resolvidas sobre o mesmo catálogo de 60 feitiços, com restrições de duplicidade, perícia e origem. A forma contínua e a preparação têm implicações próprias no [relatório de interações](creatures-interactions.md).

| Classe com magia | Perícia fixa | Feitiço obrigatório |
|---|---|---|
| Druida | Sobrevivência | [Metamorfose](spells.md#spells-polymorph) |
| Clérigo | Misticismo | [Reviver](spells.md#spells-life) |
| Cavaleiro Arcano | Arcanismo | Vagas livres |
| Paladino | Liderança | Vagas livres |
| Feiticeiro | Influência | Vagas livres |
| Bruxa | Misticismo | Vagas livres |
| Mago | Arcanismo | Vagas livres |

## Entregas e modos da Calculadora

As nove Entregas abaixo foram extraídas do catálogo. Dano, efeito ou ambos dependem do feitiço. Imbuir e Glifo têm fluxo de preparo próprio em Jogar. O custo de catálogo abaixo é a referência de regra, enquanto o fluxo atual de preparo está descrito nas interações. [Regras de magia](../../../packages/rulebook/src/magic.ts#L639) · [Estimador](../../../packages/domain/src/spell-calculator.ts).

| Entrega | Custo de catálogo | Regra e amplificação |
|---|---:|---|
| Aura | 2 | Raio de 10 pés a partir de você. Afeta os Alvos à sua escolha na área. +1 Mana a cada 5 pés adicionais de raio. |
| Cone | 2 | Cone de 15 pés à sua frente. +2 Mana a cada 5 pés adicionais de comprimento. |
| Cubo | 1 | Cubo visível de 5 pés de lado. +1 Mana por cubo adicional de 5 pés de lado. |
| Imbuir | 0 | Imbua uma Arma a alcance Distante. Quando ela acertar, você pode gastar 1 Mana para Conjurar contra um alvo atingido. Use o Teste de ataque como Teste de Conjuração. Aplique a Armadura ao dano combinado uma única vez.  |
| Glifo | 2 | Crie um glifo de 5 pés em local sem outro glifo a distância Imediata. Quando você decidir, o feitiço é Conjurado como um Cubo de 5 pés de lado a partir dele. Em seguida o glifo desaparece.  |
| Linha | 2 | Linha de 5 pés de largura, 30 de comprimento e 10 de altura. +1 Mana a cada 10 pés adicionais de comprimento. Cada 5 pés acrescentados à largura ou à altura dobram o custo. |
| Remota | 0 | Cria um efeito ambiental sobre um Alvo ou dispara contra ele. +1 Mana por Alvo adicional. |
| Esfera | 2 | Esfera visível de raio de 5 pés. +1 Mana a cada 5 pés adicionais de raio. |
| Toque | 0 | Você mesmo ou um Alvo a distância Imediata.  |

## Progressão verificada do nível 1 ao 10

Cada coluna representa uma mudança na saída de classFeaturesAt. O marcador **—** indica que a lista de habilidades de classe não mudou. Os efeitos numéricos de Conjuração, fórmulas e Ataque Furtivo estão logo abaixo. Concessões emprestadas do Arlequim constam na seção de variantes porque dependem da escolha do personagem. [classFeaturesAt](../../../packages/domain/src/character.ts#L109) · [classGrowth](../../../packages/domain/src/progress.ts#L101).

| Classe | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 |
|---|---|---|---|---|---|---|---|---|---|---|
| Alquimista | [Alquimia](classes.md#classes-alchemy); [Catálise](classes.md#classes-catalyze) | [Eureca](classes.md#classes-alchemist-eureka) | — | [Potência](classes.md#classes-alchemist-potency) | — | [Eureca](classes.md#classes-alchemist-eureka); [Mistura](classes.md#classes-alchemist-mix) | — | [Potência](classes.md#classes-alchemist-potency) | — | [Eureca](classes.md#classes-alchemist-eureka); [Matéria-prima](classes.md#classes-alchemist-prima-materia) |
| Bárbaro | [Fúria](classes.md#classes-rage); [Ira](classes.md#classes-wrath) | [Agressor](classes.md#classes-barbarian-aggressor) | — | [Dilacerar](classes.md#classes-barbarian-rip-and-tear) | — | [Agressor](classes.md#classes-barbarian-aggressor); [Sede de sangue](classes.md#classes-barbarian-bloodthirsty) | — | [Dilacerar](classes.md#classes-barbarian-rip-and-tear) | — | [Agressor](classes.md#classes-barbarian-aggressor); [Rancor](classes.md#classes-barbarian-rancor) |
| Bardo | [Virtuoso](classes.md#classes-virtuoso); [Versatilidade](classes.md#classes-well-versed) | [Afinação perfeita](classes.md#classes-bard-overtuned) | — | [Audácia](classes.md#classes-bard-audacity) | — | [Afinação perfeita](classes.md#classes-bard-overtuned); [Aprecie o silêncio](classes.md#classes-bard-enjoy-the-silence) | — | [Audácia](classes.md#classes-bard-audacity) | — | [Afinação perfeita](classes.md#classes-bard-overtuned); [Clímax](classes.md#classes-bard-climax) |
| Arlequim | [Arquétipo Híbrido](classes.md#classes-jester-hybrid); [Foice e Alaúde](classes.md#classes-jester-sickle-and-lute); [Zombaria](classes.md#classes-jester-mockery) | [Manobras Ardilosas](classes.md#classes-jester-tricky-maneuvers) | — | [Maré de Sorte](classes.md#classes-jester-lucky-streak) | — | [Arquétipo Híbrido](classes.md#classes-jester-hybrid); [Aprimoramento de Foice e Alaúde](classes.md#classes-jester-sickle-lute-enhancement) | — | [Provocação Perfeita](classes.md#classes-jester-perfect-goad) | — | [Arquétipo Híbrido](classes.md#classes-jester-hybrid); [Grande Final](classes.md#classes-jester-finale) |
| Dançarino | [Passo inspirador](classes.md#classes-step-up); [Pés ligeiros](classes.md#classes-footloose) | [Esquiva](classes.md#classes-dancer-evasive) | — | [Cativar](classes.md#classes-dancer-captivator) | — | [Esquiva](classes.md#classes-dancer-evasive); [Ritmo imparável](classes.md#classes-dancer-don-t-stop-me-now) | — | [Cativar](classes.md#classes-dancer-captivator) | — | [Esquiva](classes.md#classes-dancer-evasive); [Passo duplo](classes.md#classes-dancer-double-time) |
| Druida | [Magia primal](classes.md#classes-primal-mystic); [Forma selvagem](classes.md#classes-feral-shift) | [Tempestade interior](classes.md#classes-druid-tempest-within) | — | [Selvageria](classes.md#classes-druid-savagery) | — | [Tempestade interior](classes.md#classes-druid-tempest-within); [Soltar a Fera](classes.md#classes-druid-beast-mode) | — | [Selvageria](classes.md#classes-druid-savagery) | — | [Tempestade interior](classes.md#classes-druid-tempest-within); [Força da natureza](classes.md#classes-druid-force-of-nature) |
| Guerreiro | [Estilo de combate](classes.md#classes-fighting-style); [Ímpeto](classes.md#classes-momentum) | [Valor](classes.md#classes-fighter-valor) | — | [Estilo de combate](classes.md#classes-fighting-style) | — | [Valor](classes.md#classes-fighter-valor); [Pronto para a batalha](classes.md#classes-fighter-muster-for-battle) | — | [Estilo de combate](classes.md#classes-fighting-style) | — | [Valor](classes.md#classes-fighter-valor); [Pressão](classes.md#classes-fighter-harrying) |
| Pistoleiro | [Mira letal](classes.md#classes-deadeye); [Tiro defensivo](classes.md#classes-shooting-irons) | [Remédio Amargo](classes.md#classes-gunslinger-bad-medicine) | — | [Fibra](classes.md#classes-gunslinger-grit) | — | [Remédio Amargo](classes.md#classes-gunslinger-bad-medicine); [Na Cabeça](classes.md#classes-gunslinger-headshot) | — | [Fibra](classes.md#classes-gunslinger-grit) | — | [Remédio Amargo](classes.md#classes-gunslinger-bad-medicine); [Duelo ao Meio-dia](classes.md#classes-gunslinger-high-noon) |
| Caçador | [Marca do caçador](classes.md#classes-hunters-mark); [Mestre da sobrevivência](classes.md#classes-survivalist) | [Andarilho](classes.md#classes-hunter-rover) | — | [Precisão letal](classes.md#classes-hunter-lethal-precision) | — | [Andarilho](classes.md#classes-hunter-rover); [Instinto assassino](classes.md#classes-hunter-killer-instinct) | — | [Precisão letal](classes.md#classes-hunter-lethal-precision) | — | [Andarilho](classes.md#classes-hunter-rover); [Predador supremo](classes.md#classes-hunter-apex-predator) |
| Clérigo | [Magia divina](classes.md#classes-theurgy); [Cura radiante](classes.md#classes-radiant-healer) | [Cura excedente](classes.md#classes-luminary-overheal) | — | [Cura de aflições](classes.md#classes-luminary-ever-cure) | — | [Reviver](classes.md#classes-luminary-revivify) | — | [Cura de aflições](classes.md#classes-luminary-ever-cure) | — | [Doador de vida](classes.md#classes-luminary-life-giver) |
| Cavaleiro Arcano | [Magia arcana](classes.md#classes-arcanum); [Arma imbuída](classes.md#classes-enspell) | [Aparar feitiço](classes.md#classes-magus-spell-parry) | — | [Surto arcano](classes.md#classes-magus-arcane-surge) | — | [Aparar feitiço](classes.md#classes-magus-spell-parry); [Fluxo esotérico](classes.md#classes-magus-esoteric-flow) | — | [Surto arcano](classes.md#classes-magus-arcane-surge) | — | [Aparar feitiço](classes.md#classes-magus-spell-parry); [Espada e feitiçaria](classes.md#classes-magus-sword-sorcery) |
| Mercador | [Bolsos fundos](classes.md#classes-deep-pockets); [Transmutação mercantil](classes.md#classes-gold-sink) | [Em alta](classes.md#classes-merchant-line-goes-up) | — | [Mãos de diamante](classes.md#classes-merchant-diamond-hands) | — | [Em alta](classes.md#classes-merchant-line-goes-up); [Oportunista](classes.md#classes-merchant-opportunist) | — | [Mãos de diamante](classes.md#classes-merchant-diamond-hands) | — | [Em alta](classes.md#classes-merchant-line-goes-up); [Toque de Midas](classes.md#classes-merchant-midas-touch) |
| Pugilista | [Arte dos punhos](classes.md#classes-fisticuffs); [Desvia e Devolve](classes.md#classes-rope-a-dope) | [Golpe demolidor](classes.md#classes-pugilist-haymaker) | — | [Coragem](classes.md#classes-pugilist-moxie) | — | [Golpe demolidor](classes.md#classes-pugilist-haymaker); [Campeão](classes.md#classes-pugilist-title-holder) | — | [Coragem](classes.md#classes-pugilist-moxie) | — | [Golpe demolidor](classes.md#classes-pugilist-haymaker); [Campeão](classes.md#classes-pugilist-title-holder) |
| Paladino | [Magia do juramento](classes.md#classes-righteous); [Aura sagrada](classes.md#classes-nimbus) | [Imposição de mãos](classes.md#classes-revelator-lay-on-hands) | — | [Aura exemplar](classes.md#classes-revelator-paragon-s-aura) | — | [Imposição de mãos](classes.md#classes-revelator-lay-on-hands); [Determinação divina](classes.md#classes-revelator-divine-resolve) | — | [Aura exemplar](classes.md#classes-revelator-paragon-s-aura) | — | [Imposição de mãos](classes.md#classes-revelator-lay-on-hands); [Graça divina](classes.md#classes-revelator-holy-diver) |
| Ladino | [Ataque furtivo](classes.md#classes-sneak-attack); [Infiltrador](classes.md#classes-infiltrator) | [Esquiva](classes.md#classes-rogue-evasive) | — | [Talento natural](classes.md#classes-rogue-knack) | — | [Esquiva](classes.md#classes-rogue-evasive); [Manobra Furtiva](classes.md#classes-rogue-agile-maneuver) | — | [Talento natural](classes.md#classes-rogue-knack) | — | [Esquiva](classes.md#classes-rogue-evasive); [Arma letal](classes.md#classes-rogue-lethal-weapon) |
| Feiticeiro | [Magia inata](classes.md#classes-glamour); [Sacrifício vital](classes.md#classes-tap) | [Conjuração rápida](classes.md#classes-sorcerer-quickening) | — | [Atirador de feitiços](classes.md#classes-sorcerer-spell-slinger) | — | [Conjuração rápida](classes.md#classes-sorcerer-quickening); [Feitiço gêmeo](classes.md#classes-sorcerer-twinned-spell) | — | [Atirador de feitiços](classes.md#classes-sorcerer-spell-slinger) | — | [Conjuração rápida](classes.md#classes-sorcerer-quickening); [Poder avassalador](classes.md#classes-sorcerer-overpowered) |
| Vanguarda | [Controle de campo](classes.md#classes-crowd-control); [Baluarte](classes.md#classes-stalwart) | [Muralha](classes.md#classes-vanguard-wall) | — | [Indestrutível](classes.md#classes-vanguard-indestructible) | — | [Muralha](classes.md#classes-vanguard-wall); [Titã blindado](classes.md#classes-vanguard-armored-titan) | — | [Indestrutível](classes.md#classes-vanguard-indestructible) | — | [Muralha](classes.md#classes-vanguard-wall); [Força implacável](classes.md#classes-vanguard-force-unrelenting) |
| Bruxa | [Magia oculta](classes.md#classes-occultist); [Maldição](classes.md#classes-hex) | [Contracorrente](classes.md#classes-witch-widdershins) | — | [Rancor](classes.md#classes-witch-grudge-bearer) | — | [Contracorrente](classes.md#classes-witch-widdershins); [Vínculo de almas](classes.md#classes-witch-soul-link) | — | [Rancor](classes.md#classes-witch-grudge-bearer) | — | [Contracorrente](classes.md#classes-witch-widdershins); [Crueldade](classes.md#classes-witch-misery-business) |
| Mago | [Conjuração arcana](classes.md#classes-spellcaster); [Mestre dos grimórios](classes.md#classes-page-master) | [Mente múltipla](classes.md#classes-wizard-manifold-mind) | — | [Esculpir feitiço](classes.md#classes-wizard-sculpt-spell) | — | [Mente múltipla](classes.md#classes-wizard-manifold-mind); [Disciplina Extracurricular](classes.md#classes-wizard-extracurricular) | — | [Esculpir feitiço](classes.md#classes-wizard-sculpt-spell) | — | [Mente múltipla](classes.md#classes-wizard-manifold-mind); [Arquimago](classes.md#classes-wizard-archwizard) |

### Séries de crescimento extraídas da aplicação

Cada série lista os valores nos níveis 1 a 10. Interferências de equipamento, estados e opções individuais ocorrem depois da base de classe.

| Classe | Feitiços de classe | Mana | Limite de Mana por Conjuração | Outros |
|---|---|---|---|---|
| Alquimista | — | — | — | Fórmulas 4, 4, 4, 5, 5, 5, 6, 6, 6, 7 · valor máximo em pratas 50, 100, 150, 200, 250, 300, 350, 400, 450, 500 |
| Druida | 2, 2, 2, 3, 3, 3, 4, 4, 4, 5 | 2, 4, 6, 8, 10, 12, 14, 16, 18, 20 | 2, 2, 3, 3, 4, 4, 5, 5, 6, 6 | — |
| Clérigo | 4, 4, 5, 5, 6, 6, 7, 7, 8, 8 | 4, 8, 12, 16, 20, 24, 28, 32, 36, 40 | 3, 4, 5, 6, 7, 8, 9, 10, 11, 12 | — |
| Cavaleiro Arcano | 2, 2, 2, 3, 3, 3, 4, 4, 4, 5 | 2, 4, 6, 8, 10, 12, 14, 16, 18, 20 | 2, 2, 3, 3, 4, 4, 5, 5, 6, 6 | — |
| Paladino | 2, 2, 2, 3, 3, 3, 4, 4, 4, 5 | 2, 4, 6, 8, 10, 12, 14, 16, 18, 20 | 2, 2, 3, 3, 4, 4, 5, 5, 6, 6 | — |
| Ladino | — | — | — | Dados de Ataque Furtivo 1, 1, 1, 2, 2, 2, 3, 3, 3, 4 |
| Feiticeiro | 4, 4, 5, 5, 6, 6, 7, 7, 8, 8 | 4, 8, 12, 16, 20, 24, 28, 32, 36, 40 | 3, 4, 5, 6, 7, 8, 9, 10, 11, 12 | — |
| Bruxa | 4, 4, 5, 5, 6, 6, 7, 7, 8, 8 | 4, 8, 12, 16, 20, 24, 28, 32, 36, 40 | 3, 4, 5, 6, 7, 8, 9, 10, 11, 12 | — |
| Mago | 4, 4, 5, 5, 6, 6, 7, 7, 8, 8 | 4, 8, 12, 16, 20, 24, 28, 32, 36, 40 | 3, 4, 5, 6, 7, 8, 9, 10, 11, 12 | — |

### Fórmulas elegíveis por custo

A aquisição começa com quatro fórmulas. Vagas adicionais entram nos níveis 4, 7 e 10. A tabela lista as alternativas por nível mínimo de preço. O nível de aquisição e escolhas anteriores restringem o seletor. Os itens em si são equipamentos, com resolução individual fora do recorte de habilidades e feitiços.

| Nível mínimo por preço | Fórmulas |
|---:|---|
| 1 | Adesivo, Alcaeste, Antitoxina, Azoto Frígido, Bastão de fumaça, Bastão solar, Bolsa de Piche, Cápsula elétrica, Fogo alquímico, Fôlego Longo, Graveto de ignição, Pasta de dente, Pasta estridente, Pedra do trovão, Pele de Gelo, Perfume, Pó da Visão no Escuro, Repelente de insetos, Respiração Limpa, Sabonete, Sais aromáticos, Tocha básica, Vela alquímica básica, Vela repelente, Veneno básico, Ácido básico, Ácido desfolhante, Ácido oxidante, Água benta, Óleo básico, Óleo de lâmina flamejante, Óleo de unção |
| 4 | Corda instantânea, Fumaça Antimortos, Pedra Ofuscante, Soro da verdade, Tocha de chama fria, Tocha de repelir fera, Veneno de beladona |
| 5 | Catalisador de salpicos, Poção de Cura I, Poção de Fúria I, Poção de Velocidade I, Vela calmante, Vela repousante |
| 10 | Parede instantânea, Poção de Regeneração I, Tocha sentinela, Ácido de lodo verde, Óleo da Ira da Bruxa, Óleo de chama espectral, Óleo fere-dragão, Óleo sangrador |
