// HELLO VOYAGER ALPHA — official design (DESIGN_ROMI_FINAL_v1.png) on top of the existing core and data.
import { createBrowserJsonReader } from '../adapters/browser-json-reader.mjs';
import { loadCountryData } from '../core/country-pack.mjs';
import { MAIN_MENUS, BOTTOM_MENUS, ALL_MENUS, PENDING_SERVICES, findMenu } from './menu-map.mjs';
import { icon, logoLockup, swooshSvg } from './icons.mjs';
import { MAP_VIEWBOX, MAP_SOUTH, MAP_NORTH, MAP_CITIES } from './korea-map.mjs';
import { TIPS_PATH, normalizeTips, searchTips, STATUS } from './tips.mjs';
import { mapLinks, MAP_QUICK, QUICK_PLACES } from './maps.mjs';
import { PLACES_PATHS, PLACE_TAGS_PATH, loadPlacesFrom, filterPlaces, placeMapLinks, costText } from './places.mjs';
import { SCREEN_PATHS, ALL_ORIGINAL_PATHS, loadScreenCards, screenMapLinks, coverPhoto, card43Photo, heroPhoto, layerPhoto } from './screen.mjs';
import { STAY_PATH, STAY_ADDITION_PATH, mergeStayOriginals, loadStayAreas, hotelMapLinks } from './stay.mjs';
import { REGIONS, findRegion, loadRegion } from './regions.mjs';
import { LOOP_PATH, loadLoop, placeIndex } from './loop.mjs';
import { findLanguage, initialLanguage, saveLanguage, nextLanguage, ensureStrings, stringsFor, pick, overlayText } from './i18n.mjs';
import { EDITORIAL_PATH, applyEditorial, mergeOverlay, guideLinePending } from './editorial.mjs';
import { stepLines, PURPOSES, AIRPORTS, PENDING_TOPICS, buildPlan, progress, validateProfile, loadTrip, saveTrip, clearTrip } from './trip-plan.mjs';

const readJson = createBrowserJsonReader(new URL('../', import.meta.url));
const main = document.querySelector('#main-content');
const toastEl = document.querySelector('#toast');

let data;
const storage = (() => { try { return window.localStorage; } catch { return null; } })();
let lang = initialLanguage(storage, navigator.languages ?? [navigator.language]);
let S = stringsFor(lang);       // UI text for the current language (missing keys → English)
let overlay = {};               // Korean (etc.) text for data fields that exist only in English
const overlays = new Map();
let editorial = {};             // ROMI edited wording (country-packs/kr/editorial.json); originals stay untouched
let photos = null;              // place photos + credits (country-packs/kr/photos.json, PHOTO PROJECT 2026.12.08)
// Saved places (heart, ROMI design guide 2026.12.09): device-only, like the language and the trip plan.
const SAVED_KEY = 'hv.saved.v1';
const savedList = () => { try { const v = JSON.parse(storage?.getItem(SAVED_KEY) ?? '[]'); return Array.isArray(v) ? v.filter((x) => x?.id) : []; } catch { return []; } };
const isSaved = (id) => savedList().some((x) => x.id === id);
function toggleSaved(item) {
  const list = savedList(); const on = !list.some((x) => x.id === item.id);
  const next = on ? [...list, item] : list.filter((x) => x.id !== item.id);
  try { storage?.setItem(SAVED_KEY, JSON.stringify(next)); } catch { toast(S.plan?.storageFail ?? ''); }
  return on;
}
function showSaved() {
  const list = savedList();
  toast(list.length ? t().savedList(list.length, list.map((x) => pick(x.name, lang)).join(', ')) : t().saved);
}
let edOverlay = {};             // edited text for fields the originals only have in English, per language
async function loadOverlay(code) {
  if (code !== 'en' && !overlays.has(code)) overlays.set(code, readJson(`country-packs/kr/i18n/${code}.json`).catch(() => ({})));
  const base = code === 'en' ? {} : await overlays.get(code);
  return mergeOverlay(base, edOverlay[code]);
}
const t = () => S.ui;
const dx = (path, original) => overlayText(overlay, path, original); // data text in the current language
const locale = () => findLanguage(lang)?.locale ?? 'en-GB';
// Non-breaking hyphen keeps "K-Experience" on one line in narrow cards.
// Screen labels come from ui-text/<lang>.json (ROMI); the values in code are only a fallback.
const label = (menu) => (S.menus?.[menu.id] ?? pick(menu.label, lang)).replace(/-/g, '‑');
const listLabel = (list, key, item) => S.planLists?.[list]?.[key] ?? pick(item?.label ?? item?.title, lang);
const langLabel = () => findLanguage(lang)?.label ?? lang.toUpperCase();
// Same button on every screen: shows the current language, switches to the next one.
const langPill = () => el('button', { class: 'lang-pill', type: 'button', 'aria-label': t().language, onclick: toggleLanguage }, svg('globe'), langLabel(), svg('chevron', 'chev'));

/* ---------- tiny DOM helpers (text only goes through textContent) ---------- */
function el(tag, attrs = {}, ...children) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(attrs)) {
    if (value === undefined || value === null || value === false) continue;
    if (key === 'class') node.className = value;
    else if (key === 'html') node.innerHTML = value; // trusted static SVG only
    else if (key.startsWith('on')) node.addEventListener(key.slice(2), value);
    else node.setAttribute(key, value);
  }
  for (const child of children.flat()) {
    if (child === null || child === undefined || child === false) continue;
    node.append(child instanceof Node ? child : document.createTextNode(String(child)));
  }
  return node;
}
const svg = (name, cls) => el('span', { class: 'svg-wrap', html: icon(name, cls ? `icon ${cls}` : 'icon'), style: 'display:contents' });

function toast(message) {
  toastEl.textContent = message;
  toastEl.classList.add('show');
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => toastEl.classList.remove('show'), 2800);
}

function header({ home = false, share = false } = {}) {
  const actions = el('div', { class: 'header-actions' },
    langPill(),
  );
  if (home) {
    actions.append(
      el('button', { class: 'round-btn', type: 'button', 'aria-label': t().bell, onclick: () => toast(t().alerts) }, svg('bell'), el('span', { class: 'dot', 'aria-hidden': 'true' })),
      el('button', { class: 'round-btn', type: 'button', 'aria-label': t().heart, onclick: showSaved }, svg('heart')),
    );
  }
  if (share) actions.append(shareButton());
  return el('header', { class: 'hv-header' },
    el('a', { class: 'logo-link', href: '#/', html: logoLockup }),
    actions,
  );
}

/* ---------- Share (JULIE 2026-12-10): one tap to pass the app on ----------
   Share App = the phone's own share menu (KakaoTalk, WhatsApp, ...); QR Code = a static QR of the short address, shipped as a file so it works offline;
   Copy Link = the short address. Nothing is sent anywhere by the app itself. */
const SHARE_URL = 'https://go.blueoceank.com';
async function copyText(text) {
  try { await navigator.clipboard.writeText(text); return true; } catch { /* older browsers below */ }
  try {
    const ta = el('textarea', { readonly: 'true', style: 'position:fixed;opacity:0;left:-9999px' }); ta.value = text;
    document.body.append(ta); ta.select(); const ok = document.execCommand('copy'); ta.remove(); return ok;
  } catch { return false; }
}
async function copyShareLink() {
  toast((await copyText(SHARE_URL) ? t().shareCopied : t().shareCopyFail).replace('{url}', SHARE_URL));
}
// One tap = the phone's own share window (Android and iPhone, also inside the installed app, which has no address bar).
// Where there is no share window (some desktop browsers) or it fails, the QR + Copy Link panel opens instead.
// Press and hold the icon to show the QR to someone in front of you.
async function shareNow() {
  if (navigator.share) {
    try { await navigator.share({ title: 'ONE CLICK KOREA', text: t().shareText, url: SHARE_URL }); return; }
    catch (e) { if (e?.name === 'AbortError') return; /* closed by the user */ }
  }
  qrSheet();
}
function qrSheet() {
  const close = () => { dlg.close(); dlg.remove(); };
  const dlg = el('dialog', { class: 'map-sheet share-sheet', 'aria-label': t().shareTitle },
    el('div', { class: 'map-sheet-head' },
      el('div', {}, el('b', { lang: 'en' }, 'ONE CLICK KOREA'), el('span', { lang: 'en' }, t().shareSlogan)),
      el('button', { class: 'round-btn map-sheet-close', type: 'button', 'aria-label': t().close, onclick: close }, svg('close'))),
    el('div', { class: 'share-qr' },
      el('img', { src: './assets/brand/share-qr.svg', alt: `QR · ${SHARE_URL}`, width: 240, height: 240 }),
      el('p', { class: 'share-qr-url', lang: 'en' }, 'go.blueoceank.com'),
      el('p', { class: 'share-qr-hint' }, t().shareQrHint)),
    el('div', { class: 'map-sheet-links' },
      el('button', { class: 'map-sheet-link share-option', type: 'button', onclick: async () => { await copyShareLink(); close(); } }, svg('copy'),
        el('span', {}, el('b', {}, t().shareCopy), el('small', {}, SHARE_URL)))));
  dlg.addEventListener('click', (e) => { if (e.target === dlg) close(); });
  dlg.addEventListener('close', () => dlg.remove());
  document.body.append(dlg);
  dlg.showModal();
}
function shareButton() {
  let timer = null, held = false;
  const start = () => { held = false; clearTimeout(timer); timer = setTimeout(() => { held = true; qrSheet(); }, 550); };
  const stop = () => clearTimeout(timer);
  return el('button', { class: 'round-btn share-btn', type: 'button', 'aria-label': t().share,
    onpointerdown: start, onpointerup: stop, onpointerleave: stop, onpointercancel: stop,
    oncontextmenu: (e) => e.preventDefault(),
    onclick: () => { if (held) { held = false; return; } shareNow(); } }, svg('share'));
}

function displayTitle(text, cls) {
  return el('span', { class: 'title-wrap' }, el('span', { class: `display ${cls}` }, text), el('span', { html: swooshSvg, style: 'display:contents' }));
}

/* ---------- Welcome ---------- */
// PREMIUM HOME (ROMI order 2026.12.08, DRAFT for ROMI review and JULIE's final approval).
// Aerial image of Korea and Jeju (JULIE); every word is HTML/CSS, nothing is written into the image.
// The two journey cards open the real screens: THE GREAT KOREA LOOP (#/loop) and THE HEART OF KOREA (#/region/heart).
function renderWelcome() {
  const view = el('section', { class: 'welcome welcome-premium' },
    header({ share: true }),
    el('div', { class: 'hero-copy' },
      el('p', { class: 'hero-brand' }, 'HELLO VOYAGER', el('span', {}, 'GLOBAL')),
      el('p', { class: 'hero-welcome' }, 'WELCOME TO'),
      el('h1', { class: 'hero-korea' }, 'KOREA'),
      el('p', { class: 'hero-tagline' }, 'One Country. Endless Discoveries.')),
    el('div', { class: 'hero-map', role: 'img', 'aria-label': t().heroImageAlt }),
    el('nav', { class: 'hero-journeys', 'aria-label': t().journeysTitle },
      el('a', { class: 'hero-journey', href: '#/loop' }, el('b', {}, 'THE GREAT KOREA LOOP'), el('span', {}, t().heroLoopLine), svg('arrow')),
      el('a', { class: 'hero-journey', href: '#/region/heart' }, el('b', {}, 'THE HEART OF KOREA'), el('span', {}, t().heroHeartLine), svg('arrow'))),
    el('div', { class: 'welcome-ctas hero-ctas' },
      el('a', { class: 'btn btn-primary', href: '#/home' }, el('span', { class: 'btn-label' }, t().explore), svg('arrow')),
      el('a', { class: 'btn btn-outline', href: '#/plan' }, svg('calendar'), t().plan)),
    el('p', { class: 'hero-philosophy' }, 'DISCOVER · LEARN · GO'),
  );
  main.replaceChildren(view);
}

// Previous Welcome (SEOUL_WELCOME_FINAL_V1), kept unchanged so the approved design can be restored in one line.
function renderWelcomeSeoul() {
  const view = el('section', { class: 'welcome' },
    header(),
    el('div', { class: 'welcome-body' },
      el('p', { class: 'welcome-to' }, t().welcomeTo),
      el('h1', {}, displayTitle(t().korea, 'welcome-korea')),
      el('p', { class: 'welcome-sub' }, t().welcomeSub[0], el('br'), t().welcomeSub[1]),
      el('div', { class: 'welcome-ctas' },
        el('a', { class: 'btn btn-primary', href: '#/home' }, el('span', { class: 'btn-label' }, t().explore), svg('arrow')),
        el('a', { class: 'btn btn-outline', href: '#/plan' }, svg('calendar'), t().plan),
      ),
    ),
    el('p', { class: 'welcome-foot' }, t().bgPending),
  );
  main.replaceChildren(view);
}

/* ---------- Plan My Korea Trip (device-only checklist) ---------- */
const p = () => S.plan;
const loc = (v) => pick(v, lang);
// Original data fields named like title_en / title_ko.
const fieldIn = (obj, base) => obj?.[`${base}_${lang}`] ?? obj?.[`${base}_en`] ?? '';
let planDraft = null; // unsaved trip form values kept across a language switch
// HELLO VOYAGER GLOBAL design rule (BOSS × ROMI, 2026.12.08): PENDING is an internal review mark. It stays in the data
// and the tests, but never appears on the user screen, and content not yet checked against an official source is held back.
const HIDE_UNVERIFIED = true;
const pendingTag = () => null;
const isPublicTip = (tip) => !HIDE_UNVERIFIED || tip.status !== STATUS.PENDING;

let trip = null;
const getTrip = () => (trip ??= loadTrip(storage));

// Data text that exists only in English in the original files → current language from the overlay (English if missing).
function itemNote(item) {
  const [kind, key] = item.id.split(':');
  if (kind === 'byg') return dx(['before_you_go', key, 'rule_summary'], item.note);
  if (kind === 'sos') return dx(['safety', 'numbers', key, 'disclaimer'], item.note);
  if (item.serviceId) return dx(['services', item.serviceId, 'notes'], item.note);
  if (kind === 'f24') return dx(['first_24_hours', key, 'estimated_duration_reference'], item.note);
  return item.note;
}
function stepNames() {
  return {
    actions: (step) => dx(['first_24_hours', step.step_id, 'actions'], step.actions),
    airport: (option) => dx(['airports', option.airport_code], null),
    service: (service) => (lang === 'en' ? null : pick(service.name, lang)),
  };
}

function planShell(...sections) {
  const view = el('section', { class: 'detail plan' },
    el('div', { class: 'detail-top' },
      el('a', { class: 'back', href: '#/', 'aria-label': t().back }, svg('back')),
      el('span', { class: 'spacer' }),
      langPill(),
    ),
    el('div', { class: 'detail-head' }, el('span', { class: 'badge tint-butter' }, svg('calendar')), el('h1', {}, p().title)),
    ...sections,
    // BOSS 2026.12.07: on the planner the quick menu sits at the end of the page, so it never covers buttons, notes or form fields.
    bottomNav(false),
  );
  main.replaceChildren(view);
  window.scrollTo(0, 0);
}

function field(id, text, control) {
  return el('div', { class: 'field' }, el('label', { for: id }, text), control, el('p', { class: 'field-error', id: `${id}-err`, 'aria-live': 'polite' }));
}

function select(id, options, value) {
  return el('select', { id, name: id },
    el('option', { value: '' }, p().choose),
    options.map((o) => el('option', { value: o.value, selected: o.value === value ? 'selected' : null }, o.text)));
}

function renderPlanForm() {
  const prof = planDraft ?? getTrip().profile ?? {};
  planDraft = null;
  const form = el('form', { class: 'panel plan-form', novalidate: 'novalidate' },
    el('p', { class: 'note' }, p().intro),
    field('passportCountry', p().passport, el('input', { id: 'passportCountry', name: 'passportCountry', type: 'text', autocomplete: 'country-name', placeholder: p().passportPh, value: prof.passportCountry ?? '' })),
    field('purpose', p().purpose, select('purpose', PURPOSES.map((x) => ({ value: x.id, text: listLabel('purposes', x.id, x) })), prof.purpose)),
    el('div', { class: 'field-row' },
      field('arrivalDate', p().arrival, el('input', { id: 'arrivalDate', name: 'arrivalDate', type: 'date', value: prof.arrivalDate ?? '' })),
      field('departureDate', p().departure, el('input', { id: 'departureDate', name: 'departureDate', type: 'date', value: prof.departureDate ?? '' })),
    ),
    field('arrivalAirport', p().airport, select('arrivalAirport', AIRPORTS.map((x) => ({ value: x.code, text: listLabel('airports', x.code, x) })), prof.arrivalAirport)),
    el('button', { class: 'btn btn-primary', type: 'submit' }, el('span', { class: 'btn-label' }, p().build), svg('arrow')),
    el('p', { class: 'privacy' }, p().privacy),
  );
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const values = Object.fromEntries(new FormData(form));
    values.passportCountry = String(values.passportCountry ?? '').trim();
    const errors = validateProfile(values);
    form.querySelectorAll('.field-error').forEach((n) => { n.textContent = ''; });
    form.querySelectorAll('[aria-invalid]').forEach((n) => n.removeAttribute('aria-invalid'));
    if (errors.length) {
      for (const key of errors) {
        const target = key === 'departureBeforeArrival' ? 'departureDate' : key;
        form.querySelector(`#${target}-err`).textContent = p().errors[key];
        form.querySelector(`#${target}`).setAttribute('aria-invalid', 'true');
      }
      form.querySelector('[aria-invalid]')?.focus();
      return;
    }
    trip = { profile: values, checked: getTrip().checked ?? {} };
    if (!saveTrip(storage, trip)) toast(p().storageFail);
    if (location.hash === '#/plan') renderPlan(); else location.hash = '#/plan';
  });
  planShell(form);
}

function sourceLine(source) {
  if (!source?.url) return null; // no checked source yet: nothing to show (the PENDING mark stays internal)
  return el('p', { class: 'source' },
    `${p().source}: `, el('a', { href: source.url, target: '_blank', rel: 'noopener noreferrer' }, source.title ?? new URL(source.url).hostname),
    source.verifiedAt ? ` · ${p().verified}: ${source.verifiedAt}` : null);
}

function planItem(item, onToggle) {
  const id = `chk-${item.id.replace(/[^a-z0-9]/gi, '-')}`;
  const checked = Boolean(getTrip().checked[item.id]);
  return el('li', { class: `plan-item${checked ? ' is-done' : ''}` },
    el('input', { type: 'checkbox', id, checked: checked ? 'checked' : null, onchange: (e) => onToggle(item, e.target.checked, e.target.closest('li')) }),
    el('div', { class: 'plan-body' },
      el('label', { for: id }, loc(item.title)),
      item.actions?.length ? el('ul', { class: 'plan-actions' }, item.actions.map((a) => el('li', {}, a))) : null,
      item.note ? el('p', { class: 'plan-note' }, itemNote(item)) : null,
      item.timing === 'PENDING' ? el('p', { class: 'plan-timing' }, p().timingPending) : null,
      item.officialUrl ? el('a', { class: 'go plan-go', href: item.officialUrl, target: '_blank', rel: 'noopener noreferrer' }, p().open, svg('external')) : null,
      sourceLine(item.source),
    ));
}

function fmtDate(value) {
  if (!value) return '';
  const [y, m, d] = value.split('-').map(Number);
  return new Intl.DateTimeFormat(locale(), { year: 'numeric', month: 'short', day: 'numeric', weekday: 'short', timeZone: 'UTC' }).format(new Date(Date.UTC(y, m - 1, d)));
}

