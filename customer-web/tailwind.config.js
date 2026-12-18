/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: { red: '#D71920', maroon: '#7A0D12', deep: '#4A070B', yellow: '#FFD000', logo: '#FAC600', gold: '#E5AE19', ink: '#252525', blush: '#FFF4F1', sand: '#FFF9E6' },
      },
      fontFamily: {
        display: ['"Inter Variable"', 'Inter', 'system-ui', 'sans-serif'],
        sans: ['"Inter Variable"', 'Inter', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        lift: '0 18px 40px -18px rgba(122,13,18,.35)',
        gold: '0 18px 40px -16px rgba(229,174,25,.55)',
        card: '0 1px 0 rgba(37,37,37,.04), 0 12px 32px -20px rgba(37,37,37,.25)',
      },
      borderRadius: { '4xl': '2rem' },
      keyframes: {
        marquee: { '0%': { transform: 'translateX(0)' }, '100%': { transform: 'translateX(-50%)' } },
      },
      animation: { marquee: 'marquee 40s linear infinite' },
    },
  },
  plugins: [],
};
