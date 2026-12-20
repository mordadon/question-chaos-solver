import { Link } from "@tanstack/react-router";
import { Moon, Sun, Minus, Plus, Home, LayoutGrid } from "lucide-react";
import { useAppSettings } from "@/hooks/useAppSettings";

type BackTo = { to: string; params?: Record<string, string> };

const iconBtn =
  "grid h-10 w-10 shrink-0 place-items-center rounded-xl text-foreground/80 transition-colors hover:bg-muted hover:text-foreground";

export function TopBar({
  title,
  back = false,
  backTo,
  showCourseSwitch = false,
}: {
  title?: string;
  back?: boolean;
  backTo?: BackTo;
  showCourseSwitch?: boolean;
}) {
  const { theme, toggleTheme, bumpScale } = useAppSettings();
  return (
    <div className="sticky top-0 z-30 border-b border-border bg-background/80 backdrop-blur-md">
      <div className="mx-auto flex h-13 max-w-4xl items-center gap-0.5 px-2 sm:px-3">
        {backTo ? (
          <Link to={backTo.to as "/"} params={backTo.params as never} className={iconBtn} aria-label="חזרה">
            <Home className="h-5 w-5" />
          </Link>
        ) : back ? (
          <Link to="/" className={iconBtn} aria-label="דף הבית">
            <Home className="h-5 w-5" />
          </Link>
        ) : null}
        <div className="min-w-0 flex-1 truncate px-1.5 text-sm font-bold text-foreground">{title}</div>
        {showCourseSwitch && (
          <Link
            to="/"
            className="flex h-10 shrink-0 items-center gap-1.5 rounded-xl px-2.5 text-xs font-bold text-foreground/80 transition-colors hover:bg-muted hover:text-foreground"
            aria-label="החלף קורס"
            title="החלף קורס"
          >
            <LayoutGrid className="h-4 w-4" />
            <span className="hidden sm:inline">קורסים</span>
          </Link>
        )}
        <button onClick={() => bumpScale(-0.05)} className={iconBtn} aria-label="הקטן טקסט">
          <Minus className="h-4 w-4" />
        </button>
        <button onClick={() => bumpScale(0.05)} className={iconBtn} aria-label="הגדל טקסט">
          <Plus className="h-4 w-4" />
        </button>
        <button onClick={toggleTheme} className={iconBtn} aria-label="החלף מצב תצוגה">
          {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        </button>
      </div>
    </div>
  );
}
