import aura from '../assets/delivery/aura.webp'
import cone from '../assets/delivery/cone.webp'
import cube from '../assets/delivery/cube.webp'
import glyph from '../assets/delivery/glyph.webp'
import imbue from '../assets/delivery/imbue.webp'
import line from '../assets/delivery/line.webp'
import remote from '../assets/delivery/remote.webp'
import sphere from '../assets/delivery/sphere.webp'
import touch from '../assets/delivery/touch.webp'
import type { DeliveryId } from '@vagabond/domain/spell-calculator'
import { useT } from './language'

const diagrams = { aura, cone, cube, glyph, imbue, line, remote, sphere, touch }

// Keep the nine diagrams available if a player opens the guide after going
// offline. Fetch only during play, without eagerly decoding every figure.
export function prepareDeliveryDiagrams() {
  for (const src of Object.values(diagrams)) {
    const image = new Image()
    image.fetchPriority = 'low'
    image.decoding = 'async'
    image.src = src
  }
}

const alternatives = {
  touch: ['O conjurador alcança um alvo adjacente.', 'The caster reaches an adjacent Target.'],
  remote: ['O feitiço alcança um alvo à distância.', 'The Spell reaches a distant Target.'],
  aura: ['A área circular tem o conjurador no centro.', 'The circular area is centered on the caster.'],
  cone: ['A área se abre à frente do conjurador.', 'The area widens in front of the caster.'],
  cube: ['O cubo ocupa uma área visível à distância.', 'The Cube occupies a visible area at a distance.'],
  line: ['A área segue em faixa reta a partir do conjurador.', 'The area forms a straight band from the caster.'],
  sphere: ['A esfera tem seu próprio centro à distância.', 'The Sphere has its own center at a distance.'],
  glyph: ['A marca no chão origina a área ao disparar.', 'The mark on the ground is the origin of the area when triggered.'],
  imbue: ['A arma leva o feitiço até o alvo do ataque.', 'The Weapon delivers the Spell to the Target of its Attack.'],
} as const

export function DeliveryDiagram({ delivery }: { delivery: DeliveryId }) {
  const t = useT()
  const [pt, en] = alternatives[delivery]
  return <img className="guide-diagram" data-delivery={delivery} src={diagrams[delivery]} alt={t(pt, en)}
    width={1860} height={846} loading="lazy" decoding="async" />
}
