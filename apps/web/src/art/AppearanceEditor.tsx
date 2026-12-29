import { memo, useId, useState } from 'react'
import Tab from '@mui/material/Tab'
import Tabs from '@mui/material/Tabs'
import { Dices, RotateCcw } from 'lucide-react'
import {
  armorStyles,
  catalog,
  normalizeAppearance,
  palette,
  randomAppearance,
  ratEars,
  tailPalette,
} from '@vagabond/domain/appearance'
import type { Appearance, Color, Origin } from '@vagabond/domain/appearance'
import type { Portrait } from '@vagabond/domain/sprite'
import { useT } from '../sheet/language'
import type { SheetProps } from '../sheet/PeopleSheet'
import { hasTrim } from './miniature'
import { Sprite } from './Sprite'

const labels: Record<keyof Appearance, [string, string]> = {
  wingColor: ['Cor das asas', 'Wing color'],
  earShape: ['Orelhas', 'Ears'],
  secondaryColor: ['Cor secundária', 'Secondary color'],
  trimColor: ['Acabamento', 'Trim color'],
  lightningColor: ['Cor dos raios', 'Lightning color'],
  hornShape: ['Formato dos chifres', 'Horn shape'],
  hornColor: ['Cor dos chifres', 'Horn color'],
  spineColor: ['Espinhos da cauda', 'Tail spines'],
  tailStyle: ['Cauda', 'Tail'],
  tailColor: ['Cor da cauda', 'Tail color'],
  skin: ['Pele', 'Skin'],
  hair: ['Cabelo', 'Hair'],
  dye: ['Cor do cabelo', 'Hair color'],
  eyes: ['Olhos', 'Eyes'],
  beard: ['Barba', 'Facial hair'],
  detail: ['Marcas', 'Markings'],
  outfit: ['Roupa', 'Outfit'],
  fabric: ['Tecido', 'Cloth color'],
}
const names: Record<NonNullable<Appearance[keyof Appearance]>, string> = {
  round: 'Grandes e redondas',
  pointed: 'Pontudas',
  torn: 'Rasgadas',
  notched: 'Entalhadas',
  folded: 'Dobradas',
  pierced: 'Com argola',
  asymmetric: 'Assimétricas',
  scarred: 'Com cicatriz',
  merchant: 'Mercador',
  brute: 'Brutamontes',
  laurewind: 'Laurewind',
  shag: 'Juba em camadas',
  topknot: 'Coque alto',
  scavenger: 'Catador',
  plaits: 'Tranças duplas',
  pixie: 'Curtinho',
  acrobat: 'Acrobata',
  quiff: 'Topete',
  mane: 'Juba',
  outlaw: 'Fora da lei',
  chignon: 'Coque leque',
  cascade: 'Cascata',
  dancer: 'Dançarina',
  wayfarer: 'Andarilho',
  puffs: 'Coques crespos',
  brawler: 'Lutadora',
  fan: 'Leque',
  pathfinder: 'Desbravador',
  petals: 'Pétalas',
  locs: 'Dreads',
  wrestler: 'Lutador',
  huntress: 'Caçadora',
  pageboy: 'Tigelinha',
  courier: 'Mensageiro',
  fountain: 'Cachos no Alto',
  coronet: 'Coroa Trançada',
  apron: 'Vestido de Avental',
  pompadour: 'Topete em Espiral',
  razor: 'Chanel Diagonal',
  trickster: 'Ilusionista',
  twinBuns: 'Coques Trançados',
  streamer: 'Cauda de Fita',
  maneRidge: 'Crina Alta',
  maneStream: 'Crina ao Vento',
  postRider: 'Estafeta',
  forelock: 'Cacho Frontal',
  angledBob: 'Chanel em Ponta',
  outrider: 'Batedora',
  falconCut: 'Plumas de Falcão',
  hornedOwl: 'Penachos de Coruja',
  skyScout: 'Vigia dos Céus',
  pinnedPlume: 'Pena Lateral',
  highPlume: 'Plumagem Alta',
  skyDancer: 'Dança Aérea',
  twister: 'Turbilhão',
  breezeBraid: 'Trança ao Vento',
  updraft: 'Capa de Brisa',
  cloudBob: 'Nuvem Curta',
  galeTails: 'Caudas de Vendaval',
  zephyr: 'Faixa de Zéfiro',
  iceSwell: 'Onda Glacial',
  pineTail: 'Cauda de Pinheiro',
  alpine: 'Guia Alpino',
  snowCurls: 'Cachos de Neve',
  braidCoil: 'Coque de Trança',
  snowWrap: 'Xale de Inverno',
  triFlame: 'Coroa de Fogo',
  cinderRoll: 'Vórtice',
  fireSash: 'Faixa de Brasa',
  torchBraid: 'Trança de Fogo',
  fireFan: 'Leque de Chamas',
  fireDancer: 'Dança da Chama',
  splashCrown: 'Coroa de Gotas',
  tidalCurl: 'Maré Alta',
  reefDiver: 'Mergulhador',
  tidePools: 'Gotas Laterais',
  waterGlobe: 'Esfera de Água',
  surfSilk: 'Xale de Espuma',
  resinBlock: 'Cubo de Resina',
  globules: 'Glóbulos',
  dojoFoam: 'Quimono de Combate',
  jellyBuns: 'Esferas Gêmeas',
  slimeSurge: 'Jato Lateral',
  scoutHood: 'Capuz de Exploradora',
  steps: 'Torres Gêmeas',
  crag: 'Pico de Cristal',
  quarry: 'Pedreiro',
  stoneBloom: 'Lótus de Pedra',
  sunDisc: 'Disco Solar',
  ceremonial: 'Faixa Cerimonial',
  lynxTufts: 'Lince',
  leonine: 'Juba',
  shadowCoat: 'Gatuno',
  ruffPlait: 'Trança Felina',
  snowCat: 'Leopardo',
  lunarCape: 'Capa Lunar',
  jackrabbit: 'Lebre do Deserto',
  lopEars: 'Orelhas Caídas',
  burrowGi: 'Lutador',
  bunnyKnot: 'Coque Alto',
  velvetLoop: 'Orelha em Laço',
  trailCowl: 'Capa de Trilha',
  sailfin: 'Vela Dorsal',
  ramCurl: 'Chifres em Espiral',
  slingCoat: 'Casaco a Tiracolo',
  oryx: 'Chifres de Órix',
  quills: 'Penacho',
  scaleHood: 'Capuz de Escamas',
  wolfCut: 'Juba de lobo',
  dojo: 'Túnica de treino',
  twinKnots: 'Coques duplos',
  bluntBob: 'Chanel assimétrico',
  ridgeCoat: 'Casaco de trilha',
  highFan: 'Crista em leque',
  wildWaves: 'Ondas soltas',
  mountainRunner: 'Mensageiro da serra',
  croppedTuft: 'Topete raspado',
  cloudCurls: 'Cachos em nuvem',
  undercut: 'Degradê lateral',
  tousled: 'Revolto',
  windswept: 'Ao vento',
  bob: 'Chanel assimétrico',
  scout: 'Batedor',
  wraps: 'Traje de luta',
  weathered: 'Cicatrizes e sardas',
  gold: 'Dourado',
  black: 'Preto',
  slate: 'Ardósia',
  curved: 'Curvos',
  spined: 'Com cauda',
  tailless: 'Sem cauda',
  ram: 'Enrolados',
  upright: 'Altos',
  swept: 'Para trás',
  pine: 'Pinho',
  rust: 'Ferrugem',
  crimson: 'Carmesim',
  walnut: 'Nogueira',
  midnight: 'Preto',
  ginger: 'Laranja',
  chestnut: 'Acaju',
  cowl: 'Capuz justo',
  ringlets: 'Cachos longos',
  streak: 'Cachos com mecha',
  waves: 'Ondulado',
  habit: 'Hábito',
  waistcoat: 'Colete de couro',
  overcoat: 'Sobretudo',
  traveler: 'Capa de viagem',
  silk: 'Lenço de seda',
  eyepatch: 'Tapa-olho',
  'light-armor': 'Armadura leve',
  'medium-armor': 'Armadura média',
  'heavy-armor': 'Armadura pesada',
  ivory: 'Marfim',
  element: 'Elemento',
  horns: 'Chifres',
  frill: 'Gola',
  fins: 'Barbatanas',
  spines: 'Espinhos',
  tuft: 'Tufo',
  fold: 'Dobradas',
  tips: 'Pontas',
  sides: 'Laterais',
  visor: 'Visor',
  mask: 'Máscara',
  rune: 'Runa',
  crown: 'Coroa',
  wave: 'Onda',
  drop: 'Gota',
  foam: 'Espuma',
  swirl: 'Espiral',
  hood: 'Capuz',
  tied: 'Preso',
  buzz: 'Raspado',
  stubble: 'Por fazer',
  scar: 'Cicatriz',
  coat: 'Casaco',
  hide: 'Peles',
  tunic: 'Tabardo',
  honey: 'Mel',
  sand: 'Areia',
  cream: 'Creme',
  bronze: 'Bronze',
  umber: 'Castanho',
  ebony: 'Ébano',
  moss: 'Musgo',
  jade: 'Jade',
  azure: 'Azul',
  ice: 'Gelo',
  pearl: 'Pérola',
  plum: 'Ameixa',
  rose: 'Rosa',
  copper: 'Cobre',
  coal: 'Carvão',
  stone: 'Pedra',
  sun: 'Sol',
  teal: 'Turquesa',
  indigo: 'Índigo',
  lime: 'Lima',
  emerald: 'Esmeralda',
  amber: 'Âmbar',
  coral: 'Coral',
  amethyst: 'Ametista',
  crop: 'Curto',
  sweep: 'Longo',
  curls: 'Cachos',
  braids: 'Tranças',
  crest: 'Crista',
  bare: 'Sem cabelo',
  scarf: 'Lenço',
  robe: 'Túnica',
  court: 'Gala',
  vest: 'Colete',
  mantle: 'Capa',
  none: 'Sem barba',
  trim: 'Aparada',
  full: 'Cheia',
  moustache: 'Bigode',
  braided: 'Trançada',
  forked: 'Bifurcada',
  plain: 'Sem marcas',
  paint: 'Pintura',
  freckles: 'Sardas',
  jewel: 'Joia',
  rings: 'Argolas',
  spots: 'Manchas',
  sparks: 'Centelhas',
}

