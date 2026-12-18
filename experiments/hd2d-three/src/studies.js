
export const studies = {
  iceCave: { title: 'Ice cave', seed: 32 },
  tavern: { title: 'Furnished tavern', seed: 32 },
  crossing: { title: 'Forest trail and river', seed: 32 },
  sailingShip: { title: 'Sailing ship', seed: 32 },
}

export function studyOptions(query) {
  const request = query.get('scene')
  return {
    key: request === 'sanctuary' || Object.hasOwn(studies, request) ? request : 'iceCave',
    light: ['day','dark'].includes(query.get('light')) ? query.get('light') : 'dusk',
    dense: query.has('dense'),
    variant: query.get('art') === 'a' ? 'a' : 'b',
    grid: query.get('grid') === '1' || !query.has('compare') && query.get('grid') !== '0',
  }
}

const urls = import.meta.glob('./generated/*.json', { query:'?url', import:'default' })
const cache = new Map()
export async function loadStudy(key, light, dense, grid = true) {
  const path = './generated/' + key + '.json'
  if (!cache.has(key)) {
    cache.set(key, urls[path]().then(url => fetch(url)).then(response => {
      if (!response.ok) throw Error('Could not load ' + key)
      return response.json()
    }))
  }
  const fixture = await cache.get(key)
  const scene = structuredClone(dense ? fixture.dense : fixture.normal)
  scene.grid.visible = grid
  scene.lighting.ambient = { day:'lit', dusk:'dim', dark:'dark' }[light]
  return { scene, routes: dense ? fixture.denseRoutes : fixture.routes, decorative:fixture.decorative }
}

export function sceneActors(scene) {
  return scene.tokens.filter(t => t.sprite).map(t => ({
    id:t.id, name:t.name ?? (t.kind === 'hero' ? 'Protagonist' : 'Opponent'),
    role:t.lights?.some(source => source.id === 'torch-basic') ? 'torch' : undefined,
    x:t.x, y:t.y, width:t.width, height:t.height, east:t.east,
    profile:t.sprite.id, portrait:t.sprite.portrait, facing:t.facing,
    imbue:t.sprite.imbuements?.right,
  }))
}
