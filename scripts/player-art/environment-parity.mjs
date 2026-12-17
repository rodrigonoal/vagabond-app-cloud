// Optional paired release gate for environment-review.mjs. Run inside
// the offline page so neither renderer can fall back to remote art.
export async function inspectPair({ name, seed, wide, lights, zoom }) {
  const frame = () => new Promise(requestAnimationFrame)
  const main = document.querySelector('body > main')
  if (zoom) {
    const viewport = main.querySelector('.gm-map-scroll')
    const box = viewport.getBoundingClientRect()
    main.querySelector('.gm-map-zoom-level').click()
    await frame()
    await frame()
    let current = parseInt(main.querySelector('.gm-map-zoom-level output').textContent) / 100
    for (let i = 0; i < 22 && Math.abs(zoom - current) > 0.0005; i++) {
      const steps = Math.max(-1, Math.min(1, Math.log(current / zoom) / Math.log(1.15)))
      viewport.dispatchEvent(
        new WheelEvent('wheel', {
          deltaY: steps * 100,
          clientX: box.left + box.width / 2,
          clientY: box.top + box.height / 2,
          cancelable: true,
        }),
      )
      await frame()
      current = parseInt(main.querySelector('.gm-map-zoom-level output').textContent) / 100
      await frame()
    }
    const label = main.querySelector('.gm-map-zoom-level output').textContent
    if (parseInt(label) !== Math.round(zoom * 100)) throw Error('Zoom ' + label + ' does not match ' + zoom)
    window.publish(zoom)
  } else if (wide) {
    for (let i = 0; i < 2; i++) {
      main.querySelector('[aria-label="Diminuir zoom"]').click()
      await frame()
    }
    window.publish(0.72)
  } else window.publish(1)
  await frame()
  const grids = [main, document.querySelector('body > aside.gm-presentation')].map((e) => e.querySelector('.gm-grid'))
  const assert = (ok, message) => {
    if (!ok) throw Error([name, seed, wide ? 'wide' : 'fit', message].join(' '))
  }
  await Promise.all(grids.flatMap((g) => Array.from(g.querySelectorAll('img'), (im) => im.decode())))
  await frame()
  await frame()
  for (
    let frames = 0;
    grids.some(
      (g) =>
        g.querySelector('span.pixel-sprite, .gm-cutaway:not([data-painted="true"])') ||
        [...g.querySelectorAll('canvas[data-miniature]')].some(
          (c) =>
            !c
              .getContext('2d')
              .getImageData(0, 0, c.width, c.height)
              .data.some((a, i) => i % 4 === 3 && a),
        ),
    );
    frames++
  ) {
    assert(frames < 240, 'unpainted miniature or terrain')
    await frame()
  }
  const inspect = (g) => {
    const all = (s) => [...g.querySelectorAll(s)]
    assert(g.hasAttribute('data-diorama'), 'missing diorama')
    const film = g.querySelector('canvas.gm-light-falloff')
    const hash = (c) => {
      const a = c.getContext('2d').getImageData(0, 0, c.width, c.height).data
      let h = 2166136261
      for (let i = 0; i < a.length; i++) h = Math.imul(h ^ a[i], 16777619)
      return h
    }
    const sources = all('[data-emitter]').map((e) => [e.dataset.emitter, e.dataset.radius, e.dataset.cells])
    assert(sources.length === lights, 'missing emitters ' + sources.length + '/' + lights)
    const shadows = all('[data-cast],[data-daylight-cast]').map((e) => [
      e.dataset.cast ?? e.dataset.daylightCast,
      e.dataset.from,
      e.getAttribute('transform'),
    ])
    const panes = all('[data-mask]').map((e) => [e.dataset.mask, e.dataset.emission, hash(e)])
    const surroundings = all('.gm-surroundings image').map((e) =>
      ['href', 'x', 'y', 'transform'].map((k) => e.getAttribute(k)).join('/'),
    )
    assert(new Set(surroundings).size === surroundings.length, 'duplicate extension')
    const art = all('img, image, [style*="environment/"]')
      .flatMap((e) => {
        const src = e.getAttribute('src') || e.getAttribute('href') || e.getAttribute('style')
        return Array.from((src ?? '').matchAll(/environment\/([\w-]+)\.png/g), (m) => m[1])
      })
      .sort()
    const contacts = all('.gm-prop-contact').map((e) => [e.dataset.base, e.style.width, e.style.left, e.style.top])
    for (const el of all('.gm-prop-contact,.gm-prop-art,.gm-ground-detail')) {
      const box = el.getBoundingClientRect()
      assert(box.width > 0 && box.height > 0, 'empty ' + el.className)
    }
    const cuts = all('canvas.gm-cutaway').map(hash)
    const actors = all('canvas[data-miniature]').map(hash).sort()
    const materials = all('[data-receiver]').map((e) => e.dataset.receiver)
    return { cuts, actors, materials, sources, shadows, panes, contacts, film: film && hash(film), surroundings, art }
  }
  const [desk, pub] = grids.map(inspect)
  for (const k of Object.keys(desk)) {
    assert(
      JSON.stringify(desk[k]) === JSON.stringify(pub[k]),
      k +
        ' differs ' +
        [desk[k], pub[k]].map((a, j) =>
          Array.isArray(a)
            ? JSON.stringify(a.filter((v, i) => JSON.stringify(v) !== JSON.stringify([pub, desk][j][k][i])).slice(0, 2))
            : a,
        ),
    )
  }
  return {
    width: grids.map((g) => g.offsetWidth),
    art: [...new Set(desk.art)],
    contacts: desk.contacts.length,
    shadows: desk.shadows.length,
    panes: desk.panes.length,
    extensions: desk.surroundings.length,
    film: desk.film,
  }
}
