#!/usr/bin/env python3
"""Yarış verisini yeniler: PassTiming, TAF yarış platformu, AIMS.

Her kaynak bağımsızdır. Biri okunamazsa eski verisi ve eski çekme zamanı korunur, hata durum.json'a yazılır
ve betik 1 ile çıkar (iş akışı yine de yayınlar, sonra hata bildirir).

    python3 guncelle/guncelle.py                   canlı kaynaklardan
    python3 guncelle/guncelle.py --veri klasor     başka klasördeki veriyi yeniler (GitHub Actions: veri dalı)
    python3 guncelle/guncelle.py --yerel klasor    pt.html, taf.html, sonuc.html, aims.html dosyalarından (test)
"""
import argparse
import datetime
import html
import json
import pathlib
import re
import sys
import traceback

sys.path.insert(0, str(pathlib.Path(__file__).parent))
import dunya  # noqa: E402
from ortak import (AYLAR, ad_duzelt, anahtar, baslik, gun_farki, indir, km, kucuk, mesafeler,  # noqa: E402
                   sade, sehir_bul, semt, siniflar)

ADRES = {
    'pt': 'https://www.passtiming.org/yarisma-takvimi?lang=tr',
    'sonuc': 'https://www.passtiming.org/yarisma-sonuclari?lang=tr',
    'taf': 'https://kosu.taf.org.tr/index.php',
    'aims': 'https://aims-worldrunning.org/calendar.html',
}
KAYIP_SINIRI = 3  # Kaynaktan kaybolan yaklaşan yarış, bu kadar başarılı okumadan sonra silinir


# ---------------------------------------------------------------- PassTiming
def pt_oku(sayfa, bugun):
    olaylar = []
    for blok in re.findall(r'<script type="application/ld\+json">(.*?)</script>', sayfa, re.S):
        j = json.loads(blok)
        if j.get('@type') == 'ItemList':
            olaylar = [x['item'] for x in j['itemListElement'] if x.get('item', {}).get('@type') == 'SportsEvent']
    if len(olaylar) < 40:
        raise ValueError(f'PassTiming takviminde yalnızca {len(olaylar)} yarış bulundu, sayfa değişmiş olabilir')
    cikti = []
    for e in olaylar:
        d, bitis = e['startDate'][:10], (e.get('endDate') or '')[:10]
        if d < '2020':  # kaynaktaki yıl hatası (ör. 0007): bitiş tarihi kullanılır
            d = bitis
        if not re.fullmatch(r'20\d\d-\d\d-\d\d', d) or gun_farki(d, bugun) > 1100:
            continue
        yer = e['location']
        sehir = yer['address'].get('addressLocality') or sehir_bul(yer['name']) or yer['name']
        m = re.search(r'Mesafeler: (.*)\.$', e.get('description', ''))
        tur = e.get('sport') or 'Diğer'
        k = mesafeler(m[1].split(', ')) if m else []
        o = dict(id=e['url'].rstrip('/').split('/')[-1].split('?')[0] + '-' + d[:4], n=ad_duzelt(e['name']), d=d,
                 c=sehir, t=tur)
        if bitis > d:
            o['e'] = bitis
        if semt(yer['name'], sehir):
            o['p'] = semt(yer['name'], sehir)
        if k:
            o['k'] = k
        if siniflar(k, tur):
            o['q'] = siniflar(k, tur)
        if re.match(r'https?://[^/]+\.[^/]+', e.get('sameAs') or ''):
            o['u'] = e['sameAs']
        if 'Cancel' in e.get('eventStatus', ''):
            o['x'] = 1
        if 'organizer' in e:
            o['z'] = 1
        cikti.append(o)
    return cikti


PT_ALAN = ('n', 'd', 'e', 'c', 'p', 't', 'k', 'q', 'u', 'x', 'z')
TAF_ALAN = ('a', 'au', 'ak', 'ad', 'tn')


def govde(kimlik):
    return re.sub(r'-\d{4}$', '', kimlik)


