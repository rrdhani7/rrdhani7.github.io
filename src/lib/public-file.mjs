import { existsSync } from 'node:fs';
import { resolve } from 'node:path';

// JavaScript biasa supaya astro check tidak butuh @types/node.
export function publicFileExists(path) {
  return existsSync(resolve('public', path));
}
