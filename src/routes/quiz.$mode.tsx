import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { z } from "zod";
import { buildQuiz, type QuizQuestion } from "@/lib/quiz";

const searchSchema = z.object({
  feedback: z.enum(["immediate", "final"]).catch("immediate"),
});

export const Route = createFileRoute("/quiz/$mode")({
  validateSearch: searchSchema,
  component: QuizPage,
});

const LETTERS = ["א", "ב", "ג", "ד"];

function QuizPage() {
  const { mode } = Route.useParams();
  const { feedback } = Route.useSearch();
  const navigate = useNavigate();

  const quiz = useMemo(() => buildQuiz(mode), [mode]);
  const [idx, setIdx] = useState(0);
  const [answers, setAnswers] = useState<(number | null)[]>(() =>
    quiz ? new Array(quiz.questions.length).fill(null) : [],
  );
  const [revealed, setRevealed] = useState(false);

  if (!quiz) {
    return (
      <div className="min-h-screen flex items-center justify-center" dir="rtl">
        <div className="text-center">
          <p className="text-slate-700 mb-4">מבחן לא נמצא.</p>
          <Link to="/" className="text-blue-600 underline">
            חזרה לדף הבית
          </Link>
        </div>
      </div>
    );
  }

  const q: QuizQuestion = quiz.questions[idx];
  const selected = answers[idx];
  const total = quiz.questions.length;
  const showResult = feedback === "immediate" && revealed;

  const pick = (i: number) => {
    if (showResult) return;
    const next = [...answers];
    next[idx] = i;
    setAnswers(next);
    if (feedback === "immediate") setRevealed(true);
  };

  const goNext = () => {
    if (idx + 1 < total) {
      setIdx(idx + 1);
      setRevealed(false);
    } else {
      finish();
    }
  };

  const goPrev = () => {
    if (idx > 0) {
      setIdx(idx - 1);
      setRevealed(false);
    }
  };

  const finish = () => {
    // stash results in sessionStorage
    const payload = {
      mode,
      title: quiz.title,
      feedback,
      questions: quiz.questions,
      answers,
    };
    sessionStorage.setItem("quiz-results", JSON.stringify(payload));
    navigate({ to: "/quiz/$mode/results", params: { mode } });
  };

  const answered = answers.filter((a) => a !== null).length;

  return (
    <div className="min-h-screen bg-slate-50 pb-12" dir="rtl">
      <div className="mx-auto max-w-3xl px-4 py-6">
        <div className="flex items-center justify-between mb-4">
          <Link to="/" className="text-sm text-blue-600 hover:underline">
            ← דף הבית
          </Link>
          <button
            onClick={finish}
            className="text-sm bg-slate-800 text-white px-3 py-1.5 rounded-md hover:bg-slate-900"
          >
            סיים ובדוק ציון
          </button>
        </div>

        <div className="bg-white rounded-lg border border-slate-200 p-2 mb-4">
          <div className="flex items-center justify-between text-xs text-slate-600 px-2 py-1">
            <span>{quiz.title}</span>
            <span>
              שאלה {idx + 1} מתוך {total} · ענית על {answered}
            </span>
          </div>
          <div className="h-1.5 bg-slate-200 rounded-full overflow-hidden">
            <div
              className="h-full bg-blue-600 transition-all"
              style={{ width: `${((idx + 1) / total) * 100}%` }}
            />
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
          <div className="text-xs text-slate-500 mb-2">
            מקור: {q.examLabel} · שאלה מקורית #{q.num}
          </div>
          <h2 className="text-lg font-semibold text-slate-900 mb-5 leading-relaxed">
            {q.text}
          </h2>

          <div className="space-y-2">
            {q.options.map((opt, i) => {
              let cls =
                "w-full text-right p-4 rounded-lg border-2 transition flex items-start gap-3 ";
              if (showResult) {
                if (opt.isCorrect) {
                  cls += "border-green-500 bg-green-50";
                } else if (selected === i) {
                  cls += "border-red-500 bg-red-50";
                } else {
                  cls += "border-slate-200 opacity-60";
                }
              } else if (selected === i) {
                cls += "border-blue-500 bg-blue-50";
              } else {
                cls += "border-slate-200 hover:border-blue-300 hover:bg-slate-50";
              }
              return (
                <button
                  key={i}
                  onClick={() => pick(i)}
                  disabled={showResult}
                  className={cls}
                >
                  <span className="font-bold text-slate-700 min-w-[1.5rem]">
                    {LETTERS[i]}.
                  </span>
                  <span className="text-slate-800 flex-1">{opt.text}</span>
                  {showResult && opt.isCorrect && (
                    <span className="text-green-600 font-bold">✓</span>
                  )}
                  {showResult && selected === i && !opt.isCorrect && (
                    <span className="text-red-600 font-bold">✗</span>
                  )}
                </button>
              );
            })}
          </div>

          {showResult && (
            <div
              className={`mt-4 p-3 rounded-lg text-sm font-medium ${
                q.options[selected!]?.isCorrect
                  ? "bg-green-100 text-green-800"
                  : "bg-red-100 text-red-800"
              }`}
            >
              {q.options[selected!]?.isCorrect
                ? "תשובה נכונה!"
                : "תשובה שגויה. התשובה הנכונה מסומנת בירוק."}
            </div>
          )}

          <div className="mt-6 flex items-center justify-between">
            <button
              onClick={goPrev}
              disabled={idx === 0}
              className="px-4 py-2 rounded-md border border-slate-300 text-slate-700 disabled:opacity-40 hover:bg-slate-50"
            >
              → הקודמת
            </button>
            <button
              onClick={goNext}
              disabled={selected === null}
              className="px-6 py-2 rounded-md bg-blue-600 text-white font-medium disabled:opacity-40 hover:bg-blue-700"
            >
              {idx + 1 === total ? "סיום" : "הבאה ←"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
