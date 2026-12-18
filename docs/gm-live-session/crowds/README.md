# Populating an encounter

## Ten guests in a tavern

1. Open **+ NPC** in the participants panel. The [preview](dialog.png) shows the first guest. To add just that guest anywhere suitable, click **Adicionar**.
2. Choose **10**. Leave **Habitante** for ordinary civilians or use **Ocupação → Sugestão** for a mix inspired by the current setting.
3. Click **Povoar área** and select two opposite corners of the [rectangle](rect.png). Both corners count. Use **Desfazer** once to remove the whole batch immediately afterward.

Other quantities include 1, 3, 5, 20 and **Personalizado**. **Sortear novamente** changes the preview. Type a name or use the die next to the name to change it independently of the appearance. **Cultura dos nomes** overrides the ancestry default and **Nomes neutros** draws from neutral given names. The [offline name collections](../../gm-names.md) cover all 22 playable ancestries.

Placement uses the map’s terrain, objects and elevation data. It avoids occupied cells, furniture, walls, water and inaccessible areas, reserves entrances and routes, and varies spacing and facing. A background image alone cannot identify walls. If space runs out, check the placed count. Existing encounter limits apply across the whole board, including 150 creature records and 200 tokens.

## Running the scene

New civilians are neutral, with 4 HP and no permanent health bars. Players see their miniatures anonymously by default. Select one to use **Revelar nome** or turn off **Visível aos jogadores** to hide the figure. Drag to move. The inspector lets you rename the character, edit a generated appearance, change disposition, add conditions, duplicate or remove the NPC. The encounter saves the seed and chosen appearance so reopening preserves the cast.

**Predefinição → Titio do Doce** includes the seven groups and three [illustrated characters](../../sprite-studies/production/harbor/README.md). Ricardo Rixa starts in his human disguise. **Revelar forma de Ratazana** and **Voltar ao disfarce humano** switch his appearance on the same record, preserving health, equipment and conditions. Name disclosure is separate. Only the current public appearance is sent to the player display. The disguise belongs to Ricardo alone. Rugard wears his ceremonial clothing and Henrique has his ordinary innkeeper appearance.

## Ratman homebrew

The [Ratman](../../sprite-studies/production/review/ratman/README.md) is a Medium Cryptid. Nimble grants Skirmisher and ignores Hinder on Reflex saves. For Keen Smell, apply Favor on scent-based Detect checks. The GM adjudicates familiar scents and tracking.

Filthy Bite is a d4 Brawl attack even with both hands occupied. Choose **Ao causar dano, deixar Enjoado (Cd4)** to use the optional effect. It requires actual damage after armor. A blocked hit leaves the use available. A successful application spends it for this turn. A new round resets it. For another turn in the same round use **Movimento → Novo turno · renovar Mordida imunda**. Undo reverses damage, countdown and use together.

The checks covered character creation, attacks, prevention, use limits and undo. The rule has no added critical-hit or resistance requirement. Longer campaign play is still needed to judge how often Sickened decides a fight.

## Encounter gallery

| Player display | What to inspect |
| --- | --- |
| [Tavern](tavern.png) | Groups between furniture and clear entrances |
| [Marketplace](emberMarket.png) | 60 civilians, readable spacing and outfit variety |
| [Snowy village](snowStreet.png) | 30 inhabitants among buildings |
| [Harbor](frozenDocks.png) | Fishermen on piers with gangways free |
| [Temple](temple.png) | Rugard and the congregation |
| [Confrontation](confrontation.png) | Henrique on the left facing Ricardo and his fishermen |

The [browser scenarios](../../../tests/e2e/gm-crowd.spec.ts) opened independent GM and player windows. Automated runs took **1.06–1.68 seconds** from clicking **+ NPC** to ten named markers in the tavern, with the player display already connected. This measures scripted input on this machine. The test then checked all ten public miniatures and one-step undo. Other checks covered mouse movement of a child, selection, editing, privacy, duplication, reload, removal and Ricardo’s change of form while paralyzed. The confrontation uses deliberate staging and facing. The other gallery scenes use automatic distribution.

See the [idle recordings and two-window benchmarks](../../sprite-studies/production/ancestry-idle/README.md) for a separate mixed encounter. To repeat the browser checks with Node 24, run `node node_modules/@playwright/test/cli.js test gm-crowd.spec ratman.spec gm-attack-flow.spec --workers=2` from the repository root.
