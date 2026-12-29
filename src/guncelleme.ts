import { SURUM } from './surum'

export type Baglanti = 'bilinmiyor' | 'guncel' | 'cevrimdisi' | 'hazirlaniyor'
export const denetim: { durum: Baglanti; zaman: number } = { durum: 'bilinmiyor', zaman: 0 }

let kayit: ServiceWorkerRegistration | undefined
let bosta: () => boolean = () => true
let devraldi = false

/**
 * Yeni sürüme geçiş iki adımdır: bekleyen service worker devralır, sonra sayfa bir kez yenilenir.
 * Kullanıcı bir işin ortasındaysa ikisi de bekler; sonraki açılışta ya da uygulama arka plana geçince yapılır.
 */
function gec(): void {
  if (!(document.hidden || bosta())) return
  if (devraldi) location.reload()
  else if (navigator.serviceWorker?.controller) kayit?.waiting?.postMessage('gec')
}

const bekle = (ms: number) => new Promise((t) => setTimeout(t, ms))

/**
 * Service worker yenilendiği hâlde ekranda eski sürüm kaldı mı? Tarayıcı devralma olayını her zaman bildirmiyor,
 * bu yüzden açık sayfanın betiği, çevrimdışı kopyadaki sayfanın betiğiyle doğrudan karşılaştırılır.
 */
async function sayfayiDenetle(): Promise<void> {
  const betik = document.querySelector<HTMLScriptElement>('script[type=module][src]')?.src.split('/').pop()
  for (let i = 0; i < 20 && betik && !devraldi; i++) {
    await bekle(500)
    if (kayit?.installing || kayit?.active?.state !== 'activated') continue
    if (kayit.waiting) {
      gec() // kullanıcı meşgulse bir şey yapmaz, birazdan yeniden bakılır
      continue
    }
    const sayfa = await fetch('./').then(
      (y) => y.text(),
      () => '',
    )
    if (!sayfa || sayfa.includes(betik) || sessionStorage.getItem('yenilendi') === betik) return
    sessionStorage.setItem('yenilendi', betik) // aynı sürüm için yalnızca bir kez: sonsuz yenileme olmasın
    devraldi = true
    gec()
  }
}

function izle(s: ServiceWorker | null): void {
  s?.addEventListener('statechange', () => s.state === 'installed' && (gec(), void sayfayiDenetle()))
}

/** Yeni sürüm var mı? Bağlantı yoksa 5 saniyede vazgeçer, uygulama bu sırada zaten çalışıyordur. */
export async function denetle(): Promise<Baglanti> {
  try {
    if (!navigator.onLine) throw new Error('çevrimdışı')
    const y = await fetch('./surum.json', { cache: 'no-store', signal: AbortSignal.timeout(5000) })
    if (!y.ok) throw new Error(String(y.status))
    const { surum } = (await y.json()) as { surum: string }
    denetim.durum = surum === SURUM ? 'guncel' : 'hazirlaniyor'
    void kayit?.update().then(gec, () => {})
  } catch {
    denetim.durum = 'cevrimdisi'
  }
  denetim.zaman = Date.now()
  return denetim.durum
}

export async function guncellemeBaslat(bostaMi: () => boolean): Promise<void> {
  bosta = bostaMi
  document.addEventListener('visibilitychange', () => document.hidden && gec())
  if (import.meta.env.PROD && 'serviceWorker' in navigator) {
    try {
      kayit = await navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' })
      kayit.addEventListener('updatefound', () => izle(kayit?.installing ?? null))
      izle(kayit.installing)
      gec()
      void sayfayiDenetle()
    } catch {
      /* Çevrimdışı destek kurulamadı: uygulama yine çalışır */
    }
  }
}
