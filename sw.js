const CACHE_NAME = 'koran-osmanov-v28';
const QPC_FONT_CACHE = 'qpc2-page-fonts-v2';
const APP_BASE = new URL('./', self.registration.scope);
const STATIC_ASSETS = ['', 'index.html', 'manifest.json', 'icon.svg', 'Othericon.svg', 'mushaf-pages.json', 'mushaf-juz.json']
    .map((path) => new URL(path, APP_BASE).toString());

self.addEventListener('install', (event) => {
    event.waitUntil(
        caches.open(CACHE_NAME).then((cache) =>
            // FIX: allSettled — один 404 не валит весь кэш
            Promise.allSettled(STATIC_ASSETS.map((url) => cache.add(url)))
        )
    );
    self.skipWaiting();
});

self.addEventListener('activate', (event) => {
    event.waitUntil((async () => {
        const keys = await caches.keys();
        await Promise.all(keys
            .filter((key) => (key.startsWith('koran-osmanov-') && key !== CACHE_NAME) || (key.startsWith('qpc2-page-fonts-') && key !== QPC_FONT_CACHE))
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
    // FIX: матчим шрифты QPC2 по пути, а не по pinned-хэшу — устойчиво к смене CDN
    const isQpcFont = (url.hostname === 'cdn.jsdelivr.net' || url.hostname === 'raw.githubusercontent.com') &&
        url.pathname.includes('/mushaf-layout/') &&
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
        // FIX: ignoreSearch — query-параметры не мешают кэшу
        const cached = await caches.match(req, { ignoreSearch: true });
        if (cached) {
            // SWR: обновляем в фоне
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
            // FIX: гарантированный fallback на index.html для навигации
            if (req.mode === 'navigate') {
                const fallback = await caches.match(new URL('index.html', APP_BASE).toString(), { ignoreSearch: true });
                if (fallback) return fallback;
            }
            return new Response('Offline', { status: 503, statusText: 'Offline' });
        }
    })());
});