import { useState } from 'react'
import { PawPrint } from 'lucide-react'
import { creatureVariants } from '@vagabond/rulebook/gm-creatures'
import { beastSize } from '../sheet/BeastReference'
import { useLanguage, useT } from '../sheet/language'
import { forceOfNatureBoard, forceOfNatureShape } from './force-of-nature'
import { polymorphForms } from './polymorph'
import type { CombatForm } from './polymorph'
import type { HeroLink } from './PlayArea'
import type { SoloState } from './engine'

export function ForceOfNaturePrompt({ state, hero, actor, onResolve }: {
  state: SoloState; hero?: HeroLink; actor: number; onResolve: (form?: CombatForm) => Promise<boolean>
}) {
  const t = useT()
  const english = useLanguage() === 'en'
  const [picked, setPicked] = useState('')
  const [saving, setSaving] = useState(false)
  const board = state.pending?.tactical
  const canTransform = hero?.heroClass === 'druid' && hero.level >= 10 && hero.hp === 0 && !!hero.maxHp
  const candidates = canTransform
    ? polymorphForms(hero.level, true).flatMap(profile => creatureVariants(profile).flatMap((variant, index, variants) => {
      const form = { profileId: profile.id, variant: index }
      if (board && !forceOfNatureBoard(board, actor, form, state.pending?.movement)) return []
      return [{ id: profile.id + ':' + index, form, name: t(profile.name, profile.original), multiple: variants.length > 1, variant }]
    }))
    : []
  const chosen = candidates.find(option => option.id === picked)
  const shape = chosen && forceOfNatureShape(chosen.form)
  const hp = shape && Math.min(hero?.maxHp ?? 0, shape.variant.hp)
  const resolve = async (form?: CombatForm) => {
    if (saving) return
    setSaving(true)
    try { await onResolve(form) } finally { setSaving(false) }
  }
  return <section className="solo-card" aria-labelledby="solo-force-of-nature">
    <h2 id="solo-force-of-nature"><PawPrint size={17} aria-hidden="true" /> {t('Força da natureza', 'Force of Nature')}</h2>
    {candidates.length > 0 ? <>
      <p>{t(`${hero?.name} caiu a 0 PV. Escolha uma fera para recuperar PV.`,
        `${hero?.name} fell to 0 HP. Choose a beast to recover HP.`)}</p>
      <label className="field">{t('Forma da fera', 'Beast form')}
        <select value={picked} disabled={saving} onChange={event => setPicked(event.currentTarget.value)}>
          <option value="">{t('Escolha uma fera', 'Choose a beast')}</option>
          {candidates.map(option => <option key={option.id} value={option.id}>
            {option.name}{option.multiple ? ' · ' + beastSize(option.variant.size, english) : ''} · {option.variant.hp} {t('PV da fera', 'beast HP')}
          </option>)}
        </select>
      </label>
      {hp !== undefined && <p role="status">{t(`Recupera ${hp} PV.`, `Recovers ${hp} HP.`)}</p>}
    </> : <p>{t('Nenhuma forma está disponível agora.', 'No beast form is available now.')}</p>}
    <div className="solo-actions">
      {candidates.length > 0 && <button className="button solo-primary" type="button" disabled={!chosen || saving}
        onClick={() => void resolve(chosen?.form)}>{t('Assumir a forma', 'Assume form')}</button>}
      <button className="button" type="button" disabled={saving}
        onClick={() => void resolve()}>{t('Dispensar', 'Decline')}</button>
    </div>
  </section>
}
