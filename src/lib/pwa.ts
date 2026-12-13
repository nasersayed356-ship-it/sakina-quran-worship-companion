export type PwaWorkerOptions = {
  scriptUrl: string;
  scope: string;
  updateViaCache: "none";
};

/** Keep worker URL and scope aligned with Vite's root or GitHub Pages subpath. */
export function getPwaWorkerOptions(baseUrl: string): PwaWorkerOptions {
  const scope = baseUrl.endsWith("/") ? baseUrl : `${baseUrl}/`;
  return {
    scriptUrl: `${scope}sw.js`,
    scope,
    updateViaCache: "none",
  };
}

export async function registerPwaServiceWorker(): Promise<ServiceWorkerRegistration | null> {
  if (!import.meta.env.PROD || typeof window === "undefined" || !("serviceWorker" in navigator)) {
    return null;
  }

  if (!window.isSecureContext) return null;

  const options = getPwaWorkerOptions(import.meta.env.BASE_URL);
  return navigator.serviceWorker.register(options.scriptUrl, options);
}
