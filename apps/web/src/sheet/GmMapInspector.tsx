import { memo, useMemo, useState } from 'react'
import { Bookmark, Box, BrickWall, CircleDashed, DoorOpen, Flag, Hexagon, Layers3, Mountain, PawPrint, Sparkles, Waves, X } from 'lucide-react'
import { gmFootprintCells, gmFootprintHasCell } from '@vagabond/domain/gm-grid'
import { gmAreaCoverage } from '@vagabond/domain/gm-area-geometry'
import type { GmAreaGeometry } from '@vagabond/domain/gm-table'
import type { GmPoint } from '@vagabond/domain/gm-grid'
import { gmMapElementRules, gmMapSemantic } from '@vagabond/domain/gm-map-semantics'
import type { GmMapItem, GmMapSemantic } from '@vagabond/domain/gm-map-semantics'
import type { gmTerrainAt } from '@vagabond/domain/gm-movement'
import { ChoiceField, ChoiceOption, Selection } from './Selection'
import { useT } from './language'
import './gm-map-semantics.css'

const shapes = {
  normal: [Hexagon, 'Terreno normal', 'Normal terrain'],
  difficult: [Mountain, 'Terreno difícil', 'Difficult terrain'],
  magical: [Sparkles, 'Terreno mágico', 'Magical terrain'],
  climb: [Mountain, 'Escalada', 'Climbing terrain'],
  water: [Waves, 'Água', 'Water'],
  wall: [BrickWall, 'Parede', 'Wall'],
  barrier: [Layers3, 'Barreira', 'Barrier'],
  obstacle: [Box, 'Obstáculo sólido', 'Solid obstacle'],
  opening: [DoorOpen, 'Abertura', 'Opening'],
  start: [Flag, 'Posição inicial', 'Starting position'],
  marker: [Bookmark, 'Marcador', 'Marker'],
  creature: [PawPrint, 'Criatura', 'Creature'],
  area: [CircleDashed, 'Área marcada', 'Marked area'],
} as const

export function GmMapSemanticIcon({ type }: { type: GmMapSemantic }) {
  const Icon = shapes[type][0]
  return <span className="gm-semantic-swatch" data-semantic={type}><Icon size={15} aria-hidden="true" /></span>
}

export function useGmSemanticName() {
  const t = useT()
  return (key: GmMapSemantic) => t(shapes[key][1], shapes[key][2])
}

export type GmMapInspection = { point: GmPoint; id?: string | number }
type InspectionArea = GmAreaGeometry & { id: number; name?: string }
export function gmInspectableAreas(areas: readonly InspectionArea[], point: GmPoint) {
  return areas.filter((area) => gmAreaCoverage(area)?.(point)).map((area): GmMapItem => ({
    ...point, id: 'area:' + area.id, name: area.name, kind: 'area', symbol: 'sparkles',
  }))
}
export function gmAreaInspectionPoint(area: GmAreaGeometry, board: { columns: number; rows: number }) {
  const covers = gmAreaCoverage(area)
  const hint = [area.origin, area.end].find((point) => point && covers?.(point))
  if (hint) return hint
  for (let y = 0; y < board.rows; y++) {
    for (let x = 0; x < board.columns; x++) if (covers?.({ x, y })) return { x, y }
  }
  return area.origin
}
export type GmMapInspectorRules = Parameters<typeof gmTerrainAt>[3] & { prone?: boolean; unable?: boolean }
export const mapItemsAt = <T extends GmMapItem>(tokens: readonly T[], point: GmPoint, hex: boolean) =>
  tokens.filter((item) => gmFootprintHasCell(item, point, hex))
const noSpecialMovement: GmMapInspectorRules = { movementMode: 'walk', treadsLightly: false }

export function useGmMapInspection() {
  const [inspection, setInspection] = useState<GmMapInspection>()
  return { inspection, setInspection }
}

export const GmMapLegend = memo(function GmMapLegend({ tokens, geometry, publicView, hasAreas, openType }: {
  tokens: readonly GmMapItem[]; openType: (type: GmMapSemantic) => void
  geometry?: { columns: number; rows: number }; publicView?: boolean; hasAreas?: boolean
}) {
  const t = useT()
  const name = useGmSemanticName()
  const types = useMemo(() => {
    const found = new Set(tokens.map(gmMapSemantic))
    if (geometry) {
      const covered = new Set(tokens.filter(({ kind, terrain, symbol }) => kind === 'object' && (terrain || symbol === 'wall'))
        .flatMap((token) => gmFootprintCells(token)).map(({ x, y }) => y * geometry.columns + x))
      if (covered.size < geometry.columns * geometry.rows) found.add('normal')
    } else found.add('normal')
    if (hasAreas) found.add('area')
    return found
  }, [tokens, geometry?.columns, geometry?.rows, hasAreas])
  return <details className="gm-map-legend"><summary>{t('Legenda do mapa', 'Map legend')}</summary>
    <div>{Object.keys(shapes).filter((type): type is GmMapSemantic => types.has(type as GmMapSemantic))
      .map((type) => <button key={type} type="button" className="gm-semantic-entry text-button" onClick={() => openType(type)}>
        <GmMapSemanticIcon type={type} />{publicView && type === 'normal' ? t('Célula', 'Cell') : name(type)}</button>)}</div>
  </details>
})

