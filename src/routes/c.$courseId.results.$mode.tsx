import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { Check, ChevronLeft, ChevronRight, ClipboardList, Flag, List, Repeat, RotateCw, Star, Target, X } from "lucide-react";
import { simScore, type QuizQuestion } from "@/lib/quiz";
import { isMarked, loadLastResult, toggleMarked } from "@/lib/storage";
import { TopBar } from "@/components/TopBar";
import { EmptyState } from "@/components/EmptyState";
import { LEVEL_BG, LEVEL_TEXT, levelOf, ProgressRing } from "@/components/ProgressRing";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/c/$courseId/results/$mode")({
  component: ResultsPage,
});

const LETTERS = ["א", "ב", "ג", "ד"];

type Payload = {
  courseId: string;
  mode: string;
  title: string;
  feedback: "immediate" | "final";
  questions: QuizQuestion[];
  answers: (number | null)[];
};

function ResultsPage() {
  const { courseId, mode } = Route.useParams();
  const [data, setData] = useState<Payload | null>(null);
  const [view, setView] = useState<"single" | "list">("single");
  const [filter, setFilter] = useState<"all" | "wrong">("all");
  const [idx, setIdx] = useState(0);
  const [marks, setMarks] = useState<Record<string, boolean>>({});

  useEffect(() => {
    // Prefer sessionStorage (freshest), fall back to persisted last result
    // so the results page survives a browser refresh.
    let payload: Payload | null = null;
    try {
      const raw = sessionStorage.getItem("quiz-results");
      if (raw) {
        const d = JSON.parse(raw) as Payload;
        if (d.courseId === courseId && d.mode === mode) payload = d;
      }
    } catch {
      /* ignore */
    }
    if (!payload) {
      const saved = loadLastResult(courseId, mode);
      if (saved) {
        payload = {
          courseId,
          mode,
          title: saved.title,
          feedback: saved.feedback,
          questions: saved.questions,
          answers: saved.answers,
        };
      }
    }
    if (payload) {
      setData(payload);
      const m: Record<string, boolean> = {};
      payload.questions.forEach((q) => (m[q.key] = isMarked(courseId, q.key)));
      setMarks(m);
      // After a simulation, open straight on the mistakes.
      const hasWrong = payload.questions.some((q, i) => {
        const sel = payload.answers[i];
        return sel == null || !q.options[sel]?.isCorrect;
      });
      if (mode === "sim" && hasWrong) {
        setView("list");
        setFilter("wrong");
      }
    }
  }, [courseId, mode]);

  const rows = useMemo(() => {
    if (!data) return [];
    return data.questions.map((q, i) => {
      const sel = data.answers[i];
      const isCorrect = sel !== null && !!q.options[sel]?.isCorrect;
      return { q, sel, isCorrect, i };
    });
  }, [data]);

  // Where the mistakes are: by topic when the course has topics, otherwise by exam.
  const breakdown = useMemo(() => {
    const byTopic = rows.some((r) => r.q.topic);
    const groups = new Map<string, { name: string; total: number; correct: number }>();
    for (const r of rows) {
      const name = byTopic ? (r.q.topic ?? "ללא נושא") : r.q.examLabel;
      const g = groups.get(name) ?? { name, total: 0, correct: 0 };
      g.total++;
      if (r.isCorrect) g.correct++;
      groups.set(name, g);
    }
    const list = Array.from(groups.values()).sort(
      (a, b) => b.total - b.correct - (a.total - a.correct) || a.correct / a.total - b.correct / b.total,
    );
    return { byTopic, list };
  }, [rows]);

  if (!data) {
    return (
      <div className="app-page" data-course={courseId} dir="rtl">
        <TopBar title="תוצאות" backTo={{ to: "/c/$courseId", params: { courseId } }} />
        <EmptyState
          icon={<ClipboardList className="h-7 w-7" />}
          title="אין תוצאות להצגה"
          text="סיים מבחן או סימולציה, והתוצאות יופיעו כאן."
        >
          <Link
            to="/c/$courseId"
            params={{ courseId }}
            className="press min-h-11 rounded-xl bg-primary px-5 py-2.5 text-sm font-bold text-primary-foreground"
          >
            חזרה לדף הקורס
          </Link>
        </EmptyState>
      </div>
    );
  }

  const total = data.questions.length;
  const correct = rows.filter((r) => r.isCorrect).length;
  const wrong = total - correct;
  const unanswered = rows.filter((r) => r.sel === null).length;
  const pct = Math.round((correct / total) * 100);
  const isSim = mode === "sim";
  const wrongRows = rows.filter((r) => !r.isCorrect);
  const shown = filter === "wrong" ? wrongRows : rows;
  const level = levelOf(pct);
  const verdict = pct >= 80 ? "מצוין!" : pct >= 60 ? "עובר — אפשר לשפר" : "צריך עוד תרגול";

  function toggleStar(key: string) {
    const now = toggleMarked(courseId, key);
    setMarks((m) => ({ ...m, [key]: now }));
  }

  const cur = rows[idx];
  const tab = (active: boolean) =>
    cn(
      "press flex min-h-11 items-center gap-1.5 rounded-xl px-3.5 text-sm font-bold",
      active ? "bg-foreground text-background" : "border border-border bg-card text-foreground",
    );

  return (
    <div className="app-page pb-12" data-course={courseId} dir="rtl">
      <TopBar title="תוצאות" backTo={{ to: "/c/$courseId", params: { courseId } }} />
      <div className="mx-auto max-w-3xl px-3 py-4">
        {/* Score */}
        <section className="surface animate-rise p-5 text-center sm:p-7">
          <div className="truncate text-sm font-bold text-muted-foreground">{data.title}</div>
          <div className="mt-4 flex justify-center">
            <ProgressRing value={pct} size={164} stroke={14} className={LEVEL_TEXT[level]}>
              <span className="flex flex-col items-center leading-none text-foreground" data-score>
                {isSim ? (
                  <>
                    <span className="text-5xl font-extrabold tabular-nums">{simScore(correct, total)}</span>
                    <span className="mt-1.5 text-xs font-bold text-muted-foreground">מתוך 100</span>
                  </>
                ) : (
                  <>
                    <span className="text-5xl font-extrabold tabular-nums">{pct}%</span>
                    <span className="mt-1.5 text-xs font-bold text-muted-foreground">הצלחה</span>
                  </>
                )}
              </span>
            </ProgressRing>
          </div>
          <div className={cn("mt-4 text-lg font-extrabold", LEVEL_TEXT[level])}>{verdict}</div>
          <div className="mt-0.5 text-sm text-muted-foreground">
            {correct} מתוך {total} תשובות נכונות
          </div>

          <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-4">
            <SummaryBox label="סך הכול" value={String(total)} tone="neutral" />
            <SummaryBox label="נכונות" value={String(correct)} tone="success" />
            <SummaryBox label="טעויות" value={String(wrong)} tone="danger" />
            <SummaryBox label="ללא תשובה" value={String(unanswered)} tone="neutral" />
          </div>

          <div className="mt-5 grid grid-cols-1 gap-2 sm:grid-cols-2">
            {wrongRows.length > 0 ? (
              <Link
                to="/c/$courseId/quiz/$mode"
                params={{ courseId, mode: "wrong" }}
                search={{ feedback: isSim ? "immediate" : data.feedback }}
                className="press flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-danger px-4 text-sm font-extrabold text-on-accent shadow-soft"
              >
                <Target className="h-4 w-4" /> תרגל את הטעויות ({wrongRows.length})
              </Link>
            ) : (
              <div className="flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-success-soft px-4 text-sm font-extrabold text-success-ink">
                <Check className="h-4 w-4" /> בלי טעויות!
              </div>
            )}
            <Link
              to="/c/$courseId/quiz/$mode"
              params={{ courseId, mode }}
              search={{ feedback: data.feedback }}
              className="press flex min-h-12 items-center justify-center gap-2 rounded-2xl border border-border bg-card px-4 text-sm font-extrabold text-foreground"
            >
              <RotateCw className="h-4 w-4" /> נסה שוב
            </Link>
          </div>
        </section>

        {/* Breakdown */}
        {breakdown.list.length > 1 && (
          <section className="surface mt-4 p-4 sm:p-5" aria-label="פילוח תוצאות">
            <h2 className="text-base font-extrabold text-foreground">
              {breakdown.byTopic ? "פילוח לפי נושא" : "פילוח לפי מבחן"}
            </h2>
            <p className="mb-3 text-xs text-muted-foreground">איפה טעית — מהחלש אל החזק</p>
            <ul className="space-y-3">
              {breakdown.list.map((g) => {
                const gp = Math.round((g.correct / g.total) * 100);
                const miss = g.total - g.correct;
                return (
                  <li key={g.name} data-breakdown>
                    <div className="flex items-baseline justify-between gap-3 text-sm">
                      <span className="min-w-0 truncate font-bold text-foreground">{g.name}</span>
                      <span className="shrink-0 text-xs tabular-nums text-muted-foreground">
                        {g.correct}/{g.total}
                        {miss > 0 && <span className="font-bold text-danger"> · {miss} טעויות</span>}
                      </span>
                    </div>
                    <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-muted">
                      <div className={cn("h-full rounded-full", LEVEL_BG[levelOf(gp)])} style={{ width: `${gp}%` }} />
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>
        )}

        {/* Question map */}
        <section className="surface mt-4 p-3.5">
          <div className="eyebrow mb-2">מפת שאלות — לחץ לניווט</div>
          <div className="grid grid-cols-8 gap-1.5 sm:grid-cols-12">
            {rows.map((r) => {
              const isCur = view === "single" && r.i === idx;
              return (
                <button
                  key={r.q.key}
                  onClick={() => {
                    setIdx(r.i);
                    setView("single");
                  }}
                  className={cn(
                    "aspect-square rounded-lg text-[11px] font-extrabold text-on-accent",
                    r.isCorrect ? "bg-success" : "bg-danger",
                    isCur && "ring-2 ring-ring ring-offset-2 ring-offset-card",
                  )}
                  aria-label={`שאלה ${r.i + 1} — ${r.isCorrect ? "נכון" : "שגוי"}`}
                >
                  {r.i + 1}
                </button>
              );
            })}
          </div>
        </section>

        <div className="mt-4 flex flex-wrap gap-2">
          <button onClick={() => setView("single")} className={tab(view === "single")}>
            שאלה אחר שאלה
          </button>
          <button onClick={() => setView("list")} className={tab(view === "list")}>
            <List className="h-4 w-4" /> רשימה
          </button>
        </div>

        {view === "single" && cur ? (
          <div className="mt-3">
            <QuestionCard
              q={cur.q}
              sel={cur.sel}
              isCorrect={cur.isCorrect}
              index={cur.i}
              starred={!!marks[cur.q.key]}
              onToggleStar={() => toggleStar(cur.q.key)}
            />
            <div className="mt-3 flex items-center gap-2">
              <button
                onClick={() => setIdx((v) => Math.max(0, v - 1))}
                disabled={idx === 0}
                className="press flex min-h-12 flex-1 items-center justify-center gap-1 rounded-2xl border border-border bg-card text-sm font-bold text-foreground disabled:opacity-40"
              >
                <ChevronRight className="h-4 w-4" /> הקודמת
              </button>
              <div className="shrink-0 px-2 text-sm tabular-nums text-muted-foreground">
                {idx + 1} / {total}
              </div>
              <button
                onClick={() => setIdx((v) => Math.min(total - 1, v + 1))}
                disabled={idx === total - 1}
                className="press bg-course-gradient flex min-h-12 flex-1 items-center justify-center gap-1 rounded-2xl text-sm font-extrabold text-on-accent disabled:opacity-40"
              >
                הבאה <ChevronLeft className="h-4 w-4" />
              </button>
            </div>
          </div>
        ) : (
          <div className="mt-3">
            <div className="mb-3 flex gap-2">
              <button onClick={() => setFilter("all")} className={tab(filter === "all")}>
                הכול ({total})
              </button>
              <button onClick={() => setFilter("wrong")} className={tab(filter === "wrong")}>
                טעויות ({wrongRows.length})
              </button>
            </div>
            <div className="space-y-3">
              {shown.map((r) => (
                <QuestionCard
                  key={r.q.key}
                  q={r.q}
                  sel={r.sel}
                  isCorrect={r.isCorrect}
                  index={r.i}
                  starred={!!marks[r.q.key]}
                  onToggleStar={() => toggleStar(r.q.key)}
                />
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function SummaryBox({ label, value, tone }: { label: string; value: string; tone: "success" | "danger" | "neutral" }) {
  const toneClasses = {
    success: "bg-success-soft text-success-ink",
    danger: "bg-danger-soft text-danger-ink",
    neutral: "bg-muted text-foreground",
  };
  return (
    <div className={cn("rounded-2xl p-3 text-center", toneClasses[tone])}>
      <div className="text-2xl font-extrabold tabular-nums leading-none">{value}</div>
      <div className="mt-1 text-xs font-medium opacity-80">{label}</div>
    </div>
  );
}

function QuestionCard({
  q,
  sel,
  isCorrect,
  index,
  starred,
  onToggleStar,
}: {
  q: QuizQuestion;
  sel: number | null;
  isCorrect: boolean;
  index: number;
  starred: boolean;
  onToggleStar: () => void;
}) {
  return (
    <div className={cn("surface border-2 p-3.5 sm:p-4", isCorrect ? "border-success/40" : "border-danger/50")} data-review data-qkey={q.key}>
      <div className="mb-2 flex items-start justify-between gap-2 text-xs">
        <div className="min-w-0 text-muted-foreground">
          <div>
            {q.examLabel} · #{q.num}
          </div>
          {(q.topic || (q.seenIn ?? 1) >= 2) && (
            <div className="mt-1 flex flex-wrap gap-1.5">
              {q.topic && (
                <span className="rounded-full bg-course-soft px-2 py-0.5 text-[10px] font-bold text-course-ink">{q.topic}</span>
              )}
              {(q.seenIn ?? 1) >= 2 && (
                <span className="inline-flex items-center gap-1 rounded-full bg-warning-soft px-2 py-0.5 text-[10px] font-bold text-warning-ink">
                  <Repeat className="h-3 w-3" /> הופיעה ב-{q.seenIn} מבחנים
                </span>
              )}
            </div>
          )}
        </div>
        <div className="flex shrink-0 items-center gap-1">
          <span
            className={cn(
              "flex items-center gap-1 rounded-full px-2 py-1 text-[11px] font-extrabold text-on-accent",
              isCorrect ? "bg-success" : "bg-danger",
            )}
          >
            {!isCorrect && <Flag className="h-3 w-3" />}
            {isCorrect ? "נכון" : "שגוי"}
          </span>
          <button
            onClick={onToggleStar}
            className={cn("grid h-10 w-10 place-items-center rounded-xl", starred ? "text-warning" : "text-muted-foreground")}
            aria-label="סמן"
            aria-pressed={starred}
          >
            <Star className={cn("h-5 w-5", starred && "fill-current")} />
          </button>
        </div>
      </div>
      <div className="mb-3 flex gap-1.5 text-[0.95rem] font-bold leading-relaxed text-foreground sm:text-base">
        <span className="shrink-0 tabular-nums">{index + 1}.</span>
        <span dir="auto" className="bidi-text min-w-0 flex-1">
          {q.text}
        </span>
      </div>
      <div className="space-y-1.5 text-sm">
        {q.options.map((opt, j) => {
          const isUserPick = sel === j;
          return (
            <div
              key={j}
              data-correct={opt.isCorrect ? "" : undefined}
              className={cn(
                "flex items-start gap-2 rounded-xl p-2.5",
                opt.isCorrect
                  ? "bg-success-soft text-success-ink"
                  : isUserPick
                    ? "bg-danger-soft text-danger-ink"
                    : "text-muted-foreground",
              )}
            >
              <span
                className={cn(
                  "grid h-6 w-6 shrink-0 place-items-center rounded-full text-xs font-extrabold",
                  opt.isCorrect ? "bg-success text-on-accent" : isUserPick ? "bg-danger text-on-accent" : "bg-muted text-foreground",
                )}
              >
                {opt.isCorrect ? <Check className="h-4 w-4" strokeWidth={3} /> : isUserPick ? <X className="h-4 w-4" strokeWidth={3} /> : LETTERS[j]}
              </span>
              <span dir="auto" className="bidi-text min-w-0 flex-1 leading-relaxed">
                {opt.text}
              </span>
              {isUserPick && <span className="shrink-0 text-[11px] font-extrabold">הבחירה שלך</span>}
              {opt.isCorrect && !isUserPick && <span className="shrink-0 text-[11px] font-extrabold">נכונה</span>}
            </div>
          );
        })}
        {sel === null && <div className="text-xs italic text-muted-foreground">לא ענית על שאלה זו</div>}
      </div>
    </div>
  );
}
