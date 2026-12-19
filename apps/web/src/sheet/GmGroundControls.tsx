import { metersPerSquare } from '@vagabond/domain/distance'
import { beacon, hasWindow, lamps as lampColors } from './gm-emission'
import { useState } from 'react'
import type { ReactNode } from 'react'
import {
  defaultGmLighting,
  reliefDirections,
  reliefAccess,
  reliefMaterials,
  reliefNeighbours,
  lightLevels,
  lightingProfiles,
} from '@vagabond/domain/gm-relief'
import type { GmReliefCell, GmLighting } from '@vagabond/domain/gm-relief'
import type { GmPoint } from '@vagabond/domain/gm-grid'
import type { EncounterEdit, GmEncounter } from '@vagabond/domain/gm-table'
import { useT } from './language'
import { openQuickDice } from './QuickDiceRoller'
import { metresLabel } from './GmRelief'
import type { Ground } from './GmRelief'

export function GroundControls({
  board,
  edit,
  overlay,
  setOverlay,
  jump,
  setJump,
  diorama,
  coverage,
  setCoverage,
  extra,
}: {
  board: GmEncounter
  edit: EncounterEdit
  overlay: boolean
  setOverlay: (on: boolean) => void
  jump: boolean
  setJump: (on: boolean) => void
  diorama: boolean
  coverage: boolean
  setCoverage: (v: boolean) => void
  extra?: ReactNode
}) {
  const t = useT()
  const lights = board.lighting ?? defaultGmLighting(board.surface)
  const patch = (change: Partial<GmLighting>) =>
    edit((b) => ({ ...b, lighting: { ...lights, ...change } }), true, t('Iluminação', 'Lighting'))
  return (
    <div className="gm-map-tool-group gm-light-controls">
      {(['fog','snow','rain'] as const).map(field=><button type="button" className="gm-button" key={field}
        aria-pressed={!!board.weather?.[field]} onClick={()=>edit(b=>({...b,weather:{...b.weather,[field]:!b.weather?.[field]}}),true,t('Clima','Weather'))}>
        {field==='snow'?t('Neve caindo','Snowfall'):field==='rain'?t('Chuva','Rain'):t('Neblina','Fog')}</button>)}
      {diorama && (
        <label>
          {t('Luz', 'Light')}{' '}
          <select
            aria-label={t('Iluminação', 'Lighting')}
            value={lights.level}
            onChange={(e) => patch({ level: e.target.value as GmLighting['level'] })}
          >
            {lightLevels.map((l, i) => (
              <option key={l} value={l}>
                {[t('Desligada', 'Off'), t('Suave', 'Soft'), t('Atmosférica', 'Atmospheric')][i]}
              </option>
            ))}
          </select>
        </label>
      )}
      <label>
        {t('Ambiente', 'Ambient')}{' '}
        <select
          aria-label={t('Luz de fundo', 'Ambient light')}
          value={lights.ambient ?? 'lit'}
          onChange={(e) => patch({ ambient: e.target.value as GmLighting['ambient'] })}
        >
          <option value="lit">{t('Luz plena', 'Full daylight')}</option>
          <option value="dim">{t('Luz limitada', 'Limited light')}</option>
          <option value="dark">{t('Escuridão total', 'Total darkness')}</option>
        </select>
      </label>
      {diorama && lights.level !== 'off' && (
        <label>
          {t('Janelas', 'Windows')}
          <select
            aria-label={t('Luz das janelas', 'Window light')}
            value={lights.windows ?? ''}
            onChange={(e) => patch({ windows: (e.target.value || undefined) as GmLighting['windows'] })}
          >
            <option value="">{t('Automática', 'Automatic')}</option>
            <option value="on">{t('Acesas', 'Lit')}</option>
            <option value="off">{t('Apagadas', 'Unlit')}</option>
          </select>
        </label>
      )}
      <button type="button" className="gm-button" aria-pressed={coverage} onClick={() => setCoverage(!coverage)}>
        {t('Cobertura de luz', 'Light coverage')}
      </button>
      {coverage && (
        <small>{t('I · Iluminado  /  P · Penumbra  /  E · Escuro', 'L · Lit  /  M · Dim  /  D · Dark')}</small>
      )}
      {extra}
      <button
        type="button"
        className="gm-button"
        aria-pressed={overlay}
        onClick={() => setOverlay(!overlay)}
        title={t(
          'Mostrar alturas em metros. Use Inspecionar para editar.',
          'Show heights in metres. Use Inspect to edit.',
        )}
      >
        {t('Elevação', 'Elevation')}
      </button>
      {board.relief?.some((c) => c.material === 'gap') && !board.tacticalOff && (
        <button
          type="button"
          className="gm-button"
          aria-pressed={jump}
          onClick={() => setJump(!jump)}
          title={t(
            'Arraste até o pouso. O salto horizontal gasta metade da Velocidade.',
            'Drag to the landing. A horizontal jump spends half Speed.',
          )}
        >
          {t('Saltar', 'Jump')}
        </button>
      )}
    </div>
  )
}

