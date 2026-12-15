// Leadership profile pages: /ceo/, /coo/, /cto/ — Inter as `font-sans`, Instrument Serif display.
const { withBrand } = require('./brand.cjs');

module.exports = withBrand({
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        display: ['"Instrument Serif"', 'ui-serif', 'Georgia', 'serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace'],
      },
      colors: {
        space: { 950: '#13296B', 900: '#13296B', 800: '#0E2059', 700: '#0E2059' },
        accent: { 400: '#C9A6D6', 500: '#6B2178', 600: '#571A62' },
      },
    },
  },
});
