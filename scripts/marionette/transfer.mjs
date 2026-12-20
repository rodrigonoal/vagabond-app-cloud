import { chromium } from '@playwright/test'
import { createServer } from 'vite'
import { strict as assert } from 'node:assert'
import { readFileSync, realpathSync } from 'node:fs'
import { createHash } from 'node:crypto'

const host='127.0.0.1'
const root=process.env.MARIONETTE_CLEAN_ROOT
assert(root,'Set MARIONETTE_CLEAN_ROOT to the independent checkout with dependencies installed')
assert.notEqual(realpathSync(root),realpathSync('.'),'Choose a different checkout')
const server=await createServer({root:root+'/apps/web',server:{host,port:4227,strictPort:true},logLevel:'error'})
const browser=await chromium.launch()
try {
  await server.listen()
  const label={exact:true}
  const load=async base=>{
    const page=await browser.newPage({viewport:{width:1380,height:850}})
    await page.goto(base+'/marionette.html?pose')
    await page.getByRole('button',{name:/^solo$/i}).click()
    await page.getByLabel('Profile').selectOption('short-broad')
    assert.equal(await page.evaluate(()=>localStorage.length),0)
    return page
  }
  const exportStudy=async page=>{
    const file=page.waitForEvent('download')
    await page.getByRole('button',{name:'Export',...label}).click()
    return (await file).path()
  }
  const capture=async (page,east)=>{
    if(east)await page.getByRole('button',{name:/^west$/i}).click()
    await page.getByLabel('Motion').selectOption('axe')
    await page.getByLabel('Phase',label).fill('0.52')
    await page.evaluate(async()=>document.fonts.ready)
    assert.equal(await page.getByRole('alert').count(),0)
    return page.locator('.studio').screenshot()
  }
  const a=await load(process.env.STUDIO_URL||'http://localhost:5173')
  await a.locator('input[accept=".json"]').setInputFiles('docs/marionette/comparisons/dwarf/masculine-study.json')
  await a.getByText('Release targets (4)').waitFor()
  await a.locator('input[accept=".svg"]').setInputFiles('docs/marionette/guides/dwarf-masculine-parts.svg')
  await a.getByText('Three parts fitted').waitFor()
  await a.locator('.sliders label').filter({hasText:'eyeShift'}).locator('input').fill('3.6')
  await a.locator('summary').filter({hasText:'Attachment volumes'}).click()
  await a.getByLabel('beard',label).check()
  await a.locator('summary').filter({hasText:'Attachment volumes'}).click()
  const saved=await exportStudy(a)
  const b=await load('http://'+host+':4227')
  await b.locator('input[accept=".json"]').setInputFiles(saved)
  await b.getByText('Release targets (4)').waitFor()
  const project=JSON.parse(readFileSync(await exportStudy(b),'utf8'))
  assert.deepEqual(project,JSON.parse(readFileSync(saved,'utf8')))
  const study=project.studies['short-broad']
  assert.deepEqual(study.extras,['beard'])
  assert.equal(study.proportions.eyeShift,3.6)
  assert.equal(study.svg,readFileSync('docs/marionette/guides/dwarf-masculine-parts.svg','utf8'))
  for(const east of [false,true]){
    const x=await capture(a,east),y=await capture(b,east)
    const digest=bytes=>createHash('sha256').update(bytes).digest('hex')
    assert.equal(digest(x),digest(y))
    console.log(east?'east':'west',digest(x))
  }
} finally {
  await browser.close()
  await server.close()
}
