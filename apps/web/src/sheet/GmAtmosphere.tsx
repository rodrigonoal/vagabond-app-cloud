import { useEffect, useRef, useState } from 'react'
import { CloudSun, Eye, RotateCcw, Undo2, X } from 'lucide-react'
import { clearAtmosphere, climates, skies, sceneCues, type Atmosphere, type SceneCue } from '@vagabond/domain/gm-atmosphere'
import { changeAtmosphere, options, qualities, type ViewOptions } from '../battlefield/view-options'
import { translate, useLanguage } from './language'

const names = {
  clear:['Tarde clara','Clear afternoon'], dawn:['Amanhecer','Dawn'], sunset:['Pôr do sol','Sunset'], dusk:['Crepúsculo','Blue dusk'],
  moon:['Luar','Moonlight'], candle:['Luz de velas','Candlelight'], cave:['Gruta profunda','Deep cave'], none:['Original','Original'],
  snow:['Neve','Snow'], rain:['Chuva','Rain'], sleet:['Chuva gelada','Sleet'], hail:['Granizo','Hail'], ash:['Cinzas','Ash'],
  dust:['Poeira','Dust'], sand:['Areia','Sand'], pollen:['Pólen','Pollen'], leaves:['Folhas','Leaves'], petals:['Pétalas','Petals'],
  spores:['Esporos','Spores'], fireflies:['Vagalumes','Fireflies'], spray:['Maresia','Sea spray'], mist:['Névoa','Mist'],
  clouds:['Nuvens','Cloud shadows'], storm:['Tempestade','Storm'], forest:['Floresta','Forest'], cavern:['Caverna','Cavern'],
  ship:['Navio','Ship'], tavern:['Taverna','Tavern'], sugarfall:['Neve de açúcar','Sugarfall'], quiet:['Neve de açúcar suave','Quiet Sugarfall'],
  auto:['Automática','Auto'], low:['Baixa','Low'], balanced:['Equilibrada','Balanced'], high:['Alta','High'], off:['Desligada','Off'],
  bell:['Sino','Bell'], tremor:['Tremor','Tremor'], debris:['Destroços','Debris'], surge:['Surto mágico','Magic surge'],
  extinguish:['Apagar velas','Extinguish candles'], portal:['Portal','Portal'], butterflies:['Borboletas','Butterflies'],
  embers:['Brasas','Embers'], shockwave:['Onda de choque','Shockwave'],
} as const

type Controls = {
  value?: Atmosphere
  apply?: (value?: Atmosphere) => void
  cue?: (kind:SceneCue) => void
  language?: 'pt'|'en'
}

export function GmAtmosphere({ value, apply, cue, language }:Controls) {
  const current = useLanguage()
  const locale = language ?? current
  const text = translate(locale)
  const label = (key:keyof typeof names) => names[key][locale === 'en' ? 1 : 0]
  const dialog = useRef<HTMLDialogElement>(null)
  const [draft, setDraft] = useState(value ?? clearAtmosphere)
  const [preview, setPreview] = useState(false)
  const [local, setLocal] = useState({...options})
  const [signal, setSignal] = useState<SceneCue>('bell')
  const title = apply ? text('Atmosfera','Atmosphere') : text('Efeitos locais','Local effects')
  const update = (patch:Partial<ViewOptions>) => {
    const preferences = {...local,...patch}
    setLocal(preferences)
    changeAtmosphere({preferences})
  }
  useEffect(() => {
    if (!preview || !apply) return
    changeAtmosphere({preview:draft})
    return () => changeAtmosphere({})
  },[preview,draft,apply])
  return <>
    <button type="button" className="gm-button gm-header-icon" aria-label={title} title={title} onClick={() => {
      setDraft(value ?? clearAtmosphere); dialog.current?.showModal()
    }}><CloudSun size={17}/></button>
    <dialog ref={dialog} role="dialog" className="gm-atmosphere" aria-label={title} onClose={() => setPreview(false)}>
      <header><strong>{title}</strong><button className="gm-button" type="button" aria-label={text('Fechar','Close')} onClick={() => dialog.current?.close()}><X size={16}/></button></header>
      {apply && <fieldset>
        <label>{text('Clima','Weather')}<select value={draft.climate} onChange={event => setDraft({...draft,climate:event.target.value as Atmosphere['climate']})}>
          {climates.map(key => <option key={key} value={key}>{label(key)}</option>)}
        </select></label>
        <label>{text('Iluminação','Lighting')}<select value={draft.sky} onChange={event => setDraft({...draft,sky:event.target.value as Atmosphere['sky']})}>
          {skies.map(key => <option key={key} value={key}>{label(key)}</option>)}
        </select></label>
        {(['intensity','wind','seconds'] as const).map(key => <label key={key}>
          {key==='intensity'?text('Intensidade','Intensity'):key==='wind'?text('Vento','Wind'):text('Transição','Transition')}
          <input type="range" min={key==='wind'?-100:0} max={key==='seconds'?15:100} value={draft[key]}
            onChange={event => setDraft({...draft,[key]:event.target.valueAsNumber})}/><output>{draft[key]}{key==='seconds'?'s':'%'}</output>
        </label>)}
        <label><input type="checkbox" checked={draft.paused} onChange={event => setDraft({...draft,paused:event.target.checked})}/>{text('Pausar clima','Pause weather')}</label>
        {['snow','sugarfall','quiet'].includes(draft.climate) && <label><input type="checkbox" checked={draft.accumulate ?? false}
          onChange={event => setDraft({...draft,accumulate:event.target.checked})}/>{text('Acumular neve','Snow buildup')}</label>}
        <div>
          <button className="gm-button" type="button" title={text('Restaurar padrão','Reset')} aria-label={text('Restaurar padrão','Reset')} onClick={() => setDraft(clearAtmosphere)}><RotateCcw size={15}/></button>
          <button className="gm-button" type="button" title={text('Desfazer prévia','Undo preview')} aria-label={text('Desfazer prévia','Undo preview')} onClick={() => setDraft(value ?? clearAtmosphere)}><Undo2 size={15}/></button>
          <button className="gm-button" type="button" aria-pressed={preview} onClick={() => setPreview(!preview)}><Eye size={15}/>{text('Prévia','Preview')}</button>
          <button className="gm-button" type="button" onClick={() => {
            apply(draft===clearAtmosphere ? undefined : draft); dialog.current?.close()
          }}>{text('Aplicar','Apply')}</button>
        </div>
        <div><select aria-label={text('Sinal','Cue')} value={signal} onChange={event => setSignal(event.target.value as SceneCue)}>
          {sceneCues.map(key => <option key={key} value={key}>{label(key)}</option>)}
        </select><button className="gm-button" type="button" onClick={() => cue?.(signal)}>{text('Acionar','Trigger')}</button></div>
      </fieldset>}
      <fieldset><legend>{text('Nesta janela','This window')}</legend>
        <label>{text('Qualidade','Quality')}<select value={local.quality} onChange={event => update({quality:event.target.value as ViewOptions['quality']})}>
          {qualities.map(key => <option key={key} value={key}>{label(key)}</option>)}
        </select></label>
        {(['motion','contrast','flashes'] as const).map(key => <label key={key}>
          <input type="checkbox" checked={local[key]} onChange={event => update({[key]:event.target.checked})}/>
          {key==='motion'?text('Movimento','Motion'):key==='contrast'?text('Alto contraste','High contrast'):text('Relâmpagos','Lightning flashes')}
        </label>)}
      </fieldset>
    </dialog>
  </>
}