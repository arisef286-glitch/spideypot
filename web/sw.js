/*
 * SPIDEYPOT — sw.js (Service Worker)
 * ------------------------------------------------------------------
 * A service worker is a tiny helper that runs in the background.
 * It saves the game's files in a "cache" (like a lunchbox) so the
 * browser can open SpideyPot even with no internet connection.
 *
 * It only works on https:// or localhost, not on file:// URLs.
 * The desktop app does not need it because all files are already
 * stored on the computer.
 */
'use strict';

const CACHE_NAME = 'spideypot-v1.0.0';

/* The "app shell": every file needed to start and play the game. */
const APP_SHELL = [
  './',
  './index.html',
  './manifest.webmanifest',
  './css/styles.css',
  './js/data.js',
  './js/engine.js',
  './js/sound.js',
  './js/app.js',
  './assets/fonts/bangers-latin-400-normal.woff2',
  './assets/fonts/outfit-latin-wght-normal.woff2',
  './assets/icons/favicon.svg',
  './assets/icons/icon-192.png',
  './assets/icons/icon-512.png',
  './assets/icons/icon-maskable-512.png',
  './assets/icons/apple-touch-icon.png'
];

/* Install: download the app shell into the cache. */
self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(function (cache) { return cache.addAll(APP_SHELL); })
      .then(function () { return self.skipWaiting(); })
  );
});

/* Activate: delete old caches from earlier versions. */
self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys()
      .then(function (keys) {
        return Promise.all(keys.map(function (key) {
          if (key !== CACHE_NAME) {
            return caches.delete(key);
          }
          return Promise.resolve();
        }));
      })
      .then(function () { return self.clients.claim(); })
  );
});

/* Fetch: serve cached files first, and quietly update the cache with
 * fresh copies when the network is available. For page loads, try the
 * network and fall back to the cached index.html when offline. */
self.addEventListener('fetch', function (event) {
  const request = event.request;
  if (request.method !== 'GET') {
    return;
  }

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) {
    return;
  }

  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then(function (response) {
          const copy = response.clone();
          caches.open(CACHE_NAME).then(function (cache) {
            cache.put('./index.html', copy);
          });
          return response;
        })
        .catch(function () {
          return caches.match('./index.html');
        })
    );
    return;
  }

  event.respondWith(
    caches.match(request).then(function (cached) {
      if (cached) {
        return cached;
      }
      return fetch(request).then(function (response) {
        if (response && response.ok) {
          const copy = response.clone();
          caches.open(CACHE_NAME).then(function (cache) {
            cache.put(request, copy);
          });
        }
        return response;
      }).catch(function () {
        return caches.match('./index.html');
      });
    })
  );
});
