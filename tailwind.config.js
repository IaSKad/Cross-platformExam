/** @type {import("tailwindcss").Config} */
module.exports = {
  // Allows explicit theme changes and prevents "dark mode is media" error
  darkMode: "class",

  content: [
    "./app/**/*.{js,jsx,ts,tsx}",
    "./components/**/*.{js,jsx,ts,tsx}",
  ],
  presets: [require("nativewind/preset")],
  theme: {
    extend: {
      colors: {
        ivory: "#F7F3E8",
        coal: "#202020",
        royal: "#3155D9",
      },
    },
  },
  plugins: [],
};