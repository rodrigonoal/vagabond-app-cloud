import { BookOpen, Clock3, CloudSun, Map, UserRound, UsersRound } from 'lucide-react'
import type { ReactNode } from 'react'
import { feetPerSquare, formatTravelDistance } from '@vagabond/domain/distance'
import { ProgressClockFace } from '../sheet/ProgressClockFace'
import { useLanguage, useT } from '../sheet/language'
import { assignments } from './catalog'
import type { ProcedureId, Text } from './catalog'
import { calendar, caravanSurvivors, dungeonMissionFamily, expeditionCamp, fieldObjectiveAt, isDungeonMission, locationFor, missionHub, missionTargets, missionTitle, occupiedByDragons, warQuota } from './engine'
import { frostberryQuota } from './foraging'
import { rimehornQuota } from './icemark-hunts'
import { dispatchCargo, enemyRealms, enemyRealmName, explorationDirections, purgeRoster, recoveryEnemy } from './icemark-missions'
import { cavernPurgeTrophy, dungeonContractTrophy } from './icemark-dungeon-contracts'
import { courtPatron } from './icemark-patrons'
import { icemarkHexLabel } from './icemark-geometry'
import { activeWandererWarning } from './icemark-wanderer'
import { debtAmount } from './icemark-commerce'
import { warbandLeaderName, warbandName } from './icemark-warband'
import { icemarkArtifacts, icemarkLocationHex } from './icemark-world'
import { dayMinutes, herdPercentage } from './livestock'
import { mediationApproaches, mediationRoles } from './icemark-diplomacy'
import { checkPassed } from './checks'
import { cursedIncident } from './cursed-site'
import { caravanLastDay } from './caravan'
import { corruptedFamily } from './icemark-hunts'
import { sewerPet } from './icemark-sewers'
import { herbName, herbRequirements, questHerbs } from './foraging'
import type { Mission, SoloState } from './engine'
import type { HeroLink } from './PlayArea'
import { weatherName } from './travel'

const contacts: Text[] = [
  ['Responsável pela travessia', 'Crossing keeper'],
  ['Responsável pela comporta', 'Sluice keeper'],
  ['Contato do serviço de mensagens', 'Courier service contact'],
]
const objectives: Text[] = [
  ['Encontrar a lanterna de sinalização', 'Find the signal lantern'],
  ['Localizar as marcas de nível', 'Locate the waterline marks'],
  ['Encontrar o mensageiro', 'Find the courier'],
]
const returns: Text[] = [
  ['Entregar a lanterna no assentamento', 'Deliver the lantern at the settlement'],
  ['Entregar as medições no assentamento', 'Deliver the measurements at the settlement'],
  ['Escoltar o mensageiro ao assentamento', 'Escort the courier to the settlement'],
]

export function MissionBrief({ mission, state, expanded = false }: { mission: Mission; state: SoloState; expanded?: boolean }) {
  const t = useT()
  const label = (value: Text) => t(...value)
  if (mission.kind) return <RegionalMissionBrief mission={mission} state={state} expanded={expanded} />
  const assignment = assignments[mission.assignment]!
  const destination = mission.destination ?? mission.id
  const place = locationFor(state, destination)
  const issuer = locationFor(state, missionHub(state))
  const searching = mission.status === 'active' && !mission.objectiveDone && state.current === destination && !!place?.dungeon?.special
  const canInvestigate = searching && fieldObjectiveAt(state, mission)
  const steps = [
    { text: t('Chegar ao local da missão', 'Reach the mission site'), status: place?.visited ? 'done' : 'active' },
    { text: label(objectives[mission.assignment]!), status: mission.objectiveDone ? 'done' : mission.objectiveFound ? 'active' : 'todo' },
    { text: label(returns[mission.assignment]!), status: mission.status === 'succeeded' ? 'done' : mission.objectiveDone ? 'active' : 'todo' },
  ] as const
  const statuses = { active: t('Ativa', 'Active'), succeeded: t('Concluída', 'Completed'),
    failed: t('Fracassada', 'Failed'), abandoned: t('Abandonada', 'Abandoned') }
  const forfeited = mission.status === 'failed' || mission.status === 'abandoned'
  const reward = mission.reward ?? { silver: assignment.reward, reputation: 1 }
  const loss = -(mission.reputation ?? -1)
  return <>
    <div className="solo-mission-heading">
      <h3>{label(assignment.title)}</h3>
      {expanded && <span>{statuses[mission.status]}</span>}
    </div>
    <p>{label(assignment.objective)}</p>
    <dl className="solo-mission-facts">
      <div><dt>{t('Contratante', 'Contact')}</dt><dd>{label(contacts[mission.assignment]!)}{expanded && issuer && ' · ' + t(...issuer.name)}</dd></div>
      {place && <div><dt>{t('Destino', 'Destination')}</dt><dd>{t(...place.name)}{place.approach && <small>{t(...place.approach)}</small>}</dd></div>}
    </dl>
    <h4>{t('Objetivos', 'Objectives')}</h4>
    <ol className="solo-objectives">
      {steps.map(step => {
        const closed = forfeited && step.status !== 'done'
        return <li data-status={closed ? 'closed' : step.status} key={step.text}>
          <span aria-hidden="true" />
          <span>{step.text}<small>{step.status === 'done' ? t('Concluído', 'Complete')
            : closed ? t('Não cumprido', 'Unfulfilled')
              : step.status === 'active' ? t('Em andamento', 'In progress') : t('Pendente', 'Pending')}</small></span>
        </li>
      })}
    </ol>
    {searching && <p className="quiet">{canInvestigate
      ? t('Em Jogar, escolha Investigar o objetivo da missão.', 'In Play, choose Investigate the mission objective.')
      : mission.fieldRoom !== undefined
        ? t('Volte à sala ' + String(mission.fieldRoom + 1).padStart(2, '0') + ' para retomar o objetivo.',
          'Return to room ' + String(mission.fieldRoom + 1).padStart(2, '0') + ' to resume the objective.')
        : t('Entre no local e alcance uma sala pela planta. Depois, procure a ação do contrato em Jogar.',
        'Enter the site and reach a room through the floor plan. Then look for the contract action in Play.')}</p>}
    {mission.objectiveDone && mission.status === 'active' && <strong>{t('Objetivo cumprido. Volte ao contratante.', 'Objective achieved. Return to the contact.')}</strong>}
    <p className="solo-reward">{forfeited
      ? t('Recompensa perdida', 'Reward forfeited') + (loss > 0 ? ' · −' + loss + ' ' + t('reputação', 'reputation') : '')
      : (mission.status === 'succeeded' ? t('Recompensa conquistada', 'Reward earned') : t('Recompensa', 'Reward'))
        + ' · ' + reward.silver + ' ' + t('pratas e', 'silver and') + ' +' + reward.reputation + ' ' + t('reputação', 'reputation')}</p>
    {expanded && mission.status === 'active' && <p className="quiet">{t('Entregue o objetivo ao voltar ao assentamento. Em Jogar, registre o abandono ou fracasso para conferir o efeito na reputação.',
      'Turn in the objective at the settlement. In Play, record abandonment or failure to review its reputation effect.')}</p>}
  </>
}

