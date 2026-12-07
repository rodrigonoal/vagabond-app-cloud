import { useId } from 'react'
import { Archive, ArchiveRestore, BookOpen, Copy, Download, FolderOpen } from 'lucide-react'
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

export default function HeroCard({ hero, mine, canModerate, disabled, open, manage }: {
  hero: LibraryHero; mine: boolean; canModerate: boolean; disabled: boolean
  open: () => void; manage: (operation: HeroOperation) => void
}) {
  const t = useT()
  const english = useLanguage() === 'en'
  const id = useId()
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
      <HeroPortrait hero={hero} directory={!mine} lazy />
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
    {actions.length > 0 && <div className="hero-card-actions">
      {actions.map(({ action, label, icon: Icon }) =>
        <HelperText key={action} text={label}>
          <button type="button" className="icon-action" disabled={disabled} aria-label={`${label} ${hero.name}`}
            onClick={() => manage(action)}><Icon size={16} aria-hidden="true" /></button>
        </HelperText>)}
    </div>}
  </li>
}