export function GmMapInspector<T extends GmMapItem>({ tokens, inspection, hex = false, onChange, onClose, rules, reference,
  surface,ground,discovery, referenceModes, onMode, getLabel, onEdit, onRemove, onLock, locked, onParticipant, areas, publicView = false }: {
  tokens: readonly T[]; inspection: GmMapInspection; hex?: boolean; onChange: (selection: GmMapInspection) => void; onClose: () => void
  rules?: GmMapInspectorRules; reference?: string; referenceModes?: GmMapInspectorRules['movementMode'][]
  onMode?: (mode: GmMapInspectorRules['movementMode']) => void; getLabel?: (item: T) => string
  onEdit?: (item: T) => void; onRemove?: (item: T) => void; onLock?: (item: T) => void; locked?: (item: T) => boolean
  surface?:import('@vagabond/domain/gm-relief').GmReliefCell
  ground?: React.ReactNode
  discovery?: React.ReactNode
  onParticipant?: (item: T) => void; publicView?: boolean; areas?: readonly InspectionArea[]
}) {
  const t = useT()
  const semanticName = useGmSemanticName()
  const { point, id } = inspection
  const here = useMemo(() => mapItemsAt(tokens, point, hex), [tokens, point.x, point.y, hex])
  const item = here.find((entry) => entry.id === id)
  const markedAreas = useMemo(() => hex ? [] : gmInspectableAreas(areas ?? [], point), [areas, point.x, point.y, hex])
  const markedArea = markedAreas.find((area) => area.id === id)
  const type = item ? gmMapSemantic(item) : markedArea ? 'area' : 'normal'
  const deck=type==='water'&&surface?.material==='bridge'
  const state = item && (!publicView || item.terrain || item.mapRole)
    ? gmMapElementRules(item, rules ?? noSpecialMovement) : undefined
  const count = item ? gmFootprintCells(item, hex).length : 1
  const label = (entry: T) => getLabel?.(entry) || entry.name || semanticName(gmMapSemantic(entry))
  const descriptions: Record<GmMapSemantic, string> = {
    normal: publicView ? t('Célula sem terreno especial publicado.', 'No special terrain has been published for this cell.')
      : t('Movimento padrão na grade registrada.', 'Standard movement on the recorded grid.'),
    difficult: t('Terreno difícil registrado para o cálculo de deslocamento.', 'Difficult terrain recorded for movement calculations.'),
    magical: t('Terreno difícil de origem mágica.', 'Magical difficult terrain.'),
    climb: t('Trecho de escalada registrado no mapa.', 'Climbing section recorded on the map.'),
    water: t('Região alagada registrada para deslocamento.', 'Flooded region recorded for movement.'),
    wall: t('Bloqueio físico registrado no mapa.', 'Physical blockage recorded on the map.'),
    barrier: t('Barreira com o mesmo bloqueio físico de uma parede.', 'Barrier with the same physical blockage as a wall.'),
    obstacle: t('Obstáculo sólido com o mesmo bloqueio de movimento de uma parede.', 'Solid obstacle with the same movement blockage as a wall.'),
    opening: t('Passagem demarcada com movimento padrão.', 'Marked opening with standard movement.'),
    start: t('Referência de preparação. A bandeira é informativa.', 'Preparation reference. The flag is informational.'),
    marker: t('Marcador informativo. Propriedades adicionais dependem do Mestre.', 'Informational marker. Any additional properties depend on the GM.'),
    area: t('Sobreposição de referência. Sua presença não altera o custo de movimento.', 'Reference overlay. It does not change movement costs.'),
    creature: t('O corpo ocupa estas células. A passagem por uma criatura depende de lado, tamanho e permissões.', 'Its body occupies these cells. Passage depends on side, size and permissions.'),
  }
  const modes = new Map([
    ['walk', t('Caminhar', 'Walk')], ['fly', t('Voar', 'Fly')], ['glide', t('Planar', 'Glide')],
    ['climb', t('Escalar', 'Climb')], ['cling', t('Aderir', 'Cling')], ['swim', t('Nadar', 'Swim')], ['phase', t('Fase', 'Phase')],
  ])
  return <section className="gm-map-inspector" aria-label={t('Inspetor do mapa', 'Map inspector')} data-inspected-type={type}>
    <div className="gm-map-inspector-head">
      <GmMapSemanticIcon type={type} />
      <strong>{item ? label(item) : markedArea?.name || semanticName(type)}</strong>
      <span className="quiet">{point.x + 1}, {point.y + 1}</span>
      <button type="button" className="icon-action" aria-label={t('Fechar inspeção do mapa', 'Close map inspection')} onClick={onClose}><X size={15} /></button>
    </div>
    {!!(here.length || markedAreas.length) && <ChoiceField className="field" label={t('Elementos nesta posição', 'Elements at this position')}>
      <Selection value={item || markedArea ? String((item ?? markedArea)!.id) : ''} onChange={(value) =>
        onChange({ point, id: [...here, ...markedAreas].find((entry) => String(entry.id) === value)?.id })}>
        <ChoiceOption value="">{t('Célula', 'Cell')}</ChoiceOption>
        {markedAreas.map((entry) => <ChoiceOption key={entry.id} value={String(entry.id)}>{entry.name || semanticName('area')}</ChoiceOption>)}
        {here.map((entry) => <ChoiceOption key={entry.id} value={String(entry.id)}>{label(entry)}</ChoiceOption>)}
      </Selection>
    </ChoiceField>}
    <div className="gm-map-inspector-facts">
      <span>{semanticName(type)}{!markedArea && ` · ${item?.width ?? 1} × ${item?.height ?? 1} · ${count} ${t('cél.', 'cells')}`}</span>
      <span>{deck?t('Água sob a ponte. A travessia usa o piso da ponte.','Water below the bridge. Movement uses the deck.'):type==='normal'&&surface?t('Consulte os acessos abaixo.','Check the access routes below.'):descriptions[type]}</span>
      {reference && <span>{t('Referência', 'Reference')} · {reference}{rules?.movementMode && ` · ${modes.get(rules.movementMode)}`}</span>}
      {reference && onMode && referenceModes && referenceModes.length > 1 && <ChoiceField className="field" label={t('Tipo de movimento', 'Movement type')}>
        <Selection value={rules?.movementMode} onChange={(id) => onMode(id as GmMapInspectorRules['movementMode'])}>
          {referenceModes.flatMap((id) => id ? [<ChoiceOption key={id} value={id}>{modes.get(id)}</ChoiceOption>] : [])}
        </Selection>
      </ChoiceField>}
      {(type === 'normal' && !publicView || state && type !== 'creature') && !hex && !deck && (!surface||state?.wall||state?.difficult) && <span>
        {state?.blocked ? t('Passagem bloqueada. Movimento em Fase pode atravessar.', 'Passage blocked. Phase can pass through.')
          : state?.wall ? t('Fase pode atravessar. Terminar aqui não é um destino legal.', 'Phase can pass through. Ending here is not a legal destination.')
          : state?.difficult ? t('Travessia com custo dobrado.', 'Traversal costs double.')
          : t('Travessia com custo normal.', 'Traversal uses normal cost.')}
      </span>}
      {reference && rules?.unable && <span>{t('O participante está impedido de se mover.', 'The participant cannot move right now.')}</span>}
      {reference && rules?.prone && !rules.unable && <span>{t('Rastejar dobra o custo do trajeto.', 'Crawling doubles the route cost.')}</span>}
      {publicView && state && <small>{t('O Mestre arbitra a travessia durante a partida.', 'The GM adjudicates traversal during play.')}</small>}
      {state && state.wall && <span>{t('Visão bloqueada na avaliação tática. Cobertura depende da decisão do Mestre.',
        'Blocks line of sight in tactical evaluation. Cover is adjudicated by the GM.')}</span>}
      {['wall', 'barrier', 'obstacle', 'difficult', 'magical', 'water', 'climb'].includes(type) &&
        <small>{t('Regras · Velocidade, terreno e ocupação (Alpha 5)', 'Rules · Speed, terrain and spaces (Alpha 5)')}</small>}
    </div>
    {ground}
    {discovery}
    {item && (onEdit || onRemove || onLock || onParticipant && type === 'creature') && <div className="gm-map-inspector-actions">
      {onEdit && <button className="gm-button" type="button" onClick={() => onEdit(item)}>{t('Editar elemento', 'Edit element')}</button>}
      {onRemove && <button className="gm-button" type="button" onClick={() => { onRemove(item); onChange({ point }) }}>{t('Retirar elemento', 'Remove element')}</button>}
      {onLock && <button className="gm-button" type="button" aria-pressed={locked?.(item) ?? false} onClick={() => onLock(item)}>
        {t('Preservar na geração', 'Preserve during generation')}</button>}
      {onParticipant && type === 'creature' && <button className="gm-button" type="button" onClick={() => onParticipant(item)}>
        {t('Ver participante', 'Show participant')}</button>}
    </div>}
  </section>
}
