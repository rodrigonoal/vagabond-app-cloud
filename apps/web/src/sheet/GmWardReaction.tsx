import { useState } from 'react'
import type { GmResolutionRecipient } from '@vagabond/domain/gm-resolution'
import type { GmHero } from '@vagabond/domain/gm-table'
import { useT } from './language'

export type WardControls = {
  heroes: readonly GmHero[]
  spend: (hero:GmHero, mana:number) => void
}

export function GmWardReaction({target, controls, reduce}: {
  target?: GmResolutionRecipient
  controls: WardControls
  reduce: (amount:number)=>void
}) {
  const t = useT()
  const [mana,setMana] = useState(1)
  const [reported, setReported] = useState('')
  const [success,setSuccess] = useState(true)
  const [receipt,show] = useState<string>()
  const id = target?.participant?.effects?.find(f=>f.wardCaster)?.wardCaster
  const caster = controls.heroes.find(h=>h.id===id)
  if (!caster) return null
  const max = Math.min(caster.combat?.castMax ?? Infinity,caster.mana ?? 0)
  return <details>
    <summary>{t('Reação · Escudo Arcano','Reaction · Ward')} · {caster.name}</summary>
    {receipt ? <output>{receipt}</output> : <div className="gm-strike-line">
      <label>Mana<input type="number" min={1} max={max} value={mana} onChange={e=>setMana(+e.target.value)} /></label>
      <label>{t('Conjuração','Casting')}
        <select value={success?'pass':'fail'} onChange={e=>setSuccess(e.target.value==='pass')}>
          <option value="pass">{t('Sucesso','Pass')}</option><option value="fail">{t('Falha','Fail')}</option>
        </select>
      </label>
      {success && <label>{t('Redução informada','Reported reduction')} · {mana}d6<input type="number" min={mana} max={mana*6} value={reported} onChange={e=>setReported(e.target.value)}/></label>}
      <button className="gm-button" type="button" disabled={!Number.isInteger(mana)||mana<1||mana>max||caster.hp===0||
        (success && (!Number.isInteger(+reported)||+reported<mana||+reported>mana*6))}
        onClick={()=>{
          const total = success ? +reported : 0
          controls.spend(caster,mana)
          if (total) reduce(total)
          show('−'+mana+' Mana · '+(success ? '−'+total : t('Falha','Fail')))
        }}>{success ? t('Aplicar redução','Apply reduction') : t('Gastar Mana','Spend Mana')}</button>
    </div>}
  </details>
}
