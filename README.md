# Startship Docs

English documentation and a Markdown-to-static-HTML builder for [docs.startship.sh](https://docs.startship.sh). For the product, see [startship.sh](https://startship.sh) and [sammwyy/startship](https://github.com/sammwyy/startship).

This site documents [Startship v0.24.0](https://github.com/sammwyy/startship/releases/tag/v0.24.0). To run Startship itself, start with the [installation guide](https://docs.startship.sh/start/installation/). The Linux installer and Docker Compose both provision a private PostgreSQL database for the control plane.

## Build and preview

Use Node.js 22 or later:

```sh
npm ci
npm test
npm run build
npm run dev
```

The build writes the complete static site to `dist/`. The dev command builds, serves it at `http://127.0.0.1:4173`, and rebuilds when `content/` or `public/` changes. Set `PORT` to choose a different preview port.

## Write documentation

Add a Markdown file to an existing section in `content/`. For example, `content/guides/my-guide.md` is published at `/guides/my-guide/` and served as raw Markdown at `/guides/my-guide/index.md`.

```markdown
---
title: My guide
description: Explain what a reader can do after following this guide.
order: 130
---

## First step

See [Install Startship](/start/installation/#docker-compose).
```

Use lowercase, hyphenated filenames, start headings at level two, and set `order` to sort pages within a section. Link to page routes (not source filenames) and put images in `public/assets/`. The build checks internal Markdown links, images, and heading fragments, and regenerates the table of contents, backlinks, search index, sitemap, and LLM files. Section names and ordering live in `scripts/build.mjs`.

The guides and brand assets are adapted from [Startship](https://github.com/sammwyy/startship/tree/v0.24.0). Verify examples against the upstream release when updating the guides. See [LICENSE](LICENSE).

## Deploy

The [Docs workflow](.github/workflows/docs.yml) tests and builds pull requests, then publishes `dist/` through GitHub Pages on pushes to `main`. Set **Settings → Pages → Source** to **GitHub Actions**, set **Custom domain** to `docs.startship.sh`, and point the domain's DNS CNAME to `sammwyy.github.io`. Enable **Enforce HTTPS** after GitHub verifies the domain and provisions the certificate. The site build emits a matching `CNAME`.
