const countryCodePattern = /^[a-z]{2}$/;

export async function loadCountryPack(countryCode, readJson) {
  if (typeof readJson !== 'function') throw new TypeError('A JSON reader adapter is required.');
  if (!countryCodePattern.test(countryCode)) {
    throw new Error(`Invalid country code: ${countryCode}`);
  }

  const index = await readJson('country-packs/countries.index.json');
  const country = index.countries?.find((item) => item.country_code === countryCode);
  if (!country || country.enabled !== true) {
    throw new Error(`Country pack is unavailable: ${countryCode}`);
  }

  const base = country.pack_path.replace(/\/+$/, '');
  const manifestPath = `${base}/manifest.json`;
  const manifest = await readJson(manifestPath);
  if (manifest.country_code !== countryCode) {
    throw new Error(`Country pack code mismatch: ${manifest.country_code}`);
  }

  return { country, manifest, base };
}

export async function loadCountryData(countryCode, readJson) {
  const { country, manifest, base } = await loadCountryPack(countryCode, readJson);
  const [services, menus, beforeYouGo, first24Hours, showCards, safety] = await Promise.all([
    readJson(`${base}/services.json`),
    readJson(`${base}/menus.json`),
    readJson(`${base}/before_you_go.json`),
    readJson(`${base}/first_24_hours.json`),
    readJson(`${base}/show_cards.json`),
    readJson(`${base}/safety.json`),
  ]);

  return { country, manifest, services, menus, beforeYouGo, first24Hours, showCards, safety };
}
