import { readFile, writeFile } from 'node:fs/promises'
import { performance } from 'node:perf_hooks'

const [, , target, output] = process.argv
if (!target || !output) throw new Error('Usage: node docs/migration/measure-api.mjs LOCAL_URL OUTPUT_FILE')
const origin = new URL(target)
if (!['127.0.0.1', 'localhost', '[::1]'].includes(origin.hostname)) {
  throw new Error('Run the load profile against an isolated local server.')
}
const example = JSON.parse(await readFile(new URL('../example-hazel.json', import.meta.url), 'utf8'))
const routes = ['/rules/search?q=forca&limit=20', '/rules/creatures?hdMin=2&hdMax=4', '/rules/classes', '/rules/spells?lang=en', '/characters/derive']
const reads = 20

async function request(index, decisions) {
  const operation = routes[index % routes.length]
  const now = performance.now()
  try {
    const path = new URL('/api/v1' + operation, origin)
    const result = await fetch(path, operation.startsWith('/characters') ? {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ estado: decisions }),
    } : {})
    await result.arrayBuffer()
    return { operation, status: result.status, ms: performance.now() - now }
  } catch {
    return { operation, status: 0, ms: performance.now() - now }
  }
}

const { readCharacterBackup } = await import('@vagabond/domain/backup')
const validated = readCharacterBackup(JSON.stringify(example))
if (!('backup' in validated)) throw new Error('The performance fixture could not be decoded.')
const { state } = validated.backup

for (let index = 0; index < routes.length; index++) {
  const warmup = await request(index, state)
  if (warmup.status !== 200) throw new Error('Warm-up failed: ' + JSON.stringify(warmup))
}
const data = []
for (const users of [1, 5, 10, 21, 32]) {
  const start = performance.now()
  const samples = (await Promise.all(Array.from({ length: users }, async (_, user) => {
    const results = []
    for (let index = 0; index < reads; index++) results.push(await request(user + index, state))
    return results
  }))).flat()
  const times = samples.map(({ ms }) => ms).sort((a, b) => a - b)
  const quantile = (p) => Math.round(times[Math.ceil(times.length * p) - 1] * 100) / 100
  data.push({
    users, requests: samples.length, elapsedMs: Math.round(performance.now() - start), p50Ms: quantile(.50), p95Ms: quantile(.95),
    errors: samples.filter(({ status }) => status !== 200),
  })
}
await writeFile(output, JSON.stringify(data, null, 2) + '\n')
console.log(JSON.stringify(data))
