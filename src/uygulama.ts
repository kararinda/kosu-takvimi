/**
 * Uygulamanın gövdesi: durum, ekranlar ve dokunma olayları.
 * Prototipte telefonda denenen kod burada aynen korunur; React (App.tsx) yalnızca iskeleti kurar.
 */
import { AK, GK, GU, RENK, MES, MK, BOL, BK, VIZ, VK, DIS, TAD, TK, YER, TF, PT } from './sabit'
import { acik, bug, dt, esc, fold, gcal, gec, gun, ics, iso, mon, say, sure, tar, tempo, uz, yer, zaman } from './bicim'
import { kaliciIste, kaliciMi, oku as depoOku, yaz as depoYaz } from './depo'
import { hedef, hedefKutu, mesafeler, oynat, plan, sonuc, YARI } from './hedef'
import { denetim, denetle, guncellemeBaslat } from './guncelleme'
import { ic } from './simge'
import { SURUM, YENILIKLER } from './surum'
import { takvimVar, takvimYukle, tazele } from './veri'
import type { Durum, Isaret, KaynakDurumu, Suzgec, Taslak, Veri, Yaris } from './tipler'

type Kok = Document | HTMLElement
const $ = <T extends HTMLElement = HTMLElement>(s: string, r: Kok = document): T => r.querySelector<T>(s)!
const deger = (s: string): string => $<HTMLInputElement>(s).value

let veri: Veri
let BASE: Yaris[] = []
let kimlik = new Map<string, Yaris>()

/* ---- durum ---- */
const F0 = (): Suzgec => ({ seg: 'y', c: [], t: [], m: [], a: [], b: [], v: [], i: 0, ay: '' })
/* sc: 'tr' Türkiye, 'w' yurt dışı, 'h' hepsi. f etkin süzgeç, fs her seçimin kendi süzgeci */
let st: Durum = {
  my: {},
  own: [],
  f: F0(),
  fs: { tr: F0(), w: { ...F0(), b: ['eu'] }, h: F0() },
  sc: 'tr',
  tab: 'y',
  draft: null,
}
let _a: Yaris[] | null = null
const save = () => {
  _a = null
  if (Object.keys(st.my).length) kaliciIste()
  depoYaz('durum', JSON.parse(JSON.stringify(st))).catch(() => toast('Kaydedilemedi: telefonda yer kalmamış olabilir'))
}

async function durumYukle() {
  const o = await depoOku<Durum>('durum').catch(() => undefined)
  if (o) st = { ...st, ...o, f: { ...F0(), ...o.f }, fs: { ...st.fs, ...o.fs } }
  if (st.sc !== 'tr') {
    st.fs[st.sc] = st.f
    st.f = st.fs.tr
    st.sc = 'tr'
  } // her açılışta Türkiye
  for (const f of [st.f, ...Object.values(st.fs)]) f.ay = '' // ay seçimi oturumluk
}

function veriKur(v: Veri) {
  veri = v
  BASE = v.yarislar
  kimlik = new Map()
  for (const r of BASE) for (const o of r.o || []) kimlik.set(o, r)
  for (const r of BASE) kimlik.set(r.id, r)
  esitle()
}

/** İşaretli yarışları güncel veriyle eşler: adresi değişen taşınır, kaynaktan kalkan saklanan bilgiyle kalır. */
function esitle() {
  for (const [id, m] of Object.entries(st.my)) {
    if (kendi(id)) continue
    let r = kimlik.get(id)
    if (!r && !m.r) {
      // prototip yedeği: kimlikte yıl yok
      const es = BASE.filter((z) => z.id.replace(/-\d{4}$/, '') === id)
      r = (m.s === 'r' ? es.filter(gec) : es.filter((z) => !gec(z)))[0] || es[0]
    }
    if (!r) {
      if (!m.r) delete st.my[id]
      continue
    }
    if (r.id !== id) {
      delete st.my[id]
      st.my[r.id] ??= m
    }
    if (!m.r || m.r.d === r.d || gec(r)) m.r = r // tarihi değişen yarışta eski bilgi, ayrıntı açılana kadar durur
  }
  _a = null
}
const kendi = (id: string) => /^o\d{12,}$/.test(id)
const degisti = (r: Yaris) => {
  const m = st.my[r.id]
  return m?.r && m.r.d !== r.d && !r.kayip ? m.r.d : ''
}
const kunye = (k: KaynakDurumu | undefined) =>
  k ? zaman(k.cekildi) + (k.hata ? ' (son deneme başarısız)' : '') : 'bilinmiyor'
/** Bölümün en eski kaynağı esas alınır; 3 günden eskiyse uyarır. */
const cek = () => {
  const k = veri.durum.kaynak,
    z = (st.sc === 'w' ? [k.aims] : [k.passtiming, k.taf]).map((x) => x?.cekildi || '').sort()[0]
  return z ? 'Veri çekildi: ' + zaman(z) + (Date.now() - Date.parse(z) > 3 * 864e5 ? ' · eski olabilir' : '') : ''
}

let q = '',
  cm = bug().slice(0, 7),
  cd = '',
  sel: Set<string> | null = null,
  sh: string | null = null
const all = (): Yaris[] =>
  (_a ||= [
    ...BASE,
    ...st.own,
    ...Object.entries(st.my)
      .filter(([id, m]) => m.r && !kendi(id) && !kimlik.has(id))
      .map(([, m]) => ({ ...m.r!, kayip: 1 as const })),
  ].sort((a, b) => (a.d < b.d ? -1 : a.d > b.d ? 1 : (a.tb || 0) - (b.tb || 0) || (a.n < b.n ? -1 : 1))))
const find = (id: string): Yaris | undefined => kimlik.get(id) || all().find((r) => r.id === id)
/** Daha eski yıllarda yalnızca birkaç yarış biliniyor: listelenmez, yarışın "diğer yılları" bölümünde görünür. */
const ILK_YIL = '2025'
const uy = (r: Yaris, skip = '') => {
  const f = st.f
  return (
    !r.kayip &&
    (r.d >= ILK_YIL || !!st.my[r.id] || kendi(r.id)) &&
    (st.sc === 'h' || (st.sc === 'w') === !!r.y) &&
    (!f.i || r.i) &&
    (skip === 'b' || !f.b.length || f.b.includes(r.b || '')) &&
    (skip === 'v' || !f.v.length || f.v.includes(r.v || '')) &&
    (skip === 'c' || !f.c.length || f.c.includes(r.c)) &&
    (skip === 't' || !f.t.length || f.t.includes(r.t)) &&
    (skip === 'm' || !f.m.length || (r.q || []).some((x) => f.m.includes(x))) &&
    (skip === 'a' || !f.a.length || f.a.includes(taf(r))) &&
    (!q || fold(r.n + ' ' + r.c + ' ' + (r.p || '') + ' ' + r.t + ' ' + (r.k || []).join(' ')).includes(fold(q.trim())))
  )
}
const taf = (r: Yaris): string =>
  r.y
    ? ''
    : r.a && r.a !== 'c'
      ? 'e'
      : kendi(r.id) || r.kayip || DIS.includes(r.t) || r.x
        ? ''
        : r.h
          ? 'h'
          : r.d >= '2026-04-08'
            ? 'y'
            : ''
const cel = (r: Yaris) => !!r.ad || r.a === 'c'

