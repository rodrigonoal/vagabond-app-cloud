import type { Page } from '@playwright/test'
import type { Guides } from '../../apps/web/src/battlefield/tactical'
import { gmAreaBounds } from '../../packages/domain/src/gm-area-geometry'

export const stage = (page:Page) => page.locator('.gm-grid canvas[data-battlefield=ready]')

export async function areasFor(page:Page,tool:Guides['areas'][number]['tool']) {
  const areas = await stage(page).evaluate((canvas,tool)=>{
    const guides:Guides = Reflect.get(canvas,'battlefieldGuides')
    return guides.areas.filter(area=>area.tool===tool)
  },tool)
  return areas.map(area=>gmAreaBounds(area))
}