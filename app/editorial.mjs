// HELLO VOYAGER editorial layer (ROMI EDITORIAL DIRECTIVE, 2026.12.07).
// Edited Korean/English wording lives in country-packs/<cc>/editorial.json.
// The original data files are never changed: the edits are applied to an in-memory copy when the app loads.
// Only wording is replaced. IDs, links, phone numbers, sources and verification status always come from the originals.
// Remove or empty editorial.json and the app shows the original wording again.

export const EDITORIAL_PATH = (country) => `country-packs/${country}/editorial.json`;

const isText = (v) => typeof v === 'string' && v.trim() !== '';
const sameLength = (a, b) => Array.isArray(a) && Array.isArray(b) && a.length === b.length && a.every(isText);
const clone = (v) => (v == null ? v : JSON.parse(JSON.stringify(v)));

// Write a { en, ko, ... } value into the original's language fields.
function setLang(target, field, value, { en, ko } = {}) {
  if (!value || typeof value !== 'object') return;
  if (isText(value.en) && en) en(value.en);
  if (isText(value.ko) && ko) ko(value.ko);
}

// Overlay text (for languages whose field does not exist in the original) in the shape main.mjs reads with dx().
function put(overlay, path, value) {
  let node = overlay;
  path.slice(0, -1).forEach((key) => { node = node[key] ??= {}; });
  node[path.at(-1)] = value;
}

/**
 * Apply edited wording.
 * @returns {{ data, tips, overlay }} data/tips = edited copies; overlay[lang] = text for fields the original only has in English.
 */
