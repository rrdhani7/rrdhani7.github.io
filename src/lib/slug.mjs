// Alamat halaman report diturunkan dari judulnya, jadi tidak ada slug yang dikarang.
// Dipakai juga oleh tests/site-smoke.mjs, karena itu file ini JavaScript biasa.
// Huruf yang tidak terurai oleh NFKD (misalnya ł, đ, ß) disederhanakan, bukan dibuang.
const letters = { ł: 'l', đ: 'd', ð: 'd', ß: 'ss', æ: 'ae', ø: 'o', œ: 'oe', þ: 'th', ı: 'i' };

export function slugFromTitle(title) {
  return title
    .toLowerCase()
    .replace(/[łđðßæøœþı]/g, (letter) => letters[letter])
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}
