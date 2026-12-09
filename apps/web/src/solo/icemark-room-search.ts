import { deriveCharacter } from '@vagabond/domain/character'
import { coin } from '@vagabond/domain/choices'
import type { Decisions } from '@vagabond/domain/choices'
import { planCustomInventoryChange, planInventoryChange } from '@vagabond/domain/sheet-inventory'
import { currentResources } from '@vagabond/domain/sheet-tracking'
import type { Text } from './catalog'
import type { CheckRoll } from './checks'
import { rollPercentile } from './icemark-missions'
import { addIcemarkRune, secretRoomRune } from './icemark-runes'
import { specialLoot } from './icemark-special-loot'

type Stock = { id: string; quantity?: number } | { custom: Text; note?: Text; quantity?: number; slots?: number }
type Find = { detail: Text; stock?: readonly Stock[]; silver?: true; rune?: true; quantity?: 6 | 10; guided?: true; revealsSecret?: true; rollLabel?: Text }
export type RoomSearch = { check: CheckRoll; dice?: number[]; quantity?: number; note?: string; secret?: true; special?: true }
export type RoomSearchReview = { key: string; carrier?: string; note?: string; splitSilver?: true }

// Icemark T49, pp. 520–522. Equipment uses Vagabond's own entries; regional
// objects without an equivalent remain identifiable custom inventory items.
const table: readonly Find[] = [
  { detail: ['Uma porta secreta trancada esconde outra sala.', 'A locked secret door leads to another room.'], revealsSecret: true },
  { detail: ['Um pote de barro guarda uma chave grande e grosseira.', 'A clay pot holds a large, crudely made key.'],
    stock: [{ custom: ['Chave grande da masmorra', 'Large dungeon key'] }] },
  { detail: ['Um arco longo estava escondido sob os detritos.', 'A longbow was hidden beneath the debris.'],
    stock: [{ id: 'longbow' }] },
  { detail: ['Entre pedras e madeira quebrada há um símbolo sagrado.', 'A holy symbol lies among broken wood and stone.'],
    stock: [{ custom: ['Símbolo sagrado frágil', 'Fragile holy symbol'],
      note: ['Pode conceder Vantagem em um teste de Detecção. Remova-o da ficha após o uso.',
        'Can grant Favor on one Detect Check. Remove it from the sheet after use.'] }] },
  { detail: ['Há um machado de batalha escondido entre os detritos.', 'A battleaxe is hidden among the debris.'],
    stock: [{ id: 'battleaxe' }] },
  { detail: ['Ao remover uma pedra, parte da sala desaba. Cada integrante testa Reflexos. Role d6 de dano para quem falhar e registre os efeitos nas fichas.',
    'Removing a stone causes a partial collapse. Every member makes a Reflex Save. Roll d6 damage on a failure and record the effects on the sheets.'], guided: true },
  { detail: ['Entre tecido e cerâmica quebrada há folhas de espinho venenoso.', 'Venomthorn leaves lie among scraps of cloth and broken pottery.'],
    stock: [{ custom: ['Folha de espinho venenoso', 'Venomthorn leaf'] }], quantity: 6 },
  { detail: ['Um embrulho contém rações. Uma alavanca traz o mesmo círculo da porta selada da masmorra.',
    'A parcel contains rations. A lever bears the same circle as the dungeon’s sealed door.'],
    stock: [{ id: 'rations' }], quantity: 6 },
  { detail: ['Bandagens aproveitáveis estavam guardadas em um sarcófago aberto.', 'Usable bandages were stored in an open sarcophagus.'],
    stock: [{ custom: ['Bandagem', 'Bandage'] }], quantity: 6 },
  { detail: ['Há um pequeno feixe de sabugueiro.', 'There is a small bundle of elderwood.'],
    stock: [{ custom: ['Madeira de sabugueiro', 'Elderwood'] }], quantity: 6 },
  { detail: ['Um elmo enferrujado contém moedas de prata.', 'A rusty helm contains silver coins.'], silver: true, quantity: 6 },
  { detail: ['Um baú estreito guarda flechas de reposição e 30 pedras de funda.', 'A narrow chest holds spare arrows and 30 sling stones.'],
    stock: [{ id: 'sling-stone', quantity: 30 }] },
  { detail: ['Uma mochila abandonada contém tochas.', 'An abandoned pack contains torches.'],
    stock: [{ id: 'torch-basic' }], quantity: 6 },
  { detail: ['Flechas disparam da parede. Cada integrante testa Reflexos. Role d6 de dano para quem falhar e registre os efeitos nas fichas.',
    'Arrows shoot from the wall. Every member makes a Reflex Save. Roll d6 damage on a failure and record the effects on the sheets.'], guided: true },
  { detail: ['A busca revelou uma poção. Sua identificação usa a T26 de Icemark.',
    'The search revealed a potion. Identify it using Icemark T26.'] },
  { detail: ['Um embrulho contém folhas de chama doce, ainda mornas.', 'A bundle contains sweetflame leaves, still faintly warm.'],
    stock: [{ custom: ['Folha de chama doce', 'Sweetflame leaf'] }], quantity: 6 },
  { detail: ['Um escudo em forma de pipa estava escondido atrás de móveis quebrados.',
    'A kite shield was hidden behind broken furniture.'], stock: [{ id: 'shield' }] },
  { detail: ['Um mecanismo alto controla a porta fechada. A tentativa requer arco e flechas e produz ruído. O mecanismo e o conteúdo atrás da porta ficam por resolver.',
    'A high mechanism controls the locked door. An attempt requires a bow and arrows and makes noise. The mechanism and what lies behind the door remain unresolved.'] },
  { detail: ['Uma escada escondida desce a um nível de mortos-vivos. A planta desse nível usa 5d6 e o mesmo Perigo.',
    'Hidden stairs lead down to an undead level. Its floor plan uses 5d6 and the same Danger.'] },
]