/* ---- satır ---- */
const bib = (r: Yaris) => {
  const d = dt(r.d)
  return `<span class="bib" style="--c:${RENK[r.t] || '#5a5557'}"><small>${r.tb ? AK[d.getMonth()] : GK[d.getDay()]}</small><b>${r.tb ? '?' : d.getDate()}</b></span>`
}
function row(r: Yaris, mode = '') {
  const m = st.my[r.id],
    k = r.k || [],
    ds = k.slice(0, 6).join(' · ') + (k.length > 6 ? ` +${k.length - 6}` : '')
  let tag = r.x
    ? '<span class="tag">İptal edildi</span>'
    : m?.s === 'k' && !gec(r)
      ? '<span class="tag ok">Kayıtlıyım</span>'
      : m?.sn
        ? `<span class="tag ok">${sure(m.sn)}${m.km ? ' · ' + tempo(m.sn, m.km) + '/km' : ''}</span>`
        : m?.s === 'r'
          ? '<span class="tag ok">Koştum</span>'
          : m && mode === 'b' && !gec(r)
            ? '<span class="tag il">İlgileniyorum</span>'
            : ''
  if (r.tb) tag += `${tag ? ' · ' : ''}<span class="tag">Günü belli değil</span>`
  if (r.kayip && !gec(r)) tag += `${tag ? ' · ' : ''}<span class="tag">Listeden kalktı</span>`
  if (degisti(r) && !gec(r)) tag += `${tag ? ' · ' : ''}<span class="tag">Tarihi değişti</span>`
  if (cel(r) && !gec(r)) tag += `${tag ? ' · ' : ''}<span class="tag">Tarih çelişiyor</span>`
  const pick = mode === 'b' ? sel : null
  return `<div class="row" data-id="${esc(r.id)}"><div class="act ${m ? 'del' : ''}">${m ? 'Listemden çıkar' : 'Listeme ekle'} ${ic(m ? 'tr' : 'star')}</div><div class="in"><button class="go ${r.x ? 'x' : ''}" data-a="${pick ? 'pick' : 'open'}"${pick ? ` aria-pressed="${pick.has(r.id)}"` : ''}>${pick ? `<span class="ck ${pick.has(r.id) ? 'on' : ''}">${ic('ck')}</span>` : ''}${bib(r)}<span class="tx"><h3>${esc(r.n)}</h3><p>${esc(yer(r))} · ${r.y ? `<span class="${r.v === 'v' ? 'taf' : ''}">${VK[r.v || 'k']}</span>` : esc(r.t)}${taf(r) === 'e' ? ` <span class="taf">${ic('ck')}TAF</span>` : ''}</p>${ds ? `<p class="ds">${esc(ds)}</p>` : ''}${tag}</span></button>${pick ? '' : `<button class="star ${m ? 'on' : ''}" data-a="star" aria-pressed="${!!m}" aria-label="${esc(r.n)} listemde">${ic('star')}</button>`}</div></div>`
}
function groups(rs: Yaris[], mode = '') {
  let o = '',
    p = ''
  for (const r of rs) {
    const y = r.d.slice(0, 7)
    if (y !== p) {
      p = y
      o += `<div class="mh"><h2>${mon(y)}</h2><span>${rs.filter((z) => z.d.startsWith(y)).length} yarış</span></div>`
    }
    o += row(r, mode)
  }
  return o
}
type Cok = 'c' | 't' | 'm' | 'a' | 'b' | 'v'
const lbl = (k: Cok, ad: string, map?: Record<string, string>) => {
  const v = st.f[k]
  return !v.length ? ad : v.length === 1 ? (map ? map[v[0]] : v[0]) : ad + ' (' + v.length + ')'
}
const CIP = (): [Cok, string, Record<string, string>?][] =>
  st.sc === 'h'
    ? [
        ['m', 'Mesafe', MK],
        ['t', 'Tür'],
      ]
    : st.sc === 'w'
      ? [
          ['b', 'Bölge', BK],
          ['c', 'Ülke'],
          ['m', 'Mesafe', MK],
          ['v', 'Vize', VK],
        ]
      : [
          ['c', 'Şehir'],
          ['t', 'Tür'],
          ['m', 'Mesafe', MK],
          ['a', 'TAF onayı', TK],
        ]
const chips = () =>
  `<div class="chips"><button class="chip yer" data-a="yer">${YER[st.sc]}${ic('dn')}</button>${st.sc !== 'tr' ? `<button class="chip ${st.f.i ? 'on' : ''}" data-a="one" aria-pressed="${!!st.f.i}">Öne çıkanlar</button>` : ''}${st.tab === 'y' && st.f.ay ? `<button class="chip on" data-a="ay" data-k="${st.f.ay}" aria-label="${mon(st.f.ay)} seçimini kaldır">${mon(st.f.ay)}${ic('x')}</button>` : ''}${CIP()
    .map(
      ([k, a, m]) =>
        `<button class="chip ${st.f[k].length ? 'on' : ''}" data-a="filt" data-k="${k}">${esc(lbl(k, a, m))}${ic('dn')}</button>`,
    )
    .join(
      '',
    )}${st.f.c.length + st.f.t.length + st.f.m.length + st.f.a.length + st.f.b.length + st.f.v.length + st.f.i || st.f.ay ? `<button class="chip clr" data-a="clr">Temizle</button>` : ''}</div>`
const hdr = (t: string, b = '') =>
  `<div class="top"><h1>${t}</h1><span style="display:flex">${b}<button class="ib" data-a="info" aria-label="Ayarlar">${ic('ayr')}</button></span></div>`

