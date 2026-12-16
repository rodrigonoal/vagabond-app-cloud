// Optional paired release gate for environment-review.mjs. Run inside
// the offline page so neither renderer can fall back to remote art.
export async function inspectPair({ name, seed, wide, lights }) {
  const frame = () => new Promise(requestAnimationFrame)
  const main = document.querySelector('body > main')
  if (wide) {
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
    const shadows = all('[data-cast]').map((e) => [e.dataset.cast, e.dataset.from, e.getAttribute('transform')])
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
    return { sources, shadows, panes, contacts, film: film && hash(film), surroundings, art }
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
