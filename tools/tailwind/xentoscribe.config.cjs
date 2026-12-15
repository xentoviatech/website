// /xentoscribe/ — the solutions theme plus its own `float` keyframes.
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
      animation: {
        'float': 'float 6s ease-in-out infinite',
        'float-delayed': 'float 6s ease-in-out 2s infinite',
        'pulse-slow': 'pulse 4s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'glow-move': 'glowMove 15s ease-in-out infinite',
        'glow-move-2': 'glowMove2 18s ease-in-out infinite',
        'glow-move-3': 'glowMove3 20s ease-in-out infinite',
        'fade-in-up': 'fadeInUp 0.8s ease-out forwards',
        'shimmer': 'shimmer 3s ease-in-out infinite',
      },
      keyframes: {
        float: {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-20px)' },
        },
      },
    },
  },
});
