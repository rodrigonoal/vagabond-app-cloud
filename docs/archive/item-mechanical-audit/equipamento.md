# Equipamento, armas, armaduras, munição e ferramentas

[Índice](README.md) · [Cobertura mestra](coverage.md)

O catálogo executável contém 344 entradas. Os preços e espaços, inclusive onde a carga pessoal não se aplica, foram confrontados com a matriz independente do projeto. Para itens que só têm uma linha na tabela de preços, o verbete registra essa regra completa em vez de atribuir um efeito imaginado à peça. Perfis de arma apontam para as propriedades individuais. Sugestões de aparência de Foco e escolhas de materiais são tratadas em Variantes. [Tabela independente](../../../tests/gear-source.test.ts) · [Propriedades, materiais e variantes](variantes.md)

<a id="equipamento-light-armor"></a>

## Armadura leve · Light armor

**Fonte.** Alpha 5, p. 76 · 50 p · 1 espaço(s) · Armaduras. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Armadura 1 e Força 2. A penalidade base de Reflexo usa os espaços equipados. Requer vestir para aplicar a regra. Material selecionável.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Implementado.** O equipamento vestido deriva Armadura 1, penalidade pelos espaços e Contido abaixo de Força 2. Material selecionável continua combinável.

**Manter.** Conservar as regras usuais; desgaste do ouro é o caso separado E3. Os sistemas atuais já representam a parte determinística. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-medium-armor"></a>

## Armadura média · Medium armor

**Fonte.** Alpha 5, p. 76 · 1 o · 2 espaço(s) · Armaduras. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Armadura 2 e Força 4. A penalidade base de Reflexo usa os espaços equipados. Requer vestir para aplicar a regra. Material selecionável.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Implementado.** O equipamento vestido deriva Armadura 2, penalidade pelos espaços e Contido abaixo de Força 4. Material selecionável continua combinável.

**Manter.** Conservar as regras usuais; desgaste do ouro é o caso separado E3. Os sistemas atuais já representam a parte determinística. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-heavy-armor"></a>

## Armadura pesada · Heavy armor

**Fonte.** Alpha 5, p. 76 · 2 o · 3 espaço(s) · Armaduras. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Armadura 3 e Força 6. A penalidade base de Reflexo usa os espaços equipados. Requer vestir para aplicar a regra. Material selecionável.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Implementado.** O equipamento vestido deriva Armadura 3, penalidade pelos espaços e Contido abaixo de Força 6. Material selecionável continua combinável.

**Manter.** Conservar as regras usuais; desgaste do ouro é o caso separado E3. Os sistemas atuais já representam a parte determinística. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-arbalest"></a>

## Arbalesta · Arbalest

