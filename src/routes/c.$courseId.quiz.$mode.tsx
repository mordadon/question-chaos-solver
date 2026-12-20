import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { z } from "zod";
import { Check, ChevronLeft, ChevronRight, Grid3x3, Inbox, PartyPopper, Repeat, Star, Timer, X } from "lucide-react";
import { buildQuiz, buildFromKeys, SIM_MINUTES, type QuizQuestion } from "@/lib/quiz";
import {
  addHistory,
  addWrong,
  clearProgress,
  getMarked,
  getWrong,
  isMarked,
  loadProgress,
  markPracticeDay,
  recordStats,
  removeWrong,
  saveLastResult,
  saveProgress,
  toggleMarked,
} from "@/lib/storage";
import { TopBar } from "@/components/TopBar";
import { EmptyState, ScreenSkeleton } from "@/components/EmptyState";
import { cn } from "@/lib/utils";

const searchSchema = z.object({
  feedback: z.enum(["immediate", "final"]).catch("immediate"),
  resume: z.coerce.number().optional(),
});

export const Route = createFileRoute("/c/$courseId/quiz/$mode")({
  validateSearch: searchSchema,
  // The quiz is built from random order and the saved attempt in the browser, so it renders there only.
  ssr: false,
  pendingComponent: QuizLoading,
  component: QuizPage,
});

const LETTERS = ["א", "ב", "ג", "ד"];

function QuizLoading() {
  return (
    <div className="app-page" dir="rtl">
      <ScreenSkeleton />
    </div>
  );
}

function fmtTime(ms: number) {
  const s = Math.max(0, Math.ceil(ms / 1000));
  const mm = String(Math.floor(s / 60)).padStart(2, "0");
  const ss = String(s % 60).padStart(2, "0");
  return `${mm}:${ss}`;
}

function buildForMode(courseId: string, mode: string) {
  if (mode === "starred")
    return buildFromKeys(courseId, getMarked(courseId), "השאלות המסומנות שלי");
  if (mode === "wrong")
    return buildFromKeys(courseId, getWrong(courseId), "תרגול טעויות");
  return buildQuiz(courseId, mode);
}

