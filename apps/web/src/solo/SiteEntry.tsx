import { useState } from 'react'
import { Dices } from 'lucide-react'
import { rollQuickDice } from '@vagabond/domain/quick-roll'
import { useT } from '../sheet/language'
import { procedures } from './catalog'
import type { Command } from './engine'

type SiteRoll = Extract<Command, { type: 'siteArrival' }>

export function SiteEntry({ id, headingId, send }: {
  id: 'stonesVisit' | 'fountainVisit' | 'towerVisit'; headingId: string; send: (command: Command) => Promise<boolean>
}) {
  const t = useT()
  const [titlePt, titleEn] = procedures[id].label
  const sides = id === 'towerVisit' ? 10 : 6
  const [roll, setRoll] = useState<SiteRoll>()
  const [busy, setBusy] = useState(false)

  const resolve = async () => {
    const command: SiteRoll = roll ?? { type: 'siteArrival', key: 't13-' + crypto.randomUUID(),
      face: rollQuickDice([{ sides, count: 1 }]).groups[0]!.dice[0]![0]! }
    setRoll(command)
    setBusy(true)
    try { await send(command) } finally { setBusy(false) }
  }

  return <div className="solo-procedure">
    <h2 id={headingId} tabIndex={-1}>{t(titlePt, titleEn)}</h2>
    <p>{id === 'stonesVisit' ? t('A entrada nas Pedras pode mudar a hora e o movimento disponível para viajar.',
      'Entering the Stones can change the time and the movement available for travel.')
      : id === 'towerVisit' ? t('A Torre pode oferecer abrigo e uma bênção ou rejeitar a companhia até o próximo dia.',
        'The Tower can offer shelter and a blessing or reject the company until tomorrow.')
      : t('A entrada revela o efeito da água. A companhia pode descansar no abrigo da Fonte.',
        'Entering reveals the effect of the water. The company can rest in the shelter of the Fountain.')}</p>
    <div className="solo-actions">
      <button type="button" className="button solo-primary" disabled={busy} onClick={() => void resolve()}>
        <Dices size={16} aria-hidden="true" />{roll ? t('Registrar resultado', 'Record result') + ' · ' + roll.face : t('Rolar evento', 'Roll event') + ' · d' + sides}
      </button>
      {!roll && <button type="button" className="text-button solo-cancel" onClick={() => void send({ type: 'cancel' })}>{t('Voltar às ações', 'Back to actions')}</button>}
    </div>
  </div>
}
