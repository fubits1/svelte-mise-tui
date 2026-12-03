import { readFileSync } from 'node:fs';
import { sep } from 'node:path';

const contents = readFileSync(new URL(/* @vite-ignore */ './.ignore', import.meta.url), 'utf8');
const rules = contents.split('\n').map(line => line.trim()).filter(Boolean);

export function isIgnoredDirectory(relativePath: string) {
  const path = `/${relativePath.split(sep).join('/')}/`;
  return rules.some(rule => rule.startsWith('/')
    ? path.startsWith(rule + '/')
    : path.includes('/' + rule + '/'));
}
