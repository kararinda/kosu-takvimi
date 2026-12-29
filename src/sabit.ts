export const TF = 'https://kosu.taf.org.tr',
  PT = 'https://www.passtiming.org'
export const AY = 'Ocak Şubat Mart Nisan Mayıs Haziran Temmuz Ağustos Eylül Ekim Kasım Aralık'.split(' '),
  AK = 'Oca Şub Mar Nis May Haz Tem Ağu Eyl Eki Kas Ara'.split(' '),
  GK = 'Paz Pzt Sal Çar Per Cum Cmt'.split(' '),
  GU = 'Pazar Pazartesi Salı Çarşamba Perşembe Cuma Cumartesi'.split(' ')
export const RENK: Record<string, string> = {
  'Yol Koşusu': '#b92c18',
  'Patika Koşusu': '#2b7139',
  'Ultra Maraton': '#7a2e6e',
  Bisiklet: '#1f5fa8',
  Triatlon: '#0f6b76',
  Duatlon: '#0f6b76',
  Akuatlon: '#0f6b76',
  Yüzme: '#126aa6',
  Kros: '#66611a',
  Skyrun: '#3b5b8c',
  'Backyard Ultra': '#874a12',
  Oryantiring: '#8a3a4c',
}
export const MES: Record<string, string> = {
    a: '5K ve altı',
    b: '10K civarı (6–12K)',
    c: '15K civarı (13–20K)',
    h: 'Yarı maraton (21K)',
    t: '22–40K',
    m: 'Maraton (42K)',
    u: 'Ultra (42K üstü)',
    r: 'Kısa yol koşusu (10K vb.)',
  },
  MK: Record<string, string> = {
    a: '5K',
    b: '10K',
    c: '15K',
    h: 'Yarı',
    t: '22–40K',
    m: 'Maraton',
    u: 'Ultra',
    r: 'Kısa',
  }
export const BOL: Record<string, string> = {
    eu: 'Avrupa ve Kafkasya',
    od: 'Orta Doğu',
    as: 'Asya',
    af: 'Afrika',
    am: 'Amerika',
    ok: 'Okyanusya ve kutuplar',
  },
  BK: Record<string, string> = {
    eu: 'Avrupa',
    od: 'Orta Doğu',
    as: 'Asya',
    af: 'Afrika',
    am: 'Amerika',
    ok: 'Okyanusya',
  }
export const VIZ: Record<string, string> = {
    v: 'Vizesiz',
    s: 'Schengen vizesi',
    g: 'Vize gerekir',
    k: 'Vize: kontrol et',
  },
  VK: Record<string, string> = { v: 'Vizesiz', s: 'Schengen', g: 'Vize gerekir', k: 'Vizeyi kontrol et' }
export const DIS = ['Bisiklet', 'Triatlon', 'Duatlon', 'Yüzme', 'Akuatlon', 'Oryantiring']
export const TAD: Record<string, string> = {
    e: 'TAF onaylı',
    h: 'Henüz listede yok, önceki yıl vardı',
    y: 'TAF listesinde yok',
  },
  TK: Record<string, string> = { e: 'TAF onaylı', h: 'TAF: önceki yıl', y: 'TAF’ta yok' }
export const YER: Record<string, string> = { tr: 'Türkiye', w: 'Yurt dışı', h: 'Tüm yarışlar' }
