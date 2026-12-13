import { useEffect, useId, useRef } from 'react'
import type { ReactNode } from 'react'
import { ChevronDown, ChevronUp, Eye, EyeOff, Footprints, Minus, Plus, RotateCcw, RotateCw, Shapes, Shield, Swords, Zap, X } from 'lucide-react'
import type { LiveAttack, LiveMovement, LivePawn } from '@vagabond/contracts/live-table'
import { gmFacingLabel, gmTokenFacing, gmTurnFacing } from '@vagabond/domain/gm-facing'
import type { GmFacing } from '@vagabond/domain/gm-facing'
import type { GmPoint } from '@vagabond/domain/gm-grid'
import { gmFormatMovement } from '@vagabond/domain/gm-path'
import type { GmMovementMode } from '@vagabond/domain/gm-speed'
import { spellAreaQuote, spellDeliveryDimensions } from '@vagabond/domain/spell-calculator'
import { spells } from '@vagabond/rulebook/magic'
import { ChoiceOption, Selection } from './Selection'
import { GmInspectorFacts, GmInspectorSection } from './GmParticipantInspector'
import { creatureType } from './CreatureReference'
import { deliveryIcons, useCastingDeliveries } from './SpellSelection'
import { displayName, useLanguage, useT } from './language'
import { gmAreaTools, gmHasDirection } from './gm-map-geometry'
import type { GmArea, GmAreaTool } from './gm-map-geometry'
import { GmAvatar } from './GmAvatar'
import { englishPeopleNames, currentAncestryName } from '@vagabond/rulebook/character-names'
import { ancestries, classes } from '@vagabond/rulebook/people'

export type AreaPreview = {
  tool: GmAreaTool; origin: GmPoint; direction: GmFacing; aim?: GmPoint
  steps: number; widthSteps: number; heightSteps: number; spellId?: string; elven?: boolean
}
export type LiveTool = { type: 'attack'; id: string; aim?: GmPoint } | { type: 'area'; area: AreaPreview }
type Pane = 'move' | 'attacks' | 'areas'
const spellById = new Map(spells.map((spell) => [spell.id, spell]))
const portuguesePeopleNames = new Map([...ancestries, ...classes].map(({ original, name }) => [original, name]))
const localParticipantName = (name: string, english: boolean) => (english ? englishPeopleNames : portuguesePeopleNames).get(name) ?? name
const movementLabels = { walk: ['Caminhada', 'Walk'], fly: ['Voo', 'Fly'], climb: ['Escalada', 'Climb'],
  swim: ['Natação', 'Swim'], cling: ['Aderência', 'Cling'], glide: ['Planar', 'Glide'], phase: ['Fase', 'Phase'] } as const

export function liveDirection(origin: GmPoint, direction: GmFacing) {
  const offset = { north: [0, -1], east: [1, 0], south: [0, 1], west: [-1, 0] }[direction]
  return { x: origin.x + offset[0], y: origin.y + offset[1] }
}

export const areaFollowsCaster = ({ spellId, tool }: AreaPreview) =>
  Boolean(spellId) && (tool === 'aura' || tool === 'cone' || tool === 'line')

export function liveAreaGeometry(preview: AreaPreview, pawn?: LivePawn): GmArea {
  const { tool, steps, widthSteps, heightSteps, direction, aim } = preview
  const origin = pawn && areaFollowsCaster(preview) ? pawn : preview.origin
  return { tool, steps, widthSteps, heightSteps, origin: { x: origin.x, y: origin.y },
    end: aim && gmHasDirection(origin, aim) ? aim : liveDirection(origin, direction) }
}

export function initialLiveAim(pawn: LivePawn, aim?: GmPoint) {
  return aim && gmHasDirection(pawn, aim) ? aim : liveDirection(pawn, gmTokenFacing(pawn))
}

