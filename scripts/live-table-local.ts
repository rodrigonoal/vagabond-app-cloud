
import { demoCampaign, demoPorts, startLiveDatabase } from '../tests/fixtures/live-table'
import { startLiveFrontends } from '../tests/fixtures/live-table-web'

const origins = demoPorts.map((port) => 'http://127.0.0.1:' + port)
const pilot = await startLiveDatabase(origins, undefined, { largeEncounters: true })
let frontends: Awaited<ReturnType<typeof startLiveFrontends>>
try {
  frontends = await startLiveFrontends(demoPorts, pilot.api)
  const rows = ['gm', 'player', 'second'].map((role, index) => ({
    role, url: origins[index] + (role === 'gm' ? '/#gm' : '/#mesa'), ...pilot.credentials[role],
  }))
  console.table(rows)
  console.log('Campanha ' + demoCampaign + '. Abra-a pelo menu Campanhas na nuvem da conta do Mestre.')
  console.log('As contas são locais e temporárias. Use perfis de navegador separados.')
} catch (error) {
  await pilot.close()
  throw error
}

let stopping = false
for (const signal of ['SIGINT', 'SIGTERM'] as const) process.on(signal, () => {
  if (stopping) return
  stopping = true
  void frontends.close().then(() => pilot.close()).then(() => process.exit(0), () => process.exit(1))
})
