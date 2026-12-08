import type { Text } from './catalog'
import { icemarkDistance, readIcemarkHex } from './icemark-geometry'

export const tunnelClearanceTitle: Text = ['Desimpedir os túneis de Icemark', 'Clear the Icemark tunnels']
export const tunnelMissionTitle: Text = ['Explorar os túneis de Icemark', 'Explore the Icemark tunnels']

// Connections and days from Icemark pp. 192–195, with the published coordinate for each gate.
export const tunnelGates = [
  ['59:47', 'Carelarg'], ['13:18', 'Carorthium'], ['40:37', 'Firium'], ['29:05', 'Glaruk'],
  ['05:44', 'Gligrorn'], ['20:08', 'Imaresh'], ['13:75', 'Imgelane'], ['05:52', 'Imorad'],
  ['54:73', 'Lorildrium'], ['05:69', 'Lorinim'], ['42:17', 'Lorormiel'], ['54:38', 'Lororthim'],
  ['52:60', 'Maligreon'], ['41:69', 'Malildrium'], ['17:56', 'Malorthia'], ['05:73', 'Moridriel'],
  ['37:26', 'Morinium'], ['20:69', 'Morinorn'], ['50:54', 'Morormun'], ['57:57', 'Sinil'],
  ['39:05', 'Talangrium'], ['51:43', 'Thangriel'], ['59:35', 'Thangril'], ['18:75', 'Torenay'],
  ['63:28', 'Ulfigrorn'], ['39:76', 'Ushangreon'], ['57:06', 'Ushigrim'], ['22:61', 'Ushortharg'],
  ['64:24', 'Ushorthium'], ['06:76', 'Varenorn'], ['18:33', 'Varulane'], ['54:20', 'Zarenorn'],
] as const

type Gate = typeof tunnelGates[number][0]
const idFor = (gate: Gate) => 'hex-' + gate.replace(':', '-')
const segments: readonly (readonly [Gate, Gate, number, number?])[] = [
  ['59:47', '54:38', 4], ['59:47', '51:43', 3], ['59:47', '52:60', 4],
  ['13:18', '20:08', 4], ['13:18', '18:33', 5],
  ['40:37', '18:33', 5], ['40:37', '37:26', 4], ['40:37', '50:54', 5], ['40:37', '51:43', 4],
  ['29:05', '39:05', 3], ['29:05', '20:08', 3], ['05:44', '05:52', 3], ['05:44', '18:33', 5],
  ['13:75', '18:75', 2], ['05:52', '17:56', 4],
  ['54:73', '39:76', 4], ['54:73', '41:69', 4], ['54:73', '57:57', 5],
  ['05:69', '05:73', 2], ['05:69', '20:69', 4],
  ['42:17', '37:26', 4], ['42:17', '54:20', 4], ['42:17', '39:05', 4], ['54:38', '59:35', 2],
  ['52:60', '41:69', 4], ['52:60', '57:57', 2], ['41:69', '20:69', 5],
  ['17:56', '22:61', 2, 4], ['05:73', '06:76', 1], ['20:69', '22:61', 3],
  ['39:05', '57:06', 4], ['18:75', '39:76', 5], ['63:28', '64:24', 2], ['64:24', '54:20', 4],
]

export function tunnelRoutes(from?: string) {
  return segments.flatMap(([a, b, days, returnDays]) => from === idFor(a) ? [{ exit: idFor(b), days }]
    : from === idFor(b) ? [{ exit: idFor(a), days: returnDays ?? days }] : [])
}

export function nearestTunnelGate(site?: string) {
  const origin = site && readIcemarkHex(site.slice(4).replace('-', ':'))
  if (!origin) return
  const distance = (gate: Gate) => icemarkDistance(origin, readIcemarkHex(gate)!)
  const [gate] = [...tunnelGates].sort(([a], [b]) => distance(a) - distance(b) || a.localeCompare(b))[0]!
  return idFor(gate)
}

export type TunnelTransit = {
  entrance: string
  exit: string
  shifts: number
  progress: number
  returning?: true
  campDue?: true
  shelter?: true
  delay?: number
  evaded?: number
}

export function tunnelExit(transit: TunnelTransit) {
  if (transit.campDue || transit.delay) return
  return transit.returning ? transit.progress === 0 ? transit.entrance : undefined
    : transit.progress === transit.shifts ? transit.exit : undefined
}
