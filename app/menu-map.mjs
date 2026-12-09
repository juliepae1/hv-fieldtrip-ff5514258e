// HELLO VOYAGER ALPHA — 13 screen menus (official design DESIGN_ROMI_FINAL_v1.png)
// mapped onto the existing 6 data menus in country-packs/kr/menus.json.
// Data files are not changed. A menu with no data shows "coming soon" — nothing is invented.
//
// status: 'ready'   = existing data covers the screen
//         'partial' = some existing data (show cards / modules) covers part of it
//         'soon'    = no data yet

export const MAIN_MENUS = [
  { id: 'travel_arrival', icon: 'plane', tint: 'blue',
    label: { en: 'Travel & Arrival', ko: '입국 · 도착' },
    dataMenu: 'MENU_01', modules: ['beforeYouGo', 'first24Hours'], status: 'ready' },
  { id: 'stay', icon: 'bed', tint: 'peach',
    label: { en: 'Stay', ko: '숙소' },
    dataMenu: null, showCards: ['SC_02', 'SC_05'], extraServices: ['KR_MAP_NAVER', 'KR_MAP_KAKAO'], status: 'partial' },
  { id: 'explore', icon: 'pin', tint: 'mint',
    label: { en: 'Explore', ko: '탐색' },
    dataMenu: 'MENU_02', modules: ['regions'], status: 'ready' }, // DISCOVER KOREA regions (MISSION 08)
  { id: 'transport', icon: 'train', tint: 'lilac',
    label: { en: 'Transport', ko: '교통' },
    dataMenu: 'MENU_04', extraServices: ['KR_MAP_NAVER', 'KR_MAP_KAKAO'], status: 'ready' },
  { id: 'food_cafe', icon: 'food', tint: 'butter',
    label: { en: 'Food & Café', ko: '음식 · 카페' },
    dataMenu: null, showCards: ['SC_06', 'SC_07'], extraServices: ['KR_MAP_NAVER', 'KR_MAP_KAKAO', 'KR_LIFE_PAPAGO'], pendingServices: ['naver_reservation'], status: 'partial' },
  { id: 'speak_translate', icon: 'speak', tint: 'sky',
    label: { en: 'Speak & Translate', ko: '말하기 · 번역' },
    dataMenu: 'MENU_03', extraServices: ['KR_LIFE_PAPAGO'], status: 'ready' },
  { id: 'daily_life', icon: 'bag', tint: 'lemon',
    label: { en: 'Daily Life', ko: '생활' },
    dataMenu: 'MENU_05', modules: ['shopping'], pendingServices: ['naver_shopping'], status: 'ready' }, // K-SHOPPING (MISSION 05)
  { id: 'travel_tips', icon: 'bulb', tint: 'rose',
    label: { en: 'Travel Tips', ko: '여행 팁' },
    dataMenu: null, modules: ['tips', 'beforeYouGo', 'safetyGuideline'], pendingServices: ['naver_weather', 'naver_blog'], status: 'partial' },
];

export const BOTTOM_MENUS = [
  // SEOUL TOP PICKS (MISSION 07) and FOUR SEASONS (MISSION 06): same card screen as K-Experience (app/screen.mjs)
  { id: 'top_picks', icon: 'star', label: { en: 'Top Picks', ko: '추천' }, dataMenu: null, modules: ['picks'], status: 'partial' },
  { id: 'events_festivals', icon: 'calendar', label: { en: 'Events & Festivals', ko: '축제 · 행사' }, dataMenu: null, modules: ['seasons'], status: 'partial' },
  // FROM SCREEN TO REAL LIFE cards (ROMI FINAL IMPLEMENTATION ORDER, 2026.12.08): app/screen.mjs
  { id: 'k_experience', icon: 'gift', label: { en: 'K-Experience', ko: 'K-체험' }, dataMenu: null, modules: ['screen'], status: 'partial' },
  { id: 'maps', icon: 'map', label: { en: 'Maps', ko: '지도' }, dataMenu: 'MENU_02', status: 'ready' },
  // Always last (far right), always red — official design rule.
  { id: 'help_sos', icon: 'phone', label: { en: 'Help & SOS', ko: '긴급 · SOS' }, dataMenu: 'MENU_06', modules: ['safety'], status: 'ready', sos: true },
];

export const ALL_MENUS = [...MAIN_MENUS, ...BOTTOM_MENUS];

export function findMenu(id) {
  return ALL_MENUS.find((menu) => menu.id === id) ?? null;
}

// NAVER services approved by ROMI (2026.12.07) but not yet in the country pack.
// Shown as PENDING until GEMINI's official links and terms are delivered and approved. No links invented here.
export const PENDING_SERVICES = {
  naver_weather: { label: { en: 'NAVER Weather', ko: '네이버 날씨' }, tier: 'P1' },
  naver_blog: { label: { en: 'NAVER Blog', ko: '네이버 블로그' }, tier: 'P1' },
  naver_reservation: { label: { en: 'NAVER Reservation', ko: '네이버 예약' }, tier: 'P2' },
  naver_shopping: { label: { en: 'NAVER Shopping', ko: '네이버 쇼핑' }, tier: 'P2' },
};
