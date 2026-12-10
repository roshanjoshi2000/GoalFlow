import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { randomUUID } from 'node:crypto'
import { readdirSync } from 'node:fs'

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    {
      name: 'goalflow-offline',
      apply: 'build',
      generateBundle(_options, bundle) {
        const assets = Object.keys(bundle)
          .filter(file => /\.(js|css|woff2?|svg|png|jpg|webp)$/.test(file))
          .map(file => '/' + file)

        const publicFiles = readdirSync('public', {
          withFileTypes: true,
        })
          .filter(file => file.isFile())
          .map(file => '/' + file.name)

        const files = [...new Set([
          '/',
          '/index.html',
          ...publicFiles,
          ...assets,
        ])]

        this.emitFile({
          type: 'asset',
          fileName: 'sw.js',
          source: `
const CACHE = ${JSON.stringify('goalflow-shell-' + randomUUID())}
const ASSETS = ${JSON.stringify(files)}

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE).then(cache =>
      cache.addAll(
        ASSETS.map(path =>
          new Request(path, { cache: 'reload' })
        )
      )
    )
  )
})

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(
        keys.filter(key =>
          key.startsWith('goalflow-shell-') &&
          key !== CACHE
        ).map(key => caches.delete(key))
      )
    ).then(() => self.clients.claim())
  )
})

self.addEventListener('fetch', event => {
  const request = event.request
  const url = new URL(request.url)

  if (
    request.method !== 'GET' ||
    url.origin !== self.location.origin ||
    url.pathname.startsWith('/api/')
  ) return

  if (request.mode === 'navigate') {
    event.respondWith(
      caches.open(CACHE).then(async cache => {
        const cached = await cache.match('/index.html', {
          ignoreVary: true
        })

        return cached || fetch(request)
      })
    )
    return
  }

  if (ASSETS.includes(url.pathname)) {
    event.respondWith(
      caches.open(CACHE).then(async cache => {
        const cached = await cache.match(url.pathname, {
          ignoreVary: true
        })

        return cached || fetch(request)
      })
    )
  }
})
          `,
        })
      },
    },
  ],
})