def pt_isle(kayitlar, yeni, bugun, gunluk):
    var = {r['id']: r for r in kayitlar}
    gelen = {o['id'] for o in yeni}
    seri_no = max([r.get('s', 0) for r in kayitlar] + [200])
    for o in yeni:
        r = var.get(o['id'])
        if r:
            if r['d'] != o['d']:
                gunluk.append(f"TARİH {r['n']}: {r['d']} -> {o['d']}")
                if r.get('a') == 'p' or 'ad' in r:  # TAF eşleşmesi yeni tarihe göre yeniden kurulur
                    for a in TAF_ALAN:
                        r.pop(a, None)
            if o.get('x') and not r.get('x'):
                gunluk.append(f"İPTAL {o['n']} {o['d']}")
            eski_k = r.get('k')
            for a in PT_ALAN:
                r.pop(a, None)
            r.update({a: o[a] for a in PT_ALAN if a in o})
            if eski_k and set(eski_k) == set(r.get('k', [])):
                r['k'] = eski_k
            r.pop('yk', None)
            continue
        # Yalnızca TAF'tan bilinen ya da PassTiming'de adresi değişen aynı yarış: eskisinin yerine geçer
        es = [t for t in kayitlar if t['d'] > bugun and t['id'] not in gelen and t['c'] == o['c'] and abs(gun_farki(t['d'], o['d'])) <= 1
              and benzer(t['n'], o['n'], o['c'])]
        if es:
            o.update({a: es[0][a] for a in TAF_ALAN + ('s', 'h', 'f', 'fu', 'fe') if a in es[0]})
            o['o'] = [es[0]['id']] + es[0].get('o', [])
            kayitlar.remove(es[0])
        onceki = [r for r in kayitlar if govde(r['id']) == govde(o['id'])]
        if onceki and 's' not in o:
            if 's' not in onceki[-1]:
                seri_no += 1
            o['s'] = onceki[-1].setdefault('s', seri_no)
        yillar = sorted({int(r['d'][:4]) for r in kayitlar if (r in onceki or ('s' in o and r.get('s') == o['s']))
                         and r.get('a') in ('p', 't', 'o')} | {y for r in onceki for y in r.get('h', [])})
        if yillar and o['d'] >= bugun:
            o['h'] = yillar
        kayitlar.append(o)
        gunluk.append(f"{'ADRESİ DEĞİŞTİ' if es else 'YENİ'} {o['d']} {o['n']} ({o['c']})")
    for r in list(kayitlar):
        if r['id'] in gelen or r['d'] <= bugun or r.get('w') == 't' or r['id'].startswith('s-'):
            continue
        # Aynı yarış başka yıla alındıysa eski kayıt hemen, tümden kaybolduysa birkaç okuma sonra silinir
        r['yk'] = r.get('yk', 0) + 1
        if r['yk'] >= KAYIP_SINIRI or any(govde(g) == govde(r['id']) for g in gelen):
            kayitlar.remove(r)
            gunluk.append(f"LİSTEDEN KALKTI {r['d']} {r['n']}")


def benzer(a, b, sehir):
    """Aynı şehir ve yakın tarihteki iki ad aynı yarış mı? Emin olunamıyorsa hayır."""
    x, y = anahtar(a, sehir), anahtar(b, sehir)
    if x and y:
        return bool(x & y)
    p, q = sade(a), sade(b)
    return any(w in p and w in q for w in ('yari', 'ultra')) if not (x or y) or 'yari' in p and 'yari' in q else False


