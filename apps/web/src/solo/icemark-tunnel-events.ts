import type { Text } from './catalog'

export type TunnelFight = 'undead' | 'necromancer' | 'frostRats' | 'nightleeches' | 'wolfshadows'
type TunnelEvent = {
  label: Text
  guide: Text
  fatigue?: -1 | 1
  delay?: 4
  shelter?: true
  fight?: TunnelFight
  roll?: 6
  guided?: true
  toll?: 5 | 10
}

// Each row covers two percentile faces. Mechanics specific to Icemark are adapted in the guide.
const events: readonly TunnelEvent[] = [
  { label: ['Símbolos vermelhos', 'Red symbols'], guide: ['Um necromante e seus servos esqueletos bloqueiam o caminho.', 'A necromancer and skeleton servants bar the way.'], fight: 'necromancer' },
  { label: ['Silêncio opressivo', 'Oppressive silence'], guide: ['A companhia avança na escuridão.', 'The company presses on in the dark.'] },
  { label: ['Poço estreito', 'Narrow pit'], guide: ['Sorteie um integrante. Teste Reflexos para evitar a queda e d6 de dano.', 'Randomly select one member. A Reflex Save avoids falling and taking d6 damage.'], guided: true },
  { label: ['Canto fúnebre', 'Funeral song'], guide: ['Uma voz inquietante ecoa nas paredes.', 'A disquieting song echoes down the passage.'], fatigue: 1 },
  { label: ['Marca dos Sábios', 'Mark of the Wise'], guide: ['Quem tocar o símbolo azul pode recuperar d6 PV. Escolha quem se aproxima.', 'Anyone who touches the blue symbol can regain d6 HP. Choose who approaches.'], guided: true },
  { label: ['Poço de vozes', 'Well of voices'], guide: ['Um integrante testa Vontade. Em êxito recupera d6 PV. Na falha, escolha um companheiro para sofrer d6 de dano.', 'One member makes a Will Save. On a success they regain d6 HP. On a failure, choose a companion to take d6 damage.'], guided: true },
  { label: ['Esqueleto de mineiro', 'Miner’s skeleton'], guide: ['O mineiro carrega uma runa. Identifique-a na T27 e registre o achado.', 'The miner carries a rune. Identify it on T27 and record the find.'], guided: true },
  { label: ['Espectros nas paredes', 'Spectres in the walls'], guide: ['Mortos-vivos tomam forma e atacam.', 'Undead take shape and attack.'], fight: 'undead' },
  { label: ['Cogumelos azuis', 'Blue mushrooms'], guide: ['Escolha se alguém come. Role d6. Em 1, quem comeu testa Fortitude contra veneno. Em 2–6, ganha d6 PV.', 'Decide who eats. Roll d6. On 1, those who ate make an Endure Save against poison. On 2–6, they regain d6 HP.'], guided: true },
  { label: ['Corredor dos enforcados', 'Corridor of the hanged'], guide: ['A passagem estreita entre cadáveres desgasta a companhia.', 'The narrow corridor between bodies exhausts the company.'], fatigue: 1 },
  { label: ['Tochas apagadas', 'Extinguished torches'], guide: ['Uma enxurrada apaga as chamas. Registre como a companhia repõe a luz.', 'A torrent extinguishes the flames. Record how the company restores light.'], guided: true },
  { label: ['Fresta de luz', 'Crack of daylight'], guide: ['Uma abertura traz luz do dia e ar fresco.', 'An opening lets in daylight and fresh air.'], fatigue: -1 },
  { label: ['Baú na câmara lateral', 'Chest in a side chamber'], guide: ['Role d6. 1 rende d10 rações, 2 d10 tochas, 3 d6 poções da T26, 4–5 três pós da T28, 6 uma runa da T27.', 'Roll d6. 1 yields d10 rations, 2 d10 torches, 3 d6 T26 potions, 4–5 three T28 dusts, 6 one T27 rune.'], guided: true },
  { label: ['Passagem inundada', 'Flooded passage'], guide: ['Lama e gelo chegam à altura dos ombros.', 'Mud and ice rise to shoulder height.'], fatigue: 1 },
  { label: ['Curva dos mortos', 'Bend of the dead'], guide: ['Um bando de mortos-vivos espera atrás da curva.', 'An Undead warband waits around the bend.'], fight: 'undead' },
  { label: ['Teto desabando', 'Ceiling collapse'], guide: ['Cada integrante testa Reflexos. Quem falhar sofre d6 de dano.', 'Each member makes a Reflex Save. On a failure they take d6 damage.'], guided: true },
  { label: ['Névoa verde', 'Green mist'], guide: ['Cada integrante testa Fortitude contra o veneno da névoa. Registre quem ficou Enjoado.', 'Each member makes an Endure Save against the poisonous mist. Record who becomes Sickened.'], guided: true },
  { label: ['Pedra cortante', 'Jagged stone'], guide: ['Escolha um integrante para sofrer Sangramento e atualize a ficha.', 'Choose one member to suffer Bleeding and update the sheet.'], guided: true },
  { label: ['Mercador dos túneis', 'Tunnel trader'], guide: ['O anão oferece cinco rações por 3 pratas, cinco tochas por 2 ou cinco bandagens por 3. Uma compra também rende uma runa da T27.', 'The dwarf offers five rations for 3 silver, five torches for 2, or five bandages for 3. A purchase also earns a T27 rune.'], guided: true },
  { label: ['Porta bloqueada', 'Blocked door'], guide: ['Arrombe a porta. Em 1–3 o caminho fica livre. Em 4–6 o barulho chama sanguessugas noturnas.', 'Break down the door. On 1–3 the passage is clear. On 4–6 the noise draws nightleeches.'], roll: 6 },
  { label: ['Jatos de fogo', 'Jets of flame'], guide: ['Cada integrante testa Reflexos ou sofre d6 de dano de fogo.', 'Each member makes a Reflex Save or takes d6 fire damage.'], guided: true },
  { label: ['Ratos da geada', 'Frost rats'], guide: ['Os ecos amplificam os passos de d6 + 2 ratos que cercam a companhia.', 'Echoes amplify the feet of d6 + 2 rats surrounding the company.'], fight: 'frostRats', roll: 6 },
  { label: ['Entulho no túnel', 'Tunnel rubble'], guide: ['Limpar o entulho acrescenta um dia ao percurso e desgasta a companhia.', 'Clearing the rubble adds one day to the crossing and exhausts the company.'], delay: 4, fatigue: 1 },
  { label: ['Runas raspadas', 'Defaced runes'], guide: ['Símbolos desconhecidos cobrem as antigas runas. A companhia prossegue.', 'Unknown symbols cover the old runes. The company moves on.'] },
  { label: ['Restos de uma expedição', 'Remnants of an expedition'], guide: ['Role d6. 1–2 rende d10 pratas, 3–4 uma bússola, 5–6 uma runa da T27.', 'Roll d6. On 1–2 find d10 silver, on 3–4 a compass, on 5–6 a T27 rune.'], guided: true },
  { label: ['Beirada sobre o ossário', 'Ledge above the ossuary'], guide: ['Cada integrante testa Reflexos. O primeiro a falhar sofre d3 de dano. Use e perca uma corda com gancho para voltar ou explore a caverna baixa de mortos-vivos, Tamanho d6 e Perigo Baixo.', 'Each member makes a Reflex Save. The first to fail takes d3 damage. Spend a grappling rope to climb back or explore the Undead cave below, Size d6 and Low Danger.'], guided: true },
  { label: ['Tremor distante', 'Distant rumble'], guide: ['Caem algumas pedras. O túnel volta ao silêncio.', 'A few rocks fall. The tunnel grows quiet again.'] },
  { label: ['Curandeiro do túnel', 'Tunnel healer'], guide: ['O eremita trata as feridas. Cada integrante pode recuperar d6 PV.', 'A hermit tends the wounds. Each member can regain d6 HP.'], guided: true },
  { label: ['Câmara dos ossos', 'Chamber of bones'], guide: ['Ossos erguem-se e formam um bando de mortos-vivos.', 'Bones rise to form an Undead warband.'], fight: 'undead' },
  { label: ['Altar de pedra', 'Stone altar'], guide: ['O calor do altar alivia a Fadiga da companhia.', 'The altar’s warmth relieves the company’s Fatigue.'], fatigue: -1 },
  { label: ['Porta oculta', 'Hidden door'], guide: ['Teste Detecção. Em êxito, a porta revela um baú com uma runa da T27.', 'Make a Detect Check. On a success, the door reveals a chest with a T27 rune.'], guided: true },
  { label: ['Ratos nas mochilas', 'Rats in the packs'], guide: ['Ratos cegos roem duas rações. Distribua a perda entre as cargas.', 'Blind rats chew through two rations. Allocate the loss among the loads.'], guided: true, fatigue: 1 },
  { label: ['Ruído metálico', 'Metallic clang'], guide: ['O barulho cessa além do alcance da luz.', 'The sound stops beyond the light.'] },
  { label: ['Acampamento abandonado', 'Abandoned camp'], guide: ['Se vasculhar, role d6. Em 4–6 escolha entre d6 tochas ou d3 rações.', 'If you search, roll d6. On 4–6 choose either d6 torches or d3 rations.'], guided: true },
  { label: ['Feições na pedra', 'Faces in the stone'], guide: ['Dois integrantes brigam. Escolha qual sofre d6−1 de dano, mínimo 1.', 'Two members fight. Choose who takes d6−1 damage, minimum 1.'], guided: true },
  { label: ['Correntes na escuridão', 'Chains in the dark'], guide: ['Mortos-vivos saem da escuridão.', 'Undead step out of the darkness.'], fight: 'undead' },
  { label: ['Rastejo sufocante', 'Suffocating crawlspace'], guide: ['A passagem exige rastejar entre lama e pedras.', 'The passage requires crawling through mud and stone.'], fatigue: 1 },
  { label: ['Chuva de pedras', 'Falling stones'], guide: ['Cada integrante testa Reflexos. Na falha sofre d3 de dano.', 'Each member makes a Reflex Save. On a failure they take d3 damage.'], guided: true },
  { label: ['Cofre na alcova', 'Coffer in an alcove'], guide: ['O cofre contém d6 pratas, d3 rações e uma runa da T27.', 'The coffer contains d6 silver, d3 rations, and a T27 rune.'], guided: true },
  { label: ['Pedágio da velha', 'The old woman’s toll'], guide: ['Pague 10 pratas ou enfrente a necromante e seus servos esqueletos.', 'Pay 10 silver or face the necromancer and her skeleton servants.'], toll: 10 },
  { label: ['Cartógrafa cega', 'Blind cartographer'], guide: ['Por 5 pratas, ela indica uma passagem segura, alivia Fadiga e evita o próximo evento.', 'For 5 silver she marks a safe passage, relieves Fatigue, and skips the next event.'], toll: 5 },
  { label: ['Santuário dos Sábios', 'Shrine of the Wise'], guide: ['A companhia pode repousar brevemente no santuário. Registre o descanso e a recuperação de d6 PV por integrante.', 'The company can rest briefly in the shrine. Record the rest and d6 HP restored per member.'], guided: true },
  { label: ['Ponte sobre a fenda', 'Bridge over a chasm'], guide: ['Cada integrante testa Reflexos para atravessar. Na falha, sofre d6 de dano.', 'Each member makes a Reflex Save to cross. On a failure they take d6 damage.'], guided: true },
  { label: ['Reserva escondida', 'Hidden supplies'], guide: ['A reserva contém d6 tochas, d6 rações e d6 pratas.', 'The cache contains d6 torches, d6 rations, and d6 silver.'], guided: true },
  { label: ['Câmara imunda', 'Filthy chamber'], guide: ['Role d6 para abrir a câmara. Em 1–5 há d6 tochas, d3 rações e uma runa da T27. Em 6, surgem mortos-vivos.', 'Roll d6 to open the chamber. On 1–5 find d6 torches, d3 rations, and a T27 rune. On 6, Undead emerge.'], roll: 6, guided: true },
  { label: ['Escada congelada', 'Frozen stairs'], guide: ['Mortos-vivos descem os degraus cobertos de gelo.', 'Undead descend the ice-covered stairs.'], fight: 'undead' },
  { label: ['Poço de ar fresco', 'Fresh-air shaft'], guide: ['A corrente de ar dá algum alívio à companhia.', 'The current of fresh air gives the company some relief.'], fatigue: -1 },
  { label: ['Movimento além da luz', 'Movement beyond the light'], guide: ['A companhia avança sob a tensão de uma presença invisível.', 'The company advances under the strain of an unseen presence.'], fatigue: 1 },
  { label: ['Cristais na parede', 'Crystals on the wall'], guide: ['Se decidir retirá-los com cuidado, recolha d3 cristais de gelo.', 'If you decide to extract them carefully, gather d3 Ice Crystals.'], guided: true },
  { label: ['Junção anã esquecida', 'Forgotten dwarven junction'], guide: ['Um caminho seguro alivia a Fadiga e protege a companhia do próximo evento.', 'A safe passage relieves Fatigue and protects the company from the next event.'], fatigue: -1, shelter: true },
]

