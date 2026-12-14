const repo = 'https://github.com/sammwyy/startship';
const docs = 'https://github.com/sammwyy/startship-docs';
const icons = {
  search: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 4 4"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.4 1.4m11.2 11.2L19 19M5 19l1.4-1.4M17.6 6.4 19 5"/>',
  moon: '<path d="M20.9 13.3A9 9 0 0 1 10.7 3.1 9 9 0 1 0 20.9 13.3Z"/>',
  menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
  star: '<path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-3-5.6 3 1.1-6.2L3 9.6l6.2-.9Z"/>',
  arrow: '<path d="M4 12h15m-6-6 6 6-6 6"/>',
  external: '<path d="M7 17 17 7M7 7h10v10"/>',
  book: '<path d="M12 6c-3-2-6-2-9-1v14c3-1 6-1 9 1 3-2 6-2 9-1V5c-3-1-6-1-9 1Zm0 0v14"/>',
  terminal: '<path d="m4 7 5 5-5 5m8 0h8"/>',
  layers: '<path d="m12 3 9 5-9 5-9-5 9-5Zm-9 9 9 5 9-5M3 16l9 5 9-5"/>',
};
const icon = name => `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name]}</svg>`;
const escape = value => value.replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
const pageLink = (page, current) => `<a href="${page.route}"${page === current ? ' aria-current="page"' : ''}>${escape(page.title)}</a>`;

function sidebar(page, pages, sections) {
  return `<nav id="sidebar" class="sidebar" aria-label="Documentation">
    <div class="sidebar-label">${icon('book')} Documentation</div>
    <div class="overview"><a href="/"${page?.route === '/' ? ' aria-current="page"' : ''}>Overview</a></div>
    ${Object.entries(sections).map(([id, name]) => {
      const group = pages.filter(other => other.group === id);
      return group.length ? `<div class="sidebar-group"><h2>${escape(name)}</h2>${group.map(other => pageLink(other, page)).join('')}</div>` : '';
    }).join('')}
  </nav>`;
}

function home(page) {
  const cards = [
    ['terminal', '01 / SET UP', 'Install Startship', 'Choose systemd, Docker Compose, or a source build.', '/start/installation/'],
    ['arrow', '02 / SHIP', 'Deploy a project', 'Deploy from Git or ZIP and connect a domain.', '/start/first-deployment/'],
    ['layers', '03 / EXPLORE', 'Platform overview', 'Understand workspaces, releases, and the application router.', '/concepts/platform/'],
  ];
  return `<section class="hero">
    <div class="eyebrow">SELF-HOSTED DEPLOYMENT</div>
    <h1>${escape(page.title)}</h1>
    <p>${escape(page.description)}</p>
    <a class="button-primary" href="/start/installation/">Get started ${icon('arrow')}</a>
  </section>
  <div class="quick-grid">${cards.map(([symbol, label, title, desc, url]) => `<a class="quick-card" href="${url}">
    <div class="quick-top"><span class="quick-icon">${icon(symbol)}</span><span class="quick-label">${label}</span></div>
    <strong>${title} ${icon('arrow')}</strong><span>${desc}</span>
  </a>`).join('')}</div>`;
}

function pagination(page, pages) {
  const at = pages.indexOf(page);
  return `<nav class="pagination" aria-label="More documentation">${[
    ['Previous', pages[at - 1]], ['Next', pages[at + 1]],
  ].map(([label, target]) => target ? `<a href="${target.route}"><span>${label}</span><strong>${escape(target.title)} ${icon('arrow')}</strong></a>` : '<span></span>').join('')}</nav>`;
}

function rail(page) {
  if (!page) return '';
  return `<aside class="rail">
    ${page.headings.length ? `<nav aria-label="On this page" class="toc"><h2>On this page</h2>
      ${page.headings.map(({ id, label, level }) => `<a data-level="${level}" href="#${escape(id)}">${escape(label)}</a>`).join('')}
    </nav>` : ''}
    <div class="rail-links">
      <a href="${docs}/edit/main/content/${page.filename}">Edit on GitHub ${icon('external')}</a>
      <a href="${page.route}index.md">View raw Markdown ${icon('external')}</a>
    </div>
  </aside>`;
}

