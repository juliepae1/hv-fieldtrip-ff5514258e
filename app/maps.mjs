// HELLO VOYAGER map links (MAP INTEGRATION UPDATE, 2026.12.07).
// Free public web links only: no API keys, no paid APIs, no embedded maps, nothing copied from map services.
// Google Maps photos and reviews are opened on Google Maps itself (place link), never scraped or stored here.
//
// linkFormat: 'OFFICIAL_DOC'       — the URL format is published by the provider
//             'PENDING_LIVE_CHECK' — commonly used web format, not yet confirmed on a real device (BOSS P7 test)
// To add a country: add its providers to MAP_PROVIDERS (if new) and one line to COUNTRY_MAPS.

const enc = encodeURIComponent;

export const MAP_PROVIDERS = {
  naver: {
    id: 'naver',
    name: { en: 'NAVER Map', ko: '네이버 지도' },
    role: { en: 'Best for walking, transit and driving directions in Korea', ko: '한국 길찾기(도보·대중교통·자동차)에 추천' },
    home: 'https://map.naver.com',
    search: (q) => `https://map.naver.com/p/search/${enc(q)}`,
    linkFormat: 'PENDING_LIVE_CHECK',
  },
  kakao: {
    id: 'kakao',
    name: { en: 'KakaoMap', ko: '카카오맵' },
    role: { en: 'Local Korean map and directions', ko: '한국 지역 지도와 길찾기' },
    home: 'https://map.kakao.com',
    search: (q) => `https://map.kakao.com/?q=${enc(q)}`,
    linkFormat: 'PENDING_LIVE_CHECK',
  },
  google: {
    id: 'google',
    name: { en: 'Google Maps', ko: '구글 지도' },
    role: { en: 'Photos and reviews (walking and driving directions in Korea are limited)', ko: '사진과 리뷰 확인 (한국에서는 도보·자동차 길찾기가 제한됨)' },
    home: 'https://www.google.com/maps',
    // Maps URLs: https://developers.google.com/maps/documentation/urls/get-started (no API key needed)
    search: (q) => `https://www.google.com/maps/search/?api=1&query=${enc(q)}`,
    place: (q, placeId) => `https://www.google.com/maps/search/?api=1&query=${enc(q)}&query_place_id=${enc(placeId)}`,
    coords: (lat, lng) => `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`,
    linkFormat: 'OFFICIAL_DOC',
  },
};

// Order shown to travelers per country. Korea: local maps first (Google walking/driving directions are limited in Korea).
export const COUNTRY_MAPS = {
  kr: ['naver', 'kakao', 'google'],
};

/**
 * A place from any HELLO VOYAGER screen (attraction, stay, restaurant, café, station, hospital...).
 * @typedef {{ name?: {en?: string, ko?: string}, address_ko?: string, address_en?: string,
 *             lat?: number, lng?: number, google_place_id?: string }} Place
 * Korean maps find places best by Korean name or road address (VOYAGER Tip VT_KR_021).
 */
export function placeQuery(place = {}) {
  return String(place.address_ko || place.name?.ko || place.name?.en || place.address_en || '').trim();
}

export function providersFor(country = 'kr') {
  return (COUNTRY_MAPS[country] ?? Object.keys(MAP_PROVIDERS)).map((id) => MAP_PROVIDERS[id]).filter(Boolean);
}

// One link per map service for a place or a typed search. Empty query → the service's home page.
export function mapLinks(placeOrQuery, country = 'kr') {
  const place = typeof placeOrQuery === 'string' ? { name: { ko: placeOrQuery } } : (placeOrQuery ?? {});
  const q = placeQuery(place);
  const hasCoords = Number.isFinite(place.lat) && Number.isFinite(place.lng);
  return providersFor(country).map((p) => {
    let url = p.home;
    if (p.id === 'google' && place.google_place_id && q) url = p.place(q, place.google_place_id); // opens the place with its Google photos and reviews
    else if (q) url = p.search(q);
    else if (hasCoords && p.coords) url = p.coords(place.lat, place.lng);
    return { provider: p.id, name: p.name, role: p.role, url, linkFormat: q ? p.linkFormat : 'OFFICIAL_HOME' };
  });
}

// Quick searches per screen (labels in each language; the query stays Korean for Korean maps).
export const MAP_QUICK = {
  maps: ['incheonAirport', 'seoulStation', 'myeongdong', 'hongdae', 'busanStation', 'attraction', 'restaurant', 'cafe', 'subway', 'pharmacy', 'hospital'],
  explore: ['attraction', 'museum', 'observatory'],
  stay: ['hotel', 'guesthouse', 'convenience'],
  food_cafe: ['restaurant', 'cafe', 'vegan'],
  transport: ['subway', 'trainStation', 'busTerminal'],
  daily_life: ['convenience', 'atm', 'pharmacy'],
  help_sos: ['pharmacy', 'emergencyRoom', 'police'],
};
export const QUICK_PLACES = {
  incheonAirport: { query: '인천공항', label: { en: 'Incheon Airport', ko: '인천공항' } },
  seoulStation: { query: '서울역', label: { en: 'Seoul Station', ko: '서울역' } },
  myeongdong: { query: '명동', label: { en: 'Myeongdong', ko: '명동' } },
  hongdae: { query: '홍대입구역', label: { en: 'Hongik Univ. Station', ko: '홍대입구역' } },
  busanStation: { query: '부산역', label: { en: 'Busan Station', ko: '부산역' } },
  attraction: { query: '관광지', label: { en: 'Attractions', ko: '관광지' } },
  museum: { query: '박물관', label: { en: 'Museums', ko: '박물관' } },
  observatory: { query: '전망대', label: { en: 'Viewpoints', ko: '전망대' } },
  hotel: { query: '호텔', label: { en: 'Hotels', ko: '호텔' } },
  guesthouse: { query: '게스트하우스', label: { en: 'Guesthouses', ko: '게스트하우스' } },
  restaurant: { query: '맛집', label: { en: 'Restaurants', ko: '맛집' } },
  cafe: { query: '카페', label: { en: 'Cafés', ko: '카페' } },
  vegan: { query: '비건 식당', label: { en: 'Vegan food', ko: '비건 식당' } },
  subway: { query: '지하철역', label: { en: 'Subway stations', ko: '지하철역' } },
  trainStation: { query: '기차역', label: { en: 'Train stations', ko: '기차역' } },
  busTerminal: { query: '버스터미널', label: { en: 'Bus terminals', ko: '버스터미널' } },
  convenience: { query: '편의점', label: { en: 'Convenience stores', ko: '편의점' } },
  atm: { query: 'ATM', label: { en: 'ATMs', ko: 'ATM' } },
  pharmacy: { query: '약국', label: { en: 'Pharmacies', ko: '약국' } },
  hospital: { query: '병원', label: { en: 'Hospitals', ko: '병원' } },
  emergencyRoom: { query: '응급실', label: { en: 'Emergency rooms', ko: '응급실' } },
  police: { query: '경찰서', label: { en: 'Police stations', ko: '경찰서' } },
};
