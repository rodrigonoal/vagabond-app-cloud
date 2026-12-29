const images = import.meta.glob<string>('./plates/*.webp', { eager: true, import: 'default' })

export function plateUrl(id?: string) {
  return id ? images[`./plates/${id}.webp`] : undefined
}

/** Decorative catalog art. The surrounding label identifies the subject. */
export function Plate({ id, className = '' }: { id?: string; className?: string }) {
  const src = plateUrl(id)
  return src ? <img data-plate={id} className={`codex-plate ${className}`} src={src} width={378} height={334} alt="" draggable={false} loading="lazy" /> : null
}