def sonuc_isle(kayitlar, sayfa, bugun):
    """Biten yarışlara sonuç sayfası bağlantısını ve katılımcı sayısını ekler."""
    kartlar = re.findall(r'<a href="(/[^"]+)"\s+class="result-card"(.*?)</a>', sayfa, re.S)
    if len(kartlar) < 20:
        raise ValueError(f'Sonuç arşivinde yalnızca {len(kartlar)} kart bulundu, sayfa değişmiş olabilir')
    for yol, b in kartlar:
        def al(rx):
            m = re.search(rx, b, re.S)
            return html.unescape(re.sub(r'<[^>]+>|\s+', ' ', m[1])).strip() if m else ''
        m = re.match(r'(\d+) (\S+) (20\d\d)$', al(r'fa-calendar"></i>(.*?)</span>'))
        if not m or m[2] not in AYLAR or any(r.get('r') == yol for r in kayitlar):
            continue
        d = f'{m[3]}-{AYLAR[m[2]]:02}-{int(m[1]):02}'
        sehir, ad = sehir_bul(al(r'marker-alt"></i>(.*?)</span>')), al(r'title">(.*?)</h4>')
        if d > bugun:
            continue
        es = [r for r in kayitlar if not r.get('r') and r['d'] <= bugun and r['c'] == sehir and abs(gun_farki(r['d'], d)) <= 2
              and benzer(r['n'], ad, sehir)]
        if len(es) == 1:
            es[0]['r'] = yol
            n = re.sub(r'\D', '', al(r'participants">(.*?)</span>'))
            if n:
                es[0]['g'] = int(n)


# ---------------------------------------------------------------- TAF
def taf_oku(sayfa):
    kartlar = []
    for b in re.split(r'(?=<div class="event-card)', sayfa)[1:]:
        def oz(k):
            return html.unescape((re.search(k + r'="([^"]*)"', b) or [0, ''])[1])

        def ikon(ad):
            return html.unescape((re.search(ad + r'</span>\s*([^<]*?)\s*</span>', b) or [0, ''])[1])
        m = re.match(r'(\d+) (\S+) (\d{4})', ikon('calendar_today'))
        if not m or m[2] not in AYLAR:
            continue
        acik = oz('data-status') == 'open'
        h = re.search(r'href="(/[^"]+)"', b)
        kartlar.append(dict(n=oz('data-title'), l=oz('data-location'), k=ikon('straighten'), acik=acik,
                            d=f'{m[3]}-{AYLAR[m[2]]:02}-{int(m[1]):02}', u=h[1] if h and acik else None))
    if len(kartlar) < 20:
        raise ValueError(f'TAF listesinde yalnızca {len(kartlar)} kayıt bulundu, sayfa değişmiş olabilir')
    return kartlar


def taf_ad(n):
    n = re.sub(r'\(.*?\)|\(.*$', '', n)
    n = re.sub(r'(?i)[-/,]?\s*\b\d+([.,]\d+)?\s*(k|km|ok|saat|metre)\b(\s*t\d)?|\bT\d$|\s*-?\s*20\d\d$', ' ', n)
    n = re.sub(r'(?i)\s*[-/]?\s*(halk koşusu|çocuk koşusu|paralimpik)\s*(?=$|-)', '', n)
    n = re.sub(r'^(\d+) (?=[Uu]lus)', r'\1. ', re.sub(r'\s+', ' ', n).strip(' -/,'))
    return n


def taf_mesafe(x, ad):
    k = sade(x['k']).replace(' ', '').replace(',', '.')
    if 'cocuk' in sade(x['n']) or re.fullmatch(r'\d+(mt|metre|m)', k):
        return 'Çocuk Koşusu'
    if 'saat' in k:
        return k.replace('saat', ' saat')
    m = re.match(r'^(\d+(?:\.\d+)?)k?m?$', k)
    if not m:
        return None
    if m[1] == '42' and 'yari' in sade(ad):  # kaynakta görülen hata: yarı maratona 42K yazılması
        return '21K'
    return m[1].replace('.', ',') + 'K'


def taf_topla(kartlar):
    """Mesafe başına ayrı kartları tek yarışta toplar."""
    olay = []
    for x in sorted(kartlar, key=lambda x: x['d']):
        sehir, f = sehir_bul(x['l']), sade(x['n'])
        if not sehir or re.search('merdiven|yuruyusu', f):
            continue
        ad = taf_ad(x['n'])
        k, cocuk = anahtar(ad, sehir), 'cocuk' in f
        e = next((e for e in olay if e['c'] == sehir and abs(gun_farki(e['d'], x['d'])) <= 1
                  and (e['a'] & k or not e['a'] or not k)), None)
        if not e:
            e = dict(n=ad, c=sehir, d=x['d'], a=k, k=[], u=None, l=x['l'], acik=False, cocuk=cocuk)
            olay.append(e)
        if e['cocuk'] and not cocuk:  # çocuk koşusu bir gün önceyse asıl yarış günü esas
            e.update(d=x['d'], cocuk=False)
        if 'yarı' in kucuk(ad) and 'yarı' not in kucuk(e['n']):
            e['n'] = ad
        m = taf_mesafe(x, ad)
        if m and m not in e['k']:
            e['k'].append(m)
        if x['acik']:
            e['acik'] = True
            e['u'] = min(filter(None, (e['u'], x['u'])), key=len, default=None)
    return olay


