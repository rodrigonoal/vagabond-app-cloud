# Offline NPC names

The [name lists](../packages/domain/src/gm-given-names.ts) contain standalone names. Each row has a display label, masculine, feminine and neutral given names, and an optional set of family names. All sampling happens locally. The [ancestry associations](../packages/domain/src/gm-population.ts) are artistic choices that the GM can override. Ratman uses Portuguese, Dutch and French port traditions. Slime uses short names. The group presets of Titio do Doce start with the mixed Human pool.

## Sources and spelling

The modern Portuguese, Brazilian, Norwegian, German, Dutch, Turkish, Latvian, Polish, Hungarian, Finnish, English, Italian, Spanish and French selections include adapted extracts of the person locales in [Faker 10.1.0](https://github.com/faker-js/faker/tree/v10.1.0/src/locales). See the [license and credit](gm-names-LICENSE.txt). These lists reflect contemporary use within a locale. A name can be shared across languages.

I supplemented the lists by hand. References for historical and modern usage included the [Oxford Lexicon of Greek Personal Names](https://www.lgpn.ox.ac.uk/), [Irish names for children](https://bibliotheque.idbe.bzh/data/cle_202/irish__names__for__children.pdf), [Celtic names recorded for multiple genders](https://heraldry.sca.org/names/multigender/CelticNames.html), [Japanese naming patterns](https://www.gla.ac.uk/media/Media_576597_smxx.pdf#page=196) and [contemporary Japanese examples](https://www.nippon.com/en/articles/-/18363).

The lists mix time periods. Roman and Greek options include historical personal names and modern short forms. Neutral choices sometimes use a familiar short form or a name used across genders in different languages. The labels describe a source of inspiration, without claiming that every name fits every historical period. Japanese, Korean and Hungarian combinations put the family name first. Where a family name would need additional context, such as a parent’s given name, the generator can use a single name. No runtime translation or syllable generation is involved.

## Coverage

The counts below combine all three given-name fields, ignoring exact repeats and surnames. The [unit test](../tests/gm-crowd.test.ts) checks the active rulebook catalog, including homebrew, and exercises all 15 occupations. Players see a name only after the GM opts in.

| Ancestry | Given names | Ancestry | Given names |
| --- | ---: | --- | ---: |
| Human | 596 | Elf | 109 |
| Dwarf | 284 | Hobbit | 221 |
| Orc | 146 | Goblin | 219 |
| Kobold | 220 | Draken | 113 |
| Centaur | 118 | Harpy | 227 |
| Fiend | 109 | Grimalkin | 155 |
| Lepus | 148 | Golem | 114 |
| Changeling | 2313 | Ifrite | 172 |
| Boreal | 175 | Ondino | 150 |
| Sílfide | 226 | Raijin | 113 |
| Slime | 112 | Ratman | 332 |
