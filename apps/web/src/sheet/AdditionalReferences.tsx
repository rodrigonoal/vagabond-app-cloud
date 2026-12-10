import type { Ancestry } from '@vagabond/rulebook/people'
import { traitText } from '@vagabond/rulebook/draconic'
import { describeAncestry } from '@vagabond/rulebook/people-help'
import { englishTypes } from '@vagabond/rulebook/locale'
import { BookPages } from './BookPages'
import { displayName, useLanguage, useT } from './language'
import { MechanicalParagraphs } from './MechanicalText'
import { PerkPurposeIcons } from './PerkIndicators'

export function AncestryReference({ entry }: { entry: Ancestry }) {
  const language = useLanguage()
  const english = language === 'en'
  const t = useT()
  return <article className="reference-entry">
    {describeAncestry(entry, english).split('\n\n').map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
    <dl className="reference-facts">
      <div><dt>{t('Tipo', 'Type')}</dt><dd>{t(entry.type, englishTypes[entry.type])}</dd></div>
      <div><dt>{t('Tamanho', 'Size')}</dt><dd>{t(entry.size, englishTypes[entry.size])}</dd></div>
    </dl>
    <section>
      <h3>{t('Habilidades Ancestrais', 'Ancestry Traits')}</h3>
      <dl className="reference-abilities">{entry.features.map((feature) => <div key={feature.id}>
        <dt><span className="marked-title"><span>{displayName(language, feature)}</span><PerkPurposeIcons entry={feature} /></span></dt>
        <dd><MechanicalParagraphs text={traitText(feature, '', english)} /></dd>
      </div>)}</dl>
    </section>
    {entry.page > 0 && <BookPages pages={[entry.page]} />}
  </article>
}
