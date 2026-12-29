/* Busca, filtros e ordenação das listas de projetos. O estado fica na URL. */
(() => {
  const form = document.querySelector("[data-repo-filters]");
  const list = document.querySelector("[data-repo-list]");
  if (!form || !list) return;

  const rows = Array.from(list.querySelectorAll("[data-repo]"));
  const count = document.querySelector("[data-repo-count]");
  const empty = document.querySelector("[data-repo-empty]");
  const sections = document.querySelector("[data-repo-sections]");
  const tabs = Array.from(document.querySelectorAll("[data-tab]"));
  const { q, lang, sort } = form.elements;
  const normalize = (value) => (value || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const index = new Map(rows.map((row) => [row, normalize(row.dataset.search)]));
  const byName = (a, b) => a.dataset.name.localeCompare(b.dataset.name, document.documentElement.lang);
  const byDate = (a, b) => ("pin" in b.dataset) - ("pin" in a.dataset) || b.dataset.date.localeCompare(a.dataset.date) || byName(a, b);

  function readUrl() {
    const params = new URLSearchParams(window.location.search);
    q.value = params.get("q") || "";
    lang.value = params.get("lang") || "";
    if (lang.selectedIndex < 0) lang.value = "";
    sort.value = params.get("sort") === "name" ? "name" : "";
  }

  function apply() {
    const terms = normalize(q.value).split(/\s+/).filter(Boolean);
    let visible = 0;

    rows.sort(sort.value === "name" ? byName : byDate).forEach((row) => {
      const match = terms.every((term) => index.get(row).includes(term)) && (!lang.value || row.dataset.lang === lang.value);
      row.hidden = !match;
      if (match) visible += 1;
      list.appendChild(row);
    });

    count.textContent = visible === 1 ? count.dataset.one : count.dataset.many.replace("{n}", visible);
    empty.hidden = visible > 0;
    list.hidden = visible === 0;
    if (sections) sections.hidden = Boolean(terms.length || lang.value);

    const params = new URLSearchParams();
    if (q.value.trim()) params.set("q", q.value.trim());
    if (lang.value) params.set("lang", lang.value);
    if (sort.value) params.set("sort", sort.value);
    const query = params.size ? `?${params}` : "";
    window.history.replaceState(null, "", window.location.pathname + query);
    tabs.forEach((tab) => { tab.search = query; });
  }

  form.hidden = false;
  form.addEventListener("input", apply);
  form.addEventListener("submit", (event) => event.preventDefault());
  document.querySelector("[data-repo-clear]")?.addEventListener("click", () => {
    form.reset();
    apply();
    q.focus();
  });
  window.addEventListener("pageshow", () => { readUrl(); apply(); });
})();
