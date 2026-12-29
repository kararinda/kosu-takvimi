"""python3 -m unittest discover guncelle"""
import copy
import json
import pathlib
import subprocess
import sys
import tempfile
import unittest

sys.path.insert(0, str(pathlib.Path(__file__).parent))
import guncelle as g  # noqa: E402

BUGUN = '2027-01-15'


def yaris(kimlik, ad, d, c='Ankara', t='Yol Koşusu', **ek):
    return dict(id=kimlik, n=ad, d=d, c=c, t=t, **ek)


class Birlestirme(unittest.TestCase):
    def setUp(self):
        self.k = [yaris('bilkent-yol-kosusu-2027', 'Bilkent Yol Koşusu', '2027-04-25', k=['9K'], q=['b']),
                  yaris('eski-kosu-2026', 'Eski Koşu', '2026-05-01', a='p', au='/x')]
        self.g = []

    def al(self, kimlik):
        return next((r for r in self.k if r['id'] == kimlik), None)

    def test_tarih_degisimi_onayi_sifirlar(self):
        self.k[0].update(a='p', au='/bilkent')
        g.pt_isle(self.k, [yaris('bilkent-yol-kosusu-2027', 'Bilkent Yol Koşusu', '2027-05-02')], BUGUN, self.g)
        self.assertEqual(self.al('bilkent-yol-kosusu-2027')['d'], '2027-05-02')
        self.assertNotIn('a', self.al('bilkent-yol-kosusu-2027'))

    def test_yeni_yil_ayri_kayit_olur(self):
        g.pt_isle(self.k, [yaris('eski-kosu-2027', 'Eski Koşu', '2027-05-01'), copy.deepcopy(self.k[0])], BUGUN, self.g)
        self.assertIsNotNone(self.al('eski-kosu-2026'))
        self.assertEqual(self.al('eski-kosu-2027')['h'], [2026])
        self.assertEqual(self.al('eski-kosu-2027')['s'], self.al('eski-kosu-2026')['s'])

    def test_kaybolan_yaris_uc_okumada_silinir(self):
        for beklenen in (True, True, False):
            g.pt_isle(self.k, [], BUGUN, self.g)
            self.assertEqual(self.al('bilkent-yol-kosusu-2027') is not None, beklenen)
        self.assertIsNotNone(self.al('eski-kosu-2026'))

    def olay(self, ad, d, c='Ankara', acik=True):
        return dict(n=ad, c=c, d=d, a=g.anahtar(ad, c), k=['9K'], u='/kayit', l=c, acik=acik)

    def test_taf_onayi(self):
        g.taf_isle(self.k, [self.olay('Bilkent Koşusu', '2027-04-25')], BUGUN, self.g)
        self.assertEqual(self.k[0]['a'], 'p')

    def test_farkli_tarih_onay_sayilmaz(self):
        g.taf_isle(self.k, [self.olay('Bilkent Koşusu', '2027-05-09')], BUGUN, self.g)
        self.assertEqual((self.k[0]['a'], self.k[0]['ad']), ('c', '2027-05-09'))

    def test_ayni_gun_baska_yaris_onay_sayilmaz(self):
        g.taf_isle(self.k, [self.olay('Çankaya Bahar Koşusu', '2027-04-25', acik=False)], BUGUN, self.g)
        self.assertNotIn('a', self.k[0])

    def test_bozuk_sayfa_veriyi_korur(self):
        kok = pathlib.Path(__file__).parent
        with tempfile.TemporaryDirectory() as t:
            t = pathlib.Path(t)
            for ad in ('pt', 'taf', 'aims', 'sonuc'):
                (t / f'{ad}.html').write_text('<html>bakım</html>')
            for ad in ('turkiye.json', 'dunya.json', 'durum.json'):
                (t / ad).write_bytes((kok.parent / 'public/veri' / ad).read_bytes())
            once = (t / 'turkiye.json').read_bytes(), (t / 'dunya.json').read_bytes()
            zaman = json.loads((t / 'durum.json').read_text())['kaynak']['taf']['cekildi']
            r = subprocess.run([sys.executable, str(kok / 'guncelle.py'), '--yerel', str(t), '--veri', str(t)],
                               capture_output=True, text=True)
            self.assertEqual(r.returncode, 1)
            self.assertEqual(once, ((t / 'turkiye.json').read_bytes(), (t / 'dunya.json').read_bytes()))
            taf = json.loads((t / 'durum.json').read_text())['kaynak']['taf']
            self.assertEqual(taf['cekildi'], zaman)
            self.assertIn('hata', taf)


if __name__ == '__main__':
    unittest.main()
