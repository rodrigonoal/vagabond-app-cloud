// Record the actual source indices, contacts and visible pixels during composition.
// No snapshots of the renderer's private state or browser antialiasing are needed.
export function checkAppearance(api, id, loadouts) {
  const { bodies, concealed, miniature, catalog, randomAppearance } = api
  let count = 0
  const issues = new Map()
  const layers = { body: 1, head: 2, eye: 3, beard: 4, detail: 5, equipment: 6, sleeve: 7 }
  const seen = new Uint8Array(96 * api.portraitHeight),
    face = new Uint8Array(96 * api.portraitHeight)
  const paint = Array(96 * api.portraitHeight),
    roles = Array(96 * api.portraitHeight)
  const iris = [],
    mark = [],
    whiskers = []
  let pose
  let record = false,
    layer,
    index,
    overlap,
    neck,
    clipped,
    bounds,
    skinCount,
    dyeCount,
    clothCount
  function box(x, y, w, h, color) {
    const n = (y + api.headroom) * 96 + x
    if (x < 0 || y < -api.headroom || x >= 96 || y >= 96) {
      clipped = layer
      return
    }
    if (layer === 1 && index >= 50 && index <= 53) clothCount++
    if (layer === 2) {
      if (seen[n] === 1) {
        overlap++
        if (Math.abs(x - neck) <= 7) bounds++
      }
      face[n] = index + 1
      if (index === 54) iris.push(n)
      if (index >= 55 && index <= 57) skinCount++
      if (index >= 58 && index <= 61) dyeCount++
    }
    if (layer === 3 && color !== api.ink && color !== '#10152f') iris.push(n)
    if (layer === 4) whiskers.push(n)
    if (layer === 5) mark.push(n)
    if (record) {
      paint[n] = color
      roles[n] =
        layer === 3
          ? color === '#10152f'
            ? null
            : 'eyes'
          : index >= 50 && index <= 53
            ? 'fabric'
            : index === 54
              ? 'eyes'
              : (index >= 55 && index <= 57) || ((id === 'kobold' || id === 'fiend') && index >= 62 && index <= 64)
                ? 'skin'
                : index >= 58 && index <= 61 && !(id === 'flame-kindled' && index === 61)
                  ? 'dye'
                  : null
    }
    seen[n] = layer
  }
  const brush = {
    pose(value) {
      pose = value
    },
    layer(name) {
      layer = layers[name]
      index = -1
    },
    index(i) {
      index = i
    },
    ...api.pixels({ canvas: { width: 96, height: api.portraitHeight } }, (x, y, color) =>
      box(x, y, 1, 1, color)
    ),
  }
  for (const gender of ['masculine', 'feminine']) {
    const p = { ancestry: id, gender }
    const { options: o, defaults } = catalog(p)
    const sex = gender === 'feminine' ? 1 : 0
    neck = bodies[id][sex][2]
    function check(appearance, gear) {
      const head = sex * 4 + o.hair.indexOf(appearance.hair)

      seen.fill(0)
      face.fill(0)
      iris.length = mark.length = whiskers.length = 0
      bounds = overlap = clipped = skinCount = dyeCount = clothCount = 0
      miniature(brush, { ...p, appearance, ...gear })
      const { x, bottom: y, w, H: h, eyeX: ex, eyeY: ey, beardX: jx, chin: jy } = pose.face
      count++
      function flag(reason) {
        const key = head + ' ' + reason
        if (!issues.has(key))
          issues.set(key, [
            0,
            appearance.outfit,
            appearance.beard,
            appearance.detail,
            loadouts.includes(gear) ? loadouts.indexOf(gear) : gear.right,
          ])
        issues.get(key)[0]++
      }
      if (clipped) flag('clipped layer ' + clipped)
      if (overlap < 8 || bounds < 4) flag('neck gap')
      if (y - h < -api.headroom || x - w / 2 < 0 || x + w / 2 > 96 || Math.abs(jx - neck) > 15)
        flag('head bounds')
      if (skinCount < 12) flag('missing skin')
      if (!clothCount) flag('missing fabric')
      if (o.dye.length > 1 && appearance.hair !== 'bare' && !dyeCount) flag('missing hair')
      const hidden = concealed[id]?.[sex].includes(appearance.hair)
      if (hidden && iris.length) flag('eye over fringe')
      if (!hidden && !iris.some((n) => seen[n] === 2)) flag('hidden eye')
      if (
        iris.some(
          (n) => Math.abs((n % 96) - ex) > 23 || Math.abs(Math.floor(n / 96) - api.headroom - ey) > 10
        )
      )
        flag('stray iris')
      if (appearance.beard !== 'none') {
        if (!whiskers.some((n) => face[n]) || !whiskers.some((n) => seen[n] === 4)) flag('beard detached')
        if (
          whiskers.some(
            (n) =>
              n - api.headroom * 96 <
                96 * (appearance.beard === 'moustache' ? pose.face.noseY - 3 : ey + 1) ||
              n >= 96 * (82 + api.headroom) ||
              Math.abs((n % 96) - jx) > 23
          )
        )
          flag('beard bounds')
      }
      if (appearance.detail !== 'plain') {
        if (!mark.some((n) => seen[n] === 5)) flag('mark hidden')
        if (appearance.detail !== 'sparks' && !mark.some((n) => face[n])) flag('mark detached')
      }
    }
    // Probe one channel at a time against the visible indexed mask, including
    // layers with fixed pigments (armor, buckles, equipment and ornaments).
    for (const [i, hair] of o.hair.entries()) {
      const look = { ...defaults, hair, outfit: o.outfit[i], beard: o.beard[(i + 1) % o.beard.length] }
      for (const gear of [loadouts[0], loadouts[4]]) {
        record = true
        paint.fill(null)
        roles.fill(null)
        check(look, gear)
        const before = paint.slice(),
          mask = roles.slice()
        for (const field of ['skin', 'eyes', 'fabric', 'dye']) {
          const next = o[field].find((x) => x !== look[field])
          if (!next) continue
          paint.fill(null)
          check({ ...look, [field]: next }, gear)
          for (let n = 0; n < paint.length; n++) {
            if (before[n] !== paint[n] && mask[n] !== field)
              throw Error(
                id +
                  ' ' +
                  hair +
                  ' ' +
                  field +
                  ' leak at ' +
                  (n % 96) +
                  ',' +
                  (Math.floor(n / 96) - api.headroom)
              )
          }
          if (field === 'eyes' && concealed[id]?.[sex].includes(hair)) {
            if (paint.some((v, n) => v !== before[n])) throw Error(id + ' iris over fringe')
          } else if (!(field === 'dye' && hair === 'bare') && !paint.some((v, n) => v !== before[n]))
            throw Error(id + ' ' + hair + ' inactive ' + field)
        }
        record = false
      }
    }
    check(defaults, loadouts[0])
    let step = 0
    for (const hair of o.hair)
      for (const outfit of o.outfit)
        for (const beard of o.beard)
          for (const detail of o.detail) {
            for (const gear of loadouts) {
              const look = { hair, outfit, beard, detail }
              for (const field of ['skin', 'dye', 'eyes', 'fabric'])
                look[field] = o[field][step % o[field].length]
              check(look, gear)
              step++
            }
          }
    const props =
      'sword knife axe hammer staff spear shield club crossbow gun fist bow focus instrument bottle whip sling'.split(
        ' '
      )
    for (const [i, hair] of o.hair.entries()) {
      const look = { ...defaults, hair, outfit: o.outfit[i] }
      for (const item of props) {
        check(look, { right: item, left: item })
        if (['sword', 'club', 'spear', 'hammer', 'crossbow', 'gun', 'axe', 'staff', 'bow'].includes(item))
          check(look, { right: item, both: true })
      }
    }
    for (let i = 0; i < 64; i++) check(randomAppearance(p, 87 + i), loadouts[Math.floor(i / 8)])
  }
  console.log(id, count, issues.size ? Object.fromEntries(issues) : 'ok')
  return issues.size
}
