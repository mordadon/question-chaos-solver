import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { Star, RotateCw, ChevronRight, ChevronLeft, List, Flag, Repeat } from "lucide-react";
import { simScore, type QuizQuestion } from "@/lib/quiz";
import { isMarked, loadLastResult, toggleMarked } from "@/lib/storage";
import { TopBar } from "@/components/TopBar";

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

  if (!data) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4" dir="rtl">
        <div className="text-center">
          <p className="text-slate-700 dark:text-slate-200 mb-4">אין תוצאות להצגה.</p>
          <Link to="/c/$courseId" params={{ courseId }} className="text-blue-600 underline">
            חזרה לדף הקורס
          </Link>
        </div>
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

  function toggleStar(key: string) {
    const now = toggleMarked(courseId, key);
    setMarks((m) => ({ ...m, [key]: now }));
  }

  function jumpTo(i: number) {
    setIdx(i);
    setView("single");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  const cur = rows[idx];

  return (
    <div className="min-h-screen pb-12 overflow-x-hidden" dir="rtl">
      <TopBar title="תוצאות" backTo={{ to: "/c/$courseId", params: { courseId } }} />
      <div className="mx-auto max-w-3xl px-3 py-4">
        <div
          className={`rounded-2xl p-6 sm:p-8 text-center shadow-md text-white ${
            pct >= 80
              ? "bg-gradient-to-l from-emerald-600 to-teal-600"
              : pct >= 60
                ? "bg-gradient-to-l from-blue-600 to-indigo-600"
                : "bg-gradient-to-l from-orange-500 to-rose-500"
          }`}
        >
          <div className="text-sm opacity-90 mb-1 truncate">{data.title}</div>
          {isSim ? (
            <div className="mb-1">
              <span className="text-5xl sm:text-6xl font-extrabold">{simScore(correct, total)}</span>
              <span className="text-lg opacity-90"> מתוך 100</span>
            </div>
          ) : (
            <div className="text-5xl sm:text-6xl font-extrabold mb-1">{pct}%</div>
          )}
          <div className="text-base sm:text-lg">
            {correct} מתוך {total} תשובות נכונות
          </div>
        </div>

        {/* Detailed summary */}
        <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-2">
          <SummaryBox label="סך הכול" value={String(total)} tone="neutral" />
          <SummaryBox label="נכונות" value={String(correct)} tone="success" />
          <SummaryBox label="טעויות" value={String(wrong)} tone="danger" />
          <SummaryBox label="ללא תשובה" value={String(unanswered)} tone="neutral" />
        </div>





        <div className="mt-5 flex flex-wrap gap-2">
          <button
            onClick={() => setView("single")}
            className={`px-3 py-2 rounded-md text-sm font-medium ${
              view === "single"
                ? "bg-slate-900 text-white"
                : "bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-600"
            }`}
          >
            שאלה אחר שאלה
          </button>
          <button
            onClick={() => setView("list")}
            className={`px-3 py-2 rounded-md text-sm font-medium flex items-center gap-1 ${
              view === "list"
                ? "bg-slate-900 text-white"
                : "bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-600"
            }`}
          >
            <List className="h-4 w-4" /> רשימה
          </button>
          {wrongRows.length > 0 && (
            <Link
              to="/c/$courseId/quiz/$mode"
              params={{ courseId, mode: "wrong" }}
              search={{ feedback: data.feedback }}
              className="mr-auto px-3 py-2 rounded-md bg-rose-600 hover:bg-rose-700 text-white text-sm font-bold flex items-center gap-1"
            >
              <RotateCw className="h-4 w-4" /> תרגל טעויות ({wrongRows.length})
            </Link>
          )}
        </div>

        {/* Question map with flags for wrong answers */}
        <div className="mt-4 bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 p-3">
          <div className="text-xs text-slate-500 dark:text-slate-400 mb-2">
            מפת שאלות — לחץ לניווט
          </div>
          <div className="grid grid-cols-8 sm:grid-cols-12 gap-1.5">
            {rows.map((r) => {
              const isCur = view === "single" && r.i === idx;
              let cls = "aspect-square rounded-md text-[11px] font-bold border-2 relative ";
              if (isCur) cls += "ring-2 ring-blue-600 ";
              if (r.isCorrect) cls += "bg-emerald-500 text-white border-emerald-500";
              else cls += "bg-rose-500 text-white border-rose-500";
              return (
                <button
                  key={r.q.key}
                  onClick={() => {
                    setIdx(r.i);
                    setView("single");
                  }}
                  className={cls}
                  aria-label={`שאלה ${r.i + 1} — ${r.isCorrect ? "נכון" : "שגוי"}`}
                >
                  {r.i + 1}
                  {!r.isCorrect && (
                    <Flag className="absolute -top-1 -left-1 h-3 w-3 text-amber-300 fill-amber-400" />
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {isSim && (
          <Link
            to="/c/$courseId/quiz/$mode"
            params={{ courseId, mode: "sim" }}
            search={{ feedback: "final" }}
            className="mt-3 flex min-h-11 items-center justify-center rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 text-sm font-bold"
          >
            סימולציה חדשה
          </Link>
        )}

        {view === "single" ? (
          <div className="mt-4">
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
                className="flex-1 px-3 py-2.5 rounded-lg border border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-200 disabled:opacity-40 text-sm font-medium flex items-center justify-center gap-1"
              >
                <ChevronRight className="h-4 w-4" /> הקודמת
              </button>
              <div className="text-sm text-slate-600 dark:text-slate-300 shrink-0 px-2">
                {idx + 1} / {total}
              </div>
              <button
                onClick={() => setIdx((v) => Math.min(total - 1, v + 1))}
                disabled={idx === total - 1}
                className="flex-1 px-3 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold disabled:opacity-40 flex items-center justify-center gap-1"
              >
                הבאה <ChevronLeft className="h-4 w-4" />
              </button>
            </div>
          </div>
        ) : (
          <div className="mt-4">
            <div className="mb-3 flex gap-2">
              <button
                onClick={() => setFilter("all")}
                className={`px-3 py-1.5 rounded-md text-xs font-medium ${
                  filter === "all"
                    ? "bg-slate-900 text-white"
                    : "bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-600"
                }`}
              >
                הכול ({total})
              </button>
              <button
                onClick={() => setFilter("wrong")}
                className={`px-3 py-1.5 rounded-md text-xs font-medium ${
                  filter === "wrong"
                    ? "bg-slate-900 text-white"
                    : "bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-600"
                }`}
              >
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

function SummaryBox({
  label,
  value,
  tone,
}: {
  label: string;
  value: string;
  tone: "success" | "danger" | "neutral";
}) {
  const toneClasses = {
    success: "bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800",
    danger: "bg-rose-50 dark:bg-rose-950/30 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800",
    neutral: "bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700",
  };
  return (
    <div className={`rounded-xl border p-3 text-center ${toneClasses[tone]}`}>
      <div className="text-2xl font-bold">{value}</div>
      <div className="text-xs opacity-80">{label}</div>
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
  onClick,
}: {
  q: QuizQuestion;
  sel: number | null;
  isCorrect: boolean;
  index: number;
  starred: boolean;
  onToggleStar: () => void;
  onClick?: () => void;
}) {

  return (
    <div
      className={`bg-white dark:bg-slate-800 rounded-lg border-2 p-3 sm:p-4 ${
        isCorrect
          ? "border-emerald-200 dark:border-emerald-800"
          : "border-rose-300 dark:border-rose-800"
      }`}
    >
      <div className="flex items-center justify-between gap-2 mb-2 text-xs">
        <span className="text-slate-500 dark:text-slate-400 truncate">
          {q.examLabel} · #{q.num}
          {(q.seenIn ?? 1) >= 2 && (
            <span className="mr-2 inline-flex items-center gap-1 rounded-full bg-violet-100 dark:bg-violet-900/50 text-violet-700 dark:text-violet-200 px-2 py-0.5 text-[10px] font-bold align-middle">
              <Repeat className="h-3 w-3" /> הופיעה ב-{q.seenIn} מבחנים
            </span>
          )}
        </span>
        <div className="flex items-center gap-2 shrink-0">
          <span
            className={`px-2 py-0.5 rounded text-white text-[10px] font-bold flex items-center gap-1 ${
              isCorrect ? "bg-emerald-600" : "bg-rose-600"
            }`}
          >
            {!isCorrect && <Flag className="h-3 w-3" />}
            {isCorrect ? "נכון" : "שגוי"}
          </span>
          <button
            onClick={onToggleStar}
            className={starred ? "text-amber-500" : "text-slate-300 dark:text-slate-500"}
            aria-label="סמן"
          >
            <Star className={`h-5 w-5 ${starred ? "fill-current" : ""}`} />
          </button>
        </div>
      </div>
      <div className="font-medium text-slate-900 dark:text-slate-100 mb-3 text-sm sm:text-base">
        {index + 1}. <bdi>{q.text}</bdi>
      </div>
      <div className="space-y-1.5 text-sm">
        {q.options.map((opt, j) => {
          const isUserPick = sel === j;
          let cls = "p-2 rounded flex items-start gap-2 border ";
          if (opt.isCorrect)
            cls +=
              "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-200 border-emerald-300 dark:border-emerald-700";
          else if (isUserPick)
            cls +=
              "bg-rose-50 dark:bg-rose-950/40 text-rose-900 dark:text-rose-200 border-rose-300 dark:border-rose-700";
          else cls += "text-slate-600 dark:text-slate-400 border-transparent";
          return (
            <div key={j} className={cls}>
              <span className="font-bold">{LETTERS[j]}.</span>
              <span dir="auto" className="bidi-text flex-1 min-w-0">
                {opt.text}
              </span>
              {opt.isCorrect && (
                <span className="text-emerald-700 dark:text-emerald-300 font-bold shrink-0">
                  ✓ נכונה
                </span>
              )}
              {isUserPick && !opt.isCorrect && (
                <span className="text-rose-700 dark:text-rose-300 font-bold shrink-0">
                  ✗ הבחירה שלך
                </span>
              )}
              {isUserPick && opt.isCorrect && (
                <span className="text-emerald-700 dark:text-emerald-300 font-bold shrink-0">
                  ← הבחירה שלך
                </span>
              )}
            </div>
          );
        })}
        {sel === null && (
          <div className="text-xs text-slate-500 italic">לא ענית על שאלה זו</div>
        )}
      </div>
    </div>
  );
}
