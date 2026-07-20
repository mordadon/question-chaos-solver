import { Link } from "@tanstack/react-router";
import { Moon, Sun, Minus, Plus, Home, LayoutGrid } from "lucide-react";
import { useAppSettings } from "@/hooks/useAppSettings";

type BackTo = { to: string; params?: Record<string, string> };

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
    <div className="sticky top-0 z-30 backdrop-blur bg-white/70 dark:bg-slate-900/70 border-b border-slate-200/70 dark:border-slate-700/70">
      <div className="mx-auto max-w-4xl px-3 h-12 flex items-center gap-1 sm:gap-2">
        {backTo ? (
          // @ts-expect-error dynamic route
          <Link
            to={backTo.to}
            params={backTo.params}
            className="p-2 -mr-2 rounded-md text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
            aria-label="חזרה"
          >
            <Home className="h-5 w-5" />
          </Link>
        ) : back ? (
          <Link
            to="/"
            className="p-2 -mr-2 rounded-md text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
            aria-label="דף הבית"
          >
            <Home className="h-5 w-5" />
          </Link>
        ) : null}
        <div className="flex-1 min-w-0 text-sm font-semibold text-slate-800 dark:text-slate-100 truncate">
          {title}
        </div>
        {showCourseSwitch && (
          <Link
            to="/"
            className="p-2 rounded-md text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-1 text-xs font-medium"
            aria-label="החלף קורס"
            title="החלף קורס"
          >
            <LayoutGrid className="h-4 w-4" />
            <span className="hidden sm:inline">קורסים</span>
          </Link>
        )}
        <button
          onClick={() => bumpScale(-0.05)}
          className="p-2 rounded-md text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
          aria-label="הקטן טקסט"
        >
          <Minus className="h-4 w-4" />
        </button>
        <button
          onClick={() => bumpScale(0.05)}
          className="p-2 rounded-md text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
          aria-label="הגדל טקסט"
        >
          <Plus className="h-4 w-4" />
        </button>
        <button
          onClick={toggleTheme}
          className="p-2 rounded-md text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
          aria-label="החלף מצב תצוגה"
        >
          {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        </button>
      </div>
    </div>
  );
}
