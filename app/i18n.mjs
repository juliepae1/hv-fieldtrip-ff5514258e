// HELLO VOYAGER languages (BILINGUAL UPDATE + ROMI CONTENT EDITORIAL SYSTEM, 2026.12.07).
// One code base, one data structure, any number of languages.
// All screen text lives in ui-text/<code>.json (edited by ROMI, shared via C:\TRIPLE_BRAIN → Google Drive).
// To add a language (e.g. ja, zh):
//   1. ui-text/<code>.json — copy en.json and write it (missing keys fall back to English)
//   2. country-packs/<country>/i18n/<code>.json — optional: text for data fields that exist only in English
//   3. add one line to LANGUAGES below and to sw.mjs PRECACHE

export const LANGUAGES = [
  { code: 'en', label: 'EN', name: 'English', locale: 'en-GB' },
  { code: 'ko', label: 'KO', name: '한국어', locale: 'ko-KR' },
];
export const DEFAULT_LANG = 'en';
export const LANG_KEY = 'hv.lang.v1'; // device-only, like the trip plan
export const UI_TEXT_PATH = (code) => `ui-text/${code}.json`;

export const findLanguage = (code) => LANGUAGES.find((l) => l.code === code) ?? null;

// Saved choice first, then the phone's language, then English.
export function initialLanguage(storage, browserLanguages = []) {
  let saved = null;
  try { saved = storage?.getItem(LANG_KEY) ?? null; } catch { /* storage blocked */ }
  if (findLanguage(saved)) return saved;
  for (const tag of browserLanguages) {
    const code = String(tag ?? '').toLowerCase().split('-')[0];
    if (findLanguage(code)) return code;
  }
  return DEFAULT_LANG;
}

export function saveLanguage(storage, code) {
  if (!findLanguage(code)) return false;
  try { storage?.setItem(LANG_KEY, code); return true; } catch { return false; }
}

// The header button cycles through the registered languages (EN ⇄ KO today).
export function nextLanguage(code) {
  const i = LANGUAGES.findIndex((l) => l.code === code);
  return LANGUAGES[(i + 1) % LANGUAGES.length].code;
}

/* ---------- screen text ---------- */
const dicts = new Map(); // code → parsed ui-text JSON
export function registerStrings(code, dict) { dicts.set(code, dict ?? {}); }
export async function ensureStrings(code, readJson) {
  for (const c of new Set([DEFAULT_LANG, code])) {
    if (!dicts.has(c)) {
      try { registerStrings(c, await readJson(UI_TEXT_PATH(c))); } catch { registerStrings(c, {}); }
    }
  }
}

// "{q}" style slots filled by the app. Positional arguments in this order.
const SLOTS = {
  ui: { noMatch: ['q'], tipsNone: ['q'], callConfirm: ['n'], researchCheck: ['d'], savedList: ['n', 'list'] },
  plan: { progress: ['d', 'n'] },
};
export const fill = (text, values = {}) => String(text ?? '').replace(/\{(\w+)\}/g, (m, k) => (k in values ? String(values[k]) : m));

const merge = (base = {}, own = {}) => ({ ...base, ...own });
// Screen text for a language, every missing key filled from English, slots turned into functions.
export function stringsFor(code) {
  const en = dicts.get(DEFAULT_LANG) ?? {};
  const own = dicts.get(code) ?? en;
  const out = {
    ui: merge(en.ui, own.ui),
    plan: merge(en.plan, own.plan),
    menus: merge(en.menus, own.menus),
    menusLocal: own.menusLocal ?? {}, // local menu names shown under the English titles (GLOBAL design 2026.12.08)
    pendingServices: merge(en.pendingServices, own.pendingServices),
    quickPlaces: merge(en.quickPlaces, own.quickPlaces),
    mapProviders: Object.fromEntries(Object.keys(merge(en.mapProviders, own.mapProviders)).map((k) => [k, merge(en.mapProviders?.[k], own.mapProviders?.[k])])),
    planLists: Object.fromEntries(['purposes', 'airports', 'pendingTopics', 'stages'].map((k) => [k, merge(en.planLists?.[k], own.planLists?.[k])])),
  };
  out.ui.statusLabel = merge(en.ui?.statusLabel, own.ui?.statusLabel);
  out.plan.errors = merge(en.plan?.errors, own.plan?.errors);
  for (const [group, keys] of Object.entries(SLOTS)) {
    for (const [key, names] of Object.entries(keys)) {
      const text = out[group][key];
      out[group][key] = (...args) => fill(text, Object.fromEntries(names.map((n, i) => [n, args[i]])));
    }
  }
  const { tipsCountAll, tipsCountSome } = out.ui;
  out.ui.tipsCount = (n, all) => fill(n === all ? tipsCountAll : tipsCountSome, { n, all });
  const { stayDay, stayDays } = out.plan;
  out.plan.stayDays = (n) => fill(n === 1 ? stayDay : stayDays, { n });
  return out;
}

// Data values shaped { en, ko, ... }: the language's own text, else English.
export function pick(value, code) {
  if (!value || typeof value !== 'object') return value ?? null;
  return value[code] ?? value[DEFAULT_LANG] ?? null;
}

// Look up a dotted path in a data overlay (country-packs/<cc>/i18n/<code>.json); fall back to the original text.
export function overlayText(overlay, path, original) {
  const found = path.reduce((node, key) => (node && typeof node === 'object' ? node[key] : undefined), overlay);
  if (Array.isArray(original)) return Array.isArray(found) && found.length === original.length ? found : original;
  return typeof found === 'string' && found ? found : original;
}
