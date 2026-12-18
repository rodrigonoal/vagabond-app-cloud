# Acessos e continuidade dos ambientes

A auditoria de composição cobriu as 49 receitas em três tamanhos. Para cada receita usei a medida mínima e dois acréscimos em colunas e linhas, de 5 × 3 e 12 × 8. As sementes foram 7, 13, 19, 32, 42, 49, 64, 81, 97 e 106. Os testes em `tests/gm-continuity.test.ts` repetem essa matriz nas quatro receitas alteradas e verificam as aberturas e ocupações dos 72 ambientes nas sementes 32, 49 e 81.

## Comparação de composição

Capturas do mapa da Mesa em 65%, semente 32, grupo e adversários ativos, sem sobreposições táticas. Os pares mostram etapas de desenvolvimento do renderizador. A iluminação e o relevo também estavam em revisão durante a coleta.

| Local | Antes | Depois | Decisão |
|---|---|---|---|
| Rua nevada | ![Antes](snowStreet-before.jpg) | ![Depois](snowStreet-after.jpg) | Sacos e barris ocupam as laterais. O cliente chega pela frente e a carroça tem área de descarga. Os postes ficam junto à passagem. |
| Vila | ![Antes](village-before.jpg) | ![Depois](village-after.jpg) | Hortas nas laterais das casas liberam as portas. As casas afastadas acompanham os caminhos de terra. |
| Bairro rico | ![Antes](richDistrict-before.jpg) | ![Depois](richDistrict-after.jpg) | Jardins ladeiam o caminho da entrada principal. A continuação das fachadas respeita as ruas transversais. |
| Mercado | ![Antes](emberMarket-before.jpg) | ![Depois](emberMarket-after.jpg) | Bancas espaçadas, toldos deslocados e passagens livres em frente às mercadorias. |
| Floresta | ![Antes](forest-before.jpg) | ![Depois](forest-after.jpg) | Vegetação baixa perto do caminho e copas mais densas longe da zona jogável. |
| Gruta de gelo | ![Antes](iceCave-before.jpg) | ![Depois](iceCave-after.jpg) | Os afloramentos se agrupam pelas extremidades. Os corredores continuam abertos. |
| Travessia | ![Antes](crossing-before.jpg) | ![Depois](crossing-after.jpg) | A margem acompanha o curso de água além do mapa. A perda gradual de contraste preserva o sentido do fluxo. |

Na [primeira tentativa da rua](snowStreet-iteration.jpg), o segundo carrinho se sobrepunha visualmente à carroça em espaços curtos. Agora só aparece quando há profundidade. Os volumes soltos nos arredores deram lugar a fachadas, pinheiros e neve. O primeiro encontro do arquivo [northern-route.json](../expedition/northern-route.json) reflete a nova distribuição. Os outros três encontros foram preservados.

## Alcance e limites

- As fachadas, copas e formações distantes reutilizam as ilustrações do catálogo. Ficam fora das casas jogáveis, sem fichas, colisão ou alvos. Quando falta espaço para uma fachada, o terreno continua sem ela. Cavernas com corte contínuo de basalto dispensam a segunda fileira de rochas.
- A revisão das salas, interiores, templos e santuários manteve os acessos e conjuntos de mobiliário existentes. A taverna de referência permanece intacta. Nas famílias costeiras, estrada, campo, mata, ilhas e mar aberto, a continuidade usa as máscaras públicas de material e as aberturas atuais.
- Na estação, a regra de zoom distante ocultava a parte interna dos trilhos. A exceção em `gm.css` mantém tablado e trilhos visíveis. A comparação em `gm-public-diorama.spec.ts` mede a emenda externa em três escalas da Mesa e da janela dos jogadores.
- Continua visível a repetição de alguns modelos de casa e gelo. Nos bosques densos, o recorte de copas junto às figuras pode sugerir que os pés estão sobre o tronco. Uma abertura inundada pode compartilhar a água da câmara. A verificação geométrica não mede a legibilidade de toda silhueta.
