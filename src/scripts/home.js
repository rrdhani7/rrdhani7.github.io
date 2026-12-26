import "./pending.js";

const portfolio = document.querySelector("#portofolio");
const panels = [...document.querySelectorAll("[data-panel]")];
const links = [...document.querySelectorAll("[data-section]")];
const tabs = links.filter((link) => portfolio.contains(link));

function sectionFromUrl() {
  const name = new URLSearchParams(location.search).get("section");
  if (name === "explorations") return "library"; // tautan lama
  return panels.some((panel) => panel.dataset.panel === name) ? name : null;
}

function showSection(name) {
  for (const tab of tabs) {
    if (tab.dataset.section === name) tab.setAttribute("aria-current", "page");
    else tab.removeAttribute("aria-current");
  }
  for (const panel of panels) panel.hidden = panel.dataset.panel !== name;
}

links.forEach((link) => link.addEventListener("click", (event) => {
  if (event.metaKey || event.ctrlKey || event.shiftKey) return;
  event.preventDefault();
  const name = link.dataset.section;
  const url = new URL(location.href);
  url.searchParams.set("section", name);
  if (url.href !== location.href) history.pushState(null, "", url);
  showSection(name);
  if (!tabs.includes(link)) portfolio.scrollIntoView();
}));
window.addEventListener("popstate", () => showSection(sectionFromUrl() ?? "library"));

const initial = sectionFromUrl();
showSection(initial ?? "library");
if (initial) portfolio.scrollIntoView({ behavior: "instant" });

const filters = [...document.querySelectorAll("[data-filter]")];
filters.forEach((button) => button.addEventListener("click", () => {
  for (const other of filters) other.setAttribute("aria-pressed", String(other === button));
  document.querySelectorAll("[data-category]").forEach((entry) => {
    entry.hidden = button.dataset.filter !== "all" && entry.dataset.category !== button.dataset.filter;
  });
}));
