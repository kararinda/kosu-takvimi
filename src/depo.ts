/** IndexedDB üzerinde küçük bir anahtar-değer deposu. Açılamazsa uygulama kayıtsız çalışmayı sürdürür. */
const AD = 'yaris-takvimi'
let acik: Promise<IDBDatabase> | null = null

function ac(): Promise<IDBDatabase> {
  acik ??= new Promise((tamam, hata) => {
    const i = indexedDB.open(AD, 1)
    i.onupgradeneeded = () => i.result.createObjectStore('kv')
    i.onsuccess = () => {
      // iOS uzun süre arka planda kalan uygulamada bağlantıyı kapatabilir: sonraki işlemde yeniden açılır
      i.result.onclose = () => (acik = null)
      i.result.onversionchange = () => (i.result.close(), (acik = null))
      tamam(i.result)
    }
    i.onerror = () => ((acik = null), hata(i.error))
  })
  return acik
}

async function islem<T>(kip: IDBTransactionMode, is: (d: IDBObjectStore) => IDBRequest<T>, tekrar = true): Promise<T> {
  try {
    const db = await ac()
    return await new Promise<T>((tamam, hata) => {
      const t = db.transaction('kv', kip)
      const i = is(t.objectStore('kv'))
      t.oncomplete = () => tamam(i.result)
      t.onerror = t.onabort = () => hata(t.error)
    })
  } catch (h) {
    acik = null
    if (tekrar) return islem(kip, is, false)
    throw h
  }
}

export const oku = <T>(anahtar: string): Promise<T | undefined> => islem<T>('readonly', (d) => d.get(anahtar))
export const yaz = (anahtar: string, deger: unknown): Promise<unknown> =>
  islem('readwrite', (d) => d.put(deger, anahtar))

let istendi = false
/** İlk kayıtta tarayıcıdan verinin kendiliğinden silinmemesini ister. */
export function kaliciIste(): void {
  if (istendi) return
  istendi = true
  void navigator.storage?.persist?.().catch(() => false)
}
export const kaliciMi = async (): Promise<boolean> =>
  (await navigator.storage?.persisted?.().catch(() => false)) ?? false