// Icemark T50, pp. 522–524. Guided outcomes retain the named loot and source steps.
const secretFinds: readonly Find[] = [
  { detail: ['Um baú contém um tesouro especial. Role na T29 e registre o achado na ficha.',
    'A chest contains special treasure. Roll on T29 and record the find on the sheet.'], guided: true },
  { detail: ['Uma Espada Mata-Lobos repousa na sala.', 'A Wolf Slayer Sword rests in the room.'],
    stock: [{ custom: ['Espada Mata-Lobos', 'Wolf Slayer Sword'], slots: 1,
      note: ['Use o perfil de espada longa. Some 1 ao dano contra lobos.', 'Use the longsword profile. Add 1 damage against wolves.'] }] },
  { detail: ['Entre armas partidas há uma Espada Grande Consagrada Feérica.', 'A Fey Consecrated Greatsword lies among broken weapons.'],
    stock: [{ custom: ['Espada Grande Consagrada Feérica', 'Fey Consecrated Greatsword'], slots: 2,
      note: ['Use o perfil de espada grande. Some 1 ao dano contra mortos-vivos.', 'Use the greatsword profile. Add 1 damage against undead.'] }] },
  { detail: ['Um Arco Longo Feérico ficou intacto entre os destroços.', 'A Fey Longbow survived among the wreckage.'],
    stock: [{ custom: ['Arco Longo Feérico', 'Fey Longbow'], slots: 1,
      note: ['Use o perfil de arco longo.', 'Use the longbow profile.'] }] },
  { detail: ['Equipamentos variados estão espalhados pela sala. Role na T11 e registre o achado na ficha.',
    'Assorted equipment is scattered through the room. Roll on T11 and record the find on the sheet.'], guided: true },
  { detail: ['Duas lâminas circulares irrompem das paredes. Cada integrante testa Reflexos. Role d6 de dano para cada falha.',
    'Two circular blades burst from the walls. Every member makes a Reflex Save. Roll d6 damage for each failure.'], guided: true },
  { detail: ['Uma caixa pequena contém cristais gélidos.', 'A small box contains icy crystals.'],
    stock: [{ custom: ['Cristal gélido', 'Icy crystal'] }], quantity: 6 },
  { detail: ['Uma bolsa contém ervas. Role a quantidade, determine o tipo pela T17 e registre as ervas na ficha.',
    'A pouch contains herbs. Roll the quantity, determine the kind on T17, and record the herbs on the sheet.'], quantity: 10, guided: true },
  { detail: ['Um estandarte antigo traz o brasão de um exército do seu povo.', 'An ancient banner carries the crest of an army of your people.'],
    stock: [{ custom: ['Estandarte ancestral', 'Ancestral war banner'], slots: 1,
      note: ['Pode conceder Vantagem em Influência ao liderar pessoas que reconheçam o símbolo.',
        'Can grant Favor on Influence when leading people who recognize the symbol.'] }] },
  { detail: ['Alguém já vasculhou a sala. Tudo que tinha valor foi levado.', 'Someone already searched the room and took everything valuable.'] },
  { detail: ['Uma armadura de couro cravejado ainda está em condições de uso.', 'A suit of studded leather armor is still serviceable.'],
    stock: [{ id: 'medium-armor' }] },
  { detail: ['Um colar com ídolo concede Vantagem na característica sorteada. Role d6. Em 1–2, Força. Em 3, Vontade. Em 4, testes de esforço físico. Em 5–6, Medicina. Registre o colar e o benefício na ficha.',
    'An idol necklace grants Favor on the result rolled on d6. On 1–2, Might. On 3, Will. On 4, physical exertion. On 5–6, Medicine. Record the necklace and benefit on the sheet.'],
    quantity: 6, rollLabel: ['Ídolo', 'Idol'], guided: true },
  { detail: ['Um escudo grande está escondido junto a uma caixa de fragmentos rúnicos.', 'A greatshield is hidden beside a box of runestone fragments.'],
    stock: [{ id: 'greatshield', quantity: 1 }, { custom: ['Fragmento rúnico', 'Runestone fragment'] }], quantity: 6 },
  { detail: ['Uma alavanca aciona espinhos no chão. Cada integrante testa Reflexos. Role d6 de dano para cada falha.',
    'A lever triggers spikes in the floor. Every member makes a Reflex Save. Roll d6 damage for each failure.'], guided: true },
  { detail: ['Uma pedra traz uma runa. Identifique qual é e escolha quem a guarda na carga.',
    'A stone bears a rune. Identify it and choose who carries it.'], quantity: 6, rollLabel: ['Runa', 'Rune'], rune: true },
  { detail: ['Um malho de duas mãos, grande demais para a maioria, ainda pode ser usado.', 'An oversized two-handed maul can still be wielded.'],
    stock: [{ custom: ['Malho gigante', 'Giant maul'], slots: 2,
      note: ['Use o perfil de malho. Cada acerto reduz a Velocidade do alvo em 2 m. Registre o efeito no combate.',
        'Use the maul profile. Each hit reduces the target’s Speed by 5 ft. Record the effect in combat.'] }] },
  { detail: ['A bolsa contém escamas de dragão negro. Role a quantidade. Há também equipamento da T11. Registre o equipamento que decidirem recolher.',
    'A pouch holds black dragon scales. Roll the quantity. There is also equipment from T11. Record what you choose to collect.'],
    stock: [{ custom: ['Escama de dragão negro', 'Black dragon scale'] }], quantity: 6, guided: true },
  { detail: ['Uma Espada Mata-Dragões está escondida na sala.', 'A Dragon Slayer Sword is hidden in the room.'],
    stock: [{ custom: ['Espada Mata-Dragões', 'Dragon Slayer Sword'], slots: 1,
      note: ['Use o perfil de espada longa. Some 1 ao dano contra dragões.', 'Use the longsword profile. Add 1 damage against dragons.'] }] },
  { detail: ['Um baú contém um tesouro especial. Role na T29 e registre o achado na ficha.',
    'A chest contains special treasure. Roll on T29 and record the find on the sheet.'], guided: true },
]

