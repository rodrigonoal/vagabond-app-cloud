# Inventário de testes

A unidade de revisão é o arquivo executável. Fixtures, amostras e helpers são exercitados pelos consumidores. Os tempos do Vitest são os intervalos por arquivo do relatório JSON. O Playwright soma as durações dos casos, incluindo tentativas. Concorrência, inicialização dos processos e transformações fazem esses valores diferirem do tempo de relógio. O traço indica ausência de medida.

Preservar significa manter regras, regressões ou um fluxo atual. A coluna de decisão indica a mudança de cobertura ou preparação quando houve uma. Não foram removidos casos por lentidão. As execuções completas de navegador e de instalação exercitam modos diferentes. As tentativas com falha também custaram tempo e entram no inventário. Consulte o relatório de validação para os resultados das repetições.

## Unidade e integração

| Categoria | Arquivos | Casos | Segundos |
|---|---:|---:|---:|
| Mesa e geração | 16 | 623 | 144.274 |
| Miniaturas | 5 | 133 | 18.182 |
| API e isolamento | 8 | 30 | 12.477 |
| Ficha e regras | 15 | 977 | 10.999 |
| Projeção e sigilo | 2 | 17 | 1.950 |
| Terreno e luz | 7 | 47 | 1.254 |
| Catálogo e referência | 6 | 2096 | 1.024 |
| Liga | 7 | 243 | 0.923 |
| Dados e recuperação | 5 | 38 | 0.116 |

