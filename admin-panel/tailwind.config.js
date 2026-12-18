/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: { brand: { red: '#D71920', yellow: '#FFD000', gold: '#E5AE19', ink: '#252525', blush: '#FFF4F1', sand: '#FFF9E6' } },
      fontFamily: { sans: ['"Manrope Variable"', 'system-ui', 'sans-serif'] },
    },
  },
  plugins: [],
};
