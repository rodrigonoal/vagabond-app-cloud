# Baseline da migração

## Origem e destino

A cópia independente em uso tem `ce2ab64` como base na branch `vagabond-char-builder`. Antes da migração, ela incluía seis alterações locais da apresentação, em `gm-presentation`, `gm-table`, `GmMap`, CSS, fixture e teste. Esse conjunto faz parte do baseline. `origin` aponta para `vagabond-app-vercel` e `upstream` aponta para o repositório do GitHub Pages.

A base da migração é o commit `ebb2036` de `vagabond-app-vercel-deploy/main`, disponível no remoto local `migration-base`. É um snapshot da mesma árvore publicada, sem o workflow do GitHub Pages e a configuração do VS Code. O `origin` do checkout da migração aponta para `rodrigonoal/vagabond-app-vercel`, cuja branch padrão é `master` e contém `ce2ab64`. A migração parte de `ebb2036` e inclui as correções locais de apresentação. O GitHub Pages publica `master` por GitHub Actions no repositório original.

O build da linha de base usa Vite, React 19, MUI, npm e navegação por hash. `main` carrega um ponto de entrada separado para a apresentação. A Mesa e a Biblioteca do Mestre são carregadas por rota. O guia monta sob demanda e o PDF é exportado em um chunk separado. `App` e `GmWorkspace` usam reducers, com derivação de ficha memorizada e histórico de edição por escopo. A configuração inicial é um build estático com `base: './'`.

## Matriz de preservação

A coluna de verificação indica os cenários que precisam continuar passando durante a migração.

| Área | Capacidade existente | Verificação |
| --- | --- | --- |
| Casca | Ficha, Guia, Referência, Sobre, Mesa e apresentação por hash, links diretos, histórico e recarga | `sheet`, `rules-reference`, `gm-library`, `gm-presentation` |
| Experiência bilíngue e acessível | Idioma PT/EN, nomes de classe por gênero, temas, foco, teclado, toque, responsividade, textos auxiliares e contraste | `compendium`, `theme`, `theme-review`, `redesign`, `class-beast-reference`, `people-help` |
| Criação e edição | Classes e ancestralidades completas, atributos e arrays, perícias, talentos, concessões, opções e requisitos, escolhas especializadas, sorteios, alteração de decisões com desfazer | `build-matrix`, `creation-regressions`, `people`, `class-choices`, `decision-revisions` |
| Jogar | PV, Mana, Sorte, Fadiga, estudo, estados, perícias, resistências, ataques, traços, modificadores, edição confirmada e ajuste imediato | `play-draft`, `session-play`, `manual-sheet`, `sheet` |
| Progressão | XP, ritmos, marcos, escolhas de nível, avanço, criação de nível 2–10 e redução de nível | `play-progress`, `level-up`, `class-choices` |
| Combate e viagem | Escala em quadrados, distâncias, velocidades, armaduras, dano, empunhadura e rolagem manual | `distance`, `casting-equipment`, `gear-source`, `quick-roll`, `quick-dice` |
| Magia e alquimia | Feitiços, origens e escolhas, formas de entrega, ampliação, Concentração, custos, Foco, fórmulas, poções e comparação com recursos | `magic-source`, `magic-sheet`, `spell-calculator`, `spell-calculator-sheet` |
| Inventário | Pacotes, carga, loja, metal, equipamento, armas, consumíveis, saldo e registros manuais de compra, recompensa e gasto | `gear-acquisition`, `manual-sheet`, `backup` |
| Referência e guia | Ancestralidades, classes, talentos, relíquias, equipamento, magia, alquimia, texto canônico, páginas e busca bilíngue | `reference-coverage`, `player-guide-raw`, `player-reference`, `compendium`, `rules-reference` |
| Criaturas do jogador | Filtros de DV e uso, companheiro, familiar, invocação e metamorfose, integração com fichas de classe | `class-beast-reference`, `compendium`, `class-choices` |
| Biblioteca do Mestre | Guias, regras, perfis, criaturas, reações, Moral, busca e filtros de catálogo, tabelas, favoritos e rolagens | `gm-library`, `gm-clocks`, `gm-desk` |
| Mesa | Sessões e encontros, navegação, duplicação, preparação, restauração, busca, ajustes rápidos, histórico e seleção | `gm-table`, `gm-workspace`, `gm-desk`, `gm-map-tools` |
| Elenco | Importar protagonistas, NPCs e inimigos, perfis próprios, aparência, PV, Mana, estados, ação, detalhes, notas, seleção, vínculo com mapa e independência das instâncias | `gm-workspace`, `gm-table`, `gm-map-tools`, `gm-presentation` |
| Temporização e notas | Relógios, contadores manuais, rodada, cena, jornada e notas gerais, por sessão, encontro ou participante | `gm-clocks`, `gm-desk`, `gm-workspace` |
| Mapas | Grade quadrada e hexagonal, zoom, movimento e seleção por arraste/toque/teclado, distância, posição, marcadores e régua | `gm-map-geometry`, `gm-map-tools`, `gm-desk` |
| Imagens e overlays | Upload, prévia, calibração, bloqueio, biblioteca, reutilização, aura, cone, linha, cubo, esfera e glifo, direção e notas | `gm-assets`, `gm-map-tools`, `gm-table`, `gm-map-geometry` |
| Apresentação | Janela local, câmera livre e vinculada, projeção sanitizada, visibilidade explícita, estados, PV autorizados, áreas e relógios publicados | `gm-presentation` unitário e e2e |
| Persistência e arquivos | Rascunho, recuperação, preferências, JSON de ficha e da Mesa, PDF e Markdown, restauração de imagens e compatibilidade com backups antigos | `play-draft`, `backup`, `markdown-export`, `gm-assets`, `gm-workspace` |

