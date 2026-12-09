import { PlayDialog } from '../sheet/PlayDialog'
import { useT } from '../sheet/language'
import type { HeroLink } from './PlayArea'
import type { RewardShare } from './rewards'

export function CampaignRewards({ shares, heroes, close, inspectHero }: {
  shares: RewardShare[]; heroes: HeroLink[]; close: () => void; inspectHero: (id: string) => void
}) {
  const t = useT()
  return <PlayDialog title={t('Recompensas da campanha', 'Campaign rewards')} open wide className="solo-reward-dialog" onClose={close}>
    {shares.length === 0 ? <p>{t('Nenhuma recompensa para dividir.', 'No rewards to split.')}</p> :
      <ul className="solo-reward-history">
        {[...shares].reverse().map(share => {
          const hero = heroes.find(member => member.id === share.hero)
          const credited = hero?.rewardReceipts?.includes(share.key)
          return <li key={share.key + '/' + share.hero}>
            <span>
              {hero ? <button className="text-button" type="button" aria-haspopup="dialog"
                aria-label={t('Abrir ficha de ' + hero.name, 'Open sheet for ' + hero.name)}
                onClick={() => inspectHero(hero.id)}>{hero.name}</button>
                : <strong>{t('Ficha indisponível', 'Sheet unavailable')}</strong>}
              <small>{t(...share.title)}{share.place && ' · ' + t(...share.place)}</small>
            </span>
            <span>
              <strong>{share.amount} {share.kind === 'xp' ? 'XP' : share.amount === 1 ? t('prata', 'silver') : t('pratas', 'silver')}</strong>
              <small>{credited ? t('Creditado', 'Credited') : t('Aguardando crédito', 'Awaiting credit')}</small>
            </span>
          </li>
        })}
      </ul>}
  </PlayDialog>
}
