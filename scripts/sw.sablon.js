const ONEK = 'yaris-takvimi-'
const ONBELLEK = ONEK + '__SURUM__'
const DOSYALAR = [/*DOSYALAR*/]

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(ONBELLEK).then((o) => o.addAll(DOSYALAR.map((y) => new Request(y, { cache: 'reload' })))))
})
self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((k) => Promise.all(k.filter((a) => a.startsWith(ONEK) && a !== ONBELLEK).map((a) => caches.delete(a))))
      .then(() => self.clients.claim()),
  )
})
// Yeni sürüm hazır bekler; uygulama boşta olduğunda geçişi kendisi ister
self.addEventListener('message', (e) => {
  if (e.data === 'gec') self.skipWaiting()
})

/** Yarış verisi: önce ağ, 6 saniyede gelmezse ya da bağlantı yoksa son indirilen. */
async function veri(istek) {
  const o = await caches.open(ONBELLEK)
  try {
    const y = await fetch(istek, { signal: AbortSignal.timeout(6000) })
    if (y.ok) await o.put(istek, y.clone())
    return y
  } catch (h) {
    const eski = await o.match(istek, { ignoreSearch: true })
    if (eski) return eski
    throw h
  }
}

self.addEventListener('fetch', (e) => {
  const adres = new URL(e.request.url)
  const kapsam = new URL(self.registration.scope)
  if (e.request.method !== 'GET' || adres.origin !== kapsam.origin || !adres.pathname.startsWith(kapsam.pathname)) return
  const yol = adres.pathname.slice(kapsam.pathname.length)
  if (yol === 'surum.json' || yol.startsWith('takvim/')) return
  if (yol.startsWith('veri/')) return e.respondWith(veri(e.request))
  const istek = e.request.mode === 'navigate' ? './' : e.request
  e.respondWith(
    caches.open(ONBELLEK).then((o) => o.match(istek, { ignoreSearch: true })).then((y) => y ?? fetch(e.request)),
  )
})
