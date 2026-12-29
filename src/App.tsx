import { useEffect, useState } from 'react'
import { basla } from './uygulama'
import { ilkVeri } from './veri'

/** Ekran iskeleti. İçerikleri uygulama.ts çizer; React yalnızca açılışı ve ilk yükleme hatasını yönetir. */
export function App() {
  const [hata, setHata] = useState(false)
  const [hazir, setHazir] = useState(false)

  useEffect(() => {
    ilkVeri()
      .then(basla)
      .then(
        () => setHazir(true),
        () => setHata(true),
      )
  }, [])

  return (
    <>
      <div id="app">
        <div id="cap" />
        <main id="main" />
        <nav id="tabs" aria-label="Bölümler" />
      </div>
      <div id="scrim" hidden />
      <section id="sheet" role="dialog" aria-modal="true" aria-labelledby="sht" hidden />
      <div id="toast" role="status" hidden />
      {hata && !hazir && (
        <div className="bekle" role="alert">
          <div>
            <h1>Yarışlar yüklenemedi</h1>
            <p>İlk açılış için internet gerekiyor. Bağlantını denetleyip yeniden dene.</p>
            <button className="btn" onClick={() => location.reload()}>
              Yeniden dene
            </button>
          </div>
        </div>
      )}
    </>
  )
}
