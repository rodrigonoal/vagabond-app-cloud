import { Dices, RotateCcw } from 'lucide-react'
import {
  catalog,
  normalizeAppearance,
  palette,
  randomAppearance,
  tailPalette,
} from '@vagabond/domain/appearance'
import type { Appearance, Color } from '@vagabond/domain/appearance'
import { useT } from '../sheet/language'
import type { SheetProps } from '../sheet/PeopleSheet'
import { headroom } from './pixels'
import { hasTrim } from './miniature'
import { Sprite } from './Sprite'

const labels: Record<keyof Appearance, [string, string]> = {
  trimColor: ['Acabamento', 'Trim color'],
  lightningColor: ['Cor dos raios', 'Lightning color'],
  hornShape: ['Formato dos chifres', 'Horn shape'],
  hornColor: ['Cor dos chifres', 'Horn color'],
  spineColor: ['Espinhos da cauda', 'Tail spines'],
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
  gold: 'Dourado',
  black: 'Preto',
  slate: 'Ardósia',
  ram: 'Enrolados',
  upright: 'Altos',
  swept: 'Para trás',
  skin: 'Seguir escamas',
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
export function AppearanceEditor({ state, sheet, change }: SheetProps) {
  const t = useT()
  const { options, id } = catalog(state)
  const appearance = normalizeAppearance(state)
  // Older saves call the orc mane "ringlets".
  const optionName = (value: keyof typeof names) =>
    id === 'dwarf' && value === 'trim' ? t('Arredondada', 'Rounded') :
    id === 'dwarf' && value === 'stubble' ? t('Curta e densa', 'Short and thick') :
    id === 'orc' && value === 'ringlets'
      ? t('Juba selvagem', 'Wild mane')
      : t(names[value], value === 'skin' ? 'Match scales' : value.replace('-armor', ' armor'))
  const fields: (keyof Appearance)[] = [
    'skin',
    'eyes',
    'hair',
    'outfit',
    'dye',
    'fabric',
    'trimColor',
    'beard',
    'detail',
    'lightningColor',
    'hornShape',
    'hornColor',
    'tailColor',
    'spineColor',
  ]
  const shuffle = () =>
    change({ appearance: randomAppearance(state, Math.floor(Math.random() * 4294967296)) })
  return (
    <div className="look-editor">
      <div className="look-preview">
        <Sprite portrait={{ ...sheet.sprite, appearance }} />
          <div className="look-actions">
            <button type="button" className="text-button" onClick={shuffle}>
              <Dices size={16} />
              {t('Sortear', 'Randomize')}
            </button>
            <button type="button" className="text-button" onClick={() => change({ appearance: undefined })}>
              <RotateCcw size={15} />
              {t('Restaurar padrão', 'Reset to default')}
            </button>
          </div>
      </div>
      <div className="look-options">
          {fields.map((field) => {
            const values = options[field]
            if (
              !values ||
              (field === 'trimColor' && !hasTrim(state, appearance.outfit)) ||
              values.length < 2 ||
              (field === 'dye' &&
                appearance.hair === 'bare' &&
                appearance.beard === 'none' &&
                id !== 'centaur' &&
                id !== 'harpy' &&
                id !== 'air-kindled')
            )
              return null
            const title =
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
                                ? t('Plumas e cabelo', 'Feathers and hair')
                                : field === 'dye' && appearance.hair === 'bare' && id !== 'centaur'
                                  ? t('Cor da barba', 'Beard color')
                                  : field === 'skin' && id === 'golem'
                                    ? t('Material', 'Material')
                                    : field === 'skin' && (id === 'grimalkin' || id === 'lepus')
                                      ? t('Pelagem', 'Fur')
                                      : field === 'dye' && id === 'centaur'
                                        ? t('Crina e pelagem', 'Mane and coat')
                                        : field === 'dye' && id === 'flame-kindled'
                                          ? t('Chama', 'Flame')
                                          : t(...labels[field])
            const koboldDetail = field === 'detail' && id === 'kobold'
            const dwarfBeard = field === 'beard' && id === 'dwarf'
            const headOption = field === 'hair' || field === 'hornShape'
            const scale = koboldDetail ? 5 : headOption ? 1.4 : dwarfBeard || field === 'outfit' ? 2 : 3
            const focusX = koboldDetail
              ? 27
              : id === 'centaur' && field !== 'outfit'
                ? 16
                : field === 'outfit' || headOption
                  ? 24
                  : 22
            const focusY = koboldDetail
              ? 22
              : field === 'outfit'
                ? 35
                : headOption
                  ? 13
                  : field === 'beard'
                    ? id === 'centaur' ? 22 : 27
                    : 20
            const selected = appearance[field] ?? values[0]
            return (
              <div key={field} role="group" aria-label={title} className="look-row">
                <strong>
                  {title}{' '}
                  <small>
                    {field === 'trimColor' && !appearance.trimColor ? 'Original' : optionName(selected)}
                  </small>
                </strong>
                {values.map((value) => {
                  // Isolate the chosen feature. The preview retains the full loadout.
                  const next: Appearance = {
                    ...appearance,
                    beard: 'none',
                    detail: 'plain',
                    hair:
                      headOption || field === 'beard' ? appearance.hair : options.hair.includes('bare') ? 'bare' : 'crop',
                    outfit: field === 'outfit' ? appearance.outfit : 'vest',
                    [field]: value,
                  }
                  const name = optionName(value)
                  const color =
                    value === 'ivory'
                      ? '#ffd5a0'
                    : field === 'lightningColor' && Object.hasOwn(palette, value) ? palette[value as Color][2]
                      : value === 'skin'
                        ? palette[appearance.skin][1]
                        : value === 'element'
                          ? palette[tailPalette(sheet.sprite.element)][1]
                          : Object.hasOwn(palette, value) && palette[value as Color][1]
                  return (
                    <button
                      type="button"
                      key={value}
                      aria-pressed={appearance[field] === value}
                      title={name}
                      aria-label={name}
                      onClick={() => change({ appearance: { ...appearance, [field]: value } })}
                    >
                      {color ? (
                        <i style={{ backgroundColor: color }} />
                      ) : (
                        <span className="look-sample" data-crop={field}>
                          <span
                            style={{
                              width: 48 * scale,
                              left: 36 - focusX * scale,
                              top: 33 - (focusY + headroom / 2) * scale,
                            }}
                          >
                            <Sprite
                              hairOnly={headOption}
                              portrait={{
                                ancestry: state.ancestry,
                                gender: state.gender,
                                element: sheet.sprite.element,
                                appearance: next,
                              }}
                            />
                          </span>
                        </span>
                      )}
                    </button>
                  )
                })}
                {field === 'trimColor' && (
                  <button
                    type="button"
                    aria-pressed={!appearance.trimColor}
                    onClick={() => {
                      const original = { ...appearance }
                      delete original.trimColor
                      change({ appearance: original })
                    }}
                  >
                    Original
                  </button>
                )}
              </div>
            )
          })}
        </div>
    </div>
  )
}
