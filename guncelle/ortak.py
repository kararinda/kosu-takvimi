"""Metin temizleme ve eşleştirme yardımcıları. Yalnızca Python standart kitaplığı."""
import datetime
import re
import urllib.request

AYLAR = {m: i + 1 for i, m in enumerate(
    'Ocak Şubat Mart Nisan Mayıs Haziran Temmuz Ağustos Eylül Ekim Kasım Aralık'.split())}
SEHIR = ('Adana Afyonkarahisar Ağrı Aksaray Amasya Ankara Antalya Ardahan Artvin Aydın Balıkesir Bartın Batman '
         'Bayburt Bilecik Bingöl Bitlis Bolu Burdur Bursa Çanakkale Çankırı Çorum Denizli Diyarbakır Düzce Edirne '
         'Elazığ Erzincan Erzurum Eskişehir Gaziantep Giresun Gümüşhane Hakkari Hatay Iğdır Isparta İstanbul İzmir '
         'Kahramanmaraş Karabük Karaman Kars Kastamonu Kayseri Kırıkkale Kırklareli Kırşehir Kilis Kocaeli Konya '
         'Kütahya Malatya Manisa Mardin Mersin Muğla Muş Nevşehir Niğde Ordu Osmaniye Rize Sakarya Samsun Siirt Sinop '
         'Sivas Şanlıurfa Şırnak Tekirdağ Tokat Trabzon Tunceli Uşak Van Yalova Yozgat Zonguldak').split()


def kucuk(s):
    return s.replace('İ', 'i').replace('I', 'ı').lower()


def sade(s):
    return kucuk(s).translate(str.maketrans('çğıöşüâ', 'cgiosua')).replace('i̇', 'i')


def buyuk(c):
    return {'i': 'İ', 'ı': 'I'}.get(c, c.upper())


def baslik(s):
    return ' '.join(buyuk(w[0]) + w[1:] if w else w for w in kucuk(s).split(' '))


SEHIR_SADE = {sade(c): c for c in SEHIR}
SEHIR_SADE.update(afyon='Afyonkarahisar', fethiye='Muğla', marmaris='Muğla', bodrum='Muğla', datca='Muğla',
                  salihli='Manisa', alanya='Antalya', kas='Antalya', elbistan='Kahramanmaraş', erdek='Balıkesir')


def sehir_bul(yer):
    bulunan = None
    for parca in re.split(r'[,;/ ()-]+', yer):
        bulunan = SEHIR_SADE.get(sade(parca)) or bulunan
    return bulunan


def semt(yer, sehir):
    cikti = []
    for p in re.split(r'\s*[,;/]\s*| – | - ', yer.replace('Körfex', 'Körfez')):
        p = p.strip()
        if not p or sade(p) in (sade(sehir), 'izmit', 'afyon'):
            continue
        if p.isupper():
            p = baslik(p)
        p = buyuk(p[0]) + p[1:]
        if p not in cikti:
            cikti.append(p)
    return ', '.join(cikti)


def ad_duzelt(n):
    n = re.sub(r'\s+20[2-9]\d$', '', n)
    if sum(h.isupper() for h in n) > 3 * sum(h.islower() for h in n) and len(n) > 12:
        n = baslik(n)
    n = re.sub(r'^(\d+)\.\s*', r'\1. ', n)
    for a, b in (('izmir Maratonu', 'İzmir Maratonu'), ('Jcı', 'JCI'), ('65.Yıl', '65. Yıl'), ('Asmmo', 'ASMMO'),
                 ("İstanbul'U", "İstanbul'u"), (' Iı.', ' II'), (' Ve ', ' ve '), ('Uzun Gun ', 'Uzun Gün '), ('Koşosu', 'Koşusu')):
        n = n.replace(a, b)
    return re.sub(r'\s+', ' ', n).strip()


ETIKET = {'minikadımlar': 'Minik Adımlar', 'doğayürüyüşü': ' doğa yürüyüşü', '3günetaplı': '3 gün etaplı',
          '5günetaplıkamp': '5 gün etaplı kamp', '5etaplı': '5 etaplı', '8etap': '8 etap',
          '6.706KXkatları': '6,706 km turlar', '6.706K Xkatları': '6,706 km turlar', '4X400Bayrak': '4×400 bayrak',
          'myüzme': ' m yüzme', 'Kyüzme': 'K yüzme', '1915Saygı': '1915 Saygı', 'Çiftleretabı': 'Çiftler etabı',
          'VKKale': 'VK Kale', 'Koşusu(Yeni)': 'Koşusu', '80K.100K': '80K;100K', 'yüzme+': 'yüzme + '}


