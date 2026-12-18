import { useState } from 'react'
import { comboSteps, type ComboOption } from '@vagabond/domain/gm-combo'
import type { GmTacticalAction } from '@vagabond/domain/gm-action-range'
import { useLanguage, useT } from './language'

export function GmComboChoice({options, start, cancel}:{
  options:ComboOption[]
  start:(steps:GmTacticalAction[])=>void
  cancel:()=>void
}) {
  const t = useT()
  const lang = useLanguage()==='en' ? 1 : 0
  const [picked,setPicked] = useState<GmTacticalAction[]>([])
  const [count,setCount] = useState(options[0]?.steps.filter(a=>a===options[0].steps[0]).length ?? 1)
  const choices = options.filter(o=>picked.every((a,i)=>o.steps[i]?.id===a.id))
  const first = choices[0]
  // Show only the decision at the fork, including repeated independent casts.
  const fork = first?.steps.findIndex((a,i)=>choices.some(o=>o.steps[i]?.id!==a.id)) ?? -1
  const unique = new Map(choices.map(o=>[o.steps[fork]?.id,o]))
  return <div className="gm-fast-attacks">
    {first?.count ? <>
      <label>{first.count==='heads'?t('Cabeças','Heads'):t('Membros ativos','Active limbs')}
        <input type="number" min={1} max={32} value={count||''} onChange={e=>setCount(Number(e.currentTarget.value))}/>
      </label>
      <button type="button" className="gm-button" disabled={!Number.isInteger(count)||count<1||count>32}
        onClick={()=>start(comboSteps(first,count))}>{t('Iniciar','Start')}</button>
    </> : [...unique.values()].map(({steps})=>{
      const prefix = fork < 0 ? steps : steps.slice(0,fork+1)
      const more = choices.filter(o=>prefix.every((a,i)=>o.steps[i]?.id===a.id)).length>1
      return <button key={steps.map(a=>a.id).join('/')} type="button" className="gm-button"
        onClick={()=>more ? setPicked(prefix) : start(steps)}>
        {(more ? prefix : steps).map(a=>a.names[lang]).join(' → ')}
      </button>
    })}
    {!first && <small>{t('Sem sequência disponível ao alcance.', 'No sequence available in reach.')}</small>}
    <button className="text-button" type="button" onClick={cancel}>{t('Cancelar','Cancel')}</button>
  </div>
}
