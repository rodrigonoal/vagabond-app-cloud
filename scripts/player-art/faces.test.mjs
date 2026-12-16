import test from 'node:test'
import { strict as assert } from 'node:assert'
import { readFileSync as read } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { root, ancestryIds, sha } from './archive.mjs'
import { jewelry } from './tokens.mjs'
process.chdir(root)
const { api } = await import('../sprite-render.mjs')
const json = (file) => JSON.parse(read(file))
test('the hollow hoop is reduced from the illustrated accessory master', () => {
  assert.deepEqual(json('apps/web/src/art/atlas/jewelry.json'), jewelry())
})
for (const id of ancestryIds)
  test('Face registration • ' + id, () => {
    const dir = 'docs/sprite-studies/production/faces/' + id + '/'
    const e = json(dir + 'evidence.json')
    assert.equal(e.id, id)
    assert.ok(e.note)
    for (const name of ['before.png', 'native.png', 'gm.png', 'masculine.png', 'feminine.png'])
      assert.ok(e.images[name])
    for (const [name, digest] of Object.entries(e.images)) {
      const bytes = read(dir + name)
      assert.equal(
        sha(name.endsWith('.json') ? bytes.toString('utf8').replaceAll('\r', '') : bytes),
        digest,
        id + ' ' + name,
      )
    }
    let browser = 0,
      all = 0
    for (const gender of ['masculine', 'feminine']) {
      const { options: o } = api.catalog({ ancestry: id, gender })
      const heads = o.hair.length * o.detail.length
      browser += heads
      all += heads * o.skin.length * o.beard.length * (o.hornShape?.length ?? 1)
    }
    assert.equal(browser, e.browser)
    assert.equal(all, e.samples)
    for (const name of ['native', 'before']) {
      const report = json(dir + name + '.json')
      assert.equal(report.samples, all)
      for (const [key, digest] of Object.entries(report.plates)) assert.equal(e.images[key + '.png'], digest)
    }
    execFileSync(process.execPath, ['scripts/player-art/face-review.mjs', id, '--verify'], {
      env: { ...process.env, ART_REVIEW: 'test-results-art/faces/check' },
    })
  })
