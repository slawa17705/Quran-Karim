const CACHE_NAME = 'koran-osmanov-v34';
const QPC_FONT_CACHE = 'qpc2-page-fonts-v4';
const GOOGLE_FONT_CACHE = 'google-fonts-v1';
const APP_BASE = new URL('./', self.registration.scope);
const STATIC_ASSETS = ['', 'index.html', 'manifest.json', 'icon.svg', 'Othericon.svg', 'icon-192.png', 'icon-512.png', 'mushaf-pages.json', 'mushaf-juz.json']

    .map((path) => new URL(path, APP_BASE).toString());

self.addEventListener('install', (event) => {
    event.waitUntil(
        caches.open(CACHE_NAME).then((cache) =>
            Promise.allSettled(STATIC_ASSETS.map((url) => cache.add(url)))
        )
    );
    self.skipWaiting();
});

self.addEventListener('activate', (event) => {
    event.waitUntil((async () => {
        const keys = await caches.keys();
        await Promise.all(keys
            .filter((key) =>
                (key.startsWith('koran-osmanov-') && key !== CACHE_NAME) ||
                (key.startsWith('qpc2-page-fonts-') && key !== QPC_FONT_CACHE) ||
                (key.startsWith('google-fonts-') && key !== GOOGLE_FONT_CACHE)
            )
            .map((key) => caches.delete(key)));
        await self.clients.claim();
    })());
});

self.addEventListener('message', (event) => {
    if (event.data && event.data.type === 'SKIP_WAITING') self.skipWaiting();
});

self.addEventListener('fetch', (event) => {
    const req = event.request;
    if (req.method !== 'GET') return;

    const url = new URL(req.url);

    // Кэширование Google Fonts (Amiri, Inter)
    if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
        event.respondWith((async () => {
            const cache = await caches.open(GOOGLE_FONT_CACHE);
            const cached = await cache.match(req, { ignoreSearch: true });
            const network = fetch(req).then((response) => {
                if (response && (response.ok || response.type === 'opaque')) {
                    cache.put(req, response.clone()).catch(() => {});
                }
                return response;
            }).catch(() => cached);
            return cached || network;
        })());
        return;
    }

    // Кэширование шрифтов QPC2 для мусхафа
    const isQpcFont = (url.hostname === 'cdn.jsdelivr.net' || url.hostname === 'raw.githubusercontent.com') &&
        (url.pathname.includes('/mushaf-layout@') || url.pathname.includes('/mushaf-layout/')) &&
        url.pathname.includes('/fonts/') &&
        (url.pathname.endsWith('.woff2') || url.pathname.endsWith('.ttf'));
    if (isQpcFont) {
        event.respondWith((async () => {
            const cache = await caches.open(QPC_FONT_CACHE);
            const cached = await cache.match(req, { ignoreSearch: true });
            const network = fetch(req).then((response) => {
                if (response && (response.ok || response.type === 'opaque')) {
                    cache.put(req, response.clone()).catch(() => {});
                }
                return response;
            }).catch(() => cached);
            return cached || network;
        })());
        return;
    }

    if (url.origin !== self.location.origin) return;

    const appPath = APP_BASE.pathname;
    if (!url.pathname.startsWith(appPath)) return;

    event.respondWith((async () => {
        const cached = await caches.match(req, { ignoreSearch: true });
        if (cached) {
            fetch(req).then((response) => {
                if (response && response.status === 200) {
                    caches.open(CACHE_NAME).then((cache) => cache.put(req, response.clone())).catch(() => {});
                }
            }).catch(() => {});
            return cached;
        }
        try {
            const response = await fetch(req);
            if (response && response.status === 200) {
                const clone = response.clone();
                caches.open(CACHE_NAME).then((cache) => cache.put(req, clone)).catch(() => {});
            }
            return response;
        } catch (e) {
            if (req.mode === 'navigate') {
                const fallback = await caches.match(new URL('index.html', APP_BASE).toString(), { ignoreSearch: true });
                if (fallback) return fallback;
            }
            return new Response('Offline', { status: 503, statusText: 'Offline' });
        }
    })());
});
