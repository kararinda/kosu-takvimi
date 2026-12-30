import { esc, sure, tempo } from './bicim'
import type { Isaret, Yaris } from './tipler'

export const YARI = 21.0975
export const TAM = 42.195
export const kmYaz = (km: number) => String(Math.round(km * 10) / 10).replace('.', ',')
export const kmAd = (km: number) => (km === YARI ? 'yarı maraton' : km === TAM ? 'maraton' : kmYaz(km) + ' km')

/** Yarışın mesafe etiketlerinden koşulabilecek uzunluklar. Çocuk ve benzeri yan koşular önerilmez. */
export function mesafeler(r: Yaris): number[] {
  const l = new Set<number>()
  for (const k of r.k || []) {
    if (/çocuk|minik|köpek|bayrak|bisiklet|ride/i.test(k)) continue
    if (k === 'Yarı') l.add(YARI)
    else if (k === 'Maraton') l.add(TAM)
    else {
      const n = parseFloat((/(?:^|[^\d,])(\d+(?:,\d+)?)K(?![a-zçğıöşü])/i.exec(k)?.[1] || '').replace(',', '.'))
      if (n >= 1) l.add(n >= 21 && n <= 21.2 ? YARI : n >= 42 && n <= 42.3 ? TAM : n)
    }
  }
  return [...l].sort((a, b) => a - b)
}

/** Hedef tam ve makulse km ve saniye; tempo 2:30 ile 15:00 /km arasında olmalı. */
export function hedef(m: Isaret | undefined): { km: number; sn: number } | null {
  if (!m?.hm || !m.hs) return null
  const p = m.hs / m.hm
  return p >= 150 && p <= 900 ? { km: m.hm, sn: m.hs } : null
}

/** 5 saniyelik düzgün tempoya yuvarlayarak hızlandırır (-1) ya da yavaşlatır (1). */
export function oynat(h: { km: number; sn: number }, yon: number): number {
  const p = Math.round(h.sn / h.km),
    y = yon < 0 ? (Math.ceil(p / 5) - 1) * 5 : (Math.floor(p / 5) + 1) * 5
  return Math.round(Math.min(900, Math.max(150, y)) * h.km)
}

export function gecisler(km: number): number[] {
  const a = km <= 6 ? 1 : km <= 12 ? 2 : km <= 60 ? 5 : 10,
    l: number[] = []
  for (let x = a; x < km - 0.3; x += a) l.push(x)
  if (km === TAM) l.push(YARI)
  return l.sort((x, y) => x - y)
}

export function plan(m: Isaret): string {
  const h = hedef(m)
  if (!h) {
    if (!m.hs) return '<p class="nt">Süreyi yazınca tempon ve geçiş sürelerin çıkar.</p>'
    if (!m.hm) return '<p class="nt">Mesafeyi seç ya da yaz.</p>'
    return `<p class="nt c">Süreyi ya da mesafeyi kontrol et: ${kmAd(m.hm)} için ${sure(m.hs)}, ${tempo(m.hs, m.hm)} /km tempo demek.</p>`
  }
  return `<div class="hp"><button class="btn" data-a="htempo" data-k="-1" aria-label="Tempoyu 5 saniye hızlandır">−5 sn</button><div><b>${tempo(h.sn, h.km)}</b><span>dakika / km</span></div><button class="btn" data-a="htempo" data-k="1" aria-label="Tempoyu 5 saniye yavaşlat">+5 sn</button></div>
 <h4 class="hgb">Bu tempoyla geçiş sürelerin</h4><dl class="hg">${gecisler(h.km)
   .map((x) => `<div><dt>${x === YARI ? 'Yarı yolda (21,1 km)' : x + '. km’de'}</dt><dd>${sure(Math.round((x * h.sn) / h.km))}</dd></div>`)
   .join('')}<div class="so"><dt>Bitişte (${kmYaz(h.km)} km)</dt><dd>${sure(h.sn)}</dd></div></dl>`
}

/** Hedef bölümü. baska: kullanıcı mesafeyi kendisi yazmak istiyor. */
export function hedefKutu(r: Yaris, m: Isaret, baska: boolean): string {
  const l = mesafeler(r),
    el = baska || !l.length || (!!m.hm && !l.includes(m.hm)),
    s = m.hs || 0,
    v = (x: number) => (s ? x : '')
  return `${
    l.length
      ? `<div class="hc" role="group" aria-label="Koşacağın mesafe">${l.map((k) => `<button data-a="hkm" data-k="${k}" aria-pressed="${!el && m.hm === k}">${k === YARI ? 'Yarı' : k === TAM ? 'Maraton' : kmYaz(k) + 'K'}</button>`).join('')}<button data-a="hkm" data-k="" aria-pressed="${el}">Başka</button></div><p class="nt">Mesafeler kaynaktan geliyor. Eksik ya da yanlışsa “Başka”ya dokunup kendin yaz.</p>`
      : ''
  }${el ? `<label class="f">Koşacağın mesafe (km)<input id="hkm" inputmode="decimal" maxlength="7" placeholder="Örn. 12,5" value="${m.hm ? esc(String(m.hm).replace('.', ',')) : ''}"></label>` : ''}<label class="f" for="hsa">Hedef süren</label><div class="tm" style="margin:-8px 0 12px"><span><input id="hsa" inputmode="numeric" maxlength="2" placeholder="0" aria-label="Hedef saat" value="${v(Math.floor(s / 3600))}"><i aria-hidden="true">saat</i></span><span><input id="hdk" inputmode="numeric" maxlength="2" placeholder="0" aria-label="Hedef dakika" value="${v(Math.floor((s % 3600) / 60))}"><i aria-hidden="true">dakika</i></span><span><input id="hsn" inputmode="numeric" maxlength="2" placeholder="0" aria-label="Hedef saniye" value="${v(s % 60)}"><i aria-hidden="true">saniye</i></span></div><div id="hpl">${plan(m)}</div>`
}

const fark = (s: number) =>
  [
    [Math.floor(s / 3600), 'sa'],
    [Math.floor((s % 3600) / 60), 'dk'],
    [s % 60, 'sn'],
  ]
    .filter(([n]) => n)
    .map((x) => x.join(' '))
    .join(' ')

/** Yarıştan sonra: hedefle karşılaştırma. Koşulan mesafe hedeftekinden farklıysa yalnızca hedef yazılır. */
export function sonuc(m: Isaret): string {
  const h = hedef(m)
  if (!h) return ''
  const bas = `Hedefin ${kmAd(h.km)} için ${sure(h.sn)} idi`
  if (!m.sn || !m.km || Math.abs(m.km - h.km) > h.km * 0.015) return bas + '.'
  const d = m.sn - h.sn
  return d ? `${bas}, ${fark(Math.abs(d))} ${d < 0 ? 'daha hızlı koştun' : 'geride kaldın'}.` : `${bas}, tam tutturdun.`
}
