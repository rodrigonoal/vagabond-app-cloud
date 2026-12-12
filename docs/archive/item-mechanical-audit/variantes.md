# Propriedades de armas, materiais e variantes do Inventário

[Índice](README.md) · [Cobertura mestra](coverage.md)

## Propriedades de armas

<a id="propriedade-cleave"></a>

### Golpe Amplo · Cleave

**Fonte.** Alpha 5 p. 76. [Catálogo PT](../../../packages/rulebook/src/gear.ts) · [Catálogo EN](../../../packages/rulebook/src/gear-en.ts)

**Regra PT.** Ao atacar, ignore os efeitos de estar flanqueado. Para cada redução de um tamanho no dado, você pode atingir outro alvo ao alcance.

**Regra EN.** When attacking, ignore the effects of being flanked. Each step you reduce the die size lets you hit one additional target within reach.

**Hoje · Texto e controles genéricos.** O perfil expõe Golpe Amplo e marca a exigência de treino. A seleção de alvos adicionais e o flanqueamento ficam na mesa.

**Deixar manual.** Usar o dado do perfil e reduzir categorias por decisão explícita quando houver alvos no alcance. Nenhum botão por arma. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Perfil derivado](../../../packages/domain/src/gear.ts) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx) · [Rolador](../../../packages/domain/src/quick-roll.ts)

<a id="propriedade-defense"></a>

### Defesa · Defense

**Fonte.** Alpha 5 p. 76. [Catálogo PT](../../../packages/rulebook/src/gear.ts) · [Catálogo EN](../../../packages/rulebook/src/gear-en.ts)

**Regra PT.** Faça um Teste de ataque em lugar de um Teste de Resistência de Reflexo. Se passar, role o dado de dano de cada arma equipada com Defesa e reduza o dano recebido pelo maior resultado. Com um crítico, pode somar o atributo à redução de dano.

**Regra EN.** Make an Attack Check in place of a Reflex Save. On a pass, roll the damage die of each equipped Defense weapon and reduce incoming damage by the highest roll. On a Crit, you can add the Stat to the damage reduction.

**Hoje · Parcial.** A ficha informa a Defesa treinada e Mestre do Escudo. Na Mesa existe registro de Teste e redução de Guarda. Em Jogar falta preparar os dados das armas equipadas como uma operação de Defesa.

**Implementar.** Usar os perfis equipados e treinos para preparar o teste e a redução pelo maior dado, com seleção explícita de crítico e atributo, sem aplicar dano recebido. Impacto, intrusão e esforço — Alto quando a propriedade é usada · intrusão baixa · esforço médio. [Perfil derivado](../../../packages/domain/src/gear.ts) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx) · [Rolador](../../../packages/domain/src/quick-roll.ts)

- [ ] Aprovar a aplicação de E1 a Defesa. Ver [decisão conjunta](owner-review.md#e1).

<a id="propriedade-grapple"></a>

### Agarrar · Grapple

**Fonte.** Alpha 5 p. 76. [Catálogo PT](../../../packages/rulebook/src/gear.ts) · [Catálogo EN](../../../packages/rulebook/src/gear-en.ts)

**Regra PT.** Você pode agarrar com o Teste de ataque, sem causar dano. O alvo deve estar ao alcance e ter no máximo um tamanho acima do seu. Ele fica Contido até sair do alcance. Mover um alvo menor consigo não custa Velocidade extra. Para mover a si e um alvo do seu tamanho ou maior, gaste movimento em dobro. Inimigos agarram ao aplicar um efeito que causa Contido. Um herói agarrado pode usar uma Ação para fazer um Teste de Resistência de Fortitude ou Reflexo. Se passar, escapa e recupera metade da velocidade. Um inimigo agarrado pode usar uma Ação para obrigar o herói a fazer o teste. Se o herói falhar, o inimigo escapa e recupera metade da velocidade.

**Regra EN.** Use an Attack Check to grapple without dealing damage. The Target must be within reach and at most one Size larger. It becomes Restrained until out of reach. Moving with a smaller Target costs no extra Speed. Spend double movement to move yourself and a Target of your Size or larger. Enemies initiate a grapple with an effect that causes Restrained. A grappled Hero can take an Action to make an Endure or Reflex Save. On a pass, the Hero escapes and regains half their Speed. A grappled enemy can take an Action to force the Hero to make the Check. On a failure, the enemy escapes and regains half its Speed.

**Hoje · Texto e controles genéricos.** A propriedade aparece nos ataques e manobras. Alcance, tamanho e posição relativa não são determinados pela ficha do jogador.

**Deixar manual.** Tratar a tentativa como Teste sem dano, com alvos e movimento definidos manualmente. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Perfil derivado](../../../packages/domain/src/gear.ts) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx) · [Rolador](../../../packages/domain/src/quick-roll.ts)

<a id="propriedade-keen"></a>

### Afiada · Keen

**Fonte.** Alpha 5 p. 76. [Catálogo PT](../../../packages/rulebook/src/gear.ts) · [Catálogo EN](../../../packages/rulebook/src/gear-en.ts)

