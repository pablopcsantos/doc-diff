import type { CompareOptions, ComparisonStats } from '../types'

const DB_NAME = 'doc-diff'
const DB_VERSION = 1
const STORE = 'comparisons'
const MAX_ENTRIES = 12

export interface HistoryEntry {
  id: string
  createdAt: number
  oldName: string
  newName: string
  oldLastModified: number
  newLastModified: number
  oldBlob: Blob
  newBlob: Blob
  options: CompareOptions
  stats: ComparisonStats
}

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION)
    request.onerror = () => reject(request.error ?? new Error('Não foi possível abrir o histórico local.'))
    request.onupgradeneeded = () => {
      const db = request.result
      if (!db.objectStoreNames.contains(STORE)) {
        const store = db.createObjectStore(STORE, { keyPath: 'id' })
        store.createIndex('createdAt', 'createdAt')
      }
    }
    request.onsuccess = () => resolve(request.result)
  })
}

function requestResult<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error ?? new Error('Falha ao acessar o histórico local.'))
  })
}

async function allEntries(db: IDBDatabase): Promise<HistoryEntry[]> {
  const transaction = db.transaction(STORE, 'readonly')
  return requestResult(transaction.objectStore(STORE).getAll()) as Promise<HistoryEntry[]>
}

export async function listComparisonHistory(): Promise<HistoryEntry[]> {
  const db = await openDatabase()
  try {
    const entries = await allEntries(db)
    return entries.sort((a, b) => b.createdAt - a.createdAt)
  } finally {
    db.close()
  }
}

export async function saveComparisonHistory(
  oldFile: File,
  newFile: File,
  options: CompareOptions,
  stats: ComparisonStats,
) {
  const db = await openDatabase()
  try {
    const entry: HistoryEntry = {
      id: crypto.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(16).slice(2)}`,
      createdAt: Date.now(),
      oldName: oldFile.name,
      newName: newFile.name,
      oldLastModified: oldFile.lastModified,
      newLastModified: newFile.lastModified,
      oldBlob: oldFile.slice(0, oldFile.size, oldFile.type),
      newBlob: newFile.slice(0, newFile.size, newFile.type),
      options: { ...options },
      stats: { ...stats },
    }

    const write = db.transaction(STORE, 'readwrite')
    await requestResult(write.objectStore(STORE).put(entry))

    const entries = (await allEntries(db)).sort((a, b) => b.createdAt - a.createdAt)
    if (entries.length > MAX_ENTRIES) {
      const cleanup = db.transaction(STORE, 'readwrite')
      const store = cleanup.objectStore(STORE)
      await Promise.all(entries.slice(MAX_ENTRIES).map((item) => requestResult(store.delete(item.id))))
    }

    return entry
  } finally {
    db.close()
  }
}

export async function deleteHistoryEntry(id: string) {
  const db = await openDatabase()
  try {
    const transaction = db.transaction(STORE, 'readwrite')
    await requestResult(transaction.objectStore(STORE).delete(id))
  } finally {
    db.close()
  }
}

export async function clearComparisonHistory() {
  const db = await openDatabase()
  try {
    const transaction = db.transaction(STORE, 'readwrite')
    await requestResult(transaction.objectStore(STORE).clear())
  } finally {
    db.close()
  }
}

export function filesFromHistory(entry: HistoryEntry) {
  const mime = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  return {
    oldFile: new File([entry.oldBlob], entry.oldName, {
      type: entry.oldBlob.type || mime,
      lastModified: entry.oldLastModified,
    }),
    newFile: new File([entry.newBlob], entry.newName, {
      type: entry.newBlob.type || mime,
      lastModified: entry.newLastModified,
    }),
  }
}
