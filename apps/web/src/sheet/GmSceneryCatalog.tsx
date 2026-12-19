import { useState } from 'react'
import { gmScenery, sceneryDraft } from '@vagabond/domain/gm-scenery'
import type { GmSceneryId } from '@vagabond/domain/gm-scenery'
import { activities, placements, sceneryRole } from '@vagabond/domain/gm-scenery-roles'
import { gmSurfaces } from '@vagabond/domain/gm-table'
import type { GmToken } from '@vagabond/domain/gm-table'
import { PlayDialog } from './PlayDialog'
import { ChoiceField, ChoiceOption, Selection } from './Selection'
import { groundNames } from './gm-environment'
import { useT } from './language'

type Draft = Omit<GmToken, 'id' | 'x' | 'y'>
const categories = {
  wilderness: ['Natureza', 'Wilderness'], ruins: ['Masmorra e ruínas', 'Dungeon and ruins'],
  interior: ['Interiores', 'Interiors'], camp: ['Acampamentos e povoados', 'Camps and settlements'],
  winter: ['Inverno','Winter'], coast: ['Costa','Coast'],
  ground: ['Pisos', 'Floors'],
} as const
const base = { name: '', kind: 'object', color: 'ink', width: 1, height: 1 } as const
const items: { id: string; category: keyof typeof categories; name: [string, string]; draft: Draft }[] = [
  ...(Object.keys(gmScenery) as GmSceneryId[]).map(id => ({
    id, category: gmScenery[id].category, name: gmScenery[id].name, draft: sceneryDraft(id),
  })),
  { id: 'wall', category: 'ruins', name: ['Parede', 'Wall'], draft: { ...base, symbol: 'wall', terrain: 'wall' } },
  { id: 'door', category: 'ruins', name: ['Porta', 'Door'], draft: { ...base, symbol: 'door', door: 'closed', terrain: 'wall' } },
  { id: 'arch', category: 'ruins', name: ['Passagem', 'Open arch'], draft: { ...base, symbol: 'door', door: 'open', mapRole: 'opening' } },
  ...gmSurfaces.map(id => ({ id, category: 'ground' as const, name: groundNames[id], draft: { ...base, symbol: 'box' as const, surface: id } })),
]
const searchKey = (name: string) => name.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim()
const catalog = items.map(item => {
  const id = item.draft.scenery
  const { groups, placement } = id ? sceneryRole(id) : { groups: [], placement: item.draft.surface ? 'floor' : 'face' } as const
  const terms = [...item.name, item.id, id && gmScenery[id].tags, id && sceneryRole(id).aliases,
    ...categories[item.category], ...placements[placement], ...groups.flatMap(group => activities[group])]
  return { ...item, groups, placement, search: searchKey(terms.join(' ')) }
})

export function GmSceneryCatalog({ close, place, uploaded }: {
  close: () => void; place: (draft: Draft, label: string) => void; uploaded: boolean
}) {
  const t = useT()
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('')
  const [activity, setActivity] = useState('')
  const [placement, setPlacement] = useState('')
  const words = searchKey(query).split(/\s+/)
  const matches = catalog.filter(item => (!category || category === item.category) &&
    (!activity || item.groups.some(group => group === activity)) && (!placement || placement === item.placement) &&
    words.every(word => item.search.includes(word)) && !(uploaded && item.draft.surface))
  return <PlayDialog open wide title={t('Objetos do mapa', 'Map objects')} onClose={close} className="gm-refined-dialog">
    <div className="gm-form">
      <div className="gm-fields">
        <label className="field">{t('Buscar objeto', 'Find object')}
          <input type="search" value={query} onChange={event => setQuery(event.target.value)} />
        </label>
        <ChoiceField label={t('Categoria', 'Category')}>
          <Selection value={category} onChange={setCategory}>
            <ChoiceOption value="">{t('Todas', 'All')}</ChoiceOption>
            {Object.entries(categories).map(([id, name]) => items.some(item => item.category === id && !(uploaded && item.draft.surface)) &&
              <ChoiceOption key={id} value={id}>{t(name[0],name[1])}</ChoiceOption>)}
          </Selection>
        </ChoiceField>
        <ChoiceField label={t('Atividade','Activity')}>
          <Selection value={activity} onChange={setActivity}>
            <ChoiceOption value="">{t('Todas','All')}</ChoiceOption>
            {Object.entries(activities).map(([id, name]) => <ChoiceOption key={id} value={id}>{t(name[0],name[1])}</ChoiceOption>)}
          </Selection>
        </ChoiceField>
        <ChoiceField label={t('Posição','Placement')}>
          <Selection value={placement} onChange={setPlacement}>
            <ChoiceOption value="">{t('Todas','All')}</ChoiceOption>
            {Object.entries(placements).map(([id, name]) => <ChoiceOption key={id} value={id}>{t(name[0],name[1])}</ChoiceOption>)}
          </Selection>
        </ChoiceField>
      </div>
      <small>{t('Escolha o objeto e toque no mapa. Ajuste o terreno pelo inspetor.',
        'Choose an object, then tap the map. Adjust terrain in the inspector.')}</small>
      {!matches.length && <p role="status">{t('Nenhum objeto encontrado.', 'No objects found.')}</p>}
      <div className="gm-scenery-catalog">
        {matches.map(({id, name, draft}) => <button key={id} type="button" onClick={() => place(draft, t(...name))}>
          <span style={{display:'grid',placeItems:'end center',height:'4.5rem',width:'100%'}}>
            <img alt="" loading="lazy" src={`/environment/${id}.png`} style={{width:`${(draft.scenery ? gmScenery[draft.scenery].width : 1) * 1.25}rem`,objectFit:'contain'}} />
          </span>
          <strong>{t(...name)}</strong>
          <small>{draft.width} × {draft.height} · {draft.terrain === 'difficult' ? t('Terreno difícil', 'Difficult terrain') : draft.terrain ? t('Bloqueio', 'Blocking') :
            draft.door ? t('Aberta', 'Open') : t('Decorativo', 'Decorative')}</small>
        </button>)}
      </div>
    </div>
  </PlayDialog>
}