**Regra PT.** O Teste de ataque obtém crítico com um resultado um ponto menor no dado.

**Regra EN.** Lower by 1 the unmodified roll needed to Crit on your Attack Check.

**Hoje · Implementado.** O limiar reduz em 1 quando há treinamento. Atirador de Elite, Mira Letal e outros modificadores somam independentemente quando elegíveis.

**Manter.** Conservar a derivação e o limiar na linha de Ataques. Maestria entra no candidato R1. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Perfil derivado](../../../packages/domain/src/gear.ts) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx) · [Rolador](../../../packages/domain/src/quick-roll.ts)

<a id="propriedade-long"></a>

### Longa · Long

**Fonte.** Alpha 5 p. 76. [Catálogo PT](../../../packages/rulebook/src/gear.ts) · [Catálogo EN](../../../packages/rulebook/src/gear-en.ts)

**Regra PT.** Dobre o alcance da arma.

**Regra EN.** Double the weapon’s Range.

**Hoje · Implementado.** Amplia o limite numérico no ataque treinado. A referência conserva o requisito de treino.

**Manter.** Conservar o limite em pés e sua conversão na ficha. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Perfil derivado](../../../packages/domain/src/gear.ts) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx) · [Rolador](../../../packages/domain/src/quick-roll.ts)

<a id="propriedade-thrown"></a>

### Arremessável · Thrown

**Fonte.** Alpha 5 p. 76. [Catálogo PT](../../../packages/rulebook/src/gear.ts) · [Catálogo EN](../../../packages/rulebook/src/gear-en.ts)

**Regra PT.** Você pode arremessar a arma a alcance Próximo, ou a alcance Distante com Desvantagem. Pode sacá-la do inventário como parte do ataque e usar esta propriedade mesmo sem treinamento.

**Regra EN.** Throw the weapon at a Near Target, or at a Far Target with Hinder. You can draw the weapon from inventory as part of the attack and can use this property even without Training.

**Hoje · Implementado.** Disponível mesmo sem treino. A ficha prepara o ataque pela carga quando há mão para sacá-lo. A mira e a distância do alvo são declaradas.

**Manter.** Conservar o uso do perfil, com consumo unitário apenas onde a regra do item o determina, como em A1. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Perfil derivado](../../../packages/domain/src/gear.ts) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx) · [Rolador](../../../packages/domain/src/quick-roll.ts)

<a id="propriedade-vicious"></a>

### Brutal · Vicious

**Fonte.** Alpha 5 p. 76. [Catálogo PT](../../../packages/rulebook/src/gear.ts) · [Catálogo EN](../../../packages/rulebook/src/gear-en.ts)

**Regra PT.** Um crítico com esta arma causa um dado de dano extra.

**Regra EN.** A Crit with this weapon deals one extra damage die.

**Hoje · Parcial.** Exibe o dado extra na descrição de crítico. A Fibra já usa um perfil de crítico específico; no ataque normal de outras classes a rolagem extra é manual.

**Implementar.** Generalizar a preparação de crítico para armas que podem usar Brutal, preservando Fibra e dados já diferenciados. Impacto, intrusão e esforço — Alto quando a propriedade é usada · intrusão baixa · esforço médio. [Perfil derivado](../../../packages/domain/src/gear.ts) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx) · [Rolador](../../../packages/domain/src/quick-roll.ts)

- [ ] Aprovar a aplicação de E1 a Brutal. Ver [decisão conjunta](owner-review.md#e1).


## Materiais de equipamento

<a id="metal-adamant"></a>

### Adamante · Adamant

**Fonte.** Alpha 5 p. 74. [Catálogo PT](../../../packages/rulebook/src/gear.ts) · [Catálogo EN](../../../packages/rulebook/src/gear-en.ts)

**Regra PT.** Multiplicador ×50. Ocupa 1 espaço a mais para equipar. Uma armadura recebe +1 em Armadura. Uma arma recebe +1 no dano.

**Regra EN.** Takes one more Slot to equip. Armor gains +1 Armor and weapons gain +1 damage.

**Hoje · Implementado.** Aplica multiplicador ×50, +1 espaço equipado, +1 Armadura ou +1 dano fixo no perfil.

**Manter.** Preservar a diferença entre carga e ocupação ao equipar. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Perfil derivado](../../../packages/domain/src/gear.ts) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx) · [Rolador](../../../packages/domain/src/quick-roll.ts)

<a id="metal-bronze"></a>

### Bronze · Bronze

**Fonte.** Alpha 5 p. 74. [Catálogo PT](../../../packages/rulebook/src/gear.ts) · [Catálogo EN](../../../packages/rulebook/src/gear-en.ts)

**Regra PT.** Material mundano com preço ×1.

**Regra EN.** Material identity and price multiplier only.

**Hoje · Implementado.** Variante mundana com multiplicador ×1 e sem ajuste adicional.

