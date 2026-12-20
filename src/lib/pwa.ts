// The only place that registers the offline worker. It never registers in development,
// inside the editor preview or on preview addresses, and removes a stale worker there.
import { listCourses } from "@/data/courses";
import { getExams, getTopics } from "@/lib/quiz";

declare const __BUILD_ID__: string;

const SW_PATH = "/sw.js";
const WARM_KEY = "pk:offline:build";
export const PWA_EVENT = "pk:pwa";
export type PwaEventDetail = "update" | "offline-ready";

function emit(detail: PwaEventDetail) {
  window.dispatchEvent(new CustomEvent<PwaEventDetail>(PWA_EVENT, { detail }));
}

function isPreviewHost(host: string): boolean {
  const label = host.split(".")[0] ?? "";
  const lovableDomain = host.endsWith(".lovable.app") || host.endsWith(".gpt-eng.com") || host.endsWith(".gptengineer.run");
  if (lovableDomain && /^(?:id-preview|preview)(?:-[a-z0-9]+)?--.+$/.test(label)) return true;
  if (lovableDomain && /^project--.+-dev$/.test(label)) return true;
  for (const d of ["lovableproject.com", "lovableproject-dev.com", "beta.lovable.dev"]) {
    if (host === d || host.endsWith(`.${d}`)) return true;
  }
  return false;
}

function inIframe(): boolean {
  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
}

async function unregisterAppWorkers() {
  const regs = await navigator.serviceWorker.getRegistrations();
  for (const r of regs) {
    const url = r.active?.scriptURL ?? r.waiting?.scriptURL ?? r.installing?.scriptURL;
    if (url && new URL(url).pathname === SW_PATH) await r.unregister();
  }
}

/** Every page of the app, so each one can be opened or refreshed without a connection. */
export function offlinePages(): string[] {
  const urls = ["/"];
  for (const c of listCourses()) {
    const base = `/c/${encodeURIComponent(c.id)}`;
    urls.push(base, `${base}/browse`);
    if (c.allowUpload !== false) urls.push(`${base}/upload`);
    const modes = ["all", "sim", "repeat", "starred", "wrong"];
    for (const e of getExams(c.id)) modes.push(e.id);
    for (const t of getTopics(c.id)) modes.push(`topic-${t.index}`);
    for (const m of modes) {
      urls.push(`${base}/quiz/${encodeURIComponent(m)}`, `${base}/results/${encodeURIComponent(m)}`);
    }
  }
  return urls;
}

async function savePages(scope: string): Promise<boolean> {
  const cache = await caches.open(`workbox-runtime-${scope}`);
  const queue = offlinePages();
  let ok = true;
  const worker = async () => {
    for (let url = queue.shift(); url !== undefined; url = queue.shift()) {
      try {
        const res = await fetch(url, { credentials: "same-origin", cache: "no-store" });
        if (!res.ok) {
          ok = false;
          continue;
        }
        // Some pages answer with a redirect that adds a default to the address; a followed
        // redirect cannot be served for a page load, so a clean copy is stored instead.
        const copy = res.redirected
          ? new Response(await res.blob(), { status: res.status, statusText: res.statusText, headers: res.headers })
          : res;
        await cache.put(url, copy);
      } catch {
        ok = false;
      }
    }
  };
  await Promise.all([worker(), worker(), worker(), worker()]);
  return ok;
}

let started = false;
export async function registerOfflineSupport() {
  if (started || typeof window === "undefined" || !("serviceWorker" in navigator)) return;
  started = true;

  const host = window.location.hostname.toLowerCase();
  const off = new URLSearchParams(window.location.search).has("sw") && new URLSearchParams(window.location.search).get("sw") === "off";
  if (!import.meta.env.PROD || inIframe() || isPreviewHost(host) || off) {
    try {
      await unregisterAppWorkers();
    } catch {
      /* ignore */
    }
    return;
  }

  try {
    // The first take-over on a first visit is the install itself; any other one is a new version.
    let controlled = !!navigator.serviceWorker.controller;
    navigator.serviceWorker.addEventListener("controllerchange", () => {
      if (controlled) emit("update");
      controlled = true;
    });

    const reg = await navigator.serviceWorker.register(SW_PATH, { scope: "/" });
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "visible" && navigator.onLine) void reg.update().catch(() => {});
    });

    const ready = await navigator.serviceWorker.ready;
    // Save every page once per published version, so all of them open without a connection.
    if (navigator.onLine && localStorage.getItem(WARM_KEY) !== __BUILD_ID__) {
      const first = localStorage.getItem(WARM_KEY) === null;
      if (await savePages(ready.scope)) {
        localStorage.setItem(WARM_KEY, __BUILD_ID__);
        if (first) emit("offline-ready");
      }
    }
  } catch {
    /* offline support is optional — the app works without it */
  }
}
