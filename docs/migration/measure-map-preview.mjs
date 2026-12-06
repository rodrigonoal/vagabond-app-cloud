import { createHash } from 'node:crypto'
import { mkdir, writeFile } from 'node:fs/promises'
import { dirname } from 'node:path'
import { chromium } from '@playwright/test'

const [, , url, output] = process.argv
if (!url || !output) throw new Error('Usage: node docs/migration/measure-map-preview.mjs URL OUTPUT')

const browser = await chromium.launch()
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
  await page.goto(new URL('/#gm', url).href)
  const fixture = await page.evaluate(async () => {
    const canvas = Object.assign(document.createElement('canvas'), { width: 3072, height: 2048 })
    const context = canvas.getContext('2d')
    const pixels = context.createImageData(canvas.width, canvas.height)
    let random = 7321
    for (let y = 0; y < canvas.height; y++) {
      for (let x = 0; x < canvas.width; x++) {
        random ^= random << 13
        random ^= random >>> 17
        random ^= random << 5
        const index = (y * canvas.width + x) * 4
        const shade = (random & 127) + (x % 128 < 2 || y % 128 < 2 ? 10 : 80)
        pixels.data[index] = shade + 15
        pixels.data[index + 1] = shade + 5
        pixels.data[index + 2] = shade
        pixels.data[index + 3] = 255
      }
    }
    context.putImageData(pixels, 0, 0)
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'))
    return new Promise((resolve) => {
      const reader = new FileReader()
      reader.onload = () => resolve(reader.result.split(',')[1])
      reader.readAsDataURL(blob)
    })
  })
  const image = Buffer.from(fixture, 'base64')
  if (image.length > 20 * 1024 * 1024) throw new Error('Benchmark image exceeds the map input limit')
  await mkdir(dirname(output), { recursive: true })
  const imagePath = output + '.png'
  await writeFile(imagePath, image)

  const samples = []
  for (let trial = 0; trial < 6; trial++) {
    await page.getByRole('button', { name: 'Imagem de fundo', exact: true }).click()
    const dialog = page.getByRole('dialog', { name: /^Imagem de fundo$/i })
    const input = dialog.getByLabel('Arquivo de imagem do mapa')
    await input.evaluate((fileInput) => {
      window.mapPreviewMeasurement = new Promise((resolve) => {
        const longTasks = []
        const observer = new PerformanceObserver((entries) => longTasks.push(...entries.getEntries()))
        observer.observe({ type: 'longtask' })
        let started
        let previousFrame
        let longestFrameGap = 0
        let done = false
        const measureFrame = (time) => {
          if (previousFrame !== undefined) longestFrameGap = Math.max(longestFrameGap, time - previousFrame)
          previousFrame = time
          if (!done) requestAnimationFrame(measureFrame)
        }
        fileInput.addEventListener('change', () => {
          started = performance.now()
          previousFrame = started
          requestAnimationFrame(measureFrame)
        }, { once: true })
        const preview = fileInput.closest('[role="dialog"]')
        const changes = new MutationObserver(() => {
          const image = preview.querySelector('.gm-map-underlay')
          if (!image || started === undefined) return
          const elapsed = performance.now() - started
          changes.disconnect()
          requestAnimationFrame(() => requestAnimationFrame(() => {
            done = true
            longTasks.push(...observer.takeRecords())
            observer.disconnect()
            const relevant = longTasks.filter((task) => task.startTime + task.duration >= started)
            resolve({
              elapsed, longestFrameGap, longestMainTask: Math.max(0, ...relevant.map((task) => task.duration)),
              blockingTime: relevant.reduce((time, task) => time + Math.max(0, task.duration - 50), 0),
              preview: image.getAttribute('src'),
            })
          }))
        })
        changes.observe(preview, { childList: true, subtree: true })
      })
    })
    await input.setInputFiles(imagePath)
    await dialog.locator('.gm-map-underlay').waitFor({ state: 'visible' })
    const { preview, ...timings } = await page.evaluate(() => window.mapPreviewMeasurement)
    const hash = createHash('sha256').update(preview).digest('hex')
    if (trial > 0) samples.push({ ...timings, previewBytes: Buffer.from(preview.split(',')[1], 'base64').length, hash })
    await dialog.getByRole('button', { name: 'Cancelar', exact: true }).click()
  }
  const median = (key) => samples.map((sample) => sample[key]).sort((a, b) => a - b)[Math.floor(samples.length / 2)]
  const result = {
    chromium: browser.version(), inputBytes: image.length, samples,
    elapsedMs: median('elapsed'), longestFrameGapMs: median('longestFrameGap'),
    longestMainTaskMs: median('longestMainTask'), blockingTimeMs: median('blockingTime'),
  }
  await writeFile(output, JSON.stringify(result, null, 2) + '\n')
  console.log(result)
} finally {
  await browser.close()
}