const laurewind: Record<Origin, [string, string]> = {
  human: ['Guarda-pó de viagem', 'Road duster'],
  draken: ['Manto bipartido', 'Split mantle'],
  orc: ['Sobretudo de estrada', 'Trail overcoat'],
  'frost-kindled': ['Manto boreal', 'Northern mantle'],
  halfling: ['Colete de colheita', 'Harvest waistcoat'],
  lepus: ['Capa do pomar', 'Orchard cloak'],
  'flame-kindled': ['Túnica da lareira', "Hearthkeeper's tunic"],
  changeling: ['Veste de oráculo', "Oracle's robes"],
  'water-kindled': ['Véu de correnteza', 'River drapery'],
  centaur: ['Manto de erudito', "Scholar's mantle"],
  dwarf: ['Avental de artífice', "Artisan's apron"],
  kobold: ['Jaleco de oficina', 'Workshop tunic'],
  golem: ['Traje de carregador', "Porter's workwear"],
  goblin: ['Casaco de feirante', 'Market jacket'],
  harpy: ['Colete de expedição', 'Expedition vest'],
  'air-kindled': ['Casaca de explorador', "Explorer's coat"],
  elf: ['Poncho de mata', 'Woodland poncho'],
  fiend: ['Capa do exílio', "Exile's cloak"],
  'acid-kindled': ['Capuz de andarilho', "Wanderer's hood"],
  grimalkin: ['Pelerine de caça', 'Hunting capelet'],
  ratman: ['Capa de caravaneiro', 'Caravan cape'],
  'spark-kindled': ['Poncho de lutador', "Fighter's poncho"],
}
const categories = {
  head: ['hair', 'earShape', 'dye', 'skin', 'eyes', 'beard', 'detail'],
  outfit: ['outfit', 'fabric', 'secondaryColor', 'trimColor'],
  details: ['hornShape', 'hornColor', 'tailStyle', 'tailColor', 'spineColor', 'lightningColor', 'wingColor'],
} as const satisfies Record<string, readonly (keyof Appearance)[]>
type Category = keyof typeof categories

