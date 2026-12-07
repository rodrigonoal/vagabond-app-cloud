export function GuideStart({ label, items }: { label: string; items: readonly { href: string; title: string; detail: string }[] }) {
  return <section className="guide-start" aria-label={label}>
    <h2>{label}</h2>
    <ul>{items.map(({ href, title, detail }) => <li key={href}>
      <a href={href}>{title}</a>
      <p>{detail}</p>
    </li>)}</ul>
  </section>
}
