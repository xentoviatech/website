/*
 * Xentovia brand palette for the compiled Tailwind CSS — the utility-class half of
 * /assets/brand/brand.css (keep the two in step; BRAND.md in xv-platform is the source).
 *
 * Every config in this folder passes its page theme through withBrand(), which merges
 * the brand palette over it so every existing utility resolves to a brand colour:
 *   indigo / violet / purple / fuchsia  -> purple–lilac scale (300 = lilac #C9A6D6, 600 = purple #6B2178)
 *   blue / sky / cyan / teal            -> navy scale (700 = navy #13296B, 300 = light navy tint)
 *   space / accent / glow (site tokens) -> navy / purple / lilac
 *   slate-500, gray-500                 -> lifted so small text passes WCAG AA on navy
 *
 * The brand wins over a page's own value for the same key (e.g. glow.purple). This is
 * the merge /assets/brand/tailwind-brand.js used to apply in the browser over the Play
 * CDN config, kept identical so the compiled CSS matches what the pages rendered.
 */
const purple = {
  50: '#F7F1F9', 100: '#EEE2F2', 200: '#E3D2EA', 300: '#C9A6D6', 400: '#B48AC6',
  500: '#8E4A9C', 600: '#6B2178', 700: '#571A62', 800: '#43144C', 900: '#300E37', 950: '#1F0924',
};
const navy = {
  50: '#F5F6FA', 100: '#E6EAF4', 200: '#CBD4EA', 300: '#A7B5DA', 400: '#8FA0CF',
  500: '#5A70AE', 600: '#34498A', 700: '#13296B', 800: '#0E2059', 900: '#0B1A4D', 950: '#07102C',
};
const slate500 = '#9AA5C4';

const brandColors = {
  navy,
  brand: purple,
  lilac: { DEFAULT: '#C9A6D6', soft: '#E3D2EA' },
  indigo: purple, violet: purple, purple, fuchsia: purple,
  blue: navy, sky: navy, cyan: navy, teal: navy,
  space: { 950: '#13296B', 900: '#13296B', 800: '#0E2059', 700: '#0E2059' },
  accent: { 400: '#C9A6D6', 500: '#6B2178', 600: '#571A62' },
  glow: { purple: '#B48AC6', blue: '#C9A6D6', cyan: '#C9A6D6' }, // text accents on navy: keep AA
  slate: { 500: slate500 },
  gray: { 500: slate500 },
};

const brandFonts = {
  heading: ['Liberation Serif', 'Times New Roman', 'Times', 'serif'],
};

/** Deep merge of plain objects; arrays and scalars from `src` replace. */
function merge(target, src) {
  for (const k in src) {
    const v = src[k];
    if (v && typeof v === 'object' && !Array.isArray(v)) {
      target[k] = merge(target[k] && typeof target[k] === 'object' ? target[k] : {}, v);
    } else {
      target[k] = v;
    }
  }
  return target;
}

/** Return `config` with the brand palette and heading font merged into theme.extend. */
function withBrand(config) {
  const cfg = merge({}, config);
  cfg.theme = cfg.theme || {};
  cfg.theme.extend = cfg.theme.extend || {};
  cfg.theme.extend.colors = merge(cfg.theme.extend.colors || {}, brandColors);
  cfg.theme.extend.fontFamily = merge(cfg.theme.extend.fontFamily || {}, brandFonts);
  return cfg;
}

module.exports = { withBrand };
