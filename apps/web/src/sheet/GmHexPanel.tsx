import { useState } from 'react'
import { Skull } from 'lucide-react'
import { spellById } from '@vagabond/domain/abilities'
import { hexLimit } from '@vagabond/domain/hex'
import type { GmEncounter, GmHero } from '@vagabond/domain/gm-table'
import { displayName, useLanguage, useT } from './language'
import { PlayDialog } from './PlayDialog'

export function GmHexPanel({ hero, encounter, update }: {
  hero: GmHero; encounter: GmEncounter; update: (id: number | null, spell?: string) => void
}) {
  const t = useT()
  const language = useLanguage()
  const [dialog, setDialog] = useState(false)
  const [spell, setSpell] = useState('')
  const active = encounter.hexes?.find(row => row.heroId === hero.id)
  const target = active ? encounter.enemies.find(enemy => enemy.id === active.enemyId)?.name : hero.combat?.hexTarget
  const enemies = encounter.enemies.filter(enemy => enemy.hp > 0 && !enemy.remains && enemy.kind !== 'npc')
  const label = (id: string) => {
    const entry = spellById.get(id)
    return entry ? displayName(language, entry) : id
  }
  const level = hero.level ?? 1
  const full = active && active.spells.length >= hexLimit(level) && !!spell && !active.spells.includes(spell)
  const choose = (id: number | null) => {
    update(id, id !== null && spell || undefined)
    setDialog(false)
  }
  return <>
    <button type="button" className="gm-button" aria-haspopup="dialog" onClick={() => { setSpell(''); setDialog(true) }}>
      <Skull size={15} aria-hidden="true" />{t('Amaldiçoar', 'Hex')}{target && ' · ' + target}
    </button>
    <PlayDialog mechanic="hex" title={t('Maldição', 'Hex')} open={dialog} onClose={() => setDialog(false)}
      footer={target && <button type="button" className="gm-button" onClick={() => choose(null)}>{t('Encerrar Maldição', 'End Hex')}</button>}>
      {target && <p><strong>{target}</strong> {active?.spells.map(label).join(' · ')}</p>}
      {!!hero.combat?.spells.length && <label className="field">
        <span>{t('Feitiço', 'Spell')}</span>
        <select value={spell} onChange={event => setSpell(event.target.value)}>
          <option value="">{t('Somente marcar alvo', 'Mark target only')}</option>
          {hero.combat.spells.map(id => <option key={id} value={id}>{label(id)}</option>)}
        </select>
      </label>}
      <div className="gm-hex-targets">
        {enemies.map(enemy => <button key={enemy.id} type="button" className="gm-button"
          disabled={full && (level >= 4 || active.enemyId === enemy.id)} aria-pressed={active?.enemyId === enemy.id}
          onClick={() => choose(enemy.id)}>
          {enemy.name}{enemies.some(other => other !== enemy && other.name === enemy.name) && ' #' + enemy.id}
        </button>)}
        {!enemies.length && <p>{t('Nenhum inimigo disponível.', 'No available enemies.')}</p>}
      </div>
    </PlayDialog>
  </>
}