function renderPlan({ edit = false } = {}) {
  const current = getTrip();
  if (edit || !current.profile || validateProfile(current.profile).length) return renderPlanForm();
  const prof = current.profile;
  const plan = buildPlan(prof, data, stepNames());

  const bar = el('span', { class: 'progress-fill' });
  const barText = el('p', { class: 'progress-text' });
  const updateProgress = () => {
    const pr = progress(plan, getTrip().checked);
    bar.style.width = `${pr.percent}%`;
    barText.textContent = `${pr.percent}% · ${p().progress(pr.done, pr.total)}`;
  };
  const onToggle = (item, value, li) => {
    const tr = getTrip();
    const next = { ...tr.checked };
    if (value) next[item.id] = true; else delete next[item.id];
    tr.checked = next;
    if (!saveTrip(storage, tr)) toast(p().storageFail);
    li.classList.toggle('is-done', value);
    updateProgress();
  };

  const days = Math.round((Date.parse(prof.departureDate) - Date.parse(prof.arrivalDate)) / 86400000) + 1;
  const purpose = PURPOSES.find((x) => x.id === prof.purpose);
  const airport = AIRPORTS.find((x) => x.code === prof.arrivalAirport);

  const summary = el('section', { class: 'panel plan-summary' },
    el('dl', {},
      el('div', {}, el('dt', {}, p().passport), el('dd', {}, prof.passportCountry)),
      el('div', {}, el('dt', {}, p().purpose), el('dd', {}, listLabel('purposes', purpose?.id, purpose))),
      el('div', {}, el('dt', {}, `${p().arrival} → ${p().departure}`), el('dd', {}, `${fmtDate(prof.arrivalDate)} → ${fmtDate(prof.departureDate)} · ${p().stayDays(days)}`)),
      el('div', {}, el('dt', {}, p().airport), el('dd', {}, listLabel('airports', airport?.code, airport))),
    ),
    el('div', { class: 'progress', role: 'presentation' }, bar),
    barText,
    el('div', { class: 'plan-buttons' },
      el('a', { class: 'btn btn-outline btn-small', href: '#/plan/edit' }, p().edit),
      el('button', { class: 'btn-text', type: 'button', onclick: () => {
        if (!window.confirm(p().resetConfirm)) return;
        clearTrip(storage); trip = { profile: null, checked: {} }; renderPlan();
      } }, p().reset),
    ),
    el('p', { class: 'privacy' }, p().privacy),
  );

  const stageViews = plan.stages.map((stage) => {
    const when = stage.date ? fmtDate(stage.date) : stage.range ? `${fmtDate(stage.range[0])} → ${fmtDate(stage.range[1])}` : '';
    return el('section', { class: `panel plan-stage stage-${stage.id}` },
      el('h2', {}, listLabel('stages', stage.id, stage), when ? el('small', {}, when) : null),
      stage.id === 'before_departure' ? el('p', { class: 'note visa-note' }, p().visaNote) : null,
      stage.countdown ? el('div', { class: 'countdown' },
        el('ol', {}, stage.countdown.map((c) => el('li', {}, el('b', {}, c.label), el('span', {}, fmtDate(c.date))))),
        el('p', { class: 'plan-timing' }, p().countdownPending)) : null,
      stage.items.length
        ? el('ul', { class: 'plan-list' }, stage.items.map((item) => planItem(item, onToggle)))
        : el('p', { class: 'plan-timing' }, p().emptyStage),
    );
  });

  const pendingView = el('section', { class: 'panel plan-pending' },
    el('h2', {}, p().pendingTitle),
    el('p', { class: 'note' }, p().pendingNote),
    el('ul', {}, PENDING_TOPICS.map((topic) => el('li', {}, listLabel('pendingTopics', topic.id, topic)))),
  );

  planShell(summary, ...stageViews, HIDE_UNVERIFIED ? null : pendingView);
  updateProgress();
}

/* ---------- Home ---------- */
// EXPLORE KOREA (BOSS × ROMI, 2026.12.08): English title on every menu card; in another language its local name sits below.
const localName = (menu) => (lang === 'en' ? null : S.menusLocal?.[menu.id] ?? pick(menu.label, lang));
function menuCard(menu) {
  const local = localName(menu);
  return el('a', { class: `menu-card tint-${menu.tint}`, href: `#/menu/${menu.id}` }, svg(menu.icon), el('span', { class: 'label', lang: 'en' }, label(menu)),
    local && local !== label(menu) ? el('span', { class: 'menu-local' }, local) : null);
}

// bilingual (ROMI GYEONGJU design 2026.12.09): local name on top, English below; SOS stays one word.
// ROMI 2026.12.09: one bottom menu on every page (Korean + English labels, full-width bar). The English label of the events tab is shortened so it never wraps to a third line.
const NAV_EN_SHORT = { events_festivals: 'Festivals' };
function bottomNav(fixed = false, { bilingual = true } = {}) {
  const local = (menu) => (bilingual && !menu.sos ? localName(menu) : null);
  return el('nav', { class: `bottom-nav${fixed ? ' is-fixed' : ''}${bilingual ? ' nav-bilingual' : ''}`, 'aria-label': t().quickMenu },
    BOTTOM_MENUS.map((menu) => el('a', { class: `nav-item${menu.sos ? ' nav-sos' : ''}`, href: `#/menu/${menu.id}` }, svg(menu.icon),
      local(menu) && local(menu) !== label(menu) ? el('span', { class: 'nav-local' }, local(menu)) : null,
      el('span', bilingual ? { lang: 'en' } : {}, bilingual && NAV_EN_SHORT[menu.id] && lang !== 'en' ? NAV_EN_SHORT[menu.id] : label(menu)))),
  );
}

// Background photo credit (KOGL Type 1 requires the source); shown small under the menu.
function homeCredit() {
  const b = photos?.backgrounds?.home;
  if (!b?.author || !String(b.source_url ?? '').startsWith('https://')) return null;
  return el('p', { class: 'photo-credit home-credit' }, el('a', { href: b.source_url, target: '_blank', rel: 'noopener noreferrer' }, `© ${b.author}`), ' · ',
    el('a', { href: b.license_url, target: '_blank', rel: 'noopener noreferrer license' }, b.license));
}

let lastQuery = '';
function renderHome() {
  const grid = el('nav', { class: 'menu-grid', 'aria-label': t().explore });
  const fill = (query) => {
    lastQuery = query;
    const q = query.trim().toLowerCase();
    const items = q ? ALL_MENUS.filter((m) => `${m.label.en} ${m.label.ko} ${S.menus?.[m.id] ?? ''}`.toLowerCase().includes(q)) : MAIN_MENUS;
    grid.replaceChildren(...(items.length
      ? items.map((m) => (m.tint ? menuCard(m) : menuCard({ ...m, tint: m.sos ? 'rose' : 'sky' })))
      : [el('p', { class: 'empty-search' }, t().noMatch(query))]));
  };
  const input = el('input', { type: 'search', placeholder: t().searchPh, 'aria-label': t().search, autocomplete: 'off', value: lastQuery,
    oninput: (e) => fill(e.target.value) });
  const view = el('section', { class: 'home' },
    header({ home: true }),
    el('h1', { class: 'home-title' }, displayTitle('Explore Korea', 'home-display') /* brand title stays English in both languages, as in the official design */),
    el('p', { class: 'home-tagline', lang: 'en' }, t().homeTagline),
    el('div', { class: 'search', role: 'search' }, svg('search'), input,
      el('button', { class: 'mic', type: 'button', 'aria-label': t().mic, onclick: () => toast(t().voice) }, svg('mic'))),
    grid,
    bottomNav(false),
    homeCredit(),
  );
  fill(lastQuery);
  main.replaceChildren(view);
}

/* ---------- Detail ---------- */
const byId = (list, key, id) => list.find((x) => x[key] === id);

function serviceItem(service) {
  const name = pick(service.name, lang) ?? service.service_id;
  const sub = service.phone_number ? `☎ ${service.phone_number}` : new URL(service.official_url).hostname.replace(/^www\./, '');
  return el('li', { class: 'service' },
    el('div', {}, el('b', {}, name), el('small', {}, sub)),
    el('a', { class: 'go', href: service.official_url, target: '_blank', rel: 'noopener noreferrer', 'aria-label': `${t().open}: ${name}` }, t().open, svg('external')),
  );
}

function cardItem(card) {
  return el('li', { class: 'card-show' },
    el('b', {}, pick(card.title, lang)),
    el('p', { class: 'ko', lang: 'ko' }, card.display_text?.ko ?? ''),
    el('p', { class: 'en', lang: 'en' }, card.display_text?.en ?? ''),
    el('div', { class: 'card-actions' },
      el('button', { class: 'btn-text card-full-btn', type: 'button', onclick: () => openCardFull(card) }, t().showFull),
      card.display_text?.ko ? el('button', { class: 'btn-text card-full-btn', type: 'button', onclick: () => copyKorean(card.display_text.ko) }, t().copyKo) : null),
  );
}

async function copyKorean(text) {
  try {
    if (navigator.clipboard?.writeText) await navigator.clipboard.writeText(text);
    else {
      const area = el('textarea', { readonly: 'readonly', style: 'position:fixed;opacity:0' }); area.value = text;
      document.body.append(area); area.select(); const ok = document.execCommand('copy'); area.remove(); if (!ok) throw new Error('copy');
    }
    toast(t().copied);
  } catch { toast(t().copyFail); }
}

/* ---------- VOYAGER Tips (Travel Tips) ---------- */
let tipsCache = null; // null = not loaded, [] = file missing or empty
async function loadTips() {
  if (tipsCache) return tipsCache;
  try { tipsCache = normalizeTips(applyEditorial(null, await readJson(TIPS_PATH), editorial).tips).filter(isPublicTip); } catch { tipsCache = []; }
  return tipsCache;
}

// GEMINI original has no title_ko: the title in the current language comes from the overlay (English if missing).
const tipInLang = (tip) => (lang === 'en' || tip.title?.[lang] ? tip
  : { ...tip, title: { ...tip.title, [lang]: dx(['tips', tip.id], null) ?? tip.title?.en } });

function tipItem(tip) {
  const title = loc(tip.title) ?? tip.id;
  const body = pick(tip.body, lang) ?? tip.body?.ko;
  // BOSS compact pass (2026.12.07): title and status always visible; tap to open the rest (nothing removed).
  return el('li', { class: `tip status-${tip.status.toLowerCase()}` }, el('details', { class: 'fold' },
    el('summary', { class: 'tip-head' }, el('b', {}, title), el('span', { class: `tip-badge badge-${tip.status.toLowerCase()}` }, t().statusLabel[tip.status])),
    body ? el('p', {}, body) : null,
    tip.status === STATUS.PENDING ? el('p', { class: 'tip-warn' }, tip.source.url ? t().sourceNotChecked : t().notChecked) : null,
    tip.definitive ? null : el('p', { class: 'tip-warn' }, t().notDefinitive),
    tip.help.ko ? el('div', { class: 'tip-help' },
      el('p', { class: 'ko', lang: 'ko' }, tip.help.ko),
      tip.help.en ? el('p', { class: 'en', lang: 'en' }, tip.help.en) : null,
      el('div', { class: 'card-actions' },
        el('button', { class: 'btn-text card-full-btn', type: 'button', onclick: () => openCardFull({ title: tip.title, display_text: { ko: tip.help.ko, en: tip.help.en ?? '' } }) }, t().showFull),
        el('button', { class: 'btn-text card-full-btn', type: 'button', onclick: () => copyKorean(tip.help.ko) }, t().copyKo))) : null,
    tip.source.url ? el('p', { class: 'source' }, `${p().source}: `, el('a', { href: tip.source.url, target: '_blank', rel: 'noopener noreferrer' }, tip.source.title ?? new URL(tip.source.url).hostname), tip.verifiedAt ? ` · ${t().researchCheck(tip.verifiedAt)}` : '') : null,
    tip.liveUserTested ? el('p', { class: 'source' }, t().liveTested) : null,
  ));
}

function tipsPanel(menuLabel = null, { searchHost = null } = {}) {
  const list = el('ul', { class: 'tips-list' });
  const count = el('p', { class: 'note' });
  const input = el('input', { type: 'search', placeholder: t().tipsSearch, 'aria-label': t().tipsSearch, autocomplete: 'off' });
  const box = el('div', { class: 'search tips-search', role: 'search' }, svg('search'), input);
  const section = panel(t().tipsTitle, el('p', { class: 'note' }, '…'));
  if (!menuLabel) section.id = 'tips-list';
  loadTips().then((allTips) => {
    // ROMI 2026.12.09: the backup-phone advice lives once, in the pre-departure card (BYG_03); the tip VT_KR_048 and the backup panel no longer repeat it.
    const tips = (menuLabel ? allTips.filter((tip) => tip.category === menuLabel) : allTips).filter((tip) => tip.id !== 'VT_KR_048').map(tipInLang);
    if (menuLabel && !tips.length) { section.remove(); return; }
    if (!tips.length) { section.replaceChildren(el('h2', {}, t().tipsTitle), el('p', { class: 'plan-timing' }, t().tipsPending)); return; }
    const fill = () => {
      const found = searchTips(tips, input.value);
      count.textContent = t().tipsCount(found.length, tips.length);
      list.replaceChildren(...(found.length ? found.map(tipItem) : [el('li', { class: 'empty-search' }, t().tipsNone(input.value))]));
    };
    input.addEventListener('input', fill);
    if (searchHost && !menuLabel) searchHost.replaceChildren(box);
    section.replaceChildren(...[el('h2', {}, t().tipsTitle), menuLabel || searchHost ? null : box, count, list].filter(Boolean));
    fill();
  });
  return section;
}

// Large display for showing a card to staff, police or medical workers (works offline once cached).
function openCardFull(card) {
  const opener = document.activeElement;
  const close = () => { scrim.remove(); main.inert = false; document.removeEventListener('keydown', onKey); opener?.focus?.(); };
  // The close button is the only control: keep Tab inside the dialog, Escape closes it.
  const onKey = (e) => { if (e.key === 'Escape') close(); else if (e.key === 'Tab') { e.preventDefault(); scrim.querySelector('.close').focus(); } };
  const scrim = el('div', { class: 'card-full', role: 'dialog', 'aria-modal': 'true', 'aria-label': pick(card.title, lang) },
    el('button', { class: 'close', type: 'button', 'aria-label': t().close, onclick: close }, svg('close')),
    el('p', { class: 'card-full-ko', lang: 'ko' }, card.display_text?.ko ?? ''),
    el('p', { class: 'card-full-en', lang: 'en' }, card.display_text?.en ?? ''),
  );
  document.body.append(scrim);
  main.inert = true; // background not reachable by keyboard or screen readers while the card is open
  document.addEventListener('keydown', onKey);
  scrim.querySelector('.close').focus();
}

function panel(title, ...body) {
  return el('section', { class: 'panel' }, title ? el('h2', {}, title) : null, ...body);
}

function servicesFor(menu) {
  const dataMenu = menu.dataMenu ? byId(data.menus.menus, 'menu_id', menu.dataMenu) : null;
  const ids = [...(dataMenu?.service_ids ?? []), ...(menu.extraServices ?? [])];
  return [...new Set(ids)].map((id) => byId(data.services.services, 'service_id', id)).filter(Boolean)
    .filter((s) => !(menu.id === 'help_sos' && ['KR_SOS_112', 'KR_SOS_119', 'KR_HELP_1330'].includes(s.service_id)))
    .filter((s) => !(MAP_QUICK[menu.id] && s.service_id.startsWith('KR_MAP_'))); // shown in the map panel instead
}

function cardsFor(menu) {
  const dataMenu = menu.dataMenu ? byId(data.menus.menus, 'menu_id', menu.dataMenu) : null;
  const ids = [...(dataMenu?.show_card_ids ?? []), ...(menu.showCards ?? [])];
  return [...new Set(ids)].map((id) => byId(data.showCards.cards, 'card_id', id)).filter(Boolean);
}

function sosPanel() {
  const numbers = data.safety.single_source_emergency_numbers.map((n) =>
    el('li', {}, el('a', { class: 'sos-btn', href: `tel:${n.number}`,
      onclick: (e) => { if (!window.confirm(t().callConfirm(n.number))) e.preventDefault(); } },
      el('strong', {}, n.number),
      el('span', {}, el('b', {}, fieldIn(n, 'label')), el('small', {}, dx(['safety', 'numbers', n.number, 'disclaimer'], n.disclaimer))))));
  return panel(t().emergency, el('p', {}, pick(data.safety.boss_approved_safety_statement, lang) ?? ''), el('ul', { class: 'list', style: 'margin-top:12px' }, numbers));
}

// "What's happening?": situation → what to do, which number, which card (Help & SOS, ROMI 2026.12.07).
function sosGuidePanel() {
  const items = data.sosGuide ?? [];
  if (!items.length) return null;
  return panel(t().sosGuideTitle, el('p', { class: 'note', style: 'margin-bottom:10px' }, t().sosGuideIntro), el('ul', { class: 'list' }, items.map((item) =>
    el('li', { class: 'step' }, el('b', {}, pick(item.situation, lang) ?? ''), el('ul', {}, (item.lines?.[lang] ?? item.lines?.en ?? []).map((line) => el('li', {}, line)))))));
}

// Situation guides: transport (ROMI ③) and Daily Life / Stay / Speak & Translate (ROMI order, 2026.12.07 second session).
// Not emergency screens, so each situation folds (BOSS compact pass). Unconfirmed lines are held back (HIDE_UNVERIFIED).
// Magazine content (core lines, one VOYAGER TIP, services) shown in the current list design until BOSS approves the card design.
function situationGuidePanel(items, title, intro) {
  if (!items?.length) return null;
  const list = el('ul', { class: 'list' });
  const draw = (tipsRaw) => list.replaceChildren(...items.map((item) => {
    const pending = guideLinePending(item, tipsRaw);
    const services = (item.service_refs ?? []).map((id) => byId(data.services.services, 'service_id', id)).filter(Boolean);
    return el('li', { class: 'step', 'data-situation': String(items.indexOf(item)) }, el('details', { class: 'fold' },
      el('summary', {}, el('b', {}, pick(item.situation, lang) ?? '')),
      el('ul', {}, (item.lines?.[lang] ?? item.lines?.en ?? []).filter((_, i) => !(HIDE_UNVERIFIED && pending[i])).map((line) => el('li', {}, line))),
      item.tip ? el('p', { class: 'mag-tip guide-tip' }, el('b', {}, t().magTip), ' ', pick(item.tip, lang)) : null,
      services.length ? el('div', { class: 'mag-links guide-links' }, services.map((s) => el('a', { class: 'mag-link', href: s.official_url, target: '_blank', rel: 'noopener noreferrer' }, pick(s.name, lang), svg('external')))) : null));
  }));
  draw(null);
  readJson(TIPS_PATH).then(draw).catch(() => {});
  return panel(title, el('p', { class: 'note', style: 'margin-bottom:10px' }, intro), list);
}
const transportGuidePanel = () => { const p = situationGuidePanel(data.transportGuide, t().transportGuideTitle, t().transportGuideIntro); if (p) p.id = 'transport-guide'; return p; };
function openSituation(i, root = '#transport-guide') { // open one situation of a guide panel and bring it into view
  const li = document.querySelector(`${root} [data-situation="${i}"]`); if (!li) return;
  const d = li.querySelector('details'); if (d) d.open = true;
  li.scrollIntoView({ behavior: 'smooth', block: 'start' });
}
const menuGuidePanel = (menuId) => { const g = data.menuGuides?.[menuId]; const p = g ? situationGuidePanel(g.items, pick(g.title, lang), pick(g.intro, lang)) : null; if (p && menuId === 'speak_translate') p.id = 'speak-guide'; return p; };

function offlinePanel() {
  const status = el('p', { class: 'offline-status' }, '');
  const set = (key, ok) => { status.textContent = t()[key]; status.classList.toggle('is-ready', Boolean(ok)); };
  if (!('serviceWorker' in navigator) || !('caches' in window)) set('offlineUnsupported');
  else {
    set('offlineNotYet');
    caches.match(new URL('../country-packs/kr/safety.json', import.meta.url).href)
      .then((hit) => set(hit ? 'offlineReady' : 'offlineNotYet', hit))
      .catch(() => set('offlineNotYet'));
  }
  return panel(t().offlineTitle, status);
}

