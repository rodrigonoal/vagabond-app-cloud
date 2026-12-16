import { useState } from 'react'
import type { GmPoint } from '@vagabond/domain/gm-grid'
import type { GmLightSource } from '@vagabond/domain/light-items'
import { sceneryLights } from '@vagabond/domain/gm-lights'
import type { GmEncounter, EncounterEdit, GmToken } from '@vagabond/domain/gm-table'
import { feetPerSquare, formatGridDistance } from '@vagabond/domain/distance'
import { rangeLimits } from '@vagabond/domain/gear'
import { useLanguage, useT } from './language'

export type Destination = GmPoint & { target?: number }
const fresh: GmLightSource = { id: 'fixture', on: true, band: 'close', color: '#9fe9ff', appearance: 'orb' }

export function GmLightTool({
  board,
  edit,
  at,
  pick,
  name,
  close,
}: {
  board: GmEncounter
  edit: EncounterEdit
  at?: Destination
  pick: (at?: Destination) => void
  name: (t: GmToken) => string
  close: () => void
}) {
  const t = useT(),
    en = useLanguage() === 'en'
  const [light, set] = useState(fresh)
  const [selected, select] = useState('')
  const entries = [
    ...(board.lighting?.points ?? []).map(({ x, y, light }, index) => ({
      key: 'p' + index,
      index,
      at: { x, y, target: undefined },
      light,
      label: t('Local', 'Location') + ' (' + (x + 1) + ', ' + (y + 1) + ')',
    })),
    ...board.tokens.flatMap((m) =>
      (m.lights ?? []).flatMap((light, index) =>
        light.appearance
          ? [
              {
                key: m.id + '-' + index,
                index,
                light,
                at: { x: m.x, y: m.y, target: m.id },
                label: name(m) + ' #' + m.id,
              },
            ]
          : [],
      ),
    ),
  ]
  const current = entries.find((e) => e.key === selected)
  const host = board.tokens.find((m) => m.id === at?.target)
  const full = host ? (host.lights?.length ?? 0) >= 16 : (board.lighting?.points?.length ?? 0) >= 128
  const allowed = at && (!full || (current && current.at.target === at.target)) && (light.band || light.squares)
  function apply(remove = false) {
    if (!remove && !allowed) return
    edit(
      (b) => {
        const points = (b.lighting?.points ?? []).filter(
          (_, i) => !(current && current.at.target === undefined && current.index === i),
        )
        if (!remove && at && !host) points.push({ x: at.x, y: at.y, light })
        const tokens = b.tokens.map((m) => {
          if (current?.at.target !== m.id && (remove || host?.id !== m.id)) return m
          // Preserve natural flames when adding a separate attached glow.
          const list = sceneryLights(m).filter((_, i) => !(current?.at.target === m.id && current.index === i))
          if (!remove && host?.id === m.id) list.push(light)
          return { ...m, lights: list.length ? list : undefined }
        })
        const lighting = {
          ...b.lighting,
          level: b.lighting?.level ?? ('soft' as const),
          profile: b.lighting?.profile ?? ('dungeon' as const),
          points: points.length ? points : undefined,
        }
        return { ...b, lighting, tokens }
      },
      true,
      t('Fonte de luz', 'Light source'),
    )
    close()
  }
  const patch = (change: Partial<GmLightSource>) => set({ ...light, ...change })
  return (
    <section className="gm-source-tool" aria-label={t('Editar fonte de luz', 'Edit light source')}>
      <label>
        {t('Fonte de luz', 'Light source')}
        <select
          value={selected}
          onChange={(e) => {
            const entry = entries.find((item) => item.key === e.target.value)
            select(e.target.value)
            set(entry?.light ?? fresh)
            pick(entry?.at)
          }}
        >
          <option value="">{t('Nova fonte', 'New source')}</option>
          {entries.map((e, i) => (
            <option key={e.key} value={e.key}>
              {i + 1} · {e.label} {e.light.on ? '' : t('(apagada)', '(off)')}
            </option>
          ))}
        </select>
      </label>
      <label>
        {t('Representação', 'Appearance')}
        <select
          value={light.appearance}
          onChange={(e) => patch({ appearance: e.target.value as GmLightSource['appearance'] })}
        >
          <option value="orb">{t('Orbe mágico', 'Magic orb')}</option>
          <option value="flame">{t('Chama', 'Flame')}</option>
          <option value="none">{t('Sem representação visual', 'No visible sprite')}</option>
        </select>
      </label>
      <label>
        {t('Alcance', 'Range')}
        <select
          value={light.band ?? 'custom'}
          onChange={(e) =>
            patch(
              e.target.value === 'custom'
                ? { band: undefined, squares: 3 }
                : { band: e.target.value as GmLightSource['band'], squares: undefined },
            )
          }
        >
          <option value="close">
            {t('Imediato', 'Close')} · {formatGridDistance(rangeLimits.close, en)}
          </option>
          <option value="near">
            {t('Próximo', 'Near')} · {formatGridDistance(rangeLimits.near, en)}
          </option>
          <option value="custom">{t('Personalizado', 'Custom')}</option>
        </select>
      </label>
      {!light.band && (
        <label>
          {t('Quadrados', 'Squares')}
          <input
            type="number"
            min="0.1"
            max="1000"
            step="any"
            value={light.squares ?? ''}
            onChange={(e) =>
              patch({
                squares:
                  e.target.valueAsNumber > 0 && e.target.valueAsNumber <= 1000 ? e.target.valueAsNumber : undefined,
              })
            }
          />
          {light.squares && <small>{formatGridDistance(light.squares * feetPerSquare, en)}</small>}
        </label>
      )}
      <label>
        {t('Vincular a', 'Attach to')}
        <select
          value={at?.target ?? ''}
          onChange={(e) => {
            const target = board.tokens.find((m) => m.id === Number(e.target.value))
            pick(target ? { x: target.x, y: target.y, target: target.id } : at && { x: at.x, y: at.y })
          }}
        >
          <option value="">
            {t('Local no mapa', 'Map location')}
            {at ? ' (' + (at.x + 1) + ', ' + (at.y + 1) + ')' : ''}
          </option>
          {[false, true].map((object) => (
            <optgroup key={String(object)} label={object ? t('Objeto', 'Object') : t('Criatura', 'Creature')}>
              {board.tokens
                .filter((m) => (m.kind === 'object') === object)
                .map((m) => (
                  <option key={m.id} value={m.id}>
                    {name(m)} #{m.id}
                  </option>
                ))}
            </optgroup>
          ))}
        </select>
      </label>
      <label>
        {t('Cor', 'Color')}
        <input type="color" value={light.color} onChange={(e) => patch({ color: e.target.value })} />
      </label>
      <label>
        <input type="checkbox" checked={light.on} onChange={(e) => patch({ on: e.target.checked })} />
        {t('Fonte acesa', 'Light on')}
      </label>
      <button type="button" className="gm-button" disabled={!allowed} onClick={() => apply()}>
        {current ? t('Salvar luz', 'Save light') : t('Criar luz', 'Create light')}
      </button>
      {current && (
        <button type="button" className="gm-button" onClick={() => apply(true)}>
          {t('Remover luz', 'Remove light')}
        </button>
      )}
      <button type="button" className="gm-button" onClick={close}>
        {t('Cancelar', 'Cancel')}
      </button>
      <small>
        {!allowed && full
          ? t('Limite de fontes atingido.', 'Source limit reached.')
          : t(
              'Clique no mapa para posicionar ou mover a fonte. Clique em uma criatura ou objeto para vincular.',
              'Click the map to place or move the light. Click a creature or object to attach it.',
            )}
      </small>
    </section>
  )
}
