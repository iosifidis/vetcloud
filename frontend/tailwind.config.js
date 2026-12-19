/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: '#0F766E',
          hover: '#0D9488',
          dark: '#14B8A6',
        },
        canvas: {
          DEFAULT: '#F8FAFC',
          dark: '#0B1120',
        },
        surface: {
          DEFAULT: '#FFFFFF',
          dark: '#111827',
        },
        hairline: {
          DEFAULT: '#E2E8F0',
          dark: '#334155',
        },
        sage: {
          DEFAULT: '#10B981',
        },
        amber: {
          DEFAULT: '#F59E0B',
        },
        coral: {
          DEFAULT: '#EF4444',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        mono: ['Source Code Pro', 'monospace'],
      },
    },
  },
  plugins: [],
}