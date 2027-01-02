import { heroSizeLabel } from './hero-size'
import { leagueCombatHero } from './combat-hero'
import type { GmEncounter } from '@vagabond/domain/gm-table'
import { gmFormatMovement } from '@vagabond/domain/gm-path'
import { itemById } from '@vagabond/domain/gear'
import { trackedStatistics } from '@vagabond/domain/tracked-statistics'
import { PotionBody, PotionFormPicker, shapeChoice } from './LeaguePotionShape'
import type { PotionShape } from './recovery-potions'
import { equippedCopies } from './gaseous-form'
import { mistDose, polymorphPotion, angerDie, potionTimers, protectionPotion, timedDrink } from './potion-time'
import { Toast } from '../sheet/Toast'
import { useState } from 'react'
import Button from '@mui/material/Button'
import { DiceResults } from '../sheet/DiceResults'
import { PlayDialog } from '../sheet/PlayDialog'
import { displayName, useLanguage, useT } from '../sheet/language'
import { deriveCharacter, type Character } from '@vagabond/domain/character'
import { contextualDamageTotal } from '@vagabond/domain/quick-roll'
import { damageRollText } from '@vagabond/domain/attack-dice'
import { gmCountdownFace } from '@vagabond/domain/gm-tactical-events'
import { alchemyHealing } from '@vagabond/rulebook/alchemy-effects'
import { potionModifiers, isRegenerationPotion, recoveryPotion, regenerationDamageRoll } from '@vagabond/domain/item-use'
import { currentResources, sheetConditionEffects } from '@vagabond/domain/sheet-tracking'
import type { PartyHero } from './party-save'
import { availableLeagueRecovery, drinkLeagueRecovery } from './recovery-potions'
import type { RecoveryReceipt } from './recovery-potions'

