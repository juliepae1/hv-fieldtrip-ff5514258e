// HELLO VOYAGER content cards (JULIE card design, 2026.12.08). One card for every content screen:
//   K-Experience  — MISSION_02 FROM SCREEN TO REAL LIFE + MISSION_03 EXPERIENCE KOREA LIKE A LOCAL (editorial screen_cards)
//   Daily Life    — MISSION_05 K-SHOPPING & K-BEAUTY (editorial shopping_cards)
//   Events & Fest.— MISSION_06 FOUR SEASONS (editorial season_cards)
//   Top Picks     — MISSION_07 SEOUL TOP PICKS, existing IDs only (editorial top_picks)
// The original files are read as is (hash-locked). Card wording (Korean first, then English) lives in editorial.json.
// A card is shown only if its ID is a record in one of the originals (MISSION_01 included as the source of SEOUL_EYE_*),
// so no duplicate record is ever created and a broken link simply leaves its card out.
// PENDING values (prices, hours, dates, payment) are never copied to cards. Official links stay off until verified.
import { mapLinks } from './maps.mjs';

const P = 'country-packs/kr/places/';
export const ORIGINAL_PATHS = {
  m01: `${P}mission_01_seoul_through_foreign_eyes.json`,
  m02: `${P}from_screen_to_real_life_mission_02.json`,
  m03: `${P}mission_03_experience_korea_like_a_local.json`,
  m05: `${P}mission_05_k_shopping.json`,
  m06: `${P}mission_06_four_seasons.json`,
  m07: `${P}mission_07_seoul_top_picks.json`,
};
export const ALL_ORIGINAL_PATHS = Object.values(ORIGINAL_PATHS);
export const SCREEN_PATHS = [ORIGINAL_PATHS.m02, ORIGINAL_PATHS.m03];
export const SCREEN_PATH = SCREEN_PATHS[0];

const asList = (originals) => (Array.isArray(originals) ? originals : [originals]).filter(Boolean);
const seasonItems = (o) => (o.seasons ?? []).flatMap((s) => s.items ?? []);

// Records an original owns (its own places / experiences / season places).
function ownRecords(o) {
  return [
    ...(o.places ?? []),
    ...(o.experiences ?? []),
    ...(o.local_picks ?? []), // JULIE'S LOCAL PICK (MISSION 08 JEJU): own records, shown with a disclosure note
    ...(o.spots ?? []),       // DISCOVER GANGWON (MISSION 08 PART 03)
    ...(o.regions ?? []).flatMap((r) => r.spots ?? []), // SOUTH & WEST COAST ROAD stops (MISSION 10)
    ...seasonItems(o).filter((it) => it.id && it.entry_type !== 'LINKED_EXISTING_PLACE'),
  ].filter((r) => r?.id);
}
// References an original makes to records of other originals.
function linkedRefs(o) {
  return [
    ...(o.linked_existing_places ?? []),
    ...seasonItems(o).filter((it) => it.linked_id),
  ].filter((r) => r?.linked_id);
}

export function ownIds(originals = []) {
  return new Set(asList(originals).flatMap((o) => ownRecords(o).map((r) => r.id)));
}

// IDs a card may use: own records, plus linked IDs (kept for files read without their source mission).
export function originalIds(originals = []) {
  return new Set([...ownIds(originals), ...asList(originals).flatMap((o) => linkedRefs(o).map((r) => r.linked_id))]);
}

// Linked IDs that point at no record in the given originals (should be empty when all missions are loaded).
export function brokenLinks(originals = []) {
  const own = ownIds(originals);
  return asList(originals).flatMap((o) => linkedRefs(o).map((r) => r.linked_id)).filter((id) => !own.has(id));
}

function originalRecord(originals, id) {
  for (const o of asList(originals)) { const hit = ownRecords(o).find((r) => r.id === id); if (hit) return hit; }
  for (const o of asList(originals)) { const hit = linkedRefs(o).find((r) => r.linked_id === id); if (hit) return hit; }
  return null;
}

// A photo is shown only when the card names one AND the original records the license as confirmed.
export function photoAllowed(card, record) {
  const license = String((record?.primary_photo ?? record?.app_display?.primary_photo)?.license_status ?? '').toUpperCase();
  return Boolean(card?.photo) && license === 'VERIFIED';
}

