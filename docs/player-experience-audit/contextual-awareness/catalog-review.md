# Capability review by catalog entry

Scope is the catalog and player surfaces at `full-stack-preview` `f64fa85`. Each table enumerates the corresponding live catalog. “Where to look” uses the existing display and visibility paths. “Placement” is an editorial recommendation for a character who has the entry. Catalog presence establishes availability of rules text. Current mechanical integration is stated only when traced. The browser sample and evidence boundaries are in the [main report](README.md). Sources use printed Alpha 5 page numbers and identify preview or homebrew content.

## Ancestries and traits

| Ancestry | All catalog traits | Context to preserve or surface | Source |
| --- | --- | --- | --- |
| Dwarf · `dwarf` | Darksight, Sturdy, Tough | Armor and HP origin. Saves for Sturdy. senses beside vision and scouting. | p. 24 |
| Frost Kindled · `frost-kindled` | Ice Affinity, Frost Form | Freeze delivery affinity in casting. Cold reduction in Saves/Armor. | Spellbook Preview |
| Centaur · `centaur` | Burden Bearer, One with Nature, Swift | Carry capacity in Inventory. chosen training in Skills. Swift in Speeds. | Spellbook Preview |
| Draken · `draken` | Breath Attack, Scale, Draconic Resilience | Saves for elemental resistance. Armor for Scale. keep Breath trigger and dice together in Attacks. | p. 25 |
| Changeling · `changeling` | Beguiler, Doppelgang | Influence for Beguiler. Focus and disguise use for Doppelgang. | Spellbook Preview |
| Elf · `elf` | Ascendancy, Elven Eyes, Naturally Attuned | Detect and training origins in Skills. chosen cast skill and once-per-Round discount in spell context. | p. 24 |
| Goblin · `goblin` | Darksight, Nimble, Scavenger | Senses for Darksight. Reflex for Nimble. Scavenger beside the effect it changes. | p. 26 |
| Golem · `golem` | Antimagic Susceptible, False Life, Constructed Body | Armor/immunities and healing origin. explain False Life and anti-magic consequence contextually. | Spellbook Preview |
| Grimalkin · `grimalkin` | Claws, Darksight, Righting Reflex | Claws in Attacks. climb and standing/landing consequences in Speeds. senses beside vision. | Spellbook Preview |
| Harpy · `harpy` | Harpy Flight, Enthralling Song | Fly/Focus for flight and load conditions. casting for Enthralling Song and voice focus. | Spellbook Preview |
| Halfling · `halfling` | Fearless, Nimble, Tricksy | Saves for Fearless/Nimble. Recovery for Tricksy with actual Luck result. | p. 25 |
| Human · `human` | Aptitude, Strong Potential | Training and attributes explain their own choice origin. | p. 23 |
| Flame Kindled · `flame-kindled` | Fire Affinity, Flame Form | Burn delivery affinity in casting. Fire reduction in Saves/Armor. | Spellbook Preview |
| Fiend · `fiend` | Darksight, Abyssal Magics, Devilish Resilience | Senses. chosen spell and skill/affinity in casting. exact damage type in resistance marker. | Spellbook Preview |
| Kobold · `kobold` | Darksight, Pack Instincts, Trap Craft | Senses, Pack Instincts at eligible attacks, Trap Craft under Craft and exploration. | Spellbook Preview |
| Lepus · `lepus` | Jumper, Spry, Swift | Speeds for Jumper, Spry and Swift. show the trigger beside the relevant movement option. | Spellbook Preview |
| Water Kindled · `water-kindled` | Water Affinity, Aquatic | Aqua delivery affinity in casting. Swim and aquatic restrictions in Speeds. | Spellbook Preview |
| Orc · `orc` | Darksight, Beefy, Hulking | Senses for Darksight. show the Beefy choice through the granted perk. show Hulking where size changes a known profile. | p. 26 |
| Spark Kindled · `spark-kindled` | Shock Affinity, Lightning Form | Zap delivery affinity in casting. Shock reduction in Saves/Armor. | Spellbook Preview |
| Air Kindled · `air-kindled` | Air Affinity, Jetstream | Gust delivery affinity in casting. Jetstream near Speeds with player-declared prerequisites. | Spellbook Preview |
| Acid Kindled · `acid-kindled` | Acid Affinity, Amorphous, Corrosive Form | Goop delivery affinity in casting. Amorphous in crawl/obstacle movement. Acid reduction in Saves/Armor. | Spellbook Preview |

