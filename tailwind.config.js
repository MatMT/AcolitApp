/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,jsx}",
  ],
  theme: {
    extend: {
      colors: {
        // Cambia con el color litúrgico: los valores están en src/index.css
        brand: Object.fromEntries(
          [50, 100, 200, 600, 700, 800].map((tone) => [tone, `rgb(var(--brand-${tone}) / <alpha-value>)`])
        ),
      },
    },
  },
  plugins: [],
}

