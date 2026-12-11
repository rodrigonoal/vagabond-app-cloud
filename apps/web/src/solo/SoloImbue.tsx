import { useId, useState } from 'react'
import { castingOptions } from '@vagabond/domain/spell-calculator'
import type { GmEnemy } from '@vagabond/domain/gm-table'
import { isAttackRelation } from './hero-attack'
import { PlayDialog } from '../sheet/PlayDialog'
import { displayName, useLanguage, useT } from '../sheet/language'
import type { HeroLink } from './PlayArea'
import { canChangeImbueWithMove, canKeepImbue, canPrepareImbue, imbueSpell, imbueSpells, imbueStats, magicDamageRelation } from './weapon-imbue'
import type { ImbueOptions, ImbuePreparation, ImbueSelection, WeaponImbue } from './weapon-imbue'
import { canControlEnemy, enemyHitDice, isTempoDirection } from './spell-effects'

export type ImbueWielder = { id: string; name: string; weapons: { id: string; name: readonly [string, string] }[] }
import { FearSourceField } from './SoloSpellCast'

export type ImbuedAttack = { prepared: WeaponImbue; caster: NonNullable<HeroLink['casting']>; surgeUsed: boolean;
  fearSources?: { id: number; name: string; enemyId?: number }[] }

export function ImbueSetup({ caster, choices, previous, round, action, move, send, close }: {
  caster: HeroLink & { casting: NonNullable<HeroLink['casting']> }; choices: ImbueWielder[]; previous?: WeaponImbue
  round: number; action: boolean; move: boolean; send: (command: ImbuePreparation) => Promise<boolean>; close: () => void
}) {
  const t = useT()
  const language = useLanguage()
  const { sheet, resources } = caster.casting
  const spells = imbueSpells(sheet)
  const [pickedWielder, selectWielder] = useState(previous?.wielder ?? caster.id)
  const [pickedWeapon, selectWeapon] = useState(previous?.weapon ?? '')
  const [spell, selectSpell] = useState('')
  const [keep, setKeep] = useState(true)
  const [useAction, setUseAction] = useState(false)
  const [busy, setBusy] = useState(false)
  const wielder = choices.find(entry => entry.id === pickedWielder) ?? choices[0]
  const weapon = wielder?.weapons.find(entry => entry.id === pickedWeapon) ?? wielder?.weapons[0]
  const selectedSpell = spells.find(entry => entry.id === spell && !(entry.id === previous?.spell
    && wielder?.id === previous?.wielder && weapon?.id === previous?.weapon))
  const continual = selectedSpell && wielder?.id === caster.id && canKeepImbue(sheet, selectedSpell.id)
  const canUseMove = !!(move && continual && keep && weapon && selectedSpell
    && canChangeImbueWithMove(sheet, previous, { spell: selectedSpell.id, wielder: caster.id, weapon: weapon.id }))
  const spendMove = canUseMove && !useAction
  const ready = !!selectedSpell && !!weapon && !!wielder && (spendMove || action)
    && canPrepareImbue(sheet, selectedSpell.id, resources)
  const formId = useId()
  return <PlayDialog title={t('Imbuir arma', 'Imbue weapon') + ' · ' + caster.name} open onClose={() => { if (!busy) close() }}
    footer={<button className="button solo-primary" form={formId} disabled={!ready || busy}>{t('Preparar na arma', 'Prepare on weapon')}</button>}>
    <form className="solo-review" id={formId} onSubmit={async event => {
      event.preventDefault()
      if (!ready || !selectedSpell || !weapon || !wielder || busy) return
      setBusy(true)
      try {
        const saved = await send({ type: 'imbuePrepare', move: spendMove ? true : undefined,
          imbue: { key: 'imbue-' + crypto.randomUUID(), caster: caster.id, wielder: wielder.id,
            weapon: weapon.id, spell: selectedSpell.id, round, continual: continual && keep ? true : undefined } })
        if (saved) close()
      } finally { setBusy(false) }
    }}>
      {choices.length > 1 && <label className="field">{t('Portador da arma', 'Weapon bearer')}
        <select value={wielder?.id ?? ''} disabled={busy} onChange={event => selectWielder(event.currentTarget.value)}>
          {choices.map(entry => <option value={entry.id} key={entry.id}>{entry.name}</option>)}
        </select>
      </label>}
      <label className="field">{t('Arma a imbuir', 'Weapon to imbue')}
        <select value={weapon?.id ?? ''} disabled={busy} onChange={event => selectWeapon(event.currentTarget.value)}>
          {wielder?.weapons.map(entry => <option key={entry.id} value={entry.id}>{entry.name[language === 'en' ? 1 : 0]}</option>)}
        </select>
      </label>
      <label className="field">{t('Feitiço a preparar', 'Spell to prepare')}
        <select value={selectedSpell?.id ?? ''} disabled={busy} onChange={event => selectSpell(event.currentTarget.value)}>
          <option value="">{t('Escolha', 'Choose')}</option>
          {spells.map(entry => <option key={entry.id} value={entry.id} disabled={entry.id === previous?.spell
            && wielder?.id === previous?.wielder && weapon?.id === previous?.weapon}>{displayName(language, entry)}</option>)}
        </select>
      </label>
      {continual && <label className="solo-check-label">
        <input type="checkbox" checked={keep} disabled={busy} onChange={event => setKeep(event.currentTarget.checked)} />
        {t('Manter na arma continuamente', 'Keep on the weapon continually')}
      </label>}
      {canUseMove && action && <label className="field">{t('Gastar', 'Spend')}
        <select value={useAction ? 'action' : 'move'} disabled={busy} onChange={event => setUseAction(event.currentTarget.value === 'action')}>
          <option value="move">{t('Movimento', 'Move')}</option><option value="action">{t('Ação', 'Action')}</option>
        </select>
      </label>}
      <p className="quiet">{t('Escolha o efeito e pague a Mana ao atacar com a arma preparada.', 'Choose the effect and pay Mana when attacking with the prepared weapon.')}</p>
      {selectedSpell && !canPrepareImbue(sheet, selectedSpell.id, resources) && <p role="status">
        {t('Confira os estados e deixe as duas mãos livres ou empunhe um Foco válido.', 'Check conditions and free both hands or wield a valid Trinket.')}
      </p>}
      {selectedSpell && !spendMove && !action && <p role="status">{t('Só é possível trocar o feitiço da mesma arma com o Movimento.',
        'Only the spell on the same weapon can be changed with a Move.')}</p>}
    </form>
  </PlayDialog>
}

