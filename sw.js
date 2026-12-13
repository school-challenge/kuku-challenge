// 九九チャレンジ サービスワーカー
// アプリを更新したら、下の VERSION を画面の版数(index.html のフッター)と同じ値に上げてください。
const VERSION = "0.18";
const CACHE = "kuku-cache-v" + VERSION;
const FILES = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/icon-maskable-512.png",
  "./icons/apple-touch-icon.png"
];

// インストール時に全ファイルを保存
self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});

// 古いバージョンの保存分を削除
self.addEventListener("activate", e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k.startsWith("kuku-cache-") && k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// 通信できるときは最新版を取得して保存、できないとき(オフライン)は保存分を使う
// 通信が遅いとき(3秒以上)も保存分ですぐ起動する
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET") return;
  const fromCache = () => caches.match(e.request, { ignoreSearch: true }).then(r => r || caches.match("./index.html"));
  const net = fetch(e.request).then(res => {
    if (res.ok && new URL(e.request.url).origin === location.origin) {
      const copy = res.clone();
      caches.open(CACHE).then(c => c.put(e.request, copy));
    }
    return res;
  });
  const slow = new Promise(resolve => setTimeout(resolve, 3000)).then(fromCache).then(r => r || net);
  e.respondWith(Promise.race([net.catch(fromCache), slow]));
});
