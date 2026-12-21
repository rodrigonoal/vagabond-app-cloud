import { chromium } from '@playwright/test'
import { pathToFileURL } from 'node:url'
const path = process.argv[2]
if (!path) throw new Error('Provide a local recording path')
const browser = await chromium.launch()
try {
  const page = await browser.newPage({ viewport: { width: 1080, height: 1200 } })
  await page.goto(pathToFileURL(path).href)
  const result = await page.evaluate(async () => {
    const video = document.querySelector('video')
    video.pause()
    if (!video.readyState) await new Promise((r) => (video.onloadeddata = r))
    if (!Number.isFinite(video.duration)) {
      video.currentTime = 1e7
      await new Promise((r) => (video.onseeked = r))
    }
    const canvas = document.createElement('canvas')
    canvas.width = 1080
    canvas.height = 1200
    const ctx = canvas.getContext('2d')
    for (let i = 0; i < 15; i++) {
      const time = (video.duration * (i + 0.5)) / 15
      video.currentTime = time
      await new Promise((r) => (video.onseeked = r))
      const x = (i % 3) * 360,
        y = Math.floor(i / 3) * 240
      ctx.drawImage(video, x, y, 360, 240)
      ctx.fillStyle = 'white'
      ctx.fillText(time.toFixed(2), x + 6, y + 12)
    }
    document.body.replaceChildren(canvas)
    return [video.duration, video.videoWidth, video.videoHeight]
  })
  console.log(result)
  await page.screenshot({ path: 'test-results/frames.jpg' })
} finally {
  await browser.close()
}
