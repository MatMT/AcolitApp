import process from 'node:process'
import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

/**
 * Dirección pública de la app, sin barra final. WhatsApp y las redes solo muestran la imagen
 * si su dirección es completa. Se indica con SITE_URL; Vercel y Netlify la dan solos.
 */
const getSiteUrl = (env) => {
  const vercel = env.VERCEL_PROJECT_PRODUCTION_URL && `https://${env.VERCEL_PROJECT_PRODUCTION_URL}`
  return (env.SITE_URL || vercel || env.URL || '').replace(/\/+$/, '')
}

const socialPreview = (siteUrl) => ({
  name: 'social-preview',
  transformIndexHtml: {
    order: 'pre', // antes de que Vite interprete las direcciones de la página
    handler: (html) => ({
      html: html.replaceAll('%SITE_URL%', siteUrl),
      tags: siteUrl
        ? [
            { tag: 'link', attrs: { rel: 'canonical', href: `${siteUrl}/` }, injectTo: 'head' },
            { tag: 'meta', attrs: { property: 'og:url', content: `${siteUrl}/` }, injectTo: 'head' },
          ]
        : [],
    }),
  },
})

// https://vite.dev/config/
export default defineConfig(({ mode }) => ({
  plugins: [react(), socialPreview(getSiteUrl({ ...loadEnv(mode, process.cwd(), ''), ...process.env }))],
}))
