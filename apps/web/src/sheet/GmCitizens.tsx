import { HomebrewIcon } from './RuleMarker'
import { useState, type ReactNode } from 'react'
import { Dices, Users } from 'lucide-react'
import { ancestries } from '@vagabond/rulebook/people'
import { normalizeAppearance, originId } from '@vagabond/domain/appearance'
import { civilianPortrait, jobs, specialNames } from '@vagabond/domain/gm-civilian'
import { givenNames } from '@vagabond/domain/gm-given-names'
import {
  citizens,
  chooseName,
  cultures,
  groups,
  populate,
  randomSeed,
  suggestedPlace,
  type Population,
  type Citizen,
} from '@vagabond/domain/gm-population'
import { gmLimits, type EncounterEdit, type GmEncounter, type GmEnemy, type GmToken } from '@vagabond/domain/gm-table'
import { Sprite } from '../art/Sprite'
import { AppearanceEditor } from '../art/AppearanceEditor'
import { useLanguage, useT } from './language'
import { PlayDialog } from './PlayDialog'
import './gm-citizens.css'

function QuickForm({
  board,
  names,
  close,
  submit,
}: {
  board: GmEncounter
  names: string[]
  close: () => void
  submit: (batch: Citizen[], area: boolean) => void
}) {
  const t = useT(),
    lang = useLanguage() === 'en' ? 1 : 0
  const [opts, set] = useState<Population>(() => ({ seed: randomSeed(), count: 1 }))
  const [custom, setCustom] = useState(false)
  const [previousName, rememberName] = useState('')
  const patch = (p: Partial<Population>) => set({ ...opts, ...p })
  const batch = citizens(board, opts, [...names, previousName])
  const first = batch[0]
  const named = first?.civilian.named
  const suggested = suggestedPlace(board)
  const reroll = () => patch({ seed: randomSeed(), namesSeed: undefined, name: undefined })
  const amount = custom ? 'custom' : String(opts.count)
  const full = board.enemies.length >= gmLimits.enemies || board.tokens.length >= gmLimits.tokens
  return (
    <PlayDialog
      open
      title={t('Criar NPC', 'Create NPC')}
      className="gm-refined-dialog gm-quick-dialog"
      onClose={close}
      footer={
        <>
          <button type="button" className="gm-button" onClick={reroll} disabled={!!named}>
            <Dices size={16} />
            {t('Sortear novamente', 'Reroll')}
          </button>
          <button type="button" className="gm-button" disabled={!first || full} onClick={() => submit(batch, true)}>
            {t('Povoar área', 'Populate area')}
          </button>
          <button type="button" className="button" disabled={!first || full} onClick={() => submit(batch, false)}>
            {t('Adicionar', 'Add')}
          </button>
        </>
      }
    >
      <div className="gm-citizen-form">
        <div className="gm-citizen-look">
          {first && <Sprite portrait={civilianPortrait(first.civilian)} />}
          <label>
            {t('Nome', 'Name')}
            <input
              value={opts.name ?? first?.name ?? ''}
              maxLength={90}
              readOnly={!!named}
              onChange={(e) => patch({ name: e.target.value })}
            />
          </label>
          {!named && (
            <button
              type="button"
              className="gm-button"
              aria-label={t('Sortear só o nome', 'Reroll name only')}
              onClick={() => {
                rememberName(first?.name ?? '')
                patch({ name: undefined, namesSeed: randomSeed() })
              }}
            >
              <Dices size={17} />
            </button>
          )}
        </div>
        <label className="wide">
          {t('Predefinição', 'Preset')}
          <select
            value={opts.preset ?? ''}
            onChange={(e) => {
              const preset = e.target.value as Population['preset']
              setCustom(false)
              set({
                seed: opts.seed,
                preset: preset || undefined,
                count: preset && Object.hasOwn(groups, preset) ? 5 : 1,
              })
            }}
          >
            <option value="">{t('Livre', 'Custom')}</option>
            <optgroup label="Titio do Doce">
              {Object.entries(specialNames).map(([id, name]) => (
                <option key={id} value={id}>
                  {name}
                </option>
              ))}
              {Object.entries(groups).map(([id, [label]]) => (
                <option key={id} value={id}>
                  {label}
                </option>
              ))}
            </optgroup>
          </select>
        </label>
        {!named && (
          <>
            <label>
              <span>{t('Ancestralidade', 'Ancestry')}{ancestries.find(a => a.id === opts.ancestry)?.homebrew && <HomebrewIcon />}</span>
              <select
                aria-label={t('Ancestralidade', 'Ancestry')}
                value={opts.ancestry ?? ''}
                onChange={(e) => patch({ ancestry: (e.target.value as Population['ancestry']) || undefined })}
              >
                <option value="">{t('Aleatória', 'Random')}</option>
                {ancestries.map((a) => (
                  <option key={a.id} value={a.id}>
                    {lang ? a.original : a.name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              {t('Aparência', 'Appearance')}
              <select
                value={opts.gender ?? ''}
                onChange={(e) => patch({ gender: (e.target.value as Population['gender']) || undefined })}
              >
                <option value="">{t('Aleatória', 'Random')}</option>
                <option value="masculine">{t('Masculina', 'Masculine')}</option>
                <option value="feminine">{t('Feminina', 'Feminine')}</option>
              </select>
            </label>
            <label>
              {t('Ocupação', 'Occupation')}
              <select
                value={opts.preset ? 'group' : (opts.job ?? 'resident')}
                onChange={(e) => patch({ preset: undefined, job: e.target.value as Population['job'] })}
              >
                {opts.preset && <option value="group">{t('Do grupo', 'From group')}</option>}
                <option value="local">
                  {t('Sugestão', 'Suggested')} · {suggested[lang]}
                </option>
                {Object.entries(jobs).map(([id, v]) => (
                  <option key={id} value={id}>
                    {v[lang]}
                  </option>
                ))}
              </select>
            </label>
            <label>
              {t('Cultura dos nomes', 'Naming culture')}
              <select
                value={opts.culture ?? ''}
                onChange={(e) => patch({ culture: (e.target.value as Population['culture']) || undefined })}
              >
                <option value="">{t('Automática', 'Automatic')}</option>
                {ancestries.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.id === 'changeling'
                      ? t('Mista', 'Mixed')
                      : cultures[originId(a.id)].map((k) => givenNames[k][0]).join(' · ')}
                  </option>
                ))}
              </select>
            </label>
            <label className="wide gm-neutral">
              <input type="checkbox" checked={!!opts.neutral} onChange={(e) => patch({ neutral: e.target.checked })} />
              {t('Nomes neutros', 'Neutral names')}
            </label>
            <fieldset className="wide">
              <legend>{t('Quantidade', 'Quantity')}</legend>
              {[1, 3, 5, 10, 20, 'custom'].map((n) => (
                <button
                  type="button"
                  className="gm-button"
                  key={n}
                  aria-pressed={amount === String(n)}
                  onClick={() => {
                    setCustom(typeof n === 'string')
                    if (typeof n === 'number') patch({ count: n })
                  }}
                >
                  {typeof n === 'number' ? n : t('Personalizado', 'Custom')}
                </button>
              ))}
              {custom && (
                <input
                  aria-label={t('Quantidade personalizada', 'Custom quantity')}
                  type="number"
                  min={1}
                  max={150}
                  value={opts.count || ''}
                  onChange={(e) => patch({ count: Math.max(0, Math.min(150, Math.floor(+e.target.value))) })}
                />
              )}
            </fieldset>
          </>
        )}
        {full && (
          <p role="alert">
            {t('Limite de participantes ou marcadores atingido.', 'Participant or marker limit reached.')}
          </p>
        )}
      </div>
    </PlayDialog>
  )
}
export function QuickCitizen(props: {
  board: GmEncounter
  names: string[]
  submit: (batch: Citizen[], area: boolean) => void
}) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <button className="gm-button gm-add-citizen" type="button" onClick={() => setOpen(true)}>
        <Users size={15} />+ NPC
      </button>
      {open && (
        <QuickForm
          {...props}
          close={() => setOpen(false)}
          submit={(batch, area) => {
            setOpen(false)
            props.submit(batch, area)
          }}
        />
      )}
    </>
  )
}

