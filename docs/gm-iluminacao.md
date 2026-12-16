# Iluminação da Mesa do Mestre

Abra **Mapa → Diorama** em uma grade quadrada com cenário da mesa. Abra **Ambiente** na barra do mapa ou **Ferramentas do mapa** no celular. Escolha Luz plena, Luz limitada ou Escuridão total. A opção **Luz** controla os efeitos visuais. A **Cobertura de luz** mostra a classificação de cada quadrado para o mestre. Favor, Impedimento, combustível, duração e efeitos de magia continuam a critério da mesa.

## Janelas, lampiões e velas

Em **Janelas → Automática**, a luz do dia entra pelas aberturas de ambientes fechados. À noite, essas vidraças ficam escuras. Nas ruas, algumas casas têm janelas acesas e outras ficam apagadas. A variação é reproduzível. Use **Acesas** ou **Apagadas** para definir o conjunto.

Para mudar um prédio, uma seção de parede ou um lampião, selecione **Inspecionar mapa**, clique no elemento e abra **Fontes de luz → Brilho decorativo**. O brilho local ilumina a pintura e as superfícies próximas sem mudar a classificação dos quadrados. Uma fonte manual no elemento permite ao mestre definir a cobertura. Ao remover essa fonte, a decoração volta ao estado configurado.

A vela do altar é uma fonte independente. Selecione o altar em **Inspecionar mapa → Fontes de luz** para apagar ou acender a vela. Mesmo na escuridão total, ela ilumina até o alcance Imediato (5 pés ou 2 m), assim como uma vela carregada. Tochas básicas alcançam Próximo (30 pés). A penumbra fica a critério do mestre.

Para usar o farol, inspecione a torre ou a lente e escolha **Configurar feixe fixo do farol**. Selecione o alcance, a direção e a forma do feixe. Clique em **Acender**. A direção escolhida permanece fixa.

## Luz portátil e luz mágica

- Inspecione uma criatura para adicionar, acender, apagar ou remover uma fonte portátil. Na geração de encontros em escuridão total, alguns grupos recebem uma tocha ou uma lanterna conforme os sentidos, o equipamento e a iluminação disponível. O mestre pode alterar essa sugestão.
- Para uma luz mágica, clique na lâmpada **Fonte de luz** na barra de ferramentas. Clique no terreno para marcar um local ou clique em um elemento para vincular a luz. Use **Vincular a** para ajustar o destino, inclusive em quadrados com vários elementos.
- Escolha **Orbe mágico**, **Chama** ou **Sem representação visual**. Defina a cor e o alcance **Imediato**, **Próximo** ou **Personalizado** em quadrados. A última opção aceita frações. Confira **Fonte acesa** e clique em **Criar luz**.
- Para mover, apagar ou remover a luz, abra **Fonte de luz** e escolha a fonte na lista. Clique no novo destino ou use **Vincular a**, depois **Salvar luz**. Uma luz vinculada acompanha o movimento, a orientação e a elevação do marcador.

## Liga Ruinosa

A exploração e o combate abrem em **Diorama**. Use **Tática** para voltar à grade plana. A aba guarda essa escolha durante a sessão. Ajuste **Luz ambiente** e, quando houver equipamento adequado, **Luzes do grupo**. Esses ajustes de visualização preservam o estado salvo da aventura.

Ao mover uma miniatura para a esquerda ou direita, ela se vira nessa direção. Criaturas com imagens de frente e de costas também acompanham movimentos para o norte e o sul. As demais mantêm o último lado. A indicação textual continua disponível e o giro manual permite orientar o portador de uma lanterna. Só o giro manual rotaciona os quadrados ocupados.

## Revisão offline

Após `npm run build`, execute `node scripts/player-art/emission-review.mjs`. O navegador instala a mesa local, desconecta a rede e renderiza a mesa e a apresentação com os mesmos dados públicos. Para cada caso, compara os pixels do piso e das fontes apagadas, acesas sozinhas e com uma segunda tocha. O relatório fica em `test-results-art/emission/audit.json`.

A revisão de ambientes usa `scripts/player-art/environment-review.mjs` com `GM_COHERENCE=1` e `GM_BOUNDARIES=1`. O caso `jungle` aplica o perfil **Selva** a uma clareira. Os objetos além do mapa são apenas decoração. O terreno, as entradas e a área jogável continuam definidos pela grade original.
