// /xentovox/ — adds the JetBrains Mono `font-mono`. (Its accent values are overridden
// by the brand merge, exactly as they were in the browser.)
const { withBrand } = require('./brand.cjs');

module.exports = withBrand({
  theme: {
    extend: {
      fontFamily: {
        inter: ['Inter', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'monospace'],
      },
      colors: {
        space: { 950: '#13296B', 900: '#13296B', 800: '#0E2059', 700: '#0E2059' },
        accent: { 400: '#C9A6D6', 500: '#C9A6D6', 600: '#C9A6D6' },
        glow: { purple: '#6B2178', blue: '#C9A6D6', cyan: '#C9A6D6' },
      },
    },
  },
});
