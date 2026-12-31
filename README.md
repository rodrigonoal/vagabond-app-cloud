# Vagabond Codex

Ficha digital, referência independente e Mesa do Mestre para **Vagabond**, de Taron Pounds. A fonte mecânica do produto é o *Vagabond Core Rulebook v3 Alpha 6*, com o material suplementar identificado nos catálogos e as decisões de mesa documentadas. A aplicação abre em português e tema claro. **PT / EN** troca o idioma da ficha, das referências e das exportações.

## Por onde começar

- **Criar e Editar** reúnem ancestralidade, classe, distribuição de atributos e treinos, escolhas de magia, equipamento e avanço de nível.
- **Jogar** reúne recursos, perícias, ataques, inventário, condições, criaturas, efeitos e Concentração. Use a Calculadora para revisar custos e resolver Conjurações com dados digitais ou resultado declarado.
- **Fabricar** aparece em **Jogar → Inventário → Equipamento** quando as ferramentas da carga e os materiais permitem fabricar ao menos um item de catálogo. Artesão Arcano pode contribuir com Mana. Na confirmação, declare a adequação das ferramentas ou da oficina e confira o custo da quantidade escolhida.
- **Imbuir** registra um preparo em Concentração. Vincule uma arma no preparo registrado e use **Acionar preparo** após o acerto. O acionamento usa o Teste do ataque. **Registrar preparo manual** permite registrar uma preparação já resolvida na mesa.
- **Ficha** e **Mesa** dão acesso direto ao jogo. **Biblioteca** reúne guias, referências e informações do aplicativo. A Mesa e os materiais do mestre dependem do acesso da conta. No celular, abra o menu para ver destinos, preferências e conta. Consulte os [padrões de navegação e medições](docs/navigation-ux/README.md).
- **Arquivos da ficha** reúne importação e exportação JSON, Markdown e PDF. O rascunho local funciona no navegador. A biblioteca autenticada salva fichas e campanhas separadamente e oferece recursos de compartilhamento conforme a autorização.

[Escopo e decisões atuais](docs/stabilization/README.md) · [Autenticação, dados e implantação](docs/migration/architecture.md) · [Limpeza e verificação](docs/deep-cleanup.md) · [Desenvolvimento](CONTRIBUTING.md) · [Arte e recursos](docs/ASSETS.md) · [Publicação](docs/RELEASING.md)

## Desenvolvimento

[Mudanças do Alpha 5 para o Alpha 6 e compatibilidade de fichas](docs/alpha6-review.md)

Use Node.js 24 e npm. O servidor de desenvolvimento executa a interface e a API na mesma origem. Os fluxos locais funcionam sem uma conta.

A ficha abre em `/` e `/ficha`. Use `/gm` para a mesa da conta. Favoritos antigos com `#` continuam funcionando. Para jogar sem conexão, abra `/sobre` no build de produção, escolha **Instalar mesa offline** e aguarde o link. Guarde `/mesa-local/gm` e `/mesa-local/ficha` no mesmo navegador. A instalação inclui as referências e a Liga. O modo local usa os dados deste perfil. Exporte um backup antes de limpar os dados do site.

Na Mesa do Mestre, selecione uma criatura com zero PV e use **Gerenciar → Confirmar morte**. Em **Restos**, escolha a aparência da criatura, cinzas, gelo ou ácido. **Restaurar miniatura** corrige uma confirmação sem mudar os PV. A cura também restaura a miniatura.

Com a janela dos jogadores aberta, uma resolução de ataque compatível dispara um efeito breve. Para ações arbitradas à mão, use **Visibilidade da apresentação → Mostrar ataque manual**, escolha atacante, alvos públicos, tipo e resultado e selecione **Exibir efeito**. Isso não aplica dano. Desmarque **Efeitos de combate** para desligar as animações.

```sh
npm ci
npm start
```

| Objetivo | Comando |
|---|---|
| Rascunho, apresentação e iluminação | `npm run test:quick` |
| Lint, tipos, API e persistência | `npm run test:integration` |
| Verificar tipos | `npm run typecheck` |
| Mecânica de magia e equipamento | `npx vitest run tests/spell-calculator.test.ts tests/equipment-integration.test.ts` |
| Unidade e integração completas | `npm test -- --maxWorkers=1` |
| Instalar o navegador de testes | `npx playwright install chromium` |
| Cenários de navegador de equipamento e magia | `npm run test:e2e -- tests/e2e/equipment-integration.spec.ts tests/e2e/spell-calculator.spec.ts` |
| Regressão completa de navegador | `npm run test:e2e` |
| Build local e prévia estática | `npm run build` e `npm run preview` |

Use `npm run test:release` para a validação de publicação, incluindo o build e as verificações offline. Consulte [medições e limites](docs/deep-cleanup.md) para repetir os ensaios de desempenho.

O Playwright inicia sua própria instância, com porta configurável por **VAGABOND_E2E_PORT**. A prévia estática serve **apps/web/dist**. Para testar a API junto da interface, use **npm start**. A Vercel serve essa compilação e encaminha **/api/v1** ao handler Node do projeto.

[Exemplo de ficha JSON](docs/example-hazel.json) · [Licenças incluídas](apps/web/public/licenses/) · [Arquivo de desenvolvimento](docs/archive/README.md)
