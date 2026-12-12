import { weaponProperties } from '@vagabond/rulebook/gear'
import { weaponPropertiesEn } from '@vagabond/rulebook/gear-en'
import { glossary } from '@vagabond/rulebook/glossary'
import { englishSkills, englishStats } from '@vagabond/rulebook/locale'
import { skills } from '@vagabond/rulebook/character-rules'
import { playerGuide } from '@vagabond/rulebook/player-guide'
import { englishPlayerGuide } from '@vagabond/rulebook/player-guide-en'
import { statusRules } from '@vagabond/rulebook/status'
import { useLanguage } from './language'
import { distanceText } from '@vagabond/domain/distance'
import { BookPages } from './BookPages'
import { HelperText } from './HelperText'

const byId = (catalog: typeof playerGuide) => new Map(catalog.flatMap(({ topics }) => topics).map((topic) => [topic.id, topic]))
const topics = { pt: byId(playerGuide), en: byId(englishPlayerGuide) }
const help = { pt: new Map<string, string>(), en: new Map<string, string>() }
const register = (pt: string[], en: string[], topic: string) => {
  pt.forEach((word) => help.pt.set(word, topic))
  en.forEach((word) => help.en.set(word, topic))
}

register([glossary.rolls.favor, glossary.rolls.hinder], ['Favor', 'Hinder'], 'modificadores')
register([glossary.casting.focus], ['Focus'], 'foco')
register([glossary.casting.trinket, 'Focos'], ['Trinket', 'Trinkets'], 'foco-de-conjuracao')
register([glossary.casting.delivery, 'Formas de Entrega'], ['Delivery', 'Deliveries'], 'entrega')
register([glossary.casting.castMax, 'Limite de Conjuração'], ['Max Mana per Spell', 'Casting Limit'], 'mana')
register([glossary.casting.upcast, 'Amplificar'], ['Upcast', 'Upcasting'], 'mana')
register(['Dado de Estudo', 'Dados de Estudo'], ['Studied Die', 'Studied Dice'], 'estudo')
register(['Dado Explosivo', 'Dados Explosivos', 'Dado de Contagem Regressiva', 'Dados de Contagem Regressiva', 'Dado Regressivo', 'Dados Regressivos'],
  ['Exploding Die', 'Exploding Dice', 'Countdown Die', 'Countdown Dice'], 'dados')
for (const [id, rule] of Object.entries(statusRules)) register([rule.pt.name], [rule.en.name], `condicao-${id}`)
for (const [id, rule] of Object.entries(weaponProperties)) {
  const en = weaponPropertiesEn[id as keyof typeof weaponPropertiesEn]
  register([rule.name], [en.name], `propriedade-${id}`)
}

const numbers = String.raw`(?:\d*d\d+!?|Cd\d+!?|[+−-]\s?\d+(?:\s?d\d+)?(?:\s+Mana)?|\d+(?:[,.]\d+)?\s+(?:de\s+)?(?:Mana|Sorte|Luck|PV|HP|metros?|cm|ft|quadrados?|squares?|[Rr]odadas?|[Rr]ounds?|[Cc]enas?|[Ss]cenes?|minutos?|minutes?|[Jj]ornadas?|[Ss]hifts?|horas?|hours?))`
const patternFor = (keys: Iterable<string>, terms: string[], flags = 'gu') => {
  const words = [...new Set([...keys, ...terms])].sort((a, b) => b.length - a.length)
    .map((term) => term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
  return new RegExp(`(?<![\\p{L}\\p{N}])(${words.join('|')}|${numbers})(?![\\p{L}\\p{N}])`, flags)
}
const terms = {
  pt: [
    ...Object.values(glossary.stats), ...Object.values(glossary.saves), ...Object.values(skills).map(({ name }) => name),
    ...Object.values(glossary.resources), ...Object.values(glossary.time), ...Object.values(glossary.movement),
    ...Object.values(glossary.rolls), glossary.actions.cast, glossary.casting.cast, 'Conjurações', 'Ação', 'Ações',
    'Conjura', 'Conjure', 'Conjuram', 'Conjurado', 'Conjurada', 'Conjurados', 'Conjuradas',
    'Turno', 'Turnos', 'Duração', 'Testes', 'Resistência', 'Resistências', 'Base de Dano', 'Dificuldade',
    'Teste de Conjuração', 'Testes de Conjuração', 'Perícia de Conjuração', 'Teste de Resistência', 'Testes de Resistência',
  ],
  en: [
    ...Object.values(englishStats).filter((name) => name !== 'Reason'), ...Object.values(englishSkills),
    'Endure', 'Reflex', 'Will Save', 'Action', 'Actions', 'Cast', 'Casting', 'Cast Skill', 'Cast Check', 'Move', 'Speed',
    'Round', 'Rounds', 'Turn', 'Turns', 'Scene', 'Shift', 'Breather', 'Rest', 'Duration', 'Check', 'Checks',
    'Save', 'Saves', 'Damage Base', 'Crit', 'Difficulty', 'Mana', 'HP', 'Armor', 'Fatigue',
  ],
}
const patterns = { pt: patternFor(help.pt.keys(), terms.pt), en: patternFor(help.en.keys(), terms.en) }
const highlightPatterns = {
  pt: patternFor(help.pt.keys(), [...terms.pt, ...Object.values(glossary.ranges)], 'giu'),
  en: patternFor(help.en.keys(), [...terms.en, 'Reason', 'Will', 'Close', 'Near', 'Far', 'Casting Skill'], 'giu'),
}

function ruleValue(text: string) {
  if (text === glossary.rolls.favor || text === 'Favor') return 'benefit'
  if (text === glossary.rolls.hinder || text === 'Hinder') return 'penalty'
  if (!/\d/.test(text)) return undefined
  if (/\bMana$/.test(text)) return 'mana'
  if (/\b(?:PV|HP)$/.test(text)) return 'hp'
  if (/\b(?:Sorte|Luck)$/.test(text)) return 'luck'
  return undefined
}

export function MechanicalText({ text, interactive = true }: { text: string; interactive?: boolean }) {
  const language = useLanguage()
  const pattern = (interactive ? patterns : highlightPatterns)[language]

  return <>
    {distanceText(text, language === 'en').split(pattern).map((part, index) => {
      if (index % 2 === 0) return part
      const topic = interactive && topics[language].get(help[language].get(part) ?? '')
      return topic
        ? <HelperText key={index} toggle text={<>
          {topic.text.map((paragraph) => <p key={paragraph}>{distanceText(paragraph, language === 'en')}</p>)}
          <BookPages pages={topic.pages} />
        </>}><button type="button" className="mechanic-help" data-rule-value={ruleValue(part)}>{part}</button></HelperText>
        : <strong className="mechanic-key" data-rule-value={ruleValue(part)} key={index}>{part}</strong>
    })}
  </>
}

export function MechanicalParagraphs({ text }: { text: string }) {
  return text.trim().split(/\r?\n(?:[ \t]*\r?\n)+/).map((paragraph, index) => {
    const [lead, ...items] = paragraph.split(/\s*•\s*/u)
    return items.length ? <div className="mechanics" key={index}>
      {lead && <p><MechanicalText text={lead} /></p>}
      <ul className="mechanics-list">{items.map((item, i) => <li key={i}><MechanicalText text={item} /></li>)}</ul>
    </div> : <p className="mechanics" key={index}><MechanicalText text={lead} /></p>
  })
}