function backupPanel() {
  const g = data.safety.backup_phone_guideline;
  return panel(t().backup, el('p', { class: 'note' }, dx(['safety', 'backup_phone_guideline', 'esim_voice_limitation'], g.esim_voice_limitation)), el('ul', { class: 'list', style: 'margin-top:10px' },
    dx(['safety', 'backup_phone_guideline', 'checklist'], g.checklist).map((line) => el('li', { class: 'step' }, line))));
}

function beforePanel() {
  const p = panel(t().before, el('ul', { class: 'list' }, data.beforeYouGo.entry_items.map((item) =>
    el('li', { class: 'step' }, el('b', {}, fieldIn(item, 'title')), el('ul', {}, el('li', {}, dx(['before_you_go', item.item_id, 'rule_summary'], item.rule_summary)),
      // BOSS 2026.12.09: e-Arrival Card safety line, official government site only (no popup)
      item.service_ids?.includes('KR_ENTRY_ARRIVAL_CARD') ? el('li', { class: 'arrival-safe' }, t().arrivalFree, ' ',
        el('a', { href: 'https://www.e-arrivalcard.go.kr', target: '_blank', rel: 'noopener noreferrer' }, 'e-arrivalcard.go.kr', svg('external'))) : null)))));
  p.id = 'tips-before'; // TRAVEL TIPS K-ETA card brings it into view
  return p;
}

// ARRIVAL IN KOREA (ROMI design "인천공항 도착 가이드 UI", 2026.12.08): one plain line icon per step.
const STEP_ICONS = { STEP_01: 'passport', STEP_02: 'wifi', STEP_03: 'card', STEP_04: 'bed', STEP_05: 'check', STEP_06: 'phone' };
function arrivalHero() {
  const cover = coverPhoto('arrival', photos);
  const ai = photos?.beta_ai?.ARRIVAL_HERO; // ROMI Incheon T2 AI image (2026.12.09), internal BETA, no on-screen credit
  if (!cover && !ai?.file) return null;
  const c = cover?.credit;
  return el('figure', { class: 'arrival-hero' },
    el('img', { class: 'arrival-hero-img', src: ai?.file ?? cover.src, alt: '', decoding: 'async', width: '960', height: '480' }),
    el('figcaption', { class: 'arrival-hero-text', lang: 'en' },
      el('span', { class: 'arrival-script' }, 'Welcome to Korea'), el('b', {}, 'INCHEON AIRPORT'), el('span', { class: 'arrival-place' }, 'SEOUL, KOREA')),
    ai?.file ? null : el('p', { class: 'photo-credit arrival-credit' },
      el('a', { href: c.sourceUrl, target: '_blank', rel: 'noopener noreferrer' }, `© ${c.author}`), ' · ',
      c.licenseUrl ? el('a', { href: c.licenseUrl, target: '_blank', rel: 'noopener noreferrer license' }, c.license) : c.license));
}

function stepsPanel() {
  // Walk-through order: what now (lead) → what to do (original actions / airport transport) → helpful extras → time estimate.
  const lines = (step) => [
    step.guide_lead ? dx(['first_24_hours', step.step_id, 'guide_lead'], step.guide_lead) : null,
    ...stepLines(step, data, null, stepNames()),
    ...(step.guide_more ? dx(['first_24_hours', step.step_id, 'guide_more'], step.guide_more) : []),
    step.estimated_duration_reference ? dx(['first_24_hours', step.step_id, 'estimated_duration_reference'], step.estimated_duration_reference) : null,
  ].filter(Boolean);
  // BOSS compact pass (2026.12.07): step title + first line ("what now") visible; tap to open the remaining lines.
  return panel(t().steps, el('p', { class: 'note', style: 'margin-bottom:10px' }, t().stepsIntro), el('ul', { class: 'list arrival-steps' }, data.first24Hours.steps.map((step) => {
    const [first, ...rest] = lines(step);
    return el('li', { class: 'step' }, el('details', { class: 'fold' },
      el('summary', {}, STEP_ICONS[step.step_id] ? el('span', { class: 'step-ico' }, svg(STEP_ICONS[step.step_id])) : null,
        el('b', {}, `${step.step_number}. ${fieldIn(step, 'title')}`), first ? el('span', { class: 'fold-lead' }, first) : null),
      rest.length ? el('ul', {}, rest.map((line) => el('li', {}, line))) : null));
  })));
}

/* ---------- Maps: NAVER Map, KakaoMap, Google Maps (free web links) ---------- */
const providerText = (link, field) => S.mapProviders?.[link.provider]?.[field] ?? pick(link[field], lang);
function mapPanel(menu) {
  const links = el('ul', { class: 'list map-links' });
  const warn = el('p', { class: 'tip-warn map-warn' });
  const input = el('input', { type: 'search', placeholder: t().mapsSearchPh, 'aria-label': t().mapsSearch, autocomplete: 'off', enterkeyhint: 'search' });
  const fill = (query) => {
    const found = mapLinks(query.trim(), 'kr');
    links.replaceChildren(...found.map((l) => el('li', { class: 'service' },
      el('div', {}, el('b', {}, providerText(l, 'name')), el('small', {}, l.linkFormat === 'OFFICIAL_HOME' ? t().mapsHomeHint : providerText(l, 'role'))),
      el('a', { class: 'go', href: l.url, target: '_blank', rel: 'noopener noreferrer', 'aria-label': `${t().open}: ${providerText(l, 'name')}` }, t().open, svg('external')))));
    const pending = found.some((l) => l.linkFormat === 'PENDING_LIVE_CHECK');
    warn.textContent = pending ? t().mapsPendingFormat : '';
    warn.hidden = !pending;
  };
  input.addEventListener('input', () => fill(input.value));
  const chips = (MAP_QUICK[menu.id] ?? []).filter((key) => QUICK_PLACES[key]);
  const chipRow = chips.length ? el('div', { class: 'map-chips', role: 'group', 'aria-label': t().mapsQuick },
    chips.map((key) => { const c = QUICK_PLACES[key]; return el('button', { class: 'map-chip', type: 'button', onclick: () => { input.value = c.query; fill(c.query); } }, S.quickPlaces?.[key] ?? pick(c.label, lang)); })) : null;
  fill('');
  return el('section', { class: 'panel map-panel' },
    el('h2', {}, t().mapsTitle),
    el('p', { class: 'note' }, t().mapsNote),
    menu.sos ? el('p', { class: 'tip-warn' }, t().mapsEmergency) : null,
    el('div', { class: 'search tips-search', role: 'search' }, svg('search'), input),
    chipRow, links, warn);
}

/* ---------- Magazine detail (ROMI design · BOSS "SMALL. SIMPLE. CHIC. SMART.", 2026.12.07) ----------
   Card = photo, title, 2-3 line lead, one VOYAGER TIP, needed services. Everything else (full tips with status,
   source, Korean sentence + copy, show cards) opens under "More". Map search folds at the top. Nothing is dropped. */
function magazineCard(card, allTips) {
  const services = (card.service_refs ?? []).map((id) => byId(data.services.services, 'service_id', id)).filter(Boolean);
  const showCards = (card.card_refs ?? []).map((id) => byId(data.showCards.cards, 'card_id', id)).filter(Boolean);
  const tips = (card.tip_refs ?? []).map((id) => allTips.find((tip) => tip.id === id)).filter(Boolean).map(tipInLang);
  const more = el('details', { class: 'mag-more' },
    el('summary', {}, t().magMore),
    tips.length ? el('ul', { class: 'tips-list' }, tips.map((tip) => { const li = tipItem(tip); li.querySelector('details').open = true; return li; })) : null,
    showCards.length ? el('ul', { class: 'list mag-cards' }, showCards.map(cardItem)) : null);
  return el('article', { class: 'mag-card' },
    el('img', { class: 'mag-photo', src: card.photo, alt: '', loading: 'lazy', decoding: 'async', width: '240', height: '150' }),
    el('div', { class: 'mag-body' },
      el('h2', {}, pick(card.title, lang), ),
      el('p', { class: 'mag-lead' }, pick(card.lead, lang)),
      card.tip ? el('p', { class: 'mag-tip' }, el('b', {}, t().magTip), ' ', pick(card.tip, lang)) : null,
      services.length ? el('div', { class: 'mag-links' }, services.map((s) => el('a', { class: 'mag-link', href: s.official_url, target: '_blank', rel: 'noopener noreferrer' },
        pick(s.name, lang), svg('external')))) : null,
      more));
}

/* ---------- SEOUL TOP 100 places (ROMI CONTENT INTEGRATION, 2026.12.07) ----------
   Existing panel, chip and fold styles. Filters: restaurants / cafés, area, food or café type. All places PENDING; no photos. */
let placesCache = null;
async function loadPlaces() {
  if (placesCache) return placesCache;
  try {
    const [tags, ...files] = await Promise.all([readJson(PLACE_TAGS_PATH), ...PLACES_PATHS.map((p) => readJson(p))]);
    placesCache = { tags, places: loadPlacesFrom(files, tags, editorial?.places?.items) };
  } catch { placesCache = { tags: {}, places: [] }; }
  return placesCache;
}

function placeItem(place, tags) {
  const name = place.name[lang] ?? place.name.en ?? place.name.ko;
  const other = lang === 'ko' ? place.name.en : place.name.ko;
  const typeNames = place.types.map((k) => pick((place.kind === 'cafe' ? tags.cafe_types : tags.food_types)?.[k], lang)).filter(Boolean);
  // Neighborhood names exist only in English in the source: shown in English mode only.
  const area = pick(tags.areas?.[place.area], lang) ?? place.area;
  const meta = [lang === 'en' && place.neighborhood ? `${area} (${place.neighborhood})` : area, ...typeNames].filter(Boolean).join(' · ');
  const row = (labelText, value) => (value ? el('p', { class: 'place-row' }, el('b', {}, labelText), ' ', value) : null);
  // FOOD & CAFÉS (BOSS 2026.12.09): reviews/menus/prices on NAVER Place search instead of NAVER Map; Google Maps search
  // and KakaoMap directions stay.
  const all = placeMapLinks(place);
  const q = place.mapQuery || place.name.ko || place.name.en;
  const lk = (href, label) => el('a', { class: 'mag-link', href, target: '_blank', rel: 'noopener noreferrer', 'aria-label': `${t().open}: ${label} · ${name}` }, label, svg('external'));
  const links = [lk(`https://m.place.naver.com/place/list?query=${encodeURIComponent(q)}`, 'NAVER Place'),
    ...['google', 'kakao'].map((id) => all.find((l) => l.provider === id)).filter(Boolean).map((l) => lk(l.url, providerText(l, 'name')))];
  return el('li', { class: 'tip place' }, el('details', { class: 'fold' },
    el('summary', { class: 'tip-head place-head' },
      el('span', {}, el('b', {}, name), other ? el('small', { class: 'place-other' }, other) : null, el('small', { class: 'place-meta' }, meta)),
      null),
    el('p', {}, pick(place.tagline, lang)),
    // ROMI order: why visit, signature dishes, price, solo, nearby. Edited KO/EN; original English if not edited.
    row(t().pWhy, place.why[lang] ?? place.why.en),
    row(t().pSignature, (place.signatureText[lang] ?? place.signatureText.en ?? place.signature).join(' · ')),
    row(t().pCost, costText(place.cost, lang)),
    place.solo === null ? null : row(t().pSolo, place.solo ? t().pSoloYes : t().pSoloNo),
    row(t().pNearby, (place.nearbyText[lang] ?? place.nearbyText.en ?? place.nearby).join(' · ')),
    // Unedited original fields (hours etc.) stay available, folded and marked unchecked.
    // BOSS 2026.12.09 (option B): Korean mode shows only reviewed fields; the English original and any PENDING note never appear on screen.
    lang === 'en' && [place.hours, place.bestTime, place.subway, place.foreignerTips].map(scrubPending).some(Boolean) ? el('details', { class: 'place-raw' },
      el('summary', {}, t().pRawTitle),
      row(t().pHours, scrubPending(place.hours)), row(t().pBest, scrubPending(place.bestTime)), row(t().pSubway, scrubPending(place.subway)), row(t().pForeigner, scrubPending(place.foreignerTips))) : null,
    place.addressKo ? el('p', { class: 'place-row' }, el('b', {}, t().pAddress), ' ', el('span', { lang: 'ko' }, place.addressKo), ' ',
      el('button', { class: 'btn-text card-full-btn', type: 'button', onclick: () => copyKorean(place.addressKo) }, t().pCopyAddr)) : null,
    el('p', { class: 'note place-review-note' }, t().foodReviewNote),
    el('div', { class: 'mag-links' }, links),
    scrubPending(place.source) ? el('p', { class: 'source' }, `${t().pSource}: ${scrubPending(place.source)}`) : null));
}

// Internal review notes (PENDING / ANTI) are removed from anything shown to travellers.
function scrubPending(text) {
  if (typeof text !== 'string') return text;
  const out = text.replace(/s*([^()]*(PENDING|ANTI)[^()]*)/g, '').replace(/[^.;]*(PENDING|ANTI)[^.;]*[.;]?s*/g, '').trim();
  return out || null;
}

function placesPanel() {
  const state = { kind: 'all', area: 'all', type: 'all', limit: 8 };
  const count = el('p', { class: 'note' });
  const list = el('ul', { class: 'tips-list' });
  const filters = el('div');
  const more = el('button', { class: 'btn-text card-full-btn', type: 'button', onclick: () => { state.limit += 8; fill(); } }, t().placesMore);
  const section = panel(t().placesTitle, el('p', { class: 'note' }, t().placesNote), filters, count, list, more);
  let loaded = { tags: {}, places: [] };
  const chipRow = (labelText, options, key) => el('div', { class: 'map-chips', role: 'group', 'aria-label': labelText },
    options.map(([value, text]) => el('button', { class: 'map-chip', type: 'button', 'aria-pressed': String(state[key] === value),
      onclick: () => { state[key] = value; if (key === 'kind') state.type = 'all'; state.limit = 8; fill(); } }, text)));
  function fill() {
    const { tags, places } = loaded;
    const inKind = filterPlaces(places, { kind: state.kind });
    const areas = [...new Set(inKind.map((p) => p.area))].filter((a) => tags.areas?.[a]);
    const typeSet = state.kind === 'cafe' ? tags.cafe_types : state.kind === 'food' ? tags.food_types : null;
    filters.replaceChildren(
      chipRow(t().placesTitle, [['all', t().placesAll], ['food', t().placesFood], ['cafe', t().placesCafe]], 'kind'),
      chipRow(t().pFilterArea, [['all', t().placesAllAreas], ...areas.map((a) => [a, pick(tags.areas[a], lang)])], 'area'),
      typeSet ? chipRow(t().pFilterType, [['all', t().placesAllTypes], ...Object.entries(typeSet).map(([k, v]) => [k, pick(v, lang)])], 'type') : '');
    const found = filterPlaces(places, state);
    count.textContent = `${found.length}${t().placesUnit}`;
    list.replaceChildren(...(found.length ? found.slice(0, state.limit).map((p) => placeItem(p, tags)) : [el('li', { class: 'empty-search' }, t().placesNone)]));
    more.hidden = found.length <= state.limit;
  }
  loadPlaces().then((result) => { loaded = result; if (!loaded.places.length) section.remove(); else fill(); });
  section.id = 'food-places';
  section.setFilter = (patch) => { Object.assign(state, { kind: 'all', area: 'all', type: 'all' }, patch, { limit: 8 }); fill(); section.scrollIntoView({ behavior: 'smooth', block: 'start' }); };
  return section;
}

/* ---------- FOOD & CAFÉS (ROMI design "한국 미식과 카페 여행 가이드", BOSS & ROMI approved 2026.12.09) ----------
   Same system as TRANSPORT: photo hero (Food & Cafés / TASTE KOREA), one white panel with the map bar, five equal food
   cards, Find by Region (the list's district filter) and four tiles. Below: the existing 40-place list with its filters,
   the map search and the food guide cards, unchanged. */
function foodHero() {
  const hero = heroPhoto('food', photos); const d = editorial.food_design;
  const ai = photos?.beta_ai?.FOOD_HERO; // BOSS photo + ROMI AI retouch (2026.12.09), internal BETA, no on-screen credit
  return el('header', { class: 'city43-hero tr43-hero food43-hero' },
    ai?.file ? el('img', { class: 'city43-hero-img', src: ai.file, alt: '', decoding: 'async', width: '1280', height: '960' }) : hero ? el('img', { class: 'city43-hero-img', src: hero.src, alt: '', decoding: 'async', width: '1280', height: '960' }) : null,
    el('div', { class: 'city43-top' },
      el('a', { class: 'city43-back', href: '#/home', 'aria-label': t().back }, svg('back')),
      header({ home: true })),
    el('div', { class: 'tr43-title' },
      el('h1', {}, el('span', { class: 'tr43-badge', 'aria-hidden': 'true' }, svg('food')), el('span', { lang: 'en' }, 'Food & Cafés')),
      el('p', { class: 'tr43-kicker', lang: 'en' }, 'TASTE KOREA'),
      el('p', { class: 'tr43-line' }, pick(d.tagline, lang))));
}
function foodDesign(places, mapFold, guide) {
  const d = editorial.food_design;
  const go = (x) => x.filter ? places?.setFilter?.(x.filter)
    : x.maps ? mapSheet({ id: x.id, name: { ko: x.name, en: x.name }, maps: x.maps })
      : x.guide ? guide?.scrollIntoView({ behavior: 'smooth', block: 'start' }) : null;
  const openMap = () => { if (!mapFold) return; mapFold.open = true; mapFold.scrollIntoView({ behavior: 'smooth', block: 'start' }); };
  const card = (f) => { const ai = photos?.beta_ai?.[f.id]; const photo = ai?.file ? { src: ai.file } : card43Photo(f.id, photos); // BOSS+ROMI approved cafe photo wins (internal record, no credit)
    return el('button', { type: 'button', class: 'tr43-mode', onclick: () => go(f) },
      photo ? el('img', { src: photo.src, alt: '', loading: 'lazy', decoding: 'async', width: '800', height: '600' }) : el('span', { class: 'tr43-ph' }, svg(f.icon)),
      el('span', { class: 'tr43-mode-body' },
        el('span', { class: 'tr43-mode-name' }, el('span', { class: 'tr43-ic', 'aria-hidden': 'true' }, svg(f.icon)), el('b', { lang: 'en' }, f.name)),
        el('span', { class: 'tr43-mode-line' }, pick(f.line, lang), svg('chevron', 'chev-right')))); };
  const regions = el('div', { class: 'food43-regions', role: 'group', 'aria-label': t().foodRegion });
  loadPlaces().then(({ tags, places: list }) => {
    const areas = [...new Set(list.map((p) => p.area))].filter((a) => tags.areas?.[a]);
    regions.replaceChildren(el('button', { type: 'button', class: 'food43-chip is-all', onclick: () => places?.setFilter?.({}) }, t().placesAllAreas),
      ...areas.map((a) => el('button', { type: 'button', class: 'food43-chip', onclick: () => places?.setFilter?.({ area: a }) }, pick(tags.areas[a], lang))));
  });
  const tile = (x) => el('div', { class: 'tr43-tile' }, el('button', { type: 'button', class: 'tr43-tile-main', onclick: () => go(x) }, svg(x.icon), el('b', { lang: 'en' }, x.title), el('span', {}, pick(x.line, lang))));
  const shots = d.foods.filter((f) => !photos?.beta_ai?.[f.id]).map((f) => [f.name, card43Photo(f.id, photos)]).filter(([, p]) => p);
  const hero = heroPhoto('food', photos);
  return el('section', { class: 'tr43-panel food43-panel' },
    el('button', { type: 'button', class: 'food43-mapbar', onclick: openMap },
      el('span', { class: 'food43-mapic', 'aria-hidden': 'true' }, svg('map')),
      el('span', {}, el('b', { lang: 'en' }, d.map.title), el('small', {}, pick(d.map.line, lang))), svg('chevron', 'chev-right')),
    el('h2', { lang: 'en' }, d.must.title),
    el('p', { class: 'tr43-sub' }, pick(d.must.line, lang)),
    el('div', { class: 'tr43-modes' }, ...d.foods.map(card)),
    el('h3', { class: 'food43-h3' }, svg('mappin'), el('span', { lang: 'en' }, 'Find by Region')),
    regions,
    el('div', { class: 'tr43-tiles' }, ...d.tiles.map(tile)),
    el('p', { class: 'photo-credit tr43-credits' }, `${t().photoCredits}: `,
      ...[...(hero && !photos?.beta_ai?.FOOD_HERO ? [['Food & Cafés', hero]] : []), ...shots].flatMap(([label, p], i) => [i ? ' / ' : null, el('span', {}, `${label} `, ...creditLink(p.credit))]).filter(Boolean)));
}

