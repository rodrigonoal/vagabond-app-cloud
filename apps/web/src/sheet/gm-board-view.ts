import { useLayoutEffect, useRef } from 'react'
import type { GmEncounter } from '@vagabond/domain/gm-table'

function sameFields<T extends object>(a:T,b:T,skip:keyof T) {
  const keys=Object.keys(a) as (keyof T)[]
  return a===b || keys.length===Object.keys(b).length && keys.every(k=>k===skip||a[k]===b[k])
}

// A pending resistance is private to the inspector. Preserve the committed
// scene while editing it, including on a second or subsequent keystroke.
export function useBoardView(current:GmEncounter) {
  const ref=useRef(current)
  const prior=ref.current
  const view=prior!==current && sameFields(prior,current,'enemies') && prior.enemies.length===current.enemies.length &&
    current.enemies.every((enemy,i)=>sameFields(enemy,prior.enemies[i],'pendingResolution')) ? prior : current
  useLayoutEffect(()=>{ref.current=view},[view])
  return view
}
