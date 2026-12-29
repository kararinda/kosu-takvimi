import { oku, yaz } from './depo'
import type { Veri, VeriDurumu, Yaris } from './tipler'

/** Her sabah GitHub Actions'ın yenilediği dal. Okunamazsa uygulamayla yayınlanan kopya kullanılır. */
const UZAK = 'https://raw.githubusercontent.com/kararinda/kosu-takvimi/veri'
const YEREL = './veri'

async function al<T>(kok: string, ad: string, sure: number): Promise<T> {
  const y = await fetch(`${kok}/${ad}.json`, { cache: 'no-store', signal: AbortSignal.timeout(sure) })
  if (!y.ok) throw new Error(`${ad}: ${y.status}`)
  return (await y.json()) as T
}

async function hepsi(kok: string, durum: VeriDurumu, sure: number): Promise<Veri> {
  const [tr, dunya] = await Promise.all([al<Yaris[]>(kok, 'turkiye', sure), al<Yaris[]>(kok, 'dunya', sure)])
  if (!Array.isArray(tr) || !Array.isArray(dunya) || tr.length < 50) throw new Error('Eksik yarış verisi')
  return { yarislar: [...tr, ...dunya], durum }
}

/** Açılış: telefondaki son veri. İlk açılışta uygulamayla gelen veri. */
export async function ilkVeri(): Promise<Veri> {
  const v = await oku<Veri>('veri').catch(() => undefined)
  if (v?.yarislar?.length) return v
  const yeni = await hepsi(YEREL, await al<VeriDurumu>(YEREL, 'durum', 20000), 30000)
  void yaz('veri', yeni).catch(() => {})
  return yeni
}

const zaman = (d: VeriDurumu) => Math.max(...Object.values(d.kaynak).map((k) => Date.parse(k?.cekildi ?? '') || 0))

/** Daha yeni veri varsa indirir. Yoksa ya da bağlantı kurulamazsa null. */
export async function tazele(eski: Veri): Promise<Veri | null> {
  for (const kok of [UZAK, YEREL]) {
    try {
      const durum = await al<VeriDurumu>(kok, 'durum', 8000)
      if (zaman(durum) <= zaman(eski.durum)) continue
      const yeni = await hepsi(kok, durum, 20000)
      await yaz('veri', yeni).catch(() => {})
      return yeni
    } catch {
      /* sıradaki kaynağa geç */
    }
  }
  return null
}

let takvim: Record<string, string> = {}
/** Hazır .ics dosyaları: uygulama yayınlandıktan sonra eklenen ya da tarihi değişen yarışta kullanılmaz. */
export const takvimYukle = (): Promise<void> =>
  fetch('./takvim-liste.json').then(
    async (y) => void (y.ok && (takvim = (await y.json()) as Record<string, string>)),
    () => {},
  )
export const takvimVar = (r: Yaris): boolean => takvim[r.id] === r.d
