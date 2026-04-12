import type { Config } from 'tailwindcss';

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        sv: {
          bg: '#141414',
          elevated: '#1f1f1f',
          surface: '#2a2a2a',
          accent: '#e50914',
          'accent-hover': '#f40612',
          muted: '#808080',
          border: '#333333',
        },
      },
      fontFamily: {
        sans: ['"Netflix Sans"', '"Helvetica Neue"', 'Arial', 'sans-serif'],
      },
      boxShadow: {
        'focus-ring': '0 0 0 4px #ffffff',
        card: '0 8px 24px rgba(0,0,0,0.6)',
      },
      keyframes: {
        'fade-in': {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
      },
      animation: {
        'fade-in': 'fade-in 0.4s ease-out',
      },
    },
  },
  plugins: [],
} satisfies Config;
