import { AY } from './sabit'
import type { Yaris } from './tipler'
export const esc = (s: unknown) =>
  String(s ?? '').replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!,
  )
export const fold = (s: string) =>
  s.toLocaleLowerCase('tr').replace(/[çğıöşüâ]/g, (c) => 'cgiosua'['çğıöşüâ'.indexOf(c)])
export const iso = (d: Date) =>
  d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0')
export const dt = (s: string) => {
  const [a, b, c] = s.split('-').map(Number)
  return new Date(a, b - 1, c)
}
export const bug = () => iso(new Date())
export const gun = (s: string) => Math.round((+dt(s) - +dt(bug())) / 864e5)
export const uz = (s: string) => {
  const d = dt(s)
  return d.getDate() + ' ' + AY[d.getMonth()] + ' ' + d.getFullYear()
}
export const mon = (ym: string) => AY[+ym.slice(5) - 1] + ' ' + ym.slice(0, 4)
/** UTC zaman damgasını telefonun saatinde gösterir */
export const zaman = (s: string | number) => {
  const d = new Date(s),
    k = iso(d),
    g = -gun(k),
    saat = String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0')
  return (g <= 0 ? 'bugün' : g === 1 ? 'dün' : uz(k)) + ' ' + saat
}
export const son = (r: Yaris) => r.e || r.d
export const gec = (r: Yaris) => son(r) < bug()
export const yer = (r: Yaris) => [r.c, r.p].filter(Boolean).join(', ')
export const tar = (r: Yaris) => (r.tb ? mon(r.d.slice(0, 7)) + ', günü belli değil' : uz(r.d))
export const say = (r: Yaris) => {
  if (r.tb) return 'Tarih bekleniyor'
  const g = gun(r.d)
  return g > 1 ? g + ' gün kaldı' : g === 1 ? 'Yarın' : g === 0 ? 'Bugün' : gec(r) ? -g + ' gün önce' : 'Sürüyor'
}
export const sure = (s: number) => {
  const h = Math.floor(s / 3600),
    m = Math.floor((s % 3600) / 60),
    x = s % 60
  return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(x).padStart(2, '0')
}
export const tempo = (s: number, k: number) => {
  const p = Math.round(s / k)
  return Math.floor(p / 60) + ':' + String(p % 60).padStart(2, '0')
}
const ertesi = (s: string) => {
  const d = dt(s)
  d.setDate(d.getDate() + 1)
  return iso(d).replace(/-/g, '')
}
export const acik = (r: Yaris) => [(r.k || []).join(', '), r.fu || r.u || ''].filter(Boolean).join('\n')
export const gcal = (r: Yaris) =>
  'https://calendar.google.com/calendar/render?action=TEMPLATE&text=' +
  encodeURIComponent(r.n) +
  '&dates=' +
  r.d.replace(/-/g, '') +
  '/' +
  ertesi(son(r)) +
  '&location=' +
  encodeURIComponent(yer(r)) +
  '&details=' +
  encodeURIComponent(acik(r))
const k = (s: string) =>
  s
    .replace(/\\/g, '\\\\')
    .replace(/\n/g, '\\n')
    .replace(/([,;])/g, '\\$1')
/** Takvim dosyası: 7 gün ve 1 gün önce hatırlatmalı tüm gün etkinliği */
export const ics = (r: Yaris) =>
  [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Yaris Takvimi//TR',
    'BEGIN:VEVENT',
    'UID:' + r.id + '@yaris-takvimi',
    'DTSTAMP:' + new Date().toISOString().replace(/[-:]|\.\d+/g, ''),
    'DTSTART;VALUE=DATE:' + r.d.replace(/-/g, ''),
    'DTEND;VALUE=DATE:' + ertesi(son(r)),
    'SUMMARY:' + k(r.n),
    'LOCATION:' + k(yer(r)),
    'DESCRIPTION:' + k(acik(r)),
    ...[7, 1].flatMap((g) => [
      'BEGIN:VALARM',
      'ACTION:DISPLAY',
      'DESCRIPTION:' + k(r.n),
      'TRIGGER:-P' + g + 'D',
      'END:VALARM',
    ]),
    'END:VEVENT',
    'END:VCALENDAR',
    '',
  ].join('\r\n')
