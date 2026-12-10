// Line icons for HELLO VOYAGER ALPHA (official design: simple navy line icons).
// Static, trusted SVG markup only — never interpolate data into these strings.

const paths = {
  plane: '<path d="M3 17.5 8 16l4.6-8.8 2.2.6-2.4 6.6 6-1.9 1.7-2.6 1.7.6-1.3 3.4 2.6.9c.7.3.8 1.1.1 1.4L11.4 20c-1.7.6-3.6.4-5.2-.4z"/><path d="M3 21.5h18"/>',
  bed: '<path d="M4 12.5V8a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v4.5"/><path d="M7 12.5v-2.2a1 1 0 0 1 1-1h2.6a1 1 0 0 1 1 1v2.2M12.4 12.5v-2.2a1 1 0 0 1 1-1H16a1 1 0 0 1 1 1v2.2"/><rect x="2.5" y="12.5" width="19" height="5.5" rx="1.6"/><path d="M4.5 18v2.5M19.5 18v2.5"/>',
  pin: '<path d="M12 14.5s4.2-3.9 4.2-7.1a4.2 4.2 0 0 0-8.4 0c0 3.2 4.2 7.1 4.2 7.1z"/><circle cx="12" cy="7.4" r="1.5"/><path d="M7.4 12.6 3 14.4v6.2l5.8-2.1 6.4 2.1 5.8-2.1v-6.2l-3.9 1.5"/>',
  train: '<rect x="5.5" y="3" width="13" height="13.5" rx="3"/><path d="M5.5 10h13M9.5 5.5h5"/><circle cx="9" cy="13.3" r=".9" fill="currentColor" stroke="none"/><circle cx="15" cy="13.3" r=".9" fill="currentColor" stroke="none"/><path d="m8.5 16.5-2.2 4M15.5 16.5l2.2 4M7.4 19h9.2"/>',
  food: '<path d="M7.5 3v6.5M5 3v4a2.5 2.5 0 0 0 5 0V3M7.5 9.5V21"/><path d="M16.5 3c-1.7 0-3 2-3 4.8 0 2.3 1.3 3.7 3 3.7V21M16.5 3v8.5"/>',
  speak: '<path d="M3 5.5A2 2 0 0 1 5 3.5h8a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2H8.2L5 15v-2.5a2 2 0 0 1-2-2z"/><path d="M7 9.8 8.6 6l1.6 3.8M7.5 8.7h2.2"/><path d="M11 12.5v1.5a2 2 0 0 0 2 2h3.8l3.2 2.5V16a2 2 0 0 0 1-1.7V10a2 2 0 0 0-2-2h-2"/>',
  bag: '<path d="M5 8.5h14l1 12a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1z"/><path d="M8.8 8.5V6.8a3.2 3.2 0 0 1 6.4 0v1.7"/>',
  bulb: '<path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 0 0-3.6 10.8c.7.5 1.1 1.3 1.1 2.2V16h5v0c0-.9.4-1.7 1.1-2.2A6 6 0 0 0 12 3z"/>',
  star: '<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/>',
  calendar: '<rect x="3.5" y="5" width="17" height="15.5" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4"/><path d="M7.5 13.5h1M11.5 13.5h1M15.5 13.5h1M7.5 17h1M11.5 17h1"/>',
  gift: '<path d="M19.5 12v8.5h-15V12M3 7.5h18V12H3zM12 20.5v-13"/><path d="M12 7.5H8a2.3 2.3 0 1 1 0-4.6c2.8 0 4 4.6 4 4.6zM12 7.5h4a2.3 2.3 0 1 0 0-4.6c-2.8 0-4 4.6-4 4.6z"/>',
  map: '<path d="M2.5 6.5v14l6-3 7 3 6-3v-14l-6 3-7-3z"/><path d="M8.5 3.5v14M15.5 6.5v14"/>',
  phone: '<path d="M5 3.5h3.2l1.6 4-2 1.3a10.5 10.5 0 0 0 5.4 5.4l1.3-2 4 1.6V17a2 2 0 0 1-2 2A15 15 0 0 1 3 5.5a2 2 0 0 1 2-2z"/><path d="M17.5 3v5M15 5.5h5"/>',
  globe: '<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.4 2.4 3.5 5.3 3.5 8.5s-1.1 6.1-3.5 8.5c-2.4-2.4-3.5-5.3-3.5-8.5S9.6 5.9 12 3.5z"/>',
  chevron: '<path d="m7 10 5 5 5-5"/>',
  bell: '<path d="M6 16.5V11a6 6 0 1 1 12 0v5.5l1.5 2h-15z"/><path d="M10 20.5a2 2 0 0 0 4 0"/>',
  heart: '<path d="M12 20s-7.5-4.6-7.5-10.4A4.2 4.2 0 0 1 12 7a4.2 4.2 0 0 1 7.5 2.6C19.5 15.4 12 20 12 20z"/>',
  search: '<circle cx="11" cy="11" r="6.5"/><path d="m20 20-4.4-4.4"/>',
  mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21"/>',
  arrow: '<path d="M4 12h15M13 6l6 6-6 6"/>',
  back: '<path d="M20 12H5M11 6l-6 6 6 6"/>',
  external: '<path d="M14 4h6v6M20 4l-9 9"/><path d="M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>',
  close: '<path d="M6 6l12 12M18 6 6 18"/>',
  // Share sheet (JULIE 2026-12-10)
  share: '<circle cx="18" cy="5.5" r="2.5"/><circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="18.5" r="2.5"/><path d="m8.2 10.8 7.6-4.1M8.2 13.2l7.6 4.1"/>',
  qr: '<rect x="3.5" y="3.5" width="6.5" height="6.5" rx="1"/><rect x="14" y="3.5" width="6.5" height="6.5" rx="1"/><rect x="3.5" y="14" width="6.5" height="6.5" rx="1"/><path d="M14 14h2.5v2.5H14zM18 18h2.5v2.5H18zM14 19.5h1.5M19.5 14v1.5"/>',
  copy: '<rect x="8.5" y="8.5" width="11.5" height="11.5" rx="2"/><path d="M15.5 8.5V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v7.5a2 2 0 0 0 2 2h2.5"/>',
  // ARRIVAL IN KOREA step icons (ROMI design, 2026.12.08)
  passport: '<rect x="5.5" y="3" width="13" height="18" rx="2"/><circle cx="12" cy="10.5" r="3.2"/><path d="M8.8 10.5h6.4M12 7.3c-1 1-1.4 2-1.4 3.2s.4 2.2 1.4 3.2c1-1 1.4-2 1.4-3.2S13 8.3 12 7.3M9 17h6"/>',
  wifi: '<path d="M3.5 9.5a12 12 0 0 1 17 0M6.5 12.8a7.6 7.6 0 0 1 11 0M9.5 16a3.3 3.3 0 0 1 5 0"/><circle cx="12" cy="19" r=".9" fill="currentColor"/>',
  card: '<rect x="3" y="5.5" width="18" height="13" rx="2"/><path d="M3 10h18M6.5 15h4"/>',
  landmark: '<path d="M3.5 9 12 4l8.5 5M5 9.5h14M6.5 10v7M10 10v7M14 10v7M17.5 10v7M4 20.5h16M5 18h14"/>',
  route: '<circle cx="6" cy="18" r="2.2"/><circle cx="18" cy="6" r="2.2"/><path d="M8.2 18H15a3 3 0 0 0 0-6H9a3 3 0 0 1 0-6h6.8"/>',
  mappin: '<path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.4"/>', // View map button (ROMI GYEONGJU design 2026.12.09)
  pagoda: '<path d="M12 2.5v2M7 6.5h10l-2-2H9zM5.5 11h13l-2.5-2.5h-8zM4 16h16l-3-2.5H7zM7 16v5.5M17 16v5.5M10.5 16v5.5h3V16M3.5 21.5h17M8 8.5v2.5M16 8.5v2.5"/>', // city hero mark
  building: '<path d="M5 21V4.5h9V21M14 9h5v12M3.5 21h17M8 8h3M8 11.5h3M8 15h3M16.5 12.5h0M16.5 16h0"/>', // STAY city hotels (ROMI STAY design 2026.12.09)
  hanok: '<path d="M2.5 9.5C6 9.5 8 7 9 4.5h6c1 2.5 3 5 6.5 5M5 9.5V20M19 9.5V20M3.5 20h17M9.5 20v-5h5v5M8 12.5h8"/>', // STAY hanok
  palm: '<path d="M12 21v-9M12 12c-1-3-4-4.5-7-3.5M12 12c1-3 4-4.5 7-3.5M12 12c-2.5-1-3-4-1.5-6.5M12 12c2.5-1 3-4 1.5-6.5M7 21h10"/>', // STAY resort
  suitcase: '<rect x="5" y="7" width="14" height="13" rx="2.5"/><path d="M9.5 7V4.5h5V7M9 11v5M15 11v5"/>', // STAY boutique
  grid: '<rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/><rect x="13" y="13" width="7" height="7" rx="1.5"/>', // filter: all
  bus: '<rect x="4.5" y="3.5" width="15" height="15" rx="3"/><path d="M4.5 11h15M8 15.5h.01M16 15.5h.01M7 18.5v2M17 18.5v2M8 6.5h8"/>', // TRANSPORT bus (2026.12.09)
  check: '<rect x="4" y="4" width="16" height="16" rx="3.5"/><path d="m8.5 12.2 2.4 2.4 4.8-5"/>',
  plug: '<path d="M9 3.5v4M15 3.5v4M6.5 7.5h11v3a5.5 5.5 0 0 1-11 0zM12 16v4.5"/>', // TRAVEL TIPS (2026.12.09)
  shield: '<path d="M12 3.5 19 6v5.5c0 4.3-3 7.6-7 9-4-1.4-7-4.7-7-9V6z"/><path d="m9 12 2.2 2.2L15.5 10"/>',
  chat: '<path d="M4.5 6.5a2 2 0 0 1 2-2h11a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H10l-4 3.5v-3.5a1.5 1.5 0 0 1-1.5-1.5z"/><path d="M8.5 10.5h.01M12 10.5h.01M15.5 10.5h.01"/>',
  flower: '<circle cx="12" cy="12" r="2.2"/><path d="M12 9.8c-1.8-2.6-1.3-5.3 0-6.3 1.3 1 1.8 3.7 0 6.3zM14.1 11.3c2.9-1.1 5.5-.1 6.1 1.4-1.4.8-4.1.6-6.1-1.4zM13.3 14c1.3 2.9.4 5.5-1.2 6-.7-1.5-.4-4.1 1.2-6zM10.7 14c-1.9 2.4-4.6 2.9-5.9 1.9.8-1.4 3.4-2.4 5.9-1.9zM9.9 11.3c-2.9-.6-4.6-2.8-4.2-4.4 1.6-.1 3.8 1.5 4.2 4.4z"/>', // FESTIVALS (2026.12.09)
  leaf: '<path d="M5 19c0-8 5-13.5 14-14 .4 9-5 14-13 14zM5 19l7-7"/>',
  snow: '<path d="M12 3v18M4.2 7.5l15.6 9M4.2 16.5l15.6-9M9.5 4.5 12 6.5l2.5-2M9.5 19.5 12 17.5l2.5 2"/>',
  music: '<path d="M9 17.5V6l10-2v11.5"/><circle cx="6.5" cy="17.5" r="2.5"/><circle cx="16.5" cy="15.5" r="2.5"/>',
  spark: '<path d="M12 3v4M12 17v4M3 12h4M17 12h4M5.6 5.6l2.8 2.8M15.6 15.6l2.8 2.8M5.6 18.4l2.8-2.8M15.6 8.4l2.8-2.8"/>',
  run: '<circle cx="14.5" cy="4.8" r="1.8"/><path d="m8 21 3-6 3 2.5V21M6 11.5l3-3.5h4l2.5 3.5 3 1M11 15l1.5-5"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4"/>',
};

