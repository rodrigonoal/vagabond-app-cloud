import { api } from './sprite-render.mjs'
const layers = { body: 1, head: 2, eye: 3, beard: 4, detail: 5, equipment: 6, sleeve: 7 }
export function audit(p) {
  const width = api.nativeSize(p)
  const inset = (width - 96) / 2
  const gliding = p.ancestry === 'harpy' && !p.left && !p.right
  const carried = p.both && p.right && api.stances?.[p.ancestry]?.beside?.includes(p.right)
  const errors = new Set(),
    top = new Uint8Array(width * api.portraitHeight),
    hands = new Set(),
    skin = new Uint8Array(width * api.portraitHeight)
  // Pale inner-ear pixels have fixed swatches separate from the fur dye.
  const innerEar = p.ancestry === 'lepus' && p.appearance.detail === 'spots' ? new Set() : undefined
  const eye = [],
    fangs = [],
    marks = [],
    beard = [],
    grips = []
  let pose,
    layer,
    index,
    contact = 0,
    overlap = 0
  // A dwarf beard belongs to the head plate. Measure dyed pixels at
  // the painted mouth and cheek boundary instead of a separate layer.
  const integral = p.ancestry === 'dwarf' && p.appearance.beard !== 'none'
  const observer = {
    layer(name) {
      layer = layers[name]
      index = -1
    },
    index(value) {
      index = value
    },
    pose(data) {
      pose = data
    },
    grips(points) {
      for (const [x, y] of points) {
        let onHandle = 0
        for (let i = Math.round(x) - 3; i <= x + 3; i++)
          for (let j = Math.round(y) - 3; j <= y + 3; j++)
            if (top[(j + api.headroom) * width + i + inset] === 6) onHandle++
        if (onHandle < 3) errors.add('detached grip')
        grips.push([x, y])
      }
    },
    pixel(x, y, color) {
      if (x < -inset || y < -api.headroom || x >= width - inset || y >= 96) {
        errors.add('clip ' + layer)
        return
      }
      const n = (y + api.headroom) * width + x + inset
      if (p.ancestry === 'centaur' || p.ancestry === 'harpy') {
        if (layer === 1 && index >= 55 && index <= 57) {
          if (p.ancestry === 'harpy' && !carried && (p.both || (p.left && p.right))) errors.add('resting hand under grip')
          hands.add(n)
        }
        if (layer === 2 && hands.has(n)) errors.add('hair over hand')
      }
      if (layer === 2) {
        if (top[n] === 1 && Math.abs(x - pose.neck[0]) < 9) overlap++
        if (index === 54) eye.push(n)
        if (p.ancestry === 'fiend' && index === 20) fangs.push(n)
        if (
          integral &&
          index >= 58 &&
          index <= 61 &&
          Math.abs(x - pose.face.mouthX) < 12 &&
          y >= pose.face.mouthY - 2
        ) {
          beard.push(n)
        }
        if (index >= 55 && index <= 57) skin[n] = 1
        if (innerEar && (index === 7 || index === 8 || index === 12)) {
          // The two hanging ear panels lie below the eyes on this cut.
          // Keep the muzzle and clothing out of both source windows.
          const u = x - pose.face.left, v = y - pose.face.top
          const ear = p.appearance.hair === 'lopEars'
            ? v >= 32 && v < 50 && ((u >= 7 && u <= 13) || (u >= 47 && u <= 54))
            : y < pose.face.eyeY
          if (ear) innerEar.add(n)
        }
      }
      // Hair tips can fall behind gear. The visible mouth and nose cannot.
      if (layer >= layers.equipment && top[n] >= layers.head && top[n] <= layers.detail) {
        const f = pose.face
        if ((Math.abs(x - f.mouthX) <= 3 && Math.abs(y - f.mouthY) <= 1) ||
            (Math.abs(x - f.noseX) <= 1 && Math.abs(y - f.noseY) <= 1))
          errors.add('equipment over expression')
      }
      if (layer === 3 && color !== '#10152f') {
        if (!skin[n]) errors.add('eye outside face')
        eye.push(n)
      }
      if (layer === 4) {
        if (eye.includes(n)) errors.add('beard over iris')
        if (top[n] === 2 || top[n] === 5) contact++
        beard.push(n)
      }
      if (layer === 5) {
        if (innerEar) {
          if (!innerEar.has(n) || top[n] !== layers.head) errors.add('pattern outside inner ear')
        } else if (
          ['paint', 'spots', 'scar', 'freckles'].includes(p.appearance.detail) &&
          (!skin[n] || top[n] === 3)
        )
          errors.add('mark outside skin')
        marks.push(n)
      }
      top[n] = layer
    },
  }
  function finish() {
    if (!pose) throw Error('Missing registration')
    const { face: f, reach, near, far, neck, foot } = pose
    if (
      !Object.values(f).every(Number.isFinite) ||
      f.left >= f.eyeX ||
      f.eyeX >= f.right ||
      f.eyeY >= f.chin ||
      f.eyeY <= f.top ||
      f.noseY > f.chin ||
      f.mouthY > f.chin ||
      f.noseX < f.left ||
      f.noseX > f.right ||
      near.x >= neck[0] ||
      far.x <= neck[0] ||
      near.y > foot ||
      far.y > foot
    )
      errors.add('invalid anchor')
    if (
      ![...neck, ...Object.values(near), ...Object.values(far), foot, reach].every(Number.isFinite) ||
      near.sy >= near.y ||
      // The banked wing reaches above the shoulder. Its wrist still
      // sits at the outer end of the forearm, above the near hand.
      (gliding ? far.y >= near.y || far.x <= far.sx || far.y < far.sy - 6 : far.sy >= far.y) ||
      f.noseY > f.mouthY ||
      f.cheekX < f.left ||
      f.cheekX > f.right ||
      f.cheekY > f.chin
    )
      errors.add('invalid joint')
    if (
      reach > 1.1 ||
      reach < 0.75 ||
      f.jaw > 1.4 * (f.right - f.left) ||
      f.H > 70 + api.headroom ||
      f.w > 85
    )
      errors.add('scale')
    if (overlap < 4) errors.add('neck gap')
    if (fangs.length && beard.length) {
      // The short cuts leave the whole fang exposed. The other two
      // include the lip and must cover it without any stray ivory pixels.
      const covered = ['full', 'moustache'].includes(p.appearance.beard)
      if (fangs.some((n) => beard.includes(n) !== covered)) errors.add('partial fang')
    }
    const hidden = api.concealed[p.ancestry]?.[Number(p.gender === 'feminine')].includes(p.appearance.hair)
    if (hidden && eye.length) errors.add('iris over fringe')
    // The short fringe already covers the other eye. Every exposed iris
    // pixel must be under the actual patch and never under equipment.
    const singlePatch = p.ancestry === 'spark-kindled' && p.gender === 'masculine' &&
      p.appearance.hair === 'crop' && p.appearance.detail === 'eyepatch'
    if (singlePatch && (!eye.length || eye.some((n) => top[n] !== layers.detail))) errors.add('uncovered iris')
    if (!singlePatch && !hidden && !eye.some((n) => top[n] === 2 || top[n] === 3)) errors.add('eye occluded')
    if (eye.some((n) => top[n] >= 6)) errors.add('prop over eye')
    if (p.appearance.detail !== 'plain' && marks.filter((n) => top[n] === 5).length < 3)
      errors.add('hidden ' + p.appearance.detail)
    if (integral) {
      // The heavy ink border between nose and moustache can be 3 pixels thick.
      for (const n of beard) for (let d = 1; d <= 5; d++) if (skin[n - width * d]) contact++
    }
    if (p.appearance.beard !== 'none' && (!contact || !beard.some((n) => top[n] === (integral ? 2 : 4))))
      errors.add('beard detached')
    if (
      p.appearance.beard === 'moustache' &&
      !beard.some(
        (n) =>
          Math.abs((n % width) - inset - f.mouthX) < 4 && Math.abs(Math.floor(n / width) - api.headroom - f.mouthY) <= 2
      )
    )
      errors.add('mouth gap')
    // A resting Brawl hand is already painted into the garment.
    const held = [p.right,p.left].filter(item=>item && item!=='fist').length
    if (grips.length !== (carried ? 1 : p.both && p.right!=='fist' ? 2 : held)) errors.add('unsupported grip')
    const expected = { ...api.catalog(p).defaults, ...p.appearance }
    // Frozen portraits without a trim selection must still reproduce their original pigments.
    if ('outfit' in p.appearance && !('trimColor' in p.appearance)) delete expected.trimColor
    if (JSON.stringify(api.normalizeAppearance(p)) !== JSON.stringify(expected)) errors.add('unsupported option')
    return errors
  }
  return { observer, finish }
}
