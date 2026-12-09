// VOYAGER TIPS · KOREA EDITION — display rules (ROMI VERIFICATION POLICY, 2026.12.07).
// The GEMINI original file is read as-is and never modified. Field names are read tolerantly
// GEMINI original (2026.12.07) uses: tip_id, menu_target, title_en, body_en, body_ko, korean_help_phrase, source_url, verified_at, verification_status, priority.

export const TIPS_PATH = 'country-packs/kr/voyager_tips.gemini.json';

export const STATUS = {
  VERIFIED: 'VERIFIED',                     // official evidence confirmed
  EXPERIENCE_INSIGHT: 'EXPERIENCE_INSIGHT', // based on real travel experience
  PRACTICAL_TIP: 'PRACTICAL_TIP',           // general practical advice
  PENDING: 'PENDING',                       // needs more checking
};

// Topics where an unverified tip must never read as a definite rule.
export const SENSITIVE_TOPICS = ['safety', 'emergency', 'entry', 'immigration', 'visa', 'transport', 'transit', 'payment', 'money', 'medical', 'health'];

const FIELD_ALIASES = {
  id: ['tip_id', 'id', 'tipId'],
  category: ['menu_target', 'category', 'topic', 'menu', 'section'],
  titleEn: ['title_en', 'titleEn'],
  titleKo: ['title_ko', 'titleKo'],
  bodyEn: ['body_en', 'tip_en', 'content_en', 'description_en', 'text_en'],
  bodyKo: ['body_ko', 'tip_ko', 'content_ko', 'description_ko', 'text_ko'],
  helpKo: ['korean_help_phrase', 'korean_help_sentence', 'help_sentence_ko', 'korean_phrase', 'phrase_ko', 'ko_help'],
  helpEn: ['help_sentence_en', 'phrase_en', 'english_meaning'],
  status: ['verification_status', 'status', 'verification'],
  sourceUrl: ['source_url', 'official_source_url', 'official_url', 'source'],
  sourceTitle: ['source_title', 'official_source_title'],
  officialDocVerified: ['official_doc_verified'],
  liveUserTested: ['live_user_tested'],
  verifiedAt: ['last_verified_at', 'verified_at', 'checked_at'],
};

function pick(raw, key) {
  for (const name of FIELD_ALIASES[key]) {
    const value = raw?.[name];
    if (value !== undefined && value !== null && value !== '') return value;
  }
  return null;
}
function pickLocalized(raw, base, enKey, koKey) {
  const obj = raw?.[base];
  return {
    en: (obj && typeof obj === 'object' ? obj.en : null) ?? pick(raw, enKey) ?? (typeof obj === 'string' ? obj : null),
    ko: (obj && typeof obj === 'object' ? obj.ko : null) ?? pick(raw, koKey),
  };
}

export function isOfficialUrl(value) {
  if (typeof value !== 'string') return false;
  try { return new URL(value).protocol === 'https:'; } catch { return false; }
}

// Menus whose unverified tips must not read as definite rules (ROMI: safety, entry, transport, payment).
export const SENSITIVE_MENUS = ['travel & arrival', 'transport', 'help & sos'];
const SENSITIVE_WORDS = /\b(pay|payment|paying|foreign cards?|credit cards?|debit cards?|card payments?|cash|atms?|exchange|money|t-money|tmoney|wowpass|top-up|refund|tax|visa|k-eta|immigration|customs|emergency|police|hospital|pharmacy|medical|112|119|1330)\b/i;
export function isSensitive(category, text = '') {
  const c = String(category ?? '').toLowerCase();
  return SENSITIVE_MENUS.includes(c) || SENSITIVE_TOPICS.some((topic) => c.includes(topic)) || SENSITIVE_WORDS.test(String(text));
}

// Decide what the app shows. Never upgrades a status; only downgrades unsupported VERIFIED.
export function classify(rawStatus, sourceUrl) {
  const status = String(typeof rawStatus === 'object' && rawStatus ? rawStatus.status ?? '' : rawStatus ?? '').toUpperCase();
  if (status === STATUS.VERIFIED) {
    return isOfficialUrl(sourceUrl)
      ? { display: STATUS.VERIFIED, reclassified: false }
      : { display: STATUS.PENDING, reclassified: true }; // VERIFIED without an official source → PENDING
  }
  if (status === STATUS.EXPERIENCE_INSIGHT || status === STATUS.PRACTICAL_TIP) return { display: status, reclassified: false };
  return { display: STATUS.PENDING, reclassified: status !== STATUS.PENDING && status !== '' };
}

export function normalizeTip(raw, index = 0) {
  const sourceUrl = pick(raw, 'sourceUrl');
  const category = pick(raw, 'category');
  const { display, reclassified } = classify(pick(raw, 'status'), sourceUrl);
  const titleEn = pick(raw, 'titleEn') ?? raw?.title?.en;
  // ROMI 01/02: a source URL is not the same as verified content. Sensitive tips (entry, transport, payment, safety)
  // read as definite only after an explicit official_doc_verified review, never on a research status alone.
  const sensitive = isSensitive(category, `${titleEn ?? ''} ${pick(raw, 'bodyEn') ?? ''}`);
  const definitive = !sensitive || pick(raw, 'officialDocVerified') === true;
  return {
    id: String(pick(raw, 'id') ?? `TIP_${String(index + 1).padStart(2, '0')}`),
    category: category ? String(category) : null,
    priority: raw?.priority ?? null,
    title: pickLocalized(raw, 'title', 'titleEn', 'titleKo'),
    body: pickLocalized(raw, 'body', 'bodyEn', 'bodyKo'),
    help: { ko: pick(raw, 'helpKo'), en: pick(raw, 'helpEn') },
    status: display,
    originalStatus: pick(raw, 'status'),
    reclassified,
    sensitive,
    definitive, // false → show a caution line
    source: { url: isOfficialUrl(sourceUrl) ? sourceUrl : null, title: pick(raw, 'sourceTitle') },
    officialDocVerified: pick(raw, 'officialDocVerified') === true,
    liveUserTested: pick(raw, 'liveUserTested') === true,
    verifiedAt: pick(raw, 'verifiedAt'),
  };
}

export function normalizeTips(file) {
  const list = Array.isArray(file) ? file : file?.tips ?? file?.items ?? file?.voyager_tips ?? [];
  return (Array.isArray(list) ? list : []).filter((item) => item !== null && typeof item === 'object' && !Array.isArray(item)).map(normalizeTip);
}

export function summarize(tips) {
  const count = (fn) => tips.filter(fn).length;
  const ids = tips.map((t) => t.id);
  return {
    total: tips.length,
    duplicateIds: ids.length - new Set(ids).size,
    withKoreanHelp: count((t) => t.help.ko),
    verified: count((t) => t.status === STATUS.VERIFIED),
    reclassifiedToPending: count((t) => t.reclassified),
    pending: count((t) => t.status === STATUS.PENDING),
    experience: count((t) => t.status === STATUS.EXPERIENCE_INSIGHT),
    practical: count((t) => t.status === STATUS.PRACTICAL_TIP),
  };
}

const norm = (s) => String(s ?? '').toLowerCase().normalize('NFC');
export function searchTips(tips, query) {
  const q = norm(query).trim();
  if (!q) return tips;
  // Every language present in title/body is searchable (EN, KO today; more languages later).
  const texts = (v) => (v && typeof v === 'object' ? Object.values(v) : [v]);
  return tips.filter((t) => norm([t.id, t.category, ...texts(t.title), ...texts(t.body), t.help.ko, t.help.en].join(' ')).includes(q));
}
