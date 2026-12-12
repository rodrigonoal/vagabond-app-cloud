# Verificação da auditoria

[Índice](README.md) · [Cobertura completa](coverage.md)

## Como o universo foi contado

1. Importei os catálogos que a aplicação executa, `perks`, `ancestries`, `classes` e `spells`. Para cada classe derivei `classFeaturesAt` nos dez níveis, incluindo os traços que vêm da referência de classe e as mudanças de nível de uma habilidade existente. Confrontei os textos e as páginas contra as referências locais PT e EN. [Catálogo de pessoas](../../../packages/rulebook/src/people.ts) · [Texto em inglês](../../../packages/rulebook/src/people-en.ts) · [Referência de classe](../../../packages/rulebook/src/class-reference.json) · [Feitiços](../../../packages/rulebook/src/magic.ts) · [Feitiços em inglês](../../../packages/rulebook/src/magic-en.ts).
2. Vínculos fixos usam o identificador da habilidade geral. Variações de concessão, tipo, atributo, treino, feitiço, perfil e final do Arlequim usam as restrições de seus seletores reais. Para ancestralidades, preservei a origem em cada ocorrência mesmo quando se reutiliza o identificador. Os sete reusos somam 55 traços a partir de 48 identificadores ancestrais. [Vínculos e escolhas](variants.md).
3. Para cada registro, relacionei a regra à aquisição e ao ponto de uso em Jogar, distinguindo texto, derivação, estado persistido, controle contextual e resolução manual. A existência de controle foi avaliada pela chamada no fluxo normal ou pela renderização. Citações para testes de catálogo, seleção ou avanço dizem respeito a aquisição ou elegibilidade. Citações para testes de sessão ou criaturas dão evidência sobre o cenário exercitado.
4. Reconciliei os identificadores qualificados entre inventário, notas individuais, âncoras do documento e tabela mestra. As quatro seções detalhadas têm respectivamente 108, 55, 114 e 60 registros. A auditoria cobre as funcionalidades relacionadas aos perfis. Dois perfis do mesmo uso com estatísticas distintas continuam entradas do Bestiário, enquanto o uso da criatura e seu gatilho são auditados na ficha de origem.

## Estados e níveis adotados

| Classificação | Critério usado |
|---|---|
| Totalmente implementado | A parte que pertence a Jogar está representada. Gatilhos sob decisão da mesa podem continuar manuais. |
| Parcialmente implementado | Há cálculo, registro ou ação para parte do comportamento, com uma lacuna identificável. |
| Implementado incorretamente | Um valor, rótulo ou mudança de estado existente entra em conflito com a regra local. |
| Somente texto | A descrição e os controles genéricos bastam para uma situação de mesa ou para um efeito pontual. |
| Ausente | O texto pode existir. Falta a representação funcional à qual a proposta se refere. |
| Sem verificação conclusiva | A referência local permite interpretações incompatíveis que mudam a representação proposta. |

Níveis 0 a 4 correspondem a texto, cálculo existente, lembrete, controle contextual e painel ativo. Um componente especializado seria nível 5. Prioridade distingue erro (P0), lacuna recorrente (P1), conveniência (P2), caso opcional ou condicionado à decisão (P3) e manutenção deliberada (N/A). Frequência e intrusão são estimativas de uso para quem adquiriu a habilidade. Não há telemetria envolvida.

## Verificações executadas

| Evidência | Resultado | Recorte |
|---|---|---|
| Vitest da raiz | **3.684 testes passaram em 38 arquivos** | Catálogo, criação e progressão, regras, cálculos, backups, inventário, escolhas, estado e componentes existentes. [Matriz de fichas](../../../tests/build-matrix.test.ts) · [Estimador](../../../tests/spell-calculator.test.ts) · [Texto de feitiços](../../../tests/magic-source.test.ts). |
| Playwright, Calculadora e Criaturas | **24 cenários passaram** | Configuração, resolução manual, recursos, Drenagem Vital, Glifo, Imbuir, Maldição, Concentração, rolador contextual em ambos os temas e dois tamanhos, companheiro, familiar, invocação, reanimação e grupos. [Calculadora](../../../tests/e2e/spell-calculator.spec.ts) · [Criaturas](../../../tests/e2e/play-creatures.spec.ts). |
| Playwright, recorte de sessão | **12 cenários passaram** | Metamorfose comum e de Druida, tamanho e Selvageria, Sopro, Marca, Fúria, estados que encerram Concentração e resistências do Draconato e do Infernal. [Sessão](../../../tests/e2e/session-play.spec.ts). |

Comandos de referência para os conjuntos executados

```powershell
npm test
$env:VAGABOND_E2E_PORT = '4226'
npx playwright test tests/e2e/spell-calculator.spec.ts tests/e2e/play-creatures.spec.ts --output="$env:TEMP/vagabond-mechanical-audit" --workers=2
npx playwright test tests/e2e/session-play.spec.ts -g 'Forma Selvagem|Metamorfose|Marca do Caçador|Fúria|Concentração|Resistência Dracônica|redução infernal|Sopro do Dragão' --output="$env:TEMP/vagabond-mechanical-audit-session" --workers=2
```

A cobertura individual é baseada em inspeção de regras e código, com execução de cenários transversais. Cláusulas que dependem do alvo, decisões do mestre, transferências entre fichas e todas as combinações possíveis de modificadores permanecem fora da evidência de navegador. As divergências documentadas foram verificadas nas fontes locais. Um resultado de teste positivo confirma o comportamento esperado pelo teste, inclusive o preparo sem débito de Mana. A interpretação desse fluxo está na lista de decisões do proprietário.
## Reprodução dirigida dos dois erros P0 do Pistoleiro

Abri fichas de Pistoleiro com uma Pistola empunhada, em PT, nos níveis 1, 2, 4, 6, 8 e 10. A classe e o nível retornados pela derivação corresponderam ao cenário. O navegador mostrou

| Nível | Etiqueta em Ataques | Regra local relevante |
|---:|---|---|
| 1 | Nenhuma etiqueta extra | Remédio Amargo e Fibra ainda indisponíveis. |
| 2 | Crítico de Pontaria · +1 dado | Remédio Amargo exige margem 10 e provoca Vulnerável e ataque em linha. |
| 4 | Crítico de Pontaria · +1 dado | Margem 10. Fibra concede explosão de crítico à distância e +1 de dano fixo. |
| 6 | Crítico de Pontaria · +2 dados · Dados Explosivos | Margem 9. Fibra ainda concede +1 de dano fixo. |
| 8 | Crítico de Pontaria · +2 dados · Dados Explosivos | Margem 9. Fibra passa a +2 de dano fixo. |
| 10 | Crítico de Pontaria · +3 dados · Dados Explosivos | Margem 8. Fibra permanece em +2 de dano fixo. |

A interface renderiza a unidade errada para Remédio Amargo e passa a indicar a explosão no nível 6. A reprodução verifica o que o jogador vê. A aplicação de Vulnerável e a linha de alvos seguem a resolução da mesa. [GearSheet](../../../apps/web/src/sheet/GearSheet.tsx#L458) · [Trecho da referência](../../../packages/rulebook/src/class-reference.json#L699).