function RegionalMissionBrief({ mission, state, expanded }: {

  mission: Exclude<Mission, { kind?: undefined }>; state: SoloState; expanded: boolean
}) {
  const t = useT()
  const english = useLanguage() === 'en'
  const issuer = locationFor(state, mission.issuer)!
  const patron = mission.patron ? state.patrons?.[mission.patron] ?? courtPatron(issuer.id) : undefined
  const statuses = { active: t('Ativa', 'Active'), succeeded: t('Concluída', 'Completed'),
    failed: t('Fracassada', 'Failed'), abandoned: t('Abandonada', 'Abandoned') }
  const done = mission.status === 'succeeded'
  const closed = mission.status === 'failed' || mission.status === 'abandoned'
  const escort = mission.kind === 'escort' ? mission : undefined
  const herd = mission.kind === 'livestock' ? mission : undefined
  const herbs = mission.kind === 'herbs' ? mission : undefined
  const expedition = mission.kind === 'expedition' ? mission : undefined
  const infestation = mission.kind === 'infestation' ? mission : undefined
  const contract = isDungeonMission(mission) ? mission : undefined
  const clan = contract && dungeonMissionFamily(contract)
  const contractTrophy = clan && (contract.kind === 'cavernPurge' ? cavernPurgeTrophy(clan) : dungeonContractTrophy(clan))
  const recovery = mission.kind === 'recovery' ? mission : undefined
  const foe = recoveryEnemy(recovery?.foe)
  const purge = mission.kind === 'purge' ? mission : undefined
  const remainingBeasts = purge?.hideout?.tactical?.enemies.filter(enemy => enemy.hp > 0).length
  const beasts = purge?.foe && purge.guardCount ? purgeRoster(purge.foe, purge.guardCount, purge.hideout?.mawRolls ?? []) : []
  const camp = expeditionCamp(state, mission)
  const dispatch = mission.kind === 'dispatch'
  const provisions = mission.kind === 'provisions'
  const investigation = mission.kind === 'investigation' ? mission : undefined
  const justice = mission.kind === 'justice' ? mission : undefined
  const trolls = mission.kind === 'iceTrolls' ? mission : undefined
  const wagon = mission.kind === 'frostcrown' ? mission : undefined
  const wolves = mission.kind === 'wolves' ? mission : undefined
  const corrupted = mission.kind === 'corruptedBeasts' ? mission : undefined
  const pack = corrupted?.foe ? corruptedFamily(corrupted.foe) : undefined
  const trollTrophy = trolls && dungeonContractTrophy('troll')
  const epic = mission.kind === 'epic'
  const dragon = mission.kind === 'dragon' ? mission : undefined
  const war = mission.kind === 'reprisal' || mission.kind === 'strongholds' ? mission : undefined
  const emblems = mission.kind === 'border' ? mission.emblems : war?.emblems
  const targets = dispatch || mission.kind === 'livestock' || mission.kind === 'escort' || mission.kind === 'border' || mission.kind === 'investigation' || mission.kind === 'expedition' || mission.kind === 'recovery' || mission.kind === 'purge' || mission.kind === 'infestation' || mission.kind === 'justice' || mission.kind === 'iceTrolls' || mission.kind === 'wolves' || mission.kind === 'corruptedBeasts' || mission.kind === 'frostcrown' || mission.kind === 'stones' || mission.kind === 'mediation' || mission.kind === 'forbiddenRelic' || mission.kind === 'cursedSite' || mission.kind === 'fallenWarrior' || mission.kind === 'mountainBounty' || mission.kind === 'iceMawAttack' || mission.kind === 'rimehornHunt' || isDungeonMission(mission) ? [mission.destination]
    : epic || provisions ? [] : mission.kind === 'ulrokRescue' ? missionTargets(state, mission).slice(0, 1) : missionTargets(state, mission)
  const instruction = escort?.objectiveDone
    ? escort.sacred ? t('A relíquia chegou em segurança. Receba a recompensa nesta cidade ou no assentamento de partida.',
      'The relic arrived safely. Claim the reward in this city or at the starting settlement.')
      : t('A pessoa chegou ilesa. Receba a recompensa no destino ou no assentamento de partida.', 'The traveler arrived unharmed. Claim the reward at your destination or starting settlement.')
    : herd?.objectiveDone ? t('O comerciante recebeu o rebanho. Receba a recompensa no destino ou no assentamento de partida.',
      'The merchant received the herd. Claim the reward at your destination or starting settlement.')
    : mission.kind === 'frostRatPurge' && mission.objectiveDone ? t('Volte à superfície para receber a recompensa nesta cidade.',
      'Return to the surface to claim the reward in this city.')
    : mission.kind === 'rimehornHunt' && mission.objectiveDone ? t('Leve os chifres ao curandeiro do assentamento que pediu a caçada.',
      'Return the horns to the healer who requested the hunt.')
    : mission.kind === 'palacePlunder' && mission.objectiveDone ? t('Leve o saque na carga até o assentamento que enviou a missão.', 'Bring the plunder in your pack to the settlement that gave the mission.')
    : wagon?.objectiveDone ? t('Escolte a carroça e a cerveja até o assentamento de origem.', 'Escort the wagon and ale back to the original settlement.')
    : mission.kind === 'priestRescue' && mission.objectiveDone ? t('Leve o sacerdote ao assentamento que enviou a missão.', 'Return the priest to the settlement that gave the mission.')
    : corrupted?.lootDue ? t('Recolha os despojos no território da matilha.', 'Collect the spoils in the pack’s territory.')
    : justice?.objectiveDone || wolves?.objectiveDone || corrupted?.objectiveDone || mission.kind === 'stones' && mission.objectiveDone || contract?.objectiveDone && contract.kind !== 'ruinRelic' ? t('Receba a recompensa em qualquer assentamento aliado.', 'Claim the reward at any friendly settlement.')
    : mission.kind === 'lostPet' && mission.objectiveDone ? t('Entregue o animal na cidade dos esgotos.', 'Return the pet in the city where you entered the sewers.')
    : mission.kind === 'ale' && mission.objectiveDone ? t('Volte à taverna de origem para entregar as frutas.',
      'Return to the original tavern to deliver the berries.')
    : mission.kind === 'iceMawAttack' && mission.objectiveDone ? t('Volte à Guarda que enviou a companhia.',
      'Return to the guardhouse that sent the company.')
    : mission.kind === 'weaponBlessing' && mission.objectiveDone ? t('Volte à Guarda de origem com o saco consagrado na carga do portador.',
      'Return to the original guardhouse with the consecrated sack in the bearer’s pack.')
    : mission.kind === 'forbiddenRelic' && mission.objectiveDone ? t('A relíquia ficou no altar. Volte à superfície e receba a recompensa em qualquer assentamento aliado.',
      'The relic is at the altar. Return to the surface and claim the reward at any friendly settlement.')
    : mission.kind === 'ulrokRescue' && mission.pursuit ? t('Os Ulroks alcançaram a companhia. Proteja o caçador.',
      'The Ulroks caught the company. Protect the hunter.')
    : mission.kind === 'ulrokRescue' && mission.objectiveDone ? t('Leve o caçador vivo a qualquer assentamento aliado. Na montanha, cubra os rastros ao se orientar.',
      'Take the hunter alive to any friendly settlement. Cover your tracks when navigating in the mountains.')
    : mission.objectiveDone
    ? t('Volte ao contratante com os objetivos cumpridos.', 'Return to the contact with all objectives complete.')
    : camp ? camp.waitMinutes > 0
      ? t('Você chegou à região. Aguarde o anoitecer para acampar às 18:00.', 'You reached the region. Wait until nightfall at 18:00 to camp.')
      : t('Você chegou à região. Escolha Acampar para a missão e passe uma Jornada aqui.', 'You reached the region. Choose Camp for the mission and spend a Shift here.')
    : ({
      recovery: recovery?.objectiveFound
        ? t('O objeto caiu na cabana. Recolha-o e volte à Guarda que deu a missão.', 'The item dropped at the hut. Collect it and return to the guardhouse that gave the mission.')
        : t('Vá à cabana indicada e enfrente o bando. Recolha o objeto do último inimigo abatido.', 'Go to the marked hut and face the gang. Collect the item from the last enemy slain.'),
      banditStronghold: t('Explore as ruínas indicadas e derrote o chefe bandido.', 'Explore the marked ruins and defeat the Bandit Chief.'),
      prisonerRescue: contract?.defeated ? t('Liberte os prisioneiros na câmara e leve-os a um assentamento aliado.', 'Free the prisoners in the chamber and escort them to a friendly settlement.')
        : t('Explore a caverna indicada, derrote o patriarca e resgate os prisioneiros.', 'Explore the marked cavern, defeat the Patriarch, and rescue the prisoners.'),
      iceWidow: contract?.defeated ? t('A criança precisa de socorro na câmara. Um teste de Medicina usa uma bandagem.',
        'The child needs aid in the chamber. A Medicine Check uses a bandage.')
        : t('Derrote as aranhas na caverna indicada. Leve uma bandagem para a criança.', 'Defeat the spiders in the marked cavern. Bring a bandage for the child.'),
      palacePlunder: t('Explore o palácio indicado até a câmara final e recolha o saque escondido.', 'Explore the marked palace through the final chamber and collect the hidden plunder.'),
      priestRescue: t('Explore o templo até a câmara final. Leve uma bandagem para o sacerdote.', 'Explore the temple through its final chamber. Bring a bandage for the priest.'),
      ruinRelic: contract?.defeated ? t('Recolha a relíquia e devolva-a à Guarda que enviou a missão.', 'Recover the relic and return it to the guardhouse that gave the mission.')
        : t('Explore as ruínas indicadas. O líder carrega a relíquia.', 'Explore the marked ruins. The leader carries the relic.'),
      templePurge: contract?.defeated ? t('O dragão foi abatido. Verifique as salas restantes do templo.', 'The dragon was slain. Check the remaining rooms of the temple.')
        : t('Limpe o templo das aranhas e abata o dragão vermelho na câmara final.', 'Clear the spiders from the temple and slay the red dragon in the final chamber.'),
      cavernPurge: t('Explore toda a caverna e abata os inimigos que encontrar. A Guarda também aceita o relato de uma caverna vazia.',
        'Explore the entire cavern and defeat any enemies you find. The guardhouse also accepts a report that the cavern was empty.'),
      palacePurge: t('Explore o palácio. Encontre o líder e derrote todo o bando.', 'Explore the palace. Find the leader and defeat the whole warband.'),
      nightleechPurge: t('Explore todas as passagens das ruínas e abata as sanguessugas. Recolha as presas para receber o adicional.',
        'Explore all passages in the ruins and slay the nightleeches. Collect their fangs for the additional reward.'),
      wantedBandit: contract?.defeated ? t('Leve o procurado a um assentamento aliado.', 'Take the wanted bandit to a friendly settlement.')
        : t('Procure o bandido nomeado nas ruínas e capture-o vivo ou morto.', 'Search the ruins for the named bandit and take them alive or dead.'),
      justice: t('Vá à cabana e abata o alvo e seu bando. Relate o resultado em qualquer assentamento aliado.',
        'Reach the hut and slay the target and the gang. Report the result at any friendly settlement.'),
      frostcrown: wagon?.objectiveFound
        ? t('Recupere a carroça e a cerveja no trecho marcado.', 'Recover the wagon and ale at the marked waypoint.')
        : t('Siga na direção da cidade fornecedora e procure a carroça no trecho marcado.', 'Head toward the supplier city and look for the wagon at the marked waypoint.'),
      corruptedBeasts: t('Vá ao território indicado, identifique e derrote a matilha. Leve os troféus a um assentamento aliado.',
        'Find the pack in the marked territory and defeat it. Bring the trophies to a friendly settlement.'),
      wolves: t('Vá à colina indicada, abata a matilha e leve as presas a um assentamento aliado.',
        'Reach the marked hill, slay the wolf pack, and take its fangs to a friendly settlement.'),
      stones: t('Vá às Pedras Desgastadas e derrote os mortos-vivos. Relate o ocorrido a um assentamento aliado.',
        'Reach the Weathered Stones and defeat the Undead. Report what happened at a friendly settlement.'),
      tunnels: mission.kind === 'tunnels' && mission.clearance
        ? t('Entre pelo portão indicado, percorra o trecho escolhido até a saída e elimine as ameaças. Volte ao assentamento de origem por terra ou pelo mesmo túnel.',
          'Enter through the marked gate, reach the exit of the chosen section, and eliminate its threats. Return to the settlement of origin overland or through the same tunnel.')
        : t('Entre pelo portão indicado e complete um trecho da rede. Volte por terra ou pelo mesmo túnel para relatar ao contratante.',
          'Enter through the indicated gate and complete one section of the network. Return overland or through the same tunnel to report to the contact.'),
      iceTrolls: t('Viaje à montanha escolhida, derrote os trolls e volte à Guarda de partida.',
        'Reach your chosen mountain, defeat the trolls, and return to the original guardhouse.'),
      infestation: t('Vá ao hexágono indicado, vença o bando que tomou a região e volte à Guarda.', 'Reach the marked hex, defeat the occupying warband, and return to the guardhouse.'),
      purge: t('Viaje à montanha indicada para descobrir que feras afugentaram os caçadores. Abata todas e volte à Guarda.',
        'Reach the marked mountain to find which beasts drove off the hunters. Slay them all and return to the guardhouse.'),
      expedition: t('Várias pessoas sumiram na região. Viaje ao hexágono indicado, acampe por uma noite e volte à Guarda.',
        'Several people disappeared in the region. Travel to the marked hex, camp for one night, and return to the guardhouse.'),
      escort: escort?.sacred ? t('Acompanhe os sacerdotes até a cidade da cerimônia. Eles vão a pé com a relíquia e ficam fora dos combates.',
        'Escort the priests to the city where the ceremony is to be held. They carry the relic on foot and stay out of combat.')
        : t('Leve a pessoa viva e ilesa até a cidade. Ela viaja no ritmo do integrante mais lento, leva as próprias rações e fica fora dos combates.',
        'Bring the traveler to the city alive and unharmed. They travel at the slowest member’s speed, carry their own rations, and stay out of combat.'),
      dragon: t('Derrote os dragões na colina mais próxima e volte ao assentamento dentro do prazo.', 'Defeat the dragons at the nearest hill and return to the settlement by the deadline.'),
      dispatch: t('Leve o volume lacrado ao contato no destino.', 'Take the sealed parcel to the contact at its destination.'),
      livestock: t('Conduza ao destino pelo menos metade do rebanho. Viaje até um hexágono por Jornada e confira os animais ao fim de cada dia.',
        'Bring at least half the herd to its destination. Travel up to one hex per Shift and check the animals at the end of each day.'),
      herbs: t('Colete no hexágono indicado ou nos vizinhos. A Pétala Lunar aparece entre 12h e 18h ou entre 0h e 6h.',
        'Forage in the indicated hex or its neighbors. Moonpetal appears from noon to 6 p.m. or midnight to 6 a.m.'),
      mediation: mission.kind === 'mediation' && mission.dispute
        ? t('Passe a noite descansando na fortaleza.', 'Spend the night resting at the fortress.')
        : t('Negocie na fortaleza indicada, passe a noite ali e leve a notícia do acordo à Guarda de origem.',
          'Negotiate at the marked fortress, stay the night, and report the agreement to the original guardhouse.'),
      ale: t('Leve uma foice de coleta e forrageie em qualquer hexágono ao ar livre. Reserve 10 Frutas do Gelo para a taverna.',
        'Carry a sickle and forage in any outdoor hex. Set aside ten Frostberries for the tavern.'),
      frostRatPurge: t('Explore todos os esgotos da cidade marcada, derrote os ratos e recolha os despojos. Entregue as caudas na superfície.',
        'Explore all the sewers of the marked city, defeat the rats and gather their trophies. Deliver the tails above ground.'),
      rimehornHunt: mission.kind === 'rimehornHunt' && mission.hunted.includes(mission.destination)
        ? t('Escolha um hexágono vizinho para seguir os rastros de outro rebanho.', 'Choose a neighboring hex to track another herd.')
        : t('Cace no local marcado e recolha os despojos. O curandeiro precisa de dois chifres.', 'Hunt at the marked site and collect trophies. The healer needs two horns.'),
      iceMawAttack: t('Vá à planície marcada, derrote as Fauces de Gelo e retorne à Guarda de origem.',
        'Reach the marked plains, defeat the Ice Maws, and return to the original guardhouse.'),
      xryTournament: t('Vá à taverna da cidade indicada e vença três partidas seguidas. As apostas saem das 25 pratas adiantadas pela Guarda e dos ganhos na mesa.',
        'Go to the tavern in the marked city and win three consecutive matches. Stakes come from the guardhouse’s 25 silver advance and table winnings.'),
      weaponBlessing: mission.kind === 'weaponBlessing' && mission.cargo
        ? t('Chegue a um altar do templo com o saco na carga. Se nenhum aparecer antes, procure na última sala.',
          'Reach an altar in the temple with the sack in your pack. If none appears earlier, look in the final room.')
        : t('Receba o saco de armas da Guarda e escolha o portador.', 'Take the sack of weapons from the guardhouse and choose a bearer.'),
      forbiddenRelic: mission.kind === 'forbiddenRelic' && mission.relic
        ? t('Explore o templo e deixe a relíquia junto a um altar. Se nenhum aparecer antes, procure na última sala.',
          'Explore the temple and leave the relic beside an altar. If you have found none so far, look in the final room.')
        : t('Receba a relíquia da Guarda e escolha quem vai levá-la ao templo.', 'Take the relic from the guardhouse and choose who will carry it to the temple.'),
      cursedSite: t('Investigue a perturbação, vença o confronto e volte à Guarda de origem.',
        'Investigate the disturbance, win the encounter, and report to the original guardhouse.'),
      ulrokRescue: t('Atravesse a região destacada. O caçador está no terceiro hexágono de montanha que a companhia entrar.',
        'Cross the highlighted range. The hunter is in the third mountain hex the company enters.'),
      fallenWarrior: mission.kind === 'fallenWarrior' && mission.objectiveFound
        ? t('Recolha o corpo, depois volte à Guarda de origem para o sepultamento.',
          'Recover the body, then return to the original guardhouse for the burial.')
        : t('Vá à montanha escolhida e derrote o troll nomeado e seu bando para recuperar o corpo.',
          'Travel to the chosen mountain and defeat the named troll and gang to recover the body.'),
      mountainBounty: t('Elimine o procurado, derrote seu bando e relate a qualquer assentamento aliado.',
        'Eliminate the wanted bandit, defeat his gang, and report to any friendly settlement.'),
      caravan: t('Vá ao local da caravana, recupere a carga e acompanhe os sobreviventes de volta ao mercador.',
        'Reach the caravan, recover the cargo, and accompany survivors back to the merchant.'),
      graveyard: t('Entre no cemitério do assentamento entre 18:00 e meia-noite. Destrua os mortos-vivos e relate o ocorrido à Guarda.',
        'Enter the local graveyard between 6 p.m. and midnight. Destroy the Undead and report back to the guardhouse.'),
      lostPet: mission.kind === 'lostPet' && mission.petRoom !== undefined
        ? t('Leve o animal pela passagem conhecida até a saída.', 'Escort the pet up the known passages to the exit.')
        : t('Desça aos esgotos da cidade indicada. Procure o animal na última sala.', 'Enter the sewers in the marked city. Find the pet in the final room.'),
      missingPerson: t('Investigue durante um dia na cidade indicada. Volte à Guarda com o que descobriu.', 'Spend one day investigating in the marked city. Bring your findings back to the guardhouse.'),
      fugitive: mission.kind === 'fugitive' && mission.phase === 'custody' ? t('Leve o fugitivo vivo a um assentamento aliado.', 'Take the fugitive alive to a friendly settlement.')
        : t('Procure pelo fugitivo, enfrente o bando e traga o chefe vivo.', 'Find the fugitive, fight the gang, and bring back the chief alive.'),
      redDragons: t('Procure rastros durante a viagem. Siga a trilha, abata o bando e relate a caçada em qualquer assentamento aliado.',
        'Search for tracks while traveling. Follow the trail, slay the group, and report at any friendly settlement.'),
      wood: t('Vá à floresta indicada com um machado de lenhador. Leve 20 peças de madeira de volta ao assentamento.',
        'Go to the marked forest with a Lumber Axe. Bring 20 pieces of wood back to the settlement.'),
      provisions: t('Cace com arco equipado. Colha carne e leve 20 peças de volta à Guarda.', 'Hunt with a bow equipped. Harvest meat and bring 20 pieces back to the guardhouse.'),
      investigation: t('Alcance a fortaleza aliada, resolva ameaças na ida e volte para relatar o que encontrou.', 'Reach the allied fortress, deal with threats on the way, and return to report what you found.'),
      border: t('Derrote os cinco guardas e o capitão no passo. Derrota ou fuga reduz a reputação a 40.', 'Defeat the five guards and captain at the pass. Defeat or escape reduces reputation to 40.'),
      reprisal: t('Recupere cinco emblemas em combate em cada território inimigo.', 'Recover five emblems in battle in each enemy territory.'),
      strongholds: t('Tome uma fortaleza de cada lado e saia antes do dia seguinte para evitar reforços.', 'Take one stronghold from each side and leave before the next day to avoid reinforcements.'),
      epic: t('Explore as câmaras guardadas e leve os cinco artefatos ao soberano em Glormane.', 'Explore the guarded chambers and bring the five artifacts to the sovereign in Glormane.'),
    })[mission.kind]
  return <>
    <div className="solo-mission-heading">
      <h3>{t(...missionTitle(mission))}</h3>
      {expanded && <span>{statuses[mission.status]}</span>}
    </div>
    {!done && !closed && <p>{instruction}</p>}
    <dl className="solo-mission-facts">
      <div><dt>{t('Contratante', 'Contact')}</dt><dd>{patron && t(...patron.name) + ' · '}{t(...issuer.name)}</dd></div>
      {mission.kind === 'rimehornHunt' && <div><dt>{t('Chifres recolhidos', 'Horns gathered')}</dt><dd>{mission.horns}/{rimehornQuota}</dd></div>}
      {mission.kind === 'rimehornHunt' && mission.hides > 0 && <div><dt>{t('Couro da Geada', 'Frosthide')}</dt><dd>{mission.hides}</dd></div>}
      {mission.kind === 'ale' && <div><dt>{t('Frutas reservadas', 'Berries set aside')}</dt><dd>{mission.berries}/{frostberryQuota}</dd></div>}
      {mission.kind === 'mediation' && mission.mediator && <div><dt>{t('Autoridade', 'Official')}</dt>
        <dd>{t(...mediationRoles[mission.mediator[0] - 1]!)}</dd></div>}
      {mission.kind === 'mediation' && mission.dispute && <div><dt>{t('Desfecho', 'Outcome')}</dt>
        <dd>{t(mediationApproaches[mission.dispute.approach][0], mediationApproaches[mission.dispute.approach][1])} · {checkPassed(mission.dispute.check)
          ? t('Acordo aceito', 'Agreement accepted') : t('Sem acordo', 'No agreement')}</dd></div>}
      {mission.kind === 'ulrokRescue' && <div><dt>{t('Montanhas percorridas', 'Mountain hexes crossed')}</dt><dd>{mission.trail.length}/3</dd></div>}
      {mission.kind === 'ulrokRescue' && mission.hunterHp !== undefined && <div><dt>{t('Caçador', 'Hunter')}</dt><dd>{mission.hunterHp} {t('PV', 'HP')}</dd></div>}
      {mission.kind === 'ulrokRescue' && !!mission.trophies && <div><dt>{t('Brincos Ulrok', 'Ulrok earrings')}</dt><dd>{mission.trophies} × d6 {t('pratas na entrega', 'silver on delivery')}</dd></div>}
      {mission.kind === 'fallenWarrior' && mission.recoveredAt !== undefined && <div><dt>{t('Por transportar', 'Cargo')}</dt>
        <dd>{t('Corpo do guerreiro', 'Warrior’s body')}</dd></div>}
      {mission.kind === 'cursedSite' && <div><dt>{t('Relato', 'Report')}</dt><dd>{t(cursedIncident(mission.incident)!.rumor[0], cursedIncident(mission.incident)!.rumor[1])}</dd></div>}
      {mission.kind === 'caravan' && <div><dt>{t('Trabalhadores', 'Workers')}</dt><dd>{mission.arrivedAt === undefined
        ? state.minute >= caravanLastDay(mission.acceptedAt) * dayMinutes ? t('Prazo de resgate encerrado', 'Rescue window closed')
          : t('Até o fim do Dia ', 'Until the end of Day ') + caravanLastDay(mission.acceptedAt)
        : !caravanSurvivors(mission) ? t('Encontrados mortos', 'Found dead')
          : done ? t('De volta ao assentamento', 'Returned to the settlement')
            : mission.objectiveDone ? t('Vivos sob escolta', 'Alive and under escort') : t('Encontrados vivos', 'Found alive')}</dd></div>}
      {escort?.sacred && <div><dt>{t('Sob escolta', 'Under escort')}</dt><dd>{t('Sacerdotes com uma relíquia', 'Priests carrying a relic')}</dd></div>}
      {mission.kind === 'lostPet' && <div><dt>{t('Animal', 'Pet')}</dt><dd>{t(...sewerPet(mission.pet)!)}</dd></div>}
      {mission.kind === 'missingPerson' && mission.result && <div><dt>{t('Descoberta', 'Discovery')}</dt><dd>{mission.result === 'absent'
        ? t('Sem registro de chegada', 'No arrival record') : mission.escort
          ? done ? t('Pessoa de volta ao assentamento', 'Person returned to the settlement') : t('Pessoa encontrada sob escolta', 'Person found and under escort')
          : t('Pessoa encontrada na cidade', 'Person found in the city')}</dd></div>}
      {mission.kind === 'fugitive' && mission.prisoner && <div><dt>{t('Fugitivo', 'Fugitive')}</dt>
        <dd>{done ? t('Entregue à Guarda', 'Delivered to the guardhouse') : t('Vivo sob custódia', 'Alive in custody')}</dd></div>}
      {mission.kind === 'redDragons' && <div><dt>{t('Busca', 'Search')}</dt>
        <dd>{mission.searched.length} {t('hexágonos verificados', 'hexes checked')}</dd></div>}
      {mission.kind === 'tunnels' && mission.clearance?.exit && <div>
        <dt>{t('Saída do trecho', 'Section exit')}</dt><dd>{t(...locationFor(state, mission.clearance.exit)!.name)}</dd>
      </div>}
      {mission.kind === 'tunnels' && !!mission.clearance?.threats.length && <div>
        <dt>{t('Bandos sobreviventes', 'Surviving groups')}</dt><dd>{mission.clearance.threats.length}</dd>
      </div>}
      {mission.kind === 'tunnels' && !!mission.clearance?.cleared && <div>
        <dt>{t('Bandos eliminados', 'Groups eliminated')}</dt><dd>{mission.clearance.cleared}</dd>
      </div>}
      {mission.kind === 'tunnels' && mission.crossedTo && !mission.clearance && <div>
        <dt>{t('Saída alcançada', 'Exit reached')}</dt><dd>{t(...locationFor(state, mission.crossedTo)!.name)}</dd>
      </div>}
      {targets.map(id => {
        const place = locationFor(state, id)
        const hex = icemarkLocationHex(id)
        return place && <div key={id}><dt>{t('Destino', 'Destination')}</dt>
          <dd>{t(...place.name)}{hex && !place.name[0].endsWith(icemarkHexLabel(hex)) && ' · ' + icemarkHexLabel(hex)}</dd></div>
      })}
      {herd && <div><dt>{t('Rebanho restante', 'Herd remaining')}</dt>
        <dd>{herdPercentage(herd.herdLosses, english ? 'en' : 'pt-BR')}</dd></div>}
      {herd && !herd.objectiveDone && !closed && <div><dt>{t('Próxima conferência', 'Next herd check')}</dt>
        <dd>{calendar(herd.herdNextCheck, english)}</dd></div>}
      {herbs && questHerbs.map(id => <div key={id}><dt>{t(...herbName(id))}</dt><dd>{herbs.stock[id] ?? 0} / {herbRequirements[id]}</dd></div>)}
      {(expedition || infestation) && <div><dt>{t('Direção da partida', 'Direction from the guardhouse')}</dt>
        <dd>{t(...explorationDirections[(expedition ?? infestation)!.direction - 1]!)} · {infestation ? 10 : 6} {t('hexágonos', 'hexes')}</dd></div>}
      {infestation?.objectiveDone && <div><dt>{t('Região', 'Region')}</dt><dd>{t('Libertada', 'Cleared')}</dd></div>}
      {contract?.kind === 'prisonerRescue' && contract.objectiveDone && <div><dt>{t('Prisioneiros', 'Prisoners')}</dt>
        <dd>{done ? t('A salvo no assentamento', 'Safe at the settlement') : t('Acompanham a companhia', 'Traveling with the company')}</dd></div>}
      {contract?.kind === 'iceWidow' && contract.child && <div><dt>{t('Criança', 'Child')}</dt>
        <dd>{contract.child === 'saved' ? done ? t('A salvo no assentamento', 'Safe at the settlement') : t('Viva, sob os cuidados da companhia', 'Alive, in the company’s care')
          : done ? t('Corpo entregue', 'Body returned') : t('Corpo recolhido', 'Body recovered')}</dd></div>}
      {contract?.kind === 'palacePlunder' && contract.plunder && <div><dt>{t('Saque', 'Plunder')}</dt>
        <dd>{done ? t('Entregue no assentamento', 'Delivered to the settlement') : t('Na carga da companhia', 'In the company’s pack')}</dd></div>}
      {contract?.kind === 'priestRescue' && contract.priest && <div><dt>{t('Sacerdote', 'Priest')}</dt>
        <dd>{contract.priest === 'saved' ? done ? t('A salvo no assentamento', 'Safe at the settlement') : t('Estabilizado, acompanha a companhia', 'Stable, traveling with the company')
          : done ? t('Corpo entregue', 'Body returned') : t('Corpo recolhido', 'Body recovered')}</dd></div>}
      {contract?.purgeRooms && <div><dt>{t('Salas verificadas', 'Rooms checked')}</dt>
        <dd>{contract.purgeRooms.length}</dd></div>}
      {contract?.kind === 'cavernPurge' && clan && contractTrophy && <div><dt>{t('Troféu da missão', 'Mission trophy')}</dt>
        <dd>{t(...contractTrophy)}</dd></div>}
      {contract?.kind === 'palacePurge' && contract.palaceFamily && <div><dt>{t('Líder do palácio', 'Palace leader')}</dt>
        <dd>{t(...warbandLeaderName(contract.palaceFamily))}</dd></div>}
      {contract?.kind === 'ruinRelic' && contract.relicFamily && <div><dt>{t('Bando nas ruínas', 'Gang in the ruins')}</dt>
        <dd>{t(...warbandName(contract.relicFamily))}</dd></div>}
      {contract?.kind === 'ruinRelic' && contract.objectiveDone && <div><dt>{t('Relíquia', 'Relic')}</dt>
        <dd>{done ? t('Devolvida à Guarda', 'Returned to the guardhouse') : t('Com a companhia', 'In the company’s custody')}</dd></div>}
      {contract?.kind === 'wantedBandit' && contract.wanted && <div><dt>{t('Procurado', 'Wanted bandit')}</dt>
        <dd>{contract.wanted.name} · {contract.wanted.alive ? done ? t('Entregue vivo', 'Delivered alive') : t('Capturado vivo', 'Captured alive')
          : done ? t('Corpo entregue', 'Body delivered') : t('Derrotado', 'Defeated')}</dd></div>}
      {!!wolves?.trophies && <div><dt>{t('Presa de lobo', 'Wolf Fang')}</dt>
        <dd>{wolves.trophies} · {t('1d6 pratas cada', '1d6 silver each')}</dd></div>}
      {wagon && <div><dt>{t('Cidade fornecedora', 'Supplier city')}</dt><dd>{t(...locationFor(state, wagon.city)!.name)}</dd></div>}
      {pack && <div><dt>{t('Matilha', 'Pack')}</dt><dd>{t(...pack.name)}</dd></div>}
      {pack && !!corrupted?.trophies && <div><dt>{t(...pack.trophy)}</dt><dd>{corrupted.trophies} · {t('1d6 pratas cada', '1d6 silver each')}</dd></div>}
      {contract?.priest === 'saved' && !done && <div><dt>{t('Adicional de resgate', 'Rescue bonus')}</dt><dd>{t('1d6 pratas', '1d6 silver')}</dd></div>}
      {!!trolls?.trophies && trollTrophy && <div><dt>{t(...trollTrophy)}</dt>
        <dd>{trolls.trophies} · {t('1d6 pratas cada', '1d6 silver each')}</dd></div>}
      {!!contract?.trophies && contractTrophy && contract.kind !== 'palacePurge' && <div><dt>{t(...contractTrophy)}</dt>
        <dd>{contract.trophies} · {t('1d6 pratas cada', '1d6 silver each')}</dd></div>}
      {expedition?.campedAt !== undefined && <div><dt>{t('Acampamento concluído', 'Camp completed')}</dt>
        <dd>{calendar(expedition.campedAt, english)}</dd></div>}
      {dragon && <div><dt>{t('Prazo de evacuação', 'Evacuation deadline')}</dt><dd>{calendar(dragon.deadline, english)}</dd></div>}
      {recovery && foe && <div><dt>{t('Portadores', 'Holders')}</dt>
        <dd>{recovery.guardCount && recovery.guardCount + ' × '}{t(...foe.name)}</dd></div>}
      {remainingBeasts !== undefined && <div><dt>{t('Feras sobreviventes', 'Surviving beasts')}</dt>
        <dd>{remainingBeasts} · {beasts.map(group => t(...group.name)).join(' / ')}</dd></div>}
      {recovery?.objectiveDone && <div><dt>{t('Objeto roubado', 'Stolen item')}</dt>
        <dd>{done ? t('Entregue à Guarda', 'Delivered to the guardhouse') : t('Em posse da companhia', 'In the company’s custody')}</dd></div>}
      {justice && <div><dt>{t('Alvo', 'Target')}</dt><dd>{justice.warrant.name}</dd></div>}
      {justice && <div><dt>{t('Acusação', 'Charge')}</dt><dd>{t(...justice.warrant.crime)}</dd></div>}
      {dispatch && <div><dt>{t('Encomenda', 'Cargo')}</dt><dd>{t(...dispatchCargo[mission.cargo]!)}</dd></div>}
      {war && enemyRealms.map(side => <div key={side}><dt>{t(...enemyRealmName[side])}</dt>
        <dd>{war.marks[side]}/{warQuota(war)} {war.kind === 'reprisal' ? t('emblemas', 'emblems') : t('fortaleza', 'stronghold')}</dd></div>)}
      {emblems !== undefined && <div><dt>{t('Emblemas', 'Emblems')}</dt><dd>{emblems}</dd></div>}
    </dl>
    {investigation?.discovery && <p>{t('Vestígios encontrados em', 'Evidence found at')} {t(...(locationFor(state, investigation.discovery.site)?.name ?? [investigation.discovery.site, investigation.discovery.site]))}.</p>}
    {!!investigation?.foes?.length && <p>{t('Ameaças na rota ainda precisam ser resolvidas.', 'Threats on the route still need to be resolved.')}</p>}
    {dragon?.securedAt !== undefined && !done && <p>{t('Assentamento a salvo. Recompensa disponível na Casa da Guarda.', 'Settlement safe. Claim the reward at the guardhouse.')}</p>}
    {dragon?.occupiedAt !== undefined && dragon.securedAt === undefined && <p>{dragon.witnessedAt === undefined
      ? t('Prazo encerrado. A situação do assentamento pode ser verificada no retorno.', 'The deadline has passed. Check the settlement on your return.')
      : t('Assentamento evacuado e ocupado. Uma vitória no retorno ainda recupera a recompensa integral.', 'Settlement evacuated and occupied. Victory on return can still recover the full reward.')}</p>}
    {epic && <ul className="solo-objectives">
      {icemarkArtifacts.map(place => {
        const taken = state.artifacts?.includes(place.id)
        return <li key={place.id} data-status={taken ? 'done' : 'todo'}><span aria-hidden="true" />
          <span>{place.artifact}<small>{place.name} · {place.hex} · {taken ? t('Recuperado', 'Recovered') : t('Por recuperar', 'Awaiting recovery')}</small></span></li>
      })}
    </ul>}
    <p className="solo-reward">{closed && !dragon
      ? t('Recompensa perdida', 'Reward forfeited') + (mission.reputation ? ' · ' + mission.reputation + ' ' + t('reputação', 'reputation') : '')
      : (done ? t('Recompensa conquistada', 'Reward earned') : t('Recompensa', 'Reward')) + ' · '
        + (epic && !done ? t('d100 pratas, mínimo 50 · título de Lorde', 'd100 silver, minimum 50 · title of Lord')
          : (mission.paidSilver ?? mission.reward.silver) + ' ' + t('pratas', 'silver') + (epic ? ' · ' + t('título de Lorde', 'title of Lord')
            : ' · +' + mission.reward.reputation + ' ' + t('reputação', 'reputation')
              + (!done && dragon ? ' · ' + t('1d6 pratas por escama', '1d6 silver per scale')
                : !done && (mission.kind === 'border' || war) ? ' · ' + t('1d6 pratas por emblema', '1d6 silver per emblem') : '')))}</p>
  </>
}

