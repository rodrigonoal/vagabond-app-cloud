const maxImageSide = 2048
const encoding = { type: 'image/webp', quality: .86 }

export type MapPreviewRequest = { file: File; maxDataLength: number }
export type MapPreview = { blob: Blob; width: number; height: number }

export async function encodeMapPreview({ file, maxDataLength }: MapPreviewRequest, canvas: HTMLCanvasElement | OffscreenCanvas,
  signal?: AbortSignal): Promise<MapPreview> {
  signal?.throwIfAborted()
  const image = await createImageBitmap(file)
  try {
    const context = canvas.getContext('2d')
    if (!context || !('drawImage' in context)) throw new Error('Canvas unavailable')
    let reduction = Math.min(1, maxImageSide / Math.max(image.width, image.height))
    for (;;) {
      signal?.throwIfAborted()
      canvas.width = Math.max(1, Math.round(image.width * reduction))
      canvas.height = Math.max(1, Math.round(image.height * reduction))
      context.drawImage(image, 0, 0, canvas.width, canvas.height)
      const blob = 'convertToBlob' in canvas ? await canvas.convertToBlob(encoding)
        : await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, encoding.type, encoding.quality))
      if (blob?.type.startsWith('image/')) {
        const dataLength = ('data:' + blob.type + ';base64,').length + 4 * Math.ceil(blob.size / 3)
        if (dataLength <= maxDataLength) return { blob, width: image.width, height: image.height }
      }
      if (!blob || (canvas.width === 1 && canvas.height === 1)) throw new Error('Image encoding failed')
      reduction *= .75
    }
  } finally { image.close() }
}
