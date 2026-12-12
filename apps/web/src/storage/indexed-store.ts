export function indexedStore(databaseName: string, storeName: string, blockedMessage: string) {
  let connection: Promise<IDBDatabase> | undefined

  function open() {
    if (connection) return connection
    const pending = new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open(databaseName, 1)
      request.onupgradeneeded = () => request.result.createObjectStore(storeName)
      request.onerror = () => reject(request.error)
      request.onblocked = () => reject(new Error(blockedMessage))
      request.onsuccess = () => {
        const database = request.result
        if (connection !== pending) { database.close(); return }
        database.onversionchange = () => {
          database.close()
          if (connection === pending) connection = undefined
        }
        resolve(database)
      }
    })
    connection = pending
    void pending.catch(() => { if (connection === pending) connection = undefined })
    return pending
  }

  function transact<T>(mode: IDBTransactionMode, access: (store: IDBObjectStore) => IDBRequest<T>): Promise<T>
  function transact(mode: IDBTransactionMode, access: (store: IDBObjectStore) => void): Promise<void>
  async function transact<T>(mode: IDBTransactionMode, access: (store: IDBObjectStore) => IDBRequest<T> | void): Promise<T | void> {
    const database = await open()
    return new Promise((resolve, reject) => {
      const transaction = database.transaction(storeName, mode)
      let request: IDBRequest<T> | void
      transaction.onabort = () => reject(transaction.error ?? request?.error ?? new Error('Storage transaction aborted.'))
      transaction.oncomplete = () => resolve(request?.result)
      try { request = access(transaction.objectStore(storeName)) }
      catch (error) { transaction.abort(); reject(error) }
    })
  }
  return transact
}
