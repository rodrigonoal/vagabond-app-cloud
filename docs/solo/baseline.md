# Mesa Solo — baseline e decisões de adaptação

Baseline registrada antes da implementação no commit 0b5d67c, com Node.js 24.23.0 e Chromium.

| Área | Verificação funcional e visual |
| --- | --- |
| Ficha | Abriu Novo Personagem com uma região principal visível. |
| Guia | Abriu o Guia do Jogador com uma região principal visível. |
| Referência | Abriu o Bestiário de Metamorfose com uma região principal visível. |
| Mesa do Mestre | Abriu a Mesa com uma sessão administrativa simulada. |

As oito capturas e as medições ficam em test-results-solo-visual-baseline, com larguras de 1440 e 390 px, sem rolagem horizontal nas quatro rotas. A suíte Vitest executou 3.305 testes em 32 arquivos. O build Vite inicial gerou 44,81 kB gzip no ponto de entrada e 351,48 kB gzip no módulo App. A rodada Playwright completa da baseline foi iniciada antes de editar o código.

A auditoria identificou a navegação por hash em App, o carregamento sob demanda da Mesa, o contexto PT/EN e os estilos globais já compartilhados. O contrato de backups pertence a @vagabond/domain/backup. A ficha local mantém versões legadas próprias. A Mesa e a biblioteca na nuvem têm contratos e chaves distintos. Nenhuma dessas chaves é usada pela persistência de campanhas Solo.

A edição ativa é Vagabond Core Rulebook v3 Alpha 4, catálogo alpha4.1. A ficha existente continua responsável por recursos, inventário, perícias, progressão e combate. A Mesa Solo consulta a ficha e aceita registros confirmados de resultados. A resolução e a aplicação de efeitos na ficha usam a interface habitual.

## Fontes e adaptação

O PDF fornecido, The Five Kingdoms of the Icemark v1.4, tem numeração física igual à impressa nas páginas consultadas. Os catálogos Solo usam situações e mapas originais. Cada procedimento aponta para o princípio de organização correspondente no livro.

| Procedimento de referência | Leitura no PDF | Decisão de implementação |
| --- | --- | --- |
| Inicialização e assentamentos | pp. 88–90 e 120–122 | Começar em um assentamento com um contato. Um resultado configura um local original e as ações disponíveis, sem importar mapas, nomes ou listas do livro. |
| Ciclo da campanha e viagem | pp. 94–99 | Registrar localização, decisão, dados e consequência antes de confirmar. Usar dia de quatro Jornadas de seis horas, Cena de dez minutos e distância pela Velocidade do navegador. Um hex equivalente cobre seis unidades de viagem. Terreno perigoso reduz o avanço à metade. |
| Sites e eventos | pp. 103–105, 272–317, T12–T16 (pp. 444–456) | Contexto determina quais ações e situações originais podem surgir. Um evento pendente continua aberto até confirmação. |
| NPCs e encontros | T2–T5 (pp. 426–435) | Separar atitude e composição do encontro. Usar os perfis existentes de Vagabond e deixar reação, combate e retirada para o jogador. A composição sugerida usa o tamanho da companhia sem mínimos importados. |
| Exploração de dungeons | pp. 166–176, T31–T50 (pp. 478–522) | Revelar salas em sequência com saídas e marcos registrados. O catálogo inicial usa três salas por local de missão. Os pontos agudos da exploração custam Cenas de Vagabond. |
| Missões e continuidade | pp. 84, 130, 228–267 | Definir objetivo concreto, condição de êxito e retorno ao contato. Registrar recompensa proposta e reputação local em sucesso ou fracasso. A reputação é um marcador Solo sem bônus mecânico para personagens. |

Percentuais, Success Levels, Mastery Points, estatísticas, economia, descanso e fadiga de Icemark são incompatíveis com o objetivo. Esses elementos permanecem fora da adaptação. A seleção de perícia e a resolução de efeitos continuam nas regras de Vagabond. O cálculo de distância usa o ritmo normal como ponto de partida. Ritmos e efeitos especiais podem ser registrados como ações livres.

## Uso local

Abra /#solo no servidor habitual do app. Crie uma campanha, vincule a ficha local ou adicione um backup de Vagabond na Companhia. Em Jogar, revele o assentamento, obtenha uma missão e escolha um navegador antes de viajar. O mapa mostra conexões, salas abertas e locais visitados. Missões e Diário guardam desfechos e consequências. O menu com o nome da campanha permite exportar, duplicar, arquivar e reabrir campanhas.

A biblioteca usa uma chave própria de armazenamento. Campanhas guardam referências a fichas, incluindo a identidade da ficha local, e os arquivos importados são compartilhados entre campanhas que os referenciam. Uma ficha local substituída precisa ser vinculada novamente. Um backup importado é uma fonte de consulta. Ajuste PV, Mana, Sorte, Fadiga, itens e recompensas pela Ficha a partir das consequências apresentadas.

O jogador pode registrar um d6 físico ou iniciar uma rolagem digital. O histórico rejeita uma segunda rolagem para o mesmo procedimento. Resultados de testes, decisões e consequências ficam separados até a confirmação. O jogo local funciona sem rede depois de carregar a aplicação. A abertura de uma nova sessão exige que o navegador ainda consiga carregar os arquivos do app, pelo cache ou por um servidor local.

O catálogo inicial tem três modelos de missão e dungeons de três salas. A Mesa permite resolver outros casos como ações livres. O modo Solo mantém as regras de combate, inventário, progressão e recuperação da Ficha de Vagabond.

Para desativar a Mesa por completo, defina VITE_SOLO_ENABLED=false durante a compilação. O build exclui os módulos Solo e usa a Ficha como rota padrão.


## Verificação do ciclo completo

- O build e a checagem de tipos passaram. A suíte Vitest executou 3.312 testes em 34 arquivos. Os testes Solo incluem simulações com dados produzidos por sementes distintas, prontidão de viagem, descanso, retração de encontro e retomada em locais já registrados.
- A suíte Playwright completa executou 159 cenários. Passaram 137 e dois foram pulados. Os identificadores das 20 falhas são os mesmos da baseline de 157 cenários. Os dois cenários Solo também passaram em uma execução dedicada, incluindo a resolução do ciclo já carregado sem rede e a recuperação de procedimentos após recarregar ou importar.
- A comparação de desenvolvimento com a baseline teve sete capturas idênticas e uma variação de rasterização no resumo da ficha desktop. Na comparação controlada dos builds com Solo ativado e desativado, as oito capturas da Ficha, do Guia, do Bestiário e da Mesa do Mestre foram idênticas em 1440 e 390 px.
- O navegador solicitou os módulos Solo somente ao abrir sua rota. O ponto de entrada final mede 44,82 kB gzip e App mede 351,66 kB gzip. O pacote Solo mede 15,91 kB gzip e seu estilo 1,09 kB gzip. O build desativado excluiu ambos, e /#solo abriu a Ficha normalmente nesse build.

