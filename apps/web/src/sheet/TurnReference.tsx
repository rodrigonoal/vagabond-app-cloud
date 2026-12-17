import { useState } from 'react'
import { ListChecks } from 'lucide-react'
import { gmHeroCombat } from '@vagabond/domain/gm-hero-combat'
import { gmCreatureSpeeds } from '@vagabond/domain/gm-speed'
import { gmDruidProfile, gmFormHero } from '@vagabond/domain/gm-druid'
import type { GmHero, GmDruidForm } from '@vagabond/domain/gm-table'
import { formatDistance } from '@vagabond/domain/distance'
import { currentResources, sheetConditionEffects, modifierTotal } from '@vagabond/domain/sheet-tracking'
import { trackedStatistics } from '@vagabond/domain/tracked-statistics'
import { turnGroups, turnReference, type TurnFacts } from '@vagabond/domain/turn-reference'
import type { CreatureProfile } from '@vagabond/rulebook/creature-profiles'
import type { SheetProps } from './PeopleSheet'
import { PlayDialog } from './PlayDialog'
import { displayName, useLanguage, useT } from './language'

export function PlayTurn({ sheet, state, shape }: Pick<SheetProps, 'state' | 'sheet'> & { shape?: CreatureProfile }) {
  const language = useLanguage()
  return (
    <TurnButton
      facts={() => {
        const { tracking } = state
        const { hp, mana } = currentResources(sheet, tracking)
        const conditions = [...sheetConditionEffects(sheet, tracking, shape).active]
        const profile = shape && gmCreatureSpeeds(shape.stats.Speed ?? '')
        const stats = trackedStatistics(sheet, tracking)
        const base = profile?.walk ?? Object.values(profile ?? {})[0]
        const speed = base != null ? Math.max(0, base + modifierTotal(tracking, 'speed')) : (stats.speed ?? undefined)
        return {
          combat: gmHeroCombat(sheet, tracking),
          endure: stats.saves.find((s) => s.id === 'endure')?.difficulty,
          will: stats.saves.find((s) => s.id === 'will')?.difficulty,
          hp,
          mana,
          conditions,
          level: sheet.level,
          speed,
          form: shape && displayName(language, shape),
        }
      }}
    />
  )
}

export function GmTurn({
  hero,
  form,
  speed,
  remaining,
  spent,
}: {
  hero: GmHero
  form?: GmDruidForm
  speed?: number
  remaining?: number
  spent?: number
}) {
  const language = useLanguage()
  return (
    <TurnButton
      name={hero.name}
      facts={() => {
        const { combat, hp, mana, conditions, level } = gmFormHero(hero, form)
        const shape = gmDruidProfile(form)?.profile
        return {
          combat,
          endure: hero.saves.fortitude,
          will: hero.saves.will,
          hp,
          mana,
          conditions,
          level,
          speed,
          remaining,
          spent,
          form: shape && displayName(language, shape),
        }
      }}
    />
  )
}

function TurnButton({ name, facts }: { name?: string; facts: () => TurnFacts }) {
  const t = useT()
  const [open, setOpen] = useState(false)
  const title = t('Meu turno', 'My turn')
  return (
    <>
      <button
        type="button"
        className={(name != null ? 'gm-button' : 'play-calculator-button') + ' turn-reference-button'}
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
      >
        <ListChecks size={16} aria-hidden />
        {title}
      </button>
      {open && (
        <PlayDialog
          title={name ? title + ' · ' + name : title}
          open
          onClose={() => setOpen(false)}
          className="turn-reference"
        >
          <TurnOptions facts={facts()} />
        </PlayDialog>
      )}
    </>
  )
}

function TurnOptions({ facts }: { facts: TurnFacts }) {
  const english = useLanguage() === 'en'
  const t = useT()
  const { groups, notices, unable, canMove, skip, rushBlocked } = turnReference(facts, english)
  const labels = {
    action: t('Com sua Ação', 'With your Action'),
    skip: t('Em vez de se mover', 'Instead of moving'),
    speed: t('Gastando Velocidade', 'Spending Speed'),
    during: t('Durante outras ações', 'During other actions'),
    outside: t('Fora do seu turno', 'Outside your Turn'),
  }
  return (
    <>
      <p>
        {t('Uma Ação e um Movimento', 'One Action and one Move')} · {t('Velocidade', 'Speed')}{' '}
        <strong>{facts.speed == null ? '—' : formatDistance(canMove ? facts.speed : 0, english, true)}</strong>
        {facts.remaining != null && (
          <>
            {' '}
            · {t('Restam', 'Left')} {formatDistance(Math.max(0, facts.remaining), english, true)}
          </>
        )}
      </p>
      {facts.hp === 0 && (
        <p className="warning">
          {t('0 PV · só aja se uma habilidade permitir.', '0 HP · act only if an ability allows it.')}
        </p>
      )}
      {notices.map((rule) => (
        <details key={rule.name} className="warning">
          <summary>{rule.name}</summary>
          {rule.text}
        </details>
      ))}
      {unable ? (
        <p>{t('Não pode agir nem se mover.', 'Cannot act or move.')}</p>
      ) : (
        <>
          {rushBlocked && (
            <p>
              {t(
                'Correr indisponível. Verifique a carga, a Fadiga e as condições.',
                'Rush unavailable. Check load, Fatigue and conditions.',
              )}
            </p>
          )}
          {turnGroups.map((group) => (
            <section key={group}>
              <h3>{labels[group]}</h3>
              {group === 'skip' && (
                <small>
                  {skip
                    ? t(
                        'Só se puder se mover e ainda não tiver usado o Movimento. Não gasta Velocidade.',
                        'Only if able to Move and before using your Move. Costs no Speed.',
                      )
                    : t('Movimento indisponível ou já usado.', 'Move unavailable or already used.')}
                </small>
              )}
              {group === 'during' && (
                <small>
                  {t('Sem Ação adicional ao cumprir a condição.', 'No additional Action when the trigger applies.')}
                </small>
              )}
              {groups[group].map(({ name, detail, value }, index) => (
                <details key={index}>
                  <summary>
                    {name} {value && <strong>{value}</strong>}
                  </summary>
                  <p>{detail}</p>
                </details>
              ))}
              {!groups[group].length && group !== 'skip' && (
                <small>{t('Nenhuma opção aplicável.', 'No applicable options.')}</small>
              )}
            </section>
          ))}
        </>
      )}
    </>
  )
}
