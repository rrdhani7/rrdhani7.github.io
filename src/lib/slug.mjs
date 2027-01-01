// Alamat halaman report diturunkan dari judulnya, jadi tidak ada slug yang dikarang.
// Dipakai juga oleh tests/site-smoke.mjs, karena itu file ini JavaScript biasa.
export function slugFromTitle(title) {
  return title
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}
