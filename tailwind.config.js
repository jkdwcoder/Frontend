/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./app/**/*.{ts,tsx}', './src/**/*.{ts,tsx}'],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      colors: {
        brand: '#E44214',
        'brand-soft': '#FFF0EB',
        canvas: '#FFFDF9',
        cream: '#FEF4DC',
        surface: '#FFFFFF',
        'muted-bg': '#F4EFE8',
        ink: '#1F1A17',
        'ink-muted': '#6E655F',
      },
      borderRadius: {
        card: '20px',
        pill: '9999px',
      },
    },
  },
  plugins: [],
};