/* ---- ekranlar ---- */
function liste() {
  const g = st.f.seg === 'g',
    tum = all().filter((r) => gec(r) === g && uy(r)),
    rs = (g ? [...tum].reverse() : tum).filter((r) => !st.f.ay || r.d.startsWith(st.f.ay))
  const ekle = g
    ? `<div class="gson"><p>${st.sc === 'w' ? '2025 ve 2026’dan yalnızca büyük yarışlar var. ' : ILK_YIL + ' ve sonrası listelenir. '}Koştuğun yarış burada yoksa kendin ekleyebilirsin.</p><button class="btn" data-a="add">${ic('pl')} Koştuğun yarışı ekle</button></div>`
    : ''
  return rs.length
    ? groups(rs) + ekle
    : `<div class="emp"><h2>Uyan yarış yok</h2><p>Süzgeçleri gevşet ya da aramayı değiştir.</p><p style="margin-top:16px"><button class="btn" data-a="clr">Süzgeçleri temizle</button></p></div>` + ekle
}
function lanes() {
  const g = st.f.seg === 'g',
    rs = all().filter((r) => gec(r) === g && uy(r)),
    n: Record<string, number> = {}
  for (const r of rs) n[r.d.slice(0, 7)] = (n[r.d.slice(0, 7)] || 0) + 1
  if (st.f.ay && !n[st.f.ay]) n[st.f.ay] = 0
  let ks = Object.keys(n).sort()
  if (g) ks.reverse()
  const mx = Math.max(1, ...Object.values(n))
  let py = ''
  return ks
    .map((k) => {
      const y = k.slice(0, 4),
        e = y !== py ? `<em>${y}</em>` : ''
      py = y
      return `<button class="lane" data-a="ay" data-k="${k}" aria-pressed="${st.f.ay === k}" aria-label="${mon(k)}, ${n[k]} yarış">${e}<i style="height:${25 + Math.round((n[k] / mx) * 46)}px">${n[k]}</i><b>${AK[+k.slice(5) - 1]}</b></button>`
    })
    .join('')
}
function vY() {
  const a = all().filter((r) => uy(r)),
    g = a.filter(gec).length
  return `<header class="hd">${hdr('Yarış Takvimi')}<p class="upd">${cek()}</p><div class="seg"><button data-a="seg" data-k="y" aria-pressed="${st.f.seg === 'y'}">Yaklaşan <span id="ny">${a.length - g}</span></button><button data-a="seg" data-k="g" aria-pressed="${st.f.seg === 'g'}">Geçmiş <span id="ng">${g}</span></button></div><div class="lanes">${lanes()}</div></header>
 <div class="bar"><div class="srch">${ic('srch')}<input id="ara" type="search" placeholder="${st.sc !== 'tr' ? 'Yarış ya da ülke ara' : 'Yarış, şehir, mesafe ara'}" value="${esc(q)}" autocomplete="off" enterkeyhint="search" aria-label="Yarış ara"><button class="ib" data-a="sclr" aria-label="Aramayı sil" ${q ? '' : 'hidden'}>${ic('x')}</button></div>${chips()}</div><div id="body">${liste()}</div>`
}
function vT() {
  const [y, m] = cm.split('-').map(Number),
    rs = all().filter((r) => uy(r)),
    ay = rs.filter((r) => r.d.startsWith(cm)),
    off = (new Date(y, m - 1, 1).getDay() + 6) % 7,
    nd = new Date(y, m, 0).getDate()
  let c = '<i></i>'.repeat(off)
  for (let d = 1; d <= nd; d++) {
    const k = cm + '-' + String(d).padStart(2, '0'),
      n = ay.filter((r) => r.d === k && !r.tb).length
    c += `<button class="day ${n ? 'h' : ''} ${k === bug() ? 't' : ''}" data-a="day" data-k="${k}" aria-pressed="${cd === k}" aria-label="${uz(k)}, ${n} yarış">${d}${n ? `<u>${n} yarış</u>` : ''}</button>`
  }
  const l = cd ? ay.filter((r) => r.d === cd && !r.tb) : ay
  return `<header class="hd">${hdr('Takvim', `<button style="min-height:44px;padding:0 10px;font-weight:600" data-a="bugun">Bugün</button>`)}<div class="cal"><div class="cn"><button class="ib" data-a="cm" data-k="-1" aria-label="Önceki ay">${ic('l')}</button><h2>${mon(cm)}</h2><button class="ib" data-a="cm" data-k="1" aria-label="Sonraki ay">${ic('r')}</button></div><div class="g7">${'Pt Sa Ça Pe Cu Ct Pz'
    .split(' ')
    .map((x) => `<span>${x}</span>`)
    .join(
      '',
    )}${c}</div></div></header><div class="bar">${chips()}</div><div id="body"><div class="mh"><h2>${cd ? uz(cd) : mon(cm)}</h2><span>${l.length} yarış</span></div>${l.map((r) => row(r)).join('') || '<div class="emp"><p>Bu tarihte yarış görünmüyor.</p></div>'}</div>`
}
function vB() {
  const rs = all().filter((r) => st.my[r.id]),
    up = rs.filter((r) => !gec(r)),
    old = rs.filter(gec).reverse(),
    nx = up.find((r) => !r.x && !r.tb)
  let h = ''
  if (nx) {
    const g = gun(nx.d),
      hx = hedef(st.my[nx.id])
    h = `<button class="nx" data-a="open" data-id="${esc(nx.id)}"><div class="hb">${st.my[nx.id].s === 'k' ? 'Sıradaki yarışım' : 'Sıradaki hedefim'}</div><strong>${Math.max(g, 0)}</strong><em>${g > 0 ? 'gün kaldı' + (g > 13 ? ' · ' + Math.floor(g / 7) + ' hafta hazırlık' : '') : 'bugün, bol şans!'}</em><h2>${esc(nx.n)}</h2><p>${uz(nx.d)} · ${esc(nx.c)}${hx ? `<br><b>Hedef ${sure(hx.sn)} · ${tempo(hx.sn, hx.km)} /km</b>` : ''}</p></button>`
  }
  const best: Record<string, number> = {}
  for (const r of old) {
    const m = st.my[r.id]
    if (!m.sn || !m.km) continue
    const k =
      m.km >= 4.9 && m.km <= 5.2
        ? '5K'
        : m.km >= 9.8 && m.km <= 10.3
          ? '10K'
          : m.km >= 20.9 && m.km <= 21.5
            ? 'Yarı maraton'
            : m.km >= 42 && m.km <= 42.6
              ? 'Maraton'
              : String(m.km).replace('.', ',') + ' km'
    if (!best[k] || m.sn < best[k]) best[k] = m.sn
  }
  const bs = Object.entries(best)
  return `<header class="hd" style="padding-bottom:${nx ? 2 : 10}px">${hdr('Yarışlarım', rs.length ? `<button style="min-height:44px;padding:0 10px;font-weight:600" data-a="sel">${sel ? 'Bitti' : 'Seç'}</button>` : '')}${h}</header>
 ${rs.length ? '' : `<div class="emp"><h2>Listen henüz boş</h2><p>Yarışlar sekmesinde yıldıza dokun ya da satırı sola kaydır. Seçtiklerin burada geri sayımla görünür.</p></div>`}
 ${up.length ? groups(up, 'b') : ''}
 ${bs.length ? `<div class="mh"><h2>En iyi sürelerim</h2></div><div class="pb">${bs.map(([k, v]) => `<div><span>${k}</span><b>${sure(v)}</b></div>`).join('')}${bs.length % 2 ? '<div></div>' : ''}</div>` : ''}
 ${old.length ? `<div class="mh"><h2>Geride kalanlar</h2><span>${old.length} yarış</span></div>` + old.map((r) => row(r, 'b')).join('') : ''}
 ${sel ? `<div id="bulk"><button class="btn" data-a="selall">${sel.size === rs.length ? 'Seçimi kaldır' : 'Tümünü seç'}</button><button class="btn p" data-a="bulkdel" ${sel.size ? '' : 'disabled style="opacity:.5"'}>Çıkar (${sel.size})</button></div>` : `<div class="acts"><button class="btn" data-a="add">${ic('pl')} Kendi yarışını ekle</button></div>`}`
}
/** Kırmızı başlık ekrandan çıktı mı? */
function ustRenk() {
  const h = document.querySelector('#main .hd')
  $('#cap').classList.toggle('kay', !!h && h.getBoundingClientRect().bottom <= $('#cap').offsetHeight + 1)
}
const EKRAN: Record<string, () => string> = { y: vY, t: vT, b: vB }
function draw(keep = false) {
  const m = $('#main'),
    t = m.scrollTop,
    lx = $('.lanes')?.scrollLeft || 0
  m.innerHTML = (EKRAN[st.tab] || vY)().replace('</header>', '</header><div class="ic">') + '</div>'
  m.scrollTop = keep ? t : 0
  if (keep && $('.lanes')) $('.lanes').scrollLeft = lx
  $('#tabs').innerHTML = (
    [
      ['y', 'Yarışlar', 'list'],
      ['t', 'Takvim', 'cal'],
      ['b', 'Yarışlarım', 'me'],
    ] as const
  )
    .map(
      ([k, a, i]) =>
        `<button data-a="tab" data-k="${k}" ${st.tab === k ? 'aria-current="page"' : ''}>${ic(i)}${a}</button>`,
    )
    .join('')
  ustRenk()
}

/* ---- bildirim ---- */
let tt = 0
function toast(s: string, undo?: () => void) {
  const t = $('#toast')
  clearTimeout(tt)
  t.innerHTML = `<span>${esc(s)}</span>${undo ? '<button>Geri al</button>' : ''}`
  t.hidden = false
  if (undo)
    $('button', t).onclick = () => {
      undo()
      save()
      draw(true)
      t.hidden = true
    }
  tt = window.setTimeout(
    () => {
      t.hidden = true
    },
    undo ? 6000 : 2600,
  )
}
const snap = () => JSON.stringify([st.my, st.own]),
  back = (s: string) => () => {
    ;[st.my, st.own] = JSON.parse(s)
  }
const isaret = (r: Yaris, s: string, m?: Isaret): Isaret => ({
  ...m,
  s,
  ...(kendi(r.id) ? {} : { r: { ...r, kayip: undefined } }),
})
function toggle(id: string) {
  const r = find(id),
    s = snap()
  if (!r) return
  if (st.my[id]) {
    delete st.my[id]
    toast('Listenden çıkarıldı', back(s))
  } else {
    st.my[id] = isaret(r, gec(r) ? 'r' : 'i')
    toast(gec(r) ? 'Koştukların arasına eklendi' : 'İlgilendiklerine eklendi')
  }
  save()
  draw(true)
}

