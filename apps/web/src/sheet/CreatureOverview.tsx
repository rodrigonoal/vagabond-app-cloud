import type { CreatureDescription } from '@vagabond/rulebook/creature-descriptions'
import { useT } from './language'

export function CreatureOverview({ description }: { description: CreatureDescription }) {
  const t = useT()
  return <>
    <p>{t(description.pt, description.en)}</p>
    {description.appearanceSource && <p className="quiet">
      <a href={description.appearanceSource}>{t('Referência visual: Pathfinder', 'Appearance reference: Pathfinder')}</a>
    </p>}
  </>
}