export function icon(name, className = 'icon') {
  const body = paths[name] ?? paths.star;
  return `<svg class="${className}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${body}</svg>`;
}

// HELLO VOYAGER wordmark: stacked white letters inside an open swoosh with a small plane.
export const logoSvg = `<svg class="logo-svg" viewBox="0 0 190 64" role="img" aria-label="HELLO VOYAGER">
  <path d="M30 50C6 46 2 30 22 20 44 9 96 6 132 14" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round"/>
  <text x="40" y="29" font-family="Pretendard, 'Arial Black', system-ui, sans-serif" font-weight="800" font-size="20" fill="currentColor" letter-spacing=".5">HELLO</text>
  <text x="40" y="50" font-family="Pretendard, 'Arial Black', system-ui, sans-serif" font-weight="800" font-size="20" fill="currentColor" letter-spacing=".5">VOYAGER</text>
  <path d="M138 47 162 40l7-12 3 .8-3.4 9.6 9-3 2.4-3.6 2.4.8-1.8 4.8 3.6 1.2c.9.4 1 1.4.1 1.8L162 47.5c-2.4.9-5 .6-7.2-.6z" fill="currentColor"/>
</svg>`;

// Red-to-blue swoosh under the display titles.
export const swooshSvg = `<svg class="swoosh" viewBox="0 0 220 18" aria-hidden="true" focusable="false" preserveAspectRatio="none">
  <defs><linearGradient id="hv-swoosh" x1="0" x2="1"><stop offset="0" stop-color="#E0263A"/><stop offset=".55" stop-color="#C2264F"/><stop offset="1" stop-color="#1D3FB8"/></linearGradient></defs>
  <path d="M2 15C60 3 150 0 218 5 150 4 78 9 6 18z" fill="url(#hv-swoosh)"/>
</svg>`;

// New HELLO VOYAGER lockup (BOSS chose option C, 2026-12-09): globe + plane mark and the name on one line. The old logoSvg stays for rollback.
export const logoLockup = `<span class="logo-svg logo-lockup" role="img" aria-label="HELLO VOYAGER"><img class="logo-mark" src="./assets/brand/logo-mark.png" alt="" width="460" height="250" decoding="async"><span class="logo-word" aria-hidden="true">HELLO<br>VOYAGER</span></span>`;
