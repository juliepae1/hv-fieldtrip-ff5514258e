export function createBrowserJsonReader(projectBaseUrl) {
  const baseUrl = new URL(projectBaseUrl);
  return async function readJson(relativePath) {
    if (typeof relativePath !== 'string' || relativePath.startsWith('/') || relativePath.includes('\\') || relativePath.split('/').includes('..')) {
      throw new Error(`Data path escapes project root: ${relativePath}`);
    }
    const target = new URL(relativePath, baseUrl);
    if (target.origin !== baseUrl.origin || !target.pathname.startsWith(baseUrl.pathname)) {
      throw new Error(`Data path escapes project root: ${relativePath}`);
    }
    const response = await fetch(target, { headers: { Accept: 'application/json' } });
    if (!response.ok) throw new Error(`Unable to load data (${response.status}): ${relativePath}`);
    return response.json();
  };
}
