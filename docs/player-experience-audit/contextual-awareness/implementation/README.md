# Context-aware Play sheet implementation

Implemented on `full-stack-preview` from the [contextual audit](../README.md) and its [catalog inventory](../catalog-review.md). The Play sheet retains its existing sections, character rules, optional dice roller and explicit record actions. Contextual Guide topics open in the sheet, so players can close the dialog and resume at the same control.

## Coverage

| Audit item | Delivery and verification boundary |
|---|---|
| C01 · Fatigue correction | Moving into Fatigue 5 previews current and maximum HP falling to zero. Cancel keeps the draft intact. **Undo Fatigue 5** restores the previous HP and Fatigue while retaining a later Luck or inventory edit. It is an immediate correction within the current sheet view. [Resources](../../../../apps/web/src/sheet/PlayResources.tsx) · [Regression](../../../../tests/e2e/context-awareness.spec.ts) |
| C02 · Recovery | Breather and Rest compare the current state against the same recovery plan they commit. The dialog shows changed pools, caps and relevant recorded effects. Breather states the nourishment and once-per-Shift requirements with no tracking or lockout. [Plan](../../../../packages/domain/src/sheet-tracking.ts) · [Mobile confirmation](screenshots/recovery-390.png) |
| C03 · Provenance | Skill rows explain the die, target difficulty, training and applicable condition. Stats, Saves, Armor, movement, resources, capacity, attacks, critical thresholds and casting provide practical context and derived contributors. Gear capacity, armor and critical values share the operands used for their domain calculation. [Play](../../../../apps/web/src/App.tsx) · [Character](../../../../packages/domain/src/character.ts) · [Gear](../../../../packages/domain/src/gear.ts) |
| C04 · Equipment | The hand and slot readout in Attacks opens the carried equipment controls. The dialog uses the same hand choices and validity checks as Inventory. It explains the Action or skipped Move cost as a table rule. [Inventory controls](../../../../apps/web/src/sheet/InventoryEquipControls.tsx) |
| C05 · Casting | The help button next to a blocked Calculator explains the hand requirement and opens the equipment controls directly. Known casting restrictions name the active condition. Tap previews current and maximum HP in the existing confirmation. Alternative casting sources and cost calculation still flow through the existing calculator. [Play magic](../../../../apps/web/src/sheet/PlayDetails.tsx) · [Casting review](../../../../apps/web/src/sheet/SpellCastReview.tsx) |
| C06 · Condition sources | The active chip opens existing notes and editable individual sources. Source entries reuse the saved condition format. One chip and one mechanical condition remain active across several records. Sources neither tick nor apply damage. [Conditions](../../../../apps/web/src/sheet/PlayConditions.tsx) |
| C07 · Navigation | The existing mobile jump includes mounted Focus, form, creature and relevant class panels. Referenced rule topics open using the shared Guide catalog and Play dialog. Keyboard focus returns when the dialog closes. [Play navigation](../../../../apps/web/src/App.tsx) · [Guide topics](../../../../apps/web/src/sheet/PlayGuideTopics.tsx) |
| C08 · Noncombat | Skills, Speeds and Inventory link to actual topics on searching, traveling, tasks, study and craft. Added bilingual search terms point to existing topics. Task viability and the choice to roll belong to the table. [Guide search](../../../../apps/web/src/sheet/PlayerGuide.tsx) |
| C09 · Acquired capabilities | Selected conditional reminders appear in affected skill, movement, attack and recovery disclosures. Existing Perks, equipment, spell, Focus, forms and creature details retain their full text and controls. [Reminders](../../../../apps/web/src/sheet/PlayCapabilityNotes.tsx) · [Full catalog placement](../catalog-review.md) |
| C10 · Resource use | Luck and Studied Dice explain their general uses and applicable class options. A player can still access Study with zero dice and without a Study-related class. [Resource help](../../../../apps/web/src/sheet/PlayResources.tsx) |

The four presentation types reuse current owners. Incorporated benefits explain their derived result in the relevant statistic. Active abilities remain in the controls that record them. Selected conditional triggers sit in the applicable disclosure, with the full description in the named feature. Reference capabilities retain their detail in Perks, item and spell details, or the Guide. The catalog appendix maps these owners for the wider catalog. Contextual reminders are selective.

After the measurements below, the Play sheet dropped the generic attack and skill roll instructions. The Spells header now opens the calculator from **Conjurar** with the Mana accent and sparkle icon. The exploration guide opens with individual rules collapsed and uses a wider dialog on desktop.