export function PotionEffect({ id, sheet, inspiration }: { id: string; sheet: Character; inspiration?: boolean }) {
  const t = useT()
  const language = useLanguage()
  const anger = angerDie(id)
  if (anger) return <small className="league-offer">
    {t('Fúria', 'Berserk')} · Cd{anger}. {t(
      'Perde o Foco e não sente medo. Só pode atacar, saltar ou correr como Ação. Não pode recuar. A cada rodada, 1 reduz o dado e encerra a Fúria no d4.',
      'Lose Focus and ignore fear. Only Attack, Jump or Rush as Actions. No withdrawal. Each round a 1 steps the die down, ending Berserk on d4.')}
  </small>
  if (timedDrink(id)) {
    const { speed, armor, fly, size } = potionModifiers({ activePotions: [id] })
    if (size) return <small className="league-offer">{size > 0
      ? t('1 hora · tamanho +1 e mais um dado de dano por ataque.', '1 hour · size +1 and one extra damage die per attack.')
      : t('1 hora · tamanho −1 e dados de dano de ataque um passo menores.', '1 hour · size −1 and attack damage dice one step smaller.')}
      {' '}{t('Dano fixo não muda.', 'Fixed damage stays the same.')}</small>
    if (id === mistDose) return <small className="league-offer">{t(
      '1 hora · passa por frestas. Larga o equipamento e não pode equipar, atacar ou conjurar. Imune ao dano de ataques sem Relíquia.',
      '1 hour · seep through cracks. Drop equipped items. Cannot equip, attack or Cast. Immune to damage from non-Relic attacks.')}</small>
    if (id.startsWith('potion-control-')) return <small className="league-offer">
      {id.endsWith('beast') ? t('Feras', 'Beasts') : id.endsWith('person') ? t('Pessoas e goblins', 'People and goblins')
        : t('Plantas, gigantes, mortos-vivos e serpes', 'Plants, Giants, Undead and Wyrms')}
      {' · '}{t('1 hora. Após beber, use 1 Ação ou pule o Movimento e faça uma Resistência de Vontade. Mantenha o Foco para controlar. Dar ordens custa outra Ação ou Movimento.',
        '1 hour. After drinking, use 1 Action or skip a Move and make a Will Save. Maintain Focus to control. Issuing orders costs another Action or Move.')}
    </small>
    if (id === 'potion-clairvoyance' || id === 'potion-clairaudience') return <small className="league-offer">
      {id === 'potion-clairvoyance'
        ? t('1 hora · em combate, veja pelos olhos de outro ser. A linha de ataque ainda parte de você.',
          '1 hour · in combat, see through another being’s eyes. Your own attack path still applies.')
        : t('1 hora · em combate, ouça por outros seres, mesmo se estiver ensurdecido.',
          '1 hour · in combat, hear through other beings, even if deafened.')}
      {' '}{t('Pedra densa e metal bloqueiam o sentido.', 'Dense stone and metal block this sense.')}
    </small>
    if (id === 'potion-esp') return <small className="league-offer">{t(
      '1 hora · Foco para perceber mentes através da névoa e da invisibilidade. Pedra densa e metal bloqueiam o sentido.',
      '1 hour · Focus to sense minds through fog and invisibility. Dense stone and metal block this sense.')}</small>
    if (id === polymorphPotion) return <small className="league-offer">{t(
      '1 hora · mantém os PV e assume a Armadura, o Movimento e os ataques da Fera. Sem Foco.',
      '1 hour · keep HP and gain the Beast’s Armor, movement and attacks. No Focus.')}</small>
    if (id === 'potion-levitation') return <small className="league-offer">{t(
      '1 hora · em combate, gaste Movimento para subir e descer. Pouse antes de andar ou de a poção acabar.',
      '1 hour · spend Move to rise and descend in combat. Land before walking or before the potion expires.')}</small>
    if (id === 'potion-invisibility') return <small className="league-offer">{t(
      'Invisível por 1 hora ou até atacar ou conjurar, mesmo se falhar. Sentidos especiais ainda podem detectar você.',
      'Invisible for 1 hour or until you attack or Cast, even on a miss. Special senses can still detect you.')}</small>
    if (id === 'potion-freedom') return <small className="league-offer">{t(
      'Imunidade a Contido e Paralisado por 1 hora. Liberta de amarras.',
      'Immune to Restrained and Paralyzed for 1 hour. Breaks restraints.')}</small>
    if (id.endsWith('-resistance')) return <small className="league-offer">{t(
      '1 hora · −1 de dano por dado e +2 nas Resistências contra ',
      '1 hour · −1 damage per die and +2 to Saves against ')}
      {id === 'potion-fire-resistance' ? t('Fogo', 'Fire') : id === 'potion-cold-resistance' ? t('Frio', 'Cold')
        : t('Choque. +2 também contra Atordoado e Paralisado.', 'Shock. Also +2 against Dazed and Paralyzed.')}</small>
    return <small className="league-offer">{armor
      ? t('Armadura e Resistências', 'Armor and Saves') + ' +' + armor + t(' · 6 rodadas · uma vez por dia', ' · 6 rounds · once per day')
      : fly ? t('Voo', 'Fly') + ' · ' + gmFormatMovement(fly, language === 'en') + t(' · 1 hora · escolha antes de se mover', ' · 1 hour · choose before moving')
      : speed ? t('Velocidade', 'Speed') + ' +' + gmFormatMovement(speed, language === 'en') + t(' · 1 hora · vale o maior bônus', ' · 1 hour · highest bonus applies')
      : t('Ataques sem a propriedade À Distância · aumente o dado de dano em um passo por 1 hora. Dano fixo não muda.', 'Non-Ranged damage dice increase by one step for 1 hour. Fixed damage stays the same.')}</small>
  }
  const potion = recoveryPotion(id, sheet)
  const die = isRegenerationPotion(id) && gmCountdownFace(alchemyHealing[id])
  const roll = potion?.roll ?? (die && regenerationDamageRoll(sheet, die))
  if (!roll) return null
  return <small className="league-offer">{damageRollText(roll)}
    {potion?.resource === 'mana' ? t(' Mana · só repetir após recuperar Mana com Descanso', ' Mana · regain Mana by Resting before using another')
      : (inspiration && !die ? ' + d6' : '') + t(' PV', ' HP') + (die ? t(' por rodada', ' per round') : '')}</small>
}

function BodyPreview({ hero, id, encounter }: { hero: PartyHero; id: string; encounter?: GmEncounter }) {
  const t = useT()
  const english = useLanguage() === 'en'
  const { choices } = hero
  const tracking = { ...choices.tracking, activePotions: [...choices.tracking?.activePotions ?? [], id] }
  const changed = { ...hero, choices: { ...choices, tracking } }
  const before = leagueCombatHero(hero)
  const after = leagueCombatHero(changed)
  const body = (h: typeof before) => heroSizeLabel(h, english, encounter)
  const beast = encounter?.druidForms?.some(f => f.heroId === hero.id)
  const attacks = deriveCharacter(choices).gear.attacks
  const updated = deriveCharacter(changed.choices).gear.attacks
  return <>
    {id !== 'potion-giant-strength' && <span>{t('Tamanho', 'Size')} · {body(before)} → {body(after)}</span>}
    {body(before) !== body(after) && after.combat?.size === 0 && <small>{t(
      'Inimigos podem atravessar seu espaço.', 'Foes can move through your space.')}</small>}
    {body(before) !== body(after) && after.combat?.size === 2 && <small>{t(
      'Inimigos Pequenos não podem flanquear você.', 'Small foes cannot flank you.')}</small>}
    {!beast && attacks.map((attack, i) => {
      const next = updated.find(a => a.id === attack.id)
      return next && next.damage !== attack.damage && <span key={attack.id}>
        {english ? before.combat?.attacks[i]?.names[1] ?? attack.name : attack.name} · {attack.damage} → {next.damage}
      </span>
    })}
  </>
}