export function roomFind(dice?: readonly number[], secret = false, special = false): Find | undefined {
  if (dice?.length !== 2) return
  if (special && !secret) {
    const { name, silver } = specialLoot(rollPercentile(dice))
    const appraisal: Text = ['Avaliado em ' + silver + ' pratas.', 'Appraised at ' + silver + ' silver.']
    return { detail: [name[0] + ' · ' + appraisal[0], name[1] + ' · ' + appraisal[1]], stock: [{ custom: name, slots: 1,
      note: ['Icemark T29, pp. 469–476. ' + appraisal[0], 'Icemark T29, pp. 469–476. ' + appraisal[1]] }] }
  }
  return (secret ? secretFinds : table)[dice[0]! + dice[1]! - 2]
}

export const carriesRoomFind = (find?: Find) => Boolean(find?.stock || find?.silver || find?.rune)

export function applyRoomFind(choices: Decisions, dice: number[], quantity: number | undefined, key: string, english: boolean, secret = false, special = false) {
  if (choices.tracking?.soloCombatReceipts?.includes(key)) return choices
  const found = roomFind(dice, secret, special)
  if (!found || found.quantity && !quantity || !carriesRoomFind(found)) return
  let updated = choices
  for (const stock of found.stock ?? []) {
    const sheet = deriveCharacter(updated)
    const amount = stock.quantity ?? quantity ?? 1
    if ('id' in stock) {
      const line = sheet.gear.lines.find(line => line.item.id === stock.id && !line.metal)
      const change = planInventoryChange(updated, sheet, { id: stock.id,
        quantity: (line?.quantity ?? 0) + amount, carried: (line?.carried ?? 0) + amount })
      if (change.error) return
      updated = { ...updated, ...change.patch }
    } else {
      const name = stock.custom[english ? 1 : 0]
      const line = sheet.gear.customItems.find(line => stock.custom.includes(line.name))
      const change = planCustomInventoryChange(updated, sheet, { id: line?.id, name: line?.name ?? name,
        note: line?.note ?? stock.note?.[english ? 1 : 0] ?? '', slots: line?.slots ?? stock.slots ?? 0,
        quantity: (line?.quantity ?? 0) + amount, carried: (line?.carried ?? 0) + amount })
      if ('error' in change) return
      updated = { ...updated, ...change.patch }
    }
  }
  if (found.rune) {
    const rune = quantity && secretRoomRune(quantity)
    if (!rune) return
    const carrying = addIcemarkRune(updated, rune, english)
    if (!carrying) return
    updated = carrying
  }
  const currency = found.silver ? currentResources(deriveCharacter(updated), updated.tracking).currency + quantity! * coin.silver : undefined
  if (currency !== undefined && !Number.isSafeInteger(currency)) return
  return { ...updated, tracking: { ...updated.tracking, ...(currency !== undefined && { currency }),
    soloCombatReceipts: [...(updated.tracking?.soloCombatReceipts ?? []), key].slice(-4096) } }
}
