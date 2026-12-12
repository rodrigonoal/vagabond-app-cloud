import { BookOpen } from 'lucide-react'
import { useT } from './language'

export function BookPages({ pages }: { pages: readonly number[] }) {
  const t = useT()
  return pages.length > 0 && <small className="quiet reference-source">
    <BookOpen className="reference-source-icon" size={13} aria-hidden="true" />
    {pages.length === 1 ? t('pág.', 'p.') : t('págs.', 'pp.')} {pages.join(', ')}
  </small>
}
