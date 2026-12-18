
import { chromium } from '@playwright/test'
import { writeFile } from 'node:fs/promises'

const browser=await chromium.launch()
try {
  const page=await browser.newPage()
  const origin=process.env.STUDY_DEV_URL ?? 'http://127.0.0.1:5186/'
  await page.goto(new URL('bake-art.html',origin).href)
  await page.waitForFunction(()=>window.bake)
  const out=new URL('./src/generated/',import.meta.url)
  for(const name of ['board','course']){
    const {color,glow,...index}=await page.evaluate(course=>window.bake(course),name==='course')
    await Promise.all([
      writeFile(new URL(name+'-portraits.png',out),Buffer.from(color,'base64')),
      writeFile(new URL(name+'-glow.png',out),Buffer.from(glow,'base64')),
      writeFile(new URL(name+'-atlas.json',out),JSON.stringify(index)),
    ])
    console.log(name,index.width,index.height,Object.keys(index.entries).length,'poses')
  }
} finally { await browser.close() }
