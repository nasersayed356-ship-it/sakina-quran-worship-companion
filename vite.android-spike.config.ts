// Experimental only: validate a client-rendered shell for a future Android WebView.
// The normal vite.config.ts and production SSR build remain unchanged.
import { defineConfig } from "@lovable.dev/vite-tanstack-config";

export default defineConfig({
  tanstackStart: {
    server: { entry: "server" },
    spa: {
      enabled: true,
    },
  },
});
