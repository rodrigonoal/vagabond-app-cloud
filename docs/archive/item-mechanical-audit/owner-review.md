# Decisões para aprovação

[Índice](README.md) · [Cobertura por item](coverage.md) · [Fluxos e evidência](workflows.md)

Cada caixa autoriza uma mudança futura. Os verbetes apontam para as decisões correspondentes e permitem limitar o escopo aos itens desejados.

## Defeitos confirmados

<a id="e3"></a>

### E3 · Dano regressivo e desgaste do ouro

- [ ] Preservar Cd no Rolador e registrar a progressão declarada por cópia nas armas de ouro.
- [ ] Registrar o desgaste da armadura de ouro após dano declarado, usando o mesmo mecanismo de recurso por cópia.

O perfil exibe Cd4 em uma arma que normalmente teria d4. O Rolador recebe a mesma configuração de d4 comum nos dois casos. Armadura de ouro perde 1 de Armadura ao receber dano e quebra ao chegar a zero, regra sem estado por cópia. Reusar Dado Regressivo e registro de dano. Conferir independência entre cópias, progressão por uso e ausência de alterações em outros materiais. Ganho alto, intrusão baixa e esforço médio. [Regra do ouro](variantes.md#metal-gold) · [Conversão de dados](../../../packages/domain/src/quick-roll.ts#L49) · [Registro de combate](../../../packages/domain/src/sheet-tracking.ts)

<a id="r4"></a>

### R4 · Capacidade por Grau

- [ ] Representar o preço e a propriedade Capacidade por Grau no modelo existente e no editor.

Capacidade tem preço unitário por Grau e a Bolsa demonstra Grau V. O preço unitário é modelado como vetor de tamanho 1, o validador rejeita Grau V e o seletor omite o poder. Introduzir preço por Grau sem deduzir armazenamento aninhado. Conferir Grau V, salvar/reabrir e cópias distintas. Ganho alto, intrusão baixa e esforço médio. [Capacidade](poderes.md#poderes-holding) · [Bolsa](reliquias.md#reliquias-bag-of-holding) · [Editor](../../../apps/web/src/sheet/InventoryRecords.tsx#L219) · [Validador](../../../packages/rulebook/src/relic-powers.ts#L156)

<a id="f1"></a>

### F1 · Resolução de Míssil Mágico

- [ ] Abrir a resolução sem Teste de Conjuração quando o Efeito de Míssil Mágico estiver ativo.

A descrição dispensa Teste de Conjuração e o estimador reduz o dado quando o efeito é incluído. A confirmação atual abre com d20 e exige rolar ou dispensar manualmente. Usar o caminho de confirmação sem teste já presente em Imbuir. Preservar gasto, confirmação, dano e alvos declarados na mesa. Conferir Efeito, Dano e Ambos, incluindo o caminho independente de Dano. Ganho moderado, intrusão mínima e esforço baixo. [Reconciliação](feitiços.md) · [Resolução](../../../apps/web/src/sheet/SpellCastReview.tsx#L48) · [Estimador](../../../packages/domain/src/spell-calculator.ts#L218)

## Melhorias opcionais de fluxo

<a id="a1"></a>

### A1 · Arremessos alquímicos com confirmação de consumo

- [ ] Estender o perfil arremessável e oferecer gasto explícito por unidade na confirmação.

Sete itens de impacto já produzem perfis via Frasco de Vidro. Pedra Cega-Anão, Bolsa de Piche e Pedra do Trovão têm resolução de impacto, mas não viram perfil sem dano mapeado. Reusar Ataques e Rolador para Teste isolado ou Teste mais dano conforme o verbete. Manter tipo e Potência do impacto. Confirmar o uso para remover uma unidade, inclusive quando o arremesso erra. Rejeitar repetição e falta de quantidade. Reusar a transação do óleo e deixar efeitos de terceiros na mesa. Ganho alto, intrusão baixa e esforço médio. [Alquimia](alquimia.md) · [Perfis](../../../packages/domain/src/gear.ts#L88) · [Transação](../../../packages/domain/src/sheet-inventory.ts#L239)

<a id="a2"></a>

### A2 · Revestimentos locais

- [ ] Incluir óleo de unção e venenos de contato elegíveis no seletor existente, com término específico.

A aplicação de óleo em arma própria já consome uma unidade e mostra a arma e o efeito. Para unção, registrar a parte determinística da arma aplicável. Para veneno, oferecer expiração na próxima aplicação válida segundo o verbete, com confirmação explícita, mantendo condição e Resistência do alvo na mesa. Conferir armas iguais, gasto único e distinção entre Jornada e uso único. Ganho alto, intrusão baixa e esforço médio. [Óleo de unção](alquimia.md#alquimia-oil-anointing) · [Veneno básico](alquimia.md#alquimia-poison-basic) · [Beladona mortal](alquimia.md#alquimia-poison-deadly-nightshade)

<a id="a3"></a>

### A3 · Recuperação confirmada por consumível

- [ ] Unir a rolagem, recursos próprios e o consumo de Poções de Cura e Mana.
- [ ] Aplicar a mesma confirmação a Regeneração, separando gasto inicial e dado regressivo de duração.

Partir da ação de uso do Inventário e reutilizar Rolador, plano de recursos e confirmação. Manter uso resolvido na mesa e Potência onde o mapa de cura a permite. Conferir teto de PV e Mana, resultado cancelado, vários exemplares e Regeneração sem novo gasto a cada evento. Ganho alto, intrusão baixa e esforço médio. [Cura I](alquimia.md#alquimia-potion-healing-i) · [Mana I](alquimia.md#alquimia-potion-mana-i) · [Regeneração I](alquimia.md#alquimia-potion-regeneration-i) · [Dados](../../../packages/rulebook/src/alchemy-effects.ts)

<a id="a4"></a>

### A4 · Modificadores temporários próprios

- [ ] Integrar as alterações determinísticas de Diminuição, Crescimento, Voo, Força de Gigante, Invulnerabilidade I–III e Velocidade I–III.

Criar efeito temporário no ato do consumo confirmado. Reusar projeção de tamanho e deslocamento da metamorfose, modificadores e registro de duração. Conferir concorrência entre poções e benefícios permanentes, limites de atributo e restauração de derivados. Deixar gatilhos ambientais e condições de terceiros sob julgamento da mesa. Ganho alto, intrusão baixa e esforço médio a alto. [Poções](alquimia.md) · [Modificadores](../../../packages/domain/src/sheet-tracking.ts) · [Projeção de criaturas](../../../packages/domain/src/player-creatures.ts)

<a id="a5"></a>

### A5 · Formas e criatura de consumíveis

- [ ] Ligar Poção de Metamorfose à escolha de Fera ou tabela d66 existente, com consumo confirmado.
- [ ] Ligar Sopa de Homúnculo às criaturas gerenciadas, com consumidor e vínculo declarados.

Metamorfose tem projeção própria e duração de 1 hora. A variante aleatória segue o gatilho previsto. O Homúnculo já tem perfil no bestiário e só entra na ficha quando a declaração o vincular ao personagem. Reusar seletor, gerenciador e consumo. Conferir restauração da forma, PV próprios e ausência de duplicação da criatura. Ganho moderado, intrusão baixa e esforço médio. [Poção de Metamorfose](alquimia.md#alquimia-potion-polymorph) · [Sopa de Homúnculo](alquimia.md#alquimia-homunculus-soup) · [Criaturas](../../../apps/web/src/sheet/PlayCreatures.tsx)

<a id="e1"></a>

### E1 · Preparação opcional de Defesa e Brutal

- [ ] Preparar no Rolador a redução de Defesa e os dados de crítico Brutal.

Defesa já informa a substituição da Resistência. Brutal já mostra o dado extra no crítico. Reusar Ataques e Rolador para comparar resultados dos dados de Defesa das armas equipadas e oferecer soma de atributo apenas no crítico. Preparar o dado de Brutal somente mediante declaração de crítico, considerando marca e outros modificadores válidos. Ganho moderado, intrusão baixa e esforço médio. [Defesa](variantes.md#propriedade-defense) · [Brutal](variantes.md#propriedade-vicious) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx) · [Dados estruturados](../../../packages/domain/src/quick-roll.ts#L62)

<a id="r1"></a>

### R1 · Perfis de Relíquias equipadas

- [ ] Permitir que uma Relíquia identificada entre na carga como cópia equipável, com forma base, material, Vínculo e propriedades determinísticas documentadas.

Começar pelas armas e armaduras com perfil inequívoco, como Dyrnwyn e Cota de malha élfica. Depois conectar deslocamentos e modificadores locais dos verbetes marcados, distinguindo posse, equipagem, Vínculo e ativação. Usar Midas já aprovado, com bônus de catálogo uma única vez. Conferir duas cópias, importação, material, bônus e Midas. Ganho alto, intrusão baixa e esforço médio a alto. [Relíquias](reliquias.md) · [Poderes](poderes.md) · [Midas já aprovado](../play-mechanical-audit/implementation.md) · [Derivação](../../../packages/domain/src/gear.ts#L389)

<a id="r2"></a>

### R2 · Cargas por cópia para usos recorrentes

- [ ] Registrar cargas, limites e recuperação das Relíquias marcadas.

Cubo de força, Pérola Mox, Undertow, Botas aladas, Béquer do alquimista e Varinha das maravilhas têm recursos diferentes. Guardar o tipo de recurso, quantidade por cópia e gatilho de recuperação. Confirmar pelo controle que já resolve o efeito. Separar PV da barreira, cargas, limite de uso e duração. Conferir limite, recarga declarada, cancelamento e cópias independentes. Ganho alto em usos recorrentes, intrusão baixa e esforço médio a alto. [Relíquias](reliquias.md) · [Tabelas](variantes.md#tabelas-e-subtipos-de-reliquia) · [Recursos](../../../packages/domain/src/sheet-tracking.ts)

<a id="r3"></a>

### R3 · Conjurações originadas no item

- [ ] Aceitar uma fonte de Relíquia na Conjuração, com custo, parâmetros e gasto próprios.

Cajado, Orbe, Grimório, Pergaminho, Anel e varinhas marcados têm regras distintas. Reutilizar Fonte de Conjuração, Calculadora e confirmação para feitiço fixo, tutelado ou armazenado. Preservar origem, orçamento e perícia, e baixar Mana máxima na gravação quando aplicável. No disparo, consumir carga, pergaminho ou registro conforme a regra. Conferir salvar/recuperar Conjuração, custo já pago, cancelamento, perda de acesso e dois exemplares. Ganho alto, intrusão baixa e esforço alto. [Armazenar feitiço](poderes.md#poderes-store-spell) · [Relíquias](reliquias.md) · [Calculadora](../../../packages/domain/src/spell-calculator.ts) · [Confirmação](../../../apps/web/src/sheet/SpellCastReview.tsx)

<a id="r4-malicoes"></a>

### R4 · Extensão opcional para maldições

- [ ] Representar o Vínculo amaldiçoado e os modificadores conhecidos de Vulnerabilidade e Fraqueza.

As duas maldições aceitam Graus por importação, mas o editor não as oferece. Reusar Vínculo e defesa/dano nos casos exatos, com remoção explícita quando a mesa desfizer a maldição. Deixar identificação, descoberta e condições externas com a mesa. Conferir limite de Vínculo e duas cópias com estados diferentes. Ganho moderado, intrusão baixa a média e esforço médio. [Vulnerabilidade](poderes.md#poderes-vulnerability-curse) · [Fraqueza](poderes.md#poderes-weakness-curse)
