export const rageEyes = new WeakMap<HTMLCanvasElement, number[]>()

// Tint the ink on a separate plane, independent of world lighting and sight.
export function paintRage(canvas: HTMLCanvasElement, portrait: CanvasRenderingContext2D, eyes: number[]) {
  rageEyes.set(canvas, eyes)
  const { width, height } = canvas
  const ctx = canvas.getContext('2d')!
  ctx.clearRect(0, 0, width, height)
  ctx.save()
  ctx.drawImage(portrait.canvas, 0, 0)
  ctx.globalCompositeOperation = 'source-in'
  ctx.fillStyle = '#ff282d'
  ctx.fillRect(0, 0, width, height)
  // Draw only the diffuse part of the shadow outside the painted silhouette.
  ctx.globalCompositeOperation = 'destination-over'
  ctx.shadowBlur = 10
  ctx.shadowOffsetX = width * 2
  ctx.shadowColor = '#f006295e'
  ctx.drawImage(portrait.canvas, -width * 2, 0)
  ctx.restore()
  ctx.save()
  ctx.globalCompositeOperation = 'destination-out'
  ctx.globalAlpha = .91
  ctx.drawImage(portrait.canvas, 0, 0)
  ctx.restore()
  ctx.save()
  ctx.shadowColor = '#ff0014'
  ctx.shadowBlur = 4
  ctx.fillStyle = '#ff0b17'
  for (const i of eyes) ctx.fillRect(i % width, Math.floor(i / width), 1, 1)
  ctx.restore()
}
