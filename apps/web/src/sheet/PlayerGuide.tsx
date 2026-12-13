import { memo, useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { LibraryBig, List, Search, X } from 'lucide-react'
import { titleCase } from '@vagabond/rulebook/editorial-names'
import { deliveries } from '@vagabond/rulebook/magic'
import { playerGuide } from '@vagabond/rulebook/player-guide'
import { englishPlayerGuide } from '@vagabond/rulebook/player-guide-en'
import { contains, SectionJump } from './controls'
import { LibraryHeader } from './LibraryHeader'
import { BookPages } from './BookPages'
import { BaseSpeeds, CombatRanges, SpellDeliveries, TimeUnits } from './GuideRuleBlocks'
import { distanceText } from '@vagabond/domain/distance'
import { useLanguage, useT } from './language'
import { HelperText } from './HelperText'
import { GuideStart } from './GuideStart'
import { GuideChapterHeading, GuideChapterIcon, GuideRuleText, guideChapterStyle } from './GuidePresentation'
const taskSynonyms: Record<string, string> = {
  atividades: 'forragear forrageio forage hunting downtime',
  pericias: 'interrogar interrogate',
}
const guideSearch = (catalog: typeof playerGuide, english: boolean) => new Map(catalog.flatMap(({ title, topics }) => topics.map((topic) => {
  const headings = topic.paragraphs.flatMap((paragraph) => typeof paragraph === 'string' ? [] : [paragraph.heading])
  return [topic.id, distanceText([title, topic.title, topic.keywords, taskSynonyms[topic.id], ...headings, ...topic.text].join(' '), english)]
})))
let searchIndex: { pt: ReturnType<typeof guideSearch>; en: ReturnType<typeof guideSearch> } | undefined

type GuideExtension = {
  start: ReactNode
  categories: { id: string; title: string; count: number; body: ReactNode }[]
}

export const PlayerGuide = memo(function PlayerGuide({ hidden, extend }: {
  hidden: boolean; extend?: (words: string[]) => GuideExtension
}) {
  const language = useLanguage()
  const t = useT()
  const english = language === 'en'
  const [query, setQuery] = useState('')
  const [activeCategory, setActiveCategory] = useState('')
  const guide = useRef<HTMLElement>(null)
  const search = useRef<HTMLInputElement>(null)
  const words = distanceText(query, english).trim().split(/\s+/).filter(Boolean)
  const searching = words.length > 0
  const index = searching ? (searchIndex ??= { pt: guideSearch(playerGuide, false), en: guideSearch(englishPlayerGuide, true) }) : undefined
  const results = (english ? englishPlayerGuide : playerGuide).map((category) => ({
    ...category,
    title: titleCase(category.title, english),
    topics: index ? category.topics.filter(({ id }) => words.every((word) => contains(`${index.pt.get(id)} ${index.en.get(id)}`, word))) : category.topics,
  })).filter((category) => category.topics.length > 0)
  const extra = extend?.(words)
  const links: [string, string][] = [
    ...results.map(({ id, title }): [string, string] => [`guia-${id}`, title]),
    ...extra?.categories.map(({ id, title }): [string, string] => [id, title]) ?? [],
  ]
  const count = results.reduce((total, category) => total + category.topics.length, 0)
    + (extra?.categories.reduce((total, category) => total + category.count, 0) ?? 0)
  const clearLabel = t('Limpar busca', 'Clear search')
  useEffect(() => {
    if (hidden) return
    const updateCategory = () => {
      const target = document.getElementById(window.location.hash.slice(1))?.closest('.guide-category')
      setActiveCategory(target && guide.current?.contains(target) ? target.id : '')
    }
    updateCategory()
    window.addEventListener('hashchange', updateCategory)
    return () => window.removeEventListener('hashchange', updateCategory)
  }, [hidden, query])
  const currentCategory = links.some(([id]) => id === activeCategory) ? activeCategory : links[0]?.[0]
  const categories = [
    ...results.map(({ id, title, topics }) => ({
      id: `guia-${id}`, title, body: <>
        <div className="guide-topics">
          {topics.map(({ id, title, paragraphs, pages }) => <details className="reference guide-topic" key={`${id}-${searching}`} open={searching}>
            <summary>{titleCase(title, english)}</summary>
            <div className="guide-text">
              {id === 'tempo' && <TimeUnits />}
              {id === 'deslocar' && <BaseSpeeds />}
              {id === 'alvos' && <CombatRanges />}
              {id === 'entrega' && <SpellDeliveries />}
              {(id === 'entrega' ? paragraphs.slice(deliveries.length) : paragraphs).map((paragraph, index) =>
                <GuideRuleText key={index} paragraph={paragraph} english={english} />)}
              <BookPages pages={pages} />
            </div>
          </details>)}
        </div>
      </>,
    })),
    ...extra?.categories ?? [],
  ]
  return <main ref={guide} className="library-page guide-page" id="guia" tabIndex={-1} hidden={hidden} lang={english ? 'en' : 'pt-BR'}>
    <LibraryHeader title={extend ? t('Guia do Mestre', 'GM Guide') : t('Guia do Jogador', 'Player Guide')} icon={<LibraryBig size={23} />} />
    <div className="guide-grid">
      {links.length > 0 && <nav className="guide-index" aria-label={t('Categorias do guia', 'Guide categories')}>
        <p><List size={17} aria-hidden="true" /> {t('Categorias', 'Categories')}</p>
        {links.map(([id, title]) => <a key={id} style={guideChapterStyle(id)} href={`#${id}`} aria-current={id === currentCategory ? 'location' : undefined}><GuideChapterIcon id={id} />{title}</a>)}
      </nav>}
      <div className="guide-reading">
        <div className="guide-tools">
          <div role="search" className="guide-search">
            <label className="field">
              <span>{t('Buscar regras', 'Search rules')}</span>
              <span className="library-search-field">
                <Search size={17} aria-hidden="true" />
                <input ref={search} type="search" value={query} onChange={(event) => setQuery(event.target.value)}
                  placeholder={t('Ex.: crítico, Fadiga', 'E.g. critical, Fatigue')} />
              </span>
            </label>
            {query && <HelperText text={clearLabel}><button className="icon-action guide-clear-search" type="button" aria-label={clearLabel}
              onClick={() => { setQuery(''); search.current?.focus() }}>
              <X size={18} aria-hidden="true" />
            </button></HelperText>}
          </div>
          {links.length > 0 && <SectionJump label={t('Ir para categoria', 'Jump to category')} links={links}
            renderLink={(id, title) => <span className="guide-jump-option" style={guideChapterStyle(id)}><GuideChapterIcon id={id} />{title}</span>} />}
          <p className="guide-results" role="status">
            {searching && (count === 0 ? t('Nenhuma regra encontrada.', 'No rules found.')
              : `${count} ${count === 1 ? t('tópico encontrado', 'topic found') : t('tópicos encontrados', 'topics found')}`)}
          </p>
        </div>
        {!searching && <>
          <GuideStart label={t('Durante o jogo', 'During play')} items={[
          { href: '#guia-testes', title: t('Resolver uma tentativa incerta', 'Resolve an uncertain attempt'),
            detail: t('Descubra quando rolar, qual dificuldade usar e como gastar Sorte.', 'Find out when to roll, what difficulty to use, and how to spend Luck.') },
          { href: '#guia-combate', title: t('Agir no seu turno', 'Take your turn'),
            detail: t('Consulte a ordem dos turnos, as Ações disponíveis e como se mover no mapa.', 'Check turn order, available Actions, and movement on the map.') },
          { href: '#guia-exploracao', title: t('Explorar e viajar', 'Explore and travel'),
            detail: t('Consulte a passagem de tempo e as atividades disponíveis durante uma expedição.', 'Check how time passes and what the party can do on an expedition.') },
          ]} />
          {extra?.start}
        </>}
        {categories.map(({ id, title, body }) => <section key={id} id={id} className="guide-category" style={guideChapterStyle(id)} aria-labelledby={`${id}-heading`}
          onFocus={() => setActiveCategory(id)}><GuideChapterHeading id={id} title={title} />{body}</section>)}
      </div>
    </div>
  </main>
})
