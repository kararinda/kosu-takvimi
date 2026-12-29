# Yarış Takvimi

Türkiye ve yurt dışı koşu yarışları için iPhone ve Android'de çalışan, internetsiz de açılan web uygulaması (PWA).
Kişisel liste, süreler ve notlar yalnızca telefonda (IndexedDB) durur.

## Nasıl çalışıyor

- `main` dalı uygulamadır, GitHub Pages'te yayınlanır.
- `veri` dalı yarış listesidir. GitHub Actions her sabah PassTiming, TAF ve AIMS'i okuyup bu dalı yeniler, sonra siteyi yeniden yayınlar.
- Uygulama açılınca yeni veriyi `veri` dalından alır, yeni sürüm var mı bakar. Bağlantı yoksa telefondaki son veriyle devam eder.

Uygulama `veri` dalını okuyabilsin ve Pages ücretsiz olsun diye depo herkese açık olmalı.
Bir kaynak okunamazsa eski verisi ve tarihi korunur, iş akışı hata verir ve GitHub e-posta gönderir.

## Kurulum

1. Herkese açık `kosu-takvimi` deposu; **Settings → Pages → Source: GitHub Actions**.
2. `veri` dalına `public/veri` içindeki üç JSON dosyası, `main` dalına bu dosyalar.
   Depo adı farklıysa `src/veri.ts` ve `scripts/veri-al.mjs` içindeki adresi değiştir.
3. Cloudflare DNS: `CNAME`, ad `kosu`, hedef `kararinda.github.io`, Proxy kapalı (gri bulut).
4. **Settings → Pages → Custom domain:** `kosu.kararinda.app`, sonra **Enforce HTTPS**.
5. **Actions → Yarışları yenile ve yayınla → Run workflow** ile bir kez dene.

## Geliştirme

```
npm install
npm run dev          # yerel sunucu
npm run build        # tip denetimi + derleme + service worker + .ics dosyaları
npm run test:veri    # güncelleme betiğinin testleri
npm run veri         # yarış verisini şimdi yenile
```

Python tarafı yalnızca standart kitaplığı kullanır.

## Yeni sürüm çıkarma

`package.json` içindeki `version` değerini artır, `src/surum.ts` dosyasına notları ekle, `main` dalına gönder.
Telefonlar bir sonraki açılışta kendiliğinden geçer. Günlük veri yayını yeni sürüm sayılmaz.

## Elle bakım isteyenler

| Ne | Nerede | Ne sıklıkta |
|---|---|---|
| AIMS'te olmayan yurt dışı yarışları (Paris, Londra…) | `guncelle/elle_yurtdisi.json` | Yılda bir |
| Vize etiketleri | `guncelle/dunya.py` | Yılda bir |
| TAF yıllık takvimindeki onaylar (`"a":"t"`) | `veri` dalındaki `turkiye.json` | Yeni takvim yayımlanınca |

## Kaynaklar

[PassTiming](https://www.passtiming.org/yarisma-takvimi), [TAF yarış platformu](https://kosu.taf.org.tr),
[AIMS](https://aims-worldrunning.org/calendar.html). Bu uygulama bu kurumların resmî ürünü değildir.
Yazı tipi: Barlow Condensed (SIL Open Font License).
