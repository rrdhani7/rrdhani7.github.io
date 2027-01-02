// Cek aturan entri report (PRD RPT, T019/T031/T030/T014/T033/T032/T016/T038/T039) di salinan sementara proyek.
// Tes ini memakai entri contoh sendiri, report asli di src/content/reports tidak ikut. Jalankan: pnpm test:reports
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { publicImageExists } from '../src/lib/public-file.mjs';
import { slugFromTitle } from '../src/lib/slug.mjs';

const root = resolve(import.meta.dirname, '..');
const support = 'Gratis. Kamu juga bisa kasih dukungan seikhlasnya kalau menurutmu report ini bermanfaat.';

const base = {
  order: 1,
  meta: 'Riset · PDF',
  summary: 'Ringkasan.',
  thumb: 'assets/good-old-days-verint.svg',
  thumbAlt: 'Gambar',
  dek: 'Dek.',
  description: 'Deskripsi.',
  pages: 16,
  chapters: ['Bab 1'],
  audience: ['QA engineer'],
  // Cover asli + 3 halaman asli (PRD baris 2 poin 2). Gambar contoh, beda dari thumb.
  previews: ['Cover', 'Halaman 2', 'Halaman 6', 'Halaman 14'].map((caption) => ({ image: 'assets/portrait-halftone.jpg', caption })),
};
// Report 1 memakai cover gambar dan satu preview dengan gambar besar (T038/T039). Report lain tetap kartu navy.
const realPage = 'assets/reports/kenapa-sebagian-tes-tetap-perlu-dijalankan-manual/halaman-01.png';
const voluntary = {
  ...base,
  title: 'Kenapa sebagian tes tetap perlu dijalankan manual',
  access: 'voluntary',
  lynkUrl: 'https://lynk.id/contoh/report-1',
  article: 'good-old-days-verint',
  cover: 'assets/good-old-days-verint.svg',
  coverMobile: 'assets/portrait-halftone.jpg',
  coverAlt: 'Ilustrasi cover contoh',
  previews: [{ image: 'assets/portrait-halftone.jpg', imageLarge: realPage, caption: 'Cover' }, ...base.previews.slice(1)],
};
const free = { ...base, order: 2, title: 'Report Gratis: Contoh', access: 'free', lynkUrl: 'https://lynk.id/contoh/report-2', article: 'tidak-ada' };
const paid = { ...base, order: 3, title: 'Report Berbayar', access: 'paid', price: 'Rp99.000', sample: true, sampleUrl: 'https://lynk.id/contoh/sampel-3', lynkUrl: 'https://lynk.id/contoh/report-3' };

const yaml = (data) => `---\n${Object.entries(data).map(([key, value]) => `${key}: ${JSON.stringify(value)}`).join('\n')}\n---\n`;
const without = (data, key) => Object.fromEntries(Object.entries(data).filter(([name]) => name !== key));

