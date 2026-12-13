/// <reference lib="webworker" />

import { generateGmEncounter } from '@vagabond/domain/gm-encounter-generation'
import type { GmGenerationRequest } from '@vagabond/domain/gm-encounter-generation'

import { gmAreaCoverage } from './gm-map-geometry'

declare const self: DedicatedWorkerGlobalScope

self.onmessage = ({ data }: MessageEvent<GmGenerationRequest>) => {
  self.postMessage(generateGmEncounter(data, gmAreaCoverage))
}
