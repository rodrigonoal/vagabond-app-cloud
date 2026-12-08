import type { Text } from './catalog'
import { secretEventNumber } from './icemark-secret-events'

type Trap = { name: Text; target?: 'disarmer' | 'company'; effect: 'poison' | 'damage' | 'net' | 'alarm'; save?: true }

// Icemark T48, pp. 519–520. Reflex and Sickened are the native Vagabond adaptations.
const traps: readonly Trap[] = [
  { name: ['Agulha envenenada', 'Poisoned needle'], target: 'disarmer', effect: 'poison' },
  { name: ['Dardos envenenados', 'Poisoned darts'], target: 'company', effect: 'poison', save: true },
  { name: ['Estátua que cospe fogo', 'Fire-spitting statue'], target: 'disarmer', effect: 'damage' },
  { name: ['Rede em queda', 'Falling net'], effect: 'net' },
  { name: ['Teto desabando', 'Collapsing ceiling'], target: 'company', effect: 'damage', save: true },
  { name: ['Fosso oculto', 'Pitfall'], target: 'disarmer', effect: 'damage', save: true },
  { name: ['Lâmina oscilante', 'Swinging blade'], target: 'company', effect: 'damage', save: true },
  { name: ['Gás venenoso', 'Poison gas'], target: 'disarmer', effect: 'poison' },
  { name: ['Laço de aço', 'Crippling snare'], target: 'disarmer', effect: 'damage' },
  { name: ['Sino de alarme', 'Alarm bell'], effect: 'alarm' },
]

export const isSecretTrap = (faces?: readonly number[]) => secretEventNumber(faces) === 10
export const dungeonTrap = (face?: number) => face === undefined ? undefined : traps[face - 1]
