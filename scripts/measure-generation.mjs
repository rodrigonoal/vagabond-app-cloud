import { gmRepresentativeHeroes } from '@vagabond/domain/gm-generation-party'
import { generateGmTacticalDraft } from '@vagabond/domain/gm-tactical-draft'
import { gmAreaCoverage } from '@vagabond/domain/gm-area-geometry'
import { createHash } from 'node:crypto'
import { recipeIds } from '@vagabond/domain/gm-environment-recipes'
for (const environment of recipeIds) {
  const heroes = gmRepresentativeHeroes()
  const start = performance.now()
  const hash = createHash('sha256')
  for (const seed of [7, 19, 49, 81, 106]) {
    const request = {
      seed,
      heroes,
      size: 'medium',
      distance: 'standard',
      mode: 'full',
      layout: { environment },
      manual: ['bandit', 'archer', seed === 106 ? 'dragon-young' : 'thug'].map((profileId) => ({
        profileId,
        copies: 1,
      })),
    }
    const draft = generateGmTacticalDraft(request, gmAreaCoverage)
    hash.update(JSON.stringify(draft))
  }
  console.log(environment, Math.round(performance.now() - start), hash.digest('hex'))
}