## Dados atuais

- A ficha local usa `vagabond-character-draft` no localStorage. O envelope atual é versão 2 e o leitor também migra a versão 1. `Decisions` guarda escolhas, recursos e progressão. A derivação existente é responsável pela legalidade mecânica e pelos valores calculados.
- A Mesa usa `vagabond-gm-table`. O documento local retém sessões, encontros, estado preparado, heróis, inimigos, relógios e preferências. Os binários já ficam em IndexedDB `vagabond-gm-images`, vinculados por SHA-256. Backups portáveis continuam incluindo imagens. Os identificadores numéricos existentes têm escopo no respectivo documento.
- O canal BroadcastChannel da apresentação transporta uma projeção pública entre abas da origem atual. A aplicação principal já evita gravar cada movimento intermediário do cursor e reaproveita a geometria, as fichas e os cartões que mantêm identidade.
- Os catálogos são arquivos TypeScript e JSON sob versionamento, com referências Alpha 4 e textos em português e inglês. Fontes privadas, PDFs, conteúdo bruto da aventura e artefatos locais de teste ficam fora da migração.

## Medições e diagnóstico

O build de produção passou em Vite 6.4.6 com 2.977 módulos e compilação de bundle em 15,79 s. O chunk App mede 1.026,67 kB minificado e 350,64 kB gzip. O PDF preguiçoso mede 1.720,55 kB e 787,84 kB gzip. Esses dois chunks geram aviso de tamanho. A linha de base unitária passou com 25 arquivos e 3.273 testes.

As amostras de Chromium deste checkout incluem [ficha](baseline/sheet.png), [guia](baseline/player-guide.png), [Mesa](baseline/gm-desk.png), [referência no celular](baseline/reference-mobile.png) e [medições brutas](baseline/browser-metrics.json). Três contextos novos por rota, com localhost e sem simulação de rede, deram medianas de 474 ms para a ficha e 1.072 ms para a Mesa até o respectivo título. O JavaScript decodificado foi 1.446.827 bytes na ficha e 1.836.256 bytes na Mesa. O ambiente executava outros testes simultaneamente. Uma comparação final deve repetir o teste com isolamento e latência representativa.

O relatório local `test-results-campaign-simulation/performance/report.md` do projeto original registra os perfis e o roteiro recuperável de Wet Dreams. A versão otimizada registrou p50/p95 de 33,4/44,2 ms em mil ajustes de PV com cem participantes, 43 ms de CPU para um arraste entre células e 651 ms de mediana para importar vinte mapas em duas amostras. A mesma rodada registrou p95 de 72,5 ms para busca do Mestre, 42,4 ms ao alterar entrega de magia, 1,5 ms para gravar metadados da Mesa e heap final de 30,9 MB após coleta explícita. O perfil apontou React e JavaScript no caminho de arraste e PV. O gargalo de carregamento frio é a quantidade de JavaScript. O teste móvel com CPU desacelerada registrou LCP em torno de 9 s no ambiente sob contenção. Esses números são históricos e não caracterizam uma rede real ou uma nova implantação.

| Operação | Localização atual | Direção a verificar |
| --- | --- | --- |
| Derivar ficha, pré-requisitos e avanço | TypeScript sincronamente na ficha | Reuso no servidor para validação de persistência. Manter prévia local e medir custo de ida e volta |
| Calculadora, PV, notas, dados e arraste | Cliente, com estado transitório e memoização | Manter resposta local. Enviar somente alterações persistentes agrupadas |
| Índice bilíngue de catálogos | Normalização local em referências e Bestiário | Publicar uma API paginada com cache. Comparar consulta local e remota antes de substituir a busca no cliente |
| Metadados e backups | JSON local, validação por codec, blobs no IndexedDB | Cortar documentos por chave de sessão/encontro quando houver persistência remota. Validar versão e consistência no servidor |
| Decodificação e calibração de imagens | `createImageBitmap`, canvas, prévia de navegador | Preservar edição local. Transferir originais diretamente para armazenamento privado e medir decodificação separadamente |

## Riscos verificados antes da migração

A cópia é um site estático com dados por origem, sem conta, banco ou backup remoto. Uma implantação na Vercel terá outro origin e precisará do fluxo de exportação e importação. O arquivo compactado do PDF e os catálogos são partes grandes do build, com carregamento atrasado do PDF. A suíte cobre os formatos locais. Portabilidade para um novo origin, recuperação de conflitos e isolamento entre usuários exigem testes adicionais.

O Node padrão da máquina é 23.11, fora do intervalo de suporte do Vitest. O Node 24.23.0 está instalado via fnm. O ambiente atual não tem Docker, psql nem variáveis Vercel/Supabase disponíveis. O Supabase local completo depende de Docker. Para testes de SQL isolados nesta máquina, é possível usar PostgreSQL em WASM, com funções de identidade controladas pelo teste. Essa opção não verifica Supabase Auth, PostgREST nem Storage gerenciados.
