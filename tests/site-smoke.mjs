import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const output = resolve(root, 'dist');
const pages = [
  'index.html',
  'work/populix-research-products.html',
  'work/happyfresh-delivery-experience.html',
  'work/sorabel-commerce-journeys.html',
  'work/tokopedia-marketplace.html',
  'work/verint-enterprise-products.html',
  'library/claude-qa-workflow.html',
  'explorations/claude-qa-workflow.html',
  'notes/claude-qa-workflow.html',
];

for (const page of pages) {
  const file = resolve(output, page);
  assert.ok(existsSync(file), `Missing page: ${page}`);
  const html = readFileSync(file, 'utf8');
  const pageUrl = `http://localhost/${page}`;

  for (const [, attribute, value] of html.matchAll(/\b(href|src)="([^"]+)"/g)) {
    const url = new URL(value.replaceAll('&amp;', '&'), pageUrl);
    if (url.origin !== 'http://localhost') continue;
    const localFile = resolve(output, `.${url.pathname}`);
    assert.ok(existsSync(localFile), `${page}: broken ${attribute} ${value}`);
  }
}

const home = readFileSync(resolve(output, 'index.html'), 'utf8');
const caseStudy = readFileSync(resolve(output, 'work/populix-research-products.html'), 'utf8');
const report = readFileSync(resolve(output, 'library/claude-qa-workflow.html'), 'utf8');
const note = readFileSync(resolve(output, 'explorations/claude-qa-workflow.html'), 'utf8');
const redirect = readFileSync(resolve(output, 'notes/claude-qa-workflow.html'), 'utf8');

assert.match(home, /Membantu tim QA memakai AI tanpa kehilangan ketelitian/);
for (const page of pages.filter((name) => /^(work|library)\//.test(name))) {
  assert.ok(home.includes(page), `Home does not link to ${page}`);
}
assert.match(caseStudy, /library\/claude-qa-workflow\.html/);
assert.match(report, /work\/populix-research-products\.html/);
for (const name of ['nama', 'email', 'profesi', 'kantor', 'langganan']) {
  assert.match(report, new RegExp(`name="${name}"`), `Sample form is missing ${name}`);
}
assert.match(note, /Menyusun test case dengan ground truth/);
assert.match(note, /Ingin menerapkan workflow serupa/);
assert.match(redirect, /explorations\/claude-qa-workflow\.html/);

console.log('Site build and navigation checks passed.');

// Placeholder sengaja tidak menggagalkan build, tetapi harus terlihat sebelum rilis.
for (const page of pages) {
  const body = readFileSync(resolve(output, page), 'utf8').replace(/<(script|style)[\s\S]*?<\/\1>/g, '');
  const found = [...new Set(body.match(/\[[A-Z][^\]<]*\]/g))];
  if (found.length) console.warn(`Placeholder di ${page}: ${found.join(', ')}`);
}