function build(reports, { libraryReport } = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'rpt-'));
  try {
    for (const name of ['src', 'public', 'tests', 'astro.config.mjs', 'package.json', 'tsconfig.json']) cpSync(join(root, name), join(dir, name), { recursive: true });
    symlinkSync(join(root, 'node_modules'), join(dir, 'node_modules'));
    // Cache Astro default ada di node_modules, yang dipakai bersama. Pisahkan supaya isi build sebelumnya tidak terbawa.
    const config = join(dir, 'astro.config.mjs');
    writeFileSync(config, readFileSync(config, 'utf8').replace("output: 'static',", "output: 'static',\n  cacheDir: './.astro-cache',"));
    // Report asli di main tidak ikut, supaya judul, order, dan empty state hanya dari entri contoh.
    const reportDir = join(dir, 'src/content/reports');
    for (const file of readdirSync(reportDir)) if (file.endsWith('.md') && !file.startsWith('_')) rmSync(join(reportDir, file));
    for (const [file, data] of Object.entries(reports)) writeFileSync(join(dir, 'src/content/reports', `${file}.md`), yaml(data));
    if (libraryReport) {
      const post = join(dir, 'src/content/library/good-old-days-verint.md');
      writeFileSync(post, readFileSync(post, 'utf8').replace(/^---\n/, `---\nreport: ${libraryReport}\n`));
    }
    const astro = join(root, 'node_modules/astro/bin/astro.mjs');
    const result = spawnSync(process.execPath, [astro, 'build'], { cwd: dir, encoding: 'utf8' });
    const log = `${result.stdout}${result.stderr}`;
    if (result.status !== 0) return { ok: false, log };
    try {
      execFileSync(process.execPath, ['tests/site-smoke.mjs'], { cwd: dir, stdio: 'pipe' });
      // Baca semua halaman sebelum salinan sementara dihapus.
      const html = new Map(readdirSync(join(dir, 'dist'), { recursive: true }).filter((page) => page.endsWith('.html')).map((page) => [page, readFileSync(join(dir, 'dist', page), 'utf8')]));
      return { ok: true, log, read: (page) => html.get(page) };
    } catch (error) {
      return { ok: false, log: `${log}${error.stdout ?? ''}${error.stderr ?? ''}` };
    }
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

// Entri lengkap: build lulus, halaman sesuai tipe akses.
const pages = {};
const good = build({ 'report-1': voluntary, 'report-2': free, 'report-3': paid }, { libraryReport: 'report-1' });
assert.ok(good.ok, good.log);
for (const page of ['index.html', 'library/good-old-days-verint.html', 'reports/kenapa-sebagian-tes-tetap-perlu-dijalankan-manual.html', 'reports/report-gratis-contoh.html', 'reports/report-berbayar.html']) {
  pages[page] = good.read(page);
  assert.ok(pages[page], `T031: ${page} tidak dibuat`);
}
assert.ok(!good.read('reports/report-1.html'), 'T031: alamat report masih dari nama file');

const [vol, fr, pd] = ['kenapa-sebagian-tes-tetap-perlu-dijalankan-manual', 'report-gratis-contoh', 'report-berbayar'].map((slug) => pages[`reports/${slug}.html`]);
for (const [page, url] of [[vol, voluntary.lynkUrl], [fr, free.lynkUrl], [pd, paid.lynkUrl]]) {
  const button = page.match(/<a class="button"[^>]*>Download PDF<\/a>/)?.[0];
  assert.ok(button?.includes(`href="${url}"`), 'T014: tombol Download PDF tidak membuka Lynk.id');
  // Keputusan Juragan 2027-01-01: Lynk.id dibuka di tab baru, tab web porto tetap terbuka.
  assert.match(button, /target="_blank"/, 'T014: tombol Download PDF tidak membuka tab baru');
  assert.match(button, /rel="noopener noreferrer"/, 'T014: tombol Download PDF tanpa rel="noopener noreferrer"');
  assert.doesNotMatch(page, /<form|<input|<select/, 'T009: masih ada form di halaman report');
  assert.doesNotMatch(page, /\bBeli\b|bayar sukarela/i, 'T014/US5: kata terlarang');
  assert.match(page, /diproses oleh Lynk\.id/, 'T016: catatan data tidak ada');
  assert.match(page, /id="bantuan"[\s\S]*linkedin\.com/, 'T016: jalur kontak tidak ada');
  assert.doesNotMatch(page, /mailto:/, 'T016: kontak harus LinkedIn saja, tanpa email');
}
assert.ok(vol.includes(support), 'T033: teks dukungan tidak ada');
assert.ok(!fr.includes(support) && !pd.includes(support), 'T033: teks dukungan muncul di report non-sukarela');
assert.match(pd, /Rp99\.000/, 'US4: harga report berbayar tidak tampil');
assert.doesNotMatch(vol, /Rp\d/, 'US5: report sukarela menampilkan harga');

// T038: cover gambar lewat <picture> (desktop 4:5, HP 16:9) dengan alt sekali. Tanpa field cover: kartu navy.
const cover = vol.match(/<div class="report-cover[^"]*">([\s\S]*?)<\/div>/)?.[1] ?? '';
assert.match(cover, /<source media="\(min-width: 861px\)" srcset="[^"]*assets\/good-old-days-verint\.svg" width="320" height="400">/, 'T038: cover desktop tidak ada');
assert.match(cover, /<img src="[^"]*assets\/portrait-halftone\.jpg" width="560" height="315" alt="Ilustrasi cover contoh">/, 'T038: cover HP atau alt tidak ada');
assert.doesNotMatch(cover, /loading="lazy"|class="sheet/, 'T038: cover gambar lazy atau masih kartu navy');
for (const page of [fr, pd]) assert.match(page, /class="report-cover">\s*<span class="sheet cover">/, 'T038: report tanpa cover tidak memakai kartu navy');

// T039: tiap thumbnail jadi link ke gambar besar (imageLarge, kalau kosong image) dengan ukuran aslinya, plus petunjuk.
const links = [...vol.matchAll(/<a class="preview-open" href="([^"]+)" data-pswp-width="(\d+)" data-pswp-height="(\d+)">\s*<img src="([^"]+)"/g)];
assert.equal(links.length, 4, 'T039: thumbnail tidak dibungkus link lightbox');
assert.ok(links[0][1].endsWith(realPage) && links[0][2] === '1280' && links[0][3] === '720', 'T039: link pertama tidak ke imageLarge dengan ukuran dari file');
assert.ok(links[0][4].endsWith('portrait-halftone.jpg'), 'T039: thumbnail memakai gambar besar, bukan image');
assert.ok(links[1][1].endsWith('portrait-halftone.jpg') && links[1][1] === links[1][4], 'T039: tanpa imageLarge, link tidak ke image');
assert.match(vol, /Klik gambar untuk memperbesar[\s\S]*Ketuk gambar untuk memperbesar/, 'T039: petunjuk memperbesar tidak ada');

const home = pages['index.html'];
const badges = [...home.matchAll(/class="entry-badge">([^<]+)</g)].map(([, text]) => text);
assert.deepEqual(badges.slice(-3), ['Gratis', 'Gratis', 'Rp99.000'], 'T032: label daftar salah');

assert.match(vol, /href="[^"]*library\/good-old-days-verint\.html"/, 'T030: report tidak link ke tulisan yang ada');
assert.doesNotMatch(fr, /library\/tidak-ada/, 'T030: report link ke tulisan yang tidak ada');
assert.match(good.log, /library\/tidak-ada\.md tidak ada/, 'T030: tidak ada peringatan untuk link yang hilang');
assert.match(pages['library/good-old-days-verint.html'], /reports\/kenapa-sebagian-tes-tetap-perlu-dijalankan-manual\.html/, 'T030: tulisan tidak link ke report yang ada');

const orphan = build({}, { libraryReport: 'tidak-ada' });
assert.ok(orphan.ok, orphan.log);
assert.doesNotMatch(orphan.read('library/good-old-days-verint.html'), /Report tersedia|reports\//, 'T030: tulisan link ke report yang tidak ada');
assert.doesNotMatch(orphan.read('index.html'), /Report tersedia/, 'T030: kartu Library berlabel Report tersedia padahal report tidak ada');
assert.match(good.read('index.html'), /Report tersedia/, 'T030: kartu Library kehilangan label padahal report ada');

// Gambar yang benar-benar ada tapi di luar public/ tetap ditolak (T019). publicImageExists membaca dari folder kerja.
process.chdir(root);
assert.ok(existsSync('design-exploration/2026-09-26/01-profil-ringkas.png') && publicImageExists('assets/good-old-days-verint.svg'), 'Kontrol tes gambar tidak valid');
assert.ok(!publicImageExists('../design-exploration/2026-09-26/01-profil-ringkas.png'), 'T019: gambar di luar public/ diterima');

// Huruf khusus disederhanakan, bukan dibuang (T031).
assert.equal(slugFromTitle('Łukasz & Straße: Đoàn Ærø'), 'lukasz-strasse-doan-aero');

// Entri tidak lengkap: build berhenti (T019, T031).
const broken = {
  'tanpa access': without(voluntary, 'access'),
  'tanpa lynkUrl': without(voluntary, 'lynkUrl'),
  'lynkUrl bukan Lynk.id': { ...voluntary, lynkUrl: 'https://example.com/report' },
  'tanpa thumb': without(voluntary, 'thumb'),
  'thumb tidak ada di public': { ...voluntary, thumb: 'assets/tidak-ada.png' },
  'paid tanpa price': without(paid, 'price'),
  'paid tanpa pilihan sample': without(paid, 'sample'),
  'sample tanpa sampleUrl': without(paid, 'sampleUrl'),
  'price di report sukarela': { ...voluntary, price: 'Rp10.000' },
  'sample di report gratis': { ...free, sample: true, sampleUrl: 'https://lynk.id/contoh/s' },
  'thumb kosong': { ...voluntary, thumb: '' },
  'thumb folder': { ...voluntary, thumb: 'assets' },
  'thumb di luar public': { ...voluntary, thumb: '../package.json' },
  'thumb bukan gambar': { ...voluntary, thumb: '../src/lib/slug.mjs' },
  'lynkUrl tanpa produk': { ...voluntary, lynkUrl: 'https://lynk.id' },
  'lynkUrl hanya #': { ...voluntary, lynkUrl: 'https://lynk.id/#' },
  'paid Rp0': { ...paid, price: 'Rp0' },
  'field salah ketik': { ...voluntary, artcle: 'good-old-days-verint' },
  'field slug': { ...voluntary, slug: 'alamat-karangan' },
  'cover tanpa coverAlt': without(voluntary, 'coverAlt'),
  'coverAlt tanpa cover': { ...free, coverAlt: 'Ilustrasi' },
  'coverMobile tanpa cover': { ...free, coverMobile: 'assets/portrait-halftone.jpg' },
  'cover tidak ada di public': { ...voluntary, cover: 'assets/tidak-ada.svg' },
  'imageLarge tidak ada di public': { ...voluntary, previews: [{ image: 'assets/portrait-halftone.jpg', imageLarge: 'assets/tidak-ada.png', caption: 'Cover' }] },
  'preview salah ketik': { ...voluntary, previews: [{ image: 'assets/portrait-halftone.jpg', imagelarge: 'assets/portrait-halftone.jpg', caption: 'Cover' }] },
};
for (const [name, data] of Object.entries(broken)) assert.ok(!build({ rusak: data }).ok, `T019: build tetap lulus untuk entri ${name}`);
assert.ok(!build({ a: voluntary, b: { ...free, title: voluntary.title } }).ok, 'T031: dua report dengan judul sama tidak menghentikan build');
for (const title of ['!!!', 'Привет мир', 'Index']) {
  const result = build({ 'judul-aneh': { ...voluntary, title } });
  assert.ok(!result.ok, `T031: judul "${title}" tidak menghentikan build`);
  assert.match(result.log, /reports\/judul-aneh\.md: judul/, `T031: pesan untuk judul "${title}" tidak menyebut nama file`);
}
const sameOrder = build({ a: voluntary, b: { ...free, order: voluntary.order } });
assert.ok(!sameOrder.ok, 'Dua report dengan order sama tidak menghentikan build');
assert.match(sameOrder.log, /punya order sama/, 'Pesan order sama tidak jelas');

console.log('Report entry checks passed.');
