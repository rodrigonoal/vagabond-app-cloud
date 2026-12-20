# Conjuração na Mesa do Mestre

[Gravação sincronizada da mesa e da projeção](cast.mp4) · [Revisão de ambientes](../sprite-studies/production/environment/review/winter-three.md)

O botão **Conjurar** abre os feitiços do personagem. Escolher um feitiço inicia a mira à distância. O mestre pode trocar a entrega, tocar no mapa para reposicionar a área e esperar a rolagem física. **Errou**, **Acertou** e **Crítico** encerram a ação. **Aplicar** resolve efeitos sem teste. O menu **Dano** permite escolher o efeito ou ambos quando o feitiço admite dano. Os ajustes detalhados continuam disponíveis em **…**.

## Reprodução

Na versão anterior, reproduzi o problema de Riven Sorg com os dados de conjuração da ficha de nível 2, quatro morcegos, zoom de 129%, orientação oeste, cenário bloqueado, assistência ligada e modo livre desligado. Com Relâmpago, Aura, Sucesso, Choque e 5 de dano, o botão estava desativado. **Área +4** só contava candidatos. O vetor de alvos continuava vazio e a condição de prontidão de `reviewStrike` exigia pelo menos um alvo. Clicar somente em **Área +4** habilitou a confirmação com o d20 em branco.

A ficha e o catálogo usam Vagabond Core Rulebook v3 Alpha 5. A Aura custa 2 de Mana e o desconto ancestral de Raijin para Relâmpago é 1. Os 4 pontos de Mana passam a 3. O custo de ambos inclui mais 1. O cálculo usa a ficha e a entrega selecionadas. Despertar os mortos verifica o tipo e a soma dos DV dos cadáveres contra o nível efetivo. Consulte as regras de conjuração na p. 91 e os verbetes Raise e Zap nas pp. 97 e 98.

## Interações após escolher o feitiço

Contagem por operação de interface. Abrir uma lista e escolher um item contam como dois cliques. A coluna de valores conta digitações separadamente. A contagem anterior usa a interface que já permitia mirar diretamente no mapa.

| Caminho | Cliques antes | Cliques agora | Valores agora |
| --- | ---: | ---: | ---: |
| À distância, sucesso com dano | 2 | 2 | 1 |
| À distância, falha relatada pela lista de resultados | 4 | 2 | 0 |
| Aura, compartilhar e aplicar dano | 5 | 3 | 1 |
| Esfera, compartilhar e aplicar dano | 7 | 4 | 1 |
| Despertar um cadáver elegível | 2 | 2 | 0 |

A nova sequência dispensa rolar o inspetor, repetir alvos e confirmar a mesma resolução. Cada novo centro exige um clique. A Aura já vem com os destinatários selecionados e permite alternar cada um. A fita de conjuração começa com o valor em branco e aceita zero.

A gravação usa dados de teste, incluindo um morcego oculto. O teste de navegador em `tests/e2e/gm-cast.spec.ts` também verifica reconexão, espera de 30 segundos na execução de mouse sem gravação, desfazer e retorno ao movimento. Os testes de domínio estão em `tests/gm-cast.test.ts`.
