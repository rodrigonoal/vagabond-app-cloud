import { useState } from 'react'
import { useT } from '../sheet/language'
import { CheckDice } from './CheckDice'
import { towerBonusText } from './icemark-towers'
import { preview } from './engine'
import type { Command, SoloState } from './engine'
import type { HeroLink } from './PlayArea'
import type { TreatmentSupply, WoundTreatment } from './icemark-urban'

type Send = (command: Command) => Promise<boolean>
export type BeginWoundCare = (target: Omit<WoundTreatment, 'key'>) => Promise<boolean>

export function WoundCareSetup({ state, heroes, begin, close }: {
  state: SoloState; heroes: HeroLink[]; begin: BeginWoundCare; close: () => void
}) {
  const t = useT()
  const company = heroes.filter(hero => state.party.includes(hero.id) && (hero.hp ?? 0) > 0)
  const patients = company.filter(hero => state.urbanHistory?.[hero.id]?.wounds)
  const [patientId, setPatient] = useState('')
  const [healerId, setHealer] = useState('')
  const [supply, setSupply] = useState<TreatmentSupply>('bandage')
  const healers = company.filter(hero => !!hero.woundSupplies?.[supply] && (supply === 'leaf' || hero.medicine != null))
  const healer = healers.find(hero => hero.id === healerId) ?? healers[0]
  const patient = patients.find(hero => hero.id === patientId) ?? patients[0]
  return <form className="solo-inline" onSubmit={async event => {
    event.preventDefault()
    if (healer && patient && await begin({ patient: patient.id, healer: healer.id, supply })) close()
  }}>
    <label className="field">{t('Quem recebe o tratamento?', 'Who receives treatment?')}
      <select value={patient?.id ?? ''} onChange={event => setPatient(event.currentTarget.value)}>
        <option value="" disabled>{t('Escolha um integrante', 'Choose a member')}</option>
        {patients.map(hero => <option key={hero.id} value={hero.id}>{hero.name}</option>)}
      </select>
    </label>
    <label className="field">{t('Tratamento', 'Treatment')}
      <select value={supply} onChange={event => setSupply(event.currentTarget.value as TreatmentSupply)}>
        <option value="bandage">{t('Medicina e bandagem', 'Medicine and bandage')}</option>
        <option value="leaf">{t('Folha de Chama Doce', 'Sweetflame Leaf')}</option>
      </select>
    </label>
    <label className="field">{t('Quem trata?', 'Who treats the wound?')}
      <select value={healer?.id ?? ''} onChange={event => setHealer(event.currentTarget.value)}>
        <option value="" disabled>{t('Nenhum integrante com esse insumo', 'No member carries that supply')}</option>
        {healers.map(hero => <option key={hero.id} value={hero.id}>{hero.name}</option>)}
      </select>
    </label>
    {!healer && <p className="quiet">{t('O insumo precisa estar na carga de um integrante como item personalizado da Ficha.',
      'A member must carry the supply as a custom item on their sheet.')}</p>}
    <div className="solo-actions">
      <button className="button solo-primary" disabled={!healer || !patient}>{t('Preparar tratamento', 'Prepare treatment')}</button>
      <button type="button" className="button" onClick={close}>{t('Voltar às opções', 'Back to options')}</button>
    </div>
  </form>
}

export function WoundCareProcedure({ state, heroes, send, headingId }: {
  state: SoloState; heroes: HeroLink[]; send: Send; headingId: string
}) {
  const t = useT()
  const [saving, setSaving] = useState(false)
  const pending = state.pending!
  const treatment = pending.treatment!
  const healer = heroes.find(candidate => candidate.id === treatment.healer)
  const patient = heroes.find(candidate => candidate.id === treatment.patient)
  const plan = preview(state)
  return <div className="solo-procedure">
    <h2 id={headingId} tabIndex={-1}>{t('Tratar Sangramento', 'Treat Bleeding')}</h2>
    <p>{patient?.name}</p>
    {treatment.supply === 'bandage' && healer?.medicine != null && <CheckDice kind="urbanMedicine"
      actors={[{ id: healer.id, name: healer.name, difficulty: healer.medicine }]} roll={pending.check} favorSource={towerBonusText(state, 'healer')}
      label={t('Rolar Medicina', 'Roll Medicine')} onRoll={roll => send({ type: 'checkRoll', roll })} />}
    {plan?.detail && <div className="solo-consequence" role="status"><p>{t(...plan.detail)}</p>
      <p>{t('Tempo +10 min', 'Time +10 min')}</p></div>}
    <div className="solo-actions">
      {plan && <button className="button solo-primary" type="button" disabled={saving} onClick={async () => {
        setSaving(true)
        try { await send({ type: 'confirm' }) } finally { setSaving(false) }
      }}>{t('Confirmar tratamento', 'Confirm treatment')}</button>}
      {!pending.check && <button type="button" className="button" disabled={saving} onClick={() => void send({ type: 'cancel' })}>
        {t('Cancelar', 'Cancel')}</button>}
    </div>
  </div>
}
