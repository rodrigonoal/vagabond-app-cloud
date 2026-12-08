import { useState } from 'react'
import { Clover } from 'lucide-react'
import { useT } from '../sheet/language'
import { luckRollTarget } from './engine'
import type { SoloState } from './engine'
import type { HeroLink } from './PlayArea'

export type RerollLuck = (die?: number, actor?: string) => Promise<boolean>

export function LuckReroll({ state, heroes, reroll, actor }: { state: SoloState; heroes: HeroLink[]; reroll: RerollLuck; actor?: string }) {
  const t = useT()
  const saved = state.pending?.luckReroll
  const faces = state.pending?.id === 'checkTravel' ? state.pending.faces
    : state.pending?.hazard?.saves.find(save => save.actor === actor)?.d20s
  const check = actor ? state.pending?.wood?.saves?.find(save => save.actor === actor) : !faces ? state.pending?.check : undefined
  const hasAdjustment = Boolean(check?.adjustment)
  const [picked, setPicked] = useState(0)
  const [busy, setBusy] = useState(false)
  const die = faces || hasAdjustment && picked === 1 ? picked : undefined
  const target = luckRollTarget(state, saved ? saved.die : die, saved ? saved.actor : actor)
  const hero = target && heroes.find(member => member.id === target.hero)
  if (!target || (!saved && (!hero || (hero.luck ?? 0) < 1))) return null

  return <div className="solo-luck-reroll">
    {saved ? <p>{t('Rerrolagem salva', 'Saved reroll')} · {target.before} → {saved.face}</p> : (faces || hasAdjustment) && <label className="field">
      {t('Dado para rerrolar', 'Die to reroll')}
      <select value={picked} disabled={busy} onChange={event => setPicked(Number(event.currentTarget.value))}>
        {faces ? faces.map((face, index) => <option value={index} key={index}>{t('Dado', 'Die')} {index + 1} · {face}</option>) : <>
          <option value={0}>d20 · {check?.d20}</option>
          <option value={1}>d6 · {Math.abs(check?.adjustment ?? 0)}</option>
        </>}
      </select>
    </label>}
    <button className="button" type="button" disabled={busy} onClick={async () => {
      setBusy(true)
      try { await reroll(die, actor) } finally { setBusy(false) }
    }}><Clover size={16} aria-hidden="true" />
      {saved ? t('Concluir registro da Sorte', 'Finish recording Luck') : t('Rerrolar', 'Reroll') + ' d' + target.sides + ' · 1 ' + t('Sorte', 'Luck')}
    </button>
  </div>
}