export function CampaignStatus({ state }: { state: SoloState }) {
  const t = useT()
  const english = useLanguage() === 'en'
  const current = locationFor(state, state.current)
  const next = locationFor(state, state.travel?.target)
  const occupied = occupiedByDragons(state, state.current)?.witnessedAt !== undefined
  const [day, time, shift] = calendar(state.minute, english).split(' · ')
  const shiftIndex = Math.floor((state.minute % 1440) / 360)
  const debt = state.marketDebt
  const warning = activeWandererWarning(state)
  const lender = debt && locationFor(state, debt.site)
  return <dl className="solo-status" aria-label={t('Estado da campanha', 'Campaign status')}>
    <div><dt>{t('Localização', 'Location')}</dt><dd>{state.tunnel ? t('Nos túneis de Icemark', 'In the Icemark tunnels')
      : state.travelCheck?.warned && current ? t(...current.name)
      : next ? t('A caminho de ', 'On the way to ') + t(...next.name)
      : current ? t(...current.name) : t('Por descobrir', 'Undiscovered')}{occupied && <span className="solo-shift-label">{t('Ocupado por dragões', 'Dragon-occupied')}</span>}</dd></div>
    <div><dt>{day} · {time}</dt><dd>
      <span className="solo-shifts" aria-hidden="true">{Array.from({ length: 4 }, (_, i) => <span key={i} data-active={i === shiftIndex} />)}</span>
      <span className="solo-shift-label">{shift} <span className="sr-only">{t('Jornada', 'Shift')} {shiftIndex + 1} / 4</span></span>
      {warning && <span className="solo-shift-label">{warning.safe ? t('Passagem protegida', 'Safe passage')
        : t('Ocorrência em cada hexágono aberto', 'Incident in every open hex')}
        {' · '}{t('até', 'until')} {calendar(warning.until, english).split(' · ')[1]}</span>}
    </dd></div>
    <div><dt>{t('Reputação', 'Reputation')}</dt><dd>{state.reputation}</dd>
      {debt && <><dt>{t('Dívida', 'Debt')}</dt><dd>
        {debtAmount(debt, state.minute)} {t('pratas', 'silver')}{debt.defaulted && ' · ' + t('Vencida', 'Overdue')}
        <span className="solo-shift-label solo-debt-detail">{lender && t(...lender.name)}
          {!debt.defaulted && ` · ${t('até', 'by')} ${calendar(debt.due, english).split(' · ').slice(0, 2).join(' · ')}`}
        </span>
      </dd></>}
    </div>
  </dl>
}

