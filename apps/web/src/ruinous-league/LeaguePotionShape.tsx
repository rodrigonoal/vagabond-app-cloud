import { useState } from 'react'
import Button from '@mui/material/Button'
import Dialog from '@mui/material/Dialog'
import DialogTitle from '@mui/material/DialogTitle'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import { gmDruidProfile } from '@vagabond/domain/gm-druid'
import { gmFormatMovement } from '@vagabond/domain/gm-path'
import { potionBeastForms, randomPotionEntry } from '@vagabond/domain/item-use'
import { creatureVariants, gmCreatureById } from '@vagabond/rulebook/gm-creatures'
import { displayName, useLanguage, useT } from '../sheet/language'
import { formAttacks } from './spell-form'
import { beastArea, beastAreaLabel } from './beast-area'
import { beastSize } from '../sheet/beast-display'
import { acceptsProfile, shapeDose } from './potion-time'
import type { PartyHero, PartySave } from './party-save'
import { settlePotionProfile } from './potion-profile'

const beasts = potionBeastForms.flatMap(({ id }) => {
  const beast = gmCreatureById.get(id)
  return beast ? creatureVariants(beast).map(({ size }, variant) => ({
    beast, variant, size, key: variant ? id + ':' + variant : id,
  })) : []
})

export function shapeChoice(key: string) {
  const choice = beasts.find(b => b.key === key)
  return choice && { form: choice.beast.id, variant: choice.variant }
}

export function PotionFormPicker({ hero, value, choose, rolled }: { hero: PartyHero; value: string; choose: (key: string) => void; rolled?: boolean }) {
  const t = useT()
  const language = useLanguage()
  const english = language === 'en'
  const face = rolled && shapeDose(hero)?.face
  const matched = beasts.find(b => b.key === value)
  const board = matched && { druidForms: [{ profileId: matched.beast.id, variant: matched.variant, heroId: hero.id, ownActions: true }] }
  const attacks = board && formAttacks(board, hero, undefined, english)
  const area = board && beastArea(board, hero)
  const shape = matched && gmDruidProfile({ profileId: matched.beast.id, variant: matched.variant })
  return <>
    <label className="field league-buyer">{t('Forma da Fera', 'Beast form')}
      <select value={value} onChange={event => choose(event.target.value)} autoFocus={rolled}>
        <option value="">{t('Escolha uma Fera', 'Choose a Beast')}</option>
        {!rolled && <option value="d66">{t('Sortear · d66', 'Roll · d66')}</option>}
        {beasts.filter(b => !face || acceptsProfile(face, b.beast.id)).map(({ key, beast, size }) => <option value={key} key={key}>
          {displayName(language, beast)}{beast.id === 'dog' && ' · ' + (size === 'Small' ? t('Pequeno', 'Small') : t('Médio', 'Medium'))}
          {' · '}{beast.hd} {t('DV', 'HD')}
        </option>)}
      </select>
    </label>
    {value === 'd66' && <p>{t(
      'A rolagem gasta a dose. Se o animal não tiver uma ficha única, escolha qual perfil de Fera usar depois de rolar.',
      'Rolling spends the dose. If the animal lacks a unique entry, choose its Beast profile after rolling.')}</p>}
    {shape && <div className="league-drink-preview">
      <strong>{displayName(language, shape.profile)} · {t('Armadura', 'Armor')} {shape.profile.armor ?? 0}</strong>
      <span>{beastSize(shape.variant.size, english)} · {Object.entries(shape.speeds).map(([mode, feet]) =>
        (english ? mode : ({ walk: 'Andar', fly: 'Voar', swim: 'Nadar', climb: 'Escalar', cling: 'Aderir', glide: 'Planar', phase: 'Atravessar' } as Record<string, string>)[mode])
        + ' ' + gmFormatMovement(feet, english)).join(' · ')}</span>
      {['Huge', 'Giant', 'Colossal'].includes(shape.variant.size) && <small>{t(
        'Sem espaço, fica espremido em terreno difícil até se mover para um lugar livre.',
        'In tight spaces, squeeze through Difficult Terrain until you move into the open.')}</small>}
      {attacks?.map(a => <span key={a.id}>{a.name}{!a.steps && a.damage !== '0' && ' · ' + a.damage}</span>)}
      {area && <span>{beastAreaLabel(area, english)}</span>}
    </div>}
  </>
}

export function PotionBody({ hero }: { hero: PartyHero }) {
  const t = useT()
  const language = useLanguage()
  const form = gmCreatureById.get(hero.choices.tracking?.potionForm ?? '')
  const face = shapeDose(hero)?.face
  const result = face && randomPotionEntry(face)
  return <>{result && <>d66 · {face} · {result.result[language === 'en' ? 1 : 0]} → </>}
    {form ? displayName(language, form) : t('Escolha a ficha', 'Choose profile')}</>
}

export function ResolvePotionBody({ party, hero, commit }: {
  party: PartySave; hero: PartyHero; commit: (party: PartySave) => boolean
}) {
  const t = useT()
  const [picked, setPicked] = useState('')
  const choice = shapeChoice(picked)
  return <Dialog open fullWidth maxWidth="xs" className="play-dialog" aria-labelledby="league-rolled-beast">
    <DialogTitle id="league-rolled-beast">{hero.choices.name} · <PotionBody hero={hero} /></DialogTitle>
    <DialogContent>
      <p>{t('A tabela não indica uma ficha única para este animal. Escolha um perfil do bestiário. A dose já foi gasta.',
        'The table gives no unique profile for this animal. Choose a bestiary entry. The dose has already been spent.')}</p>
      <PotionFormPicker hero={hero} value={picked} choose={setPicked} rolled />
    </DialogContent>
    <DialogActions><Button variant="contained" disabled={!choice} onClick={() => {
      const updated = choice && settlePotionProfile(party, choice.form, choice.variant)
      if (updated) commit(updated)
    }}>{t('Usar esta ficha', 'Use this profile')}</Button></DialogActions>
  </Dialog>
}
