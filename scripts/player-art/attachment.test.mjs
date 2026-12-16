import test from 'node:test'
import { strict as assert } from 'node:assert'
import { readFileSync as read } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { root, ancestryIds, sha } from './archive.mjs'
process.chdir(root)
const { api, render } = await import('../sprite-render.mjs')
const json = file => JSON.parse(read(file))
for (const id of ancestryIds) {
  const change = 'docs/sprite-studies/production/additions/'+id+'/sleeve-cases.json'
  const shifts = Object.entries(api.stances[id].carry ?? {}).filter(([,v])=>v.length===4).map(([k])=>k)
  if (!shifts.length) continue
  test('local sleeve changes • '+id, () => {
    const file = 'docs/registration/cases/'+id+'.json'
    const inputs = JSON.parse(gunzipSync(read(file+'.gz')))
    const old = json(change)
    assert.equal(old.inputSha256,sha(JSON.stringify(inputs)))
    assert.equal(old.inputSha256,json(file).inputSha256)
    const seen=new Set()
    for (const [k,digests] of Object.entries(old.selection))
      for (const [i,before] of Object.entries(digests)) {
        const p=inputs[k][i]
        assert.ok(id === 'centaur' ? p.both || p.left : p.both && shifts.includes(p.right))
        seen.add(p.right)
        const now = sha(Buffer.concat([Buffer.from(render(p).buffer),Buffer.from(render(p,true).buffer)])).slice(0,20)
        assert.notEqual(before,now)
        assert.equal(json(file).selection[k][i],now)
      }
    assert.ok(seen.size>0)
  })
}


// Preserve the near item's silhouette when a loose ear or curl falls
// behind the arm. These counts come from the delivered metal swatches.
for (const [ancestry, gender, hair, outfit, right, both, pixels] of [
  ['lepus', 'feminine', 'velvetLoop', 'heavy-armor', 'spear', false, 94],
  ['lepus', 'masculine', 'lopEars', 'heavy-armor', 'spear', true, 82],
  ['acid-kindled', 'feminine', 'swirl', 'robe', 'sword', false, 120],
]) {
  test('visible prop beside ' + hair, () => {
    const base = { ancestry, gender }
    const appearance = { ...api.catalog(base).defaults, hair, outfit }
    for (const east of [false, true]) {
      let layer, index, visible = 0
      render({ ...base, appearance, right, both }, east, {
        layer: value => { layer = value },
        index: value => { index = value },
        pixel() {
          if (layer === 'equipment' && index >= 22 && index <= 24) visible++
        },
      })
      assert.equal(visible, pixels)
    }
  })
}

