# GM combat and creature remains

## At the table

With tactical assistance enabled, select a miniature and open **Tático**. A protagonist can use **Atacar**, **Conjurar** or **Aplicar dano**. Choose the weapon, form action or spell in **Ação para consultar**. Shortcuts open the first matching action for review. A simplified hero can use **Ataque informado**.

Choose **No mapa** to pick a marker or **Adicionar alvo** for the list. A sphere uses **Medir centro da área**. Select the center and use **Área +** to include the participants found there. Check the highlighted markers, including allies. Remove exceptions before confirming. Enemy attacks keep the existing save and guard controls. **Vários alvos ou tipos de dano** opens the expanded calculation.

For a player attack, select **Acertou**, **Errou** or **Crítico**. A miss can be confirmed immediately. On a hit, enter the damage the player rolled. **Dados da arma** means the desk adds the displayed bonus. **Dano informado** accepts the reported total. The desk suggests a type from the weapon or spell. Change **Tipo de dano** to override it for this action. Check the HP preview and choose **Confirmar ataque**.

For an enemy attack, record the player's defense. The desk rolls the enemy's printed damage dice when damage is due. The dice button rerolls damage. The GM can also enter a value or choose **Média**. Multiple targets share the roll. If a weakness applies, the desk asks for the player's extra die or rolls the enemy's extra die. Actions without a known damage formula still use manual entry.

When an enemy drops to zero HP, its remains appear immediately. Fire leaves ashes, cold leaves ice and acid leaves goo. Other types use the creature's natural remains. For mixed hits the last component that contributed damage determines the result. A manual HP decrease to zero uses natural remains. **Restos** changes the appearance. **Restaurar miniatura** removes the remains and positive HP clears them too. Undoing a lethal attack restores the enemy and its HP in one step.

## Session evidence

| View | What to check |
| --- | --- |
| [Weapon attack](review/attack.png) | Reported attack, incoming 11, armor 2 and HP 9 → 0 |
| [Lethal hit](review/automatic-death.png) and [public result](review/death.png) | Both maps show the remains after the attack |
| [Area selection](review/area.png) | Measured sphere, outlined recipients and unsubmitted player check |
| [Four recipients](review/cast.png) | Burn with damage and effect costs 3 Mana. The goblin loses 5 HP, the elemental is immune, the iron golem gains 7 HP and the troll takes 10 damage with the reported weakness die |
| [GM impact](review/gm-impact.png) and [public impact](review/impact.png) | Same four target events. The public view omits rolls, numeric enemy HP and calculations |
| [Enemy spell](review/defense.png) | Reported Reflex defense, GM-configured raw damage, armor and burn countdown |
| [Cure](review/cure.png) | Reported healing, capped HP, condition removal and temporary immunity |

The encounter uses two protagonists, a goblin, a fire elemental, an iron golem, a troll and a fire mage. The evidence comes from Playwright with the real local desk and a second browser window. The companion cloud test uses the same UI with the campaign API intercepted and the real cloud desk split and patch functions. No production campaign was written.

The browser test checks target coordinates against the drawn marker, observes transient effects in both windows, and checks for duplicates, reduced motion and replay after reopening the display. The cast and its consequences undo together. The standard tactical tests cover mobile use, elevation, walls, marker orientation, the existing guard procedure and the 1366 × 768 inspector. The stress scene uses 96 remains, eight simultaneous impacts and three zoom settings.

## Catalog audit

Reviewed **325 unique profile IDs and 326 appearances**. The second dog variant shares the living artwork. **252 profiles and 253 appearances** changed plates. There are 240 new illustrations across 15 source sheets. The final default mapping uses 283 distinct plates, including shared art for compatible relatives and variants. A custom creature with no recognized profile can still use generic remains.

Each row below links to living art, the old plate from commit `3244d4d1`, the current plate and a crop of the actual public diorama. The footprint caption is the bounding grid size. Crops fit individual footprints, so their apparent size across different rows is not a common scale. The [manifest](review/list.json) records the canonical ID, variant, name, art key, both plates and footprint geometry. The numbered JSON files preserve the input order and art directions for the adjacent illustrated sheets.

