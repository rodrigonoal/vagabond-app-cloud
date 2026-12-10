# Revisão do Vagabond para Alpha 5

## Fonte e estado

Esta auditoria usa o PDF interativo do *Core Rulebook v3 Alpha 5* fornecido pelo usuário. O documento tem 222 páginas físicas e os metadados registram a exportação em 6 de dezembro de 2026. As citações abaixo usam a numeração impressa, que começa quatro páginas depois do início do PDF. O catálogo, a ficha e as integrações descritas abaixo adotam o Alpha 5. Os IDs existentes são preservados.

## Evidências da auditoria

| Área | Diferença confirmada no Alpha 5 | Onde conferir no app |
|---|---|---|
| Concentração e estados | A Concentração se encerra quando o personagem sofre dano em uma resistência que falhou por pelo menos 5. Em Fúria, as únicas ações são Atacar, Saltar e Correr. Pp. 10–11. | Guia, glossário, estados na Ficha e Mesa. Em Jogar, estados derivados aparecem junto da origem, estados impeditivos encerram a Concentração registrada e imunidades completas retiram opções do seletor. Exceções situacionais continuam sendo decididas em jogo. |
| Combate | O critério de Moral considera PV abaixo da metade. A ação Saltar perde a regra do salto vertical. Vários detalhes de agarrar e cavalgar foram reescritos. Pp. 12–14. | Guia, Referência do Mestre e ferramenta de Moral |
| Criação e avanço | O Orc ganha uma escolha entre Brutamontes e Mula de Carga. A substituição de habilidades redundantes passa a usar uma habilidade elegível do mesmo tipo. Pp. 20 e 26–27. | Escolhas iniciais, redundâncias, derivação e validação de fichas |
| Classes | Potência do Alquimista modifica a rolagem como um todo. Audácia e a habilidade de Dançarina equivalente passam a exigir um crítico. A progressão de Metamorfose do Druida chega a 12 DV no nível 10. Bárbaro, Pistoleiro, Pugilista, Ladino, Vanguarda e Mago também têm mudanças. Pp. 29–63. | Catálogo, tabelas, progressão em PT-BR e EN, referências de criaturas |
| Talentos | Há talentos novos e talentos sem definição no Alpha 5. Mudaram também requisitos e efeitos de talentos como Familiar, Aparada Perfeita e Protetor. Pp. 65–73. | Catálogo, escolhas e fichas existentes |
| Magia | Entram Doom, Hand e Missile. Metamorfose, Sono e outros efeitos têm alterações de alvo, duração ou amplificação. Preparar e disparar feitiços por uma arma exige revisão da descrição da entrega. Pp. 91–98. | Catálogo bilíngue, Guia, calculadora e mapa |
| Equipamento, alquimia e Mestre | A prata ignora Imunidade dos tipos indicados. A bigorna tem preço de 2 ouros e fica fora da carga de aventura. A edição altera consumíveis e perfis e acrescenta 15 relíquias ao catálogo. Pp. 74–89, 99–181 e 192. | Inventário, Loja, Alquimia, Bestiário, busca de relíquias e Guia do Mestre |
| Distâncias | A equivalência de 5 pés a 2 metros por quadrado se mantém. P. 13. | Conversão métrica, grade e diagramas |

O apêndice de exemplos ainda menciona talentos como Interceptor e Mage Slayer, que perderam suas entradas no catálogo. O app não reproduz esses exemplos. O apêndice, por si só, não fornece uma regra jogável para esses talentos.

## Catálogo, Mesa e compatibilidade

- O catálogo oficial cobre 18 classes, 106 talentos e 60 feitiços. O catálogo homebrew é limitado a Instinto Natural e Cadáver Explosivo. O Arlequim e as 14 ancestralidades adicionais têm o selo Spellbook Preview. A importação de fichas antigas limpa escolhas descontinuadas e sinaliza as vagas para revisão. Disfarce conserva seu ID e usa o nome inglês Disguise.
- A Mesa aplica a progressão de Selvageria, reconhece Mana já gasta para ampliar o limite de DV, reduz Frio, Fogo e Choque pelo valor total de Tempestade Interior e soma Mestre do Escudo ao resultado de Defesa. Imbuir usa um alvo acertado. A calculadora usa os custos de Amplificação atualizados.
- Doador de Vida e Reviver preservam a inconsistência sobre 5 de Fadiga. Hidrocinese sinaliza a inconsistência sobre a duração da água. Graça Divina mantém a menção a Exaltar e aplica automaticamente apenas a Bênção. A referência registra que o Alpha 5 não define Exaltar.
- O fluxo guiado de Míssil Mágico trata um alvo. Ações livres permitem ao mestre distribuir os projéteis entre vários alvos. O catálogo descreve efeitos narrativos e habilidades sem uma automação correspondente na Mesa.
- Fichas Alpha 4 continuam legíveis e são calculadas pelas regras novas. Fichas com escolhas que ficaram inelegíveis podem ser abertas para revisão na criação. As edições de registros antigos conservam a chave de versão gravada para respeitar a validação de concorrência da biblioteca. Novas fichas e exportações da ficha usam Alpha 5.

