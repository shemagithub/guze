/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    fontFamily: {
      primary: 'Poppins',
    },
    container: {
      padding: {
        DEFAULT: '30px',
        lg: '0',
      },
    },
    screens: {
      'xs': "420px",
      'sm': '640px',
      'md': '768px',
      'lg': '1024px',
      'xl': '1440px'
    },

    extend: {
      colors: {
        primary: '#2c2c6c',
        secondary: '#F5E6E0',
        accent: '#ffb400',
      },
      backgroundImage: {
        hero: "url('../src/assets/bg_hero.svg')",
      },
      borderRadius: {
        '30': '30px',
      },
      keyframes: {
        'slide-lr': {
          '0%': { transform: 'translateX(-100%)' },
          '50%': { transform: 'translateX(100%)' },
          '100%': { transform: 'translateX(-100%)' },
        },
        'slide-lr-gradient': {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
      },
      animation: {
        'slide-lr': 'slide-lr 3s linear infinite',
        'slide-lr-gradient': 'slide-lr-gradient 3s linear infinite',
      },
      backgroundSize: {
        '200%': '200% 100%',
      },
    },
  },
  plugins: [],
}

