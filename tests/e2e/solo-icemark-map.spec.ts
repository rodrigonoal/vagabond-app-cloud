import { expect, test } from '@playwright/test'
import type { Page } from '@playwright/test'
import { icemarkCenter, icemarkHexLabel, icemarkPageSize, readIcemarkHex } from '../../apps/web/src/solo/icemark-geometry'

import { enableGmAccount } from './account-navigation'

test.beforeEach(({ context }) => enableGmAccount(context))

async function openMap(page: Page) {
  await page.goto('/#solo')
  await page.getByRole('button', { name: 'Ampliar mapa', exact: true }).click({ timeout: 20_000 })
  const dialog = page.getByRole('dialog', { name: 'Mapa de Icemark' })
  const image = dialog.getByRole('img', { name: /Mapa colorido de Icemark/ })
  await expect(image).toBeVisible()
  await image.evaluate(async node => {
    const artwork = new Image()
    artwork.src = (node as SVGImageElement).href.baseVal
    await artwork.decode()
  })
  return dialog
}

for (const isPreview of [false, true]) test(`a grade ${isPreview ? 'da prévia' : 'do mapa ampliado'} coincide com as bordas impressas em dezesseis regiões`, async ({ page }) => {
  const map = isPreview ? page.getByRole('button', { name: 'Abrir mapa de Icemark', exact: true }) : await openMap(page)
  if (isPreview) await page.goto('/#solo')
  const accuracy = await map.locator('.solo-icemark-grid').evaluate(async (path, stepSize) => {
    const svg = (path as SVGPathElement).ownerSVGElement!
    const image = new Image()
    image.src = svg.querySelector('image')!.href.baseVal
    await image.decode()
    const { width: pageWidth, height: pageHeight } = svg.viewBox.baseVal
    const { naturalWidth: width, naturalHeight: height } = image
    const bins = Array.from({ length: 48 }, () => ({ sums: Array<number>(7).fill(0), samples: 0 }))
    const edges = [...path.getAttribute('d')!.matchAll(/M(-?[\d.]+),(-?[\d.]+)L(-?[\d.]+),(-?[\d.]+)/g)]
    const tiles = Array.from({ length: 16 }, () => [] as { x: number; y: number; dx: number; dy: number; direction: number }[])
    for (const [, ax, ay, bx, by] of edges) {
      let a = { x: Number(ax) / pageWidth * width - .5, y: Number(ay) / pageHeight * height - .5 }
      let b = { x: Number(bx) / pageWidth * width - .5, y: Number(by) / pageHeight * height - .5 }
      if (a.x > b.x) [a, b] = [b, a]
      const dx = b.x - a.x
      const dy = b.y - a.y
      const column = Math.floor((a.x + b.x) / 2 / width * 4)
      const row = Math.floor((a.y + b.y) / 2 / height * 4)
      const direction = dy < -1 ? 0 : dy > 1 ? 2 : 1
      tiles[row * 4 + column]!.push({ x: a.x, y: a.y, dx, dy, direction })
    }
    const canvas = new OffscreenCanvas(1, 1)
    const context = canvas.getContext('2d', { willReadFrequently: true })!
    for (const [index, segments] of tiles.entries()) {
      const column = index % 4
      const row = Math.floor(index / 4)
      const padding = Math.ceil(width / 100)
      const left = Math.max(0, Math.floor(column * width / 4) - padding)
      const top = Math.max(0, Math.floor(row * height / 4) - padding)
      canvas.width = Math.min(width, Math.ceil((column + 1) * width / 4) + padding) - left
      canvas.height = Math.min(height, Math.ceil((row + 1) * height / 4) + padding) - top
      context.drawImage(image, left, top, canvas.width, canvas.height, 0, 0, canvas.width, canvas.height)
      const pixels = context.getImageData(0, 0, canvas.width, canvas.height).data
      const pixel = (x: number, y: number) => {
        const start = (y * canvas.width + x) * 4
        return (pixels[start]! + pixels[start + 1]! + pixels[start + 2]!) / 3
      }
      const tone = (x: number, y: number) => {
        const a = Math.floor(x)
        const b = Math.floor(y)
        const u = x - a
        const v = y - b
        return (pixel(a, b) * (1 - u) + pixel(a + 1, b) * u) * (1 - v)
          + (pixel(a, b + 1) * (1 - u) + pixel(a + 1, b + 1) * u) * v
      }
      for (const segment of segments) {
        const { dx, dy, direction } = segment
        const length = Math.hypot(dx, dy)
        const nx = -dy / length
        const ny = dx / length
        const bin = bins[index * 3 + direction]!
        for (let step = 2; step <= 8; step++) {
          const x = segment.x + dx * step / 10 - left
          const y = segment.y + dy * step / 10 - top
          if (x < 5 || x > canvas.width - 6 || y < 5 || y > canvas.height - 6) continue
          for (let offset = -3; offset <= 3; offset++) bin.sums[offset + 3]! += tone(x + nx * offset * stepSize, y + ny * offset * stepSize)
          bin.samples++
        }
      }
    }
    return { width, height, edges: edges.length, bins: bins.map(({ sums, samples }) => ({ samples,
      offset: sums.indexOf(Math.min(...sums)) - 3, levels: sums.map(sum => Math.round(sum / samples)),
      contrast: ((sums[0]! + sums[6]!) / 2 - sums[3]!) / samples,
    })) }
  }, isPreview ? .5 : 1)
  expect(accuracy.width).toBe(isPreview ? 1280 : 4961)
  expect(accuracy.height / accuracy.width).toBeCloseTo(icemarkPageSize.height / icemarkPageSize.width, 3)
  expect(accuracy.edges).toBe(15_744)
  for (const [index, bin] of accuracy.bins.entries()) {
    expect(bin.samples, `area and direction ${index}`).toBeGreaterThan(200)
    expect(Math.abs(bin.offset), `area and direction ${index}: ${bin.levels.join(', ')}`).toBeLessThanOrEqual(1)
    expect(bin.contrast, `area and direction ${index}`).toBeGreaterThan(isPreview ? 4 : 12)
  }
})

