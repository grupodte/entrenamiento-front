import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'

// WhatsApp, Instagram y compañía no ejecutan JavaScript: la tarjeta de un link
// sale de las etiquetas del HTML que devuelve el servidor. Como es una SPA,
// todas las rutas devolvían index.html con la tarjeta del inicio. Para la agenda
// generamos dist/agenda.html con su propia tarjeta, y vercel.json la sirve en
// /agenda y en el link corto /a/<codigo>.
const WEB = 'https://www.demicherifitness.com'
const TARJETAS = {
  'agenda.html': {
    titulo: 'Agendá tu llamada con Dani | DemicheriFitness',
    descripcion: 'Elegí el día y la hora que te queden mejor para tu llamada 1 a 1.',
    url: `${WEB}/agenda`,
    imagen: `${WEB}/og/agenda.jpg`,
    alt: 'Dani Demicheri, llamada 1 a 1',
  },
}

const reemplazarMeta = (html, t) => html
  .replace(/<title>[^<]*<\/title>/, `<title>${t.titulo}</title>`)
  .replace(/(<meta name="description" content=")[^"]*/, `$1${t.descripcion}`)
  .replace(/(<link rel="canonical" href=")[^"]*/, `$1${t.url}`)
  .replace(/(<meta property="og:title" content=")[^"]*/, `$1${t.titulo}`)
  .replace(/(<meta property="og:description" content=")[^"]*/, `$1${t.descripcion}`)
  .replace(/(<meta property="og:url" content=")[^"]*/, `$1${t.url}`)
  .replace(/(<meta property="og:image" content=")[^"]*"\s*\/>/, `$1${t.imagen}" />
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="630" />
    <meta property="og:image:alt" content="${t.alt}" />`)
  .replace(/(<meta name="twitter:title" content=")[^"]*/, `$1${t.titulo}`)
  .replace(/(<meta name="twitter:description" content=")[^"]*/, `$1${t.descripcion}`)
  .replace(/(<meta name="twitter:image" content=")[^"]*/, `$1${t.imagen}`)

const tarjetasParaCompartir = () => ({
  name: 'tarjetas-para-compartir',
  apply: 'build',
  closeBundle() {
    const dist = resolve(__dirname, 'dist')
    const base = readFileSync(resolve(dist, 'index.html'), 'utf8')
    for (const [archivo, tarjeta] of Object.entries(TARJETAS)) {
      const html = reemplazarMeta(base, tarjeta)
      if (!html.includes(tarjeta.imagen)) throw new Error(`[tarjetas] No se pudo armar ${archivo}: cambió el <head> de index.html`)
      writeFileSync(resolve(dist, archivo), html)
    }
  },
})

export default defineConfig({
  plugins: [react(), tarjetasParaCompartir()],
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          'react-vendor': ['react', 'react-dom'],
          'router': ['@tanstack/react-router'],
          'gsap': ['gsap'],
          'supabase': ['@supabase/supabase-js'],
          'mux': ['@mux/mux-player-react'],
          'i18n': ['i18next', 'react-i18next'],
        }
      }
    }
  }
})
