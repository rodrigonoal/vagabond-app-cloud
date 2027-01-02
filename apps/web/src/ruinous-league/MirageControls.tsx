import type { GmMirage } from '@vagabond/domain/gm-table'
import { useT } from '../sheet/language'

export function MirageControls({ value, change }: { value: GmMirage; change?: (m: GmMirage) => void }) {
  const t = useT()
  const images = { chest: t('Baú', 'Chest'), crate: t('Caixote', 'Crate'), barrel: t('Barril', 'Barrel') }
  const sounds = { silent: t('Sem som', 'Silent'), coins: t('Moedas', 'Coins'), knocking: t('Batidas', 'Knocking') }
  if (!change) return <>{images[value.image]} · {sounds[value.sound]}</>
  return <div className="league-combat-fields">
    <label className="field">{t('Imagem', 'Image')}<select value={value.image}
      onChange={event => change({ ...value, image: event.target.value as GmMirage['image'] })}>
      {Object.entries(images).map(([id, name]) => <option key={id} value={id}>{name}</option>)}</select></label>
    <label className="field">{t('Som ilusório', 'Illusory sound')}<select value={value.sound}
      onChange={event => change({ ...value, sound: event.target.value as GmMirage['sound'] })}>
      {Object.entries(sounds).map(([id, name]) => <option key={id} value={id}>{name}</option>)}</select></label>
  </div>
}