for (const viewport of [{ width: 1916, height: 940 }, { width: 390, height: 844 }, { width: 320, height: 600 }]) {
  test(`imagem, grade e clique compartilham a transformação em todos os zooms a ${viewport.width}px`, async ({ page }) => {
    await page.setViewportSize(viewport)
    const dialog = await openMap(page)
    const grid = dialog.locator('.solo-icemark-grid')
    const image = dialog.getByRole('img', { name: /Mapa colorido de Icemark/ })
    const fit = dialog.getByRole('button', { name: 'Ajustar mapa à janela' })
    const zoom = dialog.getByRole('button', { name: 'Aumentar zoom' })
    const mapViewport = dialog.locator('.solo-map-viewport')
    const canvas = dialog.locator('.solo-icemark-canvas')
    const selected = dialog.locator('.solo-icemark-hex[data-selected="true"]')
    const clickHex = async (address: string) => {
      const pointer = await canvas.evaluate((svg, point) => {
        const screen = new DOMPoint(point.x, point.y).matrixTransform((svg as SVGSVGElement).getScreenCTM()!)
        return { x: screen.x, y: screen.y }
      }, icemarkCenter(readIcemarkHex(address)!))
      await page.mouse.click(pointer.x, pointer.y)
      await expect(selected).toHaveAttribute('data-hex', address)
    }
    const assertFits = async () => {
      const overflow = await mapViewport.evaluate(node => ({
        horizontal: node.scrollWidth - node.clientWidth, vertical: node.scrollHeight - node.clientHeight,
      }))
      expect(overflow).toEqual({ horizontal: 0, vertical: 0 })
    }
    await assertFits()
    for (const scale of [100, 200, 300, 400, 600, 800, 1200]) {
      await expect(fit).toHaveText(`${scale}%`)
      const error = await grid.evaluate(path => {
        const svg = (path as SVGPathElement).ownerSVGElement!
        const matrix = svg.getScreenCTM()!
        const page = svg.viewBox.baseVal
        const image = svg.querySelector('image')!.getBoundingClientRect()
        const start = new DOMPoint(0, 0).matrixTransform(matrix)
        const end = new DOMPoint(page.width, page.height).matrixTransform(matrix)
        return Math.max(Math.abs(start.x - image.left), Math.abs(start.y - image.top),
          Math.abs(end.x - image.right), Math.abs(end.y - image.bottom))
      })
      expect(error, `${scale}%`).toBeLessThan(.1)
      await clickHex(scale === 100 ? '34:41' : '34:42')
      if (scale < 1200) await zoom.click()
    }
    const coordinate = dialog.getByLabel('Coordenada', { exact: true })
    const locate = dialog.getByRole('button', { name: 'Localizar hexágono' })
    for (const address of ['01:01', '02:81', '36:30', '63:80', '64:01', '64:81']) {
      await coordinate.fill(address)
      await locate.click()
      await expect(selected).toHaveAttribute('data-hex', address)
      const current = readIcemarkHex(address)!
      const neighbor = { ...current, row: current.row === 1 ? 2 : current.row - 1 }
      await clickHex(icemarkHexLabel(neighbor))
    }
    const frame = (await mapViewport.boundingBox())!
    const before = await mapViewport.evaluate(node => ({ left: node.scrollLeft, top: node.scrollTop }))
    const selectedBefore = await selected.getAttribute('data-hex')
    await page.mouse.move(frame.x + frame.width / 2, frame.y + frame.height / 2)
    await page.mouse.down()
    await page.mouse.move(frame.x + frame.width / 2 + 60, frame.y + frame.height / 2 + 40, { steps: 6 })
    await page.mouse.up()
    await expect.poll(() => mapViewport.evaluate(node => ({ left: node.scrollLeft, top: node.scrollTop })))
      .toEqual({ left: before.left - 60, top: before.top - 40 })
    await expect(selected).toHaveAttribute('data-hex', selectedBefore!)
    await page.mouse.down()
    await page.mouse.move(frame.x + frame.width / 2, frame.y + frame.height / 2, { steps: 6 })
    await page.mouse.up()
    await expect.poll(() => mapViewport.evaluate(node => ({ left: node.scrollLeft, top: node.scrollTop }))).toEqual(before)
    await dialog.getByRole('checkbox', { name: 'Mostrar mapa original' }).uncheck()
    await expect(image).toBeHidden()
    await expect(grid).toBeVisible()
    await expect(grid).toHaveAttribute('vector-effect', 'non-scaling-stroke')
    await dialog.getByRole('checkbox', { name: 'Mostrar grade de hexágonos' }).uncheck()
    await expect(grid).toHaveCount(0)
    await dialog.getByRole('checkbox', { name: 'Mostrar mapa original' }).check()
    await dialog.getByRole('checkbox', { name: 'Mostrar grade de hexágonos' }).check()
    await expect(image).toBeVisible()
    await expect(grid).toBeVisible()
    await fit.click()
    await assertFits()
  })
}

