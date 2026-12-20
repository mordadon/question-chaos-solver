import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState, type ReactNode } from "react";
import {
  ChevronLeft,
  History,
  Layers,
  PlayCircle,
  Repeat,
  Search,
  Shapes,
  Star,
  Timer,
  Trash2,
  Trophy,
  Upload,
  XCircle,
} from "lucide-react";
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
import { courseProgress, pctOf } from "@/lib/summary";
import { TopBar } from "@/components/TopBar";
import { CourseIcon } from "@/components/CourseIcon";
import { EmptyState } from "@/components/EmptyState";
import { LEVEL_BG, LEVEL_SOFT, LEVEL_TEXT, levelOf, ProgressBar, ProgressRing } from "@/components/ProgressRing";
import { cn } from "@/lib/utils";

function CourseMissing() {
  return (
    <div className="app-page" dir="rtl">
      <EmptyState icon={<Search className="h-7 w-7" />} title="הקורס לא נמצא" text="ייתכן שהכתובת שגויה או שהקורס הוסר.">
        <Link to="/" className="min-h-11 rounded-xl bg-primary px-5 py-2.5 text-sm font-bold text-primary-foreground">
          לרשימת הקורסים
        </Link>
      </EmptyState>
    </div>
  );
}

export const Route = createFileRoute("/c/$courseId/")({
  component: CourseHome,
  notFoundComponent: () => <CourseMissing />,
});

function CourseHome() {
  const { courseId } = Route.useParams();
  const course = getCourse(courseId);
  if (!course) return <CourseMissing />;
  return <CourseDashboard courseId={courseId} label={course.label} allowUpload={course.allowUpload !== false} />;
}

