/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{html,ts}'],
  theme: {
    extend: {
      colors: {
        felt: {
          DEFAULT: '#0a5c36',
          dark: '#073d24',
          light: '#0f7a47',
        },
        gold: {
          DEFAULT: '#d4af37',
          light: '#f59e0b',
          dark: '#a8861f',
        },
        ink: '#0b0b0d',
        carmine: '#b91c1c',
        chip: {
          white: '#f8fafc',
          red: '#dc2626',
          blue: '#1d4ed8',
          green: '#059669',
          black: '#111827',
          gold: '#d4af37',
        },
      },
      fontFamily: {
        display: ['"Playfair Display"', 'serif'],
        body: ['Inter', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        chip: '0 6px 0 rgba(0,0,0,.35), 0 8px 18px rgba(0,0,0,.45)',
        gold: '0 0 0 2px rgba(212,175,55,.65), 0 0 24px rgba(212,175,55,.55)',
        innerSoft: 'inset 0 0 60px rgba(0,0,0,.45)',
      },
      animation: {
        'pulse-gold': 'pulseGold 1.6s ease-in-out infinite',
        'spin-slow': 'spin 8s linear infinite',
        'glow': 'glow 1.4s ease-in-out infinite alternate',
        'float-up': 'floatUp .6s ease-out forwards',
      },
      keyframes: {
        pulseGold: {
          '0%, 100%': { boxShadow: '0 0 0 0 rgba(212,175,55,.85)' },
          '50%': { boxShadow: '0 0 0 14px rgba(212,175,55,0)' },
        },
        glow: {
          '0%': { filter: 'drop-shadow(0 0 4px rgba(212,175,55,.6))' },
          '100%': { filter: 'drop-shadow(0 0 20px rgba(212,175,55,1))' },
        },
        floatUp: {
          '0%': { opacity: '0', transform: 'translateY(8px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
      },
    },
  },
  plugins: [],
};
