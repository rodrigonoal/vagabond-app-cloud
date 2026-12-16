import { randomAppearance } from '../../packages/domain/src/appearance'
import { gmRepresentativeHeroes } from '../../packages/domain/src/gm-generation-party'
import { initialGmTable } from '../../packages/domain/src/gm-table'
import { generateGmTacticalDraft } from '../../packages/domain/src/gm-tactical-draft'
import { gmAreaCoverage } from '../../packages/domain/src/gm-area-geometry'
import { environmentRecipes } from '../../packages/domain/src/gm-environment-recipes'

export function party() {
  const heroes = gmRepresentativeHeroes()
  heroes.forEach((hero,i) => {
    hero.name = ['Bran','Fia','Nim'][i]
    const sprite = hero.combat!.sprite!
    if (i === 1) {
      hero.ancestry = 'Human'
      sprite.ancestry = 'human'
      sprite.gender = 'feminine'
    }
    sprite.appearance = randomAppearance(sprite,84+i)
  })
  return heroes
}

const scenes = [
  ['snowStreet','A última feira','O poço divide o mercado. Alcance a banca de laranjas antes que a passagem entre as casas seja fechada.'],
  ['frozenDocks','Maré baixa','O bote espera junto ao cais. Proteja a carga e mantenha uma rota livre até os armazéns.'],
  ['sailingShip','O estandarte vermelho','O timão está a descoberto. Cruze o convés e proteja a escotilha entre os mastros.'],
  ['iceCave','O estreito de cristal','A passagem entre o lago e a câmara de cristais é estreita. O gelo do lago conta como terreno difícil.'],
] as const

export function expeditionTable() {
  const table = initialGmTable()
  const session = table.sessions[0]
  session.name = 'A rota do norte'
  table.heroes = party()
  session.encounters = scenes.map(([environment,name,notes],i)=>{
    const seed = environmentRecipes[environment].benchmark
    const draft = generateGmTacticalDraft({seed,heroes:table.heroes,size:'medium',distance:'standard',mode:'full',
      layout:{environment}, manual:['bandit','archer','thug'].map(profileId=>({profileId,copies:1}))},gmAreaCoverage)
    if(draft.status!=='ready') throw Error(environment+' '+draft.status)
    return {...draft.board!,id:i+1,name,notes}
  })
  session.nextEncounterId = session.encounters.length+1
  return table
}
