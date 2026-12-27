document.querySelectorAll("[data-share-linkedin]").forEach((button) => {
  button.addEventListener("click", () => {
    const url = new URL("https://www.linkedin.com/sharing/share-offsite/");
    url.searchParams.set("url", window.location.href);
    window.open(url, "_blank", "noopener,noreferrer");
  });
});
