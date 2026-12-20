import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ChevronLeft, Flame, ListChecks, Target } from "lucide-react";
import { listCourses } from "@/data/courses";
import { TopBar } from "@/components/TopBar";
import { CourseIcon } from "@/components/CourseIcon";
import { ProgressBar } from "@/components/ProgressRing";
import { InstallHint } from "@/components/InstallHint";
import { calcStreak, getPracticeDays, getStats } from "@/lib/storage";
import { courseProgress, pctOf, type CourseProgress } from "@/lib/summary";

export const Route = createFileRoute("/")({
  component: CoursePicker,
  head: () => ({
    meta: [
      { title: "לומדים עם מור  למבחנים - מאגר שאלות לתרגול" },
      {
        name: "description",
        content: "בחר קורס לתרגול: מאגר שאלות, מבחנים מלאים, סימון שאלות ומעקב טעויות.",
      },
    ],
  }),
});

function CoursePicker() {
  const courses = listCourses();
  // Saved on the device, so it is read after the page loads.
  const [progress, setProgress] = useState<Record<string, CourseProgress> | null>(null);
  const [streak, setStreak] = useState(0);

  useEffect(() => {
    const p: Record<string, CourseProgress> = {};
    for (const c of listCourses()) p[c.id] = courseProgress(c.id, getStats(c.id));
    setProgress(p);
    setStreak(calcStreak(getPracticeDays()));
  }, []);

  const all = Object.values(progress ?? {});
  const solved = all.reduce((s, p) => s + p.solved, 0);
  const successPct = pctOf(
    all.reduce((s, p) => s + p.correct, 0),
    all.reduce((s, p) => s + p.attempts, 0),
  );
  const totalQuestions = courses.reduce((s, c) => s + c.data.total, 0);

  return (
    <div className="app-page" dir="rtl">
      <TopBar title="לומדים עם מור" />

      <div className="mx-auto max-w-3xl px-3 pb-10 pt-4 sm:pt-8">
        <header className="bg-ink-gradient relative overflow-hidden rounded-3xl p-5 text-on-accent shadow-lift sm:p-8">
          <p className="text-xs font-bold tracking-wide opacity-80">מאגר שאלות לתרגול למבחנים</p>
          <h1 className="mt-1 text-3xl font-extrabold leading-tight sm:text-4xl">
            {solved > 0 ? "ממשיכים מאיפה שעצרת" : "מתחילים לתרגל"}
          </h1>
          <p className="mt-1.5 text-sm opacity-80">
            {courses.length} קורסים · {totalQuestions} שאלות · הכול נשמר במכשיר שלך
          </p>

          <dl className="mt-5 grid grid-cols-3 gap-2">
            <HeroStat icon={<ListChecks className="h-4 w-4" />} label="שאלות שפתרתי" value={progress ? String(solved) : "…"} />
            <HeroStat
              icon={<Target className="h-4 w-4" />}
              label="אחוז הצלחה"
              value={!progress ? "…" : successPct === null ? "—" : `${successPct}%`}
            />
            <HeroStat
              icon={<Flame className="h-4 w-4" />}
              label="רצף ימי תרגול"
              value={progress ? String(streak) : "…"}
            />
          </dl>
        </header>

        <h2 className="mb-3 mt-7 px-1 text-lg font-extrabold text-foreground">הקורסים שלי</h2>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {courses.map((c, i) => {
            const p = progress?.[c.id];
            const pct = p ? (pctOf(p.mastered, p.total) ?? 0) : 0;
            return (
              <Link
                key={c.id}
                to="/c/$courseId"
                params={{ courseId: c.id }}
                data-course={c.id}
                style={{ animationDelay: `${i * 60}ms` }}
                className="surface press group relative block animate-rise overflow-hidden p-4 hover:shadow-lift sm:p-5"
              >
                <div className="bg-course-gradient absolute inset-x-0 top-0 h-1.5" />
                <div className="flex items-start gap-3">
                  <CourseIcon courseId={c.id} className="h-14 w-14" />
                  <div className="min-w-0 flex-1">
                    <div className="text-lg font-extrabold leading-tight text-foreground">{c.label}</div>
                    {c.description && (
                      <div className="mt-1 text-xs leading-relaxed text-muted-foreground">{c.description}</div>
                    )}
                  </div>
                  <ChevronLeft className="mt-1 h-5 w-5 shrink-0 text-muted-foreground transition-transform group-hover:-translate-x-1" />
                </div>
                <div className="mt-4 flex flex-wrap items-center gap-1.5 text-xs font-bold">
                  <span className="rounded-full bg-course-soft px-2.5 py-1 text-course-ink">{c.data.total} שאלות</span>
                  <span className="rounded-full bg-course-soft px-2.5 py-1 text-course-ink">
                    {c.data.exams.length} מבחנים
                  </span>
                </div>
                <div className="mt-3">
                  <ProgressBar value={pct} label={`התקדמות ב${c.label}`} />
                  <div className="mt-1.5 flex items-center justify-between text-xs text-muted-foreground">
                    <span>{p ? `${p.mastered} מתוך ${p.total} נענו נכון` : "טוען התקדמות…"}</span>
                    <span className="font-bold text-course-ink">{pct}%</span>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>

        <InstallHint />

        <p className="mt-6 text-center text-xs text-muted-foreground">
          רוצה להוסיף קורס נוסף? שלח את קבצי המבחנים ונוסיף אותו לרשימה.
        </p>
      </div>
    </div>
  );
}

function HeroStat({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="min-w-0 rounded-2xl bg-on-accent/10 px-2.5 py-3 ring-1 ring-on-accent/15 sm:px-4">
      <dt className="flex items-center gap-1 text-[11px] font-medium leading-tight opacity-85 sm:text-xs">
        <span className="shrink-0">{icon}</span>
        <span className="min-w-0">{label}</span>
      </dt>
      <dd className="mt-1 text-2xl font-extrabold tabular-nums leading-none sm:text-3xl">{value}</dd>
    </div>
  );
}