**Manter.** Manter identificação e preço. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Perfil derivado](../../../packages/domain/src/gear.ts) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx) · [Rolador](../../../packages/domain/src/quick-roll.ts)

<a id="metal-cold-iron"></a>

### Ferro frio · Cold Iron

**Fonte.** Alpha 5 p. 74. [Catálogo PT](../../../packages/rulebook/src/gear.ts) · [Catálogo EN](../../../packages/rulebook/src/gear-en.ts)

**Regra PT.** Multiplicador ×20. Féricos têm Fraqueza ao dano deste metal. Uma Fraqueza ignora Armadura e Imunidade e causa um dado de dano a mais.

**Regra EN.** Fae are Weak to this metal’s damage. A Weakness ignores Armor and Immunity and deals one extra damage die.

**Hoje · Texto e controles genéricos.** Multiplicador ×20. A descrição conserva Fraqueza dos Féricos. O rolador pode receber o dado extra escolhido pelo jogador.

**Deixar manual.** Imunidade e Armadura do alvo permanecem manual quando o tipo do Ser depende da cena. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Perfil derivado](../../../packages/domain/src/gear.ts) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx) · [Rolador](../../../packages/domain/src/quick-roll.ts)

<a id="metal-gold"></a>

### Ouro · Gold

**Fonte.** Alpha 5 p. 74. [Catálogo PT](../../../packages/rulebook/src/gear.ts) · [Catálogo EN](../../../packages/rulebook/src/gear-en.ts)

**Regra PT.** Multiplicador ×100. O dado de dano de uma arma é um Dado de Contagem Regressiva. Uma armadura perde 1 ponto de Armadura depois de sofrer dano e quebra ao chegar a 0.

**Regra EN.** A weapon’s damage die becomes a Countdown Die. Armor loses 1 Armor after taking damage, breaking at 0.

**Hoje · Parcial.** Multiplicador ×100. O perfil imprime Cd e envia um dado de tamanho inicial ao rolador, mas não persiste a redução por cópia. A Armadura dourada mantém o mesmo valor depois que o jogador baixa PV.

**Implementar.** Registrar um dado/valor regressivo por cópia e atualizar sob confirmação explícita, com possibilidade de retirar ou reparar a peça conforme a regra confirmada. Impacto, intrusão e esforço — Moderado · intrusão baixa · esforço médio. [Perfil derivado](../../../packages/domain/src/gear.ts) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx) · [Rolador](../../../packages/domain/src/quick-roll.ts)

- [ ] Aprovar a aplicação de E3 a Ouro. Ver [decisão conjunta](owner-review.md#e3).

<a id="metal-iron"></a>

### Ferro · Iron

**Fonte.** Alpha 5 p. 74. [Catálogo PT](../../../packages/rulebook/src/gear.ts) · [Catálogo EN](../../../packages/rulebook/src/gear-en.ts)

**Regra PT.** Material mundano com preço ×1.

**Regra EN.** Material identity and price multiplier only.

**Hoje · Implementado.** Variante mundana com multiplicador ×1 e sem ajuste adicional.

**Manter.** Manter identidade de material e preço. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Perfil derivado](../../../packages/domain/src/gear.ts) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx) · [Rolador](../../../packages/domain/src/quick-roll.ts)

<a id="metal-silver"></a>

### Prata · Silver

**Fonte.** Alpha 5 p. 74. [Catálogo PT](../../../packages/rulebook/src/gear.ts) · [Catálogo EN](../../../packages/rulebook/src/gear-en.ts)

**Regra PT.** Multiplicador ×10. O dano deste metal ignora a Imunidade de Infernais, Licantropos e Mortos-Vivos.

**Regra EN.** Damage from this metal ignores the Immunity of Hellspawn, Lycanthropes, and Undead.

**Hoje · Implementado.** Multiplicador ×10 e texto de Imunidade ignorada para os tipos aplicáveis.

**Manter.** Conservar a distinção de material, Bênção e Óleo da Unção. A composição de ataques deve mostrar a qualificação comum. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Perfil derivado](../../../packages/domain/src/gear.ts) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx) · [Rolador](../../../packages/domain/src/quick-roll.ts)

<a id="metal-mythral"></a>

### Mitral · Mythral

**Fonte.** Alpha 5 p. 74. [Catálogo PT](../../../packages/rulebook/src/gear.ts) · [Catálogo EN](../../../packages/rulebook/src/gear-en.ts)

**Regra PT.** Multiplicador ×50. Ocupa 1 espaço a menos para equipar. Reduza em um tamanho o dado de dano da arma.

**Regra EN.** Takes one fewer Slot to equip. Reduce a weapon’s damage die by one size.

**Hoje · Implementado.** Multiplicador ×50, −1 espaço equipado e −1 categoria no dado da arma.

**Manter.** Preservar o ajuste de categoria e espaço, respeitando o piso atual da ficha. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Perfil derivado](../../../packages/domain/src/gear.ts) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx) · [Rolador](../../../packages/domain/src/quick-roll.ts)