function DrinkPreview({ hero, id, count, combat, inspiration, encounter }: {
  encounter?: GmEncounter
  hero: PartyHero; id: string; count: number; combat?: boolean; inspiration?: boolean
}) {
  const t = useT()
  const sheet = deriveCharacter(hero.choices)
  const tracking = hero.choices.tracking
  const { hp, maxHp, mana, maxMana } = currentResources(sheet, tracking)
  const language = useLanguage()
  const before = trackedStatistics(sheet, tracking)
  const after = trackedStatistics(sheet, { ...tracking, activePotions: [...tracking?.activePotions ?? [], id] })
  const speed = (value: number | null) => value === null ? '—' : gmFormatMovement(value, language === 'en')
  const shed = id === mistDose ? equippedCopies(hero.choices) : []
  const health = recoveryPotion(id, sheet)?.resource !== 'mana'
  const sick = health && sheetConditionEffects(sheet, tracking).active.has('sickened')
  return <div className="league-drink-preview">
    <strong>{hero.choices.name}{timedDrink(id) || angerDie(id) ? '' : ' · ' + (health ? t('PV', 'HP') + ' ' + hp + '/' + maxHp : 'Mana ' + mana + '/' + maxMana)}</strong>
    {protectionPotion(id) && <span>{t('Armadura', 'Armor')} {before.armor} → {after.armor}</span>}
    {id.startsWith('potion-speed-') && <span>{speed(before.speed)} → {speed(after.speed)}</span>}
    {['potion-growth', 'potion-diminution', 'potion-giant-strength'].includes(id) &&
      <BodyPreview hero={hero} id={id} encounter={encounter} />}
    <PotionEffect id={id} sheet={sheet} inspiration={inspiration} />
    {!!shed.length && <strong className="warning">{encounter
      ? t('Ficam no chão aqui · ', 'Left on the ground here · ')
      : t('Fora das salas, ficam desequipados na carga · ', 'Outside rooms, stowed in your pack · ')}
      {shed.map(({line, copy}) => {
        const oil = tracking?.weaponOils?.find(o => o.item === line.key && o.copy === copy)?.oil
        const name = displayName(language, line.item)
        return oil && itemById.has(oil) ? name + ' (' + displayName(language, itemById.get(oil)!) + ')' : name
      }).join(', ')}</strong>}
    {!timedDrink(id) && !angerDie(id) && sick && <small>{t('Enjoado · −2 por dado de cura', 'Sickened · −2 per healing die')}</small>}
    <span>{t('Na mochila', 'Carried')} {count} → {count - 1}{combat && t(' · 1 Ação', ' · 1 Action')}</span>
  </div>
}

