// THE GREAT KOREA LOOP (ROMI MISSION 11, 2026.12.08): "Follow the coast. Discover the country."
// The loop owns no places. Each segment lists places that other screens already show (reused IDs from the
// original's reused_spot_ids), resolved to their region cards and linked to that region screen.
// An ID that resolves to no region card is left out (romi_review: Seoul IDs are not assigned to Paju).
// Trip lengths are shown as ideas only: no day-by-day schedule, travel time or transport claim until validated.
export const LOOP_PATH = 'country-packs/kr/places/mission_11_the_great_korea_loop.json';

// id → { id, name, region } from loaded regions ({ id, groups: [{ cards }] }).
export function placeIndex(regions = []) {
  const index = new Map();
  for (const r of regions.filter(Boolean)) {
    for (const c of r.groups.flatMap((g) => g.cards)) if (!index.has(c.id)) index.set(c.id, { id: c.id, name: c.place, region: r.id });
  }
  return index;
}

export function loadLoop(original, edits, index = new Map()) {
  if (!original || !edits?.name) return null;
  const resolve = (ids) => (ids ?? []).map((id) => index.get(id)).filter(Boolean);
  const segs = original.loop_structure?.four_segments ?? [];
  const exts = original.island_extensions ?? [];
  const plans = original.itineraries ?? {};
  return {
    name: edits.name,
    line: edits.line ?? null,
    segments: (edits.segments ?? []).map((e) => {
      const s = segs.find((x) => x.segment_id === e.id);
      return s ? { id: e.id, title: e.title, way: e.way ?? null, note: e.note ?? null, places: resolve(s.reused_spot_ids) } : null;
    }).filter(Boolean),
    options: (edits.options ?? []).filter((o) => plans[o.id]).map((o) => ({ id: o.id, title: o.title, line: o.line })),
    optionsNote: edits.options_note ?? null,
    extensions: (edits.extensions ?? []).map((e) => {
      const x = exts.find((y) => y.island_id === e.id);
      return x ? { id: e.id, title: e.title, line: e.line, region: e.region ?? null, open: e.open ?? null, photos: Array.isArray(e.photos) ? e.photos : [], places: resolve(x.reused_spot_ids) } : null;
    }).filter(Boolean),
    guides: Array.isArray(edits.guides) ? edits.guides.filter((g) => g?.title && g?.lines) : [],
    note: edits.note ?? null,
  };
}