| Arquivo em tests | Categoria | Casos | Base (s) | Rodada (s) | Decisão |
|---|---|---:|---:|---:|---|
| `gm-expedition.test.ts` | Mesa e geração | 393 | 341.954 | 135.833 | Matriz de regras e sementes, publicação |
| `pixel-art-render.test.ts` | Miniaturas | 58 | 15.095 | 17.067 | Preserva as placas adicionais e o compositor |
| `integration/better-auth.test.ts` | API e isolamento | 4 | 10.238 | 8.670 | Preservar |
| `build-matrix.test.ts` | Ficha e regras | 738 | 8.303 | 7.146 | Preservar |
| `gm-encounter-generation.test.ts` | Mesa e geração | 10 | 9.821 | 4.626 | Preservar |
| `magic-sheet.test.tsx` | Ficha e regras | 4 | 2.454 | 2.121 | Preservar |
| `gm-discoveries.test.ts` | Projeção e sigilo | 5 | 2.737 | 1.925 | Preservar |
| `integration/daily-retention.test.ts` | API e isolamento | 1 | 1.753 | 1.489 | Preservar |
| `integration/campaign-database.test.ts` | API e isolamento | 4 | 1.527 | 1.305 | Inclui restos no salvamento em campanha |
| `spell-calculator-sheet.test.tsx` | Ficha e regras | 4 | 1.374 | 1.200 | Preservar |
| `gm-architecture.test.ts` | Mesa e geração | 3 | 1.296 | 1.153 | Preservar |
| `gm-tavern.test.ts` | Mesa e geração | 6 | 1.631 | 1.083 | Preservar |
| `gm-emission.test.ts` | Terreno e luz | 7 | 0.970 | 0.767 | Preservar |
| `appearance-masks.test.ts` | Miniaturas | 33 | 1.295 | 0.738 | Migra resultados sobre entradas verificadas |
| `gm-tactical-draft.test.ts` | Mesa e geração | 16 | 0.870 | 0.623 | Preservar |
| `people.test.ts` | Catálogo e referência | 899 | 0.863 | 0.521 | Preservar |
| `gm-composition.test.ts` | Mesa e geração | 7 | 0.677 | 0.380 | Preservar |
| `gear-source.test.ts` | Catálogo e referência | 827 | 0.491 | 0.373 | Preservar |
| `ruinous-league-combat-round.test.ts` | Liga | 88 | 0.471 | 0.368 | Preservar |
| `integration/server.test.ts` | API e isolamento | 8 | 0.393 | 0.333 | Preservar |
| `ruinous-league-spell.test.ts` | Liga | 82 | 0.377 | 0.294 | Preservar |
| `pixel-art.test.ts` | Miniaturas | 39 | 0.110 | 0.281 | Alinha combinações com o atlas instalado |
| `integration/hero-api.test.ts` | API e isolamento | 5 | 0.346 | 0.274 | Preservar |
| `gm-titio.test.ts` | Mesa e geração | 10 | 0.425 | 0.264 | Preservar |
| `integration/dice-rolls.test.ts` | API e isolamento | 5 | 0.254 | 0.208 | Preservar |
| `creation-regressions.test.ts` | Ficha e regras | 64 | 0.228 | 0.187 | Preservar |
| `integration/campaign-transfer.test.ts` | API e isolamento | 2 | 0.222 | 0.172 | Preservar |
| `gm-relief.test.ts` | Terreno e luz | 14 | 0.213 | 0.153 | Preservar |
| `gm-natural-light.test.ts` | Terreno e luz | 5 | 0.234 | 0.150 | Preservar |
| `gm-environment-boundaries.test.ts` | Terreno e luz | 12 | 0.210 | 0.146 | Preservar |
| `ruinous-league-enemy-turn.test.ts` | Liga | 32 | 0.094 | 0.100 | Preservar |
| `magic-source.test.ts` | Catálogo e referência | 320 | 0.095 | 0.093 | Preservar |
| `ruinous-league-hero-features.test.ts` | Liga | 14 | 0.108 | 0.084 | Preservar |
| `class-choices.test.ts` | Ficha e regras | 9 | 0.074 | 0.079 | Preservar |
| `gm-turn-tools.test.ts` | Mesa e geração | 17 | 0.071 | 0.076 | Preservar |
| `gm-druid.test.ts` | Mesa e geração | 82 | 0.080 | 0.068 | Preservar |
| `gm-monster-render.test.ts` | Miniaturas | 2 | 0.088 | 0.064 | Preservar |
| `gm-footprint.test.ts` | Mesa e geração | 7 | 0.073 | 0.064 | Preservar |
| `backup.test.ts` | Dados e recuperação | 13 | 0.074 | 0.060 | Preservar |
| `play-progress.test.ts` | Ficha e regras | 13 | 0.074 | 0.052 | Preservar |
| `manual-sheet.test.ts` | Ficha e regras | 42 | 0.049 | 0.043 | Preservar |
| `gm-tactical-assistance.test.ts` | Mesa e geração | 39 | 0.053 | 0.042 | Preservar |
| `ruinous-league-hero-attack.test.ts` | Liga | 10 | 0.053 | 0.037 | Preservar |
| `casting-equipment.test.ts` | Ficha e regras | 21 | 0.038 | 0.034 | Preservar |
| `bestiary-manifest.test.ts` | Miniaturas | 1 | 0.033 | 0.032 | Preservar |
| `equipment-integration.test.ts` | Ficha e regras | 13 | 0.035 | 0.031 | Preservar |
| `gm-diorama.test.ts` | Terreno e luz | 2 | 0.035 | 0.028 | Preservar |
| `spell-calculator.test.ts` | Ficha e regras | 26 | 0.030 | 0.027 | Preservar |
| `ruinous-league-road.test.ts` | Liga | 13 | 0.031 | 0.026 | Preservar |
| `integration/hero-database.test.ts` | API e isolamento | 1 | 0.036 | 0.026 | Preservar |
| `gm-library.test.ts` | Mesa e geração | 9 | 0.031 | 0.026 | Preservar |
| `gm-presentation.test.ts` | Projeção e sigilo | 12 | 0.024 | 0.025 | Acrescenta revisão, câmera e privacidade |
| `play-mechanical-implementation.test.ts` | Ficha e regras | 13 | 0.026 | 0.025 | Preservar |
| `reference-coverage.test.ts` | Catálogo e referência | 18 | 0.024 | 0.024 | Preservar |
| `markdown-export.test.ts` | Dados e recuperação | 4 | 0.022 | 0.021 | Preservar |
| `distance.test.ts` | Ficha e regras | 4 | 0.024 | 0.018 | Preservar |
| `gear-acquisition.test.ts` | Ficha e regras | 11 | 0.020 | 0.017 | Preservar |
| `ruinous-league-diorama.test.ts` | Liga | 4 | 0.016 | 0.014 | Preservar |
| `play-draft.test.ts` | Dados e recuperação | 6 | 0.012 | 0.012 | Acrescenta conflito e falha de escrita |
| `held-light-backup.test.ts` | Dados e recuperação | 1 | 0.014 | 0.011 | Preservar |
| `card-draw.test.ts` | Ficha e regras | 5 | 0.013 | 0.011 | Preservar |
| `gm-combat-effect.test.ts` | Mesa e geração | 4 | — | 0.011 | Novo, cobertura de perfis, resultado e privacidade |
| `gm-table.test.ts` | Dados e recuperação | 14 | 0.011 | 0.011 | Preservar |
| `gm-environment.test.ts` | Mesa e geração | 5 | 0.012 | 0.009 | Preservar |
| `gm-path.test.ts` | Mesa e geração | 8 | 0.017 | 0.008 | Preservar |
| `gm-furnishing.test.ts` | Mesa e geração | 7 | 0.005 | 0.007 | Preservar |
| `player-guide-raw.test.ts` | Catálogo e referência | 11 | 0.008 | 0.007 | Preservar |
| `people-help.test.ts` | Catálogo e referência | 21 | 0.007 | 0.007 | Preservar |
| `quick-roll.test.ts` | Ficha e regras | 10 | 0.009 | 0.006 | Preservar |
| `gm-surface.test.ts` | Terreno e luz | 4 | — | 0.006 | Novo, altura, incidência, cache e oclusão |
| `gm-map-geometry.test.ts` | Terreno e luz | 3 | 0.004 | 0.004 | Preservar |