export function LiveTactics({ pawn, movement, tool, chooseTool, anchor, pending, showReach, toggleReach,
  track, restore, rush, canRush, changeMode, open, onOpen, compact, pane, onPane, overlaps }: {
  pawn?: LivePawn; movement?: LiveMovement; tool?: LiveTool; chooseTool: (tool?: LiveTool) => void; anchor: GmPoint
  pending: boolean; showReach: boolean; toggleReach: () => void; track: (enabled: boolean) => void; restore: () => void
  rush: () => void; canRush: boolean; changeMode: (id: GmMovementMode) => void; open: boolean; onOpen: () => void; compact: boolean
  pane: Pane; onPane: (pane: Pane) => void; overlaps: readonly string[]
}) {
  const t = useT()
  const english = useLanguage() === 'en'
  const participant = pawn?.participant
  const movementLabel = t('Movimento', 'Movement')
  const attackLabel = t('Ataques', 'Attacks')
  const areaLabel = t('Prévia de área', 'Area preview')
  const activeAttack = tool?.type === 'attack' ? tool.id : undefined
  const area = tool?.type === 'area' ? tool.area : undefined
  const identity = pawn?.name || t('Peão selecionado', 'Selected pawn')
  const subtitle = [
    participant?.creatureType ? creatureType(participant.creatureType, english)
      : participant?.ancestry && localParticipantName(currentAncestryName(participant.ancestry), english),
    participant?.heroClass && localParticipantName(participant.heroClass, english), participant?.level != null ? t('Nv. ', 'Lv. ') + participant.level : undefined,
  ].filter(Boolean).join(' · ')
  const format = (feet: number) => gmFormatMovement(feet, english)
  const id = useId()
  const details = useRef<HTMLDivElement>(null)
  const areas = useRef<HTMLElement>(null)
  useEffect(() => {
    const scroller = details.current
    if (!scroller) return
    const target = !compact && pane === 'areas' && areas.current
    scroller.scrollTop = target ? target.getBoundingClientRect().top - scroller.getBoundingClientRect().top + scroller.scrollTop : 0
  }, [compact, pane])
  const clear = () => { chooseTool(); onPane('move') }
  return <aside className="live-tactics" data-open={!compact || open} aria-label={t('Assistência tática', 'Tactical assistance')}>
    <header className="live-tactics-heading">
      <div className="live-tactics-pawn">
        {pawn ? <>
          <GmAvatar color={pawn.color} symbol={pawn.symbol} name={identity} />
          <div><h2>{identity}</h2>{subtitle && <small>{subtitle}</small>}</div>
        </> : <h2>{areaLabel}</h2>}
      </div>
      {movement?.tracked && movement.remaining !== undefined && movement.maximum !== undefined &&
        <span className="live-budget" role="status" aria-label={t('Movimento restante', 'Remaining movement')}>
          {movement.mode && <span className="live-budget-mode">{movementLabels[movement.mode][Number(english)]} · </span>}
          <strong>{format(movement.remaining)}</strong> {t('restantes', 'remaining')}
        </span>}
      {compact && area && <button className="icon-action live-clear-area" type="button" aria-label={t('Limpar área', 'Clear area')}
        onClick={() => chooseTool()}><X size={16} aria-hidden="true" /></button>}
      <button className="icon-action live-drawer-toggle" type="button" onClick={onOpen} aria-expanded={open} aria-controls={id}
        aria-label={open ? t('Recolher painel tático', 'Collapse tactical panel') : t('Abrir painel tático', 'Open tactical panel')}>
        {open ? <ChevronDown size={20} /> : <ChevronUp size={20} />}
      </button>
    </header>
    {compact && <nav className="live-tactics-tabs" aria-label={t('Ferramentas táticas', 'Tactical tools')}>
        {pawn && <button className="button" type="button" aria-pressed={open && pane === 'move'}
          onClick={() => { clear(); if (!open) onOpen() }}><Footprints size={15} />{movementLabel}</button>}
        {pawn && <button className="button" type="button" aria-pressed={open && pane === 'attacks'}
          onClick={() => { if (pane !== 'attacks') chooseTool(); onPane('attacks'); if (!open) onOpen() }}><Swords size={15} />{attackLabel}</button>}
        <button className="button" type="button" aria-pressed={open && pane === 'areas'}
          onClick={() => { if (pane !== 'areas') chooseTool(); onPane('areas'); if (!open) onOpen() }}><Shapes size={15} />{t('Áreas', 'Areas')}</button>
      </nav>}
    <div id={id} ref={details} className="live-tactics-detail">
      <div className="live-tactics-tools">
        {pawn && movement && (!compact || pane === 'move') && <section className="live-tactics-movement">
          {!compact && <h3><Footprints size={15} />{movementLabel}</h3>}
          <LiveMoveControls movement={movement} pending={pending} track={track} restore={restore} rush={rush} canRush={canRush}
            changeMode={changeMode} showReach={showReach} toggleReach={toggleReach} onMoveTool={tool ? clear : undefined} />
          {participant && <GmInspectorFacts items={[
            [t('PV', 'HP'), participant.hp && participant.hp.current + '/' + participant.hp.maximum],
            [<><Shield size={13} />{t('Armadura', 'Armor')}</>, participant.armor],
          ]} />}
        </section>}
        {pawn && (!compact || pane === 'attacks') && <section className="live-tactics-attacks">
          {!compact && <h3><Swords size={15} />{attackLabel}</h3>}
          <LiveAttacks actions={participant?.actions ?? []} selected={activeAttack}
            choose={(id) => { onPane('attacks'); chooseTool(id === activeAttack ? undefined : { type: 'attack', id }) }} />
          {participant?.abilities?.length ? <GmInspectorSection title={t('Habilidades', 'Abilities')} meta={participant.abilities.length}>
            {participant.abilities.map(({ names, detail }, index) => <p key={index}><strong>{names[Number(english)]}</strong> · {detail[Number(english)]}</p>)}
          </GmInspectorSection> : null}
        </section>}
        {(!compact || pane === 'areas' || !pawn) && <section className="live-tactics-areas" ref={areas}>
          {!compact && <h3><Shapes size={15} />{areaLabel}
            {area && <button className="icon-action" type="button" aria-label={t('Limpar área', 'Clear area')}
              onClick={clear}><X size={16} /></button>}</h3>}
          <LiveAreaControls area={area} casting={participant?.casting} overlaps={overlaps} select={(tool) => {
            onPane('areas')
            chooseTool({ type: 'area', area: { origin: area?.origin ?? anchor, direction: area?.direction ?? (pawn ? gmTokenFacing(pawn) : 'east'),
              tool, steps: 0, widthSteps: 0, heightSteps: 0, spellId: area?.spellId, elven: area?.elven } })
          }} update={(patch) => area && chooseTool({ type: 'area', area: { ...area, ...patch } })} />
        </section>}
      </div>
    </div>
  </aside>
}

