import { isBeastArea } from './beast-area'
import { ArrowRight, Check } from 'lucide-react'
import { useT } from '../sheet/language'
import { leagueAdvancement } from './advancement'
import { ruinsDistance, type PartySave } from './party-save'

export function LeagueResume({ party, close }: { party: PartySave; close: () => void }) {
  const t = useT()
  const { battle, road, heroes } = party
  const room = party.exploration?.outside ? undefined : party.exploration
  const dungeon = battle || room && !room.collapse
  const pending = battle?.pending
  const check = road?.pending?.checks[0]
  const actor = road?.pending?.find?.hero ?? check?.hero
  const town = !dungeon && !room && !road?.pending && party.distanceFromTown === 0
  const advance = town && heroes.find(hero => !hero.fallen && leagueAdvancement(hero.choices).available)
  const name = heroes.find(hero => hero.id === actor)?.choices.name
  const interrupt = pending?.kind === 'defense' && pending.exchange.reaction !== undefined ? pending.exchange : undefined
  const next = interrupt ? interrupt.held === 'action' ? t('Ação preparada', 'Held Action')
    : interrupt.held === 'move' ? t('Movimento preparado', 'Held Move') : t('Ação imediata', 'Immediate Action')
    : pending?.kind === 'cast' && isBeastArea(pending.cast.request.spell) ? t('Ataque da fera', 'Beast attack')
    : pending?.kind === 'cast' && pending.cast.request.breath ? t('Sopro', 'Breath')
    : pending ? {
    defense: t('Defesa', 'Defense'), weapon: t('Ataque', 'Attack'), cast: t('Conjuração', 'Cast'),
    control: t('Controle', 'Control'), tar: t('Bolsa de Piche', 'Tanglefoot Bag'), surprise: t('Surpresa', 'Surprise'), escape: t('Escapar', 'Escape'), sticky: t('Fortitude', 'Endure'), parley: t('Negociação', 'Parley'),
    context: t('Turno inimigo', 'Enemy turn'), 'door-check': t('Porta', 'Door'),
    'portal-check': 'Portal', 'ward-focus': t('Concentração', 'Focus'), 'freeze-focus': t('Concentração', 'Focus'),
  }[pending.kind] : battle ? {
    victory: t('Após o encontro', 'After the encounter'), withdrawn: t('Retirada', 'Withdrawal'),
    defeat: t('Derrota', 'Defeat'), surprise: t('Surpresa', 'Surprise'),
    enemies: t('Turno inimigo', 'Enemy turn'), heroes: t('Turno dos heróis', 'Heroes’ turn'),
  }[battle.phase] : room ? room.collapse ? t('Desabamento', 'Collapse')
    : room.trap ? t('Armadilha', 'Trap') : room.check?.disarm ? t('Desarme', 'Disarm')
    : room.check?.container ? t('Fechadura', 'Lock') : room.check ? t('Porta', 'Door')
    : room.tracking ? t('Rastrear', 'Track') : room.knock ? t('Conjuração', 'Cast')
    : room.pickpocket ? t('Furto', 'Pickpocket') : t('Exploração', 'Exploration')
    : road?.pending?.find ? t('Achado', 'Supplies') : check ? check.kind === 'forage' ? t('Coleta', 'Forage') : t('Teste', 'Check')
    : advance ? t('Avanço disponível', 'Advancement available') : undefined
  const location = town ? 'Llerirell' : room ? t('Ruínas', 'Ruins') : !road?.pending && party.distanceFromTown === ruinsDistance
    ? t('Exterior', 'Exterior') : t('Estrada', 'Road')
  const count = heroes.length === 1 ? heroes[0].choices.name || t('Herói', 'Hero')
    : t(`${heroes.length} heróis`, `${heroes.length} Heroes`)
  function resume() {
    const target = dungeon ? '.league-combat-side' : room ? '[aria-labelledby="league-collapse-heading"]'
      : advance ? '.league-expedition-summary' : road?.pending ? '.league-road-check' : '.league-road'
    close()
    requestAnimationFrame(() => {
      const area = document.querySelector<HTMLElement>(target) ?? document.getElementById('league-party-heading')
      if (!area) return
      if (!area.hasAttribute('tabindex')) area.tabIndex = -1
      area.focus({ preventScroll: true })
      if (!dungeon) area.scrollIntoView({ block: 'nearest' })
    })
  }
  return <button type="button" className="league-resume" onClick={resume}>
    <strong>{t('Continuar', 'Continue')} <ArrowRight size={14} aria-hidden /></strong>
    <span>{[!dungeon && location, !dungeon && count, next, heroes.length > 1 && name].filter(Boolean).join(' · ')}</span>
    <small><Check size={14} aria-hidden />{t('Salvo localmente', 'Saved locally')}</small>
  </button>
}