export function LeagueRecovery({ encounter, move, hero, exploring, enabled = true, drink, combat, inspiration, doomed }: { encounter?: GmEncounter; hero: PartyHero; exploring?: boolean; doomed?: boolean; combat?: boolean; inspiration?: boolean; enabled?: boolean; drink: (key: string, shape?: PotionShape) => boolean; move?: { label: string; drink: (key: string, shape?: PotionShape) => boolean } }) {
  const t = useT()
  const language = useLanguage()
  const [open, setOpen] = useState(false)
  const [picked, setPicked] = useState('')
  const [failed, setFailed] = useState(false)
  const options = availableLeagueRecovery(hero, doomed)
  const selected = options.find(({ line }) => line.key === picked) ?? options[0]
  const timers = potionTimers(hero)
  const [body, setBody] = useState('')
  const changing = selected?.line.item.id === polymorphPotion
  const shape = !changing ? undefined : body === 'd66' ? { roll: true as const } : shapeChoice(body)
  const ready = !changing || !!shape
  const blocked = timers.some(p => p.id === selected?.line.item.id) ? t('Esta poção já está ativa.', 'This potion is already active.')
    : selected?.line.item.id === mistDose && !drinkLeagueRecovery(hero, selected.line.key, 1, false, doomed, undefined, !!encounter)
    ? t('Guarde itens personalizados, vinculados ou com efeitos próprios. Confira a carga sem a mochila.',
      'Stow custom, bound or individually tracked items. Check your load without the backpack.')
    : changing && (hero.choices.tracking?.wildShape || encounter?.druidForms?.some(f => f.heroId === hero.id))
    ? t('Já está em outra forma.', 'Already transformed.')
    : selected && angerDie(selected.line.item.id) && sheetConditionEffects(deriveCharacter(hero.choices), hero.choices.tracking).immune.has('berserk')
    ? t('Imune a Fúria.', 'Immune to Berserk.')
    : selected && protectionPotion(selected.line.item.id) && hero.choices.tracking?.invulnerabilityLocked
    ? t('Invulnerabilidade já usada hoje. Aguarde o amanhecer.', 'Invulnerability already used today. Wait for dawn.')
    : undefined
  const { anger } = hero
  const active = <>
    {anger && <small className="league-potion-time" role="status">{t('Fúria', 'Berserk')}
      {anger.roll && t(' · rolou ', ' · rolled ') + anger.roll}
      {anger.die ? ' · Cd' + anger.die + t(' · sem recuo', ' · no withdrawal') : t(' · terminou', ' · ended')}</small>}
    {timers.filter(p => !encounter || p.id !== polymorphPotion).map(({ id, rounds }) => <small className="league-potion-time" role="status" key={id}>{id === polymorphPotion
      ? <PotionBody hero={hero} /> : displayName(language, itemById.get(id)!)} · {
    exploring && rounds % 60 === 0 ? rounds / 60 + (rounds === 60 ? t(' Cena', ' Scene') : t(' Cenas', ' Scenes'))
      : rounds + (rounds === 1 ? t(' rodada', ' round') : t(' rodadas', ' rounds'))}
      {id === mistDose && t(' · sem equipamento, ataques ou conjuração', ' · cannot equip, attack or Cast')}</small>)}
  </>
  if (!selected) return <>{active}</>
  return <>
    <Button disabled={!enabled && !move} aria-haspopup="dialog" onClick={() => { setBody(''); setOpen(true); setFailed(false) }}>
      {t('Beber poção', 'Drink potion')}
    </Button>
    {active}
    {open && <PlayDialog title={t('Beber poção', 'Drink potion')} open onClose={() => setOpen(false)}
      footer={<>
        {move && <Button disabled={!ready || !!blocked} variant="outlined" onClick={() => {
          if (move.drink(selected.line.key, shape)) setOpen(false)
          else setFailed(true)
        }}>{t('Beber', 'Drink')} · {move.label}</Button>}
        <Button variant="contained" disabled={!enabled || !ready || !!blocked} onClick={() => {
          if (drink(selected.line.key, shape)) setOpen(false)
          else setFailed(true)
        }}>{move ? t('Beber · 1 Ação', 'Drink · 1 Action') : t('Beber', 'Drink')}</Button></>}>
      <label className="field league-buyer">{t('Poção', 'Potion')}
        <select value={selected.line.key} onChange={(event) => setPicked(event.target.value)}>
          {options.map(({ line }) => <option key={line.key} value={line.key}>{displayName(language, line.item)} · {line.carried}</option>)}
        </select>
      </label>
      {changing && !blocked && <PotionFormPicker hero={hero} value={body} choose={setBody} />}
      {blocked ? <p className="warning">{hero.choices.name} · {blocked}</p> :
        <DrinkPreview encounter={encounter} hero={hero} id={selected.line.item.id} count={selected.line.carried} combat={combat && !move} inspiration={inspiration} />}
      {failed && <Toast severity="error" onDismiss={() => setFailed(false)}>{t('O uso da poção não foi salvo.', 'Potion use was not saved.')}</Toast>}
    </PlayDialog>}
  </>
}

export function LeagueRecoveryResult({ receipt, name }: { receipt: RecoveryReceipt; name: string }) {
  const t = useT()
  const unit = receipt.resource === 'hp' ? t('PV', 'HP') : 'Mana'
  const heading = receipt.item.startsWith('potion-regeneration-') ? t('Regeneração', 'Regeneration') : t('Recuperação', 'Recovery')
  const faces = { ...receipt.roll, groups: receipt.roll.groups.map((group) => ({ ...group, damage: undefined })) }
  const sum = faces.groups.reduce((total, group) => total + group.dice.flat().reduce((a, b) => a + b, 0), 0)
  const rolled = contextualDamageTotal(receipt.roll) ?? sum
  const adjusted = Math.max(0, rolled - receipt.penalty)
  return <div>
    <p className="quiet" role="status">{heading} · {name} +{receipt.restored} {unit}</p>
    <details onToggle={event => {
      if (event.currentTarget.open) event.currentTarget.scrollIntoView({ block: 'nearest' })
    }}>
      <summary>{t('Rolagem da poção', 'Potion roll')}</summary>
      <DiceResults result={faces} />
      <strong>{sum}{rolled > sum && ' + ' + (rolled - sum)}{!!receipt.penalty && ' − ' + receipt.penalty}
        {' = '}{rolled - receipt.penalty}{adjusted === 0 && rolled < receipt.penalty && ' → 0'} {unit}
        {adjusted > receipt.restored && t(' · Limite de ', ' · Capped at max ') + unit}</strong>
      {!!receipt.penalty && <p className="quiet">{t(`Enjoado · −${receipt.penalty} na cura`, `Sickened · −${receipt.penalty} to healing`)}</p>}
    </details>
  </div>
}
