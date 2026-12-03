// The GitHub Pages build is a static SPA; the normal local/server build keeps its existing target.
import { defineConfig } from "@lovable.dev/vite-tanstack-config";

const isGitHubPages = process.env.GITHUB_PAGES === "true";

export default defineConfig({
  vite: {
    base: isGitHubPages ? "/sakina-quran-worship-companion/" : "/",
  },
  tanstackStart: {
    // Keep the existing server entry for non-static deployments.
    server: { entry: "server" },
    ...(isGitHubPages ? { spa: { enabled: true } } : {}),
  },
});