function renderMagazine(menu, cards, badge) {
  const grid = el('div', { class: 'mag-grid' });
  loadTips().then((allTips) => grid.replaceChildren(...cards.map((card) => magazineCard(card, allTips))));
  const mapFold = MAP_QUICK[menu.id] ? el('details', { class: 'panel mag-map' }, el('summary', {}, svg('map'), el('span', {}, t().magMapFold)), mapPanel(menu)) : null;
  const pending = !HIDE_UNVERIFIED && menu.pendingServices?.length ? el('p', { class: 'mag-pending' }, `${t().pendingServices}: `,
    ...menu.pendingServices.flatMap((key) => [S.pendingServices?.[key] ?? loc(PENDING_SERVICES[key]?.label) ?? key, ' ', pendingTag()])) : null;
  const places = menu.id === 'food_cafe' ? placesPanel() : null;
  const food43 = menu.id === 'food_cafe' && editorial?.food_design?.foods?.length;
  if (food43) grid.id = 'food-guide';
  const view = food43
    ? el('section', { class: 'detail magazine city43 tr43 food43' }, foodHero(), foodDesign(places, mapFold, grid),
      places, mapFold, grid, el('p', { class: 'mag-note' }, t().magNote), pending, bottomNav(true, { bilingual: true }))
    : el('section', { class: 'detail magazine' },
      el('div', { class: 'detail-top' }, el('a', { class: 'back', href: '#/home', 'aria-label': t().back }, svg('back')), el('span', { class: 'spacer' }), langPill()),
      el('div', { class: 'detail-head' }, badge, el('h1', {}, label(menu))),
      mapFold, places, grid,
      el('p', { class: 'mag-note' }, t().magNote), pending,
      bottomNav(true));
  main.replaceChildren(view);
  window.scrollTo(0, 0);
}

/* ---------- FROM SCREEN TO REAL LIFE (JULIE card design, ROMI order, 2026.12.08) — K-Experience only ----------
   Existing magazine card: photo on the left (one at most, placeholder until rights are confirmed), work title,
   real place, one line of story; map links below. No prices, no unverified filming details. */
// One card screen per editorial block. K-Experience reads MISSION_02/03; the others read every mission original,
// because Top Picks, Four Seasons and Shopping link IDs that live in other missions (no record is copied).
const CARD_SCREENS = {
  screen: { key: 'screen_cards', paths: SCREEN_PATHS, intro: 'screenIntro', note: 'screenNote' },
  seasons: { key: 'season_cards', paths: ALL_ORIGINAL_PATHS, intro: 'seasonIntro', note: 'seasonNote' },   // MISSION_06
  picks: { key: 'top_picks', paths: ALL_ORIGINAL_PATHS, intro: 'picksIntro', note: 'picksNote' },          // MISSION_07
  shopping: { key: 'shopping_cards', paths: ALL_ORIGINAL_PATHS },                                          // MISSION_05
};
const screenCache = {};
async function loadScreen(cfg = CARD_SCREENS.screen) {
  if (screenCache[cfg.key]) return screenCache[cfg.key];
  try { screenCache[cfg.key] = loadScreenCards(await Promise.all(cfg.paths.map((p) => readJson(p))), editorial?.[cfg.key], photos); } catch { screenCache[cfg.key] = []; }
  return screenCache[cfg.key];
}

// Drama card: work · place · region · line. Experience card (MISSION_03): category · title · place · free/paid · line · note.
function screenCard(card, menu) {
  const place = pick(card.place, lang);
  const title = card.title ? pick(card.title, lang) : place;
  const img = card.photo
    ? el('img', { class: 'mag-photo screen-photo', src: card.photo, alt: place, loading: 'lazy', decoding: 'async', width: '640', height: '400' })
    : el('div', { class: 'mag-photo screen-photo screen-ph', role: 'img', 'aria-label': `${place} · ${t().screenPhotoSoon}` }, svg(menu.icon));
  // Credit line under a layer photo (author · licence, linked to the source page), as the licences require.
  const c = card.photo ? card.photoCredit : null;
  const photo = c ? el('figure', { class: 'screen-figure' }, img,
    el('figcaption', { class: 'photo-credit' },
      el('a', { href: c.sourceUrl, target: '_blank', rel: 'noopener noreferrer' }, `© ${c.author}`), ' · ',
      c.licenseUrl ? el('a', { href: c.licenseUrl, target: '_blank', rel: 'noopener noreferrer license' }, c.license) : c.license)) : img;
  const mapRow = (m) => {
    const where = m.label ? pick(m.label, lang) : place;
    const links = screenMapLinks(card, m.query).map((l) => el('a', { class: 'mag-link', href: l.url, target: '_blank', rel: 'noopener noreferrer', 'aria-label': `${t().open}: ${providerText(l, 'name')} · ${where}` },
      providerText(l, 'name'), svg('external')));
    return el('div', { class: 'mag-links screen-links' }, m.label ? el('span', { class: 'screen-map-label' }, where) : null, ...links);
  };
  return el('article', { class: 'mag-card screen-card' },
    el('div', { class: 'screen-top' },
      photo,
      el('div', { class: 'mag-body screen-body' },
        card.work || card.tag ? el('p', { class: 'screen-work' }, card.work ? pick(card.work, lang) : pick(card.tag, lang)) : null,
        el('h2', {}, title, ),
        card.title ? el('p', { class: 'screen-region' }, place) : card.region ? el('p', { class: 'screen-region' }, pick(card.region, lang)) : null,
        card.price ? el('p', { class: `screen-price${card.price.kind === 'paid' ? ' is-paid' : ''}` }, pick(card.price, lang)) : null,
        el('p', { class: 'mag-lead screen-line' }, pick(card.line, lang)),
        card.items?.[lang]?.length || card.items?.en?.length
          ? el('div', { class: 'screen-items' }, el('b', {}, t().shopItems), el('ul', {}, (card.items[lang]?.length ? card.items[lang] : card.items.en).map((x) => el('li', {}, x))))
          : null,
        card.note ? el('p', { class: 'screen-note' }, pick(card.note, lang)) : null)),
    ...card.maps.map(mapRow),
    card.official ? el('div', { class: 'mag-links screen-links' }, el('a', { class: 'mag-link', href: card.official, target: '_blank', rel: 'noopener noreferrer' }, t().screenOfficial, svg('external'))) : null,
    card.officials?.length ? el('div', { class: 'mag-links screen-links' }, card.officials.map((o) => el('a', { class: 'mag-link', href: o.url, target: '_blank', rel: 'noopener noreferrer' },
      o.label ? `${t().screenOfficial} · ${pick(o.label, lang)}` : t().screenOfficial, svg('external')))) : null);
}

// Group: title, optional one-line intro, cards, optional cross link to another menu (e.g. K-Beauty → Beauty Play).
// ROMI QC 2026.12.09: every sub-menu card list uses the approved Gyeongju card (regionGroup / regionCard below):
// photo on top 4:3, equal heights per row, one View map button. The old card stays for reference only.
function screenGroup(g, menu) { return regionGroup(g, menu); }
function screenGroupOld(g, menu) {
  return el('section', { class: 'screen-group', 'data-group': g.id ?? '' },
    el('h2', { class: 'screen-group-title' }, pick(g.title, lang)),
    g.intro ? el('p', { class: 'screen-group-intro' }, pick(g.intro, lang)) : null,
    el('div', { class: 'mag-grid' }, g.cards.map((card) => screenCard(card, menu))),
    g.cross && findMenu(g.cross.menu) ? el('a', { class: 'screen-cross', href: `#/menu/${g.cross.menu}` }, pick(g.cross.text, lang), ' →') : null);
}

function renderScreen(menu, badge, cfg = CARD_SCREENS.screen) {
  const body = el('div', { class: 'screen-groups' });
  loadScreen(cfg).then((groups) => body.replaceChildren(...groups.map((g) => screenGroup(g, menu))));
  if (cfg === CARD_SCREENS.seasons && editorial?.festival_design) { // FESTIVALS & EVENTS design (2026.12.09)
    body.id = 'season-list';
    main.replaceChildren(el('section', { class: 'detail city43 tr43 fes43' }, festivalHero(), festivalDesign(),
      el('section', { class: 'panel fes43-list' }, el('h2', {}, t().fesBySeason), el('p', { class: 'note' }, t()[cfg.intro]), body, el('p', { class: 'note' }, t()[cfg.note])),
      bottomNav(true, { bilingual: true })));
    window.scrollTo(0, 0);
    return;
  }
  const view = el('section', { class: 'detail magazine' },
    el('div', { class: 'detail-top' }, el('a', { class: 'back', href: '#/home', 'aria-label': t().back }, svg('back')), el('span', { class: 'spacer' }), langPill()),
    el('div', { class: 'detail-head' }, badge, el('h1', {}, label(menu))),
    el('p', { class: 'mag-note screen-intro' }, t()[cfg.intro]),
    body,
    el('p', { class: 'mag-note' }, t()[cfg.note]),
    bottomNav(true));
  main.replaceChildren(view);
  window.scrollTo(0, 0);
}

/* ---------- FESTIVALS & EVENTS (ROMI "서울 사계절 축제 가이드 UI", BOSS & ROMI approved 2026.12.09) ----------
   Spring photo hero (Festivals & Events / SEOUL FESTIVAL GUIDE), one white panel: Season Highlights (two existing spring
   spots, one View map button each; seasonal spots, not festivals: nothing is named or dated without an official source),
   By Season (brings each existing season group into view), Event Categories (screens that already hold matching content,
   the rest Coming soon). Every seasonal spot stays in the list below. */
function festivalHero() {
  const hero = heroPhoto('festivals', photos);
  return el('header', { class: 'city43-hero tr43-hero fes43-hero' },
    hero ? el('img', { class: 'city43-hero-img', src: hero.src, alt: '', decoding: 'async', width: '1280', height: '960' }) : null,
    el('div', { class: 'city43-top' },
      el('a', { class: 'city43-back', href: '#/home', 'aria-label': t().back }, svg('back')),
      header({ home: true })),
    el('div', { class: 'tr43-title' },
      el('h1', {}, el('span', { class: 'tr43-badge', 'aria-hidden': 'true' }, svg('calendar')), el('span', { lang: 'en' }, 'Festivals & Events')),
      el('p', { class: 'tr43-kicker', lang: 'en' }, 'SEOUL FESTIVAL GUIDE'),
      el('p', { class: 'tr43-line' }, pick(editorial.festival_design.tagline, lang))));
}
function festivalDesign() {
  const d = editorial.festival_design;
  const items = editorial?.season_cards?.items ?? [];
  const groups = editorial?.season_cards?.groups ?? [];
  const go = (node) => node?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  const high = (h) => {
    const c = items.find((x) => x.id === h.season_ref); if (!c) return null;
    const photo = card43Photo(h.photo_ref, photos);
    const season = groups.find((g) => g.id === c.group);
    return el('article', { class: 'fes43-high' },
      photo ? el('img', { class: 'fes43-photo', src: photo.src, alt: '', loading: 'lazy', decoding: 'async', width: '800', height: '600' }) : null,
      el('div', { class: 'fes43-body' },
        el('span', { class: 'fes43-chip' }, svg('flower'), lang === 'en' ? null : el('span', {}, pick(season?.title, lang)), el('span', { lang: 'en' }, pick(season?.title, 'en')), el('small', {}, ` · ${t().fesSpot}`)),
        el('h3', {}, lang === 'en' ? el('span', { lang: 'en' }, h.title.en) : el('span', {}, h.title.ko), lang === 'en' ? null : el('small', { lang: 'en' }, h.title.en)),
        el('p', {}, pick(c.line, lang)),
        el('button', { class: 'c43-map fes43-map', type: 'button', onclick: () => mapSheet({ id: c.id, name: c.place, maps: [{ query: c.map_query ?? pick(c.place, 'ko') }] }) },
          svg('mappin'), el('span', {}, t().mapView), svg('chevron', 'chev-right'))));
  };
  const spots = (g) => items.filter((x) => x.group === g).map((x) => pick(x.place, lang).split(' · ')[0]).join(' · ');
  const hero = heroPhoto('festivals', photos);
  const shots = d.highlights.map((h) => [h.title.en, card43Photo(h.photo_ref, photos)]).filter(([, p]) => p);
  return el('section', { class: 'tr43-panel fes43-panel' },
    // Season Highlights only when there are highlights; the spring spots now live once, in the By Season list (ROMI 2026.12.09)
    d.highlights.length ? el('div', { class: 'tt43-head' }, el('div', {}, el('h2', { lang: 'en' }, 'Season Highlights'), el('p', { class: 'tr43-sub' }, t().fesHighSub)),
      el('button', { class: 'tt43-all', type: 'button', onclick: () => go(document.getElementById('season-list')) }, t().fesSeeAll, svg('chevron', 'chev-right'))) : null,
    d.highlights.length ? el('div', { class: 'fes43-highs' }, ...d.highlights.map(high).filter(Boolean)) : null,
    el('h2', { class: 'tt43-h' }, el('span', { lang: 'en' }, 'By Season'), lang === 'en' ? null : el('small', {}, ` | ${t().fesBySeason}`)),
    el('div', { class: 'fes43-seasons' }, ...d.seasons.map((x) => el('button', { class: `fes43-season fes43-${x.group.toLowerCase()}`, type: 'button',
      onclick: () => go(document.querySelector(`#season-list [data-group="${x.group}"]`)) },
      el('span', { class: 'fes43-ic' }, svg(x.icon)),
      el('span', { class: 'fes43-season-t' }, el('b', {}, lang === 'en' ? null : `${x.ko} `, el('span', { lang: 'en' }, x.title)), el('small', {}, spots(x.group))),
      svg('chevron', 'chev-right')))),
    el('h2', { class: 'tt43-h' }, el('span', { lang: 'en' }, 'Event Categories'), lang === 'en' ? null : el('small', {}, ` | ${t().fesCategories}`)),
    el('div', { class: 'fes43-cats' }, ...d.categories.filter((x) => x.href).map((x) => { // only active categories; no "coming soon" badges (재미 2026-12-09)
      const inner = [svg(x.icon), lang === 'en' ? null : el('b', {}, x.ko), el('span', { lang: 'en' }, x.title), x.href ? null : el('small', { class: 'fes43-soon' }, t().fesSoon)];
      return x.href ? el('a', { class: 'fes43-cat', href: x.href }, ...inner) : el('div', { class: 'fes43-cat is-soon', 'aria-disabled': 'true' }, ...inner);
    })),
    el('p', { class: 'photo-credit tr43-credits' }, `${t().photoCredits}: `,
      ...[...(hero ? [['Festivals & Events', hero]] : []), ...shots].flatMap(([label, p], i) => [i ? ' / ' : null, el('span', {}, `${label} `, ...creditLink(p.credit))]).filter(Boolean)));
}

/* ---------- WHERE TO STAY IN SEOUL (ROMI MISSION 04, JULIE card design, 2026.12.08) — Stay menu ----------
   Same K-Experience card: neighborhood photo left (placeholder), name, tagline, intro, who it suits.
   Tap "2 hotels" to open: hotel name, one line, maps, official site (rates by travel dates, only verified links). */
let stayCache = null;
async function loadStay() {
  if (stayCache) return stayCache;
  try { stayCache = loadStayAreas(mergeStayOriginals(await readJson(STAY_PATH), await readJson(STAY_ADDITION_PATH).catch(() => null)), editorial?.stay_areas); } catch { stayCache = []; }
  return stayCache;
}

function hotelItem(hotel) {
  const name = pick(hotel.name, lang);
  const links = hotelMapLinks(hotel).map((l) => el('a', { class: 'mag-link', href: l.url, target: '_blank', rel: 'noopener noreferrer', 'aria-label': `${t().open}: ${providerText(l, 'name')} · ${name}` },
    providerText(l, 'name'), svg('external')));
  if (hotel.official) links.push(el('a', { class: 'mag-link stay-official', href: hotel.official, target: '_blank', rel: 'noopener noreferrer', 'aria-label': `${t().stayOfficial} · ${name}` }, t().stayOfficial, svg('external')));
  return el('li', { class: 'stay-hotel' },
    el('b', {}, name),
    el('p', { class: 'screen-line' }, pick(hotel.line, lang)),
    hotel.note ? el('p', { class: 'screen-note' }, pick(hotel.note, lang)) : null,
    el('div', { class: 'mag-links' }, links));
}

function stayAreaCard(area, menu) {
  const name = pick(area.name, lang);
  const aiPh = photos?.beta_ai?.[area.id]?.file ? { src: photos.beta_ai[area.id].file } : null; // ROMI AI image (Yongsan), internal BETA
  const ph = aiPh ?? layerPhoto(area.id, photos);
  return el('article', { class: 'c43-card region43-card' },
    el('figure', { class: 'c43-figure' },
      ph ? el('img', { class: 'c43-photo', src: ph.src, alt: name, loading: 'lazy', decoding: 'async', width: '800', height: '600' })
        : el('div', { class: 'c43-photo screen-ph', role: 'img', 'aria-label': `${name} · ${t().screenPhotoSoon}` }, svg(menu.icon)),
      ph?.credit ? el('figcaption', { class: 'photo-credit' }, ...creditLink(ph.credit)) : null),
    el('div', { class: 'c43-body' },
        area.tagline ? el('p', { class: 'screen-work' }, pick(area.tagline, lang)) : null,
        el('h2', {}, name, area.pending ? ' ' : null, area.pending ? pendingTag() : null),
        el('p', { class: 'c43-line' }, pick(area.intro, lang)),
        area.bestFor ? el('p', { class: 'screen-region' }, el('b', {}, t().stayBestFor), ' ', pick(area.bestFor, lang)) : null),
    area.hotels.length ? el('details', { class: 'mag-more stay-hotels' },
      el('summary', {}, t().stayHotels.replace('{n}', area.hotels.length)),
      el('ul', { class: 'stay-hotel-list' }, area.hotels.map(hotelItem)),
      el('p', { class: 'note stay-price' }, t().stayPriceNote)) : null);
}

// K-SHOPPING & K-BEAUTY (MISSION 05) on the Daily Life screen, above the situation guides.
// Tax refund: only the verified VOYAGER Tip VT_KR_040 is shown (no amounts or limits).
function shoppingPanel(menu) {
  const cfg = CARD_SCREENS.shopping;
  const tax = editorial?.tips?.[editorial?.[cfg.key]?.tax_tip_ref];
  const body = el('div', { class: 'screen-groups' });
  const section = panel(t().shopTitle, el('p', { class: 'note' }, t().shopNote), body,
    tax ? el('div', { class: 'screen-note shop-tax' }, el('b', {}, t().shopTaxTitle), ' ', pick(tax.body, lang)) : null);
  const featured = new Set((editorial?.daily_design?.featured ?? []).map((f) => f.store_ref).filter(Boolean)); // already shown above with photo: one card per store
  loadScreen(cfg).then((groups) => { if (!groups.length) section.remove(); else body.replaceChildren(...groups.map((g) => screenGroup({ ...g, cards: g.cards.filter((c) => !featured.has(c.id)) }, menu)).filter((s, i) => groups[i].cards.some((c) => !featured.has(c.id)))); });
  section.id = 'shop-list';
  return section;
}

