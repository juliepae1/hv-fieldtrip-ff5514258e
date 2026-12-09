// SEOUL TOP 100 places (ROMI CONTENT INTEGRATION, 2026.12.07). Part 01 = 20 restaurants + 20 cafés by GEMINI.
// The original file is read as is. Classification (area, food type, café type) comes from place_tags.json (CLO draft).
// Every place stays PENDING until ANTI checks links and hours; photos are never shown until rights are confirmed.
import { mapLinks } from './maps.mjs';

export const PLACES_PATHS = ['country-packs/kr/places/seoul_top_100_part_01.json'];
export const PLACE_TAGS_PATH = 'country-packs/kr/places/place_tags.json';
export const KIND = { FOOD: 'food', CAFE: 'cafe' };

// "Jongno-gu (Bukchon)" → "Jongno-gu"
export const areaKey = (district = '') => String(district).split('(')[0].trim();
export const neighborhood = (district = '') => (String(district).match(/\(([^)]*)\)/)?.[1] ?? '').trim();

// GEMINI's map links search the name plus a neighborhood ("서촌 안덕") so short names find the right place.
// Reuse that search text with the existing map function; fall back to the Korean name.
export function mapQueryOf(item) {
  const links = item.map_links ?? {};
  const decode = (url, re) => { try { const m = String(url ?? '').match(re); return m ? decodeURIComponent(m[1]).trim() : null; } catch { return null; } };
  return decode(links.naver_map, /^https:\/\/map\.naver\.com\/p\/search\/([^?#]+)/)
    ?? decode(links.kakao_map, /^https:\/\/map\.kakao\.com\/\?q=([^&#]+)/)
    ?? item.name_ko ?? item.name_en ?? '';
}

// "18,000 - 37,000" → "18,000~37,000원" / "KRW 18,000–37,000" (numbers unchanged)
export function costText(raw, lang) {
  if (!raw) return null;
  const parts = String(raw).split(/\s*-\s*/).map((s) => s.trim()).filter(Boolean);
  if (!parts.length) return null;
  return lang === 'ko' ? `${parts.join('~')}원` : `KRW ${parts.join('–')}`;
}

export function normalizePlace(item, tags = {}, edits = {}) {
  const e = edits?.[item.place_id] ?? {};
  const kind = item.category === 'BEAUTIFUL_CAFE' ? KIND.CAFE : KIND.FOOD;
  return {
    id: item.place_id,
    kind,
    name: { ko: item.name_ko ?? null, en: item.name_en ?? null },
    area: areaKey(item.district),
    neighborhood: neighborhood(item.district),
    types: tags.places?.[item.place_id] ?? [],
    tagline: { ko: item.tagline_ko ?? null, en: item.tagline_en ?? null },
    whyVisit: item.why_visit ?? null,
    // Edited KO/EN text (editorial.json places); falls back to the original English.
    why: { ko: e.why?.ko ?? null, en: e.why?.en ?? item.why_visit ?? null },
    signatureText: { ko: e.signature?.ko ?? null, en: e.signature?.en ?? null },
    nearbyText: { ko: e.nearby?.ko ?? null, en: e.nearby?.en ?? null },
    signature: Array.isArray(item.signature_items) ? item.signature_items : [],
    cost: item.estimated_cost_krw ?? null,
    hours: item.hours_and_closed ?? null,
    bestTime: item.recommended_time ?? null,
    subway: item.nearest_subway ?? null,
    solo: typeof item.solo_friendly === 'boolean' ? item.solo_friendly : null,
    foreignerTips: item.foreigner_convenience ?? null,
    nearby: Array.isArray(item.nearby_places) ? item.nearby_places : [],
    addressKo: item.address_ko ?? null,
    mapQuery: mapQueryOf(item),
    source: item.source_info ?? null,
    // Nothing here is team-checked yet: any status other than an explicit team VERIFIED is shown as PENDING.
    pending: String(item.verification_status ?? '').toUpperCase() !== 'VERIFIED',
    statusRaw: item.verification_status ?? null,
    photoAllowed: false, // photo_rights is PENDING for every place; no photo is shown until rights are confirmed
  };
}

export function loadPlacesFrom(files, tags, edits = {}) {
  return files.flatMap((file) => (Array.isArray(file?.items) ? file.items : []))
    .filter((item) => item?.place_id && item.official_menu_target === 'Food & Café')
    .map((item) => normalizePlace(item, tags, edits));
}

export function filterPlaces(places, { kind = 'all', area = 'all', type = 'all' } = {}) {
  return places.filter((p) => (kind === 'all' || p.kind === kind)
    && (area === 'all' || p.area === area)
    && (type === 'all' || p.types.includes(type)));
}

// Existing HELLO VOYAGER map function: Korean search on NAVER Map and KakaoMap, Google Maps search.
export const placeMapLinks = (place) => mapLinks({ name: { ko: place.mapQuery || place.name.ko || place.name.en } });
