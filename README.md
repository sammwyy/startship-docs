# Startship Docs

English documentation and a Markdown-to-static-HTML builder for [docs.startship.sh](https://docs.startship.sh). For the product, see [startship.sh](https://startship.sh) and [sammwyy/startship](https://github.com/sammwyy/startship).

This site documents [Startship v0.24.0](https://github.com/sammwyy/startship/releases/tag/v0.24.0). To run Startship itself, start with the [installation guide](https://docs.startship.sh/start/installation/). The Linux installer and Docker Compose both provision a private PostgreSQL database for the control plane.

To connect an MCP client to your instance, see [Access tokens and MCP](https://docs.startship.sh/api/mcp/). The documentation site also publishes a [sitemap](https://docs.startship.sh/sitemap.xml), an [LLM index](https://docs.startship.sh/llms.txt), and the [complete docs as Markdown](https://docs.startship.sh/llms-full.txt).

## Build and preview

Use Node.js 22 or later:

```sh
npm ci
npm test
npm run build
npm run dev
```

The build writes the complete static site to `dist/`. The dev command builds, serves it at `http://127.0.0.1:4173`, and rebuilds when `content/` or `public/` changes. Set `PORT` to choose a different preview port.

Each build fetches one snapshot of [Startship branding](https://github.com/sammwyy/startship-branding) from `main` and copies the assets it uses to `dist/brand/`. Set `STARTSHIP_BRANDING_URL` to test a different tarball URL. If the download, extraction (using `tar`), or asset lookup fails, the build logs a warning and uses the approved kit bundled under `brand/`. Visitors load those assets from the docs site, not GitHub.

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

The guides are adapted from [Startship](https://github.com/sammwyy/startship/tree/v0.24.0). Verify examples against the upstream release when updating the guides. See [LICENSE](LICENSE).

## Deploy

The [Docs workflow](.github/workflows/docs.yml) tests and builds pull requests and attempts to publish `dist/` through GitHub Pages on pushes to `main`. The public documentation address is [docs.startship.sh](https://docs.startship.sh); serve the contents of `dist/` at that address. The build emits a matching `CNAME` for GitHub Pages.
