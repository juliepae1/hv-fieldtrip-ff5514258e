// HELLO VOYAGER offline cache (P6). Classic service worker script; .mjs only so the local server sends a JS MIME type.
// Same-origin files: network first, cache fallback (fresh when online, still works offline).
// Fonts (Google Fonts, jsDelivr): cached after the first online visit. Nothing is sent anywhere; this only stores copies.
const CACHE = 'hv-kr-v105'; // v105: share button on the main screen (Share App / QR Code / Copy Link, go.blueoceank.com); // v104: final polish (ROMI × GEMINI): LOOP chips without numbers, phone card heights, no empty photo box, EN search text, limousine name, e-Arrival 3 days; // v103: Ulleungdo & Dokdo screen shows both island pictures; // v102: CODY-001~005 wording fixes (Ulleungdo & Dokdo); v101: ROMI final LOOP map, Ulleungdo & Dokdo region; // v100: Ulleungdo & Dokdo island images, no AI wording; v99: Busan tip English; // v91: traveller-facing wording, no PENDING/ANTI on screen; // v90: new app icons (logo mark); // v89: logo mark only; // v88: new logo lockup (option C); // v87: whole app cached for offline; v86: installable web app (manifest + icons); // v85: TIPS hero palace night; // v84: FOOD hero lighter overlay; // v83: FOOD hero sunset restaurant; // v82: EXPLORE grid 3/2/1, journey photos, PHOTO CREDITS area; // v81: ARRIVAL lighter overlay; // v80: ARRIVAL Incheon T2 hero; // v79: ARRIVAL Incheon T2 hero; // v78: STAY area HQ photos; // v77: STAY Yongsan card; // v76: STAY HQ card photos; // v75: TRANSPORT KTX front in view; // v74: TRANSLATION mobile title lowered; // v73: TRANSLATION tourist-info hero; // v72: cherry-free KTX hero; // v71: hero anchors keep subject tops; // v70: TRANSLATION hero framing; // v69: names wrap instead of being cut; // v68: TRANSPORT hero text readability; // v67: Cafes & Desserts photo; // v66: Top Picks intro text; // v65: N Seoul Tower photo (BOSS); // v64: Christmas COEX + Lotte (Seoul picks, Winter); // v63: Han River + Lotte World Tower cards; // v62: ROMI 23 AI images + Mokpo photo; // v61: 4 Commons photos (STAY x3, Damyang); // v60: DAILY UNIQLO card; // v59: FESTIVALS 4:3 highlights, FOOD cards 4:3; // v58: sub-menu cards on the Gyeongju template, reused photos; // v57: FOOD NAVER Place; // v56: STAY Compare const CACHE = 'hv-kr-v55'; Book; // v55: T-money practical tip; // v54: e-Arrival Card safety line; // v53: no AI notices on screen (BOSS); // v52: TRANSPORT title up, equal cards, names not cut; // v51: region pages on the Gyeongju template; // v50: TRANSPORT KTX AI top image + common design standard; // v49: TRANSPORT ROMI AI card images; // v48: TRANSPORT layout matched to ROMI design; // v47: STAY ROMI AI card images; // v46: STAY sizes matched to ROMI design; // v45: LOOP uses the ROMI final design image; // v44: FESTIVALS & EVENTS design; // v43: TRAVEL TIPS design; // v42: DAILY ESSENTIALS design (+ BETA AI reference image); v41: ink colour for kept panels on navy screens; v40: TRANSLATION design; v39: FOOD & CAFÉS design; v38: TRANSPORT design (modes, routes, tiles); v37: STAY design (4 stay types, filter chips); v36: THE GREAT KOREA LOOP map (real coastline, gold loop); v35: DESTINATIONS to the ROMI design (Busan hero, 4:3 cards, PC 4 columns); v34: ROMI REVIEW 01 (back button, UNESCO marks); v33: GYEONGJU city screen to the ROMI nationwide card guide (4:3 photo cards, View map, heart); v32: EXPLORE KOREA home; v31: GYEONGJU city screen, arrival full-width hero; v30: ARRIVAL IN KOREA design; v29: GLOBAL design (English headlines, no PENDING on screen); v28: Explore photo cards (covers); v27: PHOTO PROJECT (photos.json precached; photos cached when first viewed)
const PRECACHE = [
  './',
  './index.html',
  './manifest.webmanifest',
  './assets/icons/icon-192.png',
  './assets/icons/icon-512.png',
  './assets/icons/apple-touch-icon.png',
  './app/styles.css',
  './assets/seoul-welcome-1600.webp',
  './assets/seoul-explore-1600.webp', // EXPLORE KOREA background (2026.12.08)
  './assets/korea-hero-1600.webp',
  './assets/korea-hero-960.webp',
  './assets/illust/food-waitlist.svg',
  './assets/illust/food-solo.svg',
  './assets/illust/food-order.svg',
  './assets/illust/food-pay.svg',
  './assets/illust/food-allergy.svg',
  './assets/illust/food-cafe.svg',
  './assets/illust/food-delivery.svg',
  './app/main.mjs',
  './app/menu-map.mjs',
  './app/icons.mjs',
  './app/trip-plan.mjs',
  './app/tips.mjs',
  './app/maps.mjs',
  './app/i18n.mjs',
  './ui-text/en.json',
  './ui-text/ko.json',
  './app/editorial.mjs',
  './country-packs/kr/editorial.json',
  './country-packs/kr/photos.json',
  './adapters/browser-json-reader.mjs',
  './core/country-pack.mjs',
  './core/language.mjs',
  './core/json-reader.mjs',
  './country-packs/countries.index.json',
  './country-packs/kr/manifest.json',
  './country-packs/kr/services.json',
  './country-packs/kr/menus.json',
  './country-packs/kr/before_you_go.json',
  './country-packs/kr/first_24_hours.json',
  './country-packs/kr/show_cards.json',
  './country-packs/kr/safety.json',
  './country-packs/kr/voyager_tips.gemini.json',
  './country-packs/kr/places/seoul_top_100_part_01.json',
  './country-packs/kr/places/place_tags.json',
  './app/places.mjs',
  './app/screen.mjs',
  './country-packs/kr/places/from_screen_to_real_life_mission_02.json',
  './country-packs/kr/places/mission_03_experience_korea_like_a_local.json',
  './app/stay.mjs',
  './country-packs/kr/places/mission_04_where_to_stay_in_seoul.json',
  './country-packs/kr/places/mission_01_seoul_through_foreign_eyes.json',
  './country-packs/kr/places/mission_05_k_shopping.json',
  './country-packs/kr/places/mission_06_four_seasons.json',
  './country-packs/kr/places/mission_07_seoul_top_picks.json',
  './app/regions.mjs',
  './country-packs/kr/places/mission_08_discover_korea_busan.json',
  './country-packs/kr/places/mission_08_discover_korea_jeju.json',
  './country-packs/kr/places/mission_08_discover_korea_gangwon.json',
  './country-packs/kr/places/mission_09_field_test_cities.json',
  './country-packs/kr/places/mission_10_south_west_coast_road.json',
  './country-packs/kr/places/mission_12_the_heart_of_korea.json',
  './app/loop.mjs',
  './app/korea-map.mjs', // THE GREAT KOREA LOOP map (2026.12.09)
  './country-packs/kr/places/mission_11_the_great_korea_loop.json',
  './country-packs/kr/i18n/ko.json',
  './language-packs/en.json',
  './language-packs/ko.json',
];
const FONT_HOSTS = ['fonts.googleapis.com', 'fonts.gstatic.com', 'cdn.jsdelivr.net'];

