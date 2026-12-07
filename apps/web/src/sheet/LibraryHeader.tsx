import type { ReactNode } from 'react'
import { titleCase } from '@vagabond/rulebook/editorial-names'
import { useLanguage } from './language'

export function LibraryHeader({ title, icon, children }: { title: string; icon: ReactNode; children?: ReactNode }) {
  const english = useLanguage() === 'en'
  return <header className="library-header">
    <div className="library-heading">
      <span className="library-mark" aria-hidden="true">{icon}</span>
      <h1>{titleCase(title, english)}</h1>
    </div>
    {children}
  </header>
}