export const tunnelEvent = (result: number) => events[Math.ceil(result / 2) - 1]

// T51, pp. 524–525. Indexed by a single d10.
export const tunnelCampEvent = (face: number, nightly: boolean): TunnelEvent => {
  const rows: readonly TunnelEvent[] = [
    { label: ['Acampamento descoberto', 'Camp discovered'], guide: ['Mortos-vivos encontram a companhia durante o descanso.', 'Undead find the company while it is resting.'], fight: 'undead' },
    { label: ['Acampamento descoberto', 'Camp discovered'], guide: ['Mortos-vivos encontram a companhia durante o descanso.', 'Undead find the company while it is resting.'], fight: 'undead' },
    { label: ['Suprimentos estragados', 'Spoiled supplies'], guide: ['Remova d6−2 rações, mínimo 1, das cargas da companhia.', 'Remove d6−2 rations, minimum 1, from the company’s loads.'], guided: true },
    { label: ['Sussurros na escuridão', 'Whispers in the dark'], guide: ['A companhia perde o sono.', 'The company loses sleep.'], fatigue: 1 },
    { label: ['Pedras caem no acampamento', 'Rocks fall on the camp'], guide: ['Cada integrante testa Reflexos ou sofre d6−2 de dano, mínimo 1.', 'Each member makes a Reflex Save or takes d6−2 damage, minimum 1.'], guided: true },
    { label: ['Lobos-sombra', 'Wolfshadows'], guide: ['Os lobos-sombra encontram o acampamento.', 'Wolfshadows find the camp.'], fight: 'wolfshadows' },
    { label: ['Vigília tensa', 'Tense watch'], guide: [nightly ? 'Uma sombra atravessa o acampamento.' : 'Os ecos impedem o descanso.', nightly ? 'A shadow crosses the camp.' : 'Echoes keep the company from resting.'], fatigue: 1 },
    { label: ['Medo no túnel', 'Fear in the tunnel'], guide: [nightly ? 'Um frio sobrenatural acorda todos.' : 'Vozes distantes assustam a companhia.', nightly ? 'Supernatural cold wakes everyone.' : 'Distant voices frighten the company.'], fatigue: 1 },
    { label: ['Bandagens arruinadas', 'Ruined bandages'], guide: ['Se a companhia carrega bandagens, descarte d6 delas.', 'If the company carries bandages, discard d6 of them.'], guided: true },
    nightly
      ? { label: ['Roubo no acampamento', 'Camp theft'], guide: ['Sorteie um integrante e uma posição d5 na mochila. Remova o item, se houver.', 'Randomly select a member and a d5 backpack slot. Remove the item if present.'], guided: true }
      : { label: ['Acampamento inundado', 'Flooded camp'], guide: ['Água escura invade o acampamento.', 'Dark water floods the camp.'], fatigue: 1 },
  ]
  return rows[face - 1]!
}