def mesafeler(liste):
    """Kaynağın serbest yazımlı mesafe listesini okunur etiketlere çevirir."""
    cikti = []
    for x in liste:
        for a, b in ETIKET.items():
            x = x.replace(a, b)
        for y in re.split(r'[;/]', x):
            y = y.strip()
            if not y or y == '0K' or re.fullmatch(r'\d', y) or not re.search(r'[0-9A-Za-zÇĞİÖŞÜçğıöşü]', y):
                continue
            y = y.replace('10k', '10K').replace('Yarı Maraton', 'Yarı').replace('KIDS RUN', 'Çocuk Koşusu')
            y = re.sub(r'(?i)\bnight\b', 'Gece', y)
            y = re.sub(r'(?<=[a-zçğıöşü])(?=[A-ZÇĞİÖŞÜ0-9])', ' ', y)
            y = re.sub(r'(?<=\dK)(?=[A-Za-zÇĞİÖŞÜçğıöşü(])', ' ', y)
            y = re.sub(r'^(\d+)H$', r'\1 saat', y)
            y = re.sub(r'(\d)\.(\d)', r'\1,\2', y)
            y = re.sub(r'\bday\b', 'gündüz', re.sub(r'\s+', ' ', y)).strip()
            y = y and buyuk(y[0]) + y[1:]
            if y and y not in cikti:
                cikti.append(y)
    return sorted(cikti, key=lambda v: km(v) if km(v) is not None else 1e6)


def km(v):
    if v == 'Yarı':
        return 21.1
    m = re.match(r'^(\d+(?:,\d+)?)K\b', v)
    return float(m[1].replace(',', '.')) if m else None


KOSU = {'Yol Koşusu', 'Patika Koşusu', 'Ultra Maraton', 'Kros', 'Skyrun', 'Backyard Ultra', 'Diğer'}


def siniflar(liste, tur):
    """Mesafe süzgeci: a 5K, b 10K, c 15K, h yarı, t 22-40K, m maraton, u ultra."""
    if tur == 'Backyard Ultra':
        return ['u']
    if tur not in KOSU:
        return []
    c = set()
    for v in liste:
        if re.search(r'(?i)yüz|ride|yürüyüş|çocuk|minik|kids', v):
            continue
        m = re.search(r'(\d+(?:,\d+)?)K\b', v)
        n = 21.1 if v == 'Yarı' else float(m[1].replace(',', '.')) if m else None
        if n:
            c.add('a' if n <= 5.5 else 'b' if n <= 12.5 else 'c' if n < 20.5 else 'h' if n <= 22 else
                  't' if n < 41 else 'm' if n <= 43 else 'u')
    return sorted(c, key='abchtmu'.index)


ORTAK_SOZ = set('ultra trail maraton maratonu marathon yari yarimaratonu kosusu kosu run ulusal uluslararasi the and of '
                'yol belediyesi buyuksehir icin cocuk halk cumhuriyet vakfi spor festivali egitim fethiye turkiye final '
                'intersport arnica woolona climbolic scarpa merrell saat km sirasi kayitlar kapandi ucretsiz'.split())


def anahtar(ad, sehir):
    """Adın ayırt edici sözcükleri: ortak sözler, yıllar ve şehir adı çıkarılmış hâli."""
    a = sade(re.sub(r'\d+\.\s*', ' ', ad))
    a = re.sub(r'run ?to ?stars?', 'runtostar', a).replace('ephesus', 'efes').replace('ido yalova', 'yuruyen')
    return {w for w in re.findall(r'[a-z0-9]+', a)
            if len(w) > 2 and w not in ORTAK_SOZ and not re.fullmatch(r'\d+k?|20\d\d', w) and w != sade(sehir)}


def gun_farki(a, b):
    g = datetime.date.fromisoformat
    return (g(a) - g(b)).days


def indir(url, sure=60):
    istek = urllib.request.Request(url, headers={
        'User-Agent': 'KosuTakvimi/1.0 (kisisel, gunde bir istek)', 'Accept-Language': 'tr'})
    with urllib.request.urlopen(istek, timeout=sure) as y:
        return y.read().decode('utf-8', 'replace')
