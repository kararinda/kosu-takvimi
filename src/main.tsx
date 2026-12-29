import { createRoot } from 'react-dom/client'
import '@fontsource/barlow-condensed/latin-600.css'
import '@fontsource/barlow-condensed/latin-700.css'
import '@fontsource/barlow-condensed/latin-ext-600.css'
import '@fontsource/barlow-condensed/latin-ext-700.css'
import './stil.css'
import { App } from './App'

// iPhone'da ana ekrandan açılan uygulama: yükseklik düzeltmesi yalnızca burada gerekir (stil.css)
if ((navigator as { standalone?: boolean }).standalone === true) document.documentElement.classList.add('iosapp')

createRoot(document.getElementById('kok')!).render(<App />)
