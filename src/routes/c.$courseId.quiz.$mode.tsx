import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { z } from "zod";
import { Star, Grid3x3, X } from "lucide-react";
import { buildQuiz, buildFromKeys, type QuizQuestion } from "@/lib/quiz";
import {
  addHistory,
  addWrong,
  clearProgress,
  getMarked,
  getWrong,
  isMarked,
  loadProgress,
  removeWrong,
  saveLastResult,
  saveProgress,
  toggleMarked,
} from "@/lib/storage";
import { TopBar } from "@/components/TopBar";

const searchSchema = z.object({
  feedback: z.enum(["immediate", "final"]).catch("immediate"),
  resume: z.coerce.number().optional(),
});

export const Route = createFileRoute("/c/$courseId/quiz/$mode")({
  validateSearch: searchSchema,
  component: QuizPage,
});

const LETTERS = ["א", "ב", "ג", "ד"];

function buildForMode(courseId: string, mode: string) {
  if (mode === "starred")
    return buildFromKeys(courseId, getMarked(courseId), "השאלות המסומנות שלי");
  if (mode === "wrong")
    return buildFromKeys(courseId, getWrong(courseId), "תרגול טעויות");
  return buildQuiz(courseId, mode);
}

function QuizPage() {
  const { courseId, mode } = Route.useParams();
  const { feedback } = Route.useSearch();
  const navigate = useNavigate();

  const initial = useMemo(() => {
    // Always resume existing progress if present — refreshing or leaving
    // and returning must preserve the user's selections and position.
    const saved = loadProgress(courseId, mode);
    if (saved) {
      return { title: saved.title, questions: saved.questions, answers: saved.answers, idx: saved.idx };
    }
    const q = buildForMode(courseId, mode);
    if (!q) return null;
    return {
      title: q.title,
      questions: q.questions,
      answers: new Array(q.questions.length).fill(null) as (number | null)[],
      idx: 0,
    };
  }, [courseId, mode]);

  const [questions] = useState<QuizQuestion[] | null>(initial?.questions ?? null);
  const [title] = useState<string>(initial?.title ?? "");
  const [answers, setAnswers] = useState<(number | null)[]>(initial?.answers ?? []);
  const [idx, setIdx] = useState<number>(initial?.idx ?? 0);
  const [revealed, setRevealed] = useState(false);
  const [starred, setStarred] = useState(false);
  const [mapOpen, setMapOpen] = useState(false);

  useEffect(() => {
    if (!questions) return;
    saveProgress(courseId, mode, {
      title,
      feedback,
      questions,
      answers,
      idx,
      savedAt: Date.now(),
    });
  }, [courseId, mode, title, feedback, questions, answers, idx]);

  useEffect(() => {
    if (questions) setStarred(isMarked(courseId, questions[idx].key));
    setRevealed(false);
  }, [idx, questions, courseId]);

  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if (!questions) return;
      if (["1", "2", "3", "4"].includes(e.key)) {
        const i = parseInt(e.key) - 1;
        if (i < questions[idx].options.length) pick(i);
      } else if (e.key === "ArrowLeft") goNext();
      else if (e.key === "ArrowRight") goPrev();
    };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  });

  if (!questions) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4" dir="rtl">
        <div className="text-center">
          <p className="text-slate-700 dark:text-slate-200 mb-4">
            {mode === "starred"
              ? "אין שאלות מסומנות. סמן שאלות בכוכב כדי להוסיף אותן לרשימה."
              : mode === "wrong"
                ? "אין שאלות שגויות שמורות. יופי!"
                : "מבחן לא נמצא."}
          </p>
          <Link
            to="/c/$courseId"
            params={{ courseId }}
            className="text-blue-600 underline"
          >
            חזרה לדף הקורס
          </Link>
        </div>
      </div>
    );
  }

  const q = questions[idx];
  const selected = answers[idx];
  const total = questions.length;
  const showResult = feedback === "immediate" && revealed;

  function pick(i: number) {
    if (feedback === "immediate" && revealed) return;
    const next = [...answers];
    next[idx] = i;
    setAnswers(next);
    if (feedback === "immediate") setRevealed(true);
  }

  function goNext() {
    if (idx + 1 < total) setIdx(idx + 1);
    else finish();
  }
  function goPrev() {
    if (idx > 0) setIdx(idx - 1);
  }

  function toggleStar() {
    const now = toggleMarked(courseId, q.key);
    setStarred(now);
  }

  function finish() {
    if (!questions) return;
    let correct = 0;
    const wrongKeys: string[] = [];
    const correctKeys: string[] = [];
    questions.forEach((qq, i) => {
      const sel = answers[i];
      if (sel !== null && qq.options[sel]?.isCorrect) {
        correct++;
        correctKeys.push(qq.key);
      } else {
        wrongKeys.push(qq.key);
      }
    });
    addWrong(courseId, wrongKeys);
    removeWrong(courseId, correctKeys);
    addHistory(courseId, {
      date: Date.now(),
      mode,
      title,
      total,
      correct,
      pct: Math.round((correct / total) * 100),
    });

    const payload = { courseId, mode, title, feedback, questions, answers };
    sessionStorage.setItem("quiz-results", JSON.stringify(payload));
    saveLastResult(courseId, mode, {
      title,
      feedback,
      questions,
      answers,
      savedAt: Date.now(),
    });
    clearProgress(courseId, mode);
    navigate({ to: "/c/$courseId/results/$mode", params: { courseId, mode } });
  }

  const answered = answers.filter((a) => a !== null).length;

  return (
    <div className="min-h-screen pb-28" dir="rtl">
      <TopBar title={title} backTo={{ to: "/c/$courseId", params: { courseId } }} />

      <div className="mx-auto max-w-3xl px-3 pt-3">
        <div className="bg-white dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700 p-2 mb-3">
          <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-300 px-1 py-1 gap-2">
            <span className="truncate">
              שאלה {idx + 1} / {total} · ענית על {answered}
            </span>
            <button
              onClick={() => setMapOpen(true)}
              className="shrink-0 flex items-center gap-1 text-blue-600 dark:text-blue-400 font-medium"
            >
              <Grid3x3 className="h-4 w-4" /> מפה
            </button>
          </div>
          <div className="h-1.5 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
            <div
              className="h-full bg-blue-600 transition-all"
              style={{ width: `${((idx + 1) / total) * 100}%` }}
            />
          </div>
        </div>

        <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 p-4 sm:p-6">
          <div className="flex items-start justify-between gap-2 mb-2">
            <div className="text-xs text-slate-500 dark:text-slate-400">
              {q.examLabel} · #{q.num}
            </div>
            <button
              onClick={toggleStar}
              className={`p-1 -mt-1 -ml-1 rounded-md transition ${
                starred
                  ? "text-amber-500"
                  : "text-slate-300 dark:text-slate-500 hover:text-amber-400"
              }`}
              aria-label="סמן שאלה"
            >
              <Star className={`h-6 w-6 ${starred ? "fill-current" : ""}`} />
            </button>
          </div>
          <h2 className="text-base sm:text-lg font-semibold text-slate-900 dark:text-slate-100 mb-4 leading-relaxed">
            {q.text}
          </h2>

          <div className="space-y-2">
            {q.options.map((opt, i) => {
              let cls =
                "w-full text-right p-3 sm:p-4 rounded-lg border-2 transition flex items-start gap-3 min-h-[3rem] ";
              if (showResult) {
                if (opt.isCorrect) cls += "border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40";
                else if (selected === i) cls += "border-rose-500 bg-rose-50 dark:bg-rose-950/40";
                else cls += "border-slate-200 dark:border-slate-600 opacity-60";
              } else if (selected === i) {
                cls += "border-blue-500 bg-blue-50 dark:bg-blue-950/40";
              } else {
                cls +=
                  "border-slate-200 dark:border-slate-600 hover:border-blue-300 dark:hover:border-blue-500 active:bg-slate-50 dark:active:bg-slate-700";
              }
              return (
                <button key={i} onClick={() => pick(i)} disabled={showResult} className={cls}>
                  <span className="font-bold text-slate-700 dark:text-slate-200 min-w-[1.5rem]">
                    {LETTERS[i]}.
                  </span>
                  <span className="text-slate-800 dark:text-slate-100 flex-1 text-sm sm:text-base">
                    {opt.text}
                  </span>
                  {showResult && opt.isCorrect && (
                    <span className="text-emerald-600 font-bold">✓</span>
                  )}
                  {showResult && selected === i && !opt.isCorrect && (
                    <span className="text-rose-600 font-bold">✗</span>
                  )}
                </button>
              );
            })}
          </div>

          {showResult && (
            <div
              className={`mt-4 p-3 rounded-lg text-sm font-medium ${
                q.options[selected!]?.isCorrect
                  ? "bg-emerald-100 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-200"
                  : "bg-rose-100 dark:bg-rose-950/50 text-rose-800 dark:text-rose-200"
              }`}
            >
              {q.options[selected!]?.isCorrect
                ? "תשובה נכונה!"
                : "תשובה שגויה. התשובה הנכונה מסומנת בירוק."}
            </div>
          )}
        </div>
      </div>

      <div className="fixed bottom-0 inset-x-0 bg-white/95 dark:bg-slate-900/95 backdrop-blur border-t border-slate-200 dark:border-slate-700 z-20">
        <div className="mx-auto max-w-3xl px-3 py-3 flex items-center gap-2">
          <button
            onClick={goPrev}
            disabled={idx === 0}
            className="px-3 py-2.5 rounded-lg border border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-200 disabled:opacity-40 text-sm font-medium"
          >
            → הקודמת
          </button>
          <button
            onClick={finish}
            className="flex-1 px-3 py-2.5 rounded-lg bg-slate-800 hover:bg-slate-900 text-white text-sm font-medium"
          >
            סיים ובדוק
          </button>
          <button
            onClick={goNext}
            disabled={selected === null && !showResult}
            className="px-4 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold disabled:opacity-40"
          >
            {idx + 1 === total ? "סיום" : "הבאה ←"}
          </button>
        </div>
      </div>

      {mapOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/50 flex items-end sm:items-center justify-center p-3"
          onClick={() => setMapOpen(false)}
        >
          <div
            className="bg-white dark:bg-slate-800 rounded-2xl max-w-md w-full max-h-[80vh] overflow-hidden flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between p-4 border-b border-slate-200 dark:border-slate-700">
              <div className="font-bold text-slate-900 dark:text-slate-100">מפת שאלות</div>
              <button onClick={() => setMapOpen(false)} className="p-1">
                <X className="h-5 w-5 text-slate-500" />
              </button>
            </div>
            <div className="overflow-y-auto p-4">
              <div className="grid grid-cols-6 sm:grid-cols-8 gap-2">
                {questions.map((qq, i) => {
                  const sel = answers[i];
                  const answeredHere = sel !== null;
                  const isCorrectRes =
                    feedback === "immediate" && answeredHere && qq.options[sel]?.isCorrect;
                  const isWrongRes =
                    feedback === "immediate" && answeredHere && !qq.options[sel]?.isCorrect;
                  let cls = "aspect-square rounded-md text-xs font-bold border-2 ";
                  if (i === idx) cls += "ring-2 ring-blue-600 ";
                  if (isCorrectRes) cls += "bg-emerald-500 text-white border-emerald-500";
                  else if (isWrongRes) cls += "bg-rose-500 text-white border-rose-500";
                  else if (answeredHere) cls += "bg-blue-500 text-white border-blue-500";
                  else
                    cls +=
                      "bg-white dark:bg-slate-700 text-slate-600 dark:text-slate-200 border-slate-200 dark:border-slate-600";
                  return (
                    <button
                      key={qq.key}
                      onClick={() => {
                        setIdx(i);
                        setMapOpen(false);
                      }}
                      className={cls}
                    >
                      {i + 1}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
