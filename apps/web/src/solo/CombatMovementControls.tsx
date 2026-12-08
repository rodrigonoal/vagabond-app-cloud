import { gmFormatMovement } from '@vagabond/domain/gm-path'
import { gmLimits } from '@vagabond/domain/gm-table'
import type { GmToken } from '@vagabond/domain/gm-table'
import { useLanguage, useT } from '../sheet/language'
import type { movementAllowance, movementRules, CombatDisplacement, Terrain, TravelMode } from './combat-movement'
import { combatTravelModes } from './combat-movement'

type MoveChoice = TravelMode | CombatDisplacement['mode']
type PaintChoice = Terrain | 'clear'
const modes: MoveChoice[] = [...combatTravelModes, 'forced', 'teleport', 'reposition']

export function CombatMovementControls({ marker, name, allowance, stats, onTurn, mode, paint, busy, message,
  changeMode, changePaint, rush, saveSpeed }: {
  marker?: GmToken; name?: string; allowance?: ReturnType<typeof movementAllowance>; stats: ReturnType<typeof movementRules>
  onTurn: boolean; mode: MoveChoice; paint?: PaintChoice; busy: boolean; message: string
  changeMode: (next: MoveChoice) => void; changePaint: (next?: PaintChoice) => void; rush?: () => void; saveSpeed?: (speed?: number) => void
}) {
  const t = useT()
  const english = useLanguage() === 'en'
  const names: Record<MoveChoice, string> = {
    walk: t('Movimento normal', 'Ordinary move'),
    jump: t('Saltar', 'Jump'),
    climb: t('Escalar', 'Climb'),
    swim: t('Nadar', 'Swim'),
    fly: t('Voar', 'Fly'),
    glide: t('Planar', 'Glide'),
    cling: t('Aderir', 'Cling'),
    phase: t('Atravessar matéria', 'Phase'),
    forced: t('Movimento forçado', 'Forced movement'),
    teleport: t('Teleporte', 'Teleport'),
    reposition: t('Ajustar posição', 'Reposition'),
  }
  const travelMode = combatTravelModes.find((value) => value === mode)
  const remaining = travelMode && allowance ? allowance.remainingFor(travelMode) : allowance?.remaining
  const rushLimit = !onTurn ? t('Fora do turno dos protagonistas.', 'Outside the protagonists’ turn.')
    : !stats.speed ? t('Velocidade efetiva zero.', 'Effective Speed is zero.')
      : stats.weary ? t('Correr exige menos de 3 Fadigas.', 'Rush requires fewer than 3 Fatigue.')
        : stats.footing === 'prone' || stats.footing === 'prone-dazed'
          ? t('Você precisa estar de pé para correr.', 'You must be standing to Rush.')
          : t('Correr e Saltar exigem uma Ação disponível.', 'Rush and Jump require an available Action.')
  return <section className="solo-card solo-movement" aria-label={t('Movimento tático', 'Tactical movement')}>
    <h3>{name ?? t('Movimento', 'Movement')}</h3>
    {!marker && <p className="quiet">{t('Selecione um marcador no mapa para mover.', 'Select a marker on the map to move.')}</p>}
    {remaining !== undefined && <p role="status"><strong>{t('Movimento restante', 'Movement remaining')}</strong>{' · '}{gmFormatMovement(remaining, english)}</p>}
    {marker && <label className="field">{t('Tipo de movimento', 'Movement type')}
      <select value={mode}
        disabled={busy || !!paint} onChange={event => changeMode(event.currentTarget.value as MoveChoice)}>
        {modes.filter((value) => value === 'jump' ? !!rush : value === 'climb' ? !!stats.climb || stats.speeds?.climb !== undefined
          : value === 'swim' ? !!stats.swim || stats.speeds?.swim !== undefined
            : value === 'fly' || value === 'glide' || value === 'cling' || value === 'phase' ? stats.speeds?.[value] !== undefined : true)
          .map(value => <option value={value} key={value} disabled={value !== 'walk' && value !== 'forced' && value !== 'teleport' &&
            value !== 'reposition' && (!onTurn || !allowance?.[value])}>{names[value]}</option>)}
      </select>
    </label>}
    {saveSpeed && <details className="solo-inline-guide">
      <summary>{t('Ajustar velocidade', 'Set speed')}</summary>
      <form className="solo-inline" onSubmit={(event) => {
        event.preventDefault()
        const value = new FormData(event.currentTarget).get('speed')
        saveSpeed(value === '' ? undefined : Number(value))
      }}>
        <label className="field">{t('Velocidade em pés', 'Speed in feet')}
          <input name="speed" type="number" min={0} max={gmLimits.number} defaultValue={marker?.movementSpeed} /></label>
        <button type="submit" className="button" disabled={busy}>{t('Salvar velocidade', 'Save speed')}</button>
      </form>
    </details>}
    {allowance && rush && <div className="solo-actions">
      <button type="button" className="button" disabled={busy || !onTurn || !allowance.rush || !!paint} onClick={rush}>
        {t('Correr', 'Rush')}</button>
      {(!onTurn || !allowance.rush) && <small className="quiet">{rushLimit}</small>}
    </div>}
    {allowance && mode === 'walk' && onTurn && !paint && <p className="quiet">{allowance.actionToMove
      ? allowance.walk ? t('Atordoado. Mover gasta sua Ação.', 'Dazed. Moving spends your Action.')
        : t('Atordoado. Você já usou sua Ação.', 'Dazed. You have already used your Action.')
      : !allowance.remaining ? t('O saldo volta no início do próximo turno.', 'Movement resets at the start of the next turn.')
        : t('Alcance teórico. Confira obstáculos e terreno na imagem antes de mover.',
          'Theoretical reach. Check obstacles and terrain in the map image before moving.')}</p>}
    {allowance && travelMode && travelMode !== 'walk' && travelMode !== 'jump' && <p className="quiet">{t('Alcance teórico. Confira o terreno na imagem.',
      'Theoretical reach. Check terrain in the map image.')}</p>}
    {mode === 'jump' && <p className="quiet">{t('Escolha a aterrissagem. Saltar gasta uma Ação e metade da Velocidade.', 'Choose where to land. Jump spends an Action and half your Speed.')}</p>}
    {marker && (mode === 'forced' || mode === 'teleport' || mode === 'reposition') &&
      <p className="quiet">{t('Aplique no mapa a posição já determinada pelo efeito ou pelo ajuste.', 'Apply the destination already determined by the effect or adjustment.')}</p>}
    <details className="solo-inline-guide" open={paint ? true : undefined}>
      <summary>{t('Editar terreno', 'Edit terrain')}</summary>
      <label className="field">{t('Marcar casas', 'Mark cells')}
        <select value={paint ?? ''} disabled={busy} onChange={event => changePaint(event.currentTarget.value as PaintChoice || undefined)}>
          <option value="">{t('Encerrar edição', 'Finish editing')}</option>
          <option value="difficult">{t('Terreno difícil', 'Difficult terrain')}</option>
          <option value="magical">{t('Terreno difícil mágico', 'Magical difficult terrain')}</option>
          <option value="climb">{t('Superfície para escalar', 'Climbable surface')}</option>
          <option value="water">{t('Líquido acima da meia altura', 'Liquid above half height')}</option>
          <option value="wall">{t('Bloqueio de movimento', 'Movement barrier')}</option>
          <option value="clear">{t('Remover marcação', 'Clear marking')}</option>
        </select>
      </label>
      {!!paint && <p className="quiet">{t('Clique nas casas que você quer marcar.', 'Click the cells you want to mark.')}</p>}
    </details>
    {!!message && <p role="status" className="warning">{message}</p>}
  </section>
}
