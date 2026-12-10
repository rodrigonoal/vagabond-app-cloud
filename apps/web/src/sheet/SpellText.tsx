import { glossary } from '@vagabond/rulebook/glossary'
import { spellReferences } from '@vagabond/rulebook/magic'
import type { Spell } from '@vagabond/rulebook/magic'
import { englishSpellReferences, englishSpells } from '@vagabond/rulebook/magic-en'
import { useLanguage, useT } from './language'
import { MechanicalParagraphs } from './MechanicalText'
import { BookPages } from './BookPages'
import { HomebrewPerkMarker } from './PerkIndicators'
import { creatureReferencePages } from './reference-routes'

export function SpellText({ entry, showDamage = true }: { entry: Spell; showDamage?: boolean }) {
  const english = useLanguage() === 'en'
  const t = useT()
  const spell = english ? englishSpells[entry.id] ?? entry : entry
  const references = english ? englishSpellReferences : spellReferences
  const facts = [
    { label: t('Duração', 'Duration'), text: spell.duration },
    { label: t('Crítico', 'Critical'), text: spell.critical },
    { label: t(glossary.casting.upcast, 'Upcast'), text: spell.upcast },
  ].filter(({ text }) => text)
  return <div className="spell-text">
    {showDamage && spell.damageBase && <p><strong>{t('Dano', 'Damage')}</strong> · <strong className="mechanic-key">{spell.damageBase}</strong></p>}
    <MechanicalParagraphs text={spell.description} />
    {facts.length > 0 && <dl className="spell-facts">{facts.map(({ label, text }) => text && <div key={label}>
      <dt>{label}</dt><dd><MechanicalParagraphs text={text} /></dd>
    </div>)}</dl>}
    {['animate', 'beast', 'hand', 'raise'].includes(entry.id) && <div className="hint"><MechanicalParagraphs text={references.controlledBeings} /></div>}
    {entry.id === 'animate' && <div className="hint"><MechanicalParagraphs text={references.objectArmor} /></div>}
    {['adhere', 'erupt', 'goop', 'sprout', 'terraform'].includes(entry.id) && <div className="hint"><MechanicalParagraphs text={references.difficultTerrain} /></div>}
    {entry.id === 'bless' && <div className="hint"><MechanicalParagraphs text={references.silvered} /></div>}
    {entry.id === 'polymorph' && <p><a href={`#${creatureReferencePages.druid}`}>
      {t('Ver formas de Metamorfose', 'See Polymorph forms')}</a></p>}
    {entry.homebrew ? <HomebrewPerkMarker /> : <BookPages pages={[entry.page]} />}
  </div>
}