function LiveMoveControls({ movement, pending, track, restore, rush, canRush, changeMode, showReach, toggleReach, onMoveTool }: {
  movement: LiveMovement; pending: boolean; track: (enabled: boolean) => void; restore: () => void
  rush: () => void; canRush: boolean; changeMode: (id: GmMovementMode) => void; showReach: boolean; toggleReach: () => void; onMoveTool?: () => void
}) {
  const t = useT()
  const english = useLanguage() === 'en'

  const format = (feet: number) => gmFormatMovement(feet, english)
  return <>
    <div className="live-move-actions">
      <div className="live-pawn-mode" role="group" aria-label={t('Modo de movimento', 'Movement mode')}>
        <button type="button" aria-pressed={!movement.tracked} disabled={pending} onClick={() => { onMoveTool?.(); if (movement.tracked) track(false) }}>{t('Livre', 'Free')}</button>
        <button type="button" aria-pressed={movement.tracked} disabled={pending || movement.maximum === undefined}
          onClick={() => { onMoveTool?.(); if (!movement.tracked) track(true) }}>{t('Acompanhar', 'Track')}</button>
      </div>
      {movement.tracked && <>
        <button type="button" className="icon-action" aria-pressed={showReach && !onMoveTool} aria-label={t('Mostrar alcance restante', 'Show remaining range')}
          title={t('Alcance restante', 'Remaining range')} onClick={() => onMoveTool ? onMoveTool() : toggleReach()}>
          {showReach && !onMoveTool ? <Eye size={16} /> : <EyeOff size={16} />}
        </button>
        <button type="button" className="button" disabled={pending || movement.maximum === undefined}
          onClick={() => { onMoveTool?.(); restore() }}><RotateCcw size={15} />{t('Novo turno', 'New turn')}</button>
      </>}
    </div>
    {!movement.restriction && movement.modes.length > 1 && <div className="live-move-options" role="group" aria-label={t('Tipo de movimento', 'Movement type')}>
      {movement.modes.map(({ id, speed }) => <button key={id} className="button" type="button" aria-pressed={id === movement.mode}
        disabled={pending} onClick={() => { onMoveTool?.(); if (id !== movement.mode) changeMode(id) }}>
        {movementLabels[id][Number(english)]} <strong>{format(speed)}</strong>
      </button>)}
    </div>}
    {movement.tracked && movement.rush !== undefined && <div className="live-rush">
      <button type="button" className="button" disabled={pending || !canRush} onClick={() => { onMoveTool?.(); rush() }}>
        <Zap size={15} aria-hidden="true" /><strong>{t('Correr', 'Rush')}</strong> +{format(movement.rush)} · {t('1 Ação', '1 Action')}
      </button>
    </div>}
    {movement.tracked && movement.rushDeclared !== undefined && <small className="live-rush-used" role="status">
      <Zap size={13} aria-hidden="true" />{t('Corrida registrada', 'Rush declared')} · +{format(movement.rushDeclared)}
    </small>}
    {movement.restriction && <small>{movement.restriction === 'prone' ? t('Caído · rastejar custa o dobro.', 'Prone · crawling costs twice as much.')
      : t('Sem deslocamento disponível pelas regras do peão.', 'This pawn cannot move under its current rules.')}</small>}
    <small className="live-reach-note">{movement.tracked
      ? t('A prévia cobra o terreno publicado no trajeto. O Mestre arbitra o que não aparece no mapa.',
        'The preview charges published terrain along the path. The GM adjudicates what the map does not show.')
      : t('Arraste livremente. O movimento deste turno fica guardado.', 'Drag freely. Tracked movement for this turn is saved.')}</small>
  </>
}

