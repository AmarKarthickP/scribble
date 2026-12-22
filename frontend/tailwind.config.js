import frappeUIPreset, { content as frappeUIContent } from 'frappe-ui/tailwind'

/** @type {import('tailwindcss').Config} */
export default {
  presets: [frappeUIPreset],
  content: [
    './index.html',
    './src/**/*.{vue,js,ts,jsx,tsx}',
    ...frappeUIContent,
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: '#551db5',
          50: '#f5f0fc',
          100: '#ebe0f9',
          200: '#d7c2f3',
          300: '#bc96ea',
          400: '#9c63de',
          500: '#7b3fd0',
          600: '#551db5',
          700: '#461796',
          800: '#39137a',
          900: '#2d1061',
          950: '#1b073e',
        },
      },
    },
  },
  plugins: [],
}