<a id="metal-orichalcum"></a>

### Oricalco · Orichalcum

**Fonte.** Alpha 5 p. 74. [Catálogo PT](../../../packages/rulebook/src/gear.ts) · [Catálogo EN](../../../packages/rulebook/src/gear-en.ts)

**Regra PT.** Multiplicador ×50. Ocupa 1 espaço a mais para equipar. Aumente em um tamanho o dado de dano da arma.

**Regra EN.** Takes one more Slot to equip. Increase a weapon’s damage die by one size.

**Hoje · Implementado.** Multiplicador ×50, +1 espaço equipado e +1 categoria no dado da arma.

**Manter.** Preservar o ajuste de categoria e espaço. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Perfil derivado](../../../packages/domain/src/gear.ts) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx) · [Rolador](../../../packages/domain/src/quick-roll.ts)

<a id="metal-steel"></a>

### Aço · Steel

**Fonte.** Alpha 5 p. 74. [Catálogo PT](../../../packages/rulebook/src/gear.ts) · [Catálogo EN](../../../packages/rulebook/src/gear-en.ts)

**Regra PT.** Material mundano com preço ×1.

**Regra EN.** Material identity and price multiplier only.

**Hoje · Implementado.** Variante mundana com multiplicador ×1 e sem ajuste adicional.

**Manter.** Manter identidade de material e preço. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Perfil derivado](../../../packages/domain/src/gear.ts) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx) · [Rolador](../../../packages/domain/src/quick-roll.ts)

## Perfis derivados e itens que compartilham cadastro