/* ---- alttan panel ---- */
let kt = 0
/* Android geri tuşu paneli kapatsın diye açık panel tarayıcı geçmişine bir adım ekler */
addEventListener('popstate', () => kapat())
function open(title: string, body: string, foot = '', kind = '') {
  const s = $('#sheet')
  clearTimeout(kt)
  if (!history.state?.panel) history.pushState({ panel: 1 }, '')
  sh = kind || 'p'
  if (!document.querySelector('#toast button')) $('#toast').hidden = true
  s.innerHTML = `<div class="gr"><div><h2 id="sht">${esc(title)}</h2><button class="ib" data-a="close" aria-label="Kapat">${ic('x')}</button></div></div><div class="sb">${body}</div>${foot ? `<div class="sf">${foot}</div>` : ''}`
  s.style.transform = ''
  s.hidden = $('#scrim').hidden = false
  $('#app').classList.add('blur')
  document.documentElement.classList.add('panel')
  $('#app').inert = true
  void s.offsetHeight
  s.classList.add('up')
}
function close() {
  if (history.state?.panel) history.back()
  kapat()
}
function kapat() {
  const s = $('#sheet')
  if (!sh) return
  ;(document.activeElement as HTMLElement | null)?.blur()
  s.classList.remove('up', 'drag')
  s.style.transform = ''
  $('#app').classList.remove('blur')
  document.documentElement.classList.remove('panel')
  $('#app').inert = false
  $('#scrim').hidden = true
  sh = null
  kt = window.setTimeout(() => {
    s.hidden = true
  }, 300)
  draw(true)
}
function panelHareketi() {
  const s = $('#sheet')
  let y0: number | null = null,
    x0 = 0,
    d = 0,
    on = false,
    t0 = 0
  s.addEventListener(
    'touchstart',
    (e) => {
      y0 = null
      const h = e.target as HTMLElement
      if (h.closest('textarea')) return
      const b = $('.sb', s)
      if (!h.closest('.gr') && b.scrollTop > 0) return
      y0 = e.touches[0].clientY
      x0 = e.touches[0].clientX
      d = 0
      on = false
      t0 = Date.now()
    },
    { passive: true },
  )
  s.addEventListener(
    'touchmove',
    (e) => {
      if (y0 === null) return
      d = e.touches[0].clientY - y0
      if (!on) {
        if (d < -4 || Math.abs(e.touches[0].clientX - x0) > Math.abs(d) + 4) {
          y0 = null
          return
        }
        if (d > 6) on = true
        else return
      }
      e.preventDefault()
      s.classList.add('drag')
      s.style.transform = `translateY(${Math.max(0, d)}px)`
    },
    { passive: false },
  )
  const end = () => {
    if (y0 === null || !on) return
    y0 = null
    s.classList.remove('drag')
    if (d > 110 || d / (Date.now() - t0) > 0.55) close()
    else s.style.transform = ''
  }
  s.addEventListener('touchend', end)
  s.addEventListener('touchcancel', end)
  $('#scrim').onclick = close
}
addEventListener('keydown', (e) => {
  if (e.key === 'Escape') close()
})
const vv = window.visualViewport
function kb() {
  if (!vv) return
  const k = Math.max(0, innerHeight - vv.height - vv.offsetTop)
  document.documentElement.style.setProperty('--kb', (k > 80 ? k : 0) + 'px')
  document.documentElement.style.setProperty('--vh', vv.height + 'px')
}
vv?.addEventListener('resize', kb)
vv?.addEventListener('scroll', kb)

/* ---- süzgeç ---- */
let fk: Cok = 'c',
  fq = ''
const pay = () => (st.tab === 't' ? cm : st.f.ay)
const kume = (skip = '') =>
  all().filter(
    (r) => (st.tab === 't' || gec(r) === (st.f.seg === 'g')) && (!pay() || r.d.startsWith(pay())) && uy(r, skip),
  )
const ayN = () =>
  pay()
    ? `<div class="ayn"><span>Yalnızca ${mon(pay())} sayılıyor</span>${st.tab === 't' ? '' : '<button data-a="ayx">Tüm aylar</button>'}</div>`
    : ''
function opts() {
  const rs = kume(fk),
    n: Record<string, number> = {}
  for (const r of rs)
    for (const v of fk === 'm' ? r.q || [] : fk === 'a' ? (taf(r) ? [taf(r)] : []) : r[fk] ? [r[fk] as string] : [])
      n[v] = (n[v] || 0) + 1
  for (const v of st.f[fk]) n[v] ??= 0
  let ks = Object.keys(n)
  if (fk === 'm') ks = Object.keys(MES).filter((k) => n[k] != null)
  else if (fk === 'b') ks = Object.keys(BOL).filter((k) => n[k] != null)
  else if (fk === 'v') ks = Object.keys(VIZ).filter((k) => n[k] != null)
  else if (fk === 'a') ks = ['e', 'h', 'y'].filter((k) => n[k] != null)
  else ks.sort((a, b) => n[b] - n[a] || a.localeCompare(b, 'tr'))
  if (fq) ks = ks.filter((k) => fold(k).includes(fold(fq)))
  return (
    ks
      .map(
        (k) =>
          `<button class="opt" data-a="opt" data-k="${esc(k)}" aria-pressed="${st.f[fk].includes(k)}">${fk === 't' ? `<i class="dot" style="--c:${RENK[k] || '#5a5557'}"></i>` : ''}<span>${esc(fk === 'm' ? MES[k] : fk === 'a' ? TAD[k] : fk === 'b' ? BOL[k] : fk === 'v' ? VIZ[k] : k)}</span><small>${n[k]}</small><i class="ck ${st.f[fk].includes(k) ? 'on' : ''}">${ic('ck')}</i></button>`,
      )
      .join('') || '<p class="nt">Eşleşme yok.</p>'
  )
}
const cnt = () => kume().length
function filt(k: Cok) {
  fk = k
  fq = ''
  open(
    { c: 'Şehir', t: 'Koşu türü', m: 'Mesafe', a: 'TAF onayı', b: 'Bölge', v: 'Vize' }[k].replace(
      'Şehir',
      st.sc === 'w' ? 'Ülke' : 'Şehir',
    ),
    (k === 'c'
      ? `<div class="srch" style="margin:4px 0">${ic('srch')}<input id="fq" type="search" placeholder="${st.sc === 'w' ? 'Ülke' : 'Şehir'} ara" autocomplete="off" aria-label="Ara"></div>`
      : '') +
      `<div id="ayn">${ayN()}</div><div id="ops">${opts()}</div>` +
      (k === 'a'
        ? `<p class="nt" style="margin-top:12px">TAF listesi henüz tamamlanmamış olabilir. Listede olmamak, yarışın izinsiz olduğu anlamına gelmez.</p>`
        : k === 'v'
          ? `<p class="nt" style="margin-top:12px">Bordo pasaportla turistik seyahat için, Dışişleri Bakanlığı sayfasına göre. Kurallar değişebilir, bilet almadan kontrol et.</p>`
          : ''),
    `<button class="btn" data-a="fclr">Temizle</button><button class="btn p" data-a="close" id="fgo">${cnt()} yarışı göster</button>`,
    'f',
  )
}

/* ---- ayrıntı ---- */
function tafB(r: Yaris) {
  const k = taf(r)
  if (!k && !cel(r)) return ''
  const y = r.d.slice(0, 4),
    nerede =
      (
        {
          p: 'TAF yarış platformunda (kosu.taf.org.tr) yayımlanmış.',
          t: 'TAF’ın ' + y + (y > veri.durum.takvim.slice(0, 4) ? ' taslak' : '') + ' faaliyet takviminde var.',
          o: 'TAF’ın 2025 özel yarışma takviminde var.',
        } as Record<string, string>
      )[r.a || ''] || ''
  const m =
    (
      {
        e: nerede + (r.ad || r.tn || r.w === 't' || gec(r) ? '' : ' Tarih iki kaynakta aynı.'),
        h:
          'Bu yıl için TAF kaydı bulunamadı, ama ' +
          (r.h || []).join(' ve ') +
          ' listesinde vardı. İzin henüz eklenmemiş olabilir.',
        y: gec(r)
          ? 'TAF kaydı bulunamadı.'
          : 'Henüz eklenmemiş olabilir. İzinli olup olmadığını düzenleyiciden doğrula.',
      } as Record<string, string>
    )[k] || ''
  return `<div class="tb ${k}">${ic(k === 'e' ? 'ck' : 'inf')}<div><b>${r.a === 'c' ? 'TAF kaydı belirsiz' : TAD[k] || 'TAF kaydı'}</b>${r.a === 'c' ? '' : `<p>${esc(m)}</p>`}${r.ad ? `<p class="c">Tarih çelişiyor: TAF ${uz(r.ad)}, PassTiming ${uz(r.d)}</p>` : ''}${r.tn ? `<p class="${r.a === 'c' ? 'c' : ''}">${esc(r.tn)}</p>` : ''}${r.ak ? `<p>TAF’ta ayrıca: ${esc(r.ak.join(', '))}</p>` : ''}</div></div>`
}
const tafL = (r: Yaris) =>
  r.au
    ? TF + r.au
    : r.a === 't'
      ? 'https://taf.org.tr/ova_doc/faaliyet-takvimi/'
      : r.a === 'o'
        ? 'https://taf.org.tr/ozel-yol-yarismalari/'
        : TF
