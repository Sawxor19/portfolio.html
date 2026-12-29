/*
 * Gera os currículos em PDF (português e inglês): npm run build:curriculo
 * Edite os textos em CV e rode de novo.
 */
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import puppeteer from "puppeteer";

const OUT = join(dirname(fileURLToPath(import.meta.url)), "..", "assets", "curriculo");
const LINKS = [["hictorvugo.com.br", "https://hictorvugo.com.br"], ["github.com/Sawxor19", "https://github.com/Sawxor19"], ["LinkedIn", "https://www.linkedin.com/in/victor-hugo-sanches-4a6716290/"]];

const CV = {
  pt: {
    lang: "pt-BR", file: "curriculo-victor-hugo-sanches.pdf", doc: "Currículo de Victor Hugo Sanches",
    title: "Desenvolvedor Full-Stack | Dados, Automação e IA", place: "Santos, SP | Remoto ou híbrido",
    heads: ["Resumo", "Competências", "Projetos", "Experiência", "Formação", "Certificações", "Idiomas"],
    summary: "Desenvolvedor Full-Stack formado em Ciência de Dados, com experiência prática na criação de sistemas web, automações e análises de dados. Desenvolvi o sistema interno da Mosquiteira.com, onde também atuo como Gestor Operacional: levanto os requisitos com a operação e transformo rotinas manuais em software. Uso ferramentas de IA no desenvolvimento.",
    skills: [
      ["Linguagens", "TypeScript, JavaScript, Python, SQL, HTML, CSS"],
      ["Front-end", "React, Next.js, Vite, React Router, Tailwind CSS"],
      ["Back-end", "Node.js, Express, NestJS, APIs REST, webhooks, Zod"],
      ["Dados", "PostgreSQL, SQLite, Supabase, Pandas, NumPy, Matplotlib, scikit-learn, Jupyter, Excel"],
      ["Inteligência artificial", "Claude, ChatGPT/Codex, DeepSeek e Kimi"],
      ["Segurança", "JWT, RBAC, Row Level Security, HMAC, scrypt, Helmet, CORS, rate limiting"],
      ["Infraestrutura e CI/CD", "Linux, Oracle Cloud, Docker, Nginx, GitHub Actions, Vercel, logs e métricas"],
      ["Testes", "Playwright, Jest, Vitest, ESLint"],
    ],
    projects: [
      ["Sistema Mosquiteira.com", "Em uso", "Sistema de gestão que leva cada cliente do primeiro contato ao pagamento. Reduziu o trabalho manual de 4 a 5 horas para cerca de 30 minutos por cliente (estimativa), com cálculo de preço, orçamento, pedido de produção e recibo automáticos, além do primeiro atendimento com a IA da Meta. API REST com autenticação, geração de PDFs, mapas e publicação na Oracle Cloud.", "React, Vite, Node.js, Express, SQLite, Google Maps, PDFKit"],
      ["E-Clinic", "Projeto próprio, desativado", "Plataforma SaaS para clínicas odontológicas, com agenda, prontuário, financeiro, controle de acesso por perfil e assinaturas.", "Next.js, TypeScript, Supabase, PostgreSQL, Stripe, Twilio"],
      ["Renúncias Fiscais de Santos", "Análise de dados", "Tratamento e análise de dados públicos, com painel sobre a distribuição das renúncias fiscais.", "Python, Pandas, Jupyter, Chart.js"],
    ],
    jobs: [
      ["Mosquiteira.com", "Gestor Operacional e Desenvolvedor Full-Stack", "Set/2024 – Atual", ["Desenvolvimento do sistema interno, do levantamento de requisitos à publicação, para reduzir controles manuais e planilhas.", "Gestão das rotinas de atendimento, produção, instalação e administração.", "Priorização de demandas, resolução de gargalos e melhoria contínua dos processos."]],
      ["Mosquiteira.com", "Operador de Produção, Instalador e Representante de Vendas", "Set/2020 – Set/2024", ["Fabricação e instalação sob medida, atendimento, orçamentos e negociação, do primeiro contato ao pós-venda."]],
      ["Solução Ferragens", "Balconista", "Jan/2017 – Set/2020", ["Atendimento, vendas, orçamentos, controle de estoque e apoio administrativo."]],
    ],
    education: ["Curso Superior de Tecnologia em Ciência de Dados", "Universidade Santa Cecília (Unisanta)", "Concluído em dez/2026"],
    certs: ["Ciência de Dados e Inteligência Artificial Aplicada, Unisanta (720 horas)", "Gestão de Sistemas e Desenvolvimento de Software, Unisanta (540 horas)", "Imersão Dev, Alura + Google", "Jornada Python, Hashtag Treinamentos", "Learn JavaScript: Fundamentals, Codecademy"],
    languages: "Português nativo. Inglês avançado.",
  },
  en: {
    lang: "en", file: "victor-hugo-sanches-resume-en.pdf", doc: "Victor Hugo Sanches Resume",
    title: "Full-Stack Developer | Data, Automation, and AI", place: "Santos, SP, Brazil | Remote or hybrid",
    heads: ["Summary", "Skills", "Projects", "Experience", "Education", "Certifications", "Languages"],
    summary: "Full-Stack Developer with a degree in Data Science and hands-on experience building web systems, automations, and data analyses. I developed the internal system at Mosquiteira.com, where I also work as Operations Manager: I gather requirements from the team and turn manual routines into software. I use AI tools in my development work.",
    skills: [
      ["Languages", "TypeScript, JavaScript, Python, SQL, HTML, CSS"],
      ["Front-end", "React, Next.js, Vite, React Router, Tailwind CSS"],
      ["Back-end", "Node.js, Express, NestJS, REST APIs, webhooks, Zod"],
      ["Data", "PostgreSQL, SQLite, Supabase, Pandas, NumPy, Matplotlib, scikit-learn, Jupyter, Excel"],
      ["Artificial intelligence", "Claude, ChatGPT/Codex, DeepSeek, and Kimi"],
      ["Security", "JWT, RBAC, Row Level Security, HMAC, scrypt, Helmet, CORS, rate limiting"],
      ["Infrastructure and CI/CD", "Linux, Oracle Cloud, Docker, Nginx, GitHub Actions, Vercel, logs, metrics"],
      ["Testing", "Playwright, Jest, Vitest, ESLint"],
    ],
    projects: [
      ["Mosquiteira.com Management System", "In use", "Takes each customer from first contact to payment. Cut manual work from 4–5 hours to about 30 minutes per customer (estimate), with automatic pricing, quotes, production orders, and receipts, plus Meta's AI for first contact. Authenticated REST API on Oracle Cloud.", "React, Vite, Node.js, Express, SQLite, Google Maps, PDFKit"],
      ["E-Clinic", "Personal project, discontinued", "SaaS platform for dental clinics, with scheduling, patient records, finance, role-based access, and subscriptions.", "Next.js, TypeScript, Supabase, PostgreSQL, Stripe, Twilio"],
      ["Tax Incentives in Santos", "Data analysis", "Processing and analysis of public data, with a dashboard on how tax incentives are distributed.", "Python, Pandas, Jupyter, Chart.js"],
    ],
    jobs: [
      ["Mosquiteira.com", "Operations Manager and Full-Stack Developer", "Sep 2024 – Present", ["Develop the internal system, from requirements gathering to deployment, to reduce manual controls and spreadsheets.", "Manage customer service, production, installation, and administrative routines.", "Prioritize requests, resolve bottlenecks, and continuously improve processes."]],
      ["Mosquiteira.com", "Production Operator, Installer, and Sales Representative", "Sep 2020 – Sep 2024", ["Custom manufacturing and installation, customer service, quotes, and negotiation, from first contact to after-sales."]],
      ["Solução Ferragens", "Sales Associate", "Jan 2017 – Sep 2020", ["Customer service, sales, quotes, inventory control, and administrative support."]],
    ],
    education: ["Technology Degree in Data Science (Brazilian “Tecnólogo” higher-education degree)", "Santa Cecília University (Unisanta)", "Completed Dec 2026"],
    certs: ["Applied Data Science and Artificial Intelligence, Unisanta (720 hours)", "Systems Management and Software Development, Unisanta (540 hours)", "Dev Immersion, Alura + Google", "Python Journey, Hashtag Treinamentos", "Learn JavaScript: Fundamentals, Codecademy"],
    languages: "Native Portuguese. Advanced English.",
  },
};

