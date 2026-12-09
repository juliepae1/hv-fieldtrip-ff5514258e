const languageCodePattern = /^[a-z]{2}$/;

export async function loadLanguage(languageCode, readJson) {
  if (typeof readJson !== 'function') throw new TypeError('A JSON reader adapter is required.');
  if (!languageCodePattern.test(languageCode)) {
    throw new Error(`Invalid language code: ${languageCode}`);
  }
  return readJson(`language-packs/${languageCode}.json`);
}

export async function createTranslator(languageCode, readJson) {
  const selected = await loadLanguage(languageCode, readJson);
  const english = languageCode === 'en' ? selected : await loadLanguage('en', readJson);
  const selectedStrings = selected.strings ?? {};
  const fallbackStrings = english.strings ?? {};

  return (key) => selectedStrings[key] ?? fallbackStrings[key] ?? key;
}
