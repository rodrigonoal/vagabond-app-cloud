import {catalog,collections} from '@vagabond/domain/appearance'
import {ancestries} from '@vagabond/rulebook/people'
import {spells,deliveries} from '@vagabond/rulebook/magic'
import {statusRules} from '@vagabond/rulebook/status'
import {spellVisuals,spellVisual,gestures,impactResults} from '@vagabond/domain/gm-combat-effect'
import {skies,climates,sceneCues} from '@vagabond/domain/gm-atmosphere'
import {heldProp} from '@vagabond/domain/sprite'
import {itemById, isCardDeck, isMusicalInstrument, alchemicalWeapon, weaponGrips} from '@vagabond/domain/gear'
import {isPortableLight} from '@vagabond/domain/light-items'
import {gmDruidBeasts} from '@vagabond/domain/gm-druid'
import {creatureVariants} from '@vagabond/rulebook/gm-creatures'
import {deliveryIds} from '@vagabond/domain/spell-calculator'
import {gmSpellDamageType} from '@vagabond/domain/weapon-magic'
import {clips} from '../../apps/web/src/marionette/motion'
import {comparisons} from '../../apps/web/src/marionette/proportions'
import {readFileSync, writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {strict as assert} from 'node:assert'
import {REVISION} from 'three'

const digest = value => createHash('sha256').update(value).digest('hex')
const fingerprint = file => digest(readFileSync(file, 'utf8').replaceAll('\r\n', '\n'))
const unique = (list, label) => {
  assert.equal(new Set(list).size, list.length, 'Duplicate ' + label)
  return [...list].sort()
}
const origins = unique(ancestries.map(a => a.id), 'ancestry')
assert.deepEqual(origins, Object.keys(collections).sort())
assert.deepEqual(origins, Object.keys(comparisons).sort())
const bodies = ancestries.flatMap(({ id, name, original, homebrew }) =>
  ['masculine','feminine'].map(gender => {
    const { options, defaults } = catalog({ ancestry: id, gender })
    const plan = comparisons[id]
    return { id: id + '/' + gender, name, original, homebrew: !!homebrew, graph: plan.graph,
      candidate: plan[gender], alternate: plan.alternate === plan[gender] ? plan.masculine : plan.alternate,
      modules: plan.modules, inspect: plan.inspect, options, defaults }
  }))
const equipment = []
for (const item of itemById.values()) {
  const { id } = item
  const add = (kind, hands, conditional) => equipment.push({
    id: id + '/' + kind + '/' + hands + 'h', name: item.name, original: item.original,
    prop: heldProp(item, kind, hands), conditional,
  })
  const card = item.deck || isCardDeck(id)
  const thrown = alchemicalWeapon(item)
  const grips = new Set(weaponGrips(thrown ? { ...item, weapon: thrown } : item))
  if (card) grips.add('1h')
  for (const grip of grips) add('weapon', grip === '2h' ? 2 : 1, card ? 'cardistry' : undefined)
  const hands = (item.slots ?? 1) >= 2 ? 2 : 1
  if (isMusicalInstrument(item)) add('instrument', hands)
  if (item.focus || id === 'trinket' || card) add('focus', hands, card ? 'cardistry' : undefined)
  if (isPortableLight(id)) add('light', 1)
  if (item.armor) equipment.push({id: id + '/armor', name: item.name, original: item.original, armor: item.armor})
}
unique(equipment.map(item => item.id), 'equipment role')
const spellIds = unique(spells.map(s => s.id), 'spell')
assert.deepEqual(spellIds, unique(spellVisuals, 'visual'))
assert.deepEqual([...deliveryIds].sort(), unique(deliveries.map(d => d.id), 'delivery'))
const appendix = readFileSync(new URL('./directions.json',import.meta.url), 'utf8')
const directions = JSON.parse(appendix)
assert.deepEqual(unique(spells.map(s => s.original), 'English spell name'), Object.keys(directions).sort(),
  'Reconcile new spells, renamed IDs and orphan directions')
const magic = spells.map(({id, name, original, aliases}) => ({
  id, name, original, aliases, legacyVisual: spellVisual(id), direction: original,
  modes: gmSpellDamageType(id) ? ['damage','effect','both'] : ['effect'],
}))
const druid = gmDruidBeasts.flatMap(profile => creatureVariants(profile).map((_, variant) => profile.id + '/' + variant))
const source = 'docs/sprite-studies/production/'
const data = {
  format: 1, three: REVISION,
  manifests: Object.fromEntries(['manifest.json','source/manifest.json'].map(file => [file,fingerprint(source+file)])),
  directions: digest(JSON.stringify(directions)), bodies, druid, equipment, items: [...itemById.keys()],
  spells: magic, deliveryIds, impactResults, gestures, statuses: Object.keys(statusRules), clips: Object.keys(clips),
  skies, climates, sceneCues,
}
const revision = digest(JSON.stringify(data))
const counts = Object.fromEntries(Object.entries(data).filter(([,v])=>Array.isArray(v)).map(([k,v])=>[k,v.length]))
const slots = key => bodies.flatMap(b=>b.options[key].map(id=>b.id+'/'+key+'/'+id))
for (const key of ['hair','outfit','detail','beard']) counts[key] = unique(slots(key),key).length
const output = new URL('../../docs/marionette/catalog.json',import.meta.url)
const json = JSON.stringify({revision, counts, ...data}, null, 2) + '\n'
if (process.argv.includes('--write')) writeFileSync(output, json)
else assert(readFileSync(output, 'utf8').replaceAll('\r\n','\n') === json, 'Review registry drift and regenerate the catalog')
console.log(revision, counts)