const row = (left, right) => `<div class="row"><h3>${left}</h3><span>${right}</span></div>`;
const html = (c) => {
  const s = (i, body) => `<section><h2>${c.heads[i]}</h2><div>${body}</div></section>`;
  return `<!DOCTYPE html><html lang="${c.lang}"><head><meta charset="UTF-8"><title>${c.doc}</title>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=Inter+Tight:wght@500&display=swap" rel="stylesheet">
<style>
@page { size: A4; margin: 9mm 14mm; }
* { box-sizing: border-box; margin: 0; padding: 0; }
body { color: #101315; font: 400 8.8pt/1.4 "Inter", Arial, sans-serif; }
a { color: inherit; text-decoration: none; }
h1 { font: 500 25pt/1 "Inter Tight", "Inter", sans-serif; letter-spacing: -0.015em; }
.title { margin-top: 5pt; color: #a94f27; font-size: 11.5pt; font-weight: 500; }
.contact { margin-top: 5pt; color: #5f6163; font-size: 8.6pt; }
section { display: grid; grid-template-columns: 25mm 1fr; gap: 5mm; margin-top: 7.5pt; padding-top: 6.5pt; border-top: 0.6pt solid #cfcdc8; }
h2 { font-size: 8.8pt; font-weight: 600; }
h3 { font-size: 9.2pt; font-weight: 600; }
.item { break-inside: avoid; } .item + .item { margin-top: 5.5pt; }
.row { display: flex; justify-content: space-between; gap: 12pt; } .row span, .sub { color: #5f6163; } .row span { white-space: nowrap; }
ul { padding-left: 11pt; } li::marker { color: #a94f27; }
.skill b { font-weight: 600; }
</style></head><body>
<header><h1>Victor Hugo Sanches</h1><p class="title">${c.title}</p>
<p class="contact">${c.place} | (13) 99666-7776 | <a href="mailto:sawxor@icloud.com">sawxor@icloud.com</a><br>${LINKS.map(([t, u]) => `<a href="${u}">${t}</a>`).join(" | ")}</p></header>
${s(0, `<p>${c.summary}</p>`)}
${s(1, c.skills.map(([k, v]) => `<p class="skill"><b>${k}:</b> ${v}</p>`).join(""))}
${s(3, c.jobs.map(([co, role, when, items]) => `<div class="item">${row(role, when)}<p class="sub">${co}</p><ul>${items.map((i) => `<li>${i}</li>`).join("")}</ul></div>`).join(""))}
${s(2, c.projects.map(([n, st, d, t]) => `<div class="item">${row(n, st)}<p>${d}</p><p class="sub">${t}</p></div>`).join(""))}
${s(4, `<div class="item">${row(c.education[0], c.education[2])}<p class="sub">${c.education[1]}</p></div>`)}
${s(5, `<ul>${c.certs.map((i) => `<li>${i}</li>`).join("")}</ul>`)}
${s(6, `<p>${c.languages}</p>`)}
</body></html>`;
};

const browser = await puppeteer.launch();
try {
  for (const c of Object.values(CV)) {
    const page = await browser.newPage();
    await page.setContent(html(c), { waitUntil: "load" });
    await page.evaluate(() => document.fonts.ready.then(() => true));
    await page.pdf({ path: join(OUT, c.file), preferCSSPageSize: true, printBackground: true });
    console.log(`Currículo salvo: ${c.file}`);
  }
} finally {
  await browser.close();
}
