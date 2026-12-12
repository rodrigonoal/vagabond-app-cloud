export const floatingUtilityEvent = 'vagabond-floating-utility'

export function openFloatingUtility(name: 'cards' | 'dice') {
  window.dispatchEvent(new CustomEvent(floatingUtilityEvent, { detail: name }))
}
