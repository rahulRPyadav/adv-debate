import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig({
  plugins: [
    react(),

    tailwindcss(),

    VitePWA({
      registerType: "prompt",

      injectRegister: "auto",

      manifest: {
        id: "/",
        name: "RP DebateHub",
        short_name: "DebateHub",

        description:
          "Debate management and student performance platform",

        theme_color: "#c27043",
        background_color: "#f8f7f4",

        display: "standalone",
        orientation: "any",

        start_url: "/",
        scope: "/",

        categories: [
          "education",
          "productivity",
        ],

        icons: [
          {
            src: "/pwa-192.png",
            sizes: "192x192",
            type: "image/png",
            purpose: "any",
          },
          {
            src: "/pwa-512.png",
            sizes: "512x512",
            type: "image/png",
            purpose: "any",
          },
          {
            src: "/pwa-maskable.png",
            sizes: "512x512",
            type: "image/png",
            purpose: "maskable",
          },
        ],
      },

      workbox: {
        cleanupOutdatedCaches: true,

        // Mobile Push Notifications
        importScripts: ["/push-sw.js"],

        globPatterns: [
          "**/*.{js,css,html,ico,png,svg,webp,woff2}",
        ],

        navigateFallback: "index.html",

        navigateFallbackDenylist: [
          /^\/api(?:\/|$)/,
        ],

        runtimeCaching: [],
      },

      devOptions: {
        enabled: false,
      },
    }),
  ],

  server: {
    port: 5173,
    strictPort: true,
  },
});