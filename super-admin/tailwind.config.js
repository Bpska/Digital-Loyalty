/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // brand-* aliases used throughout pages
        'brand-teal': {
          50: '#F0FDFA',
          100: '#CCFBF1',
          200: '#99F6E4',
          300: '#5EEAD4',
          400: '#2DD4BF',
          500: '#14B8A6',
          600: '#0D9488',
          700: '#0F766E',
          800: '#115E59',
          900: '#134E4A',
        },
        'brand-sky': {
          50: '#F0F9FF',
          100: '#E0F2FE',
          200: '#BAE6FD',
          500: '#0EA5E9',
          600: '#0284C7',
          700: '#0369A1',
        },
        'brand-amber': {
          50: '#FFFBEB',
          100: '#FEF3C7',
          200: '#FDE68A',
          500: '#F59E0B',
          600: '#D97706',
          700: '#B45309',
        },
        heylane: {
          teal: {
            DEFAULT: '#007F5F', // Primary Teal
            50: '#F0FDFA',
            100: '#CCFBF1',
            200: '#99F6E4',
            300: '#5EEAD4',
            400: '#2DD4BF',
            500: '#14B8A6',
            600: '#0D9488',
            700: '#0F766E',
            800: '#115E59',
            900: '#134E4A',
            950: '#042F2E',
          },
          amber: {
            DEFAULT: '#F59E0B', // Secondary Amber
            50: '#FFFBEB',
            100: '#FEF3C7',
            200: '#FDE68A',
            500: '#F59E0B',
            600: '#D97706',
            700: '#B45309',
          },
          sky: {
            DEFAULT: '#0284C7', // Tertiary Sky
            50: '#F0F9FF',
            100: '#E0F2FE',
            500: '#0EA5E9',
            600: '#0284C7',
            700: '#0369A1',
          },
          primary: '#007F5F',
          canvas: '#F6F8F4', // Slate 50
          border: '#E2E8F0', // Slate 200
          card: '#FFFFFF',
          text: {
            primary: '#0F172A', // Slate 900
            secondary: '#475569', // Slate 600
            muted: '#94A3B8', // Slate 400
          },
        },
      },
      fontFamily: {
        sans: ['"Geist"', '"Inter"', 'system-ui', '-apple-system', 'sans-serif'],
        heading: ['"Geist"', '"Plus Jakarta Sans"', '"Inter"', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace'],
      },
      boxShadow: {
        card: '0 1px 3px 0 rgba(15, 23, 42, 0.04), 0 1px 2px -1px rgba(15, 23, 42, 0.04)',
        popover: '0 4px 6px -1px rgba(15, 23, 42, 0.08), 0 2px 4px -2px rgba(15, 23, 42, 0.04)',
        drawer: '-8px 0 24px -4px rgba(15, 23, 42, 0.12)',
        modal: '0 20px 25px -5px rgba(15, 23, 42, 0.16)',
      },
      borderRadius: {
        DEFAULT: '0.375rem',
        card: '0.5rem',
      },
    },
  },
  plugins: [],
};
