/* 연둥 님의 비서실 — 서비스워커
   화면·기능은 그대로 두고, 홈 화면 앱으로 열 때 빠르게 뜨고 오프라인에서도 열리게 해 줌.
   - index.html / *.json : 네트워크 우선 → 실패하면 마지막으로 받은 내용
   - 이미지·폰트·아이콘 등 : 캐시 먼저 보여 주고 뒤에서 새로 받아 둠
   디자인 파일(이미지 등)을 바꾼 뒤 바로 반영이 안 되면 아래 VERSION 숫자만 올리면 돼. */
const VERSION = 'v1';
const CACHE = 'secretary-' + VERSION;

const SHELL = [
  './',
  'index.html',
  'manifest.json',
  'duck.png',
  'favicon.ico',
  'fonts/wanted-sans/WantedSansVariable.css',
  'icons/apple-touch-icon.png',
  'icons/favicon-32.png',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'room/room.webp', 'room/room-dusk.webp', 'room/room-night.webp',
  'room/duck-head.webp', 'room/duck-head-dusk.webp', 'room/duck-head-night.webp'
];

self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(CACHE)
      .then(c => Promise.all(SHELL.map(u => c.add(new Request(u, { cache: 'reload' })).catch(() => {}))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k.startsWith('secretary-') && k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// ?t=… 같은 캐시 무효화용 쿼리는 떼고 저장
function keyOf(url){ const u = new URL(url); u.search = ''; return u.href; }

async function networkFirst(req, key){
  const cache = await caches.open(CACHE);
  try{
    const res = await fetch(req);
    if (res && res.ok) cache.put(key, res.clone());
    return res;
  }catch(err){
    const hit = await cache.match(key);
    if (hit) return hit;
    throw err;
  }
}

async function staleWhileRevalidate(req, key, ev){
  const cache = await caches.open(CACHE);
  const hit = await cache.match(key);
  const net = fetch(req).then(res => {
    if (res && res.ok) cache.put(key, res.clone());
    return res;
  }).catch(() => null);
  if (hit){ ev.waitUntil(net); return hit; }
  const res = await net;
  return res || Response.error();
}

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;   // 외부 요청은 손대지 않음
  if (!url.pathname.startsWith(new URL(self.registration.scope).pathname)) return;

  // 페이지 자체
  if (req.mode === 'navigate'){
    e.respondWith(networkFirst(req, keyOf(new URL('index.html', self.registration.scope).href)));
    return;
  }
  // 매일 바뀌는 데이터 (data.json, ledger.json, backup.json 등)
  if (url.pathname.endsWith('.json') && !url.pathname.endsWith('manifest.json')){
    e.respondWith(networkFirst(req, keyOf(req.url)));
    return;
  }
  if (url.pathname.endsWith('.html')){
    e.respondWith(networkFirst(req, keyOf(req.url)));
    return;
  }
  // 이미지·폰트·CSS·아이콘
  e.respondWith(staleWhileRevalidate(req, req.url, e));
});
