# Anatomia e personalização em 48×48

[Prancha completa com 336 retratos](refined.png) · [Prancha de equipamentos](gearproof.png) · [Padrões anteriores](../pixel-art-review/new-preview.png)

![As 42 bases lado a lado](refined-qa.png)

Cada par apresenta as bases masculina e feminina da mesma ancestralidade. A primeira coluna mostra o padrão. A segunda retira barba e marcas, aplica cabelo curto onde disponível e mantém a roupa padrão. A terceira fixa colete turquesa e a quarta acrescenta espada, escudo e armadura pesada. Os olhos são azuis e o cabelo é castanho quando o catálogo permite. A última metade mostra quatro sorteios por base. A prancha de equipamentos troca os sorteios por arco, adaga com armadura leve, cajado e espada de duas mãos.

As pranchas usam os módulos de desenho da aplicação carregados pelo Vite no Chromium, com o mesmo canvas nativo e ampliação inteira de 2×. As sementes são 1797 vezes o índice da ancestralidade na prancha, começando em zero, mais 1 a 4 e mais 100 na segunda linha do par.

## Decisões visuais

As [descrições do livro](../../packages/rulebook/src/people.ts) orientam as proporções, orelhas, escamas, presas, asas, materiais e cores. O texto descreve elfos altos e anões resistentes, sem estabelecer regras sobre barba. Como convenção visual, as bases femininas e os elfos usam rosto sem barba. As opções de barba ficam nas bases masculinas de humano, anão, hobbit, centauro, infernal, dúplice e harpia. Focinhos e presas ficam visíveis. O golem varia material, visor e marcas. As duas bases representam variações de construção.

Mantive as indicações artísticas de chama, gelo, vento, eletricidade e corpos gelatinosos para os primordiais. Silfo e Boreal receberam contornos próprios no redemoinho e no cristal para continuar identificáveis com cabelo curto. As duas formas gelatinosas diferem pelo topo e pelas gotas laterais. A personalização de roupa e equipamento permanece disponível para todas as bases.

O sorteio seleciona uma família de cores pelo tecido, filtra os tons de cabelo pela ancestralidade e pelo contraste e reduz marcas concorrentes com tranças, barba cheia ou raios. A troca de base valida cada campo separadamente. A miniatura da opção esconde camadas concorrentes e o retrato principal mostra o equipamento real.

## Revisões

Notas visuais de 0 a 10. Zero indica que o aspecto falha, cinco que a leitura depende de acessórios, oito que se mantém com o colete comum e dez que continua inequívoca em todas as escalas. Uma opção incompatível reprova a versão independentemente da média.

| Revisão | Anatomia 25% | Ancestralidade 20% | Carisma 20% | Coerência 15% | Opções 10% | Equipamento 5% | Mapa 5% | Média |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Inicial | 3 | 7 | 7 | 3 | 5 | 8 | 8 | 5,30 |
| Primeira | 7 | 8 | 8 | 7 | 7 | 8 | 8 | 7,50 |
| Final | 8,5 | 9 | 8,5 | 9 | 8 | 8,5 | 8,5 | 8,63 |

A inicial foi reprovada por permitir barba em elfas. Com cabelo igual, o maxilar e a postura eram quase idênticos. Na [primeira revisão](v10.png), alterei queixo, sobrancelhas, olhos, linha do cabelo, ombros, cintura e apoio das pernas. Os cabelos compridos ainda se confundiam nas miniaturas. Uma troca de roupa também copiava o rosto simplificado da miniatura para a ficha. A versão final isola a cabeça na escolha de cabelo, centraliza o recorte de cada base e grava somente o campo escolhido. As diferenças são mais sutis no golem e nas formas gelatinosas. Sardas e cor dos olhos são mais fáceis de avaliar na prévia ampliada.

## Capturas da aplicação

[Editar ficha](editor.png) · [Jogar](play.png) · [Mesa do mestre](grid.png) · [Criação no celular](elf-mobile.png) · [Editor móvel completo](mobile.png)

![Elfa de cabelo curto na criação](elf-mobile.png)

Os testes de domínio percorrem 1.024 sementes por base e verificam as opções antes da normalização. Os testes de desenho comparam os pixels das opções disponíveis e das duas bases com os mesmos equipamentos. Os testes de navegador cobrem troca de gênero e ancestralidade, importação de ficha antiga, edição, recarga, exportação, cópia para a mesa e troca de mãos. A nuvem usa respostas HTTP simuladas e validação de dados no servidor.