## Navegador geral

| Categoria | Arquivos | Casos | Segundos |
|---|---:|---:|---:|
| Mesa e geração | 13 | 233 | 7596.753 |
| Liga | 1 | 135 | 1349.931 |
| Ficha e regras | 12 | 151 | 1336.729 |
| Interface e navegação | 9 | 92 | 1123.504 |
| Catálogo e referência | 5 | 41 | 388.836 |
| Dados e recuperação | 2 | 25 | 362.973 |
| Miniaturas | 1 | 20 | 326.769 |
| API e isolamento | 3 | 19 | 291.582 |
| Terreno e luz | 2 | 16 | 185.645 |
| Projeção e sigilo | 2 | 6 | 103.448 |

| Arquivo em tests | Categoria | Casos | Base (s) | Rodada (s) | Decisão |
|---|---|---:|---:|---:|---|
| `e2e/gm-composition.spec.ts` | Mesa e geração | 51 | — | 3445.308 | Compartilha preparação e capturas |
| `e2e/gm-expedition.spec.ts` | Mesa e geração | 98 | — | 3077.995 | Mantém interação e recarga da referência |
| `e2e/ruinous-league-party.spec.ts` | Liga | 135 | — | 1349.931 | Unifica 93 preparações idênticas |
| `e2e/sheet.spec.ts` | Interface e navegação | 34 | — | 656.599 | Preservar |
| `e2e/session-play.spec.ts` | Ficha e regras | 58 | — | 547.175 | Preservar |
| `e2e/gm-workspace.spec.ts` | Dados e recuperação | 19 | — | 334.270 | Preservar |
| `e2e/pixel-art.spec.ts` | Miniaturas | 20 | — | 326.769 | Confere o canvas nas duas janelas |
| `e2e/gm-tactical-assistance.spec.ts` | Mesa e geração | 24 | — | 291.451 | Confirma uma ação na apresentação real |
| `e2e/decision-revisions.spec.ts` | Ficha e regras | 16 | — | 211.405 | Preservar |
| `e2e/player-reference.spec.ts` | Catálogo e referência | 15 | — | 174.710 | Preservar |
| `e2e/gm-titio.spec.ts` | Mesa e geração | 5 | — | 155.370 | Preservar |
| `e2e/gm-library.spec.ts` | Mesa e geração | 7 | — | 148.552 | Preservar |
| `e2e/gm-relief.spec.ts` | Terreno e luz | 9 | — | 133.110 | Confere apoios, iluminação e altura projetada |
| `e2e/redesign.spec.ts` | Interface e navegação | 8 | — | 131.891 | Preservar |
| `e2e/cloud-library.spec.ts` | API e isolamento | 15 | — | 128.646 | Verifica restauração e saída explícita |
| `e2e/campaign-rehearsal.spec.ts` | API e isolamento | 1 | — | 120.005 | Atualiza fluxo de imagem e mede API |
| `e2e/gm-map-tools.spec.ts` | Mesa e geração | 9 | — | 115.991 | Preservar |
| `e2e/level-up.spec.ts` | Ficha e regras | 11 | — | 112.943 | Preservar |
| `e2e/compendium.spec.ts` | Catálogo e referência | 12 | — | 106.505 | Confere referência e sprite nativo |
| `e2e/spell-calculator.spec.ts` | Ficha e regras | 15 | — | 103.083 | Preservar |
| `e2e/play-mechanical-implementation.spec.ts` | Ficha e regras | 14 | — | 95.389 | Preservar |
| `e2e/play-creatures.spec.ts` | Ficha e regras | 11 | — | 92.453 | Preservar |
| `e2e/mobile-refinement.spec.ts` | Interface e navegação | 9 | — | 87.980 | Preservar |
| `e2e/gm-encounter-generation.spec.ts` | Mesa e geração | 7 | — | 86.938 | Inspeciona por coordenada real |
| `e2e/gm-desk.spec.ts` | Mesa e geração | 13 | — | 83.338 | Preservar |
| `e2e/rules-reference.spec.ts` | Catálogo e referência | 6 | — | 75.226 | Preservar |
| `e2e/theme-review.spec.ts` | Interface e navegação | 10 | — | 74.941 | Preservar |
| `e2e/gm-public-diorama.spec.ts` | Projeção e sigilo | 5 | — | 73.524 | Preservar |
| `e2e/manual-sheet.spec.ts` | Ficha e regras | 6 | — | 66.361 | Preservar |
| `e2e/gm-tavern.spec.ts` | Mesa e geração | 2 | — | 57.487 | Preservar |
| `e2e/site-navigation.spec.ts` | Interface e navegação | 5 | — | 54.222 | Verifica caminhos, histórico e favoritos |
| `e2e/gm-diorama.spec.ts` | Terreno e luz | 7 | — | 52.535 | Preservar |
| `e2e/gm-environment.spec.ts` | Mesa e geração | 9 | — | 51.541 | Preservar |
| `e2e/equipment-integration.spec.ts` | Ficha e regras | 9 | — | 49.508 | Preservar |
| `e2e/editor-guide-layout.spec.ts` | Interface e navegação | 10 | — | 48.021 | Preservar |
| `e2e/gm-assets.spec.ts` | API e isolamento | 3 | — | 42.931 | Preservar |
| `e2e/gm-combat-ux.spec.ts` | Mesa e geração | 6 | — | 42.803 | Preservar |
| `e2e/selection-review.spec.ts` | Interface e navegação | 3 | — | 31.870 | Preservar |
| `e2e/gm-druid.spec.ts` | Mesa e geração | 1 | — | 29.994 | Preservar |
| `e2e/gm-presentation.spec.ts` | Projeção e sigilo | 1 | — | 29.924 | Preservar |
| `e2e/backup.spec.ts` | Dados e recuperação | 6 | — | 28.703 | Preservar |
| `e2e/card-drawer.spec.ts` | Ficha e regras | 5 | — | 22.211 | Preservar |
| `e2e/character-header.spec.ts` | Interface e navegação | 7 | — | 21.445 | Preservar |
| `e2e/quick-dice.spec.ts` | Ficha e regras | 3 | — | 18.809 | Preservar |
| `e2e/class-beast-reference.spec.ts` | Catálogo e referência | 4 | — | 18.354 | Preservar |
| `e2e/theme.spec.ts` | Interface e navegação | 6 | — | 16.535 | Preservar |
| `e2e/catalog-chooser.spec.ts` | Catálogo e referência | 4 | — | 14.041 | Preservar |
| `e2e/context-awareness.spec.ts` | Ficha e regras | 2 | — | 13.821 | Preservar |
| `e2e/gm-clocks.spec.ts` | Mesa e geração | 1 | — | 9.985 | Preservar |
| `e2e/class-choices.spec.ts` | Ficha e regras | 1 | — | 3.571 | Preservar |