function LiveAttacks({ actions, selected, choose }: { actions: readonly LiveAttack[]; selected?: string; choose: (id: string) => void }) {
  const t = useT()
  const english = useLanguage() === 'en'
  const locale = Number(english)
  return <div className="live-action-list">
    {!actions.length && <small>{t('Sem ataques disponíveis neste perfil.', 'This profile has no available attacks.')}</small>}
    {actions.map(({ id, names, kind, range, detail, notes, skill, critical }) => {
      const open = selected === id
      const numeric = range?.feet
      const label = range?.area && range.size !== undefined ? gmFormatMovement(range.size, english)
        : numeric === null ? range?.far ? t('Distante · à vista', 'Far · in sight') : t('Alcance narrativo', 'Narrative range')
          : numeric === undefined ? undefined : gmFormatMovement(numeric, english)
      return <div className="live-action" key={id}>
        <button type="button" className="button" data-action={kind} aria-pressed={open} onClick={() => choose(id)}>
          <strong>{names[locale]}</strong>{label && <small>{label}</small>}
        </button>
        {open && <div className="live-action-info">
          {skill && <small>{t('Perícia sugerida', 'Suggested skill')} · <strong>{skill.names[locale]}</strong>{skill.difficulty !== null && ' · ' + t('dificuldade ', 'difficulty ') + skill.difficulty}</small>}
          {detail?.[locale] && <p>{/^[\ddDnN+!\- ]+$/.test(detail[locale]) && <strong>{t('Dano', 'Damage')} · </strong>}{detail[locale]}</p>}
          {critical !== undefined && <small>{t('Crítico', 'Critical')} · {critical}</small>}
          {notes?.map((note, index) => <small key={index}>{note[locale]}</small>)}
          {numeric === null && <small>{t('Confira visão e demais condições com o Mestre.', 'Check visibility and other requirements with the GM.')}</small>}
          {range?.area && range.size !== undefined && <small>{range.centered === 'chosen'
            ? t('Escolha o centro no mapa.', 'Choose the center on the map.')
            : range.area === 'cone' || range.area === 'line' ? t('Escolha uma direção no mapa.', 'Choose a direction on the map.') : undefined}</small>}
        </div>}
      </div>
    })}
  </div>
}

