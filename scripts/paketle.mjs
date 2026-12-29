// Derlemeden sonra çalışır: takvim dosyaları, surum.json ve çevrimdışı çalışma için service worker üretir.
import { createHash } from 'node:crypto'
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { join, relative } from 'node:path'

const DIST = 'dist'
const oku = (y) => JSON.parse(readFileSync(y, 'utf8'))
const surum = oku('package.json').version

/* Yarış başına .ics: iPhone "Takvime ekle" penceresini yalnızca gerçek bir dosya bağlantısında açıyor */
const bugun = new Date().toISOString().slice(0, 10)
const damga = oku(join(DIST, 'veri/durum.json')).kaynak.passtiming.cekildi.replace(/[-:]/g, '')
const kac = (s) => s.replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/([,;])/g, '\\$1')
const ertesi = (s) => new Date(Date.parse(s + 'T00:00:00Z') + 864e5).toISOString().slice(0, 10).replace(/-/g, '')
mkdirSync(join(DIST, 'takvim'), { recursive: true })
const liste = {}
for (const r of [...oku(join(DIST, 'veri/turkiye.json')), ...oku(join(DIST, 'veri/dunya.json'))]) {
  if (r.d < bugun || r.tb || r.x) continue
  if (!/^[\w.-]+$/.test(r.id)) throw new Error('Dosya adına uygun olmayan kimlik: ' + r.id)
  const uyari = [7, 1].flatMap((g) => ['BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + kac(r.n), `TRIGGER:-P${g}D`, 'END:VALARM'])
  const satir = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Yaris Takvimi//TR', 'BEGIN:VEVENT', `UID:${r.id}@yaris-takvimi`,
    'DTSTAMP:' + damga, 'DTSTART;VALUE=DATE:' + r.d.replace(/-/g, ''), 'DTEND;VALUE=DATE:' + ertesi(r.e ?? r.d),
    'SUMMARY:' + kac(r.n), 'LOCATION:' + kac([r.c, r.p].filter(Boolean).join(', ')),
    'DESCRIPTION:' + kac([(r.k ?? []).join(', '), r.fu ?? r.u ?? ''].filter(Boolean).join('\n')), ...uyari, 'END:VEVENT', 'END:VCALENDAR', '']
  writeFileSync(join(DIST, 'takvim', r.id + '.ics'), satir.join('\r\n'))
  liste[r.id] = r.d
}

writeFileSync(join(DIST, 'takvim-liste.json'), JSON.stringify(liste) + '\n')
writeFileSync(join(DIST, 'surum.json'), JSON.stringify({ surum }) + '\n')

/* Service worker. Önbellek adı yalnızca uygulama dosyalarına bağlıdır, yarış verisi hesaba katılmaz. */
const dosyalar = readdirSync(DIST, { recursive: true, withFileTypes: true })
  .filter((d) => d.isFile())
  .map((d) => relative(DIST, join(d.parentPath, d.name)).replaceAll('\\', '/'))
  .filter((y) => !/^(takvim\/|surum\.json|sw\.js|CNAME|\.)/.test(y))
  .sort()
const ozet = createHash('sha256').update(surum)
for (const y of dosyalar) if (!/^(veri\/|takvim-liste)/.test(y)) ozet.update(y).update(readFileSync(join(DIST, y)))
const sablon = readFileSync('scripts/sw.sablon.js', 'utf8')
writeFileSync(join(DIST, 'sw.js'), sablon
  .replace('__SURUM__', `${surum}-${ozet.digest('hex').slice(0, 12)}`)
  .replace('[/*DOSYALAR*/]', JSON.stringify(['./', ...dosyalar.filter((y) => y !== 'index.html').map((y) => './' + y)], null, 1)))
console.log(`Sürüm ${surum}, ${dosyalar.length} çevrimdışı dosya, ${Object.keys(liste).length} takvim dosyası`)
