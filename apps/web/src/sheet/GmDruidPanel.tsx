import { ChoiceField, ChoiceOption, Selection } from './Selection'
import { useId, useState } from 'react'
import { PawPrint } from 'lucide-react'
import { creatureVariants } from '@vagabond/rulebook/gm-creatures'
import { maxBeastHitDice } from '@vagabond/rulebook/beasts'
import { gmDruidFeatures, gmDruidForms, gmDruidLevel, gmDruidProfile } from '@vagabond/domain/gm-druid'
import type { GmDruidChoice, GmDruidForm, GmHero } from '@vagabond/domain/gm-table'
import { beastSize, beastStatText, creatureStatLabels } from './BeastReference'
import { GmCreatureActions } from './GmEnemies'
import { GmInspectorFacts, GmInspectorSection } from './GmParticipantInspector'
import { PlayDialog } from './PlayDialog'
import { useLanguage, useT } from './language'

export type GmFormSave = 'saved' | 'review' | 'invalid' | 'failed' | 'busy'

export function GmDruidPanel({ hero, form, canUseForce, update }: {
  hero: GmHero; form?: GmDruidForm; canUseForce: boolean; update: (choice?: GmDruidChoice, force?: boolean) => Promise<GmFormSave>
}) {
  const t = useT()
  const english = useLanguage() === 'en'
  const formId = useId()
  const [dialog, setDialog] = useState(false)
  const [profileId, setProfileId] = useState('')
  const [variant, setVariant] = useState(0)
  const [upcast, setUpcast] = useState(0)
  const [result, setResult] = useState<GmFormSave>()
  const [saving, setSaving] = useState(false)
  const level = gmDruidLevel(hero)
  const features = gmDruidFeatures(hero)
  const shape = gmDruidProfile(form)
  const force = hero.hp === 0 && canUseForce
  const catalog = gmDruidForms(hero, force ? 0 : upcast).sort((a, b) => t(a.name, a.original).localeCompare(t(b.name, b.original), english ? 'en' : 'pt-BR'))
  const choice = catalog.find(({ id }) => id === profileId)
  const variants = choice ? creatureVariants(choice) : []
  const name = shape && t(shape.profile.name, shape.profile.original)
  const title = t('Mudar de forma', 'Change form')
  const original = profileId === 'original'
  return <>
    <div className="gm-druid-form-row">
      <button className="gm-button" type="button" disabled={hero.hp === 0 && !force && !shape} onClick={() => {
        setProfileId(form?.profileId ?? '')
        setVariant(form?.variant ?? 0)
        setUpcast(Math.max(0, (shape?.profile.hd ?? 0) - maxBeastHitDice(level)))
        setResult(undefined)
        setDialog(true)
      }}><PawPrint size={15} aria-hidden="true" />{title}</button>
      {name && <small className="quiet">{name}</small>}
    </div>
    {shape && <GmInspectorSection title={t('Habilidades da forma', 'Form abilities')}>
      <GmInspectorFacts items={[
        [t('Tamanho', 'Size'), beastSize(shape.variant.size, english)],
        [t('DV da forma', 'Form HD'), shape.profile.hd],
        ...(['Senses', 'Immune', 'Weak', 'Status Immunities'] as const).map((stat) => [
          t(creatureStatLabels[stat], stat), shape.profile.stats[stat] && beastStatText(shape.profile.stats[stat], english),
        ] as const),
      ]} />
      <p className="quiet">{form?.continual ? t('Duração contínua por Soltar a Fera.', 'Continual duration from Beast Mode.')
        : t('Concentração sem gastar Mana.', 'Focus without spending Mana.')}
        {' '}{features.savagery > 0 && t(`Selvageria +${features.savagery} por ataque.`, `Savagery +${features.savagery} per attack.`)}</p>
      <GmCreatureActions profileId={shape.profile.id} />
    </GmInspectorSection>}
    {dialog && <PlayDialog title={title} className="gm-refined-dialog" open onClose={() => { if (!saving) setDialog(false) }}
      footer={<button className="button" type="submit" form={formId} disabled={saving || !original && (!choice || hero.hp === 0 && !force)}>
        {saving ? t('Salvando…', 'Saving…') : result === 'review' ? t('Reaplicar forma', 'Reapply form')
          : original ? t('Voltar à forma original', 'Return to original form') : t('Assumir forma', 'Assume form')}
      </button>}>
      <form className="gm-form" id={formId} onSubmit={async (event) => {
        event.preventDefault()
        if (saving || !original && !choice) return
        const fields = new FormData(event.currentTarget)
        setSaving(true)
        try {
          const applied = await (original ? update()
            : update({ profileId, variant, upcast: force ? 0 : upcast, ownActions: fields.has('own-actions'), continual: fields.has('continual') }, force))
          if (applied === 'saved') setDialog(false)
          else setResult(applied)
        } catch { setResult('failed') }
        finally { setSaving(false) }
      }}>
        <fieldset className="gm-form gm-druid-fields" disabled={saving}>
        <ChoiceField className="field" label={t('Forma da fera', 'Beast form')}><Selection searchable value={profileId} onChange={(selectedValue) => {
          setProfileId(selectedValue)
          setVariant(0)
          setResult(undefined)
        }} required>
          <ChoiceOption value="">{t('Escolha uma fera', 'Choose a Beast')}</ChoiceOption>
          {shape && <ChoiceOption value="original">{t('Forma original', 'Original form')}</ChoiceOption>}
          {catalog.map((profile) => <ChoiceOption key={profile.id} value={profile.id}>
            {t(profile.name, profile.original)} · {profile.hd} {t('DV', 'HD')}
          </ChoiceOption>)}
        </Selection></ChoiceField>
        <small className="quiet">{t(`Até ${maxBeastHitDice(level) + (force ? 0 : upcast)} DV no nível ${level}.`, `Up to ${maxBeastHitDice(level) + (force ? 0 : upcast)} HD at level ${level}.`)}</small>
        {!force && !original && <label className="field">{t('Mana gasta na Amplificação', 'Mana spent on Upcast')}
          <input type="number" min={0} step={1} value={upcast} onChange={(event) => {
            const amount = Number(event.currentTarget.value)
            if (Number.isSafeInteger(amount) && amount >= 0) setUpcast(amount)
          }} />
        </label>}
        {variants.length > 1 && <ChoiceField className="field" label={t('Variante', 'Variant')}>
          <Selection value={variant} onChange={(selectedValue) => setVariant(Number(selectedValue))}>
            {variants.map(({ size }, index) => <ChoiceOption key={size} value={index}>{beastSize(size, english)}</ChoiceOption>)}
          </Selection>
        </ChoiceField>}
        {!original && <label><input type="checkbox" name="own-actions" defaultChecked={form?.ownActions} />
          {t('Manter as Ações e os feitiços compatíveis com a forma', 'Keep Actions and spells compatible with the form')}</label>}
        {!original && features.beastMode && !force && <label><input type="checkbox" name="continual" defaultChecked={form?.continual} />
          {t('Duração contínua ao Conjurar só sobre si', 'Continual duration when casting on yourself alone')}</label>}
        {!original && (force ? <p>{t('Força da natureza recupera os PV da fera até o seu máximo, uma vez por jornada.', 'Force of Nature restores the Beast’s HP up to your maximum, once per Shift.')}</p>
          : <p>{t('Conserva seus PV. Ao Conjurar sobre si, o druida pode realizar uma Ação da fera.', 'Keep your HP. When casting on yourself, you may take one Action of the Beast.')}</p>)}
        </fieldset>
        {result && result !== 'saved' && <p className="warning" role="status">{result === 'review'
          ? t('O encontro foi atualizado. Confira a posição e reaplique a forma.', 'The encounter changed. Check the position and reapply the form.')
          : result === 'busy' ? t('Aguarde o salvamento da mesa.', 'Wait for the table to save.')
          : result === 'failed' ? t('A forma ainda não foi confirmada. Tente novamente.', 'The form is awaiting confirmation. Try again.')
          : t('Não foi possível aplicar a forma. Confira o espaço no mapa e os PV.', 'Could not apply the form. Check map space and HP.')}</p>}
      </form>
    </PlayDialog>}
  </>
}