function CourseDashboard({ courseId, label, allowUpload }: { courseId: string; label: string; allowUpload: boolean }) {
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

  const avg = history.length > 0 ? Math.round(history.reduce((s, h) => s + h.pct, 0) / history.length) : null;
  const prog = courseProgress(courseId, stats);
  const masteredPct = pctOf(prog.mastered, prog.total) ?? 0;
  const latest = inProgress[0];
  const others = inProgress.slice(1, 4);

  // Weakest topic first; topics not practised yet come last.
  const topicRows = topics
    .map((t) => {
      let c = 0;
      let n = 0;
      for (const k of t.keys) {
        const s = stats[k];
        if (s) {
          c += s[0];
          n += s[1];
        }
      }
      return { t, pct: pctOf(c, n) };
    })
    .sort((a, b) => (a.pct ?? 101) - (b.pct ?? 101));

  return (
    <div className="app-page" data-course={courseId} dir="rtl">
      <TopBar title={label} showCourseSwitch />

      <div className="mx-auto max-w-4xl px-3 pb-10 pt-4 sm:pt-6">
        {/* Course header */}
        <header className="surface mb-4 p-4 sm:p-5">
          <div className="flex items-center gap-3">
            <CourseIcon courseId={courseId} className="h-14 w-14" />
            <div className="min-w-0 flex-1">
              <h1 className="text-2xl font-extrabold leading-tight text-foreground sm:text-3xl">{label}</h1>
              <p className="mt-0.5 text-sm text-muted-foreground">
                {total} שאלות · {exams.length} מבחנים
              </p>
            </div>
          </div>
          <div className="mt-4">
            <ProgressBar value={masteredPct} label="התקדמות בקורס" />
            <div className="mt-1.5 flex items-center justify-between text-xs text-muted-foreground">
              <span>
                {prog.mastered} מתוך {total} נענו נכון
              </span>
              <span className="font-bold text-course-ink">{masteredPct}%</span>
            </div>
          </div>
          <dl className="mt-4 grid grid-cols-3 gap-2 text-center">
            <MiniStat label="ציון ממוצע" value={avg === null ? "—" : `${avg}%`} />
            <MiniStat label="מסומנות" value={String(marked.length)} />
            <MiniStat label="טעויות" value={String(wrong.length)} />
          </dl>
        </header>

        {/* Main actions */}
        <section className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-2" aria-label="פעולות ראשיות">
          {latest ? (
            <Link
              to="/c/$courseId/quiz/$mode"
              params={{ courseId, mode: latest.mode }}
              search={{ feedback: latest.p.feedback, resume: 1 }}
              className="press bg-course-gradient block rounded-3xl p-5 text-on-accent shadow-lift"
            >
              <div className="flex items-center gap-3">
                <PlayCircle className="h-10 w-10 shrink-0" />
                <div className="min-w-0 flex-1">
                  <div className="text-xl font-extrabold leading-tight">המשך מאיפה שעצרתי</div>
                  <div className="mt-0.5 truncate text-sm opacity-90">{latest.p.title}</div>
                </div>
                <ChevronLeft className="h-6 w-6 shrink-0 opacity-80" />
              </div>
              <div className="mt-4 h-2 overflow-hidden rounded-full bg-on-accent/25">
                <div
                  className="h-full rounded-full bg-on-accent"
                  style={{ width: `${((latest.p.idx + 1) / latest.p.questions.length) * 100}%` }}
                />
              </div>
              <div className="mt-1.5 text-xs opacity-90">
                שאלה {latest.p.idx + 1} מתוך {latest.p.questions.length}
              </div>
            </Link>
          ) : (
            <Link
              to="/c/$courseId/quiz/$mode"
              params={{ courseId, mode: "all" }}
              search={{ feedback: mode }}
              className="press bg-course-gradient block rounded-3xl p-5 text-on-accent shadow-lift"
            >
              <div className="flex items-center gap-3">
                <PlayCircle className="h-10 w-10 shrink-0" />
                <div className="min-w-0 flex-1">
                  <div className="text-xl font-extrabold leading-tight">התחל לתרגל</div>
                  <div className="mt-0.5 text-sm opacity-90">אין תרגול פתוח — כל {total} השאלות מעורבבות</div>
                </div>
                <ChevronLeft className="h-6 w-6 shrink-0 opacity-80" />
              </div>
            </Link>
          )}

          <Link
            to="/c/$courseId/quiz/$mode"
            params={{ courseId, mode: "sim" }}
            search={{ feedback: "final" }}
            className="press bg-ink-gradient block rounded-3xl p-5 text-on-accent shadow-lift"
          >
            <div className="flex items-center gap-3">
              <Timer className="h-10 w-10 shrink-0" />
              <div className="min-w-0 flex-1">
                <div className="text-xl font-extrabold leading-tight">סימולציית מבחן</div>
                <div className="mt-0.5 text-sm opacity-85">
                  {Math.min(SIM_QUESTIONS, total)} שאלות · {SIM_MINUTES} דקות · ציון מתוך 100
                </div>
              </div>
              <ChevronLeft className="h-6 w-6 shrink-0 opacity-80" />
            </div>
            <div className="mt-4 text-xs opacity-80">בלי משוב עד ההגשה · הטעויות עוברות לתרגול טעויות</div>
          </Link>
        </section>

        {others.length > 0 && (
          <section className="mb-4 space-y-2" aria-label="תרגולים פתוחים נוספים">
            {others.map(({ mode: m, p }) => (
              <div key={m} className="surface flex items-center gap-2 p-2.5 pr-4">
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-bold text-foreground">{p.title}</div>
                  <div className="text-xs text-muted-foreground">
                    שאלה {p.idx + 1} מתוך {p.questions.length}
                  </div>
                </div>
                <Link
                  to="/c/$courseId/quiz/$mode"
                  params={{ courseId, mode: m }}
                  search={{ feedback: p.feedback, resume: 1 }}
                  className="press grid min-h-11 place-items-center rounded-xl bg-course-soft px-4 text-sm font-bold text-course-ink"
                >
                  המשך
                </Link>
                <button
                  onClick={() => {
                    clearProgress(courseId, m);
                    setInProgress(listInProgress(courseId));
                  }}
                  className="grid h-11 w-11 place-items-center rounded-xl text-muted-foreground hover:bg-danger-soft hover:text-danger-ink"
                  aria-label={`מחק את ${p.title}`}
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </section>
        )}

        {/* Feedback mode */}
        <section className="mb-4" aria-label="מצב משוב">
          <div className="surface grid grid-cols-2 gap-1 p-1">
            <ModeToggle active={mode === "immediate"} onClick={() => setMode("immediate")} label="תשובה מיידית" desc="משוב אחרי כל שאלה" />
            <ModeToggle active={mode === "final"} onClick={() => setMode("final")} label="בחינה מלאה" desc="ציון בסוף" />
          </div>
        </section>

        {/* Practice modes */}
        <h2 className="mb-2.5 px-1 text-lg font-extrabold text-foreground">מצבי תרגול</h2>
        <section className="mb-6 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
          {topics.length > 0 && (
            <a href="#topics" className={modeCardCls}>
              <ModeCardBody icon={<Shapes className="h-5 w-5" />} title="לפי נושא" sub={`${topics.length} נושאים`} />
            </a>
          )}
          {repeated > 0 && (
            <ModeCard courseId={courseId} mode="repeat" feedback={mode}>
              <ModeCardBody icon={<Repeat className="h-5 w-5" />} title="שאלות חוזרות" sub={`${repeated} שאלות`} />
            </ModeCard>
          )}
          <ModeCard courseId={courseId} mode="wrong" feedback={mode} disabled={wrong.length === 0}>
            <ModeCardBody
              icon={<XCircle className="h-5 w-5" />}
              tone="danger"
              title="תרגול טעויות"
              sub={wrong.length === 0 ? "אין טעויות שמורות" : `${wrong.length} שאלות`}
            />
          </ModeCard>
          <ModeCard courseId={courseId} mode="starred" feedback={mode} disabled={marked.length === 0}>
            <ModeCardBody
              icon={<Star className="h-5 w-5 fill-current" />}
              tone="warning"
              title="מסומנות"
              sub={marked.length === 0 ? "סמן שאלות בכוכב" : `${marked.length} שאלות`}
            />
          </ModeCard>
          <ModeCard courseId={courseId} mode="all" feedback={mode}>
            <ModeCardBody icon={<Layers className="h-5 w-5" />} title="כל השאלות" sub={`${total} מעורבבות`} />
          </ModeCard>
          <Link to="/c/$courseId/browse" params={{ courseId }} className={modeCardCls}>
            <ModeCardBody icon={<Search className="h-5 w-5" />} title="חיפוש שאלות" sub="לפי מילה, מבחן או נושא" />
          </Link>
          {allowUpload && (
            <Link to="/c/$courseId/upload" params={{ courseId }} className={modeCardCls}>
              <ModeCardBody icon={<Upload className="h-5 w-5" />} title="העלה מבחן חדש (PDF)" sub="סימון תשובות לפי המאגר" />
            </Link>
          )}
        </section>

        {/* Topics */}
        {topicRows.length > 0 && (
          <section id="topics" className="mb-6 scroll-mt-16">
            <div className="mb-2.5 flex items-baseline justify-between gap-2 px-1">
              <h2 className="text-lg font-extrabold text-foreground">תרגול לפי נושא</h2>
              <span className="text-xs text-muted-foreground">החלש ביותר ראשון</span>
            </div>
            <div className="flex flex-wrap gap-2">
              {topicRows.map(({ t, pct }) => {
                const lv = levelOf(pct);
                return (
                  <Link
                    key={t.name}
                    to="/c/$courseId/quiz/$mode"
                    params={{ courseId, mode: `topic-${t.index}` }}
                    search={{ feedback: mode }}
                    data-topic
                    data-pct={pct ?? ""}
                    className="press inline-flex min-h-12 max-w-full items-center gap-2.5 rounded-full border border-border bg-card py-1.5 pl-4 pr-1.5 shadow-soft hover:border-course"
                  >
                    <ProgressRing value={pct ?? 0} size={36} stroke={4} className={LEVEL_TEXT[lv]}>
                      <span className="text-[10px] font-extrabold tabular-nums text-foreground">
                        {pct === null ? "—" : pct}
                      </span>
                    </ProgressRing>
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-bold leading-tight text-foreground">{t.name}</span>
                      <span className="block text-[11px] leading-tight text-muted-foreground">
                        {t.count} שאלות · {pct === null ? "טרם תורגל" : `${pct}% הצלחה`}
                      </span>
                    </span>
                  </Link>
                );
              })}
            </div>
          </section>
        )}

        {/* Exams */}
        <h2 className="mb-2.5 px-1 text-lg font-extrabold text-foreground">מבחנים</h2>
        <section className="mb-6 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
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
                data-exam
                className="surface press block min-w-0 p-3.5 hover:shadow-lift"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-sm font-bold leading-snug text-foreground">{e.label}</div>
                    <div className="mt-0.5 text-xs text-muted-foreground">{n} שאלות</div>
                  </div>
                  <span
                    className={cn(
                      "inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-1 text-[11px] font-extrabold tabular-nums",
                      LEVEL_SOFT[levelOf(best)],
                    )}
                  >
                    <Trophy className="h-3 w-3" />
                    שיא: {best === null ? "—" : `${best}%`}
                  </span>
                </div>
                <ProgressBar value={n ? (mastered / n) * 100 : 0} label={`התקדמות ב${e.label}`} className="mt-3" />
                <div className="mt-1.5 flex items-center justify-between gap-2 text-[11px] text-muted-foreground">
                  <span>
                    {mastered}/{n} נענו נכון
                  </span>
                  {open && <span className="font-bold text-course-ink">המשך משאלה {open.p.idx + 1}</span>}
                </div>
              </Link>
            );
          })}
        </section>

        {/* History */}
        <section className="mb-5">
          <div className="mb-2.5 flex items-center justify-between px-1">
            <h2 className="flex items-center gap-2 text-lg font-extrabold text-foreground">
              <History className="h-4 w-4" /> היסטוריית מבחנים
            </h2>
            {history.length > 0 && (
              <button
                onClick={() => {
                  if (confirm("למחוק את כל ההיסטוריה?")) {
                    clearHistory(courseId);
                    setHistory([]);
                  }
                }}
                className="min-h-11 px-2 text-xs font-bold text-muted-foreground hover:text-danger"
              >
                נקה
              </button>
            )}
          </div>
          {history.length === 0 ? (
            <div className="surface px-4 py-6 text-center text-sm text-muted-foreground">
              עדיין אין תוצאות. סיים מבחן או סימולציה והציון יופיע כאן.
            </div>
          ) : (
            <div className="surface divide-y divide-border overflow-hidden">
              {history.slice(0, 8).map((h, i) => (
                <div key={i} className="flex items-center gap-3 p-3">
                  <div
                    className={cn(
                      "grid h-10 w-14 shrink-0 place-items-center rounded-xl text-sm font-extrabold tabular-nums text-on-accent",
                      LEVEL_BG[levelOf(h.pct)],
                    )}
                  >
                    {h.pct}%
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-bold text-foreground">{h.title}</div>
                    <div className="text-xs text-muted-foreground">
                      {h.correct}/{h.total} · {new Date(h.date).toLocaleDateString("he-IL")}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

function MiniStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl bg-muted px-2 py-2.5">
      <dd className="text-xl font-extrabold tabular-nums leading-none text-foreground">{value}</dd>
      <dt className="mt-1 text-[11px] font-medium text-muted-foreground">{label}</dt>
    </div>
  );
}

function ModeToggle({ active, onClick, label, desc }: { active: boolean; onClick: () => void; label: string; desc: string }) {
  return (
    <button
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        "min-h-12 rounded-xl px-3 py-2 text-center transition-colors",
        active ? "bg-course-soft text-course-ink" : "text-muted-foreground hover:bg-muted",
      )}
    >
      <div className="text-sm font-extrabold">{label}</div>
      <div className="text-[11px] opacity-85">{desc}</div>
    </button>
  );
}

const modeCardCls = "surface press block min-w-0 p-3.5 hover:shadow-lift";

function ModeCardBody({
  icon,
  title,
  sub,
  tone = "course",
}: {
  icon: ReactNode;
  title: string;
  sub: string;
  tone?: "course" | "danger" | "warning";
}) {
  const tile = {
    course: "bg-course-soft text-course-ink",
    danger: "bg-danger-soft text-danger-ink",
    warning: "bg-warning-soft text-warning-ink",
  }[tone];
  return (
    <>
      <span className={cn("mb-2.5 grid h-10 w-10 place-items-center rounded-xl", tile)}>{icon}</span>
      <span className="block text-sm font-extrabold leading-tight text-foreground">{title}</span>
      <span className="mt-0.5 block text-xs leading-snug text-muted-foreground">{sub}</span>
    </>
  );
}

function ModeCard({
  courseId,
  mode,
  feedback,
  disabled = false,
  children,
}: {
  courseId: string;
  mode: string;
  feedback: "immediate" | "final";
  disabled?: boolean;
  children: ReactNode;
}) {
  if (disabled) {
    return (
      <div className={cn(modeCardCls, "opacity-55")} aria-disabled="true">
        {children}
      </div>
    );
  }
  return (
    <Link to="/c/$courseId/quiz/$mode" params={{ courseId, mode }} search={{ feedback }} className={modeCardCls}>
      {children}
    </Link>
  );
}
