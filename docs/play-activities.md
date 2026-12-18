# Play activities and turn reference

The player declares when an activity is allowed. The standalone sheet never advances a clock. It stores ordinary character choices and tracking data. The GM turn bar uses the selected hero’s combat snapshot and any movement the table has already recorded. My turn has two selectors, Move and Action. They remember the picks while the sheet stays open and leave the character and encounter unchanged.

## Study audit

The player guide’s Study rule permits one choice granted by a class feature. The table covers the class definitions in `packages/rulebook/src/people.ts` and the level features in `class-reference.json`. Initial training, normal advancement perks and stats, automatic grants, ancestry, gear and decisions made while using a power stay in their own controls. An explicit replacement slot for a duplicate class grant is a class choice.

| Class | Study eligibility and limits |
| --- | --- |
| Alchemist | Alchemy formulas at creation and later levels, within the eligible formula list. Catalyze, Eureka, Potency, Mix and Prima Materia grant capabilities. |
| Barbarian | No permanent feature choice. Rage is a combat state. |
| Bard | Well-Versed perk and its specialization. Virtuoso’s benefit is chosen during performance. |
| Dancer | No permanent feature choice. Step Up and Captivator select recipients when triggered. |
| Druid | Primal Mystic spells including later grants. Preserve Polymorph. Beast form is selected at use. |
| Fighter | Fighting Style at levels 1, 4 and 8 with the style eligibility rules. |
| Gunslinger | No permanent feature choice. Deadeye is an attack modifier. |
| Hunter | Survivalist perk with its training restriction. The Mark is a target. |
| Jester | Sickle & Lute at levels 1–5. Both features apply from level 6. Finale chooses Climax or Lethal Weapon at 10. |
| Luminary | Theurgy spells including later grants. Preserve Life. Ever-Cure selects conditions when healing. |
| Magus | Arcanum spells. Preserve the required damage base. Enspell uses the weapon and spell controls. |
| Merchant | No permanent feature choice. Gold Sink and Diamond Hands affect items. |
| Pugilist | No permanent feature choice. Fisticuffs choices resolve when a damage die resolves. |
| Revelator | Righteous spells. Preserve the required damage base. Nimbus is an imbue. |
| Rogue | No permanent feature choice. Sneak Attack applies through eligible weapon rolls. |
| Sorcerer | Glamour spells and later spell grants. Tap, Quickening and other modifications belong to casting. |
| Vanguard | No permanent feature choice. Shove and Defense options resolve in combat. |
| Witch | Occultist spells and eligible Mysticism perk. Hex is an ongoing target. |
| Wizard | Spellcaster spells and later grants. Page Master spends a die separately for a temporary spell. Extracurricular is a successful Cast option. |

`class-choices.ts` checks the current source, allowed option and variant, then derives the proposed character again. It rejects new issues and records a revision so removing levels can rewind a change. The Play planner also protects spells currently in use. A normal Study awards one d6 plus one per copy of Bookworm held at the start.

Esoteric Recall has a separate selector and can change an eligible known spell from another source, including Magical Secret. It respects restricted ancestry lists. The first use is free after Rest. Each additional use needs explicit acceptance of Fatigue. Neither use awards a die.

## Where actions live

- **Attacks** holds natural and equipped attacks, special attack modifiers, Sneak Attack and Deadeye. Prepare Draken breath in the header. Tap the prepared button or the attack to preview 2d6!. Damage rolls consume preparation only after rolling. A player can also release manually or clear preparation in the details. The ancestry description remains available.
- **Spells** controls continual imbues and temporary learning. Weapon rows identify their imbue. Ending Page Master spells previews removal and clears their associated Focus. Casting retains Extracurricular.
- **Creatures** shows command costs beside the registered creature. Registration, HP and creature actions remain together.
- **Speeds** and **My turn** use the movement restrictions and relevant exceptions. Class features and ancestry keep their full descriptions. Existing passive bonuses remain in the derived statistics.
- **Resources** keeps the original correction controls. Study and Rest open previews from the section header. The latest confirmation can be reversed there while its result is unchanged. Rest restores Tap and Recall, and unlocks a Mana potion only if Mana was regained. Breather can include a declared meal roll, Endless Stamina benefit or candle. Equipment and inventory are unchanged.

The Dice tab records the character’s gain or payment. The table resolves external outcomes such as an ally receiving a die, a creature’s weakness, or mixing and crafting items. Clear temporary effects manually. Frequency reminders for a Day, Shift, Scene, Round or Turn never start a timer.

## Checks

`tests/play-activities.test.ts` exercises the catalog, activity plans and turn costs. `tests/class-choices.test.ts` covers prerequisites, revisions and advancement. Browser checks in `tests/e2e/play-activities.spec.ts`, `session-play.spec.ts`, `play-mechanical-implementation.spec.ts`, `play-creatures.spec.ts` and `gm-tactical-assistance.spec.ts` exercise the two surfaces and the existing action controls.