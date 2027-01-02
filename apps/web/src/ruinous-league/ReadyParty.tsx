import { useState } from 'react'
import Button from '@mui/material/Button'
import { Users } from 'lucide-react'
import { money, type Decisions } from '@vagabond/domain/choices'
import { itemById } from '@vagabond/domain/gear'
import { spellById } from '@vagabond/domain/abilities'
import { classIdentityMarker } from '../sheet/identity-icons'
import { displayName, useLanguage, useT } from '../sheet/language'
import { PlayDialog } from '../sheet/PlayDialog'
import { readyParty } from './ready-party'

export function ReadyParty({ accept }: { accept: (heroes: Decisions[]) => boolean }) {
  const language = useLanguage()
  const t = useT()
  const [roster] = useState(readyParty)
  const [review, setReview] = useState(false)
  const [selected, setSelected] = useState(() => roster.map(({ hero }) => hero.name))
  const group = roster.filter(({ hero }) => selected.includes(hero.name))
  if (!roster.length) return null
  return <div className="league-ready">
    <strong>{t('Grupo pronto · Nível 1', 'Ready party · Level 1')}</strong>
    <ul>{roster.map(({ hero, sheet }) => {
      const icon = sheet.heroClass && classIdentityMarker(sheet.heroClass, language)
      return <li key={hero.name}>
        {icon && <icon.icon size={23} color={icon.color} role="img" aria-label={icon.label} />}
        {hero.name}
      </li>
    })}</ul>
    <Button variant="contained" aria-haspopup="dialog" startIcon={<Users size={18} />} onClick={() => setReview(true)}>
      {t('Revisar grupo pronto', 'Review ready party')}
    </Button>
    {review && <PlayDialog open wide title={t('Escolha o grupo', 'Choose your party')} onClose={() => setReview(false)} footer={<>
      <Button onClick={() => setReview(false)}>{t('Cancelar', 'Cancel')}</Button>
      <Button variant="contained" disabled={!group.length} onClick={() => {
        if (accept(group.map(({ hero }) => hero))) setReview(false)
      }}>{t('Preparar em Llerirell', 'Prepare in Llerirell')} · {group.length}</Button>
    </>}>
      <p>{t('Escolha um ou mais heróis. Todos começam no nível 1, com 0 XP e o equipamento pago.',
        'Choose one or more Heroes. All start at Level 1 with 0 XP and their gear paid for.')}</p>
      <div className="league-review">
        {roster.map(({ hero, sheet }) => {
          const identity = [sheet.ancestry, sheet.heroClass].flatMap(value => value ? [displayName(language, value)] : [])
          const gear = hero.purchases.flatMap(({ id, quantity }) => {
            const item = itemById.get(id)
            return item ? [displayName(language, item) + (quantity > 1 ? ' ×' + quantity : '')] : []
          })
          const spells = Object.values(hero.spells).flatMap(id => {
            const spell = spellById.get(id)
            return spell ? [displayName(language, spell)] : []
          })
          return <label key={hero.name}>
            <input type="checkbox" checked={selected.includes(hero.name)} onChange={event => {
              setSelected(event.target.checked ? [...selected, hero.name] : selected.filter(name => name !== hero.name))
            }} />
            <span><strong>{hero.name} · {identity.join(' · ')}</strong>
              <span>{sheet.hp} {t('PV', 'HP')}{sheet.mana != null && ' · ' + sheet.mana + ' Mana'} · {money(sheet.gear.balance, language === 'en')}</span>
              <small>{[...gear, ...spells].join(' · ')}</small>
            </span>
          </label>
        })}
      </div>
    </PlayDialog>}
  </div>
}
