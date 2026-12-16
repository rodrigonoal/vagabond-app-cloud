import { useState } from 'react'
import { TriangleAlert, Gem, PackageOpen } from 'lucide-react'
import type { GmDiscovery, GmPublicDiscovery } from '@vagabond/domain/gm-discovery-state'
import { discoveryLimit, trapTable } from '@vagabond/domain/gm-discovery-state'
import { gmFootprintsOverlap } from '@vagabond/domain/gm-grid'
import type { GmPoint } from '@vagabond/domain/gm-grid'
import { nextGmId } from '@vagabond/domain/gm-table'
import type { GmEncounter, EncounterEdit, GmToken } from '@vagabond/domain/gm-table'
import { itemById } from '@vagabond/domain/gear'
import { gmRules } from '@vagabond/rulebook/gm-rules'
import { useLanguage, useT } from './language'
import { ChoiceField, ChoiceOption, Selection } from './Selection'
import './gm-discoveries.css'

export function DiscoveryPins({ list, pitch = 1,shift }: { shift?:(p:GmPoint)=>number; list?: readonly GmPublicDiscovery[]; pitch?: number }) {
  const size = (n: number) => 'calc(var(--gm-cell) * ' + n + ')'
  return (
    <>
      {list?.map(({ x, y, width, height, kind, title }, index) => {
        const Icon = kind === 'trap' ? TriangleAlert : kind === 'item' ? PackageOpen : Gem
        return (
          <span
            key={index}
            className="gm-find-pin"
            role="img"
            aria-label={title}
            data-discovery={kind}
            style={{ left: size(x), top: size((y-(shift?.({x,y})??0))*pitch), width: size(width), height: size(height * pitch) }}
          >
            <Icon aria-hidden="true" size={16} />
          </span>
        )
      })}
    </>
  )
}

export function PublicFinds({ list, point }: { list?: readonly GmPublicDiscovery[]; point: GmPoint }) {
  return (
    <>
      {list
        ?.filter((d) => gmFootprintsOverlap(d, point))
        .map((d, i) => (
          <strong key={i}>{d.title}</strong>
        ))}
    </>
  )
}
const states = {
  hidden: ['Não descoberto', 'Undiscovered'],
  found: ['Encontrado', 'Found'],
  collected: ['Coletado', 'Collected'],
  triggered: ['Acionada', 'Triggered'],
  disarmed: ['Desarmada', 'Disarmed'],
} as const
const sourceLabels = {
  table: ['Tesouro · pág. 186', 'Treasure · p.186'],
  catalog: ['Catálogo', 'Catalog'],
  formula: ['Fórmula', 'Formula'],
  relic: ['Relíquia', 'Relic'],
  hazard: ['Armadilhas · pág. 17', 'Traps · p.17'],
} as const

export function TrapRule({ d }: { d: GmDiscovery }) {
  const t = useT()
  const row = trapTable.rows.find((r) => r.first === d.rule)
  if (!row) return null
  const advice = gmRules.find((topic) => topic.id === 'exploracao-e-armadilhas')!.paragraphs[2]
  return (
    <div className="gm-find-rule">
      <strong>{t(...row.result)}</strong>
      <small>
        {t('Vagabond · pág. 17 · O Mestre resolve os efeitos.', 'Vagabond · p.17 · The GM resolves effects.')}
      </small>
      <details>
        <summary>{t('Reação e alvo', 'Reaction and target')}</summary>
        {t(...advice)}
      </details>
    </div>
  )
}

