// Derlemeden önce veri dalındaki son yarış listesini public/veri'ye alır. Ulaşılamazsa depodaki kopyayla derlenir.
import { readFileSync, writeFileSync } from 'node:fs'

const UZAK = 'https://raw.githubusercontent.com/kararinda/kosu-takvimi/veri'
const zaman = (d) => Math.max(...Object.values(d.kaynak).map((k) => Date.parse(k?.cekildi ?? '') || 0))
try {
  const metin = {}
  for (const ad of ['durum', 'turkiye', 'dunya']) {
    const y = await fetch(`${UZAK}/${ad}.json`, { signal: AbortSignal.timeout(20000) })
    if (!y.ok) throw new Error(`${ad}.json ${y.status}`)
    metin[ad] = await y.text()
    JSON.parse(metin[ad])
  }
  if (zaman(JSON.parse(metin.durum)) > zaman(JSON.parse(readFileSync('public/veri/durum.json', 'utf8')))) {
    for (const ad in metin) writeFileSync(`public/veri/${ad}.json`, metin[ad])
    console.log('Yarış verisi veri dalından alındı')
  } else console.log('Depodaki yarış verisi güncel')
} catch (h) {
  console.log('Veri dalı okunamadı, depodaki kopya kullanılıyor:', h.message)
}