/* ---------- DAILY ESSENTIALS (ROMI DESIGN 08 "서울 쇼핑과 K-뷰티 가이드", BOSS & ROMI approved 2026.12.09) ----------
   Myeongdong photo hero (Daily Essentials / K-SHOPPING & K-BEAUTY), one white panel: three featured stores (Olive Young
   Myeongdong Town, MUSINSA STANDARD Seongsu, Daiso Myeongdong Station) built from the existing ROMI shopping cards, each
   with one View map button, then four tiles. The full K-Shopping list and every other panel stay below. */
// Official brand sites for DAILY cards (links never live in editorial.json). UNIQLO added by BOSS 2026.12.09.
const DAILY_OFFICIAL = { uniqlo: 'https://www.uniqlo.com/kr/' };
function dailyStore(f) {
  const c = f.store ?? (editorial?.shopping_cards?.items ?? []).find((x) => x.id === f.store_ref);
  if (!c) return null;
  const photo = card43Photo(f.photo_ref, photos);
  // AI reference image (photos.json beta_ai): internal BETA only, never a licensed photo; always captioned (BOSS 2026.12.09).
  const ai = !photo ? photos?.beta_ai?.[f.photo_ref] : null;
  const name = f.name ?? c.place;
  const items = c.items?.[lang] ?? c.items?.en ?? [];
  const officialSlot = el('div', { class: 'mag-links daily43-official', hidden: true });
  if (!DAILY_OFFICIAL[f.official_ref] && f.store_ref) loadScreen(CARD_SCREENS.shopping).then((groups) => { // the verified link of the list card moves here (ROMI 2026.12.09: one card per store)
    const hit = groups.flatMap((g) => g.cards).find((x) => x.id === f.store_ref);
    if (typeof hit?.official === 'string') { officialSlot.append(el('a', { class: 'mag-link', href: hit.official, target: '_blank', rel: 'noopener noreferrer' }, t().screenOfficial, svg('external'))); officialSlot.hidden = false; }
  }).catch(() => {});
  return el('article', { class: 'daily43-store' },
    photo ? el('img', { class: 'daily43-photo', src: photo.src, alt: '', loading: 'lazy', decoding: 'async', width: '800', height: '600' })
      : ai?.file ? el('figure', { class: 'daily43-ai' },
        el('img', { class: 'daily43-photo', src: ai.file, alt: '', loading: 'lazy', decoding: 'async', width: '800', height: '600' }))
      : el('div', { class: 'daily43-photo daily43-ph' }, svg(f.icon), el('span', { lang: 'en' }, f.label)),
    el('div', { class: 'daily43-body' },
      el('span', { class: 'daily43-label', lang: 'en' }, f.label),
      el('h3', {}, el('span', { lang: 'en' }, pick(name, 'en')), lang === 'en' ? null : el('small', {}, pick(name, lang))),
      el('p', { class: 'daily43-line' }, pick(c.line, lang)),
      items.length ? el('div', { class: 'daily43-items' }, el('b', {}, t().dailyItems), el('ul', {}, ...items.map((x) => el('li', {}, x)))) : null,
      officialSlot,
      DAILY_OFFICIAL[f.official_ref] ? el('div', { class: 'mag-links daily43-official' }, el('a', { class: 'mag-link', href: DAILY_OFFICIAL[f.official_ref], target: '_blank', rel: 'noopener noreferrer' }, t().screenOfficial, svg('external'))) : null,
      el('button', { class: 'c43-map daily43-map', type: 'button', onclick: () => mapSheet({ id: c.id, name: c.place, maps: [{ query: c.map_query ?? pick(c.place, 'ko') }] }) },
        svg('mappin'), el('span', {}, t().mapView), svg('chevron', 'chev-right'))));
}
function dailyHero() {
  const hero = heroPhoto('daily', photos); const d = editorial.daily_design;
  const ai = photos?.beta_ai?.DAILY_HERO; // ROMI final handover 2026.12.09: internal BETA, no on-screen credit
  return el('header', { class: 'city43-hero tr43-hero daily43-hero' },
    hero || ai?.file ? el('img', { class: 'city43-hero-img', src: ai?.file ?? hero.src, alt: '', decoding: 'async', width: '1280', height: '960' }) : null,
    el('div', { class: 'city43-top' },
      el('a', { class: 'city43-back', href: '#/home', 'aria-label': t().back }, svg('back')),
      header({ home: true })),
    el('div', { class: 'tr43-title' },
      el('h1', {}, el('span', { class: 'tr43-badge', 'aria-hidden': 'true' }, svg('bag')), el('span', { lang: 'en' }, 'Daily Essentials')),
      el('p', { class: 'tr43-kicker', lang: 'en' }, 'K-SHOPPING & K-BEAUTY'),
      el('p', { class: 'tr43-line' }, pick(d.tagline, lang))));
}
function dailyDesign() {
  const d = editorial.daily_design;
  const go = (target) => {
    const node = target === 'list' ? document.getElementById('shop-list')
      : target === 'tips' ? (document.querySelector('#shop-list .shop-tax') ?? document.getElementById('shop-list'))
        : document.querySelector(`#shop-list [data-group="${target}"]`);
    node?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };
  const shots = d.featured.map((f) => [pick((editorial?.shopping_cards?.items ?? []).find((x) => x.id === f.store_ref)?.place ?? {}, 'en'), card43Photo(f.photo_ref, photos)]).filter(([, p]) => p);
  const hero = photos?.beta_ai?.DAILY_HERO ? null : heroPhoto('daily', photos);
  return el('section', { class: 'tr43-panel daily43-panel' },
    el('h2', { lang: 'en' }, 'K-Shopping & K-Beauty'),
    el('p', { class: 'tr43-sub' }, t().shopNote),
    el('div', { class: 'daily43-stores' }, ...d.featured.map(dailyStore).filter(Boolean)),
    el('div', { class: 'tr43-tiles' }, ...d.tiles.map((x) => el('div', { class: 'tr43-tile' },
      el('button', { type: 'button', class: 'tr43-tile-main', onclick: () => go(x.target) }, svg(x.icon), el('b', { lang: 'en' }, x.title), el('span', {}, pick(x.line, lang)))))),
    el('p', { class: 'photo-credit tr43-credits' }, `${t().photoCredits}: `,
      ...[...(hero ? [['Daily Essentials', hero]] : []), ...shots].flatMap(([label, p], i) => [i ? ' / ' : null, el('span', {}, `${label} `, ...creditLink(p.credit))]).filter(Boolean)));
}

/* ---------- DISCOVER KOREA regions (ROMI MISSION 08, 2026.12.08) ----------
   Explore screen lists the regions; each region opens its own screen with "getting there from Seoul" first,
   then the same content cards as Seoul. New regions: app/regions.mjs. */
const regionCache = {};
async function loadRegionData(region) {
  if (region.id in regionCache) return regionCache[region.id];
  try { regionCache[region.id] = loadRegion(region, await readJson(region.path), editorial?.regions, photos); } catch { regionCache[region.id] = null; }
  return regionCache[region.id];
}

// Photo card for a region or journey (ROMI design "한국 여행지의 푸른 여정", 2026.12.08).
// HELLO VOYAGER GLOBAL: ENGLISH HEADLINES, LOCAL LANGUAGE STORIES. The name is always the English name; the short story
// line (editorial cover_line) follows the chosen language. Text sits on the photo over a soft dark gradient.
// Without a checked cover photo it falls back to the plain text card. The credit sits under the card (licences require it).
const headline = (name) => (name && typeof name === 'object' ? name.en ?? pick(name, lang) : name);
const coverLine = (id) => (id === 'loop' ? editorial?.loop : editorial?.regions?.[id])?.cover_line ?? null;
function coverCard({ id, href, name, line, count, kind }) {
  const aiCover = kind === 'journey' ? photos?.beta_ai?.[`COVER_${String(id).toUpperCase()}`] : null; // ROMI journey images (2026.12.09), internal BETA, no on-screen credit
  const cover = aiCover?.file ? { src: aiCover.file, credit: null } : coverPhoto(id, photos);
  const title = headline(name); const story = pick(coverLine(id) ?? line, lang);
  if (!cover) return el('a', { class: 'region-link', href },
    el('span', { class: 'region-name' }, title), story ? el('span', { class: 'region-line' }, story) : null,
    count ? el('span', { class: 'region-count' }, count, ' →') : null);
  const img = el('img', { class: 'cover-img', src: cover.src, alt: '', loading: 'lazy', decoding: 'async', width: '960', height: '480' });
  const c = cover.credit;
  const credit = !c ? null : el('p', { class: 'photo-credit cover-credit' },
    el('a', { href: c.sourceUrl, target: '_blank', rel: 'noopener noreferrer' }, `© ${c.author}`), ' · ',
    c.licenseUrl ? el('a', { href: c.licenseUrl, target: '_blank', rel: 'noopener noreferrer license' }, c.license) : c.license);
  const link = el('a', { class: 'cover-link', href, lang: 'en' }, img,
    el('span', { class: 'cover-overlay' },
      el('b', { class: 'cover-title' }, kind === 'region' ? svg('pin') : null, el('span', {}, title)),
      story ? el('span', { class: 'cover-line', lang }, story) : null),
    el('span', { class: 'cover-go', 'aria-hidden': 'true' }, svg('arrow')));
  return el('div', { class: `cover-card cover-${kind}` }, link, credit);
}

function regionsPanel() {
  const list = el('div', { class: 'region-list' });
  const section = panel(t().discoverTitle, list); section.classList.add('explore-regions');
  Promise.all(REGIONS.filter((r) => !r.journey).map(loadRegionData)).then((regions) => {
    const shown = regions.filter((r) => r && r.groups.length);
    if (!shown.length) { section.remove(); return; }
    list.replaceChildren(...shown.map((r) => coverCard({ id: r.id, href: `#/region/${r.id}`, name: r.name, line: r.line, kind: 'region',
      count: t().regionPlaces.replace('{n}', r.groups.reduce((n, g) => n + g.cards.length, 0)) })));
  });
  return section;
}

// Two ways to travel (JULIE, MISSION 11 + 12): THE GREAT KOREA LOOP and THE HEART OF KOREA, above the region list.
let loopCache;
async function loadLoopData() {
  if (loopCache !== undefined) return loopCache;
  try {
    const [original, regions] = await Promise.all([readJson(LOOP_PATH), Promise.all(REGIONS.map(loadRegionData))]);
    loopCache = loadLoop(original, editorial?.loop, placeIndex(regions));
  } catch { loopCache = null; }
  return loopCache;
}

function journeysPanel() {
  const list = el('div', { class: 'region-list' });
  const section = panel(t().journeysTitle, list); section.classList.add('explore-journeys');
  const heart = REGIONS.find((r) => r.journey);
  Promise.all([loadLoopData(), heart ? loadRegionData(heart) : null]).then(([loop, h]) => {
    const links = [];
    if (loop) links.push(coverCard({ id: 'loop', href: '#/loop', name: loop.name, line: loop.line, kind: 'journey',
      count: t().loopSegments.replace('{n}', loop.segments.length) }));
    if (h && h.groups.length) links.push(coverCard({ id: h.id, href: `#/region/${h.id}`, name: h.name, line: h.line, kind: 'journey',
      count: t().regionPlaces.replace('{n}', h.groups.reduce((n, g) => n + g.cards.length, 0)) }));
    if (!links.length) section.remove(); else list.replaceChildren(...links);
  });
  return section;
}

const linesPanel = (title, lines, extra = 'region-guide') => el('section', { class: `panel region-transport ${extra}` },
  el('h2', {}, pick(title, lang)), el('ul', { class: 'region-transport-lines' }, (lines[lang] ?? lines.en).map((x) => el('li', {}, x))));

const placeLinks = (places) => places.length ? el('ul', { class: 'loop-places' }, places.map((p) =>
  el('li', {}, el('a', { href: `#/region/${p.region}` }, pick(p.name, lang))))) : null;

/* ---------- THE GREAT KOREA LOOP map (ROMI DESIGN 03, BOSS-approved 2026.12.09) ----------
   Midnight Navy, real coastline (Natural Earth), thin soft gold loop drawn clockwise through the real city positions:
   Seoul → Gangneung (Gangwon) → Pohang → Busan → Namhae → Mokpo → Gunsan → Seoul. Jeju is its own course (not on the loop).
   Every city opens the travel content the app already has. Map markup is built only from the constants below. */
const LOOP_STOPS = [ // starts at Gangneung like the ROMI final map (2026-12-10); same clockwise direction
  { id: 'gangneung', en: 'Gangneung', ko: '강릉', sub: 'Gangwon', subKo: '강원', href: '#/region/gangwon', label: [14, -10, 'start'] },
  { id: 'pohang', en: 'Pohang', ko: '포항', href: '#/region/pohang', label: [14, 4, 'start'] },
  { id: 'busan', en: 'Busan', ko: '부산', href: '#/region/busan', label: [14, 16, 'start'] },
  { id: 'namhae', en: 'Namhae', ko: '남해', href: '#/region/coast_road/NAMHAE', label: [0, 30, 'middle'] },
  { id: 'mokpo', en: 'Mokpo', ko: '목포', href: '#/region/coast_road/MOKPO', label: [-14, 14, 'end'] },
  { id: 'gunsan', en: 'Gunsan', ko: '군산', href: '#/region/coast_road/GUNSAN', label: [-14, 4, 'end'] },
  { id: 'seoul', en: 'Seoul', ko: '서울', href: '#/home', label: [-14, -14, 'end'] },
];
const LOOP_JEJU = { id: 'jeju', en: 'Jeju', ko: '제주', href: '#/region/jeju', label: [16, 4, 'start'] };
const LOOP_ULLEUNG = { href: '#/region/ulleung', en: 'Ulleungdo · Dokdo' }; // island course like Jeju (ROMI 2026-12-10), not on the loop
// ROMI final LOOP design image (BOSS DESIGN CORRECTION 2026.12.09): shown as it is, 1199x1312. Tap areas sit over the pins the
// image draws (box in % of the image: left, top, width, height) and open the same screens as before. The image has no Pohang or
// Gunsan pin, so those two (and the full order) stay in the numbered route below; nothing is drawn onto the image.
const LOOP_ROMI_MAP = { file: 'assets/photos/beta-ai/loop-map-romi-v101.webp', w: 1199, h: 1312 }; // ROMI final map 2026-12-10 (no blossom, 1 Gangneung → 2 Busan → 3 Mokpo → 4 Incheon·Seoul, Namhae, Jeju, Ulleungdo, Dokdo)
const LOOP_ROMI_SPOTS = [
  { stop: 'seoul', box: [6, 19, 33, 13] }, { stop: 'gangneung', box: [59, 19, 32, 12] }, { stop: 'busan', box: [65, 56, 28, 9] },
  { stop: 'namhae', box: [42, 72, 13, 6] }, { stop: 'mokpo', box: [6, 58, 22, 10] }, { stop: 'jeju', box: [5, 82, 33, 16] },
  { stop: 'ulleung', box: [77, 36, 21, 17] }, { stop: 'home', box: [2, 1.5, 22, 6] },
];
function loopRomiMap() {
  const byId = Object.fromEntries([...LOOP_STOPS, LOOP_JEJU, { id: 'ulleung', ...LOOP_ULLEUNG, ko: '울릉도 · 독도' }].map((c) => [c.id, c]));
  return el('div', { class: 'loop-romi' },
    el('img', { src: LOOP_ROMI_MAP.file, alt: 'THE GREAT KOREA LOOP — Gangneung, Busan, Mokpo, Incheon and Seoul, Namhae, Jeju, Ulleungdo, Dokdo', width: String(LOOP_ROMI_MAP.w), height: String(LOOP_ROMI_MAP.h), decoding: 'async' }),
    ...LOOP_ROMI_SPOTS.map(({ stop, box: [x, y, w, h] }) => {
      const c = byId[stop];
      return el('a', { class: 'loop-romi-spot', href: c ? c.href : '#/home', 'aria-label': c ? `${c.en}${lang === 'en' ? '' : ` ${c.ko}`}` : 'HELLO VOYAGER',
        style: `left:${x}%;top:${y}%;width:${w}%;height:${h}%` });
    }));
}

function loopPath(pts, tension = 0.32) { // closed Catmull-Rom spline through the stops, as cubic Béziers
  const n = pts.length; let d = `M${pts[0][0]} ${pts[0][1]}`;
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n], p1 = pts[i], p2 = pts[(i + 1) % n], p3 = pts[(i + 2) % n];
    const c1 = [p1[0] + (p2[0] - p0[0]) * tension / 2, p1[1] + (p2[1] - p0[1]) * tension / 2];
    const c2 = [p2[0] - (p3[0] - p1[0]) * tension / 2, p2[1] - (p3[1] - p1[1]) * tension / 2];
    d += `C${c1[0].toFixed(1)} ${c1[1].toFixed(1)} ${c2[0].toFixed(1)} ${c2[1].toFixed(1)} ${p2[0]} ${p2[1]}`;
  }
  return d + 'Z';
}

function loopMapSvg() {
  const pts = LOOP_STOPS.map((c) => MAP_CITIES[c.id]);
  const marker = (c, i, cls = '') => {
    const [x, y] = MAP_CITIES[c.id]; const [dx, dy, anchor] = c.label;
    const sub = c.sub ? `<tspan class="lm-sub" x="${x + dx}" dy="15">${lang === 'en' ? c.sub : c.subKo}</tspan>` : '';
    return `<a class="lm-stop ${cls}" href="${c.href}" aria-label="${i ? i + '. ' : ''}${c.en}">`
      + `<circle class="lm-halo" cx="${x}" cy="${y}" r="9"/><circle class="lm-dot" cx="${x}" cy="${y}" r="4.2"/>`
      + `<text class="lm-name" x="${x + dx}" y="${y + dy}" text-anchor="${anchor}">${c.en}${sub}</text></a>`;
  };
  // small chevrons in the middle of each leg show the clockwise direction
  const arrows = pts.map((p, i) => {
    const q = pts[(i + 1) % pts.length]; const mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2;
    const a = Math.atan2(q[1] - p[1], q[0] - p[0]) * 180 / Math.PI;
    return `<path class="lm-arrow" d="M-3.5 -3 L2 0 L-3.5 3" transform="translate(${mx.toFixed(1)} ${my.toFixed(1)}) rotate(${a.toFixed(0)})"/>`;
  }).join('');
  return `<svg class="loop-map-svg" viewBox="${MAP_VIEWBOX}" role="img" aria-label="THE GREAT KOREA LOOP: Gangneung, Pohang, Busan, Namhae, Mokpo, Gunsan, Seoul. Jeju: separate course.">`
    + `<path class="lm-north" d="${MAP_NORTH}"/><path class="lm-south" d="${MAP_SOUTH}"/>`
    + `<path class="lm-route" d="${loopPath(pts)}"/>${arrows}`
    + LOOP_STOPS.map((c, i) => marker(c, i + 1)).join('')
    + marker(LOOP_JEJU, 0, 'lm-jeju') + '</svg>';
}

