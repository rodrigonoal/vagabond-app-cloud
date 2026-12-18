# Empunhadura e silhueta em repouso

[Abra as pranchas](index.html) e escolha uma base. Cada linha mostra o mesmo personagem desarmado e quatro soluções para o mesmo equipamento. **Grade** delimita o quadrado de 96 × 96 pixels. **Leste** troca a direção. O zoom de 1× mostra os pixels nativos. Cada célula tem 144 × 120 pixels com margem transparente e o mesmo registro no chão.

## Decisão

Recomendo D para as poses em repouso examinadas. Na [Orc com arma de duas mãos](orc-feminine.png), compare a coluna D com a [etapa anterior](orc-feminine-before-brace.png) pelo botão **D anterior**. A manga que cruzava o peito agora fica atrás do tronco. Na empunhadura central basta a mão de apoio. A outra manga ainda parte do ombro. A diferença aparece especialmente na arma de fogo, na besta e no machado.

O problema estava na composição em `apps/web/src/art/carry.ts`. Na versão A, `single` e `sideCarry` limitavam a posição das peças aos lados do quadro original. Isso aproximava as lâminas do rosto mesmo em corpos largos. A ordem das camadas nos apoios de duas mãos também trazia a manga para a frente do peito. A versão D ajusta o encaixe e o plano de desenho em `carry.ts` e `miniature.ts`. O estudo usa as mangas ilustradas existentes de cada base, sem redesenho, esticamento ou alteração das fontes.

| Versão | Método | Distância média entre mãos com dois machados | Largura média da silhueta |
| --- | --- | ---: | ---: |
| A | Composição publicada em `62dadd84` | 42,88 px | 91,24 px |
| B | Abertura aproximada de 10% | 46,79 px | 95,05 px |
| C | Abertura aproximada de 25% com punhos até 4 px mais baixos | 53,83 px | 101,90 px |
| D | Encaixe por anatomia e item na composição atual | 49,26 px | 97,74 px |

B e C deslocam cada arma de uma mão junto com o punho. Em uma haste compartilhada, as mãos se afastam ao longo do eixo e a descida em C se limita a 2 px. A distância arredondada varia com a base. C perde contato entre manga e corpo em oito configurações, entre elas o cajado da Goblin e a lança da Lepus. Em D nenhuma manga desenhada perde contato. A mão isolada pode aparecer quando o corpo esconde a manga.

No [Orc masculino](orc-masculine.png), a largura passa de 78 px desarmado a 94 px com dois machados em A e 121 px em D. A pose D avança 15 px à esquerda e 10 px à direita da célula. Os dois machados ampliam a silhueta das 42 bases em relação ao repouso desarmado. Das 1.092 poses equipadas em D, 354 ultrapassam os limites laterais da célula. Nenhum traço de manga ou equipamento ultrapassou a tela de desenho em D.

## Conferência visual por base

Revisei as duas direções na escala nativa e ampliei os encaixes críticos. Os contatos intencionais com barba, cabelo, focinho ou roupa preservam a identificação do objeto e a leitura do rosto.

| Base | Ponto observado em D |
| --- | --- |
| Orc | Os dois machados liberam o rosto. A mão de apoio não cria outro braço no peito. |
| Goblin | A orelha e a argola continuam visíveis junto ao cajado. |
| Elfo | As pontas das orelhas permanecem distintas das armas laterais. |
| Humano | A capa aparece atrás do punho e da coronha. |
| Anão | A barba cobre parte da mão interna sem interromper a leitura da arma. |
| Harpia | Em solo, a manga de penas mantém o contorno junto aos ombros. |
| Centauro | O encaixe segue o tronco humano acima das patas. |
| Hobbit | O topo do cajado reaparece à frente do cabelo volumoso. |
| Lepus | A haste não encobre o focinho. O punho permanece junto ao corpo. |
| Grimalkin | O chicote mantém o braço junto ao ombro. O focinho conserva seu perfil. |
| Infernal | O cristal do cajado continua legível junto às mechas largas. |
| Draconato | Os machados ficam abaixo dos chifres e fora dos olhos. |
| Kobold | O focinho cobre parte da borda interna do escudo e deixa o topo da peça visível. |
| Ar | A ponta do cabelo feminino já toca a margem em repouso. As armas ficam abaixo dela. |
| Ácido | O capuz e os olhos ficam distintos do metal dos machados. |
| Raijin | A mecha branca e as faíscas permanecem legíveis acima dos punhos. |
| Gelo | Os cristais da cabeça ficam livres acima das lâminas. |
| Fogo | A tocha na mão oposta mantém o contato da manga e deixa o penteado visível. |
| Água | O contorno claro da cabeça e o perfil do rosto se distinguem das armas. |
| Changeling | As duas metades do traje permanecem distinguíveis sob a empunhadura. |
| Golem | As mãos equipadas parecem menores que os punhos em repouso. O contorno escuro preserva a junção. |

## Alcance e reprodução

As [medições](measurements.csv) cobrem 21 ancestralidades, dois corpos e 26 combinações representativas por base. Incluem as 21 famílias visuais e os 11 equipamentos de duas mãos da [matriz](../matrix-final/pairs.txt). São 4.410 registros contando as quatro versões e as 42 referências desarmadas. A seção **Cores e armaduras** acrescenta [1.470 registros](colors.csv) em D. As sete linhas variam tecido, acabamento e cor secundária, incluindo tons próximos e três armaduras. As colunas mostram repouso, machados, espada e escudo, arma de fogo e machado de duas mãos. O gerador confere a reflexão exata dos pixels para leste e a igualdade da pose com duas manoplas e da pose desarmada em D. Voo, ataques, edição e projeção no mapa exigem verificações separadas.

- `width` mede a largura do desenho completo. `gripSpan` é a diferença horizontal entre os dois encaixes informados.
- `minContact` conta, na manga com menor contato, pontos coincidentes ou vizinhos do corpo pelos quatro lados antes da cobertura por outras camadas. Fica vazio quando nenhuma manga foi pintada.
- `hiddenWeaponPixels` conta chamadas de ocultação de equipamento. Pode contar o mesmo ponto mais de uma vez.
- `outside` conta traços de manga e equipamento além da tela nativa. `beyondLeft` e `beyondRight` medem a saída da silhueta em relação ao quadrado tático. `bottom` mede a borda inferior da tinta em relação à base do quadro.

Use Node 24, as dependências do projeto e o histórico de `62dadd84`. Na raiz do projeto, em PowerShell, execute

```powershell
npm ci --prefix scripts/player-art --no-fund --no-audit --ignore-scripts
$env:ART_REVIEW='docs/sprite-studies/production/review/wide-comparison'
node scripts/player-art/wide-review.mjs
```

O gerador lê A, B e C do Git e D dos arquivos de trabalho. Um identificador como `orc` no fim do comando restringe a geração àquela base e preserva os CSV gerais. A captura intermediária da Orc fica arquivada à parte e não é sobrescrita.

Referências utilizadas incluem o [estudo C](../../../v2/assets/C-art.png), os [originais](../../source/manifest.json), as pranchas de [Anões](../../illustrated/dwarf-clans.png) e [Orcs](../../illustrated/orc-clan.png), a [galeria aceita](../../gallery.html), os [cinco viajantes](../travelers/travelers.png) e o [histórico das mangas ilustradas](../arms/README.md).
