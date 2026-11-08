/*
  Tirik tarix — service worker (B38).

  Vazifasi: sayt telefonga o'rnatilganda (PWA) va internet uzilganda bolaga
  bo'm-bo'sh brauzer xatosi emas, bolalarcha «Internet yo'q» sahifasini
  ko'rsatish; hamda o'zgarmas fayllarni (hashli /_next/static, maskotlar,
  logotip) qayta-qayta yuklamaslik.

  QOIDALAR:
    • API (/api/**, api.tiriktarix.uz) va /uploads/** HECH QACHON keshlanmaydi —
      XP va seriya doim haqiqiy bo'lishi kerak;
    • sahifalar (navigatsiya) — avval tarmoq; tarmoq uzilsa /offline;
    • o'zgarmas fayllar — avval kesh (cache-first).

  VERSION ni qo'lda oshiring: SHELL ro'yxati yoki /offline sahifasi
  o'zgarganda. Eski «tt-*» keshlar activate paytida o'chadi.
*/

const VERSION = "tt-shell-v1";
const ASSETS = "tt-assets-v1";
const NAV_TIMEOUT_MS = 6000;

/** Oflayn qobiq: install paytida oldindan keshlanadi. */
const SHELL = [
  "/offline",
  "/manifest.webmanifest",
  "/logo/tirik-tarix-icon-192.png",
  "/logo/tirik-tarix-emblem-512.png",
  "/mascots/clay-01.svg",
];

/** Cache-first beriladigan o'zgarmas yo'l boshlanmalari. */
const STATIC_PREFIXES = [
  "/_next/static/",
  "/mascots/",
  "/logo/",
  "/portretlar/",
  "/map3d/",
  "/avatar3d/",
  "/film/",
];

/**
 * So'rovni turlarga ajratadi (sof funksiya — sinovda tekshiriladi).
 *   "network"    — aralashmaymiz (API, yuklamalar, begona domen, boshqa fayllar);
 *   "navigate"   — sahifa ochilishi: tarmoq, uzilsa /offline;
 *   "cache-first" — o'zgarmas fayl.
 * `origin` berilmasa — self.location.origin; u ham yo'q bo'lsa (sinov) —
 * nisbiy yo'llar o'z domenimiz hisoblanadi.
 */
function classify(url, mode, origin) {
  const base =
    origin ||
    (self.location && self.location.origin) ||
    "https://tiriktarix.local";
  let u;
  try {
    u = new URL(url, base);
  } catch (e) {
    return "network";
  }
  // Begona domen (jumladan api.tiriktarix.uz) — tegmaymiz
  if (u.origin !== new URL(base).origin) return "network";
  const path = u.pathname;
  if (path.startsWith("/api/") || path.startsWith("/uploads/")) return "network";
  if (mode === "navigate") return "navigate";
  for (const p of STATIC_PREFIXES) {
    if (path.startsWith(p)) return "cache-first";
  }
  return "network";
}
self.__ttClassify = classify;

/** /offline sahifasi va uning CSS'i havola qilgan hashli fayllarni oldindan keshlaydi (best-effort). */
async function precacheOfflineAssets() {
  try {
    const shell = await caches.open(VERSION);
    const res = await shell.match("/offline");
    if (!res) return;
    const html = await res.clone().text();
    const found = new Set(html.match(/\/_next\/static\/[^"'\s\\)]+/g) || []);
    const assets = await caches.open(ASSETS);
    const fetchAndPut = async (path) => {
      const r = await fetch(path);
      if (r && r.status === 200) await assets.put(path, r.clone());
      return r;
    };
    const styles = [];
    await Promise.all(
      [...found].map(async (path) => {
        try {
          const r = await fetchAndPut(path);
          if (r && path.endsWith(".css")) styles.push(await r.text());
        } catch (e) {
          // bitta fayl kelmasa — qolganlari baribir keshlanadi
        }
      }),
    );
    // CSS ichidagi shriftlar: url(/_next/static/media/…)
    const fonts = new Set();
    for (const css of styles) {
      for (const m of css.match(/\/_next\/static\/[^"'\s\\)]+/g) || []) fonts.add(m);
    }
    await Promise.all(
      [...fonts].filter((p) => !found.has(p)).map((p) => fetchAndPut(p).catch(() => undefined)),
    );
  } catch (e) {
    // oflayn qobiq asosiy qismi (addAll) allaqachon keshda
  }
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(VERSION)
      .then((cache) => cache.addAll(SHELL))
      .then(() => precacheOfflineAssets())
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      // Eski qobiq keshlari o'chadi; assets keshi (hashli fayllar) saqlanadi
      .then((keys) =>
        Promise.all(
          keys
            .filter((k) => k.startsWith("tt-shell-") && k !== VERSION)
            .map((k) => caches.delete(k)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

/** Kesh-birinchi: bor bo'lsa shuni, yo'qsa tarmoqdan olib keshlaydi. */
async function cacheFirst(request) {
  const cache = await caches.open(ASSETS);
  const hit = await cache.match(request);
  if (hit) return hit;
  const res = await fetch(request);
  // Faqat to'liq muvaffaqiyatli o'z-domen javobi keshlanadi
  if (res && res.status === 200 && res.type === "basic") {
    cache.put(request, res.clone());
  }
  return res;
}

/** Offline sahifa: qobiq keshidan. */
async function offlineFallback() {
  const hit = await caches.match("/offline");
  return hit || Response.error();
}

/**
 * Sahifa ochilishi: avval tarmoq. Tarmoq xato bersa — /offline.
 * 6 soniyada javob kelmasa va brauzer o'zi ham «oflayn» desa — /offline;
 * «onlayn» bo'lsa (sust 2G) kutishda davom etamiz: sust internetdagi bolaga
 * yolg'on «Internet yo'q» ko'rsatmaymiz.
 */
async function navigate(request) {
  const network = fetch(request);
  const timeout = new Promise((resolve) => setTimeout(() => resolve(null), NAV_TIMEOUT_MS));
  try {
    const first = await Promise.race([network, timeout]);
    if (first) return first;
    if (self.navigator && self.navigator.onLine === false) return offlineFallback();
    return await network;
  } catch (e) {
    const cached = await caches.match(request);
    return cached || offlineFallback();
  }
}

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;
  const kind = classify(request.url, request.mode, self.location.origin);
  if (kind === "cache-first") {
    event.respondWith(cacheFirst(request));
  } else if (kind === "navigate") {
    event.respondWith(navigate(request));
  }
  // "network" — respondWith chaqirilmaydi: brauzer o'zi, aralashuvsiz
});

self.addEventListener("message", (event) => {
  if (event.data && event.data.type === "SKIP_WAITING") self.skipWaiting();
});