## Cobertura da conferência local

A comparação com a extração do Alpha 4 ajudou a localizar mudanças de edição. A validação usou os valores, as listas e o texto do Alpha 5. As páginas de créditos, os exemplos de construção e as fichas impressas servem de referência para os testes, quando trazem dados aplicáveis.

| Páginas | Cobertura na aplicação | Pontos que a mesa resolve |
|---|---|---|
| 5–11, 20–22 | Dados, críticos, Vantagem e Desvantagem, Sorte, defesas, PV, carga, Fadiga, treino e textos bilíngues de estados. A ficha calcula dificuldades e recursos. A Mesa aplica estados e registra defesas em ações assistidas. | Precedência de fontes, quais efeitos pedem resistência, tipo de dano de um golpe descrito na hora e efeitos que dependem de várias fontes. |
| 12–19 | Ordem por grupo, ações, alcance, terreno, tamanho, passagem por espaços, viagem, exploração, descanso e atividades. A grade, os relógios, a ferramenta de Moral e as tabelas auxiliam o mestre. Saltar usa até metade da Velocidade na horizontal. Moral usa PV estritamente abaixo da metade, enquanto a mudança de zona de um inimigo de linha intermediária usa metade ou menos. | Agarrar, concluir um turno em espaço ocupado em Fase, cavalgar, retirar-se e adjudicar armadilhas. O deslocamento assistido ajuda a medir, e a Mesa aceita ajustes manuais. |
| 23–73 | Sete ancestralidades, 18 classes oficiais, 106 talentos oficiais, requisitos, redundância e escolhas. A ficha deriva os bônus que alteram estatísticas, ataques, recursos e escolhas. | O livro não fixa nível máximo; a progressão guiada da ficha cobre níveis 1–10. Habilidades que dependem de narrativa, intenção ou confirmação no turno continuam descritas na ficha. |
| 74–89 | Pacotes, preços, espaços, armas e armaduras, inventário, metais, 86 variantes alquímicas e 32 fórmulas iniciais por preço. A ficha usa o perfil do frasco de vidro como referência para ataque alquímico. O catálogo descreve separadamente os efeitos dos óleos. | Aplicação, duração e consumo de itens, reparo ou corrosão de armadura e interações específicas de Prateado. A prata só impõe Fraqueza quando o alvo tem essa regra. |
| 90–98 | 60 feitiços oficiais, nove entregas, custos, amplificações, Glifo, Imbuir, Concentração e criaturas controladas. A calculadora resolve custo e alcance. A Mesa oferece resolução guiada para efeitos com dados suficientes. | Distribuição de projéteis entre vários alvos, terreno criado por magia, duração narrativa e pagamento recorrente a cada turno quando aplicável. |
| 99–108 | Referência bilíngue a 56 relíquias, 65 grupos de poderes e tabelas de Baralho, Orbe, pergaminhos e Varinha das Maravilhas. | Vínculos, rituais, maldições, combinação, cargas e efeitos de cada relíquia. |
| 109–181 | 306 perfis no Bestiário do Mestre, com dados compartilhados no Bestiário do Jogador conforme a elegibilidade. Cruzamos identidade, página, nível de ameaça, DV/PV, Armadura, Moral, Velocidade e zona onde o perfil fornece esses valores. A Mesa usa as fichas para alcance e sugestões de resolução. A revisão atualiza Fênix, Fada, Ceifador e a paginação de três outros perfis. | Habilidades reativas e exceções impressas ao lado das ações, como o Renascimento Ígneo da Fênix. O Ceifador usa metade dos PV de quem o invocou, indicada no perfil para preenchimento pelo mestre. |
| 182–206 | Tabelas e procedimentos de aventura, rolagens da Liga Ruinosa, Vantagem/Desvantagem em adjudicação, lacaios e orientações de conversão. A p. 192 agora está no Guia do Mestre em ambos os idiomas. | Em combate entre heróis, o defensor faz a resistência e um 1 no d20 conta como crítico do atacante, com margem ampliável. A Mesa oferece registro manual para esse fluxo. |
| 212–217 | Conferência cruzada dos quadros de recursos, inventário, mapa, tempo e estados na ficha impressa. | A ficha impressa apenas resume regras detalhadas nos capítulos. |