export function GroundInspector({
  readOnly,
  ground,
  point,
  columns,
  rows,
  edit,
  lighting,
}: {
  ground: Ground
  point: GmPoint
  columns: number
  rows: number
  edit?: EncounterEdit
  readOnly?: boolean
  lighting?: GmLighting
}) {
  const t = useT()
  const cell = ground.at(point.x, point.y)
  const [width, setWidth] = useState(1),
    [height, setHeight] = useState(1)
  const [level, setLevel] = useState(cell?.level ?? 1)
  const [material, setMaterial] = useState<GmReliefCell['material']>(cell?.material ?? 'stone')
  const [rim, setRim] = useState<GmReliefCell['rim']>(cell?.rim ?? 'climb')
  const [edges, setEdges] = useState<GmReliefCell['edges']>(cell?.edges)
  const [walkable, setWalkable] = useState(cell?.walkable ?? true)
  const dirs = {
    north: t('Norte', 'North'),
    east: t('Leste', 'East'),
    south: t('Sul', 'South'),
    west: t('Oeste', 'West'),
  }
  const methods = {
    stairs: t('Escada', 'Stairs'),
    ramp: t('Rampa', 'Ramp'),
    ladder: t('Escada de mão', 'Ladder'),
    climb: t('Escalada', 'Climb'),
    blocked: t('Bloqueado', 'Blocked'),
    jump: t('Salto', 'Jump'),
    flat: t('Plano', 'Level'),
  }
  const materials = {
    timber: t('Tablado', 'Stage'),
    rock: t('Rocha', 'Rock'),
    earth: t('Colina', 'Hill'),
    sand: t('Arenito', 'Sandstone'),
    stone: t('Pedra', 'Stone'),
    ice: t('Gelo', 'Ice'),
    bridge: t('Ponte', 'Bridge'),
    gap: t('Vão', 'Gap'),
  }
  const profiles = [
    t('Taverna', 'Tavern'),
    t('Masmorra', 'Dungeon'),
    t('Floresta', 'Forest'),
    t('Caverna', 'Cavern'),
    t('Templo', 'Temple'),
    t('Neve', 'Snow'),
    t('Pântano', 'Swamp'),
    t('Deserto', 'Desert'),
    t('Laboratório', 'Laboratory'),
    t('Estação', 'Station'),
    t('Selva', 'Jungle'),
  ]
  const describe = (n: number) =>
    metresLabel(n) +
    ' · ' +
    (n > 0 ? '+' : '') +
    n +
    ' ' +
    (Math.abs(n) === 1 ? t('quadrado', 'square') : t('quadrados', 'squares'))
  const neighbours = reliefNeighbours(ground.at, point, columns, rows).filter((n) => n.via !== 'flat')
  function apply(clear: boolean) {
    edit?.(
      (b) => {
        const endX = Math.min(point.x + width, columns),
          endY = Math.min(point.y + height, rows)
        const relief = (b.relief ?? []).filter((c) => c.x < point.x || c.x >= endX || c.y < point.y || c.y >= endY)
        if (!clear)
          for (let y = point.y; y < endY; y++)
            for (let x = point.x; x < endX; x++)
              relief.push({
                x,
                y,
                material,
                rim,
                ...(edges && material !== 'gap' && { edges }),
                level: material === 'gap' ? -Math.min(2, Math.max(1, Math.abs(level))) : level,
                ...(level === 0 && material !== 'gap' && { trim: cell?.trim ?? 'rise' }),
                walkable: walkable && material !== 'gap',
              })
        return { ...b, relief: relief.length ? relief : undefined }
      },
      true,
      t('Relevo', 'Relief'),
    )
  }
  return (
    <div className="gm-ground-inspector">
      <strong>
        {t('Elevação', 'Elevation')} · {describe(cell?.level ?? 0)} {cell?.trim && t('· Decorativo', '· Decorative')}{' '}
        {cell && ' · ' + materials[cell.material]}
        {cell && !cell.walkable ? ' · ' + t('Sem apoio', 'No footing') : ''}
      </strong>
      {!!neighbours.length && (
        <div>
          {neighbours.map((n) => {
            const delta = n.level - (cell?.level ?? 0)
            const difficult = n.via === 'ladder' || n.via === 'climb'
            return (
              <div key={n.dir}>
                {dirs[n.dir]} · {methods[n.via]}{' '}
                {delta !== 0 && (
                  <>
                    {' '}
                    {delta > 0 ? '↑' : '↓'} {Math.abs(delta) * metersPerSquare} m
                  </>
                )}
                {' · '}
                {t('Destino', 'Destination')} {describe(n.level)}
                {difficult && t(' · Escalada (terreno difícil a pé)', ' · Climb (difficult on foot)')}
              </div>
            )
          })}
        </div>
      )}
      {edit && (
        <>
          {neighbours.some(({ via }) => via === 'ladder' || via === 'climb') && (
            <small>
              {t(
                'Sem Escalada ou Aderência, o trecho vertical custa o dobro e a criatura fica Vulnerável enquanto escala.',
                'Without Climb or Cling, climbing costs double on the vertical section and makes the creature Vulnerable during the crossing.',
              )}
            </small>
          )}
          {(!!cell?.level || neighbours.some((n) => n.level !== 0)) && (
            <div className="gm-relief-fields" role="group" aria-label={t('Teste por desnível', 'Elevation check')}>
              <span>{t('Teste por desnível', 'Elevation check')}</span>
              {(['favor', 'hinder'] as const).map((edge) => (
                <button
                  key={edge}
                  type="button"
                  className="gm-button"
                  title={edge === 'favor' ? 'd20 + d6' : 'd20 − d6'}
                  onClick={() => openQuickDice([{ sides: 20, count: 1, edge }])}
                >
                  {edge === 'favor' ? t('Favor', 'Favor') : t('Impedimento', 'Hinder')}
                </button>
              ))}
            </div>
          )}
          {!readOnly && <details>
            <summary>{t('Editar relevo e ambiente', 'Edit relief and ambience')}</summary>
            <div className="gm-relief-fields">
              <label>
                {t('Altura', 'Height')}
                <select value={level} onChange={(e) => setLevel(+e.target.value)}>
                  {(material === 'gap' ? [-2, -1] : [-2, -1, 0, 1, 2, 3]).map((n) => (
                    <option key={n} value={n}>
                      {describe(n)} {n === 0 && t('· Decorativo', '· Decorative')}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                {t('Superfície', 'Surface')}
                <select
                  value={material}
                  onChange={(e) => {
                    setMaterial(e.target.value as typeof material)
                    if (e.target.value !== 'gap') setWalkable(true)
                    else setLevel(-Math.min(2, Math.max(1, Math.abs(level))))
                  }}
                >
                  {reliefMaterials.map((k) => (
                    <option key={k} value={k}>
                      {materials[k]}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                {t('Acesso pelas bordas', 'Edge access')}
                <select
                  value={rim}
                  onChange={(e) => {
                    setRim(e.target.value as typeof rim)
                    setEdges(undefined)
                  }}
                >
                  {reliefAccess.map((k) => (
                    <option key={k} value={k}>
                      {methods[k]}
                    </option>
                  ))}
                </select>
              </label>
              {material !== 'gap' && (
                <details>
                  <summary>{t('Acesso por direção', 'Directional access')}</summary>
                  {reliefDirections.map((d) => (
                    <label key={d}>
                      {dirs[d]}
                      <select
                        value={edges?.[d] ?? ''}
                        onChange={(event) => {
                          const next = { ...edges }
                          const value = reliefAccess.find((k) => event.target.value === k)
                          if (value) next[d] = value
                          else delete next[d]
                          setEdges(Object.keys(next).length ? next : undefined)
                        }}
                      >
                        <option value="">{t('Usar borda', 'Use edge setting')}</option>
                        {reliefAccess.map((k) => (
                          <option key={k} value={k}>
                            {methods[k]}
                          </option>
                        ))}
                      </select>
                    </label>
                  ))}
                </details>
              )}
              <label>
                <input
                  type="checkbox"
                  checked={walkable && material !== 'gap'}
                  disabled={material === 'gap'}
                  onChange={(e) => setWalkable(e.target.checked)}
                />
                {t('Transitável', 'Walkable')}
              </label>
              {(
                [
                  ['width', t('Colunas', 'Columns'), width, columns - point.x, setWidth],
                  ['height', t('Linhas', 'Rows'), height, rows - point.y, setHeight],
                ] as const
              ).map(([k, label, value, max, set]) => (
                <label key={k}>
                  {label}
                  <select value={value} onChange={(e) => set(+e.target.value)}>
                    {Array.from({ length: max }, (_, i) => (
                      <option key={i}>{i + 1}</option>
                    ))}
                  </select>
                </label>
              ))}
              <button type="button" className="gm-button" onClick={() => apply(false)}>
                {t('Aplicar relevo', 'Apply relief')}
              </button>
              <button type="button" className="gm-button" onClick={() => apply(true)}>
                {t('Nivelar', 'Level ground')}
              </button>
              {([true, false] as const).map((mark) => (
                <button
                  type="button"
                  key={String(mark)}
                  className="gm-button"
                  onClick={() =>
                    edit(
                      (b) => {
                        const endX = Math.min(point.x + width, columns),
                          endY = Math.min(point.y + height, rows)
                        const dim = (b.lighting?.dim ?? []).filter(
                          (c) => c.x < point.x || c.x >= endX || c.y < point.y || c.y >= endY,
                        )
                        if (mark)
                          for (let y = point.y; y < endY; y++) for (let x = point.x; x < endX; x++) dim.push({ x, y })
                        return {
                          ...b,
                          lighting: {
                            ...defaultGmLighting(b.surface),
                            ...b.lighting,
                            dim: dim.length ? dim : undefined,
                          },
                        }
                      },
                      true,
                      t('Penumbra', 'Dim light'),
                    )
                  }
                >
                  {mark ? t('Marcar penumbra', 'Mark dim area') : t('Restaurar luz de fundo', 'Restore ambient light')}
                </button>
              ))}
            </div>
            <label>
              {t('Luz ambiente', 'Ambient profile')}{' '}
              <select
                value={lighting?.profile ?? ''}
                onChange={(e) => {
                  const profile = e.target.value as GmLighting['profile']
                  edit(
                    (b) => ({ ...b, lighting: { ...lighting, level: lighting?.level ?? 'atmospheric', profile } }),
                    true,
                    t('Iluminação', 'Lighting'),
                  )
                }}
              >
                <option value="" disabled>
                  {t('Escolher', 'Select')}
                </option>
                {lightingProfiles.map((p, i) => (
                  <option key={p} value={p}>
                    {profiles[i]}
                  </option>
                ))}
              </select>
            </label>
          </details>}
        </>
      )}
    </div>
  )
}

import { itemById, rangeLimits } from '@vagabond/domain/gear'
import { formatGridDistance } from '@vagabond/domain/distance'
import { equippedLight } from '@vagabond/domain/gm-lights'
import { lightBand, lightIds, sourceBand } from '@vagabond/domain/light-items'
import type { GmLightSource, HeldLight, LightId } from '@vagabond/domain/light-items'
import { sceneryLights } from '@vagabond/domain/gm-lights'
import type { LitCell } from '@vagabond/domain/gm-lights'
import type { GmToken } from '@vagabond/domain/gm-table'
import { useLanguage } from './language'

export function LightInspector({
  cell,
  token,
  held = [],
  edit,
}: {
  cell: LitCell
  token?: GmToken
  held?: HeldLight[]
  edit?: EncounterEdit
}) {
  const t = useT(),
    en = useLanguage() === 'en'
  const [id, choose] = useState<LightId>(token?.scenery ? 'fixture' : 'torch-basic')
  const lamps = token ? sceneryLights(token) : []
  const natural = token && sceneryLights({ ...token, lights: undefined }).length > 0
  const name = (key: LightId) =>
    key === 'fixture'
      ? t('Luz do cenário', 'Scenery light')
      : key === 'light'
        ? t('Magia de Luz', 'Light spell')
        : key === 'moon'
          ? t('Magia da Lua', 'Moon spell')
          : (itemById.get(key)?.[en ? 'original' : 'name'] ?? key)
  function update(list: GmLightSource[]) {
    if (!edit || !token) return
    edit(
      (b) => ({
        ...b,
        tokens: b.tokens.map((m) => (m.id === token.id ? { ...m, lights: list.length ? list : undefined } : m)),
      }),
      true,
      t('Fonte de luz', 'Light source'),
    )
  }
  const render = (s: GmLightSource, index: number, available = true) => {
    const patch = (change: Partial<GmLightSource>) =>
      update(
        index < 0
          ? [...lamps, { ...s, ...change }]
          : lamps.map((item, i) => (i === index ? { ...s, ...change } : item)),
      )
    const band = sourceBand(s)
    const label = name(s.id)
    return (
      <div className="gm-relief-fields" key={s.slot ? s.slot + s.id + index : index}>
        <strong>
          {label}
          {s.slot === 'left'
            ? t(' · mão esquerda', ' · left hand')
            : s.slot === 'right'
              ? t(' · mão direita', ' · right hand')
              : ''}
        </strong>
        {band && (
          <small>
            {band === 'near' ? t('Próximo', 'Near') : t('Imediato', 'Close')} ·{' '}
            {formatGridDistance(rangeLimits[band], en)}
          </small>
        )}
        {!lightBand(s.id) && (
          <label>
            {t('Alcance do mestre', 'GM range')}
            <select value={band ?? ''} onChange={(e) => patch({ band: e.target.value as GmLightSource['band'] })}>
              <option value="" disabled>
                {t('Escolher', 'Select')}
              </option>
              <option value="close">{t('Imediato', 'Close')}</option>
              <option value="near">{t('Próximo', 'Near')}</option>
            </select>
          </label>
        )}
        {(!lightBand(s.id) || s.id.endsWith('lantern')) && (
          <label>
            {t('Feixe', 'Beam')}
            <select
              value={s.beam ?? ''}
              onChange={(e) =>
                patch({ beam: (e.target.value as GmLightSource['beam']) || undefined, direction: undefined })
              }
            >
              <option value="" disabled={s.id === 'bullseye-lantern'}>
                {s.id === 'bullseye-lantern' ? t('Escolher', 'Select') : t('Ao redor', 'All around')}
              </option>
              <option value="cone">Cone</option>
              <option value="line">{t('Linha', 'Line')}</option>
            </select>
          </label>
        )}
        {s.id === 'bullseye-lantern' && (
          <small>{t('Segue a orientação do portador', 'Follows the carrier’s facing')}</small>
        )}
        {s.beam && s.id !== 'bullseye-lantern' && (
          <label>
            {t('Direção', 'Direction')}
            <select
              value={s.direction ?? ''}
              onChange={(e) => patch({ direction: (e.target.value as GmLightSource['direction']) || undefined })}
            >
              <option value="">{t('Acompanhar', 'Follow facing')}</option>
              <option value="north">{t('Norte', 'North')}</option>
              <option value="east">{t('Leste', 'East')}</option>
              <option value="south">{t('Sul', 'South')}</option>
              <option value="west">{t('Oeste', 'West')}</option>
            </select>
          </label>
        )}
        {available ? (
          <button
            type="button"
            className="gm-button"
            disabled={!band || (s.id === 'bullseye-lantern' && !s.beam) || (index < 0 && lamps.length >= 16)}
            onClick={() => patch({ on: !s.on })}
          >
            {s.on ? t('Apagar', 'Extinguish') : t('Acender', 'Ignite')} · {label}
          </button>
        ) : (
          <small>{t('Guardado · sem luz', 'Unequipped · off')}</small>
        )}
        {index >= 0 && token?.lights && (
          <button type="button" className="gm-button" onClick={() => update(lamps.filter((_, i) => index !== i))}>
            {natural && lamps.length === 1
              ? t('Restaurar luz padrão', 'Restore default light')
              : t('Remover luz', 'Remove light')}
          </button>
        )}
      </div>
    )
  }
  return (
    <div className="gm-ground-inspector">
      <strong data-light-condition={cell.condition}>
        {t('Luz', 'Light')} ·{' '}
        {cell.condition === 'lit'
          ? t('Iluminado', 'Lit')
          : cell.condition === 'dim'
            ? t('Penumbra', 'Dim')
            : t('Escuro', 'Dark')}
        {cell.sun && t(' · solar', ' · sunlight')}
        {cell.moon && t(' · lunar', ' · moonlight')}
      </strong>
      {edit && token && (
        <details className="gm-light-editor">
          <summary>
            {t('Fontes de luz', 'Light sources')} · {token.name || '#' + token.id}
          </summary>
          {token.kind === 'object' &&
            (hasWindow(token) || token.scenery === 'counter' || (token.scenery && lampColors[token.scenery])) &&
            !token.lights?.some((s) => !s.appearance) && (
              <div className="gm-relief-fields">
                <label>
                  {t('Brilho decorativo', 'Decorative glow')}
                  <select
                    value={token.windowLight === undefined ? '' : token.windowLight ? 'on' : 'off'}
                    onChange={(e) => {
                      const value = e.target.value
                      edit(
                        (b) => ({
                          ...b,
                          tokens: b.tokens.map((m) =>
                            m.id === token.id ? { ...m, windowLight: value ? value === 'on' : undefined } : m,
                          ),
                        }),
                        true,
                        t('Brilho decorativo', 'Decorative glow'),
                      )
                    }}
                  >
                    <option value="">{t('Automático', 'Automatic')}</option>
                    <option value="on">{t('Aceso', 'Lit')}</option>
                    <option value="off">{t('Apagado', 'Unlit')}</option>
                  </select>
                </label>
                <small>
                  {t(
                    'Apenas visual. Para alterar a cobertura, adicione uma fonte e escolha o alcance.',
                    'Visual only. Add a source and choose a range to change coverage.',
                  )}
                </small>
              </div>
            )}
          {beacon(token.scenery) && !lamps.length && (
            <button
              type="button"
              className="gm-button"
              onClick={() => update([{ id: 'fixture', beam: 'cone', direction: 'south', on: false }])}
            >
              {t('Configurar feixe fixo do farol', 'Configure stationary beacon')}
            </button>
          )}
          {held.map((h) => {
            const i = lamps.findIndex((s) => s.id === h.id && s.slot === h.slot)
            return render(
              lamps[i] ?? equippedLight(h),
              i,
            )
          })}
          {lamps.map((s, i) =>
            s.appearance ? (
              <small key={i}>
                {t('Luz vinculada · edite em Fonte de luz', 'Attached light · edit in Light source')}
              </small>
            ) : s.slot ? (
              held.some((h) => s.slot === h.slot && s.id === h.id) ? null : (
                render(s, i, false)
              )
            ) : (
              render(s, i)
            ),
          )}
          <div className="gm-relief-fields">
            <label>
              {t('Fonte manual', 'Manual source')}
              <select value={id} onChange={(e) => choose(e.target.value as LightId)}>
                {lightIds.map((k) => (
                  <option key={k} value={k}>
                    {name(k)}
                  </option>
                ))}
              </select>
            </label>
            <button
              type="button"
              className="gm-button"
              disabled={lamps.length >= 16}
              onClick={() =>
                update([...lamps, { id, on: false, ...(id === 'bullseye-lantern' && { beam: 'cone' as const }) }])
              }
            >
              {t('Adicionar luz', 'Add light')}
            </button>
          </div>
          <small>
            {t(
              'Fontes manuais acompanham o marcador. A mesa decide duração, combustível, Favor e Impedimento.',
              'Manual sources follow this marker. The table decides duration, fuel, Favor and Hinder.',
            )}
          </small>
        </details>
      )}
    </div>
  )
}