/** Aynı yarışın yılları: Türkiye'de seri no, yurt dışında kimliğin yılsız bölümü */
const seri = (r: Yaris) => (r.s ? 's' + r.s : r.y ? (/^(?:w\d+|wm-.+?)(?=-\d{4}(?:-|$))/.exec(r.id)?.[0] ?? '') : '')
let baska = false
/** Eşit tempo hesabı yokuşta yanıltır: yol koşusu dışında bölüm kapalı gelir, isteyen açar. */
function hedefBolum(r: Yaris, m: Isaret) {
  const l = mesafeler(r)
  if (!m.hm && l.length === 1) m.hm = l[0]
  const k = `<div id="hdf">${hedefKutu(r, m, baska)}</div>`
  return r.t === 'Yol Koşusu'
    ? `<h3>Hedefim</h3>${k}`
    : `<details class="hdt"${m.hs || baska ? ' open' : ''}><summary>Hedef süre ve tempo</summary><p class="nt">Hesap eşit tempo varsayar, yokuşlu parkurda yanıltır.</p>${k}</details>`
}
function detay(id: string, tut = false) {
  if (!tut) baska = false
  const r = find(id)
  if (!r) return
  id = r.id
  const m = st.my[id],
    g = gec(r),
    own = kendi(id),
    eskiT = degisti(r),
    oth = seri(r) ? BASE.filter((z) => seri(z) === seri(r) && z.id !== id).reverse() : [],
    ay = g ? [] : all().filter((z) => z.d === r.d && !z.tb && z.id !== id && z.c === r.c)
  const h = m?.sn ? Math.floor(m.sn / 3600) : '',
    mi = m?.sn ? Math.floor((m.sn % 3600) / 60) : '',
    s = m?.sn ? m.sn % 60 : '',
    hf = Math.floor(gun(r.d) / 7)
  open(
    r.n,
    `${eskiT || r.kayip ? `<div class="tb">${ic('inf')}<div><b>${r.kayip ? 'Yarış listeden kalktı' : 'Tarihi değişti'}</b><p class="c">${r.kayip ? 'Kaynakta artık görünmüyor. Ertelenmiş ya da iptal edilmiş olabilir, resmî siteden doğrula.' : `Eski tarih ${uz(eskiT)}, yeni tarih ${uz(r.d)}`}</p></div></div>` : ''}<div class="big">${bib(r)}<div><b>${r.x ? 'İptal edildi' : say(r)}</b><span>${tar(r)}${r.tb ? '' : r.e ? ' – ' + uz(r.e) : ', ' + GU[dt(r.d).getDay()]}${!g && hf > 1 && !r.x && !r.tb ? ' · ' + hf + ' hafta' : ''}</span></div></div>
 ${r.k ? `<div class="dl">${r.k.map((x) => `<span>${esc(x)}</span>`).join('')}</div>` : ''}
 <dl class="kv"><dt>Yer</dt><dd>${esc(yer(r))}</dd><dt>Tür</dt><dd>${esc(r.t)}</dd>${r.f ? `<dt>Kayıt</dt><dd>${r.f.toLocaleString('tr')} ₺${r.fe ? ', son gün ' + uz(r.fe) : ''}</dd>` : ''}${r.g ? `<dt>Katılım</dt><dd>${r.g.toLocaleString('tr')} kişi</dd>` : ''}${r.y && !g ? `<dt>Vize</dt><dd>${VIZ[r.v || 'k']}</dd>` : ''}</dl>${tafB(r)}
 <div class="sg">${(g
   ? [['r', 'Bu yarışı koştum']]
   : [
       ['i', 'İlgileniyorum'],
       ['k', 'Kayıt oldum'],
     ]
 )
   .map(
     ([k, a]) =>
       `<button data-a="stat" data-k="${k}" data-id="${esc(id)}" aria-pressed="${m?.s === k || (g && !!m)}">${m?.s === k || (g && m) ? ic(k === 'i' ? 'star' : 'ck') : ''}${a}</button>`,
   )
   .join('')}</div>${m ? `<button class="cik" data-a="stat" data-k="" data-id="${esc(id)}">Listemden çıkar</button>` : ''}
 ${m ? `${g ? `<label class="f">Koştuğun mesafe (km)<input id="km" inputmode="decimal" placeholder="Örn. 10" value="${m.km || m.hm ? String(m.km || (m.hm === YARI ? 21.1 : m.hm)).replace('.', ',') : ''}"></label><label class="f" for="sh">Süren</label><div class="tm" style="margin:-8px 0 12px"><span><input id="sh" inputmode="numeric" maxlength="2" placeholder="0" aria-label="Saat" value="${h}"><i aria-hidden="true">saat</i></span><span><input id="sm" inputmode="numeric" maxlength="2" placeholder="0" aria-label="Dakika" value="${mi}"><i aria-hidden="true">dakika</i></span><span><input id="ss" inputmode="numeric" maxlength="2" placeholder="0" aria-label="Saniye" value="${s}"><i aria-hidden="true">saniye</i></span></div><p class="nt" id="tp">${m.sn && m.km ? 'Tempon ' + tempo(m.sn, m.km) + ' /km' : ''}</p><p class="nt" id="hso">${sonuc(m)}</p>` : r.x ? '' : hedefBolum(r, m)}<label class="f">Notum<textarea id="nt" placeholder="${g ? 'Nasıl geçti?' : 'Ulaşım, konaklama, kit teslimi…'}">${esc(m.nt)}</textarea></label>` : ''}
 <div class="st2">${r.fu || r.u ? `<a class="btn p" href="${esc(g ? r.u || r.fu : r.fu || r.u)}" target="_blank" rel="noopener">${ic('ext')} ${r.y ? (r.w === 'a' ? 'AIMS yarış sayfası' : 'Yarış bilgisi') : g ? 'Resmî site' : r.fu ? 'Kayıt sayfası' : 'Resmî site / kayıt'}</a>` : ''}${r.au && !g && r.u !== TF + r.au ? `<a class="btn" href="${TF + esc(r.au)}" target="_blank" rel="noopener">${ic('ck')} TAF kayıt sayfası</a>` : ''}${r.r ? `<a class="btn" href="${PT + esc(r.r)}" target="_blank" rel="noopener">${ic('me')} Yarış sonuçları</a>` : ''}
 ${g || r.x || r.tb ? '' : `<div class="two">${own || r.kayip || !takvimVar(r) ? `<button class="btn" data-a="ics" data-id="${esc(id)}">${ic('cal')} Takvime ekle</button>` : `<a class="btn" href="./takvim/${encodeURIComponent(id)}.ics" target="_blank" rel="noopener">${ic('cal')} Takvime ekle</a>`}<a class="btn" href="${esc(gcal(r))}" target="_blank" rel="noopener">Google Takvim</a></div>`}
 <button class="btn" data-a="copy" data-id="${esc(id)}">${ic('cp')} Bilgileri kopyala</button>${own ? `<div class="two"><button class="btn" data-a="edit" data-id="${esc(id)}">Düzenle</button><button class="btn d" data-a="odel" data-id="${esc(id)}">Sil</button></div>` : ''}</div>
 ${ay.length && !r.tb ? `<h3>Aynı gün ${esc(r.c)} içinde</h3>${ay.map(old).join('')}` : ''}
 ${oth.length ? `<h3>Bu yarışın diğer yılları</h3>${oth.map(old).join('')}` : ''}
 ${own ? '' : r.y && g ? `<p class="nt" style="margin-top:14px">${r.w === 'a' ? 'Kaynak: AIMS üye yarışları takvimi.' : 'Tarihi 30 Aralık 2026’da yarış haberlerinden elle eklendi.'}</p>` : r.y ? `<p class="nt" style="margin-top:14px">${r.w === 'a' ? 'Kaynak: AIMS üye yarışları takvimi.' : 'Bu yarış AIMS takviminde yok ya da günü yazmıyor. Tarihi 29 Aralık 2026’da elle eklendi, kendiliğinden güncellenmez.'} Kayıttan ve bilet almadan önce tarihi yarışın kendi sitesinden, vizeyi konsolosluktan doğrula.</p>` : `<p class="nt" style="margin-top:14px">${g ? '' : 'Tarihler değişebilir, kayıttan önce resmî siteden doğrula. '}Kaynak: ${r.w === 't' ? '' : `<a href="${PT}${r.id.startsWith('s-') ? esc(r.r) : '/yarisma/' + esc(r.id.replace(/-\d{4}$/, ''))}" target="_blank" rel="noopener">PassTiming</a>`}${r.a ? `${r.w === 't' ? '' : ', '}<a href="${tafL(r)}" target="_blank" rel="noopener">TAF</a>` : ''}</p>`}`,
    '',
    'd:' + id,
  )
  if (eskiT) {
    m!.r = r
    save()
  }
}
const old = (z: Yaris) =>
  `<button class="old" data-a="open" data-id="${esc(z.id)}"><span>${esc(z.n)}<br><small>${tar(z)}${z.x ? ' · iptal' : ''}${z.g ? ' · ' + z.g.toLocaleString('tr') + ' kişi' : ''}</small></span>${ic('r')}</button>`

