import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Star, RotateCw } from "lucide-react";
import type { QuizQuestion } from "@/lib/quiz";
import { isMarked, toggleMarked } from "@/lib/storage";
import { TopBar } from "@/components/TopBar";

export const Route = createFileRoute("/c/$courseId/quiz/$mode/results")({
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
  const [filter, setFilter] = useState<"all" | "wrong">("all");
  const [marks, setMarks] = useState<Record<string, boolean>>({});

  useEffect(() => {
    const raw = sessionStorage.getItem("quiz-results");
    if (raw) {
      const d: Payload = JSON.parse(raw);
      setData(d);
      const m: Record<string, boolean> = {};
      d.questions.forEach((q) => (m[q.key] = isMarked(courseId, q.key)));
      setMarks(m);
    }
  }, [courseId]);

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
  let correct = 0;
  const rows = data.questions.map((q, i) => {
    const sel = data.answers[i];
    const isCorrect = sel !== null && q.options[sel]?.isCorrect;
    if (isCorrect) correct++;
    return { q, sel, isCorrect };
  });
  const pct = Math.round((correct / total) * 100);
  const wrongRows = rows.filter((r) => !r.isCorrect);
  const shown = filter === "wrong" ? wrongRows : rows;

  return (
    <div className="min-h-screen pb-12" dir="rtl">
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
          <div className="text-5xl sm:text-6xl font-extrabold mb-1">{pct}%</div>
          <div className="text-base sm:text-lg">
            {correct} מתוך {total} תשובות נכונות
          </div>
        </div>

        <div className="mt-5 flex flex-wrap gap-2">
          <button
            onClick={() => setFilter("all")}
            className={`px-3 py-2 rounded-md text-sm font-medium ${
              filter === "all"
                ? "bg-slate-900 text-white"
                : "bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-600"
            }`}
          >
            הכול ({total})
          </button>
          <button
            onClick={() => setFilter("wrong")}
            className={`px-3 py-2 rounded-md text-sm font-medium ${
              filter === "wrong"
                ? "bg-slate-900 text-white"
                : "bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-600"
            }`}
          >
            טעויות ({wrongRows.length})
          </button>
          {wrongRows.length > 0 && (
            <Link
              to="/c/$courseId/quiz/$mode"
              params={{ courseId, mode: "wrong" }}
              search={{ feedback: data.feedback }}
              className="px-3 py-2 rounded-md bg-rose-600 hover:bg-rose-700 text-white text-sm font-bold flex items-center gap-1"
            >
              <RotateCw className="h-4 w-4" /> תרגל טעויות
            </Link>
          )}
          <Link
            to="/c/$courseId/quiz/$mode"
            params={{ courseId, mode }}
            search={{ feedback: data.feedback }}
            className="mr-auto px-3 py-2 rounded-md bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium"
          >
            התחל מחדש
          </Link>
        </div>

        <div className="mt-4 space-y-3">
          {shown.map(({ q, sel, isCorrect }, i) => (
            <div
              key={q.key}
              className={`bg-white dark:bg-slate-800 rounded-lg border-2 p-3 sm:p-4 ${
                isCorrect
                  ? "border-emerald-200 dark:border-emerald-800"
                  : "border-rose-200 dark:border-rose-800"
              }`}
            >
              <div className="flex items-center justify-between gap-2 mb-2 text-xs">
                <span className="text-slate-500 dark:text-slate-400 truncate">
                  {q.examLabel} · #{q.num}
                </span>
                <div className="flex items-center gap-2 shrink-0">
                  <span
                    className={`px-2 py-0.5 rounded text-white text-[10px] font-bold ${
                      isCorrect ? "bg-emerald-600" : "bg-rose-600"
                    }`}
                  >
                    {isCorrect ? "נכון" : "שגוי"}
                  </span>
                  <button
                    onClick={() => {
                      const now = toggleMarked(courseId, q.key);
                      setMarks((m) => ({ ...m, [q.key]: now }));
                    }}
                    className={marks[q.key] ? "text-amber-500" : "text-slate-300 dark:text-slate-500"}
                    aria-label="סמן"
                  >
                    <Star className={`h-5 w-5 ${marks[q.key] ? "fill-current" : ""}`} />
                  </button>
                </div>
              </div>
              <div className="font-medium text-slate-900 dark:text-slate-100 mb-3 text-sm sm:text-base">
                {i + 1}. {q.text}
              </div>
              <div className="space-y-1.5 text-sm">
                {q.options.map((opt, j) => {
                  let cls = "p-2 rounded flex items-start gap-2 ";
                  if (opt.isCorrect)
                    cls +=
                      "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-200";
                  else if (sel === j)
                    cls += "bg-rose-50 dark:bg-rose-950/40 text-rose-900 dark:text-rose-200";
                  else cls += "text-slate-600 dark:text-slate-400";
                  return (
                    <div key={j} className={cls}>
                      <span className="font-bold">{LETTERS[j]}.</span>
                      <span className="flex-1">{opt.text}</span>
                      {opt.isCorrect && <span>✓</span>}
                      {sel === j && !opt.isCorrect && <span>✗</span>}
                    </div>
                  );
                })}
                {sel === null && (
                  <div className="text-xs text-slate-500 italic">לא ענית על שאלה זו</div>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
