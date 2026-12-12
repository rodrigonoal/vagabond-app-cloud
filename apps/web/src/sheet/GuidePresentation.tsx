import type { CSSProperties } from 'react'
import { Activity, Backpack, Calculator, ClipboardList, Clover, Compass, FlaskConical, Heart, IdCard, ListChecks,
  Map, PawPrint, ShieldHalf, Sparkles, Swords, TrendingUp, TriangleAlert } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { titleCase } from '@vagabond/rulebook/editorial-names'
import type { GuideParagraph } from '@vagabond/rulebook/player-guide'
import { MechanicalParagraphs, MechanicalText } from './MechanicalText'

const chapterIdentity: Record<string, [LucideIcon, string?]> = {
  'guia-testes': [Clover, '--c-luck'],
  'guia-personagem': [ShieldHalf, '--save-reflex'],
  'guia-saude': [Heart, '--res-hp'],
  'guia-combate': [Swords, '--c-might'],
  'guia-armas': [Swords, '--c-might'],
  'guia-condicoes': [Activity, '--res-fatigue'],
  'guia-exploracao': [Compass, '--c-reflex'],
  'guia-inventario': [Backpack, '--res-armor'],
  'guia-magia': [Sparkles, '--mech-magic'],
  'guia-alquimia': [FlaskConical, '--mech-craft'],
  'guia-progressao': [TrendingUp, '--train-granted'],
  'guia-classes': [PawPrint, '--mech-wild'],
  'gm-guia/decisoes': [ClipboardList, '--c-reason'],
  'gm-guia/encontros': [Swords, '--c-might'],
  'gm-guia/exploracao': [Compass, '--c-reflex'],
  'gm-guia/aventuras': [Map, '--c-awareness'],
  'gm-guia/liga': [Map],
}

export function guideChapterStyle(id: string): CSSProperties | undefined {
  const token = chapterIdentity[id]?.[1]
  return token ? { '--guide-chapter-tone': 'var(' + token + ', var(--accent))' } as CSSProperties : undefined
}

export function GuideChapterIcon({ id }: { id: string }) {
  const Icon = chapterIdentity[id]?.[0] ?? IdCard
  return <Icon className="guide-chapter-icon" size={18} aria-hidden="true" />
}

export function GuideChapterHeading({ id, title }: { id: string; title: string }) {
  return <h2 className="guide-chapter-heading" id={id + '-heading'}><GuideChapterIcon id={id} />{title}</h2>
}

const specialRule = {
  formula: Calculator,
  procedure: ListChecks,
  exception: TriangleAlert,
  example: undefined,
}

function editorialKind(heading: string, text: string) {
  if (/^(Exemplos?|Examples?)\b/i.test(heading) || /^(Por exemplo|For example)[,:]/i.test(text)) return 'example'
  if (/^(Variante da mesa|Table Variant|Exceç(?:ão|ões)|Exceptions?)\b/i.test(heading)) return 'exception'
  if (/^(?:Dificuldade|Difficulty)\s*=/.test(text) || /^(?:Dificuldade na ficha|Difficulty on the Sheet|Capacidade e espaços|Capacity and Slots|Ritmo de avanço|Advancement Pace)$/i.test(heading)) return 'formula'
  if (/^(?:Ações comuns|Common Actions|Quando rolar|When to Roll|Avançar na exploração|Move during exploration)$/i.test(heading)) return 'procedure'
  return undefined
}

export function GuideRuleText({ paragraph, english, compact }: { paragraph: GuideParagraph; english: boolean; compact?: boolean }) {
  const heading = typeof paragraph === 'string' ? '' : paragraph.heading
  const text = typeof paragraph === 'string' ? paragraph : paragraph.text
  const kind = editorialKind(heading, text)
  if (typeof paragraph === 'string' && !kind) return <MechanicalParagraphs text={text} />

  const Heading = compact ? 'h4' : 'h3'
  const Icon = kind && specialRule[kind]
  const items = typeof paragraph === 'string' ? undefined : paragraph.items
  return <div className="guide-rule" data-editorial-kind={kind}>
    {heading && <Heading>{Icon && <Icon aria-hidden="true" size={15} />}{titleCase(heading, english)}</Heading>}
    <MechanicalParagraphs text={text} />
    {items && <ul>{items.map((item) => <li key={item}><MechanicalText text={item} /></li>)}</ul>}
  </div>
}