/** iPhone'da paylaşım menüsü ("Dosyalar'a Kaydet"), diğerlerinde indirme. Vazgeçilirse false. */
async function dosya(ad: string, icerik: string, tur: string): Promise<boolean> {
  const f = new File([icerik], ad, { type: tur })
  if (/iP(hone|ad|od)|Macintosh.*Mobile/.test(navigator.userAgent) && navigator.canShare?.({ files: [f] })) {
    try {
      await navigator.share({ files: [f] })
      return true
    } catch (h) {
      if ((h as Error).name === 'AbortError') return false
    }
  }
  const a = document.createElement('a'),
    u = URL.createObjectURL(f)
  a.href = u
  a.download = ad
  document.body.append(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(u), 60000)
  return true
}

/* ---- kendi yarışı ---- */
function form(r?: Yaris) {
  const v: Partial<Omit<Yaris, 'k'> & { k: string | string[] }> = r || st.draft || {},
    cs = [...new Set(BASE.filter((z) => !z.y).map((z) => z.c))].sort((a, b) => a.localeCompare(b, 'tr'))
  open(
    r ? 'Yarışı düzenle' : 'Kendi yarışını ekle',
    `<p class="err" id="er" hidden></p><label class="f">Yarış adı<input id="o-n" value="${esc(v.n)}" placeholder="Örn. Eryaman Mahalle Koşusu" autocomplete="off"></label><label class="f">Tarih<input id="o-d" type="date" value="${esc(v.d)}"></label><div class="two"><label class="f">Şehir<select id="o-c">${cs.map((c) => `<option ${c === (v.c || 'Ankara') ? 'selected' : ''}>${esc(c)}</option>`).join('')}</select></label><label class="f">Tür<select id="o-t">${Object.keys(
      RENK,
    )
      .map((c) => `<option ${c === v.t ? 'selected' : ''}>${esc(c)}</option>`)
      .join(
        '',
      )}</select></label></div><label class="f">Mesafeler (virgülle ayır)<input id="o-k" value="${esc(Array.isArray(v.k) ? v.k.join(', ') : v.k)}" placeholder="5K, 10K" autocomplete="off"></label><label class="f">Site bağlantısı<input id="o-u" type="url" inputmode="url" value="${esc(v.u)}" placeholder="https://" autocomplete="off"></label>`,
    `<button class="btn p" data-a="osave" data-id="${esc(r?.id || '')}">Kaydet</button>`,
    'o',
  )
}
const cat = (k: string[]) => [
  ...new Set(
    k
      .map((x) => {
        const n = /^yar/i.test(x) ? 21.1 : parseFloat(x.replace(',', '.'))
        return !n
          ? ''
          : n <= 5.5
            ? 'a'
            : n <= 12.5
              ? 'b'
              : n < 20.5
                ? 'c'
                : n <= 22
                  ? 'h'
                  : n < 41
                    ? 't'
                    : n <= 43
                      ? 'm'
                      : 'u'
      })
      .filter(Boolean),
  ),
]
const oku = (): Taslak => ({
  n: deger('#o-n').trim(),
  d: deger('#o-d'),
  c: deger('#o-c'),
  t: deger('#o-t'),
  k: deger('#o-k'),
  u: deger('#o-u').trim(),
})
function osave(id: string) {
  const v = oku(),
    e = !v.n
      ? 'Yarışın adını yaz.'
      : !v.d
        ? 'Yarış tarihini seç.'
        : v.u && !/^https?:\/\//.test(v.u)
          ? 'Bağlantı https:// ile başlamalı.'
          : ''
  if (e) {
    $('#er').textContent = e
    $('#er').hidden = false
    $('.sb').scrollTop = 0
    return
  }
  const k = v.k
      .split(/,\s+|;/)
      .map((x) => x.trim())
      .filter(Boolean),
    y: Yaris = {
      id: id || 'o' + Date.now(),
      n: v.n,
      d: v.d,
      c: v.c,
      t: v.t,
      q: cat(k),
      ...(k.length ? { k } : {}),
      ...(v.u ? { u: v.u } : {}),
    }
  const i = st.own.findIndex((r) => r.id === id)
  if (i >= 0) st.own[i] = y
  else {
    st.own.push(y)
    st.my[y.id] = { s: gec(y) ? 'r' : 'i' }
    st.draft = null
  }
  save()
  close()
  toast(i >= 0 ? 'Değişiklik kaydedildi' : 'Yarış eklendi')
}

/* ---- ayarlar ---- */
const DENETIM = {
  bilinmiyor: 'Denetleniyor',
  guncel: 'Güncel',
  hazirlaniyor: 'Yeni sürüm iniyor',
  cevrimdisi: 'Çevrimdışı',
}
const surumKutu = () =>
  `<div><b>${SURUM}</b><span>${denetim.zaman ? 'Son denetim: ' + zaman(denetim.zaman) : 'Sürüm denetleniyor'}</span></div><em class="${denetim.durum === 'guncel' ? 'ok' : ''}">${DENETIM[denetim.durum]}</em>`
const kurulu = () =>
  matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true
let yedekte = false
function info() {
  yedekte = false
  const n = Object.keys(st.my).length,
    k = veri.durum.kaynak,
    ios = /iP(hone|ad|od)|Macintosh.*Mobile/.test(navigator.userAgent)
  open(
    'Ayarlar',
    `<h3 style="margin-top:0">Sürüm</h3><div class="srm" id="srm">${surumKutu()}</div>
 <details><summary>Bu sürümde neler var?</summary>${YENILIKLER.map((y) => `<p class="nt" style="margin-bottom:4px">${y.surum} · ${uz(y.tarih)}</p><ul>${y.notlar.map((z) => `<li>${esc(z)}</li>`).join('')}</ul>`).join('')}</details>
 ${kurulu() ? '' : `<h3>Ana ekrana ekle</h3><p class="nt">${ios ? 'Safari’de Paylaş düğmesine dokun, “Ana Ekrana Ekle”yi seç.' : 'Chrome’da üç nokta menüsünü aç, “Ana ekrana ekle” ya da “Uygulamayı yükle”yi seç.'} Uygulama gibi açılır ve internetsiz de çalışır.</p>`}
 <h3>Yedek</h3><p class="nt">Listen, sürelerin ve notların yalnızca bu telefonda durur. Şu an ${n} yarışın kayıtlı. <span id="kal"></span></p><div class="st2"><button class="btn" data-a="yedek">Yedek dosyası al</button><label class="btn">Yedekten geri yükle<input id="yk" type="file" accept=".json,application/json" hidden></label></div>
 <h3>Yarış verisi</h3><p class="nt">Türkiye’den ${BASE.filter((r) => !r.y).length}, yurt dışından ${BASE.filter((r) => r.y).length} yarış var. Veri her gün yenilenir, uygulama açılınca yenisini kendisi alır.</p>
 <dl class="kv"><dt>PassTiming</dt><dd>${kunye(k.passtiming)}</dd><dt>TAF</dt><dd>${kunye(k.taf)}</dd><dt>AIMS</dt><dd>${kunye(k.aims)}</dd>${k.passtiming?.guncel ? `<dt>PassTiming’in son değişikliği</dt><dd>${uz(k.passtiming.guncel)}</dd>` : ''}<dt>TAF takvim revizyonu</dt><dd>${uz(veri.durum.takvim)}</dd></dl>
 <p class="nt">Kaynaklar: <a href="${PT}/yarisma-takvimi" target="_blank" rel="noopener">PassTiming</a>, <a href="${TF}" target="_blank" rel="noopener">TAF yarış platformu</a>, <a href="https://aims-worldrunning.org/calendar.html" target="_blank" rel="noopener">AIMS</a>. 2025 yarışları TAF’ın o yılki planından, tarihleri değişmiş olabilir. Uygulama bu kurumların resmî ürünü değildir.</p>
 <h3>TAF onayı nasıl belirleniyor?</h3><p class="nt">Yarış TAF platformunda ya da TAF takviminde varsa “TAF onaylı” yazar. TAF’ın Nisan 2026 talimatına göre izinli özel yarışlar kosu.taf.org.tr üzerinden duyuruluyor. Platform eksik ya da geç güncellenebilir.</p>
 <h3>Yurt dışı ve vize</h3><p class="nt">AIMS’te olmayan ya da tarihi eksik ${BASE.filter((r) => r.w === 'm' && !gec(r)).length} önemli yarış elle eklendi, bunlar kendiliğinden güncellenmez. Vize bilgisi 29 Aralık 2026’da <a href="https://www.mfa.gov.tr/turk-vatandaslarinin-tabi-oldugu-vize-uygulamalari.tr.mfa" target="_blank" rel="noopener">Dışişleri Bakanlığı</a> sayfasından alındı, bordo pasaport içindir.</p>`,
    '',
    'i',
  )
  void kaliciMi().then((e) => {
    const s = document.querySelector('#kal')
    if (s) s.textContent = e ? 'Tarayıcı bu veriyi kalıcı sayıyor.' : 'Ara sıra yedek almanı öneririm.'
  })
  if (Date.now() - denetim.zaman > 5000) void denetle().then(surumYaz)
}
const surumYaz = () => {
  const s = document.querySelector('#srm')
  if (s) s.innerHTML = surumKutu()
}

