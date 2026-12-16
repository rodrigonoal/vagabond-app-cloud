import { routeHref } from '../navigation'
import { GuideChapterIcon, guideChapterStyle } from './GuidePresentation'

export function GuideStart({ label, items }: { label: string; items: readonly { href: string; title: string; detail: string }[] }) {
  return <section className="guide-start" aria-label={label}>
    <h2>{label}</h2>
    <ul>{items.map(({ href, title, detail }) => <li key={href}>
      <a href={routeHref(href)} style={guideChapterStyle(href.slice(1))}><GuideChapterIcon id={href.slice(1)} />{title}</a>
      <p>{detail}</p>
    </li>)}</ul>
  </section>
}
