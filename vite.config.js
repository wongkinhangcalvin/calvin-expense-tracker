import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

// base "./" = relative paths, so the same build works on GitHub Pages
// (any repo name, e.g. calvin-expense-tracker or cathy-expense-tracker) and on Azure.
export default defineConfig({
  base: "./",
  plugins: [react(), tailwindcss()],
});
