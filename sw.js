const CACHE_NAME = 'sun-calc-v2';
const ASSETS = [
    './',
    './index.html',
    './icon.svg',
    './icon-192.png',
    './icon-512.png',
    './manifest.json'
];

// Install
self.addEventListener('install', e => {
    e.waitUntil(
        caches.open(CACHE_NAME)
            .then(cache => cache.addAll(ASSETS))
            .then(() => self.skipWaiting())
    );
});

// Activate - clean old caches
self.addEventListener('activate', e => {
    e.waitUntil(
        caches.keys().then(keys =>
            Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k)))
        ).then(() => self.clients.claim())
    );
});

// Fetch - Cache first, fallback to network, cache new responses
self.addEventListener('fetch', e => {
    const url = new URL(e.request.url);

    // Google Fonts: network-first, then cache
    if (url.hostname.includes('googleapis.com') || url.hostname.includes('gstatic.com')) {
        e.respondWith(
            fetch(e.request)
                .then(response => {
                    const clone = response.clone();
                    caches.open(CACHE_NAME).then(cache => cache.put(e.request, clone));
                    return response;
                })
                .catch(() => caches.match(e.request))
        );
        return;
    }

    // Local assets: cache-first
    e.respondWith(
        caches.match(e.request)
            .then(cached => cached || fetch(e.request)
                .then(response => {
                    if (response.ok) {
                        const clone = response.clone();
                        caches.open(CACHE_NAME).then(cache => cache.put(e.request, clone));
                    }
                    return response;
                })
            )
            .catch(() => caches.match('./index.html'))
    );
});
