# Titio do Doce · Bestiário de 2024

[Dez fichas para impressão](bestiario.pdf) · [Biblioteca](profiles.png) · [Ficha de Titio](titio.png) · [Miniaturas nas duas direções](facings.png) · [Guia da mesa](../../sprite-studies/production/environment/titio/README.md)

A fonte das fichas é **05-bestiario.md** da adaptação em português. Abra **Bestiário** e procure **Titio do Doce 2024**. Os [dados das fichas](../../../packages/rulebook/src/titio.json) contêm o texto de referência. Os [índices](../../../packages/rulebook/src/gm-titio.ts) permitem usar as medidas, categorias e ações na mesa. O PDF de Wet Dreams serviu de referência cartográfica.

- Escolha os monstros pelo nome. A adaptação não indica TL para cálculo automático de orçamento.
- A mesa considera Padrão como 9 m ou 30 pés. Interpretamos **½ Padrão (Natação)** do Quebra-Nozes como 4,5 m para ambos os deslocamentos. **Natação Padrão** explícita usa 9 m.
- Rodolpho ocupa 3 × 3 casas e a Embrulhadora ocupa 2 × 2. A Geleia de Natal fica parada e pode ser adicionada pelo Mestre conforme o resultado da experiência na área 12.
- O Mestre conduz as habilidades especiais, a inundação e a neve de acordo com a aventura.

## Originais e reprodução

[Grupo da festa](revelers.png) · [Instruções](revelers.txt) · [Grupo da água](abyss.png) · [Instruções](abyss.txt) · [Embrulhadora corrigida](embrulhadora.png) · [Instruções](embrulhadora.txt)

A primeira Embrulhadora tinha seis braços. O empacotador ignora a segunda posição da folha de criaturas aquáticas e usa o desenho corrigido com oito braços. A [extração](../../../scripts/bestiary/titio.mjs) usa a segmentação do bestiário e gera os [dez recortes transparentes](../../../apps/web/public/miniatures/titio/). Confira o encaixe nas duas direções e a integridade do texto em cada folha após a exportação.

Com Node 24, as dependências do projeto e Chromium do Playwright instalados, execute na raiz do projeto.

```sh
npm ci --prefix scripts/bestiary
node scripts/bestiary/titio.mjs
node scripts/bestiary/print-titio.mjs
npx playwright test gm-library gm-titio --workers=1 --trace off
```
