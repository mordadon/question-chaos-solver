import { useEffect, useState } from "react";
import { CheckCircle2, RefreshCw, WifiOff } from "lucide-react";
import { PWA_EVENT, registerOfflineSupport, type PwaEventDetail } from "@/lib/pwa";

/** Offline indicator, "new version" notice and the registration of offline support. */
export function PwaStatus() {
  const [offline, setOffline] = useState(false);
  const [update, setUpdate] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const sync = () => setOffline(!navigator.onLine);
    sync();
    window.addEventListener("online", sync);
    window.addEventListener("offline", sync);
    let hide: number | undefined;
    const onPwa = (e: Event) => {
      const d = (e as CustomEvent<PwaEventDetail>).detail;
      if (d === "update") setUpdate(true);
      if (d === "offline-ready") {
        setReady(true);
        hide = window.setTimeout(() => setReady(false), 6000);
      }
    };
    window.addEventListener(PWA_EVENT, onPwa);
    void registerOfflineSupport();
    return () => {
      window.removeEventListener("online", sync);
      window.removeEventListener("offline", sync);
      window.removeEventListener(PWA_EVENT, onPwa);
      if (hide) window.clearTimeout(hide);
    };
  }, []);

  return (
    <div dir="rtl">
      {offline && (
        <div
          role="status"
          className="pointer-events-none fixed bottom-20 left-3 z-40"
        >
          <span className="flex animate-rise items-center gap-1.5 rounded-full bg-ink px-3 py-1.5 text-xs font-bold text-on-accent shadow-lift ring-1 ring-on-accent/25">
            <WifiOff className="h-3.5 w-3.5" /> מצב לא מקוון
          </span>
        </div>
      )}
      {(update || ready) && (
        <div className="fixed inset-x-0 bottom-32 z-50 flex justify-center px-3">
          {update ? (
            <div
              role="alert"
              className="flex max-w-full animate-rise items-center gap-3 rounded-2xl bg-ink py-2 pl-2 pr-4 text-sm font-bold text-on-accent shadow-lift ring-1 ring-on-accent/25"
            >
              <span className="min-w-0">גרסה חדשה זמינה</span>
              <button
                onClick={() => window.location.reload()}
                className="flex min-h-11 shrink-0 items-center gap-1.5 rounded-xl bg-on-accent px-4 text-sm font-extrabold text-ink"
              >
                <RefreshCw className="h-4 w-4" /> רענן
              </button>
            </div>
          ) : (
            <div
              role="status"
              className="flex animate-rise items-center gap-2 rounded-2xl bg-ink px-4 py-3 text-sm font-bold text-on-accent shadow-lift"
            >
              <CheckCircle2 className="h-4 w-4" /> האתר מוכן לשימוש גם בלי אינטרנט
            </div>
          )}
        </div>
      )}
    </div>
  );
}
