import { Compass, Map, Timer } from 'lucide-react'

/** Movement is told apart by time scale: per Turn, per Scene and per Shift. */
export const speedIcons = { turn: Timer, scene: Compass, shift: Map }
export type SpeedScale = keyof typeof speedIcons
