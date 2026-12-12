# Auditoria mecânica de itens e equipamento

Auditoria de leitura do Vagabond Codex em full-stack-preview, com regras do *Vagabond Core Rulebook v3 Alpha 5 [Interactive PDF]* local e catálogo da aplicação em português e inglês. As páginas usam a numeração impressa. Regras bilíngues preservam o texto disponível no catálogo. Nos objetos que só têm uma linha de tabela, a descrição completa consiste em preço, espaços e campos publicados. As caixas de aprovação estão em aberto.

- [Relatório de implementação](implementation.md) registra as mudanças aplicadas separadamente da investigação original.
- [Decisões para aprovação](owner-review.md) reúne correções confirmadas e melhorias opcionais com critérios de aceite.
- [Cobertura mestra](coverage.md) localiza cada um dos 567 registros com situação e decisão.
- [Fluxos e evidências](workflows.md) acompanha inventário, ataques, fabricação, cargas e efeitos. Inclui as verificações executadas.
- [Equipamento](equipamento.md) descreve as 344 entradas, incluindo 41 armas de tabela, das quais três são escudos, três armaduras e 10 registros de munição ou contêiner. O garrote tem uma linha adicional sem perfil de arma de jogador.
- [Alquimia](alquimia.md) descreve as 86 entradas nas categorias de ácido, óleo, veneno, poção e utilitários, incluindo explosivos, arremessáveis e demais consumíveis.
- [Relíquias](reliquias.md) e [poderes](poderes.md) descrevem 56 Relíquias nomeadas e 65 poderes de tabela. Os Graus pertencem ao verbete do poder correspondente.
- [Variantes](variantes.md) cobre sete propriedades de arma, nove metais, 37 pacotes iniciais, perfis derivados, seis casos editoriais e tabelas de variantes.
- [Feitiços e entregas](feitiços.md) confirma presença dos 60 feitiços na auditoria anterior, examina as nove entregas e os demais eixos de variação e documenta a lacuna de Míssil Mágico.

## Reconciliação de origem

| Verificação | Evidência |
|---|---|
| Equipamento e Alquimia | itemCatalog tem 430 IDs distintos (344 + 86). Os testes independentes comparam em ambos os sentidos os catálogos com as linhas de Alpha 5, incluindo características das armas, preços, ocupação e cláusulas da Alquimia. As divergências editoriais de vela e óleo estão nos verbetes, com os registros separados. |
| Relíquias nomeadas | Extraí do PDF os títulos que antecedem a marca editorial RELIC nas pp. 102–108 e comparei os nomes originais em ambos os sentidos. Os 56 coincidem exatamente. Grimório tem uma identidade adicional no catálogo de equipamento por disponibilidade e preço. |
| Poderes | As 101 linhas de preço nas pp. 100–102 foram atribuídas aos 65 poderes do catálogo em ambos os sentidos. Os valores foram comparados por Grau. As linhas de Graus foram reunidas no poder correspondente tal como na aplicação, inclusive as famílias que reutilizam nomes, como Niche em Bane e Protection, e os casos de preço especial ou por unidade. |
| Variações | Tabelas da Referência têm 22 cartas, oito opções do Orbe, oito faixas de valor de Pergaminho de feitiço e 18 efeitos que cobrem o d66 da Varinha. As duas variantes do Pergaminho de proteção estão no verbete e a Poção de Metamorfose tem 36 resultados. Pacotes remetem aos mesmos IDs de carga. |
| Feitiços | Os 60 IDs são idênticos no catálogo PT, no EN, nos verbetes e na tabela mestra anteriores. A conferência inclui Dano base, Duração, Crítico, Amplificação, aliases, fontes e os caminhos específicos descritos no documento. |

O escopo usa os catálogos suportados e as rotas presentes na ficha. Perfis específicos de inimigos, conversões de cenário, itens personalizados criados pela mesa e efeitos sobre terceiros ficam sob as regras e ferramentas genéricas identificadas em cada verbete. Consultas na Referência contam como suporte textual. Onde a fonte deixa a decisão aberta, a auditoria conserva a decisão da mesa.

Nenhuma alteração de código, regras, traduções, UI ou catálogos foi feita nesta auditoria. As alterações da implementação anterior já estavam presentes na árvore de trabalho examinada.