export function CampaignCompanyOverview({ state, heroes, context, onCompany, onInspect }: {
  state: SoloState; heroes: HeroLink[]; context?: ProcedureId; onCompany: () => void; onInspect: (id: string) => void
}) {
  const t = useT()
  const english = useLanguage() === 'en'
  const party = heroes.filter(hero => state.party.includes(hero.id))
  const onRoute = context === 'prepare' || context === 'travel' || context === 'checkTravel' || context === 'event'
  const withCreature = context === 'explore' || context === 'event'
  return <section className="solo-card solo-company-overview">
      <h2><UsersRound size={16} aria-hidden="true" />{t('Companhia', 'Company')}</h2>
      {party.length ? party.map(hero => <div key={hero.id} className="solo-party">
        <div className="solo-party-heading">
          <h3>{hero.name}</h3>
          <button className="text-button" type="button" onClick={() => onInspect(hero.id)} aria-label={t('Consultar ficha de ', 'View sheet for ') + hero.name}>
            <UserRound size={15} aria-hidden="true" />{t('Abrir ficha', 'Open sheet')}</button>
        </div>
        <div className="solo-party-health">
          <span>{t('PV', 'HP')}</span><strong>{hero.hp ?? '—'}{hero.maxHp !== null && ' / ' + hero.maxHp}</strong>
          {hero.maxHp !== null && hero.maxHp > 0 && <meter min={0} max={hero.maxHp} value={hero.hp ?? 0}
            aria-label={t('Pontos de Vida de ', 'Hit Points of ') + hero.name} />}
        </div>
        <dl className="solo-resources">
          {hero.mana !== null && <div><dt>{t('Mana', 'Mana')}</dt><dd>{hero.mana}</dd></div>}
          <div><dt>{t('Sorte', 'Luck')}</dt><dd>{hero.luck ?? '—'}</dd></div>
          <div><dt>{t('Fadiga', 'Fatigue')}</dt><dd>{hero.fatigue}</dd></div>
          {withCreature && <div><dt>{t('Armadura', 'Armor')}</dt><dd>{hero.armor ?? '—'}</dd></div>}
          {context === 'contact' && <div><dt>{t('Influência', 'Influence')}</dt><dd>{hero.influence ?? '—'}</dd></div>}
          {onRoute && <>
            <div><dt>{t('Sobrevivência', 'Survival')}</dt><dd>{hero.survival ?? '—'}</dd></div>
            <div><dt>{t('Por Jornada', 'Per Shift')}</dt><dd>{formatTravelDistance(hero.speed === null ? null : hero.speed / feetPerSquare, english)}</dd></div>
          </>}
        </dl>
        {!!hero.conditions?.length && <ul className="solo-party-conditions" aria-label={t('Condições', 'Conditions')}>
          {hero.conditions.map(value => <li key={value[1]}>{t(...value)}</li>)}
        </ul>}
      </div>) : <p className="quiet">{t('Vincule uma ficha para viajar.', 'Link a character sheet to travel.')}</p>}
      <button className="text-button" type="button" onClick={onCompany}>{party.length
        ? t('Consultar companhia', 'View company') : t('Vincular ficha', 'Link a sheet')}</button>
    </section>
}