function loopHero(loop) {
  // No numbers on the city chips: only the map's 1–4 areas are numbered (ROMI 2026-12-10). Order and links stay.
  const chips = el('ol', { class: 'loop-route' }, ...LOOP_STOPS.map((c) => el('li', {},
    el('a', { href: c.href }, svg('pin', 'loop-route-pin'), el('span', { lang: 'en' }, c.en), lang === 'en' ? null : el('small', {}, c.ko)))));
  return el('header', { class: 'loop-hero' },
    el('div', { class: 'city43-top' },
      el('a', { class: 'city43-back', href: '#/menu/explore', 'aria-label': t().back }, svg('back')),
      header({ home: true })),
    // The title is in the ROMI image; the heading stays for screen readers. The drawn map (loopMapSvg) is kept in code, not shown.
    el('div', { class: 'loop-title' },
      el('h1', { lang: 'en', class: 'sr-only' }, 'THE GREAT KOREA LOOP')),
    loopRomiMap(),
    loop?.line ? el('p', { class: 'loop-line' }, pick(loop.line, lang)) : null,
    chips,
    el('a', { class: 'loop-jeju', href: LOOP_JEJU.href }, svg('pin'), el('span', {}, el('b', { lang: 'en' }, 'Jeju'), ' · ', t().loopJeju), svg('chevron', 'chev-right')),
    el('a', { class: 'loop-jeju', href: LOOP_ULLEUNG.href }, svg('pin'), el('span', {}, el('b', { lang: 'en' }, LOOP_ULLEUNG.en), ' · ', t().loopJeju), svg('chevron', 'chev-right')));
}

// Island extension pictures (ROMI 2026.12.10): one representative image each for Ulleungdo and Dokdo, no per-image note on
// screen (ROMI final decision). Source record stays in photos.json beta_ai.
function loopExtPhotos(x) {
  const shots = (x.photos ?? []).map((p) => [p, photos?.beta_ai?.[p.id]]).filter(([, a]) => a?.file);
  if (!shots.length) return [];
  return [el('div', { class: 'loop-ext-photos' }, ...shots.map(([p, a]) => el('figure', {},
      el('img', { class: 'c43-photo', src: a.file, alt: '', loading: 'lazy', decoding: 'async', width: '1200', height: '900' }),
      el('figcaption', { lang: 'en' }, pick(p.label, 'en')))))];
}

function renderLoop() {
  const title = el('h1', {});
  const intro = el('p', { class: 'mag-note screen-intro' });
  const body = el('div', { class: 'screen-groups' });
  loadLoopData().then((loop) => {
    if (!loop) { location.hash = '#/menu/explore'; return; }
    title.textContent = headline(loop.name);
    intro.textContent = loop.line ? pick(loop.line, lang) : '';
    const segments = loop.segments.map((s) => el('section', { class: 'panel region-transport loop-segment' },
      el('h2', {}, pick(s.title, lang)),
      s.way ? el('p', { class: 'loop-way' }, pick(s.way, lang)) : null,
      placeLinks(s.places),
      s.note ? el('p', { class: 'note' }, pick(s.note, lang)) : null));
    const options = loop.options.length ? el('section', { class: 'panel region-transport loop-options' },
      el('h2', {}, t().loopOptionsTitle),
      el('ul', { class: 'region-food-list' }, loop.options.map((o) => el('li', {}, el('b', {}, pick(o.title, lang)), el('span', {}, pick(o.line, lang))))),
      loop.optionsNote ? el('p', { class: 'note' }, pick(loop.optionsNote, lang)) : null) : null;
    const extensions = loop.extensions.map((x) => el('section', { class: 'panel region-transport loop-extension' },
      el('h2', {}, pick(x.title, lang)),
      ...loopExtPhotos(x),
      el('p', {}, pick(x.line, lang)),
      x.region ? el('a', { class: 'screen-cross', href: `#/region/${x.region}` }, x.open ? pick(x.open, lang) : t().loopOpenRegion, ' →') : null));
    body.replaceChildren(...segments, ...(options ? [options] : []), ...extensions, ...loop.guides.map((g) => linesPanel(g.title, g.lines)));
    if (loop.note) body.append(el('p', { class: 'mag-note' }, pick(loop.note, lang)));
  });
  const hero = el('div', { class: 'loop-hero-slot' }, loopHero(null));
  loadLoopData().then((loop) => { if (loop) hero.replaceChildren(loopHero(loop)); });
  const view = el('section', { class: 'detail magazine city43 loop43' },
    hero, body,
    el('p', { class: 'mag-note' }, t().regionNote),
    bottomNav(true));
  main.replaceChildren(view);
  window.scrollTo(0, 0);
}

/* ---------- City screen (ROMI design "경주 역사문화 여행 가이드", 2026.12.08) ----------
   A city inside THE HEART OF KOREA gets its own screen (#/city/<id>): photo hero with an English headline, a tagline,
   badge and line in the chosen language; the group's place cards as photo cards with a travel tip; map buttons.
   Same data as the journey screen (editorial regions.heart.cards), so every place, tip and map link stays as it was. */
const cityCfg = (id) => { const c = editorial?.regions?.heart?.cities?.[id]; return c && !id.startsWith('_') ? c : null; };
const cityFor = (regionId, groupId) => regionId === 'heart'
  ? Object.entries(editorial?.regions?.heart?.cities ?? {}).find(([k, c]) => !k.startsWith('_') && c.group === groupId)?.[0] ?? null : null;
const creditLine = (c, cls) => el('p', { class: `photo-credit ${cls}` },
  el('a', { href: c.sourceUrl, target: '_blank', rel: 'noopener noreferrer' }, `© ${c.author}`), ' · ',
  c.licenseUrl ? el('a', { href: c.licenseUrl, target: '_blank', rel: 'noopener noreferrer license' }, c.license) : c.license);

function cityCard(card) {
  const place = pick(card.place, lang);
  const badge = card.tag ? pick(card.tag, lang).split(' · ')[0] : null;
  const img = card.photo ? el('img', { class: 'city-photo', src: card.photo, alt: place, loading: 'lazy', decoding: 'async', width: '640', height: '400' })
    : el('div', { class: 'city-photo screen-ph', role: 'img', 'aria-label': place }, svg('landmark'));
  const maps = card.maps.map((m) => el('div', { class: 'mag-links screen-links city-links' },
    m.label ? el('span', { class: 'screen-map-label' }, pick(m.label, lang)) : null,
    ...screenMapLinks(card, m.query).map((l) => el('a', { class: 'mag-link', href: l.url, target: '_blank', rel: 'noopener noreferrer',
      'aria-label': `${t().open}: ${providerText(l, 'name')} · ${m.label ? pick(m.label, lang) : place}` }, providerText(l, 'name'), svg('external')))));
  return el('article', { class: 'city-card' },
    el('div', { class: 'city-figure' }, img, badge ? el('span', { class: 'city-badge' }, badge) : null),
    card.photoCredit ? creditLine(card.photoCredit, 'city-credit') : null,
    el('div', { class: 'city-body' },
      el('h2', {}, place),
      el('p', { class: 'city-line' }, pick(card.line, lang)),
      card.note ? el('div', { class: 'city-tip' }, el('b', {}, svg('bulb'), t().cityTip), el('p', {}, pick(card.note, lang))) : null,
      ...maps));
}

/* ---------- City screen, ROMI design "경주 여행 앱 디자인 가이드" (2026.12.09) ----------
   Left of the design = this screen; right = the nationwide guide: Midnight Navy + Ocean Blue, 4:3 photo on top of every card,
   English name (bold) + local name + 2-3 line story, one View map button (NAVER / KAKAO / GOOGLE MAPS) and a heart.
   Cards come from editorial regions.heart.cities.<id>.cards; the travel tip of each place opens with View map, so nothing is lost. */
function mapSheet(card) {
  const name = pick(card.name, lang);
  const close = () => { dlg.close(); dlg.remove(); };
  const dlg = el('dialog', { class: 'map-sheet', 'aria-label': `${t().mapChoose} · ${name}` },
    el('div', { class: 'map-sheet-head' },
      el('div', {}, el('b', { lang: 'en' }, headline(card.name).toUpperCase()), lang === 'en' ? null : el('span', {}, name)),
      el('button', { class: 'round-btn map-sheet-close', type: 'button', 'aria-label': t().close, onclick: close }, svg('close'))),
    card.unesco ? el('p', { class: 'map-sheet-unesco' }, svg('landmark'), el('span', {}, el('b', {}, t().unescoMark), ' · ', pick(card.unesco, lang))) : null,
    card.note ? el('div', { class: 'city-tip' }, el('b', {}, svg('bulb'), t().cityTip), el('p', {}, pick(card.note, lang))) : null,
    el('p', { class: 'map-sheet-label' }, t().mapChoose),
    el('div', { class: 'map-sheet-links' },
      ...card.maps.flatMap((m) => [m.label ? el('b', { class: 'map-sheet-group' }, pick(m.label, lang)) : null,
        ...screenMapLinks(card, m.query).map((l) => el('a', { class: 'map-sheet-link', href: l.url, target: '_blank', rel: 'noopener noreferrer',
          'aria-label': `${t().open}: ${providerText(l, 'name')} · ${m.label ? pick(m.label, lang) : name}` }, svg('map'), el('span', {}, providerText(l, 'name')), svg('external')))]).filter(Boolean),
      el('a', { class: 'map-sheet-link', href: '#/menu/transport', onclick: close }, svg('route'), el('span', {}, t().cityHowTo), svg('chevron', 'chev-right'))));
  dlg.addEventListener('click', (e) => { if (e.target === dlg) close(); });
  dlg.addEventListener('close', () => dlg.remove());
  document.body.append(dlg);
  dlg.showModal();
}

function city43Card(card) {
  const name = pick(card.name, lang);
  const photo = card43Photo(card.id, photos);
  const heart = el('button', { class: 'c43-heart', type: 'button', 'aria-label': `${t().favAdd} · ${name}`, 'aria-pressed': String(isSaved(card.id)),
    onclick: () => { const on = toggleSaved({ id: card.id, name: card.name }); heart.setAttribute('aria-pressed', String(on)); toast(on ? t().favSaved : t().favRemoved); } }, svg('heart'));
  return el('article', { class: 'c43-card' },
    el('div', { class: 'c43-figure' },
      photo ? el('img', { class: 'c43-photo', src: photo.src, alt: name, loading: 'lazy', decoding: 'async', width: '800', height: '600' })
        : el('div', { class: 'c43-photo screen-ph', role: 'img', 'aria-label': name }, svg('landmark')),
      card.unesco ? el('span', { class: 'c43-unesco' }, svg('landmark'), t().unescoMark) : null),
    el('div', { class: 'c43-body' },
      el('h2', { lang: 'en' }, headline(card.name).toUpperCase()),
      lang === 'en' ? null : el('p', { class: 'c43-local' }, name),
      el('p', { class: 'c43-line' }, pick(card.line, lang)),
      el('div', { class: 'c43-actions' },
        el('button', { class: 'c43-map', type: 'button', onclick: () => mapSheet(card) }, svg('mappin'), el('span', {}, t().mapView), svg('chevron', 'chev-right')),
        heart)));
}

/* ---------- DESTINATIONS (ROMI design "부산에서 만나는 한국 여행지", 2026.12.09) ----------
   Busan Gwangan Bridge hero, DESTINATIONS headline, then one grid of equal 4:3 photo cards (editorial destinations.items):
   the eight places of the design first, then every other region already in the app. Tapping a card opens its existing
   screen; View map opens NAVER / KAKAO / GOOGLE MAPS. Columns: phones 1, Fold open 2, PC 4. */
const destLine = (d) => d.line ?? (d.region ? editorial?.regions?.[d.region]?.cover_line : null);
function destCard(d) {
  const photo = card43Photo(d.id, photos); const name = pick(d.name, lang); const line = destLine(d);
  return el('article', { class: 'c43-card dest-card' },
    el('a', { class: 'dest-link', href: d.href, 'aria-label': lang === 'en' ? headline(d.name) : `${headline(d.name)} · ${name}` },
      photo ? el('img', { class: 'c43-photo', src: photo.src, alt: '', loading: 'lazy', decoding: 'async', width: '800', height: '600' })
        : el('div', { class: 'c43-photo screen-ph' }, svg('pin')),
      el('div', { class: 'c43-body dest-body' },
        el('h2', {}, el('span', { lang: 'en' }, headline(d.name).toUpperCase()), lang === 'en' ? null : el('small', {}, name)),
        line ? el('p', { class: 'c43-line' }, pick(line, lang)) : null)),
    el('div', { class: 'c43-actions dest-actions' },
      el('button', { class: 'c43-map', type: 'button', onclick: () => mapSheet(d) }, svg('mappin'), el('span', {}, t().mapView), svg('chevron', 'chev-right'))));
}
const destGrid = () => el('div', { class: 'dest-grid' }, ...(editorial?.destinations?.items ?? []).map(destCard));
const creditLink = (c) => [el('a', { href: c.sourceUrl, target: '_blank', rel: 'noopener noreferrer' }, `© ${c.author}`), ' · ',
  c.licenseUrl ? el('a', { href: c.licenseUrl, target: '_blank', rel: 'noopener noreferrer license' }, c.license) : c.license];
function destHero() {
  const hero = heroPhoto('destinations', photos); const d = editorial.destinations;
  const ai = photos?.beta_ai?.DESTINATIONS_HERO; // ROMI final handover 2026.12.09: internal BETA, no on-screen credit
  return el('header', { class: 'city43-hero dest-hero' },
    hero || ai?.file ? el('img', { class: 'city43-hero-img', src: ai?.file ?? hero.src, alt: '', decoding: 'async', width: '1280', height: '960' }) : null,
    el('div', { class: 'city43-top' },
      el('a', { class: 'city43-back', href: '#/home', 'aria-label': t().back }, svg('back')),
      header({ home: true })),
    el('div', { class: 'city43-title' },
      svg('mappin', 'city43-mark dest-mark'),
      el('h1', { lang: 'en' }, 'DESTINATIONS'),
      lang === 'en' ? null : el('p', { class: 'city43-tagline' }, pick(d.title, lang)),
      el('p', { class: 'city43-tagline-en', lang: 'en' }, pick(d.title, 'en')),
      el('span', { class: 'dest-arc', 'aria-hidden': 'true' })));
}
function destCredits() {
  const hero = photos?.beta_ai?.DESTINATIONS_HERO ? null : heroPhoto('destinations', photos);
  const shots = (editorial?.destinations?.items ?? []).map((d) => [headline(d.name), card43Photo(d.id, photos)]).filter(([, p]) => p);
  const all = [...(hero ? [['DESTINATIONS', hero]] : []), ...shots];
  return el('details', { class: 'dest-credits' }, el('summary', { lang: 'en' }, 'PHOTO CREDITS'),
    el('p', { class: 'photo-credit city43-credits' },
      ...all.flatMap(([label, p], i) => [i ? ' / ' : null, el('span', {}, `${label} `, ...creditLink(p.credit))]).filter(Boolean)));
}

/* ---------- TRANSPORT (ROMI design "한국 여행 교통 가이드", BOSS & ROMI approved 2026.12.09) ----------
   KTX photo hero with English "Transport" / TRAVEL IN KOREA, then one white panel: How Do You Want to Travel? (five equal
   photo cards, each opens its situation in the transport guide), Popular Routes (maps for both ends) and four tiles.
   The full situation guide, map search and tips stay below. No times, fares or schedules are added. */
const serviceById = (id) => byId(data.services?.services ?? [], 'service_id', id);
function transportHero() {
  const hero = heroPhoto('transport', photos); const d = editorial.transport_design;
  const ai = photos?.beta_ai?.TRANSPORT_HERO; // ROMI KTX AI image chosen by BOSS (2026.12.09), always captioned
  return el('header', { class: 'city43-hero tr43-hero' },
    ai?.file ? el('img', { class: 'city43-hero-img', src: ai.file, alt: '', decoding: 'async', width: '1280', height: '960' })
      : hero ? el('img', { class: 'city43-hero-img', src: hero.src, alt: '', decoding: 'async', width: '1280', height: '960' }) : null,
    el('div', { class: 'city43-top' },
      el('a', { class: 'city43-back', href: '#/home', 'aria-label': t().back }, svg('back')),
      header({ home: true })),
    el('div', { class: 'tr43-title' },
      el('h1', {}, el('span', { class: 'tr43-badge', 'aria-hidden': 'true' }, svg('train')), el('span', { lang: 'en' }, 'Transport')),
      el('p', { class: 'tr43-kicker', lang: 'en' }, 'TRAVEL IN KOREA'),
      el('p', { class: 'tr43-line' }, pick(d.tagline, lang))));
}
function transportMode(m) {
  const photo = card43Photo(m.id, photos);
  const ai = photos?.beta_ai?.[m.id]; // ROMI AI image chosen by BOSS (2026.12.09): shown first, always captioned
  return el('button', { type: 'button', class: 'tr43-mode', onclick: () => openSituation(m.guide) },
    ai?.file ? el('span', { class: 'tr43-ai' }, el('img', { src: ai.file, alt: '', loading: 'lazy', decoding: 'async', width: '400', height: '300' }))
    : photo ? el('img', { src: photo.src, alt: '', loading: 'lazy', decoding: 'async', width: '800', height: '600' }) : el('span', { class: 'tr43-ph' }, svg(m.icon)),
    el('span', { class: 'tr43-mode-body' },
      el('span', { class: 'tr43-mode-name' }, el('span', { class: 'tr43-ic', 'aria-hidden': 'true' }, svg(m.icon)), el('b', { lang: 'en' }, m.name)),
      el('span', { class: 'tr43-mode-line' }, pick(m.line, lang), svg('chevron', 'chev-right'))));
}
function transportTile(tile) {
  const links = (tile.links ?? []).map(serviceById).filter((x) => x?.official_url);
  const head = [svg(tile.icon), el('b', { lang: 'en' }, tile.title), el('span', {}, pick(tile.line, lang))];
  const main = tile.href ? el('a', { class: 'tr43-tile-main', href: tile.href }, ...head)
    : tile.guide != null ? el('button', { type: 'button', class: 'tr43-tile-main', onclick: () => openSituation(tile.guide) }, ...head)
      : el('div', { class: 'tr43-tile-main' }, ...head);
  return el('div', { class: 'tr43-tile' }, main,
    links.length ? el('div', { class: 'tr43-tile-links' }, ...links.map((x) => el('a', { href: x.official_url, target: '_blank', rel: 'noopener noreferrer', 'aria-label': `${t().trOfficial} · ${pick(x.name, lang)}` }, String(x.name?.en ?? '').split(' (')[0].replace(/ Transit Card$/, ''), svg('external')))) : null);
}
function transportDesign() {
  const d = editorial.transport_design;
  const routes = el('div', { class: 'tr43-routes' },
    el('h3', {}, svg('mappin'), el('span', { lang: 'en' }, 'Popular Routes')),
    el('ul', {}, ...d.routes.items.map((r) => el('li', {}, el('button', { type: 'button', onclick: () => mapSheet({ ...r, note: d.routes.note }) }, pick(r.name, lang))))));
  const shots = d.modes.filter((m) => !photos?.beta_ai?.[m.id]).map((m) => [m.name, card43Photo(m.id, photos)]).filter(([, p]) => p);
  const hero = heroPhoto('transport', photos);
  return el('section', { class: 'tr43-panel' },
    el('h2', { lang: 'en' }, 'How Do You Want to Travel?'),
    el('p', { class: 'tr43-sub' }, pick(d.choose, lang)),
    el('div', { class: 'tr43-modes' }, ...d.modes.map(transportMode)),
    routes,
    el('div', { class: 'tr43-tiles' }, ...d.tiles.map(transportTile)),
    (shots.length || (hero && !photos?.beta_ai?.TRANSPORT_HERO)) && el('p', { class: 'photo-credit tr43-credits' }, `${t().photoCredits}: `,
      ...[...(hero && !photos?.beta_ai?.TRANSPORT_HERO ? [['Transport', hero]] : []), ...shots].flatMap(([label, p], i) => [i ? ' / ' : null, el('span', {}, `${label} `, ...creditLink(p.credit))]).filter(Boolean)));
}

/* ---------- TRANSLATION (ROMI design "한국 여행 번역 도우미 화면", BOSS & ROMI approved 2026.12.09) ----------
   TRANSPORT system: palace photo hero (Translation / TRAVEL IN KOREA), one white panel: When You Can't Communicate
   (three cards open the existing Speak & Translate situations), Quick Translation Cards (eight groups of the existing
   15 show cards; each phrase shows Korean and English together, Show full screen, Copy Korean), Official Translation
   Tools (NAVER Papago, Google Translate). Every existing panel stays below. */
