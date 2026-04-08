/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        // We call it 'client' so if they change branding later, 
        // you only change it HERE, not in 50 files.
        client: {
          DEFAULT: "#58ba47", // The main logo color
          dark: "#469539",    // A darker version for hover states (buttons)
          light: "#eef8ec",   // A very light version for backgrounds
        }
      },
    },
  },
  plugins: [
    require("tailwindcss-animate"),
  ],
}