import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
import { slugFromTitle } from '../src/lib/slug.mjs';

const root = resolve(import.meta.dirname, '..');
const output = resolve(root, 'dist');
const read = (page) => readFileSync(resolve(output, page), 'utf8');
const pages = readdirSync(output, { recursive: true }).filter((name) => name.endsWith('.html'));
// Sama dengan astro.config.mjs. Di deploy, situs tayang di bawah BASE_PATH dari Pages, jadi tautan harus di bawahnya juga.
const base = process.env.BASE_PATH?.replace(/\/$/, '') ?? '';

for (const page of pages) {
  const pageUrl = `http://localhost${base}/${page}`;
  for (const [, attribute, value] of read(page).matchAll(/\b(href|src)="([^"]+)"/g)) {
    const url = new URL(value.replaceAll('&amp;', '&'), pageUrl);
    if (url.origin !== 'http://localhost') continue;
    assert.ok(url.pathname.startsWith(`${base}/`), `${page}: ${attribute} ${value} di luar BASE_PATH ${base}`);
    const localFile = resolve(output, `.${url.pathname.slice(base.length)}`);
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
// Aturan alamat PRD baris 8 poin 5: dari judul. Ditulis ulang di sini (bukan diimpor dari src) supaya tes tidak ikut salah kalau kodenya salah.
const slugOf = (title) => title.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const unquote = (value) => value?.trim().replace(/^(["'])(.*)\1$/, '$2');
const frontOf = (section, file) => readFileSync(resolve(root, 'src/content', section, `${file}.md`), 'utf8').match(/^---\n([\s\S]*?)\n---/)[1];
const fieldOf = (front, key) => unquote(front.match(new RegExp(`^${key}:\\s*(.+)$`, 'm'))?.[1]);
const markdownFiles = (section) => readdirSync(resolve(root, 'src/content', section)).filter((name) => name.endsWith('.md') && !name.startsWith('_')).map((name) => name.slice(0, -3));

const supportText = 'Gratis. Kamu juga bisa kasih dukungan seikhlasnya kalau menurutmu report ini bermanfaat.';
const reports = markdownFiles('reports').map((file) => {
  const front = frontOf('reports', file);
  return { file, front, title: fieldOf(front, 'title'), slug: slugOf(fieldOf(front, 'title')) };
});
const libraryFiles = markdownFiles('library');
const badgesOf = (html) => [...html.matchAll(/class="entry-badge">([^<]*)</g)].map(([, badge]) => badge);

for (const { file, front, title, slug } of reports) {
  const field = (key) => fieldOf(front, key);
  const access = field('access');
  const price = field('price');
  const where = `reports/${file} (${slug})`;
  assert.ok(['free', 'voluntary', 'paid'].includes(access), `${where}: access harus free, voluntary, atau paid (PRD baris 8 poin 2)`);
  assert.ok(existsSync(resolve(output, `reports/${slug}.html`)), `${where}: alamat halaman tidak dari judul (PRD baris 8 poin 5)`);
  assert.ok(!existsSync(resolve(output, `reports/${file}.html`)) || file === slug, `${where}: halaman juga dibuat dengan nama file`);
  const html = read(`reports/${slug}.html`);
  const text = textOf(html);

  // Halaman: judul, jumlah halaman, isi, target pembaca, penulis.
  assert.ok(textOf(html.match(/<h1\b[\s\S]*?<\/h1>/)?.[0] ?? '') === title, `${where}: h1 bukan judul report`);
  assert.ok(text.includes(`${field('pages')} halaman`), `${where}: jumlah halaman tidak tampil`);
  for (const heading of ['Isi report', 'Cocok untuk', 'Rahmat Ramadhani']) assert.ok(text.includes(heading), `${where}: tidak ada "${heading}"`);

  // Cover (keputusan Juragan 2027-01-02): gambar cover kalau entri punya cover, selain itu kartu navy. Judul tidak diulang di cover.
  const cover = html.match(/<div class="report-cover[^"]*">([\s\S]*?)<\/div>/)?.[1] ?? '';
  if (field('cover')) {
    assert.ok(cover.includes('<picture>') && cover.includes(`alt="${field('coverAlt')}"`), `${where}: cover gambar atau alt-nya tidak tampil`);
    assert.ok(!textOf(cover).includes(title), `${where}: judul terbaca dua kali di cover`);
  } else assert.ok(cover.includes('class="sheet cover"'), `${where}: report tanpa cover tidak memakai kartu navy`);
  // Preview bisa diperbesar: tiap thumbnail di dalam link ke gambar (lightbox, tanpa JS tetap terbuka).
  const thumbs = html.match(/<div class="preview-grid">[\s\S]*?<\/section>/)?.[0] ?? '';
  assert.equal((thumbs.match(/<img\b/g) ?? []).length, (thumbs.match(/<a class="preview-open" href="[^"]+\.(png|jpe?g|webp|avif|svg)" data-pswp-width="\d+" data-pswp-height="\d+">\s*<img\b/g) ?? []).length, `${where}: ada thumbnail preview tanpa link untuk memperbesar`);

  // Aksi utama: satu jalur "Download PDF" langsung ke produk Lynk.id report itu (nilai lynkUrl di entri), tanpa form data pembaca.
  // Keputusan Juragan 2027-01-01: Lynk.id dibuka di tab baru, dengan rel noopener.
  const downloads = [...html.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/g)].filter(([, , inner]) => textOf(inner) === 'Download PDF');
  assert.ok(downloads.length > 0, `${where}: tidak ada tautan "Download PDF"`);
  for (const [, attributes] of downloads) {
    const href = (attributes.match(/\bhref="([^"]+)"/)?.[1] ?? '').replaceAll('&amp;', '&');
    const url = URL.canParse(href) ? new URL(href) : undefined;
    assert.ok(url?.protocol === 'https:' && url.hostname === 'lynk.id', `${where}: "Download PDF" tidak ke Lynk.id (${href})`);
    assert.equal(href, field('lynkUrl'), `${where}: "Download PDF" bukan produk Lynk.id dari entri`);
    assert.match(attributes, /\btarget="_blank"/, `${where}: "Download PDF" tidak membuka tab baru`);
    assert.match(attributes.match(/\brel="([^"]*)"/)?.[1] ?? '', /\bnoopener\b/, `${where}: "Download PDF" tanpa rel noopener`);
  }
  assert.ok(!/<(form|input|select|textarea)\b/i.test(html), `${where}: ada form atau input di halaman report`);
  assert.ok(!/Beli PDF|Pembelian belum dibuka|Unduh (gratis|sampel|report)|\bBeli\b|bayar sukarela/i.test(text), `${where}: teks aksi lama atau kata terlarang masih tampil`);

  // Teks dukungan persis, hanya untuk report sukarela. Harga hanya untuk report berbayar.
  assert.equal(text.includes(supportText), access === 'voluntary', `${where}: teks dukungan harus tampil persis di report sukarela saja`);
  const badge = badgesOf(home.match(new RegExp(`<a\\b[^>]*href="[^"]*reports/${slug}\\.html"[^>]*>[\\s\\S]*?</a>`))?.[0] ?? '');
  assert.deepEqual(badge, [access === 'paid' ? price : 'Gratis'], `${where}: label di daftar salah`);
  if (access === 'paid') {
    assert.ok(price, `${where}: report berbayar tanpa price`);
    assert.ok(text.includes(price), `${where}: harga ${price} tidak tampil`);
  } else {
    assert.ok(!/\bRp\s?[\d.[]/.test(text), `${where}: report tanpa harga tetap menampilkan harga`);
    assert.ok(!/sampel/i.test(text), `${where}: report gratis atau sukarela menampilkan sampel`);
  }

  // Daftar di home: judul utuh, dan gambar daftar terpisah dari cover PDF (preview pertama).
  const entry = home.match(new RegExp(`<a\\b[^>]*href="[^"]*reports/${slug}\\.html"[^>]*>([\\s\\S]*?)</a>`))?.[1] ?? '';
  assert.ok(textOf(entry).includes(title), `${where}: judul tidak utuh di daftar`);
  const previewImages = [...front.matchAll(/^\s+- image:\s*(\S+)/gm)].map(([, image]) => image);
  assert.ok(!previewImages.includes(field('thumb')), `${where}: gambar daftar sama dengan gambar preview`);

  // Preview: cover asli + 3 sampai 4 halaman asli, tiap gambar ada caption.
  const figures = [...html.matchAll(/<figure\b[\s\S]*?<\/figure>/g)].map(([figure]) => figure);
  assert.ok(figures.length >= 4 && figures.length <= 5, `${where}: preview ${figures.length} gambar, harus 4 sampai 5 (cover + 3 sampai 4 halaman)`);
  for (const figure of figures) assert.ok(textOf(figure.match(/<figcaption\b[\s\S]*?<\/figcaption>/)?.[0] ?? ''), `${where}: preview tanpa caption`);

  // Jalur kontak dan catatan data (PRD baris 6): ada di tiap halaman report. Keputusan Juragan 2027-01-01: kontak hanya LinkedIn, tanpa email (juga kalau contactEmail di src/lib/site.ts diisi).
  assert.ok(/Lynk\.id[^.]*(pembayaran|bayar)|diproses oleh Lynk\.id/i.test(text), `${where}: catatan bahwa Lynk.id memproses data tidak ada`);
  assert.ok(/linkedin\.com/.test(html.match(/id="bantuan"[\s\S]*?<\/section>/)?.[0] ?? ''), `${where}: jalur kontak LinkedIn tidak ada di halaman report`);
  assert.ok(!/mailto:/i.test(html), `${where}: ada tautan email di halaman report (kontak hanya LinkedIn)`);

  // Bahasa situs dan report: "saya" dan "automation test".
  assert.ok(!/\baku\b/i.test(text), `${where}: pakai "saya", bukan "aku"`);
  assert.ok(!/test automation/i.test(text), `${where}: pakai "automation test", bukan "test automation"`);

  // T030, report ke Library (PRD baris 7): tautan hanya kalau tulisannya ada. Tulisan yang tidak ada tidak boleh menggagalkan build atau tampil sebagai tautan.
  const article = field('article');
  if (article) assert.equal(html.includes(`library/${article}.html`), libraryFiles.includes(article), `${where}: tautan ke tulisan "${article}" tidak sesuai ada atau tidaknya tulisan itu`);
}

// T030, Library ke report: kartu dan halaman tulisan menampilkan report hanya kalau report itu ada. `report:` menunjuk nama file report.
for (const file of libraryFiles) {
  const target = fieldOf(frontOf('library', file), 'report');
  const found = target ? reports.find((report) => report.file === target) : undefined;
  const card = home.match(new RegExp(`<a\\b[^>]*href="[^"]*library/${file}\\.html"[^>]*>[\\s\\S]*?</a>`))?.[0] ?? '';
  const detail = read(`library/${file}.html`);
  assert.equal(badgesOf(card).includes('Report tersedia'), Boolean(found), `library/${file}: label "Report tersedia" di daftar tidak sesuai ada atau tidaknya report "${target}"`);
  assert.equal(/class="playbook"/.test(detail), Boolean(found), `library/${file}: kartu report di halaman tulisan tidak sesuai ada atau tidaknya report "${target}"`);
  if (found) assert.ok(detail.includes(`reports/${found.slug}.html`), `library/${file}: tautan ke report ${found.slug} tidak ada`);
}

console.log('Site build and navigation checks passed.');

// Placeholder sengaja tidak menggagalkan build, tetapi harus terlihat sebelum rilis.
for (const page of pages) {
  const body = read(page).replace(/<(script|style)[\s\S]*?<\/\1>/g, '');
  const found = [...new Set(body.match(/\[[A-Z][^\]<]*\]/g))];
  if (found.length) console.warn(`Placeholder di ${page}: ${found.join(', ')}`);
}
