/**
 * Vagabond Codex emblem: a closed codex tilted 7° counterclockwise, with a spine, a hint of page edges and a serif V.
 * Drawn in currentColor so it follows the theme; the same geometry is used by the favicon (public/icons/vagabond-codex.svg).
 */
export function BrandMark({ size = 28, className }: { size?: number; className?: string }) {
  return <svg className={className} width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <g transform="rotate(-7 12 12)" stroke="currentColor" strokeLinejoin="round" strokeLinecap="round">
      <path d="M7.4 21h11.3a1.4 1.4 0 0 0 1.4-1.4V5.2" strokeWidth="1.1" />
      <rect x="4" y="3" width="14.5" height="16.5" rx="1.2" strokeWidth="1.5" />
      <path d="M6.9 3.4v15.7" strokeWidth="1.1" />
      <path d="M8.4 7h3.9v.7h-.8l1.9 5.9 1.9-5.9h-.9V7h2.9v.7h-.6l-3.1 8.6h-1.1L9.6 7.7h-1.2z"
        fill="currentColor" stroke="none" />
    </g>
  </svg>
}