// PHOTO PROJECT (2026.12.08): one place photo per card ID from country-packs/kr/photos.json.
// Shown only when its licence was checked (VERIFIED), allows commercial use and editing, and the credit is complete.
const OPEN_LICENSE = /^(CC0|Public domain|CC BY(-SA)? \d(\.\d)?|KOGL Type 1)$/;
function checkedPhoto(p, fileRe) {
  if (!p || String(p.license_status).toUpperCase() !== 'VERIFIED') return null;
  if (!OPEN_LICENSE.test(p.license ?? '') || p.commercial_use !== true || p.modification !== true) return null;
  if (!fileRe.test(p.file ?? '') || !p.author || !/^https:\/\//.test(p.source_url ?? '')) return null;
  return { src: p.file, credit: { author: p.author, license: p.license, licenseUrl: p.license_url ?? null, sourceUrl: p.source_url } };
}
export const layerPhoto = (id, photos) => checkedPhoto(photos?.items?.[id], /^assets\/photos\/[a-z0-9-]+\.webp$/);
// Cover photo for a region or journey card on the Explore screen (2026.12.08, ROMI/BOSS reference design): same licence rules.
export const coverPhoto = (id, photos) => checkedPhoto(photos?.covers?.[id], /^assets\/photos\/covers\/[a-z0-9_-]+\.webp$/);
// ROMI nationwide design guide (2026.12.09): 4:3 card photos and full-width city heroes, same licence rules.
export const card43Photo = (id, photos) => checkedPhoto(photos?.cards43?.[id], /^assets\/photos\/cards\/[a-z0-9-]+\.webp$/);
export const heroPhoto = (id, photos) => checkedPhoto(photos?.heroes?.[id], /^assets\/photos\/heroes\/[a-z0-9-]+\.webp$/);

// Photo for a card: the original's own verified photo first, otherwise the photo layer.
export function cardPhoto(card, record, photos) {
  if (photoAllowed(card, record)) return { src: card.photo, credit: null };
  return layerPhoto(card?.id, photos);
}

// Official / booking link: the URL comes from the original (links never live in editorial.json);
// it is turned on only when the team marks it verified and it is https.
export function officialLink(card, record) {
  const url = String(record?.app_display?.official_url ?? record?.practical_info?.official_url ?? '');
  return card?.official?.verified === true && /^https:\/\//.test(url) ? url : null;
}

// Several official links on one card (MISSION 08 GANGWON: one per place of a two-place card).
// Each entry names a source of the original's official_sources by its exact name; only checked https links turn on.
export function officialLinks(card, record) {
  const list = Array.isArray(card?.officials) ? card.officials : [];
  return list.filter((o) => o?.verified === true).map((o) => {
    const src = (record?.official_sources ?? []).find((s) => s?.name === o.source_name);
    const url = String(src?.url ?? '');
    return /^https:\/\//.test(url) ? { url, label: o.label ?? null } : null;
  }).filter(Boolean);
}

const MAX_ITEMS = 3;
const listIn = (v) => (Array.isArray(v) ? v.filter(Boolean).slice(0, MAX_ITEMS) : []);

export function loadScreenCards(originals, edits, photos = null) {
  const ids = originalIds(originals);
  const held = new Set((edits?.held ?? []).map((h) => h.id));
  const groups = edits?.groups ?? [];
  const cards = (edits?.items ?? [])
    .filter((c) => c?.id && (ids.has(c.id) || c.own === true) && !held.has(c.id)) // own: card written by ROMI in editorial.json with no original record (SEOUL TOP PICKS, 2026-12-09)
    .map((c) => {
      const record = originalRecord(originals, c.id);
      const maps = Array.isArray(c.maps) && c.maps.length
        ? c.maps.filter((m) => m?.query).map((m) => ({ label: m.label ?? null, query: m.query }))
        : [{ label: null, query: c.map_query || c.place?.ko || '' }];
      return {
        id: c.id,
        group: c.group,
        work: c.work ?? null,   // drama / film title (MISSION_02)
        tag: c.tag ?? null,     // experience category, e.g. K-BEAUTY (MISSION_03)
        title: c.title ?? null, // experience title (MISSION_03)
        place: c.place ?? {},
        line: c.line ?? {},
        note: c.note ?? null,   // one short condition / caution line
        items: c.items ? { ko: listIn(c.items.ko), en: listIn(c.items.en) } : null, // recommended buys, 3 at most (MISSION_05)
        price: c.price ?? null, // free / paid label only, never an amount
        region: c.region ?? null,
        maps,
        mapQuery: maps[0].query,
        official: officialLink(c, record),
        officials: officialLinks(c, record),
        ...(() => { const p = cardPhoto(c, record, photos); return { photo: p?.src ?? null, photoCredit: p?.credit ?? null }; })(),
        pending: edits?.show_pending !== false, // internal review flag (ROMI); a block can turn it off for the user screen (MISSION 08 GANGWON)
      };
    });
  return groups.map((g) => ({ ...g, cards: cards.filter((c) => c.group === g.id) })).filter((g) => g.cards.length);
}

// Existing HELLO VOYAGER map function: Korean search on NAVER Map and KakaoMap, Google Maps search.
export const screenMapLinks = (card, query = card.mapQuery) => mapLinks({ name: { ko: query } });
