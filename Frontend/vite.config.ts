import path from "path"
import react from "@vitejs/plugin-react"
import { defineConfig } from "vite"
import { fileURLToPath } from "url"

const __dirname = path.dirname(fileURLToPath(import.meta.url))

export default defineConfig({
  // The app lives at purushottamnardewad.com/wellnest. Building into a folder of
  // the same name keeps every path identical on Vercel and on the domain.
  base: "/wellnest/",
  build: {
    outDir: "dist/wellnest",
    rollupOptions: {
      output: {
        // Rarely changes, so browsers can keep it between releases
        manualChunks: { react: ["react", "react-dom", "react-router-dom"] },
      },
    },
  },
  plugins: [react()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
})