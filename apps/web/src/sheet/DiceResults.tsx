import { quickDiceExplosionLimit } from '@vagabond/domain/quick-roll'
import type { QuickDiceResult } from '@vagabond/domain/quick-roll'
import { useT } from './language'

export function DiceResults({ result, showCount = false }: { result: QuickDiceResult; showCount?: boolean }) {
  const t = useT()
  return <>
    {result.groups.map(({ sides, dice }) => <div key={sides} className="quick-dice-result-row">
      <strong>{showCount && (sides !== 66 || dice.length > 1) ? dice.length : ''}d{sides}</strong>
      <div>{dice.map((chain, index) => <span className="quick-dice-result-die" key={index}>
        {sides === 66 ? chain.join('') : chain.map((face, link) => link === 0 ? face :
          <span className="quick-dice-result-explosion" key={link}>{' → '}{face}</span>)}
      </span>)}</div>
    </div>)}
    {result.capped && <small>{t(`Limite de ${quickDiceExplosionLimit} explosões por dado atingido.`,
      `Limit of ${quickDiceExplosionLimit} explosions per die reached.`)}</small>}
  </>
}
