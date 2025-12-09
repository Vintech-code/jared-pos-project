/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: [
    "./index.html",
    "./src/**/*.{ts,tsx,js,jsx}"
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'sans-serif'],
        serif: ['"Cinzel"', 'serif'],
      },
      colors: {
        primaryStart: 'rgb(var(--color-primary-start) / <alpha-value>)',
        primaryMid: 'rgb(var(--color-primary-mid) / <alpha-value>)',
        primaryEnd: 'rgb(var(--color-primary-end) / <alpha-value>)',
        construction: 'rgb(var(--color-construction) / <alpha-value>)',
        constructionDark: 'rgb(var(--color-construction-dark) / <alpha-value>)',
      },
    },
  },
  plugins: [],
};