export function CivilianInspector({
  enemy,
  token,
  encounter,
  edit,
  remove,
  place,
  children,
}: {
  enemy: GmEnemy
  token?: GmToken
  encounter: GmEncounter
  edit: EncounterEdit
  remove: () => void
  place: ReactNode
  children: ReactNode
}) {
  const t = useT(),
    lang = useLanguage() === 'en' ? 1 : 0
  const c = enemy.civilian!,
    look = civilianPortrait(c)
  const [draft, setDraft] = useState<typeof c.portrait>()
  const [warning, warn] = useState('')
  const patch = (changes: Partial<GmEnemy>, marker?: Partial<GmToken>) =>
    edit(
      (b) => ({
        ...b,
        enemies: b.enemies.map((e) => (e.id === enemy.id ? { ...e, ...changes } : e)),
        tokens: b.tokens.map((p) => (p.enemyId === enemy.id ? { ...p, ...marker, name: changes.name ?? p.name } : p)),
      }),
      true,
      t('Editar NPC', 'Edit NPC')
    )
  const name = () =>
    chooseName(
      originId(look.ancestry),
      look.gender === 'feminine' ? 'feminine' : 'masculine',
      randomSeed(),
      new Set(encounter.enemies.map((e) => e.name.toLowerCase()))
    )
  const publication = token?.publication
  return (
    <div className="gm-citizen-detail">
      <div className="gm-citizen-look">
        <Sprite portrait={look} />
        <label>
          {jobs[c.job][lang]}
          <input
            key={enemy.name}
            aria-label={t('Nome do NPC', 'NPC name')}
            maxLength={90}
            defaultValue={enemy.name}
            onKeyDown={(e) => {
              if (e.key === 'Enter') e.currentTarget.blur()
            }}
            onBlur={(e) => {
              const name = e.target.value.trim()
              if (name && name !== enemy.name) patch({ name })
              else e.target.value = enemy.name
            }}
          />
        </label>
        {!c.named && (
          <button
            className="gm-button"
            type="button"
            aria-label={t('Sortear nome', 'Reroll name')}
            onClick={() => patch({ name: name() })}
          >
            <Dices size={16} />
          </button>
        )}
      </div>
      {c.named === 'captain' && (
        <button
          className="gm-button"
          type="button"
          onClick={() => patch({ civilian: { ...c, revealed: !c.revealed } })}
        >
          {c.revealed
            ? t('Voltar ao disfarce humano', 'Resume human disguise')
            : t('Revelar forma de Ratazana', 'Reveal Ratman')}
        </button>
      )}
      {!c.named && (
        <button className="gm-button" type="button" onClick={() => setDraft(c.portrait)}>
          {t('Editar aparência', 'Edit appearance')}
        </button>
      )}
      {draft && (
        <PlayDialog
          open
          wide
          title={t('Aparência', 'Appearance')}
          onClose={() => setDraft(undefined)}
          footer={
            <button
              className="button"
              type="button"
              onClick={() => {
                patch({ civilian: { ...c, portrait: draft } })
                setDraft(undefined)
              }}
            >
              {t('Salvar', 'Save')}
            </button>
          }
        >
          <AppearanceEditor
            state={draft}
            sheet={{ sprite: draft }}
            change={({ appearance }) =>
              setDraft({ ...draft, appearance: normalizeAppearance({ ...draft, appearance }) })
            }
          />
        </PlayDialog>
      )}
      {token ? (
        <>
          <label>
            <input
              type="checkbox"
              checked={!!publication?.visible}
              onChange={(e) => patch({}, { publication: { ...publication, visible: e.target.checked } })}
            />
            {t('Visível aos jogadores', 'Visible to players')}
          </label>
          <label>
            <input
              type="checkbox"
              checked={!!publication?.showName}
              onChange={(e) => patch({}, { publication: { ...publication, showName: e.target.checked } })}
            />
            {t('Revelar nome', 'Reveal name')}
          </label>
          <label>
            {t('Disposição', 'Disposition')}{' '}
            <select
              value={token.side ?? 'neutral'}
              onChange={(e) => patch({}, { side: e.target.value as GmToken['side'] })}
            >
              <option value="neutral">{t('Neutra', 'Neutral')}</option>
              <option value="party">{t('Aliada', 'Allied')}</option>
              <option value="opposition">{t('Hostil', 'Hostile')}</option>
            </select>
          </label>
        </>
      ) : (
        place
      )}
      {children}
      <div className="gm-inspector-buttons">
        <button
          className="gm-button"
          type="button"
          onClick={() => {
            const copyName = c.named ? enemy.name.slice(0, 84) + ' (2)' : name()
            const next = populate(encounter, [{ name: copyName, civilian: c }])
            if (next === encounter) {
              warn(t('Sem espaço livre.', 'No free space.'))
              return
            }
            const copy = next.tokens.at(-1)!
            copy.publication = token?.publication && { ...token.publication }
            copy.side = token?.side ?? 'neutral'
            edit((b) => (b === encounter ? next : b), true, t('Duplicar NPC', 'Duplicate NPC'))
          }}
        >
          {t('Duplicar NPC', 'Duplicate NPC')}
        </button>
        <button className="gm-button" type="button" onClick={remove}>
          {t('Retirar NPC', 'Remove NPC')}
        </button>
      </div>
      {warning && <small role="alert">{warning}</small>}
    </div>
  )
}
