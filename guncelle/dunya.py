"""Yurt dışı yarışları: AIMS üye takvimi + elle_yurtdisi.json."""
import calendar
import collections
import html
import re

from ortak import sade

# IOC kodu, Türkçe ad, bölge (eu Avrupa ve Kafkasya, od Orta Doğu, as Asya, af Afrika, am Amerika, ok Okyanusya)
ULKE = '''
ALG Cezayir af | ANG Angola af | ARG Arjantin am | ARM Ermenistan eu | ARU Aruba am | ATA Antarktika ok
AUS Avustralya ok | AUT Avusturya eu | AZE Azerbaycan eu | BAN Bangladeş as | BAR Barbados am | BEL Belçika eu
BHU Butan as | BOT Botsvana af | BRA Brezilya am | BRU Brunei as | BUL Bulgaristan eu | CAM Kamboçya as
CAN Kanada am | CAY Cayman_Adaları am | CHI Şili am | CHN Çin as | COL Kolombiya am | CRC Kosta_Rika am
CRO Hırvatistan eu | CUB Küba am | CUR Curaçao am | CYP Güney_Kıbrıs eu | CZE Çekya eu | DEN Danimarka eu
DOM Dominik_Cumhuriyeti am | ECU Ekvador am | EGY Mısır af | ESP İspanya eu | EST Estonya eu | ETH Etiyopya af
FIN Finlandiya eu | FLK Falkland_Adaları am | FRA Fransa eu | FRO Faroe_Adaları eu | GBR Birleşik_Krallık eu | GEO Gürcistan eu
GER Almanya eu | GRE Yunanistan eu | GRN Grenada am | HKG Hong_Kong as | HUN Macaristan eu | INA Endonezya as
IND Hindistan as | IRL İrlanda eu | ISL İzlanda eu | ISR İsrail od | ITA İtalya eu | JAM Jamaika am
JOR Ürdün od | JPN Japonya as | KAZ Kazakistan as | KGZ Kırgızistan as | KOR Güney_Kore as | KSA Suudi_Arabistan od
KUW Kuveyt od | LAO Laos as | LAT Letonya eu | LBR Liberya af | LIB Lübnan od | LTU Litvanya eu
LUX Lüksemburg eu | MAC Makao as | MAD Madagaskar af | MAR Fas af | MAS Malezya as | MDA Moldova eu
MDV Maldivler as | MEX Meksika am | MKD Kuzey_Makedonya eu | MLT Malta eu | MNP Kuzey_Mariana_Adaları ok | NED Hollanda eu
NEP Nepal as | NOR Norveç eu | NPO Kuzey_Kutbu ok | NZL Yeni_Zelanda ok | OMA Umman od | PAN Panama am
PAR Paraguay am | PER Peru am | PHI Filipinler as | POL Polonya eu | POR Portekiz eu | PUR Porto_Riko am
QAT Katar od | ROU Romanya eu | RSA Güney_Afrika af | RUS Rusya eu | RWA Ruanda af | SIN Singapur as
SLO Slovenya eu | SRB Sırbistan eu | SRI Sri_Lanka as | SUI İsviçre eu | SVK Slovakya eu | SWE İsveç eu
TAN Tanzanya af | THA Tayland as | TJK Tacikistan as | TPE Tayvan as | TRI Trinidad_ve_Tobago am | TUN Tunus af
UAE Birleşik_Arap_Emirlikleri od | UKR Ukrayna eu | URU Uruguay am | USA ABD am | UZB Özbekistan as | VEN Venezuela am
VIE Vietnam as | ZIM Zimbabve af
'''
ULKE = {x.split()[0]: (x.split()[1].replace('_', ' '), x.split()[2]) for x in ULKE.replace('\n', ' | ').split('|') if x.strip()}
# Dışişleri Bakanlığı, umuma mahsus pasaport, turistik giriş (29 Aralık 2026)
SCHENGEN = set('AUT BEL BUL CRO CZE DEN EST FIN FRA GER GRE HUN ISL ITA LAT LTU LUX MLT NED NOR POL POR ROU SVK SLO ESP SWE SUI'.split())
VIZESIZ = set('GEO AZE SRB MKD MDA UKR JPN KOR THA MAS SIN MAR TUN BRA ARG JOR LIB QAT KAZ UZB RSA'.split())
VIZELI = set('GBR IRL USA CAN AUS CHN IND UAE CYP RUS ARM'.split())
ONE_CIKAN = re.compile(
    r'Tokyo Marathon|^Boston Marathon|Generali Berlin-Marathon|Chicago Marathon|New York City Maratho'
    r'n|Vienna City|Marathon Rotterdam|Amsterdam Marathon|Valencia Trinidad|Valencia Half|Marató de B'
    r'arcelona$|Zurich Marató|Maratón de Sevilla|Mitja Marató de Barcelona|Copenhagen Half|Copenhagen'
    r' Marathon|Prague (Half|International)|Berlin Half|Budapest Marathon|EDP Lisbon|Milano Marathon|'
    r'Firenze|Venicemarathon|Haspa|Frankfurt|Stockholm Marathon|Athens Half|Sofia Marathon|Thessaloni'
    r'ki Night|Belgrade Marathon|Tbilisi|Skopje|Dublin Marathon|Nice-Cannes|Athens Marathon')
