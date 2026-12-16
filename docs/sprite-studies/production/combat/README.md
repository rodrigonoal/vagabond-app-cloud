# Restos e impactos

As ilustrações e os registros de geração ao lado deste arquivo pertencem ao ramo de desenvolvimento. Cada JSON identifica as referências e o pedido da respectiva prancha. As miniaturas em pé e as peças de personalização permanecem intactas.

## Revisão na mesa

1. Comparamos um humanoide, uma pilha de ossos, ectoplasma e um lobo sobre piso de pedra à luz de um orbe. A [janela pública](remains.png) mostra os quatro e outra pilha após confirmação e recarga. As imagens ficam próximas do chão, com sombra de contato e sem indicador de direção ou vida.
2. No mesmo encontro, testamos dois alvos e seis resultados. O primeiro [teste de ácido](before-acid.png) deixava impactos sobrepostos. Reduzimos a escala para 58% da maior dimensão aparente, limitada a 16–72 px, encurtamos o pulso e substituímos qualquer efeito anterior no mesmo alvo. A captura de revisão pausa o CSS aos 104 ms. O teste de carga usa animações em tempo real.
3. Completamos os tipos de dano com frio, veneno e magia. Para um tipo desconhecido, usamos um contorno neutro. Os resultados variam por forma e movimento. O contato sem consequência confirmada não recebe indicação de defesa.
4. Expandimos as famílias e conferimos as cores das criaturas maiores, incluindo o dragão ancião azul. A [cena de carga](crowd-1.png) tem 96 restos, três luzes e oito alvos vivos. O ensaio repete os disparos em três escalas.

| Efeito | Resultado apresentado | Sinal |
|---|---|---|
| [Corte](slash.png) | Dano | Aro curto |
| [Impacto](blunt.png) | Erro | Passagem lateral tênue |
| [Perfuração](pierce.png) | Resistência | Escudo e impacto menor |
| [Fogo](fire.png) | Fraqueza | Aro tracejado maior |
| [Ácido](acid.png) | Imunidade | Círculo cortado |
| [Choque](shock.png) | Absorção | Contração para o centro |
| [Frio](cold.png), [veneno](poison.png), [magia](magic.png) | Dano, erro e resistência | Mesma linguagem de resultado |

## Reprodução

Use Node 24 e a distribuição de produção. A preparação de arte é independente do aplicativo.

```sh
npm ci --prefix scripts/player-art --no-fund --no-audit --ignore-scripts
node scripts/player-art/remains.mjs --check
npm test -- tests/gm-combat-effect.test.ts
npm run build
```

Para repetir as capturas, defina `VAGABOND_TEST_PREVIEW=1` e `COMBAT_REVIEW=1` no ambiente e execute `npx playwright test gm-combat-effects.spec.ts --workers=1`. O empacotador sem `--check` gera apenas as duas tiras em `apps/web/src/assets`. A ordem dos 60 desenhos de restos segue `gm-remains.ts`. Os nove impactos seguem `GmCombatEffects.tsx`. Confira as duas janelas depois de qualquer alteração de escala, alinhamento ou ordem.
