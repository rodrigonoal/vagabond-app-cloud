import type { Text } from './catalog'

export const stonesTitle: Text = ['Investigar as Pedras Desgastadas', 'Investigate the Weathered Stones']

const essence: Text = ['Essência espectral', 'Wraith Essence']
const dust: Text = ['Pó espectral', 'Spectral Dust']
const remnant: Text = ['Vestígio de geada da alma', 'Soulfrost Remnant']
const armor: Text = ['Cota espectral', 'Wraithmail']

export const undeadSpoils = (face: number) => face <= 3 ? essence : face <= 6 ? dust : face <= 9 ? remnant : armor
