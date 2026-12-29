import { GmWardReaction, type WardControls } from './GmWardReaction'
import { useLayoutEffect, useRef, useState } from 'react'
import { benefits, classReports, type ClassReport } from '@vagabond/domain/gm-class-action'
import { activations, heroActivations, type ActivationReport } from '@vagabond/domain/gm-activations'
import { ChoiceField, ChoiceGroup, ChoiceOption, Selection } from './Selection'
import { Check as CheckIcon, X, Zap } from 'lucide-react'
import { winterArms, winterProtection } from '@vagabond/domain/gm-winter'
import { gmCountdownFaces, type GmEncounter, type GmHero, type GmToken } from '@vagabond/domain/gm-table'
import { gmRecipientKey, type GmResolutionRecipient } from '@vagabond/domain/gm-resolution'
import { gmSpellDamageType } from '@vagabond/domain/gm-hero-combat'
import { deliveryIncrement } from '@vagabond/domain/spell-calculator'
import {
  isRestoration,
  prepareEnemyStrike,
  reviewStrike,
  spellOf,
  type Report,
  type Strike,
  type StrikePart,
  type StrikeTarget,
} from '@vagabond/domain/gm-offense'
import { raiseProfile } from '@vagabond/domain/gm-spell-forms'
import { gmDruidBeasts } from '@vagabond/domain/gm-druid'
import { spellById } from '@vagabond/domain/abilities'
import { statusRules } from '@vagabond/rulebook/status'
import { feedback, impacts } from './GmCombatEffects'

export function GmActivation({hero,board,apply}:{hero:GmHero;board:GmEncounter;apply:(report:ActivationReport)=>boolean}) {
  const translate=useT()
  const english=useLanguage()==='en'
  const [all,setAll]=useState(false)
  const [selected,select]=useState('')
  const [failed,setFailed]=useState(false)
  const learned=heroActivations(hero)
  const label=(item:typeof learned[number])=>english?item.rule.original:item.rule.name
  const choices=(all?[...activations.values()]:learned).sort((left,right)=>label(left).localeCompare(label(right)))
  const current=choices.find(item=>item.rule.id===selected)
  const tokens=board.tokens.filter(token=>token.kind!=='object')
  const last=board.tokens.find(token=>token.heroId===hero.id)?.lastActivation
  const previous=last && activations.get(last.id)
  const pick=(value:string)=>{select(value);setFailed(false)}
  return <form className="gm-activation" onSubmit={event=>{
    event.preventDefault()
    if (!current) return
    const data=new FormData(event.currentTarget)
    const ok=apply({activation:selected,heroId:hero.id,targets:data.getAll('target').map(Number),english,
      healing:Number(data.get('healing')),override:all && !learned.includes(current)})
    if (ok) pick('')
    else setFailed(true)
  }}>
    <div className="gm-activation-heading">
      <strong><Zap size={15} aria-hidden/>{translate('Habilidades','Abilities')}</strong>
      <label><input type="checkbox" checked={all} onChange={event=>{setAll(event.target.checked);pick('')}}/>{translate('Todas · Mestre','All · GM')}</label>
    </div>
    {choices.length>0 && <Selection searchable={choices.length>8} aria-label={translate('Ativação','Activation')} value={selected} onChange={pick}>
      <ChoiceOption value="">{translate('Escolher habilidade','Choose ability')}</ChoiceOption>
      {(['class','perk','trait'] as const).map((group,index)=>{
        const entries=choices.filter(item=>item.group===group)
        return entries.length>0 && <ChoiceGroup key={group} label={(english?['Class','Perks','Ancestry']:['Classe','Habilidades','Ancestralidade'])[index]}>
          {entries.map(item=><ChoiceOption key={item.rule.id} value={item.rule.id}>{label(item)}</ChoiceOption>)}
        </ChoiceGroup>
      })}
    </Selection>}
    {current && <div key={selected} className="gm-activation-fields">
      {current.target==='many' ? <fieldset><legend>{translate('Alvos','Targets')}</legend>{tokens.map(token=><label key={token.id}>
        <input type="checkbox" name="target" value={token.id}/>{token.name}</label>)}</fieldset> :
        (current.target==='one' || current.target==='heal') && <Selection name="target" aria-label={translate('Alvo','Target')} required defaultValue="" searchable={tokens.length>8}>
          <ChoiceOption value="" disabled>{translate('Alvo','Target')}</ChoiceOption>
          {tokens.map(token=><ChoiceOption key={token.id} value={token.id}>{token.name}</ChoiceOption>)}
        </Selection>}
      {(current.target==='heal' || current.target==='recover') && <label>{translate('Cura','Healing')}<input name="healing" type="number" required min={1}/></label>}
      <button type="submit" className="gm-button"><CheckIcon size={16} aria-hidden/>{translate('Registrar uso','Report use')}</button>
      {failed && <small role="alert">{translate('Confira os alvos e os PV.','Check targets and HP.')}</small>}
    </div>}
    {!current && previous && <small role="status">{label(previous)} · {translate('Rodada','Round')} {last.round}</small>}
  </form>
}

