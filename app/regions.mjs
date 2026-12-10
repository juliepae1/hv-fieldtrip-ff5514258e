// DISCOVER KOREA regions (ROMI MISSION 08, 2026.12.08). Each region is its own screen (#/region/<id>) built from
// the same content card as Seoul (app/screen.mjs). Adding a region (Jeju, Gangwon, ...) needs only:
//   1. its original copied byte for byte into country-packs/kr/places/ (hash-locked in tests/originals.test.mjs),
//   2. one entry below,
//   3. its wording in editorial.json → regions.<id> (name, line, transport, cards{groups, items}).
// A region with no wording yet is simply not listed. Nothing is invented: card IDs must exist in the region original.
import { loadScreenCards } from './screen.mjs';

export const REGIONS = [
  { id: 'busan', path: 'country-packs/kr/places/mission_08_discover_korea_busan.json' }, // MISSION 08 PART 01
  { id: 'jeju', path: 'country-packs/kr/places/mission_08_discover_korea_jeju.json' },   // MISSION 08 PART 02 (FINAL v1.1.0)
  { id: 'gangwon', path: 'country-packs/kr/places/mission_08_discover_korea_gangwon.json' }, // MISSION 08 PART 03
  // MISSION 09 FIELD TEST CITIES: one original, one region per city (city = cities[].city_id). Pohang and Yangsan first (field test).
  { id: 'pohang', path: 'country-packs/kr/places/mission_09_field_test_cities.json', city: 'POHANG' },
  { id: 'yangsan', path: 'country-packs/kr/places/mission_09_field_test_cities.json', city: 'YANGSAN' },
  { id: 'daejeon', path: 'country-packs/kr/places/mission_09_field_test_cities.json', city: 'DAEJEON' },
  { id: 'daegu', path: 'country-packs/kr/places/mission_09_field_test_cities.json', city: 'DAEGU' },
  { id: 'ulsan', path: 'country-packs/kr/places/mission_09_field_test_cities.json', city: 'ULSAN' },
  // MISSION 10 SOUTH & WEST COAST ROAD: one route screen, 10 stops in route order (IDs kept for THE GREAT KOREA LOOP)
  { id: 'coast_road', path: 'country-packs/kr/places/mission_10_south_west_coast_road.json' },
  // ULLEUNGDO & DOKDO (GEMINI research via ROMI, 2026-12-10): CLO build file with IDs, names and official links only
  { id: 'ulleung', path: 'country-packs/kr/places/ulleung_dokdo_clo_build_20261210.json', loopOnly: true }, // opened from THE GREAT KOREA LOOP island course, no DESTINATIONS card (no licensed 4:3 photo)
  // MISSION 12 THE HEART OF KOREA: inland journey, 8 areas. journey: listed under "two ways to travel", not in the region list.
  { id: 'heart', path: 'country-packs/kr/places/mission_12_the_heart_of_korea.json', journey: true },
];

export const findRegion = (id) => REGIONS.find((r) => r.id === id) ?? null;

// The part of an original a region reads: the whole file, or one city of a multi-city file (MISSION 09).
export function regionSource(region, original) {
  return region?.city ? (original?.cities ?? []).find((c) => c.city_id === region.city) ?? null : original;
}

// Signature foods: wording from editorial, shown only when the ID is a food of the original.
function loadFoods(original, edits) {
  if (!edits?.items?.length) return null;
  const ids = new Set([
    ...(original?.special_guides?.signature_foods ?? original?.signature_foods ?? []),
    ...(original?.regions ?? []).map((r) => r.signature_food).filter(Boolean), // MISSION 10: one food per stop
  ].map((f) => f.id));
  const items = edits.items.filter((f) => ids.has(f.id));
  return items.length ? { title: edits.title, items } : null;
}

export function loadRegion(region, fileOriginal, edits, photos = null) {
  const e = edits?.[region.id];
  const original = regionSource(region, fileOriginal);
  if (!e || !original) return null;
  return {
    id: region.id,
    name: e.name,
    line: e.line ?? null,
    transport: e.transport ?? null, // basic "how to get there from Seoul" lines, no times or fares
    guides: Array.isArray(e.guides) ? e.guides.filter((g) => g?.title && g?.lines) : [], // short travel guides (title + lines)
    foods: loadFoods(original, e.foods),
    groups: loadScreenCards(original, e.cards, photos),
  };
}
