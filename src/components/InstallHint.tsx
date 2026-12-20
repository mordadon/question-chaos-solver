import { useEffect, useState } from "react";
import { Download, Share } from "lucide-react";

type InstallEvent = Event & { prompt: () => Promise<void> };

/** "Add to home screen": a button where the browser offers one, a short how-to on iPhone. */
export function InstallHint() {
  const [evt, setEvt] = useState<InstallEvent | null>(null);
  const [ios, setIos] = useState(false);
  const [installed, setInstalled] = useState(true);

  useEffect(() => {
    const standalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      (navigator as Navigator & { standalone?: boolean }).standalone === true;
    setInstalled(standalone);
    setIos(/iphone|ipad|ipod/i.test(navigator.userAgent));
    const onPrompt = (e: Event) => {
      e.preventDefault();
      setEvt(e as InstallEvent);
    };
    const onInstalled = () => setInstalled(true);
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  if (installed || (!evt && !ios)) return null;

  return (
    <div className="surface mt-6 flex items-center gap-3 p-4">
      <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-course-soft text-course-ink">
        {evt ? <Download className="h-5 w-5" /> : <Share className="h-5 w-5" />}
      </span>
      <div className="min-w-0 flex-1">
        <div className="text-sm font-extrabold text-foreground">הוסף למסך הבית</div>
        <div className="text-xs leading-relaxed text-muted-foreground">
          {evt
            ? "האתר ייפתח כמו אפליקציה ויעבוד גם בלי אינטרנט."
            : "בספארי: לחץ על כפתור השיתוף ובחר ״הוסף למסך הבית״."}
        </div>
      </div>
      {evt && (
        <button
          onClick={() => {
            void evt.prompt();
            setEvt(null);
          }}
          className="press min-h-11 shrink-0 rounded-xl bg-primary px-4 text-sm font-bold text-primary-foreground"
        >
          התקן
        </button>
      )}
    </div>
  );
}
