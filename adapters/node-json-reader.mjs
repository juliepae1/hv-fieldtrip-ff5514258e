import { readFile } from 'node:fs/promises';
import { resolve, sep } from 'node:path';

const projectRoot = resolve(import.meta.dirname, '..');

export async function readJson(relativePath) {
  const target = resolve(projectRoot, relativePath);
  if (!target.startsWith(`${projectRoot}${sep}`)) {
    throw new Error(`Data path escapes project root: ${relativePath}`);
  }
  return JSON.parse(await readFile(target, 'utf8'));
}
