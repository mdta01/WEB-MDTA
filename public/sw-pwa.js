// PWA Service Worker — offline experience for MDTA website.
//
// Strategy:
// 1. App Shell caching — cache HTML, CSS, JS, fonts on first visit
//    so the website loads instantly even offline.
// 2. Stale-while-revalidate for images — serve cached image immediately,
//    fetch fresh version in background.
// 3. Network-first for API — try network, fall back to cache if offline.
// 4. Cache-first for static assets (CSS, JS, fonts).
//
// Users can browse previously visited pages offline (Beranda, Profil, etc.)
// Dynamic content (news, dakwah) shows last cached version.

const CACHE_VERSION = 'mdta-v1'
const STATIC_CACHE = `${CACHE_VERSION}-static`
const IMAGE_CACHE = `${CACHE_VERSION}-images`
const API_CACHE = `${CACHE_VERSION}-api`

// Static assets to cache on install (app shell)
const APP_SHELL = [
  '/',
  '/manifest.webmanifest',
  '/images/hero-madrasah.webp',
  '/images/logo-madin-warna.webp',
  '/images/kepala-madrasah.webp',
]

// Install — cache app shell
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(STATIC_CACHE).then((cache) => {
      return cache.addAll(APP_SHELL).catch(() => {
        // If any URL fails, don't fail the entire install
        return Promise.resolve()
      })
    })
  )
  // Activate immediately
  self.skipWaiting()
})

// Activate — clean up old caches
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames
          .filter((name) => name.startsWith('mdta-') && name !== STATIC_CACHE && name !== IMAGE_CACHE && name !== API_CACHE)
          .map((name) => caches.delete(name))
      )
    })
  )
  self.clients.claim()
})

// Fetch — routing strategy
self.addEventListener('fetch', (event) => {
  const { request } = event
  const url = new URL(request.url)

  // Skip non-GET requests
  if (request.method !== 'GET') return

  // Skip cross-origin requests (Cloudinary, etc.) — let browser handle
  if (url.origin !== self.location.origin) return

  // Skip admin routes — always need fresh data, SW can interfere with forms
  if (url.pathname.startsWith('/admin') || url.pathname.startsWith('/api/admin')) return

  // Also skip /admin HTML page — don't cache or intercept admin login form
  // This prevents the SW from causing "refresh on input" bug on admin login
  if (url.pathname === '/admin' || url.pathname === '/admin/') return

  // API requests — network-first, fall back to cache
  if (url.pathname.startsWith('/api/')) {
    event.respondWith(
      fetch(request)
        .then((response) => {
          // Cache successful API response
          if (response.ok) {
            const clone = response.clone()
            caches.open(API_CACHE).then((cache) => {
              cache.put(request, clone).catch(() => {})
            })
          }
          return response
        })
        .catch(() => {
          // Offline — try cache
          return caches.match(request).then((cached) => {
            return cached || new Response(JSON.stringify({ error: 'Offline' }), {
              status: 503,
              headers: { 'Content-Type': 'application/json' },
            })
          })
        })
    )
    return
  }

  // Image requests — stale-while-revalidate
  if (request.destination === 'image') {
    event.respondWith(
      caches.open(IMAGE_CACHE).then((cache) => {
        return cache.match(request).then((cached) => {
          const fetchPromise = fetch(request).then((response) => {
            if (response.ok) {
              cache.put(request, response.clone()).catch(() => {})
            }
            return response
          }).catch(() => cached)
          return cached || fetchPromise
        })
      })
    )
    return
  }

  // Static assets (CSS, JS, fonts) — cache-first
  if (request.destination === 'style' || request.destination === 'script' || request.destination === 'font') {
    event.respondWith(
      caches.match(request).then((cached) => {
        return cached || fetch(request).then((response) => {
          if (response.ok) {
            caches.open(STATIC_CACHE).then((cache) => {
              cache.put(request, response.clone()).catch(() => {})
            })
          }
          return response
        })
      })
    )
    return
  }

  // HTML pages — network-first, fall back to cache (for offline browsing)
  if (request.destination === 'document' || request.headers.get('accept')?.includes('text/html')) {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response.ok) {
            caches.open(STATIC_CACHE).then((cache) => {
              cache.put(request, response.clone()).catch(() => {})
            })
          }
          return response
        })
        .catch(() => {
          return caches.match(request).then((cached) => {
            return cached || caches.match('/')
          })
        })
    )
    return
  }
})
