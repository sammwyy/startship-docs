const theme = document.querySelector('.theme-button');
const preference = matchMedia('(prefers-color-scheme: dark)');
const dark = () => (document.documentElement.dataset.theme ?? (preference.matches ? 'dark' : 'light')) === 'dark';
const updateTheme = () => theme.setAttribute('aria-pressed', String(dark()));
theme.hidden = false;
updateTheme();
preference.addEventListener('change', updateTheme);
theme.addEventListener('click', () => {
  const next = dark() ? 'light' : 'dark';
  document.documentElement.dataset.theme = next;
  try { localStorage.setItem('startship-docs-theme', next); } catch {}
  updateTheme();
});

const menu = document.querySelector('.menu-button');
const navigation = document.querySelector('#sidebar');
menu.hidden = false;
document.documentElement.classList.add('js');
function closeMenu() {
  navigation.classList.remove('is-open');
  menu.setAttribute('aria-expanded', 'false');
}
menu.addEventListener('click', () => {
  menu.setAttribute('aria-expanded', String(navigation.classList.toggle('is-open')));
});
navigation.addEventListener('click', event => {
  if (event.target.closest('a')) closeMenu();
});

const search = document.querySelector('#search');
const searchButton = document.querySelector('#search-button');
const query = document.querySelector('#query');
const status = document.querySelector('#search-status');
const results = document.querySelector('#search-results');
let index, loading;

function searchResults() {
  results.replaceChildren();
  const terms = query.value.toLowerCase().trim().split(/\s+/).filter(Boolean);
  if (!terms.length) {
    status.textContent = 'Type to find a page or section.';
    return;
  }
  if (!index) {
    status.textContent = loading ? 'Loading search index…' : 'Search is temporarily unavailable. Reopen it to retry.';
    return;
  }
  const matches = [];
  for (const page of index) {
    const title = page.title.toLowerCase();
    const summary = page.description.toLowerCase();
    const body = page.body.toLowerCase();
    let score = 0;
    if (terms.every(term => title.includes(term) || summary.includes(term) || body.includes(term))) {
      score = terms.reduce((sum, term) => sum + (title.includes(term) ? 10 : summary.includes(term) ? 5 : 1), 0);
      matches.push({ score, title: page.title, detail: page.description, href: page.route });
    }
    for (const heading of page.headings) {
      if (terms.every(term => heading.label.toLowerCase().includes(term))) {
        matches.push({
          score: terms.length * 8, title: heading.label, detail: page.title,
          href: `${page.route}#${encodeURIComponent(heading.id)}`,
        });
      }
    }
  }
    status.textContent = matches.length ? `${Math.min(12, matches.length)} result${matches.length === 1 ? '' : 's'}` : 'No matching pages or sections.';
  for (const match of matches.sort((a, b) => b.score - a.score).slice(0, 12)) {
    const item = document.createElement('li');
    const link = document.createElement('a');
    const detail = document.createElement('span');
    link.href = match.href;
    link.textContent = match.title;
    detail.textContent = match.detail;
    link.append(detail);
    item.append(link);
    results.append(item);
  }
}

function openSearch() {
  if (search.open) return;
  search.showModal();
  query.focus();
  if (index || loading) return;
  loading = fetch('/search.json').then(response => {
    if (!response.ok) throw new Error('Search index unavailable');
    return response.json();
  }).then(value => {
    index = value;
    searchResults();
  }).catch(() => {
    loading = undefined;
    status.textContent = 'Search is temporarily unavailable. Reopen it to retry.';
  });
}

searchButton.hidden = false;
searchButton.addEventListener('click', openSearch);
query.addEventListener('input', searchResults);
search.querySelector('button').addEventListener('click', () => search.close());
search.querySelector('form').addEventListener('submit', event => {
  event.preventDefault();
  results.querySelector('a')?.click();
});
results.addEventListener('click', event => {
  if (event.target.closest('a')) search.close();
});
document.addEventListener('keydown', event => {
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
    event.preventDefault();
    openSearch();
  } else if (event.key === 'Escape' && !search.open && navigation.classList.contains('is-open')) {
    closeMenu();
    menu.focus();
  }
});

fetch('https://api.github.com/repos/sammwyy/startship', { signal: AbortSignal.timeout(3500) })
  .then(response => response.ok ? response.json() : null)
  .then(repo => {
    if (!Number.isSafeInteger(repo?.stargazers_count)) return;
    const count = document.querySelector('#star-count');
    count.textContent = new Intl.NumberFormat('en', { notation: 'compact' }).format(repo.stargazers_count);
    count.closest('a').setAttribute('aria-label', `Startship on GitHub, ${repo.stargazers_count} stars`);
    count.hidden = false;
  })
  .catch(() => {});
