/*
 * Gera a área de projetos a partir de projetos.config.json.
 *
 *   npm run build            busca dados públicos no GitHub e gera as páginas
 *   npm run build:offline    usa só os dados salvos em dados/github.json
 *
 * Não usa token: só a API pública é consultada.
 */
import { mkdir, readFile, rm, rmdir, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { marked } from "marked";
import sanitizeHtml from "sanitize-html";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const CACHE = "dados/github.json";
const MANIFEST = "dados/paginas-geradas.json";
const VERSION = "20261229z";
const TECH_CONFIG = "tecnologias.config.json";
const TECH_SPRITE = "assets/tecnologias.svg";
const FONT = "https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=Inter+Tight:wght@400;500;600&display=swap";
const LANG_COLORS = {
  JavaScript: "#f1e05a", TypeScript: "#3178c6", Python: "#3572a5", HTML: "#e34c26",
  CSS: "#663399", "Jupyter Notebook": "#da5b0b", Markdown: "#083fa1",
};

const T = {
  pt: {
    lang: "pt-BR", file: "index.html", home: "/index.html", anchors: ["inicio", "sobre", "formacao", "projetos", "skills", "contato"],
    nav: ["Início", "Sobre", "Formação", "Projetos", "Skills", "Contato"], talk: "FALE COMIGO", other: "EN", navLabel: "Navegação principal",
    projects: "Projetos", all: "Todos", allTitle: "Todos os repositórios", intro: "Repositórios organizados por área. Escolha uma seção ou busque por nome, descrição e tecnologia.", credit: "Projetos desenvolvidos por mim, com auxílio de IA.", featured: "Destaque", details: "Ver o projeto", results: "Resultados", process: "O processo, etapa por etapa", mainTech: "Principais", allTech: "Todas, por área",
    count: (n) => `${n} ${n === 1 ? "repositório" : "repositórios"}`, seeAll: "Ver todos os projetos", sections: "Seções",
    search: "Buscar por nome, descrição ou tecnologia", language: "Linguagem", anyLanguage: "Todas as linguagens", sort: "Ordenar", recent: "Mais recentes", byName: "Nome (A–Z)",
    emptyTitle: "Nenhum projeto encontrado", empty: "Tente outro termo ou remova os filtros.", clear: "Limpar filtros",
    public: "Público", private: "Privado", updated: "Atualizado em", code: "Código", demo: "Demo", openCode: "Ver código", openDemo: "Abrir demo",
    status: { ativo: "Ativo", desativado: "Desativado", desenvolvimento: "Em desenvolvimento" }, noDescription: "Descrição em breve.",
    problem: "Problema", solution: "Solução", role: "Meu papel", tech: "Tecnologias", delivers: "O que o projeto entrega", highlights: "Destaques", architecture: "Arquitetura", images: "Telas do projeto", prev: "Tela anterior", next: "Próxima tela",
    pending: "Os detalhes deste projeto ainda serão publicados.", readmeNote: "", moved: "Esta página mudou.", go: "Abrir a nova página", rights: "Todos os direitos reservados.", breadcrumb: "Navegação estrutural",
  },
  en: {
    lang: "en", file: "index-en.html", home: "/index-en.html", anchors: ["home", "about", "education", "projects", "skills", "contact"],
    nav: ["Home", "About", "Education", "Projects", "Skills", "Contact"], talk: "LET'S TALK", other: "PT", navLabel: "Main navigation",
    projects: "Projects", all: "All", allTitle: "All repositories", intro: "Repositories organized by area. Choose a section or search by name, description, and technology.", credit: "Projects developed by me, with AI assistance.", featured: "Featured", details: "View project", results: "Results", process: "The process, step by step", mainTech: "Main technologies", allTech: "All, by area",
    count: (n) => `${n} ${n === 1 ? "repository" : "repositories"}`, seeAll: "View all projects", sections: "Sections",
    search: "Search by name, description, or technology", language: "Language", anyLanguage: "All languages", sort: "Sort", recent: "Most recent", byName: "Name (A–Z)",
    emptyTitle: "No projects found", empty: "Try another term or clear the filters.", clear: "Clear filters",
    public: "Public", private: "Private", updated: "Updated", code: "Code", demo: "Demo", openCode: "View code", openDemo: "Open demo",
    status: { ativo: "Active", desativado: "Discontinued", desenvolvimento: "In development" }, noDescription: "Description coming soon.",
    problem: "Problem", solution: "Solution", role: "My role", tech: "Technologies", delivers: "What the project delivers", highlights: "Highlights", architecture: "Architecture", images: "Project screenshots", prev: "Previous screenshot", next: "Next screenshot",
    pending: "Details about this project will be published later.", readmeNote: "This README is shown in its original language, Portuguese.", moved: "This page has moved.", go: "Open the new page", rights: "All rights reserved.", breadcrumb: "Breadcrumb",
  },
};

const warnings = [];
const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const tr = (v, l) => (v && typeof v === "object" ? v[l] || v.pt : v) || "";
const readJson = async (f, fallback) => { try { return JSON.parse(await readFile(join(ROOT, f), "utf8")); } catch (e) { if (e.code === "ENOENT" && fallback !== undefined) return fallback; throw new Error(`${f}: ${e.message}`); } };

/* ---------- Configuração ---------- */
function validate(config) {
  const sections = new Set(config.secoes.map((s) => s.slug));
  const seen = new Set();
  const errors = [];
  for (const slug of [...sections, ...config.projetos.map((p) => p.slug)]) if (!/^[a-z0-9-]+$/.test(slug)) errors.push(`slug inválido: ${slug}`);
  for (const p of config.projetos) {
    if (seen.has(p.slug)) errors.push(`slug repetido: ${p.slug}`);
    seen.add(p.slug);
    if (!p.nome) errors.push(`${p.slug}: falta "nome"`);
    if (!p.secoes?.length) errors.push(`${p.slug}: falta "secoes"`);
    for (const s of p.secoes || []) if (!sections.has(s)) errors.push(`${p.slug}: seção inexistente "${s}"`);
    if (!p.repo && !p.privado) errors.push(`${p.slug}: informe "repo" ou "privado": true`);
    if (p.repo && p.privado) errors.push(`${p.slug}: projeto privado não pode ter "repo"`);
    if (p.status && !T.pt.status[p.status]) errors.push(`${p.slug}: status inválido "${p.status}"`);
  }
  if (errors.length) throw new Error(`projetos.config.json\n  - ${errors.join("\n  - ")}`);
}

/* ---------- GitHub ---------- */
async function api(path, accept = "application/vnd.github+json") {
  const res = await fetch(`https://api.github.com${path}`, { headers: { Accept: accept, "User-Agent": "portfolio-build" }, signal: AbortSignal.timeout(10000) });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`GitHub respondeu ${res.status}`);
  return accept.includes("raw") ? res.text() : res.json();
}