Na ficha **Jogar**, Fadiga ocupa espaços, impede Correr a partir de 3 (salvo Ira do Bárbaro) e zera os PV atuais e máximos em 5. A imunidade do Bárbaro a Amedrontado vale enquanto ele estiver Em Fúria. Determinação Divina do Revelador concede imunidades permanentes. A ficha aplica dependências entre estados e encerramento de Concentração, mas não rola dano de Em Chamas nem testes de Sufocando por conta própria; use os ajustes de PV e Fadiga para resolvê-los.

O filtro **Homebrew** oferece todo o conteúdo, só oficiais ou só homebrew em Talentos, Feitiços, Alquimia e nos bestiários do jogador e do mestre. Feitiços, Alquimia e os bestiários têm zero registros classificados como homebrew no catálogo atual. Os perfis de Icemark mantêm a atribuição à aventura publicada.

## Interface local

O teste em Chromium cobriu os nove tamanhos solicitados e uma janela móvel em paisagem. Na Ficha não houve rolagem horizontal. O menu devolveu o foco ao botão ao fechar com Escape. Em 320 × 640, o menu administrativo aberto ocupou 334 px em português, sem grupos de jogador, mestre e conta. A página atrás do cabeçalho rolou com o menu aberto. O topo também não oferece controle de tema, e o nome provisório do personagem fica truncado em 320 px. As capturas usam contas simuladas e estão na pasta local `test-results-alpha5-design`.

## Permissões e dados existentes

- A permissão de Mestre é independente do diretório administrativo. A migração concede o novo papel a quem já tinha acesso à Mesa pelo privilégio antigo. Para gerenciar o papel de uma conta registrada, use os comandos `grant-gm` e `revoke-gm` de `scripts/manage-accounts.ts`.
- Em **Heróis**, o menu **Mais ações** de cada ficha ativa própria oferece **Compartilhar ficha**. O proprietário escolhe pelo nome de usuário de uma conta de Mestre. O acesso permite consultar a ficha original, e o seletor da Mesa reúne fichas próprias e compartilhadas. A revogação bloqueia novas consultas e conserva as cópias já adicionadas à Mesa.
- A limpeza física diária ocorre às 4h no fuso de São Paulo. Ela remove fichas, sessões, encontros e rolagens sem autoria registrada e elimina registros na lixeira com mais de 24 horas. Rolagens também expiram 24 horas após sua criação. Uma conta desativada continua sendo um autor registrado. As exclusões da Mesa preservam dados por 24 horas na retenção do banco.
- A API publica alguns catálogos de mestre junto aos catálogos de jogador. A revisão precisa restringir as consultas exclusivas e a busca geral, além de ajustar a navegação.
- A aplicação e o banco hoje recusam uma ficha de outra versão de regras. Trocar apenas o identificador da edição bloquearia fichas salvas. A transição precisa manter os registros originais, recalcular fichas ainda legais e pedir ao jogador que revise escolhas que ficaram inválidas, com validação e salvamento explícitos.

## Decisões confirmadas

- **Fúria** segue o Alpha 5 com a redação em português aprovada pelo usuário.
- **Força Bruta** concede uma escolha ao Orc entre Brutamontes e Burro de Carga. A concessão dispensa os pré-requisitos de ambas as opções.
- **Exclusão na Mesa** depende da autoria. Cada mestre pode excluir apenas as sessões e encontros que criou.
- **Atualização de fichas** conserva IDs de talentos e feitiços que continuam na edição. Uma ficha importada com escolhas removidas abre em criação para que o usuário escolha as substituições.
- **Lixeira** mantém a restauração administrativa de heróis de terceiros.

As ambiguidades do Alpha 5 indicadas acima continuam registradas no catálogo e no guia.
