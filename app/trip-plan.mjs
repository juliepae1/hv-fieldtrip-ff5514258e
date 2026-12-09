// PLAN MY KOREA TRIP — timeline checklist built only from the existing country pack.
// Rules (MASTER TRAVEL JOURNEY SYSTEM, 2026.12.07):
//  - never invent visa/arrival-card application timing: items without official timing stay in "Before departure · timing PENDING"
//  - show official source and last-verified date; unverified shows PENDING
//  - topics without data are PENDING, not checkable, and not counted in progress
//  - profile and progress live only on this device (caller stores them; nothing is sent anywhere)

export const STORAGE_KEY = 'hv.trip.v1';

export const PURPOSES = [
  { id: 'tourism', label: { en: 'Tourism', ko: '관광' } },
  { id: 'business', label: { en: 'Business', ko: '출장' } },
  { id: 'family', label: { en: 'Visiting family or friends', ko: '가족 · 지인 방문' } },
  { id: 'study', label: { en: 'Study or short course', ko: '단기 연수' } },
  { id: 'other', label: { en: 'Other', ko: '기타' } },
];

export const AIRPORTS = [
  { code: 'ICN', label: { en: 'Incheon (ICN)', ko: '인천 (ICN)' } },
  { code: 'GMP', label: { en: 'Gimpo (GMP)', ko: '김포 (GMP)' } },
  { code: 'PUS', label: { en: 'Gimhae, Busan (PUS)', ko: '김해 · 부산 (PUS)' } },
  { code: 'CJU', label: { en: 'Jeju (CJU)', ko: '제주 (CJU)' } },
  { code: 'OTHER_AIRPORT', label: { en: 'Other airport', ko: '기타 공항' } },
];

// Countdown stages: dates are arithmetic only. No stage content exists in verified data yet.
export const COUNTDOWN = [90, 60, 30, 14, 7, 3, 1];

// Core functions without data in the country pack yet → PENDING topics.
export const PENDING_TOPICS = [
  { id: 'flights_stay', label: { en: 'Flights and accommodation', ko: '항공권 및 숙소' } },
  { id: 'insurance', label: { en: 'Travel insurance', ko: '여행자보험' } },
  { id: 'money', label: { en: 'Currency exchange and paying abroad', ko: '환전 및 해외결제' } },
  { id: 'weather_packing', label: { en: 'Weather and packing', ko: '날씨 및 준비물' } },
  { id: 'offline_map', label: { en: 'Offline maps', ko: '오프라인 지도' } },
  { id: 'voyager_tips', label: { en: 'VOYAGER travel tips', ko: 'VOYAGER 실전 여행 팁' } },
];

