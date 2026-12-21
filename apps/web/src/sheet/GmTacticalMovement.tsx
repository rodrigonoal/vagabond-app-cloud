import { Feather, PlaneLanding } from 'lucide-react'
import { useState } from 'react'
import { PlayDialog } from './PlayDialog'
import { harpyHandsOccupied } from '@vagabond/domain/gm-equipment'
import type { GmHero } from '@vagabond/domain/gm-table'
import { ChoiceField, ChoiceOption, Selection } from './Selection'
import { feetPerSquare, metersPerSquare } from '@vagabond/domain/distance'
import { gmFootprintCenter, gmFormatMovement, gmFormatMovementGrid, gmMovementDistance } from '@vagabond/domain/gm-path'
import type { GmPoint } from '@vagabond/domain/gm-grid'
import { newGmMovement } from '@vagabond/domain/gm-movement'
import type { gmParticipantMovement } from '@vagabond/domain/gm-movement'
import { gmDisplacements, gmLimits, gmMovementModes } from '@vagabond/domain/gm-table'
import type { EncounterEdit, GmMovementLog, GmMovementMode, GmToken } from '@vagabond/domain/gm-table'
import { GmInspectorSection } from './GmParticipantInspector'
import { useLanguage, useT } from './language'

import { boardLevels } from '@vagabond/domain/gm-relief'
export function GmTacticalMovement({ board, hero, stow, wielding, movement, token, edit, visible, show, measurement, measure, manage = false }: {
  hero?: GmHero
  stow?: (heroId: number, tokenId: number, mode: GmMovementMode) => void
  wielding?: boolean
  board?:Parameters<typeof boardLevels>[0]
  movement: ReturnType<typeof gmParticipantMovement>; token?: GmToken; edit: EncounterEdit
  visible: boolean; show: (value: boolean) => void; measurement?: { point?: GmPoint }; measure: () => void
  manage?: boolean
}) {
  const t = useT()
  const english = useLanguage() === 'en'
  const { effective, modes, chosen, prone, dazed, remaining, speeds } = movement
  const [takeoff, setTakeoff] = useState<GmMovementMode>()
  const tracker = token?.movement
  const unit = english ? 1 : feetPerSquare / metersPerSquare
  const distance = (feet: number) => gmFormatMovementGrid(feet, english)
  const speedsLabel = { walk: t('Caminhada', 'Walk'), fly: t('Voo', 'Fly'), climb: t('Escalada', 'Climb'),
    swim: t('Natação', 'Swim'), cling: t('Aderência', 'Cling'), glide: t('Planar', 'Glide'), phase: t('Fase', 'Phase') }
  const displacement = { tactical: t('Deslocamento tático', 'Tactical movement'), reposition: t('Reposicionamento', 'Reposition'),
    forced: t('Movimento forçado', 'Forced movement'), teleport: t('Teletransporte', 'Teleport') }
  const patch = (change: (marker: GmToken) => GmToken, label = t('Ajuste de deslocamento', 'Movement adjustment')) =>
    edit((encounter) => ({ ...encounter, tokens: encounter.tokens.map((marker) => marker.id === token?.id ? change(marker) : marker) }), true, label)
  const track = (change: Partial<GmMovementLog>) =>
    patch((marker) => ({ ...marker, movement: { ...marker.movement ?? newGmMovement(marker), ...change } }))
  const origin = token && (tracker?.enabled ? tracker.center ?? gmFootprintCenter(tracker.origin, token) : gmFootprintCenter(token))
  const measured = measurement?.point && origin && gmMovementDistance(origin, measurement.point,board&&boardLevels(board))
  const speed = effective === undefined ? t('Sem velocidade definida', 'Speed unspecified') : gmFormatMovement(effective, english)
  const movementSummary = tracker?.enabled && remaining !== undefined && effective !== undefined
    ? t('Restante', 'Remaining') + ' ' + gmFormatMovement(Math.max(0, remaining), english) + ' / ' + speed : speed
  const airborne = token?.movementMode === 'fly' || token?.movementMode === 'glide'
  function chooseMode(movementMode: GmMovementMode) {
    if (hero && harpyHandsOccupied(hero, movementMode, wielding)) setTakeoff(movementMode)
    else patch(marker => ({ ...marker, movementMode }))
  }
  return <>
    {!manage && token && movement.harpy && <button type="button" className="gm-button"
      disabled={!airborne && prone} onClick={() => chooseMode(airborne ? 'walk' : 'fly')}>
      {airborne ? <PlaneLanding size={16} aria-hidden /> : <Feather size={16} aria-hidden />}
      {airborne ? t('Pousar', 'Land') : t('Voar', 'Fly')}
    </button>}
    {takeoff && hero && token && <PlayDialog open className="gm-refined-dialog" title={t('Voo de Harpia', 'Harpy Flight')}
      onClose={() => setTakeoff(undefined)} footer={<>
        <button type="button" className="gm-button" onClick={() => setTakeoff(undefined)}>{t('Cancelar', 'Cancel')}</button>
        {!wielding && stow && <button type="button" className="gm-button primary" onClick={() => {
          stow(hero.id, token.id, takeoff)
          setTakeoff(undefined)
        }}>{t('Guardar equipamentos e voar', 'Stow equipment and fly')}</button>}
      </>}>
      <p>{t('Para voar, você precisa das duas mãos livres.', 'You need both hands free to fly.')}</p>
      {wielding && <p>{t('Largue o inimigo antes de voar.', 'Release the enemy before flying.')}</p>}
      <button type="button" className="text-button" onClick={() => {
        patch(marker => ({ ...marker, movementMode: takeoff }))
        setTakeoff(undefined)
      }}>{t('Exceção do Mestre · voar assim mesmo', 'GM override · fly anyway')}</button>
    </PlayDialog>}
    {board?.grid?.mode !== 'hex' && <GmInspectorSection className="gm-movement-panel" open={manage || !!measurement}
    title={manage ? t('Ajustes de movimento', 'Movement overrides') : t('Movimento', 'Movement')}
    meta={!manage ? [movementSummary, movement.movementMode && speedsLabel[movement.movementMode]].filter(Boolean).join(' · ') : undefined}>
      {!manage && modes.length > 0 && <ChoiceField className="field" label={t('Tipo de movimento', 'Movement type')}>
        <Selection value={chosen} disabled={!token || prone} onChange={value => chooseMode(value as GmMovementMode)}>
          {modes.map((mode) => <ChoiceOption key={mode} value={mode}>{speedsLabel[mode]} · {distance(speeds[mode]!)}</ChoiceOption>)}
        </Selection>
      </ChoiceField>}
      {!manage && prone && <small>{t('Caído: rastejar custa o dobro de Velocidade.', 'Prone: crawling costs twice the Speed.')}{' '}
        {t('Custo para levantar', 'Cost to stand')} · {distance(movement.standCost)}</small>}
      {!manage && movement.fatigueBlocksRush && <small>{t('A Fadiga impede Correr.', 'Fatigue prevents Rush.')}</small>}
      {!manage && dazed && !tracker?.dazedAction && <small>{t('Atordoado: mover exige uma Ação.', 'Dazed: moving requires an Action.')}</small>}
      {!manage && token && <>
        <div className="gm-movement-actions">
          {effective !== undefined && <label className="gm-map-check">
            <input type="checkbox" checked={visible} onChange={(event) => show(event.currentTarget.checked)} />
            {t('Mostrar alcance teórico', 'Show theoretical reach')}</label>}
          <button type="button" className="gm-button" aria-pressed={!!measurement} onClick={measure}>{t('Medir destino', 'Measure destination')}</button>
        </div>
        {visible && effective !== undefined && <small className="gm-tactical-note">{t('Confira paredes, obstáculos e terreno na mesa.',
          'Check walls, obstacles and terrain at the table.')}</small>}
        {measurement && <output aria-live="polite">{measured === undefined
          ? t('Marque o destino no mapa.', 'Choose a destination on the map.')
          : distance(measured)}</output>}
      </>}
      {manage && token && <>
        <GmInspectorSection title={t('Ajustar velocidades', 'Adjust speeds')}>
          <form onSubmit={(event) => {
            event.preventDefault()
            const form = new FormData(event.currentTarget)
            const mode = form.get('mode') as GmMovementMode
            const value = String(form.get('speed'))
            patch((marker) => {
              const speeds = { ...marker.speeds }
              if (!value) delete speeds[mode]
              else speeds[mode] = Number(value) * unit
              return { ...marker, speeds }
            })
          }}>
            <ChoiceField className="field" label={t('Deslocamento', 'Movement mode')}><Selection name="mode">
              {gmMovementModes.map((mode) => <ChoiceOption key={mode} value={mode}>{speedsLabel[mode]}</ChoiceOption>)}
            </Selection></ChoiceField>
            <label className="field">{t('Velocidade em metros', 'Speed in feet')}
              <input name="speed" type="number" min="0" max={gmLimits.number / unit} step="any"
                placeholder={t('Vazio para usar a ficha ou o perfil', 'Empty to use sheet or profile')} />
            </label>
            <button type="submit" className="gm-button">{t('Salvar velocidade', 'Save speed')}</button>
          </form>
        </GmInspectorSection>
        {effective !== undefined && <label><input type="checkbox" checked={!!tracker?.enabled} onChange={(event) => track({ enabled: event.currentTarget.checked })} />
          {' '}{t('Acompanhar movimento', 'Track movement')}</label>}
      </>}
        {token?.sneakSpent && !manage && <button type="button" className="gm-button" onClick={()=>patch(marker=>({...marker,sneakSpent:undefined}))}>
          {t('Novo turno · renovar Ataque Furtivo','New turn · reset Sneak Attack')}</button>}
        {token?.biteSpent && !manage && <button type="button" className="gm-button" onClick={()=>patch(marker=>({...marker,biteSpent:undefined}))}>
          {t('Novo turno · renovar Mordida imunda','New turn · reset Filthy Bite')}</button>}
      {token && tracker?.enabled && <>
        <output className="gm-tactical-note" aria-live="polite">{t('Percorrido', 'Traveled')} · {distance(tracker.traveled)}<br />
          {t('Restante', 'Remaining')} · {distance(Math.max(0, remaining ?? 0))}</output>
        {((remaining ?? 0) < 0 || movement.unable && tracker.spent > 0) &&
          <small className="warning" role="status">{t('Limite de movimento excedido.', 'Movement limit exceeded.')}</small>}
        {manage && <ChoiceField className="field" label={t('Classificar movimento no mapa', 'Classify map movement')}>
          <Selection value={tracker.displacement} onChange={(selectedValue) => track({ displacement: selectedValue as GmMovementLog['displacement'] })}>
            {gmDisplacements.map((kind) => <ChoiceOption key={kind} value={kind}>{displacement[kind]}</ChoiceOption>)}
          </Selection>
        </ChoiceField>}
        {manage && dazed && <label><input type="checkbox" checked={!!tracker.dazedAction} onChange={(event) => track({ dazedAction: event.currentTarget.checked })} />
          {' '}{t('Ação de movimento declarada', 'Movement Action declared')}</label>}
        {manage && <GmInspectorSection title={t('Corrigir trajeto e orçamento', 'Correct path and allowance')}>
          <small>{t('Cada trecho usa distância euclidiana. Ajuste quando o trajeto ou o custo resolvido à mesa for diferente.',
            'Each leg uses Euclidean distance. Adjust when the path or cost resolved at the table differs.')}</small>
          <form key={`${tracker.traveled}-${tracker.spent}-${tracker.extra}`} onSubmit={(event) => {
            event.preventDefault()
            const form = new FormData(event.currentTarget)
            track({ traveled: Number(form.get('traveled')) * unit, spent: Number(form.get('spent')) * unit, extra: Number(form.get('extra')) * unit })
          }}>
            {([['traveled', t('Distância percorrida', 'Distance traveled')], ['spent', t('Velocidade gasta', 'Speed spent')],
              ['extra', t('Velocidade adicional', 'Extra Speed')]] as const).map(([field, label]) => <label key={field} className="field">
                {label} ({english ? 'ft' : 'm'})<input name={field} type="number" min="0" max={gmLimits.number / unit} step="any" required defaultValue={tracker[field] / unit} />
              </label>)}
            <button type="submit" className="gm-button">{t('Aplicar ajustes', 'Apply adjustments')}</button>
          </form>
        </GmInspectorSection>}

        {manage && <button type="button" className="gm-button" onClick={() => patch((marker) => ({ ...marker, movement: newGmMovement(marker) }))}>
          {t('Restaurar movimento', 'Reset movement')}</button>}
      </>}
    </GmInspectorSection>}
  </>
}
