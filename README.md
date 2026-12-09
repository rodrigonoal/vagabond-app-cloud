# Vagabond · Ficha de personagem

Ficha digital e referência independente para o **Vagabond Core Rulebook v3 Alpha 5**. A aplicação roda no navegador e guarda os dados do personagem localmente. **PT / EN** troca o idioma da interface, do Guia, das referências e da exportação.

Use **Criar** para escolher ancestralidade, classe, atributos, treinos, talentos, magia e equipamento. Abra **Jogar** para consultar recursos, resistências, ataques, feitiços e perícias. Nos ajustes de recursos e XP, **−** e **+** salvam o novo valor na hora e mantêm o editor aberto para outros ajustes. Você também pode digitar o valor e selecionar **Salvar**. Ao lado do inventário, a **Loja** permite buscar itens, comprar com o saldo atual e consultar animais e transporte.

Abra **Referência** para consultar ancestralidades, classes, talentos, alquimia, feitiços e o Bestiário. **Buscar em todas as referências** pesquisa também equipamentos, relíquias e regras do Guia por termos em português ou inglês. No Bestiário, escolha um uso ou filtre as criaturas por Dados de Vida. O **Guia do Jogador** resume as regras de mesa com exemplos e páginas da fonte.

Em **Feitiços**, abra a **Calculadora** para estimar custos com base no feitiço, na entrega, nas ampliações e nos recursos atuais. Consulte a descrição do feitiço e registre manualmente o gasto em **Ajustar Mana** após a resolução na mesa.

## Executar localmente

Use Node.js 24 e npm. O servidor de desenvolvimento abre a interface React e a API Node.js em TypeScript.

```sh
npm ci
npm start
```

A ficha, a Mesa do Mestre, os catálogos e os backups locais funcionam no navegador. A biblioteca na nuvem usa Better Auth, PostgreSQL e Storage. Use o ícone de nuvem na Ficha ou na Mesa para entrar com usuário e senha ou criar uma conta com convite. Os rascunhos locais continuam separados das fichas e das campanhas da conta.

Selecione uma ancestralidade e uma classe, distribua os seis atributos e resolva as pendências da ficha. A exportação continua disponível em PDF, Markdown e JSON. A importação JSON permite conferir e confirmar a substituição. Para levar uma ficha do GitHub Pages à nuvem, importe o JSON, confira a ficha e salve uma cópia pela biblioteca.

## Verificar e preparar Vercel

```sh
npm run typecheck
npm test
npx playwright install chromium
npm run test:e2e
npm run build
npm run preview
```

A Vercel usa o frontend de `apps/web/dist` e encaminha `/api/v1` a uma função TypeScript. O repositório de deploy é [`vagabond-app-vercel`](https://github.com/rodrigonoal/vagabond-app-vercel). A configuração de Auth, as migrações, os ambientes e a recuperação de backups estão no [guia de arquitetura e implantação](docs/migration/architecture.md). A [matriz de preservação](docs/migration/baseline.md) registra os fluxos existentes e as medições de partida.

O [guia do beta privado](docs/migration/private-beta.md) reúne os comandos de publicação, a administração de convites, as cópias de recuperação e a verificação de quotas gratuitas.

Consulte [a auditoria de escopo](docs/scope-audit.md), [a aceitação e as fontes](docs/acceptance.md), [a matriz de ancestralidades e classes](docs/class-coverage.md), [a cobertura bilíngue](docs/bilingual-content.md) e [o JSON de Hazel](docs/example-hazel.json). As licenças de Grenze, Source Sans 3, Lucide, pdfmake e Roboto acompanham o projeto em `apps/web/public/licenses/`.
