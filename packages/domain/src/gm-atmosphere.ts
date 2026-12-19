export const skies = ['clear','dawn','sunset','dusk','moon','candle','cave'] as const
export const climates = ['none','snow','rain','sleet','hail','ash','dust','sand','pollen','leaves','petals','spores',
  'fireflies','spray','mist','clouds','storm','forest','cavern','ship','tavern','sugarfall','quiet'] as const
export const sceneCues = ['bell','tremor','debris','surge','extinguish','portal','butterflies','embers','shockwave'] as const
export type SceneCue = typeof sceneCues[number]
export type CueMessage = {type:'cue';kind:SceneCue;revision:number;sequence:number}
export function acceptsCue(value:unknown, revision:number, last:number): value is CueMessage {
  if (!value || typeof value !== 'object' || Object.keys(value).length !== 4) return false
  const message = value as CueMessage
  return message.type==='cue' && message.revision===revision && Number.isSafeInteger(message.sequence)
    && message.sequence>last && sceneCues.includes(message.kind)
}
export type Atmosphere = {
  climate: typeof climates[number]
  sky: typeof skies[number]
  intensity: number
  wind: number
  seconds: number
  paused: boolean
}
export const clearAtmosphere: Atmosphere = { climate:'none', sky:'clear', intensity:45, wind:16, seconds:2, paused:false }

export function validAtmosphere(value: unknown): value is Atmosphere {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false
  const input = value as Atmosphere
  return Object.keys(value).every(key => Object.hasOwn(clearAtmosphere,key)) && climates.includes(input.climate)
    && skies.includes(input.sky) && typeof input.paused === 'boolean'
    && Number.isInteger(input.intensity) && input.intensity >= 0 && input.intensity <= 100
    && Number.isInteger(input.wind) && Math.abs(input.wind) <= 100
    && Number.isFinite(input.seconds) && input.seconds >= 0 && input.seconds <= 15
}