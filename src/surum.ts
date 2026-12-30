import paket from '../package.json'

export const SURUM: string = paket.version

/** Yeni sürümde: package.json içindeki "version" artırılır, buraya bir satır eklenir. */
export const YENILIKLER: { surum: string; tarih: string; notlar: string[] }[] = [
  {
    surum: '1.1.4',
    tarih: '2026-12-30',
    notlar: ['Yurt dışı geçmişine 52 büyük yarışın 2025 ve 2026 yılları eklendi', 'Yurt dışı yarışlarında da diğer yıllara geçilebilir'],
  },
  {
    surum: '1.1.3',
    tarih: '2026-12-30',
    notlar: ['Geçmişe 2025’ten 95 yarış eklendi', 'Çok az yarışı bilinen 2023 ve 2024 listeden kalktı, yarışın kendi sayfasında duruyor', 'Geçmişte olmayan yarışı listenin sonundan ekleyebilirsin'],
  },
  {
    surum: '1.1.2',
    tarih: '2026-12-30',
    notlar: ['3 saatten uzun aradan sonra Yarışlar ekranı açılır, filtreler temizlenir. Listen ve notların durur.'],
  },
  {
    surum: '1.1.1',
    tarih: '2026-12-30',
    notlar: ['Geçiş süreleri alt alta', 'Süre kutularının altında saat, dakika ve saniye yazar', '“İlgileniyorum” ve “Kayıt oldum” birbirinden ayrı renkte', 'Seçili düğmeye basınca yarış silinmez, ayrı “Listemden çıkar” düğmesi var'],
  },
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
