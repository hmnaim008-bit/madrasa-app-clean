import { registerSW } from "virtual:pwa-register";

const previewLabel = /^(?:id-preview|preview)(?:-[a-z0-9]+)?--.+$/;
const previewHosts = ["lovableproject.com", "lovableproject-dev.com", "beta.lovable.dev"];
const previewSuffixes = [".lovable.app", ".gpt-eng.com", ".gptengineer.run"];

function isPreviewHost(hostname: string): boolean {
  const firstLabel = hostname.split(".")[0] ?? "";
  return (
    previewHosts.some((host) => hostname === host || hostname.endsWith(`.${host}`)) ||
    (previewSuffixes.some((suffix) => hostname.endsWith(suffix)) && previewLabel.test(firstLabel)) ||
    /^project--[a-z0-9-]+-dev\.(?:lovable\.app|gpt-eng\.com|gptengineer\.run)$/.test(hostname)
  );
}

async function unregisterAppServiceWorker(): Promise<void> {
  if (!("serviceWorker" in navigator)) return;
  const registrations = await navigator.serviceWorker.getRegistrations();
  const matching = registrations.filter((registration) => {
    const worker = registration.active ?? registration.waiting ?? registration.installing;
    if (!worker) return false;
    const url = new URL(worker.scriptURL);
    return url.origin === window.location.origin && url.pathname === "/sw.js";
  });
  await Promise.allSettled(matching.map((registration) => registration.unregister()));
}

/** The only service-worker registrar. Preview/dev contexts are always cleaned up instead. */
export function registerAppServiceWorker(): void {
  if (!("serviceWorker" in navigator)) return;

  const hostname = window.location.hostname.toLowerCase();
  const refused =
    !import.meta.env.PROD ||
    window.self !== window.top ||
    isPreviewHost(hostname) ||
    new URLSearchParams(window.location.search).get("sw") === "off";

  if (refused) {
    void unregisterAppServiceWorker().catch(() => undefined);
    return;
  }

  const register = registerSW({
    immediate: true,
    onRegisteredSW: (_url, registration) => {
      if (registration) void cacheCurrentPage(registration);
    },
    onRegisterError: () => undefined,
  });
  register();
}

async function cacheCurrentPage(registration: ServiceWorkerRegistration): Promise<void> {
  try {
    // generateSW's navigation NetworkFirst rule uses this default runtime cache.
    const cache = await caches.open(`workbox-runtime-${registration.scope}`);
    if (!(await cache.match(window.location.pathname))) {
      await cache.add(window.location.pathname);
    }
  } catch {
    // Offline caching is best-effort; a cache failure must not interrupt the app.
  }
}