function phraseSheet(cat) {
  const cards = cat.card_refs.map((id) => byId(data.showCards?.cards ?? [], 'card_id', id)).filter(Boolean);
  const close = () => { dlg.close(); dlg.remove(); };
  const dlg = el('dialog', { class: 'map-sheet tl43-sheet', 'aria-label': cat.title },
    el('div', { class: 'map-sheet-head' },
      el('div', {}, el('b', { lang: 'en' }, cat.title.toUpperCase()), el('span', {}, pick(cat.line, lang))),
      el('button', { class: 'round-btn map-sheet-close', type: 'button', 'aria-label': t().close, onclick: close }, svg('close'))),
    el('ul', { class: 'list tl43-cards' }, ...cards.map(cardItem)));
  dlg.addEventListener('click', (e) => { if (e.target === dlg) close(); });
  dlg.addEventListener('close', () => dlg.remove());
  document.body.append(dlg);
  dlg.showModal();
}
const TRANSLATE_PROVIDERS = { google_translate: 'https://translate.google.com/' };
// TRAVEL TIPS official pages (checked 2026-12-09, HTTP 200): Korea Visa Portal (Ministry of Justice), VisitKorea electricity page (KTO).
const TIPS_PROVIDERS = { korea_visa_portal: 'https://www.visa.go.kr/', visitkorea_power: 'https://english.visitkorea.or.kr/svc/contents/contentsView.do?vcontsId=140041&menuSn=375' };

/* ---------- TRAVEL TIPS (ROMI "한국 여행 팁 가이드 UI" + mobile, BOSS & ROMI final approval 2026.12.09) ----------
   Clean Midnight Navy header (logo, back, language; no background photo, no extra top menu), one white panel: the existing
   tips search, Popular Travel Tips (4 photo cards), Before You Go (3 official pages), Helpful Travel Tips (8 tiles that open
   the screens holding that checked content). VOYAGER Tips, Before You Go details and the backup-phone guideline stay below. */
function tipsHero() {
  const ai = photos?.beta_ai?.TIPS_HERO; // ROMI palace night image (2026.12.09), internal BETA, no on-screen credit
  return el('header', { class: 'city43-hero tr43-hero tt43-hero' },
    ai?.file ? el('img', { class: 'city43-hero-img', src: ai.file, alt: '', decoding: 'async', width: '1672', height: '941' }) : null,
    el('div', { class: 'city43-top' },
      el('a', { class: 'city43-back', href: '#/home', 'aria-label': t().back }, svg('back')),
      header({ home: true })),
    el('div', { class: 'tr43-title tt43-title' },
      el('h1', {}, el('span', { class: 'tr43-badge', 'aria-hidden': 'true' }, svg('bulb')), el('span', { lang: 'en' }, 'Travel Tips')),
      el('div', { class: 'tt43-side' },
        el('p', { class: 'tr43-kicker', lang: 'en' }, 'KOREA TRAVEL GUIDE'),
        el('p', { class: 'tr43-line' }, pick(editorial.tips_design.tagline, lang)))));
}
function tipsDesign(searchHost) {
  const d = editorial.tips_design;
  const svc = (id) => byId(data.services.services, 'service_id', id);
  const power = el('div', { class: 'tt43-power', hidden: true },
    el('p', {}, svg('plug'), el('span', {}, pick(d.power.line, lang))),
    el('a', { class: 'source', href: TIPS_PROVIDERS[d.power.source_provider], target: '_blank', rel: 'noopener noreferrer' }, `${t().ttSource}: ${d.power.source_name}`, svg('external')));
  const scrollTo = (node) => node?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  const pop = (x) => {
    const photo = card43Photo(x.photo_ref, photos);
    const inner = [photo ? el('img', { class: 'tt43-photo', src: photo.src, alt: '', loading: 'lazy', decoding: 'async', width: '800', height: '600' }) : null,
      el('span', { class: 'tt43-pop-text' }, el('span', { class: 'tt43-ic' }, svg(x.icon)),
        el('span', {}, el('b', {}, pick(x.title, lang)), el('small', { lang: 'en' }, pick(x.sub, 'en'))))];
    if (x.href) return el('a', { class: 'tt43-pop', href: x.href }, ...inner);
    return el('button', { class: 'tt43-pop', type: 'button', 'aria-expanded': x.target === 'power' ? 'false' : null, onclick: (ev) => {
      if (x.target === 'before') scrollTo(document.getElementById('tips-before'));
      else { power.hidden = !power.hidden; ev.currentTarget.setAttribute('aria-expanded', String(!power.hidden)); if (!power.hidden) power.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); }
    } }, ...inner);
  };
  const shots = d.popular.map((x) => [pick(x.title, 'en'), card43Photo(x.photo_ref, photos)]).filter(([, p]) => p);
  return el('section', { class: 'tr43-panel tt43-panel' },
    searchHost,
    el('div', { class: 'tt43-head' }, el('h2', {}, t().ttPopular),
      el('button', { class: 'tt43-all', type: 'button', onclick: () => scrollTo(document.getElementById('tips-list')) }, t().ttViewAll, svg('chevron', 'chev-right'))),
    el('div', { class: 'tt43-pops' }, ...d.popular.map(pop)),
    power,
    el('div', { class: 'tt43-before' }, el('h2', {}, t().ttBefore),
      el('div', { class: 'tt43-before-row' }, ...d.before.map((x) => {
        const url = x.service_ref ? svc(x.service_ref)?.official_url : TIPS_PROVIDERS[x.provider];
        return url ? el('a', { class: 'tt43-bfg', href: url, target: '_blank', rel: 'noopener noreferrer' },
          el('span', { class: 'tt43-ic' }, svg(x.icon)), el('span', { class: 'tt43-bfg-t' }, el('b', {}, pick(x.title, lang)), lang === 'en' ? null : el('small', { lang: 'en' }, x.title.en)), svg('external')) : null;
      }).filter(Boolean))),
    el('h2', { class: 'tt43-h' }, t().ttHelpful),
    el('div', { class: 'tt43-helpful' }, ...d.helpful.map((x) => el('a', { class: 'tt43-help', href: x.href },
      svg(x.icon), lang === 'en' ? null : el('b', {}, x.ko), el('span', { lang: 'en' }, x.title)))),
    el('p', { class: 'photo-credit tr43-credits' }, `${t().photoCredits}: `,
      ...shots.flatMap(([label, p], i) => [i ? ' / ' : null, el('span', {}, `${label} `, ...creditLink(p.credit))]).filter(Boolean)));
} // provider address, like the map providers (checked 2026-12-09)
function translationHero() {
  const hero = heroPhoto('translation', photos); const d = editorial.translation_design;
  const ai = photos?.beta_ai?.TRANSLATION_HERO; // ROMI tourist-info AI image (2026.12.09), internal BETA
  return el('header', { class: 'city43-hero tr43-hero tl43-hero' },
    ai?.file ? el('img', { class: 'city43-hero-img', src: ai.file, alt: '', decoding: 'async', width: '1280', height: '960' }) : hero ? el('img', { class: 'city43-hero-img', src: hero.src, alt: '', decoding: 'async', width: '1280', height: '960' }) : null,
    el('div', { class: 'city43-top' },
      el('a', { class: 'city43-back', href: '#/home', 'aria-label': t().back }, svg('back')),
      header({ home: true })),
    el('div', { class: 'tr43-title' },
      el('h1', {}, el('span', { class: 'tr43-badge', 'aria-hidden': 'true' }, svg('speak')), el('span', { lang: 'en' }, 'Translation')),
      el('p', { class: 'tr43-kicker', lang: 'en' }, 'TRAVEL IN KOREA'),
      el('p', { class: 'tr43-line' }, pick(d.tagline, lang))));
}
let tl43Guide = null; // the situation guide, shown once inside the translation design panel
function translationDesign() {
  const d = editorial.translation_design;
  const guideList = tl43Guide?.querySelector('ul.list'); tl43Guide = null;
  const tools = d.tools.items.map((x) => { const sv = x.service_ref ? byId(data.services?.services ?? [], 'service_id', x.service_ref) : null;
    const url = sv?.official_url ?? TRANSLATE_PROVIDERS[x.provider]; return url ? el('a', { class: 'tl43-tool', href: url, target: '_blank', rel: 'noopener noreferrer' }, el('b', {}, x.name), svg('external')) : null; }).filter(Boolean);
  const hero = photos?.beta_ai?.TRANSLATION_HERO ? null : heroPhoto('translation', photos);
  return el('section', { class: 'tr43-panel tl43-panel' },
    el('h2', { lang: 'en' }, d.help.title),
    el('p', { class: 'tr43-sub' }, pick(d.help.line, lang)),
    guideList ? el('div', { id: 'speak-guide', class: 'tl43-guide' }, guideList)
      : el('div', { class: 'tl43-situations' }, ...d.situations.map((x) => el('button', { type: 'button', class: 'tl43-sit', onclick: () => openSituation(x.guide, '#speak-guide') },
        el('span', { class: 'tr43-ic tl43-ic', 'aria-hidden': 'true' }, svg(x.icon)),
        el('span', { class: 'tl43-sit-text' }, el('b', { lang: 'en' }, x.title), el('small', {}, pick(x.line, lang))), svg('chevron', 'chev-right')))),
    el('h2', { lang: 'en', class: 'tl43-h2' }, d.quick.title),
    el('p', { class: 'tr43-sub' }, pick(d.quick.line, lang)),
    el('div', { class: 'tl43-cats' }, ...d.categories.map((c) => el('button', { type: 'button', class: 'tl43-cat', onclick: () => phraseSheet(c) },
      svg(c.icon), el('span', {}, el('b', { lang: 'en' }, c.title), el('small', {}, pick(c.line, lang))), svg('chevron', 'chev-right')))),
    el('div', { class: 'tl43-tools' },
      el('div', { class: 'tl43-tools-head' }, svg('globe'), el('span', {}, el('b', { lang: 'en' }, d.tools.title), el('small', {}, pick(d.tools.line, lang)))),
      el('div', { class: 'tl43-tool-links' }, ...tools)),
    hero ? el('p', { class: 'photo-credit tr43-credits' }, `${t().photoCredits}: Translation `, ...creditLink(hero.credit)) : null);
}

function renderCity43(id, cfg) {
  const hero = heroPhoto(id, photos);
  const shots = cfg.cards.map((c) => [c, card43Photo(c.id, photos)]).filter(([, p]) => p);
  const q = pick(cfg.name, 'ko');
  const credit = (label, c) => el('span', {}, label ? `${label} ` : '',
    el('a', { href: c.sourceUrl, target: '_blank', rel: 'noopener noreferrer' }, `© ${c.author}`), ' · ',
    c.licenseUrl ? el('a', { href: c.licenseUrl, target: '_blank', rel: 'noopener noreferrer license' }, c.license) : c.license);
  const view = el('section', { class: 'detail city43' },
    el('header', { class: 'city43-hero' },
      hero ? el('img', { class: 'city43-hero-img', src: hero.src, alt: '', decoding: 'async', width: '1280', height: '960' }) : null,
      el('div', { class: 'city43-top' },
        el('a', { class: 'city43-back', href: '#/region/heart', 'aria-label': t().back }, svg('back')),
        header({ home: true })),
      el('div', { class: 'city43-title' },
        svg('pagoda', 'city43-mark'),
        lang === 'en' ? null : el('span', { class: 'city43-local' }, pick(cfg.name, lang)),
        el('h1', { lang: 'en' }, headline(cfg.name).toUpperCase()),
        lang === 'en' ? null : el('p', { class: 'city43-tagline' }, pick(cfg.tagline, lang)),
        el('p', { class: 'city43-tagline-en', lang: 'en' }, pick(cfg.tagline, 'en')),
        cfg.badge ? el('span', { class: 'city43-badge' }, svg('landmark'), pick(cfg.badge, lang)) : null)),
    el('div', { class: 'city43-grid' }, ...cfg.cards.map(city43Card)),
    el('div', { class: 'city-maps city43-maps' },
      ...screenMapLinks({ mapQuery: q }, q).map((l) => el('a', { class: 'city-map-btn', href: l.url, target: '_blank', rel: 'noopener noreferrer',
        'aria-label': `${t().open}: ${providerText(l, 'name')} · ${pick(cfg.name, lang)}` }, svg('map'), el('span', {}, providerText(l, 'name')), svg('external'))),
      el('a', { class: 'city-map-btn', href: '#/menu/transport' }, svg('route'), el('span', {}, t().cityHowTo))),
    el('p', { class: 'photo-credit city43-credits' }, `${t().photoCredits}: `,
      ...[hero ? credit(headline(cfg.name), hero.credit) : null, ...shots.map(([c, p]) => credit(headline(c.name), p.credit))]
        .filter(Boolean).flatMap((x, i) => (i ? [' / ', x] : [x]))),
    el('p', { class: 'mag-note' }, t().regionNote),
    bottomNav(true, { bilingual: true }));
  main.replaceChildren(view);
  window.scrollTo(0, 0);
}

function renderCity(id) {
  const cfg = cityCfg(id); const heart = REGIONS.find((r) => r.journey);
  if (!cfg || !heart) { location.hash = '#/region/heart'; return; }
  if (cfg.cards?.length) { renderCity43(id, cfg); return; }
  const cover = coverPhoto(id, photos);
  const grid = el('div', { class: 'city-grid' });
  loadRegionData(heart).then((r) => {
    const g = r?.groups.find((x) => x.id === cfg.group);
    if (!g) { location.hash = '#/region/heart'; return; }
    grid.replaceChildren(...g.cards.map(cityCard));
  });
  const q = pick(cfg.name, 'ko');
  const mapsRow = el('div', { class: 'city-maps' },
    ...screenMapLinks({ mapQuery: q }, q).map((l) => el('a', { class: 'city-map-btn', href: l.url, target: '_blank', rel: 'noopener noreferrer',
      'aria-label': `${t().open}: ${providerText(l, 'name')} · ${pick(cfg.name, lang)}` }, svg('map'), el('span', {}, providerText(l, 'name')), svg('external'))),
    el('a', { class: 'city-map-btn', href: '#/menu/transport' }, svg('route'), el('span', {}, t().cityHowTo)));
  const view = el('section', { class: 'detail magazine detail-city' },
    el('div', { class: 'detail-top' }, el('a', { class: 'back', href: '#/region/heart', 'aria-label': t().back }, svg('back')), el('span', { class: 'spacer' }), langPill()),
    el('header', { class: 'city-hero' },
      cover ? el('img', { class: 'city-hero-img', src: cover.src, alt: '', decoding: 'async', width: '960', height: '480' }) : null,
      el('div', { class: 'city-hero-text' },
        el('span', { class: 'city-tagline' }, pick(cfg.tagline, lang)),
        el('h1', { lang: 'en' }, headline(cfg.name).toUpperCase(), lang === 'en' ? null : el('small', { lang }, pick(cfg.name, lang))),
        el('span', { class: 'city-unesco' }, svg('landmark'), pick(cfg.badge, lang)),
        el('p', { class: 'city-intro' }, pick(cfg.line, lang)))),
    cover ? creditLine(cover.credit, 'city-hero-credit') : null,
    grid, mapsRow,
    el('p', { class: 'mag-note' }, t().regionNote),
    bottomNav(true));
  main.replaceChildren(view);
  window.scrollTo(0, 0);
}

/* Region detail pages use the approved GYEONGJU template (ROMI QC 2026.12.09): Midnight Navy, 4:3 photo cards
   (c43-card), one "View map" button that opens the map choice sheet (every map link kept there). Notes, prices,
   items, official links and photo credits stay on the card. */
const seasonPhoto = (id) => { const ref = editorial?.festival_design?.season_photos?.[id]; return ref ? card43Photo(ref, photos) : null; };
function regionCard(card, menu) {
  const place = pick(card.place, lang);
  const title = card.title ? card.title : card.place;
  const aiMenu = photos?.beta_ai?.[`${card.id}@${menu?.id}`]; // per-menu image wins
  const spPhoto = aiMenu ? null : seasonPhoto(card.id);
  const c = spPhoto ? spPhoto.credit : card.photo && !aiMenu ? card.photoCredit : null;
  const ai = aiMenu ?? (!card.photo ? photos?.beta_ai?.[card.id] : null);
  return el('article', { class: 'c43-card region43-card' },
    el('figure', { class: 'c43-figure' },
      spPhoto || (card.photo && !aiMenu) ? el('img', { class: 'c43-photo', src: spPhoto?.src ?? card.photo, alt: place, loading: 'lazy', decoding: 'async', width: '800', height: '600' })
      : ai?.file ? el('img', { class: 'c43-photo', src: ai.file, alt: place, loading: 'lazy', decoding: 'async', width: '800', height: '600' })
        : el('div', { class: 'c43-photo screen-ph', role: 'img', 'aria-label': `${place} · ${t().screenPhotoSoon}` }, svg(menu.icon)),
      c ? el('figcaption', { class: 'photo-credit' },
        el('a', { href: c.sourceUrl, target: '_blank', rel: 'noopener noreferrer' }, `© ${c.author}`), ' · ',
        c.licenseUrl ? el('a', { href: c.licenseUrl, target: '_blank', rel: 'noopener noreferrer license' }, c.license) : c.license) : null),
    el('div', { class: 'c43-body' },
      card.work || card.tag ? el('p', { class: 'screen-work' }, card.work ? pick(card.work, lang) : pick(card.tag, lang)) : null,
      el('h2', { lang: 'en' }, headline(title).toUpperCase()),
      lang === 'en' ? null : el('p', { class: 'c43-local' }, pick(title, lang)),
      card.title ? el('p', { class: 'screen-region' }, place) : card.region ? el('p', { class: 'screen-region' }, pick(card.region, lang)) : null,
      card.price ? el('p', { class: `screen-price${card.price.kind === 'paid' ? ' is-paid' : ''}` }, pick(card.price, lang)) : null,
      el('p', { class: 'c43-line' }, pick(card.line, lang)),
      card.items?.[lang]?.length || card.items?.en?.length
        ? el('div', { class: 'screen-items' }, el('b', {}, t().shopItems), el('ul', {}, (card.items[lang]?.length ? card.items[lang] : card.items.en).map((x) => el('li', {}, x))))
        : null,
      card.note ? el('p', { class: 'screen-note' }, pick(card.note, lang)) : null,
      el('div', { class: 'c43-actions' },
        card.maps?.length ? el('button', { class: 'c43-map', type: 'button', onclick: () => mapSheet({ ...card, name: title, note: null }) }, svg('mappin'), el('span', {}, t().mapView), svg('chevron', 'chev-right')) : null),
      card.official ? el('div', { class: 'mag-links screen-links' }, el('a', { class: 'mag-link', href: card.official, target: '_blank', rel: 'noopener noreferrer' }, t().screenOfficial, svg('external'))) : null,
      card.officials?.length ? el('div', { class: 'mag-links screen-links' }, card.officials.map((o) => el('a', { class: 'mag-link', href: o.url, target: '_blank', rel: 'noopener noreferrer' },
        o.label ? `${t().screenOfficial} · ${pick(o.label, lang)}` : t().screenOfficial, svg('external')))) : null));
}
// One island-wide picture above a group (JULIE field check 2026-12-10: Ulleungdo & Dokdo screen had no picture).
// Same two images as the LOOP island panel; shown for the island, never on a single place card.
function groupIslandPhoto(g) {
  const a = g.photo?.id ? photos?.beta_ai?.[g.photo.id] : null;
  if (!a?.file) return [];
  return [el('figure', { class: 'region-island-photo' },
    el('img', { class: 'c43-photo', src: a.file, alt: pick(g.photo.label, 'en'), loading: 'lazy', decoding: 'async', width: '1200', height: '900' }),
    el('figcaption', { lang: 'en' }, pick(g.photo.label, 'en')))];
}
// No grey photo box on a card without a real photo, for groups that ask for it (ROMI 2026-12-10, Ulleungdo & Dokdo).
function withoutEmptyPhoto(card, hide) {
  if (hide) card.querySelector('.screen-ph')?.closest('.c43-figure')?.remove();
  return card;
}
function regionGroup(g, menu) {
  return el('section', { class: 'screen-group', 'data-group': g.id ?? '' },
    el('h2', { class: 'screen-group-title' }, pick(g.title, lang)),
    g.intro ? el('p', { class: 'screen-group-intro' }, pick(g.intro, lang)) : null,
    ...groupIslandPhoto(g),
    el('div', { class: 'city43-grid' }, g.cards.map((card) => withoutEmptyPhoto(regionCard(card, menu), g.hide_empty_photo === true))),
    g.cross && findMenu(g.cross.menu) ? el('a', { class: 'screen-cross', href: `#/menu/${g.cross.menu}` }, pick(g.cross.text, lang), ' →') : null);
}
function renderRegion(id, group = null) {
  const region = findRegion(id);
  if (!region) return renderHome();
  const menu = { id: 'explore', icon: 'pin', tint: 'mint', label: { ko: '', en: '' } };
  const title = el('h1', {});
  const intro = el('p', { class: 'mag-note screen-intro' });
  const transport = el('div', {});
  const body = el('div', { class: 'screen-groups' });
  loadRegionData(region).then((r) => {
    if (!r) { location.hash = '#/menu/explore'; return; }
    title.textContent = headline(r.name);
    intro.textContent = r.line ? pick(r.line, lang) : '';
    if (r.transport) transport.replaceChildren(el('section', { class: 'panel region-transport' },
      el('h2', {}, pick(r.transport.title, lang)),
      el('ul', { class: 'region-transport-lines' }, (r.transport.lines[lang] ?? r.transport.lines.en).map((x) => el('li', {}, x)))));
    const guides = (r.guides ?? []).map((g) => el('section', { class: 'panel region-transport region-guide' },
      el('h2', {}, pick(g.title, lang)),
      el('ul', { class: 'region-transport-lines' }, (g.lines[lang] ?? g.lines.en).map((x) => el('li', {}, x)))));
    const foods = r.foods ? el('section', { class: 'panel region-transport region-foods' },
      el('h2', {}, pick(r.foods.title, lang)),
      el('ul', { class: 'region-food-list' }, r.foods.items.map((f) => el('li', {}, el('b', {}, pick(f.name, lang)), el('span', {}, pick(f.line, lang)))))) : null;
    body.replaceChildren(...r.groups.map((g) => {
      const section = regionGroup(g, menu); const city = cityFor(region.id, g.id);
      section.dataset.group = g.id;
      // A city with its own screen gets a photo banner at the top of its group; the cards below stay as they were.
      if (city) section.insertBefore(coverCard({ id: city, href: `#/city/${city}`, name: cityCfg(city).name, line: cityCfg(city).tagline, kind: 'region' }), section.children[1] ?? null);
      return section;
    }), ...guides, ...(foods ? [foods] : []));
    const target = group ? body.querySelector(`[data-group="${CSS.escape(group)}"]`) : null;
    if (target) requestAnimationFrame(() => target.scrollIntoView({ block: 'start' }));
  });
  const view = el('section', { class: 'detail city43 region43' },
    el('div', { class: 'city43-top' }, el('a', { class: 'city43-back', href: '#/menu/explore', 'aria-label': t().back }, svg('back')), header({ home: true })),
    el('div', { class: 'city43-title' }, title, intro),
    transport, body,
    el('p', { class: 'mag-note' }, t().regionNote),
    bottomNav(true, { bilingual: true }));
  main.replaceChildren(view);
  window.scrollTo(0, 0);
}