export function applyEditorial(data, tipsRaw, editorial) {
  const out = clone(data);
  const tips = clone(tipsRaw);
  const overlay = {};
  const ed = editorial && typeof editorial === 'object' ? editorial : {};
  const extra = (lang, path, text) => { if (isText(text) || sameLength(text, text)) put(overlay[lang] ??= {}, path, text); };
  const langsOf = (value) => Object.keys(value ?? {}).filter((l) => l !== 'en');

  for (const s of out?.services?.services ?? []) {
    const e = ed.services?.[s.service_id];
    if (!e) continue;
    // Display name only (GEMINI-002, 2026-12-10): the link and the original file stay as they are.
    if (e.name && s.name && typeof s.name === 'object') for (const l of Object.keys(e.name)) if (isText(e.name[l])) s.name[l] = e.name[l];
    if (e.notes) {
      if (isText(e.notes.en) && s.access_conditions) s.access_conditions.notes = e.notes.en;
      for (const l of langsOf(e.notes)) extra(l, ['services', s.service_id, 'notes'], e.notes[l]);
    }
    if (e.emergency_disclaimer && s.emergency_disclaimer) {
      if (isText(e.emergency_disclaimer.en)) s.emergency_disclaimer = e.emergency_disclaimer.en;
      for (const l of langsOf(e.emergency_disclaimer)) extra(l, ['services', s.service_id, 'emergency_disclaimer'], e.emergency_disclaimer[l]);
    }
  }

  for (const step of out?.first24Hours?.steps ?? []) {
    const e = ed.first_24_hours?.[step.step_id];
    if (!e) continue;
    setLang(step, 'title', e.title, { en: (v) => { step.title_en = v; }, ko: (v) => { step.title_ko = v; } });
    if (e.duration) {
      if (isText(e.duration.en)) step.estimated_duration_reference = e.duration.en;
      for (const l of langsOf(e.duration)) extra(l, ['first_24_hours', step.step_id, 'estimated_duration_reference'], e.duration[l]);
    }
    // Arrival walk-through (ROMI 2026.12.07): an opening line ("what now") and extra guidance lines,
    // each taken from an existing tip, card or service (see refs in editorial.json). Not in the original file.
    if (isText(e.lead?.en)) {
      step.guide_lead = e.lead.en;
      for (const l of langsOf(e.lead)) extra(l, ['first_24_hours', step.step_id, 'guide_lead'], e.lead[l]);
    }
    if (Array.isArray(e.more?.en) && e.more.en.every(isText)) {
      step.guide_more = e.more.en;
      for (const l of langsOf(e.more)) if (sameLength(e.more[l], e.more.en)) extra(l, ['first_24_hours', step.step_id, 'guide_more'], e.more[l]);
    }
    if (e.actions && Array.isArray(step.actions)) {
      if (sameLength(e.actions.en, step.actions)) step.actions = e.actions.en;
      for (const l of langsOf(e.actions)) if (sameLength(e.actions[l], step.actions)) extra(l, ['first_24_hours', step.step_id, 'actions'], e.actions[l]);
    }
  }

  for (const item of out?.beforeYouGo?.entry_items ?? []) {
    const e = ed.before_you_go?.[item.item_id];
    if (!e) continue;
    setLang(item, 'title', e.title, { en: (v) => { item.title_en = v; }, ko: (v) => { item.title_ko = v; } });
    if (e.rule_summary) {
      if (isText(e.rule_summary.en)) item.rule_summary = e.rule_summary.en;
      for (const l of langsOf(e.rule_summary)) extra(l, ['before_you_go', item.item_id, 'rule_summary'], e.rule_summary[l]);
    }
  }

  for (const card of out?.showCards?.cards ?? []) {
    const e = ed.show_cards?.[card.card_id];
    if (!e) continue;
    for (const field of ['title', 'display_text']) {
      if (!e[field] || !card[field]) continue;
      for (const [l, v] of Object.entries(e[field])) if (isText(v)) card[field][l] = v;
    }
  }

  const safety = out?.safety;
  for (const n of safety?.single_source_emergency_numbers ?? []) {
    const e = ed.safety?.numbers?.[n.number];
    if (!e) continue;
    setLang(n, 'label', e.label, { en: (v) => { n.label_en = v; }, ko: (v) => { n.label_ko = v; } });
    if (e.disclaimer) {
      if (isText(e.disclaimer.en)) n.disclaimer = e.disclaimer.en;
      for (const l of langsOf(e.disclaimer)) extra(l, ['safety', 'numbers', n.number, 'disclaimer'], e.disclaimer[l]);
    }
  }
  const g = safety?.backup_phone_guideline;
  const eg = ed.safety?.backup_phone_guideline;
  if (g && eg) {
    if (eg.esim_voice_limitation) {
      if (isText(eg.esim_voice_limitation.en)) g.esim_voice_limitation = eg.esim_voice_limitation.en;
      for (const l of langsOf(eg.esim_voice_limitation)) extra(l, ['safety', 'backup_phone_guideline', 'esim_voice_limitation'], eg.esim_voice_limitation[l]);
    }
    if (eg.checklist && Array.isArray(g.checklist)) {
      if (sameLength(eg.checklist.en, g.checklist)) g.checklist = eg.checklist.en;
      for (const l of langsOf(eg.checklist)) if (sameLength(eg.checklist[l], g.checklist)) extra(l, ['safety', 'backup_phone_guideline', 'checklist'], eg.checklist[l]);
    }
  }

  const tipEdits = { ...(ed.tips ?? {}) };
  const tipList = Array.isArray(tips) ? tips : Array.isArray(tips?.tips) ? tips.tips : null;
  // New tips written by HELLO VOYAGER (e.g. BOSS's own travel know-how). Never VERIFIED: PRACTICAL_TIP / EXPERIENCE_INSIGHT / PENDING only.
  if (tipList && Array.isArray(ed.added_tips)) {
    const ids = new Set(tipList.map((t) => t?.tip_id));
    for (const add of ed.added_tips) {
      if (!add?.tip_id || ids.has(add.tip_id) || !isText(add.title?.en) || !isText(add.body?.en)) continue;
      tipList.push({
        tip_id: add.tip_id, menu_target: add.menu_target, priority: add.priority ?? null,
        verification_status: ['PRACTICAL_TIP', 'EXPERIENCE_INSIGHT'].includes(add.status) ? add.status : 'PENDING',
        source_url: null, verified_at: null, source_note: add.source_note ?? null,
      });
      tipEdits[add.tip_id] = { title: add.title, body: add.body, help: add.help };
    }
  }
  // ROMI QC 02-8: a research "VERIFIED" is not a team check. Show VERIFIED only for tips ANTI has confirmed (team_verified);
  // the rest show PENDING. The original status stays in the original file and in research_status.
  const teamVerified = new Set(ed.tip_review?.team_verified ?? []);
  for (const tip of tipList ?? []) {
    if (ed.tip_review && String(tip?.verification_status).toUpperCase() === 'VERIFIED' && !teamVerified.has(tip.tip_id)) {
      tip.research_status = tip.verification_status;
      tip.verification_status = 'PENDING';
    }
  }

  for (const tip of tipList ?? []) {
    const e = tipEdits[tip?.tip_id];
    if (!e) continue;
    if (isText(e.title?.en)) tip.title_en = e.title.en;
    if (isText(e.title?.ko)) tip.title_ko = e.title.ko;
    if (isText(e.body?.en)) tip.body_en = e.body.en;
    if (isText(e.body?.ko)) tip.body_ko = e.body.ko;
    if (isText(e.help?.ko)) tip.korean_help_phrase = e.help.ko;
    if (isText(e.help?.en) && isText(tip.korean_help_phrase)) tip.help_sentence_en = e.help.en;
  }

  // Help & SOS situation guide: wholly HELLO VOYAGER wording (refs point to the services, tips and cards it comes from).
  if (out && ed.sos_guide && Array.isArray(ed.sos_guide.items)) out.sosGuide = clone(ed.sos_guide.items);

  // Transport situation guide (ROMI approval, 2026.12.07 second session): same shape as the SOS guide plus pending_lines.
  if (out && ed.transport_guide && Array.isArray(ed.transport_guide.items)) out.transportGuide = clone(ed.transport_guide.items);

  // Situation guides for Daily Life, Stay, Speak & Translate (ROMI order, 2026.12.07 second session).
  if (out && ed.menu_guides && typeof ed.menu_guides === 'object') {
    out.menuGuides = {};
    for (const [menuId, g] of Object.entries(ed.menu_guides)) if (Array.isArray(g?.items)) out.menuGuides[menuId] = clone(g);
  }

  // Magazine detail screens (ROMI design, 2026.12.07): per menu id, cards that point to existing tips, show cards and services.
  if (out && ed.magazine && typeof ed.magazine === 'object') {
    out.magazine = {};
    for (const [menuId, value] of Object.entries(ed.magazine)) if (Array.isArray(value?.cards)) out.magazine[menuId] = clone(value.cards);
  }

  return { data: out, tips, overlay };
}

/**
 * Which lines of a guide item are unconfirmed: the line is listed in pending_lines, or its source tip is PENDING
 * in the original research file (a research VERIFIED is not upgraded or downgraded here; QC 02-8 covers that elsewhere).
 * @returns {boolean[]} one flag per line
 */
export function guideLinePending(item, tipsRaw) {
  const list = Array.isArray(tipsRaw) ? tipsRaw : tipsRaw?.tips ?? [];
  const status = new Map(list.map((t) => [t?.tip_id, String(t?.verification_status ?? '').toUpperCase()]));
  const explicit = new Set(item?.pending_lines ?? []);
  return (item?.refs ?? []).map((ref, i) => explicit.has(i) || status.get(ref) === 'PENDING');
}

// Deep merge for overlays: edited text wins over the older translation file.
export function mergeOverlay(base = {}, top = {}) {
  const out = { ...base };
  for (const [k, v] of Object.entries(top ?? {})) {
    out[k] = v && typeof v === 'object' && !Array.isArray(v) ? mergeOverlay(base?.[k], v) : v;
  }
  return out;
}
