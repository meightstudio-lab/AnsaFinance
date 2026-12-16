'use strict';

var CACHE_NAME = 'ansa-finance-shell-v1';
var BASE_PATH = new URL('./', self.location.href).pathname;
var STATIC_PATHS = [
  BASE_PATH,
  BASE_PATH + 'index.html',
  BASE_PATH + 'manifest.webmanifest',
  BASE_PATH + 'gas-bridge-client.js',
  BASE_PATH + 'sw.js',
  BASE_PATH + 'icon-192x192.png',
  BASE_PATH + 'icon-512x512.png',
  BASE_PATH + 'apple-touch-icon.png'
];

self.addEventListener('install', function(event) {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(function(cache) { return cache.addAll(STATIC_PATHS); })
      .then(function() { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function(event) {
  event.waitUntil(
    caches.keys().then(function(keys) {
      return Promise.all(keys.map(function(key) {
        if (key.indexOf('ansa-finance-shell-') === 0 && key !== CACHE_NAME) {
          return caches.delete(key);
        }
        return Promise.resolve(false);
      }));
    }).then(function() { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function(event) {
  var request = event.request;
  if (request.method !== 'GET') return;

  var url = new URL(request.url);
  if (url.origin !== self.location.origin || url.pathname.indexOf(BASE_PATH) !== 0) return;

  var isAppNavigation = request.mode === 'navigate' &&
    (url.pathname === BASE_PATH || url.pathname === BASE_PATH + 'index.html');
  if (isAppNavigation) {
    event.respondWith(
      fetch(request).then(function(response) {
        if (!response.ok) return response;
        return caches.open(CACHE_NAME)
          .then(function(cache) {
            return cache.put(BASE_PATH, response.clone()).then(function() { return response; });
          });
      }).catch(function() {
        return caches.match(BASE_PATH);
      })
    );
    return;
  }

  if (STATIC_PATHS.indexOf(url.pathname) === -1) return;
  event.respondWith(
    caches.match(request).then(function(cached) {
      return cached || fetch(request).then(function(response) {
        if (!response.ok) return response;
        return caches.open(CACHE_NAME)
          .then(function(cache) {
            return cache.put(request, response.clone()).then(function() { return response; });
          });
      });
    })
  );
});
