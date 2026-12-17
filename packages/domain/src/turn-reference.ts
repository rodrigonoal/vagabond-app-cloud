import { elementName } from '@vagabond/rulebook/draconic'
import { statusRules } from '@vagabond/rulebook/status'
import { englishPeopleText } from '@vagabond/rulebook/people-en'
import { nameInLanguage } from '@vagabond/rulebook/editorial-names'
import { perkById, spellById } from './abilities'
import { distanceText, formatDistance } from './distance'
import type { GmHeroCombat } from './gm-hero-combat'
import type { GmCondition } from './gm-table'
import { fatiguePreventsRush } from './sheet-tracking'

export type TurnFacts = {
  combat?: GmHeroCombat
  endure?: number | null
  will?: number | null
  conditions: GmCondition[]
  level: number | null
  speed?: number
  remaining?: number
  spent?: number
  hp?: number | null
  form?: string
  mana?: number | null
}
export const turnGroups = ['action', 'skip', 'speed', 'during', 'outside'] as const
type Group = (typeof turnGroups)[number]
type Entry = { name: string; detail: string; value?: string }

// Match the original (language-independent) titles in shared GM snapshots, including borrowed Jester features.
const triggers: Record<Group, string[]> = {
  action: [
    'Corpse Exploder',
    'Celestial Illuminator',
    'Resourceful',
    'Catalyze',
    'Mix',
    'Virtuoso',
    'Gold Sink',
    'Diamond Hands',
    'Lay on Hands',
    'Stalwart',
    'Muster for Battle',
    'Harpy Flight',
    'Doppelgang',
    'Conjurer',
    'Animal Companion',
    'Familiar',
    'Cryptozoologist',
    'Esoteric Recall',
    'Inspiring Presence',
    'Medic',
    'Provoker',
    'Rally',
    'Ritualist',
    'Sage',
    'Second Wind',
    'Strategist',
    'Telepath',
    'Vituperation',
    'Witchsight',
  ],
  skip: [
    'Conjurer',
    'Celestial Illuminator',
    'Resourceful',
    'Virtuoso',
    'Mockery',
    'Hunter’s Mark',
    'Enspell',
    'Lay on Hands',
    'Quickening',
    'Doppelgang',
    'Animal Companion',
    'Familiar',
    'Cryptozoologist',
    'Deft Hands',
    'Esoteric Recall',
    'Inspiring Presence',
    'Peerless Athlete',
    'Sage',
    'Second Wind',
    'Sharpshooter',
    'Strategist',
    'Telepath',
    'Vituperation',
    'Witchsight',
  ],
  speed: [
    'Aggressor',
    'Rover',
    'Don’t Stop Me Now',
    'Fluid Motion',
    'Skirmisher',
    'Treads Lightly',
    'Wander the Wooded',
    'Amorphous',
    'Jetstream',
    'Spry',
    'Jumper',
  ],
  during: [
    'Audacity',
    'Overtuned',
    'Captivator',
    'Potency',
    'Prima Materia',
    'Eureka',
    'Radiant Healer',
    'Title Holder',
    'Knack',
    'Lucky Streak',
    'Diplomat',
    'Extrovert',
    'Assured Healer',
    'Dusted Knuckle',
    'Gish',
    'Manifold Mind',
    'Sculpt Spell',
    'Spell-Slinger',
    'Widdershins',
    'Grudge Bearer',
    'Rage',
    'Wrath',
    'Bloodthirsty',
    'Rip and Tear',
    'Perfect Goad',
    'Climax',
    'Step Up',
    'Double Time',
    'Feral Shift',
    'Savagery',
    'Beast Mode',
    'Harrying',
    'Deadeye',
    'Bad Medicine',
    'Grit',
    'Headshot',
    'High Noon',
    'Hunter’s Mark',
    'Lethal Precision',
    'Apex Predator',
    'Overheal',
    'Ever-Cure',
    'Revivify',
    'Life-Giver',
    'Arcane Surge',
    'Esoteric Flow',
    'Sword & Sorcery',
    'Fisticuffs',
    'Haymaker',
    'Nimbus',
    'Paragon’s Aura',
    'Divine Resolve',
    'Sneak Attack',
    'Agile Maneuver',
    'Lethal Weapon',
    'Tap',
    'Twinned Spell',
    'Overpowered',
    'Crowd Control',
    'Force Unrelenting',
    'Hex',
    'Soul Link',
    'Misery Business',
    'Page Master',
    'Extracurricular',
    'Archwizard',
    'Naturally Attuned',
    'Beat Rush',
    'Bully',
    'Celestial Illuminator',
    'Heavy Arms',
    'Instant Weapon',
    'Mesmer',
    'Necromancer',
    'Panache',
    'Patience',
    'Ricochet',
    'Sentinel',
    'Steady Aim',
    'Shapechanger',
    'Infesting Burst',
    'Heightened Cognition',
    'Heightened Intellect',
  ],
  outside: [
    'Audacity',
    'Footloose',
    'Captivator',
    'Covering Fire',
    'Shieldmaster',
    'Lethal Weapon',
    'Moxie',
    'Rancor',
    'Rage',
    'Momentum',
    'Evasive',
    'Shooting Irons',
    'Spell Parry',
    'Opportunist',
    'Rope-a-Dope',
    'Crowd Control',
    'Stalwart',
    'Force of Nature',
    'Limit Break',
    'Cross Counter',
    'Quick Draw',
    'Protector',
    'Selfless',
  ],
}
export function turnReference(facts: TurnFacts, english: boolean) {
  const { combat: c, speed, conditions, form } = facts
  const level = facts.level ?? 1
  const t = (pt: string, en: string) => (english ? en : pt)
  const dist = (ft?: number) => (ft === undefined ? '—' : formatDistance(ft, english, true))
  const groups: Record<Group, Entry[]> = { action: [], skip: [], speed: [], during: [], outside: [] }
  const notices = conditions.map((id) => statusRules[id][english ? 'en' : 'pt'])
  const has = (id: GmCondition) => conditions.includes(id)
  const perk = (id: string) => c?.perks.includes(id)
  const fury = has('berserk')
  const unable = has('incapacitated') || has('paralyzed') || has('unconscious') || (c?.fatigue ?? 0) >= 5
  const canMove = !unable && !has('restrained') && speed !== 0
  const skip = canMove && !facts.spent
  const add = (group: Group, name: string, detail: string, value?: string) => {
    if (unable || (group === 'skip' && !skip) || (group === 'speed' && !canMove)) return
    groups[group].push({ name, detail, value })
  }
  const both = (name: string, text: string, value?: string) => {
    add('action', name, text, value)
    add('skip', name, text, value)
  }
  const rules = [...(c?.features ?? []), ...(c?.traits ?? [])]
  const feature = (key: string) => rules.some((rule) => rule.names[1] === key)
  const tier = Math.max(0, Math.floor((level - 2) / 4))
  const half = speed === undefined ? undefined : speed / 2
  const jump = half === undefined ? undefined : half + (feature('Jumper') ? 5 : 0)
  const rushBlocked =
    !canMove ||
    has('prone') ||
    c?.rushBlockedByLoad ||
    fatiguePreventsRush(c?.fatigue, c?.classId === 'barbarian' || perk('endless-stamina'))
  const attacks = c?.attacks.filter((a) => !a.cone) ?? []
  const ranged = attacks.some((a) => a.ranged || a.thrown)
  const defense = attacks.some((a) => a.defense != null)
  const equipped = attacks.filter((a) => a.names[1] !== 'Unarmed')
  const names = (entries: typeof attacks) =>
    entries
      .map((a) =>
        [
          a.names[Number(english)],
          a.damage,
          a.range ? dist(a.range) : '',
          a.difficulty != null ? a.difficulty + '+' : '',
        ]
          .filter(Boolean)
          .join(' · '),
      )
      .join('\n')
  if (form)
    add(
      'action',
      form,
      t(
        'Use as ações da forma. Use suas próprias habilidades só se a forma permitir.',
        'Use form actions. Use your own abilities only if the form allows.',
      ),
    )
  add(
    'action',
    t('Atacar', 'Attack'),
    names(attacks) || t('Faça um Teste com uma arma equipada.', 'Make a Check with an equipped weapon.'),
  )
  if (equipped.length > 1)
    add(
      'during',
      t('Segunda arma', 'Second weapon'),
      t(
        'Ao atacar com duas armas equipadas, ataque com a outra antes do fim do turno.',
        'When attacking with two equipped weapons, attack with the other before your Turn ends.',
      ),
    )
  if (attacks.some((a) => a.grapple))
    add(
      'during',
      t('Agarrar', 'Grapple'),
      t(
        'Troque o dano por agarrar um alvo ao alcance até um tamanho maior. Mover um alvo do seu tamanho ou maior custa o dobro.',
        'Forgo damage to grapple a target in reach up to one Size larger. Moving your Size or larger costs double.',
      ),
    )
  if (attacks.some((a) => a.cleave))
    add(
      'during',
      t('Cutilada', 'Cleave'),
      t('Reduza o dado um tamanho por alvo extra ao alcance.', 'Step the die down once per extra target in reach.'),
    )
  if (attacks.some((a) => a.thrown))
    add(
      'during',
      t('Arremesso', 'Thrown'),
      t(
        'Saque ao atacar. Desvantagem contra alvo Distante.',
        'Draw as part of the attack. Hinder against a Far target.',
      ),
    )
  if (defense)
    add(
      'outside',
      t('Defesa', 'Defense'),
      t(
        'Troque Reflexo por um Teste de ataque. Se passar, reduza o dano pela maior rolagem das armas de Defesa.',
        'Replace Reflex with an Attack Check. On success reduce damage by the highest Defense weapon roll.',
      ),
      attacks
        .filter((a) => a.defense != null)
        .map((a) => a.damage)
        .join(' / '),
    )
  if (canMove) {
    const jumpRule =
      t('Gaste metade da Velocidade. Salto horizontal até ', 'Spend half your Speed. Jump horizontally up to ') +
      dist(jump)
    add('action', t('Saltar', 'Jump'), jumpRule, dist(half))
    add('speed', t('Saltar · Ação', 'Jump · Action'), jumpRule, dist(half))
    if (!rushBlocked)
      add(
        'action',
        t('Correr', 'Rush'),
        t('Ganhe um Movimento adicional neste turno.', 'Gain an extra Move this Turn.'),
        '+' + dist(speed),
      )
    add(
      'speed',
      t('Dividir Movimento', 'Split Move'),
      t(
        'Mova-se antes e depois da Ação. A Velocidade se renova no início do turno.',
        'Move before and after your Action. Speed refreshes at the start of your Turn.',
      ),
      dist(speed),
    )
    if (has('dazed') && !fury)
      add('action', t('Mover', 'Move'), t('Atordoado · mover exige uma Ação.', 'Dazed · moving costs an Action.'))
    const prone = has('prone')
    add(
      'speed',
      prone ? t('Levantar', 'Stand') : t('Deitar', 'Drop Prone'),
      prone ? t('Rastejar custa o dobro.', 'Crawling costs double.') : t('Você fica Caído.', 'You become Prone.'),
      dist(prone && perk('cat-like-reflexes') ? 5 : 10),
    )
    if (prone && perk('peerless-athlete'))
      add('during', t('Levantar', 'Stand'), t('No início do turno, sem Ação.', 'At the start of your Turn, no Action.'))
    if (!feature('Rover') && !feature('Don’t Stop Me Now'))
      add(
        'speed',
        t('Terreno difícil', 'Difficult Terrain'),
        t('Custo dobrado e Vulnerável.', 'Double cost and Vulnerable.') +
          (c?.modes.includes('climb') ? t(' Ignore em escaladas.', ' Ignore when climbing.') : '') +
          (c?.modes.includes('swim') ? t(' Ignore em líquidos.', ' Ignore in liquid.') : ''),
        dist(half),
      )
  }
  if (!fury) {
    if (c?.spells.length) {
      add(
        'action',
        t('Conjurar', 'Cast'),
        [
          c.handsReady === false ? t('Libere as mãos primeiro.', 'Ready your hands first.') : null,
          ...c.spells.map((id) => {
            const spell = spellById.get(id)
            return spell ? nameInLanguage(spell, english) : id
          }),
        ]
          .filter(Boolean)
          .join(' · '),
        [c.castMax != null ? t('Limite ', 'Cast Max ') + c.castMax : '', facts.mana != null ? 'Mana ' + facts.mana : '']
          .filter(Boolean)
          .join(' · '),
      )
      if (c.spells.includes('blink') || feature('Esoteric Flow'))
        add(
          'skip',
          t('Piscar', 'Blink'),
          t(
            'Com o efeito ativo, teleporte-se para um espaço livre visível Próximo por um caminho transitável.',
            'While active, teleport to a visible empty Near space via a passable path.',
          ),
        )
    }
    add(
      'action',
      t('Usar', 'Use'),
      c?.equipment
        ?.filter((row) => row.carried !== 0)
        .map((row) => row.names[Number(english)])
        .join(' · ') || t('Use um objeto.', 'Use an object.'),
    )
    const hold = feature('Stalwart')
      ? t('Até o fim do seu próximo turno.', 'Through the end of your next Turn.')
      : t('Em outro turno desta rodada.', 'On another Turn this Round.')
    add('action', t('Preparar Ação ou Movimento', 'Hold Action or Move'), hold)
    add('outside', t('Executar o que preparou', 'Release held Action or Move'), hold)
    if (skip)
      add(
        'action',
        t('Recuar em grupo', 'Group retreat'),
        t('Cada participante gasta Ação e Movimento.', 'Each participant spends both Action and Move.'),
      )
    both(t('Trocar armas', 'Swap weapons'), t('Mude as armas equipadas.', 'Change equipped weapons.'))
    both(
      t('Montar ou embarcar', 'Mount or board'),
      t(
        'Veículo ou montaria disposta pelo menos um tamanho maior.',
        'Vehicle or willing mount at least one Size larger.',
      ),
    )
    if (has('restrained'))
      add(
        'action',
        t('Escapar se agarrado', 'Escape if grappled'),
        t(
          'Passe em Fortitude ou Reflexo para escapar e recuperar metade da Velocidade.',
          'Pass Endure or Reflex to escape and regain half Speed.',
        ),
      )
    const breath = c?.attacks.find((a) => a.cone)
    if (breath) {
      const checks = [
        facts.endure != null ? t('Fortitude ', 'Endure ') + facts.endure + '+' : '',
        facts.will != null ? t('Vontade ', 'Will ') + facts.will + '+' : '',
      ]
        .filter(Boolean)
        .join(t(' ou ', ' or '))
      add(
        'action',
        t('Preparar sopro', 'Prepare breath'),
        t(
          'Draken · prepare agora para exalar em um turno posterior da mesma Cena.',
          'Draken · prepare now to exhale on a later Turn this Scene.',
        ),
        c?.breathPrepared ? t('Preparado', 'Ready') : undefined,
      )
      both(
        t('Exalar sopro', 'Release breath'),
        t(
          'Somente em turno posterior da mesma Cena após preparar. Fortitude ou Vontade. Cone de ',
          'Only on a later Turn in the same Scene after preparation. Endure or Will. Cone ',
        ) +
          dist(breath.range ?? 15) +
          ' · ' +
          breath.damage +
          (checks ? ' · ' + checks : ''),
        c?.halfDamageType ? elementName(c.halfDamageType, english) : undefined,
      )
    }
  }
  for (const id of new Set(c?.perks)) {
    const p = perkById.get(id)
    if (p)
      rules.push({
        names: [p.name, p.original],
        text: [p.text, p.englishText ?? englishPeopleText[`${p.page}:${p.original}`] ?? p.text],
      })
  }
  const values: Record<string, string | undefined> = {
    'Lay on Hands': '1 Mana · d' + (4 + tier * 2) + ' + ' + level,
    Quickening: t('Limite ', 'Cast Max ') + tier,
    Evasive: dist(10 + tier * 5),
    'Rope-a-Dope': dist(5),
    'Second Wind': 'd6 + ' + (c?.might ?? t('FOR', 'MIT')),
    Aggressor: speed == null ? undefined : dist(speed + 5 * (tier + 1)),
    Spry: speed == null ? undefined : dist(speed * 2),
    'Step Up': (level >= 10 ? 2 : 1) + t('× por rodada', '× per Round'),
    'Arcane Surge': '−' + Math.floor(level / 4) + ' Mana',
    Overheal: '+' + Math.floor(level / 2),
    'Lethal Precision': '+' + Math.floor(level / 4),
    'Diamond Hands': (level >= 8 ? 1250 : 250) + 'g',
    Eureka: 10 - tier + '+',
    'Bad Medicine': t('Margem ', 'Margin ') + (10 - tier) + '+',
    'Spell Parry': t('Margem ', 'Margin ') + (10 - tier) + '+',
    Haymaker: t('Margem ', 'Margin ') + (10 - tier) + '+',
    'Sneak Attack':
      '+' +
      Math.ceil(level / 3) +
      'd4' +
      (feature('Lethal Weapon') ? '!' : '') +
      ' · ' +
      t('Armadura', 'Armor') +
      ' −' +
      Math.ceil(level / 3),
    'Ever-Cure': String(Math.floor(level / 4)),
    'Manifold Mind': '+' + (1 + tier),
    'Grudge Bearer': '+' + Math.floor(level / 4),
    'Sculpt Spell': '−' + Math.floor(level / 4) + ' Mana',
    Moxie: level >= 8 ? 'Cd6' : 'Cd4',
    Conjurer: t('Até ', 'Up to ') + level + t(' DV', ' HD'),
    'Animal Companion': t('Até ', 'Up to ') + level + t(' DV', ' HD'),
    'Covering Fire': t('1 Sorte', '1 Luck'),
    Resourceful: t('1 Sorte · 50s', '1 Luck · 50s'),
  }
  for (const group of turnGroups) {
    if (fury && (group === 'action' || group === 'skip')) continue
    for (const rule of rules) {
      const key = rule.names[1]
      if (!triggers[group].includes(key)) continue
      if (
        !ranged &&
        [
          'Shooting Irons',
          'Quick Draw',
          'Steady Aim',
          'Sharpshooter',
          'Ricochet',
          'Deadeye',
          'High Noon',
          'Bad Medicine',
          'Headshot',
        ].includes(key)
      )
        continue
      if (['Protector', 'Shieldmaster'].includes(key) && !defense) continue
      if (
        (has('dazed') || fury) &&
        ['Harpy Flight', 'Witchsight', 'Telepath', 'Sharpshooter', 'Doppelgang'].includes(key)
      )
        continue
      if (key === 'Beat Rush' && rushBlocked) continue
      if (key === 'Evasive' && !canMove) continue
      if (key === 'Esoteric Recall' && !c?.spellCasting?.some((spell) => !spell.temporary) && !c?.spells.length)
        continue
      const dice = [
        'Prima Materia',
        'Page Master',
        'Extracurricular',
        'Mix',
        'Cryptozoologist',
        'Sage',
        'Heightened Cognition',
        'Heightened Intellect',
      ].includes(key)
      const value = dice && c?.studiedDice != null ? c.studiedDice + t(' dados', ' dice') : values[key]
      add(group, rule.names[Number(english)], distanceText(rule.text[Number(english)], english), value)
    }
  }
  return { groups, notices, unable, canMove, skip, rushBlocked }
}
