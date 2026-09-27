/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./App.{js,jsx,ts,tsx}', './src/**/*.{js,jsx,ts,tsx}'],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      colors: {
        // Match guze_project/tailwind.config.js
        primary: '#2c2c6c',
        secondary: '#F5E6E0',
        accent: '#ffb400',
        cream: '#FEF7DD',
        creamSoft: '#fef8e7',
        navy: '#333B8A',
        navyDeep: '#2c2c6c',
        navyMid: '#3F4491',
        gold: '#ffb400',
        goldHover: '#ffc133',
        peach: '#F5E6E0',
        storeOrange: '#FFA500',
        storeOrangeDark: '#FF8C00',
        muted: '#6B7280',
        border: '#E8DFC8',
        danger: '#DC2626',
        success: '#16A34A',
      },
    },
  },
  plugins: [],
};
