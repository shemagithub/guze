/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  darkMode: "selector",
  theme: {
    extend: {
      fontFamily: {
        sans: ["Poppins", "sans-serif"],
        brand: ["Montserrat", "sans-serif"],
      },
      colors: {
        primary: "#2c2c6c",
        secondary: "#F5E6E0",
        accent: "#ffb400",
        "primary-dark": "#1e1e4a",
        // Legacy aliases — map to GUZE brand palette
        blackPrimary: "#2c2c6c",
        blackSecondary: "#1e1e4a",
        whiteSecondary: "#F5E6E0",
      },
      boxShadow: {
        "custom-white": "0px 4px 10px 0px rgba(44, 44, 108, 0.15)",
        guze: "0px 4px 14px 0px rgba(44, 44, 108, 0.12)",
      },
      backgroundImage: {
        "login-background": "url('/src/assets/dark login bg 1.jpg')",
      },
      borderRadius: {
        30: "30px",
      },
    },
  },
  plugins: [],
};