// Pass primitive props so React can skip painting unchanged option canvases.
type SampleProps = Appearance & Pick<Portrait, 'ancestry' | 'gender' | 'element'> & { field: keyof Appearance }
const LookSample = memo(function LookSample({ field, ancestry, gender, element, ...appearance }: SampleProps) {
  return <span className="look-sample" data-crop={field}>
    <Sprite sample={field} portrait={{ ancestry, gender, element, appearance }} />
  </span>
})

export function AppearanceEditor({ state, sheet, change, east }: {
  state: Pick<Portrait,"ancestry"|"gender"|"appearance">
  sheet: {sprite:Portrait}
  change: (patch:Pick<Partial<SheetProps['state']>,'appearance'>)=>void
  east?:boolean
}) {
  const t = useT()
  const { options, id } = catalog(state)
  const appearance = normalizeAppearance(state)
  const faces: Partial<Record<Appearance['hair'], [string, string]>> = {
    bare: ['Ladrão de rua', 'Street thief'], sweep: ['Ladra de rua', 'Street thief'],
    crop: ['Veterano', 'Veteran'], pixie: ['Veterana', 'Veteran'],
    pompadour: ['Vigarista', 'Scoundrel'], tied: ['Vigarista', 'Scoundrel'],
    crest: ['Caçador', 'Hunter'], braids: ['Caçadora', 'Hunter'],
    topknot: ['Brutamontes', 'Brute'], brute: ['Brutamontes', 'Brute'],
    curls: [state.gender === 'feminine' ? 'Jovem aventureira' : 'Jovem aventureiro', 'Young adventurer'],
    merchant: ['Mercador', 'Merchant'], waves: ['Mercadora', 'Merchant'],
    hood: [state.gender === 'feminine' ? 'Ladina encapuzada' : 'Ladino encapuzado', 'Hooded rogue'],
  }
  // Older saves call the orc mane "ringlets".
  const optionName = (value: keyof typeof names, field: keyof Appearance) =>
    id === 'ratman' && field === 'hair' ? t(...faces[value as Appearance['hair']]!) :
    id === 'ratman' && field === 'skin' && value === 'stone' ? t('Cinza', 'Gray') :
    id === 'ratman' && field === 'skin' && value === 'umber' ? t('Marrom', 'Brown') :
    id === 'ratman' && field === 'skin' && value === 'coal' ? t('Preto', 'Black') :
    id === 'ratman' && field === 'skin' && value === 'pearl' ? t('Branco', 'White') :
    value === 'laurewind' ? 'Laurewind · ' + t(...laurewind[id]) :
    value === 'weathered' ? t('Cicatrizes e sardas', 'Scars and freckles') :
    value === 'wraps' ? t('Traje de luta', 'Fighting wraps') :
    id === 'acid-kindled' && value === 'drop' ? t('Mecha de gel', 'Swept gel') :
    id === 'acid-kindled' && value === 'swirl' ? t('Cachos viscosos', 'Viscous curls') :
    id === 'acid-kindled' && value === 'crown' ? t('Franja derretida', 'Melting fringe') :
    id === 'acid-kindled' && value === 'foam' ? t('Capuz de gel', 'Gel hood') :
    id === 'spark-kindled' && value === 'paint' ? t('Marca de raio', 'Lightning bolt') :
    id === 'frost-kindled' && value === 'paint' ? t('Estrela de gelo', 'Frost star') :
    id === 'golem' && value === 'paint' ? t('Runa', 'Rune') :
    id === 'golem' && value === 'sparks' ? t('Estrela', 'Star') :
    id === 'lepus' && value === 'spots' ? t('Orelhas contrastantes', 'Contrasting ears') :
    id === 'lepus' && value === 'hood' ? t('Capuz de patrulheiro', 'Ranger hood') :
    id === 'grimalkin' && value === 'spots' ? t('Listras', 'Tabby stripes') :
    id === 'draken' && value === 'paint' ? t('Escamas faciais', 'Cheek scales') :
    id === 'kobold' && value === 'rings' ? t('Argola no focinho', 'Nose ring') :
    id === 'kobold' && value === 'spots' ? t('Escamas contrastantes', 'Contrasting scales') :
    id === 'centaur' && value === 'spots' ? t('Orelhas contrastantes', 'Contrasting ears') :
    id === 'draken' && value === 'forked' ? t('Bifurcados', 'Forked') :
    id === 'dwarf' && value === 'trim' ? t('Arredondada', 'Rounded') :
    id === 'dwarf' && value === 'stubble' ? t('Curta e densa', 'Short and thick') :
    id === 'orc' && value === 'ringlets'
      ? t('Juba selvagem', 'Wild mane')
      : t(names[value], value.replace(/([a-z])([A-Z])/g, '$1 $2').replaceAll('-', ' ').toLowerCase())
  const tabId = useId()
  const [category, setCategory] = useState<Category>('head')
  const titles = {
    head: t('Cabeça', 'Head'),
    outfit: t('Roupa', 'Outfit'),
    details: t('Detalhes', 'Details'),
  }
  const available = (field: keyof Appearance) => {
    if (id === 'ratman' && field === 'dye' && appearance.hair === 'hood' && state.gender !== 'feminine') return false
    if ((options[field]?.length ?? 0) < 2) return false
    if (appearance.tailStyle === 'tailless' && (field === 'spineColor' || field === 'tailColor')) return false
    if (field === 'secondaryColor') return appearance.outfit === 'laurewind'
    if (field === 'trimColor') return hasTrim(state, appearance.outfit)
    if (field === 'dye' && appearance.hair === 'bare' && appearance.beard === 'none')
      return id === 'centaur' || id === 'harpy' || id === 'air-kindled'
    return true
  }
  const tabs = (Object.keys(categories) as Category[]).filter((key) => categories[key].some(available))
  const active = tabs.includes(category) ? category : tabs[0]
  const shuffle = () =>
    change({ appearance: randomAppearance(state, Math.floor(Math.random() * 4294967296)) })
  return (
    <div className="look-editor" data-ancestry={sheet.sprite.ancestry}>
      <div className="look-preview">
        <div className="look-stage">
          <Sprite portrait={{ ...sheet.sprite, appearance }} east={east} />
        </div>
        <div className="look-actions">
          <button type="button" onClick={shuffle}>
            <Dices size={16} aria-hidden="true" />
            {t('Sortear', 'Randomize')}
          </button>
          <button type="button" onClick={() => change({ appearance: undefined })}>
            <RotateCcw size={16} aria-hidden="true" />
            {t('Restaurar padrão', 'Reset to default')}
          </button>
        </div>
      </div>
      <div className="look-controls">
        <Tabs className="look-tabs" variant="fullWidth" selectionFollowsFocus
          aria-label={t('Aparência', 'Appearance')} value={active}
          onChange={(_, key: Category) => setCategory(key)}>
          {tabs.map((key) => (
            <Tab disableRipple key={key} value={key} label={titles[key]} id={`${tabId}-${key}`} aria-controls={tabId} />
          ))}
        </Tabs>
        <div className="look-options" role="tabpanel" key={active} id={tabId} aria-labelledby={`${tabId}-${active}`}
          data-category={active}>
          {categories[active].map((field) => {
            // The atlas and seeded choices retain their original indices.
            const values = field === 'outfit'
              ? [...options.outfit.filter(item => !armorStyles.some(armor => item === armor)), ...armorStyles]
              : options[field]
            if (!values || !available(field)) return null
            const title =
              field === 'hair' && id === 'ratman' ? t('Rosto', 'Face') :
              field === 'skin' && id === 'kobold'
                ? t('Escamas', 'Scales')
                : field === 'hair' && id === 'kobold'
                  ? t('Chifres e cristas', 'Horns and crests')
                  : field === 'hair' && id === 'golem'
                    ? t('Cabeça', 'Head')
                    : field === 'hair' && (id === 'lepus' || id === 'grimalkin')
                      ? t('Orelhas e tufos', 'Ears and tufts')
                      : field === 'hair' && (id === 'water-kindled' || id === 'acid-kindled')
                        ? t('Forma', 'Shape')
                        : field === 'hair' && id === 'flame-kindled'
                          ? t('Chamas', 'Flames')
                          : field === 'hair' && id === 'goblin'
                            ? t('Capuz e cabelo', 'Hood and hair')
                            : field === 'dye' && id === 'air-kindled'
                              ? t('Vento e cabelo', 'Wind and hair')
                              : field === 'dye' && id === 'harpy'
                                ? t('Cabelo e penacho', 'Hair and crest')
                                : field === 'dye' && appearance.hair === 'bare' && id !== 'centaur'
                                  ? t('Cor da barba', 'Beard color')
                                  : field === 'skin' && id === 'golem'
                                    ? t('Material', 'Material')
                                    : field === 'skin' && (id === 'grimalkin' || id === 'lepus' || id === 'ratman')
                                      ? t('Pelagem', 'Fur')
                                      : field === 'dye' && id === 'centaur'
                                        ? t('Crina e pelagem', 'Mane and coat')
                                        : field === 'dye' && id === 'flame-kindled'
                                          ? t('Chama', 'Flame')
                                          : t(...labels[field])
            const headOption = field === 'hair' || field === 'hornShape' || field === 'earShape'
            const selected = appearance[field] ?? values[0]
            const automatic = field === 'wingColor' ? t('Igual ao cabelo', 'Match hair') :
              field === 'trimColor' ? 'Original' : undefined
            return (
              <div key={field} role="group" aria-label={title} className="look-row" data-field={field}>
                <strong>
                  {title}{' '}
                  <small>
                    {automatic && !appearance[field] ? automatic : optionName(selected, field)}
                  </small>
                </strong>
                {values.map((value) => {
                  const patch = {
                    [field]: value,
                    ...(field === 'hair' && id === 'ratman' && appearance.earShape === ratEars(appearance.hair)
                      ? { earShape: ratEars(value as Appearance['hair']) } : {}),
                  }
                  // Isolate the chosen feature. The preview retains the full loadout.
                  const next: Appearance = {
                    ...appearance,
                    beard: 'none',
                    detail: 'plain',
                    hair:
                      headOption || field === 'beard' || field === 'detail' ? appearance.hair : options.hair.includes('bare') ? 'bare' : 'crop',
                    outfit: field === 'outfit' ? appearance.outfit : 'vest',
                    ...patch,
                  }
                  const name = optionName(value, field)
                  const pressed = (field === 'secondaryColor' ? selected : appearance[field]) === value
                  const color =
                    value === 'ivory'
                      ? '#ffd5a0'
                    : field === 'lightningColor' && Object.hasOwn(palette, value) ? palette[value as Color][2]
                      : value === 'element'
                        ? palette[tailPalette(sheet.sprite.element)][1]
                        : Object.hasOwn(palette, value) && palette[value as Color][1]
                  return (
                    <button
                      type="button"
                      key={value}
                      aria-pressed={pressed}
                      title={name}
                      aria-label={name}
                      onClick={() => { if (!pressed) change({ appearance: { ...appearance, ...patch } }) }}
                    >
                      {field === 'tailStyle' ? name : color ? (
                        <i style={{ backgroundColor: color }} />
                      ) : (
                        <LookSample {...next} field={field} ancestry={state.ancestry} gender={state.gender}
                          element={sheet.sprite.element} />
                      )}
                    </button>
                  )
                })}
                {(field === 'trimColor' || field === 'wingColor') && (
                  <button
                    type="button"
                    aria-pressed={!appearance[field]}
                    onClick={() => {
                      if (!appearance[field]) return
                      const original = { ...appearance }
                      delete original[field]
                      change({ appearance: original })
                    }}
                  >
                    {automatic}
                  </button>
                )}
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
