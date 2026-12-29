import { plateUrl } from '../sheet/Plate'
import { useId, useState } from 'react'
import Menu from '@mui/material/Menu'
import MenuItem from '@mui/material/MenuItem'
import { Cloud, Archive, ArchiveRestore, BookOpen, Copy, Download, Ellipsis, FolderOpen } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import type { HeroDirectoryEntry, HeroSummary } from '@vagabond/contracts/heroes'
import { ancestries, classes } from '@vagabond/rulebook/people'
import { characterName } from '@vagabond/rulebook/character-names'
import { titleCase } from '@vagabond/rulebook/editorial-names'
import { HelperText } from '../sheet/HelperText'
import { useLanguage, useT } from '../sheet/language'
import { HeroPortrait } from './HeroPortrait'

export type LibraryHero = HeroSummary | HeroDirectoryEntry
export type HeroOperation = 'archive' | 'restore' | 'duplicate' | 'export'

const ancestryById = new Map(ancestries.map((entry) => [entry.id as string, entry]))
const classById = new Map(classes.map((entry) => [entry.id as string, entry]))

export function heroIdentity(hero: HeroSummary, english: boolean) {
  return [ancestryById.get(hero.ancestry), classById.get(hero.heroClass)]
    .map((entry) => entry && titleCase(characterName(entry, hero.gender ?? 'masculine', english)))
    .filter(Boolean).join(' · ')
}

export default function HeroCard({ hero, mine, canModerate, disabled, open, manage, share }: {
  hero: LibraryHero; mine: boolean; canModerate: boolean; disabled: boolean
  open: () => void; manage: (operation: HeroOperation) => void; share?: () => void
}) {
  const t = useT()
  const english = useLanguage() === 'en'
  const id = useId()
  const [menu, setMenu] = useState<HTMLButtonElement | null>(null)
  const lifecycleAction = hero.deletedAt
    ? { action: 'restore', label: t('Restaurar', 'Restore'), icon: ArchiveRestore } as const
    : { action: 'archive', label: t('Arquivar', 'Archive'), icon: Archive } as const
  const actions: { action: HeroOperation; label: string; icon: LucideIcon }[] = []
  if (mine && !hero.deletedAt) actions.push({ action: 'duplicate', label: t('Duplicar', 'Duplicate'), icon: Copy })
  if (mine) actions.push({ action: 'export', label: t('Exportar', 'Export'), icon: Download })
  if (mine || canModerate) actions.push(lifecycleAction)
  const openLabel = mine ? t('Abrir ficha de', 'Open sheet for') : t('Consultar ficha de', 'View sheet for')
  const canOpen = !hero.deletedAt || !mine
  const OpenIcon = mine ? FolderOpen : BookOpen

  return <li className="hero-card">
    <div className="hero-card-main">
      <HeroPortrait hero={hero} directory={!mine} lazy fallback={plateUrl(hero.heroClass) ?? plateUrl(hero.ancestry) ?? plateUrl('valley')} />
      <div className="hero-card-identity">
        <div className="hero-card-heading">
          <h2>{hero.name}</h2>
          <span className="hero-card-level">{t('Nv.', 'Lv.')} {hero.level}</span>
        </div>
        <p className="hero-card-meta" id={id}>{heroIdentity(hero, english)}
          {'ownerId' in hero && <span className="hero-card-owner">
            {hero.ownerUsername ? `@${hero.ownerUsername}` : t('Conta legada', 'Legacy account')}
          </span>}
        </p>
      </div>
      {canOpen && <button className="hero-card-open" type="button" disabled={disabled}
        aria-label={`${openLabel} ${hero.name}`} aria-describedby={id} onClick={open}>
        <OpenIcon size={18} aria-hidden="true" />
      </button>}
    </div>
    {(actions.length > 0 || share) && <div className="hero-card-actions">
      <span className="hero-storage"><Cloud size={16} aria-hidden="true" />{t('Nuvem', 'Cloud')}</span>
      {actions.map(({ action, label, icon: Icon }) =>
        <HelperText key={action} text={label}>
          <button type="button" className="icon-action" disabled={disabled} aria-label={`${label} ${hero.name}`}
            onClick={() => manage(action)}><Icon size={16} aria-hidden="true" /></button>
        </HelperText>)}
      {share && <>
        <button type="button" className="icon-action" disabled={disabled}
          id={id + '-actions'} aria-label={t('Mais opções de', 'More options for') + ' ' + hero.name}
          aria-haspopup="menu" aria-expanded={Boolean(menu)} aria-controls={menu ? id + '-menu' : undefined}
          onClick={(event) => setMenu(event.currentTarget)}><Ellipsis size={16} aria-hidden="true" /></button>
        <Menu anchorEl={menu} open={Boolean(menu)} onClose={() => setMenu(null)}
          slotProps={{ list: { id: id + '-menu', 'aria-labelledby': id + '-actions' } }}>
          <MenuItem onClick={() => { setMenu(null); share() }}>{t('Compartilhar ficha', 'Share sheet')}</MenuItem>
        </Menu>
      </>}
    </div>}
  </li>
}