function QuizPage() {
  const { courseId, mode } = Route.useParams();
  const search = Route.useSearch();
  const isSim = mode === "sim";
  // A simulation never shows feedback before it is submitted.
  const feedback = isSim ? "final" : search.feedback;
  const navigate = useNavigate();

  const initial = useMemo(() => {
    // Always resume existing progress if present — refreshing or leaving
    // and returning must preserve the user's selections and position.
    const saved = loadProgress(courseId, mode);
    if (saved) {
      return {
        title: saved.title,
        questions: saved.questions,
        answers: saved.answers,
        idx: saved.idx,
        startedAt: saved.startedAt ?? saved.savedAt,
      };
    }
    const q = buildForMode(courseId, mode);
    if (!q) return null;
    return {
      title: q.title,
      questions: q.questions,
      answers: new Array(q.questions.length).fill(null) as (number | null)[],
      idx: 0,
      startedAt: Date.now(),
    };
  }, [courseId, mode]);

  const [questions] = useState<QuizQuestion[] | null>(initial?.questions ?? null);
  const [title] = useState<string>(initial?.title ?? "");
  const [answers, setAnswers] = useState<(number | null)[]>(initial?.answers ?? []);
  const [idx, setIdx] = useState<number>(initial?.idx ?? 0);
  const [revealed, setRevealed] = useState(false);
  const [starred, setStarred] = useState(false);
  const [mapOpen, setMapOpen] = useState(false);
  const [startedAt] = useState<number>(initial?.startedAt ?? 0);
  const [now, setNow] = useState<number>(() => Date.now());
  const finishedRef = useRef(false);
  const remainingMs = SIM_MINUTES * 60_000 - (now - startedAt);

  useEffect(() => {
    if (!isSim || !questions) return;
    const t = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(t);
  }, [isSim, questions]);

  useEffect(() => {
    // Time is up — submit whatever was answered.
    if (isSim && questions && remainingMs <= 0) finish(true);
  });

  useEffect(() => {
    if (!questions) return;
    saveProgress(courseId, mode, {
      title,
      feedback,
      questions,
      answers,
      idx,
      savedAt: Date.now(),
      startedAt,
    });
  }, [courseId, mode, title, feedback, questions, answers, idx, startedAt]);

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
      } else if (e.key === "Enter") {
        // Leave Enter alone on other controls (finish, map, star) so they still activate.
        const el = e.target as HTMLElement | null;
        const ctl = el?.closest("button, a");
        if (ctl && !ctl.hasAttribute("data-answer")) return;
        e.preventDefault();
        const canAdvance = isSim || answers[idx] !== null;
        if (canAdvance && idx + 1 < questions.length) setIdx(idx + 1);
      } else if (e.key === "ArrowLeft") goNext();
      else if (e.key === "ArrowRight") goPrev();
    };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  });

  if (!questions) {
    const backCls = "press min-h-11 rounded-xl bg-primary px-5 py-2.5 text-sm font-bold text-primary-foreground";
    return (
      <div className="app-page" data-course={courseId} dir="rtl">
        <TopBar title="תרגול" backTo={{ to: "/c/$courseId", params: { courseId } }} />
        {mode === "starred" ? (
          <EmptyState
            icon={<Star className="h-7 w-7" />}
            title="אין שאלות מסומנות"
            text="לחץ על הכוכב בכל שאלה כדי לשמור אותה לכאן ולחזור אליה אחר כך."
          >
            <Link to="/c/$courseId" params={{ courseId }} className={backCls}>
              חזרה לדף הקורס
            </Link>
          </EmptyState>
        ) : mode === "wrong" ? (
          <EmptyState
            icon={<PartyPopper className="h-7 w-7" />}
            title="אין טעויות שמורות"
            text="כל שאלה שתטעה בה תיכנס לכאן אוטומטית, ותצא כשתענה עליה נכון."
          >
            <Link to="/c/$courseId" params={{ courseId }} className={backCls}>
              חזרה לדף הקורס
            </Link>
          </EmptyState>
        ) : (
          <EmptyState icon={<Inbox className="h-7 w-7" />} title="המבחן לא נמצא" text="ייתכן שהכתובת שגויה.">
            <Link to="/c/$courseId" params={{ courseId }} className={backCls}>
              חזרה לדף הקורס
            </Link>
          </EmptyState>
        )}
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
    markPracticeDay();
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

  function finish(auto = false) {
    if (!questions || finishedRef.current) return;
    if (isSim && !auto) {
      const left = answers.filter((a) => a === null).length;
      if (left > 0 && !window.confirm(`נותרו ${left} שאלות ללא תשובה. להגיש בכל זאת?`)) return;
    }
    finishedRef.current = true;
    recordStats(
      courseId,
      questions.flatMap((qq, i) => {
        const sel = answers[i];
        return sel === null ? [] : [{ key: qq.key, correct: !!qq.options[sel]?.isCorrect }];
      }),
    );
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
  const pickedRight = selected !== null && !!q.options[selected]?.isCorrect;

  return (
    <div className="app-page pb-28" data-course={courseId} dir="rtl">
      <TopBar title={title} backTo={{ to: "/c/$courseId", params: { courseId } }} />

      <div className="mx-auto max-w-3xl px-3 pt-3">
        {/* Progress */}
        <div className="mb-3">
          <div className="flex items-center justify-between gap-2 px-1 text-xs text-muted-foreground">
            <span className="min-w-0 truncate">
              <span className="font-extrabold text-foreground">
                שאלה {idx + 1} / {total}
              </span>{" "}
              · ענית על {answered}
            </span>
            {isSim && (
              <span
                className={cn(
                  "flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-sm font-extrabold tabular-nums",
                  remainingMs < 5 * 60_000 ? "bg-danger-soft text-danger-ink" : "bg-muted text-foreground",
                )}
                aria-label="זמן שנותר"
              >
                <Timer className="h-4 w-4" /> {fmtTime(remainingMs)}
              </span>
            )}
            <button
              onClick={() => setMapOpen(true)}
              className="flex min-h-11 shrink-0 items-center gap-1 rounded-xl px-2 font-bold text-course-ink hover:bg-course-soft"
            >
              <Grid3x3 className="h-4 w-4" /> מפה
            </button>
          </div>
          <div
            className="h-2 overflow-hidden rounded-full bg-muted"
            role="progressbar"
            aria-label="התקדמות במבחן"
            aria-valuemin={1}
            aria-valuemax={total}
            aria-valuenow={idx + 1}
          >
            <div
              className="bg-course-gradient h-full rounded-full transition-[width] duration-300"
              style={{ width: `${((idx + 1) / total) * 100}%` }}
            />
          </div>
        </div>

        {/* Question card */}
        <div key={idx} data-qkey={q.key} className="surface animate-rise p-4 sm:p-6">
          <div className="mb-3 flex items-start justify-between gap-2">
            <div className="min-w-0 text-xs leading-relaxed text-muted-foreground">
              <div>
                {q.examLabel} · #{q.num}
              </div>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {q.topic && (
                  <span className="rounded-full bg-course-soft px-2 py-0.5 text-[11px] font-bold text-course-ink">
                    {q.topic}
                  </span>
                )}
                {(q.seenIn ?? 1) >= 2 && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-warning-soft px-2 py-0.5 text-[11px] font-bold text-warning-ink">
                    <Repeat className="h-3 w-3" /> הופיעה ב-{q.seenIn} מבחנים
                  </span>
                )}
              </div>
            </div>
            <button
              onClick={toggleStar}
              aria-label="סמן שאלה"
              aria-pressed={starred}
              className={cn(
                "press flex h-11 shrink-0 items-center gap-1.5 rounded-full border px-3 text-xs font-extrabold",
                starred
                  ? "border-warning bg-warning-soft text-warning-ink"
                  : "border-border bg-card text-muted-foreground hover:border-warning hover:text-warning-ink",
              )}
            >
              <Star className={cn("h-5 w-5", starred && "fill-warning text-warning")} />
              {starred ? "מסומנת" : "סמן"}
            </button>
          </div>
          <h2 dir="auto" className="bidi-text mb-5 text-lg font-bold leading-relaxed text-foreground sm:text-xl">
            {q.text}
          </h2>

          <div className="space-y-2.5">
            {q.options.map((opt, i) => {
              const picked = selected === i;
              const state = !showResult ? (picked ? "picked" : "idle") : opt.isCorrect ? "correct" : picked ? "wrong" : "dim";
              return (
                <button
                  key={i}
                  data-answer
                  data-state={state}
                  onClick={() => pick(i)}
                  disabled={showResult}
                  className={cn(
                    "flex min-h-14 w-full items-center gap-3 rounded-2xl border-2 p-3 text-right transition-colors sm:p-3.5",
                    state === "idle" && "border-border bg-card hover:border-course active:bg-course-soft",
                    state === "picked" && "border-course bg-course-soft",
                    state === "correct" && "border-success bg-success-soft",
                    state === "correct" && picked && "animate-pop",
                    state === "wrong" && "animate-shake border-danger bg-danger-soft",
                    state === "dim" && "border-border bg-card opacity-55",
                  )}
                >
                  <span
                    className={cn(
                      "grid h-8 w-8 shrink-0 place-items-center rounded-full text-sm font-extrabold",
                      (state === "idle" || state === "dim") && "bg-muted text-foreground",
                      state === "picked" && "bg-course text-on-accent",
                      state === "correct" && "bg-success text-on-accent",
                      state === "wrong" && "bg-danger text-on-accent",
                    )}
                  >
                    {state === "correct" ? (
                      <Check className="h-5 w-5" strokeWidth={3} aria-label="נכון" />
                    ) : state === "wrong" ? (
                      <X className="h-5 w-5" strokeWidth={3} aria-label="שגוי" />
                    ) : (
                      LETTERS[i]
                    )}
                  </span>
                  <span dir="auto" className="bidi-text min-w-0 flex-1 text-[0.95rem] leading-relaxed text-foreground sm:text-base">
                    {opt.text}
                  </span>
                </button>
              );
            })}
          </div>

          {showResult && (
            <div
              role="status"
              className={cn(
                "mt-4 flex animate-rise items-center gap-2 rounded-2xl p-3 text-sm font-bold",
                pickedRight ? "bg-success-soft text-success-ink" : "bg-danger-soft text-danger-ink",
              )}
            >
              {pickedRight ? <Check className="h-5 w-5 shrink-0" /> : <X className="h-5 w-5 shrink-0" />}
              {pickedRight ? "תשובה נכונה!" : "תשובה שגויה. התשובה הנכונה מסומנת בירוק."}
            </div>
          )}
        </div>
      </div>

      {/* Fixed bottom bar */}
      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-border bg-background/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-3xl items-center gap-2 px-3 py-2.5 pb-[max(0.625rem,env(safe-area-inset-bottom))]">
          <button
            onClick={goPrev}
            disabled={idx === 0}
            className="press flex min-h-12 items-center gap-1 rounded-2xl border border-border bg-card px-3 text-sm font-bold text-foreground disabled:opacity-40"
          >
            <ChevronRight className="h-4 w-4" /> הקודמת
          </button>
          <button
            onClick={() => finish()}
            className="press min-h-12 flex-1 rounded-2xl bg-muted px-2 text-sm font-bold text-foreground"
          >
            {isSim ? "הגש מבחן" : "סיים ובדוק"}
          </button>
          <button
            onClick={goNext}
            disabled={!isSim && selected === null && !showResult}
            className="press bg-course-gradient flex min-h-12 items-center gap-1 rounded-2xl px-4 text-sm font-extrabold text-on-accent shadow-soft disabled:opacity-40"
          >
            {idx + 1 === total ? "סיום" : "הבאה"} <ChevronLeft className="h-4 w-4" />
          </button>
        </div>
      </div>

      {mapOpen && (
        <div
          className="fixed inset-0 z-40 flex items-end justify-center bg-ink/60 p-3 sm:items-center"
          onClick={() => setMapOpen(false)}
        >
          <div
            role="dialog"
            aria-label="מפת שאלות"
            className="surface flex max-h-[80vh] w-full max-w-md animate-rise flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-border p-4">
              <div className="font-extrabold text-foreground">מפת שאלות</div>
              <button
                onClick={() => setMapOpen(false)}
                aria-label="סגור"
                className="grid h-10 w-10 place-items-center rounded-xl text-muted-foreground hover:bg-muted"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="overflow-y-auto p-4">
              <div className="grid grid-cols-6 gap-2 sm:grid-cols-8">
                {questions.map((qq, i) => {
                  const sel = answers[i];
                  const answeredHere = sel !== null;
                  const right = feedback === "immediate" && answeredHere && qq.options[sel]?.isCorrect;
                  const wrongHere = feedback === "immediate" && answeredHere && !qq.options[sel]?.isCorrect;
                  return (
                    <button
                      key={qq.key}
                      onClick={() => {
                        setIdx(i);
                        setMapOpen(false);
                      }}
                      className={cn(
                        "aspect-square rounded-xl text-xs font-extrabold",
                        right
                          ? "bg-success text-on-accent"
                          : wrongHere
                            ? "bg-danger text-on-accent"
                            : answeredHere
                              ? "bg-course text-on-accent"
                              : "bg-muted text-foreground",
                        i === idx && "ring-2 ring-ring ring-offset-2 ring-offset-card",
                      )}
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
