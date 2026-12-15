#!/usr/bin/env node
/**
 * Compiles the site's Tailwind CSS ahead of time, one stylesheet per theme config.
 *
 *   node tools/build-css.mjs           write assets/css/tw-<hash>.css and each page's <link>
 *   node tools/build-css.mjs --check   fail (exit 1) if any stylesheet or link is out of sync
 *
 * The pages used to load the Tailwind Play CDN, which compiled every class in the
 * browser (seconds of main-thread work per page view). The CSS is now built here
 * with the same Tailwind version (3.4.17), the same preflight and the same
 * autoprefixer targets the CDN used, so the output is what the CDN produced.
 *
 * Each page names its theme in a marker just before </head>:
 *
 *   <!-- tailwind:site — compiled by tools/build-css.mjs from tools/tailwind/site.config.cjs, do not edit -->
 *   <link rel="stylesheet" href="/assets/css/tw-1a2b3c4d.css">
 *
 * Adding a page is: paste those two lines (any href) and run this script. The
 * script finds every page carrying a marker, compiles each config against exactly
 * the pages that name it (plus local scripts they load, for classes set from JS),
 * and rewrites the href. The file name is a hash of the resolved config, so pages
 * sharing a theme share one cached file. Any class added to a page needs a rebuild,
 * which is what --check in the deploy workflow enforces.
 *
 * Keep the marker at the end of <head>: the CDN appended its <style> there, and
 * the page's own <style> blocks rely on Tailwind's rules (preflight included)
 * coming after them in the cascade.
 *
 * This file imports only node built-ins at the top so tools/build-blog.mjs can use
 * stylesheetHref() without node_modules; the compiler loads lazily.
 */
import { readFileSync, writeFileSync, readdirSync, existsSync, mkdirSync, unlinkSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, posix } from 'node:path';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);

export const CONFIG_DIR = 'tools/tailwind';
export const CSS_DIR = 'assets/css';
const SKIP_DIRS = new Set(['.git', 'node_modules', 'test-results', '_site']);

/** The browsers autoprefixer targeted inside cdn.tailwindcss.com 3.4.17 — kept for parity. */
const CDN_BROWSERS = [
  'and_chr 114', 'and_uc 15.5', 'chrome 114', 'chrome 113', 'chrome 109', 'edge 114', 'firefox 114',
  'ios_saf 16.5', 'ios_saf 16.4', 'ios_saf 16.3', 'ios_saf 16.1', 'opera 99', 'safari 16.5', 'samsung 21',
];

export const markerLine = (name) =>
  `<!-- tailwind:${name} — compiled by tools/build-css.mjs from ${CONFIG_DIR}/${name}.config.cjs, do not edit -->`;
const MARKER = /<!-- tailwind:([a-z0-9-]+) [^\n]*?-->\n([ \t]*)<link rel="stylesheet" href="([^"]*)">/g;

/** Load a config fresh (no require cache), so a rebuild in one process sees edits. */
export function loadConfig(name) {
  const file = join(ROOT, CONFIG_DIR, `${name}.config.cjs`);
  if (!existsSync(file)) throw new Error(`No Tailwind config ${CONFIG_DIR}/${name}.config.cjs`);
  for (const key of Object.keys(require.cache)) if (key.startsWith(join(ROOT, CONFIG_DIR))) delete require.cache[key];
  return require(file);
}

/** Stable JSON: sorted keys, so the hash ignores key order but not values. */
function stable(value) {
  if (Array.isArray(value)) return `[${value.map(stable).join(',')}]`;
  if (value && typeof value === 'object') {
    return `{${Object.keys(value).sort().map((k) => `${JSON.stringify(k)}:${stable(value[k])}`).join(',')}}`;
  }
  return JSON.stringify(value);
}

export function configHash(name) {
  return createHash('sha256').update(stable(loadConfig(name))).digest('hex').slice(0, 8);
}

export const cssFile = (name) => `${CSS_DIR}/tw-${configHash(name)}.css`;
export const stylesheetHref = (name) => `/${cssFile(name)}`;

function htmlFiles(dir = ROOT, found = []) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.name.startsWith('.') || SKIP_DIRS.has(entry.name)) continue;
    const full = join(dir, entry.name);
    if (entry.isDirectory()) htmlFiles(full, found);
    else if (entry.name.endsWith('.html')) found.push(posix.relative(ROOT, full));
  }
  return found;
}

