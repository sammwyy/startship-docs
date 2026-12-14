import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import GithubSlugger from 'github-slugger';
import hljs from 'highlight.js/lib/common';
import MarkdownIt from 'markdown-it';
import { parse } from 'yaml';
import { loadBrand } from './brand.mjs';
import { renderPage } from './layout.mjs';

export const root = fileURLToPath(new URL('../', import.meta.url));
export const site = 'https://docs.startship.sh';
const landing = 'https://startship.sh';
export const sections = {
  start: 'Get started', concepts: 'Concepts', guides: 'Guides', cli: 'CLI',
  api: 'API & automation', reference: 'Reference', development: 'Development',
};

const md = new MarkdownIt({
  highlight(code, language) {
    return hljs.getLanguage(language) ? hljs.highlight(code, { language, ignoreIllegals: true }).value : '';
  },
});
md.renderer.rules.image = (tokens, idx, options, env, renderer) => {
  tokens[idx].attrSet('loading', 'lazy');
  tokens[idx].attrSet('decoding', 'async');
  tokens[idx].attrSet('alt', renderer.renderInlineAsText(tokens[idx].children, options, env));
  return renderer.renderToken(tokens, idx, options);
};

function files(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
    const path = join(dir, entry.name);
    return entry.isDirectory() ? files(path) : [path];
  });
}

function inlineText(token) {
  return token.children.map(child => child.type === 'image' ? inlineText(child) : child.content).join('');
}

export function parsePage(source, filename) {
  const match = /^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/.exec(source);
  if (!match) throw new Error(`${filename}: missing front matter`);
  const { title, description, order } = parse(match[1]) ?? {};
  if (typeof title !== 'string' || !title.trim() || typeof description !== 'string' || !description.trim() || !Number.isFinite(order)) {
    throw new Error(`${filename}: expected a title, description, and numeric order`);
  }
  if (!/^(?:[a-z0-9]+(?:-[a-z0-9]+)*\/)*[a-z0-9]+(?:-[a-z0-9]+)*\.md$/.test(filename)) {
    throw new Error(`${filename}: expected lowercase, hyphenated path components`);
  }
  const group = filename === 'index.md' ? '' : filename.split('/')[0];
  if (group && !Object.hasOwn(sections, group)) throw new Error(`${filename}: unknown section`);
  const route = filename === 'index.md' ? '/' : `/${filename.slice(0, -3)}/`;
  const body = match[2].trim();
  const tokens = md.parse(body, {});
  const slugger = new GithubSlugger();
  const headings = [];
  const links = [];
  for (const [index, token] of tokens.entries()) {
    if (token.type === 'heading_open') {
      const level = Number(token.tag.slice(1));
      if (level === 1) throw new Error(`${filename}: use front matter for the page title and start headings at H2`);
      const label = inlineText(tokens[index + 1]);
      const id = slugger.slug(label || 'section');
      token.attrSet('id', id);
      headings.push({ id, label, level });
    }
    for (const child of token.children ?? []) {
      if (child.type === 'link_open' || child.type === 'image') {
        links.push({ token: child, attr: child.type === 'image' ? 'src' : 'href' });
      }
    }
  }
  return { title, description, order, filename, route, group, body, tokens, headings, links, backlinks: [] };
}

export function connectPages(pages, publicDir) {
  const byRoute = new Map(pages.map(page => [page.route, page]));
  const broken = [];
  for (const page of pages) {
    for (const { token, attr } of page.links) {
      const href = token.attrGet(attr);
      const url = new URL(href, `${site}${page.route}`);
      if (url.origin !== site) continue;
      const path = decodeURIComponent(url.pathname);
      const fragment = decodeURIComponent(url.hash.slice(1));
      const target = byRoute.get(path) ?? byRoute.get(`${path}/`);
      if (target && (!fragment || target.headings.some(heading => heading.id === fragment))) {
        token.attrSet(attr, `${target.route}${url.search}${url.hash}`);
        if (target !== page && !target.backlinks.includes(page)) target.backlinks.push(page);
      } else {
        const asset = resolve(publicDir, `.${path}`);
        if (!target && asset.startsWith(`${resolve(publicDir)}${sep}`) && existsSync(asset) && statSync(asset).isFile()) {
          token.attrSet(attr, `${url.pathname}${url.search}${url.hash}`);
        } else {
          broken.push(`${page.filename}: ${href}`);
        }
      }
    }
  }
  if (broken.length) throw new Error(`Broken internal links:\n${broken.join('\n')}`);
}

