/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        ground: '#e9ecef',
        ink: '#14171b',
        soft: '#4c545e',
        signal: '#f4570b',
      },
      fontFamily: { sans: ['"Archivo Variable"', 'system-ui', 'sans-serif'] },
    },
  },
  plugins: [],
}