| Comparison sheet | Reviewed | Changed |
| --- | ---: | ---: |
| [Crocodilo – Mastodonte](review/review-0.png) | 40 | 26 |
| [Polvo gigante – Furioso](review/review-40.png) | 40 | 33 |
| [Caçador de recompensas – Potead médio](review/review-80.png) | 40 | 31 |
| [Potead grande – Lindworm](review/review-120.png) | 40 | 36 |
| [Mantícora – Unicórnio](review/review-160.png) | 40 | 37 |
| [Fogo-fátuo – Lodo de sangue](review/review-200.png) | 40 | 30 |
| [Lodo ectoplásmico – Matriarca dos Ratos da Geada](review/review-240.png) | 40 | 30 |
| [Rói-Ossos – Elemental da Água](review/review-280.png) | 40 | 26 |
| [Elemental Maior da Água – Ceifador](review/review-320.png) | 6 | 4 |

The first pass found generic human remains on apes and mermaids, unrelated animal bodies, mismatched colors on slimes and spiders, and lost armor or headgear on undead. The second pass used the rendered map to adjust shallow silhouettes and their shadows, including the sea serpent, giant slug and purple worm. The packer flags three source cells touching a margin. Velociraptor, Skeljaskrimsli and the giant tiger beetle were checked in their packed and projected forms. No neighboring body is visible in those cells.

## Adjudication boundaries

- The existing sheet calculator prices delivery, upcasts, combined effects, available discounts and Sorcerer HP payments. Failed casts still spend resources. Reported damage is separate from cost. A player chooses critical benefits. The desk does not advance turns or roll countdowns.
- Burn, Zap, Freeze, Frostburn, Leech, Missile, Cure and Hymn have dedicated handling. Other spells use the available damage, cost and status data. The GM handles terrain creation, delayed triggers, ongoing concentration, unusual eligibility, and compound text such as item destruction. The table can record conditions and durations. Recheck a changed target before confirming.
- Confirm the damage type, material, relic exceptions, and conditional profile entries such as dragon color when the saved sheet does not determine them. The GM handles situational riders, resource decisions outside the shared snapshot, and custom effects. A plain attack with no type uses neutral feedback.
- Changes affect the campaign copy only. Player-owned sheets retain their own inventories and resources. Both participants need map markers for a visible attack, and the public display filters hidden markers. Reduced motion suppresses the effect. Current remains persist in the save while attack events do not.

## Verification record

The [earlier manual confirmation](review/confirm-death.png) is preserved for comparison. The automatic death workflow passed 168 focused domain tests and 12 browser scenarios covering the local desk, simulated cloud campaigns and player display.

### Earlier catalog checks

- The production build, boundary scan and 79 integration checks passed. The larger GM and League run found two out-of-date portable examples. Both archives now include the added hero fields, with the encounter data unchanged. The follow-up run passed all 609 cases in the ten selected files.
- 34 browser cases passed across combat, presentation and tactical assistance. A separate 35th case verified that copying a defeated creature preserves its state through reload and copying the original profile produces a living creature.
- A catalog test round-trips all 326 appearances through a GM backup, verifies both English and Portuguese public frames and checks restoration on positive HP. The final focused run passed 18 combat and remains checks.
- The installed offline session and five offline Ruinous League scenarios passed. The latter cover resumed physical attacks, critical casts, enemy casting, cube selection and shield defense.
- In the last development run the eight-target public presentation took a median 75.8 ms and a 95th percentile of 106.7 ms over 24 samples on this machine. This stress measurement is separate from network latency.

## Reproduce

Run `node scripts/player-art/remains.mjs --check` from the repository root. Start the development server and set `REVIEW_URL` to its root URL if it differs from `http://127.0.0.1:4818/`. Run `node --import tsx scripts/player-art/review-remains.mjs test-results/remains` to recreate the nine sheets with the baseline commit available locally. The combat walkthrough lives in `tests/e2e/gm-offense.spec.ts`, with rule and transaction cases in `tests/gm-offense.test.ts`.
