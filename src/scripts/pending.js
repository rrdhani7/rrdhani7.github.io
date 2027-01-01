// Backend form email belum diputuskan. Sampai ada, jangan kirim atau simpan data apa pun.
document.querySelectorAll("[data-pending-form]").forEach((form) => {
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    form.querySelector(".form-status").textContent = "Formulir ini belum aktif, jadi data kamu tidak dikirim. Untuk sementara, hubungi saya lewat LinkedIn.";
  });
});