/* ---------- STAY (ROMI design "서울 숙소 여행 가이드", BOSS & ROMI approved 2026.12.09) ----------
   Navy header with the bed mark and English "Stay", a line in the chosen language, filter chips (All / Hanok / Hotels /
   Resorts) and four equal photo cards (editorial stay_types). Each card: icon, name, areas (linked to existing content
   where the app has it), one line, and one View map button. WHERE TO STAY IN SEOUL with its named hotels stays below. */
const STAY_FILTERS = [['all', 'grid', 'stayAll'], ['hotel', 'building', 'stayHotel'], ['hanok', 'hanok', 'stayHanok'], ['resort', 'palm', 'stayResort'], ['boutique', 'star', 'stayBoutique']];
function stayArea(a, c) {
  const name = pick(a, lang);
  if (a.href?.startsWith('#/')) return el('a', { href: a.href }, name);
  if (a.href === '#stay-areas') return el('button', { type: 'button', onclick: () => document.getElementById('stay-areas')?.scrollIntoView({ behavior: 'smooth', block: 'start' }) }, name);
  // every neighbourhood tag is tappable: tags without an in-app page open a map search for that area
  return el('button', { type: 'button', onclick: () => mapSheet({ ...c, maps: [{ label: a, query: `${a.ko} 숙소` }] }) }, name);
}
function stayTypeCard(c) {
  const photo = card43Photo(c.id, photos);
  const ai = photos?.beta_ai?.[c.id]; // ROMI AI image chosen by BOSS (2026.12.09): shown first, always captioned
  return el('article', { class: 'c43-card stay43-card', 'data-type': c.type },
    ai?.file ? el('figure', { class: 'stay43-ai' },
      el('img', { class: 'c43-photo', src: ai.file, alt: '', loading: 'lazy', decoding: 'async' }))
    : photo ? el('img', { class: 'c43-photo', src: photo.src, alt: '', loading: 'lazy', decoding: 'async', width: '800', height: '600' })
      : el('div', { class: 'c43-photo screen-ph' }, svg('bed')),
    el('div', { class: 'c43-body stay43-body' },
      el('span', { class: 'stay43-icon', 'aria-hidden': 'true' }, svg(c.icon)),
      el('div', { class: 'stay43-text' },
        el('h2', {}, pick(c.name, lang)),
        el('p', { class: 'stay43-areas' }, ...c.areas.flatMap((a, i) => [i ? el('span', { class: 'stay43-dot', 'aria-hidden': 'true' }, ' · ') : null, stayArea(a, c)]).filter(Boolean)),
        el('p', { class: 'c43-line' }, pick(c.line, lang)))),
    el('div', { class: 'c43-actions' },
      el('button', { class: 'c43-map', type: 'button', onclick: () => mapSheet(c) }, svg('mappin'), el('span', {}, t().mapView), svg('chevron', 'chev-right'))));
}
function stayTypes() {
  const items = editorial?.stay_types?.items ?? [];
  const grid = el('div', { class: 'stay43-grid' }, ...items.map(stayTypeCard));
  const chips = STAY_FILTERS.map(([type, icon, key]) => el('button', { type: 'button', class: 'stay43-chip', 'aria-pressed': String(type === 'all'), 'data-type': type,
    onclick: () => {
      for (const b of chips) b.setAttribute('aria-pressed', String(b.dataset.type === type));
      for (const card of grid.children) card.hidden = type !== 'all' && card.dataset.type !== type;
    } }, svg(icon), el('span', {}, t()[key])));
  return [el('div', { class: 'stay43-filters', role: 'group', 'aria-label': t().stayFilter }, ...chips), grid];
}
function stayHero() {
  const d = editorial.stay_types;
  return el('header', { class: 'city43-hero stay43-hero' },
    el('div', { class: 'city43-top' },
      el('a', { class: 'city43-back', href: '#/home', 'aria-label': t().back }, svg('back')),
      header({ home: true })),
    el('div', { class: 'stay43-title' },
      el('h1', {}, svg('bed', 'stay43-mark'), el('span', { lang: 'en' }, 'Stay')),
      el('p', {}, pick(d.title, lang)),
      el('span', { class: 'stay43-rule', 'aria-hidden': 'true' })));
}
// Compare & Book Your Stay (BOSS 2026.12.09): four official booking sites. To switch to partner (affiliate) links
// later, fill in `affiliate` — the button uses it instead of `url`; nothing else changes.
const STAY_BOOKING = [
  { id: 'trip', name: 'Trip.com', url: 'https://www.trip.com/', affiliate: null },
  { id: 'agoda', name: 'Agoda', url: 'https://www.agoda.com/', affiliate: null },
  { id: 'booking', name: 'Booking.com', url: 'https://www.booking.com/', affiliate: null },
  { id: 'nol', name: 'Yanolja (NOL)', url: 'https://nol.yanolja.com/', affiliate: null }, // yanolja.com redirects here (checked 2026-12-09)
];
function stayBooking() {
  return el('section', { class: 'stay43-book', 'aria-labelledby': 'stay-book-title' },
    el('h2', { id: 'stay-book-title', lang: 'en' }, 'Compare & Book Your Stay'),
    lang === 'en' ? null : el('p', { class: 'stay43-book-sub' }, t().stayBookSub),
    el('div', { class: 'stay43-book-grid' }, ...STAY_BOOKING.map((b) => el('a', { class: 'stay43-book-btn', href: b.affiliate || b.url, target: '_blank', rel: 'noopener noreferrer sponsored',
      'data-provider': b.id, 'aria-label': `${b.name} · ${t().stayBookOpen}` }, el('b', { lang: 'en' }, b.name), svg('external')))));
}
function stayCredits() {
  const shots = (editorial?.stay_types?.items ?? []).filter((c) => !photos?.beta_ai?.[c.id]).map((c) => [pick(c.name, lang), card43Photo(c.id, photos)]).filter(([, p]) => p);
  if (!shots.length) return null; // every card shows a captioned ROMI AI image
  return el('p', { class: 'photo-credit city43-credits' }, `${t().photoCredits}: `,
    ...shots.flatMap(([label, p], i) => [i ? ' / ' : null, el('span', {}, `${label} `, ...creditLink(p.credit))]).filter(Boolean));
}

function stayAreasPanel(menu) {
  const grid = el('div', { class: 'stay-grid city43-grid' });
  const section = panel(t().stayTitle, el('p', { class: 'note' }, t().stayNote), grid);
  section.id = 'stay-areas';
  loadStay().then((areas) => { if (!areas.length) section.remove(); else grid.replaceChildren(...areas.map((a) => stayAreaCard(a, menu))); });
  return section;
}

function renderDetail(id) {
  const menu = findMenu(id);
  if (!menu) return renderHome();
  const badge = el('span', { class: `badge ${menu.sos ? 'sos' : `tint-${menu.tint ?? 'sky'}`}` }, svg(menu.icon));
  const ttView = menu.id === 'travel_tips' && menu.status !== 'soon' && editorial?.tips_design?.popular?.length;
  const ttSearch = ttView ? el('div', { class: 'tt43-search' }) : null;
  const sections = [];

  if (menu.status === 'soon') {
    sections.push(el('section', { class: 'panel coming' }, svg(menu.icon), el('h2', {}, t().soonTitle), el('p', {}, t().soonBody)));
  } else {
    const modules = menu.modules ?? [];
    const cardScreen = ['screen', 'seasons', 'picks'].find((m) => modules.includes(m));
    if (cardScreen) { renderScreen(menu, badge, CARD_SCREENS[cardScreen]); return; }
    const magazine = data.magazine?.[menu.id];
    if (magazine?.length) { renderMagazine(menu, magazine, badge); return; }
    if (menu.id === 'maps') sections.push(mapPanel(menu)); // Maps screen: the map services come first
    if (modules.includes('safety')) sections.push(...[sosPanel(), sosGuidePanel(), offlinePanel()].filter(Boolean));
    if (menu.id === 'transport') { const g = transportGuidePanel(); if (g) sections.push(g); } // situations first (ROMI ③)
    if (menu.id === 'stay') sections.push(stayAreasPanel(menu)); // WHERE TO STAY IN SEOUL first (MISSION 04)
    if (modules.includes('shopping')) sections.push(shoppingPanel(menu)); // K-SHOPPING & K-BEAUTY first (MISSION 05)
    const dest43 = menu.id === 'explore' && editorial?.destinations?.items?.length; // ROMI DESTINATIONS design 2026.12.09: one grid holds every region
    if (modules.includes('regions')) sections.push(...(dest43 ? [destGrid(), journeysPanel()] : [journeysPanel(), regionsPanel()])); // DISCOVER KOREA regions (MISSION 08)
    { const g = menuGuidePanel(menu.id); if (g && menu.id === 'speak_translate' && editorial?.translation_design) tl43Guide = g; else if (g) sections.push(g); } // Daily Life, Stay situations first; Speak & Translate shows them inside the one "When You Can't Communicate" block (ROMI 2026.12.09)
    if (menu.id !== 'maps' && MAP_QUICK[menu.id]) sections.push(mapPanel(menu)); // place screens: open a place in a map
    if (modules.includes('tips')) sections.push(tipsPanel(null, { searchHost: ttSearch }));
    if (modules.includes('first24Hours')) sections.push(stepsPanel());
    if (modules.includes('beforeYouGo')) sections.push(beforePanel());
    // (backupPanel removed from Travel Tips, ROMI 2026.12.09: merged into the pre-departure card BYG_03)
    if (!modules.includes('tips')) sections.push(tipsPanel(menu.label.en)); // VOYAGER Tips for this menu (GEMINI menu_target)
    const services = servicesFor(menu);
    if (services.length) sections.push(panel(t().services, el('ul', { class: 'list' }, services.map(serviceItem))));
    const cards = cardsFor(menu);
    if (cards.length) sections.push(panel(t().cards, el('p', { class: 'note', style: 'margin-bottom:10px' }, t().cardsHint), el('ul', { class: 'list' }, cards.map(cardItem))));
    if (!HIDE_UNVERIFIED && menu.pendingServices?.length) sections.push(panel(t().pendingServices,
      el('p', { class: 'note' }, t().pendingServicesNote),
      el('ul', { class: 'pending-services' }, menu.pendingServices.map((key) => el('li', {}, S.pendingServices?.[key] ?? loc(PENDING_SERVICES[key]?.label) ?? key)))));
    if (menu.status === 'partial') sections.push(panel(null, el('p', { class: 'note' }, t().partial)));
    if (dest43 && modules.includes('regions')) sections.push(destCredits()); // PHOTO CREDITS in its own area at the end (ROMI 2026.12.09)
  }

  const destView = menu.id === 'explore' && menu.status !== 'soon' && editorial?.destinations?.items?.length;
  const stayView = menu.id === 'stay' && menu.status !== 'soon' && editorial?.stay_types?.items?.length;
  const trView = menu.id === 'transport' && menu.status !== 'soon' && editorial?.transport_design?.modes?.length;
  const tlView = menu.id === 'speak_translate' && menu.status !== 'soon' && editorial?.translation_design?.categories?.length;
  const dailyView = menu.id === 'daily_life' && menu.status !== 'soon' && editorial?.daily_design?.featured?.length;
  const view = destView ? el('section', { class: 'detail city43 dest43' }, destHero(), ...sections, bottomNav(true, { bilingual: true }))
    : stayView ? el('section', { class: 'detail city43 stay43' }, stayHero(), ...stayTypes(), stayBooking(), stayCredits(), ...sections, bottomNav(true, { bilingual: true }))
    : trView ? el('section', { class: 'detail city43 tr43' }, transportHero(), transportDesign(), ...sections, bottomNav(true, { bilingual: true }))
    : tlView ? el('section', { class: 'detail city43 tr43 tl43' }, translationHero(), translationDesign(), ...sections, bottomNav(true, { bilingual: true }))
    : ttView ? el('section', { class: 'detail city43 tr43 tt43' }, tipsHero(), tipsDesign(ttSearch), ...sections, bottomNav(true, { bilingual: true }))
    : dailyView ? el('section', { class: 'detail city43 tr43 daily43' }, dailyHero(), dailyDesign(), ...sections, bottomNav(true, { bilingual: true })) : el('section', { class: menu.id === 'travel_arrival' ? 'detail detail-arrival' : 'detail' },
    el('div', { class: 'detail-top' },
      el('a', { class: 'back', href: '#/home', 'aria-label': t().back }, svg('back')),
      el('span', { class: 'spacer' }),
      langPill(),
    ),
    menu.id === 'travel_arrival' ? arrivalHero() : null, // full width under the top bar (ROMI design)
    // ENGLISH HEADLINES: the arrival screen title is English; the menu name in the chosen language stays beside it.
    menu.id === 'travel_arrival'
      ? el('div', { class: 'detail-head arrival-head' }, badge, el('h1', { lang: 'en' }, 'ARRIVAL IN KOREA'), lang === 'en' ? null : el('span', { class: 'arrival-local' }, localName(menu)))
      : el('div', { class: 'detail-head' }, badge, el('h1', {}, menu.id === 'explore' ? 'TRAVEL DESTINATIONS' : label(menu))),
    ...sections,
    bottomNav(true),
  );
  main.replaceChildren(view);
  window.scrollTo(0, 0);
}

/* ---------- Router ---------- */
function render() {
  document.documentElement.lang = lang;
  const route = location.hash.slice(1) || '/';
  // Official Seoul photo on Welcome and Explore Korea only (BOSS & ROMI FINAL APPROVAL, 2026.12.07).
  document.body.classList.toggle('bg-photo', route === '/home');
  document.body.classList.toggle('hero-home', route === '/');
  // (hero-home above: premium home draft, aerial Korea image on the first screen only)
  document.body.classList.toggle('bg-navy', route.startsWith('/city/') || route.startsWith('/region/') || route === '/menu/explore' || route === '/menu/stay' || route === '/menu/transport' || route === '/menu/food_cafe' || route === '/menu/speak_translate' || route === '/menu/daily_life' || route === '/menu/travel_tips' || route === '/menu/events_festivals' || route === '/menu/travel_arrival' || route === '/menu/top_picks' || route === '/menu/k_experience' || route === '/loop'); // ROMI design guide: Midnight Navy
  if (route === '/home') renderHome();
  else if (route === '/plan') renderPlan();
  else if (route === '/plan/edit') renderPlan({ edit: true });
  else if (route.startsWith('/menu/')) renderDetail(decodeURIComponent(route.slice(6)));
  else if (route === '/loop') renderLoop();
  else if (route.startsWith('/region/')) { const [rid, group] = route.slice(8).split('/').map(decodeURIComponent); renderRegion(rid, group); } // #/region/heart/ANDONG opens that group
  else if (route.startsWith('/city/')) renderCity(decodeURIComponent(route.slice(6)));
  else renderWelcome();
}

// Switches instantly on the same screen, keeps the scroll position and anything typed in the trip form, and remembers the choice.
async function toggleLanguage() {
  const form = document.querySelector('.plan-form');
  if (form) planDraft = Object.fromEntries(new FormData(form));
  const y = window.scrollY;
  await setLanguage(nextLanguage(lang));
  window.scrollTo(0, y);
}
async function setLanguage(code) {
  lang = code;
  await ensureStrings(lang, readJson);
  S = stringsFor(lang);
  overlay = await loadOverlay(lang);
  saveLanguage(storage, lang);
  render();
}

window.addEventListener('hashchange', render);

if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  navigator.serviceWorker.register(new URL('../sw.mjs', import.meta.url), { scope: new URL('../', import.meta.url).pathname })
    .catch((error) => console.warn('Offline cache not available:', error));
}
window.addEventListener('offline', () => toast(t().offlineNow));

try {
  const [original, ed] = await Promise.all([loadCountryData('kr', readJson), readJson(EDITORIAL_PATH('kr')).catch(() => ({})), ensureStrings(lang, readJson)]);
  editorial = ed;
  photos = await readJson('country-packs/kr/photos.json').catch(() => null);
  ({ data, overlay: edOverlay } = applyEditorial(original, null, editorial));
  overlay = await loadOverlay(lang);
  S = stringsFor(lang);
  render();
} catch (error) {
  console.error(error);
  // Shown even if the text files themselves could not be loaded.
  main.replaceChildren(el('section', { class: 'error-panel' },
    el('p', { lang: 'en' }, 'The guide could not be loaded. Please check that the local server is running.'),
    el('p', { lang: 'ko' }, '안내를 불러오지 못했습니다. 로컬 서버가 실행 중인지 확인해 주세요.')));
}