type EditProps = { board: GmEncounter; edit: EncounterEdit; point: GmPoint; host?: GmToken }
export function DiscoveryInspector({ board, edit, host, point, preview = false }: EditProps & { preview?: boolean }) {
  const t = useT(),
    en = useLanguage() === 'en'
  const [draft, setDraft] = useState<GmDiscovery>()
  const [searched, search] = useState(false)
  const all = board.discoveries ?? []
  const entries = all.filter((d) => (d.host && host?.id === d.host) || gmFootprintsOverlap(d, point))
  const change = (d: GmDiscovery, patch?: Partial<GmDiscovery>) => {
    edit(
      (current) => {
        const discoveries = current.discoveries ?? []
        const next =
          d.id === 0
            ? [...discoveries, { ...d, id: nextGmId(discoveries) }]
            : patch
              ? discoveries.map((item) => (item.id === d.id ? { ...item, ...patch } : item))
              : discoveries.filter((item) => item.id !== d.id)
        return { ...current, discoveries: next }
      },
      true,
      t('Descoberta no mapa', 'Map discovery'),
    )
    setDraft(undefined)
  }
  const start = (kind: GmDiscovery['kind']) => {
    const trap = kind === 'trap'
    const anchor = !trap && host?.kind === 'object' && !host.surface ? host : undefined
    const location = anchor ?? point
    setDraft({
      id: 0,
      x: location.x,
      y: location.y,
      width: 1,
      height: 1,
      kind,
      state: 'hidden',
      host: anchor?.id,
      title: trap ? trapTable.rows[0].result[en ? 1 : 0].split(' · ')[0] : '',
      rule: trap ? 1 : undefined,
    })
  }
  return (
    <div className="gm-finds">
      <strong>{t('Descobertas · Mestre', 'Discoveries · GM')}</strong>
      {entries.map((d) => {
        const item = d.itemId ? itemById.get(d.itemId) : undefined
        const trap = d.kind === 'trap'
        return (
          <div className="gm-find" key={d.id} data-discovery-state={d.state}>
            <small>
              {d.revealed ? t('Visível aos jogadores', 'Visible to players') : t('Oculto · Mestre', 'Hidden · GM')} ·{' '}
              {states[d.state][en ? 1 : 0]}
            </small>
            <strong>{d.title}</strong>
            {d.source && (
              <small>
                {t('Seleção contextual', 'Contextual placement')} · {sourceLabels[d.source][en ? 1 : 0]}
                {item && ' · p. ' + item.page}
              </small>
            )}
            {d.roll && <small>{d.roll}</small>}
            {d.notes && <span>{d.notes}</span>}
            {trap && <TrapRule d={d} />}
            {!preview && !draft && (
              <div className="gm-find-actions">
                <button
                  type="button"
                  className="gm-button"
                  onClick={() => change(d, { revealed: !d.revealed, state: d.state === 'hidden' ? 'found' : d.state })}
                >
                  {d.revealed ? t('Ocultar', 'Hide') : t('Revelar', 'Reveal')}
                </button>
                {d.state === 'hidden' && (
                  <button type="button" className="gm-button" onClick={() => change(d, { state: 'found' })}>
                    {t('Marcar como encontrado', 'Mark found')}
                  </button>
                )}
                {trap && d.state !== 'disarmed' && (
                  <button
                    type="button"
                    className="gm-button"
                    onClick={() => change(d, { state: 'disarmed', pending: undefined })}
                  >
                    {t('Desarmar', 'Disarm')}
                  </button>
                )}
                {!trap && d.state !== 'collected' && (
                  <button
                    type="button"
                    className="gm-button"
                    onClick={() => change(d, { state: 'collected', revealed: false })}
                  >
                    {t('Marcar como coletado', 'Mark collected')}
                  </button>
                )}
                {d.state !== 'hidden' && (
                  <button
                    type="button"
                    className="gm-button"
                    onClick={() =>
                      change(d, { state: 'hidden', revealed: false, pending: undefined, triggeredBy: undefined })
                    }
                  >
                    {trap ? t('Rearmar', 'Reset trap') : t('Restaurar', 'Reset')}
                  </button>
                )}
                <button type="button" className="gm-button" onClick={() => setDraft(d)}>
                  {t('Editar', 'Edit')}
                </button>
                <button type="button" className="gm-button" onClick={() => change(d)}>
                  {t('Remover', 'Remove')}
                </button>
              </div>
            )}
          </div>
        )
      })}

      {!preview &&
        (!draft ? (
          <div className="gm-find-actions">
            <button
              type="button"
              className="gm-button"
              onClick={() => {
                search(true)
                for (const d of entries) if (d.state === 'hidden') change(d, { state: 'found' })
              }}
            >
              {t('Vasculhar', 'Search here')}
            </button>
            <small>{t('Vasculhar a área leva uma Cena. O Mestre controla o tempo.', 'Searching the area takes a Scene. The GM tracks time.')}</small>
            {!entries.length && searched && <span role="status">{t('Nada encontrado.', 'Nothing found.')}</span>}
            {all.length < discoveryLimit && (
              <>
                <button type="button" className="gm-button" onClick={() => start('treasure')}>
                  {t('Adicionar tesouro', 'Add treasure')}
                </button>
                <button type="button" className="gm-button" onClick={() => start('item')}>
                  {t('Adicionar achado', 'Add item')}
                </button>
                <button type="button" className="gm-button" onClick={() => start('trap')}>
                  {t('Adicionar armadilha', 'Add trap')}
                </button>
              </>
            )}
          </div>
        ) : (
          <div className="gm-find">
            {draft.kind === 'trap' && (
              <>
                <ChoiceField className="field" label={t('Regra da armadilha', 'Trap rule')}>
                  <Selection
                    value={draft.rule!}
                    onChange={(value) => {
                      const row = trapTable.rows.find((r) => r.first === Number(value))!
                      setDraft({ ...draft, rule: row.first, title: row.result[en ? 1 : 0].split(' · ')[0] })
                    }}
                  >
                    {trapTable.rows.map((r) => (
                      <ChoiceOption key={r.first} value={r.first}>
                        {t(...r.result)}
                      </ChoiceOption>
                    ))}
                  </Selection>
                </ChoiceField>
                <div className="gm-find-actions">
                  {(['width', 'height'] as const).map((field) => {
                    const limit = field === 'width' ? board.columns - draft.x : board.rows - draft.y
                    return (
                      <label key={field}>
                        {field === 'width' ? t('Largura', 'Width') : t('Altura', 'Height')}
                        <input
                          type="number"
                          min={1}
                          max={limit}
                          value={draft[field]}
                          onChange={(e) =>
                            setDraft({
                              ...draft,
                              [field]: Math.min(limit, Math.max(1, Math.floor(Number(e.target.value)))),
                            })
                          }
                        />
                      </label>
                    )
                  })}
                </div>
                <TrapRule d={draft} />
              </>
            )}
            <label>
              {t('Nome da descoberta', 'Discovery name')}
              <input
                maxLength={160}
                value={draft.title}
                onChange={(e) => setDraft({ ...draft, title: e.target.value })}
              />
            </label>
            <label>
              {t('Notas do Mestre', 'GM notes')}
              <textarea
                maxLength={1600}
                value={draft.notes ?? ''}
                onChange={(e) => setDraft({ ...draft, notes: e.target.value })}
              />
            </label>
            <small>
              {t(
                'Revelar compartilha apenas o nome, o tipo e a localização.',
                'Reveal shares only the name, kind and location.',
              )}
            </small>
            <div className="gm-find-actions">
              <button
                className="gm-button"
                type="button"
                disabled={!draft.title.trim()}
                onClick={() => change(draft, draft)}
              >
                {t('Salvar descoberta', 'Save discovery')}
              </button>
              <button className="gm-button" type="button" onClick={() => setDraft(undefined)}>
                {t('Cancelar', 'Cancel')}
              </button>
            </div>
          </div>
        ))}
    </div>
  )
}
export function TrapAlerts({
  board,
  edit,
  inspect,
  label,
}: {
  board: GmEncounter
  edit: EncounterEdit
  inspect: (d: GmDiscovery) => void
  label: (t: GmToken) => string
}) {
  const t = useT()
  return (
    <>
      {board.discoveries
        ?.filter((d) => d.pending)
        .map((d) => {
          const actor = board.tokens.find((t) => t.id === d.triggeredBy)
          return (
            <section className="gm-trap-alert" role="alert" key={d.id}>
              <strong>
                {t('Armadilha acionada', 'Trap triggered')} · {d.title} · {d.x + 1}, {d.y + 1}{' '}
                {actor && ' · ' + label(actor)}
              </strong>
              <TrapRule d={d} />
              <div className="gm-find-actions">
                <button type="button" className="gm-button" onClick={() => inspect(d)}>
                  {t('Inspecionar armadilha', 'Inspect trap')}
                </button>
                <button
                  type="button"
                  className="gm-button"
                  onClick={() =>
                    edit(
                      (current) => ({
                        ...current,
                        discoveries: current.discoveries?.map((item) =>
                          item.id === d.id ? { ...item, pending: undefined } : item,
                        ),
                      }),
                      true,
                      t('Resolver armadilha', 'Resolve trap'),
                    )
                  }
                >
                  {t('Marcar como resolvida', 'Mark resolved')}
                </button>
              </div>
            </section>
          )
        })}
    </>
  )
}
