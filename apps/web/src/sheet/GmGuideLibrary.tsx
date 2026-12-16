import { routeHref } from '../navigation'
import { useEffect } from 'react'
import { gmGuideSections } from '@vagabond/rulebook/gm-guide-content'
import type { GmGuideTopic } from '@vagabond/rulebook/gm-guide-content'
import { gmRandomTableById } from '@vagabond/rulebook/gm-random-tables'
import { gmRuleTables } from '@vagabond/rulebook/gm-rule-tables'
import { titleCase } from '@vagabond/rulebook/editorial-names'
import { BookPages } from './BookPages'
import { contains } from './controls'
import { useLanguage, useT } from './language'
import { MechanicalText } from './MechanicalText'
import { GuideStart } from './GuideStart'
import { GuideRuleText, guideChapterStyle } from './GuidePresentation'
import { PlayerGuide } from './PlayerGuide'
import { followGmLibraryEntry, gmLibraryHref, gmLibraryPages } from './reference-routes'

const staticTables = new Map(gmRuleTables.filter((table) => !table.dice).map((table) => [table.id, table]))
const headings = new Map(gmGuideSections.flatMap((section) => section.topics.map((topic) => [topic.id,
  `${section.title.join(' ')} ${topic.title.join(' ')} ${topic.paragraphs.flat().join(' ')} ${topic.tables?.flatMap((id) => gmRandomTableById.get(id)?.title ?? []).join(' ') ?? ''}`,
])))

function Topic({ topic, open }: { topic: GmGuideTopic; open: boolean }) {
  const index = useLanguage() === 'en' ? 1 : 0
  const t = useT()
  const external = topic.related ?? []
  const linked = (topic.tables ?? []).flatMap((id) => gmRandomTableById.get(id) ?? [])
  const staticContent = (topic.tables ?? []).flatMap((id) => staticTables.get(id) ?? [])
  return <details className="reference guide-topic" id={`${gmLibraryPages.guide}/${topic.id}`} open={open}>
    <summary>{titleCase(topic.title[index], index === 1)}</summary>
    <div className="guide-text">
      {topic.paragraphs.map((paragraph, line) => <GuideRuleText key={line} paragraph={paragraph[index]} english={index === 1} />)}
      {staticContent.map((table) => <table className="rule-table" key={table.id}>
        <caption>{table.title[index]}</caption>
        <thead><tr><th scope="col">{t('Consulta', 'Reference')}</th></tr></thead>
        <tbody>{table.rows.map((row) => <tr key={row.first}><td><MechanicalText text={row.result[index]} /></td></tr>)}</tbody>
      </table>)}
      {(linked.length > 0 || external.length > 0) && <ul className="gm-library-links">
        {linked.map((table) => <li key={table.id}><a href={gmLibraryHref('tables', table.id)} onClick={followGmLibraryEntry}>{titleCase(table.title[index], index === 1)} · {table.mode === 'cards'
          ? t('Baralho', 'Deck') : table.dice}</a></li>)}
        {external.map(({ href, label }) => <li key={href}><a href={routeHref(href)} style={guideChapterStyle(href.slice(1))}>{label[index]}</a></li>)}
      </ul>}
      <BookPages pages={topic.pages} />
    </div>
  </details>
}

export default function GmGuideLibrary({ hidden, entry }: { hidden: boolean; entry?: string }) {
  const t = useT()
  const index = useLanguage() === 'en' ? 1 : 0

  useEffect(() => {
    if (hidden || !entry) return
    const frame = requestAnimationFrame(() => document.getElementById(`${gmLibraryPages.guide}/${entry}`)?.scrollIntoView({ block: 'start' }))
    return () => cancelAnimationFrame(frame)
  }, [hidden, entry])

  return <PlayerGuide hidden={hidden} extend={(words) => ({
    start: <GuideStart label={t('Conduzir a sessão', 'Run the session')} items={[
          { href: gmLibraryHref('guide', 'aventuras'), title: t('Preparar a aventura', 'Prepare the adventure'),
            detail: t('Organize locais, pistas e rumores que o grupo pode seguir.', 'Organize locations, clues, and rumors the party can follow.') },
          { href: gmLibraryHref('guide', 'encontros'), title: t('Começar um encontro', 'Start an encounter'),
            detail: t('Estabeleça distância, surpresa e reação inicial. Consulte Moral quando a posição de um lado mudar.', 'Set starting distance, surprise, and initial reactions. Check Morale when a side’s position changes.') },
          { href: gmLibraryHref('guide', 'exploracao'), title: t('Acompanhar a exploração', 'Track exploration'),
            detail: t('Marque o tempo e consulte procedimentos para portas, pistas, armadilhas e viagens.', 'Track time and look up procedures for doors, clues, traps, and travel.') },
    ]} />,
    categories: gmGuideSections.flatMap((section) => {
      const topics = section.topics.filter((topic) => words.every((word) => contains(headings.get(topic.id) ?? '', word)))
      if (!topics.length) return []
      const id = `${gmLibraryPages.guide}/${section.id}`
      const title = titleCase(section.title[index], index === 1)
      return [{ id, title, count: topics.length, body: <>
        <div className="guide-topics">{topics.map((topic) => <Topic key={topic.id} topic={topic} open={words.length > 0 || entry === topic.id} />)}</div>
      </> }]
    }),
  })} />
}
