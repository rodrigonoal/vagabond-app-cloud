import { druidLevelForBeast } from '@vagabond/rulebook/beasts'
import type { Beast } from '@vagabond/rulebook/beasts'
import { creatureDescriptions } from '@vagabond/rulebook/creature-descriptions'
import { titleCase } from '@vagabond/rulebook/editorial-names'
import { useLanguage, useT } from './language'
import { MechanicalText } from './MechanicalText'
import { CreatureOverview } from './CreatureOverview'
import { beastRuleText, beastSize, beastStatText, creatureStatLabels } from './beast-display'

export { beastSize, beastStatText, creatureStatLabels } from './beast-display'

export function BeastReference({ beast, form = true, familiar = false }: {
  beast: Beast; form?: boolean; familiar?: boolean
}) {
  const t = useT()
  const language = useLanguage()
  const english = language === 'en'
  const overview = creatureDescriptions[beast.id]
  const facts = [
    [t('Tamanho', 'Size'), beastSize(beast.size, english)],
    [t('Dados de Vida', 'Hit Dice'), beast.hitDice],
    [t('Pontos de vida da ficha de fera', 'Beast stat block HP'), beast.hp],
    ...Object.entries(beast.stats).filter(([label]) => Object.hasOwn(creatureStatLabels, label))
      .map(([label, value]) => [t(creatureStatLabels[label], label), beastStatText(value, english)]),
  ]
  return <article className="reference-entry">
    {overview && <CreatureOverview description={overview} />}
    {form && <p className="beast-eligibility">{t('Metamorfose a partir do nível', 'Polymorph from level')} <strong>{druidLevelForBeast(beast.hd)}</strong></p>}
    {form && <p>{t('Por Metamorfose, o alvo conserva seus próprios PV.', 'With Polymorph, the Target keeps its own HP.')}</p>}
    {familiar && beast.size === '[Small/Medium]' && <p>{t('Para um Familiar, use os valores da variante Pequena.', 'For a Familiar, use the Small variant’s values.')}</p>}
    {beast.description[language] && <p><MechanicalText text={beast.description[language]} /></p>}
    <dl className="reference-facts">
      {facts.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
    </dl>
    {[{ title: t('Ações', 'Actions'), entries: beast.actions }, { title: t('Habilidades', 'Abilities'), entries: beast.abilities }]
      .filter(({ entries }) => entries.length > 0).map(({ title, entries }) => <section key={title}>
        <h3>{title}</h3>
        <dl className="reference-abilities">
          {entries.map((entry) => {
            const { name, text } = beastRuleText(entry[language])
            return <div key={entry[language]}>
              <dt><MechanicalText text={titleCase(name)} /></dt>
              <dd><MechanicalText text={text} /></dd>
            </div>
          })}
        </dl>
      </section>)}
    <small className="quiet">{t('pág.', 'p.')} {beast.page}</small>
  </article>
}