export function GmBenefit({hero,party,apply}:{hero:GmHero;party:GmHero[];apply:(report:ClassReport)=>boolean}) {
  const translate = useT()
  const english = useLanguage() === 'en'
  const choices = classReports(hero)
  const [selected, select] = useState(choices[0])
  const [failed, setFailed] = useState(false)
  const benefit = choices.includes(selected) ? selected : choices[0]
  if (!benefit) return null
  const healing = benefit === 'revelator-lay-on-hands'
  const step = benefit === 'step-up'
  return <form className="gm-activation" onSubmit={event => {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    setFailed(!apply({heroId:hero.id,benefit,english,recipient:Number(data.get('recipient')),roll:Number(data.get('roll'))}))
  }}>
    <ChoiceField label={healing || step ? translate('Habilidade','Ability') : 'Virtuoso'}>
      <Selection value={benefit} onChange={value=>select(value as ClassReport['benefit'])}>
        {choices.map(choice => <ChoiceOption key={choice} value={choice}>{benefits[choice][english ? 1 : 0]}</ChoiceOption>)}
      </Selection>
    </ChoiceField>
    {(step || healing) && <ChoiceField label={translate('Alvo','Target')}><Selection name="recipient" required>
      {party.filter(target => step ? target.id !== hero.id : target.hp != null && target.maxHp != null && target.hp < target.maxHp)
        .map(target => <ChoiceOption key={target.id} value={target.id}>{target.name}</ChoiceOption>)}
    </Selection></ChoiceField>}
    {healing && <label>{translate('Cura informada','Reported healing')}<input name="roll" type="number" required min={1}/></label>}
    <button type="submit" className="gm-button" disabled={healing && !hero.mana}>{healing ? translate('Curar · 1 Mana','Heal · 1 Mana') : translate('Passou · aplicar','Passed · apply')}</button>
    {failed && <small role="status">{translate('Habilidade indisponível','Ability unavailable')}</small>}
  </form>
}
import { useLanguage, useT } from './language'
import './gm-offense.css'

function Amount({
  label,
  value,
  set,
  hint,
  min = 0,
  max,
}: {
  label: string
  value?: number
  set: (v?: number) => void
  hint?: number | string | null
  min?: number
  max?: number
}) {
  return (
    <label>
      {label}
      <input
        type="number"
        step={1}
        min={min}
        max={max}
        value={value ?? ''}
        placeholder={String(hint ?? '—')}
        onChange={(e) => set(e.target.value === '' ? undefined : e.target.valueAsNumber)}
      />
    </label>
  )
}

function Check({
  report,
  set,
  label,
  dc,
}: {
  report: Report
  set: (r: Report) => void
  label: string
  dc?: number | null
}) {
  const t = useT()
  return (
    <>
      <div className="gm-strike-line">
        <Amount
          label={label}
          value={report.roll}
          set={(roll) => set({ roll, outcome: undefined })}
          min={1}
          max={20}
          hint="d20"
        />
        <Amount
          label={t('Dif.', 'DC')}
          value={report.difficulty}
          set={(difficulty) => set({ difficulty })}
          min={-99}
          hint={dc}
        />
        <Amount
          label={t('Ajuste', 'Mod')}
          value={report.modifier}
          set={(modifier) => set({ modifier })}
          hint={0}
          min={-99}
        />
        <label>
          {t('Resultado', 'Outcome')}
          <select
            value={report.outcome ?? ''}
            onChange={(e) => set({ outcome: (e.target.value as Report['outcome']) || undefined, roll: undefined })}
          >
            <option value="">{t('Por teste', 'By roll')}</option>
            <option value="pass">{t('Sucesso', 'Pass')}</option>
            <option value="fail">{t('Falha', 'Fail')}</option>
            <option value="critical">{t('Crítico', 'Critical')}</option>
          </select>
        </label>
      </div>
    </>
  )
}

type Props = {
  strike: Strike
  aimGround: () => void
  ward: WardControls
  heroes: GmHero[]
  encounter: GmEncounter
  recipients: GmResolutionRecipient[]
  freeMode?: boolean
  unusual?: boolean
  blocked: boolean
  setStrike: (s: Strike) => void
  choose: (target: GmResolutionRecipient) => void
  pick: () => void
  picking: boolean
  inArea?: readonly GmToken[]
  outside: (token: GmToken) => boolean
  confirm: () => void
  cancel: () => void
}