### Consequential actions reviewed

- **Fatigue 5:** A new preflight and scoped correction cover the two recorded fields. Decreasing Fatigue later is a separate edit and keeps the normal rules outcome.
- **Tap:** Its existing explicit casting confirmation now shows the HP and max-HP cost. The payment and preview use the same domain patch.
- **Rest, Breather and adding a Focus-blocking condition:** The existing confirmation shows the actual recovery result or whether recorded Focus would end.
- **Other item use and attack rolls:** Item transactions retain their existing copy-specific confirmation. Attack and roll instructions are reference disclosures.

## Before and after

| Task | Baseline | Updated UI |
|---|---|---|
| Read Detect on the tested Wizard | The row showed Difficulty 14. Its tooltip stated how the skill is used. | One selection of the row shows d20, 14, the governing Awareness 6 and the skill’s training status. [Before desktop](../screenshots/current-skills-1440.png) · [After desktop](screenshots/skill-1440.png) · [After mobile](screenshots/skill-390.png) |
| Correct the Fatigue-5 interaction | A plus immediately set HP to zero. A minus lowered Fatigue without restoring HP. | Cancel at the confirmation or undo the committed change while preserving later edits to other fields. [Before](../../screenshots/fatigue-five.png) · [After](screenshots/fatigue-390.png) |
| Read a Breather’s impact | Static rule text served every hero. | The same dialog shows the rule beside the computed HP change. The player can close without spending or healing. [Before](../../screenshots/breather-preview.png) · [After](screenshots/recovery-390.png) |
| Resolve a held-equipment casting block | Open the warning in Attacks, then reach Inventory to alter the loadout. | Open help beside Calculator, read the reason, then equip the focus in the same dialog. The validated route requires zero section changes. [Browser scenario](../../../../tests/e2e/context-awareness.spec.ts) |
| Find or update a condition source | The chip showed a note. Removing a source meant removing the condition and recreating it. | Open the same chip, edit or remove a source and save it. A remaining source keeps the chip active. [Regression](../../../../tests/e2e/session-play.spec.ts) |

The browser walkthroughs measure discoverable controls, transitions, focus, layout and mechanical values. They do not measure first-time player comprehension or requests for help. The existing usability scenario in the audit can be run with recruited players and physical devices. Automated mobile checks use Chromium touch emulation.

### Measurements

The same level-1 Wizard was exercised three times per viewport and version, alternating the previous worktree and the current sheet. Medians are browser-driver elapsed time. Modal animations and harness scheduling affect them. The equipment sample ends when casting becomes available and excludes any manual scroll back.

| Metric | Desktop before → after | Mobile before → after |
|---|---:|---:|
| Detect disclosure appears | 73 → 68 ms | 173 → 127 ms |
| Held equipment is corrected and Calculator becomes available | 460 → 686 ms | 630 → 829 ms |
| Sections crossed during the equipment remedy | 2 → 0 | 2 → 0 |
| Resources panel height | 289 → 289 px | 317 → 317 px |
| Attacks panel height | 312 → 312 px | 402 → 402 px |
| Spells panel height | 253 → 261 px | 311 → 311 px |

The remedy reduces navigation and makes the reason discoverable beside the disabled control. The modal path took longer in the automated timing sample. Across 122 current Play views at 1440 and 390 px, there was no document-level horizontal overflow. The sweep used 40 class fixtures per viewport, covering levels 1 and 10 and both Jester paths, plus a level-1 fixture for each of the 21 ancestries. In the 80 matched class views, median placement of Attacks and Conditions stayed unchanged. Skills moved down a median of 4 px in both viewports. [Raw timing and layout observations](hillclimb.json)

## Validation and limitations

- The production build and all 3,319 Vitest tests passed on Node 24.23.0.
- The desktop and touch scenarios passed with the held-equipment remedy, the Conditions shortcut, keyboard access and focus return, recovery cancellation, and undo after an independent Luck edit. The grouped-skill layout and martial-sheet scenarios also passed on targeted reruns. [Desktop and touch scenarios](../../../../tests/e2e/context-awareness.spec.ts) · [Desktop recovery](screenshots/recovery-1440.png) · [Desktop Fatigue](screenshots/fatigue-1440.png)
- The 391-case Playwright sweep recorded 383 passes, two skips and six failures. Five of the six passed on targeted reruns, including the two assertions updated for the new skill and attack explanations. The remaining failure was the GM Desk map at 844 × 390, whose test also failed on the unchanged baseline.
