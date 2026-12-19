import { reliefIndex } from '@vagabond/domain/gm-relief'
import { density, LampVisibility, paintLightFilm, type Film } from '../sheet/gm-light-film'

export type RasterJob = {
  id: number
  mx: number
  my: number
  film: Omit<Film,'ground'|'field'|'visibility'>
  emitters: Film['field']['emitters']
  pitch: number
  relief: Film['ground']['relief']
  shifts?: Float64Array
}

const visibility = new LampVisibility()
const scope = self as unknown as DedicatedWorkerGlobalScope
scope.onmessage = ({data}: MessageEvent<RasterJob>) => {
  const {id,mx,my,film,emitters,pitch,relief,shifts} = data
  const {columns,rows} = film
  const ground = {pitch,relief,at:reliefIndex(relief),shift:({x,y}:{x:number;y:number})=>shifts?.[y*columns+x] ?? 0}
  const pixels = new Uint8ClampedArray((columns+2*mx)*(rows+2*my)*density*density*4)
  paintLightFilm({...film,field:{emitters},ground,visibility},pixels,mx,my)
  scope.postMessage({id,pixels},[pixels.buffer])
}
scope.postMessage(null)