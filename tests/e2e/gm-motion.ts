import type { Page } from '@playwright/test'

export async function reduceMotion(page:Page) {
  const preference = await page.evaluateHandle(()=>{
    const query = matchMedia('(prefers-reduced-motion: reduce)')
    return {changed:query.matches ? Promise.resolve() : new Promise<void>(resolve=>
      query.addEventListener('change',()=>resolve(),{once:true}))}
  })
  try {
    await page.emulateMedia({reducedMotion:'reduce'})
    await preference.evaluate(({changed})=>changed)
  } finally {
    await preference.dispose()
  }
}