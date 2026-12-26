// Backend form dan kanal pembelian belum diputuskan. Sampai ada, jangan kirim atau simpan data apa pun.
document.querySelectorAll("[data-pending-form]").forEach((form) => {
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    form.querySelector(".form-status").textContent = "Formulir ini belum aktif, jadi data kamu tidak dikirim. Untuk sementara, hubungi saya lewat LinkedIn.";
  });
});

document.querySelector("[data-pending-buy]")?.addEventListener("click", () => {
  document.querySelector("[data-buy-status]").textContent = "Pembelian belum dibuka. Untuk sementara, hubungi saya lewat LinkedIn.";
});
