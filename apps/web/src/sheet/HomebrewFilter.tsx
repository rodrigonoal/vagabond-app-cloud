import { SelectField } from './controls'
import { useT } from './language'

export function matchesHomebrew(entry: { homebrew?: true }, filter: string) {
  return !filter || Boolean(entry.homebrew) === (filter === 'homebrew')
}

export function HomebrewFilter({ id, value, onChange }: { id: string; value: string; onChange: (value: string) => void }) {
  const t = useT()
  return <SelectField id={id} label={t('Origem', 'Source')} value={value} onChange={onChange}
    blank={t('Todo o conteúdo', 'All content')} options={[
      { id: 'official', name: t('Só oficiais', 'Official only') },
      { id: 'homebrew', name: t('Só conteúdo personalizado', 'Custom content only') },
    ]} />
}
