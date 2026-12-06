/// <reference lib="webworker" />

import { encodeMapPreview } from './gm-map-preview'
import type { MapPreviewRequest } from './gm-map-preview'

declare const self: DedicatedWorkerGlobalScope

self.onmessage = ({ data }: MessageEvent<MapPreviewRequest>) => {
  void encodeMapPreview(data, new OffscreenCanvas(1, 1))
    .then((preview) => self.postMessage(preview), () => self.postMessage(null))
}
