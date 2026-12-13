import { useId, useState } from 'react'
import useMediaQuery from '@mui/material/useMediaQuery'
import { titleCase } from '@vagabond/rulebook/editorial-names'
import { englishPlayerGuide } from '@vagabond/rulebook/player-guide-en'
import { playerGuide } from '@vagabond/rulebook/player-guide'
import { BookPages } from './BookPages'
import { GuideRuleText } from './GuidePresentation'
import { PlayDialog } from './PlayDialog'
import { useLanguage } from './language'

export function PlayGuideTopics({ label, topics, sections }: {
  label: string; topics: readonly string[]
  sections?: Partial<Record<string, { title: string; rules?: readonly string[] }>>
}) {
  const [open, setOpen] = useState(false)
  const disclosureGroup = useId()
  const desktop = useMediaQuery('(min-width: 48rem)')
  const english = useLanguage() === 'en'
  const catalog = english ? englishPlayerGuide : playerGuide
  const entries = catalog.flatMap((category) => category.topics).filter(({ id }) => topics.includes(id))
  return <>
    <button className="text-button play-guide-trigger" type="button" aria-haspopup="dialog" onClick={() => setOpen(true)}>{label}</button>
    {open && <PlayDialog title={label} open onClose={() => setOpen(false)} wide={!!sections && desktop}
      className={sections ? 'play-guide-sections' : undefined}>
      {entries.map(({ id, title, paragraphs, pages }) => {
        const section = sections?.[id]
        return <details className="reference" key={id} name={sections ? disclosureGroup : undefined} open={entries.length === 1 || undefined}>
          <summary>{section?.title ?? title}</summary>
          <div className="guide-text">
            {paragraphs.map((paragraph, index) => {
              const heading = section && (typeof paragraph === 'string' ? section.rules?.[index] : titleCase(paragraph.heading, english))
              if (!heading) return <GuideRuleText key={index} paragraph={paragraph} english={english} compact />
              return <details className="play-guide-rule" name={`${disclosureGroup}-${id}`} key={index}>
                <summary>{heading}</summary>
                <div><GuideRuleText paragraph={typeof paragraph === 'string' ? paragraph : { ...paragraph, heading: '' }} english={english} compact /></div>
              </details>
            })}
            <BookPages pages={pages} />
          </div>
        </details>
      })}
    </PlayDialog>}
  </>
}