function LiveAreaControls({ area, casting, overlaps, select, update }: {
  area?: AreaPreview; casting?: NonNullable<LivePawn['participant']>['casting']; overlaps: readonly string[]
  select: (tool: GmAreaTool) => void; update: (patch: Partial<AreaPreview>) => void
}) {
  const t = useT()
  const language = useLanguage()
  const english = language === 'en'
  const labels = useCastingDeliveries()
  const known = casting?.spells.find(({ id }) => id === area?.spellId)
  const quote = area && casting && known ? spellAreaQuote(area.tool, area.steps, area.widthSteps, area.heightSteps,
    { ...casting, ancestry: known.discount, elven: known.elven && !!area.elven, snareroot: casting.snareroot && known.id === 'sprout' }) : undefined
  const dimensions = area && spellDeliveryDimensions(area.tool, area.steps, area.widthSteps, area.heightSteps)
  const format = (feet: number) => gmFormatMovement(feet, english)
  const directed = area?.tool === 'cone' || area?.tool === 'line'
  const delivery = labels.find(({ id }) => id === area?.tool)
  return <>
    <div className="live-shapes" role="group" aria-label={t('Forma da área', 'Area shape')}>
      {gmAreaTools.map((id) => {
        const Icon = deliveryIcons[id]
        const name = labels.find((label) => label.id === id)!.name
        return <button key={id} type="button" className="button" aria-pressed={area?.tool === id}
          aria-label={name} title={name} onClick={() => select(id)}><Icon size={16} /><span>{name}</span></button>
      })}
    </div>
    {area && dimensions && <div className="live-area-controls">
      {casting && casting.spells.length > 0 && <Selection aria-label={t('Fonte da prévia', 'Preview source')} value={area.spellId ?? ''}
        onChange={(id) => update({ spellId: id || undefined, elven: false })}>
        <ChoiceOption value="">{t('Medida livre', 'Free measurement')}</ChoiceOption>
        {casting.spells.map(({ id }) => <ChoiceOption key={id} value={id}>{displayName(language, spellById.get(id)!)}</ChoiceOption>)}
      </Selection>}
      {dimensions.size !== undefined && <AreaStepper title={area.tool === 'cube' ? t('Cubos', 'Cubes') : area.tool === 'cone' || area.tool === 'line'
        ? t('Comprimento', 'Length') : t('Raio', 'Radius')} value={area.tool === 'cube' ? dimensions.size : format(dimensions.size)}
        step={area.steps} max={30} change={(steps) => update({ steps })} />}
      {dimensions.width !== undefined && <AreaStepper title={t('Largura', 'Width')} value={format(dimensions.width)}
        step={area.widthSteps} max={30} change={(widthSteps) => update({ widthSteps })} />}
      {dimensions.height !== undefined && <AreaStepper title={t('Altura', 'Height')} value={format(dimensions.height)}
        step={area.heightSteps} max={30} change={(heightSteps) => update({ heightSteps })} />}
      {directed && <div className="live-area-axis"><span>{t('Direção', 'Direction')}</span>
        <button type="button" className="icon-action" aria-label={t('Girar à esquerda', 'Rotate left')}
          onClick={() => update({ direction: gmTurnFacing(area.direction, -1), aim: undefined })}><RotateCcw size={15} /></button>
        <strong>{area.aim ? t('Mapa', 'Map') : gmFacingLabel(area.direction, english)}</strong>
        <button type="button" className="icon-action" aria-label={t('Girar à direita', 'Rotate right')}
          onClick={() => update({ direction: gmTurnFacing(area.direction, 1), aim: undefined })}><RotateCw size={15} /></button>
      </div>}
      {known?.elven && <button type="button" className="button" aria-pressed={!!area.elven}
        onClick={() => update({ elven: !area.elven })}>{t('Desconto élfico', 'Elven discount')}</button>}
      {quote ? <p className="live-area-quote">
        <strong>{quote.mana} Mana</strong> · {quote.preparation ? t('preparo do Glifo', 'Glyph preparation') : t('entrega do efeito', 'effect delivery')}
        {casting?.mana !== undefined && <> · {casting.mana} {t('disponíveis na Mesa', 'available on the Table')}</>}
        <small>{casting?.blocked ? t('A ficha na Mesa registra uma restrição de Conjuração.', 'The sheet on the Table records a casting restriction.')
          : quote.exceedsLimit ? t('Excede o limite por Conjuração.', 'Exceeds the casting limit.')
            : quote.exceedsPool || quote.missingMana ? t('Mana insuficiente na Mesa.', 'Insufficient Mana on the Table.')
              : casting?.limit === undefined ? t('Limite não registrado na Mesa.', 'Casting limit unavailable on the Table.')
                : t('Confira os demais custos na ficha.', 'Check any other costs on the sheet.')}</small>
      </p> : <small>{t('Só você vê esta prévia.', 'Only you can see this preview.')}</small>}
      {quote && <GmInspectorSection title={t('Regra da entrega', 'Delivery rule')}>
        <small>{delivery?.description}</small>
      </GmInspectorSection>}
      {overlaps.length > 0 && <small>{t('Sobreposição com ', 'Overlaps ')}{overlaps.join(', ')}</small>}
    </div>}
  </>
}

function AreaStepper({ title, value, step, max, change }: {
  title: string; value: ReactNode; step: number; max: number; change: (next: number) => void
}) {
  const t = useT()
  return <div className="live-area-axis">
    <span>{title}</span>
    <button className="icon-action" type="button" aria-label={t('Reduzir ', 'Decrease ') + title} disabled={step <= 0}
      onClick={() => change(step - 1)}><Minus size={16} /></button>
    <strong>{value}</strong>
    <button className="icon-action" type="button" aria-label={t('Aumentar ', 'Increase ') + title} disabled={step >= max}
      onClick={() => change(step + 1)}><Plus size={16} /></button>
  </div>
}