Current surfaces are ancestry reference and acquired Play Perks, with visibility controlled per trait and character. Trained skills, innate casting, defenses, movement modes and HP can already appear through their derived outputs. Pack Instincts, vision prerequisites and situational form/flight constraints still require the player and GM to establish the circumstances. [People source](../../../packages/rulebook/src/people.ts#L152) · [Derivation](../../../packages/domain/src/character.ts#L138) · [Default perk visibility](../../../apps/web/src/sheet/perk-play-visibility.ts) · [Ancestry scenario matrix](../../../tests/build-matrix.test.ts)

## Class feature coverage

Names below cover every feature returned by the current level-10 derivation for each class. The level shown is the most recent listed grant or progression step. Consult the class source for first availability and intermediate scaling. Jester can gain four additional borrowed features across its two initial paths and two possible finales. The [class-by-class assessment](README.md#2-class-by-class-assessment) identifies which of these warrant an extra reminder.

| Class | Features returned by the current derivation · latest listed level | Source |
| --- | --- | --- |
| Alchemist · `alchemist` | Alchemy 1, Catalyze 1, Eureka 10, Potency 8, Mix 6, Prima Materia 10 | p. 29 |
| Barbarian · `barbarian` | Rage 1, Wrath 1, Aggressor 10, Rip and Tear 8, Bloodthirsty 6, Rancor 10 | p. 31 |
| Bard · `bard` | Virtuoso 1, Well-Versed 1, Overtuned 10, Audacity 8, Enjoy the Silence 6, Climax 10 | p. 33 |
| Jester · `jester` | Archetype: Hybrid 10, Sickle & Lute 1, Mockery 1, Tricky Maneuvers 2, Lucky Streak 4, Sickle & Lute Enhancement 6, Perfect Goad 8, Finale 10 · Borrowed: Virtuoso, Sneak Attack, Climax or Lethal Weapon | Spellbook Preview |
| Dancer · `dancer` | Step Up 1, Footloose 1, Evasive 10, Captivator 8, Don’t Stop Me Now 6, Double Time 10 | p. 35 |
| Druid · `druid` | Primal Mystic 1, Feral Shift 1, Tempest Within 10, Savagery 8, Beast Mode 6, Force of Nature 10 | p. 37 |
| Fighter · `fighter` | Fighting Style 8, Momentum 1, Valor 10, Muster for Battle 6, Harrying 10 | p. 39 |
| Gunslinger · `gunslinger` | Deadeye 1, Shooting Irons 1, Bad Medicine 10, Grit 8, Headshot 6, High Noon 10 | p. 41 |
| Hunter · `hunter` | Hunter’s Mark 1, Survivalist 1, Rover 10, Lethal Precision 8, Killer Instinct 6, Apex Predator 10 | p. 43 |
| Luminary · `luminary` | Theurgy 1, Radiant Healer 1, Overheal 2, Ever-Cure 8, Revivify 6, Life-Giver 10 | p. 45 |
| Magus · `magus` | Arcanum 1, Enspell 1, Spell Parry 10, Arcane Surge 8, Esoteric Flow 6, Sword & Sorcery 10 | p. 47 |
| Merchant · `merchant` | Deep Pockets 1, Gold Sink 1, Line Goes Up 10, Diamond Hands 8, Opportunist 6, Midas Touch 10 | p. 49 |
| Pugilist · `pugilist` | Fisticuffs 1, Rope-a-Dope 1, Haymaker 10, Moxie 8, Title Holder 10 | p. 51 |
| Revelator · `revelator` | Righteous 1, Nimbus 1, Lay on Hands 10, Paragon’s Aura 8, Divine Resolve 6, Holy Diver 10 | p. 53 |
| Rogue · `rogue` | Sneak Attack 1, Infiltrator 1, Evasive 10, Knack 8, Agile Maneuver 6, Lethal Weapon 10 | p. 55 |
| Sorcerer · `sorcerer` | Glamour 1, Tap 1, Quickening 10, Spell-Slinger 8, Twinned Spell 6, Overpowered 10 | p. 57 |
| Vanguard · `vanguard` | Crowd Control 1, Stalwart 1, Wall 10, Indestructible 8, Armored Titan 6, Force Unrelenting 10 | p. 59 |
| Witch · `witch` | Occultist 1, Hex 1, Widdershins 10, Grudge Bearer 8, Soul Link 6, Misery Business 10 | p. 61 |
| Wizard · `wizard` | Spellcaster 1, Page Master 1, Manifold Mind 10, Sculpt Spell 8, Extracurricular 6, Archwizard 10 | p. 63 |

[Base class catalog](../../../packages/rulebook/src/people.ts#L479) · [Progression tables and feature text](../../../packages/rulebook/src/class-reference.json) · [Active and borrowed feature derivation](../../../packages/domain/src/character.ts#L103) · [Perks renderer](../../../apps/web/src/sheet/PlayDetails.tsx#L225)

## Talents

All 108 selectable talents have catalog text. The common in-play route for acquired text is Play → Perks → named row or Manage perks → View all on sheet. A talent with a derived value can be hidden from the default list. That does not establish that its provenance is visible near the resulting value. Target eligibility, table-declared triggers and any time or frequency limits follow the rules text. Each row assigns a primary placement. A pointer from a related statistic is optional when it resolves a specific discovery gap.

| Talent | Source | Additional discovery evidence or caveat | Primary placement |
| --- | --- | --- | --- |
| Natural Instinct · `natural-instinct` | Homebrew | Acquired text explains the conditional Survival substitution; the check context knows the current difficulty, not the source of the clues. | Skill context |
| Abjurer · `abjurer` | p. 64 | Read acquired Perks row for its exact trigger, option or restriction. | Casting or Focus |
| Advancement · `advancement` | p. 64 | Grant is collapsed by default after acquisition. Read the chosen attribute in Stats. | Stats/training provenance |
| Akimbo Trigger · `akimbo-trigger` | p. 64 | Read acquired Perks row for its exact trigger, option or restriction. | Attacks or attack detail |
| Ambusher · `ambusher` | p. 64 | Read acquired Perks row for its exact trigger, option or restriction. | Attacks or attack detail |
| Animal Companion · `animal-companion` | p. 64 | Perks header exposes registration; registered abilities belong with the profile. | Creature profile or registration |
| Arcane Artisan · `arcane-artisan` | p. 64 | General/Alchemy crafting exposes eligible Mana substitution. | Inventory, equipment or tools |
| Archaeologist · `archaeologist` | p. 64 | Read acquired Perks row for its exact trigger, option or restriction. | Armor, Saves or defenses |
| Assured Healer · `assured-healer` | p. 64 | Read acquired Perks row for its exact trigger, option or restriction. | Casting or Focus |
| Athame · `athame` | p. 64 | Read acquired Perks row for its exact trigger, option or restriction. | Inventory, equipment or tools |
| Beat Rush · `beat-rush` | p. 64 | Read acquired Perks row for its exact trigger, option or restriction. | Movement, senses or exploration |
| Bookworm · `bookworm` | p. 67 | Studied Dice counter exists. Acquiring extra dice still needs the Study restriction at the point of reference. | Resources, recovery or help on spending |
| Bravado · `bravado` | p. 67 | Read acquired Perks row for its exact trigger, option or restriction. | Attacks or attack detail |
| Briar Healer · `briar-healer` | p. 67 | Read acquired Perks row for its exact trigger, option or restriction. | Resources, recovery or help on spending |
| Bully · `bully` | p. 67 | Perks exposes an explicit record of an eligible grab. The attack summary changes after declaration. | Attacks or attack detail |
| Cardistry · `cardistry` | p. 67 | Read acquired Perks row for its exact trigger, option or restriction. | Attacks or attack detail |
| Cat-Like Reflexes · `cat-like-reflexes` | p. 67 | Read acquired Perks row for its exact trigger, option or restriction. | Armor, Saves or defenses |
| Celestial Illuminator · `celestial-illuminator` | p. 67 | Read acquired Perks row for its exact trigger, option or restriction. | Casting or Focus |
| Climber · `climber` | p. 68 | Read acquired Perks row for its exact trigger, option or restriction. | Movement, senses or exploration |
| Conjurer · `conjurer` | p. 68 | Registration uses the existing ritual flow and creature profiles. | Creature profile or registration |
| Cross Counter · `cross-counter` | p. 68 | Read acquired Perks row for its exact trigger, option or restriction. | Armor, Saves or defenses |
| Cryptozoologist · `cryptozoologist` | p. 68 | Read acquired Perks row for its exact trigger, option or restriction. | Resources, recovery or help on spending |
| Deft Hands · `deft-hands` | p. 68 | Acquired text states the alternative cost. Expose it alongside eligible Use actions. | Inventory, equipment or tools |
| Diplomat · `diplomat` | p. 68 | Read acquired Perks row for its exact trigger, option or restriction. | Skill context |
| Drunken Master · `drunken-master` | p. 68 | Read acquired Perks row for its exact trigger, option or restriction. | Attacks or attack detail |
| Dusted Knuckle · `dusted-knuckle` | p. 68 | Read acquired Perks row for its exact trigger, option or restriction. | Attacks or attack detail |
| Endless Stamina · `endless-stamina` | p. 68 | Read acquired Perks row for its exact trigger, option or restriction. | Resources, recovery or help on spending |
| Esoteric Recall · `esoteric-recall` | p. 68 | Read acquired Perks row for its exact trigger, option or restriction. | Casting or Focus |
| Extrovert · `extrovert` | p. 68 | Read acquired Perks row for its exact trigger, option or restriction. | Skill context |
| Fallaway Reverse · `fallaway-reverse` | p. 68 | Default-hidden as incorporated. Keep a contextual critical-save explanation. | Armor, Saves or defenses |
| Familiar · `familiar` | p. 68 | Registration uses the existing ritual flow and creature profiles. | Creature profile or registration |
| Favors the Bold · `favors-the-bold` | p. 69 | Read acquired Perks row for its exact trigger, option or restriction. | Resources, recovery or help on spending |
| Fluid Motion · `fluid-motion` | p. 69 | Read acquired Perks row for its exact trigger, option or restriction. | Movement, senses or exploration |
| Gish · `gish` | p. 69 | Spells already supplies a visible weapon-as-focus reminder when applicable. | Casting or Focus |
| Grim Harvest · `grim-harvest` | p. 69 | Read acquired Perks row for its exact trigger, option or restriction. | Casting or Focus |
| Harmonic Resonance · `harmonic-resonance` | p. 69 | Casting quote uses player-selected, equipped instrument and relevant delivery. | Casting or Focus |
| Heavy Arms · `heavy-arms` | p. 69 | Read acquired Perks row for its exact trigger, option or restriction. | Attacks or attack detail |
| Heightened Cognition · `heightened-cognition` | p. 69 | Read acquired Perks row for its exact trigger, option or restriction. | Skill context |
| Heightened Intellect · `heightened-intellect` | p. 69 | Read acquired Perks row for its exact trigger, option or restriction. | Skill context |
| Heightened Magnetism · `heightened-magnetism` | p. 69 | Read acquired Perks row for its exact trigger, option or restriction. | Skill context |
| Ice Knife · `ice-knife` | p. 69 | Read acquired Perks row for its exact trigger, option or restriction. | Casting or Focus |
| Impersonator · `impersonator` | p. 69 | Read acquired Perks row for its exact trigger, option or restriction. | Skill context |
| Infesting Burst · `infesting-burst` | Homebrew | Raised creature selection can expose the supported alternate profile. | Creature profile or registration |
| Infravision · `infravision` | p. 69 | Saves/sense notes can expose Darkvision. Darkness circumstances stay with the GM. | Movement, senses or exploration |
| Inspiring Presence · `inspiring-presence` | p. 69 | Read acquired Perks row for its exact trigger, option or restriction. | Resources, recovery or help on spending |
| Instant Weapon · `instant-weapon` | p. 69 | Read acquired Perks row for its exact trigger, option or restriction. | Attacks or attack detail |
| Knife Juggler · `knife-juggler` | p. 69 | Attacks includes the ranged exception even without an eligible weapon equipped. | Attacks or attack detail |
| Limit Break · `limit-break` | p. 69 | Read acquired Perks row for its exact trigger, option or restriction. | Resources, recovery or help on spending |
| Magical Secret · `magical-secret` | p. 69 | Known spell shows alternative casting skills. Perks can hide the redundant granting text. | Casting or Focus |
| Marksmanship · `marksmanship` | p. 70 | Default-hidden because the ranged profile incorporates the die step. | Attacks or attack detail |
| Master Artisan · `master-artisan` | p. 70 | Read acquired Perks row for its exact trigger, option or restriction. | Inventory, equipment or tools |
| Master Breaker · `master-breaker` | p. 70 | Read acquired Perks row for its exact trigger, option or restriction. | Skill context |
| Master Chef · `master-chef` | p. 70 | Read acquired Perks row for its exact trigger, option or restriction. | Inventory, equipment or tools |
| Medic · `medic` | p. 70 | Acquired text supplies permitted checks and conditions. The target and eligibility stay with the table. | Skill context |
| Medium · `medium` | p. 70 | Read acquired Perks row for its exact trigger, option or restriction. | Ritual or downtime notes |
| Mesmer · `mesmer` | p. 70 | Read acquired Perks row for its exact trigger, option or restriction. | Casting or Focus |
| Mithridatism · `mithridatism` | p. 70 | Read acquired Perks row for its exact trigger, option or restriction. | Armor, Saves or defenses |
| Mounted Combatant · `mounted-combatant` | p. 70 | Read acquired Perks row for its exact trigger, option or restriction. | Attacks or attack detail |
| Necromancer · `necromancer` | p. 70 | Read acquired Perks row for its exact trigger, option or restriction. | Creature profile or registration |
| New Training · `new-training` | p. 70 | Grant is collapsed by default. A skill tooltip can list its recorded training source. | Stats/training provenance |
| Pack Mule · `pack-mule` | p. 70 | Default-hidden because capacity incorporates it. The displayed total can conceal why. | Inventory, equipment or tools |
| Panache · `panache` | p. 70 | Read acquired Perks row for its exact trigger, option or restriction. | Armor, Saves or defenses |
| Patience · `patience` | p. 70 | Read acquired Perks row for its exact trigger, option or restriction. | Armor, Saves or defenses |
| Peerless Athlete · `peerless-athlete` | p. 70 | Read acquired Perks row for its exact trigger, option or restriction. | Movement, senses or exploration |
| Perfect Parry · `perfect-parry` | p. 71 | Read acquired Perks row for its exact trigger, option or restriction. | Armor, Saves or defenses |
| Poisoner · `poisoner` | p. 71 | Read acquired Perks row for its exact trigger, option or restriction. | Attacks or attack detail |
| Protector · `protector` | p. 71 | Read acquired Perks row for its exact trigger, option or restriction. | Armor, Saves or defenses |
| Provoker · `provoker` | p. 71 | Read acquired Perks row for its exact trigger, option or restriction. | Skill context |
| Quality Assurance · `quality-assurance` | p. 71 | Read acquired Perks row for its exact trigger, option or restriction. | Casting or Focus |
| Quick Draw · `quick-draw` | p. 71 | Read acquired Perks row for its exact trigger, option or restriction. | Attacks or attack detail |
| Rally · `rally` | p. 71 | Read acquired Perks row for its exact trigger, option or restriction. | Resources, recovery or help on spending |
| Reanimator · `reanimator` | p. 71 | Existing rituals can register a raised creature. | Creature profile or registration |
| Resourceful · `resourceful` | p. 71 | Read acquired Perks row for its exact trigger, option or restriction. | Inventory, equipment or tools |
| Ricochet · `ricochet` | p. 71 | Read acquired Perks row for its exact trigger, option or restriction. | Attacks or attack detail |
| Ritualist · `ritualist` | p. 71 | Read acquired Perks row for its exact trigger, option or restriction. | Ritual or downtime notes |
| Sage · `sage` | p. 71 | Read acquired Perks row for its exact trigger, option or restriction. | Resources, recovery or help on spending |
| Salbenist · `salbenist` | p. 71 | Read acquired Perks row for its exact trigger, option or restriction. | Attacks or attack detail |
| Scout · `scout` | p. 72 | Read acquired Perks row for its exact trigger, option or restriction. | Movement, senses or exploration |
| Second Wind · `second-wind` | p. 72 | Read acquired Perks row for its exact trigger, option or restriction. | Resources, recovery or help on spending |
| Secret of Mana · `secret-of-mana` | p. 72 | Default-hidden because Mana and the cap incorporate it. | Resources, recovery or help on spending |
| Selfless · `selfless` | p. 72 | Read acquired Perks row for its exact trigger, option or restriction. | Armor, Saves or defenses |
| Sentinel · `sentinel` | p. 72 | Read acquired Perks row for its exact trigger, option or restriction. | Attacks or attack detail |
| Shapechanger · `shapechanger` | p. 72 | Existing Wild Shape/transformation surface carries the related profile where available. | Casting or Focus |
| Sharpshooter · `sharpshooter` | p. 72 | Read acquired Perks row for its exact trigger, option or restriction. | Attacks or attack detail |
| Silver Tongued · `silver-tongued` | p. 72 | Influence help already gives the derived critical threshold. The reroll trigger belongs beside it. | Skill context |
| Situational Awareness · `situational-awareness` | p. 72 | Read acquired Perks row for its exact trigger, option or restriction. | Armor, Saves or defenses |
| Sixth Sense · `sixth-sense` | p. 72 | Read acquired Perks row for its exact trigger, option or restriction. | Armor, Saves or defenses |
| Skirmisher · `skirmisher` | p. 72 | Speed and Reflex consume the known bonuses. The occupied-space exception still needs context. | Movement, senses or exploration |
| Snareroot Trapper · `snareroot-trapper` | p. 72 | Glyph preparation already exposes the alternative when eligible. | Casting or Focus |
| Steady Aim · `steady-aim` | p. 72 | Its stationary-target trigger must remain a declaration, even if a reminder is added. | Attacks or attack detail |
| Storm Raiser · `storm-raiser` | p. 72 | Read acquired Perks row for its exact trigger, option or restriction. | Movement, senses or exploration |
| Strategist · `strategist` | p. 72 | Read acquired Perks row for its exact trigger, option or restriction. | Attacks or attack detail |
| Swimmer · `swimmer` | p. 73 | Read acquired Perks row for its exact trigger, option or restriction. | Movement, senses or exploration |
| Telepath · `telepath` | p. 73 | Existing Focus action is available when supported by the acquired ability. | Movement, senses or exploration |
| Tough · `tough` | p. 73 | Default-hidden because maximum HP incorporates it; distinguish each acquired rank in a breakdown. | Resources, recovery or help on spending |
| Transvection · `transvection` | p. 73 | Read acquired Perks row for its exact trigger, option or restriction. | Casting or Focus |
| Treads Lightly · `treads-lightly` | p. 73 | Read acquired Perks row for its exact trigger, option or restriction. | Movement, senses or exploration |
| Unfailing Guidance · `unfailing-guidance` | p. 73 | Read acquired Perks row for its exact trigger, option or restriction. | Casting or Focus |
| Ungarmax · `ungarmax` | p. 73 | Read acquired Perks row for its exact trigger, option or restriction. | Casting or Focus |
| Vehement Magic · `vehement-magic` | p. 73 | Read acquired Perks row for its exact trigger, option or restriction. | Casting or Focus |
| Vigilance · `vigilance` | p. 73 | Keep the no-sleep exception and its distinct Fatigue rule together in the Rest preview. | Resources, recovery or help on spending |
| Vituperation · `vituperation` | p. 73 | Read acquired Perks row for its exact trigger, option or restriction. | Skill context |
| Wander the Wooded · `wander-the-wooded` | p. 73 | Read acquired Perks row for its exact trigger, option or restriction. | Movement, senses or exploration |
| Water Walker · `water-walker` | p. 73 | Read acquired Perks row for its exact trigger, option or restriction. | Movement, senses or exploration |
| Witchsight · `witchsight` | p. 73 | Existing Focus action is available when supported by the acquired ability. | Movement, senses or exploration |
| Corpse Exploder · `corpse-exploder` | p. 68 | Read acquired Perks row for its exact trigger, option or restriction. | Creature profile or registration |
| Covering Fire · `covering-fire` | p. 68 | Read acquired Perks row for its exact trigger, option or restriction. | Attacks or attack detail |
| Shieldmaster · `shieldmaster` | p. 72 | The Saves modifier list gives the calculated reduction contribution when a weapon with active Defense is equipped. | Armor, Saves or defenses |

[Talent catalog](../../../packages/rulebook/src/people.ts#L973) · [Perks UI](../../../apps/web/src/sheet/PlayDetails.tsx#L225) · [Visibility rules](../../../apps/web/src/sheet/perk-play-visibility.ts) · [Combat context](../../../apps/web/src/sheet/GearSheet.tsx#L240) · [Prior clause-level review](../../archive/play-mechanical-audit/general.md)

## All check skills

| Skill | Use and contextual placement · pp. 20–22 |
| --- | --- |
| Melee · `melee` | Match the weapon and training in Attacks. Read the governing skill in the profile. |
| Brawl · `brawl` | Unarmed weapons, Grapple and Shove. Expose the common maneuver and size rule even when the equipped weapon lacks Grapple. |
| Finesse · `finesse` | Weapons using this skill, lockpicking and theft. Inventory can point from a lockpick to this skill and the task rule. |
| Sneak · `sneak` | Approach unseen, with awareness and light caveats. Use Skills and the existing vision/crawl references. |
| Detect · `detect` | Perceive dangers and avoid surprise. Point to existing search/trap procedures without implying an automatic roll for deliberate inspection. |
| Mysticism · `mysticism` | Supernatural knowledge and relevant casting sources. Keep the ordinary knowledge use visible for noncasters. |
| Survival · `survival` | Tracks and identifying nature, plus navigation and relevant casting. Show acquired travel/tracking talents here. |
| Ranged · `ranged` | Ranged attacks and Close Hinder with hand/loadout exceptions. Put the range interpretation in attack detail. |
| Arcana · `arcana` | Knowledge and applicable casting. Keep the spellcasting options separately sourced. |
| Craft · `craft` | Evaluate, craft, improvise and use nonstandard weapons. Existing tooltip includes craft value per Shift. Link to available inventory tools. |
| Medicine · `medicine` | Ordinary care and relevant talents or alchemy. Preserve distinction between an uncertain check and a declared recovery. |
| Influence · `influence` | Coerce, deceive, negotiate and end hostilities. Existing tooltip can show social critical threshold. Place exact triggers and Luck alternatives here. |
| Leadership · `leadership` | Motivate, practice diplomacy and command the willing. Point to relevant encounter/social rules and acquired perks. |
| Performance · `performance` | Artistic display plus Bard/Jester options where acquired. Include the current check and route to Virtuoso without adding a performance dashboard. |

On desktop the skill list is visible, and the help is revealed by the named button. On mobile the player first opens All skills, then the named help. The browser sample saw a governing-stat abbreviation and a target number, and the Detect popup explained the use and gave page numbers. This route supplies no arithmetic breakdown. Related features are proposed context, not a new validation rule. [Skills source](../../../packages/rulebook/src/character-rules.ts#L10) · [Play skills](../../../apps/web/src/sheet/PlayDetails.tsx#L50) · [Browser data](browser-observations.json)

## Spell and delivery coverage

Every known spell can be inspected in its named Spells row and started in the shared calculator. The detail text carries base effect, amplification, duration and critical outcome where the catalog defines them. Player-declared target eligibility and scene consequences remain at the table. The practical choice cues below are proposed uses for search and disclosure, not new spell categories or adjudication. Some spell IDs also enter item or creature flows. Full per-spell execution was outside this review.

| Spell | Alpha 5 | Discoverable alternative or use | Conditional context |
| --- | --- | --- | --- |
| Adhere · `adhere` | p. 92 | Traversal, positioning or surroundings | Add damage or compare effect/damage in the calculator. Show the short cue in the existing description, then retain the rule text. |
| Amplify · `amplify` | p. 92 | Information, communication or social magic | Read effect and target prerequisites in the row. Show the short cue in the existing description, then retain the rule text. |
| Animate · `animate` | p. 93 | Summon, animate or transform | Read effect and target prerequisites in the row. Show the short cue in the existing description, then retain the rule text. |
| Apoplex · `apoplex` | p. 93 | Damage or battlefield control | Read effect and target prerequisites in the row. Show the short cue in the existing description, then retain the rule text. |
| Aqua · `aqua` | p. 93 | Traversal, positioning or surroundings | Read effect and target prerequisites in the row. Show the short cue in the existing description, then retain the rule text. |
| Babble · `babble` | p. 93 | Information, communication or social magic | Read effect and target prerequisites in the row. Show the short cue in the existing description, then retain the rule text. |
| Beast · `beast` | p. 93 | Summon, animate or transform | Read effect and target prerequisites in the row. Existing form/creature path when applicable. |
| Bless · `bless` | p. 93 | Healing, support or protection | Read effect and target prerequisites in the row. Existing local effect record for supported targets. |
| Blink · `blink` | p. 93 | Traversal, positioning or surroundings | Read effect and target prerequisites in the row. Show the short cue in the existing description, then retain the rule text. |
| Burn · `burn` | p. 93 | Damage or battlefield control | Add damage or compare effect/damage in the calculator. Show the short cue in the existing description, then retain the rule text. |
| Charm · `charm` | p. 93 | Information, communication or social magic | Read effect and target prerequisites in the row. Show the short cue in the existing description, then retain the rule text. |
| Color · `color` | p. 93 | Information, communication or social magic | Read effect and target prerequisites in the row. Show the short cue in the existing description, then retain the rule text. |
| Confuse · `confuse` | p. 94 | Damage or battlefield control | Read effect and target prerequisites in the row. Show the short cue in the existing description, then retain the rule text. |
| Cure · `cure` | p. 94 | Healing, support or protection | Read effect and target prerequisites in the row. Show the short cue in the existing description, then retain the rule text. |
| Disintegrate · `disintegrate` | p. 94 | Damage or battlefield control | Add damage or compare effect/damage in the calculator. Show the short cue in the existing description, then retain the rule text. |
| Dispel · `dispel` | p. 94 | Tools, objects, craft or dispelling | Read effect and target prerequisites in the row. Show the short cue in the existing description, then retain the rule text. |
| Enchant · `enchant` | p. 94 | Tools, objects, craft or dispelling | Read effect and target prerequisites in the row. Existing local effect record for supported targets. |
| Enflesh · `enflesh` | p. 94 | Summon, animate or transform | Add damage or compare effect/damage in the calculator. Show the short cue in the existing description, then retain the rule text. |
| Erupt · `erupt` | p. 94 | Damage or battlefield control | Add damage or compare effect/damage in the calculator. Show the short cue in the existing description, then retain the rule text. |
| Fade · `fade` | p. 95 | Healing, support or protection | Read effect and target prerequisites in the row. Existing local effect record for supported targets. |
| Fear · `fear` | p. 95 | Damage or battlefield control | Read effect and target prerequisites in the row. Show the short cue in the existing description, then retain the rule text. |
| Fog · `fog` | p. 95 | Traversal, positioning or surroundings | Add damage or compare effect/damage in the calculator. Show the short cue in the existing description, then retain the rule text. |
| Forge · `forge` | p. 95 | Tools, objects, craft or dispelling | Read effect and target prerequisites in the row. Show the short cue in the existing description, then retain the rule text. |
| Freeze · `freeze` | p. 95 | Tools, objects, craft or dispelling | Add damage or compare effect/damage in the calculator. Show the short cue in the existing description, then retain the rule text. |
| Frostburn · `frostburn` | p. 95 | Damage or battlefield control | Add damage or compare effect/damage in the calculator. Show the short cue in the existing description, then retain the rule text. |
| Gas · `gas` | p. 95 | Damage or battlefield control | Add damage or compare effect/damage in the calculator. Show the short cue in the existing description, then retain the rule text. |
| Goop · `goop` | p. 95 | Damage or battlefield control | Add damage or compare effect/damage in the calculator. Show the short cue in the existing description, then retain the rule text. |
| Guide · `guide` | p. 95 | Information, communication or social magic | Read effect and target prerequisites in the row. Show the short cue in the existing description, then retain the rule text. |
| Gust · `gust` | p. 95 | Traversal, positioning or surroundings | Read effect and target prerequisites in the row. Show the short cue in the existing description, then retain the rule text. |
| Hold · `hold` | p. 96 | Damage or battlefield control | Read effect and target prerequisites in the row. Show the short cue in the existing description, then retain the rule text. |
| Hymn · `hymn` | p. 96 | Healing, support or protection | Read effect and target prerequisites in the row. Show the short cue in the existing description, then retain the rule text. |
| Junk · `junk` | p. 96 | Tools, objects, craft or dispelling | Read effect and target prerequisites in the row. Show the short cue in the existing description, then retain the rule text. |
| Kinesis · `kinesis` | p. 96 | Traversal, positioning or surroundings | Add damage or compare effect/damage in the calculator. Show the short cue in the existing description, then retain the rule text. |
| Knock · `knock` | p. 96 | Tools, objects, craft or dispelling | Read effect and target prerequisites in the row. Show the short cue in the existing description, then retain the rule text. |
| Leech · `leech` | p. 96 | Healing, support or protection | Add damage or compare effect/damage in the calculator. Show the short cue in the existing description, then retain the rule text. |
| Levitate · `levitate` | p. 96 | Traversal, positioning or surroundings | Read effect and target prerequisites in the row. Show the short cue in the existing description, then retain the rule text. |
| Life · `life` | p. 96 | Healing, support or protection | Read effect and target prerequisites in the row. Show the short cue in the existing description, then retain the rule text. |
| Light · `light` | p. 96 | Information, communication or social magic | Add damage or compare effect/damage in the calculator. Show the short cue in the existing description, then retain the rule text. |
| Mend · `mend` | p. 96 | Tools, objects, craft or dispelling | Read effect and target prerequisites in the row. Show the short cue in the existing description, then retain the rule text. |
| Mirage · `mirage` | p. 97 | Information, communication or social magic | Read effect and target prerequisites in the row. Show the short cue in the existing description, then retain the rule text. |
| Moon · `moon` | p. 97 | Information, communication or social magic | Add damage or compare effect/damage in the calculator. Show the short cue in the existing description, then retain the rule text. |
| Disguise · `morph` | p. 94 | Information, communication or social magic | Read effect and target prerequisites in the row. Show the short cue in the existing description, then retain the rule text. |
| Mute · `mute` | p. 97 | Information, communication or social magic | Read effect and target prerequisites in the row. Show the short cue in the existing description, then retain the rule text. |
| Polymorph · `polymorph` | p. 97 | Summon, animate or transform | Read effect and target prerequisites in the row. Existing form/creature path when applicable. |
| Portal · `portal` | p. 97 | Traversal, positioning or surroundings | Read effect and target prerequisites in the row. Show the short cue in the existing description, then retain the rule text. |
| Raise · `raise` | p. 97 | Summon, animate or transform | Read effect and target prerequisites in the row. Existing form/creature path when applicable. |
| Rust · `rust` | p. 97 | Tools, objects, craft or dispelling | Add damage or compare effect/damage in the calculator. Show the short cue in the existing description, then retain the rule text. |
| Shade · `shade` | p. 97 | Traversal, positioning or surroundings | Read effect and target prerequisites in the row. Show the short cue in the existing description, then retain the rule text. |
| Shrink · `shrink` | p. 97 | Summon, animate or transform | Read effect and target prerequisites in the row. Show the short cue in the existing description, then retain the rule text. |
| Sleep · `sleep` | p. 98 | Damage or battlefield control | Read effect and target prerequisites in the row. Show the short cue in the existing description, then retain the rule text. |
| Speak · `speak` | p. 98 | Information, communication or social magic | Read effect and target prerequisites in the row. Show the short cue in the existing description, then retain the rule text. |
| Sprout · `sprout` | p. 98 | Traversal, positioning or surroundings | Add damage or compare effect/damage in the calculator. Show the short cue in the existing description, then retain the rule text. |
| Tempo · `tempo` | p. 98 | Healing, support or protection | Read effect and target prerequisites in the row. Existing local effect record for supported targets. |
| Terraform · `terraform` | p. 98 | Traversal, positioning or surroundings | Add damage or compare effect/damage in the calculator. Show the short cue in the existing description, then retain the rule text. |
| Truth · `truth` | p. 98 | Information, communication or social magic | Read effect and target prerequisites in the row. Show the short cue in the existing description, then retain the rule text. |
| Ward · `ward` | p. 98 | Healing, support or protection | Read effect and target prerequisites in the row. Existing local effect record for supported targets. |
| Zap · `zap` | p. 98 | Damage or battlefield control | Add damage or compare effect/damage in the calculator. Show the short cue in the existing description, then retain the rule text. |
| Doom · `doom` | p. 94 | Damage or battlefield control | Read effect and target prerequisites in the row. Show the short cue in the existing description, then retain the rule text. |
| Hand · `hand` | p. 95 | Traversal, positioning or surroundings | Add damage or compare effect/damage in the calculator. Show the short cue in the existing description, then retain the rule text. |
| Missile · `missile` | p. 97 | Damage or battlefield control | Add damage or compare effect/damage in the calculator. Show the short cue in the existing description, then retain the rule text. |

| Delivery | Current entry | Discovery cue to show in the same control |
| --- | --- | --- |
| Aura | 2 base Mana | Show shape/target rule and the selected scale beside the price. |
| Cone | 2 base Mana | Show shape/target rule and the selected scale beside the price. |
| Cubo | 1 base Mana | Show shape/target rule and the selected scale beside the price. |
| Imbuir | 0 base Mana | Differentiate preparation, trigger and cost. |
| Glifo | 2 base Mana | Differentiate preparation, trigger and cost. |
| Linha | 2 base Mana | Show shape/target rule and the selected scale beside the price. |
| Remota | 0 base Mana | Show shape/target rule and the selected scale beside the price. |
| Esfera | 2 base Mana | Show shape/target rule and the selected scale beside the price. |
| Toque | 0 base Mana | Show shape/target rule and the selected scale beside the price. |

[Spells and delivery catalog](../../../packages/rulebook/src/magic.ts) · [Play Spells](../../../apps/web/src/sheet/PlayDetails.tsx#L89) · [Calculator](../../../apps/web/src/sheet/SpellDeliveryCalculator.tsx) · [Local effect IDs](../../../packages/domain/src/sheet-tracking.ts#L44)

## Equipment properties and profile fields

| Property · p. 76 | Existing source or surface | Question the disclosure should answer |
| --- | --- | --- |
| Cleave | Weapon/attack details | Who can be affected by the extra strike and what must I decide? |
| Defense | Weapon/attack details and defensive notes | When can I reduce damage, which die applies, and does an acquired feature change it? |
| Grapple | Weapon/attack details | Which skill and size limits apply, and what is my non-weapon alternative? |
| Keen | Weapon/attack details and derived critical threshold | What is the current critical threshold and which weapon/class modifier produced it? |
| Long | Weapon/attack details | What reach does this grip and weapon give me? |
| Thrown | Weapon/attack details and item use | Can I throw this copy, at what range and with what known exception? |
| Vicious | Weapon/attack details and effective damage | Which dice explode and does an acquired feature change when? |

| Remaining equipment characteristics | Current surface or derived outcome | Best extra context |
| --- | --- | --- |
| Melee/Brawl/Finesse/Ranged skill, one/two-hand/versatile grip, reach and target range, fixed/die damage, ammo type and stock | Attack rows, their details and inventory. The equipped profile can differ from the catalog. | Summarize cutoffs, training conditions and the actual copy only where they alter this attack. Keep improvised profile selection and situational ammo handling declared. |
| Armor rating, required Might, weight and Reflex/Speed consequences | Equipment details, tracked armor, Reflex note and derived Restrained. | Tap the armor value for equipped contribution and active modifiers. Separate ignoring Armor from applying a specific resistance. |
| Inventory slots, pack/capacity, unit/quantity, carried vs stored, wear, focus/instrument hand, source material, price and craft prerequisites | Inventory item/equipment and crafting dialogs. | Point to tool, stock, focus or legal hand choice where it blocks an action. Show totals next to source breakdown in a disclosure. |
| Transport/transport bonus, travel speed, stationary items, services and clothing | Catalog and item details. Encumbrance and some equipped effects are derived. | Link from Travel or inventory detail only for owned/applicable equipment. Do not infer access, routing or use. |
| Metals and weapon/armor exceptions | Material attached to item profile, Weapon and Armor detail. | Show the actual item’s material rule, not all nine metals in Play. |
| Bound, Fabled, Consumable and Cursed relic traits, effective/temporary powers, charges, anchors | Item detail and per-copy equipment state. Some effects contribute to statistics and some have recorded use. | Explain binding and use at the chosen copy. Link any applied contribution back from the dependent stat. Explain GM/target-dependent powers as text. |
| Alchemy potency, effect/target, quantity, countdown dice, variants, charges and catalyst rules | Formula, item-use review, crafting planner and Equipment Countdown where supported. | Keep cost and resulting copy in the existing review. Expose declaration and manual physical dice as options. Never tick a countdown. |

Material rows checked: Adamant, Bronze, Cold Iron, Gold, Iron, Silver, Mythral, Orichalcum, Steel. [Weapon and equipment catalog](../../../packages/rulebook/src/gear.ts#L158) · [Relic power catalog](../../../packages/rulebook/src/relic-powers.ts#L153) · [Equipment disclosure](../../../apps/web/src/sheet/EquipmentReference.tsx) · [Copy-specific controls](../../../apps/web/src/sheet/EquipmentInstanceDetails.tsx) · [Alchemy applies by item or source](../../../packages/rulebook/src/magic.ts#L846)

### Materials, relic powers and alchemical forms

| Material · p. 74 | What the owned-item or stat detail should explain |
|---|---|
| Adamant | Added equipment burden and the applicable Armor or damage bonus. |
| Bronze | Ordinary material identification and value. |
| Cold Iron | The Fae weakness exception depends on the target. Preserve the documented player-Elf table decision. |
| Gold | Explicit handling of weapon countdown or armor wear. Show the recorded value and who declares the damage/use. |
| Iron | Ordinary material identification and value. |
| Silver | Target-type immunity exception in the attack detail. The GM supplies the target type. |
| Mythral | Reduced equipment burden and weapon die step in the same profile. |
| Orichalcum | Increased equipment burden and weapon die step in the same profile. |
| Steel | Ordinary material identification and value. |

The 65 relic powers are grouped below by the most relevant secondary surface. The owned copy’s detail is the primary reading location for all of them. A proposed placement for a power does not establish that it currently modifies the corresponding stat. The UI can display base and effective power and distinguish recorded and manual effects.

| Secondary surface | Every power in that group · pp. 100–102 | What the player should discover |
|---|---|---|
| Attacks and weapon properties | Ace Cleave, Ace Grapple, Ace Keen, Ace Thrown, Ace Vicious, Bane, Weapon Bonus, Precision, Smite, Soul Eater, Visceral, Vorpal, Burning, Lifesteal, Manasteal, Piercing | Applicable property or roll, trigger and resulting reminder at the equipped weapon. Effects involving a recipient or enemy outcome remain declared. |
| Armor, Saves and defense | Ace Defense, Armor Bonus, Protection Bonus, Protection against beings, Bravery, Clarity, Repulsing, Resistance, After-Image | Exact Armor/Saves contribution if known. Show any condition, target or defensive trigger as text. |
| Cast, Focus or item-use review | Trinket Bonus, Benediction, Blasting, Wish-Granting, Store Spell, Unique | Item source, known restrictions and any applicable charges or alternatives in the same quote or item detail. GM adjudicates open-ended effects. |
| Speeds and movement rules | Blinking, Climbing, Clinging, Displacement, Flying, Jumping, Levitation, Swiftness, Waterwalk, Webwalk, Aqua Lung | Explain granted modes or usable options. Mention conditions on the movement and use the domain’s speed only when it has one. |
| Skills, senses and exploration | Detection, Nightvision, Echolocation, Sense Life, Sense Valuables, Tremors, Telepathy, True-Seeing, Ambassador, Darkness, Invisibility, Moonlit, Radiant, Warning | Make the relevant sense, light, stealth or social use discoverable. Leave the effects of terrain, people and hidden details to the GM. |
| Equipment state and inventory | Holding, Infinite, Loyalty | Actual held/carrying change or relevant use option tied to the correct copy. |
| Curse help on owned equipment | Anger, Cowardice, Doom, Gullibility, Vulnerability, Weakness | Display the applicable bound item cue using existing visibility and reveal rules. Never infer that a curse has triggered. |

Alchemy forms present in the 86 item records include Acid, Consumable, Explosive, Potion, Preparation, Torch, Poison and Oil. Some records do not specify a kind. Inspect the item’s dedicated rule rather than assume that all uses share a single delivery: thrown or weapon-applied effects belong by Attacks/Use, ingestible effects in item-use or recovery review, preparations and crafting in their existing tool contexts, and illumination in the owned item and exploration context. Focus, countdown values, item quantities and formulas can be read or explicitly updated as applicable.

[Material profiles](../../../packages/rulebook/src/gear.ts#L237) · [Relic power entries](../../../packages/rulebook/src/relic-powers.ts#L153) · [Relic state and item casting](../../../packages/domain/src/relic-equipment.ts) · [Alchemy use and catalog](../../../packages/rulebook/src/magic.ts#L906)

## All conditions

| Condition · p. 11 | Where to read now | Primary contextual placement |
| --- | --- | --- |
| Berserk · `berserk` | Condition chip if active, add/inspection UI where eligible, plus guide. | Attacks, Spells and Focus |
| Blinded · `blinded` | Condition chip if active, add/inspection UI where eligible, plus guide. | Vision and situational handling |
| Burning · `burning` | Condition chip if active, add/inspection UI where eligible, plus guide. | Condition chip and player-declared damage |
| Charmed · `charmed` | Condition chip if active, add/inspection UI where eligible, plus guide. | Condition chip and affected target |
| Confused · `confused` | Condition chip if active, add/inspection UI where eligible, plus guide. | Skills, Saves and the condition chip |
| Dazed · `dazed` | Condition chip if active, add/inspection UI where eligible, plus guide. | Movement and Focus |
| Fatigued · `fatigued` | Fatigue resource help and threshold note. | Resources, load and movement/Rush |
| Frightened · `frightened` | Condition chip if active, add/inspection UI where eligible, plus guide. | Damage detail and condition chip |
| Incapacitated · `incapacitated` | Condition chip if active, add/inspection UI where eligible, plus guide. | Movement, Skills, Reflex and Focus |
| Invisible · `invisible` | Condition chip if active, add/inspection UI where eligible, plus guide. | Vision and situational handling |
| Paralyzed · `paralyzed` | Condition chip if active, add/inspection UI where eligible, plus guide. | Movement, Skills, Reflex and Focus |
| Prone · `prone` | Condition chip if active, add/inspection UI where eligible, plus guide. | Movement, attacks and Reflex |
| Restrained · `restrained` | Condition chip if active, add/inspection UI where eligible, plus guide. | Movement, attacks and Reflex |
| Sickened · `sickened` | Condition chip if active, add/inspection UI where eligible, plus guide. | Healing/Recovery and condition notes |
| Suffocating · `suffocating` | Condition chip if active, add/inspection UI where eligible, plus guide. | Fatigue and visible roll reminder |
| Unconscious · `unconscious` | Condition chip if active, add/inspection UI where eligible, plus guide. | Movement, Skills, Reflex and Focus |
| Vulnerable · `vulnerable` | Condition chip if active, add/inspection UI where eligible, plus guide. | Attack/Saves detail and source chip |

[Condition catalog](../../../packages/rulebook/src/status.ts) · [Condition UI](../../../apps/web/src/sheet/PlayConditions.tsx) · [Derived condition rules](../../../packages/domain/src/sheet-tracking.ts#L195)

## All Player Guide topics

| Guide chapter | Topic | Printed pages | Suggested sheet entry |
| --- | --- | --- | --- |
| Testes e Sorte | Testes, dificuldade e críticos | 7, 8, 21, 22 | Skills and Luck help, then Guide. |
| Testes e Sorte | Vantagem e Desvantagem | 8 | Skills and Luck help, then Guide. |
| Testes e Sorte | Pontos de Sorte | 8, 10, 22 | Skills and Luck help, then Guide. |
| Testes e Sorte | Dados, explosões e contagens regressivas | 7, 191 | Skills and Luck help, then Guide. |
| Atributos, perícias e Resistências | Atributos e treinamentos | 8, 20, 21 | Stats, Skills and Saves provenance. |
| Atributos, perícias e Resistências | Perícias | 20, 21, 22 | Stats, Skills and Saves provenance. |
| Atributos, perícias e Resistências | Fortitude, Reflexo e Vontade | 14, 22, 76 | Stats, Skills and Saves provenance. |
| PV, dano e recuperação | Pontos de Vida, Armadura, imunidades e fraquezas | 8, 20 | Resources and recovery for actual consequences. |
| PV, dano e recuperação | Descanso, Pausa e Fadiga | 10, 11 | Resources and recovery for actual consequences. |
| PV, dano e recuperação | Frio e calor intensos | 10 | Resources and recovery for actual consequences. |
| Combate, movimento e distâncias | Rodada, turno e Ação | 10, 12, 190 | Attacks and Speeds for universal options; Guide for full procedures. |
| Combate, movimento e distâncias | Alcance, áreas, visão e sentidos | 9 | Attacks and Speeds for universal options; Guide for full procedures. |
| Combate, movimento e distâncias | Velocidade, terreno, quedas e montarias | 13, 21 | Attacks and Speeds for universal options; Guide for full procedures. |
| Combate, movimento e distâncias | Espaços, flanquear e recuar | 12, 13 | Attacks and Speeds for universal options; Guide for full procedures. |
| Armas e ataques | Ataques e empunhaduras | 12, 76 | Attacks and the owned equipment row. |
| Armas e ataques | Golpe Amplo | 76 | Attacks and the owned equipment row. |
| Armas e ataques | Defesa | 76 | Attacks and the owned equipment row. |
| Armas e ataques | Agarrar | 13, 76 | Attacks and the owned equipment row. |
| Armas e ataques | Afiada | 76 | Attacks and the owned equipment row. |
| Armas e ataques | Longa | 76 | Attacks and the owned equipment row. |
| Armas e ataques | Arremessável | 76 | Attacks and the owned equipment row. |
| Armas e ataques | Brutal | 76 | Attacks and the owned equipment row. |
| Armas e ataques | Improvisar e usar munição | 74, 76 | Attacks and the owned equipment row. |
| Condições | Em Fúria | 11 | Active chip and affected stat; Guide for inactive conditions. |
| Condições | Cego | 11 | Active chip and affected stat; Guide for inactive conditions. |
| Condições | Em Chamas | 11 | Active chip and affected stat; Guide for inactive conditions. |
| Condições | Enfeitiçado | 11 | Active chip and affected stat; Guide for inactive conditions. |
| Condições | Confuso | 11 | Active chip and affected stat; Guide for inactive conditions. |
| Condições | Atordoado | 11 | Active chip and affected stat; Guide for inactive conditions. |
| Condições | Fadiga | 11 | Active chip and affected stat; Guide for inactive conditions. |
| Condições | Amedrontado | 11 | Active chip and affected stat; Guide for inactive conditions. |
| Condições | Incapacitado | 11 | Active chip and affected stat; Guide for inactive conditions. |
| Condições | Invisível | 11 | Active chip and affected stat; Guide for inactive conditions. |
| Condições | Paralisado | 11 | Active chip and affected stat; Guide for inactive conditions. |
| Condições | Caído | 11 | Active chip and affected stat; Guide for inactive conditions. |
| Condições | Contido | 11 | Active chip and affected stat; Guide for inactive conditions. |
| Condições | Enjoado | 11 | Active chip and affected stat; Guide for inactive conditions. |
| Condições | Sufocando | 11 | Active chip and affected stat; Guide for inactive conditions. |
| Condições | Inconsciente | 11 | Active chip and affected stat; Guide for inactive conditions. |
| Condições | Vulnerável | 11 | Active chip and affected stat; Guide for inactive conditions. |
| Exploração, viagem e atividades entre aventuras | Tempo e rituais | 10, 16, 17 | Crawl/Travel, relevant skill and contextual downtime links. |
| Exploração, viagem e atividades entre aventuras | Investigar, abrir portas e lidar com armadilhas | 10, 16, 17 | Crawl/Travel, relevant skill and contextual downtime links. |
| Exploração, viagem e atividades entre aventuras | Navegação, ritmo e limite de viagem | 17, 18 | Crawl/Travel, relevant skill and contextual downtime links. |
| Exploração, viagem e atividades entre aventuras | Fabricar, desmontar e construir | 10, 19 | Crawl/Travel, relevant skill and contextual downtime links. |
| Exploração, viagem e atividades entre aventuras | Estudo e Dados de Estudo | 19 | Crawl/Travel, relevant skill and contextual downtime links. |
| Exploração, viagem e atividades entre aventuras | Coletar, caçar e outras atividades | 19 | Crawl/Travel, relevant skill and contextual downtime links. |
| Inventário e equipamentos | Capacidade, espaços e carga | 11, 20, 74, 79, 82 | The existing Inventory item and equipment disclosure. |
| Inventário e equipamentos | Armadura vestida e requisito de Força | 11, 22, 76 | The existing Inventory item and equipment disclosure. |
| Inventário e equipamentos | Equipamentos de metais especiais | 8, 74, 76 | The existing Inventory item and equipment disclosure. |
| Inventário e equipamentos | Relíquias e Vínculo | 99, 100, 101, 102 | The existing Inventory item and equipment disclosure. |
| Conjuração, Mana e Concentração | Lançar um feitiço | 8, 91 | Known spell, Casting or Focus surfaces. |
| Conjuração, Mana e Concentração | Formas de Entrega | 91, 190 | Known spell, Casting or Focus surfaces. |
| Conjuração, Mana e Concentração | Mana, limite e amplificação | 10, 57, 72, 91, 190 | Known spell, Casting or Focus surfaces. |
| Conjuração, Mana e Concentração | Concentração, duração e efeitos contínuos | 10, 91 | Known spell, Casting or Focus surfaces. |
| Conjuração, Mana e Concentração | Foco de Conjuração | 64, 67, 69, 91, 92 | Known spell, Casting or Focus surfaces. |
| Itens alquímicos | Usar, arremessar e aplicar itens alquímicos | 12, 77, 83 | Formula, carried item or crafting review. |
| Itens alquímicos | Fabricar e aprender fórmulas | 19, 29, 83 | Formula, carried item or crafting review. |
| Experiência e progressão | Ganhar XP ou seguir o Destino | 27 | Level control and the existing advancement review. |
| Experiência e progressão | O que muda quando você sobe de nível | 20, 27 | Level control and the existing advancement review. |
| Habilidades de classe e criaturas | Metamorfose e formas do Druida | 37, 97 | Active creature/form and relevant class capability. |
| Habilidades de classe e criaturas | Invocações, familiares e companheiros | 64, 68, 97 | Active creature/form and relevant class capability. |
| Habilidades de classe e criaturas | Recursos e progressão de classe | 27, 29, 41, 47, 57, 63 | Active creature/form and relevant class capability. |

The reference remains the canonical reading location for full procedures. A social Reaction procedure (Alpha 5 p. 12) is distinct from the existing Influence and Leadership summaries. Link table-managed procedure material as a short contextual explanation where appropriate. [Player Guide](../../../packages/rulebook/src/player-guide.ts#L46) · [Search implementation](../../../apps/web/src/sheet/PlayerGuide.tsx) · [Noncombat assessment](README.md#3-general-combat-and-noncombat-capabilities)
