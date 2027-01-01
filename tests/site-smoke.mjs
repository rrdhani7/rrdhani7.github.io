import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { slugFromTitle } from '../src/lib/slug.mjs';

const root = resolve(import.meta.dirname, '..');
const output = resolve(root, 'dist');
const read = (page) => readFileSync(resolve(output, page), 'utf8');
const pages = readdirSync(output, { recursive: true }).filter((name) => name.endsWith('.html'));

for (const page of pages) {
  const pageUrl = `http://localhost/${page}`;
  for (const [, attribute, value] of read(page).matchAll(/\b(href|src)="([^"]+)"/g)) {
    const url = new URL(value.replaceAll('&amp;', '&'), pageUrl);
    if (url.origin !== 'http://localhost') continue;
    const localFile = resolve(output, `.${url.pathname}`);
    assert.ok(existsSync(localFile), `${page}: broken ${attribute} ${value}`);
  }
}

const home = read('index.html');
assert.match(home, /Membantu tim QA memakai AI tanpa kehilangan ketelitian/);
assert.deepEqual([...home.matchAll(/data-panel="(\w+)"/g)].map(([, name]) => name), ['library', 'reports', 'about']);

// Tiap tab menampilkan semua isinya, atau empty state kalau belum ada isi.
for (const [section, emptyTitle] of [['library', 'Belum ada tulisan'], ['reports', 'Belum ada report']]) {
  const files = readdirSync(resolve(root, 'src/content', section)).filter((name) => name.endsWith('.md') && !name.startsWith('_'));
  // Alamat report diambil dari judul, alamat tulisan Library dari nama file.
  const slugs = files.map((name) => {
    if (section === 'library') return name.slice(0, -3);
    const title = readFileSync(resolve(root, 'src/content', section, name), 'utf8').match(/^title:\s*(.+)$/m)[1];
    return slugFromTitle(title.trim().replace(/^(['"])(.*)\1$/, '$2'));
  });
  assert.equal(home.includes(emptyTitle), slugs.length === 0, `Empty state ${section} tidak sesuai isi`);
  for (const slug of slugs) assert.ok(home.includes(`${section}/${slug}.html`), `Home does not link to ${section}/${slug}`);
}
assert.ok(!pages.some((page) => page.includes('_template')), 'Template ikut tampil');

// Tautan lama yang pernah dibagikan tetap mengarah ke Library.
for (const page of ['work/tokopedia-marketplace.html', 'explorations/claude-qa-workflow.html', 'notes/claude-qa-workflow.html']) {
  assert.match(read(page), /http-equiv="refresh" content="0;url=[^"]*index\.html\?section=library"/);
}

console.log('Site build and navigation checks passed.');

// Placeholder sengaja tidak menggagalkan build, tetapi harus terlihat sebelum rilis.
for (const page of pages) {
  const body = read(page).replace(/<(script|style)[\s\S]*?<\/\1>/g, '');
  const found = [...new Set(body.match(/\[[A-Z][^\]<]*\]/g))];
  if (found.length) console.warn(`Placeholder di ${page}: ${found.join(', ')}`);
}
