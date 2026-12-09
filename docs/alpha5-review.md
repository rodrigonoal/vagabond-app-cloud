# Revisão do Vagabond para Alpha 5

## Fonte e estado

Esta auditoria usa o PDF interativo do *Core Rulebook v3 Alpha 5* fornecido pelo usuário. O documento tem 222 páginas físicas e os metadados registram a exportação em 6 de dezembro de 2026. As citações abaixo usam a numeração impressa, que começa quatro páginas depois do início do PDF. O catálogo, a ficha e as integrações descritas abaixo adotam o Alpha 5. Os IDs existentes são preservados.

## Evidências da auditoria

| Área | Diferença confirmada no Alpha 5 | Onde conferir no app |
|---|---|---|
| Concentração e estados | A Concentração se encerra quando o personagem sofre dano em uma resistência que falhou por pelo menos 5. Em Fúria, as únicas ações são Atacar, Saltar e Correr. Pp. 10–11. | Guia, glossário, estados na Ficha e Mesa |
| Combate | O critério de Moral considera PV abaixo da metade. A ação Saltar perde a regra do salto vertical. Vários detalhes de agarrar e cavalgar foram reescritos. Pp. 12–14. | Guia, Referência do Mestre e ferramenta de Moral |
| Criação e avanço | O Orc ganha uma escolha entre Brutamontes e Mula de Carga. A substituição de habilidades redundantes passa a usar uma habilidade elegível do mesmo tipo. Pp. 20 e 26–27. | Escolhas iniciais, redundâncias, derivação e validação de fichas |
| Classes | Potência do Alquimista modifica a rolagem como um todo. Audácia e a habilidade de Dançarina equivalente passam a exigir um crítico. A progressão de Metamorfose do Druida chega a 12 DV no nível 10. Bárbaro, Pistoleiro, Pugilista, Ladino, Vanguarda e Mago também têm mudanças. Pp. 29–63. | Catálogo, tabelas, progressão em PT-BR e EN, referências de criaturas |
| Talentos | Há talentos novos e talentos sem definição no Alpha 5. Mudaram também requisitos e efeitos de talentos como Familiar, Aparada Perfeita e Protetor. Pp. 65–73. | Catálogo, escolhas e fichas existentes |
| Magia | Entram Doom, Hand e Missile. Metamorfose, Sono e outros efeitos têm alterações de alvo, duração ou amplificação. Preparar e disparar feitiços por uma arma exige revisão da descrição da entrega. Pp. 91–98. | Catálogo bilíngue, Guia, calculadora e mapa |
| Equipamento, alquimia e Mestre | Há alterações em pacotes e equipamentos, efeitos alquímicos, relíquias, perfis do bestiário e apêndices. A comparação por página localiza as áreas que ainda precisam de conferência mecânica item por item. | Inventário, Loja, Alquimia, Bestiário e tabelas de Mestre |
| Distâncias | A equivalência de 5 pés a 2 metros por quadrado se mantém. P. 13. | Conversão métrica, grade e diagramas |

O apêndice de exemplos ainda menciona talentos como Interceptor e Mage Slayer, que perderam suas entradas no catálogo. O app não reproduz esses exemplos. O apêndice, por si só, não fornece uma regra jogável para esses talentos.

## Catálogo, Mesa e compatibilidade

- O catálogo oficial cobre 18 classes, 106 talentos e 60 feitiços. Dominação, Exaltar, Gancho de Contra-ataque, Discreto, Anjo da Guarda, Cadáver Explosivo, Interceptador e Martelo dos Feiticeiros seguem disponíveis como homebrew. Disfarce conserva seu ID e usa o nome inglês Disguise.
- A Mesa aplica a progressão de Selvageria, reconhece Mana já gasta para ampliar o limite de DV, reduz Frio, Fogo e Choque pelo valor total de Tempestade Interior e soma Mestre do Escudo ao resultado de Defesa. Imbuir usa um alvo acertado. A calculadora usa os custos de Amplificação atualizados.
- Doador de Vida e Reviver preservam a inconsistência sobre 5 de Fadiga. Hidrocinese sinaliza a inconsistência sobre a duração da água. Graça Divina mantém a menção a Exaltar e aplica automaticamente apenas a Bênção. O mestre pode usar a versão homebrew de Exaltar para resolver a menção do livro.
- O fluxo guiado de Projéteis Arcanos trata um alvo. Ações livres permitem ao mestre distribuir os projéteis entre vários alvos. O catálogo descreve efeitos narrativos e habilidades sem uma automação correspondente na Mesa.
- Fichas Alpha 4 continuam legíveis e são calculadas pelas regras novas. Fichas com escolhas que ficaram inelegíveis podem ser abertas para revisão na criação. As edições de registros antigos conservam a chave de versão gravada para respeitar a validação de concorrência da biblioteca. Novas fichas e exportações da ficha usam Alpha 5.

## Interface local

O teste em Chromium cobriu os nove tamanhos solicitados e uma janela móvel em paisagem. Na Ficha não houve rolagem horizontal. O menu devolveu o foco ao botão ao fechar com Escape. Em 320 × 640, o menu administrativo aberto ocupou 334 px em português, sem grupos de jogador, mestre e conta. A página atrás do cabeçalho rolou com o menu aberto. O topo também não oferece controle de tema, e o nome provisório do personagem fica truncado em 320 px. As capturas usam contas simuladas e estão na pasta local `test-results-alpha5-design`.

## Permissões e dados existentes

- Hoje a permissão de consultar todos os heróis também libera as ferramentas da Mesa. O novo modelo pede um privilégio próprio para GM e preserva o acesso administrativo separado ao diretório. A autorização de mesa, sessões e encontros precisa continuar passando pela participação na campanha.
- O vínculo de um herói com campanha hoje guarda um resumo. A revisão precisa conceder e revogar a leitura da ficha original para mestres autorizados. A concessão deve ser somente leitura. O acesso administrativo geral não concede, por si só, permissão para vincular a ficha à campanha.
- A API publica alguns catálogos de mestre junto aos catálogos de jogador. A revisão precisa restringir as consultas exclusivas e a busca geral, além de ajustar a navegação.
- A aplicação e o banco hoje recusam uma ficha de outra versão de regras. Trocar apenas o identificador da edição bloquearia fichas salvas. A transição precisa manter os registros originais, recalcular fichas ainda legais e pedir ao jogador que revise escolhas que ficaram inválidas, com validação e salvamento explícitos.

## Decisões confirmadas

- **Fúria** segue o Alpha 5 com a redação em português aprovada pelo usuário.
- **Força Bruta** concede uma escolha ao Orc entre Brutamontes e Burro de Carga. A concessão dispensa os pré-requisitos de ambas as opções.
- **Exclusão na Mesa** depende da autoria. Cada mestre pode excluir apenas as sessões e encontros que criou.
- **Atualização de fichas** conserva IDs de talentos e feitiços que continuam na edição. Uma ficha importada com escolhas removidas abre em criação para que o usuário escolha as substituições.
- **Lixeira** mantém a restauração administrativa de heróis de terceiros.

## Decisões aguardadas

- Como conceder o acesso de mestre a uma conta.
- Se a revogação de leitura da ficha preserva cópias já salvas na Mesa.
- Como aplicar a regra de exclusão a sessões e encontros antigos sem autoria registrada.
