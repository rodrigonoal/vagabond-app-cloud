import { useT } from './language'

export function matchesHomebrew(entry: { homebrew?: true }, filter: string) {
  return !filter || Boolean(entry.homebrew) === (filter === 'homebrew')
}

export function useHomebrewOptions() {
  const t = useT()
  return [
    { id: 'official', name: t('Só oficiais', 'Official only') },
    { id: 'homebrew', name: t('Só conteúdo personalizado', 'Custom content only') },
  ]
}