/* ---------- dates (UTC date-only math, no time zone drift) ---------- */
export function parseDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const [y, m, d] = value.split('-').map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  return date.getUTCFullYear() === y && date.getUTCMonth() === m - 1 && date.getUTCDate() === d ? date : null;
}
export function addDays(value, days) {
  const date = parseDate(value);
  if (!date) return null;
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

export function validateProfile(profile = {}) {
  const errors = [];
  if (!String(profile.passportCountry ?? '').trim()) errors.push('passportCountry');
  if (!PURPOSES.some((p) => p.id === profile.purpose)) errors.push('purpose');
  if (!parseDate(profile.arrivalDate)) errors.push('arrivalDate');
  if (!parseDate(profile.departureDate)) errors.push('departureDate');
  else if (parseDate(profile.arrivalDate) && profile.departureDate < profile.arrivalDate) errors.push('departureBeforeArrival');
  if (!AIRPORTS.some((a) => a.code === profile.arrivalAirport)) errors.push('arrivalAirport');
  return errors;
}

/* ---------- first-24-hours step lines ----------
 Most steps carry actions[]; step 4 carries airport_transport_options[] instead (per airport → services). */
// names (optional, for other languages): { actions(step), airport(option), service(service) } → text or null for the English original.
export function stepLines(step, data, airportCode = null, names = {}) {
  if (Array.isArray(step.actions)) return names.actions?.(step) ?? step.actions;
  const services = new Map(data.services.services.map((s) => [s.service_id, s]));
  return (step.airport_transport_options ?? [])
    .filter((o) => !airportCode || o.airport_code === airportCode)
    .map((o) => `${names.airport?.(o) ?? o.airport_name_en ?? o.airport_code}: ${(o.service_ids ?? []).map((id) => {
      const s = services.get(id);
      return (s && names.service?.(s)) ?? s?.name?.en ?? id;
    }).join(' · ')}`);
}

/* ---------- items ---------- */
function sourceOf(service) {
  if (!service) return { url: null, title: null, verifiedAt: null };
  const v = service.verification ?? {};
  return {
    url: v.source_url ?? service.official_url ?? null,
    title: v.source_title ?? service.name?.en ?? null,
    verifiedAt: v.official_doc_verified === true && v.last_verified_at ? v.last_verified_at : null, // null → PENDING
  };
}

function serviceItem(id, service, title) {
  return {
    id,
    kind: 'service',
    checkable: true,
    title: title ?? service.name,
    serviceId: service.service_id,
    officialUrl: service.official_url,
    note: service.access_conditions?.notes ?? null,
    source: sourceOf(service),
  };
}

export function buildPlan(profile, data, names = {}) {
  const services = new Map(data.services.services.map((s) => [s.service_id, s]));
  const svc = (id) => services.get(id);
  const byg = new Map(data.beforeYouGo.entry_items.map((i) => [i.item_id, i]));

  const fromByg = (itemId) => {
    const item = byg.get(itemId);
    if (!item) return null;
    const service = svc(item.service_ids?.[0]);
    return {
      id: `byg:${item.item_id}`,
      kind: 'entry',
      checkable: true,
      title: { en: item.title_en, ko: item.title_ko },
      note: item.rule_summary,
      officialUrl: service?.official_url ?? null,
      source: sourceOf(service),
      // Application items (K-ETA, arrival card) have no official timing in data → never placed on D-x.
      timing: ['KR_VISA_KETA', 'KR_ENTRY_ARRIVAL_CARD'].includes(item.service_ids?.[0]) ? 'PENDING' : null,
    };
  };

  const airport = profile.arrivalAirport;
  const airportServices = data.services.services.filter((s) =>
    ['FIRST_24_HOURS', 'TRANSPORT'].includes(s.category)
    && s.service_id.match(/AIRPORT|AREX|LIMO/)
    && (s.airport_codes ?? []).some((code) => code === 'ALL' || code === airport));

  const stages = [];

  stages.push({
    id: 'before_departure',
    title: { en: 'Before departure', ko: '출발 전' },
    date: null,
    timingNote: 'PENDING',
    countdown: COUNTDOWN.map((d) => ({ id: `d${d}`, label: `D-${d}`, date: addDays(profile.arrivalDate, -d), items: [] })),
    items: [
      fromByg('BYG_01'),
      fromByg('BYG_02'),
      fromByg('BYG_03'),
      ...['KR_MAP_NAVER', 'KR_MAP_KAKAO', 'KR_LIFE_PAPAGO', 'KR_TRANSIT_TMONEY']
        .filter((id) => svc(id)).map((id) => serviceItem(`app:${id}`, svc(id))),
    ].filter(Boolean),
  });

  stages.push({
    id: 'arrival',
    title: { en: 'Arrival', ko: '도착' },
    date: profile.arrivalDate,
    items: airportServices.map((s) => serviceItem(`arr:${s.service_id}`, s)),
  });

  stages.push({
    id: 'first_24_hours',
    title: { en: 'First 24 hours', ko: '도착 후 24시간' },
    date: profile.arrivalDate,
    items: [
      ...data.first24Hours.steps.map((step) => ({
        id: `f24:${step.step_id ?? step.step_number}`,
        kind: 'step',
        checkable: true,
        title: { en: `${step.step_number}. ${step.title_en}`, ko: `${step.step_number}. ${step.title_ko}` },
        actions: stepLines(step, data, profile.arrivalAirport, names),
        note: step.estimated_duration_reference ?? null,
        source: sourceOf(svc(step.service_ids?.[0])),
      })),
      ...(svc('KR_CONN_SIM_ESIM') ? [serviceItem('f24:sim', svc('KR_CONN_SIM_ESIM'))] : []),
    ],
  });

  stages.push({
    id: 'during_travel',
    title: { en: 'During travel', ko: '여행 중' },
    date: null,
    range: [profile.arrivalDate, profile.departureDate],
    items: data.safety.single_source_emergency_numbers.map((n) => ({
      id: `sos:${n.number}`,
      kind: 'emergency',
      checkable: true,
      title: { en: `Save ${n.number} · ${n.label_en}`, ko: `${n.number} 저장 · ${n.label_ko}` },
      note: n.disclaimer,
      number: n.number,
      source: sourceOf(svc(n.number === '1330' ? 'KR_HELP_1330' : `KR_SOS_${n.number}`)),
    })),
  });

  stages.push({
    id: 'before_return',
    title: { en: 'Before return', ko: '귀국 전' },
    date: addDays(profile.departureDate, -1),
    items: [],
  });

  return { stages, pendingTopics: PENDING_TOPICS };
}

export function checkableIds(plan) {
  return plan.stages.flatMap((s) => s.items.filter((i) => i.checkable).map((i) => i.id));
}

export function progress(plan, checked = {}) {
  const ids = checkableIds(plan);
  const done = ids.filter((id) => checked[id]).length;
  return { done, total: ids.length, percent: ids.length ? Math.round((done / ids.length) * 100) : 0 };
}

/* ---------- device-only storage (caller passes window.localStorage) ---------- */
export function loadTrip(storage) {
  try {
    const value = JSON.parse(storage?.getItem(STORAGE_KEY) ?? 'null');
    const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
    if (!isObj(value)) return { profile: null, checked: {} };
    const profile = isObj(value.profile) ? Object.fromEntries(Object.entries(value.profile).filter(([, v]) => typeof v === 'string')) : null;
    const checked = isObj(value.checked) ? Object.fromEntries(Object.entries(value.checked).filter(([, v]) => v === true)) : {};
    return { profile, checked };
  } catch {
    return { profile: null, checked: {} };
  }
}
export function saveTrip(storage, trip) {
  try { storage?.setItem(STORAGE_KEY, JSON.stringify({ profile: trip.profile, checked: trip.checked })); return true; } catch { return false; }
}
export function clearTrip(storage) {
  try { storage?.removeItem(STORAGE_KEY); } catch { /* ignore */ }
}
