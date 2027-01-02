# Cara menambah report

File berawalan `_` tidak tampil di web. Panduan ini hanya untuk Juragan dan tim.

1. **Siapkan produk di Lynk.id.** Report gratis atau dukungan seikhlasnya: produk Rp0 dengan nominal opsional. Report berbayar: produk dengan harga final. Kalau report berbayar punya sampel, buat juga produk sampel Rp0 (4-5 halaman). PDF lengkap hanya diunggah ke Lynk.id, jangan pernah ke repo ini.
2. **Siapkan gambar** di `public/assets/`:
   - gambar daftar (`thumb`), terpisah dari cover PDF, judul terlihat utuh;
   - 3-4 gambar preview: cover asli dan halaman asli report (1280 x 720), plus versi besar 2560 x 1440 (`imageLarge`) untuk tampilan diperbesar;
   - opsional: cover atas halaman (`cover` 4:5 untuk desktop, `coverMobile` 16:9 untuk HP, `coverAlt` wajib kalau ada cover). Tanpa `cover`, halaman memakai kartu navy dengan judul.
3. **Salin `_template.md`** jadi `src/content/reports/<nama-file>.md`, lalu isi semua field. Nama file bebas, tapi alamat halaman selalu diambil dari `title`, misalnya "Kenapa sebagian tes tetap perlu dijalankan manual" jadi `reports/kenapa-sebagian-tes-tetap-perlu-dijalankan-manual.html`. Kalau judul diganti, alamatnya ikut berganti.
4. **Pilih `access` dengan sengaja:**

   | access | Di daftar | Di halaman report | Wajib diisi |
   | --- | --- | --- | --- |
   | `free` | Gratis | "Gratis" di bawah jumlah halaman | `lynkUrl` |
   | `voluntary` | Gratis | Teks dukungan seikhlasnya di dekat tombol | `lynkUrl` |
   | `paid` | Harga | Harga di atas tombol | `lynkUrl`, `price` (sama dengan harga di Lynk.id), `sample` (`true`/`false`), `sampleUrl` kalau `sample: true` |

   Semua tipe memakai satu tombol "Download PDF" yang langsung membuka `lynkUrl`.
5. **Hubungkan ke Library (opsional).** Isi `article: <nama-file-tulisan>` di report dan `report: <nama-file-report>` di tulisan Library. Link hanya tampil kalau file tujuannya ada; kalau tidak ada, build menampilkan peringatan.
6. **Cek lokal:** `pnpm test`. Build berhenti kalau:
   - `access`, `lynkUrl` (harus link produk, bukan hanya `https://lynk.id`), atau gambar daftar tidak ada atau salah;
   - report berbayar tidak punya `price` atau harganya Rp0;
   - ada field yang salah ketik atau tidak dikenal (misalnya `artcle:` atau `slug:`);
   - dua report punya judul (alamat) sama, judul tidak menghasilkan alamat (misalnya hanya tanda baca atau huruf non-Latin), atau judulnya "Index";
   - dua report punya `order` sama.
7. **Buka PR.** Merge ke main langsung tayang, jadi merge hanya setelah OK Juragan dan tes klaim atau pembelian sungguhan di Lynk.id.
