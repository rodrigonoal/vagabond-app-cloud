import { routePath } from '../navigation'
import { Clock, Sparkles, TrendingUp } from 'lucide-react'
import { GuideRuleText } from './GuidePresentation'
import { glossary } from '@vagabond/rulebook/glossary'
import { spellReferences } from '@vagabond/rulebook/magic'
import type { Spell } from '@vagabond/rulebook/magic'
import { englishSpellReferences, englishSpells } from '@vagabond/rulebook/magic-en'
import { useLanguage, useT } from './language'
import { MechanicalParagraphs } from './MechanicalText'
import { BookPages } from './BookPages'
import { damageTypes } from './RuleMarker'
import { HomebrewPerkMarker } from './PerkIndicators'
import { creatureReferencePages } from './reference-routes'

export function SpellDamage({ entry }: { entry: Spell }) {
  const t = useT()
  const damage = entry.damageBase
  if (!damage) return null
  const { tone, name } = damageTypes[damage]
  return <span>{t('Dano', 'Damage')} · <strong className={'reference-marker-' + tone}>{t(damage, name)}</strong></span>
}

export function SpellText({ entry, showDamage = true, editorial = false }: { entry: Spell; showDamage?: boolean; editorial?: boolean }) {
  const english = useLanguage() === 'en'
  const t = useT()
  const spell = english ? englishSpells[entry.id] ?? entry : entry
  const references = english ? englishSpellReferences : spellReferences
  const facts = [
    { id: 'duration', icon: Clock, label: t('Duração', 'Duration'), text: spell.duration },
    { id: 'critical', icon: Sparkles, label: t('Crítico', 'Critical'), text: spell.critical },
    { id: 'upcast', icon: TrendingUp, label: t(glossary.casting.upcast, 'Upcast'), text: spell.upcast },
  ].filter(({ text }) => text)
  const rules = [
    { show: ['animate', 'beast', 'hand', 'raise'].includes(entry.id), heading: t('Criaturas conjuradas', 'Conjured creatures'), text: references.controlledBeings },
    { show: entry.id === 'animate', heading: t('Armadura e PV do objeto', 'Object armor and HP'), text: references.objectArmor },
    { show: ['adhere', 'erupt', 'goop', 'sprout', 'terraform'].includes(entry.id), heading: t('Terreno difícil', 'Difficult terrain'), text: references.difficultTerrain },
    { show: entry.id === 'bless', heading: t('Objetos prateados', 'Silvered objects'), text: references.silvered },
  ]
  return <div className="spell-text" data-editorial-spell={editorial || undefined}>
    {showDamage && entry.damageBase && <p className={editorial ? 'spell-editorial-damage' : undefined}><SpellDamage entry={entry} /></p>}
    <MechanicalParagraphs text={spell.description} />
    {facts.length > 0 && <dl className="spell-facts">{facts.map(({ id, icon: Icon, label, text }) => text && <div key={id} data-spell-fact={id}>
      <dt>{editorial && <Icon size={15} aria-hidden="true" />}{label}</dt><dd><MechanicalParagraphs text={text} /></dd>
    </div>)}</dl>}
    {rules.filter(({ show }) => show).map(({ heading, text }) => editorial
      ? <GuideRuleText key={heading} english={english} compact paragraph={{ heading, text }} />
      : <div key={heading} className="hint"><MechanicalParagraphs text={text} /></div>)}
    {entry.id === 'polymorph' && <p><a href={routePath(creatureReferencePages.druid)}>
      {t('Ver formas de Metamorfose', 'See Polymorph forms')}</a></p>}
    {entry.homebrew ? <HomebrewPerkMarker /> : <BookPages pages={[entry.page]} />}
  </div>
}
