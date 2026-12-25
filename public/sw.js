// 어린이 놀이터 — 인터넷이 없어도 열리도록 저장해 두는 서비스 워커
const CACHE='play-v30';
// 'voice-'로 시작하는 저장소는 AI 목소리 파일(약 130MB)이라 새 판이 나와도 지우지 않는다
const CORE = ['/', '/crossword', '/memory', '/dots', '/books', '/books/books.js', '/books/reader.js', '/draw', '/draw/three.min.js', '/draw/videofix.js', '/draw/voice/tw.js', '/draw/voice/ort.wasm.min.js', '/draw/voice/ort-wasm-simd-threaded.mjs', '/draw/demo-princess.jpg', '/draw/demo-soccer.jpg', '/wordchain', '/wordchain/words.txt', '/wordchain/mean.txt', '/wordchain/hand.bin', '/manifest.webmanifest', '/icons/icon-192.png', '/icons/icon-512.png'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE.map(u => new Request(u, {cache: 'no-cache'})))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE && !k.startsWith('voice-')).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // 게임 화면: 인터넷이 되면 최신판, 안 되면 저장본
  if (req.mode === 'navigate') {
    e.respondWith(fetch(new Request(req, {cache: 'no-cache'})).then(r => { const copy = r.clone(); caches.open(CACHE).then(c => c.put(req, copy)); return r; })
      .catch(() => caches.match(req).then(r => r || caches.match(url.pathname.replace(/\/$/, '') || '/')).then(r => r || caches.match('/'))));
    return;
  }
  // 글꼴·아이콘·소리 파일: 저장본 먼저, 없으면 받아서 저장
  const ok = url.origin === location.origin || url.hostname.endsWith('gstatic.com') || url.hostname.endsWith('googleapis.com');
  if (!ok) return;
  e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(r => {
    if (r.ok || r.type === 'opaque') { const copy = r.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
    return r;
  })));
});
