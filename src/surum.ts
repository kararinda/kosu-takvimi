import paket from '../package.json'

export const SURUM: string = paket.version

/** Yeni sürümde: package.json içindeki "version" artırılır, buraya bir satır eklenir. */
export const YENILIKLER: { surum: string; tarih: string; notlar: string[] }[] = [
  {
    surum: '1.1.0',
    tarih: '2026-12-30',
    notlar: ['Listendeki yarış için hedef süre, tempo ve geçiş süreleri', 'Mesafeyi yarıştan seç ya da kendin yaz', 'Yarıştan sonra süreni hedefinle karşılaştır'],
  },
  {
    surum: '1.0.7',
    tarih: '2026-12-29',
    notlar: ['iPhone: alt menü ekranın dibine sıkışmaz'],
  },
  {
    surum: '1.0.6',
    tarih: '2026-12-29',
    notlar: ['Güncelleme “Yeni sürüm iniyor” yazısında takılmaz', 'Alt menü yüksekliği ayarlandı'],
  },
  {
    surum: '1.0.5',
    tarih: '2026-12-29',
    notlar: ['iPhone: alt menü ekranın altına yaklaştı'],
  },
  {
    surum: '1.0.4',
    tarih: '2026-12-29',
    notlar: ['Alt menü yüksekliği ayarlandı'],
  },
  {
    surum: '1.0.3',
    tarih: '2026-12-29',
    notlar: ['Alt menü biraz genişledi'],
  },
  {
    surum: '1.0.2',
    tarih: '2026-12-29',
    notlar: ['iPhone: alt menü ekranın dibine indi', 'Liste aşağı çekilince başlığın üstünde siyah boşluk kalmaz'],
  },
  {
    surum: '1.0.1',
    tarih: '2026-12-29',
    notlar: ['iPhone: ekranın altındaki kırmızı şerit kalktı', 'Koyu temada liste kayınca üst bölüm listeyle aynı renge geçer'],
  },
  {
    surum: '1.0.0',
    tarih: '2026-12-29',
    notlar: [
      'Türkiye ve yurt dışı yarışları, TAF onayı ve vize bilgisi',
      'Yarış verisi her gün kendiliğinden yenilenir',
      'İnternetsiz çalışır, uygulama kendiliğinden güncellenir',
    ],
  },
]
