/* Lets the installed app open without a connection. Pages, styles and scripts
   come from the network first, so a new version shows straight away. Photos,
   fonts and libraries rarely change, so they come from the saved copy first. */
const CACHE = "aj-iron-gym-1";
const FILES = [
  "index.html", "programs.html", "classes.html", "membership.html", "checkout.html", "account.html", "the-gym.html",
  "gym.css", "uiverse.css", "favicon.svg", "manifest.webmanifest",
  "js/theme.js", "js/gym.js", "js/app.js", "js/motion.js", "js/home.js", "js/barbell.js", "js/classes.js", "js/membership.js",
  "js/checkout.js", "js/account.js", "js/the-gym.js", "vendor/lenis.min.js", "vendor/three.min.js",
  "fonts/sofia-sans-latin-wght-normal.woff2", "fonts/sofia-sans-extra-condensed-latin-wght-normal.woff2", "icons/icon-192.png",
];

addEventListener("install", e => {
  skipWaiting();
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)));
});
addEventListener("activate", e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith("aj-iron-gym-") && k !== CACHE).map(k => caches.delete(k))))
    .then(() => clients.claim()));
});

const save = (request, response) => {
  if (response.ok) {
    const copy = response.clone();
    caches.open(CACHE).then(c => c.put(request, copy));
  }
  return response;
};
addEventListener("fetch", e => {
  const { request } = e;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== location.origin) return;
  if (/\/(images|fonts|vendor|icons)\//.test(url.pathname)) {
    e.respondWith(caches.match(request).then(hit => hit || fetch(request).then(r => save(request, r))));
    return;
  }
  /* One saved copy per page, whatever follows the question mark. */
  const page = url.origin + url.pathname;
  e.respondWith(fetch(request).then(r => save(page, r)).catch(async () =>
    (await caches.match(page)) || (request.mode === "navigate" && (await caches.match("index.html"))) || Response.error()));
});
