import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Göreli yollar: hem alan adının kökünde hem bir alt klasörde çalışır
export default defineConfig({ base: './', plugins: [react()], build: { target: 'es2022', assetsInlineLimit: 0 } })
