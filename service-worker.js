/* ABENE app-shell cache. User documents and API responses are never cached here. */
'use strict';

var ABENE_CACHE_NAME = 'abene-runtime-v1';
var ABENE_CORE_FILES = ['index.html', 'manifest.webmanifest'];

function abeneScopeUrl() {
    return new URL(self.registration.scope);
}

function abeneIsInScope(url) {
    var scope = abeneScopeUrl();
    return url.origin === scope.origin && url.pathname.indexOf(scope.pathname) === 0;
}

function abeneResolveShellAsset(value) {
    var raw = String(value || '').trim();
    if (!raw || /^(?:#|data:|blob:|mailto:|javascript:)/i.test(raw)) return null;
    var url;
    try { url = new URL(raw, abeneScopeUrl()); } catch (e) { return null; }
    if (!abeneIsInScope(url)) return null;
    var relative = url.pathname.slice(abeneScopeUrl().pathname.length);
    if (relative !== 'index.html' && relative !== 'manifest.webmanifest' &&
        !/^(?:libs|branding)\//.test(relative)) return null;
    return url;
}

function abeneCollectShellAssets(html) {
    var found = new Map();
    ABENE_CORE_FILES.forEach(function (file) {
        var url = abeneResolveShellAsset(file);
        if (url) found.set(url.href, url);
    });

    var patterns = [/(?:src|href)\s*=\s*["']([^"']+)["']/gi,
        /["'`]((?:\.\/)?(?:libs|branding)\/[^"'`\s<>]+)["'`]/gi];
    patterns.forEach(function (pattern) {
        var match;
        while ((match = pattern.exec(html))) {
            var url = abeneResolveShellAsset(match[1]);
            if (url) found.set(url.href, url);
        }
    });
    return Array.from(found.values());
}

async function abeneInstallShell() {
    var scope = abeneScopeUrl();
    var indexUrl = new URL('index.html', scope);
    var response = await fetch(indexUrl.href, { cache: 'reload' });
    if (!response.ok) throw new Error('ABENE index could not be cached (' + response.status + ').');

    var html = await response.clone().text();
    var cache = await caches.open(ABENE_CACHE_NAME);
    await cache.put(indexUrl.href, response.clone());

    var assets = abeneCollectShellAssets(html).filter(function (url) { return url.href !== indexUrl.href; });
    var failures = [];
    await Promise.all(assets.map(async function (url) {
        try {
            var asset = await fetch(url.href, { cache: 'reload' });
            if (!asset.ok) throw new Error('HTTP ' + asset.status);
            await cache.put(url.href, asset);
        } catch (error) {
            failures.push({ url: url.href, error: error });
        }
    }));

    var missingScripts = failures.filter(function (failure) { return /\.m?js(?:\?|$)/i.test(failure.url); });
    if (missingScripts.length) {
        throw new Error('ABENE offline setup could not cache ' + missingScripts.length + ' local script(s).');
    }
}

self.addEventListener('install', function (event) {
    event.waitUntil(abeneInstallShell());
});

self.addEventListener('activate', function (event) {
    event.waitUntil(self.clients.claim());
});

function abeneIsShellAsset(url) {
    if (!abeneIsInScope(url)) return false;
    var relative = url.pathname.slice(abeneScopeUrl().pathname.length);
    return relative === 'index.html' || relative === 'manifest.webmanifest' ||
        /^(?:libs|branding)\/.+\.(?:m?js|css|svg|png|jpe?g|webp|gif|ico|woff2?|webmanifest)$/i.test(relative);
}

self.addEventListener('fetch', function (event) {
    var request = event.request;
    if (request.method !== 'GET') return;

    var url;
    try { url = new URL(request.url); } catch (e) { return; }
    if (!abeneIsInScope(url)) return;

    if (request.mode === 'navigate') {
        event.respondWith((async function () {
            var cache = await caches.open(ABENE_CACHE_NAME);
            var indexUrl = new URL('index.html', abeneScopeUrl());
            try {
                var online = await fetch(request);
                if (online.ok) {
                    await cache.put(request, online.clone());
                    await cache.put(indexUrl.href, online.clone());
                }
                return online;
            } catch (error) {
                return (await cache.match(request)) || (await cache.match(indexUrl.href)) ||
                    new Response('ABENE is not yet available offline. Open it once while connected to the internet.', {
                        status: 503,
                        headers: { 'Content-Type': 'text/plain; charset=utf-8' }
                    });
            }
        })());
        return;
    }

    if (!abeneIsShellAsset(url)) return;
    event.respondWith((async function () {
        var cache = await caches.open(ABENE_CACHE_NAME);
        try {
            var online = await fetch(request);
            if (online.ok) {
                await cache.put(request, online.clone());
                return online;
            }
            return (await cache.match(request)) || online;
        } catch (error) {
            var cached = await cache.match(request);
            if (cached) return cached;
            return new Response('ABENE app file is not available offline.', {
                status: 504,
                headers: { 'Content-Type': 'text/plain; charset=utf-8' }
            });
        }
    })());
});
