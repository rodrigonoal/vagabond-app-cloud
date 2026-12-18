import { initialGmTable } from '@vagabond/domain/gm-table'
import { composeEnvironment } from '@vagabond/domain/gm-environment-builder'
import { recipeFor } from '@vagabond/domain/gm-environment-recipes'
import { furnishTavern } from '@vagabond/domain/gm-tavern-layout'
export const scenes = {
  tavern: 'Taverna',
  emberMarket: 'Mercado',
  snowStreet: 'Vila nevada',
  frozenDocks: 'Porto de pesca',
  temple: 'Templo',
  confrontation: 'Marinheiro Salgado',
}
export function crowdFixture(id: keyof typeof scenes) {
  const table = initialGmTable(),
    board = table.sessions[0].encounters[0]
  const recipe = recipeFor(id)
  const columns = Math.max(recipe?.min[0] ?? 0, 20),
    rows = Math.max(recipe?.min[1] ?? 0, 15)
  const { tokens } = recipe
    ? composeEnvironment(recipe, columns, rows, 32, 39, 3)
    : furnishTavern(columns, rows, 32, 39, 'south', 2)
  Object.assign(board, { columns, rows, name: scenes[id], tokens, surface: recipe?.ground ?? 'wood' })
  return { table, board }
}
