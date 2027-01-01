const CACHE_NAME = 'quick-analytics-v4';
const urlsToCache = [
  '/',
  '/index.html',
  '/logTime.html',
  '/logTimeReports.html',
  '/logPets.html',
  '/trackSpendingReports.html',
  '/styles.css',
  '/app.js',
  '/petAnalytics.js',
  '/data.js',
  '/constants.js',
  '/manifest.json',
  '/icons/logo-zinc.svg',
  '/icons/favicon.ico',
  '/icons/icon-192.png',
  '/icons/icon-512.png'
];

// Download one file into the cache. Any missing file fails the whole install,
// so every entry in urlsToCache must exist.
async function precache(cache, url) {
  const response = await fetch(url, { cache: 'reload' });
  if (!response.ok) {
    throw new Error(`Could not cache ${url}: HTTP ${response.status}`);
  }

  // Some hosts redirect /page.html to /page. Browsers refuse to open a page from
  // a redirected response, so store a plain copy instead.
  await cache.put(url, response.redirected
    ? new Response(await response.blob(), { headers: response.headers })
    : response);
}

// Find a cached copy of a request. Pages also match with a query string
// (?dashboard=...) or without the .html ending.
async function findInCache(request) {
  if (request.mode !== 'navigate') {
    return caches.match(request);
  }

  const path = new URL(request.url).pathname;
  return (await caches.match(path)) || caches.match(`${path}.html`);
}

// Install event - cache resources
self.addEventListener('install', (event) => {
  console.log('Service Worker installing...');
  
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => {
        console.log('Caching app shell');
        return Promise.all(urlsToCache.map((url) => precache(cache, url)));
      })
      .then(() => {
        // Force the waiting service worker to become the active service worker
        return self.skipWaiting();
      })
  );
});

// Activate event - clean up old caches
self.addEventListener('activate', (event) => {
  console.log('Service Worker activating...');
  
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((cacheName) => {
          if (cacheName !== CACHE_NAME) {
            console.log('Deleting old cache:', cacheName);
            return caches.delete(cacheName);
          }
        })
      );
    }).then(() => {
      // Take control of all pages immediately
      return self.clients.claim();
    })
  );
});

// Fetch event - serve from cache when offline
self.addEventListener('fetch', (event) => {
  // Skip cross-origin requests and non-GET requests
  if (!event.request.url.startsWith(self.location.origin) || event.request.method !== 'GET') {
    return;
  }

  event.respondWith(
    findInCache(event.request)
      .then((response) => {
        // Return cached version or fetch from network
        if (response) {
          console.log('Serving from cache:', event.request.url);
          return response;
        }

        console.log('Fetching from network:', event.request.url);
        return fetch(event.request).then((response) => {
          // Check if we received a valid response
          if (!response || response.status !== 200 || response.type !== 'basic') {
            return response;
          }

          // Clone the response since it's a stream
          const responseToCache = response.clone();

          caches.open(CACHE_NAME)
            .then((cache) => {
              cache.put(event.request, responseToCache);
            });

          return response;
        });
      }).catch(() => {
        // Return a fallback page if both cache and network fail
        if (event.request.destination === 'document') {
          return caches.match('/index.html');
        }
      })
  );
});

// Background sync for pending data
self.addEventListener('sync', (event) => {
  console.log('Background sync triggered:', event.tag);
  
  if (event.tag === 'background-sync') {
    event.waitUntil(syncPendingData());
  }
});

async function syncPendingData() {
  console.log('Syncing pending data...');
  
  try {
    // Get pending entries from storage
    const clients = await self.clients.matchAll();
    
    if (clients.length > 0) {
      // Send message to active clients to trigger sync
      clients.forEach(client => {
        client.postMessage({
          type: 'BACKGROUND_SYNC',
          action: 'syncPendingEntries'
        });
      });
    }
  } catch (error) {
    console.error('Background sync failed:', error);
  }
}

// Listen for messages from the main app
self.addEventListener('message', (event) => {
  console.log('Service Worker received message:', event.data);
  
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

// Push notification support (for future enhancement)
self.addEventListener('push', (event) => {
  console.log('Push message received');
  
  const options = {
    body: event.data ? event.data.text() : 'Quick Analytics notification',
    icon: '/icons/icon-192.png',
    badge: '/icons/icon-72.png',
    vibrate: [100, 50, 100],
    data: {
      dateOfArrival: Date.now(),
      primaryKey: 1
    },
    actions: [
      {
        action: 'explore',
        title: 'Open App',
        icon: '/icons/icon-192.png'
      },
      {
        action: 'close',
        title: 'Close',
        icon: '/icons/icon-192.png'
      }
    ]
  };
  
  event.waitUntil(
    self.registration.showNotification('Quick Analytics', options)
  );
});

// Handle notification clicks
self.addEventListener('notificationclick', (event) => {
  console.log('Notification clicked:', event.action);
  
  event.notification.close();
  
  event.waitUntil(
    clients.matchAll().then((clientList) => {
      // Check if app is already open
      for (const client of clientList) {
        if (client.url === '/' && 'focus' in client) {
          return client.focus();
        }
      }
      
      // If app is not open, open it
      if (clients.openWindow) {
        return clients.openWindow('/');
      }
    })
  );
});