MESAFE = {'R': ('Kısa yol koşusu', 'r'), 'H': ('Yarı', 'h'), 'M': ('Maraton', 'm'), 'U': ('Ultra', 'u')}
AY = {m: i for i, m in enumerate(calendar.month_name) if m}


def vize(kod):
    return 's' if kod in SCHENGEN else 'v' if kod in VIZESIZ else 'g' if kod in VIZELI else 'k'


def kayit(kimlik, ad, kod, tarih, bitis=None, belirsiz=False, mesafe='', **ek):
    ulke, bolge = ULKE[kod]
    o = dict(id=kimlik, n=ad, d=tarih, c=ulke, t='Yol Koşusu', y=1, b=bolge, v=vize(kod))
    if bitis:
        o['e'] = bitis
    if belirsiz:
        o['tb'] = 1
    k = [z for z in 'RHMU' if z in mesafe.split(',')]
    if k:
        o['k'] = [MESAFE[z][0] for z in k]
        o['q'] = [MESAFE[z][1] for z in k]
    if ONE_CIKAN.search(ad):
        o['i'] = 1
    o.update(ek)
    return o


def aims_oku(sayfa):
    cikti, kimlikler, donem, bilinmeyen = [], set(), None, collections.Counter()
    for m in re.finditer(r'calendar-month-header">([^<]+)|<div class="calendar-item">(.*?)(?=<div class="calendar-item">|<h3|$)', sayfa, re.S):
        if m[1]:
            a, b = m[1].split()
            donem = (int(b), AY[a])
            continue
        b = m[2]
        n = re.search(r'races/(\d+)\.html">([^<]+)', b)
        c = re.search(r'countries/\d+\.html">([A-Z]{3})', b)
        if not n or not c or not donem or c[1] == 'TUR':
            continue
        if c[1] not in ULKE:
            bilinmeyen[c[1]] += 1
            continue
        yil, ay = donem
        son = calendar.monthrange(yil, ay)[1]
        ad = re.sub(r'\s+', ' ', html.unescape(html.unescape(n[2]))).strip().replace('TbilisiMarathon', 'Tbilisi Marathon')
        r = re.search(r'calendar-date-compressed">\s*([^<]+)|calendar-date-ok">\s*(\d+)', b)
        g = re.fullmatch(r'(\d+)(?:\s*[–-]\s*(\d+))?', ((r and (r[1] or r[2])) or '').strip())
        bitis = None
        if g and 1 <= int(g[1]) <= son:
            tarih = f'{yil}-{ay:02}-{int(g[1]):02}'
            if g[2]:
                y2, a2 = (yil, ay) if int(g[2]) > int(g[1]) else (yil + (ay == 12), ay % 12 + 1)
                bitis = f'{y2}-{a2:02}-{int(g[2]):02}'
        else:
            g, tarih = None, f'{yil}-{ay:02}-{son}'
        k = re.search(r'\b([MHRU](?:,[MHRUC])*)\s*(?:</span>)?\s*</p>|\n\s*([MHRU](?:,[MHRUC])*)</span>', b)
        kimlik = f'w{n[1]}-{yil}-{ay}'
        if kimlik in kimlikler:
            kimlik += '-' + tarih[8:]
        if kimlik in kimlikler:
            continue
        kimlikler.add(kimlik)
        ek = {'x': 1} if 'cancelled' in b else {}
        cikti.append(kayit(kimlik, ad, c[1], tarih, bitis, not g, (k[1] or k[2]) if k else '',
                           u=f'https://www.aims-worldrunning.org/races/{n[1]}.html', w='a', **ek))
    return cikti, bilinmeyen


def birlestir(aims, elle, eski, bugun):
    """Elle eklenenler AIMS'te günü belli bir karşılık yoksa kullanılır. Geçmiş yarışlar eski veriden korunur."""
    genel = set('marathon half international the night run'.split())
    soz = lambda s: set(re.sub(r'[^a-z ]', '', sade(s)).split()) - genel
    W = list(aims)
    for e in elle:
        ulke = ULKE[e['ulke']][0]
        es = [w for w in W if w['c'] == ulke and w['d'][:7] == e['tarih'][:7] and soz(e['ad']) & soz(w['n'])]
        if any('tb' not in w for w in es):
            continue
        W = [w for w in W if w not in es]
        kimlik = 'wm-' + re.sub(r'[^a-z0-9]+', '-', re.sub(r'[^a-z ]', '', sade(e['ad'])).strip()) + '-' + e['tarih'][:4]
        W.append(kayit(kimlik, e['ad'], e['ulke'], e['tarih'], e.get('bitis'), False, e['mesafe'],
                       p=e['sehir'], u=e['kaynak'], w='m', i=1))
    var = {w['id'] for w in W}
    W += [w for w in eski if w['id'] not in var and w.get('e', w['d']) < bugun and 'tb' not in w]
    return sorted(W, key=lambda w: (w['d'], w['n']))
