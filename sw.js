/* Coffee Corner — Service Worker (إشعارات خلفية عبر Firebase Cloud Messaging)
   ضعه بجانب ملف الموقع (نفس المجلد) واستبدل sw.js القديم. */
importScripts('https://www.gstatic.com/firebasejs/10.14.1/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/10.14.1/firebase-messaging-compat.js');

firebase.initializeApp({
    apiKey: "AIzaSyCPGI8XX2v5naRLK2QSQJcw6fB0Nsmbl8M",
    authDomain: "coffee-corner-121.firebaseapp.com",
    projectId: "coffee-corner-121",
    storageBucket: "coffee-corner-121.firebasestorage.app",
    messagingSenderId: "550349405177",
    appId: "1:550349405177:web:468a9248c6c6be9f46db28"
});
const messaging = firebase.messaging();

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));

const S = v => (v === undefined || v === null) ? '' : String(v);

/* رسالة بيانات فقط من Cloud Functions: نعرضها هنا لنتحكم بالشكل */
messaging.onBackgroundMessage(payload => {
    const d = payload.data || {};
    const sticky = d.sticky === '1';
    return self.registration.showNotification(S(d.title) || 'كافيه كورنر', {
        body: S(d.body),
        tag: S(d.tag) || ('cc-' + Date.now()),
        renotify: true,
        dir: 'rtl',
        lang: 'ar',
        requireInteraction: sticky,
        vibrate: sticky ? [300, 120, 300, 120, 300] : [120, 60, 120],
        timestamp: Number(d.ts) || Date.now(),
        data: { go: S(d.go), portal: S(d.portal), base: S(d.base), map: S(d.map) }
    });
});

function targetUrl(d) {
    let u;
    try {
        const b = d.base ? new URL(d.base) : null;
        u = (b && b.origin === self.location.origin) ? b : new URL(self.registration.scope);
    } catch (x) { u = new URL(self.registration.scope); }
    u.search = ''; u.hash = '';
    if (d.portal) {
        u.searchParams.set('portal', d.portal);
        u.hash = d.portal === 'kafarsum' ? 'branch-kafarsum' : d.portal === 'sama' ? 'branch-sama' : d.portal;
    } else if (d.go) {
        u.searchParams.set('go', d.go);
    }
    return u.href;
}

self.addEventListener('notificationclick', event => {
    event.notification.close();
    const d = event.notification.data || {};
    if (event.action === 'map' && d.map && /^https:\/\//.test(d.map)) {
        event.waitUntil(self.clients.openWindow(d.map));
        return;
    }
    if (event.action === 'order') d.go = 'screen-home';
    event.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => {
        for (const c of list) {
            if (!c.url.startsWith(self.registration.scope)) continue;
            const isPortal = /[?&]portal=/.test(c.url);
            if (d.portal ? c.url.indexOf('portal=' + d.portal) >= 0 : !isPortal) {
                if (!d.portal && d.go) c.postMessage({ type: 'cc-go', go: d.go });
                return c.focus();
            }
        }
        return self.clients.openWindow(targetUrl(d));
    }));
});