async function loadGithub(config) {
  const cache = await readJson(CACHE, { repos: {} });
  if (process.argv.includes("--offline")) return cache;
  try {
    const list = [];
    for (let page = 1; ; page += 1) {
      const chunk = await api(`/users/${config.usuarioGithub}/repos?per_page=100&page=${page}`);
      if (!Array.isArray(chunk)) throw new Error("usuário não encontrado");
      list.push(...chunk);
      if (chunk.length < 100) break;
    }
    const used = new Set(config.projetos.map((p) => p.repo).filter(Boolean));
    for (const r of list) if (!used.has(r.name) && !config.ignorar.includes(r.name)) warnings.push(`repositório público fora da configuração: ${r.name}`);
    const wanted = list.filter((r) => used.has(r.name) && !r.private);
    const results = await Promise.allSettled(wanted.map(async (r) => {
      const old = cache.repos[r.name];
      const base = { descricao: r.description, url: r.html_url, demo: r.homepage || (r.has_pages ? `https://${config.usuarioGithub.toLowerCase()}.github.io/${r.name}/` : null), linguagem: r.language, branch: r.default_branch, atualizado: r.pushed_at };
      // Só repete as consultas extras quando o repositório mudou
      if (old?.atualizado === r.pushed_at) return [r.name, { ...old, ...base }];
      const [langs, readme] = await Promise.all([api(`/repos/${r.full_name}/languages`), api(`/repos/${r.full_name}/readme`, "application/vnd.github.raw+json")]);
      return [r.name, { ...base, linguagens: Object.keys(langs || {}), readme: readme?.replace(/^\uFEFF/, "") || null }];
    }));
    const repos = {};
    results.forEach((res, i) => {
      const name = wanted[i].name;
      if (res.status === "fulfilled") repos[name] = res.value[1];
      else { warnings.push(`${name}: ${res.reason.message}; usando dados salvos`); if (cache.repos[name]) repos[name] = cache.repos[name]; }
    });
    for (const name of used) if (!repos[name]) { warnings.push(`${name}: não está público no GitHub; sem link para o código`); }
    const fresh = { repos: Object.fromEntries(Object.entries(repos).sort(([a], [b]) => a.localeCompare(b))) };
    await write(CACHE, `${JSON.stringify(fresh, null, 2)}\n`);
    return fresh;
  } catch (e) {
    warnings.push(`GitHub indisponível (${e.message}); usando os dados salvos`);
    return cache;
  }
}

