// WHERE TO STAY IN SEOUL (ROMI MISSION 04 IMPLEMENTATION ORDER, JULIE card design, 2026.12.08) for the Stay menu.
// The original MISSION_04 file is read as is (hash-locked). Card wording (Korean first, then English) lives in
// editorial.json stay_areas. Neighborhood and hotel IDs must exist in the original; names come from the original.
// Not shown: prices (always "check by travel dates"), guest reviews, noise / safety / cleanliness claims, airport routes,
// Orakai long-stay features (until checked per room type). Official links come from the original and are turned on only
// when the team marks them verified (link check). Future booking-partner slots stay in the original only.
import { mapLinks } from './maps.mjs';

export const STAY_PATH = 'country-packs/kr/places/mission_04_where_to_stay_in_seoul.json';
export const STAY_ADDITION_PATH = 'country-packs/kr/places/stay_yongsan_addition.json'; // ROMI 6th area; the hash-locked original stays untouched
export const mergeStayOriginals = (original, addition) => ({ ...original, neighborhoods: [...(original?.neighborhoods ?? []), ...(addition?.neighborhoods ?? [])] });

export function officialStayLink(edit, hotel) {
  const url = String(hotel?.official_url ?? '');
  return edit?.official?.verified === true && /^https:\/\//.test(url) ? url : null;
}

export function loadStayAreas(original, edits) {
  const areas = new Map((original?.neighborhoods ?? []).map((n) => [n.id, n]));
  return (edits?.items ?? []).filter((e) => areas.has(e?.id)).map((e) => {
    const n = areas.get(e.id);
    const hotels = new Map((n.hotels ?? []).map((h) => [h.hotel_id, h]));
    return {
      id: n.id,
      name: { ko: n.name_ko, en: n.name_en },
      tagline: e.tagline ?? null,
      intro: e.intro ?? {},
      bestFor: e.best_for ?? null,
      photo: null, // photo rights PENDING for every neighborhood
      pending: true,
      hotels: (e.hotels ?? []).filter((h) => hotels.has(h?.id)).map((h) => {
        const o = hotels.get(h.id);
        return {
          id: o.hotel_id,
          name: { ko: o.name_ko, en: o.name_en },
          line: h.line ?? {},
          note: h.note ?? null,
          mapQuery: o.name_ko,
          official: officialStayLink(h, o),
          affiliate: null, // future booking-partner field only; no contract, no paid API
        };
      }),
    };
  });
}

// Existing HELLO VOYAGER map function: Korean search on NAVER Map and KakaoMap, Google Maps search.
export const hotelMapLinks = (hotel) => mapLinks({ name: { ko: hotel.mapQuery } });
