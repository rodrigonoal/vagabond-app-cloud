# Iluminação das peças

O teste usa a cena do porto de gelo do repositório, com Bran, Fia, Nim, bandido, arqueiro e capanga. A semente 106 troca o capanga pelo dragão jovem. O arquivo do objetivo não incluía uma captura separada. A referência local foi [Porto](../titio/v4-porto-full.png).

Na versão de partida, a exposição média dos quadrados alterava a peça inteira de uma vez. Em 16f63733, a incidência varia sobre a área da ilustração. O filtro multiplica a cor da fonte pela iluminação e preserva a transparência. O piso usa transições contínuas entre materiais. A luz de uma tocha acompanha o movimento e o desnível, com recálculo limitado à área afetada. A grade continua determinando alcance e visibilidade.

## Comparações

- Porto 32 com neve, [antes](before.png) e [depois](frozenDocks-32.png), na projeção de 1392 × 820.
- [Noite sem neve](frozenDocks-7.png), [penumbra](frozenDocks-19.png), [dia](frozenDocks-49.png), [névoa](frozenDocks-81.png) e [neve com névoa e dragão](frozenDocks-106.png).
- Taverna 32, [antes](tavern-before.png) e [depois](tavern-after.png). Veja o [desnível com duas cores](pit-player.png).
- [Lampião e barril](lantern.png), [luzes sobrepostas](overlap.png), [passagem a pé](walker-mid.png), [tocha em movimento](torch-mid.png) e [chegada](torch-end.png).

A comparação automática do barril sobre fundo uniforme detectou maior incidência no lado do lampião e zero alteração nos pixels transparentes. Os dez registros do [controle](before.json) e do [resultado](after.json) têm os mesmos hashes de cena, medidas de célula, peças, terrenos e acessos. O campo lights conta filtros de superfície.

## Todas as 49 receitas

[Série 1](catalog-1.jpg) · [Série 2](catalog-2.jpg) · [Série 3](catalog-3.jpg) · [Série 4](catalog-4.jpg) · [Série 5](catalog-5.jpg)

Para repetir, habilite a variável de ambiente LIGHT_STUDY=1 nos testes Playwright gm-light-study e gm-object-light. A primeira rotina aguarda as seis miniaturas em cada cena. A segunda congela as animações sincronizadas e mede os pixels compostos no navegador. A captura das duas janelas usa npm run review:surfaces com semente 32.
