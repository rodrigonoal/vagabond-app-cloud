# Sorteador de cartas e fluxo de Conjuração

## Cartas

O catálogo identifica o baralho comum, o marcado e o de tarô por ID. Como equipamentos comuns, os baralhos ficam disponíveis ao sorteador enquanto estão na carga. As cópias são identificadas pela linha do inventário e pelo número de cópia. O baralho comum e o marcado têm 52 cartas. O tarô completo tem 78 cartas e o modo Arcanos Maiores tem 22.

O embaralhamento usa Fisher–Yates com rejeição no intervalo de números aleatórios fornecido por Web Crypto. A ficha guarda a ordem, a posição da próxima carta e o tamanho do último sorteio. Assim cada carta aparece no máximo uma vez por pilha, e tanto o último resultado quanto o histórico mantêm a ordem original. Cada cópia e cada configuração do tarô têm estado próprio. Retirar o baralho da carga, navegar e alternar o modo da ficha preservam a pilha. Embaralhar recolhe as cartas e limpa o histórico da pilha selecionada imediatamente.

O sorteador compartilha o visual, o posicionamento e o descarte mútuo dos utilitários flutuantes. Os resultados de cartas são dados da ficha, com a persistência já usada pelo personagem. A infraestrutura de compartilhamento de dados aceita uma configuração de dados e recibos de rolagem. O sorteio de cartas usa o armazenamento de personagens existente e segue como ferramenta manual.

## Conjuração

A escolha de feitiço e entrega mantém dois cliques para as opções visíveis. A calculadora mostra as dimensões resultantes e o preço do próximo passo no próprio controle. A página 91 do *Vagabond Core Rulebook v3 Alpha 5* estabelece o custo separado de +1 Mana por dado adicional. Toque tem custo de entrega zero. Remota também tem custo inicial zero e cobra separadamente por alvo adicional. A Linha dobra o custo da entrega a cada ampliação de largura ou altura. Os controles consultam o mesmo estimador que calcula o total, os descontos, o limite e o que cabe no saldo.

As descrições e os diagramas ficam junto aos respectivos seletores. Os diagramas mostram a entrega base. As medidas da configuração aparecem ao lado deles e nos controles. O saldo inicial e o limite ficam no topo. No rodapé ficam total, saldo restante e ação de Conjurar. O painel de resolução usa a mesma superfície, e Voltar recupera a configuração mesmo após uma rolagem. Configurar, voltar ou rolar novamente preservam os recursos. Confirmar registra uma única vez o pagamento escolhido e as consequências aplicáveis. A mesa continua decidindo sucesso e falha.

O rolador de Conjuração começa com a perícia aplicável e um d20. Vantagem, Desvantagem e resolução manual ficam acessíveis. Quantidades, outros dados e explosões ficam em Personalizar dados. A resolução preserva recibos digitais, resultados individuais e o total do Teste quando o d20 recebe Vantagem ou Desvantagem. O rolador flutuante continua com seus controles habituais. A auditoria encontrou os demais usos em ataques, Forma Selvagem e Mesa do Mestre abrindo o rolador flutuante com configuração inicial ou usando o componente de resultados. A Conjuração era o fluxo com uma instância incorporada do rolador sobre a calculadora.

A comparação de configuração usa a captura da seleção direta aprovada anteriormente, com Combustão e Remota. A comparação de resolução usa Congelar e Cone nos dois lados. O fluxo comum continua com as ações Conjurar, Rolar dados ou Resolver sem rolar, indicar o desfecho e confirmar. A resolução passou de duas superfícies empilhadas para uma superfície com Voltar. [Antes e depois](conjuracao.webp) · [Ferramentas no celular](ferramentas-responsivas.webp)

## Verificação

O build de produção passou. A suíte de unidade e integração passou com 3.684 testes. A execução ampla no Chromium passou com 34 cenários. Uma segunda execução de regressão da Conjuração e da ficha passou com 16 cenários, incluindo resolução e cancelamento em inglês. Os testes cobrem 320 e 1.440 px, com capturas também em 768 px.