test.describe('mapa de Icemark com toque', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 })

  test('seleciona por toque e destaca os seis vizinhos no lugar correto', async ({ page }) => {
    const dialog = await openMap(page)
    const address = { column: 36, row: 30 }
    const canvas = dialog.locator('.solo-icemark-canvas')
    const coordinate = dialog.getByLabel('Coordenada', { exact: true })
    const zoom = dialog.getByRole('button', { name: 'Aumentar zoom' })
    for (let step = 0; step < 4; step++) await zoom.tap()
    await coordinate.fill(icemarkHexLabel(address))
    await dialog.getByRole('button', { name: 'Localizar hexágono' }).tap()
    const tap = async (hex: typeof address) => {
      await dialog.locator('.solo-map-viewport').scrollIntoViewIfNeeded()
      const { x, y } = icemarkCenter(hex)
      const frame = (await canvas.boundingBox())!
      await page.touchscreen.tap(frame.x + frame.width * x / icemarkPageSize.width, frame.y + frame.height * y / icemarkPageSize.height)
    }
    await tap({ column: 36, row: 29 })
    await expect(coordinate).toHaveValue('36:29')
    await dialog.getByRole('checkbox', { name: 'Destacar vizinhos' }).check()
    const marks = dialog.locator('.solo-icemark-hex[data-hex]:not([data-selected]):not(.solo-icemark-effect)')
    await expect(marks).toHaveCount(6)
    await expect(marks.filter({ visible: true })).toHaveCount(6)
    await tap(address)
    await expect(coordinate).toHaveValue('36:30')
  })
})

test('registra evidências da grade calibrada em toda a página e em detalhe', async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 1440, height: 980 })
  const dialog = await openMap(page)
  const viewport = dialog.locator('.solo-map-viewport')
  const coordinate = dialog.getByLabel('Coordenada', { exact: true })
  const zoom = dialog.getByRole('button', { name: 'Aumentar zoom' })
  await dialog.getByRole('checkbox', { name: 'Calibração da grade' }).check()
  await expect(dialog.locator('[data-calibration-hex]')).toHaveCount(5152)
  await expect(dialog.locator('[data-grid-origin]')).toBeAttached()
  await viewport.screenshot({ path: testInfo.outputPath('01-full-page-100.png') })
  for (let step = 0; step < 6; step++) await zoom.click()
  for (const [region, address] of [
    ['center', '32:41'], ['northwest', '01:01'], ['north', '32:01'], ['northeast', '64:01'], ['east', '64:40'],
    ['southeast', '64:81'], ['south', '32:81'], ['southwest', '01:80'], ['west', '01:40'],
  ]) {
    await coordinate.fill(address!)
    await dialog.getByRole('button', { name: 'Localizar hexágono' }).click()
    await expect(dialog.locator('.solo-icemark-hex[data-selected]')).toHaveAttribute('data-hex', address!)
    await viewport.screenshot({ path: testInfo.outputPath(`02-${region}-1200.png`) })
  }
  await page.setViewportSize({ width: 390, height: 844 })
  await coordinate.fill('36:30')
  await dialog.getByRole('button', { name: 'Localizar hexágono' }).click()
  await viewport.screenshot({ path: testInfo.outputPath('03-mobile-1200.png') })
})
