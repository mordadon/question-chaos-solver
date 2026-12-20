import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Search, Star, XCircle, PlayCircle, History, Trash2, Upload, Timer, Repeat } from "lucide-react";
import { getCourse } from "@/data/courses";
import {
  getExams,
  getTotal,
  getTopics,
  getRepeatedCount,
  SIM_MINUTES,
  SIM_QUESTIONS,
} from "@/lib/quiz";
import {
  getHistory,
  getMarked,
  getStats,
  getWrong,
  listInProgress,
  clearProgress,
  clearHistory,
  type HistoryEntry,
  type Progress,
  type Stats,
} from "@/lib/storage";
import { TopBar } from "@/components/TopBar";

export const Route = createFileRoute("/c/$courseId/")({
  component: CourseHome,
  notFoundComponent: () => (
    <div className="p-8 text-center" dir="rtl">
      קורס לא נמצא. <Link to="/" className="text-blue-600 underline">חזרה לרשימת קורסים</Link>
    </div>
  ),
});

function CourseHome() {
  const { courseId } = Route.useParams();
  const course = getCourse(courseId);
  if (!course) {
    return (
      <div className="p-8 text-center" dir="rtl">
        קורס לא נמצא. <Link to="/" className="text-blue-600 underline">חזרה</Link>
      </div>
    );
  }
  const exams = getExams(courseId);
  const total = getTotal(courseId);
  const topics = getTopics(courseId);
  const repeated = getRepeatedCount(courseId);
  const [stats, setStats] = useState<Stats>({});
  const [mode, setMode] = useState<"immediate" | "final">("immediate");
  const [marked, setMarked] = useState<string[]>([]);
  const [wrong, setWrong] = useState<string[]>([]);
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [inProgress, setInProgress] = useState<{ mode: string; p: Progress }[]>([]);

  useEffect(() => {
    setMarked(getMarked(courseId));
    setWrong(getWrong(courseId));
    setHistory(getHistory(courseId));
    setInProgress(listInProgress(courseId));
    setStats(getStats(courseId));
  }, [courseId]);

  const avg =
    history.length > 0
      ? Math.round(history.reduce((s, h) => s + h.pct, 0) / history.length)
      : null;

  return (
    <div className="min-h-screen overflow-x-hidden" dir="rtl">
      <TopBar title={course.label} showCourseSwitch />

      <div className="mx-auto max-w-4xl px-3 py-5 sm:py-8">
        <header className="text-center mb-5 sm:mb-8">
          <h1 className="text-2xl sm:text-4xl font-extrabold text-slate-900 dark:text-slate-50 mb-1">
            {course.label}
          </h1>
          <p className="text-slate-600 dark:text-slate-300 text-sm sm:text-base">
            {total} שאלות · {exams.length} מבחנים
          </p>
        </header>

        <div className="grid grid-cols-3 gap-2 mb-4">
          <StatCard label="מסומנות" value={marked.length} color="amber" />
          <StatCard label="טעויות" value={wrong.length} color="rose" />
          <StatCard
            label="מבחנים"
            value={history.length}
            color="indigo"
            extra={avg !== null ? `${avg}% ממוצע` : undefined}
          />
        </div>

        <Link
          to="/c/$courseId/browse"
          params={{ courseId }}
          className="flex items-center gap-3 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-3 mb-3 shadow-sm active:scale-[0.99] transition"
        >
          <Search className="h-5 w-5 text-slate-500 dark:text-slate-400" />
          <span className="text-slate-600 dark:text-slate-300 text-sm">
            חיפוש שאלות לפי מבחן, נושא או טקסט...
          </span>
        </Link>

        {course.allowUpload !== false && (
        <Link
          to="/c/$courseId/upload"
          params={{ courseId }}
          className="flex items-center gap-3 bg-gradient-to-l from-emerald-500 to-teal-500 text-white rounded-xl px-4 py-3 mb-5 shadow-sm active:scale-[0.99] transition"
        >
          <Upload className="h-5 w-5" />
          <div className="flex-1 min-w-0">
            <div className="font-semibold text-sm">העלה מבחן חדש (PDF)</div>
            <div className="text-xs opacity-90">נסמן את התשובות לפי המאגר</div>
          </div>
          <span className="text-xl opacity-80">←</span>
        </Link>
        )}




        {inProgress.length > 0 && (
          <section className="mb-5">
            <h2 className="text-sm font-bold text-slate-700 dark:text-slate-200 mb-2 px-1">
              המשך מאיפה שעצרתי
            </h2>
            <div className="space-y-2">
              {inProgress.slice(0, 3).map(({ mode: m, p }) => (
                <div
                  key={m}
                  className="bg-white dark:bg-slate-800 border border-amber-300 dark:border-amber-700 rounded-xl p-3 flex items-center gap-3"
                >
                  <PlayCircle className="h-8 w-8 text-amber-600 shrink-0" />
                  <div className="flex-1 min-w-0">
                    <div className="font-semibold text-sm text-slate-900 dark:text-slate-100 truncate">
                      {p.title}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      שאלה {p.idx + 1} מתוך {p.questions.length}
                    </div>
                  </div>
                  <Link
                    to="/c/$courseId/quiz/$mode"
                    params={{ courseId, mode: m }}
                    search={{ feedback: p.feedback, resume: 1 }}
                    className="bg-amber-500 hover:bg-amber-600 text-white text-sm font-bold rounded-lg px-4 min-h-11 grid place-items-center"
                  >
                    המשך
                  </Link>
                  <button
                    onClick={() => {
                      clearProgress(courseId, m);
                      setInProgress(listInProgress(courseId));
                    }}
                    className="text-slate-400 hover:text-rose-500 p-1"
                    aria-label="מחק"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          </section>
        )}

        <section className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 p-4 mb-5">
          <h2 className="text-sm font-bold text-slate-800 dark:text-slate-100 mb-3">
            מצב תרגול
          </h2>
          <div className="grid grid-cols-2 gap-2">
            <ModeChip
              active={mode === "immediate"}
              onClick={() => setMode("immediate")}
              label="תשובה מיידית"
              desc="משוב אחרי כל שאלה"
            />
            <ModeChip
              active={mode === "final"}
              onClick={() => setMode("final")}
              label="בחינה מלאה"
              desc="ציון בסוף"
            />
          </div>
        </section>

        <section className="grid grid-cols-1 sm:grid-cols-2 gap-2 mb-5">
          <SpecialCard
            courseId={courseId}
            mode="starred"
            feedback={mode}
            disabled={marked.length === 0}
            icon={<Star className="h-6 w-6 fill-current" />}
            title="השאלות המסומנות שלי"
            count={marked.length}
            gradient="from-amber-500 to-orange-500"
          />
          <SpecialCard
            courseId={courseId}
            mode="wrong"
            feedback={mode}
            disabled={wrong.length === 0}
            icon={<XCircle className="h-6 w-6" />}
            title="תרגל טעויות"
            count={wrong.length}
            gradient="from-rose-500 to-red-500"
          />
        </section>

        <section className="mb-5">
          <Link
            to="/c/$courseId/quiz/$mode"
            params={{ courseId, mode: "sim" }}
            search={{ feedback: "final" }}
            className="block bg-gradient-to-l from-slate-800 to-slate-950 text-white rounded-xl p-4 shadow-md transition active:scale-[0.99]"
          >
            <div className="flex items-center gap-3">
              <Timer className="h-7 w-7 shrink-0 text-amber-300" />
              <div className="min-w-0 flex-1">
                <div className="text-lg font-bold">סימולציית מבחן</div>
                <div className="text-slate-300 text-xs sm:text-sm">
                  {Math.min(SIM_QUESTIONS, total)} שאלות · {SIM_MINUTES} דקות · בלי משוב עד ההגשה · ציון מתוך 100
                </div>
              </div>
              <div className="text-2xl opacity-70">←</div>
            </div>
          </Link>
        </section>

        {repeated > 0 && (
          <section className="mb-5">
            <Link
              to="/c/$courseId/quiz/$mode"
              params={{ courseId, mode: "repeat" }}
              search={{ feedback: mode }}
              className="block bg-gradient-to-l from-violet-600 to-fuchsia-600 text-white rounded-xl p-4 shadow-md transition active:scale-[0.99]"
            >
              <div className="flex items-center gap-3">
                <Repeat className="h-7 w-7 shrink-0" />
                <div className="min-w-0 flex-1">
                  <div className="text-lg font-bold">שאלות שחוזרות במבחנים</div>
                  <div className="text-violet-100 text-xs sm:text-sm">
                    {repeated} שאלות שהופיעו ב-2 מבחנים או יותר
                  </div>
                </div>
                <div className="text-2xl opacity-70">←</div>
              </div>
            </Link>
          </section>
        )}

        {topics.length > 0 && (
          <section className="mb-5">
            <h2 className="text-sm font-bold text-slate-700 dark:text-slate-200 mb-2 px-1">
              תרגול לפי נושא
            </h2>
            <div className="flex flex-wrap gap-2">
              {topics.map((t) => {
                let c = 0;
                let n = 0;
                for (const k of t.keys) {
                  const s = stats[k];
                  if (s) {
                    c += s[0];
                    n += s[1];
                  }
                }
                const pct = n > 0 ? Math.round((c / n) * 100) : null;
                return (
                  <Link
                    key={t.name}
                    to="/c/$courseId/quiz/$mode"
                    params={{ courseId, mode: `topic-${t.index}` }}
                    search={{ feedback: mode }}
                    className="max-w-full min-h-11 inline-flex items-center gap-2 rounded-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-sm shadow-sm hover:border-violet-400 active:scale-[0.98] transition"
                  >
                    <span className="font-semibold text-slate-900 dark:text-slate-100 truncate">
                      {t.name}
                    </span>
                    <span className="shrink-0 text-xs text-slate-500 dark:text-slate-400">
                      {t.count}
                    </span>
                    <span
                      className={`shrink-0 rounded-full px-1.5 py-0.5 text-[11px] font-bold ${
                        pct === null
                          ? "bg-slate-100 dark:bg-slate-700 text-slate-500 dark:text-slate-300"
                          : pct >= 80
                            ? "bg-emerald-100 dark:bg-emerald-900/50 text-emerald-700 dark:text-emerald-300"
                            : pct >= 60
                              ? "bg-blue-100 dark:bg-blue-900/50 text-blue-700 dark:text-blue-300"
                              : "bg-rose-100 dark:bg-rose-900/50 text-rose-700 dark:text-rose-300"
                      }`}
                    >
                      {pct === null ? "—" : `${pct}%`}
                    </span>
                  </Link>
                );
              })}
            </div>
            <p className="mt-2 px-1 text-xs text-slate-500 dark:text-slate-400">
              ליד כל נושא: מספר השאלות ואחוז ההצלחה שלך עד עכשיו.
            </p>
          </section>
        )}

        <section className="mb-5">
          <Link
            to="/c/$courseId/quiz/$mode"
            params={{ courseId, mode: "all" }}
            search={{ feedback: mode }}
            className="block bg-gradient-to-l from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white rounded-xl p-5 shadow-md transition active:scale-[0.99]"
          >
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="text-xl sm:text-2xl font-bold">
                  כל {total} השאלות
                </div>
                <div className="text-blue-100 text-sm">מעורבבות מכל המבחנים</div>
              </div>
              <div className="text-3xl opacity-70">←</div>
            </div>
          </Link>
        </section>

        <section className="mb-5">
          <h2 className="text-sm font-bold text-slate-700 dark:text-slate-200 mb-2 px-1">
            מבחנים בנפרד
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {exams.map((e) => {
              const n = e.questions.length;
              const mastered = e.questions.filter((q) => (stats[`${e.id}-${q.num}`]?.[0] ?? 0) > 0).length;
              const scores = history.filter((h) => h.mode === e.id).map((h) => h.pct);
              const best = scores.length ? Math.max(...scores) : null;
              const open = inProgress.find((x) => x.mode === e.id);
              return (
              <Link
                key={e.id}
                to="/c/$courseId/quiz/$mode"
                params={{ courseId, mode: e.id }}
                search={{ feedback: mode }}
                className="block min-w-0 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 rounded-lg p-3 shadow-sm transition active:scale-[0.99]"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="font-semibold text-sm text-slate-900 dark:text-slate-100">
                      {e.label}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      {n} שאלות · שיא: {best === null ? "—" : `${best}%`}
                    </div>
                  </div>
                  <div className="shrink-0 text-xl text-slate-300 dark:text-slate-500">←</div>
                </div>
                <div
                  className="mt-2 h-1.5 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden"
                  role="progressbar"
                  aria-valuemin={0}
                  aria-valuemax={n}
                  aria-valuenow={mastered}
                  aria-label={`התקדמות ב${e.label}`}
                >
                  <div
                    className="h-full bg-emerald-500 transition-all"
                    style={{ width: `${n ? (mastered / n) * 100 : 0}%` }}
                  />
                </div>
                <div className="mt-1 flex items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                  <span>
                    {mastered}/{n} נענו נכון
                  </span>
                  {open && (
                    <span className="font-bold text-amber-600 dark:text-amber-400">
                      המשך משאלה {open.p.idx + 1}
                    </span>
                  )}
                </div>
              </Link>
              );
            })}
          </div>
        </section>

        {history.length > 0 && (
          <section className="mb-5">
            <div className="flex items-center justify-between mb-2 px-1">
              <h2 className="text-sm font-bold text-slate-700 dark:text-slate-200 flex items-center gap-2">
                <History className="h-4 w-4" /> היסטוריית מבחנים
              </h2>
              <button
                onClick={() => {
                  if (confirm("למחוק את כל ההיסטוריה?")) {
                    clearHistory(courseId);
                    setHistory([]);
                  }
                }}
                className="text-xs text-slate-500 hover:text-rose-500"
              >
                נקה
              </button>
            </div>
            <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 divide-y divide-slate-100 dark:divide-slate-700 overflow-hidden">
              {history.slice(0, 8).map((h, i) => (
                <div key={i} className="flex items-center gap-3 p-3">
                  <div
                    className={`h-10 w-14 rounded-lg grid place-items-center text-white font-bold text-sm shrink-0 ${
                      h.pct >= 80 ? "bg-emerald-500" : h.pct >= 60 ? "bg-blue-500" : "bg-rose-500"
                    }`}
                  >
                    {h.pct}%
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                      {h.title}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      {h.correct}/{h.total} · {new Date(h.date).toLocaleDateString("he-IL")}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        <footer className="mt-6 text-center text-xs text-slate-400 dark:text-slate-500 pb-6">
          <p>ניתן להתקין כאפליקציה מהדפדפן (הוסף למסך הבית).</p>
        </footer>
      </div>
    </div>
  );
}

function StatCard({
  label,
  value,
  color,
  extra,
}: {
  label: string;
  value: number;
  color: "amber" | "rose" | "indigo";
  extra?: string;
}) {
  const styles = {
    amber: "from-amber-400 to-orange-500",
    rose: "from-rose-400 to-red-500",
    indigo: "from-indigo-400 to-blue-500",
  }[color];
  return (
    <div className={`rounded-xl bg-gradient-to-br ${styles} text-white p-3 shadow-sm`}>
      <div className="text-2xl font-extrabold leading-none">{value}</div>
      <div className="text-xs opacity-90 mt-1">{label}</div>
      {extra && <div className="text-[10px] opacity-80 mt-0.5">{extra}</div>}
    </div>
  );
}

function ModeChip({
  active,
  onClick,
  label,
  desc,
}: {
  active: boolean;
  onClick: () => void;
  label: string;
  desc: string;
}) {
  return (
    <button
      onClick={onClick}
      className={`text-right p-3 rounded-lg border-2 transition ${
        active
          ? "border-blue-500 bg-blue-50 dark:bg-blue-950/40"
          : "border-slate-200 dark:border-slate-600 hover:border-slate-300"
      }`}
    >
      <div className="font-semibold text-slate-900 dark:text-slate-100 text-sm">{label}</div>
      <div className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">{desc}</div>
    </button>
  );
}

function SpecialCard({
  courseId,
  mode,
  feedback,
  disabled,
  icon,
  title,
  count,
  gradient,
}: {
  courseId: string;
  mode: string;
  feedback: "immediate" | "final";
  disabled: boolean;
  icon: React.ReactNode;
  title: string;
  count: number;
  gradient: string;
}) {
  const content = (
    <div
      className={`bg-gradient-to-l ${gradient} text-white rounded-xl p-4 shadow-sm flex items-center gap-3 ${
        disabled ? "opacity-50 grayscale" : "active:scale-[0.99]"
      }`}
    >
      <div className="shrink-0">{icon}</div>
      <div className="flex-1 min-w-0">
        <div className="font-bold text-sm">{title}</div>
        <div className="text-xs opacity-90">{count} שאלות</div>
      </div>
      <div className="text-xl opacity-70">←</div>
    </div>
  );
  if (disabled) return content;
  return (
    <Link to="/c/$courseId/quiz/$mode" params={{ courseId, mode }} search={{ feedback }}>
      {content}
    </Link>
  );
}
