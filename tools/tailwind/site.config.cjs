// Content pages: blog (posts and index), careers, research, privacy, terms, DPA.
// New pages should use this config unless they need their own theme tokens.
const { withBrand } = require('./brand.cjs');

module.exports = withBrand({
  theme: {
    extend: {
      fontFamily: { inter: ['Inter', 'system-ui', 'sans-serif'] },
      colors: {
        space: { 950: '#13296B', 900: '#13296B', 800: '#0E2059', 700: '#0E2059' },
        accent: { 400: '#C9A6D6', 500: '#6B2178', 600: '#571A62' },
        glow: { purple: '#6B2178', blue: '#C9A6D6', cyan: '#C9A6D6' },
      },
    },
  },
});