export function GmOffense({
  strike: s, aimGround, ward,
  heroes,
  encounter,
  recipients,
  setStrike,
  choose,
  pick,
  picking,
  inArea,
  outside,
  confirm,
  cancel,
  blocked, freeMode, unusual,
}: Props) {
  const t = useT()
  const lang = useLanguage() === 'en' ? 'en' : 'pt'
  const side = lang === 'en' ? 1 : 0
  const review = reviewStrike(encounter, heroes, s)
  const player = s.actor.type === 'hero'
  const hero = player ? heroes.find((h) => h.id === s.actor.id) : undefined
  const spell = spellOf(s.action)
  const info = spell ? spellById.get(spell) : undefined
  const restore = isRestoration(spell)
  const missile = spell === 'missile' && s.mode !== 'damage'
  const dice = review?.cast?.damageDice
  const set = (change: Partial<Strike>) => setStrike({ ...s, ...change })
  const part = (index: number, patch: Partial<StrikePart>) =>
    set({ parts: s.parts.map((p, i) => (i === index ? { ...p, ...patch } : p)) })
  const target = (key: string, patch: Partial<StrikeTarget>) =>
    set({ targets: s.targets.map((r) => (gmRecipientKey(r) === key ? { ...r, ...patch } : r)) })
  const available = recipients.filter((r) => !s.targets.some((row) => gmRecipientKey(r) === gmRecipientKey(row)))
  const area = available.filter((r) => r.token && inArea?.some((token) => token.id === r.token!.id))
  const attack = player && !spell && !s.manual
  const damageLabel =
    attack && s.bonus
      ? t('Dados da arma', 'Weapon dice')
      : restore
        ? t('Cura informada', 'Reported healing')
        : player
          ? t('Dano informado', 'Reported damage')
          : t('Dano do Mestre', 'GM damage')
  const result = review?.check
  const multiple = s.targets.length > 1
  const bonus = s.bonus ?? dice?.bonus ?? 0
  const amountHint = attack
    ? undefined
    : dice
      ? dice.count + 'd' + dice.sides
      : restore
        ? s.effectSteps + 'd6'
        : review?.weapon?.damage
  const kind = spell
    ? t('Conjurar', 'Cast')
    : s.manual
      ? t('Aplicar dano', 'Apply damage')
      : attack
        ? s.action.names[side]
        : t('Resolver ataque', 'Resolve attack')
  const noRoll = s.manual || restore || missile
  const attacking = attack && s.targets.length > 0
  const chosen = attacking && !multiple ? s.targets[0] : undefined
  const removeTarget = (item: StrikeTarget) => {
    const label = t('Remover ', 'Remove ') + item.name
    return <button type="button" className="gm-button gm-strike-remove" aria-label={label} title={label}
      onClick={() => set({ targets: s.targets.filter((row) => row !== item) })}><X size={18} aria-hidden="true" /></button>
  }
  const showAdjustments = !attack || (attacking && !!s.outcome && s.outcome !== 'fail')
  const showDamage = showAdjustments && !s.resourcesOnly && (spell ? !!review?.deals : !!(review?.deals ?? true) || !player)
  const raise = spell === 'raise'
  const hd = raise && s.targets.reduce((total,target) => {
    const body = encounter.enemies.find(enemy => enemy.id === target.id)
    return total + (body && raiseProfile(body)?.hd || 0)
  },0)
  const exception = unusual || review?.results.some(row => row.token && outside(row.token))
  const panel = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const form = panel.current
    const body = form?.closest<HTMLElement>('.gm-inspector-body')
    if ((!attack && !(spell && s.targets.length && !picking)) || !form || !body) return
    // Keep the new controls and confirmation together, without scrolling the map.
    const bounds = form.getBoundingClientRect()
    const viewport = body.getBoundingClientRect()
    const overflow = bounds.bottom - viewport.bottom + 16
    if (overflow > 0) {
      // On short screens prioritize the chosen target, cost and confirmation.
      const identity = body.querySelector<HTMLElement>('.gm-inspector-identity')
      const inset = identity && getComputedStyle(identity).position === 'sticky' ? identity.offsetHeight : 0
      const first = spell ? form.querySelector('.gm-strike-row') :
        !inset && attacking ? form.querySelector('.gm-strike-target') : null
      const top = first?.getBoundingClientRect().top ?? bounds.top
      body.scrollTop += Math.min(overflow, Math.max(0, top - viewport.top - inset))
    }
  }, [attack, spell, s.action.id, attacking, s.outcome, s.targets.length, picking])
  const diceMatter =
    s.parts.some((p) => p.dice !== undefined) ||
    review?.results.some((r) => r.details.some((d) => d.penalty || d.perDieReduction))
  const needsRaw = review?.results.some((r) => r.details.some((d) => d.needed && d.raw === undefined))
  const needsExtra = review?.results.some((r) =>
    r.details.some((d, i) => d.needed && d.weak && s.parts[i].weak === undefined),
  )
  const prompt =
    !attack || blocked || review?.ready
      ? undefined
      : !attacking
        ? picking ? t('Clique no alvo no mapa.', 'Click a target on the map.') : t('Escolha um alvo.', 'Choose a target.')
        : !s.outcome
          ? t('O jogador acertou o ataque?', 'Did the player hit?')
          : needsRaw
            ? t('Digite o dano que o jogador rolou.', 'Enter the damage the player rolled.')
            : needsExtra
              ? t('Peça o dado extra de fraqueza ao jogador.', 'Ask the player for the extra weakness die.')
              : undefined
  return (
    <div className="gm-strike" data-breath={s.action.id === 'draken-breath' || undefined} ref={panel}>
      <div className="gm-strike-title">
        <strong>{kind}</strong>
        {spell && review && (
          <strong>Mana {hero?.mana ?? '—'} → {(hero?.mana ?? 0) - review.cost} · {t('Custo', 'Cost')} {review.mana}</strong>
        )}
        {review?.release && <span>{review.release.hand==='left'?t('Mão esquerda','Left hand'):t('Mão direita','Right hand')}
          {review.release.recall==='automatic'?t(' · Retorna',' · Returns'):review.release.recall==='willed'?
            <label><input type="checkbox" checked={!!s.recall} onChange={e=>set({recall:e.target.checked})}/>{t('Chamar de volta','Recall')}</label>:
            t(' · Solta mesmo se errar',' · Released even on a miss')}</span>}
        {s.action.id === 'draken-breath' && review?.difficulty != null && <span>
          {review.difficulty === hero?.saves.fortitude ? t('Fortitude', 'Endure') : t('Vontade', 'Will')} <strong>{review.difficulty}</strong>
        </span>}
        {!spell && review?.weapon && <span>{review.weapon.damage}</span>}
      </div>
      {spell && (
        <div className="gm-strike-line">
          {gmSpellDamageType(spell) && (
            <label>
              {t('Modo', 'Mode')}
              <select
                value={s.mode}
                onChange={(e) =>
                  set({
                    mode: e.target.value as Strike['mode'],
                    parts:[{type:s.parts[0].type}], bonus:undefined, piercing:undefined,
                    targets:s.targets.map(({type,id,name})=>({type,id,name})),
                    damageSteps: undefined,
                    effectSteps: undefined,
                    mana: undefined,
                    criticalEffect: undefined,
                  })
                }
              >
                <option value="damage">{t('Dano', 'Damage')}</option>
                <option value="both">{t('Ambos', 'Both')}</option>
                <option value="effect">{t('Efeito', 'Effect')}</option>
              </select>
            </label>
          )}
          {!s.resourcesOnly && spell==='polymorph' && <label>{t('Forma da fera','Beast form')}
            <select value={s.beast ?? ''} onChange={e=>set({beast:e.target.value})}>
              <option value="">{t('Escolher…','Choose…')}</option>
              {gmDruidBeasts.filter(b=>b.hd<=(hero?.level??1)+(s.effectSteps??0)).map(b=>
                <option key={b.id} value={b.id}>{t(b.name,b.original)} · {b.hd} {t('DV','HD')}</option>)}
            </select>
          </label>}
          {raise && !s.resourcesOnly && <>
            <strong>{t('Cadáveres','Corpses')} · {hd}/{(hero?.level??1)+(s.effectSteps??0)} {t('DV','HD')}</strong>
            <small>{t('Mantém o perfil. Morto-vivo aliado com visão no escuro e imunidade a veneno e Enjoado.',
              'Retains profile. Allied undead with darkvision and immunity to poison and Sickened.')}</small>
            {!recipients.length && <small className="warning">{t('Nenhum cadáver elegível.', 'No eligible corpse.')}</small>}
            {!!s.targets.length && result !== 'fail' && !review?.bodies && <small className="warning">
              {t('Confira os DV e o aumento de nível.','Check HD and level increases.')}</small>}
          </>}
          {!s.resourcesOnly && spell==='raise' && hero?.combat?.perks.includes('infesting-burst') && <label>
            <input type="checkbox" checked={!!s.explosive} onChange={e=>set({explosive:e.target.checked})}/>
            {t('Zumbi explosivo','Explosive Zombie')}
          </label>}
          {spell==='ward' && <small>{t('+1 Armadura · Concentração 1 Mana por alvo','+1 Armor · Focus 1 Mana per target')}</small>}
          {!s.resourcesOnly && spell === 'aqua' && <label>{t('Água','Water')}
            <select value={s.water ?? 'fill'} onChange={e=>set({water:e.target.value as Strike['water'],objectId:undefined,targets:[],aim:undefined})}>
              <option value="fill">{t('Encher','Fill')}</option>
              <option value="drain">{t('Esvaziar','Drain')}</option>
              <option value="push">{t('Empurrar','Push')}</option>
            </select>
          </label>}
          {!s.resourcesOnly && spell === 'aqua' && s.water === 'push' && <label>{t('Objeto','Object')}
            <select value={s.objectId ?? ''} onChange={e=>set({objectId:+e.target.value || undefined,targets:[]})}>
              <option value="">{t('Usar alvo','Use target')}</option>
              {encounter.tokens.filter(t=>t.kind==='object'&&!t.terrain).map(t=><option key={t.id} value={t.id}>{t.name || '#'+t.id}</option>)}
            </select>
          </label>}
          {!s.resourcesOnly && (spell === 'gas' || spell === 'aqua') && s.mode !== 'damage' && <>
            <button type="button" className="gm-button" onClick={aimGround}>
              {spell === 'gas' ? t('Posicionar nuvem','Place cloud') : t('Marcar destino','Pick destination')}
              {s.area?.length ? ' · '+s.area.length : s.aim ? ' ✓' : ''}
            </button>
            {spell === 'gas' && s.outcome !== 'critical' && <label><input type="checkbox" checked={!!s.concentrate}
              onChange={e=>set({concentrate:e.target.checked})}/>{t('Concentração','Focus')}</label>}
          </>}
          {(s.mode !== 'effect' || missile) && (
            <Amount
              label={t('+ Dados', '+ Dice')}
              hint={0}
              value={s.damageSteps}
              set={(damageSteps) => set({ damageSteps })}
            />
          )}
          {info?.upcast && s.mode !== 'damage' && (
            <Amount
              label={t('+ Efeito', '+ Effect')}
              hint={0}
              value={s.effectSteps}
              set={(effectSteps) => set({ effectSteps })}
            />
          )}
          {s.delivery === 'line' && (
            <>
              <Amount
                label={t('+ Largura', '+ Width')}
                hint={0}
                value={s.lineWidthSteps}
                set={(lineWidthSteps) => set({ lineWidthSteps })}
              />
              <Amount
                label={t('+ Altura', '+ Height')}
                hint={0}
                value={s.lineHeightSteps}
                set={(lineHeightSteps) => set({ lineHeightSteps })}
              />
            </>
          )}
          {deliveryIncrement[s.delivery] && (s.delivery !== 'remote' || missile) && (
            <Amount
              label={t('+ Entrega', '+ Delivery')}
              hint={0}
              value={s.deliverySteps}
              set={(deliverySteps) => set({ deliverySteps })}
            />
          )}
        </div>
      )}
      {spell && (review?.checks?.length ?? 0) > 1 && (
        <label>
          {t('Perícia', 'Skill')}
          <select value={s.source ?? 0} onChange={(e) => set({ source: +e.target.value })}>
            {review?.checks?.map((check, i) => (
              <option key={i} value={i}>
                {check.names[side]} · {check.difficulty}
              </option>
            ))}
          </select>
        </label>
      )}
      {spell && <label>
        <input type="checkbox" checked={!!s.resourcesOnly} onChange={event=>{
          set({resourcesOnly:event.target.checked, targets:[], exceptionTarget:undefined})
          if (picking) pick()
        }}/>
        {t('Resolver manualmente · aplicar só o custo','Resolve manually · apply cost only')}
      </label>}
      {s.exceptionTarget !== undefined && <small role="status" className="warning">
        {t('Alvo incompatível. Escolha outro ou resolva manualmente.', 'Unexpected target. Choose another or resolve manually.')}
      </small>}
      {!s.resourcesOnly && <div className="gm-strike-line">
        <label className="gm-strike-target">
          {attack ? t('Alvo', 'Target') : t('Adicionar alvo', 'Add target')}
          <select
            aria-label={t('Adicionar alvo', 'Add target')}
            value={chosen ? gmRecipientKey(chosen) : ''}
            onChange={(e) => {
              const r = available.find((v) => gmRecipientKey(v) === e.target.value)
              if (r) choose(r)
            }}
          >
            {chosen ? <option value={gmRecipientKey(chosen)}>{chosen.name}</option> :
              <option value="">{attacking ? s.targets.map((r) => r.name).join(', ') : t('Escolher…', 'Choose…')}</option>}
            {available.map((r) => (
              <option key={gmRecipientKey(r)} value={gmRecipientKey(r)}>
                {r.name}
                {r.token ? ' · ' + (r.token.x + 1) + ',' + (r.token.y + 1) : ''}
              </option>
            ))}
          </select>
        </label>
        {chosen && removeTarget(chosen)}
        <button type="button" className="gm-button" aria-pressed={picking} onClick={pick}>
          {picking ? t('Parar', 'Stop') : t('No mapa', 'On map')}
        </button>
        {inArea && (
          <button
            className="gm-button"
            type="button"
            disabled={!area.length}
            onClick={() =>
              set({
                targets: [
                  ...s.targets,
                  ...area.flatMap(({ type, id, name }) => (type === 'marker' ? [] : [{ type, id, name }])),
                ],
              })
            }
          >
            {t('Área', 'Area')}
            {area.length ? ' +' + area.length : ' ✓'}
          </button>
        )}
      </div>}
      {review?.weapon && 'bite' in review.weapon && !!review.weapon.bite && (review.source?.biteSpent
        ? <small>{t('Mordida imunda já usada neste turno.', 'Filthy Bite already used this turn.')}</small>
        : review.canInfect && <label><input type="checkbox" checked={!!s.infect} onChange={e=>set({infect:e.currentTarget.checked})}/>
          {t('Ao causar dano, deixar Enjoado (Cd4)', 'On damage, inflict Sickened (Cd4)')}</label>)}
      {(review?.canMark || s.mark) && <label><input type="checkbox" checked={!!s.mark} onChange={event => set({mark:event.currentTarget.checked})}/>
        {t('Marca do Caçador','Hunter’s Mark')}</label>}
      {(review?.sneakDice || s.favorSneak) && <label><input type="checkbox" checked={!!s.favorSneak} onChange={event => set({favorSneak:event.currentTarget.checked})}/>
        {t('Ataque Furtivo com Vantagem','Sneak Attack with Favor')} · {t('Dano inclui','Damage includes')} +{hero?.combat?.sneakDice}d4</label>}
      {prompt && !s.outcome && <small role="status">{prompt}</small>}
      {attacking && (
        <div className="gm-resolution-outcomes" role="group" aria-label={t('Resultado do ataque', 'Attack outcome')}>
          {(['pass', 'fail', 'critical'] as const).map((outcome) => (
            <button
              type="button"
              className="gm-button"
              key={outcome}
              aria-pressed={s.outcome === outcome}
              onClick={() => set({ outcome, roll: undefined })}
            >
              {outcome === 'pass'
                ? t('Acertou', 'Hit')
                : outcome === 'fail'
                  ? t('Errou', 'Miss')
                  : t('Crítico', 'Critical')}
            </button>
          ))}
        </div>
      )}
      {player && spell && !noRoll && (
        <Check report={s} set={set} label={t('Conjuração', 'Casting')} dc={review?.difficulty} />
      )}
      {player && spell && !noRoll && result && (
        <small>
          {result === 'critical'
            ? t('Crítico', 'Critical')
            : result === 'pass'
              ? t('Sucesso', 'Pass')
              : t('Falha', 'Fail')}
          {s.roll !== undefined && ' · ' + (s.roll + (s.modifier ?? 0)) + ' / ' + review?.difficulty}
        </small>
      )}
      {attack && showDamage && !!bonus && (
        <small>
          {t('Informe só os dados. Bônus automático', 'Enter dice only. Automatic bonus')} · {bonus}
        </small>
      )}
      {prompt && !!s.outcome && <small role="status">{prompt}</small>}
      {spell && ['burn', 'zap', 'frostburn'].includes(spell) && result === 'critical' && s.mode !== 'damage' && (
        <label>
          <input
            type="checkbox"
            checked={s.criticalEffect !== false}
            onChange={(e) => set({ criticalEffect: e.target.checked })}
          />
          {t('Usar efeito crítico', 'Use critical effect')}
        </label>
      )}
      {showDamage &&
        s.parts.map((p, i) => (
          <div className="gm-strike-line" key={i}>
            {!restore && (
              <label>
                {t('Tipo de dano', 'Damage type')}
                <select
                  value={p.type}
                  onChange={(e) => part(i, { type: e.target.value as StrikePart['type'], weak: undefined })}
                >
                  <option value="untyped">{t('Sem tipo', 'Untyped')}</option>
                  {Object.entries(impacts).map(([k, names]) => (
                    <option key={k} value={k}>
                      {names[side]}
                    </option>
                  ))}
                </select>
              </label>
            )}
            {(!missile || !multiple || i > 0) && (
              <Amount
                label={damageLabel}
                hint={i ? undefined : amountHint}
                value={p.raw}
                set={(raw) => part(i, { raw })}
              />
            )}
            {!i && !player && review?.rules.pool && review.results.some((r) => r.details[0].needed) && (
              <button
                className="gm-button"
                type="button"
                onClick={() => setStrike(prepareEnemyStrike(encounter, heroes, s, s, true))}
              >
                {t('Rolar de novo', 'Reroll')}
              </button>
            )}
            {!i && !player && review?.rules.average !== undefined && (
              <button className="gm-button" type="button" onClick={() => part(i, { raw: review.rules.average })}>
                {t('Média', 'Avg')} {review.rules.average}
              </button>
            )}
            {review?.results.some((r) => r.details[i].weak && r.details[i].needed) && (
              <Amount label={t('Dado extra', 'Extra die')} min={1} value={p.weak} set={(weak) => part(i, { weak })} />
            )}
            {i > 0 && (
              <button
                className="text-button"
                type="button"
                aria-label={t('Excluir componente', 'Remove component')}
                onClick={() => set({ parts: s.parts.filter((_, index) => index !== i) })}
              >
                ×
              </button>
            )}
          </div>
        ))}
      {showAdjustments && (
        <details>
          <summary>{t('Ajustes opcionais', 'Optional adjustments')}</summary>
          {showDamage && !restore && (
            <>
              <div className="gm-strike-line">
                <Amount
                  label={t('Bônus', 'Bonus')}
                  hint={bonus}
                  min={-999}
                  value={s.bonus}
                  set={(v) => set({ bonus: v })}
                />
                <Amount
                  label={t('Ignorar Arm.', 'Ignore armor')}
                  value={s.piercing}
                  set={(piercing) => set({ piercing })}
                />
                <label>
                  {t('Metal', 'Metal')}
                  <select value={s.metal ?? ''} onChange={(e) => set({ metal: e.target.value })}>
                    <option value="">—</option>
                    <option value="silver">{t('Prata', 'Silver')}</option>
                    <option value="adamant">{t('Adamante', 'Adamant')}</option>
                    <option value="cold-iron">{t('Ferro frio', 'Cold iron')}</option>
                  </select>
                </label>
              </div>
              <label>
                <input type="checkbox" checked={!!s.relic} onChange={(e) => set({ relic: e.target.checked })} />
                {t('Ataque de Relíquia', 'Relic attack')}
              </label>
              {diceMatter && (
                <div className="gm-strike-line">
                  {s.parts.map((p, i) => (
                    <Amount
                      key={i}
                      label={
                        t('Quantidade de dados de dano', 'Number of damage dice') +
                        (s.parts.length > 1 ? ' · ' + (i + 1) : '')
                      }
                      min={1}
                      value={p.dice}
                      set={(v) => part(i, { dice: v })}
                    />
                  ))}
                </div>
              )}
              <button
                type="button"
                className="text-button"
                onClick={() => set({ parts: [...s.parts, { type: 'untyped' }] })}
              >
                {t('+ Outro tipo de dano', '+ Another damage type')}
              </button>
            </>
          )}
          {spell && (
            <div className="gm-strike-line">
              {(review?.canSurge || s.arcaneSurge) && <label><input type="checkbox" checked={!!s.arcaneSurge}
                onChange={event => set({arcaneSurge:event.currentTarget.checked,mana:undefined})}/>
                {t('Surto Arcano','Arcane Surge')}</label>}
              {(review?.canQuicken || s.quickening) && <label><input type="checkbox" checked={!!s.quickening}
                onChange={event => set({quickening:event.currentTarget.checked,mana:undefined})}/>
                {t('Aceleração · abrir mão do Movimento','Quickening · give up Movement')}</label>}
              {hero?.combat?.classId === 'sorcerer' && (
                <Amount label={t('Pagar em PV', 'Spend HP')} value={s.tap} set={(tap) => set({ tap })} />
              )}
            </div>
          )}
        </details>
      )}
      {s.targets.map((r) => {
        const key = gmRecipientKey(r)
        const monster = r.type==='creature' ? encounter.enemies.find(e=>e.id===r.id) : undefined
        const arms = monster ? winterArms(monster) : []
        const row = review?.results.find((v) => gmRecipientKey(v.target) === key)
        const patch = (change: Partial<StrikeTarget>) => target(key, change)
        const test = row?.defense
        const signed = (n: number) => (n > 0 ? '+' + n : String(n))
        const diff = row?.hp != null && row.next != null ? row.next - row.hp : undefined
        return (
          <section key={key} className="gm-strike-row" data-resolved={row && !row.unresolved ? true : undefined}>
            {(!chosen || row && !row.unresolved) && <div className="gm-strike-title">
              {!chosen && <strong>{r.name}</strong>}
              <span>{row && !row.unresolved && (restore ? t('Cura', 'Healing')
                : spell && !review?.deals && row.result === 'contact' ? t('Efeito', 'Effect') : feedback[row.result][side])}</span>
              {!chosen && removeTarget(r)}
            </div>}
            {arms.length>0 && player && (attack || showDamage) && <label>{t('Mirar','Aim')}
              <select value={r.arm ?? ''} onChange={event=>patch({arm:Number(event.target.value)||undefined})}>
                <option value="">{t('Corpo','Body')}</option>
                {arms.map(n=><option key={n} value={n}>{t('Braço','Arm')} {n} · {monster?.profileId==='titio-boneco'?'−1 · 2+':'−3 · 6+'}</option>)}
              </select>
            </label>}
            {row?.magicWard && (s.roll===undefined ? <small>{t('Proteção mágica · −d4 no teste','Magic Ward · −d4 to check')}</small> : <Amount label={t('Proteção mágica · penalidade d4','Magic Ward · d4 penalty')} value={r.wardPenalty} set={wardPenalty=>patch({wardPenalty})}/>)}
            {winterProtection(encounter,monster) && <small>{t('Imortal do Inverno · mínimo 1 PV','Immortal · minimum 1 HP')}</small>}
            {missile && multiple && <>
              {s.targets[0] === r ? <small>{t('Projéteis restantes', 'Remaining missiles')}: {review?.allocations[0] ?? 0}</small> :
                <Amount label={t('Projéteis', 'Missiles')} min={1} max={(dice?.count ?? 0)-s.targets.length+1}
                  value={r.bolts} hint={1} set={bolts => patch({bolts})} />}
              <Amount label={damageLabel} value={r.damage} set={(damage) => patch({ damage })} />
            </>}
            {row?.flankers.length ? <small className="gm-flank-note">
              <strong>{row.flankers.length===1?t('Flanqueado · Bravata','Flanked · Bravado'):t('Flanqueado','Flanked')}</strong>
              {row.vulnerable && (player
                ? t(' · Vulnerável · Vantagem no ataque', ' · Vulnerable · Favor on attack')
                : s.action.save === 'reflex' && r.type === 'hero' && heroes.find(h => h.id === r.id)?.combat?.ignoresReflexHinder
                  ? t(' · Vulnerável · Ignora Desvantagem em Reflexo', ' · Vulnerable · Ignores Hinder on Reflex')
                  : t(' · Vulnerável · Desvantagem na resistência', ' · Vulnerable · Hinder on the save'))}
              {t(' · +2 de dano por ataque · ',' · +2 damage per attack · ')}
              {row.flankers.map(p=>heroes.find(h=>h.id===p.heroId)?.name||encounter.enemies.find(e=>e.id===p.enemyId)?.name||p.name||'#'+p.id).join(', ')}
            </small>:null}
            {row?.hindered && <small>{player
              ? t('Atacante flanqueado · Desvantagem no ataque', 'Flanked attacker · Hinder on attack')
              : t('Atacante flanqueado · Vantagem na resistência', 'Flanked attacker · Favor on the save')}</small>}
            {row?.token && outside(row.token) && (
              <small className="warning">
                {t('Fora do alcance ou linha bloqueada.', 'Outside range or line blocked.')}
              </small>
            )}
            {(!row?.token || !review?.source) && (
              <small>{t('Sem marcador para o efeito no mapa.', 'Missing marker for map effect.')}</small>
            )}
            {!player && s.action.save && (
              <small>
                {
                  { reflex: t('Reflexo', 'Reflex'), fortitude: t('Fortitude', 'Endure'), will: t('Vontade', 'Will') }[
                    s.action.save
                  ]
                }
                {test?.outcome &&
                  ' · ' +
                    (test.outcome === 'pass'
                      ? t('Sucesso', 'Pass')
                      : test.outcome === 'critical'
                        ? t('Crítico', 'Critical')
                        : t('Falha', 'Fail'))}
              </small>
            )}
            {!player && !s.manual && !s.action.alwaysHits && !test?.hints.unable && (
              <Check label={t('Defesa', 'Defense')} dc={test?.difficulty} report={r} set={patch} />
            )}
            {test?.rules.secondary && test.outcome === 'fail' && (
              <label>
                {t('Teste adicional', 'Second save')} · {{reflex:t('Reflexo','Reflex'),fortitude:t('Fortitude','Endure'),will:t('Vontade','Will')}[test.rules.secondary]}
                <select
                  value={r.secondary ?? ''}
                  onChange={(e) => patch({ secondary: (e.target.value as Report['outcome']) || undefined })}
                >
                  <option value="">—</option>
                  <option value="pass">{t('Sucesso', 'Pass')}</option>
                  <option value="fail">{t('Falha', 'Fail')}</option>
                  <option value="critical">{t('Crítico', 'Critical')}</option>
                </select>
              </label>
            )}
            {row && (!attack || !!s.outcome) && (
              <>
                {!!row.ward && !row.magicWard && (
                  <small>
                    {t('Proteção mágica', 'Magic Ward')} +{row.ward}
                  </small>
                )}
                {row.hit && review?.deals && (!attack || !row.unresolved) && (
                  <small>
                    {row.details
                      .map((d, i) =>
                        [
                          s.parts.length > 1 && d.type !== 'untyped' && impacts[d.type][side],
                          d.raw ?? '?',
                          d.immune && feedback.immune[side],
                          d.absorbed && feedback.absorb[side],
                          d.weak && feedback.weak[side] + ' +' + (s.parts[i].weak ?? '?'),
                          !!d.bonus && signed(d.bonus),
                          !!d.penalty && t('Medo −', 'Fear −') + d.penalty,
                          !!d.reduction && t('Redução −', 'Reduction −') + d.reduction,
                          d.half && t('Resistência ½', 'Resistance ½'),
                        ]
                          .filter((v) => v !== false)
                          .join(' '),
                      )
                      .join(' + ')}
                    {test?.halfDamage && t(' · Teste ½', ' · Save ½')}
                    {!restore &&
                      !row.details.every((d) => d.immune || d.absorbed) &&
                      t(' · Armadura ', ' · Armor ') + signed(-row.shield)}
                    {!!r.reduction && t(' · Redução −', ' · Reduction −') + r.reduction}
                    {!row.unresolved && !restore && r.final === undefined && !row.gain && ' = ' + row.damage}
                    {r.final !== undefined && t(' · Mestre ', ' · GM ') + r.final}
                    {row.floor && r.final === undefined && t(' · Mín. 1 PV', ' · Min 1 HP')}
                  </small>
                )}
                {!restore && review?.deals && row.hit && <GmWardReaction controls={ward} target={recipients.find(v=>gmRecipientKey(v)===key)}
                  reduce={n=>patch({reduction:(r.reduction??0)+n})}/>}
                {row.condition && (
                  <small>
                    {statusRules[row.condition][lang].name}
                    {row.countdown ? ' · Cd' + row.countdown : ''}
                  </small>
                )}
                {row.immune && <small>{t('Imune ao estado', 'Immune to condition')}</small>}
                {row.slow && <small>{t('Movimento −4 m', 'Speed −10 ft')}</small>}
                {!!row.cleanup.length && (
                  <small>
                    {t('Remover e proteger · ', 'Clear and protect · ') +
                      row.cleanup.map((c) => statusRules[c][lang].name).join(', ')}
                  </small>
                )}
                {row.hp == null && review?.deals && (
                  <small className="warning">{t('Defina os PV do alvo na mesa.', 'Set target HP on the table.')}</small>
                )}
              </>
            )}
            {(showAdjustments || !attack || (row && !row.unresolved)) && <div className="gm-strike-title">
              {showAdjustments && !raise && (
                <details>
                  <summary>{t('Ajustar alvo', 'Adjust target')}</summary>
                  {showDamage && <><div className="gm-strike-line">
                    {(!attack || multiple || r.damage !== undefined) && (
                      <Amount
                        label={t('Valor individual', 'Individual amount')}
                        value={r.damage}
                        hint={s.parts[0].raw}
                        set={(damage) => patch({ damage })}
                      />
                    )}
                    {!restore && (
                      <>
                        <Amount
                          label={t('Armadura', 'Armor')}
                          value={r.armor}
                          hint={row?.shield}
                          min={-999}
                          set={(armor) => patch({ armor })}
                        />
                        <Amount
                          label={t('Redução', 'Reduction')}
                          value={r.reduction}
                          set={(reduction) => patch({ reduction })}
                        />
                      </>
                    )}
                  </div>
                  <div className="gm-strike-line">
                    {!restore && (
                      <label>
                        {t('Defesa primária', 'Primary defense')}
                        <select
                          value={r.defense ?? ''}
                          onChange={(e) => patch({ defense: (e.target.value as StrikeTarget['defense']) || undefined })}
                        >
                          <option value="">{t('Da ficha', 'From profile')}</option>
                          {(['normal', 'half', 'weak', 'immune', 'absorb'] as const).map((v) => (
                            <option key={v} value={v}>
                              {v === 'normal' ? 'Normal' : feedback[v === 'half' ? 'resist' : v][side]}
                            </option>
                          ))}
                        </select>
                      </label>
                    )}
                    <Amount
                      label={t('Valor final', 'Final amount')}
                      value={r.final}
                      set={(final) => patch({ final })}
                    />
                  </div></>}
                  <div className="gm-strike-line">
                    <label>
                      {t('Estado', 'Condition')}
                      <select
                        value={r.condition ?? ''}
                        onChange={(e) =>
                          patch({ condition: (e.target.value as StrikeTarget['condition']) || undefined })
                        }
                      >
                        <option value="">{t('Da ação', 'From action')}</option>
                        <option value="none">{t('Nenhum', 'None')}</option>
                        {Object.entries(statusRules).map(([id, status]) => (
                          <option key={id} value={id}>
                            {status[lang].name}
                          </option>
                        ))}
                      </select>
                    </label>
                    <Amount
                      label={t('Rodadas', 'Rounds')}
                      value={r.duration}
                      min={1}
                      set={(duration) => patch({ duration, countdown: undefined })}
                    />
                    <label>
                      Cd
                      <select
                        value={r.countdown ?? ''}
                        onChange={(e) =>
                          patch({
                            countdown: (+e.target.value as StrikeTarget['countdown']) || undefined,
                            duration: undefined,
                          })
                        }
                      >
                        <option value="">—</option>
                        {gmCountdownFaces.map((n) => (
                          <option key={n}>{n}</option>
                        ))}
                      </select>
                    </label>
                  </div>
                  {row?.zombie && (
                    <label>
                      <input
                        type="checkbox"
                        checked={!!r.sunlight}
                        onChange={(e) => patch({ sunlight: e.target.checked })}
                      />
                      {t('Luz solar', 'Sunlight')}
                    </label>
                  )}
                </details>
              )}
              <output>
                {!row || row.unresolved
                  ? attack
                    ? null
                    : t('Pendente', 'Pending')
                  : raise && review?.bodies && monster ? t('Aliado · PV ', 'Ally · HP ') +
                    review.bodies.enemies.find(enemy=>enemy.id===monster.id)?.hp
                  : diff != null && (diff !== 0 || showDamage) && t('PV ', 'HP ') + row.hp + ' → ' + row.next + ' (' + signed(diff) + ')'}
              </output>
            </div>}
          </section>
        )
      })}
      {spell && review && (
        <small>
          {info ? info[lang === 'en' ? 'original' : 'name'] : spell}
          {review.tap ? ' + ' + review.tap + t(' PV', ' HP') : ''}
          {!!review.recovered && t(' · Cura do conjurador +', ' · Caster healing +') + review.recovered}
          {!!review.refund && t(' · Reembolso ', ' · Refund ') + review.refund}
          {result === 'fail' && t(' · Falha também consome recursos', ' · Failure also costs resources')}
        </small>
      )}
      {spell && !s.resourcesOnly &&
        s.mode !== 'damage' &&
        !restore &&
        !['burn', 'freeze', 'frostburn', 'zap', 'missile', 'fear', 'apoplex', 'color', 'confuse', 'leech', 'ward', 'raise', 'aqua', 'polymorph', 'gas'].includes(spell) && (
          <small>
            {t(
              'Confira a descrição. Ajuste estados e efeitos especiais por alvo.',
              'Check the description. Adjudicate conditions and special effects per target.',
            )}
          </small>
        )}
      {missile && review?.allocations.some(count => count < 1 || !Number.isSafeInteger(count)) && (
        <small className="warning">{t('Adicione um dado por projétil extra.', 'Add one die per extra missile.')}</small>
      )}
      {unusual && <small className="warning">{t('Posição fora do alcance ou sem linha de visão.', 'Position out of range or out of sight.')}</small>}
      {review?.limited && (
        <label className="warning">
          <input type="checkbox" checked={!!s.override} onChange={(e) => set({ override: e.target.checked })} />
          {t('Autorizar exceção de limite, preparo ou recarga', 'Override limit, readiness or recharge')}
        </label>
      )}
      {review?.insufficient && (
        <small className="warning">{t('Recursos insuficientes', 'Insufficient resources')}</small>
      )}
      {!review && !blocked && (
        <small className="warning">
          {t('Confira os valores e as opções da ação.', 'Check values and action options.')}
        </small>
      )}
      {review?.collateral && <output className="gm-resolution-receipt">{review.collateral.target.name} · {t("PV", "HP")} {review.collateral.hp} → {review.collateral.next}</output>}
      <div className="gm-strike-line gm-strike-buttons">
        <button className="gm-button" type="button" onClick={cancel}>
          {t('Cancelar', 'Cancel')}
        </button>
        <button className="gm-button gm-confirm-strike" type="button" disabled={blocked || !review?.ready} onClick={confirm}>
          {spell
            ? s.resourcesOnly ? t('Confirmar custo', 'Confirm cost') : t('Confirmar magia', 'Confirm spell')
            : s.manual
              ? t('Confirmar dano', 'Confirm damage')
              : t('Confirmar ataque', 'Confirm attack')}
          {multiple ? ' · ' + s.targets.length : ''}
          {!freeMode && exception && !s.resourcesOnly && <small> · {t('Continuar mesmo assim','Proceed anyway')}</small>}
        </button>
      </div>
    </div>
  )
}