export function CampaignExploration({ state, context, map, onWorld, actions }: {
  state: SoloState; context?: ProcedureId; map: ReactNode; onWorld: () => void; actions?: ReactNode
}) {
  const t = useT()
  const latestReminder = state.journal.findLast(entry => entry.id !== 'countdown')?.reminder
  const title = state.inside ? t('Exploração', 'Exploration') : t('Mapa de Icemark', 'Map of Icemark')
  return <div className="solo-state-stack">
    <section className="solo-card solo-exploration-overview">
      <h2><Map size={16} aria-hidden="true" />{title}</h2>
      {map}
      {actions}
    </section>
    {!state.tunnel && state.weather.some(effect => state.current && effect.affected.includes(state.current)) &&
      <section className="solo-card"><WeatherSummary state={state} at={state.current} /></section>}
    {state.clocks.length > 0 && <section className="solo-card">
      <h2><Clock3 size={16} aria-hidden="true" />{t('Relógios', 'Clocks')}</h2>
      {state.clocks.map((clock, i) => <div className="solo-clock-summary" key={i}>
        <ProgressClockFace filled={clock.filled} segments={clock.segments} />
        <strong>{clock.name}</strong><span>{clock.filled}/{clock.segments}</span>
      </div>)}
      <button className="text-button" type="button" onClick={onWorld}>{t('Gerenciar relógios', 'Manage clocks')}</button>
    </section>}
    {context !== 'countdown' && latestReminder && <section className="solo-card">
      <h2><BookOpen size={16} aria-hidden="true" />{t('Efeito do último acontecimento', 'Effect of the latest event')}</h2>
      <p>{t(...latestReminder)}</p>
    </section>}
  </div>
}

export function WeatherSummary({ state, at }: { state: SoloState; at?: string }) {
  const t = useT()
  const english = useLanguage() === 'en'
  const effects = at ? state.weather.filter(effect => effect.affected.includes(at)) : state.weather
  return <>
    <h2><CloudSun size={16} aria-hidden="true" />{at ? t('Clima da companhia', 'Company weather') : t('Clima ativo no mapa', 'Active weather on the map')}</h2>
    <ul className="solo-weather">
      {effects.map(effect => {
        const { code, origin, next, sides } = effect
        const place = locationFor(state, origin)
        return <li key={origin + '-' + code}>
          <strong>{t(...weatherName(effect))} · Cd{sides}</strong>
          {!at && place && <small>{t(...place.name)}</small>}
          <small>{next <= state.minute ? t('Atualizando automaticamente', 'Updating automatically')
            : t('Próxima verificação', 'Next check') + ' · ' + calendar(next, english).split(' · ').slice(0, 2).join(' · ')}</small>
        </li>
      })}
    </ul>
  </>
}