/** Local scripts a page loads; classes they set at runtime must be compiled too. */
function localScripts(html, page) {
  const out = [];
  for (const [, src] of html.matchAll(/<script\b[^>]*\bsrc="([^"]+)"/g)) {
    if (/^(https?:)?\/\//.test(src) || src.includes('/vendor/')) continue;
    const path = src.startsWith('/') ? src.slice(1) : posix.join(posix.dirname(page), src);
    if (existsSync(join(ROOT, path))) out.push(path);
  }
  return out;
}

/** Every page with a marker, grouped by config name. */
function collect() {
  const groups = new Map();
  for (const file of htmlFiles()) {
    const html = readFileSync(join(ROOT, file), 'utf8');
    for (const [, name] of html.matchAll(MARKER)) {
      if (!groups.has(name)) groups.set(name, { pages: new Set(), scripts: new Set() });
      const g = groups.get(name);
      g.pages.add(file);
      for (const s of localScripts(html, file)) g.scripts.add(s);
    }
  }
  return groups;
}

async function compile(name, content) {
  const [{ default: postcss }, { default: tailwindcss }, { default: autoprefixer }, { transform }] = await Promise.all([
    import('postcss'), import('tailwindcss'), import('autoprefixer'), import('lightningcss'),
  ]);
  const config = { ...loadConfig(name), content: content.map((f) => join(ROOT, f)) };
  const { css } = await postcss([tailwindcss(config), autoprefixer({ overrideBrowserslist: CDN_BROWSERS })])
    .process('@tailwind base;@tailwind components;@tailwind utilities;', { from: undefined });
  const { code } = transform({ filename: `${name}.css`, code: Buffer.from(css), minify: true });
  const banner = `/* generated by tools/build-css.mjs from ${CONFIG_DIR}/${name}.config.cjs (${content.length} files), do not edit */\n`;
  return banner + code.toString() + '\n';
}

async function main() {
  const checkOnly = process.argv.includes('--check');
  const groups = collect();
  const stale = [];
  const wanted = new Set();

  for (const [name, { pages, scripts }] of [...groups].sort(([a], [b]) => a.localeCompare(b))) {
    const file = cssFile(name);
    wanted.add(file);
    const content = [...pages, ...scripts].sort();
    const css = await compile(name, content);
    const path = join(ROOT, file);
    if (!existsSync(path) || readFileSync(path, 'utf8') !== css) {
      if (checkOnly) stale.push(file);
      else {
        mkdirSync(join(ROOT, CSS_DIR), { recursive: true });
        writeFileSync(path, css);
      }
    }
  }

  // Rewrite each marker's href. Template tokens ({{…}}) are filled by their own builder.
  for (const file of htmlFiles()) {
    const original = readFileSync(join(ROOT, file), 'utf8');
    const html = original.replace(MARKER, (whole, name, pad, href) =>
      href.startsWith('{{') ? whole : `${markerLine(name)}\n${pad}<link rel="stylesheet" href="${stylesheetHref(name)}">`,
    );
    if (html === original) continue;
    if (checkOnly) stale.push(file);
    else writeFileSync(join(ROOT, file), html);
  }

  // A stylesheet no config produces any more is a leftover from an old hash.
  const cssDir = join(ROOT, CSS_DIR);
  const leftovers = existsSync(cssDir)
    ? readdirSync(cssDir).filter((f) => /^tw-.*\.css$/.test(f) && !wanted.has(`${CSS_DIR}/${f}`))
    : [];
  for (const f of leftovers) {
    if (checkOnly) stale.push(`${CSS_DIR}/${f} (no page uses it)`);
    else unlinkSync(join(cssDir, f));
  }

  if (checkOnly && stale.length) {
    console.error('Compiled CSS is out of sync in:\n' + stale.map((f) => `  ${f}`).join('\n'));
    console.error('\nRun `node tools/build-css.mjs` and commit the result.');
    process.exit(1);
  }
  const summary = [...groups].map(([n, g]) => `${n} (${g.pages.size})`).join(', ');
  console.log(checkOnly ? `Tailwind CSS in sync: ${summary}.` : `Compiled Tailwind CSS: ${summary}.`);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  main().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