function renderReadme(p) {
  const { readme, url, branch } = p.gh;
  if (!readme) return "";
  const raw = url.replace("github.com", "raw.githubusercontent.com");
  const resolve = (href, base) => { if (!href || href.startsWith("#")) return null; try { return new URL(href.replace(/^\//, ""), `${base}/`).href; } catch { return null; } };
  return sanitizeHtml(marked.parse(readme, { gfm: true }), {
    allowedTags: [...sanitizeHtml.defaults.allowedTags, "img", "details", "summary", "del"],
    allowedAttributes: { a: ["href", "target", "rel"], img: ["src", "alt", "loading"], th: ["align"], td: ["align"] },
    allowedSchemes: ["https", "http", "mailto"],
    transformTags: {
      // O título da página é h1 e o bloco do README é h2
      ...Object.fromEntries([1, 2, 3, 4, 5, 6].map((n) => [`h${n}`, `h${Math.min(6, n + 2)}`])),
      a: (tag, a) => { const href = resolve(a.href, `${url}/blob/${branch}`); return href ? { tagName: "a", attribs: { href, target: "_blank", rel: "noreferrer" } } : { tagName: "span", attribs: {} }; },
      img: (tag, a) => ({ tagName: "img", attribs: { src: resolve(a.src, `${raw}/${branch}`) || "", alt: a.alt || "", loading: "lazy" } }),
    },
    exclusiveFilter: (f) => f.tag === "img" && !f.attribs.src,
  });
}

/* ---------- Modelo ---------- */
function buildModel(config, github) {
  const projects = config.projetos.filter((p) => !p.oculto).map((p) => {
    const gh = (!p.privado && github.repos[p.repo]) || null;
    const model = {
      ...p, gh, descricao: p.descricao || gh?.descricao || null, linguagem: p.linguagem || gh?.linguagem || null,
      demo: p.demo === false ? null : p.demo || gh?.demo || null, codigo: gh?.url || null, atualizado: p.atualizado || gh?.atualizado || null,
      tecnologias: p.tecnologias?.length ? p.tecnologias : gh?.linguagens?.slice(0, 4) || [], path: `projetos/${p.secoes[0]}/${p.slug}`,
    };
    model.readme = gh ? renderReadme(model) : "";
    const missing = [["descrição", model.descricao], ["problema", p.problema], ["solução", p.solucao], ["meu papel", p.papel]].filter(([, v]) => !v).map(([n]) => n);
    if (missing.length) warnings.push(`${p.slug}: falta ${missing.join(", ")}`);
    return model;
  });
  const recent = (a, b) => (b.atualizado || "").localeCompare(a.atualizado || "") || tr(a.nome, "pt").localeCompare(tr(b.nome, "pt"));
  projects.sort((a, b) => Boolean(b.destaque) - Boolean(a.destaque) || recent(a, b));
  const sections = config.secoes.map((s) => {
    const items = projects.filter((p) => p.secoes.includes(s.slug));
    const freq = new Map();
    items.forEach((p) => p.tecnologias.forEach((t) => freq.set(t, (freq.get(t) || 0) + 1)));
    return { ...s, items, path: `projetos/${s.slug}`, techs: [...freq].sort((a, b) => b[1] - a[1]).slice(0, 4).map(([t]) => t) };
  });
  return { projects, sections };
}

/* ---------- Tecnologias ---------- */
async function technologies() {
  const { principais = [], grupos } = await readJson(TECH_CONFIG);
  const symbols = new Map();
  for (const item of grupos.flatMap((g) => g.itens)) {
    if (!item.nome || !/^[a-z0-9-]+$/.test(item.icone || "")) throw new Error(`${TECH_CONFIG}: item sem "nome" ou com "icone" inválido (${item.nome || item.icone})`);
    if (symbols.has(item.icone)) continue;
    const file = `assets/tecnologias/${item.icone}.svg`;
    const svg = await readFile(join(ROOT, file), "utf8").catch(() => { throw new Error(`${TECH_CONFIG}: ícone não encontrado em ${file}`); });
    const [, attrs, body] = svg.match(/<svg([^>]*)>([\s\S]*)<\/svg>/) || [];
    if (!body) throw new Error(`${file}: SVG inválido`);
    symbols.set(item.icone, `<symbol id="${item.icone}"${attrs.replace(/\s(xmlns|width|height)="[^"]*"/g, "")}>${body.trim()}</symbol>`);
  }
  const icon = (i) => `<svg aria-hidden="true"><use href="${TECH_SPRITE}?v=${VERSION}#${i.icone}"></use></svg>`;
  const mains = principais.map((id) => {
    const item = grupos.flatMap((g) => g.itens).find((i) => i.icone === id);
    if (!item) throw new Error(`${TECH_CONFIG}: "${id}" está em "principais", mas não em um grupo`);
    return item;
  });
  return {
    sprite: `<svg xmlns="http://www.w3.org/2000/svg">\n${[...symbols.values()].join("\n")}\n</svg>\n`,
    html: (l) => `${mains.length ? `<h3 class="tech-label">${T[l].mainTech}</h3>\n<ul class="tech-main">\n${mains.map((i) => `  <li>${icon(i)}<span>${esc(tr(i.nome, l))}</span></li>`).join("\n")}\n</ul>\n<h3 class="tech-label">${T[l].allTech}</h3>\n` : ""}<div class="tech-groups">\n${grupos.map((g) => `  <div class="tech-group">
    <h3>${esc(tr(g.nome, l))}</h3>
    <ul>
${g.itens.map((i) => `      <li>${icon(i)}<span>${esc(tr(i.nome, l))}</span></li>`).join("\n")}
    </ul>
  </div>`).join("\n")}\n</div>`,
  };
}

/* ---------- HTML ---------- */
const href = (path, l) => `/${path}/${l === "en" ? "index-en.html" : ""}`;

function layout({ config, l, path, title, description, body, script = "", notFound = false }) {
  const t = T[l];
  const other = l === "pt" ? "en" : "pt";
  const links = t.nav.map((n, i) => `<a href="${t.home}#${t.anchors[i]}"${i === 3 && !notFound ? ' class="active"' : ""}>${n}</a>`).join("\n        ");
  return `<!DOCTYPE html>
<!-- Gerado por npm run build. Edite projetos.config.json, não este arquivo. -->
<html lang="${t.lang}">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${esc(title)} | Victor Hugo Sanches</title>
  <meta name="description" content="${esc(description)}">
${notFound ? `  <meta name="robots" content="noindex">
` : `  <link rel="canonical" href="${config.site}${href(path, l)}">
  <link rel="alternate" hreflang="pt-BR" href="${config.site}${href(path, "pt")}">
  <link rel="alternate" hreflang="en" href="${config.site}${href(path, "en")}">
  <meta property="og:url" content="${config.site}${href(path, l)}">
`}  <meta property="og:type" content="website">
  <meta property="og:title" content="${esc(title)}">
  <meta property="og:description" content="${esc(description)}">
  <meta property="og:image" content="${config.site}/og-image-v7${l === "en" ? "-en" : ""}.jpg">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="${FONT}" rel="stylesheet">
  <link rel="icon" type="image/svg+xml" href="/assets/brand/favicon.svg">
  <link rel="apple-touch-icon" href="/assets/brand/apple-touch-icon.png">
  <link rel="stylesheet" href="/css/project-detail.css?v=${VERSION}">
  <link rel="stylesheet" href="/css/shell.css?v=${VERSION}">
  <link rel="stylesheet" href="/css/home.css?v=${VERSION}">
  <link rel="stylesheet" href="/css/projetos.css?v=${VERSION}">
</head>
<body class="projects-page">
  <nav class="bottom-nav" aria-label="${t.navLabel}">
    <div class="nav-inner">
      <a class="nav-brand" href="${t.home}">
        <img class="nav-logo" src="/assets/brand/victor-avatar.jpg" alt="" width="160" height="160">
        <span>Victor Hugo Sanches</span>
      </a>
      <div class="nav-links">
        ${links}
      </div>
      <a class="nav-cta" href="${notFound ? T[other].home : href(path, other)}" hreflang="${T[other].lang}">${t.other}</a>
      <a class="nav-cta nav-cta-primary" href="${t.home}#${t.anchors[5]}">${t.talk}</a>
    </div>
  </nav>
  <main class="projects-main">
${body}
  </main>
  <footer>
    <p>© 2025–2027 Victor Hugo Sanches. ${t.rights}</p>
  </footer>
  <script src="/scripts/portfolio.js?v=${VERSION}" defer></script>${script}
</body>
</html>
`;
}

const sectionRows = (sections, l) => `<ul class="project-sections">
${sections.map((s) => `  <li class="project-section-row">
    <span class="project-section-logo"><img src="/${esc(s.logo)}" alt="${esc(tr(s.logoAlt, l))}" loading="lazy" decoding="async"></span>
    <div class="project-section-info">
      <h3><a href="${href(s.path, l)}">${esc(tr(s.nome, l))}</a></h3>
      <p>${esc(tr(s.descricao, l))}</p>
    </div>
    <p class="project-section-techs">${s.techs.map(esc).join(" · ")}</p>
    <p class="project-section-count">${T[l].count(s.items.length)}</p>
  </li>`).join("\n")}
</ul>`;

function badges(p, l) {
  const t = T[l];
  return `${p.destaque ? `<span class="repo-badge repo-badge-featured">${t.featured}</span>` : ""}<span class="repo-badge">${p.privado ? t.private : t.public}</span>${p.status ? `<span class="repo-badge repo-status-${p.status}">${t.status[p.status]}</span>` : ""}`;
}

function meta(p, l) {
  const t = T[l];
  const out = [];
  if (p.linguagem) out.push(`<span class="repo-lang"><i style="background:${LANG_COLORS[p.linguagem] || "#8b8f92"}"></i>${esc(p.linguagem)}</span>`);
  if (p.atualizado) out.push(`<span>${t.updated} <time datetime="${esc(p.atualizado)}">${new Intl.DateTimeFormat(t.lang, { day: "numeric", month: "short", year: "numeric", timeZone: "America/Sao_Paulo" }).format(new Date(p.atualizado))}</time></span>`);
  return out.join("");
}

const results = (p, l) => (p.resultados?.length ? `<dl class="project-results">${p.resultados.map((r) => `<div><dt>${esc(tr(r.valor, l))}</dt><dd>${esc(tr(r.texto, l))}</dd></div>`).join("")}</dl>` : "");

// Projeto em destaque na home
function feature(p, l) {
  const t = T[l];
  const name = tr(p.nome, l);
  return `<article class="project-feature">
  <div class="project-feature-info">
    <p class="project-badges">${badges(p, l)}</p>
    <h3><a href="${href(p.path, l)}">${esc(name)}</a></h3>
    <p>${esc(tr(p.descricao, l))}</p>
    ${results(p, l) || tags(p.tecnologias)}
    <span class="project-feature-link" aria-hidden="true">${t.details} →</span>
  </div>
  <div class="project-feature-shot"><img src="/${esc(p.capa)}" alt="" loading="lazy" decoding="async"></div>
</article>`;
}

const tags = (list) => (list.length ? `<ul class="repo-tags">${list.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>` : "");

function repoRow(p, l, sections) {
  const t = T[l];
  const name = tr(p.nome, l);
  const desc = tr(p.descricao, l);
  const links = [p.codigo && `<a href="${esc(p.codigo)}" target="_blank" rel="noreferrer" aria-label="${t.code}: ${esc(name)}">${t.code} ↗</a>`, p.demo && `<a href="${esc(p.demo)}" target="_blank" rel="noreferrer" aria-label="${t.demo}: ${esc(name)}">${t.demo} ↗</a>`].filter(Boolean).join("");
  return `<li class="repo-row" data-repo data-name="${esc(name)}" data-lang="${esc(p.linguagem)}" data-date="${esc(p.atualizado)}"${p.destaque ? " data-pin" : ""} data-search="${esc([name, p.repo, desc, p.linguagem, ...p.tecnologias, ...(p.tecnologiasDetalhe || [])].filter(Boolean).join(" "))}">
      ${projectLogo(p, sections, l, true)}
      <div class="repo-main">
        <h3><a href="${href(p.path, l)}">${esc(name)}</a> ${badges(p, l)}</h3>
        <p${desc ? "" : ' class="repo-pending"'}>${esc(desc || t.noDescription)}</p>
        ${tags(p.tecnologias)}
        <div class="repo-meta">${meta(p, l)}</div>
      </div>
      <div class="repo-links">${links}</div>
    </li>`;
}

// Logo do projeto; sem "logo" na configuração, usa o da primeira seção
function projectLogo(p, sections, l, decorative) {
  const main = sections.find((s) => s.slug === p.secoes[0]);
  const logo = p.logo || { arquivo: main.logo, alt: main.logoAlt };
  return `<span class="repo-logo${logo.preencher ? " repo-logo-fill" : ""}"><img src="/${esc(logo.arquivo)}" alt="${decorative ? "" : esc(tr(logo.alt, l))}" decoding="async"></span>`;
}

function listing({ items, sections, active, l }) {
  const t = T[l];
  const langs = [...new Set(items.map((p) => p.linguagem).filter(Boolean))].sort();
  const tab = (path, name, on) => `<a href="${href(path, l)}"${on ? ' aria-current="page"' : ""} data-tab>${esc(name)}</a>`;
  return `<nav class="repo-tabs" aria-label="${t.sections}">${tab("projetos", t.all, !active)}${sections.map((s) => tab(s.path, tr(s.nome, l), s.slug === active)).join("")}</nav>
    <form class="repo-toolbar" data-repo-filters role="search" hidden>
      <input type="search" name="q" placeholder="${t.search}" aria-label="${t.search}" autocomplete="off">
      <select name="lang" aria-label="${t.language}"><option value="">${t.anyLanguage}</option>${langs.map((x) => `<option>${esc(x)}</option>`).join("")}</select>
      <select name="sort" aria-label="${t.sort}"><option value="">${t.recent}</option><option value="name">${t.byName}</option></select>
    </form>
    <p class="repo-count" data-repo-count data-one="${t.count(1)}" data-many="${t.count("{n}")}" aria-live="polite">${t.count(items.length)}</p>
    <ul class="repo-list" data-repo-list>
    ${items.map((p) => repoRow(p, l, sections)).join("\n    ")}
    </ul>
    <div class="repo-empty" data-repo-empty hidden>
      <h3>${t.emptyTitle}</h3>
      <p>${t.empty}</p>
      <button class="btn btn-primary" type="button" data-repo-clear>${t.clear}</button>
    </div>`;
}

function gallery(p, l) {
  if (!p.imagens?.length) return "";
  const t = T[l];
  // Galeria com maioria de telas largas: no celular o quadro fica 16:9, sem sobra embaixo.
  const wide = p.imagens.filter((i) => i.largura / i.altura >= 1.6).length * 2 > p.imagens.length;
  return `<section class="project-block${wide ? " project-block-wide" : ""}">
      <div class="project-shot-header"><h2>${t.images}</h2>
        <div class="project-shot-toolbar">
          <div class="project-shot-count"><span data-shot-current>01</span><span>/</span><span data-shot-total>${String(p.imagens.length).padStart(2, "0")}</span></div>
          <div class="project-shot-nav">
            <button class="project-shot-nav-button" type="button" data-shot-control="prev" aria-label="${t.prev}">&larr;</button>
            <button class="project-shot-nav-button" type="button" data-shot-control="next" aria-label="${t.next}">&rarr;</button>
          </div>
        </div>
      </div>
      <div class="project-shot-carousel" data-project-shot-carousel>
        <div class="project-shot-grid" data-project-shot-track tabindex="0">
${p.imagens.map((i) => `          <figure class="project-shot-card"><img src="/${esc(i.arquivo)}" alt="${esc(tr(i.alt, l))}" width="${i.largura}" height="${i.altura}" decoding="async" loading="lazy"><figcaption>${esc(tr(i.legenda, l))}</figcaption></figure>`).join("\n")}
        </div>
        <div class="project-shot-pagination" data-shot-pagination></div>
      </div>
    </section>`;
}

function projectPage(p, sections, l) {
  const t = T[l];
  const main = sections.find((s) => s.slug === p.secoes[0]);
  const text = (title, v) => (tr(v, l) ? `<section class="project-block"><h2>${title}</h2><p>${esc(tr(v, l))}</p></section>` : "");
  const pairs = (title, list) => (list?.length ? `<section class="project-block"><h2>${title}</h2><dl class="project-pairs">${list.map((x) => `<div><dt>${esc(tr(x.titulo, l))}</dt><dd>${esc(tr(x.texto, l))}</dd></div>`).join("")}</dl></section>` : "");
  const techs = p.tecnologiasDetalhe || p.tecnologias;
  const story = text(t.problem, p.problema) + text(t.solution, p.solucao) + text(t.role, p.papel) + (techs.length ? `<section class="project-block"><h2>${t.tech}</h2>${tags(techs)}</section>` : "");
  const readme = p.readme ? `<section class="project-block repo-readme"><h2>README</h2>${t.readmeNote ? `<p class="repo-readme-note">${t.readmeNote}</p>` : ""}<div class="repo-readme-body" lang="pt-BR">${p.readme}</div></section>` : "";
  const rest = [
    pairs(t.process, p.processo),
    gallery(p, l),
    p.entregas?.length ? `<section class="project-block"><h2>${t.delivers}</h2><ul class="project-delivers">${p.entregas.map((x) => `<li>${esc(tr(x, l))}</li>`).join("")}</ul></section>` : "",
    pairs(t.highlights, p.destaques), pairs(t.architecture, p.arquitetura), readme,
  ].join("\n    ");
  const actions = [p.demo && `<a class="btn btn-primary" href="${esc(p.demo)}" target="_blank" rel="noreferrer">${t.openDemo} ↗</a>`, p.codigo && `<a class="btn ${p.demo ? "btn-line" : "btn-primary"}" href="${esc(p.codigo)}" target="_blank" rel="noreferrer">${t.openCode} ↗</a>`].filter(Boolean).join("");
  const desc = tr(p.descricao, l);
  return `    <nav class="repo-breadcrumb" aria-label="${t.breadcrumb}"><a href="${href("projetos", l)}">${t.projects}</a> / <a href="${href(main.path, l)}">${esc(tr(main.nome, l))}</a></nav>
    <header class="project-head project-head-logo">
      ${projectLogo(p, sections, l)}
      <h1>${esc(tr(p.nome, l))}</h1>
      <p class="project-badges">${badges(p, l)}</p>
      ${desc ? `<p class="project-lead">${esc(desc)}</p>` : ""}
      <div class="repo-meta">${meta(p, l)}</div>
      ${actions ? `<div class="project-actions">${actions}</div>` : ""}
    </header>
    ${p.resultados?.length ? `<section class="project-block"><h2>${t.results}</h2>${results(p, l)}</section>` : ""}
    ${story ? `<div class="project-story">${story}</div>` : ""}
    ${rest.trim()}
    ${!story && !p.readme && !p.imagens ? `<p class="repo-pending">${t.pending}</p>` : ""}`;
}

const redirectPage = (config, l, path) => `<!DOCTYPE html>
<!-- Gerado por npm run build: endereço antigo. -->
<html lang="${T[l].lang}">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${T[l].moved}</title>
  <link rel="canonical" href="${config.site}${href(path, l)}">
  <meta http-equiv="refresh" content="0; url=${href(path, l)}">
</head>
<body>
  <p>${T[l].moved} <a href="${href(path, l)}">${T[l].go}</a>.</p>
</body>
</html>
`;

/* ---------- Escrita ---------- */
async function write(file, content) {
  await mkdir(dirname(join(ROOT, file)), { recursive: true });
  await writeFile(join(ROOT, file), content);
}

async function main() {
  const config = await readJson("projetos.config.json");
  validate(config);
  const github = await loadGithub(config);
  const { projects, sections } = buildModel(config, github);
  const pages = new Map();
  const script = `\n  <script src="/scripts/projetos.js?v=${VERSION}" defer></script>`;

  for (const l of ["pt", "en"]) {
    const t = T[l];
    pages.set(`projetos/${t.file}`, layout({ config, l, path: "projetos", title: t.projects, description: t.intro, script, body: `    <header class="project-head"><h1>${t.projects}</h1><p class="project-lead">${t.intro} ${t.credit}</p></header>
    <div data-repo-sections>${sectionRows(sections, l)}</div>
    <h2 class="repo-heading">${t.allTitle}</h2>
    ${listing({ items: projects, sections, active: null, l })}` }));
    for (const s of sections) {
      const name = tr(s.nome, l);
      pages.set(`${s.path}/${t.file}`, layout({ config, l, path: s.path, title: name, description: tr(s.descricao, l), script, body: `    <nav class="repo-breadcrumb" aria-label="${t.breadcrumb}"><a href="${href("projetos", l)}">${t.projects}</a></nav>
    <header class="project-head project-head-section"><span class="project-section-logo"><img src="/${esc(s.logo)}" alt="${esc(tr(s.logoAlt, l))}"></span><div><h1>${esc(name)}</h1><p class="project-lead">${esc(tr(s.descricao, l))}</p></div></header>
    ${listing({ items: s.items, sections, active: s.slug, l })}` }));
    }
    for (const p of projects) {
      pages.set(`${p.path}/${t.file}`, layout({ config, l, path: p.path, title: tr(p.nome, l), description: tr(p.descricao, l) || tr(p.nome, l), body: projectPage(p, sections, l) }));
      for (const old of p.enderecosAntigos || []) {
        if (old.endsWith(".html")) { if (l === "pt") pages.set(old, redirectPage(config, l, p.path)); } else pages.set(`${old}/${t.file}`, redirectPage(config, l, p.path));
      }
    }
  }

  // Página de erro do GitHub Pages, mapa do site e robots
  pages.set("404.html", layout({ config, l: "pt", path: "", title: "Página não encontrada", description: "Página não encontrada.", notFound: true, body: `    <section class="not-found">
      <h1>Página não encontrada</h1>
      <p>O endereço mudou ou não existe mais.</p>
      <div class="project-actions"><a class="btn btn-primary" href="/">Voltar ao início</a><a class="btn btn-line" href="/projetos/">Ver projetos</a></div>
      <p lang="en">Page not found. <a href="/index-en.html">Go to the English home page</a>.</p>
    </section>` }));
  const indexed = ["projetos", ...sections.map((s) => s.path), ...projects.map((p) => p.path)];
  const urls = ["/", "/index-en.html", ...indexed.flatMap((path) => [href(path, "pt"), href(path, "en")])];
  pages.set("sitemap.xml", `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u) => `  <url><loc>${config.site}${u}</loc></url>`).join("\n")}\n</urlset>\n`);
  pages.set("robots.txt", `User-agent: *\nAllow: /\n\nSitemap: ${config.site}/sitemap.xml\n`);

  // Blocos da home, entre os marcadores
  const tech = await technologies();
  await write(TECH_SPRITE, tech.sprite);
  for (const l of ["pt", "en"]) {
    const file = T[l].file;
    const html = await readFile(join(ROOT, file), "utf8");
    const eol = html.includes("\r\n") ? "\r\n" : "\n";
    const blocks = {
      projetos: `${projects.filter((p) => p.destaque && p.capa).map((p) => `${feature(p, l)}\n`).join("")}${sectionRows(sections, l)}\n<p class="project-sections-all"><a href="${href("projetos", l)}">${T[l].seeAll} →</a></p>`,
      tecnologias: tech.html(l),
    };
    let next = html;
    for (const [name, block] of Object.entries(blocks)) {
      const re = new RegExp(`(<!-- ${name}:inicio -->)[\\s\\S]*?(<!-- ${name}:fim -->)`);
      if (!re.test(next)) throw new Error(`${file}: marcadores <!-- ${name}:inicio/fim --> não encontrados`);
      next = next.replace(re, (_, a, b) => `${a}${eol}${block.replace(/\n/g, eol)}${eol}${b}`);
    }
    await write(file, next);
  }

  for (const [file, content] of pages) await write(file, content);
  // Remove apenas páginas que um build anterior gerou e que não existem mais
  for (const file of await readJson(MANIFEST, [])) {
    if (pages.has(file)) continue;
    await rm(join(ROOT, file), { force: true });
    await rmdir(dirname(join(ROOT, file))).catch(() => {});
  }
  await write(MANIFEST, `${JSON.stringify([...pages.keys()].sort(), null, 2)}\n`);

  console.log(`${sections.length} seções, ${projects.length} projetos, ${pages.size} arquivos gerados.`);
  if (warnings.length) console.log(`\nAvisos:\n  - ${warnings.join("\n  - ")}`);
}

main().catch((e) => { console.error(`Erro no build: ${e.message}`); process.exit(1); });