// Keeps every photo and data file on the phone after the first online visit (BOSS 2026-12-09, field trip). Errors never block the install.
async function precacheEverything(cache) {
  try {
    const list = await (await fetch('./precache-all.json', { cache: 'no-store' })).json();
    for (let i = 0; i < list.length; i += 8) {
      await Promise.all(list.slice(i, i + 8).map((url) => cache.match(url).then((hit) => hit || cache.add(url)).catch(() => {})));
    }
  } catch { /* offline or list missing: the visited-page cache still works */ }
}

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(PRECACHE).then(() => precacheEverything(cache))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((key) => key.startsWith('hv-') && key !== CACHE).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  );
});

async function networkFirst(request) {
  const cache = await caches.open(CACHE);
  try {
    const response = await fetch(request);
    if (response.ok) cache.put(request, response.clone());
    return response;
  } catch {
    const cached = await cache.match(request, { ignoreSearch: true });
    if (cached) return cached;
    if (request.mode === 'navigate') return (await cache.match('./index.html')) ?? Response.error();
    return Response.error();
  }
}

async function cacheFirst(request) {
  const cache = await caches.open(CACHE);
  const cached = await cache.match(request);
  if (cached) return cached;
  const response = await fetch(request);
  if (response.ok || response.type === 'opaque') cache.put(request, response.clone());
  return response;
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin === self.location.origin) event.respondWith(networkFirst(request));
  else if (FONT_HOSTS.includes(url.hostname)) event.respondWith(cacheFirst(request));
  // Official service links (government sites etc.) are opened in a new tab and are never cached.
});