## Cenários consolidados

| Categoria | Arquivos | Casos | Segundos |
|---|---:|---:|---:|
| Mesa e geração | 2 | 149 | 4977.425 |

| Arquivo em tests | Categoria | Casos | Base (s) | Rodada (s) | Decisão |
|---|---|---:|---:|---:|---|
| `e2e/gm-composition.spec.ts` | Mesa e geração | 51 | — | 3821.328 | Compartilha preparação e capturas |
| `e2e/gm-expedition.spec.ts` | Mesa e geração | 98 | — | 1156.097 | Mantém interação e recarga da referência |

## Liga instalada

| Categoria | Arquivos | Casos | Segundos |
|---|---:|---:|---:|
| Liga | 1 | 135 | 1222.276 |

| Arquivo em tests | Categoria | Casos | Base (s) | Rodada (s) | Decisão |
|---|---|---:|---:|---:|---|
| `e2e/ruinous-league-party.spec.ts` | Liga | 135 | — | 1222.276 | Unifica 93 preparações idênticas |

## Produção

| Categoria | Arquivos | Casos | Segundos |
|---|---:|---:|---:|
| Mesa e geração | 1 | 2 | 23.600 |
| Dados e recuperação | 1 | 1 | 12.900 |

| Arquivo em tests | Categoria | Casos | Base (s) | Rodada (s) | Decisão |
|---|---|---:|---:|---:|---|
| `e2e/gm-combat-effects.spec.ts` | Mesa e geração | 2 | — | 23.600 | Novo, persistência e sinal efêmero em duas janelas |
| `e2e/local-offline.spec.ts` | Dados e recuperação | 1 | — | 12.900 | Novo, instalação sem conta e isolamento |
