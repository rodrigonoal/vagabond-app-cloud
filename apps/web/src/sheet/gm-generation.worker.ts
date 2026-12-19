import { gmAreaCoverage } from '@vagabond/domain/gm-area-geometry'
import { generateGmTacticalDraft, type GmTacticalDraftRequest } from '@vagabond/domain/gm-tactical-draft'

self.onmessage = ({data}:MessageEvent<GmTacticalDraftRequest>) => {
  self.postMessage(generateGmTacticalDraft(data,gmAreaCoverage))
}