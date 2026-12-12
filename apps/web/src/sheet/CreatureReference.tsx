import { druidLevelForBeast } from '@vagabond/rulebook/beasts'
import type { CreatureProfile } from '@vagabond/rulebook/creature-profiles'
import { creatureActions } from '@vagabond/rulebook/creature-actions'
import { creatureDescriptions } from '@vagabond/rulebook/creature-descriptions'
import { perkTitles, spellTitles, titleCase } from '@vagabond/rulebook/editorial-names'
import { BeastReference, beastSize, beastStatText, creatureStatLabels } from './BeastReference'
import { BookPages } from './BookPages'
import { CreatureOverview } from './CreatureOverview'
import { useLanguage, useT } from './language'
import { MechanicalText } from './MechanicalText'

export const creatureUses = {
  druid: [spellTitles.polymorph, 'Polymorph'],
  summon: [perkTitles.conjurer, 'Conjurer'],
  companion: [titleCase(perkTitles['animal-companion']), 'Animal Companion'],
  familiar: [perkTitles.familiar, 'Familiar'],
} satisfies Record<string, [string, string]>
export type BestiaryUse = keyof typeof creatureUses

const typeNames: Record<string, string> = {
  Artificial: 'Artificial', Beast: 'Fera', Cryptid: 'Criptídeo', Fae: 'Feérico', Humanlike: 'Humanoide',
  Outer: 'Extraplanar', Primordial: 'Primordial', Undead: 'Morto-vivo', All: 'Todos',
  Beyonder: 'Ser do Além', Divine: 'Divino', Djinn: 'Gênio', Hellspawn: 'Infernal', Plant: 'Planta',
  Shapechanger: 'Metamorfo', Slime: 'Limo', Wyrm: 'Dragão',
}
const typePattern = /[a-z]+/gi
export function creatureType(type: string, english: boolean) {
  return english ? type : type.replace(typePattern, (part) => typeNames[part] ?? part)
}

export function CreatureMeasures({ hd, hp, variableHp, extra }: { hd?: number | string; hp?: number | string; variableHp?: boolean; extra?: string }) {
  const t = useT()
  const measures = [
    hd !== undefined && <span key="hd" className="reference-measure" data-value="hd">{hd} {t('DV', 'HD')}</span>,
    (hp !== undefined || variableHp) && <span key="hp" className="reference-measure" data-value="hp">
      {variableHp ? t('PV variáveis', 'Variable HP') : <>{hp} {t('PV', 'HP')}</>}
    </span>,
    extra && <span key="extra">{extra}</span>,
  ].filter(Boolean)
  return <span>{measures.map((measure, index) => <span key={index}>{index > 0 && ' · '}{measure}</span>)}</span>
}

export function CreatureReference({ profile, use }: { profile: CreatureProfile; use?: BestiaryUse }) {
  const t = useT()
  const language = useLanguage()
  const english = language === 'en'
  if (profile.beast) {
    const beast = { ...profile.beast, size: profile.size, hp: String(profile.hp) }
    return <BeastReference beast={beast} form={use === 'druid'} familiar={use === 'familiar'} />
  }
  const facts = [
    [t('Dados de Vida', 'Hit Dice'), profile.hd],
    [t('Tamanho', 'Size'), beastSize(profile.size, english)],
    [t('Tipo', 'Type'), creatureType(profile.type, english)],
    [t('Pontos de vida da ficha de criatura', 'Creature stat block HP'), profile.hp],
    ...Object.entries(profile.stats).map(([label, value]) => [t(creatureStatLabels[label], label), beastStatText(value, english)]),
  ]
  const rules = creatureActions[profile.id]
  const overview = creatureDescriptions[profile.id]
  const groups = [
    { title: t('Ações', 'Actions'), entries: rules?.actions },
    { title: t('Habilidades', 'Abilities'), entries: rules?.abilities },
  ]
  return <article className="reference-entry">
    {overview && <CreatureOverview description={overview} />}
    {use === 'druid' && <p className="beast-eligibility">{t('Metamorfose a partir do nível', 'Polymorph from level')} <strong>{druidLevelForBeast(profile.hd)}</strong></p>}
    {use === 'druid' && <p>{t('Por Metamorfose, o alvo conserva seus próprios PV.', 'With Polymorph, the Target keeps its own HP.')}</p>}
    {profile.type.includes('(All)') && <p className="hint">{t('O livro indica “All” no tipo adicional. Confirme com a mesa quais tipos isso abrange.',
      'The book lists “All” as an additional type. Confirm which types it covers with the table.')}</p>}
    <dl className="reference-facts">{facts.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
    {groups.map(({ title, entries }) => entries && <section key={title}>
      <h3>{title}</h3>
      <dl className="reference-abilities">{entries.map(({ [language]: entry }) => <div key={entry.name}>
        <dt>{titleCase(entry.name)}</dt><dd><MechanicalText text={entry.text} /></dd>
      </div>)}</dl>
    </section>)}
    {!rules && <p>{t('Consulte a ficha da criatura na página indicada para ler suas Ações e habilidades.', 'See the creature’s stat block on the cited page for its Actions and abilities.')}</p>}
    {!profile.homebrew && <BookPages pages={[profile.page]} />}
  </article>
}