DISARI = {'Bisiklet', 'Yüzme', 'Triatlon', 'Duatlon', 'Akuatlon', 'Oryantiring'}


def taf_isle(kayitlar, olaylar, bugun, gunluk):
    for e in olaylar:
        if gun_farki(e['d'], bugun) < -45:
            continue
        aday = [r for r in kayitlar if r['c'] == e['c'] and r['t'] not in DISARI and not r.get('x')]
        yakin = sorted((r for r in aday if abs(gun_farki(r['d'], e['d'])) <= 1 and benzer(r['n'], e['n'], e['c'])),
                       key=lambda r: -len(anahtar(r['n'], r['c']) & e['a']))
        if yakin:
            r = yakin[0]
            if r.get('a') != 'p':
                gunluk.append(f"TAF ONAYI {r['d']} {r['n']}")
            for a in ('ad', 'tn', 'h'):
                r.pop(a, None)
            r['a'] = 'p'
            if e['u']:
                r['au'] = e['u']
            bilinen = [v for v in map(km, r.get('k', [])) if v is not None]
            ek = [m for m in e['k'] if m not in r.get('k', []) and
                  (km(m) is None or all(abs(km(m) - v) > 1.5 for v in bilinen))]
            r.pop('ak', None)
            if ek and r.get('w') != 't':
                r['ak'] = ek
            if r.get('w') == 't' and len(e['k']) > len(r.get('k', [])):
                r['k'] = mesafeler(e['k'])
                r['q'] = siniflar(r['k'], r['t'])
            continue
        # Aynı ad, farklı tarih: onaylı sayılmaz, çelişki olarak gösterilir
        celisen = [r for r in aday if r['d'] > bugun and e['d'] > bugun and abs(gun_farki(r['d'], e['d'])) <= 60
                   and anahtar(r['n'], r['c']) & e['a']]
        if celisen:
            r = min(celisen, key=lambda r: abs(gun_farki(r['d'], e['d'])))
            if r.get('a') not in ('p', 't') and not r.get('tn'):
                r.update(a='c', ad=e['d'])
            continue
        # Yalnızca TAF'ta olan yeni yarış: kaydı açık ve ileri tarihliyse eklenir (kapalı eski kayıtlar atlanır)
        ayni_yil = [r for r in aday if r['d'][:4] == e['d'][:4] and abs(gun_farki(r['d'], e['d'])) <= 60
                    and 'yari' in sade(r['n']) and 'yari' in sade(e['n'])]
        if not e['acik'] or e['d'] <= bugun or ayni_yil:
            continue
        ad = ad_duzelt(' '.join(w if any(h.islower() for h in w[1:]) and not w.islower() or w == 've' else baslik(w)
                                for w in e['n'].split()))
        f = sade(ad)
        tur = 'Ultra Maraton' if 'ultra' in f else 'Patika Koşusu' if re.search('trail|sky', f) else 'Yol Koşusu'
        k = mesafeler(e['k'])
        o = dict(id='t-' + re.sub(r'[^a-z0-9]+', '-', f).strip('-') + '-' + e['d'], n=ad, d=e['d'], c=e['c'], t=tur,
                 a='p', w='t')
        p = semt(e['l'], e['c'])
        if p and len(p) < 45:
            o['p'] = p
        if k:
            o.update(k=k, q=siniflar(k, tur))
        if e['u']:
            o.update(au=e['u'], u='https://kosu.taf.org.tr' + e['u'])
        kayitlar.append(o)
        gunluk.append(f"YENİ (TAF) {o['d']} {o['n']} ({o['c']})")