/* ---- olaylar ---- */
let blk = 0
document.addEventListener('click', async (e) => {
  if ((e.target as HTMLElement).closest('[data-a=yedek],label')) yedekte = true
  const b = (e.target as HTMLElement).closest<HTMLElement>('[data-a]')
  if (!b || Date.now() < blk) return
  const a = b.dataset.a,
    k = b.dataset.k || '',
    id = b.dataset.id || b.closest<HTMLElement>('.row')?.dataset.id || '',
    f = st.f
  if (a === 'tab') {
    sel = null
    st.tab = k
    save()
    draw()
  } else if (a === 'seg') {
    f.seg = k
    f.ay = ''
    save()
    draw()
  } else if (a === 'yer')
    open(
      'Nerede?',
      Object.keys(YER)
        .map(
          (k) =>
            `<button class="opt" data-a="sc" data-k="${k}" aria-pressed="${st.sc === k}"><span>${YER[k]}</span><small>${all().filter((r) => !gec(r) && (k === 'h' || (k === 'w') === !!r.y)).length} yaklaşan</small><i class="ck ${st.sc === k ? 'on' : ''}">${ic('ck')}</i></button>`,
        )
        .join(''),
      '',
      'y',
    )
  else if (a === 'sc') {
    if (st.sc !== k) {
      st.fs[st.sc] = st.f
      st.f = st.fs[k]
      st.fs[k] = F0()
      st.sc = k
      q = ''
      cd = ''
      save()
      draw()
    }
    close()
    $('#main').scrollTop = 0
  } else if (a === 'one') {
    f.i = f.i ? 0 : 1
    f.ay = ''
    save()
    draw(true)
  } else if (a === 'ay') {
    f.ay = f.ay === k ? '' : k
    save()
    draw(true)
  } else if (a === 'filt') filt(k as Cok)
  else if (a === 'clr') {
    f.c = []
    f.t = []
    f.m = []
    f.a = []
    f.b = []
    f.v = []
    f.i = 0
    f.ay = ''
    q = ''
    save()
    draw(true)
  } else if (a === 'sclr') {
    q = ''
    draw(true)
  } else if (a === 'opt' || a === 'fclr') {
    if (a === 'opt') {
      const v = f[fk],
        i = v.indexOf(k)
      i < 0 ? v.push(k) : v.splice(i, 1)
    } else f[fk] = []
    save()
    $('#ops').innerHTML = opts()
    $('#fgo').textContent = cnt() + ' yarışı göster'
  } else if (a === 'ayx') {
    f.ay = ''
    save()
    $('#ayn').innerHTML = ''
    $('#ops').innerHTML = opts()
    $('#fgo').textContent = cnt() + ' yarışı göster'
  } else if (a === 'open') detay(id)
  else if (a === 'star') toggle(id)
  else if (a === 'close') close()
  else if (a === 'stat') {
    const m = st.my[id],
      s = snap(),
      r = find(id)
    if (!r) return
    if (k ? m?.s === k : !m) return // seçili duruma yeniden basmak bir şeyi silmez
    if (!k) {
      delete st.my[id]
      toast('Listenden çıkarıldı', () => {
        back(s)()
        if (sh === 'd:' + id) detay(id)
      })
    } else {
      const l = mesafeler(r)
      st.my[id] = isaret(r, k, m)
      if (k === 'r' && !m?.km && l.length === 1 && r.k?.length === 1) st.my[id].km = Math.round(l[0] * 10) / 10
    }
    save()
    if (!find(id)) return close() // kaynaktan kalkmış yarış listeden de çıkınca gösterecek bir şey kalmaz
    const y = $('.sb').scrollTop
    detay(id)
    $('.sb').scrollTop = y
  } else if ((a === 'hkm' || a === 'htempo') && sh?.startsWith('d:')) {
    const r = find(sh.slice(2)),
      m = r && st.my[r.id]
    if (!r || !m) return
    const h = hedef(m)
    if (a === 'htempo') {
      if (h) m.hs = oynat(h, +k)
    } else {
      baska = !k
      if (k) {
        // Mesafe değişince tempo aynı kalır, süre ona göre yenilenir
        if (h) m.hs = Math.round((h.sn / h.km) * +k)
        m.hm = +k
      } else if (m.hm && mesafeler(r).includes(m.hm)) m.hm = undefined
    }
    save()
    $('#hdf').innerHTML = hedefKutu(r, m, baska)
    if (a === 'hkm' && !k) $('#hkm').focus()
    else document.querySelector<HTMLElement>(`#hdf [data-a="${a}"][data-k="${k}"]`)?.focus({ preventScroll: true })
  } else if (a === 'cm') {
    const [y, m] = cm.split('-').map(Number)
    cm = iso(new Date(y, m - 1 + +k, 1)).slice(0, 7)
    cd = ''
    draw()
  } else if (a === 'day') {
    cd = cd === k ? '' : k
    draw(true)
  } else if (a === 'bugun') {
    cm = bug().slice(0, 7)
    cd = ''
    draw()
  } else if (a === 'sel') {
    sel = sel ? null : new Set()
    draw(true)
  } else if (a === 'pick') {
    if (!sel?.delete(id)) sel?.add(id)
    draw(true)
  } else if (a === 'selall') {
    const ids = all()
      .filter((r) => st.my[r.id])
      .map((r) => r.id)
    sel = new Set(sel?.size === ids.length ? [] : ids)
    draw(true)
  } else if (a === 'bulkdel' && sel) {
    const s = snap(),
      n = sel.size
    for (const i of sel) delete st.my[i]
    sel = null
    save()
    draw(true)
    toast(n + ' yarış listenden çıkarıldı', back(s))
  } else if (a === 'add') form()
  else if (a === 'edit') form(find(id))
  else if (a === 'osave') osave(id)
  else if (a === 'odel') {
    const s = snap()
    st.own = st.own.filter((r) => r.id !== id)
    delete st.my[id]
    save()
    close()
    toast('Yarış silindi', back(s))
  } else if (a === 'info') info()
  else if (a === 'ics') {
    const r = find(id)
    if (r) await dosya('yaris.ics', ics(r), 'text/calendar')
  } else if (a === 'copy') {
    const r = find(id)
    if (r)
      try {
        await navigator.clipboard.writeText(
          `${r.n}\n${r.tb ? tar(r) : uz(r.d) + ', ' + GU[dt(r.d).getDay()]}\n${yer(r)}\n${acik(r)}`.trim(),
        )
        toast('Kopyalandı')
      } catch {
        toast('Kopyalanamadı')
      }
  } else if (a === 'yedek') {
    if (
      await dosya(
        'yaris-takvimi-yedek-' + bug() + '.json',
        JSON.stringify({ v: 2, surum: SURUM, my: st.my, own: st.own }, null, 1),
        'application/json',
      )
    )
      toast('Yedek hazır')
  }
})
document.addEventListener('input', (e) => {
  const t = e.target as HTMLInputElement,
    i = t.id
  if (i === 'ara') {
    q = t.value
    $('#body').innerHTML = liste()
    $('.lanes').innerHTML = lanes()
    const a = all().filter((r) => uy(r)),
      g = a.filter(gec).length
    $('#ny').textContent = String(a.length - g)
    $('#ng').textContent = String(g)
    $('[data-a=sclr]').hidden = !q
    blr()
  } else if (i === 'fq') {
    fq = t.value
    $('#ops').innerHTML = opts()
  } else if (i?.startsWith('o-') && !$('[data-a=osave]').dataset.id) {
    st.draft = oku()
    save()
  } else if (sh?.startsWith('d:')) {
    const m = st.my[sh.slice(2)]
    if (!m) return
    if (i === 'nt') m.nt = t.value
    else if (i === 'hkm' || i === 'hsa' || i === 'hdk' || i === 'hsn') {
      const n = (x: string) => Math.max(0, parseInt(deger(x)) || 0)
      if (i === 'hkm') {
        const km = parseFloat(t.value.replace(',', '.'))
        m.hm = km >= 0.5 && km <= 300 ? km : undefined
      }
      m.hs = n('#hsa') * 3600 + Math.min(59, n('#hdk')) * 60 + Math.min(59, n('#hsn')) || undefined
      $('#hpl').innerHTML = plan(m)
    } else {
      const n = (x: string) => Math.max(0, parseInt(deger(x)) || 0),
        km = parseFloat(deger('#km').replace(',', '.'))
      m.km = km > 0 ? km : undefined
      m.sn = n('#sh') * 3600 + Math.min(59, n('#sm')) * 60 + Math.min(59, n('#ss')) || undefined
      $('#tp').textContent = m.sn && m.km ? 'Tempon ' + tempo(m.sn, m.km) + ' /km' : ''
      $('#hso').textContent = sonuc(m)
    }
    save()
  }
})
/** Yedekten gelen yarış bilgisi: bağlantılar yalnızca https, metin alanları metin */
const guvenli = (r: Yaris | undefined): r is Yaris =>
  !!r &&
  [r.id, r.n, r.c, r.t].every((x) => typeof x === 'string') &&
  /^\d{4}-\d\d-\d\d$/.test(r.d) &&
  [r.u, r.fu].every((x) => x === undefined || /^https?:\/\//.test(x))
document.addEventListener('change', async (e) => {
  const t = e.target as HTMLInputElement
  if (t.id !== 'yk' || !t.files?.[0]) return
  try {
    const o = JSON.parse(await t.files[0].text())
    if (!o.my || typeof o.my !== 'object' || !Array.isArray(o.own)) throw 0
    const s = snap()
    st.my = Object.fromEntries(
      Object.entries(o.my as Record<string, Isaret>)
        .filter(([, m]) => m && 'ikr'.includes(m.s) && m.s.length === 1)
        .map(([id, m]) => [
          id,
          {
            s: m.s,
            ...(typeof m.km === 'number' ? { km: m.km } : {}),
            ...(typeof m.sn === 'number' ? { sn: m.sn } : {}),
            ...(typeof m.hm === 'number' ? { hm: m.hm } : {}),
            ...(typeof m.hs === 'number' ? { hs: m.hs } : {}),
            ...(typeof m.nt === 'string' ? { nt: m.nt } : {}),
            ...(guvenli(m.r) ? { r: m.r } : {}),
          },
        ]),
    )
    st.own = (o.own as Yaris[]).filter(
      (r) =>
        r &&
        kendi(r.id) &&
        typeof r.n === 'string' &&
        typeof r.t === 'string' &&
        typeof r.c === 'string' &&
        /^\d{4}-\d\d-\d\d$/.test(r.d) &&
        (!r.u || /^https?:/.test(r.u)),
    )
    for (const id of Object.keys(st.my)) if (kendi(id) && !st.own.some((r) => r.id === id)) delete st.my[id]
    esitle()
    save()
    close()
    toast('Yedek yüklendi', back(s))
  } catch {
    toast('Bu dosya geçerli bir yedek değil')
  }
})
const blr = () => document.querySelector('#body')?.classList.toggle('blur', document.activeElement?.id === 'ara' && !q)
document.addEventListener('focusin', blr)
document.addEventListener('focusout', () => setTimeout(blr, 0))
document.addEventListener('keydown', (e) => {
  const t = e.target as HTMLElement
  if (e.key === 'Enter' && t.matches('input')) t.blur()
})
/* kaydırma */
function satirKaydirma() {
  let el: HTMLElement | null = null,
    x0 = 0,
    y0 = 0,
    dx = 0,
    on = false
  const m = $('#main')
  m.addEventListener(
    'touchstart',
    (e) => {
      el = sel ? null : (e.target as HTMLElement).closest<HTMLElement>('.in')
      x0 = e.touches[0].clientX
      y0 = e.touches[0].clientY
      dx = 0
      on = false
    },
    { passive: true },
  )
  m.addEventListener(
    'touchmove',
    (e) => {
      if (!el) return
      const x = e.touches[0].clientX - x0,
        y = e.touches[0].clientY - y0
      if (!on) {
        if (Math.abs(y) > 10) {
          el = null
          return
        }
        if (x < -12) on = true
        else return
      }
      e.preventDefault()
      dx = Math.min(0, x)
      el.style.transform = `translateX(${dx}px)`
    },
    { passive: false },
  )
  const end = () => {
    if (!el || !on) return
    const r = el
    el = null
    blk = Date.now() + 350
    r.style.transition = 'transform .2s'
    if (dx < -96) {
      r.style.transform = 'translateX(-100%)'
      setTimeout(() => toggle(r.parentElement?.dataset.id || ''), 180)
    } else r.style.transform = ''
  }
  m.addEventListener('touchend', end)
  m.addEventListener('touchcancel', end)
}
/* ---- açılış ---- */
/** Ayarlar açıkken de geçilir (yedek işi yoksa); yeni sürüm açılınca Ayarlar geri gelir. */
const bosta = () => {
  const ayar = sh === 'i' && !yedekte && !document.querySelector('#sheet details[open]')
  if ((sh && !ayar) || sel || q || document.activeElement?.matches('input,textarea,select')) return false
  if (ayar) sessionStorage.setItem('ayarlar', '1')
  else sessionStorage.removeItem('ayarlar')
  return true
}
let sonBakis = 0
/** Yeni yarış verisi ve yeni sürüm: ekranı bekletmez, bağlantı yoksa sessizce vazgeçer. */
async function yokla() {
  sonBakis = Date.now()
  const [, v] = await Promise.all([denetle().then(surumYaz), tazele(veri).catch(() => null)])
  if (v) {
    veriKur(v)
    save()
    if (!sh) draw(true)
  }
}

/* Uzun aradan sonra baştan başlama. Süre yalnızca uygulama arka plandayken ya da kapalıyken işler. */
const ARA = 3 * 36e5
const birak = () => {
  try {
    localStorage.setItem('birakildi', String(Date.now()))
  } catch {
    /* saklanamadı: kaldığı yerden devam eder */
  }
}
/** Bırakılalı ARA kadar oldu mu? Bir kez sorulur; ekranda geçen süre sayılmasın diye kayıt silinir. */
function uzunAra(): boolean {
  try {
    const z = +(localStorage.getItem('birakildi') || 0)
    localStorage.removeItem('birakildi')
    return z > 0 && Date.now() - z > ARA
  } catch {
    return false
  }
}
/** Yarışlar ekranı, süzgeçsiz, listenin başı. Kullanıcının listesine, notlarına ve taslağına dokunmaz. */
function bastan() {
  st.f = F0()
  st.fs = { tr: F0(), w: { ...F0(), b: ['eu'] }, h: F0() }
  st.sc = 'tr'
  st.tab = 'y'
  q = ''
  sel = null
  cd = ''
  cm = bug().slice(0, 7)
  save()
}

let basladi = false
export async function basla(ilk: Veri) {
  if (basladi) return
  basladi = true
  await Promise.all([durumYukle(), takvimYukle()])
  veriKur(ilk)
  panelHareketi()
  satirKaydirma()
  $('#main').addEventListener('scroll', ustRenk, { passive: true })
  if (history.state?.panel) history.replaceState(null, '')
  if (!document.hidden && uzunAra()) bastan()
  draw()
  if (st.surum && st.surum !== SURUM) toast(SURUM + ' sürümüne güncellendi')
  if (st.surum !== SURUM) {
    st.surum = SURUM
    save()
  }
  if (sessionStorage.getItem('ayarlar')) {
    sessionStorage.removeItem('ayarlar')
    info()
  }
  let gb = bug()
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) return birak()
    // Yarış ekleme formu açıksa kullanıcı işinin ortasındadır, ekran değişmez
    if (uzunAra() && sh !== 'o') {
      if (sh) close()
      bastan()
      draw()
    }
    if (gb !== bug()) {
      gb = bug()
      if (!sh) draw(true)
    }
    if (Date.now() - sonBakis > 30 * 6e4) void yokla()
  })
  addEventListener('pagehide', birak)
  addEventListener('online', () => void yokla())
  await guncellemeBaslat(bosta)
  await yokla()
}