export function AttackImbueControls({ context, target, choice, change }: {
  context: ImbuedAttack; target: GmEnemy; choice?: ImbueSelection; change: (choice?: ImbueSelection) => void
}) {
  const t = useT()
  const language = useLanguage()
  const { prepared, caster: { sheet, resources }, surgeUsed } = context
  const spell = imbueSpell(prepared.spell)
  if (!spell) return null
  const release = choice?.release
  const settings = castingOptions(sheet, prepared.spell, 'imbue', release?.mode ?? 'effect')
  const quote = release && imbueStats(sheet, prepared.spell, resources, release)
  const holdLimit = spell.id === 'hold' && release ? sheet.level + release.effect : undefined
  const controlLevel = spell.id === 'control' && release ? sheet.level + release.effect : undefined
  const targetHd = holdLimit !== undefined || controlLevel !== undefined ? enemyHitDice(target) : undefined
  const knownDefense = magicDamageRelation(target, spell.damageBase)
  const esoteric = prepared.continual && prepared.caster === prepared.wielder && sheet.heroClass?.id === 'magus' && sheet.level >= 6 && spell.damageBase
  const esotericName = esoteric ? ({ Ácido: ['Ácido', 'Acid'], Choque: ['Choque', 'Shock'],
    Contusão: ['Contusão', 'Blunt'], Fogo: ['Fogo', 'Fire'], Frio: ['Frio', 'Cold'], Magia: ['Magia', 'Magic'], Veneno: ['Veneno', 'Poison'] } as const)[esoteric] : undefined
  const update = (patch: Partial<ImbueOptions>) => release && change({ ...choice, source: prepared.key, release: { ...release, ...patch } })
  const counter = (key: 'damage' | 'effect' | 'push' | 'hpPayment', label: string) => <label className="field">{label}
    <input type="number" min={0} max={30} value={release?.[key] ?? 0}
      onChange={event => update({ [key]: Number(event.currentTarget.value) })} />
  </label>
  return <div className="solo-skill-context">
    <label className="solo-check-label">
      <input type="checkbox" checked={!!release} onChange={event => {
        const payload: ImbueOptions = { mode: spell.damageBase ? 'damage' : 'effect', damage: 0, effect: 0, push: 0, hpPayment: 0,
          relation: 'ordinary' }
        change(event.currentTarget.checked ? { ...choice, source: prepared.key, release: payload }
          : choice?.esoteric ? { source: prepared.key, esoteric: true } : undefined)
      }} />
      {t('Entregar ', 'Deliver ')}{displayName(language, spell)}
    </label>
    {esotericName && <label className="solo-check-label"><input type="checkbox" checked={!!choice?.esoteric} onChange={event =>
      change(event.currentTarget.checked ? { ...choice, source: prepared.key, esoteric: true }
        : release ? { source: prepared.key, release } : undefined)} />
      {t('Fluxo esotérico · usar ', 'Esoteric Flow · use ')}{t(esotericName[0], esotericName[1])}</label>}
    {release && <>
      <div className="solo-attack-fields">
        {spell.damageBase && <label className="field">{t('Aplicar com o feitiço', 'Apply with the spell')}
          <select value={release.mode} onChange={event => {
            const mode = event.currentTarget.value
            if (mode === 'effect' || mode === 'damage' || mode === 'both') update({ mode, damage: 0, effect: 0, push: 0 })
          }}>
            <option value="damage">{t('Dano', 'Damage')}</option>
            <option value="effect">{t('Efeito', 'Effect')}</option>
            <option value="both">{t('Dano e efeito', 'Damage and effect')}</option>
          </select>
        </label>}
        {settings.damage && !settings.spell?.archwizard && counter('damage', t('Dados adicionais', 'Additional dice'))}
        {spell.id === 'fear' && <FearSourceField value={release.fearSource}
          choices={context.fearSources?.filter(source => source.enemyId !== target.id) ?? []}
          change={fearSource => update({ fearSource })} />}
        {spell.id === 'tempo' && <label className="field">{t('Alterar velocidade', 'Change speed')}
          <select value={release.tempo ?? 'faster'} onChange={event => {
            const tempo = event.currentTarget.value
            if (isTempoDirection(tempo)) update({ tempo })
          }}>
            <option value="faster">{t('Acelerar', 'Speed up')}</option>
            <option value="slower">{t('Desacelerar', 'Slow down')}</option>
          </select>
        </label>}
        {(settings.effect === 'linear' || settings.effect === 'push') && counter('effect', t('Ampliações do efeito', 'Effect increments'))}
        {settings.effect === 'push' && counter('push', t('Ampliações do empurrão', 'Push increments'))}
        {settings.isSorcerer && counter('hpPayment', t('PV no lugar de Mana', 'HP in place of Mana'))}
        {knownDefense === 'guided' && <label className="field">{t('Defesa contra o feitiço', 'Defense against spell')}
          <select value={release.relation ?? 'ordinary'} onChange={event => {
            if (isAttackRelation(event.currentTarget.value)) update({ relation: event.currentTarget.value })
          }}>
            <option value="ordinary">{t('Normal', 'Ordinary')}</option>
            <option value="weak">{t('Fraqueza', 'Weakness')}</option>
            <option value="immune">{t('Imunidade', 'Immunity')}</option>
          </select>
        </label>}
      </div>
      {settings.elven && <label className="solo-check-label"><input type="checkbox" checked={!!release.discount}
        onChange={event => update({ discount: event.currentTarget.checked ? true : undefined })} />
        {t('Desconto élfico', 'Elven discount')}</label>}
      {settings.surge > 0 && <label className="solo-check-label"><input type="checkbox" checked={!!release.surge} disabled={surgeUsed}
        onChange={event => update({ surge: event.currentTarget.checked ? true : undefined })} />
        {t('Surto arcano', 'Arcane Surge')} · {surgeUsed ? t('usado nesta rodada', 'used this round') : '−' + settings.surge + ' Mana'}</label>}
      {quote && <p><strong>{quote.cast.mana} Mana</strong>{quote.cast.hp > 0 && ' + ' + quote.cast.hp + ' ' + t('PV', 'HP')}
        {(quote.cast.exceedsLimit || quote.cast.missingMana || quote.cast.exceedsPool || quote.cast.hp >= (resources.currentHp ?? 0))
          && ' · ' + t('custo indisponível', 'cost unavailable')}</p>}
      {holdLimit !== undefined && <p>{t('Limite de Imobilizar', 'Hold limit')} · {holdLimit} {t('DV', 'HD')}
        {targetHd === undefined ? ' · ' + t('DV do alvo desconhecidos', 'Target HD unknown')
          : targetHd > holdLimit ? ' · ' + t('Amplifique para atingir este alvo', 'Upcast to affect this target') : ''}</p>}
      {controlLevel !== undefined && <p>{t('Dominação · DV do alvo menor que', 'Control · Target HD below')} {controlLevel}
        {targetHd === undefined ? ' · ' + t('DV do alvo desconhecidos', 'Target HD unknown')
          : targetHd >= controlLevel ? ' · ' + t('Amplifique para atingir este alvo', 'Upcast to affect this target')
            : !canControlEnemy(target, controlLevel) ? ' · ' + t('Imune a Enfeitiçado', 'Immune to Charmed') : ''}</p>}
      <small>{t('Usa a mesma rolagem da arma.', 'Uses the weapon’s same roll.')}</small>
    </>}
  </div>
}
