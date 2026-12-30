/** Kaynak dosyalardaki (public/veri) kısa alan adları: günlük dosya küçük kalsın diye tek harfli. */
export interface Yaris {
  id: string
  /** Önceki kimlikler: kaynakta adresi değişen yarış listeden düşmesin */
  o?: string[]
  /** ad, tarih (YYYY-AA-GG), bitiş */
  n: string
  d: string
  e?: string
  /** günü belli değil (d ayın son günüdür) */
  tb?: 1
  /** şehir ya da ülke, semt */
  c: string
  p?: string
  /** tür, mesafe etiketleri, mesafe sınıfları */
  t: string
  k?: string[]
  q?: string[]
  /** resmî site, iptal */
  u?: string
  x?: 1
  /** kayıt ücreti, kayıt sayfası, son gün */
  f?: number
  fu?: string
  fe?: string
  /** yurt dışı, bölge, vize, öne çıkan */
  y?: 1
  b?: string
  v?: string
  i?: 1
  /** kaynak: t yalnız TAF, a AIMS, m elle */
  w?: string
  /** TAF: p platform, t takvim, o 2025 listesi, c çelişkili; kayıt yolu, ek mesafeler, TAF tarihi, not, önceki yıllar */
  a?: string
  au?: string
  ak?: string[]
  ad?: string
  tn?: string
  h?: number[]
  /** seri no, sonuç yolu, katılımcı */
  s?: number
  r?: string
  g?: number
  /** yalnız uygulamada: kaynaktan kalkmış, kullanıcının listesinde duran yarış */
  kayip?: 1
}

export interface Isaret {
  /** i ilgileniyor, k kayıtlı, r koştu */
  s: string
  km?: number
  sn?: number
  nt?: string
  /** hedef mesafe (km) ve hedef süre (sn) */
  hm?: number
  hs?: number
  /** İşaretlendiği andaki yarış bilgisi: yarış kaynaktan kalkarsa ya da tarihi değişirse kullanılır */
  r?: Yaris
}

export interface Suzgec {
  seg: string
  c: string[]
  t: string[]
  m: string[]
  a: string[]
  b: string[]
  v: string[]
  i: number
  ay: string
}

export interface Taslak {
  n: string
  d: string
  c: string
  t: string
  k: string
  u: string
}

export interface Durum {
  my: Record<string, Isaret>
  own: Yaris[]
  f: Suzgec
  fs: Record<string, Suzgec>
  sc: string
  tab: string
  draft: Taslak | null
  surum?: string
}

export interface KaynakDurumu {
  cekildi: string
  guncel?: string
  hata?: string
}

export interface VeriDurumu {
  v: number
  takvim: string
  kaynak: Record<string, KaynakDurumu | undefined>
}

export interface Veri {
  yarislar: Yaris[]
  durum: VeriDurumu
}