# ---------------------------------------------------------------- dosyalar
# Alan sırası sabit: günlük değişiklikler dosya farkında tek satır görünür
SIRA = 'id o n d e tb c p t k q u x f fu fe z y b v i w a au ak ad tn h s r g yk'.split()


def yaz(yol, liste):
    liste.sort(key=lambda r: (r['d'], r['n']))
    kimlik = [r['id'] for r in liste]
    if len(kimlik) != len(set(kimlik)):
        raise ValueError('yinelenen kimlik: ' + ', '.join(sorted({k for k in kimlik if kimlik.count(k) > 1})))
    yol.write_text('[\n' + ',\n'.join(json.dumps(
        {a: r[a] for a in sorted(r, key=SIRA.index)}, ensure_ascii=False, separators=(',', ':')) for r in liste) + '\n]\n',
                   encoding='utf-8')


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--veri', default=str(pathlib.Path(__file__).parent.parent / 'public' / 'veri'))
    ap.add_argument('--yerel')
    ap.add_argument('--bugun', default=datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=3))).date().isoformat())
    s = ap.parse_args()
    veri = pathlib.Path(s.veri)

    def getir(ad):
        return (pathlib.Path(s.yerel) / f'{ad}.html').read_text(encoding='utf-8', errors='replace') if s.yerel else indir(ADRES[ad])

    durum = json.loads((veri / 'durum.json').read_text(encoding='utf-8'))
    simdi = datetime.datetime.now(datetime.timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ')
    gunluk, hatalar = [], []

    def turkiye(islem):
        """Değişikliği kopya üzerinde yapar; hata olursa dosyaya dokunulmaz."""
        kayitlar = json.loads((veri / 'turkiye.json').read_text(encoding='utf-8'))
        islem(kayitlar)
        yaz(veri / 'turkiye.json', kayitlar)

    def passtiming():
        sayfa = getir('pt')
        yeni = pt_oku(sayfa, s.bugun)
        m = re.search(r'"dateModified":"(\d{4}-\d\d-\d\d)', sayfa)
        turkiye(lambda k: pt_isle(k, yeni, s.bugun, gunluk))
        return {'guncel': m[1]} if m else {}

    def sonuclar():
        sayfa = getir('sonuc')
        turkiye(lambda k: sonuc_isle(k, sayfa, s.bugun))

    def taf():
        olaylar = taf_topla(taf_oku(getir('taf')))
        turkiye(lambda k: taf_isle(k, olaylar, s.bugun, gunluk))

    def aims():
        liste, bilinmeyen = dunya.aims_oku(getir('aims'))
        if len(liste) < 250:
            raise ValueError(f'AIMS takviminde yalnızca {len(liste)} yarış bulundu, sayfa değişmiş olabilir')
        if bilinmeyen:
            gunluk.append(f'AIMS bilinmeyen ülke kodları: {dict(bilinmeyen)}')
        elle = json.loads((pathlib.Path(__file__).parent / 'elle_yurtdisi.json').read_text(encoding='utf-8'))
        eski = json.loads((veri / 'dunya.json').read_text(encoding='utf-8'))
        yaz(veri / 'dunya.json', dunya.birlestir(liste, elle, eski, s.bugun))

    for ad, islem in (('passtiming', passtiming), ('sonuclar', sonuclar), ('taf', taf), ('aims', aims)):
        kayit = durum['kaynak'].setdefault(ad, {})
        try:
            ek = islem() or {}
            kayit.update(cekildi=simdi, **ek)
            kayit.pop('hata', None)
            print(f'{ad}: tamam')
        except Exception as hata:  # noqa: BLE001 - bir kaynağın hatası ötekileri durdurmamalı
            traceback.print_exc()
            kayit['hata'] = simdi
            hatalar.append(f'{ad}: {hata}')
    (veri / 'durum.json').write_text(json.dumps(durum, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')
    print('\n'.join(gunluk) or 'Yarış listesinde değişiklik yok')
    if hatalar:
        print('HATA:\n' + '\n'.join(hatalar), file=sys.stderr)
        sys.exit(1)


if __name__ == '__main__':
    main()
