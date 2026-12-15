# Shared page chrome and the blog

The site is static HTML with no build step, so the nav and footer used to be
hand-copied into every page — which is how they drifted. A partial find-and-replace
left `xentoscribe/` with a broken navbar and skipped `xentovox/` entirely; the footer
reached seven variants across 19 pages, two of which had no link to the Privacy
Policy, Terms or DPA at all.

Now there is one source of truth for the chrome, and one for each blog post. Edit
these files, never the `<nav>`, `<footer>` or post body inside a page:

| File | What it holds |
|---|---|
| `chrome.config.json` | Site URL, links, the Solutions dropdown, footer columns, the page list, per-page sub-navs |
| `nav.html` | Global navbar (desktop + JS-free `<details>` mobile menu) |
| `subnav.html` | Slim per-product bar rendered under the navbar |
| `footer.html` | Site footer |
| `chrome.css` | `.nav-blur`, `.cta-primary`, mobile-menu, sub-nav and footer rules |
| `blog-post.html` | Blog post page template |
| `seo.config.json` | Company facts for JSON-LD, each indexable page's breadcrumb name, type and llms.txt section |
| `../content/blog/*.md` | One file per post: front matter + markdown body |

## Regenerating

```sh
npm ci                               # once: pinned Tailwind 3.4 build tooling (devDependencies)
node tools/build-chrome.mjs          # write nav + footer into every page
node tools/build-blog.mjs            # write post pages and /blog/
node tools/build-seo.mjs             # JSON-LD + canonical in every page, sitemap.xml, llms.txt
node tools/build-css.mjs             # compile Tailwind CSS for every page's classes
node tools/build-chrome.mjs --check  # exit 1 if any page is stale (runs in CI)
node tools/build-blog.mjs --check    # exit 1 if any blog output is stale (runs in CI)
node tools/build-seo.mjs --check     # exit 1 if any seo output is stale (runs in CI)
node tools/build-css.mjs --check     # exit 1 if a class has no compiled CSS (runs in CI)
```

Run them in that order (`npm run build` does). Tailwind is compiled ahead of time
(no Play CDN): a page links `/assets/css/tw-<hash>.css` under a `tailwind:<config>`
marker at the end of `<head>`, and the theme lives in `tools/tailwind/<config>.config.cjs`
(brand palette merged in by `tools/tailwind/brand.cjs`). **Any edit that adds a
Tailwind class to a page needs `node tools/build-css.mjs`**, or the class renders
unstyled; CI refuses to deploy until it has been run.

`build-blog.mjs` imports the rendering half of `build-chrome.mjs`, so a post it
creates already has the current nav and footer in it. Running either script alone
leaves the site consistent.

They only rewrite the regions between their markers — `nav:start`/`nav:end`,
`footer:start`/`footer:end`, `chrome:start`/`chrome:end`, `posts:start`/`posts:end`,
`seo:start`/`seo:end` (plus the `has-subnav` class on `<body>`). Everything else is untouched, so pages
stay fully self-contained and GitHub Pages still deploys the repo as-is.

## Adding a page or a product

- **New page** — paste the three marker pairs where the nav, footer and CSS belong,
  plus the two-line `tailwind:site` block (copy it from any page) as the last thing in
  `<head>`, add the path to `pages` in `chrome.config.json` and a `name` for it in
  `seo.config.json` (`build-seo.mjs` refuses an indexable page without one), run the
  scripts. Every page in `chrome.config.json` is indexable and goes into
  `sitemap.xml` and `llms.txt`; a page that must stay out of search (business cards,
  print sheets) carries `noindex` and stays out of `chrome.config.json`.
- **New product** — add an entry to `solutions`. It appears in the nav dropdown *and*
  the footer's Solutions column on every page at once. `group` (`Products` /
  `By Industry`) prints a heading whenever it changes, so keep entries of the same
  group adjacent.
- **Per-product sub-nav** — add a `subnav` block to that page's entry. Only link to
  anchors that actually exist on the page; the old navbars accumulated dead ones
  (`#outcomes`, `#compliance`, `#demo`, and the footer's `/#about`).

Page-local section links belong in the sub-nav, not the footer — the footer is
identical everywhere by design.

## Writing a blog post

Create `content/blog/<slug>.md`. The slug becomes the URL: `/blog/<slug>/`.

```markdown
---
title: The headline, used in the tab, the card and the JSON-LD
description: One or two sentences. Shown under the h1, on the card, and as the meta description.
date: 2026-08-09
tags: [Document Intelligence, Evaluation]
highlight: a phrase from the title to render in the highlight colour
ctaTitle: Optional — overrides the default closing CTA
ctaText: Optional
ctaLabel: Optional
ctaHref: Optional
---

Body in markdown.
```

`title`, `description` and `date` are required; everything else is optional.
`draft: true` keeps a post out of the build entirely — that is the switch for
staging a release rather than publishing everything at once.

Then run `node tools/build-blog.mjs` (and `node tools/build-css.mjs` if the post uses a
Tailwind class no other page does). It writes the post page, rebuilds the card
grid and tag filter on `/blog/`, and picks the three
related posts at the foot of each page by shared tags. Blog pages do not need an
entry in `chrome.config.json` — `build-chrome.mjs` discovers them on disk. Then
run `node tools/build-seo.mjs`, which adds the post to `sitemap.xml` and `llms.txt`.

**Keep tags to the established vocabulary.** The filter chips on `/blog/` are
generated from them, so a one-off tag becomes a chip matching a single post.

**Markdown support** is deliberately small: `##`–`####` headings, paragraphs,
bullet and numbered lists, blockquotes, tables, `---` rules, fenced code, and
inline `**bold**`, `*italic*`, `` `code` `` and `[links](/url)`. Any block starting
with `<` passes through as raw HTML, which is how a post can carry a custom
component without leaving the pipeline.

**`custom: true`** marks a post as hand-built HTML. It is still indexed, related,
sitemapped and given the shared chrome, but `build-blog.mjs` will not overwrite its
page. `vision-agents-for-land-records` uses this: it carries ~190 lines of its own
CSS, a custom hero and scroll animations, and folding it into the template would
destroy the design. Set `readTime` by hand on these, since there is no body to
count.