**Fonte.** Alpha 5, p. 77 · 1 o 60 p · 2 espaço(s) · Armas. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Ataque · Pontaria / Ranged · duas mãos / two-handed · Distante / Far · d8. Propriedades · [Brutal](variantes.md#propriedade-vicious). Munição · virotes / bolts. Material selecionável.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Parcial.** Compra e estado de cópia; mãos, espaços e ficha de ataque usam o perfil real. Brutal anuncia o dado extra; em geral o jogador precisa configurar o crítico no rolador. Informa compatibilidade e estoque de virotes. Um recipiente correspondente mantém munição mundana sem contagem.

**Implementar.** Ver o fluxo comum de dano crítico e Defesa. Preservar perfil, propriedade ativa e consulta contextual. Estender o perfil e o rolador do ataque escolhido, com registro de dano crítico próprio e recursos de Defesa. Impacto, intrusão e esforço — Alto quando se usa a propriedade · intrusão baixa · esforço médio. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

- [ ] Aprovar a aplicação de E1 a Arbalesta. Ver [decisão conjunta](owner-review.md#e1).

<a id="equipamento-battleaxe"></a>

## Machado de batalha · Battleaxe

**Fonte.** Alpha 5, p. 77 · 70 p · 2 espaço(s) · Armas. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Ataque · Armas Brancas / Melee · versátil / versatile · Imediato / Close · d8. Propriedades · [Golpe Amplo](variantes.md#propriedade-cleave). Material selecionável.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Implementado.** Compra e estado de cópia; mãos, espaços e ficha de ataque usam o perfil real. Duas mãos aumentam o dado em uma categoria. Golpe Amplo permanece descrito no ataque; alvos adicionais dependem da mesa.

**Manter.** Conservar o perfil; manter as propriedades situacionais sob decisão explícita. Os sistemas atuais já representam a parte determinística. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-glass-bottle"></a>

## Garrafa de vidro · Bottle, glass

**Fonte.** Alpha 5, p. 77 · 2 p · 1 espaço(s) · Armas. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Comporta 1½ pintas. Ataque · Acuidade / Finesse, Armas Brancas / Melee · uma mão / one-handed · Imediato / Close · dano fixo 1. Propriedades · [Arremessável](variantes.md#propriedade-thrown). Vidro fixo no catálogo.

**Texto EN.** Holds 1½ pints.

**Hoje · Texto e controles genéricos.** O frasco comum é uma arma de dano fixo 1, serve de perfil de referência para os arremessos alquímicos e comporta 1½ pintas. Quebra quando é o recipiente de um arremesso alquímico.

**Deixar manual.** Conservar a separação entre frasco vazio e perfil de fórmula em A1. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-caestus"></a>

## Cesto de combate ou manopla · Caestus/Gauntlet

**Fonte.** Alpha 5, p. 77 · 20 p · 1 espaço(s) · Armas. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Ataque · Briga / Brawl · uma mão / one-handed · Imediato / Close · d4. Propriedades · [Agarrar](variantes.md#propriedade-grapple). Material selecionável.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Implementado.** Compra e estado de cópia; mãos, espaços e ficha de ataque usam o perfil real. Agarrar pode ser resolvido como manobra, sem presumir a condição do alvo.

**Manter.** Conservar o perfil; manter as propriedades situacionais sob decisão explícita. Os sistemas atuais já representam a parte determinística. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-club"></a>

## Clava · Club

**Fonte.** Alpha 5, p. 77 · 2 p · 1 espaço(s) · Armas. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Ataque · Armas Brancas / Melee · uma mão / one-handed · Imediato / Close · d4. Material especial exige decisão registrada pela mesa.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Implementado.** Compra e estado de cópia; mãos, espaços e ficha de ataque usam o perfil real.

**Manter.** Conservar o perfil; manter as propriedades situacionais sob decisão explícita. Os sistemas atuais já representam a parte determinística. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-crossbow"></a>

## Besta · Crossbow

**Fonte.** Alpha 5, p. 77 · 80 p · 2 espaço(s) · Armas. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Ataque · Pontaria / Ranged · duas mãos / two-handed · Distante / Far · d6. Munição · virotes / bolts. Material selecionável.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Implementado.** Compra e estado de cópia; mãos, espaços e ficha de ataque usam o perfil real. Informa compatibilidade e estoque de virotes. Um recipiente correspondente mantém munição mundana sem contagem.

**Manter.** Conservar o perfil; manter as propriedades situacionais sob decisão explícita. Os sistemas atuais já representam a parte determinística. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-light-crossbow"></a>

## Besta leve · Crossbow, light

**Fonte.** Alpha 5, p. 77 · 40 p · 1 espaço(s) · Armas. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Ataque · Pontaria / Ranged · uma mão / one-handed · Distante / Far · d4. Munição · virotes / bolts. Material selecionável.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Implementado.** Compra e estado de cópia; mãos, espaços e ficha de ataque usam o perfil real. Informa compatibilidade e estoque de virotes. Um recipiente correspondente mantém munição mundana sem contagem.

**Manter.** Conservar o perfil; manter as propriedades situacionais sob decisão explícita. Os sistemas atuais já representam a parte determinística. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-dagger"></a>

## Adaga · Dagger

**Fonte.** Alpha 5, p. 77 · 10 p · 1 espaço(s) · Armas. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Ataque · Acuidade / Finesse, Armas Brancas / Melee · uma mão / one-handed · Imediato / Close · d4. Propriedades · [Afiada](variantes.md#propriedade-keen), [Arremessável](variantes.md#propriedade-thrown). Material selecionável.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Implementado.** Compra e estado de cópia; mãos, espaços e ficha de ataque usam o perfil real. Afiada altera o limiar quando habilitada. Integra o arremesso da carga quando a mão permite; alvo e Desvantagem à distância são declarados.

**Manter.** Conservar o perfil; manter as propriedades situacionais sob decisão explícita. Os sistemas atuais já representam a parte determinística. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-flail"></a>

## Mangual · Flail

**Fonte.** Alpha 5, p. 77 · 40 p · 1 espaço(s) · Armas. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Ataque · Armas Brancas / Melee · versátil / versatile · Imediato / Close · d6. Propriedades · [Brutal](variantes.md#propriedade-vicious). Material selecionável.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Parcial.** Compra e estado de cópia; mãos, espaços e ficha de ataque usam o perfil real. Duas mãos aumentam o dado em uma categoria. Brutal anuncia o dado extra; em geral o jogador precisa configurar o crítico no rolador.

**Implementar.** Ver o fluxo comum de dano crítico e Defesa. Preservar perfil, propriedade ativa e consulta contextual. Estender o perfil e o rolador do ataque escolhido, com registro de dano crítico próprio e recursos de Defesa. Impacto, intrusão e esforço — Alto quando se usa a propriedade · intrusão baixa · esforço médio. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

- [ ] Aprovar a aplicação de E1 a Mangual. Ver [decisão conjunta](owner-review.md#e1).

<a id="equipamento-greataxe"></a>

## Machado grande · Greataxe

**Fonte.** Alpha 5, p. 77 · 1 o 40 p · 2 espaço(s) · Armas. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Ataque · Armas Brancas / Melee · duas mãos / two-handed · Imediato / Close · d10. Propriedades · [Golpe Amplo](variantes.md#propriedade-cleave), [Brutal](variantes.md#propriedade-vicious). Material selecionável.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Parcial.** Compra e estado de cópia; mãos, espaços e ficha de ataque usam o perfil real. Brutal anuncia o dado extra; em geral o jogador precisa configurar o crítico no rolador. Golpe Amplo permanece descrito no ataque; alvos adicionais dependem da mesa.

**Implementar.** Ver o fluxo comum de dano crítico e Defesa. Preservar perfil, propriedade ativa e consulta contextual. Estender o perfil e o rolador do ataque escolhido, com registro de dano crítico próprio e recursos de Defesa. Impacto, intrusão e esforço — Alto quando se usa a propriedade · intrusão baixa · esforço médio. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

- [ ] Aprovar a aplicação de E1 a Machado grande. Ver [decisão conjunta](owner-review.md#e1).

<a id="equipamento-greatclub"></a>

## Clava grande · Greatclub

**Fonte.** Alpha 5, p. 77 · 30 p · 2 espaço(s) · Armas. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Ataque · Armas Brancas / Melee · duas mãos / two-handed · Imediato / Close · d8. Material especial exige decisão registrada pela mesa.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Implementado.** Compra e estado de cópia; mãos, espaços e ficha de ataque usam o perfil real.

**Manter.** Conservar o perfil; manter as propriedades situacionais sob decisão explícita. Os sistemas atuais já representam a parte determinística. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-greatsword"></a>

## Espada grande · Greatsword

**Fonte.** Alpha 5, p. 77 · 80 p · 2 espaço(s) · Armas. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Ataque · Armas Brancas / Melee · duas mãos / two-handed · Imediato / Close · d10. Propriedades · [Golpe Amplo](variantes.md#propriedade-cleave), [Afiada](variantes.md#propriedade-keen). Material selecionável.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Implementado.** Compra e estado de cópia; mãos, espaços e ficha de ataque usam o perfil real. Afiada altera o limiar quando habilitada. Golpe Amplo permanece descrito no ataque; alvos adicionais dependem da mesa.

**Manter.** Conservar o perfil; manter as propriedades situacionais sob decisão explícita. Os sistemas atuais já representam a parte determinística. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-handaxe"></a>

## Machadinha · Handaxe

**Fonte.** Alpha 5, p. 77 · 40 p · 1 espaço(s) · Armas. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Ataque · Armas Brancas / Melee · uma mão / one-handed · Imediato / Close · d4. Propriedades · [Arremessável](variantes.md#propriedade-thrown). Material selecionável.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Implementado.** Compra e estado de cópia; mãos, espaços e ficha de ataque usam o perfil real. Integra o arremesso da carga quando a mão permite; alvo e Desvantagem à distância são declarados.

**Manter.** Conservar o perfil; manter as propriedades situacionais sob decisão explícita. Os sistemas atuais já representam a parte determinística. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-handgun"></a>

## Pistola · Handgun

**Fonte.** Alpha 5, p. 77 · 40 p · 1 espaço(s) · Armas. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Ataque · Pontaria / Ranged · uma mão / one-handed · Distante / Far · d4. Propriedades · [Afiada](variantes.md#propriedade-keen). Munição · balas / bullets. Material selecionável.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Implementado.** Compra e estado de cópia; mãos, espaços e ficha de ataque usam o perfil real. Afiada altera o limiar quando habilitada. Informa compatibilidade e estoque de balas. Um recipiente correspondente mantém munição mundana sem contagem.

**Manter.** Conservar o perfil; manter as propriedades situacionais sob decisão explícita. Os sistemas atuais já representam a parte determinística. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-javelin"></a>

## Azagaia · Javelin

**Fonte.** Alpha 5, p. 77 · 10 p · 1 espaço(s) · Armas. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Ataque · Armas Brancas / Melee · uma mão / one-handed · Imediato / Close · d4. Propriedades · [Arremessável](variantes.md#propriedade-thrown). Material selecionável.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Implementado.** Compra e estado de cópia; mãos, espaços e ficha de ataque usam o perfil real. Integra o arremesso da carga quando a mão permite; alvo e Desvantagem à distância são declarados.

**Manter.** Conservar o perfil; manter as propriedades situacionais sob decisão explícita. Os sistemas atuais já representam a parte determinística. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-katar"></a>

## Adaga de punho · Katar

**Fonte.** Alpha 5, p. 77 · 20 p · 1 espaço(s) · Armas. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Ataque · Briga / Brawl, Acuidade / Finesse · uma mão / one-handed · Imediato / Close · d4. Propriedades · [Afiada](variantes.md#propriedade-keen). Material selecionável.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Implementado.** Compra e estado de cópia; mãos, espaços e ficha de ataque usam o perfil real. Afiada altera o limiar quando habilitada.

**Manter.** Conservar o perfil; manter as propriedades situacionais sob decisão explícita. Os sistemas atuais já representam a parte determinística. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-lance"></a>

## Lança de montaria · Lance

**Fonte.** Alpha 5, p. 77 · 1 o 80 p · 2 espaço(s) · Armas. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Ataque · Armas Brancas / Melee · duas mãos / two-handed · Imediato / Close · d10. Propriedades · [Longa](variantes.md#propriedade-long), [Brutal](variantes.md#propriedade-vicious). Material selecionável.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Parcial.** Compra e estado de cópia; mãos, espaços e ficha de ataque usam o perfil real. Brutal anuncia o dado extra; em geral o jogador precisa configurar o crítico no rolador. Longa deriva o alcance quando a propriedade está ativa.

**Implementar.** Ver o fluxo comum de dano crítico e Defesa. Preservar perfil, propriedade ativa e consulta contextual. Estender o perfil e o rolador do ataque escolhido, com registro de dano crítico próprio e recursos de Defesa. Impacto, intrusão e esforço — Alto quando se usa a propriedade · intrusão baixa · esforço médio. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

- [ ] Aprovar a aplicação de E1 a Lança de montaria. Ver [decisão conjunta](owner-review.md#e1).

<a id="equipamento-light-hammer"></a>

## Martelo leve · Light hammer

**Fonte.** Alpha 5, p. 77 · 10 p · 1 espaço(s) · Armas. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Ataque · Armas Brancas / Melee · uma mão / one-handed · Imediato / Close · d4. Propriedades · [Arremessável](variantes.md#propriedade-thrown), [Brutal](variantes.md#propriedade-vicious). Material selecionável.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Parcial.** Compra e estado de cópia; mãos, espaços e ficha de ataque usam o perfil real. Brutal anuncia o dado extra; em geral o jogador precisa configurar o crítico no rolador. Integra o arremesso da carga quando a mão permite; alvo e Desvantagem à distância são declarados.

**Implementar.** Ver o fluxo comum de dano crítico e Defesa. Preservar perfil, propriedade ativa e consulta contextual. Estender o perfil e o rolador do ataque escolhido, com registro de dano crítico próprio e recursos de Defesa. Impacto, intrusão e esforço — Alto quando se usa a propriedade · intrusão baixa · esforço médio. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

- [ ] Aprovar a aplicação de E1 a Martelo leve. Ver [decisão conjunta](owner-review.md#e1).

<a id="equipamento-longbow"></a>

## Arco longo · Longbow

**Fonte.** Alpha 5, p. 77 · 80 p · 2 espaço(s) · Armas. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Ataque · Pontaria / Ranged · duas mãos / two-handed · Distante / Far · d8. Propriedades · [Afiada](variantes.md#propriedade-keen). Munição · flechas / arrows. Material especial exige decisão registrada pela mesa.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Implementado.** Compra e estado de cópia; mãos, espaços e ficha de ataque usam o perfil real. Afiada altera o limiar quando habilitada. Informa compatibilidade e estoque de flechas. Um recipiente correspondente mantém munição mundana sem contagem.

**Manter.** Conservar o perfil; manter as propriedades situacionais sob decisão explícita. Os sistemas atuais já representam a parte determinística. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-longsword"></a>

## Espada longa · Longsword

**Fonte.** Alpha 5, p. 77 · 40 p · 2 espaço(s) · Armas. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Ataque · Armas Brancas / Melee · versátil / versatile · Imediato / Close · d8. Propriedades · [Afiada](variantes.md#propriedade-keen). Material selecionável.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Implementado.** Compra e estado de cópia; mãos, espaços e ficha de ataque usam o perfil real. Duas mãos aumentam o dado em uma categoria. Afiada altera o limiar quando habilitada.

**Manter.** Conservar o perfil; manter as propriedades situacionais sob decisão explícita. Os sistemas atuais já representam a parte determinística. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-lucerne"></a>

## Martelo de Lucerna · Lucerne

**Fonte.** Alpha 5, p. 77 · 90 p · 2 espaço(s) · Armas. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Ataque · Armas Brancas / Melee · duas mãos / two-handed · Imediato / Close · d8. Propriedades · [Longa](variantes.md#propriedade-long), [Brutal](variantes.md#propriedade-vicious). Material selecionável.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Parcial.** Compra e estado de cópia; mãos, espaços e ficha de ataque usam o perfil real. Brutal anuncia o dado extra; em geral o jogador precisa configurar o crítico no rolador. Longa deriva o alcance quando a propriedade está ativa.

**Implementar.** Ver o fluxo comum de dano crítico e Defesa. Preservar perfil, propriedade ativa e consulta contextual. Estender o perfil e o rolador do ataque escolhido, com registro de dano crítico próprio e recursos de Defesa. Impacto, intrusão e esforço — Alto quando se usa a propriedade · intrusão baixa · esforço médio. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

- [ ] Aprovar a aplicação de E1 a Martelo de Lucerna. Ver [decisão conjunta](owner-review.md#e1).

<a id="equipamento-mace"></a>

## Maça · Mace

**Fonte.** Alpha 5, p. 77 · 20 p · 1 espaço(s) · Armas. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Ataque · Armas Brancas / Melee · uma mão / one-handed · Imediato / Close · d6. Material selecionável.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Implementado.** Compra e estado de cópia; mãos, espaços e ficha de ataque usam o perfil real.

**Manter.** Conservar o perfil; manter as propriedades situacionais sob decisão explícita. Os sistemas atuais já representam a parte determinística. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-maul"></a>

## Malho · Maul

**Fonte.** Alpha 5, p. 77 · 1 o 50 p · 2 espaço(s) · Armas. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Ataque · Armas Brancas / Melee · duas mãos / two-handed · Imediato / Close · d10. Propriedades · [Brutal](variantes.md#propriedade-vicious). Material selecionável.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Parcial.** Compra e estado de cópia; mãos, espaços e ficha de ataque usam o perfil real. Brutal anuncia o dado extra; em geral o jogador precisa configurar o crítico no rolador.

**Implementar.** Ver o fluxo comum de dano crítico e Defesa. Preservar perfil, propriedade ativa e consulta contextual. Estender o perfil e o rolador do ataque escolhido, com registro de dano crítico próprio e recursos de Defesa. Impacto, intrusão e esforço — Alto quando se usa a propriedade · intrusão baixa · esforço médio. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

- [ ] Aprovar a aplicação de E1 a Malho. Ver [decisão conjunta](owner-review.md#e1).

<a id="equipamento-morningstar"></a>

## Maça espinhosa · Morningstar

**Fonte.** Alpha 5, p. 77 · 80 p · 2 espaço(s) · Armas. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Ataque · Armas Brancas / Melee · versátil / versatile · Imediato / Close · d8. Propriedades · [Brutal](variantes.md#propriedade-vicious). Material selecionável.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Parcial.** Compra e estado de cópia; mãos, espaços e ficha de ataque usam o perfil real. Duas mãos aumentam o dado em uma categoria. Brutal anuncia o dado extra; em geral o jogador precisa configurar o crítico no rolador.

**Implementar.** Ver o fluxo comum de dano crítico e Defesa. Preservar perfil, propriedade ativa e consulta contextual. Estender o perfil e o rolador do ataque escolhido, com registro de dano crítico próprio e recursos de Defesa. Impacto, intrusão e esforço — Alto quando se usa a propriedade · intrusão baixa · esforço médio. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

- [ ] Aprovar a aplicação de E1 a Maça espinhosa. Ver [decisão conjunta](owner-review.md#e1).

<a id="equipamento-pike"></a>

## Pique · Pike

**Fonte.** Alpha 5, p. 77 · 1 o 80 p · 2 espaço(s) · Armas. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Ataque · Armas Brancas / Melee · duas mãos / two-handed · Imediato / Close · d10. Propriedades · [Afiada](variantes.md#propriedade-keen), [Longa](variantes.md#propriedade-long). Material selecionável.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Implementado.** Compra e estado de cópia; mãos, espaços e ficha de ataque usam o perfil real. Afiada altera o limiar quando habilitada. Longa deriva o alcance quando a propriedade está ativa.

**Manter.** Conservar o perfil; manter as propriedades situacionais sob decisão explícita. Os sistemas atuais já representam a parte determinística. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-poleblade"></a>

## Lâmina de haste · Poleblade

**Fonte.** Alpha 5, p. 77 · 90 p · 2 espaço(s) · Armas. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Ataque · Armas Brancas / Melee · duas mãos / two-handed · Imediato / Close · d8. Propriedades · [Golpe Amplo](variantes.md#propriedade-cleave), [Longa](variantes.md#propriedade-long). Material selecionável.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Implementado.** Compra e estado de cópia; mãos, espaços e ficha de ataque usam o perfil real. Longa deriva o alcance quando a propriedade está ativa. Golpe Amplo permanece descrito no ataque; alvos adicionais dependem da mesa.

**Manter.** Conservar o perfil; manter as propriedades situacionais sob decisão explícita. Os sistemas atuais já representam a parte determinística. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-rapier"></a>

## Rapieira · Rapier

**Fonte.** Alpha 5, p. 77 · 50 p · 1 espaço(s) · Armas. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Ataque · Acuidade / Finesse, Armas Brancas / Melee · uma mão / one-handed · Imediato / Close · d4. Propriedades · [Afiada](variantes.md#propriedade-keen), [Brutal](variantes.md#propriedade-vicious). Material selecionável.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Parcial.** Compra e estado de cópia; mãos, espaços e ficha de ataque usam o perfil real. Afiada altera o limiar quando habilitada. Brutal anuncia o dado extra; em geral o jogador precisa configurar o crítico no rolador.

**Implementar.** Ver o fluxo comum de dano crítico e Defesa. Preservar perfil, propriedade ativa e consulta contextual. Estender o perfil e o rolador do ataque escolhido, com registro de dano crítico próprio e recursos de Defesa. Impacto, intrusão e esforço — Alto quando se usa a propriedade · intrusão baixa · esforço médio. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

- [ ] Aprovar a aplicação de E1 a Rapieira. Ver [decisão conjunta](owner-review.md#e1).

<a id="equipamento-rifle"></a>

## Rifle · Rifle

**Fonte.** Alpha 5, p. 77 · 2 o 20 p · 2 espaço(s) · Armas. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Ataque · Pontaria / Ranged · duas mãos / two-handed · Distante / Far · d8. Propriedades · [Afiada](variantes.md#propriedade-keen). Munição · balas / bullets. Material selecionável.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Implementado.** Compra e estado de cópia; mãos, espaços e ficha de ataque usam o perfil real. Afiada altera o limiar quando habilitada. Informa compatibilidade e estoque de balas. Um recipiente correspondente mantém munição mundana sem contagem.

**Manter.** Conservar o perfil; manter as propriedades situacionais sob decisão explícita. Os sistemas atuais já representam a parte determinística. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-shield"></a>

## Escudo · Shield

**Fonte.** Alpha 5, p. 77 · 75 p · 1 espaço(s) · Armas. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Ataque · Acuidade / Finesse, Armas Brancas / Melee · uma mão / one-handed · Imediato / Close · d4. Propriedades · [Defesa](variantes.md#propriedade-defense). Material selecionável.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Parcial.** Compra e estado de cópia; mãos, espaços e ficha de ataque usam o perfil real. Defesa aparece em Resistências; Mestre do Escudo e resolução na Mesa já dão precedente.

**Implementar.** Ver o fluxo comum de dano crítico e Defesa. Preservar perfil, propriedade ativa e consulta contextual. Estender o perfil e o rolador do ataque escolhido, com registro de dano crítico próprio e recursos de Defesa. Impacto, intrusão e esforço — Alto quando se usa a propriedade · intrusão baixa · esforço médio. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

- [ ] Aprovar a aplicação de E1 a Escudo. Ver [decisão conjunta](owner-review.md#e1).

<a id="equipamento-greatshield"></a>

## Escudo grande · Shield, great

**Fonte.** Alpha 5, p. 77 · 1 o 50 p · 2 espaço(s) · Armas. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Ataque · Armas Brancas / Melee · versátil / versatile · Imediato / Close · d6. Propriedades · [Golpe Amplo](variantes.md#propriedade-cleave), [Defesa](variantes.md#propriedade-defense). Material selecionável.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Parcial.** Compra e estado de cópia; mãos, espaços e ficha de ataque usam o perfil real. Duas mãos aumentam o dado em uma categoria. Defesa aparece em Resistências; Mestre do Escudo e resolução na Mesa já dão precedente. Golpe Amplo permanece descrito no ataque; alvos adicionais dependem da mesa.

**Implementar.** Ver o fluxo comum de dano crítico e Defesa. Preservar perfil, propriedade ativa e consulta contextual. Estender o perfil e o rolador do ataque escolhido, com registro de dano crítico próprio e recursos de Defesa. Impacto, intrusão e esforço — Alto quando se usa a propriedade · intrusão baixa · esforço médio. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

- [ ] Aprovar a aplicação de E1 a Escudo grande. Ver [decisão conjunta](owner-review.md#e1).

<a id="equipamento-spiked-shield"></a>

## Escudo com espinhos · Shield, spiked

**Fonte.** Alpha 5, p. 77 · 1 o · 2 espaço(s) · Armas. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Ataque · Armas Brancas / Melee · versátil / versatile · Imediato / Close · d4. Propriedades · [Defesa](variantes.md#propriedade-defense), [Brutal](variantes.md#propriedade-vicious). Material selecionável.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Parcial.** Compra e estado de cópia; mãos, espaços e ficha de ataque usam o perfil real. Duas mãos aumentam o dado em uma categoria. Brutal anuncia o dado extra; em geral o jogador precisa configurar o crítico no rolador. Defesa aparece em Resistências; Mestre do Escudo e resolução na Mesa já dão precedente.

**Implementar.** Ver o fluxo comum de dano crítico e Defesa. Preservar perfil, propriedade ativa e consulta contextual. Estender o perfil e o rolador do ataque escolhido, com registro de dano crítico próprio e recursos de Defesa. Impacto, intrusão e esforço — Alto quando se usa a propriedade · intrusão baixa · esforço médio. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

- [ ] Aprovar a aplicação de E1 a Escudo com espinhos. Ver [decisão conjunta](owner-review.md#e1).

<a id="equipamento-shortbow"></a>

## Arco curto · Shortbow

**Fonte.** Alpha 5, p. 77 · 40 p · 2 espaço(s) · Armas. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Ataque · Acuidade / Finesse, Pontaria / Ranged · duas mãos / two-handed · Distante / Far · d6. Propriedades · [Afiada](variantes.md#propriedade-keen). Munição · flechas / arrows. Material especial exige decisão registrada pela mesa.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Implementado.** Compra e estado de cópia; mãos, espaços e ficha de ataque usam o perfil real. Afiada altera o limiar quando habilitada. Informa compatibilidade e estoque de flechas. Um recipiente correspondente mantém munição mundana sem contagem.

**Manter.** Conservar o perfil; manter as propriedades situacionais sob decisão explícita. Os sistemas atuais já representam a parte determinística. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-shortsword"></a>

## Espada curta · Shortsword

**Fonte.** Alpha 5, p. 77 · 20 p · 1 espaço(s) · Armas. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Ataque · Acuidade / Finesse, Armas Brancas / Melee · uma mão / one-handed · Imediato / Close · d6. Propriedades · [Afiada](variantes.md#propriedade-keen). Material selecionável.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Implementado.** Compra e estado de cópia; mãos, espaços e ficha de ataque usam o perfil real. Afiada altera o limiar quando habilitada.

**Manter.** Conservar o perfil; manter as propriedades situacionais sob decisão explícita. Os sistemas atuais já representam a parte determinística. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-shotgun"></a>

## Espingarda · Shotgun

**Fonte.** Alpha 5, p. 77 · 1 o 60 p · 2 espaço(s) · Armas. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Ataque · Pontaria / Ranged · versátil / versatile · Próximo / Near · d6. Propriedades · [Brutal](variantes.md#propriedade-vicious). Munição · cartuchos / shells. Material selecionável.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Parcial.** Compra e estado de cópia; mãos, espaços e ficha de ataque usam o perfil real. Duas mãos aumentam o dado em uma categoria. Brutal anuncia o dado extra; em geral o jogador precisa configurar o crítico no rolador. Informa compatibilidade e estoque de cartuchos. Um recipiente correspondente mantém munição mundana sem contagem.

**Implementar.** Ver o fluxo comum de dano crítico e Defesa. Preservar perfil, propriedade ativa e consulta contextual. Estender o perfil e o rolador do ataque escolhido, com registro de dano crítico próprio e recursos de Defesa. Impacto, intrusão e esforço — Alto quando se usa a propriedade · intrusão baixa · esforço médio. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

- [ ] Aprovar a aplicação de E1 a Espingarda. Ver [decisão conjunta](owner-review.md#e1).

<a id="equipamento-sawn-off-shotgun"></a>

## Espingarda de cano serrado · Shotgun, sawn-off

**Fonte.** Alpha 5, p. 77 · 1 o 60 p · 1 espaço(s) · Armas. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Ataque · Pontaria / Ranged · uma mão / one-handed · Próximo / Near · d6. Propriedades · [Brutal](variantes.md#propriedade-vicious). Munição · cartuchos / shells. Material selecionável.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Parcial.** Compra e estado de cópia; mãos, espaços e ficha de ataque usam o perfil real. Brutal anuncia o dado extra; em geral o jogador precisa configurar o crítico no rolador. Informa compatibilidade e estoque de cartuchos. Um recipiente correspondente mantém munição mundana sem contagem.

**Implementar.** Ver o fluxo comum de dano crítico e Defesa. Preservar perfil, propriedade ativa e consulta contextual. Estender o perfil e o rolador do ataque escolhido, com registro de dano crítico próprio e recursos de Defesa. Impacto, intrusão e esforço — Alto quando se usa a propriedade · intrusão baixa · esforço médio. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

- [ ] Aprovar a aplicação de E1 a Espingarda de cano serrado. Ver [decisão conjunta](owner-review.md#e1).

<a id="equipamento-sling"></a>

## Funda · Sling

**Fonte.** Alpha 5, p. 77 · 5 p · 1 espaço(s) · Armas. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Ataque · Pontaria / Ranged · uma mão / one-handed · Distante / Far · d4. Munição · pedras / sling stones. Material especial exige decisão registrada pela mesa.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Implementado.** Compra e estado de cópia; mãos, espaços e ficha de ataque usam o perfil real. Informa compatibilidade e estoque de pedras. Um recipiente correspondente mantém munição mundana sem contagem.

**Manter.** Conservar o perfil; manter as propriedades situacionais sob decisão explícita. Os sistemas atuais já representam a parte determinística. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-spear"></a>

## Lança · Spear

**Fonte.** Alpha 5, p. 77 · 20 p · 1 espaço(s) · Armas. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Ataque · Armas Brancas / Melee · versátil / versatile · Imediato / Close · d6. Propriedades · [Arremessável](variantes.md#propriedade-thrown). Material selecionável.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Implementado.** Compra e estado de cópia; mãos, espaços e ficha de ataque usam o perfil real. Duas mãos aumentam o dado em uma categoria. Integra o arremesso da carga quando a mão permite; alvo e Desvantagem à distância são declarados.

**Manter.** Conservar o perfil; manter as propriedades situacionais sob decisão explícita. Os sistemas atuais já representam a parte determinística. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-staff"></a>

## Bordão · Staff

**Fonte.** Alpha 5, p. 77 · 10 p · 1 espaço(s) · Armas. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Ataque · Acuidade / Finesse, Armas Brancas / Melee · versátil / versatile · Imediato / Close · d4. Propriedades · [Golpe Amplo](variantes.md#propriedade-cleave). Material especial exige decisão registrada pela mesa.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Implementado.** Compra e estado de cópia; mãos, espaços e ficha de ataque usam o perfil real. Duas mãos aumentam o dado em uma categoria. Golpe Amplo permanece descrito no ataque; alvos adicionais dependem da mesa.

**Manter.** Conservar o perfil; manter as propriedades situacionais sob decisão explícita. Os sistemas atuais já representam a parte determinística. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-warhammer"></a>

## Martelo de guerra · Warhammer

**Fonte.** Alpha 5, p. 77 · 80 p · 2 espaço(s) · Armas. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Ataque · Armas Brancas / Melee · versátil / versatile · Imediato / Close · d8. Propriedades · [Brutal](variantes.md#propriedade-vicious). Material selecionável.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Parcial.** Compra e estado de cópia; mãos, espaços e ficha de ataque usam o perfil real. Duas mãos aumentam o dado em uma categoria. Brutal anuncia o dado extra; em geral o jogador precisa configurar o crítico no rolador.

**Implementar.** Ver o fluxo comum de dano crítico e Defesa. Preservar perfil, propriedade ativa e consulta contextual. Estender o perfil e o rolador do ataque escolhido, com registro de dano crítico próprio e recursos de Defesa. Impacto, intrusão e esforço — Alto quando se usa a propriedade · intrusão baixa · esforço médio. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

- [ ] Aprovar a aplicação de E1 a Martelo de guerra. Ver [decisão conjunta](owner-review.md#e1).

<a id="equipamento-chain-whip"></a>

## Chicote de corrente · Whip, chain

**Fonte.** Alpha 5, p. 77 · 40 p · 2 espaço(s) · Armas. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Ataque · Armas Brancas / Melee · uma mão / one-handed · Imediato / Close · d6. Propriedades · [Agarrar](variantes.md#propriedade-grapple), [Longa](variantes.md#propriedade-long), [Brutal](variantes.md#propriedade-vicious). Material selecionável.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Parcial.** Compra e estado de cópia; mãos, espaços e ficha de ataque usam o perfil real. Brutal anuncia o dado extra; em geral o jogador precisa configurar o crítico no rolador. Longa deriva o alcance quando a propriedade está ativa. Agarrar pode ser resolvido como manobra, sem presumir a condição do alvo.

**Implementar.** Ver o fluxo comum de dano crítico e Defesa. Preservar perfil, propriedade ativa e consulta contextual. Estender o perfil e o rolador do ataque escolhido, com registro de dano crítico próprio e recursos de Defesa. Impacto, intrusão e esforço — Alto quando se usa a propriedade · intrusão baixa · esforço médio. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

- [ ] Aprovar a aplicação de E1 a Chicote de corrente. Ver [decisão conjunta](owner-review.md#e1).

<a id="equipamento-leather-whip"></a>

## Chicote de couro · Whip, leather

**Fonte.** Alpha 5, p. 77 · 10 p · 1 espaço(s) · Armas. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Ataque · Acuidade / Finesse, Armas Brancas / Melee · uma mão / one-handed · Imediato / Close · dano fixo 1. Propriedades · [Agarrar](variantes.md#propriedade-grapple), [Longa](variantes.md#propriedade-long). Couro fixo no catálogo.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Implementado.** Compra e estado de cópia; mãos, espaços e ficha de ataque usam o perfil real. Longa deriva o alcance quando a propriedade está ativa. Agarrar pode ser resolvido como manobra, sem presumir a condição do alvo.

**Manter.** Conservar o perfil; manter as propriedades situacionais sob decisão explícita. Os sistemas atuais já representam a parte determinística. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-arrow"></a>

## Flecha · Arrow

**Fonte.** Alpha 5, p. 76 · 5 c · 0 espaço(s) · Munição. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Munição avulsa · flechas / arrows. Unidade · unidade.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Implementado.** Unidade de flechas com estoque contado manualmente no Inventário. O ataque mostra a disponibilidade compatível.

**Manter.** Manter retirada explícita; rolar o dado não garante que o jogador disparou. Os sistemas atuais já representam a parte determinística. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-quiver"></a>

## Aljava de flechas · Quiver

**Fonte.** Alpha 5, p. 76 · 10 p · 1 espaço(s) · Munição. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Recipiente com munição mundana. Enquanto o tiver, você não precisa contar suas unidades. Recipiente · flechas / arrows.

**Texto EN.** A container of mundane ammunition. While you have it, you do not have to count individual shots.

**Hoje · Implementado.** Fonte compatível de flechas e um espaço de carga. Ataque destaca munição sem contagem mundana por recipiente.

**Manter.** Manter sem débito individual, conforme p. 76. Os sistemas atuais já representam a parte determinística. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-bolt"></a>

## Virote · Bolt

**Fonte.** Alpha 5, p. 76 · 5 c · 0 espaço(s) · Munição. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Munição avulsa · virotes / bolts. Unidade · unidade.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Implementado.** Unidade de virotes com estoque contado manualmente no Inventário. O ataque mostra a disponibilidade compatível.

**Manter.** Manter retirada explícita; rolar o dado não garante que o jogador disparou. Os sistemas atuais já representam a parte determinística. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-bolt-case"></a>

## Estojo de virotes · Bolt case

**Fonte.** Alpha 5, p. 76 · 10 p · 1 espaço(s) · Munição. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Recipiente com munição mundana. Enquanto o tiver, você não precisa contar suas unidades. Recipiente · virotes / bolts.

**Texto EN.** A container of mundane ammunition. While you have it, you do not have to count individual shots.

**Hoje · Implementado.** Fonte compatível de virotes e um espaço de carga. Ataque destaca munição sem contagem mundana por recipiente.

**Manter.** Manter sem débito individual, conforme p. 76. Os sistemas atuais já representam a parte determinística. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-bullet"></a>

## Bala · Bullet

**Fonte.** Alpha 5, p. 76 · 5 c · 0 espaço(s) · Munição. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Munição avulsa · balas / bullets. Unidade · unidade.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Implementado.** Unidade de balas com estoque contado manualmente no Inventário. O ataque mostra a disponibilidade compatível.

**Manter.** Manter retirada explícita; rolar o dado não garante que o jogador disparou. Os sistemas atuais já representam a parte determinística. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-bullet-box"></a>

## Caixa de balas · Box of bullets

**Fonte.** Alpha 5, p. 76 · 10 p · 1 espaço(s) · Munição. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Recipiente com munição mundana. Enquanto o tiver, você não precisa contar suas unidades. Recipiente · balas / bullets.

**Texto EN.** A container of mundane ammunition. While you have it, you do not have to count individual shots.

**Hoje · Implementado.** Fonte compatível de balas e um espaço de carga. Ataque destaca munição sem contagem mundana por recipiente.

**Manter.** Manter sem débito individual, conforme p. 76. Os sistemas atuais já representam a parte determinística. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-shell"></a>

## Cartucho de espingarda · Shell

**Fonte.** Alpha 5, p. 76 · 5 c · 0 espaço(s) · Munição. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Munição avulsa · cartuchos / shells. Unidade · unidade.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Implementado.** Unidade de cartuchos com estoque contado manualmente no Inventário. O ataque mostra a disponibilidade compatível.

**Manter.** Manter retirada explícita; rolar o dado não garante que o jogador disparou. Os sistemas atuais já representam a parte determinística. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-shell-box"></a>

## Caixa de cartuchos · Box of shells

**Fonte.** Alpha 5, p. 76 · 10 p · 1 espaço(s) · Munição. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Recipiente com munição mundana. Enquanto o tiver, você não precisa contar suas unidades. Recipiente · cartuchos / shells.

**Texto EN.** A container of mundane ammunition. While you have it, you do not have to count individual shots.

**Hoje · Implementado.** Fonte compatível de cartuchos e um espaço de carga. Ataque destaca munição sem contagem mundana por recipiente.

**Manter.** Manter sem débito individual, conforme p. 76. Os sistemas atuais já representam a parte determinística. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-sling-stone"></a>

## Projétil de funda · Sling stone

**Fonte.** Alpha 5, p. 76 · 5 c · 0 espaço(s) · Munição. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Munição avulsa · pedras / sling stones. Unidade · unidade.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Implementado.** Unidade de pedras com estoque contado manualmente no Inventário. O ataque mostra a disponibilidade compatível.

**Manter.** Manter retirada explícita; rolar o dado não garante que o jogador disparou. Os sistemas atuais já representam a parte determinística. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-sling-pouch"></a>

## Bolsa de projéteis de funda · Sling ammunition container

**Fonte.** Alpha 5, p. 76 · 10 p · 1 espaço(s) · Munição. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Recipiente com munição mundana. Enquanto o tiver, você não precisa contar suas unidades. Recipiente · pedras / sling stones.

**Texto EN.** A container of mundane ammunition. While you have it, you do not have to count individual shots.

**Hoje · Implementado.** Fonte compatível de pedras e um espaço de carga. Ataque destaca munição sem contagem mundana por recipiente.

**Manter.** Manter sem débito individual, conforme p. 76. Os sistemas atuais já representam a parte determinística. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-alchemy-tools"></a>

## Ferramentas de alquimia · Alchemy Tools

**Fonte.** Alpha 5, p. 78 · 50 p · 2 espaço(s) · Alquimia e medicina. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Ferramentas adequadas para fabricar itens alquímicos. Fabricar também exige materiais no valor de pelo menos metade do valor do item.

**Texto EN.** Tools suitable for crafting alchemical items. Crafting also requires materials worth at least half the value of the item.

**Hoje · Implementado.** A presença de uma cópia carregada habilita a fabricação descontada quando a fórmula é conhecida. A mão pode estar livre ou ocupada.

**Manter.** Preservar a alteração já aprovada. Os sistemas atuais já representam a parte determinística. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-alembic"></a>

## Alambique · Alembic

**Fonte.** Alpha 5, p. 78 · 1 o 20 p · 1 espaço(s) · Alquimia e medicina. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Na tabela, preço por unidade e ocupação acima. A aplicação não publica um modificador próprio adicional para a entrada.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** Recipiente, ferramenta ou insumo. Capacidade, volume ou condições de fabricação em sua descrição informam a decisão do jogador.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-bucket"></a>

## Balde · Bucket

**Fonte.** Alpha 5, p. 78 · 5 c · 1 espaço(s) · Alquimia e medicina. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Comporta 1 galão.

**Texto EN.** Holds 1 gallon.

**Hoje · Texto e controles genéricos.** Recipiente, ferramenta ou insumo. Capacidade, volume ou condições de fabricação em sua descrição informam a decisão do jogador.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-cauldron"></a>

## Caldeirão · Cauldron

**Fonte.** Alpha 5, p. 78 · 2 o · 2 espaço(s) · Alquimia e medicina. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Comporta 30 galões.

**Texto EN.** Holds 30 gallons.

**Hoje · Texto e controles genéricos.** Recipiente, ferramenta ou insumo. Capacidade, volume ou condições de fabricação em sua descrição informam a decisão do jogador.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-crucible"></a>

## Cadinho · Cruicible

**Fonte.** Alpha 5, p. 78 · 10 p · 1 espaço(s) · Alquimia e medicina. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Na tabela, preço por unidade e ocupação acima. A aplicação não publica um modificador próprio adicional para a entrada.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** Recipiente, ferramenta ou insumo. Capacidade, volume ou condições de fabricação em sua descrição informam a decisão do jogador.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-flask"></a>

## Frasco · Flask

**Fonte.** Alpha 5, p. 78 · 2 c · 1 espaço(s) · Alquimia e medicina. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Comporta 1 pinta.

**Texto EN.** Holds 1 pint.

**Hoje · Texto e controles genéricos.** Recipiente, ferramenta ou insumo. Capacidade, volume ou condições de fabricação em sua descrição informam a decisão do jogador.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-graduate"></a>

## Proveta · Graduate

**Fonte.** Alpha 5, p. 78 · 5 p · 1 espaço(s) · Alquimia e medicina. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Comporta ¼ de pinta.

**Texto EN.** Holds ¼ pint.

**Hoje · Texto e controles genéricos.** Recipiente, ferramenta ou insumo. Capacidade, volume ou condições de fabricação em sua descrição informam a decisão do jogador.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-herbalism-tools"></a>

## Ferramentas de herbalismo · Herbalism Tools

**Fonte.** Alpha 5, p. 78 · 50 p · 2 espaço(s) · Alquimia e medicina. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Na tabela, preço por unidade e ocupação acima. A aplicação não publica um modificador próprio adicional para a entrada.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** Ferramentas na carga, com uso informado. A ficha não presume que sirvam para Catálise ou que atendam à atividade de qualquer item.

**Deixar manual.** Manter requisitos de atividade sob decisão da mesa. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-med-kit"></a>

## Kit médico · Med Kit

**Fonte.** Alpha 5, p. 78 · 50 p · 1 espaço(s) · Alquimia e medicina. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Na tabela, preço por unidade e ocupação acima. A aplicação não publica um modificador próprio adicional para a entrada.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** Equipamento médico na carga. As situações de Medicina usam a dificuldade existente e a mesa confirma o uso do kit.

**Deixar manual.** Evitar perfil de cura automático sem efeito numérico na tabela do equipamento. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-clay-jar"></a>

## Pote de argila · Jar, clay

**Fonte.** Alpha 5, p. 78 · 1 p · 1 espaço(s) · Alquimia e medicina. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Comporta 1 pinta.

**Texto EN.** Holds 1 pint.

**Hoje · Texto e controles genéricos.** Recipiente, ferramenta ou insumo. Capacidade, volume ou condições de fabricação em sua descrição informam a decisão do jogador.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-glass-jar"></a>

## Pote de vidro · Jar, glass

**Fonte.** Alpha 5, p. 78 · 3 p · 1 espaço(s) · Alquimia e medicina. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Comporta 1 pinta.

**Texto EN.** Holds 1 pint.

**Hoje · Texto e controles genéricos.** Recipiente, ferramenta ou insumo. Capacidade, volume ou condições de fabricação em sua descrição informam a decisão do jogador.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-metal-jar"></a>

## Pote de metal · Jar, metal

**Fonte.** Alpha 5, p. 78 · 10 p · 1 espaço(s) · Alquimia e medicina. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Comporta 1 pinta.

**Texto EN.** Holds 1 pint.

**Hoje · Texto e controles genéricos.** Recipiente, ferramenta ou insumo. Capacidade, volume ou condições de fabricação em sua descrição informam a decisão do jogador.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-clay-jug"></a>

## Jarro de argila · Jug, clay

**Fonte.** Alpha 5, p. 78 · 2 c · 1 espaço(s) · Alquimia e medicina. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Comporta 1 galão.

**Texto EN.** Holds 1 gallon.

**Hoje · Texto e controles genéricos.** Recipiente, ferramenta ou insumo. Capacidade, volume ou condições de fabricação em sua descrição informam a decisão do jogador.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-percolator"></a>

## Percolador · Percolator

**Fonte.** Alpha 5, p. 78 · 10 p · 1 espaço(s) · Alquimia e medicina. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Comporta 1 pinta.

**Texto EN.** Holds 1 pint.

**Hoje · Texto e controles genéricos.** Recipiente, ferramenta ou insumo. Capacidade, volume ou condições de fabricação em sua descrição informam a decisão do jogador.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-materials"></a>

## Materiais de fabricação · Materials

**Fonte.** Alpha 5, p. 78 · 1 o · 1 espaço(s) · Alquimia e medicina. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Use materiais no valor de pelo menos metade do valor total dos itens fabricados, com ferramentas ou ambiente adequados. Unidade · lote de 1 ouro.

**Texto EN.** Use materials worth at least half the total value of the items you craft, with suitable tools or a suitable workspace.

**Hoje · Implementado.** Saldo de valor de materiais e ocupação são derivados, com lotes e saldo remanescente. Fabricar, Artífice Arcano e transmutação usam a mesma unidade monetária.

**Manter.** Preservar a transação e distinguir materiais carregados de lotes fora da carga. Os sistemas atuais já representam a parte determinística. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-mortar-and-pestle"></a>

## Almofariz e pilão · Mortar and pestle

**Fonte.** Alpha 5, p. 78 · 10 p · 1 espaço(s) · Alquimia e medicina. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Na tabela, preço por unidade e ocupação acima. A aplicação não publica um modificador próprio adicional para a entrada.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** Recipiente, ferramenta ou insumo. Capacidade, volume ou condições de fabricação em sua descrição informam a decisão do jogador.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-oil-flask"></a>

## Frasco de óleo · Oil, flask

**Fonte.** Alpha 5, p. 78 · 1 p · 1 espaço(s) · Alquimia e medicina. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Regra editorial Óleo no frasco · A lista de alquimia e medicina cobra 1 prata pelo frasco de óleo. A tabela alquímica cobra 10 pratas pelo óleo básico e só ele tem o efeito detalhado de combustível. Confirme se o frasco avulso é do mesmo óleo quando seu efeito importar.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima. Nota editorial associada · Óleo no frasco.

**Hoje · Implementado.** Frasco comprado no equipamento comum. A aplicação em arma ou retirada unitária é explícita. A fórmula de óleo básico é outro ID.

**Manter.** Preservar o vínculo de óleo por cópia. O combustível de lanterna continua por Jornada declarada. Os sistemas atuais já representam a parte determinística. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-clay-pot"></a>

## Panela de barro · Pot, clay

**Fonte.** Alpha 5, p. 78 · 1 p · 1 espaço(s) · Alquimia e medicina. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Comporta 1 galão.

**Texto EN.** Holds 1 gallon.

**Hoje · Texto e controles genéricos.** Recipiente, ferramenta ou insumo. Capacidade, volume ou condições de fabricação em sua descrição informam a decisão do jogador.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-iron-pot"></a>

## Panela de ferro · Pot, iron

**Fonte.** Alpha 5, p. 78 · 5 p · 1 espaço(s) · Alquimia e medicina. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Comporta 1 galão.

**Texto EN.** Holds 1 gallon.

**Hoje · Texto e controles genéricos.** Recipiente, ferramenta ou insumo. Capacidade, volume ou condições de fabricação em sua descrição informam a decisão do jogador.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-tongs"></a>

## Tenaz · Tongs

**Fonte.** Alpha 5, p. 78 · 3 p · 1 espaço(s) · Alquimia e medicina. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Na tabela, preço por unidade e ocupação acima. A aplicação não publica um modificador próprio adicional para a entrada.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** Recipiente, ferramenta ou insumo. Capacidade, volume ou condições de fabricação em sua descrição informam a decisão do jogador.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-clay-vial"></a>

## Ampola de argila · Vial, clay

**Fonte.** Alpha 5, p. 78 · 1 p · 1 espaço(s) · Alquimia e medicina. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Comporta 4 onças.

**Texto EN.** Holds 4 ounces.

**Hoje · Texto e controles genéricos.** Recipiente, ferramenta ou insumo. Capacidade, volume ou condições de fabricação em sua descrição informam a decisão do jogador.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-glass-vial"></a>

## Ampola de vidro · Vial, glass

**Fonte.** Alpha 5, p. 78 · 3 p · 1 espaço(s) · Alquimia e medicina. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Comporta 4 onças.

**Texto EN.** Holds 4 ounces.

**Hoje · Texto e controles genéricos.** Recipiente, ferramenta ou insumo. Capacidade, volume ou condições de fabricação em sua descrição informam a decisão do jogador.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-metal-vial"></a>

## Ampola de metal · Vial, metal

**Fonte.** Alpha 5, p. 78 · 10 p · 1 espaço(s) · Alquimia e medicina. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Comporta 4 onças.

**Texto EN.** Holds 4 ounces.

**Hoje · Texto e controles genéricos.** Recipiente, ferramenta ou insumo. Capacidade, volume ou condições de fabricação em sua descrição informam a decisão do jogador.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-gold-inlaid-vial"></a>

## Ampola com incrustações de ouro · Vial, gold-inlaid

**Fonte.** Alpha 5, p. 78 · 1 o · 1 espaço(s) · Alquimia e medicina. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Comporta 4 onças.

**Texto EN.** Holds 4 ounces.

**Hoje · Texto e controles genéricos.** Recipiente, ferramenta ou insumo. Capacidade, volume ou condições de fabricação em sua descrição informam a decisão do jogador.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-astrolabe"></a>

## Astrolábio · Astrolabe

**Fonte.** Alpha 5, p. 78 · 20 p · 1 espaço(s) · Astronomia e navegação. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Na tabela, preço por unidade e ocupação acima. A aplicação não publica um modificador próprio adicional para a entrada.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** Cartografia, orientação e observação são tarefas dependentes do acesso ao objeto e às condições da cena.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-map-case"></a>

## Estojo de mapas ou pergaminhos · Case, map/scroll

**Fonte.** Alpha 5, p. 78 · 10 p · 1 espaço(s) · Astronomia e navegação. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Na tabela, preço por unidade e ocupação acima. A aplicação não publica um modificador próprio adicional para a entrada.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** Cartografia, orientação e observação são tarefas dependentes do acesso ao objeto e às condições da cena.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-compass"></a>

## Bússola · Compass

**Fonte.** Alpha 5, p. 78 · 20 p · 1 espaço(s) · Astronomia e navegação. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Na tabela, preço por unidade e ocupação acima. A aplicação não publica um modificador próprio adicional para a entrada.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** Cartografia, orientação e observação são tarefas dependentes do acesso ao objeto e às condições da cena.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-orrery"></a>

## Planetário mecânico · Orrery

**Fonte.** Alpha 5, p. 78 · 3 o · 2 espaço(s) · Astronomia e navegação. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Na tabela, preço por unidade e ocupação acima. A aplicação não publica um modificador próprio adicional para a entrada.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** Cartografia, orientação e observação são tarefas dependentes do acesso ao objeto e às condições da cena.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-periscope"></a>

## Periscópio · Periscope

**Fonte.** Alpha 5, p. 78 · 2 o · 1 espaço(s) · Astronomia e navegação. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Na tabela, preço por unidade e ocupação acima. A aplicação não publica um modificador próprio adicional para a entrada.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** Cartografia, orientação e observação são tarefas dependentes do acesso ao objeto e às condições da cena.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-spyglass"></a>

## Luneta · Spyglass

**Fonte.** Alpha 5, p. 78 · 1 o · 1 espaço(s) · Astronomia e navegação. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Na tabela, preço por unidade e ocupação acima. A aplicação não publica um modificador próprio adicional para a entrada.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** Cartografia, orientação e observação são tarefas dependentes do acesso ao objeto e às condições da cena.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-sundial"></a>

## Relógio de sol · Sundial

**Fonte.** Alpha 5, p. 78 · 2 o 50 p · 1 espaço(s) · Astronomia e navegação. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Na tabela, preço por unidade e ocupação acima. A aplicação não publica um modificador próprio adicional para a entrada.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** Cartografia, orientação e observação são tarefas dependentes do acesso ao objeto e às condições da cena.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-telescope"></a>

## Telescópio · Telescope

**Fonte.** Alpha 5, p. 78 · 2 o · 2 espaço(s) · Astronomia e navegação. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Na tabela, preço por unidade e ocupação acima. A aplicação não publica um modificador próprio adicional para a entrada.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** Cartografia, orientação e observação são tarefas dependentes do acesso ao objeto e às condições da cena.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-animal-feed"></a>

## Ração animal · Animal feed

**Fonte.** Alpha 5, p. 78 · 5 c · 1 espaço(s) · Animais, montarias e transporte. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Unidade · dia.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** Aquisição e estoque mantêm a distinção de carga pessoal da tabela. Tarefas da criatura, sela e distribuição de carga são decisões da mesa.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-light-barding"></a>

## Armadura leve de montaria · Barding, light

**Fonte.** Alpha 5, p. 78 · 1 o · 2 espaço(s) · Animais, montarias e transporte. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Na tabela, preço por unidade e ocupação acima. A aplicação não publica um modificador próprio adicional para a entrada.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** O objeto é Armadura de montaria, com seus próprios espaços. Não substitui a armadura vestida pelo herói.

**Deixar manual.** A regra da montaria e seu dono ficam na mesa. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-heavy-barding"></a>

## Armadura pesada de montaria · Barding, heavy

**Fonte.** Alpha 5, p. 78 · 2 o 50 p · 3 espaço(s) · Animais, montarias e transporte. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Na tabela, preço por unidade e ocupação acima. A aplicação não publica um modificador próprio adicional para a entrada.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** O objeto é Armadura pesada de montaria. Não aumenta Armadura do herói.

**Deixar manual.** A regra da montaria e seu dono ficam na mesa. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-camel"></a>

## Camelo · Camel

**Fonte.** Alpha 5, p. 78 · 10 o · ocupação não indicada espaço(s) · Animais, montarias e transporte. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Capacidade de transporte de 12 espaços. Deslocamento de viagem de 10 unidades de rota por Jornada no catálogo.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** Veículo ou montaria comprável com capacidade e velocidade de rota na referência. Fica fora da carga pessoal.

**Deixar manual.** Manter distribuição de carga e uso da rota na mesa, utilizando os números disponíveis. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-cart"></a>

## Carroça · Cart

**Fonte.** Alpha 5, p. 78 · 5 o · ocupação não indicada espaço(s) · Animais, montarias e transporte. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Capacidade de transporte de 50 espaços.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** Veículo ou montaria comprável com capacidade e velocidade de rota na referência. Fica fora da carga pessoal.

**Deixar manual.** Manter distribuição de carga e uso da rota na mesa, utilizando os números disponíveis. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-cat"></a>

## Gato · Cat

**Fonte.** Alpha 5, p. 78 · 1 o · ocupação não indicada espaço(s) · Animais, montarias e transporte. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Na tabela, preço por unidade e ocupação acima. A aplicação não publica um modificador próprio adicional para a entrada.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** Aquisição e estoque mantêm a distinção de carga pessoal da tabela. Tarefas da criatura, sela e distribuição de carga são decisões da mesa.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-bison"></a>

## Bisão · Bison

**Fonte.** Alpha 5, p. 78 · 25 o · ocupação não indicada espaço(s) · Animais, montarias e transporte. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Na tabela, preço por unidade e ocupação acima. A aplicação não publica um modificador próprio adicional para a entrada.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** Aquisição e estoque mantêm a distinção de carga pessoal da tabela. Tarefas da criatura, sela e distribuição de carga são decisões da mesa.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-bull"></a>

## Touro · Bull

**Fonte.** Alpha 5, p. 78 · 60 o · ocupação não indicada espaço(s) · Animais, montarias e transporte. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Na tabela, preço por unidade e ocupação acima. A aplicação não publica um modificador próprio adicional para a entrada.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** Aquisição e estoque mantêm a distinção de carga pessoal da tabela. Tarefas da criatura, sela e distribuição de carga são decisões da mesa.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-cow"></a>

## Vaca · Cow

**Fonte.** Alpha 5, p. 78 · 9 o · ocupação não indicada espaço(s) · Animais, montarias e transporte. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Na tabela, preço por unidade e ocupação acima. A aplicação não publica um modificador próprio adicional para a entrada.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** Aquisição e estoque mantêm a distinção de carga pessoal da tabela. Tarefas da criatura, sela e distribuição de carga são decisões da mesa.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-ox"></a>

## Boi · Ox

**Fonte.** Alpha 5, p. 78 · 5 o · ocupação não indicada espaço(s) · Animais, montarias e transporte. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Na tabela, preço por unidade e ocupação acima. A aplicação não publica um modificador próprio adicional para a entrada.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** Aquisição e estoque mantêm a distinção de carga pessoal da tabela. Tarefas da criatura, sela e distribuição de carga são decisões da mesa.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-dog"></a>

## Cão comum · Dog, common

**Fonte.** Alpha 5, p. 78 · 2 o · ocupação não indicada espaço(s) · Animais, montarias e transporte. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Na tabela, preço por unidade e ocupação acima. A aplicação não publica um modificador próprio adicional para a entrada.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** Aquisição e estoque mantêm a distinção de carga pessoal da tabela. Tarefas da criatura, sela e distribuição de carga são decisões da mesa.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-warhound"></a>

## Cão de guerra · Dog, warhound

**Fonte.** Alpha 5, p. 78 · 10 o · ocupação não indicada espaço(s) · Animais, montarias e transporte. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Na tabela, preço por unidade e ocupação acima. A aplicação não publica um modificador próprio adicional para a entrada.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** Aquisição e estoque mantêm a distinção de carga pessoal da tabela. Tarefas da criatura, sela e distribuição de carga são decisões da mesa.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-elephant"></a>

## Elefante · Elephant

**Fonte.** Alpha 5, p. 78 · 20 o · ocupação não indicada espaço(s) · Animais, montarias e transporte. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Capacidade de transporte de 96 espaços. Deslocamento de viagem de 8 unidades de rota por Jornada no catálogo.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** Veículo ou montaria comprável com capacidade e velocidade de rota na referência. Fica fora da carga pessoal.

**Deixar manual.** Manter distribuição de carga e uso da rota na mesa, utilizando os números disponíveis. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-hen"></a>

## Galinha · Chicken, hen

**Fonte.** Alpha 5, p. 78 · 2 p · 1 espaço(s) · Animais, montarias e transporte. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Na tabela, preço por unidade e ocupação acima. A aplicação não publica um modificador próprio adicional para a entrada.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** Aquisição e estoque mantêm a distinção de carga pessoal da tabela. Tarefas da criatura, sela e distribuição de carga são decisões da mesa.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-rooster"></a>

## Galo · Chicken, rooster

**Fonte.** Alpha 5, p. 78 · 1 p · 1 espaço(s) · Animais, montarias e transporte. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Na tabela, preço por unidade e ocupação acima. A aplicação não publica um modificador próprio adicional para a entrada.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** Aquisição e estoque mantêm a distinção de carga pessoal da tabela. Tarefas da criatura, sela e distribuição de carga são decisões da mesa.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-duck"></a>

## Pato · Duck

**Fonte.** Alpha 5, p. 78 · 5 p · 1 espaço(s) · Animais, montarias e transporte. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Na tabela, preço por unidade e ocupação acima. A aplicação não publica um modificador próprio adicional para a entrada.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** Aquisição e estoque mantêm a distinção de carga pessoal da tabela. Tarefas da criatura, sela e distribuição de carga são decisões da mesa.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-draft-horse"></a>

## Cavalo de tração · Horse, draft

**Fonte.** Alpha 5, p. 78 · 4 o · ocupação não indicada espaço(s) · Animais, montarias e transporte. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Capacidade de transporte de 14 espaços. Deslocamento de viagem de 6 unidades de rota por Jornada no catálogo.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** Veículo ou montaria comprável com capacidade e velocidade de rota na referência. Fica fora da carga pessoal.

**Deixar manual.** Manter distribuição de carga e uso da rota na mesa, utilizando os números disponíveis. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-pony"></a>

## Pônei · Horse, pony

**Fonte.** Alpha 5, p. 78 · 3 o 50 p · ocupação não indicada espaço(s) · Animais, montarias e transporte. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Capacidade de transporte de 10 espaços. Deslocamento de viagem de 6 unidades de rota por Jornada no catálogo.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** Veículo ou montaria comprável com capacidade e velocidade de rota na referência. Fica fora da carga pessoal.

**Deixar manual.** Manter distribuição de carga e uso da rota na mesa, utilizando os números disponíveis. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-riding-horse"></a>

## Cavalo de sela · Horse, riding

**Fonte.** Alpha 5, p. 78 · 7 o 50 p · ocupação não indicada espaço(s) · Animais, montarias e transporte. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Capacidade de transporte de 12 espaços. Deslocamento de viagem de 16 unidades de rota por Jornada no catálogo.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** Veículo ou montaria comprável com capacidade e velocidade de rota na referência. Fica fora da carga pessoal.

**Deixar manual.** Manter distribuição de carga e uso da rota na mesa, utilizando os números disponíveis. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-warhorse"></a>

## Cavalo de guerra · Horse, warhorse

**Fonte.** Alpha 5, p. 78 · 25 o · ocupação não indicada espaço(s) · Animais, montarias e transporte. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Capacidade de transporte de 16 espaços. Deslocamento de viagem de 8 unidades de rota por Jornada no catálogo.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** Veículo ou montaria comprável com capacidade e velocidade de rota na referência. Fica fora da carga pessoal.

**Deixar manual.** Manter distribuição de carga e uso da rota na mesa, utilizando os números disponíveis. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-mule"></a>

## Mula · Mule

**Fonte.** Alpha 5, p. 78 · 3 o · ocupação não indicada espaço(s) · Animais, montarias e transporte. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Capacidade de transporte de 11 espaços. Deslocamento de viagem de 6 unidades de rota por Jornada no catálogo.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** Veículo ou montaria comprável com capacidade e velocidade de rota na referência. Fica fora da carga pessoal.

**Deixar manual.** Manter distribuição de carga e uso da rota na mesa, utilizando os números disponíveis. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-rabbit"></a>

## Coelho · Rabbit

**Fonte.** Alpha 5, p. 78 · 30 p · ocupação não indicada espaço(s) · Animais, montarias e transporte. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Na tabela, preço por unidade e ocupação acima. A aplicação não publica um modificador próprio adicional para a entrada.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** Aquisição e estoque mantêm a distinção de carga pessoal da tabela. Tarefas da criatura, sela e distribuição de carga são decisões da mesa.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-rat"></a>

## Rato · Rat

**Fonte.** Alpha 5, p. 78 · 10 p · 1 espaço(s) · Animais, montarias e transporte. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Na tabela, preço por unidade e ocupação acima. A aplicação não publica um modificador próprio adicional para a entrada.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** Aquisição e estoque mantêm a distinção de carga pessoal da tabela. Tarefas da criatura, sela e distribuição de carga são decisões da mesa.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-rat-bag"></a>

## Saco com 20 ratos · Rats, bag of 20

**Fonte.** Alpha 5, p. 78 · 2 o · 2 espaço(s) · Animais, montarias e transporte. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Unidade · saco com 20.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** Sacola de ratos é estoque do catálogo. O uso não concede vínculo de Familiar ou Companheiro.

**Deixar manual.** Não criar automaticamente uma criatura controlada. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-saddle-and-tack"></a>

## Sela e arreios · Saddle & tack

**Fonte.** Alpha 5, p. 78 · 2 o 50 p · ocupação não indicada espaço(s) · Animais, montarias e transporte. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Acrescenta 5 espaços à capacidade de transporte da montaria.

**Texto EN.** Adds 5 Slots to the mount’s carrying capacity.

**Hoje · Texto e controles genéricos.** O +5 se refere à capacidade da montaria, não à carga do herói. A ficha mostra a referência e a montaria fora da carga.

**Deixar manual.** Conservar separação entre capacidades. Distribuição de carga em transporte continua manual. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-stabling"></a>

## Estábulo · Stabling

**Fonte.** Alpha 5, p. 78 · 5 p · ocupação não indicada espaço(s) · Animais, montarias e transporte. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Unidade · dia. Fora do inventário pessoal.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** Aquisição e estoque mantêm a distinção de carga pessoal da tabela. Tarefas da criatura, sela e distribuição de carga são decisões da mesa.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-wagon"></a>

## Carroção · Wagon

**Fonte.** Alpha 5, p. 78 · 15 o · ocupação não indicada espaço(s) · Animais, montarias e transporte. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Capacidade de transporte de 150 espaços.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** Veículo ou montaria comprável com capacidade e velocidade de rota na referência. Fica fora da carga pessoal.

**Deixar manual.** Manter distribuição de carga e uso da rota na mesa, utilizando os números disponíveis. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-canoe"></a>

## Canoa · Canoe

**Fonte.** Alpha 5, p. 17 · 5 o · ocupação não indicada espaço(s) · Embarcações. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Capacidade de transporte de 5 espaços. Deslocamento de viagem de 12 unidades de rota por Jornada no catálogo.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** Veículo ou montaria comprável com capacidade e velocidade de rota na referência. Fica fora da carga pessoal.

**Deixar manual.** Manter distribuição de carga e uso da rota na mesa, utilizando os números disponíveis. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-caravel"></a>

## Caravela · Caravel

**Fonte.** Alpha 5, p. 17 · 1000 o · ocupação não indicada espaço(s) · Embarcações. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Capacidade de transporte de 1000 espaços. Deslocamento de viagem de 30 unidades de rota por Jornada no catálogo.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** Veículo ou montaria comprável com capacidade e velocidade de rota na referência. Fica fora da carga pessoal.

**Deixar manual.** Manter distribuição de carga e uso da rota na mesa, utilizando os números disponíveis. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-galley"></a>

## Galé · Galley

**Fonte.** Alpha 5, p. 17 · 3000 o · ocupação não indicada espaço(s) · Embarcações. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Capacidade de transporte de 3000 espaços. Deslocamento de viagem de 24 unidades de rota por Jornada no catálogo.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** Veículo ou montaria comprável com capacidade e velocidade de rota na referência. Fica fora da carga pessoal.

**Deixar manual.** Manter distribuição de carga e uso da rota na mesa, utilizando os números disponíveis. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-keelboat"></a>

## Barco de quilha · Keelboat

**Fonte.** Alpha 5, p. 17 · 300 o · ocupação não indicada espaço(s) · Embarcações. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Capacidade de transporte de 300 espaços. Deslocamento de viagem de 6 unidades de rota por Jornada no catálogo.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** Veículo ou montaria comprável com capacidade e velocidade de rota na referência. Fica fora da carga pessoal.

**Deixar manual.** Manter distribuição de carga e uso da rota na mesa, utilizando os números disponíveis. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-longship"></a>

## Navio longo · Longship

**Fonte.** Alpha 5, p. 17 · 1000 o · ocupação não indicada espaço(s) · Embarcações. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Capacidade de transporte de 1000 espaços. Deslocamento de viagem de 30 unidades de rota por Jornada no catálogo.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** Veículo ou montaria comprável com capacidade e velocidade de rota na referência. Fica fora da carga pessoal.

**Deixar manual.** Manter distribuição de carga e uso da rota na mesa, utilizando os números disponíveis. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-rowboat"></a>

## Barco a remo · Rowboat

**Fonte.** Alpha 5, p. 17 · 5 o · ocupação não indicada espaço(s) · Embarcações. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Capacidade de transporte de 30 espaços. Deslocamento de viagem de 6 unidades de rota por Jornada no catálogo.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** Veículo ou montaria comprável com capacidade e velocidade de rota na referência. Fica fora da carga pessoal.

**Deixar manual.** Manter distribuição de carga e uso da rota na mesa, utilizando os números disponíveis. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-sailboat"></a>

## Veleiro · Sailboat

**Fonte.** Alpha 5, p. 17 · 1000 o · ocupação não indicada espaço(s) · Embarcações. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Capacidade de transporte de 1000 espaços. Deslocamento de viagem de 30 unidades de rota por Jornada no catálogo.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** Veículo ou montaria comprável com capacidade e velocidade de rota na referência. Fica fora da carga pessoal.

**Deixar manual.** Manter distribuição de carga e uso da rota na mesa, utilizando os números disponíveis. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-warship"></a>

## Navio de guerra · Warship

**Fonte.** Alpha 5, p. 17 · 2500 o · ocupação não indicada espaço(s) · Embarcações. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Capacidade de transporte de 2500 espaços. Deslocamento de viagem de 24 unidades de rota por Jornada no catálogo.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** Veículo ou montaria comprável com capacidade e velocidade de rota na referência. Fica fora da carga pessoal.

**Deixar manual.** Manter distribuição de carga e uso da rota na mesa, utilizando os números disponíveis. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-book"></a>

## Livro · Book

**Fonte.** Alpha 5, p. 79 · 20 p · 1 espaço(s) · Livros e magia. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Na tabela, preço por unidade e ocupação acima. A aplicação não publica um modificador próprio adicional para a entrada.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** Material de leitura, escrita ou rito fornecido pela loja. A simples posse não concede feitiço nem modifica a Conjuração.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-candle"></a>

## Vela de loja · Candle

**Fonte.** Alpha 5, p. 79 · 50 c · 0 espaço(s) · Livros e magia. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Regra editorial Vela comum · A lista de livros e magia dá 50 cobres e 0 espaços para a vela. A tabela alquímica dá 1 cobre para a vela básica e a regra geral alquímica indica 1 espaço. Confirme se são versões distintas ou linhas conflitantes.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima. Nota editorial associada · Vela comum.

**Hoje · Texto e controles genéricos.** Material de leitura, escrita ou rito fornecido pela loja. A simples posse não concede feitiço nem modifica a Conjuração.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-chalk-bag"></a>

## Saco de giz · Chalk, bag of

**Fonte.** Alpha 5, p. 79 · 20 p · 1 espaço(s) · Livros e magia. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Na tabela, preço por unidade e ocupação acima. A aplicação não publica um modificador próprio adicional para a entrada.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** Material de leitura, escrita ou rito fornecido pela loja. A simples posse não concede feitiço nem modifica a Conjuração.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-hourglass"></a>

## Ampulheta de 1 hora · Hourglass, Hour

**Fonte.** Alpha 5, p. 79 · 20 p · 1 espaço(s) · Livros e magia. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Na tabela, preço por unidade e ocupação acima. A aplicação não publica um modificador próprio adicional para a entrada.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** Material de leitura, escrita ou rito fornecido pela loja. A simples posse não concede feitiço nem modifica a Conjuração.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-candle-mold"></a>

## Molde para velas · Candle mold

**Fonte.** Alpha 5, p. 79 · 12 p · 1 espaço(s) · Livros e magia. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Na tabela, preço por unidade e ocupação acima. A aplicação não publica um modificador próprio adicional para a entrada.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** Material de leitura, escrita ou rito fornecido pela loja. A simples posse não concede feitiço nem modifica a Conjuração.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-censer"></a>

## Turíbulo · Censer

**Fonte.** Alpha 5, p. 79 · 50 p · 1 espaço(s) · Livros e magia. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Na tabela, preço por unidade e ocupação acima. A aplicação não publica um modificador próprio adicional para a entrada.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** Material de leitura, escrita ou rito fornecido pela loja. A simples posse não concede feitiço nem modifica a Conjuração.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-incense"></a>

## Incenso · Incense (stick)

**Fonte.** Alpha 5, p. 79 · 5 c · 0 espaço(s) · Livros e magia. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Unidade · vareta.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** Material de leitura, escrita ou rito fornecido pela loja. A simples posse não concede feitiço nem modifica a Conjuração.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-enchanted-ink"></a>

## Tinta encantada · Ink, enchanted (1 oz)

**Fonte.** Alpha 5, p. 79 · 1 o · 1 espaço(s) · Livros e magia. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Unidade · onça.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** Insumo para trabalhos mágicos. O valor pertence ao preço por unidade. A ficha não armazena inscrições nem receita de pergaminho por unidade.

**Deixar manual.** Manter custo separado da Mana e das regras de conjuração por item. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-writing-ink"></a>

## Tinta de escrita · Ink, writing (1 oz)

**Fonte.** Alpha 5, p. 79 · 10 p · 1 espaço(s) · Livros e magia. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Unidade · onça.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** Material de leitura, escrita ou rito fornecido pela loja. A simples posse não concede feitiço nem modifica a Conjuração.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-magnifying-glass"></a>

## Lupa · Magnifying glass

**Fonte.** Alpha 5, p. 79 · 50 p · 1 espaço(s) · Livros e magia. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Na tabela, preço por unidade e ocupação acima. A aplicação não publica um modificador próprio adicional para a entrada.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** Material de leitura, escrita ou rito fornecido pela loja. A simples posse não concede feitiço nem modifica a Conjuração.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-paper"></a>

## Papel · Paper (1 sheet)

**Fonte.** Alpha 5, p. 79 · 2 p · 0 espaço(s) · Livros e magia. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Unidade · folha.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** Material de leitura, escrita ou rito fornecido pela loja. A simples posse não concede feitiço nem modifica a Conjuração.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-parchment"></a>

## Pergaminho para escrita · Parchment (1 sheet)

**Fonte.** Alpha 5, p. 79 · 1 p · 0 espaço(s) · Livros e magia. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Unidade · folha.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** Material de leitura, escrita ou rito fornecido pela loja. A simples posse não concede feitiço nem modifica a Conjuração.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-quill"></a>

## Pena de escrita · Quill

**Fonte.** Alpha 5, p. 79 · 5 p · 0 espaço(s) · Livros e magia. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Na tabela, preço por unidade e ocupação acima. A aplicação não publica um modificador próprio adicional para a entrada.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** Material de leitura, escrita ou rito fornecido pela loja. A simples posse não concede feitiço nem modifica a Conjuração.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-scribing-tools"></a>

## Ferramentas de escriba · Scribing Tools

**Fonte.** Alpha 5, p. 79 · 50 p · 2 espaço(s) · Livros e magia. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Na tabela, preço por unidade e ocupação acima. A aplicação não publica um modificador próprio adicional para a entrada.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** Ferramenta para escrita e fabricação nas condições da mesa. A origem de feitiço inscrito não vem de possuir a ferramenta.

**Deixar manual.** Manter como ferramenta comum. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-blank-scroll"></a>

## Rolo de pergaminho em branco · Scroll, blank

**Fonte.** Alpha 5, p. 79 · 1 o · 0 espaço(s) · Livros e magia. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Na tabela, preço por unidade e ocupação acima. A aplicação não publica um modificador próprio adicional para a entrada.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** O pergaminho em branco é um insumo do equipamento. Pergaminhos encantados e de feitiço são Relíquias diferentes.

**Deixar manual.** Não conjurar com o item em branco. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-sealing-wax"></a>

## Lacre de cera · Sealing wax

**Fonte.** Alpha 5, p. 79 · 5 p · 1 espaço(s) · Livros e magia. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Na tabela, preço por unidade e ocupação acima. A aplicação não publica um modificador próprio adicional para a entrada.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** Material de leitura, escrita ou rito fornecido pela loja. A simples posse não concede feitiço nem modifica a Conjuração.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-spellbook"></a>

## Livro de feitiços · Spellbook

**Fonte.** Alpha 5, p. 79 · 30 o · 1 espaço(s) · Livros e magia. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Relíquia e Foco. Quem lê um feitiço inscrito pode Conjurá-lo como se o conhecesse. Quem fabrica o livro deve conhecer os feitiços que inscreve e pode fabricá-lo com a atividade Estudar. Seu valor é 30 ouros, multiplicado por dez para cada feitiço adicional. Regra editorial Disponibilidade do livro de feitiços · O preço de 30 ouros vem com um asterisco. Os feitiços inscritos têm seu próprio valor. A aquisição e o conteúdo da relíquia dependem do mestre.

**Texto EN.** A relic and a spellcasting trinket. A reader can Cast a Spell in the book as if they know it. A crafter must know each Spell they write into it and can create it with the Study activity. Its value starts at 30 gold and is multiplied by ten for each additional Spell.

**Hoje · Parcial.** A linha de estoque é uma Relíquia e Foco que pode ser empunhado. Não guarda seus feitiços inscritos em cada cópia.

**Implementar.** Ver a avaliação de Relíquia nomeada. Reusar Fonte de Conjuração, Calculadora e dados da cópia. Impacto, intrusão e esforço — Moderado/alto · intrusão baixa · esforço médio. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

- [ ] Aprovar a aplicação de R3 a Livro de feitiços. Ver [decisão conjunta](owner-review.md#r3).

<a id="equipamento-trinket"></a>

## Foco · Trinket

**Fonte.** Alpha 5, p. 79 · 50 p · 1 espaço(s) · Livros e magia. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Você pode segurar o Foco em uma mão para Conjurar. A aparência fica à sua escolha.

**Texto EN.** Hold the trinket in one hand to meet the requirement for an open hand when you Cast. Choose its appearance as part of your character description.

**Hoje · Implementado.** Foco empunhado libera a Conjuração conforme as mãos, arma de classe ou origem ancestral. A aparência da lista de sugestões é editorial.

**Manter.** Preservar as mãos e o uso através da Calculadora. Os sistemas atuais já representam a parte determinística. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-wood-stake"></a>

## Estaca de madeira · Wood stake

**Fonte.** Alpha 5, p. 79 · 2 c · 1 espaço(s) · Livros e magia. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Na tabela, preço por unidade e ocupação acima. A aplicação não publica um modificador próprio adicional para a entrada.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** Material de leitura, escrita ou rito fornecido pela loja. A simples posse não concede feitiço nem modifica a Conjuração.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-blanket"></a>

## Cobertor · Blanket

**Fonte.** Alpha 5, p. 79 · 4 p · 1 espaço(s) · Roupas, higiene e tecidos. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Na tabela, preço por unidade e ocupação acima. A aplicação não publica um modificador próprio adicional para a entrada.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** Roupa, proteção, tecido ou item pessoal vendido por unidade de catálogo. Ajuste de espaço segue uso vestido quando o perfil o admite. Influência ambiental e narrativa permanece na mesa.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-casual-clothes"></a>

## Roupas comuns · Clothes, casual

**Fonte.** Alpha 5, p. 79 · 50 p · 1 espaço(s) · Roupas, higiene e tecidos. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** A peça vestida usa o registro de roupa e ocupa zero na carga.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** Roupa, proteção, tecido ou item pessoal vendido por unidade de catálogo. Ajuste de espaço segue uso vestido quando o perfil o admite. Influência ambiental e narrativa permanece na mesa.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-formal-clothes"></a>

## Roupas formais · Clothes, formal

**Fonte.** Alpha 5, p. 79 · 1 o 50 p · 1 espaço(s) · Roupas, higiene e tecidos. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** A peça vestida usa o registro de roupa e ocupa zero na carga.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** Roupa, proteção, tecido ou item pessoal vendido por unidade de catálogo. Ajuste de espaço segue uso vestido quando o perfil o admite. Influência ambiental e narrativa permanece na mesa.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-winter-clothes"></a>

## Roupas de inverno · Clothes, winter set

**Fonte.** Alpha 5, p. 79 · 1 o · 1 espaço(s) · Roupas, higiene e tecidos. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** A peça vestida usa o registro de roupa e ocupa zero na carga.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** Peça vestível sem ocupar carga após vestir. A proteção contra ambiente, quando decidida externamente, não altera Resistência geral de Frio.

**Deixar manual.** Usar a opção de roupa vestida e referência de ambiente. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-belt"></a>

## Cinto · Belt

**Fonte.** Alpha 5, p. 79 · 5 p · 1 espaço(s) · Roupas, higiene e tecidos. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Na tabela, preço por unidade e ocupação acima. A aplicação não publica um modificador próprio adicional para a entrada.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** Roupa, proteção, tecido ou item pessoal vendido por unidade de catálogo. Ajuste de espaço segue uso vestido quando o perfil o admite. Influência ambiental e narrativa permanece na mesa.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-boots"></a>

## Botas · Boots

**Fonte.** Alpha 5, p. 79 · 10 p · 1 espaço(s) · Roupas, higiene e tecidos. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Na tabela, preço por unidade e ocupação acima. A aplicação não publica um modificador próprio adicional para a entrada.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** Roupa, proteção, tecido ou item pessoal vendido por unidade de catálogo. Ajuste de espaço segue uso vestido quando o perfil o admite. Influência ambiental e narrativa permanece na mesa.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-cape"></a>

## Capa · Cape

**Fonte.** Alpha 5, p. 79 · 8 p · 1 espaço(s) · Roupas, higiene e tecidos. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Na tabela, preço por unidade e ocupação acima. A aplicação não publica um modificador próprio adicional para a entrada.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** Roupa, proteção, tecido ou item pessoal vendido por unidade de catálogo. Ajuste de espaço segue uso vestido quando o perfil o admite. Influência ambiental e narrativa permanece na mesa.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-cloak"></a>

## Manto · Cloak

**Fonte.** Alpha 5, p. 79 · 5 p · 1 espaço(s) · Roupas, higiene e tecidos. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Na tabela, preço por unidade e ocupação acima. A aplicação não publica um modificador próprio adicional para a entrada.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** Roupa, proteção, tecido ou item pessoal vendido por unidade de catálogo. Ajuste de espaço segue uso vestido quando o perfil o admite. Influência ambiental e narrativa permanece na mesa.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-cowl"></a>

## Capuz · Cowl

**Fonte.** Alpha 5, p. 79 · 2 p · 1 espaço(s) · Roupas, higiene e tecidos. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Na tabela, preço por unidade e ocupação acima. A aplicação não publica um modificador próprio adicional para a entrada.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** Roupa, proteção, tecido ou item pessoal vendido por unidade de catálogo. Ajuste de espaço segue uso vestido quando o perfil o admite. Influência ambiental e narrativa permanece na mesa.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-doublet"></a>

## Gibão · Doublet

**Fonte.** Alpha 5, p. 79 · 10 p · 1 espaço(s) · Roupas, higiene e tecidos. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Na tabela, preço por unidade e ocupação acima. A aplicação não publica um modificador próprio adicional para a entrada.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** Roupa, proteção, tecido ou item pessoal vendido por unidade de catálogo. Ajuste de espaço segue uso vestido quando o perfil o admite. Influência ambiental e narrativa permanece na mesa.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-frock"></a>

## Vestido · Frock

**Fonte.** Alpha 5, p. 79 · 5 p · 1 espaço(s) · Roupas, higiene e tecidos. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Na tabela, preço por unidade e ocupação acima. A aplicação não publica um modificador próprio adicional para a entrada.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** Roupa, proteção, tecido ou item pessoal vendido por unidade de catálogo. Ajuste de espaço segue uso vestido quando o perfil o admite. Influência ambiental e narrativa permanece na mesa.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-girdle"></a>

## Faixa de cintura · Girdle

**Fonte.** Alpha 5, p. 79 · 7 p · 1 espaço(s) · Roupas, higiene e tecidos. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Na tabela, preço por unidade e ocupação acima. A aplicação não publica um modificador próprio adicional para a entrada.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** Roupa, proteção, tecido ou item pessoal vendido por unidade de catálogo. Ajuste de espaço segue uso vestido quando o perfil o admite. Influência ambiental e narrativa permanece na mesa.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-gloves"></a>

## Luvas · Gloves

**Fonte.** Alpha 5, p. 79 · 2 p · 1 espaço(s) · Roupas, higiene e tecidos. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Na tabela, preço por unidade e ocupação acima. A aplicação não publica um modificador próprio adicional para a entrada.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** Roupa, proteção, tecido ou item pessoal vendido por unidade de catálogo. Ajuste de espaço segue uso vestido quando o perfil o admite. Influência ambiental e narrativa permanece na mesa.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-leggings"></a>

## Perneiras · Leggings

**Fonte.** Alpha 5, p. 79 · 5 p · 1 espaço(s) · Roupas, higiene e tecidos. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Na tabela, preço por unidade e ocupação acima. A aplicação não publica um modificador próprio adicional para a entrada.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** Roupa, proteção, tecido ou item pessoal vendido por unidade de catálogo. Ajuste de espaço segue uso vestido quando o perfil o admite. Influência ambiental e narrativa permanece na mesa.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-mantle"></a>

## Mantilha · Mantle

**Fonte.** Alpha 5, p. 79 · 10 p · 1 espaço(s) · Roupas, higiene e tecidos. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Na tabela, preço por unidade e ocupação acima. A aplicação não publica um modificador próprio adicional para a entrada.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** Roupa, proteção, tecido ou item pessoal vendido por unidade de catálogo. Ajuste de espaço segue uso vestido quando o perfil o admite. Influência ambiental e narrativa permanece na mesa.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-robe"></a>

## Túnica longa · Robe

**Fonte.** Alpha 5, p. 79 · 10 p · 1 espaço(s) · Roupas, higiene e tecidos. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Na tabela, preço por unidade e ocupação acima. A aplicação não publica um modificador próprio adicional para a entrada.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** Roupa, proteção, tecido ou item pessoal vendido por unidade de catálogo. Ajuste de espaço segue uso vestido quando o perfil o admite. Influência ambiental e narrativa permanece na mesa.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-scarf"></a>

## Cachecol · Scarf

**Fonte.** Alpha 5, p. 79 · 1 p · 1 espaço(s) · Roupas, higiene e tecidos. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Na tabela, preço por unidade e ocupação acima. A aplicação não publica um modificador próprio adicional para a entrada.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** Roupa, proteção, tecido ou item pessoal vendido por unidade de catálogo. Ajuste de espaço segue uso vestido quando o perfil o admite. Influência ambiental e narrativa permanece na mesa.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-skirt"></a>

## Saia · Skirt

**Fonte.** Alpha 5, p. 79 · 10 p · 1 espaço(s) · Roupas, higiene e tecidos. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Na tabela, preço por unidade e ocupação acima. A aplicação não publica um modificador próprio adicional para a entrada.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** Roupa, proteção, tecido ou item pessoal vendido por unidade de catálogo. Ajuste de espaço segue uso vestido quando o perfil o admite. Influência ambiental e narrativa permanece na mesa.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-smock"></a>

## Avental · Smock

**Fonte.** Alpha 5, p. 79 · 3 p · 1 espaço(s) · Roupas, higiene e tecidos. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Na tabela, preço por unidade e ocupação acima. A aplicação não publica um modificador próprio adicional para a entrada.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** Roupa, proteção, tecido ou item pessoal vendido por unidade de catálogo. Ajuste de espaço segue uso vestido quando o perfil o admite. Influência ambiental e narrativa permanece na mesa.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-tunic"></a>

## Túnica · Tunic

**Fonte.** Alpha 5, p. 79 · 10 p · 1 espaço(s) · Roupas, higiene e tecidos. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Na tabela, preço por unidade e ocupação acima. A aplicação não publica um modificador próprio adicional para a entrada.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** Roupa, proteção, tecido ou item pessoal vendido por unidade de catálogo. Ajuste de espaço segue uso vestido quando o perfil o admite. Influência ambiental e narrativa permanece na mesa.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-vest"></a>

## Colete · Vest

**Fonte.** Alpha 5, p. 79 · 10 p · 1 espaço(s) · Roupas, higiene e tecidos. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Na tabela, preço por unidade e ocupação acima. A aplicação não publica um modificador próprio adicional para a entrada.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** Roupa, proteção, tecido ou item pessoal vendido por unidade de catálogo. Ajuste de espaço segue uso vestido quando o perfil o admite. Influência ambiental e narrativa permanece na mesa.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-vestments"></a>

## Vestes litúrgicas · Vestments

**Fonte.** Alpha 5, p. 79 · 1 o · 1 espaço(s) · Roupas, higiene e tecidos. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Na tabela, preço por unidade e ocupação acima. A aplicação não publica um modificador próprio adicional para a entrada.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** Roupa, proteção, tecido ou item pessoal vendido por unidade de catálogo. Ajuste de espaço segue uso vestido quando o perfil o admite. Influência ambiental e narrativa permanece na mesa.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-costume"></a>

## Figurino · Costume

**Fonte.** Alpha 5, p. 79 · 50 p · 1 espaço(s) · Roupas, higiene e tecidos. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** A peça vestida usa o registro de roupa e ocupa zero na carga.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** Roupa, proteção, tecido ou item pessoal vendido por unidade de catálogo. Ajuste de espaço segue uso vestido quando o perfil o admite. Influência ambiental e narrativa permanece na mesa.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-plain-fabric"></a>

## Tecido comum · Fabric, plain

**Fonte.** Alpha 5, p. 79 · 50 c · 1 espaço(s) · Roupas, higiene e tecidos. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Unidade · jarda quadrada.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** Roupa, proteção, tecido ou item pessoal vendido por unidade de catálogo. Ajuste de espaço segue uso vestido quando o perfil o admite. Influência ambiental e narrativa permanece na mesa.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-fine-fabric"></a>

## Tecido fino · Fabric, fine

**Fonte.** Alpha 5, p. 79 · 1 p · 1 espaço(s) · Roupas, higiene e tecidos. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Unidade · jarda quadrada.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** Roupa, proteção, tecido ou item pessoal vendido por unidade de catálogo. Ajuste de espaço segue uso vestido quando o perfil o admite. Influência ambiental e narrativa permanece na mesa.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-makeup-kit"></a>

## Kit de maquiagem · Makeup kit

**Fonte.** Alpha 5, p. 79 · 50 p · 1 espaço(s) · Roupas, higiene e tecidos. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Na tabela, preço por unidade e ocupação acima. A aplicação não publica um modificador próprio adicional para a entrada.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** Roupa, proteção, tecido ou item pessoal vendido por unidade de catálogo. Ajuste de espaço segue uso vestido quando o perfil o admite. Influência ambiental e narrativa permanece na mesa.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-mirror"></a>

## Espelho · Mirror

**Fonte.** Alpha 5, p. 79 · 10 p · 1 espaço(s) · Roupas, higiene e tecidos. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Na tabela, preço por unidade e ocupação acima. A aplicação não publica um modificador próprio adicional para a entrada.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** Roupa, proteção, tecido ou item pessoal vendido por unidade de catálogo. Ajuste de espaço segue uso vestido quando o perfil o admite. Influência ambiental e narrativa permanece na mesa.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-sewing-needle"></a>

## Agulha de costura · Needle, sewing

**Fonte.** Alpha 5, p. 79 · 1 c · 0 espaço(s) · Roupas, higiene e tecidos. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Na tabela, preço por unidade e ocupação acima. A aplicação não publica um modificador próprio adicional para a entrada.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** Roupa, proteção, tecido ou item pessoal vendido por unidade de catálogo. Ajuste de espaço segue uso vestido quando o perfil o admite. Influência ambiental e narrativa permanece na mesa.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-razor"></a>

## Navalha de barbear · Razor, shaving

**Fonte.** Alpha 5, p. 79 · 10 p · 1 espaço(s) · Roupas, higiene e tecidos. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Na tabela, preço por unidade e ocupação acima. A aplicação não publica um modificador próprio adicional para a entrada.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** Roupa, proteção, tecido ou item pessoal vendido por unidade de catálogo. Ajuste de espaço segue uso vestido quando o perfil o admite. Influência ambiental e narrativa permanece na mesa.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-twine"></a>

## Barbante · String/twine

**Fonte.** Alpha 5, p. 79 · 2 p · 1 espaço(s) · Roupas, higiene e tecidos. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Unidade · rolo de 100 pés.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** Roupa, proteção, tecido ou item pessoal vendido por unidade de catálogo. Ajuste de espaço segue uso vestido quando o perfil o admite. Influência ambiental e narrativa permanece na mesa.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-backpack"></a>

## Mochila · Backpack

**Fonte.** Alpha 5, p. 79 · 5 p · 1 espaço(s) · Recipientes. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Vestida, concede 2 espaços de capacidade e ocupa 0 espaços. Carregada sem vestir, ocupa 1 espaço. Você só se beneficia de uma mochila por vez.

**Texto EN.** A worn backpack adds 2 Slots to your capacity and occupies 0 Slots. Carrying it unworn takes 1 Slot. You can benefit from one backpack at a time.

**Hoje · Decisão de fonte.** A ficha aposenta 1 Espaço de ocupação ao vestir e acrescenta 2 de capacidade. A diferença entre carregar e vestir é de 3 Espaços, conforme decisão testada do projeto.

**Deixar manual.** Confirmar com o proprietário se o +3 impresso representa bônus direto à capacidade base ou a diferença entre os dois estados. Preservar a variante vigente até a decisão. A interpretação ou o perfil deve ser confirmado pelo proprietário ou pela mesa. Impacto, intrusão e esforço — Depende da decisão · intrusão zero até aprovação. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-pottery-tools"></a>

## Ferramentas de cerâmica · Pottery Tools

**Fonte.** Alpha 5, p. 79 · 50 p · 2 espaço(s) · Recipientes. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Na tabela, preço por unidade e ocupação acima. A aplicação não publica um modificador próprio adicional para a entrada.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** Os recipientes de barro e as ferramentas têm entradas próprias.

**Deixar manual.** Manter teste e materiais com o jogador. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-basket"></a>

## Cesto · Basket

**Fonte.** Alpha 5, p. 80 · 4 p · 1 espaço(s) · Culinária e comida. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Na tabela, preço por unidade e ocupação acima. A aplicação não publica um modificador próprio adicional para a entrada.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** Alimento, insumo ou utensílio. A carga e o gasto unitário são representáveis. Condições de preparo, a refeição disponível e seus efeitos na cena são declarados.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-brazier"></a>

## Braseiro · Brazier

**Fonte.** Alpha 5, p. 80 · 1 o · 2 espaço(s) · Culinária e comida. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Na tabela, preço por unidade e ocupação acima. A aplicação não publica um modificador próprio adicional para a entrada.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** Alimento, insumo ou utensílio. A carga e o gasto unitário são representáveis. Condições de preparo, a refeição disponível e seus efeitos na cena são declarados.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-bread"></a>

## Pão · Bread, loaf of

**Fonte.** Alpha 5, p. 80 · 1 p · 1 espaço(s) · Culinária e comida. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Unidade · pão inteiro.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** Alimento, insumo ou utensílio. A carga e o gasto unitário são representáveis. Condições de preparo, a refeição disponível e seus efeitos na cena são declarados.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-can-opener"></a>

## Abridor de latas · Can opener

**Fonte.** Alpha 5, p. 80 · 5 p · 0 espaço(s) · Culinária e comida. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Na tabela, preço por unidade e ocupação acima. A aplicação não publica um modificador próprio adicional para a entrada.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** Alimento, insumo ou utensílio. A carga e o gasto unitário são representáveis. Condições de preparo, a refeição disponível e seus efeitos na cena são declarados.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-cooking-tools"></a>

## Utensílios de cozinha · Cooking Tools

**Fonte.** Alpha 5, p. 80 · 50 p · 2 espaço(s) · Culinária e comida. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Na tabela, preço por unidade e ocupação acima. A aplicação não publica um modificador próprio adicional para a entrada.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** Ferramentas e ingredientes são itens distintos. A posse não conclui o preparo da refeição.

**Deixar manual.** Manter escolha da preparação na mesa; usar ajuste de quantidade dos ingredientes. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-coffee"></a>

## Café moído · Coffee grounds

**Fonte.** Alpha 5, p. 80 · 1 p · 1 espaço(s) · Culinária e comida. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Unidade · saco de 1 libra.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** Alimento, insumo ou utensílio. A carga e o gasto unitário são representáveis. Condições de preparo, a refeição disponível e seus efeitos na cena são declarados.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-eggs"></a>

## Ovos · Egg, dozen

**Fonte.** Alpha 5, p. 80 · 2 p · 1 espaço(s) · Culinária e comida. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Unidade · dúzia.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** Alimento, insumo ou utensílio. A carga e o gasto unitário são representáveis. Condições de preparo, a refeição disponível e seus efeitos na cena são declarados.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-flour"></a>

## Farinha · Flour

**Fonte.** Alpha 5, p. 80 · 1 p · 1 espaço(s) · Culinária e comida. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Unidade · saco de 1 libra.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** Alimento, insumo ou utensílio. A carga e o gasto unitário são representáveis. Condições de preparo, a refeição disponível e seus efeitos na cena são declarados.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-heat-mat"></a>

## Tapete térmico · Heat mat

**Fonte.** Alpha 5, p. 80 · 2 o 50 p · 1 espaço(s) · Culinária e comida. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Na tabela, preço por unidade e ocupação acima. A aplicação não publica um modificador próprio adicional para a entrada.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** Alimento, insumo ou utensílio. A carga e o gasto unitário são representáveis. Condições de preparo, a refeição disponível e seus efeitos na cena são declarados.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-iron-pan"></a>

## Frigideira de ferro · Iron pan

**Fonte.** Alpha 5, p. 80 · 8 p · 1 espaço(s) · Culinária e comida. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Na tabela, preço por unidade e ocupação acima. A aplicação não publica um modificador próprio adicional para a entrada.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** Alimento, insumo ou utensílio. A carga e o gasto unitário são representáveis. Condições de preparo, a refeição disponível e seus efeitos na cena são declarados.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-kettle"></a>

## Chaleira · Kettle

**Fonte.** Alpha 5, p. 80 · 8 p · 1 espaço(s) · Culinária e comida. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Na tabela, preço por unidade e ocupação acima. A aplicação não publica um modificador próprio adicional para a entrada.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** Alimento, insumo ou utensílio. A carga e o gasto unitário são representáveis. Condições de preparo, a refeição disponível e seus efeitos na cena são declarados.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-horrible-meal"></a>

## Refeição horrível · Meal, horrible

**Fonte.** Alpha 5, p. 80 · 1 p · 1 espaço(s) · Culinária e comida. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Unidade · pessoa.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** Alimento, insumo ou utensílio. A carga e o gasto unitário são representáveis. Condições de preparo, a refeição disponível e seus efeitos na cena são declarados.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-poor-meal"></a>

## Refeição ruim · Meal, poor

**Fonte.** Alpha 5, p. 80 · 5 p · 1 espaço(s) · Culinária e comida. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Unidade · pessoa.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** Alimento, insumo ou utensílio. A carga e o gasto unitário são representáveis. Condições de preparo, a refeição disponível e seus efeitos na cena são declarados.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-good-meal"></a>

## Refeição boa · Meal, good

**Fonte.** Alpha 5, p. 80 · 10 p · 1 espaço(s) · Culinária e comida. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Unidade · pessoa.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** Alimento, insumo ou utensílio. A carga e o gasto unitário são representáveis. Condições de preparo, a refeição disponível e seus efeitos na cena são declarados.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-delicious-meal"></a>

## Refeição deliciosa · Meal, delicious

**Fonte.** Alpha 5, p. 80 · 20 p · 1 espaço(s) · Culinária e comida. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Unidade · pessoa.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** Alimento, insumo ou utensílio. A carga e o gasto unitário são representáveis. Condições de preparo, a refeição disponível e seus efeitos na cena são declarados.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-excellent-meal"></a>

## Refeição excelente · Meal, excellent

**Fonte.** Alpha 5, p. 80 · 50 p · 1 espaço(s) · Culinária e comida. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Unidade · pessoa.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** Alimento, insumo ou utensílio. A carga e o gasto unitário são representáveis. Condições de preparo, a refeição disponível e seus efeitos na cena são declarados.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-opulent-meal"></a>

## Refeição opulenta · Meal, opulent

**Fonte.** Alpha 5, p. 80 · 1 o · 1 espaço(s) · Culinária e comida. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Unidade · pessoa.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** Alimento, insumo ou utensílio. A carga e o gasto unitário são representáveis. Condições de preparo, a refeição disponível e seus efeitos na cena são declarados.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-mess-kit"></a>

## Kit para refeições · Mess kit

**Fonte.** Alpha 5, p. 80 · 50 p · 1 espaço(s) · Culinária e comida. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Na tabela, preço por unidade e ocupação acima. A aplicação não publica um modificador próprio adicional para a entrada.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** Alimento, insumo ou utensílio. A carga e o gasto unitário são representáveis. Condições de preparo, a refeição disponível e seus efeitos na cena são declarados.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-cooking-oil"></a>

## Óleo de cozinha · Oil, cooking (flask)

**Fonte.** Alpha 5, p. 80 · 10 p · 1 espaço(s) · Culinária e comida. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Unidade · frasco.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** Alimento, insumo ou utensílio. A carga e o gasto unitário são representáveis. Condições de preparo, a refeição disponível e seus efeitos na cena são declarados.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-produce-single"></a>

## Fruta ou legume · Produce, single

**Fonte.** Alpha 5, p. 80 · 10 c · 0 espaço(s) · Culinária e comida. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Unidade · unidade.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** Alimento, insumo ou utensílio. A carga e o gasto unitário são representáveis. Condições de preparo, a refeição disponível e seus efeitos na cena são declarados.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-produce-bag"></a>

## Frutas ou legumes em saco · Produce, 1 lb. bag

**Fonte.** Alpha 5, p. 80 · 1 p · 1 espaço(s) · Culinária e comida. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Unidade · saco de 1 libra.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** Alimento, insumo ou utensílio. A carga e o gasto unitário são representáveis. Condições de preparo, a refeição disponível e seus efeitos na cena são declarados.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-rations"></a>

## Rações de viagem · Rations

**Fonte.** Alpha 5, p. 80 · 1 p · 0 espaço(s) · Culinária e comida. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Uma ração equivale à comida de um dia. Uma vez por Jornada, você pode fazer uma Pausa, consumir uma ração e beber água para recuperar PV iguais à sua Força. Unidade · dia.

**Texto EN.** One ration is a day of food. Once per Shift, you can take a Breather, eat a ration and drink water to regain HP equal to your Might.

**Hoje · Parcial.** A Pausa concede PV iguais à Força quando permitida; confirmação e retirada de ração ficam separadas. A descrição vincula Pausa, ração e água à janela por Jornada.

**Deixar manual.** A confirmação de Pausa já recebe a declaração de comida e bebida. Baixar uma ração própria pelo controle de consumíveis quando ela for usada. Alimento fornecido pela mesa segue o mesmo fluxo de Pausa. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Pausa](../../../apps/web/src/sheet/PlayResources.tsx) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx)

<a id="equipamento-sack"></a>

## Saco · Sack

**Fonte.** Alpha 5, p. 80 · 1 c · 0 espaço(s) · Culinária e comida. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Na tabela, preço por unidade e ocupação acima. A aplicação não publica um modificador próprio adicional para a entrada.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** Alimento, insumo ou utensílio. A carga e o gasto unitário são representáveis. Condições de preparo, a refeição disponível e seus efeitos na cena são declarados.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-common-spices"></a>

## Tempero comum · Spices, common

**Fonte.** Alpha 5, p. 80 · 5 c · 1 espaço(s) · Culinária e comida. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Unidade · libra.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** Alimento, insumo ou utensílio. A carga e o gasto unitário são representáveis. Condições de preparo, a refeição disponível e seus efeitos na cena são declarados.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-exotic-spices"></a>

## Tempero exótico · Spices, exotic

**Fonte.** Alpha 5, p. 80 · 5 p · 1 espaço(s) · Culinária e comida. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Unidade · libra.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** Alimento, insumo ou utensílio. A carga e o gasto unitário são representáveis. Condições de preparo, a refeição disponível e seus efeitos na cena são declarados.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-rare-spices"></a>

## Tempero raro · Spices, rare

**Fonte.** Alpha 5, p. 80 · 1 o · 1 espaço(s) · Culinária e comida. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Unidade · libra.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** Alimento, insumo ou utensílio. A carga e o gasto unitário são representáveis. Condições de preparo, a refeição disponível e seus efeitos na cena são declarados.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-salt"></a>

## Sal · Salt

**Fonte.** Alpha 5, p. 80 · 1 p · 1 espaço(s) · Culinária e comida. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Unidade · saco de 1 libra.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** Alimento, insumo ou utensílio. A carga e o gasto unitário são representáveis. Condições de preparo, a refeição disponível e seus efeitos na cena são declarados.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-tankard"></a>

## Caneca de bebida · Tankard

**Fonte.** Alpha 5, p. 80 · 1 p · 1 espaço(s) · Culinária e comida. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Na tabela, preço por unidade e ocupação acima. A aplicação não publica um modificador próprio adicional para a entrada.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** Alimento, insumo ou utensílio. A carga e o gasto unitário são representáveis. Condições de preparo, a refeição disponível e seus efeitos na cena são declarados.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-cooking-tripod"></a>

## Tripé de cozinha · Tripod, cooking

**Fonte.** Alpha 5, p. 80 · 20 p · 1 espaço(s) · Culinária e comida. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Na tabela, preço por unidade e ocupação acima. A aplicação não publica um modificador próprio adicional para a entrada.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** Alimento, insumo ou utensílio. A carga e o gasto unitário são representáveis. Condições de preparo, a refeição disponível e seus efeitos na cena são declarados.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-waterskin"></a>

## Cantil · Waterskin

**Fonte.** Alpha 5, p. 80 · 2 p · 1 espaço(s) · Culinária e comida. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Na tabela, preço por unidade e ocupação acima. A aplicação não publica um modificador próprio adicional para a entrada.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** A água pode acompanhar a Pausa. O estoque de água ou fonte alternativa depende da mesa.

**Deixar manual.** Preservar a regra de ração sem presumir que o cantil está cheio. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-beeswax"></a>

## Cera de abelha · Wax, beeswax

**Fonte.** Alpha 5, p. 80 · 3 p · 1 espaço(s) · Culinária e comida. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Unidade · libra.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** Alimento, insumo ou utensílio. A carga e o gasto unitário são representáveis. Condições de preparo, a refeição disponível e seus efeitos na cena são declarados.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-sealing-wax-pound"></a>

## Cera de lacre · Wax, sealing

**Fonte.** Alpha 5, p. 80 · 10 p · 1 espaço(s) · Culinária e comida. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Unidade · libra.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** Alimento, insumo ou utensílio. A carga e o gasto unitário são representáveis. Condições de preparo, a refeição disponível e seus efeitos na cena são declarados.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-playing-cards"></a>

## Baralho comum · Cards, deck, playing

**Fonte.** Alpha 5, p. 80 · 5 p · 1 espaço(s) · Jogos e brinquedos. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Na tabela, preço por unidade e ocupação acima. A aplicação não publica um modificador próprio adicional para a entrada.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Implementado.** Baralho comum carregado abre sorteio e conserva a pilha por identidade. Cartomancia pode fornecer perfil de arma e Foco.

**Manter.** Preservar sorteio independente de efeitos de Relíquia. Os sistemas atuais já representam a parte determinística. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-marked-cards"></a>

## Baralho marcado · Cards, deck, marked

**Fonte.** Alpha 5, p. 80 · 20 p · 1 espaço(s) · Jogos e brinquedos. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Na tabela, preço por unidade e ocupação acima. A aplicação não publica um modificador próprio adicional para a entrada.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Implementado.** Baralho marcado usa o mesmo fluxo da pilha e Cartomancia. Enganar outro Ser depende do contexto.

**Manter.** Evitar automatizar fraude ou Vantagem de interação. Os sistemas atuais já representam a parte determinística. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-tarot-cards"></a>

## Baralho de tarô · Cards, deck, tarot

**Fonte.** Alpha 5, p. 80 · 20 p · 1 espaço(s) · Jogos e brinquedos. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Na tabela, preço por unidade e ocupação acima. A aplicação não publica um modificador próprio adicional para a entrada.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Implementado.** Baralho de Tarô oferece Arcanos Maiores e baralho completo, com estado separado. Também pode servir à Cartomancia.

**Manter.** Conservar distinta a Relíquia Baralho das Muitas Coisas. Os sistemas atuais já representam a parte determinística. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-dice"></a>

## Conjunto de dados · Dice set

**Fonte.** Alpha 5, p. 80 · 5 p · 1 espaço(s) · Jogos e brinquedos. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Na tabela, preço por unidade e ocupação acima. A aplicação não publica um modificador próprio adicional para a entrada.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** Os dados do equipamento são um objeto físico. O rolador flutuante é uma ferramenta da interface.

**Deixar manual.** Conservar os dois conceitos independentes. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-loaded-dice"></a>

## Dados viciados · Dice set, loaded

**Fonte.** Alpha 5, p. 80 · 20 p · 1 espaço(s) · Jogos e brinquedos. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Na tabela, preço por unidade e ocupação acima. A aplicação não publica um modificador próprio adicional para a entrada.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** O dado viciado é objeto da ficção. Não deve viciar a matemática do rolador do jogador.

**Deixar manual.** Manter a aplicação situacional na mesa. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-doll"></a>

## Boneco · Doll

**Fonte.** Alpha 5, p. 80 · 2 p · 1 espaço(s) · Jogos e brinquedos. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Na tabela, preço por unidade e ocupação acima. A aplicação não publica um modificador próprio adicional para a entrada.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** Objeto usado na ficção. O catálogo representa a compra e a carga. A brincadeira e suas consequências são da mesa.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-firecracker"></a>

## Estalinho · Firecracker

**Fonte.** Alpha 5, p. 80 · 1 p · 1 espaço(s) · Jogos e brinquedos. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Na tabela, preço por unidade e ocupação acima. A aplicação não publica um modificador próprio adicional para a entrada.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** Objeto usado na ficção. O catálogo representa a compra e a carga. A brincadeira e suas consequências são da mesa.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-game-set"></a>

## Jogo de mesa · Game set

**Fonte.** Alpha 5, p. 80 · 50 p · 1 espaço(s) · Jogos e brinquedos. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Na tabela, preço por unidade e ocupação acima. A aplicação não publica um modificador próprio adicional para a entrada.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** Objeto usado na ficção. O catálogo representa a compra e a carga. A brincadeira e suas consequências são da mesa.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-juggling-balls"></a>

## Bolas de malabarismo · Juggling balls, set of 3

**Fonte.** Alpha 5, p. 80 · 2 p · 1 espaço(s) · Jogos e brinquedos. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Unidade · conjunto de 3.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** Objeto usado na ficção. O catálogo representa a compra e a carga. A brincadeira e suas consequências são da mesa.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-kicksack"></a>

## Saquinho de embaixadinha · Kicksack

**Fonte.** Alpha 5, p. 80 · 2 p · 1 espaço(s) · Jogos e brinquedos. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Na tabela, preço por unidade e ocupação acima. A aplicação não publica um modificador próprio adicional para a entrada.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** Objeto usado na ficção. O catálogo representa a compra e a carga. A brincadeira e suas consequências são da mesa.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-marbles"></a>

## Saco de bolinhas de gude · Marbles, bag of

**Fonte.** Alpha 5, p. 80 · 8 p · 1 espaço(s) · Jogos e brinquedos. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Na tabela, preço por unidade e ocupação acima. A aplicação não publica um modificador próprio adicional para a entrada.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** Objeto usado na ficção. O catálogo representa a compra e a carga. A brincadeira e suas consequências são da mesa.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-noisemaker"></a>

## Matraca · Noisemaker

**Fonte.** Alpha 5, p. 80 · 5 p · 1 espaço(s) · Jogos e brinquedos. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Na tabela, preço por unidade e ocupação acima. A aplicação não publica um modificador próprio adicional para a entrada.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** Objeto usado na ficção. O catálogo representa a compra e a carga. A brincadeira e suas consequências são da mesa.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-sportball"></a>

## Bola esportiva · Sportball

**Fonte.** Alpha 5, p. 80 · 10 p · 1 espaço(s) · Jogos e brinquedos. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Na tabela, preço por unidade e ocupação acima. A aplicação não publica um modificador próprio adicional para a entrada.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** Objeto usado na ficção. O catálogo representa a compra e a carga. A brincadeira e suas consequências são da mesa.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-basic-toy"></a>

## Brinquedo simples · Toy, basic

**Fonte.** Alpha 5, p. 80 · 2 p · 1 espaço(s) · Jogos e brinquedos. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Na tabela, preço por unidade e ocupação acima. A aplicação não publica um modificador próprio adicional para a entrada.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** Objeto usado na ficção. O catálogo representa a compra e a carga. A brincadeira e suas consequências são da mesa.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-complex-toy"></a>

## Brinquedo complexo · Toy, complex

**Fonte.** Alpha 5, p. 80 · 20 p · 1 espaço(s) · Jogos e brinquedos. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Na tabela, preço por unidade e ocupação acima. A aplicação não publica um modificador próprio adicional para a entrada.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** Objeto usado na ficção. O catálogo representa a compra e a carga. A brincadeira e suas consequências são da mesa.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-premium-toy"></a>

## Brinquedo luxuoso · Toy, premium

**Fonte.** Alpha 5, p. 80 · 1 o · 1 espaço(s) · Jogos e brinquedos. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Na tabela, preço por unidade e ocupação acima. A aplicação não publica um modificador próprio adicional para a entrada.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** Objeto usado na ficção. O catálogo representa a compra e a carga. A brincadeira e suas consequências são da mesa.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-common-gem"></a>

## Gema ou mineral comum · Gem, common

**Fonte.** Alpha 5, p. 80 · 1 o · 0 espaço(s) · Gemas, joias e metalurgia. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Na tabela, preço por unidade e ocupação acima. A aplicação não publica um modificador próprio adicional para a entrada.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** A compra e o valor da entrada são determinados. A peça pode ser descrita e vestida quando aplicável; uma joia comum não implica poder de Relíquia.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-uncommon-gem"></a>

## Gema ou mineral incomum · Gem, uncommon

**Fonte.** Alpha 5, p. 80 · 5 o · 0 espaço(s) · Gemas, joias e metalurgia. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Na tabela, preço por unidade e ocupação acima. A aplicação não publica um modificador próprio adicional para a entrada.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** A compra e o valor da entrada são determinados. A peça pode ser descrita e vestida quando aplicável; uma joia comum não implica poder de Relíquia.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-rare-gem"></a>

## Gema ou mineral raro · Gem, rare

**Fonte.** Alpha 5, p. 80 · 50 o · 0 espaço(s) · Gemas, joias e metalurgia. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Na tabela, preço por unidade e ocupação acima. A aplicação não publica um modificador próprio adicional para a entrada.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** A compra e o valor da entrada são determinados. A peça pode ser descrita e vestida quando aplicável; uma joia comum não implica poder de Relíquia.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-very-rare-gem"></a>

## Gema ou mineral muito raro · Gem, very rare

**Fonte.** Alpha 5, p. 80 · 100 o · 0 espaço(s) · Gemas, joias e metalurgia. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Na tabela, preço por unidade e ocupação acima. A aplicação não publica um modificador próprio adicional para a entrada.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** A compra e o valor da entrada são determinados. A peça pode ser descrita e vestida quando aplicável; uma joia comum não implica poder de Relíquia.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-jeweler-tools"></a>

## Ferramentas de joalheria · Jeweler Tools

**Fonte.** Alpha 5, p. 80 · 50 p · 2 espaço(s) · Gemas, joias e metalurgia. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Na tabela, preço por unidade e ocupação acima. A aplicação não publica um modificador próprio adicional para a entrada.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** O item não transforma a posse de gemas em dinheiro nem avalia sua qualidade automaticamente.

**Deixar manual.** A compra, carga e anotação bastam. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-necklace"></a>

## Amuleto ou colar · Amulet/necklace

**Fonte.** Alpha 5, p. 80 · 50 p · 0 espaço(s) · Gemas, joias e metalurgia. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Na tabela, preço por unidade e ocupação acima. A aplicação não publica um modificador próprio adicional para a entrada.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** A compra e o valor da entrada são determinados. A peça pode ser descrita e vestida quando aplicável; uma joia comum não implica poder de Relíquia.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-decorative-buckle"></a>

## Fivela decorativa · Belt buckle, decorative

**Fonte.** Alpha 5, p. 80 · 1 o · 0 espaço(s) · Gemas, joias e metalurgia. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Na tabela, preço por unidade e ocupação acima. A aplicação não publica um modificador próprio adicional para a entrada.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** A compra e o valor da entrada são determinados. A peça pode ser descrita e vestida quando aplicável; uma joia comum não implica poder de Relíquia.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-barrette"></a>

## Presilha de cabelo · Barrette

**Fonte.** Alpha 5, p. 80 · 50 p · 0 espaço(s) · Gemas, joias e metalurgia. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Na tabela, preço por unidade e ocupação acima. A aplicação não publica um modificador próprio adicional para a entrada.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** A compra e o valor da entrada são determinados. A peça pode ser descrita e vestida quando aplicável; uma joia comum não implica poder de Relíquia.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-gold-bracelet"></a>

## Bracelete de ouro · Bracelet, gold

**Fonte.** Alpha 5, p. 80 · 2 o 50 p · 0 espaço(s) · Gemas, joias e metalurgia. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Na tabela, preço por unidade e ocupação acima. A aplicação não publica um modificador próprio adicional para a entrada.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** A compra e o valor da entrada são determinados. A peça pode ser descrita e vestida quando aplicável; uma joia comum não implica poder de Relíquia.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-silver-bracelet"></a>

## Bracelete de prata · Bracelet, silver

**Fonte.** Alpha 5, p. 80 · 1 o · 0 espaço(s) · Gemas, joias e metalurgia. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Na tabela, preço por unidade e ocupação acima. A aplicação não publica um modificador próprio adicional para a entrada.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** A compra e o valor da entrada são determinados. A peça pode ser descrita e vestida quando aplicável; uma joia comum não implica poder de Relíquia.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-brass-circlet"></a>

## Diadema de latão · Circlet, brass

**Fonte.** Alpha 5, p. 80 · 20 p · 0 espaço(s) · Gemas, joias e metalurgia. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Na tabela, preço por unidade e ocupação acima. A aplicação não publica um modificador próprio adicional para a entrada.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** A compra e o valor da entrada são determinados. A peça pode ser descrita e vestida quando aplicável; uma joia comum não implica poder de Relíquia.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-gold-circlet"></a>

## Diadema de ouro · Circlet, gold

**Fonte.** Alpha 5, p. 80 · 1 o 50 p · 0 espaço(s) · Gemas, joias e metalurgia. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Na tabela, preço por unidade e ocupação acima. A aplicação não publica um modificador próprio adicional para a entrada.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** A compra e o valor da entrada são determinados. A peça pode ser descrita e vestida quando aplicável; uma joia comum não implica poder de Relíquia.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-silver-circlet"></a>

## Diadema de prata · Circlet, silver

**Fonte.** Alpha 5, p. 80 · 50 p · 0 espaço(s) · Gemas, joias e metalurgia. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Na tabela, preço por unidade e ocupação acima. A aplicação não publica um modificador próprio adicional para a entrada.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** A compra e o valor da entrada são determinados. A peça pode ser descrita e vestida quando aplicável; uma joia comum não implica poder de Relíquia.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-earring"></a>

## Brinco · Earring

**Fonte.** Alpha 5, p. 80 · 20 p · 0 espaço(s) · Gemas, joias e metalurgia. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Na tabela, preço por unidade e ocupação acima. A aplicação não publica um modificador próprio adicional para a entrada.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** A compra e o valor da entrada são determinados. A peça pode ser descrita e vestida quando aplicável; uma joia comum não implica poder de Relíquia.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-locket"></a>

## Medalhão de abrir · Locket

**Fonte.** Alpha 5, p. 80 · 2 o 50 p · 0 espaço(s) · Gemas, joias e metalurgia. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Na tabela, preço por unidade e ocupação acima. A aplicação não publica um modificador próprio adicional para a entrada.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** A compra e o valor da entrada são determinados. A peça pode ser descrita e vestida quando aplicável; uma joia comum não implica poder de Relíquia.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-monocle"></a>

## Monóculo · Monocle

**Fonte.** Alpha 5, p. 80 · 40 p · 0 espaço(s) · Gemas, joias e metalurgia. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Na tabela, preço por unidade e ocupação acima. A aplicação não publica um modificador próprio adicional para a entrada.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** A compra e o valor da entrada são determinados. A peça pode ser descrita e vestida quando aplicável; uma joia comum não implica poder de Relíquia.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-pendant"></a>

## Pingente · Pendant

**Fonte.** Alpha 5, p. 80 · 4 o 50 p · 0 espaço(s) · Gemas, joias e metalurgia. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Na tabela, preço por unidade e ocupação acima. A aplicação não publica um modificador próprio adicional para a entrada.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** A compra e o valor da entrada são determinados. A peça pode ser descrita e vestida quando aplicável; uma joia comum não implica poder de Relíquia.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-basic-ring"></a>

## Anel simples · Ring, basic

**Fonte.** Alpha 5, p. 80 · 10 p · 0 espaço(s) · Gemas, joias e metalurgia. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Na tabela, preço por unidade e ocupação acima. A aplicação não publica um modificador próprio adicional para a entrada.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** A compra e o valor da entrada são determinados. A peça pode ser descrita e vestida quando aplicável; uma joia comum não implica poder de Relíquia.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-signet-ring"></a>

## Anel de sinete · Ring, crest/signet

**Fonte.** Alpha 5, p. 80 · 50 p · 0 espaço(s) · Gemas, joias e metalurgia. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Na tabela, preço por unidade e ocupação acima. A aplicação não publica um modificador próprio adicional para a entrada.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** A compra e o valor da entrada são determinados. A peça pode ser descrita e vestida quando aplicável; uma joia comum não implica poder de Relíquia.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-spectacles"></a>

## Óculos · Spectacles

**Fonte.** Alpha 5, p. 80 · 80 p · 0 espaço(s) · Gemas, joias e metalurgia. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Na tabela, preço por unidade e ocupação acima. A aplicação não publica um modificador próprio adicional para a entrada.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** A compra e o valor da entrada são determinados. A peça pode ser descrita e vestida quando aplicável; uma joia comum não implica poder de Relíquia.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-ball-bearings"></a>

## Saco de esferas de metal · Ball bearings, bag

**Fonte.** Alpha 5, p. 81 · 10 p · 1 espaço(s) · Ferragens. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Na tabela, preço por unidade e ocupação acima. A aplicação não publica um modificador próprio adicional para a entrada.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** Ferragem ou ferramenta que viabiliza uma ação decidida na mesa. Nenhum bônus numérico de perícia decorre automaticamente da posse.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-handbell"></a>

## Sino de mão · Bell, handheld

**Fonte.** Alpha 5, p. 81 · 10 p · 1 espaço(s) · Ferragens. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Na tabela, preço por unidade e ocupação acima. A aplicação não publica um modificador próprio adicional para a entrada.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** Ferragem ou ferramenta que viabiliza uma ação decidida na mesa. Nenhum bônus numérico de perícia decorre automaticamente da posse.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-bellows"></a>

## Fole · Bellows

**Fonte.** Alpha 5, p. 81 · 10 p · 1 espaço(s) · Ferragens. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Na tabela, preço por unidade e ocupação acima. A aplicação não publica um modificador próprio adicional para a entrada.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** Ferragem ou ferramenta que viabiliza uma ação decidida na mesa. Nenhum bônus numérico de perícia decorre automaticamente da posse.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-block-and-tackle"></a>

## Talha de roldanas · Block and tackle

**Fonte.** Alpha 5, p. 81 · 10 p · 1 espaço(s) · Ferragens. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Na tabela, preço por unidade e ocupação acima. A aplicação não publica um modificador próprio adicional para a entrada.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** Ferragem ou ferramenta que viabiliza uma ação decidida na mesa. Nenhum bônus numérico de perícia decorre automaticamente da posse.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-chain"></a>

## Corrente · Chain

**Fonte.** Alpha 5, p. 81 · 50 p · 2 espaço(s) · Ferragens. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Unidade · trecho de 10 pés.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** Ferragem ou ferramenta que viabiliza uma ação decidida na mesa. Nenhum bônus numérico de perícia decorre automaticamente da posse.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-chalk"></a>

## Pedaço de giz · Chalk, piece of

**Fonte.** Alpha 5, p. 81 · 1 p · 0 espaço(s) · Ferragens. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Na tabela, preço por unidade e ocupação acima. A aplicação não publica um modificador próprio adicional para a entrada.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** Ferragem ou ferramenta que viabiliza uma ação decidida na mesa. Nenhum bônus numérico de perícia decorre automaticamente da posse.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-chest"></a>

## Baú · Chest

**Fonte.** Alpha 5, p. 81 · 50 p · 2 espaço(s) · Ferragens. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Na tabela, preço por unidade e ocupação acima. A aplicação não publica um modificador próprio adicional para a entrada.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** Ferragem ou ferramenta que viabiliza uma ação decidida na mesa. Nenhum bônus numérico de perícia decorre automaticamente da posse.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-chisel"></a>

## Cinzel · Chisel

**Fonte.** Alpha 5, p. 81 · 20 p · 1 espaço(s) · Ferragens. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Na tabela, preço por unidade e ocupação acima. A aplicação não publica um modificador próprio adicional para a entrada.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** Ferragem ou ferramenta que viabiliza uma ação decidida na mesa. Nenhum bônus numérico de perícia decorre automaticamente da posse.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-crowbar"></a>

## Pé de cabra · Crowbar

**Fonte.** Alpha 5, p. 81 · 20 p · 1 espaço(s) · Ferragens. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Na tabela, preço por unidade e ocupação acima. A aplicação não publica um modificador próprio adicional para a entrada.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** Ferragem ou ferramenta que viabiliza uma ação decidida na mesa. Nenhum bônus numérico de perícia decorre automaticamente da posse.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-hand-drill"></a>

## Furadeira manual · Drill, hand

**Fonte.** Alpha 5, p. 81 · 5 p · 1 espaço(s) · Ferragens. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Na tabela, preço por unidade e ocupação acima. A aplicação não publica um modificador próprio adicional para a entrada.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** Ferragem ou ferramenta que viabiliza uma ação decidida na mesa. Nenhum bônus numérico de perícia decorre automaticamente da posse.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-earplugs"></a>

## Tampões de ouvido · Earplugs

**Fonte.** Alpha 5, p. 81 · 3 p · 0 espaço(s) · Ferragens. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Na tabela, preço por unidade e ocupação acima. A aplicação não publica um modificador próprio adicional para a entrada.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** Ferragem ou ferramenta que viabiliza uma ação decidida na mesa. Nenhum bônus numérico de perícia decorre automaticamente da posse.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-glass-tubing"></a>

## Tubo de vidro · Glass, tubing

**Fonte.** Alpha 5, p. 81 · 1 p · 1 espaço(s) · Ferragens. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Unidade · pé.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** Ferragem ou ferramenta que viabiliza uma ação decidida na mesa. Nenhum bônus numérico de perícia decorre automaticamente da posse.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-glass-cutter"></a>

## Cortador de vidro · Glass cutter

**Fonte.** Alpha 5, p. 81 · 2 o · 1 espaço(s) · Ferragens. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Na tabela, preço por unidade e ocupação acima. A aplicação não publica um modificador próprio adicional para a entrada.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** Ferragem ou ferramenta que viabiliza uma ação decidida na mesa. Nenhum bônus numérico de perícia decorre automaticamente da posse.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-hammer"></a>

## Martelo · Hammer

**Fonte.** Alpha 5, p. 81 · 5 p · 1 espaço(s) · Ferragens. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Na tabela, preço por unidade e ocupação acima. A aplicação não publica um modificador próprio adicional para a entrada.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** Ferragem ou ferramenta que viabiliza uma ação decidida na mesa. Nenhum bônus numérico de perícia decorre automaticamente da posse.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-sledgehammer"></a>

## Marreta · Hammer, sledge

**Fonte.** Alpha 5, p. 81 · 20 p · 2 espaço(s) · Ferragens. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Na tabela, preço por unidade e ocupação acima. A aplicação não publica um modificador próprio adicional para a entrada.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** Ferragem ou ferramenta que viabiliza uma ação decidida na mesa. Nenhum bônus numérico de perícia decorre automaticamente da posse.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-ladder"></a>

## Escada · Ladder

**Fonte.** Alpha 5, p. 81 · 50 p · 2 espaço(s) · Ferragens. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Unidade · 10 pés.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** Ferragem ou ferramenta que viabiliza uma ação decidida na mesa. Nenhum bônus numérico de perícia decorre automaticamente da posse.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-lockpick"></a>

## Gazua · Lockpick

**Fonte.** Alpha 5, p. 81 · 5 p · 0 espaço(s) · Ferragens. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Tenha uma gazua ou ferramenta semelhante em mãos para abrir uma fechadura com um teste de Acuidade. Se falhar, a gazua quebra e você faz barulho.

**Texto EN.** Hold a lockpick or similar tool to pick a lock with a Finesse Check. On a failure, the lockpick breaks and you make noise.

**Hoje · Texto e controles genéricos.** A quebra de gazua depende de falha de Acuidade ao abrir uma fechadura, conforme descrição. O jogador pode retirar a unidade no Inventário.

**Deixar manual.** Usar seleção de Acuidade e quantidade genérica. Não deduzir gazua por uma rolagem sem contexto. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-small-magnet"></a>

## Ímã pequeno · Magnet, small

**Fonte.** Alpha 5, p. 81 · 10 p · 0 espaço(s) · Ferragens. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Na tabela, preço por unidade e ocupação acima. A aplicação não publica um modificador próprio adicional para a entrada.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** Ferragem ou ferramenta que viabiliza uma ação decidida na mesa. Nenhum bônus numérico de perícia decorre automaticamente da posse.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-manacles"></a>

## Algemas · Manacles

**Fonte.** Alpha 5, p. 81 · 20 p · 1 espaço(s) · Ferragens. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Na tabela, preço por unidade e ocupação acima. A aplicação não publica um modificador próprio adicional para a entrada.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** Ferragem ou ferramenta que viabiliza uma ação decidida na mesa. Nenhum bônus numérico de perícia decorre automaticamente da posse.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-iron-nails"></a>

## Pregos de ferro · Nails, iron

**Fonte.** Alpha 5, p. 81 · 5 p · 1 espaço(s) · Ferragens. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Unidade · conjunto de 50.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** Ferragem ou ferramenta que viabiliza uma ação decidida na mesa. Nenhum bônus numérico de perícia decorre automaticamente da posse.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-gallon-of-paint"></a>

## Galão de tinta · Paint, gallon

**Fonte.** Alpha 5, p. 81 · 20 p · 1 espaço(s) · Ferragens. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Na tabela, preço por unidade e ocupação acima. A aplicação não publica um modificador próprio adicional para a entrada.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** Ferragem ou ferramenta que viabiliza uma ação decidida na mesa. Nenhum bônus numérico de perícia decorre automaticamente da posse.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-pot-of-paint"></a>

## Pote de tinta · Paint, pot

**Fonte.** Alpha 5, p. 81 · 2 p · 1 espaço(s) · Ferragens. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Na tabela, preço por unidade e ocupação acima. A aplicação não publica um modificador próprio adicional para a entrada.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** Ferragem ou ferramenta que viabiliza uma ação decidida na mesa. Nenhum bônus numérico de perícia decorre automaticamente da posse.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-pickaxe"></a>

## Picareta · Pickaxe

**Fonte.** Alpha 5, p. 81 · 20 p · 1 espaço(s) · Ferragens. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Na tabela, preço por unidade e ocupação acima. A aplicação não publica um modificador próprio adicional para a entrada.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** Ferragem ou ferramenta que viabiliza uma ação decidida na mesa. Nenhum bônus numérico de perícia decorre automaticamente da posse.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-piton"></a>

## Píton de escalada · Piton

**Fonte.** Alpha 5, p. 81 · 5 c · 1 espaço(s) · Ferragens. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Na tabela, preço por unidade e ocupação acima. A aplicação não publica um modificador próprio adicional para a entrada.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** Ferragem ou ferramenta que viabiliza uma ação decidida na mesa. Nenhum bônus numérico de perícia decorre automaticamente da posse.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-pole"></a>

## Vara · Pole

**Fonte.** Alpha 5, p. 81 · 5 p · 1 espaço(s) · Ferragens. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Unidade · 10 pés.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** Ferragem ou ferramenta que viabiliza uma ação decidida na mesa. Nenhum bônus numérico de perícia decorre automaticamente da posse.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-collapsing-pole"></a>

## Vara retrátil · Pole, collapsing

**Fonte.** Alpha 5, p. 81 · 1 o · 1 espaço(s) · Ferragens. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Unidade · 10 pés.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** Ferragem ou ferramenta que viabiliza uma ação decidida na mesa. Nenhum bônus numérico de perícia decorre automaticamente da posse.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-pouch"></a>

## Bolsa · Pouch

**Fonte.** Alpha 5, p. 81 · 1 p · 0 espaço(s) · Ferragens. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Na tabela, preço por unidade e ocupação acima. A aplicação não publica um modificador próprio adicional para a entrada.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** Ferragem ou ferramenta que viabiliza uma ação decidida na mesa. Nenhum bônus numérico de perícia decorre automaticamente da posse.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-rope"></a>

## Corda · Rope

**Fonte.** Alpha 5, p. 81 · 10 p · 1 espaço(s) · Ferragens. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Unidade · trecho de 50 pés.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** Ferragem ou ferramenta que viabiliza uma ação decidida na mesa. Nenhum bônus numérico de perícia decorre automaticamente da posse.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-merchant-scale"></a>

## Balança de mercador · Scale, merchant's

**Fonte.** Alpha 5, p. 81 · 2 o · 1 espaço(s) · Ferragens. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Na tabela, preço por unidade e ocupação acima. A aplicação não publica um modificador próprio adicional para a entrada.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** Ferragem ou ferramenta que viabiliza uma ação decidida na mesa. Nenhum bônus numérico de perícia decorre automaticamente da posse.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-scissors"></a>

## Tesoura · Scissors

**Fonte.** Alpha 5, p. 81 · 5 p · 1 espaço(s) · Ferragens. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Na tabela, preço por unidade e ocupação acima. A aplicação não publica um modificador próprio adicional para a entrada.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** Ferragem ou ferramenta que viabiliza uma ação decidida na mesa. Nenhum bônus numérico de perícia decorre automaticamente da posse.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-shovel"></a>

## Pá · Shovel

**Fonte.** Alpha 5, p. 81 · 20 p · 1 espaço(s) · Ferragens. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Na tabela, preço por unidade e ocupação acima. A aplicação não publica um modificador próprio adicional para a entrada.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** Ferragem ou ferramenta que viabiliza uma ação decidida na mesa. Nenhum bônus numérico de perícia decorre automaticamente da posse.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-iron-spikes"></a>

## Espigões de ferro · Spikes, iron

**Fonte.** Alpha 5, p. 81 · 10 p · 1 espaço(s) · Ferragens. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Unidade · conjunto de 10.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** Ferragem ou ferramenta que viabiliza uma ação decidida na mesa. Nenhum bônus numérico de perícia decorre automaticamente da posse.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-tinker-tools"></a>

## Ferramentas de engenhoqueiro · Tinker Tools

**Fonte.** Alpha 5, p. 81 · 50 p · 2 espaço(s) · Ferragens. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Na tabela, preço por unidade e ocupação acima. A aplicação não publica um modificador próprio adicional para a entrada.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** A presença da ferramenta não executa fabricação, manutenção ou transmutação.

**Deixar manual.** Preservar a transação de materiais e Ofício independente. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-tripwire"></a>

## Fio de disparo · Tripwire

**Fonte.** Alpha 5, p. 81 · 2 p · 1 espaço(s) · Ferragens. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Na tabela, preço por unidade e ocupação acima. A aplicação não publica um modificador próprio adicional para a entrada.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** Ferragem ou ferramenta que viabiliza uma ação decidida na mesa. Nenhum bônus numérico de perícia decorre automaticamente da posse.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-whetstone"></a>

## Pedra de amolar · Whetstone

**Fonte.** Alpha 5, p. 81 · 10 p · 1 espaço(s) · Ferragens. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Na tabela, preço por unidade e ocupação acima. A aplicação não publica um modificador próprio adicional para a entrada.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** Ferragem ou ferramenta que viabiliza uma ação decidida na mesa. Nenhum bônus numérico de perícia decorre automaticamente da posse.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-woodworking-tools"></a>

## Ferramentas de marcenaria · Woodworking Tools

**Fonte.** Alpha 5, p. 81 · 50 p · 2 espaço(s) · Ferragens. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Na tabela, preço por unidade e ocupação acima. A aplicação não publica um modificador próprio adicional para a entrada.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** A ferramenta de carpintaria e o objeto fabricado têm identidades separadas.

**Deixar manual.** Decisão sobre madeira, armadilhas e reparos permanece manual. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-ale-keg"></a>

## Barrilete de cerveja de alta fermentação ou sidra · Ale/Cider, keg

**Fonte.** Alpha 5, p. 81 · 1 o 50 p · 2 espaço(s) · Bebidas. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Na tabela, preço por unidade e ocupação acima. A aplicação não publica um modificador próprio adicional para a entrada.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** A linha distingue bebida, recipiente ou instrumento. Consumo e condições da cena ficam com o jogador; volume não é um pool de recursos obrigatoriamente rastreado.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-ale-gallon"></a>

## Galão de cerveja de alta fermentação ou sidra · Ale/Cider, gallon

**Fonte.** Alpha 5, p. 81 · 20 p · 1 espaço(s) · Bebidas. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Na tabela, preço por unidade e ocupação acima. A aplicação não publica um modificador próprio adicional para a entrada.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** A linha distingue bebida, recipiente ou instrumento. Consumo e condições da cena ficam com o jogador; volume não é um pool de recursos obrigatoriamente rastreado.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-ale-mug"></a>

## Caneca de cerveja de alta fermentação ou sidra · Ale/Cider, mug

**Fonte.** Alpha 5, p. 81 · 5 p · 1 espaço(s) · Bebidas. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Na tabela, preço por unidade e ocupação acima. A aplicação não publica um modificador próprio adicional para a entrada.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** A linha distingue bebida, recipiente ou instrumento. Consumo e condições da cena ficam com o jogador; volume não é um pool de recursos obrigatoriamente rastreado.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-large-barrel"></a>

## Barril grande · Barrel, large

**Fonte.** Alpha 5, p. 81 · 40 p · 2 espaço(s) · Bebidas. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Na tabela, preço por unidade e ocupação acima. A aplicação não publica um modificador próprio adicional para a entrada.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** A linha distingue bebida, recipiente ou instrumento. Consumo e condições da cena ficam com o jogador; volume não é um pool de recursos obrigatoriamente rastreado.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-small-barrel"></a>

## Barril pequeno · Barrel, small

**Fonte.** Alpha 5, p. 81 · 20 p · 1 espaço(s) · Bebidas. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Na tabela, preço por unidade e ocupação acima. A aplicação não publica um modificador próprio adicional para a entrada.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** A linha distingue bebida, recipiente ou instrumento. Consumo e condições da cena ficam com o jogador; volume não é um pool de recursos obrigatoriamente rastreado.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-beer-keg"></a>

## Barrilete de cerveja · Beer, keg

**Fonte.** Alpha 5, p. 81 · 1 o 50 p · 2 espaço(s) · Bebidas. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Na tabela, preço por unidade e ocupação acima. A aplicação não publica um modificador próprio adicional para a entrada.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** A linha distingue bebida, recipiente ou instrumento. Consumo e condições da cena ficam com o jogador; volume não é um pool de recursos obrigatoriamente rastreado.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-beer-gallon"></a>

## Galão de cerveja · Beer, gallon

**Fonte.** Alpha 5, p. 81 · 20 p · 1 espaço(s) · Bebidas. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Na tabela, preço por unidade e ocupação acima. A aplicação não publica um modificador próprio adicional para a entrada.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** A linha distingue bebida, recipiente ou instrumento. Consumo e condições da cena ficam com o jogador; volume não é um pool de recursos obrigatoriamente rastreado.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-beer-mug"></a>

## Caneca de cerveja · Beer, mug

**Fonte.** Alpha 5, p. 81 · 5 p · 1 espaço(s) · Bebidas. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Na tabela, preço por unidade e ocupação acima. A aplicação não publica um modificador próprio adicional para a entrada.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** A linha distingue bebida, recipiente ou instrumento. Consumo e condições da cena ficam com o jogador; volume não é um pool de recursos obrigatoriamente rastreado.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-brewing-tools"></a>

## Ferramentas de produção de bebidas · Brewing Tools

**Fonte.** Alpha 5, p. 81 · 50 p · 2 espaço(s) · Bebidas. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Na tabela, preço por unidade e ocupação acima. A aplicação não publica um modificador próprio adicional para a entrada.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** Receita, quantidade e tempo são da mesa. Os tipos de bebida são entradas separadas.

**Deixar manual.** Evitar derivar um lote de bebida só por possuir a ferramenta. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-liquor-barrel"></a>

## Barril de destilado · Liquor, barrel

**Fonte.** Alpha 5, p. 81 · 1 o 50 p · 2 espaço(s) · Bebidas. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Na tabela, preço por unidade e ocupação acima. A aplicação não publica um modificador próprio adicional para a entrada.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** A linha distingue bebida, recipiente ou instrumento. Consumo e condições da cena ficam com o jogador; volume não é um pool de recursos obrigatoriamente rastreado.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-liquor-bottle"></a>

## Garrafa de destilado · Liquor, bottle

**Fonte.** Alpha 5, p. 81 · 20 p · 1 espaço(s) · Bebidas. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Na tabela, preço por unidade e ocupação acima. A aplicação não publica um modificador próprio adicional para a entrada.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** A linha distingue bebida, recipiente ou instrumento. Consumo e condições da cena ficam com o jogador; volume não é um pool de recursos obrigatoriamente rastreado.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-liquor-shot"></a>

## Dose de destilado · Liquor, shot of

**Fonte.** Alpha 5, p. 81 · 2 p · 0 espaço(s) · Bebidas. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Na tabela, preço por unidade e ocupação acima. A aplicação não publica um modificador próprio adicional para a entrada.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** A linha distingue bebida, recipiente ou instrumento. Consumo e condições da cena ficam com o jogador; volume não é um pool de recursos obrigatoriamente rastreado.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-common-wine-bottle"></a>

## Garrafa de vinho comum · Wine, common, bottle

**Fonte.** Alpha 5, p. 81 · 2 p · 1 espaço(s) · Bebidas. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Na tabela, preço por unidade e ocupação acima. A aplicação não publica um modificador próprio adicional para a entrada.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** A linha distingue bebida, recipiente ou instrumento. Consumo e condições da cena ficam com o jogador; volume não é um pool de recursos obrigatoriamente rastreado.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-common-wine-cup"></a>

## Taça de vinho comum · Wine, common, cup

**Fonte.** Alpha 5, p. 81 · 40 c · 0 espaço(s) · Bebidas. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Na tabela, preço por unidade e ocupação acima. A aplicação não publica um modificador próprio adicional para a entrada.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** A linha distingue bebida, recipiente ou instrumento. Consumo e condições da cena ficam com o jogador; volume não é um pool de recursos obrigatoriamente rastreado.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-common-wine-cask"></a>

## Barril de vinho comum · Wine, common, cask

**Fonte.** Alpha 5, p. 81 · 1 o · 2 espaço(s) · Bebidas. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Na tabela, preço por unidade e ocupação acima. A aplicação não publica um modificador próprio adicional para a entrada.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** A linha distingue bebida, recipiente ou instrumento. Consumo e condições da cena ficam com o jogador; volume não é um pool de recursos obrigatoriamente rastreado.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-fine-wine-bottle"></a>

## Garrafa de vinho fino · Wine, fine, bottle

**Fonte.** Alpha 5, p. 81 · 1 o · 1 espaço(s) · Bebidas. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Na tabela, preço por unidade e ocupação acima. A aplicação não publica um modificador próprio adicional para a entrada.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** A linha distingue bebida, recipiente ou instrumento. Consumo e condições da cena ficam com o jogador; volume não é um pool de recursos obrigatoriamente rastreado.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-fine-wine-cup"></a>

## Taça de vinho fino · Wine, fine, cup

**Fonte.** Alpha 5, p. 81 · 20 p · 0 espaço(s) · Bebidas. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Na tabela, preço por unidade e ocupação acima. A aplicação não publica um modificador próprio adicional para a entrada.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** A linha distingue bebida, recipiente ou instrumento. Consumo e condições da cena ficam com o jogador; volume não é um pool de recursos obrigatoriamente rastreado.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-fine-wine-cask"></a>

## Barril de vinho fino · Wine, fine, cask

**Fonte.** Alpha 5, p. 81 · 280 o · 2 espaço(s) · Bebidas. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Na tabela, preço por unidade e ocupação acima. A aplicação não publica um modificador próprio adicional para a entrada.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Implementado.** Valor elevado da linha impressa mantido. A aquisição e a capacidade são verificadas contra a tabela.

**Manter.** Preservar o valor até existir correção da fonte. Os sistemas atuais já representam a parte determinística. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-accordion"></a>

## Acordeão · Accordion

**Fonte.** Alpha 5, p. 81 · 5 o · 2 espaço(s) · Música. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Na tabela, preço por unidade e ocupação acima. A aplicação não publica um modificador próprio adicional para a entrada.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Implementado.** Instrumento carregado pode ocupar a mão; entra nas permissões e descontos de Harmonia quando elegível.

**Manter.** Preservar a elegibilidade por instrumento real e as mãos, com atuação na mesa. Os sistemas atuais já representam a parte determinística. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-bagpipes"></a>

## Gaita de foles · Bagpipes

**Fonte.** Alpha 5, p. 81 · 1 o · 2 espaço(s) · Música. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Na tabela, preço por unidade e ocupação acima. A aplicação não publica um modificador próprio adicional para a entrada.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Implementado.** Instrumento carregado pode ocupar a mão; entra nas permissões e descontos de Harmonia quando elegível.

**Manter.** Preservar a elegibilidade por instrumento real e as mãos, com atuação na mesa. Os sistemas atuais já representam a parte determinística. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-concertina"></a>

## Concertina · Concertina

**Fonte.** Alpha 5, p. 81 · 1 o · 2 espaço(s) · Música. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Na tabela, preço por unidade e ocupação acima. A aplicação não publica um modificador próprio adicional para a entrada.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Implementado.** Instrumento carregado pode ocupar a mão; entra nas permissões e descontos de Harmonia quando elegível.

**Manter.** Preservar a elegibilidade por instrumento real e as mãos, com atuação na mesa. Os sistemas atuais já representam a parte determinística. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-drum"></a>

## Tambor · Drum

**Fonte.** Alpha 5, p. 81 · 25 p · 2 espaço(s) · Música. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Na tabela, preço por unidade e ocupação acima. A aplicação não publica um modificador próprio adicional para a entrada.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Implementado.** Instrumento carregado pode ocupar a mão; entra nas permissões e descontos de Harmonia quando elegível.

**Manter.** Preservar a elegibilidade por instrumento real e as mãos, com atuação na mesa. Os sistemas atuais já representam a parte determinística. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-flute"></a>

## Flauta · Flute

**Fonte.** Alpha 5, p. 81 · 1 o · 1 espaço(s) · Música. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Na tabela, preço por unidade e ocupação acima. A aplicação não publica um modificador próprio adicional para a entrada.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Implementado.** Instrumento carregado pode ocupar a mão; entra nas permissões e descontos de Harmonia quando elegível.

**Manter.** Preservar a elegibilidade por instrumento real e as mãos, com atuação na mesa. Os sistemas atuais já representam a parte determinística. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-harp"></a>

## Harpa · Harp

**Fonte.** Alpha 5, p. 81 · 5 o · 2 espaço(s) · Música. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Na tabela, preço por unidade e ocupação acima. A aplicação não publica um modificador próprio adicional para a entrada.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Implementado.** Instrumento carregado pode ocupar a mão; entra nas permissões e descontos de Harmonia quando elegível.

**Manter.** Preservar a elegibilidade por instrumento real e as mãos, com atuação na mesa. Os sistemas atuais já representam a parte determinística. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-hunting-horn"></a>

## Corneta de caça · Hunting horn

**Fonte.** Alpha 5, p. 81 · 50 p · 1 espaço(s) · Música. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Na tabela, preço por unidade e ocupação acima. A aplicação não publica um modificador próprio adicional para a entrada.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Implementado.** Instrumento carregado pode ocupar a mão; entra nas permissões e descontos de Harmonia quando elegível.

**Manter.** Preservar a elegibilidade por instrumento real e as mãos, com atuação na mesa. Os sistemas atuais já representam a parte determinística. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-hurdy-gurdy"></a>

## Viola de roda · Hurdy gurdy

**Fonte.** Alpha 5, p. 81 · 10 o · 2 espaço(s) · Música. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Na tabela, preço por unidade e ocupação acima. A aplicação não publica um modificador próprio adicional para a entrada.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Implementado.** Instrumento carregado pode ocupar a mão; entra nas permissões e descontos de Harmonia quando elegível.

**Manter.** Preservar a elegibilidade por instrumento real e as mãos, com atuação na mesa. Os sistemas atuais já representam a parte determinística. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-lute"></a>

## Alaúde · Lute

**Fonte.** Alpha 5, p. 81 · 1 o 20 p · 2 espaço(s) · Música. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Na tabela, preço por unidade e ocupação acima. A aplicação não publica um modificador próprio adicional para a entrada.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Implementado.** Instrumento carregado pode ocupar a mão; entra nas permissões e descontos de Harmonia quando elegível.

**Manter.** Preservar a elegibilidade por instrumento real e as mãos, com atuação na mesa. Os sistemas atuais já representam a parte determinística. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-lyre"></a>

## Lira · Lyre

**Fonte.** Alpha 5, p. 81 · 1 o · 2 espaço(s) · Música. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Na tabela, preço por unidade e ocupação acima. A aplicação não publica um modificador próprio adicional para a entrada.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Implementado.** Instrumento carregado pode ocupar a mão; entra nas permissões e descontos de Harmonia quando elegível.

**Manter.** Preservar a elegibilidade por instrumento real e as mãos, com atuação na mesa. Os sistemas atuais já representam a parte determinística. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-sacbut"></a>

## Sacabuxa · Sacbut

**Fonte.** Alpha 5, p. 81 · 50 p · 2 espaço(s) · Música. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Na tabela, preço por unidade e ocupação acima. A aplicação não publica um modificador próprio adicional para a entrada.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Implementado.** Instrumento carregado pode ocupar a mão; entra nas permissões e descontos de Harmonia quando elegível.

**Manter.** Preservar a elegibilidade por instrumento real e as mãos, com atuação na mesa. Os sistemas atuais já representam a parte determinística. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-shawm"></a>

## Charamela · Shawm

**Fonte.** Alpha 5, p. 81 · 50 p · 2 espaço(s) · Música. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Na tabela, preço por unidade e ocupação acima. A aplicação não publica um modificador próprio adicional para a entrada.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Implementado.** Instrumento carregado pode ocupar a mão; entra nas permissões e descontos de Harmonia quando elegível.

**Manter.** Preservar a elegibilidade por instrumento real e as mãos, com atuação na mesa. Os sistemas atuais já representam a parte determinística. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-trumpet"></a>

## Trompete · Trumpet

**Fonte.** Alpha 5, p. 81 · 50 p · 1 espaço(s) · Música. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Na tabela, preço por unidade e ocupação acima. A aplicação não publica um modificador próprio adicional para a entrada.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Implementado.** Instrumento carregado pode ocupar a mão; entra nas permissões e descontos de Harmonia quando elegível.

**Manter.** Preservar a elegibilidade por instrumento real e as mãos, com atuação na mesa. Os sistemas atuais já representam a parte determinística. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-sheet-music-book"></a>

## Livro de partituras · Book, sheet music

**Fonte.** Alpha 5, p. 81 · 20 p · 1 espaço(s) · Música. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Na tabela, preço por unidade e ocupação acima. A aplicação não publica um modificador próprio adicional para a entrada.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** Livro de partituras registra carga; não é instrumento para empunhar nem Foco de Harmonia.

**Deixar manual.** Não inferir música por compartilhar categoria com instrumentos. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-air-bladder"></a>

## Bexiga de ar · Air bladder

**Fonte.** Alpha 5, p. 82 · 1 p · 1 espaço(s) · Expedição. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Na tabela, preço por unidade e ocupação acima. A aplicação não publica um modificador próprio adicional para a entrada.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** A respiração extra é específica deste objeto e da cena.

**Deixar manual.** Não equiparar a respiração aquática permanente. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-bedroll"></a>

## Saco de dormir · Bedroll

**Fonte.** Alpha 5, p. 82 · 1 p · 1 espaço(s) · Expedição. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Na tabela, preço por unidade e ocupação acima. A aplicação não publica um modificador próprio adicional para a entrada.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** Equipamento de campo. Posição, uso, duração e consequências ambientais ficam com o jogador e a mesa.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-caltrops"></a>

## Estrepes · Caltrops, bag of 10

**Fonte.** Alpha 5, p. 82 · 4 p · 1 espaço(s) · Expedição. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Unidade · saco com 10.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** A área e movimentação não pertencem a um ataque pessoal persistente.

**Deixar manual.** Resolver o terreno na mesa. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-fishing-rod"></a>

## Vara de pesca · Fishing rod

**Fonte.** Alpha 5, p. 82 · 30 p · 1 espaço(s) · Expedição. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Na tabela, preço por unidade e ocupação acima. A aplicação não publica um modificador próprio adicional para a entrada.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** Equipamento de campo. Posição, uso, duração e consequências ambientais ficam com o jogador e a mesa.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-fishing-tackle"></a>

## Apetrechos de pesca · Fishing tackle

**Fonte.** Alpha 5, p. 82 · 5 p · 1 espaço(s) · Expedição. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Na tabela, preço por unidade e ocupação acima. A aplicação não publica um modificador próprio adicional para a entrada.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** Equipamento de campo. Posição, uso, duração e consequências ambientais ficam com o jogador e a mesa.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-flint-and-steel"></a>

## Pederneira e aço · Flint & steel

**Fonte.** Alpha 5, p. 82 · 4 p · 1 espaço(s) · Expedição. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Na tabela, preço por unidade e ocupação acima. A aplicação não publica um modificador próprio adicional para a entrada.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** Equipamento de campo. Posição, uso, duração e consequências ambientais ficam com o jogador e a mesa.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-grappling-hook"></a>

## Gancho de escalada · Grappling hook

**Fonte.** Alpha 5, p. 82 · 10 p · 1 espaço(s) · Expedição. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Na tabela, preço por unidade e ocupação acima. A aplicação não publica um modificador próprio adicional para a entrada.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** A ferramenta muda o que é possível alcançar, não o modo de movimento base.

**Deixar manual.** Manter seleção de equipamento, corda e resolução de Escalada com o jogador. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-hammock"></a>

## Rede de dormir · Hammock

**Fonte.** Alpha 5, p. 82 · 50 p · 1 espaço(s) · Expedição. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Na tabela, preço por unidade e ocupação acima. A aplicação não publica um modificador próprio adicional para a entrada.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** Equipamento de campo. Posição, uso, duração e consequências ambientais ficam com o jogador e a mesa.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-heatsuit-outfit"></a>

## Traje térmico · Heatsuit outfit

**Fonte.** Alpha 5, p. 82 · 2 o · 2 espaço(s) · Expedição. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** A peça vestida usa o registro de roupa e ocupa zero na carga.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** Roupa de proteção ambiental com espaços próprios. A campanha determina o calor e a exposição.

**Deixar manual.** Não usar Armadura nem imunidade ao dano de Fogo como substituto. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-hunting-trap"></a>

## Armadilha de caça · Hunting trap

**Fonte.** Alpha 5, p. 82 · 70 p · 1 espaço(s) · Expedição. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Na tabela, preço por unidade e ocupação acima. A aplicação não publica um modificador próprio adicional para a entrada.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** Armadilha, instalação e alvo são externos. O catálogo não define posicionamento e acionamento na ficha.

**Deixar manual.** Manter anotação e controle de inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-lamp"></a>

## Lamparina · Lamp

**Fonte.** Alpha 5, p. 82 · 5 p · 1 espaço(s) · Expedição. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Na tabela, preço por unidade e ocupação acima. A aplicação não publica um modificador próprio adicional para a entrada.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** Equipamento de campo. Posição, uso, duração e consequências ambientais ficam com o jogador e a mesa.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-bullseye-lantern"></a>

## Lanterna de feixe · Lantern, bullseye

**Fonte.** Alpha 5, p. 82 · 1 o · 1 espaço(s) · Expedição. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Na tabela, preço por unidade e ocupação acima. A aplicação não publica um modificador próprio adicional para a entrada.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** Equipamento de campo. Posição, uso, duração e consequências ambientais ficam com o jogador e a mesa.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-hooded-lantern"></a>

## Lanterna com tampa · Lantern, hooded

**Fonte.** Alpha 5, p. 82 · 50 p · 1 espaço(s) · Expedição. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Um frasco cheio de óleo básico alimenta a lanterna acesa por uma Jornada de 6 horas.

**Texto EN.** A full flask of basic oil fuels a lit lantern for one Shift of six hours.

**Hoje · Texto e controles genéricos.** A relação de um frasco de óleo por Jornada está na descrição. A interface de Inventário permite gastar a unidade.

**Deixar manual.** Evitar relógio de fogo ou desconto de combustível a partir de uma hora presumida. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-leatherworking-tools"></a>

## Ferramentas de couro · Leatherworking Tools

**Fonte.** Alpha 5, p. 82 · 50 p · 2 espaço(s) · Expedição. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Na tabela, preço por unidade e ocupação acima. A aplicação não publica um modificador próprio adicional para a entrada.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** Ferramentas de trabalho em couro na carga. Qualificação de Oficina e tempo de trabalho dependem da atividade.

**Deixar manual.** Deixar atividade, materiais e teste com o jogador. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-net"></a>

## Rede de captura · Net

**Fonte.** Alpha 5, p. 82 · 10 p · 2 espaço(s) · Expedição. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Na tabela, preço por unidade e ocupação acima. A aplicação não publica um modificador próprio adicional para a entrada.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** Rede como equipamento comum. A descrição da situação e quem está Contido ficam na mesa.

**Deixar manual.** Não inventar um dado de dano da rede. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-signal-whistle"></a>

## Apito de sinalização · Signal whistle

**Fonte.** Alpha 5, p. 82 · 5 c · 1 espaço(s) · Expedição. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Na tabela, preço por unidade e ocupação acima. A aplicação não publica um modificador próprio adicional para a entrada.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** Equipamento de campo. Posição, uso, duração e consequências ambientais ficam com o jogador e a mesa.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-one-person-tent"></a>

## Barraca para uma pessoa · Tent, one-person

**Fonte.** Alpha 5, p. 82 · 30 p · 1 espaço(s) · Expedição. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Na tabela, preço por unidade e ocupação acima. A aplicação não publica um modificador próprio adicional para a entrada.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** Equipamento de campo. Posição, uso, duração e consequências ambientais ficam com o jogador e a mesa.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-two-person-tent"></a>

## Barraca para duas pessoas · Tent, two-person

**Fonte.** Alpha 5, p. 82 · 50 p · 2 espaço(s) · Expedição. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Na tabela, preço por unidade e ocupação acima. A aplicação não publica um modificador próprio adicional para a entrada.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** Equipamento de campo. Posição, uso, duração e consequências ambientais ficam com o jogador e a mesa.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-four-person-tent"></a>

## Barraca para quatro pessoas · Tent, four-person

**Fonte.** Alpha 5, p. 82 · 1 o 25 p · 3 espaço(s) · Expedição. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Na tabela, preço por unidade e ocupação acima. A aplicação não publica um modificador próprio adicional para a entrada.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** Equipamento de campo. Posição, uso, duração e consequências ambientais ficam com o jogador e a mesa.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-ten-person-tent"></a>

## Barraca para dez pessoas · Tent, ten-person

**Fonte.** Alpha 5, p. 82 · 2 o 50 p · 3 espaço(s) · Expedição. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Na tabela, preço por unidade e ocupação acima. A aplicação não publica um modificador próprio adicional para a entrada.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** Equipamento de campo. Posição, uso, duração e consequências ambientais ficam com o jogador e a mesa.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-tinderbox"></a>

## Caixa de mechas · Tinderbox

**Fonte.** Alpha 5, p. 82 · 5 p · 1 espaço(s) · Expedição. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Na tabela, preço por unidade e ocupação acima. A aplicação não publica um modificador próprio adicional para a entrada.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** Equipamento de campo. Posição, uso, duração e consequências ambientais ficam com o jogador e a mesa.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-blank-book"></a>

## Livro em branco · Book, blank

**Fonte.** Alpha 5, p. 82 · 20 p · 1 espaço(s) · Itens pessoais. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Na tabela, preço por unidade e ocupação acima. A aplicação não publica um modificador próprio adicional para a entrada.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** Uso pessoal e registro de posse. O texto do item não exige modificador nem efeito persistente.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-pipe"></a>

## Cachimbo · Pipe, smoking

**Fonte.** Alpha 5, p. 82 · 10 p · 1 espaço(s) · Itens pessoais. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Na tabela, preço por unidade e ocupação acima. A aplicação não publica um modificador próprio adicional para a entrada.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** Uso pessoal e registro de posse. O texto do item não exige modificador nem efeito persistente.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-anvil"></a>

## Bigorna · Anvil

**Fonte.** Alpha 5, p. 82 · 2 o · ocupação não indicada espaço(s) · Ferraria. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Pesada demais para carregar no inventário durante aventuras. Fora do inventário pessoal.

**Texto EN.** Too heavy to carry in inventory while adventuring.

**Hoje · Implementado.** A aquisição registra preço e local fora da carga pessoal. O objeto fornece ambiente quando de fato disponível.

**Manter.** Preservar a regra editorial explícita para ocupação não indicada. Os sistemas atuais já representam a parte determinística. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-blacksmithing-tools"></a>

## Ferramentas de ferreiro · Blacksmithing Tools

**Fonte.** Alpha 5, p. 82 · 50 p · 2 espaço(s) · Ferraria. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Na tabela, preço por unidade e ocupação acima. A aplicação não publica um modificador próprio adicional para a entrada.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** Ferramentas de fabricação e reparo. Valor e espaços estão na ficha, e o teste de Ofício está disponível.

**Deixar manual.** Preservar condições e materiais na mesa. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-copper-ingot"></a>

## Lingote de cobre · Ingot, copper

**Fonte.** Alpha 5, p. 82 · 50 c · 1 espaço(s) · Ferraria. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Na tabela, preço por unidade e ocupação acima. A aplicação não publica um modificador próprio adicional para a entrada.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** Insumo ou ferramenta de metalurgia. Aquisição e espaço da tabela bastam até que uma fabricação seja declarada.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-silver-ingot"></a>

## Lingote de prata · Ingot, silver

**Fonte.** Alpha 5, p. 82 · 50 p · 1 espaço(s) · Ferraria. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Na tabela, preço por unidade e ocupação acima. A aplicação não publica um modificador próprio adicional para a entrada.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** Insumo ou ferramenta de metalurgia. Aquisição e espaço da tabela bastam até que uma fabricação seja declarada.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-gold-ingot"></a>

## Lingote de ouro · Ingot, gold

**Fonte.** Alpha 5, p. 82 · 50 o · 1 espaço(s) · Ferraria. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Na tabela, preço por unidade e ocupação acima. A aplicação não publica um modificador próprio adicional para a entrada.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** Insumo ou ferramenta de metalurgia. Aquisição e espaço da tabela bastam até que uma fabricação seja declarada.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-horrible-lodging"></a>

## Estadia horrível · Lodging, horrible

**Fonte.** Alpha 5, p. 10 · 1 p · ocupação não indicada espaço(s) · Estadia. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Unidade · dia. Fora do inventário pessoal.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** Serviço fora da carga pessoal, cobrado como entrada. A permanência e as consequências do descanso são decididas no cenário.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-poor-lodging"></a>

## Estadia ruim · Lodging, poor

**Fonte.** Alpha 5, p. 10 · 2 p · ocupação não indicada espaço(s) · Estadia. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Unidade · dia. Fora do inventário pessoal.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** Serviço fora da carga pessoal, cobrado como entrada. A permanência e as consequências do descanso são decididas no cenário.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-modest-lodging"></a>

## Estadia modesta · Lodging, modest

**Fonte.** Alpha 5, p. 10 · 10 p · ocupação não indicada espaço(s) · Estadia. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Unidade · dia. Fora do inventário pessoal.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** Serviço fora da carga pessoal, cobrado como entrada. A permanência e as consequências do descanso são decididas no cenário.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-comfortable-lodging"></a>

## Estadia confortável · Lodging, comfortable

**Fonte.** Alpha 5, p. 10 · 20 p · ocupação não indicada espaço(s) · Estadia. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Unidade · dia. Fora do inventário pessoal.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** Serviço fora da carga pessoal, cobrado como entrada. A permanência e as consequências do descanso são decididas no cenário.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-luxurious-lodging"></a>

## Estadia luxuosa · Lodging, luxurious

**Fonte.** Alpha 5, p. 10 · 40 p · ocupação não indicada espaço(s) · Estadia. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Unidade · dia. Fora do inventário pessoal.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** Serviço fora da carga pessoal, cobrado como entrada. A permanência e as consequências do descanso são decididas no cenário.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-opulent-lodging"></a>

## Estadia opulenta · Lodging, opulent

**Fonte.** Alpha 5, p. 10 · 1 o · ocupação não indicada espaço(s) · Estadia. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** Unidade · dia. Fora do inventário pessoal.

**Texto EN.** Preço, espaços e perfil na mesma entrada. Quando não há redação EN independente, a aplicação reutiliza a descrição do catálogo acima.

**Hoje · Texto e controles genéricos.** Serviço fora da carga pessoal, cobrado como entrada. A permanência e as consequências do descanso são decididas no cenário.

**Deixar manual.** Preservar preço, espaços, descrição e anotação genérica em Inventário. A regra individual e o controle genérico de carga ou teste são suficientes. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-ingredients"></a>

## Ingredientes de cozinha · Ingredients

**Fonte.** Alpha 5, p. 75 · 10 p · 0 espaço(s) · Itens fornecidos por pacote. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** O pacote de Cozinheiro contém um lote de ingredientes no valor de 1 ouro. Regra editorial Lotes de materiais fracionários · Materiais de fabricação são vendidos em lotes de valor à escolha. Ingredientes de cozinha são vendidos por punhado: 10 punhados custam 1 ouro. Para a carga, some o valor restante de cada tipo separadamente e conte 1 espaço por ouro completo, sem arredondar para cima. Ambos podem ser usados em alquimia e na Transmutação Mercantil.

**Texto EN.** The Cook pack contains a lot of cooking ingredients worth 1 gold.

**Hoje · Implementado.** Lote de valor para cozinha e controle de carga. A escolha de uso como insumo é representada na transação atual.

**Manter.** Preservar a regra especial de material fracionário e a origem do pacote Cozinheiro. Os sistemas atuais já representam a parte determinística. Impacto, intrusão e esforço — Preservado · intrusão zero · esforço zero. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)

<a id="equipamento-garrote"></a>

## Garrote · Garrote

**Fonte.** Alpha 5, p. 75 · preço sem valor fechado · 0 espaço(s) · Itens fornecidos por pacote. [Catálogo e preços](../../../packages/rulebook/src/gear.ts) · [Descrições EN](../../../packages/rulebook/src/gear-en.ts)

**Regra e perfil.** O pacote de Espião contém um garrote. Combine com o mestre o perfil de arma antes de usá-lo. Regra editorial Perfil do garrote · O pacote de Espião contém um garrote. A tabela de armas não informa seu perfil. O ataque de um inimigo com garrote tem regras de inimigo; combine o perfil do item com o mestre antes de usá-lo como arma.

**Texto EN.** The Spy pack contains a garrote. Agree with the GM on its weapon profile before using it.

**Hoje · Decisão de fonte.** O pacote de Espião entrega o item. A referência não fornece perfil completo na tabela de armas. A ficha apresenta a pendência de mesa.

**Deixar manual.** Manter o perfil em aberto, com opção de representar um garrote como arma personalizada após decisão. A interpretação ou o perfil deve ser confirmado pelo proprietário ou pela mesa. Impacto, intrusão e esforço — Depende da decisão · intrusão zero até aprovação. [Equipamento](../../../packages/domain/src/gear.ts) · [Inventário](../../../apps/web/src/sheet/ManualInventory.tsx) · [Ataques](../../../apps/web/src/sheet/GearSheet.tsx)