export function renderPage(page, pages, html, { site, landing, sections }) {
  const title = page ? page.route === '/' ? page.title : `${page.title} · Startship Docs` : 'Page not found · Startship Docs';
  const description = page?.description ?? 'This page could not be found in the Startship documentation.';
  const url = page ? `${site}${page.route}` : '';
  const structured = page && JSON.stringify({
    '@context': 'https://schema.org',
    '@graph': [{
      '@type': page.route === '/' ? 'WebSite' : 'TechArticle',
      name: page.title, description, url, inLanguage: 'en',
      ...(page.route === '/' ? {} : { headline: page.title, mainEntityOfPage: url, author: { '@type': 'Person', name: 'Sammwy', url: 'https://github.com/sammwyy' } }),
    }, {
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Documentation', item: site + '/' },
        ...(page.route === '/' ? [] : [{ '@type': 'ListItem', position: 2, name: page.title, item: url }]),
      ],
    }],
  }).replaceAll('<', '\\u003c');
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${escape(title)}</title>
  <meta name="description" content="${escape(description)}">
  <meta name="color-scheme" content="light dark">
  ${page ? `<link rel="canonical" href="${url}">
  <meta property="og:type" content="${page.route === '/' ? 'website' : 'article'}">
  <meta property="og:site_name" content="Startship Docs">
  <meta property="og:title" content="${escape(title)}">
  <meta property="og:description" content="${escape(description)}">
  <meta property="og:url" content="${url}">
  <meta property="og:image" content="${site}/brand/og-image.png">
  <meta property="og:image:alt" content="Startship">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${escape(title)}">
  <meta name="twitter:description" content="${escape(description)}">
  <meta name="twitter:image" content="${site}/brand/og-image.png">
  <script type="application/ld+json">${structured}</script>` : '<meta name="robots" content="noindex">'}
  <link rel="icon" href="/brand/favicon.ico" sizes="48x48">
  <link rel="icon" href="/brand/favicon-16x16.png" type="image/png" sizes="16x16">
  <link rel="icon" href="/brand/favicon-32x32.png" type="image/png" sizes="32x32">
  <link rel="icon" href="/brand/favicon-48x48.png" type="image/png" sizes="48x48">
  <link rel="icon" href="/brand/favicon.svg" type="image/svg+xml" sizes="any">
  <link rel="apple-touch-icon" href="/brand/apple-touch-icon.png">
  <link rel="manifest" href="/brand/site.webmanifest">
  <meta name="theme-color" content="#0D1112">
  <link rel="stylesheet" href="/brand/tokens.css">
  <link rel="stylesheet" href="/assets/site.css">
  <script>try{const theme=localStorage.getItem('startship-docs-theme');if(theme==='light'||theme==='dark')document.documentElement.dataset.theme=theme}catch{}</script>
  <script type="module" src="/assets/site.js"></script>
</head>
<body>
  <a class="skip-link" href="#main">Skip to content</a>
  <header class="top">
    <div class="top-inner">
      <button class="icon-button menu-button" type="button" aria-controls="sidebar" aria-expanded="false" aria-label="Toggle documentation menu" hidden>${icon('menu')}</button>
      <a class="brand" href="/" aria-label="Startship Docs home"><span class="brand-logo" aria-hidden="true"></span><span class="brand-divider"></span><span class="brand-docs">Docs</span></a>
      <button id="search-button" class="search-button" type="button" aria-haspopup="dialog" aria-label="Search documentation" hidden>${icon('search')}<span>Search documentation</span><kbd>Ctrl K</kbd></button>
      <nav class="top-links" aria-label="Project">
        <a class="website-link" href="${landing}">Website ${icon('external')}</a>
        <a class="stars" href="${repo}" aria-label="Startship on GitHub">${icon('star')} <span>GitHub</span><span id="star-count" hidden></span></a>
        <button class="icon-button theme-button" type="button" aria-label="Toggle dark theme" aria-pressed="false" hidden>${icon('sun')}${icon('moon')}</button>
      </nav>
    </div>
  </header>
  <div class="shell">
    ${sidebar(page, pages, sections)}
    <main id="main" tabindex="-1">
      ${page ? `<article>
        ${page.route === '/' ? home(page) : `<header class="article-header"><div class="breadcrumb"><a href="/">Docs</a><span>/</span>${escape(sections[page.group])}</div><h1>${escape(page.title)}</h1><p>${escape(description)}</p></header>`}
        ${rail(page)}
        <div class="prose">${html}</div>
        <section class="backlinks"><h2>Linked from</h2>
          ${page.backlinks.length ? `<ul>${pages.filter(other => page.backlinks.includes(other)).map(other => `<li>${pageLink(other)}</li>`).join('')}</ul>` : '<p>No other documentation pages link here yet.</p>'}
        </section>
        ${pagination(page, pages)}
      </article>` : '<div class="article-header"><div class="eyebrow">404</div><h1>Page not found</h1><p>This page may have moved or the address may be incorrect.</p><a class="button-primary" href="/">Back to documentation</a></div>'}
      <footer class="footer">
        <div><img width="24" height="24" src="/brand/mark-brand.svg" alt=""> <strong>Startship</strong> <span>Self-hosted deployment.</span></div>
        <nav aria-label="More about Startship"><a href="${landing}">Website</a><a href="${repo}">GitHub</a><a href="https://github.com/sponsors/sammwyy">Sponsor</a><a href="/llms.txt">LLM index</a></nav>
        <p>Developed by <a href="https://github.com/sammwyy">Sammwy</a> · <a href="https://github.com/startship-sh">Startship organization</a></p>
      </footer>
    </main>
  </div>
  <dialog id="search" aria-labelledby="search-title">
    <form class="search-form"><label for="query" id="search-title" class="visually-hidden">Search documentation</label>${icon('search')}<input id="query" type="search" placeholder="Search documentation…" autocomplete="off" autofocus><button type="button" aria-label="Close search">Esc</button></form>
    <p id="search-status" role="status">Type to find a page or section.</p><ul id="search-results"></ul>
  </dialog>
</body>
</html>\n`;
}
