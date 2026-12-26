---
order: 1
company: Populix
year: Sekarang
listTitle: Workflow AI untuk test case
summary: Test case dari PRD dan Jira dengan ground truth, discrepancy ketemu sebelum testing.
thumb: assets/workflow-ai.svg
thumbAlt: Diagram requirement diolah dengan bantuan AI menjadi test case
published: true
kicker: Studi kasus · Populix
headline: Workflow AI untuk test case yang bisa dipercaya
dek: Membaca requirement dari banyak sumber, menandai perbedaannya lebih awal, lalu menghasilkan test case dengan ground truth di setiap skenario.
description: Studi kasus workflow AI untuk menyusun test case dengan ground truth dari PRD, Jira, Slack, dan Figma.
facts:
  - label: Peran
    value: QA Engineer
  - label: Periode
    value: '[TAHUN] sampai sekarang'
  - label: Tools
    value: Claude, MCP, Jira, Confluence
  - label: Skala
    value: '[N] sprint'
playbook:
  coverTitle: Claude untuk workflow QA
  title: Pakai workflow ini di tim kamu
  body: Template, contoh, dan format test case dalam satu PDF.
  href: library/claude-qa-workflow.html
next:
  label: Flash sale reliability · Tokopedia
  href: work/tokopedia-marketplace.html
---

## Masalahnya

Requirement tersebar di tiket, PRD, thread Slack, dan desain. Menyusun test case secara manual memakan waktu, dan perbedaan antar sumber sering baru ketahuan saat testing berjalan.

Mencoba AI apa adanya juga tidak cukup. Hasilnya cepat, tapi sulit dicek: dari mana expected result ini berasal, dan apakah benar sesuai keputusan tim?

## Yang saya lakukan

1. **Kumpulkan semua sumber**

   Tiket Jira, komentar, PRD di Confluence, thread Slack, dan desain Figma dibaca sekaligus lewat MCP, tanpa copy-paste.

2. **Tandai discrepancy sebelum testing**

   Perbedaan antar sumber ditandai lebih awal dan dikonfirmasi ke Product atau Tech, bukan ditemukan saat testing.

3. **Test case dengan ground truth**

   Setiap skenario menyebut sumbernya, jadi reviewer bisa mengecek dari mana expected result berasal.

4. **Dipakai ulang tiap sprint**

   Alurnya disimpan sebagai skill, sehingga sprint berikutnya cukup menjalankan perintah yang sama.

## Tantangan terbesar

Di sprint awal, AI menandai banyak finding yang ternyata bukan masalah. Saya menambahkan aturan: baca acceptance criteria semua story dulu, anggap desain final lebih valid dari PRD, dan buang finding yang bisa dicek saat testing. Jumlah finding palsu turun dan tim mulai percaya pada hasilnya.

## Hasilnya

<dl class="results">
  <div><dt>Waktu menyusun test case per tiket</dt><dd>[X] jam → [Y] jam</dd></div>
  <div><dt>Discrepancy ditemukan sebelum testing</dt><dd>[N]</dd></div>
  <div><dt>Dipakai berturut-turut oleh tim</dt><dd>[N] sprint</dd></div>
</dl>

## Pelajaran

AI membuat pekerjaan QA lebih cepat, tapi ketelitian tetap datang dari aturan sumber kebenaran yang jelas. Tanpa ground truth, test case yang cepat hanya memindahkan pekerjaan ke reviewer.
