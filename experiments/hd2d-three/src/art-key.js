
export function artKey(actor,east) {
  return JSON.stringify([actor.portrait,actor.profile,actor.imbue,east])
}
