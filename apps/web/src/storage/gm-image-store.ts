import { indexedStore } from './indexed-store'

export const imageTransaction = indexedStore('vagabond-gm-images', 'images', 'Map storage is blocked')
export const originalScopeKey = (scope: string) => 'original:' + scope + ':'

export async function clearGmOriginalDrafts(scope: string) {
  const prefix = originalScopeKey(scope)
  await imageTransaction('readwrite', (store) => { store.delete(IDBKeyRange.bound(prefix, prefix + '\uffff')) })
}
