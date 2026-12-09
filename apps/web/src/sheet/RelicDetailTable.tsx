import { relicTables } from '@vagabond/rulebook/relic-tables'
import { useLanguage, useT } from './language'
import { MechanicalText } from './MechanicalText'

export function RelicDetailTable({ id }: { id: string }) {
  const t = useT()
  const column = useLanguage() === 'en' ? 1 : 0
  const table = relicTables[id]
  if (!table) return null
  return <table>
    <caption>{table.title[column]}</caption>
    <thead><tr>{table.columns.map(([pt, en]) => <th key={en} scope="col">{t(pt, en)}</th>)}</tr></thead>
    <tbody>{table.rows.map(({ id, label, text }) => <tr key={id}>
      <th scope="row">{label[column]}</th><td><MechanicalText text={text[column]} /></td>
    </tr>)}</tbody>
  </table>
}