function renderContent(page) {
  const tokens = page.tokens;
  const headingClose = md.renderer.rules.heading_close;
  md.renderer.rules.heading_close = (tokens, idx, options, env, renderer) => {
    const id = tokens[idx - 2].attrGet('id');
    return ` <a class="heading-anchor" href="#${md.utils.escapeHtml(id)}" aria-label="Link to this section">#</a>` +
      renderer.renderToken(tokens, idx, options);
  };
  try {
    return md.renderer.render(tokens, md.options, {});
  } finally {
    md.renderer.rules.heading_close = headingClose;
  }
}

export async function build({ input = root, output = join(root, 'dist'), brandingUrl } = {}) {
  const content = join(input, 'content');
  const publicDir = join(input, 'public');
  const pages = files(content).filter(path => path.endsWith('.md')).map(path =>
    parsePage(readFileSync(path, 'utf8'), relative(content, path).split(sep).join('/')),
  );
  const groups = ['', ...Object.keys(sections)];
  pages.sort((a, b) => groups.indexOf(a.group) - groups.indexOf(b.group) || a.order - b.order || a.route.localeCompare(b.route));
  if (pages[0]?.route !== '/') throw new Error('Missing content/index.md');
  connectPages(pages, publicDir);

  const brand = await loadBrand(brandingUrl);
  rmSync(output, { recursive: true, force: true });
  cpSync(publicDir, output, { recursive: true });
  const emit = (path, body) => {
    const target = join(output, path);
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, body);
  };
  for (const [file, body] of Object.entries(brand)) emit(`brand/${file}`, body);
  const raw = page => `${page.route}index.md`;
  const llmLink = page => `- [${page.title}](${site}${raw(page)}): ${page.description}`;
  for (const page of pages) {
    emit(`${page.route}index.html`, renderPage(page, pages, renderContent(page), { site, landing, sections }));
    emit(raw(page), `# ${page.title}\n\n${page.body}\n`);
  }
  emit('404.html', renderPage(null, pages, '', { site, landing, sections }));
  emit('search.json', JSON.stringify(pages.map(({ title, description, route, headings, body }) => ({
    title, description, route, headings, body,
  }))));
  emit('CNAME', 'docs.startship.sh\n');
  emit('robots.txt', `User-agent: *\nAllow: /\n\nSitemap: ${site}/sitemap.xml\n`);
  emit('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${pages.map(page => `  <url><loc>${site}${page.route}</loc></url>`).join('\n')}\n</urlset>\n`);
  const llmSections = groups.flatMap(group => {
    const links = pages.filter(page => page.group === group).map(llmLink);
    return links.length ? [`## ${sections[group] ?? 'Overview'}\n\n${links.join('\n')}`] : [];
  });
  llmSections.push(`## Other resources\n\n- [Complete documentation](${site}/llms-full.txt): Every documentation page in one Markdown file.\n- [Startship website](${landing}): Product overview and links to get started.`);
  emit('llms.txt', `# Startship\n\n> ${pages[0].description}\n\n${llmSections.join('\n\n')}\n`);
  emit('llms-full.txt', `${pages.map(page => `# ${page.title}\n\nSource: ${site}${page.route}\n\n${page.body}`).join('\n\n---\n\n')}\n`);
  console.log(`Built ${pages.length} documentation pages; all internal links checked.`);
  return pages.length;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await build();
