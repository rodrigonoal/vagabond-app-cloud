import type { GmReferenceProfile } from '@vagabond/rulebook/gm-reference-profiles'

export function GmWinterFacts({ entry }: { entry: NonNullable<GmReferenceProfile['adventure']> }) {
  const facts = [
    ['DV', entry.hd],
    ['PV', entry.hp],
    ['Moral', entry.morale],
    ['Zona', entry.zone],
    ['Velocidade', entry.speed],
    ...entry.traits,
  ]
  return (
    <section lang="pt-BR">
      <p className="quiet">Titio do Doce · 2024 · {entry.kind}</p>
      <p>{entry.description}</p>
      <dl className="reference-facts">
        {facts.map(([name, value]) => (
          <div key={name} data-wide={String(value).length > 32 || undefined}>
            <dt>{name}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  )
}
