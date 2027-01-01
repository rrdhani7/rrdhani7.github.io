import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { resolve } from 'node:path';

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
  const slugs = readdirSync(resolve(root, 'src/content', section))
    .filter((name) => name.endsWith('.md') && !name.startsWith('_'))
    .map((name) => name.slice(0, -3));
  assert.equal(home.includes(emptyTitle), slugs.length === 0, `Empty state ${section} tidak sesuai isi`);
  for (const slug of slugs) assert.ok(home.includes(`${section}/${slug}.html`), `Home does not link to ${section}/${slug}`);
}
assert.ok(!pages.some((page) => page.includes('_template')), 'Template ikut tampil');

// Tautan lama yang pernah dibagikan tetap mengarah ke Library.
for (const page of ['work/tokopedia-marketplace.html', 'explorations/claude-qa-workflow.html', 'notes/claude-qa-workflow.html']) {
  assert.match(read(page), /http-equiv="refresh" content="0;url=[^"]*index\.html\?section=library"/);
}

// RPT T021: PDF lengkap hanya ada di Lynk.id. Tidak boleh ada PDF di file publik (dist dan public),
// baik lewat ekstensi, isi file (%PDF-) maupun tautan ke .pdf.
for (const dir of [output, resolve(root, 'public')]) {
  for (const name of readdirSync(dir, { recursive: true })) {
    const file = resolve(dir, name);
    if (!statSync(file).isFile()) continue;
    const relative = file.slice(root.length + 1);
    assert.ok(!/\.pdf$/i.test(file), `PDF di file publik: ${relative}`);
    assert.ok(!readFileSync(file).subarray(0, 1024).includes('%PDF-'), `Isi file berupa PDF: ${relative}`);
  }
}
for (const page of pages) {
  for (const [, value] of read(page).matchAll(/\bhref="([^"]+)"/g)) {
    assert.ok(!/\.pdf([?#]|$)/i.test(value), `${page}: tautan ke PDF ${value}`);
  }
}

// RPT T003: setiap report yang terbit punya halaman yang memenuhi kriteria PRD (specs/reports/prd.md v4.2).
// Tanpa report, blok ini tidak mengecek apa pun; empty state sudah dicek di atas.
const textOf = (html) => html.replace(/<(script|style)[\s\S]*?<\/\1>/g, '').replace(/<[^>]+>/g, ' ')
  .replaceAll('&quot;', '"').replaceAll('&#39;', "'").replaceAll('&lt;', '<').replaceAll('&gt;', '>').replaceAll('&amp;', '&')
  .replace(/\s+/g, ' ').trim();
const reportSlugs = readdirSync(resolve(root, 'src/content/reports'))
  .filter((name) => name.endsWith('.md') && !name.startsWith('_'))
  .map((name) => name.slice(0, -3));
for (const slug of reportSlugs) {
  const front = readFileSync(resolve(root, 'src/content/reports', `${slug}.md`), 'utf8').match(/^---\n([\s\S]*?)\n---/)[1];
  const field = (key) => front.match(new RegExp(`^${key}:\\s*(.+)$`, 'm'))?.[1].trim().replace(/^(["'])(.*)\1$/, '$2');
  const title = field('title');
  const price = field('price');
  const where = `reports/${slug}`;
  const html = read(`reports/${slug}.html`);
  const text = textOf(html);

  // Halaman: judul, jumlah halaman, isi, target pembaca, penulis.
  assert.ok(textOf(html.match(/<h1\b[\s\S]*?<\/h1>/)?.[0] ?? '') === title, `${where}: h1 bukan judul report`);
  assert.ok(text.includes(`${field('pages')} halaman`), `${where}: jumlah halaman tidak tampil`);
  for (const heading of ['Isi report', 'Cocok untuk', 'Rahmat Ramadhani']) assert.ok(text.includes(heading), `${where}: tidak ada "${heading}"`);

  // Aksi utama: satu jalur "Download PDF" langsung ke produk Lynk.id, tanpa form data pembaca.
  const downloads = [...html.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/g)].filter(([, , inner]) => textOf(inner) === 'Download PDF');
  assert.ok(downloads.length > 0, `${where}: tidak ada tautan "Download PDF"`);
  for (const [, attributes] of downloads) {
    const href = attributes.match(/\bhref="([^"]+)"/)?.[1] ?? '';
    const url = URL.canParse(href) ? new URL(href) : undefined;
    assert.ok(url?.protocol === 'https:' && (url.hostname === 'lynk.id' || url.hostname.endsWith('.lynk.id')), `${where}: "Download PDF" tidak ke Lynk.id (${href})`);
  }
  assert.ok(!/<(form|input|select|textarea)\b/i.test(html), `${where}: ada form atau input di halaman report`);
  assert.ok(!/Beli PDF|Pembelian belum dibuka|Unduh (gratis|sampel|report)/i.test(text), `${where}: teks aksi lama masih tampil`);

  // Harga: report berbayar menampilkan harga; report gratis atau sukarela tanpa harga tetap dan tanpa tautan sampel.
  if (price) assert.ok(text.includes(price), `${where}: harga ${price} tidak tampil`);
  else {
    assert.ok(!/\bRp\s?[\d.[]/.test(text), `${where}: report gratis menampilkan harga`);
    assert.ok(!/sampel/i.test(text), `${where}: report gratis menampilkan sampel`);
  }

  // Daftar di home: label akses, dan gambar daftar terpisah dari cover PDF (preview pertama).
  const entry = home.match(new RegExp(`<a\\b[^>]*href="[^"]*reports/${slug}\\.html"[^>]*>([\\s\\S]*?)</a>`))?.[1] ?? '';
  assert.ok(textOf(entry).includes(title), `${where}: judul tidak utuh di daftar`);
  assert.ok(textOf(entry).includes(price ?? 'Gratis'), `${where}: daftar harus menampilkan ${price ?? '"Gratis"'}`);
  const previewImages = [...front.matchAll(/^\s+- image:\s*(\S+)/gm)].map(([, image]) => image);
  assert.ok(!previewImages.includes(field('thumb')), `${where}: gambar daftar sama dengan gambar preview`);

  // Preview: cover asli + 3 sampai 4 halaman asli, tiap gambar ada caption.
  const figures = [...html.matchAll(/<figure\b[\s\S]*?<\/figure>/g)].map(([figure]) => figure);
  assert.ok(figures.length >= 4 && figures.length <= 5, `${where}: preview ${figures.length} gambar, harus 4 sampai 5 (cover + 3 sampai 4 halaman)`);
  for (const figure of figures) assert.ok(textOf(figure.match(/<figcaption\b[\s\S]*?<\/figcaption>/)?.[0] ?? ''), `${where}: preview tanpa caption`);

  // Bahasa situs dan report: "saya" dan "automation test".
  assert.ok(!/\baku\b/i.test(text), `${where}: pakai "saya", bukan "aku"`);
  assert.ok(!/test automation/i.test(text), `${where}: pakai "automation test", bukan "test automation"`);

  // Tautan ke tulisan Library hanya kalau tulisannya ada (halaman report gagal build kalau tidak ada).
  const article = field('article');
  if (article) assert.ok(html.includes(`library/${article}.html`), `${where}: tidak ada tautan ke tulisan Library ${article}`);
}

console.log('Site build and navigation checks passed.');

// Placeholder sengaja tidak menggagalkan build, tetapi harus terlihat sebelum rilis.
for (const page of pages) {
  const body = read(page).replace(/<(script|style)[\s\S]*?<\/\1>/g, '');
  const found = [...new Set(body.match(/\[[A-Z][^\]<]*\]/g))];
  if (found.length) console.warn(`Placeholder di ${page}: ${found.join(', ')}`);
}
