import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import type { QuizQuestion } from "@/lib/quiz";

export const Route = createFileRoute("/quiz/$mode/results")({
  component: ResultsPage,
});

const LETTERS = ["א", "ב", "ג", "ד"];

type Payload = {
  mode: string;
  title: string;
  feedback: "immediate" | "final";
  questions: QuizQuestion[];
  answers: (number | null)[];
};

function ResultsPage() {
  const { mode } = Route.useParams();
  const [data, setData] = useState<Payload | null>(null);
  const [filter, setFilter] = useState<"all" | "wrong">("all");

  useEffect(() => {
    const raw = sessionStorage.getItem("quiz-results");
    if (raw) setData(JSON.parse(raw));
  }, []);

  if (!data) {
    return (
      <div className="min-h-screen flex items-center justify-center" dir="rtl">
        <div className="text-center">
          <p className="text-slate-700 mb-4">אין תוצאות להצגה.</p>
          <Link to="/" className="text-blue-600 underline">
            חזרה לדף הבית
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
    <div className="min-h-screen bg-slate-50 pb-12" dir="rtl">
      <div className="mx-auto max-w-3xl px-4 py-6">
        <Link to="/" className="text-sm text-blue-600 hover:underline">
          ← דף הבית
        </Link>

        <div
          className={`mt-4 rounded-2xl p-8 text-center shadow-md text-white ${
            pct >= 80
              ? "bg-gradient-to-l from-green-600 to-emerald-600"
              : pct >= 60
                ? "bg-gradient-to-l from-blue-600 to-indigo-600"
                : "bg-gradient-to-l from-orange-500 to-red-500"
          }`}
        >
          <div className="text-sm opacity-90 mb-2">{data.title}</div>
          <div className="text-6xl font-extrabold mb-1">{pct}%</div>
          <div className="text-lg">
            {correct} מתוך {total} תשובות נכונות
          </div>
        </div>

        <div className="mt-6 flex gap-2">
          <button
            onClick={() => setFilter("all")}
            className={`px-4 py-2 rounded-md text-sm font-medium ${
              filter === "all"
                ? "bg-slate-900 text-white"
                : "bg-white text-slate-700 border border-slate-300"
            }`}
          >
            כל השאלות ({total})
          </button>
          <button
            onClick={() => setFilter("wrong")}
            className={`px-4 py-2 rounded-md text-sm font-medium ${
              filter === "wrong"
                ? "bg-slate-900 text-white"
                : "bg-white text-slate-700 border border-slate-300"
            }`}
          >
            שגיאות בלבד ({wrongRows.length})
          </button>
          <Link
            to="/quiz/$mode"
            params={{ mode }}
            search={{ feedback: data.feedback }}
            className="mr-auto px-4 py-2 rounded-md bg-blue-600 text-white text-sm font-medium hover:bg-blue-700"
          >
            התחל מחדש
          </Link>
        </div>

        <div className="mt-4 space-y-3">
          {shown.map(({ q, sel, isCorrect }, i) => (
            <div
              key={q.key}
              className={`bg-white rounded-lg border-2 p-4 ${
                isCorrect ? "border-green-200" : "border-red-200"
              }`}
            >
              <div className="text-xs text-slate-500 mb-1">
                {q.examLabel} · #{q.num}
                <span
                  className={`float-left px-2 py-0.5 rounded text-white text-[10px] font-bold ${
                    isCorrect ? "bg-green-600" : "bg-red-600"
                  }`}
                >
                  {isCorrect ? "נכון" : "שגוי"}
                </span>
              </div>
              <div className="font-medium text-slate-900 mb-3">
                {i + 1}. {q.text}
              </div>
              <div className="space-y-1.5 text-sm">
                {q.options.map((opt, j) => {
                  let cls = "p-2 rounded flex items-start gap-2 ";
                  if (opt.isCorrect) cls += "bg-green-50 text-green-900";
                  else if (sel === j) cls += "bg-red-50 text-red-900";
                  else cls += "text-slate-600";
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
                  <div className="text-xs text-slate-500 italic">
                    לא ענית על שאלה זו
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