| Entrada | Regra e fonte | Uso atual e recomendação |
|---|---|---|
| <a id="derivado-desarmado"></a>Desarmado · Unarmed | Alpha 5 pp. 13 e 76. Corpo a corpo, 1 fixo, Briga, Agarrar, mão livre. | Perfil em Ataques quando há mão livre; Vicious, Campeão e configurações de Pugilista já usam os modificadores aprovados. Manter. |
| <a id="derivado-adaga-ritual"></a>Adaga Ritual · Athame | Alpha 5 p. 64. Uma Adaga ritualizada é Relíquia, Foco e usa Lealdade quando vinculada. | A ficha deriva a cópia, conserva o material, contabiliza Vínculo e dá a orientação para arremesso. Manter; precedente para item com forma base. |
| <a id="derivado-marreta-organica"></a>Marreta Orgânica · Organic Maul | O efeito deriva de Brutamontes e disponibiliza perfil próprio com d4, Briga, duas mãos, Imediato e Defesa. [Talento](../play-mechanical-audit/general.md#general-bully) | Usa as regras reativas de mãos, impedimentos e forma. Não é compra nem estoque. Manter. |
| <a id="derivado-cartomancia"></a>Arma de Cartomancia · Cardistry weapon | Alpha 5, pp. 65 e 67. Baralhos usam o perfil de Adaga com perícia de Conjuração da habilidade. | O perfil é derivado sobre os três baralhos reais e também sobre os baralhos personalizados. Arremesso e Afiada aparecem na ficha. Manter as pilhas do sorteador separadas de ataques. |
| <a id="derivado-improvisada"></a>Arma improvisada · Crude weapon | Alpha 5, p. 76. Equivalente a uma arma próxima, pode atacar com Ofício e quebra em resultado de dano 1. | A arma comparável pode ser registrada como customizada. A quebra e a escolha de Ofício são decisões manuais; o customizador atual limita perícias estruturadas a Briga, Armas Brancas, Acuidade e Pontaria. Sem novo botão de classe. |
| <a id="identidade-spellbook"></a>Livro de feitiços · Spellbook | O mesmo ID existe no estoque (pp. 79, 106) e na Referência de Relíquias. | São duas ocorrências de catálogo para uma identidade. A linha de estoque é Foco; o vínculo de inscrições é o candidato R3. |
| <a id="identidade-velas"></a>Vela · Candle / Candle, Basic | Duas linhas impressas de preço e Espaço, pp. 79 e 83–84. | IDs candle e candle-basic ficam separados. A nota de decisão editorial evita escolher equivalência sem arbitragem. |
| <a id="identidade-oleos"></a>Frasco de óleo · Oil Flask / Oil, Basic | Linhas distintas de pp. 78 e 84–85. Só o óleo alquímico tem a regra completa de combustível e aplicação. | Ambos entram hoje em revestimento por arma. A consulta do frasco preserva a divergência de fonte. Confirmar se o frasco avulso equivale ao preparado antes de aplicar efeito de ignição. |
| <a id="identidade-variantes-personalizadas"></a>Arma, armadura, ferramenta, Foco, instrumento ou transporte personalizado | Nome e regra são criados pelo jogador, com campos estruturados predefinidos. | Nenhum catálogo finito de nomes pode ser enumerado. Os tipos correspondem aos controles de carga, mãos e roupa, Foco, dados, munições e Relíquias descritos. [Modelo customizado](../../../packages/domain/src/custom-gear.ts) |
| <a id="identidade-focos"></a>Sugestões de Foco · Trinket examples | P. 92, exemplos arcanos, divinos, ocultos e primais. | São aparências do mesmo Foco, não estoque nem perfis extras. Manter nomes e sorteio na referência. [Sugestões](../../../packages/rulebook/src/magic.ts#L712) |

Os pacotes iniciais são conjuntos de aquisição. Confira a lista abaixo com suas composições explícitas. Variação, quantidade ou lote de um item não cria outro perfil funcional. A opção Básico não corresponde a um resultado no d66. [Catálogo de pacotes](../../../packages/rulebook/src/gear.ts#L2553)

| Pacote | d66 | Itens registrados |
|---|---|---|
| Básico · Basic | — | Itens comuns |
| Alquimista · Alchemist | 11 | alchemy-tools, materials ×10 (10 p por unidade), light-armor |
| Assassino · Assassin | 12 | alchemy-tools, materials ×10 (10 p por unidade), dagger ×2, poison-basic, light-armor |
| Astrônomo · Astronomer | 13 | trinket, telescope, astrolabe, map-case |
| Ferreiro · Blacksmith | 14 | warhammer, heavy-armor, blacksmithing-tools, materials ×5 (10 p por unidade) |
| Caçador de recompensas · Bounty Hunter | 15 | rifle, handgun, bullet-box, rope, manacles, lockpick ×3, light-armor |
| Brigão · Brawler | 16 | caestus ×2, medium-armor, tankard |
| Charlatão · Charlatan | 21 | club, dagger, light-armor, loaded-dice, playing-cards |
| Vigarista · Conman | 22 | dagger ×2, light-armor, loaded-dice, marked-cards |
| Cozinheiro · Cook | 23 | cooking-tools, ingredients ×10 (10 p por unidade), flour, mess-kit, iron-pan |
| Cortesã · Courtesan | 24 | perfume, dagger ×2, makeup-kit, common-wine-bottle |
| Devoto · Devout | 25 | trinket, incense ×20, light-armor, holy-water, oil-anointing |
| Artista · Entertainer | 26 | shortsword, light-armor, costume, lute |
| Emissário · Envoy | 31 | shortsword, light-armor, map-case, quill, writing-ink, parchment ×10 |
| Vidente · Fortune Teller | 32 | trinket, tarot-cards, dagger ×2, light-armor |
| Gladiador · Gladiator | 33 | poleblade, shield, light-armor |
| Eremita · Hermit | 34 | staff, herbalism-tools, materials ×5 (10 p por unidade), hooded-lantern, tarot-cards |
| Salteador · Highwayman | 35 | sawn-off-shotgun, shell-box, light-armor, dagger ×2 |
| Investigador · Investigator | 36 | handgun, bullet-box, dagger ×2, magnifying-glass, light-armor |
| Cavaleiro · Knight | 41 | longsword, shield, heavy-armor |
| Mago · Mage | 42 | trinket ×2, robe, blank-book, scribing-tools |
| Mineiro · Miner | 43 | light-hammer ×2, pickaxe, jeweler-tools, light-armor |
| Monge · Monk | 44 | katar ×2, staff, light-armor |
| Músico · Musician | 45 | lute, sheet-music-book, shortsword, light-armor |
| Nobre · Noble | 46 | shortsword, handgun, bullet-box, formal-clothes, mirror, signet-ring |
| Nômade · Nomad | 51 | staff, dagger ×2, shortbow, quiver |
| Ocultista · Occultist | 52 | trinket, dagger ×2, herbalism-tools, materials ×10 (10 p por unidade) |
| Médico · Physician | 53 | med-kit, herbalism-tools, materials ×5 (10 p por unidade), antitoxin ×2 |
| Batedor · Scout | 54 | longbow, quiver, light-armor, compass |
| Marinheiro · Seaman | 55 | handgun, bullet-box, shortsword, light-armor, net |
| Mercenário · Sellsword | 56 | longsword, shield, medium-armor |
| Sentinela · Sentinel | 61 | greatshield, heavy-armor |
| Espião · Spy | 62 | dagger, garrote, makeup-kit, light-armor, formal-clothes |
| Armadilheiro · Trapper | 63 | longbow, quiver, hunting-trap, leatherworking-tools, light-armor |
| Engenhoqueiro · Tinker | 64 | tinker-tools, materials ×10 (10 p por unidade), crossbow, bolt-case |
| Guerreiro · Warrior | 65 | greataxe, javelin ×2, light-armor |
| Vigia · Watchman | 66 | club, light-crossbow, bolt-case, medium-armor, hooded-lantern, oil-basic |


## Casos editoriais de equipamento

| Entrada | Alpha 5 | Texto vigente | Decisão |
|---|---|---|---|
| Vela comum | pp. 79, 83, 84 | A lista de livros e magia dá 50 cobres e 0 espaços para a vela. A tabela alquímica dá 1 cobre para a vela básica e a regra geral alquímica indica 1 espaço. Confirme se são versões distintas ou linhas conflitantes. | Comparar [Vela comum](equipamento.md#equipamento-candle) e [Vela básica](alquimia.md#alquimia-candle-basic). Decisão de fonte. |
| Óleo no frasco | pp. 78, 84, 85 | A lista de alquimia e medicina cobra 1 prata pelo frasco de óleo. A tabela alquímica cobra 10 pratas pelo óleo básico e só ele tem o efeito detalhado de combustível. Confirme se o frasco avulso é do mesmo óleo quando seu efeito importar. | Comparar [Frasco de óleo](equipamento.md#equipamento-oil-flask) e [Óleo básico](alquimia.md#alquimia-oil-basic). Decisão de fonte. |
| Perfil do garrote | pp. 75, 77, 114 | O pacote de Espião contém um garrote. A tabela de armas não informa seu perfil. O ataque de um inimigo com garrote tem regras de inimigo; combine o perfil do item com o mestre antes de usá-lo como arma. | Sem perfil de jogador. Ver [Garrote](equipamento.md#equipamento-garrote). |
| Lotes de materiais fracionários | pp. 19, 75, 78, 188 | Materiais de fabricação são vendidos em lotes de valor à escolha. Ingredientes de cozinha são vendidos por punhado: 10 punhados custam 1 ouro. Para a carga, some o valor restante de cada tipo separadamente e conte 1 espaço por ouro completo, sem arredondar para cima. Ambos podem ser usados em alquimia e na Transmutação Mercantil. | Manter valor fracionário separado por tipo. Ver [Materiais](equipamento.md#equipamento-materials) e [Ingredientes](equipamento.md#equipamento-ingredients). |
| Fabricação em metal | pp. 74, 76, 77 | O preço por metal vale para armas fabricadas com esse metal. A tabela desta arma não especifica uma construção metálica. Confirme a variante com a mesa antes de comprar. | Manter a confirmação da mesa para a variante ambígua, sem converter uma arma de construção incerta por padrão. |
| Disponibilidade do livro de feitiços | pp. 79, 106 | O preço de 30 ouros vem com um asterisco. Os feitiços inscritos têm seu próprio valor. A aquisição e o conteúdo da relíquia dependem do mestre. | Ver [compra e carga](equipamento.md#equipamento-spellbook) e [descrição como Relíquia](reliquias.md#reliquias-spellbook). R3 só trata a rota de Conjuração. |

<a id="tabelas-e-subtipos-de-reliquia"></a>

## Tabelas e subtipos de Relíquia

Os resultados abaixo pertencem aos verbetes existentes. O sorteador genérico permite rolar d66 ou tirar uma carta, e as tabelas podem ser consultadas na Referência. Os resultados de mesa dependem de declaração. R2 limita-se a cargas onde listadas e R3 às Conjurações com dados armazenados. A variante aplicável dos Pergaminhos de proteção cobre Infernais e Mortos-Vivos ou Divinos e Feéricos. O verbete descreve ambas. [Pergaminho de proteção](reliquias.md#reliquias-protection-scroll) · [Tabelas de Relíquias](../../../packages/rulebook/src/relic-tables.ts) · [Sorteios do mestre](../../../packages/rulebook/src/gm-random-tables.ts)

### Cartas do baralho · Cards in the deck

| Resultado PT · EN | Regra PT | Regra EN |
|---|---|---|
| Equilíbrio (A Justiça) · Balance (Justice) | Escolha três Relíquias que tenham bônus. Aumente cada bônus em 1. | Choose three Relics that already have bonuses. Increase each bonus by 1. |
| Cometa (O Mundo) · Comet (The World) | Ganhe um nível se derrotar sem ajuda o próximo Inimigo que encontrar. | Gain one level by defeating the next Enemy you meet without help. |
| Masmorra (A Imperatriz) · Donjon (The Empress) | Deixe cair o inventário, esqueça como Conjurar e seja teleportado a uma prisão. O baralho desaparece e ninguém pode tirar outras cartas. | Drop your inventory, forget how to Cast and teleport to a prison. The deck vanishes and no more cards can be drawn. |
| Destinos (Os Enamorados) · Fates (The Lovers) | Em uma ocasião futura, evite uma situação ou seu desfecho. | On one future occasion, avoid a situation or its outcome. |
| Chamas (O Diabo) · Flames (The Devil) | Um Infernal poderoso o toma como Inimigo e procura arruinar sua vida. | A powerful Hellspawn makes you its Enemy and seeks to ruin your life. |
| Tolo (O Louco) · Fool (The Fool) | Perca um nível e tire outra carta. O Tolo desaparece para sempre. | Lose one level and draw another card. The Fool disappears forever. |
| Gema (A Roda da Fortuna) · Gem (The Wheel of Fortune) | Aparecem d66 gemas de 100 ouros cada e d66 joias de 200 ouros cada. | D66 gems worth 100 gold each and d66 pieces of jewelry worth 200 gold each appear. |
| Idiota (A Temperança) · Idiot (Temperance) | Perca d6 de Razão. Se chegar a 0, morra. Pode tirar outra carta. | Lose d6 Reason. If it reaches 0, you die. You may draw another card. |
| Bufão (O Hierofante) · Jester (The Hierophant) | Ganhe um nível ou tire duas cartas. O Bufão desaparece para sempre. | Gain one level or draw two cards. The Jester disappears forever. |
| Chave (A Sacerdotisa) · Key (The High Priestess) | Uma Relíquia Lendária que você escolher aparece na sua mão, exceto este baralho. | A Fabled Relic of your choice appears in your hand, except for this deck. |
| Cavaleiro (A Força) · Knight (Strength) | Um campeão Aliado passa a servir como companheiro sob seu comando. | An Ally champion serves as a companion and obeys your commands. |
| Medusa (O Mago) · Medusa (The Magician) | Uma maldição aplica −2 a todas as suas Resistências. | A curse applies −2 to all your Saves. |
| Lua (A Lua) · Moon (The Moon) | Receba três desejos. Use-os dentro de uma Cena. | Receive three wishes to use within one Scene. |
| Traidor (O Enforcado) · Rogue (The Hanged Man) | Um amigo passa a odiá-lo para sempre. Você só descobre na pior hora. | A friend comes to hate you permanently. Their hatred is revealed at the worst time. |
| Ruína (A Torre) · Ruin (The Tower) | Perca todas as terras, posses e riquezas. | Lose all your land, possessions and wealth. |
| Caveira (A Morte) · Skull (Death) | Um ceifador sombrio aparece e o ataca. Para cada ser que tentar ajudar, aparece outro ceifador e o ataca. | A grim reaper appears and attacks you. Another appears and attacks each Being that tries to help. |
| Estrela (A Estrela) · Star (The Star) | Aumente em 1 um atributo de sua escolha. | Increase one Stat of your choice by 1. |
| Sol (O Sol) · Sun (The Sun) | Ganhe um nível e uma Relíquia de sua escolha que não seja Lendária. | Gain one level and choose one non-Fabled Relic. |
| Garras (O Julgamento) · Talons (Judgement) | As Relíquias que você possui desaparecem imediatamente e em definitivo. | All Relics you own disappear immediately and permanently. |
| Trono (O Imperador) · Throne (The Emperor) | Seu Carisma sobe para 7 e você se torna dono de uma fortaleza. | Your Presence rises to 7 and you become the owner of a keep. |
| Vizir (O Eremita) · Vizier (The Hermit) | Faça agora ou no futuro uma pergunta. O mestre dá a resposta mais verdadeira e completa possível. | Ask one question now or later. The GM answers as truthfully and fully as possible. |
| Vazio (O Carro) · Void (The Chariot) | Sua alma é aprisionada num lugar escolhido pelo mestre e deixa seu corpo vazio. Uma missão pode resgatá-la. O baralho desaparece e ninguém pode tirar outras cartas. | Your soul leaves your body and is trapped in a prison chosen by the GM. A quest may recover it. The deck vanishes and no more cards can be drawn. |

### Cores do orbe · Orb colors

| Resultado PT · EN | Regra PT | Regra EN |
|---|---|---|
| 1 · Vermelho · 1 · Red | Combustão | Burn |
| 2 · Laranja · 2 · Orange | Ressoar | Amplify |
| 3 · Amarelo · 3 · Yellow | Relâmpago | Zap |
| 4 · Verde · 4 · Green | Brotar | Sprout |
| 5 · Azul · 5 · Blue | Congelar | Freeze |
| 6 · Índigo · 6 · Indigo | Escudo Arcano | Ward |
| 7 · Violeta · 7 · Violet | Rajada Cromática | Color |
| 8 · Especial · 8 · Special | Role duas vezes de novo, repetindo qualquer 8. O orbe assume ambas as cores. Ao Conjurar um dos feitiços, é possível Conjurar o outro como parte da mesma Ação. | Roll twice more, rerolling 8s. The orb takes both colors. Casting either Spell lets you Cast the other as part of the same Action. |

### Valor de um pergaminho de feitiço · Spell scroll value

| Resultado PT · EN | Regra PT | Regra EN |
|---|---|---|
| 0 · 0 | 10 ouros | 10 gold |
| 1 · 1 | 25 ouros | 25 gold |
| 2 · 2 | 250 ouros | 250 gold |
| 3 · 3 | 500 ouros | 500 gold |
| 4 · 4 | 1.000 ouros | 1,000 gold |
| 5 · 5 | 5.000 ouros | 5,000 gold |
| 6 · 6 | 10.000 ouros | 10,000 gold |
| 7+ · 7+ | +10.000 ouros por Mana | +10,000 gold per Mana |

### Efeitos da Varinha das Maravilhas · Wonder Wand effects

| Resultado PT · EN | Regra PT | Regra EN |
|---|---|---|
| 11–12 · 11–12 | Escuridão mágica em uma Esfera de 20 pés por 1 minuto. | Magical darkness fills a 20-foot Sphere for 1 Minute. |
| 13–14 · 13–14 | Seres Próximos ficam Vulneráveis a ataques por 1 minuto. | Near Beings are Vulnerable to attacks for 1 Minute. |
| 15–16 · 15–16 | Causa 4d6 de dano e Em Chamas (Cd4, ou até apagar) em uma Esfera de 20 pés. | Deals 4d6 damage and Burning (Cd4, or until doused) in a 20-foot Sphere. |
| 21–22 · 21–22 | Reduz à metade a Velocidade de seres Próximos por 1 minuto. | Halves the Speed of Near Beings for 1 Minute. |
| 23–24 · 23–24 | Preenche uma Esfera de 20 pés com o efeito de Gás Tóxico. | Fills a 20-foot Sphere with the effect of Gas. |
| 25–26 · 25–26 | Você fica Atordoado por 1 Rodada. | You are Dazed for 1 Round. |
| 31–32 · 31–32 | Ventos fortes empurram tudo em uma Linha entre você e o ponto. | Strong winds push everything back along a Line from you to the point. |
| 33–34 · 33–34 | Você fica Em Fúria por 1 Rodada. | You are Berserk for 1 Round. |
| 35–36 · 35–36 | Chove forte num raio de 60 pés por 1 minuto. | Heavy rain falls within 60 feet for 1 Minute. |
| 41–42 · 41–42 | Borboletas gigantes preenchem um raio de 30 pés em torno do ponto. | Giant butterflies fill a 30-foot radius around the point. |
| 43–44 · 43–44 | Conjura Relâmpago em Linha entre você e o ponto, causando 4d6 de dano. | Casts Zap in a Line from you to the point for 4d6 damage. |
| 45–46 · 45–46 | Seu tamanho se torna Pequeno (Cd4). | Your size becomes Small (Cd4). |
| 51–52 · 51–52 | O ser mais próximo aumenta um tamanho, assim como seus dados de dano de ataque, por 1 minuto. | The nearest Being grows one size and its attack damage dice grow one size for 1 Minute. |
| 53–54 · 53–54 | Uma fera aleatória da tabela da Poção de Metamorfose aparece no espaço livre mais próximo. | A random Beast from the Polymorph Potion table appears in the closest open space. |
| 55–56 · 55–56 | Capim alto recobre a área num raio de 60 pés. | Tall grass covers the area within 60 feet. |
| 61–62 · 61–62 | Desaparece um objeto nas imediações de tamanho Grande ou menor. | A nearby Large or smaller object disappears. |
| 63–64 · 63–64 | O ser mais próximo se transforma em uma fera aleatória da tabela da Poção de Metamorfose. | The nearest Being becomes a random Beast from the Polymorph Potion table. |
| 65–66 · 65–66 | O ser mais próximo é amaldiçoado e vira pedra ao fim do próximo Turno dele. | The nearest Being is cursed and turns to stone at the end of its next Turn. |

### Poção de Metamorfose · Potion of Polymorph

| d66 | Fera PT | Beast EN |
|---|---|---|
| 11 | Sapo | Toad |
| 12 | Ovelha | Sheep |
| 13 | Galinha | Chicken |
| 14 | Raposa | Fox |
| 15 | Javali | Boar |
| 16 | Falcão | Hawk |
| 21 | Cabra | Goat |
| 22 | Rato | Rat |
| 23 | Texugo | Badger |
| 24 | Polvo | Octopus |
| 25 | Coelho | Rabbit |
| 26 | Coruja | Owl |
| 31 | Camelo | Camel |
| 32 | Cavalo | Horse |
| 33 | Lhama | Llama |
| 34 | Gato | Cat |
| 35 | Crocodilo | Crocodile |
| 36 | Vaca | Cow |
| 41 | Alce | Moose |
| 42 | Uapiti | Elk |
| 43 | Aranha Gigante | Giant Spider |
| 44 | Víbora | Viper |
| 45 | Lobo | Wolf |
| 46 | Macaco | Ape |
| 51 | Golfinho | Dolphin |
| 52 | Pombo | Pigeon |
| 53 | Tigre | Tiger |
| 54 | Leão | Lion |
| 55 | Touro | Bull |
| 56 | Tubarão | Shark |
| 61 | Águia | Eagle |
| 62 | Urso | Bear |
| 63 | Elefante | Elephant |
| 64 | Caranguejo | Crab |
| 65 | Enguia Elétrica | Electric Eel |
| 66 | Tiranossauro | Tyrannosaurus |

Ver a duração e o gatilho do d66 no verbete. As 36 faces são variantes de uma poção. A Varinha das maravilhas tem 18 efeitos que cobrem as 36 faces do seu d66. Um sorteio não acrescenta uma entrada ao catálogo. [Poção de Metamorfose](alquimia.md#alquimia-potion-polymorph) · [Varinha das maravilhas](reliquias.md#reliquias-wonder-wand)
