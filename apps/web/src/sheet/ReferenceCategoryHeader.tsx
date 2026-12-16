import { routePath } from '../navigation'
import { useId, useState } from 'react'
import Button from '@mui/material/Button'
import Menu from '@mui/material/Menu'
import MenuItem from '@mui/material/MenuItem'
import useMediaQuery from '@mui/material/useMediaQuery'
import { Check, ChevronDown, FlaskConical, PawPrint, Sparkles, Star, Swords, Users } from 'lucide-react'
import { titleCase } from '@vagabond/rulebook/editorial-names'
import { useLanguage, useT } from './language'
import { LibraryHeader } from './LibraryHeader'
import { referenceCatalogs, referenceLabels, referencePages, type ReferenceCatalog } from './reference-routes'

const icons = {
  spells: Sparkles, perks: Star, alchemy: FlaskConical, classes: Swords, bestiary: PawPrint, ancestries: Users,
}

export function ReferenceCategoryHeader({ catalog }: { catalog: ReferenceCatalog }) {
  const t = useT()
  const compact = useMediaQuery('(max-width: 48rem)')
  const Icon = icons[catalog]
  if (compact) return <CompactCategoryHeader key={catalog} catalog={catalog} />

  return <LibraryHeader title={t(...referenceLabels[catalog])} icon={<Icon size={23} />}>
    <nav className="reference-nav" aria-label={t('Catálogos de regras', 'Rules catalogs')}>
      {referenceCatalogs.map((page) => {
        const Icon = icons[page]
        return <Button key={page} component="a" href={routePath(referencePages[page])} disableElevation data-catalog={page}
          variant={catalog === page ? 'contained' : 'text'} aria-current={catalog === page ? 'page' : undefined}
          startIcon={<Icon size={16} aria-hidden="true" />}>
          {t(...referenceLabels[page])}
        </Button>
      })}
    </nav>
  </LibraryHeader>
}

function CompactCategoryHeader({ catalog }: { catalog: ReferenceCatalog }) {
  const t = useT()
  const english = useLanguage() === 'en'
  const reduceMotion = useMediaQuery('(prefers-reduced-motion: reduce)')
  const id = useId()
  const [anchor, setAnchor] = useState<HTMLButtonElement | null>(null)
  const open = anchor !== null
  const close = () => setAnchor(null)
  const Icon = icons[catalog]
  const label = t('Categorias', 'Categories')

  return <header className="library-header reference-category-header" data-catalog={catalog}>
    <h1 aria-labelledby={`${id}-title`}>
      <button type="button" className="reference-category-trigger" aria-haspopup="menu" aria-expanded={open}
        aria-controls={open ? `${id}-menu` : undefined} aria-labelledby={`${id}-label ${id}-title`}
        onClick={(event) => setAnchor(event.currentTarget)}>
        <span className="library-mark" aria-hidden="true"><Icon size={23} /></span>
        <span id={`${id}-title`}>{titleCase(t(...referenceLabels[catalog]), english)}</span>
        <span className="reference-category-label" id={`${id}-label`}>{label}<ChevronDown size={16} aria-hidden="true" /></span>
      </button>
    </h1>
    <Menu open={open} anchorEl={anchor} onClose={close} transitionDuration={reduceMotion ? 0 : undefined}
      anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }} transformOrigin={{ vertical: 'top', horizontal: 'right' }}
      slotProps={{ paper: { className: 'reference-category-menu' }, list: { id: `${id}-menu`, 'aria-label': label } }}>
      {referenceCatalogs.map((page) => {
        const Icon = icons[page]
        const selected = catalog === page
        return <MenuItem key={page} component="a" href={routePath(referencePages[page])} selected={selected} data-catalog={page}
          aria-current={selected ? 'page' : undefined} onClick={close}>
          <Icon size={18} aria-hidden="true" />
          <span>{t(...referenceLabels[page])}</span>
          {selected && <Check size={16} aria-hidden="true" />}
        </MenuItem>
      })}
    </Menu>
  </header>
}
